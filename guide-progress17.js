(() => {
  'use strict';

  const t = window.AGARTUU16.t;
  const key = window.ORT_PROFILE12.key('agartuu17_guide_position');
  const main = document.querySelector('main');
  const chapters = [...main.querySelectorAll('.guide-section[id]')];
  const resume = document.getElementById('guideResume');
  if (!resume) return;

  const chapterById = new Map(chapters.map(chapter => [chapter.id, chapter]));
  function savedChapter(id) {
    const chapter = chapterById.get(id);
    const title = chapter?.querySelector('h2, h3');
    resume.hidden = !title;
    if (!title) return;
    resume.href = '#' + id;
    resume.textContent = t('Окууну улантуу · ', 'Продолжить чтение · ') + title.textContent;
  }
  try { savedChapter(localStorage.getItem(key)); } catch {}
  function remember(id) {
    if (!chapterById.has(id)) return;
    try { localStorage.setItem(key, id); } catch {}
    savedChapter(id);
  }
  let initialView = true;
  window.addEventListener('scroll', () => { initialView = false; }, { once: true });
  const observer = new IntersectionObserver(entries => {
    if (initialView) return;
    const current = entries.find(entry => entry.isIntersecting);
    if (current) remember(current.target.closest('section[id]')?.id);
  }, { rootMargin: '-8% 0px -68% 0px' });
  for (const chapter of chapters) {
    const title = chapter.querySelector('h2, h3');
    if (title) observer.observe(title);
  }
  window.addEventListener('hashchange', () => remember(location.hash.slice(1)));
  remember(location.hash.slice(1));
  for (const element of document.querySelectorAll('[data-guide-math]')) {
    window.AGARTUU_MATH.formula(element, element.dataset.guideMath);
  }
})();
