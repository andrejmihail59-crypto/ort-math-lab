'use strict';

const tariff = require('./subscription-runtime-server');
const quality = require('./question-selection19');
const managed = require('./managed-question-bank17-server');
const bank = require('./bank-server');
const buildBank = require('./bank_core');
const token = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const languages = ['ky','ru'];
const levels = ['all','Жеңил','Орто','Кыйын','Өтө кыйын'];
const historyIndex = Object.fromEntries(languages.map(language=>{
  const rows = language==='ky'?bank.all:bank.russian;
  return [language, {canonical:new Map(rows.map(row=>[quality.canonical(row),row])),
    id:new Map(rows.map(row=>[String(row.id),row]))}];
}));
const stateOf = user => user.questionExposure194 || {revision:0, counts:{}, receipts:[]};
const summaryOf = state => ({revision:state.revision,counts:state.counts,recent:state.recent || []});

function tally(state, ids, receipt) {
  const counts = {...state.counts};
  for (const id of new Set(ids)) counts[id]=(Object.hasOwn(counts,id)?counts[id]:0) + 1;
  return {...state,counts,recent:[...new Set(ids)],revision:state.revision+1,
    receipts:receipt ? [...state.receipts,receipt].slice(-256) : state.receipts};
}

function withFloor(state, floor, known) {
  const counts={...state.counts};
  for (const [id, count] of Object.entries(floor || {})) {
    if (known.has(id) && Number.isInteger(count) && count>0 && count<=10)
      counts[id]=Math.max(count,Object.hasOwn(counts,id)?counts[id]:0);
  }
  return {...state,counts};
}

const okEvent = event => event && typeof event.id==='string' && token.test(event.id) &&
  Array.isArray(event.ids) && event.ids.length>0 && event.ids.length<=150 &&
  event.ids.every(id=>typeof id==='string' && id.length<=180);

function install(app,{auth,route,write,bad}) {
  const path='/api/account/question-exposure';
  app.get(path,auth,(req,res)=>res.json(summaryOf(stateOf(req.account.user))));
  app.post(path,auth,route(async(req,res)=>{
    const {action,profileId,id,language,level,full,count,section='',topic='',events=[],legacy} = req.body || {};
    if (profileId!==req.account.profileId) return bad(res,'Аккаунт өзгөргөн.',409);
    if (legacy && (typeof legacy!=='object' || Array.isArray(legacy) || Object.keys(legacy).length>1500) ||
        !Array.isArray(events) || events.length>20 || !events.every(okEvent)) return bad(res,'Маалымат жараксыз.');
    if (action!=='record' && (action!=='build' || typeof id!=='string' || !token.test(id) ||
        !languages.includes(language) || !levels.includes(level) ||
        typeof full!=='boolean' || !Number.isInteger(count) || count<1 || (count>25 && count!==30) || (full && count!==30) ||
        !['','A','B','C','D','E'].includes(section) || typeof topic!=='string' || (topic && !/^[\w-]{1,100}$/u.test(topic)) ||
        (full && (section || topic)))) return bad(res,'Маалымат жараксыз.');
    const kind = req.body.kind ?? (full ? 'full' : topic ? 'practice' : 'short');
    if (action==='build' && (!['short','practice','full'].includes(kind) || (kind==='full')!==full || kind==='short' && topic)) return bad(res,'Маалымат жараксыз.');
    const config = action==='build' ? await app.locals.ortTariffs?.snapshot() : null;
    const history=await app.locals.ortManagedQuestionHistory();
    const pool=action==='build'?managed.teacherRows(history,language):[];
    const known=legacy || events.length ? new Set([...bank.all,...bank.russian,
      ...languages.flatMap(code=>managed.teacherRows(history,code))].map(quality.canonical)) : new Set();
    const {email}=req.account;
    await write(res,email,async({users,put},reply)=>{
      const user=users[email];
      let account = user;
      const original=stateOf(user);
      let state=withFloor(original,legacy,known);
      for (const event of events) {
        if (!state.receipts.some(row=>row.id===event.id)) state=tally(state,event.ids.filter(key=>known.has(key)),{id:event.id});
      }
      const persist=async()=>{
        if (state.revision===original.revision) state={...state,revision:state.revision+1};
        await put(email,{...account,questionExposure194:state});
      };
      if (action==='record') {
        await persist();
        return reply.json(summaryOf(state));
      }

      const prior=state.receipts.find(row=>row.id===id);
      let items;
      if (prior) {
        if (prior.language!==language || !prior.keys || (prior.section || '')!==section || (prior.topic || '')!==topic ||
            prior.keys.length!==(section || topic ? count : count*5) ||
            (prior.kind && (prior.kind!==kind || prior.level!==level || prior.full!==full)))
          return bad(reply,'Маалымат жараксыз.',409);
        const indexed=new Map(pool.map(row=>[String(row.id),row]));
        items=prior.keys.map(key=>indexed.get(key));
        if (items.some(row=>!row)) return bad(reply,'Тесттин суроолору жаңырды.',409);
      } else {
        const plan = app.locals.ortTariffs?.plan(config,email,user);
        if (plan?.role==='student' && full && !plan.features.includes('fullMock')) return tariff.denied(reply,'fullMock');
        const catalog = historyIndex[language];
        const rowById = new Map(pool.map(row=>[String(row.id),row]));
        const batches = state.receipts.filter(receipt=>receipt.language===language && receipt.keys).slice(-3)
          .map(receipt=>receipt.keys.map(key=>rowById.get(key) || catalog.id.get(key)).filter(Boolean).map(quality.canonical));
        if ((state.recent || []).some(key=>!batches.at(-1)?.includes(key))) batches.push(state.recent);
        const recent = quality.recentPractice(batches);
        const rotationHistory = Object.keys(state.counts).map(key=>catalog.canonical.get(key)).filter(Boolean);
        const preferences={language,level,section,topic,exposures:state.counts,seen:recent,rotationHistory,
          targetLevel:!full && level==='all' ? quality.mathReadiness(user.results) : undefined};
        const scoped=Boolean(section || topic);
        const result=scoped ? {selected:quality.scoped(pool,count,preferences)} : quality.mock(pool,count,{...preferences,full});
        const selected=result.selected;
        const available=result.available || [selected.length];
        if (selected.length!==(scoped?count:count*5)) {
          const max=full ? Math.min(25,...available.filter((_value,index)=>index!==3)) : Math.min(count-1,...available);
          let shorter=0;
          for (let size=max; size>=1; size--) {
            if (scoped ? quality.scoped(pool,size,preferences).length===size : quality.mock(pool,size,preferences).selected.length===size*5) {
              shorter=size;
              break;
            }
          }
          if (legacy || events.length) await persist();
          return reply.json({...summaryOf(state),available,shorter,items:[]});
        }
        if (plan?.role==='student' && !full) {
          const key = kind==='practice' ? 'practiceQuestionsPerDay' : 'shortTestsPerDay';
          account = tariff.spend(user,key,plan.limits[key],kind==='practice' ? selected.length : 1);
          if (!account) return tariff.denied(reply,key);
        }
        items=selected;
        state=tally(state,items.map(quality.canonical),{id,language,section,topic,kind,level,full,keys:items.map(row=>String(row.id))});
      }
      if (state.revision!==original.revision || legacy) await persist();
      const snapshot=buildBank({ORT_BANK_V7:items.map(row=>({...row,topic:row.topicId})),ORT_TOPICS:bank.topics}).all;
      reply.json({...summaryOf(state),items:snapshot});
    });
  }));
}

module.exports = { install,stateOf,tally };
