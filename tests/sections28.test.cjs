'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const source=require('node:fs').readFileSync(require.resolve('../lab23-webgl.js'),'utf8');
class Vector2 { constructor(x,y){this.x=x;this.y=y} }
class Vector3 {
  fromBufferAttribute(a,i){[this.x,this.y,this.z]=a.rows[i];return this}
  applyMatrix4(m){this.y+=m.shift;return this}
  dot(v){return v.x*this.x+v.y*this.y+v.z*this.z}
}
const trace=new Function('T',source.slice(source.indexOf('function tracePlane('),source.indexOf('export function create('))+';return tracePlane')({Vector2,Vector3});
const cube=Array.from({length:8},(_,i)=>[1,2,4].map(bit=>i&bit?1:-1));
const indices=[0,1,3,0,3,2,4,5,7,4,7,6,0,1,5,0,5,4,2,3,7,2,7,6,0,2,6,0,6,4,1,3,7,1,7,5];
function cut(angle,offset=0,indexed=true,shift=0,tri=indices){
  const rows=indexed?cube:tri.map(i=>cube[i]);
  return trace({rows,count:rows.length},indexed?{count:tri.length,getX:i=>tri[i]}:null,
    {shift},{x:Math.cos(angle),y:Math.sin(angle),z:0},offset,1e-7);
}
test('closed mesh, welded seams, transformed vertices and oblique area',()=>{
  for(const indexed of [false,true])for(const angle of [0,Math.PI/4,Math.PI/2]){
    const rings=cut(angle,0,indexed);
    assert.equal(rings.length,1);
    const ring=rings[0];
    const area=Math.abs(ring.reduce((a,p,i)=>{
      const q=ring[(i+1)%ring.length];return a+p.x*q.y-p.y*q.x;
    },0))/2;
    assert(Math.abs(area-4/Math.max(Math.cos(angle),Math.sin(angle)))<.00001);
  }
  assert.equal(cut(Math.PI/2,3,true,3).length,1);
  assert.equal(cut(Math.PI/2,0,true,3).length,0);
});
test('empty, tangent and open sections cannot create invented surfaces',()=>{
  assert.equal(cut(0,1).length,0);
  assert.equal(cut(0,-2).length,0);
  assert.equal(cut(0,0,true,0,indices.slice(6)).length,0);
});

test('leaf cell specimen retains one course entry and nine bilingual structures',()=>{
  const model=require('../lab23-models').find(m=>m.id==='cell').specimen;
  assert.equal(model.id,'plantCell');
  assert(model.sectionable);
  for(const a of [30,40,60]){
    const parts=[],points=[];
    model.build({part:(ky,ru)=>parts.push([ky,ru]),line:p=>points.push(...p)},a);
    assert.equal(parts.length,9);
    assert(parts.flat().every(t=>t.includes(' — ')));
    assert.deepEqual(points,[[-a/2,-12,-14],[a/2,12,14]]);
    assert.deepEqual(model.value(a),[a*24*28]);
  }
});
