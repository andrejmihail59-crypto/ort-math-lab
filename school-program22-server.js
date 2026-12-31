'use strict';

const {randomUUID} = require('node:crypto');
const units = require('./school-program22-bank.cjs');
const {olympiad:old} = require('./school-bank22.js');
const tariff = require('./subscription-runtime-server');

const grades = Array.from({length:11},(_,i)=>i+1);
const languages = ['ky','ru'];
const text = (value,i)=>Array.isArray(value)?value[i]:value;

const olympiads = [
  {id:'primary-math',grades:[1,2,3,4],subject:'math',level:1,rows:old.slice(0,2)},
  {id:'middle-logic',grades:[5,6,7,8],subject:'logic',level:2,rows:old.slice(2,4)},
  {id:'senior-math',grades:[8,9,10,11],subject:'math',level:3,rows:old.slice(4)},
  {id:'senior-logic',grades:[9,10,11],subject:'logic',level:4,rows:[
    {id:'ol-square-sum',prompt:['1ден башталган алгачкы n так сандын суммасы 441. Мүчөлөр канча?',
      'Сумма первых n нечётных чисел, начиная с 1, равна 441. Сколько слагаемых?'],options:['19','20','21','22'],answer:2,
    solution:['1 + 3 + … + (2n−1) = n²: квадратка ар кадамда L түрүндөгү жаңы чет кошулат. n² = 441, демек n = 21.',
      'Сумма равна n²: квадраты растут на L-образные слои из 1, 3, …, 2n−1 клеток. Из n² = 441 получаем n = 21.']},
    {id:'ol-circular-seats',prompt:['Беш окуучу тегерек үстөлгө отурат. Бурулганда дал келген жайгашуулар бир деп саналат. Белгилүү эки окуучу жанаша отурбайт. Канча жайгашуу бар?',
      'Пять учеников садятся за круглый стол. Расстановки, совпадающие при повороте, одинаковы. Двое указанных учеников не должны сидеть рядом. Сколько расстановок?'],options:['6','8','12','24'],answer:2,
    solution:['Бардык отуруш 4! = 24. Экөө жанаша отурса, бир блок болуп саналат: 3! · 2 = 12. Калды 12.',
      'Всего 4! = 24 расстановки. Для сидящих рядом считаем двух учеников одним блоком: 3! · 2 = 12. Остаётся 12.']}
  ]}
];

const practice = (id,ky,ru,options,answer,explainKy,explainRu) =>
  ({id,prompt:[ky,ru],options,answer,solution:[explainKy,explainRu]});
olympiads[0].rows.push(
  practice('ol-small-box','Эки кутуда чогуу 13 топ бар. Биринчи кутудан экинчисине 2 топ салгандан кийин биринчи кутуда 5 топ калды. Экинчи кутуда башында канча топ болгон?',
    'В двух коробках вместе 13 шаров. После перекладывания 2 шаров из первой во вторую в первой осталось 5. Сколько было во второй сначала?',
    ['4','5','6','8'],2,'Башында биринчи кутуда 5 + 2 = 7 болгон. Экинчисинде 13 − 7 = 6.','Сначала в первой было 5 + 2 = 7. Во второй было 13 − 7 = 6.'),
  practice('ol-square-frame','Чоң квадрат төрт тең кичине квадраттан турат. Кичине квадраттын жагы 3 см. Чоң квадраттын периметри канча?',
    'Большой квадрат сложен из четырёх одинаковых маленьких. Сторона маленького 3 см. Найди периметр большого.',
    ['12 см','18 см','24 см','36 см'],2,'Чоң квадраттын бир жагында эки кичине жак бар: 6 см. Периметр 4 · 6 = 24.',
    'Вдоль каждой стороны большого квадрата укладываются две маленькие, то есть 6 см. Периметр 4 · 6 = 24.'));
olympiads[1].rows.push(
  practice('ol-door-cycle','Биринчи күнү дүйшөмбү. 100-күн аптанын кайсы күнү болот?',
    'Первый день — понедельник. На какой день недели приходится сотый день?',
    [['Дүйшөмбү','Понедельник'],['Шейшемби','Вторник'],['Шаршемби','Среда'],['Жекшемби','Воскресенье']],1,
    'Дүйшөмбүдөн 99 жолу жылыйбыз. 99ду 7ге бөлгөндө калдык 1.','Сдвиг от первого дня равен 99. Остаток при делении на 7 равен 1, значит это вторник.'),
  practice('ol-two-weighings','Тогуз тыйындын бири жеңил, калгандары тең. Таразада гиря жок. Жеңил тыйынды сөзсүз табуу үчүн эң аз канча таразалоо керек?',
    'Из девяти монет одна легче остальных. Есть чашечные весы без гирь. За сколько взвешиваний можно гарантированно найти лёгкую монету?',
    ['1','2','3','4'],1,'Үчтөн үч топ түзөбүз. Биринчи таразалоо жеңил топту белгилейт. Ал топтон эки тыйынды таразалап, жеңилин табабыз. Бир таразалоонун үч жыйынтыгы тогуз тыйынды айырмалай албайт.',
    'Разбиваем на тройки и сравниваем две. Лёгкая монета в более лёгкой тройке, а при равенстве — в третьей. Сравнение двух монет этой тройки завершает поиск. Одно сравнение имеет только три исхода.'));
