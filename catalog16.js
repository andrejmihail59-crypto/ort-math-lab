(() => {
  'use strict';
  const el = (tag, value, klass) => {
    const node = document.createElement(tag);
    if (value !== undefined) node.textContent = value;
    if (klass) node.className = klass;
    return node;
  };
  const catalog = document.getElementById('catalog16');
  const dashboard = document.getElementById('dashboard14');
  if (!catalog && !dashboard) return;
  function section(title, text, parent) {
    const node = el('section', undefined, 'ag16-panel ag16-space');
    node.append(el('h2', title), el('p', text, 'admin16-copy'));
    parent.append(node);
    return node;
  }
  function question(row, parent) {
    const node = el('fieldset');
    node.append(el('legend', row.title));
    const status = el('p');
    status.setAttribute('role', 'status');
    for (const [index, option] of row.options.entries()) {
      const btn = el('button', option, 'ag16-btn ag16-plain');
      btn.type = 'button';
      btn.onclick = () => { status.textContent = (index === row.answer ? 'Туура. ' : 'Кайра аракет кыл. ') + row.description; };
      node.append(btn);
    }
    node.append(status);
    parent.append(node);
  }
  fetch('/api/content16', { cache: 'no-store' }).then(async response => {
    if (!response.ok) throw Error();
    const { items } = await response.json();
    const announcements = items.filter(row => row.kind === 'announcement').sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    if (!catalog) {
      if (announcements.length) {
        const notice = el('aside', undefined, 'ag16-panel ag16-space');
        const link = el('a', 'Бардык жарыялар');
        link.href = 'catalog16.html';
        notice.append(el('h2', announcements[0].title), el('p', announcements[0].description), link);
        dashboard.before(notice);
      }
      return;
    }
    catalog.replaceChildren();
    for (const row of announcements) section(row.title, row.description, catalog);
    for (const subject of items.filter(row => row.kind === 'subject')) {
      const subjectSection = section(subject.title, subject.description, catalog);
      for (const topic of items.filter(row => row.kind === 'topic' && row.parent === subject.id)) {
        const topicSection = section(topic.title, topic.description, subjectSection);
        for (const row of items.filter(row => row.kind === 'question' && row.parent === topic.id)) question(row, topicSection);
      }
    }
    if (!catalog.children.length) catalog.append(el('p', 'Жарыяланган материал жок.', 'ag16-panel'));
  }).catch(() => {
    if (catalog) catalog.textContent = 'Жарыяланган материалдарды жүктөө ишке ашкан жок.';
  });
})();
