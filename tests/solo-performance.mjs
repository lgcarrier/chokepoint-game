import test from 'node:test';
import assert from 'node:assert/strict';
import { frameWindow, resizeDrawingBuffer } from '../engine/performance.js';

test('rolling frame times use unclamped intervals and measure update, render and bot work separately', () => {
  const meter = frameWindow();
  let time = 0;
  meter.sample(time, 0, 0);
  assert.equal(meter.summary(), null);
  const intervals = [...Array(94).fill(16), ...Array(4).fill(28), 100, 320];
  for (const ms of intervals) meter.sample(time += ms, 4, 2.5, 1.5);
  assert.deepEqual(meter.summary(), {
    frames: 100, elapsedMs: 2036, fps: 49.12, frameP95Ms: 28, frameP99Ms: 100, stalls: 2,
    meanUpdateMs: 4, meanRenderMs: 2.5, meanBotMs: 1.5,
  });
  // A read does not reorder or discard samples.
  assert.equal(meter.summary().frameP95Ms, 28);
  for (let i = 0; i < 500; i++) meter.sample(time += 20, 5, 3);
  assert.deepEqual(meter.summary(), {
    frames: 500, elapsedMs: 10000, fps: 50, frameP95Ms: 20, frameP99Ms: 20, stalls: 0,
    meanUpdateMs: 5, meanRenderMs: 3, meanBotMs: null,
  });
});

test('pause and hidden-tab breaks do not become stalls and bot counter resets are excluded', () => {
  const meter = frameWindow();
  meter.sample(0, 0, 0);
  meter.sample(20, 4, 2, 1);
  meter.suspend();
  meter.sample(100000, 0, 0);
  meter.sample(100020, 4, 2, -1200);
  const report = meter.summary();
  assert.equal(report.frames, 2);
  assert.equal(report.meanBotMs, 1);
  assert.equal(report.stalls, 0);
  assert.equal(report.fps, 50);
});

test('the bounded sample buffer can wrap repeatedly', () => {
  const meter = frameWindow();
  for (let i = 0; i <= 12000; i++) meter.sample(i * 5, 1, 2, .25);
  assert.equal(meter.summary().frames, 2000);
  assert.equal(meter.summary().fps, 200);
});

test('canvas updates once per size or DPR change and never for offscreen scaling alone', () => {
  const writes = [];
  let w = 300, h = 150, dpr = 1;
  const renderer = {
    getSize(size) { Object.assign(size, { x: w, y: h }); },
    getPixelRatio: () => dpr,
    setDrawingBufferSize(width, height, ratio) {
      w = width; h = height; dpr = ratio;
      writes.push([Math.floor(w * dpr), Math.floor(h * dpr)]);
    },
  };
  const scratch = {};
  for (const scale of [1, .9, .8, .7, .6, .8, 1]) {
    resizeDrawingBuffer(renderer, scratch, 911, 603, 1.25);
    assert.equal(writes.length, 1, 'redundant resize at ' + scale);
  }
  resizeDrawingBuffer(renderer, scratch, 911, 603, 2);
  resizeDrawingBuffer(renderer, scratch, 1024, 680, 2);
  assert.deepEqual(writes, [[1138, 753], [1822, 1206], [2048, 1360]]);
});
