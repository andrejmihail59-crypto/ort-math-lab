const t = window.AGARTUU_I18N?.t || (ky => ky);
/* Мугалим экраны: бөлмө ачат, QR/код көрсөтөт, суроолорду башкарат. */
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const sound=window.AGARTUU_SOUND;
const nexus=window.AGARTUU_NEXUS;
const savedId=new URLSearchParams(location.search).get('test');
let paused=false, warned=false, stopPortal, questionSeconds=30, finalGame;
const socket=window.io?io():null;
let variant='ort',info={lan:[],topics:[]},room={code:'',hostKey:''},clock=null,clockOffset=0,joinBase=location.origin;

const show=nexus.show;
function setConn(ok){const c=$('#conn');c.textContent=ok?t("Серверге туташты ✓","Подключено к серверу ✓"):t("Туташкан жок…","Нет подключения…");c.className='pill '+(ok?'ok':'warn')}

if(!socket||location.protocol==='file:'){ $('#noServer').classList.remove('hide'); $('#create').disabled=true; setConn(false); }
else{
  socket.on('connect',()=>{setConn(true);resume()});
  socket.on('disconnect',()=>setConn(false));
  socket.on('connect_error',()=>setConn(false));
  fetch('/api/account/me',{cache:'no-store'}).then(r=>r.json()).then(j=>{
    if (j.email) window.AGARTUU_I18N?.activate(j.profile?.language);
    if(!$('#organizerName').value&&j.profile?.name)$('#organizerName').value=j.profile.name;
  }).catch(()=>{}).finally(loadTopicInfo);
}

function loadTopicInfo(){
  const language=document.documentElement.lang==='ru'?'ru':'ky';
  fetch('/api/info?language='+language,{cache:'no-store'}).then(r=>r.json()).then(j=>{
    if ((document.documentElement.lang==='ru'?'ru':'ky')!==language) return;
    info=j;
    fillTopics();
    preselectTopic();capacity25();
  }).catch(()=>{});
}
window.addEventListener('ag:language',()=>{setConn(socket?.connected);loadTopicInfo()});

function preselectTopic(){const t=new URLSearchParams(location.search).get('topic');if(!t||!info.topics.some(x=>x.id===t))return;document.querySelector('.variant[data-v="topic"]').click();$('#topic').value=t}
function fillTopics(){
  const groups={A:t("1. Колонкалар","1. Сравнения"),B:t("2. Математика","2. Математика"),C:t("3. Аналогия жана сүйлөм толуктоо","3. Аналогии и дополнение предложений"),D:t("4. Окуп түшүнүү","4. Чтение и понимание"),E:t("5. Грамматика","5. Грамматика")};
  $('#topic').innerHTML=Object.entries(groups).map(([k,l])=>`<optgroup label="${l}">${info.topics.filter(t=>t.sec===k&&t.count>0).map(t=>`<option value="${t.id}">${esc(document.documentElement.lang==='ru' ? window.AGARTUU_TOPIC_TITLES_RU?.[t.id] || t.title : t.title)} (${t.count})</option>`).join('')}</optgroup>`).join('');
}

let serial25=0;
async function capacity25(){
  const stamp=++serial25, out=$('#capacity25'),count=$('#count');
  const reset=(max)=>{
    const before=Number(count.value);
    const sizes=[...new Set([1,2,3,5,10,15,20,25,30,Math.min(30,max)])].filter(x=>x>0&&x<=max).sort((a,b)=>a-b);
    count.replaceChildren(...sizes.map(v=>new Option(v,v)));
    count.value=String(sizes.includes(before)?before:(before?sizes.at(-1):Math.min(max,5)));
  };
  if(variant!=='topic'){reset(30);$('#create').disabled=false;return}
  const ids=[...$('#topic').selectedOptions].map(o=>o.value);
  $('#create').disabled=true;
  if(!ids.length||ids.length>30){out.textContent=t('1–30 теманы тандаңыз','Выберите 1–30 тем');return}
  out.textContent='…';
  const query=new URLSearchParams({language:document.documentElement.lang,topics:ids.join(','),difficulty:$('#difficulty14').value,params:Number($('#param25').checked)});
  try{
    const res=await fetch('/api/info?'+query,{cache:'no-store'});
    const data=await res.json();
    if(!res.ok||!Number.isInteger(data.count))throw Error();
    if(serial25!==stamp)return;
    out.textContent=t('Жеткиликтүү','Доступно')+' · '+data.count+'   /   '+t('Тапшырма түрлөрү','Типов заданий')+' · '+data.families;
    reset(data.count);$('#create').disabled=!data.count;
  }catch{if(serial25===stamp)out.textContent=t('Кайра тандаңыз','Выберите тему повторно')}
}
for(const selector of ['#topic','#difficulty14','#param25'])$(selector).addEventListener('change',capacity25);

