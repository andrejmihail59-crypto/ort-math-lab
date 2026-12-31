// Original, schematic anatomy in glTF coordinates (+Y superior, +Z anterior).
// No scans or externally licensed meshes. The furrows are illustrative.
const fs=require('node:fs'),path=require('node:path'),T=require('three');
const gltf={asset:{version:'2.0',generator:'AGARTUU · anatomy 25'},scene:0,
  scenes:[{nodes:[]}],nodes:[],meshes:[],materials:[],buffers:[],bufferViews:[],accessors:[]};
const data=[];
let offset=0;
function attribute(attr,target){
  const buf=Buffer.from(attr.array.buffer),view=gltf.bufferViews.length;
  gltf.bufferViews.push({buffer:0,byteLength:buf.length,byteOffset:offset,target});
  data.push(buf);offset+=buf.length;
  if(offset%4){data.push(Buffer.alloc(4-offset%4));offset+=4-offset%4}
  const entry={bufferView:view,componentType:attr.itemSize===1?5123:5126,count:attr.count,type:attr.itemSize===1?'SCALAR':'VEC3'};
  if(attr.itemSize===3){
    const box=new T.Box3().setFromBufferAttribute(attr);
    entry.min=box.min.toArray();entry.max=box.max.toArray();
  }
  return gltf.accessors.push(entry)-1;
}
function component(name,section,color,geometry){
  geometry.computeVertexNormals();
  const i=gltf.nodes.length;
  gltf.scenes[0].nodes.push(i);
  gltf.nodes.push({name,mesh:i,extras:{section}});
  gltf.materials.push({pbrMetallicRoughness:{baseColorFactor:[...new T.Color(color).toArray(),1],metallicFactor:0,roughnessFactor:.62}});
  gltf.meshes.push({primitives:[{attributes:{POSITION:attribute(geometry.attributes.position,34962),NORMAL:attribute(geometry.attributes.normal,34962)},indices:attribute(geometry.index,34963),material:i}]});
}
function folded(name,side,small){
  const geo=new T.SphereGeometry(1,small?60:120,small?44:88);
  const p=geo.attributes.position;
  for(let j=0;j<p.count;j++){
    const x=p.getX(j),y=p.getY(j),z=p.getZ(j);
    const fold=Math.cos(22*y+6*z+2*Math.sin(6*x+4*z)+1.7*Math.cos(5*z-3*y));
    const furrow=Math.sin(17*z+5*x+3*Math.sin(y*4+3*x)+side*.1);
    const d=small?1+.037*Math.cos(y*56):1-.078*Math.exp(-13*fold*fold)-.061*Math.exp(-10*furrow*furrow)+.025*Math.sin(12*x+7*y);
    if(small)p.setXYZ(j,.86*x*d,-.58+.42*y*d,-.8+.68*z*d);
    else p.setXYZ(j,side*(.031+.59*Math.pow(1+side*x,.77)*d),.27+.93*y*d+.055*z,1.51*z*d);
  }
  component(name,small?1:0,small?0xe69a69:side>0?0xe7a2a1:0xd88189,geo);
}
folded('Right hemisphere',-1,false);folded('Left hemisphere',1,false);folded('Cerebellum',0,true);
component('Brainstem',2,0xf4cca8,new T.CylinderGeometry(.32,.15,1.21,28,5).rotateX(.26).translate(0,-.78,-.08));
gltf.buffers=[{byteLength:offset}];
const json=Buffer.from(JSON.stringify(gltf)),pad=Buffer.alloc((4-json.length%4)%4,32);
function words(...values){const b=Buffer.alloc(4*values.length);values.forEach((n,i)=>b.writeUInt32LE(n,4*i));return b}
const total=28+json.length+pad.length+offset;
fs.writeFileSync(path.join(__dirname,'../artwork/brain25.glb'),Buffer.concat([words(0x46546c67,2,total,json.length+pad.length,0x4e4f534a),json,pad,words(offset,0x004e4942),...data]));
