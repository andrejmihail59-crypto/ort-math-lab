(() => {
  'use strict';

  const { t, date:localDate, error:localError } = window.AGARTUU_I18N;
  const date = value => localDate(value,{time:true});
  const panel = document.getElementById('adminPanel');
  const status = document.getElementById('adminMessage');
  let section = 'overview';
  const el = (tag, value, klass) => {
    const element = document.createElement(tag);
    if (value !== undefined) element.textContent = value;
    if (klass) element.className = klass;
    return element;
  };
  const roles = () => ({ admin: 'Super Admin', teacher: t("Мугалим", "Учитель"), student: t("Окуучу", "Ученик") });
  const kinds = () => ({ subject: t("Предмет", "Предмет"), topic: t("Тема жана теория", "Тема и теория"), question: t("Суроо", "Вопрос"), video: t("Видеосабак", "Видеоурок"), announcement: t("Жарыя", "Объявление") });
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
    if (!response.ok) {
      const planErrors = {
        PLAN_CONFLICT:t('Маалымат өзгөрдү. Баракты жаңылаңыз.', 'Данные изменились. Обновите страницу.'),
        PLAN_INVALID:t('Тарифтин маалыматын текшериңиз.', 'Проверьте данные тарифа.')
      };
      throw Object.assign(Error(planErrors[data.code] || localError(data.error)), { code:data.code, channel:data.channel, index:data.index });
    }
    return data;
  }
  async function change(path, body, title) {
    if (!confirm(title)) return false;
    await api(path, { ...body, confirmation: 'ЫРАСТАЙМ' });
    return true;
  }
  function paging(parent, data, render) {
    const row = el('div', undefined, 'ag16-actions');
    if (data.offset) button(row, t("Мурунку", "Назад"), () => render(Math.max(0, data.offset - 25)));
    if (data.offset + data.items.length < data.total) button(row, t("Кийинки", "Далее"), () => render(data.offset + 25));
    if (data.total) row.append(el('span', `${data.offset + 1}–${data.offset + data.items.length} / ${data.total}`));
    parent.append(row);
  }
  function empty(parent, items) {
    if (!items.length) parent.append(el('p', t("Маалымат жок.", "Нет данных."), 'ag16-muted'));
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
    statsGrid(panel, stats, { accounts: t("Катталган аккаунттар", "Зарегистрированные аккаунты"), students: t("Окуучулар", "Ученики"), teachers: t("Мугалимдер", "Учителя"), superAdmins: 'Super Admin',
      active: t("Активдүү · 24 саат", "Активные · 24 часа"), groups: t("Группалар", "Группы"), tests: t("Тапшырылган тесттер", "Завершённые тесты"), live: t("Аяктаган QR LIVE", "Завершённые QR LIVE"),
      pending: t("Кароодогу өтүнмөлөр", "Заявки на рассмотрении") });
    const dashboard = el('div', undefined, 'admin17-overview');
    panel.append(dashboard);
    const chart = card(dashboard, t("Платформанын статистикасы", "Статистика платформы"));
    const filters = form(chart);
    const metric = dropdown(filters, t("Көрсөткүч", "Показатель"), [['registrations', t("Катталуулар", "Регистрации")], ['active', t("Акыркы активдүүлүк", "Последняя активность")], ['tests', t("Тесттер", "Тесты")], ['live', t("QR таймаштары", "QR-турниры")]]);
    const period = dropdown(filters, t("Мезгил", "Период"), [['7', t("7 күн", "7 дней")], ['14', t("14 күн", "14 дней")], ['30', t("30 күн", "30 дней")]], '14');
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
        ? t("Ар бир аккаунт акыркы активдүү болгон күн боюнча бир жолу саналат.", "Каждый аккаунт считается один раз за день последней активности.") : t("Даталар UTC боюнча көрсөтүлөт.", "Даты указаны по UTC.");
    }
    filters.onchange = draw;
    wrap.append(bars);
    chart.append(wrap, selected);
    draw();
    const service = card(dashboard, t("Системанын абалы", "Состояние системы"));
    service.id = 'system-status';
    const system = el('dl', undefined, 'admin17-service');
    for (const [label, value] of [
      [t("Сервер", "Сервер"), health.server === 'ok' ? (health.render ? t("Render жооп берди", "Render отвечает") : t("Жергиликтүү сервер жооп берди", "Локальный сервер отвечает")) : t("Жеткиликсиз", "Недоступно")],
      [t("Маалымат базасы", "База данных"), health.storage === 'postgres' ? 'PostgreSQL' : health.storage === 'local' ? t("Жергиликтүү сактагыч", "Локальное хранилище") : t("Убактылуу сактагыч", "Временное хранилище")],
      [t("Жазууга даяр", "Готово к записи"), health.writeReady ? t("Ооба", "Да") : t("Жок", "Нет")],
      [t("Firebase · акыркы токен текшерүүсү", "Firebase · последняя проверка токена"), health.lastFirebaseVerification ? date(health.lastFirebaseVerification) : t("Бул серверде азырынча каттала элек", "На этом сервере пока не зафиксирована")]
    ]) system.append(el('dt', label), el('dd', value));
    service.append(system);
    const checkResult = el('p');
    checkResult.setAttribute('role','status');
    service.append(checkResult);
    button(service, t("Firebase ачкычтарын текшерүү", "Проверить ключи Firebase"), async()=>{
      const result=await api('/service-health');
      checkResult.textContent=(result.firebaseSigningKeys ? t("Firebase кол коюу ачкычтары жеткиликтүү.", "Ключи подписи Firebase доступны.") :
        t("Firebase кол коюу ачкычтары азыр жеткиликсиз.", "Ключи подписи Firebase сейчас недоступны."))+' · '+date(result.checkedAt);
    });
    const quick = card(panel, t("Тез башкаруу", "Быстрый доступ"));
    const links = el('div', undefined, 'admin17-quick');
    for (const [label, href] of [ [t("Колдонуучулар", "Пользователи"), '#users'], [t("Роль өтүнмөлөрү", "Заявки на роли"), '#applications'], [t("Суроолор банкы", "Банк вопросов"), '#questions'],
      [t("Сертификаттар", "Сертификаты"), '#signatures'], ['QR LIVE', 'multiplayer.html'], ['Classroom', 'classroom13.html'], [t("Модулдар", "Модули"), '#smart'],
      [t("Коопсуздук", "Безопасность"), 'account.html#settings'], ['Audit Log', '#audit'] ]) {
      const link = el('a', label, 'ag16-btn ag16-plain');
      link.href = href;
      links.append(link);
    }
    quick.append(links);
  }

  async function users(directId) {
    panel.replaceChildren();
    if (directId) return detail(directId);
    panel.append(el('h1', t("Колдонуучулар", "Пользователи")));
    const totals = el('div');
    panel.append(totals);
    const search = form(card(panel, t("Издөө жана чыпкалар", "Поиск и фильтры")));
    const q = field(search, t("Аты же email", "Имя или email"));
    q.type = 'search';
    const role = dropdown(search, t("Роль", "Роль"), [['', t("Бардыгы", "Все")], ...Object.entries(roles())]);
    const state = dropdown(search, t("Абалы", "Статус"), [['', t("Бардыгы", "Все")], ['enabled', t("Ачык", "Активен")], ['blocked', t("Бөгөттөлгөн", "Заблокирован")]]);
    const registered = field(search, t("Катталуу · күндөн тартып", "Дата регистрации с"));
    const active = field(search, t("Активдүүлүк · күндөн тартып", "Активность с"));
    registered.type = active.type = 'date';
    const rows = card(panel, t("Колдонуучулар", "Пользователи"));
    let filters = {};
    async function list(offset = 0) {
      const data = await api('/users?' + new URLSearchParams({ ...filters, offset }));
      if (section !== 'users' || location.hash.includes('/')) return;
      totals.replaceChildren();
      statsGrid(totals, data.stats, { all: t("Баары", "Всего"), student: t("Окуучулар", "Ученики"), teacher: t("Мугалимдер", "Учителя"), admin: 'Super Admin', blocked: t("Бөгөттөлгөн", "Заблокирован") });
      rows.replaceChildren(el('h2', t("Колдонуучулар", "Пользователи")));
      empty(rows, data.items);
      const table = el('table', undefined, 'admin17-users');
      const head = table.createTHead().insertRow();
      const labels = [t("Аккаунт", "Аккаунт"), t("Роль жана абал", "Роль и статус"), t("Катталуу", "Регистрация"), t("Акыркы активдүүлүк", "Последняя активность"), t("Аракет", "Действие")];
      labels.forEach(label => head.append(el('th', label)));
      const body = table.createTBody();
      for (const user of data.items) {
        const row = body.insertRow();
        const identity = row.insertCell();
        identity.append(el('strong', user.name || user.email), user.name ? el('small', user.email) : document.createTextNode(''));
        row.insertCell().append(el('strong', roles()[user.role]), el('small', user.blockedUntil ? t("Бөгөттөлгөн", "Заблокирован") : t("Ачык", "Активен")));
        row.insertCell().textContent = date(user.registeredAt);
        row.insertCell().textContent = date(user.lastActiveAt);
        const link = el('a', t("Аккаунтту ачуу", "Открыть аккаунт"), 'ag16-btn ag16-plain');
        link.href = '#users/' + encodeURIComponent(user.id);
        row.insertCell().append(link);
        Array.from(row.cells).forEach((cell, index) => { cell.dataset.label = labels[index]; });
      }
      if (data.items.length) rows.append(table);
      paging(rows, data, list);
    }
    submit(search, t("Издөө", "Поиск"), () => {
      filters = { q: q.value, role: role.value, state: state.value, registered: registered.value, active: active.value };
      return list();
    });
    return list();
  }

    async function detail(id, offset = 0) {
      const data = await api('/users/' + encodeURIComponent(id) + '?offset=' + offset);
      if (section !== 'users' || location.hash.split('/')[1] !== id) return;
      const { user, groups, application } = data;
      const back = el('a', t("Колдонуучуларга кайтуу", "К пользователям"), 'ag16-btn ag16-plain');
      back.href = '#users';
      panel.replaceChildren(back);
      const info = card(panel, user.name || user.email);
      if (user.photo) {
        const avatar = el('img', undefined, 'admin17-avatar');
        avatar.alt = '';
        avatar.src = user.photo;
        info.prepend(avatar);
      } else info.prepend(el('span', (user.name || user.email).trim().slice(0, 2).toUpperCase(), 'admin17-avatar'));
      info.append(el('p', `${user.email} · ${roles()[user.role]} · ${t("Катталган күнү","Дата регистрации")} ${date(user.registeredAt)} · ${t("Акыркы активдүүлүк","Последняя активность")} ${date(user.lastActiveAt)}`));
      if (user.blockedUntil) info.append(el('p', t("Бөгөттөлгөн мөөнөт · ", "Заблокирован до · ") + date(user.blockedUntil)));
      async function update(action, label, params = {}) {
        if (await change('/users/' + id, { action, ...params }, label + '?')) {
          await detail(id);
          status.textContent = t("Өзгөртүү сакталды.", "Изменение сохранено.");
        }
      }
      if (user.role !== 'admin') {
        const actions = el('div', undefined, 'ag16-actions');
        info.append(actions);
        const teacher = user.role === 'teacher';
        button(actions, teacher ? t("Мугалим укугун алып салуу", "Отозвать права учителя") : t("Мугалим укугун берүү", "Выдать права учителя"),
          () => update(teacher ? 'revoke' : 'grant', teacher ? t("Мугалим укугун алып саласызбы", "Отозвать права учителя") : t("Мугалим укугун бересизби", "Выдать права учителя")));
        if (user.blockedUntil) button(actions, t("Блоктон чыгаруу", "Разблокировать"), () => update('unblock', t("Аккаунтту блоктон чыгаруу", "Разблокировать аккаунт")));
        else {
          const hours = field(actions, t("Бөгөттөө мөөнөтү · саат", "Срок блокировки в часах"), 'input', '24');
          hours.type = 'number'; hours.min = 1; hours.max = 720;
          button(actions, t("Убактылуу бөгөттөө", "Временно заблокировать"), () => update('block', t("Аккаунтту бөгөттөө", "Заблокировать аккаунт"), { hours: Number(hours.value) }));
        }
      }
      if (data.subscription?.name) subscriptionGrant(data.subscription, user, () => detail(id));
      const requests = card(panel, t("Роль өтүнмөлөрү", "Заявки на роли"));
      empty(requests, data.applications);
      const applicationStates = { pending: t("Кароодо", "На рассмотрении"), approved: t("Кабыл алынды", "Одобрена"), rejected: t("Четке кагылды", "Отклонена") };
      for (const entry of data.applications) requests.append(el('p', `${roles()[entry.requestedRole]} · ${applicationStates[entry.status] || entry.status} · ${date(entry.submittedAt)}`));
      if (application) {
        const suffix = application.requestedRole === 'student' ? '-student' : '';
        const controls = el('div', undefined, 'ag16-actions');
        requests.append(el('p', [application.subject, application.institution, application.note].filter(Boolean).join(' · ')), controls);
        button(controls, t("Кабыл алуу", "Одобрить"), () => update('approve' + suffix, t("Өтүнмөнү кабыл алуу", "Одобрить заявку")));
        button(controls, t("Четке кагуу", "Отклонить"), () => update('reject' + suffix, t("Өтүнмөнү четке кагуу", "Отклонить заявку")));
      }
      const grades = card(panel, `Тест жыйынтыктары · ${data.scores.total}`);
      empty(grades, data.scores.items);
      for (const item of data.scores.items)
        grades.append(el('p', `${item.type} · ${date(item.date)} · ${item.score ?? '—'}/${item.maximum ?? '—'}`));
      paging(grades, data.scores, next => detail(id, next));
      const membership = card(panel, t("Группалар", "Группы"));
      empty(membership, groups);
      for (const group of groups) {
        const controls = el('div', undefined, 'ag16-actions');
        controls.append(el('span', `${group.name} · ${group.members} мүчө`));
        membership.append(controls);
        const name = field(controls, t("Группанын аты", "Название группы"), 'input', group.name);
        button(controls, t("Аталышын сактоо", "Сохранить название"), async () => {
          if (await change('/groups', { action: 'rename', owner: group.owner, group: group.id, name: name.value }, t("Группанын атын өзгөртүү?", "Переименовать группу?")))
            await detail(id);
        });
        if (!group.owned) button(controls, t("Мүчөлүктү алып салуу", "Удалить участника"), async () => {
          if (await change('/groups', { action: 'remove-member', owner: group.owner, group: group.id, member: id }, t("Группадан бул мүчөнү чыгаруу?", "Удалить этого участника из группы?")))
            await detail(id);
        });
      }
      const actions = card(panel, t("Административдик аракеттер", "Действия администратора"));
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
      node.append(el('p', [row.email, student ? t("Окуучу ролуна өтүү", "Перейти на роль ученика") : t("Мугалим ролуна өтүү", "Перейти на роль учителя"), row.application.subject,
        row.application.institution, date(row.application.submittedAt)].filter(Boolean).join(' · ')),
        el('p', row.application.note, 'admin16-copy'));
      const decisions = student ? [['approve-student', t("Кабыл алуу", "Одобрить")], ['reject-student', t("Четке кагуу", "Отклонить")]]
        : [['approve', t("Кабыл алуу", "Одобрить")], ['reject', t("Четке кагуу", "Отклонить")]];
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
    const editor = card(panel, t("Контент редактору", "Редактор материалов"));
    const list = card(panel, t("Материалдар", "Материалы"));
    function edit(item) {
      editor.replaceChildren(el('h2', item ? t("Материалды оңдоо", "Редактировать материал") : t("Жаңы материал", "Новый материал")));
      const fields = form(editor);
      const kind = dropdown(fields, t("Түрү", "Тип"), Object.entries(kinds()), item?.kind);
      kind.disabled = Boolean(item);
      const title = field(fields, t("Аталышы же суроо", "Название или вопрос"), 'input', item?.title);
      title.required = true;
      const body = field(fields, t("Теория, түшүндүрмө же жарыянын тексти", "Теория, объяснение или текст объявления"), 'textarea', item?.description);
      body.required = true;
      const parent = dropdown(fields, t("Тиешелүү предмет же тема", "Связанный предмет или тема"), [], '');
      const video = field(fields, t("YouTube же Vimeo шилтемеси", "Ссылка YouTube или Vimeo"), 'input', item?.url);
      video.type = 'url';
      const evidence=el('fieldset');
      evidence.append(el('legend',t('Тесттен кийинки видео сунушу','Видеорекомендация после теста')));
      fields.append(evidence);
      const topic=field(evidence,t('Теманын ID’си (ОРТ же subject:предмет:сабак)','ID темы (ОРТ или subject:предмет:урок)'),'input',item?.videoEvidence?.topic);
      const videoLanguage=dropdown(evidence,t('Видеонун тили','Язык видео'),[['ky','Кыргызча'],['ru','Русский']],item?.videoEvidence?.language);
      const author=field(evidence,t('Автор','Автор'),'input',item?.videoEvidence?.author);
      const source=field(evidence,t('Булак','Источник'),'input',item?.videoEvidence?.source);
      const verified=field(evidence,t('Шилтеме иштейт жана аны бөлүшүүгө уруксат бар','Ссылка работает и её публикация разрешена'));
      verified.type='checkbox'; verified.checked=item?.videoEvidence?.verified===true;
      video.oninput=()=>{if(video.value!==item?.url)verified.checked=false;};
      const published = field(fields, t("Жарыялоо", "Опубликовать"));
      published.type = 'checkbox'; published.checked = item?.published || false;
      const options = el('section');
      fields.append(options);
      const values = Array.from({ length: 4 }, (_, i) => field(options, `Жооп ${i + 1}`, 'input', item?.options?.[i]));
      const answer = dropdown(options, t("Туура жооп", "Правильный ответ"), values.map((_, i) => [String(i), String(i + 1)]), String(item?.answer || 0));
      function update() {
        const type = kind.value;
        options.hidden = type !== 'question';
        video.parentElement.hidden = type !== 'video';
        video.required = type === 'video';
        video.disabled = type !== 'video';
        evidence.hidden=type!=='video'; evidence.disabled=type!=='video';
        parent.parentElement.hidden = !['topic', 'question'].includes(type);
        parent.replaceChildren(new Option(t("Тандаңыз", "Выберите"), ''), ...items
          .filter(row => row.kind === (type === 'topic' ? 'subject' : 'topic'))
          .map(row => new Option(row.title, row.id)));
        parent.value = item?.parent || '';
      }
      kind.onchange = update;
      update();
      submit(fields, t("Сактоо", "Сохранить"), async () => {
        if (await change('/content', { id: item?.id, revision: item?.revision, kind: kind.value, title: title.value,
          description: body.value, published: published.checked, parent: parent.value, url: video.value,
          ...(kind.value==='video' && {videoEvidence:{topic:topic.value,language:videoLanguage.value,author:author.value,source:source.value,verified:verified.checked}}),
          options: values.map(input => input.value), answer: Number(answer.value) }, t("Материалды сактоо?", "Сохранить материал?"))) {
          await content();
          status.textContent = t("Материал сакталды.", "Материал сохранён.");
        }
      });
    }
    button(list, t("Жаңы материал", "Новый материал"), () => edit());
    for (const item of items) {
      const node = el('div', undefined, 'ag16-actions');
      node.append(el('span', `${kinds()[item.kind]} · ${item.title} · ${item.published ? t("Жарыяланган", "Опубликован") : t("Черновик", "Черновик")}`));
      button(node, t("Оңдоо", "Редактировать"), () => edit(item));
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
      const supportKinds={issue:t('Көйгөй','Проблема'),question:t('Тесттеги ката','Ошибка в тесте'),suggestion:t('Сунуш','Предложение'),support:t('Техникалык колдоо','Техническая поддержка')};
      const node = card(panel, [supportKinds[row.kind], row.source].filter(Boolean).join(' · ') || t("Кайрылуу", "Обращение"));
      node.append(el('p', date(row.date)), el('p', row.message, 'admin16-copy'));
      if (row.reviewed) node.append(el('p', t("Каралды.", "Просмотрено.")));
      else button(node, t("Каралды деп белгилөө", "Отметить как просмотренное"), async () => {
        if (await change('/feedback/' + row.id, {}, t("Билдирүүнү каралды деп белгилөө?", "Отметить обращение как просмотренное?"))) await feedback(offset);
      });
    }
    paging(panel, data, feedback);
  }

  async function audit(offset = 0) {
    const data = await api('/audit?offset=' + offset);
    if (section !== 'audit') return;
    panel.replaceChildren();
    const list = card(panel, t("Аракеттердин журналы", "Журнал действий"));
    empty(list, data.items);
    for (const row of data.items)
      list.append(el('p', [date(row.date), row.action, row.actor, row.target,
        row.before && roles()[row.before] + ' → ' + roles()[row.after], row.blockedUntil && date(row.blockedUntil)].filter(Boolean).join(' · ')));
    paging(panel, data, audit);
  }

  async function smart() {
    const settings = await api('/smart-flags');
    if (section !== 'smart') return;
    panel.replaceChildren();
    const modules = card(panel, t("Модулдарды башкаруу", "Управление модулями"));
    const labels = { winter: t("Кышкы режим", "Зимний режим"), certificates: t("Сертификаттар", "Сертификаты"), diagnostic: t("Диагностикалык тест", "Диагностический тест"), calculator: t("Балл калькулятору", "Калькулятор баллов"), cup: t("AGARTUU CUP (архив)", "AGARTUU CUP (архив)"), paperScan: t("Кагаз Scan (архив)", "Сканирование бланков (архив)"), legacyBuilder: t("Test Builder (архив)", "Конструктор тестов (архив)") };
    for (const [key, enabled] of Object.entries(settings.flags)) {
      const row = el('div', undefined, 'admin17-module');
      const info = el('div');
      const locked = settings.locked.includes(key);
      info.append(el('strong', labels[key] || key), el('small', locked ? t("Сервердин конфигурациясында өчүрүлгөн", "Выключен в конфигурации сервера") : enabled ? t("Иштеп жатат", "Включён") : t("Өчүрүлгөн", "Выключен")));
      row.append(info);
      const toggle = button(row, '', async () => {
        if (await change('/smart-flags', { key, enabled: !enabled }, (labels[key] || key) + t(" жөндөөсүн өзгөртүү?", " — изменить настройку?"))) {
          if (key==='winter') {
            window.dispatchEvent(new Event('ag:winter-setting'));
            try { localStorage.setItem('agartuu21_winter_refresh',String(Date.now())); } catch {}
          }
          await smart();
        }
      });
      toggle.className = 'admin17-switch';
      toggle.setAttribute('role', 'switch');
      toggle.setAttribute('aria-label', labels[key] || key);
      toggle.setAttribute('aria-checked', enabled);
      toggle.disabled = locked;
      modules.append(row);
    }
  }

  const difficultyLabels = [['easy', t("Жеңил", "Лёгкий")], ['medium', t("Орто", "Средний")], ['hard', t("Татаал", "Сложный")]];
  const reviewLabels = { pending: t("Кароодо", "На рассмотрении"), approved: t("Каралып ырасталды", "Проверен"), archived: t("Архивде", "В архиве") };
  function lessonManager(parent) {
    const details = el('details');
    const content = el('div');
    details.append(el('summary',t('ОРТ сабактарын башкаруу','Управление уроками ОРТ')),content);
    parent.append(details);
    let selected = '';
    const listKeys = ['theory','rules','formulas','mistakes','steps'];
    const fields = {
      title:t('Аталышы','Название'), objective:t('Максаты','Цель'), theory:t('Теория','Теория'),
      rules:t('Эрежелер','Правила'), formulas:t('Формулалар','Формулы'), mistakes:t('Типтүү каталар','Типичные ошибки'),
      shortcut:t('Тез ыкма','Быстрый способ'), q:t('Мисалдын шарты','Условие примера'),
      steps:t('Чыгарылыштын кадамдары','Шаги решения'), a:t('Жооп','Ответ')
    };
    async function show() {
      const data = await api('/topic-lessons');
      if (section!=='questions' || !details.open) return;
      const saved = new Map(data.lessons.map(row=>[row.id,row]));
      const topics = new Map(data.topics.filter(row=>row.status!=='merged').map(row=>[row.id,row]));
      for (const row of data.lessons) if (!topics.has(row.id)) topics.set(row.id,{...row.draft,title:row.draft.ky.title});
      content.replaceChildren();
      if (data.errors.length) {
        content.append(el('h3',t('Көп ката кеткен темалар','Темы с наибольшим числом ошибок')));
        const errors = el('ul');
        for (const [id,count] of data.errors) errors.append(el('li',`${topics.get(id)?.title || id} · ${count}`));
        content.append(errors);
      }
      const editor = form(content);
      const pick = dropdown(editor,t('Сабак','Урок'),[['',t('Жаңы сабак','Новый урок')],...Array.from(topics.values(),row=>
        [row.id, `${row.section} · ${row.title}${data.archived.includes(row.id)?' · '+reviewLabels.archived:''}`])],selected);
      pick.onchange = () => { selected=pick.value; run(show); };
      const version = saved.get(selected);
      if (topics.get(selected)?.status==='review') editor.append(el('p',t('Расмий программага шайкештиги такталууда.','Соответствие официальной программе уточняется.')));
      const seed = version?.draft || window.AGARTUU_LESSONS193[selected];
      if (version) editor.append(el('p',`${version.revision} · ${{draft:t('Долбоор','Черновик'), approved:reviewLabels.approved, published:t('Жарыяланды','Опубликовано')}[version.status]}`));
      const id = selected ? null : field(editor,t('Туруктуу ID (lesson-...)','Постоянный ID (lesson-...)'));
      const category = dropdown(editor,t('Бөлүм','Раздел'),Array.from('ABCDE',code=>[code,code]),topics.get(selected)?.section || 'B');
      category.disabled = Boolean(selected);
      const widget = dropdown(editor,t('Интерактивдүү чийме','Интерактивная схема'),[
        ['',t('Чиймесиз','Без схемы')],['line',t('Функциянын графиги','График функции')],['numberline',t('Сан огу','Числовая прямая')],
        ['fraction',t('Бөлчөктөр','Дроби')],['angle',t('Бурчтар','Углы')],['distribution',t('Диаграмма','Диаграмма')],['volume',t('Көлөм','Объём')]
      ],seed?.widget || '');
      const controls = {};
      for (const [code,name] of [['ky','Кыргызча'],['ru','Русский']]) {
        const group = el('fieldset');
        group.append(el('legend',name));
        const defaults = {...seed?.[code],...seed?.[code]?.example};
        controls[code] = Object.fromEntries(Object.entries(fields).map(([key,label])=>{
          const multiple = listKeys.includes(key);
          return [key,field(group,multiple?`${label} · ${t('ар сапка бир пункт','один пункт на строку')}`:label,
            multiple?'textarea':'input',multiple?(defaults[key] || []).join('\n'):defaults[key] || '')];
        }));
        editor.append(group);
      }
      function draft() {
        const locale = code => {
          const values = Object.fromEntries(Object.entries(controls[code]).map(([key,input])=>[key,
            listKeys.includes(key)?input.value.split('\n').map(line=>line.trim()).filter(Boolean):input.value.trim()]));
          const {q,a,steps,...rest} = values;
          return {...rest,example:{q,steps,a}};
        };
        return {id:selected || id.value.trim(),section:category.value,widget:widget.value,ky:locale('ky'),ru:locale('ru')};
      }
      const preview = el('div');
      button(editor,t('Алдын ала көрүү','Предпросмотр'),()=>{
        const lesson = draft();
        preview.replaceChildren();
        for (const code of ['ky','ru']) {
          const node = card(preview,lesson[code].title);
          const {objective,theory,rules,formulas,mistakes,shortcut,example} = lesson[code];
          for (const line of [objective,...theory,...rules,...formulas,example.q,...example.steps,example.a,shortcut,...mistakes])
            if (line) node.append(el('p',line));
        }
        window.AGARTUU_TOPIC_VISUAL193.draw(preview,lesson.widget);
      });
      async function update(action,label) {
        const lesson = draft();
        if (await change('/topic-lessons',{action,id:lesson.id,revision:version?.revision || 0,
          ...(action==='edit' && {lesson})},label)) { selected=lesson.id; await show(); }
      }
      const save=t('Долбоорду сактоо','Сохранить черновик');
      submit(editor,save,()=>update('edit',save));
      if (version?.status==='draft') {
        const approve=t('Сабакты ырастоо','Подтвердить урок');
        button(editor,approve,()=>update('approve',approve));
      }
      if (version?.status==='approved') {
        const publish=t('Сабакты жарыялоо','Опубликовать урок');
        button(editor,publish,()=>update('publish',publish));
      }
      if (selected && (data.topics.some(row=>row.id===selected) || version?.live)) {
        const archived = data.archived.includes(selected);
        const action = archived ? t('Теманы калыбына келтирүү','Восстановить тему') : t('Теманы архивдөө','Архивировать тему');
        button(editor,action,async()=>{
          if (await change('/topic-archive',{id:selected,archived:!archived},action)) await show();
        });
      }
      content.append(preview);
    }
    details.ontoggle = () => { if (details.open) run(show); };
  }
  async function questions() {
    const args = new URLSearchParams();
    const [legacy, fresh] = await Promise.all([api('/question-audit'), api('/question-review')]);
    if (section !== 'questions') return;
    panel.append(el('h1', t("Суроолордун сапатын текшерүү", "Проверка качества вопросов")));
    const counts = { ...legacy.counts, archive: legacy.counts.stored - legacy.counts.active + (fresh.counts?.archived || 0), pending: fresh.counts?.pending ?? '—' };
    statsGrid(panel, counts, { stored: t("Сакталган", "Сохранённые"), active: t("Активдүү", "Активные"), repeats: t("Кайталанган", "Повторяющиеся"), reported: t("Ката билдирилген ID", "ID с жалобой на ошибку"), archive: t("Архив", "Архив"), pending: t("Кароодогу жаңы суроолор", "Новые вопросы на рассмотрении") });
    const assessment = el('details');
    assessment.append(el('summary',t('Купуя сынак банкы','Закрытый экзаменационный банк')));
    const upload = field(assessment,t('Купуя JSON файлы','Закрытый JSON-файл'),'input');
    upload.type = 'file';
    upload.accept = 'application/json,.json';
    const publishActions = el('div',undefined,'ag16-actions');
    const bankStatus = el('p');
    assessment.append(bankStatus,publishActions);
    panel.append(assessment);
    async function showAssessment() {
      const { draft,live } = await api('/assessment-bank');
      bankStatus.textContent = (live ? t('Жарыяланган варианттар: ','Опубликовано вариантов: ')+live.variants :
        t('Жарыяланган банк жок.','Опубликованного банка пока нет.')) +
        (draft ? ' · '+t('Бекитилген суроолор: ','Одобрено заданий: ')+draft.approved+'/'+draft.questions : '');
      publishActions.replaceChildren();
      button(publishActions,t('Кароого жүктөө','Загрузить на проверку'),()=>{
        const file = upload.files[0];
        if (!file || file.size > 2_900_000) throw Error(t('3 МБга чейинки JSON файлын тандаңыз.','Выберите JSON-файл до 3 МБ.'));
        return file.text().then(async raw=>{
          let bank;
          try { bank = JSON.parse(raw); }
          catch { throw Error(t('JSON форматы туура эмес.','Некорректный JSON.')); }
          if (await change('/assessment-bank/import',{bank},t('Файлды купуя кароого жүктөө?','Загрузить файл на закрытую проверку?'))) {
            upload.value = '';
            await Promise.all([showAssessment(),renderList()]);
          }
        });
      });
      if (draft && draft.approved === draft.questions) button(publishActions,t('Варианттарды жарыялоо','Опубликовать варианты'),async()=>{
        if (await change('/assessment-bank/publish',{revision:draft.revision},
          t('Бекитилген варианттарды сынакка ачуу?','Открыть одобренные варианты для экзамена?'))) await showAssessment();
      });
    }
    assessment.ontoggle = ()=>{ if (assessment.open) run(showAssessment); };
    const coveragePanel = el('details');
    coveragePanel.append(el('summary',t('Темалардын жетиштүүлүгү','Покрытие тем')));
    const coverageControls = form(coveragePanel);
    const coverageLanguage = dropdown(coverageControls,t('Тил','Язык'),[['ky','Кыргызча'],['ru','Русский']], 'ky');
    const coverageSection = dropdown(coverageControls,t('Бөлүм','Раздел'),
      [['',t('Баары','Все')],...['A','B','C','D','E'].map(code=>[code,code])]);
    const coverageOnlyGaps = dropdown(coverageControls,t('Көрсөтүү','Показать'),
      [['gaps',t('Суроосу жок же бирөө гана бар','Нет заданий или только одно')],['all',t('Бардык темалар','Все темы')]]);
    coverageLanguage.id = 'coverageLanguage';
    coverageSection.id = 'coverageSection';
    coverageOnlyGaps.id = 'coverageItems';
    coverageLanguage.setAttribute('aria-label',t('Тил','Язык'));
    coverageSection.setAttribute('aria-label',t('Бөлүм','Раздел'));
    coverageOnlyGaps.setAttribute('aria-label',t('Көрсөтүү','Показать'));
    const coverageResults = el('div');
    coveragePanel.append(coverageResults);
    panel.append(coveragePanel);
    async function showCoverage() {
      const data = await api('/question-topic-coverage?language=' + coverageLanguage.value);
      if (section!=='questions') return;
      coverageResults.replaceChildren(el('p',t('Уникалдуу тапшырмалар','Уникальные задания')+' · '+
        Object.entries(data.totals).map(([code,n])=>code+' '+n).join(' · ')));
      const labels = [t('Тема','Тема'),t('Жалпы','Всего'),t('Жеңил','Лёгкие'),t('Орто','Средние'),
        t('Татаал','Сложные'),t('Өтө татаал','Повышенные'),t('Белгисиз','Без уровня')];
      const table = el('table',undefined,'admin17-users');
      const head = table.createTHead().insertRow();
      labels.forEach(label=>head.append(el('th',label)));
      const body = table.createTBody();
      for (const item of data.topics.filter(row=>(!coverageSection.value || row.section===coverageSection.value) &&
        (coverageOnlyGaps.value==='all' || row.unique<2))) {
        const values = [item.section+' · '+item.title,item.unique,...Object.values(item.levels)];
        const row = body.insertRow();
        for (const [index,value] of values.entries()) {
          const cell=row.insertCell();
          cell.textContent=String(value);
          cell.dataset.label=labels[index];
        }
      }
      const heading = t('Ачык ЦООМО үлгүлөрүндөгү А жана Б бөлүмдөрү','Разделы А и Б в открытых образцах ЦООМО');
      const domainNames = { arithmetic:t('Арифметика','Арифметика'),algebra:t('Алгебра','Алгебра'),
        geometry:t('Геометрия','Геометрия'),trigonometry:t('Тригонометрия','Тригонометрия'),
        reasoning:t('Логика жана маалымат','Логика и данные') };
      coverageResults.append(el('h3',heading));
      for (const [code,weights] of Object.entries(data.evidence))
        coverageResults.append(el('p',code+' · '+Object.entries(weights).map(([domain,n])=>domainNames[domain]+' '+n).join(' · ')));
      coverageResults.append(table);
    }
    coveragePanel.ontoggle = () => { if (coveragePanel.open) run(showCoverage); };
    for (const input of [coverageLanguage,coverageSection,coverageOnlyGaps]) input.onchange = () => run(showCoverage);
    lessonManager(panel);
    window.AGARTUU_PDF_IMPORT194.mount(panel,{t,el,field,dropdown,form,button,api,openMain,refresh:()=>renderList()});
    const list = card(panel, t("Суроолор", "Вопросы"));
    const filters = form(list);
    const mode = dropdown(filters, t("Банк", "Банк"), [['main', t("Негизги банк", "Основной банк")], ['legacy', t("Автоматтык аудит", "Автоматический аудит")], ['review', t("Мугалимдик кароо", "Проверка учителем")]], 'main');
    const add = button(filters, t("Негизги банкка суроо кошуу", "Добавить вопрос в основной банк"), () => openMain('new', language.value||'ky'));
    const scope = dropdown(filters, t("Предмет же бөлүм", "Предмет или раздел"), [['', t("Баары", "Всего")], ...legacy.sources.map(row => [row.source, row.source])]);
    const language = dropdown(filters, t("Тил", "Язык"), [['', t("Баары", "Всего")], ['ky', t("Кыргызча", "Кыргызский")], ['ru', t("Орусча", "Русский")]]);
    const difficulty = dropdown(filters, t("Татаалдык", "Сложность"), [['', t("Баары", "Всего")], ...difficultyLabels]);
    const reviewStatus = dropdown(filters, t("Кароо абалы", "Статус проверки"), [['', t("Баары", "Всего")], ...Object.entries(reviewLabels)]);
    const issue = dropdown(filters, t("Сапат белгиси", "Отметка качества"), [['', t("Баары", "Всего")], ...Object.entries(legacy.issueLabels)]);
    const search = field(filters, t("ID, суроо же тема", "ID, вопрос или тема"));
    const results = el('div');
    const editor = el('div');
    list.append(results);
    panel.append(editor);
    const setScope = () => {
      scope.replaceChildren();
      const sources = mode.value === 'legacy' ? legacy.sources.map(row => row.source) : ['A', 'B', 'C', 'D', 'E'];
      for (const name of ['', ...sources]) scope.append(new Option(name || t("Баары", "Всего"), name));
      reviewStatus.replaceChildren(new Option(t("Баары", "Всего"),''), ...Object.entries(mode.value==='main'
        ? {active:t("Түп нускасы активдүү", "Активен оригинал"),draft:t('Долбоор','Черновик'),published:t("Жарыяланды","Опубликовано"),...reviewLabels} : reviewLabels).map(([value,title])=>new Option(title,value)));
      reviewStatus.disabled = mode.value === 'legacy';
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
        results.append(el('p', data.state === 'invalid' ? t("Жеке банк текшерүүдөн өтпөдү.", "Закрытый банк не прошёл проверку.") : t("Мугалимдик кароо банкы серверде туташтырыла элек.", "Банк для проверки учителями ещё не подключён.")));
        return;
      }
      empty(results, data.items);
      for (const row of data.items) {
        const item = el('article', undefined, 'admin17-review-row');
        item.append(el('strong', `#${row.id} · ${row.topic || row.section || ''}`), el('p', isReview || isMain ? row.prompt : row.question));
        if (isMain) {
          item.append(el('small', [row.section,reviewLabels[row.status]||(row.status==='published'?t("Жарыяланды","Опубликовано"):row.status==='draft'?t('Долбоор','Черновик'):t("Активдүү", "Активные")),...row.codes.map(code=>data.issues[code])].join(' · ')));
          button(item, t("Суроону ачуу", "Открыть вопрос"), () => openMain(row.id, args.get('language')||'ky'));
        } else if (isReview) {
          item.append(el('small', `${row.section} · ${reviewLabels[row.status]} · ${row.difficulty}`));
          button(item, t("Суроону ачуу", "Открыть вопрос"), () => open(row.id));
        } else {
          item.append(el('small', row.codes.map(code => data.issueLabels[code]).join(' · ')));
          if (row.duplicateOf) item.append(el('small', t("Окшош тапшырма #", "Похожее задание №") + row.duplicateOf));
        }
        results.append(item);
      }
      paging(results, data, renderList);
    }
    async function openMain(id, locale) {
      const route = '/main-questions/' + locale + '/' + encodeURIComponent(id);
      const creating = id==='new';
      const { question, status:current, revision, source, history, locked } = creating
        ? {question:{sec:'B',options:[]},status:'pending',revision:0,history:[]} : await api(route);
      if (section!=='questions') return;
      editor.replaceChildren();
      const info = card(editor, creating ? t("Жаңы суроо", "Новый вопрос") : '#' + id + ' · ' + (reviewLabels[current] || (current==='draft'?t('Долбоор','Черновик'):t("Активдүү", "Активные"))));
      if (question.provenance194) {
        const { title, author, license, page }=question.provenance194;
        info.append(el('p',[title,author,license,t('Бет','Страница')+' '+page].join(' · '),'ag16-muted'));
        if (question.figure) {
          const picture=el('div',undefined,'ag194-diagram');
          picture.innerHTML=question.figure;
          info.append(picture);
        }
      }
      const edit = form(info);
      const sec = dropdown(edit, t("Бөлүм", "Раздел"), [...'ABCDE'].map(code=>[code,code]), question.sec);
      sec.disabled = !creating;
      const topic = field(edit, t("Теманын ID", "ID темы"), 'input', question.topicId || '');
      const tier = dropdown(edit, t("Татаалдык", "Сложность"), difficultyLabels,
        ({'Жеңил':'easy','Орто':'medium','Орточо':'medium','Кыйын':'hard','Өтө кыйын':'hard'})[question.level] || 'medium');
      const prompt = field(edit, t("Суроонун шарты", "Условие задачи"), 'textarea', question.question || '');
      const columns = field(edit, t("А жана Б колонкалары · эки сап", "Колонки А и Б, две строки"), 'textarea', (question.columns || []).join('\n'));
      const passage = field(edit, t("Окула турган текст", "Текст для чтения"), 'textarea', question.passage || '');
      const options = field(edit, t("Жооп варианттары · ар бири өзүнчө сапта", "Варианты ответов, по одному в строке"), 'textarea', question.options.join('\n'));
      const answer = field(edit, t("Туура жооптун номери", "Номер правильного ответа"), 'input', question.answer===undefined?'':String(question.answer+1));
      answer.type='number'; answer.min=1; answer.max=5;
      const explanation = field(edit, t("Чыгарылышы", "Решение"), 'textarea', question.explanation || '');
      const seconds = field(edit,t('Болжолдуу убакыт, секунда','Ориентировочное время, секунды'),'input',question.seconds || (question.sec==='B'?120:60));
      seconds.type='number'; seconds.min=15; seconds.max=600;
      if (question.sec==='D' && String(question.id || '').startsWith('ort19')) {
        info.append(el('p',t('Окуп түшүнүү топтому бардык суроолору бир текст менен жарыяланганда ачылат.',
          'Материал по чтению откроется, когда опубликованы все вопросы к одному и тому же тексту.')));
      }
      if (question.source || question.origin) info.append(el('p', [question.source || question.origin, question.license || 'AGARTUU'].join(' · ')));
      const split = control => control.value.split('\n').map(line=>line.trim()).filter(Boolean);
      const solutionEditor=el('details');
      solutionEditor.append(el('summary',t('Кадамдык түшүндүрмө','Подробное решение')));
      solutionEditor.append(el('p',t('Жаңы суроону текшерүү үчүн бөлүмгө тиешелүү талааларды толтуруңуз. Варианттарды жана тексттеги үзүндүлөрдү өзүнчө саптарга жазыңыз.',
        'Для проверки нового задания заполните поля раздела. Разборы вариантов и цитаты указывайте с новой строки.')));
      edit.append(solutionEditor);
      const definitions=[
        ['reason','ABCDE',t('Негиздеме','Обоснование')],['pitfall','ABCDE',t('Мүмкүн болгон ката','Возможная ошибка')],
        ['given','AB',t('Берилгендер','Дано')],['rule','ABE',t('Эреже же формула','Правило или формула')],
        ['steps','AB',t('Кадамдар','Шаги'),true],['check','AB',t('Текшерүү','Проверка')],
        ['shortcut','AB',t('Тез ыкма','Быстрый способ')],['filled','C',t('Толук сүйлөм','Полное предложение')],
        ['options','CDE',t('Ар варианттын түшүндүрмөсү','Разбор каждого варианта'),true],
        ['evidence','D',t('Тексттен алынган так үзүндү','Точная цитата из текста'),true],
        ['example','E',t('Кошумча мисал','Дополнительный пример')]
      ];
      const solutionFields=definitions.map(([key,sections,label,multiple])=>{
        const saved=question.solution?.[key];
        const control=field(solutionEditor,label,'textarea',multiple ? (saved || []).join('\n') : saved || '');
        return {key,sections,multiple,control};
      });
      function solutionFieldsForSection(){
        for (const {control,sections} of solutionFields) control.closest('label').hidden=!sections.includes(sec.value);
      }
      sec.addEventListener('change',solutionFieldsForSection);
      solutionFieldsForSection();
      function readSolution(){
        const entries=solutionFields.filter(({control,sections})=>sections.includes(sec.value)&&control.value.trim())
          .map(({control,key,multiple})=>[key,multiple?split(control):control.value.trim()]);
        return entries.length ? Object.fromEntries(entries) : undefined;
      }
      const draft = () => ({ sec:sec.value, topicId:topic.value.trim(), difficulty:tier.value,
        question:prompt.value, options:split(options), columns:split(columns), passage:passage.value,
        explanation:explanation.value, solution:readSolution(), seconds:seconds.valueAsNumber, answer:answer.valueAsNumber-1 });
      const preview = el('div',undefined,'admin16-copy');
      button(edit,t("Алдын ала көрүү", "Предпросмотр"),()=>{
        const next=draft();
        const display=el('p');
        window.AGARTUU_QUESTION_FORMAT.renderText(display,window.AGARTUU_QUESTION_FORMAT.prompt(next,locale));
        preview.replaceChildren(el('h3',t('Сынактагы көрүнүш','Вид на экзамене')),display);
        if (question.figure?.startsWith('<svg')) {
          const figure = el('img');
          figure.src = 'data:image/svg+xml,' + encodeURIComponent(question.figure);
          figure.alt = t('Тапшырманын чиймеси','Чертёж задания');
          figure.width = 270;
          preview.append(figure);
        }
        if(next.columns.length)preview.append(el('p',next.columns.join(' · ')));
        if(next.passage)preview.append(el('p',next.passage));
        preview.append(el('p',next.options.map((label,i)=>(i+1)+'. '+label+(i===next.answer?' ✓':'')).join('\n')),
          el('p',next.explanation));
        if(next.solution){
          const review=el('section');
          review.append(el('h3',t('Жыйынтыктагы көрүнүш','Вид в результатах')));
          window.AGARTUU_ANSWER_REVIEW.appendSolution(review,next,locale,true);
          preview.append(review);
        }
      });
      edit.append(preview);
      if (locked) {
        for (const control of [sec, topic, tier, prompt, columns, passage, options, answer, explanation, seconds,...solutionFields.map(field=>field.control)]) control.disabled = true;
        info.append(el('p', current==='draft' ? t('Көз карандысыз текшерүүдөн өтө элек.', 'Ожидает независимой проверки.') : t('Архивдеги түп нуска тарых үчүн сакталат.', 'Архивный оригинал сохранён для истории.')));
      }
      if (!locked) submit(edit,t("Өзгөртүүнү кароого сактоо", "Сохранить изменение на проверку"),async()=>{
        if(!window.confirm(t("Бул версияны кароого сактайсызбы?", "Сохранить эту версию на проверку?")))return;
        const data=await api(route,{action:'edit',draft:draft(),revision,confirmation:'ЫРАСТАЙМ'});
        await Promise.all([openMain(String(data.id),locale),renderList(Number(args.get('offset')))]);
      });
      if(!creating && !locked){
        const actions=el('div',undefined,'ag16-actions');
        info.append(actions);
        const action = (name,label)=>button(actions,label,async()=>{
          if(await change(route,{action:name,revision},label+'?')){
            await Promise.all([openMain(id,locale),renderList(Number(args.get('offset')))]);
          }
        });
        if(current==='pending')action('approve',t("Текшерүүнү ырастоо", "Подтвердить проверку"));
        if(current==='approved')action('publish',t('Жарыялоо','Опубликовать'));
        if(current==='archived')action('restore',t("Кароого кайтаруу", "Вернуть на проверку"));
        else action('archive',t("Архивдөө", "Архивировать"));
      }
      const timeline=el('details');
      timeline.append(el('summary',t("Версиялардын тарыхы", "История версий")));
      for(const entry of [...(source?[{status:'active',question:source}]:[]),...history]){
        const version=el('details');
        version.append(el('summary',entry.date?date(entry.date)+' · '+reviewLabels[entry.status]:t("Түп нуска", "Оригинал")),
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
      const topic = field(edit, t("Тема", "Тема"), 'input', question.topic);
      const tier = dropdown(edit, t("Татаалдык", "Сложность"), difficultyLabels, question.difficulty);
      const answer = field(edit, t("Туура жооп · варианттын номери", "Номер правильного ответа"), 'input', question.answer + 1);
      answer.type = 'number'; answer.min = 1; answer.max = question.section === 'B' ? 5 : 4;
      const fields = {};
      for (const [key, label] of [['ky', t("Кыргызча", "Кыргызский")], ['ru', t("Орусча", "Русский")]]) {
        const lang = question.languages[key];
        if (lang.passage) edit.append(el('p', lang.passage, 'admin16-copy'));
        const type = question.section === 'A' ? 'columns' : 'options';
        fields[key] = { prompt: field(edit, `${label} · Шарт`, 'textarea', lang.prompt),
          explanation: field(edit, `${label} · Чыгарылыш`, 'textarea', lang.explanation),
          [type]: field(edit, `${label} · ${type === 'columns' ? t("Колонкалар", "Колонки") : t("Варианттар", "Варианты")} · ар бири өзүнчө сапта`, 'textarea', lang[type].join('\n')) };
        if(lang.solution) fields[key].solution = field(edit,`${label} · ${t('Кадамдык чыгарылыш (JSON)','Пошаговое решение (JSON)')}`,
          'textarea',JSON.stringify(lang.solution,null,2));
      }
      async function save(status, message, fields) {
        if (await change(route, { status, version, revision, fields }, message))
          await Promise.all([open(id),renderList(Number(args.get('offset'))),assessment.open && showAssessment()]);
      }
      submit(edit, t("Түзөтүүнү сактоо", "Сохранить правку"), () => save('pending', t("Оңдолгон суроону кайра кароого жөнөтүү?", "Отправить исправленный вопрос на повторную проверку?"), {
        topic: topic.value.trim(), difficulty: tier.value, answer: Number(answer.value) - 1,
        languages: Object.fromEntries(Object.entries(fields).map(([key, controls]) => [key,
          Object.fromEntries(Object.entries(controls).map(([name, control]) => [name,
            name === 'solution' ? JSON.parse(control.value || 'null') :
              name === 'options' || name === 'columns' ? control.value.split('\n').map(line => line.trim()) : control.value.trim()]))]))
      }));
      const actions = el('div', undefined, 'ag16-actions');
      info.append(actions);
      if (current === 'pending') button(actions, t("Кароо жыйынтыгын ырастоо", "Подтвердить проверку"), () => save('approved', t("Суроонун тууралыгын ырастайсызбы?", "Подтвердить правильность вопроса?")));
      if (current !== 'archived') button(actions, t("Архивге өткөрүү", "Переместить в архив"), () => save('archived', t("Суроону архивге өткөрөсүзбү?", "Переместить вопрос в архив?")));
      else button(actions, t("Кароого кайтаруу", "Вернуть на проверку"), () => save('pending', t("Суроону кайра кароого кайтарасызбы?", "Вернуть вопрос на проверку?")));
      const timeline = el('details');
      timeline.append(el('summary', t("Версиялардын тарыхы", "История версий")));
      function snapshot(label, item) {
        const row = el('details');
        row.append(el('summary', label));
        for (const lang of Object.values(item.languages)) row.append(el('p', [lang.prompt, ...(lang.columns || lang.options), lang.explanation].join('\n'), 'admin16-copy'));
        row.append(el('p', `Туура жооп · ${item.answer + 1}`));
        timeline.append(row);
      }
      snapshot(t("Түп нуска", "Оригинал"), source);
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
      args.set('section', mode.value==='legacy' ? '' : scope.value);
      args.set('source', mode.value==='legacy' ? scope.value : '');
      args.set(bank ? 'difficulty' : 'level', difficulty.value);
      args.set('status', reviewStatus.value);
      args.set('issue', mode.value==='main' ? issue.value : '');
      args.set('language', language.value);
      args.set('q', search.value.trim());
      return renderList();
    };
    mode.onchange = () => run(() => { setScope(); return doSearch(); });
    submit(filters, t("Издөө", "Поиск"), doSearch);
    setScope();
    await doSearch();
  }

  async function signatures() {
    const me = await window.AGARTUU16.account;
    if (section !== 'signatures') return;
    await window.AGARTUU_SIGNATURE17.mount(card(panel), me);
  }
  async function contacts() {
    let state = await api('/footer-contacts');
    if (section !== 'contacts') return;
    panel.append(el('h1', t('Байланыш маалыматтары','Контактные данные')));
    const layout = el('div',undefined,'ag181-contact-editor');
    panel.append(layout);
    const fields = card(layout, t('Кызматтык байланыштар','Служебные контакты'));
    fields.append(el('p',t('Сакталган байланыштар футерде жалпыга көрүнөт. Бош талаалар көрсөтүлбөйт.',
      'Сохранённые контакты видны всем посетителям в футере. Пустые поля скрыты.')));
    const editor = form(fields);
    const entries = [
      ['instagram','Instagram','@agartuu','text'],
      ['whatsapp','WhatsApp',t('Эл аралык форматтагы номер','Номер в международном формате'),'tel'],
      ['telegram','Telegram','@agartuu','text'],
      ['email',t('Кызматтык email','Служебный email'),t('Кызматтык email дарек','Служебный email-адрес'),'email']
    ];
    const inputs = new Map(entries.map(([channel,label,example,inputMode]) => {
      const input = field(editor,label,'input',state.contacts[channel] || '');
      input.name = channel;
      input.placeholder = example;
      input.inputMode = inputMode;
      input.maxLength = 254;
      input.autocomplete = 'off';
      return [channel,input];
    }));
    const result = el('p',undefined,'ag16-muted');
    result.setAttribute('role','status');
    const preview = card(layout,t('Алдын ала көрүнүш','Предпросмотр'));
    const view = dropdown(preview,t('Футердин түрү','Вид футера'),[
      ['public',t('Коомдук барак','Публичная страница')],
      ['cabinet',t('Жеке кабинет','Личный кабинет')]
    ]);
    const surface = el('div',undefined,'ag181-contact-preview');
    const draft = () => Object.fromEntries([...inputs].map(([channel,input]) => [channel,input.value]));
    function drawPreview() {
      window.AGARTUU_FOOTER?.preview(surface,draft(),view.value === 'cabinet');
    }
    preview.append(surface);
    editor.addEventListener('input', event => {
      const input = event.target;
      input.removeAttribute('aria-invalid');
      result.textContent = '';
      drawPreview();
    });
    view.onchange = drawPreview;
    submit(editor,t('Байланыштарды сактоо','Сохранить контакты'),async () => {
      result.textContent = '';
      if (!confirm(t('Бул байланыштар футерде жарыялансынбы?','Опубликовать эти контакты в футере?'))) return;
      try {
        state = await api('/footer-contacts', { contacts:draft(), revision:state.revision, confirmation:'ЫРАСТАЙМ' });
        for (const [channel,input] of inputs) input.value = state.contacts[channel] || '';
        drawPreview();
        window.dispatchEvent(new CustomEvent('ag:footer-contacts',{ detail:state.contacts }));
        result.textContent = t('Байланыштар сакталды.','Контакты сохранены.');
      } catch (error) {
        const input = inputs.get(error.channel);
        if (input) {
          input.setAttribute('aria-invalid','true');
          input.focus();
        }
        result.textContent = error.code === 'CONTACT_CONFLICT'
          ? t('Байланыштар башка терезеде өзгөрдү. Сактоодон мурун баракты жаңылаңыз.',
            'Контакты изменились в другом окне. Обновите страницу перед сохранением.')
          : error.code === 'CONTACT_INVALID'
            ? t('Байланыштын форматын текшериңиз.','Проверьте формат контакта.')
            : error.message;
      }
    });
    editor.append(result);
    if (window.AGARTUU_FOOTER) drawPreview();
    else window.addEventListener('DOMContentLoaded',drawPreview,{ once:true });
  }


  function planNumber(parent, label, value, min, max, optional = false) {
    const input = field(parent, label, 'input', value ?? '');
    input.type = 'number';
    input.step = '1';
    input.min = min;
    input.max = max;
    input.required = !optional;
    return input;
  }

  function subscriptionGrant(subscription, user, refresh) {
    const box = card(panel, t('Тариф', 'Тариф'));
    box.append(el('p', subscription.name + (subscription.expiresAt
      ? t(' · Мөөнөтү ', ' · До ') + date(subscription.expiresAt) : '')));
    if (user.blockedUntil) return;
    const editor = form(box);
    editor.id = 'subscriptionGrant';
    const actions = [['grant', subscription.expiresAt ? t('Узартуу', 'Продлить') : t('Берүү', 'Выдать')]];
    if (subscription.expiresAt) actions.push(['revoke', t('Алып салуу', 'Отозвать')]);
    const action = dropdown(editor, t('Аракет', 'Действие'), actions);
    const source = dropdown(editor,t('Берүүнүн түрү','Тип выдачи'),[
      ['manual',t('Кол менен','Вручную')],['gift',t('Белек жазылуу','Подарочная подписка')]
    ]);
    const term = planNumber(editor, t('Мөөнөтү (күн)', 'Срок (дней)'), 30, 1, 730);
    action.onchange = () => {
      term.disabled = action.value === 'revoke';
      term.parentElement.hidden = term.disabled;
      source.parentElement.hidden = term.disabled;
    };
    const reason = field(editor, t('Себеби', 'Причина'));
    reason.required = true;
    reason.maxLength = 160;
    submit(editor, t('Тарифти өзгөртүү', 'Изменить тариф'), async () => {
      if (await change('/users/' + encodeURIComponent(user.id) + '/subscription', {
        role:subscription.role, revision:subscription.revision, action:action.value,
        days:term.disabled ? undefined : Number(term.value), source:source.value, reason:reason.value
      }, t('Тарифти өзгөртөсүзбү?', 'Изменить тариф пользователя?'))) {
        await refresh();
        status.textContent = t('Тариф сакталды.', 'Тариф сохранён.');
      }
    });
  }

  async function subscriptions() {
    const [catalog, promotions, rewards] = await Promise.all([api('/subscription-catalog'),api('/subscription-promotions'),api('/subscription-rewards')]);
    if (section !== 'subscriptions') return;
    const { label } = window.AGARTUU_PLANS;
    panel.replaceChildren(el('h1', t('Тарифтер жана жазылуулар', 'Тарифы и подписки')));
    const box = card(panel);
    box.append(el('p', t('Жазылууну колдонуучунун барагынан бериңиз.',
      'Выдача и подарочные подписки доступны в карточке пользователя.')));
    const editor = form(box);
    editor.id = 'subscriptionCatalog';
    editor.classList.add('ag-plan-settings');
    const settings = structuredClone(catalog.settings);
    const update = [];
    for (const row of catalog.plans) {
      const plan = settings.plans[row.id];
      const details = el('details');
      details.append(el('summary', row.name));
      editor.append(details);
      const limits = el('fieldset');
      limits.append(el('legend', t('Чектөөлөр (бош болсо — чектөөсүз)', 'Лимиты (пустое поле — без лимита)')));
      for (const [key, value] of Object.entries(plan.limits)) {
        const input = planNumber(limits, label(key), value, 0, 10000, true);
        input.name = row.id + '-' + key;
        update.push(() => { plan.limits[key] = input.value === '' ? null : Number(input.value); });
      }
      details.append(limits);
      const features = el('fieldset');
      features.append(el('legend', t('Мүмкүнчүлүктөр', 'Возможности')));
      const featureList = el('div', undefined, 'ag-plan-feature-list');
      features.append(featureList);
      const checks = catalog.featuresByRole[row.role].map(key => {
        const input = field(featureList, label(key));
        input.parentElement.prepend(input);
        input.type = 'checkbox';
        input.checked = plan.features.includes(key);
        return [key, input];
      });
      update.push(() => { plan.features = checks.filter(([, check]) => check.checked).map(([key]) => key); });
      details.append(features);
      if (plan.offers.length) {
        const prices = el('fieldset');
        prices.append(el('legend', t('Мөөнөт жана баа', 'Сроки и цены')));
        for (const offer of plan.offers) {
          const fields = el('div', undefined, 'ag-plan-period');
          const term = planNumber(fields, t('Күн', 'Дней'), offer.days, 1, 730);
          const price = planNumber(fields, t('Баасы (KGS)', 'Цена (KGS)'), offer.price, 1, 1000000);
          term.name = offer.id + '-days';
          price.name = offer.id + '-price';
          update.push(() => { offer.days = Number(term.value); offer.price = Number(price.value); });
          prices.append(fields);
        }
        details.append(prices);
      }
    }
    const drafts = el('details');
    drafts.append(el('summary', t('ОРТ топтомдору (долбоор)', 'Пакеты ОРТ (черновик)')),
      el('p', t('Сатыкка чыга элек.', 'Продажа недоступна.')));
    for (const pack of settings.examPacks) {
      const price = planNumber(drafts, t(pack.count + ' сынак (KGS)', pack.count + (pack.count === 1 ? ' экзамен (KGS)' : ' экзамена (KGS)')),
        pack.price, 1, 1000000);
      update.push(() => { pack.price = Number(price.value); });
    }
    editor.append(drafts);
    // Native validation must be able to focus invalid controls inside collapsed sections.
    editor.addEventListener('invalid', event => { const parent = event.target.closest('details'); if (parent) parent.open = true; }, true);
    submit(editor, t('Тарифтерди сактоо', 'Сохранить тарифы'), async () => {
      for (const save of update) save();
      if (await change('/subscription-catalog', {revision:catalog.revision, settings},
        t('Тарифтерди жаңылайсызбы?', 'Обновить тарифы?'))) {
        await subscriptions();
        status.textContent = t('Тарифтер сакталды.', 'Тарифы сохранены.');
      }
    });
    subscriptionPromotions(promotions);
    subscriptionRewards(rewards);
  }

  function subscriptionPromotions(state) {
    const box = card(panel,t('Промокоддор жана арзандатуулар','Промокоды и скидки'));
    const editor = form(box);
    editor.id = 'subscriptionPromotions';
    const existing = dropdown(editor,t('Промокодду тандаңыз','Выбрать промокод'),[
      ['',t('Жаңы промокод','Новый промокод')],...state.items.map(row=>[row.code,row.code+' · '+row.used+'/'+row.maxUses])
    ]);
    const code = field(editor,t('Код','Код'));
    code.required = true;
    code.maxLength = 24;
    const kind = dropdown(editor,t('Арзандатуунун түрү','Тип скидки'),[
      ['percent',t('Пайыз','Процент')],['fixed',t('Сом','Сумма в сомах')]
    ]);
    const value = planNumber(editor,t('Өлчөмү','Размер скидки'),10,1,100);
    const role = dropdown(editor,t('Кимге','Для кого'),[
      ['all',t('Баарына','Всем')],['student',t('Окуучуларга','Ученикам')],['teacher',t('Мугалимдерге','Учителям')]
    ]);
    const maxUses = planNumber(editor,t('Колдонуу чеги','Лимит применений'),100,1,1000000);
    const active = dropdown(editor,t('Абалы','Статус'),[
      ['true',t('Активдүү','Активен')],['false',t('Өчүк','Отключён')]
    ]);
    kind.onchange = () => { value.max = kind.value==='percent' ? 100 : 1000000; };
    existing.onchange = () => {
      const row = state.items.find(item=>item.code===existing.value);
      code.value = row?.code || '';
      code.readOnly = Boolean(row);
      kind.value = row?.kind || 'percent';
      kind.onchange();
      value.value = row?.value || 10;
      role.value = row?.role || 'all';
      maxUses.value = row?.maxUses || 100;
      active.value = String(row?.active ?? true);
    };
    submit(editor,t('Промокодду сактоо','Сохранить промокод'),async()=>{
      if (await change('/subscription-promotions',{revision:state.revision,promotion:{
        code:code.value,kind:kind.value,value:Number(value.value),role:role.value,maxUses:Number(maxUses.value),active:active.value==='true'
      }},t('Промокодду сактайсызбы?','Сохранить промокод?'))) {
        await subscriptions();
        status.textContent = t('Промокод сакталды.','Промокод сохранён.');
      }
    });
  }

  function subscriptionRewards(state) {
    const {achievement,metric} = window.AGARTUU_PLANS;
    const box = card(panel,t('Жетишкендиктердин шарттары','Условия наград'));
    const editor = form(box);
    const choice = dropdown(editor,t('Жетишкендик','Достижение'),
      Object.keys(state.rules).map(id=>[id,achievement(id)]));
    const settings = el('fieldset');
    editor.append(settings);
    function draw() {
      const row = state.rules[choice.value];
      settings.replaceChildren(el('legend',t('Берилген сыйлыктар','Выдано наград')+' · '+row.claimed));
      const enabled = dropdown(settings,t('Абалы','Статус'),[
        ['true',t('Активдүү','Активна')],['false',t('Өчүк','Отключена')]
      ],String(row.enabled));
      const capacity = planNumber(settings,t('Берүү чеги','Бюджет выдач'),row.maxClaims,row.claimed,100000);
      const prize = planNumber(settings,row.kind==='days' ? t('Сыйлыктын күндөрү','Дней подписки') :
        t('Арзандатуу, %','Скидка, %'),row.value,1,row.kind==='days'?365:100);
      const fields = Object.entries(row.criteria).map(([key,value])=>[
        key,planNumber(settings,metric(key),value,0,key==='days'||key==='exams'?30:100)
      ]);
      const previous = editor.querySelector('button[type="submit"]');
      previous?.remove();
      submit(editor,t('Шарттарды сактоо','Сохранить условия'),async()=>{
        if (await change('/subscription-rewards',{revision:state.revision,id:choice.value,rule:{
          enabled:enabled.value==='true',maxClaims:Number(capacity.value),value:Number(prize.value),
          criteria:Object.fromEntries(fields.map(([key,input])=>[key,Number(input.value)]))
        }},t('Шарттарды сактайсызбы?','Сохранить условия награды?'))) {
          await subscriptions();
          status.textContent = t('Шарттар сакталды.','Условия сохранены.');
        }
      });
    }
    choice.onchange = draw;
    draw();
  }

  const render = { overview, users, applications, content, smart, questions, signatures, contacts, feedback, audit, subscriptions };
  function select() {
    const [hash, id] = location.hash.slice(1).split('/');
    section = Object.hasOwn(render, hash) ? hash : 'overview';
    panel.replaceChildren();
    return section === 'users' ? users(id) : render[section]();
  }
  run(async () => {
    const me = await window.AGARTUU16.account;
    if (!me.superAdmin) throw Error(t("Бул панелге Super Admin гана кире алат.", "Эта панель доступна только супер-администратору."));
    window.addEventListener('hashchange', () => run(select));
    window.addEventListener('ag:language', () => run(select));
    await select();
    let lastPending;
    setInterval(async () => {
      try {
        const { count } = await api('/notifications');
        if (lastPending !== undefined && count > lastPending) status.textContent = t("Жаңы роль өтүнмөсү бар.", "Есть новая заявка на роль.");
        lastPending = count;
        showPending(count);
      } catch { /* The next protected action reports session errors. */ }
    }, 20000);
  });
})();
