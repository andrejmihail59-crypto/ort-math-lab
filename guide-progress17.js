(() => {
  'use strict';

  const t = window.AGARTUU16.t;
  const key = window.ORT_PROFILE12.key('agartuu17_guide_position');
  const bookKey = window.ORT_PROFILE12.key('agartuu17_guide_saved');
  const pendingKey = window.ORT_PROFILE12.key('agartuu17_guide_pending');
  const main = document.querySelector('main');
  const chapters = [...main.querySelectorAll('.guide-section[id]')];
  const resume = document.getElementById('guideResume');
  const bookmarks = document.getElementById('guideBookmarks');
  const directory = new Map(chapters.map(chapter => [chapter.id, chapter]));
  const title = chapter => chapter?.querySelector('h2, h3')?.textContent;
  const status = document.getElementById('guideSync');
  const marker = new Map();
  let saved = new Set(), pending = [], position = null, me = null, busy = false, initialized = false;
  try {
    saved = new Set(JSON.parse(localStorage.getItem(bookKey) || '[]').filter(id=>directory.has(id)));
    position = directory.has(localStorage.getItem(key)) ? localStorage.getItem(key) : null;
    pending = JSON.parse(localStorage.getItem(pendingKey) || '[]');
    if (!Array.isArray(pending)) pending = [];
  } catch {}

  function persist() {
    try {
      localStorage.setItem(bookKey, JSON.stringify([...saved]));
      if (position) localStorage.setItem(key, position); else localStorage.removeItem(key);
      localStorage.setItem(pendingKey, JSON.stringify(pending));
    } catch {}
  }
  async function api(change) {
    const response = await fetch('/api/account/guide-progress', { cache:'no-store', ...(change && {
      method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({ ...change, profileId:me.profileId })
    }) });
    if (!response.ok) throw Error('Guide progress');
    return response.json();
  }
  async function sync() {
    if (!me?.profileId || busy) return;
    busy = true;
    try {
      let remote;
      if (!initialized && (saved.size || position)) remote = await api({ action:'import', saved:[...saved], position });
      else remote = await api();
      initialized = true;
      while (pending.length) {
        const change = pending[0];
        remote = await api(change);
        pending = pending.filter(item=>item!==change);
        persist();
      }
      position = remote.position;
      saved = new Set(remote.saved);
      persist();
      lastChapter(position);
      bookmarkList();
      marker.forEach(paint=>paint());
      status.textContent = '';
    } catch {
      status.textContent = t('Прогресс түзмөктө сакталды. Байланыш келгенде кайра жөнөтүлөт.',
        'Прогресс сохранён на устройстве. Синхронизация повторится при подключении.');
    } finally { busy = false; }
  }
  function record(change) {
    if (window.ORT_PROFILE12.id) {
      pending = pending.filter(item=>item.action!==change.action || (change.action==='bookmark' && item.chapter!==change.chapter));
      pending.push(change);
    }
    persist();
    sync();
  }

  function bookmarkList() {
    bookmarks.replaceChildren(...[...saved].flatMap(id => {
      const name = title(directory.get(id));
      if (!name) return [];
      const link = document.createElement('a');
      link.href = '#' + id;
      link.className = 'ag16-btn ag16-plain';
      link.textContent = name;
      return [link];
    }));
    bookmarks.parentElement.hidden = !bookmarks.children.length;
  }

  function lastChapter(id) {
    const name = title(directory.get(id));
    resume.hidden = !name;
    if (!name) return;
    resume.href = '#' + id;
    resume.textContent = t('Окууну улантуу', 'Продолжить чтение');
    resume.title = name;
  }
  function route() {
    const id = location.hash.slice(1);
    const picked = directory.get(id) || (id ? document.getElementById(id)?.closest('.guide-section') : null);
    const current = picked || directory.get('A');
    for (const chapter of chapters) chapter.classList.toggle('ag-guide-inactive', current !== chapter);
    for (const link of main.querySelectorAll('.guide-nav a')) {
      if (link.hash === '#' + current.id) link.setAttribute('aria-current','page');
      else link.removeAttribute('aria-current');
    }
    if (picked) {
      position = picked.id;
      lastChapter(position);
      record({ action:'position', chapter:position });
      requestAnimationFrame(() => (document.getElementById(id) || picked).scrollIntoView());
    }
  }

  for (const chapter of chapters) {
    const heading = chapter.querySelector('h2, h3');
    if (!heading) continue;
    const mark = document.createElement('button');
    mark.type = 'button';
    mark.className = 'ag16-btn ag16-plain guide-save';
    const paint = () => {
      const bookmarked = saved.has(chapter.id);
      mark.setAttribute('aria-pressed', String(bookmarked));
      mark.textContent = bookmarked ? t('Сакталды','Сохранено') : t('Сабакты сактоо','Сохранить урок');
    };
    mark.onclick = () => {
      if (saved.has(chapter.id)) saved.delete(chapter.id); else saved.add(chapter.id);
      record({ action:'bookmark', chapter:chapter.id, saved:saved.has(chapter.id) });
      paint();
      bookmarkList();
    };
    heading.after(mark);
    marker.set(chapter.id, paint);
    paint();
  }

  lastChapter(position);
  bookmarkList();
  window.addEventListener('hashchange', route);
  route();
  function connect(account) {
    if ((account.profileId || '') !== window.ORT_PROFILE12.id) {
      window.ORT_PROFILE12.activate(account.profileId || '');
      location.reload();
      return;
    }
    me = account;
    sync();
  }
  window.AGARTUU16.account.then(connect).catch(()=>{});
  window.addEventListener('online', ()=>{
    if (me) sync();
    else fetch('/api/account/me',{cache:'no-store'}).then(response=>response.ok ? response.json() : null)
      .then(account=>{ if(account) connect(account); }).catch(()=>{});
  });
  window.addEventListener('focus', sync);
  for (const element of document.querySelectorAll('[data-guide-math]')) {
    window.AGARTUU_MATH.formula(element, element.dataset.guideMath);
  }
})();

(() => {
  'use strict';
  const activity = document.getElementById('guideLine');
  if (!activity) return;
  const slope = activity.querySelector('[name=slope]');
  const intercept = activity.querySelector('[name=intercept]');
  const plot = document.getElementById('guideLinePlot');
  const mark = document.getElementById('guideLineIntercept');
  const output = activity.querySelector('output');
  const y = value => 105 - value * 23;
  function draw() {
    const a = Number(slope.value), b = Number(intercept.value);
    plot.setAttribute('x1',30); plot.setAttribute('x2',290);
    plot.setAttribute('y1',y(a * -4 + b)); plot.setAttribute('y2',y(a * 4 + b));
    mark.setAttribute('cx',160); mark.setAttribute('cy',y(b));
    output.value = 'a = ' + a + ' · b = ' + b + ' · f(0) = ' + b;
  }
  slope.addEventListener('input', draw);
  intercept.addEventListener('input', draw);
  draw();
})();
