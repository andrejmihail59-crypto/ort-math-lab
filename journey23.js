(async()=>{
  'use strict';
  const {t,activate,date}=window.AGARTUU_I18N;
  const $=id=>document.getElementById(id), el=(tag,text,cls)=>{
    const node=document.createElement(tag);if(text!=null)node.textContent=text;if(cls)node.className=cls;return node;
  };
  const paths={
    route:'M6 19h12a3 3 0 0 0 0-6H6a3 3 0 0 1 0-6h5M20 6c0 2-3 5-3 5s-3-3-3-5a3 3 0 1 1 6 0Zm-3 0v.1M4 19a2 2 0 1 1 4 0a2 2 0 1 1-4 0',
    book:'M2 4q5-2 10 1q5-3 10-1v16q-5-2-10 1q-5-3-10-1zM12 5v16',
    aim:'M21 12a9 9 0 1 1-9-9M17 12a5 5 0 1 1-5-5M12 12l8-8m-3 3V4l3-3v3h3l-3 3z',
    flag:'M4 22V2m0 2h16l-3 4 3 4H4',
    school:'M2 8l10-5 10 5zM5 11v7m5-7v7m4-7v7m5-7v7M2 21h20',
    chart:'M4 20v-5m5 5V9m5 11v-7m5 7V5M4 10l5-6 5 3 6-6',
    trend:'M4 20v-7m7 7V4m7 16V8',
    test:'M20 12v6a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3h10M8 11l4 4L22 4',
    list:'M4 2h16v20H4zM8 7l1 1 2-2m2 1h3M8 12l1 1 2-2m2 1h3M8 17h8',
    calendar:'M3 5h18v16H3zM3 10h18M7 3v4m10-4v4m-9 8h2m3 0h2',
    bell:'M3 18h18l-2-4v-4a7 7 0 0 0-14 0v4zM10 21q2 3 4 0M12 3V1',
    arrow:'M9 5l7 7-7 7',back:'M15 5l-7 7 7 7',check:'M4 12l5 5L20 6',
    theme:'M20 15A9 9 0 0 1 9 3a9 9 0 1 0 11 12Z'
  };
  function icon(id){
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('aria-hidden','true');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('class','i');
    const path=document.createElementNS(svg.namespaceURI,'path');path.setAttribute('d',paths[id]);svg.append(path);return svg;
  }
  const go=(name,action,glyph,cls)=>{
    const link=el(typeof action==='string'?'a':'button',name,cls);
    if(typeof action==='string')link.href=action;else link.onclick=action;
    if(glyph)link.prepend(icon(glyph));return link;
  };
  async function api(path,body){
    const response=await fetch('/api/account/'+path,{cache:'no-store',...(body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})});
    if(!response.ok)throw Error();return response.json();
  }
  const universities=window.AGARTUU_UNIVERSITIES||[];
  let me,stats,map,journey,preview=false;
  const panel=$('panel'),content=$('content');
  function show(title,...children){
    content.replaceChildren(el('h2',title),...children);
    if(!panel.open)panel.showModal();panel.scrollTop=0;
  }
  function theme(dark){
    document.body.classList.toggle('dark',dark);$('theme').ariaLabel=dark?t('Жарык тема','Светлая тема'):t('Караңгы тема','Тёмная тема');
    $('theme').replaceChildren(icon('theme'));
  }
  const link=(label,url)=>go(label+'  →',url,null,'row');
  const nameOf=row=>t(row.title,window.AGARTUU_TOPIC_TITLES_RU[row.id]||row.title);
  const practice=row=>'learning20.html?topic='+encodeURIComponent(row.id)+'#practice';
  const exam='ort-platform.html#setup';
  function prepare(){
    const {goal}=journey;
    const last=stats.recent.at(-1)?.score??null;
    const target=stats.target, gap=target&&last!=null?Math.max(0,target-last):null;
    const earned=map.topics.filter(row=>row.status==='mastered');
    const weak=map.topics.filter(row=>row.status==='review');
    const next=map.topics.find(row=>row.id===map.next);
    const uni=universities.find(row=>row.id===goal.university);
    const title=t('Менин жолум','Мой путь'),ort=t('ЖРТ','ОРТ'),aim=t('Максат','Цель'),school=t('Университет','Университет');
    const today=t('Бүгүнкү тапшырма','Задания на сегодня');
    const adjust=t('Максатты өзгөртүү','Изменить цель');
    const scenario=()=> gap===null?t('Деңгээлиңизди тест менен аныктаңыз.','Пройдите тест для оценки уровня.'):
      gap===0?t('Максатка жеттиңиз. Натыйжаны бекемдеңиз.','Цель достигнута. Закрепите результат.'):
      t('Максатка чейин '+gap+' балл. ','До цели '+gap+' балл. ')+(gap>30?t('Негизги темаларды ирети менен өтүңүз.','Пройдите базовые темы последовательно.'):t('Каталарды талдап, убакытка машыгыңыз.','Разберите ошибки и тренируйтесь на время.'));
    function edit(){
      const form=el('form');
      function field(label,input){const row=el('label',label);row.append(input);form.append(row);return input}
      const score=field(ort+' · 1–245',el('input'));
      const peak=el('button',t('230+ чокусу','Вершина 230+'),'cta');
      peak.type='button';peak.onclick=()=>{score.value=230;score.focus()};form.append(peak);
      Object.assign(score,{type:'number',name:'target',required:true,min:1,max:245,value:target||230});
      const job=field(t('Кесип','Профессия'),el('input'));job.maxLength=80;job.name='job';job.value=goal.job||'';
      const institute=field(school,el('select'));institute.name='university';
      institute.append(new Option('—',''),...universities.map(u=>new Option(u.short+' · '+u.name,u.id)));institute.value=goal.university||'';
      const pace=field(t('Жети күндө канча күн машыгасыз?','Дней занятий за неделю'),el('select'));
      for(const n of [3,5,7])pace.append(new Option(n,n));pace.value=goal.pace||3;
      const save=el('button',preview?t('Алдын ала көрүү','Примерить цель'):t('Сактоо','Сохранить'),'cta'),error=el('p');
      form.append(save,error);
      form.onsubmit=async e=>{
        e.preventDefault();save.disabled=true;
        try{
          const update=preview?{target:score.valueAsNumber,goal:{job:job.value,university:institute.value,pace:Number(pace.value)}}:await api('journey23',{profileId:me.profileId,target:score.valueAsNumber,job:job.value,university:institute.value,pace:Number(pace.value)});
          stats.target=update.target;journey.goal=update.goal;panel.close();prepare();
        }catch{save.disabled=false;error.textContent=t('Маалыматты текшерип, кайра аракет кылыңыз.','Проверьте данные и повторите попытку.')}
      };
      show(t('Менин келечегим','Моё будущее'),form);
    }
    function passport(){
      const log=el('div');
      const days=stats.weekly.filter(row=>row.count>0||journey.studyDays.includes(row.day)||row.day===stats.today&&journey.today.length).length;
      log.append(el('p',t('Акыркы 7 күндөгү активдүү күндөр','Дни занятий за последние 7 дней')+' · '+days+' / '+(goal.pace||3)),
        el('h3',t('Баллдардын өзгөрүшү','Динамика баллов')));
      for(const row of stats.recent.slice(-5)){
        const p=el('p',date(row.day+'T12:00:00Z')+' · '+row.score+' / 245'),bar=el('progress');bar.max=245;bar.value=row.score;p.append(bar);log.append(p);
      }
      if(!stats.recent.length)log.append(link(t('Тесттен өтүү','Пройти тест'),exam));
      const achievements={'first-test':t('Биринчи тест','Первый тест'),'three-days':t('Үч активдүү күн','Три дня занятий'),'score-200':t('200 балл','Рубеж 200 баллов'),'first-daily':t('Биринчи күндүк тапшырма','Первое задание дня')};
      log.append(el('h3',t('Жетишкендиктер','Достижения')+' · '+stats.achievements.length));
      for(const a of stats.achievements)log.append(link(achievements[a.id]+' · '+date(a.day+'T12:00:00Z'),'challenge23.html#story'));
      log.append(el('h3',t('Өздөштүрүлгөн темалар','Освоенные темы')+' · '+earned.length));
      for(const row of earned)log.append(link(nameOf(row)+' · '+row.percent+'%','topics.html#'+encodeURIComponent(row.id)));
      log.append(el('h3',t('Окуу портфолиосу','Учебное портфолио')));
      const subjects={math:'Математика',physics:'Физика',biology:'Биология',chemistry:'Химия',history:t('Тарых','История'),kyrgyz:t('Кыргыз тили','Кыргызский язык'),english:t('Англис тили','Английский язык'),russian:t('Орус тили','Русский язык'),geography:'География'};
      for(const q of journey.courses.slice(-5).reverse())log.append(link(subjects[q.subject]+' · '+date(q.date)+' · '+q.correct+'/'+q.total,'subject15.html?subject='+q.subject));
      log.append(link(t('Сертификаттар','Сертификаты'),'account.html#myCertificates'),link(t('Бардык жыйынтыктар','Все результаты'),'index.html#results'),
        el('p',t('Бул AGARTUUнун машыгуу баллдары.','Баллы тренировок AGARTUU.')));
      show(t('Билим паспорту','Паспорт знаний'),log);
    }
    function improve(){
      const rows=weak.length?weak.slice(0,5):next?[next]:[];
      show(t('Кийинки кадам','Следующий шаг'),el('p',scenario()),
        el('h3',weak.length?t('Кайталоо керек','Нужно повторить'):t('Сунушталган тема','Рекомендуемая тема')),
        ...rows.map(r=>link(nameOf(r)+(r.percent!=null?' · '+r.percent+'%':''),practice(r))),
        link(t('Билим картасы','Карта знаний'),'learning20.html'),link(t('Предметтер','Предметы'),'subject15.html'),
        link('AGARTUU Challenge','challenge23.html'),link(t('Каталарым','Мои ошибки'),'ort-platform.html#mistakes'));
    }
    function destination(){
      show(school,el('h3',uni?.name||t('Университетти тандаңыз','Выберите университет')),el('p',goal.job||''),
        link(t('Университеттердин каталогу','Каталог университетов'),'university.html'+(uni?'#'+uni.id:'')),link(adjust,edit));
    }
    function test(){
      show(t('Даярдык деңгээли','Уровень подготовки'),el('p',scenario()),
        link(t('Сынамык тест','Пробный тест'),stats.assessmentActive?'assessment17.html':exam),
        link(t('Көнүгүү','Практика'),'learning20.html#practice'),link(t('Билим паспорту','Паспорт знаний'),passport));
    }
    $('heading').replaceChildren(icon('route'),title);document.querySelector('h1').textContent=title;
    $('menu').replaceChildren(go(title,'journey23.html','route'),go(ort,exam,'book'),go(aim,edit,'aim'),go(school,destination,'school'),go('Прогресс',passport,'trend'));
    $('menu').firstChild.setAttribute('aria-current','page');
    $('stops').replaceChildren();
    const stations=[
      ['test',t('Тест','Тест'),last==null?t('Баштоо','Начать'):t('Азыркы деңгээл','Мой уровень')+' · '+last,test,10,90.5,2,2,31,last!=null],
      ['list',ort,'',stats.assessmentActive?'assessment17.html':exam,43.6,69.5,17,11,26,false],
      ['chart',t('Жакшыртуу','Улучшение'),'',improve,59.3,55,29.5,21,29,false],
      ['flag',aim,target?ort+' · '+target+'+':t('230+ чокусу','Вершина 230+'),edit,76.3,39.2,46,34,29,gap===0],
      ['school',school,uni?.short||t('Тандоо','Выбрать'),destination,84,22.5,66,49,31,false]
    ];
    const ratio=target&&last!==null?Math.min(1,last/target):0;
    const length=$('track').getTotalLength();
    document.querySelector('.advance').style.strokeDasharray=ratio*length+' '+length;
    for(const [glyph,name,subtitle,action,x,y,left,mobile,width,done] of stations){
      const a=go('',action,glyph,'stop'+(done?' done':''));const line=el('span',name);
      if(subtitle)line.append(el('small',subtitle));a.append(line,icon(done?'check':'arrow'));
      a.style.cssText='--left:'+left+'%;--y:'+y+'%;--mobile:'+mobile+'%;--w:'+width+'%';
      const pin=el('i',null,'pin');pin.style.left=x+'%';pin.style.top=y+'%';
      $('stops').append(pin,a);
    }
    const point=$('track').getPointAtLength(length*ratio);
    const marker=el('i',null,'pin current');marker.style.left=point.x/10+'%';marker.style.top=point.y/10+'%';
    $('stops').prepend(marker);
    const scores=el('div',null,'scores');
    for(const [text,n,action,suffix] of [[t('Азыркы даярдык','Мой уровень'),last,passport,''],[aim,target,edit,'+']]){
      const b=go(text,action),p=el('progress');p.max=245;p.value=n??0;p.ariaLabel=text;
      b.append(el('b',n==null?'—':n+suffix),p);scores.append(b);
    }
    $('progress').replaceChildren(go('Прогресс',passport,'aim','heading'),scores);
    const list=el('div',null,'today'),heading=go(today,'learning20.html#daily','calendar','heading');heading.append(icon('arrow'));
    for(const [name,codes,fallback] of [['Математика','AB','frac'],[t('Кыргыз тили','Языковые задания'),'CE','case'],[t('Окуу сабаттуулук','Чтение'),'D','read_infer']]){
      const preferred=map.topics.find(r=>codes.includes(r.section)&&r.status==='review')||map.topics.find(r=>r.id===fallback);
      const done=journey.today.some(code=>codes.includes(code));
      const row=go(name,preferred?practice(preferred):'learning20.html#daily'),box=el('i');
      if(done){box.className='done';box.append(icon('check'));row.ariaLabel=name+t(' · аткарылды',' · выполнено')}
      row.prepend(box);list.append(row);
    }
    $('tasks').replaceChildren(heading,list);
  }
  try{
    me=await api('me');
    if(!me.profileId||!me.verified){
      $('status').replaceChildren(link(t('Окуучу катары кирүү','Войти как ученик'),'login14.html?role=student&next=%2Fjourney23.html'),link('AGARTUU','index.html'));return;
    }
    activate(me.profile.language,{persist:false});
    const selector=$('ag16Mode');
    selector.hidden=!window.AG_CABINET.bind(me,selector,t);
    selector.setAttribute('aria-label',t('Кабинеттин режими','Режим кабинета'));
    if(me.viewMode!=='student'){
      location.replace(me.viewMode==='admin'?'/admin16.html':'/index.html');return;
    }
    preview=me.role!=='student';
    const message=text=>{ $('routeInfo').hidden=false;$('routeInfo').textContent=text };
    if(preview){
      // Local example only. No lookup of another account or student-only endpoint.
      message(t('Алдын ала көрүү · үлгү маалымат','Предпросмотр · пример данных'));
      const today=new Date().toISOString().slice(0,10);
      stats={recent:[{day:today,score:178}],target:230,weekly:[],today,achievements:[]};
      map={topics:[]};
      journey={goal:{university:'knu',pace:3},studyDays:[],today:[],courses:[]};
    }else{
      const optional=async (path,empty)=>{
        try{return await api(path)}catch{
          message(t('Айрым маалыматтар жүктөлгөн жок','Часть статистики временно недоступна'));
          return empty;
        }
      };
      [stats,map,journey]=await Promise.all([
        optional('dashboard18',{recent:[],target:me.profile.target,weekly:[],achievements:[]}),
        optional('learning20/map?language='+me.profile.language,{topics:[]}),api('journey23')
      ]);
      if(journey.profileId!==me.profileId)throw Error();
    }
    let dark;
    try{dark=localStorage.getItem('ort14_theme')}catch{}
    theme(dark==='dark'||(dark!=='light'&&matchMedia('(prefers-color-scheme: dark)').matches));
    $('theme').onclick=()=>{const value=!document.body.classList.contains('dark');theme(value);localStorage.setItem('ort14_theme',value?'dark':'light')};
    for(const node of document.querySelectorAll('[data-icon]'))node.append(icon(node.dataset.icon));
    $('avatar').ariaLabel=t('Жеке кабинет','Личный кабинет');
    $('avatar').textContent=(me.profile.name||me.email).split(' ').slice(0,2).map(s=>s[0]).join('').toUpperCase();
    if(me.profile.photo){const img=el('img');img.alt='';img.onload=()=>$('avatar').replaceChildren(img);img.src=me.profile.photo}
    $('bell').ariaLabel=t('Билдирүүлөр','Уведомления');
    $('bell').hidden=preview;
    const notices=preview?Promise.resolve([]):api('notifications').then(({items})=>{$('bell').classList.toggle('unread',items.some(item=>!item.read));return items}).catch(()=>null);
    $('bell').onclick=async()=>{
      const items=await notices;
      show($('bell').ariaLabel,...(items?.length?items.map(i=>link((i.title||t('Кабар','Уведомление'))+' · '+date(i.date),i.url)):[el('p',items?t('Билдирүү жок','Нет уведомлений'):t('Жүктөлгөн жок','Не удалось загрузить'))]));
      const ids=items?.filter(i=>!i.read).map(i=>i.id);
      if(ids?.length)api('notifications',{ids}).then(()=>$('bell').classList.remove('unread')).catch(()=>{});
    };
    document.querySelector('.contours').innerHTML=Array.from({length:18},(_,i)=>'<path fill="none" stroke="#00b5ab" opacity="'+(.5-i*.022)+'" transform="translate(0 '+i*15+')" d="M-5 75 Q30 76 65 44 T130 49 T210 22 T310 50"/>').join('');
    $('status').hidden=true;$('app').hidden=false;prepare();
  }catch{
    $('app').hidden=true;$('status').hidden=false;
    $('status').replaceChildren(el('p',t('Маршрут жүктөлгөн жок.','Не удалось загрузить маршрут.')),link(t('Кайра аракет кылуу','Повторить'),'journey23.html'),link('AGARTUU','index.html'));
  }
})();
