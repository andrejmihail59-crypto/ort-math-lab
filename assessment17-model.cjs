'use strict';

const fs = require('node:fs');
const quality = require('./question-selection19');
const format = require('./question-format1942');
const explanations = require('./answer-explanation1944');
const { randomInt, randomUUID } = require('node:crypto');

const official = Object.freeze({
  year: 2026,
  source: 'https://testing.kg/media/uploads/2026/06/01/brosh_rus_2026.pdf',
  sections: { A: [30, 30], B: [30, 60], C: [30, 30], D: [30, 60], E: [30, 35] }
});
const languages = ['ky', 'ru'];
const tiers = ['easy', 'medium', 'hard'];
const diagrams = new Set(['triangle', 'lines', 'right-distance']);
const comparisonLabels = {
  ky: ['Колонка А чоң', 'Колонка Б чоң', 'Эки чоңдук барабар', 'Маалымат жетишсиз'],
  ru: ['Величина в колонке А больше', 'Величина в колонке Б больше', 'Величины равны', 'Недостаточно данных']
};

const cleanText = (value, limit) => typeof value === 'string' && value.trim().length > 0 && value.length <= limit;
function verifyLocales(question) {
  return languages.every(language => {
    const value = question.languages?.[language];
    const count = question.section === 'B' ? 5 : 4;
    return cleanText(value?.prompt, 3000) && cleanText(value.explanation, 4000) &&
      (question.section === 'A' ? value.columns?.length === 2 && value.columns.every(item => cleanText(item, 300))
        : value.options?.length === count && value.options.every(item => cleanText(item, 300)) &&
          new Set(value.options.map(item => item.normalize('NFC').trim())).size === count) &&
      (!value.passage || cleanText(value.passage, 15000)) &&
      (!value.solution || explanations.valid({...value,section:question.section,kind:question.kind},value.solution));
  });
}

function validateBank(input) {
  if (!cleanText(input?.version, 60) || !Array.isArray(input.questions) || input.questions.length > 3000)
    throw Error('Invalid assessment bank');
  const ids = new Set();
  const prompts = new Set();
  for (const question of input.questions) {
    if (!question || !cleanText(question.id, 80) || ids.has(question.id) || !Object.hasOwn(official.sections, question.section) ||
        !tiers.includes(question.difficulty) || !cleanText(question.topic, 100) || !verifyLocales(question) ||
        (question.skillFamilyId!==undefined && !cleanText(question.skillFamilyId,100)) ||
        (question.preserveOptionOrder!==undefined && typeof question.preserveOptionOrder!=='boolean') ||
        !Number.isInteger(question.answer) || question.answer < 0 || question.answer >= (question.section === 'B' ? 5 : 4) ||
        (question.section === 'C' && !['analogy', 'completion'].includes(question.kind)) ||
        (question.section === 'D' && !languages.every(language => question.languages[language].passage)) ||
        (question.diagram && !diagrams.has(question.diagram)))
      throw Error('Invalid assessment question');
    for (const language of languages) {
      const { prompt, columns, passage } = question.languages[language];
      const key = JSON.stringify([question.section, language, prompt.normalize('NFC').trim(), columns || null, passage || null]);
      if (prompts.has(key)) throw Error('Duplicate assessment question');
      prompts.add(key);
    }
    ids.add(question.id);
  }
  return input;
}

function openBank(filename) {
  if (!filename) return validateBank({ version: 'pending', questions: [] });
  return validateBank(JSON.parse(fs.readFileSync(filename, 'utf8')));
}

