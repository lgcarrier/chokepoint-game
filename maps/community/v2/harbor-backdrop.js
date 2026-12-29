// Procedural port scenery. The map supplies only bounded placement data.
// Models and animation programs are part of the engine.
import {
  Vector3,
  Quaternion,
  BufferGeometry,
  Float32BufferAttribute,
  Group,
  MeshBasicMaterial,
  Mesh,
  Color,
  TorusGeometry,
  CatmullRomCurve3,
  TubeGeometry,
  DoubleSide,
} from '../../../vendor/three/three.module.min.js';
import {
  io as GeometryBatch,
  so as painted,
  _t as point,
  xt as cylinder,
  kr as pipeSegments,
  ua as sag,
  Ee as box,
  Ke as pipe,
  jt as beam,
  Bn as bulb,
  rl as noise3,
  ns as railing,
  pb as lampBatch,
  vb as makeShip,
  z1 as makeCrane,
} from '../../../engine/harbor.js';
import { Lc as colorVertices } from '../../../engine/world.js';
import { validatePort } from './harbor-port.js';

function randomSequence(seed) {
  let state = seed >>> 0;
  return () => ((state = (Math.imul(state, 1664525) + 1013904223) >>> 0), state / 4294967296);
}
function distantCrane(batch, material, x, z, { scale = 1, up: raised = !1, tint = [0.3, 0.36, 0.44] } = {}) {
  let parts = [],
    panel = (c, u, h, f, p, d) => parts.push(box(c, u, h, f, p, d));
  for (let c of [-5, 5]) for (let u of [-5.4, 5.4]) panel(c - 0.6, 0, u - 0.6, c + 0.6, 24, u + 0.6);
  for (let c of [-5.4, 5.4])
    (panel(-5, 12.5, c - 0.45, 5, 13.5, c + 0.45),
      panel(-5, 23, c - 0.4, 5, 23.8, c + 0.4),
      parts.push(beam([-5, 13.5, c], [5, 23, c], 0.4, 0.4)));
  for (let c of [-5, 5])
    (panel(c - 0.45, 12.5, -5.4, c + 0.45, 13.5, 5.4),
      panel(c - 0.45, 22.8, -5.4, c + 0.45, 23.8, 5.4),
      panel(c - 0.45, 3.6, -5.4, c + 0.45, 4.6, 5.4));
  (panel(-11.5, 21.2, -2.3, 6.3, 22.8, 2.3), panel(-10.9, 22.8, -2.9, -3.1, 26, 2.9));
  for (let c of [-1, 1])
    (parts.push(beam([5, 23.8, c * 5.4], [4.1, 30, c * 1.5], 0.6, 0.6)),
      parts.push(beam([-5, 23.8, c * 5.4], [4.1, 30, c * 1.5], 0.5, 0.5)));
  (panel(3.6, 29.6, -2, 4.6, 30.4, 2),
    raised
      ? (parts.push(beam([6.6, 22, 0], [10.5, 52, 0], 4.6, 1.6)),
        parts.push(beam([4.1, 30, 0], [9.4, 44, 0], 0.3, 0.3)))
      : (panel(6.6, 21.2, -2.3, 38.5, 22.8, 2.3),
        parts.push(beam([4.1, 30, 0], [20.5, 24.3, 0], 0.3, 0.3)),
        parts.push(beam([4.1, 30, 0], [34.5, 24.3, 0], 0.3, 0.3)),
        panel(15, 18.3, 2.4, 19.5, 22.2, 4.4)));
  for (let c of parts) (c.scale(scale, scale, scale), c.translate(x, 0, z), batch.add(material, c, tint));
  return raised ? [x + 10.5 * scale, 52.6 * scale, z] : [x + 4.1 * scale, 31 * scale, z];
}
function makeLaunch(G, lamps) {
  let batch = new GeometryBatch(),
    plastic = painted(G, 'plastic_grey'),
    orange = painted(G, 'paint_orange'),
    rubber = G.mats.get('polymer_black'),
    steel = G.mats.get('steel_galv'),
    glass = G.mats.get('glass'),
    add = (U, T, D) => batch.add(U, T, D),
    white = [2, 2.02, 2.08],
    trim = [0.5, 0.5, 0.52],
    hemp = [1.9, 1.7, 1.2],
    profile = [
      [-3.35, 0.5, 1.03],
      [-1.6, 0.5, 1.06],
      [0.5, 0.52, 1.05],
      [1.8, 0.58, 0.93],
      [2.75, 0.68, 0.6],
      [3.3, 0.78, 0.22],
    ],
    outline = [
      ...profile.map((U) => point(U[0], U[1], U[2])),
      point(3.43, 0.8, 0),
      ...profile
        .slice()
        .reverse()
        .map((U) => point(U[0], U[1], -U[2])),
    ],
    curve = new CatmullRomCurve3(outline, !1, 'centripetal'),
    floatTube = new TubeGeometry(curve, 60, 0.27, 12, !1);
  {
    let U = floatTube.attributes.uv,
      T = curve.getLength();
    for (let D = 0; D < U.count; D++) U.setXY(D, U.getX(D) * T, U.getY(D) * 1.7);
  }
  add(plastic, floatTube, white);
  for (let U of [-1, 1]) add(plastic, cylinder(0.07, 0.27, 0.42, 'x', -3.56, 0.5, U * 1.03, 12), white);
  let rings = 11,
    anchors = [];
  for (let U = 0; U < rings; U++) {
    let T = 0.04 + (0.92 * U) / (rings - 1),
      D = curve.getPointAt(T),
      C = curve.getTangentAt(T),
      G = new TorusGeometry(0.276, 0.016, 5, 14);
    (G.applyQuaternion(new Quaternion().setFromUnitVectors(point(0, 0, 1), C)),
      G.translate(D.x, D.y, D.z),
      add(plastic, G, trim));
    let j = point(D.x, 0, D.z)
      .sub(point(Math.min(D.x, 2.2), 0, 0))
      .normalize();
    anchors.push(
      D.clone()
        .addScaledVector(j, 0.2)
        .add(point(0, 0.2, 0)),
    );
  }
  for (let U = 0; U < rings - 1; U++)
    add(plastic, pipeSegments(sag(anchors[U], anchors[U + 1], 0.1, 4), 0.012, 4), hemp);
  let stations = [-3.4, -2, -0.5, 1, 2, 2.8, 3.3],
    halfWidths = [0.9, 0.93, 0.93, 0.85, 0.62, 0.34, 0.08],
    rails = [0.22, 0.22, 0.24, 0.3, 0.42, 0.56, 0.7],
    keel = [-0.3, -0.32, -0.33, -0.3, -0.15, 0.15, 0.62],
    faces = [],
    triangle = (U, T, D) => {
      let C = T.clone().sub(U).cross(D.clone().sub(U)),
        G = U.clone()
          .add(T)
          .add(D)
          .multiplyScalar(1 / 3),
        j = point(0, G.y - 0.45, G.z);
      (Math.abs(G.x) > 3.39 && j.set(G.x, 0, 0),
        C.dot(j) < 0
          ? faces.push(U.x, U.y, U.z, D.x, D.y, D.z, T.x, T.y, T.z)
          : faces.push(U.x, U.y, U.z, T.x, T.y, T.z, D.x, D.y, D.z));
    };
  for (let U of [-1, 1]) {
    for (let T = 0; T < stations.length - 1; T++) {
      let D = point(stations[T], keel[T], 0),
        C = point(stations[T + 1], keel[T + 1], 0),
        G = point(stations[T], rails[T], U * halfWidths[T]),
        j = point(stations[T + 1], rails[T + 1], U * halfWidths[T + 1]),
        N = point(stations[T], 0.5 + Math.max(0, rails[T] - 0.22) * 0.6, U * (halfWidths[T] + 0.1)),
        Q = point(stations[T + 1], 0.5 + Math.max(0, rails[T + 1] - 0.22) * 0.6, U * (halfWidths[T + 1] + 0.1));
      (triangle(D, C, j), triangle(D, j, G), triangle(G, j, Q), triangle(G, Q, N));
    }
    (triangle(
      point(-3.4, keel[0], 0),
      point(-3.4, rails[0], U * halfWidths[0]),
      point(-3.4, 0.78, U * (halfWidths[0] + 0.1)),
    ),
      triangle(point(-3.4, keel[0], 0), point(-3.4, 0.78, U * (halfWidths[0] + 0.1)), point(-3.4, 0.78, 0)));
  }
  let hull = new BufferGeometry();
  (hull.setAttribute('position', new Float32BufferAttribute(faces, 3)),
    hull.computeVertexNormals(),
    add(rubber, hull),
    add(plastic, box(-3.38, 0.2, -0.86, 2.1, 0.26, 0.86), trim),
    add(plastic, box(2, 0.26, -0.62, 2.85, 0.56, 0.62, 0.05), trim),
    add(rubber, box(-3.46, 0.1, -0.92, -3.34, 0.8, 0.92, 0.02)),
    add(steel, pipe([3.2, 0.95, -0.12], [3.2, 0.95, 0.12], 0.02, 5)),
    add(steel, pipe([3.2, 0.8, 0], [3.2, 0.95, 0], 0.018, 5)),
    add(orange, box(0.3, 0.26, -0.4, 1, 1.12, 0.4, 0.05), [1, 0.9, 0.85]),
    add(rubber, beam([0.28, 1.14, 0], [0.86, 1.3, 0], 0.76, 0.05)));
  let w = box(-0.012, 0, -0.42, 0.012, 0.5, 0.42);
  (w.rotateZ(0.42), w.translate(0.95, 1.2, 0), add(glass, w));
  for (let U of [-0.43, 0.43])
    add(steel, pipe([0.95, 1.2, U], [0.95 - Math.sin(0.42) * 0.52, 1.2 + Math.cos(0.42) * 0.52, U], 0.016, 5));
  add(
    steel,
    pipe(
      [0.95 - Math.sin(0.42) * 0.52, 1.2 + Math.cos(0.42) * 0.52, -0.43],
      [0.95 - Math.sin(0.42) * 0.52, 1.2 + Math.cos(0.42) * 0.52, 0.43],
      0.016,
      5,
    ),
  );
  let S = new TorusGeometry(0.18, 0.017, 6, 18);
  (S.rotateY(Math.PI / 2),
    S.rotateZ(-0.5),
    S.translate(0.2, 1.12, -0.12),
    add(rubber, S),
    add(steel, pipe([0.2, 1.12, -0.12], [0.36, 1.03, -0.12], 0.02, 5)));
  for (let U of [0, 2.1, 4.2])
    add(
      steel,
      pipe(
        [0.2, 1.12, -0.12],
        [
          0.2 + Math.sin(-0.5) * Math.cos(U) * -0.17,
          1.12 + Math.cos(-0.5) * Math.cos(U) * 0.17,
          -0.12 + Math.sin(U) * 0.17,
        ],
        0.01,
        4,
      ),
    );
  (add(rubber, box(0.34, 1.16, 0.16, 0.5, 1.34, 0.3, 0.02)),
    add(steel, pipe([0.42, 1.34, 0.23], [0.36, 1.48, 0.23], 0.012, 4)),
    add(steel, pipe([0.35, 0.3, -0.46], [0.35, 1, -0.46], 0.02, 5)),
    add(steel, pipe([0.35, 1, -0.46], [0.95, 1, -0.46], 0.02, 5)),
    add(steel, pipe([0.35, 0.3, 0.46], [0.35, 1, 0.46], 0.02, 5)),
    add(steel, pipe([0.35, 1, 0.46], [0.95, 1, 0.46], 0.02, 5)));
  for (let U of [-0.75, -1.75])
    (add(orange, box(U - 0.28, 0.26, -0.2, U + 0.28, 0.82, 0.2, 0.05), [1, 0.9, 0.85]),
      add(rubber, box(U - 0.3, 0.82, -0.22, U + 0.3, 0.93, 0.22, 0.04)),
      add(rubber, box(U - 0.34, 0.93, -0.2, U - 0.26, 1.2, 0.2, 0.03)),
      add(steel, pipe([U + 0.3, 0.6, -0.22], [U + 0.3, 1.02, 0], 0.014, 4)),
      add(steel, pipe([U + 0.3, 0.6, 0.22], [U + 0.3, 1.02, 0], 0.014, 4)));
  add(orange, box(-2.9, 0.26, -0.3, -2.45, 0.58, 0.3, 0.04), [1.1, 0.5, 0.4]);
  for (let U of [-1, 1])
    (add(steel, pipe([-2.95, 0.55, U * 0.9], [-2.75, 2, U * 0.55], 0.03, 6)),
      add(steel, pipe([-2.3, 0.55, U * 0.9], [-2.75, 1.3, U * 0.7], 0.022, 5)));
  (add(steel, pipe([-2.75, 2, -0.55], [-2.75, 2, 0.55], 0.03, 6)),
    add(steel, box(-2.88, 2, -0.2, -2.62, 2.04, 0.2)),
    add(rubber, cylinder(0.05, 0.06, 0.1, 'y', -2.75, 2.09, 0, 8)),
    add(rubber, pipe([-2.75, 2, 0.42], [-2.9, 3.7, 0.46], 0.011, 5)),
    add(rubber, cylinder(0.16, 0.16, 0.07, 'y', -2.75, 2.1, -0.36, 10)));
  for (let U of [-0.36, 0.36])
    (add(steel, box(-3.6, 0.42, U - 0.16, -3.44, 0.78, U + 0.16, 0.02)),
      add(rubber, box(-4.1, 0.78, U - 0.23, -3.48, 1.4, U + 0.23, 0.09)),
      add(plastic, box(-4.11, 1, U - 0.235, -3.47, 1.05, U + 0.235), [1.4, 1.4, 1.4]),
      add(rubber, box(-3.92, -0.05, U - 0.085, -3.62, 0.8, U + 0.085, 0.03)),
      add(rubber, box(-4.02, -0.52, U - 0.04, -3.6, -0.05, U + 0.04, 0.015)),
      add(rubber, cylinder(0.07, 0.03, 0.42, 'x', -3.9, -0.3, U, 8)));
  for (let U of [-1.8, 0.4, 1.7])
    (add(orange, cylinder(0.11, 0.11, 0.42, 'y', U, 0.42, 1.36, 10), [1.2, 0.8, 0.7]),
      add(plastic, pipe([U, 0.63, 1.36], [U, 0.78, 1.12], 0.01, 4), hemp));
  let z = new TorusGeometry(0.26, 0.07, 6, 16);
  (z.rotateY(Math.PI / 2), z.translate(1.02, 0.72, 0), add(orange, z, [1.3, 0.6, 0.45]));
  let body = batch.build({ cast: !0, recv: !0 });
  (lamps.add(bulb(-2.75, 2.2, 0, 0.075), [1.2, 11, 3.2], 1.5, 0, 0.1),
    lamps.add(bulb(-2.75, 2.2, 0, 0.074), [1.2, 11, 3.2], 1.5, 0.2, 0.08));
  let signal = lamps.build();
  signal && ((signal.frustumCulled = !1), body.add(signal));
  let root = new Group();
  return (
    (root.name = 'boat'),
    root.add(body),
    (root.userData.noMerge = !0),
    { root: root, hullGrp: body, tris: batch.tris }
  );
}
var basePaint = new Color(12172214),
  paintTint = (i, e = 1) => {
    let t = new Color(i);
    return [(e * t.r) / basePaint.r, (e * t.g) / basePaint.g, (e * t.b) / basePaint.b];
  },
  stackColors = [
    8200729, 8200729, 6957596, 2047846, 2047846, 2307146, 2906692, 2906692, 11751962, 9062946, 5922920, 5922920,
    4146764, 2055523, 10121752, 8093308, 6962468, 6962468,
  ].map((i) => paintTint(i)),
  cargoColors = [
    [0.6, 0.17, 0.13],
    [0.17, 0.29, 0.5],
    [0.2, 0.42, 0.3],
    [0.76, 0.35, 0.12],
    [0.78, 0.6, 0.16],
    [0.8, 0.81, 0.78],
    [0.4, 0.43, 0.47],
    [0.16, 0.42, 0.45],
    [0.55, 0.2, 0.15],
    [0.2, 0.3, 0.45],
  ],
  smoothStep = (i, e, t) => {
    let n = Math.min(1, Math.max(0, (t - i) / (e - i)));
    return n * n * (3 - 2 * n);
  };

