(() => {
  'use strict';

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const installed = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const seen = new Set();
  function once(key) {
    if (seen.has(key)) return false;
    seen.add(key);
    try {
      if (sessionStorage.getItem('ag18:' + key)) return false;
      sessionStorage.setItem('ag18:' + key, '1');
    } catch {}
    return true;
  }
  function counters(root) {
    if (reduced.matches) return;
    const fields = [...root.querySelectorAll('[data-ag-count]')].map(el => ({
      el, target: Number(el.dataset.agCount), final: el.textContent
    })).filter(row => Number.isFinite(row.target) && row.target > 0);
    if (!fields.length) return;
    let started;
    function frame(time) {
      started ??= time;
      const elapsed = Math.min(1, (time - started) / 300);
      for (const {el, target, final} of fields) {
        if (el.isConnected) el.textContent = elapsed === 1 ? final : Math.round(target * (1 - (1 - elapsed) ** 3));
      }
      if (elapsed < 1 && !reduced.matches && fields.some(row => row.el.isConnected)) requestAnimationFrame(frame);
      else fields.forEach(({el, final}) => { el.textContent = final; });
    }
    requestAnimationFrame(frame);
  }
  function celebrate(parent, key) {
    if (!parent?.isConnected || reduced.matches || !once('celebrate:' + key)) return;
    const burst = document.createElement('div');
    burst.className = 'ag18-confetti';
    burst.setAttribute('aria-hidden', 'true');
    for (let index = 0; index < 12; index++) {
      const angle = Math.PI * index / 6;
      const particle = document.createElement('i');
      const distance = 29 + index % 4 * 15;
      particle.style.setProperty('--ag-x', Math.round(Math.cos(angle) * distance) + 'px');
      particle.style.setProperty('--ag-y', Math.round(Math.sin(angle) * distance) + 'px');
      particle.style.setProperty('--ag-rotation', (75 + index * 81) + 'deg');
      burst.append(particle);
    }
    parent.prepend(burst);
    setTimeout(() => burst.remove(), 700);
  }
  if (installed && !reduced.matches && once('splash')) {
    const splash = document.createElement('div');
    splash.className = 'ag18-splash';
    splash.setAttribute('aria-hidden', 'true');
    const brand = document.createElement('img');
    brand.src = '//icons/agartuu-standard.png';
    brand.width = brand.height = 72;
    brand.alt = '';
    splash.append(brand);
    document.body.append(splash);
    setTimeout(() => splash.remove(), 430);
  }
  function achievements(root, profileId) {
    if (reduced.matches) return;
    for (const item of root.querySelectorAll('[data-ag-achievement]')) {
      if (once('achievement:' + profileId + ':' + item.dataset.agAchievement)) item.classList.add('ag18-earned');
    }
  }
  window.AGARTUU_MOTION = { counters, celebrate, achievements };
})();
