/* ==========================================================================
   Ясність Психологія — Interactive Scripts
   ========================================================================== */

(function () {
  'use strict';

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

  /* ---------- 2. Reusable Responsive Carousel ---------- */
  function initCarousel(config) {
    const root = document.getElementById(config.rootId);
    const track = document.getElementById(config.trackId);
    if (!root || !track) return;

    const prevBtn = root.querySelector('.carousel-arrow--prev');
    const nextBtn = root.querySelector('.carousel-arrow--next');
    const dotsContainer = config.dotsId ? document.getElementById(config.dotsId) : null;
    const slides = Array.from(track.children);
    let currentIndex = 0;

    function getVisibleCount() {
      const width = window.innerWidth;
      if (width <= 640) return 1;
      if (width <= 1024) return 2;
      return config.desktopCount;
    }

    function getMaxIndex() {
      return Math.max(0, slides.length - getVisibleCount());
    }

    function renderDots() {
      if (!dotsContainer) return;
      dotsContainer.innerHTML = '';
      slides.forEach((_, idx) => {
        const dot = document.createElement('button');
        dot.type = 'button';
        dot.className = 'carousel-dot';
        dot.setAttribute('aria-label', `Перейти до слайду ${idx + 1}`);
        dot.addEventListener('click', () => {
          currentIndex = Math.min(idx, getMaxIndex());
          update();
        });
        dotsContainer.appendChild(dot);
      });
    }

    function update() {
      const maxIdx = getMaxIndex();
      if (currentIndex > maxIdx) currentIndex = maxIdx;
      if (currentIndex < 0) currentIndex = 0;

      const style = window.getComputedStyle(track);
      const gap = parseFloat(style.columnGap || style.gap) || 0;
      const slideWidth = slides[0] ? slides[0].getBoundingClientRect().width : 0;
      const offset = currentIndex * (slideWidth + gap);
      track.style.transform = `translateX(-${offset}px)`;

      if (dotsContainer) {
        const dots = Array.from(dotsContainer.children);
        dots.forEach((dot, i) => {
          dot.classList.toggle('is-active', i === currentIndex);
        });
      }
    }

    if (prevBtn) {
      prevBtn.addEventListener('click', () => {
        const maxIdx = getMaxIndex();
        currentIndex = currentIndex <= 0 ? maxIdx : currentIndex - 1;
        update();
      });
    }

    if (nextBtn) {
      nextBtn.addEventListener('click', () => {
        const maxIdx = getMaxIndex();
        currentIndex = currentIndex >= maxIdx ? 0 : currentIndex + 1;
        update();
      });
    }

    // Touch swipe support
    let startX = 0;
    track.addEventListener('touchstart', (e) => {
      startX = e.touches[0].clientX;
    }, { passive: true });

    track.addEventListener('touchend', (e) => {
      const delta = e.changedTouches[0].clientX - startX;
      if (Math.abs(delta) > 45) {
        if (delta < 0) {
          currentIndex = currentIndex >= getMaxIndex() ? 0 : currentIndex + 1;
        } else {
          currentIndex = currentIndex <= 0 ? getMaxIndex() : currentIndex - 1;
        }
        update();
      }
    }, { passive: true });

    renderDots();
    update();
    window.addEventListener('resize', update);
  }

  initCarousel({
    rootId: 'servicesCarousel',
    trackId: 'servicesTrack',
    dotsId: 'servicesDots',
    desktopCount: 3
  });

  initCarousel({
    rootId: 'partnersCarousel',
    trackId: 'partnersTrack',
    dotsId: null,
    desktopCount: 4
  });

  /* ---------- 3. Custom Ukrainian Date & Time Picker ---------- */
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
      const startOffset = (firstDay.getDay() + 6) % 7; // Monday = 0
      const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

      for (let i = 0; i < startOffset; i++) {
        const empty = document.createElement('span');
        dpDaysGrid.appendChild(empty);
      }

      for (let day = 1; day <= daysInMonth; day++) {
        const cellDate = new Date(viewYear, viewMonth, day);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'dp-day-btn';
        btn.textContent = String(day);

        if (cellDate < today) {
          btn.disabled = true;
        }
        if (cellDate.getTime() === today.getTime()) {
          btn.classList.add('is-today');
        }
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
        if (slot === selectedTime) {
          btn.classList.add('is-selected');
        }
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
      if (datetimePopover.hidden) {
        openPopover();
      } else {
        closePopover();
      }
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

  /* ---------- 4. Appointment Form Validation & Free Events Prefill ---------- */
  const appointmentForm = document.getElementById('appointmentForm');
  const eventPrefillBadge = document.getElementById('eventPrefillBadge');
  const eventPrefillText = document.getElementById('eventPrefillText');
  const clearEventPrefill = document.getElementById('clearEventPrefill');
  let selectedEventTitle = '';

  document.querySelectorAll('.event-register-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const title = btn.getAttribute('data-event') || '';
      if (title && eventPrefillBadge && eventPrefillText) {
        selectedEventTitle = title;
        eventPrefillText.textContent = `Реєстрація на подію: ${title}`;
        eventPrefillBadge.hidden = false;
      }
    });
  });

  if (clearEventPrefill && eventPrefillBadge) {
    clearEventPrefill.addEventListener('click', () => {
      selectedEventTitle = '';
      eventPrefillBadge.hidden = true;
    });
  }

  if (appointmentForm) {
    const nameInput = document.getElementById('clientName');
    const phoneInput = document.getElementById('clientPhone');
    const emailInput = document.getElementById('clientEmail');
    const nameError = document.getElementById('nameError');
    const phoneError = document.getElementById('phoneError');
    const emailError = document.getElementById('emailError');
    const formSuccess = document.getElementById('formSuccess');

    function setError(input, errorEl, msg) {
      input.classList.toggle('is-invalid', Boolean(msg));
      errorEl.textContent = msg;
    }

    appointmentForm.addEventListener('submit', (e) => {
      e.preventDefault();
      let valid = true;

      const nameVal = nameInput.value.trim();
      const phoneVal = phoneInput.value.trim();
      const emailVal = emailInput.value.trim();

      if (nameVal.length < 2) {
        setError(nameInput, nameError, 'Будь ласка, введіть ваше ім\'я.');
        valid = false;
      } else {
        setError(nameInput, nameError, '');
      }

      const digits = phoneVal.replace(/\D/g, '');
      if (digits.length < 9) {
        setError(phoneInput, phoneError, 'Вкажіть коректний номер телефону.');
        valid = false;
      } else {
        setError(phoneInput, phoneError, '');
      }

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailVal)) {
        setError(emailInput, emailError, 'Вкажіть коректний e-mail.');
        valid = false;
      } else {
        setError(emailInput, emailError, '');
      }

      if (!valid) return;

      const chosenDate = hiddenDateTime && hiddenDateTime.value ? ` (бажаний час: ${hiddenDateTime.value})` : '';
      const eventNote = selectedEventTitle ? ` Подія: ${selectedEventTitle}.` : '';
      formSuccess.textContent = `Дякуємо, ${nameVal}! Вашу заявку прийнято${chosenDate}.${eventNote} Ми зв'яжемося з вами найближчим часом.`;
      formSuccess.hidden = false;

      appointmentForm.reset();
      if (hiddenDateTime) hiddenDateTime.value = '';
      if (datePickerDisplay) {
        datePickerDisplay.textContent = 'Оберіть дату';
        datePickerDisplay.className = 'picker-placeholder';
      }
      if (eventPrefillBadge) {
        eventPrefillBadge.hidden = true;
        selectedEventTitle = '';
      }
    });
  }

  /* ---------- 5. Video & Crisis Modals ---------- */
  function bindModal(openTriggers, modalId) {
    const modal = document.getElementById(modalId);
    if (!modal) return;

    const closeModal = () => {
      modal.hidden = true;
      document.body.style.overflow = '';
    };

    openTriggers.forEach((id) => {
      const btn = document.getElementById(id);
      if (btn) {
        btn.addEventListener('click', () => {
          modal.hidden = false;
          document.body.style.overflow = 'hidden';
        });
      }
    });

    modal.querySelectorAll(`[data-close-modal="${modalId}"]`).forEach((el) => {
      el.addEventListener('click', closeModal);
    });

    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeModal();
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !modal.hidden) closeModal();
    });
  }

  bindModal(['openVideoModal', 'openVideoModalSecondary'], 'videoModal');
  bindModal(['openCrisisModal'], 'crisisModal');

  /* ---------- 6. Map Info Card Close & Reopen ---------- */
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

  /* ---------- 7. Dynamic Article Renderer (article.html) ---------- */
  const articleBody = document.getElementById('articleBody');
  if (articleBody) {
    const articles = {
      'child-psychology': {
        category: 'ДИТЯЧА ПСИХОЛОГІЯ',
        title: 'Особливості дитячої психології: коли варто звернутися по підтримку',
        author: 'Ірина Савченко',
        authorImg: 'assets/images/team-iryna.jpg',
        date: '18 листопада 2026',
        heroImg: 'assets/images/blog-1.jpg',
        paragraphs: [
          'Діти не завжди вміють описати словами те, що їх тривожить. Замість фрази «я боюся» або «мені самотньо» батьки частіше помічають зміни у сні, апетиті, успішності в школі чи різкі емоційні реакції.',
          'Важливо відрізняти природні вікові етапи дорослішання від станів, у яких дитині справді потрібна м’яка професійна підтримка. Звернення до дитячого психолога не означає, що з батьківством щось «не так» — це турбота про емоційну безпеку дитини.'
        ],
        heading: 'Коли консультація буде особливо корисною',
        bullets: [
          'З’явилися тривалі нічні страхи, тривожність перед школою або садочком.',
          'Дитина різко замкнулася в собі, уникає однолітків або втратила інтерес до улюблених ігор.',
          'Родина переживає переїзд, розлучення, втрату близьких чи адаптацію до нових обставин.',
          'Батькам складно впоратися з частими істериками або конфліктами у підлітковому віці.'
        ],
        closing: 'На першу зустріч зазвичай приходять батьки (або разом із дитиною), щоб у спокійній атмосфері обговорити запит і обрати формат гри, арт-терапії чи розмовного супроводу.'
      },
      'how-to-trust-psychologist': {
        category: 'ПОЧАТОК ТЕРАПІЇ',
        title: 'Як довіритися психологу та подолати страх першої консультації',
        author: 'Гулак Єлізавета Артемівна',
        authorImg: 'assets/images/team-olena.jpg',
        date: '26 листопада 2026',
        heroImg: 'assets/images/blog-2.jpg',
        paragraphs: [
          'Сумніви перед першим записом до психолога — цілком природні. Нам буває непросто говорити про вразливість із незнайомою людиною, особливо якщо в минулому був досвід знецінення або нерозуміння.',
          'Хороша новина в тому, що довіра не зобов’язана з’явитися з першої хвилини. Вона формується поступово — через відчуття поваги до ваших кордонів, відсутність осуду та зрозумілі правила співпраці.'
        ],
        heading: 'На що звернути увагу на перших 1–3 зустрічах',
        bullets: [
          'Чи почуваєтеся ви в безпеці, коли говорите про свої сумніви чи мовчите.',
          'Чи пояснює терапевт правила конфіденційності, перенесення сесій і підхід, у якому працює.',
          'Чи поважає фахівець ваш темп і не нав’язує готових життєвих рішень.',
          'Чи має спеціаліст профільну освіту, сертифікацію та регулярну супервізію.'
        ],
        closing: 'Ви завжди маєте право ставити психологу запитання про його досвід або чесно сказати, якщо якесь запитання зараз здається занадто складним. Саме з такої чесності починається справжня терапевтична опора.'
      },
      'couples-therapy': {
        category: 'СТОСУНКИ',
        title: 'Кому і коли потрібна парна терапія: не лише у моменти кризи',
        author: 'Ірина Савченко',
        authorImg: 'assets/images/team-iryna.jpg',
        date: '4 грудня 2026',
        heroImg: 'assets/images/blog-3.jpg',
        paragraphs: [
          'Часто пари звертаються до сімейного психолога лише тоді, коли втома й образи накопичувалися роками. Проте парна терапія ефективна не тільки для «порятунку» стосунків, а й як профілактика перед важливими спільними рішеннями.',
          'На сесії психолог не виступає суддею і не визначає, хто правий. Завдання фахівця — допомогти обом партнерам почути справжні потреби за взаємними докорами.'
        ],
        heading: 'Із якими запитами найчастіше приходять пари',
        bullets: [
          'Повторювані сварки через побут, фінанси чи розподіл обов’язків, які не приводять до рішень.',
          'Відчуття емоційної дистанції, самотності вдвох або втрати близькості.',
          'Адаптація до народження дитини, переїзду чи зміни життєвих ролей.',
          'Відновлення довіри після складних подій або прозоре обговорення майбутнього.'
        ],
        closing: 'Навіть кілька структурованих розмов у присутності нейтрального фахівця допомагають знизити напругу й повернути парі відчуття спільної команди.'
      }
    };

    const params = new URLSearchParams(window.location.search);
    const slug = params.get('slug') && articles[params.get('slug')] ? params.get('slug') : 'how-to-trust-psychologist';
    const data = articles[slug];

    document.title = `${data.title} — Ясність Психологія`;
    document.getElementById('articleCategory').textContent = data.category;
    document.getElementById('articleTitle').textContent = data.title;
    document.getElementById('articleAuthorName').textContent = data.author;
    document.getElementById('articleAuthorImg').src = data.authorImg;
    document.getElementById('articleDate').textContent = data.date;
    document.getElementById('articleHeroImg').src = data.heroImg;
    document.getElementById('articleHeroImg').alt = data.title;

    articleBody.innerHTML = [
      ...data.paragraphs.map((p) => `<p>${p}</p>`),
      `<h2>${data.heading}</h2>`,
      `<ul>${data.bullets.map((b) => `<li>${b}</li>`).join('')}</ul>`,
      `<p>${data.closing}</p>`
    ].join('');

    const relatedGrid = document.getElementById('relatedArticlesGrid');
    if (relatedGrid) {
      relatedGrid.innerHTML = Object.entries(articles)
        .filter(([key]) => key !== slug)
        .map(([key, item]) => `
          <article class="blog-card blog-card--elevated">
            <a href="article.html?slug=${key}" class="blog-thumb-link">
              <img src="${item.heroImg}" alt="${item.title}">
            </a>
            <div class="blog-card-body">
              <time class="blog-date">${item.date}</time>
              <h3 class="blog-title"><a href="article.html?slug=${key}">${item.title}</a></h3>
              <p class="body-text">${item.paragraphs[0]}</p>
            </div>
          </article>
        `).join('');
    }
  }
})();
