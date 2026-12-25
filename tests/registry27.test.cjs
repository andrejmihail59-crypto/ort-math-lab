'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),{createHash}=require('node:crypto');
const window={ORT_BANK_V7:[],ORT_RU72:[]};
vm.runInNewContext(fs.readFileSync(require.resolve('../ort26'),'utf8'),{window});
const rows=fs.readFileSync(require.resolve('../docs/registry27.csv'),'utf8').trim().split(/\r?\n/).slice(1).map(s=>s.split(','));
test('27 · every new KY/RU practice pair has one distinct worksheet position and the old edition is intact',()=>{
  const ids=rows.map(r=>r[3]);
  assert.equal(new Set(ids).size,rows.length);
  assert.equal(new Set(rows.map(([pdf,page,num,,sec])=>[pdf,page,num,sec].join('/'))).size,rows.length);
  for(const [edition,bank] of [window.ORT_BANK_V7,window.ORT_RU72].entries()){
    const map=new Map(bank.map(r=>[r.canonicalId,r]));
    assert.equal(map.size,bank.length);
    assert.equal(bank.length,850+rows.length);
    for(const [pdf,page,num,id,sec,topic,match,review,pub] of rows){
      const row=map.get(id);
      assert(row && pdf && +page>0 && +num>0 && match,id);
      assert.deepEqual([row.sec,row.topic,review,pub],[sec,topic,'bilingual-reviewed','practice'],id);
      assert.equal(row.id,id+(edition?'-ru':'-ky'));
      map.delete(id);
    }
    const digest=createHash('sha256').update(JSON.stringify([...map.values()])).digest('hex');
    assert.equal(digest,['e201920eaded286d255966144f02f5a1b4b9af9ccab0924aa0a30a606eb14ae3','78867c7835ecc892f94c98fbb6203f053d2ab9ea06895fc6433f9f1854e7bec9'][edition]);
  }
});
