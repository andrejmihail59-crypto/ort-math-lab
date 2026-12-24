'use strict';

const assert = require('node:assert/strict');
const { test } = require('node:test');
const { importCandidate, validateForms } = require('../assessment-publication-server');
const { availableModes, createAttempt, project } = require('../assessment17-model.cjs');
const fixture = require('./fixtures/assessment17.cjs');

function candidate() {
  const questions = [], forms = [];
  for (const name of ['first','second']) {
    const form = { id:name,questionIds:[] };
    forms.push(form);
    for (const old of fixture().questions) {
      const id = name+'-'+old.id;
      const special = { A:{given:'Compare two values',rule:'Compare 9 and 8',steps:['Read both columns','Compare integers']},
        B:{given:'Synthetic values',rule:'Check the requested value',steps:['Read the values','Select the resulting value']},
        C:old.kind==='completion'?{filled:'A completed synthetic sentence'}:{},
        D:{evidence:[name+' '+old.languages.ky.passage]}, E:{rule:'Synthetic rule',example:'Synthetic example'} };
      const languages = Object.fromEntries(Object.entries(old.languages).map(([language,text])=>[language,{
        ...text,prompt:name+' '+text.prompt,
        ...(old.section==='D' && {passage:name+' '+text.passage}),
        solution:{reason:'Fixture reasoning',pitfall:'Fixture distraction',...special[old.section],
          ...(old.section!=='A' && old.section!=='B' && {options:text.options.map(value=>'Synthetic choice '+value)})}
      }]));
      questions.push({...old,id,assessment:false,scope:'main',origin:'original',languages,
        difficulty:Number(old.id.slice(1))<8?'hard':'medium'});
      form.questionIds.push(id);
    }
  }
  return {version:'private-candidate-test',purpose:'assessment-review',specificationYear:2026,questions,forms};
}

test('private publication validates two disjoint balanced forms and rotates exposure without exposing answers',()=>{
  const draft = candidate();
  assert.equal(importCandidate(draft),draft);
  const published = {...draft,questions:draft.questions.map(row=>({...row,assessment:true,status:'approved'}))};
  assert.deepEqual(availableModes(published),{mathematics:true,full:true});
  const first=createAttempt(published,'full','ky',1);
  const seen=first.parts.flatMap(part=>part.questions.map(row=>row.canonicalId));
  const next=createAttempt(published,'full','ru',2,seen,Object.fromEntries(seen.map(id=>[id,1])));
  assert.equal(next.parts.flatMap(part=>part.questions).filter(row=>seen.includes(row.canonicalId)).length,0);
  assert.equal(next.parts.reduce((sum,part)=>sum+part.minutes,0),215);
  assert.equal(next.parts.flatMap(part=>part.questions).length,150);
  assert(!Object.hasOwn(project(next,2).questions[0],'answer'));
  assert(!Object.hasOwn(project(next,2).questions[0],'solution'));
  assert.equal(new Set(next.parts[3].questions.slice(0,10).map(row=>row.passage)).size,1);
  assert.throws(()=>importCandidate({...draft,purpose:'fixture'}),/ASSESSMENT_FORMAT/);
  assert.throws(()=>importCandidate({...draft,version:'fixture'}),/ASSESSMENT_FORMAT/);
  assert.throws(()=>validateForms({...draft,forms:[draft.forms[0],{...draft.forms[1],questionIds:draft.forms[0].questionIds}]}),/ASSESSMENT_FORMS/);
  const malformed=structuredClone(draft);
  delete malformed.questions[0].languages.ky.solution;
  assert.throws(()=>importCandidate(malformed),/ASSESSMENT_REVIEW/);
});

test('private drafts cannot reuse questions that are already public',()=>{
  const draft=candidate();
  const clone=draft.questions.find(row=>row.section==='A');
  const existing=require('../bank-server').all.find(row=>row.sec==='A' && row.columns);
  clone.languages.ky.prompt=existing.question;
  clone.languages.ky.columns=existing.columns;
  assert.throws(()=>importCandidate(draft),/ASSESSMENT_PUBLIC/);
});

