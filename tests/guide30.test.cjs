'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {teacherRows}=require('../managed-question-bank17-server');
const {templateKey}=require('../question-audit-server');
const {signature}=require('../question-selection19');

const rows=['ky','ru'].map(lang=>teacherRows(null,lang).filter(r=>/^ort26-(quant|math|spec)-/.test(r.canonicalId)));
const cmp=(a,b)=>Math.abs(a-b)<1e-8?2:a>b?0:1;
const near=(a,b)=>assert(Math.abs(a-b)<.005,a+' vs '+b);
function varies(a,b,c,d){assert.notEqual(cmp(a,b),cmp(c,d));return 3;}
const id=n=>n>29?'ort26-spec-0'+(n+11):'ort26-quant-'+(1073+n);
const row=(list,n)=>list.find(r=>r.canonicalId===id(n));

test('30 · guide and brochure, values, counterexamples and maxima',()=>{
  const x=1-4,y=2*x+3;
  const a=[cmp(21/24,.875),cmp(2-1,0),cmp(52-12,52-12),cmp(x+y,x-y),
    cmp((2*-2.51)**2,25),cmp(52*(-51),52+51),varies(12,24,-12,-24),cmp(-.6/.03,-.6/.3),
    cmp(Math.sqrt(8**2),3*Math.sqrt(7)),cmp((330-75)/4,64)];
  const roots=[];
  for(let p=1;p*p<=72;p++)for(let q=1;q**3<=72;q++)if(p**2*q**3===72)roots.push([p,q]);
  assert.deepEqual(roots,[[3,2]]);
  const median=[12,8,13,7,10,12,14,8,11].sort((a,b)=>a-b)[4];
  const sum=[20,25,30,35,40].reduce((s,d)=>s+1/d,0);
  assert(1/8<sum && sum<1/4);
  const sign=[-8,-5,-3,-1,0,1,3,7];
  const sufficient=tests=>tests.map((test,i)=>test?'I'.repeat(i+1):'').filter(Boolean).join(',');
  const positive=sufficient([m=>m>0,m=>m>-2,m=>Math.abs(m-3)<2].map(cond=>sign.filter(cond).every(m=>m>0)));
  const expPairs=sign.flatMap(n=>sign.filter(x=>(x-2)**(n+1)<0).map(x=>[x,n]));
  const power=sufficient([([x])=>x<2,([,n])=>n>0,([,n])=>n%2===0].map(cond=>expPairs.every(cond)));
  const integers=sufficient([k=>k*k>=k,k=>Math.abs((k*k+k)%2)===1,k=>(k**3-k)%3===0].map(cond=>sign.every(cond)));
  const diagonals=Array.from({length:11},(_,i)=>(i+3)*i/2);
  assert.deepEqual([14,20,27,32,35].filter(n=>!diagonals.includes(n)),[32]);
  const ratios=[[2,3],[5,8],[4,5],[3,7],[5,6]].filter(([a,b])=>Number.isInteger(26*a/(a+b)));
  assert.deepEqual(ratios,[[5,8]]);
  for(const t of sign)near(2**(t+2)-2**(t-1),3.5*2**t);
  const op=(a,b)=>(a-2*b)*(a+b);
  const pentagon=Array.from({length:5},(_,i)=>i);
  const spatial=pentagon.flatMap(i=>pentagon.filter(j=>![i,(i+1)%5,(i+4)%5].includes(j))).length;
  const values=[...a,(21-6)+'−y',positive,180-140+28,'\\(\\frac72f(t)\\)',
    100*(4/2)**2/(8*5)+'π%',spatial,roots[0][0]+2*roots[0][1],median,'\\(\\frac18<S<\\frac14\\)',
    (100-68-40+40*.3)+'%',power,cmp(Math.log(Math.sqrt(11))/Math.log(3),Math.log(3)/Math.log(11)),
    varies(1-(-1),2,0,2),cmp(op(-1,3),op(3,-1)),Math.round(10*(3*5+5*7+6*5+8*4)/(5+7+5+4))/10,
    32,integers,ratios[0].join(':'),100*(40-32)/32,'\\(-\\sqrt{10}\\)',
    Math.log(7)/Math.log(4)*Math.log(1/64)/Math.log(7),
    Math.log((6+Math.sqrt(33))*(6-Math.sqrt(33)))/Math.log(3),'I,II','c','2n−2'];
  near((5*Math.sqrt(2)-2*Math.sqrt(5))/(Math.sqrt(2)-Math.sqrt(5)),-Math.sqrt(10));
  const parabola=x=>-x*x+4*x-3;
  assert.deepEqual([1,2,3].map(parabola),[0,1,0]);
  for(const faces of [4,5,6,7])assert.equal(2*faces-2,faces+faces-2);
  for(const list of rows){
    const keys=[templateKey,signature].map(fn=>{
      const counts=new Map();
      for(const q of list){const key=fn(q);if(key)counts.set(key,1+(counts.get(key)||0));}
      return q=>{if(fn(q))assert.equal(counts.get(fn(q)),1,q.id)};
    });
    values.forEach((answer,i)=>{
      const n=i+1,q=row(list,n);
      assert(q,id(n));
      const comp=n<=10||n>=22&&n<=24;
      for(const check of keys)check(q);
      assert.equal(q.sec,comp?'A':'B');
      assert.equal(q.options.length,comp||n>29?4:5);
      assert.equal(new Set(q.options).size,q.options.length);
      assert.equal(!!q.practiceOnly,n>29);
      if(n>29)assert.equal(q.paperFormat,'supplement');
      assert(q.topicId&&!q.topicId.startsWith('section-')&&q.explanation.length>=55,q.id);
      if(comp){assert(q.preserveOptionOrder);assert.equal(q.columns.length,2);assert.equal(q.answer,answer,q.id);}
      else {
        const found=Array.from(q.options).filter(opt=>typeof answer==='number'?
          cmp(Number(opt.replace(',','.').replace('−','-')),answer)===2:opt===answer);
        assert.deepEqual(found,[q.options[q.answer]],q.id);
      }
    });
  }
});
test('30 · guide SVG scale, line orientation, derivative sign and table',()=>{
  const svg=n=>row(rows[0],n).figure;
  const angle=(x,y)=>Math.atan2(y,x)*180/Math.PI;
  assert.match(svg(3),/M184\.657 11L79\.184 146/);
  near(angle(184.657-79.184,146-11),52);
  assert.match(svg(6),/M22 65H247.*M111 145V8.*cx="163" cy="116"|cx="163" cy="116".*M22 65H247.*M111 145V8/);
  assert.match(svg(13),/M98 30L154 76\.990L54\.302 130/);
  near(angle(154-98,76.990-30),40);near(angle(154-54.302,130-76.990),28);
  assert.match(svg(15),/r="40".*M55 28H215V128H55ZM95 78H175/);
  assert.equal((215-55)/(128-28),8/5);
  assert.equal((175-95)/(128-28),4/5);
  assert.equal((svg(16).match(/M/g)||[]).length,8);
  assert.equal((svg(20).match(/r="52"/g)||[]).length,2);
  assert.deepEqual([...svg(25).matchAll(/>(\d+)<\/text>/g)].map(m=>+m[1]),[3,5,5,7,6,5,8,4]);
  // SVG y increases downwards. The horizontal axis is at 83.
  assert.match(svg(34),/Q34 111 46 83C68 31 72 83 90 83C110 83 114 24 143 24C162 24 172 63 183 83C194 103 204 130 220 130/);
  assert.match(svg(34),/x="183" y="114">c</);
});
