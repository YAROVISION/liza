/* ==========================================================================
   Звʼязок / Zviyazok — Interactive Logic & Profile Rendering
   ========================================================================== */

(function () {
  'use strict';

  const specialists = Array.isArray(window.SPECIALISTS) ? window.SPECIALISTS : [];

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  /* ---------- 1. Mobile Hamburger Menu ---------- */
  const hamburgerBtn = document.getElementById('hamburgerBtn');
  const mobileMenu = document.getElementById('mobileMenu');

  if (hamburgerBtn && mobileMenu) {
    const closeMobileMenu = () => {
      mobileMenu.hidden = true;
      hamburgerBtn.setAttribute('aria-expanded', 'false');
    };

    hamburgerBtn.addEventListener('click', () => {
      const isOpen = !mobileMenu.hidden;
      mobileMenu.hidden = isOpen;
      hamburgerBtn.setAttribute('aria-expanded', String(!isOpen));
    });

    mobileMenu.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', closeMobileMenu);
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !mobileMenu.hidden) {
        closeMobileMenu();
      }
    });
  }

  /* ---------- 2. Homepage Specialists Catalog & Filters ---------- */
  const specialistsGrid = document.getElementById('specialistsGrid');
  const filterButtons = document.querySelectorAll('.filter-pill');

  function renderSpecialistsGrid(filterKey) {
    if (!specialistsGrid) return;
    const list = filterKey === 'all'
      ? specialists
      : specialists.filter((s) => s.filters.includes(filterKey));

    specialistsGrid.innerHTML = list.map((s) => `
      <a class="specialist-card" href="${escapeHtml(s.pageUrl)}">
        <div class="specialist-card-photo">
          <img src="${escapeHtml(s.photo)}" alt="${escapeHtml(s.name)} — ${escapeHtml(s.role)}">
          <span class="specialist-format-badge">${escapeHtml(s.formatLabel)}</span>
        </div>
        <div class="specialist-card-body">
          <span class="specialist-role">${escapeHtml(s.role)}</span>
          <h3 class="specialist-name">${escapeHtml(s.name)}</h3>
          <div class="specialist-tags">
            ${s.approaches.map((tag) => `<span class="tag-chip">${escapeHtml(tag)}</span>`).join('')}
          </div>
          <p class="specialist-excerpt">${escapeHtml(s.shortBio)}</p>
          <div class="specialist-card-footer">
            <span class="specialist-price">${escapeHtml(s.priceFrom)}</span>
            <span class="specialist-more">Детальніше &rarr;</span>
          </div>
        </div>
      </a>
    `).join('');
  }

  if (specialistsGrid) {
    renderSpecialistsGrid('all');

    filterButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        filterButtons.forEach((b) => b.classList.remove('is-active'));
        btn.classList.add('is-active');
        renderSpecialistsGrid(btn.getAttribute('data-filter') || 'all');
      });
    });
  }

  /* ---------- 3. Homepage Direct Contacts List (No General Contact) ---------- */
  const contactsList = document.getElementById('contactsList');
  if (contactsList) {
    contactsList.innerHTML = specialists.map((s) => `
      <div class="contact-row">
        <a href="${escapeHtml(s.pageUrl)}" class="contact-row-name">${escapeHtml(s.name)}</a>
        <div class="contact-row-links">
          ${s.contacts.map((c) => `
            <a href="${escapeHtml(c.href)}" ${c.external ? 'target="_blank" rel="noopener noreferrer"' : ''} class="contact-chip">
              ${escapeHtml(c.label)}: ${escapeHtml(c.value)}
            </a>
          `).join('')}
        </div>
      </div>
    `).join('');
  }

  /* ---------- 4. Custom Ukrainian Date & Time Picker ---------- */
  const datePickerTrigger = document.getElementById('datePickerTrigger');
  const datePickerDisplay = document.getElementById('datePickerDisplay');
  const datetimePopover = document.getElementById('datetimePopover');
  const hiddenDateTime = document.getElementById('clientDateTime');
  const dpMonthLabel = document.getElementById('dpMonthLabel');
  const dpDaysGrid = document.getElementById('dpDaysGrid');
  const dpTimesList = document.getElementById('dpTimesList');
  const dpPrevMonth = document.getElementById('dpPrevMonth');
  const dpNextMonth = document.getElementById('dpNextMonth');

  if (datePickerTrigger && datetimePopover && dpDaysGrid && dpTimesList) {
    const monthsUk = [
      'Січень', 'Лютий', 'Березень', 'Квітень', 'Травень', 'Червень',
      'Липень', 'Серпень', 'Вересень', 'Жовтень', 'Листопад', 'Грудень'
    ];
    const timeSlots = ['10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00'];

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    let viewYear = today.getFullYear();
    let viewMonth = today.getMonth();
    let selectedDate = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);
    let selectedTime = '11:00';

    function formatDateTimeValue(dateObj, timeStr) {
      const dd = String(dateObj.getDate()).padStart(2, '0');
      const mm = String(dateObj.getMonth() + 1).padStart(2, '0');
      const yyyy = dateObj.getFullYear();
      return `${dd}.${mm}.${yyyy}, ${timeStr}`;
    }

    function applySelectedDateTime() {
      const formatted = formatDateTimeValue(selectedDate, selectedTime);
      hiddenDateTime.value = formatted;
      datePickerDisplay.textContent = formatted;
      datePickerDisplay.className = 'picker-value';
    }

    function renderCalendar() {
      dpMonthLabel.textContent = `${monthsUk[viewMonth]} ${viewYear}`;
      dpDaysGrid.innerHTML = '';

      const firstDay = new Date(viewYear, viewMonth, 1);
      const startOffset = (firstDay.getDay() + 6) % 7;
      const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

      for (let i = 0; i < startOffset; i++) {
        dpDaysGrid.appendChild(document.createElement('span'));
      }

      for (let day = 1; day <= daysInMonth; day++) {
        const cellDate = new Date(viewYear, viewMonth, day);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'dp-day-btn';
        btn.textContent = String(day);

        if (cellDate < today) btn.disabled = true;
        if (cellDate.getTime() === today.getTime()) btn.classList.add('is-today');
        if (
          selectedDate &&
          cellDate.getFullYear() === selectedDate.getFullYear() &&
          cellDate.getMonth() === selectedDate.getMonth() &&
          cellDate.getDate() === selectedDate.getDate()
        ) {
          btn.classList.add('is-selected');
        }

        btn.addEventListener('click', () => {
          selectedDate = cellDate;
          renderCalendar();
          applySelectedDateTime();
        });

        dpDaysGrid.appendChild(btn);
      }
    }

    function renderTimes() {
      dpTimesList.innerHTML = '';
      timeSlots.forEach((slot) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'dp-time-btn';
        btn.textContent = slot;
        if (slot === selectedTime) btn.classList.add('is-selected');
        btn.addEventListener('click', () => {
          selectedTime = slot;
          renderTimes();
          applySelectedDateTime();
          closePopover();
        });
        dpTimesList.appendChild(btn);
      });
    }

    function openPopover() {
      renderCalendar();
      renderTimes();
      datetimePopover.hidden = false;
      datePickerTrigger.setAttribute('aria-expanded', 'true');
    }

    function closePopover() {
      datetimePopover.hidden = true;
      datePickerTrigger.setAttribute('aria-expanded', 'false');
    }

    datePickerTrigger.addEventListener('click', () => {
      if (datetimePopover.hidden) openPopover();
      else closePopover();
    });

    dpPrevMonth.addEventListener('click', () => {
      viewMonth -= 1;
      if (viewMonth < 0) {
        viewMonth = 11;
        viewYear -= 1;
      }
      renderCalendar();
    });

    dpNextMonth.addEventListener('click', () => {
      viewMonth += 1;
      if (viewMonth > 11) {
        viewMonth = 0;
        viewYear += 1;
      }
      renderCalendar();
    });

    document.addEventListener('click', (e) => {
      const field = document.getElementById('datetimeField');
      if (field && !field.contains(e.target) && !datetimePopover.hidden) {
        closePopover();
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !datetimePopover.hidden) {
        closePopover();
      }
    });
  }

  /* ---------- 5. Booking Helper & Telegram Feedback Form ---------- */
  const bookingForm = document.getElementById('appointmentForm');
  const specialistSelect = document.getElementById('specialistSelect');
  const formatSelect = document.getElementById('formatSelect');
  const clientNameInput = document.getElementById('clientName');
  const clientContactInput = document.getElementById('clientContact');
  const clientMessageInput = document.getElementById('clientMessage');
  const clientWebsiteInput = document.getElementById('clientWebsite');
  const appointmentSubmitBtn = document.getElementById('appointmentSubmitBtn');
  const showDirectContactsBtn = document.getElementById('showDirectContactsBtn');
  const appointmentStatus = document.getElementById('appointmentStatus');
  const handoffBox = document.getElementById('bookingHandoff');
  const handoffTitle = document.getElementById('handoffTitle');
  const handoffMessage = document.getElementById('handoffMessage');
  const handoffLinks = document.getElementById('handoffLinks');
  const copyMessageBtn = document.getElementById('copyBookingMessage');
  const copyFeedback = document.getElementById('copyFeedback');

  if (bookingForm && specialistSelect) {
    specialists.forEach((s) => {
      const opt = document.createElement('option');
      opt.value = s.id;
      opt.textContent = `${s.name} (${s.priceFrom})`;
      specialistSelect.appendChild(opt);
    });

    const params = new URLSearchParams(window.location.search);
    const requestedId = params.get('specialist');
    if (requestedId && specialists.some((s) => s.id === requestedId)) {
      specialistSelect.value = requestedId;
    }

    function getSelectedChannel() {
      const checked = bookingForm.querySelector('input[name="preferredChannel"]:checked');
      return checked ? checked.value : 'Telegram';
    }

    function showFormStatus(kind, text) {
      if (!appointmentStatus) return;
      appointmentStatus.className = `form-status form-status--${kind}`;
      appointmentStatus.textContent = text;
      appointmentStatus.hidden = false;
    }

    function hideFormStatus() {
      if (!appointmentStatus) return;
      appointmentStatus.hidden = true;
      appointmentStatus.textContent = '';
    }

    function updateHandoffPreview() {
      const selected = specialists.find((s) => s.id === specialistSelect.value) || specialists[0];
      if (!selected || !handoffBox) return;

      const visitorName = clientNameInput && clientNameInput.value.trim() ? clientNameInput.value.trim() : 'клієнт';
      const contactVal = clientContactInput && clientContactInput.value.trim() ? clientContactInput.value.trim() : '';
      const channelVal = getSelectedChannel();
      const formatVal = formatSelect ? formatSelect.value : 'Онлайн';
      const dateVal = hiddenDateTime && hiddenDateTime.value ? `, орієнтовний час: ${hiddenDateTime.value}` : '';
      const messageVal = clientMessageInput && clientMessageInput.value.trim() ? ` Запит: ${clientMessageInput.value.trim()}` : '';
      const contactPart = contactVal ? ` Контакт для відповіді (${channelVal}): ${contactVal}.` : '';

      const messageText = `Вітаю, ${selected.name.split(' ')[0]}! Мене звати ${visitorName}. Хочу записатися на консультацію (${formatVal}${dateVal}).${contactPart}${messageVal}`;

      handoffTitle.textContent = `Прямі контакти: ${selected.name}`;
      handoffMessage.textContent = messageText;
      handoffLinks.innerHTML = selected.contacts.map((c) => `
        <a href="${escapeHtml(c.href)}" ${c.external ? 'target="_blank" rel="noopener noreferrer"' : ''} class="btn btn-primary btn-sm">
          ${escapeHtml(c.label)}: ${escapeHtml(c.value)}
        </a>
      `).join('') + `
        <a href="${escapeHtml(selected.pageUrl)}" class="btn btn-outline btn-sm">Профіль спеціалістки</a>
      `;

      handoffBox.hidden = false;
    }

    if (showDirectContactsBtn) {
      showDirectContactsBtn.addEventListener('click', () => {
        hideFormStatus();
        updateHandoffPreview();
        if (copyFeedback) copyFeedback.hidden = true;
        if (handoffBox) {
          handoffBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
      });
    }

    bookingForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (copyFeedback) copyFeedback.hidden = true;
      hideFormStatus();

      const selected = specialists.find((s) => s.id === specialistSelect.value) || specialists[0];
      const name = clientNameInput ? clientNameInput.value.trim() : '';
      const contact = clientContactInput ? clientContactInput.value.trim() : '';
      const preferredChannel = getSelectedChannel();
      const format = formatSelect ? formatSelect.value : 'Онлайн';
      const datetime = hiddenDateTime ? hiddenDateTime.value.trim() : '';
      const message = clientMessageInput ? clientMessageInput.value.trim() : '';
      const website = clientWebsiteInput ? clientWebsiteInput.value.trim() : '';

      if (!name) {
        showFormStatus('error', 'Вкажіть, будь ласка, ваше імʼя.');
        if (clientNameInput) clientNameInput.focus();
        return;
      }

      if (contact.length < 4) {
        showFormStatus('error', 'Вкажіть номер телефону або Telegram @username, щоб спеціалістка могла відповісти.');
        if (clientContactInput) clientContactInput.focus();
        return;
      }

      const defaultBtnText = appointmentSubmitBtn ? appointmentSubmitBtn.textContent : '';
      if (appointmentSubmitBtn) {
        appointmentSubmitBtn.disabled = true;
        appointmentSubmitBtn.textContent = 'Надсилаємо...';
      }

      try {
        const res = await fetch('/api/feedback', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            specialistId: selected ? selected.id : specialistSelect.value,
            format,
            name,
            contact,
            preferredChannel,
            datetime,
            message,
            website,
          }),
        });

        const data = await res.json().catch(() => ({}));

        if (res.ok && data.ok) {
          showFormStatus(
            'success',
            `Заявку надіслано спеціалістці (${selected.name}). Вона відповість вам у ${preferredChannel} за контактом ${contact}.`,
          );
          if (handoffBox) handoffBox.hidden = true;
          if (clientNameInput) clientNameInput.value = '';
          if (clientContactInput) clientContactInput.value = '';
          if (clientMessageInput) clientMessageInput.value = '';
          if (hiddenDateTime) hiddenDateTime.value = '';
          if (datePickerDisplay) {
            datePickerDisplay.textContent = 'Оберіть дату та час';
            datePickerDisplay.className = 'picker-placeholder';
          }
          return;
        }

        if (res.status === 503 && data.code === 'BOT_NOT_CONFIGURED') {
          showFormStatus(
            'error',
            'Онлайн-відправка в Telegram зараз завершує налаштування. Ви можете миттєво написати спеціалістці напряму за контактами нижче — текст звернення вже підготовлено.',
          );
          updateHandoffPreview();
          return;
        }

        showFormStatus(
          'error',
          data.error || 'Не вдалося надіслати заявку. Спробуйте ще раз або скористайтеся прямими контактами нижче.',
        );
        if (res.status >= 500) {
          updateHandoffPreview();
        }
      } catch (_) {
        showFormStatus(
          'error',
          'Помилка зʼєднання. Скористайтеся готовим текстом та прямими контактами спеціалістки нижче.',
        );
        updateHandoffPreview();
      } finally {
        if (appointmentSubmitBtn) {
          appointmentSubmitBtn.disabled = false;
          appointmentSubmitBtn.textContent = defaultBtnText || 'Надіслати заявку спеціалістці';
        }
      }
    });

    specialistSelect.addEventListener('change', () => {
      if (handoffBox && !handoffBox.hidden) updateHandoffPreview();
    });

    if (copyMessageBtn) {
      copyMessageBtn.addEventListener('click', () => {
        const text = handoffMessage ? handoffMessage.textContent : '';
        if (!text) return;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(() => {
            if (copyFeedback) copyFeedback.hidden = false;
          }).catch(() => {});
        } else {
          const ta = document.createElement('textarea');
          ta.value = text;
          document.body.appendChild(ta);
          ta.select();
          try { document.execCommand('copy'); } catch (_) {}
          document.body.removeChild(ta);
          if (copyFeedback) copyFeedback.hidden = false;
        }
      });
    }
  }

  /* ---------- 6. Individual Specialist Page Renderer & Certificate Lightbox ---------- */
  const profileRoot = document.getElementById('specialistProfileRoot');
  if (profileRoot) {
    const targetId = profileRoot.getAttribute('data-specialist-id');
    const person = specialists.find((s) => s.id === targetId) || specialists[0];

    if (person) {
      document.title = `${person.name} — Звʼязок / Zviyazok`;
      const primaryContact = person.contacts[0];

      const certsSection = person.certificates.length > 0 ? `
        <section class="profile-box">
          <h2 class="profile-box-title">Дипломи та сертифікати</h2>
          <div class="certificates-grid">
            ${person.certificates.map((cert, idx) => `
              <button type="button" class="cert-thumb-btn" data-cert-idx="${idx}" aria-label="Збільшити: ${escapeHtml(cert.title)}">
                <img src="${escapeHtml(cert.src)}" alt="${escapeHtml(cert.title)}">
                <span class="cert-zoom-hint">Переглянути</span>
              </button>
            `).join('')}
          </div>
        </section>
      ` : '';

      const experienceBlock = person.experience && person.experience.length > 0 ? `
        <section class="profile-box">
          <h2 class="profile-box-title">Професійний досвід</h2>
          <ul class="profile-list">
            ${person.experience.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}
          </ul>
        </section>
      ` : '';

      const others = specialists.filter((s) => s.id !== person.id);

      profileRoot.innerHTML = `
        <div class="container">
          <a href="index.html#specialists" class="profile-back">&larr; Усі спеціалісти простору «Звʼязок»</a>

          <section class="profile-hero-card">
            <div class="profile-portrait-wrap">
              <img src="${escapeHtml(person.photo)}" alt="${escapeHtml(person.name)}">
            </div>
            <div>
              <span class="eyebrow">ПРОФІЛЬ СПЕЦІАЛІСТКИ</span>
              <h1 class="profile-name">${escapeHtml(person.name)}</h1>
              <p class="profile-meta-line">${escapeHtml(person.role)}</p>
              <div class="profile-facts">
                <span class="profile-fact-pill"><strong>Напрямки:</strong> ${escapeHtml(person.approaches.join(', '))}</span>
                <span class="profile-fact-pill"><strong>Формат:</strong> ${escapeHtml(person.formatLabel)}</span>
                <span class="profile-fact-pill"><strong>Вартість:</strong> ${escapeHtml(person.priceFrom)}</span>
              </div>
              <div class="profile-hero-actions">
                ${primaryContact ? `<a href="${escapeHtml(primaryContact.href)}" ${primaryContact.external ? 'target="_blank" rel="noopener noreferrer"' : ''} class="btn btn-primary btn-md">Написати (${escapeHtml(primaryContact.label)})</a>` : ''}
                <a href="index.html?specialist=${escapeHtml(person.id)}#contact-form" class="btn btn-outline btn-md">Підготувати запит на сесію</a>
              </div>
            </div>
          </section>

          <div class="profile-grid">
            <div class="profile-column">
              <section class="profile-box">
                <h2 class="profile-box-title">Про мене</h2>
                ${person.about.map((p) => `<p class="body-text">${escapeHtml(p)}</p>`).join('')}
              </section>

              <section class="profile-box">
                <h2 class="profile-box-title">Освіта</h2>
                <ul class="profile-list">
                  ${person.education.map((edu) => `<li>${escapeHtml(edu)}</li>`).join('')}
                </ul>
              </section>

              ${experienceBlock}
              ${certsSection}
            </div>

            <div class="profile-column">
              <section class="profile-box">
                <h2 class="profile-box-title">Запити</h2>
                <ul class="profile-list">
                  ${person.requests.map((req) => `<li>${escapeHtml(req)}</li>`).join('')}
                </ul>
              </section>

              <section class="profile-box">
                <h2 class="profile-box-title">Послуги та вартість</h2>
                <div class="pricing-list">
                  ${person.services.map((srv) => `
                    <div class="pricing-row">
                      <div>
                        <span class="pricing-name">${escapeHtml(srv.title)}</span>
                        <span class="pricing-note">${escapeHtml(srv.note)}</span>
                      </div>
                      <span class="pricing-amount">${escapeHtml(srv.price)}</span>
                    </div>
                  `).join('')}
                </div>
              </section>

              <section class="profile-box">
                <h2 class="profile-box-title">Контакти</h2>
                <p class="body-text">Звертайтеся напряму до спеціалістки зручним для вас способом:</p>
                <div class="profile-contacts-list">
                  ${person.contacts.map((c) => `
                    <a href="${escapeHtml(c.href)}" ${c.external ? 'target="_blank" rel="noopener noreferrer"' : ''} class="profile-contact-item">
                      <span class="profile-contact-label">${escapeHtml(c.label)}</span>
                      <span class="profile-contact-value">${escapeHtml(c.value)}</span>
                    </a>
                  `).join('')}
                </div>
              </section>
            </div>
          </div>

          <section class="other-specialists-section">
            <h2 class="section-title">Інші спеціалісти простору «Звʼязок»</h2>
            <div class="other-specialists-grid">
              ${others.map((o) => `
                <a href="${escapeHtml(o.pageUrl)}" class="mini-specialist-card">
                  <img src="${escapeHtml(o.photo)}" alt="${escapeHtml(o.name)}">
                  <span>${escapeHtml(o.name)}</span>
                </a>
              `).join('')}
            </div>
          </section>
        </div>
      `;

      // Certificate Lightbox
      const lightbox = document.getElementById('certLightbox');
      const lightboxImg = document.getElementById('lightboxImg');
      const lightboxTitle = document.getElementById('lightboxTitle');
      const lightboxPrev = document.getElementById('lightboxPrev');
      const lightboxNext = document.getElementById('lightboxNext');
      let currentCertIdx = 0;

      function showCert(idx) {
        if (!person.certificates.length || !lightbox || !lightboxImg) return;
        currentCertIdx = (idx + person.certificates.length) % person.certificates.length;
        const item = person.certificates[currentCertIdx];
        lightboxImg.src = item.src;
        lightboxImg.alt = item.title;
        if (lightboxTitle) lightboxTitle.textContent = item.title;
        lightbox.hidden = false;
        document.body.style.overflow = 'hidden';
      }

      profileRoot.querySelectorAll('.cert-thumb-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          const idx = Number(btn.getAttribute('data-cert-idx')) || 0;
          showCert(idx);
        });
      });

      if (lightboxPrev) {
        lightboxPrev.addEventListener('click', () => showCert(currentCertIdx - 1));
      }
      if (lightboxNext) {
        lightboxNext.addEventListener('click', () => showCert(currentCertIdx + 1));
      }
    }
  }

  /* ---------- 7. Modals (Crisis & Lightbox Close) ---------- */
  function bindModalClose(modalId) {
    const modal = document.getElementById(modalId);
    if (!modal) return;
    const close = () => {
      modal.hidden = true;
      document.body.style.overflow = '';
    };
    modal.querySelectorAll(`[data-close-modal="${modalId}"]`).forEach((el) => {
      el.addEventListener('click', close);
    });
    modal.addEventListener('click', (e) => {
      if (e.target === modal) close();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !modal.hidden) close();
    });
  }

  const openCrisisBtn = document.getElementById('openCrisisModal');
  const crisisModal = document.getElementById('crisisModal');
  if (openCrisisBtn && crisisModal) {
    openCrisisBtn.addEventListener('click', () => {
      crisisModal.hidden = false;
      document.body.style.overflow = 'hidden';
    });
  }
  bindModalClose('crisisModal');
  bindModalClose('certLightbox');

  /* ---------- 8. Map Info Card Close & Reopen ---------- */
  const mapInfoCard = document.getElementById('mapInfoCard');
  const closeMapPopup = document.getElementById('closeMapPopup');
  const reopenMapPopup = document.getElementById('reopenMapPopup');

  if (mapInfoCard && closeMapPopup && reopenMapPopup) {
    closeMapPopup.addEventListener('click', () => {
      mapInfoCard.hidden = true;
    });
    reopenMapPopup.addEventListener('click', () => {
      mapInfoCard.hidden = false;
    });
  }
})();
