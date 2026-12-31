'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const models=require('../lab23-models'),formula=require('../lab-formulas26');
const {PI,cos,sin,hypot,sqrt}=Math,rad=PI/180,g=9.81;
const sphere=r=>[4*PI*r*r*r/3,4*PI*r*r];
const box=(a,b,c)=>[a*b*c,2*(a*b+b*c+c*a)];
const gas=(f,ml)=>[ml/1000*f];
const linear=(d,v)=>[d/v];
const combinations=n=>n*(n-1)/2;
const range=n=>Array.from({length:n},(_,i)=>i);
const check={
  cube:a=>box(a,a,a),box,
  pyramid:(a,h)=>[box(a,a,h)[0]/3,a*a+4*(a*hypot(a/2,h)/2)],
  prism:(a,h)=>{const area=a*a*sin(60*rad)/2;return[area*h,area*2+3*a*h]},
  cylinder:(r,h)=>[PI*r*r*h,2*PI*r*r+2*PI*r*h],
  cone:(r,h)=>[PI*r*r*h/3,PI*r*r+PI*r*hypot(r,h)],sphere,
  section:(r,p)=>[PI*(r-r*p/100)*(r+r*p/100)],
  point:(x,y,z)=>[sqrt(x*x+y*y+z*z)],vector:(x,y,z)=>check.point(x+1,y+2,z),
  net:a=>[box(a,a,a)[1]],newton:linear,gravity:(m,k)=>[k*m],
  fall:h=>{const v=sqrt(2*g*h);return[v/g,v]},
  slope:a=>[g*cos((90-a)*rad)],throw:(v,a)=>[v*cos(a*rad)*2*v*sin(a*rad)/g],
  series:(u,r,s)=>[u/(s+r)],parallel:(u,r,s)=>[u/(s*r/(s+r))],
  field:(i,r)=>[4*PI*1e-7*i/(2*PI*r*.01)*1e6],
  pendulum:l=>[2*PI/sqrt(g/l)],spring:(m,k)=>[2*PI/sqrt(k/m)],
  mirror:a=>[180-2*(90-a)],
  refraction:(a,n)=>[Math.atan2(sin(a*rad),sqrt(n*n-sin(a*rad)**2))/rad],
  pressure:h=>[9810*h],buoyancy:d=>[d*.001],atom:z=>[z],isotope:a=>[a-6],
  water:n=>[n+n],co2:n=>[n+n],methane:n=>[n*4],ammonia:n=>[n*3],
  salt:n=>[2*n*2*n*n],
  reaction:(a,b)=>{let molecules=0;while(a>=2&&b>=1){a-=2;b--;molecules+=2}return[molecules]},
  cell:r=>[sphere(r)[0]],plant:linear,heart:gas,lungs:gas,circulation:(v,q)=>[v/(q/60)],
  globe:a=>[6371*sin((90-a)*rad)],relief:(m,km)=>[100*m/(km*1000)],
  parallelLength:(a,d)=>[check.globe(a)[0]*2*PI*d/360],day:t=>[360*t/24],
  numberLine:(x,y)=>[x+y],fraction:(p,q)=>[p/q,p*100/q],
  array25:(a,b)=>[range(a).reduce(n=>n+b,0),a],
  ratio25:(x,y,k)=>[x*k,y*k,(x*k)/(y*k)],balance:(a,b,c,x)=>[(c-b)/a,a*(x-(c-b)/a)],
  cubeSum:(a,b)=>{const sizes=[a,b];let sum=0;for(const x of sizes)for(const y of sizes)for(const z of sizes)sum+=x*y*z;return[sum,sum]},
  squareSum:(a,b)=>[(a+b)*(a+b),(a+b)*(a+b)],
  parabola:(p,q)=>{const x=p+(q-p)/2;return[x,(x-p)*(x-q)]},
  system25:(a,b)=>{const x=(b-a)/2;return[x,x+a]},
  unitCircle:d=>[sin((90-d)*rad),cos((90-d)*rad)],
  triangle25:(a,x,h)=>[a*h*.5,Math.acos(x/hypot(h,x))/rad,a+hypot(x,h)+hypot(a-x,h)],
  pythagoras:(a,b)=>[hypot(a,b)**2,sqrt(a*a+b*b)],
  polygon:(n,a)=>{const r=a/2/sin(PI/n);return[n*a,n*r*r*sin(2*PI/n)/2]},
  frustum:(r,s,h)=>{const H=h*r/(r-s);return[check.cone(r,H)[0]-check.cone(s,H-h)[0],
    PI*(r*r+s*s)+PI*r*hypot(H,r)-PI*s*hypot(H-h,s)]},
  arithSeq:(a,d,n)=>[range(n-1).reduce(t=>t+d,a)],
  geomSeq:(a,d,n)=>[range(n-1).reduce(t=>t*d,a)],
  log25:(a,n)=>[range(n).reduce(x=>x*a,1),Math.log(a**n)/Math.log(a)],
  mean25:(a,b,c)=>[a/3+b/3+c/3],
  prob25:(a,b)=>[combinations(a)/combinations(a+b),combinations(a+b)],
  tangent:x=>[x*x,((x+1)**2-(x-1)**2)/2],
  integral:n=>[range(n).reduce((v,i)=>v+((i+1)/n)**2/n,0),1/3],
  meeting:(d,x,y)=>linear(d,x+y),chase:(d,x,y)=>linear(d,x-y),trip:linear,
  tank:(v,x,y)=>linear(v,x+y),sale:(price,d)=>[price-price*d/100,price*d/100],
  lever:(f,a,b)=>[a*f/b,a*f],
  friction:(v,k)=>{const t=v/(k*g);return[v*t/2,t]},
  brain:(t,v)=>[v*(t/1000)],dna:(n,p)=>{const at=Math.floor(n*p/100+.5);return[(n-1)*.34,2*at+3*(n-at)]},
  skeleton:linear,digestion:linear,visualPath:(l,v)=>[l*.01/v*1000],earthLayers:d=>[6371-d]
};
function cases(m){
  const base=m.vars.map(v=>v.value),values=[base];
  for(const key of ['min','max'])values.push(m.vars.map(v=>v[key]));
  for(const [i,v] of m.vars.entries())for(const x of [v.min,v.max]){
    const copy=base.slice();copy[i]=x;values.push(copy);
  }
  return [...new Map(values.map(v=>[String(v),v])).values()];
}
test('27 · each catalogue entry has independent checkpoints',()=>{
  assert.deepEqual(models.map(m=>m.id).sort(),Object.keys(check).sort());
});
for(const m of models)test('27 · lesson values and finite coordinates · '+m.id,()=>{
  for(const row of cases(m)){
    const actual=m.value(...row),expected=check[m.id](...row);
    assert.equal(actual.length,expected.length);
    assert.equal(formula(m.id,actual.map(String)).length,expected.length);
    for(const [i,x] of expected.entries())assert(Math.abs(x-actual[i])<1e-7*Math.max(1,Math.abs(x)),[m.id,row,i,x,actual[i]].join(' '));
    const point=p=>assert(p.length===3&&p.every(Number.isFinite),m.id+' '+row+' '+p);
    const path=points=>points.forEach(point);
    for(const time of [0,.5,1])m.build({time,ball:point,line:path,label:point,face:path,part(){}},...row);
  }
});
test('friction · acceleration gives the observed endpoint and time at all slider positions',()=>{
  const m=models.find(m=>m.id==='friction');
  for(let v=2;v<=16;v++)for(let i=2;i<=18;i++){
    const t=m.duration(v,i/20),a=g*i/20;
    assert(Math.abs(v-a*t)<1e-8);
    assert(Math.abs(m.value(v,i/20)[0]-(v*t-a*t*t/2))<1e-8);
  }
});

