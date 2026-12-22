'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const lesson=require('../lesson25-server');
test('A lesson carries only whitelisted, bounded model state and vectors',()=>{
  const line={tool:'ink',color:'#8af5dd',points:[[1,2],[3,4]]};
  const base={items:[line],explore:true,locked:true};
  for(const m of require('../lab23-models')){
    const model={id:m.id,values:m.vars.map(v=>v.value),pan:[0,0],yaw:0,tilt:.12,zoom:1,part:-1,playing:false,time:0,split:false};
    assert.deepEqual(lesson({...base,model,owner:'hidden'}),{...base,model},m.id);
    assert.equal(lesson({...base,model:{...model,values:[-Infinity]}}),null);
  }
  for(const items of [[null],[{...line,points:[[NaN,2],[9,3]]}],[{...line,tool:'formula',text:'<img>'}],Array(151).fill(line),
    [{...line,points:Array(3001).fill([1,1])}],[{...line,color:'url(*)'}]])assert.equal(lesson({items}),null);
});
