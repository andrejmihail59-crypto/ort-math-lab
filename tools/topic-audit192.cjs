'use strict';

const { coverage } = require('../topic-audit192-server');
const quality = require('../question-selection19');
const managed = require('../managed-question-bank17-server');
const evidence = require('../ceatm192');
const legacy = require('../legacy-archive17');

const summarize = (rows, by) => rows.reduce((summary,row)=>{
  const key = by(row) || 'unassigned';
  summary[key] = (summary[key] || 0) + 1;
  return summary;
},{});

function mockAudit() {
  let seed = 192;
  const random = () => (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32;
  const output = [];
  for (const language of ['ky','ru']) {
    const active = managed.teacherRows(null,language);
    const archived = new Set(legacy[language]);
    const past = [];
    for (const [kind,count] of [
      ...[5,10,15,20,25,30,5,10,15,20,25,30].map(n=>['math',n]),
      ...[1,2,3,4,5,10,15,20,25,30].map(n=>['five',n])
    ]) {
      const seen = past.slice(-10).flat();
      const opts = { seen, language, random };
      const rows = [];
      if (kind==='math') rows.push(...quality.math(active,count,opts));
      else for (const section of 'ABCDE') {
        const pool = active.filter(row=>row.sec===section);
        const options = { ...opts, section, used:rows, full:count===30 };
        rows.push(...(section==='C'?quality.verbal(pool,count,options) :
          section==='D'?quality.reading(pool,count,options):quality.select(pool,count,options)));
      }
      const requested = kind==='math'?count:count*5;
      const complete = rows.length===requested;
      const math = rows.filter(row=>'AB'.includes(row.sec));
      output.push({
        language,kind,requested,selected:rows.length,complete,
        topics:Object.keys(summarize(rows,quality.topicOf)).length,
        geometry:math.length ? Math.round(math.filter(quality.isGeometry).length/math.length*100) : 0,
        repeatedIds:rows.length-new Set(rows.map(quality.canonical)).size,
        repeatedFamilies:rows.filter((row,index)=>quality.conflicts(row,rows.slice(0,index))).length,
        previouslySeen:rows.filter(row=>seen.includes(quality.canonical(row))).length,
        archived:rows.filter(row=>archived.has(String(row.id))).length,
        levels:summarize(rows,row=>row.level)
      });
      if (complete) past.push(rows.map(quality.canonical));
    }
  }
  return output;
}

function report() {
  const formats = ['ky','ru'].map(language=>coverage(null,language));
  return {
    benchmark:evidence.byLanguage,
    classifications:evidence.items,
    verbal:evidence.verbal,
    verbalTopics:evidence.verbalTopics,
    sections:formats,
    shortages:formats.flatMap(row=>row.topics.filter(topic=>topic.unique<2).map(topic=>({language:row.language,...topic}))),
    mock:mockAudit()
  };
}

if(require.main===module) process.stdout.write(JSON.stringify(report(),null,2)+'\n');
module.exports = { mockAudit, report };
