'use strict';
const test=require('node:test'), assert=require('node:assert/strict');
const managed=require('../managed-question-bank17-server');
const subjects=require('../subjects-server');
const {gradeSubject}=require('../learning16-server');
const {randomUUID}=require('node:crypto');

test('Journey originals clear the public quality gate and share language-independent exposure keys',()=>{
  const sets=['ky','ru'].map(language=>managed.teacherRows(null,language).filter(q=>String(q.id).startsWith('ort23-')));
  assert.deepEqual(sets[0].map(q=>q.canonicalId),sets[1].map(q=>q.canonicalId));
  for(const rows of sets){
    assert.equal(new Set(rows.map(q=>q.canonicalId)).size,37);
    for (const q of rows){
      assert.equal(new Set(q.options).size,q.sec==='B'?5:4);
      assert.ok(q.options[q.answer] && q.explanation.length>30 && q.topicId && q.practiceOnly);
    }
    assert.deepEqual(rows.slice(0,4).map(q=>q.answer),[1,2,0,3]);
    assert.deepEqual(rows.slice(21,23).map(q=>q.answer),[0,3]);
    assert.deepEqual(rows.slice(23,26).map(q=>q.options[q.answer]),[String(2*40*.6-40),String(Math.max(...Array.from({length:21},(_,x)=>x*(40-2*x)))),'1/15']);
    assert.equal(new Set(rows.filter(q=>q.sec==='D').map(q=>q.passageId)).size,2);
    const ways=n=>n<=1?1:ways(n-1)+ways(n-2);
    const digits=Array.from({length:125},(_,i)=>i+1).join('').length;
    const tens=Array.from({length:90},(_,i)=>i+10).filter(n=>n%10+Math.floor(n/10)===11&&n-Number([...String(n)].reverse().join(''))===27);
    assert.deepEqual(rows.slice(4,12).map(q=>q.options[q.answer]),[String(6/(4-2)*(5+2)),'3/5',String(Number((2/(1/12+1/18)).toFixed(1))).replace('.',',').slice(0,4),String(digits),'8','9',String(tens[0]),String(ways(5))]);
  }
});
test('Journey subject extensions retain valid grade indices and independently solved geometry and physics',()=>{
  let total=0;
  for(const [subject,bank] of Object.entries(subjects)){
    const rows=bank.activeRows.filter(row=>row[6]?.includes('-j23-'));
    total+=rows.length;
    if(!rows.length) continue;
    const responses=rows.map(row=>{
      assert.equal(new Set(row[2]).size,4);
      assert.ok(row[2][row[3]] && row[4].length>25 && row[5]);
      return [bank.rows.indexOf(row),row[3]];
    });
    assert.equal(gradeSubject({subject,responses,elapsed:40,id:randomUUID()}).correct,rows.length);
    const keys=Array.from(rows,row=>row[2][row[3]]);
    if(subject==='math')assert.deepEqual(keys,[(150/6)**1.5,Math.hypot(3,4,12),4/4,Math.hypot(2,3,6),'100π',48*3/36,'54π',2**3+7**3,5,13*Math.sqrt(4*9)/2,1.5].map(n=>String(n).replace('.',',')));
    if(subject==='physics')assert.deepEqual(keys,[String((17-5)/4),String(20**2/20),'4/3',String(1000*.7),2*(90-25)+'°','2,4','750','1','1/3']);
    if(subject==='geography') assert.deepEqual(keys,['9','1:300 000','50','3°S 70°E','11:20','25°','380','20','5%',String(17*111),'60 м / 200 м','1:400 000']);
  }
  assert.equal(total,64);
});

