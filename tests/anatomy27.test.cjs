'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
require('../atlas27-catalog');require('../atlas27-notes');
const rows=globalThis.AG_ATLAS27;
test('Adult inventory counts separate bones, not source nodes, cartilage or teeth',()=>{
  const bones=rows.filter(r=>r.system===0);
  assert.equal(bones.length,206);
  assert.equal(bones.filter(r=>r.source==='study').length,6);
  assert.equal(bones.filter(r=>/кабырга/.test(r.label)).length,24);
  assert.equal(bones.filter(r=>/фаланга/.test(r.label)).length,56);
  assert.equal(bones.filter(r=>/^[CTL]\d/.test(r.label)).length,24);
  assert.equal(new Set(rows.map(r=>r.key)).size,rows.length);
  for(const r of rows){
    assert.equal(r.label.split('|').length,2);
    assert.equal(globalThis.AG_ATLAS27_NOTES[r.note]?.length,2,r.key);
  }
});
test('Every licensed entry resolves to indexed geometry in the correct system',()=>{
  for(const [i,s] of 'bones muscle heart lung gut nerve renal hormone lymph sense'.split(' ').entries()){
    const b=fs.readFileSync(require.resolve('../artwork/atlas27-'+s+'.glb'));
    assert.equal(b.readUInt32LE(8),b.length);
    const start=20+b.readUInt32LE(12);
    const doc=JSON.parse(b.subarray(20,start));assert.match(doc.asset.copyright,/CC BY 4/);
    assert.deepEqual(new Set(doc.nodes.map(n=>n.extras.key)),new Set(rows.filter(r=>r.system===i&&r.source!=='study').map(r=>r.key)));
    for(const node of doc.nodes){
      const p=doc.meshes[node.mesh].primitives[0],a=doc.accessors[p.indices],v=doc.accessors[p.attributes.POSITION];
      assert.equal(a.count%3,0);assert(v.count>0);
      for(const index of new Uint16Array(b.buffer,b.byteOffset+start+8+doc.bufferViews[a.bufferView].byteOffset,a.count))assert(index<v.count);
    }
  }
});
