'use strict';

const { createHash } = require('node:crypto');
const { canonical, isGeometry } = require('./question-selection19');
const { stateOf: exposureOf, tally: tallyExposure } = require('./practice-exposure194-server');
const { advance } = require('./assessment17-model.cjs');

const sections = ['A', 'B', 'C', 'D', 'E'];
const dayMs = 86_400_000;
const dateInBishkek = (instant = Date.now()) => new Date(instant + 6 * 3_600_000).toISOString().slice(0, 10);
const dateBack = (date, days) => new Date(Date.parse(date + 'T00:00:00Z') - days * dayMs).toISOString().slice(0, 10);
const recordDay = row => {
  const time = Date.parse(row.completedAt || row.date || '');
  if ((row.completedAt || row.date?.includes('T')) && Number.isFinite(time)) return dateInBishkek(time);
  return /^\d{4}-\d{2}-\d{2}$/.test(row.day || '') && Number.isFinite(Date.parse(row.day)) ? row.day : null;
};
const tracked = new Set(['full', 'exam', 'short-exam']);
const compareRows = (a, b) => String(a.completedAt || a.day).localeCompare(String(b.completedAt || b.day));
const correctOf = (row, max) => Number.isInteger(row.correct) && row.correct >= 0 && row.correct <= max ? row.correct : 0;

function savedAssessments(user) {
  return (user.assessment17?.history || []).filter(row => ['mathematics', 'full'].includes(row.mode) &&
    Number.isInteger(row.total) && row.total > 0 && row.total <= 150 && recordDay(row));
}

function earned(user) {
  const merged = new Map();
  for (const row of savedAssessments(user)) merged.set('exam:' + row.id, { day:recordDay(row), xp:20 + correctOf(row, row.total) * 2 });
  for (const [day, task] of Object.entries(user.dailyChallenge18 || {})) {
    if (task?.result) merged.set('daily:' + day, { day, xp:10 + correctOf(task.result, 5) * 5 });
  }
  return [...merged.values()];
}

function rankGroup(email, today, groups, accounts) {
  const start = dateBack(today, 6);
  return groups.slice(0, 3).map(({ group }) => {
    const participants = [];
    for (const member of group.members || []) {
      if (member.joinedAt && !Number.isFinite(Date.parse(member.joinedAt))) continue;
      const joined = member.joinedAt ? dateInBishkek(Date.parse(member.joinedAt)) : start;
      const user = accounts[member.email];
      const ranking = user?.ranking13;
      if (ranking?.enabled !== true || typeof ranking.alias !== 'string' || !ranking.alias.trim() || ranking.alias.includes('@')) continue;
      const xp = earned(user).filter(row => row.day >= start && row.day >= joined && row.day <= today).reduce((sum, row) => sum + row.xp, 0);
      if (xp) participants.push({ alias:ranking.alias.trim().slice(0,40), xp, mine:member.email === email });
    }
    participants.sort((a, b) => b.xp - a.xp || a.alias.localeCompare(b.alias));
    const rows = participants.map((row, i) => ({ ...row, place:i && participants[i-1].xp === row.xp ? 0 : i+1 }));
    let place = 0;
    for (const row of rows) { if (row.place) place = row.place; else row.place = place; }
    return { name:group.name, leaders:rows.slice(0, 5), own:rows.find(row => row.mine) || null };
  });
}

