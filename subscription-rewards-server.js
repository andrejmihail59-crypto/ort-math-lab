'use strict';

const {createHash, randomBytes} = require('node:crypto');
const {applyGrant} = require('./subscription-catalog-server');
const {isSandbox} = require('./subscription-runtime-server');

const day = 864e5;
const rewardPrefix = 'RWD-';
const rule = (role, kind, value, criteria) => ({role,kind,value,criteria,maxClaims:1000,enabled:true,claimed:0});
const defaults = {
  'student-progress':rule('student','percent',10,{days:4,exams:0,score:60,gain:20}),
  'student-bronze':rule('student','percent',10,{days:4,exams:2,score:55,gain:0}),
  'student-silver':rule('student','percent',20,{days:6,exams:2,score:65,gain:0}),
  'student-gold':rule('student','percent',30,{days:8,exams:3,score:72,gain:0}),
  'student-diamond':rule('student','percent',50,{days:10,exams:3,score:80,gain:0}),
  'student-elite':rule('student','days',30,{days:14,exams:4,score:85,gain:0}),
  'teacher-first':rule('teacher','days',3,{days:1,tournaments:1,students:2}),
  'teacher-small':rule('teacher','days',7,{days:3,tournaments:3,students:3}),
  'teacher-ten':rule('teacher','days',7,{days:2,tournaments:2,students:10}),
  'teacher-twenty':rule('teacher','days',14,{days:4,tournaments:5,students:20}),
  'teacher-thirty':rule('teacher','days',21,{days:7,tournaments:7,students:30}),
  'teacher-steady':rule('teacher','days',28,{days:12,tournaments:12,students:10}),
  'teacher-month':rule('teacher','days',30,{days:16,tournaments:16,students:20})
};
const number = (value,min,max) => Number.isSafeInteger(value) && value>=min && value<=max;
const sameKeys = (object,keys) => object && Object.keys(object).length===keys.length && keys.every(key=>Object.hasOwn(object,key));
const dayLabel = timestamp => new Date(timestamp + 6*3600_000).toISOString().slice(0,10);
const codeReserved = code => typeof code==='string' && code.startsWith(rewardPrefix);
const codeFor = () => rewardPrefix + randomBytes(8).toString('hex').toUpperCase();

function settings(owner) {
  const saved = owner?.subscriptionRewards22;
  return {revision:saved?.revision || 0,rules:Object.fromEntries(Object.entries(defaults).map(([id,row])=>
    [id,{...row,...saved?.rules?.[id]}]))};
}

function edit(current, id, input) {
  const prior = Object.hasOwn(defaults,id) ? current.rules[id] : null;
  if (!prior || !input || typeof input.enabled!=='boolean' ||
      !number(input.maxClaims,prior.claimed,100000) ||
      !number(input.value,1,prior.kind==='days'?365:100) ||
      !sameKeys(input.criteria,Object.keys(prior.criteria))) return null;
  const {criteria} = input;
  if (!number(criteria.days,1,30)) return null;
  if (prior.role==='teacher') {
    if (!number(criteria.tournaments,1,100) || !number(criteria.students,2,100)) return null;
  } else {
    const examMin = prior.criteria.exams===0 && id==='student-progress' ? 0 : 2;
    if (!number(criteria.exams,examMin,id==='student-progress'?0:30) ||
        !number(criteria.score,1,100) || !number(criteria.gain,id==='student-progress'?1:0,100)) return null;
  }
  return {revision:current.revision+1,rules:{...current.rules,[id]:{...prior,...{
    criteria,value:input.value,maxClaims:input.maxClaims,enabled:input.enabled
  }}}};
}

function studentEvidence(user, now) {
  const first = now - 30*day;
  const daily = Object.entries(user.dailyChallenge18 || {}).filter(([date,task])=>{
    const then = Date.parse(date + 'T12:00:00+06:00');
    return then>=first && date<=dayLabel(now) && number(task.result?.correct,0,5);
  }).sort(([a],[b])=>a.localeCompare(b));
  const exams = (user.assessment17?.history || []).filter(row=>{
    const date = Date.parse(row.date);
    return row.mode==='full' && row.total===150 && row.maximum===245 && number(row.score,0,245) &&
      row.questionIds?.length===150 && date>=first && date<=now &&
      row.breakdown?.reduce((sum,part)=>sum+(part.answered || 0),0)>=113;
  }).sort((a,b)=>Date.parse(a.date)-Date.parse(b.date));
  const forms = new Map();
  for (const row of exams) {
    const hash = createHash('sha256').update([...row.questionIds].sort().join('\n')).digest('hex');
    const date = dayLabel(Date.parse(row.date));
    // The latest result from a form is used for evidence. Repeating a form cannot add a new one.
    forms.set(hash,{date,score:Math.floor(row.score*100/245)});
  }
  const days = new Set([...daily.map(([date])=>date),...exams.map(row=>dayLabel(Date.parse(row.date)))]);
  return {daily:daily.map(([,task])=>task.result.correct*20),exams:[...forms.values()].sort((a,b)=>a.date.localeCompare(b.date)),days:days.size};
}