test('27 · valve sequence and normalised ventricular volumes over a full cycle',()=>{
  const heart=models.find(m=>m.id==='heart');
  assert.equal(heart.cycle,models.find(m=>m.id==='circulation').cycle);
  const phases=new Set();
  for(let n=0;n<=1000;n++){
    const s=heart.cycle(n/1000);
    phases.add(s.phase);
    for(const q of [s.empty,s.inlet,s.outlet,s.atrium])assert(q>=-1e-12&&q<=1+1e-12);
    assert.equal(s.inlet*s.outlet,0);
    if(s.phase===1||s.phase===3){
      assert.equal(s.inlet+s.outlet,0);
      assert.equal(s.empty,s.phase===1?0:1);
    }
    if(s.outlet>0)assert.equal(s.phase,2);
    if(s.inlet>0)assert([0,4].includes(s.phase));
  }
  assert.equal(phases.size,5);
  assert.deepEqual(heart.cycle(0),heart.cycle(1));
  for(const [t,key] of [[.075,'inlet'],[.39,'outlet'],[.72,'inlet']])assert.equal(heart.cycle(t)[key],1);
});

test('27 · all 357 refraction settings meet a semicircular block normally on exit',()=>{
  const m=models.find(m=>m.id==='refraction');
  for(let a=5;a<=85;a+=5)for(let i=20;i<=40;i++){
    const paths=[];
    m.build({face(){},line:p=>paths.push(p)},a,i/20);
    const [incident,origin,exit]=paths.find(p=>p.length===3);
    assert.deepEqual(origin,[0,0,0]);
    assert(incident[2]>0&&exit[2]<0);
    const d=hypot(...exit);
    const hit=exit.map(x=>2.55*x/d);
    assert(d>2.55&&Math.abs(hypot(...hit)-2.55)<1e-10);
    assert(Math.abs(hit[0]*exit[2]-hit[2]*exit[0])<1e-10);
    assert(Math.abs(-incident[0]/hypot(...incident)-i/20*exit[0]/d)<1e-10);
  }
});

