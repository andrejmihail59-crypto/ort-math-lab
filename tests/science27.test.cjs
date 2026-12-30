'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const models=require('../lab23-models');
function sample(id,values,time=0){
  const balls=[],lines=[],faces=[];
  models.find(m=>m.id===id).build({time,ball:(p,r,c)=>balls.push({p,r,c}),line:p=>lines.push(p),face:p=>faces.push(p),label(){}},...values);
  return {balls,lines,faces};
}
const near=(a,b)=>assert(Math.abs(a-b)<1e-9,[a,b].join(' vs '));
test('27 · optical paths, normal clearance of the sliding sphere and submerged depth',()=>{
  for(let a=5;a<=85;a+=5){
    for(const n of [1,1.5,2]){
      const [p,,q]=sample('refraction',[a,n]).lines[1];
      near(-p[0],n*q[0]);
    }
    for(const t of [0,.25,.5,1]){
      const {p,r}=sample('slope',[a],t).balls[0];
      near(p[0]*Math.sin(a*Math.PI/180)+p[2]*Math.cos(a*Math.PI/180),r);
    }
  }
  for(let h=1;h<=6;h++){
    const {balls,faces}=sample('pressure',[h]);
    const z=balls[0].p[2];
    near(faces[0][0][2]-z,h);
    assert(z-balls[0].r>faces[1][0][2]);
  }
});
test('27 · both parallel paths carry conventional current away from the positive terminal',()=>{
  for(let k=0;k<2;k++){
    const x=[];
    for(let i=0;i<120;i++){
      const [u,,z]=sample('parallel',[12,4,6],i/120).balls[3+k].p;
      if(z===1-k)x.push({u,i});
    }
    assert(x.length>30);
    for(let j=1;j<x.length;j++)if(x[j].i===x[j-1].i+1)assert(x[j].u<x[j-1].u);
  }
});
test('27 · six stable protons, non-overlapping nucleons, balanced sublattices and NH3 angle',()=>{
  let protons;
  for(let a=12;a<=14;a++){
    const {balls}=sample('isotope',[a]);
    assert.equal(balls.length,a);
    const red=balls.filter(x=>x.c==='#fa737d');
    assert.equal(red.length,6);assert.deepEqual(red,protons??=red);
    for(const [i,b] of balls.entries())for(const o of balls.slice(0,i))assert(Math.hypot(...b.p.map((v,j)=>v-o.p[j]))>=o.r+b.r);
  }
  for(let n=1;n<=3;n++){
    const {balls}=sample('salt',[n]);
    for(const r of [.27,.48])assert.equal(balls.filter(b=>b.r===r).length,4*n**3);
  }
  const [,a,b]=sample('ammonia',[1]).balls;
  near(a.p.reduce((s,v,i)=>s+v*b.p[i],0)/Math.hypot(...a.p)/Math.hypot(...b.p),Math.cos(107*Math.PI/180));
});
test('27 · educational helix has a stable pitch and the visible contacts agree with the lesson',()=>{
  const dna=models.find(m=>m.id==='dna');
  for(let n=5;n<=30;n++)for(let p=0;p<=100;p+=10){
    let bonds=0,pairs=0;
    dna.build({part(){},ball(){},line(points,c,width){
      if(width===1)bonds++;
      if(width===6)pairs+=.5;
      if(width===4){
        assert.equal(points.length,n);
        near(points.at(-1)[2]-points[0][2],(n-1)*.34);
        near(Math.atan2(points[0][0]*points[1][1]-points[0][1]*points[1][0],
          points[0][0]*points[1][0]+points[0][1]*points[1][1]),2*Math.PI/10.5);
      }
    }},n,p);
    assert.equal(pairs,n);
    assert.equal(bonds,dna.value(n,p)[1]);
  }
});

