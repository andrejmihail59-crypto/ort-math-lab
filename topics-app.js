/* «Темалар» барагы: тема тизмеси → түшүндүрмө → иштелген мисалдар → машыгуу суроолору */
const BANK=ORT_buildBank(window);
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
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
const sectionIcons={A:'board',B:'chart',C:'logic',D:'book',E:'exam'};
const sectionDetails={
  A:['Кайсы чоңдук чоң экенин шарт боюнча аныкта.','Сравнивайте величины с учётом условия.'],
  B:['Сан, теңдеме, функция жана геометрия.','Числа, уравнения, функции и геометрия.'],
  C:['Сөздөрдүн байланышын жана сүйлөмдүн маанисин тап.','Находите связь между словами и восстанавливайте смысл.'],
  D:['Тексттин негизги оюн жана далилдерин аныкта.','Выделяйте основную мысль и аргументы текста.'],
  E:['Туура жазылышты жана тилдин эрежелерин машыктыр.','Практикуйте грамотность и нормы языка.']
};
const { categories, location: categoryOf } = window.AGARTUU_TOPIC_CATALOG;
const russianTitle = topic => window.AGARTUU_TOPIC_TITLES_RU[topic.id] || topic.title;
const titleFor = topic => translate(topic.title, russianTitle(topic));
const questionPools = new Map();
const poolFor = id => {
  if (!questionPools.has(id)) questionPools.set(id, window.AGARTUU_PRACTICE.apply(BANK.forTopic(id),'ky',id));
  return questionPools.get(id);
};
const levelOf = question => ({ 'Жеңил': 'easy', 'Орто': 'medium', 'Орточо': 'medium', 'Кыйын': 'hard',
  'Өтө кыйын': 'hard', 'Татаал': 'hard' })[question.level || question.difficulty] || question.difficulty;
