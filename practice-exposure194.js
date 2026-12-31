(() => {
  'use strict';

  const profile = window.ORT_PROFILE12;
  const {canonical,recentPractice} = window.AGARTUU_QUESTION_SELECTION;
  const endpoint = '/api/account/question-exposure';
  const stateKey=profile.key('agartuu194_exposure_counts');
  const eventPrefix=profile.key('agartuu194_exposure_event_');
  const legacyKey=profile.key('agartuu_question_exposure');
  const importedKey=profile.key('agartuu194_exposure_migrated');
  let syncing;

  function read(key,value) {
    try { return JSON.parse(localStorage.getItem(key) || 'null') ?? value; } catch { return value; }
  }
  function write(key,value) {
    try { localStorage.setItem(key,JSON.stringify(value)); } catch {}
  }
  function legacyBatches() {
    const stored=read(legacyKey,[]);
    return Array.isArray(stored)?stored.filter(Array.isArray).slice(-10):[];
  }
  function floor() {
    const counts=new Map();
    for (const batch of legacyBatches()) {
      for (const id of new Set(batch.map(String))) counts.set(id,(counts.get(id) || 0)+1);
    }
    return Object.fromEntries(counts);
  }
  function state() { return read(stateKey,{counts:{},revision:0}); }
  function queue() {
    try {
      return Object.keys(localStorage).filter(key=>key.startsWith(eventPrefix)).map(key=>read(key,null))
        .filter(row=>row && typeof row.id==='string' && Array.isArray(row.ids)).sort((a,b)=>a.time-b.time);
    } catch { return []; }
  }
  function batchesFor(local) { return local.batches || (local.recent?.length?[local.recent]:[]); }
  function appendBatch(batches,ids) {
    if (!Array.isArray(ids) || !ids.length || (batches.at(-1)?.length===ids.length && ids.every(id=>batches.at(-1).includes(id)))) return batches;
    return [...batches,ids].slice(-3);
  }
  function recent() {
    const local=state();
    const stored=batchesFor(local);
    const recent=stored.length ? stored : legacyBatches();
    return recentPractice(queue().map(event=>event.ids).reduce(appendBatch,recent));
  }
  function counts() {
    const result=new Map(Object.entries(state().counts));
    for (const [id,minimum] of Object.entries(floor())) result.set(id,Math.max(result.get(id) || 0,minimum));
    for (const event of queue()) for (const id of event.ids) result.set(id,(result.get(id) || 0)+1);
    return Object.fromEntries(result);
  }
  function received(data, events, legacy) {
    const previous=state();
    if (data.revision>=previous.revision) {
      const batches=[...events.map(event=>event.ids),data.recent].reduce(appendBatch,batchesFor(previous));
      write(stateKey,{revision:data.revision,counts:data.counts,recent:data.recent,batches});
    }
    for (const event of events) localStorage.removeItem(eventPrefix+event.id);
    if (legacy) write(importedKey,true);
  }
  function latestLegacy() {
    if (read(importedKey,false)) return undefined;
    const previous=floor();
    return Object.keys(previous).length?previous:undefined;
  }
  async function request(body) {
    const controller=new AbortController();
    const timer=setTimeout(()=>controller.abort(),body?.action==='build'?45000:10000);
    try {
      const result=await fetch(endpoint,{cache:'no-store',signal:controller.signal,...(body && {
        method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...body,profileId:profile.id})
      })});
      const data=await result.json().catch(()=>null);
      if (!result.ok || !data?.counts || !Number.isInteger(data.revision) ||
          (body?.action==='build' && !Array.isArray(data.items))) {
        throw Object.assign(Error('Question exposure request failed.'),{
          status:result.ok?502:result.status,code:data?.code
        });
      }
      return data;
    } catch (error) {
      if (controller.signal.aborted) throw Object.assign(Error('Timeout'),{code:'TIMEOUT'});
      if (error instanceof TypeError) throw Object.assign(Error('Network failure'),{code:'NETWORK'});
      throw error;
    } finally { clearTimeout(timer); }
  }

  function ready(refresh=false) {
    if (!profile.id || !navigator.onLine) return Promise.resolve();
    if (syncing) return syncing;
    const work=async()=>{
      const legacy=latestLegacy();
      let events=queue().slice(0,20);
      if (!events.length && !legacy) {
        if (refresh) received(await request(),[]);
        return;
      }
      received(await request({action:'record',legacy,events}),events,legacy);
      while ((events=queue().slice(0,20)).length) received(await request({action:'record',events}),events);
    };
    syncing=work().catch(()=>{}).finally(()=>{syncing=null;});
    return syncing;
  }

  function remember(rows) {
    if (!rows.length) return;
    const ids=[...new Set(rows.map(canonical))].slice(0,150);
    if (!profile.id) {
      const next=new Map(Object.entries(counts()));
      for (const id of ids) next.set(id,(next.get(id) || 0)+1);
      write(stateKey,{revision:0,counts:Object.fromEntries(next),recent:ids,batches:appendBatch(batchesFor(state()),ids)});
      return;
    }
    const id=crypto.randomUUID();
    write(eventPrefix+id,{id,ids,time:Date.now()});
    ready();
  }

  // Keep the same receipt if the server committed but the response was
  // lost. Scope to this tab, account and settings, including manual retries.
  const pending=new Map();
  const inFlight=new Map();
  function build(settings) {
    if (!profile.id) return Promise.resolve(null);
    const key=profile.key('ag26_pending_'+JSON.stringify(settings));
    if (!inFlight.has(key)) inFlight.set(key,assemble(key,settings).finally(()=>inFlight.delete(key)));
    return inFlight.get(key);
  }
  async function assemble(key,settings) {
    if (!navigator.onLine) throw Object.assign(Error('Offline'),{code:'NETWORK'});
    await ready();
    const legacy=latestLegacy(), events=queue().slice(0,20);
    let receipt=pending.get(key);
    try { receipt ||= JSON.parse(sessionStorage.getItem(key)); } catch {}
    if (!receipt?.id || !(receipt.until>Date.now())) {
      receipt={id:crypto.randomUUID(),until:Date.now()+600000};
      pending.set(key,receipt);
      try { sessionStorage.setItem(key,JSON.stringify(receipt)); } catch {}
    }
    const clear=()=>{
      pending.delete(key);
      try { sessionStorage.removeItem(key); } catch {}
    };
    const body={...settings,action:'build',id:receipt.id,events,legacy};
    let data;
    try {
      try { data=await request(body); }
      catch (error) {
        if (!navigator.onLine || !(error.code==='NETWORK' || [502,503,504].includes(error.status))) throw error;
        data=await request(body);
      }
    } catch (error) {
      if (error.status>=400 && error.status<500 && error.status!==408) clear();
      throw error;
    }
    received(data,events,legacy);
    clear();
    return data;
  }

  window.AGARTUU_QUESTION_EXPOSURE194={counts,recent,remember,ready,build};
  window.addEventListener('online',()=>ready(true));
})();
