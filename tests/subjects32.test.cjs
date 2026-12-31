'use strict';
const assert=require('node:assert/strict'),test=require('node:test');
const rows=require('../subject32'),subjects=require('../subjects-server');
const audit=require('../tools/audit-subject32.cjs');
const {gradeSubject}=require('../learning16-server');
const at=(s,n)=>rows.find(r=>r.id==='ort32-'+s+'-'+String(n).padStart(3,'0'));
test('32 · audit every subject in both catalogues, check stable scoring and translations',()=>{
  const stats=audit();
  assert.equal(Object.keys(stats).length,9);
  assert.equal(Object.values(stats).reduce((a,b)=>a+b.added,0),rows.length);
  for(const q of rows){
    assert.equal(q.status,'ACTIVE');
    const bank=subjects[q.subject];
    const index=bank.rows.findIndex(r=>r[6]===q.id);
    const row=bank.rows[index];
    assert(bank.activeRows.includes(row));
    assert(bank.rows.slice(0,index).some(other=>other[0]===q.lesson),q.lesson);
    for(const [source,lang] of [[row,'ky'],[subjects.translation(row),'ru']]){
      const version=q[lang];
      assert.equal(source[1],version.question);
      assert.equal(source[4],version.explanation);
      assert(version.explanation.length>=40,q.id);
      assert.deepEqual([...source[2]],version.options);
      assert.equal(source[3],q.answerIndex);
    }
    for(let j=0;j<4;j++){
      const result=gradeSubject({id:crypto.randomUUID(),subject:q.subject,responses:[[index,j]],elapsed:3});
      assert.equal(result.correct,Number(q.answerIndex===j));
    }
  }
});
test('32 · mathematical and physical checks, independent of stored option indices',()=>{
  function value(s,n){const q=at(s,n);return q.ky.options[q.answerIndex]}
  const near=(a,b)=>assert(Math.abs(a-b)<1e-8);
  near((5*Math.sqrt(3)+3*Math.sqrt(5))/(Math.sqrt(15)+3),Math.sqrt(5));
  assert.equal(value('math',1),String.raw`\(\sqrt{5}\)`);
  near(Math.log2(5)*Math.log(8)/Math.log(25),3/2);
  assert.equal(value('math',2),String.raw`\(\frac32\)`);
  near(Math.log(36-9*3)/Math.log(3),+value('math',3));
  assert.equal(value('math',4),'II, III');
  assert.equal(value('math',5),'b');
  assert.equal(value('math',6),'3n/2');
  near(1/9-1,-8/9);assert.equal(value('math',7),'−8/9');
  near(27/3+27/6,Number(value('physics',1).replace(',','.')));
  assert.equal(value('physics',2),'4');
  assert.equal(value('physics',3),'h₁ = 2h₂');
  near(1/(1/20+1/60),parseInt(value('physics',4)));
});
