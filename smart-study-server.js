'use strict';

const crypto = require('node:crypto');
const bank = require('./bank-server');
const { sections, reportGroups } = require('./smart-study-core');
const quality = require('./question-selection19');
const { byLanguage } = require('./ceatm192');
const { teacherRows } = require('./managed-question-bank17-server');
const curriculum = require('./curriculum193');
const explanation = require('./answer-explanation1944');
const catalog = require('./explanation-catalog-server');
const { stateOf: exposureOf, tally: tallyExposure } = require('./practice-exposure194-server');

const lanes = Object.keys(sections);
const levels = ['Жеңил', 'Орто', 'Кыйын'];
function poolsFor(history) {
  return Object.fromEntries(['ky', 'ru'].map(language => {
    const items = teacherRows(history, language).filter(row => {
      const entry = catalog[row.id];
      return !(entry?.reviewNote && entry.fingerprint === explanation.fingerprint(row)) &&
        !history?._archivedTopics?.includes(curriculum.canonical(row.topicId));
    });
    return [language, Object.fromEntries(lanes.map(code => [code, levels.map((level, index) =>
      items.filter(row => row.sec === code && (row.level === level ||
        index === 1 && row.level === 'Орточо' || index === 2 && ['Өтө кыйын', 'Татаал'].includes(row.level))))]))];
  }));
}
const questionPools = poolsFor(null);
const validCounts = [15, 30, 50];
const signatureOf = row => crypto.createHash('sha256').update(quality.signature(row)).digest('base64url');

function pickQuestion(attempt, pools = questionPools) {
  const section = lanes[attempt.responses.length % lanes.length];
  const pool = pools[attempt.language][section];
  const target = attempt.difficulty[section] ?? 1;
  const used = new Set(attempt.responses.flatMap(row => [row.canonicalId,row.questionId]).filter(Boolean));
  const families = new Set(attempt.responses.map(row => row.templateFamilyId).filter(Boolean));
  const skills = new Set(attempt.responses.map(row=>row.skillFamilyId).filter(Boolean));
  const geometry = attempt.responses.filter(row => row.geometry).length;
  const weights = Object.values(byLanguage[attempt.language]);
  const geometryShare = weights.reduce((sum,row)=>sum+(row.geometry || 0),0) /
    weights.reduce((sum,row)=>sum+Object.values(row).reduce((total,n)=>total+n,0),0);
  const limit = Math.round(attempt.total * 2 / lanes.length * geometryShare);
  const recent = new Set(attempt.recent || []);
  const order = levels.map((_value, index) => index).sort((a, b) => Math.abs(a - target) - Math.abs(b - target));
  const signatures = new Set(attempt.responses.map(row => row.signature).filter(Boolean));
  const available = order.flatMap(level => pool[level].filter(row => !used.has(String(row.id)) &&
    !used.has(quality.canonical(row)) && !families.has(quality.family(row)) && !skills.has(row.skillFamilyId) &&
    !signatures.has(signatureOf(row)) && (!quality.isGeometry(row) || geometry < limit))
    .map(row => {
      const id = quality.canonical(row);
      const count = attempt.exposures?.[id] || Number(recent.has(id));
      const solution = explanation.lookup(row,catalog);
      return {row,level,solution,priority:count*10+order.indexOf(level)*2+Number(!solution)};
    }));
  if (available.length) {
    const best = Math.min(...available.map(item=>item.priority));
    const equal = available.filter(item=>item.priority===best);
    const {row,level,solution} = equal[crypto.randomInt(equal.length)];
    const shown=quality.shuffleOptions({...row,solution});
    return {
      key: crypto.randomUUID(), bankId: String(row.id), canonicalId:quality.canonical(row),
      templateFamilyId:quality.family(row), skillFamilyId:row.skillFamilyId, signature:signatureOf(row), geometry:quality.isGeometry(row),
      section: row.sec, difficulty: level,
      question: row.question, options: Array.from(shown.options), right: shown.answer,
      explanation: row.explanation || '', solution:shown.solution, diagram: row.diagram || '', columns:row.columns,
      passage: row.passage || '', passageTitle: row.passageTitle || '', readingRole:row.readingRole,
      topic: curriculum.canonical(row.topicId) || null, shownAt: Date.now()
    };
  }
  return null;
}

function view(attempt) {
  if (!attempt) return null;
  const { question, total, id, responses, language } = attempt;
  const { right: _right, explanation: _explanation, solution: _solution, ...visible } = question;
  return { id, language, total, number: responses.length + 1, question: visible };
}

