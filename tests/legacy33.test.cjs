'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const subjects = require('../subjects-server');
const audit = require('../tools/audit-subject32.cjs');
const {gradeSubject} = require('../learning16-server');

test('33 · legacy pairs share scoring indexes, levels and topics without falling back to Kyrgyz', () => {
  const counts = audit();
  for (const id of ['math','physics','chemistry','biology','history','geography']) {
    assert.equal(counts[id].untranslated, 0, id);
    const bank = subjects[id];
    for (const row of bank.activeRows) {
      const localized = subjects.translation(row);
      const index = bank.rows.indexOf(row);
      assert.notEqual(localized, row);
      assert.doesNotMatch([localized[1], ...localized[2], localized[4]].join(' '), /[өңү]/iu, id+index);
      const result = gradeSubject({subject:id,id:crypto.randomUUID(),responses:[[index,localized[3]]],elapsed:2});
      assert.equal(result.correct, 1, id+index);
    }
  }
});

test('33 · similarity is given and both scales yield the same answers in KY and RU', () => {
  for (const [index,value] of [[242,20*(3/2)**2],[243,8*9/6]]) {
    const row = subjects.math.rows[index];
    assert.match(row[1],/окшош/i);
    const ru = subjects.translation(row);
    assert.match(ru[1],/подобн/i);
    for (const r of [row,ru]) assert.equal(parseFloat(r[2][r[3]]),value);
  }
});

test('33 · excluded subject rows retain both versions and their historical answer key', () => {
  for (const [subject, entries] of Object.entries(require('../subject-review33.json'))) {
    for (const [index, reason] of Object.entries(entries)) {
      const bank = subjects[subject], row = bank.rows[+index];
      assert(reason && row && !bank.activeRows.includes(row), subject+index);
      assert.equal(subjects.translation(row)[3], row[3]);
      const old = gradeSubject({subject, id:crypto.randomUUID(), responses:[[+index,row[3]]], elapsed:1});
      assert.equal(old.correct,1);
    }
  }
});

test('33 · language tasks localize instructions while retaining the language being assessed', () => {
  for (const subject of ['russian', 'kyrgyz', 'english']) {
    for (const row of subjects[subject].activeRows) {
      const ky = subjects.kyEdition(row), ru = subjects.translation(row);
      assert(ky && ru && ky[1] && ru[1] && ky[4] && ru[4]);
      assert.equal(ky[3],ru[3]);
      assert.equal(ky[6],ru[6]);
      assert.notEqual(ky[4],ru[4]);
      if (!row[6] || !row[6].match(/^(ort3|.*-j23)/)) assert.deepEqual(ky[2],ru[2]);
    }
  }
});

test('33 · every active course row has a Russian edition including rows with no explicit ID', () => {
  for (const result of Object.values(audit())) assert.equal(result.untranslated, 0);
  for (const row of subjects.english.rows.slice(0,69)) {
    const ky=subjects.kyEdition(row),ru=subjects.translation(row);
    assert.match(ky[4],/[а-я]/iu);
    assert.match(ru[4],/[а-я]/iu);
    assert.doesNotMatch(ru[1]+ru[4],/[өңү]/iu);
    assert.deepEqual(ky[2],ru[2]);
  }
});

test('33 · prevent silent reassignment of 499 indexed localizations to unrelated legacy questions',()=>{
  const {pairs,report}=require('../tools/audit-subject33.cjs')();
  assert.equal(pairs.length,499);
  const checksum=require('node:crypto').createHash('sha256').update(JSON.stringify(pairs)).digest('hex');
  assert.equal(checksum,'a5fca817edf8c370bc702666e76bcec9574999c14046a4d6d5bf5d1dcd6c4c1f');
  for(const [id,stats] of Object.entries(report)){
    assert.equal(stats.active,stats.paired,id);
    assert(stats.newIds>=3,id);
  }
});
