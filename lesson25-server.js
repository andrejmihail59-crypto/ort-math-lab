'use strict';
const models=new Map(require('./lab23-models').map(m=>[m.id,m]));
const number=(x,min,max)=>Number.isFinite(x)&&x>=min&&x<=max;
const pair=(p,min,max)=>Array.isArray(p)&&p.length===2&&p.every(x=>number(x,min,max));
function scene(data){
  const {id,values,yaw,tilt,zoom,pan,playing,time,part,split}=data;
  const model=models.get(id);
  if(!model||!Array.isArray(values)||values.length!==model.vars.length)return null;
  for(const [i,{min,max,step}] of model.vars.entries()){
    const x=values[i],steps=(x-min)/step;
    if(!number(x,min,max)||Math.abs(steps-Math.round(steps))>1e-6)return null;
  }
  if(!number(yaw,-1e4,1e4)||!number(tilt,-1e4,1e4)||!number(zoom,.45,6)||!pair(pan,-1,1)||
     !number(time,0,1)||!Number.isInteger(part)||!number(part,-1,model.atlasParts?model.atlasParts.length-1:12))return null;
  const extra={};
  for(const [key,min,max] of [['angle',0,180],['gap',0,1],['cut',-.95,1],['alpha',.1,1],['speed',.1,2],['stepGroup',-1,id==='cubeSum'?3:-1]]){
    if(data[key]===undefined)continue;
    if(!number(data[key],min,max)||key==='stepGroup'&&!Number.isInteger(data[key]))return null;
    extra[key]=data[key];
  }
  if(data.side!==undefined){
    if(!['low','high','both'].includes(data.side))return null;
    extra.side=data.side;
  }
  if(data.bisect!==undefined){
    if(typeof data.bisect!=='boolean')return null;
    extra.bisect=data.bisect;
  }
  if(data.hidden!==undefined){
    const n=model.atlasParts?.length||(id==='cubeSum'?8:13);
    if(!Array.isArray(data.hidden)||data.hidden.length>n||!data.hidden.every(i=>Number.isInteger(i)&&i>=0&&i<n))return null;
    extra.hidden=[...new Set(data.hidden)];
  }
  return {id,values,yaw,tilt,zoom,pan,...extra,playing:playing===true,time,part,split:split===true};
}
function lesson(data){
  if(!Array.isArray(data?.items)||data.items.length>150)return null;
  const items=[];
  let budget=3000;
  for(const item of data.items){
    const {tool,color,points,text}=item||{};
    if(!['ink','line','circle','angle','ruler','formula'].includes(tool)||!['#8af5dd','#ffc265','#fbfdff','#ff8292'].includes(color))return null;
    if(!Array.isArray(points)||!points.length||(budget-=points.length)<0||!points.every(p=>pair(p,0,1000)))return null;
    if(tool==='formula'){
      if(typeof text!=='string'||text.length>100||/[\\<>]/.test(text))return null;
      items.push({tool,color,points,text});
    }else{
      if(points.length<2)return null;
      items.push({tool,color,points});
    }
  }
  const model=data.model?scene(data.model):null;
  if(data.model&&!model)return null;
  if(data.laser!==undefined&&!pair(data.laser,0,1000))return null;
  return {items,model,...(data.laser?{laser:data.laser}:{}),explore:data.explore===true,locked:data.locked===true};
}
module.exports=lesson;
