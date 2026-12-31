'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const {hingedFaces}=require('../geometry23');
const models=require('../lab23-models');
const minus=(a,b)=>a.map((v,i)=>v-b[i]);
const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x];
const norm=v=>Math.hypot(...v);
const close=(a,b)=>assert(Math.abs(a-b)<1e-9,a+' ≠ '+b);
const area=([a,b,c,d])=>norm(cross(minus(b,a),minus(c,a)))*(d?1:.5);
for(const id of ['pyramid','prism'])test(id+' · five hinged faces share edges, retain area, and open into one plane',()=>{
  for(let a=1;a<=6;a++)for(let h=1;h<=6;h++){
    const faces=hingedFaces(id,a,h);
    assert.equal(faces.length,5);
    const base=faces[0].points;
    const total=models.find(m=>m.id===id).value(a,h)[1];
    for(const t of [0,.25,.5,.75,1]){
      let sum=0;
      for(const {points,turn} of faces){
        const [p,q]=points;
        assert(base.includes(p)&&base.includes(q));
        const axis=minus(q,p).map(x=>x/norm(minus(q,p)));
        const open=points.map(v=>{
          const r=minus(v,p),tangent=cross(axis,r),normal=cross(axis,tangent);
          return v.map((x,i)=>x+Math.sin(t*turn)*tangent[i]+(1-Math.cos(t*turn))*normal[i]);
        });
        for(const i of [0,1])close(norm(minus(points[i],open[i])),0);
        close(area(open),area(points));
        sum+=area(open);
        if(t===1){
          const dim=id==='prism'?1:2;
          for(const v of open)close(v[dim],base[0][dim]);
          if(turn)for(const v of open.slice(2))assert(id==='prism'?
            Math.abs(v[0])>a/2||Math.abs(v[2])>h/2:Math.max(Math.abs(v[0]),Math.abs(v[1]))>a/2);
        }
      }
      close(sum,total);
    }
  }
});
