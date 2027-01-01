'use strict';
const assert=require('node:assert/strict'),test=require('node:test');
const {teacherRows}=require('../managed-question-bank17-server');
const {testConflicts}=require('../question-selection19');
const registry=require('node:fs').readFileSync(require.resolve('../docs/bank33.csv'),'utf8')
  .trim().split(/\r?\n/).slice(1).map(line=>line.split(','));
const compare=(a,b)=>a===b?2:a>b?0:1;
const star=(a,b)=>(a-b)*(a+2*b);
const fact=n=>n<2?1:n*fact(n-1);
const keys=[
  compare(49*100,273*18),compare((15-6)*2/3,15*2/3-6),compare(42/7,42*0.14),
  compare((158-18)*(126-34)/2,(228-158)*(126-34)),compare(36-12+1,25),
  compare((-2+3)**2,(-2-3)**2),compare((4*13+9+17)/6,13),compare(2.5-4,-10),
  compare((4-1)*2+0.001,6),compare(Math.log(2**11/8)/Math.log(4),5),
  compare((15-8)*10,3*24),compare(5**12,25**5*5),compare(star(4,1),star(1,4)),
  compare(2*(4+3)/(6-5)-5,9),compare(2/3,(1/2+1/3)**2),
  compare((fact(8)-fact(7))/fact(6),fact(5)/fact(2)),3,
  compare(180-2*30,115),compare(20*0.75,120*0.12),compare(2*(18-7)-3*7,2),
  compare((-2/3)**5,-((-2/3)**6)),compare(34/2-0.01,17),compare(-3/6,-4/9),
  compare((4+1)*(4+2)/2,15),0,3,compare(360-(360-120),120),3,
  compare(Math.hypot(1,0.5,0.5),Math.SQRT2),compare(-Math.sqrt(19+6),-5)
];
test('33 · no reused source slots, missing translations or suppressed new items',()=>{
  const slots=new Set(),ids=new Set();
  for(const [pdf,page,sec,num,id,prior,status] of registry){
    slots.add([pdf,page,sec,num].join('/'));ids.add(id);
    assert.notEqual(id,prior);assert.equal(status,'author-checked');
  }
  assert.equal(slots.size,registry.length);assert.equal(ids.size,registry.length);
  for(const lang of ['ky','ru']){
    const pool=new Map(teacherRows(null,lang).map(q=>[q.canonicalId,q]));
    for(const [,,sec,num,id,prior] of registry){
      const q=pool.get(id);
      assert(q,id);assert.equal(q.sec,sec);assert(q.explanation.length>=40,id);
      if(sec==='E'||sec==='B')assert(testConflicts(q,[pool.get(prior)]),prior);
      if(!id.startsWith('ort26-summit-'))continue;
      assert.equal(q.answer,keys[+num-1],id);assert.equal(q.columns.length,2);
      assert(testConflicts(q,[pool.get(prior)]),prior);
      if(+num===18){
        assert.match(q.figure,/M45 26H225V129.923/);
        assert(Math.abs(180*Math.tan(Math.PI/6)-103.923)<0.001);
      }
      if(+num===24)assert.match(q.figure,/M72 76L168 28V108Z/);
      if(+num===27){
        const polar=angle=>[130+60*Math.cos(angle*Math.PI/180),79+60*Math.sin(angle*Math.PI/180)];
        for(const angle of [160,280,40])assert(q.figure.includes(polar(angle).map(n=>n.toFixed(2)).join(' ')));
      }
      if(+num===29)assert(q.figure.includes('L'+(62+203)/2+' '+(58+22)/2));
      if(+num===4)assert.match(q.figure,/M18 126L171 34H241L228 126ZM158 126/);
      if(+num===6)assert.match(q.figure,/M57 68V80M131 68V80M191 68V80/);
      if(+num===9){
        assert.match(q.figure,/M14 28L248 145/);assert.match(q.figure,/cx="198" cy="100"/);
        for(const [u,v] of [[14,28],[248,145]])assert.equal((120-v)/20,4-(u-38)/40);
        assert((120-100)/20>4-(198-38)/40);
      }
    }
  }
  const seq=[1,3];
  while(seq.length<6)seq.push(seq.at(-2)+seq.at(-1));
  assert.deepEqual([seq[3],seq[5]],[7,18]);
  for(const ac of [13.5,15])assert(ac*ac>12**2+5**2&&ac<12+5);
  for(const m of [-2,0])assert(Math.abs(m)===-m);
  for(let p=-12;p<=12;p++)for(let q=-12;q<=12;q++)if(p+q<0&&p*p<q*q)assert(p>q);
  assert.notEqual(compare((4-2)*2.2,5),compare((5-2)*3,5));
});

