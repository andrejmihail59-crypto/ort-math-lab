'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const subjects = require('../subjects-server');
const audit = require('../tools/audit-subject32.cjs');
const {gradeSubject} = require('../learning16-server');

test('33 · legacy pairs share scoring indexes, levels and topics without falling back to Kyrgyz', () => {
  const counts = audit();
  for (const id of ['math','physics','chemistry','geography']) {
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
