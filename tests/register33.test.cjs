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
      if(['E','B','C'].includes(sec)){
        const older=['ort26-quant-049','ort26-quant-309','ort26-pair-235','ort26-pair-240'].includes(prior)?require('../bank-server').withheld[lang].find(item=>item.canonicalId===prior):pool.get(prior);
        assert(older,prior);
        if(prior==='ort26-quant-049')assert(testConflicts(q,[pool.get('ort26-repair-008')]));
        else assert(testConflicts(q,[older]),prior);
      }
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

test('33 · 01-2 B 45–60 check parity, enumerate digits, solve and reproject figures',()=>{
  const range=Array.from({length:101},(_,i)=>i);
  const odd=range.map(n=>n-50).filter(n=>n%2);
  const statements=[(m,n)=>m*(n+1),(m,n)=>m*m-n*n,(m,n)=>(m+1)*(n-1)];
  assert.deepEqual(statements.map(f=>odd.every(m=>odd.every(n=>f(m,n)%4===0))),[false,true,true]);
  const ratios=new Set();
  for(let a=1;a<20;a++)for(let b=1;b<20;b++)if(4*a-3*b===b+2*(a+b))ratios.add(b/a);
  assert.deepEqual([...ratios],[1/3]);
  const order=Object.entries({a:Math.sqrt(7)/4,b:2/3,c:Math.sqrt(5)/3}).sort((a,b)=>a[1]-b[1]).map(x=>x[0]).join('<');
  const terms=range.map(x=>123-6*x).filter(v=>v>0);
  const values=[8,11,4,5,12,8,15].sort((a,b)=>a-b);
  const expected=['II,III','1/3',order,3**2+5**2,81/(9*3),terms.reduce((s,v,i)=>s+(-1)**i*v,0),
    48*2*75/360+'π',range.filter(n=>n>=10&&n<100&&n%2===0&&Math.floor(n/10)*(n%10)===18).length,
    range.map(x=>x-50).filter(x=>Math.abs(3-2*x)===9).reduce((a,b)=>a+b),'25/4',
    values[3]-values.reduce((a,b)=>a+b)/7,'2,4·10⁴','50−'+9*40/24/3+'t',(56-42)/2,'√6/4',
    [...String(1001001*37)].filter(c=>c==='0').length];
  assert(Math.abs(4**(Math.log2(10)-2)-25/4)<1e-12);
  assert.equal(64000*3/8,2.4e4);
  assert(Math.abs(Math.sqrt(3)/2/Math.SQRT2-Math.sqrt(6)/4)<1e-12);
  for(const lang of ['ky','ru']){
    const all=new Map(teacherRows(null,lang).map(r=>[r.canonicalId,r]));
    const q=i=>all.get('ort26-ridge-0'+i);
    expected.forEach((x,i)=>{
      const r=q(i+45);
      assert.equal(r.options.length,5);
      assert.equal(r.options[r.answer],String(x).replace('-','−'),r.id);
    });
    const projected=[[0,-1],[-3,4],[2,7],[5,2]].map(([x,y])=>[108+15*x,121-15*y].join(' '));
    assert(q(48).figure.includes('M'+projected.join('L')+'Z'));
    for(const deg of [15,165]){
      const t=deg*Math.PI/180;
      const p=[133+63*Math.cos(t),79+63*Math.sin(t)].map(v=>v.toFixed(3)).join(' ');
      assert.equal(q(51).figure.split(p).length,3);
    }
    assert.match(q(58).figure,/M30 139L80 19H150L240 139ZM80 19L170 139/);
    assert.equal(Math.hypot(5,12)+Math.hypot(9,12)+14,42);
    assert(q(59).figure.includes('M58 138L206 20M58 138L206 105'));
    assert(q(59).figure.includes('cx="'+(58+206)/2+'" cy="'+(138+20)/2+'"'));
  }
});

test('33 · 01-3 A, solve comparisons and check the plotted dimensions',()=>{
  const c=compare;
  const answers=[
    c(24-18/3*2,(24-18)*2),c(4-2*3,2*-2),c(84/7,-84/7),c(360-(310-120),165),
    c(5/11,0.45),c(1070,1008),c((-2)**2,3+2),c(-.5+1,.5),
    c(75*9,700),c(Math.ceil(1+7)-1,8),c(Math.SQRT2,Math.sqrt(3)-1),c((3/6+2)/5,.5),
    c(7*12,7*7+12*3),c(24*29,17*41),c(4*(-1),0),c(24/3,8),c(-101+99+102-100,0),
    c(64*3/5,25*3/2),c(75*4,300),c(Math.log2(4/2),0),c(((8-3)*8+3**2)/2,25),
    c(1/.6,1/.8),c(20/4*Math.SQRT2,7),3,c(Math.sqrt(5**2-3**2),4),
    c(2**(Math.log(7)/Math.log(4)+1),6),3,c(135*Math.PI/180,2),c((4+9)/2,7),c(36+36/2,9*6)
  ];
  assert.notEqual(c(2+7,18),c(6+21,18));
  assert.notEqual(c(4,6),c(20,18));
  const rows=registry.filter(r=>r[0]==='01-3'&&r[2]==='A');
  assert.equal(rows.length,30);
  for(const lang of ['ky','ru']){
    const pool=new Map(teacherRows(null,lang).map(q=>[q.canonicalId,q]));
    const fig=n=>pool.get(rows[n-1][4]).figure;
    rows.forEach(([,p,,n,id,prior],i)=>{
      const q=pool.get(id);
      assert.equal(+n,i+1);
      assert.equal(+p,1+(i>=8)+(i>=18)+(i>=25));
      assert.equal(q.answer,answers[i],id);
      assert(testConflicts(q,[pool.get(prior)]),id);
    });
    assert.match(fig(4),/107.422 55.86L135 79L178.301 104/);
    assert(Math.abs(Math.atan2(135-107.422,79-55.86)*180/Math.PI-50)<.002);
    assert.match(fig(8),/M48 73V85M132 73V85M216 73V85/);
    assert.match(fig(11),/M45 130V30H218.205V130ZM45 130L145 30/);
    assert(Math.abs(100*Math.sqrt(3)-173.205)<.001);
    assert.match(fig(16),/M69 51L198.904 126/);
    assert(Math.abs(75*Math.sqrt(3)-129.904)<.001);
    assert.match(fig(21),/M47 134L159 22V92ZM159 134V92H201Z/);
    assert.equal((159-47)/8,(201-159)/3);
    assert.match(fig(23),/M80 134V24H190V134Z/);
    assert.match(fig(25),/cx="136" cy="79" r="60"/);
    assert.equal(Math.hypot(136-100,79-31),60);
    assert.match(fig(27),/M93 72V84M167 72V84/);
    assert.match(fig(28),/M75 79H195M135 79L177.426 36.574/);
    assert(Math.abs(Math.hypot(42.426,42.426)-60)<.001);
    assert.match(fig(30),/M112 109H200L68 137L200 21/);
  }
});