document.querySelectorAll('.variant').forEach(v=>v.onclick=()=>{
  document.querySelectorAll('.variant').forEach(x=>x.classList.remove('active'));v.classList.add('active');variant=v.dataset.v;
  $('#topicRow').classList.toggle('hide',variant!=='topic');$('#customRow').classList.toggle('hide',variant!=='custom');
  $('#subjectRow').classList.toggle('hide',variant!=='subject');
  $('#savedLabel').classList.toggle('hide',variant!=='saved');
  $('#count').disabled=$('#seconds').disabled=variant==='saved'||variant==='custom';
  $('#seconds').disabled=variant==='saved';
  capacity25();
  $('#countHint').textContent=variant==='ort'?t("ОРТ: ар бир бөлүмдөн ушунча суроо (жалпы ×5).","ОРТ: столько вопросов в каждом разделе (всего ×5)."):t("Бардыгы болуп ушунча суроо.","Общее количество вопросов.");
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
  if(!test){$('#setupErr').textContent=t("Сакталган тест табылган жок.","Сохранённый тест не найден.");return}
  $('#savedVariant').classList.remove('hide');$('#savedVariant').click();
  $('#savedLabel').textContent=test.name+' · '+test.questions.length+t(" суроо · "," заданий · ")+test.seconds+t(" сек"," сек");
}).catch(()=>{$('#setupErr').textContent=t("Сакталган тест жүктөлгөн жок.","Не удалось загрузить сохранённый тест.")});

 /* ---- QR ---- */
