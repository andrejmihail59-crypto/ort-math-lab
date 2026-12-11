/* NEXUS participant flow: join by code, answer and resume from the server state. */
const $ = selector => document.querySelector(selector);
const nexus = window.AGARTUU_NEXUS;
const sound = window.AGARTUU_SOUND;
const socket = window.io && io();
let me = {};
let activeQuestion;
let clock;
let offset = 0;
let warned = false;
let paused = false;
let expired = false;
let answered = false;
let pending = false;
let joining = false;
let stopPortal;
let finalGame;
let ceremonyEnds=0;

const codeFromUrl = (new URLSearchParams(location.search).get('room') || '').toUpperCase();
$('#code').value = codeFromUrl;
try {
  const saved = JSON.parse(localStorage.getItem('ort_player') || 'null');
  if (saved && saved.code === codeFromUrl) me = saved;
  if (saved && (!codeFromUrl || saved.code === codeFromUrl)) $('#name').value = saved.name || '';
} catch {}

let signedIn = false;
fetch('/api/account/me', { cache: 'no-store' }).then(response => response.ok ? response.json() : null).then(account => {
  if (!account?.email) return;
  signedIn = true;
  $('#name').required = false;
  $('#name').placeholder = 'Окуучу';
  if (account.profile?.name) {
    $('#certificateNameLabel').hidden = true;
    $('#certificateName').hidden = true;
    $('#certificatePrivacy').textContent = 'Сертификатта профилдеги атың колдонулат. Ал рейтингде көрүнбөйт.';
  }
}).catch(() => {});
if (codeFromUrl) $('#manualRoom').open = true;
const roomCamera = window.AGARTUU_SCAN_INVITE.mount($('#qrJoinCamera'), {
  path: '/join.html', key: 'room', pattern: /^[A-HJ-NP-Z2-9]{5}$/i, buttonClass: 'btn',
  onCode(code) {
    $('#code').value = code;
    $('#manualRoom').open = true;
    if (signedIn || $('#name').value.trim()) join(false);
    else $('#name').focus();
  },
  onFailure() { $('#manualRoom').open = true; }
});

function setConnection(online) {
  $('#conn').textContent = online ? 'Туташты' : 'Кайра туташууда…';
  $('#conn').className = 'pill ' + (online ? 'ok' : 'warn');
  $('#join').disabled = joining || !online;
  updateAnswers();
}

function updateLobby(players) {
  nexus.count($('#pCount'), players.length);
  nexus.avatars($('#orbitAvatars'), players);
}
function launch(data) {
  sound?.scene(null);
  sound?.effect('countdown');
  stopPortal?.();
  stopPortal = nexus.portal(data, $('#joinCountdown'));
}
function reset(message) {
  clearInterval(clock);
  stopPortal?.();
  sound?.scene(null);
  me = {};
  try { localStorage.removeItem('ort_player'); } catch {}
  $('#err').textContent = message;
  nexus.show('s-join');
}
function join(resuming) {
  const code = $('#code').value.trim().toUpperCase() || me.code;
  const name = $('#name').value.trim();
  if (joining || !socket?.connected) return;
  if (!/^[A-HJ-NP-Z2-9]{5}$/.test(code) || (!name && !signedIn)) {
    $('#manualRoom').open = true;
    $('#err').textContent = 'Кодду жана псевдонимди жазыңыз.';
    return;
  }
  joining = true;
  setConnection(true);
  socket.timeout(7000).emit('player:join', {
    code, name, playerId: me.code === code ? me.playerId : undefined,
    shareName: $('#shareName').checked, certificateName: $('#certificateName').value
  }, (error, response) => {
    joining = false;
    setConnection(socket.connected);
    if (error) {
      if (!resuming || socket.connected) $('#err').textContent = 'Туташуу үзүлдү. Кайра аракет кылыңыз.';
      return;
    }
    if (!response?.ok) {
      reset(response?.error || 'Бөлмөгө кошулуу мүмкүн болгон жок.');
      return;
    }
    roomCamera.close();
    me = { code: response.code, name: response.name, playerId: response.playerId };
    const url = new URL(location.href);
    url.searchParams.set('room', me.code);
    history.replaceState(null, '', url);
    try { localStorage.setItem('ort_player', JSON.stringify(me)); } catch {}
    $('#err').textContent = '';
    $('#hello').textContent = 'Кош келдиң, ' + response.name + '!';
    $('#name').value = response.name;
    $('#shareName').checked = response.shareName === true;
    nexus.setTheme(response.theme);
    if (response.question) {
      showQuestion(response.question, response.answered, response.chosen);
      if (response.result) showResult(response.result);
    } else if (response.final) showFinal(response.final);
    else {
      nexus.show('s-wait');
      updateLobby(response.players || []);
      if (response.countdown) launch(response.countdown);
      else sound?.scene('lobby');
    }
  });
}
$('#joinForm').onsubmit = event => {
  event.preventDefault();
  join(false);
};
setConnection(false);
if (!socket) $('#err').textContent = 'Мугалим берген интернет даректи же QR кодду колдонуңуз.';
socket?.on('connect', () => {
  setConnection(true);
  if (me.playerId && me.code) join(true);
});
socket?.on('disconnect', () => setConnection(false));
socket?.on('connect_error', () => setConnection(false));

