/* ORT MATH LAB — QR онлайн таймаш серверу (Kahoot сыяктуу).
   Суроолор жана туура жооптор СЕРВЕРДЕ сакталат; окуучуларга жооп таймер бүткөндө гана жөнөтүлөт. */
const express = require('express');
const http = require('http');
const os = require('os');
const path = require('path');
const { Server } = require('socket.io');
const bank = require('./bank-server.js');
const QRCode = require('qrcode');
const crypto = require('crypto');

const app = express();
if(process.env.RENDER||process.env.ORT_HTTPS==='1')app.set('trust proxy',1);
require('./account-server')(app,express);
require('./center15-server')(app,express);
require('./tutor-server')(app,express,bank);
const server = http.createServer(app);
const io = new Server(server);
const PORT = process.env.PORT || 3000;

/* ---------- Статикалык файлдар ---------- */
const fs = require('fs');
app.get(['/ultra-tools.html','/smart10.html','/tutor72.html','/materials.html'],(req,res)=>res.redirect('/'));
app.get(['/teacher14.html','/multiplayer.html'],(req,res,next)=>{res.set('Cache-Control','no-store');if(!(process.env.RENDER||process.env.DATABASE_URL)||['teacher','admin'].includes(app.locals.ortAccountRole(req)))return next();res.redirect('/');});
const publicFiles = new Set(fs.readdirSync(__dirname).filter(n=>/\.(html|css|js|webmanifest)$/.test(n)&&!/(server\.js$|^server\.js$)/.test(n)).concat(['icons/icon-192.png','icons/icon-512.png','icons/maskable-192.png','icons/maskable-512.png','icons/agartuu-logo.png']));
app.use((req,res,next)=>{if(req.path==='/'||publicFiles.has(req.path.slice(1))) return express.static(__dirname,{dotfiles:'ignore'})(req,res,next);next();});

app.get('/api/qr', async (req, res) => {
  try {
    const value = String(req.query.text || '').slice(0, 2000);
    if (!value) return res.status(400).json({ ok: false, error: 'QR мазмуну бош' });
    const dataUrl = await QRCode.toDataURL(value, { width: 260, margin: 2, errorCorrectionLevel: 'M', color: { dark: '#1e3a8a', light: '#ffffff' } });
    res.json({ ok: true, dataUrl });
  } catch (error) { res.status(500).json({ ok: false, error: 'QR түзүлбөй калды' }); }
});

app.get('/health', (_req, res) => res.json({ ok: true, service: 'ORT MATH LAB realtime', rooms: rooms.size, questions: bank.all.length }));

// Мугалимдин компьютери localhost'то ачылса, окуучулар үчүн Wi-Fi дарегин (LAN) көрсөтөбүз.
app.get('/api/info', (_req, res) => {
  const lan = [];
  if(process.env.ORT_HTTPS!=='1') for (const list of Object.values(os.networkInterfaces()))
    for (const i of list || []) if (i.family === 'IPv4' && !i.internal) lan.push(`http://${i.address}:${PORT}`);
  res.json({ ok: true, port: PORT, lan, topics: bank.topics.map(t => ({ id: t.id, title: t.title, sec: t.sec, count: bank.forTopic(t.id).length })) });
});

/* ---------- Бөлмөлөр ---------- */
const rooms = new Map();
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const newCode = () => { let c; do { c = Array.from({ length: 5 }, () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]).join(''); } while (rooms.has(c)); return c; };
const rid = () => crypto.randomBytes(24).toString('hex');

function ranking(room) {
  return [...room.players.values()]
    .sort((a, b) => b.score - a.score || b.correct - a.correct || a.name.localeCompare(b.name, 'ky'))
    .map((p, i) => ({ rank: i + 1, id: p.id, name: p.name, score: p.score, correct: p.correct, streak: p.streak, connected: p.connected, team:p.team||null }));
}
const publicPlayers = room => ranking(room).map(({ id, ...p }) => p);
function lobbyState(room) {
  return { code: room.code, status: room.status, total: room.questions.length, players: [...room.players.values()].map(p => ({ id: p.id, name: p.name, team:p.team||null })), variant: room.meta };
}
function publicQuestion(room) {
  const q = room.questions[room.current];
  return {
    index: room.current + 1, total: room.questions.length, seconds: room.seconds, endsAt: room.endsAt, serverNow: Date.now(),
    question: { category: q.category && !String(q.category).startsWith('Тема:') ? q.category : (bank.byId[q.topicId]?.title || ''), section: bank.SEC_LABEL[q.sec] || '', question: q.question, columns: q.columns || null, options: q.options, diagram: q.diagram || '', passage: q.passage || '', passageTitle: q.passageTitle || '' },
  };
}
function clearTimer(room) { if (room.timer) { clearTimeout(room.timer); room.timer = null; } }

