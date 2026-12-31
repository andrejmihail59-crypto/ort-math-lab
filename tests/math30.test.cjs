'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {teacherRows}=require('../managed-question-bank17-server');
const {templateKey}=require('../question-audit-server');
const selection=require('../question-selection19');
// Preserve the original answer-key check even after an item is retired.
const rows=['ky','ru'].map(lang=>teacherRows(null,lang).concat(require('../bank-server').withheld[lang]).filter(r=>r.canonicalId?.startsWith('ort26-quant-')));
const cmp=(a,b)=>Math.abs(a-b)<1e-8?2:a>b?0:1;
function varies(a,b,c,d){assert.notEqual(cmp(a,b),cmp(c,d));return 3;}
const rt=Math.sqrt,rad=Math.PI/180;
const id=n=>'ort26-quant-'+(927+n-(n>=53?6:0));
const row=(list,n)=>list.find(r=>r.canonicalId===id(n));
test('30 · independent solutions of the 54 distinct mathematics questions in 04-4',()=>{
  const t=15/3,balls=3/4,f=x=>x*x-3,g=x=>1-x,branch=x=>x<2?x*x-1:7-x;
  const descending=Array.from({length:450},(_,i)=>100+2*i).filter(x=>{
    const [a,b,c]=[...String(x)].map(Number);
    return a-b===3 && b-c===3;
  });
  assert.deepEqual(descending,[630,852]);
  const keys=[
    cmp(5/9-7/15,1/12),cmp(2*(t-3),5),cmp(.048/.02,4.8*.5),cmp(12*15/6,12*15/4),
    cmp(rt((.3-1)**2),.3-1),cmp(6.1-4-7/12,1+8/15),cmp(8*balls,6),cmp(180-135+30,75),
    cmp(.84/1.08,9/12),cmp(5/(6*(10/9*3/4)),1.1),cmp(2*Math.hypot(82,52),.75*Math.hypot(164,104)),
    cmp(2.7/(3/8),.72*10),cmp(120**2/24,720),cmp(rt(27)/2,rt(6)),cmp(6*Math.cbrt(216)**2,220),
    cmp(36**(Math.log(12)/Math.log(6))*9,36**2),cmp((180-126)/2,30),cmp((12**3-12**2)*25,225*64),
    cmp((54-109)*(218-145),0),cmp(branch(-2)+2,branch(2)),varies(6-3,0,-4+3,0),cmp(1-5/7,1-2/4),
    cmp(2*(-2)+5,0),varies(-2,0,4,-4),cmp(f(-1)*g(-1),f(2)*g(2)),cmp(33.6*56,22.4*56),
    varies(.15*40,.2*20,.15*120,.2*100),cmp(4*rt(3),7),varies(5-2*(-1.5),7,5,7),
    cmp(Math.min(...descending),620)
  ];
  const masses=[32,...Array(4).fill(37),...Array(7).fill(39),...Array(5).fill(43),...Array(5).fill(45),...Array(2).fill(48)];
  const products=Array.from({length:13},(_,i)=>(1+i)*(13-i));
  assert.deepEqual([40,42,45,48,49].filter(x=>!products.includes(x)),[42]);
  const roots=Array.from({length:5},(_,i)=>[i+1,(41-7*(i+1))/4]).filter(([,y])=>Number.isInteger(y));
  assert.deepEqual(roots,[[3,5]]);
  const [x,y]=roots[0];
  for (const z of [-7,-2,1,3])assert.equal(cmp(5/(6*z)-1/(4*z),7/(12*z)),2);
  for (const n of [-5,-1,1,9])assert.deepEqual([n*n+2,2*n+1,n*(n+5),3*n*n,n*(n+4)].map(x=>Math.abs(x%2)),[1,1,0,1,1]);
  const perimeter=[5.4,5.3,5.8,5.9,6].filter(p=>p/4>=1.35&&p/4<1.45);
  assert.deepEqual(perimeter,[5.4]);
  const expected=[92-56/7*3,Math.round(7.5*1.852*10)/10,2*(-42/6)+36/4,'\\(\\frac7{12z}\\)',
    ['A','D','B','E','C'].at(-1),'n(n+5)',50-3*10,180-12,'−8u⁹v⁶','1,5·10⁻³',15+rt(225-81)/Math.sin(30*rad),
    (masses[11]+masses[12])/2,.015*3600,(105-55)/5,42,'1/3'];
  const last=['(−3;3;−6)',320*(100-40-35-18-6)/40,'6π',4*x+7*y,perimeter[0],
    100-100/1.6,(6-(-2))**2/2,'\\(7+\\frac{36t}5\\)'];
  assert.equal(cmp(9e5/6e8,.0015),2);
  assert.equal(30*2*36/360,6);
  for(const list of rows){
    const check=(n,correct)=>{
      const q=row(list,n);
      assert(q,id(n));
      assert.equal(q.sec,n<=30?'A':'B');
      assert.equal(q.options.length,n<=30?4:5);
      assert.equal(new Set(q.options).size,q.options.length);
      assert(q.topicId && !q.topicId.startsWith('section-') && q.explanation.length>=55,id(n));
      for(const fn of [templateKey,selection.signature]) {
        const key=fn(q);if(key)assert.equal(list.filter(other=>fn(other)===key).length,1,id(n));
      }
      if(n<=30){assert.equal(q.answer,correct,id(n));assert.equal(q.columns.length,2);assert(q.preserveOptionOrder);}
      else {
        const choices=Array.from(q.options).filter(opt=>typeof correct==='number'?
          cmp(Number(opt.replace(',','.').replace('−','-')),correct)===2:opt===correct);
        assert.deepEqual(choices,[q.options[q.answer]],id(n));
      }
    };
    keys.forEach((k,i)=>check(i+1,k));
    expected.forEach((k,i)=>check(i+31,k));
    last.forEach((k,i)=>check(i+53,k));
  }
});
test('30 · geometric scale, labelled angles and table cells in 04-4',()=>{
  const svg=n=>row(rows[0],n).figure;
  const close=(x,y)=>assert(Math.abs(x-y)<.01,x+' ≠ '+y);
  assert.match(svg(8),/M72 12L205 145/);
  close(Math.atan2(145-12,205-72)/rad,45);
  assert.match(svg(11),/M52 130L134 78M52 78L134 130/);
  close(Math.hypot(173.206-135,26.414-79),65);
  assert.match(svg(17),/M70 79L173\.206 26\.414/);
  close(Math.atan2(79-26.414,173.206-70)/rad,27);
  assert.match(svg(19),/M54 72v12M109 72v12M145 72v12M218 72v12/);
  assert.match(svg(25),/M92\.668 15Q135 239 177\.332 15M87 15L199 127/);
  for(const x of [-1,2]){
    const t=(135+16*x-92.668)/(177.332-92.668);
    close(15+448*t*(1-t),79-16*(x*x-3));
    close(15+(135+16*x-87),79-16*(1-x));
  }
  assert.match(svg(26),/M105 136V24H138\.6V136ZM105 80H161V136/);
  assert.match(svg(28),/M35 127L136 30\.052L235 127Z/);
  close(Math.hypot(101,127-30.052),140);close(Math.hypot(99,127-30.052),80*rt(3));
  assert.match(svg(32),/1 nmi = 1,852 km/);
  assert.match(svg(37),/M30 125L80 38\.397H180L230 125Z/);
  close(Math.hypot(50,125-38.397),100);
  assert.match(svg(38),/150 ≤ t ≤ 180.*t − 12/);
  assert.match(svg(41),/M32 128L86 56L210\.708 128Z/);
  close(Math.atan2(72,210.708-86)/rad,30);
  assert.deepEqual([...svg(42).matchAll(/>(\d+)<\/text>/g)].map(m=>+m[1]),[32,1,37,4,39,7,43,5,45,5,48,2]);
  assert.match(svg(53),/M70 61L118 31H202L154 61ZM70 61V133H154L202 103V31/);
  const project=(x,y,z)=>[136-8*x+14*y,46+5*x-12*z];
  assert.deepEqual(project(3,-3,0),[70,61]);assert.deepEqual(project(-3,3,-6),[202,103]);
  const rays=[...svg(54).matchAll(/M105 79L([\d.]+) ([\d.]+)/g)];
  assert.equal(rays.length,5);
  rays.forEach(([,x,y],i)=>{
    close(Math.hypot(x-105,y-79),65);
    close((Math.atan2(x-105,79-y)/rad+360)%360,3.6*[0,40,75,93,99][i]);
  });
  assert.match(svg(55),/M74 79L153\.85 20\.986/);
  close(Math.atan2(79-20.986,153.85-74)/rad,36);
  assert.match(svg(59),/M84 126V22H188V126ZM84 22L188 126/);
});
