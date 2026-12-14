(() => {
  'use strict';

  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const key = 'agartuu21_winter_motion';
  let status = null;
  let timer;
  let queued = false;
  let wasTesting = false;
  const personal = () => {
    try { return localStorage.getItem(key)!=='off'; } catch { return true; }
  };
  const testing = () => document.body.matches('.ag17-testing,.ag-study-testing,[data-screen="q"]') ||
    document.querySelector('#diagnosticQuestion:not([hidden]),#learningMain .learning20-question,#quiz:not([hidden]) .b15-q');
  const targets = '.ag-auth-art,.ag-hero,.ag-welcome,#ag16Sidebar,.ag181-footer';
  function garland(host) {
    const strand = document.createElement('div');
    strand.className='winter21-strand';
    strand.setAttribute('aria-hidden','true');
    for (let i=0; i<16; i++) {
      const bulb = document.createElement('i');
      bulb.style.setProperty('--bulb-delay',(-i*.34)+'s');
      strand.append(bulb);
    }
    host.prepend(strand);
    if (host.matches('.ag-hero,.ag-welcome,.ag-auth-art')) {
      const snow = document.createElement('div');
      snow.className='winter21-snow';
      snow.setAttribute('aria-hidden','true');
      for (let i=0; i<20; i++) {
        const flake=document.createElement('i');
        flake.style.cssText='--left:'+((i*37+11)%100)+'%;--size:'+(2+i%4)+'px;--speed:'+(7+i%8)+'s;--delay:'+(-i*1.31)+'s';
        snow.append(flake);
      }
      host.prepend(snow);
    }
  }
  function paint() {
    queued=false;
    const festive=Boolean(status?.enabled && Date.now()<Date.parse(status.expiresAt));
    const inTest=Boolean(testing());
    if (wasTesting && !inTest && status?.exam) refresh();
    wasTesting=inTest;
    const visible=festive && !status?.exam && !inTest;
    root.classList.toggle('winter21',visible);
    root.classList.toggle('winter21-motion',visible && !document.hidden && !reduced.matches && personal());
    if (visible) document.querySelectorAll(targets).forEach(host=>{
      if (!host.querySelector(':scope > .winter21-strand')) garland(host);
    });
    const control = document.querySelector('#winterMotion21');
    if (control) control.checked=personal();
  }
  function schedule() {
    if (!queued) { queued=true; requestAnimationFrame(paint); }
  }
  async function refresh() {
    try {
      const response=await fetch('/api/winter21',{cache:'no-store'});
      if (response.ok) status=await response.json();
    } catch {}
    clearTimeout(timer);
    const remaining=status?.expiresAt ? Date.parse(status.expiresAt)-Date.now() : 0;
    if (remaining>0) timer=setTimeout(paint,Math.min(remaining,2147483647));
    paint();
  }
  document.querySelector('#winterMotion21')?.addEventListener('change',event=>{
    try { localStorage.setItem(key,event.target.checked?'on':'off'); } catch {}
    paint();
  });
  document.addEventListener('visibilitychange',()=>{paint();if (!document.hidden) refresh();});
  reduced.addEventListener('change',paint);
  window.addEventListener('pageshow',refresh);
  window.addEventListener('storage',event=>{if(event.key===key)paint();});
  const observer=new MutationObserver(schedule);
  observer.observe(document.body,{attributes:true,attributeFilter:['class','hidden','data-screen'],childList:true,subtree:true});
  refresh();
})();
