(() => {
  'use strict';

  const t=(a,b)=>document.documentElement.lang==='ru'?b:a;
  function caption(ky,ru) {
    const span = document.createElement('span');
    Object.assign(span.dataset,{ky,ru});
    span.textContent = t(ky,ru);
    return span;
  }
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
  summary.append(caption('Үн жана кыймыл','Звук и движение'));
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
    if(name==='anthem'){
      // Original four-bar fanfare. Schedule chords against the audio clock.
      const bars=[[38,50,57,62,66],[35,47,54,62,69],[31,43,55,59,66],[33,45,52,61,69]];
      bars.forEach((chord,i)=>chord.forEach((key,j)=>{
        const voice=context.createOscillator(), gain=context.createGain();
        const at=context.currentTime+i*.75+j*.025;
        voice.type=j===0?'sine':'triangle';
        voice.frequency.value=440*2**((key-69)/12);
        gain.gain.setValueAtTime(0,at);
        gain.gain.linearRampToValueAtTime(settings.music*.00036,at+.09);
        gain.gain.exponentialRampToValueAtTime(.0001,at+1.08);
        voice.connect(gain).connect(context.destination);
        active.push({channel,oscillator:voice});
        voice.onended=()=>{active=active.filter(item=>item.oscillator!==voice)};
        voice.start(at);voice.stop(at+1.1);
      }));
      return;
    }
    const step = channel === 'music' ? .37 : name === 'countdown' ? 1 : .13;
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
  for (const [key, title] of [['music', caption('Музыканын үнү','Громкость музыки')], ['effects', caption('Эффекттердин үнү','Громкость эффектов')]]) {
    const label = document.createElement('label');
    label.append(title, ' ');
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
  quality.append(caption('Кыймыл сапаты ','Качество анимации '));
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
  window.AGARTUU_SOUND = { silence(){stop('effects')}, effect(name) { clip(name, 'effects'); }, scene: playScene };
})();
