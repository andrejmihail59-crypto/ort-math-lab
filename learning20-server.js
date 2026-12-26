'use strict';

const tariff = require('./subscription-runtime-server');

const bank = require('./bank-server');
const curriculum = require('./curriculum193');
const { randomUUID } = require('node:crypto');
const { teacherRows } = require('./managed-question-bank17-server');
const { advance } = require('./assessment17-model.cjs');
const { stateOf:exposureOf, tally:tallyExposure } = require('./practice-exposure194-server');
const training = require('./training20-model.cjs');
const { calendar,todayInBishkek } = require('./calendar20.cjs');
const durations = new Map([[5,4],[10,7],[15,10],[30,18]]);

const requirements = [
  ['int14','frac'],['frac','percent'],['percent','ratio'],['ratio','linear'],['linear','systems'],
  ['linear','linineq14'],['linear','func'],['func','slope14'],['slope14','coord'],
  ['divis','prime'],['divis','gcd14'],['gcd14','lcm14'],['frac','fracadd14'],['frac','fracmul14'],
  ['angles14','triangle'],['triangle','tri_area14'],['triangle','pythag'],['triangle','similar14'],
  ['circle','circlelen14'],['circle','circlearea14'],['circle','inscribed14'],['triangle','incircle193'],
  ['triangle','circumcircle193'],['stats','mean14'],['mean14','median14'],['comb14','prob14'],
  ['analogy','analogy_part'],['analogy','analogy_tool'],['analogy','analogy_cause'],['complete','complete_logic'],
  ['read1','read_context'],['read1','read_fact14'],['read2','read_argument'],['read2','read_infer'],
  ['spell','harmony'],['noun','case'],['sentence','subject14'],['subject14','predicate14'],
  ['punct','address'],['punct','direct14']
];

const titles = new Map(bank.topics.map(row=>[row.id,row]));

function mapFor(user, language, {archived=[],lessons=[],now=Date.now()}={}) {
  const definitions = new Map(titles);
  for (const lesson of lessons) {
    if (!definitions.has(lesson.id))
      definitions.set(lesson.id,{id:lesson.id,sec:lesson.section,title:lesson.title});
  }
  const stats = new Map();
  const topic = id=> {
    const canonical = curriculum.canonical(id);
    if (!stats.has(canonical)) stats.set(canonical,{attempts:0,items:{},sample:null,last:null,due:null});
    return stats.get(canonical);
  };
  const updates = (row,date)=> {
    if (typeof date==='string' && Number.isFinite(Date.parse(date)) && (!row.last || date>row.last)) row.last=date;
  };
  for (const [id,value] of Object.entries(user.topicLearning193?.topics || {})) {
    const row = topic(id);
    row.attempts += value.attempts || 0;
    updates(row,value.date);
    // Historical topic tests use canonical ids across both languages.
    Object.assign(row.items,value.testItems || {});
  }
  const diagnostic = (user.diagnostic16?.history || []).findLast(result=>result.language===language) ||
    (user.diagnostic16?.last?.report?.language===language ? user.diagnostic16.last.report : null);
  for (const evidence of diagnostic?.topics || []) {
    const row = topic(evidence.key);
    row.sample = {n:evidence.answered,correct:evidence.correct};
    updates(row,diagnostic.date);
  }
  for (const [id,value] of Object.entries(user.learning20?.progress?.[language] || {})) {
    const row = topic(id);
    row.attempts += value.attempts || 0;
    row.due = value.due || null;
    updates(row,value.last);
    Object.assign(row.items,value.items || {});
  }
  const excluded = new Set(archived);
  const topics = [...definitions.values()].filter(row=>curriculum.canonical(row.id)===row.id &&
    /^[ABCDE]$/.test(row.sec) && !excluded.has(row.id)).map(definition=>{
    const row = stats.get(definition.id);
    const items = Object.values(row?.items || {});
    const sample = items.length >= (row?.sample?.n || 0) ? {n:items.length,correct:items.filter(Boolean).length} : row.sample;
    const tested = sample.n >= 3;
    const percent = tested ? Math.round(100*sample.correct/sample.n) : null;
    const due = row?.due && Date.parse(row.due)<=now;
    const status = due || tested && percent < 60 ? 'review' :
      tested && percent >= 80 ? 'mastered' : tested || row?.attempts > 0 || sample.n > 0 ? 'learning' : 'unmeasured';
    return {id:definition.id,section:definition.sec,title:definition.title,
      last:row?.last || null, due:row?.due || null, attempts:row?.attempts || 0, percent,evidence:sample.n,status};
  });
  const indexed = new Map(topics.map(row=>[row.id,row]));
  const links = requirements.filter(([from,to])=>indexed.has(from) && indexed.has(to));
  const ready = row=>links.filter(([,to])=>to===row.id).every(([from])=>indexed.get(from).status==='mastered');
  const foundational = new Set(links.map(([from])=>from));
  const next = topics.find(row=>row.status==='review') ||
    topics.find(row=>row.status==='learning' && ready(row)) ||
    topics.find(row=>row.status==='unmeasured' && foundational.has(row.id) && ready(row)) ||
    topics.find(row=>row.status==='unmeasured' && ready(row));
  return {topics,links,next:next?.id || null};
}

const blockedByExam = user => user.assessment17?.active && !advance(user.assessment17.active,Date.now()).completed;
const stateOf = user=>user.learning20 || {};
function trainingView(state,mode,now=Date.now()) {
  const current = state.active?.[mode];
  const completed = state.last?.[mode];
  return {attempt:training.project(current),mode,
    result:current ? null : completed || null,
    ...(mode==='daily' && {calendar:calendar(state,now)})};
}