function shuffle(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildPools(bank, sections) {
  return sections.map(section => bank.questions.filter(question => question.section === section &&
    question.assessment === true && question.scope !== 'supplemental' &&
    !['archived','draft','pending'].includes(question.status) && question.quality !== 'exclude'));
}

const enough = (rows, count) => rows.length >= count &&
  rows.filter(row=>row.difficulty!=='easy').length >= count - Math.round(count * .2);

function readingGroups(rows) {
  const groups = new Map();
  for (const row of rows) {
    const key = JSON.stringify(languages.map(language => row.languages[language].passage));
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(row);
  }
  return [...groups.values()].filter(group => enough(group,10));
}

function availableModes(bank) {
  if (bank.forms) {
    const available = bank.forms.length > 0;
    return { mathematics:available, full:available };
  }
  const [a, b, c, d, e] = buildPools(bank, Object.keys(official.sections));
  const mathematics = enough(a,30) && enough(b,30);
  return { mathematics, full: mathematics && enough(e,30) && readingGroups(d).length >= 3 &&
    enough(c.filter(row => row.kind === 'analogy'),20) && enough(c.filter(row => row.kind === 'completion'),10) };
}

function createAttempt(bank, mode, language, now, seen = [], exposures) {
  if (!languages.includes(language) || !Object.hasOwn(availableModes(bank), mode) || !availableModes(bank)[mode]) return null;
  const sections = mode === 'mathematics' ? ['A', 'B'] : Object.keys(official.sections);
  const used = [];
  const eligible = new Map(bank.questions.map(row => [row.id,row]));
  const usage = form => form.questionIds.reduce((sum,id) => sum + (exposures?.[quality.canonical(eligible.get(id))] || 0),0);
  const form = bank.forms?.length ? shuffle(bank.forms).sort((a,b) => usage(a)-usage(b))[0] : null;
  const fixed = form ? form.questionIds.map(id => eligible.get(id)) : null;
  const parts = buildPools(bank, sections).map((rows, index) => {
    const section = sections[index];
    const [count, minutes] = official.sections[section];
    const localize = row => ({ ...row, ...row.languages[language], ...(row.diagram && { diagram:{kind:row.diagram} }) });
    const select = (subset, amount) => {
      const picks = quality.select(subset.map(localize), amount, { used, seen, language, section, exposures, hardGeometry:true });
      used.push(...picks);
      return picks;
    };
    const viewTotal=group=>group.reduce((sum,row)=>sum+(exposures?.[quality.canonical(row)] || 0),0);
    const fixedRows = fixed?.filter(row => row.section === section).map(localize);
    // Stable partition preserves the bank's relative order within each type.
    if (fixedRows && section === 'C') {
      fixedRows.sort((a,b)=>Number(a.kind==='completion')-Number(b.kind==='completion'));
      if(fixedRows.some((q,i)=>q.kind!==(i<20?'analogy':'completion')))return null;
    }
    if (fixedRows && section === 'D') {
      const passages = [...new Set(fixedRows.map(row=>row.passage))];
      fixedRows.sort((a,b)=>passages.indexOf(a.passage)-passages.indexOf(b.passage));
    }
    const selected = fixedRows || (section === 'D' ? shuffle(readingGroups(rows)).sort((a,b)=>viewTotal(a)-viewTotal(b)).slice(0,3).flatMap(group=>select(group,10)) :
      section === 'C' ? [...select(rows.filter(q => q.kind === 'analogy'), 20),
        ...select(rows.filter(q => q.kind === 'completion'), 10)] : select(rows, count));
    if (selected.length !== count || selected.filter(row=>row.difficulty==='easy').length > Math.round(count*.2)) return null;
    const questions = selected.map(question => {
      const value = question.languages[language];
      const options = section === 'A' ? comparisonLabels[language] : value.options;
      const indexes=options.map((_,i)=>i);
      const order=section==='A' || question.preserveOptionOrder ? indexes : shuffle(indexes);
      const solution=explanations.submitted({...value,section,kind:question.kind,options},value.solution);
      if (solution?.options) solution.options=order.map(index=>solution.options[index]);
      return { key: randomUUID(), canonicalId:quality.canonical(question), topic: question.topic, kind:question.kind, prompt: value.prompt, passage: value.passage,
        columns: value.columns, options: order.map(i => options[i]), diagram: question.diagram?.kind,
        answer: order.indexOf(question.answer), explanation: value.explanation, ...(solution && {solution}) };
    });
    return { section, minutes, questions };
  });
  if (parts.some(part => !part)) return null;
  return { id: randomUUID(), version: bank.version, mode, language, parts, part: 0, started: now,
    partStarted: now, partTimes: [], deadline: now + parts[0].minutes * 60000, answers: {}, flags: {} };
}

function advance(attempt, now, skip = false) {
  let next = attempt;
  while (next.part < next.parts.length && (skip || now >= next.deadline)) {
    const part = next.part + 1;
    const end = skip ? now : next.deadline;
    const start = next.partStarted ?? next.deadline - next.parts[next.part].minutes * 60000;
    const partTimes = [...(next.partTimes || []), { part: next.part, seconds: Math.max(0, Math.floor((end - start) / 1000)) }];
    if (part === next.parts.length) return { ...next, part, partTimes, completed: end };
    next = { ...next, part, partTimes, partStarted: end, deadline: end + next.parts[part].minutes * 60000 };
    skip = false;
  }
  return next;
}

function project(attempt, now) {
  if (!attempt) return null;
  const { id, mode, language, part, parts, deadline, answers, flags } = attempt;
  const current = parts[part];
  if (!current || Number.isFinite(attempt.completed)) return null;
  return { id, mode, language, part, sections: parts.map(({ section }) => section), seconds: Math.max(0, Math.ceil((deadline - now) / 1000)),
    deadline, serverNow:now, total:parts.reduce((sum,row)=>sum+row.questions.length,0),
    answered:Object.values(answers).filter(Number.isInteger).length,
    questions: current.questions.map(({ key, canonicalId, topic, prompt, passage, columns, options, diagram, kind }) =>
      ({ key, ...(current.section !== 'C' && {topic}), prompt:format.prompt({canonicalId,prompt,columns,kind,section:current.section},language), passage, columns, options, diagram,
        choice: answers[key] ?? null, flagged: flags[key] === true })) };
}

function result(attempt) {
  if (!Number.isFinite(attempt?.completed)) return null;
  const breakdown = attempt.parts.map(({ section, questions }, part) => ({
    section, total: questions.length, answered: questions.filter(q => Number.isInteger(attempt.answers[q.key])).length,
    correct: questions.filter(q => attempt.answers[q.key] === q.answer).length,
    elapsed: attempt.partTimes?.find(row => row.part === part)?.seconds ?? null
  }));
  const total = breakdown.reduce((sum, row) => sum + row.total, 0);
  const correct = breakdown.reduce((sum, row) => sum + row.correct, 0);
  const score = attempt.mode === 'full' ? require('./smart-study-core').calculate('main',
    Object.fromEntries(breakdown.map(row => [row.section, { total: row.total, correct: row.correct, incorrect: row.answered - row.correct }]))).score : correct;
  return { id: attempt.id, date: new Date(attempt.completed).toISOString(), language: attempt.language,
    mode: attempt.mode, total, correct, score, maximum: attempt.mode === 'full' ? 245 : total, breakdown,
    elapsed: Number.isFinite(attempt.started) ? Math.max(0, Math.floor((attempt.completed - attempt.started) / 1000)) : null,
    review: attempt.parts.flatMap(({ section, questions }) => questions.map(question =>
      ({ ...question, section, choice: attempt.answers[question.key] ?? null }))) };
}

module.exports = { official, languages, validateBank, openBank, availableModes, createAttempt, advance, project, result };
