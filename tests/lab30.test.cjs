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
