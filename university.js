(() => {
  'use strict';

  const fields = {
    engineering: { name: 'Инженерия жана технология', practice: ['math', 'physics'] },
    health: { name: 'Медицина жана саламаттык', practice: ['biology', 'chemistry'] },
    teaching: { name: 'Педагогика жана тилдер', practice: ['kyrgyz', 'russian', 'english'] },
    society: { name: 'Коомдук илимдер жана экономика', practice: ['history', 'math'] },
    arts: { name: 'Маданият жана искусство', practice: ['kyrgyz', 'history'] }
  };
  const universities = window.AGARTUU_UNIVERSITIES;
  const subjectNames = {
    math: 'Математика', physics: 'Физика', chemistry: 'Химия', biology: 'Биология',
    history: 'Тарых', english: 'Англис тили', kyrgyz: 'Кыргыз тили', russian: 'Орус тили'
  };
  const t = window.AGARTUU16.t;
  const $ = id => document.getElementById(id);
  const key = window.ORT_PROFILE12.key('agartuu16_university_shortlist');
  let saved = new Set();
  try { saved = new Set(JSON.parse(localStorage.getItem(key) || '[]')); } catch {}
  const cards = $('universityCards'), filter = $('universityQuery'), city = $('universityCity'), field = $('universityField');
  city.append(new Option('Бардык шаарлар', ''), ...[...new Set(universities.map(row => row.city))].map(value => new Option(value, value)));
  field.append(new Option('Бардык багыттар', ''), ...Object.entries(fields).map(([id, data]) => new Option(data.name, id)));

  function element(tag, text, classes) {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    if (classes) node.className = classes;
    return node;
  }
  function link(title, url, classes = '') {
    const anchor = element('a', title, classes);
    anchor.href = url;
    return anchor;
  }
  function practices(ids) {
    const area = element('div', undefined, 'ag16-actions ag16-space');
    for (const subject of new Set(ids.flatMap(id => fields[id].practice))) {
      area.append(link(subjectNames[subject], 'subject15.html?subject=' + subject, 'ag16-btn ag16-plain'));
    }
    return area;
  }
  function card(row) {
    const panel = element('article', undefined, 'ag16-panel');
    panel.id = row.id;
    const content = element('details', undefined, 'ag-university-details');
    const header = element('summary');
    header.append(element('strong', row.name), element('span', row.city + ' · ' + row.short, 'ag16-muted'));
    content.append(header, element('p', row.fields.map(id => fields[id].name).join(' · '), 'ag16-space'));
    const details = element('dl', undefined, 'ag-admission-list');
    const verified = row.admissions;
    const labels = [
      ['programs',t('Факультеттер жана кесиптер','Факультеты и специальности')],
      ['tests',t('Предметтик тесттер','Предметные тесты')], ['threshold',t('Босого балл','Пороговый балл')],
      ['tuition',t('Контракт','Стоимость контракта')], ['grants',t('Гранттар','Гранты')],
      ['contacts',t('Кабыл алуу комиссиясы','Приёмная комиссия')]
    ];
    for (const [key, title] of labels) {
      details.append(element('dt', title), element('dd', verified?.[key] ||
        t('Расмий маалымат тактала элек.', 'Данные из официального источника ещё не подтверждены.')));
    }
    if (verified?.source && verified.year) {
      const source = element('p', String(verified.year) + ' · ');
      source.append(link(t('Кабыл алуу булагы','Источник по приёму'), verified.source));
      content.append(source);
    }
    content.append(details);
    const bookmark = element('button', saved.has(row.id) ? 'Тизмеден алуу' : 'Салыштырууга сактоо', 'ag16-btn ag16-plain');
    bookmark.type = 'button';
    bookmark.setAttribute('aria-pressed', String(saved.has(row.id)));
    bookmark.setAttribute('aria-label', bookmark.textContent + ' · ' + row.short);
    bookmark.onclick = () => {
      if (saved.has(row.id)) saved.delete(row.id); else saved.add(row.id);
      try { localStorage.setItem(key, JSON.stringify([...saved])); } catch {}
      render();
      $(row.id).querySelector('details').open = true;
      [...cards.querySelectorAll('button')].find(button => button.getAttribute('aria-label').endsWith(' · ' + row.short))?.focus();
    };
    const actions = element('div', undefined, 'ag16-actions ag16-space');
    actions.append(link('Расмий сайт', row.site, 'ag16-btn'), bookmark);
    content.append(actions, element('p', t('Даярдануу үчүн машыгуу','Тренировки для подготовки'), 'ag16-space ag16-muted'),
      practices(field.value ? [field.value] : row.fields));
    panel.append(content);
    return panel;
  }
  function compare() {
    const rows = universities.filter(row => saved.has(row.id));
    $('universityCompare').hidden = !rows.length;
    const table = element('table', undefined, 'ag16-university-table');
    const header = table.createTHead().insertRow();
    for (const text of ['Университет', 'Шаар', 'Багыттар', 'Кабыл алуу']) {
      const heading = element('th', text);
      heading.scope = 'col';
      header.append(heading);
    }
    const body = table.createTBody();
    for (const row of rows) {
      const record = body.insertRow();
      record.insertCell().textContent = row.short;
      record.insertCell().textContent = row.city;
      record.insertCell().textContent = row.fields.map(id => fields[id].name).join(', ');
      record.insertCell().append(link('Расмий сайт', row.site));
    }
    $('universityTable').replaceChildren(table);
  }
  function render() {
    const query = filter.value.trim().toLocaleLowerCase();
    const list = universities.filter(row => (!city.value || row.city === city.value) &&
      (!field.value || row.fields.includes(field.value)) && (!$('universitySaved').checked || saved.has(row.id)) &&
      (row.name + ' ' + row.short + ' ' + row.city + ' ' + row.fields.map(id => fields[id].name).join(' ')).toLocaleLowerCase().includes(query));
    cards.replaceChildren(...list.map(card));
    $('universityCount').textContent = list.length ? list.length + ' окуу жай · ' + saved.size + ' сакталды' : 'Тандоого туура келген окуу жай жок.';
    compare();
  }
  filter.oninput = render;
  city.onchange = field.onchange = $('universitySaved').onchange = render;
  const selected = universities.find(row => '#' + row.id === location.hash);
  if (selected) filter.value = selected.short;
  render();
  if (selected) {
    const panel = $(selected.id);
    panel.querySelector('details').open = true;
    panel.scrollIntoView();
  }
})();
