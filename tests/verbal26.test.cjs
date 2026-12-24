'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {teacherRows}=require('../managed-question-bank17-server');
const {inspect}=require('../question-audit-server');
const selection=require('../question-selection19');
const keys={complete:'21031230122130213012032',grammar:'213021031213022031200312012301120321301230213012032102310213',leaf:'1302130213',halo:'2031230120',bell:'1302120312'};
test('26 · sentence, grammar and reading editions preserve keys, topics, block order and formatting',()=>{
  const pairs=new Map();
  for(const language of ['ky','ru']){
    const pool=teacherRows(null,language);
    const seen=new Set();
    for(const row of pool){
      const key=selection.signature(row);
      if(String(row.id).startsWith('ort26-'))assert(!seen.has(key),row.id);
      seen.add(key);
    }
    for(const [slug,key] of Object.entries(keys)){
      const rows=pool.filter(r=>String(r.id).startsWith('ort26-'+slug+'-'));
      assert.equal(rows.map(row=>row.answer).join(''),key,slug);
      assert.deepEqual(inspect(rows,language).findings,[]);
      for(const [i,row] of rows.entries()){
        const id='ort26-'+slug+'-'+String(i+1).padStart(3,'0');
        assert.equal(row.id,id+'-'+language);
        assert.equal(selection.canonical(row),id);
        assert.equal(row.sec,slug==='complete'?'C':slug==='grammar'?'E':'D');
        assert(row.topicId && !row.topicId.startsWith('section-'),id);
        const meta=[row.level,row.topicId,row.answer,row.passageId];
        if(language==='ky')pairs.set(id,meta);
        else assert.deepEqual(meta,pairs.get(id));
        assert.equal(new Set(row.options).size,4);
        assert(row.explanation.length>=40,id);
        if(row.sec==='C'){
          assert.equal(row.kind,'completion');
          for(const option of row.options)assert.equal(option.split(' / ').length,row.question.match(/___/g).length,id);
        }
        if(row.sec==='D'){
          assert.equal(row.passage,rows[0].passage);
          assert.equal(row.readingRole,slug==='bell'?'paired':'standalone');
          if(slug==='bell'){
            const texts=row.passage.split(/\n\nII (?:үзүндү|отрывок)\./u);
            assert.equal(texts.length,2);
            assert(texts.every(text=>text.split(/\s+/).filter(w=>/\p{L}/u.test(w)).length>=400));
          }
          const words=row.passage.split(/\s+/).filter(w=>/\p{L}/u.test(w)).length;
          assert(words>=400 && words<=850,id);
        }
      }
    }
  }
});
