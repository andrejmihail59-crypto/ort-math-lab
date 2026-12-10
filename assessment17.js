(() => {
  'use strict';

  const root = document.getElementById('assessment17');
  const esc = value => String(value ?? '').replace(/[&<>"']/g, char =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
  const sections = {
    A: ['Колонкалар', 'Сравнения'], B: ['Математика', 'Математика'],
    C: ['Аналогия жана сүйлөм толуктоо', 'Аналогии и дополнение предложений'],
    D: ['Окуп түшүнүү', 'Чтение и понимание'], E: ['Практикалык грамматика', 'Практическая грамматика']
  };
  const svg = {
    triangle: '<svg viewBox="0 0 245 112" role="img"><path d="M44 16V91H217Z M44 78H57V91"/><text x="27" y="14">A</text><text x="26" y="105">B</text><text x="219" y="105">C</text><text x="18" y="57">7</text><text x="120" y="108">24</text></svg>',
    lines: '<svg viewBox="0 0 190 150" role="img"><path d="M20 125H168M40 10V138 M40 111L91 9 M40 27L152 139"/><circle cx="68" cy="55" r="3"/><text x="165" y="142">x</text><text x="26" y="14">y</text></svg>',
    'right-distance': '<svg viewBox="0 0 245 125" role="img"><path d="M55 14V102H197Z M55 89H68V102"/><text x="104" y="53">13</text><text x="111" y="120">5</text></svg>'
  };
  let current, settings, me, index = 0, timer, serverTime, sending = false, status = '', language;

  const t = (ky, ru) => language === 'ru' ? ru : ky;
  const partName = code => t(...sections[code]);
  async function api(path, payload) {
    const response = await fetch(path, { cache: 'no-store', ...(payload && {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload)
    }) });
    if (!response.ok) throw Error('Request failed');
    return response.json();
  }
  const accountPath = '/api/account/assessment17';
  const btn = (label, action, kind = 'ag16-plain') =>
    `<button type="button" class="ag16-btn ${kind}" data-action="${action}">${label}</button>`;
  const math = (selector, value) => { const target = root.querySelector(selector); if (target) window.AGARTUU_MATH.text(target, value); };
  function tools() {
    return `<a class="ag16-btn ag16-plain" href="ort-platform.html#setup">${t('Пробный ОРТ', 'Пробный ОРТ')}</a>`;
  }
  function setup() {
    const modes = settings?.modes || {};
    return `<header class="ag-study-header"><h1>${t('Сервердик сынак', 'Серверный экзамен')}</h1>
      <p>${t('Жооптор жыйынтык чыккандан кийин ачылат.', 'Ответы открываются после завершения попытки.')}</p></header>
      <section class="ag16-panel ag-study-panel">
      ${me?.email ? `<label>${t('Тесттин тили', 'Язык теста')}
        <select id="assessmentLanguage"><option value="ky">Кыргызча</option><option value="ru">Русский</option></select></label>
        <div class="ag16-actions">
        ${modes.full ? btn(t('Толук сынакты баштоо', 'Начать полный экзамен'), 'full', 'ag16-primary') : ''}
        ${modes.mathematics ? btn(t('Математика I–II · 60 суроо', 'Математика I–II · 60 заданий'), 'mathematics', 'ag16-primary') : ''}
        ${tools()}</div>` : `<a class="ag16-btn ag16-primary" href="login14.html?next=%2Fassessment17.html">${t('Аккаунтка кирүү', 'Войти в аккаунт')}</a> ${tools()}`}
      ${!modes.full ? `<p>${t('Толук сервердик сынак үчүн беш бөлүмдүн купуя суроолору текшерилип бүтүшү керек.',
        'Для полного серверного экзамена требуется проверенный закрытый банк всех пяти разделов.')}</p>` : ''}
      ${settings?.source ? `<a href="${esc(settings.source)}">${t('ЦООМОнун 2026-жылкы брошюрасы', 'Брошюра ЦООМО за 2026 год')}</a>` : ''}
      </section>`;
  }
  function questionMarkup(attempt) {
    const question = attempt.questions[index];
    const answered = attempt.questions.filter(row => row.choice !== null).length;
    const title = partName(attempt.sections[attempt.part]);
    return `<div class="ag-exam-grid">
      <section class="ag16-panel ag-exam-work">
        <header class="ag-exam-heading"><div><p>${title}</p><h1>${index + 1} / ${attempt.questions.length}</h1></div>
          <output class="ag-exam-clock" id="assessmentClock" role="timer"></output></header>
        <progress max="${attempt.questions.length}" value="${answered}" aria-label="${t('Жооптор', 'Ответы')}"></progress>
        <p class="ag-question-prompt" id="assessmentPrompt"></p>
        ${question.passage ? '<details class="ag-exam-passage"><summary>' + t('Текстти окуу', 'Открыть текст') + '</summary><p id="assessmentPassage"></p></details>' : ''}
        ${question.diagram ? `<div class="ag-exam-diagram" aria-label="${t('Чийме', 'Чертёж')}">${svg[question.diagram] || ''}</div>` : ''}
        ${question.columns ? `<div class="ag-compare">
          <div><b>${t('Колонка А', 'Колонка А')}</b><span id="assessmentColA"></span></div>
          <div><b>${t('Колонка Б', 'Колонка Б')}</b><span id="assessmentColB"></span></div></div>` : ''}
        <div class="ag-exam-choices">${question.options.map((_, i) => `<button type="button" data-choice="${i}" aria-pressed="${question.choice === i}">
          <b>${'АБВГД'[i]}</b><span id="assessmentChoice${i}"></span></button>`).join('')}</div>
        <div class="ag16-actions">${index ? btn(t('Мурунку', 'Назад'), 'previous') : ''}
        ${btn(question.flagged ? t('Белгини алып салуу', 'Снять отметку') : t('Белгилөө', 'Отметить'), 'flag')}
        ${index + 1 < attempt.questions.length ? btn(t('Кийинки', 'Далее'), 'next', 'ag16-primary') : ''}</div>
      </section>
      <aside class="ag16-panel ag-exam-map"><h2>${t('Суроолор', 'Вопросы')}</h2>
      <div class="ag-exam-numbers">${attempt.questions.map((row, i) => `<button type="button" data-index="${i}"
          class="${row.choice === null ? '' : 'answered'}${row.flagged ? ' flagged' : ''}" ${i === index ? 'aria-current="step"' : ''}>${i + 1}</button>`).join('')}</div>
      ${btn(attempt.part + 1 === attempt.sections.length ? t('Тестти аяктоо', 'Завершить тест') :
        t('Бөлүмдү аяктоо', 'Завершить раздел'), 'advance')}</aside></div>`;
  }
  function review(record) {
    return `<section class="ag16-panel ag-study-panel" id="assessmentResult">
      <h1>${t('Тесттин жыйынтыгы', 'Результат теста')} · ${record.score} / ${record.maximum}</h1>
      <p>${record.correct} / ${record.total} ${t('туура жооп', 'верных ответов')}. ${record.mode === 'full' ?
        t('AGARTUU машыгуу баллы', 'Тренировочная шкала AGARTUU') : ''}</p>
      <ul>${record.breakdown.map(row => `<li>${partName(row.section)} · ${row.correct} / ${row.total}</li>`).join('')}</ul>
      ${record.review.map((row, i) => `<details class="ag-exam-review"><summary>${i + 1}. ${esc(row.prompt)}</summary>
        <p>${t('Сиздин жооп', 'Ваш ответ')} · ${esc(row.options[row.choice] ?? '—')}</p>
        <p>${t('Туура жооп', 'Правильный ответ')} · ${esc(row.options[row.answer])}</p>
        <p id="assessmentProof${i}"></p></details>`).join('')}</section>`;
  }
  function display() {
    const attempt = current?.attempt;
    const last = current?.last;
    document.body.classList.toggle('ag-study-testing', Boolean(attempt));
    root.lang = language;
    root.setAttribute('aria-busy', String(sending));
    root.innerHTML = attempt ? questionMarkup(attempt) : setup() + (last ? review(last) : '');
    root.insertAdjacentHTML('beforeend', `<p role="status" class="ag-study-status">${esc(status)}</p>`);
    if (attempt) {
      const question = attempt.questions[index];
      math('#assessmentPrompt', question.prompt);
      math('#assessmentPassage', question.passage);
      question.columns?.forEach((text, i) => math(i ? '#assessmentColB' : '#assessmentColA', text));
      question.options.forEach((text, i) => math('#assessmentChoice' + i, text));
      updateTime(false);
    } else {
      const select = document.getElementById('assessmentLanguage');
      if (select) select.value = language;
      last?.review.forEach((row, i) => math('#assessmentProof' + i, row.explanation));
    }
  }
  function apply(record) {
    const previous = current?.attempt;
    current = record;
    clearInterval(timer);
    if (record.attempt) {
      if (previous?.id !== record.attempt.id || previous?.part !== record.attempt.part) index = 0;
      language = record.attempt.language;
      serverTime = performance.now() + record.attempt.seconds * 1000;
      timer = setInterval(updateTime, 250);
    }
    display();
  }
  function updateTime(poll = true) {
    const clock = document.getElementById('assessmentClock');
    if (!clock) return;
    const left = Math.max(0, Math.ceil((serverTime - performance.now()) / 1000));
    clock.value = String(Math.floor(left / 60)).padStart(2, '0') + ':' + String(left % 60).padStart(2, '0');
    if (poll && !left && !sending) { clearInterval(timer); send(); }
  }
  async function send(payload) {
    if (sending) return;
    sending = true;
    try {
      status = '';
      const data = await api(accountPath, payload);
      sending = false;
      apply(data);
    } catch {
      sending = false;
      status = t('Байланыш үзүлдү. Дагы аракет кылыңыз.', 'Связь прервана. Попробуйте ещё раз.');
      display();
      if (payload === undefined) timer = setTimeout(() => send(), 5000);
    }
  }
  root.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button || sending) return;
    const { action, choice, index: jump } = button.dataset;
    const attempt = current?.attempt;
    if (action === 'full' || action === 'mathematics') {
      send({ action: 'start', mode: action, language: document.getElementById('assessmentLanguage').value });
      return;
    }
    if (!attempt) return;
    if (jump !== undefined || action === 'next' || action === 'previous') {
      index = jump === undefined ? index + (action === 'next' ? 1 : -1) : Number(jump);
      display();
      root.querySelector('#assessmentPrompt').tabIndex = -1;
      root.querySelector('#assessmentPrompt').focus();
      return;
    }
    const { id, part } = attempt, { key, flagged } = attempt.questions[index];
    if (choice !== undefined) send({ id, part, action: 'choose', key, choice: Number(choice) });
    if (action === 'flag') send({ id, part, action, key, flagged: !flagged });
    if (action === 'advance' && window.confirm(t('Бөлүмдү аяктайсызбы?', 'Завершить раздел?'))) send({ id, part, action });
  });
  language = window.AGARTUU16?.t('ky', 'ru') || 'ky';
  Promise.all([api('/api/assessment17/status'), window.AGARTUU16.account]).then(async ([config, account]) => {
    settings = config;
    me = account;
    language = window.AGARTUU16.t('ky', 'ru');
    if (account.email) await send();
    else display();
  }).catch(() => { status = t('Сынак азыр жеткиликсиз.', 'Экзамен сейчас недоступен.'); display(); });
})();
