'use strict';

const {test}=require('node:test');
const assert=require('node:assert/strict');
const bank=require('../bank-server');
const {teacherRows}=require('../managed-question-bank17-server');
const selection=require('../question-selection19');
const {valid}=require('../answer-explanation1944');
const {inspect}=require('../question-audit-server');

const isNew=row=>String(row.id).startsWith('ort217b-');
const active=teacherRows(null,'ky');
const batch=active.filter(isNew);
const earlier=active.filter(row=>!isNew(row));
const display=row=>row.kind || row.sec;
const byId=Object.fromEntries(batch.map(row=>[row.id.replace(/^ort217b-/,''),row]));

test('240 questions are distinct across all public practice, linked to skills and complete',()=>{
  assert.equal(batch.length,240);
  const counts={A:40,B:40,analogy:50,completion:30,D:50,E:30};
  for (const [kind,count] of Object.entries(counts)) assert.equal(batch.filter(row=>display(row)===kind).length,count,kind);
  assert.deepEqual(inspect(batch,'ky').findings,[]);
  const families=new Map();
  const passages=new Map();
  for (const [i,row] of batch.entries()) {
    assert.equal(bank.byId[row.topicId]?.sec,row.sec,row.id);
    assert.equal(row.origin,'original',row.id);
    assert(valid(row,row.solution),row.id);
    assert(!selection.conflicts(row,earlier),row.id);
    assert(!selection.conflicts(row,batch.slice(0,i)),row.id);
    families.set(row.skillFamilyId,(families.get(row.skillFamilyId) || 0)+1);
    if (row.sec==='A') {
      assert.equal(row.columns.length,2,row.id);
      assert(row.preserveOptionOrder,row.id);
    }
    if (['C','D','E'].includes(row.sec)) {
      assert.equal(row.options.length,4,row.id);
      assert.equal(row.solution.options[row.answer],row.solution.reason,row.id);
    }
    if (row.kind==='completion') {
      const words=row.options[row.answer].split(' / ');
      assert.equal(words.length,(row.question.match(/____/g) || []).length,row.id);
      let next=0;
      assert.equal(row.solution.filled,row.question.replace(/____/g,()=>words[next++]).replace(/ +([.,;])/g,'$1'),row.id);
    }
    if (row.sec==='D') {
      if (!passages.has(row.passageId)) passages.set(row.passageId,[]);
      passages.get(row.passageId).push(row);
    }
  }
  assert.equal(families.size,24);
  assert([...families.values()].every(count=>count===10));
  assert.equal(passages.size,10);
  for (const group of passages.values()) {
    assert.equal(group.length,5);
    assert.equal(new Set(group.map(row=>row.passage)).size,1);
    assert.equal(new Set(group.map(row=>row.skillFamilyId)).size,5);
  }
});

const compare=(...pairs)=>{
  const directions=new Set(pairs.map(([a,b])=>a>b?0:a<b?1:2));
  return directions.size===1?[...directions][0]:3;
};
const sum=values=>values.reduce((acc,value)=>acc+value,0);
const mean=values=>sum(values)/values.length;
const group=(family,keys,expectations)=>{
  assert.equal(keys.length,10);
  for(const [i,key] of keys.entries()) {
    const row=byId[family+'-'+key];
    const expectation=expectations[i];
    if(row.sec==='A') assert.equal(row.answer,expectation,row.id);
    else assert.equal(row.options[row.answer].replaceAll('−','-'),String(expectation).replaceAll('−','-').replace('.',','),row.id);
  }
};

test('all new comparison keys match arithmetic, geometry or distinct admissible cases',()=>{
  group('a-exponent-bounds',[
    'same-root','fractional-base','two-log-bases','opposite-logs','range-log','product-exponents',
    'power-reciprocal','shared-variable','compare-by-square','inverse-scaled'
  ],[
    compare([2**3,2**4]),compare([.6**4,.6**2]),compare([Math.log2(8),Math.log2(8)/2]),
    compare([-2,2]),compare([Math.log(3)/Math.log(4),1],[Math.log(8)/Math.log(4),1]),
    compare([9**3,81*9]),compare([9,9*Math.sqrt(3)]),compare([4**2,2**4],[5**2,2**5]),
    compare([9*6,4*13]),compare([Math.sqrt(81),8])
  ]);
  group('a-coordinate-invariance',[
    'swap-axis','diamond-lengths','square-turned','rect-diagonal-compare','equidistant-center',
    'isosceles-base','shift-origin','symmetric-area','same-circle-arcs','shift-and-scale'
  ],[
    compare([Math.hypot(6,4),Math.hypot(4,6)]),compare([Math.hypot(12,5),12+5]),
    compare([Math.hypot(2,4),4]),compare([7**2+7**2,100],[4**2+10**2,100]),
    compare([Math.hypot(4,7),Math.hypot(-4,7)], [Math.hypot(4,0),Math.hypot(-4,0)]),
    compare([8,2*Math.hypot(4,3)]),compare([Math.hypot(-3,4),Math.hypot(-1,3)]),
    compare([6*Math.abs(4)/2,6*Math.abs(-4)/2]),compare([Math.sqrt(25-16),Math.sqrt(25-9)]),
    compare([Math.hypot(3,4),2*Math.hypot(1.5,2)])
  ]);
  group('a-sign-logic',[
    'negative-denominator','negative-factor-order','square-inside-interval','mixed-product','odd-plus-even',
    'bounded-ratio','sum-factors','inverse-order','bound-combination','sign-central'
  ],[
    compare([(-5+2)/(-5),1]),compare([-2*-3,2*-3+1]),compare([(-.5)**3,-.5]),
    compare([(1-4)**2,4**2]),compare([1+2,0],[1-2,0]),compare([(5-3)/(5+3),0]),
    compare([4-2,2]),compare([1/-4,-1/2]),compare([2.5-1.5,2],[3.5,2]),
    compare([4+(-4),4*(-4)],[-4+4,-4*4])
  ]);
  group('a-statistical-limits',[
    'clipped-mean','weighted-threshold','threshold-mean','remove-extreme','two-gaps',
    'rank-by-headcount','median-workload','rank-shift','average-vary','constant-half'
  ],[
    compare([6*11-5*9,20]),compare([(6*16+9*11)/15,13]),compare([mean([4.1,4.1,12.1,12.1]),8]),
    compare([18-5,13-7]),compare([9-5,4],[9-2,4]),compare([5+2+1,1+4]),
    compare([2,(4+5*2+2*3+4)/13]),compare([2*13-5,20]),
    compare([mean([1,8,9]),8],[mean([7,8,12]),8]),compare([7,mean([7,7,7,7,7,7,8,9])])
  ]);
});

