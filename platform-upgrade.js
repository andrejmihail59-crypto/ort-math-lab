(() => {
'use strict';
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
const base=()=>({student:'Окуучу',history:[],mistakes:[],mistakesArchive:[],mistakeSync:{},customQuestions:[],questionOverrides:{},deletedQuestionIds:[],draft:null,streak:0,lastStudy:'',dailyDone:false,dailyTaskDay:'',achievements:[],points:0,theme:'light'});
let accountName='',data=load(),view='home',tick=null,editingId=null,editingSource='custom',bankFilter={section:'all',level:'all',search:'',page:0};
function load(){try{let d={...base(),...JSON.parse(localStorage.getItem(STORE)||'{}')};if(d.bankVersion!==7){d.legacyBank={customQuestions:d.customQuestions,questionOverrides:d.questionOverrides,deletedQuestionIds:d.deletedQuestionIds,mistakes:d.mistakes,draft:d.draft};d.customQuestions=[];d.questionOverrides={};d.deletedQuestionIds=[];d.mistakes=[];d.draft=null;d.bankVersion=7;localStorage.setItem(STORE,JSON.stringify(d))}return d}catch{return {...base(),bankVersion:7}}}
function save(){try{localStorage.setItem(STORE,JSON.stringify(data))}catch{toast('Сактоо мүмкүн болбоду. Браузердин бош ордун текшериңиз.')}}
window.addEventListener('ort12:history',e=>{const m=new Map(data.history.map(r=>[String(r.id),r]));for(const r of e.detail)if(!m.has(String(r.id)))m.set(String(r.id),r);data.history=[...m.values()];if(!data.draft&&(view==='home'||view==='plan'))render()});
function toast(s){let e=$('#ptToast');e.textContent=s;e.classList.add('show');setTimeout(()=>e.classList.remove('show'),2300)}
const bank=()=>[...ORT_QUESTIONS.filter(q=>!(data.deletedQuestionIds||[]).some(id=>String(id)===String(q.id))).map(q=>data.questionOverrides?.[q.id]||q),...data.customQuestions];
const eligible = () => {
 const lang = $('#ptLanguage')?.value === 'ru' ? 'ru' : 'ky';
 return (lang === 'ru' ? RU_QUESTIONS : bank()).filter(q => !window.AGARTUU_LEGACY_ARCHIVE(lang, q.id));
};
function sectionOf(q){return q.sec||q.sectionId||'B'}
function fmt(s){s=Math.max(0,s|0);return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')}
function goto(v){if(location.hash!=='#'+v)history.replaceState(null,'','#'+v);window.dispatchEvent(new Event('hashchange'));}
const publicViews=['home','setup','mistakes'];
function openView(v){
 clearInterval(tick);tick=null;
 if(v==='resume'&&data.draft){view='resume';beginClock();renderTest();return}
 view=publicViews.includes(v)?v:'setup';
 render();
}
window.addEventListener('hashchange',()=>openView(location.hash.slice(1)||'setup'));
window.addEventListener('DOMContentLoaded',()=>{
 window.AGARTUU16?.account.then(me=>{
  accountName=me.profile?.name||'';
  if(accountName&&$('#ptStudent')){$('#ptStudent').value=accountName;$('#ptStudent').readOnly=true;}
  if((me.profileId||'')!==window.ORT_PROFILE12.id){window.ORT_PROFILE12.activate(me.profileId||'');location.reload();return}
  if(me.profileId)syncMistakes();
 }).catch(()=>{});
});
function render(){document.body.classList.remove('ag17-testing');if(view==='plan')plan();else if(view==='home')home();else if(view==='setup')setup();else if(view==='mistakes')mistakes();else if(view==='bank')renderBank();else if(view==='admin')admin();else if(view==='teacher')teacher();else if(view==='coach')coach()}
function stat(label,val,sub=''){return `<div class="card"><div class="eyebrow">${label}</div><div style="font-size:27px;font-weight:850;margin:8px 0">${val}</div><div class="small muted">${sub}</div></div>`}
function home(){
 const history=[...data.history].sort((a,b)=>String(a.completedAt||a.day).localeCompare(String(b.completedAt||b.day)));
 const exams=history.filter(row=>!['mistakes','assignment','coach','practice'].includes(row.mode)&&(row.maxScore??245)===245&&Number.isFinite(row.score));
 const scores=exams.map(row=>row.score);
 const latest=exams.slice(-12);
 const formatter=new Intl.DateTimeFormat(document.documentElement.lang==='ru'?'ru-RU':'ky-KG',{timeZone:'Asia/Bishkek',dateStyle:'medium'});
 const displayDate=row=>{
  const value=new Date(row.completedAt||row.day);
  return Number.isFinite(value.getTime())?formatter.format(value):row.date||'—';
 };
 const dots=latest.map((row,index)=>[latest.length===1?230:32+index*400/(latest.length-1),138-112*Math.max(0,Math.min(row.score,245))/245]);
 const chart=dots.length?`<svg class="ag-chart" viewBox="0 0 455 150" role="img" aria-label="Акыркы тесттердин баллдары">${[0,60,120,180,245].map(mark=>`<line x1="31" x2="435" y1="${138-mark*112/245}" y2="${138-mark*112/245}" stroke="currentColor" opacity=".15"/><text x="26" y="${142-mark*112/245}" text-anchor="end" fill="currentColor" font-size="10">${mark}</text>`).join('')}<polyline points="${dots.map(dot=>dot.join(',')).join(' ')}" fill="none" stroke="#2563eb" stroke-width="3"/>${dots.map(([x,y],i)=>`<circle cx="${x}" cy="${y}" r="4" fill="#2563eb"><title>${esc(displayDate(latest[i]))} · ${latest[i].score}/245</title></circle>`).join('')}</svg>`:'<p class="muted">Тест тапшыргандан кийин баллдар бул жерде көрүнөт.</p>';
 const parts=sections.map(section=>{
  const rows=exams.flatMap(row=>row.breakdown||[]).filter(part=>part.id===section.id&&part.total>0);
  const total=rows.reduce((sum,part)=>sum+part.total,0),correct=rows.reduce((sum,part)=>sum+part.correct,0);
  const percent=total?Math.round(correct*100/total):null;
  return `<div class="list-row"><span>${section.name}</span><b>${percent===null?'—':percent+'%'}</b></div>`;
 }).join('');
 const recent=history.slice(-10).reverse().map(row=>`<div class="list-row"><button class="secondary-btn" data-result-id="${esc(row.id)}">${esc(displayDate(row))}</button><b>${esc(row.score)} / ${esc(row.maxScore??245)}</b></div>`).join('');
 $('#ptMain').innerHTML=`<section class="card"><div class="section-head"><h1>Менин жыйынтыктарым</h1><button class="primary-btn" data-go="setup">Пробный ОРТ</button></div>
 <div class="grid stats">${stat('ТЕСТТЕР',history.length,'Аяктаган тесттер')}${stat('ЭҢ ЖОГОРКУ БАЛЛ',scores.length?Math.max(...scores)+'/245':'—','Машыгуу шкаласы')}${stat('ОРТОЧО БАЛЛ',scores.length?Math.round(scores.reduce((sum,n)=>sum+n,0)/scores.length)+'/245':'—','ОРТ машыгуу тесттери')}</div></section>
 <div class="grid two-col" style="margin-top:16px"><section class="card"><h2>Баллдардын өзгөрүшү</h2>${chart}</section><section class="card"><h2>Беш бөлүм боюнча</h2>${parts}</section></div>
 <section class="card" style="margin-top:16px"><h2>Акыркы тесттер</h2>${recent||'<p class="muted">Азырынча тест жок.</p>'}</section>`;
}
function plan(){const past=data.history.flatMap(r=>r.breakdown||[]);const priorities=sections.map(s=>{let rows=past.filter(r=>r.id===s.id&&r.total>0);return {...s,avg:rows.length?Math.round(rows.reduce((n,r)=>n+r.percent,0)/rows.length):null}}).sort((a,b)=>(a.avg??-1)-(b.avg??-1));$('#ptMain').innerHTML=`<div class="card"><h2>Жеке даярдануу планы</h2><p>Мурунку тесттерге негизделген сунуш (AI эмес).</p>${priorities.map((s,i)=>`<div class="list-row"><span>${i+1}. ${s.name}<br><small>${s.avg===null?'Диагностикалык тест керек':s.avg+'% орточо'}</small></span><b>${i<2?'15 мин':'5 мин'}</b></div>`).join('')}<div class="toolbar"><button class="primary-btn" data-action="adaptive">Алсыз бөлүмдөн 10 суроо</button><button class="secondary-btn" data-action="exportCSV">Excel үчүн CSV</button><button class="secondary-btn" data-action="printReport">PDF / Басып чыгаруу</button></div><p class="small muted">Бул сунуш гана; убакытты өз ыңгайыңа жараша бөл.</p></div>`;}
function exportCSV(){const cell=v=>'"'+String(v??'').replace(/^[=+@-]/,"'$&").replace(/"/g,'""')+'"';const rows=[['Дата','Окуучу','Туура','Жалпы','Пайыз','Болжолдуу балл'],...data.history.map(r=>[r.date,r.student,r.correct,r.total,r.percent,r.score])];let url=URL.createObjectURL(new Blob(['\ufeff'+rows.map(r=>r.map(cell).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'}));let a=document.createElement('a');a.href=url;a.download='ORT-results.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
const translate = (ky, ru) => window.AGARTUU16?.t(ky, ru) || ky;
function setup(){
 const active=data.draft;
 $('#ptMain').innerHTML=`<section class="card ag-study-panel"><header class="ag-study-header"><h1>Пробный ОРТ</h1>
 <p>${translate('Беш бөлүм боюнча машыгуу', 'Подготовка по пяти разделам')}</p></header>
 <div class="form-grid"><div><label for="ptLanguage">${translate('Тесттин тили', 'Язык теста')}</label><select id="ptLanguage"><option value="ky">Кыргызча</option><option value="ru">Русский</option></select></div>
 <div><label for="ptMode">Режим</label><select id="ptMode"><option value="short">${translate('Кыска пробный тест', 'Короткий пробный тест')}</option><option value="full">${translate('Толук пробный тест', 'Полный пробный тест')}</option><option value="practice">${translate('Машыгуу', 'Практика')}</option></select></div>
 <div><label for="ptStudent">${translate('Окуучунун аты', 'Имя учащегося')}</label><input class="field" id="ptStudent" value="${esc(accountName||data.student)}"${accountName?' readonly':''}></div>
 <div id="ptCountBlock"><label for="ptCount">${translate('Ар бир бөлүмдөгү суроо саны', 'Заданий в каждом разделе')}</label><select id="ptCount">${[5,10,15,20,25].map(n=>`<option>${n}</option>`).join('')}</select></div>
 <div id="ptLevelBlock"><label for="ptLevel">${translate('Татаалдык', 'Сложность')}</label><select id="ptLevel"><option value="all">Бардык деңгээл</option><option>Жеңил</option><option>Орто</option><option>Кыйын</option><option>Өтө кыйын</option></select></div></div>
 <p id="ptMinutes" role="status"></p>
 <div class="toolbar"><button class="primary-btn" data-action="start">${translate('Тестти баштоо', 'Начать тест')}</button>
 <a class="secondary-btn" href="assessment17.html">${translate('Сервердик сынак', 'Серверный экзамен')}</a>${active?'<button class="secondary-btn" data-action="resume">Тестти улантуу</button><button class="danger-btn" data-action="discard">Сакталган тестти өчүрүү</button>':''}</div>
 <details class="ag-exam-review"><summary>${translate('Тесттин беш бөлүмү','Пять разделов теста')}</summary>
 <div class="pt-sections">${sections.map(part=>`<div class="pt-section"><strong>${part.name}</strong><span class="small muted">Салмагы · ${part.max}</span></div>`).join('')}</div></details>
 <p class="small muted">${translate('245 баллдык AGARTUU машыгуу шкаласы.', 'Тренировочная шкала AGARTUU на 245 баллов.')}
 <a href="study-guide.html#official">${translate('ЖРТнын расмий маалыматы', 'Официальные сведения об ОРТ')}</a></p></section>`;
 updateExamSetup();
}
function updateExamSetup(){
 const mode=$('#ptMode').value, full=mode==='full', practice=mode==='practice', count=Number($('#ptCount').value);
 $('#ptCountBlock').hidden=$('#ptLevelBlock').hidden=full;
 $('#ptMinutes').textContent=`${full?150:count*5} суроо · ${practice?'убакыт чектелбейт':(full?215:count*9)+' мүнөт'} · 5 бөлүм · ${practice?'туура жооптор': '245 балл'}`;
}
function startTest(items,minutes,mode='full',assignment=null){
 data.student=$('#ptStudent')?.value.trim()||data.student||'Окуучу';
 const now=Date.now();
 data.draft={items,answers:Array(items.length).fill(null),flags:[],index:0,seconds:minutes*60,deadline:mode==='practice'?null:now+minutes*60000,mode,started:now,assignment}; if(['exam','short-exam'].includes(data.draft.mode)){data.draft.part=0;data.draft.deadline=now+(mode==='exam'?30:items.length/5)*60000;}
 save();beginClock();renderTest();
}
function readingSet(pool,n){
 const groups=new Map();
 for(const q of pool.filter(q=>q.sec==='D')){
  const id=q.passageId||q.id;
  if(!groups.has(id))groups.set(id,[]);
  groups.get(id).push(q);
 }
 const shuffle=window.ORT_buildBank(window).shuffle;
 const passages=shuffle([...groups.values()]).sort((a,b)=>Number(b.length===6)-Number(a.length===6));
 const batches=passages.map(shuffle);
 return [...batches.flatMap(group=>group.slice(0,6)),...batches.flatMap(group=>group.slice(6))].slice(0,n);
}
function beginClock(){clearInterval(tick);tick=setInterval(()=>{if(!data.draft||data.draft.deadline===null)return;let left=Math.max(0,Math.ceil((data.draft.deadline-Date.now())/1000));let el=$('#ptClock');if(el)el.textContent=fmt(left);if(left<=0){if(isExam(data.draft))advancePart(true);else finish(true)}},500)}
const isExam=d=>d&&['exam','short-exam'].includes(d.mode);const partStarts=new Proxy([], {get(_,k){let d=data.draft;return (d?.mode==='short-exam'?Array.from({length:6},(_,i)=>i*d.items.length/5):[0,30,60,90,120,150])[k]}});const partMinutes=new Proxy([], {get(_,k){let d=data.draft;let n=d?.items.length/5;return (d?.mode==='short-exam'?[n,2*n,2*n,2*n,2*n]:[30,60,30,60,35])[k]}});
function advancePart(timeout=false){let d=data.draft;if(!d)return;if(d.part>=4){finish(timeout);return}d.part++;d.index=partStarts[d.part];d.deadline=(timeout?d.deadline:Date.now())+partMinutes[d.part]*60000;save();renderTest()}
function renderTest(){
 let d=data.draft;if(!d)return;document.body.classList.add('ag17-testing');let i=d.index,q=d.items[i],sec=sections.find(s=>s.id===sectionOf(q));
 $('#ptMain').innerHTML=`<div class="pt-layout"><div class="pt-workspace"><div class="card"><div class="pt-meta"><span class="pill">${sec?.name||'Бөлүм'}</span><span class="pill">СУРОО ${i+1} / ${d.items.length}</span><span class="pt-clock" id="ptClock">${d.deadline===null?'Машыгуу':fmt(Math.max(0,Math.ceil((d.deadline-Date.now())/1000)))}</span></div><div class="progress" style="margin:14px 0"><span style="width:${(i+1)/d.items.length*100}%"></span></div>${q.passage?`<div class="card" style="margin:12px 0"><b>${esc(q.passageTitle||'Текст')}</b><p class="ort-passage">${esc(q.passage)}</p></div>`:''}<div class="pt-question">${esc(q.question)}</div>${q.diagram||''}<div class="pt-options ${q.columns?'ort-letters':''}">${q.options.map((o,j)=>`<button class="pt-option ${d.answers[i]===j?'selected':''}" data-answer="${j}">${q.columns?'АБВГ'[j]:'АБВГД'[j]+'. '+esc(o)}</button>`).join('')}</div><div class="toolbar" style="margin-top:18px"><button class="secondary-btn" data-action="prev" ${(isExam(d)?i===partStarts[d.part]:i===0)?'disabled':''}>← Мурунку</button><button class="secondary-btn" data-action="flag">${d.flags.includes(i)?'★ Белгини алуу':'☆ Белгилөө'}</button><button class="primary-btn" data-action="next">${isExam(d)&&i===partStarts[d.part+1]-1?'Бөлүмдү аяктоо':i===d.items.length-1?'Аяктоо':'Кийинки →'}</button></div></div><section id="scratch13" class="scratch-panel"></section></div>
 <aside class="card"><div class="section-head"><h2>Суроолор картасы</h2><span class="pill">${d.answers.filter(x=>x!==null).length} жооп</span></div><div class="pt-numbers">${d.items.map((x,j)=>isExam(d)&&(j<partStarts[d.part]||j>=partStarts[d.part+1])?'':`<button class="pt-num ${j===i?'current':''} ${d.answers[j]!==null?'answered':''} ${d.flags.includes(j)?'flagged':''}" data-jump="${j}">${j+1}</button>`).join('')}</div><div class="list small" style="margin-top:15px"><div class="list-row">🟢 Жооп берилген <b>${d.answers.filter(x=>x!==null).length}</b></div><div class="list-row">⚪ Жооп жок <b>${d.answers.filter(x=>x===null).length}</b></div><div class="list-row">★ Белгиленген <b>${d.flags.length}</b></div></div><button class="danger-btn" style="width:100%;margin-top:14px" data-action="submit">Тестти бүтүрүү</button><button class="secondary-btn" data-go="setup">Сактап чыгуу</button></aside></div>`;
 window.AGARTUU_MATH.text($('.pt-question'), q.question);
 if (!q.columns) document.querySelectorAll('.pt-option').forEach((button, option) =>
   window.AGARTUU_MATH.text(button, 'АБВГД'[option]+'. '+q.options[option]));
 window.ORTScratch13?.mount($('#scratch13'),d,save);
}
function chooseAnswer(n){let d=data.draft;if(!d)return;d.answers[d.index]=n;save();renderTest()}
function finish(timeout=false){
 const d=data.draft;if(!d)return;clearInterval(tick);tick=null;
 const by=sections.map(s=>{let indexes=d.items.map((q,i)=>({q,i})).filter(x=>sectionOf(x.q)===s.id),correct=indexes.filter(x=>d.answers[x.i]===x.q.answer).length,percent=indexes.length?correct/indexes.length*100:0,score=indexes.length?percent/100*s.max:0;return {...s,total:indexes.length,correct,percent:Math.round(percent),score}});
 const correct=d.items.filter((q,i)=>d.answers[i]===q.answer).length,percent=Math.round(correct/d.items.length*100);
 const scale=window.AGARTUU_SMART_CORE.calculate('main',Object.fromEntries(by.map(row=>[row.id,{total:row.total,correct:row.correct,incorrect:0}])));
 const score=scale?.score ?? Math.round(by.reduce((a,x)=>a+x.score,0));
 const isMistakeTest=['mistakes','assignment','coach','practice'].includes(d.mode);
 const finalScore=isMistakeTest?correct:score;
 const record={id:(globalThis.crypto?.randomUUID?.()||Date.now()+"-"+Math.random().toString(36).slice(2)),mode:d.mode,assignment:d.assignment||null,student:data.student,date:new Date().toLocaleString('ky-KG'),completedAt:new Date().toISOString(),elapsed:Math.max(0,Math.round((Date.now()-d.started)/1000))||0,unanswered:d.answers.filter(x=>x===null).length,day:new Date().toISOString().slice(0,10),correct,total:d.items.length,percent,score:finalScore,maxScore:isMistakeTest?d.items.length:245,breakdown:by,items:d.items.map((q,i)=>({...q,chosen:d.answers[i]})),timeout};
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
 data.draft=null;save();showResult(record);window.dispatchEvent(new Event("ort12:finished"));
}
function showResult(r){
 document.body.classList.remove('ag17-testing');
 $('#ptMain').innerHTML=`<div class="card"><div class="eyebrow">ТЕСТ ЖЫЙЫНТЫГЫ</div><h2>${r.timeout?'Убакыт аяктады':'Тест ийгиликтүү аяктады!'}</h2><div class="pt-result">${r.score} / ${r.maxScore}</div><p class="muted">${['mistakes','assignment','coach','practice'].includes(r.mode)?'Машыгуу / тапшырма':'AGARTUU машыгуу баллы'} · ${r.correct}/${r.total} туура · ${r.total-r.correct-(r.unanswered||0)} ката · ${r.unanswered??'—'} жоопсуз · ${r.elapsed??'—'} сек · ${r.percent}% · ${r.timeout?'Убакыт менен аяктады':'Толук тапшырылды'}</p><div class="pt-bar"><span style="width:${r.percent}%"></span></div><div class="section-head"><h2>Бөлүмдөр боюнча балл</h2></div>${r.breakdown.map(s=>`<div class="list-row"><span>${s.name}<small class="muted" style="display:block">${s.correct}/${s.total} туура · ${s.percent}%</small></span><b>${['mistakes','assignment','coach','practice'].includes(r.mode)?s.percent+'%':Math.round(s.score)+' / '+s.max}</b></div>`).join('')}<div class="pt-warning" style="margin-top:15px">${['mistakes','assignment','coach','practice'].includes(r.mode)?'Бул машыгуу тестинин жыйынтыгы, ОРТнын 245 баллдык шкаласына кирбейт.':'Бул 245 баллдык машыгуу баасы: ар бир бөлүмдүн өз максималдуу салмагы колдонулду. Расмий ЦООМО баллын толук так алдын ала аныктоого болбойт.'}</div><div class="section-head"><h2>Каталар жана түшүндүрмөлөр</h2><span class="pill">${r.items.filter(q=>q.chosen!==q.answer).length} ката</span></div>${r.items.map((q,i)=>{let ok=q.chosen===q.answer;return `<div class="pt-review ${ok?'good':'bad'}"><b>${i+1}. ${esc(q.question)}</b>${q.diagram||''}<div class="small" style="margin-top:7px">Сенин жообуң: ${q.chosen===null?'Жооп жок':esc(q.options[q.chosen])} ${ok?'✓':'✗'}</div><div class="small">Туура жооп: <b>${q.columns?'АБВГ'[q.answer]:'АБВГД'[q.answer]+'. '+esc(q.options[q.answer])}</b></div><p class="small muted">${esc(q.explanation||'Түшүндүрмө берилген эмес.')}</p><p class="small muted">${esc(q.origin||'')} · ${esc(q.source||'')}</p></div>`}).join('')}<div class="toolbar" style="margin-top:18px"><button class="primary-btn" data-go="setup">Жаңы тест</button><button class="secondary-btn" data-go="mistakes">Каталарды кайталоо</button><button class="secondary-btn" data-go="home">Башкы бет</button></div></div>`;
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
  return groups.size?`<details><summary>${section.name} · ${Array.from(groups.values()).reduce((n,items)=>n+items.length,0)}</summary>${[...groups].map(([label,items])=>`<h3>${esc(label)}</h3>${items.map(row=>`<details class="pt-review ag-mistake-item"><summary>${esc(row.question)}</summary><p>Жообуң: ${esc(row.options[row.chosen]||'—')}<br>Туура жооп: ${esc(row.options[row.answer])}</p>${row.explanation?`<p>${esc(row.explanation)}</p>`:''}${archived?'':`<button class="secondary-btn" data-retry-mistake="${esc(row.id)}">Кайра аракет кылуу</button>`}</details>`).join('')}`).join('')}</details>`:'';
 }).join('');
 $('#ptMain').innerHTML=`<div class="card ag-study-panel"><h1>${translate('Каталарым','Мои ошибки')}</h1>
 <div class="ag-mistake-stats"><div><strong>${active.length+archive.length}</strong>${translate('Жалпы','Всего')}</div>
 <div><strong>${active.length}</strong>${translate('Кайталоо','К повторению')}</div>
 <div><strong>${archive.length}</strong>${translate('Өздөштүрүлгөн','Освоено')}</div></div>${active.length?'<button class="primary-btn" data-action="retryMistakes">Каталар боюнча машыгуу</button>':''}${block(active,false)}${archive.length?`<h2>Өздөштүрүлгөн</h2>${block(archive,true)}`:''}</div>`;
}

