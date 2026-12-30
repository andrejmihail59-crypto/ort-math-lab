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

test('28 · nested heart tissue retains hollow lumens, islands and separate walls',()=>{
  const regions=new Function(source.slice(source.indexOf('function tissueRegions('),source.indexOf('export function create('))+';return tissueRegions')();
  const box=(x,w)=>[[0,0],[0,w],[w,w],[w,0]].map(([dx,y])=>({x:x+dx,y:x+y}));
  const wall=box(0,12),lumen=box(1,9),island=box(2,6),pore=box(3,2),other=box(20,4);
  const result=regions([pore,wall,other,island,lumen.reverse()]);
  assert.deepEqual(result.map(n=>[n.ring,n.holes]),[[wall,[lumen]],[island,[pore]],[other,[]]]);
});

test('28 · heart GLB chamber volumes, wall, valves and vessels yield real closed sections',()=>{
  const b=require('node:fs').readFileSync(require.resolve('../artwork/heart26.glb'));
  const length=b.readUInt32LE(12),data=JSON.parse(b.subarray(20,20+length));
  function read(i,Type,size){
    const a=data.accessors[i],v=data.bufferViews[a.bufferView];
    return new Type(b.buffer,b.byteOffset+28+length+(v.byteOffset||0)+(a.byteOffset||0),a.count*size);
  }
  const layer=new Function(source.slice(source.indexOf('function heartSection('),source.indexOf('export function create('))+';return heartSection')();
  const orders=Array.from({length:14},()=>new Set());
  for(const node of data.nodes){
    const part=node.extras.section,p=data.meshes[node.mesh].primitives[0];
    const position=read(p.attributes.POSITION,Float32Array,3),indices=read(p.indices,Uint16Array,1);
    const count=position.length/3,rows=Array.from({length:count},(_,k)=>position.subarray(k*3,k*3+3));
    const material=layer(part,data.materials[p.material].pbrMetallicRoughness.baseColorFactor);
    orders[part].add(material.order);
    // A bounding-box midpoint can lie entirely between disconnected
    // components. Cut a real triangle, midway along the longest y extent.
    let height=0,mid;
    for(let i=0;i<indices.length;i+=3){
      const a=rows[indices[i]][1],b=rows[indices[i+1]][1],c=rows[indices[i+2]][1];
      const lo=Math.min(a,b,c),hi=Math.max(a,b,c);
      if(hi-lo>height){height=hi-lo;mid=(lo+hi)/2}
    }
    assert(height>0);
    if(part===1&&material.order===2){
      const y=rows.map(v=>v[1]);
      const air=(Math.min(...y)+Math.max(...y))/2;
      assert.equal(trace({count,rows},{count:indices.length,getX:i=>indices[i]},{shift:0},{x:0,y:1,z:0},air,1e-6,true).length,0);
    }
    const rings=trace({count,rows},{count:indices.length,getX:i=>indices[i]},{shift:0},{x:0,y:1,z:0},mid,1e-6,true);
    assert(rings.length>0,'section '+part);
    assert(rings.flat().every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)));
  }
  for(let i=0;i<14;i++)assert.deepEqual(orders[i],new Set(i<4?[2,3]:i===4?[1]:i<=8?[5]:[4]));
});

