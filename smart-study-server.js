'use strict';

const crypto = require('node:crypto');
const bank = require('./bank-server');
const { sections, reportGroups } = require('./smart-study-core');
const quality = require('./question-selection19');
const { byLanguage } = require('./ceatm192');
const { teacherRows } = require('./managed-question-bank17-server');

const lanes = Object.keys(sections);
const levels = ['Жеңил', 'Орто', 'Кыйын'];
function poolsFor(history) {
  return Object.fromEntries(['ky', 'ru'].map(language => {
    const items = teacherRows(history, language);
    return [language, Object.fromEntries(lanes.map(code => [code, levels.map((level, index) =>
      items.filter(row => row.sec === code && (row.level === level ||
        index === 1 && row.level === 'Орточо' || index === 2 && ['Өтө кыйын', 'Татаал'].includes(row.level))))]))];
  }));
}
const questionPools = poolsFor(null);
const validCounts = [15, 30, 50];

function pickQuestion(attempt, pools = questionPools) {
  const section = lanes[attempt.responses.length % lanes.length];
  const pool = pools[attempt.language][section];
  const target = attempt.difficulty[section] ?? 1;
  const used = new Set(attempt.responses.flatMap(row => [row.canonicalId,row.questionId]).filter(Boolean));
  const families = new Set(attempt.responses.map(row => row.templateFamilyId).filter(Boolean));
  const geometry = attempt.responses.filter(row => row.geometry).length;
  const weights = Object.values(byLanguage[attempt.language]);
  const geometryShare = weights.reduce((sum,row)=>sum+(row.geometry || 0),0) /
    weights.reduce((sum,row)=>sum+Object.values(row).reduce((total,n)=>total+n,0),0);
  const limit = Math.round(attempt.total * 2 / lanes.length * geometryShare);
  const recent = new Set(attempt.recent || []);
  const order = levels.map((_value, index) => index).sort((a, b) => Math.abs(a - target) - Math.abs(b - target));
  const availableByLevel = order.map(level => pool[level].filter(question => !used.has(String(question.id)) && !used.has(quality.canonical(question)) && !families.has(quality.family(question)) &&
    (!quality.isGeometry(question) || geometry < limit)));
  const newByLevel = availableByLevel.map(rows => rows.filter(question => !recent.has(quality.canonical(question))));
  const selected = newByLevel.findIndex(rows => rows.length);
  const index = selected >= 0 ? selected : availableByLevel.findIndex(rows => rows.length);
  if (index >= 0) {
    const level = order[index];
    const available = selected >= 0 ? newByLevel[index] : availableByLevel[index];
    const row = available[crypto.randomInt(available.length)];
    return {
      key: crypto.randomUUID(), bankId: String(row.id), canonicalId:quality.canonical(row),
      templateFamilyId:quality.family(row), geometry:quality.isGeometry(row), section: row.sec, difficulty: level,
      question: row.question, options: Array.from(row.options), right: row.answer,
      explanation: row.explanation || '', diagram: row.diagram || '',
      passage: row.passage || '', passageTitle: row.passageTitle || '',
      topic: row.topicId || null, shownAt: Date.now()
    };
  }
  return null;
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
    ...(attempt.total > responses.length && { incomplete: true, planned: attempt.total }),
    questionIds: responses.map(row => row.canonicalId || row.questionId),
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
    const history = await app.locals.ortManagedQuestionHistory();
    const pools = history ? poolsFor(history) : questionPools;
    await write(res, email, async ({ users, put }, res) => {
      const user = users[email];
      const previous = user.diagnostic16 || {};
      let attempt = previous.active;
      if (action === 'start') {
        if (!validCounts.includes(total) || !['ky', 'ru'].includes(language)) return bad(res, 'Режим жараксыз.');
        if (attempt) return res.json({ attempt: view(attempt) });
        const perSection = Math.ceil(total / lanes.length);
        if (lanes.some(section => pools[language][section].flat().length < perSection)) {
          return bad(res, language === 'ru' ? 'Недостаточно проверенных вопросов для этой диагностики.' : 'Бул диагностикага текшерилген суроолор жетишсиз.', 409);
        }
        const recent = (previous.history || []).slice(-10).flatMap(row => row.questionIds || []);
        attempt = { id: crypto.randomUUID(), total, language, difficulty: {}, responses: [], recent };
        attempt.question = pickQuestion(attempt, pools);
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
        questionId: current.bankId, canonicalId:current.canonicalId, templateFamilyId:current.templateFamilyId, geometry:current.geometry, section: current.section, topic: current.topic, difficulty: current.difficulty,
        question: current.question, options: current.options, explanation: current.explanation,
        passage: current.passage, passageTitle: current.passageTitle,
        chosen: choice, right: current.right, correct,
        seconds: Math.round(Math.max(0, Date.now() - current.shownAt) / 1000)
      };
      attempt.responses.push(response);
      attempt.difficulty[current.section] = Math.max(0, Math.min(2, current.difficulty + (correct ? 1 : -1)));
      if (attempt.responses.length < attempt.total) {
        attempt.question = pickQuestion(attempt, pools);
        if (attempt.question) {
          await put(email, { ...user, diagnostic16: { ...previous, active: attempt } });
          return res.json({ attempt: view(attempt) });
        }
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
