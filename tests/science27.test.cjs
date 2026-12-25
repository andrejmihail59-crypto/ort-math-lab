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
