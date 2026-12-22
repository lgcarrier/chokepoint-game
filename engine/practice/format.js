// Practice areas add local box collision, printed signs, material panels and
// a set of checkpoints and targets to a level. No imported paths or scripts.
const surfaceNames = new Set([
  'concrete',
  'stone',
  'asphalt',
  'sand',
  'dirt',
  'gravel',
  'wood',
  'metal',
  'grate',
  'vent',
  'ladder',
  'snow',
  'glass',
  'water',
  'water_deep',
]);
const finishes = new Set(['deck', 'edge', 'dark', 'bright', 'orange', 'steel']);
const number = (v, min = -256, max = 256) => Number.isFinite(v) && v >= min && v <= max;
const list = (a, min, max = min) => Array.isArray(a) && number(a.length, min, max) && Object.keys(a).length === a.length;
const vec = (v, n = 3) => list(v, n) && v.every((x) => number(x));
const text = (v) => typeof v === 'string' && /^[\p{L}\p{N} .,'’/_·-]{1,80}$/u.test(v);
const label = (v) => typeof v === 'string' && /^[a-z0-9][a-z0-9_-]{0,47}$/.test(v);

function check(ok, type) {
  if (!ok) throw Error('Invalid practice ' + type);
}
function fields(value, required, optional = []) {
  check(
    value &&
      Object.getPrototypeOf(value) === Object.prototype &&
      required.every((k) => Object.hasOwn(value, k)) &&
      Object.keys(value).every((k) => required.includes(k) || optional.includes(k)),
    'fields',
  );
}
function markers(rows) {
  check(list(rows, 1, 32) && new Set(rows.map((row) => row?.id)).size === rows.length, 'markers');
  for (const row of rows) {
    check(label(row?.id) && vec(row.position) && number(row.radius, 0.05, 8), 'marker');
  }
}

export function validatePractice(data) {
  fields(data, ['floor', 'bounds', 'parts', 'checkpoints', 'targets', 'courseSpawn', 'rangeSpawn', 'cinematicPath']);
  check(number(data.floor, -128, 128) && vec(data.bounds, 4), 'extent');
  const [xMin, xMax, zMin, zMax] = data.bounds;
  check(number(xMax - xMin, 4, 192) && number(zMax - zMin, 4, 192), 'bounds');
  for (const spawn of [data.courseSpawn, data.rangeSpawn]) {
    fields(spawn, ['position', 'yaw']);
    check(
      vec(spawn.position) &&
        number(spawn.position[0], xMin, xMax) &&
        number(spawn.position[2], zMin, zMax) &&
        number(spawn.yaw, -7, 7),
      'spawn',
    );
  }
  check(list(data.cinematicPath, 2, 32), 'camera path');
  for (const camera of data.cinematicPath) {
    fields(camera, ['pos', 'look']);
    check(vec(camera.pos) && vec(camera.look) && camera.pos.some((v, i) => v !== camera.look[i]), 'camera');
  }
  check(list(data.parts, 1, 384), 'geometry');
  let signs = 0;
  const surfaces = new Set(),
    steps = new Set();
  for (const part of data.parts) {
    if (part?.kind === 'sign') {
      fields(part, ['kind', 'text', 'position', 'width', 'height']);
      check(
        ++signs <= 32 &&
          text(part.text) &&
          vec(part.position) &&
          number(part.width, 0.1, 32) &&
          number(part.height, 0.1, 8),
        'sign',
      );
    } else if (part?.kind === 'pad') {
      fields(part, ['kind', 'material', 'color', 'fr', 'en', 'x', 'z']);
      check(
        surfaceNames.has(part.material) &&
          !surfaces.has(part.material) &&
          number(part.x, xMin + 2, xMax - 2) &&
          number(part.z, zMin + 2, zMax - 2) &&
          typeof part.color === 'string' &&
          /^#[\da-fA-F]{6}$/.test(part.color) &&
          text(part.fr) &&
          text(part.en),
        'surface',
      );
      surfaces.add(part.material);
    } else {
      fields(part, ['kind', 'id', 'min', 'max', 'finish', 'surface', 'step']);
      check(
        part.kind === 'box' &&
          label(part.id) &&
          finishes.has(part.finish) &&
          (part.surface === null || surfaceNames.has(part.surface)) &&
          vec(part.min) &&
          vec(part.max) &&
          part.min.every((v, i) => number(part.max[i] - v, 0.001, 192)),
        'box',
      );
      if (part.step !== null) {
        check(part.surface && ['left', 'right'].includes(part.step), 'step');
        steps.add(part.step);
      }
    }
  }
  check(surfaces.size > 0, 'materials');
  markers(data.checkpoints);
  for (const entry of data.checkpoints) {
    fields(entry, ['id', 'position', 'radius', 'label'], ['gate', 'height']);
    fields(entry.label, ['en', 'fr']);
    check(
      text(entry.label.en) && text(entry.label.fr) && (entry.height === undefined || number(entry.height, 0.05, 8)),
      'checkpoint',
    );
    if (entry.id === 'steps') check(steps.size === 2, 'step sequence');
    if (entry.gate !== undefined) {
      const gate = entry.gate;
      fields(gate, ['z'], ['minY', 'crouching', 'halfWidth']);
      check(
        number(gate.z) &&
          (gate.minY === undefined || number(gate.minY)) &&
          (gate.crouching === undefined || typeof gate.crouching === 'boolean') &&
          (gate.halfWidth === undefined || number(gate.halfWidth, 0.05, 8)),
        'gate',
      );
    }
  }
  markers(data.targets);
  for (const target of data.targets) {
    fields(target, ['id', 'position', 'radius'], ['move', 'yaw']);
    check(target.yaw === undefined || number(target.yaw, -7, 7), 'orientation');
    if (target.move !== undefined) {
      const move = target.move;
      fields(move, ['axis', 'amplitude', 'frequency', 'phase']);
      check(
        vec(move.axis) &&
          Math.hypot(...move.axis) > 0.001 &&
          number(move.amplitude, 0, 24) &&
          number(move.frequency, 0, 8) &&
          number(move.phase, -7, 7),
        'motion',
      );
    }
  }
  return data;
}
