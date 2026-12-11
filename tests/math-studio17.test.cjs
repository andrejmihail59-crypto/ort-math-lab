'use strict';

const assert = require('node:assert/strict');
const { test } = require('node:test');
const { models, project, slice } = require('../math-studio17');

test('3D models preserve dimensions, complete rotation, and horizontal sections', () => {
  const cube = models.cube();
  assert.equal(cube.length, 6);
  assert.ok(cube.flat().every(point => point.every(value => Math.abs(Math.abs(value) - 1) < 1e-10)));
  for (const [name, build] of Object.entries(models)) {
    if (name === 'vector') continue;
    assert.ok(build().flat().every(point => point.every(Number.isFinite)), name);
  }
  const point = [1, -0.5, 2];
  const frame = (yaw) => project(point, yaw, 0.3, [300, 200], 40);
  assert.ok(frame(0.5).every((value, index) => Math.abs(value - frame(0.5 + 2 * Math.PI)[index]) < 1e-10));
  assert.equal(cube.map(face => slice(face, 0)).filter(Boolean).length, 4);
  assert.ok(cube.every(face => slice(face, 2) === null));
});
