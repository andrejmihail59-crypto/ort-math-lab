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
    strand.innerHTML='<svg class="winter21-wire" viewBox="0 0 100 16" preserveAspectRatio="none" focusable="false"><path d="M0 4Q12.5 20 25 4Q37.5 20 50 4Q62.5 20 75 4Q87.5 20 100 4" fill="none" stroke="currentColor" stroke-width="1.4" vector-effect="non-scaling-stroke"/></svg>';
    for (let i=0; i<16; i++) {
      const bulb = document.createElement('i');
      const offset=(i+.5)/16;
      const scallop=(offset*4)%1;
      bulb.style.setProperty('--bulb-x',(offset*100)+'%');
      bulb.style.setProperty('--bulb-y',(7+32*scallop*(1-scallop))+'px');
      bulb.style.setProperty('--bulb-angle',((.5-scallop)*30)+'deg');
      bulb.style.setProperty('--bulb-color',['#ffdc8a','#ffe8b0','#f6ab5e','#fff0cf'][i%4]);
      bulb.style.setProperty('--bulb-delay',(-i*.51)+'s');
      bulb.style.setProperty('--bulb-speed',(4.6+i%5*.65)+'s');
      strand.append(bulb);
    }
    host.prepend(strand);
    if (host.matches('.ag-hero,.ag-welcome,.ag-auth-art')) {
      const snow = document.createElement('div');
      snow.className='winter21-snow';
      snow.setAttribute('aria-hidden','true');
      for (let i=0; i<20; i++) {
        const flake=document.createElement('i');
        flake.style.setProperty('--left',((i*37+11)%100)+'%');
        flake.style.setProperty('--size',(2+i%4)+'px');
        flake.style.setProperty('--speed',(8+i%8)+'s');
        flake.style.setProperty('--delay',(-i*1.31)+'s');
        flake.style.setProperty('--flake-opacity',String(.37+i%4*.11));
        flake.style.setProperty('--sway',(i%2===0 ? 15 : -17)+'px');
        flake.style.setProperty('--drift',(i%2===0 ? 38 : -29)+'px');
        if (i%4===0) {
          flake.className='winter21-crystal';
          flake.innerHTML='<svg viewBox="0 0 16 16" focusable="false"><path d="M8 1v14M2 4.5l12 7m0-7-12 7m4.5-9L8 4l1.5-1.5m-3 11L8 12l1.5 1.5" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="1.15"/></svg>';
        }
        snow.append(flake);
      }
      host.prepend(snow);
    }
  }
  function paint() {
    queued=false;
    const festive=Boolean(status?.enabled && Date.now()<Date.parse(status.expiresAt));
    root.classList.toggle('ag21-season',festive);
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
  window.addEventListener('ag:winter-setting',refresh);
  window.addEventListener('storage',event=>{
    if(event.key===key)paint();
    if(event.key==='agartuu21_winter_refresh')refresh();
  });
  const observer=new MutationObserver(schedule);
  observer.observe(document.body,{attributes:true,attributeFilter:['class','hidden','data-screen'],childList:true,subtree:true});
  refresh();
})();
