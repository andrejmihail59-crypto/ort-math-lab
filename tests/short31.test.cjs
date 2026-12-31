'use strict';
const fs=require('node:fs'),vm=require('node:vm'),test=require('node:test'),assert=require('node:assert/strict');
const env={window:{}};
vm.runInNewContext('Math.random=()=>0;'+fs.readFileSync(require.resolve('../premium31'),'utf8'),env);
const {shortOrder,verbal}=env.window.AG31;
test('timed short exam respects section boundaries and preserves every reading sequence',()=>{
 for(const n of [1,2,3,4,5]){
   const input=[...'ABCDE'].flatMap(sec=>Array.from({length:n},(_,i)=>({sec,i})));
   for(const size of [n,0]){
     const output=Array.from(shortOrder(input,size));
     assert.equal(output.length,input.length);
     assert.equal(new Set(output).size,input.length);
     assert.ok(output.every(row=>input.includes(row)));
     const read=rows=>rows.filter(r=>r.sec==='D');
     assert.deepEqual(read(output),read(input));
     if(size)assert.deepEqual(output.map(r=>r.sec),input.map(r=>r.sec));
     if(n>1)assert.notDeepEqual(output,input);
   }
 }
});
test('the two verbal practice filters do not include other sections',()=>{
 const rows=[{sec:'C',kind:'completion'},{sec:'C',topic:'analogy'},{sec:'D',kind:'completion'},{sectionId:'C',topic:'contrast'}];
 const engine={topicOf:r=>r.topic||''};
 assert.deepEqual(verbal(rows,'C1',engine),[rows[1]]);
 assert.deepEqual(verbal(rows,'C2',engine),[rows[0],rows[3]]);
});
