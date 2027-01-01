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

test('33 · verify the two-language explanation queue for 01-2 B',()=>{
  const even=Array.from({length:45},(_,i)=>10+2*i);
  const roots=[(5-7)/2,(5+7)/2];
  const values=[3,4,4,6,8,11];
  const keys={
    298:(180-112)+'°',301:'70n+120',302:6*2,303:(18/2-18/3)*6/2,304:18*2/3,
    305:(24-9)/0.006,306:9*2*3,307:'1/4',308:7-6,310:1,312:Math.hypot(6,8),
    314:Array.from({length:20},(_,i)=>4*(i+1)*(i%2?1:-1)).reduce((a,b)=>a+b),
    316:even.filter(n=>Math.floor(n/10)*(n%10)===12).length,317:roots[0]*roots[1],
    318:(3*5)**2,319:values.reduce((s,x)=>s+x)/6-(values[2]+values[3])/2,
    320:'2·10⁵',323:'3/4',324:[...String(333333+6666)].reduce((s,c)=>s+Number(c),0)
  };
  assert(Math.abs((-2/5)**2*1.25**2-0.25)<1e-12);
  assert.equal(120000*5/3,2e5);
  assert.equal((1**2+1**2+1**2)/2**2,3/4);
  for(let i=1;i<=12;i++)assert(i*(13-i)<=42);
  for(const lang of ['ky','ru']){
    const all=new Map(teacherRows(null,lang).map(r=>[r.canonicalId,r]));
    for(const [number,answer] of Object.entries(keys)){
      const q=all.get('ort26-quant-'+number);
      assert.equal(q.options[q.answer],String(answer).replace('-','−'),q.id);
    }
    const sum=all.get('ort26-ridge-050');
    assert.equal(sum.options[sum.answer],'63');
  }
});

test('33 · legacy 491–510: strict bounds, periods, pictures and counterexamples',()=>{
  const factorial=n=>n===0?1:n*factorial(n-1);
  const k=factorial(3)-2*3;
  const m=Array.from({length:50},(_,i)=>i-20).find(x=>5-3*x<17);
  const u=n=>(-1)**(n-1)*(2*n-1);
  const diamond=(a,b)=>(a-b)/(1+a*b);
  const expected=[
    cmp(factorial(k)+k,factorial(k+1)),1,cmp(Math.sqrt(31*33),Math.sqrt((-32)**2)-1),3,
    cmp(60-(60+8/2-8*6),43),cmp(10*2.54**2,65),cmp(18+81,99),
    cmp(Math.abs(2/3-1),0.3),cmp(2*m-1,-7),cmp(diamond(2,5),diamond(5,2)),
    cmp(11*(245-2)/990,2.71),2,cmp(5**2-1**2,23),cmp(2*30,30+30),
    cmp(u(4)+u(5),u(6)+u(7)+1),3,3,0,cmp(Math.PI*(12/2*2/3)**2,16*Math.PI+1),
    cmp(8*3/2,3*4)];
  for(let i=2;i<=10;i++){
    assert((1/i)**(2+1/i)<(1/i)**2);
    assert.equal((factorial(i+1)-factorial(i))/factorial(i-1),i*i);
    assert((-i-2)**2>(-i+2)**2);
  }
  assert.notEqual(cmp(Math.abs(-4+6),3),cmp(Math.abs(-1+9),3));
  assert.notEqual(cmp(7/3,3),cmp(11/3,3));
  assert.notEqual(cmp(9,1),cmp(1,9));
  assert.equal(cmp(Math.abs(4/3-1),0.3),0);
  for(const lang of ['ky','ru']){
    const pool=new Map(teacherRows(null,lang).map(r=>[r.canonicalId,r]));
    expected.forEach((answer,i)=>{
      const q=pool.get('ort26-quant-'+(491+i));
      assert.equal(q.answer,answer,q.id);
    });
  }
});
