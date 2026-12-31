((global) => {
  'use strict';
  const sizes = { 4: [2, 2], 6: [2, 3], 9: [3, 3] };
  function shuffle(values) {
    const list = [...values];
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
  }

  function solve(input, size, limit = 2) {
    const [height, width] = sizes[size] || [];
    if (!height || !Array.isArray(input) || input.length !== size * size ||
        input.some(value => !Number.isInteger(value) || value < 0 || value > size)) return { count: 0 };
    const values = [...input], rows = Array(size).fill(0), cols = [...rows], boxes = [...rows];
    const full = (1 << size) - 1;
    const position = index => {
      const row = (index / size) | 0, col = index % size;
      return [row, col, ((row / height) | 0) * height + ((col / width) | 0)];
    };
    for (let i = 0; i < values.length; i++) {
      if (!values[i]) continue;
      const [row, col, box] = position(i), bit = 1 << (values[i] - 1);
      if ((rows[row] | cols[col] | boxes[box]) & bit) return { count: 0 };
      rows[row] |= bit;
      cols[col] |= bit;
      boxes[box] |= bit;
    }
    let count = 0, solution;
    function search() {
      let index = -1, candidates = 0, smallest = size + 1;
      for (let i = 0; i < values.length; i++) {
        if (values[i]) continue;
        const [row, col, box] = position(i), bits = full & ~(rows[row] | cols[col] | boxes[box]);
        if (!bits) return;
        let length = 0;
        for (let rest = bits; rest; rest &= rest - 1) length++;
        if (length >= smallest) continue;
        index = i;
        candidates = bits;
        smallest = length;
      }
      if (index < 0) { count++; solution ||= [...values]; return; }
      const [row, col, box] = position(index);
      while (candidates && count < limit) {
        const bit = candidates & -candidates;
        candidates ^= bit;
        values[index] = Math.log2(bit) + 1;
        rows[row] ^= bit; cols[col] ^= bit; boxes[box] ^= bit;
        search();
        rows[row] ^= bit; cols[col] ^= bit; boxes[box] ^= bit;
        values[index] = 0;
      }
    }
    search();
    return { count, solution };
  }

  function generate(size, difficulty = 'medium') {
    const [height, width] = sizes[size];
    const range = length => Array.from({ length }, (_, i) => i);
    const axes = band => shuffle(range(size / band)).flatMap(i => shuffle(range(band)).map(j => i * band + j));
    const digits = shuffle(range(size).map(i => i + 1));
    const axesColumns = axes(width);
    const solution = axes(height).flatMap(row => axesColumns.map(col =>
      digits[(width * (row % height) + ((row / height) | 0) + col) % size]));
    const puzzle = [...solution];
    const fraction = { easy: .42, medium: .53, hard: .62 }[difficulty] ?? .53;
    let remaining = Math.floor(size * size * fraction);
    for (const i of shuffle(range(puzzle.length))) {
      const old = puzzle[i];
      puzzle[i] = 0;
      if (solve(puzzle, size).count !== 1) puzzle[i] = old;
      else if (--remaining <= 0) break;
    }
    return { puzzle, solution, height, width };
  }

  const api = { sizes, solve, generate, shuffle };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else global.AGARTUU_SUDOKU = api;
})(globalThis);