test('approved private variants publish atomically and archiving does not rewrite an active attempt',async t=>{
  const fs=require('node:fs/promises');
  const os=require('node:os');
  const path=require('node:path');
  const express=require('express');
  const review=require('../admin-review17-server');
  const root=await fs.mkdtemp(path.join(os.tmpdir(),'agartuu-publication-test-'));
  const bank=candidate();
  const owner='review-owner@example.invalid',student='review-student@example.invalid';
  const last=bank.questions.at(-1);
  Object.assign(process.env,{ ORT_DATA_DIR:root,ORT_ADMIN_EMAIL:owner,ORT_ADMIN_UID:owner });
  delete process.env.DATABASE_URL;
  delete process.env.RENDER;
  delete process.env.AGARTUU_ASSESSMENT_BANK_FILE;
  await fs.writeFile(path.join(root,'accounts.json'),JSON.stringify({
    [owner]:{firebaseUid:owner,verified:true,adminGranted:true,
      assessmentReview21:{candidate:bank,versions:[bank.version]},
      questionReviews17:Object.fromEntries(bank.questions.slice(0,-1).map(row=>[review.keyFor(bank,row.id),[{status:'approved'}]]))}
  }));
  require('../firebase-server').verify=async email=>({email,sub:email,exp:Math.floor(Date.now()/1000)+3600});
  const app=express();
  require('../account-server')(app,express);
  const server=await new Promise(resolve=>{
    const listener=app.listen(0,'127.0.0.1',()=>resolve(listener));
  });
  t.after(async()=>{
    await new Promise(resolve=>server.close(resolve));
    await fs.rm(root,{recursive:true,force:true});
  });
  const url='http://127.0.0.1:'+server.address().port;
  const api=async(route,cookie,body)=>{
    const response=await fetch(url+route,{headers:{...(cookie?{Cookie:cookie}:{}),...(body?{'Content-Type':'application/json'}:{})},
      ...(body?{method:'POST',body:JSON.stringify(body)}:{})});
    return { status:response.status,json:await response.json(),cookie:response.headers.get('set-cookie')?.split(';')[0] };
  };
  const login=async email=>(await api('/api/account/firebase',null,{idToken:email})).cookie;
  const admin=await login(owner), learner=await login(student);
  assert(admin && learner);
  const status='/api/assessment17/status', exam='/api/account/assessment17';
  const prefix='/api/account/admin', manage=prefix+'/assessment-bank';
  const confirmation='ЫРАСТАЙМ';
  assert.equal((await api(manage,learner)).status,403);
  assert.equal((await api(manage+'/import',learner,{bank,confirmation})).status,403);
  assert.equal((await api(status)).json.variants,0);
  assert.equal((await api(exam,learner,{action:'start',mode:'full',language:'ru'})).status,409);
  const draft=await api(manage,admin);
  assert.equal(draft.json.draft.approved,299);
  assert.equal((await api(manage+'/publish',admin,{revision:draft.json.draft.revision,confirmation})).status,400);
  const edit=prefix+'/question-review/'+last.id;
  assert.equal((await api(edit,admin,{revision:0,version:bank.version,status:'approved',confirmation})).status,200);
  const reviewed=await api(manage,admin);
  assert.equal((await api(manage+'/publish',admin,{revision:draft.json.draft.revision,confirmation})).status,409);
  assert.equal((await api(manage+'/publish',admin,{revision:reviewed.json.draft.revision,confirmation})).status,200);
  assert.equal((await api(manage+'/publish',admin,{revision:reviewed.json.draft.revision,confirmation})).status,200);
  const publicInfo=await api(status);
  assert.equal(publicInfo.json.variants,2);
  assert.equal(Object.hasOwn(publicInfo.json,'questions'),false);
  const attempt=(await api(exam,learner,{action:'start',mode:'full',language:'ru'})).json.attempt;
  assert.equal(attempt.total,150);
  assert.equal(attempt.questions.some(row=>Object.hasOwn(row,'answer')),false);
  assert.equal((await api(edit,admin,{revision:1,version:bank.version,status:'archived',confirmation})).status,200);
  assert.equal((await api(status)).json.variants,1);
  assert.equal((await api(exam,learner)).json.attempt.id,attempt.id);
});

test('fixed exam with interleaved source IDs preserves 61–80 and 81–90 and three contiguous readings',()=>{
  const draft=candidate();
  for(const form of draft.forms){
    const ids=form.questionIds;
    [ids[60],ids[89]]=[ids[89],ids[60]];
    [ids[92],ids[114]]=[ids[114],ids[92]];
  }
  const bank={...draft,questions:draft.questions.map(q=>({...q,assessment:true,status:'approved'}))};
  for(const language of ['ky','ru']){
    const items=createAttempt(bank,'full',language,1).parts.flatMap(p=>p.questions);
    assert.equal(items.length,150);
    for(let i=60;i<90;i++)assert.equal(items[i].kind,i<80?'analogy':'completion');
    assert.equal(new Set(items.slice(90,120).map(r=>r.passage)).size,3);
    for(const i of [90,100,110])assert.equal(new Set(items.slice(i,i+10).map(r=>r.passage)).size,1);
  }
});
