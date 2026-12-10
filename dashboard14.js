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

  function search() {
    const placeholder = t('Бөлүмдөрдү издөө', 'Найти раздел');
    return `<label class="ag-search">${icon('search')}<input id="ag16Search" type="search" placeholder="${placeholder}" aria-label="${placeholder}" aria-controls="agModules"></label>`;
  }
  function bindSearch() {
    const input = document.getElementById('ag16Search');
    if (!input) return;
    const modules = document.getElementById('agModules');
    const message = document.getElementById('agNoModules');
    input.oninput = () => {
      const query = input.value.toLocaleLowerCase().trim();
      let count = 0;
      for (const link of modules.querySelectorAll('.ag-tile')) {
        link.hidden = !link.textContent.toLocaleLowerCase().includes(query);
        if (!link.hidden) count++;
      }
      message.hidden = count !== 0;
    };
    input.onkeydown = event => { if (event.key === 'Escape') { input.value = ''; input.oninput(); } };
  }
  function tile(key, detail) {
    const entry = home.entry?.(key);
    if (!entry) return '';
    return `<a class="ag-tile" href="${entry.url}"><span class="ag-tile-icon">${icon(entry.symbol)}</span><span class="ag-tile-text"><b>${entry.title}</b>${detail ? '<small>' + detail + '</small>' : ''}</span><span class="ag-tile-arrow">${icon('chevron')}</span></a>`;
  }
  function modules(keys) {
    return `<section><div class="ag-section-title"><h2>${t('Негизги бөлүмдөр', 'Основные разделы')}</h2>${search()}</div>
      <div class="ag-modules" id="agModules">${keys.map(key => tile(key)).join('')}</div>
      <p class="ag-home-note" id="agNoModules" hidden>${t('Бөлүм табылган жок.', 'Раздел не найден.')}</p></section>`;
  }
  function offlineModule(offline) {
    return section(t('Оффлайн машыгуу', 'Офлайн-практика'),
      `<div class="ag-panel"><p>${offline ? t('Интернет байланышы жок. Мурда жүктөлгөн бөлүмдөр жеткиликтүү.', 'Нет соединения. Доступны ранее загруженные разделы.')
        : t('Барактарды алдын ала онлайн ачыңыз. Ошондо сакталган теория менен тапшырмаларды интернетсиз да колдоно аласыз.', 'Откройте нужные страницы онлайн заранее, чтобы пользоваться загруженной теорией и заданиями без интернета.')}</p>
        <div class="ag-home-actions">${button(t('Темалар', 'Темы'), 'topics.html', 'book', true)}
        ${button(t('Предметтик машыгуу', 'Предметная практика'), 'subject15.html', 'subject', true)}</div>
        <p>${t('QR NEXUS жана аккаунтту синхрондоштуруу үчүн интернет керек.', 'Для QR NEXUS и синхронизации аккаунта требуется интернет.')}</p></div>`, 'offline');
  }
  function banner(values) {
    const counts = [
      [values.mainTopics, t('негизги тема', 'основные темы')],
      [values.mainQuestions, t('негизги суроо', 'основные вопросы')],
      [values.subjects, t('кошумча предмет', 'предметы')]
    ];
    return `<section class="ag-welcome"><div class="ag-welcome-copy">
      <span class="ag-kicker"><span></span>${t('САНАРИПТИК БИЛИМ БЕРҮҮ', 'ЦИФРОВОЕ ОБРАЗОВАНИЕ')}</span>
      <h1>${t('Билимден башталган', 'Будущее начинается')} <em>${t('келечек.', 'со знаний.')}</em></h1>
      <p>${t('Негизги жана кошумча ОРТга даярдануу, интерактивдүү тесттер жана даярдануу планы — бир платформада.',
        'Подготовка к основному и предметным тестам ОРТ, интерактивные задания и план занятий в одной платформе.')}</p>
      <div class="ag-welcome-stats">${counts.map(([value, name]) => `<div><strong>${numeral(value)}</strong><small>${name}</small></div>`).join('')}</div></div>
      <div class="ag-welcome-visual" aria-hidden="true"><div class="ag-orbit"></div><div class="ag-orbit ag-orbit-two"></div><img src="icons/agartuu-logo.png" alt=""><span class="ag-visual-tag">AGARTUU · EDUCATION</span></div></section>`;
  }

  function roles() {
    const choices = [
      ['teacher', 'board', t('Мугалиммин', 'Я учитель'), t('Сабактарды, группаларды жана QR таймаштарды уюштуруңуз.', 'Организуйте занятия, группы и QR-турниры.')],
      ['student', 'book', t('Окуучумун', 'Я ученик'), t('Тест тапшыр, темаларды өздөштүр жана баллдарыңды көзөмөлдө.', 'Решайте тесты, изучайте темы и следите за баллами.')]
    ];
    return `<section id="roleSelection"><div class="ag-section-title"><div><span class="ag-eyebrow">${t('Баштоо', 'Начало работы')}</span>
      <h2>${t('Ким катары киресиз?', 'Как вы хотите войти?')}</h2><p>${t('Өзүңүзгө ылайык кабинетти тандаңыз.', 'Выберите подходящий кабинет.')}</p></div></div>
      <div class="ag-roles-grid">${choices.map(([role, glyph, title, detail]) => `<article class="ag-role">
        <span class="ag-tile-icon">${icon(glyph)}</span><h3>${title}</h3><p>${detail}</p>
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

  let announcements;
  function showAnnouncement() {
    announcements ||= api('/api/content16').then(data =>
      (data?.items || []).filter(row => row.kind === 'announcement').sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0]
    ).catch(() => null);
    announcements.then(latest => {
      const target = document.getElementById('homeAnnouncement');
      if (target && latest) {
        target.innerHTML = '<h3>' + escape(latest.title) + '</h3>' + empty(escape(latest.description)) +
          button(t('Бардык жарыялар', 'Все новости'), 'catalog16.html', 'arrow', true);
        target.hidden = false;
      }
    });
  }

  let guestView;
  function guest(catalog, offline = false) {
    const values = catalog || {};
    const practice = Boolean(home.isPractice?.());
    guestView = { catalog, offline };
    const note = offline ? `<p class="ed-note" role="status">${t('Сервер жеткиликсиз. Мурда ачылган материалдар менен машыгууга болот.',
      'Сервер недоступен. Вы можете заниматься по ранее открытым материалам.')}</p>` : '';
    root.innerHTML = banner(values) + note + (practice
      ? `<div class="ag-home-actions"><button id="agChooseRole" class="ed-btn" type="button">${t('Кирүү жолун тандоо', 'Выбрать способ входа')}</button></div>
        ${modules(['exam', 'topics', 'subjects', 'smart-study', 'tutor', 'videos', 'guide', 'join'])}${offlineModule(offline)}<aside class="ag-panel" id="homeAnnouncement" hidden></aside>`
      : roles());
    if (practice) showAnnouncement();
    root.setAttribute('aria-busy', 'false');
    bindSearch();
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
  function frame(me, kind, description, actions, metrics, main, aside) {
    root.innerHTML = `<section class="ag-hero"><div><div class="ag-identity">
      ${me.profile?.photo ? `<img src="${escape(me.profile.photo)}" alt="">` : ''}<div><span class="ag-kicker"><span></span>${kind}</span><h1>${greeting(me)}</h1></div></div>
      <p>${description}</p><div class="ag-home-actions">${actions}</div></div><img src="icons/agartuu-logo.png" alt=""></section>
      <div class="ag-metrics">${metrics}</div><div class="ag-workspace"><div>${main}</div><aside class="ag-insights">${aside}</aside></div>
      <aside class="ag-panel" id="homeAnnouncement" hidden></aside>`;
    root.setAttribute('aria-busy', 'false');
    bindSearch();
    showAnnouncement();
    if (typeof location !== 'undefined' && location.hash === '#offline') document.getElementById('offline')?.scrollIntoView();
  }
  const list = (items, fallback) => items.length ? `<ul class="ag-home-pairs">${items.map(item => '<li>' + item + '</li>').join('')}</ul>` : empty(fallback);

  function student(me, rows, subjects) {
    const state = localState();
    const history = new Map((state.history || []).map(row => [row.id, row]));
    for (const row of rows) if (!history.has(row.id)) history.set(row.id, row);
    const scores = [...history.values()].filter(row => Number.isFinite(row.score) && row.maxScore === 245 && ['full', 'exam', 'short-exam'].includes(row.mode))
      .sort((a, b) => String(a.completedAt || a.day).localeCompare(String(b.completedAt || b.day)));
    const points = scores.map(row => row.score);
    const breakdown = new Map();
    for (const row of scores.slice(-10)) for (const part of row.breakdown || []) {
      if (!part.total) continue;
      const data = breakdown.get(part.id) || { name: part.name, total: 0, correct: 0 };
      data.total += part.total;
      data.correct += part.correct;
      breakdown.set(part.id, data);
    }
    const weak = [...breakdown.values()].sort((a, b) => a.correct / a.total - b.correct / b.total).slice(0, 2);
    const actions = button(state.draft ? t('Тестти улантуу', 'Продолжить тест') : t('Сынамык ЖРТ баштоо', 'Начать пробный ОРТ'),
      state.draft ? 'ort-platform.html#resume' : 'ort-platform.html#setup') +
      button(t('Даярдануу планы', 'План подготовки'), 'ort-platform.html#plan', 'book', true);
    const recent = list(scores.slice(-5).reverse().map(row => `<span>${escape(row.date || row.day)}</span><b>${row.score} / 245</b>`), t('Тест тарыхы азырынча бош.', 'История тестов пока пуста.'));
    const bySubject = list(subjects.slice(-5).reverse().map(row => `<span>${escape(row.subjectName || row.subject)}</span><b>${row.score} / 150</b>`), t('Предметтик жыйынтык азырынча жок.', 'Предметных результатов пока нет.'));
    const target = me.profile?.target ? `<strong>${numeral(me.profile.target)} / 245</strong>` : empty(t('Максаттуу баллды орното элексиң.', 'Целевой балл пока не установлен.'));
    const suggestions = list(weak.map(part => `<span>${escape(part.name)}</span> <b>${Math.round(100 * part.correct / part.total)}%</b>`), t('Биринчи тесттен кийин сунуш көрсөтүлөт.', 'Рекомендации появятся после первого теста.'));
    const intent = (() => { try { return sessionStorage.getItem('agartuu16_teacher_intent') === 'yes'; } catch { return false; } })();
    frame(me, t('Окуучунун кабинети', 'Кабинет ученика'), t('Баллдарыңды жана кийинки даярдануу кадамдарыңды кара.', 'Проверьте свои баллы и следующие шаги подготовки.'), actions,
      stat(t('Акыркы балл / 245', 'Последний балл / 245'), points.at(-1), 'chart') +
      stat(t('Мыкты балл / 245', 'Лучший балл / 245'), points.length ? Math.max(...points) : null, 'chart') +
      stat(t('Орточо балл / 245', 'Средний балл / 245'), average(points), 'chart') +
      stat(t('Тапшырылган тесттер', 'Пройдено тестов'), history.size + subjects.length, 'exam'),
      `${intent ? `<p class="ed-note">${t('Бул аккаунт окуучу катары катталган.', 'Этот аккаунт зарегистрирован как ученический.')} <a href="account.html#teacherApplication">${t('Мугалим укугуна өтүнмө берүңүз', 'Подать заявку на роль учителя')}</a></p>` : ''}
       ${modules(['smart-study', 'diagnostic', 'calculator', 'tutor', 'exam', 'videos', 'mistakes', 'join', 'certificates'])}${offlineModule(false)}`,
      section(t('Даярдануунун жүрүшү', 'Прогресс подготовки'),
        panel(t('Баллдардын өсүшү', 'Динамика баллов'), chart(scores)) +
        panel(t('Акыркы сынамык тесттер', 'Последние пробные тесты'), recent) +
        panel(t('Предметтик тесттер', 'Предметные тесты'), bySubject) +
        panel(t('Жеке максат', 'Личная цель'), `<p>${target}</p>${button(t('Максатты өзгөртүү', 'Изменить цель'), 'account.html#settings', 'arrow', true)}`) +
        panel(t('Көбүрөөк машыга турган бөлүмдөр', 'Разделы для дополнительной практики'), suggestions +
          (weak.length ? button(t('Алсыз бөлүмдөргө машыгуу', 'Практика по слабым темам'), 'ort-platform.html#coach', 'arrow', true) : ''))));
  }

  function teacher(me, classroom, games) {
    const groups = (classroom?.groups || []).filter(group => group.owned);
    const pupils = new Map();
    for (const group of groups) for (const member of group.members || []) pupils.set(member.id, member);
    const activity = new Map();
    for (const member of pupils.values()) for (const row of member.progress || []) activity.set(member.id + row.id, row);
    const progress = [...activity.values()].sort((a, b) => a.day.localeCompare(b.day));
    const scores = [...pupils.values()].map(pupil => pupil.average).filter(Number.isFinite);
    const tasks = groups.reduce((sum, group) => sum + (group.assignments || []).reduce((n, task) => n + (task.submissions || []).filter(s => !s.reviewedAt).length, 0), 0);
    const recent = list((games || []).slice(-5).reverse().map(game => `<span>${escape(String(game.date).slice(0, 10))}</span><b>${game.players.length} ${t('катышуучу', 'участн.')}</b>`), t('Сакталган таймаш жок.', 'Сохранённых турниров пока нет.'));
    const classes = list(groups.map(group => `<a href="classroom13.html">${escape(group.name)}</a><b>${group.members?.length || 0}</b>`), t('Азырынча группа жок.', 'Групп пока нет.'));
    frame(me, t('Мугалимдин кабинети', 'Кабинет учителя'), t('Группаларыңдын машыгуу көрсөткүчтөрүн карап, тест же QR таймаш уюштур.', 'Следите за результатами групп, создавайте тесты и QR-турниры.'),
      button(t('QR таймаш баштоо', 'Начать QR-турнир'), 'multiplayer.html', 'qr') +
      button(t('Тест түзүү', 'Создать тест'), 'test-builder.html', 'exam', true),
      stat(t('Окуучулар', 'Ученики'), classroom ? pupils.size : null, 'account') +
      stat(t('Группалар', 'Группы'), classroom ? groups.length : null, 'users') +
      stat(t('Окуучулардын орточо баллы', 'Средний балл учеников'), average(scores), 'chart') +
      stat(t('Өткөрүлгөн таймаштар', 'Проведено турниров'), games?.length, 'qr'),
      modules(['teacher', 'classroom', 'live', 'builder', 'scan', 'formula', 'videos', 'certificates']),
      section(t('Топтун абалы', 'Состояние групп'),
        panel(t('Окуучулардын акыркы жыйынтыктары', 'Последние результаты учеников'), chart(progress)) +
        panel(t('Акыркы таймаштар', 'Последние турниры'), recent) +
        panel('AGARTUU Classroom', classes + `<p class="ag-home-note">${tasks} ${t('жооп текшерүүнү күтүп жатат.', 'ответов ждут проверки.')}</p>`)));
  }
  (async () => {
    const catalog = latestCatalog();
    try {
      const me = await home.account;
      const expected = me.profileId || '';
      if (profile.id !== expected) { profile.activate(expected); location.reload(); return; }
      if (!me.email) return guest(await catalog);
      const view = me.viewMode || me.role;
      if (view === 'admin' && me.superAdmin && typeof location !== 'undefined') {
        location.replace('admin16.html');
        return;
      }
      const paths = ['teacher', 'admin'].includes(view) ? ['classroom', 'live-history'] : ['results', 'subject-results'];
      const [first, second] = await Promise.all(paths.map(action => api('/api/account/' + action).catch(() => null)));
      if (paths[0] === 'classroom') teacher(me, first, second?.games);
      else student(me, first?.results || [], second?.results || []);
    } catch { guest(await catalog, true); }
  })();
})();