test('28 · round nets preserve generators, circumference and dimensions throughout unfolding',()=>{
  const T=require('three');
  const code=source.slice(source.indexOf('function roundNet('),source.indexOf('function dimension('));
  for(const coarse of [true,false])for(const id of ['cone','cylinder'])for(const [r,h] of [[2,4],[4,1],[1,6]]){
    // Run the actual vertex animator with Three.js, without a GPU or DOM.
    const animators=[],labels=new Map(),parts=['side','height','radius','base','lid'];
    let sheet;
    const mesh=g=>{
      if(g.isPlaneGeometry||g.type==='PlaneGeometry')sheet=g;
      return new T.Mesh(g);
    };
    const dimension=(_,symbol,value)=>{
      const tag={value,position:new T.Vector3()};
      labels.set(symbol,tag);return tag;
    };
    const construct=new Function('T','coarse','animators','mesh','dimension',
      'let section;const ice=0,gold=1,span=1,put=x=>x,use=x=>x,line=()=>new T.Object3D(),oval=()=>{};'+code+';return roundNet;');
    construct(T,coarse,animators,mesh,dimension)(id,[r,h],parts);
    assert.equal(labels.get('r').value,r);
    assert.equal(labels.get('h').value,h);
    const length=id==='cone'?Math.hypot(r,h):h;
    if(id==='cone')assert.equal(labels.get('ℓ').value,length);
    const p=sheet.attributes.position,n=p.count/2-1;
    assert.equal(n,coarse?64:128);
    const at=i=>new T.Vector3().fromBufferAttribute(p,i);
    for(const spread of [0,.25,.5,.9,1,.5,0]){
      animators[0](0,null,new Map([['side',spread]]));
      let rim=0;
      for(let i=0;i<=n;i++){
        const a=at(i),b=at(i+n+1);
        assert(Math.abs(a.distanceTo(b)-length)<1e-5);
        if(spread===1)assert(Math.max(Math.abs(a.z),Math.abs(b.z))<1e-5);
        if(i)rim+=b.distanceTo(at(i+n));
      }
      assert(Math.abs(rim/(2*Math.PI*r)-1)<.0005);
      if(id==='cone'){
        const k=3*n/4;
        assert(labels.get('ℓ').position.distanceTo(at(k).lerp(at(k+n+1),.58))<1e-5);
      }
    }
  }
});

test('29 · animal cell keeps its original eight structures and adds three selectable organelles',()=>{
  const model=require('../lab23-models').find(m=>m.id==='cell');
  for(const r of [4,5,10]){
    const parts=[],tubes=[];
    model.build({part:(ky,ru)=>{if(ky)parts.push([ky,ru])},line:ps=>{if(parts.length===10)tubes.push(ps)},ball(){}},r);
    assert.equal(parts.length,11);
    assert.deepEqual(parts.slice(8).map(labels=>labels.map(x=>x.split(' — ')[0])),
      [['Лизосомалар','Лизосомы'],['Центриолдор','Центриоли'],['Ядро кабыкчасы','Ядерная оболочка']]);
    const [[a,b],[c,d]]=tubes;
    assert.equal(a.reduce((dot,v,i)=>dot+(v-b[i])*(c[i]-d[i]),0),0);
    for(const point of tubes.flat())assert(Math.hypot(...point)<r);
  }
});

for(const id of ['brain','lungs'])test('29 · closed '+id+' contours through atlas anatomy',()=>{
  const b=require('node:fs').readFileSync(require.resolve('../artwork/'+id+'26.glb'));
  const length=b.readUInt32LE(12),data=JSON.parse(b.subarray(20,20+length));
  function read(i,Type,size){
    const a=data.accessors[i],v=data.bufferViews[a.bufferView];
    return new Type(b.buffer,b.byteOffset+28+length+(v.byteOffset||0)+(a.byteOffset||0),a.count*size);
  }
  const parts=new Set();
  for(const node of data.nodes){
    const part=node.extras.section,p=data.meshes[node.mesh].primitives[0];
    const position=read(p.attributes.POSITION,Float32Array,3),indices=read(p.indices,Uint16Array,1);
    const count=position.length/3,rows=Array.from({length:count},(_,k)=>position.subarray(k*3,k*3+3));
    for(const angle of [0,Math.PI/4,Math.PI/2]){
      const normal={x:Math.cos(angle),y:Math.sin(angle),z:0};
      const distances=rows.map(([x,y])=>x*normal.x+y*normal.y);
      const min=Math.min(...distances),max=Math.max(...distances);
      for(const f of [.35,.5,.65]){
        const loops=trace({count,rows},{count:indices.length,getX:i=>indices[i]},{shift:0},normal,min+f*(max-min),1e-6,true);
        if(loops.length)parts.add(part);
        for(const ring of loops)assert(ring.length>=3&&ring.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)));
      }
    }
  }
  assert.deepEqual([...parts].sort(),require('../lab23-models').find(m=>m.id===id).atlasParts.map((_,i)=>i));
});
