'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {school,olympiad} = require('../school-bank22');

test('school and Olympiad practice has unique bilingual work, independently calculated keys and clear solutions',()=>{
  assert.deepEqual(school.map(row=>row.level),Array.from({length:11},(_,index)=>index+1));
  assert.deepEqual(olympiad.map(row=>row.level),[1,1,2,2,3,3]);
  assert.equal(new Set([...school,...olympiad].map(row=>row.id)).size,17);
  const expectedSchool = [
    7+5,62-26,28%5,2*(9-2+4+2)+' см','5/12',400*(1-.25)*(1+.2), (8+6)/(3-1),
    Math.sqrt(13**2-5**2)+' м', (5+Math.sqrt(25-24))/2,'3/4',3*2**2-6
  ];
  assert.deepEqual(school.map(row=>row.options[row.answer]),expectedSchool.map(String));
  const routes = (x,y) => x===1 && y===1 ? 0 : x===3 && y===2 ? 1 :
    Number(x<3)* (x<3?routes(x+1,y):0) + Number(y<2)*(y<2?routes(x,y+1):0);
  const residue = Array.from({length:35},(_,index)=>index+1).find(n=>n%5===2 && n%7===4);
  assert.deepEqual(olympiad.map(row=>Array.isArray(row.options[row.answer])?row.answer:row.options[row.answer]),[
    String(Array.from({length:9},(_,index)=>index+1).reduce((a,b)=>a+b)), '2', 2, String(routes(0,0)), '6', String(residue)
  ]);
  for (const row of [...school,...olympiad]) {
    assert.equal(row.options.length,4);
    for (const value of [row.topic,row.prompt,row.solution])
      assert(value.every(text=>text.trim()),row.id);
  }
});