function updateAnswers() {
  $('#qOpts').querySelectorAll('button').forEach(button => {
    button.disabled = joining || paused || expired || pending || answered || !socket?.connected;
  });
}
function applyTimer(ms) {
  nexus.timer(ms, activeQuestion.seconds || 30, paused);
  if (!warned && ms <= 5000 && ms > 0 && !paused) {
    warned = true;
    sound?.effect('last');
  }
}
function startClock(endsAt) {
  clearInterval(clock);
  const tick = () => {
    const left = Math.max(0, endsAt - (Date.now() + offset));
    applyTimer(left);
    if (left <= 0) {
      expired = true;
      updateAnswers();
      clearInterval(clock);
    }
  };
  clock = setInterval(tick, 160);
  tick();
}
function showStatus(message, error = false) {
  const status = $('#sent');
  status.textContent = message;
  status.classList.toggle('error', error);
  status.classList.toggle('hide', !message);
}
function showQuestion(data, already = false, selected = null) {
  stopPortal?.();
  activeQuestion = data;
  paused = !!data.paused;
  expired = pending = warned = false;
  answered = already;
  offset = data.serverNow - Date.now();
  nexus.setTheme(data.theme);
  nexus.renderQuestion(data.question, true);
  nexus.show('s-q');
  $('#qCount').textContent = 'Суроо ' + data.index + ' / ' + data.total;
  nexus.route(data.index, data.total);
  const options = $('#qOpts').querySelectorAll('button');
  options.forEach((button, index) => button.onclick = () => answer(index, button));
  if (answered && selected !== null) options[selected]?.classList.add('selected');
  showStatus(answered ? '✓ Жооп бекитилди' : '');
  updateAnswers();
  if (paused) pauseClock(data.remaining);
  else { sound?.scene('question'); startClock(data.endsAt); }
}
function answer(index, button) {
  if (answered || paused || pending || expired || !socket?.connected) return;
  const questionIndex = activeQuestion.index;
  pending = true;
  button.classList.add('selected');
  showStatus('');
  updateAnswers();
  socket.timeout(4500).emit('player:answer', { choice: index, index: questionIndex }, (error, response) => {
    if (activeQuestion?.index !== questionIndex || document.body.dataset.screen !== 'q') return;
    pending = false;
    answered = !!response?.ok;
    if (answered) showStatus('✓ Жооп бекитилди');
    else {
      button.classList.remove('selected');
      showStatus(response?.error || 'Жоопту ырастоо мүмкүн болгон жок.', true);
      if (error && socket.connected) join(true);
    }
    updateAnswers();
  });
}
function pauseClock(remaining) {
  paused = true;
  clearInterval(clock);
  sound?.scene(null);
  applyTimer(remaining);
  updateAnswers();
}

