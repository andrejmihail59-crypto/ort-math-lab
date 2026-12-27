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

test('glider maintains contact and free-fall gates follow equal elapsed times',()=>{
  const models=require('../lab23-models');
  function centre(id,p,time){
    const balls=[];
    models.find(m=>m.id===id).build({time,face(){},label(){},line(){},ball:v=>balls.push(v)},p);
    assert.equal(balls.length,1);
    return balls[0];
  }
  for(let d=5;d<=85;d+=5){
    const a=d*Math.PI/180;
    for(const t of [0,.25,.5,.75,1]){
      const [x,,z]=centre('slope',d,t);
      assert(Math.abs(x*Math.sin(a)+z*Math.cos(a)-.18)<1e-10);
      assert(Math.abs((x*Math.cos(a)-z*Math.sin(a)+2)-4*t*t)<1e-10);
    }
  }
  for(let h=1;h<=6;h++)for(let k=0;k<=4;k++)
    assert.equal(centre('fall',h,k/4)[2],h*(1-(k/4)**2));
});
