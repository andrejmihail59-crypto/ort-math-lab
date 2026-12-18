'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { calculate, longest } = require('../short-result213');

function result(id,minute,answers,change={}) {
  const correct=answers.filter(Boolean).length;
  return {id,mode:'quick',language:'ky',shortLevel:'medium',completedAt:`2026-12-16T12:${String(minute).padStart(2,'0')}:00Z`,
    total:answers.length,correct,score:correct,maxScore:answers.length,
    breakdown:[{id:'B',total:answers.length}],items:answers.map(value=>({answer:0,chosen:value===null?null:value?0:1})),...change};
}

test('short results compare only like tests and unlock achievements from completed answers',()=>{
  const low=result('a',1,[true,false,true,false,false,false]);
  const wrongSection=result('b',2,[true,true,true,true,true,true],{breakdown:[{id:'A',total:6}]});
  const wrongLevel=result('c',3,[true,true,true,true,true,true],{shortLevel:'easy'});
  const wrongLanguage=result('d',4,[true,true,true,true,true,true],{language:'ru'});
  const current=result('e',5,[true,true,true,true,true,null]);
  const after=result('f',6,[true,true,true,true,true,true]);
  const data=calculate(current,[low,wrongSection,wrongLevel,wrongLanguage,after,current]);
  assert.equal(data.rank.ky,'Билим чемпиону');
  assert.equal(data.delta,3);
  assert.equal(data.record,5);
  assert.equal(data.streak,5);
  assert.equal(data.goal,6);
  assert.equal(data.newRecord,true);
  assert.equal(data.achievements.find(row=>row.id==='five-in-row').new,false);
  assert.equal(data.achievements.find(row=>row.id==='breakthrough').new,true);
  assert.equal(calculate(current,[current]).delta,null);
  assert(!calculate(current,[{...low,shortLevel:undefined}]).newRecord);
  const best=calculate(after,[current,low]);
  assert.equal(best.goal,null);
  assert.equal(best.rank.ru,'Гений');
  assert(best.achievements.some(row=>row.id==='perfect'));
  assert.equal(calculate({...after,mode:'exam'},[]),null);
});

test('synced summaries preserve a bounded streak and unanswered tasks break a local streak',()=>{
  assert.equal(longest(result('one',1,[true,true,null,true])),2);
  const remote=result('two',2,[true,true,false,false],{items:[],shortStreak:2});
  assert.equal(longest(remote),2);
  assert.equal(longest({...remote,shortStreak:100}),null);
});
