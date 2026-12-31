'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {teacherRows}=require('../managed-question-bank17-server');
const audit=require('../exam25-server'),q=require('../question-selection19');
const bank=['ky','ru'].map(lang=>teacherRows(null,lang));
test('25 · every bilingual diagram exercise has a matching independent calculation',()=>{
  const roots=[-1,2];
  const expected={
    'tangent-ratio':2,'double-angle':0,'line-reflection':0,'sector-balance':Number(Math.PI*36/4<28),fold:2,
    pause:Number(12/6<2.5),'moving-time':12/(6-2),'tangent-circle':Math.sqrt(13**2-5**2),
    border:10+3+4+3+6+6,vertex:roots[0]*roots[1]-roots[0]-roots[1],
    'space-plane':Math.round((3*Math.hypot(3,3))**2),'prism-edges':(3+4+5)*2+7*3,
    'pyramid-cut':135*(1-1/27),unroll:12/2,'cone-height':6*6*Math.sqrt(100-36)/3,
    weighted:(4+16+18+8)/20,'circle-data':84-84*120/360,exclusive:30-4-6,
    claims:'I, II',operation:(3*5-3)-(5*3-5)
  };
  for(const rows of bank){
    const items=rows.filter(r=>q.canonical(r).startsWith('ort25-')&&r.sec!=='D');
    assert.equal(items.length,20);
    assert.equal(items.filter(r=>r.figure).length,18);
    for(const row of items){
      const key=q.canonical(row).slice(6),answer=row.sec==='A'?row.answer:row.options[row.answer].replace(/(\d),(\d)/,'$1.$2');
      assert.equal(String(answer),String(expected[key]),key);
      if(row.figure)assert.match(row.figure,/^<svg .*viewBox="0 0 300 184".*<\/svg>$/);
    }
  }
});
test('25 · a public candidate is checked for structure and reuse without approving a form',()=>{
  for(const [i,language] of ['ky','ru'].entries()){
    const form=q.mock(bank[i],30,{language,full:true,rotationHistory:[],exposures:{},random:()=>.27}).selected;
    const report=audit.inspect(form);
    assert.deepEqual(report.problems,[]);
    assert.deepEqual(report.math,q.blueprint);
    assert(audit.inspect(form,form).problems.includes('previous exposure'));
    const altered=form.map(row=>row.readingRole==='paired'?{...row,passage:'word '.repeat(810)}:row);
    assert(audit.inspect(altered).problems.includes('paired text length'));
    for(const b of report.blocks)assert.deepEqual(form.filter(r=>r.passageId===b.id).map(r=>r.id),
      bank[i].filter(r=>r.passageId===b.id).map(r=>r.id));
    form[4]=form[3];
    assert(audit.inspect(form).problems.includes('duplicates'));
    assert(audit.inspect(form.slice(0,149)).problems.includes('length'));
  }
});
test('25 · three complete Russian reading units retain question order, options and explanations',()=>{
  for(const [unit,key] of Object.entries({shade:'2013120312',seam:'2031201312',sound:'0132102310'})){
    const rows=bank[1].filter(q=>q.passageId==='ort25-'+unit);
    assert.equal(rows.length,10);
    assert.equal(rows.map(q=>q.answer).join(''),key);
    assert.equal(new Set(rows.map(q=>q.question)).size,10);
    for(const [i,row] of rows.entries()){
      assert.equal(row.id,row.passageId+'-'+(i+1));
      assert.equal(row.passage,rows[0].passage);
      assert.equal(new Set(row.options).size,4);
      assert(row.explanation.length>30,row.id);
    }
  }
});
test('25 · the map passage has equivalent keys and two successive Kyrgyz reading sections do not overlap',()=>{
  for(const rows of bank){
    const path=rows.filter(row=>row.passageId==='ort25-path');
    assert.equal(path.length,10);
    assert.equal(path.map(row=>row.answer).join(''),'1302120312');
    assert.equal(new Set(path.map(row=>row.question)).size,10);
    assert.equal(new Set(path.map(row=>row.passage)).size,1);
    const words=path[0].passage.split(/\s+/u).filter(w=>/\p{L}/u.test(w)).length;
    assert(words>=400&&words<=850,words);
    for(const row of path){
      assert.equal(new Set(row.options).size,4);
      assert(row.explanation.length>=40);
    }
  }
  const pool=bank[0].filter(row=>row.sec==='D'&&!row.practiceOnly);
  const config={full:true,officialReading:true,language:'ky',random:()=>.25};
  const first=q.reading(pool,30,config);
  const second=q.reading(pool,30,{...config,rotationHistory:first,seen:first.map(q.canonical),
    exposures:Object.fromEntries(first.map(row=>[q.canonical(row),1]))});
  assert.equal(first.length,30);
  assert.equal(second.length,30);
  assert.equal(new Set(first.concat(second).map(row=>row.passageId)).size,6);
});
test('25 · every public exercise resolves to a topic in the corresponding section',()=>{
  const catalog=require('../bank-server').byId;
  for(const row of bank.flat())assert.equal(catalog[row.topicId]?.sec,row.sec,String(row.id));
});
