'use strict';

const tariff = require('./subscription-runtime-server');
const crypto = require('node:crypto');
const subjects = require('./subjects-server');
const quality = require('./question-selection19');
const { isArchivedPrompt } = require('./managed-question-bank17-server');
const own = (object, key) => Object.hasOwn(object, key);
const tidy = (value, length) => typeof value === 'string' ? value.trim().slice(0, length) : '';
const idPattern = /^[a-f0-9-]{36}$/;
const safeImage = (value, limit) => typeof value === 'string' && value.length <= limit &&
  (!value || /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(value));
const score = (correct, total, maximum) => Math.round(correct * maximum / total);

function gradeSubject({ id, subject, responses, elapsed, mode = 'practice' } = {}) {
  if (typeof id !== 'string' || !idPattern.test(id) || typeof subject !== 'string' || !own(subjects, subject)
    || !['practice', 'mock'].includes(mode)
    || !Array.isArray(responses) || !responses.length || responses.length > 100
    || !Number.isInteger(elapsed) || elapsed < 0 || elapsed > 172800) return null;
  const bank = subjects[subject].rows;
  const seen = new Set();
  const topics = {};
  const mistakes = [];
  let correct = 0, unanswered = 0;
  for (const response of responses) {
    if (!Array.isArray(response) || response.length !== 2) return null;
    const [index, answer] = response;
    const question = Number.isInteger(index) && bank[index];
    if (!question || seen.has(index) || (answer !== null && (!Number.isInteger(answer) || answer < 0 || answer >= question[2].length))) return null;
    seen.add(index);
    const topic = question[0];
    if (!own(topics, topic)) topics[topic] = { total: 0, correct: 0 };
    topics[topic].total++;
    if (answer === question[3]) { correct++; topics[topic].correct++; }
    else { mistakes.push(index); if (answer === null) unanswered++; }
  }
  const total = responses.length;
  return { id, subject, mode, subjectName: subjects[subject].name, total, correct, unanswered, elapsed, score: score(correct, total, 150), percent: score(correct, total, 100), maxScore: 150, topics, mistakes, date: new Date().toISOString() };
}

function cleanTest(body) {
  const name = tidy(body?.name, 100);
  const questions = body?.questions;
  const seconds = body?.seconds;
  if (!name || !Number.isInteger(seconds) || seconds < 5 || seconds > 180 || !Array.isArray(questions) || !questions.length || questions.length > 150) return null;
  const rows = [];
  for (const row of questions) {
    if (!row || !Array.isArray(row.options)) return null;
    const binary = row.kind==='boolean';
    if (row.options.length!==(binary?2:4)) return null;
    const question = tidy(row.question, 500);
    const options = row.options.map(value => tidy(value, 200));
    if (!question || options.some(option => !option) || new Set(options).size !== options.length
      || !Number.isInteger(row.answer) || row.answer < 0 || row.answer >= options.length) return null;
    const image = row.image || '';
    if (!safeImage(image, 220000)) return null;
    rows.push({ question, options, answer: row.answer, explanation: tidy(row.explanation, 500), image, ...(binary && {kind:'boolean'}) });
  }
  return { name, seconds, questions: rows };
}