const tierLabels = { easy: ['Жеңил', 'Лёгкий'], medium: ['Орто', 'Средний'], hard: ['Татаал', 'Сложный'] };
const heading = code => translate(...sectionNames[code]);
const categoryLabel = category => translate(...category.label);
const topicById = new Map(topicList.map(topic => [topic.id, topic]));
function matchingTopics(rows, query) {
  return rows.filter(theme => (theme.title+' '+russianTitle(theme)+' '+theme.summary).toLocaleLowerCase().includes(query));
}
function groupedTopics(rows) {
  const groups = new Map();
  for (const theme of rows) {
    const key = theme.title.normalize('NFC').toLocaleLowerCase().trim();
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(theme);
  }
  return [...groups.values()];
}
function localeCount(value, ky, ru) {
  return value + ' ' + translate(ky, ru);
}
function topicRows(topics) {
  const progress = prog();
  return `<ul class="ag-topic-rows">${groupedTopics(topics).map(([topic,...related]) => {
    const rows=[topic,...related];
    const best=Math.max(...rows.map(row=>progress[row.id] ?? -1));
    const count=localeCount(rows.reduce((sum,row)=>sum+poolFor(row.id).length,0),'суроо','заданий');
    return `<li class="ag-topic-row"><a href="#${esc(topic.id)}" class="ag-topic-row-link">
      <strong>${esc(titleFor(topic))}</strong>
      <span class="ag-topic-row-count">${count}${best>=0 ? ' · '+best+'%' : ''}</span><span class="ag-topic-arrow" aria-hidden="true">›</span></a>
      ${related.length ? `<details><summary>${translate('Байланышкан сабактар','Связанные уроки')} · ${related.length}</summary>
      ${related.map(item=>`<a href="#${esc(item.id)}">${esc(titleFor(item))} · ${localeCount(poolFor(item.id).length,'суроо','заданий')}</a>`).join('')}</details>` : ''}</li>`;
  }).join('')}</ul>`;
}
function breadcrumbs(section, category) {
  return `<nav class="ag-topic-trail" aria-label="${translate('Багыт','Навигационная цепочка')}"><a href="#">${translate('ОРТ темалары','Темы ОРТ')}</a>
    ${section ? `<span aria-hidden="true">/</span><a href="#section-${section}">${heading(section)}</a>` : ''}
    ${category ? `<span aria-hidden="true">/</span><a href="#section-${section}/${category.id}">${categoryLabel(category)}</a>` : ''}</nav>`;
}
function areaHeader(code, title, summary, count, done) {
  return `<header class="ag-topic-hero" data-section="${code||'main'}">
    <div><h1 tabindex="-1">${esc(title)}</h1><p>${esc(summary)}</p><div class="ag-topic-hero-meta">
    <span>${localeCount(count,'тема','тем')}</span><span>${localeCount(done,'аяктады','пройдено')}</span></div></div>
    <span class="ag-topic-hero-mark" aria-hidden="true">${window.AG_UI.icon(sectionIcons[code]||'book')}</span>
  </header>`;
}
function home(section='', category=null) {
  const progress=prog();
  const rows=category ? category.ids.map(id=>topicById.get(id)).filter(Boolean)
    : section ? topicList.filter(topic=>topic.sec===section) : topicList;
  const title=category ? categoryLabel(category) : section ? heading(section) : translate('ОРТ темалары','Темы ОРТ');
  const countDone=themes=>themes.filter(theme=>Object.hasOwn(progress,theme.id)).length;
  topicRoot.innerHTML=`${section ? breadcrumbs(category ? section : '',null) : ''}
    ${areaHeader(section,title,section ? translate(...sectionDetails[section]) : translate(
      'Бөлүм тандаңыз. Темалар негиздерден татаал тапшырмаларга өтөт.','Выберите раздел. Темы идут от основ к сложным заданиям.'
    ),rows.length,countDone(rows))}
    <div class="ag-topic-controls">
      <label for="q">${translate('Тема издөө','Найти тему')}</label>
      <input class="search" id="q" type="search" placeholder="${translate('Мисалы: пайыз, теңдеме','Например, проценты, уравнение')}">
      <a class="ag16-btn ag16-plain" href="study-guide.html${section ? '#'+section : ''}">${translate('ОРТ колдонмосу','Руководство по ОРТ')}</a>
    </div><div id="list"></div>`;
  function list() {
    const query=$('#q').value.toLocaleLowerCase().trim();
    if (query) {
      const groups=Object.keys(sectionNames).map(code=>[code,matchingTopics(rows.filter(item=>item.sec===code),query)])
        .filter(([,items])=>items.length);
      $('#list').innerHTML=groups.length ? groups.map(([code,items])=>`<section class="ag-topic-group">
        <h2>${heading(code)}</h2>${topicRows(items)}</section>`).join('') :
        '<p role="status">'+translate('Тема табылган жок.','Темы не найдены.')+'</p>';
    } else if (category) {
      $('#list').innerHTML=topicRows(rows);
    } else if (section) {
      $('#list').innerHTML=`<nav aria-label="${translate('Категориялар','Категории')}" class="ag-topic-directory">${categories[section].map(group=>{
        const themes=group.ids.map(id=>topicById.get(id)).filter(Boolean);
        return `<a href="#section-${section}/${group.id}" class="ag-topic-directory-row"><strong>${categoryLabel(group)}</strong>
          <span>${localeCount(themes.length,'тема','тем')} · ${countDone(themes)}/${themes.length}</span><span class="ag-topic-arrow" aria-hidden="true">›</span></a>`;
      }).join('')}</nav>`;
    } else {
      $('#list').innerHTML=`<nav aria-label="${translate('ОРТ бөлүмдөрү','Разделы ОРТ')}" class="ag-topic-sections">${Object.keys(sectionNames).map(code=>{
        const themes=topicList.filter(theme=>theme.sec===code);
        const completed=countDone(themes);
        return `<a class="ag-topic-section" data-section="${code}" href="#section-${code}">
          <span class="ag-topic-section-icon" aria-hidden="true">${window.AG_UI.icon(sectionIcons[code])}</span>
          <span class="ag-topic-section-text"><strong>${heading(code)}</strong><span>${translate(...sectionDetails[code])}</span></span>
          <span class="ag-topic-section-progress"><small>${localeCount(themes.length,'тема','тем')} · ${completed}/${themes.length}</small>
          <progress max="${themes.length}" value="${completed}" aria-label="${translate('Окуу прогресси','Прогресс обучения')}"></progress></span>
          <span class="ag-topic-arrow" aria-hidden="true">›</span></a>`;
      }).join('')}</nav>`;
    }
  }
  $('#q').addEventListener('input',list);
  list();
}

