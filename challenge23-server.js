'use strict';
const {randomUUID,randomInt}=require('node:crypto');
const {teacherRows}=require('./managed-question-bank17-server');
const {score}=require('./cup-server');
const tariff=require('./subscription-runtime-server');
const {advance}=require('./assessment17-model.cjs');
const {stateOf,tally}=require('./practice-exposure194-server');
const week=7*86400000;
const kinds=['math','logic','kyrgyz'];
const key='practiceQuestionsPerDay';
const match=(row,kind)=>String(row.id).startsWith('ort23-')&&(
  kind==='kyrgyz'?['C','E'].includes(row.sec):kind==='logic'?row.topic==='logic':row.sec==='B'&&row.topic!=='logic');
const projection=round=>({id:round.id,kind:round.kind,opponent:round.opponent,
  questions:round.questions.map(({question,options})=>({question,options}))});
const result=round=>({...projection(round),...score(round,{answers:round.answers}),review:round.questions.map((q,i)=>({
  answer:q.answer,choice:round.answers[i],explanation:q.explanation,topic:q.topic
}))});
function install(app,{auth,route,role,write,limit,find}){
  app.post('/api/account/challenge23',auth,limit,route(async(req,res)=>{
    const {profileId,email}=req.account;
    const {action,kind,id,invite,answers}=req.body||{};
    if(req.body?.profileId!==profileId)return res.status(409).json({code:'PROFILE_CHANGED'});
    if(!['start','finish','share'].includes(action)||invite!=null&&
      (action!=='start'||typeof invite!=='string'||!/^[-a-f0-9]{36}$/.test(invite)))return res.sendStatus(400);
    const shared=invite?await find(invite):null;
    if(invite&&(!shared||Date.now()-shared.date>week))return res.sendStatus(404);
    const history=action==='start'?await app.locals.ortManagedQuestionHistory():null;
    const config=action==='start'?await app.locals.ortTariffs?.snapshot():null;
    await write(res,email,async({users,put},reply)=>{
      const user=users[email];
      const fail=status=>reply.status(status).json({code:'CHALLENGE_UNAVAILABLE'});
      if(!user?.verified||role(email,user)!=='student')return fail(403);
      if(user.assessment17?.active&&!advance(user.assessment17.active,Date.now()).completed)return fail(409);
      const store=user.challenge23||{};
      if(action==='start'){
        const type=shared?.kind||kind;
        if(!kinds.includes(type))return fail(400);
        if(store.active&&store.active.kind===type&&store.active.invite===invite)return reply.json(projection(store.active));
        const language=shared?.language||(type==='kyrgyz'?'ky':user.profile16?.language==='ru'?'ru':'ky');
        const rows=teacherRows(history,language).filter(q=>match(q,type));
        const exposure=stateOf(user);
        const selected=shared?shared.ids.map(id=>rows.find(q=>q.id===id)):
          rows.map(q=>({q,seen:exposure.counts[q.canonicalId]||0,order:randomInt(1000000)}))
            .sort((a,b)=>a.seen-b.seen||a.order-b.order).slice(0,3).map(row=>row.q);
        if(selected.length!==3||selected.some(q=>!q))return fail(409);
        const plan=app.locals.ortTariffs?.plan(config,email,user);
        const updated=plan?tariff.spend(user,key,plan.limits[key],selected.length):user;
        if(!updated)return tariff.denied(reply,key);
        const active={id:randomUUID(),kind:type,language,invite,opponent:shared?.correct,
          questions:selected.map(({id,sec,question,options,answer,explanation,topic})=>({id,sec,question,options,answer,explanation,topic}))};
        await put(email,{...updated,questionExposure194:tally(exposure,selected.map(q=>q.canonicalId)),challenge23:{...store,active}});
        return reply.json(projection(active));
      }
      if(!id||typeof id!=='string')return fail(400);
      if(action==='share'){
        const last=store.last;
        if(!last||last.id!==id)return fail(409);
        const receipt={token:randomUUID(),date:Date.now(),kind:last.kind,language:last.language,
          correct:result(last).correct,ids:last.questions.map(q=>q.id)};
        const shares=[...(store.shares||[]).filter(r=>Date.now()-r.date<=week),receipt].slice(-20);
        await put(email,{...user,challenge23:{...store,shares}});
        return reply.json({token:receipt.token});
      }
      if(store.last?.id===id)return reply.json(result(store.last));
      const current=store.active;
      if(!current||current.id!==id)return fail(409);
      if(!Array.isArray(answers)||answers.length!==current.questions.length||
        answers.some((a,i)=>a!==null&&(!Number.isInteger(a)||a<0||a>=current.questions[i].options.length)))return fail(400);
      const last={...current,answers,date:Date.now()};
      const days=new Set(store.days||[]);
      if(answers.some(Number.isInteger))days.add(require('./dashboard18-server').dateInBishkek(last.date));
      await put(email,{...user,challenge23:{...store,active:null,last,days:[...days].slice(-7)}});
      reply.json(result(last));
    });
  }));
}
module.exports={install};
