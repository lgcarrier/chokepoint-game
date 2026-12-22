// Combat simulation. Only the lenses, warning lights and search beams use
// geometry. Directional, animated sprite sheets draw the robots themselves.
import { il, sa, Wi, ot } from './world.js';
import {
  Vector3 as W,
  Quaternion as Lt,
  Matrix4 as Ye,
  Group as wt,
  MeshBasicMaterial as Nn,
  DoubleSide as Sn,
  ShaderMaterial as zn,
  Color as Ve,
  AdditiveBlending as hr,
  CylinderGeometry as Ys,
  InstancedMesh as Sr,
  DynamicDrawUsage as bo,
  BufferAttribute as et,
  Bone as Fa,
  SkinnedMesh as ka,
  Skeleton as k0,
  Sphere as Dn,
  Box3 as $n,
  SphereGeometry as ls,
  RingGeometry as O0,
  ConeGeometry as Ua,
} from '../vendor/three/three.module.min.js';
const place = (g, x, y, z) => g.clone().translate(x, y, z),
  lightTube = (r, b, h, n) =>
    ot(r, b, h, n)
      .clone()
      .rotateX(Math.PI / 2),
  ft = Wi,
  lightBulb = (r, w, h, x = 1, y = 1, z = 1) => new ls(r, w, h).scale(x, y, z),
  va = Math.PI / 2;
// Shared bones carry the light effects and locate muzzle, sensor and
// damage volumes. The surface artwork is handled by sprites/robots.js.
var LightRig = class {
  constructor() {
    ((this.bones = []), (this.index = {}), (this.slots = {}), (this.order = []));
  }
  bone(e, t, n = 0, s = 0, o = 0) {
    let r = t ? this.bones[this.index[t]] : null;
    if (t && !r) throw new Error('rig: unknown parent bone ' + t);
    let a = {
      name: e,
      parent: r ? r.i : -1,
      local: [n, s, o],
      world: [n + (r ? r.world[0] : 0), s + (r ? r.world[1] : 0), o + (r ? r.world[2] : 0)],
      i: this.bones.length,
    };
    return ((this.index[e] = a.i), this.bones.push(a), a);
  }
  add(e, t, n, s = [1, 1, 1], o = !0) {
    let r = this.bones[this.index[t]];
    if (!r) throw new Error('rig: unknown bone ' + t);
    let a = n;
    a.attributes.normal || a.computeVertexNormals();
    for (let p of Object.keys(a.attributes)) p !== 'position' && p !== 'normal' && p !== 'uv' && a.deleteAttribute(p);
    let l = a.attributes.position.count;
    (a.attributes.uv || a.setAttribute('uv', new et(new Float32Array(l * 2), 2)),
      a.translate(r.world[0], r.world[1], r.world[2]));
    let c = new Float32Array(l * 3),
      u = new Uint16Array(l * 4),
      h = new Float32Array(l * 4),
      f = a.attributes.normal;
    for (let p = 0; p < l; p++) {
      let d = o ? 0.74 + 0.26 * (f.getY(p) * 0.5 + 0.5) : 1;
      ((c[p * 3] = s[0] * d), (c[p * 3 + 1] = s[1] * d), (c[p * 3 + 2] = s[2] * d), (u[p * 4] = r.i), (h[p * 4] = 1));
    }
    return (
      a.setAttribute('color', new et(c, 3)),
      a.setAttribute('skinIndex', new et(u, 4)),
      a.setAttribute('skinWeight', new et(h, 4)),
      this.slots[e] || ((this.slots[e] = []), this.order.push(e)),
      this.slots[e].push(a),
      this
    );
  }
  build(e) {
    let t = (e || this.order).filter((o) => this.slots[o] && this.slots[o].length),
      n = t.map((o) => {
        let r = this.slots[o],
          l = r.some((u) => !u.index) ? r.map((u) => (u.index ? u.toNonIndexed() : u)) : r,
          c = sa(l, !1);
        return c.index ? c.toNonIndexed() : c;
      }),
      s = sa(n, !0);
    return (
      s.computeBoundingSphere(),
      s.computeBoundingBox(),
      { geometry: s, slots: t, bones: this.bones, tris: s.attributes.position.count / 3 }
    );
  }
};
function createLightRig(
  def,
  materials,
  { castShadow: t = !0, receiveShadow: n = !0, radius: s = 1.5, center: o = [0, 0.5, 0], extra: r = null } = {},
) {
  let bones = def.bones.map((p) => {
    let d = new Fa();
    return ((d.name = p.name), d.position.set(p.local[0], p.local[1], p.local[2]), d);
  });
  def.bones.forEach((p, d) => {
    p.parent >= 0 && bones[p.parent].add(bones[d]);
  });
  let group = new wt(),
    mesh = new ka(
      def.geometry,
      def.slots.map((p) => materials[p]),
    );
  ((mesh.castShadow = t),
    (mesh.receiveShadow = n),
    group.add(mesh),
    def.bones.forEach((p, d) => {
      p.parent < 0 && mesh.add(bones[d]);
    }),
    group.updateMatrixWorld(!0));
  let skeleton = new k0(bones);
  (mesh.bind(skeleton),
    (mesh.boundingSphere = new Dn(new W(o[0], o[1], o[2]), s)),
    (mesh.boundingBox = new $n(new W(o[0] - s, o[1] - s, o[2] - s), new W(o[0] + s, o[1] + s, o[2] + s))));
  let names = {};
  bones.forEach((p) => {
    names[p.name] = p;
  });
  let rig = { group: group, mesh: mesh, bones: names, skeleton: skeleton, extraMesh: null };
  if (r) {
    let p = new ka(
      r.def.geometry,
      r.def.slots.map((d) => materials[d]),
    );
    ((p.castShadow = !1),
      (p.receiveShadow = !1),
      (p.renderOrder = 5),
      group.add(p),
      p.updateMatrixWorld(!0),
      p.bind(skeleton, mesh.bindMatrix),
      (p.boundingSphere = new Dn(new W(o[0], o[1], o[2]), r.radius || s)),
      (p.boundingBox = new $n().setFromCenterAndSize(
        p.boundingSphere.center,
        new W(1, 1, 1).multiplyScalar(2 * (r.radius || s)),
      )),
      (rig.extraMesh = p));
  }
  return rig;
}
function solveFoot(angles, footX, footY, footZ, side, offset, thigh, shin) {
  let l = footX * footX + footY * footY,
    c = Math.sqrt(Math.max(l - offset * offset, 1e-6));
  ((angles.abd = Math.atan2(footY, footX) - Math.atan2(-c, side * offset)),
    angles.abd > Math.PI ? (angles.abd -= 2 * Math.PI) : angles.abd < -Math.PI && (angles.abd += 2 * Math.PI));
  let reach = Math.hypot(c, footZ),
    h = (thigh + shin) * 0.995,
    f = Math.abs(thigh - shin) + 0.03;
  ((angles.reach = reach / (thigh + shin)), reach > h ? (reach = h) : reach < f && (reach = f));
  let p = Math.atan2(footZ, c),
    d = (thigh * thigh + reach * reach - shin * shin) / (2 * thigh * reach),
    v = (thigh * thigh + shin * shin - reach * reach) / (2 * thigh * shin),
    g = Math.acos(d < -1 ? -1 : d > 1 ? 1 : d),
    x = Math.acos(v < -1 ? -1 : v > 1 ? 1 : v);
  return ((angles.hip = g - p), (angles.knee = -(Math.PI - x)), angles);
}
const houndConfig = {
  stand: 0.72,
  L1: 0.4,
  L2: 0.42,
  l0: 0.075,
  hipX: 0.165,
  hipY: -0.01,
  hipZ: 0.4,
  footX: 0.275,
  footZ: [0.37, 0.37, -0.42, -0.42],
  legs: ['FL', 'FR', 'RL', 'RR'],
  side: [1, -1, 1, -1],
  fore: [1, 1, -1, -1],
  muzzle: [0, 0, 0.43],
  eye: [0, 0, 0.14],
  footR: 0.046,
};
var droneConfig = {
  rotors: [
    [0.33, 0.035, 0.3],
    [-0.33, 0.035, 0.3],
    [0.33, 0.035, -0.3],
    [-0.33, 0.035, -0.3],
  ],
  gimbal: [0, -0.095, 0.275],
  ball: [0, -0.072, 0],
  gun: [0, -0.085, -0.1],
  muzzle: [0, -0.032, 0.27],
  lamp: [0, -0.066, 0.025],
};
function houndLights() {
  let config = houndConfig,
    rig = new LightRig();
  (rig.bone('root', null, 0, 0, 0),
    rig.bone('body', 'root', 0, config.stand, 0),
    rig.bone('neck', 'body', 0, 0.06, 0.49),
    rig.bone('head', 'neck', 0, 0.13, 0.12),
    rig.bone('turret', 'body', 0, 0.152, -0.03),
    rig.bone('gun', 'turret', 0, 0.095, 0.02),
    rig.bone('antenna', 'body', -0.105, 0.15, -0.46),
    rig.bone('beacon', 'body', 0.105, 0.2, -0.455));
  for (let n = 0; n < 4; n++) {
    let s = config.legs[n],
      o = config.side[n];
    (rig.bone('abd' + s, 'body', o * config.hipX, config.hipY, config.fore[n] * config.hipZ),
      rig.bone('thigh' + s, 'abd' + s, o * config.l0, 0, 0),
      rig.bone('shin' + s, 'thigh' + s, 0, -config.L1, 0));
  }
  for (const x of [-0.115, 0.115])
    rig.add('glow', 'body', place(lightTube(0.015, 0.015, 0.004, 10), x, 0.012, 0.556), [6.5, 4.6, 2.2], false);
  rig.add('glow', 'body', place(ft(0.13, 0.012, 0.004, 0.001), 0, 0.03, -0.531), [5, 0.3, 0.1], false);
  rig.add('lens', 'head', place(ft(0.128, 0.024, 0.006, 0.002), 0, 0.006, 0.1345), [1, 1, 1], false);
  rig.add('glow', 'gun', place(lightTube(0.011, 0.011, 0.003, 8), -0.03, 0.06, 0.049), [1.6, 0.12, 0.05], false);
  rig.add('glow', 'beacon', place(lightBulb(0.02, 10, 6, 1, 1.25, 1), 0, 0.012, 0), [14, 5.5, 0.5], false);
  return rig.build(['glow', 'lens']);
}
function droneLights() {
  let config = droneConfig,
    rig = new LightRig(),
    beam = new LightRig(),
    bone = (l, c, u, h, f) => {
      (rig.bone(l, c, u, h, f), beam.bone(l, c, u, h, f));
    };
  (bone('root', null, 0, 0, 0), bone('body', 'root', 0, 0, 0));
  for (let l = 0; l < 4; l++) bone('rotor' + l, 'body', config.rotors[l][0], config.rotors[l][1], config.rotors[l][2]);
  (bone('gimbalYaw', 'body', config.gimbal[0], config.gimbal[1], config.gimbal[2]),
    bone('ball', 'gimbalYaw', config.ball[0], config.ball[1], config.ball[2]),
    bone('lamp', 'ball', config.lamp[0], config.lamp[1], config.lamp[2]),
    bone('gun', 'body', config.gun[0], config.gun[1], config.gun[2]),
    bone('strobeG', 'body', 0, 0, 0),
    bone('strobeR', 'body', 0, 0, 0),
    bone('strobeW', 'body', 0, 0, 0));
  const lamp = (bone, geo, color) => rig.add('glow', bone, geo, color, false);
  lamp('body', place(ft(0.05, 0.006, 0.003, 0.001), 0, 0, -0.321), [0.3, 1.6, 0.4]);
  for (const [x, y, z] of config.rotors)
    beam.add('disc', 'body', place(new O0(0.03, 0.168, 24, 1).rotateX(-va), x, y + 0.008, z), [1, 1, 1], false);
  for (const z of [0.3, -0.3]) lamp('strobeR', place(lightBulb(0.012, 8, 6), 0.33 + 0.215, 0.035, z), [10, 0.4, 0.2]);
  for (const z of [0.3, -0.3]) lamp('strobeG', place(lightBulb(0.012, 8, 6), -0.33 - 0.215, 0.035, z), [0.3, 9, 1]);
  lamp('strobeW', place(lightBulb(0.011, 8, 6), 0, 0.05, -0.325), [9, 9, 9]);
  rig.add('lens', 'ball', place(lightTube(0.025, 0.025, 0.004, 14), 0, 0.004, 0.0645), [1, 1, 1], false);
  lamp('lamp', place(lightTube(0.016, 0.016, 0.003, 10), 0, 0, 0.001), [11, 9.8, 7.6]);
  beam.add('cone', 'lamp', new Ua(1.25, 9, 20, 6, true).translate(0, -9 / 2, 0).rotateX(-va), [1, 1, 1], false);
  const lights = rig.build(['glow', 'lens']);
  lights.extra = beam.build(['disc', 'cone']);
  return lights;
}
var segmentA = new W(),
  segmentB = new W(),
  segmentDelta = new W();
