'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const express = require('express');
const register = require('../account-server');
const firebase = require('../firebase-server');
const units = require('../school-program22-bank.cjs');
const {metadata,model} = require('../school-program22-server');

test('authored school paths cover all math grades and quarters plus reviewed first batches in two subjects',()=>{
  assert.equal(metadata().review,'provisional');
  assert.equal(units.length,52);
  for (const grade of metadata().grades) {
    const math=units.filter(row=>row.grade===grade && row.subject==='math');
    assert.deepEqual(math.map(row=>row.quarter),[1,2,3,4]);
    assert.equal(model('school',math[0].id,'final').rows.length,4);
  }
  const ids=new Set();
  for (const unit of units) {
    for (const field of [unit.title,unit.theory,unit.example]) assert(field.every(Boolean));
    for (const row of unit.questions) {
      assert(!ids.has(row.id));ids.add(row.id);
      assert.equal(row.options.length,4);
      assert(row.options[row.answer]);
      assert(row.explanation.every(Boolean));
    }
  }
  assert.equal(ids.size,104);
  assert.deepEqual(metadata().olympiads.map(set=>set.count),[4,4,4,4]);
});

test('school and Olympiad answers are private until finished, are durable and honor roles',async t=>{
  const dir=await fs.mkdtemp(path.join(os.tmpdir(),'agartuu-school-'));
  delete process.env.DATABASE_URL;
  process.env.ORT_DATA_DIR=dir;
  const accounts=path.join(dir,'accounts.json');
  const users={};
  for (const role of ['student','teacher','another']) users[role+'@example.invalid']={verified:true,role:role==='teacher'?'teacher':'student',firebaseUid:role};
  await fs.writeFile(accounts,JSON.stringify(users));
  t.mock.method(firebase,'verify',async token=>({email:token+'@example.invalid',sub:token,exp:Date.now()/1000+3600}));
  const app=express();register(app,express);
  const server=await new Promise(resolve=>{const s=app.listen(0,'127.0.0.1',()=>resolve(s));});
  t.after(async()=>{await new Promise(resolve=>server.close(resolve));await fs.rm(dir,{recursive:true,force:true});});
  async function call(url,session,body) {
    const res=await fetch('http://127.0.0.1:'+server.address().port+url,{
      method:body?'POST':'GET',headers:{...(session?.cookie && {Cookie:session.cookie}),...(body && {'Content-Type':'application/json'})},
      body:body?JSON.stringify({...body,...(session && {profileId:session.profileId})}):undefined
    });
    return {status:res.status,...await res.json(),cookie:res.headers.get('set-cookie')?.split(';')[0]};
  }
  const [student,teacher,other]=await Promise.all(['student','teacher','another'].map(idToken=>call('/api/account/firebase',null,{idToken})));
  const api='/api/account/school22';
  const publicLesson=await call('/api/school22/lesson/math-1-1');
  assert.equal(publicLesson.questions,undefined);
  assert.equal((await call(api+'/material/math-1-1',student)).status,403);
  assert.equal((await call(api+'/material/math-1-1?language=ru',teacher)).questions.length,2);
  const input={track:'school',action:'start',target:'math-1-1',mode:'practice',language:'ru'};
  const started=await call(api,student,input);
  assert.equal(started.status,200);
  assert.equal(started.exam.items[0].answer,undefined);
  await call(api,student,{action:'answer',track:'school',id:started.exam.id,index:0,choice:1});
  assert.deepEqual((await call(api,student)).active.school.answers,[1]);
  assert.equal((await call(api,other,{action:'finish',track:'school',id:started.exam.id})).status,404);
  const submitted=await call(api,student,{action:'finish',track:'school',id:started.exam.id});
  assert.equal(submitted.result.points,1);
  assert.equal(submitted.result.review[0].correct,1);
  const next=await call(api,student,{...input,track:'olympiad',target:'middle-logic'});
  assert(next.exam.endsAt>Date.now());
  assert.equal(next.exam.items.length,4);
  assert.equal((await call(api,student)).history.length,1);
  assert.equal(JSON.parse(await fs.readFile(accounts,'utf8'))['student@example.invalid'].schoolProgress22.history[0].id,started.exam.id);
});
