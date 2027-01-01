/* ОРТ суроолор банкынын ортоктуу өзөгү: браузерде да, серверде да иштейт.
   Бардык булактарды бириктирет, ар бир суроого бөлүм (sec) жана тема (topicId) belгилейт. */
(function(g){
const cache=new WeakMap();
// Append-only editorial decisions are shared by both editions, including offline.
// Restoration requires a separate review of the corrected KY/RU pair.
function editorialLedger(events){
  const last=new Map();
  for(const event of events){
    const {id,status,date,reason,verified}=event, prior=last.get(id);
    if(!id || !['ARCHIVED','REVIEW','ACTIVE'].includes(status) || !reason?.trim() ||
      !/^\d{4}-\d{2}-\d{2}$/.test(date) || (prior && date<prior.date) ||
      (status==='ACTIVE' && (prior?.status!=='REVIEW'||verified!=='KY+RU')))
      throw Error('Invalid editorial decision '+id);
    last.set(id,Object.freeze({...event}));
  }
  return function decision(row){
    const key=String(row?.id??row).replace(/-(ky|ru)$/,'');
    return last.get(key)||last.get(row?.canonicalId)||null;
  };
}
const decisions=[
  {id:'ort26-quant-768',status:'ARCHIVED',date:'2026-12-31',reason:'Same mixed-number subtraction template as ort26-quant-244',replacement:'ort26-repair-001'},
  {id:'ort26-quant-949',status:'ARCHIVED',date:'2026-12-31',reason:'Same subtraction from equal fractions as ort26-quant-896',replacement:'ort26-repair-002'},
  {id:'ort26-pair-161',status:'ARCHIVED',date:'2026-12-31',reason:'Mirrors stem and answer of ort26-pair-011 in at least one edition',replacement:'ort26-pair-463'},
  {id:'ort26-pair-240',status:'ARCHIVED',date:'2026-12-31',reason:'Mirrors stem and answer of ort26-pair-180 in at least one edition',replacement:'ort26-pair-464'},
  {id:'ort26-pair-249',status:'ARCHIVED',date:'2026-12-31',reason:'Mirrors stem and answer of ort26-pair-143 in at least one edition',replacement:'ort26-pair-465'},
  {id:'ort26-pair-257',status:'ARCHIVED',date:'2026-12-31',reason:'Mirrors stem and answer of ort26-pair-234 in at least one edition',replacement:'ort26-pair-466'},
  {id:'ort26-pair-292',status:'ARCHIVED',date:'2026-12-31',reason:'Mirrors stem and answer of ort26-pair-244 in at least one edition',replacement:'ort26-pair-467'},
  {id:'ort26-quant-758',status:'ARCHIVED',date:'2026-12-31',reason:'Same 120 degree arc as ort26-quant-028 with diameter expressed as a sum of radii',replacement:'ort26-repair-003'},
  {id:'ort26-quant-206',status:'ARCHIVED',date:'2026-12-31',reason:'Same free scale ratio and difference comparison as quant-024',replacement:'ort26-repair-004'},
  {id:'ort26-quant-255',status:'ARCHIVED',date:'2026-12-31',reason:'Same square root of a power and exponent as quant-062',replacement:'ort26-repair-005'},
  {id:'ort26-quant-420',status:'ARCHIVED',date:'2026-12-31',reason:'Same five-object nonadjacency permutation as math-082',replacement:'ort26-repair-006'},
  {id:'ort26-quant-443',status:'ARCHIVED',date:'2026-12-31',reason:'Same comparison of consecutive fractions as quant-131',replacement:'ort26-repair-007'},
  {id:'ort26-quant-049',status:'ARCHIVED',date:'2026-12-31',reason:'Same two-digit parity and digit-sum count as math-038',replacement:'ort26-repair-008'},
  {id:'ort26-quant-229',status:'ARCHIVED',date:'2026-12-31',reason:'Same sign check on the difference of squared sum and squared difference as quant-015',replacement:'ort26-repair-009'},
  {id:'ort26-quant-236',status:'ARCHIVED',date:'2026-12-31',reason:'Same five-value mean-to-median procedure as quant-029 with x equal to the mean',replacement:'ort26-repair-010'},
  {id:'ort26-quant-251',status:'ARCHIVED',date:'2026-12-31',reason:'Same parity assumptions and b²−a key as quant-039',replacement:'ort26-repair-011'},
  {id:'ort26-quant-759',status:'ARCHIVED',date:'2026-12-31',reason:'Same missing fifth value and median comparison as quant-029',replacement:'ort26-repair-012'},
  {id:'ort26-quant-309',status:'ARCHIVED',date:'2026-12-31',reason:'Same odd-sum implication as quant-102 with an extra odd factor',replacement:'ort26-repair-013'},
  {id:'ort26-quant-774',status:'ARCHIVED',date:'2026-12-31',reason:'Direct difference of two equations as in quant-250 with the same common term',replacement:'ort26-repair-014'},
  {id:'ort26-quant-835',status:'ARCHIVED',date:'2026-12-31',reason:'Same two affine functions and shifted equality as quant-702 with new constants',replacement:'ort26-repair-015'},
  {id:'ort26-quant-426',status:'ARCHIVED',date:'2026-12-31',reason:'Same base 7 and exponent congruent to 3 modulo 4 as math-074',replacement:'ort26-repair-016'},
  {id:'ort26-quant-907',status:'ARCHIVED',date:'2026-12-31',reason:'Same base 7 and exponent residues 2 and 3 as comparison quant-354',replacement:'ort26-repair-017'},
  {id:'ort26-pair-044',status:'ARCHIVED',date:'2026-12-31',reason:'Temporal succession is matched to a spatial transition, while a time distractor also fits',replacement:'ort26-pair-468'},
  {id:'ort26-pair-067',status:'ARCHIVED',date:'2026-12-31',reason:'The stage is not specific to a listener, and alphabet was mistranslated as primer',replacement:'ort26-pair-469'},
  {id:'ort26-pair-179',status:'ARCHIVED',date:'2026-12-31',reason:'Both storage and temporary lending fit the unspecific library-book stem',replacement:'ort26-pair-470'},
  {id:'ort26-pair-235',status:'ARCHIVED',date:'2026-12-31',reason:'Ambiguous Kyrgyz field boundary and part-whole alternatives',replacement:'ort26-pair-471'}
];
// Older identities retain their published source records. Apply shared skills
// at assembly so cross-section variants also rotate together.
const relatedSkills=new Map([
  ['separated-permutations',['math-082','repair-006']],
  ['squares-identity',['quant-015','repair-009']],
  ['mean-and-order',['quant-029','repair-010','repair-012']],
  ['parity-reasoning',['quant-039','repair-011']],
  ['odd-sum',['quant-102','repair-013']],
  ['center-coordinates',['quant-384','quant-625']],
  ['rectangle-diagonals',['quant-392','quant-903']],
  ['remainder-cycles',['math-074','quant-099','quant-354','repair-016','repair-017']],
  ['eliminate-middle',['quant-250','repair-014']],
  ['function-input',['quant-702','repair-015']],
  ['digit-parity',['math-038','repair-008']],
  ['adjacent-fractions',['quant-131','repair-007']],
  ['arc-diameter',['quant-028','repair-003']],
  ['ratio-difference',['quant-024','repair-004']],
  ['root-exponent',['quant-062','repair-005']]
].flatMap(([skill,ids])=>ids.map(id=>['ort26-'+id,'ort30-'+skill])));
// Rotate new 01-3 questions with their predecessors, retaining older shared skills.
for(let i=1;i<=57;i++){
  const suffix=String(i).padStart(3,'0');
  const prior='ort26-quant-'+suffix;
  const family=(i===35||i===36)?'ort26-loans':i===49?relatedSkills.get('ort26-repair-008'):
    relatedSkills.get(prior)||'ort33-pass-'+suffix;
  relatedSkills.set(prior,family);
  relatedSkills.set('ort26-pass-'+suffix,family);
}
const decision=editorialLedger(decisions);
const editorialStatus=row=>decision(row)?.status||'ACTIVE';
const eligible=row=>editorialStatus(row)==='ACTIVE';
const selection=typeof module==='object'&&module.exports ? require('./question-selection19') : null;
function build(W){
  const old=cache.get(W);if(old&&old.raw===W.ORT_BANK_V7&&old.topics===W.ORT_TOPICS)return old.result;
  const SEC_LABEL={A:'1. Колонкалар',B:'2. Математика',C:'3. Аналогия',D:'4. Окуп түшүнүү',E:'5. Грамматика'};
  const raw=W.ORT_BANK_V7||[];
  const topics=W.ORT_TOPICS||[];
  const byId=Object.fromEntries(topics.map(t=>[t.id,t]));
  const secOfTopic=Object.fromEntries(topics.map(t=>[t.id,t.sec]));
  function secOf(q){
    if(q.sec)return q.sec;
    if(q.topic&&secOfTopic[q.topic])return secOfTopic[q.topic];
    const c=q.category||'';
    if(c==='Математика I — чоңдуктарды салыштыруу')return 'A';
    if(c==='Сөздүк аналогия'||c==='Сүйлөмдү толуктоо')return 'C';
    if(c==='Текстти талдоо')return 'D';
    if(c==='Орфография жана грамматика')return 'E';
    return 'B';
  }
  function topicOf(q){
    if(q.topic)return q.topic;
    for(const t of topics){const s=t.src||{};
      if((s.cats||[]).includes(q.category)){
        if(s.re&&!new RegExp(s.re,'i').test(q.question))continue;
        return t.id;}}
    return null;
  }
  const escapeHTML=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function mathText(s){return escapeHTML(s).replace(/\^(\d+)/g,'<sup>$1</sup>').replace(/(\d+!?)\/(\d+!?)/g,'<span class="ort-frac"><span>$1</span><span>$2</span></span>');}
  function questionDiagram(q){return (q.figure||'')+(q.columns?'<div class="ort-columns">'+q.columns.map((x,i)=>'<div><b>'+['А КОЛОНКАСЫ','Б КОЛОНКАСЫ'][i]+'</b><div class="ort-column-box">'+mathText(x)+'</div></div>').join('')+'</div>':'');}
  const seen=new Set();
  const all=[],withheld=[];
  raw.forEach(q=>{
    if(q&&!eligible(q)){withheld.push({...q,topicId:topicOf(q)});return;}
    if(!q||!q.question||!Array.isArray(q.options)||q.options.length<2)return;
    const key=JSON.stringify([q.question,q.options,q.columns,q.figure,q.passageId]);
    if(seen.has(key))return;seen.add(key);
    const cat=String(q.category||'').startsWith('Тема: ')?(byId[q.topic]?.title||q.category):q.category;
    const sharedSkill=relatedSkills.get(q.canonicalId);
    const group=sharedSkill?{skillFamilyId:sharedSkill}:{};
    all.push({...q,...group,category:cat,id:q.id,diagram:questionDiagram(q),sec:secOf(q),topicId:topicOf(q)});
  });
  // «Логика» вариантына кошумча ой жүгүртүү суроолору
  const logic=all.filter(q=>q.topicId==='logic'||q.category==='Логика');
  const topicIndex=new Map();for(const q of all){if(!topicIndex.has(q.topicId))topicIndex.set(q.topicId,[]);topicIndex.get(q.topicId).push(q)}
  function forTopic(id){return topicIndex.get(id)||[]}
  const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
  /* Мультиплеер үчүн суроолорду тандоо */
  function pick({variant,count,topicId,topicIds,difficulty,seen=[],language='ky'}){
    count=Math.max(1,Math.min(30,+count||5));
    const selector = selection || g.AGARTUU_QUESTION_SELECTION;
    if (variant === 'ort') {
      const chosen = [];
      for (const section of ['A','B','C','D','E']) {
        const rows = all.filter(row => row.sec === section);
        const options = { used:chosen, seen, language, section };
        const part = section === 'D' ? selector.reading(rows,count,options) :
          section === 'C' ? selector.verbal(rows,count,options) : selector.select(rows,count,options);
        if (part.length !== count) return [];
        chosen.push(...part);
      }
      return chosen;
    }
    if (variant === 'logic') return selector.select(logic,count,{topicMode:true,seen});
    if (variant === 'topic') {
      const topics = [...new Set(Array.isArray(topicIds) && topicIds.length ? topicIds : [topicId])];
      const pool = topics.flatMap(id => typeof id === 'string' ? forTopic(id) : [])
        .filter(q => !difficulty || difficulty === 'all' || q.level === difficulty);
      return selector.select(pool,count,{topicMode:true,seen});
    }
    return selector.select(all.filter(row => row.sec === 'A' || row.sec === 'B'),count);

  }
  const result={all,withheld,topics,byId,SEC_LABEL,secOf,topicOf,forTopic,pick,shuffle};cache.set(W,{raw:W.ORT_BANK_V7,topics:W.ORT_TOPICS,result});return result;
}
Object.assign(build,{decision,eligible,editorialStatus,editorialLedger,decisions:Object.freeze(decisions.map(Object.freeze))});
if(typeof module!=='undefined'&&module.exports)module.exports=build;else g.ORT_buildBank=build;
})(typeof window!=='undefined'?window:globalThis);
