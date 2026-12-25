/* ORT MATH LAB — AGARTUU NEXUS QR таймаш серверу.
   Суроолор жана туура жооптор СЕРВЕРДЕ сакталат; окуучуларга жооп таймер бүткөндө гана жөнөтүлөт. */
const express = require('express');
const http = require('http');
const os = require('os');
const { Server } = require('socket.io');
const bank = require('./bank-server.js');
const qr25=require('./qr25-server');
const subjects = require('./subjects-server');
const managed = require('./managed-question-bank17-server');
const selection = require('./question-selection19');
const buildBank = require('./bank_core');
const buildActiveMainBank = (history,language='ky') => buildBank({
  ORT_BANK_V7: managed.teacherRows(history, language).map(row => ({ ...row, topic: row.topicId })),
  ORT_TOPICS: bank.topics
});
const activeMainBank = buildActiveMainBank(null);
const activeRussianBank = buildActiveMainBank(null,'ru');
const activeMainQuestions = { ky: activeMainBank.all.length, ru:activeRussianBank.all.length };
const pickBank = (history,language) => history ? buildActiveMainBank(history,language) : language==='ru' ? activeRussianBank : activeMainBank;
const QRCode = require('qrcode');
const crypto = require('crypto');
const { theme: nexusTheme } = require('./nexus');
const { awardsFor, cleanLabel, digest, restoreCertificateRoutes } = require('./certificates-server');

const app = express();
app.disable('x-powered-by');
app.use((_req, res, next) => {
  res.set('X-Content-Type-Options', 'nosniff');
  res.set('Referrer-Policy', 'same-origin');
  next();
});
if(process.env.RENDER||process.env.ORT_HTTPS==='1')app.set('trust proxy',1);
require('./account-server')(app,express);
restoreCertificateRoutes(app, express, app.locals.ortCertificateStore);
require('./center15-server')(app,express);
require('./tutor-server')(app,express,bank);
const server = http.createServer(app);
const io = new Server(server);
const PORT = process.env.PORT || 3000;
const hosted = !!(process.env.RENDER || process.env.DATABASE_URL);

/* ---------- Статикалык файлдар ---------- */
app.get(['/ultra-tools.html','/smart10.html','/materials.html','/business15.html'],(req,res)=>res.redirect('/'));
app.get(['/admin16.html','/ai-admin20.html'], async (req, res, next) => {
  res.set('Cache-Control', 'no-store');
  try {
    const role = await app.locals.ortAccountRole(req);
    if (role === 'admin') return next();
    return role ? res.status(403).send('Super Admin укугу керек.') : res.redirect('/login14.html?next='+encodeURIComponent(req.path));
  } catch (error) { next(error); }
});
const archivedPages = { '/cup.html': 'cup', '/scan.html': 'paperScan', '/test-builder.html': 'legacyBuilder' };
app.get(Object.keys(archivedPages), async (req, res, next) => {
  res.set('Cache-Control', 'no-store');
  try {
    const flags = await app.locals.ortSmartFlags();
    if (flags[archivedPages[req.path]]) return next();
    res.redirect(req.path === '/test-builder.html' ? '/question-bank17.html' : '/');
  } catch (error) { next(error); }
});
app.get('/ort-info.html', (_req, res) => res.redirect('/study-guide.html#official'));
app.get('/catalog16.html', (_req, res) => res.redirect('/study-guide.html#videos'));
app.get('/tutor72.html', async (req, res, next) => {
  try {
    if (await app.locals.ortAssessmentInProgress(req)) return res.set('Cache-Control', 'no-store').status(403).send('Сынак учурунда жардамчы жабык.');
    next();
  } catch (error) { next(error); }
});
app.get(['/teacher14.html', '/multiplayer.html', '/test-builder.html', '/formula.html', '/math-studio17.js', '/question-bank17.html'], async (req, res, next) => {
  res.set('Cache-Control', 'no-store');
  try {
    const role = await app.locals.ortAccountRole(req);
    const lan = req.path === '/multiplayer.html' && !hosted && !role && !req.get('Cookie')?.includes('ort7session=');
    if (['teacher', 'admin'].includes(role) || lan) return next();
    if (role) return res.status(403).send('Мугалим укугу керек.');
    res.redirect('/login14.html?role=teacher&next=' + encodeURIComponent(req.path));
  } catch (error) { next(error); }
});
app.get('/api/winter21', async (req,res) => {
  res.set('Cache-Control','no-store');
  const {expiresAt} = require('./winter21-server');
  try {
    const flags = await app.locals.ortSmartFlags();
    const exam = flags.winter && await app.locals.ortAssessmentInProgress(req);
    res.json({enabled:flags.winter,exam:Boolean(exam),expiresAt});
  } catch { res.json({enabled:false,exam:false,expiresAt}); }
});
const assetRelease = require('./web-assets-server').installWebAssets(app, express);

app.get('/api/qr', async (req, res) => {
  try {
    const value = String(req.query.text || '').slice(0, 2000);
    if (!value) return res.status(400).json({ ok: false, error: 'QR мазмуну бош' });
    const dataUrl = await QRCode.toDataURL(value, { width: 260, margin: 4, errorCorrectionLevel: 'M', color: { dark: '#1e3a8a', light: '#ffffff' } });
    res.json({ ok: true, dataUrl });
  } catch (error) { res.status(500).json({ ok: false, error: 'QR түзүлбөй калды' }); }
});