async function makeQR(el,text){
  el.innerHTML='<div style="background:#fff;color:#1e3a8a;border-radius:14px;padding:24px;font-size:14px">' + t('QR даярдалууда…','Подготовка QR-кода…') + '</div>';
  try {
    const response=await fetch('/api/qr?text='+encodeURIComponent(text));
    if(!response.ok) throw new Error('QR API error');
    const data=await response.json();
    if(!data.ok||!data.dataUrl) throw new Error('QR data missing');
    const img=new Image();img.width=img.height=230;img.alt=t("Таймашка кошулуу QR коду","QR-код для входа в турнир");img.src=data.dataUrl;
    el.replaceChildren(img);
  } catch(e) {
    el.innerHTML='<div style="background:#fff;color:#18233b;border-radius:14px;padding:16px;font-size:14px">' + t('QR түзүлбөй калды. Кодду колдонуңуз','Не удалось создать QR-код. Введите код комнаты') + ' <b>'+esc(room.code)+'</b></div>';
  }
}
const QR=window.ORT_QR_MODE;
const onlineHere=!!QR.publicOrigin(location.origin);
const modeEl=$('#networkMode');modeEl.value=onlineHere?'online':'lan';
// Hosted and local rooms are separate. The host must actually navigate to the public server.
if(onlineHere){modeEl.querySelector('option[value="lan"]').disabled=true;}
try{$('#publicURL').value=localStorage.getItem('ort_public_host_v1')||'';}catch{}
function modeStatus(){const online=modeEl.value==='online';$('#publicSetup').classList.toggle('hide',!online||onlineHere);$('#networkStatus').textContent=online?(onlineHere?t("Коомдук HTTPS дарек: ","Публичный HTTPS-адрес: ")+location.origin+t(" — QR ушул серверде ачылат."," — QR-код ведёт на этот сервер."):t("Онлайн серверге адегенде өт. Бул түзмөктөгү локалдык бөлмө интернеттен ачылбайт.","Сначала откройте онлайн-сервер. Локальная комната недоступна через интернет.")):t("Окуучулар мугалим менен бир Wi-Fi тармагында болушу керек.","Ученики и учитель должны быть в одной сети Wi-Fi.");}
modeEl.onchange=modeStatus;modeStatus();
$('#openPublic').onclick=()=>{const base=QR.publicOrigin($('#publicURL').value.trim());if(!base){$('#networkStatus').textContent=t("Коомдук HTTPS доменин туура жаз. localhost жана жергиликтүү IP жарабайт.","Укажите общедоступный HTTPS-домен. localhost и локальные IP не подходят.");return;}try{localStorage.setItem('ort_public_host_v1',base)}catch{}location.assign(QR.hostLink(base,variant==='topic'?$('#topic').value:new URLSearchParams(location.search).get('topic')));};
function joinUrl(){return QR.roomLink(joinBase,room.code)}
function drawJoin(){
  const u=joinUrl();$('#code').textContent=room.code;$('#joinUrl').textContent=u;$('#joinUrl').href=u;
  $('#joinHost').textContent=joinBase.replace(/^https?:\/\//,'')+'/join.html';makeQR($('#qr'),u);
}
$('#copyJoin').onclick=async()=>{try{await navigator.clipboard.writeText(joinUrl());$('#copyStatus').textContent=t("Шилтеме көчүрүлдү.","Ссылка скопирована.")}catch{$('#copyStatus').textContent=t("Жогорудагы шилтемени кол менен көчүр.","Скопируйте ссылку выше вручную.")}};
function pickJoinBase(){
  $('#lanRow').classList.add('hide');
  if(onlineHere){joinBase=location.origin;$('#lobbyInfo').textContent=t("Интернет режими: окуучулар өзүнүн мобилдик интернети же башка Wi-Fi аркылуу кошула алат. Сервер иштеп турушу керек.","Ученики могут подключиться через мобильную сеть или другой Wi-Fi, пока сервер работает.");return;}
  const h=location.hostname;
  if((h==='localhost'||h==='127.0.0.1'||h==='[::1]')&&info.lan?.length){
    joinBase=info.lan[0];
    if(info.lan.length>1){$('#lanRow').classList.remove('hide');$('#lanSel').innerHTML=info.lan.map(x=>`<option>${esc(x)}</option>`).join('');$('#lanSel').onchange=e=>{joinBase=e.target.value;drawJoin()}}
  }else joinBase=location.origin;
  $('#lobbyInfo').textContent=t("Жергиликтүү режим: бир Wi-Fi керек. Эгер QR localhost болуп калса, тармак дарегин текшер. Өз интернетинен кошулуу үчүн коомдук HTTPS серверин ач.","В локальном режиме нужна общая сеть Wi-Fi. Если QR-код указывает на localhost, проверьте сетевой адрес. Для подключения через интернет откройте публичный HTTPS-сервер.");
}

/* ---- Бөлмө ачуу ---- */
for(const button of document.querySelectorAll('[data-theme-choice]')){
  button.onclick=()=>nexus.setTheme(button.dataset.themeChoice);
}
function timerOptions(select, seconds){
  const values=[...new Set([5,10,15,20,30,45,60,90,120,180,seconds])].sort((a,b)=>a-b);
  select.replaceChildren(...values.map(value=>new Option(value+t(" сек"," сек"),value)));
  select.value=seconds;
}
for(const id of ['#lobbySeconds','#nextSeconds']){
  const select=$(id);
  select.onchange=()=>{
    if(!socket?.connected){select.value=select.dataset.seconds;return}
    socket.timeout(6000).emit('host:timer',{seconds:Number(select.value)},(error,res)=>{
      if(error||!res?.ok){select.value=select.dataset.seconds;return}
      select.dataset.seconds=res.seconds;
    });
  };
}
function setTimer(select, seconds){
  select.dataset.seconds=seconds;
  timerOptions(select,seconds);
}

$('#create').onclick=()=>{
  $('#setupErr').textContent='';
  if(modeEl.value==='online'&&!onlineHere){$('#setupErr').textContent=t("Адегенде онлайн HTTPS серверди ач. Локалдык бөлмө башка интернеттен жеткиликсиз.","Сначала откройте HTTPS-сервер. Локальная комната недоступна из другой сети.");return;}
  if(!socket||!socket.connected){$('#setupErr').textContent=t("Серверге туташкан жок. Бир аз күтүп кайра бас.","Нет подключения к серверу. Повторите через несколько секунд.");return}
  let custom=null;if(variant==='custom'){custom=$('#customQuestions').value.trim().split(/\n/).filter(Boolean).map(line=>{const a=line.split('|').map(x=>x.trim());return {question:a[0],options:a.slice(1,5),answer:Number(a[5])-1}});if(!custom.length||custom.length>30||custom.some(q=>!q.question||q.options.length!==4||q.options.some(x=>!x)||!Number.isInteger(q.answer)||q.answer<0||q.answer>3)){$('#setupErr').textContent=t("Ар бир саптагы 6 бөлүктү жана жооптун 1–4 номерин текшер.","Проверьте шесть полей в каждой строке и номер ответа от 1 до 4.");return}}
  $('#create').disabled=true;
  socket.timeout(10000).emit('host:create',{variant,language:document.documentElement.lang,custom,contest:$('#contestName').value,organizer:$('#organizerName').value,theme:document.body.dataset.theme,playMode:$('#playMode').value,count:+$('#count').value,seconds:+$('#seconds').value,params:$('#param25').checked,difficulty:$('#difficulty14').value,topicId:variant==='topic'?$('#topic').value||null:null,topicIds:variant==='topic'||variant==='subject'?[...(variant==='topic'?$('#topic'):$('#liveSubjectTopic')).selectedOptions].map(option=>option.value):[],subject:$('#liveSubject').value,testId:savedId},(error,res)=>{
    $('#create').disabled=false;
    if(error||!res?.ok){$('#setupErr').textContent=res?.error||t("Бөлмө ачылган жок","Комната не открылась");return}
    room={code:res.code,hostKey:res.hostKey,total:res.total};
    sessionStorage.setItem('ort_host',JSON.stringify(room));
    pickJoinBase();drawJoin();renderLobby(res.state);show('s-lobby');sound?.scene('lobby');
  });
};
function renderLobby(state){
  nexus.setTheme(state.variant?.theme);
  const players=state.players||[];
  nexus.count($('#pCount'),players.length);
  const capacity = $('#lobbyCapacity');
  capacity.hidden = state.participantLimit==null;
  capacity.textContent = capacity.hidden ? '' : t('Бош орундар ', 'Свободные места ') +
    Math.max(0,state.participantLimit-state.occupied) + ' / ' + state.participantLimit;
  nexus.avatars($('#orbitAvatars'),players);
  setTimer($('#lobbySeconds'),state.seconds||30);
  const list=$('#players');
  list.replaceChildren(...players.map((player,index)=>{
    const item=document.createElement('span');
    item.className='chip';
    const kick=document.createElement('button');
    kick.type='button';
    kick.textContent='×';
    kick.setAttribute('aria-label',player.name+t(" — бөлмөдөн чыгаруу"," — удалить из комнаты"));
    kick.onclick=()=>{if(socket.connected&&confirm(player.name+t(" бөлмөдөн чыгарылсынбы?"," — удалить из комнаты?")))socket.emit('host:kick',{id:player.id})};
    item.append(nexus.avatar(player.seat??index),document.createTextNode(player.name+(player.team?' · '+player.team:'')),kick);
    return item;
  }));
  if(!players.length)list.textContent=t("Окуучуларды күтүүдө…","Ожидание учеников…");
  const starting=state.status==='countdown';
  $('#start').disabled=starting||players.length<(state.variant?.playMode==='teams'?2:1);
  $('#cancel').disabled=$('#lobbySeconds').disabled=starting;
}
socket?.on('lobby:update',state=>{if(state.code===room.code)renderLobby(state)});
$('#start').onclick=()=>{if(socket.connected)socket.emit('host:start',res=>{if(!res?.ok)alert(res?.error||t("Баштоо мүмкүн болгон жок","Не удалось начать"))})};
$('#cancel').onclick=()=>{
  if(!socket.connected||!confirm(t("Бөлмө жабылсынбы?","Закрыть комнату?")))return;
  socket.emit('host:cancel',res=>{if(res?.ok){sessionStorage.removeItem('ort_host');location.reload()}});
};
function launch(data){
  sound?.scene(null);sound?.effect('countdown');
  $('#start').disabled=$('#cancel').disabled=$('#lobbySeconds').disabled=true;
  stopPortal?.();
  stopPortal=nexus.portal(data,$('#liveCountdown'));
}
socket?.on('game:started',launch);
$('#again').onclick=()=>{sessionStorage.removeItem('ort_host');location.reload()};

/* ---- Суроо ---- */
function startClock(endsAt){
  clearInterval(clock);
  const tick=()=>{
    const left=Math.max(0,endsAt-(Date.now()+clockOffset));
    nexus.timer(left,questionSeconds);
    if(!warned&&left<=5000&&left>0){warned=true;sound?.effect('last')}
    if(left<=0)clearInterval(clock);
  };
  clock=setInterval(tick,160);
  tick();
}
function updateProgress(progress){
  $('#qAns').textContent=`${progress.answered} / ${progress.players} ${t("жооп берди","ответили")}`;
  $('#responseProgress').max=Math.max(1,progress.players);
  $('#responseProgress').value=progress.answered;
}
function showQuestion(data){
  stopPortal?.();
  warned=false;
  paused=!!data.paused;
  questionSeconds=data.seconds||30;
  nexus.setTheme(data.theme);
  clockOffset=data.serverNow-Date.now();
  const question=data.question;
  nexus.renderQuestion(question,false);
  show('s-q');
  $('#qCount').textContent=`${t("Суроо","Вопрос")} ${data.index} / ${data.total}`;
  nexus.route(data.index,data.total,data.leaders);
  $('#qSec').textContent=question.section||question.category||'';
  $('#qSec').classList.toggle('hide',!$('#qSec').textContent);
  $('#revealBox').classList.add('hide');
  $('#pause').hidden=false;
  $('#pause').textContent=t("Тыныгуу","Пауза");
  $('#nextTimerLabel').hidden=true;
  $('#next').textContent=t("Жоопту көрсөтүү","Показать ответ");
  $('#next').disabled=false;
  $('#commandError').textContent='';
  updateProgress({answered:0,players:Number($('#pCount').textContent)||0});
  if(paused)pauseClock(data.remaining);
  else{sound?.scene('question');startClock(data.endsAt)}
}
socket?.on('question:new',showQuestion);
function pauseClock(remaining){
  paused=true;
  clearInterval(clock);sound?.scene(null);
  $('#pause').textContent=t("Улантуу","Продолжить");
  $('#next').disabled=true;
  nexus.timer(remaining,questionSeconds,true);
}
socket?.on('question:pause',data=>pauseClock(data.remaining));
socket?.on('question:continue',data=>{
  paused=false;$('#pause').textContent=t("Тыныгуу","Пауза");$('#next').disabled=false;
  clockOffset=data.serverNow-Date.now();sound?.scene('question');startClock(data.endsAt);
});
function command(event){
  if(!socket?.connected){$('#commandError').textContent=t("Серверге туташкан жок.","Нет связи с сервером.");return}
  socket.timeout(6000).emit(event,(error,result)=>{
    $('#commandError').textContent=error||!result?.ok?t("Аракет аткарылган жок. Кайра аракет кылыңыз.","Действие не выполнено. Попробуйте снова."):'';
  });
}
$('#pause').onclick=()=>command(paused?'host:continue':'host:pause');
$('#finishLive').onclick=()=>{if(confirm(t("Таймашты аяктайсыңбы?","Завершить турнир?")))command('host:finish')};
socket?.on('question:progress',updateProgress);
function rowName(player){
  return `<span data-private-name><span class="private-name">${esc(player.name)}</span><span class="stage-name">${esc(player.stageName??(t("Катышуучу ","Участник ")+player.rank))}</span></span>`;
}
function showReveal(data){
  $('#leaders24').hidden=true;
  clearInterval(clock);sound?.scene(null);sound?.effect('ranking');
  $('#pause').hidden=true;
  $('#qTimer').textContent='✓';
  $('#timerStatus').textContent=t("Жыйынтык","Результат");
  $('#qOpts').querySelectorAll('.opt').forEach((element,index)=>{
    element.classList.toggle('dim',index!==data.correctIndex);
    element.classList.toggle('right',index===data.correctIndex);
    element.querySelector('.cnt')?.remove();
    const count=document.createElement('span');
    count.className='cnt';count.textContent=data.counts[index]||0;
    element.append(count);
  });
  updateProgress(data);
  window.AGARTUU_MATH.text($('#expl'),data.explanation||'');
  $('#expl').classList.toggle('hide',!data.explanation);
  $('#top5').innerHTML=data.top.map(p=>`<div class="row"><span>#${p.rank} ${rowName(p)}</span><span>${p.score} ${t("упай","баллов")}</span></div>`).join('');
  $('#revealBox').classList.remove('hide');
  $('#next').textContent=data.last?t("Жыйынтыкты көрсөтүү","Показать результаты"):t("Кийинки суроо →","Следующий вопрос →");
  $('#nextTimerLabel').hidden=data.last;
  setTimer($('#nextSeconds'),questionSeconds);
}
socket?.on('question:reveal',showReveal);
$('#next').onclick=()=>command('host:next');

/* ---- Жыйынтык ---- */
function showFinal(data){
  finalGame=data.gameId;
  $('#diplomaButton').hidden=$('#diplomaChoice').hidden=true;
  $('#certificateStatus').textContent='';

  stopPortal?.();clearInterval(clock);show('s-end');sound?.scene(null);
  if(data.theme)nexus.setTheme(data.theme);
  const key=window.ORT_PROFILE12.key('ort12_qr_history');
  try{
    const history=JSON.parse(localStorage.getItem(key)||'[]');
    if(!history.some(game=>game.id&&game.id===data.gameId)){
      history.push({id:data.gameId,date:data.date||new Date().toISOString(),total:data.total,leaderboard:data.leaderboard,teams:data.teams||[]});
      localStorage.setItem(key,JSON.stringify(history.slice(-100)));
    }
  }catch{}
  $('#teamBoard12').innerHTML=(data.teams||[]).map(team=>`<div class="row"><b>${esc(team.name)} · ${team.members} ${t("катышуучу","участников")}</b><span>${team.score} ${t("орточо упай","в среднем")}</span></div>`).join('');
  $('#exportQR12').onclick=()=>{
    const cell=value=>'"'+String(value??'').replace(/^[\s]*[=+@-]/,"'$&").replace(/"/g,'""')+'"';
    const rows=[[t("Орун","Место"),t("Псевдоним","Псевдоним"),t("Команда","Команда"),t("Упай","Баллы"),t("Туура","Верных"),t("Жалпы","Всего")],...data.leaderboard.map(p=>[p.rank,p.stageName??(t("Катышуучу ","Участник ")+p.rank),p.team,p.score,p.correct,data.total])];
    const csv=rows.map(line=>line.map(cell).join(';')).join('\r\n');
    nexus.download(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}),'AGARTUU-NEXUS.csv');
  };
  nexus.podium(data.leaderboard.map(p=>({...p,stageName:p.stageName??(t("Катышуучу ","Участник ")+p.rank)})),data.total);
  $('#stageBoard24').open=false;
  $('#stageBoard24 div').innerHTML=data.leaderboard.map(p=>`<div class="row"><span>#${p.rank} ${esc(p.stageName??t('Катышуучу ','Участник ')+p.rank)}</span><strong>${p.score} · ${p.correct}/${data.total}</strong></div>`).join('');
  $('#replay').onclick=()=>{ $('#stageBoard24').open=false;nexus.animateStage($('#gloryStage')) };
  $('#replay').click();
  $('#liveReview').innerHTML=(data.review||[]).slice().sort((a,b)=>(b.total-b.correct)-(a.total-a.correct)).map(q=>
    `<div class="row"><span>${q.index}. ${esc(q.text)}</span><b>${q.correct}/${q.total} ${t("туура","верно")}</b></div>`).join('');
  $('#finalBoard').innerHTML=data.leaderboard.map(p=>`<div class="row"><span>#${p.rank} ${esc(p.name)}</span><span>${p.score} ${t("упай","баллов")} · ${p.correct}/${data.total} ${t("туура","верно")}</span></div>`).join('');
}
socket?.on('game:finished',showFinal);
socket?.on('certificate:issued', data=>{
  if(data.gameId!==finalGame)return;
  const {certificates}=data;
  const status=$('#certificateStatus');
  status.textContent=data.ready?'':t("Сертификат сакталууда. Баракты жаңыртып кайра текшериңиз.","Сохраняем сертификат. Обновите страницу и проверьте снова.");
  const selected=$('#diplomaSelect').value;
  $('#diplomaButton').hidden=$('#diplomaChoice').hidden=!certificates.length;
  $('#diplomaSelect').replaceChildren(...certificates.map(award=>new Option(award.place+t("-орун"," место"),award.id)));
  if(certificates.some(award=>award.id===selected))$('#diplomaSelect').value=selected;
  $('#diplomaButton').onclick=()=>window.AGARTUU_CERTIFICATES.view($('#diplomaSelect').value,room.hostKey,status);
});


