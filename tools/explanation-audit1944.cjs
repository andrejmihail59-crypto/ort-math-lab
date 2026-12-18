'use strict';

const fs = require('node:fs');
const managed = require('../managed-question-bank17-server');
const { canonical, family, signature } = require('../question-selection19');
const { verifiedAnswer } = require('../question-audit-server');
const { lookup } = require('../answer-explanation1944');
const catalog = require('../explanation-catalog-server');

const csv = ['language,section,id,topic,classification,verification'];
const totals = {};
for (const language of ['ky','ru']) {
  const seen = {ids:new Set(), families:new Set(), signatures:new Set()};
  totals[language] = Object.fromEntries([...'ABCDE'].map(section=>
    [section,{full:0,insufficient:0,missing:0,incorrect:0}]));
  for (const row of managed.teacherRows(null,language)) {
    const id=canonical(row), pattern=family(row), exact=signature(row);
    if (seen.ids.has(id) || (pattern && seen.families.has(pattern)) || seen.signatures.has(exact)) continue;
    seen.ids.add(id);
    if(pattern)seen.families.add(pattern);
    seen.signatures.add(exact);

    const independentlyComputed = verifiedAnswer(row);
    const classification = independentlyComputed!==null && independentlyComputed!==row.answer ? 'incorrect' :
      lookup(row,catalog) ? 'full' : row.explanation?.trim() ? 'insufficient' : 'missing';
    totals[language][row.sec][classification]++;
    csv.push([language,row.sec,row.id,row.topicId || '',classification,
      classification==='full'?'editorial':independentlyComputed===null?'structural':'arithmetic'].join(','));
  }
}
if(process.argv.includes('--csv')) fs.writeFileSync('AGARTUU1945_EXPLANATION_AUDIT.csv',csv.join('\n')+'\n');
console.log(JSON.stringify(totals,null,2));
