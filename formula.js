(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const canvas = $('graphCanvas');
  const ctx = canvas.getContext('2d');
  const scale = 31;
  const aField = $('graphA'), bField = $('graphB'), type = $('graphType');
  const px = x => canvas.width / 2 + x * scale;
  const py = y => canvas.height / 2 - y * scale;
  const angleMode = () => type.value === 'circle';
  function line(x1, y1, x2, y2) {
    ctx.beginPath();
    ctx.moveTo(px(x1), py(y1));
    ctx.lineTo(px(x2), py(y2));
    ctx.stroke();
  }
  function graph() {
    const dark = document.body.classList.contains('dark');
    ctx.fillStyle = dark ? '#172236' : '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.lineWidth = 1;
    ctx.strokeStyle = dark ? '#33435a' : '#e2e8f0';
    for (let i = -11; i <= 11; i++) line(i, -6, i, 6);
    for (let i = -6; i <= 6; i++) line(-12, i, 12, i);
    ctx.strokeStyle = dark ? '#b1c0d6' : '#475569';
    ctx.fillStyle = ctx.strokeStyle;
    ctx.font = '13px sans-serif';
    line(-12, 0, 12, 0);
    line(0, -6, 0, 6);
    ctx.fillText('x', px(10.7), py(-.52));
    ctx.fillText('y', px(.22), py(5.45));
    for (let i = -10; i <= 10; i += 2) if (i) ctx.fillText(String(i), px(i) - 7, py(-.55));
    for (let i = -4; i <= 4; i += 2) if (i) ctx.fillText(String(i), px(.2), py(i));
    let a = Number(aField.value), b = Number(bField.value);
    $('graphALabel').textContent = angleMode() ? 'Бурч = ' + a + '°' : 'a = ' + a;
    $('graphBLabel').textContent = 'b = ' + b;
    const title = {
      linear: `y = ${a}x + (${b})`,
      abs: `y = |x − (${a})| + (${b})`,
      quadratic: `y = ${a}x² + (${b})`,
      vector: `Вектордун аягы (${a}; ${b}). Узундугу = ${Math.hypot(a, b).toFixed(2)}.`,
      sin: `y = ${a} sin(x) + (${b})`,
      cos: `y = ${a} cos(x) + (${b})`,
      circle: `Бурч ${a}° · cos = ${Math.cos(a * Math.PI / 180).toFixed(2)} · sin = ${Math.sin(a * Math.PI / 180).toFixed(2)}`
    }[type.value];
    $('graphCaption').textContent = title;
    canvas.setAttribute('aria-label', title);
    ctx.strokeStyle = ctx.fillStyle = dark ? '#93c5fd' : '#174aca';
    ctx.lineWidth = 3;
    if (angleMode()) {
      ctx.beginPath();
      ctx.arc(px(0), py(0), 4 * scale, 0, Math.PI * 2);
      ctx.stroke();
      const radians = a * Math.PI / 180;
      a = 4 * Math.cos(radians);
      b = 4 * Math.sin(radians);
      line(a, 0, a, b);
    }
    if (angleMode() || type.value === 'vector') {
      line(0, 0, a, b);
      ctx.beginPath();
      ctx.arc(px(a), py(b), 5, 0, Math.PI * 2);
      ctx.fill();
      return;
    }
    const y = x => type.value === 'sin' ? a*Math.sin(x)+b : type.value === 'cos' ? a*Math.cos(x)+b : type.value === 'abs' ? Math.abs(x - a) + b : type.value === 'quadratic' ? a * x ** 2 + b : a * x + b;
    ctx.beginPath();
    ctx.moveTo(px(-12), py(y(-12)));
    for (let x = -12; x < 12; x += .04) ctx.lineTo(px(x), py(y(x)));
    ctx.stroke();
  }
  type.onchange = () => {
    aField.min = angleMode() ? 0 : -5;
    aField.max = angleMode() ? 360 : 5;
    aField.step = angleMode() ? 1 : .25;
    aField.value = angleMode() ? 45 : 1;
    bField.value = 0;
    $('graphBField').hidden = angleMode();
    graph();
  };
  aField.oninput = bField.oninput = graph;
  $('ag16Theme').addEventListener('click', graph);
  graph();

  const storageKey = window.ORT_PROFILE12.key('agartuu16_board');
  const draft = { index: 0 };
  try { draft.scratch13 = JSON.parse(localStorage.getItem(storageKey) || '{}'); } catch {}
  const board = $('formulaBoard');
  window.ORTScratch13.mount(board, draft, () => {
    try { localStorage.setItem(storageKey, JSON.stringify(draft.scratch13)); } catch {}
  }, { standalone: true });
  $('boardFull').onclick = async () => {
    if (document.fullscreenElement) await document.exitFullscreen();
    else if (board.parentElement.requestFullscreen) await board.parentElement.requestFullscreen();
  };
  $('boardProject').onclick = function () {
    const active = document.body.classList.toggle('ag-studio-projector');
    this.setAttribute('aria-pressed', String(active));
  };
  document.addEventListener('keydown',event=>{
    if(event.key==='Escape'){document.body.classList.remove('ag-studio-projector');$('boardProject').setAttribute('aria-pressed','false');}
  });
  $('studioOpen').onclick = async function () {
    const t = window.AGARTUU16.t;
    this.disabled = true;
    try {
      await import('/geometry23.js');
      await import('/math-studio17.js');
      if (!window.AGARTUU_MATH_STUDIO.mount($('studioWorkspace'), t)) throw new Error('Canvas unavailable');
      $('studioWorkspace').hidden = false;
      this.hidden = true;
      $('studioWorkspace').querySelector('select').focus();
    } catch {
      $('studioStatus').textContent = t('3D ачылган жок. 2D график жеткиликтүү.', 'Не удалось открыть 3D. Доступен график 2D.');
      this.disabled = false;
    }
  };
  $('boardExport').onclick = () => {
    const source = board.querySelector('canvas');
    const copy = document.createElement('canvas');
    copy.width = source.width;
    copy.height = source.height;
    const output = copy.getContext('2d');
    output.fillStyle = '#fff';
    output.fillRect(0, 0, copy.width, copy.height);
    output.drawImage(source, 0, 0);
    copy.toBlob(blob => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'AGARTUU-board.png';
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    });
  };

  const expression = $('formulaExpression');
  const preview = () => window.AGARTUU_MATH.formula($('formulaPreview'), expression.value, true);
  expression.oninput = preview;
  for (const [label, value] of [['Бөлчөк', '\\frac{3}{4}'], ['Квадраттык тамыр', '\\sqrt{a^2+b^2}'],
    ['Квадраттык теңдеме', 'x=\\frac{-b\\pm\\sqrt{b^2-4ac}}{2a}'], ['Интеграл', '\\int_0^1 2x\\,dx=1']]) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'ag16-btn ag16-plain';
    button.textContent = label;
    button.onclick = () => { expression.value = value; preview(); expression.focus(); };
    $('formulaExamples').append(button);
  }
  expression.value = '\\frac{a}{b}';
  preview();

  const rows = new Map();
  for (const topic of window.ORT_TOPICS) {
    for (const formula of topic.formulas || []) {
      if (!rows.has(formula)) rows.set(formula, { id: topic.id, title: topic.title });
    }
  }
  function render() {
    const query = $('formulaSearch').value.trim().toLocaleLowerCase();
    const matched = [...rows].filter(([formula, topic]) => (formula + ' ' + topic.title).toLocaleLowerCase().includes(query));
    $('formulaCount').textContent = `${matched.length} формула жана эреже · ${Math.min(40, matched.length)} көрсөтүлдү`;
    $('formulaList').replaceChildren(...matched.slice(0, 40).map(([formula, topic]) => {
      const record = document.createElement('div');
      record.className = 'ag16-formula-row';
      const expression = document.createElement('strong');
      expression.textContent = formula;
      const source = document.createElement('a');
      source.textContent = topic.title;
      source.href = 'topics.html#' + encodeURIComponent(topic.id);
      record.append(expression, source);
      return record;
    }));
  }
  $('formulaSearch').oninput = render;
  render();
})();