function install(app, { auth, route, write, store, read, readAll, role, bad }) {
  app.post('/api/account/profile', auth, route(async (req, res) => {
    const { email } = req.account;
    if(req.body?.profileId!==undefined && req.body.profileId!==req.account.profileId)return bad(res,'Аккаунт өзгөргөн.',409);
    const name = tidy(req.body?.name, 80);
    const target = req.body?.target;
    if (target !== null && (!Number.isInteger(target) || target < 1 || target > 245)) return bad(res, 'Максаттуу балл 1–245 болушу керек.');
    const teaching = tidy(req.body?.teaching, 120);
    let requestedPhoto = req.body?.photo;
    const language = req.body?.language;
    if (language !== undefined && !['ky', 'ru'].includes(language)) return bad(res, 'Тил жараксыз.');

    if (requestedPhoto !== undefined && !safeImage(requestedPhoto, 150000)) return bad(res, 'Профиль сүрөтү жараксыз.');
    if (requestedPhoto) {
      const [,type,encoded] = /^data:(image\/(?:png|jpeg|webp));base64,(.+)$/u.exec(requestedPhoto) || [];
      try { requestedPhoto = await require('./avatar21-server').optimize(Buffer.from(encoded,'base64'),type); }
      catch { return bad(res,'Профиль сүрөтү жараксыз.'); }
    }
    await write(res, email, async ({ users, put }, res) => {
      const user = users[email];
      const photo = requestedPhoto ?? user.profile16?.photo ?? '';
      const profile = { ...user.profile16, name, target, teaching, photo, language: language ?? user.profile16?.language ?? 'ky' };
      await put(email, { ...user, profile16: profile });
      res.json({ ok: true, profile });
    });
  }));

  app.get('/api/account/saved-topics', auth, (req, res) => {
    const bank = require('./bank-server');
    const ids = req.account.user.savedTopics16 || [];
    res.json({ topics: ids.flatMap(id => Object.hasOwn(bank.byId, id) ? [{ id, title: bank.byId[id].title }] : []) });
  });
  app.post('/api/account/saved-topics', auth, route(async (req, res) => {
    const { email } = req.account;
    const { id, saved } = req.body || {};
    const bank = require('./bank-server');
    if (typeof id !== 'string' || !Object.hasOwn(bank.byId, id) || typeof saved !== 'boolean') return bad(res, 'Тема табылган жок.');
    await write(res, email, async ({ users, put }, res) => {
      const user = users[email], ids = new Set(user.savedTopics16 || []);
      if (saved) ids.add(id); else ids.delete(id);
      await put(email, { ...user, savedTopics16: [...ids] });
      res.json({ saved });
    });
  }));

  const supportKinds = new Set(['issue','question','suggestion','support']);
  app.get('/api/account/feedback/mine', auth, route(async (req, res) => {
    const { user } = req.account;
    const admin = (process.env.ORT_ADMIN_EMAIL || '').trim().toLowerCase();
    const reviewer = admin && await read(admin);
    const reviewed = new Set(reviewer && role(admin, reviewer) === 'admin' ? reviewer.adminReviewed16 || [] : []);
    const items = (user.feedback16 || []).slice(-100).reverse().map(({id, kind, source, message, date}) => ({
      id, kind, source, message, date, reviewed:reviewed.has(id)
    }));
    res.json({ items });
  }));

  app.post('/api/account/feedback', auth, route(async (req, res) => {
    const { email } = req.account;
    const { kind, profileId } = req.body || {};
    if (kind !== undefined && (!supportKinds.has(kind) || profileId !== req.account.profileId))
      return bad(res, profileId !== req.account.profileId ? 'Аккаунт өзгөргөн.' : 'Кайрылуунун түрү жараксыз.', profileId !== req.account.profileId ? 409 : 400);
    const message = tidy(req.body?.message, 1500);
    const source = tidy(req.body?.source, 80);
    if (message.length < 5) return bad(res, 'Сунушту же катаны түшүндүрүп жаз.');
    await write(res, email, async ({ users, put }, res) => {
      const user = users[email];
      const all = user.feedback16 || [];
      if (all.length >= 100) return bad(res, 'Кайрылуулардын чегине жетти.', 413);
      const item = { id: crypto.randomUUID(), source, message, date: new Date().toISOString(), ...(kind && { kind }) };
      await put(email, { ...user, feedback16: [...all, item] });
      res.json({ ok: true, ...(kind && { item }) });
    });
  }));
  app.get('/api/account/feedback', auth, route(async (req, res) => {
    if (role(req.account.email, req.account.user) !== 'admin') return bad(res, 'Администратор укугу керек.', 403);
    const items = Object.values(await readAll()).flatMap(user => user.feedback16 || [])
      .sort((a, b) => b.date.localeCompare(a.date)).slice(0, 100);
    res.json({ items });
  }));

  app.get('/api/account/subject-results', auth, (req, res) => {
    res.json({ results: req.account.user.subjectResults16 || [] });
  });
  app.post('/api/account/subject-results', auth, route(async (req, res) => {
    const { email } = req.account;
    if (req.body?.profileId !== req.account.profileId) return bad(res, 'Аккаунт өзгөргөн.', 409);
    const result = gradeSubject(req.body);
    if (!result) return bad(res, 'Предметтик жооптор жараксыз.');
    await write(res, email, async ({ users, put }, res) => {
      const latest = users[email];
      const rows = latest.subjectResults16 || [];
      const existing = rows.find(row => row.id === result.id);
      if (existing) return res.json({ result: existing });
      if (rows.length >= 10000) return bad(res, 'Жыйынтыктар чегине жетти.', 413);
      await put(email, { ...latest, subjectResults16: [...rows, result] });
      res.json({ result });
    });
  }));

  const canTeach = (email, user) => ['teacher', 'admin'].includes(role(email, user));
  app.locals.ortSavedTest = async (email, id) => {
    const user = await read(email);
    if (!user || !canTeach(email, user)) return null;
    return (user.tests16 || []).find(test => test.id === id) || null;
  };
  app.get('/api/account/tests', auth, (req, res) => {
    const { email, user } = req.account;
    if (!canTeach(email, user)) return bad(res, 'Мугалим укугу керек.', 403);
    res.json({ tests: user.tests16 || [] });
  });
  app.get('/api/account/test-pool', auth, (req, res) => {
    if (!canTeach(req.account.email, req.account.user)) return bad(res, 'Мугалим укугу керек.', 403);
    const bank = require('./bank-server');
    const activeTopics = new Set(require('./managed-question-bank17-server').teacherRows(null, 'ky').map(row => row.topicId));
    res.json({ subjects: [
      { id: 'main', name: 'Негизги ОРТ', topics: bank.topics.filter(topic => activeTopics.has(topic.id)).map(topic => ({ id: topic.id, name: topic.title })) },
      ...Object.entries(subjects).map(([id, subject]) => ({
        id, name: subject.name, topics: [...new Set(subject.rows.map(row => row[0]))].map(name => ({ id: name, name }))
      }))
    ] });
  });
  async function sampleQuestions(filters, res, availabilityOnly = false) {
    const { subject, topics, level, count } = filters || {};
    if (!Array.isArray(topics) || topics.length > 200 || topics.some(topic => typeof topic !== 'string')
      || !['all', 'easy', 'medium', 'hard'].includes(level) || !Number.isInteger(count) || count < 1 || count > 150) return void bad(res, 'Тандоону текшер.');
    const wanted = new Set(topics);
    let pool;
    if (subject === 'main') {
      const managed = require('./managed-question-bank17-server');
      const owner = String(process.env.ORT_ADMIN_EMAIL || '').trim().toLowerCase();
      const state = owner ? await read(owner) : null;
      pool = managed.teacherRows(state && require('./managed-question-bank17-server').accountHistory(state), 'ky')
        .filter(row => row.options.length >= 4 && (!wanted.size || wanted.has(row.topicId))
        && (level === 'all' || level === managed.levelOf(row)) && (row.passage?.length || 0) + row.question.length < 445)
        .map(row => {
          const options = row.options.slice(0, 4);
          if (row.answer > 3) options[3] = row.options[row.answer];
          return { ...row, question: [row.passage, row.question, row.columns && 'А: ' + row.columns[0] + ' · Б: ' + row.columns[1]].filter(Boolean).join('\n'),
            options, answer: Math.min(row.answer, 3), explanation: row.explanation || '' };
        });
    } else if (typeof subject === 'string' && own(subjects, subject)) {
      pool = subjects[subject].activeRows.filter(row => (!wanted.size || wanted.has(row[0])) && (level === 'all' || (row[5] || 'medium') === level))
        .map(([, question, options, answer, explanation]) => ({ question, options, answer, explanation }));
    } else return void bad(res, 'Предмет табылган жок.');
    const picks = quality.select(pool, availabilityOnly ? Math.min(150,pool.length) : count, {topicMode:topics.length > 0});
    if (availabilityOnly) return { available:picks.length };
    if (picks.length < count) return void bad(res, 'Бул тандоого ' + picks.length + ' суроо туура келет. Санды азайт.');
    return picks.map(({question,options,answer,explanation}) => ({question,options,answer,explanation}));
  }
  function authorizeTest(plan,user,questions,prior) {
    if (!tariff.within(plan,'questionsPerTest',questions) && questions>(prior?.questions.length || 0))
      return {limit:'questionsPerTest'};
    const key = 'authorTestsPerMonth';
    const account = plan?.role==='teacher' && !prior ? tariff.spend(user,key,plan.limits[key]) : user;
    return account ? {account} : {limit:key};
  }

  app.post('/api/account/test-pool', auth, route(async (req, res) => {
    if (!canTeach(req.account.email, req.account.user)) return bad(res, 'Мугалим укугу керек.', 403);
    if (req.body?.availability === true) {
      const result = await sampleQuestions(req.body,res,true);
      if (result) res.json(result);
      return;
    }
    const config = await app.locals.ortTariffs?.snapshot();
    const plan = app.locals.ortTariffs?.plan(config,req.account.email,req.account.user);
    if (!tariff.within(plan,'questionsPerTest',req.body?.count)) return tariff.denied(res,'questionsPerTest');
    const questions = await sampleQuestions(req.body, res);
    if (questions) res.json({ questions });
  }));
  app.post('/api/account/test-pool/save', auth, route(async (req, res) => {
    const { email } = req.account;
    if (!canTeach(email, req.account.user)) return bad(res, 'Мугалим укугу керек.', 403);
    const questions = await sampleQuestions(req.body, res);
    if (!questions) return;
    const test = cleanTest({ name: req.body.name, seconds: req.body.seconds, questions });
    if (!test) return bad(res, 'Аталышты же убакытты текшер.');
    const config = await app.locals.ortTariffs?.snapshot();
    await write(res, email, async ({ users, put }, response) => {
      const user = users[email];
      if (!canTeach(email, user)) return bad(response, 'Мугалим укугу керек.', 403);
      const tests = user.tests16 || [];
      if (tests.length >= 100) return bad(response, 'Сакталган тесттердин чегине жетти.', 413);
      const gate = authorizeTest(app.locals.ortTariffs?.plan(config,email,user),user,test.questions.length);
      if (!gate.account) return tariff.denied(response,gate.limit);
      const saved = { ...test, id: crypto.randomUUID(), updated: new Date().toISOString() };
      await put(email, { ...gate.account, tests16: [...tests, saved] });
      response.json({ test: saved });
    });
  }));
  app.post('/api/account/tests', auth, route(async (req, res) => {
    const { email } = req.account;
    const payload = cleanTest(req.body);
    if (!payload || Buffer.byteLength(JSON.stringify(payload)) > 500000) return bad(res, 'Аталышты, суроолорду жана жоопторду текшер.');
    const config = await app.locals.ortTariffs?.snapshot();
    await write(res, email, async ({ users, put }, res) => {
      const user = users[email];
      if (!canTeach(email, user)) return bad(res, 'Мугалим укугу керек.', 403);
      const tests = user.tests16 || [];
      const prior = req.body.id;
      const previous = tests.find(test=>test.id===prior);
      if (prior && !previous) return bad(res, 'Тест табылган жок.', 404);
      if (!prior && tests.length >= 100) return bad(res, 'Сакталган тесттердин чегине жетти.', 413);
      const test = { id: prior || crypto.randomUUID(), ...payload, updated: new Date().toISOString() };
      const gate = authorizeTest(app.locals.ortTariffs?.plan(config,email,user),user,test.questions.length,previous);
      if (!gate.account) return tariff.denied(res,gate.limit);
      await put(email, { ...gate.account, tests16: [...tests.filter(row => row.id !== test.id), test] });
      res.json({ test });
    });
  }));

  async function lookup(testId) {
    for (const [email, user] of Object.entries(await readAll())) {
      if (!canTeach(email, user)) continue;
      const test = (user.publishedTests16 || []).find(row => row.shareId === testId);
      if (test) return test;
    }
    return null;
  }
  app.post('/api/account/tests/publish', auth, route(async (req, res) => {
    const { email } = req.account;
    await write(res, email, async ({ users, put }, res) => {
      const user = users[email];
      if (!canTeach(email, user)) return bad(res, 'Мугалим укугу керек.', 403);
      const test = (user.tests16 || []).find(row => row.id === req.body?.id);
      if (!test) return bad(res, 'Сакталган тест табылган жок.', 404);
      if (test.questions.some(row => isArchivedPrompt(row.question)))
        return bad(res, 'Тестте архивделген суроо бар. Аны алмаштырыңыз.', 409);
      const published = user.publishedTests16 || [];
      const same = published.find(row => row.id === test.id && row.updated === test.updated);
      if (same) return res.json({ shareId: same.shareId });
      if (published.length >= 100) return bad(res, 'Жарыяланган тесттердин чегине жетти.', 413);
      const shareId = crypto.randomUUID();
      await put(email, { ...user, publishedTests16: [...published, { ...test, shareId }] });
      res.json({ shareId });
    });
  }));

  app.post('/api/account/online-test/start', auth, route(async (req, res) => {
    const { email } = req.account;
    const test = await lookup(req.body?.shareId);
    if (!test) return bad(res, 'Тест табылган жок.', 404);
    await write(res, email, async ({ users, put }, res) => {
      const user = users[email];
      const attempts = user.onlineAttempts16 || {};
      let attempt = attempts[test.shareId];
      if (!attempt) {
        if (test.questions.some(row => isArchivedPrompt(row.question)))
          return bad(res, 'Бул тестте архивделген суроо бар. Мугалимден жаңы шилтеме сураңыз.', 409);
        if (Object.keys(attempts).length >= 1000) return bad(res, 'Сакталган тесттердин чегине жетти.', 413);
        attempt = { endsAt: Date.now() + test.seconds * test.questions.length * 1000 };
        await put(email, { ...user, onlineAttempts16: { ...attempts, [test.shareId]: attempt } });
      }
      res.json({ name: test.name, endsAt: attempt.endsAt, serverNow: Date.now(), result: attempt.result,
        questions: attempt.result ? [] : test.questions.map(({ question, options, image }) => ({ question, options, image })) });
    });
  }));

  app.post('/api/account/online-test/submit', auth, route(async (req, res) => {
    const { email } = req.account;
    const test = await lookup(req.body?.shareId);
    const choices = req.body?.answers;
    if (!test) return bad(res, 'Тест табылган жок.', 404);
    if (!Array.isArray(choices) || choices.length !== test.questions.length ||
      choices.some((answer,index) => answer !== null && (!Number.isInteger(answer) || answer < 0 || answer >= test.questions[index].options.length))) return bad(res, 'Жооптор жараксыз.');
    await write(res, email, async ({ users, put }, res) => {
      const user = users[email];
      const attempts = user.onlineAttempts16 || {};
      const attempt = attempts[test.shareId];
      if (!attempt) return bad(res, 'Адегенде тестти башта.', 409);
      if (attempt.result) return res.json({ result: attempt.result });
      const expired = Date.now() > attempt.endsAt + 3000;
      const review = test.questions.map((question, i) => ({
        question: question.question, selected: expired ? null : choices[i],
        correct: question.answer, options: question.options, explanation: question.explanation
      }));
      const total = review.length;
      const correct = review.filter(row => row.selected === row.correct).length;
      const result = { total, correct, percent: score(correct, total, 100), review, expired };
      await put(email, { ...user, onlineAttempts16: { ...attempts, [test.shareId]: { ...attempt, result } } });
      res.json({ result });
    });
  }));

  app.locals.ortRecordGame = (email, record, rewardMembers) => store(email, async ({ users, put }) => {
    const user = users[email];
    if (!user) return;
    const games = user.liveHistory16 || [];
    if (games.some(game => game.id === record.id)) return;
    const evidence = user.liveRewardEvidence22 || [];
    await put(email, {...user,liveHistory16:[...games,record],...(rewardMembers?.length>=2 && {
      liveRewardEvidence22:[...evidence,{id:record.id,date:record.date,members:rewardMembers}].slice(-180)
    })});
  });
  app.get('/api/account/live-history', auth, (req, res) => {
    const { email, user } = req.account;
    if (!canTeach(email, user)) return bad(res, 'Мугалим укугу керек.', 403);
    res.json({ games: user.liveHistory16 || [] });
  });
}

module.exports = { install, gradeSubject, cleanTest };
