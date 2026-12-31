'use strict';

const {test}=require('node:test');
const assert=require('node:assert/strict');
const {byId:topics}=require('../bank-server');
const {teacherRows}=require('../managed-question-bank17-server');
const {valid}=require('../answer-explanation1944');
const {inspect}=require('../question-audit-server');
const selection=require('../question-selection19');

const isNew=row=>String(row.id).startsWith('ort217d-');
const active=teacherRows(null,'ky');
const batch=active.filter(isNew);
const earlier=active.filter(row=>!isNew(row));
const find=(family,name)=>batch.find(row=>row.id==='ort217d-'+family+'-'+name);
const cmp=(...pairs)=>{
  const outcomes=new Set(pairs.map(([a,b])=>a>b?0:a<b?1:2));
  return outcomes.size===1?[...outcomes][0]:3;
};
const verify=(family,values)=>{
  for(const [name,value] of Object.entries(values)) {
    const row=find(family,name);
    assert(row,name);
    assert.equal(row.sec==='A'?row.answer:row.options[row.answer],value,row.id);
  }
};

test('50 items preserve answer choices, evidence links and rotation of all five families',()=>{
  const counts=new Map();
  assert.deepEqual(inspect(batch,'ky').findings,[]);
  for (const [i,row] of batch.entries()) {
    assert.equal(topics[row.topicId]?.sec,row.sec,row.id);
    assert(valid(row,row.solution),row.id);
    assert(!selection.conflicts(row,earlier),row.id);
    assert(!selection.conflicts(row,batch.slice(0,i)),row.id);
    counts.set(row.skillFamilyId,(counts.get(row.skillFamilyId) || 0)+1);
    if(row.sec==='A') {
      assert.equal(row.columns.length,2,row.id);
      assert(row.preserveOptionOrder,row.id);
    }
    if(row.kind==='completion') {
      let i=0;
      const inserts=row.options[row.answer].split(' / ');
      const filled=row.question.replace(/____/g,()=>inserts[i++]).replace(/ +([.,;])/g,'$1');
      assert.equal(i,inserts.length,row.id);
      assert.equal(filled,row.solution.filled,row.id);
    }
  }
  assert.equal(batch.length,50);
  assert.equal(counts.size,5);
  assert([...counts.values()].every(n=>n===10));
  for(const [sec,size] of [['A',2],['B',1],['C',1],['E',1]]) {
    const pool=batch.filter(row=>row.sec===sec), exposures={}, history=[];
    for(let turn=0;turn<10;turn++) {
      const form=selection.scoped(pool,size,{section:sec,language:'ky',exposures,seen:selection.recentPractice(history),
        rotationHistory:pool,random:()=>0});
      assert.equal(form.length,size,sec);
      assert.equal(new Set(form.map(row=>row.skillFamilyId)).size,size,sec);
      const ids=form.map(selection.canonical);
      assert(ids.every(id=>!(id in exposures)),sec);
      for(const id of ids) exposures[id]=turn+1;
      history.push(ids);
    }
    assert.equal(Object.keys(exposures).length,pool.length,sec);
  }
});

test('all 20 two-column comparisons match independent numerical evaluations',()=>{
  verify('a-quadratic-interval',{
    'root-brackets':cmp([(4-2)*(4-7),0]),
    'reflected-parabola':cmp([9-(-4+1)**2,9-(2+1)**2]),
    'moving-vertex':cmp([9-4**2/4,6]),
    'one-positive-root':cmp([(1+Math.sqrt(1+48))/2,3]),
    'between-root-vertex':cmp([(1-1)**2-4,0],[(3.5-1)**2-4,0]),
    'coefficient-from-intercepts':cmp([12/((-2)*3),0]),
    'shifted-intercept':cmp([2*(-1)**2,3**2]),
    'sum-of-symmetric':cmp([(1**2-8+3)+(7**2-56+3),2*(4**2-8*4+3)]),
    'two-negative-sides':cmp([(-6+5)*(-6+1),0]),
    'parabola-range':cmp([8,8-(2-3)**2+1])
  });
  verify('a-modulus-distance',{
    'unlike-sign':cmp(...[-8,-7,-6,-5].map(t=>[Math.abs(t+4)+4,-t])),
    'two-points':cmp([Math.abs(6-2)+Math.abs(6-10),6]),
    'to-left':cmp(...[-8,-7,-6,-5,-4].map(x=>[Math.abs(x+3),Math.abs(x-1)])),
    'artificial-range':cmp([0,2],[4,2]),
    'one-sided':cmp(...[-1,1].map(y=>[Math.abs(y+3)-Math.abs(y-3),0])),
    'triangle-inequality':cmp([Math.abs(6-8),6+8],[Math.abs(9-3),9+3]),
    'unknown-root':cmp([Math.abs(4-7),4]),
    'middle-and-edge':cmp(...[1,7].map(q=>[Math.abs(q-4),3])),
    'symmetric-sum':cmp(...[6,9].map(p=>[Math.abs(p-5)+Math.abs(p+5),2*p])),
    'absolute-difference':cmp(...[1,6].map(y=>[Math.abs(y-y-5)+Math.abs(y+5-y),2*(y+5)]))
  });
});

test('all 10 motion problems match independent interpolation or scheduling',()=>{
  const fastest=[5/25,8/40,4/15];
  verify('b-journey-interpolation',{
    'intersection':String(18/(24/6+(18-6)/6)),
    'sum-start-end':String(Math.abs((24/6)*2-(18+(6-18)*2/6))),
    'differing-distance':String((6-2)-(4-4)),
    'break-length':String([0,4,4,10].slice(1).filter((n,i)=>n===[0,4,4][i]).length*10),
    'estimate-minute':String(24+(36-24)*20/30),
    'last-section-time':['биринчи','экинчи','үчүнчү'][fastest.indexOf(Math.max(...fastest))],
    'return-interval':String(6/((45+15+30)/60)),
    'sliding-average':String((12-2)/((30-10)/60)),
    'catch-after-stop':String(5/6*60),
    'slower-leg-longer':String((10/4-10/5)*60)
  });
});
