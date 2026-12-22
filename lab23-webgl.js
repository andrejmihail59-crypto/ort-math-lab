// Original procedural geometry. Three.js r180, MIT, /assets/three-r180/LICENSE.txt.
import * as T from '/assets/three-r180/three.module.min.js';

const vec=([x,y,z])=>new T.Vector3(x,z,-y);
const mint=0x25d8c1, sky=0x358af3, gold=0xffb449, ice=0xcef7ff;
const solids=['cube','box','cylinder','pyramid','prism','cone','sphere','section'];

export function create(canvas,onPick,redraw) {
  const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'});
  if(!gl)return null;
  const renderer=new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true});
  const world=new T.Scene(), camera=new T.PerspectiveCamera(34,1,.02,120);
  const pivot=new T.Group(),body=new T.Group();
  world.add(pivot);pivot.add(body);
  camera.position.z=4.6;
  world.add(new T.HemisphereLight(0xe6faff,0x50658f,1.08));
  function light(color,intensity,x,y,z){
    const source=new T.DirectionalLight(color,intensity);
    source.position.set(x,y,z);world.add(source);return source;
  }
  const low=(navigator.deviceMemory||8)<4 || (navigator.hardwareConcurrency||8)<4 || gl.getParameter(gl.MAX_TEXTURE_SIZE)<4096;
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.1;
  renderer.shadowMap.enabled=!low;
  renderer.shadowMap.type=T.PCFShadowMap;
  const keyLight=light(0xfff0d6,2.35,4,6,5);
  light(0x9ad6ff,2.1,-5,2,-3);
  keyLight.castShadow=!low;
  keyLight.shadow.mapSize.set(512,512);
  Object.assign(keyLight.shadow.camera,{left:-2,right:2,top:2,bottom:-2,near:.1,far:16});
  keyLight.shadow.normalBias=.007;
  // Equirectangular soft boxes for reflections on polished surfaces.
  const studio=document.createElement('canvas');studio.width=256;studio.height=128;
  const ctx=studio.getContext('2d');
  ctx.fillStyle='#24344c';ctx.fillRect(0,0,256,128);
  ctx.fillStyle='#fff9ec';ctx.fillRect(18,21,48,38);ctx.fillRect(146,22,12,56);
  ctx.fillStyle='#a7dcff';ctx.fillRect(205,37,36,20);
  const env=new T.CanvasTexture(studio);
  env.mapping=T.EquirectangularReflectionMapping;env.colorSpace=T.SRGBColorSpace;
  if(!low)world.environment=env;

  let earth,disposed=false,slow=0,coarse=low;
  function globe(parts){
    section=parts[0];
    const globe=mesh(new T.SphereGeometry(1.976,coarse?36:72,coarse?24:48),0x235787);
    globe.material.roughness=.61;
    function apply(map){
      if(disposed||!globe.parent)return;
      map.colorSpace=T.SRGBColorSpace;
      globe.material.map=map;globe.material.color.setHex(0xffffff);globe.material.needsUpdate=true;
      canvas.dataset.map='natural-earth';
    }
    if(!earth)earth=new T.TextureLoader().load('/artwork/earth24.webp',map=>{
      if(disposed)return map.dispose();
      map.colorSpace=T.SRGBColorSpace;
      previous='';redraw();
    });
    if(earth.image)apply(earth);
  }
  function terrain([height,length],parts){
    section=parts[0];
    const n=coarse?36:88;
    const ground=new T.PlaneGeometry(length*2,length*2,n,n);
    const pos=ground.attributes.position,colors=[];
    const gradient=[0x305c4e,0x748c57,0xac996e,0x746c67,0xe9f2fc].map(hex=>new T.Color(hex));
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i)/length,y=pos.getY(i)/length;
      const radius=Math.hypot(x,y),azimuth=Math.atan2(y,x);
      // Keep the measured east transect linear and both endpoints exact.
      const relief=Math.sin(azimuth)**2*(.15*Math.cos(7*azimuth+radius*4)+.065*Math.sin(18*x)*Math.cos(9*y));
      const f=Math.max(0,1-radius*(1+relief));
      pos.setZ(i,height*f/1000);
      const k=Math.min(3,Math.floor(4*f));
      colors.push(...gradient[k].clone().lerp(gradient[k+1],f*4-k).toArray());
    }
    ground.setAttribute('color',new T.Float32BufferAttribute(colors,3));ground.computeVertexNormals();
    const mountain=mesh(ground,0xffffff);mountain.rotation.x=-Math.PI/2;
    mountain.material.vertexColors=true;mountain.material.roughness=.91;
    section=parts[1];
    line([[0,0,height/1000+.01],[length,0,.01]],gold,.012*length);
    for(const p of [[0,0,height/1000],[length,0,0]])oval(p,Array(3).fill(.029*length),gold);
  }
  function apparatus(id,values,parts){
    section=parts.at(-1);
    if(id==='spring'||id==='pendulum'){
      const length=id==='spring'?2+values[0]*9.81/values[1]:values[0];
      const w=Math.max(.48,length*.35);
      mesh(new T.BoxGeometry(w,.09,.3),0x96a5b3,[0,0,.08],1,.72);
      for(const s of [-1,1]){
        line([[s*w*.45,.15,.1],[s*w*.45,.15,-length-.6]],0xbcc6d5,.028);
        mesh(new T.BoxGeometry(.24,.08,.56),0x405063,[s*w*.45,.15,-length-.6]);
      }
    }else if(id==='series'||id==='parallel'){
      mesh(new T.BoxGeometry(4.65,.12,2.8),0x183b3e,[0,.24,0]).rotation.x=Math.PI/2;
      for(const x of [-2,2])for(const z of [-1,1])oval([x,0,z],[.09,.09,.09],0xc6a26b);
    }
  }
  let section='',previous='',currentSize='',span=1,animators=[],lastFocus;
  const meshes=[],resources=new Set();
  const use=resource=>{resources.add(resource);return resource};
  function reset(){
    for(const r of resources)r.dispose();
    groups.clear();delete canvas.dataset.anatomy;resources.clear();body.clear();meshes.length=0;animators=[];lastFocus=undefined;
    body.position.set(0,0,0);body.scale.setScalar(1);section='';
  }
  function put(object,position){
    object.position.copy(vec(position));
    object.userData={section,opacity:object.material.opacity};
    meshes.push(object);body.add(object);
    return object;
  }
  function mesh(geometry,color,p=[0,0,0],alpha=1,metal=.13){
    const mat=use(new T.MeshStandardMaterial({color,metalness:metal,roughness:.34,
      transparent:alpha<1,opacity:alpha,depthWrite:alpha===1,side:alpha===1?T.DoubleSide:T.FrontSide}));
    const shape=put(new T.Mesh(use(geometry),mat),p);
    shape.castShadow=alpha===1;shape.receiveShadow=alpha===1;
    return shape;
  }
  function oval(p,r,color,alpha=1,detail=24){
    if(coarse)detail=Math.min(16,detail);
    const obj=mesh(new T.SphereGeometry(1,detail,Math.floor(detail*.75)),color,p,alpha);
    obj.scale.copy(vec(r));obj.scale.z=Math.abs(obj.scale.z);
    return obj;
  }
  function line(points,color,r=.018,smooth=false){
    if(points.length<2)return;
    const list=points.map(vec);
    if(smooth){
      const path=new T.CatmullRomCurve3(list);
      return mesh(new T.TubeGeometry(path,Math.max(18,list.length*4),r,8,false),color);
    }
    if(list.length===2){
      const delta=list[1].clone().sub(list[0]),l=delta.length();
      if(l<.00001)return;
      const edge=mesh(new T.CylinderGeometry(r,r,l,10),color);
      edge.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize());
      edge.position.copy(list[0]).lerp(list[1],.5);
      return edge;
    }
    return put(new T.Line(use(new T.BufferGeometry().setFromPoints(list)),use(new T.LineBasicMaterial({color}))),[0,0,0]);
  }
  function text(p,str){
    const c=document.createElement('canvas');c.width=256;c.height=64;
    const pen=c.getContext('2d');pen.font='bold 37px sans-serif';pen.textAlign='center';pen.lineWidth=6;
    pen.strokeStyle='#002338';pen.strokeText(str,128,43,250);pen.fillStyle='white';pen.fillText(str,128,43,250);
    const map=use(new T.CanvasTexture(c));map.colorSpace=T.SRGBColorSpace;
    const sprite=put(new T.Sprite(use(new T.SpriteMaterial({map,depthTest:false}))),p);
    sprite.scale.set(.68*span,.17*span,1);sprite.renderOrder=4;
  }
  function face(points,color,opacity){
    const vertices=points.map(vec), geo=new T.BufferGeometry().setFromPoints(vertices);
    const indices=[];
    for(let i=2;i<points.length;i++)indices.push(0,i-1,i);
    geo.setIndex(indices);geo.computeVertexNormals();
    const f=mesh(geo,color,[0,0,0],opacity);f.material.side=T.DoubleSide;
    return f;
  }
  function geometry(id,values,parts,exam){
    const [a,b,h]=values;
    section=parts[0];
    let geo;
    switch(id){
      case 'cube':geo=new T.BoxGeometry(a,a,a);break;
      case 'box':geo=new T.BoxGeometry(a,h,b);break;
      case 'pyramid':geo=new T.ConeGeometry(a/Math.SQRT2,b,4,1,false,Math.PI/4);break;
      case 'prism':geo=new T.CylinderGeometry(a/Math.sqrt(3),a/Math.sqrt(3),b,3);break;
      case 'cone':geo=new T.ConeGeometry(a,b,80);break;
      case 'cylinder':geo=new T.CylinderGeometry(a,a,b,80);break;
      default:geo=new T.SphereGeometry(a,64,40);
    }
    const panels=!exam&&['box','cube'].includes(id);
    if(panels){
      for(let i=0;i<6;i++){
        section=parts[3+i];
        const panel=geo.clone();panel.setDrawRange(i*6,6);
        const side=mesh(panel,i%2?sky:mint,[0,0,0],.66);
        side.material.side=T.DoubleSide;
      }
      section=parts[0];
    }else{
    const shell=mesh(geo,mint,[0,0,0],id==='section'?.24:.68,.22);
    shell.material.side=T.DoubleSide;shell.material.roughness=.24;
    }
    if(!['sphere','section'].includes(id)){
      if(panels)use(geo);
      const edges=use(new T.EdgesGeometry(geo,12));
      put(new T.LineSegments(edges,use(new T.LineBasicMaterial({color:ice}))),[0,0,0]);
    }
    section=parts[1];
    if(id==='sphere'||id==='section'){
      const z=id==='section'?a*b/100:0, radius=Math.sqrt(Math.max(0,a*a-z*z));
      mesh(new T.TorusGeometry(Math.max(.001,radius),a*.014,10,80),gold,[0,0,z]).rotation.x=Math.PI/2;
      if(id==='section'){
        const disk=mesh(new T.CircleGeometry(radius,80),gold,[0,0,z],.8);
        disk.rotation.x=Math.PI/2;disk.material.side=T.DoubleSide;
      }
      if(!exam)line([ [0,0,0],id==='sphere'?[a,0,0]:[0,0,z] ],gold,.019*a);
    }else if(!exam){
      const height=id==='cube'?a:id==='box'?h:b;
      line([[0,0,-height/2],[0,0,height/2]],gold,.009*span);
      for(const sign of [-1,1])oval([0,0,sign*height/2],Array(3).fill(span*.029),gold);
      section=parts[2];
      if(id==='cube'||id==='box')line([[-a/2,-(id==='cube'?a:b)/2,-height/2],[a/2,-(id==='cube'?a:b)/2,-height/2]],sky,.017*span);
      else if(['cone','cylinder'].includes(id))line([[0,0,-b/2],[a,0,-b/2]],sky,.016*span);
    }
    if(exam&&id==='cylinder')face([[-a,0,-b/2],[a,0,-b/2],[a,0,b/2],[-a,0,b/2]],gold,.7);
  }
  // Smoothly tapered cross-sections for schematic anatomy, in anterior view.
  function organ(rows,color,opacity=1){
    const pts=[],index=[],n=36;
    const curves=[0,1,2,3].map(k=>new T.SplineCurve(rows.map((row,i)=>new T.Vector2(i,row[k]))));
    const m=24;
    for(let j=0;j<=m;j++){
      const [x,z,rx,ry]=curves.map(c=>c.getPoint(j/m).y);
      for(let i=0;i<n;i++){
        const angle=i*2*Math.PI/n;
        pts.push(x+Math.cos(angle)*rx,z,Math.sin(angle)*ry);
        const v=j*n+i,w=j*n+(i+1)%n;
        if(j)index.push(v-n,v,w-n,v,w,w-n);
      }
    }
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setIndex(index);g.computeVertexNormals();
    const o=mesh(g,color,[0,0,0],opacity,.035);
    if(!coarse){
      // Fine fibrillar tissue grain, with deterministic noise across frames.
      const data=new Uint8Array(128*128),uv=[];
      for(let i=0;i<data.length;i++)data[i]=120+36*Math.sin(i*.71)+24*Math.sin((i%128)*.28+Math.floor(i/128)*.4);
      for(let j=0;j<=m;j++)for(let i=0;i<n;i++)uv.push(i/n,j/m);
      g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
      const bump=use(new T.DataTexture(data,128,128,T.RedFormat));
      bump.needsUpdate=true;o.material.bumpMap=bump;o.material.bumpScale=.009;
    }
    o.material.roughness=.53;
    return o;
  }
  function anatomy(id,[rate,volume],parts){
    if(id==='heart'){
      const red=0xad4642,blue=0x565078;
      for(const s of [-1,1]){
        const k=s<0?0:2,c=s<0?blue:red;
        section=parts[k];
        organ([[.59*s,.12,0,0],[.61*s,.22,.44,.38],[.63*s,.62,.56,.5],[.58*s,1,.42,.3],[.53*s,1.12,0,0]],c);
        if(s<0){
          line([[-.7,0,.68],[-.83,0,1.28],[-.85,.06,1.88]],blue,.19,true);
          line([[-.8,.2,.44],[-1,.24,-.38],[-.82,.27,-1.2]],blue,.16,true);
        }else for(const z of [.58,.86])line([[.7,.17,z],[1.42,.28,z+.16]],red,.105);
        section=parts[k+1];
        const vent=s<0?organ([[.18,-1.42,0,0],[-.42,-.98,.43,.37],[-.66,-.44,.55,.49],[-.59,.09,.53,.45],[-.52,.24,0,0]],0x5d4858):
          organ([[.48,-1.7,0,0],[.46,-1.42,.36,.3],[.57,-.74,.59,.51],[.6,-.05,.63,.57],[.53,.24,0,0]],0x993b40);
        animators.push(time=>{vent.scale.x=1-.08*Math.max(0,Math.sin(time*Math.PI*2))*volume/100});
      }
      // A continuous ventricular surface. Trace vessels on the loft rather than
      // placing straight segments in front of two independent chambers.
      section=parts[3];
      const contour=[[.48,-1.7,0,0],[.44,-1.49,.37,.32],[.22,-1.13,.72,.51],
        [.05,-.63,1.04,.64],[0,-.12,1.18,.71],[0,.29,1.14,.64],[-.03,.57,.81,.47],[0,.78,0,0]];
      const outer=organ(contour,0x963e42);
      outer.userData.envelope=true;
      const curves=[0,1,2,3].map(k=>new T.SplineCurve(contour.map((row,i)=>new T.Vector2(i,row[k]))));
      const surface=(u,a)=>{
        const [x,z,rx,ry]=curves.map(c=>c.getPoint(u).y);
        return [x+rx*Math.sin(a),-(ry+.016)*Math.cos(a),z];
      };
      const vessel=(fn,r,c)=>line(Array.from({length:17},(_,i)=>fn(i/16)),c,r,true);
      const redBranch=0xe78b67,blueBranch=0x485074;
      const start=meshes.length;
      for(const [offset,color] of [[0,redBranch],[.068,blueBranch]]){
        vessel(t=>surface(.8-.68*t,.25-.44*t+offset),.024,color);
        vessel(t=>surface(.73+.026*Math.sin(8*t),-1.9+3.8*t+offset),.022,color);
        for(let i=0;i<5;i++){
          const u=.18+i*.12;
          const sign=i%2===0?1:-1;
          vessel(t=>surface(.8-.68*u-.12*t,.25-.44*u+offset+sign*t*1.39),.014,color);
        }
      }
      const vessels=meshes.slice(start);
      for(const v of vessels)v.userData.envelope=true;
      animators.push(time=>{
        const contraction=1-.038*Math.max(0,Math.sin(time*Math.PI*2))*volume/100;
        for(const item of [outer,...vessels])item.scale.set(contraction,1,contraction);
      });
      line([[.44,.15,-.13],[.13,.15,.71],[.08,.2,1.52],[.47,.22,1.93],[.98,.32,1.67],[1.02,.58,.28]],red,.205,true);
      for(let i=0;i<3;i++)line([[.22+i*.22,.2,1.76],[.14+i*.3,.2,2.28]],red,.075);
      section=parts[1];
      line([[-.52,-.3,-.21],[-.17,-.47,.32],[-.23,-.4,1.22],[-1.45,.16,1.4]],blue,.16,true);
      line([[-.23,-.4,1.2],[.45,-.25,1.34],[1.44,.05,1.41]],blue,.135,true);
    }else if(id==='lungs'){
      section=parts[0];
      line([[0,0,.42],[0,0,2.15]],0xebc0a0,.16);
      for(let i=0;i<11;i++)mesh(new T.TorusGeometry(.16,.018,6,24),ice,[0,0,.57+.14*i]).rotation.x=Math.PI/2;
      for(const s of [-1,1]){
        section=parts[2];
        const lung=organ([[s*.96,-1.59,0,0],[s*.98,-1.48,.82,.62],[s*1.02,-.6,.77,.7],[s*.93,.48,.57,.59],[s*.85,1.22,.34,.37],[s*.8,1.45,0,0]],0xce827c,.55);
        const fissures=s<0?[.03,-.49]:[-.37];
        for(const z of fissures)line([[s*.47,-.26,z-.32],[s*.98,-.66,z],[s*1.51,-.34,z+.26]],0x833f43,.019,true);
        animators.push(time=>{lung.scale.y=1+Math.sin(2*Math.PI*time)*volume/13000});
        section=parts[1];
        line([[0,0,.5],[s*.66,0,.04],[s*.95,0,-.88]],0xf7d3a4,.095,true);
        for(let j=0;j<5;j++){
          const z=.1-j*.24, x=s*(.65+.075*j);
          const end=[s*(1.14+.085*j),.17*Math.cos(j),z+.64-.23*j];
          line([[x,0,z],end],0xffdfbc,.045);
          for(const d of [-1,1]){
            const tip=[end[0]+.095*s,end[1]+.16*d,end[2]+.13*d];
            line([end,tip],ice,.022);
            section=parts[2];oval(tip,[.067,.072,.06],0xffb084,1,10);section=parts[1];
          }
        }
      }
    }else{
      section=parts[0];oval([0,0,0],[rate,rate,rate],0x49ded1,.21,44);
      section=parts[1];oval([0,0,0],[rate*.4,rate*.36,rate*.4],0x7864ef,.83,36);
      oval([0,-.19*rate,.056*rate],Array(3).fill(.145*rate),0xe49afa);
      section=parts[2];
      for(let i=0;i<7;i++){
        const a=i*2*Math.PI/7,p=[.68*Math.cos(a),.68*Math.sin(a),.22*Math.sin(3*a)].map(v=>v*rate);
        const organelle=oval(p,[.23*rate,.09*rate,.11*rate],gold,.75);organelle.rotation.y=a+Math.PI/2;
        line(Array.from({length:13},(_,j)=>[p[0]-(j-6)*.028*rate*Math.sin(a),p[1]+(j-6)*.028*rate*Math.cos(a),p[2]+.072*rate*Math.cos(j*Math.PI)]),0xff654a,.012*rate);
      }
    }
  }
  // Narrow reader for our own indexed, untransformed, single-buffer GLB (tools/brain25.cjs).
  let asset,fetching=false;
  function brain(parts){
    if(!asset){
      if(!fetching){
        fetching=true;
        fetch('/artwork/brain25.glb').then(r=>r.arrayBuffer()).then(bytes=>{
          if(disposed)return;
          const view=new DataView(bytes);
          if(view.getUint32(0,true)!==0x46546c67)throw Error('GLB');
          const length=view.getUint32(12,true);
          const json=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,20,length)));
          const read=(index,Type,k)=>{
            const a=json.accessors[index],off=json.bufferViews[a.bufferView].byteOffset||0;
            return new Type(bytes,28+length+off,a.count*k);
          };
          asset=json.nodes.map(n=>{
            const p=json.meshes[n.mesh].primitives[0];
            return {part:n.extras.section,position:read(p.attributes.POSITION,Float32Array,3),
              normal:read(p.attributes.NORMAL,Float32Array,3),index:read(p.indices,Uint16Array,1),
              color:json.materials[p.material].pbrMetallicRoughness.baseColorFactor};
          });
          previous='';redraw();
        }).catch(()=>{canvas.dataset.anatomy='schematic'});
      }
      return false;
    }
    for(const p of asset){
      section=parts[p.part];
      const g=new T.BufferGeometry();
      for(const name of ['position','normal'])g.setAttribute(name,new T.BufferAttribute(p[name],3));
      g.setIndex(new T.BufferAttribute(p.index,1));
      const obj=mesh(g,0xffffff);
      obj.material.color.fromArray(p.color);obj.material.roughness=.65;
    }
    canvas.dataset.anatomy='glb';return true;
  }
  function layers(shapes){
    let inner=0;
    for(const o of shapes.slice(0,4)){
      section=o.section;
      mesh(new T.SphereGeometry(o.size,64,36,Math.PI,Math.PI),o.color);
      mesh(new T.RingGeometry(inner,o.size,72),o.color);
      inner=o.size;
    }
    section='';
    oval([0,-.12,shapes.at(-1).points[0][2]],[.14,.14,.14],ice);
  }
  function vehicle(o,i,reverse){
    const pieces=[];
    const add=(geo,c,p)=>pieces.push([mesh(geo,c),vec(p)]);
    add(new T.BoxGeometry(.83,.23,.44),o.color,[0,0,0]);
    add(new T.BoxGeometry(.44,.18,.39),0x224565,[reverse?.05:-.05,0,.18]);
    for(const x of [-.26,.26])for(const y of [-.22,.22]){
      add(new T.CylinderGeometry(.104,.104,.075,18).rotateX(Math.PI/2),0x0a1722,[x,y,-.11]);
    }
    animators.push((_,next)=>{
      const origin=vec(next[i].points[0]);
      for(const [piece,p] of pieces)piece.position.copy(origin).add(p);
    });
  }
  const groups=new Map();
  function partition(parts){
    for(const [i,name] of parts.entries()){
      const group=new T.Group(),angle=2*Math.PI*i/parts.length+.5;
      body.add(group);
      for(const o of meshes)if(o.userData.section===name)group.add(o);
      const dir=new T.Vector3(Math.cos(angle),Math.sin(angle),0);
      if(parts.length===9){
        dir.set(0,0,0);
        if(i>=3)dir.setComponent(Math.floor((i-3)/2),i%2?1:-1);
      }
      groups.set(name,{group,dir});
    }
  }
  function convert(shapes,model,parts,exam){
    const id=model.id;
    for(const [i,o] of shapes.entries()){
      const {points:p,color:c,size:r}=o;
      section=o.section;
      if(!section&&model.subject==='chemistry')section=parts[o.kind==='line'?1:0];
      if(!section&&model.subject==='geography')section=parts[1];
      if(!section&&model.subject==='math')section=parts[o.kind==='label'||o.kind==='ball'?1:0];
      if(!section&&model.subject==='physics')section=o.kind==='ball'?parts[0]:parts.at(-1);
      if(o.kind==='label'){
        if(!exam)text(p[0],o.text);
      }else if(o.kind==='face'){
        const panel=face(p,c,model.interactive&&!model.flat&&id!=='tank'?1:.48);
        if(id==='tank'){
          const initial=Math.max(...shapes.flatMap(q=>q.kind==='face'?q.points.map(v=>v[2]):[]));
          animators.push((_,next)=>{panel.scale.y=next.at(-1).points.at(-1)[2]/initial});
        }
        if(id==='net')line([...p,p[0]],ice);
      }else if(o.kind==='line'){
        const graticule=model.subject==='geography'&&r===1;
        if(graticule){
          const wire=put(new T.Line(use(new T.BufferGeometry().setFromPoints(p.map(vec))),
            use(new T.LineBasicMaterial({color:ice,transparent:true,opacity:.26}))),[0,0,0]);
          wire.userData.section=parts[0];continue;
        }
        const wire=line(p,id==='spring'?0xb6c5d0:c,model.subject==='chemistry'&&id!=='atom'?.051:span*r*.003, p.length>2 && ['spring','field','circulation','throw','globe','parallelLength','day','atom'].includes(id));
        if(!wire)continue;
        if(id==='spring'){
          const initial=p.at(-1)[2];animators.push((_,next)=>{wire.scale.y=next[i].points.at(-1)[2]/initial});
        }else if(id==='pendulum'){
          animators.push((_,next)=>{
            const d=vec(next[i].points[1]);wire.position.copy(d).multiplyScalar(.5);
            wire.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());
          });
        }
      }else{
        if(['series','parallel'].includes(id)&&r>.2){
          const battery=p[0][2]===-1;
          const resistor=mesh(new T.CylinderGeometry(.125,.125,.88,24),battery?0x36486c:0xcf9862,p[0],1,.32);
          resistor.rotation.z=Math.PI/2;
          for(const offset of [-.33,.33]){
            mesh(new T.CylinderGeometry(.135,.135,.085,20),battery&&offset>0?0xdc7835:0xd4dfec,[p[0][0]+offset,0,p[0][2]],1,.62).rotation.z=Math.PI/2;
          }
          continue;
        }
        if(['meeting','trip','chase'].includes(id)){vehicle(o,i,id==='meeting'&&c==='#ffb450');continue}
        const compact=id==='salt';
        const ball=oval(p[0],Array(3).fill(r),c,1,compact?10:36);
        if(model.drag&&c==='#fa7777')ball.userData.handle=true;
        if(model.subject==='chemistry'){
          ball.material.roughness=.23;ball.material.metalness=.07;
          if(id==='atom' && r>.4){
            for(const radius of [...new Set(shapes.filter(x=>x.kind==='line').map(x=>x.points[0][0]))])
              oval([0,0,0],Array(3).fill(radius),0x579ddd,.075);
          }
        }
        if(!compact)animators.push((_,next)=>ball.position.copy(vec(next[i].points[0])));
      }
    }
  }
  // A one-second run, with a fixed track scale across changes to F and m.
  function carriage([force,mass],parts){
    section=parts[1];
    mesh(new T.BoxGeometry(10,.13,1.45),0x316584,[2,0,-.58]);
    for(const y of [-.53,.53])line([[-3,y,-.51],[7,y,-.51]],ice,.034);
    for(let x=-2;x<=6;x++)line([[x,-.76,-.5],[x,-.76,-.67]],mint,.027);
    section=parts[0];
    const first=meshes.length;
    mesh(new T.BoxGeometry(1.56,.34,1.1),sky);
    const h=.18+.084*mass;
    mesh(new T.BoxGeometry(1.18,h,.85),mint,[0,0,.17+h/2],1,.36);
    for(const dx of [-.51,.51])for(const dy of [-.54,.54]){
      const wheel=mesh(new T.CylinderGeometry(.26,.26,.19,28),0x162438,[dx,dy,-.23]);
      wheel.rotation.x=Math.PI/2;
      const hub=mesh(new T.CylinderGeometry(.13,.13,.21,24),ice,[dx,dy,-.23]);
      hub.rotation.x=Math.PI/2;
    }
    section=parts[2];
    const end=force*.18;
    line([[0,0,1.39],[end,0,1.39]],gold,.052);
    mesh(new T.ConeGeometry(.15,.29,18),gold,[end+.14,0,1.39]).rotation.z=-Math.PI/2;
    text([end/2,0,1.96],'F');
    for(const item of meshes.slice(first)){
      const x=item.position.x;
      animators.push(t=>{item.position.x=x-2+force*t*t/(2*mass)});
    }
  }
  function render({model,values,shapes,parts,time,focus,yaw,tilt,zoom,pan,exam,spread}){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    const id=model.id;
    const size=[w,h,Math.min(devicePixelRatio||1,coarse?1:w<600?1.35:1.75)].join();
    if(size!==currentSize){
      renderer.setPixelRatio(Number(size.split(',')[2]));renderer.setSize(w,h,false);
      camera.aspect=w/h;camera.updateProjectionMatrix();currentSize=size;
    }
    const key=[id,coarse,...values,id==='newton'&&size,id==='reaction'&&time>.5,id==='circulation'&&time>=.5].join();
    if(key!==previous){
      delete canvas.dataset.map;
      reset();previous=key;
      const bounds=new T.Box3();
      for(const o of shapes)for(const point of o.points){
        const v=vec(point);bounds.expandByPoint(v);
        if(o.kind==='ball')bounds.expandByPoint(v.clone().addScalar(o.size)).expandByPoint(v.clone().subScalar(o.size));
      }
      if(id==='spring')bounds.expandByPoint(new T.Vector3(0,-2.5-values[0]*9.81/values[1],0));
      if(id==='pendulum')bounds.expandByPoint(new T.Vector3(0,-values[0],0));
      if(id==='newton'){
        const max=Math.max(7,-2+values[0]/(2*values[1])+values[0]*.18+.4);
        bounds.set(new T.Vector3(-3,-.7,-.8),new T.Vector3(max,2.4,.8));
      }
      if(id==='heart')bounds.set(new T.Vector3(-1.6,-1.75,-1),new T.Vector3(1.6,2.35,1));
      if(id==='lungs')bounds.set(new T.Vector3(-1.9,-1.8,-1),new T.Vector3(1.9,2.3,1));
      if(id==='spring'||id==='pendulum'){
        const depth=id==='spring'?2+values[0]*9.81/values[1]:values[0];
        bounds.expandByPoint(new T.Vector3(0,-depth-.7,0));bounds.expandByPoint(new T.Vector3(0,.15,0));
      }
      const center=bounds.getCenter(new T.Vector3());
      span=Math.max(.01,...bounds.getSize(new T.Vector3()).toArray())*.5;
      if(solids.includes(id))geometry(id,values,parts,exam);
      else if(['heart','lungs','cell'].includes(id))anatomy(id,values,parts);
      else if(id==='newton')carriage(values,parts);
      else if(id==='brain'){if(!brain(parts))convert(shapes,model,parts,exam)}
      else if(id==='earthLayers')layers(shapes);
      else if(id==='relief')terrain(values,parts);
      else {
        if(model.subject==='geography')globe(parts);
        if(model.subject==='physics')apparatus(id,values,parts);
        convert(shapes,model,parts,exam);
      }
      if(!exam)partition(parts);
      const fit=(id==='relief'?.86:id==='cube'||id==='box'||id==='net'||id==='pyramid'?.79:1.03)/span;
      const factor=id==='newton'?Math.min(camera.aspect,2.2)*1.13:1;
      body.scale.setScalar(factor*fit);body.position.copy(center).multiplyScalar(-factor*fit);
    }
    if(focus!==lastFocus){
      for(const o of meshes){
        if(o.userData.envelope)o.visible=!focus;
        const active=focus && o.userData.section===focus;
        const faded=focus&&!active;
        o.material.opacity=faded?.095:o.userData.opacity;
        o.material.transparent=o.material.opacity<1||o.isSprite===true;
        o.material.depthWrite=!o.material.transparent;
        o.material.emissive?.setHex(active?0x254d54:0);
        o.material.needsUpdate=true;
      }
      lastFocus=focus;
    }
    for(const fn of animators)fn(time,shapes);
    for(const [name,{group,dir}] of groups)group.position.copy(dir).multiplyScalar(span*(spread.get(name)||0));
    pivot.rotation.set(tilt,yaw,0,'XYZ');
    const scale=solids.includes(id)&&!exam?Math.pow(values[0]/model.vars[0].value,.27):1;
    pivot.scale.setScalar(zoom/(1+Math.max(0,...spread.values())*.85)*Math.min(1,camera.aspect)*Math.min(1.16,scale));
    const px=2*camera.position.z*Math.tan(camera.fov*Math.PI/360)/h;
    pivot.position.set(pan.x*px,-pan.y*px,0);
    const start=performance.now();
    renderer.render(world,camera);
    if(!coarse){
      slow=performance.now()-start>42?slow+1:Math.max(0,slow-1);
      if(slow>=5){coarse=true;renderer.shadowMap.enabled=false;world.environment=null}
    }
  }
  function pointer(event){
    const rect=canvas.getBoundingClientRect(),ray=new T.Raycaster();
    ray.setFromCamera({x:(event.clientX-rect.left)/rect.width*2-1,y:1-(event.clientY-rect.top)/rect.height*2},camera);
    return ray;
  }
  function vertex(event,begin){
    const ray=pointer(event);
    if(begin&&!ray.intersectObjects(meshes,false).some(h=>h.object.userData.handle))return;
    const local=ray.ray.clone().applyMatrix4(body.matrixWorld.clone().invert());
    if(Math.abs(local.direction.z)<.15)return;
    return local.intersectPlane(new T.Plane(new T.Vector3(0,0,1),0),new T.Vector3());
  }
  function pick(event){
    const ray=pointer(event);
    const hits=ray.intersectObjects(meshes,false).filter(hit=>hit.object.visible&&hit.object.userData.section&&!hit.object.userData.envelope);
    const hit=hits.find(h=>h.object.userData.opacity>=.5)||hits[0];
    if(hit)onPick(hit.object.userData.section);
  }
  return {render,pick,vertex,dispose(){disposed=true;earth?.dispose();env.dispose();keyLight.shadow.dispose();reset();renderer.dispose();renderer.forceContextLoss()}};
}
