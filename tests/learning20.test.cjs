'use strict';

const assert = require('node:assert/strict');
const {test} = require('node:test');
const {mapFor} = require('../learning20-server');

test('knowledge map distinguishes missing evidence, progress, mastery, and scheduled review',()=>{
  const empty = mapFor({},'ky');
  assert(empty.topics.every(row=>row.status==='unmeasured' && row.percent===null));
  assert(empty.links.some(([from,to])=>from==='frac' && to==='percent'));
  const history = [{
    language:'ky',date:'2026-12-13T18:00:00.000Z',topics:[
      {key:'frac',answered:3,correct:3},
      {key:'percent',answered:1,correct:0},
      {key:'ratio',answered:3,correct:1}
    ]
  }];
  const user = {diagnostic16:{history}, learning20:{progress:{ky:{linear:{
    attempts:4,last:'2026-12-12T18:00:00.000Z',due:'2026-12-13T18:00:00.000Z',
    items:{a:true,b:true,c:true}
  }}}}};
  const model = mapFor(user,'ky',{now:Date.parse('2026-12-14T00:00:00Z'),archived:['triangle']});
  const index = new Map(model.topics.map(row=>[row.id,row]));
  assert.deepEqual(['frac','percent','ratio','linear'].map(id=>index.get(id).status),
    ['mastered','learning','review','review']);
  assert.deepEqual(['frac','percent','ratio','linear'].map(id=>index.get(id).percent),[100,null,33,100]);
  assert.equal(model.next,'ratio');
  assert(!index.has('triangle'));
  assert(!model.links.some(edge=>edge.includes('triangle')));
  assert(mapFor(user,'ru').topics.every(row=>row.evidence===0));
});
