'use strict';

const {test}=require('node:test');
const assert=require('node:assert/strict');
const bank=require('../bank-server');
const managed=require('../managed-question-bank17-server');
const selection=require('../question-selection19');
const {valid}=require('../answer-explanation1944');
const {inspect}=require('../question-audit-server');

const active=managed.teacherRows(null,'ky');
const isNew=row=>String(row.id).startsWith('ort217-');
const batch=active.filter(isNew);
const earlier=active.filter(row=>!isNew(row));
const section=row=>row.kind || row.sec;
const byId=Object.fromEntries(batch.map(row=>[row.id.replace(/^ort217-/,''),row]));
const compare=(...pairs)=>{
  const relations=new Set(pairs.map(([a,b])=>a>b?0:a<b?1:2));
  return relations.size===1?[...relations][0]:3;
};
const range=(first,last)=>Array.from({length:last-first+1},(_,i)=>first+i);
const remainder=(n,m)=>((n%m)+m)%m;
const chooseTwo=n=>n*(n-1)/2;

test('the new Kyrgyz batch is active, unique, correctly grouped and has complete explanations',()=>{
  assert.equal(batch.length,200);
  const counts={A:40,B:40,analogy:30,completion:20,D:40,E:30};
  for (const [kind,count] of Object.entries(counts)) assert.equal(batch.filter(row=>section(row)===kind).length,count,kind);
  assert.deepEqual(inspect(batch,'ky').findings,[]);
  for (const [i,row] of batch.entries()) {
    assert.equal(bank.byId[row.topicId]?.sec,row.sec,row.id);
    assert.equal(row.origin,'original',row.id);
    assert(valid(row,row.solution),row.id);
    assert(!selection.conflicts(row,earlier),row.id);
    assert(!selection.conflicts(row,batch.slice(0,i)),row.id);
    if (row.sec==='A') {
      assert.equal(row.columns.length,2);
      assert(row.preserveOptionOrder);
    }
    if (['C','D','E'].includes(row.sec)) {
      assert.equal(row.options.length,4);
      assert.equal(row.solution.options[row.answer],row.solution.reason);
    }
    if (section(row)==='completion') {
      const words=row.options[row.answer].split(' / ');
      assert.equal(words.length,(row.question.match(/____/g) || []).length);
      let next=0;
      assert.equal(row.solution.filled,row.question.replace(/____/g,()=>words[next++]).replace(/ +([.,;])/g,'$1'));
    }
  }
  const passages=new Map();
  for (const row of batch.filter(row=>row.sec==='D')) {
    if (!passages.has(row.passageId)) passages.set(row.passageId,[]);
    passages.get(row.passageId).push(row);
  }
  assert.equal(passages.size,8);
  for (const group of passages.values()) {
    assert.equal(group.length,5);
    assert.equal(new Set(group.map(row=>row.passage)).size,1);
    assert.equal(new Set(group.map(row=>row.skillFamilyId)).size,5);
  }
});

test('all 40 two-column comparisons match independent calculations or boundary witnesses',()=>{
  const expectations={
    'a-interval-operation':compare([-4,0],[-10,0]),
    'a-piece-at-boundary':compare([3+3,2*1+5]),
    'a-positive-switch':compare([Math.abs(-2+2),Math.abs(-2)+Math.abs(2)]),
    'a-divide-by-unknown':compare([1/(1+1),0],[-1/(1+1),0]),
    'a-involution':compare([4-2*(4-2),4-2]),
    'a-folded-interval':compare([8-4,(4-3)+(8-3)]),
    'a-distributive-counter':compare([(2+3+2*3)*2+1,2+(3+1+3)+2*(3+1+3)]),
    'a-rounded-output':compare([Math.floor(3/6),1],[Math.floor(15/6),1]),
    'a-slope-sign':compare([2**2-12-(3**2-18),4**2-24-(3**2-18)]),
    'a-neutral-composite':compare([2*5-(2*5-7),12-5],[2*12-(2*12-0),12-12]),
    'a-adjacent-remainders':compare([remainder(7+5,4),remainder(7-1,4)]),
    'a-pairs-same-parity':compare([2*chooseTwo(3),3*3]),
    'a-divide-reverse':compare([remainder(731-137,99),0]),
    'a-integer-interval':compare([range(7,11).length,range(7,10).length]),
    'a-box-division':compare([range(0,4).find(r=>remainder(3*r,5)===1),3]),
    'a-even-square':compare([remainder(7,2),1]),
    'a-factor-prime':compare(...[7,11].map(n=>[remainder(n+1,6),remainder(n-1,6)])),
    'a-quotient-step':compare(...range(17,21).map(n=>[Math.floor(n/5),Math.floor(n/7)])),
    'a-product-coprime':compare([Math.max(...range(1,14).filter(n=>210%(n*n)===0)),2]),
    'a-nine-consecutive':compare(...[1,4].map(start=>[4,3].map(divisor=>range(start,start+8).filter(n=>n%divisor===0).length))),
    'a-top-bottom-area':compare([5*6/2,7*6/2]),
    'a-between-diagonals':compare([4*7/2,4*7/2]),
    'a-same-base-parallel':compare([.6**2,1-.6**2]),
    'a-parallel-exterior':compare([63,60]),
    'a-common-height-unknown':compare([4*3/2,6*3/2],[8*3/2,6*3/2]),
    'a-sector-split':compare([80/360,1/4]),
    'a-diagonal-rectangle-strip':compare([10*8/2,10*(8/2)]),
    'a-outer-angle-pin':compare([43+(43+17),100]),
    'a-folded-source-points':compare([Math.hypot(6,6),Math.hypot(6,4)]),
    'a-square-midpoint-distance':compare([Math.hypot(3,3),Math.hypot(6,6)/2]),
    'a-graph-duration':compare([(5+2*(6-4)/(6-2))-2*4/6,4]),
    'a-graph-midpoint':compare([(0+2)/2,6]),
    'a-drop-by-level':compare([6/2+(6+2)/2,6]),
    'a-even-row-median':compare([3,(2+8)/2],[7,(2+8)/2]),
    'a-two-lowest':compare([2*(28-15),25]),
    'a-mean-median-three':compare([(5+8+11)/3,8]),
    'a-multiple-medians':compare([18,19]),
    'a-z-missing-sum':compare([19-(2+2+3+5)-2,4]),
    'a-rounded-average':compare([(4*7.5-15)/3,5]),
    'a-frequency-cumulative':compare([8+3,20-(8+3)])
  };
  assert.equal(Object.keys(expectations).length,40);
  for (const [id,expected] of Object.entries(expectations)) assert.equal(byId[id].answer,expected,id);
});

