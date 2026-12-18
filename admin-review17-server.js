'use strict';

const { createHash } = require('node:crypto');
const { openBank, validateBank, languages } = require('./assessment17-model.cjs');

const statuses = ['pending', 'approved', 'archived'];
const keyFor = (bank, id) => createHash('sha256').update(JSON.stringify([bank.version, id])).digest('hex');

function load(user) {
  if (user?.assessmentReview21?.candidate) return { state:'ready', bank:user.assessmentReview21.candidate };
  if (!process.env.AGARTUU_REVIEW_BANK_FILE) return { state: 'unconfigured' };
  try {
    const bank = openBank(process.env.AGARTUU_REVIEW_BANK_FILE);
    if (bank.questions.some(row => row.assessment !== false)) return { state: 'invalid' };
    return { state: 'ready', bank };
  } catch {
    return { state: 'invalid' };
  }
}

function current(bank, entries, question) {
  const history = entries?.[keyFor(bank, question.id)] || [];
  const latest = history.at(-1);
  return { question: history.findLast(row => row.question)?.question || question,
    status: latest?.status || 'pending', history, revision: history.length };
}

function edit(bank, entries, source, fields) {
  if (!fields || !Number.isInteger(fields.answer) || !fields.languages) return null;
  const next = { ...source, topic: fields.topic, difficulty: fields.difficulty, answer: fields.answer, languages: {} };
  for (const language of languages) {
    const text = fields.languages[language];
    if (!text) return null;
    const { solution, ...previous } = source.languages[language];
    next.languages[language] = {
      ...previous, ...(text.solution && { solution:text.solution }), prompt: text.prompt, explanation: text.explanation,
      ...(source.section === 'A' ? { columns: text.columns } : { options: text.options })
    };
  }
  try {
    validateBank({ version: bank.version, questions: bank.questions.map(row => row.id === source.id ? next : current(bank, entries, row).question) });
  } catch {
    return null;
  }
  return next;
}

module.exports = { load, statuses, current, edit, keyFor };
