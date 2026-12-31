'use strict';

const { official, validateBank } = require('../../assessment17-model.cjs');

function fixture() {
  const subjects = 'apple book crane door elephant feather gate hill island jar kettle larch meadow needle ocean piano quilt roof shelf tile umbrella vase window yacht acorn berry cloud desk ember fern'.split(' ');
  const questions = Object.keys(official.sections).flatMap(section => Array.from({ length: 30 }, (_, i) => {
    const row = { prompt: section + ' synthetic fixture ' + subjects[i], explanation: 'Independent of public question banks',
      ...(section === 'A' ? { columns: ['9', '8'] } : { options: section === 'B' ? ['9', '1', '2', '3', '4'] : ['9', '1', '2', '3'] }) };
    if (section === 'D') row.passage = 'Reading fixture ' + Math.floor(i / 10);
    return { id: section + i, section, topic: 'fixture', difficulty: 'medium', assessment: true, answer: 0,
      ...(section === 'C' && { kind: i < 20 ? 'analogy' : 'completion' }), languages: { ky: row, ru: row } };
  }));
  return validateBank({ version: 'fixture', purpose:'fixture', questions });
}

module.exports = fixture;
