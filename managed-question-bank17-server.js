'use strict';

const { randomUUID, createHash } = require('node:crypto');
const bank = require('./bank-server');
const curriculum = require('./curriculum193');
const explanations = require('./answer-explanation1944');
const legacyArchive = require('./legacy-archive17');
const { verifiedAnswer, audit, templateKey, inspect } = require('./question-audit-server');

const {decision} = require('./bank_core');
const sources = { ky: bank.all.concat(bank.withheld.ky), ru: bank.russian.concat(bank.withheld.ru) };
const firstPilot = require('./ort19-pilot-server').lanes;
const verbalPilot = require('./ort191-verbal-server').lanes;
const pilot = { ky:[...firstPilot.ky,...verbalPilot.ky], ru:[...firstPilot.ru,...verbalPilot.ru] };
const drafts = new Map(Object.entries(pilot).flatMap(([language, rows]) => rows.map(row => [language + ':' + row.id, row])));
const languageReview = new Set([
  'ort191-reported-speech-punctuation-ky','ort191-fewer-ambiguities-ky',
  'ort191-maintain-setting-ky','ort191-maintain-setting-ru',
  'ort191-assumption-test-ky','ort191-assumption-test-ru',
  'ort191-case-after-thanks-ru','ort191-subordinate-boundary-ru'
]);
const levels = ['easy','medium','hard'];
const levelOf = row => ({ 'Жеңил':'easy','Орто':'medium','Орточо':'medium','Кыйын':'hard','Өтө кыйын':'hard','Татаал':'hard' })[row.level] || row.level;
const archiveSets = Object.fromEntries(Object.entries(sources).map(([language])=>[language,new Set([...(legacyArchive[language]||[]),...bank.withheld[language].map(r=>r.id)])]));
const key = (language,id) => language + ':' + String(id);
const baseline = new Map(Object.entries(sources).flatMap(([language,rows])=>rows.map(row=>[key(language,row.id),row])));
const levelName = { easy:'Жеңил', medium:'Орто', hard:'Кыйын' };
const knownTopic = new Map(bank.topics.map(row=>[row.id,row.sec]));
const fields = row => ({
  id: row.id, sec: row.sec, topicId: row.topicId, question: row.question, options: row.options,
  answer: row.answer, explanation: row.explanation || '', level: row.level,
  columns: row.columns || null, passage: row.passage || null, figure: row.figure || null,
  ...(row.canonicalId && { canonicalId:row.canonicalId }),
  ...(row.templateFamilyId && { templateFamilyId:row.templateFamilyId }),
  ...(row.skillFamilyId && { skillFamilyId:row.skillFamilyId }),
  ...(row.preserveOptionOrder && { preserveOptionOrder:true }),
  ...(row.solutionPatternId && { solutionPatternId:row.solutionPatternId }),
  ...(row.seconds && { seconds:row.seconds }), ...(row.source && { source:row.source }),
  ...(row.license && { license:row.license }),
  ...(row.provenance194 && { provenance194:row.provenance194 }),
  ...(row.passageTitle && { passageTitle: row.passageTitle }), ...(row.passageId && { passageId: row.passageId }),
  ...(row.readingRole && {readingRole:row.readingRole}), ...(row.passageSources && {passageSources:row.passageSources}),
  ...(row.kind && {kind:row.kind}), ...(row.relation && {relation:row.relation})
});
const normalize = value => String(value || '').normalize('NFC').trim().replace(/\s+/gu,' ');
const fingerprint = row => JSON.stringify([row.sec, normalize(row.question), row.columns?.map(normalize) || null, normalize(row.passage)]);

function view(entries, language, id) {
  const entry = key(language,id);
  const draft = drafts.get(entry);
  const original = baseline.get(entry);
  const history = entries?.[key(language,id)] || [];
  const latest = history.at(-1);
  if (!original && !draft && !latest) return null;
  return { editorial:decision(original||id), source: original ? fields(original) : null,
    question: history.findLast(row=>row.question)?.question || (draft && languageReview.has(draft.id) ? { ...draft, reviewStatus:'published' } : draft) || fields(original), history,
    status: archiveSets[language].has(String(id)) ? decision(id)?.status.toLowerCase()||'archived' : latest?.status || (draft ? languageReview.has(draft.id) ? 'published' : 'draft' : original?.reviewStatus || 'active'),
    locked: archiveSets[language].has(String(id)), revision: history.length };
}

