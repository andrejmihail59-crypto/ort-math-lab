'use strict';

const assert = require('node:assert/strict');
const { test } = require('node:test');
const bank = require('../bank-server');
const managed = require('../managed-question-bank17-server');
const subjects = require('../subjects-server');
const quality = require('../question-selection19');
const review = require('../answer-explanation1944');
const archive = require('../legacy-archive17');

const hasNewId = row => String(row.id).startsWith('ort214-');
const range = (first,last) => Array.from({length:last-first+1},(_,i)=>first+i);
const compare = (a,b) => a>b?0:a<b?1:2;
const compares = pairs => new Set(pairs.map(([a,b])=>compare(a,b))).size>1 ? 3 : compare(...pairs[0]);

test('every new bilingual mathematics assignment has an independently derived answer',()=>{
  const expected = {
    'two-plans':range(1,30).find(n=>120+15*n-(30*Math.min(n,8)+10*Math.max(n-8,0))===20),
    'walk-on-graph':[0,4,4,1].slice(1).reduce((sum,y,i)=>sum+Math.abs(y-[0,4,4][i]),0),
    'nested-rectangle':range(0,3).filter(x=>(12-2*x)*(8-2*x)===60).map(x=>20-4*x)[0],
    'inventory-table':null,
    'excluded-reservations':range(1,5).find(ch=>ch>3 && range(2,4).some(b=>b!==3 && b!==ch &&
      range(2,5).some(a=>a!==3 && a!==ch && a<b))),
    'signed-telescope':compares([[-2,-1,3],[0,7,-7]].map(([a,b,c])=>[a*a+b*b+c*c,-2*(a*b+b*c+c*a)])),
    'equal-triangle-cut':compare(3*7/2,2*7/2),
    'reciprocal-gap':compares([[1,7],[4,4]].map(([a,b])=>[1/(a*b),1/12])),
    'table-unknown-median':compare(([2,2,2,5,5,9][2]+5)/2,(3*2+2*5+9)/6),
    'circular-chimes':range(0,100).find(n=>n>=8 && n%7===0 && (n-8)%12===0),
    'committee-intersection':range(0,3).flatMap(i=>range(0,3).filter(j=>i!==j && (i>1 || j>1))).length,
    'flat-fee-bundle':compare(4*700*.8,4*700-800+150),
    'stairs-invariant':range(0,2).find(b=>(11-5*b)%3===0),
    'trapezoid-diagonal':2*Math.max(12,16)/4,
    'evidence-weighted-table':Math.round(100*((8+15+4)/(10+30+4)-(8+15)/(10+30))),
    'graph-two-levels':compare((3-1)/2+2+(5-3),5),
    'paired-coupons':(17+16-(30-6))-(17-(17+16-(30-6))),
    'parity-seat-gap':compares(range(0,3).map(n=>[(n*n+n)%4,0]))
  };
  for (const language of ['ky','ru']) {
    const rows=managed.teacherRows(null,language).filter(row=>hasNewId(row)&&['A','B'].includes(row.sec));
    assert.equal(rows.length,Object.keys(expected).length);
    for (const row of rows) {
      const id=row.canonicalId.replace('ort214-','');
      assert(Object.hasOwn(expected,id),id);
      assert(review.valid(row,row.solution),row.id);
      assert.equal(bank.byId[row.topicId].sec,row.sec,row.id);
      if (row.sec==='A') assert.equal(row.answer,expected[id],row.id);
      else if (id==='inventory-table') {
        assert.notEqual((18+26+42)%3,0);
        assert.equal(row.options[row.answer],language==='ky'?'Шарт аткарылбайт':'Условие невозможно');
      } else assert.equal(Number(row.options[row.answer]),expected[id],row.id);
    }
  }
});

