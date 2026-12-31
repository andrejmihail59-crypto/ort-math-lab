'use strict';

const {test}=require('node:test');
const assert=require('node:assert/strict');
const bank=require('../bank-server');
const managed=require('../managed-question-bank17-server');
const q=require('../question-selection19');
const {valid}=require('../answer-explanation1944');
const {inspect}=require('../question-audit-server');

const iterations=(n,fn)=>Array.from({length:n},(_,i)=>fn(i));
const sum=values=>values.reduce((a,b)=>a+b,0);
const angle=n=>n+'π';
const decimal=n=>String(Number(n.toFixed(8))).replace('.',',');
const compare=pairs=>{
  const r=new Set(pairs.map(([a,b])=>a>b?0:a<b?1:2));
  return r.size===1?[...r][0]:3;
};
const comparisons=[
  [
    [[7*100,39*18]],[[-11*20,-17*13]],[[27*11,99*3]],[[1/3.5,.25],[1/4.5,.25]],
    [[.3/2,.3*2]],[[2/3,1/3],[1/3,2/3]],[[18*12,31*7]],[[.0041*1e5,4.2e2]],
    [[7*3,12*7/4]],[[3/4,4/5],[5/6,6/7]]
  ],
  [
    [[3*-4.9+8,-6],[3*-3+8,-6]],[[9.1,9],[12,9]],[[-2,-3]],[[81/2,40],[81,40]], 
    [[-1.1*2.1,-2],[-2.9*3.8,-2]],[[Math.floor(Math.sqrt(20)),5]],[[5,4],[8,4]],
    [[.5,.5**2],[1.5,1.5**2]],[[10.9,11],[3.1,11]],[[12-7,4],[16-1,4]]
  ],
  [
    [[Math.sqrt(25),7-Math.sqrt(24)]],[[16**3,8**4]],[[5**0+2**(-1),3/2]],[[65,8.1**2]],
    [[(-3)**2,3**2],[(-3)**3,3**3]],[[5,3]],[[4*3,4*3+1]],[[121/100,121/100]],
    [[Math.abs(-9),-9]],[[2,3-1]]
  ],
  [
    [[.7*1.3,1]],[[50-40,(50-40)/40*100]],[[.2+.8*.25,.4]],[[90/500,.2]],
    [[(75*2+45)/3,60],[(75+45*2)/3,60]],[[1000+200-120,1100]],[[.15*800,120]],
    [[40/160,40/200]],[[25/125,25/100]],[[100-100/1.25,25]]
  ],
  [
    [[9*8/2,9*8/2]],[[14*6-(14-8)*6/2,64]],[[9*4/2,6*6/2]],[[2*(3+13),2*(6+8)]],
    [[10**2/2,60]],[[25/9,2.5]],[[Math.PI,2],[Math.PI/2,Math.SQRT2]],[[9/4,3/2]],[[15*6/10,8]],[[6*6*8,6*6*6]]
  ],
  [
    [[2*3**2+1,(2*3+1)**2]],[[-2+2,0]],[[2-5,-10-(-7)]],[[11-4,8-7]],[[12/4,4/4]],
    [[-4,-3]],[[1/-2+1/2,1]],[[(-5)**4-3*25+2,5**4-3*25+2]],[[3,2]],[[3,2],[1,2]]
  ],
  [
    [[5,45/5]],[[13+8,20]],[[19-8,9-(-2)]],[[6,7],[8,7]],[[20/50,.35]],
    [[2,(2+6)/2]],[[144/9,15]],[[(14*5-5)/5,13]],[[6,4]],[[(9+11)/2,9]]
  ],
  [
    [[Math.floor(39/4),10]],[[8*7,54]],[[4*5%2,1]],[[[1,3,9].length,4]],[[7**4%10,3**4%10]],
    [[iterations(7,i=>i+1).filter(a=>a<8-a).length,3]],[[5%5,2]],[[7%3,1],[5%3,1]],[[42,40]],[[33/3,11]]
  ],
  [
    [[.25,.5]],[[2/6,3/6]],[[2/4,3/5]],[[7/28,9/36]],[[1-4/9,.5]],
    [[3/6,.5]],[[.25,.5],[.75,.5]],[[1/30,3/30]],[[10/50,.2]],[[.8*.4,.8*.6]]
  ],
  [
    [[90*60/1000,5]],[[.09*1e4,950]],[[5/8*60,37.5]],[[90*32,115*24]],[[7*50000/1e5,4]],
    [[.018*1000,17]],[[1/(1/9+1/18),7]],[[40,70],[80,35]],[[5/12*360,149]],[[75,72]]
  ]
].flat().map(compare);
const exercises=[
  [24/(1.8-1.2),(45+30)/6,(240+360)/20,(48+32)*60/(40+10+30),4/(1/3+1/5),3600/2.4,
    720/(112+128),(82-66)*60/20,72*(54/3)/(72-54),(.5*25-10.5)*60/(25-5)],
  [4.5*2/9,100*72/200+'%',1260*12/720,2700*8/108,(.55*6-.4*6)/(1-.55),24/(5-3)*(5+3),
    11*20000/1e5+.35,'16⅔%',(.06*50)*(.09*50),9000/(2/3*.75)],
  [(350-23*10)/10,((54/2-5)/2)*((54/2+5)/2),8/(3-2), (450+25*60)/(90+60),
    (Math.sqrt(3**2+4*180)-3)/2,((5+9)+(5-9))/2,9-3,150/(70-45),Math.floor((700-370)/45),(120/2-10)/2],
  [18*8/4,20*14-16*10,144/48,2*Math.sqrt(13**2-5**2),26*1.5/2,112*5/8,96*2/8-9,
    18*(27-11),2*(7+Math.sqrt(25**2-7**2)),angle(81*(360-160)/360)],
  [iterations(181,i=>i).find(i=>i&&i%9===0&&i%12===0&&i%15===0),4*3*2*2,
    iterations(29,i=>41+i).find(i=>i%6===5&&i%7===3),2*4*3,48*60/12**2,
    40-(22+19-8),95/5+4,3**6,7,8*7/2],
  ['15/56','1/9','37/64','9/13','1/3',6*5/2,.6*(1-.3)+(1-.6)*.3,'5/14',4*(6*12-2),'3/5'],
  [[13,4,17,6,5,10,9].sort((a,b)=>a-b)[3],37*4-24-41-36,.4*80+.25*64+.35*92,(9*6-42)/(12-9),
    16*(85-81)/(81-73),20+3-14,Math.round(144/220*100)+'%',Math.max(17,18,22)-Math.min(17,18,22),(192-132)/2,9],
  [(9+5)/(4-2),(17-5)/(6+2)===1.5?'3/2':'error',(120-30)/20,18/Math.sqrt(162/18),sum(iterations(8,n=>3+n*4)),
    (1+3)-(1-3),3**2+2,19+3*(19-7)/(6-2),160/2**4,sum(iterations(6,n=>28-3*n))],
  [600/(180/12+180/18),(1-3*(1/12+1/18))*12,1/(1/8-1/24),6*35+4*45,8*15/12,
    1/(1/6-1/10),2*5/(1/12+1/18),30+(9-30/6)*9,15+4*(24-6),(1-4/16)/(1/16+1/24)],
  [(-4+7)+(6-9),Math.abs((7-1)/2),Math.hypot(9,12),6*7/2,-(-6)-2,8*12*18/2**3,'5√3',5+6/3,angle(2*4*9),6*6**2-4]
].flat();

