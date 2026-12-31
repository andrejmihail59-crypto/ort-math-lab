'use strict';
const fs=require('node:fs'),vm=require('node:vm'),test=require('node:test'),assert=require('node:assert/strict');
const T=require('three');
const base=require('../lab23-models');
const ctx={AG23_MODELS:base};
vm.runInNewContext(fs.readFileSync(require.resolve('../studies32'),'utf8'),ctx);
vm.runInNewContext(fs.readFileSync(require.resolve('../lab31'),'utf8'),ctx);
const extras=ctx.AG31_DETAILS;
test('standalone specimens preserve the original curriculum and never alias lesson IDs',()=>{
 assert.equal(base.length,76);
 assert.equal(new Set([...base,...extras].map(m=>m.id)).size,base.length+extras.length);
 assert.ok(extras.length>=15);
 for(const lesson of extras){
   assert.ok(base.some(m=>m.id===lesson.parent31&&m.subject===lesson.subject),lesson.id);
   assert.equal(lesson.title.length,2);
   for(const row of lesson.info31){
     assert.equal(row.length,7);
     assert.ok(row.every((v,i)=>i===2||v.trim()));
   }
   const parts=[];
   lesson.build({part:(ky,ru)=>parts.push([ky,ru]),line:()=>{}});
   for(const l of [0,1])assert.equal(new Set(parts.map(row=>row[l])).size,lesson.info31.length);
 }
});
for(const m of extras)test(m.id+' · controls, animated geometry, selectable layers',()=>{
 const [v]=m.vars;
 for(const n of [v.min,v.value,v.max]){
   assert.ok(m.duration(n)>0);
   assert.ok(m.value(n).every(Number.isFinite));
   const meshes=[],motion=[],parts=new Set();
   m.detail31(T,(i,g,c,a,order)=>{
     assert.ok(m.info31[i]);
     const o=new T.Mesh(g,new T.MeshStandardMaterial({color:c,opacity:a??1}));
     parts.add(i);meshes.push(o);return o;
   },fn=>motion.push(fn),[n]);
   assert.equal(parts.size,m.info31.length);
   assert.ok(motion.length);
   for(const t of [0,.25,.43,.5,.75,1]){
     for(const fn of motion)fn(t);
     for(const o of meshes){
       o.updateMatrix();assert.ok(o.matrix.elements.every(Number.isFinite));
       const {normal,position}=o.geometry.attributes;
       assert.ok(position.count>0&&position.array.every(Number.isFinite));
       assert.ok(normal.array.every(Number.isFinite));
     }
   }
   for(const o of meshes){o.geometry.dispose();o.material.dispose()}
 }
});
test('lunar phase fraction, inclination and alignment',()=>{
 const m=extras.find(m=>m.id==='microLuna');
 const meter=(t,n)=>m.readouts(t,n).map(row=>row[1]);
 for(const [t,k] of [[0,0],[.25,50],[.5,100],[.75,50],[1,0]])assert.ok(Math.abs(meter(t,0)[1]-k)<1e-7);
 for(const t of [0,.5]){
   assert.equal(meter(t,0)[3],1);
   assert.equal(meter(t,90)[3],0);
   assert.ok(Math.abs(meter(t,90)[2]-5.145)<1e-7);
 }
});

test('organ mesh picks keep their original bilingual functions and match a specific landmark',()=>{
 const organs=base.filter(m=>m.atlasParts);
 assert.equal(organs.length,7);
 let count=0;
 for(const m of organs){
   const details=ctx.AG31_LANDMARKS(m);
   assert.equal(details.length,m.atlasParts.length);
   count+=details.length;
   for(const [i,row] of details.entries()){
     for(const language of [0,1]){
       assert.ok(row[language+3]?.length>8,m.id+' '+i);
       const name=row[language],explanation=row[language+5];
       assert.equal(name+' — '+explanation,m.atlasParts[i].split('|')[language].replace(/\.$/,''));
     }
   }
   for(const i of [0,1,5,6])assert.equal(new Set(details.map(row=>row[i])).size,details.length);
 }
 assert.equal(count,77);
 const entries=ctx.AG31_LANDMARKS({atlasParts:organs[0].atlasParts.slice().reverse()});
 assert.equal(entries.at(-1)[2],'Atrium dextrum');
});
