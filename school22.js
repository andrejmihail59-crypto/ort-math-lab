(() => {
  'use strict';

  const track=document.body.dataset.studyTrack;
  const {t,date}=window.AGARTUU_I18N;
  const menu=document.getElementById('studyCatalog');
  const session=document.getElementById('studySession');
  const status=document.getElementById('studyStatus');
  const historyPanel=document.getElementById('studyHistory');
  const endpoint='/api/account/school22';
  const events={practice:['Машыгуу','Практика'],topic:['Темалык тест','Тематический тест'],
    quarter:['Чейректик тест','Четвертной тест'],final:['Жыйынтык тест','Итоговый тест']};
  const levels=[['Мектептик','Школьный'],['Райондук','Районный'],['Облустук','Областной'],['Республикалык','Республиканский']];
  let data, account, saved=[], exam, result, grade=track==='school'?1:5, quarter=1, level='', subject='', schoolSubject='math';
  let timer, deadline, busy=false, queue=Promise.resolve(), selection=0;
  const label=values=>t(...values);
  function add(parent,tag,content,klass) {
    const item=document.createElement(tag);
    if (content!==undefined) item.textContent=content;
    if (klass) item.className=klass;
    parent.append(item);
    return item;
  }
  function action(parent,title,fn,primary=false) {
    const button=add(parent,'button',title,'ag16-btn'+(primary?'':' ag16-plain'));
    button.type='button'; button.onclick=fn;
    return button;
  }
  function link(parent,title,url) {
    const item=add(parent,'a',title,'ag16-btn ag16-plain');
    item.href=url;
    return item;
  }
  async function api(path,body) {
    const res=await fetch(path,{cache:'no-store',...(body && {method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({...body,track,profileId:account.profileId})})});
    const payload=await res.json();
    if (!res.ok) throw Object.assign(Error(),{code:payload.code});
    return payload;
  }
  function error(problem) {
    status.textContent=problem.code==='TARIFF_LIMIT'?window.AGARTUU16.tariffMessage(problem.code):
      t('Маалыматты жүктөө мүмкүн болгон жок. Дагы аракет кылыңыз.','Не удалось загрузить данные. Повторите попытку.');
  }
  const panel=(parent,title)=>{const el=add(parent,'section',undefined,'ag16-panel ag-program-panel'); if(title) add(el,'h2',title); return el;};
  function drawGrades(container) {
    const group=add(container,'div',undefined,'ag-program-grades');
    group.setAttribute('role','group');
    group.setAttribute('aria-label',t('Класс','Класс'));
    for (const n of data.grades) {
      const button=action(group,String(n),()=>{grade=n;drawCatalog();});
      button.setAttribute('aria-pressed',String(n===grade));
    }
  }
  function select(parent,title,options,value,change) {
    const input=add(add(parent,'label',title),'select');
    input.setAttribute('aria-label',title);
    for (const [id,name] of options) input.add(new Option(name,id));
    input.value=value;
    input.onchange=()=>change(input.value);
  }
  function ai(parent,unit,isTeacher) {
    if (!account?.email) return;
    const anchor=link(parent,isTeacher?t('AI менен сабак планын түзүү','Подготовить урок с AI'):t('AI жардамчысы','Подсказка AI'),
      '/ai20.html?draft=school');
    anchor.onclick=()=>{
      const message=(isTeacher?t('Сабактын кыска планын, бир мисал жана түшүнүүнү текшерүүчү тапшырма сунушта. ',
        'Предложи краткий план урока, разобранный пример и задание для проверки понимания. '):
        t('Бул теманы түшүнүү үчүн бир ишарат бер. ','Дай одну подсказку по этой теме. '))+
        grade+' '+t('класс','класс')+' · '+label(unit.title);
      try { sessionStorage.setItem('ag22-school-ai',JSON.stringify({profileId:account.profileId,at:Date.now(),message})); } catch {}
    };
  }
  function figure(parent,lesson) {
    if (!['math-4-4','math-6-4','math-7-4','math-8-3','math-11-4'].includes(lesson.id)) return;
    if (['math-4-4','math-11-4'].includes(lesson.id)) {
      const table=add(parent,'table');
      const week=lesson.id==='math-4-4';
      const entries=week?[[t('Дүйшөмбү','Понедельник'),12],[t('Шейшемби','Вторник'),15],[t('Шаршемби','Среда'),9]]:[[1,2],[2,3],[3,5],[4,10]];
      const row=add(table,'tr');
      for(const name of week?[t('Күнү','День'),t('Китептер','Книги')]:[t('Өлчөө','Измерение'),t('Маани','Значение')]) {
        const th=add(row,'th',name);th.scope='col';
      }
      for(const [key,value] of entries) {
        const row=add(table,'tr');add(row,'td',key);add(row,'td',value);
      }
      return;
    }
    const drawing=add(parent,'figure');
    const canvas=add(drawing,'canvas');canvas.width=300;canvas.height=170;
    const graph=lesson.id!=='math-8-3';
    const caption=graph?(lesson.id==='math-7-4'?'y = 2x − 1':'(−2; 3)'):t('Катеттер 6 жана 8, гипотенуза 10','Катеты 6 и 8, гипотенуза 10');
    canvas.setAttribute('aria-label',caption);canvas.setAttribute('role','img');
    add(drawing,'figcaption',caption);
    const g=canvas.getContext('2d');
    g.fillStyle='#f0f4fa';g.fillRect(0,0,300,170);
    g.strokeStyle='#143d71';g.fillStyle='#143d71';g.lineWidth=2;
    g.beginPath();
    if (graph) {
      g.moveTo(20,100);g.lineTo(280,100);g.moveTo(150,15);g.lineTo(150,157);g.stroke();
      g.fillText('x',278,95);g.fillText('y',155,18);
      if (lesson.id==='math-7-4') {
        g.beginPath(); g.moveTo(130,160); g.lineTo(190,40); g.stroke();
        for (const [x,y] of [[0,-1],[1,1],[2,3]]) {
          g.beginPath(); g.arc(150+x*20,100-y*20,3,0,2*Math.PI);g.fill();
        }
      }
      else {g.beginPath();g.arc(110,40,4,0,2*Math.PI);g.fill();}
    } else {
      g.moveTo(45,139);g.lineTo(45,34);g.lineTo(185,139);g.closePath();g.stroke();
      g.fillText('6',23,90);g.fillText('8',110,156);g.fillText('10',125,77);
    }
  }
  async function drawLesson(parent,id) {
    const seq=++selection;
    try {
      const row=await api('/api/school22/lesson/'+id);
      if (seq!==selection || !parent.isConnected) return;
      const card=panel(parent,label(row.title));
      add(card,'p',label(row.theory));
      const example=add(card,'div',undefined,'ag-program-example');
      add(example,'strong',t('Чечилген мисал','Разобранный пример'));add(example,'p',label(row.example));
      figure(card,row);
      const scenes={
        '1-1':'numberLine','1-2':'numberLine','1-3':'numberLine','2-3':'array25','3-3':'array25','3-4':'fraction',
        '4-3':'trip meeting chase','5-2':'fraction','5-3':'fraction','5-4':'sale fraction',
        '6-1':'ratio25','6-2':'numberLine','6-3':'ratio25 tank','7-1':'squareSum','7-2':'balance','7-3':'triangle25',
        '7-4':'system25','8-1':'pythagoras','8-2':'polygon','8-3':'pythagoras','8-4':'system25',
        '9-1':'parabola','9-2':'arithSeq geomSeq','9-3':'triangle25','9-4':'prob25',
        '10-1':'unitCircle','10-2':'log25 geomSeq','10-3':'cube box prism pyramid cylinder cone frustum sphere section net',
        '11-1':'tangent','11-2':'parabola tangent','11-3':'integral','11-4':'mean25'
      };
      const ids=id.startsWith('math-')?scenes[id.slice(5)]:id==='physics-7-3'?'pressure':null;
      if(ids)window.AG_SUBJECT_3D?.inline(card,ids.split(' '));
      const controls=add(card,'div',undefined,'ag16-actions');
      const teacher=['teacher','admin'].includes(account?.viewMode||account?.role);
      for (const [mode,title] of Object.entries(events)) action(controls,label(title),()=>start(id,mode),mode==='practice');
      ai(controls,row,teacher);
      if (teacher) {
        link(controls,t('Тест түзүү же QR таймаш ачуу','Конструктор тестов и QR-турнир'),'/test-builder.html?schoolLesson='+id);
        link(controls,t('Топтор жана үй тапшырмалары','Группы и домашние задания'),'/classroom13.html');
        action(controls,t('Басып чыгаруу / PDF','Печать / PDF'),()=>window.print());
      }
    } catch (problem) { error(problem); }
  }
  function drawCatalog() {
    if (!data) return;
    selection++;
    window.AG_SUBJECT_3D?.close();menu.replaceChildren();
    const filters=panel(menu,t('Классты тандаңыз','Выбрать класс'));
    drawGrades(filters);
    const complete=new Set(saved.filter(row=>row.track==='school' && row.points>0 && row.mode==='topic').map(row=>row.target));
    if (track==='school') {
      const grid=add(filters,'div',undefined,'ag-program-filters ag16-form');
      const subjects={math:t('Математика','Математика'),physics:t('Физика','Физика'),russian:t('Орус тили','Русский язык')};
      const choices=[...new Set(data.units.filter(row=>row.grade===grade).map(row=>row.subject))];
      if (!choices.includes(schoolSubject)) schoolSubject=choices[0];
      select(grid,t('Предмет','Предмет'),choices.map(id=>[id,subjects[id]]),schoolSubject,value=>{schoolSubject=value;drawCatalog();});
      select(grid,t('Чейрек','Четверть'),[1,2,3,4].map(n=>[n,String(n)]),quarter,value=>{quarter=Number(value);drawCatalog();});
      const units=data.units.filter(row=>row.grade===grade && row.subject===schoolSubject);
      const total=units.filter(row=>complete.has(row.id)).length;
      const meter=add(filters,'progress',undefined,'ag-program-progress');
      meter.max=units.length;meter.value=total;meter.setAttribute('aria-label',t('Класстагы прогресс','Прогресс по классу'));
      add(filters,'p',t('Темалык тесттен өткөн сабактар','Уроки с пройденным тематическим тестом')+' · '+total+' / '+units.length);
      const ready=units.filter(row=>row.quarter===quarter);
      const topic=add(filters,'div',undefined,'ag-program-filters ag16-form');
      const contents=add(menu,'div');
      function chosen(id) { contents.replaceChildren();drawLesson(contents,id); }
      select(topic,t('Тема','Тема'),ready.map(unit=>[unit.id,label(unit.title)]),ready[0].id,chosen);
      chosen(ready[0].id);
    } else {
      const grid=add(filters,'div',undefined,'ag-program-filters ag16-form');
      select(grid,t('Предмет','Предмет'),[['',t('Баары','Все')],['math',t('Математика','Математика')],
        ['logic',t('Логика','Логика')]],subject,value=>{subject=value;drawCatalog();});
      select(grid,t('Даярдык деңгээли','Уровень подготовки'),[['',t('Баары','Все')],...levels.map((name,i)=>[i+1,label(name)])],
        level,value=>{level=value;drawCatalog();});
      const ready=data.olympiads.filter(row=>row.grades.includes(grade) && (!subject || row.subject===subject) && (!level || row.level===Number(level)));
      if (!ready.length) add(filters,'p',t('Бул айкалыш үчүн топтом даярдала элек.','Для этого сочетания набор ещё готовится.'));
      for (const set of ready) {
        const node=panel(menu,label(levels[set.level-1])+' · '+(set.subject==='math'?t('Математика','Математика'):t('Логика','Логика')));
        add(node,'p',set.count+' '+t('тапшырма','задания')+' · '+set.minutes+' '+t('мүн.','мин'));
        action(node,t('Олимпиаданы баштоо','Начать олимпиаду'),()=>start(set.id,'training'),true);
      }
    }
  }
  async function start(target,mode) {
    if (!account?.email) {
      location.assign('/login14.html?next='+encodeURIComponent(location.pathname));return;
    }
    if (busy) return;
    busy=true;status.textContent='';
    try {
      const reply=await api(endpoint,{action:'start',target,mode,language:window.AGARTUU_I18N.language});
      exam=reply.exam;result=null;renderSession();session.scrollIntoView({block:'start'});
    } catch (problem) { error(problem); }
    finally { busy=false; }
  }
  async function complete() {
    if (busy || !exam) return;
    busy=true;clearInterval(timer);
    try {
      await queue;
      ({result}=await api(endpoint,{action:'finish',id:exam.id}));
      saved.push(result);exam=null;renderSession();drawCatalog();drawHistory();
    } catch (problem) { error(problem); }
    finally { busy=false; }
  }
  function renderSession() {
    clearInterval(timer);
    session.replaceChildren();
    const current=exam || result;
    if (!current) return;
    const name=track==='school'?data.units.find(row=>row.id===current.target)?.title:levels[(data.olympiads.find(row=>row.id===current.target)?.level || 1)-1];
    const card=panel(session,name?label(name):t('Жыйынтык','Результат'));
    if (result) {
      add(card,'p',t('Натыйжа','Результат')+' · '+result.points+' / '+result.total);
      if (result.points<result.total) {
        const missed=result.review.flatMap((row,i)=>row.chosen===row.correct?[]:[i+1]);
        add(card,'p',t('Кайталоо үчүн тапшырмалар ','Разберите задания ')+missed.join(', ')+'.');
      }
    }
    if (exam?.endsAt) {
      deadline=performance.now()+exam.remaining;
      const clock=add(card,'output',undefined,'ag-program-timer');clock.setAttribute('role','timer');
      const tick=()=>{
        const seconds=Math.max(0,Math.ceil((deadline-performance.now())/1000));
        clock.textContent=Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
        if (!seconds && !busy) complete();
      };
      timer=setInterval(tick,250);tick();
    }
    for (const [i,row] of current.items.entries()) {
      const field=add(card,'fieldset',undefined,'ag-program-question');
      add(field,'legend',(i+1)+'. '+row.prompt);
      for (const [choice,caption] of row.options.entries()) {
        const label=add(field,'label',undefined,'ag-program-choice');
        const radio=add(label,'input');radio.type='radio';radio.name='item-'+i;radio.checked=current.answers[i]===choice;radio.disabled=Boolean(result);
        add(label,'span',caption);
        radio.onchange=()=>{
          current.answers[i]=choice;
          queue=queue.then(()=>api(endpoint,{action:'answer',id:current.id,index:i,choice})).catch(error);
        };
      }
      if (result) {
        const feedback=result.review[i];
        add(field,'p',t('Туура жооп','Правильный ответ')+' · '+row.options[feedback.correct]);
        add(field,'p',feedback.explanation);
      }
    }
    if (exam) action(card,t('Аяктоо','Завершить'),complete,true);
  }
  function drawHistory() {
    historyPanel.replaceChildren();
    const entries=saved.filter(row=>row.track===track).slice(-12).reverse();
    if (!entries.length) return;
    const card=panel(historyPanel,t('Натыйжалар','История результатов'));
    for (const entry of entries) {
      const unit=data.units.find(row=>row.id===entry.target);
      const set=data.olympiads.find(row=>row.id===entry.target);
      const title=unit?label(unit.title):set?label(levels[set.level-1]):'';
      action(card,[date(entry.at),title,entry.points+'/'+entry.total].join(' · '),()=>{
        if (exam) return;
        result=entry;renderSession();session.scrollIntoView({block:'start'});
      });
    }
  }
  window.addEventListener('ag:language',()=>{drawCatalog();drawHistory();});
  Promise.all([api('/api/school22/catalog'),window.AGARTUU16.account.catch(()=>null)]).then(async payload=>{
    [data,account]=payload;
    const initial=data.units.find(u=>u.id===new URLSearchParams(location.search).get('unit'));
    if(track==='school'&&initial){grade=initial.grade;quarter=initial.quarter;schoolSubject=initial.subject}
    if (account?.profileId) {
      const state=await api(endpoint);saved=state.history;exam=state.active[track];
    }
    drawCatalog();renderSession();drawHistory();
  }).catch(error);
})();
