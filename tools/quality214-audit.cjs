'use strict';

const path = require('node:path');
const root = path.resolve(process.argv[2] || path.join(__dirname,'..'));
const from = file => require(path.join(root,file));
const selection = from('question-selection19');
const managed = from('managed-question-bank17-server');
const subjects = from('subjects-server');
const audit = from('question-audit-server').audit();
const {coverage,levelOf} = from('topic-audit192-server');
const bank = from('bank-server');

function counts(rows, get) {
  const result = {};
  for (const row of rows) {
    const key = get(row);
    result[key] = (result[key] || 0) + 1;
  }
  return result;
}

const archived = new Map(audit.sources.map(row=>[row.source,{ raw:row.stored, normalized:row.checked,
  flagged:row.findings, exactMath:row.exactMath }]));
const reviewed = require('../question-selection19');
const key = row => reviewed.rotationFamily(row);

function sample(rows, language, kind) {
  let seed = 214;
  const random = ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/2**32);
  const counts = {};
  const picked = [], seenIds = new Set(), seenFamilies = new Set(), seenPassages = new Set();
  const index = new Map([...(language==='ru'?bank.russian:bank.all),...rows].map(row=>[selection.canonical(row),row]));
  const result = {sizes:[],repeatIds:0,repeatFamilies:0,repeatPassages:0,recentIds:0,recentFamilies:0};
  for(let i=0;i<10;i++) {
    const previous = selection.recentPractice ? selection.recentPractice(picked.map(set=>set.map(selection.canonical))) :
      (picked.at(-1) || []).map(selection.canonical);
    const measured=reviewed.recentPractice(picked.map(set=>set.map(selection.canonical)));
    const recentKeys = new Set(measured);
    const recentFamilies = new Set(measured.map(id=>key(index.get(id))));
    const preferences = { language,seen:previous,exposures:counts,random,
      rotationHistory:Object.keys(counts).map(id=>index.get(id)) };
    const items = kind==='math' ? selection.math(rows,10,preferences) : ['C','D','E'].flatMap(section=>
      selection.scoped(rows,5,{...preferences,section}));
    result.sizes.push(items.length);
    const incoming = new Set(items.filter(row=>row.passage).map(row=>row.passage));
    for (const passage of incoming) result.repeatPassages += Number(seenPassages.has(passage));
    for (const passage of incoming) seenPassages.add(passage);
    for (const row of items) {
      const id=selection.canonical(row), family=key(row);
      result.repeatIds+=Number(seenIds.has(id));result.repeatFamilies+=Number(seenFamilies.has(family));
      result.recentIds+=Number(recentKeys.has(id));result.recentFamilies+=Number(recentFamilies.has(family));
      seenIds.add(id);seenFamilies.add(family);counts[id]=(counts[id]||0)+1;
    }
    picked.push(items);
  }
  return result;
}

const main = {};
for (const language of ['ky','ru']) {
  const rows = managed.teacherRows(null,language);
  main[language] = { ...archived.get(language), independent:coverage(null,language).totals,
    levels:{math:counts(rows.filter(row=>['A','B'].includes(row.sec)),levelOf),
      language:counts(rows.filter(row=>['C','D','E'].includes(row.sec)),levelOf)},
    mathRotation:sample(rows,language,'math'),languageRotation:sample(rows,language,'language') };
}
const courses=Object.fromEntries(['kyrgyz','math'].map(id=>[id,{...archived.get(id),active:subjects[id].activeRows.length,
  topics:new Set(subjects[id].activeRows.map(row=>row[0])).size,levels:counts(subjects[id].activeRows,row=>row[5]||'medium')}]));
console.log(JSON.stringify({main,courses},null,2));
