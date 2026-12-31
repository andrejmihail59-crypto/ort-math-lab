'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const all = require('../bank-server');
const rows194 = require('../ort194-questions');
const managed = require('../managed-question-bank17-server');
const { coverage } = require('../topic-audit192-server');
const { inspect } = require('../question-audit-server');
const { conflicts, family, canonical, reading } = require('../question-selection19');

test('61 original assignments preserve the five sections and their own answer keys in both lanes', () => {
  const compare=(a,b)=>a>b?0:a<b?1:2;
  const math = [
    compare((8-3)**2,8**2-3**2),compare((2+7)/2,9/2),compare(1.2*.8,1),
    String(((1+5)/2)*((1-5)/2)),String(15/(1/4)-15),String(2*6*2**2-2*2**2),
    '(0; '+(1+(7-1)/(4+2)*2)+')',(2*Math.PI*2*3/Math.PI)+'π',String(2**3),
    String(Math.round((.7-.68)*100)),((180-30)/2)+'°',
    compare(2,4)!==compare(6,4)?3:-1,compare(2/(2+3),.5),compare((2+4+6+6)/4,(2+4+6)/3),
    '(' + [(1+5)/2,(2+6)/2,(3+7)/2-1].join('; ') + ')',String(12/2**2),360/3+'°',String(2*(2+3)*(8-4)),
    String([4,-1].find(x=>Math.sqrt(x+5)===x-1)),'1/2',compare(Math.sin(Math.PI/6),Math.sin(Math.PI/4)),
    '('+[-(-2),-1].join('; ')+')',
    [[-1,1],[0,1],[1,2],[0,3],[-1,3]].find(([a,b])=>a*a-2*a===b*b-2*b).join(' / ')
  ];
  for (const [language,rows] of Object.entries(rows194)) {
    assert.equal(rows.length,61);
    assert.deepEqual(inspect(rows,language).findings,[]);
    const runtime = managed.teacherRows(null,language);
    const baseline = runtime.filter(row=>!String(row.id).startsWith('ort194-'));
    const patterns = new Set(baseline.map(({templateFamilyId,...row})=>family(row)).filter(Boolean));
    assert.deepEqual(rows.filter(row=>['A','B'].includes(row.sec)).map(row=>row.sec==='A' ? row.answer :
      row.options[row.answer].replace('−','-').replace(/ (?:жана|и) /,' / ')),math);
    for (const [index,{templateFamilyId,...row}] of rows.entries()) {
      assert.equal(all.byId[row.topic]?.sec,row.sec,row.id);
      assert(!conflicts(row,baseline),row.id);
      const inferred=family(row);
      assert(!inferred || !patterns.has(inferred),row.id);
      if (inferred) patterns.add(inferred);
      assert(!conflicts(rows[index],rows.slice(0,index)),row.id);
    }
    const comprehension=reading(rows,20,{full:true});
    assert.equal(comprehension.length,20);
    assert.equal(new Set(comprehension.map(row=>row.passageId)).size,2);
    assert.equal(new Set(comprehension.slice(0,10).map(row=>row.passage)).size,1);
    assert.equal(new Set(comprehension.slice(10).map(row=>row.passage)).size,1);
    const topicCoverage=coverage(null,language);
    assert.equal(topicCoverage.total,require('./counts28.cjs').size(language));
    assert.equal(runtime.filter(row=>String(row.id).startsWith('ort194-')).length,61);
  }
  assert.deepEqual(rows194.ky.map(canonical),rows194.ru.map(canonical));
});
