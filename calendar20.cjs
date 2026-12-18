'use strict';

const dayMs = 86_400_000;
const todayInBishkek = now=>new Date(now+6*3_600_000).toISOString().slice(0,10);
const dateFor = instant=>new Date(instant).toISOString().slice(0,10);
const weekday = instant=>(new Date(instant).getUTCDay()+6)%7+1;

function calendar(state,now=Date.now()) {
  const today = todayInBishkek(now);
  const current = Date.parse(today+'T00:00:00Z');
  const settings = state.restDays || [];
  const history = state.days || {};
  const first = current-(weekday(current)-1)*dayMs;
  const week = Array.from({length:7},(_,index)=>{
    const instant = first+index*dayMs;
    const date = dateFor(instant);
    return {date,rest:settings.includes(weekday(instant)),done:Boolean(history[date]),current:date===today};
  });
  const summaries = Object.entries(history).filter(([date])=>date.startsWith(today.slice(0,7))&&date<=today);
  const month = { days:summaries.length,
    questions:summaries.reduce((sum,[,row])=>sum+row.total,0),
    correct:summaries.reduce((sum,[,row])=>sum+row.correct,0),
    seconds:summaries.reduce((sum,[,row])=>sum+row.seconds,0) };
  return {today,week,month,restDays:settings};
}

module.exports = { calendar, todayInBishkek };
