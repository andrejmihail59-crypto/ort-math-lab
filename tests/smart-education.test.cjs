'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const { calculate, reportGroups, makePlan } = require('../smart-study-core');
const { pickQuestion, view } = require('../smart-study-server');
const { audit, inspect, verifiedAnswer } = require('../question-audit-server');
const { resolveFlags } = require('../smart-flags-server');

test('the versioned calculator separates excluded answers and the two AGARTUU practice scales', () => {
  const rows = Object.fromEntries(['A', 'B', 'C', 'D', 'E'].map(key => [key, { total: 10, correct: 7, incorrect: 2 }]));
  const main = calculate('main', rows);
  assert.deepEqual([main.correct, main.incorrect, main.unanswered, main.percent, main.score, main.maximum], [35, 10, 5, 70, 172, 245]);
  assert.match(main.version, /practice/);
  assert.equal(main.source, '/study-guide.html#official');
  const subject = calculate('subject', { subject: { total: 40, correct: 34, incorrect: 4 } });
  assert.deepEqual([subject.score, subject.maximum, subject.unanswered], [128, 150, 2]);
  assert.notEqual(subject.version, main.version);
  assert.equal(calculate('main', { ...rows, E: { total: 8, correct: 7, incorrect: 2 } }), null);
});

test('diagnostics rotate sections, adapt when the bank supports it, and never return the active answer', () => {
  const attempt = { id: 'test', total: 15, language: 'ky', responses: [], difficulty: { A: 0 } };
  attempt.question = pickQuestion(attempt);
  assert.equal(attempt.question.section, 'A');
  assert.equal(attempt.question.difficulty, 0);
  assert.equal(Object.hasOwn(view(attempt).question, 'right'), false);
  assert.equal(Object.hasOwn(view(attempt).question, 'explanation'), false);
  for (let index = 0; index < 15; index++) {
    const q = pickQuestion(attempt);
    assert(!attempt.responses.some(row => row.questionId === q.bankId));
    attempt.responses.push({ questionId: q.bankId, section: q.section, correct: index % 2 === 0, seconds: 3 });
  }
  const groups = reportGroups(attempt.responses, row => row.section);
  assert(groups.every(row => row.total === 3 && row.percent !== null));
  assert.equal(reportGroups(attempt.responses.slice(0, 2), row => row.section)[0].percent, null);
  assert(reportGroups(attempt.responses.map(row => ({ ...row, chosen: null, correct: false })), row => row.section)
    .every(row => row.answered === 0 && row.percent === null));
  assert.equal(makePlan(groups, 7).length, 7);
  assert.equal(makePlan(groups, 14).length, 14);
  assert.equal(makePlan(groups, 30).length, 30);
  assert.equal(pickQuestion({ ...attempt, responses: [], language: 'ru' }).section, 'A');
  const ru = pickQuestion({ ...attempt, responses: attempt.responses.slice(0, 2), language: 'ru' });
  assert.equal(ru.section, 'C');
});

test('question auditing detects structural mistakes without claiming specialist validation', () => {
  const rows = [
    { id: 1, question: '2 + 2?', options: ['4', '5'], answer: 0 },
    { id: 2, question: '2 + 2?', options: ['5', '4'], answer: 1 },
    { id: 3, question: ' ', options: ['1', '1'], answer: 2 },
    { id: 4, question: String.raw`Жооп \\(x`, options: ['x', 'y'], answer: 0 }
  ];
  const result = inspect(rows, 'fixture');
  assert.equal(result.checked, 4);
  assert.deepEqual(result.findings.map(row => row.codes), [
    ['duplicate'], ['prompt', 'answer', 'sameOption'], ['markup']
  ]);
  assert.equal(result.findings[0].duplicateOf, '1');
  assert.deepEqual(resolveFlags({ diagnostic: false }), { winter: require('../winter21-server').available(), certificates: true, diagnostic: false, calculator: true, cup: false, paperScan: false, legacyBuilder: false });
  assert.equal(resolveFlags({ cup: true }).cup, true);
});


test('the calculator matches full AGARTUU practice and accepts correct answers only', () => {
  const { calculatePractice, calculate } = require('../smart-study-core');
  const correct = { A: 8, B: 15, C: 20, D: 12, E: 9 };
  const legacy = Object.fromEntries(Object.entries(correct).map(([key, value]) => [key, { total: 30, correct: value, incorrect: 0 }]));
  assert.equal(calculatePractice('main', correct).score, calculate('main', legacy).score);
  assert.equal(calculatePractice('subject', { subject: 30 }).score, 150);
  assert.equal(calculatePractice('subject', { subject: 0 }).score, 0);
  for (const invalid of [-1, 2.25, 31, NaN, '8']) assert.equal(calculatePractice('main', { ...correct, A: invalid }), null);
});

test('legacy archive follows the audit and literal checks preserve case and exact fractions', () => {
  const archive = require('../legacy-archive17');
  const report = audit();
  for (const { source } of report.sources) {
    assert.deepEqual(archive[source] || [], report.findings.filter(row => row.source === source).map(row => row.id));
  }
  assert.equal(verifiedAnswer({ sec: 'A', question: 'Бөлчөктөрдү салыштыргыла.',
    options: ['А', 'Б', 'В', 'Г'], columns: ['-2/-8', '25%'] }), 2);
  assert.equal(verifiedAnswer({ sec: 'B', question: '1/3 + 1/6 канча?', options: ['1/5', '1/2', '1/3'] }), 1);
  assert.equal(inspect([{ id: 1, question: 'Генотип?', options: ['AA', 'Aa', 'aa'], answer: 2 }], 'example').findings.length, 0);
});

test('diagnostics grade knowledge separately from time and withhold small-sample estimates',()=>{
  const { complete } = require('../smart-study-server');
  const responses = [false, true, false, null].map((right,index)=>({
    section:'B',topic:'percent',difficulty:1,chosen:right===null?null:0,correct:right===true,
    seconds:10,questionId:String(index)
  }));
  const attempt = {id:'test',language:'ky',total:4,responses};
  const report = complete(attempt);
  assert.equal(report.percent,33);
  assert.equal(report.seconds,40);
  assert.deepEqual(report.recommendations,['percent']);
  assert.equal(report.topics[0].mistakes,2);
  assert.equal(report.topics[0].status,'weak');
  const slow = complete({...attempt,responses:responses.map(row=>({...row,seconds:300}))});
  assert.equal(slow.topics[0].status,report.topics[0].status);
  assert.equal(complete({...attempt,responses:responses.slice(0,2)}).percent,null);
});
