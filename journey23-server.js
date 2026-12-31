'use strict';
const {dateInBishkek}=require('./dashboard18-server');

function dailySections(user,history,today=dateInBishkek()){
  const done=new Set();
  function mark(parts,unanswered){
    // A legacy summary may have only a global skip count. Count a section only
    // when at least one response there is certain.
    for(const item of parts||[]){
      const attempted=item.answered ?? Math.max(item.correct||0,item.total-(unanswered??item.total));
      if(attempted>0)done.add(item.id||item.section);
    }
  }
  for(const row of history){
    const day=row.completedAt?dateInBishkek(Date.parse(row.completedAt)):row.day;
    if(day===today)mark(row.breakdown,row.unanswered);
  }
  for(const row of user.assessment17?.history||[]){
    if(Number.isFinite(Date.parse(row.date))&&dateInBishkek(Date.parse(row.date))===today)mark(row.breakdown);
  }
  for(const group of Object.values(user.learning20?.progress||{})){
    for(const [topic,stat] of Object.entries(group)){
      if(Number.isFinite(Date.parse(stat.last))&&dateInBishkek(Date.parse(stat.last))===today)
        done.add(require('./bank-server').byId[topic]?.sec);
    }
  }
  const challenge=user.challenge23?.last;
  if(challenge?.date && dateInBishkek(challenge.date)===today)
    challenge.questions.forEach((q,i)=>{if(Number.isInteger(challenge.answers[i]))done.add(q.sec)});
  const daily=user.dailyChallenge18?.[today];
  if(daily?.result)daily.questions?.forEach((q,i)=>{if(Number.isInteger(daily.result.choices?.[i]))done.add(q.sec)});
  return [...done].filter(sec=>/^[ABCDE]$/.test(sec));
}

function studyDays(user){
  const days=new Set([...Object.keys(user.learning20?.days||{}),...(user.challenge23?.days||[])]);
  const record=date=>{if(Number.isFinite(Date.parse(date)))days.add(dateInBishkek(Date.parse(date)))};
  for(const row of user.subjectResults16||[])record(row.date);
  for(const group of Object.values(user.learning20?.progress||{}))
    for(const stat of Object.values(group))record(stat.last);
  return [...days].sort().slice(-7);
}

function install(app,{auth,route,write,role,bad,limit,resultHistory}){
  const path='/api/account/journey23';
  const allowed=(email,user)=>user?.verified&&role(email,user)==='student';
  app.get(path,auth,(req,res)=>{
    const {email,user,profileId}=req.account;
    if(!allowed(email,user))return res.sendStatus(403);
    res.set('Cache-Control','no-store').json({profileId,goal:user.journey23||{},studyDays:studyDays(user),today:dailySections(user,resultHistory(user)),
      courses:(user.subjectResults16||[]).slice(-20).map(({subject,date,correct,total})=>({subject,date,correct,total}))});
  });
  app.post(path,auth,limit,route(async(req,res)=>{
    const {email,profileId}=req.account;
    if(req.body?.profileId!==profileId)return bad(res,'Аккаунт өзгөргөн.',409);
    const {target,job,university,pace}=req.body;
    if(!Number.isInteger(target)||target<1||target>245||typeof job!=='string'||job.length>80||
       /[\x00-\x1f<>]/.test(job)||typeof university!=='string'||!/^[a-z0-9-]{0,40}$/.test(university)||
       ![3,5,7].includes(pace))return res.sendStatus(400);
    await write(res,email,async({users,put},reply)=>{
      const user=users[email];
      if(!allowed(email,user))return reply.status(403).json({code:'STUDENT_REQUIRED'});
      const goal={university,job:job.trim(),pace};
      await put(email,{...user,journey23:goal,profile16:{...user.profile16,target}});
      reply.json({target,goal});
    });
  }));
}
module.exports={install,dailySections,studyDays};
