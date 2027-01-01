'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {teacherRows}=require('../managed-question-bank17-server');
const {inspect}=require('../question-audit-server');
const selection=require('../question-selection19');
const keys={sabak:'203121031203012310231021302130130221301202013021302130213021',stitches:'0231203120',snowcover:'1302123021',chair:'2130123021',aperture:'1302130231',pausecue:'2013210320',typeface:'3021031203',pump:'2013213021',flock:'1302103201',kiln:'3031210022',saltbed:'2031230130',horizon:'1302031210',margins:'3120130231',brochure:'310213021',guidegrammar:'2130210321032',ladle:'1302103202',stage:'2013021310',buzz:'2013032130',frame:'2031310203',loom:'1302310210',lantern:'2031130231',airless:'1302203102',plume:'3021203130',felt:'1203201302',marsh:'3102130212',chill:'2031231021',square:'1302103210',trace:'2031210312',bank:'1302123021',dual:'1032210312',pulse:'2031230130',album:'3120231012',signal:'1302321023',rings:'2031021302',wick:'2031312012',silence:'2130120321',echo:'1302103213',bridge:'2031130231',shore:'2031301202',queue:'1302120312',shade:'2013120312',ditch:'1302120312',complete:'210312301221302130120322031021302132213021302113020213211302221032103122031203102130213201220311302302031130231203123102313021302132013021320203103212031310213120321031230120231022013120312',sound:'2130203121',grammar:'2130210312130220312003120123011203213012302130120321023102131320212301301302031213021203120312031021302103210213021032021312021302132013012320310213203112031203201321023120312103023120201312213012310213023120213012031203201313021203130210231023013201130220310231102302132031201320312130321012302021302013102320310321203102130231021302132012032103121031021302130201310212031120312301302021302130212031102302132013022031213021031320321021302310213201302130213120231031230201203130120321021302213021301231021320310213022103120320312030213102301203123021302103120',leaf:'1302130213',halo:'2031230120',bell:'1302120312',map:'2013213021'};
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
        assert.equal(row.sec,slug==='complete'?'C':slug==='sabak'||slug==='guidegrammar'||slug==='brochure'||slug==='grammar'?'E':'D');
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
          assert.equal(row.readingRole,['stitches','queue','bell','ditch','rings','dual','square','felt','plume','loom','stage','typeface','kiln','margins'].includes(slug)?'paired':'standalone');
          if(['stitches','queue','bell','ditch','rings','dual','square','felt','plume','loom','stage','typeface','kiln','margins'].includes(slug)){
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

function readExtraPassageIds(){
  const ledger=require('node:fs').readFileSync(require.resolve('../docs/registry28.csv'),'utf8')
    .trim().split(/\r?\n/).slice(1).map(s=>s.split(','));
  const singles=require('node:fs').readFileSync(require.resolve('../docs/originals28.csv'),'utf8')
    .trim().split(/\r?\n/).slice(1).map(s=>s.split(',')[0]).filter(id=>/^ort26-(?:stitches|snowcover|chair|plume|ladle|stage|aperture|pausecue|typeface|pump|flock|kiln|saltbed|horizon|margins)-/.test(id));
  return new Set([...ledger.filter(r=>['06-1','04-2','04-3','05-1','215-3'].includes(r[0]) && r[3]==='D').map(r=>r[4]),...singles]);
}

test('26 · cited lines stay bound to the reviewed text of each language edition',()=>{
  const core=require('../answer-explanation1944'),format=require('../question-format1942');
  const digests={
    ky:{stitches:'0bb070fcb5e9ce49b83f',snowcover:'3933967eda455c2b13ab',chair:'af8a09558824e4979faf',shore:'e92faf9586280c3baac3',queue:'ef4c4a3dc11350da95de',shade:'4410d98620ae80369c0b',ditch:'66df1b5d8b90b0f792c2',sound:'16c0ddc00db922431cbd',leaf:'56170a40e676d9447ca8',halo:'e9dc993f65fe459c6807',bell:'5f3010ed27ee70933c8c',map:'6a75e04efe236bd0fe0a'},
    ru:{stitches:'d04c4494913532a28e26',snowcover:'808aed74bbd702d6db43',chair:'33bcd3ece178132dcaed',shore:'5982c7c6f811bc5242d3',queue:'e436cfe39970e442d1fd',shade:'c347c2c0f4d03c629394',ditch:'149e9c5ce423e49d0b81',sound:'7752300930e3ef51f524',leaf:'596745912c54aafd7185',halo:'098fe773114c465b0fde',bell:'8e1f74be289a20e0561b',map:'133f8d6fc98c1cbec743'}
  };
  for (const lang of ['ky','ru']) {
    const passages=teacherRows(null,lang).filter(r=>r.sec==='D' && String(r.id).startsWith('ort26-'));
    const additions=readExtraPassageIds();
    assert.equal(passages.length,180+additions.size);
    let cited=0;
    for(const r of passages){
      const lines=core.lines(r.passage),ref=format.readingReferences(r.question,lines.length);
      const id=r.passageId.slice(6);
      if(r.canonicalId.endsWith('001')){
        const words=lines.map(l=>l.text);
        assert.deepEqual(format.readingLines(r.passage).flat().map(l=>l.text),words);
        if(['saltbed','horizon','margins'].includes(id))assert.deepEqual(words,require('./extraD30.json')[id][lang]);
        else if(['pump','flock','kiln'].includes(id))assert.deepEqual(words,require('./nextD30.json')[id][lang]);
        else if(['aperture','pausecue','typeface'].includes(id))assert.deepEqual(words,require('./finalD30.json')[id][lang]);
        else if(['ladle','stage'].includes(id))assert.deepEqual(words,require('./guidereading30.json')[id][lang]);
        else if(['buzz','frame','loom'].includes(id))assert.deepEqual(words,require('./nextreading30.json')[id][lang]);
        else if(['lantern','airless','plume'].includes(id))assert.deepEqual(words,require('./reading30.json')[id][lang]);
        else if(id==='marsh')assert.deepEqual(words,require('./marsh29.json')[lang]);
        else if(id==='felt')assert.deepEqual(words,require('./felt29.json')[lang]);
        else if(id==='chill')assert.deepEqual(words,require('./chill29.json')[lang]);
        else if(id==='bank')assert.deepEqual(words,require('./bank28.json')[lang]);
        else if(id==='trace')assert.deepEqual(words,require('./trace28.json')[lang]);
        else if(id==='square')assert.deepEqual(words,require('./square28.json')[lang]);
        else if(id==='album')assert.deepEqual(words,require('./album28.json')[lang]);
        else if(id==='pulse')assert.deepEqual(words,require('./pulse28.json')[lang]);
        else if(id==='dual')assert.deepEqual(words,require('./dual28.json')[lang]);
        else if(id==='signal')assert.deepEqual(words,require('./signal28.json')[lang]);
        else if(id==='rings')assert.deepEqual(words,require('./rings28.json')[lang]);
        else if(id==='wick')assert.deepEqual(words,require('./wick28.json')[lang]);
        else if(id==='silence')assert.deepEqual(words,require('./silence28.json')[lang]);
        else if(id==='echo')assert.deepEqual(words,require('./echo27.json')[lang]);
        else if(id==='bridge')assert.deepEqual(words,require('./bridge27.json')[lang]);
        else assert.equal(require('node:crypto').createHash('sha256').update(words.join('\n')).digest('hex').slice(0,20),digests[lang][id]);
      }
      if(!ref.length){
        if(['ort26-airless-003','ort26-airless-005'].includes(r.canonicalId)){
          const fragments=r.options.map(option=>{
            const refs=format.readingReferences('('+option+')',lines.length);
            assert.equal(refs.length,1,option);
            return lines.slice(refs[0].first-1,refs[0].last).map(l=>l.text).join(' ');
          });
          const target=r.canonicalId.endsWith('003')?/молекулалар|молекул/u:/болжошот|предполагают/u;
          assert.deepEqual(Array.from(fragments,(text,i)=>target.test(text)?i:null).filter(i=>i!==null),[r.answer]);
          cited++;
          continue;
        }
        if(id==='marsh' && ['001','009'].includes(r.canonicalId.slice(-3))){
          const options=r.options.map(option=>{
            const spans=format.readingReferences('('+option+')',lines.length);
            assert.equal(spans.length,1,option);
            const {first,last}=spans[0];
            return lines.slice(first-1,last).map(l=>l.text).join(' ');
          });
          const target=r.canonicalId.endsWith('001')?/шаарга|города/u:/Түшкө маал|К полудню/u;
          assert.deepEqual(Array.from(options,(text,i)=>target.test(text)?i:null).filter(i=>i!==null),[r.answer]);
          cited++;
          continue;
        }
        if(['ort26-signal-005','ort26-signal-007'].includes(r.canonicalId)){
          const ranges=r.options.map(x=>format.readingReferences('('+x+')',lines.length));
          assert(ranges.every(group=>group.length===1));
          const {first,last}=ranges[r.answer][0];
          const excerpt=lines.slice(first-1,last).map(l=>l.text).join(' ');
          assert.match(excerpt,/көбүрөөк «угушуптур»|чаще «слышала»/u);
          assert.match(excerpt,/Балким|Возможно/u);
          continue;
        }
        if(['ort26-shade-009','ort26-ditch-004','ort26-ditch-009','ort26-sound-002','ort26-sound-006','ort26-sound-009'].includes(r.canonicalId)){
          const fragments=r.options.map(option=>{
            const refs=format.readingReferences('('+option+')',lines.length);
            assert.equal(refs.length,1,option);
            return lines.slice(refs[0].first-1,refs[0].last).map(l=>l.text).join(' ');
          });
          assert.match(fragments[r.answer],id==='shade'?/мурда төмөн|прежде показывал меньше/iu:id==='ditch'?(r.canonicalId.endsWith('004')?/дөңгөлөк|колёса/iu:/эки башка тарабын|разные её стороны/iu):{'002':/Үстөл|стол/iu,'006':/бир эле жерге|одно и то же место/iu,'009':/элестет|представ/iu}[r.canonicalId.slice(-3)]);
          continue;
        }
        assert(['ort26-shore-001','ort26-shore-009','ort26-queue-010','ort26-shade-004','ort26-shade-008','ort26-ditch-008','ort26-ditch-010','ort26-sound-007','ort26-sound-010','ort26-map-007','ort26-leaf-004'].includes(r.canonicalId));
        continue;
      }
      cited++;
      const fragments=ref.map(({first,last})=>lines.slice(first-1,last).map(l=>l.text).join(' '));
      if(r.canonicalId==='ort26-map-009')assert.match(fragments[0],/тили байланып|лишилась дара речи/u);
      if(r.canonicalId==='ort26-map-010'){
        assert.match(fragments[0],/талдын түбүндө|под той ивой/u);
        assert.match(fragments[1],/колумду картадан алдым|убрал руку с карты/u);
      }
      if(['ort26-typeface-007','ort26-typeface-008','ort26-typeface-009','ort26-typeface-010','ort26-kiln-007','ort26-kiln-008','ort26-kiln-009','ort26-kiln-010','ort26-margins-008','ort26-margins-009','ort26-margins-010','ort26-stage-003','ort26-stage-005','ort26-stage-006','ort26-stage-007','ort26-stage-008','ort26-stage-009','ort26-stage-010','ort26-loom-009','ort26-loom-010','ort26-plume-008','ort26-plume-009','ort26-plume-010','ort26-felt-008','ort26-felt-009','ort26-felt-010','ort26-square-007','ort26-square-008','ort26-square-009','ort26-square-010','ort26-dual-007','ort26-dual-008','ort26-dual-009','ort26-dual-010','ort26-rings-007','ort26-rings-008','ort26-rings-009','ort26-rings-010','ort26-queue-008','ort26-queue-009','ort26-bell-009'].includes(r.canonicalId)){
        assert.equal(ref.length,2);
        const second=lines.find(l=>l.text.startsWith('II ')).number;
        assert(ref[0].last<second&&ref[1].first>second);
      }
    }
    assert.equal(cited,161+additions.size);
  }
  for(const prompt of ['(0-сап)','(строки 3–2)','(строка 42)','(2026)','(2-сап, 11-сап)'])
    assert.deepEqual(format.readingReferences(prompt,10),[]);
});
