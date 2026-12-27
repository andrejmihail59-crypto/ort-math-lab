'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),{createHash}=require('node:crypto');
const window={ORT_BANK_V7:[],ORT_RU72:[]};
vm.runInNewContext(fs.readFileSync(require.resolve('../ort26'),'utf8'),{window});
const rows=fs.readFileSync(require.resolve('../docs/registry27.csv'),'utf8').trim().split(/\r?\n/).slice(1).map(s=>s.split(','));
const originals=fs.readFileSync(require.resolve('../docs/originals27.csv'),'utf8').trim().split(/\r?\n/).slice(1).map(s=>s.split(','));
originals.push(...fs.readFileSync(require.resolve('../docs/originals28.csv'),'utf8').trim().split(/\r?\n/).slice(1).map(s=>s.split(',')));
const continued=fs.readFileSync(require.resolve('../docs/registry28.csv'),'utf8').trim().split(/\r?\n/).slice(1).map(s=>s.split(','));
test('27 · every new KY/RU practice pair has one distinct worksheet position and the old edition is intact',()=>{
  const ids=rows.map(r=>r[3]);
  assert.equal(new Set(ids).size,rows.length);
  assert.equal(new Set(rows.map(([pdf,page,num,,sec])=>[pdf,page,num,sec].join('/'))).size,rows.length);
  for(const [edition,bank] of [window.ORT_BANK_V7,window.ORT_RU72].entries()){
    const map=new Map(bank.map(r=>[r.canonicalId,r]));
    assert.equal(map.size,bank.length);
    assert.equal(bank.length,850+rows.length+originals.length+continued.length);
    for(const [pdf,page,num,id,sec,topic,match,review,pub] of rows){
      const row=map.get(id);
      assert(row && pdf && +page>0 && +num>0 && match,id);
      assert.deepEqual([row.sec,row.topic,review,pub],[sec,topic,'bilingual-reviewed','practice'],id);
      assert.equal(row.id,id+(edition?'-ru':'-ky'));
      map.delete(id);
    }
    for(const [id,sec,topic,source,edition,pub] of originals){
      const row=map.get(id);
      assert(row&&row.origin==='original',id);
      assert.deepEqual([row.sec,row.topic,source,edition,pub],[sec,topic,'original','paired','practice']);
      assert.equal(row.id,id+(bank===window.ORT_BANK_V7?'-ky':'-ru'));
      assert.equal(row.answer,(bank===window.ORT_BANK_V7?window.ORT_RU72:window.ORT_BANK_V7).find(x=>x.canonicalId===id).answer);
      map.delete(id);
    }
    for(const [pdf,page,num,sec,id,skill,level,status] of continued){
      const row=map.get(id);
      assert(row&&pdf&&+page>0&&+num>0&&skill&&status==='skill',id);
      assert.equal(row.id,id+(edition?'-ru':'-ky'));
      assert.equal(row.origin,'original');
      assert.equal(row.sec,sec);
      assert.equal(row.level,['Жеңил','Орто','Кыйын','Өтө кыйын'][level-1]);
      map.delete(id);
    }
    assert.equal(map.size,850);
    const digest=createHash('sha256').update(JSON.stringify([...map.values()])).digest('hex');
    assert.equal(digest,['e201920eaded286d255966144f02f5a1b4b9af9ccab0924aa0a30a606eb14ae3','78867c7835ecc892f94c98fbb6203f053d2ab9ea06895fc6433f9f1854e7bec9'][edition]);
  }
});

test('27 · second scans point to the primary worksheet without generating another question',()=>{
  const position=(doc,page,num,section)=>[doc,page,num,section].join('/');
  const primary=new Map(rows.map(([doc,page,num,id,section])=>[position(doc,page,num,section),id]));
  const aliases=fs.readFileSync(require.resolve('../docs/aliases27.csv'),'utf8').trim().split(/\r?\n/).slice(1);
  const seen=new Set();
  assert.equal(aliases.length,30);
  for(const line of aliases){
    const [doc,page,num,section,ref,p,n,id]=line.split(',');
    const key=position(doc,page,num,section);
    assert(!primary.has(key)&&!seen.has(key),key);
    assert.equal(primary.get(position(ref,p,n,section)),id);
    assert.equal(+page+8,+p);
    assert.equal(num,n);
    assert.equal(id,'ort26-quant-'+(384+Number(num)));
    seen.add(key);
  }
});
