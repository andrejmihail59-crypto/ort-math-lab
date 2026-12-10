/* Shared room presentation settings and NEXUS screen effects. */
(() => {
  'use strict';
  const themes = {
    quantum: 'QUANTUM', aurora: 'AURORA', crystal: 'CRYSTAL',
    royal: 'ROYAL', nature: 'NATURE', minimal: 'MINIMAL'
  };
  const theme = value => typeof value === 'string' && Object.hasOwn(themes, value) ? value : 'quantum';
  if (typeof module === 'object' && module.exports) {
    module.exports = { theme };
    return;
  }

  const body = document.body;
  const q = selector => document.querySelector(selector);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let activeTheme = 'quantum';
  function setTheme(value) {
    activeTheme = theme(value);
    body.dataset.theme = activeTheme;
    document.querySelectorAll('[data-theme-name]').forEach(node => { node.textContent = themes[activeTheme]; });
    document.querySelectorAll('[data-theme-choice]').forEach(node =>
      node.setAttribute('aria-pressed', String(node.dataset.themeChoice === activeTheme)));
  }

  function motion() {
    return !reduced.matches && activeTheme !== 'minimal' && !body.classList.contains('live-lite');
  }
  function quality(value) {
    const weak = navigator.hardwareConcurrency && navigator.hardwareConcurrency < 5 ||
      navigator.deviceMemory && navigator.deviceMemory < 4;
    body.classList.toggle('live-lite', value === 'lite' || value === 'auto' && !!weak);
  }
  function show(id) {
    body.dataset.screen = id.slice(2);
    document.querySelectorAll('.screen').forEach(screen => screen.classList.toggle('on', screen.id === id));
    if (id === 's-q') q('#qText').focus({ preventScroll: true });
  }
  function timer(ms, seconds, paused = false) {
    const ring = q('#qTimer');
    const time = Math.max(0, Math.ceil(ms / 1000));
    ring.textContent = time;
    ring.parentElement.style.setProperty('--remaining', Math.min(1, Math.max(0, ms / (seconds * 1000))));
    ring.parentElement.classList.toggle('last', time <= 5 && !paused);
    q('#timerStatus').textContent = paused ? 'Тыныгуу' : 'Секунд';
  }
  function route(index, total) {
    const node = q('#qRoute');
    const points = Array.from({ length: total }, (_, i) => {
      const point = document.createElement('span');
      point.className = i + 1 < index ? 'visited' : i + 1 === index ? 'current' : '';
      return point;
    });
    node.replaceChildren(...points);
    node.setAttribute('aria-label', 'Суроо ' + index + ' / ' + total);
  }

  function portal(data, label) {
    const ends = data.countdownUntil ?? Date.now() + data.countdown * 1000;
    const offset = (data.serverNow ?? Date.now()) - Date.now();
    let frame;
    const tick = () => {
      const left = Math.ceil((ends - Date.now() - offset) / 1000);
      label.textContent = left > 0 ? String(left) : '';
      body.classList.toggle('nexus-launch', left > 0 && body.dataset.screen !== 'q');
      if (left > 0 && ['lobby', 'wait'].includes(body.dataset.screen)) frame = setTimeout(tick, 100);
    };
    tick();
    return () => {
      clearTimeout(frame);
      body.classList.remove('nexus-launch');
      label.textContent = '';
    };
  }

  // Procedural characters use only a shape index and never load participant photos.
  const faces = [
    '<path d="M7 13 12 7l5 6-5 5Z"/><path d="M10 13h4"/>',
    '<path d="M6 13 8 8l4 2 4-2 2 5-3 5H9Z"/><path d="M9.5 13h.5m4 0h.5"/>',
    '<path d="m12 6 6 6-6 6-6-6Z"/><path d="M10 12h4m-2-2v4"/>',
    '<path d="M6 12a6 6 0 1 0 12 0 6 6 0 1 0-12 0"/><path d="M9 13q3 4 6 0"/>',
    '<path d="m12 6 2 4 4 .5-3 3 .8 4.5-3.8-2.3L8.2 18l.8-4.5-3-3 4-.5Z"/>',
    '<path d="M7 15v-4l5-4 5 4v4l-5 3Z"/><path d="m10 13 2 1 2-1"/>'
  ];
  function avatar(index) {
    const element = document.createElement('span');
    const face = index % faces.length;
    element.className = 'nexus-avatar avatar-' + face;
    element.setAttribute('aria-hidden', 'true');
    element.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round">' + faces[face] + '</svg>';
    return element;
  }
  function avatars(node, players) {
    const count = Math.min(players.length, 12);
    const matching = new Map([...node.children].map(item => [item.dataset.player, item]));
    const nodes = players.slice(0, count).map((player, i) => {
      const key = String(player.seat ?? i);
      const element = matching.get(key) || avatar(player.seat ?? i);
      element.dataset.player = key;
      element.style.setProperty('--orbit-angle', (i * 360 / Math.max(5, count) - 125) + 'deg');
      return element;
    });
    for (const child of [...node.children]) if (!nodes.includes(child)) child.remove();
    for (const child of nodes) if (!child.parentElement) node.append(child);
  }

  function count(node, value) {
    if (node.textContent === String(value)) return;
    node.textContent = value;
    if (motion()) node.animate?.([{ transform: 'translateY(7px)', opacity: .5 }, { transform: 'none', opacity: 1 }], { duration: 330 });
  }

  function animateStage(node) {
    node.classList.remove('is-playing');
    node.querySelector('.live-confetti')?.remove();
    if (!motion()) return;
    requestAnimationFrame(() => {
      node.classList.add('is-playing');
      const sparks = document.createElement('div');
      sparks.className = 'live-confetti';
      sparks.setAttribute('aria-hidden', 'true');
      for (let i = 0; i < 36; i++) {
        const spark = document.createElement('span');
        spark.style.setProperty('--x', (i * 37 % 100) + '%');
        spark.style.setProperty('--delay', (1.15 + i * .028) + 's');
        spark.style.setProperty('--turn', (i % 2 ? 1 : -1) * (120 + i * 9) + 'deg');
        sparks.append(spark);
      }
      for (let i = 0; i < 3; i++) {
        const burst = document.createElement('i');
        burst.className = 'nexus-burst';
        burst.style.setProperty('--group', i);
        sparks.append(burst);
      }
      node.append(sparks);
    });
  }

  function renderQuestion(question, canAnswer) {
    window.AGARTUU_MATH.text(q('#qText'), question.question);
    const passage = q('#qPassage');
    passage.textContent = question.passage ? [question.passageTitle, question.passage].filter(Boolean).join('\n') : '';
    passage.classList.toggle('hide', !question.passage);
    const diagram = q('#qDiagram');
    diagram.innerHTML = question.diagram || '';
    if (question.image) {
      const image = new Image();
      image.alt = 'Суроонун тиркелген сүрөтү';
      image.className = 'live-question-image';
      image.src = question.image;
      diagram.append(image);
    }
    q('#qOpts').replaceChildren(...question.options.map((value, index) => {
      const option = document.createElement(canAnswer ? 'button' : 'div');
      option.className = canAnswer ? 'opt tap' : 'opt';
      if (canAnswer) option.type = 'button';
      option.dataset.i = String(index);
      const number = document.createElement('span');
      const label = document.createElement('span');
      number.className = 'sh';
      number.textContent = String(index + 1).padStart(2, '0');
      label.className = 'option-label';
      window.AGARTUU_MATH.text(label, value);
      option.append(number, label);
      return option;
    }));
  }

  function podium(board) {
    const node = q('#podium');
    node.replaceChildren(...board.filter(player => player.rank <= 3).map(player => {
      const card = document.createElement('div');
      const rank = document.createElement('div');
      const name = document.createElement('span');
      const score = document.createElement('span');
      card.className = 'pod p' + player.rank;
      rank.className = 'nexus-award';
      rank.textContent = String(player.rank).padStart(2, '0');
      name.className = 'nm';
      name.textContent = player.stageName ?? player.name;
      score.className = 'sc';
      score.textContent = player.score + ' упай';
      card.append(rank, name, score);
      return card;
    }));
  }

  function download(blob, name) {
    const href = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = href;
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(href), 30_000);
  }
  document.querySelectorAll('.nexus-visual').forEach(node => {
    node.addEventListener('pointermove', event => {
      if (!motion() || event.pointerType !== 'mouse') return;
      const box = node.getBoundingClientRect();
      node.style.setProperty('--tilt-x', ((event.clientX - box.left) / box.width - .5) * 20 + 'deg');
      node.style.setProperty('--tilt-y', ((event.clientY - box.top) / box.height - .5) * -14 + 'deg');
    });
    node.addEventListener('pointerleave', () => {
      node.style.removeProperty('--tilt-x');
      node.style.removeProperty('--tilt-y');
    });
  });
  setTheme('quantum');
  window.AGARTUU_NEXUS = { setTheme, quality, motion, show, timer, route, portal, avatar, avatars, count, animateStage, renderQuestion, podium, download };
})();
