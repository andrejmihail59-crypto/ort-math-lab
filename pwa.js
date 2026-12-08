(() => {
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(err => console.warn('PWA offline cache:', err)));
  }
  let installPrompt = null;
  const installButton = document.getElementById('installApp');
  if(installButton && !window.matchMedia('(display-mode: standalone)').matches) installButton.hidden=false;
  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault(); installPrompt = event;
    const button = document.getElementById('installApp');
    if (button) button.hidden = false;
  });
  window.addEventListener('appinstalled', () => {
    installPrompt = null;
    const button = document.getElementById('installApp');
    if (button) { button.hidden = true; button.textContent = '✓ Колдонмо орнотулду'; }
  });
  document.addEventListener('click', async event => {
    const button = event.target.closest('#installApp');
    if (!button) return;
    if (installPrompt) {
      installPrompt.prompt();
      await installPrompt.userChoice;
      installPrompt = null;
    } else {
      alert('iPhone: Safari → Share → Add to Home Screen. Android: Chrome менюсу → Install app же Add to Home screen.');
    }
  });
})();
