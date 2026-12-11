'use strict';

const bank = require('./bank-server');
const subjects = require('./subjects-server');
const displayText = value => typeof value === 'string' ? value.normalize('NFC').trim().replace(/\s+/gu, ' ') : '';
const text = value => displayText(value).toLowerCase();
const issues = {
  prompt: 'Суроонун шарты бош', options: 'Жооп варианттары толук эмес', answer: 'Туура жооптун индекси жараксыз',
  sameOption: 'Бирдей жооп варианттары', duplicate: 'Кайталанган тапшырма', markup: 'Формуланын чек аралары дал келбейт',
  numericAnswer: 'Так сандык эсеп жооптун индексине дал келбейт', id: 'Бирдей суроо ID',
  answerConflict: 'Кайталанган суроолордо туура жооптор айырмаланат'
};

function literal(value) {
  if (typeof value !== 'string') return null;
  const normalized = value.trim().replaceAll('−', '-').replace(',', '.');
  const fraction = /^([+-]?\d{1,10})\s*\/\s*([+-]?\d{1,10})$/.exec(normalized);
  if (fraction) {
    const numerator = BigInt(fraction[1]), denominator = BigInt(fraction[2]);
    if (!denominator) return null;
    return denominator < 0n ? [-numerator, -denominator] : [numerator, denominator];
  }
  const decimal = /^([+-]?)(\d{1,10})(?:\.(\d{1,10}))?(%)?$/.exec(normalized);
  if (!decimal) return null;
  const decimals = decimal[3] || '';
  return [BigInt(decimal[1] + decimal[2] + decimals), 10n ** BigInt(decimals.length + (decimal[4] ? 2 : 0))];
}

function comparisonAnswer(item) {
  if (item.columns?.length !== 2 || item.figure || item.passage || item.options?.length !== 4 ||
      !/^(?:(?:чоңдуктарды|бөлчөктөрдү) салыштыргыла|чоңдуктарды салыштыр|сравните величины)\.?$/u.test(text(item.question))) return null;
  const [a, b] = Array.from(item.columns, literal);
  if (!a || !b) return null;
  const diff = a[0] * b[1] - b[0] * a[1];
  return diff > 0n ? 0 : diff < 0n ? 1 : 2;
}

const arithmetic = [
  [/^−(\d+) \+ (\d+)·(\d+) − (\d+) = \?$/u, (a, b, c, d) => [b * c - a - d, 1n]],
  [/^(\d+)\/(\d+) \+ (\d+)\/(\d+) (?:маанисин жөнөкөй бөлчөк түрүндө тап\.|канча\?)$/u, (a, b, c, d) => [a * d + b * c, b * d]],
  [/^трапециянын негиздери (\d+) жана (\d+), бийиктиги (\d+)\. аянты\?$/u, (a, b, h) => [(a + b) * h, 2n]],
  [/^(\d+), (\d+), (\d+) сандарынын орточосу\?$/u, (a, b, c) => [a + b + c, 3n]],
  [/^кубдун кыры (\d+) см\. толук бетинин аянты канча см²\?$/u, a => [6n * a * a, 1n]],
  [/^\((\d+)\+(\d+)\)² − \(\1−\2\)² = \?$/u, (a, b) => [4n * a * b, 1n]]
];

function verifiedAnswer(item) {
  if (item.sec === 'A') return comparisonAnswer(item);
  if (item.sec !== 'B' || !Array.isArray(item.options)) return null;
  for (const [pattern, solve] of arithmetic) {
    const match = pattern.exec(text(item.question));
    if (!match) continue;
    const value = solve(...match.slice(1).map(BigInt));
    if (!value[1]) return null;
    const matches = item.options.map(literal).flatMap((candidate, index) =>
      candidate && candidate[0] * value[1] === candidate[1] * value[0] ? [index] : []);
    return matches.length === 1 ? matches[0] : null;
  }
  return null;
}

function templateGroups(items) {
  const shapes = new Map();
  for (const item of items) {
    const parts = [item.question, ...(item.columns || [])];
    if (!parts.some(part => /\d/u.test(part)) || item.figure || item.passage) continue;
    const key = [item.sec, ...parts.map(part => text(part).replace(/\d+/gu, '#'))].join(' | ');
    shapes.set(key, (shapes.get(key) || 0) + 1);
  }
  return [...shapes].filter(([, count]) => count >= 20).sort((left, right) => right[1] - left[1]);
}

function inspect(items, source) {
  const findings = [];
  const seen = new Map();
  const ids = new Set();
  const levels = {};
  let exactMath = 0;
  for (const item of items) {
    const codes = [];
    const id = String(item.id);
    if (ids.has(id)) codes.push('id');
    ids.add(id);
    const level = item.level || 'unknown';
    levels[level] = (levels[level] || 0) + 1;
    if (!text(item.question)) codes.push('prompt');
    // Case can change the answer in grammar and genetics (for example AA and aa).
    const options = Array.isArray(item.options) ? item.options.map(displayText) : [];
    if (options.length < 2 || options.length > 5 || options.some(option => !option)) codes.push('options');
    if (!Number.isInteger(item.answer) || item.answer < 0 || item.answer >= options.length) codes.push('answer');
    if (new Set(options).size !== options.length) codes.push('sameOption');
    const fingerprint = JSON.stringify([displayText(item.question), displayText(item.passage),
      item.columns?.map(displayText) || null, item.figure || null, options.slice().sort()]);
    const previous = seen.get(fingerprint);
    if (previous) {
      codes.push('duplicate');
      if (previous.answer !== options[item.answer]) codes.push('answerConflict');
    } else seen.set(fingerprint, { id, answer: options[item.answer] });
    const expected = verifiedAnswer(item);
    if (expected !== null) {
      exactMath++;
      if (expected !== item.answer) codes.push('numericAnswer');
    }
    const candidates = Array.isArray(item.options) ? item.options : [];
    for (const fragment of [item.question, item.explanation, ...candidates]) {
      if (typeof fragment !== 'string') continue;
      if ((fragment.match(/\\\(/g) || []).length !== (fragment.match(/\\\)/g) || []).length) {
        codes.push('markup');
        break;
      }
    }
    if (codes.length) findings.push({
      source, id: String(item.id), topic: String(item.topicId || item.sec || source), level, question: typeof item.question === 'string' ? item.question : '',
      codes, duplicateOf: previous?.id, ...(codes.includes('numericAnswer') ? { expected } : {})
    });
  }
  return { checked: items.length, findings, exactMath, levels };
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
  cached = { sources: all.map(({ source, checked, findings, exactMath, levels }) => ({
    source, checked, findings: findings.length, stored: bank.rawCounts[source] ?? checked, exactMath, levels
  })),
    findings: all.flatMap(row => row.findings), recurringTemplates: { ky: templateGroups(bank.all), ru: templateGroups(bank.russian) } };
  return cached;
}

module.exports = { audit, inspect, issues, verifiedAnswer, templateGroups };