function segmentDistanceSquared(start, end, base, top) {
  (segmentA.copy(end).sub(start), segmentB.copy(top).sub(base), segmentDelta.copy(start).sub(base));
  let s = segmentA.dot(segmentA),
    o = segmentB.dot(segmentB),
    r = segmentB.dot(segmentDelta),
    alongA,
    alongB;
  if (s <= 1e-9 && o <= 1e-9) return segmentDelta.dot(segmentDelta);
  if (s <= 1e-9) ((alongA = 0), (alongB = Math.min(1, Math.max(0, r / o))));
  else {
    let f = segmentA.dot(segmentDelta);
    if (o <= 1e-9) ((alongB = 0), (alongA = Math.min(1, Math.max(0, -f / s))));
    else {
      let p = segmentA.dot(segmentB),
        d = s * o - p * p;
      ((alongA = d > 1e-9 ? Math.min(1, Math.max(0, (p * r - f * o) / d)) : 0),
        (alongB = (p * alongA + r) / o),
        alongB < 0
          ? ((alongB = 0), (alongA = Math.min(1, Math.max(0, -f / s))))
          : alongB > 1 && ((alongB = 1), (alongA = Math.min(1, Math.max(0, (p - f) / s)))));
    }
  }
  let c = segmentDelta.x + segmentA.x * alongA - segmentB.x * alongB,
    u = segmentDelta.y + segmentA.y * alongA - segmentB.y * alongB,
    h = segmentDelta.z + segmentA.z * alongA - segmentB.z * alongB;
  return c * c + u * u + h * h;
}
var droneTuning = {
    hp: 45,
    boltDamage: 7,
    boltSpeed: 70,
    burst: 3,
    burstGap: 0.12,
    telegraph: 0.55,
    cooldown: [1.9, 3.3],
    rangeMin: 12,
    rangeMax: 25,
    altMin: 4,
    altMax: 8,
    maxSpeed: 8,
    patrolSpeed: 3,
    accel: 11,
    spreadFar: 0.065,
    spreadNear: 0.018,
    fireRange: 42,
    explodeRadius: 3,
    explodeDamage: 30,
  },
  droneRules = droneTuning,
  $o = new W(),
  iz = new W(),
  Bs = new W(),
  Co = new W(),
  sz = new W(),
  ou = new W(),
  up = new W(0, 1, 0),
  down = new W(0, -1, 0),
  dronePatrolColor = [8, 4, 0.7],
  droneAlertColor = [14, 1, 0.35],
  droneYawDelta = (i, e) => {
    let t = (i - e) % (Math.PI * 2);
    return (t > Math.PI ? (t -= Math.PI * 2) : t < -Math.PI && (t += Math.PI * 2), t);
  },
  clampFlight = (i, e, t) => (i < e ? e : i > t ? t : i);
