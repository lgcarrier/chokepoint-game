import assert from 'node:assert/strict';
import test from 'node:test';
import { findCutEdges } from '../engine/sprites/inspector-edges.js';

function layer(width, height) {
  const data = new Uint8ClampedArray(width * height * 4);
  return {
    width, height,
    getContext: () => ({getImageData: () => ({data})}),
    rect(x, y, w, h, alpha = 255) {
      for (let j = y; j < y + h; j++)
        for (let i = x; i < x + w; i++) data[(j * width + i) * 4 + 3] = alpha;
    },
  };
}

test('the Covert sleeve silhouette on attachment frame 2 flags its cut at x=514', () => {
  // Simplified silhouette at the observed in-game placement, beside a
  // second arm that leaves the screen naturally through the right corner.
  const image = layer(1920, 1080);
  for (let y = 938; y < 1080; y++) {
    image.rect(514, y, 2 * (y - 937), 1);
    image.rect(1920 - (y - 937), y, y - 937, 1);
  }
  const edges = findCutEdges(image);
  assert.equal(edges.length, 1);
  const [{confidence, ...line}] = edges;
  assert.deepEqual(line, {x1:514, y1:938, x2:514, y2:1080});
  assert.ok(confidence > .9 && confidence <= 1);
});

test('guides follow all four sides in canvas coordinates and rank longer cuts first', () => {
  const image = layer(320, 180);
  image.rect(80, 50, 110, 16);
  const edges = findCutEdges(image);
  assert.equal(edges.length, 4);
  assert.ok(edges[0].confidence > edges[2].confidence);
  assert.deepEqual(edges.map(({confidence, ...line}) => line), [
    {x1:80, y1:50, x2:190, y2:50},
    {x1:80, y1:66, x2:190, y2:66},
    {x1:80, y1:50, x2:80, y2:66},
    {x1:190, y1:50, x2:190, y2:66},
  ]);
});

test('viewport borders, interior openings and an empty layer do not trigger warnings', () => {
  const image = layer(384, 216);
  assert.deepEqual(findCutEdges(image), []);
  image.rect(0, 0, 384, 216);
  image.rect(80, 80, 80, 80, 0);
  assert.deepEqual(findCutEdges(image), []);
  assert.deepEqual(findCutEdges(layer(0, 0)), []);
});

test('short runs, narrow posts and a soft alpha transition do not trigger warnings', () => {
  const image = layer(384, 216);
  image.rect(20, 10, 8, 8);
  image.rect(45, 30, 2, 160);
  for (let i = 0; i < 6; i++) image.rect(80 + i, 50 + i, 80 - 2 * i, 80 - 2 * i, 45 * (i + 1));
  assert.deepEqual(findCutEdges(image), []);
});
