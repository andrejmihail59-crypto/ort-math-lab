'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const window={ORT_BANK_V7:[],ORT_RU72:[]};
vm.runInNewContext(fs.readFileSync(require.resolve('../ort26'),'utf8'),{window});

// Second pass, remaining 45 math IDs. Values calculated independently of
// the stored index. Compare exact integers when possible, including #6.
const compare=(a,b)=>a>b?0:a<b?1:2;
const indeterminate=(...pairs)=>{
  assert(new Set(pairs.map(p=>compare(...p))).size>1);
  return 3;
};
const comparisons=new Map([
  [6,compare(7*20*3,12*7*5)],
  [7,indeterminate(...[[-2,1],[-1,2]].map(([a,b])=>[a**3*b,a*b**3]))],
  [9,compare(60/2,60)],
  [10,compare(Math.log2(32/4),Math.sqrt(10))],
  [11,compare(Math.sqrt(9+16),Math.sqrt(9)+Math.sqrt(16))],
  [13,compare(-3*(7-5+6)/(2-4),11)],
  [17,compare(1/25,.2)],
  [19,indeterminate(...[4+3,4-3].map(x=>[Math.abs(x),4]))],
  [20,compare(1,-1)], // n(n+1) even, 2n-1 odd
  [21,compare(Math.sqrt(3*12)+Math.sqrt(3*9),12)],
  [22,compare(125*80,100*100)],
  [26,0], // r=a>0 and two intersections require r²-b²>0
  [28,compare(Math.hypot(8,6)*5,8*6)],
  [29,indeterminate(...[-1,1].map(r=>[2*r,r]))]
]);
const count=Array.from({length:45},(_,i)=>10+2*i).filter(n=>n%10+Math.trunc(n/10)===11).length;
const results=new Map([
  [32,10+20],[34,100-15-10-20-10-20-5],[37,54/(9-6)-12],[38,count],
  [39,'1/8'], // (15-12)/24
  [40,4*Math.hypot(8,15)],[42,(180-110)/2+'°'],[43,Math.sqrt(7.2/.05)],
  [45,4**2-2**2],[46,2*(3+4)*Math.sqrt(48/3)],[48,18*4/3*5/3],
  [49,'a²+bc'], // a,b,c all odd
  [50,Math.cbrt(125)+6-2],[51,9], // equal sides of nine violate 2*9>20
  [54,75],[56,(100-36)/4],[60,'3√3'],[61,(7**2-29)/2],
  [62,Math.sqrt(1+15+9)-1],[68,2+((9-9/9)/2)**2],[71,8+9*(23-8)/5],
  [76,Math.floor(300/(18*24/6))],[79,400-400*15/24],[80,82*10/(6+35)],
  [88,'5/12'],[89,'−3/4'],[90,Math.sqrt(2**3+1)],[91,(100-36)+'π'],
  [94,360/(180/9)],[96,(17+21-24)/2],[100,(14-2)/2]
]);
test('31 · independent bilingual keys and geometry for the second math review',()=>{
  assert.equal(comparisons.size+results.size,45);
  for(const rows of [window.ORT_BANK_V7,window.ORT_RU72]){
    for(const [n,value] of [...comparisons,...results]){
      const id='ort26-math-'+String(n).padStart(3,'0');
      const row=rows.find(q=>q.canonicalId===id);
      if(comparisons.has(n))assert.equal(row.answer,value,id);
      else{
        assert.equal(row.options.filter(s=>s===String(value)).length,1,id);
        assert.equal(row.options[row.answer],String(value),id);
      }
      if(n===28)assert.match(row.figure,/<text x="178" y="72">F<\/text>/);
    }
  }
});

