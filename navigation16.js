(() => {
  'use strict';
  const page = document.body.dataset.agPage;
  if (!page) return;
  const icon = window.AG_UI.icon;
  const menu = [
    ['Окуу', [
      ['home', 'home', 'Башкы бет', 'index.html'],
      ['exam', 'exam', 'Пробный ОРТ', 'ort-platform.html#setup'],
      ['topics', 'book', 'ОРТ темалары', 'topics.html'],
      ['guide', 'book', 'ОРТ колдонмосу', 'study-guide.html'],
      ['library', 'book', 'Жарыялар жана материалдар', 'catalog16.html'],
      ['subjects', 'subject', 'Кошумча предметтер', 'subject15.html'],
      ['university', 'book', 'Университеттер', 'university.html']
    ]],
    ['Даярдануу', [
      ['smart-study', 'chart', 'Диагностика жана калькулятор', 'smart-study.html'],
      ['plan', 'exam', 'Даярдануу планы', 'ort-platform.html#plan'],
      ['coach', 'chart', 'Машыктыруучу', 'ort-platform.html#coach'],
      ['mistakes', 'logic', 'Каталарым', 'ort-platform.html#mistakes'],
      ['bank', 'book', 'Суроолор банкы', 'ort-platform.html#bank'],
      ['logic', 'logic', 'Логикалык табышмактар', 'logic14.html'],
      ['formula', 'board', 'Такта жана формулалар', 'formula.html']
    ]],
    ['Платформа', [
      ['live', 'qr', 'AGARTUU NEXUS', 'join.html'],
      ['cup', 'chart', 'AGARTUU CUP', 'cup.html'],
      ['scan', 'qr', 'AGARTUU Scan', 'scan.html', 'teacher'],
      ['classroom', 'users', 'Группалар', 'classroom13.html', 'account'],
      ['builder', 'exam', 'Тест конструктору', 'test-builder.html', 'teacher'],
      ['analytics', 'chart', 'Аналитика', 'ort-platform.html#home'],
      ['account', 'account', 'Жеке кабинет', 'account.html', 'account'],
      ['settings', 'account', 'Орнотуулар', 'account.html#settings', 'account']
    ]]
  ];
  const id = name => document.getElementById(name);
  const sidebar = document.createElement('aside');
  sidebar.className = 'ag16-sidebar';
  sidebar.id = 'ag16Sidebar';
  sidebar.innerHTML = `<a class="ag16-brand" href="index.html" title="AGARTUU башкы бет"><img src="icons/icon-192.png" alt=""><span><b>AGARTUU</b><small>16.0</small></span></a><nav id="ag16Nav" aria-label="Негизги меню"></nav><div class="ag16-sidebar-foot"><a href="ort-info.html" title="ОРТ жөнүндө">${icon('book')}<span>ОРТ жөнүндө</span></a></div>`;
  const overlay = document.createElement('button');
  overlay.type = 'button';
  overlay.className = 'ag16-overlay';
  overlay.hidden = true;
  overlay.setAttribute('aria-label', 'Менюну жабуу');

  const toolbar = document.createElement('header');
  toolbar.className = 'ag16-toolbar';
  toolbar.innerHTML = `<button class="ag-square" id="ag16Toggle" type="button" aria-label="Менюну ачуу же жыйноо" aria-controls="ag16Sidebar">${icon('menu')}</button><span id="ag16Crumb"></span><div class="ag16-toolbar-actions"><select id="ag16Mode" aria-label="Кабинет режими" hidden></select><button class="ag-square" id="ag16Theme" type="button" aria-label="Түс режими"></button><a id="ag16Profile" class="ag16-profile" href="login14.html">${icon('account')}<span>Кирүү</span></a><button class="ag-square" id="ag16Logout" type="button" aria-label="Аккаунттан чыгуу" title="Аккаунттан чыгуу" hidden>${icon('logout')}</button></div>`;
  document.body.classList.add('ag16-shell');
  document.body.prepend(toolbar, sidebar, overlay);

  const mobile = matchMedia('(max-width: 850px)');
  let collapsed = false, role, trueRole, expanded = false;
  try { collapsed = localStorage.getItem('agartuu16_sidebar') === 'collapsed'; } catch {}
  const theme = () => {
    let preference;
    try { preference = localStorage.getItem('ort14_theme'); } catch {}
    const dark = preference ? preference === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
    document.body.classList.toggle('dark', dark);
    id('ag16Theme').innerHTML = icon(dark ? 'sun' : 'moon');
    id('ag16Theme').setAttribute('aria-label', dark ? 'Жарык режим' : 'Караңгы режим');
  };
  theme();
  id('ag16Theme').onclick = () => {
    try { localStorage.setItem('ort14_theme', document.body.classList.contains('dark') ? 'light' : 'dark'); } catch {}
    theme();
  };
  id('ag16Toggle').onclick = () => {
    if (mobile.matches) expanded = !expanded;
    else {
      collapsed = !collapsed;
      try { localStorage.setItem('agartuu16_sidebar', collapsed ? 'collapsed' : 'expanded'); } catch {}
    }
    updateSidebar();
  };
  function close() { expanded = false; updateSidebar(); }
  function updateSidebar() {
    document.body.classList.toggle('ag16-collapsed', collapsed && !mobile.matches);
    document.body.classList.toggle('ag16-open', expanded && mobile.matches);
    id('ag16Toggle').setAttribute('aria-expanded', String(mobile.matches ? expanded : !collapsed));
    overlay.hidden = !expanded || !mobile.matches;
    sidebar.inert = mobile.matches && !expanded;
  }
  overlay.onclick = () => { close(); id('ag16Toggle').focus(); };
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && expanded) { close(); id('ag16Toggle').focus(); }
  });
  mobile.addEventListener('change', close);
  updateSidebar();

  function selected() {
    const hash = location.hash.slice(1);
    if (page === 'exam' && ['plan', 'coach', 'mistakes', 'bank', 'teacher', 'admin'].includes(hash)) return hash;
    if (page === 'exam' && hash === 'home') return 'analytics';
    if (page === 'account' && hash === 'settings') return 'settings';
    return page;
  }

  function links() {
    const teacher = ['teacher', 'admin'].includes(role);
    const active = selected();
    const groups = menu.map(([name, items]) => [name, items.filter(item =>
      !item[4] || (item[4] === 'account' ? !!role : teacher))]);
    if (trueRole === 'admin') groups[2][1].push(['control','board','Башкаруу панели','admin16.html']);
    if (teacher) {
      groups[2][1] = groups[2][1].map(item => item[0] === 'live' ? [...item.slice(0, 3), 'multiplayer.html'] : item);
      groups[2][1].push(['join', 'qr', 'Таймашка кошулуу', 'join.html']);
      groups[1][1].push(['admin', 'exam', 'Жергиликтүү суроо редактору', 'ort-platform.html#admin'], ['teacher', 'exam', 'Жергиликтүү тапшырмалар', 'ort-platform.html#teacher']);
    }
    id('ag16Crumb').textContent = groups.flatMap(([, items]) => items).find(item => item[0] === active)?.[2] || document.title;
    id('ag16Nav').innerHTML = groups.map(([name, items]) =>
      `<section><h2>${name}</h2>${items.map(([key, symbol, label, url]) =>
        `<a href="${url}" title="${label}"${key === active ? ' aria-current="page"' : ''}>${icon(symbol)}<span>${label}</span></a>`).join('')}</section>`).join('');
  }
  links();
  sidebar.addEventListener('click', event => { if (event.target.closest('a')) close(); });
  window.addEventListener('hashchange', links);

  const account = fetch('/api/account/me', { cache: 'no-store' }).then(async response => {
    if (!response.ok) throw Error('Сервер жеткиликсиз.');
    const me = await response.json();
    trueRole = me.role;
    const modes = trueRole === 'admin' ? ['admin', 'teacher', 'student'] : trueRole === 'teacher' ? ['teacher', 'student'] : [];
    const labels = { admin: 'Администратор режими', teacher: 'Мугалим режими', student: 'Окуучу режими' };
    const modeKey = 'agartuu16_mode_' + (me.profileId || '');
    let savedMode;
    try { savedMode = localStorage.getItem(modeKey); } catch {}
    role = modes.includes(savedMode) ? savedMode : trueRole;
    me.viewMode = role;
    const select = id('ag16Mode');
    if (modes.length) {
      select.hidden = false;
      select.replaceChildren(...modes.map(value => new Option(labels[value], value)));
      select.value = role;
      select.onchange = () => {
        try { localStorage.setItem(modeKey, select.value); } catch {}
        location.assign(select.value === 'admin' ? 'admin16.html' : 'index.html');
      };
    }
    const local = window.ORT_PROFILE12;
    if (local && ['subjects', 'topics', 'university', 'formula'].includes(page) && local.id !== (me.profileId || '')) {
      local.activate(me.profileId || '');
      location.reload();
    }
    if (me.email) {
      id('ag16Profile').href = 'account.html';
      id('ag16Profile').lastElementChild.textContent = me.profile?.name || 'Кабинет';
      id('ag16Logout').hidden = false;
    }
    links();
    return me;
  });
  account.catch(() => {});
  id('ag16Logout').onclick = async function () {
    this.disabled = true;
    try {
      await window.ORT_SYNC12?.flush();
      const response = await fetch('/api/account/logout', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
      if (!response.ok) throw Error();
      window.ORT_PROFILE12?.activate('');
      location.replace('index.html');
    } catch {
      alert('Чыгуу ишке ашкан жок. Интернетти текшер.');
      this.disabled = false;
    }
  };
  window.AGARTUU16 = { account };
})();