function createDrone(context, lights, materials, index) {
  let game = context.G,
    random = context.rng,
    lens = materials.lensBase.clone(),
    rig = createLightRig(
      lights,
      { glow: materials.glow, lens: lens, disc: materials.disc, cone: materials.cone },
      { radius: 0.9, center: [0, 0, 0], extra: { def: lights.extra, radius: 10 } },
    ),
    bones = rig.bones;
  ((rig.group.rotation.order = 'YXZ'), (rig.group.visible = !1));
  let drone = {
    id: 0,
    type: 'gull',
    pos: rig.group.position,
    alive: !1,
    hp: droneRules.hp,
    active: !1,
    rig: rig,
    lens: lens,
    vel: new W(),
    yaw: 0,
    pitch: 0,
    roll: 0,
    home: new W(),
    lastKnown: new W(),
    sensor: new W(),
    fwd: new W(0, 0, 1),
    muzzle: new W(),
    mode: 'patrol',
    los: !1,
    seeT: 0,
    noSeeT: 0,
    senseT: 0,
    exposure: 0,
    modeT: 0,
    passive: !1,
    hasToken: !1,
    orbitA: 0,
    orbitDir: 1,
    orbitR: 16,
    alt: 6,
    hoverY: 0,
    phase: 0,
    ceil: 1e9,
    ceilT: 0,
    flipT: 0,
    avoid: new W(),
    atk: 'idle',
    atkT: 0,
    cool: 1,
    shots: 0,
    smokeT: 0,
    feeler: 0,
    strobeT: 0,
    flare: 0,
    lensC: [dronePatrolColor[0], dronePatrolColor[1], dronePatrolColor[2]],
    dieT: 0,
    spin: 0,
    lostRotor: 0,
    gy: 0,
    gp: 0,
    loop: null,
    sweep: 0,
    thr: 1,
    damage(y, b, m, A) {
      return drone.alive
        ? ((drone.hp -= y),
          game.events.emit('enemy:hit', { enemy: drone, point: b, part: A || 'body' }),
          m &&
            (drone.vel.addScaledVector(m, Math.min(3, y * 0.09)),
            (drone.roll += (random() - 0.5) * 0.5),
            (drone.pitch += (random() - 0.5) * 0.4)),
          context.provoke(drone),
          drone.hp <= 0 ? (destroy(m), !0) : !1)
        : !1;
    },
    _activate(y, b = {}) {
      ((drone.active = !0),
        (drone.alive = !0),
        (drone.hp = droneRules.hp),
        (drone.passive = !!b.passive),
        drone.pos.copy(y),
        drone.home.copy(y),
        drone.vel.set(0, 0, 0),
        (drone.yaw = b.yaw ?? random() * 6.283),
        (drone.pitch = drone.roll = 0),
        (drone.mode = b.state === 'alert' ? 'investigate' : 'patrol'),
        (drone.modeT = 8),
        drone.lastKnown.copy(b.target || (game.player ? game.player.pos : y)),
        (drone.los = !1),
        (drone.seeT = drone.noSeeT = 0),
        (drone.exposure = 0),
        (drone.senseT = random() * 0.2),
        (drone.hasToken = !1),
        (drone.orbitDir = random() < 0.5 ? 1 : -1),
        (drone.orbitR = droneRules.rangeMin + 2 + random() * (droneRules.rangeMax - droneRules.rangeMin - 5)),
        (drone.alt = b.hover ?? droneRules.altMin + 0.8 + random() * (droneRules.altMax - droneRules.altMin - 1.6)),
        (drone.hoverFixed = b.hover != null),
        (drone.patrolR = b.patrolRadius ?? 4 + random() * 5),
        (drone.phase = random() * 6.283),
        (drone.orbitA = random() * 6.283),
        (drone.ceil = 1e9),
        (drone.flipT = 3 + random() * 4),
        (drone.atk = 'idle'),
        (drone.cool = 1 + random() * 1.5),
        (drone.dieT = 0),
        (drone.spin = 0),
        (drone.lostRotor = -1),
        (drone.flare = 0),
        (drone.thr = 1));
      for (let m = 0; m < 4; m++) bones['rotor' + m].scale.setScalar(1);
      if (
        (bones.lamp.scale.setScalar(1),
        bones.body.rotation.set(0, 0, 0),
        (rig.group.visible = !0),
        rig.group.rotation.set(0, drone.yaw, 0),
        game.audio && game.audio.loop && !drone.loop)
      )
        try {
          drone.loop = game.audio.loop('gull_rotor', { pos: drone.pos, gain: 0.5 });
        } catch {
          drone.loop = null;
        }
    },
    _deactivate() {
      if (
        ((drone.active = !1), (drone.alive = !1), (rig.group.visible = !1), context.releaseToken(drone), drone.loop)
      ) {
        try {
          drone.loop.stop();
        } catch {}
        drone.loop = null;
      }
    },
    _raycast(y, b, m, A) {
      let E = y.x - drone.pos.x,
        w = (y.y - drone.pos.y + 0.03) * 2.3,
        S = y.z - drone.pos.z,
        z = b.x,
        H = b.y * 2.3,
        O = b.z,
        q = z * z + H * H + O * O,
        U = E * z + w * H + S * O,
        T = E * E + w * w + S * S - 0.5 * 0.5,
        D = U * U - q * T;
      if (D < 0) return !1;
      let C = (-U - Math.sqrt(D)) / q;
      return C < 0 || C > m || C >= A.dist
        ? !1
        : ((A.dist = C),
          (A.part = 'body'),
          (A.enemy = drone),
          A.point.copy(y).addScaledVector(b, C),
          A.normal.copy(A.point).sub(drone.pos),
          (A.normal.y *= 2.3),
          A.normal.normalize(),
          !0);
    },
    _update(y) {
      drone.alive ? updateFlight(y) : updateWreck(y);
    },
  };
  function destroy(y) {
    ((drone.alive = !1),
      context.releaseToken(drone),
      (drone.dieT = 0),
      (drone.lostRotor = Math.floor(random() * 4)),
      bones['rotor' + drone.lostRotor].scale.setScalar(1e-4),
      $o
        .set(droneConfig.rotors[drone.lostRotor][0], 0.05, droneConfig.rotors[drone.lostRotor][2])
        .applyAxisAngle(up, drone.yaw)
        .add(drone.pos),
      game.fx.sparks($o, up, 14),
      game.fx.debris($o, { count: 3 }),
      game.fx.smoke($o, { size: 0.5, life: 1 }),
      (drone.spin = (random() < 0.5 ? -1 : 1) * (5 + random() * 3)),
      (drone.vel.y += 1.5),
      y && drone.vel.addScaledVector(y, 2.5),
      bones.lamp.scale.setScalar(1e-4),
      bones.strobeG.scale.setScalar(1e-4),
      bones.strobeR.scale.setScalar(1e-4),
      bones.strobeW.scale.setScalar(1e-4),
      lens.color.setRGB(0.3, 0.05, 0.02),
      game.events.emit('enemy:killed', { enemy: drone, pos: drone.pos, type: 'gull' }));
  }
  function updateWreck(y) {
    ((drone.dieT += y),
      (drone.vel.y -= 9.5 * y),
      (drone.vel.x *= 1 - 0.4 * y),
      (drone.vel.z *= 1 - 0.4 * y),
      (drone.spin += Math.sign(drone.spin) * 7 * y),
      (drone.yaw += drone.spin * y),
      (drone.roll += drone.spin * 0.35 * y),
      (drone.pitch += 0.9 * y));
    let b = drone.vel.length(),
      m = b * y,
      A = drone.dieT > 5 || drone.pos.y < -3;
    if (!A && b > 0.01) {
      Bs.copy(drone.vel).multiplyScalar(1 / b);
      let _ = game.physics.raycast(drone.pos, Bs, m + 0.3);
      _ && (drone.pos.copy(_.point).addScaledVector(_.normal, 0.2), (A = !0));
    }
    (A || drone.pos.addScaledVector(drone.vel, y), rig.group.rotation.set(drone.pitch, drone.yaw, drone.roll));
    for (let _ = 0; _ < 4; _++)
      _ !== drone.lostRotor &&
        (bones['rotor' + _].rotation.y += (_ % 3 === 0 ? 1 : -1) * 30 * Math.max(0.2, 1 - drone.dieT * 0.5) * y);
    ((drone.smokeT -= y),
      drone.smokeT <= 0 &&
        ((drone.smokeT = 0.045),
        game.fx.smoke(drone.pos, { size: 0.45, life: 1.3, color: 1381914, rise: 0.6 }),
        random() < 0.5 &&
          ($o.set(random() - 0.5, random(), random() - 0.5).normalize(), game.fx.sparks(drone.pos, $o, 3))),
      drone.loop &&
        (drone.loop.setPos(drone.pos),
        drone.loop.setPitch(Math.max(0.4, 1.25 - drone.dieT * 0.4)),
        drone.loop.setGain(0.5)),
      A &&
        (game.fx.explosion(drone.pos, 1.2),
        game.combat &&
          game.combat.explode &&
          game.combat.explode(drone.pos, droneRules.explodeRadius, droneRules.explodeDamage, 'enemy'),
        context.retire(drone)));
  }
  function updateFlight(y) {
    let b = game.player,
      m = context.t;
    (drone.fwd.set(Math.sin(drone.yaw), 0, Math.cos(drone.yaw)),
      drone.sensor.set(0, -0.17, 0.27).applyAxisAngle(up, drone.yaw).add(drone.pos),
      context.think(drone, y, 0.4));
    let A = drone.mode === 'engage',
      _ = drone.hp < droneRules.hp * 0.5,
      M = droneRules.patrolSpeed,
      E,
      w,
      S;
    if (A && b) {
      M = droneRules.maxSpeed;
      let P = drone.atk !== 'idle';
      ((drone.flipT -= y),
        drone.flipT <= 0 &&
          ((drone.flipT = 3 + random() * 5),
          random() < 0.6 && (drone.orbitDir = -drone.orbitDir),
          (drone.orbitR = clampFlight(
            drone.orbitR + (random() - 0.5) * 6,
            droneRules.rangeMin + 1,
            droneRules.rangeMax - 2,
          ))),
        drone.noSeeT > 1.5
          ? ((E = drone.lastKnown.x),
            (S = drone.lastKnown.z),
            (w = drone.lastKnown.y + drone.alt + 1),
            (drone.orbitA = Math.atan2(drone.pos.z - drone.lastKnown.z, drone.pos.x - drone.lastKnown.x)))
          : ((drone.orbitA += ((drone.orbitDir * (P ? 0.9 : 3.6)) / drone.orbitR) * y),
            (E = b.pos.x + Math.cos(drone.orbitA) * drone.orbitR),
            (S = b.pos.z + Math.sin(drone.orbitA) * drone.orbitR),
            (w = b.pos.y + drone.alt)));
    } else
      drone.mode === 'investigate' || drone.mode === 'search'
        ? ((M = 5.5),
          (drone.orbitA += 0.5 * y),
          (E = drone.lastKnown.x + Math.cos(drone.orbitA) * 4.5),
          (S = drone.lastKnown.z + Math.sin(drone.orbitA) * 4.5),
          (w = drone.lastKnown.y + Math.min(drone.alt, 5.5)))
        : ((drone.orbitA += 0.28 * y * drone.orbitDir),
          (E = drone.home.x + Math.cos(drone.orbitA) * drone.patrolR),
          (S = drone.home.z + Math.sin(drone.orbitA) * drone.patrolR),
          (w = drone.hoverFixed ? drone.alt : drone.home.y));
    (w > drone.ceil && (w = drone.ceil),
      !drone.hoverFixed && w < 2.2 && (w = 2.2),
      Co.set(
        (E - drone.pos.x) * 2.2 - drone.vel.x * 2.4,
        (w - drone.pos.y) * 5 - drone.vel.y * 3.6,
        (S - drone.pos.z) * 2.2 - drone.vel.z * 2.4,
      ),
      (drone.feeler = (drone.feeler + 1) % 3));
    let z = Math.hypot(drone.vel.x, drone.vel.z);
    if (drone.feeler === 0 && z > 0.6) {
      Bs.set(drone.vel.x / z, 0, drone.vel.z / z);
      let P = 2.2 + z * 0.5,
        V = game.physics.raycast(drone.pos, Bs, P);
      if (V) {
        let Y = 1 - V.dist / P;
        (drone.avoid.copy(V.normal).multiplyScalar(26 * Y),
          (drone.avoid.y += 9 * Y),
          Y > 0.5 && ((drone.orbitDir = -drone.orbitDir), (drone.flipT = 2.5)));
      }
    } else if (drone.feeler === 1) {
      let P = game.physics.raycast(drone.pos, down, 2.4);
      P && !drone.hoverFixed && (drone.avoid.y += (2.4 - P.dist) * 10);
    } else if (drone.feeler === 2 && ((drone.ceilT -= y * 3), drone.ceilT <= 0)) {
      drone.ceilT = 0.35;
      let P = game.physics.raycast(drone.pos, up, 4);
      drone.ceil = P ? drone.pos.y + P.dist - 1.3 : 1e9;
    }
    (Co.add(drone.avoid),
      drone.avoid.multiplyScalar(Math.exp(-6 * y)),
      _ &&
        ((Co.x += Math.sin(m * 7.3 + drone.phase) * 5),
        (Co.z += Math.cos(m * 6.1 + drone.phase) * 5),
        (Co.y += Math.sin(m * 9.7) * 3)));
    let H = Co.length();
    (H > droneRules.accel && Co.multiplyScalar(droneRules.accel / H), drone.vel.addScaledVector(Co, y));
    let O = drone.vel.length();
    O > M && (drone.vel.multiplyScalar(M / O), (O = M));
    for (let P = 0; P < 3; P++) {
      let V = P === 0 ? drone.vel.x : P === 1 ? drone.vel.y : drone.vel.z;
      if (Math.abs(V) < 0.02) continue;
      let Y = V > 0 ? 1 : -1,
        L = P === 1 ? 0.35 : 0.62;
      Bs.set(P === 0 ? Y : 0, P === 1 ? Y : 0, P === 2 ? Y : 0);
      let Z = game.physics.raycast(drone.pos, Bs, Math.abs(V) * y + L);
      Z &&
        (drone.vel.setComponent(P, -V * 0.25),
        drone.avoid.setComponent(P, drone.avoid.getComponent(P) - Y * 8),
        Z.dist < L && drone.pos.setComponent(P, drone.pos.getComponent(P) - Y * (L - Z.dist)));
    }
    if ((drone.pos.addScaledVector(drone.vel, y), !drone.hoverFixed)) {
      let P = game.physics.groundHeight(drone.pos.x, drone.pos.z, drone.pos.y + 0.5) + 1.1;
      drone.pos.y < P && ((drone.pos.y = P), drone.vel.y < 0 && (drone.vel.y = 0));
    }
    let q = drone.yaw;
    if ((A || drone.mode === 'search' || drone.mode === 'investigate') && b) {
      let P = A && drone.noSeeT < 1.5 ? b.pos : drone.lastKnown;
      q = Math.atan2(P.x - drone.pos.x, P.z - drone.pos.z);
    } else z > 0.4 && (q = Math.atan2(drone.vel.x, drone.vel.z));
    let U = droneYawDelta(q, drone.yaw);
    drone.yaw += clampFlight(U, -3.2 * y, 3.2 * y);
    let T = Math.cos(drone.yaw),
      D = Math.sin(drone.yaw),
      C = Co.x * D + Co.z * T,
      G = Co.x * T - Co.z * D,
      j = clampFlight(C * 0.04, -0.42, 0.42),
      N = clampFlight(-G * 0.04, -0.42, 0.42);
    _ && ((j += Math.sin(m * 11 + drone.phase) * 0.1), (N += Math.cos(m * 8.7 + drone.phase * 2) * 0.13));
    let Q = 1 - Math.exp(-7 * y);
    ((drone.pitch += (j - drone.pitch) * Q),
      (drone.roll += (N - drone.roll) * Q),
      rig.group.rotation.set(drone.pitch, drone.yaw, drone.roll),
      (bones.body.position.y = Math.sin(m * 2.1 + drone.phase) * 0.045 + Math.sin(m * 3.7 + drone.phase * 1.7) * 0.018),
      (drone.thr += (1 + clampFlight(Co.y * 0.03, -0.25, 0.4) + z * 0.02 - drone.thr) * Q));
    let K = 41 * drone.thr * y;
    ((bones.rotor0.rotation.y += K),
      (bones.rotor1.rotation.y -= K * 1.03),
      (bones.rotor2.rotation.y -= K * 0.98),
      (bones.rotor3.rotation.y += K * 1.01));
    let ie = (m * 0.9 + drone.phase * 0.1) % 1,
      F = ie < 0.05 || (ie > 0.13 && ie < 0.18) ? 1 : 1e-4;
    if (
      (bones.strobeR.scale.setScalar(F),
      bones.strobeG.scale.setScalar(F),
      bones.strobeW.scale.setScalar(ie > 0.5 && ie < 0.56 ? 1 : 1e-4),
      A && b)
    )
      ou.set(b.pos.x, b.pos.y + 1.1, b.pos.z);
    else if (drone.mode !== 'patrol')
      ((drone.sweep += y),
        ou.set(
          drone.lastKnown.x + Math.sin(drone.sweep * 0.9) * 3,
          drone.lastKnown.y,
          drone.lastKnown.z + Math.cos(drone.sweep * 0.7) * 3,
        ));
    else {
      drone.sweep += y;
      let P = drone.yaw + Math.sin(drone.sweep * 0.5 + drone.phase) * 0.9;
      ou.set(drone.pos.x + Math.sin(P) * 5, drone.pos.y - (drone.hoverFixed ? 1.6 : 5), drone.pos.z + Math.cos(P) * 5);
    }
    $o.copy(ou).sub(drone.sensor);
    let X = $o.x * T - $o.z * D,
      ne = $o.x * D + $o.z * T,
      re = $o.y,
      $ = Math.atan2(X, ne),
      ue = clampFlight(Math.atan2(-re, Math.hypot(X, ne)), -0.5, 1.5),
      me = 1 - Math.exp(-9 * y);
    ((drone.gy += droneYawDelta($, drone.gy) * me),
      (drone.gp += (ue - drone.gp) * me),
      (bones.gimbalYaw.rotation.y = drone.gy),
      (bones.ball.rotation.x = drone.gp - drone.pitch),
      (bones.gun.rotation.x = clampFlight(drone.gp, -0.2, 1.3) - drone.pitch));
    let ee = A ? droneAlertColor : dronePatrolColor,
      B = 1 + drone.flare * 3.2 + (A ? 0 : Math.sin(m * 3 + drone.phase) * 0.15);
    for (let P = 0; P < 3; P++) drone.lensC[P] += (ee[P] - drone.lensC[P]) * (1 - Math.exp(-8 * y));
    if (
      (lens.color.setRGB(drone.lensC[0] * B, drone.lensC[1] * B, drone.lensC[2] * B),
      (drone.flare = Math.max(0, drone.flare - y * 1.5)),
      drone.muzzle.set(0, -0.12, 0.17).applyAxisAngle(up, drone.yaw).add(drone.pos),
      (drone.cool -= y),
      drone.atk === 'idle')
    )
      A &&
        drone.los &&
        drone.cool <= 0 &&
        b &&
        b.alive &&
        Math.abs(U) < 0.35 &&
        drone.pos.distanceTo(b.pos) < droneRules.fireRange &&
        context.requestToken(drone) &&
        ((drone.atk = 'tele'),
        (drone.atkT = droneRules.telegraph),
        game.events.emit('enemy:telegraph', {
          enemy: drone,
          type: 'gull',
          time: droneRules.telegraph,
          pos: drone.pos,
        }));
    else if (drone.atk === 'tele')
      ((drone.atkT -= y),
        (drone.flare = Math.min(1, drone.flare + y * 4.5)),
        A
          ? drone.atkT <= 0 &&
            ((drone.atk = 'burst'),
            (drone.shots = droneRules.burst),
            (drone.atkT = 0),
            (drone.lead = 0.2 + random() * 0.65))
          : ((drone.atk = 'idle'), context.releaseToken(drone)));
    else if (drone.atk === 'burst' && ((drone.atkT -= y), (drone.flare = 1), drone.atkT <= 0)) {
      if (((drone.atkT = droneRules.burstGap), drone.shots--, b)) {
        let P = drone.muzzle.distanceTo(b.pos),
          V = P / droneRules.boltSpeed;
        (ou.set(b.pos.x + b.vel.x * V * drone.lead, b.pos.y + 1.05, b.pos.z + b.vel.z * V * drone.lead),
          Bs.copy(ou).sub(drone.muzzle).normalize());
        let Y =
          (droneRules.spreadFar + (droneRules.spreadNear - droneRules.spreadFar) * drone.exposure) *
          (1 + context.playerSpeed * 0.45) *
          (_ ? 1.5 : 1);
        ((Bs.x += (random() - 0.5) * 2 * Y),
          (Bs.y += (random() - 0.5) * 2 * Y),
          (Bs.z += (random() - 0.5) * 2 * Y),
          Bs.normalize(),
          context.fireBolt(drone.muzzle, Bs, drone),
          game.fx.muzzleFlash(drone.muzzle, Bs, { scale: 0.55 }),
          game.events.emit('enemy:fire', { enemy: drone, pos: drone.muzzle, dir: Bs, type: 'gull' }),
          drone.vel.addScaledVector(Bs, -0.35));
      }
      drone.shots <= 0 &&
        ((drone.atk = 'idle'),
        (drone.cool = droneRules.cooldown[0] + random() * (droneRules.cooldown[1] - droneRules.cooldown[0])),
        context.releaseToken(drone));
    }
    (_ &&
      ((drone.smokeT -= y),
      drone.smokeT <= 0 &&
        ((drone.smokeT = 0.16),
        game.fx.smoke(drone.pos, { size: 0.3, life: 1.1, color: 2500652, rise: 0.8 }),
        random() < 0.15 && game.fx.sparks(drone.pos, down, 2))),
      drone.loop &&
        (drone.loop.setPos(drone.pos),
        drone.loop.setPitch(0.85 + drone.thr * 0.2 + (_ ? Math.sin(m * 13) * 0.05 : 0))));
  }
  return drone;
}
var houndTuning = {
    hp: 140,
    shotDamage: 5,
    burst: 4,
    burstGap: 0.11,
    telegraph: 0.5,
    cooldown: [1.8, 3],
    runSpeed: 4.5,
    stalkSpeed: 2,
    patrolSpeed: 1.5,
    accel: 7,
    turnRate: 2.5,
    rangeMin: 8,
    rangeMax: 18,
    spreadFar: 0.12,
    spreadNear: 0.045,
    lungeRange: 3,
    lungeDamage: 15,
    lungeCooldown: 3.5,
    lungeSpeed: 9.5,
    replan: 0.6,
    smokeBelow: 0.4,
  },
  houndRules = houndTuning,
  body = houndConfig,
  ps = new W(),
  ru = new W(),
  Po = new W(),
  Io = new W(),
  eM = new W(),
  Vf = new W(),
  vertical = new W(0, 1, 0),
  bm = { abd: 0, hip: 0, knee: 0, reach: 0 },
  houndPatrolColor = [8, 4, 0.7],
  houndAlertColor = [14, 1, 0.35],
  houndYawDelta = (i, e) => {
    let t = (i - e) % (Math.PI * 2);
    return (t > Math.PI ? (t -= Math.PI * 2) : t < -Math.PI && (t += Math.PI * 2), t);
  },
  clampGait = (i, e, t) => (i < e ? e : i > t ? t : i),
  footPairs = [
    [0, 3],
    [1, 2],
  ];
