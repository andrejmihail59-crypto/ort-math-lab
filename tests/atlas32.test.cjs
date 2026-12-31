'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
require('../atlas27-catalog');
require('../atlas27-notes');
require('../atlas27-links');
require('../atlas32');
test('all adult bones retain two labels, location/function notes, neighbours and distinct Latin labels',()=>{
 const bones=AG_ATLAS27.filter(row=>!row.system);
 const names=bones.map(AG32_ATLAS.latin);
 assert.equal(new Set(names).size,206);
 for(const [i,r] of bones.entries()){
   assert.match(names[i],/^[A-Z]/);
   assert.doesNotMatch(names[i],/undefined/);
   assert.equal(r.label.split('|').length,2);
   assert.ok(AG_ATLAS27_NOTES[r.note].every(t=>t.length>16));
   assert.equal(AG_ATLAS27_LINKS.get(r.key).size===0,r.note==='hyoid');
 }
});
