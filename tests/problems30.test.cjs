'use strict';
const assert=require('node:assert/strict'),test=require('node:test');
const {teacherRows}=require('../managed-question-bank17-server');
const {templateKey}=require('../question-audit-server');
const {signature,testConflicts}=require('../question-selection19');
const rt=Math.sqrt, near11=(a,b)=>assert(Math.abs(a-b)<1e-10);
function check(first,keys){
 for(const lang of ['ky','ru']){
  const all=teacherRows(null,lang), index=new Map(all.map(q=>[q.canonicalId,q]));
  const counts=new Map();
  for(const row of all)for(const key of [templateKey(row),signature(row)])if(key)counts.set(key,1+(counts.get(key)||0));
  keys.forEach((k,i)=>{
   const id='ort26-quant-'+(first+i),q=index.get(id);
   assert(q,id);
   for(const key of [templateKey(q),signature(q)])if(key)assert.equal(counts.get(key),1,id);
   if(q.sec==='A'){
    assert.equal(q.answer,k,id);
    assert(q.preserveOptionOrder&&q.columns.length===2,id);
   }else{
    const matches=Array.from(q.options).filter(x=>typeof k==='number'?Math.abs(Number(x.replace(',','.').replace('−','-'))-k)<1e-8:x===k);
    assert.deepEqual(matches,[q.options[q.answer]],id);
   }
   if(q.sec==='B'&&q.options.length!==5)assert(q.practiceOnly&&q.paperFormat==='supplement');
   if(first+i===999)for(const n of [997,998])assert(testConflicts(q,[index.get('ort26-quant-'+n)]));
  });
 }
}
test('30 · verify 05-4 data, graphs and choices',()=>{
const keys=[];
// 05-4, 31–60. In order from quant-982.
{
  const divisors=[-5,-1,1,3,5].filter(d=>(3*5+d)%8===0);
  assert.deepEqual(divisors,[1]);
  const maximum=Math.max(...Array.from({length:14},(_,i)=>i+1).filter(p=>
    Array.from({length:20},(_,i)=>i+1).some(q=>2*(40-3*p-2*q)>=1)));
  const lower=12/(1-2/5),g=t=>t**3-4*t+3;
  const survey=[[0,2,3,4,5,6,7,7.5,8],[null,0,2,4,6,7,8,9,10],[null,null,0,1,1,2,3,4,6]];
  const elapsed=survey.map(series=>series.indexOf(4)-series.indexOf(0));
  const total=month=>survey.reduce((s,series)=>s+series[month],0);
  const f=x=>x*x/4-4, reverse=n=>2*(n-2);
  const cube=[[-1,-2,3],[1,2,3],[2,-4,1],[2,-1,-3],[3,-2,1]]
    .filter(([x,y,z])=>x>0&&x<4&&y<0&&y>-4&&z>0&&z<4);
  assert.deepEqual(cube,[[3,-2,1]]);
  assert.deepEqual([4,4.5,5,6,7].filter(x=>!(x+5>8&&x*x+25<64)),[7]);
  assert.deepEqual([-3,-2,0,2,3].filter(t=>2*Math.abs(3-t)+5*t===0),[-2]);
  near11((1/4)/(.6*3/4),5/9);
  near11(Math.log(81)/(2*Math.log(27)),2/3);
  near11(rt(6*15*40/10),6*rt(10));
  near11(rt(5*5+(2*36/12)**2),rt(61));
  near11(g(-3)/g(3),-2/3);
  near11(6/rt(2)*Math.tan(Math.PI/6),rt(6));
  near11(rt(2*6*6/4),3*rt(2));
  keys.push('3n+1',(-2)**4+(-2)**3-3*(-2)**2,maximum,'(a+b)/4',-3*(-1.2)+1.5,'5k/9',37-((35-6)-9+4),
    '('+lower+';+∞)',3*((13-3)/10)-2*((3*13+1)/10),-2,'2/3','6√10',Math.abs(4-10)+Math.cbrt(-125)-7,'2a+7',
    '√61',100*total(6),'ABC'[elapsed.indexOf(Math.min(...elapsed))],'1/'+total(4),(.78+.035)*1000,reverse(reverse(reverse(6))),
    f(-6)+f(0)*f(4),'−2/3',(11+3-2*4)/(-2),7,'√6',(112-70)+'°','3√2','(3;−2;1)',12+17-3,4*3*2/2);
}
assert.equal(keys.length,30);check(982,keys);});
test('30 · verify mixed sets, roots, measured diagrams and nonstandard choice counts from 05-3',()=>{
const cmp=(a,b)=>Math.abs(a-b)<1e-8?2:a>b?0:1;
const varies=(a,b,c,d)=>{assert.notEqual(cmp(a,b),cmp(c,d));return 3;};
const keys=[];
// 05-3, independent values for quant-1012…1073 (ordinal where no printed number survives).
{
  const star=(a,b)=>a*a/b+b*b/a, phi=t=>2*t*t-3*t;
  const byWeight=Array.from({length:6},(_,i)=>i+1).filter(x=>(48-7*x)%5===0);
  assert.deepEqual(byWeight,[4]);
  const ages=[28,28,28,28,28,32];
  const xs=Array.from({length:12},(_,i)=>i-6).filter(x=>-3.2<2*x&&2*x<5.3);
  const points=(a,b,c,d)=>Math.hypot(a-c,b-d);
  near11(points(113,20,128,56),points(89,56,128,56));
  near11(points(128,56,158,128)/6,13);
  near11(rt(13-4*rt(3)),2*rt(3)-1);
  near11((3*rt(5))**2/(2*rt(3))**2,15/4);
  assert(rt(20)<2*rt(6)&&2*rt(6)<5);
  for(let b=-10;b<=10;b++){
    const a=4*b+3;
    assert(a%2!==0&&(a+b)%5!==0&&(a+2*b)%3===0);
    assert.equal(phi(b+1)-phi(b-1),8*b-6);
    assert.equal((-(b**3))**4,(b**2)**6);
  }
  assert.equal(2**6*4**3/8**2,2**6);
  assert.equal(2**11/2**5,2**6);
  assert.equal(5**15*5**2/(5**3)**4,5**5);
  keys.push(cmp(16+4,16+1),cmp(13/16,.812),cmp(2*9**10,27**7),cmp((4+2+3+1)*2,21),
    cmp(rt(9+16),3+4-2),cmp(rt(18*50),32),cmp(1/7+1/8+1/9+1/10+1/11,3/4),cmp(star(2,-4),star(4,-2)),
    cmp(points(45,125,135,24),points(225,125,135,24)),cmp(ages.reduce((a,b)=>a+b,0)/6,28),cmp(2+5/6-1/3,2.5),
    cmp(12**8,2**16*3**7),cmp(2*(2*1-7)+15,2*(3-7)+15),cmp(205,182),cmp(2*rt(12)-rt(3),rt(24)),
    cmp(200+122,174+148),cmp(48*.15,7.5),cmp((1-rt(81))/2,-5),cmp((6+9)/(2+3),3),cmp(2*(3-1)**2,0),
    cmp(rt(8)+rt(18),2*rt(13)),cmp(2/5-1/3,1/16),cmp((3+1/3)*6/5,4),cmp(2-3*(1-6),18),
    cmp(Math.abs(3-4),3+4),varies(3,2,1.5,2),varies(6,7,8,7),cmp((-1.2-.3)/(-.75),17/8),cmp(1-1/6-3/8,3/8),
    -6-4*(-3),.56/.08*4.8,'2⁶','I,III','18π',7*4,0,'√20<2√6<5','2⁶',
    cmp(rt(3**6-1+1),26),cmp(36/3*2,36/6),'15/4',varies(10,5,-10,5),rt(13**2-5**2),
    2*9/3-3,'8x−6','2d/(t−3)','II,III',15/(1-.2-.25-.3),'19/28',(-8-12)/(-4),'5⁵',xs.length,'2√3−1',
    10*(100*.45+2),cmp(16,rt(256)),varies(5*.5,5/.5,5*2,5/2),2,cmp(65,180-55-65),cmp(4.1-(-2.1),6),
    4+(48-7*4)/5,(285-235)/2,Math.abs(6*6-4*3)/2);
}
assert.equal(keys.length,62);check(1012,keys);});
