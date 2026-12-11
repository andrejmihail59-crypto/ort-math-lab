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
  const byId = new Map(universities.map(row => [row.id,row]));
  const detail = $('universityDetail'), directory = $('universityDirectory');
  const detailsFields = [
    ['registry','Мамлекеттик реестр','Государственный реестр'], ['overview','Жалпы маалымат','Общие сведения'], ['type','Университеттин түрү','Вид вуза'],
    ['institutes','Институттар','Институты'], ['faculties','Факультеттер','Факультеты'],
    ['departments','Кафедралар','Кафедры'], ['duration','Окуу мөөнөтү','Продолжительность'],
    ['tests','Предметтик тесттер','Предметные тесты'], ['threshold','Босого балл','Пороговый балл'],
    ['tuition','Контракт','Стоимость контракта'], ['grants','Гранттык орундар','Гранты'],
    ['housing','Жатакана','Общежитие'], ['requirements','Кабыл алуу шарттары','Условия приёма'],
    ['documents','Документтер','Документы'], ['contacts','Кабыл алуу комиссиясы','Приёмная комиссия']
  ];
  function verified(row, field) {
    const datum = row.admissions?.[field];
    if (!datum || datum.value === undefined || !Number.isInteger(datum.year) ||
        !/^\d{4}-\d{2}-\d{2}$/.test(datum.reviewedAt || '') || !/^https:\/\//i.test(datum.source || '')) return null;
    return datum;
  }
  const institution=$('universityInstitution'), tuition=$('universityTuition'), grant=$('universityGrant');
  institution.append(new Option(t('Бардык университеттер','Все университеты'), ''),
    ...universities.map(row=>new Option(row.short, row.id)));
  const localPrices = row => [row,...(row.programs||[])].flatMap(item=>{
    const data=verified(item,'tuition');
    return data?.unit==='KGS' && Number.isFinite(data.value) ? [data.value] : [];
  });
  $('universityTuitionFilter').hidden = !universities.some(row=>localPrices(row).length);
  $('universityGrantFilter').hidden = !universities.some(row=>typeof verified(row,'grants')?.value === 'number');
  let saved = new Set();
  try { saved = new Set(JSON.parse(localStorage.getItem(key) || '[]')); } catch {}
  const cards = $('universityCards'), filter = $('universityQuery'), city = $('universityCity'), field = $('universityField');
  city.append(new Option(t('Бардык шаарлар','Все города'), ''), ...[...new Set(universities.map(row => row.city).filter(Boolean))].map(value => new Option(value, value)));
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
  const route = row => 'university.html?id='+encodeURIComponent(row.id);
  function bookmarkFor(row, onChange) {
    const label = () => saved.has(row.id) ? t('Тизмеден алуу','Убрать из сравнения') : t('Салыштырууга сактоо','Сохранить для сравнения');
    const button = element('button', label(), 'ag16-btn ag16-plain');
    button.type = 'button';
    function paint() {
      button.setAttribute('aria-pressed', String(saved.has(row.id)));
      button.textContent=label();
      button.setAttribute('aria-label', label()+' · '+row.short);
    }
    button.onclick = () => {
      if (saved.has(row.id)) saved.delete(row.id); else saved.add(row.id);
      try { localStorage.setItem(key, JSON.stringify([...saved])); } catch {}
      paint();
      onChange?.();
    };
    paint();
    return button;
  }
  function card(row) {
    const panel = element('article', undefined, 'ag16-panel ag-university-card');
    panel.id = row.id;
    const header = link('', route(row), 'ag-university-title');
    header.append(element('span', row.short, 'ag-university-mark'), element('strong',row.name),
      element('small',row.city, 'ag16-muted'));
    const actions=element('div',undefined,'ag16-actions');
    actions.append(link(t('Маалыматты ачуу','Открыть карточку'),route(row),'ag16-btn'), bookmarkFor(row,compare));
    panel.append(header, element('p', row.fields.map(id => fields[id].name).join(' · '), 'ag16-muted'), actions);
    return panel;
  }
  function datumText(datum) {
    const value=Array.isArray(datum.value) ? t(...datum.value) : String(datum.value);
    const unit=datum.unit==='KGS' ? t('сом','сом') : datum.unit==='USD' ? 'USD' : '';
    return [value,unit, ...(datum.qualifier ? ['·',t(...datum.qualifier)] : [])].filter(Boolean).join(' ');
  }
  function officialLink(row) {
    const site=row.site||row.registry||window.AGARTUU_UNIVERSITY_REGISTER;
    return link(row.site ? t('Расмий сайт','Официальный сайт') : t('Мамлекеттик реестр','Государственный реестр'),site,'ag16-btn ag16-plain');
  }
  function facts(row, all=true) {
    const list=element('dl',undefined,'ag-admission-list');
    for (const [key,ky,ru] of detailsFields) {
      const datum=verified(row,key);
      if (!datum && !all) continue;
      const description=element('dd',datum?datumText(datum):t('Ырастала элек','Не подтверждено'));
      if (datum) {
        const source=link(datum.year+' · '+datum.reviewedAt,datum.source);
        description.append(document.createElement('br'),source);
      }
      list.append(element('dt',t(ky,ru)),description);
    }
    return list;
  }
  function showUniversity(row) {
    $('universityHeading').hidden=true;
    directory.hidden=true;
    detail.hidden=false;
    const section=element('article',undefined,'ag16-panel ag-university-page');
    const heading=element('header',undefined,'ag-study-header');
    heading.append(element('span',row.short,'ag-university-mark'),element('h1',row.name),element('p',row.city));
    const actions=element('div',undefined,'ag16-actions');
    actions.append(link(t('Бардык университеттер','Все университеты'),'university.html','ag16-btn ag16-plain'),
      officialLink(row),bookmarkFor(row));
    section.append(heading,actions,element('h2',t('Кабыл алуу маалыматы','Информация о приёме')),facts(row));
    if (row.units?.length) {
      const units=element('section',undefined,'ag-university-units');
      units.append(element('h2',t('Факультеттер жана институттар','Факультеты и институты')));
      for (const unit of row.units) {
        const entry=element('details',undefined,'ag-university-details');
        entry.append(element('summary',unit.name),link(t('Расмий маалымат','Официальная информация'),unit.source));
        units.append(entry);
      }
      section.append(units);
    }
    const programs=(row.programs||[]).filter(program=>program.name);
    if (programs.length) {
      section.append(element('h2',t('Адистиктер','Специальности')));
      for (const program of programs) {
        const entry=element('details',undefined,'ag-university-details');
        entry.append(element('summary',program.name),facts(program,false));
        section.append(entry);
      }
    }
    if (row.registryPrograms?.length) {
      const box=element('details',undefined,'ag-university-details');
      box.append(element('summary',t('2025-жылкы реестрдеги программалар','Программы из реестра 2025 года') + ' · ' + row.registryPrograms.length));
      box.append(element('p',t('Бул жерде аккредитациянын жазуулары көрсөтүлгөн. Кабыл алуу мөөнөтүн окуу жайдан текшериңиз.',
        'Здесь приведены записи об аккредитации. Сроки приёма уточняйте в вузе.'),'ag16-muted'));
      for (const program of row.registryPrograms) {
        const entry=element('details',undefined,'ag-university-details');
        entry.append(element('summary',program.code+' · '+program.name));
        if(program.campus)entry.append(element('p',program.campus));
        if(program.place)entry.append(element('p',program.place));
        if(program.decision)entry.append(element('p',t('Аккредитациялоо чечими','Решение об аккредитации')+' · '+program.decision));
        if(program.expires)entry.append(element('p',t('Реестрдеги жарактуулук мөөнөтү','Срок действия в реестре')+' · '+program.expires));
        entry.append(link(t('Булак','Источник')+' · '+program.year+' · '+program.reviewedAt,program.source));
        box.append(entry);
      }
      section.append(box);
    }
    if(row.fields.length)section.append(element('h2',t('Предметтик машыгуу','Предметная подготовка')),practices(row.fields));
    detail.replaceChildren(section);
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
      record.insertCell().append(officialLink(row));
    }
    $('universityTable').replaceChildren(table);
  }
  function render() {
    const query = filter.value.trim().toLocaleLowerCase();
    const list = universities.filter(row => (!city.value || row.city === city.value) &&
      (!field.value || row.fields.includes(field.value)) && (!institution.value || institution.value === row.id) &&
      (!tuition.value || localPrices(row).some(price=>price <= Number(tuition.value))) &&
      (!grant.checked || verified(row,'grants')?.value > 0) && (!$('universitySaved').checked || saved.has(row.id)) &&
      [row.name,row.short,row.city,...row.fields.map(id=>fields[id].name),
        ...(row.programs||[]).map(item=>item.name),...(row.registryPrograms||[]).map(item=>item.code+' '+item.name)]
        .join(' ').toLocaleLowerCase().includes(query));
    cards.replaceChildren(...list.map(card));
    $('universityCount').textContent = list.length ?t(list.length + ' окуу жай · ' + saved.size + ' сакталды', list.length + ' организаций · сохранено ' + saved.size) : t('Тандоого туура келген окуу жай жок.','Подходящих организаций нет.');
    compare();
  }
  filter.oninput = tuition.oninput = render;
  city.onchange = field.onchange = institution.onchange = grant.onchange = $('universitySaved').onchange = render;
  const requested = new URLSearchParams(location.search).get('id') || location.hash.slice(1);
  if (byId.has(requested)) showUniversity(byId.get(requested));
  else render();
})();