function renderBank(){
 const matched=bank().filter(q=>(bankFilter.section==='all'||sectionOf(q)===bankFilter.section)&&(bankFilter.level==='all'||q.level===bankFilter.level)&&[q.question,q.category,q.source,(q.columns||[]).join(' ')].join(' ').toLowerCase().includes(bankFilter.search));
 const maxPage=Math.max(0,Math.ceil(matched.length/50)-1);bankFilter.page=Math.min(maxPage,Math.max(0,bankFilter.page));const arr=matched.slice(bankFilter.page*50,(bankFilter.page+1)*50);
 $('#ptMain').innerHTML=`<div class="card"><div class="section-head"><div><h2>Суроолор банкы</h2><p>${bank().length} суроо · 4–5 вариант</p></div><span class="pill">Банк</span></div><div class="toolbar"><input class="field" id="bankSearch" placeholder="Суроо издөө..." value="${esc(bankFilter.search)}" style="max-width:280px"><select id="bankSection" style="max-width:230px"><option value="all">Бардык бөлүмдөр</option>${sections.map(s=>`<option value="${s.id}" ${bankFilter.section===s.id?'selected':''}>${s.name}</option>`).join('')}</select><select id="bankLevel" style="max-width:160px"><option value="all">Бардык деңгээл</option><option ${bankFilter.level==='Жеңил'?'selected':''}>Жеңил</option><option ${bankFilter.level==='Орто'?'selected':''}>Орто</option><option ${bankFilter.level==='Кыйын'?'selected':''}>Кыйын</option></select></div><div class="table-wrap"><table class="pt-table"><thead><tr><th>№</th><th>Бөлүм / тема</th><th>Суроо</th><th>Деңгээл</th><th></th></tr></thead><tbody>${arr.map((q,i)=>`<tr><td>${bankFilter.page*50+i+1}</td><td>${esc(q.category||sections.find(s=>s.id===sectionOf(q))?.name||'')}</td><td>${esc(q.question).slice(0,130)}</td><td>${esc(q.level||'Орто')}</td><td><button class="secondary-btn" data-show-q="${esc(q.id)}">Көрүү</button> <a href="account.html?question=${encodeURIComponent(q.id)}#feedback">Ката билдирүү</a></td></tr>`).join('')||'<tr><td colspan="5">Суроо табылган жок.</td></tr>'}</tbody></table></div><p class="small muted">Автордук суроолор: булактар формат жана тема үчүн көрсөтүлгөн.</p><div class="toolbar"><button class="secondary-btn" data-action="bankPrev" ${bankFilter.page===0?'disabled':''}>←</button><span>${matched.length} табылды · ${bankFilter.page+1}/${maxPage+1}</span><button class="secondary-btn" data-action="bankNext" ${bankFilter.page===maxPage?'disabled':''}>→</button></div></div>`;
}
function admin(){
 $('#ptMain').innerHTML=`<div class="pt-grid"><div class="card"><h2>${editingId?'Суроону өзгөртүү':'Жаңы суроо кошуу'}</h2><p class="small muted">Бул жерде кошулган суроолор ушул браузердин өзүндө сакталат.</p><div class="pt-form"><div><label>БӨЛҮМ</label><select id="aSection">${sections.map(s=>`<option value="${s.id}">${s.name}</option>`).join('')}</select></div><div><label>ДЕҢГЭЭЛ</label><select id="aLevel"><option>Жеңил</option><option selected>Орто</option><option>Кыйын</option><option>Өтө кыйын</option></select></div><div class="full"><label>СУРОО (колонка үчүн: шарт)</label><textarea class="field" id="aQuestion" rows="3" placeholder="Суроонун текстин киргиз"></textarea></div>${[0,1,2,3,4].map(i=>`<div><label>${'АБВГД'[i]} ВАРИАНТЫ</label><input class="field" id="aOpt${i}"></div>`).join('')}<div><label>ТУУРА ЖООП</label><select id="aAnswer"><option value="0">А</option><option value="1">Б</option><option value="2">В</option><option value="3">Г</option><option value="4">Д</option></select></div><div class="full"><label>ТҮШҮНДҮРМӨ</label><textarea class="field" id="aExplanation" rows="2"></textarea></div></div><div class="toolbar" style="margin-top:15px"><button class="primary-btn" data-action="saveQuestion">${editingId?'Өзгөртүүнү сактоо':'Суроону кошуу'}</button><button class="secondary-btn" data-action="clearForm">Тазалоо</button></div></div><div class="card"><h2>Админ маалыматы</h2><div class="pt-warning">Бул — браузердеги жергиликтүү админ куралы. Сервердик аккаунт, роль жана коопсуз авторизация азырынча кошулган эмес. Ошондуктан бул панель интернеттеги көп колдонуучулуу админ системасы болуп эсептелбейт.</div><div class="list" style="margin-top:15px"><div class="list-row">Негизги банк <b>${ORT_QUESTIONS.length}</b></div><div class="list-row">Өзүң кошкон суроолор <b>${data.customQuestions.length}</b></div><div class="list-row">Бардык суроолор <b>${bank().length}</b></div></div></div></div>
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
 let b=e.target.closest('button');if(!b)return;
 if(b.dataset.resultId){const row=data.history.find(item=>String(item.id)===b.dataset.resultId);if(row)showResult(row);return;}
 if(b.dataset.groupAdd){let g=(data.teacherGroups||[]).find(x=>x.id===b.dataset.groupAdd);let n=prompt('Окуучунун аты же псевдоними');if(g&&n?.trim()&&n.length<=80&&!g.students.includes(n.trim())){g.students.push(n.trim());save();teacher()}return}
 if(b.dataset.go){goto(b.dataset.go);return}
 if(b.dataset.answer!==undefined){chooseAnswer(+b.dataset.answer);return}
 if(b.dataset.jump!==undefined){let j=+b.dataset.jump;if(isExam(data.draft)&&(j<partStarts[data.draft.part]||j>=partStarts[data.draft.part+1]))return;data.draft.index=j;save();renderTest();return}
 if(b.dataset.showQ){let q=bank().find(x=>String(x.id)===b.dataset.showQ);if(q)alert(`${q.question}\n${q.columns?q.columns.join(' | '):''}\n\n${q.options.map((x,i)=>'АБВГД'[i]+'. '+x).join('\n')}\n\nТуура жооп: ${'АБВГД'[q.answer]}\n${q.explanation||''}\n${q.source||''}`);return}
 if(b.dataset.editQ){editingId=b.dataset.editQ;editingSource=String(editingId).startsWith('custom-')?'custom':'base';goto('admin');return}
 if(b.dataset.deleteQ){if(confirm('Бул суроону өчүрөсүзбү?')){if(String(b.dataset.deleteQ).startsWith('custom-'))data.customQuestions=data.customQuestions.filter(q=>String(q.id)!==b.dataset.deleteQ);else{data.deletedQuestionIds=data.deletedQuestionIds||[];if(!data.deletedQuestionIds.includes(b.dataset.deleteQ))data.deletedQuestionIds.push(b.dataset.deleteQ);delete data.questionOverrides[b.dataset.deleteQ]}save();render()}return}
 if(b.dataset.retryMistake){const question=data.mistakes.find(row=>String(row.id)===b.dataset.retryMistake);if(question&&(!data.draft||confirm('Сакталган тестти алмаштырасызбы?')))startTest([question],10,'mistakes');return}
 switch(b.dataset.action){
 case'bankPrev':bankFilter.page--;renderBank();break;
 case'bankNext':bankFilter.page++;renderBank();break;
 case'groupAdd':{let n=$('#groupName').value.trim();if(!n)return;data.teacherGroups=data.teacherGroups||[];data.teacherGroups.push({id:String(Date.now()),name:n,students:[]});save();teacher();break;}
 case'assignmentExport':{let n=+$('#assignmentCount').value,sec=$('#assignmentSec').value,title=$('#assignmentTitle').value.trim();if(!title)return;let pool=ORT_QUESTIONS.filter(q=>q.sec===sec);let items=sec==='D'?readingSet(pool,n):window.ORT_buildBank(window).shuffle(pool).slice(0,n);if(items.length!==n){toast('Суроо жетишсиз');return}let group=(data.teacherGroups||[]).find(g=>g.id===$('#assignmentGroup').value);downloadJSON('ORT-assignment.json',{schema:'ORT-ASSIGNMENT-1',title,group:group?.name||'',ids:items.map(q=>q.id),minutes:n*(sec==='A'?1:2)});break;}
 case'assignmentImport':{try{let f=$('#assignmentFile').files[0];if(!f||f.size>50000)throw Error('JSON файлды танда');let a=JSON.parse(await f.text());if(a.schema!=='ORT-ASSIGNMENT-1'||typeof a.title!=='string'||a.title.length>100||!Array.isArray(a.ids)||a.ids.length<1||a.ids.length>30||new Set(a.ids).size!==a.ids.length||!Number.isInteger(a.minutes)||a.minutes<1||a.minutes>120)throw Error('Тапшырма туура эмес');let items=a.ids.map(id=>ORT_QUESTIONS.find(q=>q.id===id));if(items.some(q=>!q))throw Error('Бул версияда айрым суроолор жок');if(data.draft&&!confirm('Сакталган тестти алмаштырасызбы?'))return;startTest(items,a.minutes,'assignment',{title:a.title});}catch(e){toast(e.message)}break;}
 case'coachStart':{let pool=bank().filter(q=>q.topicId===$('#coachTopic').value);if(!pool.length){toast('Бул темада суроо жок');return}if(data.draft&&!confirm('Сакталган тестти алмаштырасызбы?'))return;let items=window.ORT_buildBank(window).shuffle(pool).slice(0,10);startTest(items,20,'coach');break;}

 case'exportCSV':exportCSV();break;
 case'printReport':{goto('home');window.print();break;}
 case'adaptive':{const past=data.history.flatMap(r=>r.breakdown||[]);const weakest=sections.slice().sort((a,b)=>{let avg=s=>{let p=past.filter(r=>r.id===s.id&&r.total>0);return p.length?p.reduce((n,r)=>n+r.percent,0)/p.length:-1};return avg(a)-avg(b)})[0];const items=window.ORT_buildBank(window).shuffle(bank().filter(q=>q.sec===weakest.id)).slice(0,10);if(items.length)startTest(items,20,'mistakes');break;}
 case'start':{
 if($('#ptMode').value==='full'){if(data.draft&&!confirm('Сакталган тесттин ордуна жаңы тестпи?'))return;const pool=eligible(), shuffle=window.ORT_buildBank(window).shuffle;const items=[...shuffle(pool.filter(q=>q.sec==='A')).slice(0,30),...shuffle(pool.filter(q=>q.sec==='B')).slice(0,30),...shuffle(pool.filter(q=>(q.topicId==='analogy'||String(q.topicId).startsWith('analogy_')))).slice(0,20),...shuffle(pool.filter(q=>(q.topicId==='complete'||String(q.topicId).startsWith('complete_')))).slice(0,10),...readingSet(pool,30),...shuffle(pool.filter(q=>q.sec==='E')).slice(0,30)];if(items.length!==150){toast('Толук тест үчүн суроо жетишсиз.');return}startTest(items,215,'exam');break}
 const practice=$('#ptMode').value==='practice';if(data.draft&&!confirm('Мурунку сакталган тесттин ордуна жаңы тест баштайсызбы?'))return;let n=+$('#ptCount').value,level=$('#ptLevel').value,items=[],bad=[];for(const s of sections){let pool=eligible().filter(q=>sectionOf(q)===s.id&&(level==='all'||q.level===level));if(pool.length<n){bad.push(`${s.name}: ${pool.length}`);continue}pool=s.id==='D'?readingSet(pool,n):window.ORT_buildBank(window).shuffle(pool).slice(0,n);if(pool.length<n){bad.push(s.name+': тексттер жетишсиз');continue}items.push(...pool)}if(bad.length){toast('Суроолор жетишсиз: '+bad.join('; '));return}items.sort((a,b)=>sections.findIndex(s=>s.id===sectionOf(a))-sections.findIndex(s=>s.id===sectionOf(b)));startTest(items,n*9,practice?'practice':'short-exam');break}
 case'resume':if(data.draft){goto('setup');renderTest();beginClock()}break;
 case'discard':if(confirm('Сакталган тест өчүрүлсүнбү?')){data.draft=null;save();render()}break;
 case'prev':if(data.draft.index>(isExam(data.draft)?partStarts[data.draft.part]:0)){data.draft.index--;save();renderTest()}break;
 case'next':if(isExam(data.draft)&&data.draft.index===partStarts[data.draft.part+1]-1){if(confirm('Бөлүмдү аяктайсызбы? Кайра кайтууга болбойт.'))advancePart();break}if(data.draft.index===data.draft.items.length-1){let unanswered=data.draft.answers.filter(x=>x===null).length;if(unanswered&&!confirm(`${unanswered} суроо жоопсуз. Тестти бүтүрөсүзбү?`))return;finish(false)}else{data.draft.index++;save();renderTest()}break;
 case'flag':{let i=data.draft.index,arr=data.draft.flags;data.draft.flags=arr.includes(i)?arr.filter(x=>x!==i):[...arr,i];save();renderTest();break}
 case'submit':{let u=data.draft.answers.filter(x=>x===null).length;if(!confirm(`Тестти бүтүрөсүзбү? Жоопсуз суроо: ${u}.`))return;finish(false);break}
 case'retryMistakes':{if(data.draft&&!confirm('Сакталган тестти алмаштырасызбы?'))return;let items=data.mistakes.map(q=>{let x=bank().find(b=>String(b.id)===String(q.id));return x||q});if(!items.length)return;startTest(items,Math.max(10,Math.ceil(items.length*1.2)),'mistakes');break}
 case'rename':{let n=prompt('Окуучунун аты:',data.student);if(n&&n.trim()){data.student=n.trim();save();render()}break}
 case'saveQuestion':saveQuestion();break;
 case'clearForm':clearForm();break;
 }
});
$('#ptMain').addEventListener('input',e=>{if(e.target.id==='bankSearch'){bankFilter.search=e.target.value.toLowerCase();bankFilter.page=0;renderBank();let x=$('#bankSearch');x.focus();x.setSelectionRange(x.value.length,x.value.length)}if(e.target.id==='adminSearch'){renderAdminRows()}});
$('#ptMain').addEventListener('change',e=>{if(['ptCount','ptMode'].includes(e.target.id))updateExamSetup();if(e.target.id==='bankSection'){bankFilter.section=e.target.value;bankFilter.page=0;renderBank()}if(e.target.id==='bankLevel'){bankFilter.level=e.target.value;bankFilter.page=0;renderBank()}});
function boot(){
 save();
 if(data.draft){let d=data.draft;d.answers=d.answers||Array(d.items.length).fill(null);d.flags=d.flags||[]}
 openView(location.hash.slice(1)||'setup');
 if(data.draft&&view!=='resume'){const resume=document.createElement('div');resume.className='pt-warning';resume.style.marginBottom='12px';resume.textContent='Сакталган тест бар. «Пробный тест» бөлүмүнөн уланта аласың.';$('#ptMain').prepend(resume)}
}
boot();
})();