app.get('/health', (_req, res) => res.json({ ok: true, service: 'AGARTUU 27.0', rooms: rooms.size, questions: activeMainQuestions.ky, version: require('./package.json').version, assetRelease, commit: process.env.RENDER_GIT_COMMIT || null }));

const searchIndex = [
  ...bank.topics.map(({ id, title, summary }) => ({ area: 'topics', title, summary, url: 'topics.html#' + encodeURIComponent(id) })),
  ...Object.entries(subjects).flatMap(([id, { name, rows }]) => {
    const url = 'subject15.html?subject=' + encodeURIComponent(id);
    return [{ area: 'subjects', title: name, url }, ...[...new Set(rows.map(row => row[0]))].map(title =>
      ({ area: 'subjects', title, summary: name, url: url + '#' + encodeURIComponent(title) }))];
  }),
  ...require('./university-data17').map(({ id, name, short, city }) => ({ area: 'university', title: name, summary: short + ' · ' + city, url: 'university.html#' + id }))
];
app.get('/api/search-index', (_req, res) => res.set('Cache-Control', 'public, max-age=300').json({ items: searchIndex }));

app.get('/api/catalog', async (_req, res, next) => {
 try {
  const history = await app.locals.ortManagedQuestionHistory();
  const ky=pickBank(history,'ky').all,ru=pickBank(history,'ru').all;
  const mainLanguages={ky:ky.length,ru:ru.length};
  const modules = Object.entries(subjects).map(([id, subject]) => ({
    id, name: subject.name, questions: subject.activeRows.length, topics: new Set(subject.activeRows.map(row => row[0])).size
  }));
  res.json({
    mainQuestions: require('./exam25-server').counts([...ky,...ru]).canonical,
    mainLanguages,
    mainTopics: bank.topics.length,
    subjects: modules.length,
    subjectQuestions: modules.reduce((sum, subject) => sum + subject.questions, 0),
    subjectModules: modules
  });
 } catch(error) { next(error); }
});

// Мугалимдин компьютери localhost'то ачылса, окуучулар үчүн Wi-Fi дарегин (LAN) көрсөтөбүз.
app.get('/api/info', async (req, res, next) => {
  const lan = [];
  const port = server.address()?.port ?? PORT;
  if(process.env.ORT_HTTPS!=='1') for (const list of Object.values(os.networkInterfaces()))
    for (const i of list || []) if (i.family === 'IPv4' && !i.internal) lan.push(`http://${i.address}:${port}`);
  try {
    const language=req.query.language==='ru'?'ru':'ky';
    const history=await app.locals.ortManagedQuestionHistory();
    const current=pickBank(history,language);
    res.set('Cache-Control','no-store');
    if(typeof req.query.topics==='string'){
      const ids=req.query.topics.split(',').filter(id=>Object.hasOwn(bank.byId,id)).slice(0,30);
      const {count,families}=qr25.prepare(current,language,ids,req.query.difficulty,req.query.params==='1');
      return res.json({count,families});
    }
    res.json({ok:true,port,lan,topics:bank.topics.map(({id,title,sec})=>({
      id,title,sec,count:qr25.prepare(current,language,[id],'all').count
    }))});
  } catch (error) { next(error); }
});

/* ---------- Бөлмөлөр ---------- */
const rooms = new Map();
const { restore: restoreRoom } = require('./live-rooms-server');
let roomStore;
const certificateJobs = new WeakMap();
const pendingCertificates = new Set();
const persistRoom = room => roomStore?.save(room);
const forgetRoom = code => roomStore?.remove(code);
const roomsReady = app.locals.ortLiveRoomStorage().then(async store => {
  roomStore = store;
  for (const state of await store.load()) {
    const room = restoreRoom(state, Date.now());
    rooms.set(room.code, room);
    if (room.status === 'countdown') {
      room.timer = setTimeout(() => askQuestion(room), Math.max(0, room.countdownUntil - Date.now()));
    } else if (room.status === 'question') {
      room.timer = setTimeout(() => revealQuestion(room), Math.max(0, room.endsAt - Date.now()));
    } else if (room.status === 'finished') {
      recordFinishedRoom(room);
      certificatesForRoom(room);
    }
  }
}).catch(error => console.error('LIVE room recovery:', error.code || error.name));
io.use((_socket, next) => roomsReady.then(() => next()));
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const newCode = () => { let c; do { c = Array.from({ length: 5 }, () => CODE_CHARS[crypto.randomInt(CODE_CHARS.length)]).join(''); } while (rooms.has(c)); return c; };
const rid = () => crypto.randomBytes(24).toString('hex');