test('All Lab scenes have finite values and real coordinates across control limits',()=>{
  const models=require('../lab23-models');
  assert.equal(new Set(models.map(m=>m.id)).size,42);
  for(const m of models){
    for(const key of ['min','value','max']){
      const args=m.vars.map(v=>v[key]),points=[];
      for(const rule of m.rule)assert.match(rule.split(" · ")[0],/.+ [=≈] .+/,m.id);
      const save=p=>points.push(p);
      const s={time:.75,ball:save,label:save,line:ps=>points.push(...ps),face:ps=>points.push(...ps),part(){}};
      m.build(s,...args);
      assert(m.value(...args).every(Number.isFinite),m.id);
      assert(points.length && points.every(p=>p.length===3 && p.every(Number.isFinite)),m.id);
    }
  }
  for(const course of Object.values(subjects))for(const row of course.activeRows.filter(row=>row[6]?.includes('-j23-')&&row[7]))
    assert(models.some(m=>m.id===row[7]),row[7]);
  const value=(id,...args)=>models.find(m=>m.id===id).value(...args)[0];
  assert.equal(value('cube',5),125);
  assert.equal(value('net',5,90),150);
  assert.equal(value('section',5,60),16*Math.PI);
  assert.equal(value('reaction',3,4),2);
  assert.equal(value('heart',70,80),5.6);
  assert.equal(value('parallel',12,3,6),6);
  assert(Math.abs(value('throw',9.81,45)-9.81)<1e-9);
});

test('Daily sections require evidence of an answer and weekly activity follows Bishkek midnight',()=>{
  const {dailySections,studyDays}=require('../journey23-server');
  const today='2026-03-03',date='2026-03-02T18:01:00.000Z';
  const user={
    assessment17:{history:[{date,breakdown:[{section:'D',answered:0,total:4},{section:'E',answered:1,total:4}]}]},
    learning20:{days:{'2026-03-01':{total:4}}},
    subjectResults16:[{date}], challenge23:{last:{date:Date.parse(date),questions:[{sec:'C'},{sec:'D'}],answers:[1,null]}}
  };
  const legacy=[{day:today,unanswered:2,breakdown:[{id:'A',total:2,correct:0},{id:'B',total:3,correct:0}]}];
  assert.deepEqual(dailySections(user,legacy,today).sort(),['B','C','E']);
  assert.deepEqual(studyDays(user),['2026-03-01',today]);
});

test('Cabinet modes never widen account roles, even with a forged saved value',()=>{
  const vm=require('node:vm'),fs=require('node:fs');
  let saved='admin';
  const context={window:{},localStorage:{getItem:key=>key==='agartuu16_mode_u'?saved:null}};
  vm.runInNewContext(fs.readFileSync(require.resolve('../cabinet23.js'),'utf8'),context);
  const resolve=context.window.AG_CABINET.resolve;
  const student={role:'student',profileId:'u'},teacher={role:'teacher',profileId:'u'};
  const owner={role:'admin',superAdmin:true,profileId:'u'};
  assert.equal(resolve(student),'student');
  assert.equal(resolve(teacher),'teacher');
  saved='teacher';
  assert.equal(resolve(student),'student');
  assert.equal(resolve(owner),'teacher');
  saved='student';
  assert.equal(resolve(owner),'student');
  assert.equal(resolve({...owner,profileId:'another'}),'admin');
  assert.equal(owner.role,'admin');
});

test('Every studio model belongs to a real topic with active practice questions',()=>{
  const vm=require('node:vm'),fs=require('node:fs');
  const ctx={window:{},document:{currentScript:{src:'https://example.invalid/subject-studio23.js'}},URL};
  vm.runInNewContext(fs.readFileSync(require.resolve('../subject-studio23.js'),'utf8'),ctx);
  const models=require('../lab23-models'),used=new Set();
  for(const [subject,topics] of Object.entries(ctx.window.AG_SUBJECT_3D.topics)){
    for(const [topic,ids] of Object.entries(topics)){
      assert(subjects[subject].activeRows.some(q=>q[0]===topic),topic);
      for(const id of ids.split(' ')){
        assert(models.some(m=>m.id===id&&m.subject===subject),id);
        used.add(id);
      }
    }
  }
  assert.equal(used.size,models.length);
});