function activity(user, history, today, questionIndex) {
  const assessments = savedAssessments(user);
  const taskDays = Object.entries(user.dailyChallenge18 || {}).filter(([, task]) => task?.result).map(([day]) => day);
  const events = [...history.map(recordDay), ...assessments.map(recordDay), ...taskDays].filter(day => day && day <= today);
  const active = new Set(events);
  const weekly = Array.from({ length:7 }, (_, i) => {
    const day = dateBack(today, 6-i);
    return { day, count:events.filter(value => value === day).length };
  });
  let streak = 0;
  const start = active.has(today) ? today : dateBack(today, 1);
  while (active.has(dateBack(start, streak))) streak++;
  const errors = new Map();
  const accountMistakes = new Map(Object.entries(user.mistakes17 || {}));
  for (const [id, mistake] of accountMistakes) {
    const question = questionIndex.get(id);
    if (!question || mistake?.status !== 'review') continue;
    const topic = question.topicId || 'section-' + question.sec;
    const current = errors.get(topic) || { id:topic, section:question.sec, count:0 };
    current.count++;
    errors.set(topic, current);
  }
  const breakdown = new Map(sections.map(section => [section, { section, correct:0, total:0 }]));
  function measure(section, correct, total) {
    const row = breakdown.get(section);
    if (!row || !Number.isInteger(correct) || !Number.isInteger(total) || total < 1 || correct < 0 || correct > total) return;
    row.correct += correct;
    row.total += total;
  }
  for (const row of history) for (const part of row.breakdown) measure(part.id, part.correct, part.total);
  for (const row of assessments) for (const part of row.breakdown || []) measure(part.section, part.correct, part.total);
  const topics = new Map();
  for (const item of user.assessment17?.last?.review || []) {
    if (!sections.includes(item.section) || typeof item.topic !== 'string') continue;
    const key = item.section + ':' + item.topic;
    const row = topics.get(key) || { name:item.topic, section:item.section, correct:0, total:0 };
    row.total++;
    row.correct += Number(item.choice === item.answer);
    topics.set(key, row);
  }
  const strengths = [...topics.values()].filter(row => row.total >= 3 && row.correct/row.total >= .75)
    .sort((a,b) => b.correct/b.total - a.correct/a.total).slice(0, 3);
  const weaknesses = [...topics.values()].filter(row => row.total >= 3 && row.correct/row.total < .75)
    .sort((a,b) => a.correct/a.total - b.correct/b.total).slice(0, 3);
  return { activeDays:active.size, streak, weekly, sections:[...breakdown.values()], strengths, weaknesses,
    mistakes:[...errors.values()].sort((a,b) => b.count-a.count).slice(0, 4) };
}

function overview(user, history, today, questionIndex) {
  const assessments = savedAssessments(user);
  const scores = [
    ...history.filter(row => tracked.has(row.mode) && row.maxScore === 245),
    ...assessments.filter(row => row.mode === 'full' && row.maximum === 245 && Number.isInteger(row.score) && row.score >= 0 && row.score <= 245)
      .map(row => ({ id:row.id, completedAt:row.date, day:recordDay(row), score:row.score, source:'assessment' }))
  ].filter(row => recordDay(row) && recordDay(row) <= today).sort(compareRows);
  const tests = [
    ...history.map(row => ({ ...row, maximum:row.maxScore, source:'practice' })),
    ...assessments.map(row => ({ id:row.id, completedAt:row.date, day:recordDay(row), score:row.score, maximum:row.maximum, source:'assessment' }))
  ].filter(row => recordDay(row) && recordDay(row) <= today).sort(compareRows);
  const best = scores.reduce((max, row) => Math.max(max, row.score), -1);
  const average = scores.length ? Math.round(scores.reduce((sum, row) => sum + row.score, 0) / scores.length) : null;
  const last = tests.at(-1);
  const completed = earned(user).filter(row => row.day <= today).sort((a,b) => a.day.localeCompare(b.day));
  const xp = completed.reduce((sum, row) => sum + row.xp, 0);
  const unlocked = [];
  const progress = activity(user, history, today, questionIndex);
  if (tests.length) unlocked.push({ id:'first-test', day:recordDay(tests[0]) });
  if (progress.activeDays >= 3) {
    const third = [...new Set([...history.map(recordDay), ...assessments.map(recordDay),
      ...Object.entries(user.dailyChallenge18 || {}).filter(([, row]) => row.result).map(([day]) => day)])].filter(day => day && day <= today).sort()[2];
    if (third) unlocked.push({ id:'three-days', day:third });
  }
  const high = scores.find(row => row.score >= 200);
  if (high) unlocked.push({ id:'score-200', day:recordDay(high) });
  const firstDaily = Object.entries(user.dailyChallenge18 || {}).filter(([day, task]) => day <= today && task.result).map(([day]) => day).sort()[0];
  if (firstDaily) unlocked.push({ id:'first-daily', day:firstDaily });
  const goal = user.profile16?.target;
  return {
    today, average, best:best >= 0 ? best : null, count:tests.length,
    last:last ? { id:last.id, day:recordDay(last), score:last.score, maximum:last.maximum, source:last.source } : null,
    target:Number.isInteger(goal) && goal >= 1 && goal <= 245 ? goal : null,
    recent:scores.slice(-12).map(row => ({ day:recordDay(row), score:row.score })),
    ...progress, xp, level:1+Math.floor(xp/100),
    achievements:unlocked.sort((a,b) => b.day.localeCompare(a.day)),
    daily:user.dailyChallenge18?.[today]?.result || null
  };
}

