(() => {
  'use strict';

  const page = document.body.dataset.agPage;
  if (!page) return;
  const { icon } = window.AG_UI;
  const id = name => document.getElementById(name);
  const classic = page === 'home' && document.body.classList.contains('ag-home');
  document.body.classList.add('ag17-premium');
  const locale = window.AGARTUU_I18N;
  const practiceKey = 'agartuu16_guest_practice';
  const read = (storage, key) => { try { return storage.getItem(key); } catch { return null; } };
  const save = (storage, key, value) => { try { storage.setItem(key, value); } catch {} };
  const clearPractice = () => { try { sessionStorage.removeItem(practiceKey); } catch {} };
  const isPractice = () => location.hash !== '#roleSelection' &&
    (['#practice', '#offline'].includes(location.hash) || read(sessionStorage, practiceKey) === 'yes');

  const { t } = locale;
  let languageWrites = Promise.resolve();
  const entries = {
    support: ['logic', 'support181.html', 'Жардам борбору', 'Центр помощи'],
    legal: ['shield', 'legal181.html', 'AGARTUU жөнүндө', 'О платформе'],
    home: ['home', 'index.html', 'Башкы бет', 'Главная'],
    exam: ['exam', 'ort-platform.html#setup', 'Сынамык ЖРТ', 'Пробный ОРТ'],
    topics: ['book', 'topics.html', 'ОРТ темалары', 'Темы ОРТ'],
    guide: ['book', 'study-guide.html', 'ОРТ колдонмосу', 'Руководство по ОРТ'],
    subjects: ['subject', 'subject15.html', 'Кошумча предметтер', 'Предметные тесты'],
    logic: ['logic', 'logic14.html', 'Логикалык табышмактар', 'Логические задачи'],
    calculator: ['chart', 'smart-study.html#calculator', 'ЖРТ калькулятору', 'Калькулятор ОРТ'],
    mistakes: ['logic', 'ort-platform.html#mistakes', 'Каталарым', 'Мои ошибки'],
    challenge: ['exam','challenge23.html','AGARTUU Challenge','AGARTUU Challenge'],
    journey: ['chart','journey23.html','Менин жолум','Мой путь'],
    olympiad: ['exam','olympiad22.html','Олимпиадалар','Олимпиады'],
    university: ['school', 'university.html', 'Университеттер', 'Университеты'],
    join: ['qr', 'join.html', 'QR таймашка кошулуу', 'Войти в QR-турнир'],
    groups: ['users', 'classroom13.html', 'Менин группам', 'Моя группа'],
    results: ['chart', 'index.html#results', 'Менин жыйынтыктарым', 'Мои результаты'],
    bank: ['book', 'question-bank17.html', 'Суроолор банкы', 'Банк вопросов'],
    testBuilder: ['exam','test-builder.html','Тест түзүү','Конструктор тестов'],
    teacher: ['board', 'formula.html#lessonMode', 'Сабак режими', 'Режим урока'],
    formula: ['board', 'formula.html', 'Такта жана формулалар', 'Доска и формулы'],
    live: ['qr', 'multiplayer.html', 'AGARTUU NEXUS', 'AGARTUU NEXUS'],
    classroom: ['users', 'classroom13.html', 'Менин группаларым', 'Мои группы'],
    groupResults: ['chart', 'classroom13.html#groupResults', 'Группалардын жыйынтыктары', 'Результаты групп'],
    plans: ['book', 'plans.html', 'Тарифтер', 'Тарифы'],
    checkout: ['book', 'checkout.html', 'Жазылууну тариздөө', 'Оформление подписки'],
    account: ['account', 'account.html', 'Жеке кабинет', 'Личный кабинет'],
    settings: ['account', 'account.html#settings', 'Жөндөөлөр', 'Настройки'],
    control: ['chart', 'admin16.html', 'Жалпы маалымат', 'Обзор'],
    adminUsers: ['users', 'admin16.html#users', 'Колдонуучулар', 'Пользователи'],
    adminApplications: ['account', 'admin16.html#applications', 'Роль өтүнмөлөрү', 'Заявки на роли'],
    adminContent: ['book', 'admin16.html#content', 'Суроолор жана контент', 'Вопросы и контент'],
    adminContacts: ['account', 'admin16.html#contacts', 'Байланыш маалыматтары', 'Контактные данные'],
    adminSignatures: ['exam', 'admin16.html#signatures', 'Сертификаттар жана кол тамга', 'Сертификаты и подпись'],
    adminSubscriptions: ['settings', 'admin16.html#subscriptions', 'Тарифтер жана жазылуулар', 'Тарифы и подписки'],
    adminFeatures: ['settings', 'admin16.html#smart', 'Модулдар', 'Модули'],
    adminQuestions: ['book', 'admin16.html#questions', 'Суроолордун аудити', 'Аудит вопросов'],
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
    service: ['Система', 'Система'], more: ['Дагы', 'Ещё']
  };
  const study = ['home', 'exam', 'topics', 'guide', 'subjects', 'logic'];
  const accountLinks = ['account', 'settings'];

  let role, expanded = false, collapsed = false, currentAccount, adminPending = 0;
  collapsed = read(localStorage, 'agartuu16_sidebar') === 'collapsed';

  function blocks() {
    if (role === 'admin') return [
      ['admin', ['control', 'adminUsers', 'adminApplications']],
      ['content', ['adminContent', 'adminSignatures', 'adminContacts']],
      ['service', ['adminSubscriptions', 'adminFeatures', 'adminQuestions', 'adminFeedback', 'adminAudit']],
      ['account', accountLinks]
    ];
    if (role === 'teacher') return [
      ['study', ['home', 'exam', 'topics']],
      ['tools', ['teacher', 'live', 'classroom', 'bank', ...(currentAccount?.tariffs ? ['testBuilder'] : [])]],
      ['more', ['olympiad', 'plans', 'formula', 'guide', 'subjects', 'calculator', 'logic', 'university']]
    ];
    if (role === 'student') return [
      ['study', ['home','topics','exam','results','account']],
      ['more', ['subjects','olympiad','groups','join','calculator','university','logic','plans','guide','journey']],
      ['account',['settings']]
    ];
    if (isPractice()) return [
      ['study', study], ['smart', ['calculator', 'university']], ['platform', ['join']], ['more', []]
    ];
    return [['study', ['home', 'topics', 'subjects', 'olympiad', 'join', 'plans']]];
  }

  if (!classic) {
    const sidebar = document.createElement('aside');
    sidebar.className = 'ag16-sidebar';
    sidebar.id = 'ag16Sidebar';
    sidebar.innerHTML = '<a class="ag16-brand" href="index.html"><img src="/icons/agartuu-standard.png" alt=""><span><b>AGARTUU</b><small>31.0</small></span></a><nav id="ag16Nav"></nav><div class="ag16-sidebar-foot">AGARTUU · 31.0</div>';
    const overlay = document.createElement('button');
    overlay.type = 'button';
    overlay.id = 'ag16Overlay';
    overlay.className = 'ag16-overlay';
    overlay.hidden = true;
    const toolbar = document.createElement('header');
    toolbar.className = 'ag16-toolbar';
    toolbar.innerHTML = '<button class="ag-square" id="ag16Toggle" type="button" aria-controls="ag16Sidebar"></button><span id="ag16Crumb"></span><div class="ag16-toolbar-actions"></div>';
    document.body.classList.add('ag16-shell');
    document.body.prepend(toolbar, sidebar, overlay);
    const bottom = document.createElement('nav');
    bottom.id = 'ag16Bottom';
    bottom.className = 'ag18-bottom';
    document.body.append(bottom);
  }

  const brand = document.createElement('a');
  brand.className = 'ag181-mobile-brand';
  brand.href = 'index.html';
  brand.innerHTML = '<img src="/icons/agartuu-standard.png" width="27" height="27" alt=""><b>AGARTUU</b>';
  id('ag16Toggle').after(brand);
  const toolbarActions = document.querySelector(classic ? '.ag-top-actions' : '.ag16-toolbar-actions');
  const profileMenu = document.createElement('details');
  profileMenu.className = 'ag17-profile-menu';
  profileMenu.innerHTML = `<summary class="ag-square" id="ag17ProfileToggle"><span id="ag17Avatar" class="notranslate" translate="no">${icon('account')}</span></summary>
    <div class="ag17-profile-popover"><header id="ag17ProfileIdentity" hidden><strong class="notranslate" translate="no"></strong><small></small></header>
      <a id="ag16Profile" href="account.html" hidden>${icon('account')}<span></span></a>
      <a id="ag181ProfileEdit" href="account.html#edit" hidden>${icon('edit')}<span></span></a>
      <a id="agPlanProfile" href="plans.html">${icon('book')}<span></span></a>
      <a id="ag17ProfileSettings" href="account.html#settings" hidden>${icon('settings')}<span></span></a>
      <label id="ag17LanguageRow"><span></span><select id="ag16Language"><option value="ky">Кыргызча</option><option value="ru">Русский</option></select></label>
      <label id="ag18ThemeRow"><span></span><select id="ag16Theme"><option value="system"></option><option value="light"></option><option value="dark"></option></select></label>
      <button id="ag181ProfileNotifications" type="button" hidden></button>
      <a id="ag181ProfilePrivacy" href="account.html#privacy" hidden>${icon('shield')}<span></span></a>
      <a id="ag181ProfileSupport" href="support181.html">${icon('logic')}<span></span></a>
      <button id="installApp" type="button"></button>
      <label id="ag17ModeRow" hidden><span></span><select id="ag16Mode"></select></label>
      <button id="ag16Logout" type="button" hidden></button></div>`;
  toolbarActions.append(profileMenu);
  document.addEventListener('pointerdown', event => { if (!profileMenu.contains(event.target)) profileMenu.open = false; });
  profileMenu.addEventListener('keydown', event => {
    if (event.key === 'Escape') { profileMenu.open = false; id('ag17ProfileToggle').focus(); }
  });

  const profilePanel = profileMenu.querySelector('.ag17-profile-popover');
  const profileToggle = id('ag17ProfileToggle');
  let profileSheet;
  profileToggle.addEventListener('click', event => {
    if (!matchMedia('(max-width: 900px)').matches || !window.AGARTUU_SHEET) return;
    event.preventDefault();
    profileMenu.open = false;
    profileSheet = window.AGARTUU_SHEET(profilePanel, t('Профиль жана жөндөөлөр','Профиль и настройки'), profileToggle);
  });
  profileToggle.setAttribute('aria-haspopup','dialog');
  profileToggle.setAttribute('aria-expanded','false');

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
  const systemTheme = matchMedia('(prefers-color-scheme: dark)');
  const themeSelect = id('ag16Theme');
  function theme() {
    const saved = read(localStorage, 'ort14_theme');
    const preference = ['dark', 'light'].includes(saved) ? saved : 'system';
    const dark = preference === 'system' ? systemTheme.matches : preference === 'dark';
    document.body.classList.toggle('dark', dark);
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#111b2d' : '#eff3f8');
    id('ag18ThemeRow').querySelector('span').textContent = t('Түс режими', 'Оформление');
    themeSelect.options[0].textContent = t('Системалык', 'Системная');
    themeSelect.options[1].textContent = t('Жарык', 'Светлая');
    themeSelect.options[2].textContent = t('Караңгы', 'Тёмная');
    themeSelect.value = preference;
  }
  systemTheme.addEventListener('change', theme);
  requestAnimationFrame(() => document.body.classList.add('ag18-theme-ready'));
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
  themeSelect.onchange = () => {
    save(localStorage, 'ort14_theme', themeSelect.value);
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
      signatures: 'adminSignatures', contacts: 'adminContacts', subscriptions: 'adminSubscriptions', smart: 'adminFeatures', questions: 'adminQuestions', feedback: 'adminFeedback', audit: 'adminAudit' })[hash] || 'control';
    if (page === 'formula' && hash === 'lessonMode') return 'teacher';
    if (page === 'smart-study') return 'calculator';
    if (page === 'account' && hash === 'settings') return 'settings';
    if (page === 'exam' && hash === 'mistakes') return 'mistakes';
    if (page === 'home' && ['results','ranking'].includes(hash)) return 'results';
    if (page === 'exam' && hash === 'home') return 'results';
    if (page === 'classroom') return role === 'teacher' ? 'classroom' : 'groups';
    return page;
  }
  function entry(key) {
    if (!entries[key]) return null;
    const [symbol, url, ky, ru] = entries[key];
    return { key, symbol, url, title: t(ky, ru) };
  }
  function navLink(key, footer = false) {
    const { symbol, url, title } = entry(key);
    const short = { results:t('Натыйжа','Итоги'), home: t('Башкы', 'Главная'), topics: t('Темалар', 'Темы'), exam: t('ЖРТ','ОРТ'), subjects: t('Предметтер','Предметы'),
      live: t('QR таймаш','QR-турнир'), join: t('QR таймаш','QR-турнир'), classroom: t('Группалар','Группы'),
      account: t('Профиль','Профиль'), adminUsers:t('Аккаунттар','Аккаунты'), adminApplications:t('Өтүнмөлөр','Заявки') };
    return `<a href="${url}" data-menu-key="${key}" title="${title}"${(key === selected() || (footer && ((key === 'exam' && page === 'exam') || (key === 'account' && page === 'account')))) ? ' aria-current="page"' : ''}${classic && !footer ? ' class="ag-navlink"' : ''}>${icon(symbol)}<span>${footer && short[key] ? short[key] : title}</span>${key === 'adminApplications' && adminPending ? `<span class="ag16-nav-count">${adminPending}</span>` : ''}</a>`;
  }
  function links() {
    if (classic) document.body.classList.toggle('ag-welcome-only', !role && !isPractice());
    const visible = blocks();
    const active = selected();
    id('ag16Crumb').textContent = entries[active] ? entry(active).title : document.title;
    const archive = role==='student' ? ['mistakes','challenge'] : isPractice() && !role ? ['mistakes'] : [];
    const archived = archive.includes(active);
    const previouslyOpen = id('ag16Nav').querySelector('.ag17-more')?.open;
    id('ag16Nav').innerHTML = visible.map(([category, list]) => {
      const items = list.map(key => navLink(key)).join('');
      if (category === 'more') return `<details class="ag17-more"${previouslyOpen || archived || list.includes(active) ? ' open' : ''}>
        <summary>${icon('menu')} ${t(...groups.more)}</summary>${items}
        ${archive.length ? `<details class="ag24-archive"${archived?' open':''}><summary>${icon('book')} ${t('Архив','Архив')}</summary>
          ${archive.map(key=>navLink(key)).join('')}</details>`:''}</details>`;
      return classic ? `<div class="ag-navgroup"><span>${t(...groups[category])}</span>${items}</div>`
        : `<section><h2>${t(...groups[category])}</h2>${items}</section>`;
    }).join('');
    const keys = role === 'admin' ? ['control', 'adminUsers', 'adminApplications', 'account'] : role === 'teacher' ? ['home', 'exam', 'topics', 'live', 'account']
      : role==='student'?['home','exam','topics','results','account']:['home', 'exam', 'topics', 'join', 'account'];
    const bottom = id('ag16Bottom');
    bottom.innerHTML = keys.map(key => navLink(key, true)).join('');
    if(role==='student'){
      const drawerSearch=document.createElement('button');
      drawerSearch.className='drawerSearch31';
      drawerSearch.type='button';
      drawerSearch.innerHTML=icon('search')+'<span>'+t('Издөө','Поиск')+'</span>';
      drawerSearch.onclick=()=>{close();searchButton.click()};
      id('ag16Nav').querySelector('.ag17-more')?.before(drawerSearch);
      const edition=document.createElement('small');edition.className='edition31';
      edition.textContent=document.querySelector('meta[name="application-name"]')?.content||'AGARTUU 31.0';
      id('ag16Nav').querySelector('[data-menu-key=settings]')?.after(edition);
      for(const node of document.querySelectorAll('#ag16Nav [data-menu-key],#ag16Bottom [data-menu-key]')){
        const k=node.dataset.menuKey;
        const labels={topics:t('Темалар','Темы'),account:t('Профиль','Профиль'),results:t('Жыйынтыктар','Результаты')};
        if(labels[k]&&!bottom.contains(node))node.querySelector('span').textContent=labels[k];
      }
    }
    bottom.setAttribute('aria-label', t('Тез навигация', 'Быстрая навигация'));
  }
  const searchButton = document.createElement('button');
  searchButton.className = 'ag-square';
  searchButton.id = 'ag17SearchButton';
  searchButton.type = 'button';
  searchButton.innerHTML = icon('search');
  profileMenu.before(searchButton);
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
      trialEnding: ['Белек мөөнөтү аяктап жатат','Приветственный подарок скоро закончится'],
      groupJoined: ['Группага кошулдуң', 'Вы вступили в группу'], assignment: ['Жаңы тапшырма', 'Новое задание'], certificate: ['Сертификат берилди', 'Сертификат выдан'] };
    try {
      const response = await fetch('/api/account/notifications', { cache: 'no-store' });
      if (!response.ok) throw Error();
      const { items } = await response.json();
      if (!dialog.open) return;
      notice.textContent = items.length ? '' : t('Билдирүү жок.', 'Уведомлений пока нет.');
      const unread = items.filter(item => !item.read).map(item => item.id);

      for (const item of items) {
        const row = document.createElement('li');
        const link = document.createElement('a');
        link.href = item.url;
        const heading = document.createElement(item.read ? 'span' : 'strong');
        heading.textContent = t(...labels[item.type]);
        const description = document.createElement('small');
        description.textContent = [item.title, locale.date(item.date)].filter(Boolean).join(' · ');
        link.append(heading, description);
        link.onclick = () => dialog.close();
        row.append(link);
        list.append(row);
      }
      if (unread.length) await fetch('/api/account/notifications', { method: 'POST', keepalive: true,
        headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ids: unread }) });
    } catch { notice.textContent = t('Билдирүүлөр жүктөлгөн жок.', 'Не удалось загрузить уведомления.'); }
  };
  let displayedPhoto;
  function renderAvatar(name, photo) {
    const avatar = id('ag17Avatar');
    const initials = name.trim().split(/\s+/u).slice(0, 2).map(word => [...word][0]).join('').toLocaleUpperCase();
    let fallback = avatar.querySelector('.ag17-avatar-fallback');
    if (!fallback) {
      fallback = document.createElement('span');
      fallback.className = 'ag17-avatar-fallback';
      avatar.replaceChildren(fallback);
    }
    if (initials) fallback.textContent = initials;
    else fallback.innerHTML = icon('account');
    if (photo === displayedPhoto) return;
    displayedPhoto = photo;
    avatar.querySelector('img')?.remove();
    fallback.hidden = false;
    if (!/^data:image\/(webp|jpeg|png);base64,/i.test(photo || '')) return;
    const image = new Image(32, 32);
    image.alt = '';
    image.hidden = true;
    image.onload = () => {
      if (image.parentNode !== avatar) return;
      fallback.hidden = true;
      image.hidden = false;
    };
    image.onerror = () => image.remove();
    avatar.append(image);
    image.src = photo;
  }
  function chrome() {
    label(searchButton, t('Платформа боюнча издөө', 'Поиск по платформе'));
    label(bell, t('Билдирүүлөр', 'Уведомления'));
    bell.hidden = !currentAccount?.email;
    label(toggle, t('Менюну ачуу же жыйноо', 'Открыть или свернуть меню'));
    label(overlay, t('Менюну жабуу', 'Закрыть меню'));
    const languageLabel = t('Интерфейстин тили', 'Язык интерфейса');
    label(lang, languageLabel);
    lang.value = locale.language;
    id('ag17LanguageRow').firstElementChild.textContent = languageLabel;
    id('ag17ModeRow').firstElementChild.textContent = t('Кабинеттин режими', 'Режим кабинета');
    id('ag16Logout').innerHTML = icon('logout') + '<span>' + t('Чыгуу', 'Выйти') + '</span>';
    id('installApp').innerHTML = icon('arrow') + '<span>' + t('AGARTUU тиркемесин орнотуу', 'Установить AGARTUU') + '</span>';
    id('ag16Nav').lang = locale.language;
    id('ag16Nav').setAttribute('aria-label', t('Негизги меню', 'Основное меню'));
    const signedIn = Boolean(currentAccount?.email);
    const profileName = currentAccount?.profile?.name || currentAccount?.email || '';
    const identity = id('ag17ProfileIdentity');
    label(id('ag17ProfileToggle'), signedIn ? t('Профиль менюсу', 'Меню профиля') : t('Тил жана көрүнүш', 'Язык и оформление'));
    identity.hidden = !signedIn;
    identity.firstElementChild.textContent = profileName;
    const roleNames = { student: t('Окуучу', 'Ученик'), teacher: t('Мугалим', 'Учитель'), admin: 'Super Admin' };
    identity.lastElementChild.textContent = roleNames[role] || '';
    renderAvatar(profileName, signedIn ? currentAccount.profile?.photo : undefined);
    id('ag16Profile').hidden = id('ag17ProfileSettings').hidden = id('ag16Logout').hidden = !signedIn;
    id('ag16Profile').lastElementChild.textContent = t('Жеке кабинет', 'Личный кабинет');
    id('ag17ProfileSettings').lastElementChild.textContent = t('Жөндөөлөр', 'Настройки');
    if (classic) {
      id('agHomeMotto').textContent = t('Билимден башталган келечек.', 'Будущее начинается со знаний.');
      id('agHomeCabinet').textContent = 'AGARTUU / ' + t('Кабинет', 'Кабинет');
    }
    for (const [idValue, ky, ru] of [
      ['agPlanProfile','Тарифтер','Тарифы'],
      ['ag181ProfileEdit','Профилди өзгөртүү','Редактировать профиль'],
      ['ag181ProfilePrivacy','Купуялык жөндөөлөрү','Настройки конфиденциальности'],
      ['ag181ProfileSupport','Техникалык колдоо','Техническая поддержка']
    ]) id(idValue).lastElementChild.textContent = t(ky,ru);
    id('ag181ProfileEdit').hidden = id('ag181ProfilePrivacy').hidden = id('ag181ProfileNotifications').hidden = !signedIn;
    id('ag181ProfileNotifications').innerHTML = icon('bell') + '<span>' + t('Билдирүүлөр','Уведомления') + '</span>';
    id('ag181ProfileNotifications').onclick = () => { if (profileSheet?.open) profileSheet.close(); profileMenu.open=false; bell.click(); };
    const modeNames = {admin:t('Администратор','Администратор'),teacher:t('Мугалим','Учитель'),student:t('Окуучу','Ученик')};
    for (const option of mode.options) option.textContent = modeNames[option.value];
    links();
    theme();
  }
  window.addEventListener('hashchange', () => {
    if (classic && location.hash === '#roleSelection') clearPractice();
    else if (classic && isPractice()) save(sessionStorage, practiceKey, 'yes');
    links();
  });
  chrome();

  async function fetchAccount() {
    const response = await fetch('/api/account/me', {cache:'no-store'});
    if (!response.ok) throw Error('Account unavailable');
    return response.json();
  }
  const account = fetchAccount().then(me => {
    const switchable=window.AG_CABINET.bind(me,mode,t);
    role=me.viewMode;
    document.body.classList.toggle('student31',role==='student');
    currentAccount = me;
    if (me.email) locale.activate(me.profile?.language);
    if (switchable) id('ag17ModeRow').hidden=false;
    if(page==='control' && me.superAdmin && role!=='admin'){
      location.replace('/index.html');
      throw Error('Inactive admin view');
    }
    if(role==='admin')id('agPlanProfile').href='/admin16.html#subscriptions';
    const local = window.ORT_PROFILE12;
    if (local && ['subjects', 'topics', 'guide', 'logic', 'university', 'formula', 'tutor'].includes(page) && local.id !== (me.profileId || '')) {
      local.activate(me.profileId || '');
      location.reload();
    }
    chrome();
    return me;
  });
  account.catch(() => {});
  function setLanguage(value) {
    const change = languageWrites.then(() => persistLanguage(value));
    languageWrites = change.catch(() => {});
    return change;
  }
  async function persistLanguage(value) {
    const selected = value === 'ru' ? 'ru' : 'ky';
    const me = await account.catch(() => null);
    if (!me) throw Error('Account unavailable');
    if (me?.email) {
      const result = await fetch('/api/account/language', {
        method:'POST', headers:{ 'Content-Type':'application/json' },
        body:JSON.stringify({ language:selected, profileId:me.profileId })
      });
      if (!result.ok) throw Error('Language not saved');
      if (me.profile) me.profile.language = selected;
      try { localStorage.setItem('ag181_account_language', JSON.stringify({ profileId:me.profileId, language:selected })); } catch {}
    }
    locale.activate(selected);
    chrome();
  }
  const switch31=document.createElement('button');
  switch31.type='button';switch31.className='switch31';
  function locale31(){
    switch31.textContent=locale.language==='ru'?'RU':'KY';
    switch31.title=locale.language==='ru'?'Кыргызча':'Русский';
  }
  switch31.onclick=async()=>{
    if(lang.disabled)return;
    lang.value=locale.language==='ru'?'ky':'ru';
    switch31.disabled=true;
    try{await lang.onchange()}finally{locale31();switch31.disabled=false}
  };
  profileMenu.before(switch31);
  if(classic){
    const title=document.createElement('h1');title.className='hello31';title.translate=false;title.style.margin='0';
    toolbarActions.before(title);
    const host=id('dashboard14');
    const syncTitle=()=>{title.textContent=host.querySelector('.learn31 h1')?.textContent||''};
    new MutationObserver(syncTitle).observe(host,{childList:true});
    syncTitle();
  }
  window.addEventListener('ag:language',locale31);locale31();
  lang.onchange = async () => {
    const value = lang.value;
    lang.disabled = true;
    try {
      await setLanguage(value);
      if (!['home','support','legal','exam','control','account','smart-study','plans','checkout','school','olympiad'].includes(page) ||
          (page==='exam' && !document.getElementById('ptMain') && !document.getElementById('assessment17'))) location.reload();
    } catch {
      lang.value = locale.language;
      alert(t('Тилди сактоо мүмкүн болгон жок.', 'Не удалось сохранить язык.'));
    } finally { lang.disabled = false; }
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
  window.addEventListener('storage', event => {
    if (!currentAccount) return;
    if (event.key === 'ag181_account_language' && currentAccount.profileId && event.newValue) {
      try {
        const update = JSON.parse(event.newValue);
        if (update.profileId === currentAccount.profileId && ['ky','ru'].includes(update.language)) {
          currentAccount.profile.language = update.language;
          locale.activate(update.language, { persist:false });
        }
      } catch {}
    } else if (event.key === 'agartuu_language_v16' && !currentAccount.email) {
      locale.activate(event.newValue, { persist:false });
    }
  });
  window.addEventListener('ag:language', chrome);
  function updateProfile(profileId, profile) {
    if (!currentAccount?.email || currentAccount.profileId !== profileId) return;
    currentAccount.profile = profile;
    chrome();
  }
  function tariffMessage(code) {
    return code==='TARIFF_LIMIT'
      ? t('Тарифтин чегине жеттиңиз. «Тарифтер» бөлүмүн караңыз.', 'Лимит тарифа исчерпан. Подробности в разделе «Тарифы».')
      : t('Машыгууну баштоо үчүн интернет байланышын текшериңиз.', 'Проверьте подключение к интернету, чтобы начать тренировку.');
  }

  async function reservePractice(mode, questions) {
    if (!navigator.onLine) return;
    const me = await account.catch(fetchAccount).catch(()=>null);
    const localId = window.ORT_PROFILE12?.id;
    if (localId && localId!==me?.profileId) throw Error(tariffMessage());
    if (!me?.profileId || !me.tariffs) return;
    const body = JSON.stringify({profileId:me.profileId,mode,questions,requestId:crypto.randomUUID()});
    const send = () => fetch('/api/account/subscription/topic-start',{
      method:'POST',headers:{'Content-Type':'application/json'},body,signal:AbortSignal.timeout(6000)
    });
    let response;
    try { response = await send().catch(send); }
    catch { throw Error(tariffMessage()); }
    if (!response.ok) throw Error(tariffMessage((await response.json().catch(()=>({}))).code));
  }

  window.AGARTUU16 = { account, t, entry, isPractice, setAdminPending, setLanguage, updateProfile, reservePractice, tariffMessage };
})();
