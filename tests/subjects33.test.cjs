'use strict';
const assert=require('node:assert/strict'), test=require('node:test');
const bank=require('../subjects-server'), additions=require('../subject-additions33');
const {gradeSubject}=require('../learning16-server');
const keys={math:'213',physics:'221210310231203210312023102130213',chemistry:'102120310231203213012301203210321',biology:'103',history:'201',english:'230',kyrgyz:'130',russian:'201',geography:'312120312031221301230123021230210'};
test('33 · new subject editions retain answer order and actual server scoring',()=>{
  for(const [subject,answers] of Object.entries(keys)){
    const qs=additions.filter(q=>q.subject===subject);
    assert.equal(qs.map(q=>q.answerIndex).join(''),answers,subject);
    for(const q of qs){
      const index=bank[subject].rows.findIndex(x=>x[6]===q.id);
      const row=bank[subject].rows[index];
      assert(bank[subject].activeRows.includes(row));
      for(const [edition,version] of [[row,q.ky],[bank.translation(row),q.ru]]){
        assert.equal(edition[1],version.question);
        assert.deepEqual([...edition[2]],version.options);
        assert.equal(edition[4],version.explanation);
        assert(edition[4].length>=40);
        assert.equal(edition[3],q.answerIndex);
      }
      for(let j=0;j<4;j++){
        const result=gradeSubject({id:crypto.randomUUID(),subject,responses:[[index,j]],elapsed:10});
        assert.equal(result.correct,Number(j===q.answerIndex));
      }
    }
  }
});
test('33 · independent calculations for subjects and measurements in SVG space',()=>{
  const pick=(s,i)=>additions.find(q=>q.id==='ort33-'+s+'-00'+i);
  function check(s,i,v){
    const q=pick(s,i);
    for(const lang of ['ky','ru'])assert.equal(q[lang].options[q.answerIndex],String(v),q.id);
  }
  assert.match(pick('math',1).svg,/M25 154L115 34L275 154ZM115 34V154/);
  assert.equal((25-115)*(275-115)+(154-34)**2,0);
  check('math',1,(120+Math.hypot(90,120))/10);
  const alpha=Math.PI-Math.asin(3/5);
  check('math',2,Math.round(25*(Math.cos(2*alpha)-Math.sin(2*alpha)))+'/25');
  check('math',3,Math.log2((3-1)*(5-3)));
  const graph=pick('physics',1).svg.match(/M41 39H117L231 159H269/);
  assert(graph);
  const speed=t=>t<2?4:t>5?-2:8-2*t;
  let d=0,s=0;
  for(let t=0;t<6;t++){const v=(speed(t)+speed(t+1))/2;d+=v;s+=Math.abs(v)}
  check('physics',1,(s-Math.abs(d))+' м');
  check('physics',3,1/(1/30+1/60)+' см');
  check('chemistry',1,12-2*(12+6-14)+' л');
  check('chemistry',2,60-35);
  assert.match(pick('geography',1).svg,/M35 121L115 41L195 101L275 21/);
  const heights=[121,41,101,21].map(y=>500+(121-y)*2.5);
  check('geography',1,heights.reduce((a,h,i)=>a+Math.max(0,h-(heights[i-1]??h)),0)+' м');
  check('geography',3,'1:'+8*75/12+' 000');
});

function verifySeries(subject,expected){
  assert.equal(expected.length,30);
  expected.forEach((value,i)=>{
    const id='ort33-'+subject+'-'+String(i+4).padStart(3,'0');
    const q=additions.find(q=>q.id===id);
    for(const version of [q.ky,q.ru]){
      const correct=version.options[q.answerIndex];
      if(typeof value==='number'){
        const number=parseFloat(correct.replace(/^1:/,'').replaceAll(' ','').replace('−','-').replace(',','.'));
        assert(Math.abs(number-value)<1e-8,id+' '+correct+' vs '+value);
      }else assert(value.includes(correct),id+' '+correct);
    }
  });
}
test('33 · geographic scales, solar times, bearings and altitude profile',()=>{
  verifySeries('geography',[
    18*.5/4.5,[100000,200000,250000,500000].find(n=>3600000/n<=16),.2*10000/1000,
    (6.5/5-1)*100,(6+4/2)*(4*.25)**2,2*(3+5)*20-4,Math.hypot(6,8),7.5/3,6/4*6.5,60/.04*100/5,
    ['50° ч. у.','50° в. д.'],20*111*Math.cos(Math.PI/3),38+180,['02:30'],42+48/60,180-80-15,
    ['42° т. к.','42° с. ш.'],(315+80)%360,['Түндүк-чыгышта','На северо-востоке'],['42°35′'],
    1873,-28-74,(1520-1320)/80,1050-(900+360/3),['Түштүккө','На юг'],['Чыгышка','На восток'],
    1600+(137-109)*40/28,900+12/.6*100,1381,1440+.4*60
  ]);
  assert.match(additions.find(q=>q.id==='ort33-geography-030').svg,/L124 25L180 109L240 53/);
});

test('33 · mechanics, thermodynamics, optics and electricity in SI units',()=>{
  const parallel=1/(1/6+1/3);
  verifySeries('physics',[
    2/(1/30+1/60),(7-3)/2,2*50/20,5*(9-4),24/60,9/2,50*(10-2),
    100*200/(50*5),100*(.06**2-.02**2),(60+80*.5)/2,25*16,1000*18/6,
    (2*80+3*20)/5,4200*2*30/840,50*2.3,150*400/300,60/120,3/(1/3),
    18*parallel/(4+parallel)/6,(12-10)/2,20/5,2/(1/3)**2,1/(1/12-1/18),
    Math.round(1000/(5-2))/10,2*7,600/1.5,60/Math.sqrt(4),340*.9,1240/2.5,8/2
  ]);
  assert.match(additions.find(q=>q.id==='ort33-physics-022').svg,/M105 82H137V40/);
});

test('33 · atomic structure, composition, charge, mole and volume balances',()=>{
  verifySeries('chemistry',[
    2+8+6,.8*11+.2*10,['K⁺'],['Li < Na < K'],['CH₂O'],100*28/(28+4+48),['CO₂'],1+2,
    (14-2)/2,['Zn'],1+3+2+3,25*.8*44/100,.25*8,4-9/3,(120*5+80*20)/200,
    (180*.25-18)/.75,1200*.1/40,2*20/100*25/200,['BaCl₂ + K₂SO₄'],25*.2*2/.5,
    10**(5-3),['K₂O'],['2NO₂ ⇌ N₂O₄'],3/(2*.5**2),['CH₃–CH₂–CH₂–CH₃'],(14-8)/2,
    6*(3+8/4),['CO₂'],6-4,.2*(2+3)
  ]);
});
