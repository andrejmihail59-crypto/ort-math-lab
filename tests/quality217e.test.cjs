'use strict';

const {test}=require('node:test');
const assert=require('node:assert/strict');
const {teacherRows}=require('../managed-question-bank17-server');
const selection=require('../question-selection19');
const {valid}=require('../answer-explanation1944');
const {inspect}=require('../question-audit-server');

const isNew=row=>String(row.id).startsWith('ort217e-');
const active=teacherRows(null,'ky');
const batch=active.filter(isNew);
const other=active.filter(row=>!isNew(row));

test('50 questions retain both complete excerpts and their exact landmarks and avoid existing duplicates',()=>{
  assert.equal(batch.length,50);
  const passageCounts=new Map();
  const familyCounts=new Map();
  assert.deepEqual(inspect(batch,'ky').findings,[]);
  for(const [i,row] of batch.entries()) {
    assert.equal(row.sec,'D',row.id);
    assert.equal(row.readingRole,'paired',row.id);
    assert(row.practiceOnly,row.id);
    assert.equal(row.passage.split(/^(?:I|II) үзүндү\.$/mu).length,3,row.id);
    assert(valid(row,row.solution),row.id);
    assert.equal(row.solution.options[row.answer],row.solution.reason,row.id);
    assert(!selection.conflicts(row,other),row.id);
    assert(!selection.conflicts(row,batch.slice(0,i)),row.id);
    passageCounts.set(row.passageId,(passageCounts.get(row.passageId) || 0)+1);
    familyCounts.set(row.skillFamilyId,(familyCounts.get(row.skillFamilyId) || 0)+1);
  }
  assert.equal(passageCounts.size,10);
  assert([...passageCounts.values()].every(n=>n===5));
  assert.equal(familyCounts.size,5);
  assert([...familyCounts.values()].every(n=>n===10));
});

test('ten tests give a complete fresh reading pair each time without repeating a skill within a form',()=>{
  const exposures={}, history=[], usedPassages=new Set();
  for(let turn=0;turn<10;turn++) {
    const chosen=selection.scoped(batch,5,{section:'D',language:'ky',exposures,seen:selection.recentPractice(history),
      rotationHistory:batch,random:()=>0});
    assert.equal(chosen.length,5);
    assert.equal(new Set(chosen.map(row=>row.passageId)).size,1);
    assert.equal(new Set(chosen.map(row=>row.skillFamilyId)).size,5);
    const passage=chosen[0].passageId;
    assert(!usedPassages.has(passage),passage);
    usedPassages.add(passage);
    const ids=chosen.map(selection.canonical);
    assert(ids.every(id=>!(id in exposures)));
    for(const id of ids) exposures[id]=turn+1;
    history.push(ids);
  }
  assert.equal(Object.keys(exposures).length,batch.length);
});
