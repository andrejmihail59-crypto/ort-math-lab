(() => {
  'use strict';

  const t = window.AGARTUU16.t;
  const key = window.ORT_PROFILE12.key('agartuu17_guide_position');
  const bookKey = window.ORT_PROFILE12.key('agartuu17_guide_saved');
  const main = document.querySelector('main');
  const chapters = [...main.querySelectorAll('.guide-section[id]')];
  const resume = document.getElementById('guideResume');
  const bookmarks = document.getElementById('guideBookmarks');
  const directory = new Map(chapters.map(chapter => [chapter.id, chapter]));
  const title = chapter => chapter?.querySelector('h2, h3')?.textContent;
  let saved = new Set();
  try { saved = new Set(JSON.parse(localStorage.getItem(bookKey) || '[]')); } catch {}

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
      try { localStorage.setItem(key, picked.id); } catch {}
      lastChapter(picked.id);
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
      try { localStorage.setItem(bookKey, JSON.stringify([...saved])); } catch {}
      paint();
      bookmarkList();
    };
    heading.after(mark);
    paint();
  }

  try { lastChapter(localStorage.getItem(key)); } catch {}
  bookmarkList();
  window.addEventListener('hashchange', route);
  route();
  for (const element of document.querySelectorAll('[data-guide-math]')) {
    window.AGARTUU_MATH.formula(element, element.dataset.guideMath);
  }
})();
