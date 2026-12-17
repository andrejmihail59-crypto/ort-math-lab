'use strict';

const crypto = require('node:crypto');
const { isDeepStrictEqual } = require('node:util');
const { score: cupScore } = require('./cup-server');
const { contentItem, publicContent } = require('./admin-content-server');
const { names: flagNames, resolveFlags } = require('./smart-flags-server');
const questionAudit = require('./question-audit-server');
const review = require('./admin-review17-server');
const assessmentPublication = require('./assessment-publication-server');
const managed = require('./managed-question-bank17-server');
const explanations = require('./answer-explanation1944');
const { channels, normalize } = require('./footer-contacts');
const subscriptions = require('./subscription-catalog-server');
const billing = require('./subscription-billing-server');
const rewards = require('./subscription-rewards-server');

const ownerEmail = () => String(process.env.ORT_ADMIN_EMAIL || '').trim().toLowerCase();
const text = (value, max) => typeof value === 'string' ? value.normalize('NFC').trim().slice(0, max) : '';
const dateMs = value => Date.parse(value) || 0;
const blocked = (user, now = Date.now()) => dateMs(user?.blockedUntil16) > now;
const eligible = (email, user) => Boolean(email && email === ownerEmail() && process.env.ORT_ADMIN_UID &&
  user?.verified === true && user.firebaseUid === process.env.ORT_ADMIN_UID);
const role = (email, user) => eligible(email, user) && user.adminGranted === true ? 'admin' : user?.role === 'teacher' ? 'teacher' : 'student';
const paths = '/api/account/admin';
const day = 24 * 60 * 60 * 1000;
const confirmation = 'ЫРАСТАЙМ';

function audit(entry, actor, action, target, changes) {
  return { ...entry, adminAudit16: [...(entry.adminAudit16 || []), {
    id: crypto.randomUUID(), date: new Date().toISOString(), actor, action, target, ...changes
  }] };
}

function boundedPage(req, all) {
  const offset = Math.max(0, Math.min(all.length, Number.parseInt(req.query.offset, 10) || 0));
  return { offset, total: all.length, items: all.slice(offset, offset + 25) };
}

function applicationOf(user) {
  if (user.teacherApplication16) return user.teacherApplication16;
  if (user.requestedRole === 'teacher' && user.role !== 'teacher')
    return { status: 'pending', name: user.profile16?.name || '', subject: '', institution: '', note: '', submittedAt: null };
  return null;
}

function pendingApplication(email, user) {
  const current = role(email, user);
  if (current === 'teacher' && email !== ownerEmail() && user.studentApplication17?.status === 'pending')
    return { ...user.studentApplication17, requestedRole: 'student', name: user.profile16?.name || '' };
  const teacher = current === 'student' ? applicationOf(user) : null;
  return teacher?.status === 'pending' ? { ...teacher, requestedRole: 'teacher' } : null;
}

