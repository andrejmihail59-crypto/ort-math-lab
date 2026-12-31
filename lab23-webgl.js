// Original procedural geometry. Three.js r180, MIT, /assets/three-r180/LICENSE.txt.
import * as T from '/assets/three-r180/three.module.min.js';

const vec=([x,y,z])=>new T.Vector3(x,z,-y);
const mint=0x25d8c1, sky=0x358af3, gold=0xffb449, ice=0xcef7ff;
const solids=['cube','box','cylinder','pyramid','prism','cone','sphere','section'];

// One sweep per distinct cut, in model coordinates. Merge vertices at UV
// seams before walking contours. An open mesh may supply an outline, never
// an invented disk across a missing boundary.
function tracePlane(position,index,matrix,normal,offset,epsilon,byEdge=false,phi=0){
  const c=Math.cos(phi),s=Math.sin(phi);
  const count=position.count,signed=new Float64Array(count);
  let min=Infinity,max=-Infinity;
  const p=new T.Vector3();
  for(let i=0;i<count;i++){
    p.fromBufferAttribute(position,i).applyMatrix4(matrix);
    const d=p.dot(normal)-offset;
    signed[i]=d-epsilon*4;
    min=Math.min(min,d);max=Math.max(max,d);
  }
  if(min>=0||max<=0)return [];
  // Sample infinitesimally beside a coplanar edge. Project the result back
  // onto the requested plane to avoid cracks at exact poles and equators.
  // Only endpoints of intersected edges need world coordinates. Keep one
  // scalar per vertex and weld exact seam duplicates lazily on dense GLBs.
  const graph=new Map(),welded=byEdge?new Map():null,vertices=byEdge?new Map():null;
  const q=new T.Vector3();
  function endpoint(i){
    let vertex=vertices.get(i);
    if(vertex)return vertex;
    vertex=new T.Vector3().fromBufferAttribute(position,i).applyMatrix4(matrix);
    const key=vertex.x+','+vertex.y+','+vertex.z;
    if(!welded.has(key))welded.set(key,{point:vertex,id:welded.size});
    const record=welded.get(key);
    vertices.set(i,record);
    return record;
  }
  function cross(i,j){
    let id,a,b;
    if(byEdge){
      const m=endpoint(i),n=endpoint(j);
      id=Math.min(m.id,n.id)*count+Math.max(m.id,n.id);
      if(graph.has(id))return graph.get(id);
      a=m.point;b=n.point;
    }else{
      a=p.fromBufferAttribute(position,i).applyMatrix4(matrix);
      b=q.fromBufferAttribute(position,j).applyMatrix4(matrix);
    }
    const t=signed[i]/(signed[i]-signed[j]);
    const x=a.x+t*(b.x-a.x),y=a.y+t*(b.y-a.y),z=a.z+t*(b.z-a.z);
    const u=(c*normal.x+s*normal.z)*y-normal.y*(c*x+s*z),v=c*z-s*x;
    if(!byEdge)id=Math.round(u/epsilon)+':'+Math.round(v/epsilon);
    if(!graph.has(id))graph.set(id,{u,v,to:new Set()});
    return graph.get(id);
  }
  const ix=i=>index?index.getX(i):i;
  const length=index?index.count:count;
  for(let i=0;i<length;i+=3){
    let a=ix(i),b=ix(i+1),c=ix(i+2);
    const A=signed[a]>=0,B=signed[b]>=0,C=signed[c]>=0;
    if(A===B&&B===C)continue;
    if(A===B)[a,c]=[c,a];
    else if(A===C)[a,b]=[b,a];
    const s=cross(a,b),t=cross(a,c);
    if(s===t)continue;
    s.to.add(t);t.to.add(s);
  }
  const loops=[],seen=new Set();
  for(const initial of graph.values()){
    if(seen.has(initial))continue;
    const chain=[];
    let node=initial;
    while(!seen.has(node)&&node.to.size===2){
      seen.add(node);chain.push(new T.Vector2(node.u,node.v));
      const [a,b]=node.to;
      node=!seen.has(a)?a:b;
    }
    if(chain.length>=3){
      // The last visited point must itself be adjacent to the first.
      const last=chain.at(-1);
      if([...initial.to].some(q=>q.u===last.x&&q.v===last.y))loops.push(chain);
    }
  }
  return loops;
}

// A section of a hollow shell has nested contours. Use odd/even containment
// inside each mesh, never across adjoining tissues or unrelated organs.
function tissueRegions(contours){
  const inside=(p,ring)=>{
    let hit=false;
    for(let i=0,j=ring.length-1;i<ring.length;j=i++){
      const a=ring[i],b=ring[j];
      if((a.y>p.y)!==(b.y>p.y)&&p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x)hit=!hit;
    }
    return hit;
  };
  const nodes=contours.map(ring=>{
    let area=0;
    for(let i=0;i<ring.length;i++){
      const a=ring[i],b=ring[(i+1)%ring.length];
      area+=a.x*b.y-b.x*a.y;
    }
    return {ring,area:Math.abs(area),holes:[],depth:0};
  }).sort((a,b)=>b.area-a.area);
  for(let i=1;i<nodes.length;i++){
    const current=nodes[i];
    for(let j=i-1;j>=0;j--){
      const parent=nodes[j];
      if(!inside(current.ring[0],parent.ring))continue;
      current.depth=parent.depth+1;
      if(current.depth%2)parent.holes.push(current.ring);
      break;
    }
  }
  return nodes.filter(n=>!(n.depth%2));
}

// The heart GLB contains separate blood volumes and walls for chambers 0–3.
// Identify blood from the material, not the order of nodes within a section.
function heartSection(part,[red,green,blue]){
  if(part>=5&&part<=8)return {order:5,color:0xffdea1,edge:0xfff2da};
  if(part===4)return {order:1,color:0xb34744,edge:0xffac8a};
  if(part<4&&!(blue>red||green<.035))return {order:2,color:0xce665d,edge:0xffb194};
  const right=blue>red;
  return {order:part>8?4:3,color:right?0x3b6598:0x941d32,edge:right?0x9cceef:0xff9783};
}

