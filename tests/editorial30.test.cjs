'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const core=require('../bank_core'), managed=require('../managed-question-bank17-server'), bank=require('../bank-server');
test('30 · archival preserves the pair and rejects stale publications, including offline practice',()=>{
  for(const lang of ['ky','ru']){
    const id='ort26-quant-768-'+lang;
    const old=managed.view(null,lang,id);
    assert.equal(old.status,'archived');assert.equal(old.source.id,id);
    assert.equal(old.editorial.date,'2026-12-31');
    const history={[lang+':'+id]:[{status:'published',question:old.source}]};
    const rows=managed.teacherRows(history,lang);
    assert(!rows.some(q=>q.id===id));
    assert(managed.changes(history,lang).removed.includes(id));
    assert.equal(core({ORT_BANK_V7:[old.source]}).all.length,0);
    const replacement=rows.find(q=>q.canonicalId===old.editorial.replacement);
    assert.equal(replacement.options[replacement.answer].replace(',','.'),String((48*(5/2-5/8)+6)/100));
    assert(!bank.withheld[lang].some(x=>x.id===replacement.id));
  }
});
test('30 · reactivation requires a new bilingual review after archival',()=>{
  const original=core.decisions[0], step=status=>({...original,status,date:'2027-01-01'});
  const review=step('REVIEW'), restored={...step('ACTIVE'),verified:'KY+RU'};
  assert.throws(()=>core.editorialLedger([original,restored]));
  assert.throws(()=>core.editorialLedger([original,review,step('ACTIVE')]));
  assert.equal(core.editorialLedger([original,review])(original.id+'-ru').status,'REVIEW');
  assert.equal(core.editorialLedger([original,review,restored])(original.id+'-ky').status,'ACTIVE');
});
test('30 · retain the retired equal-fraction comparison and verify its independent successor',()=>{
  for(const lang of ['ky','ru']){
    const old=managed.view(null,lang,'ort26-quant-949-'+lang);
    assert.equal(old.status,'archived');
    assert.equal(old.editorial.replacement,'ort26-repair-002');
    const pool=managed.teacherRows(null,lang);
    assert(!pool.some(q=>q.canonicalId==='ort26-quant-949'));
    const row=pool.find(q=>q.canonicalId===old.editorial.replacement);
    assert.equal(row.answer,1);
    assert.equal(row.columns.length,2);
    // 8(n+2) - 5(m+n+3) = 3n-5m+1 = 1 for every permitted m,n.
    for(const t of [-5,-.5,0,.5,5]){
      const m=3*t,n=5*t;
      assert.equal(8*(n+2)-5*(m+n+3),1);
    }
    const prior=pool.find(q=>q.canonicalId==='ort26-quant-896');
    assert(!require('../question-selection19').conflicts(row,[prior]));
  }
});

test('30 · the new arc uses a supplementary angle and exact diameter endpoints',()=>{
  const {select,testConflicts}=require('../question-selection19');
  for(const lang of ['ky','ru']){
    const old=managed.view(null,lang,'ort26-quant-758-'+lang);
    assert.equal(old.status,'archived');
    const pool=managed.teacherRows(null,lang);
    const a=pool.find(q=>q.canonicalId==='ort26-quant-028');
    const b=pool.find(q=>q.canonicalId===old.editorial.replacement);
    assert.equal(b.canonicalId,'ort26-repair-003');
    assert(testConflicts(a,[b]));
    assert.equal(select([a,b],2,{geometryLimit:2}).length,1);
    assert.match(b.figure,/M75 80H195M135 80L116.459 22.937/);
    assert.match(b.figure,/cx="135" cy="80" r="60"/);
    assert.match(b.figure,/cx="173.567" cy="34.037"/);
    const angle=(x,y)=>Math.atan2(80-y,x-135);
    const theta=angle(116.459,22.937);
    assert(Math.abs(180-theta*180/Math.PI-72)<.001);
    assert(0<angle(173.567,34.037)&&angle(173.567,34.037)<theta);
    for(const [x,y] of [[116.459,22.937],[173.567,34.037]])assert(Math.abs(Math.hypot(x-135,y-80)-60)<.001);
    assert(theta*60<195-75);
    assert.equal(b.answer,1);
  }
});
