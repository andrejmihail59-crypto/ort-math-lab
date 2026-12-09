(() => {
  'use strict';
  const root = document.getElementById('roomContent');
  const status = document.getElementById('roomStatus');
  const params = new URLSearchParams(location.search);
  let account;
  const el = (tag, text, className) => {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    if (className) node.className = className;
    return node;
  };
  const card = (parent, title) => {
    const node = el('section', undefined, 'ag16-panel');
    node.append(el('h2', title));
    parent.append(node);
    return node;
  };
  const button = (parent, title, fn, primary = false) => {
    const node = el('button', title, 'ag16-btn' + (primary ? '' : ' ag16-plain'));
    node.type = 'button';
    node.onclick = async () => {
      node.disabled = true;
      try { await fn(); }
      catch (error) { status.textContent = error.message; }
      finally { node.disabled = false; }
    };
    parent.append(node);
    return node;
  };
  function field(form, title, type = 'text', initial = '') {
    const label = el('label', title);
    const control = el(type === 'textarea' ? 'textarea' : 'input');
    if (type !== 'textarea') control.type = type;
    control.value = initial;
    label.append(control);
    form.append(label);
    return control;
  }
  function form(parent) {
    const fields = el('div', undefined, 'ag16-form ag16-space');
    parent.append(fields);
    return fields;
  }
  function details(parent, title) {
    const section = el('details', undefined, 'ag16-space');
    section.append(el('summary', title));
    parent.append(section);
    return section;
  }
  async function api(path, body) {
    const response = await fetch('/api/account/' + path, {
      cache: 'no-store', ...(body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {})
    });
    const data = await response.json();
    if (!response.ok) throw Error(data.error || 'Сервер жеткиликсиз.');
    return data;
  }
  async function update(body) {
    await api('classroom', body);
    await load();
    status.textContent = 'Өзгөртүү сакталды.';
  }
  function download(name, data, type) {
    const url = URL.createObjectURL(new Blob([data], { type }));
    const link = el('a');
    link.href = url;
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  function csv(title, rows) {
    const cell = value => {
      let string = String(value ?? '');
      if (/^[\s]*[=+@-]/.test(string) || /^[\r\n\t]/.test(string)) string = "'" + string;
      return '"' + string.replaceAll('"', '""') + '"';
    };
    download(title, '\uFEFF' + rows.map(row => row.map(cell).join(',')).join('\r\n'), 'text/csv;charset=utf-8');
  }
  function excel(rows) {
    const encode = value => String(value ?? '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')
      .replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
    const xml = rows.map(row => '<Row>' + row.map(value =>
      '<Cell><Data ss:Type="' + (typeof value === 'number' ? 'Number' : 'String') + '">' + encode(value) + '</Data></Cell>'
    ).join('') + '</Row>').join('');
    download('AGARTUU-classroom.xml', '<?xml version="1.0"?><?mso-application progid="Excel.Sheet"?>' +
      '<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">' +
      '<Worksheet ss:Name="AGARTUU"><Table>' + xml + '</Table></Worksheet></Workbook>', 'application/vnd.ms-excel');
  }
  function printReport(name, rows) {
    const report = el('section', undefined, 'ag16-print-report');
    report.append(el('h1', 'AGARTUU · ' + name));
    const table = el('table');
    for (const row of rows) {
      const line = el('tr');
      for (const cell of row) line.append(el('td', String(cell ?? '')));
      table.append(line);
    }
    report.append(table);
    document.body.append(report);
    const cleanup = () => report.remove();
    window.addEventListener('afterprint', cleanup, { once: true });
    window.print();
  }
  function invite(parent, link, code) {
    const url = new URL(link, location.href).href;
    parent.append(el('p', 'Код: ' + code));
    const anchor = el('a', 'Кошулуу шилтемеси');
    anchor.href = url;
    parent.append(anchor);
    button(parent, 'QR кодду ачуу', async () => {
      const response = await fetch('/api/qr?text=' + encodeURIComponent(url));
      if (!response.ok) throw Error('QR код жүктөлгөн жок.');
      const payload = await response.json();
      const old = parent.querySelector('img');
      const image = old || el('img', undefined, 'ag16-invite-qr');
      image.src = payload.dataUrl;
      image.alt = 'Төмөнкү код үчүн QR: ' + code;
      if (!old) parent.append(image);
    });
  }
  function attendance(parent, group, owner) {
    const pane = details(parent, 'Сабакка катышуу');
    const enter = form(pane);
    if (owner) {
      const title = field(enter, 'Сабактын аталышы');
      button(enter, '15 мүнөттүк QR катышууну ачуу', () => update({ action: 'attendance-open', id: group.id, title: title.value }));
    } else {
      const code = field(enter, 'Катышуу коду', 'text', params.get('group') === group.id ? params.get('attendance') || '' : '');
      button(enter, 'Катыштым', () => update({ action: 'attendance-mark', id: group.id, code: code.value }), true);
      if (code.value) pane.open = true;
    }
    for (const session of (group.attendance || []).slice().reverse()) {
      const block = details(pane, session.title + (session.marked ? ' · Катыштың' : ''));
      if (session.code) invite(block, 'classroom13.html?group=' + encodeURIComponent(group.id) + '&attendance=' + encodeURIComponent(session.code), session.code);
      if (owner) block.append(el('p', session.attendees.length ? session.attendees.join(', ') : 'Катышуу белгилене элек.'));
    }
  }
  function assignments(parent, group, owner) {
    const pane = details(parent, 'Үй тапшырмалары');
    if (owner) {
      const fields = form(pane);
      const title = field(fields, 'Тапшырманын аталышы');
      const instructions = field(fields, 'Шарттары', 'textarea');
      const due = field(fields, 'Мөөнөтү', 'date');
      button(fields, 'Тапшырма берүү', () => update({ action: 'assignment-create', id: group.id, title: title.value, instructions: instructions.value, due: due.value }));
    }
    for (const task of (group.assignments || []).slice().reverse()) {
      const block = details(pane, task.title);
      block.append(el('p', task.instructions));
      if (task.due) block.append(el('p', 'Мөөнөтү: ' + task.due));
      if (owner) {
        if (!task.submissions.length) block.append(el('p', 'Жооп жөнөтүлө элек.', 'ag16-muted'));
        for (const submission of task.submissions) {
          const review = details(block, submission.memberId + (submission.reviewedAt ? ' · ' + submission.score + '/100' : ''));
          review.append(el('p', submission.answer));
          const fields = form(review);
          const score = field(fields, 'Балл / 100', 'number', submission.score ?? '');
          score.min = 0;
          score.max = 100;
          const feedback = field(fields, 'Пикир', 'textarea', submission.feedback || '');
          button(fields, 'Текшерүүнү сактоо', () => {
            if (!score.value) throw Error('Баллды киргиз.');
            return update({ action: 'assignment-review', id: group.id, task: task.id, submission: submission.id, score: Number(score.value), feedback: feedback.value });
          });
        }
      } else if (task.mySubmission?.reviewedAt) {
        block.append(el('p', 'Балл: ' + task.mySubmission.score + '/100'), el('p', task.mySubmission.feedback || ''), el('p', task.mySubmission.answer));
      } else {
        const fields = form(block);
        const answer = field(fields, 'Жооп', 'textarea', task.mySubmission?.answer || '');
        button(fields, task.mySubmission ? 'Жоопту жаңыртуу' : 'Жооп жөнөтүү', () => update({
          action: 'assignment-submit', id: group.id, task: task.id, answer: answer.value
        }));
      }
    }
  }
  function groupCard(grid, group, teacher) {
    const node = card(grid, group.name);
    node.dataset.name = group.name.toLocaleLowerCase();
    const owner = teacher && group.owned;
    if (owner) {
      const members = group.members || [];
      const grades = members.map(member => member.average).filter(Number.isFinite);
      node.append(el('p', `${members.length} окуучу · Орточо балл: ${grades.length ? Math.round(grades.reduce((sum, score) => sum + score, 0) / grades.length) : '—'}`));
      const access = details(node, 'Окуучу кошуу');
      invite(access, 'classroom13.html?join=' + encodeURIComponent(group.code), group.code);
      const journal = details(node, 'Электрондук журнал');
      if (!members.length) journal.append(el('p', 'Группага окуучу кошула элек.', 'ag16-muted'));
      for (const member of members) {
        const progress = details(journal, `${member.alias} · ${member.count} тест · Мыктысы ${member.best ?? '—'}`);
        for (const row of member.progress) progress.append(el('p', `${row.day} · ${row.score} / 245`));
      }
      const paper = details(journal, 'AGARTUU Scan жыйынтыктары');
      for (const record of group.paperGrades || []) {
        paper.append(el('p', `${record.alias} · ${record.title} · ${record.correct}/${record.total} · ${record.percent}%`));
      }
      if (!(group.paperGrades || []).length) paper.append(el('p', 'Сакталган кагаз тест жок.'));
      const report = [
        ['Окуучу', 'Тесттер', 'Акыркы балл', 'Мыкты балл', 'Орточо балл'],
        ...members.map(member => [member.alias, member.count, member.last, member.best, member.average]),
        [],
        ['Сабак', 'Катышкандар'],
        ...(group.attendance || []).map(session => [session.title, session.attendees.join(', ')]),
        [],
        ['Тапшырма', 'Окуучу', 'Балл'],
        ...(group.assignments || []).flatMap(task => task.submissions.map(row => [task.title, row.memberId, row.score])),
        [],
        ['Кагаз тести', 'Окуучу', 'Туура', 'Жоопсуз', 'Жалпы', 'Пайыз'],
        ...(group.paperGrades || []).map(row => [row.title, row.alias, row.correct, row.unanswered, row.total, row.percent])
      ];
      button(journal, 'Журналды CSV кылып жүктөө', () => csv('AGARTUU-classroom.csv', report));
      button(journal, 'Excel отчетун жүктөө', () => excel(report));
      button(journal, 'PDF катары басып чыгаруу', () => printReport(group.name, report));
      const rename = details(node, 'Группанын атын өзгөртүү');
      const fields = form(rename);
      const name = field(fields, 'Жаңы аты', 'text', group.name);
      button(fields, 'Атын сактоо', () => update({ action: 'rename', id: group.id, name: name.value }));
      button(fields, 'Группаны өчүрүү', () => {
        if (confirm('Группа жана ага тиешелүү журнал өчүрүлөт. Улантасыңбы?')) return update({ action: 'delete-group', id: group.id });
      });
    }
    if (!owner && group.paperGrades?.length) {
      const paper = details(node, 'Менин кагаз тесттерим');
      for (const record of group.paperGrades) paper.append(el('p', `${record.title} · ${record.correct}/${record.total} · ${record.percent}%`));
    }
    attendance(node, group, owner);
    assignments(node, group, owner);
    if (!group.owned) button(node, 'Группадан чыгуу', () => update({ action: 'leave', id: group.id }));
  }
  async function load() {
    account = await window.AGARTUU16.account;
    if (!account.email) {
      root.replaceChildren();
      status.textContent = 'Группага кошулуу үчүн аккаунтка кир.';
      const link = el('a', 'Аккаунтка кирүү', 'ag16-btn');
      link.href = 'login14.html?next=' + encodeURIComponent(location.pathname + location.search);
      root.append(link);
      return;
    }
    const data = await api('classroom');
    status.textContent = '';
    root.replaceChildren();
    const teacher = ['teacher', 'admin'].includes(account.viewMode || data.role);
    const controls = card(root, 'Менин группаларым');
    const filter = field(form(controls), 'Группа издөө', 'search');
    const grid = el('div', undefined, 'ag16-group-grid');
    root.append(grid);
    for (const group of data.groups) groupCard(grid, group, teacher);
    if (!data.groups.length) grid.append(el('p', 'Группа жок.', 'ag16-empty'));
    filter.oninput = () => {
      [...grid.querySelectorAll('[data-name]')].forEach(node => { node.hidden = !node.dataset.name.includes(filter.value.trim().toLocaleLowerCase()); });
    };
    if (teacher) {
      const fields = form(details(controls, 'Жаңы группа түзүү'));
      const name = field(fields, 'Группанын аты');
      button(fields, 'Группа түзүү', () => update({ action: 'create', name: name.value }), true);
    }
    const join = form(card(root, 'Код менен группага кошулуу'));
    const code = field(join, 'Мугалим берген код', 'text', params.get('join') || '');
    const alias = field(join, 'Псевдоним');
    const consent = field(join, 'Мугалимге машыгуу баллдарымды көрсөтүүгө макулмун', 'checkbox');
    button(join, 'Кошулуу', () => update({ action: 'join', code: code.value, alias: alias.value, consent: consent.checked }), true);
    const rank = card(root, 'Жалпы рейтинг');
    const fields = form(rank);
    const rankAlias = field(fields, 'Рейтингдеги псевдоним', 'text', data.alias);
    const enabled = field(fields, 'Рейтингге катышам', 'checkbox');
    enabled.checked = data.rankingEnabled;
    button(fields, 'Рейтинг жөндөөсүн сактоо', () => update({ action: 'ranking', alias: rankAlias.value, enabled: enabled.checked }));
    data.ranking.forEach(row => rank.append(el('p', `${row.rank}. ${row.alias} · ${row.best}/245`)));
    if (data.role === 'admin' || data.role === 'student') {
      const link = el('a', data.role === 'admin' ? 'Башкаруу панелин ачуу' : 'Мугалим болууга өтүнмө', 'ag16-btn');
      link.href = data.role === 'admin' ? 'admin16.html' : 'account.html#teacherApplication';
      controls.append(link);
    }
  }
  load().catch(error => { status.textContent = error.message; });
})();