test('27 · physical playback periods, free fall markers and launch apex match the equations',()=>{
  const duration=(id,...v)=>models.find(m=>m.id===id).duration(...v);
  for(let n=1;n<=6;n++){
    const t=duration('fall',n);
    near(9.81*t*t/2,n);
    const {lines}=sample('fall',[n]);
    for(let i=0;i<=4;i++)near(lines[i+1][0][2],n-9.81*(i*t/4)**2/2);
    const period=duration('pendulum',n);
    near(period**2*9.81,4*Math.PI**2*n);
    for(let phase of [0,.25,.5,.75,1])near(Math.hypot(...sample('pendulum',[n],phase).balls[0].p),n);
  }
  for(let a=5;a<=85;a+=5){
    const rad=a*Math.PI/180;
    near(9.81*Math.sin(rad)*duration('slope',a)**2/2,4);
    for(let v=2;v<=16;v++){
      const t=duration('throw',v,a);
      const {balls,lines}=sample('throw',[v,a],.5);
      near(balls[0].p[0],v*Math.cos(rad)*t/2);
      near(balls[0].p[2],(v*Math.sin(rad))**2/(2*9.81));
      near(lines[0].at(-1)[0],v*v*Math.sin(2*rad)/9.81);
      near(lines[0].at(-1)[2],0);
    }
  }
  for(let m=1;m<=8;m++)for(let k=5;k<=50;k+=5){
    near(duration('spring',m,k)**2*k,4*Math.PI**2*m);
    const {balls}=sample('spring',[m,k],.25);
    near((-balls[0].p[2]-2)*k,m*9.81);
  }
  for(let d=100;d<=1000;d+=50){
    const z=sample('buoyancy',[d]).faces.slice(1).flat().map(p=>p[2]);
    near(Math.max(...z)-Math.min(...z),2);
    near(-Math.min(...z)/2,d/1000);
  }
});

test('27 · all four tracer routes close through eight connected stages and exchange oxygen twice',()=>{
  const model=models.find(m=>m.id==='circulation'),edges=[];
  model.routes((part,path,red,n,exchange=false)=>{
    if(n)edges.push({part,start:path[0].join(),end:path.at(-1).join(),red,n,exchange});
  });
  assert.equal(edges.length,14);
  let loops=0;
  const trace=(edge,visited=[])=>{
    if(edge===visited[0]){
      assert.deepEqual(visited.map(r=>r.part).slice(0,5),[5,10,20,11,6]);
      assert.deepEqual(visited.slice(5).map(r=>r.part),visited[5].part===9?[9,14,14]:[15,15,16]);
      assert.deepEqual(visited.map(r=>r.red),[false,false,false,true,true,true,true,false]);
      assert.deepEqual(visited.filter(r=>r.exchange).map(r=>r.part),[20,visited[6].part]);
      loops++;return;
    }
    assert(!visited.includes(edge));
    for(const next of edges.filter(r=>r.start===edge.end))trace(next,[...visited,edge]);
  };
  trace(edges.find(e=>e.part===5));
  assert.equal(loops,4);
  for(const {start} of edges){
    const count=field=>edges.reduce((n,r)=>n+(r[field]===start?r.n:0),0);
    assert.equal(count('start'),count('end'));
  }
});