test('33 · three consecutive full verbal sections keep 20 analogies then 10 completions per language',()=>{
  const {verbal,canonical}=require('../question-selection19');
  for(const language of ['ky','ru']){
    const pool=teacherRows(null,language).filter(q=>q.sec==='C');
    const seen=new Set();
    for(let i=0;i<3;i++){
      const rows=verbal(pool,30,{full:true,section:'C',seen:[...seen],language});
      assert.equal(rows.length,30);
      for(const [position,row] of rows.entries()){
        const completion=row.kind==='completion'||/^(complete|contrast|cause)/.test(row.topicId);
        assert.equal(completion,position>=20,row.id);
        assert(!seen.has(canonical(row)),row.id);
        seen.add(canonical(row));
      }
    }
  }
});

test('33 · independently solve 01-2 B, validate the chart scales and projected angles',()=>{
  const orderedPairs=Array.from({length:5},(_,i)=>[0,1,2,3,4].filter(j=>j!==i)).flat();
  const solutions=[];
  for(let x=-20;x<=20;x++)for(let y=-20;y<=20;y++)if(3*x-2*y===16&&2*x-3*y===9)solutions.push(x+y);
  assert.deepEqual(solutions,[7]);
  const speeds=[12-3,12+3];
  const lengths=Array.from({length:99},(_,i)=>i+1).filter(d=>d/speeds[0]+d/speeds[1]===8);
  assert.deepEqual(lengths,[45]);
  const products=Array.from({length:4},(_,i)=>(2*i+2)*(18-2*i));
  const expected=[(3**8-3**6)/3**5,solutions[0],orderedPairs.length,(60+40)+'°',10+5+15,
    'x²/4−3xy+9y²','12n+33',2*8+Math.round(16*Math.sin(Math.PI/6)),lengths[0],
    54*(100-50-30)/30,Math.round(331-0.6*18),14*(2*2-1),'−'+16**3+'/'+15**3,Math.max(...products)];
  for(const [x,y] of [[2,3],[-1,4],[7,-1]])assert.equal((x/2-3*y)**2,x*x/4-3*x*y+9*y*y);
  for(const n of [1,2,10])assert.equal(45+12*(n-1),12*n+33);
  assert(Math.abs((-4/5)**3/(4/3)**-3+4096/3375)<1e-12);
  for(const lang of ['ky','ru']){
    const all=new Map(teacherRows(null,lang).map(r=>[r.canonicalId,r]));
    const q=i=>all.get('ort26-ridge-'+String(i).padStart(3,'0'));
    expected.forEach((value,i)=>{
      const row=q(i+31);
      assert.equal(row.options.length,5);
      assert.equal(row.options[row.answer],String(value),row.id);
    });
    const degrees=(dy,dx)=>Math.atan2(dy,dx)*180/Math.PI;
    assert.match(q(34).figure,/213.593L101.575 31L85 125/);
    assert(Math.abs(degrees(94,101.575-85)-80)<.01);
    assert(Math.abs(degrees(94,213.593-101.575)-40)<.01);
    const bars=[...q(35).figure.matchAll(/M48 (\d+)H(\d+)V\d+H48/g)].map(m=>(+m[2]-48)/9);
    assert.deepEqual(bars,[12,5,15,10,8]);
    assert.match(q(38).figure,/H216.277ZM50 126L133.138 78/);
    assert(Math.abs(degrees(96,166.277)-30)<.001);
    assert.match(q(40).figure,/L113.987 143.672/);
    assert(Math.abs(degrees(143.672-79,113.987-135)-360*.3)<.001);
    assert(q(42).figure.includes('L'+(76+244)/2+' 38'));
  }
});
