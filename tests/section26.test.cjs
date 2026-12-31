'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {sectionData:slice}=require('../geometry23');
const close=(x,y)=>assert(Math.abs(x-y)<1e-5*Math.max(1,y),x+' vs '+y);
test('section planes split actual lesson bodies and conserve volume',()=>{
  for(const m of require('../lab23-models')){
    const args=m.vars.map(v=>v.value);
    if(!slice(m.id,args,0,0))continue;
    for(const angle of [0,39,90,139]){
      const mid=slice(m.id,args,angle,.3,true);
      close(mid.left,mid.right);
      close(mid.total,m.id==='section'?4*Math.PI*args[0]**3/3:m.value(...args)[0]);
      const rad=angle*Math.PI/180;
      assert(mid.area>0&&mid.cap.length>=3,m.id);
      for(const [x,y] of mid.cap)close(x*Math.cos(rad)+y*Math.sin(rad),mid.d);
      let prev=0;
      for(const k of [-.94,-.5,0,.5,.94]){
        const part=slice(m.id,args,angle,k);
        assert(part.left>prev,m.id);
        close(part.left+part.right,mid.total);
        prev=part.left;
      }
    }
  }
});
test('analytic sections, oblique cube, cone and sphere cap',()=>{
  close(slice('cube',[3],45,0).area,9*Math.SQRT2);
  close(slice('box',[2,3,4],90,0).area,6);
  close(slice('sphere',[2],90,.5).right,5*Math.PI/3);
  close(slice('pyramid',[4,6],90,0).right,4);
  close(slice('cone',[3,6],90,0).area,2.25*Math.PI);
  close(slice('cylinder',[2,4],0,0).area,16);
  close(slice('prism',[4,5],90,0).area,4*Math.sqrt(3));
  close(slice('cone',[3,6],90,0,true).d,3-6*Math.cbrt(.5));
  assert.equal(slice('field',[3,6],90,0,true),null);
});
test('Section controls require a solid or a named internal structure lesson',()=>{
  const models=require('../lab23-models');
  const internal='cell plant heart lungs circulation brain skeleton digestion visualPath earthLayers relief'.split(' ');
  assert.equal(models.filter(m=>m.sectionable).length,21);
  for(const m of models)assert.equal(m.sectionable,internal.includes(m.id)||!!slice(m.id,m.vars.map(v=>v.value),0,0),m.id);
});

test('28 · integer grid follows the section polygon, including diagonal coincidences',()=>{
  const {unitGrid}=require('../geometry23');
  for(const [id,args,dims] of [['cube',[3],[3,3,3]],['box',[3,2,4],[3,4,2]]]){
    for(const angle of [0,19,45,90,135,172])for(const offset of [-.55,0,.17,.55]){
      const {cap,d}=slice(id,args,angle,offset);
      const rad=angle*Math.PI/180;
      const segments=unitGrid(cap,dims);
      // At 19° the sweep spans both x = ±0.5 planes as well as the y and z pairs.
      if(id==='cube'&&offset===0)assert.equal(segments.length,angle===19?6:4);
      if(id==='box'&&angle===90)assert.equal(segments.length,3);
      if(id==='box'&&angle===0)assert.equal(segments.length,4);
      for(const [p,q] of segments){
        assert(Math.hypot(...p.map((x,i)=>x-q[i]))>1e-8);
        for(const point of [p,q]){
          close(point[0]*Math.cos(rad)+point[1]*Math.sin(rad),d);
          assert(point.every((x,k)=>Math.abs(x)<=dims[k]/2+1e-8));
          assert(point.some((x,k)=>Math.abs(Math.abs(x)-dims[k]/2)<1e-8));
        }
      }
    }
  }
});

test('28 · folded solids have the expected horizontal area, volume and oblique lattice',()=>{
  const {unitGrid}=require('../geometry23');
  for(const shape of ['prism','pyramid'])for(const a of [1,3,6])for(const h of [1,4,7]){
    const base=shape==='pyramid'?a*a:Math.sqrt(3)*a*a/4;
    for(const fraction of [.125,.5,.875]){
      const s=slice(shape,[a,h],90,2*fraction-1);
      const scale=shape==='pyramid'?1-fraction:1;
      close(s.area,base*scale**2);
      close(s.right,base*h*(1-fraction)*scale**2/(shape==='pyramid'?3:1));
    }
    for(const angle of [0,23,45,92,139]){
      const s=slice(shape,[a,h],angle,0,true),r=angle*Math.PI/180;
      for(const edge of unitGrid(s.cap,[a,h,0])){
        assert.equal(edge.length,2);
        for(const [x,y] of edge)close(x*Math.cos(r)+y*Math.sin(r),s.d);
      }
    }
  }
});

test('28AK · a sphere cut has the same true radius at every angle, including the tangent limit',()=>{
  for(const id of ['sphere','section'])for(const r of [1,2,5,6])for(const angle of [0,17,45,90,131,180]){
    const args=id==='section'?[r,35]:[r];
    for(const t of [-1,-.95,-.6,0,.6,.95,1]){
      const s=slice(id,args,angle,t),other=slice(id,args,angle,-t);
      close(s.d,r*t);
      close(s.radius,r*Math.sqrt(1-t*t));
      close(s.area,Math.PI*s.radius**2);
      close(s.left,other.right);
      close(s.total,4*Math.PI*r**3/3);
      const alpha=angle*Math.PI/180,x=s.d*Math.cos(alpha),y=s.d*Math.sin(alpha);
      for(const [u,v,w] of s.cap){
        close(Math.hypot(u,v,w),r);
        close(Math.hypot(u-x,v-y,w),s.radius);
      }
      const mid=slice(id,args,angle,t,true);
      close(mid.radius,r);close(mid.area,Math.PI*r*r);close(mid.left,mid.right);
    }
  }
});
