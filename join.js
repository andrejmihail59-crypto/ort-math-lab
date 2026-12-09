/* Окуучунун телефону: код + ат → суроолорго жооп. */
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const SHAPES=['▲','◆','●','■','★'];
const sound=window.AGARTUU_SOUND;
let warned=false,paused=false,countdown;
const socket=window.io?io({transports:['websocket','polling']}):null;
let me={code:'',playerId:'',name:''},clock=null,offset=0,answered=false;
function show(id){document.querySelectorAll('.screen').forEach(s=>s.classList.toggle('on',s.id===id))}
function setConn(ok){const c=$('#conn');c.textContent=ok?'Туташты ✓':'Туташкан жок…';c.className='pill '+(ok?'ok':'warn')}

const params=new URLSearchParams(location.search);
const urlCode=(params.get('room')||'').toUpperCase();
if(urlCode)$('#code').value=urlCode;
try{const s=JSON.parse(localStorage.getItem('ort_player')||'null');if(s&&s.code===urlCode){me=s;$('#name').value=s.name||''}else if(s&&!urlCode){$('#name').value=s.name||''}}catch(e){}

if(!socket){$('#err').textContent='Сервер табылган жок. Мугалим берген интернет даректи же QR ды колдон.';$('#join').disabled=true}
else{
  socket.on('connect',()=>{setConn(true);if(me.playerId&&me.code)join(true)});
  socket.on('disconnect',()=>setConn(false));
  socket.on('connect_error',()=>setConn(false));
}

function join(silent){
  const code=$('#code').value.trim().toUpperCase()||me.code,name=$('#name').value.trim();
  if(!silent&&(!code||!name)){$('#err').textContent='Кодду жана атыңды жаз';return}
  const sameRoom=me.code===code;
  socket.emit('player:join',{code,name,playerId:sameRoom?me.playerId:undefined},res=>{
    if(!res?.ok){if(!silent)$('#err').textContent=res?.error||'Кошулуу мүмкүн болгон жок';else{localStorage.removeItem('ort_player');me={code:'',playerId:'',name:''}}return}
    me={code:res.code,playerId:res.playerId,name:res.name};localStorage.setItem('ort_player',JSON.stringify(me));
    $('#err').textContent='';$('#hello').textContent='Сен кирдиң, '+res.name+'!';
    if(res.question){showQuestion(res.question,res.answered);if(res.result)showResult(res.result)}
    else if(res.final)showFinal(res.final);
    else{show('s-wait');if(res.status==='lobby')sound?.scene('lobby');}
  });
}
$('#join').onclick=()=>join(false);
$('#name').addEventListener('keydown',e=>{if(e.key==='Enter')join(false)});
$('#code').addEventListener('keydown',e=>{if(e.key==='Enter')$('#name').focus()});

