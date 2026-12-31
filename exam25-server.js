'use strict';
// Audit public practice only. A structural pass is never approval for a private exam.
const selection=require('./question-selection19');
const {templateKey}=require('./question-audit-server');
const id=q=>selection.canonical(q).replace(/-(ky|ru)$/u,'');
const picture=q=>!!(q.figure||q.image);
const count=(rows,key)=>{
  const tally=new Map();
  for(const row of rows){const k=key(row);if(k)tally.set(k,(tally.get(k)||0)+1)}
  return Object.fromEntries([...tally].sort(([a],[b])=>String(a).localeCompare(String(b))));
};
function counts(rows){
  const canonical=new Set(),signatures=new Set(),byFamily=new Set(),illustrated=new Set();
  let duplicates=0,translations=0;
  for(const row of rows){
    const key=id(row),sig=selection.signature(row);
    if(picture(row))illustrated.add(key);
    if(canonical.has(key)){translations++;continue}
    if(signatures.has(sig)){duplicates++;continue}
    canonical.add(key);signatures.add(sig);
    byFamily.add(selection.rotationFamily(row)?.replace(/-(ky|ru)$/u,'')||key);
  }
  return {records:rows.length,canonical:canonical.size,reusedIdentity:translations,identicalContent:duplicates,rotationFamilies:byFamily.size,illustratedIds:illustrated.size};
}
// Repeated phrasing is a review signal, never proof of duplication.
// Keep only opaque IDs in the output. Passage content is deliberately excluded.
function reviewPairs(rows) {
  const buckets=new Map(),pairs=[];
  for(const row of rows){
    const words=[row.question,...(row.columns||[])].join(' ').toLowerCase().normalize('NFC')
      .replace(/\d+(?:[.,]\d+)?/gu,'#').match(/[\p{L}#]+/gu)||[];
    if(words.length<8)continue;
    const grams=new Set(words.slice(1).map((word,i)=>words[i]+' '+word));
    const candidates=new Map();
    for(const gram of grams) {
      const key=row.sec+'|'+gram;
      const entries=buckets.get(key)||[];
      for(const ref of entries)candidates.set(ref,(candidates.get(ref)||0)+1);
    }
    const entry={id:id(row),size:grams.size};
    for(const [ref,shared] of candidates){
      const score=shared/(ref.size+entry.size-shared);
      if(score>=0.72)pairs.push([ref.id,entry.id,Number(score.toFixed(3))]);
    }
    for(const gram of grams){
      const key=row.sec+'|'+gram;
      if(!buckets.has(key))buckets.set(key,[]);
      buckets.get(key).push(entry);
    }
  }
  return pairs;
}
function inventory(rows){
  const blocks=count(rows,q=>q.passage);
  const shapes=count(rows,templateKey);
  return {...counts(rows),reviewPairs:reviewPairs(rows),sections:count(rows,q=>q.sec),topics:count(rows,q=>q.topicId||'unclassified'),
    illustrations:rows.filter(picture).length,passages:Object.keys(blocks).length,
    longBlocks:Object.entries(blocks).filter(([text,n])=>n>=10&&words(text)>=400&&words(text)<=850).length,
    numberOnlyGroups:Object.values(shapes).filter(n=>n>1).length,issues:rows.filter(q=>!valid(q)).map(id)};
}
function words(s){return (s.match(/[\p{L}\p{N}]+(?:[-’][\p{L}\p{N}]+)*/gu)||[]).length}
function valid(row){
  const options=row.options;
  return !!(row.question?.trim()&&row.explanation?.trim()&&Array.isArray(options)&&options.length===(row.sec==='B'?5:4)&&
    new Set(options.map(x=>String(x).normalize('NFC').trim())).size===options.length&&options.every(x=>String(x).trim())&&
    Number.isInteger(row.answer)&&row.answer>=0&&row.answer<options.length&&
    (row.sec!=='A'||row.columns?.length===2)&&(row.sec!=='D'||row.passage?.trim()&&row.passageId));
}
function inspect(rows,previous=[]){
  const problems=[],math={},blocks=[];
  const old=new Set(previous.map(id)),oldTexts=new Set(previous.map(q=>q.passage).filter(Boolean));
  if(rows.length!==150)problems.push('length');
  if(rows.some((q,i)=>q.sec!=='ABCDE'[Math.floor(i/30)]||!valid(q)))problems.push('section/format');
  if(rows.some((q,i)=>selection.testConflicts(q,rows.slice(0,i)))||counts(rows).canonical!==rows.length)problems.push('duplicates');
  if(rows.some(q=>old.has(id(q))||oldTexts.has(q.passage)))problems.push('previous exposure');
  const figures=rows.slice(0,60).filter(picture).length;
  for(const sec of 'AB')math[sec]=count(rows.filter(q=>q.sec===sec),selection.domainOf);
  const completion=q=>q.kind==='completion'||/^(complete|contrast|cause)/u.test(selection.topicOf(q));
  if(rows.slice(60,90).some((q,i)=>completion(q)!==(i>=20)))problems.push('20+10');
  for(const start of [90,100,110]){
    const group=rows.slice(start,start+10),text=group[0]?.passage||'';
    const role=start===110?'paired':'standalone';
    if(group.length!==10||group.some(q=>q.readingRole!==role||q.passage!==text)||words(text)<400||words(text)>850)problems.push('reading '+start);
    if(role==='paired'){
      const parts=text.split(/\n\s*II (?:үзүндү|отрывок)\./u);
      if(parts.length!==2||parts.some(part=>words(part)<400||words(part)>850))problems.push('paired text length');
    }
    blocks.push({id:group[0]?.passageId,words:words(text),role:group[0]?.readingRole||'unclassified'});
  }
  if(new Set(blocks.map(b=>b.id)).size!==3)problems.push('repeated reading');
  if(figures<15||figures>20)problems.push('visual target');
  return {problems,math,figures,blocks};
}
module.exports={counts,inspect,inventory,id};
