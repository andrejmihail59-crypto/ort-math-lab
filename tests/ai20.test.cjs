'use strict';

const assert = require('node:assert/strict');
const {test} = require('node:test');
const express = require('express');
const {providerFor,maxOutput} = require('../ai20-provider.cjs');
const {install,environmentPolicy,budgetAttempt} = require('../ai20-server');
const checked = require('./fixtures/assessment17.cjs')();
const {createAttempt,result} = require('../assessment17-model.cjs');

const env = {ORT_ADMIN_EMAIL:'owner@example.invalid',OPENAI_API_KEY:'fixture-only',OPENAI_MODEL:'test-model',
  AI_TUTOR_ENABLED:'on', AI_DAILY_REQUEST_LIMIT:'2', AI_MONTHLY_BUDGET_LIMIT:'.1',AI_DAILY_BUDGET_LIMIT:'.03',
  AI_INPUT_USD_PER_MILLION:'2',AI_OUTPUT_USD_PER_MILLION:'2',AI_ADULT_SAFETY_REVIEW:'approved'};

test('AI budget authorization is default off and respects each durable ceiling',()=>{
  assert.equal(environmentPolicy({}).ready,false);
  assert.equal(environmentPolicy({...env,AI_ADULT_SAFETY_REVIEW:''}).ready,false);
  assert.equal(environmentPolicy(env).ready,true);
  const settings={daily:1,day:15,month:20};
  const request={profile:'learner',day:'2026-12-13',cost:8,id:'id'};
  const first=budgetAttempt(null,settings,request);
  assert.equal(first.spent,8);
  assert.equal(budgetAttempt(first,settings,request),null);
  assert.equal(budgetAttempt(first,settings,{...request,profile:'peer'}),null);
  const next=budgetAttempt(first,settings,{...request,day:'2026-12-14',id:'next'});
  assert.equal(next.spent,16);
  assert.equal(budgetAttempt(next,settings,{...request,day:'2026-12-15'}),null);
});

test('Responses adapter moderates input and output, disables provider storage and fails closed', async()=>{
  const calls=[];
  const mock=async(url,options)=>{
    const body=JSON.parse(options.body);
    calls.push({url,body,options});
    if(url.endsWith('moderations'))return Response.json({results:[{flagged:false}]});
    return Response.json({status:'completed',output:[{role:'assistant',type:'message',content:[{type:'output_text',text:'Fixture only'}]}]});
  };
  const provider=providerFor({key:'server fixture',fetcher:mock});
  const args={model:'test-model',instructions:'Education only',conversation:[],message:'Explain halves'};
  assert.equal((await provider.generate(args)).text,'Fixture only');
  assert.deepEqual(calls.map(row=>row.url.split('/').at(-1)),['moderations','responses','moderations']);
  assert.equal(calls[1].body.store,false);
  assert.equal(calls[1].body.max_output_tokens,maxOutput);
  assert.equal(calls[1].options.headers.Authorization,'Bearer server fixture');
  await assert.rejects(provider.generate({...args,message:'email test@example.invalid'}),/INPUT/);
  assert.equal(calls.length,3);
  const blocked=providerFor({key:'fixture',fetcher:async()=>Response.json({results:[{flagged:true}]})});
  await assert.rejects(blocked.generate(args),/INPUT/);
  let checkedOutput=false;
  const outputBlocked=providerFor({key:'fixture',fetcher:async url=>{
    if(url.endsWith('responses')){checkedOutput=true;return Response.json({
      output:[{role:'assistant',type:'message',content:[{type:'output_text',text:'Fixture output'}]}]});}
    return Response.json({results:[{flagged:checkedOutput}]});
  }});
  await assert.rejects(outputBlocked.generate(args),/OUTPUT/);
});