test('27 · bond arcs, globe rotation and section at tangency',()=>{
  const value=(key,...args)=>models.find(m=>m.id===key).value(...args)[0];
  for(const [id,degrees] of [['water',104.5],['ammonia',107],['methane',109.47122063449069],['co2',180]]){
    const {balls}=sample(id,[1]);
    const [o,...arms]=balls.map(b=>b.p);
    for(const a of arms)for(const b of arms)if(a!==b){
      const delta=p=>p.map((x,i)=>x-o[i]);
      near(delta(a).reduce((sum,x,i)=>sum+x*delta(b)[i],0)/(Math.hypot(...delta(a))*Math.hypot(...delta(b))),Math.cos(degrees*Math.PI/180));
    }
  }
  for(let h=1;h<=24;h++){
    const [x,y,z]=sample('day',[h]).balls[0].p;
    const angle=value('day',h)*Math.PI/180;
    near(x,2*Math.cos(angle));near(y,-2*Math.sin(angle));near(z,0);
  }
  for(let r=1;r<=6;r++)for(let p=0;p<=100;p+=5){
    const d=r*p/100;
    near(value('section',r,p)/Math.PI+d*d,r*r);
  }
  for(let a=1;a<=12;a++)for(let b=1;b<=12;b++)for(let u=1;u<=24;u++){
    near(value('series',u,a,b)*(a+b),u);
    near(value('parallel',u,a,b)*a*b,u*(a+b));
  }
});
test('28 · flight in SI units, velocity tangent and equal time gates',()=>{
  for(let v=2;v<=16;v++)for(let degree=5;degree<=85;degree+=5){
    const a=degree*Math.PI/180,g=9.81,vx=v*Math.cos(a),vz=v*Math.sin(a),T=2*vz/g;
    const {lines}=sample('throw',[v,degree]),H=lines[0][25][2],L=lines[0][50][0];
    for(let j=0;j<=8;j++){
      const u=j/8,t=u*T,[x,y,z]=sample('throw',[v,degree],u).balls[0].p;
      near(x,vx*t);near(y,0);near(z,vz*t-g*t*t/2);
      near(4*H*u*(1-u),z);near(4*H*(1-2*u)/L,(vz-g*t)/vx);
    }
  }
});
test('28 · balance moments, weight vector and field circulation',()=>{
  const lever=models.find(m=>m.id==='lever');
  for(let f=1;f<=8;f++)for(let l=1;l<=8;l++)for(let r=1;r<=8;r++){
    const [other,moment]=lever.value(f,l,r);
    near(moment,other*r);near(f*l,moment);
    const a=sample('gravity',[f,r]).lines[1];
    near(28*(a[0][2]-a[1][2]),f*r);
  }
  for(let i=1;i<=6;i++)for(let r=1;r<=6;r++){
    const [x,y]=sample('field',[i,r],.25).balls[0].p;
    near(x,0);near(y,r);
    const pts=sample('field',[i,r]).lines[r];
    for(const [x,y,z] of pts){near(Math.hypot(x,y),r);near(z,0)}
  }
});
test('28 · concentric Earth radii and crust thickness in km',()=>{
  const radii=[];
  models.find(m=>m.id==='earthLayers').build({part(){},ball(p,r){radii.push(Math.round(r*1000))}},200);
  assert.deepEqual(radii.slice(0,4),[1221,3480,6336,6371]);
  assert.equal(radii[3]-radii[2],35);
});

test('28AV · the carriage scale measures one SI second and the bob follows its angular scale',()=>{
  const cart=models.find(m=>m.id==='newton');
  for(const f of [1,6,16])for(const m of [1,2,8]){
    near(cart.duration(f,m),1);
    for(const phase of [0,.125,.25,.5,.75,1]){
      const {balls}=sample('newton',[f,m],phase);
      near(balls[0].p[0]+2,(f/m)*phase**2/2);
      assert(balls[0].p[0]>=-2&&balls[0].p[0]<=6);
    }
  }
  for(const l of [1,2,6])for(const phase of [0,.25,.5,.75,1]){
    const [x,y,z]=sample('pendulum',[l],phase).balls[0].p;
    near(Math.hypot(x,y,z),l);
    near(Math.atan2(x,-z),[.15,0,-.15,0,.15][phase*4]);
  }
});

test('28AX · SI speed and radial force agree with each instrument',()=>{
  const cart=models.find(m=>m.id==='newton'),bob=models.find(m=>m.id==='pendulum');
  for(const mass of [1,2,8])for(const phase of [0,.125,.25,.5,.875,1]){
    const {a,v,x,weight}=cart.motion(phase,16,mass);
    near(weight,9.81*mass);
    near(a*mass,16);
    near(v,phase*a);
    near(x,v*phase/2);
    const {angle,v:speed,tensionPerMass}=bob.motion(phase,mass);
    const [bx,,bz]=sample('pendulum',[mass],phase).balls[0].p;
    near(Math.atan2(bx,-bz),angle);
    near(tensionPerMass-9.81*Math.cos(angle),speed*speed/mass);
    const dt=1e-5;
    const theta=t=>bob.motion(t,mass).angle;
    assert(Math.abs(speed-mass*(theta(phase+dt)-theta(phase-dt))/(2*dt*bob.duration(mass)))<1e-7);
  }
});