test('31 · first 16 pending comparisons and problems through quant-034',()=>{
  const keys=new Map([
    [1,compare(18/3+2*4,2*(9-3))],[3,compare(-1/4,1/4)],
    [4,compare(40*6-(4*30+40/2),100)],[6,compare(4*100+5,.0405*10000)],
    [7,compare(-5+5,5)],[8,compare((-8+2)/2,-2)],
    [11,compare(Math.hypot(2,1),2)],[15,0], // difference 4xy>0
    [17,compare(-99+101,0)],[18,compare(9*14,25*5)],
    [19,compare(25*14,36*10)],[20,compare(3*3-5*2,-1)],
    [22,compare(2/3,2)],[27,indeterminate([-3,-8],[-9,-8])],
    [29,compare([2,4,7,16,40-29].sort((a,b)=>a-b)[2],8)]
  ]);
  for(const rows of [window.ORT_BANK_V7,window.ORT_RU72]){
    const get=n=>rows.find(r=>r.canonicalId==='ort26-quant-'+String(n).padStart(3,'0'));
    for(const [n,key] of keys)assert.equal(get(n).answer,key,'quant '+n);
    const b=get(34);
    assert.deepEqual(Array.from(b.options).filter(x=>-2*(3-Number(x.replace('−','-')))-8===0),[b.options[b.answer]]);
    const rays=[...get(4).figure.matchAll(/M135 79L([\d.]+) ([\d.]+)/g)];
    const angles=rays.map(([,x,y])=>(360+Math.atan2(x-135,79-y)*180/Math.PI)%360);
    assert.equal(angles.length,2);
    for(const [i,expected] of [240,140].entries())assert(Math.abs(angles[i]-expected)<.02);
  }
});

test('31 · digit reversal replaces duplicate digit-sum enumeration without deleting the original',()=>{
  const core=require('../bank_core');
  const matches=Array.from({length:45},(_,i)=>10+2*i).filter(n=>Number(String(n).split('').reverse().join(''))-n===27);
  assert.deepEqual(matches,[14,36,58]);
  for(const rows of [window.ORT_BANK_V7,window.ORT_RU72]){
    const get=id=>rows.find(r=>r.canonicalId==='ort26-'+id);
    const old=get('quant-049'), replacement=get('repair-008');
    assert.equal(core.eligible(old),false);
    assert.equal(core.eligible(replacement),true);
    assert.equal(replacement.options[replacement.answer],String(matches.length));
    for(const [n,answer] of [[36,55-35],[38,'x³'],[39,'b²−a'],[40,2+4],[41,360/60],[42,'2n−1'],[47,'24/t−2'],[48,124/2+'°'],[49,3],[50,'−1'],[53,12*4/2]]){
      const q=get('quant-0'+n);
      assert.equal(q.options[q.answer],String(answer),q.id);
    }
  }
});

test('31 · independent witnesses and construction lengths through quant-068',()=>{
  for(const rows of [window.ORT_BANK_V7,window.ORT_RU72]){
    const q=n=>rows.find(r=>r.canonicalId==='ort26-quant-0'+n);
    const chosen=n=>q(n).options[q(n).answer];
    assert.equal(chosen(55),'3/8');
    assert.equal(chosen(56),32*2+'°');
    assert.equal(q(57).answer,(1+27-6)%7);
    assert.equal(q(58).answer,compare(-1*(1+1),0));
    assert.equal(q(60).answer,indeterminate([-1,-1],[-1,1]));
    assert.equal(q(61).answer,compare(Math.hypot(35,84),182-91));
    assert.equal(q(65).answer,compare(-1/2,-1/4));
    assert.equal(q(67).answer,compare(1-2*(-1),1-1));
    assert.equal(q(68).answer,compare(2-(-3+1)**2,2-(1+1)**2));
    const [cx,dx,dy]=q(56).figure.match(/M26 126H([\d.]+)L([\d.]+) ([\d.]+)Z/).slice(1).map(Number);
    assert(Math.abs(Math.hypot(dx-126,126-dy)-100)<.01);
    assert(Math.abs(Math.hypot(dx-cx,126-dy)-(cx-126))<.01);
  }
});