test('all 40 new problem keys are verified by equations, enumeration or geometric identities',()=>{
  const digits=range(0,4);
  const expectations={
    'b-three-ticket-prices':3*(420/(2+3/2))/2,
    'b-folder-split':(88+12)/5,
    'b-different-boxes':(54-2-5*8)/(12-8),
    'b-bundle-budget':3*(190-2*(2*190-350))+2*(2*190-350),
    'b-shelf-transfer':4*2*18/(3-1),
    'b-blend-volumes':(15*32-15*20)/(50-20),
    'b-borrow-and-rest':(8-4)/(2/5),
    'b-pack-prices':(510+6*15)/10,
    'b-donation-match':5000+(1300-5000*.2)/.1,
    'b-rebate-threshold':(598-46)/.92,
    'b-time-delay-two-meet':21*(90-16)/(16+21),
    'b-moving-steps':1/(1/60+1/40),
    'b-graph-wait-resume':'180/7',
    'b-transfer-run':14/(14/28-10/60),
    'b-speed-half':180/(60/45+120/60),
    'b-river-drift':'10/3',
    'b-pace-pass-direction':800/2-3*800/(5+3),
    'b-laps-after-three':3*400/(8-6)/60,
    'b-crossing-stops':(920+2*60)/(2+3),
    'b-delivery-window':9/((50-20)/60),
    'b-place-codes':digits.flatMap(a=>digits.flatMap(b=>digits.map(c=>[a,b,c])))
      .filter(([a,b,c])=>a!==0&&a!==b&&b!==c&&c!==a&&c%2===0).length,
    'b-line-two-people':5*4*3*2-2*4*3*2,
    'b-rotating-menu':chooseTwo(7)-chooseTwo(4),
    'b-grid-blocked':chooseTwo(5)-2*3,
    'b-three-flags':3*2+3*2,
    'b-two-multiples':range(1,36).filter(n=>(n%4===0)!==(n%6===0)).length,
    'b-restricted-dice':[2,4,6].flatMap(a=>[2,4,6].filter(b=>a+b<=8)).length,
    'b-room-roles':range(1,6).flatMap(a=>range(1,6).filter(b=>a!==b&&a!==2&&b!==1)).length,
    'b-divisibility-final-digit':range(1000,9999).filter(n=>[...String(n)].sort().join('')==='1234'&&n%4===0).length,
    'b-rectangle-odd-area':([1,3].reduce((n,d)=>n+4-d,0))*([1,3].reduce((n,d)=>n+5-d,0)),
    'b-parallel-cross-section':25*2/(2+3),
    'b-area-parallel-trapezoid':75*(1-1/25),
    'b-midpoint-through-center':Math.hypot(5,12)/2,
    'b-half-way-rectangle-axis':'3√13',
    'b-triangle-median-cross':48/3,
    'b-shadow-inside-square':10**2-4*(5*5/2),
    'b-two-shared-bases':9*(4+3+8)/3,
    'b-square-with-inscribed-circle':'64−16π',
    'b-area-intersecting-diagonals':10*24/8,
    'b-tangent-from-point':Math.sqrt(17**2-15**2)
  };
  assert.equal(Object.keys(expectations).length,40);
  for(const [id,actual] of Object.entries(expectations)) {
    const row=byId[id];
    const expected=typeof actual==='number'?Number(actual.toFixed(8)).toString().replace('.',','):actual;
    assert.equal(row.options[row.answer],expected,id);
  }
});

test('successive practice forms rotate new IDs, skills and reading passages',()=>{
  for (const [sec,size,attempts] of [['A',4,10],['B',4,10],['C',5,10],['D',5,8],['E',3,10]]) {
    const pool=batch.filter(row=>row.sec===sec);
    const exposures={};
    const previous=[];
    const passages=new Set();
    for (let turn=0;turn<attempts;turn++) {
      const chosen=selection.scoped(pool,size,{section:sec,language:'ky',exposures,
        seen:selection.recentPractice(previous),rotationHistory:pool,random:()=>0});
      const ids=chosen.map(selection.canonical);
      assert.equal(ids.length,size,sec);
      assert.equal(new Set(chosen.map(row=>row.skillFamilyId)).size,size,sec);
      assert(ids.every(id=>!previous.flat().includes(id)),sec);
      if(sec==='D') {
        assert.equal(new Set(chosen.map(row=>row.passageId)).size,1);
        assert(!passages.has(chosen[0].passageId));
        passages.add(chosen[0].passageId);
      }
      for(const id of ids) exposures[id]=turn+1;
      previous.push(ids);
    }
    assert.equal(new Set(previous.flat()).size,pool.length,sec);
  }
});