function ranking(room) {
  return [...room.players.values()]
    .sort((a, b) => b.score - a.score || b.correct - a.correct || a.name.localeCompare(b.name, 'ky'))
    .map((p, i) => ({ rank: i + 1, id: p.id, name: p.name, score: p.score, correct: p.correct, streak: p.streak, connected: p.connected, team:p.team||null }));
}
function presentationPlayer(room, player) {
  const { id, ...row } = player;
  const participant = room.players.get(id);
  const stageName = participant?.shareName === true ? row.name : `Катышуучу ${participant?.seat ?? row.rank}`;
  return { ...row, stageName, canShare: participant?.shareName === true };
}
function publicPlayer(room, player) {
  const { stageName, canShare: _consent, ...row } = presentationPlayer(room, player);
  return { ...row, name: stageName };
}
const publicPlayers = room => ranking(room).map(player => presentationPlayer(room, player));
const roomTheme = room => nexusTheme(room.meta?.theme);
const roomAudience = room => [...room.players.values()]
  .filter(player => player.connected)
  .map((player, index) => ({ seat: player.seat ?? index + 1, displayName:player.shareName===true?player.name:null }));
function updateLobby(room) {
  io.to(room.hostSocketRoom).emit('lobby:update', lobbyState(room));
  io.to(room.code).emit('lobby:audience', { code: room.code, players: roomAudience(room) });
}
function countdownState(room) {
  return {
    countdownUntil: room.countdownUntil, serverNow: Date.now(),
    countdown: Math.max(0, Math.ceil((room.countdownUntil - Date.now()) / 1000)), total: room.questions.length
  };
}
function questionProgress(room) {
  return { answered: room.answers.size, players: room.players.size };
}
function lobbyState(room) {
  return { code: room.code, status: room.status, total: room.questions.length, occupied:room.players.size,
    participantLimit:room.participantLimit, players: [...room.players.values()].filter(p => p.connected).map(p => ({ id: p.id, name: p.name, displayName:p.shareName===true?p.name:null, seat: p.seat, team:p.team||null })), seconds: room.seconds, variant: { ...room.meta, theme: roomTheme(room) } };
}
function publicQuestion(room) {
  const q = room.questions[room.current];
  return {
    leaders: room.current>0 ? ranking(room).slice(0,3).map(p=>publicPlayer(room,p)) : [],
    index: room.current + 1, total: room.questions.length, theme: roomTheme(room), seconds: room.seconds, endsAt: room.endsAt, serverNow: Date.now(), paused: room.status === 'paused', remaining: room.remaining ?? null,
    question: { model:q.model||null, category: q.category && !String(q.category).startsWith('Тема:') ? q.category : (bank.byId[q.topicId]?.title || ''), section: bank.SEC_LABEL[q.sec] || '', question: q.question, image: q.image || '', columns: q.columns || null, options: q.options, diagram: q.diagram || '', passage: q.passage || '', passageTitle: q.passageTitle || '' },
  };
}
function clearTimer(room) { if (room.timer) { clearTimeout(room.timer); room.timer = null; } }

function askQuestion(room) {
  clearTimer(room);
  room.current++;
  if (room.current >= room.questions.length) return finishGame(room);
  room.status = 'question';
  room.remaining = null;
  room.answers = new Map();
  room.startedAt = Date.now();
  room.endsAt = room.startedAt + room.seconds * 1000;
  io.to(room.code).emit('question:new', publicQuestion(room));
  room.timer = setTimeout(() => revealQuestion(room), room.seconds * 1000);
  persistRoom(room);
}

function revealQuestion(room) {
  if (room.status !== 'question') return;
  clearTimer(room);
  room.status = 'reveal';
  const q = room.questions[room.current];
  const counts = new Array(q.options.length).fill(0);
  // Ар бир окуучунун упайын эсептейбиз (Kahoot формуласы: 500…1000 + серия бонусу)
  for (const p of room.players.values()) {
    const a = room.answers.get(p.id);
    let points = 0, correct = false;
    if (a) {
      counts[a.choice]++;
      correct = a.choice === q.answer;
      if (correct) {
        const frac = Math.min(1, a.elapsed / (room.seconds * 1000));
        p.streak++;
        points = Math.round(1000 * (1 - frac / 2)) + Math.min(p.streak - 1, 4) * 50;
        p.score += points; p.correct++;
      } else p.streak = 0;
    } else p.streak = 0;
    p.last = { answered: !!a, correct, points };
  }
  const board = ranking(room);
  const top = board.slice(0, 5).map(player => presentationPlayer(room, player));
  const publicTop = board.slice(0, 5).map(player => publicPlayer(room, player));
  room.review.push({ index: room.current + 1, text: q.question, correct: counts[q.answer] || 0, answered: room.answers.size, total: room.players.size });
  const common = { index: room.current + 1, total: room.questions.length, correctIndex: q.answer, explanation: q.explanation || '', counts, top, last: room.current + 1 >= room.questions.length };
  room.reveal = { ...common, answered: room.answers.size, players: board.length };
  persistRoom(room);
  io.to(room.hostSocketRoom).emit('question:reveal', room.reveal);
  for (const p of room.players.values()) {
    if (!p.socketId) continue;
    const me = board.find(b => b.id === p.id);
    io.to(p.socketId).emit('player:result', { ...common, top: publicTop, answered: p.last.answered, correct: p.last.correct, points: p.last.points, score: p.score, rank: me?.rank, of: board.length, streak: p.streak, chosen: room.answers.get(p.id)?.choice ?? null });
  }
}

