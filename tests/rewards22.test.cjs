'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {view,redeem,profileKey} = require('../subscription-rewards-server');

const now = Date.parse('2027-01-10T12:00:00Z');
const day = 864e5;
const iso = offset => new Date(now+offset*day).toISOString();
const form = (prefix, when, score = 215) => ({mode:'full',total:150,maximum:245,score,date:iso(when),
  questionIds:Array.from({length:150},(_,i)=>prefix+i),breakdown:[{answered:145}]});

test('exam grants need distinct forms on different days and count server results only',()=>{
  const forms = [form('a',-5),form('a',-4),form('b',-4),form('c',-4),form('d',-4)];
  const user = {assessment17:{history:forms},results:[{mode:'full',score:245,date:iso(-10)}]};
  const reward = id=>view({},user,'student',now).find(row=>row.id===id);
  assert.equal(reward('student-bronze').metrics.exams,1);
  assert.equal(reward('student-elite').status,'locked');
  user.assessment17.history = Array.from({length:14},(_,i)=>form('unique'+i,i-15));
  assert.equal(reward('student-elite').status,'eligible');
  assert.equal(redeem({},user,'student','student-elite',now).user.subscriptions22.grants.student.expiresAt,iso(30));
});

test('teacher rewards count only distinct participating active members and completed events',()=>{
  const members = ['a@example.invalid','b@example.invalid','c@example.invalid'];
  const user = {groups13:[{members:members.map(email=>({email}))}], liveRewardEvidence22:[
    {date:iso(-2),members:[profileKey(members[0]),profileKey(members[0]),profileKey('guest')]},
    ...[-3,-2,-1].map(date=>({date:iso(date),members:members.map(profileKey)}))
  ]};
  const rows = view({},user,'teacher',now);
  const small = rows.find(row=>row.id==='teacher-small');
  assert.equal(small.status,'eligible');
  assert.deepEqual(small.metrics,{days:3,tournaments:3,students:3});
  const grant = redeem({},user,'teacher','teacher-small',now);
  assert.equal(grant.user.subscriptions22.grants.teacher.expiresAt,iso(7));
  assert.equal(grant.owner.subscriptionRewards22.rules['teacher-small'].claimed,1);
  assert.equal(redeem(grant.owner,grant.user,'teacher','teacher-small',now),null);
  user.groups13[0].archivedAt = iso(0);
  assert.equal(view({},user,'teacher',now).find(row=>row.id==='teacher-first').status,'locked');
});
