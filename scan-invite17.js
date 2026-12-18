(() => {
  'use strict';
  let decoder;
  function loadDecoder() {
    if (!decoder) decoder = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = '/assets/jsqr.js';
      script.onload = () => window.jsQR ? resolve(window.jsQR) : reject(new Error('QR unavailable'));
      script.onerror = () => reject(new Error('QR unavailable'));
      document.head.append(script);
    }).catch(error => { decoder = null; throw error; });
    return decoder;
  }
  function invitation(value, spec) {
    if (spec.pattern.test(value)) return value.toUpperCase();
    try {
      const url = new URL(value);
      const code = url.searchParams.get(spec.key) || '';
      if (url.origin === location.origin && url.pathname === spec.path && !url.username && !url.password && spec.pattern.test(code))
        return code.toUpperCase();
    } catch {}
    return null;
  }

  function mount(root, spec) {
    const t = window.AGARTUU16?.t || window.AGARTUU_I18N?.t || (ky => ky);
    function setLabel(node, ky, ru) {
      // The account language can arrive after the scanner has mounted.
      Object.assign(node.dataset, { ky, ru });
      node.textContent = t(ky, ru);
    }
    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = spec.buttonClass || 'ag16-btn';
    const video = document.createElement('video');
    video.muted = true;
    video.playsInline = true;
    video.hidden = true;
    video.style.cssText = 'width:100%;max-width:450px;max-height:36vh;object-fit:contain;border-radius:10px';
    const notice = document.createElement('p');
    notice.setAttribute('role', 'status');
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d', { willReadFrequently: true });
    let stream, timer, generation = 0, active = false;
    const buttonLabel = () => {
      if (active) setLabel(toggle, 'Камераны жабуу', 'Закрыть камеру');
      else setLabel(toggle, 'QR камераны ачуу', 'Открыть QR-камеру');
      toggle.setAttribute('aria-expanded', String(active));
    };
    function close() {
      generation++;
      active = false;
      clearTimeout(timer);
      stream?.getTracks().forEach(track => track.stop());
      stream = null;
      video.srcObject = null;
      video.hidden = true;
      buttonLabel();
    }
    toggle.onclick = async () => {
      if (active) { close(); return; }
      active = true;
      const request = ++generation;
      buttonLabel();
      setLabel(notice, '', '');
      try {
        const camera = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' } } });
        if (request !== generation || !root.isConnected) { camera.getTracks().forEach(track => track.stop()); return; }
        stream = camera;
        video.srcObject = stream;
        await video.play();
        const decode = await loadDecoder();
        if (request !== generation) return;
        video.hidden = false;
        function read() {
          if (!root.isConnected) { close(); return; }
          if (video.videoWidth && video.readyState >= 2) {
            const scale = Math.min(1, 640 / Math.max(video.videoWidth, video.videoHeight));
            const width = Math.round(video.videoWidth * scale);
            const height = Math.round(video.videoHeight * scale);
            if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height; }
            context.drawImage(video, 0, 0, width, height);
            const decoded = decode(context.getImageData(0, 0, width, height).data, width, height, { inversionAttempts: 'dontInvert' });
            if (decoded) {
              const code = invitation(decoded.data.trim(), spec);
              if (code) { close(); setLabel(notice, 'QR код табылды.', 'QR-код распознан.'); spec.onCode(code); return; }
              setLabel(notice, 'Бул чакыруу ушул сайтка тиешелүү эмес.', 'Это приглашение выпущено для другого сайта или раздела.');
            }
          }
          timer = setTimeout(read, 170);
        }
        read();
      } catch {
        if (request !== generation) return;
        close();
        setLabel(notice, 'Камера жеткиликсиз. Чакыруу кодун кол менен жаз.', 'Камера недоступна. Введите код приглашения вручную.');
        spec.onFailure?.();
      }
    };
    window.addEventListener('pagehide', () => { if (active) close(); });
    document.addEventListener('visibilitychange', () => { if (active && document.hidden) close(); });
    buttonLabel();
    root.append(toggle, video, notice);
    return { close };
  }
  window.AGARTUU_SCAN_INVITE = { mount };
})();