// Published atlas meshes are grouped by region. Open edges (notably the
// pulmonary hilum) are never bridged to adjacent lobes. Keep nested loops.
function atlasLayer(id,part,color){
  if(id==='heart')return heartSection(part,color);
  if(id==='brain'){
    const palette=[0xd68e85,0xad6c64,0xe6b287,0xe4a493,0xc37872,0xcc8580,0xf5ddae,0xc27c66];
    return {color:palette[part],edge:part===6?0xe4bb90:0x824845,order:part===6?2:part===7?3:1};
  }
  if(id==='lungs'){
    if(part<2)return color[1]>.4?{order:4,color:0xffdeb4,edge:0xc0866d}:
      {order:3,color:0xbd6956,edge:0xffc6aa};
    return {order:1,color:[0xd98782,0xe6a091,0xc77071,0xe59a8a,0xc67172][part-2],edge:0xffc6ac};
  }
}
export function create(canvas,onPick,redraw) {
  const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'default'});
  if(!gl)return null;
  const renderer=new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true});
  const world=new T.Scene(), camera=new T.PerspectiveCamera(34,1,.02,120);
  const pivot=new T.Group(),body=new T.Group();
  world.add(pivot);pivot.add(body);
  camera.position.z=4.25;
  world.add(new T.HemisphereLight(0xf4f8ff,0x576477,1.32));
  function light(color,intensity,x,y,z){
    const source=new T.DirectionalLight(color,intensity);
    source.position.set(x,y,z);world.add(source);return source;
  }
  const low=(navigator.deviceMemory||8)<4 || (navigator.hardwareConcurrency||8)<4 || gl.getParameter(gl.MAX_TEXTURE_SIZE)<4096;
  const debug=gl.getExtension('WEBGL_debug_renderer_info');
  const software=debug&&/swiftshader|llvmpipe|software/i.test(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL));
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.03;
  renderer.shadowMap.enabled=!low;
  renderer.shadowMap.type=T.PCFShadowMap;
  const keyLight=light(0xfff5e7,2.7,-3.5,5,6);
  light(0xe0edff,1.05,4,1,3);
  light(0xa9cfff,2.2,-1,3,-5);
  keyLight.castShadow=!low;
  keyLight.shadow.mapSize.set(low?512:1024,low?512:1024);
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
  function globe(parts,id,hours,exam){
    section=parts[0];
    const globe=mesh(new T.SphereGeometry(1.976,coarse?36:72,coarse?24:48),0x235787);
    globe.material.roughness=.61;
    if(id==='day'){
      // Equinox, Earth-fixed frame. The subsolar meridian moves west from Greenwich.
      const lambda=-hours*Math.PI/12;
      const sun=new T.Vector3(Math.cos(lambda),0,-Math.sin(lambda));
      const night=mesh(new T.SphereGeometry(1.986,coarse?36:72,coarse?24:48,0,Math.PI*2,0,Math.PI/2),0x061431,[0,0,0],.77);
      night.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),sun.clone().negate());
      night.material.side=T.FrontSide;
      const rim=mesh(new T.TorusGeometry(2.008,.012,6,80),ice);
      rim.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),sun);
      if(!exam)for(const z of [-.54,0,.54]){
        const point=k=>[k*sun.x,-k*sun.z,z];
        line([point(2.42),point(2.13)],gold,.014);
        mesh(new T.ConeGeometry(.049,.13,14),gold,point(2.07)).quaternion.setFromUnitVectors(new T.Vector3(0,1,0),sun.clone().negate());
      }
    }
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
    // A relief model needs a closed lower boundary even when a transect
    // meets the edge of the grid. Reuse the actual surveyed edge vertices.
    const xyz=Array.from(pos.array),indices=Array.from(ground.index.array);
    const border=[];
    for(let j=0;j<n;j++)border.push(j);
    for(let j=0;j<n;j++)border.push(j*(n+1)+n);
    for(let j=0;j<n;j++)border.push((n+1)**2-1-j);
    for(let j=0;j<n;j++)border.push((n-j)*(n+1));
    const base=pos.count;
    for(const k of border){
      xyz.push(pos.getX(k),pos.getY(k),-length*.14);
      colors.push(.22,.12,.065);
    }
    const center=xyz.length/3;
    xyz.push(0,0,-length*.14);colors.push(.22,.12,.065);
    border.forEach((a,i)=>{
      const j=(i+1)%border.length,b=border[j];
      indices.push(a,b,base+i,b,base+j,base+i,center,base+i,base+j);
    });
    ground.deleteAttribute('uv');
    ground.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
    ground.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    ground.setIndex(indices);ground.computeVertexNormals();
    const mountain=mesh(ground,0xffffff);mountain.rotation.x=-Math.PI/2;
    mountain.userData.cutLayer={order:0,color:0xb58351,edge:0xffdb9c};
    mountain.material.vertexColors=true;mountain.material.roughness=.91;
    section=parts[1];
    line([[0,0,height/1000+.01],[length,0,.01]],gold,.012*length);
    for(const p of [[0,0,height/1000],[length,0,0]])oval(p,Array(3).fill(.029*length),gold);
  }
  // Axial leads, machined terminal caps and four-band IEC colour coding.
  // Values in the lesson are whole ohms from 1 to 12.
  function circuitPart(p,battery,resistance,exam){
    const [x,,z]=p;
    const cylinder=(dx,r,w,col,metal=.12)=>{
      const part=mesh(new T.CylinderGeometry(r,r,w,coarse?16:32),col,[x+dx,0,z],1,metal);
      part.rotation.z=Math.PI/2;return part;
    };
    const metal=0xbcc5cc;
    if(battery){
      cylinder(0,.18,.97,0x162238);
      cylinder(.34,.182,.26,0xd38347,.42);
      cylinder(.514,.073,.095,metal,.76);
      cylinder(-.498,.156,.038,metal,.75);
      for(const d of [-.478,.475])cylinder(d,.186,.025,0x384456,.64);
      // Physical polarity marks on the sleeve, facing the camera.
      for(const s of [-1,1]){
        mesh(new T.BoxGeometry(.102,.021,.01),ice,[s*.34,-.184,z]);
        if(s>0)mesh(new T.BoxGeometry(.021,.102,.01),ice,[s*.34,-.185,z]);
      }
      return;
    }
    const profile=[[-.46,0],[-.46,.067],[-.434,.115],[-.402,.134],[-.29,.134],[-.255,.118],[-.222,.113],[.222,.113],[.255,.118],[.29,.134],[.402,.134],[.434,.115],[.46,.067],[.46,0]];
    const body=mesh(new T.LatheGeometry(profile.map(([u,r])=>new T.Vector2(r,u)),coarse?16:36),0xe5c89a,p);
    body.rotation.z=-Math.PI/2;
    if(exam)return;
    const palette=[0x151311,0x723213,0xcf2027,0xf58116,0xffde1a,0x267642,0x2843ca,0x923a98,0x666875,0xf8fcff];
    const digits=resistance<10?10*resistance:resistance;
    const bands=[palette[Math.floor(digits/10)],palette[digits%10],resistance<10?0xd4a02c:palette[0],0xd4a02c];
    [-.343,-.174,-.04,.343].forEach((d,i)=>cylinder(d,Math.abs(d)>.3?.137:.116,.06,bands[i],bands[i]===0xd4a02c?.55:.05));
  }
  function bondAngles(id,shapes,parts){
    // Work from the actual vectors of the first molecule. Extra copies are
    // translated along X. Their neighbours must never enter this construction.
    const balls=shapes.filter(x=>x.kind==='ball').map(x=>x.points[0]);
    const center=vec(balls[0]),u=vec(balls[1]).sub(center).normalize(),v=vec(balls[2]).sub(center).normalize();
    const angle=u.angleTo(v);
    const n=new T.Vector3().crossVectors(u,v);
    if(n.lengthSq()<1e-9)n.set(0,0,1);else n.normalize();
    const point=(p,r)=>{const a=u.clone().applyAxisAngle(n,p*angle).multiplyScalar(r).add(center);return [a.x,-a.z,a.y]};
    section=parts[1];
    const radius=id==='methane'?.91:.695;
    const arc=Array.from({length:25},(_,i)=>point(i/24,radius));
    const guide=line(arc,gold,.015,true);
    const label=text(point(.5,radius+.235),Number((angle*180/Math.PI).toFixed(1))+'°');
    label.scale.set(.85,.2125,1);
    animators.push((_,next,spread)=>{
      const visible=!Array.from(spread.values()).some(x=>x>.01);
      guide.scale.setScalar(visible?1:0);
      label.scale.set(visible?.85:0,visible?.2125:0,1);
    });
  }
  // A glider, not a ball rolling with rotational inertia. Its centre stays
  // 0.18 m above the contact plane as specified by the lesson trajectory.
  function rampRig([degrees],parts,exam){
    const a=degrees*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
    const at=(x,y,h)=>[x*c+h*s,y,h*c-x*s];
    section=parts.at(-1);
    const slab=(dims,color,x,y,h,metal=.42)=>{
      const m=mesh(new T.BoxGeometry(...dims),color,at(x,y,h),1,metal);
      m.rotation.z=-a;return m;
    };
    slab([4.62,.13,1.16],0x587382,0,0,-.065);
    for(const side of [-1,1]){
      slab([4.62,.022,.075],0xd5e6ea,0,.51*side,.011,.68);
      slab([4.55,.031,.018],0x1a384e,0,.582*side,-.073);
    }
    for(let j=0;j<=20;j++){
      slab([.013,.006,j%5===0?.202:.083],j%5===0?gold:ice,j*.2-2,-.385,.003);
    }
    // Static triangular supports fixed to a horizontal base.
    const ground=-2.31*s-.38;
    mesh(new T.BoxGeometry(4.62*c+.72,.12,1.16),0x344556,[-.13*s,0,ground],1,.38);
    for(const side of [-1,1])for(const x of [-2,1.9]){
      const [u,y,h]=at(x,side*.39,-.13);
      const from=[u,y,ground+.06],to=[u,y,h];
      line([from,to],0xc8deec,.037);
      line([from,[u,y,ground+.06+.44*(h-ground-.06)]],0x467796,.067);
      mesh(new T.CylinderGeometry(.104,.125,.05,18),0x95abb0,[u,y,ground+.079],1,.66);
    }
    if(!exam){
      const pivot=at(1.81,-.62,0);
      const ray=(r,b)=>[pivot[0]-r*Math.cos(b),pivot[1],pivot[2]+r*Math.sin(b)];
      line([pivot,ray(1.1,0)],ice,.008);
      line(Array.from({length:30},(_,i)=>ray(.62,a*i/29)),gold,.014,true);
      text(ray(.95,a/2),'α');
    }
  }
  function glider(point,i,degrees){
    const a=degrees*Math.PI/180,c=Math.cos(a),s=Math.sin(a),local=[];
    function add(obj,x,y,h){
      obj.rotation.z=-a;
      local.push([obj,vec([x*c+h*s,y,h*c-x*s])]);
    }
    add(mesh(new T.BoxGeometry(.54,.067,.56),0x223c51),0,0,-.1465);
    add(mesh(new T.BoxGeometry(.46,.25,.48),0xd57d26),0,0,.011);
    add(mesh(new T.BoxGeometry(.41,.044,.46),0xffcf7a),0,0,.158);
    for(const side of [-1,1]){
      add(mesh(new T.BoxGeometry(.34,.058,.012),0x5b382b),0,side*.244,.026);
      for(const x of [-.159,.159])
        add(mesh(new T.CylinderGeometry(.023,.025,.01,10),0xc1cfcf,[0,0,0],1,.7),x,side*.176,.185);
    }
    const move=p=>{
      const v=vec(p);
      for(const [o,offset] of local)o.position.copy(v).add(offset);
    };
    move(point);
    animators.push((_,next)=>move(next[i].points[0]));
  }
  function dropRig([h],parts,exam){
    section=parts.at(-1);
    // The centre finishes at zero. The pad is one ball radius below it.
    mesh(new T.CylinderGeometry(.84,.94,.095,56),0x375369,[0,0,-.2775],1,.65);
    mesh(new T.CylinderGeometry(.65,.66,.05,56),0x25323a,[0,0,-.205]);
    for(const x of [-.54,.54]){
      mesh(new T.CylinderGeometry(.033,.033,h+.68,16),0x89aec6,[x,.23,h/2+.085],1,.71);
      mesh(new T.CylinderGeometry(.095,.108,.16,16),0x354e65,[x,.23,-.14]);
    }
    mesh(new T.BoxGeometry(1.24,.118,.53),0x416688,[0,.17,h+.42],1,.45);
    mesh(new T.CylinderGeometry(.147,.11,.175,28),0xa8b4c2,[0,0,h+.271],1,.65);
    const barrel=mesh(new T.CylinderGeometry(.388,.388,h+.52,40,1,true),0x93e6fa,[0,0,h/2+.08],.085);
    barrel.material.roughness=.14;
    for(const z of [-.155,h+.335])
      mesh(new T.TorusGeometry(.394,.023,8,36),0xa6b9cb,[0,0,z],1,.62).rotation.x=Math.PI/2;
    if(exam)return;
    for(let k=0;k<=4;k++){
      const z=h*(1-(k/4)**2);
      // Timing marks are an overlay, with no energy loss at the gates.
      const sensor=mesh(new T.BoxGeometry(.135,.046,.135),0x2c4b5a,[-.54,.23,z]);
      const led=oval([-.54,.156,z],[.038,.018,.015],0xffb331,1,12);
      const ray=line([[-.454,0,z],[.38,0,z]],0x6feadd,.006);
      animators.push(u=>{
        const reached=u>=k/4;
        led.material.emissive.setHex(reached?0xffaa26:0x151109);
        sensor.material.color.setHex(reached?0xc2822a:0x2c4b5a);
        ray.material.opacity=reached?.75:.12;ray.material.transparent=true;ray.material.depthWrite=false;
      });
    }
  }
  // World coordinates in the lab are (right, away, up). All dimensions of the
  // optical bench scale with the trajectory, including the moving tangent.
  function launchBench(shapes,parts,exam){
    const path=shapes[0].points,L=path.at(-1)[0],H=path[25][2],s=Math.max(L,H);
    section=parts.at(-1);
    const beam=(x,z,w,h,d,c)=>mesh(new T.BoxGeometry(w*s,h*s,d*s),c,[x,0,z*s],1,.46);
    beam(L/2,-.071,L/s+.17,.055,.115,0x416481);
    beam(L/2,-.042,L/s+.17,.006,.117,0xbddde8);
    for(const x of [0,L]){
      beam(x,-.116,.095,.035,.16,0x26394b);
      beam(x,-.033,.058,.02,.073,0xe79131);
    }
    for(let i=0;i<=20;i++)beam(L*i/20,-.052,.003,i%5?.014:.031,.119,ice);
    line(path,mint,.005*s,true);
    for(let j=0;j<11;j++)line([[L/2,0,H*j/11],[L/2,0,H*(j+.52)/11]],ice,.0026*s);
    if(!exam){
      const ticks=Array.from({length:7},(_,i)=>(i+1)/8).map(u=>[u*L,0,4*H*u*(1-u)]);
      cluster(ticks,Array(3).fill(.011*s),ice);
      text([L/2,0,-.19*s],'L').scale.multiplyScalar(1.36);
      text([L/2,0,H+.146*s],'H').scale.multiplyScalar(1.36);
    }
    section=parts[0];
    const ball=oval(path[0],Array(3).fill(.026*s),gold,1,36);
    ball.material.metalness=.46;
    const stem=mesh(new T.CylinderGeometry(.004*s,.004*s,1,10),gold);
    const tip=mesh(new T.ConeGeometry(.014*s,.034*s,20),gold);
    const up=new T.Vector3(0,1,0),v=new T.Vector3(),k=.185*s/Math.hypot(L,4*H);
    animators.push((_,next)=>{
      const [x,,z]=next[1].points[0];
      ball.position.set(x,z,0);
      v.set(L,4*H*(1-2*x/L),0).multiplyScalar(k);
      const len=v.length();
      v.normalize();
      const head=Math.min(.034*s,.4*len);
      stem.scale.y=len-head;
      stem.quaternion.setFromUnitVectors(up,v);tip.quaternion.copy(stem.quaternion);
      stem.position.copy(ball.position).addScaledVector(v,(len-head)/2);
      tip.scale.y=head/(.034*s);tip.position.copy(ball.position).addScaledVector(v,len-head/2);
      stem.visible=tip.visible=len>.032*s;
    });
  }
  function balanceRig([f,l,r],parts,exam){
    section=parts.at(-1);
    const block=(x,y,z,w,h,d,c)=>mesh(new T.BoxGeometry(w,h,d),c,[x,y,z],1,.43);
    // Bearing supported on two cheeks with a continuous axle.
    block(0,0,-1.75,1.12,.16,.98,0x355476);
    for(const y of [-.21,.21]){
      for(const sign of [-1,1])line([[sign*.4,y,-1.68],[0,y,0]],0x7495ac,.086);
      mesh(new T.CylinderGeometry(.2,.2,.1,32),0x30587d,[0,y,0],1,.58).rotation.x=Math.PI/2;
    }
    line([[0,-.32,0],[0,.32,0]],gold,.109);
    block((r-l)/2,0,0,r+l+.28,.23,.24,0x447396);
    block((r-l)/2,0,.125,r+l+.28,.022,.25,ice);
    for(let i=-2*l;i<=2*r;i++)if(i)block(i/2,-.126,.06,.024,i%2?.055:.117,.016,ice);
    for(const [x,p,c,n] of [[-l,f,gold,'₁'],[r,f*l/r,mint,'₂']]){
      section=parts.at(-1);
      const h=.4+span*.08;
      line([[0,0,h],[x,0,h]],c,.018);
      for(const a of [0,x])line([[a,0,h-.09],[a,0,h+.09]],ice,.022);
      if(!exam)text([x/2,0,h+.14*span],'l'+n+' = '+Math.abs(x)).scale.multiplyScalar(Math.min(1.4,Math.abs(x)*4/span));
      section=parts[0];
      const b=.17*Math.cbrt(p),z=-.67-b;
      block(x,0,0,.117,.309,.3,c);
      line([[x,0,-.15],[x,0,z+b]],ice,.021);
      mesh(new T.TorusGeometry(.073,.024,8,24),c,[x,0,-.634],1,.6);
      mesh(new T.CylinderGeometry(b,b,2*b,32),c,[x,0,z],1,.39);
      for(const d of [-.82,.82])mesh(new T.CylinderGeometry(b*1.015,b*1.015,.15*b,32),0x36425a,[x,0,z+b*d],1,.55);
      if(!exam)text([x,-b,z-b-.17*span],'F'+n).scale.multiplyScalar(1.43);
    }
  }
  function gravityRig(shapes,parts,exam){
    const r=shapes[0].size,[x,,end]=shapes[2].points[1],len=1-end;
    section=parts[0];
    // Symmetric profile keeps the centre of mass at the indicated origin.
    const profile=[[0,-1],[.83,-1],[.97,-.92],[.97,-.78],[.89,-.7],[.89,.7],[.97,.78],[.97,.92],[.83,1],[0,1]];
    mesh(new T.LatheGeometry(profile.map(([u,z])=>new T.Vector2(r*u,r*z)),48),0xc58139,[0,0,1],1,.56);
    for(const d of [-.65,.65])mesh(new T.CylinderGeometry(.91*r,.91*r,.1*r,40),0x30485d,[0,0,1+d*r],1,.54);
    section=parts.at(-1);
    const y=-r*1.04;
    for(let j=0;j<2;j++)mesh(new T.BoxGeometry(r*.66,r*.065,r*.04),ice,[0,y,1]).rotation.z=j*Math.PI/2;
    mesh(new T.TorusGeometry(.22*r,.034*r,6,32),ice,[0,y,1]);
    for(let j=0;j<9;j++)line([[j*x/9,y,1],[(j+.53)*x/9,y,1]],ice,.018*r);
    const head=Math.min(len*.57,r*.52);
    line([[x,y,1],[x,y,end+head]],gold,Math.min(head*.18,.062*r));
    mesh(new T.ConeGeometry(head*.43,head,24),gold,[x,y,end+head/2]).rotation.z=Math.PI;
    if(!exam)text([x,y,end-.18*span],'mg').scale.multiplyScalar(1.38);
  }
  function inductionRig([current,r],parts,exam){
    section=parts[0];
    line([[0,0,-3],[0,0,3]],0xe69056,.18).material.metalness=.58;
    for(const d of [-1,1]){
      line([[0,0,2.54*d],[0,0,2.98*d]],0x426481,.29);
      for(const h of [2.52,2.94])mesh(new T.CylinderGeometry(.3,.3,.07,28),ice,[0,0,h*d],1,.6);
    }
    mesh(new T.ConeGeometry(.41,.77,32),gold,[0,0,3.36]);
    if(!exam)text([0,0,4.52],'I').scale.multiplyScalar(1.54);
    section=parts.at(-1);
    for(let j=1;j<=6;j++){
      const c=j===r?gold:sky;
      const ring=mesh(new T.TorusGeometry(j,.024+current/j*.009,8,coarse?64:112),c);
      ring.rotation.x=Math.PI/2;
      // B is tangent in the direction z cross radius for upward current.
      for(const a of [.75,Math.PI+.75]){
        const u=Math.cos(a),v=Math.sin(a);
        const tip=mesh(new T.ConeGeometry(j===r?.23:.14,.46,16),c,[j*u,j*v,0]);
        tip.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),vec([-v,u,0]));
      }
    }
    line([[0,0,0],[r,0,0]],ice,.03);
    if(!exam)text([r/2,0,.65],'r');
  }
  // Optical bench in the xz plane, y goes away from the observer. The scale
  // sits behind the glass. Only the ray through the centre of curvature exits
  // without another angular deflection.
  function opticalBench(id,[degrees,n],parts,exam){
    const mirror=id==='mirror',rad=Math.PI/180,a=degrees*rad;
    const b=mirror?a:Math.asin(Math.sin(a)/n);
    const r=2.55,steel=0x5d798f;
    section=parts[0];
    if(mirror){
      const layer=(w,h,d,y,z,c,metal)=>mesh(new T.BoxGeometry(w,h,d),c,[0,y,z],1,metal);
      layer(5.96,.055,.82,0,-.0275,0xd5edfa,.6).material.roughness=.12;
      layer(6,.16,.88,0,-.135,steel,.46);
      for(const sign of [-1,1]){
        const x=2.64*sign;
        mesh(new T.BoxGeometry(.39,.31,1.04),0x213952,[x,0,-.25],1,.43);
        mesh(new T.BoxGeometry(.67,.09,1.34),steel,[x,0,-.44],1,.4);
        const screw=mesh(new T.CylinderGeometry(.095,.095,.04,16),ice,[x,-.54,-.25],1,.55);
        screw.rotation.x=Math.PI/2;
        line([[x-.06,-.565,-.25],[x+.06,-.565,-.25]],0x0c1929,.014);
      }
    }else{
      const profile=new T.Shape();
      profile.moveTo(-r,0);profile.absarc(0,0,r,Math.PI,2*Math.PI,false);
      profile.closePath();
      const prism=new T.ExtrudeGeometry(profile,{depth:.66,bevelEnabled:false,curveSegments:coarse?48:96});
      prism.translate(0,0,-.33);
      const glass=mesh(prism,0x299ec9,[0,0,0],n===1?.06:.19,0);
      glass.material.side=T.DoubleSide;glass.material.roughness=.16;
      for(const y of [-.33,.33]){
        line([[-r,y,0],[r,y,0]],ice,.016);
        line(Array.from({length:65},(_,i)=>[r*Math.cos(i*Math.PI/64),y,-r*Math.sin(i*Math.PI/64)]),sky,.019,true);
      }
      for(const x of [-r,r])line([[x,-.33,0],[x,.33,0]],ice);
    }
    section=parts[1];
    const signs=mirror?[1]:[1,-1];
    for(const sign of signs){
      for(let i=0;i<12;i++)line([[0,0,sign*(i*.23+.04)],[0,0,sign*(i*.23+.17)]],ice,.013);
      if(exam)continue;
      const track=new T.Shape();
      track.absarc(0,0,2.18,0,Math.PI,false);
      track.absarc(0,0,1.76,Math.PI,0,true);track.closePath();
      const rim=mesh(new T.ExtrudeGeometry(track,{depth:.07,bevelEnabled:false,curveSegments:48}),0x25465f,[0,.54,0],1,.18);
      if(sign<0)rim.rotation.z=Math.PI;
      const ticks=[];
      for(let i=-90;i<=90;i+=5){
        for(const length of [1.78,i%15===0?2.12:1.93])ticks.push(vec([length*Math.sin(i*rad),.46,sign*length*Math.cos(i*rad)]));
      }
      put(new T.LineSegments(use(new T.BufferGeometry().setFromPoints(ticks)),use(new T.LineBasicMaterial({color:ice}))),[0,0,0]);
    }
    for(const side of [-1,1]){
      const angle=side<0?a:b,sign=side>0&&!mirror?-1:1;
      const pt=(radius,t=angle)=>[side*radius*Math.sin(t),0,sign*radius*Math.cos(t)];
      const axis=vec(pt(1)),tint=side<0?gold:mint;
      section=parts[side<0?2:3];
      // Collimator with a recessed aperture and two knurled collars.
      if(side<0&&!exam){
        for(const [from,to,width,c] of [[2.49,2.63,.09,steel],[2.63,3.05,.155,0x19334b],[2.65,2.7,.17,gold],[2.94,2.99,.17,steel],[3.05,3.13,.12,steel]]){
          const sleeve=mesh(new T.CylinderGeometry(width,width,to-from,24),c,pt((from+to)/2),1,.46);
          sleeve.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),axis);
        }
      }
      const end=side<0&&!exam?2.49:3;
      const beam=line([[0,0,0],pt(end)],tint,.026);
      beam.userData.light=tint;beam.material.emissiveIntensity=.73;
      const arrow=mesh(new T.ConeGeometry(.095,.26,20),tint,pt(1.5));
      arrow.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),axis.multiplyScalar(side));
      if(!exam){
        line(Array.from({length:25},(_,i)=>pt(.82,i*angle/24)),tint,.024,true);
        // Keep the symbol inside its measured sector. Very narrow
        // wedges use a leader from the midpoint of the measured arc.
        const narrow=angle<.48;
        const q=pt(1.19,narrow?(angle+Math.PI/2)/2:angle/2);
        if(narrow)line([pt(.82,angle/2),q],tint,.009);
        const label=text(q,side<0||mirror?'α':'β');
        label.scale.multiplyScalar(1.3);
      }
    }
  }
  // Metres, positive z up. The pressure readout is a remote transducer,
  // not a standpipe (the height of the readout does not enter p).
  function hydrostatics(model,v,parts,exam){
    const pressure=model.id==='pressure',state=model.instrument(v);
    const R=pressure?1:2.5,H=pressure?7:2.32;
    const steel=0x8598a9,ink=0x152d43;
    const label=(p,s,k=1)=>text(p,s).scale.set(2*k,.5*k,1);
    const ring=(r,z,w,c)=>{
      const o=mesh(new T.TorusGeometry(r,w,8,64),c,[0,0,z],1,.52);
      o.rotation.x=Math.PI/2;
    };
    section=parts[0];
    mesh(new T.CylinderGeometry(R,R,H,64,1,true),0x0b97d6,[0,0,-H/2],.19);
    const surface=new T.Shape();
    surface.absarc(0,0,R,0,2*Math.PI,false);
    if(!pressure){
      const hole=new T.Path();
      hole.moveTo(-1,-1);hole.lineTo(-1,1);hole.lineTo(1,1);hole.lineTo(1,-1);hole.closePath();
      surface.holes.push(hole);
    }
    const water=mesh(new T.ShapeGeometry(surface,32),0x44cde6,[0,0,0],.33);
    water.rotation.x=-Math.PI/2;water.material.side=T.DoubleSide;
    mesh(new T.CylinderGeometry(R+.06,R+.13,.15,64),steel,[0,0,-H-.075],1,.65);
    ring(R+.025,-H+.03,.045,ink);ring(R+.01,.04,.035,ice);
    for(const x of [-1,1])for(const y of [-1,1])
      mesh(new T.CylinderGeometry(.12,.14,.095,16),ink,[x*R*.61,y*R*.61,-H-.19]);
    if(pressure){
      section=parts[1];
      const z=-v;
      line([[0,0,.22],[0,0,z]],ink,.041);
      mesh(new T.CylinderGeometry(.27,.27,.54,40),steel,[0,0,z],1,.58);
      mesh(new T.CylinderGeometry(.11,.23,.18,24),ink,[0,0,z+.36]);
      for(const dz of [-.2,.2])ring(.27,z+dz,.03,gold);
      for(let i=0;i<4;i++){
        const a=i*Math.PI/2,pt=r=>[r*Math.cos(a),r*Math.sin(a),z];
        line([pt(.258),pt(.287)],ink,.079);
        if(exam)continue;
        const tip=mesh(new T.ConeGeometry(.063,.14,16),gold,pt(.39));
        tip.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),vec([-Math.cos(a),-Math.sin(a),0]));
        line([pt(.46),pt(.5+v*.066)],gold,.023);
      }
      section=parts[2];
      mesh(new T.BoxGeometry(.09,7.08,.08),steel,[-1.12,0,-3.5],1,.54);
      for(let i=0;i<=35;i++){
        line([[-1.15,-.06,-i/5],[i%5?-1.25:-1.42,-.06,-i/5]],ice,.015);
        if(!exam&&i%5===0)label([-1.78,-.06,-i/5],String(i/5),.9);
      }
      line([[-1.45,-.08,z],[-.32,-.08,z]],gold,.028);
      if(!exam)label([-2.27,0,0],'m');
      section=parts[3];
      // The signal cable leaves the column over the rim.
      line([[0,0,.22],[.56,0,.42],[1.51,0,.27],[2.47,.18,-.67],[3,.18,-1.52]],steel,.046,true);
      const dial=(r,len,y,col,metal=.35)=>{
        mesh(new T.CylinderGeometry(r,r,len,64),col,[3,y,-2.5],1,metal).rotation.x=Math.PI/2;
      };
      dial(1.58,.32,0,steel);dial(1.49,.04,-.174,ink,0);
      mesh(new T.TorusGeometry(1.53,.055,10,64),ice,[3,-.19,-2.5],1,.64);
      if(exam)return;
      const polar=(a,r,y=-.23)=>[3+r*Math.sin(a),y,-2.5+r*Math.cos(a)];
      for(let i=0;i<=35;i++){
        const a=state.angleAt(2*i);
        line([polar(a,1.04),polar(a,i%5?.96:.85)],i>30?gold:ice,.018);
        if(i%5===0)label(polar(a,1.233,-.27),String(2*i),.92);
      }
      line([polar(state.angle,-.21,-.26),polar(state.angle,.95,-.26)],0xff6745,.042);
      dial(.119,.097,-.29,gold);label([3,-.28,-3.55],'kPa',1.15);
      label([3,0,-4.87],state.kPa.toFixed(2)+' kPa',1.42);
      return;
    }
    const {depth,center,lift,ratio}=state;
    // Corresponding layers keep the same grain when the waterline moves.
    const board=document.createElement('canvas');board.width=512;board.height=512;
    const ctx=board.getContext('2d');
    ctx.fillStyle='#e7ac68';ctx.fillRect(0,0,512,512);
    for(let j=-8;j<=140;j++){
      ctx.beginPath();
      for(let x=0;x<=512;x+=2){
        const d=(x-310)**2/2500+(4*j-226)**2/600;
        ctx.lineTo(x,j*4+5*Math.sin(.02*x+.09*j)+1.4*Math.sin(x*.008+j)+
          18*Math.tanh(.25*(j-56))*Math.exp(-d*.28));
      }
      ctx.strokeStyle=j%6?'#8a3b213d':'#64371966';ctx.stroke();
    }
    const texture=use(new T.CanvasTexture(board));texture.colorSpace=T.SRGBColorSpace;
    for(const [i,low,high,tint] of [[1,-depth,0,0x70cde7],[2,0,2-depth,0xffffff]]){
      if(high<=low)continue;
      section=parts[i];
      const geom=new T.BoxGeometry(2,high-low,2);
      const uv=geom.attributes.uv;
      for(let j=0;j<uv.count;j++)if(j<8||j>=16)uv.setY(j,(low+depth+uv.getY(j)*(high-low))/2);
      // A single exterior: remove the shared face of the two layers.
      const indices=[];
      for(const group of geom.groups){
        if(depth<2&&group.materialIndex===(i===1?2:3))continue;
        indices.push(...geom.index.array.slice(group.start,group.start+group.count));
      }
      geom.setIndex(indices);geom.clearGroups();
      const block=mesh(geom,tint,[0,0,(high+low)/2],1,0);
      block.material.map=texture;block.material.roughness=.75;
    }
    section=parts[1];
    const edge=1.009;
    line([[-edge,-edge,0],[edge,-edge,0],[edge,edge,0],[-edge,edge,0],[-edge,-edge,0]],ice);
    if(exam)return;
    section=parts[2];
    for(let j=0;j<=10;j++){
      const z=-depth+j/5;
      line([[-.97,-1.01,z],[j%5?-.84:-.67,-1.01,z]],ink,.014);
    }
    label([-1.87,-1,-depth/2-.30],Math.round(100*ratio)+'%',.92);
    // Offset the vector diagram for legibility. Both lines of action
    // actually pass through the central axis of the homogeneous block.
    section=parts[3];
    for(const [sign,z,x,color,symbol] of [[1,lift,1.54,mint,'Fₐ'],[-1,center,2.23,gold,'mg']]){
      const length=1.4*ratio,tip=Math.min(.18,.7*length);
      for(let j=0;j<5;j++)line([[1.01+j*(x-1)/5,-1.04,z],[1.01+(j+.55)*(x-1)/5,-1.04,z]],color,.012);
      line([[x,-1.04,z],[x,-1.04,z+sign*(length-tip)]],color,.031);
      const cone=mesh(new T.ConeGeometry(.078,tip,16),color,[x,-1.04,z+sign*(length-tip/2)]);
      if(sign<0)cone.rotation.x=Math.PI;
      label([x,-1.04,z+sign*(length+.205)],symbol,.98);
    }
  }
  function apparatus(model,values,parts,exam){
    const id=model.id;
    section=parts.at(-1);
    if(id==='mirror'||id==='refraction')return opticalBench(id,values,parts,exam);
    if(id==='field')return inductionRig(values,parts,exam);
    if(id==='slope')return rampRig(values,parts,exam);
    if(id==='fall')return dropRig(values,parts,exam);
    if(id==='pressure'||id==='buoyancy')return hydrostatics(model,values[0],parts,exam);
    if(id==='spring'||id==='pendulum'){
      const length=id==='spring'?2+values[0]*9.81/values[1]:values[0];
      const w=Math.max(id==='spring'?1.85:1.04,length*.58);
      if(!exam){
        const side=w*.45;
        if(id==='pendulum'){
          for(let i=0;i<10;i++)line([[0,0,-length*i/10],[0,0,-length*(i+.5)/10]],ice,.008);
          line(Array.from({length:33},(_,i)=>{
            const a=.15*(i/16-1);
            return [length*Math.sin(a),0,-length*Math.cos(a)];
          }),sky,.014);
          // Graduated arc centred at the actual pivot, angles in radians.
          const arc=(a,k)=>[k*length*Math.sin(a),.06,-k*length*Math.cos(a)];
          line(Array.from({length:41},(_,i)=>arc(.01*(i-20),.68)),gold);
          for(let i=-4;i<=4;i++)line([arc(i*.05,.65),arc(i*.05,Math.abs(i)===3?.73:.7)],Math.abs(i)===3?gold:ice,length*.004);
          text([-side*.53,0,-length*.5],'L');
        }else{
          // Marks refer to the centre of the weight. The brass ring is equilibrium.
          for(const [z,label,col,x] of [[-2,'L₀',ice,-side],[-length,'x = 0',gold,side]]){
            line([[x*.78,.15,z],[x*1.14,.15,z]],col,.025);
            mesh(new T.CylinderGeometry(.065,.065,.08,20),col,[x,.15,z],1,.4);
            text([x*1.42,.15,z+.21],label);
          }
          for(let i=-5;i<=5;i++)if(i){
            line([[side,.15,-length+i/10],[side+(Math.abs(i)===5?.17:.09),.15,-length+i/10]],ice,.012);
          }
        }
      }
      mesh(new T.BoxGeometry(w,.09,.3),0x96a5b3,[0,0,.08],1,.72);
      for(const s of [-1,1]){
        line([[s*w*.45,.15,.1],[s*w*.45,.15,-length-.6]],0xbcc6d5,.028);
        mesh(new T.BoxGeometry(.24,.08,.56),0x405063,[s*w*.45,.15,-length-.6]);
      }
    }else if(id==='series'||id==='parallel'){
      const parallel=id==='parallel',[u,a,b]=values;
      mesh(new T.BoxGeometry(4.68,3.28,.14),0x174748,[0,.26,0],1,.26);
      for(const d of [-1,1]){
        line([[d*2,0,-1],[d*2,0,1]],0xd38046,.046);
        for(const z of [-1.39,1.39]){
          mesh(new T.CylinderGeometry(.079,.079,.052,20),0xa4b3b8,[2.12*d,.17,z],1,.68).rotation.x=Math.PI/2;
          line([[2.12*d-.05,.14,z],[2.12*d+.05,.14,z]],0x2b3f4a,.011);
        }
        for(const z of parallel?[-1,0,1]:[-1,1]){
          const x=d*2;
          mesh(new T.CylinderGeometry(.108,.128,.22,18),0xba8951,[x,.081,z],1,.62).rotation.x=Math.PI/2;
          mesh(new T.TorusGeometry(.082,.019,6,20),0xefd5a0,[x,-.034,z],1,.57);
          const end=z===-1?(d<0?.515:.56):parallel?.46:1.46;
          line([[x,0,z],[d*end,0,z]],0xf6bd71,.036).material.metalness=.61;
          if(z!==-1&&d===1)mesh(new T.ConeGeometry(.097,.205,20),mint,[1.7,0,z]).rotation.z=Math.PI/2;
        }
        const x=.86*d;
        mesh(new T.CylinderGeometry(.157,.157,.04,28),d>0?0xdb4732:0x1770b4,[x,0,-.69]).rotation.x=Math.PI/2;
        line([[x-.089,-.032,-.69],[x+.089,-.032,-.69]],ice,.023);
        if(d>0)line([[x,-.032,-.6],[x,-.032,-.78]],ice,.023);
      }
      if(!parallel)line([[-.54,0,1],[.54,0,1]],0xf6bd71,.036);
      if(!exam){
        const tag=(x,z,s)=>text([x,-.17,z],s).scale.multiplyScalar(1.21);
        tag(0,-1.36,u+' V');
        const amps=i=>Number(i.toFixed(2))+' A';
        if(parallel){
          tag(-.85,1.36,a+' Ω');tag(.85,1.36,amps(u/a));
          tag(-.85,.36,b+' Ω');tag(.85,.36,amps(u/b));
        }else{
          tag(-1,1.36,a+' Ω');tag(1,1.36,b+' Ω');
          tag(0,.06,amps(u/(a+b)));
        }
      }
    }
  }
  let section='',previous='',currentSize='',span=1,animators=[],lastFocus;
  const meshes=[],resources=new Set();
  const use=resource=>{resources.add(resource);return resource};
  function reset(){
    releaseCut();
    sectionKey='';disposeCap();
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
  function mesh(geometry,color,p=[0,0,0],alpha=1,metal=.07){
    const mat=use(new T.MeshStandardMaterial({color,metalness:metal,roughness:.42,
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
  // Identical small anatomical structures share a single draw call.
  function cluster(points,radii,color,detail=12){
    if(!points.length)return;
    const material=use(new T.MeshStandardMaterial({color,roughness:.64,metalness:0,side:T.DoubleSide}));
    const object=use(new T.InstancedMesh(use(new T.SphereGeometry(1,detail,Math.ceil(detail*.7))),material,points.length));
    const q=new T.Quaternion(),scale=vec(radii);scale.z=Math.abs(scale.z);
    const matrix=new T.Matrix4();
    points.forEach((p,i)=>object.setMatrixAt(i,matrix.compose(vec(p),q,scale)));
    object.instanceMatrix.needsUpdate=true;object.computeBoundingSphere();
    return put(object,[0,0,0]);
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
    sprite.scale.set(.68*span,.17*span,1);sprite.renderOrder=4;return sprite;
  }
  function face(points,color,opacity){
    const vertices=points.map(vec), geo=new T.BufferGeometry().setFromPoints(vertices);
    const indices=[];
    for(let i=2;i<points.length;i++)indices.push(0,i-1,i);
    geo.setIndex(indices);geo.computeVertexNormals();
    const f=mesh(geo,color,[0,0,0],opacity);f.material.side=T.DoubleSide;
    return f;
  }
  // Develop the lateral sheet without stretching it. For a cone the
  // generator has constant length L and the arc length is always 2πr.
  // A cylinder is a strip with curvature (1-u)/r. Only update vertices
  // while the net is moving, keeping indices and materials on the GPU.
  function roundNet(id,[r,h],parts){
    const cone=id==='cone',L=Math.hypot(r,h),n=coarse?64:128;
    const sheet=new T.PlaneGeometry(1,1,n,1);
    const p=sheet.attributes.position;
    section=parts[0];
    const surface=mesh(sheet,0x1ba5ba,[0,0,0],.45,.22);
    surface.material.side=T.DoubleSide;
    surface.material.roughness=.28;
    const outline=color=>put(new T.Line(use(new T.BufferGeometry().setAttribute('position',
      new T.Float32BufferAttribute(new Float32Array((n+1)*3),3))),use(new T.LineBasicMaterial({color}))),[0,0,0]);
    const lower=outline(ice),upper=cone?null:outline(ice);
    const ribs=Array.from({length:9},(_,i)=>line([[0,0,0],[0,0,1]],i%8?0x7ddbd9:gold,span*(i%8?.003:.011)));
    const slant=cone?dimension([0,0,0],'ℓ',L,[1,0]):null;
    const top=new T.Vector3(),bottom=new T.Vector3(),up=new T.Vector3(0,1,0),axis=new T.Vector3();
    const baseX=(cone?L*Math.sin(Math.min(Math.PI/2,Math.PI*r/L)):Math.PI*r)+r*.16;
    const offset=r*1.14;
    const angle=Math.atan2(r,h);
    let last=-1;
    animators.push((_,__,spread)=>{
      const u=spread.get(parts[0])||0;
      if(u===last)return;
      last=u;
      const t=1-u,a=angle*t+Math.PI/2*u,arc=cone?r/(L*Math.sin(a)):t;
      const turn=Math.PI*u/2,sy=Math.sin(turn),cy=Math.cos(turn);
      const apex=h/2*t+L*(1+Math.min(0,Math.cos(Math.PI*r/L)))*.5*u;
      for(let i=0;i<=n;i++){
        const theta=(2*i/n-1)*Math.PI,phi=theta*arc;
        const x=arc<1e-6?r*theta:r*Math.sin(phi)/arc;
        const z=cone?L*Math.sin(a)*Math.cos(phi):r*(t+(arc<1e-6?0:(Math.cos(phi)-1)/arc));
        if(cone)top.set(0,apex,0);else top.set(x,h/2,z);
        if(cone)bottom.set(x,apex-L*Math.cos(a)*cy-z*sy,z*cy-L*Math.cos(a)*sy);
        else bottom.set(x,-h/2,z);
        top.x-=offset*u;bottom.x-=offset*u;
        p.setXYZ(i,top.x,top.y,top.z);
        p.setXYZ(i+n+1,bottom.x,bottom.y,bottom.z);
        lower.geometry.attributes.position.setXYZ(i,bottom.x,bottom.y,bottom.z);
        upper?.geometry.attributes.position.setXYZ(i,top.x,top.y,top.z);
        if(i%(n/8)===0){
          const rib=ribs[i*8/n];
          axis.subVectors(top,bottom);
          if(slant&&i===3*n/4)slant.position.lerpVectors(top,bottom,.58);
          rib.position.lerpVectors(top,bottom,.5);
          rib.scale.y=axis.length();
          rib.quaternion.setFromUnitVectors(up,axis.normalize());
        }
      }
      for(const obj of [surface,lower,upper].filter(Boolean)){
        obj.geometry.attributes.position.needsUpdate=true;
        obj.geometry.computeBoundingSphere();
      }
      sheet.computeVertexNormals();
    });
    for(const sign of cone?[-1]:[-1,1]){
      section=parts[sign<0?3:4];
      const disk=mesh(new T.CircleGeometry(r,n),sign<0?0x237ddc:0x468ffc,[0,0,sign*h/2],.77);
      disk.material.side=T.DoubleSide;
      const ring=mesh(new T.TorusGeometry(r,.012*span,8,n),ice);
      animators.push((_,__,spread)=>{
        const u=spread.get(disk.userData.section)||0;
        disk.rotation.x=-(1-u)*Math.PI/2;
        disk.position.set(baseX*u,sign*(h/2*(1-u)+(cone?0:r*1.12*u)),0);
        ring.position.copy(disk.position);ring.rotation.copy(disk.rotation);
      });
    }
    section=parts[1];
    line([[0,0,-h/2],[0,0,h/2]],gold,.017*span);
    for(const sign of [-1,1])oval([0,0,sign*h/2],Array(3).fill(span*.034),gold);
    dimension([0,0,0],'h',h,[-1,0]);
    section=parts[2];
    line([[0,0,-h/2],[r,0,-h/2]],gold,.017*span);
    dimension([r*.65,0,-h/2],'r',r,[0,1]);
    const d=Math.min(r,h)*.19;
    line([[0,0,-h/2+d],[d,0,-h/2+d],[d,0,-h/2]],ice).userData.envelope=true;
  }
  // A dimension belongs to its folding face. Place its tag in screen
  // space after the hinge has rotated, keeping the anchor on the edge.
  function dimension(point,symbol,value,direction){
    const compact=value===null&&symbol.length===1&&symbol!=='O';
    const c=document.createElement('canvas');c.width=compact?94:216;c.height=80;
    const ctx=c.getContext('2d');
    ctx.fillStyle='#092139';ctx.strokeStyle='#ffd37e';ctx.lineWidth=3;
    ctx.beginPath();ctx.roundRect(3,3,c.width-6,74,21);ctx.fill();ctx.stroke();
    ctx.font='600 44px sans-serif';ctx.fillStyle='#fffaf0';ctx.textAlign='center';
    const rounded=value===null?null:Number(value.toFixed(2));
    ctx.fillText(value===null?symbol:symbol+(Math.abs(value-rounded)<1e-9?' = ':' ≈ ')+rounded,c.width/2,55,c.width-22);
    const map=use(new T.CanvasTexture(c));map.colorSpace=T.SRGBColorSpace;
    const sprite=put(new T.Sprite(use(new T.SpriteMaterial({map,depthTest:false,depthWrite:false}))),point);
    sprite.userData.dimension=direction;sprite.userData.compact=compact;sprite.renderOrder=10;
    return sprite;
  }
  function placeDimensions(width,height,hidden,focus,cut){
    if(cut===1){pivot.updateMatrixWorld(true);camera.updateMatrixWorld()}
    const occupied=[],pos=new T.Vector3(),scale=new T.Vector3();
    const sy=Math.min(25,Math.max(20,height*.068));
    for(const tag of meshes){
      const dir=tag.userData.dimension;
      if(!dir)continue;
      const sx=sy*(tag.userData.compact?1.18:2.7);
      const part=tag.userData.section;
      tag.visible=cut===1&&!hidden?.has(part)&&(!focus||focus===part)&&(!tag.userData.envelope||tag.visible);
      if(!tag.visible)continue;
      pos.setFromMatrixPosition(tag.matrixWorld).applyMatrix4(camera.matrixWorldInverse);
      const units=-2*pos.z*Math.tan(camera.fov*Math.PI/360)/(height*camera.zoom);
      if(units<=0){tag.visible=false;continue}
      pos.applyMatrix4(camera.projectionMatrix);
      const x=(1+pos.x)*width/2,y=(1-pos.y)*height/2;
      const candidates=[dir,[1,0],[-1,0],[0,1],[0,-1],[-1,-1],[1,1],[-1,1],[1,-1],[0,0]];
      const offset=candidates.find(([dx,dy])=>{
        const u=x+dx*(sx/2+5),v=y+dy*(sy/2+6);
        if(u<sx/2+2||u>width-sx/2-2||v<sy/2+2||v>height-sy/2-2||
          occupied.some(([l,t,w])=>Math.abs(l-u)<(sx+w)/2+3&&Math.abs(t-v)<sy+3))return false;
        occupied.push([u,v,sx]);return true;
      });
      if(!offset){tag.visible=false;continue}
      scale.setFromMatrixScale(tag.parent.matrixWorld);
      tag.scale.set(sx*units/scale.x,sy*units/scale.y,1);
      tag.center.set(.5-offset[0]*(.5+5/sx),.5+offset[1]*(.5+6/sy));
    }
  }
  function panelNet(id,[a,h],parts){
    const panels=globalThis.AG_GEOMETRY.hingedFaces(id,a,h);
    const pyramid=id==='pyramid',stroke=Math.min(.008*span,.018*Math.min(a,h));
    const colors=pyramid?[0x13869c,0x169baf,0x2472bc,0x186299,0x51bfd1]:
      [0x16899e,0x27569b,0x146999,0xe6a346,0xf2be69];
    for (const [index,{points,turn}] of panels.entries()){
      section=parts[index];
      const f=face(points,colors[index],pyramid&&index?.56:.78);
      f.material.roughness=.24;f.material.metalness=.16;
      const [p,q]=points;
      for(let i=0;i<points.length;i++){
        const edge=line([points[i],points[(i+1)%points.length]],0xc5e8ff,stroke*.63);
        edge.material.metalness=.38;
      }
      if(pyramid && index===1){
        const mid=[0,-a/2,-h/2],apex=points[2];
        line([mid,apex],gold,stroke*1.4);
        const t=.085*Math.min(a,h);
        line([[t,-a/2,-h/2],[t,-a/2+t*a/(2*h),-h/2+t],[0,-a/2+t*a/(2*h),-h/2+t]],ice);
        dimension([0,-a/4,0],'ℓ',Math.hypot(a/2,h),[-1,0]);
      }
      if(!index){
        line([p,q],gold,stroke*1.6);
        dimension([0,p[1],p[2]],'a',a,[0,1]);
      }
      if(!pyramid&&index===2){
        line([p,q],gold,stroke*1.6);
        dimension([p[0],p[1],0],'h',h,[1,0]);
        const d=Math.min(a,h)*.12;
        line([[p[0],p[1],p[2]+d],[p[0]-d/2,p[1]+d*Math.sqrt(3)/2,p[2]+d],
          [p[0]-d/2,p[1]+d*Math.sqrt(3)/2,p[2]]],ice);
      }
      if(turn)f.userData.hinge={origin:vec(p),axis:vec(q).sub(vec(p)).normalize(),turn};
    }
    if(pyramid){
      section=parts[0];
      const d=.09*Math.min(a,h);
      const lengths=[[0,0,h/2],[0,0,-h/2],[0,-a/2,-h/2]];
      const dashed=put(new T.Line(use(new T.BufferGeometry().setFromPoints(lengths.map(vec))),
        use(new T.LineDashedMaterial({color:0xffda83,dashSize:h/19,gapSize:h/38}))),[0,0,0]);
      dashed.computeLineDistances();dashed.userData.envelope=true;
      line([[0,0,-h/2+d],[0,-d,-h/2+d],[0,-d,-h/2]],ice).userData.envelope=true;
      dimension([0,0,0],'h',h,[1,0]).userData.envelope=true;
    }
  }

  function lattice(corners,dims,onCap=false){
    const segments=globalThis.AG_GEOMETRY.unitGrid(corners,dims);
    if(onCap)corners.forEach((p,i)=>segments.push([p,corners[(i+1)%corners.length]]));
    if(!segments.length)return;
    const points=segments.flat().map(p=>new T.Vector3(...p));
    const geometry=new T.BufferGeometry().setFromPoints(points);
    const material=new T.LineBasicMaterial({color:onCap?0x7c390d:0xcff9fc,
      transparent:!onCap,opacity:onCap?1:.53,depthWrite:onCap});
    const lines=new T.LineSegments(geometry,material);
    if(onCap)return lines;
    use(geometry);use(material);
    put(lines,[0,0,0]).renderOrder=1;
  }
  function disposeCap(){
    if(!capMesh)return;
    body.remove(capMesh);
    capMesh.traverse(node=>{node.geometry.dispose();node.material.dispose()});
    capMesh=null;
  }
  // A transparent front shell keeps the construction legible. Increase
  // reflectance at grazing incidence without a second sphere or a texture.
  function studySphere(id,[r,percent],parts){
    section=parts[0];
    const shell=mesh(new T.SphereGeometry(r,coarse?48:80,coarse?32:56),0x188ac1,[0,0,0],.30,.18);
    shell.material.roughness=.21;
    shell.material.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
        float edge = pow(1.0 - clamp(dot(normal,normalize(vViewPosition)),0.0,1.0), 2.6);
        outgoingLight += edge * vec3(0.15,0.53,0.76);
        diffuseColor.a = min(1.0, diffuseColor.a*(1.0+2.2*edge));
        #include <opaque_fragment>`);
    };
    shell.userData.sphereShell=true;
    section=parts[1];
    const sphere=id==='sphere',z=sphere?0:r*percent/100;
    const rho=Math.sqrt(Math.max(0,(r-z)*(r+z)));
    if(rho>0){
      const edge=mesh(new T.TorusGeometry(rho,.009*r,8,96),sphere?0x9cdff9:gold,[0,0,z],.76);
      edge.rotation.x=Math.PI/2;
    }
    const bead=(p,c)=>oval(p,Array(3).fill(.035*r),c);
    bead([0,0,0],gold);
    const end=[rho,0,z];
    line([[0,0,0],end],gold,.017*r);
    bead(end,gold);
    dimension([rho*.65,0,z*.65],'r',r,[0,1]);
    if(sphere){
      dimension([0,0,0],'O',null,[-1,0]);
      section=parts[2];
      line([[0,0,-r],[0,0,r]],ice,.012*r);
      for(const y of [-r,r])bead([0,0,y],ice);
      dimension([0,0,r*.64],'D',2*r,[1,0]);
    }else{
      if(rho>0){
        const disk=mesh(new T.CircleGeometry(rho,96),0x2bcabf,[0,0,z],.34);
        disk.rotation.x=Math.PI/2;disk.material.side=T.DoubleSide;
      }
      if(z>0&&rho>0){
        const d=.21*Math.min(rho,z);
        line([[0,0,0],[0,0,z]],ice,.012*r);
        line([[0,0,z],end],ice,.012*r);
        line([[0,0,z-d],[d,0,z-d],[d,0,z]],ice);
        face([[0,0,0],[0,0,z],end],sky,.25);
        dimension([rho*.5,0,z],'ρ',rho,[0,-1]);
        dimension([0,0,z*.48],'d',z,[-1,0]);
      }else dimension([0,0,z],'ρ',rho,[-1,0]);
    }
  }
  function geometry(id,values,parts,exam){
    if(!exam&&(id==='sphere'||id==='section'))return studySphere(id,values,parts);
    if(!exam&&(id==='prism'||id==='pyramid'))return panelNet(id,values,parts);
    if(!exam && (id==='cylinder'||id==='cone'))return roundNet(id,values,parts);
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
        const dims=id==='cube'?[a,a,a]:[a,h,b];
        const normal=Math.floor(i/2),u=(normal+1)%3,v=(normal+2)%3;
        const corners=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([s,t])=>{
          const p=[0,0,0];
          p[normal]=(i%2?-1:1)*dims[normal]/2;
          p[u]=s*dims[u]/2;p[v]=t*dims[v]/2;
          return p;
        });
        if(i%2)corners.reverse();
        // Each selectable surface owns just its two triangles and its grid.
        const side=face(corners.map(([x,y,z])=>[x,-z,y]),[0x319fba,0x216f97,0x87e3d4,0x295f86,0x37bdb7,0x246897][i],.67);
        side.material.roughness=.32;
        side.material.polygonOffset=true;side.material.polygonOffsetFactor=1;
        side.material.polygonOffsetUnits=1;
        side.renderOrder=-1;
        lattice(corners,dims);
      }
      section=parts[0];
    }else{
    const shell=mesh(geo,mint,[0,0,0],id==='section'?.22:.79,.12);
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
      if(radius>1e-6)mesh(new T.TorusGeometry(radius,a*.014,10,80),gold,[0,0,z]).rotation.x=Math.PI/2;
      else oval([0,0,z],[.026*a,.026*a,.026*a],gold);
      if(id==='section'){
        const disk=mesh(new T.CircleGeometry(radius,80),gold,[0,0,z],.8);
        disk.rotation.x=Math.PI/2;disk.material.side=T.DoubleSide;
      }
    }else if(!exam){
      const height=id==='cube'?a:id==='box'?h:b;
      line([[0,0,-height/2],[0,0,height/2]],gold,.009*span);
      for(const sign of [-1,1])oval([0,0,sign*height/2],Array(3).fill(span*.029),gold);
      section=parts[2];
      if(panels&&canvas.dataset.vertices!==undefined){
        const points=Array.from({length:8},(_,i)=>[(i&1?.5:-.5)*a,(i&2?.5:-.5)*(id==='cube'?a:b),(i&4?.5:-.5)*height]);
        const ids=Array.from(canvas.dataset.vertices,Number);
        points.forEach((p,i)=>{
          oval(p,Array(3).fill(.035*span),ids.includes(i)?gold:ice);
          text(p.map(v=>v*1.18),'ABCDEFGH'[i]);
        });
        ids.slice(1).forEach((k,i)=>line([points[ids[i]],points[k]],gold,.016*span));
      }else if(panels){
        const d=id==='cube'?a:b;
        const start=[-a/2,d/2,-height/2],foot=[a/2,-d/2,-height/2],top=[a/2,-d/2,height/2];
        const edges=[line([start,top],0xff9664,span*.014),line([start,foot],ice,span*.009),line([foot,top],gold,span*.009)];
        for(const e of edges)e.userData.envelope=true;
      }
      if(id==='cube'){
        text([0,-a/2,-a/2-.18*span],'a = '+a);
      }
      if(id==='box'){
        line([[a/2,-b/2,-h/2],[a/2,b/2,-h/2]],gold,span*.011);
        text([0,-b/2,-h/2-.12*span],'a = '+a);
        text([a/2+.13*span,0,-h/2],'b = '+b);
        text([0,0,h/2+.12*span],'h = '+h);
      }
      if(id==='cube'||id==='box')line([[-a/2,-(id==='cube'?a:b)/2,-height/2],[a/2,-(id==='cube'?a:b)/2,-height/2]],sky,.017*span);
      else if(['cone','cylinder'].includes(id))line([[0,0,-b/2],[a,0,-b/2]],sky,.016*span);
    }
    if(exam&&id==='cylinder')face([[-a,0,-b/2],[a,0,-b/2],[a,0,b/2],[-a,0,b/2]],gold,.7);
  }
  // Original educational anatomical meshes. The loft's closed rings represent
  // gross structure, not patient data or a diagnostic-grade scan.
  const tissueMaps=new Map();
  function tissue(kind){
    if(tissueMaps.has(kind))return tissueMaps.get(kind);
    const size=low?512:1024,data=new Uint8Array(size*size*4),bumpData=new Uint8Array(size*size);
    // Tileable multiscale value noise, independent of mesh tessellation.
    const tone=new Float32Array(size*size);
    let seed=416;
    for(let n=8;n<=size;n*=2){
      const field=Float32Array.from({length:n*n},()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/2**32)-.5);
      const weight=.125*(8/n)**.23;
      for(let y=0;y<size;y++){
        const v=y*n/size,j=Math.floor(v),k=(j+1)%n,t=v-j,fy=t*t*(3-2*t);
        for(let x=0;x<size;x++){
          const u=x*n/size,i=Math.floor(u),l=(i+1)%n,f=u-i,fx=f*f*(3-2*f);
          tone[y*size+x]+=weight*((1-fy)*(field[j*n+i]*(1-fx)+field[j*n+l]*fx)+fy*(field[k*n+i]*(1-fx)+field[k*n+l]*fx));
        }
      }
    }
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){
      const i=y*size+x,u=x/size*Math.PI*2,v=y/size*Math.PI*2;
      const fiber=kind==='heart'?Math.sin(57*u+28*v+7*Math.sin(5*v)+tone[i]*17):0;
      const t=Math.min(1,.87+tone[i]*(kind==='skeleton'?.6:1)+.017*fiber);
      data[i*4]=Math.round(255*t);
      data[i*4+1]=Math.round(255*t*(kind==='lung'?.95:.91));
      data[i*4+2]=Math.round(255*t*(kind==='lung'?.94:.88));
      data[i*4+3]=255;
      bumpData[i]=Math.round(128+15*fiber+255*tone[i]);
    }
    const color=new T.DataTexture(data,size,size,T.RGBAFormat);
    color.colorSpace=T.SRGBColorSpace;
    const bump=new T.DataTexture(bumpData,size,size,T.RedFormat);
    for(const map of [color,bump]){
      map.wrapT=map.wrapS=T.RepeatWrapping;map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;
      map.generateMipmaps=true;map.needsUpdate=true;
    }
    const maps={color,bump};tissueMaps.set(kind,maps);return maps;
  }
  function skin(o,kind='heart'){
    const maps=tissue(kind);
    o.material.map=maps.color;
    if(!coarse){o.material.bumpMap=maps.bump;o.material.bumpScale=kind==='lung'?.016:.013;}
    o.material.roughness=kind==='lung'?.70:.49;
    o.material.metalness=0;o.material.needsUpdate=true;
    return o;
  }
  function profile(rows){
    const curves=[0,1,2,3].map(k=>new T.SplineCurve(rows.map((row,i)=>new T.Vector2(i,row[k]))));
    return u=>curves.map((c,i)=>i>1?Math.max(.002,c.getPoint(u).y):c.getPoint(u).y);
  }
  function organ(rows,color,opacity=1,kind='heart',deform=()=>1){
    const pts=[],index=[],uv=[],n=coarse?40:88,m=coarse?36:76,at=profile(rows);
    for(let j=0;j<=m;j++){
      const u=j/m,[x,z,rx,ry]=at(u);
      for(let i=0;i<=n;i++){
        const angle=i*2*Math.PI/n,f=deform(u,angle);
        pts.push(x+Math.cos(angle)*rx*f,z,Math.sin(angle)*ry*f);
        uv.push(i/n,u);
        const v=j*(n+1)+i;
        // Two triangles per quad, including the UV seam.
        if(j&&i)index.push(v-n-2,v-1,v-n-1,v-1,v,v-n-1);
      }
    }
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(index);g.computeVertexNormals();
    return skin(mesh(g,color,[0,0,0],opacity,0),kind);
  }
  // A curved vessel with annular rim and dark lumen at its external end.
  function vesselTube(points,r,color,open=true){
    const tube=line(points,color,r,true);if(!tube)return tube;
    tube.material.metalness=0;tube.material.roughness=.46;
    if(open){
      const end=vec(points.at(-1)),before=vec(points.at(-2)),axis=end.clone().sub(before).normalize();
      const rim=mesh(new T.TorusGeometry(r*.83,r*.18,10,32),color);
      rim.position.copy(end);rim.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),axis);
      const lumen=mesh(new T.CircleGeometry(r*.68,32),0x36191d);
      lumen.position.copy(end).addScaledVector(axis,.001);lumen.quaternion.copy(rim.quaternion);
    }
    return tube;
  }
  // A herbaceous dicot. Geometry in the same model coordinates as the
  // prediction exercise. Translucent cortex exposes the conducting bundles.
  function leafCell([length],parts){
    const w=length/2;
    // Subdivide a box, then round all shared edges onto a continuous surface.
    function shell(index,dims,r,at,color,alpha,order,edge){
      section=parts[index];
      const n=coarse?12:24,g=new T.BoxGeometry(2,2,2,n,n,n),p=g.attributes.position;
      const a=new T.Vector3(),b=new T.Vector3(),hi=new T.Vector3(...dims).addScalar(-r),lo=hi.clone().negate();
      for(let i=0;i<p.count;i++){
        a.fromBufferAttribute(p,i);
        a.set(a.x*dims[0],a.y*dims[1],a.z*dims[2]);
        b.copy(a).clamp(lo,hi);a.sub(b).setLength(r).add(b);
        p.setXYZ(i,a.x,a.y,a.z);
      }
      g.computeVertexNormals();
      const skin=mesh(g,color,at,alpha,0);
      skin.userData.cutLayer={order,color,edge,opacity:index===3?.41:.82};
      skin.material.roughness=.69;
      return skin;
    }
    shell(0,[w,14,12],4,[0,0,0],0x65972c,.16,0,0xd2ed88);
    shell(1,[w-.68,13.32,11.32],3.32,[0,0,0],0xc8d263,.106,1,0x546626);
    shell(2,[w-.91,13.09,11.09],3.09,[0,0,0],0xf0e79d,.07,2,0xf7ed97);
    // Continuous vacuolar boundary with the nucleus beside it, never inside it.
    shell(4,[w-6,9.3,7.2],5,[2,0,0],0x56b7bd,.15,3,0x1b8582);
    shell(3,[w-6.3,9,6.9],4.7,[2,0,0],0x96deeb,.17,4,0xace4f1);
    section=parts[5];
    const nucleus=oval([4.55-w,-1,.8],[3.11,4,3.9],0x9d699b,.82,40);
    nucleus.userData.cutLayer={order:5,color:0xc385bd,edge:0x522549};
    const nucleolus=oval([4.3-w,-2,1.3],[1.25,1.3,1.28],0xeabcb4);
    nucleolus.userData.cutLayer={order:7,color:0xde7b89,edge:0x863d55};
    // Cortical ER and a separate Golgi stack flanking the displaced nucleus.
    const ribosomes=[],buds=[];
    section=parts[2];
    for(let i=0;i<4;i++){
      const x=4.4-w,z=5.5+i*.46;
      const sheet=oval([x,0,z],[2.55,3.45,.16],0x479dbd,.84);
      sheet.userData.cutLayer={order:8,color:0x479dbd,edge:0xc7eafe};
      const sac=oval([x,5.7,-1+i*.46],[2.25,.95,.18],0xdf7f86);
      sac.userData.cutLayer={order:8,color:0xdf7f86,edge:0xffdc9b};
      buds.push([x+(i%2?1:-1)*2.52,5.7,-1+i*.46]);
      for(let j=0;j<14;j++){
        const a=j*2*Math.PI/14;
        ribosomes.push([x+2*Math.cos(a),2.7*Math.sin(a),z+.195]);
      }
    }
    cluster(buds,[.23,.22,.23],0xe79991).userData.cutLayer={order:9,color:0xda7883,edge:0xffdcad};
    cluster(ribosomes,[.104,.104,.104],0xffe7af,8).userData.cutLayer={order:9,color:0xffdf9d,edge:0xbf8440};
    // Lenticular chloroplasts in the peripheral cytoplasm. Link individual
    // grana by stroma lamellae and instance the many thylakoids.
    const stacks=[];
    for(const sign of [-1,1]){
      for(let j=-1;j<=1;j++){
        const x=j*(w-5.75),z=sign*11.12,y=sign*j*3;
        section=parts[6];
        const plastid=oval([x,y,z],[3.48,2.15,1.42],0x58bf41,.52,32);
        plastid.userData.cutLayer={order:6,color:0x9cdd6a,edge:0x316f39,opacity:.48};
        section=parts[7];
        for(const [dx,dy] of [[-1.94,0],[0,-.85],[0,.85],[1.94,0]]){
          for(let i=-2;i<=2;i++)stacks.push([x+dx,y+dy,z+i*.257]);
          line([[x,y,z],[x+dx,y+dy,z]],0x4f901c,.09);
        }
      }
      for(const j of [-1,1]){
        const x=j*w*.47,y=sign*9.11,z=j*2.6;
        section=parts[6];
        const plastid=oval([x,y,z],[3.6,1.46,2.24],0x72ba34,.44,32);
        plastid.userData.cutLayer={order:6,color:0x92d061,edge:0x416c24,opacity:.48};
        section=parts[7];
        for(let i=-2;i<=2;i++){
          for(let k=-1;k<=1;k++)stacks.push([x+1.94*k,y+i*.278,z+.48*(k%2)]);
        }
        line([[x-2,y,z-.48],[x,y,z],[x+2,y,z+.48]],0x478811,.09,true);
      }
    }
    section=parts[7];
    cluster(stacks.slice(0,60),[.68,.62,.114],0x28741e,10).userData.cutLayer={order:10,color:0x28741e,edge:0xd7f3be};
    cluster(stacks.slice(60,90),[.69,.113,.66],0x307610,10).userData.cutLayer={order:10,color:0x307610,edge:0xd7f3be};
    cluster(stacks.slice(90,150),[.68,.62,.114],0x28741e,10).userData.cutLayer={order:10,color:0x28741e,edge:0xd7f3be};
    cluster(stacks.slice(150),[.69,.113,.66],0x307610,10).userData.cutLayer={order:10,color:0x307610,edge:0xd7f3be};
    section=parts[8];
    for(const sign of [-1,1]){
      const x=w-2.44,y=sign*4,z=sign*3;
      const mito=oval([x,y,z],[1.12,1.15,2.82],0xed8949,.69,28);
      mito.userData.cutLayer={order:7,color:0xd78339,edge:0xffc57a};
      // Lamellar cristae are attached on alternating flanks of the inner membrane.
      const inner=oval([x,y,z],[.92,.94,2.51],0xf4af5b,.43);
      inner.userData.cutLayer={order:8,color:0xffd48a,edge:0xa25222};
      for(let i=-3;i<=3;i++){
        const r=Math.sqrt(1-(i*.55/2.51)**2);
        const fold=oval([x+.24*r*(i%2?1:-1),y,z+i*.55],[.67*r,.68*r,.09],0xfde495);
        fold.userData.cutLayer={order:9,color:0xffecb1,edge:0xb76422};
      }
    }
  }
  function waterTransport([height],parts){
    const h=height/10,tau=2*Math.PI;
    const roots={},blades={};
    // Batch the branching roots, veins and blades in one indexed mesh per
    // selectable organ. Colour varies along the midrib and across each blade.
    function patch(list,uSteps,vSteps,sample){
      const start=list.points.length/3;
      for(let i=0;i<=uSteps;i++)for(let j=0;j<=vSteps;j++){
        const [p,c]=sample(i/uSteps,j/vSteps);
        list.points.push(...vec(p).toArray());
        list.colors.push(c.r,c.g,c.b);
        if(i&&j){
          const n=start+i*(vSteps+1)+j;
          list.faces.push(n-vSteps-2,n-1,n,n-vSteps-2,n,n-vSteps-1);
        }
      }
    }
    function tissue(list){
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(list.points,3));
      g.setAttribute('color',new T.Float32BufferAttribute(list.colors,3));
      g.setIndex(list.faces);g.computeVertexNormals();
      const obj=mesh(g,0xffffff,[0,0,0],1,0);
      obj.material.vertexColors=true;obj.material.roughness=.78;
    }
    function branch(list,path,r,colour,steps=9){
      const path3=new T.CatmullRomCurve3(path.map(p=>new T.Vector3(...p)));
      const frame=path3.computeFrenetFrames(steps,false);
      patch(list,steps,coarse?5:8,(u,v)=>{
        const i=Math.round(u*steps),radius=r*(1-.93*u);
        const p=path3.getPointAt(u).addScaledVector(frame.normals[i],radius*Math.cos(tau*v))
          .addScaledVector(frame.binormals[i],radius*Math.sin(tau*v));
        return [p.toArray(),colour];
      });
    }
    for(const batch of [roots,blades])Object.assign(batch,{points:[],colors:[],faces:[]});
    section=parts[0];
    const bark=new T.Color(0xb9874f),tip=new T.Color(0xe5cd95);
    branch(roots,[[0,0,.04],[.02,.02,-.28],[-.04,.01,-.73],[.08,.06,-1.25]],.109,bark,17);
    for(let i=0;i<15;i++){
      const a=i*2.4,depth=.06+i*.048,len=1-i*.039;
      const at=t=>[t*len*Math.cos(a)+.045*Math.sin(8*t),t*len*Math.sin(a),-depth-.54*t*t-.08*Math.sin(t*6)];
      branch(roots,[[0,0,-depth],at(.3),at(.65),at(1)],.033*len,bark);
      for(let k=1;k<6;k++){
        const [x,y,z]=at(k/7),side=k%2?1:-1;
        branch(roots,[[x,y,z],[x+.1*Math.cos(a+side),y+.1*Math.sin(a+side),z-.065],
          [x+.18*Math.cos(a+side),y+.18*Math.sin(a+side),z-.22-.05*Math.cos(k)]],.012*len,tip,5);
      }
    }
    tissue(roots);
    // Primary root, four xylem poles. Conducting tissues follow the
    // curved taproot and taper with the cortex rather than crossing it.
    const rootAxis=new T.CatmullRomCurve3([[0,0,.04],[.02,.02,-.28],[-.04,.01,-.73],[.08,.06,-1.25]].map(p=>new T.Vector3(...p)));
    const rootFrames=rootAxis.computeFrenetFrames(32,false);
    function rootLayer(x,y,r,color,order){
      const layer={points:[],colors:[],faces:[]};
      patch(layer,32,16,(u,v)=>{
        const k=Math.round(u*32),f=1-.93*u,rr=k===0||k===32?0:r;
        const p=rootAxis.getPointAt(u).addScaledVector(rootFrames.normals[k],f*(x+rr*Math.cos(tau*v)))
          .addScaledVector(rootFrames.binormals[k],f*(y+rr*Math.sin(tau*v)));
        return [p.toArray(),new T.Color(color)];
      });
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(layer.points,3));geo.setIndex(layer.faces);geo.computeVertexNormals();
      const core=mesh(geo,color,[0,0,0],.16,0);
      core.userData.cutLayer={order,color,edge:0x593f26};
    }
    rootLayer(0,0,.108,0xd79b58,0);
    rootLayer(0,0,.061,0xf2cd78,1);
    rootLayer(0,0,.019,0x72bfea,2);
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4;
      rootLayer(.036*Math.cos(a),.036*Math.sin(a),i%2?.009:.017,i%2?0xda7741:0x72bfea,3);
    }
    section=parts[1];
    const stem=mesh(new T.CylinderGeometry(.06,.115,h,32),0x83ab43,[0,0,h/2],.22,0);
    stem.material.side=T.DoubleSide;
    stem.userData.cutLayer={order:0,color:0x8ab951,edge:0x39572c};
    const pith=mesh(new T.CylinderGeometry(.022,.042,h,24),0xded697,[0,0,h/2],.13,0);
    pith.userData.cutLayer={order:1,color:0xe2dfae,edge:0xb09850};
    const traces=[];
    for(let i=0;i<7;i++){
      const x=Math.cos(tau*i/7),y=Math.sin(tau*i/7);
      const track=(bottom,top,r,color,order)=>{
        const tube=line([[bottom*x,bottom*y,0],[top*x,top*y,h]],color,r);
        tube.userData.cutLayer={order,color,edge:0x46572b};
        return tube;
      };
      // Simplified dicot bundle: phloem outside, xylem facing the pith.
      track(.09,.048,.007,0xc98845,2);
      const xylem=track(.067,.032,.010,0x86ae54,3);
      xylem.material.transparent=true;xylem.material.opacity=.32;xylem.userData.opacity=.32;
      track(.067,.032,.005,0x72bfea,4).userData.cutLayer.edge=0x187fb1;
      const marker=oval([0,0,0],[.012,.012,.04],0x159dff,1,12);
      marker.material.emissive.setHex(0x0054ac);
      traces.push(t=>{
        const u=(t+i/7)%1,r=.067-.035*u;
        marker.position.set(r*x,h*u,-r*y);
      });
    }
    animators.push(t=>{for(const fn of traces)fn(t)});
    section=parts[2];
    for(let i=0;i<7;i++){
      const a=.27+2.39996*i,base=h*(1-i*.115),len=[.78,1.07,1.32,1.5,1.46,1.27,1.1][i];
      const radial=(x,y,z)=>[x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a),base+z];
      const point=(u,v)=>{
        const shape=Math.sin(Math.PI*u),w=.31*shape**.8*(1.13-.32*u);
        return radial(.25+len*u,len*w*v,.12+.31*len*shape+.32*u-i*.082*u+
          .09*w*Math.abs(v)+.045*Math.sin(7*u+i)*v*shape+.009*Math.sin(17*u+5*v)*shape);
      };
      const green=new T.Color(i<2?0x8dc344:0x459544),dark=new T.Color(0x1d6633),vein=new T.Color(0xabcc65);
      branch(blades,[[0,0,base],radial(.12,0,.075),point(0,0),point(.2,0)],.039,green);
      patch(blades,coarse?22:44,coarse?10:18,(u,v)=>{
        const k=2*v-1,shadow=.26+.36*Math.abs(k)+.09*Math.sin(39*u-7*Math.abs(k));
        return [point(u,k),green.clone().lerp(dark,shadow)];
      });
      // Closed mesophyll inside each blade. Join upper and lower epidermis
      // along the margins. Smooth thickness falls to zero at tip and base.
      for(const [layer,dz,depth,col] of [[0,0,.021,0x9aca52],[1,.009,.009,0x4c922e],[2,-.009,.009,0xd1df87]]){
        const band={points:[],colors:[],faces:[]};
        patch(band,coarse?20:32,16,(u,q)=>{
          const at=point(u,Math.cos(tau*q));
          at[2]+=(dz+depth*Math.sin(tau*q))*Math.sin(Math.PI*u);
          return [at,green];
        });
        const geo=new T.BufferGeometry();
        geo.setAttribute('position',new T.Float32BufferAttribute(band.points,3));geo.setIndex(band.faces);geo.computeVertexNormals();
        const tissue=mesh(geo,col,[0,0,0],layer?.08:.35,0);
        tissue.userData.cutLayer={order:layer,color:col,edge:0x34462a};
      }
      branch(blades,Array.from({length:13},(_,j)=>point(j/12,0)),.016,vein,20);
      for(let m=1;m<=7;m++)for(const side of [-1,1]){
        const u=m/9;
        branch(blades,[point(u,0),point(u+.038,.36*side),point(u+.12,.9*side)],.006,vein,6);
      }
    }
    tissue(blades);
    canvas.dataset.botany='dicot';
  }
  function anatomy(id,[rate,volume],parts){
    if(id==='heart'){
      const red=0xa8433f,blue=0x79566d;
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
      const sculpt=(u,a)=>1-.065*Math.exp(-Math.pow((a-Math.PI*.55)/.17,2))*Math.sin(Math.PI*u)+.026*Math.cos(a*3+u*2)*Math.sin(Math.PI*u);
      const outer=organ(contour,0xb15e51,1,'heart',sculpt);
      outer.userData.envelope=true;
      const curves=[0,1,2,3].map(k=>new T.SplineCurve(contour.map((row,i)=>new T.Vector2(i,row[k]))));
      const surface=(u,a)=>{
        const [x,z,rx,ry]=curves.map(c=>c.getPoint(u).y);
        const f=sculpt(u,Math.PI/2-a);
        return [x+rx*f*Math.sin(a),-(ry*f+.018)*Math.cos(a),z];
      };
      const vessel=(fn,r,c)=>line(Array.from({length:17},(_,i)=>fn(i/16)),c,r,true);
      const redBranch=0xb82e2e,blueBranch=0x66516f;
      const start=meshes.length;
      for(const [offset,color] of [[0,redBranch],[.068,blueBranch]]){
        vessel(t=>surface(.8-.68*t,.25-.44*t+offset),.032,color);
        vessel(t=>surface(.73+.026*Math.sin(8*t),-1.9+3.8*t+offset),.025,color);
        for(let i=0;i<6;i++){
          const u=.14+i*.112;
          const sign=i%2===0?1:-1;
          vessel(t=>surface(.8-.68*u-.12*t,.25-.44*u+offset+sign*t*1.39),.012,color);
        }
      }
      const vessels=meshes.slice(start);
      for(const v of vessels)v.userData.envelope=true;
      animators.push(time=>{
        const contraction=1-.038*Math.max(0,Math.sin(time*Math.PI*2))*volume/100;
        for(const item of [outer,...vessels])item.scale.set(contraction,1,contraction);
      });
      vesselTube([[.44,.15,-.13],[.13,.15,.71],[.08,.2,1.52],[.47,.22,1.93],[.98,.32,1.67],[1.02,.58,.28]],.23,0xb9584d,false);
      for(let i=0;i<3;i++)vesselTube([[.22+i*.22,.2,1.76],[.14+i*.3,.2,2.28]],.085,0xbf6b58);
      section=parts[1];
      vesselTube([[-.52,-.3,-.21],[-.17,-.47,.32],[-.23,-.4,1.22],[-1.45,.16,1.4]],.17,blue);
      vesselTube([[-.23,-.4,1.2],[.45,-.25,1.34],[1.44,.05,1.41]],.15,blue);
    }else if(id==='lungs'){
      section=parts[0];
      vesselTube([[0,0,.44],[0,0,1.36],[0,0,2.18]],.155,0xf0c5ab);
      for(let i=0;i<12;i++)mesh(new T.TorusGeometry(.151,.022,9,40),0xf0d6c3,[0,0,.55+.132*i]).rotation.x=Math.PI/2;
      for(const side of [-1,1]){
        // In anterior view the subject's right lung is on the viewer's left.
        const right=side<0;
        const rows=right?
          [[side*.96,-1.54,.025,.025],[side*1.02,-1.42,.84,.53],[side*1.04,-.88,.89,.69],
           [side*.99,-.12,.86,.72],[side*.91,.52,.67,.62],[side*.83,1.14,.35,.39],[side*.78,1.48,0,0]]:
          [[side*1.08,-1.67,.025,.025],[side*1.1,-1.50,.78,.53],[side*1.11,-.92,.76,.65],
           [side*1.19,-.26,.59,.66],[side*.96,.45,.65,.62],[side*.83,1.1,.36,.39],[side*.78,1.48,0,0]];
        const at=profile(rows);
        const fissures=right?[u=>.45+.12*Math.cos(u),u=>.66+.042*Math.sin(u)]:[u=>.42+.14*Math.cos(u)];
        const groove=(u,angle)=>1-.033*fissures.reduce((n,f)=>n+Math.exp(-Math.pow((u-f(angle))/.012,2)),0)+.013*Math.sin(5*angle+u*5)*Math.sin(Math.PI*u);
        section=parts[right?3:4]||parts[2];
        const shell=organ(rows,right?0xb56e6e:0xc0807b,.94,'lung',groove);
        const skinPieces=[shell];
        // Fissures lie on the pleural surface, following the oblique lobar boundary.
        for(const f of fissures){
          const points=Array.from({length:73},(_,i)=>{
            const angle=i*Math.PI*2/72,u=f(angle),[x,z,rx,ry]=at(u),d=groove(u,angle);
            return [x+(rx*d+.008)*Math.cos(angle),-(ry*d+.008)*Math.sin(angle),z];
          });
          skinPieces.push(line(points,0x81494c,.013,true));
        }
        for(const piece of skinPieces)piece.userData.lungShell=true;
        // Branching conducting airway, separate from terminal air sacs.
        section=parts[1];
        vesselTube([[0,0,.49],[side*.49,-.03,.18],[side*.83,-.03,-.32]],.10,0xf2d0ac,false);
        const terminals=[];
        const branch=(a,b,r,level,seed)=>{
          line([a,a.map((v,i)=>v+(b[i]-v)*.48+[0,.025*Math.sin(seed),.03][i]),b],0xf0cea8,r,true);
          if(level===0){terminals.push(b);return;}
          for(const d of [-1,1]){
            const target=[b[0]+side*(.13+.075*level),b[1]+d*.17/(4-level),b[2]+d*.18*(level+.4)];
            branch(b,target,r*.65,level-1,seed+7+d);
          }
        };
        for(let i=0;i<5;i++){
          branch([side*.73,-.03,-.21],[side*(.83+.025*i),.045*Math.sin(i*1.6),.62-i*.35],.055,2,i+2);
        }
        section=parts[2];
        const sacs=[];
        for(const [i,tip] of terminals.entries()){
          for(let j=0;j<5;j++){
            const a=j*Math.PI*2/5+i*.38;
            const p=[tip[0]+Math.cos(a)*.047,tip[1]+Math.sin(a)*.047,tip[2]+.025*Math.sin(a*2)];
            sacs.push(p);
          }
        }
        cluster(sacs,[.043,.047,.046],0xeab4a3);
        animators.push(time=>{
          const scale=1+.055*volume/500*Math.sin(time*2*Math.PI);
          for(const piece of skinPieces)piece.scale.set(1+(scale-1)*.28,scale,1+(scale-1)*.45);
        });
      }
    }else{
      section=parts[0];
      const g=new T.SphereGeometry(rate,coarse?48:88,coarse?32:56);
      const pos=g.attributes.position;
      for(let i=0;i<pos.count;i++){
        const v=new T.Vector3().fromBufferAttribute(pos,i),u=v.clone().normalize();
        const f=1+.028*Math.sin(u.x*7+u.z*4)*Math.cos(u.y*8)+.014*Math.sin(u.z*12);
        v.multiplyScalar(f);pos.setXYZ(i,v.x,v.y,v.z);
      }
      g.computeVertexNormals();
      const membrane=mesh(g,0x75bfb3,[0,0,0],.23,0);
      membrane.material.roughness=.28;membrane.material.side=T.DoubleSide;
      membrane.userData.cellShell=true;
      membrane.userData.cutLayer={order:0,color:0x227b77,edge:0xb4f4cb};
      // Membrane thickness is exaggerated so both interfaces stay distinct on a phone.
      section=parts[7]||parts[0];
      const cytosol=mesh(g.clone(),0x73cbbe,[0,0,0],.075,0);
      cytosol.scale.setScalar(.977);
      cytosol.userData.cutLayer={order:1,color:0x75c2ba,edge:0x51bbad,opacity:.60};
      section=parts[10];
      const nucleus=oval([0,0,.08*rate],[.40*rate,.36*rate,.40*rate],0x8265b8,.66,60);
      nucleus.material.roughness=.55;nucleus.material.metalness=0;
      nucleus.userData.cutLayer={order:2,color:0x663a95,edge:0xe6b3ff};
      section=parts[1];
      const inner=oval([0,0,.08*rate],[.381*rate,.341*rate,.381*rate],0xd99bc9,.085,48);
      inner.userData.cutLayer={order:3,color:0xb89bce,edge:0xfbd6eb,opacity:.64};
      // Short chromatin domains, shown at an enlarged scale around the nucleolus.
      for(let i=0;i<7;i++){
        const path=Array.from({length:22},(_,k)=>{
          const a=i*.8976+k*.026,b=k*.77+i,r=.235+.048*Math.cos(b);
          return [rate*r*Math.cos(a),rate*(.043+r*Math.sin(a)*.81),rate*(.08+.132*Math.sin(b*.64))];
        });
        line(path,0x824c9b,rate*.007,true);
      }
      section=parts[6]||parts[1];
      const nucleolus=oval([0,-.102*rate,.105*rate],[.137*rate,.124*rate,.129*rate],0xe19daa,1,32);
      nucleolus.userData.cutLayer={order:4,color:0xd86577,edge:0xffc8ae};
      section=parts[10];
      const pores=coarse?24:54, porePoints=[];
      for(let i=0;i<pores;i++){
        const q=2*(i+.5)/pores-1,theta=i*2.39996,r=Math.sqrt(1-q*q);
        const point=[.4*rate*r*Math.cos(theta),.36*rate*r*Math.sin(theta),.08*rate+.4*rate*q];
        porePoints.push(point);
      }
      cluster(porePoints,Array(3).fill(rate*.018),0xcea5d7).userData.cutLayer={order:10,color:0xcea5d7,edge:0xd7f3be};
      // Parametric membranes share the unit cell scale. Separate by section,
      // not by triangle. Flattened closed tubes represent individual cisternae.
      function surface(rows,cols,at,color,opacity=1){
        const positions=[],triangles=[];
        for(let i=0;i<=rows;i++)for(let j=0;j<cols;j++){
          const [x,y,z]=at(i/rows,2*Math.PI*j/cols);
          positions.push(rate*x,rate*z,-rate*y);
          if(i===rows)continue;
          const k=i*cols+j,l=i*cols+(j+1)%cols;
          triangles.push(k,k+cols,l,l,k+cols,l+cols);
        }
        const geo=new T.BufferGeometry();
        geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
        geo.setIndex(triangles);geo.computeVertexNormals();
        const sheet=mesh(geo,color,[0,0,0],opacity,0);
        sheet.material.roughness=.49;sheet.material.side=T.DoubleSide;
        sheet.userData.cutLayer={order:color===0xf7b55f?6:5,color,edge:0xffdeb1};
      }
      section=parts[2];
      // Curve the long axes along the cortex. The inner membrane folds
      // inward on the two lateral sides, leaving a continuous central matrix.
      for(const [i,a] of [.02,1.02,1.97,2.83,4.56,5.38].entries()){
        const altitude=[.11,.29,.32,.27,-.17,.24][i];
        for(const inner of [false,true]){
          surface(inner?(coarse?40:84):24,coarse?12:24,(u,v)=>{
            const phase=a+.34*Math.cos(Math.PI*u);
            const profile=Math.sin(Math.PI*u);
            const fold=inner?1-.78*Math.pow(Math.sin(6*Math.PI*u),8)*Math.cos(v)**4:1;
            const r=.714+(inner?.072:.091)*profile*fold*Math.cos(v);
            return [r*Math.cos(phase),r*Math.sin(phase),altitude+.026*Math.sin(2*Math.PI*u)+(inner?.074:.094)*profile*Math.sin(v)];
          },inner?0xf7b55f:0xb96034,inner?1:.28);
        }
      }
      section=parts[3];
      const attached=[];
      for(let i=0;i<4;i++){
        const r=.45+.067*i;
        const er=(u,v)=>{
          const a=.23+u*(2.39-i*.049);
          const amp=Math.sqrt(Math.max(0,Math.sin(Math.PI*u)));
          const radius=r+.019*Math.cos(v)*amp+.011*Math.sin(7*a+i);
          return [radius*Math.cos(a),radius*Math.sin(a),-.17+.026*Math.cos(5*a)+.133*Math.sin(v)*amp];
        };
        surface(coarse?24:52,12,er,0x5898be);
        for(let k=1;k<13;k++)for(const v of [0,1.33,4.95]){
          const point=er(k/13,v);
          attached.push(point.map(x=>x*rate));
        }
      }
      section=parts[4];
      const vesicles=[];
      for(let i=0;i<5;i++){
        const cisterna=(u,v)=>{
          const a=(u-.5)*2.58;
          const amp=Math.sin(Math.PI*u)**.35;
          const x=-.49-.265*Math.sin(a),w=.069*amp*Math.cos(v);
          return [x,-.473+.235*(1-Math.cos(a))+w,.04+i*.061+.046*Math.cos(2*a)+.019*amp*Math.sin(v)+.18*w];
        };
        surface(coarse?20:42,14,cisterna,0xcc6685);
        const end=cisterna(i%2,0);end[1]+=.055;vesicles.push(end.map(x=>x*rate));
      }
      cluster(vesicles,Array(3).fill(.031*rate),0xea96aa).userData.cutLayer={order:10,color:0xea96aa,edge:0xd7f3be};
      section=parts[5];
      cluster(attached,Array(3).fill(.012*rate),0xffebbc,8).userData.cutLayer={order:10,color:0xffebbc,edge:0xd7f3be};
      const free=Array.from({length:32},(_,i)=>{
        const a=i*2.39996;
        return [rate*.8*Math.cos(a),rate*.8*Math.sin(a),rate*.32*Math.sin(i*1.8)];
      });
      cluster(free,Array(3).fill(.013*rate),0xece0cc,8).userData.cutLayer={order:10,color:0xece0cc,edge:0xd7f3be};
      // Schematic lysosomes at different depths. Each has a limiting
      // membrane, acidic lumen and contents at an enlarged teaching scale.
      section=parts[8];
      for(const [x,y,z,r] of [[0,-.41,.53,.102],[-.39,.04,-.54,.092],[.35,.23,.55,.083],[.38,-.56,0,.093]]){
        const p=[x,y,z].map(v=>v*rate);
        const shell=oval(p,Array(3).fill(r*rate),0xce4770,.48,32);
        shell.userData.cutLayer={order:5,color:0xb62354,edge:0xffc9cb};
        const lumen=oval(p,Array(3).fill(r*.84*rate),0xf77d86,.26,28);
        lumen.userData.cutLayer={order:6,color:0xfa8292,edge:0xffb7a0};
        const contents=Array.from({length:14},(_,i)=>{
          const t=i*2.4,w=(i-6.5)/13;
          return [x+r*.42*Math.cos(t),y+r*.42*Math.sin(t),z+r*w].map(v=>rate*v);
        });
        cluster(contents,Array(3).fill(.012*rate),0xffd182,8);
      }
      section=parts[9];
      // Two perpendicular barrels. Each blade has three linked tubules.
      // Sew the two surfaces at both ends so a cut keeps every lumen open.
      for(const [axis,c] of [[2,[.22,-.51,-.225]],[0,[.414,-.51,-.35]]]){
        const xyz=[],indices=[],segments=coarse?8:12;
        for(let j=0;j<9;j++)for(let k=0;k<3;k++){
          const t=2*Math.PI*j/9,dx=.054+.010*k,dy=.014*k;
          const x=dx*Math.cos(t)-dy*Math.sin(t),y=dx*Math.sin(t)+dy*Math.cos(t);
          const start=xyz.length/3;
          for(const [rr,l] of [[.0084,-.122],[.0084,.122],[.005,.122],[.005,-.122]]){
            for(let p=0;p<segments;p++){
              const angle=2*Math.PI*p/segments;
              const u=x+rr*Math.cos(angle),v=y+rr*Math.sin(angle);
              const pt=axis===2?[u,v,l]:[l,u,v];
              xyz.push(rate*(c[0]+pt[0]),rate*(c[2]+pt[2]),-rate*(c[1]+pt[1]));
            }
          }
          for(let i=0;i<4;i++)for(let j=0;j<segments;j++){
            const at=(a,b)=>start+(a%4)*segments+(b%segments);
            const a=at(i,j),b=at(i,j+1),d=at(i+1,j),e=at(i+1,j+1);
            indices.push(a,b,d,b,e,d);
          }
        }
        const tube=new T.BufferGeometry();
        tube.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
        tube.setIndex(indices);tube.computeVertexNormals();
        const barrel=mesh(tube,0x27c4cf,[0,0,0],1,0);
        barrel.userData.cutLayer={order:7,color:0x17a8bd,edge:0x8aeaf8,hollow:true};
      }
    }
  }
  // Indexed, untransformed, single-buffer lessons produced by tools/atlas26.py.
  let atlasId,asset,request;
  // Replay the same animated graph on opposite sides of a local clipping
  // plane. No second copy of the anatomical buffers or skeleton is needed.
  let sectionKey='',sectionResult,capMesh;
  let views=[];
  let cutGroup,cutSignature='';
  function releaseCut(){
    if(cutGroup){
      cutGroup.removeFromParent();
      cutGroup.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});
    }
    cutGroup=null;cutSignature='';delete canvas.dataset.cutFaces;
  }
  function materialSection(id,normal,point,key,phi){
    const signature=key+'|'+lastFocus;
    if(cutSignature===signature)return;
    releaseCut();
    cutSignature=signature;
    cutGroup=new T.Group();body.add(cutGroup);
    const offset=point.dot(normal),v=new T.Vector3(-Math.sin(phi),0,Math.cos(phi));
    const u=v.clone().cross(normal);
    const worldPoint=({x,y})=>normal.clone().multiplyScalar(offset).addScaledVector(u,x).addScaledVector(v,y);
    const relative=new T.Matrix4();
    body.updateWorldMatrix(true,true);
    const inverse=body.matrixWorld.clone().invert();
    let faces=0;
    for(const object of meshes){
      const layer=object.userData.cutLayer;
      if(!layer||!object.visible||object.material.opacity<=.055)continue;
      const {color,edge,order}=layer;
      relative.multiplyMatrices(inverse,object.matrixWorld);
      const geo=object.geometry;
      const regions=[];
      const world=new T.Matrix4(),sphere=new T.Sphere();
      if(!geo.boundingSphere)geo.computeBoundingSphere();
      // Grana, ribosomes and pores share geometry, but each has its own transform.
      for(let j=0;j<(object.isInstancedMesh?object.count:1);j++){
        if(object.isInstancedMesh){object.getMatrixAt(j,world);world.premultiply(relative)}
        else world.copy(relative);
        sphere.copy(geo.boundingSphere).applyMatrix4(world);
        if(Math.abs(sphere.center.dot(normal)-offset)>sphere.radius)continue;
        const contours=tracePlane(geo.attributes.position,geo.index,world,normal,offset,span*1e-6,layer.indexed===true||id==='heart',phi);
        regions.push(...tissueRegions(contours));
      }
      // One pair of buffers per material/structure, even for many disjoint
      // islands. Triangulate each island with its own holes before batching.
      const vertices=[],indices=[],segments=[];
      for(const {ring,holes} of regions){
        const cells=T.ShapeUtils.triangulateShape(ring,holes);
        if(!cells.length)continue;
        const offset=vertices.length;
        for(const tri of cells)for(const i of tri)indices.push(offset+i);
        for(const loop of [ring,...holes]){
          const points=loop.map(worldPoint);
          for(const [i,v] of points.entries()){
            vertices.push(v);segments.push(v,points[(i+1)%points.length]);
          }
        }
        faces++;
      }
      if(!indices.length)continue;
      const cap=new T.BufferGeometry().setFromPoints(vertices);
      cap.setIndex(indices);cap.computeVertexNormals();
      // Coplanar nested sections are composited in tissue order. Preserve
      // depth testing against the retained side without z fighting.
      const surface=new T.Mesh(cap,new T.MeshStandardMaterial({color,roughness:.81,
        side:T.DoubleSide,transparent:true,opacity:layer.opacity??(id==='heart'?1:.97),depthWrite:false}));
      surface.renderOrder=10+order*2;
      surface.userData.section=object.userData.section;
      cutGroup.add(surface);
      const rim=new T.LineSegments(new T.BufferGeometry().setFromPoints(segments),
        new T.LineBasicMaterial({color:edge,transparent:true,opacity:id==='heart'?.72:.98,depthWrite:false}));
      rim.renderOrder=surface.renderOrder+1;
      cutGroup.add(rim);
    }
    cutGroup.userData.regions=faces;
  }
  function drawSection(id,values,cut,{angle,azimuth=0,gap,side,bisect,turns=[0,0]},exploded,time){
    const localAngle=angle*Math.PI/180,phi=azimuth*Math.PI/180;
    const normal=new T.Vector3(Math.cos(localAngle)*Math.cos(phi),Math.sin(localAngle),Math.cos(localAngle)*Math.sin(phi));
    const key=[id,...values,cut,angle,azimuth,bisect,Boolean(exploded)].join();
    if(sectionKey!==key){
      sectionKey=key;
      sectionResult=exploded?null:globalThis.AG_GEOMETRY.sectionData(id,values,angle,cut,bisect,azimuth);
      disposeCap();
      if(sectionResult?.cap.length>=3){
        const points=sectionResult.cap.map(p=>new T.Vector3(...p));
        const vertices=[];
        for(let i=2;i<points.length;i++)vertices.push(points[0],points[i-1],points[i]);
        const g=new T.BufferGeometry().setFromPoints(vertices);g.computeVertexNormals();
        capMesh=new T.Mesh(g,new T.MeshStandardMaterial({color:0xffb74a,emissive:0x542600,roughness:.6,side:T.DoubleSide}));
        if(id==='cubeSum'){
          // Retain the a³, a²b, ab², b³ partition across slanted cuts.
          capMesh.material.colorWrite=false;capMesh.material.depthWrite=false;
          for(const {degree,polygon} of globalThis.AG_GEOMETRY.sumRegions(sectionResult.cap,...values)){
            const outline=polygon.map(p=>new T.Vector3(...p));
            const tile=new T.BufferGeometry().setFromPoints(outline);
            const indices=[];
            for(let i=2;i<outline.length;i++)indices.push(0,i-1,i);
            tile.setIndex(indices);tile.computeVertexNormals();
            const fill=new T.MeshStandardMaterial({color:[0x30d4bf,0x499df8,0xffb450,0xfa7777][degree],
              side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1});
            capMesh.add(new T.Mesh(tile,fill),new T.LineLoop(new T.BufferGeometry().setFromPoints(outline),
              new T.LineBasicMaterial({color:0x16314d})));
          }
        }
        if(['box','cube','prism','pyramid'].includes(id)){
          const [a,b,h]=values;
          capMesh.material.polygonOffset=true;capMesh.material.polygonOffsetFactor=1;
          capMesh.material.polygonOffsetUnits=2;
          capMesh.add(lattice(sectionResult.cap,id==='box'?[a,h,b]:id==='cube'?[a,a,a]:[a,b,0],true));
        }
        if(sectionResult.radius>0){
          // In-plane construction. The same clipped cap serves both halves.
          const center=normal.clone().multiplyScalar(sectionResult.d);
          const end=center.clone().addScaledVector(new T.Vector3(-Math.sin(phi),0,Math.cos(phi)).cross(normal),sectionResult.radius);
          capMesh.material.polygonOffset=true;capMesh.material.polygonOffsetFactor=1;
          capMesh.material.polygonOffsetUnits=2;
          const ink=()=>new T.LineBasicMaterial({color:0x552700});
          capMesh.add(new T.LineLoop(new T.BufferGeometry().setFromPoints(points),ink()));
          capMesh.add(new T.Line(new T.BufferGeometry().setFromPoints([center,end]),ink()));
          const dot=new T.Mesh(new T.SphereGeometry(.022*sectionResult.radius,12,8),new T.MeshBasicMaterial({color:0x552700}));
          dot.position.copy(center);capMesh.add(dot);
        }
        body.add(capMesh);
      }
    }
    const modelCenter=body.position.clone().multiplyScalar(-1/body.scale.x);
    const origin=sectionResult?new T.Vector3():modelCenter;
    if(id==='cubeSum'||id==='frustum')origin.copy(modelCenter);
    const constant=sectionResult?.d??cut*span;
    const point=origin.clone().addScaledVector(normal,constant);
    if(!exploded&&meshes.some(o=>o.userData.cutLayer)){
      const moving=id.startsWith('micro')||id==='heart'||id==='lungs'||id==='circulation';
      materialSection(id,normal,point,moving?key+'|'+time:key,phi);
      cutGroup.visible=true;canvas.dataset.cutFaces=String(cutGroup.userData.regions);
    }else{
      if(cutGroup)cutGroup.visible=false;
      // Solid geometry has a triangulated cap, not a tissue group. Count
      // only actual filled regions, including the separate (a+b)³ tiles.
      const regions=capMesh?.geometry.attributes.position.count>=3
        ? (id==='cubeSum'?capMesh.children.filter(child=>child.isMesh).length:1)
        : 0;
      canvas.dataset.cutFaces=String(regions);
    }
    const baseRotation=pivot.quaternion.clone();
    const saved=pivot.position.clone(),direction=normal.clone().applyQuaternion(pivot.quaternion);
    const factor=pivot.scale.x;
    pivot.scale.multiplyScalar(.84/(1+(side==='both'?.45*gap:0)));
    renderer.autoClear=false;
    renderer.clear();
    for(const sign of side==='both'?[-1,1]:[side==='high'?1:-1]){
      const independent=side==='both'&&turns.some(Boolean);
      pivot.quaternion.copy(baseRotation);
      if(independent)pivot.rotateY(turns[sign<0?0:1]*Math.PI/180);
      const axis=independent?new T.Vector3(1,0,0):direction;
      pivot.position.copy(saved).addScaledVector(axis,side==='both'?sign*(independent?.78:.43)*gap*pivot.scale.x:0);
      pivot.updateMatrixWorld(true);
      const plane=new T.Plane().setFromNormalAndCoplanarPoint(normal.clone().applyQuaternion(pivot.quaternion).multiplyScalar(sign),point.clone().applyMatrix4(body.matrixWorld));
      if(capMesh)capMesh.position.copy(origin).addScaledVector(normal,sign*span*.00012);
      if(cutGroup)cutGroup.position.copy(normal).multiplyScalar(sign*span*.00012);
      renderer.clippingPlanes=[plane];
      // The skeleton contains many independent GLB chunks. Reject only a
      // whole bounding box strictly behind this half's clipping plane.
      // Test in mesh space so zoom, rotation and separation cannot crop a bone.
      const skipped=[];
      if(id==='skeleton'){
        const local=new T.Plane(),inverse=new T.Matrix4(),corner=new T.Vector3();
        for(const node of meshes){
          if(!node.visible||!node.userData.cutLayer||node.isInstancedMesh)continue;
          if(!node.geometry.boundingBox)node.geometry.computeBoundingBox();
          const {min,max}=node.geometry.boundingBox;
          local.copy(plane).applyMatrix4(inverse.copy(node.matrixWorld).invert());
          const {x,y,z}=local.normal;
          corner.set(x<0?min.x:max.x,y<0?min.y:max.y,z<0?min.z:max.z);
          if(local.distanceToPoint(corner)<-1e-5){
            node.visible=false;skipped.push(node);
          }
        }
      }
      try{renderer.render(world,camera)}
      finally{for(const node of skipped)node.visible=true}
      views.push({plane,rotation:pivot.quaternion.clone(),surfaceOffset:cutGroup?.position.clone(),position:pivot.position.clone(),scale:pivot.scale.clone()});
    }
    renderer.autoClear=true;
    pivot.quaternion.copy(baseRotation);pivot.position.copy(saved);pivot.scale.setScalar(factor);
    pivot.updateMatrixWorld(true);
    return sectionResult;
  }

  // Direction markers, not a haemodynamic solver. Landmarks in atlas mm.
  function circulation(parts,frame,routes){
    const point=p=>new T.Vector3(...p.map((x,i)=>(x/1000-frame.center[i])*frame.scale));
    const red=0xf33847,blue=0x2876f3;
    function flow(k,points,oxygenated,count,exchange=false){
      const color=oxygenated?red:blue;
      section=parts[k];
      const route=new T.CatmullRomCurve3(points.map(point));
      if(exchange){
        const tube=mesh(new T.TubeGeometry(route,32,.005,6,false),0xffffff);
        const colors=[];
        for(let j=0;j<=32;j++){
          const tint=new T.Color(color).lerp(new T.Color(color===red?blue:red),j/32);
          for(let i=0;i<7;i++)colors.push(tint.r,tint.g,tint.b);
        }
        tube.geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
        tube.material.vertexColors=true;
      }
      if(!count)return;
      const marker=put(new T.InstancedMesh(use(new T.SphereGeometry(exchange?.009:.017,10,7)),
        use(new T.MeshBasicMaterial({color:exchange?0xffffff:color===red?0xff9582:0x81ecff,depthTest:false,depthWrite:false,transparent:true})),count),[0,0,0]);
      use(marker);marker.frustumCulled=false;marker.renderOrder=12;marker.userData.flow=true;
      // Each route consists of eight schematic stages. Tracers change
      // section together at a junction. The two branches share each chamber.
      const matrix=new T.Matrix4(),position=new T.Vector3();
      const from=new T.Color(color),to=new T.Color(oxygenated?blue:red),tint=new T.Color();
      animators.push((time,_,spread)=>{
        if(spread.get(parts[k])){marker.count=0;return}
        marker.count=count;
        for(let j=0;j<count;j++){
          const t=(time*8+j/count)%1;
          marker.setMatrixAt(j,matrix.makeTranslation(route.getPointAt(t,position)));
          if(exchange)marker.setColorAt(j,tint.copy(from).lerp(to,t));
        }
        if(exchange)marker.instanceColor.needsUpdate=true;
        marker.instanceMatrix.needsUpdate=true;
      });
    }
    routes(flow);
  }
  function atlas(id,parts,values,routes,cycle){
    if(atlasId!==id){
      request?.abort();
      atlasId=id;asset=null;
      const controller=request=new AbortController();
      canvas.dataset.anatomy='loading';
      fetch('/artwork/'+id+'26.glb',{signal:controller.signal})
        .then(r=>{if(!r.ok)throw Error('atlas');return r.arrayBuffer()})
        .then(bytes=>{
          if(disposed||controller.signal.aborted)return;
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
          asset.frame=json.extras;
          previous='';redraw();
        }).catch(()=>{if(!controller.signal.aborted&&!disposed){atlasId=null;canvas.dataset.anatomy='error'}});
    }
    if(!asset){canvas.dataset.anatomy='loading';return}
    for(const p of asset){
      section=parts[p.part];
      const g=new T.BufferGeometry();
      for(const name of ['position','normal'])g.setAttribute(name,new T.BufferAttribute(p[name],3));
      const uv=new Float32Array(p.position.length/3*2);
      for(let j=0,k=0;j<p.position.length;j+=3){
        const [x,y,z]=[p.position[j],p.position[j+1],p.position[j+2]];
        uv[k++]=.68*x+.32*z;uv[k++]=.61*y-.24*z;
      }
      g.setAttribute('uv',new T.BufferAttribute(uv,2));
      g.setIndex(new T.BufferAttribute(p.index,1));
      const blood=id==='circulation',lobe=blood&&(p.part===18||p.part===19);
      const opacity=lobe?.27:id==='visualPath'&&p.part===6?.18:1;
      const obj=skin(mesh(g,0xffffff,[0,0,0],opacity),id==='lungs'||lobe?'lung':blood?'heart':id);
      obj.material.color.fromArray(p.color);
      const tissue=atlasLayer(id,p.part,p.color)??(blood&&p.part<14?heartSection(p.part,p.color):null);
      obj.userData.cutLayer=tissue?{...tissue,indexed:true}:
        {order:p.part,color:obj.material.color.clone().lerp(new T.Color(0xffddbb),.18),
        edge:0x723a34,indexed:true,opacity:1};
      obj.material.roughness={brain:.54,heart:.42,lungs:.61,skeleton:.78}[id]??(lobe?.64:.46);
      if(id==='heart'||blood&&p.part<14){

        const region=p.part;
        g.computeBoundingBox();
        const origin=g.boundingBox.getCenter(new T.Vector3());
        animators.push(t=>{
          if(blood)t=(t*Math.round(72*values[0]/values[1]))%1;
          const beat=cycle(t),atrium=region===0||region===2;
          const valve=region>=5&&region<=8;
          // Annulus motion is schematic. The source meshes do not provide
          // individual mobile cusps or a pressure field.
          const open=region<7?beat.inlet:beat.outlet;
          const contraction=atrium?beat.atrium:beat.empty*(blood?1:values[1]/70);
          const r=valve?.86+.14*open:1-contraction*(region>=9&&region<13?.014:.067);
          obj.scale.set(r,1-.041*contraction,r);
          const anchor=valve?origin:blood?new T.Vector3(.055,.26,.12):new T.Vector3();
          obj.position.set(anchor.x*(1-r),anchor.y*(1-obj.scale.y)+(blood?.007:.03)*contraction,anchor.z*(1-r));
        });
      }else if(id==='lungs'&&p.part!==0){
        animators.push(t=>{
          const amount=(1-Math.cos(2*Math.PI*t))*values[1]/1000;
          const d=amount*(p.part===1?.024:.047);
          obj.scale.set(1+d,1+d,1+d);obj.position.y=-d*.55;
        });
      }
    }
    if(id==='circulation')circulation(parts,asset.frame,routes);
    canvas.dataset.anatomy='glb';
  }
  // Separate around local centroids. Keep the narrow valves individually
  // accessible and the bones at their relative anatomical scale.
  const layouts={
    circulation:Array.from({length:21},(_,i)=>[(i%5-2)*.97,1.72-.86*Math.floor(i/5)]),
    digestion:Array.from({length:11},(_,i)=>[(i%4-1.5)*1.23,1.2-1.2*Math.floor(i/4)]),
    visualPath:Array.from({length:7},(_,i)=>[(i%3-1)*1.5,1.35-1.35*Math.floor(i/3)]),
    heart:[[-1.25,.2],[ -1.3,-.67],[1.23,.2],[1.3,-.67],[0,.23],[-.94,-1.45],[-.32,-1.45],[.32,-1.45],[.94,-1.45],[-.52,1.2],[.48,1.2],[1.44,1.18],[-1.43,1.18],[0,-.76]],
    brain:[[-1.17,.94],[-1.17,-1.03],[0,-1.1],[0,1.12],[1.17,.91],[1.17,-.98],[0,0],[1.34,0]],
    lungs:[[0,1.07],[0,.07],[-1.18,1.0],[-1.18,.02],[-1.15,-1.05],[1.18,.86],[1.18,-.8]],
    skeleton:[[0,1.45],[0,.44],[-.88,.83],[0,-.31],[.92,1.12],[.9,.27],[.9,-.31],[0,-1.13],[.83,-1.42]]
  };
  function layers(shapes,whole){
    // Longitudes 60° to 180° are removed only in the initial study view.
    // Each boundary is concentric. One unit represents a thousand kilometres.
    let inner=0;
    const start=Math.PI,extent=4*Math.PI/3;
    for(const [i,o] of shapes.slice(0,4).entries()){
      section=o.section;
      const segments=coarse?64:112;
      const outside=mesh(new T.SphereGeometry(o.size,segments,segments/2,start,whole?2*Math.PI:extent),o.color);
      outside.material.roughness=.84;
      outside.userData.cutLayer={color:o.color,edge:0xffdfb1,order:4-i};
      if(!whole){
        // Two annular half-planes, radial axis rotated into each meridian.
        for(const phi of [start,start+extent]){
          const wall=mesh(new T.RingGeometry(inner,o.size,72,1,-Math.PI/2,Math.PI),o.color);
          wall.rotation.y=phi-Math.PI;
          const curve=Array.from({length:65},(_,j)=>{
            const a=Math.PI*(j/64-.5),r=o.size*Math.cos(a);
            return [-r*Math.cos(phi),-r*Math.sin(phi),o.size*Math.sin(a)];
          });
          line(curve,i===3?mint:0xffdda3);
        }
      }
      if(i===3){
        const colorMap=earth||new T.TextureLoader().load('/artwork/earth24.webp',img=>{
          if(disposed)return img.dispose();
          img.colorSpace=T.SRGBColorSpace;previous='';redraw();
        });
        earth=colorMap;
        if(colorMap.image){
          // Align UVs with the full globe even when a sector is absent.
          const uv=outside.geometry.attributes.uv;
          for(let k=0;k<uv.count;k++)uv.setX(k,.5+uv.getX(k)*(whole?1:extent/(2*Math.PI)));
          const tex=use(colorMap.clone());tex.wrapS=T.RepeatWrapping;tex.needsUpdate=true;
          outside.material.map=tex;outside.material.color.setHex(0xffffff);
        }
      }
      inner=o.size;
    }
    section='';
    const depth=shapes.at(-1).points[0][2];
    // Same radial distance as the formula. Put the marker inside the open wedge.
    const phi=2*Math.PI/3;
    const q=r=>[-r*Math.cos(phi),-r*Math.sin(phi),0];
    if(!whole){
      line([q(0),q(6.371)],ice,.024);
      oval(q(depth),[.145,.145,.145],ice);
    }
  }
  function frustum([R,r,h],parts,exam){
    section=parts[0];
    const n=coarse?48:96;
    const lateral=mesh(new T.CylinderGeometry(r,R,h,n,1,true),0x34c0aa,[0,0,h/2],.44);
    lateral.material.side=T.DoubleSide;
    for(const [radius,z] of [[R,0],[r,h]]){
      const cap=mesh(new T.CircleGeometry(radius,n),z?gold:sky,[0,0,z],.44);
      cap.rotation.x=z?-Math.PI/2:Math.PI/2;
      cap.material.side=T.DoubleSide;
      mesh(new T.TorusGeometry(radius,.018*R/4,6,n),ice,[0,0,z]).rotation.x=Math.PI/2;
    }
    if(exam)return;
    section=parts[1]||parts[0];
    const a=.53;
    const point=(x,z)=>[x*Math.cos(a),x*Math.sin(a),z];
    const side=(a,b,c)=>line([a,b],c,.009*R);
    side(point(0,0),point(R,0),ice);
    side(point(0,h),point(r,h),ice);
    side(point(r,h),point(R,0),gold);
    side(point(0,0),point(0,h),gold);
    for(let j=0;j<9;j++)side(point(r,j*h/9),point(r,(j+.55)*h/9),sky);
    const d=.2*Math.min(R-r,h);
    line([point(r,d),point(r+d,d),point(r+d,0)],ice,.006*R);
    text(point(-.14*R,h/2),'h');
    text(point(.5*R,-.11*R),'R');
    text(point(.5*r,h+.11*R),'r');
    text(point((R+r)/2+.13*R,h/2),'ℓ');
  }
  function reservoir([litres,q1,q2],parts,exam){
    section=parts[0];
    const h=litres/50;
    // Fixed footprint. Each unit of height holds 50 L.
    mesh(new T.BoxGeometry(3.15,.09,2.15),0x36516d,[1.5,1,-.045],1,.55);
    for(const y of [-.028,2.028])mesh(new T.BoxGeometry(3,h,.05),0x8fdafa,[1.5,y,h/2],.11,0);
    for(const x of [-.028,3.028])mesh(new T.BoxGeometry(.05,h,2.11),0x8fdafa,[x,1,h/2],.15,0);
    for(const z of [0,h])for(const y of [0,2])line([[0,y,z],[3,y,z]],ice,.021);
    for(const x of [0,3]){
      for(const y of [0,2])line([[x,y,0],[x,y,h]],ice,.022);
      line([[x,0,h],[x,2,h]],ice,.022);
    }
    for(let j=1;j<10;j++)line([[.04,-.057,h*j/10],[j===5?.36:.19,-.057,h*j/10]],ice,.012);
    section=parts.at(-1);
    const water=mesh(new T.BoxGeometry(2.99,1,1.99),0x0b92e7,[1.5,1,0],.66,0);
    const streams=[];
    for(const [k,q] of [q1,q2].entries()){
      const x=.6+k*1.8;
      line([[x,2.38,h+.91],[x,1.21,h+.91]],0x91a7bb,.139);
      line([[x,1.21,h+.91],[x,1.075,h+.874],[x,1.02,h+.82],[x,1,h+.7]],0x91a7bb,.139,true);
      line([[x,1,h+.7],[x,1,h+.49]],0x91a7bb,.14);
      mesh(new T.CylinderGeometry(.164,.164,.066,24),0xca9758,[x,1,h+.5],1,.6);
      mesh(new T.CylinderGeometry(.126,.126,.017,24),0x19354a,[x,1,h+.46]);
      if(!exam)text([x,1,h+1.17],q+' L/min');
      if(q){
        const r=.042*Math.sqrt(q);
        streams.push(mesh(new T.CylinderGeometry(r,r*.81,1,12),0x36decf,[x,1,0],.84,0));
      }
    }
    animators.push(t=>{
      const level=h*t;
      water.visible=level>0;water.scale.y=Math.max(.0001,level);water.position.y=level/2;
      for(const jet of streams){
        jet.scale.y=h+.46-level;jet.position.y=level+jet.scale.y/2;
      }
    });
  }
  function road(id,[,x,y],parts){
    section=parts.at(-1);
    const end=id==='meeting'?-4.55+9.1*x/(x+y):4.55;
    for(const side of [-1,1]){
      const p=side*1.01;
      line([[-5,p,.115],[5,p,.115]],0xb3c5d7,.026);
      for(let i=-5;i<=5;i+=2)line([[i,p,-.1],[i,p,.16]],0x819bb3,.034);
      line([[end,p,0],[end,p,1.02]],0xe0b05b,.05);
    }
    line([[end,-1.01,1.02],[end,1.01,1.02]],ice,.047);
    for(let i=0;i<10;i++)mesh(new T.BoxGeometry(.105,.14,.19),i%2?0x12263d:ice,[end,.19*i-.855,.943]);
    line([[end,-.94,.014],[end,.94,.014]],gold,.023);
  }
  function vehicle(o,i,reverse,exam){
    const pieces=[];
    const add=(geo,c,p)=>pieces.push([mesh(geo,c),vec(p)]);
    add(new T.BoxGeometry(.83,.23,.44),o.color,[0,0,0]);
    add(new T.BoxGeometry(.44,.18,.39),0x224565,[reverse?.05:-.05,0,.18]);
    for(const x of [-.26,.26])for(const y of [-.22,.22]){
      add(new T.CylinderGeometry(.104,.104,.075,18).rotateX(Math.PI/2),0x0a1722,[x,y,-.11]);
    }
    const sign=reverse?-1:1;
    for(const y of [-.145,.145]){
      add(new T.BoxGeometry(.025,.06,.098),0xffefb1,[.415*sign,y,.015]);
      add(new T.BoxGeometry(.024,.054,.085),0xb5232a,[-.415*sign,y,.015]);
    }
    const tyres=pieces.slice(2,6);
    for(const [,pt] of tyres){
      const hub=mesh(new T.CylinderGeometry(.063,.063,.081,12).rotateX(Math.PI/2),0xbac8cd);
      pieces.push([hub,pt]);
      const spoke=mesh(new T.BoxGeometry(.097,.015,.084),0x203244);
      pieces.push([spoke,pt]);
      animators.push((_,next)=>{spoke.rotation.z=-next[i].points[0][0]/.104});
    }
    if(!exam){
      const marker=mesh(new T.ConeGeometry(.107,.29,12),o.color);
      marker.rotation.z=-sign*Math.PI/2;
      pieces.push([marker,vec([sign*.32,0,.52])]);
      pieces.push([mesh(new T.CylinderGeometry(.024,.024,.55,10).rotateZ(Math.PI/2),o.color),vec([-.08*sign,0,.52])]);
    }
    animators.push((_,next)=>{
      const origin=vec(next[i].points[0]);
      for(const [piece,p] of pieces)piece.position.copy(origin).add(p);
    });
  }
  const groups=new Map();
  function partition(parts,id,values){
    for(const [i,name] of parts.entries()){
      const group=new T.Group(),angle=2*Math.PI*i/parts.length+.5;
      // Measure in model coordinates before parenting. After a change
      // of detail or specimen the pivot still holds the previous view.
      for(const o of meshes)if(o.userData.section===name)group.add(o);
      const dir=new T.Vector3(Math.cos(angle),Math.sin(angle),0);
      if(id==='atom'||id==='isotope')dir.set(0,0,0);
      if(id==='cylinder'||id==='cone'){
        const [r,h]=values;
        const extent=id==='cone'?Math.hypot(r,h)*Math.sin(Math.min(Math.PI/2,Math.PI*r/Math.hypot(r,h))):Math.PI*r;
        dir.set(0,0,0);
        if(i===1)dir.set(-(extent+r*1.52)/span,0,0);
        if(i===2)dir.set((extent+.16*r)/span,(h/2-(id==='cone'?0:r*1.12))/span,.025);
      }
      if(parts.length===9&&id!=='plantCell'){
        dir.set(0,0,0);
        if(i>=3)dir.setComponent(Math.floor((i-3)/2),i%2?1:-1);
      }
      let ratio=1;
      if(id==='plantCell'||id==='cell'){
        const extent=new T.Box3().setFromObject(group);
        const center=extent.getCenter(new T.Vector3());
        const animal=id==='cell';
        const cols=animal?4:3;
        ratio=Math.min(i===9?4:2.5,span*(animal?.76:.89)/Math.max(.01,...extent.getSize(new T.Vector3()).toArray()));
        const slot=new T.Vector3((i%cols-(cols-1)/2+(animal&&i>=8?.5:0))*(animal?.91:1.17),(1-Math.floor(i/cols))*1.15,0);
        dir.copy(slot.applyQuaternion(new T.Quaternion().setFromEuler(new T.Euler(.12,-.19,0)).invert())).addScaledVector(center,-ratio/span);
      }
      if(layouts[id]){
        const box=new T.Box3().setFromObject(group),center=box.getCenter(new T.Vector3());
        const width=Math.max(.01,...box.getSize(new T.Vector3()).toArray());
        const [x,y]=layouts[id][i];
        ratio=['circulation','digestion','visualPath'].includes(id)?Math.min(5,(id==='circulation'?.71:.98)/width):id==='skeleton'?1.12:Math.min(2.4,(id==='heart'?(i>=5&&i<=8?.48:.83):id==='lungs'&&i>4?1.31:1.01)/width);
        dir.set(x,y,0).addScaledVector(center,-ratio);
      }
      if(id==='cubeSum'){
        // Two corner cubes, three slabs, three rods. Align the tray to
        // the initial camera so all eight volumes are individually visible.
        const [x,y]=[[-.99,1.85],[-1.93,0],[0,0],[-1.93,-1.92],[1.93,0],[0,-1.92],[1.93,-1.92],[.99,1.85]][i];
        const target=new T.Vector3(x,y,0).applyQuaternion(new T.Quaternion().setFromEuler(new T.Euler(.36,-.57,0)).invert());
        const center=new T.Box3().setFromObject(group).getCenter(new T.Vector3());
        ratio=Math.min(1,1.12*span/Math.max(...values));
        dir.copy(target).add(new T.Vector3(1,1,-1)).addScaledVector(center,-ratio/span);
      }
      const hinge=group.children.find(o=>o.userData.hinge)?.userData.hinge;
      if(id==='pyramid'||id==='prism')dir.set(0,0,0);
      body.add(group);
      groups.set(name,{group,dir,ratio,hinge});
    }
  }
  function sumBlocks(shapes){
    for(let i=0;i<shapes.length;i+=6){
      const box=new T.Box3().setFromPoints(shapes.slice(i,i+6).flatMap(s=>s.points.map(vec)));
      section=shapes[i].section;
      const half=box.getSize(new T.Vector3()).multiplyScalar(.5);
      const geo=new T.BoxGeometry(...half.clone().multiplyScalar(2).toArray(),5,5,5);
      const radius=.024*Math.min(...half.toArray()),inner=half.clone().subScalar(radius);
      const {position,normal}=geo.attributes;
      for(let j=0;j<position.count;j++){
        const p=new T.Vector3().fromBufferAttribute(position,j);
        for(const key of ['x','y','z']){
          const edge=half[key],r=Math.round(2.5*(1+p[key]/edge));
          p[key]=[-edge,-edge+.5*radius,-edge+radius,edge-radius,edge-.5*radius,edge][r];
        }
        const core=p.clone().clamp(inner.clone().negate(),inner);
        const n=p.sub(core).normalize();
        normal.setXYZ(j,...n.toArray());
        position.setXYZ(j,...core.addScaledVector(n,radius).toArray());
      }
      const part=mesh(geo,shapes[i].color);
      box.getCenter(part.position);
      part.material.roughness=.66;
    }
  }
  function coordinates(id,p,parts){
    const [x,y,z]=p,O=[0,0,0],u=[1,2,0],sum=[x+1,y+2,z];
    const dot=(point,col,size=.027)=>oval(point,Array(3).fill(span*size),col,1,16);
    function dash(a,b,col){
      if(vec(a).distanceToSquared(vec(b))<1e-9)return;
      const geo=use(new T.BufferGeometry().setFromPoints([vec(a),vec(b)]));
      const mat=use(new T.LineDashedMaterial({color:col,dashSize:.054*span,gapSize:.034*span}));
      put(new T.Line(geo,mat),O).computeLineDistances();
    }
    function arrow(a,b,col,size){
      const d=vec(b).sub(vec(a)),length=d.length();
      if(length<1e-6)return;
      d.normalize();
      const head=Math.min(.24*length,span*size);
      const back=b.map((v,i)=>v-(v-a[i])*head/length);
      line([a,back],col,head*.09);
      const tip=mesh(new T.ConeGeometry(head*.23,head,14),col);
      tip.position.copy(vec(b)).addScaledVector(d,-head/2);
      tip.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d);
    }
    section=parts[0];
    if(id==='point'){
      for(let i=0;i<3;i++){
        const end=O.map((_,k)=>i===k?4.4:0),color=[0xff7979,0x48e3c3,0x72baff][i];
        arrow(end.map(n=>-n),end,color,.084);
        dimension(end,'xyz'[i],null,[[0,1],[1,0],[1,0]][i]);
      }
      const xy=[x,y,0],xz=[x,0,z];
      for(const [a,b] of [[p,xy],[p,xz],[xy,[0,y,0]],[xy,[x,0,0]],[xz,[x,0,0]],[xz,[0,0,z]]])
        dash(a,b,0x93c9ea);
      section=parts[1];
      for(const point of [xy,xz])dot(point,sky,.022);
      line([O,p],gold,span*.012);
      dot(O,ice);dot(p,gold,.04);
      dimension(p,'P',null,[1,0]);
    }else{
      // The translated addend closes the parallelogram at v + u.
      dash(O,u,0x7eb7ff);dash(u,sum,mint);
      arrow(O,p,mint,.146);arrow(p,sum,0x6bb5ff,.146);arrow(O,sum,gold,.146);
      section=parts[1];dot(O,ice,.018);
      dimension(p,'v',null,[-1,0]);
      dimension(sum,'v + u',null,[1,0]);
      dimension(p.map((v,i)=>v+u[i]/2),'u',null,[0,-1]);
    }
  }
  function foldingCube(shapes,parts,a){
    // Opposite panels share enamel. Five fixed hinges, including the
    // second joint of the lid, follow the exact vertices of model.build.
    const panels=shapes.filter(o=>o.kind==='face').map(o=>o.points);
    section=parts[0];
    const colors=[0xe9a645,0x128e93,0xe9a645,0x376fc0,0x128e93,0x376fc0];
    panels.forEach((p,i)=>{
      const tile=face(p,colors[i],1);
      tile.material.roughness=.48;
      tile.material.polygonOffset=true;
      tile.material.polygonOffsetFactor=1;
      tile.material.polygonOffsetUnits=1;
      line([...p,p[0]],ice,a*.008);
    });
    section=parts[1]||parts[0];
    for(const [x,y] of panels.slice(1)){
      const at=t=>x.map((v,i)=>v+t*(y[i]-v));
      line([at(.035),at(.965)],0x153354,a*.017);
      for(const t of [.12,.68])line([at(t),at(t+.2)],0xffda83,a*.025);
    }
  }
  // Counting models only. Nucleon packing, shell radii and electron
  // directions are schematic, not positions or trajectories to scale.
  function particles(model,v,shapes,parts,exam){
    const carbon=model.id==='isotope';
    const move=(o,target,scale=1)=>{
      if(exam)return;
      const initial=o.position.clone(),size=o.scale.clone(),end=vec(target),part=section;
      animators.push((_,__,spread)=>{
        const k=spread.get(part)||0;
        o.position.copy(initial).lerp(end,k);
        o.scale.copy(size).multiplyScalar(1+k*(scale-1));
      });
    };
    const legend=(p,s,w)=>{
      const tag=text(p,s);tag.scale.set(w,w/4,1);return tag;
    };
    function badge(p,s,w){
      const o=legend(p,s,w),part=section;
      animators.push((_,__,spread)=>{o.visible=!o.userData.studyHidden&&spread.get(part)>.86});
    }
    if(carbon){
      const balls=shapes.filter(s=>s.kind==='ball');
      for(const [i,o] of balls.entries()){
        const proton=i<6,j=proton?i:i-6;
        section=parts[proton?0:1];
        const particle=oval(o.points[0],[.42,.42,.42],o.color,1,36);
        particle.material.roughness=.42;
        const dest=[(j%4-1.5)*.88,0,(proton?1:-1)*(.48+.87*Math.floor(j/4))];
        move(particle,dest,.93);
        if(!exam)badge([dest[0],-.45,dest[2]],proton?'p⁺':'n⁰',1.76);
      }
      if(!exam){
        section=parts[0];
        const tag=legend([0,0,1.55],shapes.find(o=>o.kind==='label').text,1.76);
        animators.push((_,__,spread)=>{tag.visible=!tag.userData.studyHidden&&!(spread.get(parts[0])>.06)});
        for(let i=0;i<2;i++){
          section=parts[i];
          badge([0,0,i?-2.06:2.06],i?'N = '+(v-6):'Z = 6',2.7);
        }
      }
      return;
    }
    const {mass,symbol,orbitals}=model.config(v);
    // Compact, non-overlapping face-centred lattice, one representative
    // isotope per element. No fixed isotope is implied by the value of Z.
    const sites=[];
    for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++)for(let k=-3;k<=3;k++)
      if(!((i+j+k)%2))sites.push([i,j,k]);
    sites.sort((p,q)=>Math.hypot(...p)-Math.hypot(...q));
    const points=sites.slice(0,mass);
    const centroid=[0,1,2].map(axis=>points.reduce((sum,p)=>sum+p[axis],0)/mass);
    const r=.34/Math.cbrt(mass);
    section=parts[0];
    for(const [i,p] of points.entries()){
      const proton=Math.floor((i+1)*v/mass)>Math.floor(i*v/mass);
      const xyz=p.map((x,j)=>(x-centroid[j])*1.42*r);
      const particle=oval(xyz,[r,r,r],proton?0xf85f59:0x5889cf,1,24);
      move(particle,xyz.map((x,j)=>x*2.65+(j===0?-2.7:0)),2.65);
    }
    if(!exam){
      const tag=legend([0,0,3.27],symbol+'-'+mass,2.86);
      move(tag,[-2.7,0,2.46],1.36);
      badge([-2.7,0,-2.42],v+' p⁺  '+(mass-v)+' n⁰',4.55);
    }
    const count=[0,0,0];
    for(const {level} of orbitals)count[level-1]++;
    const row=n=>(n-(orbitals.at(-1).row/2))*1.45;
    section=parts[1];
    const radii=[1.17,2.04,2.88];
    for(const [i,n] of count.entries()){
      if(!n)continue;
      const rim=mesh(new T.TorusGeometry(radii[i],.014,8,96),0x77c9e5,[0,0,0],.66);
      const tint=oval([0,0,0],Array(3).fill(radii[i]),0x529fc4,.045);
      if(!exam){
        const part=section;
        animators.push((_,__,spread)=>{
          for(const o of [rim,tint])o.visible=!o.userData.studyHidden&&!(spread.get(part)>.08);
        });
      }
    }
    const ord=[0,0,0];
    for(const [i,e] of orbitals.entries()){
      const shell=e.level-1,a=2*Math.PI*ord[shell]++/count[shell]+.27*shell;
      const position=[radii[shell]*Math.cos(a),0,radii[shell]*Math.sin(a)];
      const target=[1.22+e.box*1.55+(e.up?-.31:.31),0,row(e.row)];
      const bead=oval(position,[.158,.158,.158],mint,1,24);
      bead.userData.light=0x065b50;
      move(bead,target,1.46);
      if(!exam){
        badge([target[0],-.42,target[2]],e.up?'↑':'↓',3.55);
        if(!i||orbitals[i-1].row!==e.row){
          badge([-.03,0,target[2]],e.level+e.sub,3.44);
          for(let k=0;k<(e.sub==='s'?1:3);k++){
            const x=1.22+1.55*k,z=target[2],w=.71,h=.56;
            const frame=line([[x-w,0,z-h],[x+w,0,z-h],[x+w,0,z+h],[x-w,0,z+h],[x-w,0,z-h]],ice);
            const part=section;
            animators.push((_,__,spread)=>{frame.visible=!frame.userData.studyHidden&&spread.get(part)>.86});
          }
        }
      }
    }
  }
  // Local axes and distances are in the classroom model's units.
  function construction(id,[a,b,c,dial],parts){
    section=parts[1]||parts[0];
    // Move the pencil marks slightly toward the viewer to avoid coincident
    // faces on the coordinate plane. World axes for these plots are X and Z.
    const p=(x,z)=>[x,-.035*span,z];
    const pen=(a,b,color=gold)=>line([a,b],color,.006*span);
    const guide=(x,y)=>{
      pen(p(x,0),p(x,y),sky);pen(p(x,y),p(0,y),sky);
    };
    const dot=(x,z)=>oval(p(x,z),Array(3).fill(.021*span),ice,1,12);
    switch(id){
      case 'system25':guide((b-a)/2,(a+b)/2);break;
      case 'parabola':{
        const x=(a+b)/2,y=-((a-b)**2)/4;
        pen(p(x,y),p(x,4));pen(p(0,y),p(x,y),sky);
        break;
      }
      case 'unitCircle':{
        const x=Math.cos(a*Math.PI/180),y=Math.sin(a*Math.PI/180);
        pen(p(0,y),p(x,y),sky);dot(x,0);dot(0,y);break;
      }
      case 'tangent':
        pen(p(a,a*a),p(a+1,a*a),mint);
        pen(p(a+1,a*a),p(a+1,a*a+2*a),mint);
        dot(a+1,a*a+2*a);break;
      case 'integral':
        for(let i=0;i<a;i++){
          const x=i/a,y=x*x;
          pen(p(x,y),p(x+1/a,y),ice);
          if(i)dot(x,y);
        }
        break;
      case 'triangle25':
        pen(p(a/2,0),p(b,c),mint);dot(a/2,0);break;
      case 'polygon':{
        const r=b/(2*Math.sin(Math.PI/a));
        pen(p(0,0),p(r,0));pen(p(0,0),p(r*Math.cos(2*Math.PI/a),r*Math.sin(2*Math.PI/a)));dot(0,0);break;
      }
      case 'pythagoras':{
        const d=a*a+b*b,x=a*b*b/d,y=b*a*a/d;
        pen(p(0,0),p(x,y));dot(x,y);break;
      }
      case 'squareSum':
        pen(p(a,0),p(a,a+b),ice);pen(p(0,a),p(a+b,a),ice);break;
      case 'arithSeq':case 'geomSeq':{
        const last=id==='arithSeq'?a+(c-1)*b:a*b**(c-1);
        for(let i=0;i<c;i++){
          const y=c*(id==='arithSeq'?a+i*b:a*b**i)/last;
          dot(i+.4,y);
        }
        break;
      }
      case 'mean25':{
        const mean=(a+b+c)/3;
        [a,b,c].forEach((v,i)=>{
          pen(p(i*2+.8,v),p(i*2+.8,mean),v<mean?mint:gold);
          dot(i*2+.8,v);
        });
        break;
      }
      case 'fraction':case 'sale':case 'ratio25':case 'array25':case 'log25':{
        const [n,dx]=id==='sale'?[10,.5]:id==='fraction'?[b,6/b]:id==='ratio25'?[c,a]:id==='array25'?[a,1]:[b+1,1.2];
        for(let i=0;i<=n;i++)pen(p(i*dx,-.08*span),p(i*dx,-.035*span),ice);
        pen(p(0,-.08*span),p(n*dx,-.08*span));break;
      }
      case 'balance':{
        // Plumb reference under the fulcrum, compared with the beam normal.
        const theta=Math.atan((a*dial+b-c)/8)*.26;
        pen(p(0,3),p(0,1.1),ice);
        pen(p(0,3),p(1.9*Math.sin(theta),3-1.9*Math.cos(theta)));
        break;
      }
    }
  }
  function electronPairs(id,shapes,parts){
    section=parts.at(-1);
    for(const o of shapes){
      if(o.kind!=='ball'||o.size!==.43)continue;
      const x=o.points[0][0];
      // VSEPR schematic, one pair opposite the base of NH3, two across
      // the plane of the O-H bonds in water. These dots are not orbitals.
      for(const sign of id==='water'?[-1,1]:[0]){
        const p=[x,.58*sign,sign?-.455:.69];
        const cloud=oval(p,[.24,.185,.29],mint,.14);
        cloud.rotation.x=sign*.885;
        for(const dx of [-.088,.088])oval([x+dx,p[1],p[2]],[.057,.057,.057],mint,1,12);
      }
    }
  }
  function chemicalBond(points,atoms){
    const half=points[0].map((x,i)=>(x+points[1][i])/2);
    for(const end of points){
      const distance=a=>a.points[0].reduce((sum,x,i)=>sum+(x-end[i])**2,0);
      const nearest=atoms.reduce((a,b)=>distance(a)<distance(b)?a:b);
      const stick=line([end,half],nearest.color,.059);
      stick.material.roughness=.31;
    }
  }
  function geographicGuide(id,[latitude,lon],parts){
    const deg=Math.PI/180;
    const site=(f,l,r=2.022)=>[r*Math.cos(f*deg)*Math.cos(l*deg),r*Math.cos(f*deg)*Math.sin(l*deg),r*Math.sin(f*deg)];
    section=parts[1];
    if(id==='globe'){
      // The marker itself was previously inside the textured globe for
      // many views. Carry both coordinates on the outside of the sphere.
      const arc=(fn,c)=>line(Array.from({length:73},(_,i)=>fn(i/72)),c,.018,true);
      if(Math.abs(latitude)<90)arc(t=>site(latitude,t*360),gold);
      arc(t=>site(-90+180*t,lon),mint);
      oval(site(latitude,lon,2.046),[.062,.062,.062],gold);
    }else{
      const end=Math.abs(latitude)===90?0:lon;
      for(const l of new Set([0,end])){
        oval(site(latitude,l),[.064,.064,.064],ice);
        if(Math.abs(latitude)>1)line(Array.from({length:25},(_,i)=>site(i*latitude/24,l)),mint,.013,true);
      }
      for(let l=15;l<end;l+=15)line([site(latitude,l),site(latitude,l,2.10)],gold,.018);
    }
  }
  // A stoichiometry demonstration, not an elementary reaction mechanism.
  // Keep each atom and both sets of bonds allocated through the whole run.
  function regroup([initial,final],parts){
    const atoms=s=>s.filter(o=>o.kind==='ball');
    const destinations=atoms(final),starts=atoms(initial);
    section=parts[0];
    for(const o of starts){
      const i=destinations.findIndex(p=>p.color===o.color);
      const target=destinations.splice(i,1)[0];
      const a=vec(o.points[0]),b=vec(target.points[0]);
      const sphere=oval(o.points[0],Array(3).fill(o.size),o.color,1,20);
      sphere.material.roughness=.25;
      animators.push(u=>{
        const t=T.MathUtils.smoothstep(u,.25,.75);
        sphere.position.copy(a).lerp(b,t);
        sphere.scale.setScalar(o.size+(target.size-o.size)*t);
      });
    }
    section=parts[1];
    for(const [i,list] of [initial,final].entries()){
      const first=meshes.length;
      for(const o of list)if(o.kind==='line')chemicalBond(o.points,atoms(list));
      const bonds=meshes.slice(first);
      animators.push(u=>{
        for(const bond of bonds)bond.scale.setScalar((i?u>=.75:u<=.25)?1:0);
      });
    }
  }
  // Keep both smooth backbones. Batch repeated beads and straight bonds by
  // selectable component so a ray hit or an exploded group still has one name.
  function doubleHelix(shapes){
    const groups=new Map();
    for(const o of shapes){
      section=o.section;
      if(o.points.length>2){
        line(o.points,o.color,.056,true);
        continue;
      }
      if(!groups.has(section))groups.set(section,{ball:[],line:[]});
      groups.get(section)[o.kind].push(o);
    }
    const up=new T.Vector3(0,1,0);
    const detail=16; // Small beads, including the initial frame before adaptive quality.
    for(const [name,group] of groups){
      section=name;
      for(const [kind,items] of Object.entries(group)){
        if(!items.length)continue;
        const bead=kind==='ball';
        const geometry=bead?new T.SphereGeometry(1,detail,Math.floor(detail*.75)):new T.CylinderGeometry(1,1,1,10);
        const material=use(new T.MeshStandardMaterial({metalness:.07,roughness:.42,side:T.DoubleSide}));
        const batch=use(new T.InstancedMesh(use(geometry),material,items.length));
        items.forEach(({points,size,color},i)=>{
          const p=vec(points[0]),scale=new T.Vector3().setScalar(size),q=new T.Quaternion();
          if(!bead){
            const delta=vec(points[1]).sub(p),r=size===1?.014:.079;
            scale.set(r,delta.length(),r);
            p.addScaledVector(delta,.5);
            q.setFromUnitVectors(up,delta.normalize());
          }
          batch.setMatrixAt(i,new T.Matrix4().compose(p,q,scale));
          batch.setColorAt(i,new T.Color(color));
        });
        batch.computeBoundingSphere();
        batch.castShadow=batch.receiveShadow=true;
        put(batch,[0,0,0]);
      }
    }
  }
  function convert(shapes,model,parts,exam,values){
    if(['mirror','refraction','pressure','buoyancy'].includes(model.id))return;
    if(!exam&&['water','methane','ammonia','co2'].includes(model.id))bondAngles(model.id,shapes,parts);
    const id=model.id;
    if(id==='atom'||id==='isotope')return particles(model,values[0],shapes,parts,exam);
    if(model.id==='dna')return doubleHelix(shapes);
    const bonded=!exam&&['co2','methane','ammonia','water','reaction'].includes(id);
    const atoms=bonded?shapes.filter(o=>o.kind==='ball'):[];
    if(!exam&&['globe','parallelLength'].includes(id))geographicGuide(id,values,parts);
    if(!exam&&['water','ammonia'].includes(id))electronPairs(id,shapes,parts);
    if(id==='salt'){
      // The two ionic species share geometry within their own sublattice.
      for(const [j,r] of [.27,.48].entries()){
        const ions=shapes.filter(o=>o.kind==='ball'&&o.size===r);
        section=parts[j]||parts[0];
        cluster(ions.map(o=>o.points[0]),[r,r,r],ions[0].color,coarse?12:24);
      }
      return;
    }
    for(const [i,o] of shapes.entries()){
      const {points:p,color:c,size:r}=o;
      section=o.section;
      if(!section&&model.subject==='chemistry')section=parts[o.kind==='line'?1:0];
      if(!section&&model.subject==='geography')section=parts[1];
      if(!section&&model.subject==='math')section=parts[o.kind==='label'||o.kind==='ball'?1:0];
      if(!section&&model.subject==='physics')section=o.kind==='ball'?parts[0]:parts.at(-1);
      if(id==='field'&&o.kind!=='ball')continue;
      if(o.kind==='label'){
        if(id==='series'||id==='parallel')continue;
        if(!exam){
          const tag=text(p[0],o.text);
          if(bonded)tag.scale.set(.86,.215,1);
          if(id==='numberLine')tag.scale.multiplyScalar(1.45);
        }
      }else if(o.kind==='face'){
        if(id==='slope'||id==='fall')continue;
        face(p,c,model.interactive&&!model.flat?1:.48);

        if(id==='net')line([...p,p[0]],ice);
      }else if(o.kind==='line'){
        if(bonded&&p.length===2){chemicalBond(p,atoms);continue}
        if(id==='parallelLength'&&r>1&&Math.abs(values[0])===90)continue;
        if(id==='slope'||id==='fall'&&p.length===51)continue;
        if(id==='series'||id==='parallel')continue;
        const graticule=model.subject==='geography'&&r===1;
        if(graticule){
          const wire=put(new T.Line(use(new T.BufferGeometry().setFromPoints(p.map(vec))),
            use(new T.LineBasicMaterial({color:ice,transparent:true,opacity:.26}))),[0,0,0]);
          wire.userData.section=parts[0];continue;
        }
        const thickness=model.subject==='chemistry'&&id!=='atom'?.051:span*r*.003;
        const wire=line(p,id==='spring'?0xcde4f7:c,id==='spring'?.034:thickness, p.length>2 && ['spring','field','circulation','throw','globe','parallelLength','day','atom'].includes(id));
        if(!wire)continue;
        if(id==='spring'){
          wire.material.metalness=.38;wire.material.roughness=.24;
          const initial=p.at(-1)[2];animators.push((_,next)=>{wire.scale.y=next[i].points.at(-1)[2]/initial});
        }else if(id==='pendulum'){
          animators.push((_,next)=>{
            const d=vec(next[i].points[1]);wire.position.copy(d).multiplyScalar(.5);
            wire.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());
          });
        }
      }else{
        if(id==='slope'){glider(p[0],i,values[0]);continue}
        if(['series','parallel'].includes(id)&&r>.2){
          const battery=p[0][2]===-1;
          const resistance=values[(id==='parallel'?p[0][2]===1:p[0][0]<0)?1:2];
          circuitPart(p[0],battery,resistance,exam);
          continue;
        }
        if(id==='series'||id==='parallel'){
          const marker=oval(p[0],[.081,.081,.081],mint);
          marker.material.emissive.setHex(0x087563);
          animators.push((_,next)=>{const [x,,z]=next[i].points[0];marker.position.set(x,z,.263)});
          continue;
        }
        if(['meeting','trip','chase'].includes(id)){vehicle(o,i,id==='meeting'&&c==='#ffb450',exam);continue}
        const ball=oval(p[0],Array(3).fill(r),c,1,36);
        if((id==='pendulum'||id==='spring')&&r>.1){
          ball.material.roughness=.27;ball.material.metalness=.42;
        }
        if(model.drag&&c==='#fa7777')ball.userData.handle=true;
        if(!exam&&id==='isotope'){
          section=parts[i<6?0:1];
          ball.userData.section=section;
        }
        if(model.subject==='chemistry'){
          ball.material.roughness=.23;ball.material.metalness=.07;
        }
        animators.push((_,next)=>ball.position.copy(vec(next[i].points[0])));
      }
    }
  }
  // A one-second run, with a fixed track scale across changes to F and m.
  function sliderRig([speed,mu],parts,exam){
    section=parts.at(-1);
    mesh(new T.BoxGeometry(8,.24,1.56),0x466476,[0,0,-.12],1,.16);
    for(const y of [-.74,.74])mesh(new T.BoxGeometry(8,.038,.062),0xc7ccd1,[0,y,0],1,.7);
    for(let n=0;n<=20;n++){
      const long=n%5===0;
      mesh(new T.BoxGeometry(.021,.034,long?.29:.13),long?ice:0x9dabb6,[-3.5+7*n/20,-.56,.011]);
    }
    if(!exam){
      for(let i=0;i<=5;i++){
        const t=i/5;
        oval([-3.5+7*t*(2-t),-.77,-.15],[.043,.043,.043],gold);
      }
      text([-3.5,0,-.47],'0');
      text([3.5,0,-.47],(speed**2/(2*mu*9.81)).toFixed(2)+' m');
    }
    section=parts[0];
    const first=meshes.length;
    mesh(new T.BoxGeometry(.82,.115,.88),0x233442,[0,0,.058]);
    mesh(new T.BoxGeometry(.77,.39,.84),0x2187a6,[0,0,.31],1,.36);
    mesh(new T.BoxGeometry(.8,.066,.86),0xc2ceda,[0,0,.53],1,.69);
    for(const x of [-.25,.25])for(const y of [-.24,.24]){
      mesh(new T.CylinderGeometry(.055,.058,.041,6),0x637788,[x,y,.58],1,.72);
    }
    if(!exam){
      const beforeArrow=meshes.length;
      const length=.5+.94*mu;
      line([[0,0,.59],[0,0,1]],gold,.022);
      line([[0,0,1],[-length,0,1]],gold,.037);
      mesh(new T.ConeGeometry(.105,.25,18),gold,[-length-.125,0,1]).rotation.z=Math.PI/2;
      const arrow=meshes.slice(beforeArrow);
      animators.push(u=>{for(const o of arrow)o.scale.setScalar(u<1?1:0)});
    }
    const moving=meshes.slice(first).map(o=>[o,o.position.x]);
    animators.push(time=>{
      const x=-3.5+7*time*(2-time);
      for(const [obj,dx] of moving)obj.position.x=x+dx;
    });
  }
  function carriage([force,mass],parts,state){
    section=parts[1];
    mesh(new T.BoxGeometry(10,.24,1.45),0x224364,[2,0,-.635]);
    mesh(new T.BoxGeometry(10,.31,.07),0x162c42,[2,-.74,-.675]);
    for(const x of [-2.52,6.52])mesh(new T.BoxGeometry(.5,.16,1.25),0x7d96b3,[x,0,-.835],1,.55);
    for(const y of [-.53,.53])line([[-3,y,-.524],[7,y,-.524]],ice,.034);
    for(let metre=0;metre<=8;metre++){
      const x=metre-2, major=metre%2===0;
      line([[x,-.79,-.51],[x,-.79,major?-.82:-.68]],major?gold:ice,.035);
      if(major)text([x,-.8,-1.2],metre===8?'8 m':String(metre));
    }
    section=parts[0];
    const wheels=new Set();
    const first=meshes.length;
    mesh(new T.BoxGeometry(1.56,.34,1.1),sky);
    const h=.18+.084*mass;
    mesh(new T.BoxGeometry(1.18,h,.85),mint,[0,0,.17+h/2],1,.36);
    for(const dx of [-.51,.51])for(const dy of [-.54,.54]){
      const wheel=mesh(new T.CylinderGeometry(.26,.26,.19,28),0x162438,[dx,dy,-.23]);
      wheel.rotation.x=Math.PI/2;
      const hub=mesh(new T.CylinderGeometry(.13,.13,.21,24),ice,[dx,dy,-.23]);
      hub.rotation.x=Math.PI/2;
      // An off-centre pin makes rolling visible even when the wheel is smooth.
      const pin=oval([dx,dy+Math.sign(dy)*.113,-.23],[.043,.023,.043],gold,1,10);
      wheels.add(pin);
    }
    section=parts[2];
    const end=force*.18;
    line([[0,0,1.39],[end,0,1.39]],gold,.052);
    mesh(new T.ConeGeometry(.15,.29,18),gold,[end+.14,0,1.39]).rotation.z=-Math.PI/2;
    text([end/2,0,1.96],'F = '+force+' N');
    const group=meshes.slice(first).map(item=>[item,item.position.x]);
    animators.push(t=>{
      const travel=state(t,force,mass).x;
      for(const [item,x] of group){
        item.position.x=x-2+travel;
        if(wheels.has(item)){
          item.position.x+=.083*Math.sin(travel/.26);
          item.position.y=-.23+.083*Math.cos(travel/.26);
        }
      }
    });
  }
  // Let the GPU finish the last animation frame before queueing another.
  // User input and the final resting frame always get through.
  let fence=null;
  function render({slice,motionFrame,model,values,shapes,parts,time,focus,yaw,tilt,zoom,pan,exam,spread,cut=1,alpha=1,hiddenParts,stepGroup=-1}){
    if(fence){
      if(motionFrame&&gl.clientWaitSync(fence,0,0)===gl.TIMEOUT_EXPIRED)return;
      gl.deleteSync(fence);fence=null;
    }
    const w=canvas.clientWidth,h=canvas.clientHeight;
    const id=model.id;
    if(!model.atlasParts&&atlasId){request?.abort();atlasId=null;asset=null}
    const centrosome=id==='cell'&&!exam&&focus&&focus===parts[9]&&cut===1&&![...spread.values()].some(Boolean);
    const optical=centrosome?Math.min(12,zoom*3.6):model.atlasParts||id==='cubeSum'||id==='plant'||id==='cell'||id==='plantCell'?zoom:1;
    if(camera.zoom!==optical){camera.zoom=optical;camera.updateProjectionMatrix()}
    renderer.clippingPlanes=[];views=[];
    const moving=motionFrame&&model.atlasParts;
    const cap=moving&&software?.48:moving&&coarse?.8:coarse?1:w<600?1.35:1.75;
    const size=[w,h,Math.min(devicePixelRatio||1,cap)].join();
    renderer.shadowMap.enabled=!coarse&&!(moving&&software);
    if(size!==currentSize){
      renderer.setPixelRatio(Number(size.split(',')[2]));renderer.setSize(w,h,false);
      camera.aspect=w/h;camera.updateProjectionMatrix();currentSize=size;
    }
    const key=[id,coarse,canvas.dataset.packing,canvas.dataset.vertices,...values,['newton','series','parallel','lever','throw','meeting','chase','trip','friction','numberLine'].includes(id)&&size,exam&&id==='reaction'&&time>.5,id==='earthLayers'&&cut<1].join();
    if(key!==previous){
      delete canvas.dataset.map;delete canvas.dataset.botany;
      reset();previous=key;
      const bounds=new T.Box3();
      const reaction=id==='reaction'&&!exam?model.states(...values):null;
      for(const o of reaction?reaction.flat():shapes)for(const point of o.points){
        const v=vec(point);bounds.expandByPoint(v);
        if(o.kind==='ball')bounds.expandByPoint(v.clone().addScalar(o.size)).expandByPoint(v.clone().subScalar(o.size));
      }
      if(id==='slope'){
        const a=values[0]*Math.PI/180;
        const x=2.31*Math.cos(a)+.54,h=2.31*Math.sin(a)+.5;
        bounds.set(new T.Vector3(-x,-h,-.65),new T.Vector3(x,h,.65));
      }
      if(id==='fall'){
        bounds.expandByPoint(new T.Vector3(-1,-.33,0));
        bounds.expandByPoint(new T.Vector3(0,values[0]+.58,0));
      }
      if(id==='spring')bounds.expandByPoint(new T.Vector3(0,-2.5-values[0]*9.81/values[1],0));
      if(id==='pendulum')bounds.expandByPoint(new T.Vector3(0,-values[0],0));
      if(id==='newton'){
        const max=Math.max(7,-2+values[0]/(2*values[1])+values[0]*.18+.4);
        bounds.set(new T.Vector3(-3,-1.48,-.85),new T.Vector3(max,2.4,.85));
      }
      if(id==='atom')bounds.set(new T.Vector3(-3.55,-3.55,-3.55),new T.Vector3(3.55,3.55,3.55));
      if(id==='isotope')bounds.set(new T.Vector3(-1.88,-1.88,-1.88),new T.Vector3(1.88,1.88,1.88));
      if(id==='heart')bounds.set(new T.Vector3(-1.6,-1.75,-1),new T.Vector3(1.6,2.35,1));
      if(id==='lungs')bounds.set(new T.Vector3(-1.9,-1.8,-1),new T.Vector3(1.9,2.3,1));
      // Only compute framing here. The rig is created once by apparatus().
      if(id==='tank')bounds.set(vec([-.1,2.5,-.1]),vec([3.1,0,values[0]/50+1.4]));
      if(id==='pressure'){
        bounds.set(vec([-2.55,1.2,-7.28]),vec([4.65,-1.2,.52]));
      }else if(id==='mirror'||id==='refraction'){
        bounds.set(vec([-3.2,.7,id==='mirror'?-.6:-3.2]),vec([3.2,-.7,3.2]));
      }else if(id==='buoyancy'){
        bounds.set(vec([-2.64,2.64,-2.73]),vec([2.64,-2.64,2.1]));
      }else if(id==='spring'||id==='pendulum'){
        const depth=id==='spring'?2+values[0]*9.81/values[1]:values[0];
        bounds.expandByPoint(new T.Vector3(0,-depth-(id==='spring'?1.15:.7),0));bounds.expandByPoint(new T.Vector3(0,.15,0));
      }
      if(!exam && id==='prism'){
        const [a,h]=values;
        bounds.set(new T.Vector3(-a/2,-h/2,-a/Math.sqrt(3)),new T.Vector3(a/2,h/2,a/Math.sqrt(12)));
      }
      if(id==='lever')bounds.set(vec([-values[1]-.41,.55,-2.14]),vec([values[2]+.41,-.55,1.12]));
      if(id==='gravity')bounds.expandByPoint(vec([0,0,1.48]));
      if(id==='friction')bounds.set(new T.Vector3(-5.35,-.8,-1),new T.Vector3(5.35,1.3,1));
      if(id==='day')bounds.set(new T.Vector3(-2.55,-2.55,-2.55),new T.Vector3(2.55,2.55,2.55));
      if(id==='plant')bounds.set(new T.Vector3(-1.78,-1.28,-1.78),new T.Vector3(1.78,values[0]/10+.77,1.78));
      if(model.atlasParts)bounds.set(new T.Vector3(-1,-1,-1),new T.Vector3(1,1,1));
      if(id==='vector'&&!exam)bounds.expandByPoint(vec([1,2,0]));
      const center=bounds.getCenter(new T.Vector3());
      span=Math.max(.01,...bounds.getSize(new T.Vector3()).toArray())*.5;
      if(model.detail31){
        model.detail31(T,(i,g,color,opacity=1,order=i)=>{
          section=parts[i];
          const obj=mesh(g,color,[0,0,0],opacity,0);
          obj.material.roughness=.58;
          if(model.subject==='biology'&&order>=0&&g.attributes.uv&&opacity>=.4){
            const bone=model.parent31==='skeleton';
            const map=tissue(bone?'skeleton':id==='microGut'||id==='microStomach'?'heart':'lung');
            obj.material.map=map.color;
            if(!coarse){obj.material.bumpMap=map.bump;obj.material.bumpScale=.008}
            obj.material.roughness=bone?.74:.48;
          }
          if(model.sectionable&&order>=0)obj.userData.cutLayer={order,color:new T.Color(color).lerp(new T.Color(0xffdbad),.15),opacity:1,edge:0x793e38};
          return obj;
        },fn=>animators.push(fn),values,coarse,(i,color,count,radius)=>{
          section=parts[i];
          const dots=use(new T.InstancedMesh(use(new T.SphereGeometry(radius,coarse?8:12,6)),
            use(new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.46})),count));
          dots.instanceMatrix.setUsage(T.DynamicDrawUsage);
          return put(dots,[0,0,0]);
        });
      }
      else if(model.atlasParts)atlas(id,parts,values,model.routes,model.cycle);
      else if(id==='cubeSum')sumBlocks(shapes);
      else if(!exam&&id==='net')foldingCube(shapes,parts,values[0]);
      else if(!exam&&(id==='point'||id==='vector'))coordinates(id,values,parts);
      else if(solids.includes(id))geometry(id,values,parts,exam);
      else if(['heart','lungs','cell'].includes(id))anatomy(id,values,parts);
      else if(id==='plantCell')leafCell(values,parts);
      else if(id==='plant')waterTransport(values,parts);
      else if(id==='frustum')frustum(values,parts,exam);
      else if(!exam&&canvas.dataset.packing==='space'&&['water','methane','ammonia','co2'].includes(model.id)){
        section=parts[0];
        const radii={C:1.7,O:1.52,H:1.2,N:1.55};
        for(const [i,o] of shapes.entries())if(o.kind==='ball'){
          const element=shapes[i+1].text;
          const r=(radii[element]||1.2)*.61;
          oval(o.points[0],[r,r,r],o.color,1,coarse?20:36);
        }
      }
      else if(reaction)regroup(reaction,parts);
      else if(id==='tank')reservoir(values,parts,exam);
      else if(id==='gravity')gravityRig(shapes,parts,exam);
      else if(id==='throw')launchBench(shapes,parts,exam);
      else if(id==='lever')balanceRig(values,parts,exam);
      else if(id==='friction')sliderRig(values,parts,exam);
      else if(id==='newton')carriage(values,parts,model.motion);
      else if(id==='earthLayers')layers(shapes,cut<1&&!exam);
      else if(id==='relief')terrain(values,parts);
      else {
        if(model.subject==='geography')globe(parts,id,values[0],exam);
        if(model.subject==='physics')apparatus(model,values,parts,exam);
        if(!exam&&model.subject==='math')construction(id,values,parts);
        if(!exam&&['meeting','chase','trip'].includes(id))road(id,values,parts);
        convert(shapes,model,parts,exam,values);
      }
      if(!exam)partition(parts,id,values);
      const fit=(!exam&&['arithSeq','geomSeq','mean25','log25'].includes(id)?.92:!exam&&['point','vector'].includes(id)?.91:['cube','ammonia','array25'].includes(id)?.79:['tank','frustum','globe','fraction'].includes(id)?.9:['salt','methane'].includes(id)?.69:['spring','pendulum','throw','isotope','gravity','field','mirror','refraction','series','parallel'].includes(id)?.89:id==='cubeSum'?.65:id==='heart'||id==='lungs'?1.01:id==='relief'?.94:id==='box'||id==='net'||id==='pyramid'?.94:1.07)/span;
      const factor=id==='pressure'||id==='buoyancy'?Math.min(.95,camera.aspect*.9):id==='mirror'?Math.min(camera.aspect*1.02,1.46):id==='refraction'?1.06:['meeting','trip','chase','friction','numberLine'].includes(id)?Math.min(1.58,Math.max(1,camera.aspect*.97)):
        id==='newton'?Math.min(camera.aspect,2.2)*1.035:
        ['series','parallel'].includes(id)?Math.min(camera.aspect*1.04,1.29):
        id==='lever'?Math.min(camera.aspect*.91,1.08):
        id==='throw'&&values[1]<=60?Math.min(camera.aspect*.91,1.38):1;
      body.scale.setScalar(factor*fit);body.position.copy(center).multiplyScalar(-factor*fit);
    }
    const inspectStem=id==='plant'&&cut<1&&zoom>6;
    const openChambers=id==='heart'&&cut<1&&slice?.openChambers&&!exam;
    const visual=[focus,alpha,stepGroup,inspectStem,openChambers,...(hiddenParts||[])].join(';');
    if(visual!==lastFocus){
      for(const o of meshes){
        if(o.userData.envelope)o.visible=!focus;
        o.userData.studyHidden=hiddenParts?.has(o.userData.section);
        const active=focus && o.userData.section===focus;
        if(!o.userData.envelope)o.visible=!hiddenParts?.has(o.userData.section);
        const k=parts.indexOf(o.userData.section);
        if(inspectStem&&k!==1)o.visible=false;
        if(openChambers&&k>=0&&k<4&&o.userData.cutLayer?.order===3)o.visible=false;
        const faded=stepGroup>=0?[0,1,1,2,1,2,2,3][k]!==stepGroup:focus&&!active;
        if(model.atlasParts||id==='cubeSum')o.castShadow=!o.userData.flow&&!faded&&alpha===1&&(active||o.userData.opacity===1);
        o.material.opacity=faded?.055:active&&!(id==='atom'&&o.userData.opacity<.1)?1:o.userData.opacity*alpha;
        o.material.transparent=o.material.opacity<1||o.isSprite===true||!!o.userData.flow;
        o.material.depthWrite=!o.material.transparent;
        o.material.emissive?.setHex(active?0x254d54:o.userData.light||0);
        o.material.needsUpdate=true;
      }
      lastFocus=visual;
    }
    for(const fn of animators)fn(time,shapes,spread);
    const exploded=Math.max(0,...spread.values());
    for(const o of meshes)if(o.userData.envelope)o.visible=!focus&&exploded<.04;
    for(const [name,{group,dir,ratio,hinge}] of groups){
      const u=spread.get(name)||0;
      group.position.copy(dir).multiplyScalar(span*u);
      if(hinge){
        group.quaternion.setFromAxisAngle(hinge.axis,hinge.turn*u);
        group.position.copy(hinge.origin).applyQuaternion(group.quaternion).negate().add(hinge.origin);
      }
      group.scale.setScalar(1+(ratio-1)*u);
    }
    pivot.rotation.set(tilt+(centrosome?.51:0),yaw-(centrosome?.52:0),0,'XYZ');
    const scale=solids.includes(id)&&!exam?Math.pow(values[0]/model.vars[0].value,.27):1;
    let factor=Math.min(1,camera.aspect)*Math.min((id==='sphere'||id==='section')?1.075:1.16,scale)/(1+exploded*(id==='cubeSum'?1.02:['cell','plantCell'].includes(id)?1.24:.85));
    if(id==='atom')factor=Math.min(1,camera.aspect)*1.045/(1+exploded*.22);
    if(id==='isotope')factor=Math.min(1,camera.aspect)*.98/(1+exploded*.24);
    if(!exam && (id==='cone'||id==='cylinder')){
      const [r,h]=values,L=Math.hypot(r,h);
      const extent=id==='cone'?L*Math.sin(Math.min(Math.PI/2,Math.PI*r/L)):Math.PI*r;
      const height=id==='cone'?Math.max(L*(1-Math.min(0,Math.cos(Math.PI*r/L)))*.5,r,h/2):Math.max(2.12*r,h/2);
      const fit=span/Math.max(height,(extent+1.8*r)/camera.aspect);
      const initial=.765*Math.min(1,camera.aspect);
      factor=1/((1-exploded)/initial+exploded/fit);
    }
    if(!exam&&id==='net'){
      // Fit projected vertices instead of a bounding sphere. This works
      // for both the tall open cross and the fully closed cube.
      const aperture=.84*Math.tan(camera.fov*Math.PI/360);
      let distance=0;
      for(const o of shapes)for(const p of o.points){
        const v=vec(p).multiplyScalar(body.scale.x).add(body.position).applyQuaternion(pivot.quaternion);
        distance=Math.max(distance,v.z+Math.max(Math.abs(v.x)/camera.aspect,Math.abs(v.y))/aperture);
      }
      factor=camera.position.z/Math.max(distance,.01);
    }
    if(!exam && (id==='pyramid'||id==='prism')){
      const [a,h]=values, pyramid=id==='pyramid';
      const x=pyramid?a/2+Math.hypot(a/2,h):1.5*a;
      const y=pyramid?x:h/2+Math.sqrt(3)*a/2;
      const size=body.scale.x;
      const flat=1.08/(size*Math.max(x/camera.aspect,y));
      const start=(pyramid?.78:.64)*Math.min(1,camera.aspect);
      factor=1/((1-exploded)/start+exploded/flat);
      // Centre the plane of the net at the pivot when open.
      if(pyramid)body.position.y=exploded*h/2*size;
      else body.position.z=(1-3*exploded)*a/Math.sqrt(48)*size;
    }
    if(!exam&&(id==='cube'||id==='box')){
      factor*=canvas.dataset.vertices!==undefined?.68:id==='cube'?.81:.85;
      for(const o of meshes)if(o.isSprite){
        o.visible=cut===1&&!hiddenParts?.has(o.userData.section);
        const label=.203/(body.scale.x*factor);
        o.scale.set(4*label,label,1);
      }
    }
    pivot.scale.setScalar(centrosome?factor:zoom/optical*factor);
    const px=2*camera.position.z*Math.tan(camera.fov*Math.PI/360)/h/optical;
    pivot.position.set(pan.x*px,-pan.y*px+(!exam&&(id==='cone'||id==='cylinder')?.105:0),0);
    if(centrosome){
      // Keep the centrosome centred while the student orbits the specimen.
      const offset=vec([.34,-.51,-.28]).multiplyScalar(values[0]*body.scale.x);
      pivot.position.sub(offset.add(body.position).applyQuaternion(pivot.quaternion).multiplyScalar(pivot.scale.x));
    }
    if(!exam&&(id==='sphere'||id==='section')){
      // Keep the auxiliary construction out of the cut volume.
      for(const o of meshes)if(!o.userData.sphereShell&&!o.isSprite)
        o.visible=cut===1&&!hiddenParts?.has(o.userData.section);
    }
    if(!exam&&['pyramid','prism','cone','cylinder','sphere','section','point','vector'].includes(id))placeDimensions(w,h,hiddenParts,focus,cut);
    const start=performance.now();
    let measured;
    if(cut<1&&!exam){
      if(capMesh)capMesh.visible=true;
      measured=drawSection(id,values,cut,slice,exploded,time);
    }else{
      if(cutGroup)cutGroup.visible=false;delete canvas.dataset.cutFaces;
      if(capMesh)capMesh.visible=false;
      renderer.render(world,camera);
    }
    canvas.dataset.spread=String(exploded);
    if(motionFrame){
      fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);gl.flush();
    }
    if(!coarse){
      slow=performance.now()-start>42?slow+1:Math.max(0,slow-1);
      if(slow>=5){coarse=true;renderer.shadowMap.enabled=false;world.environment=null}
    }
    canvas.dataset.triangles=String(renderer.info.render.triangles);
    canvas.dataset.calls=String(renderer.info.render.calls);
    return measured;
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
    const oldRotation=pivot.quaternion.clone(),oldPosition=pivot.position.clone(),oldScale=pivot.scale.clone();
    const originalOffset=cutGroup?.position.clone();
    const hits=(views.length?views:[{position:oldPosition,scale:oldScale}]).flatMap(view=>{
      // The same section mesh is drawn twice with opposite depth offsets.
      // Pick it at the offset used by this half, including the first pass.
      if(view.surfaceOffset&&cutGroup)cutGroup.position.copy(view.surfaceOffset);
      if(view.rotation)pivot.quaternion.copy(view.rotation);
      pivot.position.copy(view.position);pivot.scale.copy(view.scale);pivot.updateMatrixWorld(true);
      return ray.intersectObjects(cutGroup?.visible?meshes.concat(cutGroup.children):meshes,false).filter(hit=>(!view.plane||view.plane.distanceToPoint(hit.point)>=0)&&hit.object.visible&&hit.object.userData.section&&!hit.object.userData.envelope);
    }).sort((a,b)=>a.distance-b.distance);
    if(originalOffset)cutGroup.position.copy(originalOffset);
    pivot.quaternion.copy(oldRotation);pivot.position.copy(oldPosition);pivot.scale.copy(oldScale);pivot.updateMatrixWorld(true);
    const hit=hits.find(h=>h.object.material.opacity>=.5)||hits[0];
    if(hit)onPick(hit.object.userData.section);
  }
  return {render,pick,vertex,retry(){previous='';redraw()},dispose(){disposed=true;if(fence)gl.deleteSync(fence);request?.abort();earth?.dispose();env.dispose();for(const {color,bump} of tissueMaps.values()){color.dispose();bump.dispose()}tissueMaps.clear();keyLight.shadow.dispose();reset();renderer.dispose();renderer.forceContextLoss()}};
}

export {tracePlane,tissueRegions};
