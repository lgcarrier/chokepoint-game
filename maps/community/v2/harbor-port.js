// All dimensions are metres. Only bounded data drives the procedural meshes.
const number = (v, lo = -768, hi = 768) => Number.isFinite(v) && v >= lo && v <= hi;
const integer = (v, lo, hi) => Number.isInteger(v) && number(v, lo, hi);
const list = (a, n, max = n) => Array.isArray(a) && number(a.length, n, max) && Object.keys(a).length === a.length;
const vector = (v, n, lo, hi) => list(v, n) && v.every((x) => number(x, lo, hi));
const color = (v) => vector(v, 3, 0, 1);
const bounds = (v) => vector(v, 6) && v.slice(0, 3).every((x, i) => v[i + 3] - x >= 0.05);
const label = (s) => typeof s === 'string' && /^[A-Z0-9][A-Z0-9 .-]{0,23}$/.test(s);
const seed = (n) => integer(n, 0, 4294967295);
function check(ok, name) {
  if (!ok) throw Error('Invalid harbor ' + name);
}
function fields(v, keys) {
  check(
    v &&
      Object.getPrototypeOf(v) === Object.prototype &&
      Object.keys(v).length === keys.length &&
      keys.every((k) => Object.hasOwn(v, k)),
    'fields',
  );
}
function rows(rows, count, width, valid, name) {
  check(list(rows, 0, count) && rows.every((row) => list(row, width) && valid(...row)), name);
}
export function validatePort(port) {
  fields(port, [
    'seed',
    'center',
    'shore',
    'stacks',
    'gantries',
    'lights',
    'towers',
    'warehouses',
    'craneOffset',
    'cranes',
    'quay',
    'ships',
    'rocks',
    'beacon',
    'plant',
    'gulls',
    'launch',
    'shipName',
    'craneId',
  ]);
  check(
    seed(port.seed) &&
      vector(port.center, 2) &&
      number(port.shore) &&
      number(port.craneOffset) &&
      label(port.craneId) &&
      label(port.shipName),
    'layout',
  );

  // Count potential container sites, including any empty slots, before generating faces.
  let sites = 0;
  rows(
    port.stacks,
    12,
    7,
    (columns, from, to, face, ribs, doors, west) =>
      list(columns, 1, 16) &&
      columns.every((x) => number(x)) &&
      number(from) &&
      number(to) &&
      number(Math.abs(to - from), 2, 180) &&
      integer(face, -1, 1) &&
      typeof ribs === 'boolean' &&
      integer(doors, 0, 24) &&
      typeof west === 'boolean' &&
      (sites += columns.length * Math.ceil(Math.abs(to - from) / 2.62)) <= 1100,
    'container rows',
  );

  rows(
    port.gantries,
    8,
    5,
    (x, z, paint, shift, drop) =>
      number(x) && number(z) && integer(paint, 0, 1) && number(shift, -10, 10) && number(drop, 1, 20),
    'gantries',
  );
  rows(port.lights, 32, 3, (x, z, h) => number(x) && number(z) && number(h, 2, 64), 'floodlights');
  rows(port.towers, 8, 3, (x, z, h) => number(x) && number(z) && number(h, 6, 100), 'towers');
  rows(
    port.warehouses,
    12,
    4,
    (x, z, width, east) => number(x) && number(z) && number(width, 10, 160) && typeof east === 'boolean',
    'warehouses',
  );
  rows(
    port.cranes,
    16,
    5,
    (x, z, scale, up, tint) =>
      number(x) && number(z) && number(scale, 0.25, 3) && typeof up === 'boolean' && color(tint),
    'cranes',
  );
  check(bounds(port.quay), 'quay');
  rows(
    port.ships,
    8,
    7,
    (left, right, start, end, h, tint, bridge) =>
      number(left) &&
      number(right) &&
      number(right - left, 6, 60) &&
      number(start) &&
      number(end) &&
      number(end - start, 28, 320) &&
      number(h, 1, 32) &&
      color(tint) &&
      number(bridge, 0, 1),
    'ships',
  );
  check(vector(port.rocks, 3) && number(port.rocks[1] - port.rocks[2], 1, 640) && vector(port.beacon, 2), 'breakwater');

  const { plant, gulls, launch } = port;
  fields(plant, ['base', 'tanks', 'stacks', 'blocks', 'lamps']);
  check(
    bounds(plant.base) &&
      plant.base[3] - plant.base[0] >= 60 &&
      vector(plant.lamps, 3) &&
      integer(plant.lamps[0], 0, 64) &&
      number(plant.lamps[2], 0, 64),
    'plant',
  );
  rows(plant.tanks, 24, 4, (x, z, r, h) => number(x) && number(z) && number(r, 1, 48) && number(h, 1, 96), 'tanks');
  rows(
    plant.stacks,
    8,
    4,
    (x, z, h, r) => number(x) && number(z) && number(h, 1, 160) && number(r, 0.2, 10),
    'chimneys',
  );
  rows(plant.blocks, 16, 5, (x, z, w, h, d) => number(x) && number(z) && vector([w, h, d], 3, 1, 160), 'plant blocks');
  fields(gulls, ['seed', 'count', 'areas']);
  check(
    seed(gulls.seed) &&
      integer(gulls.count, 1, 48) &&
      list(gulls.areas, 2) &&
      gulls.areas.every((v) => vector(v, 6) && vector(v.slice(3), 3, 0, 256)),
    'flock',
  );
  fields(launch, ['position', 'bounds', 'exit']);
  check(
    vector(launch.position, 3, -256, 256) &&
      vector(launch.exit, 3, -256, 256) &&
      bounds(launch.bounds) &&
      launch.position.every(
        (x, i) => launch.bounds[i] <= x && x <= launch.bounds[i + 3] && launch.bounds[i + 3] - launch.bounds[i] <= 16,
      ),
    'boat',
  );
  return port;
}