function springStep(spring, target, stiffness, damping, dt) {
  return (
    (spring.v += ((target - spring.x) * stiffness - spring.v * damping) * dt),
    (spring.x += spring.v * dt),
    spring.x
  );
}
function createHound(context, lights, materials, index) {
  let game = context.G,
    random = context.rng,
    lens = materials.lensBase.clone(),
    rig = createLightRig(lights, { glow: materials.glow, lens: lens }, { radius: 1.5, center: [0, 0.6, 0] }),
    bones = rig.bones;
  rig.group.visible = !1;
  let hips = [],
    thighs = [],
    shins = [];
  for (let T = 0; T < 4; T++)
    (hips.push(bones['abd' + body.legs[T]]),
      thighs.push(bones['thigh' + body.legs[T]]),
      shins.push(bones['shin' + body.legs[T]]));
  let feet = [0, 1, 2, 3].map(() => ({ p: new W(), from: new W(), to: new W(), slide: new W() })),
    hound = {
      id: 0,
      type: 'hound',
      pos: rig.group.position,
      alive: !1,
      hp: houndRules.hp,
      active: !1,
      rig: rig,
      lens: lens,
      feet: feet,
      yaw: 0,
      speed: 0,
      yawRate: 0,
      home: new W(),
      lastKnown: new W(),
      goal: new W(),
      firePos: new W(),
      firePlayer: new W(),
      sensor: new W(),
      fwd: new W(0, 0, 1),
      muzzle: new W(),
      headPos: new W(),
      push: new W(),
      mode: 'patrol',
      los: !1,
      seeT: 0,
      noSeeT: 0,
      senseT: 0,
      exposure: 0,
      modeT: 0,
      passive: !1,
      hasToken: !1,
      es: 'move',
      esT: 0,
      cool: 1,
      shots: 0,
      bursts: 0,
      lungeCd: 0,
      path: null,
      wp: 0,
      planT: 0,
      hasGoal: !1,
      waitT: 0,
      moveT: 0,
      stuckT: 0,
      sw: -1,
      swT: 0,
      swDur: 0.2,
      lastPair: 1,
      idleT: 0,
      lift: 0.08,
      sY: { x: 0, v: 0 },
      sP: { x: 0, v: 0 },
      sR: { x: 0, v: 0 },
      sL: { x: 0, v: 0 },
      sA: { x: 0, v: 0 },
      sA2: { x: 0, v: 0 },
      crouch: 0,
      tyaw: 0,
      tpitch: 0,
      hyaw: 0,
      hpitch: 0,
      flare: 0,
      lensC: [houndPatrolColor[0], houndPatrolColor[1], houndPatrolColor[2]],
      smokeT: 0,
      phase: 0,
      scan: 0,
      dieT: 0,
      vy: 0,
      dieRoll: 0,
      diePitch: 0,
      wreck: !1,
      sink: 0,
      loop: null,
      prevSpeed: 0,
      maxSpeed: houndRules.patrolSpeed,
      damage(T, D, C, G) {
        if (!hound.alive) return !1;
        if (((hound.hp -= T), game.events.emit('enemy:hit', { enemy: hound, point: D, part: G || 'body' }), C)) {
          let j = Math.cos(hound.yaw),
            N = Math.sin(hound.yaw),
            Q = Math.min(1.6, T / 28),
            K = C.x * N + C.z * j,
            ie = C.x * j - C.z * N;
          ((hound.sL.v += ie * 1.4 * Q),
            (hound.sR.v += -ie * 3.2 * Q),
            (hound.sP.v += K * 2.4 * Q * (G === 'weak' ? 1.6 : 1)),
            (hound.sY.v -= 0.5 * Q));
        }
        return (context.provoke(hound), hound.hp <= 0 ? (destroy(C), !0) : !1);
      },
      _activate(T, D = {}) {
        ((hound.active = !0),
          (hound.alive = !0),
          (hound.wreck = !1),
          (hound.hp = houndRules.hp),
          (hound.passive = !!D.passive),
          (hound.sink = 0),
          hound.pos.copy(T),
          (hound.pos.y = game.physics.groundHeight(T.x, T.z, T.y + 1)),
          hound.home.copy(hound.pos),
          (hound.yaw = D.yaw ?? random() * 6.283),
          (hound.speed = 0),
          (hound.yawRate = 0),
          hound.push.set(0, 0, 0),
          (hound.mode = D.state === 'alert' ? 'investigate' : 'patrol'),
          (hound.modeT = 10),
          (hound.modeSeen = hound.mode),
          hound.lastKnown.copy(D.target || (game.player ? game.player.pos : T)),
          (hound.los = !1),
          (hound.seeT = hound.noSeeT = 0),
          (hound.exposure = 0),
          (hound.senseT = random() * 0.2),
          (hound.hasToken = !1),
          (hound.patrolR = D.patrolRadius ?? 7),
          (hound.patrolLine = D.patrolLine || null),
          (hound.patrolI = 0),
          (hound.es = 'move'),
          (hound.cool = 0.6 + random()),
          (hound.lungeCd = 0.3),
          (hound.path = null),
          (hound.hasGoal = !1),
          (hound.waitT = random() * 1.5),
          (hound.planT = 0),
          (hound.sw = -1),
          (hound.idleT = 0),
          (hound.crouch = 0),
          (hound.feelT = 0),
          (hound.blocked = !1),
          (hound.flare = 0),
          (hound.phase = random() * 6.283),
          (hound.dieT = 0),
          (hound.tyaw = hound.hyaw = 0),
          (hound.tpitch = hound.hpitch = 0));
        for (let C of [hound.sY, hound.sP, hound.sR, hound.sL, hound.sA, hound.sA2]) ((C.x = 0), (C.v = 0));
        for (let C = 0; C < 4; C++) footTarget(feet[C].p, C, hound.pos.x, hound.pos.z, hound.yaw);
        if (
          (bones.neck.rotation.set(0, 0, 0),
          bones.gun.rotation.set(0, 0, 0),
          (rig.group.visible = !0),
          pose(0.016),
          game.audio && game.audio.loop && !hound.loop)
        )
          try {
            hound.loop = game.audio.loop('hound_servo', { pos: hound.pos, gain: 0 });
          } catch {
            hound.loop = null;
          }
      },
      _deactivate() {
        if (
          ((hound.active = !1),
          (hound.alive = !1),
          (hound.wreck = !1),
          (rig.group.visible = !1),
          context.releaseToken(hound),
          hound.loop)
        ) {
          try {
            hound.loop.stop();
          } catch {}
          hound.loop = null;
        }
      },
      _raycast(T, D, C, G) {
        let j = !1;
        raySphere(T, D, hound.headPos, 0.155, C, G) && ((G.part = 'weak'), (G.enemy = hound), (j = !0));
        let N = Math.cos(hound.yaw),
          Q = Math.sin(hound.yaw),
          K = hound.pos.y + body.stand + hound.sY.x - hound.crouch;
        return (
          ps.set(hound.pos.x - Q * 0.45, K + 0.03, hound.pos.z - N * 0.45),
          ru.set(hound.pos.x + Q * 0.47, K + 0.03, hound.pos.z + N * 0.47),
          rayCapsule(T, D, ps, ru, 0.27, C, G) && ((G.part = 'body'), (G.enemy = hound), (j = !0)),
          (ps.y = ru.y = hound.pos.y + (K - hound.pos.y) * 0.45),
          rayCapsule(T, D, ps, ru, 0.25, C, G) && ((G.part = 'body'), (G.enemy = hound), (j = !0)),
          j
        );
      },
      _update(T) {
        hound.alive ? advance(T) : updateWreck(T);
      },
    };
  function footTarget(T, D, C, G, j) {
    let N = body.side[D] * body.footX,
      Q = body.footZ[D],
      K = Math.cos(j),
      ie = Math.sin(j);
    return (T.set(C + N * K + Q * ie, 0, G - N * ie + Q * K), T);
  }
  function setGoal(T, D) {
    (!D && hound.hasGoal && hound.goal.distanceToSquared(T) < 0.25) ||
      (hound.goal.copy(T), (hound.hasGoal = !0), (hound.planT = 0), (hound.stuckT = 0));
  }
  function planPath() {
    hound.planT = houndRules.replan + random() * 0.15;
    let T = null;
    try {
      T = game.physics.nav.findPath(hound.pos, hound.goal);
    } catch {
      T = null;
    }
    ((hound.path = T && T.length ? T : null),
      (hound.wp = 0),
      hound.path && hound.path.length > 1 && hound.path[0].distanceToSquared(hound.pos) < 0.36 && (hound.wp = 1));
  }
  function followPath(T, D) {
    if (!hound.hasGoal) return ((hound.maxSpeed = 0), !0);
    ((hound.planT -= T), hound.planT <= 0 && planPath());
    let C = hound.goal;
    if (hound.path) {
      for (
        ;
        hound.wp < hound.path.length - 1 &&
        Math.hypot(hound.path[hound.wp].x - hound.pos.x, hound.path[hound.wp].z - hound.pos.z) < 0.55;
      )
        hound.wp++;
      C = hound.path[Math.min(hound.wp, hound.path.length - 1)];
    }
    let G = hound.goal.x - hound.pos.x,
      j = hound.goal.z - hound.pos.z,
      N = Math.hypot(G, j);
    if (N < 0.45) return ((hound.hasGoal = !1), (hound.maxSpeed = 0), !0);
    let Q = C.x - hound.pos.x,
      K = C.z - hound.pos.z;
    hound.wantYaw = Math.atan2(Q, K);
    let ie = Math.abs(houndYawDelta(hound.wantYaw, hound.yaw));
    return ((hound.maxSpeed = ie > 1.1 ? 0 : Math.min(D * (1 - ie * 0.5), 0.4 + N * 2.6)), !1);
  }
  function seekCover() {
    let T = game.player;
    if (!T) return;
    let D = 1 / 0,
      C = T.eye || T.pos,
      G = (Q, K) => {
        let ie = Math.hypot(Q.x - T.pos.x, Q.z - T.pos.z);
        if (
          ie < houndRules.rangeMin ||
          ie > houndRules.rangeMax ||
          (game.physics.nav.isWalkable && !game.physics.nav.isWalkable(Q.x, Q.z, Q.y))
        )
          return;
        let F = Math.hypot(Q.x - hound.pos.x, Q.z - hound.pos.z) * 0.9 + K + random() * 3,
          X = Q.x - T.pos.x,
          ne = Q.z - T.pos.z;
        for (let re of context.list) {
          if (re === hound || !re.alive || re.type !== 'hound' || re.mode !== 'engage') continue;
          let $ = re.es === 'move' ? re.firePos : re.pos,
            ue = $.x - T.pos.x,
            me = $.z - T.pos.z,
            ee = (X * ue + ne * me) / (Math.hypot(X, ne) * Math.hypot(ue, me) + 1e-4);
          (ee > 0.86 && (F += (14 * (ee - 0.86)) / 0.14), Math.hypot(Q.x - $.x, Q.z - $.z) < 3 && (F += 16));
        }
        F >= D ||
          (Vf.set(Q.x, Q.y + 0.95, Q.z),
          game.physics.lineOfSight(Vf, C) || (F += 22),
          F < D && ((D = F), hound.firePos.set(Q.x, Q.y, Q.z)));
      },
      j = game.level && game.level.coverPoints;
    if (j) for (let Q = 0; Q < j.length; Q++) G(j[Q], -2);
    for (let Q = 0; Q < 7; Q++) {
      let K = game.physics.nav.randomPoint(T.pos, houndRules.rangeMax);
      K && G(K, 0);
    }
    let N = Math.atan2(hound.pos.z - T.pos.z, hound.pos.x - T.pos.x);
    for (let Q = 0; Q < 5; Q++) {
      let K = N + (random() - 0.5) * 2.6,
        ie = houndRules.rangeMin + 1 + random() * (houndRules.rangeMax - houndRules.rangeMin - 2);
      (Io.set(T.pos.x + Math.cos(K) * ie, T.pos.y, T.pos.z + Math.sin(K) * ie),
        (Io.y = game.physics.groundHeight(Io.x, Io.z, T.pos.y + 1)),
        G(Io, 1));
    }
    (D === 1 / 0 && hound.firePos.copy(hound.pos),
      hound.firePlayer.copy(T.pos),
      setGoal(hound.firePos, !0),
      (hound.es = 'move'),
      (hound.esT = 0),
      (hound.moveT = 0),
      (hound.bursts = 0));
  }
  function advance(T) {
    let D = game.player,
      C = context.t;
    (hound.fwd.set(Math.sin(hound.yaw), 0, Math.cos(hound.yaw)),
      hound.sensor.copy(hound.headPos),
      context.think(hound, T, 0.55),
      hound.mode !== hound.modeSeen &&
        ((hound.modeSeen = hound.mode),
        (hound.hasGoal = !1),
        (hound.path = null),
        (hound.waitT = 0),
        hound.mode === 'engage'
          ? seekCover()
          : (hound.es === 'tele' || hound.es === 'burst') && (context.releaseToken(hound), (hound.es = 'move'))),
      (hound.wantYaw = hound.yaw),
      (hound.maxSpeed = 0),
      (hound.cool -= T),
      (hound.lungeCd -= T));
    let G = null,
      j = null,
      N = 0,
      Q = !1,
      K = D ? Math.hypot(D.pos.x - hound.pos.x, D.pos.z - hound.pos.z) : 1e9;
    if (hound.mode === 'patrol') {
      if (hound.hasGoal) followPath(T, houndRules.patrolSpeed) && (hound.waitT = 1.5 + random() * 3);
      else if (((hound.waitT -= T), hound.waitT <= 0))
        if (hound.patrolLine)
          ((hound.patrolI = (hound.patrolI + 1) % hound.patrolLine.length),
            setGoal(hound.patrolLine[hound.patrolI], !0));
        else {
          let I = game.physics.nav.randomPoint(hound.home, hound.patrolR);
          I ? setGoal(I, !0) : (hound.waitT = 1);
        }
    } else if (hound.mode === 'investigate' || hound.mode === 'search') {
      j = hound.lastKnown;
      let I = Math.hypot(hound.lastKnown.x - hound.pos.x, hound.lastKnown.z - hound.pos.z);
      I > 2.2
        ? (setGoal(hound.lastKnown), followPath(T, I < 8 ? houndRules.stalkSpeed : houndRules.runSpeed))
        : ((hound.hasGoal = !1),
          (hound.scan += T),
          (hound.wantYaw = hound.yaw + Math.sin(hound.scan * 0.8) * 0.9),
          (j = null));
    } else if (D) {
      ((G = D.pos), (j = D.pos));
      let I = Math.atan2(D.pos.x - hound.pos.x, D.pos.z - hound.pos.z);
      switch (
        ((hound.es === 'move' || hound.es === 'aim' || hound.es === 'cool') &&
          K < houndRules.lungeRange &&
          hound.lungeCd <= 0 &&
          D.alive &&
          ((hound.es = 'wind'),
          (hound.esT = 0.28),
          context.releaseToken(hound),
          game.events.emit('enemy:telegraph', { enemy: hound, type: 'hound', time: 0.28, pos: hound.pos, melee: !0 })),
        hound.es)
      ) {
        case 'move': {
          hound.moveT += T;
          let se = followPath(T, houndRules.runSpeed),
            ae = K > houndRules.rangeMin - 1 && K < houndRules.rangeMax + 2;
          se || (hound.moveT > 1.4 && hound.los && ae && random() < T * 0.7) || hound.moveT > 7
            ? ((hound.es = 'aim'), (hound.esT = 0), (hound.hasGoal = !1))
            : D.pos.distanceToSquared(hound.firePlayer) > 49 && seekCover();
          break;
        }
        case 'aim':
        case 'cool': {
          ((hound.wantYaw = I),
            (hound.esT += T),
            hound.los
              ? K < houndRules.rangeMin - 3 && hound.esT > 0.8
                ? seekCover()
                : hound.cool <= 0 &&
                  D.alive &&
                  Math.abs(houndYawDelta(I - hound.yaw, hound.tyaw)) < 0.14 &&
                  context.requestToken(hound) &&
                  ((hound.es = 'tele'),
                  (hound.esT = houndRules.telegraph),
                  game.events.emit('enemy:telegraph', {
                    enemy: hound,
                    type: 'hound',
                    time: houndRules.telegraph,
                    pos: hound.pos,
                  }))
              : (hound.noSeeT > 1.1 || hound.esT > 3) && seekCover());
          break;
        }
        case 'tele': {
          ((hound.wantYaw = I),
            (hound.esT -= T),
            (hound.flare = Math.min(1, hound.flare + T * 5)),
            (N = 0.05),
            hound.esT <= 0 && ((hound.es = 'burst'), (hound.shots = houndRules.burst), (hound.esT = 0)));
          break;
        }
        case 'burst': {
          ((hound.wantYaw = I),
            (hound.esT -= T),
            (hound.flare = 1),
            (N = 0.05),
            hound.esT <= 0 && ((hound.esT = houndRules.burstGap), hound.shots--, shoot(D)),
            hound.shots <= 0 &&
              (context.releaseToken(hound),
              (hound.cool = houndRules.cooldown[0] + random() * (houndRules.cooldown[1] - houndRules.cooldown[0])),
              hound.bursts++,
              hound.bursts >= 1 + (random() < 0.4 ? 1 : 0) ? seekCover() : ((hound.es = 'cool'), (hound.esT = 0))));
          break;
        }
        case 'wind': {
          ((hound.wantYaw = I),
            (hound.esT -= T),
            (N = 0.16),
            (hound.sP.v += 3 * T),
            hound.esT <= 0 &&
              ((hound.es = 'lunge'), (hound.esT = 0.36), (hound.speed = houndRules.lungeSpeed), (hound.yaw = I)));
          break;
        }
        case 'lunge': {
          ((Q = !0),
            (hound.esT -= T),
            (hound.wantYaw = I),
            (hound.maxSpeed = houndRules.lungeSpeed),
            (hound.speed = houndRules.lungeSpeed),
            K < 1.35 &&
              D.alive &&
              (D.damage(houndRules.lungeDamage, hound.pos),
              game.events.emit('enemy:melee', { enemy: hound, pos: hound.pos }),
              (hound.esT = 0),
              (hound.sP.v -= 4)),
            hound.esT <= 0 &&
              ((hound.es = 'recover'),
              (hound.esT = 0.55),
              (hound.lungeCd = houndRules.lungeCooldown),
              (hound.speed *= 0.3)));
          break;
        }
        case 'recover': {
          ((hound.esT -= T), (hound.wantYaw = I), hound.esT <= 0 && seekCover());
          break;
        }
      }
    }
    let ie = houndYawDelta(hound.wantYaw, hound.yaw),
      F = clampGait(ie * 6, -houndRules.turnRate, houndRules.turnRate) * (Q ? 2 : 1);
    ((hound.yawRate += (F - hound.yawRate) * (1 - Math.exp(-10 * T))), (hound.yaw += hound.yawRate * T));
    let X = hound.maxSpeed > hound.speed ? houndRules.accel : -houndRules.accel * 1.4;
    ((hound.prevSpeed = hound.speed),
      (hound.speed = Q ? hound.speed : clampGait(hound.speed + X * T, 0, Math.max(hound.maxSpeed, 0))),
      !Q && X < 0 && hound.speed < hound.maxSpeed && (hound.speed = hound.maxSpeed));
    let ne = Math.sin(hound.yaw),
      re = Math.cos(hound.yaw);
    for (let I of context.list) {
      if (I === hound || I.type !== 'hound' || !I.active) continue;
      let se = hound.pos.x - I.pos.x,
        ae = hound.pos.z - I.pos.z,
        k = Math.hypot(se, ae);
      if (k < 1.7 && k > 0.001) {
        let ce = ((1.7 - k) * 2.2) / k;
        ((hound.push.x += se * ce * T * 6), (hound.push.z += ae * ce * T * 6));
      }
    }
    if (D && !Q && K < 1.25 && K > 0.001) {
      let I = ((1.25 - K) * 3) / K;
      ((hound.push.x += (hound.pos.x - D.pos.x) * I * T * 6), (hound.push.z += (hound.pos.z - D.pos.z) * I * T * 6));
    }
    hound.push.multiplyScalar(Math.exp(-5 * T));
    let $ = hound.pos.x + (ne * hound.speed + hound.push.x) * T,
      ue = hound.pos.z + (re * hound.speed + hound.push.z) * T,
      me = game.physics.nav;
    if (((hound.feelT -= T), hound.feelT <= 0 && hound.speed > 0.3)) {
      ((hound.feelT = 0.12), Io.set(hound.pos.x, hound.pos.y + 0.55, hound.pos.z), Po.set(ne, 0, re));
      let I = game.physics.raycast(Io, Po, 0.75 + hound.speed * 0.12);
      hound.blocked = !!I;
    } else hound.speed <= 0.3 && (hound.blocked = !1);
    (((me.isWalkable && !me.isWalkable($, ue, hound.pos.y)) ||
      (hound.blocked && !Q) ||
      (hound.blocked && Q && hound.esT < 0.3)) &&
      (hound.blocked
        ? (($ = hound.pos.x + hound.push.x * T),
          (ue = hound.pos.z + hound.push.z * T),
          (hound.yawRate += (hound.phase > 3.14 ? 1 : -1) * 4 * T))
        : me.isWalkable($, hound.pos.z, hound.pos.y)
          ? (ue = hound.pos.z)
          : me.isWalkable(hound.pos.x, ue, hound.pos.y)
            ? ($ = hound.pos.x)
            : (($ = hound.pos.x), (ue = hound.pos.z)),
      (hound.speed *= 0.6),
      (hound.stuckT += T),
      hound.stuckT > 0.5 &&
        ((hound.stuckT = 0),
        (hound.planT = 0),
        hound.mode === 'engage' && hound.es === 'move'
          ? seekCover()
          : hound.mode === 'patrol' && (hound.hasGoal = !1))),
      (hound.pos.x = $),
      (hound.pos.z = ue),
      (hound.pos.y += (game.physics.groundHeight($, ue, hound.pos.y + 0.6) - hound.pos.y) * (1 - Math.exp(-12 * T))),
      walk(T),
      (hound.crouch += (N - hound.crouch) * (1 - Math.exp(-12 * T))));
    let ee = Math.cos(hound.yaw),
      B = Math.sin(hound.yaw),
      P = 0,
      V = 0,
      Y = 0,
      L = 0.05,
      Z = hound.pos.y + body.stand + hound.sY.x - hound.crouch;
    if (G) {
      let I = G.x - hound.pos.x,
        se = G.z - hound.pos.z,
        ae = G.y + 1 - (Z + 0.25);
      ((P = Math.atan2(I * ee - se * B, I * B + se * ee)),
        (V = clampGait(Math.atan2(-ae, Math.hypot(I, se)), -0.9, 0.35)));
    } else ((hound.scan += T * 0.5), (P = Math.sin(hound.scan * 0.9 + hound.phase) * 1.1));
    if (j) {
      let I = j.x - hound.pos.x,
        se = j.z - hound.pos.z,
        ae = j.y + 1.2 - (Z + 0.2);
      ((Y = clampGait(Math.atan2(I * ee - se * B, I * B + se * ee), -1.2, 1.2)),
        (L = clampGait(Math.atan2(-ae, Math.hypot(I, se)), -0.6, 0.5)));
    } else Y = Math.sin(context.t * 0.7 + hound.phase) * 0.5 + clampGait(hound.yawRate * 0.25, -0.6, 0.6);
    let J = clampGait(4.5 * T, 0, 1);
    ((hound.tyaw += clampGait(houndYawDelta(P, hound.tyaw), -J, J)),
      (hound.tpitch += (V - hound.tpitch) * (1 - Math.exp(-10 * T))));
    let oe = 1 - Math.exp(-7 * T);
    ((hound.hyaw += (Y - hound.hyaw) * oe), (hound.hpitch += (L - hound.hpitch) * oe), pose(T));
    let fe = (context.t * (hound.mode === 'patrol' ? 0.8 : 2.2) + hound.phase) % 1;
    bones.beacon.scale.setScalar(fe < 0.12 || (fe > 0.22 && fe < 0.3) ? 1 : 1e-4);
    let le = hound.mode === 'engage' ? houndAlertColor : houndPatrolColor,
      R = 1 + hound.flare * 3.5;
    for (let I = 0; I < 3; I++) hound.lensC[I] += (le[I] - hound.lensC[I]) * (1 - Math.exp(-8 * T));
    (lens.color.setRGB(hound.lensC[0] * R, hound.lensC[1] * R, hound.lensC[2] * R),
      (hound.flare = Math.max(0, hound.flare - T * 2)),
      hound.hp < houndRules.hp * houndRules.smokeBelow &&
        ((hound.smokeT -= T),
        hound.smokeT <= 0 &&
          ((hound.smokeT = 0.2),
          ps.set(hound.pos.x - ne * 0.3, Z + 0.2, hound.pos.z - re * 0.3),
          game.fx.smoke(ps, { size: 0.35, life: 1.3, color: 2303272, rise: 0.9 }),
          random() < 0.2 && game.fx.sparks(ps, vertical, 3))),
      hound.loop &&
        (hound.loop.setPos(hound.pos),
        hound.loop.setGain(clampGait(0.12 + hound.speed * 0.12 + Math.abs(hound.yawRate) * 0.1, 0, 0.8)),
        hound.loop.setPitch(0.8 + hound.speed * 0.08)));
  }
  function shoot(T) {
    let D = Math.cos(hound.yaw + hound.tyaw),
      C = Math.sin(hound.yaw + hound.tyaw);
    (Io.setFromMatrixPosition(bones.gun.matrixWorld),
      (Io.lengthSq() < 1e-6 || Math.abs(Io.x - hound.pos.x) > 2) &&
        Io.set(hound.pos.x, hound.pos.y + body.stand + 0.25, hound.pos.z),
      Vf.set(T.pos.x, T.pos.y + 1, T.pos.z),
      Po.copy(Vf).sub(Io).normalize(),
      hound.muzzle.copy(Io).addScaledVector(Po, 0.43));
    let G =
      (houndRules.spreadFar + (houndRules.spreadNear - houndRules.spreadFar) * hound.exposure) *
      (1 + context.playerSpeed * 0.3);
    ((Po.x += (random() - 0.5) * 2 * G),
      (Po.y += (random() - 0.5) * 2 * G),
      (Po.z += (random() - 0.5) * 2 * G),
      Po.normalize());
    let j = game.physics.raycast(hound.muzzle, Po, 200),
      Q = game.combat.enemyShot(hound.muzzle, Po, { damage: houndRules.shotDamage, range: 200 })
        ? hound.muzzle.distanceTo(Vf)
        : j
          ? j.dist
          : 90;
    (eM.copy(hound.muzzle).addScaledVector(Po, Q),
      game.fx.tracer(hound.muzzle, eM, { color: 16760944, speed: 260, width: 0.035 }),
      game.fx.muzzleFlash(hound.muzzle, Po, { scale: 0.9 }),
      game.render && game.render.lightPool && game.render.lightPool.flash(hound.muzzle, 16756832, 22, 7, 0.05),
      game.events.emit('enemy:fire', { enemy: hound, pos: hound.muzzle, dir: Po, type: 'hound' }),
      (hound.sP.v += 1.1),
      (hound.sY.v -= 0.25));
  }
  function walk(T) {
    let D = Math.sin(hound.yaw) * hound.speed + hound.push.x,
      C = Math.cos(hound.yaw) * hound.speed + hound.push.z,
      G = hound.speed > 0.15 || Math.abs(hound.yawRate) > 0.25;
    if (hound.sw < 0) {
      hound.idleT = G ? 0 : hound.idleT + T;
      let j = hound.speed + Math.abs(hound.yawRate) * 0.5,
        N = clampGait(0.27 - j * 0.026, 0.14, 0.27),
        Q = -1,
        K = 0;
      for (let F = 0; F < 2; F++) {
        let X = 0;
        for (let ne of footPairs[F]) {
          footTarget(ps, ne, hound.pos.x + D * N, hound.pos.z + C * N, hound.yaw + hound.yawRate * N);
          let re = Math.hypot(ps.x - feet[ne].p.x, ps.z - feet[ne].p.z);
          re > X && (X = re);
        }
        (F !== hound.lastPair && (X *= 1.25), X > K && ((K = X), (Q = F)));
      }
      let ie = G ? 0.09 : hound.idleT > 0.25 ? 0.035 : 1e9;
      if (Q >= 0 && K > ie) {
        ((hound.sw = Q), (hound.swT = 0), (hound.swDur = N), (hound.lift = 0.065 + Math.min(0.09, j * 0.02)));
        for (let F of footPairs[Q]) {
          let X = feet[F];
          (X.from.copy(X.p),
            footTarget(
              X.to,
              F,
              hound.pos.x + D * N * 1.5,
              hound.pos.z + C * N * 1.5,
              hound.yaw + hound.yawRate * N * 1.5,
            ),
            (X.to.y = game.physics.groundHeight(X.to.x, X.to.z, hound.pos.y + 0.6)));
        }
      }
    } else {
      hound.swT += T / hound.swDur;
      let j = hound.swT >= 1 ? 1 : hound.swT,
        N = j * j * (3 - 2 * j);
      for (let Q of footPairs[hound.sw]) {
        let K = feet[Q];
        (K.p.lerpVectors(K.from, K.to, N), (K.p.y += Math.sin(Math.PI * j) * hound.lift));
      }
      if (hound.swT >= 1) {
        let Q = feet[footPairs[hound.sw][0]];
        (game.events.emit('enemy:step', { pos: Q.p, type: 'hound', enemy: hound, speed: hound.speed }),
          (hound.sY.v -= 0.12 + hound.speed * 0.03),
          (hound.lastPair = hound.sw),
          (hound.sw = -1));
      }
    }
  }
  function pose(T) {
    let D = Math.cos(hound.yaw),
      C = Math.sin(hound.yaw),
      G = (feet[0].p.y + feet[1].p.y) * 0.5,
      j = (feet[2].p.y + feet[3].p.y) * 0.5,
      N = (feet[0].p.y + feet[2].p.y) * 0.5,
      Q = (feet[1].p.y + feet[3].p.y) * 0.5,
      K = (G + j) * 0.5 - hound.pos.y,
      ie = T > 0 ? (hound.speed - hound.prevSpeed) / T : 0,
      F = Math.atan2(j - G, 0.8) * 0.6 + clampGait(ie * 0.006, -0.07, 0.07),
      X = Math.atan2(N - Q, 0.55) * 0.6 + clampGait(hound.yawRate * hound.speed * 0.02, -0.12, 0.12),
      ne = K * 0.45 - Math.min(0.05, hound.speed * 0.011);
    (hound.alive || ((F = hound.diePitch), (X = hound.dieRoll), (ne = 0)),
      hound.alive &&
        (springStep(hound.sY, ne, 160, 17, T),
        springStep(hound.sP, F, 130, 15, T),
        springStep(hound.sR, X, 130, 15, T),
        springStep(hound.sL, 0, 110, 13, T)));
    let re = hound.alive ? Math.sin(context.t * 1.7 + hound.phase) * 0.004 : 0,
      $ = hound.sL.x,
      ue = body.stand + hound.sY.x - hound.crouch + re,
      me = hound.sP.x,
      ee = hound.sR.x;
    ((rig.group.rotation.y = hound.yaw),
      bones.body.position.set($, ue, 0),
      bones.body.rotation.set(me, 0, ee),
      (bones.turret.rotation.y = hound.tyaw),
      (bones.gun.rotation.x = hound.tpitch - me * 0.5),
      bones.head.rotation.set(hound.hpitch, hound.hyaw, 0),
      springStep(hound.sA, clampGait(-ie * 0.03 - me, -0.6, 0.6), 60, 5, T),
      springStep(hound.sA2, clampGait(hound.yawRate * 0.12 - ee, -0.6, 0.6), 60, 5, T),
      bones.antenna.rotation.set(hound.sA.x, 0, hound.sA2.x));
    let B = Math.cos(me),
      P = Math.sin(me),
      V = Math.cos(ee),
      Y = Math.sin(ee);
    for (let L = 0; L < 4; L++) {
      let Z = feet[L].p,
        J = Z.x - hound.pos.x,
        oe = Z.y + body.footR * 0.6 - hound.pos.y,
        fe = Z.z - hound.pos.z,
        le = J * D - fe * C - $,
        R = oe - ue,
        I = J * C + fe * D,
        se = R * B + I * P,
        ae = -R * P + I * B,
        k = le * V + se * Y,
        ce = -le * Y + se * V;
      (solveFoot(
        bm,
        k - body.side[L] * body.hipX,
        ce - body.hipY,
        ae - body.fore[L] * body.hipZ,
        body.side[L],
        body.l0,
        body.L1,
        body.L2 - body.footR * 0.6,
      ),
        (hips[L].rotation.z = bm.abd),
        (thighs[L].rotation.x = bm.hip),
        (shins[L].rotation.x = bm.knee));
    }
    (rig.group.updateMatrixWorld(!0), hound.headPos.setFromMatrixPosition(bones.head.matrixWorld));
  }
  function destroy(T) {
    ((hound.alive = !1),
      context.releaseToken(hound),
      (hound.dieT = 0),
      (hound.vy = 0),
      (hound.es = 'move'),
      bones.beacon.scale.setScalar(1e-4),
      (hound.dieRoll = (random() < 0.5 ? -1 : 1) * (0.25 + random() * 0.3)),
      (hound.diePitch = (random() - 0.5) * 0.25),
      (hound.sR.v += hound.dieRoll * 3),
      (hound.sP.v += (random() - 0.5) * 2));
    for (let D = 0; D < 4; D++) {
      let C = feet[D];
      hound.sw >= 0 && (C.p.y = hound.pos.y);
      let G = hound.yaw,
        j = body.side[D] * (0.16 + random() * 0.2),
        N = body.fore[D] * (0.05 + random() * 0.22) + (random() - 0.5) * 0.1;
      C.slide.set(j * Math.cos(G) + N * Math.sin(G), 0, -j * Math.sin(G) + N * Math.cos(G));
    }
    ((hound.sw = -1),
      (hound.speed *= 0.3),
      ps.copy(hound.headPos),
      game.fx.sparks(ps, vertical, 16),
      game.fx.debris(ps, { count: 4 }),
      game.events.emit('enemy:killed', { enemy: hound, pos: hound.pos, type: 'hound' }),
      context.addWreck(hound));
  }
  function updateWreck(T) {
    if (hound.sink > 0) {
      ((hound.sink += T), (hound.pos.y -= 0.22 * T), hound.sink > 3.2 && context.retire(hound));
      return;
    }
    hound.dieT += T;
    let D = hound.dieT;
    if (D < 2.2) {
      let C = 0.215 - body.stand;
      ((hound.vy -= 9.8 * T * (D < 0.12 ? 0.3 : 1)),
        (hound.sY.x += hound.vy * T),
        hound.sY.x < C &&
          ((hound.sY.x = C),
          hound.vy < -1.2 &&
            (game.events.emit('enemy:step', { pos: hound.pos, type: 'hound', enemy: hound, speed: 5, crash: !0 }),
            game.fx.sediment(hound.pos, vertical)),
          (hound.vy = -hound.vy * 0.22)),
        springStep(hound.sP, hound.diePitch, 60, 9, T),
        springStep(hound.sR, hound.dieRoll, 60, 9, T),
        springStep(hound.sL, 0, 40, 8, T));
      let G = Math.exp(-3.2 * T);
      for (let N = 0; N < 4; N++) {
        let Q = feet[N];
        ((Q.p.x += Q.slide.x * (1 - G)), (Q.p.z += Q.slide.z * (1 - G)), Q.slide.multiplyScalar(G));
      }
      ((hound.pos.x += Math.sin(hound.yaw) * hound.speed * T),
        (hound.pos.z += Math.cos(hound.yaw) * hound.speed * T),
        (hound.speed *= Math.exp(-5 * T)),
        (hound.hpitch += (0.55 - hound.hpitch) * (1 - Math.exp(-5 * T))),
        (hound.hyaw += (hound.dieRoll - hound.hyaw) * (1 - Math.exp(-3 * T))),
        (hound.tpitch += (0.3 - hound.tpitch) * (1 - Math.exp(-4 * T))));
      let j = D < 1.2 ? (Math.sin(D * 60) > 0.2 ? 1 - D / 1.2 : 0.05) : 0.02;
      (lens.color.setRGB(6 * j + 0.05, 0.6 * j + 0.01, 0.2 * j), pose(T));
    }
    if (D < 6.5)
      ((hound.smokeT -= T),
        hound.smokeT <= 0 &&
          ((hound.smokeT = D < 2 ? 0.09 : 0.2),
          ps.set(hound.pos.x + (random() - 0.5) * 0.4, hound.pos.y + 0.42, hound.pos.z + (random() - 0.5) * 0.4),
          game.fx.smoke(ps, { size: 0.5 + random() * 0.3, life: 1.8, color: 1513499, rise: 1.1 }),
          D < 4 &&
            random() < 0.55 &&
            (ru.set(random() - 0.5, 1, random() - 0.5).normalize(), game.fx.sparks(ps, ru, D < 1 ? 8 : 3)),
          D < 3.5 && random() < 0.4 && game.fx.smoke(ps, { size: 0.22, life: 0.45, color: 16742946, rise: 1.6 })));
    else if (!hound.wreck && ((hound.wreck = !0), hound.loop)) {
      try {
        hound.loop.stop();
      } catch {}
      hound.loop = null;
    }
    hound.loop && hound.loop.setGain(Math.max(0, 0.4 - D * 0.3));
  }
  return hound;
}
function raySphere(origin, direction, center, radius, limit, hit) {
  let r = origin.x - center.x,
    a = origin.y - center.y,
    l = origin.z - center.z,
    c = r * direction.x + a * direction.y + l * direction.z,
    u = r * r + a * a + l * l - radius * radius,
    h = c * c - u;
  if (h < 0) return !1;
  let f = -c - Math.sqrt(h);
  return f < 0 || f > limit || f >= hit.dist
    ? !1
    : ((hit.dist = f),
      hit.point.copy(origin).addScaledVector(direction, f),
      hit.normal.copy(hit.point).sub(center).normalize(),
      !0);
}
var au = new W(),
  Jv = new W(),
  tM = new W();
