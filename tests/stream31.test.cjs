'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {selectStream,select,canonical}=require('../question-selection19');
test('31 · tutor streams without reranking consumed questions or losing duplicate exclusions',()=>{
  const rows=['east','west','north','south','east'].map((question,i)=>({
    id:'row'+i,sec:'B',topic:'coord',question,options:['1','2','3','4','5'],answer:0
  }));
  let calls=0;
  const options={topicMode:true,seen:['row0','row4'],random:()=>++calls/10};
  const stream=selectStream(rows,rows.length,options);
  assert.equal(calls,0);
  const first=stream.next().value;
  assert.equal(calls,rows.length);
  assert.equal(first.question,'west');
  const picked=[first,...stream];
  assert.equal(calls,rows.length);
  assert.equal(new Set(picked.map(x=>x.question)).size,4);
  assert.equal(picked.length,4);
  assert.equal(picked.at(-1).question,'east');
  calls=0;
  assert.deepEqual(picked.map(canonical),select(rows,rows.length,options).map(canonical));
  assert.equal(stream.next().done,true);
});
