(() => {
  'use strict';
  const NS='http://www.w3.org/2000/svg';
  const t=(ky,ru)=>window.AGARTUU16.t(ky,ru);
  function draw(parent,mode) {
    if (!mode) return;
    const panel=document.createElement('section');
    panel.className='ag-learning-widget';
    const title=document.createElement('h3');
    const label=document.createElement('label');
    const range=document.createElement('input');
    range.type='range'; range.min='1'; range.max='6'; range.value='3';
    label.textContent=t('Маанини өзгөртүп көр','Измените значение');
    label.append(range);
    const svg=document.createElementNS(NS,'svg');
    svg.setAttribute('viewBox','0 0 320 164');
    svg.setAttribute('role','img');
    const caption=document.createElement('output');
    const names = {
      line:t('Графиктин жантаюусу','Наклон графика'), fraction:t('Бирдиктин бөлүктөрү','Части целого'),
      angle:t('Бир жактуу бурчтар','Внутренние односторонние углы'),
      distribution:t('Бүтүндүн пайыздык бөлүгү','Процентная доля целого'),
      volume:t('Призманын катмарлары','Слои призмы'), numberline:t('Сан огундагы аралыктар','Расстояния на прямой')
    };
    if(!names[mode])return;
    title.textContent=names[mode];
    const marker=(x,y,text)=>'<text x="'+x+'" y="'+y+'" fill="currentColor" font-size="13">'+text+'</text>';
    const path=d=>'<path d="'+d+'" fill="none" stroke="currentColor" stroke-width="2"/>';
    const rect=(x,y,w,h,on)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+(on?'#e8b74f':'none')+'" stroke="currentColor"/>';
    function render(){
      const n=Number(range.value);
      let graphic='', output='';
      if(mode==='line'){
        const k=n-3;
        graphic=path('M32 82H291 M159 15V149')+path('M69 '+(82+18*k)+'L249 '+(82-18*k))+
          marker(295,86,'x')+marker(163,15,'y')+marker(166,99,'0');
        output='y = '+k+'x';
      } else if(mode==='angle'){
        const a=30+15*n;
        const dx=45/Math.tan(a*Math.PI/180);
        graphic=path('M34 38H290 M34 128H290 M'+(163+dx*1.5)+' 15 L'+(163-dx*1.5)+' 150')+
          marker(164+dx,56,a+'°')+marker(164-dx,115,(180-a)+'°');
        output=a+'° + '+(180-a)+'° = 180°';
      } else if(mode==='numberline'){
        const x=38+n*35;
        graphic=path('M35 85H290 M'+x+' 65V103 M108 70V103 M248 70V103')+
          marker(x-3,59,n)+marker(106,124,'2')+marker(248,124,'6');
        output='|'+n+'−2| = '+Math.abs(n-2)+' · |'+n+'−6| = '+Math.abs(n-6);
      } else if(mode==='volume'){
        for(let j=0;j<n;j++) graphic+=path('M72 '+(126-j*15)+'h123l45 -19h-123Z');
        graphic+=path('M72 126V'+(126-(n-1)*15)+' M195 126V'+(126-(n-1)*15)+' M240 107V'+(107-(n-1)*15));
        output='V = 12 · '+n+' = '+(12*n)+' '+t('см³','см³');
      } else {
        const total=mode==='fraction'?6:10;
        for(let j=0;j<total;j++) graphic+=rect(30+j*26,63,26,33,j<n);
        output=mode==='fraction'?n+' / '+total:n*10+'%';
      }
      svg.innerHTML=graphic;
      svg.setAttribute('aria-label',names[mode]+' · '+output);
      caption.textContent=output;
    }
    range.addEventListener('input',render);
    panel.append(title,label,svg,caption);
    parent.append(panel);
    render();
  }
  window.AGARTUU_TOPIC_VISUAL193={draw};
})();
