/* «Темалар» барагы: тема тизмеси → түшүндүрмө → иштелген мисалдар → машыгуу суроолору */
const BANK=ORT_buildBank(window);
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const META=Object.fromEntries(window.ORT_SECTIONS_META.map(s=>[s.id,s]));
const KEY=window.ORT_PROFILE12.key('ort_topics_progress_v1');
const prog=()=>{try{return JSON.parse(localStorage.getItem(KEY)||'{}')}catch(e){return{}}};
const saveProg=(id,best)=>{try{const p=prog();p[id]=Math.max(p[id]||0,best);localStorage.setItem(KEY,JSON.stringify(p))}catch(e){}};

const topicRoot=$('#app');
const translate=(ky,ru)=>window.AGARTUU16?.t(ky,ru)||ky;
const sectionNames={
  A:['Колонкалар','Сравнения'], B:['Математика','Математика'],
  C:['Аналогия жана сүйлөм толуктоо','Аналогии и дополнение предложений'],
  D:['Окуп түшүнүү','Чтение и понимание'], E:['Практикалык грамматика','Практическая грамматика']
};
const topicList=window.ORT_TOPICS;
const displayOrder=new Map(topicList.map((theme,index)=>[theme.id,index]));
const archive=window.AGARTUU_LEGACY_ARCHIVE;
const sectionIcons={A:'board',B:'chart',C:'logic',D:'book',E:'exam'};
const sectionDetails={
  A:['Кайсы чоңдук чоң экенин шарт боюнча аныкта.','Сравнивайте величины с учётом условия.'],
  B:['Сан, теңдеме, функция жана геометрия.','Числа, уравнения, функции и геометрия.'],
  C:['Сөздөрдүн байланышын жана сүйлөмдүн маанисин тап.','Находите связь между словами и восстанавливайте смысл.'],
  D:['Тексттин негизги оюн жана далилдерин аныкта.','Выделяйте основную мысль и аргументы текста.'],
  E:['Туура жазылышты жана тилдин эрежелерин машыктыр.','Практикуйте грамотность и нормы языка.']
};
const mathCategories=[
  ['Арифметика','Арифметика','signed int14 even14 divis prime gcd14 lcm14 rem14 round units time14 factorial fact14'],
  ['Бөлчөктөр','Дроби','frac decimal mixed14 fracadd14 fracmul14'],
  ['Пайыз жана пропорция','Проценты и пропорции','percent ratio discount14 percentup14 scale14 mix14'],
  ['Алгебра','Алгебра','powers pow14 root14 formulas poly algebrafrac abs14 log set'],
  ['Теңдемелер','Уравнения','linear systems quad abseq14 radialeq14 fractioneq14 exponential trigeq'],
  ['Барабарсыздыктар','Неравенства','numineq14 linineq14 quadineq14 ineqsys14 absineq14 rationalineq14'],
  ['Функциялар','Функции','func funvalue14 slope14 domain trig coord'],
  ['Прогрессиялар','Прогрессии','prog arithprog14 geomprog14'],
  ['Планиметрия','Планиметрия','plane lines angles14 vertical14 parallel14 parallel_same14 triangle triang14 isosceles14 pythag similar14 tri_area14 quadshape square14 rect14 parallelogram14 rhomb14 trap14 circle circlelen14 circlearea14 inscribed14 symmetry origin_sym14 axis_sym14 translation14 vector14'],
  ['Стереометрия','Стереометрия','solid coord3 solidarea volumes cube14 cuboid14 prism14 pyramid14 cylinder14 cone14 sphere14 spherearea14 cubearea14 cylarea14'],
  ['Статистика жана ыктымалдуулук','Статистика и вероятность','stats mean14 median14 mode14 comb14 prob prob14'],
  ['Колдонмо маселелер','Прикладные задачи','word speed work age14 logic']
].map(([ky,ru,ids])=>({ky,ru,ids:ids.split(' ')}));
const mathPlacement=new Map(mathCategories.flatMap((category,index)=>category.ids.map((id,position)=>[id,[index,position]])));
function topicPlacement(id) { return mathPlacement.get(id) || [mathCategories.length-1, displayOrder.get(id)]; }
function sectionCards(code, groups) {
  if (code !== 'B') return cards(groups);
  return mathCategories.map(({ky,ru},index)=>{
    const subset=groups.filter(([theme])=>topicPlacement(theme.id)[0]===index)
      .sort(([a],[b])=>topicPlacement(a.id)[1]-topicPlacement(b.id)[1]);
    return subset.length ? `<section class="ag-topic-group"><h3>${translate(ky,ru)}</h3>${cards(subset)}</section>` : '';
  }).join('');
}
function heading(code){return translate(...sectionNames[code]);}
function matchesTopic(theme,query){
  return (theme.title+' '+theme.summary).toLocaleLowerCase().includes(query);
}
function groupedTopics(code,query){
  const found=new Map();
  for(const theme of topicList.filter(item=>item.sec===code && matchesTopic(item,query))){
    const key=theme.title.toLocaleLowerCase().trim();
    if(found.has(key)) found.get(key).push(theme);
    else found.set(key,[theme]);
  }
  return [...found.values()].sort((a,b)=>displayOrder.get(a[0].id)-displayOrder.get(b[0].id));
}
function cards(groups){
  const progress=prog();
  return `<div class="ag-topics-grid">${groups.map(([t,...related])=>{
    const shown=[t,...related];
    return `<article class="ag-topic-card">
      <a href="#${esc(t.id)}"><strong>${esc(t.title)}</strong><span>${esc(t.summary)}</span></a>
      <small>${shown.reduce((count,row)=>count+BANK.forTopic(row.id).filter(item=>!archive('ky',item.id)).length,0)}
      ${translate('суроо','заданий')} ${progress[t.id]?' · '+progress[t.id]+'%':''}</small>
      ${related.map((item,i)=>`<a class="ag-topic-related" href="#${esc(item.id)}">${translate('Кошумча сабак','Дополнительный урок')} ${i+1}</a>`).join('')}
    </article>`;
  }).join('')}</div>`;
}
function home(section=''){
  topicRoot.innerHTML=`<header class="ag-study-header"><h1>${translate('ОРТ темалары','Темы ОРТ')}</h1>
     <p>${topicList.length} ${translate('тема','тем')} · <a href="study-guide.html">${translate('ОРТ колдонмосу','Руководство по ОРТ')}</a></p></header>
     <label for="q">${translate('Тема издөө','Найти тему')}</label>
     <input class="search" id="q" type="search" placeholder="${translate('Пайыз, жөндөмө, прогрессия','Поиск по темам')}">
     <div id="list"></div>`;
  function list(){
    const query=$('#q').value.toLocaleLowerCase().trim();
    if(query){
      const groups=Object.keys(sectionNames).map(code=>[code,groupedTopics(code,query)]).filter(([,topics])=>topics.length);
      $('#list').innerHTML=groups.length?groups.map(([code,topics])=>`<section><h2>${heading(code)}</h2>${sectionCards(code,topics)}</section>`).join(''):
        '<p>'+translate('Тема табылган жок.','Темы не найдены.')+'</p>';
    } else if(section){
      $('#list').innerHTML=`<p><a href="#">${translate('Бардык бөлүмдөр','Все разделы')}</a></p><section><h2>${heading(section)}</h2>${sectionCards(section,groupedTopics(section,''))}</section>`;
    } else {
      const progress=prog();
      $('#list').innerHTML=`<nav aria-label="${translate('ОРТ бөлүмдөрү','Разделы ОРТ')}" class="ag-topics-grid ag-learning-catalog">${Object.keys(sectionNames).map(code=>{
        const rows=topicList.filter(theme=>theme.sec===code);
        const done=rows.filter(theme=>Object.hasOwn(progress,theme.id)).length;
        return `<a class="ag-topic-card ag-learning-card" href="#section-${code}">
          <span class="ag-topic-icon">${window.AG_UI.icon(sectionIcons[code])}</span><strong>${heading(code)}</strong>
          <span>${translate(...sectionDetails[code])}</span>
          <small>${rows.length} ${translate('тема','тем')} · ${done} ${translate('аяктады','пройдено')}</small>
          <progress max="${rows.length}" value="${done}" aria-label="${translate('Окуу прогресси','Прогресс обучения')}"></progress></a>`;
      }).join('')}</nav>`;
    }
  }
  $('#q').addEventListener('input',list);
  list();
}

