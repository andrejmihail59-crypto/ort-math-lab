'use strict';

const {randomUUID,randomInt} = require('node:crypto');
const quality = require('./question-selection19');
const curriculum = require('./curriculum193');
const { levelOf } = require('./managed-question-bank17-server');
const { lookup } = require('./answer-explanation1944');
const catalog = require('./explanation-catalog-server');

const day = 86_400_000;
const intervals = [1,3,7,14,30];
const levels = ['easy','medium','hard'];
const schedule = (now,days)=>new Date(now+day*days).toISOString();

function choose(rows,{map,exposures,topic,count,now=Date.now(),mode='practice',random=randomInt}) {
  const indexed = new Map(map.topics.map(row=>[row.id,row]));
  const candidates = rows.flatMap(row=>{
    const id = curriculum.canonical(row.topicId);
    const mastery = indexed.get(id);
    if (!mastery || topic && id!==topic) return [];
    const solution = lookup(row,catalog);
    if (!solution) return [];
    return [{row,id,mastery,solution,views:exposures[quality.canonical(row)] || 0}];
  });
  const selected = [];
  const sections = new Map();
  const topics = new Map();
  for (let index=0; index<count; index++) {
    const used = selected.map(row=>row.row);
    const available = candidates.filter(candidate=>!quality.conflicts(candidate.row,used));
    if (!available.length) break;
    const views = Math.min(...available.map(candidate=>candidate.views));
    const score = candidate=>{
      const row = candidate.row;
      const {status,due}=candidate.mastery;
      const difficulty = Math.max(0,levels.indexOf(levelOf(row)));
      const target = status==='mastered'?2 : status==='review'||status==='learning'?0 : 1;
      const dueNow = due && Date.parse(due)<=now;
      const focus = mode==='daily' ? index%5 : index%4;
      const focusScore = focus===0 ? (dueNow ? 14 : status==='review'?10:0) :
        focus===1 ? (status==='learning'?8:status==='review'?6:0) :
        focus===2 ? (status==='unmeasured'?9:0) :
        focus===3 ? (mode==='daily' && (row.sec==='C'||quality.domainOf(row)==='reasoning') ? 10 :
          status==='mastered'?8:0) : 0;
      return focusScore-Math.abs(difficulty-target)*3-(sections.get(row.sec)||0)*3-(topics.get(candidate.id)||0)*5;
    };
    const unseen = available.filter(candidate=>candidate.views===views).map(candidate=>({...candidate,score:score(candidate)}));
    const best = Math.max(...unseen.map(row=>row.score));
    const tied = unseen.filter(row=>row.score===best);
    const picked = tied[random(tied.length)];
    selected.push(picked);
    sections.set(picked.row.sec,(sections.get(picked.row.sec)||0)+1);
    topics.set(picked.id,(topics.get(picked.id)||0)+1);
  }
  return selected.map(({row,id,solution})=>({ id:row.id,key:randomUUID(),canonicalId:quality.canonical(row),
    sec:row.sec,topicId:id,question:row.question,options:row.options,columns:row.columns,figure:row.figure,
    passage:row.passage,passageTitle:row.passageTitle,readingRole:row.readingRole,answer:row.answer,solution,
    level:levelOf(row) }));
}

function project(active) {
  if (!active) return null;
  const {answer,solution, ...question} = active.items[active.responses.length];
  return {id:active.id,language:active.language,mode:active.mode,minutes:active.minutes,number:active.responses.length+1,
    total:active.items.length,question};
}

function record(progress,active,now=Date.now()) {
  const next = {...progress};
  const byTopic = new Map();
  for (const [index,response] of active.responses.entries()) {
    if (response.choice===null) continue;
    const question = active.items[index];
    const items = byTopic.get(question.topicId) || [];
    items.push([question.canonicalId,response.choice===question.answer]);
    byTopic.set(question.topicId,items);
  }
  for (const [id,newItems] of byTopic) {
    const old = next[id] || {};
    const right = newItems.every(([,correct])=>correct);
    const dueNow = !old.due || Date.parse(old.due)<=now;
    const step = right ? Math.min(intervals.length-1,(old.step ?? -1)+Number(dueNow)) : 0;
    const due = right && !dueNow ? old.due : schedule(now,intervals[Math.max(0,step)]);
    next[id] = {attempts:(old.attempts||0)+newItems.length,items:{...old.items,...Object.fromEntries(newItems)},
      last:new Date(now).toISOString(),due,step};
  }
  return next;
}

function result(active,now=Date.now()) {
  const review = active.items.map((row,index)=>({...row,choice:active.responses[index].choice,seconds:active.responses[index].seconds}));
  return {id:active.id,language:active.language,mode:active.mode,minutes:active.minutes,date:new Date(now).toISOString(),
    total:review.length,correct:review.filter(row=>row.choice===row.answer).length,
    seconds:review.reduce((sum,row)=>sum+row.seconds,0), review};
}

module.exports = { choose,project,record,result };
