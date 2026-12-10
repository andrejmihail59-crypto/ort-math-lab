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
    exam: ['exam', 'ort-platform.html#setup', 'Сынамык ЖРТ', 'Пробный ОРТ'],
    topics: ['book', 'topics.html', 'ОРТ темалары', 'Темы ОРТ'],
    subjects: ['subject', 'subject15.html', 'Кошумча предметтер', 'Предметные тесты'],
    guide: ['book', 'study-guide.html', 'ОРТ колдонмосу', 'Руководство по ОРТ'],
    library: ['book', 'catalog16.html', 'Жарыялар жана материалдар', 'Новости и материалы'],
    videos: ['board', 'catalog16.html#videos', 'Видеосабактар', 'Видеоуроки'],
    university: ['school', 'university.html', 'Университеттер', 'Университеты'],
    'smart-study': ['chart', 'smart-study.html', 'SMART Education', 'SMART Education'],
    diagnostic: ['exam', 'smart-study.html#diagnostic', 'Диагностика', 'Диагностика'],
    calculator: ['chart', 'smart-study.html#calculator', 'ЖРТ калькулятору', 'Калькулятор ОРТ'],
    tutor: ['logic', 'tutor72.html', 'ИИ репетитор', 'ИИ-репетитор'],
    plan: ['exam', 'ort-platform.html#plan', 'Даярдануу планы', 'План подготовки'],
    coach: ['chart', 'ort-platform.html#coach', 'Машыктыруучу', 'Тренер'],
    mistakes: ['logic', 'ort-platform.html#mistakes', 'Каталар дептери', 'Тетрадь ошибок'],
    bank: ['book', 'ort-platform.html#bank', 'Суроолор банкы', 'Банк вопросов'],
    logic: ['logic', 'logic14.html', 'Логикалык табышмактар', 'Логические задачи'],
    formula: ['board', 'formula.html', 'Такта жана формулалар', 'Доска и формулы'],
    offline: ['download', 'index.html#offline', 'Оффлайн машыгуу', 'Офлайн-практика'],
    join: ['qr', 'join.html', 'QR таймашка кошулуу', 'Войти в QR-турнир'],
    live: ['qr', 'multiplayer.html', 'QR NEXUS уюштуруу', 'Провести QR NEXUS'],
    cup: ['chart', 'cup.html', 'AGARTUU CUP', 'AGARTUU CUP'],
    scan: ['qr', 'scan.html', 'AGARTUU Scan', 'AGARTUU Scan'],
    classroom: ['users', 'classroom13.html', 'Группалар', 'Группы'],
    teacher: ['board', 'teacher14.html', 'Мугалимдин кабинети', 'Кабинет учителя'],
    builder: ['exam', 'test-builder.html', 'Тест конструктору', 'Конструктор тестов'],
    analytics: ['chart', 'ort-platform.html#home', 'Аналитика', 'Аналитика'],
    certificates: ['exam', 'account.html#myCertificates', 'Сертификаттар', 'Сертификаты'],
    account: ['account', 'account.html', 'Жеке кабинет', 'Личный кабинет'],
    settings: ['account', 'account.html#settings', 'Орнотуулар', 'Настройки'],
    control: ['board', 'admin16.html', 'Администратордук панель', 'Панель администратора'],
    editor: ['exam', 'ort-platform.html#admin', 'Жергиликтүү суроо редактору', 'Локальный редактор вопросов'],
    assignments: ['exam', 'ort-platform.html#teacher', 'Жергиликтүү тапшырмалар', 'Локальные задания']
  };
  const groups = {
    study: ['Даярдануу', 'Подготовка'],
    smart: ['Акылдуу даярдануу', 'Умная подготовка'],
    tools: ['Башкаруу', 'Управление'],
    platform: ['Платформа', 'Платформа'],
    account: ['Аккаунт', 'Аккаунт']
  };

  let role, expanded = false, collapsed = false, currentAccount;
  collapsed = read(localStorage, 'agartuu16_sidebar') === 'collapsed';

  function blocks() {
    if (role === 'admin') return [
      ['tools', ['control', 'library', 'videos']],
      ['account', ['account', 'certificates', 'settings']]
    ];
    if (role === 'teacher') return [
      ['tools', ['home', 'teacher', 'classroom', 'builder', 'scan']],
      ['study', ['exam', 'topics', 'subjects', 'bank', 'formula', 'editor', 'assignments']],
      ['platform', ['live', 'join', 'cup', 'library', 'videos', 'calculator']],
      ['account', ['account', 'certificates', 'settings']]
    ];
    if (role === 'student' || isPractice()) {
      const result = [
        ['study', ['home', 'exam', 'topics', 'subjects', 'guide', 'bank', 'university']],
        ['smart', ['smart-study', 'tutor', 'mistakes', 'plan', 'coach', 'logic', 'formula', 'offline']],
        ['platform', ['join', 'cup', 'library', 'videos']]
      ];
      if (role === 'student') {
        result[2][1].push('classroom', 'analytics');
        result.push(['account', ['account', 'certificates', 'settings']]);
      }
      return result;
    }
    return [['study', ['home', 'topics', 'subjects', 'join']], ['platform', ['library', 'videos']]];
  }

  if (!classic) {
    const sidebar = document.createElement('aside');
    sidebar.className = 'ag16-sidebar';
    sidebar.id = 'ag16Sidebar';
    sidebar.innerHTML = '<a class="ag16-brand" href="index.html"><img src="icons/icon-192.png" alt=""><span><b>AGARTUU</b><small>16.0</small></span></a><nav id="ag16Nav"></nav><div class="ag16-sidebar-foot"><a id="ag16About" href="ort-info.html"></a></div>';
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
  const mobile = matchMedia(classic ? '(max-width: 900px)' : '(max-width: 850px)');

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
    document.body.classList.toggle('ag16-collapsed', !classic && collapsed && !mobile.matches);
    document.body.classList.toggle(classic ? 'ag-menu-open' : 'ag16-open', expanded && mobile.matches);
    toggle.setAttribute('aria-expanded', String(mobile.matches ? expanded : !collapsed));
    overlay.hidden = !expanded || !mobile.matches;
    sidebar.inert = mobile.matches && !expanded;
  }
  function close() { expanded = false; updateSidebar(); }
  toggle.innerHTML = icon('menu');
  toggle.onclick = () => {
    if (mobile.matches) expanded = !expanded;
    else if (!classic) {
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
    if (page === 'home' && hash === 'offline') return 'offline';
    if (page === 'smart-study' && ['diagnostic', 'calculator'].includes(hash)) return hash;
    if (page === 'library' && hash === 'videos') return 'videos';
    if (page === 'account' && hash === 'myCertificates') return 'certificates';
    if (page === 'account' && hash === 'settings') return 'settings';
    if (page === 'exam' && ['plan', 'coach', 'mistakes', 'bank'].includes(hash)) return hash;
    if (page === 'exam' && hash === 'admin') return 'editor';
    if (page === 'exam' && hash === 'teacher') return 'assignments';
    if (page === 'exam' && hash === 'home') return 'analytics';
    return page === 'live' ? 'join' : page;
  }
  function entry(key) {
    const [symbol, url, ky, ru] = entries[key];
    return { key, symbol, url, title: t(ky, ru) };
  }
  function navLink(key, footer = false) {
    const { symbol, url, title } = entry(key);
    const short = { home: t('Башкы', 'Главная'), subjects: t('Предмет', 'Предметы'), exam: t('Тест', 'Тест'),
      live: 'QR', join: 'QR', classroom: t('Группа', 'Группы'), account: t('Кабинет', 'Кабинет') };
    return `<a href="${url}" title="${title}"${key === selected() ? ' aria-current="page"' : ''}${classic && !footer ? ' class="ag-navlink"' : ''}>${icon(symbol)}<span>${footer && short[key] ? short[key] : title}</span></a>`;
  }
  function links() {
    const visible = blocks();
    const active = selected();
    id('ag16Crumb').textContent = entries[active] ? entry(active).title : document.title;
    id('ag16Nav').innerHTML = visible.map(([category, list]) =>
      classic ? `<div class="ag-navgroup"><span>${t(...groups[category])}</span>${list.map(key => navLink(key)).join('')}</div>`
        : `<section><h2>${t(...groups[category])}</h2>${list.map(key => navLink(key)).join('')}</section>`).join('');
    if (classic) {
      const keys = role === 'teacher' ? ['home', 'classroom', 'live', 'account']
        : role === 'student' ? ['home', 'exam', 'subjects', 'join', 'account'] : ['home', 'topics', 'subjects', 'join'];
      id('ag16Bottom').innerHTML = keys.map(key => navLink(key, true)).join('');
    }
  }
  function chrome() {
    if (classic) document.documentElement.lang = language;
    else { sidebar.lang = language; id('ag16Crumb').closest('header').lang = language; }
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
    } else {
      id('ag16About').innerHTML = icon('book') + '<span>' + t('ОРТ жөнүндө', 'Об ОРТ') + '</span>';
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
    const modes = actual === 'admin' ? ['admin', 'teacher', 'student'] : actual === 'teacher' ? ['teacher', 'student'] : [];
    const modeKey = 'agartuu16_mode_' + (me.profileId || '');
    const saved = read(localStorage, modeKey);
    role = modes.includes(saved) ? saved : actual;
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
    if (local && ['subjects', 'topics', 'university', 'formula', 'tutor'].includes(page) && local.id !== (me.profileId || '')) {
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
  window.AGARTUU16 = { account, t, entry, isPractice };
})();
