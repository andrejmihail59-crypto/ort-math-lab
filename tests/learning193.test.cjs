'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const test = require('node:test');
const vm = require('node:vm');
const curriculum = require('../curriculum193');
const bank = require('../bank-server');
const questions = require('../ort193-questions');
const { coverage } = require('../topic-audit192-server');
const { inspect } = require('../question-audit-server');
const { teacherRows } = require('../managed-question-bank17-server');
const { canonical, conflicts, reading } = require('../question-selection19');
const lessons = require('../topic-lessons193-server');
const learning = require('../topic-learning193-server');

test('177 legacy URLs remain valid and the curriculum only changes confirmed classifications', () => {
  assert.equal(bank.topics.length,179);
  assert.equal(bank.topics.filter(topic=>curriculum.status(topic.id)==='retained').length,168);
  assert.equal(curriculum.review.size,5);
  assert.equal(Object.keys(curriculum.aliases).length,4);
  for (const [alias,id] of Object.entries(curriculum.aliases)) {
    assert.equal(bank.byId[alias].sec,bank.byId[id].sec);
    assert.equal(curriculum.canonical(alias),id);
    assert(curriculum.related(id).includes(alias));
  }
  const window={};
  vm.runInNewContext(fs.readFileSync(require.resolve('../ort-lessons193'),'utf8'),{window});
  assert.equal(Object.keys(window.AGARTUU_LESSONS193).length,11);
  for (const row of Object.values(window.AGARTUU_LESSONS193)) assert(lessons.draftOf(row),row.id);
});

test('bilingual originals are unique and the independent solutions match all mathematics keys', () => {
  const integers = (lo,hi) => Array.from({length:hi-lo+1},(_,index)=>lo+index);
  const compare = (a,b) => a===b ? 2 : a>b ? 0 : 1;
  const gcd = (a,b) => b ? gcd(b,a%b) : a;
  const keys = {
    'opposite-neighbours':compare(Math.abs(-1-2),Math.abs(-1+2)),
    'quotient-of-portions':'1/2',
    'gcd-tiles':String(gcd(24,18)),
    'lcm-multiple':String(integers(41,69).find(x=>x%8===0 && x%12===0)),
    'incircle-area':String(36/(24/2)),
    'incircle-tangents':String((7+6-9)/2),
    'incircle-become-double':String(Math.sqrt(4)),
    'circumcenter-hypotenuse':String(Math.hypot(3,4)/2).replace('.',','),
    'circumcenter-coordinate':'(0; 5/6)',
    'circumcenter-outside':'120°',
    'diagonal-angle':'72°',
    'age-time-gap':String(integers(1,20).find(x=>2*(2*x+6)===3*(x+6))),
    'cancel-with-domain':String(integers(-4,5).find(x=>x!==2 && (x*x-4)/(x-2)===5)),
    'two-centres-interval':String(integers(-9,9).filter(x=>Math.abs(x-1)<3 && Math.abs(x+2)<=4).length),
    'arc-half-length':(2*6*90/360)+'π',
    'annulus-equal-difference':(5**2-2*3**2)+'π',
    'fixed-axis':'x='+((1+7)/2),
    'no-adjacent-choices':String(integers(1,5).flatMap(a=>integers(1,5).filter(b=>b>a+1)).length),
    'cylinder-cone-volume':String(12-12/3),
    'from-slope-to-intercept':String(1-2*(5-1)/(4-2)),
    'shifted-unknown':3,
    'round-sum-threshold':((7.41+7.39).toFixed(1)).replace('.',','),
    'odd-square-gap':String(integers(1,10).filter(n=>n%2).map(n=>[n,n+2]).find(([a,b])=>b*b-a*a===16).reduce((a,b)=>a+b)),
    'square-and-sum':compare(4*4,15)===compare(1*7,15)?-1:3,
    'paired-translation':'(' + (-2+(1-(-2)))+'; '+(4+(1-3))+')',
    'elapsed-clock-time':String(((19*60+35)-(18*60+5))/6)
  };
  for (const [language,rows] of Object.entries(questions)) {
    assert.equal(rows.length,50);
    assert.deepEqual(inspect(rows,language).findings,[]);
    for (const [index,row] of rows.entries()) {
      assert.equal(bank.byId[row.topic].sec,row.sec);
      assert(!conflicts(row,rows.slice(0,index)));
      if (['A','B'].includes(row.sec)) {
        const key = keys[row.canonicalId.slice('ort193-'.length)];
        assert.equal(row.sec==='A' ? row.answer : row.options[row.answer].replace('−','-'),key,row.id);
      }
    }
    assert.equal(teacherRows(null,language).filter(row=>row.canonicalId?.startsWith('ort193-')).length,50);
    assert.equal(coverage(null,language).total,require('./counts28.cjs').size(language));
    const passages=reading(rows,20,{full:true});
    assert.equal(passages.length,20);
    assert.equal(new Set(passages.slice(0,10).map(row=>row.passageId)).size,1);
    assert.notEqual(passages[0].passageId,passages[10].passageId);
  }
  assert.deepEqual(questions.ky.map(canonical),questions.ru.map(canonical));
});

test('repeating one question in two languages never grants topic mastery', () => {
  let state = {};
  const row = teacherRows(null,'ky').find(row=>row.id==='ort193-incircle-area-ky');
  const ru = teacherRows(null,'ru').find(row=>row.id==='ort193-incircle-area-ru');
  for (const [index,current] of [row,ru,row].entries()) {
    const attempt = {id:String(index),topic:row.topicId,mode:'test',language:index===1?'ru':'ky',answers:[[current.id,current.answer]]};
    state = learning.record(state,attempt,learning.grade(attempt,[current],row.sec));
  }
  assert.equal(learning.summarize(state).mastered,0);
  const attempt = {id:'4',topic:row.topicId,mode:'test',language:'ky',
    answers:teacherRows(null,'ky').filter(item=>item.topicId===row.topicId).map(item=>[item.id,item.answer])};
  const marks = learning.grade(attempt,teacherRows(null,'ky'),row.sec);
  assert.equal(marks.length,3);
  assert.equal(learning.summarize(learning.record(state,attempt,marks)).mastered,1);
});
