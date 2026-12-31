(() => {
  'use strict';

  const $ = id => document.getElementById(id);
  const detail = $('cupDetail'), notice = $('cupStatus'), form = $('cupForm');
  const id = new URLSearchParams(location.search).get('cup');
  const path = 'cup/' + encodeURIComponent(id);
  const labels = 'АБВГ';
  const status = { scheduled: 'Ачыла элек', open: 'Катышууга болот', closed: 'Аяктады' };
  let profile, clock, refresh, pending = 0, expired = false;

  function el(tag, text, className) {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    if (className) node.className = className;
    return node;
  }

  function btn(text, action, primary = false) {
    const button = el('button', text, 'ag16-btn' + (primary ? '' : ' ag16-plain'));
    button.type = 'button';
    button.onclick = action;
    return button;
  }

  async function api(url, body) {
    const response = await fetch('/api/account/' + url, {
      cache: 'no-store', keepalive: url.endsWith('/answer'), ...(body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {})
    });
    const value = await response.json();
    if (!response.ok) throw Object.assign(Error(value.error || 'Сервер жеткиликсиз.'), {status:response.status});
    return value;
  }

  function date(value) {
    return new Intl.DateTimeFormat('ky-KG', { dateStyle: 'short', timeStyle: 'short' }).format(value);
  }

  async function catalog() {
    const { cups } = await api('cup');
    const entries = $('cupLinks');
    entries.replaceChildren(...cups.map(cup => {
      const row = el('li');
      const link = el('a', cup.name);
      link.href = 'cup.html?cup=' + encodeURIComponent(cup.id);
      row.append(link, el('span', status[cup.status]));
      return row;
    }));
    if (!cups.length) entries.append(el('li', 'Жарыш табылган жок. Мугалим берген шилтеме менен да катышсаң болот.'));
    $('cupList').hidden = false;
  }

  async function manage() {
    const { tests } = await api('tests');
    $('cupManage').hidden = false;
    const localDate = date => new Date(date - new Date(date).getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
    const test = new URLSearchParams(location.search).get('test');
    form.elements.testId.replaceChildren(new Option('Тестти танда', ''), ...tests.map(row => new Option(row.name, row.id)));
    if (test && tests.some(row => row.id === test)) form.elements.testId.value = test;
    form.elements.opensAt.value = localDate(Date.now());
    form.elements.closesAt.value = localDate(Date.now() + 24 * 60 * 60_000);
    form.onsubmit = async event => {
      event.preventDefault();
      const submit = form.querySelector('[type=submit]');
      submit.disabled = true;
      try {
        const { cup } = await api('cup', { name: form.elements.name.value, testId: form.elements.testId.value,
          opensAt: new Date(form.elements.opensAt.value).getTime(), closesAt: new Date(form.elements.closesAt.value).getTime(),
          duration: Number(form.elements.duration.value), listed: form.elements.listed.checked });
        location.href = 'cup.html?cup=' + encodeURIComponent(cup.id);
      } catch (error) { notice.textContent = error.message; }
      finally { submit.disabled = false; }
    };
  }

  function download(rows) {
    const escape = value => '"' + String(value).replace(/^\s*[=+@-]/, match => "'" + match).replaceAll('"', '""') + '"';
    const data = [['Орун', 'Псевдоним', 'Туура', 'Жооп берилген', 'Жалпы', 'Пайыз'],
      ...rows.map(row => [row.rank, row.alias, row.correct, row.answered, row.total, row.percent])]
      .map(row => row.map(escape).join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob(['\uFEFF', data], { type: 'text/csv;charset=utf-8' }));
    const link = el('a');
    link.href = url;
    link.download = 'AGARTUU-CUP.csv';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function renderResults(value) {
    const { cup, leaderboard, result } = value;
    detail.append(el('h3', cup.owner ? 'Жалпы жыйынтык' : 'Ачык рейтинг'));
    if (!leaderboard.length) detail.append(el('p', 'Рейтингде катышуучу жок.'));
    else {
      const list = el('ul', undefined, 'ag16-dashlist');
      for (const row of leaderboard) {
        const entry = el('li');
        entry.append(el('span', row.rank + '. ' + row.alias), el('b', `${row.correct}/${row.total} · ${row.percent}%`));
        list.append(entry);
      }
      detail.append(list);
      if (cup.owner) detail.append(btn('CSV жыйынтык', () => download(leaderboard)));
    }
    if (result) {
      detail.append(el('h3', `Сенин жыйынтыгың · ${result.correct}/${result.total} · ${result.percent}%`));
      for (const [i, row] of result.review.entries()) {
        const panel = el('details');
        panel.append(el('summary', (i + 1) + '. ' + row.question),
          el('p', 'Сенин жообуң: ' + (row.selected === null ? 'Бош' : row.options[row.selected])),
          el('p', 'Туура жооп: ' + row.options[row.correct]), el('p', row.explanation));
        detail.append(panel);
      }
    }
  }

  function entry() {
    const box = el('form', undefined, 'ag16-form ag16-space');
    const label = el('label', 'Псевдоним');
    const alias = el('input');
    alias.required = true; alias.minLength = 2; alias.maxLength = 30;
    label.append(alias);
    const consent = el('label');
    const ranking = el('input');
    ranking.type = 'checkbox';
    consent.append(ranking, 'Псевдонимимди жана баллымды ачык рейтингге кошууга макулмун');
    const start = el('button', 'Катышууну баштоо', 'ag16-btn');
    box.append(label, consent, start);
    box.onsubmit = async event => {
      event.preventDefault();
      start.disabled = true;
      try { await api(path + '/start', { alias: alias.value, ranking: ranking.checked }); await load(); }
      catch (error) { notice.textContent = error.message; start.disabled = false; }
    };
    detail.append(box);
  }

  // A reload can cancel a radio change between the click and the server receipt.
  // Keep only outstanding changes in this tab, scoped to account, cup and deadline.
  function journal(attempt,index){
    const key=profile && JSON.stringify(['cup-pending',profile,id,attempt.endsAt,index]);
    return {
      read(){try {return key && JSON.parse(sessionStorage.getItem(key));}catch{return null;}},
      write(choice){try {if(key)sessionStorage.setItem(key,JSON.stringify({choice,from:attempt.answers[index]}));}catch{}},
      clear(){try {if(key)sessionStorage.removeItem(key);}catch{}}
    };
  }

  async function resumeAnswers(attempt) {
    for(let index=0;index<attempt.questions.length;index++){
      const pending=journal(attempt,index), row=pending.read();
      if(!row)continue;
      const {choice,from}=row;
      if(attempt.answers[index]===from && choice!==from &&
          (choice===null || Number.isInteger(choice)&&choice>=0&&choice<attempt.questions[index].options.length)){
        // The server still owns the deadline, validation and final score.
        await api(path+'/answer',{index,choice,profileId:profile});
        attempt.answers[index]=choice;
      }
      pending.clear();
    }
  }

  function play(attempt, serverNow) {
    const timer = el('p');
    timer.id = 'cupTimer';
    const form = el('div', undefined, 'ag16-form');
    const finish = btn('Олимпиаданы бүтүрүү', async () => {
      if (pending || expired) return;
      if (!confirm('Олимпиаданы бүтүрөсүңбү? Сакталган жооптор эсептелет.')) return;
      finish.disabled = true;
      try { await api(path + '/finish', {}); await load(); }
      catch (error) { notice.textContent = error.message; finish.disabled = false; }
    }, true);
    const answers = attempt.answers;
    attempt.questions.forEach((item, i) => {
      const field = el('fieldset', undefined, 'ag16-form ag16-cup-question');
      const legend = el('legend');
      window.AGARTUU_MATH.text(legend, `${i + 1}. ${item.question}`);
      field.append(legend);
      if (item.image) {
        const image = el('img', undefined, 'ag16-test-image');
        image.src = item.image;
        image.alt = 'Суроонун сүрөтү';
        field.append(image);
      }
      const options = item.options.map((option, j) => {
        const label = el('label');
        const radio = el('input');
        radio.type = 'radio'; radio.name = 'cup-question-' + i;
        radio.checked = answers[i] === j;
        radio.onchange = () => save(j);
        const text = el('span');
        window.AGARTUU_MATH.text(text, labels[j] + ') ' + option);
        label.append(radio, text);
        field.append(label);
        return radio;
      });
      const clear = btn('Жоопту тазалоо', () => save(null));
      field.append(clear);
      async function save(choice) {
        if (expired) return;
        const pendingAnswer=journal(attempt,i);
        pendingAnswer.write(choice);
        pending++;
        finish.disabled = field.disabled = true;
        try {
          await api(path + '/answer', { index: i, choice, profileId: profile });
          answers[i] = choice;
          pendingAnswer.clear();
          notice.textContent = '';
        } catch (error) {
          if(error.status)pendingAnswer.clear();
          notice.textContent = error.message;
        } finally {
          options.forEach((option, j) => { option.checked = answers[i] === j; });
          pending--;
          field.disabled = expired;
          finish.disabled = expired || pending > 0;
        }
      }
      form.append(field);
    });
    detail.append(timer, form, finish);
    const offset = serverNow - Date.now();
    function tick() {
      const left = Math.max(0, Math.ceil((attempt.endsAt - Date.now() - offset) / 1000));
      timer.textContent = 'Калган убакыт ' + Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0');
      if (!left) {
        clearInterval(clock);
        expired = true;
        form.querySelectorAll('fieldset').forEach(field => { field.disabled = true; });
        finish.disabled = true;
        setTimeout(() => load().catch(error => { notice.textContent = error.message; }), 300);
      }
    }
    clock = setInterval(tick, 500);
    tick();
  }

  async function load() {
    clearTimeout(refresh);
    clearInterval(clock);
    pending = 0; expired = false;
    const value = await api(path);
    const { cup, serverNow, attempt } = value;
    notice.textContent = '';
    detail.hidden = false;
    detail.replaceChildren(el('h2', cup.name), el('p', `${status[cup.status]} · ${cup.count} суроо · ${cup.duration} мүнөт`),
      el('p', `${date(cup.opensAt)} — ${date(cup.closesAt)}`, 'ag16-muted'));
    if (cup.owner) {
      const link = el('a', 'Катышуу шилтемеси');
      link.href = location.href;
      detail.append(link, btn('Шилтемени көчүрүү', async () => {
        try { await navigator.clipboard.writeText(link.href); notice.textContent = 'Шилтеме көчүрүлдү.'; }
        catch { notice.textContent = 'Шилтемени браузердин дарек тилкесинен көчүр.'; }
      }));
    }
    if (cup.status === 'closed') { renderResults(value); return; }
    if (attempt?.questions) {
      const start=Date.now();
      try { await resumeAnswers(attempt); }
      catch(error){
        notice.textContent=error.message;
        detail.append(btn('Кайра жүктөө',()=>load().catch(e=>{notice.textContent=e.message;})));
        return;
      }
      play(attempt, serverNow+Date.now()-start);
      return;
    }
    if (attempt?.submitted) detail.append(el('p', `Сакталган жооптор ${attempt.answered}/${cup.count}. Упай жана талдоо жарыш аяктагандан кийин ачылат.`));
    else if (cup.status === 'open' && !cup.owner) entry();
    const next = cup.status === 'scheduled' ? cup.opensAt : cup.closesAt;
    refresh = setTimeout(() => load().catch(error => { notice.textContent = error.message; }), Math.min(600_000, Math.max(500, next - serverNow + 200)));
  }

  window.AGARTUU16.account.then(async account => {
    if (!account.email) {
      notice.textContent = 'Олимпиадага катышуу үчүн аккаунтка кир.';
      const link = el('a', ' Кирүү');
      link.href = 'login14.html?next=' + encodeURIComponent(location.pathname + location.search);
      notice.append(link);
      return;
    }
    notice.textContent = '';
    profile=account.profileId;
    await Promise.all([catalog(), ...(id ? [load()] : []), ...(!id && ['teacher', 'admin'].includes(account.viewMode||account.role) ? [manage()] : [])]);
  }).catch(error => { notice.textContent = error.message; });
})();
