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
const curriculum=window.AGARTUU_CURRICULUM193;
const progress193=window.AGARTUU_TOPIC_PROGRESS193;
const lessons={...window.AGARTUU_LESSONS193};
const topicList=window.ORT_TOPICS;
const similarParams=new URLSearchParams(location.search);
const language=()=> (location.hash.endsWith('/similar') && similarParams.has('language')
  ? similarParams.get('language') : document.documentElement.lang)==='ru'?'ru':'ky';
const canonical=curriculum.canonical;
let archived=[];
const eligible=t=>t.id===canonical(t.id) && !archived.includes(t.id) &&
  !window.AGARTUU_PRACTICE.isTopicArchived(language(),t.id);
const sectionIcons={A:'board',B:'chart',C:'logic',D:'book',E:'exam'};
const sectionDetails={
  A:['Кайсы чоңдук чоң экенин шарт боюнча аныкта.','Сравнивайте величины с учётом условия.'],
  B:['Сан, теңдеме, функция жана геометрия.','Числа, уравнения, функции и геометрия.'],
  C:['Сөздөрдүн байланышын жана сүйлөмдүн маанисин тап.','Находите связь между словами и восстанавливайте смысл.'],
  D:['Тексттин негизги оюн жана далилдерин аныкта.','Выделяйте основную мысль и аргументы текста.'],
  E:['Туура жазылышты жана тилдин эрежелерин машыктыр.','Практикуйте грамотность и нормы языка.']
};
const { categories, location: categoryOf } = window.AGARTUU_TOPIC_CATALOG;
const russianTitle = topic => lessons[topic.id]?.ru.title || curriculum.titleRu[topic.id] || window.AGARTUU_TOPIC_TITLES_RU[topic.id] || topic.title;
const titleFor = topic => translate(lessons[topic.id]?.ky.title || topic.title, russianTitle(topic));
const questionPools = new Map();
const russianBank=ORT_buildBank({ORT_BANK_V7:window.ORT_RU72,ORT_TOPICS:topicList});
const poolFor = (id,locale=language()) => {
  if (!questionPools.has(locale)) {
    const grouped = new Map();
    for (const row of window.AGARTUU_PRACTICE.apply(locale==='ky'?BANK.all:russianBank.all,locale)) {
      const key=canonical(row.topicId);
      if (!grouped.has(key)) grouped.set(key,[]);
      grouped.get(key).push(row);
    }
    questionPools.set(locale,grouped);
  }
  return questionPools.get(locale).get(canonical(id)) || [];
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
    const best=Math.max(...rows.map(row=>progress193.state().topics[row.id]?.percent ?? progress[row.id] ?? -1));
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
  const evidence=progress193.state();
  const rows=(category ? category.ids.map(id=>topicById.get(id)).filter(Boolean)
    : section ? topicList.filter(topic=>topic.sec===section) : topicList).filter(eligible);
  const title=category ? categoryLabel(category) : section ? heading(section) : translate('ОРТ темалары','Темы ОРТ');
  const countDone=themes=>themes.filter(theme=>evidence.topics[theme.id]?.status==='mastered').length;
  topicRoot.innerHTML=`${section ? breadcrumbs(category ? section : '',null) : ''}
    ${areaHeader(section,title,section ? translate(...sectionDetails[section]) : translate(
      'Бөлүм тандаңыз. Темалар негиздерден татаал тапшырмаларга өтөт.','Выберите раздел. Темы идут от основ к сложным заданиям.'
    ),rows.length,countDone(rows))}
    <div id="topicRecommendations" class="ag-learning-recommend" aria-live="polite"></div>
    <div class="ag-topic-controls">
      <label for="q">${translate('Тема издөө','Найти тему')}</label>
      <input class="search" id="q" type="search" placeholder="${translate('Мисалы: пайыз, теңдеме','Например, проценты, уравнение')}">
      <label>${translate('Прогресс','Прогресс')} <select id="topicStatus"><option value="">${translate('Баары','Все')}</option>
        <option value="new">${translate('Баштала элек','Не начато')}</option><option value="learning">${translate('Үйрөнүлүүдө','В процессе')}</option>
        <option value="mastered">${translate('Өздөштүрүлгөн','Освоено')}</option></select></label>
      <a class="ag16-btn ag16-plain" href="study-guide.html${section ? '#'+section : ''}">${translate('ОРТ колдонмосу','Руководство по ОРТ')}</a>
    </div><div id="list"></div>`;
  function list() {
    const query=$('#q').value.toLocaleLowerCase().trim();
    const filter=$('#topicStatus').value;
    if (query || filter) {
      const states=progress193.state().topics;
      const groups=Object.keys(sectionNames).map(code=>[code,matchingTopics(rows.filter(item=>item.sec===code &&
        (!filter || (states[item.id]?.status || 'new')===filter)),query)])
        .filter(([,items])=>items.length);
      $('#list').innerHTML=groups.length ? groups.map(([code,items])=>`<section class="ag-topic-group">
        <h2>${heading(code)}</h2>${topicRows(items)}</section>`).join('') :
        '<p role="status">'+translate('Тема табылган жок.','Темы не найдены.')+'</p>';
    } else if (category) {
      $('#list').innerHTML=topicRows(rows);
    } else if (section) {
      $('#list').innerHTML=`<nav aria-label="${translate('Категориялар','Категории')}" class="ag-topic-directory">${[...categories[section],...(rows.some(t=>!categoryOf.has(t.id)) ? [{id:"published",label:["Кошулган сабактар","Добавленные уроки"],ids:rows.filter(t=>!categoryOf.has(t.id)).map(t=>t.id)}] : [])].map(group=>{
        const themes=group.ids.map(id=>topicById.get(id)).filter(t=>t && eligible(t));
        return `<a href="#section-${section}/${group.id}" class="ag-topic-directory-row"><strong>${categoryLabel(group)}</strong>
          <span>${localeCount(themes.length,'тема','тем')} · ${countDone(themes)}/${themes.length}</span><span class="ag-topic-arrow" aria-hidden="true">›</span></a>`;
      }).join('')}</nav>`;
    } else {
      $('#list').innerHTML=`<nav aria-label="${translate('ОРТ бөлүмдөрү','Разделы ОРТ')}" class="ag-topic-sections">${Object.keys(sectionNames).map(code=>{
        const themes=topicList.filter(theme=>theme.sec===code && eligible(theme));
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
  $('#topicStatus').addEventListener('change',list);
  showRecommendations(rows);
  list();
}

function showRecommendations(rows=topicList.filter(eligible)) {
  const panel=$('#topicRecommendations');
  if (!panel) return;
  const evidence=progress193.state();
  const available=new Set(rows.map(row=>row.id));
  const next=[...evidence.weakest,...rows.filter(row=>!evidence.topics[row.id]).map(row=>row.id)]
    .find(id=>available.has(id) && poolFor(id).length);
  const links=ids=>ids.map(id=>topicById.get(id)).filter(row=>row && eligible(row)).map(row=>
    `<a href="#${esc(row.id)}">${esc(titleFor(row))}</a>`).join(' · ');
  const strong=links(evidence.strongest), weak=links(evidence.weakest);
  panel.innerHTML=`${next ? `<p>${translate('Кийинки сунуш','Следующая рекомендация')} · ${links([next])}</p>` : ''}
    ${strong ? `<p>${translate('Күчтүү темалар','Сильные темы')} · ${strong}</p>` : ''}
    ${weak ? `<p>${translate('Кайталоо керек','Темы для повторения')} · ${weak}</p>` : ''}`;
}

let session=null;
const exposure=window.AGARTUU_QUESTION_EXPOSURE194;
const readyQuestions=Promise.all([...['ky','ru'].map(locale=>window.AGARTUU_PRACTICE.ready(locale)),exposure.ready(true)]).then(()=>questionPools.clear());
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
    window.AGARTUU_QUESTION_FORMAT.renderText(element, element.textContent);
  });
}
function topic(id){
  id=canonical(id);
  const t=topicById.get(id);
  if(!t)return home();
  if(!eligible(t)){
    topicRoot.innerHTML=breadcrumbs(t.sec,null)+'<p role="status">'+translate('Бул тема архивде. Мурунку прогресс сакталган.','Тема в архиве. Предыдущий прогресс сохранён.')+'</p>';
    return;
  }
  const lesson=lessons[id]?.[language()];
  const category=categoryOf.get(t.id);
  const adjacent=(category?.ids || []).map(id=>topicById.get(id)).filter(row=>row && eligible(row));
  const idx=adjacent.findIndex(row=>row.id===id),prev=adjacent[idx-1],next=adjacent[idx+1];
  const practiceProgress=progress193.state().topics[id]?.percent ?? prog()[id];
  $('#app').innerHTML=`${breadcrumbs(t.sec,category)}
  <header class="ag-topic-hero" data-section="${t.sec}"><div><h1 tabindex="-1">${esc(titleFor(t))}</h1>
  <p>${esc(lesson?.objective || translate(t.summary,sectionDetails[t.sec][1]))}</p><div class="ag16-actions">
    <a class="ag16-btn ag16-plain" href="#${esc(t.id)}/practice">${translate('Көнүгүүлөр','Упражнения')}</a>
    <a class="ag16-btn ag16-plain" href="study-guide.html#${encodeURIComponent(t.sec)}">${translate('Окуу колдонмосу','Учебник')}</a>
  </div></div><span class="ag-topic-hero-mark" aria-hidden="true">${window.AG_UI.icon(sectionIcons[t.sec])}</span></header>
  <section class="ag-topic-lesson-progress" aria-label="${translate('Теманы өздөштүрүү','Освоение темы')}">
    <div><strong>${translate('Теманы өздөштүрүү','Освоение темы')}</strong><output id="topicMastery">${practiceProgress===undefined
      ? translate('Машыга элек','Ещё без попыток') : practiceProgress+'%'}</output></div>
    <progress id="topicMasteryBar" max="100" value="${practiceProgress??0}" aria-label="${translate('Мыкты жыйынтык','Лучший результат')}"></progress>
  </section>
  <p id="topicGraded" aria-live="polite"></p>
  <div class="ag-learning-modes" aria-label="${translate('Сабактын режими','Режим урока')}">
    ${[['theory','topicTheory','Теория','Теория'],['examples','topicExamples','Мисалдар','Примеры'],
      ['practice','topicPractice','Машыгуу','Практика'],['ort','topicOrt','ЖРТ практикасы','Практика ОРТ'],
      ['test','topicTest','Темалык тест','Тест по теме'],['errors','topicErrors','Каталар','Ошибки']]
      .map(([mode,id,ky,ru])=>`<button type="button" id="${id}" class="btn alt" data-mode193="${mode}" aria-pressed="false">${translate(ky,ru)}</button>`).join('')}
  </div>
  ${curriculum.status(id)==='review'?'<p>'+translate('Бул көмөкчү тема кошумча текшерүүдө.','Вспомогательная тема проходит дополнительную проверку.')+'</p>':''}
  <section id="topicTheoryPanel" class="card ag-topic-panel"><h2>${translate('Теория','Теория')}</h2>
   ${translate('', '<p class="ag-topic-content-notice">Теория и задания этого урока доступны на кыргызском.</p>')}
   <div lang="ky">${t.explain.map(x=>`<p>${x}</p>`).join('')}</div>
   ${t.formulas?.length?`<h3>${translate('Формулалар жана эрежелер','Формулы и правила')}</h3>
   <div class="ag-topic-formulas" lang="ky">${t.formulas.map(f=>`<span class="formula" data-topic-math>${esc(f)}</span>`).join('')}</div>`:''}
   ${['abs14','linineq14','func'].includes(t.id)?`<p data-teacher14 hidden><a class="ag16-btn ag16-plain" href="formula.html#graph">${translate('Интерактивдүү графикти ачуу','Открыть интерактивный график')}</a></p>`:''}
   ${t.tip?`<p class="tip" lang="ky">${esc(t.tip)}</p>`:''}</section>
  <section id="topicExamplesPanel" class="card ag-topic-panel"><h2>${translate('Кадамдык мисалдар','Пошаговые примеры')}</h2>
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
    </div><div id="practice"></div></section>
  <nav class="nav" aria-label="${translate('Жанаша темалар','Соседние темы')}"><span>${prev?`<a class="btn alt" href="#${prev.id}">← ${esc(titleFor(prev))}</a>`:''}</span>
    <a data-teacher14 hidden class="btn green" href="multiplayer.html?topic=${t.id}">${translate('Бул тема боюнча QR таймаш','QR-игра по этой теме')}</a>
    <span>${next?`<a class="btn alt" href="#${next.id}">${esc(titleFor(next))} →</a>`:''}</span></nav>`;
  const chapter = window.AGARTUU_ORT_CHAPTERS[t.id];
  if (chapter && language()==='ky') {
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
  if (lesson) enhance(t,lesson);
  const scenes={
    cube14:'cube net',cubearea14:'net cube',cuboid14:'box',cone14:'cone frustum',cylinder14:'cylinder',cylarea14:'cylinder',
    sphere14:'sphere section',spherearea14:'sphere section',prism14:'prism',pyramid14:'pyramid',solid:'cube box prism pyramid cylinder cone frustum sphere',
    volumes:'box prism cylinder pyramid cone sphere',solidarea:'net cube sphere cylinder',pythag:'pythagoras',
    triangle:'triangle25 pythagoras',tri_area14:'triangle25',trig:'unitCircle',trigeq:'unitCircle',
    signed:'numberLine',int14:'numberLine',frac:'fraction',decimal:'fraction',percent:'sale fraction',discount14:'sale',
    word:'meeting chase trip tank sale',speed:'meeting chase trip',work:'tank',ratio:'ratio25',scale14:'ratio25',
    quad:'parabola',systems:'system25',linear:'balance',log:'log25',exponential:'log25',formulas:'squareSum cubeSum',
    arithprog14:'arithSeq',geomprog14:'geomSeq',vector14:'vector',coord3:'point vector',mean14:'mean25',
    prob14:'prob25',stats:'mean25 prob25',prob:'prob25',comb14:'prob25'
  };
  if(scenes[id])window.AG_SUBJECT_3D?.inline($('#topicTheoryPanel'),scenes[id].split(' '));
  function show(mode) {
    if(mode!=='theory')window.AG_SUBJECT_3D?.close();
    $('#topicTheoryPanel').hidden=mode!=='theory';
    $('#topicExamplesPanel').hidden=mode!=='examples';
    $('#topicExercises').hidden=['theory','examples'].includes(mode);
    if(chapter && language()==='ky') $('#ortDeepTopic').hidden=mode!=='theory';
    $('#topicLevel').parentElement.hidden=['errors','similar'].includes(mode);
    for(const button of topicRoot.querySelectorAll('[data-mode193]'))
      button.setAttribute('aria-pressed',String(button.dataset.mode193===mode));
    if(!$('#topicExercises').hidden) readyQuestions.then(()=>{
      if(topicHeading.isConnected && (mode==='similar' || topicRoot.querySelector('[data-mode193][aria-pressed="true"]')?.dataset.mode193===mode))
        startPractice(t,mode);
    });
  }
  for(const button of topicRoot.querySelectorAll('[data-mode193]')) button.onclick=()=>show(button.dataset.mode193);
  $('#topicLevel').onchange=()=>show(topicRoot.querySelector('[data-mode193][aria-pressed="true"]').dataset.mode193);
  renderMath(topicRoot);
  refreshProgress();
  show(location.hash.endsWith('/similar')?'similar':location.hash.endsWith('/practice')?'practice':'theory');
  if(document.readyState==='loading')window.addEventListener('DOMContentLoaded',()=>addTopicBookmark(t,topicHeading),{once:true});
  else addTopicBookmark(t,topicHeading);

}
function enhance(t,lesson) {
  const list=items=>`<ul>${items.map(value=>`<li>${esc(value)}</li>`).join('')}</ul>`;
  const theory=$('#topicTheoryPanel');
  theory.innerHTML=`<h2>${translate('Теория','Теория')}</h2>
    <p><strong>${translate('Максат','Цель')}</strong> · ${esc(lesson.objective)}</p>
    ${lesson.theory.map(value=>`<p>${esc(value)}</p>`).join('')}
    <h3>${translate('Негизги эрежелер','Основные правила')}</h3>${list(lesson.rules)}
    <div class="ag-topic-formulas">${lesson.formulas.map(value=>`<span class="formula" data-topic-math>${esc(value)}</span>`).join('')}</div>
    <p class="tip">${translate('Кыска ыкма','Короткий способ')} · ${esc(lesson.shortcut)}</p>
    <h3>${translate('Типтүү каталар','Типичные ошибки')}</h3>${list(lesson.mistakes)}`;
  const examples=$('#topicExamplesPanel');
  if(language()==='ru') examples.textContent='';
  examples.insertAdjacentHTML('afterbegin',`<h2>${translate('Кадамдык мисал','Пошаговый пример')}</h2>
    <p data-topic-math>${esc(lesson.example.q)}</p><ol>${lesson.example.steps.map(step=>`<li data-topic-math>${esc(step)}</li>`).join('')}</ol>
    <p class="ans" data-topic-math>${esc(lesson.example.a)}</p>`);
  window.AGARTUU_TOPIC_VISUAL193.draw(theory,lessons[t.id].widget);
}
let pendingTopicStart;
async function startPractice(t,mode='practice'){
  const test=mode==='test';
  const locale=language();
  const mistakes=new Set(progress193.state().topics[t.id]?.mistakes?.[locale] || []);
  const level=$('#topicLevel').value;
  const available=poolFor(t.id);
  const pool=available.filter(q=>(!level||levelOf(q)===level||mode==='errors') &&
    (mode!=='errors'||mistakes.has(String(q.id))));
  if(!pool.length){
    session=null;
    $('#practice').textContent=mode==='errors'?translate('Кайталай турган ката жок.','Нет активных заданий для разбора ошибок.'):available.length
      ? translate('Бул деңгээлде суроо жок. Башка деңгээлди тандаңыз.','Нет заданий этого уровня. Выберите другой уровень.')
      : translate('Бул темада активдүү суроо жок.','Для этой темы пока нет активных заданий.');
    return;
  }
  const exposures=exposure.counts(), seen=exposure.recent();
  const quality=window.AGARTUU_QUESTION_SELECTION;
  const preferences={exposures,seen,language:locale,topicMode:true};
  let items;
  if (mode==='similar') {
    const from=similarParams.get('from');
    let source;
    try {
      const value=JSON.parse(sessionStorage.getItem('agartuu-similar-source'));
      if(value?.from===from)source=value.row;
    } catch {}
    source ||= (locale==='ru'?russianBank.all:BANK.all).find(row=>String(row.id)===from);
    items = source ? window.AGARTUU_EXPLANATION.similar(source,available,quality,preferences) : [];
  } else {
    const count=mode==='practice'?5:10;
    items=t.sec==='D' ? quality.reading(pool,count,preferences) : quality.select(pool,count,preferences);
  }
  const n=items.length;
  if (!n) {
    session=null;
    $('#practice').textContent=mode==='similar'
      ? translate('Бул темада башка үлгүдөгү тапшырма азырынча жок.','В этой теме пока нет задания с другой формой решения.')
      : translate('Бул режимге ылайыктуу тапшырмалар жетишсиз.','Недостаточно заданий для этого режима.');
    return;
  }
  const container = $('#practice');
  if (pendingTopicStart===container) return;
  pendingTopicStart = container;
  try { await window.AGARTUU16.reservePractice(mode,n); }
  catch (error) { if (container.isConnected) container.textContent = error.message; return; }
  finally { if (pendingTopicStart===container) pendingTopicStart=null; }
  if (!container.isConnected) return;
  const target=mode==='practice'?5:10;
  const shortage=!['errors','similar'].includes(mode) && n<target ? `<p>${translate('Бул темада азырынча жеткиликтүү тапшырма','Пока доступно заданий по теме')} · ${n}/${target}</p>` : '';
  const comparisons=[translate('А чоң','А больше'),translate('Б чоң','Б больше'),translate('Экөө тең','Величины равны'),translate('Маалымат жетишсиз','Недостаточно данных')];
  window.AGARTUU_PRACTICE.remember(items);
  session={t,items,done:0,ok:0,saved:false,test,mode,locale,answers:new Map()};
  $('#practice').innerHTML=`<div class="score"><span class="pill" id="sc" role="status">0 / ${n}</span><button class="btn alt" id="again">${translate('Жаңы суроолор','Новые задания')}</button><span class="lead" style="margin:0">${test?translate('Тапшырмалар аягында текшерилет.','Ответы проверяются в конце.'):translate('Жоопту тандасаңыз, чыгарылышы ачылат.','После выбора откроется объяснение.')}</span></div>${shortage}`+session.items.map((q,i)=>`<div class="q" data-i="${i}"><div class="qt" data-topic-math>${i+1}. ${esc(window.AGARTUU_QUESTION_FORMAT.prompt(q,language()))}</div>${q.passage?`<div class="pass"><b>${esc(q.passageTitle||'Текст')}</b>\n${esc(q.passage)}</div>`:''}${q.figure?`<div class="dg">${q.figure}</div>`:''}${q.columns?`<div class="ort-columns">${q.columns.map((column,index)=>`<div><b>${translate('Колонка','Колонка')} ${'АБ'[index]}</b><div class="ort-column-box" data-topic-math>${esc(column)}</div></div>`).join('')}</div>`:''}${q.options.map((o,k)=>`<button class="op" data-k="${k}" data-topic-math">${'АБВГДЕ'[k]}. ${esc(q.columns?comparisons[k]:o)}</button>`).join('')}<div class="ex hide" hidden></div></div>`).join('');
  renderMath($('#practice'));
  $('#again').onclick=()=>startPractice(t,mode);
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
        window.AGARTUU_ANSWER_REVIEW.appendSolution(explanation,q,locale,true);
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
      session.answers.set(Number(box.dataset.i),k);
      box.querySelectorAll('.op').forEach((x,j)=>{x.disabled=true;if(j===q.answer)x.classList.add('ok')});
      if(k!==q.answer)b.classList.add('no');else session.ok++;
      const ex=box.querySelector('.ex');ex.hidden=false;ex.classList.remove('hide');window.AGARTUU_ANSWER_REVIEW.appendSolution(ex,q,locale,true);
      session.done++;$('#sc').textContent=`${session.ok} ${translate('туура','верно')} · ${session.done} / ${n}`;
      if(session.done===n){const pct=Math.round(session.ok/n*100);updateMastery(t.id,pct);$('#sc').textContent=`${translate('Жыйынтык','Результат')} · ${session.ok}/${n} (${pct}%)`}
    });
  });
}
function updateMastery(id,score) {
  saveProg(id,score);
  if(session && !session.saved){
    session.saved=true;
    progress193.record(id,session.locale,['errors','similar'].includes(session.mode)?'practice':session.mode,session.items,session.answers);
  }
  refreshProgress();
}
function refreshProgress(){
  const node=$('#topicMastery');
  if(!node){showRecommendations();return;}
  const id=canonical(location.hash.slice(1).split('/')[0]);
  const row=progress193.state().topics[id];
  if(!row)return;
  node.textContent=row.percent+'% · '+(row.status==='mastered'?translate('Өздөштүрүлгөн','Освоено'):translate('Үйрөнүлүүдө','В процессе'));
  $('#topicMasteryBar').value=row.percent;
  $('#topicGraded').textContent=translate('Туура','Верно')+' '+row.correct+' / '+row.total+' · '+
    translate('Ката же жоопсуз','Ошибки или пропуски')+' '+(row.total-row.correct)+' · '+translate('Темалык тест','Тесты по теме')+' '+row.tests;
}
window.addEventListener('ag:topic-progress',refreshProgress);
let lastTrackedTopic;
function route(event){
  window.AG_SUBJECT_3D?.close();
  session=null;
  const raw=location.hash.slice(1);
  const [key, subpage]=raw.split('/');
  const id=({ineq:'linineq14',cmpabs:'cmpabs14'})[key]||key;
  const code=id.startsWith('section-') ? id.slice(8) : '';
  if(Object.hasOwn(sectionNames,code)) {
    const added=subpage==='published' ? {id:'published',label:['Кошулган сабактар','Добавленные уроки'],
      ids:topicList.filter(t=>t.sec===code && !categoryOf.has(t.id)).map(t=>t.id)} : null;
    home(code,categories[code].find(item=>item.id===subpage)||added);
  }
  else if(id) {
    topic(id);
    const key=canonical(id);
    if (topicById.has(key) && key!==lastTrackedTopic && !archived.includes(key)) {
      lastTrackedTopic=key;
      window.AGARTUU16?.account.then(me=>me.profileId && fetch('/api/account/guide-progress',{
        method:'POST',headers:{'Content-Type':'application/json'},keepalive:true,
        body:JSON.stringify({action:'opened',kind:'topic',id:key,profileId:me.profileId})
      })).catch(()=>{});
    }
  }
  else home();
  if(['practice','similar'].includes(subpage)&&!code){
    $('#topicExercises')?.focus({preventScroll:true});
    $('#topicExercises')?.scrollIntoView();
  }else{
    window.scrollTo(0,0);
    if(event)$('#app h1')?.focus({preventScroll:true});
  }
}
window.addEventListener('hashchange',route);
route();
window.addEventListener('ag:language',()=>{
  if(session && !session.saved && session.answers.size) return;
  route();
});
readyQuestions.then(()=>{ if(!session && !topicById.has(canonical(location.hash.slice(1).split('/')[0]))) route(); });
fetch('/api/topic-lessons',{cache:'no-store'}).then(response=>response.ok?response.json():null).then(data=>{
  if(!data)return;
  archived=data.archived || [];
  for(const lesson of data.lessons || []){
    lessons[lesson.id]=lesson;
    if(!topicById.has(lesson.id)){
      const t={id:lesson.id,sec:lesson.section,title:lesson.ky.title,summary:lesson.ky.objective,explain:[],examples:[]};
      topicList.push(t);topicById.set(t.id,t);
    }
  }
  if((data.lessons?.length || archived.length) && !session) route();
}).catch(()=>{});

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
