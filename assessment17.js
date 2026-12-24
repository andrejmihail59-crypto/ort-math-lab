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
  let current, settings, me, index = 0, timer, serverTime, sending = false, status = '', questionLanguage;

  const { t, date:dateText } = window.AGARTUU_I18N;
  const examView=window.AGARTUU_EXAM21;
  const partName = code => t(...sections[code]);
  async function api(path, payload) {
    const response = await fetch(path, { cache: 'no-store', ...(payload && {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload)
    }) });
    if (!response.ok) throw Object.assign(Error('Request failed'),await response.json().catch(()=>({})));
    return response.json();
  }
  const accountPath = '/api/account/assessment17';
  const positionKey = attempt => 'ag181:assessment:' + me?.profileId + ':' + attempt.id;
  function position(attempt) {
    try {
      const saved = JSON.parse(sessionStorage.getItem(positionKey(attempt)) || 'null');
      if (saved?.part === attempt.part && Number.isInteger(saved.index) && saved.index >= 0 && saved.index < attempt.questions.length)
        return saved.index;
    } catch {}
    return 0;
  }
  const query = new URLSearchParams(location.search);
  let historyPage = null, selected = null;
  const historyOpen = query.has('history') || query.has('result');
  const elapsed = seconds => Number.isInteger(seconds) ? (Math.floor(seconds / 60) + ' ' +
    t('мүн', 'мин') + ' ' + seconds % 60 + ' ' + t('сек', 'с')) : '—';
  const modeName = mode => mode === 'full' ? t('Толук сынак', 'Полный экзамен') : t('Математика I–II', 'Математика I–II');
  const paperLink = id => 'assessment17.html?history=1&result=' + encodeURIComponent(id);
  const btn = (label, action, kind = 'ag16-plain') =>
    `<button type="button" class="ag16-btn ${kind}" data-action="${action}">${label}</button>`;
  const math = (selector, value) => { const target = root.querySelector(selector); if (target) window.AGARTUU_QUESTION_FORMAT.renderText(target, value); };
  function tools() {
    return `<a class="ag16-btn ag16-plain" href="ort-platform.html#setup">${t('Сынамык ОРТ', 'Пробный ОРТ')}</a>`;
  }
  function setup() {
    const modes = settings?.modes || {};
    const bankMessages = {
      missing: t('Купуя сынак банкы туташтырылган эмес.', 'Закрытый банк экзамена пока не подключён.'),
      invalid: t('Купуя сынак банкы текшерүүдөн өткөн жок.', 'Закрытый банк экзамена не прошёл проверку.'),
      insufficient: t('Толук сынак үчүн бекитилген суроолор жетишсиз.', 'Для полного экзамена недостаточно допущенных заданий.')
    };
    return `<header class="ag-study-header"><h1>${t('Сервердик сынак', 'Серверный экзамен')}</h1>
      <p>${t('Жооптор жыйынтык чыккандан кийин ачылат.', 'Ответы открываются после завершения попытки.')}</p></header>
      <section class="ag16-panel ag-study-panel">
      ${me?.email ? `<label>${t('Тесттин тили', 'Язык теста')}
        <select id="assessmentLanguage"><option value="ky">Кыргызча</option><option value="ru">Русский</option></select></label>
        <div class="ag16-actions">
        ${historyOpen ? `<a class="ag16-btn ag16-primary" href="assessment17.html">${t('Сынакты тандоо','Выбрать экзамен')}</a>` : ''}
        ${!historyOpen && modes.full ? btn(t('Толук сынакты баштоо', 'Начать полный экзамен'), 'full', 'ag16-primary') : ''}
        ${!historyOpen && modes.mathematics ? btn(t('Математика I–II · 60 суроо', 'Математика I–II · 60 заданий'), 'mathematics', 'ag16-primary') : ''}
        ${tools()}</div>` : `<a class="ag16-btn ag16-primary" href="login14.html?next=%2Fassessment17.html">${t('Аккаунтка кирүү', 'Войти в аккаунт')}</a> ${tools()}`}
      ${!modes.full ? `<p>${bankMessages[settings?.readiness] || t('Сынактын жеткиликтүүлүгү ырастала элек.', 'Доступность экзамена пока не подтверждена.')}</p>` : ''}
      ${Number.isInteger(settings?.variants) && settings.variants > 0
        ? `<p>${t('Жеткиликтүү варианттар','Доступные варианты')} · ${settings.variants}</p>` : ''}
      ${settings?.source ? `<a href="${esc(settings.source)}">${t('ЦООМОнун 2026-жылкы брошюрасы', 'Брошюра ЦООМО за 2026 год')}</a>` : ''}
      </section>`;
  }
  const readingView = {open:true, numbered:true};
  function questionMarkup(attempt) {
    const question = attempt.questions[index];
    const answered = attempt.answered;
    const title = partName(attempt.sections[attempt.part]);
    return `<div class="ag-exam-grid">
      <section class="ag16-panel ag-exam-work">
        <header class="ag-exam-heading exam21-live-header"><div><p>${modeName(attempt.mode)} · ${title}</p><h1>${index + 1} / ${attempt.questions.length}</h1></div>
          <output class="ag-exam-clock" id="assessmentClock" role="timer"></output><span class="exam21-timer-note" role="status" hidden>${t('Бир мүнөттөн аз убакыт калды','Осталось меньше минуты')}</span></header>
        <p class="exam21-progress-label">${t('Жооп берилген','Есть ответ')} · ${answered} / ${attempt.total}</p><progress max="${attempt.total}" value="${answered}" aria-label="${t('Жооптор', 'Ответы')}"></progress>
        ${attempt.sections[attempt.part] === 'A' && index === 0 ? `<p class="ag-comparison-instruction"><span>${t('А жана Б колонкаларындагы чоңдуктарды салыштырыңыз.', 'Сравните величины в колонках А и Б.')}</span><small>${window.AGARTUU_QUESTION_FORMAT.comparisonKey(attempt.language)}</small></p>` : ''}
        <p class="ag-question-prompt ag-clean-prompt" id="assessmentPrompt" ${question.prompt ? '' : 'hidden'}></p>
        ${question.passage ? '<details class="ag-exam-passage"><summary>' + t('Текстти окуу', 'Открыть текст') + '</summary></details>' : ''}
        ${question.diagram ? `<div class="ag-exam-diagram" aria-label="${t('Чийме', 'Чертёж')}">${svg[question.diagram] || ''}</div>` : ''}
        ${question.columns ? `<div class="ag-compare">
          <div><b>${t('Колонка А', 'Колонка А')}</b><span id="assessmentColA"></span></div>
          <div><b>${t('Колонка Б', 'Колонка Б')}</b><span id="assessmentColB"></span></div></div>` : ''}
        <div class="ag-exam-choices">${question.options.map((_, i) => `<button type="button" data-choice="${i}" aria-pressed="${question.choice === i}">
          <b>${'АБВГД'[i]}</b><span id="assessmentChoice${i}"></span></button>`).join('')}</div>
        <div class="ag16-actions ag181-exam-actions">${index ? btn(t('Мурунку', 'Назад'), 'previous') : ''}
        <button type="button" class="ag16-btn ag16-plain" data-ag-exam-map aria-expanded="false">${t('Суроолор','Вопросы')}</button>
        ${btn(question.flagged ? t('Белгини алып салуу', 'Снять отметку') : t('Белгилөө', 'Отметить'), 'flag')}
        ${index + 1 < attempt.questions.length ? btn(t('Кийинки', 'Далее'), 'next', 'ag16-primary') : btn(t('Аяктоо','Завершить'),'advance','ag16-primary')}</div>
      </section>
      <aside class="ag16-panel ag-exam-map" data-ag-exam-questions><h2>${t('Суроолор', 'Вопросы')}</h2>
      <div class="ag-exam-numbers">${attempt.questions.map((row, i) => `<button type="button" data-index="${i}"
          class="${row.choice === null ? '' : 'answered'}${row.flagged ? ' flagged' : ''}" aria-label="${i+1} · ${row.choice === null ? t('Жооп жок','Без ответа') : t('Жооп берилген','Есть ответ')}" ${i === index ? 'aria-current="step"' : ''}>${i + 1}${examView.answerMark(row.choice!==null,row.flagged)}</button>`).join('')}</div>
      ${btn(attempt.part + 1 === attempt.sections.length ? t('Тестти аяктоо', 'Завершить тест') :
        t('Бөлүмдү аяктоо', 'Завершить раздел'), 'advance')}</aside></div>`;
  }
  function historyMarkup(page) {
    const rows = page?.items || [];
    return `<section class="ag16-panel ag-study-panel" id="assessmentHistory">
      <h2>${t('Сервердик сынактардын тарыхы', 'История серверных экзаменов')}</h2>
      ${rows.length ? `<ol class="ag-assessment-history">${rows.map(row => `<li><a href="${paperLink(row.id)}">
        <strong>${modeName(row.mode)} · ${esc(row.score)} / ${esc(row.maximum)}</strong>
        <span>${esc(dateText(row.date,{time:true}))} · ${elapsed(row.elapsed)}</span></a></li>`).join('')}</ol>
        <div class="ag16-actions">
          ${page.offset > 0 ? btn(t('Мурунку барак', 'Предыдущая страница'), 'history-prev') : ''}
          ${page.offset + rows.length < page.total ? btn(t('Кийинки барак', 'Следующая страница'), 'history-next') : ''}
        </div>` : `<p>${t('Аяктаган сынак азырынча жок.', 'Завершённых экзаменов пока нет.')}</p>`}
    </section>`;
  }
  function review(record) {
    const previous=(current?.history || []).filter(row=>row.id!==record.id && row.mode===record.mode &&
      row.language===record.language && row.maximum===record.maximum && row.total===record.total && Date.parse(row.date)<Date.parse(record.date))
      .sort((a,b)=>Date.parse(b.date)-Date.parse(a.date))[0];
    const unanswered=record.breakdown.every(row=>Number.isInteger(row.answered))
      ? record.breakdown.reduce((sum,row)=>sum+row.total-row.answered,0) : null;
    const certificate=record.certificate21;
    const empty=record.mode==='full' && unanswered===record.total;
    return `<section class="ag16-panel ag-study-panel" id="assessmentResult">
      <h1>${t('Тесттин жыйынтыгы', 'Результат теста')}</h1>
      <p>${modeName(record.mode)} · ${esc(dateText(record.date,{time:true}))}</p>
      ${examView.report({...record,unanswered,name:certificate?.name || me?.profile?.name,rows:record.review,
        previous:previous?.score,target:me?.profile?.target})}
      ${certificate ? `<div class="exam21-award"><strong>${esc(certificate.level)}</strong>
        ${btn(t('Сертификатты көрүү','Посмотреть сертификат'),'certificate','ag16-primary')}</div>` : empty ? `<p>${t('Сертификат алуу үчүн сынакта жооп берүү керек.','Для получения сертификата необходимо ответить хотя бы на одно задание.')}</p>` : ''}
      ${record.review ? '<section data-answer-review></section>' :
          `<p>${t('Бул эски сынакта суроо деңгээлиндеги материал сакталган эмес.',
            'Для этой ранней попытки подробный разбор заданий не сохранился.')}</p>`}</section>`;
  }
  async function openHistory(offset = 0) {
    if (!me?.email || current?.attempt) return;
    try {
      historyPage = await api(accountPath + '/history?offset=' + offset);
      const id = query.get('result');
      if (id && !selected) selected = (await api(accountPath + '/history/' + encodeURIComponent(id))).result;
    } catch {
      status = t('Тарых азыр жеткиликсиз.', 'История сейчас недоступна.');
    }
    display();
  }
  function display() {
    const attempt = current?.attempt;
    const last = selected || (!historyOpen && current?.last);
    document.body.classList.toggle('ag-study-testing', Boolean(attempt));
    root.lang = window.AGARTUU_I18N.language;
    root.setAttribute('aria-busy', String(sending));
    root.innerHTML = attempt ? questionMarkup(attempt) : (last ? review(last) : '') + setup() +
      (historyOpen && me?.email ? historyMarkup(historyPage) : me?.email ? `<p><a class="ag16-btn ag16-plain" href="?history=1">${t(
        'Сынактардын тарыхы','История экзаменов')}</a></p>` : '');
    const state = `<p role="status" class="ag-study-status">${esc(status)}</p>`;
    if (attempt) root.querySelector('.ag-exam-heading').insertAdjacentHTML('afterend', state);
    else root.insertAdjacentHTML('beforeend', state);
    if (attempt) {
      const question = attempt.questions[index];
      for (const element of root.querySelectorAll('#assessmentPrompt,#assessmentPassage,.ag-compare,.ag-exam-choices')) element.lang = attempt.language;
      const format = window.AGARTUU_QUESTION_FORMAT;
      math('#assessmentPrompt', format.notation(question.prompt));
      format.mountReading(root.querySelector('.ag-exam-passage'), question.passage, attempt.language, readingView, question.prompt);
      question.columns?.forEach((text, i) => math(i ? '#assessmentColB' : '#assessmentColA', format.notation(text)));
      if(!question.columns)question.options.forEach((text, i) => math('#assessmentChoice' + i, attempt.sections[attempt.part]==='B'?format.notation(text):text));
      updateTime(false);
    } else {
      const select = document.getElementById('assessmentLanguage');
      if (select) select.value = questionLanguage || window.AGARTUU_I18N.language;
      if (last?.review) window.AGARTUU_ANSWER_REVIEW.mount(root.querySelector('[data-answer-review]'),
        last.review.map(row=>({...row,aiSource:'assessment',resultId:last.id})),{
        language:last.language, figure:row=>Object.hasOwn(svg,row.diagram) ? svg[row.diagram] : ''
      });
      if (last) examView.mountVideos(root,last.language);
    }
  }
  function apply(record) {
    const previous = current?.attempt;
    current = record;
    clearInterval(timer);
    if (record.attempt) {
      if (previous?.id !== record.attempt.id || previous?.part !== record.attempt.part) index = position(record.attempt);
      questionLanguage = record.attempt.language;
      serverTime = performance.now() + (record.attempt.deadline - record.attempt.serverNow);
      timer = setInterval(updateTime, 250);
    }
    if (previous && !record.attempt) try { sessionStorage.removeItem(positionKey(previous)); } catch {}
    display();
    if (previous && !record.attempt && record.last?.id === previous.id && record.last.correct / record.last.total >= .8) {
      window.AGARTUU_MOTION?.celebrate(root, 'exam:' + record.last.id);
    }
  }
  function updateTime(poll = true) {
    const clock = document.getElementById('assessmentClock');
    if (!clock) return;
    const left = Math.max(0, Math.ceil((serverTime - performance.now()) / 1000));
    clock.value=examView.clock(left);
    clock.classList.toggle('exam21-time-low',left<=60);
    root.querySelector('.exam21-timer-note').hidden=left>60;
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
    } catch (error) {
      sending = false;
      status = error.code==='TARIFF_LIMIT' ? window.AGARTUU16.tariffMessage(error.code) :
        t('Байланыш үзүлдү. Дагы аракет кылыңыз.', 'Связь прервана. Попробуйте ещё раз.');
      display();
      if (payload === undefined) timer = setTimeout(() => send(), 5000);
    }
  }
  root.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button || button.hasAttribute('data-ag-exam-map') || sending) return;
    const { action, choice, index: jump } = button.dataset;
    const attempt = current?.attempt;
    if (action === 'history-prev' || action === 'history-next') {
      openHistory(historyPage.offset + (action === 'history-next' ? 20 : -20));
      return;
    }
    if (action === 'full' || action === 'mathematics') {
      send({ action: 'start', mode: action, language: document.getElementById('assessmentLanguage').value });
      return;
    }
    if (action==='certificate') {
      const certificate=(selected || current?.last)?.certificate21;
      if (certificate) window.AGARTUU_ACHIEVEMENT21.show(certificate,button);
      return;
    }
    if (!attempt) return;
    if (jump !== undefined || action === 'next' || action === 'previous') {
      index = jump === undefined ? index + (action === 'next' ? 1 : -1) : Number(jump);
      try { sessionStorage.setItem(positionKey(attempt), JSON.stringify({ part:attempt.part,index })); } catch {}
      display();
      const focus = root.querySelector('#assessmentPrompt:not([hidden])') || root.querySelector('.ag-compare');
      if (focus) { focus.tabIndex = -1; focus.focus(); }
      return;
    }
    const { id, part } = attempt, { key, flagged } = attempt.questions[index];
    if (choice !== undefined) send({ id, part, action: 'choose', key, choice: Number(choice) });
    if (action === 'flag') send({ id, part, action, key, flagged: !flagged });
    if (action === 'advance' && window.confirm(t('Бөлүмдү аяктайсызбы?', 'Завершить раздел?'))) send({ id, part, action });
  });
  window.addEventListener('ag:language', () => { if (settings) display(); });
  root.addEventListener('change', event => { if (event.target.id === 'assessmentLanguage') questionLanguage = event.target.value; });
  Promise.all([api('/api/assessment17/status'), window.AGARTUU16.account]).then(async ([config, account]) => {
    settings = config;
    me = account;
    if (account.email) {
      await send();
      if (historyOpen) await openHistory();
    }
    else display();
  }).catch(() => { status = t('Сынак азыр жеткиликсиз.', 'Экзамен сейчас недоступен.'); display(); });
})();
