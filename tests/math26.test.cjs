'use strict';
const assert=require('node:assert/strict'),test=require('node:test');
const bank=require('../managed-question-bank17-server'),audit=require('../question-audit-server');
const selection=require('../question-selection19'),exam=require('../exam25-server');

const eq=(x,y)=>Math.abs(x-y)<1e-8;
const cmp=(a,b)=>eq(a,b)?2:a>b?0:1;
function variable(...samples){
  assert(new Set(samples.map(([a,b])=>cmp(a,b))).size>1);
  return 3;
}
const root=Math.sqrt;
const comparisons=[
  cmp(.7-.09,.609),cmp(-25,25-50),cmp(12.5*3.6,46),cmp(1-1/38,.975),cmp(180-35,90+55),
  cmp(7/12/.35,1+2/3),variable([-8,-2],[-2,-8]),cmp(1.8-7/6,.63),cmp(60/2,60),cmp(Math.log2(32/4),root(10)),
  cmp(root(.25),root(.09)+root(.16)),variable([.5,1],[2,1]),cmp(-3*(-8/2),11),cmp(root(45)-root(20),5/root(5)),
  cmp(Math.hypot((17-7)/2,12),(17+7)/2),cmp((11/3)/(11/3-3),5),cmp(.04**7*25**6,.2),
  cmp(.5*.5,.5*.5),variable([Math.abs(4+3),4],[Math.abs(4-3),4]),cmp(1,-1),
  cmp(root(3*12)+root(3*9),12),cmp(1.25*.8,1),cmp((-5+7)/2,1.5),variable([12,13],[13.5,13]),
  cmp(1-2*(1-2*3),4*3),cmp(1,.8),cmp((-2-3)**2+3,(3+2)**2-2),cmp(Math.hypot(8,6)*5,8*6),
  variable([2,1],[-2,-1]),cmp((5040+720)/120,64-16)
];
const range=(lo,hi)=>Array.from({length:hi-lo+1},(_,i)=>lo+i);
const sum=xs=>xs.reduce((a,b)=>a+b,0);
const integers=range(-30,40);
const dice=range(1,6).flatMap(a=>range(1,6).map(b=>[a,b])).filter(([a,b])=>a+b===8);
const problems=[
  (72036-36)/48,10+20,20/5,100-15-10-10-20-20-5,((3*5+1)/2+4)/3,
  (13+7)*3/5,54/(3**2-6)-4*3,range(10,99).filter(n=>!(n%2)&&Math.floor(n/10)+n%10===11).length,
  5/8-(1/3)/(2/3),4*Math.hypot(8,15),
  [7.69,7.96,8.02,8.04,8.30].find(n=>Math.abs(n-8)*10<=.3),(180-110)/2+'°',root(7.2/.05),
  (3**9-3**7)/(3**6+3**5),4**2-2**2,2*(4+3)*root(48/3),
  (30-2*3)*.75+3,18/.75/.6,'a²+bc',Math.cbrt(125)+6-2,
  [9,20].find(b=>b<(38-b)/2*2),(root(11)+root(3))**2+(root(11)-root(3))**2,
  Math.hypot(8,6)**2/4+'π',[70,72,75,78,80].find(n=>n/6>12&&n/6<13),
  [5,6,7].reduce(v=>Math.abs(2*v-7),6),(100-36)/4,42/.1*(.85+.75),root(17**2-120),
  Math.min(...range(2,27).flatMap(a=>range(2,9).filter(b=>a**b===729).map(b=>a+b))),'3√3',
  (49-29)/2,integers.find(x=>x>0&&(x-3)*(x+5)===9),
  integers.filter(x=>Math.abs(x-2)+Math.abs(x+4)===6).length,sum(integers.filter(x=>-7<=3-2*x&&3-2*x<5)),
  integers.find(x=>x<0&&1/(x-1)-1/(x+1)===.25),3*((5+1)/2)**2+1,2**2+7**2,
  integers.find(x=>root(x+7)+root(x-2)===9),(2+root(3))**3+(2-root(3))**3,3-1,
  8+(12-3)*(23-8)/5,6/(-root(54/6)),13*26/2,Number(7n**103n%10n),
  Math.max(...range(1,84).filter(n=>!(84%n||126%n))),range(1,300).filter(n=>!(n%18||n%24)).length,
  1/(1/4-1/6),2/(1/40+1/60),400-400*.15/.24,82/(3/5+7/2),
  (4*3+3*2)/(7*6),120-2*24,integers.find(x=>{
    const a=[2,5,9,14,18,x].sort((a,b)=>a-b);
    return a[2]+a[3]===20;
  }),19+15-(32-5),(3*2+6*3+8*5)/10,8*(25000/100)**2/10000,
  (40*6-4*30-40*.5)+'°',5/root(13**2-25),.5**2-1,root(2**3+1),
  10**2-6**2+'π',75*(1-(2/5)**2),28/4,360/(180/9),5-2*9/6,
  (17+21+24)/2-24,(180+420)/(180/12),dice.filter(([a,b])=>a*b===15).length/dice.length,
  [30,32,34,36,38].find(n=>(n-1)%3===0),12/2
];

function number(text){
  const [n,d='1']=text.replace('−','-').replace(',','.').split('/');
  return Number(n)/Number(d);
}
test('Both math editions match 30 comparisons and 70 solved problems with no repeated stems or templates',()=>{
  assert.equal(comparisons.length,30);
  assert.equal(problems.length,70);
  const pairs=[];
  for(const language of ['ky','ru']){
    const pool=bank.teacherRows(null,language);
    const rows=pool.filter(q=>String(q.id).startsWith('ort26-math-')).sort((a,b)=>a.id.localeCompare(b.id));
    assert.equal(rows.length,100);
    assert.deepEqual(audit.inspect(rows,language).findings,[]);
    const counts=new Map();
    for(const q of pool)for(const k of [audit.templateKey(q),selection.signature(q)])if(k)counts.set(k,1+(counts.get(k)||0));
    for(const [i,row] of rows.entries()){
      const id='ort26-math-'+String(i+1).padStart(3,'0');
      assert.equal(selection.canonical(row),id);
      assert.equal(row.id,id+'-'+language);
      for(const k of [audit.templateKey(row),selection.signature(row)])if(k)assert.equal(counts.get(k),1,id);
      assert(row.explanation.length>=55,id);
      assert(!row.practiceOnly,id);
      if(i<30){
        assert.equal(row.columns.length,2);
        assert.equal(row.options.length,4);
        assert(row.preserveOptionOrder);
        assert.equal(row.answer,comparisons[i],id);
      }else{
        assert.equal(row.options.length,5);
        const expected=problems[i-30];
        const matches=Array.from(row.options).filter(o=>typeof expected==='string'?o===expected:eq(number(o),expected));
        assert.deepEqual(matches,[row.options[row.answer]],id);
      }
      if(row.figure)assert.match(row.figure,/^(<svg .*aria-label="[^"]+"|<table class="pt-table">)/u,id);
      if(language==='ky')pairs.push(row);
      else {
        assert(selection.testConflicts(row,[pairs[i]]),id);
        for(const k of ['topic','level','answer','sec'])assert.equal(row[k],pairs[i][k],id);
        assert.notEqual(row.explanation,pairs[i].explanation);
      }
    }
    assert(selection.testConflicts(rows[31],[rows[32]]));
    assert(selection.testConflicts(rows[33],[rows[31]]));
    assert.equal(exam.counts(rows).illustratedIds,26);
  }
});
