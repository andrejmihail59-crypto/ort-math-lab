(() => {
  'use strict';

  const tabs = document.getElementById('adminTabs');
  const panel = document.getElementById('adminPanel');
  const status = document.getElementById('adminMessage');
  let section = 'overview';
  const el = (tag, value, klass) => {
    const element = document.createElement(tag);
    if (value !== undefined) element.textContent = value;
    if (klass) element.className = klass;
    return element;
  };
  const date = value => value ? new Intl.DateTimeFormat('ky-KG', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value)) : '—';
  const roles = { admin: 'Super Admin', teacher: 'Мугалим', student: 'Окуучу' };
  const kinds = { subject: 'Предмет', topic: 'Тема жана теория', question: 'Суроо', video: 'Видеосабак', announcement: 'Жарыя' };
  const routes = { overview: 'Жалпы маалымат', users: 'Колдонуучулар', applications: 'Өтүнмөлөр', content: 'Контент', smart: 'SMART Education', signatures: 'Сертификаттарды башкаруу', feedback: 'Кайрылуулар', audit: 'Audit Log' };
  const run = async fn => {
    status.textContent = '';
    try { await fn(); }
    catch (error) { status.textContent = error.message; }
  };
  function button(parent, title, fn) {
    const button = el('button', title, 'ag16-btn');
    button.type = 'button';
    button.onclick = async () => {
      button.disabled = true;
      try { await run(fn); } finally { button.disabled = false; }
    };
    parent.append(button);
    return button;
  }
  function card(parent, title) {
    const node = el('section', undefined, 'ag16-panel');
    if (title) node.append(el('h2', title));
    parent.append(node);
    return node;
  }
  function field(parent, label, tag = 'input', initial = '') {
    const wrap = el('label', label);
    const control = el(tag);
    control.value = initial;
    wrap.append(control);
    parent.append(wrap);
    return control;
  }
  function dropdown(parent, label, choices, initial) {
    const input = field(parent, label, 'select');
    for (const [value, title] of choices) input.add(new Option(title, value));
    if (initial !== undefined) input.value = initial;
    return input;
  }
  function form(parent) {
    const node = el('form', undefined, 'ag16-form');
    parent.append(node);
    return node;
  }
  function submit(parent, title, fn) {
    const b = el('button', title, 'ag16-btn');
    b.type = 'submit';
    parent.append(b);
    parent.onsubmit = async event => {
      event.preventDefault();
      b.disabled = true;
      try { await run(fn); } finally { b.disabled = false; }
    };
    return b;
  }
  async function api(path = '', body) {
    const response = await fetch('/api/account/admin' + path, {
      cache: 'no-store',
      ...(body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {})
    });
    const data = await response.json();
    if (!response.ok) throw Error(data.error || 'Сервер жеткиликсиз.');
    return data;
  }
  async function change(path, body, title) {
    if (!confirm(title)) return false;
    await api(path, { ...body, confirmation: 'ЫРАСТАЙМ' });
    return true;
  }
  function paging(parent, data, render) {
    const row = el('div', undefined, 'ag16-actions');
    if (data.offset) button(row, 'Мурунку', () => render(Math.max(0, data.offset - 25)));
    if (data.offset + data.items.length < data.total) button(row, 'Кийинки', () => render(data.offset + 25));
    if (data.total) row.append(el('span', `${data.offset + 1}–${data.offset + data.items.length} / ${data.total}`));
    parent.append(row);
  }
  function empty(parent, items) {
    if (!items.length) parent.append(el('p', 'Маалымат жок.', 'ag16-muted'));
  }
  function showPending(count) {
    applicationTab.textContent = count ? `Өтүнмөлөр (${count})` : 'Өтүнмөлөр';
  }

  async function overview() {
    const { stats, registrations, health } = await api();
    if (section !== 'overview') return;
    panel.replaceChildren();
    showPending(stats.pending);
    const grid = el('div', undefined, 'admin16-grid');
    panel.append(grid);
    const labels = { accounts: 'Катталган аккаунттар', students: 'Окуучулар', teachers: 'Мугалимдер', superAdmins: 'Super Admin',
      active: 'Активдүү · 24 саат', groups: 'Группалар', tests: 'Тапшырылган тесттер', live: 'Аяктаган QR LIVE',
      pending: 'Кароодогу өтүнмөлөр', publishedContent: 'Жарыяланган материалдар' };
    for (const [name, label] of Object.entries(labels)) {
      const node = card(grid);
      node.append(el('span', label), el('strong', stats[name] ?? 0));
    }
    const chart = card(panel, 'Катталуулар · 14 күн (UTC)');
    const wrap = el('div', undefined, 'admin16-chart-wrap');
    const bars = el('ul', undefined, 'admin16-chart');
    const max = Math.max(1, ...registrations.map(row => row.count));
    for (const row of registrations) {
      const item = el('li'), bar = el('i');
      bar.style.setProperty('--bar', 100 * row.count / max + 'px');
      bar.setAttribute('aria-hidden', 'true');
      item.append(el('strong', row.count), bar, el('small', row.day.slice(5)));
      bars.append(item);
    }
    wrap.append(bars);
    chart.append(wrap, el('p', `Катталган күнү белгисиз: ${stats.unknownRegistration}`, 'ag16-muted'));
    const service = card(panel, 'Сервер жана маалымат базасы');
    service.append(el('p', `Сервер · ${health.server} | Сактагыч · ${health.storage} | Жазууга даяр · ${health.writeReady ? 'Ооба' : 'Жок'}`));
  }

  async function users() {
    panel.replaceChildren();
    const search = form(card(panel, 'Колдонуучуну издөө'));
    const q = field(search, 'Аты же email');
    q.type = 'search';
    const rows = card(panel, 'Колдонуучулар');
    const details = el('div');
    panel.append(details);
    async function list(offset = 0) {
      const data = await api('/users?' + new URLSearchParams({ q: q.value, offset }));
      rows.replaceChildren(el('h2', 'Колдонуучулар'));
      empty(rows, data.items);
      for (const user of data.items) {
        const item = el('div', undefined, 'ag16-actions');
        item.append(el('span', [user.name, user.email, roles[user.role], user.blockedUntil && 'Бөгөттөлгөн'].filter(Boolean).join(' · ')));
        button(item, 'Аккаунтту ачуу', () => detail(user.id));
        rows.append(item);
      }
      paging(rows, data, list);
    }
    async function detail(id, offset = 0) {
      const data = await api('/users/' + encodeURIComponent(id) + '?offset=' + offset);
      const { user, groups } = data;
      const info = card(details, user.name || user.email);
      details.replaceChildren(info);
      info.append(el('p', `${user.email} · ${roles[user.role]} · Катталган күнү ${date(user.registeredAt)} · Акыркы активдүүлүк ${date(user.lastActiveAt)}`));
      if (user.blockedUntil) info.append(el('p', 'Бөгөттөлгөн мөөнөт · ' + date(user.blockedUntil)));
      async function update(action, label, params = {}) {
        if (await change('/users/' + id, { action, ...params }, label + '?')) {
          await Promise.all([list(), detail(id)]);
          status.textContent = 'Өзгөртүү сакталды.';
        }
      }
      if (user.role !== 'admin') {
        const actions = el('div', undefined, 'ag16-actions');
        info.append(actions);
        const teacher = user.role === 'teacher';
        button(actions, teacher ? 'Мугалим укугун алып салуу' : 'Мугалим укугун берүү',
          () => update(teacher ? 'revoke' : 'grant', teacher ? 'Мугалим укугун алып саласызбы' : 'Мугалим укугун бересизби'));
        if (user.blockedUntil) button(actions, 'Блоктон чыгаруу', () => update('unblock', 'Аккаунтту блоктон чыгаруу'));
        else {
          const hours = field(actions, 'Бөгөттөө мөөнөтү · саат', 'input', '24');
          hours.type = 'number'; hours.min = 1; hours.max = 720;
          button(actions, 'Убактылуу бөгөттөө', () => update('block', 'Аккаунтту бөгөттөө', { hours: Number(hours.value) }));
        }
      }
      const grades = card(details, 'Тест жыйынтыктары');
      empty(grades, data.scores.items);
      for (const item of data.scores.items)
        grades.append(el('p', `${item.type} · ${date(item.date)} · ${item.score ?? '—'}/${item.maximum ?? '—'}`));
      paging(grades, data.scores, next => detail(id, next));
      const membership = card(details, 'Группалар');
      empty(membership, groups);
      for (const group of groups) {
        const controls = el('div', undefined, 'ag16-actions');
        controls.append(el('span', `${group.name} · ${group.members} мүчө`));
        membership.append(controls);
        const name = field(controls, 'Группанын аты', 'input', group.name);
        button(controls, 'Аталышын сактоо', async () => {
          if (await change('/groups', { action: 'rename', owner: group.owner, group: group.id, name: name.value }, 'Группанын атын өзгөртүү?'))
            await detail(id);
        });
        if (!group.owned) button(controls, 'Мүчөлүктү алып салуу', async () => {
          if (await change('/groups', { action: 'remove-member', owner: group.owner, group: group.id, member: id }, 'Группадан бул мүчөнү чыгаруу?'))
            await detail(id);
        });
      }
    }
    submit(search, 'Издөө', () => list());
    return list();
  }

  async function applications(offset = 0) {
    const data = await api('/applications?offset=' + offset);
    if (section !== 'applications') return;
    showPending(data.total);
    panel.replaceChildren();
    empty(panel, data.items);
    for (const row of data.items) {
      const node = card(panel, row.application.name || row.email);
      const student = row.application.requestedRole === 'student';
      node.append(el('p', [row.email, student ? 'Окуучу ролуна өтүү' : 'Мугалим ролуна өтүү', row.application.subject,
        row.application.institution, date(row.application.submittedAt)].filter(Boolean).join(' · ')),
        el('p', row.application.note, 'admin16-copy'));
      const decisions = student ? [['approve-student', 'Кабыл алуу'], ['reject-student', 'Четке кагуу']]
        : [['approve', 'Кабыл алуу'], ['reject', 'Четке кагуу']];
      for (const [action, label] of decisions) {
        button(node, label, async () => {
          if (await change('/users/' + row.id, { action }, label + '?')) await applications(offset);
        });
      }
    }
    paging(panel, data, applications);
  }

  async function content() {
    const { items } = await api('/content');
    if (section !== 'content') return;
    panel.replaceChildren();
    const editor = card(panel, 'Контент редактору');
    const list = card(panel, 'Материалдар');
    function edit(item) {
      editor.replaceChildren(el('h2', item ? 'Материалды оңдоо' : 'Жаңы материал'));
      const fields = form(editor);
      const kind = dropdown(fields, 'Түрү', Object.entries(kinds), item?.kind);
      kind.disabled = Boolean(item);
      const title = field(fields, 'Аталышы же суроо', 'input', item?.title);
      title.required = true;
      const body = field(fields, 'Теория, түшүндүрмө же жарыянын тексти', 'textarea', item?.description);
      body.required = true;
      const parent = dropdown(fields, 'Тиешелүү предмет же тема', [], '');
      const video = field(fields, 'YouTube же Vimeo шилтемеси', 'input', item?.url);
      video.type = 'url';
      const published = field(fields, 'Жарыялоо');
      published.type = 'checkbox'; published.checked = item?.published || false;
      const options = el('section');
      fields.append(options);
      const values = Array.from({ length: 4 }, (_, i) => field(options, `Жооп ${i + 1}`, 'input', item?.options?.[i]));
      const answer = dropdown(options, 'Туура жооп', values.map((_, i) => [String(i), String(i + 1)]), String(item?.answer || 0));
      function update() {
        const type = kind.value;
        options.hidden = type !== 'question';
        video.parentElement.hidden = type !== 'video';
        video.required = type === 'video';
        video.disabled = type !== 'video';
        parent.parentElement.hidden = !['topic', 'question'].includes(type);
        parent.replaceChildren(new Option('Тандаңыз', ''), ...items
          .filter(row => row.kind === (type === 'topic' ? 'subject' : 'topic'))
          .map(row => new Option(row.title, row.id)));
        parent.value = item?.parent || '';
      }
      kind.onchange = update;
      update();
      submit(fields, 'Сактоо', async () => {
        if (await change('/content', { id: item?.id, revision: item?.revision, kind: kind.value, title: title.value,
          description: body.value, published: published.checked, parent: parent.value, url: video.value,
          options: values.map(input => input.value), answer: Number(answer.value) }, 'Материалды сактоо?')) {
          await content();
          status.textContent = 'Материал сакталды.';
        }
      });
    }
    button(list, 'Жаңы материал', () => edit());
    for (const item of items) {
      const node = el('div', undefined, 'ag16-actions');
      node.append(el('span', `${kinds[item.kind]} · ${item.title} · ${item.published ? 'Жарыяланган' : 'Черновик'}`));
      button(node, 'Оңдоо', () => edit(item));
      list.append(node);
    }
    edit();
  }

  async function feedback(offset = 0) {
    const data = await api('/feedback?offset=' + offset);
    if (section !== 'feedback') return;
    panel.replaceChildren();
    empty(panel, data.items);
    for (const row of data.items) {
      const node = card(panel, row.source || 'Кайрылуу');
      node.append(el('p', date(row.date)), el('p', row.message, 'admin16-copy'));
      if (row.reviewed) node.append(el('p', 'Каралды.'));
      else button(node, 'Каралды деп белгилөө', async () => {
        if (await change('/feedback/' + row.id, {}, 'Билдирүүнү каралды деп белгилөө?')) await feedback(offset);
      });
    }
    paging(panel, data, feedback);
  }

  async function audit(offset = 0) {
    const data = await api('/audit?offset=' + offset);
    if (section !== 'audit') return;
    panel.replaceChildren();
    const list = card(panel, 'Аракеттердин журналы');
    empty(list, data.items);
    for (const row of data.items)
      list.append(el('p', [date(row.date), row.action, row.actor, row.target,
        row.before && roles[row.before] + ' → ' + roles[row.after], row.blockedUntil && date(row.blockedUntil)].filter(Boolean).join(' · ')));
    paging(panel, data, audit);
  }

  async function smart(offset = 0, source = '', query = '') {
    const [settings, bank] = await Promise.all([
      api('/smart-flags'),
      api('/question-audit?' + new URLSearchParams({ offset, source, q: query }))
    ]);
    if (section !== 'smart') return;
    panel.replaceChildren();
    const modules = card(panel, 'Модулдарды башкаруу');
    const labels = { certificates: 'Сертификаттар', diagnostic: 'Диагностикалык тест', calculator: 'Балл калькулятору', cup: 'AGARTUU CUP (архив)', paperScan: 'Кагаз Scan (архив)', legacyBuilder: 'Test Builder (архив)' };
    for (const [key, enabled] of Object.entries(settings.flags)) {
      const row = el('div', undefined, 'ag16-actions');
      row.append(el('strong', labels[key]), el('span', enabled ? 'Иштеп жатат' : 'Өчүрүлгөн'));
      const toggle = button(row, enabled ? 'Өчүрүү' : 'Иштетүү', async () => {
        if (await change('/smart-flags', { key, enabled: !enabled }, labels[key] + ' жөндөөсүн өзгөртүү?')) await smart(offset, source, query);
      });
      toggle.disabled = settings.locked.includes(key);
      modules.append(row);
    }
    const review = card(panel, 'Суроолордун сапатын текшерүү');
    review.append(el('p', 'Автоматтык түзүлүш текшерүүсү. Табылган саптар мугалимдин кароосун талап кылат.'));
    const filters = form(review);
    const sources = [['', 'Бардык банктар'], ...bank.sources.map(row => [row.source, row.source + ' · ' + row.findings + ' / ' + row.checked])];
    const filter = dropdown(filters, 'Банк', sources, source);
    const search = field(filters, 'ID, суроо же тема', 'input', query);
    submit(filters, 'Издөө', () => smart(0, filter.value, search.value.trim()));
    empty(review, bank.items);
    for (const row of bank.items) {
      const item = card(review, row.source + ' · #' + row.id);
      item.append(el('p', row.question), el('p', row.codes.map(code => bank.issueLabels[code]).join(' · ')));
      if (row.duplicateOf) item.append(el('p', 'Окшош тапшырма #' + row.duplicateOf));
    }
    paging(review, bank, next => smart(next, source, query));
  }

  async function signatures() {
    const me = await window.AGARTUU16.account;
    if (section !== 'signatures') return;
    await window.AGARTUU_SIGNATURE17.mount(card(panel), me);
  }
  const render = { overview, users, applications, content, smart, signatures, feedback, audit };
  const buttons = new Map(Object.entries(routes).map(([name, label]) => [name, button(tabs, label, () => select(name))]));
  const applicationTab = buttons.get('applications');
  function select(name) {
    section = name;
    for (const [id, nav] of buttons) {
      if (id === name) nav.setAttribute('aria-current', 'page');
      else nav.removeAttribute('aria-current');
    }
    panel.replaceChildren();
    return render[name]();
  }
  run(async () => {
    const me = await window.AGARTUU16.account;
    if (!me.superAdmin) throw Error('Бул панелге Super Admin гана кире алат.');
    tabs.hidden = false;
    await select(location.hash === '#applications' ? 'applications' : 'overview');
    setInterval(async () => {
      try {
        const { count } = await api('/notifications');
        if (count > Number(applicationTab.dataset.count || 0)) status.textContent = 'Жаңы мугалимдик өтүнмө бар.';
        applicationTab.dataset.count = count;
        showPending(count);
      } catch { /* The next protected action reports session errors. */ }
    }, 20000);
  });
})();
