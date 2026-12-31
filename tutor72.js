(()=>{'use strict';const $=id=>document.getElementById(id), core=window.ORT_buildBank(window), ru=window.ORT_buildBank({...window,ORT_BANK_V7:window.ORT_RU72}).all,helper=window.ORT_TUTOR73;let current=null,answered=false,score=0,attempts=0,enabled=false,request=0,chosen=null;const labels = [
  {title:'ИИ репетитор',language:'Тил',section:'Бөлүм',all:'Бардык бөлүмдөр',a:'Сандык салыштыруу',b:'Математика',c:'Аналогия жана сүйлөм',d:'Окуп түшүнүү',e:'Грамматика',adaptive:'Мага ылайык бөлүм',hint:'Ишара',explain:'Даяр түшүндүрмө',model:'ИИ менен талдоо',next:'Кийинки тапшырма',review:'Жергиликтүү ИИ жеткиликтүү. Анын жообун текшерүү керек.',offline:'Даяр түшүндүрмөлөр жеткиликтүү. Жергиликтүү ИИ азыр өчүк.'},
  {title:'ИИ-репетитор',language:'Язык',section:'Раздел',all:'Все разделы',a:'Количественные сравнения',b:'Математика',c:'Аналогии и предложения',d:'Понимание прочитанного',e:'Грамматика',adaptive:'Подходящий мне раздел',hint:'Подсказка',explain:'Разбор задания',model:'Разбор с ИИ',next:'Следующее задание',review:'Доступен локальный ИИ. Проверяйте его ответы.',offline:'Доступны готовые объяснения. Локальный ИИ сейчас выключен.'}
];
function refreshLabels(){
 const text=labels[Number($('language').value==='ru')];
 for(const node of document.querySelectorAll('[data-tutor-ui]'))node.textContent=text[node.dataset.tutorUi];
 $('aiInfo').textContent=enabled?text.review:text.offline;
 $('local').hidden=!enabled;
}
$('language').value=window.AGARTUU16?.t('ky','ru')||'ky';
window.AGARTUU16?.account.then(account=>{
 if(['ky','ru'].includes(account.profile?.language)&&$('language').value!==account.profile.language&&attempts===0){
  $('language').value=account.profile.language;reset();
 }
}).catch(()=>{});
const letters=['А','Б','В','Г','Д','Е'],key=window.ORT_PROFILE12.key('ort_tutor73_progress');let stats={};try{stats=JSON.parse(localStorage.getItem(key)||'{}')}catch{};
function currentStats(){return stats[$('language').value]||{}}function updateStats(q,j){let l=$('language').value;stats[l]??={};let s=stats[l][q.sec]??={n:0,ok:0};s.n++;s.ok+=Number(j===q.answer);try{localStorage.setItem(key,JSON.stringify(stats))}catch{}}
function summary(){let s=currentStats();$('stats').textContent=Object.keys(s).map(k=>`${helper.labels[k][Number($('language').value==='ru')]}: ${s[k].ok}/${s[k].n}`).join(' · ')||'Азырынча жооп жок / Пока нет ответов.'}
const activeQuestions = () => { const lang = $('language').value; return window.AGARTUU_PRACTICE.apply(lang==='ru'?ru:core.all, lang); };
const exposure=window.AGARTUU_QUESTION_EXPOSURE194;
let resets=0, sequence;
function advance(){
 const step=sequence.next();
 if(step.done)return false;
 current=step.value;
 position++;
 render();
 return true;
}
let position=0;
async function reset(){
 const epoch=++resets, language=$('language').value, section=$('section').value;
 sequence=null;current=null;request++;answered=false;
 $('next').disabled=$('hint').disabled=$('ai').disabled=$('local').disabled=true;
 $('choices').replaceChildren();
 refreshLabels();
 await Promise.all([window.AGARTUU_PRACTICE.ready(language),exposure.ready(true)]);
 if(epoch!==resets)return;
 const pool=activeQuestions().filter(question=>section==='all'||question.sec===section);
 sequence=window.AGARTUU_QUESTION_SELECTION.selectStream(pool,pool.length,{topicMode:true,exposures:exposure.counts(),seen:exposure.recent(),language});
 position=score=attempts=0;
 if(!advance()){current=null;render()}
}
function render(){request++;answered=false;chosen=null;$('ai').disabled=true;$('hint').disabled=false;$('local').disabled=true;$('feedback').textContent=$('aiText').textContent='';$('choices').replaceChildren();$('diagram').replaceChildren();$('passage').textContent='';$('progress').textContent=`№ ${position} · ${score}/${attempts}`;let q=current;$('next').disabled=!q;summary();if(!q){$('question').textContent='Бул бөлүмдө суроо жок / Нет заданий';$('hint').disabled=true;return}exposure.remember([q]);$('question').textContent=q.question;$('passage').textContent=q.passage||'';if(q.diagram)$('diagram').innerHTML=q.diagram;$('choices').className='choices'+(q.columns?' ort-letters':'');q.options.forEach((s,j)=>{let b=document.createElement('button');b.className='secondary-btn';b.textContent=q.columns?letters[j]:`${letters[j]}) ${s}`;b.onclick=()=>choose(j);$('choices').append(b)})}
function choose(j){if(answered)return;answered=true;chosen=j;let q=current;attempts++;if(j===q.answer)score++;updateStats(q,j);[...$('choices').children].forEach((b,k)=>{b.disabled=true;if(k===q.answer)b.classList.add('correct');else if(k===j)b.classList.add('wrong')});$('progress').textContent=`№ ${position} · ${score}/${attempts}`;$('feedback').textContent=`${j===q.answer?'✓':'✗'} ${letters[q.answer]}\n${q.explanation}`;$('ai').disabled=false;$('local').disabled=!enabled;summary()}
$('next').onclick=()=>{if(!sequence||!advance())reset()};$('language').onchange=$('section').onchange=reset;
$('hint').onclick=()=>{if(current)$('aiText').textContent=helper.guidance(current,'hint')};
$('ai').onclick=()=>{if(answered)$('aiText').textContent=helper.guidance(current,'explain',chosen)};
$('adaptive').onclick=()=>{let l=$('language').value;$('section').value=helper.recommend(activeQuestions(),currentStats(),l);reset()};
$('local').onclick=async()=>{if(!answered||!enabled)return;let token=++request,q=current;$('local').disabled=true;$('aiText').textContent='Жергиликтүү AI / Локальный AI…';try{const r=await fetch('/api/tutor/explain',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:q.id})});const d=await r.json();if(token===request)$('aiText').textContent=d.provider==='ollama'?'Локальный AI · текшерүү керек / проверьте ответ\n'+d.text:helper.guidance(q,'explain',chosen)}catch{if(token===request)$('aiText').textContent=helper.guidance(q,'explain',chosen)}finally{if(token===request)$('local').disabled=!enabled}};
fetch('/api/tutor/status').then(r=>r.json()).then(d=>{enabled=d.enabled&&d.provider==='local';refreshLabels();if(answered)$('local').disabled=!enabled}).catch(refreshLabels);reset()})();
