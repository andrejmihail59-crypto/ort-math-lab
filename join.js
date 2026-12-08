/* Окуучунун телефону: код + ат → суроолорго жооп. */
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const SHAPES=['▲','◆','●','■','★'];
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
    if(res.status==='question'&&res.question){showQuestion(res.question,res.answered)}
    else if(res.status==='finished')show('s-end');
    else show('s-wait');
  });
}
$('#join').onclick=()=>join(false);
$('#name').addEventListener('keydown',e=>{if(e.key==='Enter')join(false)});
$('#code').addEventListener('keydown',e=>{if(e.key==='Enter')$('#name').focus()});

function startClock(endsAt){
  clearInterval(clock);const total=endsAt-(Date.now()+offset);
  const tick=()=>{const left=Math.max(0,endsAt-(Date.now()+offset));$('#qTimer').textContent=Math.ceil(left/1000);$('#qBar').style.width=(total>0?Math.min(100,left/total*100):0)+'%';if(left<=0)clearInterval(clock)};tick();clock=setInterval(tick,200);
}
function showQuestion(d,already){
  offset=d.serverNow-Date.now();answered=!!already;const q=d.question;show('s-q');
  $('#qCount').textContent=`Суроо ${d.index} / ${d.total}`;$('#qText').textContent=q.question;
  $('#qPassage').textContent=q.passage?(q.passageTitle?q.passageTitle+'\n':'')+q.passage:'';$('#qPassage').classList.toggle('hide',!q.passage);
  $('#qDiagram').innerHTML=q.diagram||'';
  $('#qOpts').innerHTML=q.options.map((o,i)=>`<button class="opt c${i%5} ${answered?'':'tap'}" data-i="${i}" ${answered?'disabled':''}><span class="sh">${'АБВГД'[i]}</span><span>${q.columns?'':esc(o)}</span></button>`).join('');
  $('#sent').classList.toggle('hide',!answered);
  $('#qOpts').querySelectorAll('.opt').forEach(b=>b.onclick=()=>answer(+b.dataset.i,b));
  startClock(d.endsAt);
}
function answer(i,btn){
  if(answered)return;answered=true;
  $('#qOpts').querySelectorAll('.opt').forEach(b=>{b.disabled=true;b.classList.remove('tap');if(b!==btn)b.classList.add('dim')});
  socket.emit('player:answer',{choice:i},res=>{
    if(!res?.ok){$('#sent').innerHTML='<b>'+esc(res?.error||'Жооп кабыл алынган жок')+'</b>';$('#sent').classList.remove('hide');return}
    $('#sent').classList.remove('hide');if(navigator.vibrate)navigator.vibrate(40);
  });
}
socket?.on('question:new',d=>showQuestion(d,false));
socket?.on('player:result',d=>{
  clearInterval(clock);show('s-res');
  const box=$('#resBox');
  box.className='result '+(!d.answered?'skip':d.correct?'ok':'no');
  box.innerHTML=(!d.answered?'<p class="big">⏰</p><h2>Убакыт бүттү</h2>':d.correct?'<p class="big">✅</p><h2>Туура!</h2>':'<p class="big">❌</p><h2>Туура эмес</h2>')+
   `<div class="stat3"><span>+${d.points} упай</span><span>Жалпы: ${d.score}</span><span>${d.rank}-орун / ${d.of}</span>${d.streak>1?`<span>🔥 ${d.streak} катар</span>`:''}</div>`;
  const right=$('#qOpts').querySelectorAll('.opt')[d.correctIndex];
  $('#resExp').innerHTML=`<b>Туура жооп:</b> ${SHAPES[d.correctIndex%5]} ${esc(right?right.querySelectorAll('span')[1].textContent:'')}`+(d.explanation?`<div class="expl">${esc(d.explanation)}</div>`:'');
  $('#resExp').classList.remove('hide');
});
socket?.on('game:finished',d=>{
  clearInterval(clock);show('s-end');
  $('#endMe').textContent=d.me?`${d.me.rank}-орун · ${d.me.score} упай · ${d.me.correct}/${d.total} туура`:'';
  $('#endEmoji').textContent=d.me?.rank===1?'🥇':d.me?.rank===2?'🥈':d.me?.rank===3?'🥉':'🏁';
  $('#endBoard').innerHTML='<h3>Алдыңкылар</h3>'+d.leaderboard.map(p=>`<div class="row top${p.rank<=3?p.rank:''}"><span>#${p.rank} ${esc(p.name)}</span><span>${p.score}</span></div>`).join('');
  localStorage.removeItem('ort_player');
});
socket?.on('player:kicked',()=>{localStorage.removeItem('ort_player');alert('Мугалим сени бөлмөдөн чыгарды.');location.href='join.html'});
socket?.on('host:left',()=>{$('#err').textContent='Мугалим бөлмөнү жапты.';show('s-join')});
