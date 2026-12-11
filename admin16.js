(() => {
  'use strict';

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
    window.AGARTUU16.setAdminPending(count);
  }

  function statsGrid(parent, stats, labels) {
    const grid = el('div', undefined, 'admin16-grid');
    parent.append(grid);
    for (const [name, label] of Object.entries(labels)) {
      const node = card(grid);
      node.append(el('span', label), el('strong', stats[name] ?? 0));
    }
  }

  async function overview() {
    const { stats, series, health } = await api();
    if (section !== 'overview') return;
    panel.replaceChildren();
    showPending(stats.pending);
    panel.append(el('h1', 'Super Admin'));
    statsGrid(panel, stats, { accounts: 'Катталган аккаунттар', students: 'Окуучулар', teachers: 'Мугалимдер', superAdmins: 'Super Admin',
      active: 'Активдүү · 24 саат', groups: 'Группалар', tests: 'Тапшырылган тесттер', live: 'Аяктаган QR LIVE',
      pending: 'Кароодогу өтүнмөлөр' });
    const dashboard = el('div', undefined, 'admin17-overview');
    panel.append(dashboard);
    const chart = card(dashboard, 'Платформанын статистикасы');
    const filters = form(chart);
    const metric = dropdown(filters, 'Көрсөткүч', [['registrations', 'Катталуулар'], ['active', 'Акыркы активдүүлүк'], ['tests', 'Тесттер'], ['live', 'QR таймаштары']]);
    const period = dropdown(filters, 'Мезгил', [['7', '7 күн'], ['14', '14 күн'], ['30', '30 күн']], '14');
    const wrap = el('div', undefined, 'admin16-chart-wrap');
    const bars = el('ul', undefined, 'admin16-chart');
    const selected = el('output', undefined, 'ag16-muted');
    selected.setAttribute('aria-live', 'polite');
    function draw() {
      const rows = series.slice(-Number(period.value));
      const key = metric.value;
      const max = Math.max(1, ...rows.map(row => row[key]));
      bars.replaceChildren();
      bars.style.setProperty('--bins', rows.length);
      for (const row of rows) {
        const item = el('li');
        const point = el('button', undefined, 'admin17-point');
        point.type = 'button';
        point.setAttribute('aria-label', `${row.day} · ${row[key]}`);
        point.onclick = () => { selected.textContent = `${row.day} · ${row[key]}`; };
        const bar = el('i');
        bar.style.setProperty('--bar', 105 * row[key] / max + 'px');
        bar.setAttribute('aria-hidden', 'true');
        point.append(el('strong', row[key]), bar, el('small', row.day.slice(5)));
        item.append(point);
        bars.append(item);
      }
      selected.textContent = key === 'registrations' ? `Катталган күнү белгисиз · ${stats.unknownRegistration}` : key === 'active'
        ? 'Ар бир аккаунт акыркы активдүү болгон күн боюнча бир жолу саналат.' : 'Даталар UTC боюнча көрсөтүлөт.';
    }
    filters.onchange = draw;
    wrap.append(bars);
    chart.append(wrap, selected);
    draw();
    const service = card(dashboard, 'Системанын абалы');
    service.id = 'system-status';
    const system = el('dl', undefined, 'admin17-service');
    for (const [label, value] of [
      ['Сервер', health.server === 'ok' ? (health.render ? 'Render жооп берди' : 'Жергиликтүү сервер жооп берди') : 'Жеткиликсиз'],
      ['Маалымат базасы', health.storage === 'postgres' ? 'PostgreSQL' : health.storage === 'local' ? 'Жергиликтүү сактагыч' : 'Убактылуу сактагыч'],
      ['Жазууга даяр', health.writeReady ? 'Ооба' : 'Жок'],
      ['Firebase · акыркы токен текшерүүсү', health.lastFirebaseVerification ? date(health.lastFirebaseVerification) : 'Бул серверде азырынча каттала элек']
    ]) system.append(el('dt', label), el('dd', value));
    service.append(system);
    const checkResult = el('p');
    checkResult.setAttribute('role','status');
    service.append(checkResult);
    button(service, 'Firebase ачкычтарын текшерүү', async()=>{
      const result=await api('/service-health');
      checkResult.textContent=(result.firebaseSigningKeys ? 'Firebase кол коюу ачкычтары жеткиликтүү.' :
        'Firebase кол коюу ачкычтары азыр жеткиликсиз.')+' · '+date(result.checkedAt);
    });
    const quick = card(panel, 'Тез башкаруу');
    const links = el('div', undefined, 'admin17-quick');
    for (const [label, href] of [ ['Колдонуучулар', '#users'], ['Роль өтүнмөлөрү', '#applications'], ['Суроолор банкы', '#questions'],
      ['Сертификаттар', '#signatures'], ['QR LIVE', 'multiplayer.html'], ['Classroom', 'classroom13.html'], ['Модулдар', '#smart'],
      ['Коопсуздук', 'account.html#settings'], ['Audit Log', '#audit'] ]) {
      const link = el('a', label, 'ag16-btn ag16-plain');
      link.href = href;
      links.append(link);
    }
    quick.append(links);
  }

  async function users(directId) {
    panel.replaceChildren();
    if (directId) return detail(directId);
    panel.append(el('h1', 'Колдонуучулар'));
    const totals = el('div');
    panel.append(totals);
    const search = form(card(panel, 'Издөө жана чыпкалар'));
    const q = field(search, 'Аты же email');
    q.type = 'search';
    const role = dropdown(search, 'Роль', [['', 'Бардыгы'], ...Object.entries(roles)]);
    const state = dropdown(search, 'Абалы', [['', 'Бардыгы'], ['enabled', 'Ачык'], ['blocked', 'Бөгөттөлгөн']]);
    const registered = field(search, 'Катталуу · күндөн тартып');
    const active = field(search, 'Активдүүлүк · күндөн тартып');
    registered.type = active.type = 'date';
    const rows = card(panel, 'Колдонуучулар');
    let filters = {};
    async function list(offset = 0) {
      const data = await api('/users?' + new URLSearchParams({ ...filters, offset }));
      if (section !== 'users' || location.hash.includes('/')) return;
      totals.replaceChildren();
      statsGrid(totals, data.stats, { all: 'Баары', student: 'Окуучулар', teacher: 'Мугалимдер', admin: 'Super Admin', blocked: 'Бөгөттөлгөн' });
      rows.replaceChildren(el('h2', 'Колдонуучулар'));
      empty(rows, data.items);
      const table = el('table', undefined, 'admin17-users');
      const head = table.createTHead().insertRow();
      const labels = ['Аккаунт', 'Роль жана абал', 'Катталуу', 'Акыркы активдүүлүк', 'Аракет'];
      labels.forEach(label => head.append(el('th', label)));
      const body = table.createTBody();
      for (const user of data.items) {
        const row = body.insertRow();
        const identity = row.insertCell();
        identity.append(el('strong', user.name || user.email), user.name ? el('small', user.email) : document.createTextNode(''));
        row.insertCell().append(el('strong', roles[user.role]), el('small', user.blockedUntil ? 'Бөгөттөлгөн' : 'Ачык'));
        row.insertCell().textContent = date(user.registeredAt);
        row.insertCell().textContent = date(user.lastActiveAt);
        const link = el('a', 'Аккаунтту ачуу', 'ag16-btn ag16-plain');
        link.href = '#users/' + encodeURIComponent(user.id);
        row.insertCell().append(link);
        Array.from(row.cells).forEach((cell, index) => { cell.dataset.label = labels[index]; });
      }
      if (data.items.length) rows.append(table);
      paging(rows, data, list);
    }
    submit(search, 'Издөө', () => {
      filters = { q: q.value, role: role.value, state: state.value, registered: registered.value, active: active.value };
      return list();
    });
    return list();
  }

    async function detail(id, offset = 0) {
      const data = await api('/users/' + encodeURIComponent(id) + '?offset=' + offset);
      if (section !== 'users' || location.hash.split('/')[1] !== id) return;
      const { user, groups, application } = data;
      const back = el('a', 'Колдонуучуларга кайтуу', 'ag16-btn ag16-plain');
      back.href = '#users';
      panel.replaceChildren(back);
      const info = card(panel, user.name || user.email);
      if (user.photo) {
        const avatar = el('img', undefined, 'admin17-avatar');
        avatar.alt = '';
        avatar.src = user.photo;
        info.prepend(avatar);
      } else info.prepend(el('span', (user.name || user.email).trim().slice(0, 2).toUpperCase(), 'admin17-avatar'));
      info.append(el('p', `${user.email} · ${roles[user.role]} · Катталган күнү ${date(user.registeredAt)} · Акыркы активдүүлүк ${date(user.lastActiveAt)}`));
      if (user.blockedUntil) info.append(el('p', 'Бөгөттөлгөн мөөнөт · ' + date(user.blockedUntil)));
      async function update(action, label, params = {}) {
        if (await change('/users/' + id, { action, ...params }, label + '?')) {
          await detail(id);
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
      const requests = card(panel, 'Роль өтүнмөлөрү');
      empty(requests, data.applications);
      const applicationStates = { pending: 'Кароодо', approved: 'Кабыл алынды', rejected: 'Четке кагылды' };
      for (const entry of data.applications) requests.append(el('p', `${roles[entry.requestedRole]} · ${applicationStates[entry.status] || entry.status} · ${date(entry.submittedAt)}`));
      if (application) {
        const suffix = application.requestedRole === 'student' ? '-student' : '';
        const controls = el('div', undefined, 'ag16-actions');
        requests.append(el('p', [application.subject, application.institution, application.note].filter(Boolean).join(' · ')), controls);
        button(controls, 'Кабыл алуу', () => update('approve' + suffix, 'Өтүнмөнү кабыл алуу'));
        button(controls, 'Четке кагуу', () => update('reject' + suffix, 'Өтүнмөнү четке кагуу'));
      }
      const grades = card(panel, `Тест жыйынтыктары · ${data.scores.total}`);
      empty(grades, data.scores.items);
      for (const item of data.scores.items)
        grades.append(el('p', `${item.type} · ${date(item.date)} · ${item.score ?? '—'}/${item.maximum ?? '—'}`));
      paging(grades, data.scores, next => detail(id, next));
      const membership = card(panel, 'Группалар');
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
      const actions = card(panel, 'Административдик аракеттер');
      empty(actions, data.actions);
      for (const entry of data.actions) actions.append(el('p', `${date(entry.date)} · ${entry.action}`));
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

  async function smart() {
    const settings = await api('/smart-flags');
    if (section !== 'smart') return;
    panel.replaceChildren();
    const modules = card(panel, 'Модулдарды башкаруу');
    const labels = { certificates: 'Сертификаттар', diagnostic: 'Диагностикалык тест', calculator: 'Балл калькулятору', cup: 'AGARTUU CUP (архив)', paperScan: 'Кагаз Scan (архив)', legacyBuilder: 'Test Builder (архив)' };
    for (const [key, enabled] of Object.entries(settings.flags)) {
      const row = el('div', undefined, 'admin17-module');
      const info = el('div');
      const locked = settings.locked.includes(key);
      info.append(el('strong', labels[key] || key), el('small', locked ? 'Сервердин конфигурациясында өчүрүлгөн' : enabled ? 'Иштеп жатат' : 'Өчүрүлгөн'));
      row.append(info);
      const toggle = button(row, '', async () => {
        if (await change('/smart-flags', { key, enabled: !enabled }, (labels[key] || key) + ' жөндөөсүн өзгөртүү?')) await smart();
      });
      toggle.className = 'admin17-switch';
      toggle.setAttribute('role', 'switch');
      toggle.setAttribute('aria-label', labels[key] || key);
      toggle.setAttribute('aria-checked', enabled);
      toggle.disabled = locked;
      modules.append(row);
    }
  }

  const difficultyLabels = [['easy', 'Жеңил'], ['medium', 'Орто'], ['hard', 'Татаал']];
  const reviewLabels = { pending: 'Кароодо', approved: 'Каралып ырасталды', archived: 'Архивде' };
  async function questions() {
    const args = new URLSearchParams();
    const [legacy, fresh] = await Promise.all([api('/question-audit'), api('/question-review')]);
    if (section !== 'questions') return;
    panel.append(el('h1', 'Суроолордун сапатын текшерүү'));
    const counts = { ...legacy.counts, archive: legacy.counts.stored - legacy.counts.active + (fresh.counts?.archived || 0), pending: fresh.counts?.pending ?? '—' };
    statsGrid(panel, counts, { stored: 'Сакталган', active: 'Активдүү', repeats: 'Кайталанган', reported: 'Ката билдирилген ID', archive: 'Архив', pending: 'Кароодогу жаңы суроолор' });
    const list = card(panel, 'Суроолор');
    const filters = form(list);
    const mode = dropdown(filters, 'Банк', [['main', 'Негизги банк'], ['legacy', 'Автоматтык аудит'], ['review', 'Мугалимдик кароо']], 'main');
    const add = button(filters, 'Негизги банкка суроо кошуу', () => openMain('new', language.value||'ky'));
    const scope = dropdown(filters, 'Предмет же бөлүм', [['', 'Баары'], ...legacy.sources.map(row => [row.source, row.source])]);
    const language = dropdown(filters, 'Тил', [['', 'Баары'], ['ky', 'Кыргызча'], ['ru', 'Орусча']]);
    const difficulty = dropdown(filters, 'Татаалдык', [['', 'Баары'], ...difficultyLabels]);
    const reviewStatus = dropdown(filters, 'Кароо абалы', [['', 'Баары'], ...Object.entries(reviewLabels)]);
    const issue = dropdown(filters, 'Сапат белгиси', [['', 'Баары'], ...Object.entries(legacy.issueLabels)]);
    const search = field(filters, 'ID, суроо же тема');
    const results = el('div');
    const editor = el('div');
    list.append(results);
    panel.append(editor);
    const setScope = () => {
      scope.replaceChildren();
      const sources = mode.value === 'legacy' ? legacy.sources.map(row => row.source) : ['A', 'B', 'C', 'D', 'E'];
      for (const name of ['', ...sources]) scope.append(new Option(name || 'Баары', name));
      reviewStatus.replaceChildren(new Option('Баары',''), ...Object.entries(mode.value==='main'
        ? {active:'Түп нускасы активдүү',...reviewLabels} : reviewLabels).map(([value,title])=>new Option(title,value)));
      reviewStatus.disabled = mode.value === 'legacy';
      scope.disabled = mode.value === 'main';
      issue.disabled = mode.value !== 'main';
      add.hidden = mode.value !== 'main';
    };
    async function renderList(offset = 0) {
      args.set('offset', offset);
      const isReview = mode.value === 'review';
      const isMain = mode.value === 'main';
      const data = await api((isMain ? '/main-questions?' : isReview ? '/question-review?' : '/question-audit?') + args);
      if (section !== 'questions') return;
      results.replaceChildren();
      if (isReview && data.state !== 'ready') {
        results.append(el('p', data.state === 'invalid' ? 'Жеке банк текшерүүдөн өтпөдү.' : 'Мугалимдик кароо банкы серверде туташтырыла элек.'));
        return;
      }
      empty(results, data.items);
      for (const row of data.items) {
        const item = el('article', undefined, 'admin17-review-row');
        item.append(el('strong', `#${row.id} · ${row.topic || row.section || ''}`), el('p', isReview || isMain ? row.prompt : row.question));
        if (isMain) {
          item.append(el('small', [row.section,reviewLabels[row.status]||'Активдүү',...row.codes.map(code=>data.issues[code])].join(' · ')));
          button(item, 'Суроону ачуу', () => openMain(row.id, args.get('language')||'ky'));
        } else if (isReview) {
          item.append(el('small', `${row.section} · ${reviewLabels[row.status]} · ${row.difficulty}`));
          button(item, 'Суроону ачуу', () => open(row.id));
        } else {
          item.append(el('small', row.codes.map(code => data.issueLabels[code]).join(' · ')));
          if (row.duplicateOf) item.append(el('small', 'Окшош тапшырма #' + row.duplicateOf));
        }
        results.append(item);
      }
      paging(results, data, renderList);
    }
    async function openMain(id, locale) {
      const route = '/main-questions/' + locale + '/' + encodeURIComponent(id);
      const creating = id==='new';
      const { question, status:current, revision, source, history } = creating
        ? {question:{sec:'B',options:[]},status:'pending',revision:0,history:[]} : await api(route);
      if (section!=='questions') return;
      editor.replaceChildren();
      const info = card(editor, creating ? 'Жаңы суроо' : '#' + id + ' · ' + (reviewLabels[current] || 'Активдүү'));
      const edit = form(info);
      const sec = dropdown(edit, 'Бөлүм', [...'ABCDE'].map(code=>[code,code]), question.sec);
      sec.disabled = !creating;
      const topic = field(edit, 'Теманын ID', 'input', question.topicId || '');
      const tier = dropdown(edit, 'Татаалдык', difficultyLabels,
        ({'Жеңил':'easy','Орто':'medium','Орточо':'medium','Кыйын':'hard','Өтө кыйын':'hard'})[question.level] || 'medium');
      const prompt = field(edit, 'Суроонун шарты', 'textarea', question.question || '');
      const columns = field(edit, 'А жана Б колонкалары · эки сап', 'textarea', (question.columns || []).join('\n'));
      const passage = field(edit, 'Окула турган текст', 'textarea', question.passage || '');
      const options = field(edit, 'Жооп варианттары · ар бири өзүнчө сапта', 'textarea', question.options.join('\n'));
      const answer = field(edit, 'Туура жооптун номери', 'input', question.answer===undefined?'':String(question.answer+1));
      answer.type='number'; answer.min=1; answer.max=5;
      const explanation = field(edit, 'Чыгарылышы', 'textarea', question.explanation || '');
      const split = control => control.value.split('\n').map(line=>line.trim()).filter(Boolean);
      const draft = () => ({ sec:sec.value, topicId:topic.value.trim(), difficulty:tier.value,
        question:prompt.value, options:split(options), columns:split(columns), passage:passage.value,
        explanation:explanation.value, answer:answer.valueAsNumber-1 });
      const preview = el('div',undefined,'admin16-copy');
      button(edit,'Алдын ала көрүү',()=>{
        const next=draft();
        preview.replaceChildren(el('h3','Алдын ала көрүү'),el('p',next.question));
        if(next.columns.length)preview.append(el('p',next.columns.join(' · ')));
        if(next.passage)preview.append(el('p',next.passage));
        preview.append(el('p',next.options.map((label,i)=>(i+1)+'. '+label+(i===next.answer?' ✓':'')).join('\n')),
          el('p',next.explanation));
      });
      edit.append(preview);
      submit(edit,'Өзгөртүүнү кароого сактоо',async()=>{
        if(!window.confirm('Бул версияны кароого сактайсызбы?'))return;
        const data=await api(route,{action:'edit',draft:draft(),revision,confirmation:'ЫРАСТАЙМ'});
        await Promise.all([openMain(String(data.id),locale),renderList(Number(args.get('offset')))]);
      });
      if(!creating){
        const actions=el('div',undefined,'ag16-actions');
        info.append(actions);
        const action = (name,label)=>button(actions,label,async()=>{
          if(await change(route,{action:name,revision},label+'?')){
            await Promise.all([openMain(id,locale),renderList(Number(args.get('offset')))]);
          }
        });
        if(current==='pending')action('approve','Ырастоо жана жарыялоо');
        if(current==='archived')action('restore','Кароого кайтаруу');
        else action('archive','Архивдөө');
      }
      const timeline=el('details');
      timeline.append(el('summary','Версиялардын тарыхы'));
      for(const entry of [...(source?[{status:'active',question:source}]:[]),...history]){
        const version=el('details');
        version.append(el('summary',entry.date?date(entry.date)+' · '+reviewLabels[entry.status]:'Түп нуска'),
          el('p',entry.question.question),el('p',entry.question.options.map((label,i)=>(
            (i+1)+'. '+label+(i===entry.question.answer?' ✓':''))).join('\n'),'admin16-copy'),
          el('p',entry.question.explanation));
        timeline.append(version);
      }
      info.append(timeline);
      info.scrollIntoView({block:'start'});
    }
    async function open(id) {
      const route = '/question-review/' + encodeURIComponent(id);
      const { question, status: current, revision, version, history, source } = await api(route);
      if (section !== 'questions') return;
      editor.replaceChildren();
      const info = card(editor, `#${id} · ${reviewLabels[current]}`);
      const edit = form(info);
      const topic = field(edit, 'Тема', 'input', question.topic);
      const tier = dropdown(edit, 'Татаалдык', difficultyLabels, question.difficulty);
      const answer = field(edit, 'Туура жооп · варианттын номери', 'input', question.answer + 1);
      answer.type = 'number'; answer.min = 1; answer.max = question.section === 'B' ? 5 : 4;
      const fields = {};
      for (const [key, label] of [['ky', 'Кыргызча'], ['ru', 'Орусча']]) {
        const lang = question.languages[key];
        if (lang.passage) edit.append(el('p', lang.passage, 'admin16-copy'));
        const type = question.section === 'A' ? 'columns' : 'options';
        fields[key] = { prompt: field(edit, `${label} · Шарт`, 'textarea', lang.prompt),
          explanation: field(edit, `${label} · Чыгарылыш`, 'textarea', lang.explanation),
          [type]: field(edit, `${label} · ${type === 'columns' ? 'Колонкалар' : 'Варианттар'} · ар бири өзүнчө сапта`, 'textarea', lang[type].join('\n')) };
      }
      async function save(status, message, fields) {
        if (await change(route, { status, version, revision, fields }, message)) await Promise.all([open(id), renderList(Number(args.get('offset')))]);
      }
      submit(edit, 'Түзөтүүнү сактоо', () => save('pending', 'Оңдолгон суроону кайра кароого жөнөтүү?', {
        topic: topic.value.trim(), difficulty: tier.value, answer: Number(answer.value) - 1,
        languages: Object.fromEntries(Object.entries(fields).map(([key, controls]) => [key,
          Object.fromEntries(Object.entries(controls).map(([name, control]) => [name,
            name === 'options' || name === 'columns' ? control.value.split('\n').map(line => line.trim()) : control.value.trim()]))]))
      }));
      const actions = el('div', undefined, 'ag16-actions');
      info.append(actions);
      if (current === 'pending') button(actions, 'Кароо жыйынтыгын ырастоо', () => save('approved', 'Суроонун тууралыгын ырастайсызбы?'));
      if (current !== 'archived') button(actions, 'Архивге өткөрүү', () => save('archived', 'Суроону архивге өткөрөсүзбү?'));
      else button(actions, 'Кароого кайтаруу', () => save('pending', 'Суроону кайра кароого кайтарасызбы?'));
      const timeline = el('details');
      timeline.append(el('summary', 'Версиялардын тарыхы'));
      function snapshot(label, item) {
        const row = el('details');
        row.append(el('summary', label));
        for (const lang of Object.values(item.languages)) row.append(el('p', [lang.prompt, ...(lang.columns || lang.options), lang.explanation].join('\n'), 'admin16-copy'));
        row.append(el('p', `Туура жооп · ${item.answer + 1}`));
        timeline.append(row);
      }
      snapshot('Түп нуска', source);
      for (const entry of history) {
        const label = `${date(entry.date)} · ${reviewLabels[entry.status]}`;
        if (entry.question) snapshot(label, entry.question);
        else timeline.append(el('p', label));
      }
      info.append(timeline);
      editor.scrollIntoView({ block: 'start' });
    }
    const doSearch = () => {
      editor.replaceChildren();
      const bank = mode.value === 'review';
      args.set(bank ? 'section' : 'source', scope.value);
      args.set(bank ? 'difficulty' : 'level', difficulty.value);
      args.set('status', reviewStatus.value);
      args.set('issue', mode.value==='main' ? issue.value : '');
      args.set('language', language.value);
      args.set('q', search.value.trim());
      return renderList();
    };
    mode.onchange = () => run(() => { setScope(); return doSearch(); });
    submit(filters, 'Издөө', doSearch);
    setScope();
    await doSearch();
  }

  async function signatures() {
    const me = await window.AGARTUU16.account;
    if (section !== 'signatures') return;
    await window.AGARTUU_SIGNATURE17.mount(card(panel), me);
  }
  const render = { overview, users, applications, content, smart, questions, signatures, feedback, audit };
  function select() {
    const [hash, id] = location.hash.slice(1).split('/');
    section = Object.hasOwn(render, hash) ? hash : 'overview';
    panel.replaceChildren();
    return section === 'users' ? users(id) : render[section]();
  }
  run(async () => {
    const me = await window.AGARTUU16.account;
    if (!me.superAdmin) throw Error('Бул панелге Super Admin гана кире алат.');
    window.addEventListener('hashchange', () => run(select));
    await select();
    let lastPending;
    setInterval(async () => {
      try {
        const { count } = await api('/notifications');
        if (lastPending !== undefined && count > lastPending) status.textContent = 'Жаңы роль өтүнмөсү бар.';
        lastPending = count;
        showPending(count);
      } catch { /* The next protected action reports session errors. */ }
    }, 20000);
  });
})();