let session=null;
function topic(id){
  const t=window.ORT_TOPICS.find(x=>x.id===id);if(!t)return home();
  const idx=window.ORT_TOPICS.indexOf(t),prev=window.ORT_TOPICS[idx-1],next=window.ORT_TOPICS[idx+1],s=META[t.sec];
  $('#app').innerHTML=`<div class="crumbs"><a href="#">${translate('Бөлүмдөр','Разделы')}</a> › <a href="#section-${t.sec}">${heading(t.sec)}</a></div>
  <header class="ag-study-header"><h1>${esc(t.title)}</h1><p class="lead">${esc(t.summary)}</p>
  <div class="ag16-actions"><a class="btn alt" href="#${esc(t.id)}/practice">${translate('Көнүгүүлөр','Упражнения')}</a>
  <a class="btn alt" href="study-guide.html#${encodeURIComponent(t.sec)}">${translate('Окуу колдонмосу','Учебник')}</a></div></header>
  <div class="card"><h2>Теория</h2>${t.explain.map(x=>`<p>${x}</p>`).join('')}
   ${t.formulas?.length?`<h3>Формулалар жана эрежелер</h3>${t.formulas.map(f=>`<span class="formula">${esc(f)}</span>`).join('')}`:''}
   ${['abs14','linineq14','func'].includes(t.id)?'<p data-teacher14 hidden><a class="btn alt" href="formula.html#graph">Интерактивдүү графикти ачуу</a></p>':''}
   ${t.tip?`<div class="tip">💡 <b>Кеңеш:</b> ${esc(t.tip)}</div>`:''}</div>
  <div class="card"><h2>Кадамдык мисалдар</h2>${t.examples.map((e,i)=>`<div class="example"><div class="q">Мисал ${i+1}. ${esc(e.q)}</div><ol>${e.steps.map(x=>`<li>${esc(x)}</li>`).join('')}</ol><span class="ans">Жооп: ${esc(e.a)}</span></div>`).join('')}</div>
  <div id="ortDeepTopic" class="card" hidden></div>
  <div class="card" id="topicExercises"><h2>Машыгуу жана темалык тест</h2><div class="ag16-actions">
  <label>${translate('Татаалдык','Сложность')} <select id="topicLevel">
  <option value="">${translate('Бардык деңгээл','Все уровни')}</option>
  <option value="easy">${translate('Жеңил','Лёгкий')}</option><option value="medium">${translate('Орто','Средний')}</option>
  <option value="hard">${translate('Татаал','Сложный')}</option></select></label><button type="button" id="topicPractice" class="btn">Машыгуу</button><button type="button" id="topicTest" class="btn alt">Темалык тест</button></div><div id="practice"></div></div>
  <div class="nav"><span>${prev?`<a class="btn alt" href="#${prev.id}">← ${esc(prev.title)}</a>`:''}</span><a data-teacher14 hidden class="btn green" href="multiplayer.html?topic=${t.id}">🏆 Бул тема боюнча QR таймаш</a><span>${next?`<a class="btn alt" href="#${next.id}">${esc(next.title)} →</a>`:''}</span></div>`;
  const chapter = window.AGARTUU_ORT_CHAPTERS[t.id];
  if (chapter) {
    const deep = $('#ortDeepTopic');
    const heading = document.createElement('h2');
    heading.textContent = chapter.title;
    const guide = document.createElement('a');
    guide.href = 'study-guide.html#deep-' + t.id;
    guide.textContent = 'Колдонмодон окуу';
    deep.append(heading, window.AGARTUU_LESSON_BOOK.render(chapter), guide);
    deep.hidden = false;
  }
  $('#topicPractice').onclick=()=>startPractice(t);
  $('#topicTest').onclick=()=>startPractice(t,true);
  $('#topicLevel').onchange=()=>startPractice(t,Boolean(session?.test));
  startPractice(t);window.scrollTo(0,0);
  const topicHeading=$('#app h1');
  if(document.readyState==='loading')window.addEventListener('DOMContentLoaded',()=>addTopicBookmark(t,topicHeading),{once:true});
  else addTopicBookmark(t,topicHeading);

}
function startPractice(t,test=false){
  const level=$('#topicLevel').value;
  const levels={ easy:['Жеңил','easy'], medium:['Орто','Орточо','medium'], hard:['Кыйын','Өтө кыйын','Татаал','hard'] };
  const pool=BANK.forTopic(t.id).filter(q=>!archive('ky',q.id)&&(!level||levels[level].includes(q.level||q.difficulty)));
  if(!pool.length){$('#practice').innerHTML='<div class="empty">Бул тема үчүн суроо азырынча жок.</div>';return}
  const n=Math.min(10,pool.length);
  session={t,items:BANK.shuffle(pool).slice(0,n),done:0,ok:0,saved:false,test,answers:new Map()};
  $('#practice').innerHTML=`<div class="score"><span class="pill" id="sc">0 / ${n}</span><button class="btn alt" id="again">↻ Жаңы суроолор</button><span class="lead" style="margin:0">Вариантты бас — жооп жана иштелиши дароо чыгат</span></div>`+session.items.map((q,i)=>`<div class="q" data-i="${i}"><div class="qt">${i+1}. ${esc(q.question)}</div>${q.passage?`<div class="pass"><b>${esc(q.passageTitle||'Текст')}</b>\n${esc(q.passage)}</div>`:''}${q.diagram?`<div class="dg">${q.diagram}</div>`:''}${q.options.map((o,k)=>`<button class="op" data-k="${k}">${q.columns?'АБВГ'[k]:'АБВГД'[k]+'. '+esc(o)}</button>`).join('')}<div class="ex hide" hidden></div></div>`).join('');
  $('#again').onclick=()=>startPractice(t,test);
  if(test){
    const submit=document.createElement('button');
    submit.type='button';submit.className='btn';submit.textContent=translate('Тестти текшерүү','Проверить тест');
    $('#practice').append(submit);
    submit.onclick=()=>{
      document.querySelectorAll('#practice .q').forEach(box=>{
        const i=Number(box.dataset.i),q=session.items[i];
        box.querySelectorAll('.op').forEach((option,j)=>{
          option.disabled=true;
          option.classList.toggle('ok',j===q.answer);
          option.classList.toggle('no',session.answers.get(i)===j&&j!==q.answer);
        });
        const explanation=box.querySelector('.ex');explanation.hidden=false;explanation.classList.remove('hide');
        explanation.textContent=q.explanation||'';
      });
      const score=session.items.filter((q,index)=>session.answers.get(index)===q.answer).length;
      saveProg(t.id,Math.round(100*score/n));
      $('#sc').textContent=score+' / '+n;
      submit.disabled=true;
    };
  }
  document.querySelectorAll('#practice .q').forEach(box=>{
    const q=session.items[+box.dataset.i];
    box.querySelectorAll('.op').forEach(b=>b.onclick=()=>{
      const k=+b.dataset.k;
      if(test){
        session.answers.set(Number(box.dataset.i),k);
        box.querySelectorAll('.op').forEach((option,j)=>option.setAttribute('aria-pressed',String(j===k)));
        return;
      }
      box.querySelectorAll('.op').forEach((x,j)=>{x.disabled=true;if(j===q.answer)x.classList.add('ok')});
      if(k!==q.answer)b.classList.add('no');else session.ok++;
      const ex=box.querySelector('.ex');ex.hidden=false;ex.classList.remove('hide');ex.innerHTML=(k===q.answer?'✅ <b>Туура!</b> ':'❌ <b>Туура эмес.</b> ')+'<b>Иштелиши:</b> '+esc(q.explanation||'');
      session.done++;$('#sc').textContent=`${session.ok} туура · ${session.done} / ${n}`;
      if(session.done===n){const pct=Math.round(session.ok/n*100);saveProg(t.id,pct);$('#sc').textContent=`Жыйынтык: ${session.ok}/${n} (${pct}%)`}
    });
  });
}
function route(){const raw=location.hash.replace('#','');const id=({ineq:'linineq14',cmpabs:'cmpabs14'})[raw]||raw;id.startsWith('section-') && Object.hasOwn(sectionNames,id.slice(8)) ? home(id.slice(8)) : id ? topic(id.split('/')[0]) : home();if(id.endsWith('/practice'))$('#topicExercises')?.scrollIntoView()}
window.addEventListener('hashchange',route);route();

async function addTopicBookmark(topic,heading){
 if(heading.dataset.saveTopic)return;
 heading.dataset.saveTopic='true';
 try{
  const account=await window.AGARTUU16.account;
  if(!account.email||!heading.isConnected)return;
  const response=await fetch('/api/account/saved-topics',{cache:'no-store'});
  if(!response.ok)return;
  const data=await response.json();
  let saved=data.topics.some(item=>item.id===topic.id);
  const button=document.createElement('button');
  button.className='btn alt';
  const label=()=>{button.textContent=saved?'Сакталган тизмеден алуу':'Теманы сактоо';button.setAttribute('aria-pressed',String(saved));};
  label();
  heading.after(button);
  button.onclick=async()=>{
   button.disabled=true;
   try{
    const response=await fetch('/api/account/saved-topics',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:topic.id,saved:!saved})});
    if(!response.ok)throw Error();
    saved=(await response.json()).saved;label();
   }catch{button.textContent='Сактоо ишке ашкан жок. Кайра сына.';}
   finally{button.disabled=false;}
  };
 }catch{}
}
