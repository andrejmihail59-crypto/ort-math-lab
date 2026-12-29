(() => {
  'use strict';
  const root = document.getElementById('dashboard14');
  const { icon } = window.AG_UI;
  const profile = window.ORT_PROFILE12;
  const home = window.AGARTUU16;
  const t = home.t || (ky => ky);
  const escape = value => String(value ?? '').replace(/[&<>"']/g, character =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
  // A cancelled account load must not start a guest fetch in a departing document.
  let retired = false, revision = 0;
  const active = () => !retired && profile.isCurrent?.() !== false;
  window.addEventListener?.('pagehide', () => { retired = true; });
  window.addEventListener?.('pageshow', e => {
    // Revalidate the role and session on restoration from back-forward cache.
    if (e.persisted && retired) location.reload();
  });
  const api = async url => {
    if (!active()) return null;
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
      <span class="winter21-edition" lang="en">Winter Edition</span>
      <span class="ag-kicker winter21-kicker"><span></span>${t('САНАРИПТИК БИЛИМ БЕРҮҮ', 'ЦИФРОВОЕ ОБРАЗОВАНИЕ')}</span>
      <h1>${t('Билимден башталган', 'Будущее начинается')} <em>${t('келечек.', 'со знаний.')}</em></h1>
      <p>${t('Негизги жана кошумча ОРТга даярдануу, интерактивдүү тесттер жана темалар бир платформада.',
        'Подготовка к основному и предметным тестам ОРТ, интерактивные задания и темы в одной платформе.')}</p>
      <div class="ag-welcome-stats">${bannerCounts(values)}</div></div>
      <div class="ag-welcome-visual" aria-hidden="true"><img src="/icons/agartuu-standard.png" alt="" width="184" height="184" decoding="async"></div></section>`;
  }

  function roles() {
    const choices = [
      ['teacher', 'board', t('Мугалиммин', 'Я учитель'), t('Сабактарды, группаларды жана QR таймаштарды уюштуруңуз.', 'Организуйте занятия, группы и QR-турниры.')],
      ['student', 'book', t('Окуучумун', 'Я ученик'), t('Тест тапшыр, темаларды өздөштүр жана баллдарыңды көзөмөлдө.', 'Решайте тесты, изучайте темы и следите за баллами.')]
    ];
    return `<section id="roleSelection"><header class="ag-entry-heading">
      <h2>${t('Ким катары киресиз?', 'Как вы хотите войти?')}</h2><p>${t('Өзүңүзгө ылайык кабинетти тандаңыз.', 'Выберите подходящий кабинет.')}</p></header>
      <div class="ag-roles-grid">${choices.map(([role, glyph, title, detail]) => `<article class="ag-role">
        <span class="ag-tile-icon" aria-hidden="true">${icon(glyph)}</span><h2>${title}</h2><p>${detail}</p>
        <a class="ed-btn ed-primary" data-role="${role}" href="login14.html?role=${role}">${t('Кабинетке кирүү', 'Войти в кабинет')} ${icon('arrow')}</a></article>`).join('')}</div>
      <div class="ag-guest-choice">${button(t('Аккаунтсуз машыгуу', 'Практика без аккаунта'), '#practice', 'arrow', true)}
      <button class="ed-btn ag18-install" data-ag-install type="button">${icon('download')} ${t('AGARTUU тиркемесин орнотуу','Установить AGARTUU')}</button></div></section>`;
  }

  const catalogCache = 'agartuu16_public_catalog';
  async function latestCatalog() {
    const record = await api('/api/catalog').catch(() => null);
    if (record && ['mainTopics', 'mainQuestions', 'subjects'].every(key => Number.isSafeInteger(record[key]) && record[key] >= 0)) {
      try { localStorage.setItem(catalogCache, JSON.stringify(record)); } catch {}
      return record;
    }
    return cachedCatalog();
  }
  function cachedCatalog() {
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
  window.addEventListener?.('ag:language', () => { if (guestView) guest(guestView.catalog, guestView.offline); });

  function greeting(me) {
    const hour = new Date().getHours();
    const hello = hour < 12 ? t('Кутман таң', 'Доброе утро') : hour < 18 ? t('Кутман күн', 'Добрый день') : t('Кутман кеч', 'Добрый вечер');
    return me.profile?.name ? `${hello}, <span class="notranslate" translate="no">${escape(me.profile.name)}</span>!` : hello + '!';
  }
  function frame(me, kind, metrics, main, aside) {
    root.innerHTML = `<div class="ag18-layout ag18-teacher"><section class="ag-hero ag18-hero" data-ag-reveal>
      <div class="ag18-hero-copy"><p class="ag18-date">${kind}</p><h1>${greeting(me)}</h1>
      <div class="ag-home-actions">${button(t('QR таймаш баштоо','Начать QR-турнир'),'multiplayer.html','qr')}
        ${button('Smart Board','multiplayer.html#board','board',true)}
        ${button(t('Классты ачуу','Открыть класс'),'classroom13.html','users',true)}</div></div>
      <div class="ag18-hero-emblem" aria-hidden="true"><span>${icon('board')}</span></div></section>
      ${metrics ? '<div class="ag-metrics">'+metrics+'</div>' : ''}
      <div class="ag-workspace"><div>${main}</div><aside class="ag-insights">${aside}</aside></div></div>`;
    root.setAttribute('aria-busy', 'false');
  }

  async function student(me) {
    const token = ++revision;
    const model = await api('/api/account/dashboard18').catch(() => null);
    if (!active() || token !== revision) return;
    window.AGARTUU_DASHBOARD.render(root, me, model, { t, icon, escape, numeral, greeting, button }, Boolean(localState().draft));
    if (typeof location !== 'undefined' && location.hash === '#ranking') {
      const ranking = document.getElementById('ranking');
      const settings = ranking?.querySelector('details');
      if (settings) { settings.open = true; ranking.scrollIntoView({ block:'center' }); }
    }
    if (typeof location !== 'undefined' && location.hash === '#offline') {
      const offline = document.getElementById('offline');
      if (offline) { offline.open = true; offline.scrollIntoView(); }
    }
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
    if (profile.id) {
      root.innerHTML = `<div class="ag18-skeleton" aria-hidden="true"><div></div>${Array.from({length:4},()=>'<span></span>').join('')}</div>
        <span class="ag18-sr" role="status">${t('Кабинет жүктөлүүдө','Загружается кабинет')}</span>`;
    }
    let me;
    try { me = await home.account; }
    catch {
      // WebKit may reject a cancelled account GET before pagehide. The
      // offline view must not issue a new fetch on the retiring document.
      if (active()) guest(cachedCatalog(), true);
      return;
    }
    if (!active()) return;
    const expected = me.profileId || '';
    if (profile.id !== expected) { profile.activate(expected); location.reload(); return; }
    if (!me.email) {
      guest(null);
      const record = await latestCatalog();
      if (active() && record && guestView) {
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
    if (teaches) {
      const classroom = await api('/api/account/classroom').catch(() => null);
      if (!active()) return;
      teacher(me, classroom);
      window.addEventListener?.('ag:language', () => teacher(me, classroom));
    }
    else {
      window.addEventListener?.('ag18:refresh', () => student(me));
      window.addEventListener?.('hashchange', () => student(me));
      window.addEventListener?.('ag:language', () => student(me));
      await student(me);
    }
  })();
})();