socket?.on('lobby:audience', data => { if (data.code === me.code) updateLobby(data.players); });
socket?.on('game:started', launch);
socket?.on('question:pause', data => pauseClock(data.remaining));
socket?.on('question:continue', data => {
  paused = expired = false;
  offset = data.serverNow - Date.now();
  sound?.scene('question');
  startClock(data.endsAt);
  updateAnswers();
});
socket?.on('question:new', data => showQuestion(data));

function showResult(data) {
  clearInterval(clock);
  sound?.scene(null);
  if (data.correct) sound?.effect('correct');
  nexus.show('s-res');
  const box = $('#resBox');
  box.className = 'result ' + (data.correct ? 'ok' : 'complete');
  const heading = document.createElement('h2');
  const points = document.createElement('strong');
  const stats = document.createElement('div');
  heading.textContent = data.correct ? 'Туура жооп!' : data.answered ? 'Жооп каралды' : 'Убакыт бүттү';
  points.className = 'award-points';
  points.textContent = '+' + data.points + ' упай';
  stats.className = 'stat3';
  const metrics = ['Жалпы ' + data.score + ' упай', data.rank + '-орун / ' + data.of];
  if (data.streak > 1) metrics.push(data.streak + ' туура жооп катары менен');
  stats.replaceChildren(...metrics.map(value => {
    const metric = document.createElement('span');
    metric.textContent = value;
    return metric;
  }));
  box.replaceChildren(heading, points, stats);
  const correct = document.createElement('div');
  const question = activeQuestion?.question;
  const right = question?.options[data.correctIndex] || '';
  window.AGARTUU_MATH.text(correct, 'Туура жооп · ' + right);
  const explanation = document.createElement('div');
  explanation.className = 'expl';
  window.AGARTUU_MATH.text(explanation, data.explanation || '');
  $('#resExp').replaceChildren(correct, ...(data.explanation ? [explanation] : []));
  $('#resExp').classList.remove('hide');
}
socket?.on('player:result', showResult);

function showFinal(data) {
  finalGame = data.gameId;
  ceremonyEnds = Date.now() + (nexus.motion() ? 1950 : 0);
  $('#diplomaButton').hidden = true;
  $('#certificateStatus').textContent = '';

  clearInterval(clock);
  stopPortal?.();
  sound?.scene(null);
  sound?.effect('finale');
  nexus.setTheme(data.theme);
  nexus.show('s-end');
  nexus.podium(data.leaderboard);
  nexus.animateStage($('#gloryStage'));
  const self = data.me;
  $('#endMe').textContent = self
    ? self.rank + '-орун · ' + self.score + ' упай · ' + self.correct + '/' + data.total + ' туура жооп'
    : '';
  $('#endBoard').replaceChildren(...data.leaderboard.map(player => {
    const row = document.createElement('div');
    row.className = 'row';
    const name = document.createElement('span');
    const score = document.createElement('span');
    name.textContent = '#' + player.rank + ' ' + player.name;
    score.textContent = player.score + ' упай';
    row.append(name, score);
    return row;
  }));
}
socket?.on('game:finished', showFinal);
socket?.on('certificate:issued', data => {
  if (finalGame !== data.gameId) return;
  const status = $('#certificateStatus');
  status.textContent = data.ready ? '' : 'Сертификат сакталууда. Баракты жаңыртып кайра текшериңиз.';
  if (!data.id) return;
  setTimeout(() => {
    if (finalGame !== data.gameId || document.body.dataset.screen !== 'end') return;
    const button = $('#diplomaButton');
    button.hidden = false;
    button.onclick = () => window.AGARTUU_CERTIFICATES.view(data.id, me.playerId, status);
  }, Math.max(0, ceremonyEnds - Date.now()));
});

socket?.on('player:kicked', () => reset('Мугалим сени бөлмөдөн чыгарды.'));
socket?.on('host:left', () => reset('Мугалим бөлмөнү жапты.'));
