'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {recipes,prepare}=require('../qr25-server'),bank=require('../bank-server');
const math=bank.topics.filter(t=>['A','B'].includes(t.sec)&&t.id!=='logic');
const range=(lo,hi)=>Array.from({length:hi-lo+1},(_,i)=>lo+i);
function oracle(n){
  const b=2+n%4,k=2*n+1,c=n+b,a=5*n+6;
  const items=range(-100,100),ints=f=>items.filter(f).length;
  const p=[k,n-1,n+1,n,0],g=x=>x*x-5*x;
  const pairs=[[n/k,b/(b+5)],[n*n+b,(c-2)**2],[(n+1)**2,n*n+5*b],[4*n,2*Math.PI*b],[k%b,n%3],[g(n),g(-b)],[n,20-c],[Math.abs(b-k),n+4],[-(n**2),-4*k],[8*n,20*b],[k/n,(b+5)/b],[2**n,4**b],[130-a,75],[n+b+k,27],[Math.PI*n*n,k*k]];
  const compare=Object.fromEntries('cmp1 cmp2 cmp3 cmpgeo cmprem cmpfunc cmpstat cmpabs14 cmpineq14 cmppercent14 cmpfrac14 cmppower14 cmptri14 cmpmean14 cmpcircle14'.split(' ').map((key,i)=>[key,pairs[i][0]===pairs[i][1]?2:pairs[i][0]>pairs[i][1]?0:1]));
  return {...compare,signed:-k+b+n,int14:n+k,round:Math.round((100*n+10*b+7)/10)*10,decimal:n*5,
    divis:range(n,3*n).filter(i=>!(i%2)).length,prime:range(0,2).flatMap(()=>range(0,1).flatMap(()=>range(0,n))).length,
    gcd14:range(1,3*n).filter(i=>!(3*n%i||5*n%i)).pop(),lcm14:range(1,6*n).find(i=>!(i%(2*n)||i%(3*n))),
    rem14:k**2%c,fact14:(n+1)*(n+2)/2,mixed14:n+b+1,fracadd14:4+2*b,fracmul14:n*b,ratio:n*7,discount14:n*100,percentup14:50*n+5*n*b,percent:99*n,scale14:b*n*100,mix14:n,age14:n,time14:(n*60+b*10)*60,speed:30*n,work:2*n,
    pow14:2**(b+n)/2**n,root14:n+k,formulas:(10*n+1)**2-(10*n-1)**2,poly:n-b,algebrafrac:(k*k-n*n)/(k-n),
    linear:items.find(x=>b*(x-n)===b*c),systems:items.find(x=>2*x-2*n-b===b),quad:items.filter(x=>x*x-(2*n+b)*x+n*c===0).pop(),
    log:Math.log2(2**n),exponential:items.find(x=>3**(x-n)===3**b),radialeq14:n**2-b,fractioneq14:items.find(x=>n*b/(x-b)===n),
    abs14:n-Math.abs(b-k),abseq14:items.filter(x=>Math.abs(x-n)===b).reduce((x,y)=>x+y),
    linineq14:items.find(x=>-b*x<-n*b),quadineq14:ints(x=>x*x-3*n*x+2*n*n<0),ineqsys14:ints(x=>2*x>=2*n&&x+1<k+1),
    absineq14:ints(x=>Math.abs(x-b)<n),rationalineq14:ints(x=>x!==n&&(x-k)/(x-n)<=0),domain:items.find(x=>b*x>=b*n),
    funvalue14:n*(n+b),slope14:b,arithprog14:n+9*b,geomprog14:n*b*b*b,trig:n,trigeq:range(0,180*n-1).filter(x=>x%180===0).length,
    mean14:k,median14:p.sort((x,y)=>x-y)[2],mode14:n,comb14:n*n-n,prob14:5*n,set:k+c-b,
    angles14:180-a,vertical14:a,parallel14:a,parallel_same14:180-a,triang14:132-a,isosceles14:90-a,similar14:3*c,
    tri_area14:n*b,pythag:Math.hypot(3*n,4*n),incircle193:6*n*n/(6*n),circumcircle193:k,
    square14:n*n,rect14:n*c,parallelogram14:k*b,rhomb14:n*k,trap14:b*(n+1),circlelen14:2*k,circlearea14:n*n,inscribed14:a,
    cube14:n**3,cuboid14:n*b*c,prism14:k*b,pyramid14:n*c,cylinder14:n*n*c,cone14:n*n*b,sphere14:4*(3*n)**3/3,
    spherearea14:k*k,cubearea14:6*k*k,cylarea14:k*b,origin_sym14:-n-k,axis_sym14:k,translation14:c,vector14:3*n};
}
test('QR maths · bilingual keys, domains, coverage and no duplicate prompts',()=>{
  const tables=range(3,14).map(oracle);
  for(const lang of ['ky','ru']){
    const seen=new Set();
    for(const q of recipes(lang)){
      const key=JSON.stringify([q.question,q.columns]);
      assert(!seen.has(key),key);seen.add(key);
      assert.equal(new Set(q.options).size,4);
      assert(q.explanation.length>=10);
      assert.equal(q.sec==='A'?q.answer:Number(q.options[q.answer]),tables[q.id.split('-').pop()-3][q.topicId],q.id);
    }
    for(const t of math)assert(recipes(lang).some(q=>q.tags.includes(t.id)),t.id);
  }
});
test('QR capacity matches draws, counts related topics once, rotates variants and honours difficulty',()=>{
  const pool=(ids,level,params,seen)=>prepare({...bank,forTopic:()=>[]},'ru',ids,level,params,seen);
  const ids=['cube14','volumes','solid'];
  assert.equal(pool(ids,'all',false).count,7);
  const first=pool(ids,'all',true).pick(7);
  assert.equal(new Set(first.map(q=>q.templateFamilyId)).size,7);
  assert(pool(ids,'all',true,first.map(q=>q.id)).pick(7).every(q=>!first.some(old=>old.id===q.id)));
  for(const l of ['Жеңил','Орто','Кыйын']){
    const p=pool(ids,l,true),list=p.pick(p.count);
    assert.equal(new Set(list.map(q=>q.id)).size,p.count);
    assert(list.every(q=>q.level===l));
  }
});

test('advanced items are counted only in their own QR tier and translations are not extra capacity',()=>{
  const item={sec:'B',canonicalId:'bridge',question:'p + q',level:'Өтө кыйын'};
  const fixture={...bank,forTopic:()=>[item,{...item,question:'q + p',level:'advanced'},
    {sec:'B',canonicalId:'other',question:'q / p',level:'Кыйын'}]};
  const expected={'Кыйын':['other'],'Өтө кыйын':['bridge'],all:['bridge','other']};
  for(const [level,ids] of Object.entries(expected)){
    const pool=prepare(fixture,'ky',['example'],level,false);
    assert.equal(pool.count,ids.length);
    assert.deepEqual(pool.pick(pool.count).map(row=>row.canonicalId).sort(),ids);
  }
});
