'use strict';
const managed=require('../managed-question-bank17-server');
const audit=require('../exam25-server');
const q=require('../question-selection19');
const rows=['ky','ru'].map(lang=>managed.teacherRows(null,lang));
const report={combined:audit.counts(rows.flat()),approvedByAudit:0};
for(const [index,language] of ['ky','ru'].entries()){
  const bank=rows[index];
  const sample=q.mock(bank,30,{language,full:true,exposures:{},rotationHistory:[],random:()=>.27});
  report[language]={...audit.inventory(bank),candidate:audit.inspect(sample.selected)};
}
console.log(JSON.stringify(report,null,2));