function teamBoard(room){if(room.meta.playMode!=="teams")return [];return ["Көк","Кызыл"].map(name=>{const members=[...room.players.values()].filter(p=>p.team===name);return {name,members:members.length,score:members.length?Math.round(members.reduce((a,p)=>a+p.score,0)/members.length):0}}).sort((a,b)=>b.score-a.score)}
function playerFinish(room, id) {
  const me = room.result.leaderboard.find(player => player.id === id);
  return {
    gameId: room.gameId, total: room.result.total, theme: roomTheme(room), teams: room.result.teams, of: room.result.leaderboard.length,
    leaderboard: room.result.leaderboard.slice(0, 5).map(player => publicPlayer(room, player)),
    me: me && { rank: me.rank, score: me.score, correct: me.correct }
  };
}

function recordFinishedRoom(room) {
  if (!room.owner || room.current < 0 || !room.hostResult) return;
  const complete = room.current===room.questions.length-1 && room.review.length===room.questions.length;
  const minimum = Math.min(3,room.questions.length);
  const evidence = complete ? [...new Set([...room.players.values()]
    .filter(player=>player.rewardLearner && player.email!==room.owner && player.rewardAnswers>=minimum)
    .map(player=>require('./subscription-rewards-server').profileKey(player.email)))] : [];
  app.locals.ortRecordGame(room.owner, {
    id: room.gameId, date: new Date(room.finishedAt).toISOString(),
    total: room.questions.length, players: room.hostResult.leaderboard, review: room.review, teams: room.result.teams
  },evidence).catch(error=>console.error('AGARTUU LIVE record:',error.code || error.name));
}

function certificatesForRoom(room) {
  if (!room.result) return Promise.resolve([]);
  if (!certificateJobs.has(room)) {
    const task = app.locals.ortSmartFlags().then(async flags => {
      if (!flags.certificates) return [];
      const store = await app.locals.ortCertificateStore();
      const signatures = await app.locals.ortCertificateSignatures(room.owner);
      return store.issue(awardsFor(room, room.result.leaderboard, signatures));
    })
      .catch(error => {
        certificateJobs.delete(room);
        console.error('LIVE certificate issuance:', error.code || error.name);
        return null;
      }).finally(() => pendingCertificates.delete(task));
    certificateJobs.set(room, task);
    pendingCertificates.add(task);
  }
  return certificateJobs.get(room);
}

async function publishCertificates(room) {
  const rows = await certificatesForRoom(room);
  const payload = { gameId: room.gameId, ready: rows !== null };
  io.to(room.hostSocketRoom).emit('certificate:issued', {
    ...payload, certificates: (rows || []).map(row => ({ id: row.id, place: row.place }))
  });
  for (const player of room.players.values()) {
    if (!player.socketId) continue;
    const playerKey = digest(player.id);
    const award = rows?.find(row => playerKey && row.winner_key === playerKey || row.winner_email && row.winner_email === player.email);
    io.to(player.socketId).emit('certificate:issued', { ...payload, id: award?.id || null });
  }
}

function finishGame(room) {
  if (room.status === 'finished') return;
  clearTimer(room);
  room.status = 'finished';
  room.finishedAt = Date.now();
  const board = ranking(room);
  room.result = { leaderboard: board, teams: teamBoard(room), total: room.questions.length, theme: roomTheme(room), review: room.review };
  room.hostResult = { ...room.result, gameId: room.gameId, date: new Date(room.finishedAt).toISOString(), leaderboard: board.map(player => presentationPlayer(room, player)) };
  persistRoom(room);
  recordFinishedRoom(room);
  io.to(room.hostSocketRoom).emit('game:finished', room.hostResult);
  for (const player of room.players.values()) {
    if (player.socketId) io.to(player.socketId).emit('game:finished', playerFinish(room, player.id));
  }
  publishCertificates(room);
}

const hostRoomOf = socket => { const r = rooms.get(socket.data.hostRoom); return r && r.hostSocketId === socket.id ? r : null; };

