'use strict';

const {test} = require('node:test');
const assert = require('node:assert/strict');
const {randomUUID,createHmac} = require('node:crypto');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const express = require('express');
const register = require('../account-server');
const firebase = require('../firebase-server');
const catalog = require('../subscription-catalog-server');
const {confirmEvent} = require('../subscription-billing-server');
const {spend,isSandbox} = require('../subscription-runtime-server');

test('quota periods use Bishkek days and sandbox orders never grant access outside the sandbox', () => {
  const before = Date.parse('2027-01-04T17:59:59Z'), after = before+1000;
  const user = spend({},'shortTestsPerDay',1,1,before);
  assert.equal(spend(user,'shortTestsPerDay',1,1,before),null);
  assert(spend(user,'shortTestsPerDay',1,1,after));
  const paid = {testOrders22:[{state:'paid',plan:'studentPremium',days:30,settledAt:new Date(before).toISOString()}]};
  assert.equal(catalog.access(catalog.settings(),paid,'student',after).plan,'studentFree');
  assert.equal(catalog.access(catalog.settings(),paid,'student',after,true).plan,'studentPremium');
});

test('sandbox event signature binds provider, amount and order', () => {
  const order = {id:randomUUID(),provider:'finik',total:299,proofKey:'only-a-test-fixture'};
  const event = {id:order.id,provider:order.provider,currency:'KGS',total:order.total,outcome:'paid'};
  const signature = createHmac('sha256',order.proofKey).update(JSON.stringify(event)).digest();
  assert(confirmEvent(order,event,signature));
  assert(!confirmEvent(order,{...event,total:1},signature));
  assert(!confirmEvent(order,{...event,provider:'freedomPay'},signature));
});

