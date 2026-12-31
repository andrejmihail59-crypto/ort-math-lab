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

test('every atlas organ and bone points to a selectable study without inventing a tissue for an individual bone',()=>{
 const {readFileSync}=require('node:fs'),vm=require('node:vm');
 const ctx={AG23_MODELS:require('../lab23-models')};
 for(const file of ['studies32','lab31'])vm.runInNewContext(readFileSync(require.resolve('../'+file),'utf8'),ctx);
 const keys=new Set([...ctx.AG23_MODELS,...ctx.AG31_DETAILS].map(x=>x.id));
 for(const item of AG_ATLAS27)assert.ok(keys.has(AG32_ATLAS.route(item)),item.key);
 for(const [note,scene] of [['frontal','microDiploe'],['femur','microKnee'],['skin','microSkin'],['kidney','microKidney']])
   assert.equal(AG32_ATLAS.route(AG_ATLAS27.find(r=>r.note===note)),scene);
});