io.on('connection', socket => {
  socket.use(async ([event], next) => {
    if (!hosted && !socket.request.headers.cookie) return next();
    if (!event.startsWith('host:') && !socket.request.headers.cookie?.includes('ort7session=')) return next();
    try {
      const current = await app.locals.ortGetAccount(socket.request);
      if (!current && socket.request.headers.cookie?.includes('ort7session=')) return socket.disconnect(true);
      if (event.startsWith('host:') && hosted && !['teacher', 'admin'].includes(await app.locals.ortAccountRole(socket.request)))
        return socket.disconnect(true);
      next();
    } catch { socket.disconnect(true); }
  });
  /* ----- Мугалим ----- */
  socket.on('host:lesson25',(payload,cb)=>{
    const room=hostRoomOf(socket);
    if(!room?.owner||room.status!=='lobby'||room.code!==payload?.code||Date.now()-(socket.data.lessonTime||0)<110)return cb?.(false);
    socket.data.lessonTime=Date.now();
    const board=payload.board===null?null:require('./lesson25-server')(payload.board);
    if(!board&&payload.board!==null)return cb?.(false);
    room.lesson25=board;
    socket.to(room.code).emit('lesson25',board);
    persistRoom(room);
    cb?.(true);
  });
  socket.on('host:create', async (opts, cb) => {
    try {
      const account = await app.locals.ortGetAccount(socket.request);
      if ((hosted || account) && !['teacher','admin'].includes(await app.locals.ortAccountRole(socket.request))) return cb?.({ok:false,error:'Ырасталган мугалим аккаунту керек.'});
      if (hostRoomOf(socket) && hostRoomOf(socket).status !== 'finished') return cb?.({ ok: false, error: 'Адегенде учурдагы таймашты жап.' });
      const variant = ['ort', 'logic', 'math', 'topic','custom','subject','saved'].includes(opts?.variant) ? opts.variant : 'ort';
      const topicIds = Array.isArray(opts?.topicIds) ? [...new Set(opts.topicIds.filter(id => typeof id === 'string'))] : [];
      if (topicIds.length > 30) return cb?.({ ok: false, error: 'Эң көп 30 теманы танда.' });
      let questions;
      let savedSeconds;
      if (variant === 'saved') {
        const test = account && await app.locals.ortSavedTest(account.email, opts?.testId);
        if (!test) return cb?.({ ok: false, error: 'Сакталган тест табылган жок.' });
        if (test.questions.some(question => managed.isArchivedPrompt(question.question)))
          return cb?.({ ok:false, error:'Бул сакталган тестте архивделген суроо бар. Жаңы тест түзүңүз.' });
        savedSeconds = test.seconds;
        questions = test.questions.map((question, index) => ({ ...question, id: test.id + '-' + index, category: test.name }));
      } else if (variant === 'subject') {
        const subject = Object.hasOwn(subjects, opts?.subject) && subjects[opts.subject];
        if (!subject) return cb?.({ ok: false, error: 'Предметти танда.' });
        const wanted = new Set(topicIds.length ? topicIds : typeof opts?.topicId === 'string' ? [opts.topicId] : []);
        questions = bank.shuffle(subject.activeRows.filter(row => !wanted.size || wanted.has(row[0])))
          .slice(0, Math.max(1, Math.min(30, Number(opts?.count) || 5)))
          .map(([topic, question, options, answer, explanation]) => ({ category: topic, question, options, answer, explanation }));
      } else if(variant==='custom'){
        const list=opts?.custom;if(!Array.isArray(list)||list.length<1||list.length>30)return cb?.({ok:false,error:'1–30 суроо керек'});
        if(list.some(q=>!q||typeof q.question!=='string'||!q.question.trim()||q.question.length>500||!Array.isArray(q.options)||q.options.length!==4||q.options.some(o=>typeof o!=='string'||!o.trim()||o.length>200)||new Set(q.options).size!==4||!Number.isInteger(q.answer)||q.answer<0||q.answer>3))return cb?.({ok:false,error:'Суроонун форматы туура эмес'});
        if (list.some(question => managed.isArchivedPrompt(question.question)))
          return cb?.({ ok:false, error:'Тизмеде архивделген суроо бар. Аны алмаштырыңыз.' });
        questions=list.map((q,i)=>({id:'custom-'+i,sec:'B',category:'Мугалимдин суроосу',question:q.question,options:q.options,answer:q.answer,explanation:String(q.explanation||'').slice(0,500)}));
      } else {
        const count = Math.max(1, Math.min(30, Math.trunc(Number(opts?.count) || 5)));
        const history = await app.locals.ortManagedQuestionHistory();
        const language = opts?.language==='ru' ? 'ru' : 'ky';
        const currentBank = pickBank(history,language);
        const seen = account ? [...rooms.values()].filter(room => room.owner === account.email).slice(-10)
          .flatMap(room => room.questions.map(selection.canonical)) : [];
        if(variant==='topic'){
          const ids=topicIds.length?topicIds:[opts?.topicId];
          const pool=qr25.prepare(currentBank,language,ids,opts?.difficulty,opts?.params===true,seen);
          if(count>pool.count)return cb?.({ok:false,error:(language==='ru'?'Доступно заданий: ':'Жеткиликтүү суроолор: ')+pool.count});
          questions=pool.pick(count);
        }else questions = currentBank.pick({ variant,count,seen,language,topicId:opts?.topicId,topicIds,difficulty:opts?.difficulty });
        if (questions.length !== (variant === 'ort' ? 5 * count : count)) questions = [];
      }
      const playMode=['solo','teams'].includes(opts?.playMode)?opts.playMode:'solo';
      if(rooms.size>=150)return cb?.({ok:false,error:'Серверде бөлмөлөр көп. Кийин кайра сына.'});
      if (!questions.length) return cb?.({ ok: false, error: 'Бул тема жана деңгээл боюнча жетиштүү суроо жок. Суроо санын азайт же деңгээлди өзгөрт.' });
      const seconds = savedSeconds || Math.max(5, Math.min(180, Number(opts?.seconds) || 30));
      const code = newCode();
      const contest = cleanLabel(opts?.contest, 100) || (variant === 'saved' ? cleanLabel(questions[0].category, 100) : '') || 'AGARTUU NEXUS';
      const organizer = cleanLabel(account?.user.profile16?.name) || cleanLabel(opts?.organizer) || 'AGARTUU';
      const room = { code, gameId: crypto.randomUUID(), owner: account?.email || null, review: [], hostSocketId: socket.id, hostKey: rid(), hostSocketRoom: code + ':host', questions, seconds, players: new Map(), status: 'lobby', current: -1, answers: new Map(), timer: null, createdAt: Date.now(), meta: { contest, organizer, theme: nexusTheme(opts?.theme), variant,playMode, topicIds, topicId: opts?.topicId || null, title: variant === 'topic' ? bank.byId[opts?.topicId]?.title : undefined } };
      const saved = account ? await app.locals.ortNewTournament(account.email,questions.length,(client,participants)=>{
        room.participantLimit = participants;
        return roomStore.saveNew(room,client);
      }) : {};
      if (saved.error) return cb?.({ok:false,...saved});
      rooms.set(code, room);
      socket.join(code); socket.join(room.hostSocketRoom);
      socket.data.hostRoom = code;
      if (!saved.persisted) await persistRoom(room);
      cb?.({ ok: true, code, hostKey: room.hostKey, total: questions.length, seconds, state: lobbyState(room) });
    } catch (e) { console.error(e); cb?.({ ok: false, error: 'Бөлмө түзүүдө ката кетти' }); }
  });

  socket.on('host:resume', async (data, cb) => {
    try {
      const room = rooms.get(String(data?.code || '').toUpperCase());
      if (!room || room.hostKey !== data?.hostKey) return cb?.({ ok: false });
      const account = hosted || room.owner ? await app.locals.ortGetAccount(socket.request) : null;
      if (room.owner && account?.email !== room.owner) return cb?.({ ok: false });
      if (hosted && !['teacher', 'admin'].includes(await app.locals.ortAccountRole(socket.request))) return cb?.({ ok: false });
      const former = io.sockets.sockets.get(room.hostSocketId);
      if (former && former !== socket) { former.leave(room.hostSocketRoom); former.leave(room.code); }
      room.hostSocketId = socket.id;
      room.hostLeftAt = null;
      socket.data.hostRoom = room.code;
      socket.join(room.code);
      socket.join(room.hostSocketRoom);
      cb?.({ ok: true, state: lobbyState(room), status: room.status, board: publicPlayers(room),
        question: ['question', 'paused', 'reveal'].includes(room.status) ? publicQuestion(room) : null,
        reveal: room.status === 'reveal' ? room.reveal : null, result: room.hostResult,
        countdown: room.status === 'countdown' ? countdownState(room) : null, progress: questionProgress(room) });
      if(room.status==='lobby'&&room.lesson25)socket.emit('lesson25',room.lesson25);
      if (room.status === 'finished') publishCertificates(room);
    } catch { cb?.({ ok: false }); }
  });

  socket.on('host:timer', (data, cb) => {
    const seconds = data?.seconds;
    const room = hostRoomOf(socket);
    if (!room || !['lobby', 'reveal'].includes(room.status) ||
        !Number.isInteger(seconds) || seconds < 5 || seconds > 180) return cb?.({ ok: false });
    room.seconds = seconds;
    persistRoom(room);
    cb?.({ ok: true, seconds });
  });

  socket.on('host:pause', cb => {
    const room = hostRoomOf(socket);
    if (!room || room.status !== 'question') return cb?.({ ok: false });
    const now = Date.now();
    if (now >= room.endsAt) return cb?.({ ok: false });
    clearTimer(room);
    room.pausedAt = now;
    room.remaining = room.endsAt - now;
    room.status = 'paused';
    persistRoom(room);
    io.to(room.code).emit('question:pause', { remaining: room.remaining });
    cb?.({ ok: true });
  });

  socket.on('host:continue', cb => {
    const room = hostRoomOf(socket);
    if (!room || room.status !== 'paused') return cb?.({ ok: false });
    const now = Date.now();
    room.startedAt += now - room.pausedAt;
    room.endsAt = now + room.remaining;
    room.remaining = null;
    room.status = 'question';
    io.to(room.code).emit('question:continue', { endsAt: room.endsAt, serverNow: now });
    room.timer = setTimeout(() => revealQuestion(room), room.endsAt - Date.now());
    persistRoom(room);
    cb?.({ ok: true });
  });

  socket.on('host:cancel', cb => {
    const room = hostRoomOf(socket);
    if (!room || room.status !== 'lobby') return cb?.({ ok: false });
    rooms.delete(room.code);
    forgetRoom(room.code);
    io.to(room.code).emit('host:left');
    socket.leave(room.code);
    socket.leave(room.hostSocketRoom);
    cb?.({ ok: true });
  });

  socket.on('host:start', cb => {
    const room = hostRoomOf(socket); if (!room) return cb?.({ ok: false, error: 'Бөлмө табылган жок' });
    if (room.status !== 'lobby') return cb?.({ ok: false, error: 'Таймаш башталган' });
    if (![...room.players.values()].some(player => player.connected)) return cb?.({ ok: false, error: 'Адегенде кеминде бир окуучу кошулсун' });
    if(room.meta.playMode==='duel'&&room.players.size!==2)return cb?.({ok:false,error:'Дуэль үчүн эки катышуучу керек'});
    if(room.meta.playMode==='teams'&&[...room.players.values()].filter(player=>player.connected).length<2)return cb?.({ok:false,error:'Командалык таймашка эки же көп катышуучу керек'});
    room.lesson25=null;
    room.status = 'countdown';
    room.countdownUntil = Date.now() + 3_000;
    io.to(room.code).emit('game:started', countdownState(room));
    room.timer = setTimeout(() => askQuestion(room), 3000);
    persistRoom(room);
    cb?.({ ok: true });
  });

  // Суроо учурунда → жоопту дароо ачуу; жооп ачык болсо → кийинки суроо.
  socket.on('host:next', cb => {
    const room = hostRoomOf(socket); if (!room) return cb?.({ ok: false });
    if (room.status === 'question') revealQuestion(room);
    else if (room.status === 'reveal') askQuestion(room);
    cb?.({ ok: true, status: room.status });
  });

  socket.on('host:finish', cb => {
    const room = hostRoomOf(socket);
    if (!room) return cb?.({ ok: false });
    if (room.status === 'paused') room.status = 'question';
    if (room.status === 'question') revealQuestion(room);
    finishGame(room);
    cb?.({ ok: true });
  });

  socket.on('host:kick', ({ id } = {}, cb) => {
    const room = hostRoomOf(socket); if (!room || room.status !== 'lobby') return cb?.({ ok: false });
    const p = room.players.get(id); if (!p) return cb?.({ ok: false });
    const participant = io.sockets.sockets.get(p.socketId);
    if (participant) {
      participant.emit('player:kicked');
      participant.leave(room.code);
      delete participant.data.playerRoom;
      delete participant.data.playerId;
    }
    room.players.delete(id);
    persistRoom(room);
    updateLobby(room);
    cb?.({ ok: true });
  });

  /* ----- Окуучу ----- */
  socket.on('player:join', async (payload, cb) => {
    const { code, name, playerId, shareName, certificateName } = payload || {};
    let account;
    try {
      if (socket.request.headers.cookie?.includes('ort7session=')) account = await app.locals.ortGetAccount(socket.request);
    } catch { return cb?.({ ok: false, error: 'Аккаунтту текшерүү мүмкүн болгон жок.' }); }
    const room = rooms.get(String(code || '').trim().toUpperCase());
    if (!room) return cb?.({ ok: false, error: 'Бөлмө коду табылган жок. Кодду кайра текшер.' });
    // Кайра туташуу (телефон өчүп күйсө же барак жаңыртылса)
    const existing = (playerId && room.players.get(playerId)) ||
      (account && [...room.players.values()].find(player => player.email === account.email));
    if (existing?.email && existing.email !== account?.email)
      return cb?.({ ok: false, error: 'Ушул таймашка колдонулган аккаунтка кириңиз.' });
    if (existing) {
      const prior = io.sockets.sockets.get(existing.socketId);
      if (prior && prior !== socket) prior.leave(room.code);
      existing.socketId = socket.id;
      existing.connected = true;
      socket.join(room.code);
      socket.data.playerRoom = room.code;
      socket.data.playerId = existing.id;
      const question = ['question', 'paused', 'reveal'].includes(room.status) ? publicQuestion(room) : null;
      const rank = room.status === 'reveal' ? ranking(room).find(row => row.id === existing.id) : null;
      const result = rank ? { ...room.reveal, top: ranking(room).slice(0, 5).map(player => publicPlayer(room, player)), ...existing.last, score: existing.score, rank: rank.rank,
        of: room.players.size, streak: existing.streak, chosen: room.answers.get(existing.id)?.choice ?? null } : null;
      cb?.({ ok: true, playerId: existing.id, name: existing.name, code: room.code, status: room.status,
        question, answered: room.answers.has(existing.id), chosen: room.answers.get(existing.id)?.choice ?? null, result, final: room.result && playerFinish(room, existing.id),
        theme: roomTheme(room), seat: existing.seat, shareName: existing.shareName === true, players: roomAudience(room),
        countdown: room.status === 'countdown' ? countdownState(room) : null });
      if (room.status === 'lobby') updateLobby(room);
      if(room.status==='lobby'&&room.lesson25)socket.emit('lesson25',room.lesson25);
      if (room.status === 'finished') publishCertificates(room);
      return;
    }
    if (room.status !== 'lobby') return cb?.({ ok: false, error: 'Таймаш башталып кеткен. Кийинки жолу эртерээк кошул.' });
    if(room.lesson25?.locked)return cb?.({ok:false,error:'Кирүү жабык · Вход закрыт'});
    if(room.players.size>=(room.meta.playMode==='duel'?2:Math.min(100,room.participantLimit ?? 100)))return cb?.({ok:false,error:'Бөлмө толду'});
    const clean = cleanLabel(name, 20) || (account ? 'Окуучу' : '');
    if (!clean) return cb?.({ ok: false, error: 'Атыңды жаз' });
    const taken = new Set([...room.players.values()].map(p => p.name.toLowerCase()));
    let finalName = clean, n = 2; while (taken.has(finalName.toLowerCase())) finalName = `${clean} ${n++}`;
    const team=room.meta.playMode==='teams'?([...room.players.values()].filter(p=>p.team==='Көк').length<=[...room.players.values()].filter(p=>p.team==='Кызыл').length?'Көк':'Кызыл'):null;
    const seat = (room.lastSeat ?? Math.max(room.players.size, ...[...room.players.values()].map(player => player.seat || 0))) + 1;
    room.lastSeat = seat;
    const p = { id: rid(), name: finalName, team, seat, email: account?.email || null,
      rewardLearner:account?.user?.verified===true && account.user.role!=='teacher' && account.user.adminGranted!==true,
      certificateName: cleanLabel(account?.user.profile16?.name) || cleanLabel(certificateName), shareName: shareName === true, socketId: socket.id, connected: true, score: 0, correct: 0, streak: 0 };
    room.players.set(p.id, p);
    persistRoom(room);
    socket.join(room.code); socket.data.playerRoom = room.code; socket.data.playerId = p.id;
    cb?.({ ok: true, playerId: p.id, name: p.name, code: room.code, status: room.status,
      theme: roomTheme(room), seat, shareName: p.shareName, players: roomAudience(room) });
    if(room.lesson25)socket.emit('lesson25',room.lesson25);
    updateLobby(room);
  });

  socket.on('player:answer', ({ choice, index } = {}, cb) => {
    const room = rooms.get(socket.data.playerRoom); const pid = socket.data.playerId;
    if (!room || room.status !== 'question' || !room.players.has(pid)) return cb?.({ ok: false, error: 'Азыр жооп берүүгө болбойт' });
    if (room.players.get(pid).socketId !== socket.id || room.answers.has(pid)) return cb?.({ ok: false, error: 'Жооп кабыл алынган' });
    if (index !== undefined && index !== room.current + 1) return cb?.({ ok: false, error: 'Суроо жаңырды' });
    const q = room.questions[room.current]; const c = choice;
    if (!Number.isInteger(c) || c < 0 || c >= q.options.length) return cb?.({ ok: false, error: 'Туура эмес вариант' });
    const elapsed = Date.now() - room.startedAt;
    if (Date.now() >= room.endsAt) return cb?.({ ok: false, error: 'Убакыт бүттү' });
    room.answers.set(pid, { choice: c, elapsed });
    const player = room.players.get(pid);
    player.rewardAnswers = (player.rewardAnswers || 0)+1;
    persistRoom(room);
    cb?.({ ok: true });
    io.to(room.hostSocketRoom).emit('question:progress', questionProgress(room));
    const active = [...room.players.values()].filter(p => p.connected);
    if (active.length && active.every(p => room.answers.has(p.id))) revealQuestion(room); // бардыгы жооп берди — токтотпой көрсөтөбүз
  });

  socket.on('disconnect', () => {
    const room = rooms.get(socket.data.playerRoom);
    if (room) {
      const p = room.players.get(socket.data.playerId);
      if (p && p.socketId === socket.id) {
        p.connected = false; p.socketId = null;
        if (room.status === 'lobby') {
          updateLobby(room);
          setTimeout(() => {
            if (room.status !== 'lobby' || p.connected || room.players.get(p.id) !== p) return;
            room.players.delete(p.id);
            if (rooms.get(room.code) === room && server.listening) persistRoom(room);
            updateLobby(room);
          }, 30000).unref();
        }
        else if (room.status === 'question') {
          const active = [...room.players.values()].filter(x => x.connected);
          if (active.length && active.every(x => room.answers.has(x.id))) revealQuestion(room);
        }
      }
    }
    // Мугалимдин байланышы үзүлсө — 10 мүнөт күтөбүз (кайра туташса уланат)
    const hr = rooms.get(socket.data.hostRoom);
    if (hr && hr.hostSocketId === socket.id) { hr.hostSocketId = null; hr.hostLeftAt = Date.now(); }
  });
});

