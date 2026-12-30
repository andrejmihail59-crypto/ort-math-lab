'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const {sectionData:section}=require('../geometry23');
const models=require('../lab23-models');
const near=(a,b,tol=1e-6)=>assert(Math.abs(a-b)<tol,a+' vs '+b);

test('oblique slab through a narrow box preserves both volumes',()=>{
  // At x + y = 2.25 the remaining height ranges from 1.25 to 2.25.
  const thin=section('box',[1,8,8],45,.5);
  near(thin.right,14);
  near(thin.left,50);
  near(thin.area,8*Math.SQRT2);
  near(section('box',[2,3,4],0,0,false,90).area,8);
  near(section('cube',[2],Math.asin(1/Math.sqrt(3))*180/Math.PI,0,false,45).area,3*Math.sqrt(3));
});
test('independent plane coordinates, monotone sweeps and equal halves at arbitrary azimuth',()=>{
  for(const m of models){
    const vars=m.vars.map(v=>v.value);
    if(!section(m.id,vars,0,0))continue;
    for(const [e,a] of [[0,90],[45,37],[121,173],[90,50]]){
      const theta=e*Math.PI/180,phi=a*Math.PI/180;
      let previous=-1;
      for(const cut of [-.85,-.4,0,.4,.85]){
        const q=section(m.id,vars,e,cut,false,a);
        assert(q.area>0&&q.left>previous&&q.right>0,m.id);
        for(const [x,y,z] of q.cap)near(Math.cos(theta)*(x*Math.cos(phi)+z*Math.sin(phi))+y*Math.sin(theta),q.d);
        previous=q.left;
      }
      const eq=section(m.id,vars,e,0,true,a);
      near(eq.left,eq.total/2,eq.total*1e-6);
    }
  }
});
const read=(id,u,...args)=>Object.fromEntries(models.find(m=>m.id===id).instrument(u,...args));
test('all new instruments have finite readings at both limits and throughout a run',()=>{
  const setups=models.filter(m=>m.instrument);
  assert.ok(setups.length>=27);
  for(const m of setups)for(const key of ['min','max','value'])for(const u of [0,.25,.5,.75,1]){
    const data=m.instrument(u,...m.vars.map(v=>v[key]));
    assert.ok(data.length&&data.length<=6,m.id);
    for(const [name,value] of data)assert.ok(Number.isFinite(value),m.id+' '+key+' '+name);
  }
});
test('energy, net displacement, branch currents, moments and Snell law',()=>{
  for(const u of [0,.15,.5,.85,1]){
    const a=read('throw',u,10,60),b=read('fall',u,4);
    near(a['vₓ']**2+a['vᵧ']**2+19.62*a.h,100);
    near(b['v↓']**2,19.62*(4-b.h));
    const f=read('friction',u,6,.3);
    near(f.v**2+19.62*.3*f.s,36);
    const move=read('meeting',u,160,70,90);
    near(move['s₁']+move['s₂']+move['Δs'],160);
    const chase=read('chase',u,60,70,40);
    near(chase['s₁']-chase['s₂']+chase['Δs'],60);
    const tank=read('tank',u,120,4,3);
    near(tank['V₁']+tank['V₂'],tank.V);
  }
  near(read('parallel',0,12,4,6).I,5);
  const s=read('series',0,12,4,6);
  near(s['U₁']+s['U₂'],12);
  near(read('lever',0,15,4,3)['F₂'],20);
  near(Math.sin(read('refraction',0,30,1.5).β*Math.PI/180),1/3);
});
test('oxygen and hydrogen are conserved for every allowed initial mixture',()=>{
  for(let a=1;a<=6;a++)for(let b=1;b<=4;b++){
    const row=read('reaction',1,a,b);
    near(row['H₂']+row['H₂O'],a);near(2*row['O₂']+row['H₂O'],2*b);
    assert.ok(row['H₂']<2||!row['O₂']);
  }
});
