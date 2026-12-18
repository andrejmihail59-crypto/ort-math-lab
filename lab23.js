(async()=>{
  'use strict';
  await window.AGARTUU16.account.catch(()=>null);
  const {t}=window.AGARTUU_I18N;
  const $=id=>document.getElementById(id), canvas=$('scene'), ctx=canvas.getContext('2d');
  const fields={math:'Математика',physics:'Физика',chemistry:'Химия',biology:'Биология',geography:'География'};
  const models=window.AG23_MODELS, select=$('models23');
  const label=m=>t(...m.title);
  const button=(parent,name,fn)=>{
    const b=document.createElement('button');b.type='button';b.textContent=name;b.onclick=fn;parent.append(b);return b;
  };
  const fmt=value=>Number(value.toFixed(2)).toLocaleString(window.AGARTUU_I18N.language,{useGrouping:false});
  const rule=m=>t(m.rule[0],m.rule[1]||m.rule[0]);
  let model,values,yaw,tilt,zoom,time,playing=false,visible=true,last=0,frame=0,focus='',prediction;
  const dynamic=new Set(['newton','fall','slope','throw','series','parallel','field','pendulum','spring','reaction','plant','heart','lungs','circulation']);
  const play=button($('controls'),'',()=>{playing=!playing;animate()});
  const scale=delta=>{zoom=Math.max(.45,Math.min(2.5,zoom+delta));paint()};
  for(const [sign,d] of [['−',-.15],['+',.15]])button($('controls'),sign,()=>scale(d));
  button($('controls'),t('Калыбына келтирүү','Сбросить'),()=>load(model));
  function animate(){
    cancelAnimationFrame(frame);
    play.textContent=playing?t('Токтотуу','Пауза'):t('Иштетүү','Запустить');
    last=0;
    if(!playing||!visible||document.hidden)return;
    function tick(now){
      if(now-last>=40){
        const elapsed=last?Math.min(100,now-last):0;
        last=now;
        if(dynamic.has(model.id))time=(time+elapsed/4000)%1;
        else yaw+=elapsed/2600;
        paint();
      }
      frame=requestAnimationFrame(tick);
    }
    frame=requestAnimationFrame(tick);
  }
  document.addEventListener('visibilitychange',animate);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;animate()}).observe(canvas);
  window.addEventListener('pagehide',()=>{playing=false;animate()});
  function scene(){
    const shapes=[],parts=new Set();
    let section='';
    const push=(kind,points,color,size=1,text='')=>shapes.push({kind,points,color,size,text,section});
    model.build({time,part(ky,ru){section=ky?t(ky,ru):'';if(section)parts.add(section)},
      face:(ps,c)=>push('face',ps,c),line:(ps,c,n=2)=>push('line',ps,c,n),
      ball:(p,r,c)=>push('ball',[p],c,r),label:(p,text)=>push('label',[p],'#fff',1,text)
    },...values);
    return {shapes,parts};
  }
  function paint(){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h)return;
    const ratio=Math.min(devicePixelRatio||1,w<500?1.35:1.75);
    if(canvas.width!==Math.round(w*ratio)||canvas.height!==Math.round(h*ratio)){
      canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
    }
    ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,w,h);
    const {shapes}=scene(),pts=shapes.flatMap(o=>o.points);
    const center=[0,1,2].map(i=>{const ns=pts.map(p=>p[i]);return (Math.max(...ns)+Math.min(...ns))/2});
    const span=Math.max(1,...shapes.flatMap(o=>o.points.map(p=>Math.hypot(...p.map((x,i)=>x-center[i]))+(o.kind==='ball'?o.size:0))));
    // Keep changes in size visible even when fitting similar solids to the viewport.
    const factor=model.subject==='math'&&!['point','vector'].includes(model.id)
      ?Math.sqrt(values[0]/model.vars[0].max):1;
    const unit=Math.min(w,h)*.39*zoom*factor;
    const project=p=>window.AGARTUU_MATH_STUDIO.project(p.map((x,i)=>(x-center[i])/span),yaw,tilt,[w/2,h/2],unit);
    for(const o of shapes){
      o.ps=o.points.map(project);
      o.depth=o.kind==='label'?-100:o.ps.reduce((sum,p)=>sum+p[2],0)/o.ps.length;
    }
    ctx.lineJoin=ctx.lineCap='round';
    for(const {kind,ps,section,color,size,text} of shapes.sort((a,b)=>b.depth-a.depth)){
      const [x,y,z]=ps[0];
      ctx.globalAlpha=focus&&section!==focus?.15:1;
      ctx.strokeStyle=ctx.fillStyle=color;
      ctx.beginPath();
      if(kind==='ball'){
        const r=unit*size/span*8/(8+z);
        const grad=ctx.createRadialGradient(x-r*.35,y-r*.4,r*.03,x,y,r);
        grad.addColorStop(0,'#fff');grad.addColorStop(.36,color);grad.addColorStop(1,'#05203a');
        ctx.fillStyle=grad;ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
      }else if(kind==='label'){
        ctx.font='bold 15px sans-serif';ctx.textAlign='center';ctx.lineWidth=3;ctx.strokeStyle='#05213a';ctx.strokeText(text,x,y-7);ctx.fillText(text,x,y-7);
      }else{
        ctx.moveTo(x,y);for(const [u,v] of ps.slice(1))ctx.lineTo(u,v);
        if(kind==='face'){ctx.closePath();ctx.fillStyle=color+'4a';ctx.fill()}
        ctx.lineWidth=size;ctx.stroke();
      }
    }
    ctx.globalAlpha=1;
  }
  function update(){
    const result=model.value(...values);
    const expressions=rule(model).split(' · ');
    $('formula').textContent=result.map((v,i)=>expressions[i]+' → '+fmt(v)).join('\n');
    const variable=model.vars[0],newValues=values.slice();
    newValues[0]=values[0]===variable.max?variable.min:Math.min(variable.max,values[0]+variable.step);
    prediction=model.value(...newValues)[0];
    const key=expressions[0].split(/=|≈/)[0].trim();
    $('ask').textContent=variable.symbol+' = '+fmt(newValues[0])+' → '+key+' = ? '+t('Жүздүк үлүшкө чейин тегеректе.','Округлите до сотых.');
    $('predict').reset();$('answer').textContent='';paint();
  }
  $('predict').onsubmit=event=>{
    event.preventDefault();
    const value=event.target.querySelector('input').value.trim().replace(',','.');
    const ok=/^-?\d+(\.\d+)?$/.test(value)&&Math.abs(Number(value)-prediction)<=.0050001;
    $('answer').textContent=(ok?t('Туура! ','Верно! '):t('Формуланы текшер. ','Проверьте подстановку. '))+rule(model).split(' · ')[0]+' → '+fmt(prediction);
  };
  function load(m){
    model=m;values=m.vars.map(v=>v.value);focus='';yaw=-.58;tilt=.36;time=0;zoom=1;playing=false;animate();
    canvas.setAttribute('aria-label',label(m)+t(' · Жебелер менен бургула',' · Вращайте стрелками'));
    $('course23').textContent=fields[m.subject]+' →';$('course23').href='subject15.html?subject='+m.subject;
    $('fields23').replaceChildren();
    for(const [field,name] of Object.entries(fields)){
      const b=button($('fields23'),name,()=>{location.hash=models.find(x=>x.subject===field).id});
      b.setAttribute('aria-pressed',field===m.subject);
    }
    select.setAttribute('aria-label',t('Модель','Модель'));
    select.replaceChildren(...models.filter(x=>x.subject===m.subject).map(x=>new Option(label(x),x.id)));select.value=m.id;
    $('rule').textContent=rule(m);
    $('lesson').replaceChildren(window.AG23_LESSON(m));
    $('variables').replaceChildren();
    m.vars.forEach(({symbol,min,max,step,value},i)=>{
      const field=document.createElement('label'),input=document.createElement('input'),title=document.createElement('span');
      Object.assign(input,{type:'range',min,max,step,value});
      input.oninput=()=>{values[i]=input.valueAsNumber;title.textContent=symbol+' = '+fmt(values[i]); update()};
      title.textContent=symbol+' = '+fmt(value);field.append(title,input);$('variables').append(field);
    });
    const hint=t('Буруу үчүн сүйрөңүз. ','Перетащите для вращения. ')+
      (m.subject==='biology'?t('Окуу схемасы. Бөлүгүн тандаңыз.','Учебная схема. Выберите часть.'):
      m.subject==='chemistry'?t('Түстөр шарттуу, масштаб сакталган эмес.','Условные цвета и размеры, без соблюдения масштаба.'):
      dynamic.has(m.id)?t('Кыймыл жай көрсөтүлөт, убакыт шарттуу.','Движение показано в условном времени.'):'');
    $('parts').replaceChildren();$('explain').textContent=hint;
    for(const text of scene().parts){
      const b=button($('parts'),text.split(' ').slice(0,2).join(' '),()=>{
        focus=focus===text?'':text;
        for(const node of $('parts').children)node.setAttribute('aria-pressed',node===b&&Boolean(focus));
        $('explain').textContent=focus||hint;paint();
      });
    }
    update();
  }
  let drag;
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=e};
  canvas.onpointermove=e=>{if(!drag)return;yaw+=(e.clientX-drag.clientX)/95;tilt+=(e.clientY-drag.clientY)/95;drag=e;paint()};
  canvas.onlostpointercapture=()=>{drag=null};
  canvas.onkeydown=e=>{
    if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key))return;
    e.preventDefault();yaw+=e.key==='ArrowRight'?.14:e.key==='ArrowLeft'?-.14:0;tilt+=e.key==='ArrowUp'?.14:e.key==='ArrowDown'?-.14:0;paint();
  };
  select.onchange=()=>{location.hash=select.value};
  function open(){load(models.find(m=>m.id===location.hash.slice(1))||models[0])}
  open();window.addEventListener('hashchange',open);new ResizeObserver(paint).observe(canvas);
})();