function makeSkyline(game, lampsBatch, port) {
  const [centerX, centerZ] = port.center;
  const falloff = (x, z) => 1 - 0.6 * smoothStep(38, 160, Math.hypot(x - centerX, z - centerZ));
  let batch = new GeometryBatch(),
    paint = painted(game, 'paint_white'),
    random = randomSequence(port.seed),
    warm = [5.5, 4.3, 2.9],
    red = [8, 0.45, 0.25],
    scratch = [0, 0, 0];
  function shade(tint, x, y, z, attenuation = 1) {
    let Q = noise3(x * 0.23 + 1.3, y * 0.31, z * 0.23 + 7.7),
      K = noise3(x * 1.9 + 4.1, 2.2, z * 1.9 + 9.3),
      ie = attenuation * (0.56 + 0.52 * Q) * (0.62 + 0.38 * smoothStep(0, 5, y)),
      F = tint[0] * ie,
      X = tint[1] * ie,
      ne = tint[2] * ie;
    if (K > 0.62) {
      let re = Math.min(1, (K - 0.62) / 0.3) * 0.55;
      ((F = F * (1 - re) + 0.3 * re * ie), (X = X * (1 - re) + 0.15 * re * ie), (ne = ne * (1 - re) + 0.08 * re * ie));
    }
    return ((scratch[0] = F), (scratch[1] = X), (scratch[2] = ne), scratch);
  }
  let add = (D, C) => {
      if (!D) return;
      if (Array.isArray(D)) {
        for (let Q of D) add(Q, C);
        return;
      }
      D.computeBoundingBox();
      let G = D.boundingBox,
        j = (G.min.x + G.max.x) / 2,
        N = (G.min.z + G.max.z) / 2;
      if (j < port.shore) {
        let Q = falloff(j, N);
        (colorVertices(D, (K, ie, F) => shade(C, K, ie, F, Q)), batch.add(paint, D));
      } else batch.add(paint, D, C);
    },
    positions = [],
    normals = [],
    uvs = [],
    colors = [];
  function quad(points, normal, tints) {
    let j = points[1][0] - points[0][0],
      N = points[1][1] - points[0][1],
      Q = points[1][2] - points[0][2],
      K = points[3][0] - points[0][0],
      ie = points[3][1] - points[0][1],
      F = points[3][2] - points[0][2],
      X = (N * F - Q * ie) * normal[0] + (Q * K - j * F) * normal[1] + (j * ie - N * K) * normal[2] < 0;
    for (let ne of X ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]) {
      let re = points[ne];
      (positions.push(re[0], re[1], re[2]),
        normals.push(normal[0], normal[1], normal[2]),
        colors.push(tints[ne][0], tints[ne][1], tints[ne][2]),
        Math.abs(normal[0]) > 0.5
          ? uvs.push(re[2], re[1])
          : Math.abs(normal[1]) > 0.5
            ? uvs.push(re[0], re[2])
            : uvs.push(re[0], re[1]));
    }
  }
  let east = [0.866, -0.5, 0],
    shaded = (D, C, G) => C.map((j) => shade(D, j[0], j[1], j[2], G).slice());
  function containerFaces(x0, y0, z0, x1, y1, z1, tint, sides, light) {
    for (let X of sides) {
      let ne, re;
      X === 'E'
        ? ((ne = [
            [x1, y0, z1],
            [x1, y0, z0],
            [x1, y1, z0],
            [x1, y1, z1],
          ]),
          (re = east))
        : X === 'W'
          ? ((ne = [
              [x0, y0, z0],
              [x0, y0, z1],
              [x0, y1, z1],
              [x0, y1, z0],
            ]),
            (re = [-1, 0, 0]))
          : X === 'S'
            ? ((ne = [
                [x0, y0, z1],
                [x1, y0, z1],
                [x1, y1, z1],
                [x0, y1, z1],
              ]),
              (re = [0, 0, 1]))
            : X === 'N'
              ? ((ne = [
                  [x1, y0, z0],
                  [x0, y0, z0],
                  [x0, y1, z0],
                  [x1, y1, z0],
                ]),
                (re = [0, 0, -1]))
              : ((ne = [
                  [x0, y1, z1],
                  [x1, y1, z1],
                  [x1, y1, z0],
                  [x0, y1, z0],
                ]),
                (re = [0, 1, 0]));
      let $ = shaded(tint, ne, X === 'T' ? light * 0.8 : X === 'E' ? light * 0.92 : light);
      if (y0 < 0.1 && X !== 'T') for (let ue of [0, 1]) (($[ue][0] *= 0.62), ($[ue][1] *= 0.62), ($[ue][2] *= 0.62));
      quad(ne, re, $);
    }
  }
  function stackRows(
    columns,
    from,
    to,
    { faceZ: face = 0, ribs: ribsEnabled = !1, doorRows: doors = 0, west: westSide = !1 } = {},
  ) {
    let direction = Math.sign(to - from),
      slots = [];
    for (let re = from, $ = 1; direction > 0 ? re < to : re > to; re += direction * 2.62, $++)
      $ % 8 >= 1 && $ % 8 <= 5 && slots.push({ z: re, blk: Math.floor($ / 8), first: $ === 1 });
    let heights = slots.map((re, $) =>
        columns.map((ue, me) => {
          let ee = noise3(ue * 0.04 + 3, 0.5, re.z * 0.05 + 7),
            B = Math.round(0.2 + ee * 5.4 + (random() - 0.5) * 2.4);
          return (!re.first && random() < 0.07 && (B = 0), Math.max(re.first ? 2 : 0, Math.min(5, B)));
        }),
      ),
      heightAt = (re, $) => (re >= 0 && re < slots.length && $ >= 0 && $ < columns.length ? heights[re][$] : 0);
    slots.forEach((re, $) =>
      columns.forEach((ue, me) => {
        let ee = heights[$][me],
          B = re.z,
          P = falloff(ue, B),
          V = Math.max(Math.abs(ue - centerX) - 40, Math.abs(B - centerZ) - 30) < 55,
          Y = (L, Z) =>
            L >= 0 && Z >= 0 && L < columns.length && Z < columns.length && Math.abs(columns[L] - columns[Z]) < 12.8;
        for (let L = 0; L < ee; L++) {
          let Z = stackColors[Math.floor(random() * stackColors.length)],
            J = 0.6 + random() * 0.4,
            oe = [Z[0] * J, Z[1] * J, Z[2] * J],
            fe = (random() - 0.5) * 0.22,
            le = L * 2.6,
            R = ue - 6.095 + fe,
            I = ue + 6.095 + fe,
            se = B - 1.22,
            ae = B + 1.22,
            k = L === ee - 1 ? 'T' : '';
          for (let Pe of face ? [face] : [-1, 1]) {
            let Re = $ + Pe * direction;
            (!(Re >= 0 && Re < slots.length && slots[Re].blk === re.blk && Math.abs(slots[Re].z - B) < 2.7) ||
              heightAt(Re, me) <= L) &&
              (k += Pe > 0 ? 'S' : 'N');
          }
          let ce = !(Y(me - 1, me) && heightAt($, me - 1) > L),
            ve = !westSide && !(Y(me + 1, me) && heightAt($, me + 1) > L);
          (ce && (k += 'E'), ve && (k += 'W'), containerFaces(R, le, se, I, le + 2.59, ae, oe, k, P));
          let _e = [oe[0] * 0.45, oe[1] * 0.45, oe[2] * 0.45],
            Te = re.first
              ? face
                ? [face]
                : [-direction]
              : me === 0 && westSide && Math.abs(B) < 42
                ? [-1, 1].filter((Pe) => k.includes(Pe > 0 ? 'S' : 'N'))
                : [];
          if (ribsEnabled && V && Te.length) {
            let Pe = Te;
            for (let Re of Pe) {
              let Fe = Re > 0 ? ae : se,
                ze = Fe + Re * 0.04,
                We = le + 0.15,
                Ne = le + 2.45,
                dt = [oe[0] * 0.7, oe[1] * 0.7, oe[2] * 0.7];
              for (let xe = R + 0.24; xe < I - 0.3; xe += 0.575) {
                let Ie = [
                  [xe, We, Fe],
                  [xe + 0.07, We, ze],
                  [xe + 0.07, Ne, ze],
                  [xe, Ne, Fe],
                ];
                (quad(Ie, [-0.5, 0, Re * 0.87], shaded(dt, Ie, P)),
                  (Ie = [
                    [xe + 0.07, We, ze],
                    [xe + 0.2, We, ze],
                    [xe + 0.2, Ne, ze],
                    [xe + 0.07, Ne, ze],
                  ]),
                  quad(Ie, [0, 0, Re], shaded(oe, Ie, P)),
                  (Ie = [
                    [xe + 0.2, We, ze],
                    [xe + 0.27, We, Fe],
                    [xe + 0.27, Ne, Fe],
                    [xe + 0.2, Ne, ze],
                  ]),
                  quad(Ie, [0.42, -0.52, Re * 0.74], shaded(dt, Ie, P)));
              }
              for (let [xe, Ie] of [
                [le, We],
                [Ne, le + 2.59],
              ]) {
                let Be = Fe + Re * 0.05,
                  Xe = [
                    [R, xe, Be],
                    [I, xe, Be],
                    [I, Ie, Be],
                    [R, Ie, Be],
                  ];
                (quad(Xe, [0, 0, Re], shaded(_e, Xe, P)),
                  (Xe = [
                    [R, Ie, Fe],
                    [I, Ie, Fe],
                    [I, Ie, Be],
                    [R, Ie, Be],
                  ]),
                  quad(Xe, [0, xe === le ? 1 : -1, 0], shaded(_e, Xe, P)));
              }
            }
          }
          if (ce && me === 0 && $ < doors) {
            let Pe = I + 0.03,
              Re = I + 0.055,
              Fe = le + 0.02,
              ze = le + 2.57,
              We = [oe[0] * 0.55, oe[1] * 0.55, oe[2] * 0.55],
              Ne = [0.34, 0.35, 0.36],
              dt = [0.05, 0.05, 0.055],
              xe = (Ie, Be, Xe, Me, we, be) => {
                let Oe = [
                    [Ie, Me, Xe],
                    [Ie, Me, Be],
                    [Ie, we, Be],
                    [Ie, we, Xe],
                  ],
                  pt = shaded(be, Oe, P);
                if (le < 0.1 && Me < 0.3)
                  for (let ut of [0, 1]) ((pt[ut][0] *= 0.62), (pt[ut][1] *= 0.62), (pt[ut][2] *= 0.62));
                quad(Oe, east, pt);
              };
            (xe(Pe, se, se + 0.13, Fe, ze, We),
              xe(Pe, ae - 0.13, ae, Fe, ze, We),
              xe(Pe, se + 0.13, ae - 0.13, le, le + 0.15, We),
              xe(Pe, se + 0.13, ae - 0.13, le + 2.44, le + 2.59, We),
              xe(Pe, B - 0.018, B + 0.018, le + 0.15, le + 2.44, dt));
            for (let Ie of [-0.8, -0.32, 0.32, 0.8])
              if ((xe(Re, B + Ie - 0.024, B + Ie + 0.024, le + 0.1, le + 2.5, Ne), $ < 8))
                for (let Be of [0.32, 2.2]) xe(Re + 0.01, B + Ie - 0.07, B + Ie + 0.07, le + Be, le + Be + 0.09, Ne);
            if ($ < 8) for (let Ie of [-0.56, 0.56]) xe(Re + 0.01, B + Ie - 0.1, B + Ie + 0.1, le + 1.02, le + 1.1, Ne);
          }
        }
      }),
    );
  }

  for (const [columns, start, end, faceZ, ribs, doorRows, west] of port.stacks)
    stackRows(columns, start, end, { faceZ, ribs, doorRows, west });
  {
    let D = new BufferGeometry();
    (D.setAttribute('position', new Float32BufferAttribute(positions, 3)),
      D.setAttribute('normal', new Float32BufferAttribute(normals, 3)),
      D.setAttribute('uv', new Float32BufferAttribute(uvs, 2)),
      D.setAttribute('color', new Float32BufferAttribute(colors, 3)),
      batch.add(paint, D));
  }
  let blue = paintTint(5922920, 0.85),
    dark = [0.1, 0.1, 0.11],
    steel = [0.36, 0.38, 0.4],
    yellow = paintTint(12159516, 0.5),
    white = [0.5, 0.5, 0.48];
  function gantry(x, z, tint, offset, drop) {
    let color = tint,
      shadow = [color[0] * 0.7, color[1] * 0.7, color[2] * 0.7];
    for (let ne of [-1, 1]) {
      let re = z + ne * 9.5;
      for (let $ of [-1, 1]) {
        let ue = x + $ * 7.5;
        (add(box(ue - 1.5, 0.05, re - 0.28, ue + 1.5, 0.8, re + 0.28), dark),
          add(box(ue - 0.36, 0.8, re - 0.36, ue + 0.36, 19.1, re + 0.36), color),
          add(box(ue - 0.4, 6.9, re - 0.4, ue + 0.4, 7, re + 0.4), shadow),
          add(box(ue - 0.4, 13, re - 0.4, ue + 0.4, 13.1, re + 0.4), shadow),
          add(beam([ue, 14.6, re], [ue - $ * 3.2, 19.1, re], 0.3, 0.3), color));
      }
      (add(box(x - 9.3, 0.8, re - 0.4, x + 9.3, 1.7, re + 0.4), color),
        add(box(x - 8, 19.1, re - 0.45, x + 8, 20.2, re + 0.45), color),
        add(box(x - 2.4, 1.7, re - 0.5, x + 0.8, 3.9, re + 0.5), white));
    }
    for (let ne of [-1, 1]) {
      let re = x + ne * 3.3,
        $ = z - 9.5 - 5.6,
        ue = z + 9.5 + 5.6;
      add(box(re - 0.45, 20.2, $, re + 0.45, 21.9, ue), color);
      for (let me = $ + 4.4; me < ue; me += 4.4)
        add(box(re - 0.48, 20.15, me - 0.03, re + 0.48, 21.95, me + 0.03), shadow);
      (add(box(re + ne * 0.45, 21, $, re + ne * 1.3, 21.05, ue), steel),
        railing(
          railBatch,
          null,
          [
            [re + ne * 1.27, 21.05, $],
            [re + ne * 1.27, 21.05, ue],
          ],
          { post: 3.3, r: 0.035, mid: !1, tint: yellow },
        ),
        add(pipe([re, 20.2, z - 9.5 + 0.5], [re, 20.2, z + 9.5 - 0.5], 0.05, 4), dark));
    }
    for (let ne of [z - 9.5 - 5.4, z + 9.5 + 5.4]) add(box(x - 3.3, 20.4, ne - 0.25, x + 3.3, 21.7, ne + 0.25), color);
    let wheelZ = z + offset;
    (add(box(x - 4, 21.9, wheelZ - 2.3, x + 4, 22.5, wheelZ + 2.3), yellow),
      add(box(x - 2.6, 22.5, wheelZ - 1.7, x + 1.4, 24.5, wheelZ + 1.7), white),
      add(box(x + 1.8, 22.5, wheelZ - 0.9, x + 3.4, 23.3, wheelZ + 0.9), dark),
      add(box(x + 4.3, 17.2, wheelZ - 1, x + 6.1, 19.5, wheelZ + 1), white),
      add(box(x + 4.4, 18.2, wheelZ - 1.02, x + 6.12, 19.2, wheelZ + 1.02), [0.08, 0.1, 0.12]));
    for (let ne of [-0.9, 0.9]) add(box(x + 4.9, 19.5, wheelZ + ne - 0.06, x + 5.05, 21.9, wheelZ + ne + 0.06), yellow);
    let X = 21.9 - drop;
    for (let ne of [-2.2, 2.2])
      for (let re of [-0.8, 0.8]) add(pipe([x + ne, 21.9, wheelZ + re], [x + ne, X, wheelZ + re], 0.03, 4), dark);
    (add(box(x - 6.1, X - 0.4, wheelZ - 1.22, x + 6.1, X, wheelZ + 1.22), yellow),
      add(box(x - 2.4, X, wheelZ - 0.9, x + 2.4, X + 0.5, wheelZ + 0.9), yellow));
    {
      let ne = x - 7.5 - 0.5,
        re = z - 9.5,
        $ = 1.7;
      for (let ue = 0; ue < 6; ue++) {
        let me = re + (ue % 2 ? 1.9 : -1.9),
          ee = re + (ue % 2 ? -1.9 : 1.9),
          B = Math.min(20.2, $ + 3.1);
        (add(beam([ne, $, me], [ne, B, ee], 0.6, 0.07), steel),
          add(pipe([ne - 0.3, $ + 1, me], [ne - 0.3, B + 1, ee], 0.03, 4), yellow),
          add(box(ne - 0.35, B - 0.04, ee - 0.5, ne + 0.35, B, ee + 0.5), steel),
          ($ = B));
      }
      for (let ue of [-2.4, 2.4]) add(box(ne - 0.3, 1.7, re + ue - 0.05, ne - 0.2, 20.2, re + ue + 0.05), shadow);
      (add(cylinder(1.25, 1.25, 0.5, 'z', x + 7.5 + 1, 3.3, z + 9.5 + 0.9, 12), yellow),
        add(cylinder(0.5, 0.5, 0.6, 'z', x + 7.5 + 1, 3.3, z + 9.5 + 0.9, 8), dark));
      for (let ue of [-0.2, 0.2])
        add(pipe([x + 7.5 + 0.45, 1.7, z - 9.5 + ue], [x + 7.5 + 0.45, 20.2, z - 9.5 + ue], 0.022, 4), steel);
    }
    (lampsBatch.add(bulb(x, 24.9, wheelZ, 0.3), red, 3.1, random(), 0.4),
      lampsBatch.add(bulb(x - 3.3, 20, z - 4, 0.24), warm, 0),
      lampsBatch.add(bulb(x + 3.3, 20, z + 4, 0.24), warm, 0));
  }
  let railBatch = { add: (D, C, G) => add(C, G) },
    green = paintTint(6172444, 0.7);

  for (const [x, z, paint, shift, drop] of port.gantries) gantry(x, z, paint ? green : blue, shift, drop);
  for (const [D, C, G] of port.lights) {
    (add(cylinder(0.14, 0.3, G, 'y', D, G / 2, C, 6), steel),
      add(cylinder(1.5, 1.5, 0.18, 'y', D, G - 0.5, C, 8), dark));
    for (let [j, N] of [
      [-1.4, 0],
      [1.4, 0],
      [0, -1.4],
      [0, 1.4],
    ])
      (add(box(D + j - 0.25, G - 0.95, C + N - 0.25, D + j + 0.25, G - 0.6, C + N + 0.25), dark),
        lampsBatch.add(bulb(D + j, G - 1.05, C + N, 0.2), warm, 0));
  }

  for (const [D, C, G] of port.towers) {
    let N = [
      [-1.1, -0.638],
      [1.1, -0.638],
      [0, 1.265],
    ];
    for (let [Q, K] of N) add(pipe([D + Q, 0, C + K], [D + Q * 0.3, G, C + K * 0.3], 0.07, 4), [0.42, 0.14, 0.1]);
    for (let Q = 3, K = 0; Q < G; Q += 6, K++)
      for (let ie = 0; ie < 3; ie++) {
        let F = N[ie],
          X = N[(ie + 1) % 3],
          ne = 1 - (0.7 * Q) / G,
          re = 1 - (0.7 * Math.min(G, Q + 6)) / G;
        add(
          pipe([D + F[0] * ne, Q, C + F[1] * ne], [D + X[0] * re, Math.min(G, Q + 6), C + X[1] * re], 0.04, 3),
          K % 2 ? white : [0.42, 0.14, 0.1],
        );
      }
    for (let Q of [0.5, 2.6, 4.7])
      add(pipe([D, G * 0.72, C], [D + Math.cos(Q) * G * 0.5, 0, C + Math.sin(Q) * G * 0.5], 0.025, 3), dark);
    (add(pipe([D, G, C], [D, G + 5, C], 0.04, 3), dark),
      add(box(D - 0.9, G * 0.8, C - 0.25, D + 0.9, G * 0.8 + 1.6, C + 0.25), white),
      lampsBatch.add(bulb(D, G + 0.4, C, 0.35), red, 2.4, random(), 0.45),
      lampsBatch.add(bulb(D, G * 0.55, C, 0.28), red, 0));
  }

  for (const [D, C, G, j] of port.warehouses) {
    const N = (Q, K, ie, F, X, ne, re) =>
      add(j ? box(D + Q, K, C + ie, D + F, X, C + ne) : box(D + ie, K, C + Q, D + ne, X, C + F), re);
    (N(-G / 2, 0, -16, G / 2, 9.5, 16, [0.2, 0.22, 0.24]),
      N(-G / 2, 9.5, -16.4, G / 2, 9.9, 16.4, [0.12, 0.12, 0.13]),
      N(-G / 2, 9.9, -10, G / 2, 12.2, 10, [0.17, 0.18, 0.2]),
      N(-G / 2 + 4, 12.2, -1.2, G / 2 - 4, 13.3, 1.2, [0.13, 0.13, 0.14]));
    for (let Q = -G / 2 + 6; Q < G / 2 - 5; Q += 12)
      (N(Q - 0.25, 0, -16.2, Q + 0.25, 9.5, 16.2, [0.13, 0.14, 0.15]),
        (Q | 0) % 3 === 0 && N(Q + 2, 0, -16.1, Q + 8, 6.2, 16.1, [0.06, 0.06, 0.07]));
  }

  makeCrane(game, lampsBatch, { into: batch, mat: paint, dz: port.craneOffset, craneId: port.craneId });
  port.cranes.forEach(([x, D, C, G, j], N) => {
    let Q = distantCrane(batch, paint, x, D, { scale: C, up: G, tint: j });
    lampsBatch.add(bulb(Q[0], Q[1], Q[2], 0.45 * C), red, 2.6 + (N % 3) * 0.35, N * 0.37, 0.45);
  });

  add(box(...port.quay), [0.24, 0.24, 0.25]);
  function cargoShip(left, right, start, end, height, tint, fraction) {
    (add(box(left, -1.6, start, right, height, end), tint),
      add(box(left, -1.6, start, right, 0.8, end + 0.2), [0.42, 0.14, 0.1]));
    let length = end - start,
      bridgeZ = start + length * fraction;
    (add(box(left + 2, height, bridgeZ - 7, right - 2, height + 17, bridgeZ + 7), [0.72, 0.73, 0.7]),
      add(
        box((left + right) / 2 - 3, height + 17, bridgeZ - 5, (left + right) / 2 + 3, height + 24, bridgeZ + 1),
        [0.2, 0.3, 0.45],
      ));
    for (let X = start + 12; X < end - 12; X += 13.2) {
      if (Math.abs(X + 6 - bridgeZ) < 14) continue;
      let ne = 2.6 * (2 + Math.floor(random() * 4)),
        re = cargoColors[Math.floor(random() * cargoColors.length)];
      add(box(left + 1, height, X, (left + right) / 2 - 0.2, height + ne, X + 12.2), re);
      let $ = cargoColors[Math.floor(random() * cargoColors.length)];
      add(
        box((left + right) / 2 + 0.2, height, X, right - 1, height + ne - 2.6 * Math.floor(random() * 2), X + 12.2),
        $,
      );
    }
    lampsBatch.add(bulb((left + right) / 2, height + 26, bridgeZ, 0.4), [5, 4.6, 3.8], 0);
  }

  for (const ship of port.ships) cargoShip(...ship);
  const [breakX, startZ, endZ] = port.rocks;
  for (let D = startZ; D > endZ; D -= 12.5) {
    let C = breakX + Math.sin(D * 0.013) * 14 + (random() - 0.5) * 3,
      G = box(-6 - random() * 2, -1.6, -7, 6 + random() * 2, 2.2 + random() * 1.2, 7);
    (G.rotateY((random() - 0.5) * 0.5), G.translate(C, 0, D), add(G, [0.2, 0.21, 0.22]));
  }

  const [beaconX, beaconZ] = port.beacon;
  {
    (add(cylinder(5, 6, 3.6, 'y', beaconX, 0.2, beaconZ, 10), [0.3, 0.3, 0.3]),
      add(cylinder(1.7, 2.3, 6, 'y', beaconX, 5, beaconZ, 10), [0.85, 0.85, 0.82]),
      add(cylinder(1.5, 1.7, 4, 'y', beaconX, 10, beaconZ, 10), [0.62, 0.14, 0.1]),
      add(cylinder(1.3, 1.5, 4, 'y', beaconX, 14, beaconZ, 10), [0.85, 0.85, 0.82]),
      add(cylinder(2, 2, 0.3, 'y', beaconX, 16.1, beaconZ, 10), [0.3, 0.3, 0.32]),
      add(cylinder(0.2, 1.3, 1.2, 'y', beaconX, 18.9, beaconZ, 8), [0.25, 0.25, 0.27]));
    for (let G = 0; G < 6; G++) {
      let j = (G / 6) * 6.283;
      add(
        box(
          beaconX + Math.cos(j) * 1.1 - 0.06,
          16.2,
          beaconZ + Math.sin(j) * 1.1 - 0.06,
          beaconX + Math.cos(j) * 1.1 + 0.06,
          18.3,
          beaconZ + Math.sin(j) * 1.1 + 0.06,
        ),
        [0.25, 0.25, 0.27],
      );
    }
    lampsBatch.add(bulb(beaconX, 17.25, beaconZ, 0.85), [16, 15, 11], 6, 0, 0.09);
  }

  const { base, tanks, stacks, blocks, lamps } = port.plant;
  const plantX = (base[0] + base[3]) / 2,
    deck = base[4];
  add(box(...base), [0.16, 0.17, 0.18]);
  for (const [D, C, G, j] of tanks)
    (add(cylinder(G, G, j, 'y', plantX + D, deck + j / 2, C, 14), [0.62, 0.63, 0.62]),
      add(cylinder(G * 0.2, G, j * 0.12, 'y', plantX + D, deck + j * 1.06, C, 14), [0.52, 0.53, 0.53]));

  for (const [D, C, G, j] of stacks) {
    add(cylinder(j * 0.62, j, G, 'y', plantX + D, deck + G / 2, C, 10), [0.5, 0.5, 0.5]);
    for (let N of [0.82, 0.94])
      add(cylinder(j * 0.66, j * 0.7, G * 0.05, 'y', plantX + D, deck + G * N, C, 10), [0.6, 0.15, 0.1]);
    (lampsBatch.add(bulb(plantX + D, deck + 1 + G, C, 0.9), red, 2.2, random(), 0.5),
      lampsBatch.add(bulb(plantX + D + j, deck + G * 0.55, C, 0.7), red, 2.2, random(), 0.5));
  }

  for (const [D, C, G, j, N] of blocks)
    add(box(plantX + D - G / 2, deck, C - N / 2, plantX + D + G / 2, deck + j, C + N / 2), [0.34, 0.36, 0.38]);

  for (let k = 0; k < lamps[0]; k++)
    lampsBatch.add(
      bulb(base[0] + 30 + random() * (base[3] - base[0] - 60), 6 + random() * 26, lamps[1] + random() * lamps[2], 0.55),
      random() > 0.3 ? warm : [3, 3.4, 3.8],
      0,
    );
  let root = batch.build({ cast: !1, recv: !1 });
  return ((root.name = 'skyline'), { root: root, tris: batch.tris });
}