test('all 200 new math designs have valid solutions, independently checked answers and distinct structures',()=>{
  const active=managed.teacherRows(null,'ky');
  const rows=active.filter(row=>/^ort216-[ab]-/.test(row.id));
  assert.equal(rows.length,200);
  assert.deepEqual(inspect(rows,'ky').findings,[]);
  const old=active.filter(row=>!/^ort216-/.test(row.id));
  for (const [index,row] of rows.entries()) {
    assert.equal(bank.byId[row.topicId]?.sec,row.sec,row.id);
    assert(valid(row,row.solution),row.id);
    assert(!q.conflicts(row,old),row.id);
    assert(!q.conflicts(row,rows.slice(0,index)),row.id);
  }
  const a=rows.filter(row=>row.sec==='A'), b=rows.filter(row=>row.sec==='B');
  assert.equal(a.length,100);
  assert.equal(b.length,100);
  assert(a.every(row=>row.columns?.length===2&&row.preserveOptionOrder));
  assert.deepEqual(a.map(row=>row.answer),comparisons);
  for (const [i,row] of b.entries()) {
    const expected=typeof exercises[i]==='number'?decimal(exercises[i]):exercises[i];
    assert.equal(row.options[row.answer].replace(/\s/g,''),expected,row.id);
  }
  assert(a.some(row=>row.figure?.startsWith('<svg')));
  assert(b.some(row=>row.figure?.startsWith('<table')));
});