let questionIndex, dailyPools, topicTitles;
function loadQuestions() {
  if (questionIndex) return;
  const bank = require('./bank-server');
  topicTitles = new Map(bank.topics.map(row => [row.id,row.title]));
  questionIndex = new Map([...bank.all, ...bank.russian].map(row => [String(row.id), row]));
  dailyPools = questionPools(null);
}
function questionPools(history) {
  return Object.fromEntries(['ky','ru'].map(language => {
    const approved = require('./managed-question-bank17-server').teacherRows(history, language);
    return [language, sections.map(section => approved.filter(row => row.sec === section &&
      (section !== 'D' || row.passage) && (section !== 'A' || row.columns?.length === 2) &&
      row.options?.length >= 4 && Number.isInteger(row.answer) && row.options[row.answer] && row.explanation?.trim()))];
  }));
}
function createDaily(day, language, currentPools, recent, exposures) {
  const pools = currentPools[language];
  if (!pools?.every(pool => pool.length)) return null;
  const questions = pools.map((pool, i) => {
    const digest = createHash('sha256').update(day + ':' + language + ':' + i).digest().readUInt32BE();
    const count = row=>Object.hasOwn(exposures,canonical(row)) ? exposures[canonical(row)] : Number(recent.has(canonical(row)));
    const minimum=Math.min(...pool.map(count));
    const least=pool.filter(row=>count(row)===minimum);
    const balanced=least.filter(row=>!isGeometry(row));
    const choices=balanced.length?balanced:least;
    const row = choices[digest % choices.length];
    return { canonicalId:canonical(row), sec:row.sec, prompt:row.question, columns:row.columns || null, passage:row.passage || null,
      options:row.options, answer:row.answer, explanation:row.explanation };
  });
  return { language, questions };
}
function projectDaily(task) {
  return { language:task.language, result:task.result || null,
    questions:task.questions.map(({ answer, explanation, canonicalId: _canonical, ...row }, i) => ({
      ...row, ...(task.result && { answer, explanation, choice:task.result.choices[i] })
    })) };
}
function activeExam(user, now) {
  return Boolean(user.assessment17?.active && !advance(user.assessment17.active, now).completed);
}