function makeGulls(time, { count: flockSize, seed, areas }) {
  let random = randomSequence(seed),
    positions = [],
    orbits = [],
    motion = [];
  for (let u = 0; u < flockSize; u++) {
    const [x0, y0, z0, width, height, depth] = areas[u % 3 === 0 ? 0 : 1];
    let f = [x0 + random() * width, y0 + random() * height, z0 + random() * depth],
      p = 9 + random() * 16,
      d = (0.16 + random() * 0.16) * (random() > 0.5 ? 1 : -1),
      v = random() * 6.283,
      g = 5 + random() * 3,
      x = [
        [0.15, 0, 0, 0],
        [-0.13, 0, 0, 0],
        [-0.24, 0, 0.8, 1],
        [0.15, 0, 0, 0],
        [-0.24, 0, -0.8, 1],
        [-0.13, 0, 0, 0],
      ];
    for (let y of x)
      (positions.push(y[0], y[1] - 60, y[2]), orbits.push(f[0], f[1], f[2], p), motion.push(d, v, g, y[3]));
  }
  let geometry = new BufferGeometry();
  (geometry.setAttribute('position', new Float32BufferAttribute(positions, 3)),
    geometry.setAttribute('aOrbit', new Float32BufferAttribute(orbits, 4)),
    geometry.setAttribute('aPar', new Float32BufferAttribute(motion, 4)));
  let material = new MeshBasicMaterial({ color: new Color(0.2, 0.21, 0.23), side: DoubleSide, fog: !1 });
  ((material.onBeforeCompile = (u) => {
    ((u.uniforms.uTime = time),
      (u.vertexShader =
        `attribute vec4 aOrbit;
attribute vec4 aPar;
uniform float uTime;
` +
        u.vertexShader.replace(
          '#include <begin_vertex>',
          `
      float ga = aPar.y + uTime * aPar.x;
      float gdir = sign(aPar.x);
      vec3 gfw = vec3(-sin(ga), 0.0, cos(ga)) * gdir;
      vec3 grt = vec3(gfw.z, 0.0, -gfw.x);
      vec3 gl = position + vec3(0.0, 60.0, 0.0);
      float glide = smoothstep(-0.2, 0.5, sin(uTime * 0.31 + aPar.y * 3.0));
      float gflap = sin(uTime * aPar.z + aPar.y * 7.0) * mix(0.12, 0.55, glide) + 0.18;
      gl.y += aPar.w * gflap * abs(gl.z);
      gl.z *= mix(1.0, 0.86, aPar.w * abs(gflap));
      vec3 gc = aOrbit.xyz + vec3(cos(ga), 0.0, sin(ga)) * aOrbit.w + vec3(0.0, sin(ga * 0.7 + aPar.y) * 2.2 + sin(uTime * 0.23 + aPar.y) * 1.5, 0.0);
      vec3 transformed = gc + gfw * gl.x + grt * gl.z + vec3(0.0, gl.y - 0.3 * gdir * gl.z, 0.0);`,
        )));
  }),
    (material.customProgramCacheKey = () => 'harbor-gulls'));
  let mesh = new Mesh(geometry, material);
  return ((mesh.frustumCulled = !1), (mesh.castShadow = !1), (mesh.receiveShadow = !1), (mesh.name = 'gulls'), mesh);
}