function startClock(endsAt){
  clearInterval(clock);const total=endsAt-(Date.now()+offset);
  const tick=()=>{const left=Math.max(0,endsAt-(Date.now()+offset));$('#qTimer').textContent=Math.ceil(left/1000);$('#qBar').style.width=(total>0?Math.min(100,left/total*100):0)+'%';if(!warned&&left<=5000&&left>0){warned=true;sound?.effect('last')}if(left<=0)clearInterval(clock)};tick();clock=setInterval(tick,200);
}
function showQuestion(d,already){
  paused=!!d.paused;warned=false;
  offset=d.serverNow-Date.now();answered=!!already;const q=d.question;show('s-q');
  $('#qCount').textContent=`Суроо ${d.index} / ${d.total}`;window.AGARTUU_MATH.text($('#qText'),q.question);
  $('#qPassage').textContent=q.passage?(q.passageTitle?q.passageTitle+'\n':'')+q.passage:'';$('#qPassage').classList.toggle('hide',!q.passage);
  $('#qDiagram').innerHTML=q.diagram||'';
  if(q.image){
    const image=new Image();image.src=q.image;image.alt='Суроонун тиркелген сүрөтү';image.className='live-question-image';
    $('#qDiagram').append(image);
  }
  $('#qOpts').innerHTML=q.options.map((o,i)=>`<button class="opt c${i%5} ${answered?'':'tap'}" data-i="${i}" ${answered||paused?'disabled':''}><span class="sh">${'АБВГД'[i]}</span><span>${q.columns?'':esc(o)}</span></button>`).join('');
  if(!q.columns)$('#qOpts').querySelectorAll('.opt').forEach((option,i)=>window.AGARTUU_MATH.text(option.querySelector('span:nth-child(2)'),q.options[i]));
  $('#sent').classList.toggle('hide',!answered);
  $('#qOpts').querySelectorAll('.opt').forEach(b=>b.onclick=()=>answer(+b.dataset.i,b));
  if(paused)pauseClock(d.remaining);else{sound?.scene('question');startClock(d.endsAt)}
}
function answer(i,btn){
  if(answered||paused)return;answered=true;
  $('#qOpts').querySelectorAll('.opt').forEach(b=>{b.disabled=true;b.classList.remove('tap');if(b!==btn)b.classList.add('dim')});
  socket.emit('player:answer',{choice:i},res=>{
    if(!res?.ok){if(paused)answered=false;$('#sent').innerHTML='<b>'+esc(res?.error||'Жооп кабыл алынган жок')+'</b>';$('#sent').classList.remove('hide');return}
    $('#sent').classList.remove('hide');if(navigator.vibrate)navigator.vibrate(40);
  });
}
function pauseClock(remaining){
  paused=true;clearInterval(clock);sound?.scene(null);
  $('#qTimer').textContent=Math.ceil(remaining/1000)+' · Тыныгуу';
  $('#qOpts').querySelectorAll('button').forEach(button=>button.disabled=true);
}
socket?.on('game:started',data=>{
  sound?.scene(null);sound?.effect('countdown');
  clearInterval(countdown);
  let remaining=data.countdown;
  $('#joinCountdown').textContent=remaining;
  countdown=setInterval(()=>{
    $('#joinCountdown').textContent=--remaining>0?remaining:'';
    if(remaining<=0)clearInterval(countdown);
  },1000);
});
socket?.on('question:pause',d=>pauseClock(d.remaining));
socket?.on('question:continue',d=>{
  paused=false;offset=d.serverNow-Date.now();
  $('#qOpts').querySelectorAll('button').forEach(button=>button.disabled=answered);
  sound?.scene('question');startClock(d.endsAt);
});
socket?.on('question:new',d=>showQuestion(d,false));
function showResult(d){
  clearInterval(clock);sound?.scene(null);sound?.effect(d.correct?'correct':'incorrect');show('s-res');
  const box=$('#resBox');
  box.className='result '+(!d.answered?'skip':d.correct?'ok':'no');
  box.innerHTML=(!d.answered?'<p class="big">⏰</p><h2>Убакыт бүттү</h2>':d.correct?'<p class="big">✅</p><h2>Туура!</h2>':'<p class="big">❌</p><h2>Туура эмес</h2>')+
   `<div class="stat3"><span>+${d.points} упай</span><span>Жалпы: ${d.score}</span><span>${d.rank}-орун / ${d.of}</span>${d.streak>1?`<span>🔥 ${d.streak} катар</span>`:''}</div>`;
  const right=$('#qOpts').querySelectorAll('.opt')[d.correctIndex];
  $('#resExp').innerHTML=`<b>Туура жооп:</b> ${SHAPES[d.correctIndex%5]} ${esc(right?right.querySelectorAll('span')[1].textContent:'')}`+(d.explanation?`<div class="expl">${esc(d.explanation)}</div>`:'');
  $('#resExp').classList.remove('hide');
}
socket?.on('player:result',showResult);
function showFinal(d){
  clearInterval(clock);sound?.scene(null);sound?.effect('finale');show('s-end');
  $('#endMe').textContent=d.me?`${d.me.rank}-орун · ${d.me.score} упай · ${d.me.correct}/${d.total} туура`:'';
  $('#endEmoji').textContent=d.me?.rank===1?'🥇':d.me?.rank===2?'🥈':d.me?.rank===3?'🥉':'🏁';
  $('#endBoard').innerHTML='<h3>Алдыңкылар</h3>'+d.leaderboard.map(p=>`<div class="row top${p.rank<=3?p.rank:''}"><span>#${p.rank} ${esc(p.name)}</span><span>${p.score}</span></div>`).join('');
}
socket?.on('game:finished',showFinal);
socket?.on('player:kicked',()=>{localStorage.removeItem('ort_player');alert('Мугалим сени бөлмөдөн чыгарды.');location.href='join.html'});
socket?.on('host:left',()=>{$('#err').textContent='Мугалим бөлмөнү жапты.';show('s-join')});