test('31 · angles, powers, graph intersections and speed through quant-100',()=>{
  for(const rows of [window.ORT_BANK_V7,window.ORT_RU72]){
    const q=n=>rows.find(r=>r.canonicalId==='ort26-quant-'+String(n).padStart(3,'0'));
    assert.equal(q(75).answer,compare((180-116)/2,32));
    assert.equal(q(77).answer,compare(Math.cbrt(-8),Math.cbrt(-5)));
    assert.equal(q(84).answer,compare(12/15,.8));
    assert.equal(q(85).answer,compare((51/50)**-3,(50/51)**2));
    const chosen=n=>q(n).options[q(n).answer];
    assert.equal(+chosen(94),66/(4+7));
    const A=t=>t<=10?.4*t:t<=15?4:4+.4*(t-15),B=t=>14-.4*t;
    const times=Array.from({length:31},(_,i)=>i);
    assert.deepEqual(times.filter(t=>A(t)===B(t)),[+chosen(95)]);
    assert.equal(B(0)-B(+chosen(97)),6);
    const x=+q(100).figure.match(/M110 8L([\d.]+) 149/)[1];
    assert(Math.abs(Math.atan2(141,x-110)*180/Math.PI-72)<.001);
    assert.equal(+chosen(100),(180-72)/3);
  }
});

test('31 · parity, tariffs, midpoint and triangle boundaries through quant-116',()=>{
  for(const rows of [window.ORT_BANK_V7,window.ORT_RU72]){
    const q=n=>rows.find(r=>r.canonicalId==='ort26-quant-'+n);
    const domain=Array.from({length:8},(_,i)=>i-3);
    const cubeRoot=(Math.sqrt(9)**3+1)/2;
    for(const [n,expected] of [[102,'mn'],[107,12*(9-4)],[108,Math.round(Math.log(162/2)/Math.log(3))],
        [110,4000*.015+10],[111,2*(3+1)-(-2+5)],[112,cubeRoot],[114,domain.filter(x=>x*x<5).length+'/8'],
        [115,14-9+1],[116,'c>12']]){
      assert.equal(q(n).options[q(n).answer],String(expected),String(n));
    }
    const points=[...q(111).figure.matchAll(/<circle cx="(\d+)" cy="(\d+)"/g)];
    for(const axis of [1,2])assert.equal(2*points[1][axis],+points[0][axis]+Number(points[2][axis]));
  }
});

test('31 · graph interpretation, tick marks, signs and strict inequalities through quant-232',()=>{
  const core=require('../bank_core');
  const keys=new Map([
    [120,indeterminate([1,2],[3,2])],[122,1],[125,compare(90-42,48)],[126,compare((5+2)/(5-2),7/3)],
    [132,compare(3*5,2*8)],[136,compare(-2,-1)],[138,0],[139,1],[141,compare(12*14,9*19)],
    [143,indeterminate([60,60],[80,60])],[146,compare(11*12,12*13-25)],
    [178,compare(-4,0)],[180,0],[181,compare(2*9,20)],[182,indeterminate([2,1],[2,3])],
    [183,compare(70+15-5,16*5)],[188,compare(4*2,9)],[190,1],[191,indeterminate([2,3],[4,3])],
    [196,compare((3+5)/5,1.6)],[199,compare(1+(4-1)*2**4,48)],[200,compare(5,7)],
    [201,compare((48/16)**2,9)],[202,compare(108/2,50)],[204,compare(2*9,18)],
    [205,indeterminate([47/61,61/126],[47/141,61/46])],
    [213,compare(3*4,13)],[217,compare((5+1)/2,3)],[218,compare(90-45/2,65)],
    [220,compare(2*(36-4*3),45)],[223,compare(3*(90-48),180-48)],[225,compare(144-36,36*3)],
    [226,compare(5*5,4*6)],[227,1],[228,indeterminate([2,0],[-2,0])],[229,0],
    [231,compare((-2+4)/2,-1+6)],[232,compare(3-4,-1)]
  ]);
  for(const rows of [window.ORT_BANK_V7,window.ORT_RU72]){
    const get=n=>rows.find(q=>q.canonicalId==='ort26-quant-'+n);
    for(const [n,key] of keys)assert.equal(get(n).answer,key,'quant '+n);
    for(const [n,v] of [[155,'3/2'],[157,6],[158,10-6],[163,36/2-11],[167,3*14/2],[175,5*(10/5)**2]]){
      assert.equal(get(n).options[get(n).answer],String(v),String(n));
    }
    assert.match(get(157).figure,/басып өткөн жол|Пройденный лодкой путь/);
    assert.equal(get(157).figure,get(158).figure);
    const ticks=[...get(202).figure.matchAll(/M([\d.]+) ([\d.]+)L([\d.]+) ([\d.]+)/g)].slice(1);
    assert.equal(ticks.length,2);
    for(const [i,tick] of ticks.entries()){
      const [x,y,u,v]=tick.slice(1).map(Number);
      assert.equal((x+u)/2,((i?215:55)+135)/2);
      assert(Math.abs((y+v)/2-(132+21.89)/2)<.01);
      assert(Math.abs((u-x)*(i?-80:80)+(v-y)*(21.89-132))<3);
    }
    assert.equal(core.eligible(get(229)),false);
    const replacement=rows.find(q=>q.canonicalId==='ort26-repair-009');
    assert(core.eligible(replacement));
    // x² + y² − |x² − y²| = 2 min(x², y²) > 0 for nonzero x and y.
    for(const x of [-8,-1,-.25,4.25,5,12]){
      const y=4-x;
      assert(x*y<0);
      assert.equal(compare(x*x+y*y,4*Math.abs(x-y)),replacement.answer);
      assert.equal(x*x+y*y-4*Math.abs(x-y),2*Math.min(x*x,y*y));
    }
  }
});

