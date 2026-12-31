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