test('the 210 Kyrgyz originals have structured explanations, evidence and distinct choices',()=>{
  const active=managed.teacherRows(null,'ky');
  const rows=active.filter(row=>String(row.id).startsWith('ort216-ky-'));
  assert.equal(rows.length,210);
  assert.deepEqual(inspect(rows,'ky').findings,[]);
  const old=active.filter(row=>!String(row.id).startsWith('ort216-ky-'));
  const groups=new Map(), passages=new Map();
  const counts={analogy:0,completion:0,D:0,E:0};
  for (const [i,row] of rows.entries()) {
    assert.equal(bank.byId[row.topicId]?.sec,row.sec,row.id);
    assert(valid(row,row.solution),row.id);
    assert.equal(row.options.length,4);
    assert.equal(row.solution.options[row.answer],row.solution.reason);
    assert(!q.conflicts(row,old),row.id);
    assert(!q.conflicts(row,rows.slice(0,i)),row.id);
    const kind=row.kind || row.sec;
    counts[kind]++;
    groups.set(row.skillFamilyId,(groups.get(row.skillFamilyId)||0)+1);
    if (kind==='completion') {
      const inserts=row.options[row.answer].split(' / ');
      let next=0;
      const filled=row.question.replace(/____/g,()=>inserts[next++]).replace(/ +([.,;])/g,'$1');
      assert.equal(next,inserts.length,row.id);
      assert.equal(row.solution.filled,filled,row.id);
      assert(!filled.includes('undefined'),row.id);
    }
    if (kind==='D') passages.set(row.passageId,(passages.get(row.passageId)||0)+1);
  }
  assert.deepEqual(counts,{analogy:60,completion:50,D:50,E:50});
  assert.equal(groups.size,21);
  assert([...groups.values()].every(count=>count===10));
  assert.equal(passages.size,10);
  assert([...passages.values()].every(count=>count===5));
});

test('ten consecutive tests exhaust each new family without same-form or recent repeats',()=>{
  const rows=managed.teacherRows(null,'ky').filter(row=>String(row.id).startsWith('ort216-'));
  const groups=[
    ['A',rows.filter(row=>row.sec==='A'),10],
    ['B',rows.filter(row=>row.sec==='B'),10],
    ['C',rows.filter(row=>row.sec==='C'),11],
    ['D',rows.filter(row=>row.sec==='D'),5],
    ['E',rows.filter(row=>row.sec==='E'),5]
  ];
  for (const [section,pool,size] of groups) {
    const exposures={}, previous=[];
    const passages=new Set();
    for (let turn=0;turn<10;turn++) {
      const preferences={section,language:'ky',exposures,seen:q.recentPractice(previous),rotationHistory:pool,random:()=>0};
      const chosen=q.scoped(pool,size,preferences);
      const ids=chosen.map(q.canonical);
      assert.equal(chosen.length,size,section);
      assert.equal(new Set(chosen.map(row=>row.skillFamilyId)).size,size,section);
      if(section==='D') {
        assert.equal(new Set(chosen.map(row=>row.passageId)).size,1);
        assert(!passages.has(chosen[0].passageId),chosen[0].id);
        passages.add(chosen[0].passageId);
      }
      for (const id of ids) {
        assert(!Object.hasOwn(exposures,id),id);
        exposures[id]=1;
      }
      previous.push(ids);
    }
    assert.equal(Object.keys(exposures).length,pool.length,section);
  }
  const full=q.mock(managed.teacherRows(null,'ky'),30,{language:'ky',full:true,exposures:{},rotationHistory:[],random:()=>0});
  assert.deepEqual(full.available,[30,30,30,30,30]);
  assert(!full.selected.some(row=>row.practiceOnly));
  assert(full.selected.every((row,i)=>!q.testConflicts(row,full.selected.slice(0,i))));
});
