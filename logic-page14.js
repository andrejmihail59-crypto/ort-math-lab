(() => {
  'use strict';

  const root = document.getElementById('logic14');
  const t = window.AGARTUU16.t;
  const sudoku = window.AGARTUU_SUDOKU;
  const profile = window.ORT_PROFILE12;
  const key = profile.key('agartuu17_logic_history');
  const escape = value => String(value).replace(/[&<>"']/g, char =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
  const names = {
    mixed: ['Аралаш логика', 'Смешанная логика'], numbers: ['Сандык логика', 'Числовая логика'],
    math: ['Математикалык логика', 'Математическая логика'], sudoku: ['Судоку', 'Судоку'],
    figures: ['Фигуралар', 'Фигуры'], chains: ['Логикалык чынжырлар', 'Логические цепочки'],
    spatial: ['Мейкиндиктик ой жүгүртүү', 'Пространственное мышление'], attention: ['Көңүл буруу', 'Внимание']
  };
  const families = {
    'Сандык катар': ['numbers','medium'], 'Код жана сан': ['numbers','easy'],
    'Тараза логикасы': ['math','easy'], 'Сөзсүз жыйынтык': ['math','medium'],
    'Нонограмма': ['figures','medium'], 'Логикалык тор': ['chains','hard'],
    'Орун жана ирет': ['chains','easy'], 'Жол жана багыт': ['spatial','medium'],
    'Убакыт жана цикл': ['attention','medium']
  };
  const legacy = window.ORT_LOGIC13.flatMap(row => families[row.type] ? [{
    ...row, category: families[row.type][0], level: families[row.type][1]
  }] : []);
  // These items use distinct reasoning steps. Legacy generated rows remain available in practice.
  const authored = [
    ['figures','medium','Кооздолгон квадрат бир диагоналы боюнча кесилди. Алынган эки бөлүктүн бирин которуп бириктирсе болот дейли. Бир бөлүктүн аянты баштапкы аянттын кайсы бөлүгү?', 'Квадрат разрезали по диагонали. Какую долю исходной площади занимает один из двух треугольников?', ['1/2','1/4','1/3','2/3'], 'Диагональ дал келген эки үч бурчтук берет.', 'Диагональ делит квадрат на два равных треугольника.', 'square'],
    ['figures','easy','Фигуранын ичине сызылган диагональ аны канча үч бурчтукка бөлөт?', 'На сколько треугольников диагональ делит изображённую фигуру?', ['2','3','1','4'], 'Диагоналдын эки жагында бирден үч бурчтук бар.', 'По одному треугольнику с каждой стороны диагонали.', 'square'],
    ['spatial','easy','Кубду үстүнөн караганда анын силуэти кандай?', 'Как выглядит силуэт куба при взгляде строго сверху, когда нижняя грань лежит на столе?', ['Квадрат','Үч бурчтук','Тегерек','Трапеция'], 'Байкоочу бир квадрат бетти көрөт.', 'Наблюдатель видит одну квадратную грань.'],
    ['math','hard','Аталган 5 бүтүн сандын үчөө так. Бешөөнүн суммасы кандай болот?', 'Из пяти целых чисел ровно три нечётных. Какова чётность суммы?', ['Так','Жуп','Ар дайым нөл','Аныктоо мүмкүн эмес'], 'Үч так сандын суммасы так, жуптар аны өзгөртпөйт.', 'Сумма трёх нечётных нечётна, чётные её чётность не меняют.'],
    ['numbers','hard','Ар бир кийинки мүчө мурдагы эки мүчөнүн суммасына барабар. Катар 2, 5, 7, x, y. y канча?', 'Каждый следующий член равен сумме двух предыдущих: 2, 5, 7, x, y. Найдите y.', ['19','17','14','12'], 'x = 5 + 7 = 12. y = 7 + 12 = 19.', 'x = 5 + 7 = 12. y = 7 + 12 = 19.'],
    ['chains','medium','Айжан Бектен мурда, Бек Кубандан мурда келди. Алардын кимиси ортодо?', 'Айжан пришла раньше Бека, а Бек раньше Кубана. Кто пришёл вторым?', ['Бек','Айжан','Кубан','Белгисиз'], 'Тартип Айжан → Бек → Кубан.', 'Порядок Айжан → Бек → Кубан.'],
    ['attention','easy','Кайсы жупта биринчи сан экинчи санды артынан окуганда алынат?', 'В какой паре первое число получается при чтении второго справа налево?', ['294 — 492','731 — 713','247 — 7420','608 — 680'], '492нин цифраларын тескери иретте окусаң 294 чыгат.', 'Обратный порядок цифр 492 даёт 294.'],
    ['attention','hard','Үч белгиден турган коддо биринчи жана акыркы цифра бирдей. Орто цифра эки четкинин суммасы. Кайсы код туура?', 'В трёхзначном коде первая и последняя цифры одинаковы. Средняя равна сумме крайних. Какой код подходит?', ['363','393','633','936'], '3+3=6. Коддун четтери 3.', '3+3=6. Крайние цифры кода равны 3.']
  ].map(([category, level, ky, ru, options, kyProof, ruProof, diagram], i) => ({
    id: 'L17-' + i, category, level, type: 'L17-' + i, q: t(ky,ru), o: options,
    a: 0, e: t(kyProof,ruProof), diagram
  }));
  const diagrams = {
    square: '<svg viewBox="0 0 140 115" role="img" aria-label="□"><path d="M23 9H117V103H23Z M23 103L117 9"/></svg>'
  };
  let history = [];
  try { history = JSON.parse(localStorage.getItem(key) || '[]'); } catch {}
  let category = 'mixed', difficulty = 'all', length = 10, size = 4;
  let items = [], index = 0, answers = [], board;

  const option = (value, label, selected) => `<option value="${value}" ${selected === value ? 'selected' : ''}>${label}</option>`;
  const totals = () => history.reduce((sum, row) => ({ solved: sum.solved + row.correct, total: sum.total + row.total }), { solved: 0, total: 0 });
  function persist(correct, total, kind) {
    history = [...history.slice(-99), { correct, total, kind, at: new Date().toISOString() }];
    try { localStorage.setItem(key, JSON.stringify(history)); } catch {}
  }
  function setup() {
    const counts = totals();
    root.innerHTML = `<header class="ag-study-header"><h1>AGARTUU Logic</h1>
      <p>${t('Машыгуу жана интерактивдүү судоку','Упражнения и интерактивное судоку')}</p></header>
      <section class="ag16-panel ag-study-panel"><div class="ag16-form ag-logic-setup">
      <label>${t('Категория','Категория')}<select id="logicCategory">${Object.entries(names).map(([code,label])=>option(code,t(...label),category)).join('')}</select></label>
      <label>${t('Деңгээл','Сложность')}<select id="logicDifficulty">
      ${option('all',t('Бардык деңгээлдер','Все уровни'),difficulty)}${option('easy',t('Жеңил','Лёгкий'),difficulty)}
      ${option('medium',t('Орто','Средний'),difficulty)}${option('hard',t('Татаал','Сложный'),difficulty)}</select></label>
      ${category === 'sudoku' ? `<label>${t('Тор','Сетка')}<select id="logicSize">${[4,6,9].map(n=>option(n,n+' × '+n,size)).join('')}</select></label>` :
        `<label>${t('Суроолор','Задания')}<select id="logicLength">${[10,20,30].map(n=>option(n,n,length)).join('')}</select></label>`}
      </div><button type="button" class="ag16-btn ag16-primary" id="logicStart">${t('Баштоо','Начать')}</button>
      <p role="status" id="logicStatus"></p><p>${t('Сакталган жыйынтык','Сохранённый результат')} · ${counts.solved} / ${counts.total}</p></section>`;
    root.querySelector('#logicCategory').onchange = event => { category = event.target.value; setup(); };
    root.querySelector('#logicDifficulty').onchange = event => { difficulty = event.target.value; };
    const sizeSelect = root.querySelector('#logicSize'), lengthSelect = root.querySelector('#logicLength');
    if (sizeSelect) sizeSelect.onchange = event => { size = Number(event.target.value); };
    if (lengthSelect) lengthSelect.onchange = event => { length = Number(event.target.value); };
    root.querySelector('#logicStart').onclick = category === 'sudoku' ? startSudoku : start;
  }
  function start() {
    const selected = [...authored, ...legacy].filter(row => (category === 'mixed' || row.category === category) &&
      (difficulty === 'all' || row.level === difficulty));
    const families = new Map();
    for (const row of selected) {
      if (!families.has(row.type)) families.set(row.type, []);
      families.get(row.type).push(row);
    }
    const piles = [...families.values()].map(sudoku.shuffle);
    items = [];
    while (items.length < length && piles.some(group => group.length)) {
      for (const group of piles) {
        if (items.length === length) break;
        if (group.length) items.push(group.pop());
      }
    }
    if (!items.length) { root.querySelector('#logicStatus').textContent = t('Бул айкалышта суроо жок.','Для этого сочетания заданий нет.'); return; }
    items = items.map(row => {
      const order = sudoku.shuffle(row.o.map((_, i) => i));
      return { ...row, o: order.map(i => row.o[i]), a: order.indexOf(row.a) };
    });
    index = 0;
    answers = [];
    question();
  }
  function question() {
    const row = items[index], choice = answers[index];
    const options = row.id.startsWith('L17-') && t('ky','ru') === 'ru' ? row.o.map(value =>
      ({ 'Үч бурчтук':'Треугольник','Тегерек':'Круг','Трапеция':'Трапеция','Так':'Нечётная','Жуп':'Чётная',
        'Ар дайым нөл':'Всегда ноль','Аныктоо мүмкүн эмес':'Нельзя определить','Белгисиз':'Неизвестно' })[value] || value) : row.o;
    root.innerHTML = `<section class="ag16-panel ag-study-panel">
      <header class="ag-exam-heading"><h1>${t(...names[row.category])}</h1><strong>${index+1} / ${items.length}</strong></header>
      <progress max="${items.length}" value="${answers.length}"></progress>
      ${row.diagram ? '<div class="ag-exam-diagram">'+diagrams[row.diagram]+'</div>' : ''}
      <p class="ag-question-prompt">${escape(row.q)}</p>
      <div class="ag-exam-choices">${options.map((value,i)=>`<button type="button" data-choice="${i}" aria-pressed="${choice===i}" ${choice===undefined?'':'disabled'}><b>${'АБВГ'[i]}</b>${escape(value)}</button>`).join('')}</div>
      ${choice === undefined ? '' : `<p role="status">${choice===row.a?t('Туура.','Верно.'):t('Туура жооп','Правильный ответ')+' · '+escape(options[row.a])+'.'} ${escape(row.e)}</p>
      <button type="button" class="ag16-btn ag16-primary" id="logicNext">${index+1===items.length?t('Жыйынтык','Результат'):t('Кийинки','Далее')}</button>`}
      </section>`;
    for (const button of root.querySelectorAll('[data-choice]')) button.onclick = () => { answers[index] = Number(button.dataset.choice); question(); };
    const next = root.querySelector('#logicNext');
    if (next) { next.focus(); next.onclick = () => { if (++index === items.length) finish(); else question(); }; }
  }
  function finish() {
    const correct = items.filter((row,i) => row.a === answers[i]).length;
    persist(correct, items.length, category);
    root.innerHTML = `<section class="ag16-panel ag-study-panel"><h1>${t('Жыйынтык','Результат')} · ${correct} / ${items.length}</h1>
      <button type="button" class="ag16-btn ag16-primary" id="logicAgain">${t('Жаңы машыгуу','Новое упражнение')}</button></section>`;
    root.querySelector('#logicAgain').onclick = setup;
  }
  function startSudoku() {
    board = sudoku.generate(size, difficulty);
    root.innerHTML = `<section class="ag16-panel ag-study-panel"><header class="ag-exam-heading"><h1>Судоку</h1><strong>${size} × ${size}</strong></header>
      <p>${t('Ар бир катарда, тилкеде жана бөлүктө ар бир сан бир жолу болсун.',
        'Впишите каждое число по одному разу в каждой строке, столбце и блоке.')}</p>
      <div class="ag-sudoku" role="group" aria-label="Судоку" style="--sudoku-size:${size}"></div>
      <p role="status" id="logicStatus"></p><div class="ag16-actions">
      <button type="button" class="ag16-btn ag16-primary" id="logicCheck">${t('Текшерүү','Проверить')}</button>
      <button type="button" class="ag16-btn ag16-plain" id="logicAgain">${t('Жаңы тапшырма','Новое упражнение')}</button></div></section>`;
    const grid = root.querySelector('.ag-sudoku');
    board.puzzle.forEach((value,i) => {
      const input = document.createElement('input');
      const row = Math.floor(i/size), col = i%size;
      input.type = 'text'; input.inputMode = 'numeric'; input.maxLength = 1;
      input.setAttribute('aria-label', t('Катар ', 'Строка ') + (row+1) + t(', тилке ', ', столбец ') + (col+1));
      input.readOnly = value > 0; input.value = value || ''; input.tabIndex = value ? -1 : 0;
      if ((col+1)%board.width===0 && col+1<size) input.classList.add('ag-sudoku-divider-x');
      if ((row+1)%board.height===0 && row+1<size) input.classList.add('ag-sudoku-divider-y');
      input.oninput = () => { if (!Number.isInteger(+input.value) || +input.value < 1 || +input.value > size) input.value = ''; };
      grid.append(input);
    });
    root.querySelector('#logicAgain').onclick = setup;
    root.querySelector('#logicCheck').onclick = event => {
      const won = [...grid.children].every((input,i) => Number(input.value) === board.solution[i]);
      root.querySelector('#logicStatus').textContent = won ? t('Судоку туура чыгарылды.','Судоку решено верно.') :
        t('Айрым сандар туура эмес же бош калды.','Проверьте пропуски и ошибки.');
      if (won) { persist(1,1,'sudoku'); event.currentTarget.disabled = true; }
    };
  }
  setup();
})();
