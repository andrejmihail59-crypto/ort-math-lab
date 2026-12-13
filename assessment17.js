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
  const partName = code => t(...sections[code]);
  async function api(path, payload) {
    const response = await fetch(path, { cache: 'no-store', ...(payload && {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload)
    }) });
    if (!response.ok) throw Error('Request failed');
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
      ${!modes.full ? `<p>${t('Толук сервердик сынак үчүн беш бөлүмдүн купуя суроолору текшерилип бүтүшү керек.',
        'Для полного серверного экзамена требуется проверенный закрытый банк всех пяти разделов.')}</p>` : ''}
      ${settings?.source ? `<a href="${esc(settings.source)}">${t('ЦООМОнун 2026-жылкы брошюрасы', 'Брошюра ЦООМО за 2026 год')}</a>` : ''}
      </section>`;
  }
  const readingView = {open:true, numbered:false};
  function questionMarkup(attempt) {
    const question = attempt.questions[index];
    const answered = attempt.questions.filter(row => row.choice !== null).length;
    const title = partName(attempt.sections[attempt.part]);
    return `<div class="ag-exam-grid">
      <section class="ag16-panel ag-exam-work">
        <header class="ag-exam-heading"><div><p>${title}</p><h1>${index + 1} / ${attempt.questions.length}</h1></div>
          <output class="ag-exam-clock" id="assessmentClock" role="timer"></output></header>
        <progress max="${attempt.questions.length}" value="${answered}" aria-label="${t('Жооптор', 'Ответы')}"></progress>
        ${attempt.sections[attempt.part] === 'A' && index === 0 ? `<p class="ag-comparison-instruction">${t('А жана Б колонкаларындагы чоңдуктарды салыштырыңыз.', 'Сравните величины в колонках А и Б.')}</p>` : ''}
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
        ${index + 1 < attempt.questions.length ? btn(t('Кийинки', 'Далее'), 'next', 'ag16-primary') : ''}</div>
      </section>
      <aside class="ag16-panel ag-exam-map" data-ag-exam-questions><h2>${t('Суроолор', 'Вопросы')}</h2>
      <div class="ag-exam-numbers">${attempt.questions.map((row, i) => `<button type="button" data-index="${i}"
          class="${row.choice === null ? '' : 'answered'}${row.flagged ? ' flagged' : ''}" aria-label="${i+1} · ${row.choice === null ? t('Жооп жок','Без ответа') : t('Жооп берилген','Есть ответ')}" ${i === index ? 'aria-current="step"' : ''}>${i + 1}</button>`).join('')}</div>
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
  function topicReport(record) {
    const byTopic = new Map();
    for (const row of record.review || []) {
      if (!row.topic) continue;
      const key = row.section + ':' + row.topic;
      const topic = byTopic.get(key) || { name: row.topic, section: row.section, right: 0, total: 0 };
      topic.right += Number(row.choice === row.answer);
      topic.total++;
      byTopic.set(key, topic);
    }
    const strong = [...byTopic.values()].filter(row=>row.total>=3 && row.right/row.total >= .75)
      .sort((a,b)=>b.right/b.total-a.right/a.total).slice(0,3);
    const improve = [...byTopic.values()].filter(row=>row.total>=3 && row.right/row.total < .75)
      .sort((a,b)=>a.right/a.total-b.right/b.total).slice(0,3);
    const format = rows => `<ul>${rows.map(row=>`<li>${esc(row.name)} · ${row.right}/${row.total}</li>`).join('')}</ul>`;
    return `${strong.length ? `<h3>${t('Күчтүү темалар','Сильные темы')}</h3>${format(strong)}` : ''}
    ${improve.length ? `<h3>${t('Кайталоо планы','План повторения')}</h3>${format(improve)}
      <p>${t('Алгач тиешелүү эрежени окуп, жооп берилбеген жана жаңылыш суроолорду кайра чыгарып көрүңүз.',
        'Повторите правило для этих тем и разберите пропущенные задания и ошибки.')}</p>
      <div class="ag16-actions">${[...new Set(improve.map(row=>row.section))].map(code=>
        `<a class="ag16-btn ag16-plain" href="topics.html#section-${code}">${partName(code)}</a>`).join('')}</div>` : ''}`;
  }
  function review(record) {
    const detail = record.review;
    return `<section class="ag16-panel ag-study-panel" id="assessmentResult">
      <h1>${t('Тесттин жыйынтыгы', 'Результат теста')} · ${record.score} / ${record.maximum}</h1>
      <p>${modeName(record.mode)} · ${esc(dateText(record.date,{time:true}))} · ${elapsed(record.elapsed)}</p>
      ${record.mode === 'full' ? `<p>${t('AGARTUU машыгуу баллы','Тренировочная шкала AGARTUU')}</p>` : ''}
      <ul>${record.breakdown.map(row => `<li>${partName(row.section)} · ${row.correct} ${t('туура','верных')}
        · ${row.answered - row.correct} ${t('туура эмес','ошибок')} · ${row.total - row.answered} ${t('жоопсуз','пропущено')}
        · ${elapsed(row.elapsed)}</li>`).join('')}</ul>
      ${detail ? topicReport(record) + detail.map((row, i) => `<details class="ag-exam-review">
        <summary><span data-assessment-math>${i + 1}. ${esc(row.prompt)}</span> · ${row.choice === null
          ? t('Жоопсуз','Пропущено') : row.choice === row.answer ? t('Туура','Верно') : t('Туура эмес','Ошибка')}</summary>
        ${row.passage ? `<blockquote data-assessment-math>${esc(row.passage)}</blockquote>` : ''}
        ${svg[row.diagram] ? `<div class="ag-exam-diagram">${svg[row.diagram]}</div>` : ''}
        ${row.columns ? `<div class="ag-compare">${row.columns.map((column, index) =>
          `<div><b>${t('Колонка','Колонка')} ${'АБ'[index]}</b><span data-assessment-math>${esc(column)}</span></div>`).join('')}</div>` : ''}
        <p>${t('Сиздин жооп', 'Ваш ответ')} · <span data-assessment-math>${esc(row.options[row.choice] ?? '—')}</span></p>
        <p>${t('Туура жооп', 'Правильный ответ')} · <span data-assessment-math>${esc(row.options[row.answer])}</span></p>
        <p data-assessment-math>${esc(row.explanation)}</p></details>`).join('') :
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
    root.innerHTML = attempt ? questionMarkup(attempt) : setup() + (last ? review(last) : '') +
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
      format.mountReading(root.querySelector('.ag-exam-passage'), question.passage, attempt.language, readingView);
      question.columns?.forEach((text, i) => math(i ? '#assessmentColB' : '#assessmentColA', format.notation(text)));
      question.options.forEach((text, i) => math('#assessmentChoice' + i, text));
      updateTime(false);
    } else {
      const select = document.getElementById('assessmentLanguage');
      if (select) select.value = questionLanguage || window.AGARTUU_I18N.language;
      root.querySelectorAll('[data-assessment-math]').forEach(element=>window.AGARTUU_MATH.text(element,element.textContent));
    }
  }
  function apply(record) {
    const previous = current?.attempt;
    current = record;
    clearInterval(timer);
    if (record.attempt) {
      if (previous?.id !== record.attempt.id || previous?.part !== record.attempt.part) index = position(record.attempt);
      questionLanguage = record.attempt.language;
      serverTime = performance.now() + record.attempt.seconds * 1000;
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
