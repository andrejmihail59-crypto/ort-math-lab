'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const { randomUUID } = require('node:crypto');
const { all, russian } = require('../bank-server');
const subjects = require('../subjects-server');
const archived = require('../legacy-archive17');
const managed = require('../managed-question-bank17-server');
const { audit, inspect, verifiedAnswer } = require('../question-audit-server');
const { gradeSubject } = require('../learning16-server');
const { lanes } = require('../ort19-pilot-server');

test('strict bank keeps archived IDs and original scoring while excluding them from new pools', () => {
  for (const [language, bank] of Object.entries({ ky: all, ru: russian })) {
    const archivedIds = new Set(archived[language]);
    const original = bank.find(row => archivedIds.has(String(row.id)));
    const key = managed.key(language, original.id);
    const stale = { [key]: [{ status: 'approved', question: original }] };
    assert.deepEqual(managed.changes(stale, language).published.some(row=>row.id===original.id), false);
    assert.equal(managed.view(stale, language, original.id).status, 'archived');
    assert.equal(managed.view(stale, language, original.id).source.answer, original.answer);
    const active = managed.teacherRows(stale, language);
    assert(active.length > 0);
    assert(active.every(row => !archivedIds.has(String(row.id))));
    assert.deepEqual(inspect(active, language).findings, []);
  }
  for (const [code, subject] of Object.entries(subjects)) {
    const excluded = new Set(archived[code]);
    assert.deepEqual(subject.activeRows, subject.rows.filter((_row, index) => !excluded.has(String(index))));
    if (!excluded.size) continue;
    const index = Number([...excluded][0]);
    const result = gradeSubject({ id: randomUUID(), subject: code, responses: [[index, subject.rows[index][3]]], elapsed: 30 });
    assert.equal(result.correct, 1);
  }
  assert.equal(audit().sources.reduce((sum, source) => sum + source.checked, 0), all.length + russian.length + Object.values(subjects).reduce((sum, subject) => sum + subject.rows.length, 0));
});

test('strict audit detects pairs of number-only variants and recognized problems without a valid answer', () => {
  const make = (id, question) => ({ id, sec:'B', question, options:['1','2','3','4','5'], answer:0, explanation:'Негиздеме' });
  const rows = [make('a','Үч бурчтуктун жактары 3, 4, 5.'),make('b','Үч бурчтуктун жактары 6, 8, 10.')];
  assert(inspect(rows, 'ky').findings.every(row => row.codes.includes('templateVariant')));
  assert.equal(verifiedAnswer(make('c','1/3 + 1/6 канча?')), -1);
  assert(inspect([make('c','1/3 + 1/6 канча?')], 'ky').findings[0].codes.includes('numericAnswer'));
});

test('original drafts are unique and structurally valid in both languages, and cannot enter active pools', () => {
  const drafts = Object.values(lanes).flat();
  assert.equal(new Set(drafts.map(row => row.id)).size, drafts.length);
  assert.equal(new Set(drafts.map(row => row.templateId)).size, 31);
  for (const [language, rows] of Object.entries(lanes)) {
    assert.equal(new Set(rows.map(row => row.templateId)).size, rows.length);
    assert.deepEqual(inspect(rows, language).findings, []);
    assert.deepEqual(Object.fromEntries([...'ABCDE'].map(sec => [sec,rows.filter(row => row.sec === sec).length])),
      { A:4,B:5,C:4,D:10,E:4 });
    const reading = rows.filter(row => row.sec === 'D');
    assert.equal(new Set(reading.map(row => row.passageId)).size, 1);
    assert.equal(new Set(reading.map(row => row.passage)).size, 1);
    const live = new Set(managed.teacherRows(null, language).map(row => String(row.id)));
    assert(rows.every(row => row.origin && row.subtopic && row.reviewStatus === 'draft' && !live.has(row.id)));
    const draft = rows[0];
    assert.equal(managed.view(null, language, draft.id).status, 'draft');
    assert.equal(managed.filtered(null,{language,status:'draft'}).filter(row=>row.id.startsWith('ort19-')).length, rows.length);
    assert.deepEqual(managed.changes({ [managed.key(language,draft.id)]:[{ status:'approved',question:draft }] }, language).published.some(row=>row.id===draft.id), false);
  }
});

test('each pilot math answer is checked by an independent calculation', () => {
  const compare = (a,b) => a > b ? 0 : a < b ? 1 : 2;
  const comparisons = {
    'joined-ribbons':compare((5-3)*3,(3-2)*5),
    'signed-product':compare(.5*(.5-1),0)!==compare(1.5*(1.5-1),0) ? 3 : 0,
    'quadrilateral-area':compare(8*6/2,(5+7)*4/2),
    'reverse-digits':compare(23%7,32%7)
  };
  const values = {
    'discount-envelope':100-120*75/100,
    'library-boxes':(6+6)/(5-3)*(3+5),
    'meeting-on-path':12*(.5+(36-12*.5)/(12+8)),
    'painting-team':(1-2/6)/(1/6+1/9)*60,
    'paint-border':10*8-(10-2)*(8-2)
  };
  for (const rows of Object.values(lanes)) {
    for (const item of rows.filter(row => row.sec === 'A')) assert.equal(item.answer, comparisons[item.subtopic]);
    for (const item of rows.filter(row => row.sec === 'B')) {
      const answers = item.options.map(option => {
        const numbers = option.match(/\d+/g)?.map(Number) || [];
        if (item.subtopic === 'discount-envelope') return /^\d+% арзан$|ниже/u.test(option) ? numbers[0] : 0;
        if (item.subtopic === 'painting-team') return (numbers[0] || 0)*60 + (numbers[1] || 0);
        return numbers[0];
      });
      assert.equal(answers.filter(value => Math.abs(value-values[item.subtopic]) < 1e-9).length, 1);
      assert(Math.abs(answers[item.answer]-values[item.subtopic]) < 1e-9);
    }
  }
});
