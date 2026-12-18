'use strict';
const test=require('node:test'), assert=require('node:assert/strict');
const managed=require('../managed-question-bank17-server');
const subjects=require('../subjects-server');
const {gradeSubject}=require('../learning16-server');
const {randomUUID}=require('node:crypto');

test('Journey originals clear the public quality gate and share language-independent exposure keys',()=>{
  const sets=['ky','ru'].map(language=>managed.teacherRows(null,language).filter(q=>String(q.id).startsWith('ort23-')));
  assert.deepEqual(sets[0].map(q=>q.canonicalId),sets[1].map(q=>q.canonicalId));
  for(const rows of sets){
    assert.equal(new Set(rows.map(q=>q.canonicalId)).size,21);
    for (const q of rows){
      assert.equal(new Set(q.options).size,q.sec==='B'?5:4);
      assert.ok(q.options[q.answer] && q.explanation.length>30 && q.topicId && q.practiceOnly);
    }
    assert.deepEqual(rows.slice(0,4).map(q=>q.answer),[1,2,0,3]);
    const ways=n=>n<=1?1:ways(n-1)+ways(n-2);
    const digits=Array.from({length:125},(_,i)=>i+1).join('').length;
    const tens=Array.from({length:90},(_,i)=>i+10).filter(n=>n%10+Math.floor(n/10)===11&&n-Number([...String(n)].reverse().join(''))===27);
    assert.deepEqual(rows.slice(4,12).map(q=>q.options[q.answer]),[String(6/(4-2)*(5+2)),'3/5',String(Number((2/(1/12+1/18)).toFixed(1))).replace('.',',').slice(0,4),String(digits),'8','9',String(tens[0]),String(ways(5))]);
  }
});
test('Journey subject extensions retain valid grade indices and independently solved geometry and physics',()=>{
  let total=0;
  for(const [subject,bank] of Object.entries(subjects)){
    const rows=bank.activeRows.filter(row=>row[6]?.includes('-j23-'));
    total+=rows.length;
    if(!rows.length) continue;
    const responses=rows.map(row=>{
      assert.equal(new Set(row[2]).size,4);
      assert.ok(row[2][row[3]] && row[4].length>25 && row[5]);
      return [bank.rows.indexOf(row),row[3]];
    });
    assert.equal(gradeSubject({subject,responses,elapsed:40,id:randomUUID()}).correct,rows.length);
    const keys=Array.from(rows,row=>row[2][row[3]]);
    if(subject==='math')assert.deepEqual(keys,[(150/6)**1.5,Math.hypot(3,4,12),4/4,Math.hypot(2,3,6),'100π',48*3/36,'54π',2**3+7**3].map(String));
    if(subject==='physics')assert.deepEqual(keys,[String((17-5)/4),String(20**2/20),'4/3',String(1000*.7),2*(90-25)+'°','2,4']);
    if(subject==='geography') assert.deepEqual(keys,['9','1:300 000','50','3°S 70°E','11:20','25°','380','20','5%']);
  }
  assert.equal(total,40);
});
