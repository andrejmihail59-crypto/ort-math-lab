(() => {
  'use strict';

  const page = document.body.dataset.agPage;
  if (!page) return;
  const { icon } = window.AG_UI;
  const id = name => document.getElementById(name);
  const classic = page === 'home' && document.body.classList.contains('ag-home');
  const languageKey = 'agartuu_language_v16';
  const practiceKey = 'agartuu16_guest_practice';
  const read = (storage, key) => { try { return storage.getItem(key); } catch { return null; } };
  const save = (storage, key, value) => { try { storage.setItem(key, value); } catch {} };
  const clearPractice = () => { try { sessionStorage.removeItem(practiceKey); } catch {} };
  const isPractice = () => location.hash !== '#roleSelection' &&
    (['#practice', '#offline'].includes(location.hash) || read(sessionStorage, practiceKey) === 'yes');

  let language = read(localStorage, languageKey) === 'ru' ? 'ru' : 'ky';
  const t = (ky, ru) => language === 'ru' ? ru : ky;
  const entries = {
    home: ['home', 'index.html', 'Башкы бет', 'Главная'],
    exam: ['exam', 'ort-platform.html#setup', 'Пробный ОРТ', 'Пробный ОРТ'],
    topics: ['book', 'topics.html', 'ОРТ темалары', 'Темы ОРТ'],
    guide: ['book', 'study-guide.html', 'ОРТ колдонмосу', 'Руководство по ОРТ'],
    subjects: ['subject', 'subject15.html', 'Кошумча предметтер', 'Предметные тесты'],
    logic: ['logic', 'logic14.html', 'Логикалык табышмактар', 'Логические задачи'],
    calculator: ['chart', 'smart-study.html#calculator', 'ЖРТ калькулятору', 'Калькулятор ОРТ'],
    mistakes: ['logic', 'ort-platform.html#mistakes', 'Каталарым', 'Мои ошибки'],
    university: ['school', 'university.html', 'Университеттер', 'Университеты'],
    join: ['qr', 'join.html', 'QR таймашка кошулуу', 'Войти в QR-турнир'],
    groups: ['users', 'classroom13.html', 'Менин группам', 'Моя группа'],
    results: ['chart', 'ort-platform.html#home', 'Менин жыйынтыктарым', 'Мои результаты'],
    bank: ['book', 'question-bank17.html', 'Суроолор банкы', 'Банк вопросов'],
    teacher: ['board', 'formula.html#lessonMode', 'Сабак режими', 'Режим урока'],
    formula: ['board', 'formula.html', 'Такта жана формулалар', 'Доска и формулы'],
    live: ['qr', 'multiplayer.html', 'AGARTUU NEXUS', 'AGARTUU NEXUS'],
    classroom: ['users', 'classroom13.html', 'Менин группаларым', 'Мои группы'],
    groupResults: ['chart', 'classroom13.html#groupResults', 'Группалардын жыйынтыктары', 'Результаты групп'],
    account: ['account', 'account.html', 'Жеке кабинет', 'Личный кабинет'],
    settings: ['account', 'account.html#settings', 'Орнотуулар', 'Настройки'],
    control: ['chart', 'admin16.html', 'Жалпы маалымат', 'Обзор'],
    adminUsers: ['users', 'admin16.html#users', 'Колдонуучулар', 'Пользователи'],
    adminApplications: ['account', 'admin16.html#applications', 'Роль өтүнмөлөрү', 'Заявки на роли'],
    adminContent: ['book', 'admin16.html#content', 'Суроолор жана контент', 'Вопросы и контент'],
    adminSignatures: ['exam', 'admin16.html#signatures', 'Сертификаттар жана кол тамга', 'Сертификаты и подпись'],
    adminFeatures: ['settings', 'admin16.html#smart', 'Модулдар жана банк аудити', 'Модули и аудит банка'],
    adminFeedback: ['bell', 'admin16.html#feedback', 'Кайрылуулар', 'Обращения'],
    adminAudit: ['shield', 'admin16.html#audit', 'Audit Log', 'Журнал аудита']
  };
  const groups = {
    study: ['Билим алуу', 'Обучение'],
    smart: ['Даярдануу', 'Подготовка'],
    tools: ['Мугалимдин куралдары', 'Инструменты учителя'],
    platform: ['Платформа', 'Платформа'],
    account: ['Аккаунт', 'Аккаунт'],
    admin: ['Башкаруу', 'Управление'],
    content: ['Контент', 'Контент'],
    service: ['Система', 'Система']
  };
  const study = ['home', 'exam', 'topics', 'guide', 'subjects', 'logic'];
  const accountLinks = ['account', 'settings'];

  let role, expanded = false, collapsed = false, currentAccount, adminPending = 0;
  collapsed = read(localStorage, 'agartuu16_sidebar') === 'collapsed';

  function blocks() {
    if (role === 'admin') return [
      ['admin', ['control', 'adminUsers', 'adminApplications']],
      ['content', ['adminContent', 'adminSignatures']],
      ['service', ['adminFeatures', 'adminFeedback', 'adminAudit']],
      ['account', accountLinks]
    ];
    if (role === 'teacher') return [
      ['study', study], ['smart', ['calculator', 'university']],
      ['tools', ['bank', 'teacher', 'formula', 'live', 'classroom', 'groupResults']],
      ['account', accountLinks]
    ];
    if (role === 'student') return [
      ['study', study], ['smart', ['calculator', 'mistakes', 'university']],
      ['platform', ['join', 'groups', 'results']], ['account', accountLinks]
    ];
    if (isPractice()) return [
      ['study', study], ['smart', ['calculator', 'mistakes', 'university']], ['platform', ['join']]
    ];
    return [['study', ['home', 'topics', 'subjects', 'join']]];
  }

  if (!classic) {
    const sidebar = document.createElement('aside');
    sidebar.className = 'ag16-sidebar';
    sidebar.id = 'ag16Sidebar';
    sidebar.innerHTML = '<a class="ag16-brand" href="index.html"><img src="icons/icon-192.png" alt=""><span><b>AGARTUU</b><small>17.0</small></span></a><nav id="ag16Nav"></nav><div class="ag16-sidebar-foot">AGARTUU · 17.0</div>';
    const overlay = document.createElement('button');
    overlay.type = 'button';
    overlay.id = 'ag16Overlay';
    overlay.className = 'ag16-overlay';
    overlay.hidden = true;
    const toolbar = document.createElement('header');
    toolbar.className = 'ag16-toolbar';
    toolbar.innerHTML = '<button class="ag-square" id="ag16Toggle" type="button" aria-controls="ag16Sidebar"></button><span id="ag16Crumb"></span><div class="ag16-toolbar-actions"><select id="ag16Mode" hidden></select><button class="ag-square" id="ag16Theme" type="button"></button><a id="ag16Profile" class="ag16-profile" href="login14.html"><span></span></a><button class="ag-square" id="ag16Logout" type="button" hidden></button></div>';
    document.body.classList.add('ag16-shell');
    document.body.prepend(toolbar, sidebar, overlay);
  }

  const sidebar = id('ag16Sidebar');
  const overlay = id('ag16Overlay');
  const toggle = id('ag16Toggle');
  const mode = id('ag16Mode');
  const lang = id('ag16Language');
  const mobile = matchMedia('(max-width: 900px)');

  function label(element, text) {
    element.setAttribute('aria-label', text);
    element.title = text;
  }
  function theme() {
    const preference = read(localStorage, 'ort14_theme');
    const dark = preference ? preference === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
    document.body.classList.toggle('dark', dark);
    id('ag16Theme').innerHTML = icon(dark ? 'sun' : 'moon');
    label(id('ag16Theme'), dark ? t('Жарык режим', 'Светлая тема') : t('Караңгы режим', 'Тёмная тема'));
  }
  function updateSidebar() {
    document.body.classList.toggle('ag16-collapsed', collapsed && !mobile.matches);
    document.body.classList.toggle(classic ? 'ag-menu-open' : 'ag16-open', expanded && mobile.matches);
    toggle.setAttribute('aria-expanded', String(mobile.matches ? expanded : !collapsed));
    overlay.hidden = !expanded || !mobile.matches;
    sidebar.inert = mobile.matches && !expanded;
  }
  function close() { expanded = false; updateSidebar(); }
  toggle.innerHTML = icon('menu');
  toggle.onclick = () => {
    if (mobile.matches) expanded = !expanded;
    else {
      collapsed = !collapsed;
      save(localStorage, 'agartuu16_sidebar', collapsed ? 'collapsed' : 'expanded');
    }
    updateSidebar();
  };
  id('ag16Theme').onclick = () => {
    save(localStorage, 'ort14_theme', document.body.classList.contains('dark') ? 'light' : 'dark');
    theme();
  };
  overlay.onclick = () => { close(); toggle.focus(); };
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && expanded) { close(); toggle.focus(); }
  });
  mobile.addEventListener('change', close);
  sidebar.addEventListener('click', event => { if (event.target.closest('a')) close(); });
  updateSidebar();

  function selected() {
    const hash = location.hash.slice(1);
    if (page === 'control') return ({ users: 'adminUsers', applications: 'adminApplications', content: 'adminContent',
      signatures: 'adminSignatures', smart: 'adminFeatures', feedback: 'adminFeedback', audit: 'adminAudit' })[hash] || 'control';
    if (page === 'formula' && hash === 'lessonMode') return 'teacher';
    if (page === 'smart-study') return 'calculator';
    if (page === 'account' && hash === 'settings') return 'settings';
    if (page === 'exam' && hash === 'mistakes') return 'mistakes';
    if (page === 'exam' && hash === 'home') return 'results';
    if (page === 'classroom') return role === 'teacher' ? (hash === 'groupResults' ? 'groupResults' : 'classroom') : 'groups';
    return page;
  }
  function entry(key) {
    if (!entries[key]) return null;
    const [symbol, url, ky, ru] = entries[key];
    return { key, symbol, url, title: t(ky, ru) };
  }
  function navLink(key, footer = false) {
    const { symbol, url, title } = entry(key);
    const short = { home: t('Башкы', 'Главная'), subjects: t('Предмет', 'Предметы'), exam: t('Тест', 'Тест'),
      live: 'QR', join: 'QR', classroom: t('Группа', 'Группы'), account: t('Кабинет', 'Кабинет') };
    return `<a href="${url}" data-menu-key="${key}" title="${title}"${key === selected() ? ' aria-current="page"' : ''}${classic && !footer ? ' class="ag-navlink"' : ''}>${icon(symbol)}<span>${footer && short[key] ? short[key] : title}</span>${key === 'adminApplications' && adminPending ? `<span class="ag16-nav-count">${adminPending}</span>` : ''}</a>`;
  }
  function links() {
    if (classic) document.body.classList.toggle('ag-welcome-only', !role && !isPractice());
    const visible = blocks();
    const active = selected();
    id('ag16Crumb').textContent = entries[active] ? entry(active).title : document.title;
    id('ag16Nav').innerHTML = visible.map(([category, list]) =>
      classic ? `<div class="ag-navgroup"><span>${t(...groups[category])}</span>${list.map(key => navLink(key)).join('')}</div>`
        : `<section><h2>${t(...groups[category])}</h2>${list.map(key => navLink(key)).join('')}</section>`).join('');
    if (classic) {
      const keys = role === 'admin' ? ['control', 'adminUsers', 'adminApplications', 'account'] : role === 'teacher' ? ['home', 'classroom', 'live', 'account']
        : role === 'student' ? ['home', 'exam', 'subjects', 'join', 'account'] : ['home', 'topics', 'subjects', 'join'];
      id('ag16Bottom').innerHTML = keys.map(key => navLink(key, true)).join('');
    }
  }
  const searchButton = document.createElement('button');
  searchButton.className = 'ag-square';
  searchButton.id = 'ag17SearchButton';
  searchButton.type = 'button';
  searchButton.innerHTML = icon('search');
  id('ag16Theme').before(searchButton);
  let indexed;
  searchButton.onclick = () => {
    const dialog = document.createElement('dialog');
    dialog.className = 'ag17-search';
    const heading = document.createElement('h2');
    heading.id = 'ag17SearchHeading';
    heading.textContent = t('Платформа боюнча издөө', 'Поиск по платформе');
    dialog.setAttribute('aria-labelledby', heading.id);
    const input = document.createElement('input');
    input.type = 'search';
    input.placeholder = t('Тема, предмет же университет', 'Тема, предмет или университет');
    label(input, heading.textContent);
    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'ag-square';
    close.textContent = '×';
    label(close, t('Жабуу', 'Закрыть'));
    close.onclick = () => dialog.close();
    const top = document.createElement('header');
    top.append(heading, close);
    const list = document.createElement('ul');
    const feedback = document.createElement('p');
    feedback.setAttribute('role', 'status');
    const links = blocks().flatMap(([, keys]) => keys);
    const allowed = new Set(links);
    const menu = links.map(key => entry(key));
    let content = [];
    function render() {
      const query = input.value.trim().toLocaleLowerCase();
      const terms = query ? query.split(/\s+/) : [];
      const matches = (query ? [...menu, ...content] : menu).filter(item =>
        terms.every(word => (item.title + ' ' + (item.summary || '')).toLocaleLowerCase().includes(word))).slice(0, 12);
      list.replaceChildren(...matches.map(({ title, url, summary }) => {
        const row = document.createElement('li');
        const link = document.createElement('a');
        link.href = url;
        link.textContent = title;
        if (summary && !url.startsWith('topics.html#')) {
          const detail = document.createElement('small');
          detail.textContent = summary;
          link.append(detail);
        }
        link.onclick = () => dialog.close();
        row.append(link);
        return row;
      }));
      feedback.textContent = matches.length ? '' : t('Эч нерсе табылган жок.', 'По запросу ничего не найдено.');
    }
    dialog.append(top, input, list, feedback);
    dialog.addEventListener('close', () => dialog.remove(), { once: true });
    input.oninput = render;
    document.body.append(dialog);
    dialog.showModal();
    input.focus();
    render();
    if (['topics', 'subjects', 'university'].some(key => allowed.has(key))) {
      if (!indexed) indexed = fetch('/api/search-index').then(response => {
        if (!response.ok) throw Error();
        return response.json();
      }).catch(() => { indexed = null; return null; });
      indexed.then(result => {
        if (!dialog.open || !result) return;
        content = result.items.filter(item => allowed.has(item.area));
        render();
      });
    }
  };
  const bell = document.createElement('button');
  bell.type = 'button';
  bell.className = 'ag-square';
  bell.id = 'ag17Notifications';
  bell.innerHTML = icon('bell');
  bell.hidden = true;
  searchButton.before(bell);
  bell.onclick = async () => {
    const dialog = document.createElement('dialog');
    dialog.className = 'ag17-search';
    const title = document.createElement('h2');
    title.id = 'ag17NotificationsHeading';
    title.textContent = t('Билдирүүлөр', 'Уведомления');
    dialog.setAttribute('aria-labelledby', title.id);
    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'ag-square';
    close.textContent = '×';
    label(close, t('Жабуу', 'Закрыть'));
    close.onclick = () => dialog.close();
    const header = document.createElement('header');
    header.append(title, close);
    const notice = document.createElement('p');
    notice.setAttribute('role', 'status');
    notice.textContent = t('Жүктөлүүдө…', 'Загрузка…');
    const list = document.createElement('ul');
    dialog.append(header, notice, list);
    dialog.addEventListener('close', () => dialog.remove(), { once: true });
    document.body.append(dialog);
    dialog.showModal();
    const labels = { newApplication: ['Жаңы роль өтүнмөсү', 'Новая заявка на роль'], roleApproved: ['Өтүнмө кабыл алынды', 'Заявка одобрена'],
      roleRejected: ['Өтүнмө четке кагылды', 'Заявка отклонена'], rolePending: ['Өтүнмө кароодо', 'Заявка на рассмотрении'],
      groupJoined: ['Группага кошулдуң', 'Вы вступили в группу'], assignment: ['Жаңы тапшырма', 'Новое задание'], certificate: ['Сертификат берилди', 'Сертификат выдан'] };
    try {
      const response = await fetch('/api/account/notifications', { cache: 'no-store' });
      if (!response.ok) throw Error();
      const { items } = await response.json();
      if (!dialog.open) return;
      notice.textContent = items.length ? '' : t('Билдирүү жок.', 'Уведомлений пока нет.');
      const unread = items.filter(item => !item.read).map(item => item.id);
      const formatter = new Intl.DateTimeFormat(language === 'ru' ? 'ru-RU' : 'ky-KG', { dateStyle: 'medium', timeZone: 'Asia/Bishkek' });
      for (const item of items) {
        const row = document.createElement('li');
        const link = document.createElement('a');
        link.href = item.url;
        const heading = document.createElement(item.read ? 'span' : 'strong');
        heading.textContent = t(...labels[item.type]);
        const description = document.createElement('small');
        description.textContent = [item.title, formatter.format(new Date(item.date))].filter(Boolean).join(' · ');
        link.append(heading, description);
        link.onclick = () => dialog.close();
        row.append(link);
        list.append(row);
      }
      if (unread.length) await fetch('/api/account/notifications', { method: 'POST', keepalive: true,
        headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ids: unread }) });
    } catch { notice.textContent = t('Билдирүүлөр жүктөлгөн жок.', 'Не удалось загрузить уведомления.'); }
  };
  function chrome() {
    if (classic) document.documentElement.lang = language;
    else { sidebar.lang = language; id('ag16Crumb').closest('header').lang = language; }
    label(searchButton, t('Платформа боюнча издөө', 'Поиск по платформе'));
    label(bell, t('Билдирүүлөр', 'Уведомления'));
    bell.hidden = !currentAccount?.email;
    label(toggle, t('Менюну ачуу же жыйноо', 'Открыть или свернуть меню'));
    label(overlay, t('Менюну жабуу', 'Закрыть меню'));
    label(mode, t('Кабинет режими', 'Режим кабинета'));
    label(id('ag16Logout'), t('Аккаунттан чыгуу', 'Выйти из аккаунта'));
    id('ag16Logout').innerHTML = icon('logout');
    id('ag16Nav').lang = language;
    id('ag16Nav').setAttribute('aria-label', t('Негизги меню', 'Основное меню'));
    const profile = id('ag16Profile');
    label(profile, currentAccount?.email ? t('Жеке кабинет', 'Личный кабинет') : t('Кирүү', 'Войти'));
    profile.lastElementChild.textContent = currentAccount?.email ? currentAccount.profile?.name || t('Кабинет', 'Кабинет') : t('Кирүү', 'Войти');
    if (!profile.querySelector('svg')) profile.insertAdjacentHTML('afterbegin', icon('account'));
    if (classic) {
      label(lang, t('Интерфейс тили', 'Язык интерфейса'));
      lang.value = language;
      id('agHomeMotto').textContent = t('Билимден башталган келечек.', 'Будущее начинается со знаний.');
      id('agHomeCabinet').textContent = 'AGARTUU / ' + t('Кабинет', 'Кабинет');
      id('agHomeFooter').textContent = t('AGARTUU · ОРТга даярдануу платформасы', 'AGARTUU · Платформа для подготовки к ОРТ');
      id('installApp').textContent = t('Тиркемени орнотуу', 'Установить приложение');
      id('ag16Bottom').setAttribute('aria-label', t('Тез навигация', 'Быстрая навигация'));
    }
    links();
    theme();
  }
  window.addEventListener('hashchange', () => {
    if (classic && location.hash === '#roleSelection') clearPractice();
    else if (classic && isPractice()) save(sessionStorage, practiceKey, 'yes');
    links();
  });
  chrome();

  const account = fetch('/api/account/me', { cache: 'no-store' }).then(async response => {
    if (!response.ok) throw Error('Account unavailable');
    const me = await response.json();
    const actual = ['admin', 'teacher', 'student'].includes(me.role) ? me.role : null;
    const modes = me.superAdmin && actual === 'admin' ? ['admin', 'teacher', 'student'] : [];
    const modeKey = 'agartuu16_mode_' + (me.profileId || '');
    const saved = read(localStorage, modeKey);
    role = page !== 'control' && modes.includes(saved) ? saved : actual;
    me.viewMode = role;
    currentAccount = me;
    if (me.profile?.language === 'ru' || me.profile?.language === 'ky') {
      language = me.profile.language;
      save(localStorage, languageKey, language);
    }
    const labels = {
      admin: t('Администратор режими', 'Режим администратора'), teacher: t('Мугалим режими', 'Режим учителя'),
      student: t('Окуучу режими', 'Режим ученика')
    };
    if (modes.length) {
      mode.hidden = false;
      mode.replaceChildren(...modes.map(value => new Option(labels[value], value)));
      mode.value = role;
      mode.onchange = () => {
        save(localStorage, modeKey, mode.value);
        location.assign(mode.value === 'admin' ? 'admin16.html' : 'index.html');
      };
    }
    const local = window.ORT_PROFILE12;
    if (local && ['subjects', 'topics', 'guide', 'logic', 'university', 'formula', 'tutor'].includes(page) && local.id !== (me.profileId || '')) {
      local.activate(me.profileId || '');
      location.reload();
    }
    if (me.email) {
      id('ag16Profile').hidden = false;
      id('ag16Profile').href = 'account.html';
      id('ag16Logout').hidden = false;
    }
    chrome();
    return me;
  });
  account.catch(() => {});
  if (lang) lang.onchange = async () => {
    const value = lang.value === 'ru' ? 'ru' : 'ky';
    lang.disabled = true;
    try {
      const me = await account.catch(() => null);
      if (me?.email) {
        const result = await fetch('/api/account/language', {
          method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ language: value })
        });
        if (!result.ok) throw Error();
      }
      save(localStorage, languageKey, value);
      location.reload();
    } catch {
      lang.value = language;
      alert(t('Тилди сактоо мүмкүн болгон жок.', 'Не удалось сохранить язык.'));
      lang.disabled = false;
    }
  };
  id('ag16Logout').onclick = async function () {
    this.disabled = true;
    try {
      await window.ORT_SYNC12?.flush();
      const response = await fetch('/api/account/logout', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
      if (!response.ok) throw Error();
      clearPractice();
      window.ORT_PROFILE12?.activate('');
      location.replace('index.html');
    } catch {
      alert(t('Чыгуу ишке ашкан жок. Интернетти текшериңиз.', 'Не удалось выйти. Проверьте подключение.'));
      this.disabled = false;
    }
  };
  function setAdminPending(count) {
    const next = Number.isSafeInteger(count) && count > 0 ? count : 0;
    if (next === adminPending) return;
    adminPending = next;
    links();
  }
  window.AGARTUU16 = { account, t, entry, isPractice, setAdminPending };
})();