test('sandbox orders, one-time offers, promotions and teaching quotas through real routes', async t=>{
  const root = await fs.mkdtemp(path.join(os.tmpdir(),'agartuu-runtime22-'));
  delete process.env.DATABASE_URL;
  delete process.env.RENDER;
  process.env.AGARTUU_BILLING_TEST = '1';
  process.env.ORT_DATA_DIR = root;
  const owner = 'owner@example.invalid', teacher = 'teacher@example.invalid', old = 'legacy@example.invalid';
  const pupil = 'new@example.invalid', newer = 'other@example.invalid';
  process.env.ORT_ADMIN_EMAIL = owner;
  process.env.ORT_ADMIN_UID = owner;
  const results = [{id:'old-score',mode:'exam',score:185,correct:10,total:12}];
  const entry = (email,extra)=>({firebaseUid:email,verified:true,...extra});
  const file = path.join(root,'accounts.json');
  const progress = Object.fromEntries([1,2,4,5].map((correct,index)=>[
    new Date(Date.now()-(5-index)*864e5).toISOString().slice(0,10),{result:{correct}}
  ]));
  await fs.writeFile(file,JSON.stringify({
    [owner]:entry(owner,{adminGranted:true}),
    [teacher]:entry(teacher,{role:'teacher'}),
    [old]:entry(old,{profile16:{name:'Айжан'},results,dailyChallenge18:progress})
  }));
  t.mock.method(firebase,'verify',async email=>({email,sub:email,exp:Date.now()/1000+3600}));
  const app = express();
  register(app,express);
  const server = await new Promise(resolve=>{const s=app.listen(0,'127.0.0.1',()=>resolve(s));});
  t.after(async()=>{
    await new Promise(resolve=>server.close(resolve));
    await fs.rm(root,{recursive:true,force:true});
  });
  const base = 'http://127.0.0.1:'+server.address().port;
  async function req(route,session,body) {
    const response = await fetch(base+'/api/account/'+route,{
      method:body?'POST':'GET',headers:{...(body && {'Content-Type':'application/json'}),...(session && {Cookie:session.cookie})},
      body:body ? JSON.stringify({...body,profileId:session?.profileId}) : undefined
    });
    return {status:response.status,cookie:response.headers.get('set-cookie')?.split(';')[0],value:await response.json()};
  }
  const login = async email=>{
    const response = await req('firebase',null,{idToken:email});
    assert.equal(response.status,200);
    return {cookie:response.cookie,profileId:response.value.profileId};
  };
  const [admin,staff,legacy,student,other] = await Promise.all([owner,teacher,old,pupil,newer].map(login));
  assert(isSandbox());
  assert.equal((await req('subscription/orders')).status,401);
  assert.equal((await req('subscription',legacy)).value.welcome,null);
  assert.deepEqual((await req('subscription',student)).value.welcome,{role:'student',days:3});

  const startTopic = (session,mode,questions,requestId=randomUUID()) =>
    req('subscription/topic-start',session,{mode,questions,requestId});
  const receipt = randomUUID();
  assert.equal((await startTopic(legacy,'test',5,receipt)).status,200);
  assert.equal((await startTopic(legacy,'test',5,receipt)).status,200);
  assert.equal((await startTopic(legacy,'test',5)).status,200);
  assert.equal((await startTopic(legacy,'test',5)).value.code,'TARIFF_LIMIT');
  const build = (kind,count,id=randomUUID()) => req('question-exposure',legacy,
    {id,action:'build',language:'ky',level:'all',full:false,section:'B',kind,count});
  for (const kind of ['short','practice']) {
    const id=randomUUID(), size=kind==='short'?5:7;
    const attempts=await Promise.all([build(kind,size,id),build(kind,size,id)]);
    assert.equal(attempts[0].value.items.length,size);
    assert.deepEqual(attempts[0].value.items,attempts[1].value.items);
    assert.equal((await build(kind,size-1,id)).status,409);
    assert.equal((await build(kind==='short'?'practice':'short',size,id)).status,409);
    assert.equal((await build(kind,size)).value.items.length,size);
    assert.equal((await build(kind,5)).value.code,'TARIFF_LIMIT');
  }

  const group = name=>req('classroom',staff,{action:'create',name});
  assert.equal((await group('First group')).status,200);
  assert.equal((await group('Second group')).value.limit,'activeGroups');
  const {id,code} = (await req('classroom',staff)).value.groups[0];
  assert.equal((await req('classroom',legacy,{action:'join',code,alias:'Айжан',consent:true})).status,200);
  const createTask = n=>req('classroom',staff,{action:'assignment-create',id,title:'Task '+n,instructions:'Exercise'});
  for (let i=0;i<3;i++) assert.equal((await createTask(i)).status,200);
  assert.equal((await createTask(3)).value.limit,'assignmentsPerWeek');
  const task = (await req('classroom',legacy)).value.groups[0].assignments[0].id;
  assert.equal((await req('classroom',legacy,{action:'assignment-submit',id,task,answer:'Ответ'})).status,200);
  const questions = Array.from({length:16},(_,i)=>({question:'Example '+i,options:['a','b','c','d'],answer:0}));
  assert.equal((await req('tests',staff,{name:'Long',seconds:30,questions})).value.limit,'questionsPerTest');
  const binary = {kind:'boolean',question:'3 × 3 = 9?',options:['Верно','Неверно'],answer:0};
  const binaryTest = (await req('tests',staff,{name:'Binary and standard',seconds:30,questions:[binary,questions[0]]})).value.test;
  assert.equal(binaryTest.questions[0].kind,'boolean');
  const published = await req('tests/publish',staff,{id:binaryTest.id});
  const shareId = published.value.shareId;
  const attempt = await req('online-test/start',legacy,{shareId});
  assert.equal(attempt.value.questions[0].options.length,2);
  assert.equal(attempt.value.questions[0].answer,undefined);
  assert.equal((await req('online-test/submit',legacy,{shareId,answers:[2,0]})).status,400);
  assert.equal((await req('online-test/submit',legacy,{shareId,answers:[0,0]})).value.result.correct,2);
  for (let i=0;i<2;i++) assert.equal((await req('tests',staff,{name:'Test '+i,seconds:30,questions:questions.slice(0,2)})).status,200);
  assert.equal((await req('tests',staff,{name:'Fourth',seconds:30,questions:questions.slice(0,2)})).value.limit,'authorTestsPerMonth');
  for (let i=0;i<5;i++) {
    const tournament = await app.locals.ortNewTournament(teacher,10,async(_client,limit)=>assert.equal(limit,15));
    assert(tournament.persisted);
  }
  assert.equal((await app.locals.ortNewTournament(teacher,10,()=>assert.fail())).limit,'tournamentsPerMonth');

  const welcome = await Promise.all([req('subscription/welcome',student,{}),req('subscription/welcome',student,{})]);
  assert.deepEqual(welcome.map(row=>row.status).sort(),[200,409]);
  assert.equal((await req('subscription',student)).value.plan,'studentPremium');
  assert.equal((await req('admin/users/'+other.profileId,admin,{confirmation:'ЫРАСТАЙМ',action:'grant'})).status,200);
  assert.deepEqual((await req('subscription',other)).value.welcome,{role:'teacher',days:7});
  assert.equal((await req('subscription/welcome',other,{})).value.days,7);
  assert.equal((await req('subscription',other)).value.plan,'teacherPro');

  const promotion = {code:'STUDY25',kind:'percent',value:25,role:'student',maxUses:1,active:true};
  const update = {promotion,revision:0,confirmation:'ЫРАСТАЙМ'};
  assert.equal((await req('admin/subscription-promotions',legacy,update)).status,403);
  assert.equal((await req('admin/subscription-promotions',admin,update)).status,200);
  const request = {offer:'studentPremium-30',revision:0,promo:'study25'};
  const quote = (await req('subscription/quote',legacy,request)).value;
  assert.deepEqual([quote.mode,quote.discount,quote.total],['sandbox',74,225]);
  const payload = {...request,provider:'finik',requestId:randomUUID(),promotionRevision:quote.promotionRevision,total:225};
  assert.equal((await req('subscription/orders',legacy,{...payload,total:1})).status,409);
  const finik = (await req('subscription/orders',legacy,payload)).value;
  assert.equal(finik.state,'pending');
  assert.equal(finik.proofKey,undefined);
  assert.equal((await req('subscription/orders',legacy,payload)).value.id,finik.id);
  assert.equal((await req('subscription',legacy)).value.plan,'studentFree');
  const qr = await fetch(base+'/api/account/subscription/orders/'+finik.id+'/test-qr',{headers:{Cookie:legacy.cookie}});
  assert.equal(qr.headers.get('content-type'),'image/png');
  const simulate = (session,id,outcome)=>req('subscription/orders/'+id+'/simulate',session,{outcome});
  assert.equal((await simulate(student,finik.id,'paid')).status,404);
  const second = (await req('subscription/orders',student,{...payload,provider:'freedomPay',requestId:randomUUID()})).value;
  assert.equal(second.state,'pending');
  assert.equal((await simulate(legacy,finik.id,'paid')).value.state,'paid');
  assert.equal((await simulate(legacy,finik.id,'paid')).value.state,'paid');
  assert.equal((await simulate(student,second.id,'paid')).value.code,'PROMO_UNAVAILABLE');
  assert.equal((await req('subscription',legacy)).value.plan,'studentPremium');
  assert.equal((await simulate(legacy,finik.id,'refunded')).value.state,'refunded');
  assert.equal((await req('subscription',legacy)).value.plan,'studentFree');
  assert.equal((await simulate(student,second.id,'paid')).value.state,'paid');
  assert.equal((await simulate(student,second.id,'declined')).value.code,'ORDER_STATE');
  const available = (await req('subscription/rewards',legacy)).value.items;
  assert.equal(available.find(row=>row.id==='student-progress').status,'eligible');
  assert.equal(available.find(row=>row.id==='student-elite').status,'locked');
  const configure = {confirmation:'ЫРАСТАЙМ',revision:0,id:'student-progress',
    rule:{criteria:{days:4,exams:0,score:60,gain:20},maxClaims:1,value:15,enabled:true}};
  assert.equal((await req('admin/subscription-rewards',legacy,configure)).status,403);
  assert.equal((await req('admin/subscription-rewards',admin,configure)).status,200);
  assert.equal((await req('admin/subscription-rewards',admin,configure)).status,409);
  const badge = {id:'student-progress'};
  const claims = await Promise.all([req('subscription/rewards',legacy,badge),req('subscription/rewards',legacy,badge)]);
  assert.deepEqual(claims.map(row=>row.status).sort(),[200,409]);
  const award = claims.find(row=>row.status===200).value.items.find(row=>row.id===badge.id).award;
  const earnedCode = {...request,promo:award.code};
  assert.equal((await req('subscription/quote',student,earnedCode)).status,400);
  const earnedQuote = (await req('subscription/quote',legacy,earnedCode)).value;
  assert.equal(earnedQuote.discount,44);
  const rewardOrder = (await req('subscription/orders',legacy,{...payload,...earnedCode,requestId:randomUUID(),total:earnedQuote.total})).value;
  const rewardAgain = (await req('subscription/orders',legacy,{...payload,...earnedCode,requestId:randomUUID(),total:earnedQuote.total})).value;
  assert.equal((await simulate(legacy,rewardOrder.id,'paid')).value.state,'paid');
  assert.equal((await simulate(legacy,rewardAgain.id,'paid')).value.code,'PROMO_UNAVAILABLE');
  assert.equal((await simulate(legacy,rewardOrder.id,'refunded')).value.state,'refunded');
  assert.equal((await simulate(legacy,rewardAgain.id,'paid')).value.state,'paid');
  const gift = await req('admin/users/'+legacy.profileId+'/subscription',admin,
    {confirmation:'ЫРАСТАЙМ',role:'student',action:'grant',days:10,reason:'Gift fixture',source:'gift',revision:0});
  assert.equal(gift.value.plan,'studentPremium');
  const saved = JSON.parse(await fs.readFile(file,'utf8'));
  assert.deepEqual(saved[old].results,results);
  assert.equal(saved[old].subscriptions22.history.at(-1).source,'gift');

  process.env.RENDER = 'true';
  process.env.RENDER_EXTERNAL_HOSTNAME = 'production.example.invalid';
  assert.equal(isSandbox(),false);
  assert.equal((await req('subscription/orders',legacy)).status,404);
  delete process.env.RENDER;
  delete process.env.RENDER_EXTERNAL_HOSTNAME;
});
