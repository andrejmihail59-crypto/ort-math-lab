/* Only metadata is loaded on the subject catalogue. The renderer starts on demand. */
(()=>{
  'use strict';
  const stamp=new URL(document.currentScript.src).search;
  const topics={
    math:{
      'Геометрия':'cube box prism pyramid cylinder cone sphere section net frustum triangle25 pythagoras polygon',
      'Алгебра':'balance numberLine array25 fraction squareSum cubeSum',
      'Логарифм':'log25','Логарифмдик теңдемелер':'log25','Тригонометрия':'unitCircle',
      'Туунду':'tangent integral','Туундунун белгиси жана экстремум':'tangent',
      'Теңдемелер системасы':'system25 balance','Түз сызыктын теңдемеси':'system25',
      'Прогрессия':'arithSeq geomSeq','Геометриялык прогрессия':'geomSeq',
      'Ыктымалдуулук':'prob25','Орточо сан, медиана жана мода':'mean25',
      'Катыш жана пропорция':'ratio25 fraction sale trip meeting chase tank',
      'Көп мүчөнү ажыратуу':'squareSum cubeSum parabola','Окшош үч бурчтуктар':'triangle25 pythagoras',
      'Парабола жана квадраттык моделдер':'parabola tangent',
      'Векторлор':'point vector'
    },
    physics:{
      'Механика':'newton gravity slope throw fall friction', 'Рычаг жана күч моменти':'lever',
      'Тең ылдамданган кыймыл':'fall newton slope',
      'Кыймылдын графиктери жана орун которуу':'throw fall',
      'Энергия':'fall pendulum spring','Басым жана суюктуктун басымы':'pressure','Архимед күчү':'buoyancy',
      'Электр':'series parallel field','Резисторлордун туташуусу':'series parallel',
      'Оптика':'mirror refraction','Жарыктын чагылышы жана жалпак күзгү':'mirror',
      'Термелүү мезгили жана жыштык':'pendulum spring','Гук мыйзамы жана серпилгичтик':'spring'
    },
    chemistry:{
      'Атом':'atom isotope','Мезгилдик система':'atom','Изотоптор жана массалык сан':'isotope',
      'Формулалар':'water co2 methane ammonia salt','Химиялык байланыштар':'water co2 methane ammonia salt',
      'Иондор жана заряд балансы':'salt','Стехиометрия':'reaction','Реакцияларды теңдөө жана түрлөрү':'reaction',
      'Реакциянын теңдемеси жана чектөөчү реагент':'reaction','Углеводороддор жана гомологдук катарлар':'methane'
    },
    biology:{
      'Клетка':'cell','Клетка мембранасы жана осмос':'cell','Анатомия':'heart lungs circulation brain skeleton digestion visualPath','Генетика':'dna',
      'Ботаника':'plant','Кан айлануунун чоң жана кичине айлампасы':'circulation heart',
      'Өпкөдө жана ткандарда газ алмашуу':'lungs circulation','Өсүмдүктөгү зат ташуу':'plant'
    },
    geography:{'Координаталар':'globe parallelLength day','Рельеф':'relief earthLayers'}
  };
  // Only illustrations where the geometry is supplied or schematic. No computed labels,
  // formulas, animation, sliders, textual part descriptions or checked answers in a test.
  const figures={sphere:[1],cube:[3],box:[3,4,12],cone:[2,4],section:[1,50],pyramid:[1,1],cylinder:[1,2],
    fall:[4],mirror:[65],refraction:[30,1.5],pendulum:[2],cell:[5],heart:[72,70]};
  let loading,dispose,current,revision=0;
  function asset(file){
    return new Promise((resolve,reject)=>{
      const css=file.endsWith('.css');
      const node=document.createElement(css?'link':'script');
      if(css){node.rel='stylesheet';node.href='/'+file+stamp}
      else node.src='/'+file+stamp;
      node.onload=resolve;node.onerror=()=>{node.remove();reject(Error(file))};
      document.head.append(node);
    });
  }
  async function load(){
    await Promise.all([window.katex||asset('assets/katex.js'),window.AGARTUU_MATH||asset('math-render.js'),
      asset('lab-formulas26.js'),asset('interactive25.js'),asset('lab23.css'),asset('geometry23.js'),asset('lab23-lessons.js')]);
    await asset('lab23-models.js');await asset('lab23.js');
  }
  function close(){
    revision++;
    if(current){current.button.setAttribute('aria-expanded','false');current.host.hidden=true;current.host.replaceChildren()}
    dispose?.();dispose=null;current=null;
  }
  function insert(parent,ids,exam=false){
    const {t}=window.AGARTUU_I18N;
    const host=document.createElement('div'),button=document.createElement('button');
    button.type='button';button.className='ag16-btn scene-trigger';
    button.textContent=exam?t('3D · Схема (масштабсыз)','3D · Схема без масштаба'):t('3D · Изилдөө','3D · Исследовать');
    button.setAttribute('aria-expanded','false');
    host.className='lab23 embedded23'+(exam?' figure23':'');host.hidden=true;
    button.onclick=async()=>{
      const opened=current?.host===host;
      close();
      if(opened)return;
      const token=revision;
      current={button,host};
      button.setAttribute('aria-expanded','true');
      host.hidden=false;host.textContent=t('Жүктөлүүдө…','Загрузка…');
      try{
        await (loading??=load());
        if(token!==revision||!host.isConnected)return;
        dispose=window.AG_STUDIO.mount(host,ids,exam);
        host.scrollIntoView({block:'nearest'});
      }catch{
        loading=null;close();
        button.textContent=t('3D · Кайра жүктөө','3D · Повторить загрузку');
      }
    };
    parent.append(button,host);
    if(!exam)parent.addEventListener('toggle',()=>{if(!parent.open&&current?.host===host)close()});
    return button;
  }
  window.AG_SUBJECT_3D={
    topics,close,inline:insert,ready:()=>loading??=load(),
    lesson(section,subject,topic){
      const ids=topics[subject]?.[topic];
      if(ids)insert(section,ids.split(' '));
    },
    qr(field,id){
      if(Object.hasOwn(figures,id))insert(field,[id],figures[id]);
    },
    figure(field,question){
      const id=question[7];
      if(question[6]?.includes('-j23-')&&Object.hasOwn(figures,id))insert(field,[id],figures[id]);
    },
    review(detail,question){
      if(question[6]?.includes('-j23-')&&question[7])insert(detail,[question[7]]);
    }
  };
})();
