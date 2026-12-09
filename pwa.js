(()=>{'use strict';
const standalone=()=>window.matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const button=document.getElementById('installApp');let prompt=null;
if(button&&!standalone())button.hidden=false;
if('serviceWorker' in navigator&&window.isSecureContext){window.addEventListener('load',()=>navigator.serviceWorker.register('/sw.js').then(reg=>reg.update()).catch(e=>console.warn('AGARTUU PWA:',e)));}
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();prompt=e;if(button&&!standalone())button.hidden=false;});
window.addEventListener('appinstalled',()=>{prompt=null;if(button)button.hidden=true;});
if(button)button.addEventListener('click',async()=>{if(prompt){const p=prompt;prompt=null;try{await p.prompt();await p.userChoice;}catch(e){console.warn(e)}return;}alert('Android: Chrome → ⋮ → Установить приложение / Добавить на главный экран.\niPhone: Safari → Поделиться → На экран «Домой».\nКомпьютер: Chrome же Edge → меню → Установить приложение.');});
})();