let session=null;
window.AGARTUU_PRACTICE.ready('ky').then(()=>questionPools.clear());
function examplesByLevel(theme) {
  const pool=poolFor(theme.id).filter(question=>question.explanation?.trim()
    && question.options[question.answer] && (question.sec!=='D'||question.passage));
  return Object.entries(tierLabels).map(([level, label])=>{
    const authored=window.AGARTUU_TOPIC_WORKED[theme.id]?.[level];
    const available=pool.find(question=>levelOf(question)===level);
    const info=authored ? `<div lang="ky"><p data-topic-math>${esc(authored[0])}</p>
      <ol>${authored[1].map(step=>`<li data-topic-math>${esc(step)}</li>`).join('')}</ol>
      <p class="ans" data-topic-math>${translate('Жооп','Ответ')} · ${esc(authored[2])}</p></div>` : available ? `<p data-topic-math>${esc(available.question)}</p>
      ${available.passage ? `<blockquote>${esc(available.passage)}</blockquote>` : ''}
      ${available.diagram ? `<div class="dg">${available.diagram}</div>` : ''}
      <p data-topic-math>${esc(available.explanation)}</p><p class="ans" data-topic-math>${translate('Жооп','Ответ')} · ${esc(available.options[available.answer])}</p>`
      : `<p>${translate('Бул деңгээлдеги түшүндүрмөлүү мисал азырынча жок.','Разобранный пример этого уровня пока недоступен.')}</p>`;
    return `<details class="ag-topic-level"><summary>${translate(...label)}</summary>${info}</details>`;
  }).join('');
}
function renderMath(root) {
  root.querySelectorAll('[data-topic-math]').forEach(element=>{
    window.AGARTUU_MATH.text(element, element.textContent);
  });
}
function topic(id){
  const t=topicById.get(id);
  if(!t)return home();
  const category=categoryOf.get(t.id);
  const adjacent=category?.ids||[];
  const idx=adjacent.indexOf(id),prev=topicById.get(adjacent[idx-1]),next=topicById.get(adjacent[idx+1]);
  const practiceProgress=prog()[id];
  $('#app').innerHTML=`${breadcrumbs(t.sec,category)}
  <header class="ag-topic-hero" data-section="${t.sec}"><div><h1 tabindex="-1">${esc(titleFor(t))}</h1>
  <p lang="ky">${esc(t.summary)}</p><div class="ag16-actions">
    <a class="ag16-btn ag16-plain" href="#${esc(t.id)}/practice">${translate('Көнүгүүлөр','Упражнения')}</a>
    <a class="ag16-btn ag16-plain" href="study-guide.html#${encodeURIComponent(t.sec)}">${translate('Окуу колдонмосу','Учебник')}</a>
  </div></div><span class="ag-topic-hero-mark" aria-hidden="true">${window.AG_UI.icon(sectionIcons[t.sec])}</span></header>
  <section class="ag-topic-lesson-progress" aria-label="${translate('Теманы өздөштүрүү','Освоение темы')}">
    <div><strong>${translate('Теманы өздөштүрүү','Освоение темы')}</strong><output id="topicMastery">${practiceProgress===undefined
      ? translate('Машыга элек','Ещё без попыток') : practiceProgress+'%'}</output></div>
    <progress id="topicMasteryBar" max="100" value="${practiceProgress??0}" aria-label="${translate('Мыкты жыйынтык','Лучший результат')}"></progress>
  </section>
  <section class="card ag-topic-panel"><h2>${translate('Теория','Теория')}</h2>
   ${translate('', '<p class="ag-topic-content-notice">Теория и задания этого урока доступны на кыргызском.</p>')}
   <div lang="ky">${t.explain.map(x=>`<p>${x}</p>`).join('')}</div>
   ${t.formulas?.length?`<h3>${translate('Формулалар жана эрежелер','Формулы и правила')}</h3>
   <div class="ag-topic-formulas" lang="ky">${t.formulas.map(f=>`<span class="formula" data-topic-math>${esc(f)}</span>`).join('')}</div>`:''}
   ${['abs14','linineq14','func'].includes(t.id)?`<p data-teacher14 hidden><a class="ag16-btn ag16-plain" href="formula.html#graph">${translate('Интерактивдүү графикти ачуу','Открыть интерактивный график')}</a></p>`:''}
   ${t.tip?`<p class="tip" lang="ky">${esc(t.tip)}</p>`:''}</section>
  <section class="card ag-topic-panel"><h2>${translate('Кадамдык мисалдар','Пошаговые примеры')}</h2>
    ${t.examples.map((e,i)=>`<details class="ag-topic-level" ${i===0?'open':''}><summary data-topic-math>${esc(e.q)}</summary>
       <ol lang="ky">${e.steps.map(x=>`<li data-topic-math>${esc(x)}</li>`).join('')}</ol>
       <p class="ans" data-topic-math>${translate('Жооп','Ответ')} · ${esc(e.a)}</p></details>`).join('')}
    <h3>${translate('Деңгээл боюнча мисалдар','Примеры по уровням')}</h3>${examplesByLevel(t)}
  </section>
  <section id="ortDeepTopic" class="card ag-topic-panel" hidden></section>
  <section class="card ag-topic-panel" id="topicExercises" tabindex="-1"><h2>${translate('Машыгуу жана темалык тест','Практика и тест по теме')}</h2>
    <div class="ag16-actions"><label>${translate('Татаалдык','Сложность')} <select id="topicLevel">
    <option value="">${translate('Бардык деңгээл','Все уровни')}</option>
    ${Object.entries(tierLabels).map(([key,label])=>`<option value="${key}">${translate(...label)}</option>`).join('')}</select></label>
    <button type="button" id="topicPractice" class="btn">${translate('Машыгуу','Практика')}</button>
    <button type="button" id="topicTest" class="btn alt">${translate('Темалык тест','Тест по теме')}</button></div><div id="practice"></div></section>
  <nav class="nav" aria-label="${translate('Жанаша темалар','Соседние темы')}"><span>${prev?`<a class="btn alt" href="#${prev.id}">← ${esc(titleFor(prev))}</a>`:''}</span>
    <a data-teacher14 hidden class="btn green" href="multiplayer.html?topic=${t.id}">${translate('Бул тема боюнча QR таймаш','QR-игра по этой теме')}</a>
    <span>${next?`<a class="btn alt" href="#${next.id}">${esc(titleFor(next))} →</a>`:''}</span></nav>`;
  const chapter = window.AGARTUU_ORT_CHAPTERS[t.id];
  if (chapter) {
    const deep = $('#ortDeepTopic');
    const heading = document.createElement('h2');
    heading.textContent = chapter.title;
    const guide = document.createElement('a');
    guide.href = 'study-guide.html#deep-' + t.id;
    guide.textContent = translate('Колдонмодон окуу','Читать в руководстве');
    deep.append(heading, window.AGARTUU_LESSON_BOOK.render(chapter), guide);
    deep.hidden = false;
  }
  const topicHeading=$('#app h1');
  const ready = test => window.AGARTUU_PRACTICE.ready('ky').then(()=>{
    if(topicHeading.isConnected)startPractice(t,test);
  });
  $('#topicPractice').onclick=()=>ready(false);
  $('#topicTest').onclick=()=>ready(true);
  $('#topicLevel').onchange=()=>ready(Boolean(session?.test));
  renderMath(topicRoot);
  ready(false);
  if(document.readyState==='loading')window.addEventListener('DOMContentLoaded',()=>addTopicBookmark(t,topicHeading),{once:true});
  else addTopicBookmark(t,topicHeading);

}
function startPractice(t,test=false){
  const level=$('#topicLevel').value;
  const available=poolFor(t.id);
  const pool=available.filter(q=>!level||levelOf(q)===level);
  if(!pool.length){
    session={test};
    $('#practice').textContent=available.length
      ? translate('Бул деңгээлде суроо жок. Башка деңгээлди тандаңыз.','Нет заданий этого уровня. Выберите другой уровень.')
      : translate('Бул темада активдүү суроо жок.','Для этой темы пока нет активных заданий.');
    return;
  }
  const seen=window.AGARTUU_PRACTICE.recent();
  const items=t.sec==='D' ? window.AGARTUU_QUESTION_SELECTION.reading(pool,10,{seen}) :
    window.AGARTUU_QUESTION_SELECTION.select(pool,10,{topicMode:true,seen});
  const n=items.length;
  window.AGARTUU_PRACTICE.remember(items);
  session={t,items,done:0,ok:0,saved:false,test,answers:new Map()};
  $('#practice').innerHTML=`<div class="score"><span class="pill" id="sc" role="status">0 / ${n}</span><button class="btn alt" id="again">${translate('Жаңы суроолор','Новые задания')}</button><span class="lead" style="margin:0">${test?translate('Тапшырмалар аягында текшерилет.','Ответы проверяются в конце.'):translate('Жоопту тандасаңыз, чыгарылышы ачылат.','После выбора откроется объяснение.')}</span></div>`+session.items.map((q,i)=>`<div class="q" data-i="${i}"><div class="qt" data-topic-math>${i+1}. ${esc(q.question)}</div>${q.passage?`<div class="pass"><b>${esc(q.passageTitle||'Текст')}</b>\n${esc(q.passage)}</div>`:''}${q.diagram?`<div class="dg">${q.diagram}</div>`:''}${q.options.map((o,k)=>`<button class="op" data-k="${k}" data-topic-math">${q.columns?'АБВГ'[k]+'. '+esc(o):'АБВГД'[k]+'. '+esc(o)}</button>`).join('')}<div class="ex hide" hidden></div></div>`).join('');
  renderMath($('#practice'));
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
        window.AGARTUU_MATH.text(explanation,q.explanation||'');
      });
      const score=session.items.filter((q,index)=>session.answers.get(index)===q.answer).length;
      updateMastery(t.id,Math.round(100*score/n));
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
      const ex=box.querySelector('.ex');ex.hidden=false;ex.classList.remove('hide');window.AGARTUU_MATH.text(ex,(k===q.answer?translate('Туура. ','Верно. '):translate('Туура эмес. ','Неверно. '))+(q.explanation||''));
      session.done++;$('#sc').textContent=`${session.ok} ${translate('туура','верно')} · ${session.done} / ${n}`;
      if(session.done===n){const pct=Math.round(session.ok/n*100);updateMastery(t.id,pct);$('#sc').textContent=`${translate('Жыйынтык','Результат')} · ${session.ok}/${n} (${pct}%)`}
    });
  });
}
function updateMastery(id, score) {
  saveProg(id, score);
  const best=prog()[id] ?? score;
  $('#topicMastery').textContent=best+'%';
  $('#topicMasteryBar').value=best;
}
function route(event){
  const raw=location.hash.slice(1);
  const [key, subpage]=raw.split('/');
  const id=({ineq:'linineq14',cmpabs:'cmpabs14'})[key]||key;
  const code=id.startsWith('section-') ? id.slice(8) : '';
  if(Object.hasOwn(sectionNames,code))home(code,categories[code].find(item=>item.id===subpage)||null);
  else if(id)topic(id);
  else home();
  if(subpage==='practice'&&!code){
    $('#topicExercises')?.focus({preventScroll:true});
    $('#topicExercises')?.scrollIntoView();
  }else{
    window.scrollTo(0,0);
    if(event)$('#app h1')?.focus({preventScroll:true});
  }
}
window.addEventListener('hashchange',route);
route();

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
  const label=()=>{button.textContent=saved?translate('Сакталган тизмеден алуу','Убрать из сохранённых'):translate('Теманы сактоо','Сохранить тему');button.setAttribute('aria-pressed',String(saved));};
  label();
  heading.closest('header').querySelector('.ag16-actions').append(button);
  button.onclick=async()=>{
   button.disabled=true;
   try{
    const response=await fetch('/api/account/saved-topics',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:topic.id,saved:!saved})});
    if(!response.ok)throw Error();
    saved=(await response.json()).saved;label();
   }catch{button.textContent=translate('Сактоо ишке ашкан жок. Кайра сына.','Сохранить не удалось. Попробуйте ещё раз.');}
   finally{button.disabled=false;}
  };
 }catch{}
}
