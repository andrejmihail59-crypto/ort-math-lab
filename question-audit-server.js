'use strict';

const bank = require('./bank-server');
const subjects = require('./subjects-server');
const text = value => typeof value === 'string' ? value.normalize('NFC').trim().replace(/\s+/gu, ' ').toLowerCase() : '';
const issues = {
  prompt: 'Суроонун шарты бош', options: 'Жооп варианттары толук эмес', answer: 'Туура жооптун индекси жараксыз',
  sameOption: 'Бирдей жооп варианттары', duplicate: 'Кайталанган тапшырма', markup: 'Формуланын чек аралары дал келбейт'
};

function inspect(items, source) {
  const findings = [];
  const seen = new Map();
  for (const item of items) {
    const codes = [];
    if (!text(item.question)) codes.push('prompt');
    const options = Array.isArray(item.options) ? item.options.map(text) : [];
    if (options.length < 2 || options.length > 5 || options.some(option => !option)) codes.push('options');
    if (!Number.isInteger(item.answer) || item.answer < 0 || item.answer >= options.length) codes.push('answer');
    if (new Set(options).size !== options.length) codes.push('sameOption');
    const fingerprint = JSON.stringify([text(item.question), text(item.passage), item.columns || null, item.figure || null, options.slice().sort()]);
    const duplicateOf = seen.get(fingerprint);
    if (duplicateOf !== undefined) codes.push('duplicate');
    else seen.set(fingerprint, String(item.id));
    const candidates = Array.isArray(item.options) ? item.options : [];
    for (const fragment of [item.question, item.explanation, ...candidates]) {
      if (typeof fragment !== 'string') continue;
      if ((fragment.match(/\\\(/g) || []).length !== (fragment.match(/\\\)/g) || []).length) {
        codes.push('markup');
        break;
      }
    }
    if (codes.length) findings.push({
      source, id: String(item.id), topic: String(item.topicId || item.sec || source), question: typeof item.question === 'string' ? item.question : '',
      codes, duplicateOf
    });
  }
  return { checked: items.length, findings };
}

let cached;
function audit() {
  if (cached) return cached;
  const sources = [
    ['ky', bank.all], ['ru', bank.russian],
    ...Object.entries(subjects).map(([name, subject]) => [name, Array.from(subject.rows, ([topicId, question, options, answer, explanation], id) =>
      ({ id, topicId, question, options, answer, explanation }))])
  ];
  const all = sources.map(([source, items]) => ({ source, ...inspect(items, source) }));
  cached = { sources: all.map(({ source, checked, findings }) => ({ source, checked, findings: findings.length })),
    findings: all.flatMap(row => row.findings) };
  return cached;
}

module.exports = { audit, inspect, issues };
