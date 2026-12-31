'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const quality = require('../question-selection19');
const evidence = require('../ceatm192');
const { mockAudit, report } = require('../tools/topic-audit192.cjs');
const authored = require('../ort192-math');
const managed = require('../managed-question-bank17-server');

test('CEATM observations keep A and B distinct and exclude missing public items', () => {
  assert.equal(evidence.items.length,238);
  assert(!evidence.items.some(row=>row.variant===62 && [56,57].includes(row.number)));
  assert.equal(Object.values(evidence.byLanguage.ky.B).reduce((total,n)=>total+n),58);
  assert.notDeepEqual(evidence.byLanguage.ky.A,evidence.byLanguage.ky.B);
  for (const language of ['ky','ru']) {
    for (const row of evidence.verbal[language].C) assert.equal(row.analogy+row.completion,30);
  }
});

test('27 originals have unique shared bilingual IDs and independently reproduced answers', () => {
  const cmp=(a,b)=>a>b?0:a<b?1:2;
  const parityChoices = [-4,-2,0,3,7].map(n=>(n*(n+1)+1)%2);
  const caseOrder = [cmp(1,3),cmp(3,1)];
  const digits = set=>set.flatMap(a=>set.map(b=>10*a+b)).filter(n=>n>=10 && n%2===0).length;
  const answers = [
    parityChoices.every(n=>n===1)?2:-1,cmp((2+3+4+11)/4,(3+4)/2),cmp(25/4,7),
    new Set(caseOrder).size===2?3:-1,cmp((9+2)*(9-3)+4,(9+1)*(9-2)),
    cmp(5*4,7*3),cmp(3-2*(3-2),3-4),cmp(180*3/5,100),cmp(9/3,4),cmp(100/2,50),
    [-3,-4,-9].every(x=>1/x>-.5)?0:-1,cmp(digits([1,2,3]),digits([0,1,2,3])),
    '7/8',String(42/(15-32/4)),String(12/(6/12+6/6)),String(3*(2+4)/2),String(7+4/2),
    String(8**2/2),String((6*(6-3))/2),String(60/(6*4/2)),
    '4/5',String(18-(16-5)),String(Array.from({length:30},(_,i)=>i+1).filter(n=>n%4===0 && n%6===0).length),
    '40%',String((2*1+3)+(2*1-4)),String(3+2*2+2*1),String((8+10)/3)
  ];
  for (const [language,rows] of Object.entries(authored)) {
    assert.equal(rows.length,27);
    assert.deepEqual(rows.map(row=>row.sec==='A'?row.answer:row.options[row.answer]),answers);
    assert.deepEqual(require('../question-audit-server').inspect(rows,language).findings,[]);
    assert.equal(new Set(rows.map(quality.family)).size,27);
  }
  assert.deepEqual(authored.ky.map(quality.canonical),authored.ru.map(quality.canonical));
});

test('math uses unfamiliar items and detects symbolic letter-only clones', () => {
  const a={id:1,sec:'A',question:'Эгерде x > 0',columns:['x + 2','2x']};
  const b={id:2,sec:'A',question:'Эгерде t > 0',columns:['t + 3','3t']};
  assert.equal(quality.family(a),quality.family(b));
  assert(quality.conflicts(a,[b]));
  const rows=managed.teacherRows(null,'ky').filter(row=>row.sec==='A');
  const seen=rows.slice(0,5).map(quality.canonical);
  assert(quality.select(rows,5,{seen}).every(row=>!seen.includes(quality.canonical(row))));
});

test('at least twenty complete mock runs cover both languages with no archived or duplicate families', () => {
  const rows = mockAudit();
  assert(rows.filter(row=>row.complete).length>=20);
  assert(rows.some(row=>row.language==='ru' && row.kind==='five' && row.complete));
  assert(rows.some(row=>row.kind==='math' && row.requested===30 && row.complete));
  const constrained=managed.teacherRows(null,'ky').filter(row=>row.sec!=='A');
  assert.equal(quality.mock(constrained,30,{language:'ky',full:true,exposures:{}}).available[0],0);
  assert(rows.every(row=>row.archived===0 && row.repeatedIds===0 && row.repeatedFamilies===0));
  for (const row of report().sections) {
    assert.equal(row.total,Object.values(row.totals).reduce((a,b)=>a+b,0));
    assert(row.topics.some(topic=>topic.unique===0));
  }
});