test('33 · 01-3 B, independent solutions, calibrated drawings and calendar',()=>{
  const rows=registry.filter(r=>r[0]==='01-3'&&r[2]==='B');
  assert.equal(rows.length,27);
  const digits=n=>Math.floor(n/10)+n%10;
  const count=Array.from({length:90},(_,i)=>i+10).filter(n=>digits(n)===10&&n%4===0).length;
  const first=Array.from({length:7},(_,i)=>i+1).filter(i=>[i,i+7,i+14,i+21,i+28].filter(d=>d<=31&&d%2===0).length===3);
  assert.deepEqual(first,[2]);
  assert.equal((18-first[0])%7,2);
  const expected=['2,136','12p²q',Math.floor(503/8),'−3',8000,1000*(10-4),'13/30','x⁶','I,II',7,
    60*35/84,'m−5','N',((3*5+1)/2+4)/3,33/3*4,1023-999,null,'50°',count,'−10,5°',
    18/(1-.5-.2-.05), '−1/32768',8*Math.sqrt(2*37.5/3),7-35/5,'1/3','67,5°',null];
  assert.equal(((-2/4)**3/4)**3,-1/32768);
  assert.equal(3*(40/8)**2/2,37.5);
  assert.equal((60+45-85)/60,1/3);
  for(const lang of ['ky','ru']){
    const pool=new Map(teacherRows(null,lang).map(q=>[q.canonicalId,q]));
    const q=n=>pool.get(rows[n-31][4]);
    for(const [i,[,page,,num,id]] of rows.entries()){
      assert.equal(+num,i+31);
      assert.equal(+page,5+[34,38,43,49,53].filter(end=>+num>end).length);
      const item=q(+num);
      assert.equal(new Set(item.options).size,5);
      if(expected[i]!=null)assert.equal(item.options[item.answer],String(expected[i]),id);
    }
    assert.equal(q(57).options[q(57).answer],lang==='ky'?'Бейшемби':'Четверг');
    assert.match(q(47).options[q(47).answer],/frac\{200t\}\{200\+kt\}/);
    assert.deepEqual([...q(37).options].filter(s=>{
      const [a,b]=s.split('/').map(Number);return a*12>b*5&&a*9<b*4;
    }),['13/30']);
    assert.match(q(33).figure,/M55 79H135L175 9.718/);
    assert(Math.abs(Math.hypot(40,79-9.718)-80)<.001);
    const bars=q(35).figure;
    assert.equal(q(36).figure,bars);
    assert(testConflicts(q(35),[q(36)]));
    assert.deepEqual([...bars.matchAll(/>(20\d\d)</g)].map(m=>+m[1]),[2019,2020,2021,2022,2023]);
    assert.deepEqual([...bars.matchAll(/130V(\d+)H/g)].map(m=>(130-m[1])/10),[8,4,6,10,8]);
    assert.match(q(40).figure,/cx="200" cy="103"/);
    assert.equal((200-60)/20,7);
    assert.match(q(43).figure,/x="210" y="63">N/);
    assert.equal(120+(150-60),210);
    assert.match(q(45).figure,/M38.005 79L135 23L231.995 79/);
    assert(Math.abs(Math.hypot(96.995,56)-112)<.001);
    assert.match(q(48).figure,/H157L240.91 130ZM157 30L110.369 130/);
    for(const [angle,run] of [[50,83.91],[65,46.631]])assert(Math.abs(100/Math.tan(angle*Math.PI/180)-run)<.001);
    assert.match(q(51).figure,/M135 79L113.987 14.328/);
    assert(Math.abs(68*Math.sin(Math.PI/10)-(135-113.987))<.001);
    assert.match(q(53).figure,/M27 43L99 115L243 43Z/);
    assert.match(q(56).figure,/M25 116L90 51L246.924 116ZM90 116V51L155 116/);
    assert(Math.abs(65*Math.SQRT2-(246.924-155))<.001);
  }
});