test('all 40 problem keys match independently computed answers',()=>{
  group('b-frequency-inference',[
    'bus-hidden','queue-median','odd-sample-mode','omit-tallies','difference-buckets','unknown-middle',
    'clipped-queue','median-lower-bounds','two-means','book-half'
  ],[
    (2*12+(10-2-3-1)*18+3*24+30)/10,4,7,(4*17+22+30)/6,4+3,2*12-14,
    mean([2,2,2,4,4,4,4,4]),sum([1,2,6,7,8]),(8*19+12*22)/20,'5/13'
  ]);
  group('b-inverse-transform',[
    'nested-price','scale-chain','common-denominator','complement-in-stock','range-reversed',
    'inverse-quote','time-shift-age','linear-combinations','rate-redistribution','scaled-equation'
  ],[
    840/(1.25*.8),3*(3*9-4),(5*2+3*3)/(3-2),36/(.75*2/3),
    sum([0,1,2,3,4,5,6].filter(x=>5<19-3*x&&19-3*x<=14)),146+(17-12)*8,
    6+(36-12)*2/3,2*(19+2)/3-2,Math.round(18/(.6-.45)),(5+3)*35/(2*5-3)
  ]);
  group('b-coordinate-space',[
    'box-diagonal','axis-circle','diagonal-missing-edge','ladder-rise','net-shortest',
    'coordinate-height','radius-through-midpoint','squared-midline','cylinder-section','kite-perimeter'
  ],[
    Math.hypot(2,3,6),(5**2+12**2)+'π',Math.sqrt(17**2-8**2-9**2),'10√2−12',
    Math.min(3**2+16**2,4**2+15**2,12**2+7**2),
    (5-(-3))*(9-2)/2,Math.hypot(6,8)/2,(7**2+24**2)/4,Math.hypot(8,6),'10+4√13'
  ]);
  const iterate=(next,first,count)=>{
    const values=[first];
    while(values.length<count) values.push(next(values.at(-1),values.length));
    return values;
  };
  group('b-recursive-steps',[
    'second-back','toggle-parity','every-other-offset','neighbor-sums','partial-sums','first-ratio',
    'alternating-sums','overlap-reconstruction','short-cycle','subtract-previous'
  ],[
    (61-9)/4,iterate(n=>n%2?n+5:n/2,7,6)[5],iterate((n,i)=>i%2?n*3:n-5,4,5)[4],
    3*2+5*5,5**2+2*5-(4**2+2*4),Math.cbrt(162/6),sum(iterate(n=>15-n,9,8)),
    (48/3)+2*((48-30)/3)/2,iterate(n=>n*n%10,2,21)[20],-3
  ]);
});

test('ten successive practice forms keep skill families, IDs and reading passages separate',()=>{
  for (const [sec,size] of [['A',4],['B',4],['C',8],['D',5],['E',3]]) {
    const pool=batch.filter(row=>row.sec===sec);
    const exposures={};
    const previous=[];
    const passages=new Set();
    for (let turn=0;turn<10;turn++) {
      const chosen=selection.scoped(pool,size,{section:sec,language:'ky',exposures,
        seen:selection.recentPractice(previous),rotationHistory:pool,random:()=>0});
      const ids=chosen.map(selection.canonical);
      assert.equal(ids.length,size,sec);
      assert.equal(new Set(chosen.map(row=>row.skillFamilyId)).size,size,sec);
      assert(ids.every(id=>!previous.flat().includes(id)),sec);
      if (sec==='D') {
        assert.equal(new Set(chosen.map(row=>row.passageId)).size,1);
        assert(!passages.has(chosen[0].passageId));
        passages.add(chosen[0].passageId);
      }
      for (const id of ids) exposures[id]=turn+1;
      previous.push(ids);
    }
    assert.equal(new Set(previous.flat()).size,pool.length,sec);
  }
});
