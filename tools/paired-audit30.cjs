'use strict';
// Usage: node tools/paired-audit30.cjs [local-report.csv]
// This is an inventory and a review queue, not a certificate of semantic quality.
const {execFileSync}=require('node:child_process');
const path=require('node:path'),vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const managed=require('../managed-question-bank17-server'),bank=require('../bank-server');
const core=require('../bank_core'),{inspect}=require('../question-audit-server');
const {canonical,signature,family}=require('../question-selection19');
const base={ORT_BANK_V7:[],ORT_RU72:[]};
const root=path.join(__dirname,'..');
vm.runInNewContext(execFileSync('git',['show','a9b35df:ort26.js'],{cwd:root,encoding:'utf8',maxBuffer:32000000}),{window:base},{timeout:10000});
const before=new Set(base.ORT_BANK_V7.map(canonical));
assert.equal(before.size,2185);
const norm=s=>s.toLowerCase().replace(/ё/g,'е').split(/\s*:\s*/).sort().join(':');
const index=list=>new Map(list.map(q=>[canonical(q),q]));
const overlap=new Map(),pending=new Set();
const all=['ky','ru'].map(lang=>{
 const pool=managed.teacherRows(null,lang);
 const items=pool.filter(q=>canonical(q).startsWith('ort26-'));
 const audit=inspect(items,lang);
 console.log(lang,'paired in circulation',items.length,'format findings',audit.findings.length,'simple computations',audit.exactMath);
 assert.deepEqual(audit.findings,[],lang+' format audit');
 const templates=new Map();
 for(const q of items){
  const key=family(q);
  if(!key)continue;
  assert(!templates.has(key),lang+' repeated template '+templates.get(key)+' / '+canonical(q));
  templates.set(key,canonical(q));
 }
 const expressions=new Map();
 for(const q of pool.filter(x=>x.sec==='C')){
  for(const text of [q.question,...q.options]){
   if(!text.includes(':'))continue;
   const key=norm(text);
   if(!expressions.has(key))expressions.set(key,new Set());
   expressions.get(key).add(canonical(q));
  }
 }
 for(const q of items.filter(q=>q.kind==='analogy')){
  const similar=[...(expressions.get(norm(q.question))||[])].filter(x=>x!==canonical(q));
  if(similar.length){
   pending.add(canonical(q));
   overlap.set(canonical(q)+lang,similar.join(' '));
  }
 }
 assert.equal(new Set(items.map(signature)).size,items.length);
 const list=items.concat(bank.withheld[lang].filter(q=>canonical(q).startsWith('ort26-')));
 const map=index(list);
 assert.equal(list.length,map.size);
 return map;
});
const [ky,ru]=all;
assert.deepEqual([...ky.keys()].sort(),[...ru.keys()].sort());
for(const id of before)assert(ky.has(id),id);
const counts={},report=['id,part,origin,delivery,ky_pair_overlap,ru_pair_overlap,diagram,solution_sequence_diff,archive_date,successor'];
const figures=new Set();
// A shortened intermediate step or a number spelled out in prose also trips this flag.
// Never archive based solely on this triage signal.
const steps=q=>JSON.stringify(q.explanation.match(/\\\(.*?\\\)|\d+(?:[.,]\d+)?/g)||[]);
let differences=0;
for(const [id,k] of ky){
 const r=ru.get(id);
 for(const field of ['answer','sec','topic','level','kind','passageId'])assert.equal(k[field],r[field],id+' '+field);
 const key=k.kind==='analogy'?'C1':k.sec==='C'?'C2':k.sec;
 const c=counts[key]??={before:0,created:0,active:0,archived:0,review:0,overlap:0};
 const status=core.editorialStatus(k);
 c[before.has(id)?'before':'created']++;
 c[status.toLowerCase()]++;
 if(pending.has(id))c.overlap++;
 if(!before.has(id)&&k.figure)figures.add(k.figure);
 const diff=status==='ACTIVE'&&['A','B'].includes(key)&&steps(k)!==steps(r);
 if(diff)differences++;
 const event=core.decisions.findLast(x=>x.id===id&&x.status===status);
 report.push([id,key,before.has(id)?'existing':'new',status,overlap.get(id+'ky'),overlap.get(id+'ru'),k.figure?1:0,diff?1:0,event?.date,event?.replacement].join(','));
}
console.table(counts);
console.log('math solution sequence differences for editorial review',differences);
console.log('new distinct SVG strings',figures.size,'pair overlap candidates',pending.size);
if(process.argv[2])fs.writeFileSync(process.argv[2],report.join('\n')+'\n');
