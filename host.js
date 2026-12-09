/* Мугалим экраны: бөлмө ачат, QR/код көрсөтөт, суроолорду башкарат. */
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const sound=window.AGARTUU_SOUND;
const savedId=new URLSearchParams(location.search).get('test');
let paused=false, warned=false, countdown;
const socket=window.io?io({transports:['websocket','polling']}):null;
let variant='ort',info={lan:[],topics:[]},room={code:'',hostKey:''},clock=null,clockOffset=0,joinBase=location.origin;

function show(id){document.querySelectorAll('.screen').forEach(s=>s.classList.toggle('on',s.id===id))}
function setConn(ok){const c=$('#conn');c.textContent=ok?'Серверге туташты ✓':'Туташкан жок…';c.className='pill '+(ok?'ok':'warn')}

if(!socket||location.protocol==='file:'){ $('#noServer').classList.remove('hide'); $('#create').disabled=true; setConn(false); }
else{
  socket.on('connect',()=>{setConn(true);resume()});
  socket.on('disconnect',()=>setConn(false));
  socket.on('connect_error',()=>setConn(false));
  fetch('/api/info').then(r=>r.json()).then(j=>{info=j;fillTopics();preselectTopic()}).catch(()=>{});
}

function preselectTopic(){const t=new URLSearchParams(location.search).get('topic');if(!t||!info.topics.some(x=>x.id===t))return;document.querySelector('.variant[data-v="topic"]').click();$('#topic').value=t}
function fillTopics(){
  const groups={A:'1. Колонкалар',B:'2. Математика',C:'3. Аналогия жана сүйлөм толуктоо',D:'4. Окуп түшүнүү',E:'5. Грамматика'};
  $('#topic').innerHTML=Object.entries(groups).map(([k,l])=>`<optgroup label="${l}">${info.topics.filter(t=>t.sec===k&&t.count>0).map(t=>`<option value="${t.id}">${esc(t.title)} (${t.count})</option>`).join('')}</optgroup>`).join('');
}

/* ---- Вариант тандоо ---- */
document.querySelectorAll('.variant').forEach(v=>v.onclick=()=>{
  document.querySelectorAll('.variant').forEach(x=>x.classList.remove('active'));v.classList.add('active');variant=v.dataset.v;
  $('#topicRow').classList.toggle('hide',variant!=='topic');$('#customRow').classList.toggle('hide',variant!=='custom');
  $('#subjectRow').classList.toggle('hide',variant!=='subject');
  $('#savedLabel').classList.toggle('hide',variant!=='saved');
  $('#count').disabled=$('#seconds').disabled=variant==='saved'||variant==='custom';
  $('#seconds').disabled=variant==='saved';
  $('#countHint').textContent=variant==='ort'?'ОРТ: ар бир бөлүмдөн ушунча суроо (жалпы ×5).':'Бардыгы болуп ушунча суроо.';
});

const subjectBank=window.ORT15_SUBJECTS;
for(const [key,subject] of Object.entries(subjectBank))$('#liveSubject').add(new Option(subject.name,key));
function subjectTopics(){
  const subject=subjectBank[$('#liveSubject').value];
  $('#liveSubjectTopic').replaceChildren(...[...new Set(subject.rows.map(row=>row[0]))].map(topic=>new Option(topic,topic)));
}
$('#liveSubject').onchange=subjectTopics;subjectTopics();
if(savedId)fetch('/api/account/tests',{cache:'no-store'}).then(response=>response.json()).then(data=>{
  const test=data.tests?.find(row=>row.id===savedId);
  if(!test){$('#setupErr').textContent='Сакталган тест табылган жок.';return}
  $('#savedVariant').classList.remove('hide');$('#savedVariant').click();
  $('#savedLabel').textContent=test.name+' · '+test.questions.length+' суроо · '+test.seconds+' сек';
}).catch(()=>{$('#setupErr').textContent='Сакталган тест жүктөлгөн жок.'});

 /* ---- QR ---- */
