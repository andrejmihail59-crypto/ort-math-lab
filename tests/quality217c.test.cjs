'use strict';

const {test}=require('node:test');
const assert=require('node:assert/strict');
const {byId:topics}=require('../bank-server');
const {teacherRows}=require('../managed-question-bank17-server');
const selection=require('../question-selection19');
const {valid}=require('../answer-explanation1944');
const {inspect}=require('../question-audit-server');

const isNew=row=>String(row.id).startsWith('ort217c-');
const active=teacherRows(null,'ky');
const batch=active.filter(isNew);
const earlier=active.filter(row=>!isNew(row));
const lookup=new Map(batch.map(row=>[String(row.id).slice('ort217c-'.length),row]));
const compare=(...pairs)=>{
  const directions=new Set(pairs.map(([a,b])=>a>b?0:a<b?1:2));
  return directions.size===1?[...directions][0]:3;
};
const range=(start,end)=>Array.from({length:end-start+1},(_,i)=>start+i);
const normalize=value=>String(value).replaceAll('−','-').replace('.',',');
function verify(family,names,answers) {
  for(const [i,name] of names.entries()) {
    const row=lookup.get(family+'-'+name);
    if(row.sec==='A') assert.equal(row.answer,answers[i],row.id);
    else assert.equal(normalize(row.options[row.answer]),normalize(answers[i]),row.id);
  }
}

test('100 new exercises have valid explanations and ten distinct members of each skill family',()=>{
  assert.equal(batch.length,100);
  const counts=new Map(), families=new Map();
  for(const [i,row] of batch.entries()) {
    const section=row.kind || row.sec;
    counts.set(section,(counts.get(section) || 0)+1);
    families.set(row.skillFamilyId,(families.get(row.skillFamilyId) || 0)+1);
    assert.equal(topics[row.topicId]?.sec,row.sec,row.id);
    assert(valid(row,row.solution),row.id);
    assert(!selection.conflicts(row,earlier),row.id);
    assert(!selection.conflicts(row,batch.slice(0,i)),row.id);
    if(row.sec==='A') {
      assert.equal(row.columns.length,2,row.id);
      assert(row.preserveOptionOrder,row.id);
    }
    if(section==='completion') {
      const words=row.options[row.answer].split(' / ');
      assert.equal(words.length,(row.question.match(/____/g) || []).length,row.id);
      let next=0;
      assert.equal(row.solution.filled,row.question.replace(/____/g,()=>words[next++]).replace(/ +([.,;])/g,'$1'),row.id);
    }
  }
  assert.deepEqual(Object.fromEntries(counts),{A:30,B:30,analogy:20,completion:10,E:10});
  assert.equal(families.size,10);
  assert([...families.values()].every(count=>count===10));
  assert.deepEqual(inspect(batch,'ky').findings,[]);
});

test('all 30 comparisons match independent arithmetic and boundary cases',()=>{
  verify('a-value-to-unit',[
    'fruit-pack','book-double-offer','meter-price','percent-stock','complimentary-rate','shipping-scale',
    'offer-minimum','daily-compound','subscription-threshold','paired-mass'
  ],[
    compare([4*1.25,5]),compare([600*.8,600-100]),compare([420/3.5,320*100/250]),
    compare([80*15,120*10]),compare([70*130/100,100]),compare([70+6*12,40+9*12]),
    compare([360/.8,460]),compare([800*.15-70,50]),compare([6*50,400],[8*50,400]),
    compare([130*1000/250,300*1000/600])
  ]);
  verify('a-parallel-figures',[
    'midline-sum','area-between-similar','same-midline','triangle-rotation-height','perimeter-triangle-scale',
    'equal-area-perimeters','unfixed-base','trapezoid-fold','ratio-slant','parallelogram-area-cut'
  ],[
    compare([(7+15)/2,10]),compare([4*3/2,8*6/2-4*3/2]),compare([(4+16)/2,(9+11)/2]),
    compare([6*5/2,7*5/2]),compare([Math.sqrt(4/9),2/3]),
    compare([2*(4+9),2*(6+6)]),compare([4,6],[8,6]),compare([6*5/2,6*5/2]),
    compare([6/2,Math.hypot(6,8)/3]),compare([6*4,6*4])
  ]);
  verify('a-graph-or-rate',[
    'meet-speed','fixed-output','workload-matched','moving-mean','opposite-route','unequal-times','waiting-penalty',
    'increasing-average','conditional-faster','reciprocal-time'
  ],[
    compare([12/15,18/20]),compare([10*18/20,10*21/30]),compare([1/15,1/3/5]),compare([20/(30+20),20/(25+25)]),
    compare([45*.5,60*.5]),compare([6/8,10/12]),compare([15/(45/60),20/((45+15)/60)]),
    compare([(2*12+18)/3,14]),compare([18/30,10/20],[18/30,15/20]),compare([1/(1/8+1/12),5])
  ]);
});

test('all 30 problem keys match independent enumeration, set counts or geometry',()=>{
  verify('b-remainder-reconstruction',[
    'meet-two-remainders','masked-last-digit','overflow-batches','cycle-week','common-cycle-shift','predict-a-square',
    'reverse-digit-check','negative-residue','floor-count','even-in-a-stride'
  ],[
    range(30,55).find(n=>n%7===2&&n%5===1),range(0,9).find(n=>(460+n)%9===0),
    (8-5),'жума','10:36',(18**2+1)%5,
    range(10,98).find(n=>Math.floor(n/10)+n%10===9&&10*(n%10)+Math.floor(n/10)-n===27),
    (10-9)%4,range(5,68).filter(n=>n%6===0).length,[13,18,23].find(n=>n%2===0)
  ]);
  verify('b-overlap-groups',[
    'double-club','single-plan','all-and-none','max-double','one-only','three-overlap','paired-exclusions',
    'disjoint-capacity','ratio-overlap','class-no-volleyball'
  ],[
    45-(24+19-9),70-37,18+17-(35-7),22+18-30,26+18-2*11,3*14-3*5+2,24-13,Math.min(19,18),'6/25',30-17-6
  ]);
  verify('b-solid-position',[
    'strict-interior','wall-count','translated-box','cube-integer-interior','floor-projection','short-box-diagonal',
    'edge-projection','equidistant-slices','inner-box-translate','intersection-slice'
  ],[
    '(2; 1; 1)',[0,4,1].filter(n=>n===0||n===4).length,(5-1)*(5-2)*(7-3),
    range(0,5).flatMap(x=>range(0,5).flatMap(y=>range(0,5).map(z=>[x,y,z])))
      .filter(point=>point.every(n=>n>0&&n<5)).length,
    Math.hypot(0,0,7),'3√2','2√5',Math.sqrt(13**2-5**2),'(2; 1; −1)',5*6
  ]);
});

test('ten consecutive forms use each family once per test before reusing any member',()=>{
  for(const [sec,size] of [['A',3],['B',3],['C',3],['E',1]]) {
    const pool=batch.filter(row=>row.sec===sec), exposures={}, history=[];
    for(let attempt=0;attempt<10;attempt++) {
      const form=selection.scoped(pool,size,{section:sec,language:'ky',exposures,seen:selection.recentPractice(history),
        rotationHistory:pool,random:()=>0});
      assert.equal(form.length,size,sec);
      assert.equal(new Set(form.map(row=>row.skillFamilyId)).size,size,sec);
      const ids=form.map(selection.canonical);
      assert(ids.every(id=>!(id in exposures)),sec);
      for(const id of ids) exposures[id]=attempt+1;
      history.push(ids);
    }
    assert.equal(Object.keys(exposures).length,pool.length,sec);
  }
});