olympiads[2].rows.push(
  practice('ol-same-remainder','1ден 26га чейинки бүтүн сандардан 7ге бөлгөндө калдыгы бирдей эки сан сөзсүз чыксын. Эң аз канча сан тандаш керек?',
    'Сколько чисел нужно выбрать от 1 до 26, чтобы обязательно нашлись два с одинаковым остатком при делении на 7?',
    ['6','7','8','14'],2,'Калдыктын жети түрү бар. Жетөөнү ар түрдүү тандаса болот, сегизинчиде бир калдык кайталанат.',
    'Возможны семь остатков. Семь чисел можно взять с разными остатками, восьмое гарантирует совпадение.'),
  practice('ol-factor-pairs','x жана y — оң бүтүн сандар, x < y жана xy = 36. Канча жуп бар?',
    'x и y — положительные целые числа, x < y и xy = 36. Сколько таких пар?',
    ['3','4','5','8'],1,'Кичине көбөйтүүчү 6дан төмөн. Мүмкүн x: 1, 2, 3, 4. x = 6 шартка туура келбейт.',
    'Меньший множитель строго меньше √36 = 6. Подходят делители 1, 2, 3 и 4. Пара (6; 6) не подходит.'));
olympiads[3].rows.push(
  practice('ol-nonconsecutive','1ден 10го чейинки сандардан катарлаш эмес үч санды канча жол менен тандайбыз?',
    'Сколькими способами можно выбрать три числа из ряда 1–10, чтобы никакие два не были соседними?',
    ['28','48','56','120'],2,'a < b < c үчүн b−a ≥ 2, c−b ≥ 2. (a,b−1,c−2) — 1ден 8ге чейинки каалаган үч ар башка сан. C(8,3)=56.',
    'Из тройки a < b < c удаляем обязательные зазоры: (a,b−1,c−2). Это биекция с любыми тремя разными числами от 1 до 8. C(8,3)=56.'),
  practice('ol-power-last-digit','7нин 2026-даражасынын акыркы цифрасы кайсы?',
    'Какова последняя цифра 7 в степени 2026?', ['1','3','7','9'],3,
    'Акыркы цифралар 7, 9, 3, 1 болуп төрт кадамда кайталанат. 2026ны 4кө бөлгөндө калдык 2.',
    'Последние цифры образуют цикл 7, 9, 3, 1. Остаток 2026 при делении на 4 равен 2, берём второй элемент.'));

