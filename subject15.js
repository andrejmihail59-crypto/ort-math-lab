(() => {
  'use strict';
  const bank = window.ORT15_SUBJECTS;
  const setup = document.getElementById('setup');
  const quiz = document.getElementById('quiz');
  const print = document.getElementById('print');
  const history = document.getElementById('subjectHistory');
  const theory = document.getElementById('subjectTheory');
  const profile = window.ORT_PROFILE12;
  const pendingKey = profile.key('agartuu16_subject_pending');
  const resultKey = profile.key('agartuu16_subject_results');
  const labels = 'АБВГ';
  let syncing = false;
  const read = key => { try { return JSON.parse(localStorage.getItem(key) || '[]'); } catch { return []; } };
  function store(key, rows) { localStorage.setItem(key, JSON.stringify(rows)); }
  const el = (tag, text, className) => {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    if (className) node.className = className;
    return node;
  };
  const button = (text, action) => {
    const node = el('button', text, 'ag16-btn');
    node.type = 'button';
    node.onclick = action;
    return node;
  };
  function choices(select, rows) {
    select.replaceChildren(...rows.map(([value, text]) => new Option(text, value)));
  }
  const subjects = el('select'), topics = el('select'), count = el('select'), level = el('select');
  const notice = el('p', '', 'ag16-muted');
  const status = el('p', '', 'ag16-muted');
  status.setAttribute('role', 'status');
  choices(subjects, Object.entries(bank).map(([key, value]) => [key, value.name]));
  const initial = new URLSearchParams(location.search).get('subject');
  if (Object.hasOwn(bank, initial)) subjects.value = initial;
  choices(level, [['all', 'Бардык деңгээлдер'], ['easy', 'Жеңил'], ['medium', 'Орточо'], ['hard', 'Кыйын']]);
  const actions = el('div', undefined, 'ag16-actions');
  actions.append(button('Машыгууну баштоо', () => start()), button('Алсыз темалар', () => start(true)), button('PDF тест жана жооп барагы', printTest));

  function pool() {
    return bank[subjects.value].rows.map((question, index) => ({ question, index }))
      .filter(({ question }) => (topics.value === 'all' || question[0] === topics.value) &&
        (level.value === 'all' || (question[5] || 'medium') === level.value));
  }
  function refreshCount() {
    const available = Math.min(100, pool().length);
    choices(count, Array.from({ length: available }, (_, i) => [i + 1, String(i + 1)]));
    count.value = String(Math.min(available, 20));
    notice.textContent = available ? `Тандоого ${pool().length} суроо туура келет.` : 'Бул тема менен деңгээлде суроо жок.';
    count.disabled = !available;
    for (const action of actions.querySelectorAll('button')) action.disabled = !available;
  }

  const picker = el('div', undefined, 'ag-subject-grid');
  const picks = Object.entries(bank).map(([key, value], index) => {
    const pick = button('', () => { subjects.value = key; refresh(); });
    pick.className = 'ag-subject-choice';
    pick.append(el('span', ['∑', '⚛', '◈', '✳', '⌂', 'EN', 'KG', 'RU'][index], 'ag-tile-icon'),
      el('b', value.name), el('small', value.rows.length + ' суроо'));
    picker.append(pick);
    return [key, pick];
  });
  function refresh() {
    choices(topics, [['all', 'Бардык темалар'], ...[...new Set(bank[subjects.value].rows.map(row => row[0]))].map(topic => [topic, topic])]);
    picks.forEach(([key, pick]) => pick.setAttribute('aria-pressed', String(subjects.value === key)));
    refreshCount();
    theory.replaceChildren(el('h2', bank[subjects.value].name + ' · Теория'));
    const modules = window.AGARTUU_SUBJECT_THEORY[subjects.value];
    theory.append(el('p', modules.length + ' сабак · кадамдык мисалдар жана темалык тесттер', 'ag16-muted'));
    for (const lesson of modules) {
      const section = el('details', undefined, 'ag16-theory-lesson');
      section.append(el('summary', lesson.topic));
      lesson.theory.forEach(text => section.append(el('p', text)));
      const worked = el('div', undefined, 'ag16-worked-example');
      const [prompt, solution] = lesson.worked;
      worked.append(el('h3', 'Чыгарылган мисал'), el('p', prompt), el('p', solution));
      const practice = button('Ушул темадан машыгуу', () => {
        topics.value = lesson.topic;
        level.value = 'all';
        refreshCount();
        start();
      });
      section.append(worked, practice);
      theory.append(section);
    }
    showHistory();
  }
  const form = el('div', undefined, 'ag-subject-form ag16-form');
  for (const [id, label, control] of [['agSubject', 'Предмет', subjects], ['agTopic', 'Тема', topics], ['agDifficulty', 'Татаалдык', level], ['agCount', 'Суроолордун саны', count]]) {
    control.id = id;
    const field = el('label', label);
    field.append(control);
    form.append(field);
  }
  setup.append(el('h2', 'Предметти танда'), picker, form, notice, actions, status);
  subjects.onchange = refresh;
  topics.onchange = level.onchange = refreshCount;

  function showHistory() {
    const rows = read(resultKey).filter(row => row.subject === subjects.value).slice(-12).reverse();
    history.replaceChildren(el('h2', 'Предметтик жыйынтыктар'));
    if (!rows.length) {
      history.append(el('p', 'Бул предметтен сакталган тест жок.', 'ag16-empty'));
      return;
    }
    const list = el('ul', undefined, 'ag16-dashlist');
    for (const row of rows) {
      const item = el('li');
      const graph = el('meter');
      graph.min = 0;
      graph.max = 150;
      graph.value = row.score;
      graph.setAttribute('aria-label', 'Машыгуу баллы ' + row.score + ' / 150');
      item.append(el('span', new Date(row.date).toLocaleDateString('ky-KG')), graph, el('b', `${row.score} / 150 · ${row.percent}%`));
      list.append(item);
    }
    history.append(list);
  }

  function selectQuestions(adaptive) {
    const recent = read(resultKey).filter(row => row.subject === subjects.value).slice(-5);
    const weakness = new Map();
    for (const row of recent) for (const index of row.mistakes) {
      const topic = bank[subjects.value].rows[index]?.[0];
      weakness.set(topic, (weakness.get(topic) || 0) + 1);
    }
    return pool().map(entry => ({ ...entry, order: Math.random(), weight: adaptive ? weakness.get(entry.question[0]) || 0 : 0 }))
      .sort((a, b) => b.weight - a.weight || a.order - b.order).slice(0, Number(count.value));
  }

  function start(adaptive = false) {
    const selected = subjects.value;
    const entries = selectQuestions(adaptive);
    if (!entries.length) return;
    print.replaceChildren();
    const started = Date.now();
    quiz.hidden = false;
    quiz.replaceChildren(el('h2', bank[selected].name + ' · Машыгуу'));
    const form = el('form');
    entries.forEach(({ question }, i) => {
      const fieldset = el('fieldset', undefined, 'b15-q');
      fieldset.append(el('legend', `${i + 1}. ${question[1]}`));
      question[2].forEach((option, j) => {
        const label = el('label');
        const radio = el('input');
        radio.type = 'radio';
        radio.name = 'q' + i;
        radio.value = j;
        label.append(radio, document.createTextNode(option));
        fieldset.append(label);
      });
      form.append(fieldset);
    });
    form.append(el('button', 'Текшерүү', 'ag16-btn'));
    form.onsubmit = event => {
      event.preventDefault();
      const formData = new FormData(form);
      const answers = entries.map((_, i) => formData.has('q' + i) ? Number(formData.get('q' + i)) : null);
      if (answers.includes(null) && !confirm('Жоопсуз суроолор бар. Тестти бүтүрөсүңбү?')) return;
      const item = { id: crypto.randomUUID(), subject: selected, elapsed: Math.min(172800, Math.round((Date.now() - started) / 1000)),
        responses: entries.map(({ index }, i) => [index, answers[i]]) };
      showResult(item, entries, answers);
    };
    quiz.append(form);
    quiz.scrollIntoView({ block: 'start' });
  }

  function showResult(item, entries, answers) {
    let correct = 0;
    const mistakes = [];
    const byTopic = new Map();
    const review = el('div');
    entries.forEach(({ index, question }, i) => {
      const ok = answers[i] === question[3];
      if (ok) correct++;
      else mistakes.push(index);
      const topic = byTopic.get(question[0]) || { correct: 0, total: 0 };
      topic.total++;
      if (ok) topic.correct++;
      byTopic.set(question[0], topic);
      const detail = el('details');
      detail.append(el('summary', `${i + 1}. ${ok ? 'Туура' : answers[i] === null ? 'Жоопсуз' : 'Ката'}. ${question[1]}`),
        el('p', 'Туура жооп: ' + question[2][question[3]]), el('p', question[4]));
      review.append(detail);
    });
    const unanswered = answers.filter(answer => answer === null).length;
    const total = entries.length;
    const score = Math.round(150 * correct / total);
    const percent = Math.round(100 * correct / total);
    quiz.replaceChildren(el('h2', `${score} / 150 · ${percent}%`), el('p', 'AGARTUU машыгуу баллы'),
      el('p', `Туура: ${correct} · Ката: ${total - correct - unanswered} · Жоопсуз: ${unanswered} · ${item.elapsed} сек`));
    for (const [topic, result] of byTopic) quiz.append(el('p', `${topic} · ${result.correct}/${result.total}`));
    quiz.append(review, button('Кайра машыгуу', () => { subjects.value = item.subject; refresh(); start(true); }));
    try {
      store(resultKey, [...read(resultKey), { id: item.id, subject: item.subject, score, percent, mistakes, date: new Date().toISOString() }]);
      if (profile.id) store(pendingKey, [...read(pendingKey), item]);
      status.textContent = 'Жыйынтык ушул түзмөккө сакталды.';
      showHistory();
      sync();
    } catch { status.textContent = 'Браузерде жыйынтыкты сактоого орун жетишсиз.'; }
  }

  async function sync() {
    if (syncing || !profile.id || !navigator.onLine) return;
    syncing = true;
    try {
      const accountResponse = await fetch('/api/account/me', { cache: 'no-store' });
      if (!accountResponse.ok) throw Error();
      const account = await accountResponse.json();
      if (account.profileId !== profile.id) return;
      for (const item of read(pendingKey)) {
        const response = await fetch('/api/account/subject-results', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...item, profileId: profile.id })
        });
        if (!response.ok) throw Error();
        store(pendingKey, read(pendingKey).filter(row => row.id !== item.id));
      }
      const response = await fetch('/api/account/subject-results', { cache: 'no-store' });
      if (!response.ok) throw Error();
      const { results } = await response.json();
      const rows = new Map(read(resultKey).map(row => [row.id, row]));
      results.forEach(row => rows.set(row.id, row));
      store(resultKey, [...rows.values()].sort((a, b) => a.date.localeCompare(b.date)));
      showHistory();
      status.textContent = '';
    } catch { status.textContent = 'Байланыш калыбына келгенде жыйынтык кайра жөнөтүлөт.'; }
    finally { syncing = false; }
  }

  function printTest() {
    const entries = selectQuestions(false);
    if (!entries.length) return;
    const name = bank[subjects.value].name;
    print.replaceChildren(el('h1', 'AGARTUU · ' + name), el('p', 'Машыгуу варианты: ' + Date.now().toString(36)));
    entries.forEach(({ question }, i) => {
      const block = el('div', undefined, 'b15-q');
      block.append(el('b', `${i + 1}. ${question[1]}`));
      question[2].forEach((option, j) => block.append(el('div', labels[j] + ') ' + option)));
      print.append(block);
    });
    const answerSheet = el('section'), key = el('section');
    answerSheet.style.breakBefore = key.style.breakBefore = 'page';
    answerSheet.append(el('h2', 'Жооп баракчасы'));
    entries.forEach((_, i) => answerSheet.append(el('p', `${i + 1}.  ○ А     ○ Б     ○ В     ○ Г`)));
    key.append(el('h2', 'Мугалим үчүн жооп ачкычы'), el('p', entries.map(({ question }, i) => `${i + 1}. ${labels[question[3]]}`).join('   ')));
    print.append(answerSheet, key);
    window.print();
  }

  refresh();
  window.addEventListener('online', sync);
  sync();
})();
