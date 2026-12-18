'use strict';

const {test}=require('node:test');
const assert=require('node:assert/strict');
const {byId:topics}=require('../bank-server');
const {teacherRows}=require('../managed-question-bank17-server');
const {valid}=require('../answer-explanation1944');
const {inspect}=require('../question-audit-server');
const selection=require('../question-selection19');

const isNew=row=>String(row.id).startsWith('ort217f-');
const active=teacherRows(null,'ky');
const batch=active.filter(isNew);
const earlier=active.filter(row=>!isNew(row));
const lookup=Object.fromEntries(batch.map(row=>[row.id.slice('ort217f-'.length),row]));
const cmp=(...pairs)=>{
  const directions=new Set(pairs.map(([a,b])=>a>b?0:a<b?1:2));
  return directions.size===1?[...directions][0]:3;
};

test('second 4C increment contains 50 distinct questions, with complete aligned feedback',()=>{
  assert.equal(batch.length,50);
  assert.deepEqual(inspect(batch,'ky').findings,[]);
  const counts={A:10,B:20,analogy:10,E:10};
  for(const [kind,count] of Object.entries(counts)) assert.equal(batch.filter(r=>(r.kind || r.sec)===kind).length,count,kind);
  for(const [i,row] of batch.entries()) {
    assert.equal(topics[row.topicId]?.sec,row.sec,row.id);
    assert(valid(row,row.solution),row.id);
    assert(!selection.conflicts(row,earlier),row.id);
    assert(!selection.conflicts(row,batch.slice(0,i)),row.id);
    if(row.sec==='A') {
      assert.equal(row.columns.length,2,row.id);
      assert(row.preserveOptionOrder,row.id);
    }
  }
});

test('30 mathematics keys match independent calculations and sample-space checks',()=>{
  const a={
    'operand-order':cmp([7,6],[10,6]),
    'fraction-line':cmp([2*3.2+1,8],[2*4+1,8]),
    'coupled-rest':cmp([4*(8-3),3-8+25]),
    'sum-order':cmp([5+4,8],[5+4.5,8]),
    'integer-limits':cmp([[2,3,4,5].find(m=>16<5*m&&5*m<21),4]),
    'square-expand':cmp([(2+5)**2,2**2+5**2],[(.1+1)**2,.1**2+1]),
    'lower-magnitude':cmp([(-3)**2,16],[(-3.9)**2,16]),
    'root-order':cmp([4.1**2-8,8],[6**2-8,8]),
    'squared-sum':cmp([(3-3)**2,3**2+(-3)**2]),
    'centered-quadratic':cmp([2*(2-4)+4,0],[3*(3-4)+4,0])
  };
  for(const [name,answer] of Object.entries(a)) assert.equal(lookup['a-bounded-algebra-'+name].answer,answer,name);
  const n=[1,2,3,4,5,6];
  const rolls=n.flatMap(x=>n.map(y=>[x,y]));
  const tosses=[0,1].flatMap(x=>[0,1].flatMap(y=>[0,1].map(z=>x+y+z)));
  const b={
    'b-sample-space':{
      'restricted-colors':'5/'+(10-3),'without-return':'2/'+(10-1),
      'even-die-condition':'1/'+n.filter(i=>i%2===0).length,
      'one-head-three':tosses.filter(i=>i===1).length+'/'+tosses.length,
      'complement-two-dice':rolls.filter(([x,y])=>x===6||y===6).length+'/'+rolls.length,
      'unordered-pair':'1/'+(rolls.filter(([x,y])=>x<y).length/rolls.filter(([x,y])=>x<y&&x+y===7).length),
      'biased-count':8/(2/5)-8,'two-ordered-distinct':'1/'+(4*3),'mixed-weekdays':'1/'+(7*6/2),
      'draw-with-replacement':3**2+'/'+10**2
    },
    'b-circular-measure':{
      'closed-ring':((5+2)**2-5**2)+'π','quarter-sector':8**2/4+'π','half-perimeter':'7π+'+(2*7),
      'area-ratio-back':20*Math.sqrt(9/25),'equal-area-sectors':6**2*120/4**2,
      'tile-and-circle':(40/4/2)**2+'π','sector-arc-known':360*3/(2*9),
      'intersection-segment':6**2/4+'π−'+6**2/2,'axis-radius':Math.sqrt(36)*2-Math.sqrt(36),
      'radial-margin':Math.sqrt(81)-12/2
    }
  };
  for(const [family,items] of Object.entries(b)) for(const [name,answer] of Object.entries(items)) {
    const row=lookup[family+'-'+name];
    assert.equal(row.options[row.answer],String(answer),row.id);
  }
});

test('ten successive forms exhaust each family before reuse',()=>{
  for (const [sec,size] of [['A',1],['B',2],['C',1],['E',1]]) {
    const pool=batch.filter(row=>row.sec===sec), exposure={}, history=[];
    for (let generation=0;generation<10;generation++) {
      const form=selection.scoped(pool,size,{section:sec,language:'ky',exposures:exposure,
        seen:selection.recentPractice(history),rotationHistory:pool,random:()=>0});
      assert.equal(form.length,size,sec);
      assert.equal(new Set(form.map(row=>row.skillFamilyId)).size,size,sec);
      const ids=form.map(selection.canonical);
      assert(ids.every(id=>!(id in exposure)),sec);
      for(const id of ids) exposure[id]=generation+1;
      history.push(ids);
    }
    assert.equal(Object.keys(exposure).length,pool.length,sec);
  }
});
