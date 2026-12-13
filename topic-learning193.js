(() => {
  'use strict';
  const profile = window.ORT_PROFILE12;
  const quality = window.AGARTUU_QUESTION_SELECTION;
  const stateKey = () => profile.key('agartuu_topic_learning_193');
  const queueKey = () => profile.key('agartuu_topic_pending_193');
  let busy = false;
  const read = (key, fallback) => {
    try { return JSON.parse(localStorage.getItem(key) || 'null') || fallback; } catch { return fallback; }
  };
  const write = (key,value) => { try { localStorage.setItem(key,JSON.stringify(value)); } catch {} };
  const state = () => read(stateKey(),{topics:{},weakest:[],strongest:[],mastered:0});
  function update(result) {
    write(stateKey(),result);
    window.dispatchEvent(new Event('ag:topic-progress'));
  }
  async function flush() {
    if (busy || !profile.id || !navigator.onLine) return;
    const account = await window.AGARTUU16.account.catch(()=>null);
    if (busy || !account?.profileId || profile.id!==account.profileId) return;
    busy = true;
    const currentKey=queueKey();
    try {
      const get = await fetch('/api/account/topic-learning',{cache:'no-store'});
      if (!get.ok) return;
      let remote = await get.json();
      let queue = read(currentKey,[]);
      while (queue.length && profile.id===account.profileId) {
        const next = queue[0];
        const response = await fetch('/api/account/topic-learning',{ method:'POST',headers:{'Content-Type':'application/json'},
          cache:'no-store',body:JSON.stringify({...next,profileId:account.profileId}) });
        if (!response.ok) {
          if (response.status!==409 || (await response.json()).code!=='TOPIC_ATTEMPT_INVALID') break;
        } else remote = await response.json();
        queue = read(currentKey,[]).filter(item=>item.id!==next.id);
        write(currentKey,queue);
      }
      if (!queue.length && profile.id===account.profileId) update(remote);
    } catch {} finally { busy=false; }
  }
  function record(topic,language,mode,items,choices) {
    const answerPairs=items.map((row,index)=>[String(row.id),choices.get(index) ?? null]);
    const right=items.reduce((n,row,i)=>n+Number(choices.get(i)===row.answer),0);
    const model=state();
    const previous=model.topics[topic] || {total:0,correct:0,attempts:0,testTotal:0,testCorrect:0,tests:0,mistakes:{ky:[],ru:[]}};
    const test=mode==='test';
    const marks=new Set(previous.mistakes[language] || []);
    items.forEach((row,index)=>{
      const id=String(row.id);
      marks.delete(id);
      if (choices.get(index)!==row.answer) marks.add(id);
    });
    const testItems=test ? {...previous.testItems,...Object.fromEntries(items.map((row,index)=>[
      quality.family(row) || quality.canonical(row),choices.get(index)===row.answer]))} : previous.testItems;
    const answers=Object.values(testItems || {});
    const next={...previous,total:previous.total+items.length,correct:previous.correct+right,attempts:previous.attempts+1,
      testTotal:previous.testTotal+(test?items.length:0),testCorrect:previous.testCorrect+(test?right:0),
      ...(testItems && {testItems}),
      tests:previous.tests+Number(test),mistakes:{...previous.mistakes,[language]:[...marks].slice(-30)}};
    next.percent=Math.round(100*(answers.length?answers.filter(Boolean).length/answers.length:next.correct/next.total));
    next.status=answers.length>=3 && next.percent>=80 ? 'mastered' : 'learning';
    model.topics[topic]=next;
    const entries=Object.entries(model.topics);
    model.weakest=entries.filter(([,row])=>row.total>=3 && row.percent<70).sort((a,b)=>a[1].percent-b[1].percent).slice(0,5).map(([id])=>id);
    model.strongest=entries.filter(([,row])=>row.status==='mastered').sort((a,b)=>b[1].percent-a[1].percent).slice(0,5).map(([id])=>id);
    model.mastered=entries.filter(([,row])=>row.status==='mastered').length;
    if(profile.id && globalThis.crypto?.randomUUID)
      write(queueKey(),[...read(queueKey(),[]),{id:crypto.randomUUID(),topic,language,mode,answers:answerPairs}]);
    update(model);
    flush();
  }
  window.AGARTUU_TOPIC_PROGRESS193={state,record,flush};
  window.addEventListener('online',flush);
  window.AGARTUU16.account.then(flush).catch(()=>{});
})();
