(() => {
  'use strict';

  const patterns = {
    lobby: [48, 55, 60, 55],
    question: [50, 57, 62, 64, 57, 62],
    countdown: [64, 64, 64, 76],
    last: [72],
    correct: [67, 72, 76],
    incorrect: [57, 50],
    ranking: [62, 69],
    finale: [60, 64, 67, 72, 76, 79, 84]
  };
  const settings = { music: 0, effects: 0 };
  try {
    const theme = localStorage.getItem('ort14_theme');
    document.body.classList.toggle('dark', theme ? theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches);
  } catch {}
  const controls = document.createElement('details');
  const summary = document.createElement('summary');
  summary.textContent = 'Үн жана кыймыл';
  controls.className = 'live-sound-controls';
  controls.append(summary);
  document.querySelector('.mp-top')?.after(controls);
  let context, scene = null, loop, active = [];
  try {
    const saved = JSON.parse(localStorage.getItem('agartuu_live_sound') || '{}');
    for (const key of Object.keys(settings)) if (Number.isFinite(saved[key])) settings[key] = Math.max(0, Math.min(100, saved[key]));
  } catch {}
  function startAudio() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    context ||= new Audio();
    context.resume().catch(() => {});
  }
  document.addEventListener('pointerdown', () => {
    if (settings.music || settings.effects) startAudio();
  }, { passive: true });
  function clip(name, channel) {
    if (!context || context.state !== 'running' || !settings[channel]) return;
    const step = channel === 'music' ? .37 : name === 'countdown' ? .82 : .13;
    patterns[name].forEach((note, index) => {
      const oscillator = context.createOscillator(), gain = context.createGain();
      const start = context.currentTime + index * step;
      const end = start + step * .75;
      oscillator.type = channel === 'music' ? 'sine' : 'triangle';
      oscillator.frequency.value = 440 * Math.pow(2, (note - 69) / 12);
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(settings[channel] / 100 * (channel === 'music' ? .045 : .12), start + .015);
      gain.gain.exponentialRampToValueAtTime(.001, end);
      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.start(start);
      oscillator.stop(end);
      active.push({ channel, oscillator });
      oscillator.onended = () => { active = active.filter(item => item.oscillator !== oscillator); };
    });
  }
  function stop(channel) {
    for (const item of active.filter(item => item.channel === channel)) {
      try { item.oscillator.stop(); } catch {}
    }
  }
  function playScene(next) {
    clearInterval(loop);
    stop('music');
    scene = next;
    if (!next || !settings.music) return;
    clip(next, 'music');
    loop = setInterval(() => clip(next, 'music'), 3100);
  }
  for (const [key, title] of [['music', 'Музыканын үнү'], ['effects', 'Эффекттердин үнү']]) {
    const label = document.createElement('label');
    label.textContent = title + ' ';
    const range = document.createElement('input');
    range.type = 'range';
    range.min = '0';
    range.max = '100';
    range.value = settings[key];
    range.oninput = () => {
      startAudio();
      settings[key] = Number(range.value);
      try { localStorage.setItem('agartuu_live_sound', JSON.stringify(settings)); } catch {}
      if (key === 'music') playScene(scene);
      else { stop(key); clip('ranking', key); }
    };
    label.append(range);
    controls.append(label);
  }
  const lite = document.createElement('label');
  const toggle = document.createElement('input');
  toggle.type = 'checkbox';
  try { toggle.checked = localStorage.getItem('agartuu_live_lite') === 'true'; } catch {}
  const setLite = () => document.body.classList.toggle('live-lite', toggle.checked);
  setLite();
  toggle.onchange = () => {
    setLite();
    try { localStorage.setItem('agartuu_live_lite', String(toggle.checked)); } catch {}
  };
  lite.append(toggle, ' Lite Mode');
  controls.append(lite);
  window.AGARTUU_SOUND = { effect(name) { clip(name, 'effects'); }, scene: playScene };
})();
