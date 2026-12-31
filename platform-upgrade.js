(() => {
'use strict';
const quality = window.AGARTUU_QUESTION_SELECTION;
const questionFormat = window.AGARTUU_QUESTION_FORMAT;
const readingView = { open:true, numbered:true };
const exposure = window.AGARTUU_QUESTION_EXPOSURE194;
const ORT_QUESTIONS=window.ORT_buildBank(window).all;
const RU_QUESTIONS=window.ORT_buildBank({...window,ORT_BANK_V7:window.ORT_RU72||[]}).all;
const $=s=>document.querySelector(s), esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const STORE=window.ORT_PROFILE12.key('ort_platform_6_state');
const sections=[
 {id:'A',name:'1. Колонкалар',max:34},
 {id:'B',name:'2. Математика',max:33},
 {id:'C',name:'3. Аналогия жана сүйлөм толуктоо',max:63},
 {id:'D',name:'4. Окуп түшүнүү',max:58},
 {id:'E',name:'5. Грамматика',max:57}
];
const examView=window.AGARTUU_EXAM21;
const base=()=>({student:'Окуучу',history:[],mistakes:[],mistakesArchive:[],mistakeSync:{},customQuestions:[],questionOverrides:{},deletedQuestionIds:[],draft:null,streak:0,lastStudy:'',dailyDone:false,dailyTaskDay:'',achievements:[],points:0,theme:'light'});
let accountName='',data=load(),view='home',tick=null,editingId=null,editingSource='custom',bankFilter={section:'all',level:'all',search:'',page:0};
let assessmentHistory=null, displayedResult=null, explicitTestLanguage=false, accountTarget=null;
function load(){try{let d={...base(),...JSON.parse(localStorage.getItem(STORE)||'{}')};if(d.bankVersion!==7){d.legacyBank={customQuestions:d.customQuestions,questionOverrides:d.questionOverrides,deletedQuestionIds:d.deletedQuestionIds,mistakes:d.mistakes,draft:d.draft};d.customQuestions=[];d.questionOverrides={};d.deletedQuestionIds=[];d.mistakes=[];d.draft=null;d.bankVersion=7;localStorage.setItem(STORE,JSON.stringify(d))}return d}catch{return {...base(),bankVersion:7}}}
function save(){try{localStorage.setItem(STORE,JSON.stringify(data))}catch{toast(translate('Сактоо мүмкүн болбоду. Браузердин бош ордун текшериңиз.','Не удалось сохранить данные. Проверьте свободное место в браузере.'))}}
window.addEventListener('ort12:history',e=>{const m=new Map(data.history.map(r=>[String(r.id),r]));for(const r of e.detail)if(!m.has(String(r.id)))m.set(String(r.id),r);data.history=[...m.values()];if(!data.draft&&(view==='home'||view==='plan'))render()});
function toast(s){let e=$('#ptToast');e.textContent=s;e.classList.add('show');setTimeout(()=>e.classList.remove('show'),2300)}
const bank=()=>[...ORT_QUESTIONS.filter(q=>!(data.deletedQuestionIds||[]).some(id=>String(id)===String(q.id))).map(q=>data.questionOverrides?.[q.id]||q),...data.customQuestions];
const eligible = () => {
 const lang = $('#ptLanguage')?.value === 'ru' ? 'ru' : 'ky';
 return window.AGARTUU_PRACTICE.apply(lang === 'ru' ? RU_QUESTIONS : ORT_QUESTIONS,lang);
};
function sectionOf(q){return q.sec||q.sectionId||'B'}
function fmt(s){return examView.clock(Math.max(0,Math.floor(s)||0));}
function goto(v){if(location.hash!=='#'+v)history.replaceState(null,'','#'+v);window.dispatchEvent(new Event('hashchange'));}
const publicViews=['home','setup','mistakes'];
function openView(v){
 displayedResult=null;
 clearInterval(tick);tick=null;
 if(v==='resume'&&data.draft){view='resume';beginClock();renderTest();return}
 view=publicViews.includes(v)?v:'setup';
 render();
}
window.addEventListener('hashchange',()=>openView(location.hash.slice(1)||'setup'));
window.addEventListener('DOMContentLoaded',()=>{
 window.AGARTUU16?.account.then(me=>{
  accountName=me.profile?.name||'';
  accountTarget=me.profile?.target ?? null;
  if(accountName&&$('#ptStudent')) $('#ptStudent').parentElement.hidden=true;
  if((me.profileId||'')!==window.ORT_PROFILE12.id){window.ORT_PROFILE12.activate(me.profileId||'');location.reload();return}
  if(me.profileId){
   syncMistakes();
   fetch('/api/account/assessment17/history',{cache:'no-store'}).then(response=>{
    if(!response.ok)throw Error();
    return response.json();
   }).then(history=>{
    assessmentHistory=history;
    if(view==='home'&&!data.draft)render();
   }).catch(()=>{});
  }
 }).catch(()=>{});
});
function render(){document.body.classList.remove('ag17-testing');if(view==='plan')plan();else if(view==='home')home();else if(view==='setup')setup();else if(view==='mistakes')mistakes();else if(view==='bank')renderBank();else if(view==='admin')admin();else if(view==='teacher')teacher();else if(view==='coach')coach()}
let resultDays = 'all';
const resultDate = row => new Date(row.completedAt || row.day);
function resultDateText(row) {
 const date = resultDate(row);
 return Number.isFinite(date.getTime()) ? window.AGARTUU_I18N.date(date) : row.date || '—';
}
function stat(label,value,detail=''){
 return `<article class="ag-result-metric"><span>${label}</span><strong>${value}</strong>${detail?'<small>'+detail+'</small>':''}</article>`;
}
function resultsChart(rows) {
 if (!rows.length) return `<p class="muted">${translate('Бул мезгилде салыштырууга жарактуу тест жок.', 'За этот период нет сопоставимых тестов.')}</p>`;
 const y = score => 160-Math.max(0,Math.min(245,score))*130/245;
 const x = i => rows.length===1 ? 241 : 39+i*405/(rows.length-1);
 const points = rows.map((row,i)=>x(i)+','+y(row.score)).join(' ');
 return `<svg class="ag-chart ag-interactive-chart" viewBox="0 0 480 185" role="group" aria-label="${translate('Баллдардын өзгөрүшү','Динамика баллов')}">
 ${[0,60,120,180,245].map(score=>`<path d="M38 ${y(score)}H447" stroke="currentColor" opacity=".14"/><text x="31" y="${y(score)+4}" text-anchor="end">${score}</text>`).join('')}
 <polyline points="${points}" fill="none" stroke="var(--ag17-link)" stroke-width="2.5"/>
 ${rows.map((row,i)=>`<g tabindex="0" role="button" data-chart-point="${esc(row.id)}" aria-label="${esc(resultDateText(row))} · ${row.score} / 245">
 <circle class="ag-chart-point-hit" cx="${x(i)}" cy="${y(row.score)}" r="10" fill="transparent"/><circle cx="${x(i)}" cy="${y(row.score)}" r="4" fill="var(--ag17-link)"/></g>`).join('')}
 </svg><output class="ag-chart-caption" id="agResultPoint" aria-live="polite">${esc(resultDateText(rows.at(-1)))} · ${rows.at(-1).score} / 245</output>`;
}
function resultTopics(exams) {
 const scores = new Map();
 for (const row of exams) for (const [i, item] of (row.items || []).entries()) {
   const topic = item.topicId || item.topic;
   if (!topic || !Array.isArray(row.answers) || !Number.isInteger(item.answer)) continue;
   const score = scores.get(topic) || {correct:0,total:0};
   score.total++;
   if (row.answers[i] === item.answer) score.correct++;
   scores.set(topic,score);
 }
 const topics = [...scores].filter(([,value])=>value.total>=3).sort(([,l],[,r])=>r.correct/r.total-l.correct/l.total);
 if (!topics.length) return '';
 const format = ([id,score])=>`<span>${esc(window.ORT_TOPICS.find(topic=>topic.id===id)?.title||id)} <b>${Math.round(100*score.correct/score.total)}%</b></span>`;
 return `<section class="card ag-result-topics"><h2>${translate('Темалар боюнча','По темам')}</h2><p>${translate('Күчтүү тема','Сильная тема')} · ${format(topics[0])}</p>
 ${topics.length>1?`<p>${translate('Көбүрөөк машыгуу керек','Требуется практика')} · ${format(topics.at(-1))}</p>`:''}</section>`;
}
function assessmentResults(history) {
 if(!history)return '';
 const link=(id)=>`assessment17.html?history=1${id?'&result='+encodeURIComponent(id):''}`;
 return `<section class="card"><h2>${translate('Сервердик сынактар','Серверные экзамены')} · ${history.total}</h2>
 ${history.items.slice(0,5).map(item=>`<div class="list-row"><a class="secondary-btn" href="${link(item.id)}">${esc(
   resultDateText({completedAt:item.date}))} · ${item.mode==='full'
   ? translate('Толук сынак','Полный экзамен') : translate('Математика I–II','Математика I–II')}</a>
   <b>${esc(item.score)} / ${esc(item.maximum)}</b></div>`).join('') || '<p class="muted">'+translate(
    'Аяктаган сынак азырынча жок.','Завершённых экзаменов пока нет.')+'</p>'}
 <a class="ag16-btn ag16-plain" href="${link()}">${translate('Сынактардын тарыхы','История экзаменов')}</a></section>`;
}
function home(){
 const history=[...data.history].sort((a,b)=>String(a.completedAt||a.day).localeCompare(String(b.completedAt||b.day)));
 const exams=history.filter(row=>['full','exam','short-exam','daily'].includes(row.mode)&&(row.maxScore??245)===245&&Number.isFinite(row.score));
 const scores=exams.map(row=>row.score);
 const period=resultDays==='all'?exams:exams.filter(row=>Date.now()-resultDate(row).getTime()<=Number(resultDays)*86400000);
 const points=(resultDays==='all'?period.slice(-36):period.slice(-30));
 const delta=period.length>1?period.at(-1).score-period[0].score:null;
 const last=history.at(-1);
 const parts=sections.map(section=>{
   const rows=period.flatMap(row=>row.breakdown||[]).filter(part=>part.id===section.id&&part.total>0);
   const total=rows.reduce((sum,part)=>sum+part.total,0),correct=rows.reduce((sum,part)=>sum+part.correct,0);
   const percent=total?Math.round(correct*100/total):null;
   return `<div class="ag-result-part"><span>${translate(section.name.replace(/^\d\. /,''),examNames[section.id])}</span><b>${percent===null?'—':percent+'%'}</b>
     <progress max="100" value="${percent??0}" aria-label="${esc(section.name)}"></progress></div>`;
 }).join('');
 const recent=history.slice(-10).reverse().map(row=>`<div class="list-row"><button class="secondary-btn" data-result-id="${esc(row.id)}">${esc(resultDateText(row))}</button>
 <b>${esc(row.score)} / ${esc(row.maxScore??245)}</b></div>`).join('');
 $('#ptMain').innerHTML=`<header class="ag-exam-intro"><div><h1>${translate('Менин жыйынтыктарым','Мои результаты')}</h1></div><button class="primary-btn" data-go="setup">${translate('Сынамык ЖРТ','Пробный ОРТ')}</button></header>
 <div class="ag-result-metrics">${stat(translate('Тесттер','Тесты'),history.length)}${stat(translate('Эң жогорку балл','Лучший балл'),scores.length?Math.max(...scores)+' / 245':'—')}
 ${stat(translate('Орточо балл','Средний балл'),scores.length?Math.round(scores.reduce((sum,n)=>sum+n,0)/scores.length)+' / 245':'—')}
 ${stat(translate('Акыркы жыйынтык','Последний результат'),last?esc(last.score)+' / '+esc(last.maxScore??245):'—')}
 ${stat(translate('Өзгөрүү','Динамика'),delta===null?'—':(delta>0?'+':'')+delta,translate('245 баллдык тесттер','Тесты по шкале 245'))}</div>
 <div class="ag-result-columns"><section class="card ag-result-graph"><h2>${translate('Баллдардын өзгөрүшү','Динамика баллов')}</h2>
 <div class="ag-result-filters" aria-label="${translate('Мезгил','Период')}">${[['7','7 күн','7 дней'],['30','30 күн','30 дней'],['all','Бардык мезгил','Всё время']].map(([value,ky,ru])=>
 `<button type="button" class="secondary-btn" aria-pressed="${resultDays===value}" data-result-days="${value}">${translate(ky,ru)}</button>`).join('')}</div>${resultsChart(points)}</section>
 <section class="card"><h2>${translate('Беш бөлүм боюнча','По пяти разделам')}</h2>${parts}</section></div>
 ${resultTopics(period)}
 <section class="card"><h2>${translate('Акыркы тесттер','Последние тесты')}</h2>${recent||'<p class="muted">'+translate('Азырынча тест жок.','Тестов пока нет.')+'</p>'}</section>
 ${assessmentResults(assessmentHistory)}`;
}
function showChartPoint(target) {
 const point=target.closest('[data-chart-point]');
 if (point&&$('#agResultPoint')) $('#agResultPoint').textContent=point.getAttribute('aria-label');
}
$('#ptMain').addEventListener('keydown',event=>{
 if(event.key==='Enter'||event.key===' ')showChartPoint(event.target);
});
$('#ptMain').addEventListener('click',event=>showChartPoint(event.target));
function plan(){const past=data.history.flatMap(r=>r.breakdown||[]);const priorities=sections.map(s=>{let rows=past.filter(r=>r.id===s.id&&r.total>0);return {...s,avg:rows.length?Math.round(rows.reduce((n,r)=>n+r.percent,0)/rows.length):null}}).sort((a,b)=>(a.avg??-1)-(b.avg??-1));$('#ptMain').innerHTML=`<div class="card"><h2>Жеке даярдануу планы</h2><p>Мурунку тесттерге негизделген сунуш (AI эмес).</p>${priorities.map((s,i)=>`<div class="list-row"><span>${i+1}. ${s.name}<br><small>${s.avg===null?'Диагностикалык тест керек':s.avg+'% орточо'}</small></span><b>${i<2?'15 мин':'5 мин'}</b></div>`).join('')}<div class="toolbar"><button class="primary-btn" data-action="adaptive">Алсыз бөлүмдөн 10 суроо</button><button class="secondary-btn" data-action="exportCSV">Excel үчүн CSV</button><button class="secondary-btn" data-action="printReport">PDF / Басып чыгаруу</button></div><p class="small muted">Бул сунуш гана; убакытты өз ыңгайыңа жараша бөл.</p></div>`;}
function exportCSV(){const cell=v=>'"'+String(v??'').replace(/^[=+@-]/,"'$&").replace(/"/g,'""')+'"';const rows=[['Дата','Окуучу','Туура','Жалпы','Пайыз','Болжолдуу балл'],...data.history.map(r=>[r.date,r.student,r.correct,r.total,r.percent,r.score])];let url=URL.createObjectURL(new Blob(['\ufeff'+rows.map(r=>r.map(cell).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'}));let a=document.createElement('a');a.href=url;a.download='ORT-results.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
const translate = (ky, ru) => window.AGARTUU16?.t(ky, ru) || ky;
const examIcons = { A: 'board', B: 'chart', C: 'logic', D: 'book', E: 'exam' };
const examNames = { A:'Сравнения',B:'Математика',C:'Аналогии и дополнение предложений',D:'Чтение и понимание',E:'Практическая грамматика' };
const sectionName = part => part ? translate(part.name.replace(/^\d+\. /,''),examNames[part.id]) : translate('Бөлүм','Раздел');
const examModes = [
 ['full','board','Толук ЖРТ','Полный ОРТ','150 суроо · 215 мүнөт','150 заданий · 215 минут'],
 ['short','exam','Кыска тест','Короткий тест','Бөлүм жана татаалдыкты тандаңыз','Выберите раздел и сложность'],
 ['practice','book','Темалар боюнча тест','Тест по темам','Теманы тандаңыз','Выберите тему']
];
const requestedMode=new URLSearchParams(location.search);
const examState = { mode: examModes.some(([mode])=>mode===requestedMode.get('mode'))?requestedMode.get('mode'):null,
 lang:document.documentElement.lang==='ru'?'ru':'ky',count:5,level:'all',section:sections.some(row=>row.id===requestedMode.get('section'))?requestedMode.get('section'):'',topic:'' };
function setup(){
 const active = data.draft;
 const { icon } = window.AG_UI;
 $('#ptMain').innerHTML=`<div class="ag-exam-center setup25"><header class="ag-exam-intro ag-hero exam21-intro">
   <div><h1>${translate('Сынамык ЖРТ','Пробный ОРТ')}</h1><p>${translate('Беш бөлүм боюнча машыгуу', 'Подготовка по пяти разделам')}</p></div>
   <a class="ag16-btn ag16-plain" href="study-guide.html#official">${translate('Расмий формат', 'Официальный формат')}</a></header>
   <fieldset class="ag-exam-mode-grid"><legend>${translate('Тест режими', 'Режим теста')}</legend>
   ${examModes.map(([value,symbol,ky,ru,detailKy,detailRu])=>`<label class="ag-exam-mode">
    <input type="radio" name="ptMode" value="${value}" ${examState.mode===value?'checked':''}>
    <span class="ag-topic-icon">${icon(symbol)}</span><strong>${translate(ky,ru)}</strong><small>${translate(detailKy,detailRu)}</small></label>`).join('')}
   <a class="ag-exam-mode" href="subject15.html#tests"><span class="ag-topic-icon">${icon('subject')}</span><strong>${translate('Предметтик тесттер','Предметные тесты')}</strong><small>${translate('8 предмет','8 предметов')}</small></a></fieldset>
   <a class="exam21-diagnostic"  href="smart-study.html#diagnostic"><span class="ag-topic-icon">${icon('chart')}</span><strong>${translate('Диагностикалык тест','Диагностический тест')}</strong></a>
   <div class="ag-exam-setup-grid" ${examState.mode?'':'hidden'}><section class="card ag-study-panel ag-exam-options">
    <h2>${translate('Тестти жөндөө', 'Настройки теста')}</h2>
    <div class="ag-exam-languages"><label for="ptLanguage">${translate('Тесттин тили', 'Язык теста')}</label>
    <select id="ptLanguage"><option value="ky">Кыргызча</option><option value="ru">Русский</option></select></div>
    <div id="ptSectionBlock"><label for="ptSection">${translate('Бөлүм','Раздел')}</label><select id="ptSection"><option value="">${translate('Аралаш тест','Смешанный тест')}</option>${sections.map(row=>`<option value="${row.id}">${sectionName(row)}</option>`).join('')}<option value="C1">${translate('Аналогия','Аналогии')}</option><option value="C2">${translate('Сүйлөмдөрдү толуктоо','Дополнение предложений')}</option></select></div>
    <div class="choice31" hidden>
     <label><input id="clock31" type="checkbox" checked> ${translate('Таймер','Таймер')}</label>
     <label><input id="shuffle31" type="checkbox" checked> ${translate('Аралаштыруу','Перемешать')}</label>
    </div>
    <div id="ptTopicBlock"><label for="ptTopic">${translate('Тема','Тема')}</label><select id="ptTopic"><option value="">${translate('Бардык темалар','Все темы')}</option>${window.ORT_TOPICS.filter(topic=>topic.id && !topic.id.startsWith('section-')).map(topic=>`<option value="${esc(topic.id)}">${esc(document.documentElement.lang==='ru' ? window.AGARTUU_TOPIC_TITLES_RU?.[topic.id] || topic.title : topic.title)}</option>`).join('')}</select></div>
    <div id="ptCountBlock"><label for="ptCount"><span id="ptCountLabel">${translate('Суроолордун саны', 'Количество заданий')}</span></label>
    <select id="ptCount">${Array.from({length:125},(_,index)=>index+1).filter(n=>n<=25||n%5===0).map(n=>`<option>${n}</option>`).join('')}</select></div>
    <div id="ptLevelBlock"><label for="ptLevel">${translate('Татаалдык', 'Сложность')}</label><select id="ptLevel">
    ${[['all','Бардык деңгээл','Все уровни'],['Жеңил','Жеңил','Лёгкий'],['Орто','Орто','Средний'],['Кыйын','Кыйын','Сложный'],['Өтө кыйын','Өтө кыйын','Повышенная сложность']].map(([value,ky,ru])=>`<option value="${value}">${translate(ky,ru)}</option>`).join('')}</select></div>
    ${accountName ? '' : `<div><label for="ptStudent">${translate('Аты (милдеттүү эмес)', 'Имя (необязательно)')}</label><input id="ptStudent" value="${esc(data.student)}"></div>`}</section>
    <aside class="card ag-study-panel">
      <h2 id="summary25"></h2>
      <small id="training25" hidden>${translate('Машыгуу варианты. Тексттердин көлөмү өзгөрүшү мүмкүн. Бул ЦООМОнун расмий жыйынтыгы эмес.','Тренировочный вариант. Объём текстов может отличаться. Результат не является официальным баллом ЦООМО.')}</small>
      <p id="ptMinutes"  role="status"></p><div id="ptBankShortage" aria-live="polite" hidden></div>
      <div id="ptStartStatus" role="status" aria-live="polite"></div>
      <button type="button" class="primary-btn" data-action="start">${translate('Тестти баштоо', 'Начать тест')}</button>
      ${active?`<div class="toolbar"><button class="secondary-btn" data-action="resume">${translate('Улантуу','Продолжить')}</button><button class="secondary-btn" data-action="discard">${translate('Сакталган тестти өчүрүү','Удалить черновик')}</button></div>`:''}
      <p class="small muted" id="ag17ExamAvailability" hidden></p><a class="ag16-btn ag16-primary" href="assessment17.html" hidden id="ag17PrivateExam">${translate('Сервердик сынак', 'Серверный экзамен')}</a>
      <small>${translate('AGARTUU машыгуу шкаласы', 'Тренировочная шкала AGARTUU')}</small></aside></div>
   <details class="exam21-rules" ${examState.mode==='full'?'':'hidden'}><summary>${translate('Толук тесттин эрежелери жана бөлүмдөрү','Правила и разделы полного теста')}</summary>
    <p>${translate('Математика эки бөлүктөн турат. Бөлүмдү аяктагандан кийин ага кайтууга болбойт. Ар бир тапшырмага бир жооп берилет.','Математика состоит из двух частей. После завершения раздела к нему нельзя вернуться. В каждом задании выбирается один ответ.')}</p>
    <div class="ag-exam-sections">${sections.map((part,i)=>`<div><strong>${sectionName(part)}</strong><small>30 ${translate('суроо','заданий')} · ${[30,60,30,60,35][i]} ${translate('мүнөт','мин')}</small></div>`).join('')}</div></details>
    ${active&&!examState.mode?`<p><button class="secondary-btn" data-action="resume">${translate('Улантуу','Продолжить')}</button></p>`:''}</div>`;
 window.AG31.counts($('#ptCount'),translate);
 $('#ptLanguage').value = examState.lang;
 $('#ptCount').value = String(examState.count);
 $('#ptLevel').value = examState.level;
 $('#ptSection').value = examState.section;
 $('#ptTopic').value = examState.topic;
 if ($('input[name=ptMode]:checked')) updateExamSetup();
 const marker = $('#ag17ExamAvailability');
 fetch('/api/assessment17/status', { cache: 'no-store' }).then(response=>response.ok?response.json():null).then(config=>{
   if (!marker.isConnected || !config?.modes) return;
   if (config.modes.full || config.modes.mathematics) $('#ag17PrivateExam').hidden = false;
   if (!config.modes.full) {
     marker.hidden = false;
     marker.textContent = translate('Толук сервердик сынак жабык банк ырасталганда ачылат.','Полный серверный экзамен откроется после проверки закрытого банка.');
   }
 }).catch(()=>{});
}
function startError({code,status}){
 if(code==='TARIFF_LIMIT')return window.AGARTUU16.tariffMessage(code);
 if(status===401)return translate('Сеанстын мөөнөтү бүттү. Аккаунтуңузга кайра кириңиз.','Сеанс истёк. Войдите снова.');
 if(status===403)return translate('Бул тестке кирүүгө уруксат жок.','Нет доступа к этому тесту.');
 if(status===409)return translate('Аккаунт же тапшырмалар өзгөрдү. Баракты жаңыртыңыз.','Аккаунт или задания изменились. Обновите страницу.');
 if(status===429)return translate('Сурам өтө көп. Бир аздан кийин кайталаңыз.','Слишком много запросов. Попробуйте чуть позже.');
 if(status===408 || status===504 || code==='TIMEOUT')return translate('Сервер убагында жооп берген жок. Кайра аракет кылыңыз.','Сервер не успел ответить. Повторите попытку.');
 if(code==='NETWORK')return translate('Сервер менен байланыш жок. Интернет байланышын текшериңиз.','Нет связи с сервером. Проверьте подключение к интернету.');
 if(status>=400 && status<500)return translate('Тесттин жөндөөлөрүн текшериңиз.','Проверьте параметры теста.');
 return translate('Сервер тестти даярдай алган жок. Кийинчерээк кайталаңыз.','Сервер не смог подготовить тест. Попробуйте позже.');
}
function updateExamSetup(){
 $('#ptStartStatus').textContent='';
 $('#ptBankShortage').hidden=true;
 const selected=$('input[name=ptMode]:checked');
 if (!selected) return;
 examState.mode=selected.value;
 $('.ag-exam-setup-grid').hidden=false;
 examState.lang = $('#ptLanguage').value;
 examState.count = Number($('#ptCount').value);
 examState.level = $('#ptLevel').value;
 examState.section = $('#ptSection').value;
 examState.topic = $('#ptTopic').value;
 const { mode, count } = examState, full = mode==='full', practice=mode==='practice';
 $('#ptCountBlock').hidden=$('#ptLevelBlock').hidden=full;
 $('#ptSectionBlock').hidden=full;
 $('#ptTopicBlock').hidden=!practice;
 $('.choice31').hidden=mode!=='short';
 const mixed=mode==='short'&&!examState.section;
 for(const opt of $('#ptCount').options){
   const n=Number(opt.value);
   opt.hidden=opt.disabled=mixed?n%5!==0:n>25;
 }
 if(mixed?count%5:count>25){$('#ptCount').value='5';return updateExamSetup()}
 for(const btn of document.querySelectorAll('.count31 button'))btn.setAttribute('aria-pressed',String(Number(btn.textContent)===count));
 $('.exam21-rules').hidden=!full;
 $('#summary25').textContent=selected.closest('label').querySelector('strong').textContent;
 $('#training25').hidden=!full;
 const scoped=!full && (examState.section || practice && examState.topic);
 $('#ptCountLabel').textContent=scoped||mixed?translate('Суроолордун саны','Количество заданий'):translate('Ар бир бөлүмдөгү суроо саны','Заданий в каждом разделе');
 const total = full ? 150 : scoped||mixed ? count : count * 5;
 const time = practice||(!full&&!$('#clock31').checked) ? translate('убакыт чектелбейт', 'без ограничения времени') :
   (full ? 215 : scoped ? count*(examState.section==='A'?1:2) : total / 5 * 9) + translate(' мүнөт',' мин');
 $('#ptMinutes').textContent = translate(`${total} суроо · ${time}${scoped?'':' · 5 бөлүм'}`,`${total} заданий · ${time}${scoped?'':' · 5 разделов'}`);
}
function startTest(items,minutes,mode='full',assignment=null,tracked=false,language=document.documentElement.lang==='ru'?'ru':'ky',shortLevel){
 data.student=accountName||$('#ptStudent')?.value.trim()||data.student||'Окуучу';
 const now=Date.now();
 if (['quick','practice','exam','short-exam'].includes(mode)) items=items.map(row=>quality.shuffleOptions(row));
 data.draft={items,answers:Array(items.length).fill(null),flags:[],index:0,seconds:minutes*60,deadline:mode==='practice'?null:now+minutes*60000,mode,started:now,assignment,language,shortLevel}; if(['exam','short-exam'].includes(data.draft.mode)){data.draft.part=0;data.draft.deadline=now+(mode==='exam'?30:items.length/5)*60000;}
 if(!tracked) exposure.remember(items);
 save();goto('resume');
}
function beginClock(){
 clearInterval(tick);
 tick=setInterval(()=>{
  if (!data.draft || data.draft.deadline===null) return;
  const left=Math.max(0,Math.ceil((data.draft.deadline-Date.now())/1000));
  const clock=$('#ptClock'), warning=$('#ptClockWarning');
  if(clock){clock.textContent=fmt(left);clock.classList.toggle('exam21-time-low',left<=60);}
  if(warning)warning.hidden=left>60;
  if(left<=0){if(isExam(data.draft))advancePart(true);else finish(true);}
 },500);
}

const isExam=d=>d&&['exam','short-exam'].includes(d.mode);const partStarts=new Proxy([], {get(_,k){let d=data.draft;return (d?.mode==='short-exam'?Array.from({length:6},(_,i)=>i*d.items.length/5):[0,30,60,90,120,150])[k]}});const partMinutes=new Proxy([], {get(_,k){let d=data.draft;let n=d?.items.length/5;return (d?.mode==='short-exam'?[n,2*n,2*n,2*n,2*n]:[30,60,30,60,35])[k]}});
function advancePart(timeout=false){let d=data.draft;if(!d)return;if(d.part>=4){finish(timeout);return}d.part++;d.index=partStarts[d.part];d.deadline=(timeout?d.deadline:Date.now())+partMinutes[d.part]*60000;save();renderTest()}
// Earlier practice drafts may carry the original figure but no computed
// diagram. Only restore markup from the locally shipped public bank.
function originalFigure(row){
 if (!row.figure||!row.id) return '';
 const bank=row.language==='ru'?window.ORT_RU72:window.ORT_BANK_V7;
 return bank?.find(item=>item.id===row.id && item.figure===row.figure)?.figure||'';
}

function renderTest(){
 let d=data.draft;if(!d)return;document.body.classList.add('ag17-testing');let i=d.index,q=d.items[i],sec=sections.find(s=>s.id===sectionOf(q));
 const answered = d.answers.filter(answer=>answer!==null).length;
 const total = d.items.length;
 const language = d.language || q.lang || q.language || (String(q.id).endsWith('-ru') ? 'ru' : examState.lang);
 const exerciseText = (ky,ru) => language === 'ru' ? ru : ky;
 const prompt = questionFormat.prompt({...q, sec:sectionOf(q)}, language);
 const headingA = q.columns?.length === 2 && !d.items.slice(0,i).some(row=>row.columns?.length===2);
 const first = isExam(d) ? partStarts[d.part] : 0;
 const last = isExam(d) ? partStarts[d.part+1] : total;
 const heading = translate('Суроолор картасы','Карта вопросов');
 const next = i === last-1
   ? isExam(d) ? translate('Бөлүмдү аяктоо','Завершить раздел') : translate('Аяктоо','Завершить')
   : translate('Кийинки →','Далее →');
 $('#ptMain').innerHTML = `<div class="pt-layout"><div class="pt-workspace"><div class="card">
   <div class="pt-meta exam21-live-header"><div><small>${translate('Сынамык ЖРТ','Пробный ОРТ')} · ${sectionName(sec)}</small>
     <div class="ag181-question-count">${translate('Суроо','Вопрос')} <b>${i+1} / ${total}</b></div></div>
     <span class="pt-clock" id="ptClock" role="timer">${d.deadline===null?translate('Машыгуу','Практика'):fmt(Math.max(0,Math.ceil((d.deadline-Date.now())/1000)))}</span></div>
   <p id="ptClockWarning" class="exam21-timer-note" role="status" hidden>${translate('Бир мүнөттөн аз убакыт калды','Осталось меньше минуты')}</p>
   <p class="exam21-progress-label">${translate('Жооп берилген','Есть ответ')} · ${answered} / ${total}</p><progress class="ag181-exam-progress" max="${total}" value="${answered}" aria-label="${translate('Жооп берилген суроолор','Вопросы с ответом')}"></progress>
   ${headingA ? `<p class="ag-comparison-instruction"><span>${exerciseText('А жана Б колонкаларындагы чоңдуктарды салыштырыңыз.','Сравните величины в колонках А и Б.')}</span><small>${questionFormat.comparisonKey(language)}</small></p>` : ''}
   ${q.passage?`<details class="ag-exam-passage"><summary>${esc(q.passageTitle||exerciseText('Текстти окуу','Открыть текст'))}</summary></details>`:''}
   <div class="pt-question ag-clean-prompt" lang="${language}" tabindex="-1" ${prompt ? '' : 'hidden'}></div>${(q.columns ? q.figure : q.diagram || originalFigure(q))||''}
   <div lang="${language}" class="pt-options${sectionOf(q)==='C'&&(q.kind==='analogy'||String(q.topicId||q.topic).startsWith('analogy'))?' ag-pairs26':''}">${q.options.map((o,j)=>`<button class="pt-option ${d.answers[i]===j?'selected':''}" aria-pressed="${d.answers[i]===j}" data-answer="${j}">${q.columns?'АБВГ'[j]:'АБВГДЕ'[j]+'. '+esc(o)}</button>`).join('')}</div>
   <div class="toolbar ag181-exam-actions" style="margin-top:18px">
     <button class="secondary-btn" data-action="prev" ${i===first?'disabled':''}>${translate('← Мурунку','← Назад')}</button>
     <button class="secondary-btn" data-ag-exam-map aria-expanded="false">${translate('Суроолор','Вопросы')}</button>
     <button class="secondary-btn ag181-exam-flag" data-action="flag" aria-pressed="${d.flags.includes(i)}" aria-label="${translate('Суроону белгилөө','Отметить вопрос')}">${d.flags.includes(i)?'★':'☆'}</button>
     <button class="primary-btn" data-action="next">${next}</button></div></div><section id="scratch13" class="scratch-panel"></section></div>
   <aside class="card" data-ag-exam-questions><div class="section-head"><h2>${heading}</h2><span class="pill">${answered} / ${total}</span></div>
   <div class="pt-numbers">${d.items.slice(first,last).map((_,n)=>{
     const j=first+n, seen=d.answers[j]!==null;
     return `<button class="pt-num ${j===i?'current':''} ${seen?'answered':''} ${d.flags.includes(j)?'flagged':''}"
       aria-label="${j+1} · ${seen?translate('Жооп берилген','Есть ответ'):translate('Жооп жок','Без ответа')}" ${j===i?'aria-current="step"':''} data-jump="${j}">${j+1}${examView.answerMark(seen,d.flags.includes(j))}</button>`;
   }).join('')}</div>
   <div class="list small" style="margin-top:15px"><div class="list-row">${translate('Жооп берилген','Есть ответ')} <b>${answered}</b></div>
   <div class="list-row">${translate('Жооп жок','Без ответа')} <b>${total-answered}</b></div></div>
   <button class="danger-btn" style="width:100%;margin-top:14px" data-action="submit">${translate('Тестти бүтүрүү','Завершить тест')}</button>
   <button class="secondary-btn" data-go="setup">${translate('Сактап чыгуу','Сохранить и выйти')}</button></aside></div>`;
 questionFormat.renderText($('.pt-question'), questionFormat.notation(prompt));
 questionFormat.mountReading($('.ag-exam-passage'), q.passage, language, readingView);
 if (q.columns?.length === 2) {
   const columns = document.createElement('div');
   columns.className = 'ag-compare';
   columns.tabIndex = -1;
   for (const [index, value] of q.columns.entries()) {
     const column = document.createElement('div');
     const heading = document.createElement('b');
     heading.textContent = translate('Колонка','Колонка') + ' ' + 'АБ'[index];
     const expression = document.createElement('span');
     questionFormat.renderText(expression, questionFormat.notation(value));
     column.append(heading, expression);
     columns.append(column);
   }
   const choices=$('.pt-options');choices.before(columns);
 }
 if (!q.columns) document.querySelectorAll('.pt-option').forEach((button, option) =>
   questionFormat.renderText(button, 'АБВГДЕ'[option]+') '+(sectionOf(q)==='B'?questionFormat.notation(q.options[option]):q.options[option])));
 window.ORTScratch13?.mount($('#scratch13'),d,save,{collapsed:['C','D','E'].includes(sec?.id),language});
}
function chooseAnswer(n){let d=data.draft;if(!d)return;d.answers[d.index]=n;save();renderTest()}
function finish(timeout=false){
 const d=data.draft;if(!d)return;clearInterval(tick);tick=null;
 const by=sections.map(s=>{let indexes=d.items.map((q,i)=>({q,i})).filter(x=>sectionOf(x.q)===s.id),correct=indexes.filter(x=>d.answers[x.i]===x.q.answer).length,percent=indexes.length?correct/indexes.length*100:0,score=indexes.length?percent/100*s.max:0;return {...s,total:indexes.length,correct,percent:Math.round(percent),score}});
 const correct=d.items.filter((q,i)=>d.answers[i]===q.answer).length,percent=Math.round(correct/d.items.length*100);
 const scale=window.AGARTUU_SMART_CORE.calculate('main',Object.fromEntries(by.map(row=>[row.id,{total:row.total,correct:row.correct,incorrect:0}])));
 const score=scale?.score ?? Math.round(by.reduce((a,x)=>a+x.score,0));
 const isMistakeTest=['mistakes','assignment','coach','practice','quick'].includes(d.mode);
 const finalScore=isMistakeTest?correct:score;
 const record={id:(globalThis.crypto?.randomUUID?.()||Date.now()+"-"+Math.random().toString(36).slice(2)),mode:d.mode,assignment:d.assignment||null,student:data.student,date:new Date().toLocaleString('ky-KG'),completedAt:new Date().toISOString(),language:d.language,elapsed:Math.max(0,Math.round((Date.now()-d.started)/1000))||0,unanswered:d.answers.filter(x=>x===null).length,day:new Date().toISOString().slice(0,10),correct,total:d.items.length,percent,score:finalScore,maxScore:isMistakeTest?d.items.length:245,breakdown:by,items:d.items.map((q,i)=>({...q,chosen:d.answers[i]})),timeout};
 const short=window.AGARTUU_SHORT213;
 if (short.short(record)) {
   record.shortLevel=d.shortLevel;
   record.shortStreak=short.longest(record);
 }
 data.history.push(record);
 updateMistakes(record);
 data.points+=correct*2+10;
 const todayKey=record.day;
 if(data.dailyTaskDay!==todayKey){data.dailyTaskDay=todayKey;data.dailyDone=false}
 if(correct>=5)data.dailyDone=true;
 const today=record.day,yesterday=new Date(Date.now()-86400000).toISOString().slice(0,10);
 if(data.lastStudy!==today){data.streak=data.lastStudy===yesterday?data.streak+1:1;data.lastStudy=today}
 if(data.history.length>=1&&!data.achievements.includes('first'))data.achievements.push('first');
 if(data.history.length>=5&&!data.achievements.includes('five'))data.achievements.push('five');
 if(percent===100&&!data.achievements.includes('perfect'))data.achievements.push('perfect');
 if(data.streak>=3&&!data.achievements.includes('streak3'))data.achievements.push('streak3');
 data.draft=null;save();
 if(location.hash==='#resume')history.replaceState(null,'','#setup');
 showResult(record);
 const celebrate=short.short(record) ? short.calculate(record,data.history)?.newRecord : percent>=80&&record.total>=5;
 if(celebrate)window.AGARTUU_MOTION?.celebrate(document.getElementById("ptMain"),"practice:"+record.id);
 window.dispatchEvent(new Event("ort12:finished"));
}
function showResult(r){
 displayedResult=r;
 document.body.classList.remove('ag17-testing');
 const short=window.AGARTUU_SHORT213;
 const personal=short.short(r) && short.calculate(r,data.history);
 const practice = ['mistakes','assignment','coach','practice','quick'].includes(r.mode);
 const mode = {exam:translate('Толук сынамык','Полный пробный тест'), 'short-exam':translate('Кыска сынамык','Короткий пробный тест'),
   quick:translate('Ыкчам тест','Быстрый тест'),practice:translate('Машыгуу','Практика'), mistakes:translate('Каталарды кайталоо','Повторение ошибок')}[r.mode]||'ОРТ';
 const shape=entry=>(entry.breakdown || []).map(row=>row.id+':'+row.total).join(';');
 const previous=data.history.filter(row=>row.id!==r.id && row.mode===r.mode && row.language===r.language &&
   row.maxScore===r.maxScore && shape(row)===shape(r) && Date.parse(row.completedAt)<Date.parse(r.completedAt))
   .sort((a,b)=>Date.parse(b.completedAt)-Date.parse(a.completedAt))[0];

 $('#ptMain').innerHTML = `<div class="card">${personal?'<div data-short-result></div>':`<div class="eyebrow">${translate('Тест жыйынтыгы','Результат теста')}</div>
   <h2>${r.timeout?translate('Убакыт аяктады','Время вышло'):translate('Тест ийгиликтүү аяктады!','Тест завершён!')}</h2>
   <p>${esc(resultDateText(r))} · ${mode}</p>`}
   ${examView.report({...r,maximum:r.maxScore??245,name:r.student,rows:r.items,previous:previous?.score,target:accountTarget,hideSummary:Boolean(personal)})}
   <div class="pt-warning" style="margin-top:15px">${practice?translate(
     'Бул машыгуу тестинин жыйынтыгы, ОРТнын 245 баллдык шкаласына кирбейт.',
     'Это результат практики, он рассчитывается вне шкалы ОРТ на 245 баллов.'
   ):translate(
     'Бул 245 баллдык машыгуу баасы. Ар бир бөлүмдүн өз максималдуу салмагы колдонулду.',
     'Это тренировочная оценка по шкале 245 баллов с учётом максимального веса каждого раздела.'
   )}</div>
   ${r.items?.length?'<section data-answer-review></section>':'<p>'+translate('Бул эски жыйынтыкта суроолор сакталган эмес.','Для этого раннего результата вопросы не сохранились.')+'</p>'}
   <div class="toolbar" style="margin-top:18px"><button class="primary-btn" data-go="setup">${translate('Жаңы тест','Новый тест')}</button>
     <button class="secondary-btn" data-go="mistakes">${translate('Каталарды кайталоо','Повторить ошибки')}</button>
     <button class="secondary-btn" data-go="home">${translate('Жыйынтыктар','Результаты')}</button></div></div>`;
 short.mount($('[data-short-result]'),r,data.history);
 const sample = r.items?.[0];
 const language = r.language || sample?.lang || sample?.language || (String(sample?.id).endsWith('-ru') ? 'ru' : document.documentElement.lang);
 window.AGARTUU_ANSWER_REVIEW.mount($('[data-answer-review]'),r.items,{language});
 examView.mountVideos($('#ptMain'),language);

}
let syncingMistakes=false, syncAgain=false;
let knownQuestions;
function questionsById(){
 return knownQuestions ||= new Map([...ORT_QUESTIONS,...RU_QUESTIONS].map(question=>[String(question.id),question]));
}
function queueMistake(question,status,at){
 const id=String(question.id);
 if(questionsById().has(id)){
  const chosen=Number.isInteger(question.chosen)&&question.chosen>=0&&question.chosen<questionsById().get(id).options.length?question.chosen:null;
  data.mistakeSync[id]={id,status,chosen,at};
 }
}
function moveMistake(question,status,at=Date.now()){
 const id=String(question.id);
 data.mistakes=data.mistakes.filter(item=>String(item.id)!==id);
 data.mistakesArchive=data.mistakesArchive.filter(item=>String(item.id)!==id);
 (status==='mastered'?data.mistakesArchive:data.mistakes).push({...question,mistakeAt:at});
 queueMistake(question,status,at);
}
function updateMistakes(record){
 const at=Date.parse(record.completedAt);
 for(const question of record.items){
  if(question.chosen!==question.answer)moveMistake(question,'review',at);
  else if(record.mode==='mistakes'){
   const prior=data.mistakes.find(item=>String(item.id)===String(question.id));
   if(prior)moveMistake(prior,'mastered',at);
  }
 }
 syncMistakes();
}
function mergeMistakes(items){
 const combined={...items,...data.mistakeSync};
 const known=questionsById();
 const local=new Map([...data.mistakes,...data.mistakesArchive].map(question=>[String(question.id),question]));
 data.mistakes=data.mistakes.filter(question=>!Object.hasOwn(combined,String(question.id)));
 data.mistakesArchive=data.mistakesArchive.filter(question=>!Object.hasOwn(combined,String(question.id)));
 for(const [id,entry] of Object.entries(combined)){
  const row=local.get(id)||known.get(id);
  if(!row)continue;
  (entry.status==='mastered'?data.mistakesArchive:data.mistakes).push({...row,chosen:entry.chosen,mistakeAt:entry.at});
 }
}
async function syncMistakes(){
 const profileId=window.ORT_PROFILE12.id;
 if(!profileId||!navigator.onLine)return;
 if(syncingMistakes){syncAgain=true;return;}
 syncingMistakes=true;
 try{
  const api=window.ORT_SYNC12?.api;
  if(!api)return;
  if(!data.mistakesMigrated17){
   for(const [rows,status] of [[data.mistakes,'review'],[data.mistakesArchive,'mastered']])for(const row of rows){
    const id=String(row.id);
    if(!Object.hasOwn(data.mistakeSync,id))queueMistake(row,status,row.mistakeAt||0);
   }
   data.mistakesMigrated17=true;
   save();
  }
  const pending=Object.values(data.mistakeSync);
  let latest;
  for(let i=0;i<pending.length;i+=100){
   const batch=pending.slice(i,i+100);
   latest=await api('mistakes',{profileId,items:batch});
   if(window.ORT_PROFILE12.id!==profileId)return;
   for(const op of batch)if(data.mistakeSync[op.id]===op)delete data.mistakeSync[op.id];
   save();
  }
  latest ||= await api('mistakes');
  if(window.ORT_PROFILE12.id!==profileId)return;
  mergeMistakes(latest.items);
  save();
  if(view==='mistakes'&&!document.body.classList.contains('ag17-testing'))mistakes();
 }catch{ /* Keep the account-scoped queue for reconnect. */ }
 finally{
  syncingMistakes=false;
  if(syncAgain){syncAgain=false;syncMistakes();}
 }
}
window.addEventListener('online',syncMistakes);
function mistakes(){
 const active=data.mistakes, archive=data.mistakesArchive;
 const topicName=id=>window.ORT_TOPICS.find(topic=>topic.id===id)?.title||'Башка тема';
 const block=(rows,archived)=>sections.map(section=>{
  const groups=new Map();
  for(const row of rows.filter(question=>sectionOf(question)===section.id)){
   const label=topicName(row.topicId);
   if(!groups.has(label))groups.set(label,[]);
   groups.get(label).push(row);
  }
  return groups.size?`<details><summary>${section.name} · ${Array.from(groups.values()).reduce((n,items)=>n+items.length,0)}</summary>${[...groups].map(([label,items])=>`<h3>${esc(label)}</h3>${items.map(row=>`<details class="pt-review ag-mistake-item" data-mistake-id="${esc(row.id)}"><summary>${esc(row.question)}</summary></details>`).join('')}`).join('')}</details>`:'';
 }).join('');
 $('#ptMain').innerHTML=`<div class="card ag-study-panel"><h1>${translate('Каталарым','Мои ошибки')}</h1>
 <div class="ag-mistake-stats"><div><strong>${active.length+archive.length}</strong>${translate('Жалпы','Всего')}</div>
 <div><strong>${active.length}</strong>${translate('Кайталоо','К повторению')}</div>
 <div><strong>${archive.length}</strong>${translate('Өздөштүрүлгөн','Освоено')}</div></div>${active.length?'<button class="primary-btn" data-action="retryMistakes">Каталар боюнча машыгуу</button>':''}${block(active,false)}${archive.length?`<h2>Өздөштүрүлгөн</h2>${block(archive,true)}`:''}</div>`;
 const byId = new Map([...active,...archive].map(row=>[String(row.id),row]));
 for (const card of document.querySelectorAll('[data-mistake-id]')) card.addEventListener('toggle',()=>{
  if (!card.open || card.querySelector('.ag-review-body')) return;
  const row=byId.get(card.dataset.mistakeId);
  const body=document.createElement('div');
  body.className='ag-review-body';
  const language=row.lang || row.language || (String(row.id).endsWith('-ru') ? 'ru' : document.documentElement.lang);
  window.AGARTUU_ANSWER_REVIEW.details(body,row,{language});
  if (active.includes(row) && !window.AGARTUU_PRACTICE.isArchived(language,row.id)) {
   const retry=document.createElement('button');
   retry.className='secondary-btn';
   retry.type='button';
   retry.dataset.retryMistake=String(row.id);
   retry.textContent=translate('Ушул суроону кайра чыгаруу','Решить это задание ещё раз');
   body.append(retry);
  }
  card.append(body);
 });
}

function renderBank(){
 const matched=bank().filter(q=>(bankFilter.section==='all'||sectionOf(q)===bankFilter.section)&&(bankFilter.level==='all'||q.level===bankFilter.level)&&[q.question,q.category,q.source,(q.columns||[]).join(' ')].join(' ').toLowerCase().includes(bankFilter.search));
 const maxPage=Math.max(0,Math.ceil(matched.length/50)-1);bankFilter.page=Math.min(maxPage,Math.max(0,bankFilter.page));const arr=matched.slice(bankFilter.page*50,(bankFilter.page+1)*50);
 $('#ptMain').innerHTML=`<div class="card"><div class="section-head"><div><h2>Суроолор банкы</h2><p>${bank().length} суроо · 4–5 вариант</p></div><span class="pill">Банк</span></div><div class="toolbar"><input class="field" id="bankSearch" placeholder="Суроо издөө..." value="${esc(bankFilter.search)}" style="max-width:280px"><select id="bankSection" style="max-width:230px"><option value="all">Бардык бөлүмдөр</option>${sections.map(s=>`<option value="${s.id}" ${bankFilter.section===s.id?'selected':''}>${s.name}</option>`).join('')}</select><select id="bankLevel" style="max-width:160px"><option value="all">Бардык деңгээл</option><option ${bankFilter.level==='Жеңил'?'selected':''}>Жеңил</option><option ${bankFilter.level==='Орто'?'selected':''}>Орто</option><option ${bankFilter.level==='Кыйын'?'selected':''}>Кыйын</option></select></div><div class="table-wrap"><table class="pt-table"><thead><tr><th>№</th><th>Бөлүм / тема</th><th>Суроо</th><th>Деңгээл</th><th></th></tr></thead><tbody>${arr.map((q,i)=>`<tr><td>${bankFilter.page*50+i+1}</td><td>${esc(q.category||sections.find(s=>s.id===sectionOf(q))?.name||'')}</td><td>${esc(q.question).slice(0,130)}</td><td>${esc(q.level||'Орто')}</td><td><button class="secondary-btn" data-show-q="${esc(q.id)}">Көрүү</button> <a href="account.html?question=${encodeURIComponent(q.id)}#feedback">Ката билдирүү</a></td></tr>`).join('')||'<tr><td colspan="5">Суроо табылган жок.</td></tr>'}</tbody></table></div><p class="small muted">Автордук суроолор: булактар формат жана тема үчүн көрсөтүлгөн.</p><div class="toolbar"><button class="secondary-btn" data-action="bankPrev" ${bankFilter.page===0?'disabled':''}>←</button><span>${matched.length} табылды · ${bankFilter.page+1}/${maxPage+1}</span><button class="secondary-btn" data-action="bankNext" ${bankFilter.page===maxPage?'disabled':''}>→</button></div></div>`;
}
function admin(){
 $('#ptMain').innerHTML=`<div class="pt-grid"><div class="card"><h2>${editingId?'Суроону өзгөртүү':'Жаңы суроо кошуу'}</h2><p class="small muted">Бул жерде кошулган суроолор ушул браузердин өзүндө сакталат.</p><div class="pt-form"><div><label>БӨЛҮМ</label><select id="aSection">${sections.map(s=>`<option value="${s.id}">${s.name}</option>`).join('')}</select></div><div><label>ДЕҢГЭЭЛ</label><select id="aLevel"><option>Жеңил</option><option selected>Орто</option><option>Кыйын</option><option>Өтө кыйын</option></select></div><div class="full"><label>СУРОО (колонка үчүн: шарт)</label><textarea class="field" id="aQuestion" rows="3" placeholder="Суроонун текстин киргиз"></textarea></div>${[0,1,2,3,4].map(i=>`<div><label>${'АБВГДЕ'[i]} ВАРИАНТЫ</label><input class="field" id="aOpt${i}"></div>`).join('')}<div><label>ТУУРА ЖООП</label><select id="aAnswer"><option value="0">А</option><option value="1">Б</option><option value="2">В</option><option value="3">Г</option><option value="4">Д</option></select></div><div class="full"><label>ТҮШҮНДҮРМӨ</label><textarea class="field" id="aExplanation" rows="2"></textarea></div></div><div class="toolbar" style="margin-top:15px"><button class="primary-btn" data-action="saveQuestion">${editingId?'Өзгөртүүнү сактоо':'Суроону кошуу'}</button><button class="secondary-btn" data-action="clearForm">Тазалоо</button></div></div><div class="card"><h2>Админ маалыматы</h2><div class="pt-warning">Бул — браузердеги жергиликтүү админ куралы. Сервердик аккаунт, роль жана коопсуз авторизация азырынча кошулган эмес. Ошондуктан бул панель интернеттеги көп колдонуучулуу админ системасы болуп эсептелбейт.</div><div class="list" style="margin-top:15px"><div class="list-row">Негизги банк <b>${ORT_QUESTIONS.length}</b></div><div class="list-row">Өзүң кошкон суроолор <b>${data.customQuestions.length}</b></div><div class="list-row">Бардык суроолор <b>${bank().length}</b></div></div></div></div>
 <div class="card" style="margin-top:16px"><div class="section-head"><h2>Суроолорду башкаруу</h2><span class="pill">${bank().length} жеткиликтүү</span></div><input class="field" id="adminSearch" placeholder="Суроону издөө..." style="max-width:360px"><div class="table-wrap"><table class="pt-table"><thead><tr><th>ID</th><th>Бөлүм</th><th>Суроо</th><th>Булак</th><th>Аракет</th></tr></thead><tbody id="adminQuestionRows"></tbody></table></div></div>`;
 if(editingId){let q=bank().find(x=>String(x.id)===String(editingId));if(q){$('#aSection').value=sectionOf(q);$('#aLevel').value=q.level;$('#aQuestion').value=q.question;q.options.forEach((o,i)=>$('#aOpt'+i).value=o);$('#aAnswer').value=q.answer;$('#aExplanation').value=q.explanation||''}}
 renderAdminRows();
}
function renderAdminRows(){
 const term=($('#adminSearch')?.value||'').toLowerCase();
 const rows=bank().filter(q=>String(q.question).toLowerCase().includes(term)).slice(0,100);
 const el=$('#adminQuestionRows');if(!el)return;
 el.innerHTML=rows.map(q=>`<tr><td>${esc(q.id)}</td><td>${sections.find(s=>s.id===sectionOf(q))?.name||''}</td><td>${esc(q.question).slice(0,100)}</td><td>${String(q.id).startsWith('custom-')?'Өзүң кошкон':(data.questionOverrides?.[q.id]?'Өзгөртүлгөн':'Негизги банк')}</td><td><button class="secondary-btn" data-edit-q="${esc(q.id)}">Өзгөртүү</button> <button class="danger-btn" data-delete-q="${esc(q.id)}">Өчүрүү</button></td></tr>`).join('')||'<tr><td colspan="5">Суроо табылган жок.</td></tr>';
}
function clearForm(){editingId=null;editingSource='custom';render()}
function saveQuestion(){
 const question=$('#aQuestion').value.trim(),options=[0,1,2,3,4].map(i=>$('#aOpt'+i).value.trim()).slice(0,$('#aSection').value==='B'?5:4);
 if(!question||options.some(x=>!x)||+$('#aAnswer').value>=options.length){toast('Суроону, тиешелүү 4 же 5 вариантты жана туура жоопту толтур.');return}
 const previous=bank().find(x=>String(x.id)===String(editingId)); const q={...previous,id:editingId||('custom-'+Date.now()),sec:$('#aSection').value,category:sections.find(s=>s.id===$('#aSection').value).name,level:$('#aLevel').value,question,options,answer:+$('#aAnswer').value,explanation:$('#aExplanation').value.trim()};
 if(editingId){if(editingSource==='custom'){let i=data.customQuestions.findIndex(x=>String(x.id)===String(editingId));if(i>=0)data.customQuestions[i]=q}else{q.id=+editingId;data.questionOverrides=data.questionOverrides||{};data.questionOverrides[editingId]=q}}else data.customQuestions.push(q);
 editingId=null;editingSource='custom';save();toast('Суроо сакталды.');render();
}

function teacher(){
 const groups=data.teacherGroups||[];
 $('#ptMain').innerHTML=`<div class="pt-grid"><div class="card"><h2>Мугалимдин кабинети</h2><p class="small muted">Жергиликтүү группалар жана тапшырмалар. Бул булуттагы жалпы класс эмес.</p><label>Группанын аты</label><input class="field" id="groupName" maxlength="80"><button class="primary-btn" data-action="groupAdd">Группа ачуу</button>${groups.map(g=>`<div class="pt-review"><b>${esc(g.name)}</b><p>${g.students.length} окуучу</p><div>${g.students.map(n=>`<div>${esc(n)}</div>`).join('')}</div><button class="secondary-btn" data-group-add="${esc(g.id)}">Окуучу кошуу</button></div>`).join('')}</div><div class="card"><h2>Үй тапшырма түзүү</h2><label>Тапшырманын аты</label><input class="field" id="assignmentTitle" maxlength="100" value="Үй тапшырма"><label>Группа</label><select id="assignmentGroup"><option value="">Бардыгы</option>${groups.map(g=>`<option value="${esc(g.id)}">${esc(g.name)}</option>`).join('')}</select><label>Бөлүм</label><select id="assignmentSec">${sections.map(s=>`<option value="${s.id}">${esc(s.name)}</option>`).join('')}</select><label>Суроолор</label><select id="assignmentCount">${[5,10,15,20,25,30].map(n=>`<option>${n}</option>`).join('')}</select><button class="primary-btn" data-action="assignmentExport">Тапшырманы JSON кылып жүктөө</button><hr><h3>Окуучу үчүн</h3><p>Мугалимден келген тапшырманы ушул жерден ач. Жыйынтык жеке тарыхка сакталат.</p><input type="file" id="assignmentFile" accept=".json,application/json"><button class="secondary-btn" data-action="assignmentImport">Тапшырманы баштоо</button><button class="secondary-btn" data-action="exportCSV">Жыйынтыктар (CSV)</button></div></div>`;
}
function downloadJSON(name,obj){let u=URL.createObjectURL(new Blob([JSON.stringify(obj,null,2)],{type:'application/json'}));let a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)}
function coach(){const topics=window.ORT_buildBank(window).topics;$('#ptMain').innerHTML=`<div class="card"><h2>Түшүндүрмөчү машыктыруучу</h2><p class="small muted">AI эмес: суроолордун даяр текшериле турган түшүндүрмөлөрү. Тема тандап машык.</p><label>Тема</label><select id="coachTopic">${topics.map(t=>`<option value="${esc(t.id)}">${esc(t.title)} (${bank().filter(q=>q.topicId===t.id).length})</option>`).join('')}</select><div class="toolbar"><button class="primary-btn" data-action="coachStart">10 суроо менен машыгуу</button><a class="secondary-btn" href="topics.html">Теория жана формулалар</a></div><p>Тест аяктаганда туура жооп жана чыгарылыш көрсөтүлөт.</p></div>`;}

