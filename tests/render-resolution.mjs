import test from 'node:test';
import assert from 'node:assert/strict';
import { minDynamicScale, renderDimensions } from '../rendering/QualityPresets.js';

const presets = [
  { name:'low', scale:.7 }, { name:'medium', scale:.85 },
  { name:'high', scale:1 }, { name:'ultra', scale:1 },
];
const steps = [1, .9, .8, .7, minDynamicScale];

test('healthy and fixed resolution preserve the preset caps and native output', () => {
  const capped = [[1333,750], [1633,919], [2022,1137], [2565,1443]];
  const uncapped = [[840,472], [1020,574], [1200,675], [1200,675]];
  for (const [i, preset] of presets.entries()) {
    assert.deepEqual(renderDimensions(1920, 1080, 2, preset, 1),
      { width:capped[i][0], height:capped[i][1], outputRatio:2 });
    assert.deepEqual(renderDimensions(960, 540, 1.25, preset, 1),
      { width:uncapped[i][0], height:uncapped[i][1], outputRatio:1.25 });
  }
});

test('each reduction shrinks a pixel-capped scene and progressively reduces the final pass', () => {
  for (const preset of presets) {
    const sizes = steps.map(scale => renderDimensions(1920, 1080, 2, preset, scale));
    assert.deepEqual(sizes.map(size => size.outputRatio), [2, 1.75, 1.5, 1.25, 1]);
    for (let i = 1; i < sizes.length; i++) {
      for (const axis of ['width','height']) {
        assert.ok(sizes[i][axis] < sizes[i - 1][axis]);
        assert.ok(Math.abs(sizes[i][axis] - steps[i] * sizes[0][axis]) < 1);
      }
    }
  }
});

test('small buffers stay native while the scene adapts, including portrait and fractional DPR', () => {
  for (const [w, h, dpr, quality] of [[1920,1080,1,presets[2]], [390,844,2,presets[0]], [1179,712,1.25,presets[0]]]) {
    for (const scale of steps) {
      const size = renderDimensions(w, h, dpr, quality, scale);
      assert.equal(size.outputRatio, dpr);
      assert.equal(size.width, Math.round(w * dpr * (quality.scale * scale)));
      assert.equal(size.height, Math.round(h * dpr * (quality.scale * scale)));
    }
  }
});

test('oversized portrait, ultrawide and 4K displays keep the scene inside the output at every step', () => {
  for (const [w, h, dpr] of [[1536,2048,1.5], [3440,1440,1], [3840,2160,2]]) {
    for (const scale of steps) {
      const size = renderDimensions(w, h, dpr, presets[3], scale);
      assert.ok(size.outputRatio <= dpr);
      assert.ok(size.width <= w * size.outputRatio + .5);
      assert.ok(size.height <= h * size.outputRatio + .5);
      assert.ok(Math.abs(size.width / w - size.height / h) <= .5 / w + .5 / h);
      if (scale === minDynamicScale) {
        assert.ok(Math.abs(w * h * size.outputRatio ** 2 - 1920 * 1080) < 1);
      }
    }
  }
});