function askQuestion(room) {
  clearTimer(room);
  room.current++;
  if (room.current >= room.questions.length) return finishGame(room);
  room.status = 'question';
  room.answers = new Map();
  room.startedAt = Date.now();
  room.endsAt = room.startedAt + room.seconds * 1000;
  io.to(room.code).emit('question:new', publicQuestion(room));
  room.timer = setTimeout(() => revealQuestion(room), room.seconds * 1000 + 400);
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
  const top = board.slice(0, 5).map(({ id, ...p }) => p);
  const common = { index: room.current + 1, total: room.questions.length, correctIndex: q.answer, explanation: q.explanation || '', counts, top, last: room.current + 1 >= room.questions.length };
  io.to(room.hostSocketRoom).emit('question:reveal', { ...common, answered: room.answers.size, players: board.length });
  for (const p of room.players.values()) {
    if (!p.socketId) continue;
    const me = board.find(b => b.id === p.id);
    io.to(p.socketId).emit('player:result', { ...common, answered: p.last.answered, correct: p.last.correct, points: p.last.points, score: p.score, rank: me?.rank, of: board.length, streak: p.streak, chosen: room.answers.get(p.id)?.choice ?? null });
  }
}

function teamBoard(room){if(room.meta.playMode!=="teams")return [];return ["Көк","Кызыл"].map(name=>{const members=[...room.players.values()].filter(p=>p.team===name);return {name,members:members.length,score:members.length?Math.round(members.reduce((a,p)=>a+p.score,0)/members.length):0}}).sort((a,b)=>b.score-a.score)}
function finishGame(room) {
  clearTimer(room);
  room.status = 'finished';
  const board = ranking(room);
  io.to(room.hostSocketRoom).emit('game:finished', { leaderboard: board.map(({ id, ...p }) => p), teams:teamBoard(room), total: room.questions.length });
  for (const p of room.players.values()) {
    if (!p.socketId) continue;
    const me = board.find(b => b.id === p.id);
    io.to(p.socketId).emit('game:finished', { leaderboard: board.slice(0, 5).map(({ id, ...x }) => x), teams:teamBoard(room), me: me && { rank: me.rank, score: me.score, correct: me.correct }, total: room.questions.length, of: board.length });
  }
  room.finishedAt = Date.now();
}

const hostRoomOf = socket => { const r = rooms.get(socket.data.hostRoom); return r && r.hostSocketId === socket.id ? r : null; };

