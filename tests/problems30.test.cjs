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
