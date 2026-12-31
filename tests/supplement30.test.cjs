'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {teacherRows}=require('../managed-question-bank17-server');
test('30 · subject mathematics has four choices and stays outside the five-choice main exam',()=>{
 const nums=[0,3,8].flatMap(a=>[0,3,8].flatMap(b=>[0,3,8].filter(c=>a&&new Set([a,b,c]).size===3).map(c=>100*a+10*b+c)));
 const keys=['1/8',8*(1.5/4)+1,Math.abs(-7-12)-4,(-4)+1,'1/2',(1.6+3.8)/2,'1/25',75*.84,
  (360-120-100)/2+'°','3/8',(44-9+17)/4,6*(1+1/6),'2m+n','(a−b)/a',(25+1)/2-4,'−6ln3',228/3,
  'y=2−∣x−1∣',(49+9)/2,'1/'+(nums.length/nums.filter(n=>n%2).length),84/4,
  2*Math.sin(5*Math.PI/6)+4*Math.cos(4*Math.PI/3),'I,II','2/3','(0;2)',Math.sqrt(26**2-24**2),'0<x<1',
  108/3*2/3,1.4-5*6.4/8,(18/3)**2,33/3-21/2.5,26/2+1,6*360/120,
  [-3,-2,-1,0,1,2,3].filter(x=>x+1>0).length,'−3/5','(0;−3;3√2)','\\(-\\sqrt[6]{a^2b}\\)',-3+9*4/6,2,[3,9,27].reduce((s,n)=>s+Math.floor(27/n),0)];
 for(const lang of ['ky','ru']){
  const rows=teacherRows(null,lang).filter(q=>q.canonicalId?.startsWith('ort26-spec-')&&Number(q.canonicalId.split('-').at(-1))<=40);
  assert.equal(rows.length,40);
  rows.forEach((q,i)=>{
   assert(q.practiceOnly&&q.paperFormat==='supplement');
   assert.equal(q.options.length,4);
   const k=keys[i],matches=q.options.filter(v=>typeof k==='string'?v===k:Math.abs(+v.replace(',','.').replace('−','-')-k)<1e-7);
   assert.deepEqual(Array.from(matches),[q.options[q.answer]],q.id);
   assert.equal(!!q.figure,[9,18,21,26,28,30,33,36,38,39].includes(i+1));
  });
  const pts=Array.from(rows[8].figure.matchAll(/(?:M|L)([\d.]+) ([\d.]+)/g),m=>[+m[1]-135,78-m[2]]);
  assert.equal(pts.length,3);
  for(const p of pts)assert(Math.abs(Math.hypot(...p)-56)<.001);
  assert(Math.abs(Math.hypot(pts[0][0]-pts[2][0],pts[0][1]-pts[2][1])-112*Math.sin(70*Math.PI/180))<.002);
  assert.equal(216**2+90**2,234**2);
  assert.match(rows[25].figure,/M26 120H242V30Z/);
  for(const [x,y] of [[75,37],[147,85],[183,109]])assert.equal(y,2*x/3-13);
 }
});
