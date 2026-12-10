'use strict';

const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { validateBank } = require('../assessment17-model.cjs');

const directory = process.argv[2];
if (!directory) throw Error('Usage: node tools/review-math.cjs <private review directory>');
const read = name => fs.readFileSync(path.join(directory, name), 'utf8').trim().split(/\r?\n/);
const ru = new Map(read('comparison-columns-ru.txt').map(line => {
  const [id, ...columns] = line.split('¦');
  return [id, columns];
}));
const fifth = new Map(read('fifth-math-options.txt').map(line => line.split(' ')));
const outsideMainGuide = new Set([
  'coins', 'dice', 'paths', 'prob-nosub', 'prob-coins', 'prob-complement', 'simple-prob', 'path-grid',
  'dice-inequality', 'draws', 'conditional-draw', 'prob-last', 'largest-leading', 'probability-complement',
  'mean', 'median-shift', 'histogram', 'median-add', 'sequence', 'growth', 'geometric-sum', 'pattern', 'geometric', 'recurrence-sum'
]);

const questions = [];
const counts = { A: {}, B: {} };
let checkedRelations = 0;
for (const [section, name] of [['A', 'comparisons.txt'], ['B', 'mathematics.txt']]) {
  let difficulty;
  for (const line of read(name)) {
    if (line.startsWith('# ')) { difficulty = line.slice(2); continue; }
    if (!line) continue;
    const [topic, ky, russian, left, right, correct, kyProof, ruProof, sampleLeft, sampleRight, figure] = line.split('¦');
    const id = section + '-' + topic;
    counts[section][difficulty] = (counts[section][difficulty] || 0) + 1;
    // Items stay in expert review until a bank maintainer explicitly admits them.
    const base = { id, section, topic, difficulty, assessment: false, scope: outsideMainGuide.has(topic) ? 'supplemental' : 'main' };
    if (section === 'A') {
      const answer = 'ABCD'.indexOf(correct);
      const columns = [left, right], translated = ru.get(topic) || columns;
      if (sampleLeft && sampleRight) {
        const a = Number(sampleLeft), b = Number(sampleRight);
        assert(Number.isFinite(a) && Number.isFinite(b), id);
        assert.equal(answer, a > b ? 0 : a < b ? 1 : 2, id);
        checkedRelations++;
      }
      questions.push({ ...base, answer, diagram: figure || undefined, languages: {
        ky: { prompt: ky, columns, explanation: kyProof },
        ru: { prompt: russian, columns: translated, explanation: ruProof }
      } });
    } else {
      assert(fifth.has(topic), id);
      const options = [...left.split(' '), fifth.get(topic)];
      questions.push({ ...base, answer: 0, diagram: topic === 'right-distance' ? 'right-distance' : undefined, languages: {
        ky: { prompt: ky, options, explanation: right },
        ru: { prompt: russian, options, explanation: correct }
      } });
    }
  }
}
assert.deepEqual(counts.A, { easy: 20, medium: 45, hard: 35 });
assert.deepEqual(counts.B, counts.A);
const bank = validateBank({ version: 'agartuu-17-stage2-teacher-review-1', questions });
fs.writeFileSync(path.join(directory, 'teacher-review-bank.json'), JSON.stringify(bank, null, 2) + '\n', { mode: 0o600 });
console.log(JSON.stringify({ count: questions.length, tiers: counts, exactComparisonChecks: checkedRelations }, null, 2));
