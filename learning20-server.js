'use strict';

const bank = require('./bank-server');
const curriculum = require('./curriculum193');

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

function install(app,{auth,route,bad}) {
  app.get('/api/account/learning20/map',auth,route(async(req,res)=>{
    const language = req.query.language || 'ky';
    if (!['ky','ru'].includes(language)) return bad(res,'Маалымат жараксыз.');
    const [history,lessons] = await Promise.all([app.locals.ortManagedQuestionHistory(),app.locals.ortPublishedLessons()]);
    const map = mapFor(req.account.user,language,{archived:history?._archivedTopics,lessons});
    res.set('Cache-Control','no-store').json(map);
  }));
}

module.exports = { install, mapFor, requirements };