/* ---- Байланыш үзүлүп кайра туташса ---- */
function resume(){
  let saved;try{saved=JSON.parse(sessionStorage.getItem('ort_host')||'null')}catch(e){}
  if(!saved||!saved.code)return;
  socket.emit('host:resume',saved,res=>{
    if(!res?.ok){sessionStorage.removeItem('ort_host');return}
    room=saved;fetch('/api/info').then(r=>r.json()).then(j=>{info=j;pickJoinBase();drawJoin()}).catch(()=>{});
    nexus.setTheme(res.state.variant?.theme);
    if(['lobby','countdown'].includes(res.status)){
      renderLobby(res.state);show('s-lobby');
      if(res.countdown)launch(res.countdown);else sound?.scene('lobby');
    }
    else if(res.question){
      showQuestion(res.question);
      if(res.reveal)showReveal(res.reveal);else updateProgress(res.progress);
    }
    else if(res.result)showFinal(res.result);
  });
}
const projector=$('#fs');
const setProjector=enabled=>{
  document.body.classList.toggle('projecting',enabled);
  projector.setAttribute('aria-pressed',String(enabled));
  projector.textContent=enabled?t("⛶ Проектордон чыгуу","⛶ Выйти из режима проектора"):t("⛶ Проектор","⛶ Проектор");
};
projector.onclick=async()=>{
  const root=document.documentElement;
  const enabled=!document.body.classList.contains('projecting');
  setProjector(enabled);
  try{
    if(enabled)await (root.requestFullscreen||root.webkitRequestFullscreen)?.call(root);
    else if(document.fullscreenElement||document.webkitFullscreenElement)
      await (document.exitFullscreen||document.webkitExitFullscreen)?.call(document);
  }catch{}
};
for(const event of ['fullscreenchange','webkitfullscreenchange']){
  document.addEventListener(event,()=>{if(!document.fullscreenElement&&!document.webkitFullscreenElement)setProjector(false)});
}