test('31 · independent keys for diagrams, identities and counting through quant-270',()=>{
  const angles=n=>n+'°';
  const digits=Array.from({length:450},(_,i)=>100+i*2).filter(n=>String(n).split('').reduce((a,b)=>a+Number(b),0)===5);
  const meanX=50-(2+9+13+16);
  const cases=[
    [233,compare(49*2,11*9)],[234,1],[235,compare(2*Math.PI*6/6,6.3)],
    [236,compare([2,9,13,16,meanX].sort((a,b)=>a-b)[2],meanX)],
    [237,compare(8**2*1.5,100)],[265,compare(19*100,158*12)],
    [266,1],[268,2],[270,indeterminate([-5+2,0],[-2+5,0])],[759,compare(7,8)]
  ];
  const values=[
    [238,(123-43)/2],[240,angles(180-2*65)],[245,100*(6-1.5)/6],[246,10*(18-10)/2],
    [247,'1/5'],[248,27/3],[249,'−1'],[250,17-11],[251,'b²−a'],[253,angles(128/2)],
    [254,24-180/10],[257,(6**2+8**2)/4],[260,(-2-3)**2+1],[261,digits.length],
    [262,2*3*2],[264,60+45-(100-15)]
  ];
  assert.equal(cases.length+values.length,26);
  for(const rows of [window.ORT_BANK_V7,window.ORT_RU72]){
    const q=n=>rows.find(q=>q.canonicalId==='ort26-quant-'+n);
    for(const [n,key] of cases)assert.equal(q(n).answer,key,'quant '+n);
    for(const [n,v] of values){
      assert.equal(q(n).options[q(n).answer],String(v),String(n));
      assert.equal(q(n).options.filter(x=>x===String(v)).length,1);
    }
    assert.equal(q(260).question.split('\n').length,2);
    assert.match(q(237).figure,/<text x="83" y="94">B</);
  }
});

test('31 · independent medians and adjacent-coin reachability, both editions',()=>{
  const core=require('../bank_core');
  const sum=list=>list.reduce((s,n)=>s+n,0);
  const medians=new Set(),gaps=new Set();
  for(let a=1;a<22;a++)for(let b=a+1;b<22;b++)for(let c=b+1;c<22;c++)for(let d=c+1;d<22;d++){
    const e=50-sum([a,b,c,d]);
    if(d<e&&e<22)medians.add(compare((c+d)/2,12));
  }
  assert(medians.size>1);
  for(let x=2;x<8;x++)for(let y=9;y<16;y++)if(sum([1,x,8,y,16])===45)gaps.add(y-x);
  assert.deepEqual([...gaps],[10,8,6]);
  let states=new Set([511]);
  for(let i=0;i<3;i++)states=new Set([...states].flatMap(bits=>Array.from({length:8},(_,j)=>bits^(3<<j))));
  const heads=new Set([...states].map(bits=>bits.toString(2).replaceAll('0','').length));
  assert.deepEqual([...heads].sort(),[3,5,7]);
  for(const rows of [window.ORT_BANK_V7,window.ORT_RU72]){
    const q=s=>rows.find(r=>r.canonicalId==='ort26-'+s);
    for(const id of ['quant-236','quant-251','quant-759'])assert(!core.eligible(q(id)));
    for(const id of ['repair-010','repair-011','repair-012'])assert(core.eligible(q(id)));
    assert.equal(q('repair-010').answer,3);
    const coins=q('repair-011');
    assert.deepEqual(Array.from(coins.options).filter(n=>heads.has(+n)),[coins.options[coins.answer]]);
    assert.equal(q('repair-012').answer,compare(Math.min(...gaps),5));
  }
});

