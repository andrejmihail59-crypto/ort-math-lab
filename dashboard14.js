(() => {
  'use strict';
  const root = document.getElementById('dashboard14');
  const { icon } = window.AG_UI;
  const profile = window.ORT_PROFILE12;
  const home = window.AGARTUU16;
  const t = home.t || (ky => ky);
  const escape = value => String(value ?? '').replace(/[&<>"']/g, character =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
  const api = async url => {
    const response = await fetch(url, { cache: 'no-store' });
    return response.ok ? response.json() : null;
  };
  const numeral = value => Number.isSafeInteger(value) ? new Intl.NumberFormat('ru-RU').format(value) : '—';
  const average = values => values.length ? Math.round(values.reduce((sum, value) => sum + value, 0) / values.length) : null;
  const button = (title, path, glyph = 'arrow', plain = false) =>
    `<a class="ed-btn ${plain ? '' : 'ed-primary'}" href="${path}">${title} ${icon(glyph)}</a>`;
  const panel = (title, content) => `<section class="ag-panel"><h3>${title}</h3>${content}</section>`;
  const empty = message => `<p class="ag-home-note">${message}</p>`;
  const stat = (label, value, glyph) =>
    `<article class="ag-metric"><span class="ag-metric-icon">${icon(glyph)}</span><small>${label}</small><strong>${numeral(value)}</strong></article>`;
  const section = (title, content, id = '') =>
    `<section${id ? ' id="' + id + '"' : ''}><div class="ag-section-title"><h2>${title}</h2></div>${content}</section>`;

  function localState() {
    try { return JSON.parse(localStorage.getItem(profile.key('ort_platform_6_state')) || '{}'); }
    catch { return {}; }
  }
  function chart(rows) {
    const latest = rows.slice(-10);
    if (!latest.length) return bodyEmpty(t('Тест тапшыргандан кийин баллдар бул жерде көрүнөт.', 'Здесь появятся результаты после прохождения теста.'));
    const x = i => latest.length === 1 ? 245 : 37 + 418 * i / (latest.length - 1);
    const y = score => 136 - Math.max(0, Math.min(245, score)) / 245 * 112;
    const points = latest.map((row, i) => `${x(i)},${y(row.score)}`).join(' ');
    const label = t('Акыркы ' + latest.length + ' тесттин баллдары', 'Баллы за последние ' + latest.length + ' тестов');
    return `<svg class="ag-chart" viewBox="0 0 470 153" role="img" aria-label="${label}">
      ${[0, 60, 120, 180, 245].map(value => `<line x1="36" y1="${y(value)}" x2="459" y2="${y(value)}" stroke="var(--ed-line)" stroke-dasharray="4 4"/><text x="29" y="${y(value) + 4}" text-anchor="end" fill="var(--ed-sub)" font-size="11">${value}</text>`).join('')}
      <polyline points="${points}" fill="none" stroke="var(--ag-chart)" stroke-linejoin="round" stroke-width="3"/>
      ${latest.map((row, i) => `<circle cx="${x(i)}" cy="${y(row.score)}" r="5" fill="var(--ag-chart)"><title>${row.score}/245</title></circle>`).join('')}
    </svg><p class="ag-home-note">${t('Машыгуу баллы / 245', 'Тренировочный балл / 245')}</p>`;
  }
  const bodyEmpty = value => `<div class="ag-empty">${icon('chart')}${empty(value)}</div>`;

  function tile(key, title, url) {
    const entry = home.entry?.(key);
    if (!entry) return '';
    return `<a class="ag-tile" href="${url || entry.url}"><span class="ag-tile-icon">${icon(entry.symbol)}</span><span class="ag-tile-text"><b>${title || entry.title}</b></span><span class="ag-tile-arrow">${icon('chevron')}</span></a>`;
  }
  function modules(entries) {
    return `<section><div class="ag-section-title"><h2>${t('Негизги бөлүмдөр', 'Основные разделы')}</h2></div>
      <div class="ag-modules" id="agModules">${entries.map(entry => Array.isArray(entry) ? tile(...entry) : tile(entry)).join('')}</div></section>`;
  }
  function offlineModule(offline) {
    return section(t('Оффлайн машыгуу', 'Офлайн-практика'),
      `<div class="ag-panel"><p>${offline ? t('Интернет байланышы жок. Мурда жүктөлгөн бөлүмдөр жеткиликтүү.', 'Нет соединения. Доступны ранее загруженные разделы.')
        : t('Барактарды алдын ала онлайн ачыңыз. Ошондо сакталган теория менен тапшырмаларды интернетсиз да колдоно аласыз.', 'Откройте нужные страницы онлайн заранее, чтобы пользоваться загруженной теорией и заданиями без интернета.')}</p>
        <div class="ag-home-actions">${button(t('Темалар', 'Темы'), 'topics.html', 'book', true)}
        ${button(t('Предметтик машыгуу', 'Предметная практика'), 'subject15.html', 'subject', true)}</div>
        <p>${t('QR NEXUS жана аккаунтту синхрондоштуруу үчүн интернет керек.', 'Для QR NEXUS и синхронизации аккаунта требуется интернет.')}</p></div>`, 'offline');
  }
  function bannerCounts(values) {
    const counts = [
      [values.mainTopics, t('негизги тема', 'основные темы')],
      [values.mainQuestions, t('негизги суроо', 'основные вопросы')],
      [values.subjects, t('кошумча предмет', 'предметы')]
    ];
    return counts.map(([value, name]) => `<div><strong>${numeral(value)}</strong><small>${name}</small></div>`).join('');
  }

  function banner(values) {
    return `<section class="ag-welcome"><div class="ag-welcome-copy">
      <span class="ag-kicker"><span></span>${t('САНАРИПТИК БИЛИМ БЕРҮҮ', 'ЦИФРОВОЕ ОБРАЗОВАНИЕ')}</span>
      <h1>${t('Билимден башталган', 'Будущее начинается')} <em>${t('келечек.', 'со знаний.')}</em></h1>
      <p>${t('Негизги жана кошумча ОРТга даярдануу, интерактивдүү тесттер жана темалар бир платформада.',
        'Подготовка к основному и предметным тестам ОРТ, интерактивные задания и темы в одной платформе.')}</p>
      <div class="ag-welcome-stats">${bannerCounts(values)}</div></div>
      <div class="ag-welcome-visual" aria-hidden="true"><img src="icons/agartuu-logo.png" alt=""></div></section>`;
  }

  function roles() {
    const choices = [
      ['teacher', 'board', t('Мугалиммин', 'Я учитель'), t('Сабактарды, группаларды жана QR таймаштарды уюштуруңуз.', 'Организуйте занятия, группы и QR-турниры.')],
      ['student', 'book', t('Окуучумун', 'Я ученик'), t('Тест тапшыр, темаларды өздөштүр жана баллдарыңды көзөмөлдө.', 'Решайте тесты, изучайте темы и следите за баллами.')]
    ];
    return `<section id="roleSelection"><header class="ag-entry-heading">
      <h2>${t('Ким катары киресиз?', 'Как вы хотите войти?')}</h2><p>${t('Өзүңүзгө ылайык кабинетти тандаңыз.', 'Выберите подходящий кабинет.')}</p></header>
      <div class="ag-roles-grid">${choices.map(([role, glyph, title, detail]) => `<article class="ag-role">
        <span class="ag-tile-icon">${icon(glyph)}</span><h2>${title}</h2><p>${detail}</p>
        <a class="ed-btn ed-primary" data-role="${role}" href="login14.html?role=${role}">${t('Кабинетке кирүү', 'Войти в кабинет')} ${icon('arrow')}</a></article>`).join('')}</div>
      <div class="ag-guest-choice">${button(t('Аккаунтсуз машыгуу', 'Практика без аккаунта'), '#practice', 'arrow', true)}</div></section>`;
  }

  const catalogCache = 'agartuu16_public_catalog';
  async function latestCatalog() {
    const record = await api('/api/catalog').catch(() => null);
    if (record && ['mainTopics', 'mainQuestions', 'subjects'].every(key => Number.isSafeInteger(record[key]) && record[key] >= 0)) {
      try { localStorage.setItem(catalogCache, JSON.stringify(record)); } catch {}
      return record;
    }
    try { return JSON.parse(localStorage.getItem(catalogCache) || 'null'); }
    catch { return null; }
  }

  let guestView;
  function guest(catalog, offline = false) {
    const values = catalog || {};
    const practice = Boolean(home.isPractice?.());
    guestView = { catalog, offline };
    const note = offline ? `<p class="ed-note" role="status">${t('Сервер жеткиликсиз. Мурда ачылган материалдар менен машыгууга болот.',
      'Сервер недоступен. Вы можете заниматься по ранее открытым материалам.')}</p>` : '';
    root.innerHTML = practice
      ? banner(values) + note + `<div class="ag-home-actions"><button id="agChooseRole" class="ed-btn" type="button">${t('Кирүү жолун тандоо', 'Выбрать способ входа')}</button></div>
        ${modules(['exam', 'topics', 'subjects', 'guide', 'logic', 'calculator', 'join'])}${offlineModule(offline)}`
      : banner(values) + roles() + note;
    root.setAttribute('aria-busy', 'false');
    const chooser = document.getElementById('agChooseRole');
    if (chooser) chooser.onclick = () => {
      try { sessionStorage.removeItem('agartuu16_guest_practice'); } catch {}
      location.assign('index.html');
    };
    if (typeof location !== 'undefined') {
      if (location.hash === '#offline') document.getElementById('offline')?.scrollIntoView();
      if (location.hash === '#practice') document.getElementById('agModules')?.scrollIntoView();
      if (location.hash === '#roleSelection') document.getElementById('roleSelection')?.scrollIntoView();
    }
  }
  if (typeof window.addEventListener === 'function') window.addEventListener('hashchange', () => {
    if (!guestView) return;
    if (guestView.offline && location.hash === '#practice' && profile.id) {
      profile.activate('');
      location.reload();
      return;
    }
    guest(guestView.catalog, guestView.offline);
  });

  function greeting(me) {
    const hour = new Date().getHours();
    const hello = hour < 12 ? t('Кутман таң', 'Доброе утро') : hour < 18 ? t('Кутман күн', 'Добрый день') : t('Кутман кеч', 'Добрый вечер');
    return me.profile?.name ? `${hello}, ${escape(me.profile.name)}!` : hello + '!';
  }
  function frame(me, kind, metrics, main, aside) {
    root.innerHTML = `<section class="ag-hero ag-dashboard-head"><div class="ag-identity">
      ${me.profile?.photo ? `<img src="${escape(me.profile.photo)}" alt="">` : ''}<div>
      <span class="ag-kicker">${kind}</span><h1>${greeting(me)}</h1></div></div></section>
      ${metrics ? '<div class="ag-metrics">'+metrics+'</div>' : ''}
      <div class="ag-workspace"><div>${main}</div><aside class="ag-insights">${aside}</aside></div>`;
    root.setAttribute('aria-busy', 'false');
    if (typeof location !== 'undefined' && location.hash === '#offline') {
      const offline = document.getElementById('offline');
      if (offline) { offline.open = true; offline.scrollIntoView(); }
    }
  }

  function student(me, rows) {
    const state = localState();
    const history = new Map((state.history || []).map(row => [row.id, row]));
    for (const row of rows) if (!history.has(row.id)) history.set(row.id, row);
    const scores = [...history.values()].filter(row => Number.isFinite(row.score) &&
      (row.maxScore ?? 245) === 245 && ['full', 'exam', 'short-exam'].includes(row.mode))
      .sort((a, b) => String(a.completedAt || a.day).localeCompare(String(b.completedAt || b.day)));
    const last = scores.at(-1);
    const intent = (() => { try { return sessionStorage.getItem('agartuu16_teacher_intent') === 'yes'; } catch { return false; } })();
    const tasks = [
      ['exam', state.draft ? t('Тестти улантуу', 'Продолжить тест') : undefined, state.draft ? 'ort-platform.html#resume' : undefined],
      'topics', 'calculator', 'mistakes', 'results', 'groups'
    ];
    frame(me, t('Окуучунун кабинети', 'Кабинет ученика'), '',
      `${intent ? `<p class="ed-note">${t('Бул аккаунт окуучу катары катталган.', 'Этот аккаунт зарегистрирован как ученический.')} <a href="account.html#teacherApplication">${t('Мугалим укугуна өтүнмө берүңүз', 'Подать заявку на роль учителя')}</a></p>` : ''}
       ${modules(tasks)}<details class="ag-home-offline" id="offline"><summary>${t('Оффлайн машыгуу', 'Офлайн-практика')}</summary>
       <p>${t('Интернетсиз окуу үчүн керектүү теманы алдын ала онлайн ачыңыз.', 'Откройте нужные темы заранее для работы без интернета.')}</p></details>`,
      panel(t('Даярдануунун жүрүшү', 'Прогресс подготовки'), `<dl class="ag-progress-values">
        <div><dt>${t('Орточо балл', 'Средний балл')}</dt><dd><strong>${numeral(average(scores.map(row => row.score)))}</strong></dd></div>
        <div><dt>${t('Акыркы тест', 'Последний тест')}</dt><dd>${last ? last.score+' / 245' : '—'}</dd></div></dl>${chart(scores)}`));
  }

  function teacher(me, classroom) {
    const groups = (classroom?.groups || []).filter(group => group.owned);
    const pupils = new Map();
    for (const group of groups) for (const member of group.members || []) pupils.set(member.id, member);
    const scores = [...pupils.values()].map(pupil => pupil.average).filter(Number.isFinite);
    const tasks = groups.reduce((sum, group) => sum + (group.assignments || []).reduce((n, task) => n + (task.submissions || []).filter(s => !s.reviewedAt).length, 0), 0);
    const classes = groups.length ? `<ul class="ag-home-pairs">${groups.slice(0, 5).map(group =>
      `<li><span>${escape(group.name)}</span><b>${group.members?.length || 0}</b></li>`).join('')}</ul>` : empty(t('Азырынча группа жок.', 'Групп пока нет.'));
    frame(me, t('Мугалимдин кабинети', 'Кабинет учителя'),
      stat(t('Окуучулар', 'Ученики'), classroom ? pupils.size : null, 'account') +
      stat(t('Группалар', 'Группы'), classroom ? groups.length : null, 'users') +
      stat(t('Орточо машыгуу баллы', 'Средний тренировочный балл'), average(scores), 'chart'),
      modules([['live', t('QR таймаш баштоо', 'Начать QR-турнир')], 'teacher', 'classroom', 'bank', 'groupResults']),
      panel('AGARTUU Classroom', classes + `<p class="ag-home-note">${tasks} ${t('жооп текшерүүнү күтүп жатат.', 'ответов ждут проверки.')}</p>`));
  }
  (async () => {
    const catalog = latestCatalog();
    try {
      const me = await home.account;
      const expected = me.profileId || '';
      if (profile.id !== expected) { profile.activate(expected); location.reload(); return; }
      if (!me.email) {
        guest(null);
        const record = await catalog;
        if (record && guestView) {
          guestView.catalog = record;
          const counters = root.querySelector?.('.ag-welcome-stats');
          if (counters) counters.innerHTML = bannerCounts(record);
        }
        return;
      }
      const view = me.viewMode || me.role;
      if (view === 'admin' && me.superAdmin && typeof location !== 'undefined') {
        location.replace('admin16.html');
        return;
      }
      const teaches = ['teacher', 'admin'].includes(view);
      const data = await api('/api/account/' + (teaches ? 'classroom' : 'results')).catch(() => null);
      if (teaches) teacher(me, data);
      else student(me, data?.results || []);
    } catch { guest(await catalog, true); }
  })();
})();
