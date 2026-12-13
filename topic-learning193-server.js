'use strict';

const bank = require('./bank-server');
const managed = require('./managed-question-bank17-server');
const quality = require('./question-selection19');
const curriculum = require('./curriculum193');
const supported = new Set(['practice','ort','test']);
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const known = new Map(bank.topics.map(({id,sec}) => [id,sec]));
const empty = () => ({ attempts:0, correct:0, total:0, tests:0, testCorrect:0, testTotal:0, mistakes:{ky:[],ru:[]} });

function summarize(state = {}) {
  const topics = Object.fromEntries(Object.entries(state.topics || {}).map(([id,row]) => {
    const sampled = Object.values(row.testItems || {});
    const percent = Math.round(100 * (sampled.length ? sampled.filter(Boolean).length / sampled.length : row.correct / row.total));
    const mastered = sampled.length >= 3 && percent >= 80;
    return [id,{ ...row, percent, status:mastered ? 'mastered' : 'learning' }];
  }));
  const all = Object.entries(topics);
  const weakest = all.filter(([,row])=>row.total >= 3 && row.percent < 70)
    .sort((a,b)=>a[1].percent-b[1].percent || b[1].total-a[1].total).slice(0,5).map(([id])=>id);
  const strongest = all.filter(([,row])=>row.status==='mastered')
    .sort((a,b)=>b[1].percent-a[1].percent).slice(0,5).map(([id])=>id);
  return { topics, weakest, strongest, mastered:all.filter(([,row])=>row.status==='mastered').length };
}

function grade(attempt, rows, section) {
  if (!Array.isArray(attempt.answers) || attempt.answers.length < 1 || attempt.answers.length > 10) return null;
  const active = new Map(rows.filter(row=>curriculum.canonical(row.topicId)===attempt.topic && row.sec===section).map(row=>[String(row.id),row]));
  const tested = [];
  const marks = [];
  for (const pair of attempt.answers) {
    if (!Array.isArray(pair) || pair.length!==2) return null;
    const [id,choice] = pair;
    const row = typeof id==='string' && active.get(id);
    if (!row || (choice!==null && (!Number.isInteger(choice) || choice<0 || choice>=row.options.length))) return null;
    if (quality.conflicts(row,tested)) return null;
    tested.push(row);
    marks.push({ id, family:quality.family(row) || quality.canonical(row), right:choice===row.answer });
  }
  return marks;
}

function record(previous, attempt, marks) {
  const row = previous.topics?.[attempt.topic] || empty();
  const correct = marks.filter(mark=>mark.right).length;
  const mistakes = new Set(row.mistakes[attempt.language]);
  for (const mark of marks) {
    mistakes.delete(mark.id);
    if (!mark.right) mistakes.add(mark.id);
  }
  const test = attempt.mode==='test';
  const testItems = test ? {...row.testItems,...Object.fromEntries(marks.map(mark=>[mark.family,mark.right]))} : row.testItems;
  const next = { ...row, attempts:row.attempts+1, lastMode:attempt.mode, date:new Date().toISOString(),
    correct:row.correct+correct, total:row.total+marks.length, tests:row.tests+Number(test),
    testCorrect:row.testCorrect+(test?correct:0), testTotal:row.testTotal+(test?marks.length:0),
    ...(testItems && {testItems}),
    mistakes:{ ...row.mistakes,[attempt.language]:[...mistakes].slice(-30) } };
  return { ids:[...(previous.ids||[]),attempt.id], topics:{ ...previous.topics,[attempt.topic]:next } };
}

function install(app,{ auth, route, write, bad }) {
  const path = '/api/account/topic-learning';
  app.get(path,auth,(req,res)=>res.set('Cache-Control','no-store').json(summarize(req.account.user.topicLearning193)));
  app.post(path,auth,route(async(req,res)=>{
    const attempt = req.body || {};
    if (attempt.profileId!==req.account.profileId) return bad(res,'Аккаунт өзгөргөн.',409);
    if (!['ky','ru'].includes(attempt.language) || !supported.has(attempt.mode) ||
        typeof attempt.topic!=='string' || typeof attempt.id!=='string' || !uuid.test(attempt.id)) return bad(res,'Маалымат жараксыз.');
    attempt.topic = curriculum.canonical(attempt.topic);
    const published = await app.locals.ortPublishedLessons();
    const section = known.get(attempt.topic) || published.find(lesson=>lesson.id===attempt.topic)?.section;
    if (!section) return bad(res,'Маалымат жараксыз.');
    const history = await app.locals.ortManagedQuestionHistory();
    const rows = managed.teacherRows(history,attempt.language);
    const { email } = req.account;
    await write(res,email,async({users,put},reply)=>{
      const user = users[email];
      const previous = user.topicLearning193 || {};
      if (previous.ids?.includes(attempt.id)) return reply.json(summarize(previous));
      if ((previous.ids?.length || 0) >= 10000) return bad(reply,'Жыйынтыктар чегине жетти.',413);
      const marks = grade(attempt,rows,section);
      if (!marks) return reply.status(409).json({code:'TOPIC_ATTEMPT_INVALID'});
      const state = record(previous,attempt,marks);
      await put(email,{ ...user,topicLearning193:state });
      reply.json(summarize(state));
    });
  }));
}

module.exports = { install, grade, record, summarize };
