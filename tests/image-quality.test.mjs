import test from 'node:test';
import assert from 'node:assert/strict';
import { assessImageQuality } from '../public/image-quality.js';

test('image quality checks original dimensions and lighting while ignoring transparent pixels', () => {
  const sample = (level, alpha = 255) => Uint8Array.of(0, 0, 0, 0, level, level, level, alpha);
  assert.deepEqual(assessImageQuality({ width: 400, height: 900, pixels: sample(120) }), {
    width: 400,
    height: 900,
    resolution: 'low',
    lighting: 'balanced',
  });
  const lighting = (pixels) => assessImageQuality({ width: 480, height: 900, pixels }).lighting;
  assert.equal(lighting(sample(20)), 'dark');
  assert.equal(lighting(sample(250)), 'bright');
  assert.equal(lighting(sample(0, 0)), 'unknown');
});
