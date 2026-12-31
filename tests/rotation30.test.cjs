'use strict';
const {test}=require('node:test'), assert=require('node:assert/strict');
const {teacherRows}=require('../managed-question-bank17-server');
const {select,verbal,testConflicts,canonical}=require('../question-selection19');
test('30 · prevent analogy stems from recurring even reversed or in another answer',()=>{
 for(const language of ['ky','ru']){
  const pool=teacherRows(null,language).filter(q=>q.sec==='C');
  const pair=n=>pool.find(q=>canonical(q)==='ort26-pair-'+n);
  for(const [a,b] of [['057','104'],['035','208']]){
   for(const [one,two] of [[pair(a),pair(b)],[pair(b),pair(a)]]){
    assert(testConflicts(one,[two]));
    assert.equal(select([one],1,{used:[two]}).length,0);
    assert.equal(select([one,two],2).length,1);
   }
  }
  const seen=[];
  for(let run=0;run<5;run++){
   const selected=verbal(pool,30,{full:true,language,seen,rotationHistory:[],exposures:{}});
   assert.equal(selected.length,30);
   for(const [i,row] of selected.entries()){
    assert.equal(row.kind==='completion'||/^(complete|contrast|cause)/.test(row.topicId),i>=20);
    assert(!testConflicts(row,selected.slice(0,i)),String(row.id));
    assert(!seen.includes(canonical(row)));
    seen.push(canonical(row));
   }
  }
 }
});

test('30 · no mirrored stem and correct pair survive in either active edition',()=>{
 const norm=s=>s.toLowerCase().replace(/ё/g,'е').split(/\s*:\s*/).sort().join(':');
 for(const language of ['ky','ru']){
  const pairs=new Map();
  for(const q of teacherRows(null,language).filter(q=>q.kind==='analogy'&&canonical(q).startsWith('ort26-'))){
   const key=[norm(q.question),norm(q.options[q.answer])].sort().join('/');
   assert(!pairs.has(key),q.id+' mirrors '+pairs.get(key));
   pairs.set(key,q.id);
  }
 }
});

test('30 · matching exponent and ratio tasks cannot occur together across sections',()=>{
  for(const language of ['ky','ru']){
    const pool=teacherRows(null,language);
    for(const [x,y] of [['math-074','quant-354'],['math-074','repair-016'],['quant-099','repair-017'],['quant-354','repair-017'],['repair-016','repair-017'],['quant-384','quant-625'],['quant-392','quant-903'],['quant-024','repair-004'],['quant-062','repair-005'],['math-082','repair-006'],['quant-131','repair-007'],['math-038','repair-008'],['quant-015','repair-009'],['quant-029','repair-010'],['quant-029','repair-012'],['repair-010','repair-012'],['quant-039','repair-011'],['quant-102','repair-013'],['quant-250','repair-014'],['quant-702','repair-015']]){
      const [a,b]=[x,y].map(n=>pool.find(q=>canonical(q)==='ort26-'+n));
      assert(testConflicts(a,[b]));
      assert.equal(select([a],1,{used:[b],geometryLimit:2}).length,0);
      assert.equal(select([b],1,{used:[a],geometryLimit:2}).length,0);
    }
  }
});