io.on('connection', socket => {
  /* ----- Мугалим ----- */
  socket.on('host:create', (opts, cb) => {
    try {
      if(process.env.RENDER||process.env.DATABASE_URL){const role=app.locals.ortAccountRole(socket.request);if(!['teacher','admin'].includes(role))return cb?.({ok:false,error:'Ырасталган мугалим аккаунту керек.'});}
      const variant = ['ort', 'logic', 'math', 'topic','custom'].includes(opts?.variant) ? opts.variant : 'ort';
      let questions;
      if(variant==='custom'){
        const list=opts?.custom;if(!Array.isArray(list)||list.length<1||list.length>30)return cb?.({ok:false,error:'1–30 суроо керек'});
        if(list.some(q=>!q||typeof q.question!=='string'||!q.question.trim()||q.question.length>500||!Array.isArray(q.options)||q.options.length!==4||q.options.some(o=>typeof o!=='string'||!o.trim()||o.length>200)||new Set(q.options).size!==4||!Number.isInteger(q.answer)||q.answer<0||q.answer>3))return cb?.({ok:false,error:'Суроонун форматы туура эмес'});
        questions=list.map((q,i)=>({id:'custom-'+i,sec:'B',category:'Мугалимдин суроосу',question:q.question,options:q.options,answer:q.answer,explanation:String(q.explanation||'').slice(0,500)}));
      }else questions = bank.pick({ variant, count: opts?.count, topicId: opts?.topicId, difficulty:opts?.difficulty });
      const playMode=['solo','teams'].includes(opts?.playMode)?opts.playMode:'solo';
      if(rooms.size>=150)return cb?.({ok:false,error:'Серверде бөлмөлөр көп. Кийин кайра сына.'});
      if (!questions.length) return cb?.({ ok: false, error: 'Бул тема жана деңгээл боюнча жетиштүү суроо жок. Суроо санын азайт же деңгээлди өзгөрт.' });
      const seconds = Math.max(5, Math.min(180, Number(opts?.seconds) || 30));
      const code = newCode();
      const room = { code, hostSocketId: socket.id, hostKey: rid(), hostSocketRoom: code + ':host', questions, seconds, players: new Map(), status: 'lobby', current: -1, answers: new Map(), timer: null, createdAt: Date.now(), meta: { variant,playMode, topicId: opts?.topicId || null, title: variant === 'topic' ? bank.byId[opts?.topicId]?.title : undefined } };
      rooms.set(code, room);
      socket.join(code); socket.join(room.hostSocketRoom);
      socket.data.hostRoom = code;
      cb?.({ ok: true, code, hostKey: room.hostKey, total: questions.length, seconds, state: lobbyState(room) });
    } catch (e) { console.error(e); cb?.({ ok: false, error: 'Бөлмө түзүүдө ката кетти' }); }
  });

  socket.on('host:resume', ({ code, hostKey } = {}, cb) => {
    const room = rooms.get(String(code || '').toUpperCase());
    if (!room || room.hostKey !== hostKey) return cb?.({ ok: false });
    room.hostSocketId = socket.id; socket.data.hostRoom = room.code;
    socket.join(room.code); socket.join(room.hostSocketRoom);
    cb?.({ ok: true, state: lobbyState(room), status: room.status, board: publicPlayers(room), question: room.status === 'question' ? publicQuestion(room) : null });
  });

  socket.on('host:start', cb => {
    const room = hostRoomOf(socket); if (!room) return cb?.({ ok: false, error: 'Бөлмө табылган жок' });
    if (room.status !== 'lobby') return cb?.({ ok: false, error: 'Таймаш башталган' });
    if (!room.players.size) return cb?.({ ok: false, error: 'Адегенде кеминде бир окуучу кошулсун' });
    if(room.meta.playMode==='duel'&&room.players.size!==2)return cb?.({ok:false,error:'Дуэль үчүн эки катышуучу керек'});
    if(room.meta.playMode==='teams'&&room.players.size<2)return cb?.({ok:false,error:'Командалык таймашка эки же көп катышуучу керек'});
    io.to(room.code).emit('game:started', { total: room.questions.length });
    askQuestion(room);
    cb?.({ ok: true });
  });

  // Суроо учурунда → жоопту дароо ачуу; жооп ачык болсо → кийинки суроо.
  socket.on('host:next', cb => {
    const room = hostRoomOf(socket); if (!room) return cb?.({ ok: false });
    if (room.status === 'question') revealQuestion(room);
    else if (room.status === 'reveal') askQuestion(room);
    cb?.({ ok: true, status: room.status });
  });

  socket.on('host:finish', cb => { const room = hostRoomOf(socket); if (!room) return cb?.({ ok: false }); finishGame(room); cb?.({ ok: true }); });

  socket.on('host:kick', ({ id } = {}, cb) => {
    const room = hostRoomOf(socket); if (!room || room.status !== 'lobby') return cb?.({ ok: false });
    const p = room.players.get(id); if (!p) return cb?.({ ok: false });
    if (p.socketId) io.to(p.socketId).emit('player:kicked');
    room.players.delete(id);
    io.to(room.hostSocketRoom).emit('lobby:update', lobbyState(room));
    cb?.({ ok: true });
  });

  /* ----- Окуучу ----- */
  socket.on('player:join', ({ code, name, playerId } = {}, cb) => {
    const room = rooms.get(String(code || '').trim().toUpperCase());
    if (!room) return cb?.({ ok: false, error: 'Бөлмө коду табылган жок. Кодду кайра текшер.' });
    // Кайра туташуу (телефон өчүп күйсө же барак жаңыртылса)
    const existing = playerId && room.players.get(playerId);
    if (existing) {
      existing.socketId = socket.id; existing.connected = true;
      socket.join(room.code); socket.data.playerRoom = room.code; socket.data.playerId = existing.id;
      return cb?.({ ok: true, playerId: existing.id, name: existing.name, code: room.code, status: room.status, question: room.status === 'question' ? publicQuestion(room) : null, answered: room.status === 'question' && room.answers.has(existing.id) });
    }
    if (room.status !== 'lobby') return cb?.({ ok: false, error: 'Таймаш башталып кеткен. Кийинки жолу эртерээк кошул.' });
    if(room.players.size>=(room.meta.playMode==='duel'?2:100))return cb?.({ok:false,error:'Бөлмө толду'});
    let clean = String(name || '').replace(/\s+/g, ' ').trim().slice(0, 20);
    if (!clean) return cb?.({ ok: false, error: 'Атыңды жаз' });
    const taken = new Set([...room.players.values()].map(p => p.name.toLowerCase()));
    let finalName = clean, n = 2; while (taken.has(finalName.toLowerCase())) finalName = `${clean} ${n++}`;
    const team=room.meta.playMode==='teams'?([...room.players.values()].filter(p=>p.team==='Көк').length<=[...room.players.values()].filter(p=>p.team==='Кызыл').length?'Көк':'Кызыл'):null;
    const p = { id: rid(), name: finalName,team, socketId: socket.id, connected: true, score: 0, correct: 0, streak: 0 };
    room.players.set(p.id, p);
    socket.join(room.code); socket.data.playerRoom = room.code; socket.data.playerId = p.id;
    cb?.({ ok: true, playerId: p.id, name: p.name, code: room.code, status: room.status });
    io.to(room.hostSocketRoom).emit('lobby:update', lobbyState(room));
  });

  socket.on('player:answer', ({ choice } = {}, cb) => {
    const room = rooms.get(socket.data.playerRoom); const pid = socket.data.playerId;
    if (!room || room.status !== 'question' || !room.players.has(pid)) return cb?.({ ok: false, error: 'Азыр жооп берүүгө болбойт' });
    if (room.answers.has(pid)) return cb?.({ ok: false, error: 'Жооп кабыл алынган' });
    const q = room.questions[room.current]; const c = Number(choice);
    if (!Number.isInteger(c) || c < 0 || c >= q.options.length) return cb?.({ ok: false, error: 'Туура эмес вариант' });
    const elapsed = Date.now() - room.startedAt;
    if (elapsed > room.seconds * 1000 + 300) return cb?.({ ok: false, error: 'Убакыт бүттү' });
    room.answers.set(pid, { choice: c, elapsed });
    cb?.({ ok: true });
    io.to(room.hostSocketRoom).emit('question:progress', { answered: room.answers.size, players: [...room.players.values()].filter(p => p.connected).length });
    const active = [...room.players.values()].filter(p => p.connected);
    if (active.length && active.every(p => room.answers.has(p.id))) revealQuestion(room); // бардыгы жооп берди — токтотпой көрсөтөбүз
  });

  socket.on('disconnect', () => {
    const room = rooms.get(socket.data.playerRoom);
    if (room) {
      const p = room.players.get(socket.data.playerId);
      if (p && p.socketId === socket.id) {
        p.connected = false; p.socketId = null;
        if (room.status === 'lobby') { room.players.delete(p.id); io.to(room.hostSocketRoom).emit('lobby:update', lobbyState(room)); }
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
setInterval(() => {
  const now = Date.now();
  for (const [code, r] of rooms) {
    const abandoned = !r.hostSocketId && r.hostLeftAt && now - r.hostLeftAt > 10 * 60 * 1000;
    const old = now - r.createdAt > 6 * 60 * 60 * 1000 || (r.finishedAt && now - r.finishedAt > 30 * 60 * 1000);
    if (abandoned || old) { clearTimer(r); io.to(code).emit('host:left'); rooms.delete(code); }
  }
}, 60 * 1000).unref?.();

module.exports = { app, server, io, rooms }; // тестирлөө үчүн
if (require.main === module) {
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`\nORT MATH LAB иштеп жатат: http://localhost:${PORT}/multiplayer.html`);
    const lan = []; for (const l of Object.values(os.networkInterfaces())) for (const i of l || []) if (i.family === 'IPv4' && !i.internal) lan.push(i.address);
    lan.forEach(a => console.log(`Окуучулар (бир Wi-Fi): http://${a}:${PORT}/join.html`));
  });
}
