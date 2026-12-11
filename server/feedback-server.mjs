import http from 'node:http';
import { pathToFileURL } from 'node:url';

export const SPECIALIST_ENV_MAP = Object.freeze({
  'anastasiia-zhurenko': {
    name: 'Анастасія Журенко',
    envKey: 'CHAT_ID_ANASTASIIA_ZHURENKO',
  },
  'yelyzaveta-hulak': {
    name: 'Єлізавета Гулак',
    envKey: 'CHAT_ID_YELYZAVETA_HULAK',
  },
  'daria-voronetska': {
    name: 'Дарʼя Воронецька',
    envKey: 'CHAT_ID_DARIA_VORONETSKA',
  },
  'ivanna-makarchuk': {
    name: 'Іванна Макарчук',
    envKey: 'CHAT_ID_IVANNA_MAKARCHUK',
  },
  'halyna-fedkiv': {
    name: 'Галина Федьків',
    envKey: 'CHAT_ID_HALYNA_FEDKIV',
  },
  'valeriia-bavykina': {
    name: 'Валерія Бавикіна',
    envKey: 'CHAT_ID_VALERIIA_BAVYKINA',
  },
});

export const ALLOWED_CHANNELS = Object.freeze([
  'Telegram',
  'Viber',
  'WhatsApp',
  'Телефон',
]);

const MAX_BODY_BYTES = 8192;
const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX_REQUESTS = 5;

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function extractTelegramUsername(contact) {
  const raw = String(contact || '').trim();
  const atMatch = raw.match(/(?:^|\s)@([a-zA-Z0-9_]{5,32})(?:\b|$)/);
  if (atMatch) return atMatch[1];

  const linkMatch = raw.match(/(?:https?:\/\/)?t\.me\/([a-zA-Z][a-zA-Z0-9_]{4,31})(?:[/?#]|$)/i);
  if (linkMatch) return linkMatch[1];

  return null;
}

export function extractPhoneDigits(contact) {
  const raw = String(contact || '').trim();
  if (!raw || raw.includes('@') || /t\.me\//i.test(raw)) {
    return null;
  }

  // Only treat as a phone number if it contains mostly phone symbols
  if (!/^[+\d\s\-().]+$/.test(raw)) {
    return null;
  }

  let digits = raw.replace(/\D/g, '');
  if (digits.length === 10 && digits.startsWith('0')) {
    digits = `38${digits}`;
  }

  if (digits.length < 10 || digits.length > 15) {
    return null;
  }

  return digits;
}

export function buildQuickReplyButtons(contact, preferredChannel) {
  const username = extractTelegramUsername(contact);
  if (username) {
    return [[
      { text: '✈️ Написати в Telegram', url: `https://t.me/${username}` },
    ]];
  }

  const digits = extractPhoneDigits(contact);
  if (!digits) {
    return [];
  }

  if (preferredChannel === 'WhatsApp') {
    return [[
      { text: '💬 Написати у WhatsApp', url: `https://wa.me/${digits}` },
      { text: '✈️ Спробувати в Telegram', url: `https://t.me/+${digits}` },
    ]];
  }

  return [[
    { text: '✈️ Написати в Telegram', url: `https://t.me/+${digits}` },
    { text: '💬 Написати у WhatsApp', url: `https://wa.me/${digits}` },
  ]];
}

export function formatTelegramMessage({
  specialistName,
  name,
  contact,
  preferredChannel,
  format,
  datetime,
  message,
}) {
  const digits = extractPhoneDigits(contact);
  const displayContact = digits ? `+${digits}` : String(contact).trim();

  const lines = [
    '<b>Нова заявка з сайту psystudent.online</b>',
    '',
    `<b>Спеціалістка:</b> ${escapeHtml(specialistName)}`,
    `<b>Імʼя клієнта:</b> ${escapeHtml(name)}`,
    `<b>Контакт:</b> ${escapeHtml(displayContact)}`,
    `<b>Зручний спосіб відповіді:</b> ${escapeHtml(preferredChannel)}`,
    `<b>Формат:</b> ${escapeHtml(format)}`,
  ];

  if (datetime) {
    lines.push(`<b>Бажаний час:</b> ${escapeHtml(datetime)}`);
  }

  if (message) {
    lines.push('', '<b>Повідомлення:</b>', escapeHtml(message));
  }

  return lines.join('\n');
}

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(body);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;

    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > MAX_BODY_BYTES) {
        const err = new Error('Payload too large');
        err.statusCode = 413;
        reject(err);
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });

    req.on('end', () => {
      try {
        const text = Buffer.concat(chunks).toString('utf8');
        const parsed = text ? JSON.parse(text) : {};
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          const err = new Error('Invalid JSON object');
          err.statusCode = 400;
          reject(err);
          return;
        }
        resolve(parsed);
      } catch {
        const err = new Error('Invalid JSON');
        err.statusCode = 400;
        reject(err);
      }
    });

    req.on('error', (err) => reject(err));
  });
}

function getClientIp(req) {
  const realIp = req.headers['x-real-ip'];
  if (typeof realIp === 'string' && realIp.trim()) {
    return realIp.trim();
  }
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim();
  }
  return req.socket?.remoteAddress || 'unknown';
}

