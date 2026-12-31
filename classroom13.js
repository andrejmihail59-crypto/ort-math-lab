(() => {
  'use strict';
  const root = document.getElementById('roomContent');
  const status = document.getElementById('roomStatus');
  const params = new URLSearchParams(location.search);
  const t = (ky,ru) => window.AGARTUU16.t(ky,ru);
  let account;
  function modal(title, build) {
    const dialog=el('dialog',undefined,'ag-profile-dialog');
    dialog.setAttribute('aria-label',title);
    const heading=el('header');
    heading.append(el('h2',title));
    button(heading,t('Жабуу','Закрыть'),()=>dialog.close());
    dialog.append(heading);
    build(dialog);
    const feedback=el('p');
    feedback.setAttribute('role','status');
    dialog.append(feedback);
    root.append(dialog);
    dialog.addEventListener('close',()=>dialog.remove(),{once:true});
    dialog.showModal();
  }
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
      const feedback = node.closest('dialog')?.querySelector(':scope > [role="status"]') || status;
      node.disabled = true;
      try { await fn(); }
      catch (error) { feedback.textContent = error.message; }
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
    if (!response.ok) throw Error(data.error || t('Сервер жеткиликсиз.','Сервер недоступен.'));
    return data;
  }
  async function update(body) {
    await api('classroom', body);
    await load();
    status.textContent = t('Өзгөртүү сакталды.','Изменения сохранены.');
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
    const anchor = el('a', t('Кошулуу шилтемеси','Ссылка для вступления'));
    anchor.href = url;
    parent.append(anchor);
    button(parent, t('QR кодду ачуу','Открыть QR-код'), async () => {
      const response = await fetch('/api/qr?text=' + encodeURIComponent(url));
      if (!response.ok) throw Error(t('QR код жүктөлгөн жок.','Не удалось загрузить QR-код.'));
      const payload = await response.json();
      const old = parent.querySelector('img');
      const image = old || el('img', undefined, 'ag16-invite-qr');
      image.src = payload.dataUrl;
      image.alt = t('Төмөнкү код үчүн QR: ','QR-код для ') + code;
      if (!old) parent.append(image);
    });
  }
  function attendance(parent, group, owner) {
    const pane = details(parent, t('Сабакка катышуу','Посещаемость'));
    const enter = form(pane);
    if (group.archivedAt) enter.hidden=true;
    else if (owner) {
      const title = field(enter, t('Сабактын аталышы','Название занятия'));
      button(enter, t('15 мүнөттүк QR катышууну ачуу','Открыть отметку по QR-коду на 15 минут'), () => update({ action: 'attendance-open', id: group.id, title: title.value }));
    } else {
      const code = field(enter, t('Катышуу коду','Код посещаемости'), 'text', params.get('group') === group.id ? params.get('attendance') || '' : '');
      button(enter, t('Катыштым','Отметиться'), () => update({ action: 'attendance-mark', id: group.id, code: code.value }), true);
      if (code.value) pane.open = true;
    }
    for (const session of (group.attendance || []).slice().reverse()) {
      const block = details(pane, session.title + (session.marked ? t(' · Катыштың',' · Присутствие отмечено') : ''));
      if (session.code) invite(block, 'classroom13.html?group=' + encodeURIComponent(group.id) + '&attendance=' + encodeURIComponent(session.code), session.code);
      if (owner) block.append(el('p', session.attendees.length ? session.attendees.join(', ') : t('Катышуу белгилене элек.','Отметок пока нет.')));
    }
  }
  function assignments(parent, group, owner) {
    const pane = details(parent, t('Үй тапшырмалары','Домашние задания'));
    if (owner && !group.archivedAt) {
      const bank=el('a',t('Суроолор банкынан тапшырма берүү','Назначить из банка вопросов'),'ag16-btn ag16-plain');
      bank.href='question-bank17.html?group='+encodeURIComponent(group.id);
      pane.append(bank);
      const supplemental=details(pane,t('Тексттик тапшырма','Текстовое задание'));
      const fields = form(supplemental);
      const title = field(fields, t('Тапшырманын аталышы','Название задания'));
      const instructions = field(fields, t('Шарттары','Условие'), 'textarea');
      const due = field(fields, t('Мөөнөтү','Срок сдачи'), 'date');
      button(fields, t('Тапшырма берүү','Выдать задание'), () => update({ action: 'assignment-create', id: group.id, title: title.value, instructions: instructions.value, due: due.value }));
    }
    for (const task of (group.assignments || []).slice().reverse()) {
      const block = details(pane, task.title);
      block.append(el('p', task.instructions));
      if(task.shareId){
        const link=el('a',t('Тестти ачуу','Открыть тест'),'ag16-btn');
        link.href='online-test.html?test='+encodeURIComponent(task.shareId);
        block.append(link);
      }
      if (task.due) block.append(el('p', t('Мөөнөтү: ','Срок сдачи: ') + task.due));
      if (owner) {
        if (!task.submissions.length) block.append(el('p', t('Жооп жөнөтүлө элек.','Ответов пока нет.'), 'ag16-muted'));
        for (const submission of task.submissions) {
          const review = details(block, submission.memberId + (submission.reviewedAt ? ' · ' + submission.score + '/100' : ''));
          review.append(el('p', submission.answer));
          if(group.archivedAt)continue;
          const fields = form(review);
          const score = field(fields, 'Балл / 100', 'number', submission.score ?? '');
          score.min = 0;
          score.max = 100;
          const feedback = field(fields, t('Пикир','Комментарий'), 'textarea', submission.feedback || '');
          button(fields, t('Текшерүүнү сактоо','Сохранить оценку'), () => {
            if (!score.value) throw Error(t('Баллды киргиз.','Введите балл.'));
            return update({ action: 'assignment-review', id: group.id, task: task.id, submission: submission.id, score: Number(score.value), feedback: feedback.value });
          });
        }
      } else if (task.mySubmission?.reviewedAt) {
        block.append(el('p', 'Балл: ' + task.mySubmission.score + '/100'), el('p', task.mySubmission.feedback || ''), el('p', task.mySubmission.answer));
      } else if (!group.archivedAt) {
        const fields = form(block);
        const answer = field(fields, t('Жооп','Ответ'), 'textarea', task.mySubmission?.answer || '');
        button(fields, task.mySubmission ? t('Жоопту жаңыртуу','Обновить ответ') : t('Жооп жөнөтүү','Отправить ответ'), () => update({
          action: 'assignment-submit', id: group.id, task: task.id, answer: answer.value
        }));
      }
    }
  }
  function groupCard(grid, group, teacher) {
    const node = card(grid, group.name);
    node.classList.add('ag-classroom-detail');
    node.dataset.name = group.name.toLocaleLowerCase();
    const back=el('a',t('Бардык группалар','Все группы'),'ag16-btn ag16-plain');
    back.href='classroom13.html';
    node.append(back);
    if(group.teacherName)node.append(el('p',t('Мугалим','Учитель')+' · '+group.teacherName));
    if(group.archivedAt)node.append(el('p',t('Архивдеги группа','Архивная группа'),'ag16-muted'));
    const owner = teacher && group.owned;
    if (owner) {
      const members = group.members || [];
      const grades = members.map(member => member.average).filter(Number.isFinite);
      node.append(el('p', `${t(members.length+' окуучу','Учеников: '+members.length)} · ${t('Орточо балл','Средний балл')}: ${grades.length ? Math.round(grades.reduce((sum, score) => sum + score, 0) / grades.length) : '—'}`));
      const access = details(node, t('Окуучу кошуу','Добавить ученика'));
      if(!group.archivedAt)invite(access, 'classroom13.html?join=' + encodeURIComponent(group.code), group.code);
      else access.hidden=true;
      const journal = details(node, t('Электрондук журнал','Электронный журнал'));
      if (!members.length) journal.append(el('p', t('Группага окуучу кошула элек.','В группе пока нет учеников.'), 'ag16-muted'));
      for (const member of members) {
        const progress = details(journal, `${member.alias} · ${t(member.count+' тест','Тестов: '+member.count)} · ${t('Мыктысы','Лучший балл')} ${member.best ?? '—'}`);
        for (const row of member.progress) progress.append(el('p', `${row.day} · ${row.score} / 245`));
      }
      const paper = details(journal, t('AGARTUU Scan жыйынтыктары','Результаты AGARTUU Scan'));
      for (const record of group.paperGrades || []) {
        paper.append(el('p', `${record.alias} · ${record.title} · ${record.correct}/${record.total} · ${record.percent}%`));
      }
      if (!(group.paperGrades || []).length) paper.append(el('p', t('Сакталган кагаз тест жок.','Нет сохранённых бумажных тестов.')));
      const report = [
        [t('Окуучу','Ученик'), t('Тесттер','Тесты'), t('Акыркы балл','Последний балл'), t('Мыкты балл','Лучший балл'), t('Орточо балл','Средний балл')],
        ...members.map(member => [member.alias, member.count, member.last, member.best, member.average]),
        [],
        [t('Сабак','Занятие'), t('Катышкандар','Присутствовали')],
        ...(group.attendance || []).map(session => [session.title, session.attendees.join(', ')]),
        [],
        [t('Тапшырма','Задание'), t('Окуучу','Ученик'), 'Балл'],
        ...(group.assignments || []).flatMap(task => task.submissions.map(row => [task.title, row.memberId, row.score])),
        [],
        [t('Кагаз тести','Бумажный тест'), t('Окуучу','Ученик'), t('Туура','Верно'), t('Жоопсуз','Без ответа'), t('Жалпы','Всего'), t('Пайыз','Процент')],
        ...(group.paperGrades || []).map(row => [row.title, row.alias, row.correct, row.unanswered, row.total, row.percent])
      ];
      const downloads=el('div',undefined,'ag-journal-downloads');
      journal.append(downloads);
      button(downloads, t('Журналды CSV кылып жүктөө','Скачать журнал в CSV'), () => csv('AGARTUU-classroom.csv', report));
      button(downloads, t('Excel отчетун жүктөө','Скачать отчёт Excel'), () => excel(report));
      button(downloads, t('PDF катары басып чыгаруу','Распечатать в PDF'), () => printReport(group.name, report));
      const rename = details(node, t('Группанын атын өзгөртүү','Переименовать группу'));
      if(!group.archivedAt){
        const fields = form(rename);
        const name = field(fields, t('Жаңы аты','Новое название'), 'text', group.name);
        button(fields, t('Атын сактоо','Сохранить название'), () => update({ action: 'rename', id: group.id, name: name.value }));
      }
      const action=group.archivedAt?t('Архивден чыгаруу','Восстановить из архива'):t('Архивге өткөрүү','Перенести в архив');
      button(rename,action,()=>{
        if(confirm(action+'?'))return update({action:'archive-group',id:group.id,archived:!group.archivedAt});
      });
    }
    if (!owner && group.paperGrades?.length) {
      const paper = details(node, t('Менин кагаз тесттерим','Мои бумажные тесты'));
      for (const record of group.paperGrades) paper.append(el('p', `${record.title} · ${record.correct}/${record.total} · ${record.percent}%`));
    }
    attendance(node, group, owner);
    assignments(node, group, owner);
    if (!group.owned) button(node, t('Группадан чыгуу','Выйти из группы'), () => update({ action: 'leave', id: group.id }));
  }
  async function load() {
    account = await window.AGARTUU16.account;
    if (!account.email) {
      root.replaceChildren();
      status.textContent = t('Группага кошулуу үчүн аккаунтка кир.','Войдите в аккаунт, чтобы вступить в группу.');
      const link = el('a', t('Аккаунтка кирүү','Войти в аккаунт'), 'ag16-btn');
      link.href = 'login14.html?next=' + encodeURIComponent(location.pathname + location.search);
      root.append(link);
      return;
    }
    const data = await api('classroom');
    status.textContent = '';
    root.replaceChildren();
    const teacher = ['teacher', 'admin'].includes(account.viewMode || data.role);
    const groups=teacher?data.groups.filter(group=>group.owned):data.groups.filter(group=>!group.owned);
    const picked=(teacher?data.groups:groups).find(group=>group.id===params.get('group'));
    if (picked) { groupCard(root,picked,teacher); return; }
    const controls=card(root,t('Менин группаларым','Мои группы'));
    controls.classList.add('ag-classroom-board');
    const actions=el('div',undefined,'ag16-actions');
    controls.append(actions);
    const people=new Map(groups.filter(group=>!group.archivedAt).flatMap(group=>(group.members||[]).map(member=>[member.id,member])));
    const scores=[...people.values()].map(member=>member.average).filter(Number.isFinite);
    if(teacher){
      const metrics=el('div',undefined,'ag-classroom-metrics');
      for(const [label,value] of [[t('Группалар','Группы'),groups.filter(group=>!group.archivedAt).length],
        [t('Окуучулар','Ученики'),people.size],[t('Орточо балл','Средний балл'),scores.length?Math.round(scores.reduce((a,b)=>a+b,0)/scores.length):'—']]){
        const panel=el('div');panel.append(el('strong',String(value)),el('span',label));metrics.append(panel);
      }
      controls.append(metrics);
      button(actions,t('Жаңы группа түзүү','Создать новую группу'),()=>modal(t('Жаңы группа түзүү','Создать новую группу'),dialog=>{
        const fields=form(dialog), name=field(fields,t('Группанын аты','Название группы'));
        button(fields,t('Группа түзүү','Создать группу'),()=>update({action:'create',name:name.value}),true);
      }),true);
    }
    function joinDialog(){
      modal(t('Группага кошулуу','Вступить в группу'), dialog=>{
        const join=form(dialog);
        const code=field(join,t('Мугалим берген код','Код от учителя'),'text',params.get('join')||'');
        const alias=field(join,'Псевдоним','text',account.profile?.name?.split(/\s+/)[0]||'');
        const consent=field(join,t('Мугалимге машыгуу баллдарымды көрсөтүүгө макулмун','Разрешаю учителю видеть мои результаты тренировок'),'checkbox');
        window.AGARTUU_SCAN_INVITE?.mount(join,{path:'/classroom13.html',key:'join',pattern:/^[A-Z0-9]{5,20}$/i,
          onCode(value){code.value=value;consent.focus();}});
        button(join,t('Кошулуу','Вступить'),async()=>{
          await api('classroom',{action:'join',code:code.value,alias:alias.value,consent:consent.checked});
          history.replaceState(null,'','classroom13.html');
          params.delete('join');
          await load();
          status.textContent=t('Группа кошулду.','Вы вступили в группу.');
        },true);
      });
    }
    button(actions,t('Код же QR менен кошулуу','Вступить по коду или QR'),joinDialog);
    const grid=el('div',undefined,'ag16-group-grid');
    grid.id='groupResults';
    root.append(grid);
    for(const group of groups){
      const panel=card(grid,group.name);
      panel.classList.add('ag-classroom-group');
      if(group.teacherName&&!teacher)panel.append(el('p',t('Мугалим','Учитель')+' · '+group.teacherName));
      panel.append(el('p', group.archivedAt?t('Архив','Архив'):teacher?`${t((group.members?.length||0)+' окуучу','Учеников: '+(group.members?.length||0))}`:
        `${(group.assignments||[]).filter(task=>!task.mySubmission?.reviewedAt).length} ${t('активдүү тапшырма','активных заданий')}`,'ag16-muted'));
      const open=el('a',t('Группаны ачуу','Открыть группу'),'ag16-btn ag16-plain');
      open.href='classroom13.html?group='+encodeURIComponent(group.id);
      open.setAttribute('aria-label',open.textContent+' · '+group.name);
      panel.append(open);
      if(!teacher&&!group.archivedAt){
        const tasks=(group.assignments||[]).filter(task=>!task.mySubmission?.reviewedAt).slice(-3).reverse();
        if(tasks.length){const list=el('ul');for(const task of tasks)list.append(el('li',task.title+(task.due?' · '+task.due:'')));panel.append(list);}
      }
    }
    if (!groups.length) grid.append(el('p', t('Группа жок.','Групп пока нет.'), 'ag16-empty'));
    if (params.get('join'))joinDialog();
    if (location.hash === '#groupResults') grid.scrollIntoView();
    if (data.role === account.viewMode && ['admin','student'].includes(data.role)) {
      const link = el('a', data.role === 'admin' ? t('Башкаруу панелин ачуу','Открыть панель управления') : t('Мугалим болууга өтүнмө','Заявка на роль учителя'), 'ag16-btn');
      link.href = data.role === 'admin' ? 'admin16.html' : 'account.html#teacherApplication';
      controls.append(link);
    }
  }
  load().catch(error => { status.textContent = error.message; });
})();
