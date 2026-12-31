'use strict';
const assert=require('node:assert/strict'),test=require('node:test'),fs=require('node:fs');
const managed=require('../managed-question-bank17-server');
const {testConflicts,canonical}=require('../question-selection19');
const ledger=fs.readFileSync(require.resolve('../docs/review32.csv'),'utf8').trim().split('\n').slice(1).map(l=>l.split(','));
const norm=s=>s.toLowerCase().replace(/ё/g,'е').split(/\s*:\s*/).sort().join(':');
test('32 · all reviewed ambiguities stay archived in both editions and overlapping pairs never co-occur',()=>{
 for(const lang of ['ky','ru']){
  const all=managed.teacherRows(null,lang),rows=all.filter(q=>q.sec==='C');
  for(const [id,,decision] of ledger){
    const row=all.find(q=>canonical(q)===id);
    if(decision==='ARCHIVED'){
      const old=managed.view(null,lang,id+'-'+lang);
      assert.equal(old.status,'archived');
      assert(!row);
      assert(rows.some(r=>canonical(r)===old.editorial.replacement));
    }else if(id.includes('pair-')){
      assert(row,id);
      const stem=norm(row.question);
      for(const other of rows){
        if(row===other||![other.question,...other.options].some(s=>norm(s)===stem))continue;
        assert(testConflicts(row,[other]),id+' and '+other.id);
        assert(testConflicts(other,[row]),other.id+' and '+id);
      }
    }
  }
 }
});
test('32 · recompute legacy answers 450–460 and check paired options',()=>{
 const range=n=>Array.from({length:n},(_,i)=>i+1);
 const abc=range(999).filter(n=>n>=100&&[...String(n)].reduce((a,b)=>a*b,1)===12);
 const paths=(x,y)=>x===2&&y===1?0:x===4&&y===3?1:(x<4?paths(x+1,y):0)+(y<3?paths(x,y+1):0);
 const ab=range(15).filter(a=>range(a-1).some(b=>a*a-b*b===15));
 const expected=[(2+3+2.25)*4*80,18*3*5/3,abc.length,range(5).find(x=>(x+3)**2+4===(x-5)**2+36),paths(0,0),
   4*3**2+3/2,9*(16-4),4*15/6,range(9).filter(k=>26*k+17*(9-k)<=190).at(-1),ab.reduce((a,b)=>a+b),15/3+2-2*(12/4-1)];
 for(const lang of ['ky','ru']){
   const rows=managed.teacherRows(null,lang);
   expected.forEach((value,i)=>{
     const q=rows.find(r=>canonical(r)==='ort26-quant-'+(450+i));
     const answers=q.options.map(s=>Number(s.replace('−','-').replace(',','.')));
     assert.equal(answers[q.answer],value,q.id);
     assert.equal(answers.filter(n=>n===value).length,1);
   });
 }
});