function rayCapsule(origin, direction, start, end, radius, limit, hit) {
  (au.copy(end).sub(start), Jv.copy(origin).sub(start));
  let a = au.dot(au),
    l = au.dot(direction),
    c = au.dot(Jv),
    u = direction.dot(Jv),
    h = a - l * l,
    f = h > 1e-8 ? (c - l * u) / h : 0;
  return (
    (f = f < 0 ? 0 : f > 1 ? 1 : f),
    tM.copy(start).addScaledVector(au, f),
    raySphere(origin, direction, tM, radius, limit, hit)
  );
}
var rules = {
    gull: droneTuning,
    hound: houndTuning,
    sightRange: 45,
    sightCone: 200,
    loseSight: 4,
    searchTime: 8,
    hearRadius: 45,
    maxTokens: 2,
    maxTokensCrowd: 3,
    tokenGap: 1.25,
    exposureUp: 0.1,
    exposureDown: 0.45,
    poolGulls: 10,
    poolHounds: 8,
    maxWrecks: 5,
    maxBolts: 32,
  },
  BC = Math.cos(((rules.sightCone / 2) * Math.PI) / 180),
  oM = new W(),
  pz = new W(),
  Qv = new W(),
  rM = new Lt(),
  aM = new Ye(),
  lM = new W(1, 1, 1),
  OC = new W(0, 0, 1),
  mz = new W(0, -1, 0),
  cM = new W(),
  uM = new W();