$('#ptMain').addEventListener('click',async e=>{
 let b=e.target.closest('button');if(!b||b.hasAttribute('data-ag-exam-map'))return;
 if(b.dataset.resultDays){resultDays=b.dataset.resultDays;home();document.querySelector('[data-result-days][aria-pressed=true]')?.focus();return;}
 if(b.dataset.resultId){const row=data.history.find(item=>String(item.id)===b.dataset.resultId);if(row)showResult(row);return;}
 if(b.dataset.groupAdd){let g=(data.teacherGroups||[]).find(x=>x.id===b.dataset.groupAdd);let n=prompt('Окуучунун аты же псевдоними');if(g&&n?.trim()&&n.length<=80&&!g.students.includes(n.trim())){g.students.push(n.trim());save();teacher()}return}
 if(b.dataset.go){goto(b.dataset.go);return}
 if(b.dataset.answer!==undefined){chooseAnswer(+b.dataset.answer);return}
 if(b.dataset.jump!==undefined){let j=+b.dataset.jump;if(isExam(data.draft)&&(j<partStarts[data.draft.part]||j>=partStarts[data.draft.part+1]))return;data.draft.index=j;save();renderTest();($('.pt-question:not([hidden])') || $('.ag-compare'))?.focus();return}
 if(b.dataset.showQ){let q=bank().find(x=>String(x.id)===b.dataset.showQ);if(q)alert(`${q.question}\n${q.columns?q.columns.join(' | '):''}\n\n${q.options.map((x,i)=>'АБВГДЕ'[i]+'. '+x).join('\n')}\n\nТуура жооп: ${'АБВГДЕ'[q.answer]}\n${q.explanation||''}\n${q.source||''}`);return}
 if(b.dataset.editQ){editingId=b.dataset.editQ;editingSource=String(editingId).startsWith('custom-')?'custom':'base';goto('admin');return}
 if(b.dataset.deleteQ){if(confirm('Бул суроону өчүрөсүзбү?')){if(String(b.dataset.deleteQ).startsWith('custom-'))data.customQuestions=data.customQuestions.filter(q=>String(q.id)!==b.dataset.deleteQ);else{data.deletedQuestionIds=data.deletedQuestionIds||[];if(!data.deletedQuestionIds.includes(b.dataset.deleteQ))data.deletedQuestionIds.push(b.dataset.deleteQ);delete data.questionOverrides[b.dataset.deleteQ]}save();render()}return}
 if(b.dataset.retryMistake){const question=data.mistakes.find(row=>String(row.id)===b.dataset.retryMistake);if(question&&!['ky','ru'].some(lang=>window.AGARTUU_PRACTICE.isArchived(lang,question.id))&&(!data.draft||confirm(translate('Сакталган тестти алмаштырасызбы?','Заменить сохранённый тест?'))))startTest([question],10,'mistakes');return}
 switch(b.dataset.action){
 case'bankPrev':bankFilter.page--;renderBank();break;
 case'bankNext':bankFilter.page++;renderBank();break;
 case'groupAdd':{let n=$('#groupName').value.trim();if(!n)return;data.teacherGroups=data.teacherGroups||[];data.teacherGroups.push({id:String(Date.now()),name:n,students:[]});save();teacher();break;}
 case'assignmentExport':{let n=+$('#assignmentCount').value,sec=$('#assignmentSec').value,title=$('#assignmentTitle').value.trim();if(!title)return;let pool=window.AGARTUU_PRACTICE.apply(ORT_QUESTIONS,'ky').filter(q=>q.sec===sec);let items=sec==='D'?quality.reading(pool,n):quality.select(pool,n);if(items.length!==n){toast('Суроо жетишсиз');return}let group=(data.teacherGroups||[]).find(g=>g.id===$('#assignmentGroup').value);downloadJSON('ORT-assignment.json',{schema:'ORT-ASSIGNMENT-1',title,group:group?.name||'',ids:items.map(q=>q.id),minutes:n*(sec==='A'?1:2)});break;}
 case'assignmentImport':{try{let f=$('#assignmentFile').files[0];if(!f||f.size>50000)throw Error('JSON файлды танда');let a=JSON.parse(await f.text());if(a.schema!=='ORT-ASSIGNMENT-1'||typeof a.title!=='string'||a.title.length>100||!Array.isArray(a.ids)||a.ids.length<1||a.ids.length>30||new Set(a.ids).size!==a.ids.length||!Number.isInteger(a.minutes)||a.minutes<1||a.minutes>120)throw Error('Тапшырма туура эмес');await window.AGARTUU_PRACTICE.ready('ky');let rows=window.AGARTUU_PRACTICE.apply(ORT_QUESTIONS,'ky');let items=a.ids.map(id=>rows.find(q=>q.id===id));if(items.some(q=>!q))throw Error('Бул версияда айрым суроолор жок');if(data.draft&&!confirm(translate('Сакталган тестти алмаштырасызбы?','Заменить сохранённый тест?')))return;startTest(items,a.minutes,'assignment',{title:a.title});}catch(e){toast(e.message)}break;}
 case'coachStart':{let pool=window.AGARTUU_PRACTICE.apply(bank(),'ky').filter(q=>q.topicId===$('#coachTopic').value);if(!pool.length){toast('Бул темада суроо жок');return}if(data.draft&&!confirm(translate('Сакталган тестти алмаштырасызбы?','Заменить сохранённый тест?')))return;let items=quality.select(pool,10,{topicMode:true,exposures:exposure.counts(),seen:exposure.recent()});try { await window.AGARTUU16.reservePractice('coach',items.length); } catch(error) { toast(error.message); break; } startTest(items,20,'coach');break;}

 case'exportCSV':exportCSV();break;
 case'printReport':{goto('home');window.print();break;}
 case'adaptive':{const past=data.history.flatMap(r=>r.breakdown||[]);const weakest=sections.slice().sort((a,b)=>{let avg=s=>{let p=past.filter(r=>r.id===s.id&&r.total>0);return p.length?p.reduce((n,r)=>n+r.percent,0)/p.length:-1};return avg(a)-avg(b)})[0];const items=quality.select(window.AGARTUU_PRACTICE.apply(ORT_QUESTIONS,'ky').filter(q=>q.sec===weakest.id),10,{exposures:exposure.counts(),seen:exposure.recent()});if(items.length){try { await window.AGARTUU16.reservePractice('errors',items.length); } catch(error) { toast(error.message); break; } startTest(items,20,'mistakes');}break;}
 case'start':{
 if(b.disabled)return;
 const selection=$('#ptLanguage');
 if(!selection?.isConnected)return;
 const language = selection.value === 'ru' ? 'ru' : 'ky';
 const full = examState.mode === 'full';
 const practice = examState.mode === 'practice';
 const part=full?'':examState.section;
 const verbal=part==='C1'||part==='C2';
 const mixed=!full&&!practice&&!part;
 const untimed=!full&&!practice&&!$('#clock31').checked;
 const randomize=!full&&!practice&&$('#shuffle31').checked;
 const count = full ? 30 : Number($('#ptCount').value)/(mixed?5:1);
 const level = full ? 'all' : $('#ptLevel').value;
 const section=verbal?'C':part;
 const topic=practice?examState.topic:'';
 const scoped=Boolean(section || topic);
 const target=scoped?count:count*5;
 if(data.draft && !confirm(translate('Сакталган тесттин ордуна жаңы тестпи?','Начать новый тест вместо сохранённого?')))return;
 const status=$('#ptStartStatus'), label=b.textContent;
 const controls=[...$('.ag-exam-center').querySelectorAll('select:enabled,input:enabled,button:enabled')];
 controls.forEach(el=>el.disabled=true);
 $('#ptBankShortage').hidden=true;
 b.setAttribute('aria-busy','true');
 status.textContent='';
 b.textContent=translate('Тест даярдалууда…','Готовим тест…');
 let remote;
 try {
   if(verbal)await exposure.ready();
   else remote=await exposure.build({language,count,level,full,section,topic,kind:full?'full':practice?'practice':'short'});
   if(!remote)await window.AGARTUU_PRACTICE.ready(language);
 } catch (error) {
   status.textContent=startError(error);
   return;
 } finally {
   controls.forEach(el=>el.disabled=false);
   b.removeAttribute('aria-busy');
   b.textContent=label;
 }
 if(!selection.isConnected)return;
 const pool=remote ? null : verbal?window.AG31.verbal(eligible(),part,quality):eligible();
 const counts=exposure.counts();
 const rotationHistory=(language==='ru'?RU_QUESTIONS:ORT_QUESTIONS).filter(row=>Object.hasOwn(counts,quality.canonical(row)));
 const preferences={exposures:counts,seen:exposure.recent(),language,section,topic,level,rotationHistory,
   targetLevel:!full && level==='all' ? quality.mathReadiness(data.history) : undefined};
 const picked=remote ? {selected:remote.items,available:remote.available} : scoped ? {selected:quality.scoped(pool,count,preferences)} : quality.mock(pool,count,{...preferences,full});
 const {selected,available=[picked.selected.length]}=picked;
 const shortage = $('#ptBankShortage');
 shortage.hidden = selected.length === target;
 if (!shortage.hidden) {
   shortage.replaceChildren(document.createTextNode(translate('Жеткиликтүү суроолор · ', 'Доступные задания · ') +
     (scoped?String(available[0]):available.map((value,index) => sections[index].id + ' ' + value).join(' · '))));
   const maxShort = full ? Math.min(25, ...available.filter((_value,index)=>sections[index].id!=='D')) : Math.min(count-1,...available);
   const shorter = remote ? remote.shorter : Array.from({ length: Math.max(0,maxShort) }, (_,index) => maxShort-index).find(size =>
     scoped?quality.scoped(pool,size,preferences).length===size:quality.mock(pool,size,{...preferences,level:full?'all':level}).selected.length === size*5);
   if (shorter&&(!(full||mixed)||shorter<=25)) {
     const button = document.createElement('button');
     button.type = 'button';
     button.className = 'secondary-btn';
     button.textContent = translate('Суроолордун саны · ', 'Количество заданий · ') + (scoped?shorter:shorter*5);
     button.onclick = () => {
       if (full) $('input[name=ptMode][value="short"]').checked = true;
       $('#ptCount').value = String((full||mixed)?shorter*5:shorter);
       if (full) $('#ptLevel').value = 'all';
       updateExamSetup();
       $('[data-action=start]').click();
     };
     shortage.append(' ',button);
   }
   return;
 }
 const ordered=randomize?window.AG31.shortOrder(selected,mixed&&!untimed?count:0):selected;
 startTest(ordered,full?215:scoped?count*(section==='A'?1:2):count*9,
   full?'exam':practice||untimed?'practice':scoped?'quick':'short-exam',null,Boolean(remote),language,level);
 break}

 case'resume':if(data.draft)goto('resume');break;
 case'discard':if(confirm(translate('Сакталган тест өчүрүлсүнбү?','Удалить сохранённый тест?'))){data.draft=null;save();render()}break;
 case'prev':if(data.draft.index>(isExam(data.draft)?partStarts[data.draft.part]:0)){data.draft.index--;save();renderTest();($('.pt-question:not([hidden])') || $('.ag-compare'))?.focus()}break;
 case'next':if(isExam(data.draft)&&data.draft.index===partStarts[data.draft.part+1]-1){if(confirm(translate('Бөлүмдү аяктайсызбы? Кайра кайтууга болбойт.','Завершить раздел? Вернуться к нему уже нельзя.')))advancePart();break}if(data.draft.index===data.draft.items.length-1){let unanswered=data.draft.answers.filter(x=>x===null).length;if(!confirm(translate(`${unanswered} суроо жоопсуз. Тестти бүтүрөсүзбү?`, `Без ответа: ${unanswered}. Завершить тест?`)))return;finish(false)}else{data.draft.index++;save();renderTest();($('.pt-question:not([hidden])') || $('.ag-compare'))?.focus()}break;
 case'flag':{let i=data.draft.index,arr=data.draft.flags;data.draft.flags=arr.includes(i)?arr.filter(x=>x!==i):[...arr,i];save();renderTest();break}
 case'submit':{let u=data.draft.answers.filter(x=>x===null).length;if(!confirm(translate(`Тестти бүтүрөсүзбү? Жоопсуз суроо: ${u}.`, `Завершить тест? Без ответа: ${u}.`)))return;finish(false);break}
 case'retryMistakes':{if(data.draft&&!confirm(translate('Сакталган тестти алмаштырасызбы?','Заменить сохранённый тест?')))return;let items=data.mistakes.filter(q=>!window.AGARTUU_PRACTICE.isArchived('ky',q.id)&&!window.AGARTUU_PRACTICE.isArchived('ru',q.id)).map(q=>{let x=bank().find(b=>String(b.id)===String(q.id));return x||q});if(!items.length){toast(translate('Машыгууга активдүү суроо калган жок.','Для тренировки нет активных вопросов.'));return}try { await window.AGARTUU16.reservePractice('errors',items.length); } catch(error) { toast(error.message); break; } startTest(items,Math.max(10,Math.ceil(items.length*1.2)),'mistakes');break}
 case'rename':{let n=prompt('Окуучунун аты:',data.student);if(n&&n.trim()){data.student=n.trim();save();render()}break}
 case'saveQuestion':saveQuestion();break;
 case'clearForm':clearForm();break;
 }
});
$('#ptMain').addEventListener('input',e=>{if(e.target.id==='bankSearch'){bankFilter.search=e.target.value.toLowerCase();bankFilter.page=0;renderBank();let x=$('#bankSearch');x.focus();x.setSelectionRange(x.value.length,x.value.length)}if(e.target.id==='adminSearch'){renderAdminRows()}});
$('#ptMain').addEventListener('change',e=>{if(e.target.id==='ptLanguage')explicitTestLanguage=true;if(['ptCount','ptLanguage','ptLevel','ptSection','ptTopic','clock31'].includes(e.target.id)||e.target.name==='ptMode')updateExamSetup();if(e.target.id==='bankSection'){bankFilter.section=e.target.value;bankFilter.page=0;renderBank()}if(e.target.id==='bankLevel'){bankFilter.level=e.target.value;bankFilter.page=0;renderBank()}});
function boot(){
 save();
 if(data.draft){let d=data.draft;d.answers=d.answers||Array(d.items.length).fill(null);d.flags=d.flags||[]}
 openView(location.hash.slice(1)||'setup');
 if(data.draft&&view!=='resume'){const resume=document.createElement('div');resume.className='pt-warning';resume.style.marginBottom='12px';resume.textContent=translate('Сакталган тест бар. «Сынамык ЖРТ» бөлүмүнөн уланта аласыз.','Есть сохранённый тест. Продолжите его в разделе «Пробный ОРТ».');$('#ptMain').prepend(resume)}
}
boot();
window.addEventListener('ag:language', () => {
 if(!explicitTestLanguage) examState.lang=window.AGARTUU_I18N.language;
 if(document.body.classList.contains('ag17-testing')) renderTest();
 else if(displayedResult) showResult(displayedResult);
 else render();
});
})();
