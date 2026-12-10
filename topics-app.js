/* «Темалар» барагы: тема тизмеси → түшүндүрмө → иштелген мисалдар → машыгуу суроолору */
const BANK=ORT_buildBank(window);
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const META=Object.fromEntries(window.ORT_SECTIONS_META.map(s=>[s.id,s]));
const KEY=window.ORT_PROFILE12.key('ort_topics_progress_v1');
const prog=()=>{try{return JSON.parse(localStorage.getItem(KEY)||'{}')}catch(e){return{}}};
const saveProg=(id,best)=>{try{const p=prog();p[id]=Math.max(p[id]||0,best);localStorage.setItem(KEY,JSON.stringify(p))}catch(e){}};

function home(q=''){
  const p=prog(),ql=q.trim().toLowerCase();
  const html=window.ORT_SECTIONS_META.map(s=>{
    const ts=window.ORT_TOPICS.filter(t=>t.sec===s.id&&(!ql||(t.title+' '+t.summary).toLowerCase().includes(ql)));
    if(!ts.length)return '';
    return `<div class="sec"><div class="ic" style="background:${s.color}">${s.icon}</div><div><h2>${esc(s.title)}</h2><small>${esc(s.desc)}</small></div></div>
    <div class="grid">${ts.map(t=>`<a class="tcard" href="#${t.id}">${p[t.id]?`<span class="done">✓ ${p[t.id]}%</span>`:''}<div class="ti">${t.icon}</div><b>${esc(t.title)}</b><small>${esc(t.summary)}</small><div class="meta"><span>${t.examples.length} автордук мисал</span><span>${BANK.forTopic(t.id).length} суроо</span></div></a>`).join('')}</div>`}).join('')||'<div class="empty">Тема табылган жок.</div>';
  $('#app').innerHTML=`<h1>📚 ОРТ темалары</h1><p class="lead">${window.ORT_TOPICS.length} тема · ар биринде түшүндүрмө, иштелген мисалдар жана машыгуу суроолору. Банкта бардыгы болуп ${BANK.all.length} суроо.</p>
  <input class="search" id="q" placeholder="Тема издөө… (мис.: пайыз, жөндөмө, прогрессия)" value="${esc(q)}"><div id="list">${html}</div>`;
  const inp=$('#q');inp.oninput=()=>{const pos=inp.selectionStart;home(inp.value);const n=$('#q');n.focus();n.setSelectionRange(pos,pos)};
}

let session=null;
function topic(id){
  const t=window.ORT_TOPICS.find(x=>x.id===id);if(!t)return home();
  const idx=window.ORT_TOPICS.indexOf(t),prev=window.ORT_TOPICS[idx-1],next=window.ORT_TOPICS[idx+1],s=META[t.sec];
  $('#app').innerHTML=`<div class="crumbs"><a href="#">Бардык темалар</a> › ${esc(s.title)}</div>
  <h1>${t.icon} ${esc(t.title)}</h1><p class="lead">${esc(t.summary)}</p>
  <div class="card"><h2>📖 Түшүндүрмө</h2>${t.explain.map(x=>`<p>${x}</p>`).join('')}
   ${t.formulas?.length?`<h3>Формулалар жана эрежелер</h3>${t.formulas.map(f=>`<span class="formula">${esc(f)}</span>`).join('')}`:''}
   ${['abs14','linineq14','func'].includes(t.id)?'<p data-teacher14 hidden><a class="btn alt" href="formula.html#graph">Интерактивдүү графикти ачуу</a></p>':''}
   ${t.tip?`<div class="tip">💡 <b>Кеңеш:</b> ${esc(t.tip)}</div>`:''}</div>
  <div class="card"><h2>ОРТ колдонмосу</h2><p>Бул бөлүмдүн эрежелерин жана чыгаруу ыкмаларын кайтала.</p><a class="btn alt" href="study-guide.html#${encodeURIComponent(t.sec)}">Колдонмонун бөлүмү</a></div>
  <div class="card"><h2>✏️ Автордук иштелген мисалдар</h2>${t.examples.map((e,i)=>`<div class="example"><div class="q">Мисал ${i+1}. ${esc(e.q)}</div><ol>${e.steps.map(x=>`<li>${esc(x)}</li>`).join('')}</ol><span class="ans">Жооп: ${esc(e.a)}</span></div>`).join('')}</div>
  <div id="ortDeepTopic" class="card" hidden></div>
  <div class="card"><h2>🎯 Өзүңдү сына</h2><div id="practice"></div></div>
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
  startPractice(t);window.scrollTo(0,0);
  const heading=$('#app h1');
  if(document.readyState==='loading')window.addEventListener('DOMContentLoaded',()=>addTopicBookmark(t,heading),{once:true});
  else addTopicBookmark(t,heading);

}
function startPractice(t){
  const pool=BANK.forTopic(t.id).filter(q=>!window.AGARTUU_LEGACY_ARCHIVE('ky',q.id));
  if(!pool.length){$('#practice').innerHTML='<div class="empty">Бул тема үчүн суроо азырынча жок.</div>';return}
  const n=Math.min(10,pool.length);
  session={t,items:BANK.shuffle(pool).slice(0,n),done:0,ok:0,saved:false};
  $('#practice').innerHTML=`<div class="score"><span class="pill" id="sc">0 / ${n}</span><button class="btn alt" id="again">↻ Жаңы суроолор</button><span class="lead" style="margin:0">Вариантты бас — жооп жана иштелиши дароо чыгат</span></div>`+session.items.map((q,i)=>`<div class="q" data-i="${i}"><div class="qt">${i+1}. ${esc(q.question)}</div>${q.passage?`<div class="pass"><b>${esc(q.passageTitle||'Текст')}</b>\n${esc(q.passage)}</div>`:''}${q.diagram?`<div class="dg">${q.diagram}</div>`:''}${q.options.map((o,k)=>`<button class="op" data-k="${k}">${q.columns?'АБВГ'[k]:'АБВГД'[k]+'. '+esc(o)}</button>`).join('')}<div class="ex hide" hidden></div></div>`).join('');
  $('#again').onclick=()=>startPractice(t);
  document.querySelectorAll('#practice .q').forEach(box=>{
    const q=session.items[+box.dataset.i];
    box.querySelectorAll('.op').forEach(b=>b.onclick=()=>{
      const k=+b.dataset.k;box.querySelectorAll('.op').forEach((x,j)=>{x.disabled=true;if(j===q.answer)x.classList.add('ok')});
      if(k!==q.answer)b.classList.add('no');else session.ok++;
      const ex=box.querySelector('.ex');ex.hidden=false;ex.classList.remove('hide');ex.innerHTML=(k===q.answer?'✅ <b>Туура!</b> ':'❌ <b>Туура эмес.</b> ')+'<b>Иштелиши:</b> '+esc(q.explanation||'');
      session.done++;$('#sc').textContent=`${session.ok} туура · ${session.done} / ${n}`;
      if(session.done===n){const pct=Math.round(session.ok/n*100);saveProg(t.id,pct);$('#sc').textContent=`Жыйынтык: ${session.ok}/${n} (${pct}%)`}
    });
  });
}
function route(){const raw=location.hash.replace('#','');const id=({ineq:'linineq14',cmpabs:'cmpabs14'})[raw]||raw;id?topic(id):home()}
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