test('31 · graph scales, short proofs and bilingual multiline formulas',()=>{
  const core=require('../bank_core');
  const comparisons=new Map([
    [273,compare(3-3/2,1)],[274,compare(Math.log2(8**3)-1,8)],[275,compare(8-3,2+3)],
    [278,compare(4+5,2+8)],[279,compare(11*9,16*6)],[280,compare(9*8,6*5*4)],
    [284,compare(3-2*4,-5)],[286,compare(Math.hypot(221-37,132-100)/20,12)],
    [288,compare((7-1)*(7-2)/2,14)],[289,indeterminate([2,-1],[-1,2])],[326,compare(6,11/2)]
  ]);
  const f=x=>Math.sqrt(x+1),g=x=>12/x;
  const results=new Map([
    [295,(2**7+2**6)/16],[296,(13-7)/3],[297,4*3],[299,15+7+4],[300,'4/3'],[309,'mn(m+n)'],
    [311,'b<a<c'],[313,'0,37'],[315,36*120/360+'π'],[321,36*5/90+'n'],[322,23+2*5],
    [449,'13/3'],[660,f(g(4))+g(f(8))],[664,'1/3'],[702,(8+2-6)/4],[713,12/6],[728,30*5],
    [762,-3*2],[774,19-17],[784,2*2-1-(3*(-1)+2)],[820,(7+11+4)/2],[835,'1,5']
  ]);
  assert.equal(comparisons.size+results.size,33);
  for(const rows of [window.ORT_BANK_V7,window.ORT_RU72]){
    const q=n=>rows.find(r=>r.canonicalId==='ort26-quant-'+n);
    for(const [n,key] of comparisons)assert.equal(q(n).answer,key,String(n));
    for(const [n,value] of results)assert.equal(q(n).options[q(n).answer],String(value).replace(/^-/,"−"),String(n));
    for(const n of [300,449,660,664,702,713,728,762,774,784,820,835])assert(q(n).question.includes('\n'),n);
    assert.match(q(300).question,/equiv/);
    assert.match(q(322).figure,/M30 135L86 19.9H166L222 135Z/);
    assert(Math.abs((2*Math.hypot(56,115.1)+112)/16-23)<.001);
    for(const n of [309,774,835])assert(!core.eligible(q(n)));
    const answer=n=>{
      const r=rows.find(r=>r.canonicalId==='ort26-repair-0'+n);
      assert(core.eligible(r));
      return Number(r.options[r.answer].replace('−','-'));
    };
    const played=Array(7).fill(2);
    for(const [a,b] of [[1,3],[2,7]]){played[a-1]++;played[b-1]++}
    assert.deepEqual(played,[3,3,3,2,2,2,answer(13)]);
    assert.equal(answer(14),(3*13-1)/2);
    const roots=Array.from({length:21},(_,i)=>i-10).filter(t=>3-2*Math.abs(t+1)===-5);
    assert.deepEqual(roots,[-5,3]);
    assert.equal(answer(15),roots.reduce((a,b)=>a+b));
  }
});

