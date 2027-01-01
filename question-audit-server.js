'use strict';

const bank = require('./bank-server');
const subjects = require('./subjects-server');
const displayText = value => typeof value === 'string' ? value.normalize('NFC').trim().replace(/\s+/gu, ' ') : '';
const text = value => displayText(value).toLowerCase();
const issues = {
  prompt: 'Суроонун шарты бош', options: 'Жооп варианттары толук эмес', answer: 'Туура жооптун индекси жараксыз',
  sameOption: 'Бирдей жооп варианттары', duplicate: 'Кайталанган тапшырма', markup: 'Формуланын чек аралары дал келбейт',
  numericAnswer: 'Так сандык эсеп жооптун индексине дал келбейт', id: 'Бирдей суроо ID',
  ortFormat: 'ОРТ бөлүмүнүн түзүлүшүнө туура келбейт',
  templateVariant: 'Шаблондун сандары гана өзгөргөн',
  editorialFamily: 'Редактордук текшерүүдө кайталанган же өтө жөнөкөй топ',
  languageQuality: 'Тилдик тапшырма өтө жөнөкөй, байланышы так эмес же бир нече жообу бар',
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
    return matches.length === 1 ? matches[0] : -1;
  }
  return null;
}

function templateKey(item) {
  const parts = [item.question, ...(item.columns || [])];
  const scope = item.sec || item.topicId;
  if (!scope || item.sec && !['A','B'].includes(item.sec) || item.figure || item.passage ||
      !parts.some(part => typeof part === 'string' && /\d/u.test(part))) return null;
  const shape = part => text(part).replace(/[−–]/gu, '-').replace(/[×·]/gu, '*')
    .replace(/\d+(?:[.,]\d+)?/gu, '#').replace(/\s*([+*=/<>−-])\s*/gu, '$1');
  return [scope, ...parts.map(shape)].join(' | ');
}

function templateGroups(items) {
  const shapes = new Map();
  for (const item of items) {
    const key = templateKey(item);
    if (key) shapes.set(key, (shapes.get(key) || 0) + 1);
  }
  return [...shapes].filter(([, count]) => count >= 2).sort((left, right) => right[1] - left[1]);
}

// These are the generated families reviewed for 19.1. Keep only the checked
// representatives of the diagram families; prior results still resolve by ID.
const diagramRepresentatives = new Set([700006, 700011, 700016, 700031, 700056, 710004]);
function editorialFamily(row, source) {
  if (source !== 'ky') return false;
  const id = Number(row.id);
  if ([700056,1211231,1211233].includes(id)) return true;
  if (id >= 14900000 && id <= 14900296) return true;
  // The original case generator changes the noun, leaving the same suffix-identification task.
  if (id>=1211315 && id<=1211364) return ![1211315,1211318,1211319,1211337,1211361].includes(id);
  if (row.topicId === 'case' && /^«[^»]+» кайсы жөндөмөдө\?/u.test(row.question)) return true;
  return row.figure && (row.sec === 'A' || row.sec === 'B') &&
    ((id >= 700001 && id <= 700060) || (id >= 710000 && id < 711000)) && !diagramRepresentatives.has(id);
}

const archivedVerbal = new Set([
  '700092','700095','700096','700098','700100','700104','700108',
  '700105','710302','710304','710305','710306','1211251','1211244',
  '700156','710332','710333','710334','710338','710339','710340',
  '710344','710345','710346','710350','710351','710352'
]);
// Editorial decision batch 2027-01-01. Keys are permanent course row indexes.
const reviewedSubjects = require('./subject-review33.json');
const archivedKyrgyzCourse = new Set(['6','16','19']);
function redundantLanguage(source,id) {
  return source==='ky' ? archivedVerbal.has(id) : source==='kyrgyz' && archivedKyrgyzCourse.has(id);
}

function inspect(items, source) {
  const findings = [];
  const seen = new Map();
  const ids = new Set();
  const levels = {};
  let exactMath = 0;
  const main = source === 'ky' || source === 'ru';
  const templates = new Set(templateGroups(items).map(([key])=>key));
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
    const supplement=item.practiceOnly===true && item.paperFormat==='supplement' && item.sec==='B' && /^ort26-/.test(id);
    if (main && ((supplement ? ![4,6].includes(options.length) : options.length !== (item.sec==='B'?5:4)) || !text(item.explanation) ||
        (item.sec==='A' && (item.columns?.length !== 2 || item.columns.some(column=>!text(column)))) ||
        (item.sec==='D' && (!text(item.passage) || !item.passageId)))) codes.push('ortFormat');
    if (Object.hasOwn(reviewedSubjects,source) && Object.hasOwn(reviewedSubjects[source],id)) codes.push('editorialFamily');
    if (redundantLanguage(source,id)) codes.push('languageQuality');
    if (editorialFamily(item, source)) codes.push('editorialFamily');
    if (templates.has(templateKey(item))) codes.push('templateVariant');
    if (options.length < 2 || options.length > (supplement?6:5) || options.some(option => !option)) codes.push('options');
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

module.exports = { audit, inspect, issues, verifiedAnswer, templateGroups, templateKey };
