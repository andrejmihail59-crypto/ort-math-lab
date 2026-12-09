(() => {
  'use strict';
  const root = document.getElementById('dashboard14');
  const { icon } = window.AG_UI;
  const profile = window.ORT_PROFILE12;
  const escape = value => String(value ?? '').replace(/[&<>"']/g, character =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
  const api = async url => {
    const response = await fetch(url, { cache: 'no-store' });
    return response.ok ? response.json() : null;
  };
  const average = values => values.length ? Math.round(values.reduce((sum, value) => sum + value, 0) / values.length) : null;
  const button = (title, path, glyph = 'arrow', plain = false) =>
    `<a class="ag16-btn${plain ? ' ag16-plain' : ''}" href="${path}">${title} ${icon(glyph)}</a>`;
  const panel = (title, content) => `<section class="ag16-panel"><h2>${title}</h2>${content}</section>`;
  const empty = message => `<p class="ag16-empty">${message}</p>`;
  const stat = (label, value, glyph) =>
    `<article class="ag16-stat">${icon(glyph)}<small>${label}</small><strong>${value ?? '—'}</strong></article>`;

  function localState() {
    try { return JSON.parse(localStorage.getItem(profile.key('ort_platform_6_state')) || '{}'); }
    catch { return {}; }
  }
  function chart(rows) {
    const latest = rows.slice(-10);
    if (!latest.length) return empty('Тест тапшыргандан кийин баллдар бул жерде көрүнөт.');
    const x = i => latest.length === 1 ? 245 : 37 + 418 * i / (latest.length - 1);
    const y = score => 136 - Math.max(0, Math.min(245, score)) / 245 * 112;
    const points = latest.map((row, i) => `${x(i)},${y(row.score)}`).join(' ');
    return `<svg class="ag-chart" viewBox="0 0 470 153" role="img" aria-label="Акыркы ${latest.length} тесттин баллдары">
      ${[0, 60, 120, 180, 245].map(value => `<line x1="36" y1="${y(value)}" x2="459" y2="${y(value)}" stroke="var(--ag16-line)" stroke-dasharray="4 4"/><text x="29" y="${y(value) + 4}" text-anchor="end" fill="var(--ag16-muted)" font-size="11">${value}</text>`).join('')}
      <polyline points="${points}" fill="none" stroke="var(--ag16-link)" stroke-linejoin="round" stroke-width="3"/>
      ${latest.map((row, i) => `<circle cx="${x(i)}" cy="${y(row.score)}" r="5" fill="var(--ag16-link)"><title>${row.score}/245</title></circle>`).join('')}
    </svg><p class="ag16-muted">Акыркы ${latest.length} тест · машыгуу баллы / 245</p>`;
  }

  function search() {
    return '<div class="ag16-search"><label class="ag16-sr" for="ag16Search">Бөлүмдөрдү издөө</label><input id="ag16Search" type="search" placeholder="Бөлүмдөрдү издөө" aria-controls="ag16Results"><ul id="ag16Results" hidden></ul></div>';
  }
  function frame(title, description, heroTitle, heroText, actions, content, photo = '') {
    root.innerHTML = `<div class="ag16-topline"><div class="ag16-identity">${photo ? `<img class="ag16-avatar" src="${escape(photo)}" alt="">` : ''}<div><h1>${title}</h1><p>${description}</p></div></div>${search()}</div>
      <section class="ag16-hero"><div><h2>${heroTitle}</h2><p>${heroText}</p><div class="ag16-actions">${actions}</div></div>
      <div class="ag16-hero-decoration" aria-hidden="true"><img src="icons/agartuu-logo.png" alt=""></div></section>
      ${content}`;
    root.setAttribute('aria-busy', 'false');
    const input = document.getElementById('ag16Search');
    const list = document.getElementById('ag16Results');
    input.oninput = () => {
      const query = input.value.toLocaleLowerCase().trim();
      const matches = [...document.querySelectorAll('#ag16Nav a')].filter(link =>
        link.textContent.toLocaleLowerCase().includes(query));
      list.replaceChildren();
      list.hidden = !query;
      if (!query) return;
      for (const link of matches) {
        const item = document.createElement('li');
        const result = document.createElement('a');
        result.href = link.href;
        result.textContent = link.textContent;
        item.append(result);
        list.append(item);
      }
      if (matches.length === 0) {
        const item = document.createElement('li');
        item.textContent = 'Бөлүм табылган жок.';
        list.append(item);
      }
    };
    input.onkeydown = event => { if (event.key === 'Escape') { list.hidden = true; input.value = ''; } };
  }

  function guest(catalog, offline = false) {
    const values = catalog || {};
    frame('Башкы бет', 'Негизги жана кошумча ОРТга даярдануу', 'ОРТга өз ыргагыңда даярдан',
      'Пробный тест тапшыр, алсыз темаларыңды тап жана кийинки машыгууңду планда.',
      button('Пробный ОРТ баштоо', 'ort-platform.html#setup') + button('ОРТ колдонмосу', 'study-guide.html', 'book', true),
      `<div class="ag16-stats">${stat('Негизги ОРТ суроолору', values.mainQuestions, 'exam')}${stat('Негизги темалар', values.mainTopics, 'book')}${stat('Кошумча предметтер', values.subjects, 'subject')}${stat('Предметтик суроолор', values.subjectQuestions, 'exam')}</div>
      <div class="ag16-layout"><div>${panel('Аккаунтка кирүү', `<p class="ag16-muted">Өз кабинетиңди танда. Баллдарыңды жана даярданууңду бир жерден көрөсүң.</p><div class="ag16-actions ag16-space">
      <a class="ag16-btn" data-role="student" href="login14.html">Окуучумун</a>
      <a class="ag16-btn ag16-plain" data-role="teacher" href="login14.html">Мугалиммин</a></div>`)}</div>
      <div>${panel('Даярданууга материалдар', `<ul class="ag16-dashlist"><li><a href="topics.html">Теория жана чыгарылган мисалдар</a>${icon('book')}</li><li><a href="subject15.html">Кошумча предметтик тесттер</a>${icon('subject')}</li><li><a href="join.html">QR таймашка кошулуу</a>${icon('qr')}</li></ul>`)}</div></div>
      ${offline ? '<p class="ag16-empty ag16-space" role="status">Интернет байланышы жок. Жүктөлгөн машыгууларды оффлайн ачсаң болот.</p>' : ''}`);
    for (const link of root.querySelectorAll('[data-role]')) link.onclick = () => sessionStorage.setItem('ort14_requested_role', link.dataset.role);
  }

  function greeting(me) {
    const hour = new Date().getHours();
    const hello = hour < 12 ? 'Кутман таң' : hour < 18 ? 'Кутман күн' : 'Кутман кеч';
    return me.profile?.name ? `${hello}, ${escape(me.profile.name)}!` : hello + '!';
  }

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
    frame(greeting(me), 'Окуучунун кабинети', state.draft ? 'Сакталган тестиңди улант' : 'Бүгүнкү даярданууну башта',
      'Акыркы баллыңды карап, даярдануу планы менен кийинки кадамыңды танда.',
      button(state.draft ? 'Тестти улантуу' : 'Пробный ОРТ баштоо', state.draft ? 'ort-platform.html#resume' : 'ort-platform.html#setup') +
      button('Даярдануу планы', 'ort-platform.html#plan', 'book', true),
      `<div class="ag16-stats">${stat('Акыркы балл / 245', points.at(-1), 'chart')}${stat('Мыкты балл / 245', points.length ? Math.max(...points) : null, 'chart')}${stat('Орточо балл / 245', average(points), 'chart')}${stat('Тапшырылган тесттер', history.size + subjects.length, 'exam')}</div>
      <div class="ag16-layout"><div>${panel('Баллдардын өсүшү', chart(scores))}
      ${panel('Акыркы пробный тесттер', scores.length ? `<ul class="ag16-dashlist">${scores.slice(-5).reverse().map(row => `<li><span>${escape(row.date || row.day)}</span><b>${row.score} / 245</b></li>`).join('')}</ul>` : empty('Тест тарыхы азырынча бош.'))}
      ${panel('Предметтик тесттер', subjects.length ? `<ul class="ag16-dashlist">${subjects.slice(-5).reverse().map(row => `<li><span>${escape(row.subjectName || row.subject)}</span><b>${row.score} / 150</b></li>`).join('')}</ul>` : empty('Предметтик жыйынтык азырынча жок.'))}</div>
      <div>${panel('Жеке максат', `<p>${me.profile?.target ? `<strong>${me.profile.target} / 245</strong>` : 'Максаттуу баллды орното элексиң.'}</p><div class="ag16-space">${button('Максатты өзгөртүү', 'account.html#settings', 'arrow', true)}</div>`)}
      ${panel('Көбүрөөк машыга турган бөлүмдөр', weak.length ? `<ul class="ag16-dashlist">${weak.map(part => `<li>${escape(part.name)} <b>${Math.round(100 * part.correct / part.total)}%</b></li>`).join('')}</ul><div class="ag16-space">${button('Алсыз бөлүмдөргө машыгуу', 'ort-platform.html#coach', 'arrow', true)}</div>` : empty('Биринчи тесттен кийин сунуш көрсөтүлөт.'))}</div></div>`, me.profile?.photo);
  }

  function teacher(me, classroom, games) {
    const groups = (classroom?.groups || []).filter(group => group.owned);
    const pupils = new Map();
    for (const group of groups) for (const member of group.members || []) pupils.set(member.id, member);
    const activity = new Map();
    for (const member of pupils.values()) for (const row of member.progress || []) activity.set(member.id + row.id, row);
    const progress = [...activity.values()].sort((a, b) => a.day.localeCompare(b.day));
    const scores = [...pupils.values()].map(pupil => pupil.average).filter(Number.isFinite);
    frame(greeting(me), me.role === 'admin' ? 'Администратордун кабинети' : 'Мугалимдин кабинети',
      'Тест же QR таймаш уюштур', 'Группаларыңдын машыгуу көрсөткүчтөрүн жана акыркы таймаштарды кара.',
      button('QR таймаш баштоо', 'multiplayer.html', 'qr') + button('Тест түзүү', 'test-builder.html', 'exam', true),
      `<div class="ag16-stats">${stat('Окуучулар', classroom ? pupils.size : null, 'account')}${stat('Группалар', classroom ? groups.length : null, 'users')}${stat('Окуучулардын орточо баллы', average(scores), 'chart')}${stat('Өткөрүлгөн таймаштар', games?.length, 'qr')}</div>
      <div class="ag16-layout"><div>${panel('Окуучулардын акыркы жыйынтыктары', chart(progress))}
      ${panel('Акыркы таймаштар', games?.length ? `<ul class="ag16-dashlist">${games.slice(-5).reverse().map(game => `<li>${escape(String(game.date).slice(0, 10))}<b>${game.players.length} катышуучу</b></li>`).join('')}</ul>` : empty('Сакталган таймаш жок.'))}</div>
      <div>${panel('AGARTUU Classroom', groups.length ? `<ul class="ag16-dashlist">${groups.map(group => `<li><a href="classroom13.html">${escape(group.name)}</a><b>${group.members.length}</b></li>`).join('')}</ul>` : empty('Азырынча группа жок.'))}
      ${panel('Группаларды башкаруу', button('Classroom ачуу', 'classroom13.html', 'users', true))}
      ${panel('Билдирүүлөр', `${classroom?.roleRequests?.length ? `<p>${classroom.roleRequests.length} мугалим укугун күтүп жатат.</p>` : ''}${groups.length ? `<p>${groups.reduce((sum, group) => sum + (group.assignments || []).reduce((n, task) => n + (task.submissions || []).filter(s => !s.reviewedAt).length, 0), 0)} жооп текшерүүнү күтүп жатат.</p>` : empty('Билдирүү азырынча жок.')}`)}</div></div>`, me.profile?.photo);
  }

  (async () => {
    const catalog = api('/api/catalog').catch(() => null);
    try {
      const me = await window.AGARTUU16.account;
      const expected = me.profileId || '';
      if (profile.id !== expected) { profile.activate(expected); location.reload(); return; }
      if (!me.email) return guest(await catalog);
      const view = me.viewMode || me.role;
      if(view==='admin' && me.superAdmin && typeof location !== 'undefined'){
        location.replace('admin16.html');
        return;
      }
      const paths = ['teacher', 'admin'].includes(view) ? ['classroom', 'live-history'] : ['results', 'subject-results'];
      const [first, second] = await Promise.all(paths.map(action => api('/api/account/' + action).catch(() => null)));
      if (paths[0] === 'classroom') teacher({ ...me, role: view }, first, second?.games);
      else student(me, first?.results || [], second?.results || []);
    } catch { guest(await catalog, true); }
  })();
})();
