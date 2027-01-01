'use strict';
// Report actual paired rows, not the KY fallback shown in the second locale.
const subjects=require('../subjects-server');
const current=new Set(require('../subject32').map(r=>r.id));
const assert=require('node:assert/strict');
const norm=s=>s.normalize('NFC').trim().replace(/\s+/g,' ');
function audit(){
  const report={},ids=new Set();
  for(const [id,subject] of Object.entries(subjects)){
    const prompts={ky:new Set(),ru:new Set()};
    const active=new Set(subject.activeRows);
    const stats=report[id]={active:active.size,archived:subject.rows.length-active.size,paired:0,added:0,untranslated:0};
    for(const [index,row] of subject.rows.entries()){
      const key=row[6]||id+':'+index;
      assert(!ids.has(key),key);
      ids.add(key);
      if(!active.has(row))continue;
      const ru=subjects.translation(row);
      if(ru)stats.paired++;else stats.untranslated++;
      if(current.has(key)){assert(ru);stats.added++}
      for(const [lang,v] of [['ky',subjects.kyEdition(row)],['ru',ru]]){
        if(!v)continue;
        assert.equal(v[0],row[0]);assert.equal(v[3],row[3]);assert.equal(v[5],row[5]);assert.equal(v[6],row[6]);
        assert(v[0]&&v[1]&&v[4]&&Number.isInteger(v[3])&&v[2][v[3]],key);
        assert.equal(v[2].length,4,key);
        assert.equal(new Set(v[2].map(norm)).size,4,key);
        assert(!prompts[lang].has(norm(v[1])),key);
        prompts[lang].add(norm(v[1]));
      }
    }
  }
  return report;
}
if(require.main===module)console.table(audit());
module.exports=audit;
