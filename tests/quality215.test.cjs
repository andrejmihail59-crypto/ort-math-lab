'use strict';

const assert=require('node:assert/strict');
const {test}=require('node:test');
const selection=require('../question-selection19');
const {teacherRows}=require('../managed-question-bank17-server');
const {valid}=require('../answer-explanation1944');
const {inspect}=require('../question-audit-server');

test('authored sibling tasks rotate across attempts without becoming bank duplicates',()=>{
  const row=(id,sec,skillFamilyId,extra={})=>({id,sec,skillFamilyId,question:'Prompt '+id,level:'Орто',...extra});
  const old=row('old','B','rate');
  const fresh=row('fresh','B','rate');
  const already=row('already','B','algebra');
  const separate=row('separate','B','geometry');
  assert(!selection.conflicts(fresh,[old]));
  assert(selection.testConflicts(fresh,[old]));
  assert.deepEqual(selection.select([old,fresh,separate],3,{random:()=>0}).map(x=>x.id),['old','separate']);
  const round=selection.select([old,fresh,already],1,{
    exposures:{old:1,already:1},seen:['old'],rotationHistory:[old],random:()=>0
  });
  assert.equal(round[0].id,'fresh');

  const reading=[row('first','D','evidence',{passageId:'1',passage:'One'}),
    row('second','D','evidence',{passageId:'2',passage:'Two'}),
    row('third','D','reading-tone',{passageId:'3',passage:'Three'})];
  assert.deepEqual(selection.reading(reading,3,{random:()=>0}).map(x=>x.id),['first','third']);
  assert.deepEqual(selection.reading(reading,2,{exposures:{second:1},rotationHistory:[],random:()=>0}).map(x=>x.id),['first','third']);
});

test('option shuffling keeps the answer and distractor feedback paired and preserves fixed order',()=>{
  const row={options:['one','two','three','four'],answer:2,shuffleOptions:true,
    solution:{options:['why one','why two','why three','why four']}};
  const shuffled=selection.shuffleOptions(row,()=>0);
  assert.notDeepEqual(shuffled.options,row.options);
  assert.equal(shuffled.options[shuffled.answer],'three');
  assert.equal(shuffled.solution.options[shuffled.answer],'why three');
  assert.deepEqual(row.options,['one','two','three','four']);
  for (const fixed of [{...row,columns:['1','2']},{...row,preserveOptionOrder:true},{...row,shuffleOptions:false}]) {
    assert.equal(selection.shuffleOptions(fixed,()=>0),fixed);
  }
});

test('the first authored cohort contains ten distinct, validated questions per skill',()=>{
  const numeric={
    'market-base':100*(1500-1200)/1500+'%',
    'missing-reference':String(192/(1-.2)),
    'humidity-meaning':100*(60-50)/50+'%',
    'weighted-shares':100*(19+23)/(20+40)+'%',
    'opposite-rate':Math.round(100*(1/.8-1))+'%',
    'two-changes':Math.round(100*(1.2*.85-1))+'%',
    'whole-or-subgroup':100*.4*.3+'%',
    'constant-mass':100*(600*.24)/(600-120)+'%',
    'undo-fee':Math.round(1400/1.12).toLocaleString('fr').replace(/\s/u,' '),
    'threshold-admissions':String(Array.from({length:25},(_,x)=>x).find(x=>10*(27+x)>=7*(45+x))),
    'two-directions':String(24/(30/3+(24-18)/3)),
    'moving-average':String(24/(12/36+12/18)),
    'delayed-start':String(18*(12*.5)/(18-12)),
    'stop-included':String((60+36)/(60/40+.5+36/36)),
    'reference-direction':String((24/2-24/4)/2),
    'route-switch':((12+12*(42-12-18*.5)/30).toFixed(1)).replace('.',','),
    'equal-time-legs':String((30+42)*45/60),
    'time-gap-trip':String(.5*60*90/(90-60)),
    'runner-lap':String(480/(180-120)),
    'distance-table':String((9-6)*60/15)
  };
  function compare(pairs) {
    const outcomes=new Set(pairs.map(([a,b])=>a>b?0:a<b?1:2));
    return outcomes.size>1?3:[...outcomes][0];
  }
  const comparison={
    'strict-negative':compare([-3,-10].map(x=>[1/x,0])),
    'two-root-possibilities':compare([-4,4].map(y=>[y+3,1])),
    'complement-bounds':compare([61,75,99].map(n=>[n,100-n])),
    'integer-separation':compare([[1,0],[-4,-5],[6,3]].map(([m,n])=>[2*m-1,2*n])),
    'sum-square-gap':compare([[2,4],[.5,1],[1,1]].map(([a,b])=>[(a+b)**2,a*a+b*b])),
    'borderline-geometry':compare([3,4,6].map(a=>[a*(12-a),32])),
    'fixed-mean-sum':compare([[12*5-8,52]]),
    'logistic-floor':compare([48,50,52].map(n=>[n%6,3])),
    'ratio-fixed-total':compare([[10*2/(2+3),5]]),
    'intersection-bound':compare([[4-3,0],[9-1,0]])
  };
  for (const language of ['ky','ru']) {
    const active=teacherRows(null,language);
    const additions=active.filter(row=>String(row.id).startsWith('ort215-'));
    assert.equal(additions.length,language==='ky'?70:30);
    assert.deepEqual(inspect(additions,language).findings,[]);
    const groups=new Map();
    const old=active.filter(row=>!additions.includes(row));
    for (const row of additions) {
      assert(valid(row,row.solution),row.id);
      assert.equal(row.origin,'original');
      assert(!selection.conflicts(row,old),row.id);
      const group=groups.get(row.skillFamilyId)||[];
      assert(!selection.conflicts(row,group),row.id);
      groups.set(row.skillFamilyId,[...group,row]);
      if (row.sec==='A') assert.equal(row.answer,comparison[row.canonicalId.slice(7)],row.id);
      if (row.sec==='B') assert.equal(row.options[row.answer],numeric[row.canonicalId.slice(7)],row.id);
    }
    assert.equal(groups.size,language==='ky'?7:3);
    for (const group of groups.values()) assert.equal(group.length,10);
    const exposures={};
    for (let i=0;i<10;i++) {
      const chosen=selection.select(additions,groups.size,{exposures,rotationHistory:additions,random:()=>0});
      assert.equal(chosen.length,groups.size);
      assert.equal(new Set(chosen.map(row=>row.skillFamilyId)).size,groups.size);
      for (const row of chosen) {
        assert.equal(exposures[selection.canonical(row)],undefined,row.id);
        exposures[selection.canonical(row)]=1;
      }
    }
  }
});