// Assemble the moving elements before allocating the shared lamp geometry.
// This also fixes the order of the collision primitives in the navigation grid.
export async function harborBackdrop(G, port) {
  validatePort(port);
  const root = new Group();
  root.name = 'backdrop';
  const lights = lampBatch(),
    boatBase = new Vector3(...port.launch.position);
  const boat = makeLaunch(G, lights);
  boat.root.position.copy(boatBase);
  boat.root.rotation.y = -Math.PI / 2;
  root.add(boat.root);
  const lines = new GeometryBatch(),
    rope = G.mats.get('rope');
  lines.add(rope, pipeSegments(sag(point(3.2, 0.95, 0.05), point(4.6, 2.12, 2.3), 0.22, 7), 0.016, 5));
  lines.add(rope, pipeSegments(sag(point(-3.25, 0.82, 0.95), point(-4.6, 2.12, 2.3), 0.2, 7), 0.016, 5));
  boat.root.add(lines.build({ cast: false, recv: false }));
  const crane = makeCrane(G, lights, {craneId:port.craneId});
  root.add(crane.root);
  const ship = makeShip(G, lights, port.shipName);
  root.add(ship.root);
  const skyline = makeSkyline(G, lights, port);
  root.add(skyline.root);
  const gulls = makeGulls(lights.uTime, port.gulls);
  root.add(gulls);
  const lamps = lights.build();
  if (lamps) {
    lamps.name = 'backdrop-lamps';
    lamps.frustumCulled = false;
    root.add(lamps);
  }
  G.scene.add(root);
  const colliders = [];
  function solid({ min, max, noNav }, surface) {
    colliders.push(G.physics.addBox(min, max, { surface, tag: 'backdrop', noNav: !!noNav }));
  }
  for (const b of crane.colliders) solid(b, 'metal');
  for (const b of ship.colliders) solid(b, 'metal');
  const { bounds } = port.launch;
  solid({ min: bounds.slice(0, 3), max: bounds.slice(3) }, 'rubber');
  let tris = 0,
    drawCalls = 0,
    time = 0;
  root.traverse((obj) => {
    if (!obj.isMesh) return;
    drawCalls++;
    const geo = obj.geometry;
    tris += (geo.index ? geo.index.count : geo.attributes.position.count) / 3;
  });
  function update(dt) {
    time += dt;
    lights.uTime.value = time;
    crane.spreader.rotation.x = 0.012 * Math.sin(time * 0.52) + 0.004 * Math.sin(time * 1.31 + 1);
    crane.spreader.rotation.z = 0.009 * Math.sin(time * 0.41 + 1.1);
    ship.radar.rotation.y = time * 1.9;
    boat.root.position.y = boatBase.y + (0.05 * Math.sin(time * 1.15) + 0.025 * Math.sin(time * 2.3 + 1.3));
    boat.hullGrp.rotation.x = 0.05 * Math.sin(time * 0.9 + 0.4) + 0.016 * Math.sin(time * 2.1);
    boat.hullGrp.rotation.z = 0.02 * Math.sin(time * 1.3 + 2);
  }
  update(0);
  return {
    update,
    root,
    boat: boat.root,
    crane: crane.root,
    ship: ship.root,
    skyline: skyline.root,
    gulls,
    lamps,
    colliders,
    spreader: crane.spreader,
    boatBase,
    extractionPoint: new Vector3(...port.launch.exit),
    shipName: port.shipName,
    craneId: port.craneId,
    stats: { tris: Math.round(tris), drawCalls },
  };
}
