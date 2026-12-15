(() => {
  'use strict';
  const root=document.documentElement;
  const standard='/icons/agartuu-standard.png';
  const winter='/icons/agartuu-winter.png';
  const candidates='img[src$="icons/agartuu-standard.png"],img[src$="icons/agartuu-winter.png"],link[rel="icon"],link[rel="apple-touch-icon"]';
  let pending=false;
  function sync() {
    pending=false;
    const seasonal=root.classList.contains('ag21-season');
    const source=seasonal?winter:standard;
    for (const element of document.querySelectorAll(candidates)) {
      const attribute=element.tagName==='IMG'?'src':'href';
      if (element.getAttribute(attribute)!==source) element.setAttribute(attribute,source);
    }
    const manifest=document.querySelector('link[rel="manifest"]');
    const href='/manifest.webmanifest'+(seasonal?'?edition=winter':'');
    if (manifest && manifest.getAttribute('href')!==href) manifest.setAttribute('href',href);
  }
  function schedule() { if (!pending) { pending=true;requestAnimationFrame(sync); } }
  const observer=new MutationObserver(schedule);
  observer.observe(document.body,{childList:true,subtree:true});
  observer.observe(root,{attributeFilter:['class']});
  if (!document.querySelector('script[src*="/winter21.js"]')) {
    fetch('/api/winter21',{cache:'no-store'}).then(response=>response.ok?response.json():null).then(data=>{
      if (!data?.enabled || Date.now()>=Date.parse(data.expiresAt)) return;
      root.classList.add('ag21-season');
      const delay=Date.parse(data.expiresAt)-Date.now();
      setTimeout(()=>root.classList.remove('ag21-season'),Math.min(delay,2147483647));
    }).catch(()=>{});
  }
  sync();
})();
