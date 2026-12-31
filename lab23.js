(async()=>{
  'use strict';
  const stamp=new URL(document.currentScript.src).search;
  function mount(root,choices,exam=false){
  const events=new AbortController();
  let destroyed=false,engine=null,ctx=null,partNames=[];
  const embedded=Boolean(choices);
  if(embedded){
    const panel=exam?'':`<section class="ag16-panel"><select id="models23"></select><p id="rule"></p>
      <div id="variables"></div><output id="formula"></output>
      <form id="predict"><h3></h3><label><span id="ask"></span><input inputmode="decimal" required maxlength="18"></label>
      <button type="submit" class="ag16-btn"></button><p id="answer" role="status"></p></form></section>`;
    root.innerHTML=`<div class="experiment"><section><div class="stage"><canvas id="scene" tabindex="0"></canvas><div id="controls"></div></div>
      ${exam?'':'<div id="parts"></div><p id="explain" aria-live="polite"></p><div id="lesson"></div>'}</section>${panel}</div>`;
  }
  const {t}=window.AGARTUU_I18N;
  const $=id=>root.querySelector('#'+id), canvas=$('scene');
  if(embedded && !exam){
    $('predict').querySelector('h3').textContent=t('Тирүү тапшырма','Живое задание');
    $('predict').querySelector('button').textContent=t('Текшерүү','Проверить');
  }
  const fields={math:'Математика',physics:'Физика',chemistry:'Химия',biology:'Биология',geography:'География'};
  const models=embedded?window.AG23_MODELS:window.AG23_MODELS.concat(window.AG31_DETAILS||[]), select=$('models23');
  const label=m=>t(...m.title);
  const button=(parent,name,fn)=>{
    const b=document.createElement('button');b.type='button';b.textContent=name;b.onclick=fn;parent.append(b);return b;
  };
  const fmt=value=>Number(value.toFixed(2)).toLocaleString(window.AGARTUU_I18N.language,{useGrouping:false});
  const rule=m=>t(m.rule[0],m.rule[1]||m.rule[0]);
  let model,values,yaw,tilt,zoom,time,playing=false,visible=true,last=0,frame=0,focus='',prediction;
  const dynamic=new Set(['newton','fall','slope','throw','series','parallel','field','pendulum','spring','reaction','plant','heart','lungs','circulation']);
  for(const m of models)if(m.moving)dynamic.add(m.id);
  const play=button($('controls'),'',()=>{if(model.oneShot&&time>=1)time=0;playing=!playing;animate();if(!playing)paint()});
  const scale=delta=>{zoom=Math.max(.45,Math.min(exam?2.5:model.id==='plant'&&cut<1?52:6,zoom+delta));paint()};
  for(const [sign,d] of [['−',-.15],['+',.15]])button($('controls'),sign,()=>scale(d));
  button($('controls'),t('Калыбына келтирүү','Сбросить'),()=>load(model));
  const stage=canvas.parentElement;
  const gauge=document.createElement('div');
  gauge.className='lab-measure28';gauge.hidden=true;
  const diagram=document.createElementNS('http://www.w3.org/2000/svg','svg');
  diagram.setAttribute('viewBox','0 0 104 88');
  diagram.setAttribute('aria-hidden','true');
  diagram.innerHTML='<path fill="#ffbe62" d="M35 45h3v23h4l-5.5 10L31 68h4z"/><text x="48" y="74">mg</text>'+
    '<g fill="#53e2cf"><path d="M35 43h3V18h4l-5.5-10L31 18h4z"/><text x="48" y="17"></text></g>'+
    '<g fill="#86bcff"><path d="M37 43h41v-4l10 5-10 5v-4H37z"/><text x="74" y="36">F</text></g>'+
    '<circle cx="36.5" cy="44" r="4" fill="#fff"/>';
  const [up,right]=diagram.querySelectorAll('g');
  const meters=Array.from({length:6},()=>document.createElement('span'));
  const readings=document.createElement('div');readings.append(...meters);
  gauge.append(diagram,readings);
  $('controls').before(gauge);
  const timeline=document.createElement('label'),scrub=document.createElement('input'),phase=document.createElement('span');
  timeline.className='lab-time30';timeline.hidden=true;
  scrub.type='range';scrub.min=0;scrub.max=1000;scrub.step=1;
  timeline.append(t('Жүрүшү','Ход опыта'),scrub,phase);
  if(!exam)$('controls').before(timeline);
  scrub.oninput=()=>{
    playing=false;animate();time=scrub.valueAsNumber/1000;paint();
  };
  let lastSample;
  function sampleMotion(){
    if(gauge.hidden||time===lastSample)return;
    lastSample=time;
    if(model.readouts){
      const rows=model.readouts(time,...values);
      for(const [i,meter] of meters.entries()){
        meter.hidden=i>=rows.length;
        if(meter.hidden)continue;
        const [symbol,value,unit]=rows[i];
        const reading=symbol+' = '+fmt(Math.abs(value)<1e-8?0:value)+(unit?' '+unit:'');
        if(meter.textContent!==reading)meter.textContent=reading;
      }
      return;
    }
    const state=model.motion(time,...values), cart=model.id==='newton';
    const [n,m]=values;
    const readouts=model.id==='spring'?
      ['x = '+fmt(state.x)+' m','T = '+fmt(cycleSeconds())+' s','v = '+fmt(state.v)+' m/s',
        'L = '+fmt(state.length)+' m','mg = '+fmt(n*9.81)+' N','Fₛ = '+fmt(state.force)+' N']:cart?
      ['t = '+fmt(time)+' s','m = '+fmt(m)+' kg','F = '+fmt(n)+' N','a = '+fmt(state.a)+' m/s²',
        'v = '+fmt(state.v)+' m/s','s = '+fmt(state.x)+' m']:
      ['L = '+fmt(n)+' m','T ≈ '+fmt(cycleSeconds())+' s','θ = '+fmt(state.angle*180/Math.PI)+'°',
        '|v| = '+fmt(Math.abs(state.v))+' m/s','g = 9.81 m/s²','Fₜ/m ≈ '+fmt(state.tensionPerMass)+' m/s²'];
    readouts.forEach((value,i)=>{if(meters[i].textContent!==value)meters[i].textContent=value});
    up.setAttribute('transform','rotate('+(model.id==='pendulum'?-state.angle*180/Math.PI:0)+' 36.5 44)');
  }
  const status=document.createElement('div');
  status.className='atlasStatus26';status.hidden=true;status.setAttribute('role','status');stage.append(status);
  const loading=new MutationObserver(()=>{
    const state=canvas.dataset.anatomy;
    status.hidden=state!=='loading'&&state!=='error';
    status.replaceChildren();
    if(state==='loading')status.textContent=t('Модель жүктөлүүдө…','Загрузка модели…');
    if(state==='error')button(status,t('Кайра жүктөө','Повторить загрузку'),()=>engine?.retry());
  });
  loading.observe(canvas,{attributes:true,attributeFilter:['data-anatomy']});
  const pan={x:0,y:0};
  function resetCamera(){
    cancelAnimationFrame(motion);
    const front=['physics','biology'].includes(model.subject);
    yaw=model.id==='globe'?-Math.PI/2-values[1]*Math.PI/180:front?-.19:-.57;
    tilt=model.id==='globe'?values[0]*Math.PI/180:front?.12:.36;
    if(model.id==='newton'){yaw=-.12;tilt=.19}
    if(model.id==='pendulum'){yaw=-.23;tilt=.15}
    if(model.id==='slope'){yaw=.35;tilt=.26}
    if(['meeting','chase','trip','friction'].includes(model.id)){yaw=-.11;tilt=.44}
    if(model.id==='parallelLength'){yaw=-Math.PI/2-values[1]*Math.PI/360;tilt=values[0]*Math.PI/180}
    if(model.id==='atom'){yaw=.08;tilt=1.08}
    if(model.flat)yaw=tilt=0;
    if(['mirror','refraction'].includes(model.id))yaw=tilt=0;
    if(model.id==='atom'){yaw=-.21;tilt=.22}
    if(model.id==='pressure'){yaw=-.075;tilt=.08}
    if(model.id==='buoyancy'){yaw=.22;tilt=.24}
    if(model.id==='field'){yaw=-.43;tilt=.74}
    if(['series','parallel','throw','lever'].includes(model.id)){yaw=-.1;tilt=.09}
    if(model.id==='earthLayers'){yaw=.36;tilt=.36}
    if(model.id==='microLiver')tilt=1.04;
    if(model.id==='microSpine'){tilt=.45;yaw=1.18}
    if(model.id==='net'){yaw=-.35;tilt=.96}
    if(model.id==='prism'){yaw=-.95;tilt=.48}
    if(model.id==='ammonia'){yaw=.48;tilt=.95}
    if(model.id==='methane'){yaw=.18;tilt=.20}
    if(model.id==='plant'){yaw=.45;tilt=.42}
    if(model.id==='brain'){yaw=-.98;tilt=.27}
    if(model.id==='skeleton'||model.id==='lungs'){yaw=0;tilt=0}
    zoom=1;pan.x=pan.y=0;
  }
  const center=button($('controls'),t('Камера','Камера'),()=>{resetCamera();paint()});
  center.title=t('Камераны калыбына келтирүү','Вернуть камеру');
  const full=button($('controls'),'⛶',async()=>{
    if(stage.classList.contains('expanded24')){
      if(document.fullscreenElement===stage)await document.exitFullscreen().catch(()=>{});
      setFull(false);
    }else{
      setFull(true);
      try{await stage.requestFullscreen?.()}catch{/* CSS fills the viewport on iPhone. */}
    }
  });
  function setFull(active){
    stage.classList.toggle('expanded24',active);
    full.setAttribute('aria-pressed',String(active));
    full.setAttribute('aria-label',active?t('Чыгуу','Выйти из полноэкранного режима'):t('Толук экран','На весь экран'));
  }
  setFull(false);
  document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement)setFull(false)},{signal:events.signal});
  document.addEventListener('keydown',e=>{if(e.key==='Escape')setFull(false)},{signal:events.signal});
  function cycleSeconds(){
    if(model.duration)return model.duration(...values);
    if(model.id==='heart'||model.id==='lungs')return 60/values[0];
    if(model.id==='circulation')return 60*values[0]/values[1];
    if(model.id==='plant')return values[0]/values[1];
    return 4;
  }
  function animate(){
    cancelAnimationFrame(frame);
    play.textContent=playing?t('Токтотуу','Пауза'):t('Иштетүү','Запустить');
    last=0;
    if(destroyed||!playing||!visible||document.hidden)return;
    function tick(now){
      if(now-last>=32){
        const elapsed=last?Math.min(500,now-last):0;
        last=now;
        if(dynamic.has(model.id)){
          time+=elapsed*speed/(1000*cycleSeconds());
          if(model.oneShot&&time>=1){
            time=1;playing=false;animate();paint();return;
          }
          time%=1;
        }
        else yaw+=elapsed*speed/2600;
        paint(true);
      }
      frame=requestAnimationFrame(tick);
    }
    frame=requestAnimationFrame(tick);
  }
  document.addEventListener('visibilitychange',animate,{signal:events.signal});
  const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;animate()});
  observer.observe(canvas);
  window.addEventListener('pagehide',()=>{playing=false;animate()},{signal:events.signal});
  function hinged(){return model.id==='pyramid'||model.id==='prism'}
  function hasNet(){return hinged()||model.id==='cone'||model.id==='cylinder'}
  function scene(){
    const shapes=[],parts=new Set();
    let section='';
    const push=(kind,points,color,size=1,text='')=>shapes.push({kind,points,color,size,text,section});
    model.build({time,part(ky,ru){section=ky?t(ky,ru):'';if(section)parts.add(section)},
      face:(ps,c)=>push('face',ps,c),line:(ps,c,n=2)=>push('line',ps,c,n),
      ball:(p,r,c)=>push('ball',[p],c,r),label:(p,text)=>push('label',[p],'#fff',1,text)
    },...values);
    if(exam)return {shapes:shapes.filter(o=>o.kind!=='label'),parts};
    if(parts.size)return {shapes,parts};
    if(['sphere','section'].includes(model.id)){
      parts.add(t('Шардын бети','Поверхность шара'));
      parts.add(model.id==='sphere'?t('Радиус','Радиус'):t('Кесилиш','Сечение'));
      if(model.id==='sphere')parts.add(t('Диаметр','Диаметр'));
    }else if(hinged()){
      if(model.id==='pyramid'){
        parts.add(t('Негиз — Квадраттын аянты a². Анын борборуна пирамиданын бийиктиги түшөт.','Основание — Квадрат площади a². Высота пирамиды проходит через его центр.'));
        for(let i=1;i<=4;i++)parts.add(t('Каптал бет '+i+' — Тең капталдуу үч бурчтук. Анын бийиктиги l = √(h² + a²/4), аянты al/2.','Боковая грань '+i+' — Равнобедренный треугольник высоты l = √(h² + a²/4) и площади al/2.'));
      }else{
        for(let i=1;i<=3;i++)parts.add(t('Каптал бет '+i+' — Жактары a жана h болгон тик бурчтук. Үчөө биригип, аянты 3ah болгон тилкени түзөт.','Боковая грань '+i+' — Прямоугольник со сторонами a и h. В развёртке три грани образуют полосу площади 3ah.'));
        for(const name of [t('Астыңкы негиз','Нижнее основание'),t('Үстүңкү негиз','Верхнее основание')])parts.add(name+t(' — Аянты √3 a²/4 болгон тең жактуу үч бурчтук. Эки негиз өз ара параллель.',' — Равносторонний треугольник площади √3 a²/4. Плоскости оснований параллельны.'));
      }
    }else if(hasNet()){
      const cone=model.id==='cone';
      parts.add(cone?t('Каптал бети — Жайганда радиусу l = √(r² + h²), жаасынын узундугу 2πr болгон сектор чыгат.','Боковая поверхность — При развёртке получается сектор радиуса l = √(r² + h²) с дугой 2πr.'):
        t('Каптал бети — Жайганда жактары 2πr жана h болгон тик бурчтук чыгат.','Боковая поверхность — Развёртка представляет собой прямоугольник со сторонами 2πr и h.'));
      parts.add(cone?t('Бийиктик — Чокудан негиздин тегиздигине түшүрүлгөн перпендикуляр.','Высота — Перпендикуляр от вершины к плоскости основания.'):
        t('Бийиктик — Эки негиздин тегиздиктеринин ортосундагы аралык.','Высота — Расстояние между плоскостями оснований.'));
      parts.add(t('Радиус — Негиздин борборун айланадагы чекит менен туташтырат.','Радиус — Соединяет центр основания с точкой на окружности.'));
      parts.add(t('Негиз — Радиусу r болгон тегеректин аянты πr².','Основание — Площадь круга радиуса r равна πr².'));
      if(!cone)parts.add(t('Үстүңкү негиз — Астыңкы негизге барабар жана ага параллель.','Верхнее основание — Равно нижнему и параллельно ему.'));
    }else if(['cube','box'].includes(model.id)){
      parts.add(t('Беттери','Грани и поверхность'));parts.add(t('Бийиктик','Высота'));
      parts.add(t('Кыры','Ребро'));
      for(const name of [t('Оң бет','Правая грань'),t('Сол бет','Левая грань'),t('Үстү','Верхняя грань'),t('Асты','Нижняя грань'),t('Алды','Передняя грань'),t('Арты','Задняя грань')])parts.add(name);
    }else if(model.id==='pressure'||model.id==='buoyancy'){
      parts.add(t('Суу — Тынч турган суунун тыгыздыгы 1000 кг/м³ деп алынган.','Вода — Плотность воды в покое принята равной 1000 кг/м³.'));
      if(model.id==='pressure'){
        parts.add(t('Басым сенсору — Бирдей тереңдикте суунун басымы бардык багытта бирдей.','Датчик — На одной глубине вода давит одинаково во всех направлениях.'));
        parts.add(t('Тереңдик — Суунун бетинен сенсордун тешиктерине чейин тик өлчөнөт. Бир бөлүк 20 см.','Глубина — Измеряется по вертикали от поверхности до отверстий датчика. Деление 20 см.'));
        parts.add(t('Манометр — Атмосфералык басымдан ашкан бөлүгүн көрсөтөт. Бир бөлүк 2 кПа.','Манометр — Показывает превышение над атмосферным давлением. Деление 2 кПа.'));
      }else{
        parts.add(t('Сууга кирген бөлүк — Сүрүлүп чыккан суунун көлөмү ушул бөлүктүн көлөмүнө барабар.','Погружённая часть — Её объём равен объёму вытесненной воды.'));
        parts.add(t('Бөлүктөр — Бир тектүү кубдун бийиктигинин ондон бир бөлүгү көлөмүнүн да ондон бирине туура келет.','Деления — У однородного куба десятая часть высоты соответствует десятой части объёма.'));
        parts.add(t('Тең салмак — Архимед күчү өйдө, оордук күчү ылдый багытталат. Экөө бир тик сызыкта жатат. Салыштыруу үчүн жебелер четке жылдырылды.','Равновесие — Сила Архимеда направлена вверх, сила тяжести вниз. Обе действуют по одной вертикали. Стрелки вынесены в сторону для сравнения.'));
      }
    }else if(model.id==='mirror'||model.id==='refraction'){
      const reflects=model.id==='mirror';
      parts.add(reflects?t('Күзгү — Жылмакай бет жарыкты кайра абага чагылдырат.','Зеркало — Гладкая поверхность отражает свет обратно в воздух.'):
        t('Жарым диск — Нур ийри бетке радиус боюнча жеткендиктен, чыкканда багытын өзгөртпөйт.','Полудиск — Луч идёт по радиусу к изогнутой грани и выходит без отклонения.'));
      parts.add(t('Нормаль — Түшүү чекитинен бетке тик жүргүзүлгөн түз сызык. Шкаланын бир бөлүгү 5°.','Нормаль — Перпендикуляр к поверхности в точке падения. Цена деления 5°.'));
      parts.add(t('Түшкөн нур — α бурчу нур менен нормалдын ортосунда өлчөнөт.','Падающий луч — Угол α отсчитывают от нормали, а не от поверхности.'));
      parts.add(reflects?t('Чагылган нур — Чагылуу бурчу түшүү бурчуна барабар.','Отражённый луч — Угол отражения равен углу падения.'):
        t('Сынган нур — Чөйрөдө жарыктын ылдамдыгы азайса, нур нормалга жакындайт.','Преломлённый луч — Если свет в среде идёт медленнее, луч отклоняется к нормали.'));
    }else if(model.id==='atom'){
      parts.add(t('Ядро — Кызыл бөлүкчөлөр протондор, көктөрү нейтрондор. Ар бир элементтин бирден изотобу мисал катары көрсөтүлдү.','Ядро — Красным показаны протоны, синим нейтроны. Для каждого элемента выбран один изотоп для примера.'));
      parts.add(t('Электрондор — Тегеректер кыймылдын жолу эмес, катмарлардын шарттуу белгиси. Бөлгөндө ар бир кутуча бир орбиталды, жебелер спиндин эки багытын көрсөтөт.','Электроны — Кольца условно обозначают оболочки. У электронов нет заданных траекторий. При разборке каждая ячейка означает орбиталь, стрелки показывают проекции спина.'));
    }else if(model.id==='isotope'){
      parts.add(t('Протондор — Ядронун зарядын аныктайт. Көмүртектин бардык изотопторунда алтыдан протон бар.','Протоны — Определяют заряд ядра. В каждом изотопе углерода шесть протонов.'));
      parts.add(t('Нейтрондор — Электр заряды жок. Нейтрондордун саны өзгөрсө, элемент ошол бойдон калат, бирок массалык саны өзгөрөт.','Нейтроны — Не имеют электрического заряда. Изменение их числа меняет массовое число, но сохраняет элемент.'));
    }else if(model.id==='salt'){
      parts.add(t('Натрий иондору · Na⁺','Ионы натрия · Na⁺'));
      parts.add(t('Хлорид иондору · Cl⁻','Хлорид-ионы · Cl⁻'));
    }else if(model.subject==='chemistry'){
      parts.add(t('Бөлүкчөлөр','Частицы'));
      if(shapes.some(o=>o.kind==='line'))parts.add(model.id==='atom'?t('Катмарлар','Оболочки'):t('Байланыштар','Связи'));
      if(['water','ammonia'].includes(model.id))parts.add(t('Бөлүшүлбөгөн электрон жуптары','Неподелённые электронные пары'));
    }else if(model.subject==='geography'){
      parts.add(model.id==='relief'?t('Рельеф','Рельеф'):t('Жер','Земля'));
      parts.add(t('Өлчөө','Измерение'));
    }else if(model.subject==='math'){
      parts.add(t('Түзүлүш','Построение'));parts.add(t('Белгилер','Обозначения'));
    }else if(model.id==='newton'){
      parts.add(t('Араба','Тележка'));parts.add(t('Жол','Рельсы'));parts.add(t('Күч','Сила'));
    }else if(model.subject==='physics'){
      if(shapes.some(o=>o.kind==='ball'))parts.add(t('Объект','Объект'));
      parts.add(t('Схема','Схема'));
    }
    return {shapes,parts};
  }
  let showBeat;
  function paint(motionFrame=false){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h||destroyed||!model)return;
    if(!timeline.hidden){
      const position=Math.round(1000*time);
      if(scrub.valueAsNumber!==position)scrub.value=position;
      const percent=Math.round(100*time)+'%';
      if(phase.textContent!==percent){
        phase.textContent=percent;scrub.setAttribute('aria-valuetext',percent);
      }
    }
    sampleMotion();
    if(engine){
      showBeat?.();
      const result=engine.render({slice:{angle,azimuth,gap,side,bisect,openChambers,turns},motionFrame:motionFrame===true,model,values,shapes:model.atlasParts?[]:scene().shapes,cut,alpha,hiddenParts,stepGroup,parts:partNames,time,focus,yaw,tilt,zoom,pan,exam,spread});
      if(result&&readout){
        const measure=result.radius==null?'':' · d ≈ '+fmt(Math.abs(result.d))+' · ρ ≈ '+fmt(result.radius);
        const label=angle+'°'+(azimuth?' · φ '+azimuth+'°':'')+measure+' · S ≈ '+fmt(result.area)+' · V₁ ≈ '+fmt(result.left)+' · V₂ ≈ '+fmt(result.right);
        if(label!==readout.textContent)readout.textContent=label;
      }
      return;
    }
    if(!ctx)return;
    const ratio=Math.min(devicePixelRatio||1,w<500?1.35:1.75);
    if(canvas.width!==Math.round(w*ratio)||canvas.height!==Math.round(h*ratio)){
      canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
    }
    ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,w,h);
    const {shapes}=scene(),pts=shapes.flatMap(o=>o.points);
    const center=[0,1,2].map(i=>{const ns=pts.map(p=>p[i]);return (Math.max(...ns)+Math.min(...ns))/2});
    const span=Math.max(1,...shapes.flatMap(o=>o.points.map(p=>Math.hypot(...p.map((x,i)=>x-center[i]))+(o.kind==='ball'?o.size:0))));
    // Keep changes in size visible even when fitting similar solids to the viewport.
    const factor=model.subject==='math'&&!model.interactive&&!['point','vector'].includes(model.id)
      ?Math.sqrt(values[0]/model.vars[0].max):1;
    const unit=Math.min(w,h)*.39*zoom*factor;
    const project=p=>window.AG_GEOMETRY.project(p.map((x,i)=>(x-center[i])/span),yaw,tilt,[w/2+pan.x,h/2+pan.y],unit);
    for(const o of shapes){
      o.ps=o.points.map(project);
      o.depth=o.kind==='label'?-100:o.ps.reduce((sum,p)=>sum+p[2],0)/o.ps.length;
    }
    ctx.lineJoin=ctx.lineCap='round';
    for(const {kind,ps,section,color,size,text} of shapes.sort((a,b)=>b.depth-a.depth)){
      const [x,y,z]=ps[0];
      ctx.globalAlpha=focus&&model.subject==="biology"&&section!==focus?.15:1;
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
  function typeset(node,m,numbers,fallback,prefix=''){
    const lines=window.AG26_FORMULAS?.(m.id,numbers);
    if(!lines||!window.katex||!window.AGARTUU_MATH){
      node.textContent=prefix+fallback;
      return;
    }
    node.replaceChildren(prefix,...lines.map(tex=>{
      const span=document.createElement('span');
      span.className='lab-expression26';
      window.AGARTUU_MATH.formula(span,tex);
      return span;
    }));
  }
  let refreshPlot;
  function update(){
    refreshPlot?.();
    pattern();
    const result=model.value(...values);
    const expressions=rule(model).split(' · ');
    if(hasNet()&&!focus)$('explain').textContent=currentHint;
    if(stepGroup>=0){stepGroup=-1;$('explain').textContent=currentHint}
    if(focus&&model.id==='cubeSum'){
      const selected=$('parts').children[partNames.indexOf(focus)];
      focus='';selected.click();
    }
    typeset($('formula'),model,result.map(fmt),result.map((v,i)=>expressions[i]+' → '+fmt(v)).join('\n'));
    const variable=model.vars[0],newValues=values.slice();
    newValues[0]=values[0]===variable.max?variable.min:Math.min(variable.max,values[0]+variable.step);
    prediction=model.value(...newValues)[0];
    const key=expressions[0].split(/=|≈/)[0].trim();
    $('ask').textContent=variable.symbol+' = '+fmt(newValues[0])+' → '+key+' = ? '+t('Жүздүк үлүшкө чейин тегеректе.','Округлите до сотых.');
    $('predict').reset();$('answer').textContent='';paint();
  }
  if(!exam)$('predict').onsubmit=event=>{
    event.preventDefault();
    const value=event.target.querySelector('input').value.trim().replace(',','.');
    const ok=/^-?\d+(\.\d+)?$/.test(value)&&Math.abs(Number(value)-prediction)<=.0050001;
    const feedback=(ok?t('Туура! ','Верно! '):t('Формуланы текшер. ','Проверьте подстановку. '));
    typeset($('answer'),model,[fmt(prediction)],rule(model).split(' · ')[0]+' → '+fmt(prediction),feedback);
  };
  const spread=new Map();
  let cut=1,alpha=1,speed=1,stepGroup=-1,openChambers=false;
  const hiddenParts=new Set();
  const study=document.createElement('div');
  study.className='study26';
  // Keep slice controls outside the component exercise. They are never mounted
  // in an exam and operate on the current object, independent of the camera.
  const sliceBox=document.createElement('details');
  sliceBox.className='slice26';
  let turns=[0,0],angle=0,azimuth=0,gap=0,side='low',bisect=false,updateSlice=()=>{},readout;
  function sliceControls(){
    sliceBox.replaceChildren();sliceBox.open=false;
    updateSlice=()=>{};readout=null;
    sliceBox.hidden=!model.sectionable||!engine;
    if(sliceBox.hidden)return;
    const summary=document.createElement('summary');
    const measurable=Boolean(window.AG_GEOMETRY.sectionData(model.id,values,0,0));
    summary.textContent=measurable?t('Кесилиш жана көлөм','Сечение и объёмы'):t('Мейкиндиктеги кесилиш','Пространственное сечение');
    sliceBox.append(summary);
    const row=document.createElement('div');sliceBox.append(row);
    const change=fn=>{
      if(model.id==='plant'&&zoom>6)resetCamera();
      if(split||attempt.length||[...spread.values()].some(x=>x)){
        // A flat net leaves the pyramid in top view. Restore a 3D view
        // before applying the first cut, keeping later manual rotations.
        if(model.id==='pyramid'||model.id==='prism')resetCamera();
        cancelAnimationFrame(tween);spread.clear();split=false;attempt=[];$('parts').hidden=false;stepGroup=-1;
      }
      if(cut===1)cut=0;
      fn();updateSlice();paint();
    };
    for(const [n,title] of [[0,t('Тик','Вертикально')],[90,t('Туурасынан','Горизонтально')],[45,t('Жантайыңкы','Наклонно')]])
      button(row,title,()=>change(()=>{angle=n}));
    const field=(name,min,max,step,set)=>{
      const l=document.createElement('label'),i=document.createElement('input');
      Object.assign(i,{type:'range',min,max,step});
      i.oninput=()=>change(()=>set(i.valueAsNumber));l.append(name,i);sliceBox.append(l);return i;
    };
    const degrees=field(t('Бурч','Угол'),0,180,1,v=>angle=v);
    const distance=field(t('Аралык','Зазор'),0,1,.02,v=>{gap=v;side='both'});
    const bearing=field(t('Азимут','Азимут'),0,180,1,v=>azimuth=v);
    bearing.dataset.azimuth='true';
    const actions=document.createElement('div');sliceBox.append(actions);
    const both=button(actions,t('Эки бөлүк','Обе части'),()=>change(()=>{
      side='both';gap=.82;
      // Avoid stacking both halves down the line of sight in normal view.
      const a=angle*Math.PI/180,b=azimuth*Math.PI/180;
      const facing=Math.sin(a)*Math.sin(tilt)+Math.cos(a)*Math.cos(tilt)*Math.sin(b-yaw);
      if(Math.abs(facing)>.72){yaw=b-.37;tilt=.17}
    }));
    const low=button(actions,'Ⅰ',()=>change(()=>side='low'));
    const high=button(actions,'Ⅱ',()=>change(()=>side='high'));
    low.title=t('Биринчи бөлүк','Первая часть');high.title=t('Экинчи бөлүк','Вторая часть');
    const half=measurable&&button(actions,t('Тең көлөм','Равные объёмы'),()=>change(()=>{bisect=!bisect;side='both';gap=.55}));
    if(model.id==='plant'){
      const inspect=button(actions,t('Сабактын кесилиши','Срез стебля'),()=>change(()=>{
        azimuth=0;angle=90;side='low';gap=cut=0;
        cancelAnimationFrame(motion);yaw=0;tilt=Math.PI/2;pan.x=pan.y=0;
        // Frame the section, not the entire plant. Optical zoom keeps the eye
        // outside the geometry and leaves the projection and pick ray aligned.
        const h=values[0]/10,span=Math.max(1.78,(h+2.05)/2);
        zoom=span*1.04/(.115-.055*(h-.51)/(2*h));
        focus='';for(const b of $('parts').children)b.setAttribute('aria-pressed','false');
      }));
      inspect.dataset.stem='true';
    }
    if(model.sectionable){
      const front=button(actions,t('Кесилишке тик кароо','Вид на срез'),()=>change(()=>{
        // Rotate the section normal to the viewing axis in the renderer's XYZ order.
        if(side==='both')side='low';
        cancelAnimationFrame(motion);
        yaw=azimuth*Math.PI/180-Math.PI/2;tilt=angle*Math.PI/180+(side==='high'?Math.PI:0);
        pan.x=pan.y=0;
      }));
      front.dataset.normal='true';
      const macro=button(actions,t('Чоңойтуу ×3','Макро ×3'),()=>change(()=>{
        zoom=zoom===3?1:3;pan.x=pan.y=0;
      }));
      macro.dataset.macro='true';
    }
    let chambers;
    if(model.id==='heart'){
      chambers=button(actions,'',()=>change(()=>{
        if(!openChambers&&side==='both'){side='low';gap=0}
        openChambers=!openChambers;
      }));
      chambers.dataset.chambers='true';
    }
    button(actions,t('Бириктирүү','Соединить'),()=>{resetSlice();resetCamera();paint()});
    if(model.id==='sphere'||model.id==='section'){
      const legend=document.createElement('small');
      legend.textContent=t('d — борбордон тегиздикке чейинки аралык. Кесилиштин радиусу','d — расстояние от центра до плоскости. Радиус сечения')+' ρ = √(r² − d²).';
      sliceBox.append(legend);
    }
    const axes=['Ⅰ','Ⅱ'].map((name,k)=>{
      const slider=field(name+t(' · буруу',' · поворот'),-180,180,1,v=>{turns[k]=v;side='both';gap=Math.max(.8,gap)});
      slider.dataset.half=k;
      return slider;
    });
    readout=document.createElement('output');sliceBox.append(readout);
    updateSlice=()=>{
      axes.forEach((input,i)=>{input.value=turns[i];input.parentElement.hidden=side!=='both'});
      degrees.value=angle;bearing.value=azimuth;distance.value=side==='both'?gap:0;
      if(half)half.setAttribute('aria-pressed',String(bisect));
      for(const [b,s] of [[low,'low'],[both,'both'],[high,'high']])b.setAttribute('aria-pressed',String(cut<1&&side===s));
      const position=study.querySelector('input');if(position)position.value=cut;
      readout.textContent=cut===1?'':angle+'°'+(azimuth?' · φ '+azimuth+'°':'');
      if(model.atlasParts&&cut<1&&playing){playing=false;animate()}
      if(chambers){
        chambers.textContent=openChambers?t('Канды көрсөтүү','Показать кровь'):t('Камералардын ичин көрүү','Осмотреть полости');
        chambers.setAttribute('aria-pressed',String(openChambers));
      }
      if(model.id==='heart'&&cut<1){
        if(openChambers){
          readout.textContent+=' · '+t('Камералардагы кан жашырылды. Жүрөк булчуңун жана клапандарды караңыз.','Объёмы крови в камерах скрыты. Рассмотрите миокард и клапаны.');
          return;
        }
        if(playing){playing=false;animate()}
        readout.textContent+=' · '+t('Кызгылтым — булчуң, ачык сары — клапандар. Кан кычкылтекке каныгышына жараша шарттуу түрдө кызыл же көк менен көрсөтүлгөн.',
          'Розовый — мышца, светло-жёлтый — клапаны. Красный и синий условно обозначают кровь с разным насыщением кислородом.');
      }
      if(model.id==='lungs'&&cut<1){
        if(playing){playing=false;animate()}
        readout.textContent+=' · '+t('Өпкөнүн бөлүктөрү кызгылт түстө. Бронхтордун кемирчеги ачык түстө. Моделде айрым чектер толук эмес, альвеолалар көрсөтүлгөн жок.','Доли лёгких розовые, хрящ бронхов светлый. Некоторые границы модели неполны. Альвеолы не показаны.');
      }
      if(model.id==='brain'&&cut<1)readout.textContent+=' · '+t('Ачык түстө ак зат, кызгылт түстө мээнин бөлүктөрү көрсөтүлгөн. Түсү шарттуу.','Светлым выделено белое вещество, розовым — доли мозга. Цвета условны.');
      if(model.id==='plant'&&cut<1&&zoom>6){
        readout.textContent+=' · '+t('Ортодо өзөк, көк түстө ксилеманын түтүктөрү, сырт жагында кызгылт сары флоэма.','В центре сердцевина. Голубым обозначены сосуды ксилемы, снаружи оранжевым — флоэма.');
      }
    };
    updateSlice();
  }
  function resetSlice(){
    if(model?.id==='plant'&&zoom>6)resetCamera();
    if(cut<1&&zoom>=3){zoom=1;pan.x=pan.y=0}
    turns=[0,0];openChambers=false;cut=1;angle=azimuth=gap=0;side='low';bisect=false;updateSlice();
  }
  let tween,attempt=[],split=false,grip=false;
  const modes=document.createElement('div');
  modes.className='modes25';
  if(!exam)$('parts').before(modes,study,sliceBox);
  // Compare a full-size pattern with the current solid without destroying
  // the orientation, selected part or position of the section plane.
  const netPanel=document.createElement('details'),sheet=document.createElement('canvas');
  const netTitle=document.createElement('summary'),lengths=document.createElement('p');
  netTitle.textContent=t('Жайылманы салыштыруу','Сравнить с развёрткой');
  sheet.width=1200;sheet.height=680;sheet.style.width='100%';
  netPanel.className='lab-pattern30';netPanel.append(netTitle,sheet,lengths);
  if(!exam)sliceBox.after(netPanel);
  function pattern(){
    if(netPanel.hidden||!netPanel.open)return;
    const def=window.AG_GEOMETRY.development(model.id,values);
    if(!def)return;
    const g=sheet.getContext('2d');
    if(!g)return;
    const {width:w,height:h}=sheet;
    g.setTransform(1,0,0,1,0,0);g.fillStyle='#0b233a';g.fillRect(0,0,w,h);
    function fit(x,y,a,b){
      const k=Math.min((w-70)/a,(h-70)/b);
      g.translate(w/2,h/2);g.scale(k,k);g.translate(-x,-y);
      g.lineWidth=3/k;g.strokeStyle='#e4f3ff';g.lineJoin='round';
    }
    const colors=['#287f9b','#23706c','#e19d45'];
    if(def.panels){
      const [a,b,c]=model.id==='cube'?Array(3).fill(values[0]):values;
      fit(a+b,c/2,2*(a+b),c+2*b);
      for(const [i,[x,y,u,v]] of def.panels.entries()){
        g.fillStyle=colors[i>=4?2:i%2];g.fillRect(x,y,u,v);g.strokeRect(x,y,u,v);
      }
      lengths.textContent='2 × '+fmt(a)+' × '+fmt(c)+' + 2 × '+fmt(b)+' × '+fmt(c)+' + 2 × '+fmt(a)+' × '+fmt(b)+' = '+fmt(2*(a*b+a*c+b*c));
    }else{
      const {outer,inner,sweep,disks}=def;
      const lo=Math.PI/2-sweep/2,hi=lo+sweep;
      const top=Math.min(outer*Math.cos(sweep/2),inner-2*values[1]);
      const bottom=outer+2*values[0],dx=Math.max(values[0],outer*Math.sin(Math.min(Math.PI,sweep)/2));
      fit(0,(top+bottom)/2,2*dx,bottom-top);
      g.fillStyle=colors[0];g.beginPath();g.arc(0,0,outer,lo,hi);g.arc(0,0,inner,hi,lo,true);g.closePath();g.fill();g.stroke();
      for(const [i,[x,y,r]] of disks.entries()){
        g.fillStyle=colors[i+1];g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.fill();g.stroke();
      }
      lengths.textContent='α ≈ '+fmt(sweep*180/Math.PI)+'° · L₁ ≈ '+fmt(outer*sweep)+' · L₂ ≈ '+fmt(inner*sweep)+' · ℓ ≈ '+fmt(outer-inner);
    }
  }
  netPanel.ontoggle=pattern;
  function separate(names){
    cancelAnimationFrame(tween);
    const before=new Map(spread),start=performance.now();
    const folding=hinged()&&names.length===0&&[...before.values()].includes(1);
    const align=Boolean(folding||(model.atlasParts||['atom','isotope','cubeSum'].includes(model.id)||hasNet())&&names.length===partNames.length);
    const fromYaw=yaw,fromTilt=tilt;
    if(align)cancelAnimationFrame(motion);
    function step(now){
      const u=reduced.matches?1:1-Math.pow(1-Math.min(1,(now-start)/480),3);
      if(align){
        const dy=fromYaw+(folding&&model.id==='prism'?.95:folding||model.id==='cubeSum'?.57:0);
        const dx=fromTilt-(folding&&model.id==='prism'?.48:folding||model.id==='cubeSum'?.36:model.id==='pyramid'?Math.PI/2:0);
        yaw=fromYaw-Math.atan2(Math.sin(dy),Math.cos(dy))*u;
        tilt=fromTilt-Math.atan2(Math.sin(dx),Math.cos(dx))*u;
      }
      for(const name of partNames){
        const x=before.get(name)||0;
        spread.set(name,x+((names.includes(name)?1:0)-x)*u);
      }
      paint(u<1);if(u<1)tween=requestAnimationFrame(step);
    }
    tween=requestAnimationFrame(step);
  }
  const prompt=()=>t('Моделден табыңыз','Найдите на модели')+' · '+$('parts').children[partNames.indexOf(attempt[0])].textContent;
  let assembling=false;
  function task(name){
    if(!attempt.length)return false;
    if(name!==attempt[0]){
      $('explain').textContent=t('Сиз тандадыңыз','Вы выбрали')+' · '+name+' '+t('Керектүү бөлүк','Нужная часть')+' · '+attempt[0]+' '+prompt();
      return true;
    }
    attempt.shift();
    if(assembling)separate(attempt);
    else if(partInfo){
      focus=name;
      for(const [i,b] of [...$('parts').children].entries())b.setAttribute('aria-pressed',String(partNames[i]===name));
      paint();
    }
    if(!attempt.length){split=false;$('parts').hidden=false}
    $('explain').textContent=t('Туура! ','Верно! ')+(attempt.length?prompt():describePart(name));
    return true;
  }
  function tools(hint){
    showBeat=null;
    modes.replaceChildren();study.replaceChildren();
    if(!engine)return;
    for(const [name,y,x] of [[t('Алдынан','Спереди'),0,0],[t('Үстүнөн','Сверху'),0,Math.PI/2],[t('Капталдан','Сбоку'),Math.PI/2,0]]){
      button(modes,name,()=>{targetYaw=y;targetTilt=x;cancelAnimationFrame(motion);smooth()});
    }
    const componentMode=model.detail31||!(!hasNet()&&!['biology','chemistry'].includes(model.subject)&&!['earthLayers','cube','box','cubeSum'].includes(model.id)||partNames.length<2);
    function reset(){
      if(canvas.dataset.packing==='space'&&!attempt.length)root.querySelector('.bench32 button[aria-pressed=true]')?.click();
      const search=root.querySelector('.bench32 input[type=search]');
      if(search?.value){search.value='';search.oninput()}
      stepGroup=-1;hiddenParts.clear();cut=alpha=1;
      for(const range of study.querySelectorAll('input'))range.value=1;
      resetSlice();
      speed=1;
      focus='';attempt=[];$('parts').hidden=false;$('explain').textContent=hint;
      for(const b of $('parts').children)b.setAttribute('aria-pressed','false');
    }
    // The named structures intersect the central coronal plane (z = 0).
    // Don't sample every part: particles, light rays and off-plane vessels
    // can disappear completely when the front half is removed.
    const target={
      microValve:4,microAlveoli:1,microGut:2,microNephron:0,microKidney:1,
      microBrain:1,microEye:2,microJoint:2,microLeaf:1,
      microTooth:1,microSkin:1,microStomach:1,microLiver:1,microKnee:1,
      microElbow:1,microShoulder:2,microSpine:0,microDiploe:0,microBladder:1,
      microAdrenal:1,microSpleen:1,microThymus:1
    }[model.id];
    if(componentMode){
    button(modes,t('Бөлүү','Разобрать'),()=>{reset();split=true;separate(partNames)});
    button(modes,t('Чогултуу','Собрать'),()=>{reset();split=false;separate([])});
    button(modes,t('Өзүң чогулт','Собрать самому'),()=>start(true));
    button(modes,t('Бөлүктү тап','Найти часть'),()=>start(false));
    if(model.sectionable&&model.info31&&target!=null){
      const find=button(modes,t('Кесилиштен тап','Найти на срезе'),()=>{
        reset();resetCamera();
        cancelAnimationFrame(tween);spread.clear();split=assembling=false;
        playing=false;time=0;animate();
        cut=0;azimuth=90;yaw=tilt=0;
        attempt=[partNames[target]];
        $('parts').hidden=true;
        $('explain').textContent=prompt();
        updateSlice();paint();
      });
      find.dataset.findSlice='true';
    }
    button(modes,t('Көрүү','Обзор'),()=>{reset();split=false;separate([])});
    }
    {
      if(model.id==='cell'||model.id==='plantCell'){
        const cell=models.find(m=>m.id==='cell');
        const other=model.id==='plantCell'?cell:cell.specimen;
        if(other){
          const change=button(modes,label(other),()=>load(other));
          change.dataset.specimen=other.id;
        }
      }
      function slider(name,min,max,set){
        const label=document.createElement('label'),range=document.createElement('input');
        Object.assign(range,{type:'range',min,max,value:1,step:.05});
        range.oninput=()=>{set(range.valueAsNumber);paint()};
        label.append(name,range);study.append(label);
      }
      if(model.sectionable&&engine)slider(t('Кесилиш','Сечение'),-.95,1,n=>{if(model.id==='plant'&&zoom>6)resetCamera();cut=n;bisect=false;if(n===1)resetSlice();else updateSlice()});
      slider(t('Тунук эместик','Непрозрачность'),.1,1,n=>alpha=n);
      if(!hasNet())slider(t('Ылдамдык','Скорость'),.1,2,n=>speed=n);
      button(study,t('Тандалганын жашыруу','Скрыть выбранное'),()=>{
        if(!focus||attempt.length)return;
        hiddenParts.add(focus);focus='';$('explain').textContent=hint;
        for(const b of $('parts').children)b.setAttribute('aria-pressed','false');
        paint();
      });
      if(partNames.length>1)button(study,t('Тандалганын гана көрсөт','Изолировать'),()=>{
        if(!focus||attempt.length)return;
        hiddenParts.clear();for(const name of partNames)if(name!==focus)hiddenParts.add(name);
        stepGroup=-1;paint();
      });
      button(study,t('Баарын көрсөтүү','Показать всё'),()=>{reset();paint()});
      if(model.atlasParts){
        // Follow named regions in anatomical order. A step selects the
        // existing mesh, without drawing fictitious straight-line fibres.
        const series={
          heart:[12,0,5,1,8,10,11,2,6,3,7,9],
          circulation:[14,0,5,1,8,10,20,11,2,6,3,7,9,15],
          lungs:[0,1,2,3,4,5,6],brain:[0,3,4,5,6,7,1,2],
          skeleton:[0,1,2,4,5,6,3,7,8],digestion:[0,1,2,3,4,5,6],
          visualPath:[0,1,2,3,4,5]
        }[model.id];
        if(series){
          const trail=document.createElement('div'),counter=document.createElement('span');
          trail.className='lab-trail30';
          counter.textContent=t('Түзүлүштөрдү ирети менен изилдөө','Структуры по порядку');
          counter.setAttribute('aria-live','polite');
          let n=-1;
          const move=by=>{
            if(attempt.length)return;
            if(split){reset();split=false;separate([])}
            n=n<0?(by>0?0:series.length-1):(n+by+series.length)%series.length;
            const target=$('parts').children[series[n]];
            if(focus!==partNames[series[n]])target.click();
            counter.textContent=(n+1)+' / '+series.length+' · '+target.textContent;
          };
          button(trail,t('← Артка','← Назад'),()=>move(-1));
          trail.append(counter);
          button(trail,t('Кийинки →','Далее →'),()=>move(1));
          study.append(trail);
        }
      }
      if(!exam&&model.id==='heart'&&model.cycle){
        const steps=[.095,.185,.37,.565,.765];
        const lines=[
          t('Дүлөйчөлөр жыйрылып, карынчаларга кан өтөт.','Предсердия сокращаются, кровь поступает в желудочки.'),
          t('Карынчаларда басым жогорулайт. Төрт клапан тең жабык.','Давление в желудочках растёт. Все четыре клапана закрыты.'),
          t('Кан аортага жана өпкө артериясына айдалат.','Кровь поступает в аорту и лёгочный ствол.'),
          t('Карынчалар бошоңдойт. Төрт клапан тең жабык.','Желудочки расслабляются. Все четыре клапана закрыты.'),
          t('Кан дүлөйчөлөрдөн карынчаларга эркин өтөт.','Кровь свободно поступает из предсердий в желудочки.')
        ];
        button(study,t('Кийинки фаза','Следующая фаза'),()=>{
          playing=false;animate();
          time=steps[(model.cycle(time).phase+1)%steps.length];paint();
        });
        const note=document.createElement('span');
        note.className='cycle27';note.style.flexBasis='100%';
        study.append(note);
        let prev=-1;
        showBeat=()=>{
          const phase=model.cycle(time).phase;
          note.hidden=!!attempt.length;
          if(phase!==prev){prev=phase;note.textContent=(phase+1)+'/5 · '+lines[phase]}
        };
      }
      if(model.id==='cubeSum'){
        button(study,t('Кийинки кадам','Следующий шаг'),()=>{
          const next=(stepGroup+1)%4;
          reset();stepGroup=next;split=true;separate(partNames);
          const [a,b]=values;
          $('explain').textContent=(next+1)+'/4 · '+['a³','3a²b','3ab²','b³'][next]+' = '+
            [a**3,3*a*a*b,3*a*b*b,b**3][next]+' · '+['a³','a³ + 3a²b','a³ + 3a²b + 3ab²','a³ + 3a²b + 3ab² + b³ = '+(a+b)**3][next];
        });
      }else if(hasNet()){
        button(study,t('Жайылма','Развёртка'),()=>{
          reset();split=true;separate(partNames);
          if(hinged()){
            const [a,h]=values;
            $('explain').textContent=(model.id==='pyramid'?'l ≈ '+fmt(Math.hypot(a/2,h))+' · S = a² + 2al':'S = 3ah + √3 a²/2')+' ≈ '+fmt(model.value(a,h)[1]);
            return;
          }
          const [r,h]=values,cone=model.id==='cone',l=Math.hypot(r,h);
          $('explain').textContent=(cone?'l = '+fmt(l)+' · α = '+fmt(360*r/l)+'° · S = πrl':'2πr = '+fmt(2*Math.PI*r)+' · S = 2πrh')+
            ' ≈ '+fmt(Math.PI*r*(cone?l:2*h));
        });
      }else if(model.atlasParts){
        const ref=document.createElement('a');
        ref.href='https://creativecommons.org/licenses/by/4.0/';ref.target='_blank';ref.rel='noopener';
        ref.textContent=(model.id==='circulation'?'BodyParts3D © DBCLS + K. Browne, H. Schlehlein · HRA / HuBMAP':model.id==='lungs'?'K. Browne, H. Schlehlein · HRA / HuBMAP':'BodyParts3D © The Database Center for Life Science')+' · CC BY 4.0 · AGARTUU';
        study.append(ref);
      }
    }
    sliceControls();
    function start(build){
      reset();assembling=build;split=build;
      attempt=partNames.slice(['box','cube'].includes(model.id)?3:0);
      for(let i=attempt.length-1;i;i--){
        const j=Math.floor(Math.random()*(i+1));
        [attempt[i],attempt[j]]=[attempt[j],attempt[i]];
      }
      if(!build)attempt.length=1;
      separate(build?partNames:[]);
      $('parts').hidden=true;$('explain').textContent=prompt();
    }
  }
  let currentHint,partInfo;
  function describePart(name){
    const row=partInfo?.[partNames.indexOf(name)];
    if(!row)return name;
    const [ky,ru,latin,locKy,locRu,funKy,funRu]=row;
    const sentence=t(funKy,funRu).replace(/^./u,letter=>letter.toUpperCase());
    return ky+' · '+ru+(latin?' · '+latin:'')+' — '+t(locKy,locRu)+'. '+sentence+'.';
  }
  function load(m){
    refreshPlot=null;delete canvas.dataset.packing;delete canvas.dataset.vertices;
    if(ctx&&m.detail31)m=models.find(x=>x.id===m.parent31);
    hiddenParts.clear();stepGroup=-1;cut=alpha=speed=1;resetSlice();
    cancelAnimationFrame(tween);attempt=[];split=false;spread.clear();
    partInfo=embedded||ctx?null:m.info31||window.AG31_LANDMARKS?.(m);
    cancelAnimationFrame(motion);model=m;values=m.vars.map(v=>v.value);focus='';partNames=[];
    netPanel.open=false;netPanel.hidden=Boolean(exam)||!['box','cube','frustum'].includes(m.id);
    timeline.hidden=Boolean(exam)||!dynamic.has(m.id);
    gauge.hidden=Boolean(exam)||(!m.motion&&!m.readouts);
    diagram.style.display=m.motion?'':'none';
    for(const meter of meters)meter.hidden=false;
    if(!gauge.hidden){
      up.querySelector('text').textContent=m.id==='newton'?'N':m.id==='spring'?'Fₛ':'Fₜ';
      right.setAttribute('visibility',m.id==='newton'?'visible':'hidden');
      gauge.setAttribute('aria-label',m.readouts?t('Өлчөөлөр','Измерения'):m.id==='spring'?t('Серпилгич күч жана оордук күчү','Сила упругости и сила тяжести'):m.id==='newton'?t('Күчтөрдүн багыты жана өлчөөлөр','Направления сил и измерения'):t('Жиптин тартылуу күчү жана оордук күчү','Натяжение нити и сила тяжести'));
    }
    lastSample=null;
    resetCamera();time=0;playing=false;animate();
    canvas.setAttribute('aria-label',label(m)+t(' · Жебелер менен бургула',' · Вращайте стрелками'));
    if(exam){
      values=exam;
      play.hidden=true;
      paint();return;
    }
    if(!embedded){
    $('course23').textContent=fields[m.subject]+' →';$('course23').href='subject15.html?subject='+m.subject;
    $('fields23').replaceChildren();
    for(const [field,name] of Object.entries(fields)){
      const b=button($('fields23'),name,()=>{location.hash=models.find(x=>x.subject===field).id});
      b.setAttribute('aria-pressed',field===m.subject);
    }
    }
    select.setAttribute('aria-label',t('Модель','Модель'));
    select.replaceChildren(...(embedded?choices.map(id=>models.find(x=>x.id===id)):models.filter(x=>x.subject===m.subject&&!(ctx&&x.detail31))).map(x=>new Option(label(x),x.id)));select.value=m.id==='plantCell'?'cell':m.id;
    if(m.id==='plantCell')select.selectedOptions[0].textContent=label(m);
    typeset($('rule'),m,undefined,rule(m));
    if(!embedded){
      const related=models.filter(x=>x.parent31===(m.parent31||m.id)||x.id===m.parent31);
      root.querySelector('.samples31')?.remove();
      const links=document.createElement('nav');links.className='samples31';
      for(const item of related.filter(x=>x!==m)){
        const a=document.createElement('a');a.textContent=label(item);a.href='#'+item.id;links.append(a);
      }
      if(!ctx&&links.childElementCount)select.after(links);
    }
    if(m.id==='mirror')$('rule').append(t('α — нормаль менен нурдун ортосундагы бурч.','α отсчитывается от нормали.'));
    $('lesson').replaceChildren(m.note?t(...m.note):window.AG23_LESSON(m));
    $('variables').replaceChildren();
    m.vars.forEach(({symbol,min,max,step,value},i)=>{
      const field=document.createElement('label'),input=document.createElement('input'),title=document.createElement('span');
      Object.assign(input,{type:'range',min,max,step,value});
      input.oninput=()=>{lastSample=null;values[i]=input.valueAsNumber;title.textContent=symbol+' = '+fmt(values[i]); update()};
      title.textContent=symbol+' = '+fmt(value);field.append(title,input);$('variables').append(field);
    });
    const hint=t('Буруу үчүн сүйрөңүз. Жылдыруу үчүн Shift же эки манжаны колдонуңуз. ','Вращайте мышью или пальцем. Сдвиг — Shift или два пальца. ')+
      (m.subject==='biology'?t('Окуу схемасы. Бөлүгүн тандаңыз.','Учебная схема. Выберите часть.'):
      m.id==='reaction'?t('Шарттуу кайра топтоо. Атомдордун саны сакталат. Кыймыл химиялык реакциянын механизмин көрсөтпөйт.','Условная перегруппировка с сохранением числа атомов. Траектории не описывают механизм реакции.'):
      m.subject==='chemistry'?t('Түстөр шарттуу, масштаб сакталган эмес.','Условные цвета и размеры, без соблюдения масштаба.'):
      m.id==='newton'?t('Күчтөрдүн багыттары. N = mg. Ар бир тажрыйба 1 секундага созулат.','Направления сил. N = mg. Длительность заезда 1 секунда.'):
      m.id==='spring'?t('x тең салмактан ылдый карай өлчөнөт. Бөлүктүн баасы 0,1 м. Fₛ өйдө, mg ылдый багытталган.','Смещение x отсчитывается вниз от равновесия. Деление шкалы 0,1 м. Fₛ направлена вверх, mg вниз.'):
      m.id==='pendulum'?t('Fₜ жипти бойлой таянычка, mg ылдый багытталган. Шкаланын кадамы 0,05 рад.','Fₜ направлена вдоль нити к подвесу, mg вниз. Шаг шкалы 0,05 рад.'):
      ['throw','fall','slope','friction'].includes(m.id)?t('Кыймылдын аягында тажрыйба токтойт. Кайра баштоо үчүн «Иштетүү» баскычын басыңыз.','Опыт остановится в конце траектории. Нажмите «Запустить» для повторения.'):
      dynamic.has(m.id)?t('Кыймыл жай көрсөтүлөт, убакыт шарттуу.','Движение показано в условном времени.'):'');
    $('parts').replaceChildren();$('explain').textContent=hint;
    partNames=m.atlasParts&&!ctx?m.atlasParts.map(pair=>t(...pair.split('|'))):[...scene().parts];currentHint=hint;tools(hint);
    $('parts').hidden=Boolean(ctx)&&m.subject!=='biology';
    for(const text of partNames){
      const count=/^(Оң |Сол |Чоң |Кичине |Прав|Лев|Большой |Малый )/.test(text)?2:1;
      const names={lungs:[t('Кекиртек','Трахея'),t('Бронхтор','Бронхи'),t('Альвеолалар','Альвеолы'),t('Оң өпкө','Правое лёгкое'),t('Сол өпкө','Левое лёгкое')],
        plant:[t('Тамыр','Корни'),t('Ксилема','Ксилема'),t('Жалбырак','Лист')],cell:[t('Мембрана','Мембрана'),t('Ядро','Ядро'),t('Митохондрия','Митохондрии'),t('Эндоплазмалык тор','Эндоплазматическая сеть'),t('Гольджи аппараты','Аппарат Гольджи'),t('Рибосомалар','Рибосомы'),t('Ядрочо','Ядрышко'),t('Цитозоль','Цитозоль')]};
      const short=(!m.atlasParts||ctx)&&names[m.id]?.[partNames.indexOf(text)]||(text.includes(' — ')?text.split(' — ')[0]:text.endsWith('.')?text.split(' ').slice(0,count).join(' '):text);
      const b=button($('parts'),short,()=>{
        if(task(text))return;
        hiddenParts.delete(text);stepGroup=-1;focus=focus===text?'':text;
        for(const node of $('parts').children)node.setAttribute('aria-pressed',node===b&&Boolean(focus));
        $('explain').textContent=focus?describePart(focus):hint;
        if(model.id==='cubeSum'&&focus){
          const dims=focus.split(' — ')[0].split(' × ').map(letter=>values[letter==='a'?0:1]);
          $('explain').textContent+=' = '+dims.join(' × ')+' = '+dims.reduce((a,b)=>a*b);
        }
        paint();
      });
    }
    update();
    workstation(m);
    explore31(m);
  }
  // One-factor experiment. The curve samples the same function as the
  // numeric answer and the hypothesis uses the exact point, not the SVG.
  function plot32(m,bar){
    const panel=document.createElement('details'),title=document.createElement('summary');
    panel.className='plot32';
    title.textContent=t('График жана божомол','График и гипотеза');
    const axis=document.createElement('select'),result=document.createElement('output');
    axis.setAttribute('aria-label',t('Өзгөрмө','Переменная'));
    m.vars.forEach((v,i)=>axis.add(new Option(v.symbol,String(i))));
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('viewBox','0 0 360 164');svg.setAttribute('role','img');
    const question=document.createElement('p'),choices=document.createElement('div');
    panel.append(title,axis,svg,question,choices,result);bar.append(panel);
    const heading=rule(m).split(' · ')[0],name=heading.split(/=|≈/)[0].trim();
    const tag=(key,attrs,text='')=>{
      const node=document.createElementNS(svg.namespaceURI,key);
      for(const [k,v] of Object.entries(attrs))node.setAttribute(k,v);
      node.textContent=text;svg.append(node);
    };
    function draw(){
      if(!panel.open)return;
      const k=axis.selectedIndex,{min,max,symbol,step}=m.vars[k];
      const f=x=>{const args=values.slice();args[k]=x;return m.value(...args)[0]};
      const a=values[k],b=a+step<=max+1e-9?Math.min(a+step,max):min;
      const y=f(a),target=f(b);
      const xs=Array.from({length:65},(_,j)=>min+(max-min)*j/64);
      const ys=xs.map(f);
      const lo=Math.min(0,...ys),hi=Math.max(...ys),px=x=>61+281*(x-min)/(max-min),py=v=>128-110*(v-lo)/(hi-lo||1);
      svg.replaceChildren();
      svg.setAttribute('aria-label',symbol+' = '+fmt(a)+' → '+name+' = '+fmt(y));
      tag('path',{d:'M61 12V128H345',stroke:'currentColor',opacity:.45,fill:'none'});
      tag('polyline',{points:xs.map((x,i)=>px(x)+','+py(ys[i])).join(' '),fill:'none',stroke:'currentColor','stroke-width':3});
      tag('path',{d:'M'+px(a)+' 128V'+py(y)+'H61',stroke:'currentColor','stroke-dasharray':'4 3',fill:'none'});
      tag('circle',{cx:px(a),cy:py(y),r:5,fill:'currentColor'});
      for(const [x,h,value,align] of [[54,22,fmt(hi),'end'],[54,131,fmt(lo),'end'],[61,147,fmt(min),'middle'],[342,147,fmt(max),'middle'],[198,151,symbol,'middle']]){
        tag('text',{x,y:h,'text-anchor':align,fill:'currentColor','font-size':13},value);
      }
      question.textContent=symbol+' '+fmt(a)+' → '+fmt(b)+' · '+name+' '+fmt(y)+' → ?';
      choices.replaceChildren();result.textContent='';
      for(const [delta,word] of [[1,t('Өсөт','Вырастет')],[0,t('Өзгөрбөйт','Не изменится')],[-1,t('Азаят','Уменьшится')]]){
        button(choices,word,()=>{
          const actual=Math.abs(target-y)<1e-9?0:Math.sign(target-y);
          const input=$('variables').querySelectorAll('input')[k];
          input.value=b;input.dispatchEvent(new Event('input'));
          result.textContent=(actual===delta?t('Туура. ','Верно. '):t('Божомол ырасталган жок. ','Гипотеза не подтвердилась. '))+
            heading+' · '+fmt(y)+' → '+fmt(target)+' · Δ = '+fmt(target-y);
        });
      }
    }
    panel.ontoggle=axis.onchange=draw;
    refreshPlot=draw;
  }
  function workstation(m){
    root.querySelector('.bench32')?.remove();
    study.hidden=false;
    if(embedded||!engine)return;
    const bar=document.createElement('div');
    bar.className='bench32';
    $('parts').before(bar);
    if(partNames.length>1){
      const search=document.createElement('input');
      search.type='search';
      search.placeholder=t('Бөлүктү издөө','Поиск детали');
      search.setAttribute('aria-label',search.placeholder);
      search.oninput=()=>{
        const text=search.value.trim().toLowerCase();
        [...$('parts').children].forEach((b,i)=>{
          b.hidden=![b.textContent,partNames[i],...partInfo?.[i]?.slice(0,3)||[]].join(' ').toLowerCase().includes(text);
        });
      };
      bar.append(search);
    }
    // Save only the camera, never a pupil's identity, exercise or results.
    const key='ag.lab.camera.1.'+m.id;
    const read=()=>{
      try{
        const v=JSON.parse(localStorage.getItem(key));
        if(Array.isArray(v)&&v.length===5&&v.every(Number.isFinite)&&v[2]>=.45&&v[2]<=6&&Math.max(Math.abs(v[3]),Math.abs(v[4]))<=.46)return v;
      }catch{}
    };
    button(bar,t('Ракурсту сактоо','Сохранить ракурс'),()=>{
      try{
        localStorage.setItem(key,JSON.stringify([yaw,tilt,Math.min(zoom,6),pan.x/canvas.clientWidth,pan.y/canvas.clientHeight]));
        restore.disabled=!read();
      }catch{$('explain').textContent=t('Браузер сактоого уруксат берген жок.','Хранилище браузера недоступно.')}
    });
    const restore=button(bar,t('Менин ракурсум','Мой ракурс'),()=>{
      const v=read();if(!v)return;
      cancelAnimationFrame(motion);
      [yaw,tilt,zoom]=v;pan.x=v[3]*canvas.clientWidth;pan.y=v[4]*canvas.clientHeight;paint();
    });
    restore.disabled=!read();
    if(study.childElementCount){
      const fold=button(bar,t('Жөндөөлөр','Настройки'),()=>{
        study.hidden=!study.hidden;fold.setAttribute('aria-expanded',String(!study.hidden));
      });
      fold.setAttribute('aria-expanded','true');
    }
    if(m.subject==='physics')plot32(m,bar);
    if(['water','ammonia','co2','methane'].includes(m.id)){
      const toggle=button(bar,t('Мейкиндик модели','Пространственная модель'),()=>{
        if(attempt.length)return;
        const space=canvas.dataset.packing!=='space';
        canvas.dataset.packing=space?'space':'stick';
        toggle.setAttribute('aria-pressed',String(space));
        toggle.textContent=space?t('Шар жана таякча','Шаростержневая модель'):t('Мейкиндик модели','Пространственная модель');
        focus='';hiddenParts.clear();
        for(const [i,b] of [...$('parts').children].entries()){
          b.disabled=space&&i>0;b.setAttribute('aria-pressed','false');
        }
        $('explain').textContent=space?t('Атомдордун салыштырма өлчөмү шарттуу көрсөтүлдү.','Показаны относительные размеры атомов в условном масштабе.'):currentHint;
        paint();
      });
    }
    if(['cube','box'].includes(m.id)){
      const ruler=document.createElement('details'),summary=document.createElement('summary'),out=document.createElement('output');
      summary.textContent=t('Чокулар жана бурчтар','Вершины и углы');
      ruler.append(summary);bar.append(ruler);
      const picks=[];
      function measure(){
        if(ruler.open)canvas.dataset.vertices=picks.join('');else delete canvas.dataset.vertices;
        const [a,b=a,h=a]=values;
        const p=picks.map(i=>[i&1?a:0,i&2?b:0,i&4?h:0]);
        const title=picks.map(i=>'ABCDEFGH'[i]).join('');
        if(p.length<2)out.textContent=t('Үч чокуну тандаңыз','Выберите три вершины')+' · '+title;
        else{
          const vector=j=>p[j].map((x,k)=>x-p[1][k]),u=vector(0),v=p.length===3?vector(2):null;
          const len=x=>Math.hypot(...x);
          const dot=v&&u.reduce((s,x,k)=>s+x*v[k],0);
          out.textContent=title.slice(0,2)+' = '+fmt(len(u))+(v?' · ∠'+title+' = '+fmt(Math.acos(Math.max(-1,Math.min(1,dot/len(u)/len(v))))*180/Math.PI)+'°':'');
        }
        paint();
      }
      for(let i=0;i<8;i++)button(ruler,'ABCDEFGH'[i],()=>{
        if(picks.length===3)picks.length=0;
        if(!picks.includes(i))picks.push(i);
        measure();
      });
      ruler.append(out);ruler.ontoggle=()=>{if(m===model)measure()};
      $('variables').oninput=measure;
    }else $('variables').oninput=null;
  }

  // Session-only activities. These never construct exam attempts or save scores.
  function explore31(m){
    root.querySelector('.work31')?.remove();
    if(embedded||!engine)return;
    const panel=document.createElement('details');panel.className='work31';
    const title=document.createElement('summary');title.textContent=t('Тажрыйба жана тапшырмалар','Опыты и задания');
    const actions=document.createElement('div'),answers=document.createElement('div'),note=document.createElement('output');
    note.setAttribute('aria-live','polite');
    panel.append(title,actions,note,answers);$('explain').after(panel);
    let anchor;
    const reading=()=>m.value(...values);
    const caption=()=>m.vars.map(({symbol},i)=>symbol+' = '+fmt(values[i])).join(' · ');
    button(actions,t('Өлчөө','Записать замер'),()=>{
      answers.replaceChildren();
      anchor={args:values.slice(),value:reading()};
      note.textContent=caption()+' → '+anchor.value.map(fmt).join(' / ');
    });
    button(actions,t('Салыштыруу','Сравнить'),()=>{
      if(!anchor){note.textContent=t('Адегенде өлчөө жүргүзүңүз.','Сначала запишите замер.');return}
      const second=reading();
      answers.replaceChildren();
      note.textContent=anchor.args.map(fmt).join(' / ')+' → '+anchor.value.map(fmt).join(' / ')+'\n'+caption()+' → '+second.map(fmt).join(' / ')+
        '\nΔ = '+second.map((v,i)=>fmt(v-anchor.value[i])).join(' / ');
      button(answers,t('Биринчи өлчөөгө кайтуу','Вернуть первый замер'),()=>{
        [...$('variables').querySelectorAll('input')].forEach((el,i)=>{
          el.value=anchor.args[i];el.dispatchEvent(new Event('input'));
        });
        note.textContent=caption();answers.replaceChildren();
      });
    });
    if(dynamic.has(m.id)){
      button(actions,t('Бир кадам','Шаг +5%'),()=>{playing=false;animate();time=time>=1?0:Math.min(1,time+.05);paint()});
      button(actions,t('Кайталоо','Повторить'),()=>{time=0;playing=true;animate();paint()});
    }
    const mix=items=>{
      const order=items.slice();
      for(let i=order.length-1;i>0;i--){
        const j=Math.floor(Math.random()*(i+1));
        [order[i],order[j]]=[order[j],order[i]];
      }
      return order;
    };
    if(partInfo){
      const functionText=i=>t(partInfo[i][5],partInfo[i][6]);
      button(actions,t('Кызматын аныкта','Определить функцию'),()=>{
        if(attempt.length)return;
        answers.replaceChildren();
        const options=mix(partInfo.map((_,i)=>i)).slice(0,4),k=options[0];
        focus='';$('parts').children[k].click();
        const name=t(...partInfo[k].slice(0,2));
        $('explain').textContent=name;
        note.textContent=name+' — ?';
        for(const i of mix(options))button(answers,functionText(i),()=>{
          note.textContent=(i===k?t('Туура. ','Верно. '):t('Бул башка бөлүктүн кызматы. ','Это функция другой части. '))+name+' — '+functionText(k)+'.';
          if(i!==k)note.textContent+='\n'+t(...partInfo[i].slice(0,2))+' — '+functionText(i)+'.';
          answers.replaceChildren();
        });
      });
    }
    const path={
      heart:['Оң дүлөйчө|Правое предсердие','Оң карынча|Правый желудочек','Өпкө артериясы|Лёгочная артерия','Өпкөнүн капиллярлары|Капилляры лёгких','Өпкө веналары|Лёгочные вены','Сол дүлөйчө|Левое предсердие','Сол карынча|Левый желудочек','Аорта|Аорта'],
      digestion:['Кызыл өңгөч|Пищевод','Ашказан|Желудок','Ичке ичеги|Тонкая кишка','Жоон ичеги|Толстая кишка'],
      lungs:['Кекиртек|Трахея','Бронх|Бронх','Бронхиола|Бронхиола','Альвеола|Альвеола'],
      microNephron:[0,1,2,3,4,5],microImpulse:[0,1,2,4,5],microEye:[0,1,2,3,4,5],microKidney:[1,2,3,4]
    };
    const steps=path[m.id]||(!m.detail31&&path[m.parent31])||(m.id==='circulation'?path.heart:null);
    if(steps||m.stageLabels){
      const labels=m.stageLabels?.map(row=>t(...row))||steps.map(row=>typeof row==='number'?t(...m.info31[row].slice(0,2)):t(...row.split('|')));
      button(actions,steps===path.heart?t('Кандын багыты','Путь крови'):t('Иретин тап','Порядок этапов'),()=>{
        answers.replaceChildren();
        let i=1;
        note.textContent=labels[0]+' → ?';
        for(const name of mix(labels.slice(1))){
          const b=button(answers,name,()=>{
            if(name!==labels[i]){
              note.textContent=t('Бул кадамда туура багыт','На этом шаге верный переход')+' · '+labels[i-1]+' → '+labels[i]+'. '+t('Кайталап көрүңүз.','Попробуйте ещё раз.');
              return;
            }
            b.disabled=true;i++;
            note.textContent=labels.slice(0,i).join(' → ')+(i===labels.length?t(' · Туура!',' · Верно!'):' → ?');
          });
        }
      });
    }
    if(partInfo?.length>=2)button(actions,t('Катаны тап','Найти ошибку'),()=>{
      answers.replaceChildren();
      const [a,b]=mix(partInfo);
      const wrong=Math.random()<.5;
      const rows=[[a,wrong?b:a],[b,wrong?b:a]];
      note.textContent=t('Кайсы жуп туура эмес?','Какая пара неверна?');
      for(const [obj,fn] of rows)button(answers,t(...obj.slice(0,2))+' — '+t(fn[5],fn[6]),()=>{
        note.textContent=(obj!==fn?t('Туура! ','Верно! '):t('Бул туура жуп. ','Эта пара верна. '))+[a,b].map(row=>t(...row.slice(0,2))+' — '+t(row[5],row[6])).join('. ');
      });
    });
  }
  const pointers=new Map();
  let start,dist=0;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let targetYaw,targetTilt,motion;
  const distance=()=>{const [a,b]=pointers.values();return Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)};
  function smooth(){
    const rate=reduced.matches?1:.4;
    yaw+=(targetYaw-yaw)*rate;tilt+=(targetTilt-tilt)*rate;paint();
    if(Math.abs(yaw-targetYaw)+Math.abs(tilt-targetTilt)>.001)motion=requestAnimationFrame(smooth);
  }
  let drag;
  canvas.onpointerdown=e=>{
    canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,e);
    cancelAnimationFrame(motion);targetYaw=yaw;targetTilt=tilt;
    grip=!exam&&model.drag&&pointers.size===1&&engine?.vertex(e,true);
    drag=e;start=pointers.size===1?e:null;if(!start)dist=distance();
  };
  canvas.onpointermove=e=>{
    if(!pointers.has(e.pointerId))return;
    const previous=pointers.get(e.pointerId);
    pointers.set(e.pointerId,e);
    if(pointers.size>1||e.shiftKey||e.buttons===2){
      const delta=(key,limit,initial)=>Math.max(-limit,Math.min(limit,initial+(e[key]-previous[key])/pointers.size));
      pan.x=delta('clientX',canvas.clientWidth*.45,pan.x);
      pan.y=delta('clientY',canvas.clientHeight*.45,pan.y);
      if(pointers.size===1){drag=e;paint();return}
      const next=distance();if(dist>0)scale(zoom*(next/dist-1));dist=next;return;
    }
    if(!drag)return;
    if(grip){
      const point=engine.vertex(e);
      if(point)for(const [i,k] of [[1,'x'],[2,'y']]){
        const input=$('variables').querySelectorAll('input')[i];
        input.value=Math.round(point[k]);input.dispatchEvent(new Event('input',{bubbles:true}));
      }
      return;
    }
    targetYaw+=(e.clientX-drag.clientX)/110;targetTilt+=(e.clientY-drag.clientY)/110;drag=e;
    cancelAnimationFrame(motion);smooth();
  };
  canvas.onpointerup=e=>{
    if(!exam&&!grip&&start&&Math.hypot(e.clientX-start.clientX,e.clientY-start.clientY)<5)engine?.pick(e);
  };
  canvas.onlostpointercapture=e=>{pointers.delete(e.pointerId);drag=null;start=null};
  canvas.oncontextmenu=e=>e.preventDefault();
  canvas.onwheel=e=>{if(e.ctrlKey||e.metaKey){e.preventDefault();scale(-e.deltaY*.003)}};
  canvas.onkeydown=e=>{
    if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key))return;
    e.preventDefault();yaw+=e.key==='ArrowRight'?.14:e.key==='ArrowLeft'?-.14:0;tilt+=e.key==='ArrowUp'?.14:e.key==='ArrowDown'?-.14:0;paint();
  };
  if(select)select.onchange=()=>{if(embedded)load(models.find(m=>m.id===select.value));else location.hash=select.value};
  function open(){load(models.find(m=>m.id===(embedded?choices[0]:location.hash.slice(1)))||models[0])}
  open();
  if(!embedded)window.addEventListener('hashchange',open,{signal:events.signal});
  const resize=new ResizeObserver(paint);resize.observe(canvas);
  const fallback=()=>{
    if(destroyed)return;
    if(!exam)$('parts').hidden=model.subject!=='biology';
    ctx=canvas.getContext('2d');
    if(!exam&&model.id==='plantCell')load(models.find(m=>m.id==='cell'));
    if(!exam&&model.detail31)load(models.find(x=>x.id===model.parent31));
    else if(!exam&&model.atlasParts)load(model);
    canvas.dataset.renderer='2d';
    canvas.title=t('Эки өлчөмдүү схема','Двумерная схема');paint();
  };
  const begin=async()=>{
    try{
      const module=await import('/lab23-webgl.js'+stamp);
      if(destroyed)return;
      engine=module.create(canvas,text=>$('parts')?.children[partNames.indexOf(text)]?.click(),paint);
      if(!engine)return fallback();
      canvas.dataset.renderer='webgl';
      if(!exam){tools(currentHint);workstation(model);explore31(model)}
      paint();
    }catch(error){
      if(engine)throw error;
      fallback();
    }
  };
  begin();
  const dispose=()=>{
    destroyed=true;cancelAnimationFrame(tween);events.abort();cancelAnimationFrame(frame);cancelAnimationFrame(motion);
    observer.disconnect();loading.disconnect();resize.disconnect();engine?.dispose();root.replaceChildren();
  };
  dispose.snapshot=()=>({id:model.id,values:values.slice(),yaw,tilt,zoom,time,playing,cut,angle,azimuth,gap,side,bisect,openChambers,turns:turns.slice(),alpha,speed,stepGroup,hidden:[...hiddenParts].map(name=>partNames.indexOf(name)),part:partNames.indexOf(focus),split,pan:[pan.x/canvas.clientWidth||0,pan.y/canvas.clientHeight||0]});
  dispose.restore=state=>{
    if(state?.id==='plantCell'&&model.id==='cell'&&model.specimen&&!exam)load(model.specimen);
    if(!state||state.id!==model.id)return;
    cancelAnimationFrame(motion);
    for(const [i,input] of [...$('variables').querySelectorAll('input')].entries()){
      input.value=state.values[i];if(values[i]!==input.valueAsNumber)input.oninput();
    }
    cancelAnimationFrame(tween);
    ({yaw,tilt,zoom,time,playing,split,cut=1,angle=0,azimuth=0,gap=0,side='low',bisect=false,openChambers=false,turns=[0,0],alpha=1,speed=1,stepGroup=-1}=state);
    if(sliceBox.hidden)resetSlice();
    updateSlice();
    const controls=sliceBox.hidden?[alpha,speed]:[cut,alpha,speed];
    for(const [i,input] of [...study.querySelectorAll('input')].entries())input.value=controls[i];
    hiddenParts.clear();
    for(const index of state.hidden||[])if(partNames[index])hiddenParts.add(partNames[index]);
    pan.x=state.pan[0]*canvas.clientWidth;pan.y=state.pan[1]*canvas.clientHeight;
    focus=partNames[state.part]||'';$('explain').textContent=focus?describePart(focus):currentHint;
    for(const [i,b] of [...$('parts').children].entries())b.setAttribute('aria-pressed',i===state.part);
    for(const name of partNames)spread.set(name,split?1:0);
    animate();paint();
  };
  return dispose;
  }
  window.AG_STUDIO={mount};
  if(document.body.dataset.agPage==='lab'){
    await window.AGARTUU16.account.catch(()=>null);
    mount(document.querySelector('main.lab23'));
  }
})();