function install(app, { auth, limit, route, write, bad, resultHistory, groupsForDashboard, rankingAccounts }) {
  app.get('/api/account/dashboard18', auth, route(async (req, res) => {
    const { user, email } = req.account;
    const today = dateInBishkek();
    const now = Date.now();
    loadQuestions();
    const view = overview(user, resultHistory(user), today, questionIndex);
    const canRank = user.ranking13?.enabled === true;
    const groups = canRank ? await groupsForDashboard(email) : [];
    const ids = [...new Set(groups.flatMap(({ group }) => (group.members || []).map(member => member.email)))];
    const accounts = ids.length ? await rankingAccounts(ids) : {};
    const flags = await app.locals.ortSmartFlags();
    const position=user.studyPosition21;
    let resume=null;
    if(position?.kind==='topic'){
      const archived=(await app.locals.ortManagedQuestionHistory())?._archivedTopics || [];
      const bank=require('./bank-server');
      const topic=Object.hasOwn(bank.byId,position.id)?bank.byId[position.id]:
        (await app.locals.ortPublishedLessons()).find(row=>row.id===position.id);
      if(topic&&!archived.includes(position.id))resume={id:position.id,kind:'topic',title:topic.title,href:'topics.html#'+encodeURIComponent(position.id)};
    }else if(position?.kind==='video'){
      const video=(await app.locals.ortPublishedVideos()).find(row=>row.id===position.id);
      if(video)resume={kind:'video',title:video.title,href:'study-guide.html?video='+encodeURIComponent(video.id)+'#videos'};
    }
    res.json({ ...view,resume, mistakes:view.mistakes.map(row => ({ ...row, name:topicTitles.get(row.id) })),
      diagnostic:flags.diagnostic === true, diagnosticOffered:!user.diagnostic16?.last && !view.count, rankingEnabled:canRank,
      rankingAlias:canRank ? user.ranking13.alias : null, groups:rankGroup(email, today, groups, accounts),
      assessmentActive:activeExam(user,now), dailyAvailable:dailyPools.ky.every(pool => pool.length) });
  }));

  app.post('/api/account/dashboard18/ranking', auth, limit, route(async (req, res) => {
    const { email, profileId } = req.account;
    if (req.body?.profileId !== profileId) return bad(res,'Аккаунт өзгөргөн.',409);
    const { enabled, alias } = req.body;
    if (typeof enabled !== 'boolean' || (enabled && (typeof alias !== 'string' || !alias.trim() ||
      alias.trim().length > 40 || /[@\p{C}]/u.test(alias)))) return bad(res,'Email эмес псевдоним жазыңыз.');
    const ranking13 = { enabled, alias:enabled ? alias.trim() : '' };
    await write(res, email, async ({ users, put }, reply) => {
      await put(email, { ...users[email], ranking13 });
      reply.json({ enabled:ranking13.enabled, alias:ranking13.alias });
    });
  }));

  app.post('/api/account/daily18', auth, limit, route(async (req, res) => {
    const { email, profileId } = req.account;
    const { action, day, choices, language } = req.body || {};
    if (req.body?.profileId !== profileId) return bad(res,'Аккаунт өзгөргөн.',409);
    if (!['start','complete'].includes(action)) return bad(res,'Аракет жараксыз.');
    loadQuestions();
    const managed = action==='start' ? await app.locals.ortManagedQuestionHistory() : null;
    const pools = managed ? questionPools(managed) : dailyPools;
    await write(res, email, async ({ users, put }, reply) => {
      const user = users[email], now = Date.now(), today = dateInBishkek(now);
      if (activeExam(user, now)) return bad(reply,'Адегенде активдүү сынакты аяктаңыз.',409);
      if (day !== today) return bad(reply,'Жаңы күн башталды. Башкы бетти жаңыртыңыз.',409);
      const history = user.dailyChallenge18 || {};
      let task = history[today];
      if (task?.result || (action === 'start' && task)) return reply.json(projectDaily(task));
      if (action === 'start') {
        const locale = language === 'ru' && pools.ru.every(pool => pool.length) ? 'ru' : 'ky';
        const recent = new Set(Object.values(history).slice(-10).flatMap(entry => (entry.questions || []).map(row => row.canonicalId)));
        task = createDaily(today, locale, pools, recent, exposureOf(user).counts);
        if (!task) return bad(reply, 'Күндүн тапшырмасы жеткиликсиз.', 503);
      } else {
        if (!task) return bad(reply, 'Тапшырманы баштаңыз.', 409);
        if (!Array.isArray(choices) || choices.length !== task.questions.length ||
          choices.some((choice,i) => !Number.isInteger(choice) || choice < 0 || choice >= task.questions[i].options.length))
          return bad(reply,'Ар бир суроого жооп тандаңыз.');
        const correct = choices.filter((choice,i) => choice === task.questions[i].answer).length;
        task = { ...task, result:{ correct, total:task.questions.length, choices, xp:10 + correct * 5 } };
      }
      const saved = { ...history, [today]:task };
      // Keep previous XP and dates without carrying historical question text in every account read.
      for (const prior of Object.keys(saved)) {
        if (prior < today && saved[prior].questions) {
          const { result } = saved[prior];
          if (result) saved[prior] = { result:{ correct:result.correct, total:result.total } };
          else delete saved[prior];
        }
      }
      const exposure=action==='start' ? {questionExposure194:tallyExposure(exposureOf(user),task.questions.map(row=>row.canonicalId))} : {};
      await put(email, { ...user, dailyChallenge18:saved, ...exposure });
      reply.json(projectDaily(task));
    });
  }));
}

module.exports = { install, overview, rankGroup, dateInBishkek };