test('31I · check both keys and construction data on comparisons 329–353 and problems 355–367',()=>{
  const comparisons=new Map([
    [329,compare(120**2-160**2,120**2-160**2)],
    [331,0], // strict interval (2,7) lies entirely above 2
    [334,0], // multiply through by uv: the difference is (v-u)^2
    [335,compare(3*(-4),-10)],[338,compare(49,48)],
    [339,1], // two intersections with Oy require b²−a² > 0
    [340,compare(17*16,15*18)],[342,compare(63*65,117*35)],
    [343,compare(3**7,3**8)],[345,1], // c>0 and slope at 0 negative
    [348,indeterminate([1,1],[1/2,1/5])],[349,compare(2*10,4*5)],
    [352,compare(17*15,16**2)],[353,compare(120*48*6,360*96)]
  ]);
  const integers=Array.from({length:9},(_,i)=>i-4).filter(n=>n!==-4);
  const values=new Map([[355,(18-12*2/3)/2],[356,6/(3-1)],
    [357,integers.reduce((s,n)=>s+n,0)],[367,String(3*250/1000).replace('.',',')+'a']]);
  for(const rows of [window.ORT_BANK_V7,window.ORT_RU72]){
    const q=n=>rows.find(r=>r.canonicalId==='ort26-quant-'+n);
    for(const [n,k] of comparisons)assert.equal(q(n).answer,k,String(n));
    for(const [n,v] of values)assert.equal(q(n).options[q(n).answer],String(v),String(n));
    assert.match(q(329).figure,/M35 128H235L163 32ZM35 128L107 32L235 128/);
    assert.equal(72*128,96**2);
    assert.match(q(339).figure,/cx="136" cy="76" r="50"/);
    assert.match(q(339).figure,/M37 126H229.*M106 149V10/);
    assert.match(q(342).figure,/M45 129L225 29M108 29V129M45 94H225/);
    assert.match(q(345).figure,/M47.5 136.375Q115 -86.375 182.5 136.375/);
    assert.match(q(353).figure,/y="115">120°/);
    assert.doesNotMatch(q(353).figure,/M70 124A/);
    assert.match(q(357).figure,/M11 85H31M39 85H258/);
    assert.equal((227-135)/(155-135),4.6);
  }
});

test('31J · integer shares, coordinates, signs and changing order, including two related diagrams',()=>{
  const star=(a,b)=>2*b-a;
  const cmp=new Map([
    [386,compare(480/16,480/15)],[387,compare(2**6*9**3,3**6*4**3)],
    [391,0], // reciprocals with positive denominators differing by 2n
    [392,compare(2*Math.hypot(84,45),Math.hypot(168,90))],
    [393,compare(2**2+1,5)],[395,1], // c(a−b)<0
    [397,0], // b(a+1)−a(b+1) = b−a > 0
    [398,1], // x²−y² = (x−y)(x+y) < 0 in II
    [404,indeterminate([-1,1],[1,-1])],
    [407,indeterminate([1,.5+.25],[1,.8+.64])],
    [408,indeterminate([210+159,108+159],[108+159,210+159])],
    [409,1], // ad < bd < bc
    [625,compare((-5+3+1+9)/2,4)],[903,compare((180-(180-120))/2,60)]
  ]);
  for(const rows of [window.ORT_BANK_V7,window.ORT_RU72]){
    const q=n=>rows.find(r=>r.canonicalId==='ort26-quant-'+n);
    for(const [n,k] of cmp)assert.equal(q(n).answer,k,String(n));
    const correct=(n,match)=>assert.deepEqual(Array.from(q(n).options).filter(match),[q(n).options[q(n).answer]]);
    correct(372,s=>{
      const [a,b]=s.split(':').map(Number);
      return !Array.from({length:16},(_,i)=>i).some(i=>b*i===a*(15-i));
    });
    correct(380,s=>s===((2**2+6**2)/4)+'π');
    correct(381,s=>star(star(Number(s.replace('−','-')),3),5)===2);
    correct(384,s=>s==='('+[-1,1,-1].map((v,i)=>(v+[3,5,3][i])/2).join(';')+')');
    assert.match(q(380).figure,/r="63.24555"/);
    assert(Math.abs(Math.hypot(60,20)-63.24555)<.00001);
    assert.match(q(384).figure,/M69 136L200 18/);
    assert.match(q(395).figure,/M50 76v12M95 76v12M135 76v12M213 76v12/);
    assert.match(q(398).figure,/cx="100" cy="44"/);
    assert.match(q(408).figure,/M30 130L88 26H196L240 130ZM59 78H218/);
    assert.match(q(903).figure,/M118.546 69.5A19 19 0 0 1 151.454 69.5/);
    assert(Math.abs(Math.atan2(100,221.603-48.397)-Math.PI/6)<.00001);
  }
});

