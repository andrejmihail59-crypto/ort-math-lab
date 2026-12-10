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
  const t = window.AGARTUU16?.t || (ky => ky);
  function section(title, text, parent) {
    const node = el('section', undefined, 'ag16-panel ag16-space');
    node.append(el('h2', title), el('p', text, 'admin16-copy'));
    parent.append(node);
    return node;
  }
  Promise.all([fetch('/api/content16', { cache: 'no-store' }), window.AGARTUU16?.account?.catch(() => null)]).then(async ([response]) => {
    if (!response.ok) throw Error();
    const { items } = await response.json();
    catalog.replaceChildren();
    const videos = items.filter(row => row.kind === 'video' && row.url);
    const videoSection = section(t('Видеосабактар', 'Видеоуроки'),
      videos.length ? '' : t('Азырынча видеосабак жарыялана элек.', 'Видеоуроки пока не опубликованы.'), catalog);
    videoSection.id = 'videos';
    if (videos.length) videoSection.querySelector('p').remove();
    for (const video of videos) {
      const item = el('article', undefined, 'ag16-space');
      const link = el('a', t('Видеону көрүү', 'Смотреть видео'), 'ag16-btn ag16-plain');
      link.href = video.url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      item.append(el('h3', video.title), el('p', video.description, 'admin16-copy'), link);
      videoSection.append(item);
    }
    if (location.hash === '#videos') videoSection.scrollIntoView();
  }).catch(() => {
    catalog.textContent = t('Видеосабактарды жүктөө ишке ашкан жок.', 'Не удалось загрузить видеоуроки.');
  });
})();
