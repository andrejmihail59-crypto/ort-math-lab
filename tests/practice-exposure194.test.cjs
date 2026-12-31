'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');
const test = require('node:test');
const { randomUUID } = require('node:crypto');
const express = require('express');
const quality = require('../question-selection19');
const fixture = require('../ort194-rotation');
const { inspect } = require('../question-audit-server');
const account = require('../account-server');
const firebase = require('../firebase-server');

test('familiarity is ranked by count, then recency, without admitting symbolic clones', () => {
  const a={id:'common',sec:'A',question:'x < −2',columns:['1/x','−1/2'],templateFamilyId:'first'};
  const b={id:'variant',sec:'A',question:'t < −3',columns:['1/t','−1/3'],templateFamilyId:'second'};
  const c={id:'different',sec:'A',question:'Length units',columns:['2 m','20 cm']};
  const d={id:'another',sec:'A',question:'Angle comparison',columns:['45°','90°'],domain:'geometry'};
  assert(quality.conflicts(a,[b]));
  assert.deepEqual(quality.select([a,b,c,d],3,{exposures:{common:6,different:1},geometryLimit:0}).map(row=>row.id),
    ['variant','another','different']);
  assert.deepEqual(quality.select([a,c],1,{exposures:{common:2,different:2},seen:['different']}).map(row=>row.id),['common']);
});

test('the rotation batch is bilingual, original, and independently checked in mathematics', () => {
  const expectedA=[2,3,1,0,1,0,2,0,1,0,3,2,2,0,0,2,1,0];
  for (const [language,rows] of Object.entries(fixture)) {
    assert.equal(rows.length,35);
    assert.deepEqual(inspect(rows,language).findings,[]);
    assert.deepEqual(rows.filter(row=>row.sec==='A').map(row=>row.answer),expectedA);
    assert.deepEqual(rows.filter(row=>row.sec==='B').map(row=>row.options[row.answer]),['8/3','8','9']);
    assert.equal(rows.filter(row=>row.sec==='D').length,10);
    for(const [index,row] of rows.entries()) assert(!quality.conflicts(row,rows.slice(0,index)),row.id);
  }
  assert.deepEqual(fixture.ky.map(quality.canonical),fixture.ru.map(quality.canonical));
});

test('ten consecutive real builds retain per-account counts, sync across devices and replay only once',async t=>{
  const root=await fs.mkdtemp(path.join(os.tmpdir(),'agartuu-rotation-'));
  delete process.env.DATABASE_URL;
  delete process.env.RENDER;
  process.env.ORT_DATA_DIR=root;
  t.mock.method(firebase,'verify',async email=>({email,sub:'uid:'+email,exp:Date.now()/1000+3600}));
  const app=express();
  account(app,express);
  const server=await new Promise(resolve=>{const server=app.listen(0,'127.0.0.1',()=>resolve(server));});
  t.after(async()=>{
    await new Promise(resolve=>server.close(resolve));
    await fs.rm(root,{recursive:true,force:true});
  });
  const base='http://127.0.0.1:'+server.address().port+'/api/account/';
  async function request(route,body,cookie) {
    const res=await fetch(base+route,{headers:{...(body && {'Content-Type':'application/json'}),...(cookie && {Cookie:cookie})},
      ...(body && {method:'POST',body:JSON.stringify(body)})});
    return {status:res.status,body:await res.json(),cookie:res.headers.get('set-cookie')?.split(';')[0]};
  }
  async function login(email) {
    const result=await request('firebase',{idToken:email});
    assert.equal(result.status,200);
    return {cookie:result.cookie,profileId:result.body.profileId};
  }
  for (const language of ['ky','ru']) {
    const lane=language+'@example.invalid';
    const first=await login(lane),second=await login(lane);
    const builds=[];
    const observed=new Set();
    let repeats=0, adjacent=0;
    for(let iteration=0;iteration<10;iteration++) {
      const device=iteration%2?second:first;
      const command={action:'build',id:randomUUID(),profileId:device.profileId,language,count:5,level:'all',full:false};
      const result=await request('question-exposure',command,device.cookie);
      assert.equal(result.status,200,JSON.stringify(result.body).slice(0,200));
      assert.equal(result.body.items.length,25);
      const previous=new Set(builds.at(-1)?.ids || []);
      const ids=result.body.items.map(quality.canonical);
      adjacent+=ids.filter(id=>previous.has(id)).length;
      repeats+=ids.filter(id=>observed.has(id)).length;
      ids.forEach(id=>observed.add(id));
      assert(result.body.items.every((row,i,array)=>!quality.testConflicts(row,array.slice(0,i))));
      builds.push({command,ids});
    }
    const state=await request('question-exposure',null,first.cookie);
    assert.equal(Object.values(state.body.counts).reduce((sum,count)=>sum+count,0),250);
    assert(repeats <= (language==='ky'?0:14), `Repeated questions: ${repeats}`);
    assert.equal(adjacent,0);
    // A specific legacy task can be absent from a random sample as the bank grows.
    // Its compatibility with saved histories is checked by the offline event below.
    const reciprocal=state.body.counts['ort192-inequality-reversal'] ?? 0;
    assert(reciprocal<=(language==='ky'?1:2));
    const replay=await request('question-exposure',builds[0].command,second.cookie);
    assert.deepEqual(replay.body.items.map(quality.canonical),builds[0].ids);
    assert.deepEqual(replay.body.counts,state.body.counts);
    const event={id:randomUUID(),ids:['ort192-inequality-reversal']};
    const offline={action:'record',profileId:first.profileId,events:[event],legacy:{'ort192-inequality-reversal':3}};
    assert.equal((await request('question-exposure',offline,first.cookie)).body.counts['ort192-inequality-reversal'],4);
    assert.equal((await request('question-exposure',offline,second.cookie)).body.counts['ort192-inequality-reversal'],4);
    t.diagnostic(`${language}: overall ${repeats}/250, adjacent ${adjacent}/225, reciprocal ${reciprocal}/10 tests`);
  }
  const owner=await login('parallel@example.invalid');
  const commands=Array.from({length:2},()=>({action:'build',id:randomUUID(),profileId:owner.profileId,language:'ky',count:5,level:'all',full:false}));
  const pair=await Promise.all(commands.map(command=>request('question-exposure',command,owner.cookie)));
  assert(pair.every(row=>row.status===200));
  const ids=pair.flatMap(row=>row.body.items.map(quality.canonical));
  assert.equal(new Set(ids).size,50);
  const other=await login('other@example.invalid');
  assert.deepEqual((await request('question-exposure',null,other.cookie)).body.counts,{});
  assert.equal((await request('question-exposure',commands[0],other.cookie)).status,409);
  assert.equal((await request('question-exposure')).status,401);
});