test('28AQ · coordinate and vector endpoints remain exact for negative and zero components',()=>{
  const catalogue=require('../lab23-models');
  for(const id of ['point','vector']){
    const model=catalogue.find(m=>m.id===id);
    for(let x=-4;x<=4;x++)for(let y=-4;y<=4;y++)for(let z=-4;z<=4;z++){
      const tip=id==='point'?[x,y,z]:[x+1,y+2,z];
      let end;
      model.build({line(){},label(){},ball(p){end=p}},x,y,z);
      assert.deepEqual(end,tip);
      assert(Math.abs(model.value(x,y,z)[0]-Math.sqrt(tip.reduce((s,v)=>s+v*v,0)))<1e-9);
    }
  }
});

test('28AS · six square faces retain five hinges through the entire fold',()=>{
  const net=require('../lab23-models').find(m=>m.id==='net');
  for(const a of [1,4,8])for(let angle=0;angle<=90;angle+=5){
    const faces=[];
    net.build({face:p=>faces.push(p)},a,angle);
    assert.equal(faces.length,6);
    const dist=(v,w)=>Math.hypot(...v.map((x,i)=>x-w[i]));
    for(const face of faces)for(let i=0;i<4;i++){
      assert(Math.abs(dist(face[i],face[(i+1)%4])-a)<1e-9);
      assert(Math.abs(dist(face[i],face[(i+2)%4])-Math.SQRT2*a)<1e-9);
    }
    for(const [side,base] of [[1,0],[3,1],[4,2],[5,3]]){
      assert.deepEqual(faces[side].slice(0,2),[faces[0][base],faces[0][(base+1)%4]]);
    }
    assert.deepEqual(faces[2].slice(0,2),faces[1].slice(2).reverse());
    if(!angle)assert(faces.flat().every(p=>p[2]===0));
    if(angle===90){
      const vertices=new Set(faces.flat().map(p=>p.map(v=>Math.round(2*v/a)).join(',')));
      assert.equal(vertices.size,8);
      assert(faces[2].every(p=>Math.abs(p[2]-a)<1e-9));
    }
  }
});
