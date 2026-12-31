'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const layout = require('../scan-sheet');
const { read, classify } = require('../scan-reader');
const code = '1092BA40FF09';

function photo({ rotate = false, shadow = false, noMarks = false } = {}) {
  const width = rotate ? layout.height : layout.width;
  const height = rotate ? layout.width : layout.height;
  const data = new Uint8ClampedArray(width * height * 4);
  const project = (x, y) => rotate ? [layout.height - 1 - y, x] : [x, y];
  for (let i = 0; i < width * height; i++) {
    const col = i % width;
    const light = shadow ? 180 + Math.round(col / width * 67) : 255;
    data.set([light, light, light, 255], i * 4);
  }
  function mark(x, y, radius, circle) {
    for (let dy = -radius; dy <= radius; dy++) for (let dx = -radius; dx <= radius; dx++) {
      if (circle && dx * dx + dy * dy > radius * radius) continue;
      const [u, v] = project(x + dx, y + dy);
      const ink = shadow ? 54 : 14;
      data.set([ink, ink, ink, 255], (v * width + u) * 4);
    }
  }
  if (!noMarks) for (const [x, y] of layout.corners) mark(x, y, 16, false);
  layout.codeBits(code).forEach((bit, i) => { if (bit) mark(...layout.cell(i), 7, false); });
  mark(...layout.bubbles(0)[2], 10, true);
  mark(...layout.bubbles(2)[0], 10, true);
  mark(...layout.bubbles(2)[3], 10, true);
  return { width, height, data };
}

test('coded sheets retain orientation, blank rows and ambiguous multiple marks under rotation and shadows', () => {
  for (const rotate of [false, true]) for (const shadow of [false, true]) {
    const scan = read(photo({ rotate, shadow }));
    assert.equal(scan.code, code);
    assert.deepEqual(scan.rows.slice(0, 3).map(({ answer, status }) => [answer, status]),
      [[2, 'marked'], [null, 'blank'], [null, 'review']]);
  }
});

test('manual registration requires a valid code and preserves uncertain marks for review', () => {
  const input = photo({ noMarks: true });
  assert.equal(read(input), null);
  assert.equal(read(input, layout.corners).code, code);
  assert.equal(read(input, layout.corners.slice(0, 3)), null);
  assert.equal(read({ ...input, data: new Uint8ClampedArray(input.data.length).fill(255) }, layout.corners), null);
  const broken = layout.codeBits(code);
  broken[24] = 1 - broken[24];
  assert.equal(layout.codeFromBits(broken), null);
  assert.equal(classify([.18, 0, 0, .02]).status, 'review');
});
