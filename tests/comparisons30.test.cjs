'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {teacherRows}=require('../managed-question-bank17-server');
const {templateKey}=require('../question-audit-server');
const {signature}=require('../question-selection19');
const rows=['ky','ru'].map(lang=>teacherRows(null,lang));
const compare=(a,b)=>Math.abs(a-b)<1e-9?2:a>b?0:1;
const either=(a,b,c,d)=>{assert.notEqual(compare(a,b),compare(c,d));return 3};
const mean=a=>a.reduce((x,y)=>x+y)/a.length;
const f=t=>(t-1)/(t+1);
const mod=[...Array(19)].map((_,i)=>i+1).filter(n=>n%5===3&&n%7===4);
const roots=[1,-1].map(s=>(5+s*Math.sqrt(13))/2);
test('30 · independent comparisons, witnesses for undetermined cases and both editions',()=>{
  assert.deepEqual(mod,[18]);
  for(const t of [1.2,2,10,100])assert.equal(compare(f(f(t)),-1/t),2);
  for(const t of roots)assert(t**3-5*t**2+4*t>0);
  const keys=[
    compare(6*15/90-.01,1), compare(Math.sqrt(1002000),1000.9), either((-3)**2,1,(1/3)**2,1),
    compare(f(f(3)),-1/3),compare(10000-1,10000),compare(4**2+1,2*8),
    either(mean([1,2,8,9,10]),8,mean([6,7,8,9,20]),8),compare(mod[0],18),compare(Math.min(...roots),0),
    compare(1/6+1/12+1/20,3/10),compare(8*5,3*2*5),compare(2*3**2,5**2),compare(Math.hypot(8,6),10),
    either(89+40,89-40,89-40,89+40),compare(1-1,2*2),
    compare((9*76+6*91)/15,81),compare(2*.75,1+.75**2),either(3/6,.6,4/6,.6),
    compare(5**2,5**2),compare(Math.max((-1)**2,3**2),10),compare(100*(1/.8-1),24),
    either(4+3,10,3*4-1,10),compare(9**2-7**2,2*(9+7)),compare(4*3+6*5,2*4*6),
    compare(12-7+1,5),either(3*11,40,6*8,40),compare(3**5,2**8),compare((2*6+6)/3,6),
    compare((5/12+7/16)/2,3/7),compare((-2+1)/-2,(-2+1)/-1)
  ];
  for(const pool of rows){
    const items=pool.filter(q=>q.canonicalId?.startsWith('ort26-compare30-'));
    assert.deepEqual(items.map(q=>q.answer),keys);
    for(const key of [signature,templateKey]){
      const counts=new Map();
      for(const r of pool)counts.set(key(r),(counts.get(key(r))||0)+1);
      for(const q of items)if(key(q))assert.equal(counts.get(key(q)),1,q.id);
    }
    for(const q of items){
      assert.equal(q.columns.length,2);
      assert.equal(q.options.length,4);
      assert(q.preserveOptionOrder);
      assert(q.explanation.length>40);
    }
  }
});
test('30 · coordinates of all five comparison figures agree with the dimensions',()=>{
  const svg=i=>rows[0].find(r=>r.canonicalId==='ort26-compare30-0'+i).figure;
  assert.match(svg(11),/M47 24H223V134H47ZM47 134L91 24L223 134/);
  assert.deepEqual([91-47,223-91,134-24].map(x=>x/22),[2,6,5]);
  assert.match(svg(12),/M110 20L40 135H235ZM68 89H185/);
  assert.deepEqual([40,235].map(x=>110+(x-110)*3/5),[68,185]);
  assert.equal((89-20)/(135-20),.6);
  assert.match(svg(13),/cx="135" cy="80" r="62"/);
  assert.match(svg(13),/85.4 117.2H184.6L135 80/);
  assert(Math.abs(Math.hypot(135-85.4,117.2-80)-62)<1e-8);
  assert.match(svg(14),/M31 118H183L240 42H88Z/);
  assert.equal(Math.hypot(240-183,42-118)/(183-31),5/8);
  const [,x,y,u,v,w,z]=svg(15).match(/M(75) (62)L(135) (32)L(195) (122)/);
  assert.deepEqual([[x,y],[u,v],[w,z]].map(([a,b])=>[(a-135)/30,(92-b)/30]),[[-2,1],[0,2],[2,-1]]);
});