export function createFeedbackServer({ env = process.env, fetchImpl = fetch } = {}) {
  const rateBuckets = new Map();

  function isRateLimited(ip) {
    const now = Date.now();
    const recent = (rateBuckets.get(ip) || []).filter((ts) => now - ts < RATE_WINDOW_MS);
    if (recent.length >= RATE_MAX_REQUESTS) {
      rateBuckets.set(ip, recent);
      return true;
    }
    recent.push(now);
    rateBuckets.set(ip, recent);
    if (rateBuckets.size > 1000) {
      for (const [key, times] of rateBuckets.entries()) {
        if (!times.some((ts) => now - ts < RATE_WINDOW_MS)) {
          rateBuckets.delete(key);
        }
      }
    }
    return false;
  }

  return http.createServer(async (req, res) => {
    const urlPath = (req.url || '/').split('?')[0];

    if (req.method === 'GET' && urlPath === '/api/health') {
      const configuredSpecialists = Object.values(SPECIALIST_ENV_MAP).filter(
        ({ envKey }) => Boolean(String(env[envKey] || '').trim()),
      ).length;
      const configured = Boolean(String(env.TELEGRAM_BOT_TOKEN || '').trim());
      sendJson(res, 200, { ok: true, configured, configuredSpecialists });
      return;
    }

    if (req.method !== 'POST' || urlPath !== '/api/feedback') {
      sendJson(res, 404, { ok: false, error: 'Не знайдено.' });
      return;
    }

    const ip = getClientIp(req);
    if (isRateLimited(ip)) {
      sendJson(res, 429, {
        ok: false,
        error: 'Забагато запитів. Спробуйте ще раз через кілька хвилин.',
      });
      return;
    }

    let body;
    try {
      body = await readJsonBody(req);
    } catch (err) {
      const status = err.statusCode === 413 ? 413 : 400;
      sendJson(res, status, {
        ok: false,
        error: status === 413 ? 'Занадто великий запит.' : 'Некоректний формат запиту.',
      });
      return;
    }

    const honeypot = typeof body.website === 'string' ? body.website.trim() : '';
    if (honeypot) {
      sendJson(res, 200, { ok: true });
      return;
    }

    const specialistId = typeof body.specialistId === 'string' ? body.specialistId.trim() : '';
    const specialist = Object.hasOwn(SPECIALIST_ENV_MAP, specialistId)
      ? SPECIALIST_ENV_MAP[specialistId]
      : null;

    if (!specialist) {
      sendJson(res, 400, { ok: false, error: 'Оберіть спеціалістку зі списку.' });
      return;
    }

    const name = typeof body.name === 'string' ? body.name.trim() : '';
    if (name.length < 1 || name.length > 100) {
      sendJson(res, 400, { ok: false, error: 'Вкажіть, будь ласка, ваше імʼя (до 100 символів).' });
      return;
    }

    const contact = typeof body.contact === 'string' ? body.contact.trim() : '';
    if (contact.length < 4 || contact.length > 120) {
      sendJson(res, 400, {
        ok: false,
        error: 'Вкажіть контактний номер телефону або Telegram @username.',
      });
      return;
    }

    const rawChannel = typeof body.preferredChannel === 'string' ? body.preferredChannel.trim() : '';
    const preferredChannel = ALLOWED_CHANNELS.includes(rawChannel) ? rawChannel : 'Telegram';

    const rawFormat = typeof body.format === 'string' ? body.format.trim() : '';
    const format = rawFormat ? rawFormat.slice(0, 60) : 'Онлайн';

    const datetime = typeof body.datetime === 'string' ? body.datetime.trim().slice(0, 60) : '';
    const message = typeof body.message === 'string' ? body.message.trim().slice(0, 1000) : '';

    const token = String(env.TELEGRAM_BOT_TOKEN || '').trim();
    const chatId = String(env[specialist.envKey] || '').trim();

    if (!token || !chatId) {
      sendJson(res, 503, {
        ok: false,
        code: 'BOT_NOT_CONFIGURED',
        error: 'Онлайн-відправка в Telegram ще підключається.',
      });
      return;
    }

    const text = formatTelegramMessage({
      specialistName: specialist.name,
      name,
      contact,
      preferredChannel,
      format,
      datetime,
      message,
    });

    const inlineKeyboard = buildQuickReplyButtons(contact, preferredChannel);
    const telegramPayload = {
      chat_id: chatId,
      text,
      parse_mode: 'HTML',
      disable_web_page_preview: true,
    };

    if (inlineKeyboard.length > 0) {
      telegramPayload.reply_markup = { inline_keyboard: inlineKeyboard };
    }

    try {
      const tgResponse = await fetchImpl(`https://api.telegram.org/bot${token}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(telegramPayload),
        signal: AbortSignal.timeout(10000),
      });

      const tgJson = await tgResponse.json().catch(() => null);
      if (!tgResponse.ok || !tgJson?.ok) {
        console.error('Telegram API rejected sendMessage:', tgResponse.status, tgJson?.description || '');
        sendJson(res, 502, {
          ok: false,
          error: 'Не вдалося доставити заявку в Telegram. Скористайтеся прямими контактами нижче.',
        });
        return;
      }

      sendJson(res, 200, { ok: true });
    } catch (err) {
      console.error('Telegram API request failed:', err?.name || 'Error');
      sendJson(res, 502, {
        ok: false,
        error: 'Помилка зʼєднання з Telegram. Скористайтеся прямими контактами нижче.',
      });
    }
  });
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const host = process.env.HOST || '0.0.0.0';
  const port = Number(process.env.PORT || 3001);
  const server = createFeedbackServer();
  server.listen(port, host, () => {
    console.log(`Feedback API listening on http://${host}:${port}`);
  });
}