function teacherEvidence(user, now) {
  const members = new Set((user.groups13 || []).filter(group=>!group.archivedAt)
    .flatMap(group=>(group.members || []).map(member=>profileKey(member.email))));
  const events = (user.liveRewardEvidence22 || []).filter(row=>Date.parse(row.date)>=now-30*day && Date.parse(row.date)<=now)
    .map(row=>({date:dayLabel(Date.parse(row.date)),members:[...new Set(row.members.filter(id=>members.has(id)))]}))
    .filter(row=>row.members.length>=2);
  return {days:new Set(events.map(row=>row.date)).size,tournaments:events.length,
    students:new Set(events.flatMap(row=>row.members)).size};
}

function profileKey(email) {
  return createHash('sha256').update(String(email || '')).digest('hex').slice(0,32);
}

function studentMetrics(evidence, criteria) {
  if (!criteria.exams) {
    const first = evidence.daily.slice(0,2), last = evidence.daily.slice(-2);
    const average = values => Math.floor(values.reduce((a,b)=>a+b,0)/values.length) || 0;
    const sustained = evidence.daily.length>=4;
    return {days:evidence.daily.length,exams:0,score:sustained?average(last):0,gain:sustained?Math.max(0,average(last)-average(first)):0};
  }
  const qualifying = evidence.exams.filter(row=>row.score>=criteria.score);
  const distinctDays = new Set(qualifying.map(row=>row.date)).size;
  const scores = evidence.exams.map(row=>row.score);
  return {days:evidence.days,exams:Math.min(qualifying.length,distinctDays),
    score:qualifying.length ? Math.min(...qualifying.map(row=>row.score)) : 0,
    gain:Math.max(0,(scores.at(-1) || 0)-(scores[0] || 0))};
}

function view(owner,user,role,now=Date.now()) {
  if (!['student','teacher'].includes(role)) return [];
  const evidence = role==='teacher' ? teacherEvidence(user,now) : studentEvidence(user,now);
  return Object.entries(settings(owner).rules).filter(([,row])=>row.role===role).map(([id,row])=>{
    const metrics = role==='teacher' ? evidence : studentMetrics(evidence,row.criteria);
    const award = user.educationRewards22?.[id] || null;
    const eligible = row.enabled && row.claimed<row.maxClaims && Object.entries(row.criteria)
      .every(([key,threshold])=>metrics[key]>=threshold);
    return {id,kind:row.kind,value:row.value,criteria:row.criteria,metrics,available:row.enabled && row.claimed<row.maxClaims,
      status:award?'claimed':eligible?'eligible':'locked',award};
  });
}

function redeem(owner,user,role,id,now=Date.now()) {
  const row = view(owner,user,role,now).find(item=>item.id===id && item.status==='eligible');
  if (!row) return null;
  const state = settings(owner);
  state.rules[id].claimed++;
  const award = {role,kind:row.kind,value:row.value,at:new Date(now).toISOString()};
  let subscription = user.subscriptions22;
  if (row.kind==='days') {
    subscription = applyGrant(user,role,'grant',row.value,now);
    subscription.history.at(-1).source = 'achievement';
    award.expiresAt = subscription.grants[role].expiresAt;
  } else award.code = codeFor();
  return {owner:{...owner,subscriptionRewards22:state},user:{...user,subscriptions22:subscription,
    educationRewards22:{...user.educationRewards22,[id]:award}}};
}

function discount(user,role,code) {
  return Object.entries(user.educationRewards22 || {}).find(([,award])=>
    award.role===role && award.kind==='percent' && award.code===code && !award.orderId);
}

function install(app,{auth,route,write,read,role,ownerEmail}) {
  const endpoint = '/api/account/subscription/rewards';
  app.get(endpoint,auth,route(async(req,res)=>{
    if (!isSandbox()) return res.status(404).json({code:'SANDBOX_DISABLED'});
    const {email,user} = req.account, owner = await read(ownerEmail());
    res.json({items:view(owner,user,role(email,user))});
  }));
  app.post(endpoint,auth,route(async(req,res)=>{
    if (!isSandbox()) return res.status(404).json({code:'SANDBOX_DISABLED'});
    if (req.body?.profileId!==req.account.profileId) return res.status(409).json({code:'PROFILE_CHANGED'});
    const {email} = req.account, ownerKey = ownerEmail();
    await write(res,null,async({users,put},reply)=>{
      const user = users[email],owner = users[ownerKey], actual = role(email,user);
      const redeemed = owner && redeem(owner,user,actual,req.body?.id);
      if (!redeemed) return reply.status(409).json({code:'REWARD_UNAVAILABLE'});
      await put(ownerKey,redeemed.owner);
      await put(email,redeemed.user);
      reply.json({items:view(redeemed.owner,redeemed.user,actual)});
    });
  }));
}

module.exports = {settings,edit,view,redeem,discount,codeReserved,profileKey,install};
