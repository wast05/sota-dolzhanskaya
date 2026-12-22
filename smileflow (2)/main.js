(() => {
  const cards = [...document.querySelectorAll('.shelf-card')];
  const activeIndex = document.querySelector('#active-index');
  const detailIndex = document.querySelector('#detail-index');
  const detailTitle = document.querySelector('#detail-title');
  const detailDescription = document.querySelector('#detail-description');
  const detailCta = document.querySelector('#detail-cta');

  function setActiveCard(card) {
    cards.forEach((item) => {
      const selected = item === card;
      item.classList.toggle('is-active', selected);
      item.setAttribute('aria-pressed', String(selected));
    });
    const { index, title, description } = card.dataset;
    activeIndex.textContent = index;
    detailIndex.textContent = index;
    detailTitle.textContent = title;
    detailDescription.textContent = description;
    detailCta.href = '#contacts';
  }

  cards.forEach((card) => card.addEventListener('click', () => setActiveCard(card)));

  const serviceDialog = document.querySelector('#service-dialog');
  const serviceDialogTitle = document.querySelector('#service-dialog-title');
  const serviceDialogDetails = document.querySelector('#service-dialog-details');
  document.querySelectorAll('.service-row').forEach((row) => row.addEventListener('click', () => {
    serviceDialogTitle.textContent = row.dataset.title;
    serviceDialogDetails.textContent = row.dataset.details;
    serviceDialog.showModal();
  }));
  document.querySelector('.dialog-close').addEventListener('click', () => serviceDialog.close());
  serviceDialog.addEventListener('click', (event) => {
    if (event.target === serviceDialog) serviceDialog.close();
  });

  const menuToggle = document.querySelector('.menu-toggle');
  const mainNav = document.querySelector('.main-nav');
  menuToggle.addEventListener('click', () => {
    const open = menuToggle.getAttribute('aria-expanded') !== 'true';
    menuToggle.setAttribute('aria-expanded', String(open));
    menuToggle.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
    mainNav.classList.toggle('is-open', open);
  });
  mainNav.querySelectorAll('a').forEach((link) => link.addEventListener('click', () => {
    menuToggle.setAttribute('aria-expanded', 'false');
    menuToggle.setAttribute('aria-label', 'Открыть меню');
    mainNav.classList.remove('is-open');
  }));

  const liveStatus = document.querySelector('#live-status');
  if (liveStatus) {
    const seasonName = liveStatus.dataset.season === 'summer' ? 'summer' : 'winter';
    const schedules = {
      winter: { label: 'Зимний режим', open: 9 * 60, close: 16 * 60, days: new Set([0, 2, 3, 4, 5, 6]) },
      summer: { label: 'Летний режим', open: 9 * 60, close: 19 * 60, days: new Set([0, 1, 2, 3, 4, 5, 6]) },
    };
    const schedule = schedules[seasonName];
    const title = liveStatus.querySelector('#live-status-title');
    const detail = liveStatus.querySelector('#live-status-detail');
    const weekdayIndex = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
    const weekdayName = ['в воскресенье', 'в понедельник', 'во вторник', 'в среду', 'в четверг', 'в пятницу', 'в субботу'];
    const clock = new Intl.DateTimeFormat('en-US', { timeZone: 'Europe/Moscow', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
    const timeLabel = (minutes) => `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;

    function refreshLiveStatus() {
      const parts = Object.fromEntries(clock.formatToParts(new Date()).map((part) => [part.type, part.value]));
      const today = weekdayIndex[parts.weekday];
      const currentMinutes = Number(parts.hour) * 60 + Number(parts.minute);
      const canOpenToday = schedule.days.has(today);
      liveStatus.classList.remove('is-loading', 'is-open', 'is-closed');

      if (canOpenToday && currentMinutes >= schedule.open && currentMinutes < schedule.close) {
        liveStatus.classList.add('is-open');
        title.textContent = `Открыто · до ${timeLabel(schedule.close)}`;
        detail.textContent = `${schedule.label} · сегодня до ${timeLabel(schedule.close)}`;
        return;
      }

      liveStatus.classList.add('is-closed');
      title.textContent = 'Сейчас закрыто';
      if (canOpenToday && currentMinutes < schedule.open) {
        detail.textContent = `Откроемся сегодня в ${timeLabel(schedule.open)} · ${schedule.label.toLowerCase()}`;
        return;
      }

      for (let offset = 1; offset <= 7; offset += 1) {
        const nextDay = (today + offset) % 7;
        if (!schedule.days.has(nextDay)) continue;
        const when = offset === 1 ? 'завтра' : weekdayName[nextDay];
        detail.textContent = `Откроемся ${when} в ${timeLabel(schedule.open)} · ${schedule.label.toLowerCase()}`;
        return;
      }
    }

    refreshLiveStatus();
    window.setInterval(refreshLiveStatus, 60_000);
  }

  const deviceSelect = document.querySelector('#problem-device');
  const issueSelect = document.querySelector('#problem-issue');
  const modelInput = document.querySelector('#device-model');
  const messagePreview = document.querySelector('#message-preview');
  const whatsappLink = document.querySelector('#message-whatsapp');
  const smsLink = document.querySelector('#message-sms');
  if (deviceSelect && issueSelect && modelInput && messagePreview && whatsappLink && smsLink) {
    const issueOptions = {
      'Телефон': ['Не включается', 'Не заряжается', 'Разбит экран', 'Быстро садится батарея', 'Проблема со связью', 'Другая неисправность'],
      'Планшет': ['Не включается', 'Не заряжается', 'Разбит экран', 'Быстро садится батарея', 'Другая неисправность'],
      'Ноутбук или компьютер': ['Не включается', 'Не заряжается', 'Медленно работает', 'Проблема с программами', 'Другая неисправность'],
      'Другое устройство': ['Не включается', 'Не работает как обычно', 'Нужна настройка', 'Другая неисправность'],
    };
    const updateMessage = () => {
      const model = modelInput.value.trim() || 'модель пока не указана';
      const message = `Здравствуйте! Нужна помощь с устройством: ${deviceSelect.value}. Модель: ${model}. Проблема: ${issueSelect.value.toLowerCase()}. Подскажите, пожалуйста, можно ли помочь и сколько примерно будет стоить работа?`;
      messagePreview.textContent = message;
      whatsappLink.href = `https://wa.me/79286618121?text=${encodeURIComponent(message)}`;
      smsLink.href = `sms:+79286618121?body=${encodeURIComponent(message)}`;
    };

    deviceSelect.addEventListener('change', () => {
      const previousIssue = issueSelect.value;
      issueSelect.replaceChildren(...issueOptions[deviceSelect.value].map((issue) => new Option(issue, issue)));
      if ([...issueSelect.options].some((option) => option.value === previousIssue)) issueSelect.value = previousIssue;
      updateMessage();
    });
    issueSelect.addEventListener('change', updateMessage);
    modelInput.addEventListener('input', updateMessage);
    document.querySelector('#message-builder').addEventListener('submit', (event) => event.preventDefault());
    updateMessage();
  }

  const revealTargets = document.querySelectorAll('.intro-band, .section-heading, .shelf-shell, .service-head, .service-image-wrap, .service-row, .world-copy, .world-image, .contact-text, .contact-actions');
  if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const observer = new IntersectionObserver((entries, currentObserver) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('in-view');
        currentObserver.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -30px 0px' });
    revealTargets.forEach((element) => {
      element.classList.add('reveal');
      observer.observe(element);
    });
  }
})();
