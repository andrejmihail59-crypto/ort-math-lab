'use strict';

const crypto = require('node:crypto');
const bank = require('./bank-server');
const { sections, reportGroups } = require('./smart-study-core');
const { audit } = require('./question-audit-server');

const lanes = Object.keys(sections);
const levels = ['Жеңил', 'Орто', 'Кыйын'];
const excluded = new Set(audit().findings.map(row => row.source + ':' + row.id));
const questionPools = Object.fromEntries(Object.entries({ ky: bank.all, ru: bank.russian }).map(([lang, items]) =>
  [lang, Object.fromEntries(lanes.map(code => [code, levels.map((level, i) =>
    items.filter(q => !excluded.has(lang + ':' + q.id) && q.sec === code && (q.level === level || i === 2 && q.level === 'Өтө кыйын')))]))]
));
const validCounts = [15, 30, 50];

function pickQuestion(attempt) {
  const section = lanes[attempt.responses.length % lanes.length];
  const pool = questionPools[attempt.language][section];
  const target = attempt.difficulty[section] ?? 1;
  const used = new Set(attempt.responses.map(row => row.questionId));
  for (const level of [target, ...levels.map((_value, index) => index).filter(index => index !== target)
    .sort((a, b) => Math.abs(a - target) - Math.abs(b - target))]) {
    const available = pool[level].filter(question => !used.has(String(question.id)));
    if (!available.length) continue;
    const row = available[crypto.randomInt(available.length)];
    return {
      key: crypto.randomUUID(), bankId: String(row.id), section: row.sec, difficulty: level,
      question: row.question, options: Array.from(row.options), right: row.answer,
      explanation: row.explanation || '', diagram: row.diagram || '',
      passage: row.passage || '', passageTitle: row.passageTitle || '',
      topic: row.topicId || null, shownAt: Date.now()
    };
  }
  throw Error('Diagnostic question pool is depleted');
}

function view(attempt) {
  if (!attempt) return null;
  const { question, total, id, responses, language } = attempt;
  const { right: _right, explanation: _explanation, ...visible } = question;
  return { id, language, total, number: responses.length + 1, question: visible };
}

function complete(attempt) {
  const { responses } = attempt;
  return {
    id: attempt.id, language: attempt.language, date: new Date().toISOString(), total: responses.length,
    correct: responses.filter(row => row.correct).length,
    skipped: responses.filter(row => row.chosen === null).length,
    seconds: responses.reduce((sum, row) => sum + row.seconds, 0),
    sections: reportGroups(responses, row => row.section),
    topics: reportGroups(responses, row => row.topic).map(row => ({ ...row, title: bank.byId[row.key]?.title || row.key }))
  };
}

function installSmartStudy(app, { auth, route, write, bad }) {
  app.get('/api/smart-study', route(async (_req, res) => {
    res.set('Cache-Control', 'no-store').json(await app.locals.ortSmartFlags());
  }));

  app.get('/api/account/diagnostic', auth, (req, res) => {
    const state = req.account.user.diagnostic16 || {};
    res.json({ attempt: view(state.active), history: (state.history || []).slice(-25).reverse(),
      last: state.last || null });
  });
  app.post('/api/account/diagnostic', auth, route(async (req, res) => {
    if (!(await app.locals.ortSmartFlags()).diagnostic) return bad(res, 'Диагностика убактылуу жеткиликсиз.', 503);
    const { email } = req.account;
    const { action, total, language, attemptId, questionKey, choice } = req.body || {};
    if (!['start', 'answer'].includes(action)) return bad(res, 'Аракет жараксыз.');
    await write(res, email, async ({ users, put }, res) => {
      const user = users[email];
      const previous = user.diagnostic16 || {};
      let attempt = previous.active;
      if (action === 'start') {
        if (!validCounts.includes(total) || !['ky', 'ru'].includes(language)) return bad(res, 'Режим жараксыз.');
        if (attempt) return res.json({ attempt: view(attempt) });
        attempt = { id: crypto.randomUUID(), total, language, difficulty: {}, responses: [] };
        attempt.question = pickQuestion(attempt);
        await put(email, { ...user, diagnostic16: { ...previous, active: attempt } });
        return res.json({ attempt: view(attempt) });
      }
      if (!attempt || attempt.id !== attemptId) {
        return previous.last?.report.id === attemptId
          ? res.json({ report: previous.last.report, review: previous.last.review })
          : bad(res, 'Активдүү тест табылган жок.', 409);
      }
      const current = attempt.question;
      if (current.key !== questionKey) return res.json({ attempt: view(attempt) });
      if (choice !== null && (!Number.isInteger(choice) || choice < 0 || choice >= current.options.length))
        return bad(res, 'Жооп жараксыз.');
      const correct = choice === current.right;
      const response = {
        questionId: current.bankId, section: current.section, topic: current.topic, difficulty: current.difficulty,
        question: current.question, options: current.options, explanation: current.explanation,
        passage: current.passage, passageTitle: current.passageTitle,
        chosen: choice, right: current.right, correct,
        seconds: Math.round(Math.max(0, Date.now() - current.shownAt) / 1000)
      };
      attempt.responses.push(response);
      attempt.difficulty[current.section] = Math.max(0, Math.min(2, current.difficulty + (correct ? 1 : -1)));
      if (attempt.responses.length < attempt.total) {
        attempt.question = pickQuestion(attempt);
        await put(email, { ...user, diagnostic16: { ...previous, active: attempt } });
        return res.json({ attempt: view(attempt) });
      }
      const report = complete(attempt);
      const review = attempt.responses;
      const history = [...(previous.history || []), report];
      await put(email, { ...user, diagnostic16: { active: null, last: { report, review }, history } });
      res.json({ report, review });
    });
  }));
}

module.exports = { installSmartStudy, pickQuestion, view, complete };