function install(app,{auth,route,bad,write}) {
  app.get('/api/account/learning20/map',auth,route(async(req,res)=>{
    const language = req.query.language || 'ky';
    if (!['ky','ru'].includes(language)) return bad(res,'Маалымат жараксыз.');
    const [history,lessons] = await Promise.all([app.locals.ortManagedQuestionHistory(),app.locals.ortPublishedLessons()]);
    const map = mapFor(req.account.user,language,{archived:history?._archivedTopics,lessons});
    res.set('Cache-Control','no-store').json(map);
  }));
  const path = '/api/account/learning20/training';
  app.get(path,auth,(req,res)=>{
    res.set('Cache-Control','no-store');
    if (blockedByExam(req.account.user)) return bad(res,'Сынак учурунда машыгуу жабык.',409);
    const mode = req.query.mode==='daily'?'daily':'practice';
    res.json(trainingView(stateOf(req.account.user),mode));
  });
  app.post(path,auth,route(async(req,res)=>{
    res.set('Cache-Control','no-store');
    const {email,profileId} = req.account;
    const {action,language,topic,id,key,choice,minutes,restDays} = req.body || {};
    const mode = req.body?.mode || 'practice';
    if (req.body?.profileId!==profileId) return bad(res,'Аккаунт өзгөргөн.',409);
    if (!['daily','practice'].includes(mode) || !['start','answer','settings'].includes(action) || (action==='start' && (!['ky','ru'].includes(language) ||
      topic && (typeof topic!=='string' || topic.length>100)))) return bad(res,'Маалымат жараксыз.');
    if (action==='start' && mode==='daily' && !durations.has(minutes)) return bad(res,'Убакытты тандаңыз.');
    if (action==='settings' && (mode!=='daily' || !Array.isArray(restDays) || restDays.length>7 ||
        restDays.some(value=>!Number.isInteger(value) || value<1 || value>7))) return bad(res,'Маалымат жараксыз.');
    const history = action==='start' ? await app.locals.ortManagedQuestionHistory() : null;
    const rows = action==='start' ? teacherRows(history,language) : [];
    const config = action==='start' && mode==='practice' ? await app.locals.ortTariffs?.snapshot() : null;
    await write(res,email,async({users,put},reply)=>{
      const user = users[email];
      if (blockedByExam(user)) return bad(reply,'Сынак учурунда машыгуу жабык.',409);
      const state = stateOf(user);
      if (action==='settings') {
        const next = {...state,restDays:[...new Set(restDays)].sort()};
        await put(email,{...user,learning20:next});
        return reply.json(trainingView(next,mode));
      }
      const current = state.active?.[mode];
      const today = todayInBishkek(Date.now());
      const exposure = exposureOf(user);
      if (action==='start') {
        if (current || mode==='daily' && state.last?.daily?.day===today) return reply.json(trainingView(state,mode));
        const map = mapFor(user,language,{archived:history?._archivedTopics});
        const items = training.choose(rows,{map,exposures:exposure.counts,topic:mode==='practice'?topic:null,
          count:mode==='daily'?durations.get(minutes):6,mode});
        if (!items.length) return reply.status(409).json({code:'BANK_SHORTAGE'});
        const plan = app.locals.ortTariffs?.plan(config,email,user);
        const key = 'practiceQuestionsPerDay';
        const account = plan?.role==='student' ? tariff.spend(user,key,plan.limits[key],items.length) : user;
        if (!account) return tariff.denied(reply,key);
        const active = {id:randomUUID(),language,mode,items,responses:[],shownAt:Date.now(),
          ...(mode==='daily' && {minutes,day:today})};
        const next = {...state,active:{...state.active,[mode]:active}};
        await put(email,{...account,learning20:next,questionExposure194:tallyExposure(exposure,[items[0].canonicalId])});
        return reply.json(trainingView(next,mode));
      }
      if (!current || current.id!==id) {
        if (state.last?.[mode]?.id===id) return reply.json(trainingView(state,mode));
        return bad(reply,'Активдүү машыгуу табылган жок.',409);
      }
      const row = current.items[current.responses.length];
      if (row.key!==key) return reply.json(trainingView(state,mode));
      if (choice!==null && (!Number.isInteger(choice) || choice<0 || choice>=row.options.length))
        return bad(reply,'Жооп жараксыз.');
      const now = Date.now();
      const responses = [...current.responses,{choice,seconds:Math.floor(Math.max(0,now-current.shownAt)/1000)}];
      const nextAttempt = {...current,responses,shownAt:now};
      const next = {...state,active:{...state.active,[mode]:nextAttempt}};
      if (responses.length<current.items.length) {
        await put(email,{...user,learning20:next,
          questionExposure194:tallyExposure(exposure,[current.items[responses.length].canonicalId])});
        return reply.json(trainingView(next,mode));
      }
      const finished = training.result(nextAttempt,now);
      next.active[mode]=null;
      next.last={...state.last,[mode]:{...finished,day:current.day}};
      next.progress={...state.progress,[current.language]:training.record(state.progress?.[current.language],nextAttempt,now)};
      if (mode==='daily') {
        const {total,correct,seconds} = finished;
        const history = {...state.days,[current.day]:{total,correct,seconds,minutes:current.minutes}};
        next.days=Object.fromEntries(Object.entries(history).sort(([a],[b])=>a.localeCompare(b)).slice(-400));
      }
      await put(email,{...user,learning20:next});
      reply.json(trainingView(next,mode));
    });
  }));
}

module.exports = { install, mapFor, requirements };
