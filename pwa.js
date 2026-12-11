(()=>{'use strict';
const standalone=()=>window.matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const installButton=()=>document.getElementById('installApp');
let prompt=null;
function sync(){const button=installButton();if(button)button.hidden=standalone();}
document.addEventListener('DOMContentLoaded',sync,{once:true});
if('serviceWorker' in navigator&&window.isSecureContext){window.addEventListener('load',()=>navigator.serviceWorker.register('/sw.js').then(reg=>reg.update()).catch(e=>console.warn('AGARTUU PWA:',e)));}
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();prompt=e;sync();});
window.addEventListener('appinstalled',()=>{prompt=null;if(installButton())installButton().hidden=true;});
document.addEventListener('click',async event=>{
 if(!event.target.closest('#installApp'))return;
 if(prompt){const p=prompt;prompt=null;try{await p.prompt();await p.userChoice;}catch(e){console.warn(e)}return;}
 const ru=document.documentElement.lang==='ru';
 alert(ru?'Android: меню Chrome → Установить приложение.\niPhone: Safari → Поделиться → На экран «Домой».\nКомпьютер: меню Chrome или Edge → Установить.':
 'Android: Chrome → ⋮ → Тиркемени орнотуу / Башкы экранга кошуу.\niPhone: Safari → Бөлүшүү → Башкы экранга кошуу.\nКомпьютер: Chrome же Edge → меню → Тиркемени орнотуу.');
});
})();