test('31K · check 17 existing bilingual keys and independently enumerate both new remainder problems',()=>{
  const core=require('../bank_core');
  const pairs=[];
  for(let a=1;a<=6;a++)for(let b=1;b<=6;b++)if(a+b===8)pairs.push(a*b);
  const sums=n=>Array.from({length:9},(_,i)=>3**(n+i)%8).reduce((s,v)=>s+v);
  assert.deepEqual([sums(1),sums(2)],[19,17]);
  const comparisons=new Map([
    [411,1],[413,compare(2*3,3*2)],[414,compare((479001600-39916800)/3628800,121)],
    [435,indeterminate([.5,.5],[10,6])],[437,compare(Math.sqrt(2*50),10)],
    [440,indeterminate([-1,-1.5],[-3,-1.25])],[441,compare(50-19,31)],
    [444,2],[907,compare(7n**2026n%10n,7n**2027n%10n)]
  ]);
  for(const x of [2,3])assert.equal(x**3-5*x**2+7*x,x);
  const keys=new Map([
    [418,String(Math.sqrt(9*16))],[422,'144'],[423,String(Math.hypot(2*1+1,2*3-2))],
    [426,String(7n**2027n%10n)],[433,String((17*12+19-10)/12).replace('.',',')],
    [434,pairs.filter(p=>p===15).length+'/'+pairs.length],[447,(12**2-8**2-4**2)/8+'π'],
    [448,'08:'+Array.from({length:60},(_,i)=>i).find(m=>m%12===0&&m>=6&&(m-6)%18===0)]
  ]);
  for(const rows of [window.ORT_BANK_V7,window.ORT_RU72]){
    const q=n=>rows.find(r=>r.canonicalId==='ort26-quant-'+n);
    for(const [n,k] of comparisons)assert.equal(q(n).answer,k,String(n));
    for(const [n,v] of keys)assert.equal(q(n).options[q(n).answer],v,String(n));
    assert.deepEqual(Array.from(q(422).options,Number).filter(n=>(5*n/8-6)*5===(3*n/8+6)*7),[144]);
    assert.match(q(413).figure,/M76.5 63.5L194 115/);
    assert.match(q(418).figure,/M35 122H235L107 26ZM107 26V122/);
    assert.match(q(423).figure,/M81 85L129 61/);
    assert.match(q(447).figure,/A72 72 0 0 0 99 129 A36 36/);
    for(const n of [426,907])assert(!core.eligible(q(n)));
    const [a,b]=[16,17].map(n=>rows.find(r=>r.canonicalId==='ort26-repair-0'+n));
    assert(core.eligible(a)&&core.eligible(b));
    const remainders=Array.from({length:6},(_,i)=>Number('4'.repeat(i+1))%7);
    assert.deepEqual(remainders,[4,2,3,6,1,0]);
    assert.equal(+a.options[a.answer],remainders.indexOf(0)+1);
    assert.equal(b.answer,indeterminate([sums(1),18],[sums(2),18]));
  }
});

test('31L · line breaks preserve each comparison and the operator before its second term',()=>{
  const original=new Map([
    [682,String.raw`\frac1n-\frac1{n+1}+\frac1{n+1}-\frac1{n+2}`],
    [690,'(-a+2b)^2-(a+2b)^2'],
    [738,String.raw`\sqrt{11+2\sqrt{10}}\cdot\sqrt{11-2\sqrt{10}}`],
    [744,String.raw`\lvert3\sqrt{3}-2\sqrt{7}\rvert+3\sqrt{3}`],
    [1031,'(m+n)^2+(m-n)^2']
  ]);
  for(const rows of [window.ORT_BANK_V7,window.ORT_RU72]){
    const q=n=>rows.find(r=>r.canonicalId==='ort26-quant-'+n);
    for(const [n,formula] of original){
      const parts=q(n).columns[0].split(' ');
      assert.equal(parts.length,2);
      assert.equal(parts.map(x=>x.slice(2,-2)).join(''),formula);
    }
    assert.equal(q(140).answer,compare((6*3+11*2)/5,8));
    assert.equal(q(682).answer,2); // common numerator (n+2)−n
    assert.equal(q(690).answer,2); // (-2a)(4b)
    assert.equal(q(738).answer,compare(11**2-4*10,9**2));
    assert(3**2*3<2**2*7);
    assert.equal(q(744).answer,2);
    assert.equal(q(1031).answer,0); // difference 2(m-n)^2, m != n
  }
});
