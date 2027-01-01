'use strict';
const assert=require('node:assert/strict'),test=require('node:test');
const {teacherRows}=require('../managed-question-bank17-server');
const cmp=(x,y)=>x>y?0:x<y?1:2;
test('33 · independent legacy maths checks 461 to 490, KY and RU',()=>{
  const scores=[2,6,8,11,15].flatMap((n,i)=>Array([4,6,2,3,1][i]).fill(n));
  scores.pop();
  const magic=[[16,2,12],[6,10,14],[8,18,4]];
  for(let i=0;i<3;i++){
    assert.equal(magic[i].reduce((a,b)=>a+b),30);
    assert.equal(magic.reduce((a,b)=>a+b[i],0),30);
  }
  for(const [a,b] of [[1,0],[0,1],[3,-7]])assert.equal(3*(a-2*b)-(2*(a-b)-b),a-3*b);
  for(const [u,v] of [[1,1],[6,3],[2,5]])assert(Math.abs((3*u*u/(2*v))/(9*u/(4*v*v))-2*u*v/3)<1e-10);
  const kg=Array.from({length:67},(_,i)=>i).find(x=>x+3*x+3*x-4===66);
  const expected=[84/(3*4),'a−3b',magic[0][1],3*5-2,-(3**2)-18/(-6)+4,4+1,
    Math.max(...scores)-Math.min(...scores),'2uv/3',7-2,95*8/5,120*(3-2)/(2+3)+'°',
    (100-50-20)/2+'%',48*(360-120)/120,5*(4-1)%7,-2-1+Math.sqrt(36),'I,III',
    'a¹⁴',3*kg-4,(3*5-4-6)+'/12',Math.hypot(6,8,Math.sqrt(21))];
  assert.equal((3+2)*4-2*3,14);
  assert.equal(cmp(Math.abs(2*1-4),6),1);
  assert.equal(cmp(Math.abs(2*7-4),6),0);
  const products=[];
  for(let m=1;m<=8;m++)for(let n=1;n<=5;n++)if(2*m+3*n===17)products.push(m*n);
  assert(Math.min(...products)<8 && Math.max(...products)>8);
  const ones=Array.from({length:120},(_,i)=>i+1).join('').match(/1/g).length;
  const comparisons=[cmp(6**3-3*7*6,9*6+36),cmp(12+2,13),cmp(12*Math.sqrt(10**2-6**2),98),3,
    cmp(2/(1/40+1/60),49),cmp(4*3/21,1/2),cmp(2*(13+2),30),3,0,cmp(ones,54)];
  for(const lang of ['ky','ru']){
    const all=new Map(teacherRows(null,lang).map(r=>[r.canonicalId,r]));
    expected.forEach((v,i)=>{
      const q=all.get('ort26-quant-'+(461+i));
      const text=String(v).replace('-','−');
      assert.equal(q.options[q.answer],text,q.id);
      assert.equal(q.options.filter(o=>o===text).length,1);
    });
    comparisons.forEach((v,i)=>assert.equal(all.get('ort26-quant-'+(481+i)).answer,v,String(481+i)));
    const drawing=all.get('ort26-quant-480').figure;
    assert.match(drawing,/M66 82L114.6 17.2L201 82V143.865/);
    assert.equal(Math.hypot(48.6,64.8),6*13.5);
    assert(Math.abs(61.865/13.5-Math.sqrt(21))<0.001);
  }
});
