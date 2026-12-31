'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {teacherRows}=require('../managed-question-bank17-server');
const {templateKey,inspect}=require('../question-audit-server');
const selection=require('../question-selection19');
const cmp=(x,y)=>Math.abs(x-y)<1e-8?2:x>y?0:1;
function varies(x,y,z,w){
  assert.notEqual(cmp(x,y),cmp(z,w));
  return 3;
}
const rt=Math.sqrt;
const first=[
  cmp(18/3+2*4,2*(9-3)),cmp(5-3*2,0),cmp(-1/4,1/4),cmp(40*6-4*30-40/2,100),cmp(2+3/8,2.38),
  cmp(400+5,.0405*10000),cmp(-15/3+5,5),cmp((-8+2)/2,-2),cmp(.8-.08,18/25),cmp(Math.ceil(2*17/3+1)-1,11),
  cmp(Math.hypot(1,.5),1),cmp((3+2)/2,(-1-6)/2),cmp((1+1/5)*(3+3/4),4+2/5),cmp(1-11/48,27/35),cmp((-2-1)**2,(-2+1)**2),
  cmp(rt(14**2-7**2),12),cmp(101-99,0),cmp(3*rt(14),5*rt(5)),cmp(2.5*1.4,3.6),cmp(3*3-2*5,-1),
  cmp(60-6*6/2,40),cmp(2/3,2),cmp(4*5/rt(2),14),varies(7-4,3,14-8,3),cmp(rt(25-9),4),
  cmp(7**(Math.log(3)/Math.log(7)),3),varies(-3,-8,-9,-8),cmp(2*Math.PI/3,2),cmp([2,4,7,40-29,16].sort((a,b)=>a-b)[2],8),cmp(Math.hypot(4,2),4.5),
  .046*1000-.6,'−18a²b',Math.floor(143/7),3+8/2,5*5,25+30-15-20,'7/15','x³','b²−a',2+4,
  360/(4*15),'2n−1','K',(2*(5+6)-4)/6,26+2*rt(169-25),1000+999,'24/t−2','62°',
  Array.from({length:90},(_,i)=>i+10).filter(n=>n%2&&n%10+Math.floor(n/10)===6).length,-1,
  18/(1-.5-.2),(-1-7)/2,(32/8)**2*3/2,35/5-5,'3/8','64°',['Шейшемби','Вторник']
];
const second=[
  cmp(-1*(2+1),0),cmp(-2/3*3/5*5/8,-1/5),varies(-1,-1,-1,1),cmp(1,2-1),cmp(2*Math.log2(8)-1,6),
  cmp(0,1),cmp(3/2,1),cmp(-1/3-1/6,-1/4),cmp(1/17-1/19,0),cmp(1+2,1-1),
  cmp(2-4,2-4),cmp(.24/.06,.24*16),cmp(0-6,-6),cmp(-1*2,-1*-2),cmp(-1/3-1/6,1/6+1/3),
  cmp(3-1/3,3),cmp(1/.5,1),cmp((180-116)/2,32),cmp((2+2)/2,1),cmp(-2,Math.cbrt(-5)),
  cmp(Math.atan(2),Math.PI/4),cmp(Math.cbrt(8-1),2),
  varies(-1+4,2,-5+4,2),cmp(43/71,.6+.006),cmp(2*38,75),cmp(2**8*3**4,6**4*4**2),cmp(.12/.15,.8),
  cmp((51/50)**-3,(50/51)**2),cmp(1.35*60,85),cmp(1-(-1),0),
  12+5-8,12*4+5,80*(1-.65),rt(29+4+3),640/.8,'(1;0)',66/11,
  20,15-10,6/.4,8-4,Number((37n**22n+46n*13n)%10n),(180-72)/3,
  Math.max(...Array.from({length:16},(_,i)=>i).filter(i=>(460-30*i)%50===0)),
  'mn',9+10-11,'x−2',Math.log10(.021*2/4.2),5*(13-5)/2,12*(9-4),Math.log(162/2)/Math.log(3),
  9+4+13+rt(169-25),4000*.015+10,2*3+2+2-5,(rt(9)**3+1)/2,(1+2)**3,'5/8',14-9+1,'c>12',(5+9)/2
];
const third=[
  cmp((3*4+1)-(4+1),8),cmp(-5/8,-.62),varies(1,2,3,2),cmp(4+3,5),cmp(-1,0),
  varies(-2,-1,-.5,-1),cmp((3+2)**2-(3-2)**2,4*3),cmp((180-2*42)/2,48),cmp((5+2)/(5-2),7/3),
  '3/4',(750+250)*.04,(360-90-144)/3.6,
  cmp((.48-.5)/(1-.96),-.5),cmp(2/3,3/4),cmp(3/8,2/5),cmp(5/6-1/4+1/3,1-1/12),
  cmp(10/rt(5),rt(21)),cmp(.5*.5,1-.5*.5),cmp((-2)**5,-(4**2)),cmp(18/3+1,6),
  cmp(2+1,0),cmp(rt(1+4),1+2),cmp((6*3+11*2)/5,8),cmp(12/19,4/7+1/14),
  cmp(0,-1),varies(60,60,80,60),cmp(6+Math.hypot(6,6),15),cmp(2*35,35+35),
  cmp(11*12,12*13-25),cmp(Math.log(54/2)/Math.log(3),3),cmp(Math.sin(Math.PI/2),1),
  cmp(7/10,7/4),varies(.5+.75,1,.125+.75,1),
  54*8/3/3,(180-118)+'°','5/6',3*(2+4),'3/2',10/2+(24-10)/2,6,10-6,8*(7-2),
  (360-90-(180-110))+'°',3**2+2,500/(5*240/(3*4)),36/2-11,'1/3',3**2%8,
  8,14/2*3,(3-5)*(4-1),[7,6,5,4,3,2,1].find(y=>(59-7*y)%4===0),
  30*rt(9/25)+'π',4**2,'n³−n',12*2**(5-2),'(2;3;1)',5*(rt(100)/5)**2,'n+8',
  13**2-5**2+13**2+5**2
];
const fourth=[
  cmp(5*9,7**2),cmp(5+2,7),cmp((6+3)/3,2-3),cmp(2/20,1/9),
  varies(-2/-1,-1+2,-6/-3,-3+6),cmp(2+15/35-1/7,16/7),cmp(3*6-4+5,3*6),
  cmp(-12/(7-4),0),cmp(-1/4,-2/7),cmp(6*4/.6,40),cmp(4*6/3,9),
  cmp((4-3)*(4+1),0),cmp(-1/(6-2.5),0),varies(2,3,4,3),cmp(Math.abs(-8+3)+8,16-3),
  cmp(3*3**12,9**6),varies(2,3,2,-3),cmp(5-rt(7),rt(7)),cmp(8/5,1.6),cmp(rt(13)-rt(12),1/8),
  cmp(75*.12,12*.75),cmp(1+3*2**4,48),cmp(.5+2/6,1/6+1),cmp((48/16)**2,9),
  cmp(108/2,50),cmp(18*4,75),cmp(2*Math.PI*9,18*Math.PI),
  varies(Math.atan(55/60),Math.atan(55/127),Math.atan(55/127),Math.atan(55/60)),
  varies(3-2,4,15-10,4),cmp(9*8-8,64)
];
const fifth=[
  cmp(-9,-27),cmp(1/4-1/6,1/12),cmp(4.25,6.25),cmp(8.4/2.75,3),varies(-1,1,3,-3),
  cmp(rt(.09*.16),.13),cmp(Array.from({length:21},(_,i)=>i-10).filter(n=>-7<=3*n-1&&3*n-1<8).reduce((x,y)=>x+y,0),0),
  cmp(rt(11)+rt(3),5),varies(2,1,.5,1),cmp((5+1)/2,3),cmp(Math.atan(1+rt(2))*180/Math.PI,65),
  cmp(3.7+2/7,3.99),cmp(72-2*4*3,45),cmp((rt(72)-rt(8))/rt(2),Math.cbrt(64)),cmp(.08*100,9),
  cmp(3*(90-48),180-48),varies(rt(4/4)/2,1,rt(4/.25)/2,1)
];
const sixth=[
  cmp(rt(12**2-6**2),6*rt(3)),cmp((9-4)/6,4/5),cmp(-2,1),varies(2,0,-2,0),
  cmp((2+3)**2,(2-3)**2),cmp(80*.35/2,200*.07),cmp((-2+4)/2,-1+(4+2)),
  cmp(5-6,-1),cmp(9**(Math.log(7)/Math.log(3)-1),5.5),cmp(Math.abs(-2+1),2+1),
  cmp(Math.PI*12/6,6.3),cmp([2,9,13,16,50-40].sort((a,b)=>a-b)[2],10),cmp(Math.hypot(8,8/rt(2)),10)
];
// Independent solutions for 04-5, printed numbers 34–60.
const digitAnswers=Array.from('48352').filter((_,i)=>Number('48352'.slice(0,i)+'48352'.slice(i+1))%9===0);
const evenNumbers=Array.from({length:450},(_,i)=>100+2*i).filter(n=>[...String(n)].reduce((s,d)=>s+Number(d),0)===5);
const seventh=[
  40,80*.45+120*.25,(180-2*65)+'°','3/8',(-.3)**2-.3**3,12/(1-2*3/8),2.4-.18*5/3,
  (6-1.5)/6*100,(18-10)/2*10,'1/5',27/3,2*2-5,17-11,'b²−a',Number(digitAnswers[0]),
  (128/2)+'°',24-180/10,2*(Math.log2(8)*2-1),9-(-8)-(-8-2+1+5+9)/5,Math.hypot(6,8)**2/4,
  '16/25',(3+7*11)%5,(2*(-1)-3)**2+1,evenNumbers.length,2*(2*3),'−3/5',60+45-(100-15)
];
// Worksheet 01-2, pp. 1–4. Reproduce the comparisons independently.
const seq=[3,1];
while(seq.length<5)seq.push(2*seq.at(-1)-seq.at(-2));
const eighth=[
  cmp(2-5/12,1.58),cmp((1+5)/2,.5+5),cmp(.036*250,3.6/.4),cmp(90*98/2,90*98/2),
  cmp(3**4-2**4,(3**2-2**2)**2),varies(-5+2,0,-2+5,0),cmp(5*14-3*15,28),
  cmp(-1+8,Math.abs(-1*8)),cmp(3-3/2,1),cmp(Math.log2(8**3)-1,8),
  cmp(4/9-1/6,(1/3)**2+1/6),cmp(9**11,27**7),cmp(6**2-6*2,3**2-3*(-1)),
  cmp(4-5*(-1),2*(-1)**2+8),cmp(rt(11/6),4/3),cmp(9*8,6*5*4),cmp(-4*(3-1),-3),
  cmp(90-31,58),cmp(-1.5*.4,-.55),cmp(seq.at(-1),-5),cmp((-2/3)**3,-((2/3)**4)),
  cmp(Math.hypot(184,32)/20,12),cmp(2/4,2/5),cmp(Math.abs((2-2)*(3-1)-(7-1)*(7-2))/2,14),
  varies(2,-1,-1,2),varies(8+5,7,8-5,7),cmp(160/2,80),cmp(-1,0),cmp(rt(2),rt(3)),cmp(rt(12+4),4)
];
// 01-2, items 31–60. Recompute choices without parsing the explanations.
const choices=Array.from({length:12},(_,i)=>i+1);
const best=choices.sort((a,b)=>b*(13-b)-a*(13-a))[0];
const ninth=[
  (2**7+2**6)/2**4,(13-7)/(4-1),4*3,(180-112)+'°',15+7+4,'4/3','70n+120',2*6,
  (18/2-18/3)/2*6,18*2*120/360,(24-9)/.006,9*2*(1+2),'1/4',Math.abs(2*best-13),
  'mn(m+n)',(3*2-1)/(3+2),Object.entries({a:3/rt(5),b:4/3,c:rt(2)}).sort((a,b)=>a[1]-b[1]).map(x=>x[0]).join('<'),
  Math.hypot(6,8),.063/.21+.07,Array.from({length:20},(_,i)=>(80-4*i)*(-1)**i).reduce((a,b)=>a+b),
  (2*60/360*6**2)+'π',Array.from({length:45},(_,i)=>10+2*i).filter(x=>Math.floor(x/10)*(x%10)===12).length,
  (5-7)*(5+7)/4,(5*3)**2,(3+4+4+6+8+11)/6-(4+6)/2,'2·10⁵','2n',23+2*5,'3/4',
  Array.from(String(333333+6666),Number).reduce((a,b)=>a+b)
];
const tenth=[
  cmp(rt(26),5),cmp((17-5)/2,(17+5)/4),cmp(35/(6-1)*3,22),varies(3,4,5,4),
  cmp(12**2-16**2,12**2-16**2),cmp(-2/-4,4/2),cmp(2.001**2,4),cmp(110-50,180-110),
  cmp(1/7-1/9,2/63),cmp((2-.5)/.5,(2-.5)/2),cmp(6/2*-4,-10),cmp((9-5)**2-2,9-(25-2)),
  cmp(10*5/2,25),cmp((48**2-1)/47,48),cmp(30**2,50**2),cmp(17/18,15/16),cmp(1/-2,2/-1),
  cmp(63*65,117*35),cmp(3*3**6,9**4),varies(8*.125,8/8,-8*.125,8/8),
  cmp(-2*3,0),cmp(-2+2+8-2,6),cmp(.36*2.5,3.6*.24),varies(2**0,5**0,2**-1,5**-1),
  cmp((2*3+3)/5,(4*3+6)/10),cmp(4*(12-8)+8*Math.PI,40),cmp(.8**4,.8**3-.08),
  cmp(rt(17)+rt(15),rt(64)),cmp(120/360*.5,1/6),cmp(Number(7n**18n%10n),Number(7n**31n%10n))
];
const options=[1,2,3,4,5,6,7,8,9,10];
const triangle=options.filter(x=>4*x>15&&4*x<x+15);
const atlases=options.filter(x=>23-3*x>x&&23-3*x<2*x);
const f=t=>Math.abs(t*t-6);
const star=(a,b)=>2*b-a;
const eleventh=[
  (18-12/(3/2))*.5,1/(1/2-1/6),[-3,-2,-1,0,1,2,3,4].reduce((a,b)=>a+b),triangle[0],f(f(-2)-1)-4,
  1*2*3,.073*100-55/10,35/(-5),90+24*Math.ceil((185-120)/60),55+15+85,
  rt(6*15*10)/5,(3+2)*(5-1)/2,'0,75a',(180-2*70)+'°',25.6/.8/.8,
  Math.round((rt(72)+rt(8)-rt(50))/rt(2))+'√2',(17+21-26)/2,'3:5',(120*2/3)+'°',23-3*atlases[0],
  [...String(2**12*5**10)].reduce((s,v)=>s+Number(v),0),8/.16-8,2*(11-8),(27-9)**2/81,(4**2+4+2)%5,
  (2**2+6**2)/4+'π',-2,(5-1)/-2,Math.ceil(17/3),'('+[-1,1,-1].map((a,i)=>(a+[3,5,3][i])/2).join(';')+')'
];
const paper28=[
  15/3+2-2*(12/4-1),84/(3*4),'a−3b',16+10+4-10-18,3*5-2,
  -(3**2)+18/6+4,4+(2-1),[2,2,2,2,6,6,6,6,6,6,8,8,11,11,11,15].at(-2)-2,'2uv/3',7-2,95*8/5,
  (120*3/5-120*2/5)+'°',(100-50-20)/2+'%',48*(360-120)/120,((14*2+5)*(21*3+4)-33)%7,
  -2-1+Math.sqrt(36),'I,III','a¹⁴',(66+4)/7*3-4,'5/12',Math.sqrt(6*6+8*8+21)
];
test('28 · fractional identities, signs, coordinates and factors in 02-3',()=>{
  const close=(a,b)=>assert(Math.abs(a-b)<1e-8);
  for(let i=1;i<=10;i++)for(let j=1;j<=10;j++){
    close(3*(i-2*j)-(2*(i-j)-j),i-3*j);
    close((3*i**2/(2*j))/(9*i/(4*j**2)),2*i*j/3);
    close((((i**3*i**2)**4)/(i**2)**3)/(i**14),1);
    const m=i*2-1,n=j*2;
    assert.deepEqual([m*m+n,m*n+2,(m+n)**2,m*(m+1)].map(x=>x%2),[1,0,1,0]);
  }
  close((1/3+1/2+5/12)/3,5/12);
  close(Math.hypot(48.6,64.8)/13.5,6);
  close(Math.hypot(86.4,64.8)/13.5,8);
  assert(Math.abs(61.865/13.5-Math.sqrt(21))<.0001);
  for(const sum of [[16,2,12],[6,10,14],[8,18,4],[16,6,8],[2,10,18],[12,14,4],[16,10,4],[8,10,12]])assert.equal(sum.reduce((a,b)=>a+b),30);
});
const mixed=[
  Array.from({length:48},(_,i)=>i+1).filter(n=>Math.floor(n/7)===n%7).reduce((x,y)=>x+y,0),'7/3',((6**2-4**2-2**2)/2)+'π','08:'+Array.from({length:60},(_,i)=>i).find(t=>t%12===0&&(t-6)%18===0),'13/3',(4*(2+3+2)+1)*80,18*3/(1-2/5),Array.from({length:900},(_,i)=>String(i+100)).filter(n=>[...n].reduce((x,d)=>x*d,1)===12).length,[-3,-1,1,3,5].find(x=>(x+3)**2+4===(x-5)**2+36),Array.from({length:128},(_,i)=>i.toString(2).padStart(7,'0')).filter(v=>v.replace(/0/g,'').length===3&&v.slice(0,3).replace(/0/g,'').length!==1).length,3**2*4+3/2,9*(2**4-2**2),4*15/6,Math.floor((190-9*17)/9),Array.from({length:15},(_,i)=>i+1).filter(x=>Number.isInteger(Math.sqrt(x*x-15))).reduce((a,b)=>a+b,0)
];
const constructions=[
  varies(.5,.5,.25**2+.75**2,2*.25*.75),cmp(17/31+14/29,1),cmp(Math.sqrt(2*50),10),
  cmp(5*4/2+4*3/2,5*4),cmp(Math.cbrt(5**6),Math.sqrt(3**6)),varies(-1,-1.5,-3,-1.25),
  cmp(50-19,31),cmp(Math.cbrt(8)**2,3),cmp(1/2,2/3),cmp(2**3-5*2**2+7*2,2)
];
const independent=[
  Array.from({length:80},(_,i)=>i+1).filter(n=>!(n%4)!==!(n%6)).length,450-450*.12/.15,[3,5,6,7,9].find(x=>2*(2*x-3)-3===x+12),Math.sqrt(9*16),44/4,120-2*24,[ -3,-1,0,1,3 ].find(x=>Math.sqrt(2*x+3)===x),6/(5/8-7/12),Math.hypot(2*1+1,2*3-2),1/(1/4-1/12),
  2*Math.hypot(8,6), Number(7n**2027n%10n),2*29-7**2,5+(60-20)*3/60,[Math.sqrt(10),0,-Math.sqrt(10)].filter(x=>Math.abs(1/(x-2)+1/(x+2)-x/3)<1e-9).length,900*3/(5-2),Array.from({length:21},(_,i)=>i-10).filter(n=>-2<(5-3*n)/2&&(5-3*n)/2<=4).reduce((a,b)=>a+b,0),80*(1-1/4-1/4-1/8),(12*17+9)/12,'2/5'
];
const twelfth=[
  cmp(.49**2,.24),cmp(4.8/.16,48/1.5),cmp((2/3)**6,(4/9)**3),cmp(7/8/(21/22),11/13),
  cmp(7*(8/7)-1,2*(8/7)+5),cmp(15*5+15*3,8*12+8*3),
  cmp(1/(4*5),1/(5*6)),cmp(2*Math.hypot(3,4),Math.hypot(6,8)),cmp((2**2+1)/2,5/2),
  cmp((-3)**2+6,3**2+6),cmp((-5-2)*-3,(-3-2)*-5),cmp(4*30+20/2-20*6,12),
  cmp(4/6,3/5),cmp((-3)**2,4**2),cmp(rt(50)-rt(8),rt(20)),
  cmp((7-2*3)+(7+2*3),14),cmp(2/3,2*(1/3)),varies(2.5,2,1.5,2),
  cmp(.75**2,1),varies(1,-1,-1,1),cmp((-2)**15,(-2)**13),cmp(360/(180/6),11),
  varies(.5**2,.5**3+.5**4,.8**2,.8**3+.8**4),varies(8+6,6+4,4+6,6+8),
  cmp(-3*4,-2*3),cmp(8,7),cmp(0,2**4+(-2)**4),cmp(100*(100/80-1),24),
  cmp(.5*(2/3),1/3),cmp(12*11-11,11**2)
];
test('Twelve bilingual maths sets have verified keys, one choice per answer and no template collisions',()=>{
  assert.equal((-2/5*5/4)**2,1/4);
  assert.equal(4/3,2*2/3);
  assert.equal(1.2e5*(8-3)/3,2e5);
  assert.equal(36*5/90,2);
  assert.equal((1/2)**2*3,3/4);
  for(let m=-3;m<=3;m++)for(let n=-3;n<=3;n++)if((m+n)%2)assert.equal(Math.abs(m*n*(m+n)%2),0);
  assert.deepEqual(digitAnswers,['4']);
  for(let a=-7;a<=7;a+=2)for(let b=-8;b<=8;b+=2){
    assert.deepEqual([a*a+a,a*b+2,b*b-a,a*(b+2),b-a-1].map(x=>Math.abs(x%2)),[0,0,1,0,0]);
  }
  assert.equal((7/8-(3/4)/(3/2))*8,3);
  const diamond=(x,y)=>(x-y)/(x+y);
  assert.equal(diamond(diamond(5,3),1),-3/5);
  assert.deepEqual(triangle,[4]);
  assert.deepEqual(atlases,[5]);
  assert.equal(star(star(-2,3),5),2);
  assert.equal(eleventh.length,30);
  assert.equal(first.length,57);
  assert.equal(second.length,60);
  assert.equal(third.length,60);
  assert.equal(fourth.length,30);
  const factors=[];
  for(let a=1;a*a<=200;a++)for(let b=1;b**3<=200;b++)if(a*a*b**3===200)factors.push([a,b]);
  assert.deepEqual(factors,[[5,2]]);
  const twins=[];
  for(const [edition,lang] of ['ky','ru'].entries()){
    const all=teacherRows(null,lang).concat(require('../bank-server').withheld[lang]);
    const rows=all.filter(x=>String(x.id).startsWith('ort26-quant-')&&Number(x.canonicalId.split('-').at(-1))<=927).sort((a,b)=>a.id.localeCompare(b.id));
    assert.equal(twelfth.length,30);
    const additions=require('./counts28.cjs').ids.filter(id=>id.startsWith('ort26-quant-')&&Number(id.split('-').at(-1))>610&&Number(id.split('-').at(-1))<=927);
    assert.equal(rows.length,610+additions.length);
    assert.deepEqual(inspect(rows,lang).findings,[]);
    const counts=new Map();
    for(const row of all)for(const key of [templateKey(row),selection.signature(row)])if(key)counts.set(key,1+(counts.get(key)||0));
    const keys=first.concat(second,third,fourth,fifth,sixth,seventh,eighth,ninth,tenth,eleventh,twelfth,independent,constructions,mixed,paper28,[
      cmp((3+rt(2))**3+(3-rt(2))**3,9*6+36),
      cmp((60+1+2+3+4)/5,13),cmp(12*rt(10**2-6**2),98),
      varies(Math.abs(2*1-4),6,Math.abs(2*7-4),6),
      cmp(2/(1/40+1/60),49),cmp(4/7*3/6+3/7*4/6,1/2),
      cmp(5+12+Math.hypot(5,12),30),varies(7,8,12,8),
      cmp((2**2+3**2)/5,5/2),cmp(Array.from({length:120},(_,i)=>i+1).join('').split('1').length-1,54)
    ],[
      // 03-1, pp. 1–4. Counterexamples for underdetermined comparisons.
      cmp(1+0,1),cmp(.6**2.6,.6**2),cmp(rt(31*33),rt(32**2)-1),varies(Math.abs(-4+6),3,Math.abs(-1+9),3),
      cmp(60-Math.abs(8*6-(2*30+8/2)),43),cmp(10*2.54**2,65),cmp((18+81)/99,1),cmp(Math.abs(2/3-1),.3),
      cmp(2*Array.from({length:20},(_,j)=>j-10).find(m=>5-3*m<17)-1,-7),cmp((2-5)/11,(5-2)/11),
      cmp(11*(.2+45/990),2.71),cmp((720-120)/24,5**2),cmp(5**2-1**2,23),cmp(2*360/6/2,120/2),
      cmp(-7+9,-11+13+1),varies(7/3,3,11/3,3),varies(9,1,1,9),cmp((-3-1)**2,(-3+1)**2),
      cmp(Math.PI*(6*2/3)**2,16*Math.PI+1),cmp(8*3/2,3*4),cmp(6**2+4**2-10*4/2,32),cmp(-10+.75*20,4),
      cmp(Math.hypot(4,3),5),cmp(3**2-4*3,(-1)**2+4),cmp(3**2+4**2,4*3*4/2),
      cmp((5*4+3*2)/(8*7),2*5*3/(8*7)),cmp(-((-1-1)**2),-((2-1)**2)),cmp(2*Math.log2(rt(2)),1),
      varies(80+30,120,20+120,120),cmp(2**5+2**4,3**4)
    ]);
    const intervals=[[8,11],[9,14],[12,16],[13,16]];
    const on=t=>intervals.filter(([a,b])=>a<=t&&t<b).length;
    const months=[];
    for(let first=0;first<7;first++){
      const days=Array.from({length:31},(_,i)=>(first+i)%7+1);
      if([5,6,7].every(d=>days.filter(x=>x===d).length===(d===7?4:5)))months.push(days[9]);
    }
    assert.deepEqual(months,[6]);
    const activeCounts=Array.from({length:8},(_,i)=>on(8.5+i));
    keys.push(
      .84/.07/(.4*100),'7x−5y',3,'x+(m−1)(2−y)',
      14-9-(16-12),[11,12,13,14].filter(t=>on(t)!==on(t-.01)).length,on(13.5),activeCounts.filter(n=>n===1).length,
      Array.from({length:128},(_,i)=>i).filter(n=>n.toString(2).split('1').length===4).length,4*36/3,'PRQOST'[3-3+2],(4*13+4)/7,
      'dt/(d+vt)',2*rt(13**2-12**2),12**3/(3**2*4),'m²+n²',Math.abs(-2-3)+Math.abs(1+3),180/.3**2,
      Math.abs(4*3+12*12)/2,months[0],Array.from({length:33},(_,i)=>i).find(n=>5/8<n/32&&n/32<11/16),
      100-(65+50-25),(6+7)/2-2,Array.from({length:45},(_,i)=>10+2*i).filter(x=>~~(x/10)+x%10===9).length,
      [1990,1991,2000,2010,2011].find(n=>Math.abs(n-25*80)>25*.4),
      (29+18)-(11-7),'24,5π−56',54/(3-1),4*(3**2+1),'(4;7;6)'
    );
    for(const t of [1,2,5])for(const v of [1,4,6]){
      const d=60;
      assert(Math.abs(d*t/(d+v*t)-d/(d/t+v))<1e-8);
      assert.equal(4*t-(2*v-3*(t-v)),7*t-5*v);
      assert.equal(12**(t+1)/3**t/4**(t-1),48);
    }
    for(const i of [525,526,527])assert(selection.testConflicts(rows[i],[rows[524]]));
    assert.equal(rows.slice(520,550).filter(r=>r.sec==="B").length,30);
    const piece=t=>t<0?2-t:t-3;
    const reverse=n=>Number([...String(n)].reverse().join(''));
    const digits=Array.from({length:900},(_,i)=>100+i)
      .filter(n=>Math.floor(n/100)-Math.floor(n/10)%10===2 && Math.floor(n/10)%10-n%10===2);
    assert.deepEqual(digits.map(n=>n-reverse(n)),[396,396,396,396,396,396]);
    keys.push(
      cmp(5/8-1/3,1/4+1/16),cmp(3*5+2,17),cmp(.064/.008,80*.09),varies(1/3,1/9,1/3,2/3-1/9),
      cmp(Math.sqrt((-3-2)**2)-3,1),cmp(6+1/12-2-5/6,3+1/3),cmp(4*(9-2)/(3-1),14),
      cmp((180-116)/2,30),cmp(1.65/2.1,4/5),cmp((15-8)/8,5/6),
      cmp(Math.hypot(76,52)**2,76**2+52**2),varies(1.2/.5,1.7,1.2/.8,2),cmp(8*7-7*6,5*4),
      cmp(rt(15)/2,rt(11/3)),cmp(5*Math.cbrt(125)**2,130),cmp(12**2,4*6**2),cmp((180-108)/2,40),
      cmp(18**3*8,12**3*25),varies(-4*(-2+1),0,-4*(-2+3),0),cmp(piece(piece(1)),piece(-2)),
      varies(2,1,-11,-10),cmp(-2/6,-3/10),cmp(4*1.5,5),varies(1+rt(8),6-rt(5),1-rt(8),6-rt(5)),
      cmp(3+1,0-2),cmp(120*36,60*72),cmp(1.25*.15,.19),cmp(60,65),cmp(Math.ceil(5/3)**2,3),cmp(4*99,396)
    );
    const frequencies=[3,7,20-3-7-4,4];
    const chapters=frequencies.flatMap((n,i)=>Array(n).fill(i+6));
    const products=Array.from({length:5},(_,i)=>(i+1)*(11-i));
    const multiples=Array.from({length:299},(_,i)=>i+201).filter(x=>x%18===0);
    const xy=[];
    for(let x=1;x<7;x++)for(let y=1;y<9;y++)if(7*x+5*y===43)xy.push(x+y);
    assert.deepEqual(xy,[7]);
    for(let a=1;a<=7;a+=2)for(let b=1;b<=7;b+=2)
      assert.deepEqual([a+b,a*a-b,(a+1)*b,a*b+1,a*a+a*b+b*b].map(v=>Math.abs(v%2)),[0,0,0,0,1]);
    keys.push(
      54/(12-3)+4*5,5*25.4-18,(1-7)/2-2*(12/3+1),'1/2','QSPRT'[2],'a²+ab+b²',(38-17)/3,80+15*Math.ceil(6.2-3),
      '−4m⁶n⁵',4e-3*9e5/6e4,6+rt(10**2-6**2),(chapters[9]+chapters[10])/2,72/3,(150-6*(1+2+3+4))/5,
      [11,20,27,32,36].find(x=>!products.includes(x)),6*(4-1)-2*4,15*rt(100-6**2),
      ['2:1','3:2','4:3','5:4','7:5'].find(s=>40%s.split(':').map(Number).reduce((a,b)=>a+b)===0),
      multiples.at(-1)-multiples[0],83-7*Math.ceil(83/7),'7/3',9-3*(5-1)/(4+2),'(−3;3;8)',
      96*(3/8-1/4),rt(6*360/(2*30)),xy[0],[4.5,4.8,5.1,5.4,5.7].find(p=>p>4.8&&p<5.4),100*(1-1/1.6),
      (8**2+6**2)/2,'7+6t'
    );
    for(const a of [-5,1,2,17])assert(Math.abs((a+1)/(3*a)-(2-a)/(6*a)-.5)<1e-10);
    // 06-1 · solve independently. Two witnesses for each indeterminate comparison.
    keys.push(
      cmp(-7-(-4-3),-7-(-4)-3),cmp(7*18-(2*45+18),18),cmp(19**2-18**2,38),
      cmp(180-2*(180-116),180-116),cmp(5-4+6,7),cmp(rt(15)+rt(10),7),
      cmp(2*(10-8),2),varies(Math.abs(-1+2),1,Math.abs(-3+2),3),cmp(4*rt(2*8),2*(2+8)),
      cmp(-2,0),cmp(.5/.75,2/3),cmp(2*(-2)+7,4),cmp((3+6)/16,5/9),cmp(.5**6,.5**4),
      cmp((-5+3+1+9)/2,4),varies(3,-2,-2,3),cmp((180-2*30)/2,55),cmp(.5**2,1-.5**2),
      cmp(3/2,2/3),cmp(5,2),cmp((-3)**2-2*2,(-3+2)**2+4),cmp(60-48+27,.65*60),
      varies((7+9)/2,8,(8+9)/2,8),cmp(1,0),cmp(-3+1,-2),cmp(1.2*.8,1),
      cmp((36/12)**3,28),cmp(Math.cbrt(6),rt(3)),cmp(-(-1),0),varies(4-2,7,7-2,4)
    );
    for(const n of [1.5,2,3,11,20]){
      assert.equal(cmp((n-2)/n,(n-1)/(n+1)),keys[619]);
      assert.equal(cmp((-1/n)**6,(-1/n)**4),keys[623]);
      assert.equal(cmp((1-1/n)**2,1-1/n**2),keys[627]);
      assert.equal(cmp((1+n)/n,2/(1+n)),keys[628]);
    }
    // 06-1 · problems 31–60. Keep exact fractions and symbolic options.
    const expr=(n,rate)=>rate*(n-5)+30;
    const library=[40,30,20,10];
    const product=(a,b)=>2*a-b*b;
    const divisors=Array.from({length:12},(_,i)=>i+1).filter(n=>Number.isInteger((2*n*n+3*n+12)/n));
    keys.push(
      '4n+'+expr(0,4),6**2-(3*rt(3))**2,(6*6-1)/5,(rt(72)-rt(8))/rt(2),'2/15',
      Math.log(108/4)/Math.log(3),18/(.65-.35),(180-40)/2,
      240*library[1]/100,100-library.slice(1).reduce((a,b)=>a+b),'1/'+((100-library[1])/library[3]),
      ((library[0]+library[3])/10)+':'+library[2]/10,
      product(product(5,2),3),Math.abs(-5)-(-2)**3,'(3a+2b)/5',
      2*(14-5-3),'mn',2*(-1+3)-(4-2),(4*3-2)/(3+2),rt(12/4+1)+12/rt(8+1),
      '3/8',divisors.length,4*rt(2*18),'1/3',5*360/24,Number((3n**21n+2n**21n)%7n),
      Math.hypot(6,8),(-1+rt(1+4*42))/2,27-5*(17-14),'9√2'
    );
    assert.equal(.125*16/15,2/15);
    assert.equal(5/(1-3/8),8);
    assert(Math.abs(1/2-1/6-1/3)<1e-12);
    for(let i=648;i<=651;i++)for(let k=i+1;k<=651;k++)assert(selection.testConflicts(rows[i],[rows[k]]));
    // 06-2. Evaluate each column independently, with two witnesses for ties in information.
    const op=(a,b)=>a*a-2*b,odd=x=>x**3-4*x+5;
    keys.push(
      cmp(-2/(2-4),2),cmp(8**5*4**3,2*16**5),cmp(200,2*148),cmp(1/(rt(10)-3),2*rt(10)-4),
      varies(-3,1,3,1),cmp(op(3,op(1,2)),op(op(3,1),20)),cmp((7-1)/2,3),cmp(odd(2)+odd(-2),odd(0)+5),
      cmp(1/(.5*.5),3),cmp((5-9)/2,rt(4)),cmp(2-(-1),-1+2),cmp(1/5-1/7,2/35),
      varies(3,2,-3,-2),cmp(6-(6+2),6-(6-2)),cmp(Math.log2(rt(144)/3),1),
      cmp((40320-5040)/720,50),cmp(Math.log2(Math.cbrt(64)**1.5),rt(8)),varies(2,3/2,3/2,5/3),
      cmp(180-64,2*64),cmp((-3+4)**2-(3+4)**2,-8*3*2),cmp(.24/.3+.06/.2,1),varies(1,4,25,4),
      cmp((1-1/1.25)*100,25),cmp((8-2*2)+(8-10*2),2*(8-6*2)),cmp(-68*-40,-30*39),
      cmp(3*3**5/3**3,9**2),cmp((3-rt(7))**2,1),cmp(7/2,3),cmp(80*(1-.6*.75),44),
      cmp(Math.log2(5)+Math.log(2)/Math.log(5),2));
    // 06-2 · 31–58 are five-choice problems, 59–60 return to comparisons.
    const naturalsAT=Array.from({length:48},(_,i)=>i+1);
    const fares=naturalsAT.filter(n=>900/n-900/(n+3)===25);
    assert.deepEqual(fares,[9]);
    const above=[-4,-3,-1,1,2].filter(x=>(1-x)*(x+3)>0);
    assert.deepEqual(above,[-1]);
    assert(Math.abs(Math.abs(2*.8-5)-(3*.8+1))<1e-9 && 3*(-6)+1<0);
    keys.push(
      '64−9π', (8-3*2+2)/4,'8√3',(300-36)/.8,(Math.cbrt(27)**2-rt(4))*2,
      (6*13-4*10)/2,3*56/7+5,'1/5','4/5',(28-16)/(18-16),1+6*1.5,
      '60−4,5π',-12/-6,'1/2',18/(.4*.15),'15π',6*(42/(6*4-2*5))**2,
      '4√13',Math.log2(432/27)-3,fares[0],17+3*Math.ceil(4+12/60),
      naturalsAT.find(n=>n%6===0&&n%8===0&&n%16!==0),1-9+13,'25π',-3+(1+3)/2,
      above[0],40*75/100+'π',naturalsAT.slice(0,30).reduce((s,n)=>s+n+5-n,0),
      cmp(4*Math.PI-8,5),cmp((68+52)*105/2,(52+68)*105/2));
    assert(Math.abs((rt(6)+rt(2))**2-(rt(6)-rt(2))**2-8*rt(3))<1e-8);
    assert.equal(2*36/360,1/5);
    assert.equal(8**2+12**2,4**2*13);
    assert.equal(6*5/2,15);
    assert.equal((Math.hypot(6,8)/2)**2,25);
    // 06-3 · comparisons. Boundary, interior or witness values as appropriate.
    const integers=Array.from({length:21},(_,j)=>j-10).filter(k=>-8<=3*k&&3*k<13);
    const parabola=x=>x*x-4;
    const diamond=(a,b)=>rt(a*a+b)-a;
    keys.push(
      cmp(-7*(4-9),-7*4-9),cmp(1/2-1/2.5,1/5),cmp(3.5**2,9+.25),
      cmp(1.26/.045,126/4.5),cmp(-4,-2),cmp(rt(.08)+rt(.02),.43),
      cmp(integers.reduce((s,n)=>s+n,0),6),cmp(rt(11+2*rt(10))*rt(11-2*rt(10)),9),
      cmp((4/3)**2*(3/4)**4,3/4),cmp(9*2/3,5),cmp(90-30,60),cmp(4.08+11/12,4.99),
      cmp(6*6*2-2*2*4,60),cmp(Math.abs(3*rt(3)-2*rt(7))+3*rt(3),2*rt(7)),cmp(2040/8,252),
      varies(40,50,50,40),cmp(diamond(2,5),diamond(5,2)),cmp(rt(100-25),9),
      cmp((4-2+1)/-2,-3/2),cmp(parabola(0),1),cmp(1-(-2),0),cmp((2+4)**2,2*(4+16)),
      cmp(120*.9,107),cmp((-5+3)/2,(-2+6)/2),cmp(7-9,-2),cmp(49/9,6),
      varies(2,1,1,2),cmp(120/360*2*Math.PI,2),cmp([2,6,7,15,40-30].sort((a,b)=>a-b)[2],8),cmp(6*36/2,108));
    // 06-3 skips 34 and 38 in the source. Derive the keys in registry order.
    const palindromes=Array.from({length:900},(_,i)=>100+i)
      .filter(n=>n%3===0&&String(n)[0]===String(n)[2]&&String(n)[0]!==String(n)[1]);
    const deletedDigit=[...'52741'].filter((_,i)=>Number('52741'.slice(0,i)+'52741'.slice(i+1))%9===0);
    assert.deepEqual(deletedDigit,['1']);
    assert(Math.abs(5/6-1/4/(3/8)-1/6)<1e-12);
    assert.equal((2*1+3)/1,5);
    assert.equal(4*17-16,52);
    assert(4*18-17>53);
    keys.push(.073*100/.01,(-3)*2,Math.floor((53-1)/3),-(.3**2)-(-.3)**3,
      (180-2*55)+'°','1/6',18/(2/3*3/4),1.2-.18*20/9,((1200-960)/12)+'%',
      (18-8)*8/2,'1/7',48-2*48/4,'2a+2b',19-17,'a+b²',Number(deletedDigit[0]),
      (180-32*2)+'°',180/(24-9),2**(2*(1+Math.log2(8)/2)+1),
      (12/4-15)-(8/4-11),10*(3+5)/2,'5/9',naturalsAT.find(n=>n%7===3&&n%5===1),
      (2*(3*8+2)-1)-(3*(2*8-1)+2),palindromes.length,8/4,'1/x+1/y',(2*(100-15)-60-45)+'%');
    // 06-5 · 24 is not present between the third and fourth scanned pages.
    const cycle=n=>n===1?-.3:7-cycle(n-1);
    const sortSix=x=>[2,5,5,9,13,x].sort((a,b)=>a-b);
    for(const x of [-10,2,3,5])assert.deepEqual(sortSix(x).slice(2,4),[5,5]);
    for(const m of [-5,-2,1,2,5])assert.equal(cmp(1/(m+1),1/m),1);
    keys.push(
      cmp(24/(6/2),24/6/2),cmp(8/13,8/12),cmp(Math.ceil(16/5)*7,28),cmp(9+5,4*3+1),
      cmp((180-44)/2,68),cmp((20*.8+40*.5)/60,.65),cmp(2*4,3+5),varies(2,3,5,3),
      cmp(12/3,12/4),cmp(1/-1,1/-2),cmp((3+5)/(7/4),12/7+20/7),varies(2,0,-8,0),
      cmp(-3/5,-3/4),cmp(((-2)**3)**3,(-2)**6),cmp(5,3),varies(9,4,4,9),
      cmp((360-100)/2,135),cmp((.5**3-.5**4)/(.5-.5**2),.5**2),cmp(2/6,2/8),cmp((4-2)/2,2),
      cmp(9-(-2)**3,5**2-9),cmp(60+21,60*1.35),cmp((sortSix(4)[2]+sortSix(4)[3])/2,5),
      cmp(90-36,36),cmp(rt(2)+rt(14),rt(6)+rt(10)),cmp(Math.abs(-2-3),2-3),varies(64,81,1/64,1/81),
      cmp(2*Math.PI-4*Math.PI/3,2*Math.PI/3),cmp(cycle(17),cycle(3)));
    // 06-5 · different printed #48 on pages 7 and 8.
    const repairs=[20,40,10,50,30];
    const onlyInt=(fn)=>Array.from({length:100},(_,x)=>x+1).filter(fn);
    assert.deepEqual(onlyInt(x=>x>(51-4*x)/7&&51>4*x&&(51-4*x)%7===0),[11]);
    assert.deepEqual([7,8,9,12,15].filter(n=>90%n===0&&90/n>=8),[9]);
    const cubeEnds=[[4,0,2],[0,4,2]];
    keys.push(
      7*(13-5)-36/(9-3),((2+3)**2-(2-3)**2)/(2*3),(7+11+4)/2,6*Math.sin(Math.PI/6),180-2*30,
      3.2*.05/.008,9,Math.floor((3+1/3)/(3/8)),(3+1)/(2-1),
      repairs.filter(x=>x>30).length,6*32-repairs.reduce((a,b)=>a+b),
      (50+30)/(20+40)===4/3?'33⅓%':null,onlyInt(n=>8**(n+1)/4**(n-1)===128)[0],
      (-2+4)/2+(-1+5)/2,'−2/3',4*12/(7-3),3*(12+16)-5*14,(14-2-3*2)/(3+1),
      2*4-0-6,11,'1/'+(7*6/(3*2)),(2*onlyInt(n=>(3*n+2)%7===0)[0]+1)%7,(75-.6*75)+'%',
      (24+36-40)/2,(13-12)+(4+12),onlyInt(n=>n/4>6.5&&n/4<7)[0],
      cubeEnds.flat().reduce((a,b)=>a+b)/2,14*360/(2*(180-110)),((16+6+2)-(16-6+2))/2,
      2*(38-6)-21-17,((Math.cbrt(27)+1)/2+1)**2);
    // Variant 11, pages 1–4. Check geometry with coordinates independent of the artwork.
    const cosAt=(b,c)=>b.reduce((v,x,i)=>v+x*c[i],0)/Math.hypot(...b)/Math.hypot(...c);
    const h11=rt(25-(25/8)**2);
    near11(Math.hypot(9-5-25/8,h11),4);
    near11(cosAt([1,0,1],[1,1,0]),.5);
    function near11(a,b){assert(Math.abs(a-b)<1e-10)}
    keys.push(
      cmp((-2+3)**2,4+9),cmp(6/7*5/9*3/5,6/7*2/9),varies(0,2,2,0),cmp(5+5+4+9,23),
      cmp(Math.log(27)/Math.log(3)-1,rt(5)),cmp(4,3.5),cmp(5*3,4*4),cmp(1/2-1/3,1/9),
      cmp(1/13-1/15,0),cmp(197-60,153-60+197-153),cmp(5*(-2)-4,35-49),cmp(.98*1.02,1),
      cmp(9,9+9),cmp(-36/-85,52/-37),varies(.5,-.5,-.5,.5),cmp(5**2-1,4*3*2),
      cmp(1/-3,-3),cmp(114/2,57),cmp(1+2+2,4),cmp(Math.cbrt(5),rt(3)),
      cmp(60,60),cmp(125-27,64),varies(4,2,-1,2),cmp(23*38,35*25),cmp(180-2*38,100),
      cmp(6**7*5**5,30**6*2),cmp((18/.12)/(12/.18),9/4),cmp(.75**2,.75**3),
      cmp(1.4*60-12,60+15),cmp(-2,0));
    // 04-3. Evaluate independently, including all integer factors and both signs.
    {
      const interval=Array.from({length:16},(_,i)=>i-9);
      const lattice=[2,-2,1]; // f(-2), f(1), f(2) from the plotted vertices
      const op=(x,y)=>x*y-y;
      const divisors=Array.from({length:18},(_,i)=>i+1).filter(i=>18%i===0&&i<18/i);
      const multiples=Array.from({length:24},(_,i)=>i+1).filter(x=>!(x%3)||!(x%4));
      const f29=x=>1-x*x,g29=x=>Math.abs(x+2);
      const last29=n=>Number(7n**BigInt(n)%10n);
      const fact29=n=>n?n*fact29(n-1):1;
      const x29=Math.log(49)/Math.log(36);
      keys.push(
        cmp(7*24/12,24*(7/8-1/4)),cmp(9*((5/3+1)/2)-4,8),cmp(Math.abs(-62+90),152),cmp(37*6/25,37*.23),
        cmp(interval.filter(i=>!(i%2)).length,interval.filter(i=>i%2).length),cmp(lattice[0]*lattice[1],lattice[2]-3),
        cmp(4-3*(2-2)**2,(4-3)*2-2**2),cmp(op(op(3,2),1),op(3,op(2,3))),cmp((-3)**17/(-3)**14,-81),
        cmp(1.5*rt(40/9),rt(10)),cmp(Math.hypot(48*rt(3),48)+96,96*rt(3)),cmp(Math.min(...divisors.map(i=>18/i-i)),4),
        cmp(rt(7**2-4**2),7-4),cmp((10-3)/(3+5),.875),cmp(-2*(-4),-2*5),cmp(6**(x29+1),42),
        cmp(120*52/2,120*52/2),cmp((8-2)/4,(14-4)/7),varies(.45*2,.2*3,.45*(-2),.2*(-3)),
        cmp((fact29(8)-fact29(7))/fact29(6),(fact29(3)+1)**2),cmp(180/Math.PI*Math.atan2(46,65.054-46),70),
        cmp(2*1.01-1,1),cmp(multiples.length/24,1/2),cmp(f29(g29(-4)),g29(f29(-4))),
        cmp(180/Math.PI*Math.atan(rt(3)),60),cmp(3**2,2**2*2),varies(2-(-1),0,-2-1,0),
        cmp(-1+rt(2),3-rt(3)),cmp(last29(2026),last29(2027)),cmp(2*(58**2-Math.PI*58**2/4),Math.PI*58**2/6));
      for(const k of [-5,-2,-1,1,2,5]){
        assert.equal(cmp((4*k-2)/4,(7*k-4)/7),keys[895]);
        assert.equal(cmp((10*k-3*k)/(8*k),.875),keys[891]);
        for(const t of [1,2,7]){
          assert.equal(cmp(Math.abs(-Math.abs(k)+t),t+Math.abs(k)),keys[880]);
          assert.equal(cmp(rt((Math.abs(k)+t)**2-t**2),Math.abs(k)),keys[890]);
        }
      }
    }
    {
      const days=(Date.UTC(2024,2,4)-Date.UTC(2024,1,26))/86400000+1;
      const values=[-7,-3,1,5].filter(x=>(x+7)/2%2===0);
      const options=[[-3,-2],[-2,-1],[0,3],[2,5],[-1,0]].filter(([m,n])=>2*m-n<-3);
      assert.deepEqual(options,[[-3,-2]]);
      const mode=new Map([[20,2],[25,4+3],[30,6],[35,3],[40,1]]);
      const perimeter=[8.4,8.8,9,9.2,9.6].filter(n=>n>2*(3+1.2)&&n<2*(3+1.5));
      assert.deepEqual(perimeter,[8.8]);
      const finish=['C','A','D','B','E'];
      const exp=1+Math.log(5)/Math.log(3);
      keys.push(days-1,Math.floor((430-95)/45),'x−5',60-36/3*4+2,finish[2],
        15*3.7,(125-8)/3,11+2,'(−3,−2)',values.length,
        [...mode.keys()].find(h=>mode.get(h)===Math.max(...mode.values())),4-6/((5+10)/(7-2)),100-20-30,18*60/45,3**(2*exp-1),
        '1/'+(360/(180-60)),perimeter[0],'3/2',(6**2+6**2)/2);
      for(const x of [-3,0,.5,4])assert.equal(2*x-(3-(x-4))+2*(1-x),x-5);
      near11((4-(-2))/(2-(-2)),3/2);
    }
    assert.equal(keys.length,rows.length);
    assert.equal(cmp(Math.abs(4/3-1),.3),keys[497]);
    for(let n=2;n<=12;n++){
      const fact=k=>k?k*fact(k-1):1;
      assert.equal(cmp((fact(n+1)-fact(n))/fact(n-1),n*n),keys[501]);
      const t=n/13;
      const k=n+2;
      assert.equal(cmp(2**(k+1)+2**k,3**k),keys[519]);
      assert.equal(cmp(t**(2+t),t**2),keys[491]);
    }
    rows.forEach((row,i)=>{
      const id='ort26-quant-'+String(i+1).padStart(3,'0');
      assert.equal(row.canonicalId,id);
      assert.equal(row.id,id+'-'+lang);
      for(const key of [templateKey(row),selection.signature(row)])if(key)assert.equal(counts.get(key),1,id);
      assert(row.topicId&&!row.topicId.startsWith('section-')&&row.explanation.length>=55&&!row.practiceOnly,id);
      const expected=Array.isArray(keys[i])?keys[i][edition]:keys[i];
      if(i<30||i>=57&&i<87||i>=117&&i<126||i>=129&&i<150||i>=177&&i<237||i>=264&&i<294||i>=324&&i<354||i>=384&&i<414||i>=434&&i<444||i>=480&&i<520||i>=550&&i<580||i>=610&&i<640||i>=670&&i<700||i>=728&&i<760||i>=788&&i<817||i>=848&&i<908){
        assert.equal(row.sec,'A');
        assert.equal(row.columns.length,2);
        assert.equal(row.options.length,4);
        assert(row.preserveOptionOrder);
        assert.equal(row.answer,expected,id);
      }else{
        assert.equal(row.sec,'B');
        assert.equal(row.options.length,5);
        const matches=Array.from(row.options).filter(x=>typeof expected==='number'?Math.abs(Number(x.replace(',','.').replace('−','-'))-expected)<1e-8:x===expected);
        assert.deepEqual(matches,[row.options[row.answer]],id);
      }
      if(!edition)twins.push(row);
      else {
        assert(selection.testConflicts(row,[twins[i]]),id);
        if(i>=354){
          assert.deepEqual(row.question.match(/[0-9]+/g),twins[i].question.match(/[0-9]+/g),id);
          const shape=svg=>svg?.replace(/aria-label="[^"]*"/u,'').replace(/Морт жүк|Хрупкий груз/u,'fragile');
          assert.equal(shape(row.figure),shape(twins[i].figure),id);
          if(i===358)assert.equal(row.question,'\\(f(t)=|t^2-6|,\\) \\(f(f(-2)-1)-4=?\\)');
        }
        if(i>=177&&i<237||i>=264&&i<294||i>=324&&i<354||i>=384&&i<414||i>=434&&i<444||i>=480&&i<520||i>=550&&i<580||i>=610&&i<640||i>=670&&i<700||i>=728&&i<760||i>=788&&i<817||i>=848&&i<908){
          const paths=x=>x.figure?.replace(/aria-label="[^"]*"/u,'');
          assert.equal(paths(row),paths(twins[i]));
          // KY gives the base first, Russian names the percentage first.
          const numbers=x=>[x.question,...x.columns].map(field=>
            field.replace(/^(?:Половина от )?(\d+)% (?:от|числа) (\d+)$/u,'$2 $1%').match(/[0-9]+/g));
          if(id==='ort26-quant-198')assert.deepEqual(numbers(row),[null,['75','12'],['12','75']]);
          assert.deepEqual(numbers(row),numbers(twins[i]),id);
        }
        for(const k of ['answer','level','topicId'])assert.equal(row[k],twins[i][k]);
        assert.notEqual(row.explanation,twins[i].explanation);
      }
    });
    const figures=rows.map(r=>r.figure).filter(Boolean);
    assert.equal(new Set(figures).size,161+rows.slice(610).filter(r=>r.figure).length-3-3);
    for(const [first,end] of [[820,822],[826,829]]){
      const family=rows.slice(first,end);
      assert(family[0].figure&&family[0].skillFamilyId);
      for(const row of family.slice(1)){
        assert.equal(row.figure,family[0].figure);
        assert.equal(row.skillFamilyId,family[0].skillFamilyId);
        assert(selection.testConflicts(row,[family[0]]));
      }
    }
    assert.deepEqual(rows.slice(640,670).filter(r=>r.figure).map(r=>r.canonicalId),
      [642,648,649,650,651,652,656,670].map(n=>'ort26-quant-'+n));
    assert.equal(new Set(rows.slice(648,652).map(r=>r.figure)).size,1);
    assert.equal(rows.slice(0,610).filter(r=>r.figure).length,170);
    assert.deepEqual(rows.slice(610,640).filter(r=>r.figure).map(r=>r.canonicalId),['ort26-quant-614','ort26-quant-627']);
    assert(selection.testConflicts(rows[237],[rows[238]]));
    assert(selection.testConflicts(rows[156],[rows[157]]));
    assert(selection.testConflicts(rows[34],[rows[35]]));
    for(const index of [95,96,97])assert(selection.testConflicts(rows[index],[rows[94]]));
  }
});

test('27 · full practice shares its picture budget while preferring unseen tasks',()=>{
  const picture={id:'pic',sec:'B',question:'Площадь закрашенного участка',figure:'diagram',topic:'geometry'};
  const plain={id:'plain',sec:'B',question:'Средняя скорость велосипедиста',topic:'arithmetic'};
  const distribution={weights:{geometry:1},classify:q=>q.topic};
  function first(limit,exposures={}){
    return selection.select([picture,plain],1,{distribution,visualTarget:0,visualLimit:limit,
      section:'B',rotationHistory:[],exposures,random:()=>.5})[0].id;
  }
  assert.equal(first(1),'pic');
  assert.equal(first(0),'plain');
  assert.equal(first(0,{plain:1}),'pic');
});