function metadata() {
  return {review:'provisional',grades,units:units.map(({id,grade,quarter,subject,title})=>({id,grade,quarter,subject,title})),
    olympiads:olympiads.map(({id,grades,subject,level,rows})=>({id,grades,subject,level,count:rows.length,minutes:level*3+5}))};
}
function model(track,target,mode) {
  if (track==='olympiad') {
    const set=olympiads.find(row=>row.id===target);
    return set && {rows:set.rows,minutes:set.level*3+5};
  }
  if (track!=='school') return null;
  const row=units.find(item=>item.id===target);
  if (!row) return null;
  if (mode==='practice') return {rows:row.questions.slice(0,1),minutes:0};
  if (mode==='topic') return {rows:row.questions.slice(1),minutes:5};
  const set=units.filter(item=>item.grade===row.grade && item.subject===row.subject);
  if (mode==='quarter') return {rows:set.filter(item=>item.quarter===row.quarter).flatMap(item=>item.questions),minutes:10};
  if (mode==='final') return {rows:set.flatMap(item=>item.questions.slice(1)),minutes:18};
  return null;
}
function project(exam,now=Date.now()) {
  if (!exam) return null;
  const i=languages.indexOf(exam.language);
  return {id:exam.id,track:exam.track,target:exam.target,mode:exam.mode,endsAt:exam.endsAt,
    remaining:exam.endsAt && Math.max(0,exam.endsAt-now),answers:exam.answers,
    items:exam.rows.map(row=>({id:row.id,prompt:row.prompt[i],options:row.options.map(option=>text(option,i))}))};
}
function finish(exam,now) {
  const language=languages.indexOf(exam.language);
  return {...project(exam,now),points:exam.rows.filter((row,i)=>row.answer===exam.answers[i]).length,
    total:exam.rows.length,at:new Date(now).toISOString(),review:exam.rows.map((row,i)=>({
      id:row.id,chosen:exam.answers[i],correct:row.answer,explanation:(row.explanation || row.solution)[language]
    }))};
}
function install(app,{auth,route,write,role}) {
  const endpoint='/api/account/school22';
  const fail=(res,status,code)=>res.status(status).json({code,error:'Мектеп тапшырмасынын маалыматын текшериңиз.'});
  const stateOf=user=>user?.schoolProgress22 || {active:{},history:[]};
  app.get('/api/school22/catalog',(_req,res)=>res.json(metadata()));
  app.get('/api/school22/lesson/:id',(req,res)=>{
    const row=units.find(item=>item.id===req.params.id);
    if (!row) return fail(res,404,'LESSON_MISSING');
    const {questions:_,...lesson}=row;
    res.json(lesson);
  });
  app.get(endpoint,auth,(req,res)=>{
    const state=stateOf(req.account.user);
    res.json({history:state.history.slice(-80),active:Object.fromEntries(['school','olympiad'].map(track=>[track,project(state.active[track])]))});
  });
  app.get(endpoint+'/material/:id',auth,(req,res)=>{
    if (!['teacher','admin'].includes(role(req.account.email,req.account.user))) return fail(res,403,'TEACHER_REQUIRED');
    const row=units.find(item=>item.id===req.params.id);
    if (!row) return fail(res,404,'LESSON_MISSING');
    const i=req.query.language==='ru'?1:0;
    res.json({name:row.title[i],seconds:60,questions:row.questions.map(item=>({
      question:item.prompt[i],options:item.options.map(option=>text(option,i)),answer:item.answer,explanation:item.explanation[i]
    }))});
  });
  app.post(endpoint,auth,route(async(req,res)=>{
    const {profileId,email}=req.account;
    const {action,track,target,mode,language,id,index,choice}=req.body || {};
    if (req.body?.profileId!==profileId) return fail(res,409,'PROFILE_CHANGED');
    if (!['school','olympiad'].includes(track)) return fail(res,400,'TRACK_INVALID');
    const material=action==='start' ? model(track,target,mode) : null;
    if (action==='start' && (!material || !languages.includes(language))) return fail(res,400,'LESSON_MISSING');
    const config=action==='start' ? await app.locals.ortTariffs.snapshot() : null;
    await write(res,email,async({users,put},reply)=>{
      const user=users[email],state=stateOf(user),existing=state.active[track],now=Date.now();
      if (action==='start') {
        if (existing) return reply.json({exam:project(existing,now)});
        if (state.history.length>=5000) return fail(reply,409,'HISTORY_LIMIT');
        const plan=app.locals.ortTariffs.plan(config,email,user);
        let saved=user;
        if (plan?.role==='student') {
          if (track==='olympiad' && !plan.features.includes('olympiadPractice')) return tariff.denied(reply,'olympiadPractice');
          const key=track==='school' && mode==='practice'?'practiceQuestionsPerDay':'topicTestsPerDay';
          saved=tariff.spend(user,key,plan.limits[key],key==='practiceQuestionsPerDay'?material.rows.length:1,now);
          if (!saved) return tariff.denied(reply,key);
        }
        const exam={id:randomUUID(),track,target,mode,language,rows:material.rows,answers:material.rows.map(()=>null),
          endsAt:material.minutes ? now+material.minutes*60_000 : null};
        await put(email,{...saved,schoolProgress22:{...state,active:{...state.active,[track]:exam}}});
        return reply.json({exam:project(exam,now)});
      }
      if (!existing || existing.id!==id) {
        const result=action==='finish' && state.history.find(row=>row.id===id && row.track===track);
        return result ? reply.json({result}) : fail(reply,404,'ATTEMPT_MISSING');
      }
      if (action==='answer') {
        if (existing.endsAt && now>=existing.endsAt) return fail(reply,409,'TIME_OVER');
        const options=existing.rows[index]?.options;
        if (!options || !Number.isInteger(index) || !Number.isInteger(choice) || choice<0 || choice>=options.length)
          return fail(reply,400,'ANSWER_INVALID');
        const answers=existing.answers.slice(); answers[index]=choice;
        const exam={...existing,answers};
        await put(email,{...user,schoolProgress22:{...state,active:{...state.active,[track]:exam}}});
        return reply.json({exam:project(exam,now)});
      }
      if (action!=='finish') return fail(reply,400,'ACTION_INVALID');
      const result=finish(existing,now);
      await put(email,{...user,schoolProgress22:{active:{...state.active,[track]:null},history:[...state.history,result]}});
      reply.json({result});
    });
  }));
}

module.exports={install,metadata,model,project,finish};