function filtered(entries, {language, query, status, level, issue, section}) {
  const quality = new Map(audit().findings.filter(row=>row.source === language).map(row=>[row.id,row.codes]));
  const ids = new Set([...pilot[language], ...sources[language]].map(row=>String(row.id)));
  for (const row of Object.keys(entries || {})) if (row.startsWith(language+':')) ids.add(row.slice(3));
  return [...ids].flatMap(id=>{
    const item = view(entries,language,id), question = item.question;
    const codes = quality.get(id) || [];
    if ((section && question.sec!==section) || (status && item.status!==status) || (level && levelOf(question)!==level) || (issue && !codes.includes(issue)) ||
      (query && ![id,question.question,question.topicId].some(value=>String(value||'').toLowerCase().includes(query)))) return [];
    return [{ id, status:item.status, revision:item.revision, prompt:question.question, section:question.sec, topic:question.topicId,
      difficulty:levelOf(question), codes }];
  });
}

function edit(entries, language, id, draft, original, lessons = []) {
  const clean = (value, max) => typeof value === 'string' && value.trim() && value.length<=max ? value.trim().normalize('NFC') : '';
  const sec = original?.sec || draft?.sec;
  if (!draft || !['A','B','C','D','E'].includes(sec) || !levels.includes(draft.difficulty)) return null;
  const topicId = draft.topicId || null;
  if (topicId && (knownTopic.get(topicId) || lessons.find(lesson=>lesson.id===topicId)?.section)!==sec) return null;
  const question = clean(draft.question,3000), explanation = clean(draft.explanation,4000);
  const options = Array.isArray(draft.options) ? draft.options.map(option=>clean(option,350)) : [];
  const columns = Array.isArray(draft.columns) ? draft.columns.map(column=>clean(column,300)) : null;
  const passage = clean(draft.passage,15000) || null;
  if (!question || !explanation || options.length!==(sec==='B'?5:4) || options.some(option=>!option) ||
      new Set(options.map(normalize)).size!==options.length || !Number.isInteger(draft.answer) ||
      draft.answer<0 || draft.answer>=options.length || (sec==='A' && (columns?.length!==2 || !columns.every(Boolean) || options.length!==4)) ||
      (sec==='D' && !passage)) return null;
  const next = { id:original?.id ?? id ?? 'edit-'+randomUUID(), sec, topicId, question, options, answer:draft.answer,
    explanation, level:levelName[draft.difficulty],
    canonicalId:original?.canonicalId || original?.templateId || original?.id || id,
    templateFamilyId:original?.templateFamilyId || original?.templateId,
    ...(original?.skillFamilyId && { skillFamilyId:original.skillFamilyId }),
    ...(original?.preserveOptionOrder && { preserveOptionOrder:true }),
    solutionPatternId:original?.solutionPatternId,
    seconds:Number.isInteger(draft.seconds) && draft.seconds >= 15 && draft.seconds <= 600 ? draft.seconds :
      original?.seconds || (sec==='B'?120:60),
    source:original?.source || original?.origin || 'AGARTUU', license:original?.license || 'AGARTUU original',
    columns:sec==='A'?columns:null, passage:sec==='D'?passage:null,
    ...(original?.provenance194 && { provenance194:original.provenance194 }),
    figure:original?.figure || null, ...(sec==='D' && {passageId:original?.passage===passage && original.passageId || 'reading-'+createHash('sha256').update(normalize(passage)).digest('hex').slice(0,24)}),
    ...(original?.passageTitle && {passageTitle:original.passageTitle}),
    ...(original?.readingRole && original.passage === passage && {readingRole:original.readingRole, passageSources:original.passageSources}),
    ...(original?.kind && {kind:original.kind}), ...(original?.relation && {relation:original.relation}) };
  if (draft.solution) next.solution=explanations.fields(draft.solution);
  const pattern = templateKey(next);
  if (pattern && (sources[language].some(row => String(row.id)!==String(id) && templateKey(row)===pattern) ||
    Object.entries(entries || {}).some(([entry, history]) => entry.startsWith(language+':') && entry !== key(language,id) &&
      history.some(row => row.question && templateKey(row.question) === pattern)))) return null;
  const checked = verifiedAnswer(next);
  if (checked!==null && checked!==next.answer) return null;
  const shape = fingerprint(next);
  if (!original || shape!==fingerprint(original)) {
    const duplicate = sources[language].some(row=>String(row.id)!==String(id) && fingerprint(row)===shape) ||
      Object.entries(entries||{}).some(([entry,history])=>entry.startsWith(language+':') && entry!==key(language,id) &&
        history.some(row=>row.question && fingerprint(row.question)===shape));
    if (duplicate) return null;
  }
  return next;
}

