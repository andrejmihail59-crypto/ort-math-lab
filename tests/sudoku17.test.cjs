'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const { sizes, solve, generate } = require('../sudoku17');
const legacy = require('../logic13');

test('all generated Sudoku sizes and levels have exactly one legal solution', () => {
  for (const size of Object.keys(sizes).map(Number)) {
    assert.equal(solve(Array(size * size).fill(0), size).count, 2);
    for (const difficulty of ['easy', 'medium', 'hard']) {
      for (let trial = 0; trial < 4; trial++) {
        const { puzzle, solution } = generate(size, difficulty);
        const check = solve(puzzle, size);
        assert.equal(check.count, 1);
        assert.deepEqual(check.solution, solution);
        assert(puzzle.includes(0));
        assert(puzzle.some(value => value > 0));
      }
    }
  }
});

test('legacy logic bank is structurally consistent and its exact prompts are unique', () => {
  assert.equal(legacy.length, 1000);
  assert.equal(new Set(legacy.map(row => row.q)).size, 1000);
  assert(legacy.every(row => row.a >= 0 && row.a < 4 && row.o.length === 4 && new Set(row.o).size === 4 && row.e));
});
