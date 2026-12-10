(() => {
  'use strict';
  const el = (tag, value, klass) => {
    const node = document.createElement(tag);
    if (value !== undefined) node.textContent = value;
    if (klass) node.className = klass;
    return node;
  };
  const catalog = document.getElementById('catalog16');
  if (!catalog) return;
  const section = catalog.closest('section');
  fetch('/api/content16', { cache: 'no-store' }).then(async response => {
    if (!response.ok) throw Error();
    const { items } = await response.json();
    const videos = items.filter(row => row.kind === 'video' && row.url);
    if (!videos.length) return;
    const t = window.AGARTUU16?.t || (ky => ky);
    section.querySelector('h2').textContent = t('Видеосабактар', 'Видеоуроки');
    for (const video of videos) {
      const item = el('article', undefined, 'ag16-space');
      const link = el('a', t('Видеону көрүү', 'Смотреть видео'), 'ag16-btn ag16-plain');
      link.href = video.url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      item.append(el('h3', video.title), el('p', video.description, 'admin16-copy'), link);
      catalog.append(item);
    }
    section.hidden = false;
    if (location.hash === '#videos') section.scrollIntoView();
  }).catch(() => {});
})();