test('AI account API gates age, consent, exam sessions, feedback and admin data', async t=>{
  const owner='owner@example.invalid',learner='student@example.invalid',peer='peer@example.invalid';
  const ids={[owner]:'1'.repeat(32),[learner]:'2'.repeat(32),[peer]:'3'.repeat(32)};
  const users={[owner]:{ai20Control:{enabled:true,adults:{[ids[learner]]:true}}},[learner]:{},[peer]:{}};
  const app=express();
  app.use(express.json());
  app.locals.ortManagedQuestionHistory=async()=>null;
  const route=job=>(req,res,next)=>Promise.resolve(job(req,res)).catch(next);
  const auth=(req,res,next)=>{
    const email=req.get('X-Fixture-Account');
    if(!users[email])return res.sendStatus(401);
    req.account={email,profileId:ids[email],user:users[email]};next();
  };
  const store=async(email,work)=>work({users:{[email]:users[email]},put:async(id,row)=>{users[id]=row;}});
  let calls=0;
  let lastPrompt;
  install(app,{auth,route,store,write:(res,email,job)=>store(email,context=>job(context,res)),
    read:async email=>users[email],directory:async()=>Object.entries(users),profileId:email=>ids[email],
    role:email=>email===owner?'admin':'student',bad:(res,message,status=400)=>res.status(status).json({message}),
    archive:{find:async()=>null},env,provider:{generate:async options=>{
      calls++;lastPrompt=options.message;
      return {text:'Local fixture, no OpenAI request.',usage:{input_tokens:100,output_tokens:30}};
    }}});
  const server=app.listen(0,'127.0.0.1');
  t.after(()=>new Promise(resolve=>server.close(resolve)));
  await new Promise(resolve=>server.once('listening',resolve));
  const base='http://127.0.0.1:'+server.address().port+'/api/account/';
  const request=(path,email,body)=>fetch(base+path,{headers:{'X-Fixture-Account':email,'Content-Type':'application/json'},
    ...(body?{method:'POST',body:JSON.stringify({...body,profileId:ids[email]})}:{})});
  const chat={language:'ky',level:'simple',message:'Бөлчөк деген эмне?'};
  assert.equal((await request('ai20/chat',learner,chat)).status,403);
  assert.equal((await request('ai20/consent',peer,{accept:true,adult:true})).status,403);
  assert.equal((await request('admin/ai20',learner)).status,403);
  assert.equal((await request('ai20/consent',learner,{accept:true,adult:true})).status,200);
  const active=createAttempt(checked,'mathematics','ky',Date.now());
  assert(active);
  users[learner].assessment17={active};
  assert.equal((await request('ai20/chat',learner,chat)).status,403);
  delete users[learner].assessment17;
  assert.equal(calls,0);
  const success=await request('ai20/chat',learner,chat);
  assert.equal(success.status,200);
  assert.match(success.headers.get('cache-control'),/no-store/);
  const reply=await success.json();
  assert.match(reply.text,/fixture/);
  assert.equal((await request('ai20/feedback',peer,{id:reply.id,rating:'reported'})).status,404);
  assert.equal((await request('ai20/feedback',learner,{id:reply.id,rating:'reported'})).status,200);
  assert.equal(calls,1);
  const control=await request('admin/ai20',owner).then(row=>row.json());
  assert.equal(control.metrics.reported,1);
  assert.equal(control.enabled,true);
  assert(!JSON.stringify(control).includes(reply.text));
  const finished=result({...active,completed:Date.now(),answers:{}});
  users[learner].assessment17={last:finished};
  const question=finished.review[0];
  const context={source:'assessment',id:question.key,resultId:finished.id};
  users[owner].ai20Control.adults[ids[peer]]=true;
  assert.equal((await request('ai20/consent',peer,{accept:true,adult:true})).status,200);
  assert.equal((await request('ai20/chat',peer,{...chat,context})).status,404);
  assert.equal((await request('ai20/chat',learner,{...chat,context:{...context,answer:'UNTRUSTED'}})).status,200);
  assert(lastPrompt.includes(question.options[question.answer]));
  assert(!lastPrompt.includes('UNTRUSTED'));
  assert.equal((await request('ai20/chat',learner,chat)).status,429);
  assert.equal(calls,2);
  assert.equal((await request('ai20/consent',learner,{accept:false})).status,200);
  assert.equal((await request('ai20/chat',learner,chat)).status,403);
});
