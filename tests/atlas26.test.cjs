'use strict';
const assert=require('node:assert/strict'),test=require('node:test');
const models=require('../lab23-models'),lesson=require('../lesson25-server');
const {readFileSync}=require('node:fs');

test('Each anatomical region has a mesh, provenance, bilingual text and bounded arrays',()=>{
  const anatomy=models.filter(m=>m.atlasParts);
  assert.equal(anatomy.length,4);
  for(const {id,atlasParts} of anatomy){
    const bytes=readFileSync(require.resolve('../artwork/'+id+'26.glb'));
    assert.equal(bytes.readUInt32LE(8),bytes.length);
    const len=bytes.readUInt32LE(12);
    const doc=JSON.parse(bytes.subarray(20,20+len));
    assert.match(doc.asset.copyright,/CC BY 4\.0/);
    for(const part of atlasParts)assert.equal(part.split('|').filter(t=>t.includes(' — ')).length,2);
    assert.deepEqual(new Set(doc.nodes.map(n=>n.extras.section)),new Set(atlasParts.keys()));
    const sources=new Set();
    function array(i,Type,n){
      const a=doc.accessors[i],v=doc.bufferViews[a.bufferView];
      assert.equal(a.count*n*Type.BYTES_PER_ELEMENT,v.byteLength);
      return new Type(bytes.buffer,bytes.byteOffset+28+len+v.byteOffset,n*a.count);
    }
    for(const node of doc.nodes){
      for(const source of node.extras.sources){
        assert(!sources.has(source));sources.add(source);
      }
      const p=doc.meshes[node.mesh].primitives[0];
      const pos=array(p.attributes.POSITION,Float32Array,3);
      assert(pos.every(x=>Number.isFinite(x)&&Math.abs(x)<=1.001));
      assert.equal(array(p.attributes.NORMAL,Float32Array,3).length,pos.length);
      assert(array(p.indices,Uint16Array,1).every(x=>x<pos.length/3));
    }
  }
});

test('Cube decomposition uses eight distinct disjoint blocks with the exact volume',()=>{
  const m=models.find(m=>m.id==='cubeSum');
  for(let a=1;a<=8;a++)for(let b=1;b<=8;b++){
    const blocks=new Map();
    let name;
    m.build({part(n){name=n},face(ps){
      if(!blocks.has(name))blocks.set(name,[]);
      blocks.get(name).push(...ps);
    }},a,b);
    assert.equal(blocks.size,8);
    const intervals=[...blocks.values()].map(points=>[0,1,2].map(i=>{
      const coords=points.map(p=>p[i]);
      return [Math.min(...coords),Math.max(...coords)];
    }));
    let total=0;
    for(const box of intervals){
      for(const [min,max] of box)assert(min===0&&max===a||min===a&&max===a+b);
      total+=box.reduce((v,[min,max])=>v*(max-min),1);
    }
    assert.equal(new Set(intervals.map(String)).size,8);
    assert.deepEqual(m.value(a,b),[total,total]);
  }
});

test('Lesson restores the heart including the last selectable group and rejects invalid controls',()=>{
  const model={id:'heart',values:[72,70],pan:[0,0],yaw:0,tilt:.12,zoom:4,part:13,playing:false,time:0,split:true,
    cut:.3,speed:.5,alpha:.6,hidden:[1,2],stepGroup:-1};
  assert.deepEqual(lesson({items:[],model}).model,model);
  for(const bad of [{hidden:[14]},{speed:11},{cut:NaN},{alpha:0},{stepGroup:1},{part:14}]){
    assert.equal(lesson({items:[],model:{...model,...bad}}),null);
  }
});

test('The live pointer accepts board coordinates only',()=>{
  assert.deepEqual(lesson({items:[],laser:[187,340]}).laser,[187,340]);
  for(const laser of [[10,-1],[NaN,99],[1,2,3],'<svg/>'])assert.equal(lesson({items:[],laser}),null);
});

test('Every 3D lesson supplies Kyrgyz and Russian titles and lesson text',()=>{
  for(const index of [0,1]){
    const scope={AGARTUU_I18N:{t:(...versions)=>versions[index]}};
    const document={createElement:()=>({append(){}})};
    require('node:vm').runInNewContext(readFileSync(require.resolve('../lab23-lessons'),'utf8'),{window:scope,document});
    for(const model of models){
      assert(model.title[index]?.trim(),model.id);
      const lesson=scope.AG23_LESSON(model);
      assert(lesson.textContent?.trim(),model.id);
    }
  }
});
