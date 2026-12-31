(() => {
  'use strict';

  const display = matchMedia('(display-mode: standalone)');
  let installPrompt, updateNotice, requestedUpdate = false;
  const t = window.AGARTUU_I18N?.t || ((ky, ru) => document.documentElement.lang === 'ru' ? ru : ky);
  const installed = () => display.matches || navigator.standalone === true;

  function sync() { document.documentElement.classList.toggle('ag18-installed', installed()); }
  display.addEventListener('change', sync);
  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    installPrompt = event;
  });
  window.addEventListener('appinstalled', () => {
    installPrompt = null;
    document.documentElement.classList.add('ag18-installed');
  });
  sync();

  function instructions(trigger) {
    const ios = /iPad|iPhone|iPod/i.test(navigator.userAgent) ||
      (/Macintosh/i.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
    const android = /Android/i.test(navigator.userAgent);
    const steps = !isSecureContext
      ? [t('Тиркемени орнотуу үчүн сайтты HTTPS аркылуу ачыңыз.', 'Откройте сайт по HTTPS для установки приложения.')]
      : ios
        ? [t('Сайтты Safari аркылуу ачыңыз.', 'Откройте сайт в Safari.'), t('«Бөлүшүү» → «Башкы экранга кошуу».', '«Поделиться» → «На экран Домой».')]
        : android
          ? [t('Chrome менюсун ачыңыз (⋮).', 'Откройте меню Chrome (⋮).'), t('«Тиркемени орнотуу» же «Башкы экранга кошуу».', '«Установить приложение» или «Добавить на главный экран».')]
          : [t('Chrome же Edge браузеринде сайтты ачыңыз.', 'Откройте сайт в Chrome или Edge.'), t('Дарек тилкесиндеги орнотуу белгисин же менюдагы орнотуу буйругун басыңыз.', 'Нажмите значок установки в адресной строке или команду установки в меню.')];
    const dialog = document.createElement('dialog');
    dialog.className = 'ag18-install-dialog';
    dialog.setAttribute('aria-labelledby', 'ag18InstallTitle');
    dialog.innerHTML = '<h2 id="ag18InstallTitle"></h2><ul></ul><form method="dialog"><button class="ed-btn ed-primary"></button></form>';
    dialog.querySelector('h2').textContent = t('AGARTUU тиркемесин орнотуу', 'Установка AGARTUU');
    dialog.querySelector('button').textContent = t('Жабуу', 'Закрыть');
    for (const step of steps) {
      const item = document.createElement('li');
      item.textContent = step;
      dialog.querySelector('ul').append(item);
    }
    dialog.addEventListener('close', () => { dialog.remove(); trigger.focus(); }, { once:true });
    document.body.append(dialog);
    dialog.showModal();
  }

  document.addEventListener('click', async event => {
    const trigger = event.target.closest('#installApp, [data-ag-install]');
    if (!trigger || installed()) return;
    if (!installPrompt) { instructions(trigger); return; }
    const prompt = installPrompt;
    installPrompt = null;
    try { await prompt.prompt(); await prompt.userChoice; }
    catch { instructions(trigger); }
  });

  function offerUpdate(worker) {
    if (!worker || updateNotice || !navigator.serviceWorker.controller) return;
    const notice = document.createElement('aside');
    notice.className = 'ag18-update';
    notice.innerHTML = '<p role="status"></p><div><button class="ed-btn ed-primary" type="button"></button><button class="ed-btn" type="button"></button></div>';
    const status = notice.querySelector('p');
    status.textContent = t('AGARTUU жаңыртуусу даяр.', 'Доступно обновление AGARTUU.');
    const [apply, later] = notice.querySelectorAll('button');
    apply.textContent = t('Жаңыртуу', 'Обновить');
    later.textContent = t('Кийин', 'Позже');
    later.onclick = () => {notice.remove();updateNotice=null};
    apply.onclick = () => {
      if (document.querySelector('#round fieldset') || document.body.matches('.ag17-testing, .ag-study-testing') || document.querySelector('.ag18-dialog[open], [data-ag-page="subjects"] #quiz:not([hidden])')) {
        status.textContent = t('Жаңыртуудан мурда тапшырманы аяктаңыз.', 'Завершите задание перед обновлением.');
        return;
      }
      if (worker.state==='redundant'||worker.state==='activated') {
        notice.remove();updateNotice=null;return;
      }
      apply.disabled = true;
      requestedUpdate = true;
      worker.postMessage({ type:'AGARTUU_ACTIVATE' });
    };
    updateNotice = notice;
    document.body.append(notice);
  }

  if ('serviceWorker' in navigator && isSecureContext) {
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      // An update accepted in another tab must not reload an active attempt.
      if (requestedUpdate) { requestedUpdate=false;location.reload(); }
      else { updateNotice?.remove();updateNotice=null; }
    });
    window.addEventListener('load', async () => {
      try {
        const registration = await navigator.serviceWorker.register('/sw.js', { updateViaCache:'none' });
        offerUpdate(registration.waiting);
        function watch(worker) {
          if (!worker) return;
          worker.addEventListener('statechange', () => {
            if (worker.state === 'installed') offerUpdate(registration.waiting || worker);
          });
        }
        // Installed apps can stay open for days. Check when foregrounded,
        // without reloading a tab or interrupting a test.
        let lastCheck = Date.now();
        document.addEventListener('visibilitychange', () => {
          if (document.hidden || Date.now() - lastCheck < 60_000) return;
          lastCheck = Date.now();
          registration.update().catch(() => {});
          offerUpdate(registration.waiting);
        });
        // Check again on a standalone launch, including a restore from the back/forward cache.
        const check = () => registration.update().then(()=>offerUpdate(registration.waiting)).catch(()=>{});
        if(installed())check();
        window.addEventListener('online',check);
        window.addEventListener('pageshow',event=>{if(event.persisted)check()});
        watch(registration.installing);
        registration.addEventListener('updatefound', () => watch(registration.installing));
      } catch (error) { console.warn('AGARTUU PWA:', error); }
    }, { once:true });
  }
})();