async function makeQR(el,text){
  el.innerHTML='<div style="background:#fff;color:#1e3a8a;border-radius:14px;padding:24px;font-size:14px">QR даярдалууда…</div>';
  try {
    const response=await fetch('/api/qr?text='+encodeURIComponent(text));
    if(!response.ok) throw new Error('QR API error');
    const data=await response.json();
    if(!data.ok||!data.dataUrl) throw new Error('QR data missing');
    const img=new Image();img.width=img.height=230;img.alt='Таймашка кошулуу QR коду';img.src=data.dataUrl;
    el.replaceChildren(img);
  } catch(e) {
    el.innerHTML='<div style="background:#fff;color:#18233b;border-radius:14px;padding:16px;font-size:14px">QR түзүлбөй калды. Кодду колдонуңуз: <b>'+esc(room.code)+'</b></div>';
  }
}
const QR=window.ORT_QR_MODE;
const onlineHere=!!QR.publicOrigin(location.origin);
const modeEl=$('#networkMode');modeEl.value=onlineHere?'online':'lan';
// Hosted and local rooms are separate. The host must actually navigate to the public server.
if(onlineHere){modeEl.querySelector('option[value="lan"]').disabled=true;}
try{$('#publicURL').value=localStorage.getItem('ort_public_host_v1')||'';}catch{}
function modeStatus(){const online=modeEl.value==='online';$('#publicSetup').classList.toggle('hide',!online||onlineHere);$('#networkStatus').textContent=online?(onlineHere?'Коомдук HTTPS дарек: '+location.origin+' — QR ушул серверде ачылат.':'Онлайн серверге адегенде өт. Бул түзмөктөгү локалдык бөлмө интернеттен ачылбайт.'):'Окуучулар мугалим менен бир Wi-Fi тармагында болушу керек.';}
modeEl.onchange=modeStatus;modeStatus();
$('#openPublic').onclick=()=>{const base=QR.publicOrigin($('#publicURL').value.trim());if(!base){$('#networkStatus').textContent='Коомдук HTTPS доменин туура жаз. localhost жана жергиликтүү IP жарабайт.';return;}try{localStorage.setItem('ort_public_host_v1',base)}catch{}location.assign(QR.hostLink(base,variant==='topic'?$('#topic').value:new URLSearchParams(location.search).get('topic')));};
function joinUrl(){return QR.roomLink(joinBase,room.code)}
function drawJoin(){
  const u=joinUrl();$('#code').textContent=room.code;$('#joinUrl').textContent=u;
  $('#joinHost').textContent=joinBase.replace(/^https?:\/\//,'')+'/join.html';makeQR($('#qr'),u);
}
$('#copyJoin').onclick=async()=>{try{await navigator.clipboard.writeText(joinUrl());$('#copyStatus').textContent='Шилтеме көчүрүлдү.'}catch{$('#copyStatus').textContent='Жогорудагы шилтемени кол менен көчүр.'}};
function pickJoinBase(){
  $('#lanRow').classList.add('hide');
  if(onlineHere){joinBase=location.origin;$('#lobbyInfo').textContent='Интернет режими: окуучулар өзүнүн мобилдик интернети же башка Wi-Fi аркылуу кошула алат. Сервер иштеп турушу керек.';return;}
  const h=location.hostname;
  if((h==='localhost'||h==='127.0.0.1'||h==='[::1]')&&info.lan?.length){
    joinBase=info.lan[0];
    if(info.lan.length>1){$('#lanRow').classList.remove('hide');$('#lanSel').innerHTML=info.lan.map(x=>`<option>${esc(x)}</option>`).join('');$('#lanSel').onchange=e=>{joinBase=e.target.value;drawJoin()}}
  }else joinBase=location.origin;
  $('#lobbyInfo').textContent='Жергиликтүү режим: бир Wi-Fi керек. Эгер QR localhost болуп калса, тармак дарегин текшер. Өз интернетинен кошулуу үчүн коомдук HTTPS серверин ач.';
}

/* ---- Бөлмө ачуу ---- */
$('#create').onclick=()=>{
  $('#setupErr').textContent='';
  if(modeEl.value==='online'&&!onlineHere){$('#setupErr').textContent='Адегенде онлайн HTTPS серверди ач. Локалдык бөлмө башка интернеттен жеткиликсиз.';return;}
  if(!socket||!socket.connected){$('#setupErr').textContent='Серверге туташкан жок. Бир аз күтүп кайра бас.';return}
  let custom=null;if(variant==='custom'){custom=$('#customQuestions').value.trim().split(/\n/).filter(Boolean).map(line=>{const a=line.split('|').map(x=>x.trim());return {question:a[0],options:a.slice(1,5),answer:Number(a[5])-1}});if(!custom.length||custom.length>30||custom.some(q=>!q.question||q.options.length!==4||q.options.some(x=>!x)||!Number.isInteger(q.answer)||q.answer<0||q.answer>3)){$('#setupErr').textContent='Ар бир саптагы 6 бөлүктү жана жооптун 1–4 номерин текшер.';return}}
  $('#create').disabled=true;
  socket.emit('host:create',{variant,custom,playMode:$('#playMode').value,count:+$('#count').value,seconds:+$('#seconds').value,difficulty:$('#difficulty14').value,topicId:variant==='topic'?$('#topic').value||null:null,topicIds:variant==='topic'||variant==='subject'?[...(variant==='topic'?$('#topic'):$('#liveSubjectTopic')).selectedOptions].map(option=>option.value):[],subject:$('#liveSubject').value,testId:savedId},res=>{
    $('#create').disabled=false;
    if(!res?.ok){$('#setupErr').textContent=res?.error||'Бөлмө ачылган жок';return}
    room={code:res.code,hostKey:res.hostKey,total:res.total};
    sessionStorage.setItem('ort_host',JSON.stringify(room));
    pickJoinBase();drawJoin();renderLobby(res.state);show('s-lobby');sound?.scene('lobby');
  });
};
function renderLobby(st){
  const ps=st.players||[];$('#pCount').textContent=ps.length;
  $('#players').innerHTML=ps.length?ps.map(p=>`<span class="chip">${esc(p.name)}${p.team?` · ${esc(p.team)}`:""}<button data-k="${esc(p.id)}" title="Чыгаруу">×</button></span>`).join(''):'<span class="muted">Окуучулар кошулушун күтүп жатабыз…</span>';
  $('#players').querySelectorAll('button[data-k]').forEach(b=>b.onclick=()=>socket.emit('host:kick',{id:b.dataset.k}));
  $('#start').disabled=!ps.length;
}
socket?.on('lobby:update',st=>{if(st.code===room.code)renderLobby(st)});
$('#start').onclick=()=>socket.emit('host:start',res=>{if(!res?.ok)alert(res?.error||'Баштоо мүмкүн болгон жок')});
$('#cancel').onclick=()=>{
  if(!confirm('Бөлмө жабылсынбы?'))return;
  socket.emit('host:cancel',res=>{if(res?.ok){sessionStorage.removeItem('ort_host');location.reload()}});
};
socket?.on('game:started',data=>{
  sound?.scene(null);sound?.effect('countdown');
  $('#start').disabled=$('#cancel').disabled=true;
  clearInterval(countdown);
  let left=data.countdown;
  $('#liveCountdown').textContent=left;
  countdown=setInterval(()=>{$('#liveCountdown').textContent=--left>0?left:'';if(left<=0)clearInterval(countdown)},1000);
});
$('#again').onclick=()=>{sessionStorage.removeItem('ort_host');location.reload()};

/* ---- Суроо ---- */
function startClock(endsAt){
  clearInterval(clock);const total=(endsAt-Date.now()-clockOffset);const tick=()=>{
    const left=Math.max(0,endsAt-(Date.now()+clockOffset));
    $('#qTimer').textContent=Math.ceil(left/1000);$('#qBar').style.width=(total>0?Math.min(100,left/total*100):0)+'%';
    if(!warned&&left<=5000&&left>0){warned=true;sound?.effect('last')}
    if(left<=0)clearInterval(clock)};tick();clock=setInterval(tick,200);
}
function showQuestion(d){
  warned=false;
  paused=!!d.paused;
  $('#pause').hidden=false;
  $('#pause').textContent=paused?'Улантуу':'Тыныгуу';
  if(!paused)sound?.scene('question');
  clockOffset=d.serverNow-Date.now();
  const q=d.question;show('s-q');
  $('#qCount').textContent=`Суроо ${d.index} / ${d.total}`;$('#qSec').textContent=q.section||q.category||'';$('#qSec').classList.toggle('hide',!(q.section||q.category));
  $('#qAns').textContent='0 жооп';window.AGARTUU_MATH.text($('#qText'),q.question);
  $('#qPassage').textContent=q.passage?(q.passageTitle?q.passageTitle+'\n':'')+q.passage:'';$('#qPassage').classList.toggle('hide',!q.passage);
  $('#qDiagram').innerHTML=q.diagram||'';
  if(q.image){
    const image=new Image();image.src=q.image;image.alt='Суроонун тиркелген сүрөтү';image.className='live-question-image';
    $('#qDiagram').append(image);
  }
  $('#qOpts').innerHTML=q.options.map((o,i)=>`<div class="opt c${i%5}" data-i="${i}"><span class="sh">${'АБВГД'[i]}</span><span>${q.columns?'':esc(o)}</span></div>`).join('');
  if(!q.columns)$('#qOpts').querySelectorAll('.opt').forEach((option,i)=>window.AGARTUU_MATH.text(option.querySelector('span:nth-child(2)'),q.options[i]));
  $('#revealBox').classList.add('hide');$('#qTimer').classList.remove('hide');$('#qBar').parentElement.classList.remove('hide');
  $('#next').textContent='Жоопту көрсөтүү';$('#next').disabled=false;
  if(paused)pauseClock(d.remaining);else startClock(d.endsAt);
}
socket?.on('question:new',showQuestion);
function pauseClock(remaining){
  paused=true;
  clearInterval(clock);sound?.scene(null);
  $('#pause').textContent='Улантуу';
  $('#next').disabled=true;
  $('#qTimer').textContent=Math.ceil(remaining/1000)+' · Тыныгуу';
}
socket?.on('question:pause', d=>pauseClock(d.remaining));
socket?.on('question:continue', d=>{
  paused=false;$('#pause').textContent='Тыныгуу';$('#next').disabled=false;
  clockOffset=d.serverNow-Date.now();sound?.scene('question');startClock(d.endsAt);
});
$('#pause').onclick=()=>socket.emit(paused?'host:continue':'host:pause');
$('#finishLive').onclick=()=>{if(confirm('Таймашты аяктайсыңбы?'))socket.emit('host:finish')};
socket?.on('question:progress',p=>{$('#qAns').textContent=`${p.answered} / ${p.players} жооп берди`});
function showReveal(d){
  clearInterval(clock);sound?.scene(null);sound?.effect('ranking');$('#pause').hidden=true;$('#qTimer').textContent='✓';
  $('#qOpts').querySelectorAll('.opt').forEach((el,i)=>{el.classList.toggle('dim',i!==d.correctIndex);el.classList.toggle('right',i===d.correctIndex);el.insertAdjacentHTML('beforeend',`<span class="cnt">${d.counts[i]||0}</span>`)});
  $('#qAns').textContent=`${d.answered} / ${d.players} жооп берди`;
  $('#expl').innerHTML=d.explanation?'<b>Иштелиши / түшүндүрмө:</b> '+esc(d.explanation):'';$('#expl').classList.toggle('hide',!d.explanation);
  $('#top5').innerHTML=d.top.map(p=>`<div class="row top${p.rank<=3?p.rank:''}"><span>${p.rank===1?'🥇':p.rank===2?'🥈':p.rank===3?'🥉':'#'+p.rank} ${esc(p.name)}</span><span>${p.score} упай</span></div>`).join('');
  $('#revealBox').classList.remove('hide');$('#next').textContent=d.last?'🏁 Жыйынтыкты көрсөтүү':'Кийинки суроо →';
}
socket?.on('question:reveal',showReveal);
$('#next').onclick=()=>socket.emit('host:next');

/* ---- Жыйынтык ---- */
function showFinal(d){
  clearInterval(clock);sessionStorage.removeItem('ort_host');show('s-end');sound?.scene(null);sound?.effect('finale');
  let key=window.ORT_PROFILE12.key('ort12_qr_history');try{let old=JSON.parse(localStorage.getItem(key)||'[]');old.push({date:new Date().toISOString(),total:d.total,leaderboard:d.leaderboard,teams:d.teams||[]});localStorage.setItem(key,JSON.stringify(old.slice(-100)))}catch{}
  $('#teamBoard12').innerHTML=(d.teams||[]).map(t=>`<div class="row"><b>${esc(t.name)} · ${t.members} катышуучу</b><span>${t.score} орточо упай</span></div>`).join('');
  $('#exportQR12').onclick=()=>{const cell=v=>'"'+String(v??'').replace(/^[=+@-]/,"'$&").replace(/"/g,'""')+'"';const csv=[['Орун','Аты','Команда','Упай','Туура','Жалпы'],...d.leaderboard.map(p=>[p.rank,p.name,p.team,p.score,p.correct,d.total])].map(r=>r.map(cell).join(';')).join('\r\n');const u=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv'}));const a=document.createElement('a');a.href=u;a.download='ORT-QR.csv';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)};
  const t=d.leaderboard.slice(0,3);const order=[t[1],t[0],t[2]].filter(Boolean);
  $('#podium').innerHTML=order.map(p=>`<div class="pod p${p.rank}"><div style="font-size:30px">${['','🥇','🥈','🥉'][p.rank]}</div><div class="nm">${esc(p.name)}</div><div class="sc"><span data-score="${p.score}" data-rank="${p.rank}">${p.score}</span> упай · ${p.correct}/${d.total}</div></div>`).join('');
  if(!document.body.classList.contains('live-lite')&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
    for(const node of $('#podium').querySelectorAll('[data-score]')){
      const rank=Number(node.dataset.rank);
      const value=Number(node.dataset.score);
      node.textContent='0';
      setTimeout(()=>{
        const started=performance.now();
        function frame(now){
          const progress=Math.min(1,(now-started)/600);
          node.textContent=String(Math.round(value*progress));
          if(progress<1)requestAnimationFrame(frame);
        }
        requestAnimationFrame(frame);
      },(3-rank)*600);
    }
  }
  const visual=document.createElement('div');
  visual.className='live-confetti';visual.setAttribute('aria-hidden','true');
  for(let i=0;i<24;i++){
    const piece=document.createElement('span');
    piece.style.setProperty('--x',(i*37%100)+'%');
    piece.style.setProperty('--delay',(1.1+i*.025)+'s');
    piece.style.setProperty('--particle',i%3?'#d4a853':'#60a5fa');
    visual.append(piece);
  }
  $('#s-end').querySelector('.live-confetti')?.remove();
  $('#s-end').append(visual);
  $('#liveReview').innerHTML=d.review.slice().sort((a,b)=>(b.total-b.correct)-(a.total-a.correct)).map(q=>
    `<div class="row"><span>${q.index}. ${esc(q.text)}</span><b>${q.correct}/${q.total} туура</b></div>`).join('');
  $('#diplomaButton').hidden=$('#diplomaChoice').hidden=!t.length;
  $('#diplomaSelect').replaceChildren(...t.map((player,i)=>new Option(player.rank+'-орун · '+player.name,i)));
  $('#diplomaButton').onclick=()=>{
    const player=t[Number($('#diplomaSelect').value)];
    if(!player)return;
    $('#diploma').innerHTML=`<h1>AGARTUU LIVE</h1><h2>Диплом</h2><p>${player.rank}-орун</p><h2>${esc(player.name)}</h2><p>${player.score} упай</p>`;
    document.body.classList.add('live-diploma');
    try{window.print()}finally{document.body.classList.remove('live-diploma')}
  };
  $('#finalBoard').innerHTML=d.leaderboard.map(p=>`<div class="row top${p.rank<=3?p.rank:''}"><span>#${p.rank} ${esc(p.name)}</span><span>${p.score} упай · ${p.correct}/${d.total} туура</span></div>`).join('');
}
socket?.on('game:finished',showFinal);

/* ---- Байланыш үзүлүп кайра туташса ---- */
function resume(){
  let saved;try{saved=JSON.parse(sessionStorage.getItem('ort_host')||'null')}catch(e){}
  if(!saved||!saved.code)return;
  socket.emit('host:resume',saved,res=>{
    if(!res?.ok){sessionStorage.removeItem('ort_host');return}
    room=saved;fetch('/api/info').then(r=>r.json()).then(j=>{info=j;pickJoinBase();drawJoin()}).catch(()=>{});
    if(['lobby','countdown'].includes(res.status)){renderLobby(res.state);show('s-lobby');if(res.status==='lobby')sound?.scene('lobby')}
    else if(res.question){showQuestion(res.question);if(res.reveal)showReveal(res.reveal)}
    else if(res.result)showFinal(res.result);
  });
}
$('#fs').onclick=()=>{(document.documentElement.requestFullscreen||document.documentElement.webkitRequestFullscreen)?.call(document.documentElement)};
