'use strict';
// Inventory by exposure identity. Translations and withheld rows never add to active.
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const subjects = require('../subjects-server');
const review = require('../subject-review33.json');
const audit = require('./audit-subject32.cjs');
function audit33() {
  const inventory = audit();
  const source = readFileSync(require.resolve('../subject33'), 'utf8');
  const pairs = [...source.matchAll(/^\s*pair\("(\w+)",\s*(\d+),/gm)]
    .map(([,id,index]) => [id,Number(index),subjects[id].rows[index]]);
  assert.equal(new Set(pairs.map(([id,i])=>id+'/'+i)).size,pairs.length);
  const report = {};
  for (const [id,bank] of Object.entries(subjects)) {
    const originals = pairs.filter(([key]) => id === key);
    const {active,archived,paired,untranslated} = inventory[id];
    const newIds = bank.activeRows.filter(row => row[6]?.startsWith('ort33-')).length;
    const retired = Object.keys(review[id] || {}).length;
    for (const [,index,row] of originals) {
      assert(row && subjects.translation(row) && subjects.kyEdition(row),id+index);
      assert.equal(bank.activeRows.includes(row), !Object.hasOwn(review[id] || {},index));
    }
    report[id] = {active,paired,untranslated,localized33:originals.length,newIds,retired,
      archived,remaining:Math.max(0,500-active)};
  }
  return {pairs,report};
}
if (require.main === module) console.table(audit33().report);
module.exports = audit33;