test('new Kyrgyz originals have structured solutions, keep reading passages intact and retire low-value patterns',()=>{
  const all=managed.teacherRows(null,'ky');
  const rows=all.filter(row=>hasNewId(row)&&['C','D','E'].includes(row.sec));
  assert.equal(rows.length,73);
  for (const row of rows) {
    assert(review.valid(row,row.solution),row.id);
    assert.equal(row.options.length,4);
    assert.equal(new Set(row.solution.options).size,4);
    assert.equal(bank.byId[row.topicId].sec,row.sec,row.id);
    if (row.kind==='completion') {
      const insert=row.options[row.answer].split(' / ');
      let i=0;
      assert.equal(row.question.replace(/____/g,()=>insert[i++]).replace(/ +([.,])/g,'$1'),row.solution.filled);
    }
    if (row.sec==='D') {
      assert(row.practiceOnly);
      assert(review.evidenceRanges(row.passage,row.solution.evidence).every(Boolean),row.id);
    }
  }
  const groups=new Map();
  for (const row of rows.filter(row=>row.passageId)) groups.set(row.passageId,(groups.get(row.passageId)||0)+1);
  assert.deepEqual([...groups.values()],[10,10,10]);
  const exam=quality.mock(all,30,{full:true,language:'ky',exposures:{}});
  assert.deepEqual(exam.available,[30,30,30,30,30]);
  assert(!exam.selected.some(row=>row.practiceOnly));
  const verbal=exam.selected.filter(row=>row.sec==='C');
  assert.equal(verbal.filter(row=>row.kind==='completion'||/^(complete|contrast|cause)/u.test(row.topicId)).length,10);
  assert(archive.ky.includes('1211320') && archive.ky.includes('710304'));
  const restored=bank.all.find(row=>row.id===1211320);
  assert.equal(restored.options[restored.answer],'Илик');
  assert(!all.some(row=>row.id===restored.id));
  assert.equal(subjects.kyrgyz.activeRows.filter(row=>row[6]?.startsWith('kyrgyz-practice214-')).length,8);
  assert.equal(subjects.math.activeRows.filter(row=>row[6]?.startsWith('math-practice214-')).length,6);
});

test('recent wording, solution families and passages rotate before exposure frequency; grade evidence controls maths difficulty',()=>{
  const example=(id,family,question,level='Кыйын')=>({id,sec:'B',question,templateFamilyId:family,level});
  const archived=example('old','number-change','3x=6');
  const clone=example('copy','number-change','4x=12');
  const fresh=example('fresh','other','Аянттын айырмасы канча?');
  assert.equal(quality.select([clone,fresh],1,{seen:['old'],exposures:{old:1,fresh:2},rotationHistory:[archived]})[0].id,'fresh');
  assert.equal(quality.select([clone],1,{seen:['old'],exposures:{old:1},rotationHistory:[archived]})[0].id,'copy');
  const first={id:'p-old',sec:'D',passageId:'one',passage:'Мурун окулган текст.',question:'Биринчи суроо?'};
  const other={...first,id:'p-other',question:'Экинчи суроо?'};
  const newer={...first,id:'p-new',passageId:'two',passage:'Жаңы текст.'};
  assert.equal(quality.reading([other,newer],1,{seen:[first.id],exposures:{[first.id]:1,[newer.id]:3},
    rotationHistory:[first]})[0].id,newer.id);
  assert.deepEqual(quality.recentPractice([['old'],['one'],['two'],['two','three']]),['one','two','three']);
  const results=range(1,4).map(n=>({mode:'quick',completedAt:'2026-12-0'+n,breakdown:[{id:'B',total:8,correct:8}]}));
  assert.equal(quality.mathReadiness([]),2);
  assert.equal(quality.mathReadiness(results.slice(0,3)),3);
  assert.equal(quality.mathReadiness(results),4);
  const difficultyPool=[example('base','base','Биринчи ыкма.','Орто'),example('advanced','hard','Башка ыкма.','Өтө кыйын')];
  assert.equal(quality.scoped(difficultyPool,1,{section:'B',exposures:{},rotationHistory:[],targetLevel:4})[0].id,'advanced');
  assert.equal(quality.scoped(difficultyPool,1,{section:'B',level:'Орто',exposures:{},rotationHistory:[],targetLevel:4})[0].id,'base');
});