// The shared token pool limits simultaneous fire. Keep wrecks separate
// from living attackers so a destroyed hound can finish its animation.
export async function createMissionRobots(game) {
  let random = il(+((game.params && game.params.eseed) || 9001)),
    active = [],
    wrecks = [],
    root = new wt();
  ((root.name = 'enemies'), game.scene.add(root));
  let baseMaterial = game.mats.emissive(16777215, 1),
    glowMaterial = baseMaterial && baseMaterial.isMeshBasicMaterial ? baseMaterial.clone() : new Nn();
  (glowMaterial.color.setRGB(1, 1, 1), (glowMaterial.vertexColors = !0), (glowMaterial.needsUpdate = !0));
  let emission = game.mats.emissive(16752704, 6),
    lensMaterial = emission && emission.isMeshBasicMaterial ? emission : new Nn({ color: 16752704 }),
    toneMapped = baseMaterial && baseMaterial.toneMapped !== void 0 ? baseMaterial.toneMapped : !0,
    materials = {
      glow: glowMaterial,
      lensBase: lensMaterial,
      disc: new Nn({ color: 789775, transparent: !0, opacity: 0.42, depthWrite: !1, side: Sn, toneMapped: toneMapped }),
      cone: new zn({
        uniforms: { uColor: { value: new Ve(1, 0.9, 0.74) }, uGain: { value: 0.085 } },
        vertexShader: `
        #include <common>
        #include <skinning_pars_vertex>
        varying float vT; varying vec3 vN; varying vec3 vV;
        void main() {
          #include <beginnormal_vertex>
          #include <skinbase_vertex>
          #include <skinnormal_vertex>
          #include <begin_vertex>
          #include <skinning_vertex>
          vec4 mv = modelViewMatrix * vec4(transformed, 1.0);
          vN = normalMatrix * objectNormal; vV = -mv.xyz; vT = 1.0 - uv.y;
          gl_Position = projectionMatrix * mv;
        }`,
        fragmentShader: `
        uniform vec3 uColor; uniform float uGain;
        varying float vT; varying vec3 vN; varying vec3 vV;
        void main() {
          float f = abs(dot(normalize(vN), normalize(vV)));
          f = f * f * (3.0 - 2.0 * f);
          float t = clamp(vT, 0.0, 1.0);
          float k = pow(1.0 - t, 1.7) * (0.35 + 0.65 * smoothstep(0.0, 0.06, t));
          gl_FragColor = vec4(uColor * (uGain * f * k), 1.0);
        }`,
        transparent: !0,
        blending: hr,
        depthWrite: !1,
        side: Sn,
        fog: !1,
      }),
    },
    context = {
      G: game,
      rng: random,
      list: active,
      t: 0,
      playerSpeed: 0,
      tokens: 0,
      tokenT: -9,
      lastType: '',
      wantT: { gull: -9, hound: -9 },
      requestToken(T) {
        if (T.hasToken) return !0;
        let D = 0;
        for (let Q of active) Q.alive && D++;
        let C = D > 5 ? rules.maxTokensCrowd : rules.maxTokens,
          G = context.t - context.tokenT,
          j = T.type === 'gull' ? 'hound' : 'gull',
          N = context.lastType === T.type && context.t - context.wantT[j] < 0.5 && G < rules.tokenGap * 2.2;
        return context.tokens >= C || G < rules.tokenGap || N
          ? ((context.wantT[T.type] = context.t), !1)
          : (context.tokens++, (context.tokenT = context.t), (context.lastType = T.type), (T.hasToken = !0), !0);
      },
      releaseToken(T) {
        T.hasToken && ((T.hasToken = !1), (context.tokens = Math.max(0, context.tokens - 1)));
      },
      think(T, D, C) {
        let G = game.player;
        if (T.passive || !G || game.cpEquipment?.enemyBlinded?.(T)) {
          T.los = !1;
          return;
        }
        if (((T.senseT -= D), T.senseT <= 0)) {
          T.senseT = 0.11 + random() * 0.08;
          let j = !1;
          if (G.alive !== !1) {
            let N = G.eye || G.pos,
              Q = N.x - T.sensor.x,
              K = N.y - T.sensor.y,
              ie = N.z - T.sensor.z,
              F = Math.hypot(Q, K, ie);
            if (F < rules.sightRange) {
              let X = Math.hypot(Q, ie) || 1e-4,
                ne = (Q * T.fwd.x + ie * T.fwd.z) / X;
              (T.mode === 'engage' || ne > BC || F < 3.5) &&
                (j = game.physics.lineOfSight(T.sensor, N) && !game.cpEquipment?.occludes(T.sensor, N));
            }
          }
          T.los = j;
        }
        (T.los
          ? ((T.seeT += D),
            (T.noSeeT = 0),
            T.lastKnown.copy(G.pos),
            (T.exposure = Math.min(1, T.exposure + D * rules.exposureUp)))
          : ((T.noSeeT += D),
            (T.seeT = Math.max(0, T.seeT - D * 0.6)),
            (T.exposure = Math.max(0, T.exposure - D * rules.exposureDown))),
          T.mode === 'engage'
            ? (T.noSeeT > rules.loseSight || G.alive === !1) &&
              ((T.mode = 'search'), (T.modeT = rules.searchTime + random() * 3), context.releaseToken(T))
            : T.los && T.seeT > (T.mode === 'patrol' ? C : C * 0.45)
              ? ((T.mode = 'engage'),
                (T.noSeeT = 0),
                game.events.emit('enemy:alert', { enemy: T }),
                context.rally(T.pos, 18, G.pos, T))
              : T.mode !== 'patrol' &&
                ((T.modeT -= D), T.modeT <= 0 && ((T.mode = 'patrol'), (T.home.x = T.pos.x), (T.home.z = T.pos.z))));
      },
      rally(T, D, C, G) {
        for (let j of active)
          j === G ||
            !j.alive ||
            j.passive ||
            j.mode === 'engage' ||
            j.pos.distanceToSquared(T) > D * D ||
            (j.lastKnown.copy(C), (j.mode = 'investigate'), (j.modeT = 9 + random() * 4));
      },
      provoke(T) {
        let D = game.player;
        !D ||
          T.passive ||
          !T.alive ||
          (T.mode !== 'engage' &&
            (T.lastKnown.copy(D.pos), (T.mode = 'investigate'), (T.modeT = 10), (T.seeT = 1), (T.senseT = 0)),
          context.rally(T.pos, 20, D.pos, T));
      },
      fireBolt(T, D, C) {
        let G = null;
        for (let j = 0; j < bolts.length; j++)
          if (!bolts[j].on) {
            G = bolts[j];
            break;
          }
        G && ((G.on = !0), (G.life = 1.3), G.pos.copy(T), G.dir.copy(D), G.from.copy(T), (G.len = 0));
      },
      addWreck(T) {
        for (wrecks.push(T); wrecks.length > rules.maxWrecks;) {
          let D = wrecks.shift();
          D.active && (D.sink = 0.001);
        }
      },
      retire(T) {
        T._deactivate();
        let D = active.indexOf(T);
        (D >= 0 && active.splice(D, 1), (D = wrecks.indexOf(T)), D >= 0 && wrecks.splice(D, 1));
      },
    },
    droneRig = droneLights(),
    houndRig = houndLights(),
    drones = [],
    hounds = [];
  for (let T = 0; T < rules.poolGulls; T++) {
    let D = createDrone(context, droneRig, materials, T);
    (drones.push(D), root.add(D.rig.group));
  }
  for (let T = 0; T < rules.poolHounds; T++) {
    let D = createHound(context, houndRig, materials, T);
    (hounds.push(D), root.add(D.rig.group));
  }
  let bolts = [];
  for (let T = 0; T < rules.maxBolts; T++)
    bolts.push({ on: !1, life: 0, len: 0, pos: new W(), dir: new W(), from: new W() });
  let geometry = new Ys(0.016, 0.03, 1, 6, 1);
  (geometry.rotateX(Math.PI / 2), geometry.translate(0, 0, -0.5));
  let tracer = game.mats.emissive(16738858, 14),
    boltMaterial =
      tracer && tracer.isMeshBasicMaterial ? tracer : new Nn({ color: new Ve(16738858).multiplyScalar(14) }),
    streaks = new Sr(geometry, boltMaterial, rules.maxBolts);
  ((streaks.frustumCulled = !1),
    (streaks.castShadow = !1),
    (streaks.receiveShadow = !1),
    (streaks.count = 0),
    streaks.instanceMatrix.setUsage(bo),
    root.add(streaks));
  let impact = {
    point: new W(),
    normal: new W(),
    dist: 0,
    surface: 'concrete',
    enemy: null,
    part: null,
    dir: new W(),
    from: 'enemy',
  };
  function updateBolts(T) {
    let D = game.player,
      C = 0;
    for (let G = 0; G < bolts.length; G++) {
      let j = bolts[G];
      if (!j.on) continue;
      let N = rules.gull.boltSpeed * T;
      j.life -= T;
      let Q = game.physics.raycast(j.pos, j.dir, N),
        K = Q ? Q.dist : N,
        ie = !1;
      if (
        (D &&
          D.alive !== !1 &&
          (oM.copy(j.pos).addScaledVector(j.dir, K),
          cM.set(D.pos.x, D.pos.y + 0.35, D.pos.z),
          uM.set(D.pos.x, D.pos.y + (D.crouching ? 1 : 1.5), D.pos.z),
          segmentDistanceSquared(j.pos, oM, cM, uM) < 0.36 * 0.36 && (ie = !0)),
        ie)
      ) {
        (D.damage(rules.gull.boltDamage, j.from), (j.on = !1));
        continue;
      }
      if (Q) {
        (impact.point.copy(Q.point),
          impact.normal.copy(Q.normal),
          (impact.dist = Q.dist),
          (impact.surface = Q.surface),
          impact.dir.copy(j.dir),
          game.events.emit('impact', impact),
          (j.on = !1));
        continue;
      }
      if (j.life <= 0) {
        j.on = !1;
        continue;
      }
      (j.pos.addScaledVector(j.dir, N),
        (j.len = Math.min(1.5, j.len + N)),
        rM.setFromUnitVectors(OC, j.dir),
        lM.set(1, 1, Math.max(0.2, j.len)),
        aM.compose(j.pos, rM, lM),
        streaks.setMatrixAt(C++, aM));
    }
    (C || streaks.count) && ((streaks.count = C), (streaks.instanceMatrix.needsUpdate = !0));
  }
  let spot = null,
    acquired = !1,
    nextProbe = 0,
    target = new W(),
    brightness = 0;
  function updateSpotlight(T) {
    if (!acquired) {
      acquired = !0;
      try {
        spot =
          game.render && game.render.lightPool && game.render.lightPool.acquire
            ? game.render.lightPool.acquire()
            : null;
      } catch {
        spot = null;
      }
      spot && spot.light && (spot.light.color.setRGB(1, 0.9, 0.75), (spot.light.distance = 9));
    }
    if (!spot || !spot.light) return;
    let D = null,
      C = 3600,
      G = game.camera ? game.camera.position : null;
    for (let N of active) {
      if (N.type !== 'gull' || !N.alive) continue;
      let Q = G ? N.pos.distanceToSquared(G) : 0;
      Q < C && ((C = Q), (D = N));
    }
    let j = 0;
    if (D) {
      if (((nextProbe -= T), nextProbe <= 0)) {
        nextProbe = 0.1;
        let N = D.yaw + D.gy,
          Q = Math.cos(D.gp);
        Qv.set(Math.sin(N) * Q, -Math.sin(D.gp), Math.cos(N) * Q).normalize();
        let K = game.physics.raycast(D.sensor, Qv, 14);
        (target.copy(D.sensor).addScaledVector(Qv, (K ? K.dist : 8) - 0.6), (brightness = K ? 1 : 0.3));
      }
      ((j = 26 * brightness), spot.light.position.lerp(target, 1 - Math.exp(-12 * T)));
    }
    spot.light.intensity += (j - spot.light.intensity) * (1 - Math.exp(-8 * T));
  }
  let nextID = 1,
    cooldown = 0,
    enemies = {
      list: active,
      TUNE: rules,
      spawn(T, D, C = {}) {
        let G = T === 'gull' ? drones : T === 'hound' ? hounds : null;
        if (!G) return null;
        let j = null;
        for (let N of G)
          if (!N.active) {
            j = N;
            break;
          }
        if (!j && T === 'hound' && wrecks.length) {
          let N = wrecks[0];
          (context.retire(N), (j = N));
        }
        return j
          ? ((j.id = nextID++), active.push(j), j._activate(D, C), game.events.emit('enemy:spawn', { enemy: j }), j)
          : null;
      },
      raycast(T, D, C = 300) {
        let G = null;
        for (let j = 0; j < active.length; j++) {
          let N = active[j];
          if (!N.alive) continue;
          let Q = N.pos.x - T.x,
            K = N.pos.y + (N.type === 'hound' ? 0.6 : 0) - T.y,
            ie = N.pos.z - T.z,
            F = Q * D.x + K * D.y + ie * D.z;
          F < -1.5 ||
            F > C + 1.5 ||
            Q * Q + K * K + ie * ie - F * F > 1.7 ||
            (G || (G = { dist: 1 / 0, point: new W(), normal: new W(), enemy: null, part: 'body' }),
            N._raycast(T, D, C, G));
        }
        return G && G.enemy ? G : null;
      },
      aliveCount() {
        let T = 0;
        for (let D of active) D.alive && T++;
        return T;
      },
      clear() {
        for (let T of drones) T.active && T._deactivate();
        for (let T of hounds) T.active && T._deactivate();
        ((active.length = 0), (wrecks.length = 0), (context.tokens = 0));
        for (let T of bolts) T.on = !1;
        ((streaks.count = 0), spot && spot.light && (spot.light.intensity = 0));
      },
      alert(T, D = 40) {
        for (let C of active)
          !C.alive ||
            C.passive ||
            C.mode === 'engage' ||
            C.pos.distanceToSquared(T) > D * D ||
            (C.lastKnown.copy(T),
            (C.lastKnown.y = Math.max(0, T.y - 1.6)),
            C.mode === 'patrol' && game.events.emit('enemy:alert', { enemy: C, noise: !0 }),
            (C.mode = 'investigate'),
            (C.modeT = 9 + random() * 4));
      },
      update(T) {
        if (T <= 0) return;
        (T > 0.05 && (T = 0.05), (context.t += T), (cooldown -= T));
        let D = game.player;
        if (D) {
          let C = D.vel ? Math.hypot(D.vel.x, D.vel.z) : D.speed || 0;
          context.playerSpeed += (C - context.playerSpeed) * (1 - Math.exp(-6 * T));
        }
        for (let C = active.length - 1; C >= 0; C--) active[C]._update(T);
        (updateBolts(T), updateSpotlight(T));
      },
      debug: {
        ctx: context,
        gulls: drones,
        hounds: hounds,
        wrecks: wrecks,
        bolts: bolts,
        mats: materials,
        tris: { gull: droneRig.tris + droneRig.extra.tris, hound: houndRig.tris },
      },
    };
  return (
    game.events.on('weapon:fire', (T) => {
      if (cooldown > 0) return;
      cooldown = 0.3;
      let D = (T && (T.origin || T.muzzle)) || (game.player && game.player.pos);
      D && enemies.alert(D, rules.hearRadius);
    }),
    game.events.on('explosion', (T) => {
      T && T.pos && enemies.alert(T.pos, 30);
    }),
    game.events.on('game:state', (T) => {
      T && T.state === 'title' && enemies.clear();
    }),
    enemies
  );
}
