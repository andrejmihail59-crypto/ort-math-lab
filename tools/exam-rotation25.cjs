'use strict';
// Reproduce ten fixed-seed consecutive public training runs per language without accounts,
// personal history or the closed exam bank. The seed only controls sampling.
const q=require('../question-selection19');
const managed=require('../managed-question-bank17-server');
const audit=require('../exam25-server');
let seed=2500;
const random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/2**32);
const report={seed,ky:[],ru:[]};
for(const language of ['ky','ru']){
  const all=managed.teacherRows(null,language),exposures={},batches=[];
  for(let attempt=1;attempt<=10;attempt++){
    const seen=q.recentPractice(batches);
    const rotationHistory=all.filter(r=>exposures[q.canonical(r)]);
    const {selected:rows}=q.mock(all,30,{language,full:true,exposures,seen,rotationHistory,random});
    const seenBefore=Object.fromEntries([...'ABCDE'].map(section=>
      [section,rows.filter(r=>r.sec===section&&exposures[q.canonical(r)]).length]));
    report[language].push({
      attempt,size:rows.length,inAttemptDuplicates:rows.length-audit.counts(rows).canonical,
      seenBefore,recent:rows.filter(r=>seen.includes(q.canonical(r))).length,...audit.inspect(rows)
    });
    batches.push(rows.map(q.canonical));
    for(const id of batches.at(-1))exposures[id]=(exposures[id]||0)+1;
  }
}
console.log(JSON.stringify(report,null,2));
