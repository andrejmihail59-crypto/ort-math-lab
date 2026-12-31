(() => {
  'use strict';

  const registry = new Map();
  const quality = window.AGARTUU_QUESTION_SELECTION;
  const revision = '31.0.0';
  const archive = window.AGARTUU_LEGACY_ARCHIVE;
  const historyKey = () => window.ORT_PROFILE12.key('agartuu_question_exposure');
  function exposure() {
    try {
      const data = JSON.parse(localStorage.getItem(historyKey()) || '[]');
      return Array.isArray(data) ? data.slice(-10).filter(Array.isArray) : [];
    } catch { return []; }
  }
  function remember(rows) {
    if (!rows.length) return;
    if (window.AGARTUU_QUESTION_EXPOSURE194) return window.AGARTUU_QUESTION_EXPOSURE194.remember(rows);
    try { localStorage.setItem(historyKey(),JSON.stringify([...exposure(),rows.map(quality.canonical)].slice(-10))); } catch {}
  }
  const archives = (language,id) => archive(language,id) || window.ORT_buildBank.eligible?.(id)===false || prepared(language).removed.has(String(id));
  function load(language) {
    const name = 'agartuu21_published_practice_' + language;
    let cached;
    try {
      cached = JSON.parse(localStorage.getItem(name) || 'null');
      if (cached?.revision !== revision) {
        const previous = cached || JSON.parse(localStorage.getItem('agartuu20_published_practice_' + language) ||
          localStorage.getItem('agartuu1945_published_practice_' + language) ||
          localStorage.getItem('agartuu1944_published_practice_' + language) ||
          localStorage.getItem('agartuu1942_published_practice_' + language) ||
          localStorage.getItem('agartuu1941_published_practice_' + language) ||
          localStorage.getItem('agartuu194_published_practice_' + language) ||
          localStorage.getItem('agartuu193_published_practice_' + language) ||
          localStorage.getItem('agartuu192_published_practice_' + language) ||
          localStorage.getItem('agartuu191_published_practice_' + language) ||
          localStorage.getItem('agartuu19_published_practice_' + language) || 'null');
        cached = {
          removed:previous?.removed || [], archivedTopics:previous?.archivedTopics || [],
          published:['19.4.1','19.4.2','19.4.4','19.4.5','20.0.0','21.0.0','21.0.1','21.3.0','21.4.0','21.5.0','21.6.0','27.0.0'].includes(previous?.revision) ? previous.published : []
        };
      }
    } catch {}
    const state = { cached };
    registry.set(language,state);
    state.ready = fetch('/api/question-bank17/practice?language=' + language, {
      cache:'no-store', signal:AbortSignal.timeout(3000)
    }).then(response=>response.ok ? response.json() : null).then(delta=>{
      if (delta?.revision !== revision || !Array.isArray(delta.removed) || !Array.isArray(delta.published)) return;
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
    const published = new Map(window.ORT_buildBank({ ORT_BANK_V7:raw.filter(row=>!archive(language,row.id) && !removed.has(String(row.id))).map(row=>({ ...row, topic:row.topicId })),
      ORT_TOPICS:window.ORT_TOPICS }).all.map(row=>[String(row.id),row]));
    state.processed = { removed, published, archivedTopics:new Set(stored?.archivedTopics || []) };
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
    isTopicArchived:(locale,id)=>prepared(locale).archivedTopics.has(id),
    recent: () => exposure().flat(),
    remember,
    ready: language=>(registry.get(language)||load(language)).ready
  };
  load('ky');
  load('ru');
})();