function complete(attempt, previous = []) {
  const { responses } = attempt;
  const answered = responses.filter(row=>row.chosen !== null).length;
  const correct = responses.filter(row=>row.correct).length;
  const topics = reportGroups(responses, row=>row.topic).map(row=>{
    const mistakes = row.answered-row.correct;
    const previousMistakes = previous.slice(-4).filter(report=>report.language===attempt.language)
      .flatMap(report=>report.topics || []).filter(topic=>topic.key===row.key)
      .reduce((sum,topic)=>sum+Math.max(0,(topic.answered || 0)-topic.correct),0);
    const status = row.percent !== null && row.percent >= 80 ? 'strong' :
      row.percent !== null && row.percent < 60 ? 'weak' :
      mistakes + previousMistakes >= 2 && mistakes > 0 ? 'review' : row.percent === null ? 'unmeasured' : 'learning';
    return {...row,mistakes,previousMistakes,status,title:bank.byId[row.key]?.title || row.key};
  });
  const recommendations = topics.filter(row=>['weak','review'].includes(row.status))
    .sort((a,b)=>b.mistakes+b.previousMistakes-a.mistakes-a.previousMistakes).slice(0,6).map(row=>row.key);
  return {
    id: attempt.id, language: attempt.language, date: new Date().toISOString(), total: responses.length,
    ...(attempt.total > responses.length && { incomplete: true, planned: attempt.total }),
    questionIds: responses.map(row => row.canonicalId || row.questionId),
    correct, percent:answered >= 3 ? Math.round(100*correct/answered) : null,
    skipped: responses.filter(row => row.chosen === null).length,
    seconds: responses.reduce((sum, row) => sum + row.seconds, 0),
    sections: reportGroups(responses, row => row.section),
    topics, recommendations, byDifficulty:reportGroups(responses,row=>String(row.difficulty))
  };
}

function installSmartStudy(app, { auth, route, write, bad }) {
  app.get('/api/smart-study', route(async (_req, res) => {
    res.set('Cache-Control', 'no-store').json(await app.locals.ortSmartFlags());
  }));

  app.get('/api/account/diagnostic', auth, (req, res) => {
    const state = req.account.user.diagnostic16 || {};
    res.set('Cache-Control','no-store').json({ attempt: view(state.active), history: (state.history || []).slice(-25).reverse(),
      last: state.last || null });
  });
  app.post('/api/account/diagnostic', auth, route(async (req, res) => {
    res.set('Cache-Control','no-store');
    if (!(await app.locals.ortSmartFlags()).diagnostic) return bad(res, 'Диагностика убактылуу жеткиликсиз.', 503);
    const { email } = req.account;
    if (req.body?.profileId !== undefined && req.body.profileId !== req.account.profileId)
      return bad(res,'Аккаунт өзгөргөн.',409);
    const { action, total, language, attemptId, questionKey, choice } = req.body || {};
    if (!['start', 'answer'].includes(action)) return bad(res, 'Аракет жараксыз.');
    const history = await app.locals.ortManagedQuestionHistory();
    const pools = history ? poolsFor(history) : questionPools;
    await write(res, email, async ({ users, put }, res) => {
      const user = users[email];
      const previous = user.diagnostic16 || {};
      let attempt = previous.active;
      let exposures = exposureOf(user);
      const save = next=>put(email,{...user,diagnostic16:next,questionExposure194:exposures});
      if (action === 'start') {
        if (!validCounts.includes(total) || !['ky', 'ru'].includes(language)) return bad(res, 'Режим жараксыз.');
        if (attempt) return res.json({ attempt: view(attempt) });
        const perSection = Math.ceil(total / lanes.length);
        if (lanes.some(section => pools[language][section].flat().length < perSection)) {
          return bad(res, language === 'ru' ? 'Недостаточно проверенных вопросов для этой диагностики.' : 'Бул диагностикага текшерилген суроолор жетишсиз.', 409);
        }
        const recent = (previous.history || []).slice(-10).flatMap(row => row.questionIds || []);
        const latest = (previous.history || []).findLast(row=>row.language===language);
        const difficulty = Object.fromEntries((latest?.sections || []).filter(row=>row.percent !== null)
          .map(row=>[row.key,row.percent>=80 ? 2 : row.percent<55 ? 0 : 1]));
        attempt = { id: crypto.randomUUID(), total, language, difficulty, responses: [], recent };
        attempt.question = pickQuestion({...attempt,exposures:exposures.counts}, pools);
        if (!attempt.question) return bad(res,'Бул диагностикага суроолор жетишсиз.',409);
        exposures = tallyExposure(exposures,[attempt.question.canonicalId]);
        await save({...previous,active:attempt});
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
        questionId: current.bankId, canonicalId:current.canonicalId, templateFamilyId:current.templateFamilyId, skillFamilyId:current.skillFamilyId,
        signature:current.signature, geometry:current.geometry, section: current.section, topic: current.topic, difficulty: current.difficulty,
        question: current.question, options: current.options, explanation: current.explanation,
        passage: current.passage, passageTitle: current.passageTitle, readingRole:current.readingRole,
        columns:current.columns, solution:current.solution,
        chosen: choice, right: current.right, correct,
        seconds: Math.round(Math.max(0, Date.now() - current.shownAt) / 1000)
      };
      attempt.responses.push(response);
      if (choice !== null)
        attempt.difficulty[current.section] = Math.max(0, Math.min(2, current.difficulty + (correct ? 1 : -1)));
      if (attempt.responses.length < attempt.total) {
        attempt.question = pickQuestion({...attempt,exposures:exposures.counts}, pools);
        if (attempt.question) {
          exposures = tallyExposure(exposures,[attempt.question.canonicalId]);
          await save({...previous,active:attempt});
          return res.json({ attempt: view(attempt) });
        }
      }
      const report = complete(attempt,previous.history);
      const review = attempt.responses;
      const history = [...(previous.history || []), report];
      await save({...previous,active:null,last:{report,review},history});
      res.json({ report, review });
    });
  }));
}

module.exports = { installSmartStudy, pickQuestion, view, complete };
