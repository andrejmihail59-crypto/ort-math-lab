'use strict';

const assert = require('node:assert/strict');
const {test} = require('node:test');
const {mapFor} = require('../learning20-server');

test('knowledge map distinguishes missing evidence, progress, mastery, and scheduled review',()=>{
  const empty = mapFor({},'ky');
  assert(empty.topics.every(row=>row.status==='unmeasured' && row.percent===null));
  assert(empty.links.some(([from,to])=>from==='frac' && to==='percent'));
  const history = [{
    language:'ky',date:'2026-12-13T18:00:00.000Z',topics:[
      {key:'frac',answered:3,correct:3},
      {key:'percent',answered:1,correct:0},
      {key:'ratio',answered:3,correct:1}
    ]
  }];
  const user = {diagnostic16:{history}, learning20:{progress:{ky:{linear:{
    attempts:4,last:'2026-12-12T18:00:00.000Z',due:'2026-12-13T18:00:00.000Z',
    items:{a:true,b:true,c:true}
  }}}}};
  const model = mapFor(user,'ky',{now:Date.parse('2026-12-14T00:00:00Z'),archived:['triangle']});
  const index = new Map(model.topics.map(row=>[row.id,row]));
  assert.deepEqual(['frac','percent','ratio','linear'].map(id=>index.get(id).status),
    ['mastered','learning','review','review']);
  assert.deepEqual(['frac','percent','ratio','linear'].map(id=>index.get(id).percent),[100,null,33,100]);
  assert.equal(model.next,'ratio');
  assert(!index.has('triangle'));
  assert(!model.links.some(edge=>edge.includes('triangle')));
  assert(mapFor(user,'ru').topics.every(row=>row.evidence===0));
});

test('adaptive practice favors unused reviewed material and spaces a topic after its due date',()=>{
  const training = require('../training20-model.cjs');
  const managed = require('../managed-question-bank17-server');
  const rows = managed.teacherRows(null,'ky');
  const map = mapFor({},'ky');
  const first = training.choose(rows,{map,exposures:{},count:6,random:()=>0});
  assert.equal(first.length,6);
  assert(first.every(row=>row.solution));
  const exposures = Object.fromEntries(first.map(row=>[row.canonicalId,1]));
  const second = training.choose(rows,{map,exposures,count:6,random:()=>0});
  assert(second.every(row=>!exposures[row.canonicalId]));
  const now = Date.parse('2026-12-13T18:00:00Z');
  const active = {items:[first[0]],responses:[{choice:first[0].answer,seconds:50}]};
  const after = training.record(null,active,now);
  const id = first[0].topicId;
  assert.equal(after[id].due,'2026-12-14T18:00:00.000Z');
  assert.equal(training.record(after,active,now)[id].due,after[id].due);
  assert.equal(training.record(after,active,now+86400000)[id].due,'2026-12-17T18:00:00.000Z');
  assert.deepEqual(training.record(null,{...active,responses:[{choice:null}]},now),{});
});

test('daily training calendar respects Bishkek midnight and never counts rest days as completed',()=>{
  const {calendar} = require('../calendar20.cjs');
  const schedule = calendar({restDays:[1,7],days:{
    '2026-11-30':{total:4,correct:1,seconds:40},
    '2026-12-13':{total:4,correct:3,seconds:100}
  }},Date.parse('2026-12-13T18:10:00Z'));
  assert.equal(schedule.today,'2026-12-14');
  assert.equal(schedule.week[0].date,schedule.today);
  assert.equal(schedule.week[0].rest,true);
  assert.equal(schedule.week[0].done,false);
  assert.deepEqual(schedule.month,{days:1,questions:4,correct:3,seconds:100});
});
