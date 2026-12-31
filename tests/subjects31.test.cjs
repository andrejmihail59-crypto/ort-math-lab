'use strict';
const assert=require('node:assert/strict'),test=require('node:test'),fs=require('node:fs'),vm=require('node:vm');
const records=require('../subject31'),server=require('../subjects-server');
const lengths={biology:82,physics:427,chemistry:317,history:74,kyrgyz:81,russian:67,english:75};
const window={AG23_RU_ROWS:new Map(),ORT15_SUBJECTS:Object.fromEntries(Object.keys(lengths).map(k=>[k,{rows:[]}]))};
vm.runInNewContext(fs.readFileSync(require.resolve('../subject31'),'utf8'),{window});
test('31 · append-only subject indexes, active KY/RU keys and topic labels',()=>{
  const ids=new Set();
  for(const [k,offset] of Object.entries(lengths)){
    const previous=server[k].rows.slice(0,offset),next=server[k].rows.slice(offset,offset+window.ORT15_SUBJECTS[k].rows.length);
    assert.deepEqual(JSON.parse(JSON.stringify(next)),JSON.parse(JSON.stringify(window.ORT15_SUBJECTS[k].rows)));
    assert(next.length);
    for(const row of next){
      assert(server[k].activeRows.includes(row));
      assert(previous.some(q=>q[0]===row[0]),row[0]);
      const id=row[6],ru=window.AG23_RU_ROWS.get(id);
      const q=records.find(item=>item.id===id);
      assert.equal(q.status,'ACTIVE');
      assert(!ids.has(id));ids.add(id);
      for(const [v,stored] of [[row,q.ky],[ru,q.ru]]){
        assert.equal(v[0],row[0]);assert.equal(v[5],row[5]);assert.equal(v[6],id);
        assert.equal(v[1],stored.question);assert.equal(v[3],q.answerIndex);
        assert.equal(v[2][v[3]],stored.options[q.answerIndex]);
        assert.equal(v[4],stored.explanation);
      }
    }
  }
  assert.equal(ids.size,29);
});
test('31 · the shared pedigree rotates without two related prompts per test',()=>{
  const {distinct}=window.AG31_SUBJECTS;
  for(const ru of [false,true]){
    const entries=window.ORT15_SUBJECTS.biology.rows.map(q=>({question:ru?window.AG23_RU_ROWS.get(q[6]):q}));
    for(let i=0;i<3;i++){
      const ranked=[entries[i],...entries.filter((_,j)=>j!==i)];
      const selected=distinct(ranked);
      assert.equal(selected.length,5);
      assert.equal(selected[0],entries[i]);
      assert(selected.slice(1).every(row=>entries.indexOf(row)>=3));
    }
  }
});