function accountHistory(user) {
  return {...user.mainQuestionHistory17, _archivedTopics:user.archivedTopics193 || []};
}
function archivedTopic(entries, row) {
  return (entries?._archivedTopics || []).includes(curriculum.canonical(row.topicId));
}
function changes(entries, language) {
  const removed = bank.withheld[language].map(row=>row.id), published = [];
  for (const [entry, history] of Object.entries(entries || {})) {
    if (!entry.startsWith(language+':') || archiveSets[language].has(entry.slice(3))) continue;
    const latest = history.at(-1);
    if (latest.status==='archived' || (['pending','approved'].includes(latest.status) && !latest.hasPublished)) {
      removed.push(entry.slice(3));
      continue;
    }
    const version = history.findLast(row=>(row.status==='published' || (row.status==='approved' && row.hasPublished && !row.workflow)) && row.question);
    if (version && !inspect([version.question], language).findings.length) {
      const original=version.question;
      const source=original.provenance194;
      published.push(source ? {...original,explanation:original.explanation+'\n\n'+
        [source.title,source.author,source.license,source.licenseUrl,source.rightsUrl].filter(Boolean).join(' · ')} : original);
    }
    else if (latest.status==='approved' && !latest.workflow) {
      const row = baseline.get(entry);
      if (row) published.push(fields(row));
    }
  }
  const publishedById = new Map(published.map(row=>[row.id,row]));
  for (const row of pilot[language]) {
    if (languageReview.has(row.id) && !removed.includes(row.id) && !publishedById.has(row.id))
      publishedById.set(row.id,{...row, reviewStatus:'published'});
  }
  const intactPassage = row => {
    const seed = drafts.get(key(language,row.id));
    if (seed?.sec !== 'D') return true;
    const cohort = pilot[language].filter(item=>item.sec==='D' && item.passageId===seed.passageId);
    return cohort.every(item=> {
      const published = publishedById.get(item.id);
      return published?.passageId===row.passageId && published.passage===row.passage;
    });
  };
  for (const row of [...sources[language],...publishedById.values()]) {
    if (archivedTopic(entries,row)) removed.push(String(row.id));
  }
  return { removed:[...new Set(removed)],
    archivedTopics:entries?._archivedTopics || [],
    published:[...publishedById.values()].filter(row=>!archivedTopic(entries,row) && intactPassage(row)) };

}

let archivedPrompts;
function isArchivedPrompt(prompt) {
  if (!archivedPrompts) {
    archivedPrompts = new Set();
    for (const [language, rows] of Object.entries(sources)) {
      for (const row of rows) {
        if (!archiveSets[language].has(String(row.id))) continue;
        archivedPrompts.add(normalize(row.question).toLowerCase());
        const expanded = [row.passage,row.question,row.columns && 'А: ' + row.columns[0] + ' · Б: ' + row.columns[1]];
        archivedPrompts.add(normalize(expanded.filter(Boolean).join(' ')).toLowerCase());
      }
    }
    // The same short prompt may belong to a specific retained figure or passage.
    for (const [language, rows] of Object.entries(sources)) {
      for (const row of rows) if (!archiveSets[language].has(String(row.id))) archivedPrompts.delete(normalize(row.question).toLowerCase());
    }
  }
  return archivedPrompts.has(normalize(prompt).toLowerCase());
}

function teacherRows(entries, language) {
  const {removed,published}=changes(entries,language);
  const replace = new Map(published.map(row=>[String(row.id),row]));
  const omit = new Set(removed);
  const issues = new Set(audit().findings.filter(row=>row.source===language).map(row=>row.id));
  const safe = sources[language].filter(row=>!archiveSets[language].has(String(row.id)) && !omit.has(String(row.id))
    && !issues.has(String(row.id)) && !replace.has(String(row.id)));
  return [...safe,...published];
}

module.exports = { view, filtered, edit, key, changes, teacherRows, accountHistory, levelOf, isArchivedPrompt };
