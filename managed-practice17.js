(() => {
  'use strict';

  const registry = new Map();
  const archives = window.AGARTUU_LEGACY_ARCHIVE;
  function load(language) {
    const name = 'agartuu19_published_practice_' + language;
    let cached;
    try { cached = JSON.parse(localStorage.getItem(name) || 'null'); } catch {}
    const state = { cached };
    registry.set(language,state);
    state.ready = fetch('/api/question-bank17/practice?language=' + language, {
      cache:'no-store', signal:AbortSignal.timeout(3000)
    }).then(response=>response.ok ? response.json() : null).then(delta=>{
      if (!delta || !Array.isArray(delta.removed) || !Array.isArray(delta.published)) return;
      state.cached = delta;
      delete state.processed;
      try { localStorage.setItem(name,JSON.stringify(delta)); } catch {}
    }).catch(()=>{});
    return state;
  }

  function prepared(language) {
    const state = registry.get(language) || load(language);
    if (state.processed) return state.processed;
    const stored = state.cached;
    const raw = Array.isArray(stored?.published) ? stored.published : [];
    const removed = new Set(Array.isArray(stored?.removed) ? stored.removed : []);
    const published = new Map(window.ORT_buildBank({ ORT_BANK_V7:raw.filter(row=>!archives(language,row.id)).map(row=>({ ...row, topic:row.topicId })),
      ORT_TOPICS:window.ORT_TOPICS }).all.map(row=>[String(row.id),row]));
    state.processed = { removed, published };
    return state.processed;
  }

  function apply(rows, language, topic = null) {
    const { removed, published } = prepared(language);
    const existing = rows.filter(row=>!removed.has(String(row.id)) && !published.has(String(row.id)) && !archives(language,row.id));
    return [...existing,...[...published.values()].filter(row=>!topic||row.topicId===topic)];
  }

  window.AGARTUU_PRACTICE = {
    apply,
    isArchived: archives,
    ready: language=>(registry.get(language)||load(language)).ready
  };
  load('ky');
  load('ru');
})();