test('28BB · hanging load stays attached, tension stays positive and energy is conserved',()=>{
  const spring=models.find(m=>m.id==='spring');
  for(let m=1;m<=8;m++)for(let k=5;k<=50;k+=5){
    const amplitude=spring.motion(0,m,k).x;
    const period=2*Math.PI*Math.sqrt(m/k);
    for(const phase of [0,.125,.25,.375,.5,.75,1]){
      const {length,x,v,force}=spring.motion(phase,m,k);
      assert(force>0);
      near(force,k*(length-2));
      near(m*9.81-force,-k*x);
      near(k*x*x+m*v*v,k*amplitude*amplitude);
      near(v,-2*Math.PI/period*amplitude*Math.sin(phase*2*Math.PI));
      const {lines:[wire],balls:[load]}=sample('spring',[m,k],phase);
      near(Math.hypot(...wire[0]),0);
      near(Math.hypot(...wire.at(-1).map((a,i)=>a-load.p[i])),load.r);
      near(load.p[2],-length);
      assert(wire.every(point=>point[2]>=load.p[2]+load.r-1e-9));
    }
  }
});

test('29 · the transducer scale and displayed pressure share the same SI reading',()=>{
  const probe=models.find(m=>m.id==='pressure');
  for(let depth=1;depth<=6;depth++){
    const {angle,kPa,angleAt}=probe.instrument(depth);
    near(kPa*1000,probe.value(depth)[0]);
    near(angleAt(35),0);
    near(angleAt(70)-angleAt(0),3*Math.PI/2);
    near((angle-angleAt(0))/(angleAt(2)-angleAt(0)),9810*depth/2000);
  }
});

test('29 · uniform floating cube balances weight at all 19 density settings',()=>{
  const cube=models.find(m=>m.id==='buoyancy');
  for(let d=100;d<=1000;d+=50){
    const {depth,ratio,center,lift}=cube.instrument(d);
    const limits=sample('buoyancy',[d]).faces.slice(1).flat().map(p=>p[2]);
    near(depth,-Math.min(...limits));
    near(center,(Math.min(...limits)+Math.max(...limits))/2);
    near(lift,Math.min(...limits)/2);
    near(depth*4*1000,8*d);
    near(ratio,cube.value(d)[0]);
    assert(lift<=center && depth<=2 && depth>0);
  }
});

test('29 · electron boxes agree with shell populations and Hund filling from H to Ar',()=>{
  const model=models.find(m=>m.id==='atom');
  for(let z=1;z<=18;z++){
    const {orbitals,mass,symbol}=model.config(z);
    assert.equal(orbitals.length,z);
    assert(mass>=z);
    assert.equal(symbol,'H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar'.split(' ')[z-1]);
    const levels=[1,2,3].map(n=>orbitals.filter(x=>x.level===n).length);
    assert.deepEqual(levels,[Math.min(2,z),Math.max(0,Math.min(z,10)-2),Math.max(0,z-10)]);
    const unique=new Set(orbitals.map(o=>[o.row,o.box,o.up].join('-')));
    assert.equal(unique.size,z);
    const boxes=orbitals.filter(o=>o.sub==='p');
    for(const e of boxes.filter(o=>!o.up)){
      const same=boxes.filter(x=>x.level===e.level&&x.up);
      assert.deepEqual(same.map(x=>x.box),[0,1,2]);
    }
    assert.equal(orbitals.filter(o=>o.up).length-orbitals.filter(o=>!o.up).length,
      [1,0,1,0,1,2,3,2,1,0,1,0,1,2,3,2,1,0][z-1]);
  }
});