// Эски бөлмөлөрдү тазалоо
const cleanup = setInterval(() => {
  const now = Date.now();
  for (const [code, r] of rooms) {
    const abandoned = !r.hostSocketId && r.hostLeftAt && now - r.hostLeftAt > 10 * 60 * 1000;
    const old = now - r.createdAt > 6 * 60 * 60 * 1000 || (r.finishedAt && now - r.finishedAt > 30 * 60 * 1000);
    if (abandoned || old) { clearTimer(r); io.to(code).emit('host:left'); rooms.delete(code); forgetRoom(code); }
  }
}, 60 * 1000).unref?.();

server.on('close', () => {
  clearInterval(cleanup);
  for (const room of rooms.values()) clearTimer(room);
});

const drainRoomStorage = () => Promise.all([roomStore?.drain(), ...pendingCertificates]);

module.exports = { app, server, io, rooms, drainRoomStorage }; // тестирлөө үчүн
if (require.main === module) {
  process.once('SIGTERM', () => {
    io.close(async () => {
      await drainRoomStorage();
      process.exit(0);
    });
  });
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`\nAGARTUU 27.0 иштеп жатат: http://localhost:${PORT}/multiplayer.html`);
    const lan = []; for (const l of Object.values(os.networkInterfaces())) for (const i of l || []) if (i.family === 'IPv4' && !i.internal) lan.push(i.address);
    lan.forEach(a => console.log(`Окуучулар (бир Wi-Fi): http://${a}:${PORT}/join.html`));
  });
}
