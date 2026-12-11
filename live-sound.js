(() => {
  'use strict';

  const patterns = {
    lobby: [48, 55, 60, 55],
    question: [50, 57, 62, 64, 57, 62],
    countdown: [64, 64, 64, 76],
    last: [72],
    correct: [67, 72, 76],
    ranking: [62, 69],
    finale: [60, 64, 67, 72, 76, 79, 84]
  };
  const settings = { music: 0, effects: 0 };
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
      if (context.createStereoPanner) {
        const panner = context.createStereoPanner();
        panner.pan.value = name === 'finale' ? (index - 3) / 5 : (index % 3 - 1) * .24;
        gain.connect(panner).connect(context.destination);
      } else gain.connect(context.destination);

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
  const quality = document.createElement('label');
  const select = document.createElement('select');
  quality.textContent = 'Кыймыл сапаты ';
  for (const [value, text] of [['auto', 'Авто'], ['lite', 'LITE'], ['ultra', 'ULTRA']]) select.add(new Option(text, value));
  try {
    const saved = localStorage.getItem('agartuu_nexus_quality') ||
      (localStorage.getItem('agartuu_live_lite') === 'true' ? 'lite' : 'auto');
    if (['auto', 'lite', 'ultra'].includes(saved)) select.value = saved;
  } catch {}
  window.AGARTUU_NEXUS.quality(select.value);
  select.onchange = () => {
    window.AGARTUU_NEXUS.quality(select.value);
    try { localStorage.setItem('agartuu_nexus_quality', select.value); } catch {}
  };
  quality.append(select);
  controls.append(quality);
  window.AGARTUU_SOUND = { effect(name) { clip(name, 'effects'); }, scene: playScene };
})();