function install(app, { auth, route, write, read, readAll, directory, limit, bad, profileId, summary, groupsOf, cleanResult, sessions, health }) {
  app.locals.ortManagedQuestionHistory = async () => {
    const owner = ownerEmail();
    if (!owner) return null;
    const user = await read(owner);
    return user && managed.accountHistory(user);
  };
  const lessons = require('./topic-lessons193-server');
  const pdfImport = require('./pdf-import194-server');
  const curriculum = require('./curriculum193');
  app.locals.ortPublishedLessons = async () => lessons.published((ownerEmail() ? await read(ownerEmail()) : null)?.topicLessons193);
  app.get('/api/topic-lessons', route(async (_req,res)=>{
    res.set('Cache-Control','no-store').json({ lessons:await app.locals.ortPublishedLessons(),
      archived:(await app.locals.ortManagedQuestionHistory())?._archivedTopics || [] });
  }));
  const invalid = (res, message = 'Маалымат жараксыз.') => bad(res, message);
  const forbid = res => bad(res, 'Super Admin укугу керек.', 403);
  const adminOnly = (req, res, next) => role(req.account.email, req.account.user) === 'admin' ? next() : forbid(res);
  const get = (name, fn) => app.get(paths + name, auth, adminOnly, route(fn));
  function change(name, fn, parser) {
    app.post(paths + name, auth, adminOnly, limit, ...(parser ? [parser] : []), route(async (req, res) => {
      const confirmed=parser ? req.get('X-AGARTUU-Import-Confirm')==='yes' : req.body?.confirmation===confirmation;
      if (!confirmed) return invalid(res, 'Аракетти ырастоо керек.');
      const actor = req.account.email;
      await write(res, null, async ({ users, put, client }, response) => {
        const current = users[actor];
        if (role(actor, current) !== 'admin') return forbid(response);
        const log = async (action, target, changes) => put(actor, audit(users[actor], profileId(actor), action, target, changes));
        return fn(req, response, { users, put, client, actor, log });
      });
    }));
  }

  billing.install(app, {auth, route, write, read, role, ownerEmail});
  rewards.install(app, {auth, route, write, read, role, ownerEmail});
  const subscriptionError = (res, status, code) => res.status(status).json({code, error:
    status===409 ? 'Маалымат өзгөргөн. Баракты жаңылаңыз.' : 'Тариф маалыматы жараксыз.'});
  get('/subscription-catalog', (req,res)=>res.json(subscriptions.view(subscriptions.settings(req.account.user),true)));
  change('/subscription-catalog', async (req,res,{users,put,actor})=>{
    const current = subscriptions.settings(users[actor]);
    if (req.body.revision!==current.revision) return subscriptionError(res,409,'PLAN_CONFLICT');
    const clean = subscriptions.normalize(req.body.settings);
    if (!clean) return subscriptionError(res,400,'PLAN_INVALID');
    if (isDeepStrictEqual(clean,{plans:current.plans,examPacks:current.examPacks}))
      return res.json(subscriptions.view(current,true));
    const saved = { ...clean, revision: current.revision+1 };
    await put(actor,audit({ ...users[actor], subscriptionCatalog22:saved },profileId(actor),
      'subscription.catalog.update','subscription-catalog',{revision:saved.revision}));
    res.json(subscriptions.view(saved,true));
  });

  get('/subscription-promotions', (req,res)=>res.json(billing.promotions(req.account.user)));
  change('/subscription-promotions', async (req,res,{users,actor,put})=>{
    const owner = users[actor], state = billing.promotions(owner);
    if (req.body.revision!==state.revision) return subscriptionError(res,409,'PLAN_CONFLICT');
    const promo = billing.changePromotion(state,req.body.promotion || {});
    if (!promo) return subscriptionError(res,400,'PLAN_INVALID');
    const next = {revision:state.revision+1,items:[...state.items.filter(row=>row.code!==promo.code),promo]};
    await put(actor,audit({...owner,subscriptionPromotions22:next},profileId(actor),
      'subscription.promotion.update',promo.code,{revision:next.revision,active:promo.active}));
    res.json(next);
  });

  get('/subscription-rewards', (req,res)=>res.json(rewards.settings(req.account.user)));
  change('/subscription-rewards', async(req,res,{users,actor,put})=>{
    const owner = users[actor], state = rewards.settings(owner);
    if (req.body.revision!==state.revision) return subscriptionError(res,409,'PLAN_CONFLICT');
    const next = rewards.edit(state,req.body.id,req.body.rule);
    if (!next) return subscriptionError(res,400,'PLAN_INVALID');
    await put(actor,audit({...owner,subscriptionRewards22:next},profileId(actor),
      'subscription.reward.update',req.body.id,{revision:next.revision,enabled:next.rules[req.body.id].enabled}));
    res.json(next);
  });

  function footerContacts(user) {
    const state = user?.footerContacts181;
    const contacts = Object.fromEntries(channels
      .map(channel => [channel, normalize(channel, state?.contacts?.[channel])])
      .filter(([, value]) => value));
    return { contacts, revision: state?.revision || 0 };
  }

  app.get('/api/footer-contacts', route(async (_req, res) => {
    res.set('Cache-Control', 'no-store');
    const owner = ownerEmail();
    const user = owner ? await read(owner) : null;
    res.json({ contacts: footerContacts(user).contacts });
  }));
  get('/footer-contacts', (req, res) => res.json(footerContacts(req.account.user)));
  change('/footer-contacts', async (req, res, { users, put, actor }) => {
    const { contacts, revision } = req.body;
    if (!contacts || typeof contacts !== 'object' || Array.isArray(contacts) ||
        Object.keys(contacts).some(key => !channels.includes(key))) return res.status(400).json({ code:'CONTACT_INVALID' });

    const clean = {};
    for (const channel of channels) {
      const value = normalize(channel, Object.hasOwn(contacts, channel) ? contacts[channel] : '');
      if (value === null) return res.status(400).json({ code:'CONTACT_INVALID', channel });
      if (value) clean[channel] = value;
    }

    const user = users[actor];
    const saved = footerContacts(user);
    if (revision !== saved.revision) return res.status(409).json({ code:'CONTACT_CONFLICT' });
    if (isDeepStrictEqual(saved.contacts, clean)) return res.json(saved);
    const next = { contacts:clean, revision:revision + 1 };
    const updated = { ...user, footerContacts181:next };
    await put(actor, audit(updated, profileId(actor), 'footer-contacts.update', 'footer', { channels:Object.keys(clean) }));
    res.json(next);
  });

  app.post(paths + '/activate', auth, limit, route(async (req, res) => {
    const email = req.account.email;
    const key = typeof req.body?.key === 'string' && req.body.key.length <= 512 ? req.body.key : '';
    const secret = process.env.ORT_ADMIN_SETUP_KEY || '';
    const hash = value => crypto.createHash('sha256').update(value).digest();
    if (!eligible(email, req.account.user) || secret.length < 32 || !crypto.timingSafeEqual(hash(key), hash(secret))) return forbid(res);
    await write(res, email, async ({ users, put }, response) => {
      const user = users[email];
      if (!eligible(email, user)) return forbid(response);
      if (user.adminGranted !== true)
        await put(email, audit({ ...user, adminGranted: true }, profileId(email), 'super-admin.activate', profileId(email)));
      response.json({ role: 'admin' });
    });
  }));

  app.get('/api/account/teacher-application', auth, (req, res) => res.json({ application: applicationOf(req.account.user) }));
  app.post('/api/account/teacher-application', auth, limit, route(async (req, res) => {
    const email = req.account.email;
    const name = text(req.body?.name, 100), subject = text(req.body?.subject, 120);
    const institution = text(req.body?.institution, 160), note = text(req.body?.note, 1000);
    if (!name || !subject || !institution || !note) return invalid(res, 'Бардык талааны толтуруңуз.');
    await write(res, email, async ({ users, put }, response) => {
      const user = users[email];
      if (role(email, user) !== 'student') return bad(response, 'Бул өтүнмө окуучулар үчүн.', 403);
      if (user.teacherApplication16?.status === 'pending') return bad(response, 'Өтүнмө кароодо.', 409);
      const application = { status: 'pending', name, subject, institution, note, submittedAt: new Date().toISOString() };
      await put(email, { ...user, teacherApplication16: application });
      response.json({ application });
    });
  }));

  app.get('/api/account/student-application', auth, (req, res) => {
    res.json({ application: req.account.user.studentApplication17 || null });
  });
  app.post('/api/account/student-application', auth, limit, route(async (req, res) => {
    const { email } = req.account;
    const note = text(req.body?.note, 1000);
    if (!note) return invalid(res, 'Өтүнмөнүн себебин жазыңыз.');
    await write(res, email, async ({ users, put }, response) => {
      const user = users[email];
      if (email === ownerEmail() || role(email, user) !== 'teacher') return forbid(response);
      if (user.studentApplication17?.status === 'pending') return bad(response, 'Өтүнмө кароодо.', 409);
      const application = { status: 'pending', note, submittedAt: new Date().toISOString() };
      await put(email, { ...user, studentApplication17: application });
      response.json({ application });
    });
  }));

  const safeAccount = ([email, user]) => ({
    id: profileId(email), email, name: user.profile16?.name || '', role: role(email, user),
    registeredAt: user.registeredAt || null, lastActiveAt: user.lastActiveAt || null,
    blockedUntil: blocked(user) ? user.blockedUntil16 : null
  });
  const entryFor = (users, id) => Object.entries(users).find(([email]) => profileId(email) === id);
  const pending = entries => entries.filter(([email, user]) => pendingApplication(email, user));
  function scores(user, cups, paperGrades = []) {
    let legacy = [];
    try { legacy = JSON.parse(user.backup?.ort_platform_6_state || '{}').history || []; } catch {}
    const results = new Map();
    for (const item of [...(Array.isArray(legacy) ? legacy : []), ...(user.results || [])]) {
      const result = cleanResult(item);
      if (result) results.set(result.id, { type: 'ORT', date: result.completedAt || result.day, score: result.score, maximum: result.maxScore });
    }
    for (const item of user.subjectResults16 || []) results.set('subject:' + item.id,
      { type: 'Предмет', date: item.date, score: item.score, maximum: item.maxScore || 150, subject: item.subject });
    for (const item of user.assessment17?.history || []) results.set('assessment:' + item.id,
      { type: 'Сервердик сынак', date: item.date, score: item.score, maximum: item.maximum });
    for (const [key, item] of Object.entries(user.onlineAttempts16 || {})) if (item.result)
      results.set('online:' + key, { type: 'Онлайн', date: item.endsAt ? new Date(item.endsAt).toISOString() : null, score: item.result.percent, maximum: 100 });
    for (const [key, item] of Object.entries(user.cupAttempts16 || {})) if (item.submittedAt) {
      const cup = cups.get(key);
      const score = cup ? cupScore(cup, item).percent : null;
      results.set('cup:' + key, { type: 'CUP', date: new Date(item.submittedAt).toISOString(), score, maximum: 100 });
    }
    for (const item of paperGrades) results.set('paper:' + item.id,
      { type: 'Scan', date: item.date, score: item.percent, maximum: 100 });
    return [...results.values()].sort((a, b) => dateMs(b.date) - dateMs(a.date));
  }

  const cupsOf = users => new Map(users.flatMap(user => (user.cups16 || []).map(cup => [cup.id, cup])));
  get('', async (_req, res) => {
    const entries = Object.entries(await readAll());
    const now = Date.now();
    const series = Array.from({ length: 30 }, (_, i) => ({
      day: new Date(now - (29 - i) * day).toISOString().slice(0, 10), registrations: 0, active: 0, tests: 0, live: 0
    }));
    const dates = new Map(series.map(row => [row.day, row]));
    const count = (field, when) => {
      const stamp = dateMs(when);
      const row = stamp && dates.get(new Date(stamp).toISOString().slice(0, 10));
      if (row) row[field]++;
    };
    const stats = { accounts: entries.length, students: 0, teachers: 0, superAdmins: 0, active: 0,
      groups: 0, tests: 0, live: 0, pending: pending(entries).length, unknownRegistration: 0 };
    const games = new Set();
    const cups = cupsOf(entries.map(([, user]) => user));
    for (const [email, user] of entries) {
      const userRole = role(email, user);
      stats[userRole === 'admin' ? 'superAdmins' : userRole === 'teacher' ? 'teachers' : 'students']++;
      if (!blocked(user, now) && dateMs(user.lastActiveAt) > now - day) stats.active++;
      stats.groups += (user.groups13 || []).length;
      const grades = (user.groups13 || []).flatMap(group => group.paperGrades16 || []);
      const completed = scores(user, cups, grades);
      stats.tests += completed.length;
      completed.forEach(row => count('tests', row.date));
      for (const game of user.liveHistory16 || []) if (game.id && !games.has(game.id)) {
        games.add(game.id);
        count('live', game.date);
      }
      if (!dateMs(user.registeredAt)) stats.unknownRegistration++;
      count('registrations', user.registeredAt);
      count('active', user.lastActiveAt);
    }
    stats.live = games.size;
    stats.publishedContent = publicContent((entries.find(([email])=>email===ownerEmail())?.[1].adminContent16 || [])).length;
    res.json({ stats, series, health: await health() });
  });
  get('/users', async (req, res) => {
    const query = text(req.query.q, 100).toLocaleLowerCase();
    const { role: filterRole, state } = req.query;
    const cutoff = value => /^\d{4}-\d{2}-\d{2}$/.test(value) ? dateMs(value) : 0;
    const registered = cutoff(req.query.registered), active = cutoff(req.query.active);
    const stats = { all: 0, student: 0, teacher: 0, admin: 0, blocked: 0 };
    const users = (await directory()).filter(([email, user]) => {
      const userRole = role(email, user), locked = blocked(user);
      stats.all++;
      stats[userRole]++;
      if (locked) stats.blocked++;
      return (!filterRole || filterRole === userRole) && (!state || state === (locked ? 'blocked' : 'enabled')) &&
        (!registered || dateMs(user.registeredAt) >= registered) && (!active || dateMs(user.lastActiveAt) >= active) &&
        (email.toLocaleLowerCase().includes(query) || (user.profile16?.name || '').toLocaleLowerCase().includes(query));
    })
      .sort(([a], [b]) => a.localeCompare(b));
    const page = boundedPage(req, users);
    res.json({ ...page, items: page.items.map(safeAccount), stats });
  });
  get('/users/:id', async (req, res) => {
    const users = await readAll(), found = entryFor(users, req.params.id);
    if (!found) return bad(res, 'Аккаунт табылган жок.', 404);
    const [email, user] = found;
    const groups = groupsOf(users, email).map(({ owner, g }) => ({
      owner: profileId(owner), name: g.name, id: g.id, owned: owner === email, members: g.members?.length || 0
    }));
    const papers = groupsOf(users,email).flatMap(({ g }) => (g.paperGrades16 || []).filter(row => row.email === email));
    const actions = (req.account.user.adminAudit16 || []).filter(row => row.target === req.params.id).slice(-25).reverse();
    const application = pendingApplication(email, user);
    const applications = [applicationOf(user), user.studentApplication17].flatMap((row, index) => row ? [{
      requestedRole: index ? 'student' : 'teacher', status: row.status, submittedAt: row.submittedAt, decidedAt: row.decidedAt
    }] : []);
    const photo = user.profile16?.photo;
    const subscription = subscriptions.access(subscriptions.settings(req.account.user),user,role(email,user));
    res.json({ user: { ...safeAccount(found), photo: /^data:image\/(?:jpeg|png|webp);base64,[a-z\d+/=]+$/i.test(photo) ? photo : null }, subscription,
      groups, application, applications, actions, progress: summary(user), scores: boundedPage(req, scores(user, cupsOf(Object.values(users)), papers)) });
  });
  change('/users/:id/subscription', async (req,res,{users,put,actor,log})=>{
    const found = entryFor(users,req.params.id);
    if (!found) return bad(res,'Аккаунт табылган жок.',404);
    const [email,user] = found;
    const actualRole = role(email,user);
    if (actualRole==='admin' || blocked(user)) return forbid(res);
    const catalog = subscriptions.settings(users[actor]);
    const current = subscriptions.access(catalog,user,actualRole);
    if (req.body.role!==actualRole || req.body.revision!==current.revision)
      return subscriptionError(res,409,'PLAN_CONFLICT');
    const { action, days } = req.body;
    const source = req.body.source==='gift' ? 'gift' : 'manual';
    const reason = text(req.body.reason,160);
    const state = reason && subscriptions.applyGrant(user,actualRole,action,days);
    if (!state) return subscriptionError(res,400,'PLAN_INVALID');
    state.history.at(-1).source = source;
    const updated = { ...user, subscriptions22:state };
    await put(email,updated);
    await log('subscription.'+action,req.params.id,{ subscription:state.history.at(-1), reason });
    res.json(subscriptions.access(catalog,updated,actualRole));
  });
  get('/notifications', async (_req,res)=>res.json({count:pending(Object.entries(await readAll())).length}));
  get('/service-health', async (_req, res) => {
    const probe = await require('./firebase-server').checkSigningKeys().catch(() => false);
    res.json({ ...await health(), firebaseSigningKeys: probe, checkedAt: new Date().toISOString() });
  });
  get('/applications', async (req, res) => res.json(boundedPage(req, pending(Object.entries(await readAll())).map(found => ({
    ...safeAccount(found), application: pendingApplication(...found)
  })))));
  get('/audit', async (req, res) => {
    const signatures = Object.values(await readAll()).flatMap(account => account.certificateAudit17 || []);
    const events = [...(req.account.user.adminAudit16 || []), ...signatures].sort((a, b) => b.date.localeCompare(a.date));
    res.json(boundedPage(req, events));
  });
  get('/smart-flags', async (req, res) => res.json({ flags: resolveFlags(req.account.user.smartFlags16),
    locked: Object.keys(flagNames).filter(key => process.env[flagNames[key]] === 'off' || key==='winter' && !require('./winter21-server').available()) }));
  change('/smart-flags', async (req, res, { users, actor, put }) => {
    const { key, enabled } = req.body;
    if (!Object.hasOwn(flagNames, key) || typeof enabled !== 'boolean' || process.env[flagNames[key]] === 'off' || key==='winter' && !require('./winter21-server').available())
      return invalid(res, 'Модулдун жөндөөсү жараксыз.');
    const user = users[actor];
    const flags = { ...user.smartFlags16, [key]: enabled };
    await put(actor, audit({ ...user, smartFlags16: flags }, profileId(actor), 'feature.' + (enabled ? 'enable' : 'disable'), key));
    res.json({ flags: resolveFlags(flags) });
  });
  get('/question-audit', async (req, res) => {
    const { sources, findings, recurringTemplates } = questionAudit.audit();
    const source = text(req.query.source, 30);
    const query = text(req.query.q, 100).toLowerCase();
    const level = text(req.query.level, 15), language = text(req.query.language, 8);
    const rows = findings.filter(row => (!source || row.source === source) && (!level || row.level === level) &&
      (!language || (row.source === 'ru' ? 'ru' : 'ky') === language) &&
      (!query || row.id === query || row.question.toLowerCase().includes(query) || row.topic.toLowerCase().includes(query)));
    const reported = new Set(Object.values(await readAll()).flatMap(user => (user.feedback16 || []).map(row => row.source).filter(Boolean)));
    const counts = { stored: sources.reduce((sum, row) => sum + row.stored, 0), active: sources.reduce((sum, row) => sum + (['ky','ru'].includes(row.source)
      ? managed.teacherRows(req.account.user.mainQuestionHistory17, row.source).length : row.checked - row.findings), 0),
      repeats: findings.filter(row => row.codes.includes('duplicate')).length, reported: reported.size };
    res.json({ ...boundedPage(req, rows), sources, counts, issueLabels: questionAudit.issues, recurringTemplates });
  });
  app.locals.ortPublishedAssessment = async () => {
    const owner = ownerEmail();
    return owner ? (await read(owner))?.assessmentReview21?.published || null : null;
  };
  function assessmentDraft(user) {
    const { bank } = review.load(user);
    if (!bank?.forms || bank.purpose !== 'assessment-review') return null;
    const rows = bank.questions.map(row=>review.current(bank,user.questionReviews17,row));
    const approved = rows.filter(row=>row.status==='approved').length;
    const revision = crypto.createHash('sha256').update(JSON.stringify([bank,rows.map(row=>row.revision)])).digest('hex');
    return { bank, rows, approved, revision };
  }
  function assessmentSummary(user) {
    const draft = assessmentDraft(user);
    const live = user.assessmentReview21?.published;
    return {
      draft: draft && { version:draft.bank.version, revision:draft.revision, approved:draft.approved,
        questions:draft.rows.length, variants:draft.bank.forms.length },
      live: live ? { version:live.version,variants:live.forms.length } : null
    };
  }
  get('/assessment-bank', (req,res)=>res.json(assessmentSummary(req.account.user)));
  change('/assessment-bank/import', async (req,res,{users,actor,put})=>{
    const user = users[actor], state = user.assessmentReview21 || {};
    let bank;
    try { bank = assessmentPublication.importCandidate(req.body.bank,managed.accountHistory(user)); }
    catch { return invalid(res,'Форматты, булактарды, чыгарылыштарды жана варианттарды текшериңиз.'); }
    if (isDeepStrictEqual(state.candidate,bank)) return res.json(assessmentSummary(user));
    const source = review.load(user).bank;
    if (source?.version === bank.version || state.versions?.includes(bank.version) ||
        bank.questions.some(row=>Object.hasOwn(user.questionReviews17 || {},review.keyFor(bank,row.id))))
      return bad(res,'Банктын жаңы версиясын көрсөтүңүз.',409);
    const next = { ...user, assessmentReview21:{...state,candidate:bank,versions:[...new Set([...(state.versions || []),bank.version])] } };
    await put(actor,audit(next,profileId(actor),'assessment-bank.import',bank.version,{variants:bank.forms.length,count:bank.questions.length}));
    res.status(201).json(assessmentSummary(next));
  });
  change('/assessment-bank/publish', async (req,res,{users,actor,put})=>{
    const user = users[actor], draft = assessmentDraft(user);
    if (!draft || draft.revision !== req.body.revision) return bad(res,'Банктын кароосу өзгөрдү. Баракты кайра ачыңыз.',409);
    if (draft.approved !== draft.rows.length) return invalid(res,'Ар бир суроону бекитүү керек.');
    const reviewed = { ...draft.bank, questions:draft.rows.map(row=>row.question) };
    try {
      assessmentPublication.importCandidate(reviewed,managed.accountHistory(user));
    } catch { return invalid(res,'Бекитилген материал варианттын талаптарына жооп бербейт.'); }
    const archived = user.archivedTopics193 || [];
    if (reviewed.questions.some(row=>archived.includes(curriculum.canonical(row.topic))))
      return invalid(res,'Банкта архивдеги темалар бар.');
    const current = user.assessmentReview21 || {};
    if (current.published?.revision === draft.revision) return res.json(assessmentSummary(user));
    const published = { ...reviewed, revision:draft.revision, questions:reviewed.questions.map(question=>({...question,assessment:true,status:'approved'})) };
    const next = { ...user, assessmentReview21:{...current,published} };
    await put(actor,audit(next,profileId(actor),'assessment-bank.publish',published.version,{variants:published.forms.length}));
    res.json(assessmentSummary(next));
  });
  get('/question-review', async (req, res) => {
    const { state, bank } = review.load(req.account.user);
    if (!bank) return res.json({ state, items: [], offset: 0, total: 0 });
    const query = text(req.query.q, 100).toLowerCase();
    const { status, difficulty, section } = req.query;
    const language = req.query.language === 'ru' ? 'ru' : 'ky';
    const counts = { pending: 0, approved: 0, archived: 0 };
    const rows = bank.questions.map(row => review.current(bank, req.account.user.questionReviews17, row)).filter(row => {
      counts[row.status]++;
      const item = row.question;
      return (!status || status === row.status) && (!difficulty || difficulty === item.difficulty) && (!section || section === item.section) &&
        (!query || [item.id, item.topic, item.languages[language].prompt].some(value => value.toLowerCase().includes(query)));
    });
    const page = boundedPage(req, rows);
    res.json({ ...page, state, version: bank.version, counts, items: page.items.map(({ question, status, revision }) => ({
      id: question.id, section: question.section, topic: question.topic, difficulty: question.difficulty,
      status, revision, prompt: question.languages[language].prompt
    })) });
  });
  get('/question-review/:id', async (req, res) => {
    const { bank } = review.load(req.account.user);
    const source = bank?.questions.find(row => row.id === req.params.id);
    if (!source) return bad(res, 'Суроо табылган жок.', 404);
    res.json({ ...review.current(bank, req.account.user.questionReviews17, source), source, version: bank.version });
  });
  change('/question-review/:id', async (req, res, { users, actor, put }) => {
    const user = users[actor], entries = user.questionReviews17 || {};
    const { bank } = review.load(user);
    const source = bank?.questions.find(row => row.id === req.params.id);
    if (!source) return bad(res, 'Суроо табылган жок.', 404);
    const current = review.current(bank, entries, source);
    const { revision, version, status, fields } = req.body;
    if (revision !== current.revision || version !== bank.version) return bad(res, 'Суроо өзгөрдү. Баракты кайра ачыңыз.', 409);
    if (!review.statuses.includes(status) || (fields && status !== 'pending')) return invalid(res);
    const question = fields ? review.edit(bank, entries, source, fields) : current.question;
    if (!question) return invalid(res, 'Варианттарды, жоопту жана кайталанган шарттарды текшериңиз.');
    const record = { date: new Date().toISOString(), status, ...(fields && { question }) };
    if (!fields && status === current.status) return res.json({ status, revision });
    const history = [...current.history, record];
    const assessment = user.assessmentReview21;
    const live = assessment?.published;
    const withdrawn = status === 'archived' && live?.version === bank.version
      ? live.forms.filter(form=>!form.questionIds.includes(source.id)) : null;
    const publication = withdrawn ? { assessmentReview21:{...assessment,published:{...live,forms:withdrawn,revision:null}} } : {};
    await put(actor, audit({ ...user, ...publication, questionReviews17: { ...entries, [review.keyFor(bank, source.id)]: history } },
      profileId(actor), fields ? 'question.edit' : 'question.' + status, source.id, { revision: history.length }));
    res.json({ status, revision: history.length });
  });

  get('/topic-lessons', async (req,res) => {
    const errors = new Map();
    for (const user of Object.values(await readAll())) {
      for (const [id,row] of Object.entries(user.topicLearning193?.topics || {})) {
        errors.set(id,(errors.get(id) || 0) + row.total - row.correct);
      }
    }
    const bank = require('./bank-server');
    res.json({ topics:bank.topics.map(({id,sec,title})=>({id,section:sec,title,status:curriculum.status(id)})),
      lessons:Object.values(req.account.user.topicLessons193 || {}),
      archived:req.account.user.archivedTopics193 || [],
      errors:[...errors].filter(([,n])=>n>0).sort((a,b)=>b[1]-a[1]).slice(0,15) });
  });
  change('/topic-archive', async (req,res,{users,actor,put})=>{
    const { id, archived } = req.body;
    const user = users[actor];
    const bank = require('./bank-server');
    if (typeof archived!=='boolean' || typeof id!=='string' || curriculum.canonical(id)!==id ||
      (!Object.hasOwn(bank.byId,id) && !lessons.published(user.topicLessons193).some(row=>row.id===id))) return invalid(res);
    const ids = new Set(user.archivedTopics193 || []);
    if (archived) ids.add(id); else ids.delete(id);
    const saved = [...ids];
    await put(actor,audit({...user,archivedTopics193:saved},profileId(actor),archived?'topic.archive':'topic.restore',id));
    res.json({archived:saved});
  });
  change('/topic-lessons', async (req,res,{users,actor,put})=>{
    const { action,id,revision } = req.body;
    const user = users[actor];
    const state = user.topicLessons193 || {};
    const previous = Object.hasOwn(state,id) ? state[id] : null;
    if (!['edit','approve','publish'].includes(action)) return invalid(res);
    if ((previous?.revision || 0)!==revision) return bad(res,'Версия өзгөрдү. Сабакты кайра ачыңыз.',409);
    const draft = lessons.draftOf(action==='edit' ? req.body.lesson : previous?.draft || {});
    if (!draft || draft.id!==id || (action==='approve' && previous?.status!=='draft') ||
        (action==='publish' && previous?.status!=='approved')) return invalid(res);
    if (!previous && Object.keys(state).length>=300) return bad(res,'Сабактар чегине жетти.',413);
    const saved = { id,revision:revision+1,draft,status:{edit:'draft',approve:'approved',publish:'published'}[action],
      live:action==='publish' ? draft : previous?.live || null };
    await put(actor,audit({ ...user,topicLessons193:{...state,[id]:saved} },profileId(actor),'topic-lesson.'+action,id,{revision:saved.revision}));
    res.json(saved);
  });
  get('/question-topic-coverage', (req, res) => {
    const language = req.query.language==='ru' ? 'ru' : 'ky';
    const { coverage } = require('./topic-audit192-server');
    res.set('Cache-Control','no-store').json(coverage(managed.accountHistory(req.account.user),language));
  });
  change('/pdf-source', async (req,res,{users,actor,put})=>{
    const header=req.get('X-AGARTUU-PDF-Source') || '';
    let metadata;
    if (header.length>3500 || !/^[a-z0-9_-]+$/i.test(header)) return res.status(400).json({code:'PDF_SOURCE_INVALID'});
    try { metadata=JSON.parse(Buffer.from(header,'base64url').toString('utf8')); }
    catch { return res.status(400).json({code:'PDF_SOURCE_INVALID'}); }
    const source=pdfImport.sourceOf(metadata,req.body);
    if (!source) return res.status(400).json({code:'PDF_SOURCE_INVALID'});
    const user=users[actor], sources=user.pdfSources194 || {};
    const previous=sources[source.sha256];
    if (previous) return res.json({source:previous,duplicate:true});
    const saved={...source,createdAt:new Date().toISOString()};
    await put(actor,audit({...user,pdfSources194:{...sources,[source.sha256]:saved}},profileId(actor),'pdf-source.register',source.sha256));
    res.status(201).json({source:saved,duplicate:false});
  },require('express').raw({type:'application/pdf',limit:pdfImport.maxPdfBytes,inflate:false}));
  change('/pdf-imports', async (req,res,{users,actor,put})=>{
    const {sourceId,rows}=req.body;
    const user=users[actor], sources=user.pdfSources194 || {};
    if (typeof sourceId!=='string' || !Object.hasOwn(sources,sourceId)) return res.status(400).json({code:'PDF_SOURCE_INVALID'});
    const result=pdfImport.batch(user.mainQuestionHistory17,sources[sourceId],rows,lessons.published(user.topicLessons193));
    if (result.error) return res.status(result.error==='duplicate'?409:400).json({code:'PDF_BATCH_INVALID',reason:result.error,index:result.index});
    await put(actor,audit({...user,mainQuestionHistory17:result.entries},profileId(actor),'pdf-questions.create',sourceId,
      {count:result.items.length}));
    res.status(201).json({items:result.items});
  });
  get('/main-questions', (req, res) => {
    const language = req.query.language === 'ru' ? 'ru' : 'ky';
    const { status, level, issue, section } = req.query;
    const query = text(req.query.q, 100).toLowerCase();
    res.json({ ...boundedPage(req, managed.filtered(req.account.user.mainQuestionHistory17,
      { language, query, status, level, issue, section })), issues: questionAudit.issues });
  });
  get('/main-questions/:language/:id', (req, res) => {
    const { language, id } = req.params;
    if (!['ky','ru'].includes(language)) return invalid(res);
    const item = managed.view(req.account.user.mainQuestionHistory17, language, id);
    if (!item) return bad(res, 'Суроо табылган жок.', 404);
    res.json(item);
  });
  change('/main-questions/:language/:id', async (req, res, { users, actor, put }) => {
    const { language, id } = req.params;
    if (!['ky','ru'].includes(language)) return invalid(res);
    const user = users[actor], entries = user.mainQuestionHistory17 || {};
    const create = id === 'new';
    const current = create ? null : managed.view(entries,language,id);
    const { action, draft, revision } = req.body;
    if (!create && !current) return bad(res, 'Суроо табылган жок.', 404);
    if (current?.locked) return bad(res, 'Архивдеги түп нуска тарых үчүн корголгон.', 409);
    if (revision !== (current?.revision || 0)) return bad(res, 'Версия өзгөрдү. Суроону кайра ачыңыз.', 409);
    if (!['edit','approve','publish','archive','restore'].includes(action) || (create && action!=='edit') ||
        (action==='approve' && current.status!=='pending') || (action==='publish' && current.status!=='approved') || (action==='restore' && current.status!=='archived') ||
        (action==='archive' && current.status==='archived')) return invalid(res);
    const old = current?.question;
    const recheck = action==='approve' || action==='publish';
    const submitted = recheck ? { ...old, difficulty:managed.levelOf(old) } : draft;
    const question = action==='edit' || recheck
      ? managed.edit(entries,language,create ? null : id,submitted,old, lessons.published(user.topicLessons193)) : old;
    if (!question) return invalid(res,'Маалыматты, жоопту жана кайталанган суроолорду текшериңиз.');
    if (action==='publish' && assessmentPublication.matchesPrivate([
      user.assessmentReview21?.published, review.load(user).bank
    ],language,question))
      return invalid(res,'Бул суроо купуя сынак банкына тиешелүү.');
    const solutionRequired = create || current?.history.some(entry=>entry.workflow==='19.4.4');
    if (recheck && solutionRequired && !explanations.valid(question,question.solution))
      return invalid(res,'Ар бир бөлүмгө ылайык кадамдык түшүндүрмөнү толтуруңуз.');
    const status = ({ edit:'pending', approve:'approved', publish:'published', archive:'archived', restore:'pending' })[action];
    const hasPublished = status==='published' || (['edit','approve'].includes(action) &&
      (['active','published'].includes(current?.status) || current?.history.at(-1)?.hasPublished === true));
    const history = [...(current?.history || []), { date:new Date().toISOString(), status, question, hasPublished, workflow:solutionRequired?'19.4.4':'19.1' }];
    await put(actor, audit({ ...user, mainQuestionHistory17:{ ...entries, [managed.key(language,question.id)]:history } },
      profileId(actor),'main-question.'+(create?'create':action),managed.key(language,question.id),{ revision:history.length }));
    res.json({ id:question.id, status, revision:history.length });
  });
  app.get('/api/question-bank17/practice', route(async (req,res) => {
    const language = req.query.language === 'ru' ? 'ru' : 'ky';
    const history = await app.locals.ortManagedQuestionHistory();
    res.set('Cache-Control','no-store').json({ revision:require('./package.json').version, ...managed.changes(history,language) });
  }));


  change('/users/:id', async (req, res, { users, put, client, log }) => {
    const found = entryFor(users, req.params.id);
    if (!found) return bad(res, 'Аккаунт табылган жок.', 404);
    const [email, user] = found;
    if (email === ownerEmail() || user.adminGranted === true) return bad(res, 'Super Admin аккаунту корголгон.', 403);
    const { action } = req.body;
    const before = role(email, user);
    let next;
    if (action === 'grant' || action === 'revoke') {
      next = { ...user, role: action === 'grant' ? 'teacher' : 'student', requestedRole: undefined };
      const application = applicationOf(user);
      if (application?.status === 'pending' && action === 'grant')
        next.teacherApplication16 = { ...application, status: 'approved', decidedAt: new Date().toISOString() };
      if (user.studentApplication17?.status === 'pending' && action === 'revoke')
        next.studentApplication17 = { ...user.studentApplication17, status: 'approved', decidedAt: new Date().toISOString() };
    } else if (action === 'approve' || action === 'reject') {
      const application = applicationOf(user);
      if (before !== 'student' || application?.status !== 'pending') return bad(res, 'Кароодогу өтүнмө табылган жок.', 409);
      next = { ...user, role: action === 'approve' ? 'teacher' : 'student', requestedRole: undefined,
        teacherApplication16: { ...application, status: action === 'approve' ? 'approved' : 'rejected', decidedAt: new Date().toISOString() } };
    } else if (action === 'approve-student' || action === 'reject-student') {
      const application = user.studentApplication17;
      if (before !== 'teacher' || application?.status !== 'pending') return bad(res, 'Кароодогу өтүнмө табылган жок.', 409);
      const approved = action === 'approve-student';
      next = { ...user, role: approved ? 'student' : 'teacher',
        studentApplication17: { ...application, status: approved ? 'approved' : 'rejected', decidedAt: new Date().toISOString() } };
    } else if (action === 'block' || action === 'unblock') {
      const hours = req.body.hours;
      if (action === 'block' && (!Number.isInteger(hours) || hours < 1 || hours > 720)) return invalid(res, 'Мөөнөт 1–720 саат болушу керек.');
      next = { ...user, blockedUntil16: action === 'block' ? new Date(Date.now() + hours * 3600000).toISOString() : null };
      if (action === 'block') await sessions().revokeAccount(email, client);
    } else return invalid(res);
    if (before==='student' && role(email,next)==='teacher' && !user.welcome22?.teacher)
      next.welcome22 = {...user.welcome22,teacher:'available'};
    if (!isDeepStrictEqual(user, next)) {
      await put(email, next);
      await log('account.' + action, req.params.id, { before, after: role(email, next), blockedUntil: next.blockedUntil16 || null });
    }
    res.json({ user: safeAccount([email, next]) });
  });

  change('/groups', async (req, res, { users, put, log }) => {
    const { action, owner, group, member } = req.body;
    const found = entryFor(users, owner);
    const original = found?.[1].groups13?.find(g => g.id === group);
    if (!original) return bad(res, 'Группа табылган жок.', 404);
    const [email, user] = found;
    let next;
    if (action === 'rename') {
      const name = text(req.body.name, 80);
      if (!name) return invalid(res, 'Группа атын жазыңыз.');
      next = { ...original, name };
    } else if (action === 'remove-member') {
      if (!original.members?.some(m => profileId(m.email) === member)) return bad(res, 'Мүчө табылган жок.', 404);
      next = { ...original, members: original.members.filter(m => profileId(m.email) !== member) };
    } else return invalid(res);
    await put(email, { ...user, groups13: user.groups13.map(g => g.id === group ? next : g) });
    await log('group.' + action, group, { owner, member: action === 'remove-member' ? member : undefined });
    res.json({ ok: true });
  });

  get('/feedback', async (req, res) => {
    const entries = Object.entries(await readAll());
    const reviewed = new Set(req.account.user.adminReviewed16 || []);
    const reports = entries.flatMap(([email, user]) => (user.feedback16 || []).map(item => ({
      id: item.id, reporter: profileId(email), kind:item.kind, source: item.source, message: item.message, date: item.date, reviewed: reviewed.has(item.id)
    })));
    res.json(boundedPage(req, reports.sort((a, b) => Number(a.reviewed) - Number(b.reviewed) || dateMs(b.date) - dateMs(a.date))));
  });
  change('/feedback/:id', async (req, res, { users, put, actor, log }) => {
    if (!Object.values(users).some(u => u.feedback16?.some(row => row.id === req.params.id))) return bad(res, 'Билдирүү табылган жок.', 404);
    const user = users[actor];
    if (!user.adminReviewed16?.includes(req.params.id)) {
      await put(actor, { ...user, adminReviewed16: [...(user.adminReviewed16 || []), req.params.id] });
      await log('feedback.review', req.params.id);
    }
    res.json({ ok: true });
  });

  get('/content', (req, res) => res.json({ items: req.account.user.adminContent16 || [] }));
  change('/content', async (req, res, { users, put, actor, log }) => {
    const user = users[actor], rows = user.adminContent16 || [];
    const id = req.body.id;
    const current = rows.find(row => row.id === id);
    if (id && !current) return bad(res, 'Материал табылган жок.', 404);
    if (current && req.body.revision !== current.revision) return bad(res, 'Материал өзгөргөн. Кайра ачыңыз.', 409);
    if (!current && rows.length >= 5000) return bad(res, 'Материалдардын чеги толду.', 409);
    const saved = contentItem(req.body, rows, current);
    if (!saved) return invalid(res, 'Материалдын түрүн, темасын жана маалыматтарын текшериңиз.');
    await put(actor, { ...user, adminContent16: current ? rows.map(row => row.id === current.id ? saved : row) : [...rows, saved] });
    await log(current ? 'content.edit' : 'content.create', saved.id, { kind: saved.kind, published: saved.published });
    res.json({ item: saved });
  });
  app.locals.ortPublishedVideos=async()=>{
    const items=ownerEmail()?(await read(ownerEmail()))?.adminContent16 || []:[];
    return publicContent(items).filter(item=>item.kind==='video');
  };
  app.get('/api/content16', route(async (_req, res) => {
    res.set('Cache-Control', 'no-store');
    res.json({items:await app.locals.ortPublishedVideos()});
  }));
}

module.exports = { install, ownerEmail, eligible, role, blocked, dateMs, pendingApplication, audit };
