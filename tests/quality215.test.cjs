'use strict';

const assert=require('node:assert/strict');
const {test}=require('node:test');
const selection=require('../question-selection19');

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
