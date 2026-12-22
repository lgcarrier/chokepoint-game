import * as lt from '../vendor/three/three.module.min.js';
import {
  Vector3 as W,
  Color as Ve,
  MeshStandardMaterial as Qt,
  MeshBasicMaterial as Nn,
  BufferGeometry as nt,
  BufferAttribute as et,
  BoxGeometry as un,
  CylinderGeometry as Ys,
  CatmullRomCurve3 as Jr,
  TubeGeometry as Kr,
  Matrix4 as Ye,
  Quaternion as Lt,
  Euler as In,
  Group as wt,
  Mesh as Qe,
  DataTexture as ui,
  RGBAFormat as _n,
  UnsignedByteType as yi,
  RepeatWrapping as Is,
  LinearFilter as Zt,
  NoColorSpace as hi,
  Vector2 as Ae,
  ShaderMaterial as zn,
  BackSide as Ki,
  PMREMGenerator as ia,
  Scene as ir,
  ShaderChunk as It,
  OrthographicCamera as cr,
  NoBlending as ko,
  HalfFloatType as js,
  NearestFilter as Gn,
  WebGLRenderTarget as si,
  FloatType as as,
  RedFormat as J0,
  AlwaysDepth as q0,
  DepthTexture as Tr,
  UnsignedIntType as Zs,
  DataUtils as P0,
  WebGLRenderer as gf,
  SRGBColorSpace as Vn,
  NoToneMapping as ys,
  PCFShadowMap as gc,
  PerspectiveCamera as Wn,
  DirectionalLight as W0,
  PointLight as Qr,
  ACESFilmicToneMapping as xc,
  WebGLCubeRenderTarget as D0,
  CubeCamera as z0,
  PCFSoftShadowMap as Eh,
  SphereGeometry as ls,
  CanvasTexture as xs,
  LinearMipmapLinearFilter as Ln,
  DoubleSide as Sn,
  PlaneGeometry as rn,
  RawShaderMaterial as V0,
  GLSL3 as Ac,
  Vector4 as Dt,
  LatheGeometry as ar,
  MathUtils as bs,
  ShapeUtils as Xs,
  TorusGeometry as Ci,
  Box3 as $n,
  Shape as ji,
  ExtrudeGeometry as rr,
} from '../vendor/three/three.module.min.js';

const worldBox = window.__CHOKEPOINT_MAP.worldBox;
var oi = { min: new W(...worldBox.min), max: new W(...worldBox.max), groundY: -100, seaY: -100, quayX: 10000 },
  Mn = { dir: new W(0.916, 0.225, 0.331).normalize(), color: new Ve(1, 0.72, 0.42), intensity: 9 },
  en = {
    zenith: new Ve(0.055, 0.085, 0.13),
    horizon: new Ve(0.95, 0.55, 0.28),
    horizonAway: new Ve(0.16, 0.22, 0.3),
    fog: new Ve(0.42, 0.47, 0.52),
  },
  Pi = { eye: 1.68, crouchEye: 0.762, radius: 0.32, height: 1.8, fov: 74, viewFov: 54 },
  vf = 0,
  zc = 1,
  Pr = {
    test: {
      name: 'test',
      scale: 1,
      msaa: 0,
      shadow: 1024,
      tex: 256,
      volSteps: 10,
      ao: !0,
      planar: 0.5,
      bloom: !0,
      motionBlur: !1,
      rain: 0.4,
    },
    low: {
      name: 'low',
      scale: 0.7,
      msaa: 0,
      shadow: 2048,
      tex: 512,
      volSteps: 12,
      ao: !1,
      planar: 0,
      bloom: !0,
      motionBlur: !1,
      rain: 0.5,
    },
    medium: {
      name: 'medium',
      scale: 0.85,
      msaa: 2,
      shadow: 2048,
      tex: 1024,
      volSteps: 16,
      ao: !0,
      planar: 0.5,
      bloom: !0,
      motionBlur: !1,
      rain: 0.8,
    },
    high: {
      name: 'high',
      scale: 1,
      msaa: 4,
      shadow: 4096,
      tex: 1024,
      volSteps: 24,
      ao: !0,
      planar: 0.5,
      bloom: !0,
      motionBlur: !0,
      rain: 1,
    },
    ultra: {
      name: 'ultra',
      scale: 1,
      msaa: 4,
      shadow: 4096,
      tex: 2048,
      volSteps: 40,
      ao: !0,
      planar: 1,
      bloom: !0,
      motionBlur: !0,
      rain: 1,
    },
  };
function zy(i) {
  if (i && Pr[i]) return { ...Pr[i] };
  if (
    /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) ||
    (navigator.maxTouchPoints > 1 && Math.min(screen.width, screen.height) < 900)
  )
    return { ...Pr.low };
  let t = '';
  try {
    let s = document.createElement('canvas'),
      o = s.getContext('webgl2') || s.getContext('webgl');
    if (o) {
      let r = o.getExtension('WEBGL_debug_renderer_info');
      t = String(r ? o.getParameter(r.UNMASKED_RENDERER_WEBGL) : o.getParameter(o.RENDERER));
      let a = o.getExtension('WEBGL_lose_context');
      a && a.loseContext();
    }
  } catch {}
  return {
    ...(/SwiftShader|llvmpipe|Software|Mali|Adreno|PowerVR/i.test(t) || (/Intel/i.test(t) && !/Arc/i.test(t))
      ? Pr.medium
      : Pr.high),
  };
}
function Dy() {
  let i = new Map();
  return {
    on(e, t) {
      return (i.has(e) || i.set(e, []), i.get(e).push(t), () => this.off(e, t));
    },
    off(e, t) {
      let n = i.get(e);
      if (n) {
        let s = n.indexOf(t);
        s >= 0 && n.splice(s, 1);
      }
    },
    emit(e, t) {
      let n = i.get(e);
      if (n)
        for (let s = 0; s < n.length; s++)
          try {
            n[s](t);
          } catch (o) {
            console.error(`[events] handler for "${e}" threw`, o);
          }
    },
  };
}
function il(i = 1337) {
  let e = i >>> 0,
    t = () => {
      ((e |= 0), (e = (e + 1831565813) | 0));
      let n = Math.imul(e ^ (e >>> 15), 1 | e);
      return ((n = (n + Math.imul(n ^ (n >>> 7), 61 | n)) ^ n), ((n ^ (n >>> 14)) >>> 0) / 4294967296);
    };
  return (
    (t.range = (n, s) => n + (s - n) * t()),
    (t.int = (n, s) => Math.floor(n + (s - n + 1) * t())),
    (t.pick = (n) => n[Math.floor(t() * n.length)]),
    (t.sign = () => (t() < 0.5 ? -1 : 1)),
    (t.fork = () => il(Math.floor(t() * 4294967296))),
    t
  );
}
var Zn = (i, e, t) => Math.min(t, Math.max(e, i)),
  bi = (i, e, t) => i + (e - i) * t,
  Fo = (i) => Math.min(1, Math.max(0, i)),
  sl = (i, e, t) => {
    let n = Fo((t - i) / (e - i));
    return n * n * (3 - 2 * n);
  },
  kn = (i, e, t, n) => e + (i - e) * Math.exp(-t * n);
var Wt = () => {},
  dr = {
    ground: () => ({ stub: !0, update: Wt, wetnessAt: () => 0.5, isPuddle: () => !1 }),
    backdrop: () => ({ stub: !0, update: Wt }),
    fx: () => ({
      stub: !0,
      update: Wt,
      muzzleFlash: Wt,
      tracer: Wt,
      impact: Wt,
      sparks: Wt,
      smoke: Wt,
      explosion: Wt,
      debris: Wt,
      shell: Wt,
      decal: Wt,
      sediment: Wt,
      clear: Wt,
      splash: Wt,
      addEmitter: () => ({ stop: Wt, setPos: Wt }),
    }),
    audio: () => {
      let i = { setPos: Wt, setGain: Wt, setPitch: Wt, stop: Wt };
      return {
        stub: !0,
        update: Wt,
        resume: Wt,
        play: Wt,
        loop: () => i,
        setIntensity: Wt,
        setInterior: Wt,
        setVolume: Wt,
        setPaused: Wt,
      };
    },
    weapon: () => ({
      stub: !0,
      update: Wt,
      reset: Wt,
      setVisible: Wt,
      ammo: 30,
      magSize: 30,
      reserve: 120,
      state: 'idle',
      name: 'KR-7',
      ads: 0,
      spread: 0.01,
    }),
    enemies: () => ({
      stub: !0,
      list: [],
      update: Wt,
      spawn: () => null,
      raycast: () => null,
      aliveCount: () => 0,
      clear: Wt,
      alert: Wt,
    }),
    hud: () => ({ stub: !0, update: Wt, show: Wt, setObjective: Wt, message: Wt, hitmarker: Wt }),
    mats: () => {
      let i = new Map();
      return {
        stub: !0,
        get: (t) => (i.has(t) || i.set(t, new Qt({ color: 7829367, roughness: 0.7 })), i.get(t)),
        emissive: (t = 16777215, n = 4) => new Nn({ color: new Ve(t).multiplyScalar(n) }),
        names: [],
        decal: () => ({ material: new Nn({ transparent: !0, opacity: 0 }), aspect: 1 }),
        label: () => ({ material: new Nn({ transparent: !0, opacity: 0 }), aspect: 4 }),
        uniforms: { wet: { value: 1 } },
        update: Wt,
      };
    },
  };
function sa(i, e = !1) {
  let t = i[0].index !== null,
    n = new Set(Object.keys(i[0].attributes)),
    s = new Set(Object.keys(i[0].morphAttributes)),
    o = {},
    r = {},
    a = i[0].morphTargetsRelative,
    l = new nt(),
    c = 0;
  for (let u = 0; u < i.length; ++u) {
    let h = i[u],
      f = 0;
    if (t !== (h.index !== null))
      return (
        console.error(
          'THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index ' +
            u +
            '. All geometries must have compatible attributes; make sure index attribute exists among all geometries, or in none of them.',
        ),
        null
      );
    for (let p in h.attributes) {
      if (!n.has(p))
        return (
          console.error(
            'THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index ' +
              u +
              '. All geometries must have compatible attributes; make sure "' +
              p +
              '" attribute exists among all geometries, or in none of them.',
          ),
          null
        );
      (o[p] === void 0 && (o[p] = []), o[p].push(h.attributes[p]), f++);
    }
    if (f !== n.size)
      return (
        console.error(
          'THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index ' +
            u +
            '. Make sure all geometries have the same number of attributes.',
        ),
        null
      );
    if (a !== h.morphTargetsRelative)
      return (
        console.error(
          'THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index ' +
            u +
            '. .morphTargetsRelative must be consistent throughout all geometries.',
        ),
        null
      );
    for (let p in h.morphAttributes) {
      if (!s.has(p))
        return (
          console.error(
            'THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index ' +
              u +
              '.  .morphAttributes must be consistent throughout all geometries.',
          ),
          null
        );
      (r[p] === void 0 && (r[p] = []), r[p].push(h.morphAttributes[p]));
    }
    if (e) {
      let p;
      if (t) p = h.index.count;
      else if (h.attributes.position !== void 0) p = h.attributes.position.count;
      else
        return (
          console.error(
            'THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index ' +
              u +
              '. The geometry must have either an index or a position attribute',
          ),
          null
        );
      (l.addGroup(c, p, u), (c += p));
    }
  }
  if (t) {
    let u = 0,
      h = [];
    for (let f = 0; f < i.length; ++f) {
      let p = i[f].index;
      for (let d = 0; d < p.count; ++d) h.push(p.getX(d) + u);
      u += i[f].attributes.position.count;
    }
    l.setIndex(h);
  }
  for (let u in o) {
    let h = Ly(o[u]);
    if (!h)
      return (
        console.error(
          'THREE.BufferGeometryUtils: .mergeGeometries() failed while trying to merge the ' + u + ' attribute.',
        ),
        null
      );
    l.setAttribute(u, h);
  }
  for (let u in r) {
    let h = r[u][0].length;
    if (h === 0) break;
    ((l.morphAttributes = l.morphAttributes || {}), (l.morphAttributes[u] = []));
    for (let f = 0; f < h; ++f) {
      let p = [];
      for (let v = 0; v < r[u].length; ++v) p.push(r[u][v][f]);
      let d = Ly(p);
      if (!d)
        return (
          console.error(
            'THREE.BufferGeometryUtils: .mergeGeometries() failed while trying to merge the ' + u + ' morphAttribute.',
          ),
          null
        );
      l.morphAttributes[u].push(d);
    }
  }
  return l;
}
function Ly(i) {
  let e,
    t,
    n,
    s = -1,
    o = 0;
  for (let c = 0; c < i.length; ++c) {
    let u = i[c];
    if ((e === void 0 && (e = u.array.constructor), e !== u.array.constructor))
      return (
        console.error(
          'THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.array must be of consistent array types across matching attributes.',
        ),
        null
      );
    if ((t === void 0 && (t = u.itemSize), t !== u.itemSize))
      return (
        console.error(
          'THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.itemSize must be consistent across matching attributes.',
        ),
        null
      );
    if ((n === void 0 && (n = u.normalized), n !== u.normalized))
      return (
        console.error(
          'THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.normalized must be consistent across matching attributes.',
        ),
        null
      );
    if ((s === -1 && (s = u.gpuType), s !== u.gpuType))
      return (
        console.error(
          'THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.gpuType must be consistent across matching attributes.',
        ),
        null
      );
    o += u.count * t;
  }
  let r = new e(o),
    a = new et(r, t, n),
    l = 0;
  for (let c = 0; c < i.length; ++c) {
    let u = i[c];
    if (u.isInterleavedBufferAttribute) {
      let h = l / t;
      for (let f = 0, p = u.count; f < p; f++)
        for (let d = 0; d < t; d++) {
          let v = u.getComponent(f, d);
          a.setComponent(f + h, d, v);
        }
    } else r.set(u.array, l);
    l += u.count * t;
  }
  return (s !== void 0 && (a.gpuType = s), a);
}
var oa = new W();
function $e(i, e, t, n = 'center') {
  let s = new un(i, e, t),
    o = s.attributes.uv,
    r = s.attributes.position,
    a = s.attributes.normal;
  for (let l = 0; l < o.count; l++) {
    let c = Math.abs(a.getX(l)),
      u = Math.abs(a.getY(l)),
      h = r.getX(l),
      f = r.getY(l),
      p = r.getZ(l);
    c > 0.5 ? o.setXY(l, p, f) : u > 0.5 ? o.setXY(l, h, p) : o.setXY(l, h, f);
  }
  return (n === 'bottom' && s.translate(0, e / 2, 0), s);
}
function Wi(i, e, t, n = 0.02, s = 'center') {
  n = Math.min(n, i / 2 - 1e-4, e / 2 - 1e-4, t / 2 - 1e-4);
  let o = new un(i, e, t, 3, 3, 3),
    r = o.attributes.position,
    a = o.attributes.normal,
    l = o.attributes.uv,
    c = i / 2,
    u = e / 2,
    h = t / 2,
    f = (p, d) => {
      let v = Math.abs(p),
        g = Math.sign(p);
      return v > d - 1e-5 ? g * d : g * (d - n);
    };
  for (let p = 0; p < r.count; p++) {
    let d = f(r.getX(p), c),
      v = f(r.getY(p), u),
      g = f(r.getZ(p), h),
      x = Math.max(-(c - n), Math.min(c - n, d)),
      y = Math.max(-(u - n), Math.min(u - n, v)),
      b = Math.max(-(h - n), Math.min(h - n, g));
    if ((oa.set(d - x, v - y, g - b), oa.lengthSq() > 1e-10)) {
      oa.normalize();
      let M = a.getX(p),
        E = a.getY(p),
        w = a.getZ(p);
      (Math.abs(d) > c - 1e-5 ? 1 : 0) + (Math.abs(v) > u - 1e-5 ? 1 : 0) + (Math.abs(g) > h - 1e-5 ? 1 : 0) >= 2
        ? ((d = x + oa.x * n), (v = y + oa.y * n), (g = b + oa.z * n), a.setXYZ(p, oa.x, oa.y, oa.z))
        : a.setXYZ(p, M, E, w);
    }
    r.setXYZ(p, d, v, g);
    let m = Math.abs(a.getX(p)),
      A = Math.abs(a.getY(p)),
      _ = Math.abs(a.getZ(p));
    m >= A && m >= _ ? l.setXY(p, g, v) : A >= m && A >= _ ? l.setXY(p, d, g) : l.setXY(p, d, v);
  }
  return (s === 'bottom' && o.translate(0, e / 2, 0), o);
}
function ot(i, e, t, n = 16, s = !1, o = 'center') {
  let r = new Ys(i, e, t, n, 1, s),
    a = r.attributes.uv,
    l = r.attributes.position,
    c = r.attributes.normal,
    u = Math.PI * (i + e);
  for (let h = 0; h < a.count; h++)
    Math.abs(c.getY(h)) > 0.9 ? a.setXY(h, l.getX(h), l.getZ(h)) : a.setXY(h, a.getX(h) * u, l.getY(h));
  return (o === 'bottom' && r.translate(0, t / 2, 0), r);
}
function Fn(i, e = 0.03, t = 8, n = !1, s = 0) {
  let o = i.map((h) => (h.isVector3 ? h : new W(h[0], h[1], h[2]))),
    r = new Jr(o, n, 'catmullrom', s),
    a = r.getLength(),
    l = Math.max(2, Math.ceil(a / Math.max(0.08, e * 3))),
    c = new Kr(r, Math.min(l, 400), e, t, n),
    u = c.attributes.uv;
  for (let h = 0; h < u.count; h++) u.setXY(h, u.getX(h) * a, u.getY(h) * Math.PI * 2 * e);
  return c;
}
var ky = new Ye(),
  Fy = new Lt(),
  Uy = new In(),
  Ny = new W(),
  Fg = new W();
function Dc(i, { p: e = [0, 0, 0], r: t = [0, 0, 0], s: n = 1 } = {}) {
  return (
    Uy.set(t[0], t[1], t[2]),
    Fy.setFromEuler(Uy),
    Ny.set(e[0], e[1], e[2]),
    typeof n == 'number' ? Fg.set(n, n, n) : Fg.set(n[0], n[1], n[2]),
    ky.compose(Ny, Fy, Fg),
    i.applyMatrix4(ky),
    i
  );
}
function Lc(i, e) {
  let t = i.attributes.position,
    n = t.count,
    s = new Float32Array(n * 3);
  for (let o = 0; o < n; o++) {
    let r = typeof e == 'function' ? e(t.getX(o), t.getY(o), t.getZ(o)) : e;
    ((s[o * 3] = r[0]), (s[o * 3 + 1] = r[1]), (s[o * 3 + 2] = r[2]));
  }
  return (i.setAttribute('color', new et(s, 3)), i);
}
function Ii(i) {
  let e = i
    .filter(Boolean)
    .map(
      (l) => (
        l.attributes.uv || l.setAttribute('uv', new et(new Float32Array(l.attributes.position.count * 2), 2)),
        l.attributes.normal || l.computeVertexNormals(),
        l
      ),
    );
  if (!e.length) return new nt();
  let t = e.some((l) => l.attributes.color),
    n = e.map((l) => {
      let c = (l.index, l);
      if (t && !c.attributes.color) {
        let u = new Float32Array(c.attributes.position.count * 3).fill(1);
        c.setAttribute('color', new et(u, 3));
      }
      for (let u of Object.keys(c.attributes))
        ['position', 'normal', 'uv', 'color'].includes(u) || c.deleteAttribute(u);
      return c;
    }),
    s = n.every((l) => l.index),
    o = n.every((l) => !l.index),
    r = s || o ? n : n.map((l) => (l.index ? l.toNonIndexed() : l));
  return sa(r, !1) || new nt();
}
function By(i, { castShadow: e = !0, receiveShadow: t = !0 } = {}) {
  i.updateMatrixWorld(!0);
  let n = new Map(),
    s = [];
  i.traverse((r) => {
    if (!r.isMesh) return;
    let a = r,
      l = !1;
    for (; a; ) {
      if (a.userData && a.userData.noMerge) {
        l = !0;
        break;
      }
      a = a.parent;
    }
    if (l || r.isSkinnedMesh || r.isInstancedMesh || Array.isArray(r.material)) {
      s.push(r);
      return;
    }
    let c = r.material.uuid + (r.castShadow ? 'c' : 'n') + (r.receiveShadow ? 'r' : 'n') + ':' + r.layers.mask;
    n.has(c) ||
      n.set(c, { mat: r.material, geos: [], cast: r.castShadow, recv: r.receiveShadow, layers: r.layers.mask });
    let u = r.geometry.clone();
    (u.applyMatrix4(r.matrixWorld), n.get(c).geos.push(u));
  });
  let o = new wt();
  for (let r of n.values()) {
    let a = new Qe(Ii(r.geos), r.mat);
    ((a.castShadow = r.cast && e), (a.receiveShadow = r.recv && t), (a.layers.mask = r.layers), o.add(a));
  }
  for (let r of s) {
    r.updateMatrixWorld(!0);
    let a = r.matrixWorld.clone();
    (o.add(r), r.matrix.copy(a), r.matrix.decompose(r.position, r.quaternion, r.scale));
  }
  return o;
}
function Qi(i, e, { cast: t = !0, recv: n = !0 } = {}) {
  let s = new Qe(i, e);
  return ((s.castShadow = t), (s.receiveShadow = n), s);
}
var Vg = {};
var Ug = `
uniform sampler2D tNoise;
float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return texture2D(tNoise, (i + f + 0.5) / 256.0).r; }
float fbm5(vec2 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 5; i++){ s += a * n2(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 17.3; a *= 0.5; } return s / 0.96875; }
float fbm3(vec2 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 3; i++){ s += a * n2(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 17.3; a *= 0.5; } return s / 0.875; }
`,
  Ng = `
uniform vec3 uSunDir, uZen, uHor, uHorAway, uSunCol;
float skyToSun(vec3 d){ return clamp(dot(normalize(d.xz + vec2(1e-5)), normalize(uSunDir.xz)) * 0.5 + 0.5, 0.0, 1.0); }
vec3 horizonColor(vec3 d){
  float ts = skyToSun(d);
  vec3 c = mix(uHorAway, uHorAway * 1.25 + vec3(0.05, 0.03, 0.02), smoothstep(0.2, 0.75, ts));
  c = mix(c, uHor * vec3(1.9, 1.55, 1.2), pow(ts, 6.0));
  c = mix(c, vec3(1.0, 0.60, 0.24) * 3.4, pow(ts, 34.0));
  return c;
}
`;
function Oy() {
  let e = new Uint8Array(262144),
    t = 2654435769,
    n = () => ((t ^= t << 13), (t >>>= 0), (t ^= t >>> 17), (t ^= t << 5), (t >>>= 0), t / 4294967296);
  for (let o = 0; o < 256 * 256; o++)
    ((e[o * 4] = n() * 256), (e[o * 4 + 1] = n() * 256), (e[o * 4 + 2] = n() * 256), (e[o * 4 + 3] = 255));
  let s = new ui(e, 256, 256, _n, yi);
  return (
    (s.wrapS = s.wrapT = Is),
    (s.magFilter = s.minFilter = Zt),
    (s.generateMipmaps = !1),
    (s.colorSpace = hi),
    (s.needsUpdate = !0),
    s
  );
}
var H6 = `
// CHOKEPOINT_SKY
precision highp float;
varying vec3 vDir;
uniform float uTime, uEnv, uFlash;
uniform vec3 uFlashDir;
${Ug}
${Ng}

void main(){
  vec3 d = normalize(vDir);
  float h = max(d.y, 0.0);
  float mu = dot(d, uSunDir);
  float s = max(mu, 0.0);
  float ts = skyToSun(d);

  // ---- clear sky behind / below the deck ----
  vec3 hc = horizonColor(d);
  vec3 midC = mix(vec3(0.15, 0.24, 0.36), vec3(0.72, 0.50, 0.34), pow(ts, 3.0));   // pale band above the fire
  vec3 clearC = mix(hc, midC, smoothstep(0.0, 0.17, h));
  clearC = mix(clearC, vec3(0.085, 0.145, 0.24), smoothstep(0.10, 0.5, h));
  // aureole (mie glow round the sun)
  clearC += uSunCol * vec3(1.0, 0.86, 0.68) * (pow(s, 8.0) * 0.14 + pow(s, 64.0) * 0.55 + pow(s, 600.0) * 2.2 + pow(s, 6000.0) * 14.0);

  // ---- cloud deck ----
  vec2 cuv = d.xz / (h + 0.10) * vec2(0.62, 0.95);          // rolls of cloud run roughly east-west
  vec2 wind = vec2(-0.012, 0.004) * uTime;
  vec2 q = cuv + wind;
  float warp = fbm3(q * 0.45 + 7.1);
  vec2 qq = q + (warp - 0.5) * 1.3;
  float dens = fbm5(qq);
  // rippled underside (ridged detail), fading with distance so the horizon does not alias
  float ridg = 1.0 - abs(2.0 * fbm3(qq * 3.1 + 5.0) - 1.0);
  dens = dens * 0.86 + (ridg - 0.6) * 0.16 * smoothstep(0.03, 0.25, h);
  float big = n2(q * 0.19 + 3.7);
  float body = dens * 0.74 + big * 0.36;
  float cov = smoothstep(0.31, 0.50, body);
  // the deck ends above the eastern horizon: clear, burning gap toward the sun; almost down to the sea elsewhere
  float edge = mix(0.030, 0.285, pow(ts, 1.7));
  float rag = (n2(q * 0.9 + 11.0) - 0.5) * 0.16 + (dens - 0.5) * 0.10;
  float deck = smoothstep(edge - 0.035, edge + 0.11, h + rag * (0.35 + ts));
  cov *= deck;
  // the sun always burns through a ragged hole in the gap, never sits behind solid cloud
  float hole = smoothstep(0.972, 0.9985, mu + (dens - 0.5) * 0.012);
  cov *= 1.0 - 0.93 * hole;
  // thin scud drifting in the gap (veils the sun a little, catches fire)
  float scud = smoothstep(0.55, 0.85, fbm3(q * vec2(0.55, 1.9) + 31.0)) * (1.0 - deck) * smoothstep(0.02, 0.10, h) * 0.55 * (1.0 - 0.8 * hole);

  // lighting: density gradient toward the sun = self shadowing of the underside relief
  vec2 sd = normalize(uSunDir.xz);
  float densS = fbm5(qq + sd * 0.22);
  float relief = clamp((dens - densS) * 4.5 + 0.5, 0.0, 1.0);
  float thick = smoothstep(0.40, 0.72, body);
  vec3 cool = mix(vec3(0.155, 0.195, 0.255), vec3(0.030, 0.042, 0.064), thick);       // slate, darker where the deck is thick
  cool *= 0.55 + 0.9 * relief * relief;
  cool += vec3(0.07, 0.10, 0.15) * pow(1.0 - thick, 3.0);                             // thin spots let cold light through
  // warm light raking the underside from the gap: strongest near the sun and near the deck edge
  float nearSun = pow(ts, 5.0) * exp(-max(h - edge, 0.0) * 4.5) * 0.9 + pow(s, 7.0) * 0.9;
  vec3 warm = (uHor * vec3(1.30, 0.66, 0.40)) * nearSun * (0.05 + 2.2 * relief * relief * relief) * 1.15;
  // burning rim where cloud thins at the edge of the gap
  float rim = cov * (1.0 - cov) * 4.0;
  warm += uSunCol * rim * pow(ts, 4.0) * (0.5 + 1.6 * pow(s, 6.0)) * (1.0 - 0.85 * hole);
  vec3 cloudC = cool + warm;
  // sheet lightning inside the deck
  float fl = uFlash * pow(max(dot(d, uFlashDir), 0.0), 5.0);
  cloudC += vec3(0.55, 0.68, 1.0) * fl * (0.4 + 2.2 * dens * dens);
  // aerial perspective: far cloud melts into the horizon colour
  cloudC = mix(cloudC, hc * 0.55 + cloudC * 0.45, exp(-h * 11.0));

  vec3 col = mix(clearC, cloudC, cov * 0.985);
  vec3 scudC = mix(vec3(0.10, 0.11, 0.14), uHor * 1.5, pow(ts, 3.0)) + uSunCol * pow(s, 24.0) * 2.0;
  col = mix(col, scudC, scud);

  // sun disk (not in the environment capture: the directional light is the sun there)
  float veil = (1.0 - cov * 0.92) * (1.0 - scud * 0.7);
  float disk = smoothstep(0.999905, 0.999955, mu);
  col += vec3(1.0, 0.80, 0.52) * disk * 110.0 * veil * (1.0 - uEnv);

  // below the horizon: sea haze / ground bounce (mostly hidden by geometry)
  if (d.y < 0.0) {
    float t = clamp(-d.y * 5.0, 0.0, 1.0);
    vec3 low = mix(uHorAway * 0.42, vec3(0.060, 0.064, 0.070), uEnv);
    low += uHor * 0.55 * pow(ts, 6.0) * exp(d.y * 7.0);
    col = mix(hc + uSunCol * pow(s, 48.0) * 1.5, low, smoothstep(0.0, 1.0, t));
  }
  // keep the PMREM free of fireflies
  col = mix(col, min(col, vec3(6.0)), uEnv);
  gl_FragColor = vec4(max(col, vec3(0.0)), 1.0);
}`,
  V6 = `
varying vec3 vDir;
void main(){ vDir = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); gl_Position = p.xyww; }`;
function W6(i) {
  return {
    uIsotopeTime: { value: 0 },
    uIsotopeFlash: { value: 0 },
    uCanopySheet: { value: 0 },
    uCanopySection: { value: 0 },
    uChasmGust: { value: 0 },
    uChasmDrift: { value: new Ae() },
    uChasmWhiteout: { value: 0 },
    tNoise: { value: i },
    uTime: { value: 0 },
    uEnv: { value: 0 },
    uFlash: { value: 0 },
    uFlashDir: { value: new W(-0.5, 0.5, -0.7).normalize() },
    uSunDir: { value: Mn.dir.clone() },
    uZen: { value: en.zenith.clone() },
    uHor: { value: en.horizon.clone() },
    uHorAway: { value: en.horizonAway.clone() },
    uSunCol: { value: Mn.color.clone() },
  };
}
function Hy(i) {
  let e = new zn({
      name: 'chokepoint-sky',
      side: Ki,
      depthWrite: !1,
      depthTest: !0,
      fog: !1,
      toneMapped: !1,
      uniforms: W6(i),
      vertexShader: V6,
      fragmentShader: H6,
    }),
    t = new un(2, 2, 2),
    n = new Qe(t, e);
  return (
    (n.name = 'sky'),
    (n.frustumCulled = !1),
    (n.renderOrder = -1e3),
    (n.castShadow = !1),
    (n.receiveShadow = !1),
    (n.matrixAutoUpdate = !1),
    { mesh: n, material: e, geometry: t }
  );
}
function Vy(i, e) {
  let t = new ia(i),
    n = e.material.clone();
  ((n.uniforms.tNoise.value = e.material.uniforms.tNoise.value), (n.uniforms.uEnv.value = 1));
  let s = new ir(),
    o = new Qe(e.geometry, n);
  ((o.frustumCulled = !1), s.add(o));
  let r = t.fromScene(s, 0, 0.1, 100);
  return (n.dispose(), t.dispose(), r);
}
var Wy = '// CHOKEPOINT_SHADOW',
  xf = null;
function Gy(i, e, t, n, s) {
  let o = Mn.dir.clone().normalize(),
    r = e.clone().add(t).multiplyScalar(0.5);
  (i.target.position.copy(r),
    i.position.copy(r).addScaledVector(o, 200),
    i.updateMatrixWorld(!0),
    i.target.updateMatrixWorld(!0));
  let a = new Ye().lookAt(i.position, r, new W(0, 1, 0));
  (a.setPosition(i.position), a.invert());
  let l = new W(),
    c = 1 / 0,
    u = -1 / 0,
    h = 1 / 0,
    f = -1 / 0,
    p = 1 / 0,
    d = -1 / 0,
    v = (y, b, m) => {
      for (let A = 0; A < 8; A++)
        (l.set(A & 1 ? b.x : y.x, A & 2 ? b.y : y.y, A & 4 ? b.z : y.z).applyMatrix4(a), m(l));
    };
  (v(e, t, (y) => {
    ((c = Math.min(c, y.x)),
      (u = Math.max(u, y.x)),
      (h = Math.min(h, y.y)),
      (f = Math.max(f, y.y)),
      (p = Math.min(p, -y.z)),
      (d = Math.max(d, -y.z)));
  }),
    v(n, s, (y) => {
      p = Math.min(p, -y.z);
    }));
  let g = i.shadow.camera,
    x = 1;
  return (
    (g.left = c - x),
    (g.right = u + x),
    (g.bottom = h - x),
    (g.top = f + x),
    (g.near = Math.max(1, p - 4)),
    (g.far = d + 4),
    g.updateProjectionMatrix(),
    { width: g.right - g.left, height: g.top - g.bottom, depth: g.far - g.near }
  );
}
function qy(i, { taps: e = 16, searchTaps: t = 8 } = {}) {
  let n = It.shadowmap_pars_fragment;
  xf === null && (xf = n);
  let s = xf,
    o = s.indexOf('float getShadow('),
    r = s.indexOf('vec2 cubeToUV'),
    a = s.lastIndexOf('// cubeToUV()', r);
  if ((a < o && (a = r), o < 0 || r < 0 || r < o))
    return (console.warn('[render] soft shadows: unexpected Three shader chunk layout, keeping stock PCF'), !1);
  let l = `
	${Wy}
	const vec2 SL_FRUSTUM = vec2( ${i.width.toFixed(3)}, ${i.height.toFixed(3)} );   // metres across the shadow map
	const float SL_DEPTH = ${i.depth.toFixed(3)};                                       // metres across the depth range
	float slIGN( vec2 p ) { return fract( 52.9829189 * fract( dot( p, vec2( 0.06711056, 0.00583715 ) ) ) ); }
	vec2 slVogel( int i, int n, float phi ) {
		float r = sqrt( ( float( i ) + 0.5 ) / float( n ) );
		float th = float( i ) * 2.39996323 + phi;
		return r * vec2( cos( th ), sin( th ) );
	}
	float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
		shadowCoord.xyz /= shadowCoord.w;
		vec3 sc = shadowCoord.xyz;
		vec3 dx = dFdx( sc ), dy = dFdy( sc );
		bool inFrustum = sc.x >= 0.0 && sc.x <= 1.0 && sc.y >= 0.0 && sc.y <= 1.0;
		if ( ! ( inFrustum && sc.z <= 1.0 ) ) return 1.0;
		// receiver plane depth bias: depth gradient of the receiver in shadow-map uv space
		float det = dx.x * dy.y - dx.y * dy.x;
		vec2 dz = vec2( 0.0 );
		if ( abs( det ) > 1e-12 ) dz = vec2( dy.y * dx.z - dx.y * dy.z, dx.x * dy.z - dy.x * dx.z ) / det;
		vec2 texel = 1.0 / shadowMapSize;
		float maxSlope = 0.0030 / max( texel.x, texel.y );      // never bias more than ~0.6 m per kernel
		dz = clamp( dz, vec2( - maxSlope ), vec2( maxSlope ) );
		float zr = sc.z + shadowBias - ( abs( dz.x ) * texel.x + abs( dz.y ) * texel.y ) * 0.35;
		float phi = slIGN( gl_FragCoord.xy ) * 6.2831853;
		// --- blocker search ---
		vec2 searchR = ( 0.55 * shadowRadius ) / SL_FRUSTUM;     // metres -> uv
		${skySource.directSun ? `float centerDepth = unpackRGBAToDepth( texture2D( shadowMap, sc.xy ) );
		float centerBlocker = centerDepth < zr ? 1.0 : 0.0;
		float blk = centerDepth * centerBlocker, nb = centerBlocker;` : 'float blk = 0.0, nb = 0.0;'}
		for ( int i = 0; i < ${t}; i ++ ) {
			vec2 o = slVogel( i, ${t}, phi ) * searchR;
			float d = unpackRGBAToDepth( texture2D( shadowMap, sc.xy + o ) );
			float z = zr + dot( o, dz );
			if ( d < z ) { blk += d; nb += 1.0; }
		}
		if ( nb < 0.5 ) return 1.0;
		float avg = blk / nb;
		// --- penumbra: grows with blocker distance (sun half-angle scaled up for look) ---
		float distM = max( zr - avg, 0.0 ) * SL_DEPTH;
		float penM = clamp( distM * ${skySource.directSun ? 0.00465 : 0.022} * shadowRadius, 0.012 * shadowRadius, 0.60 * shadowRadius );
		vec2 filtR = max( vec2( penM ) / SL_FRUSTUM, texel * 1.25 );
		float lit = 0.0;
		for ( int i = 0; i < ${e}; i ++ ) {
			vec2 o = slVogel( i, ${e}, phi + 1.7 ) * filtR;
			float d = unpackRGBAToDepth( texture2D( shadowMap, sc.xy + o ) );
			lit += step( zr + dot( o, dz ), d );
		}
		lit /= float( ${e} );
		// fade to lit at the very edge of the map so the frustum border never shows
		vec2 e = min( sc.xy, 1.0 - sc.xy );
		lit = mix( 1.0, lit, smoothstep( 0.0, 0.02, min( e.x, e.y ) ) );
		return mix( 1.0, lit, shadowIntensity );
	}

	`;
  return ((It.shadowmap_pars_fragment = s.slice(0, o) + l + s.slice(a)), !0);
}
function Xy() {
  xf !== null && (It.shadowmap_pars_fragment = xf);
}
var Yy = Wy;
var Bg = '// CHOKEPOINT_POST',
  n1 = '0.05',
  Zy = '0.05',
  G6 = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
  Js = `
varying vec2 vUv;
float ign(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
float hash12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float luma(vec3 c){ return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
`,
  Og = `
uniform sampler2D tAdapt; uniform float uExposure, uKey, uMinE, uMaxE, uAuto;
float slExposure(){ float a = texture2D(tAdapt, vec2(0.5)).r; return uExposure * mix(1.0, clamp(pow(uKey / max(a, 1e-4), 0.85), uMinE, uMaxE), uAuto); }
`,
  q6 = `${Js}
uniform sampler2D tDepth;
void main(){ gl_FragDepth = texture2D(tDepth, vUv).r; gl_FragColor = vec4(0.0); }`,
  X6 = `${Js}
uniform sampler2D tDepth; uniform float uNear, uFar;
void main(){
  // exact texel fetch: sampling at a texel corner would pick rows unpredictably and band the AO on grazing floors
  ivec2 p = min(ivec2(gl_FragCoord.xy) * 2, textureSize(tDepth, 0) - 1);
  float d = texelFetch(tDepth, p, 0).r;
  float z = d < ${n1} ? 0.01 : (uNear * uFar) / (uFar - d * (uFar - uNear));
  gl_FragColor = vec4(z, 0.0, 0.0, 1.0);
}`,
  Y6 = () => `${Js}
uniform sampler2D tDepthHalf; uniform vec2 uTanHalf, uTexel; uniform float uRadius, uIntensity, uAspect;
vec3 vpos(vec2 uv, float z){ return vec3((uv * 2.0 - 1.0) * uTanHalf * z, -z); }
void main(){
  float z0 = texture2D(tDepthHalf, vUv).r;
  if (z0 < ${Zy} || z0 > 140.0) { gl_FragColor = vec4(1.0); return; }
  vec3 P = vpos(vUv, z0);
  vec2 ox = vec2(uTexel.x, 0.0), oy = vec2(0.0, uTexel.y);
  float zl = texture2D(tDepthHalf, vUv - ox).r, zr = texture2D(tDepthHalf, vUv + ox).r;
  float zd = texture2D(tDepthHalf, vUv - oy).r, zu = texture2D(tDepthHalf, vUv + oy).r;
  vec3 dx = abs(zl - z0) < abs(zr - z0) ? P - vpos(vUv - ox, zl) : vpos(vUv + ox, zr) - P;
  vec3 dy = abs(zd - z0) < abs(zu - z0) ? P - vpos(vUv - oy, zd) : vpos(vUv + oy, zu) - P;
  vec3 n = normalize(cross(dx, dy));
  float R = uRadius * (0.6 + 0.4 * clamp(z0 / 12.0, 0.0, 1.0));
  float rUv = clamp(R / (2.0 * z0 * uTanHalf.y), 3.0 * uTexel.y, 0.14);
  float R2 = R * R;
  float rot = ign(gl_FragCoord.xy) * 6.2831853;
  float sum = 0.0;
  for (int i = 0; i < AO_TAPS; i++) {
    float a = (float(i) + 0.5) / float(AO_TAPS);
    float th = a * 6.2831853 * 3.0 + rot;
    vec2 o = vec2(cos(th), sin(th)) * a * rUv; o.x /= uAspect;
    vec2 uv2 = vUv + o;
    float z2 = texture2D(tDepthHalf, uv2).r;
    vec3 v = vpos(uv2, z2) - P;
    float vv = dot(v, v), vn = dot(v, n);
    float f = max(R2 - vv, 0.0);
    sum += f * f * f * max((vn - (${skySource.directSun ? '0.008 + 0.001 * min(z0, 12.0)' : '0.015 + 0.004 * z0'})) / (vv + 0.004), 0.0);
  }
  float ao = max(0.0, 1.0 - uIntensity * sum * 5.0 / (R2 * R2 * R2 * float(AO_TAPS)));
  ao = mix(ao, 1.0, smoothstep(70.0, 140.0, z0));
  gl_FragColor = vec4(ao, ao, ao, 1.0);
}`,
  $6 = `${Js}
uniform sampler2D tDepthHalf, tShadow;
uniform mat4 uShadowMatrix, uCamWorld;
uniform vec3 uCamPos, uSunRad, uAmb;
uniform vec2 uTanHalf;
uniform float uHasShadow, uMaxDist, uSigma, uFarZ, uFarHaze, uFlicker, uBoxDustDensity;
uniform vec3 uBoxMin, uBoxMax;
${Ng}
float shape(float h){ return 0.30 + 0.70 * exp(-max(h, 0.0) / 5.5); }
float hg(float mu, float g){ float g2 = g * g; return (1.0 - g2) / (12.566371 * pow(max(1.0 + g2 - 2.0 * g * mu, 1e-4), 1.5)); }
float sunVis(vec3 p){
  vec4 sc = uShadowMatrix * vec4(p, 1.0);
  if (sc.x < 0.0 || sc.x > 1.0 || sc.y < 0.0 || sc.y > 1.0 || sc.z > 1.0 || sc.z < 0.0) return 1.0;
  float d = dot(texture2D(tShadow, sc.xy), vec4(0.99609375, 0.99609375 / 256.0, 0.99609375 / 65536.0, 1.0 / 16777216.0));
  return step(sc.z - 0.0006, d);
}
void main(){
  float z = texture2D(tDepthHalf, vUv).r;
  if (z < ${Zy}) { gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0); return; }
  vec3 vd = vec3((vUv * 2.0 - 1.0) * uTanHalf, -1.0);
  float rl = length(vd);
  vec3 rd = normalize(mat3(uCamWorld) * vd);
  float dist = z * rl;
  bool isSky = z > uFarZ * 0.97;
  float maxD = min(dist, isSky ? uMaxDist * 0.55 : uMaxDist);
  float mu = dot(rd, uSunDir);
  // two-lobe phase: tight forward lobe for the gold glow toward the sun + a broad lobe so side-lit shafts stay visible
  float ph = min(hg(mu, 0.78) * 0.55 + hg(mu, 0.25) * 0.45, 1.15);
  float j = ign(gl_FragCoord.xy);
  vec3 acc = vec3(0.0); float T = 1.0; float tPrev = 0.0;
  for (int i = 0; i < VOL_STEPS; i++) {
    float f = (float(i) + 1.0) / float(VOL_STEPS);
    float t1 = maxD * f * (0.35 + 0.65 * f);              // denser sampling near the eye
    float ds = t1 - tPrev;
    vec3 p = uCamPos + rd * (tPrev + ds * j);
    float sh = uHasShadow > 0.5 ? sunVis(p) : 1.0;
    // dusty interior (the shed): thicker air so sun shafts through doors, louvres and roof holes read; less sky ambient
    vec3 bq = step(uBoxMin, p) * step(p, uBoxMax); float inb = bq.x * bq.y * bq.z;
    float ext = uSigma * shape(p.y) * (1.0 + uBoxDustDensity * inb);
    float Ti = exp(-ext * ds);
    // art direction: beams near the eye read strongly (shafts between stacks), the far field stays a restrained veil
    float nearW = mix(2.3, 0.55, smoothstep(4.0, 85.0, tPrev + ds * j));
    vec3 src = uSunRad * (ph * sh * mix(nearW, 1.6, inb)) + uAmb * (0.40 + 0.60 * sh) * mix(1.0, 0.22, inb);
    acc += T * src * (1.0 - Ti);
    T *= Ti; tPrev = t1;
  }
  // analytic continuation for far geometry (ship, cranes, skyline): fades into the horizon colour of that direction
  if (!isSky && dist > uMaxDist) {
    float h1 = uCamPos.y + rd.y * uMaxDist, h2 = uCamPos.y + rd.y * dist;
    float tau = uSigma * uFarHaze * (dist - uMaxDist) * 0.5 * (shape(h1) + shape(h2));
    float Tf = exp(-tau);
    vec3 hc = horizonColor(rd) * 0.50 + uAmb * 0.6;
    acc += T * hc * (1.0 - Tf);
    T *= Tf;
  }
  gl_FragColor = vec4(acc, T);
}`,
  $y = `${Js}
uniform sampler2D tSrc, tDepthHalf; uniform vec2 uDir;
void main(){
  float z0 = texture2D(tDepthHalf, vUv).r;
  float zc = min(z0, 300.0);
  vec4 acc = vec4(0.0); float ws = 0.0;
  for (int i = -3; i <= 3; i++) {
    vec2 uv = vUv + uDir * float(i);
    float z = min(texture2D(tDepthHalf, uv).r, 300.0);
    float w = (1.0 - abs(float(i)) * 0.22) * max(0.0, 1.0 - abs(z - zc) / (BLUR_TOL * zc + 0.02));
    acc += texture2D(tSrc, uv) * w; ws += w;
  }
  gl_FragColor = ws > 1e-4 ? acc / ws : texture2D(tSrc, vUv);
}`,
  Z6 = `${Js}
uniform sampler2D tColor, tDepth, tDepthHalf, tAO, tVol;
uniform vec2 uHalfRes; uniform float uNear, uFar, uAoOn, uVolOn, uAoStrength;
${Og}
void main(){
  vec3 col = max(texture2D(tColor, vUv).rgb, vec3(0.0));
  float d = texture2D(tDepth, vUv).r;
  if (d >= ${n1}) {
    float z = (uNear * uFar) / (uFar - d * (uFar - uNear));
    // joint bilateral upsample of the half-res buffers
    vec2 hp = vUv * uHalfRes - 0.5; vec2 f = fract(hp); vec2 base = (floor(hp) + 0.5) / uHalfRes; vec2 tx = 1.0 / uHalfRes;
    float ao = 0.0; vec4 vol = vec4(0.0); float ws = 0.0;
    float zc = min(z, 300.0);
    for (int k = 0; k < 4; k++) {
      vec2 o = vec2(float(k & 1), float(k >> 1));
      vec2 uv = base + o * tx;
      float zh = min(texture2D(tDepthHalf, uv).r, 300.0);
      float w = (o.x > 0.5 ? f.x : 1.0 - f.x) * (o.y > 0.5 ? f.y : 1.0 - f.y);
      w *= 1.0 / (0.015 + abs(zh - zc) / zc) ;
      w = max(w, 1e-5);
      ao += texture2D(tAO, uv).r * w; vol += texture2D(tVol, uv) * w; ws += w;
    }
    ao /= ws; vol /= ws;
    if (uAoOn > 0.5 && d < 0.99999) {
      // occlusion belongs to ambient light: fade it out on brightly lit pixels so sunlit surfaces never get dirty halos
      float lit = smoothstep(0.16, 0.85, luma(col) * slExposure());
      float a = mix(1.0, ao, uAoStrength * (1.0 - 0.8 * lit));
      col *= mix(vec3(a), vec3(1.0), vec3(0.0, 0.03, 0.07));      // faintly cool occlusion
    }
    if (uVolOn > 0.5) col = col * vol.a + vol.rgb;
  }
  gl_FragColor = vec4(col, 1.0);
}`,
  j6 = `${Js}
uniform sampler2D tColor, tDepth; uniform mat4 uInvViewProj, uPrevViewProj; uniform float uShutter; uniform vec2 uRes;
void main(){
  vec4 c0 = texture2D(tColor, vUv);
  float d = texture2D(tDepth, vUv).r;
  if (d < ${n1}) { gl_FragColor = c0; return; }
  vec4 wp = uInvViewProj * vec4(vUv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0); wp /= wp.w;
  vec4 pc = uPrevViewProj * wp;
  vec2 puv = pc.xy / max(pc.w, 1e-4) * 0.5 + 0.5;
  vec2 vel = (vUv - puv) * uShutter;
  float len = length(vel);
  if (pc.w <= 0.0 || len * uRes.y < 0.75) { gl_FragColor = c0; return; }
  vel *= min(1.0, 0.018 / len);
  float j = ign(gl_FragCoord.xy) - 0.5;
  vec3 acc = c0.rgb; float ws = 1.0;
  for (int i = 0; i < 9; i++) {
    vec2 uv = vUv + vel * ((float(i) + 0.5 + j) / 9.0 - 0.5);
    float w = texture2D(tDepth, uv).r < ${n1} ? 0.0 : 1.0;
    acc += texture2D(tColor, uv).rgb * w; ws += w;
  }
  gl_FragColor = vec4(acc / ws, 1.0);
}`,
  J6 = `${Js}
uniform sampler2D tSrc; uniform vec2 uTexel; uniform float uFirst;
vec3 s(vec2 o){ return min(max(texture2D(tSrc, vUv + o * uTexel).rgb, vec3(0.0)), vec3(400.0)); }
float kw(vec3 c){ return 1.0 / (1.0 + luma(c) * 0.08); }
void main(){
  vec3 a = s(vec2(-2.0, 2.0)), b = s(vec2(0.0, 2.0)), c = s(vec2(2.0, 2.0));
  vec3 d = s(vec2(-2.0, 0.0)), e = s(vec2(0.0, 0.0)), f = s(vec2(2.0, 0.0));
  vec3 g = s(vec2(-2.0, -2.0)), h = s(vec2(0.0, -2.0)), i = s(vec2(2.0, -2.0));
  vec3 j = s(vec2(-1.0, 1.0)), k = s(vec2(1.0, 1.0)), l = s(vec2(-1.0, -1.0)), m = s(vec2(1.0, -1.0));
  vec3 col;
  if (uFirst > 0.5) {
    // partial Karis average on the first downsample: tames fireflies without killing the sun
    vec3 g0 = (a + b + d + e) * 0.25, g1 = (b + c + e + f) * 0.25, g2 = (d + e + g + h) * 0.25, g3 = (e + f + h + i) * 0.25, g4 = (j + k + l + m) * 0.25;
    float w0 = kw(g0) * 0.125, w1 = kw(g1) * 0.125, w2 = kw(g2) * 0.125, w3 = kw(g3) * 0.125, w4 = kw(g4) * 0.5;
    col = (g0 * w0 + g1 * w1 + g2 * w2 + g3 * w3 + g4 * w4) / (w0 + w1 + w2 + w3 + w4);
  } else {
    col = e * 0.125 + (a + c + g + i) * 0.03125 + (b + d + f + h) * 0.0625 + (j + k + l + m) * 0.125;
  }
  gl_FragColor = vec4(col, 1.0);
}`,
  K6 = `${Js}
uniform sampler2D tLow, tHigh; uniform vec2 uTexel; uniform float uMix;
void main(){
  vec2 o = uTexel;
  vec3 t = texture2D(tLow, vUv).rgb * 4.0;
  t += (texture2D(tLow, vUv + vec2(o.x, 0.0)).rgb + texture2D(tLow, vUv - vec2(o.x, 0.0)).rgb + texture2D(tLow, vUv + vec2(0.0, o.y)).rgb + texture2D(tLow, vUv - vec2(0.0, o.y)).rgb) * 2.0;
  t += texture2D(tLow, vUv + o).rgb + texture2D(tLow, vUv - o).rgb + texture2D(tLow, vUv + vec2(o.x, -o.y)).rgb + texture2D(tLow, vUv + vec2(-o.x, o.y)).rgb;
  t *= 1.0 / 16.0;
  gl_FragColor = vec4(mix(texture2D(tHigh, vUv).rgb, t, uMix), 1.0);
}`,
  Q6 = `${Js}
uniform sampler2D tSrc; uniform vec2 uDir; uniform float uThreshold;
${Og}
void main(){
  float thr = uThreshold / max(slExposure(), 0.2);
  vec3 acc = vec3(0.0); float ws = 0.0;
  for (int i = -7; i <= 7; i++) {
    float x = float(i); float w = exp(-x * x / 18.0);
    vec3 c = texture2D(tSrc, vUv + uDir * x).rgb;
    c = max(c - vec3(thr), vec3(0.0));
    acc += c * w; ws += w;
  }
  gl_FragColor = vec4(acc / ws, 1.0);
}`,
  eA = `${Js}
uniform sampler2D tPrev, tLum, tDepth; uniform vec2 uSunUv; uniform float uSunOn, uRate, uVisRate, uAspect;
void main(){
  float ls = 0.0, ws = 0.0;
  for (int y = 0; y < 5; y++) for (int x = 0; x < 7; x++) {
    vec2 uv = (vec2(float(x), float(y)) + 0.5) / vec2(7.0, 5.0);
    vec2 c = uv - 0.5;
    float w = 1.0 - 0.75 * smoothstep(0.1, 0.55, length(c));       // centre-weighted metering
    float l = luma(texture2D(tLum, uv).rgb);
    ls += log(max(l, 1e-4)) * w; ws += w;
  }
  float avg = clamp(exp(ls / ws), 0.002, 40.0);
  float vis = 0.0;
  for (int i = 0; i < 12; i++) {
    float r = sqrt((float(i) + 0.5) / 12.0) * 0.011; float th = float(i) * 2.39996323;
    vec2 uv = uSunUv + vec2(cos(th) / uAspect, sin(th)) * r;
    if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) vis += 1.0;
    else vis += step(0.99999, texture2D(tDepth, uv).r);
  }
  vis = vis / 12.0 * uSunOn;
  vec4 prev = texture2D(tPrev, vec2(0.5));
  float a = mix(prev.r, avg, uRate);
  if (!(a > 0.0) || a > 1e4) a = avg;                                 // NaN / first-frame guard
  float v = mix(prev.g, vis, uVisRate);
  if (!(v >= 0.0)) v = vis;
  gl_FragColor = vec4(a, v, 0.0, 1.0);
}`,
  tA = `${Js}
${Ug}
uniform float uAspect;
void main(){
  vec2 p = vUv * vec2(uAspect, 1.0);
  float acc = 0.0;
  for (int i = 0; i < 70; i++) {
    float fi = float(i);
    vec2 c = vec2(hash12(vec2(fi, 1.7)), hash12(vec2(fi, 9.2))) * vec2(uAspect, 1.0);
    float sz = mix(0.012, 0.085, pow(hash12(vec2(fi, 4.4)), 3.0));
    float r = length(p - c) / sz;
    float disc = smoothstep(1.0, 0.86, r) * (0.35 + 0.65 * smoothstep(0.35, 0.98, r));
    acc += disc * mix(0.15, 0.7, hash12(vec2(fi, 6.1)));
  }
  float smudge = fbm5(vUv * vec2(5.0, 9.0) + 3.0) * fbm3(vUv * 2.3 + 9.0);
  float streaks = pow(n2(vec2(vUv.x * 90.0, vUv.y * 2.0)), 4.0) * 0.25;
  float v = acc * 0.55 + smudge * 0.9 + streaks;
  v *= 0.45 + 0.9 * smoothstep(0.15, 0.75, length(vUv - 0.5));
  gl_FragColor = vec4(vec3(v) * vec3(1.0, 0.96, 0.9), 1.0);
}`,
  nA = `${Js}
uniform sampler2D tScene, tBloom, tBlur, tStreak, tDirt;
${Og}
uniform vec3 uSunCol;
uniform vec2 uSunUv;
uniform float uTime, uAspect, uBloom, uDirt, uStreak, uFlare, uCA, uVignette;
uniform float uDamage, uLowHealth, uAds, uFlash, uFade, uSaturation, uSunOn, uThunder, uAgxMix;

// ---- AgX (Filament/Blender fit, as in three.js) ----
const mat3 SL_REC2020_TO_SRGB = mat3(vec3(1.6605, -0.1246, -0.0182), vec3(-0.5876, 1.1329, -0.1006), vec3(-0.0728, -0.0083, 1.1187));
const mat3 SL_SRGB_TO_REC2020 = mat3(vec3(0.6274, 0.0691, 0.0164), vec3(0.3293, 0.9195, 0.0880), vec3(0.0433, 0.0113, 0.8956));
vec3 slAgxContrast(vec3 x){ vec3 x2 = x * x; vec3 x4 = x2 * x2; return 15.5 * x4 * x2 - 40.14 * x4 * x + 31.96 * x4 - 6.868 * x2 * x + 0.4298 * x2 + 0.1191 * x - 0.00232; }
vec3 slAgx(vec3 color){
  const mat3 inset = mat3(vec3(0.856627153315983, 0.137318972929847, 0.11189821299995), vec3(0.0951212405381588, 0.761241990602591, 0.0767994186031903), vec3(0.0482516061458583, 0.101439036467562, 0.811302368396859));
  const mat3 outset = mat3(vec3(1.1271005818144368, -0.1413297634984383, -0.14132976349843826), vec3(-0.11060664309660323, 1.157823702216272, -0.11060664309660294), vec3(-0.016493938717834573, -0.016493938717834257, 1.2519364065950405));
  const float minEv = -12.47393, maxEv = 4.026069;
  color = inset * (SL_SRGB_TO_REC2020 * color);
  color = clamp((log2(max(color, 1e-10)) - minEv) / (maxEv - minEv), 0.0, 1.0);
  color = slAgxContrast(color);
  // "punchy"-style look: a little more contrast and chroma than the base AgX rendering
  float l = dot(color, vec3(0.2126, 0.7152, 0.0722));
  color = pow(max(color, vec3(0.0)), vec3(LOOK_POWER));
  color = l + (color - l) * LOOK_SAT;
  color = outset * color;
  color = pow(max(color, vec3(0.0)), vec3(2.2));
  return clamp(SL_REC2020_TO_SRGB * color, 0.0, 1.0);
}
vec3 slRRTODT(vec3 v){ vec3 a = v * (v + 0.0245786) - 0.000090537; vec3 b = v * (0.983729 * v + 0.4329510) + 0.238081; return a / b; }
vec3 slAces(vec3 c){
  const mat3 inM = mat3(vec3(0.59719, 0.07600, 0.02840), vec3(0.35458, 0.90834, 0.13383), vec3(0.04823, 0.01566, 0.83777));
  const mat3 outM = mat3(vec3(1.60475, -0.10208, -0.00327), vec3(-0.53108, 1.10813, -0.07276), vec3(-0.07367, -0.00605, 1.07602));
  return clamp(outM * slRRTODT(inM * (c * 1.3)), 0.0, 1.0);
}
vec3 toSRGB(vec3 c){ return mix(c * 12.92, 1.055 * pow(max(c, vec3(0.0)), vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), c)); }

vec3 flare(vec2 uv, vec2 sun, float vis){
  vec2 asp = vec2(uAspect, 1.0);
  vec2 p = (uv - 0.5) * asp, s = (sun - 0.5) * asp;
  vec2 dv = p - s; float r = length(dv);
  vec3 c = vec3(0.0);
  // veiling glare + a few soft diffraction spikes
  float ang = atan(dv.y, dv.x);
  float spikes = pow(abs(cos(ang * 3.0 + 0.4)), 24.0) + 0.6 * pow(abs(cos(ang * 4.0 - 1.1)), 40.0);
  c += uSunCol * (0.020 / (r * r * 9.0 + 0.010) + 0.10 * exp(-r * 3.2));
  c += uSunCol * spikes * 0.30 * exp(-r * 5.5);
  // ghosts along the sun -> centre axis
  vec3 g = vec3(0.0);
  float k0 = length(p + s * 0.38);  g += vec3(0.30, 0.75, 0.55) * smoothstep(0.085, 0.06, k0) * 0.050;
  float k1 = length(p + s * 0.82);  g += vec3(0.85, 0.45, 0.25) * smoothstep(0.045, 0.030, k1) * 0.075;
  float k2 = length(p + s * 1.35);  g += vec3(0.35, 0.50, 0.95) * smoothstep(0.17, 0.12, k2) * (0.4 + 0.6 * smoothstep(0.05, 0.16, k2)) * 0.040;
  float k3 = length(p - s * 0.45);  g += vec3(0.80, 0.70, 0.35) * smoothstep(0.030, 0.018, k3) * 0.060;
  // halo ring opposite the sun
  float hr = length(p + s * 0.15);
  g += vec3(0.45, 0.55, 0.85) * exp(-pow((hr - 0.52) * 16.0, 2.0)) * 0.035 * smoothstep(0.1, 0.5, length(s));
  c += g * uSunCol * 2.4;
  return c * vis;
}

void main(){
  vec2 c = vUv - 0.5;
  float r2 = dot(c * vec2(uAspect, 1.0), c * vec2(uAspect, 1.0)) / (0.25 * (uAspect * uAspect + 1.0));   // 0 centre .. 1 corner
  vec4 ad = texture2D(tAdapt, vec2(0.5));
  // radial chromatic aberration (tiny; grows a little when hurt)
  vec2 off = c * r2 * (uCA + uDamage * 0.006);
  vec3 col = vec3(texture2D(tScene, vUv + off).r, texture2D(tScene, vUv).g, texture2D(tScene, vUv - off).b);
  // ADS: soften the periphery
  vec3 soft = texture2D(tBlur, vUv).rgb;
  col = mix(col, soft, uAds * 0.75 * smoothstep(0.22, 0.85, r2));
  // bloom (energy conserving mix), lens dirt, anamorphic streak
  vec3 bloom = texture2D(tBloom, vUv).rgb;
  vec3 dirt = texture2D(tDirt, vUv).rgb;
  col = mix(col, bloom, uBloom);
  col += bloom * dirt * uDirt;
  col += texture2D(tStreak, vUv).rgb * vec3(0.45, 0.62, 1.0) * uStreak;
  // sun glare + flare (occlusion-tested)
  float vis = ad.g * uSunOn;
  if (vis > 0.002) { vec3 fl = flare(vUv, uSunUv, vis) * uFlare; col += fl * (1.0 + dirt * 1.5); }
  // exposure: manual * eye adaptation
  col *= slExposure();
  col += vec3(1.0, 0.97, 0.9) * uFlash * 2.5;
  // filmic curve: ACES (Hill fit) for punch and burning oranges, pulled toward AgX so highlights roll off to white
  col = mix(slAces(col), slAgx(col), uAgxMix);

  // ---- grade (display-linear) ----
  float l = luma(col);
  // split tone: teal shadows, warm highlights
  vec3 sh = vec3(0.80, 1.01, 1.13), hi = vec3(1.07, 1.0, 0.90);
  col *= mix(sh, hi, smoothstep(0.03, 0.55, l));
  // gentle S-curve
  col = mix(col, col * col * (3.0 - 2.0 * col), 0.22);
  // lifted, slightly teal blacks
  col = col * 0.988 + vec3(0.006, 0.0085, 0.011);
  // saturation (gameplay driven)
  float sat = uSaturation * (1.0 - 0.65 * uLowHealth) * (1.0 - 0.5 * uDamage);
  l = luma(col);
  col = mix(vec3(l), col, sat);
  // vignette: base + low health + ADS tightening
  float vig = uVignette + uLowHealth * 0.55 + uAds * 0.22;
  float vr = smoothstep(0.15 - uAds * 0.08, 1.05, r2);
  col *= 1.0 - vig * vr * vr * (3.0 - 2.0 * vr) ;
  // damage: red-edged pulse
  float edge = smoothstep(0.18, 1.0, r2);
  col = mix(col, vec3(0.55, 0.02, 0.01) * (0.35 + l), clamp(uDamage * edge * 0.85 + uLowHealth * edge * edge * 0.25 * (0.75 + 0.25 * sin(uTime * 5.0)), 0.0, 1.0));
  col *= 1.0 - uFade;
  col = toSRGB(clamp(col, 0.0, 1.0));
  gl_FragColor = vec4(col, dot(col, vec3(0.299, 0.587, 0.114)));
}`,
  iA = `${Js}
uniform sampler2D tSrc; uniform vec2 uTexel; uniform float uTime, uGrain, uSharpen, uFxaa;
void main(){
  vec4 M = texture2D(tSrc, vUv);
  vec3 col = M.rgb;
  vec4 NW = texture2D(tSrc, vUv + vec2(-1.0, -1.0) * uTexel), NE = texture2D(tSrc, vUv + vec2(1.0, -1.0) * uTexel);
  vec4 SW = texture2D(tSrc, vUv + vec2(-1.0, 1.0) * uTexel), SE = texture2D(tSrc, vUv + vec2(1.0, 1.0) * uTexel);
  float lMin = min(M.a, min(min(NW.a, NE.a), min(SW.a, SE.a)));
  float lMax = max(M.a, max(max(NW.a, NE.a), max(SW.a, SE.a)));
  float contrast = lMax - lMin;
  if (uFxaa > 0.5 && contrast > max(0.0312, lMax * 0.10)) {
    vec2 dir = vec2(-((NW.a + NE.a) - (SW.a + SE.a)), (NW.a + SW.a) - (NE.a + SE.a));
    float dirReduce = max((NW.a + NE.a + SW.a + SE.a) * 0.03125, 0.0078125);
    float rcp = 1.0 / (min(abs(dir.x), abs(dir.y)) + dirReduce);
    dir = clamp(dir * rcp, vec2(-8.0), vec2(8.0)) * uTexel;
    vec4 A = 0.5 * (texture2D(tSrc, vUv + dir * (1.0 / 3.0 - 0.5)) + texture2D(tSrc, vUv + dir * (2.0 / 3.0 - 0.5)));
    vec4 B = A * 0.5 + 0.25 * (texture2D(tSrc, vUv - dir * 0.5) + texture2D(tSrc, vUv + dir * 0.5));
    col = (B.a < lMin || B.a > lMax) ? A.rgb : B.rgb;
  }
  // light unsharp mask, backed off on strong edges (those belong to FXAA)
  vec3 blur = (NW.rgb + NE.rgb + SW.rgb + SE.rgb) * 0.25;
  col += (M.rgb - blur) * uSharpen * (1.0 - smoothstep(0.04, 0.22, contrast));
  // animated, luminance-weighted film grain
  vec2 seed = gl_FragCoord.xy + fract(uTime * vec2(7.31, 3.17)) * vec2(311.7, 173.3);
  float g = hash12(seed) + hash12(seed + 57.3) - 1.0;
  float l = dot(col, vec3(0.299, 0.587, 0.114));
  col += g * uGrain * mix(1.0, 0.30, smoothstep(0.25, 0.9, l)) * (0.35 + 0.65 * smoothstep(0.0, 0.08, l));
  // dither against banding in the sky gradients
  col += (hash12(gl_FragCoord.xy * 1.37 + 11.0) + hash12(gl_FragCoord.xy * 0.71 + 3.0) - 1.0) / 255.0;
  gl_FragColor = vec4(col, 1.0);
}`;
function jy(i, e, { noiseTex: t }) {
  let n = new nt();
  (n.setAttribute('position', new et(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)),
    n.setAttribute('uv', new et(new Float32Array([0, 0, 2, 0, 0, 2]), 2)));
  let s = new Qe(n, null);
  s.frustumCulled = !1;
  let o = new cr(-1, 1, 1, -1, 0, 1),
    r = [],
    a = (oe, fe, le, R = {}) => {
      let I = new zn({
        name: 'post-' + oe,
        vertexShader: G6,
        fragmentShader: `${Bg} ${oe}
${fe}`,
        uniforms: le,
        depthTest: !1,
        depthWrite: !1,
        blending: ko,
        toneMapped: !1,
        ...R,
      });
      return (r.push(I), I);
    };
  function l(oe, fe) {
    ((s.material = oe), i.setRenderTarget(fe), i.render(s, o));
  }
  let c = js,
    u = yi,
    h = Zt,
    f = Gn,
    p = (oe = c, fe = h, le = {}) => {
      let R = new si(4, 4, {
        type: oe,
        format: _n,
        minFilter: fe,
        magFilter: fe,
        depthBuffer: !1,
        stencilBuffer: !1,
        generateMipmaps: !1,
        ...le,
      });
      return ((R.texture.generateMipmaps = !1), R);
    },
    d = () => e.quality,
    v = () => ({
      uSunDir: { value: Mn.dir.clone() },
      uZen: { value: en.zenith.clone() },
      uHor: { value: en.horizon.clone() },
      uHorAway: { value: en.horizonAway.clone() },
      uSunCol: { value: Mn.color.clone() },
    }),
    g = {
      volSunScale: 0.85,
      volAmbient: 0.2,
      volSigma: 0.0034,
      volMaxDist: 170,
      volFarHaze: 0.42,
      volInteriorDustDensity: 6,
      aoRadius: 0.9,
      aoIntensity: 1.6,
      aoStrength: 0.95,
      bloom: 0.065,
      bloomMix: 0.62,
      dirt: 0.1,
      streak: 0.03,
      streakThreshold: 2.2,
      flare: 0.16,
      key: 0.12,
      minExposure: 0.6,
      maxExposure: 2,
      adaptTau: 1.5,
      agxMix: 0.25,
      ca: 0.0013,
      vignette: 0.3,
      grain: 0.02,
      sharpen: 0.3,
      lookPower: 1.18,
      lookSat: 1.22,
    },
    x = !1;
  try {
    x = !!i.extensions.has('EXT_color_buffer_float');
  } catch {
    x = !1;
  }
  let y = {
      scene: p(c, h),
      motion: p(c, h),
      ldr: p(u, h),
      depthHalf: x ? p(as, f, { format: J0 }) : p(c, f),
      aoA: p(u, f),
      aoB: p(u, f),
      volA: p(c, f),
      volB: p(c, f),
      down: [],
      up: [],
      streakA: p(c, h),
      streakB: p(c, h),
      adapt: [p(c, f), p(c, f)],
      dirt: p(u, h),
      depthCopy: null,
    },
    b = 6;
  for (let oe = 0; oe < b; oe++) y.down.push(p(c, h));
  for (let oe = 0; oe < b - 1; oe++) y.up.push(p(c, h));
  (y.adapt[0].setSize(1, 1), y.adapt[1].setSize(1, 1), y.dirt.setSize(512, 288));
  let m = 0,
    A = 0,
    _ = !1,
    M = { w: 4, h: 4, hw: 2, hh: 2 },
    E = {
      tAdapt: { value: null },
      uExposure: { value: 1 },
      uKey: { value: g.key },
      uMinE: { value: g.minExposure },
      uMaxE: { value: g.maxExposure },
      uAuto: { value: 1 },
    },
    w = a(
      'depthcopy',
      q6,
      { tDepth: { value: null } },
      { depthTest: !0, depthWrite: !0, depthFunc: q0, colorWrite: !1 },
    ),
    S = a('depthhalf', X6, { tDepth: { value: null }, uNear: { value: 0.08 }, uFar: { value: 900 } }),
    z = a(
      'ao',
      Y6(),
      {
        tDepthHalf: { value: y.depthHalf.texture },
        uTanHalf: { value: new Ae() },
        uTexel: { value: new Ae() },
        uRadius: { value: g.aoRadius },
        uIntensity: { value: g.aoIntensity },
        uAspect: { value: 1 },
      },
      { defines: { AO_TAPS: 12 } },
    ),
    H = a(
      'vol',
      $6,
      {
        tDepthHalf: { value: y.depthHalf.texture },
        tShadow: { value: null },
        uShadowMatrix: { value: new Ye() },
        uCamWorld: { value: new Ye() },
        uCamPos: { value: new W() },
        uSunRad: { value: new W() },
        uAmb: { value: new W() },
        uTanHalf: { value: new Ae() },
        uHasShadow: { value: 0 },
        uMaxDist: { value: g.volMaxDist },
        uSigma: { value: g.volSigma },
        uFarZ: { value: 900 },
        uFarHaze: { value: g.volFarHaze },
        uFlicker: { value: 0 },
        uBoxDustDensity: { value: 0 },
        uBoxMin: { value: new W(1e6, 1e6, 1e6) },
        uBoxMax: { value: new W(-1e6, -1e6, -1e6) },
        ...v(),
      },
      { defines: { VOL_STEPS: 16 } },
    ),
    O = a(
      'blur-ao',
      $y,
      { tSrc: { value: null }, tDepthHalf: { value: y.depthHalf.texture }, uDir: { value: new Ae() } },
      { defines: { BLUR_TOL: '0.04' } },
    ),
    q = a(
      'blur-vol',
      $y,
      { tSrc: { value: null }, tDepthHalf: { value: y.depthHalf.texture }, uDir: { value: new Ae() } },
      { defines: { BLUR_TOL: '0.30' } },
    ),
    U = a('composite', Z6, {
      tColor: { value: null },
      tDepth: { value: null },
      tDepthHalf: { value: y.depthHalf.texture },
      tAO: { value: y.aoA.texture },
      tVol: { value: y.volA.texture },
      uHalfRes: { value: new Ae() },
      uNear: { value: 0.08 },
      uFar: { value: 900 },
      uAoOn: { value: 1 },
      uVolOn: { value: 1 },
      uAoStrength: { value: g.aoStrength },
      ...E,
    }),
    T = a('motion', j6, {
      tColor: { value: y.scene.texture },
      tDepth: { value: null },
      uInvViewProj: { value: new Ye() },
      uPrevViewProj: { value: new Ye() },
      uShutter: { value: 0.5 },
      uRes: { value: new Ae() },
    }),
    D = a('down', J6, { tSrc: { value: null }, uTexel: { value: new Ae() }, uFirst: { value: 0 } }),
    C = a('up', K6, {
      tLow: { value: null },
      tHigh: { value: null },
      uTexel: { value: new Ae() },
      uMix: { value: g.bloomMix },
    }),
    G = a('streak', Q6, { tSrc: { value: null }, uDir: { value: new Ae() }, uThreshold: { value: 0 }, ...E }),
    j = a('adapt', eA, {
      tPrev: { value: null },
      tLum: { value: null },
      tDepth: { value: null },
      uSunUv: { value: new Ae(0.5, 0.5) },
      uSunOn: { value: 0 },
      uRate: { value: 1 },
      uVisRate: { value: 1 },
      uAspect: { value: 1 },
    }),
    N = a('dirt', tA, { tNoise: { value: t }, uAspect: { value: 16 / 9 } }),
    Q = a(
      'grade',
      nA,
      {
        tScene: { value: null },
        tBloom: { value: y.up[0].texture },
        tBlur: { value: y.down[1].texture },
        tStreak: { value: y.streakB.texture },
        tDirt: { value: y.dirt.texture },
        ...E,
        uSunCol: { value: Mn.color.clone() },
        uSunUv: { value: new Ae(0.5, 0.5) },
        uTime: { value: 0 },
        uAspect: { value: 1 },
        uBloom: { value: g.bloom },
        uDirt: { value: g.dirt },
        uStreak: { value: g.streak },
        uFlare: { value: g.flare },
        uCA: { value: g.ca },
        uVignette: { value: g.vignette },
        uDamage: { value: 0 },
        uLowHealth: { value: 0 },
        uAds: { value: 0 },
        uFlash: { value: 0 },
        uFade: { value: 0 },
        uSaturation: { value: 1 },
        uSunOn: { value: 0 },
        uThunder: { value: 0 },
        uAgxMix: { value: g.agxMix },
      },
      { defines: { LOOK_POWER: g.lookPower.toFixed(3), LOOK_SAT: g.lookSat.toFixed(3) } },
    ),
    K = a('final', iA, {
      tSrc: { value: y.ldr.texture },
      uTexel: { value: new Ae() },
      uTime: { value: 0 },
      uGrain: { value: g.grain },
      uSharpen: { value: g.sharpen },
      uFxaa: { value: 1 },
    }),
    ie = new Ye(),
    F = new Ye(),
    X = new Ye(),
    ne = new W(),
    re = new W(),
    $ = !1;
  e.visual?.grade(Q);
  const post6 = e.visual?.post;
  post6?.install({ ao: z, blur: O, composite: U, down: D, adapt: j, grade: Q, final: K, tune: g, readAdapt: Z });
  function ue() {
    post6?.quality(d());
    let oe = Math.max(6, d().volSteps | 0),
      fe = d().name === 'test' || d().name === 'low' ? 8 : d().name === 'ultra' ? 16 : 12;
    (H.defines.VOL_STEPS !== oe && ((H.defines.VOL_STEPS = oe), (H.needsUpdate = !0)),
      z.defines.AO_TAPS !== fe && ((z.defines.AO_TAPS = fe), (z.needsUpdate = !0)));
  }
  function me(oe, fe) {
    if (
      ((oe = Math.max(8, oe | 0)),
      (fe = Math.max(8, fe | 0)),
      (M.w = oe),
      (M.h = fe),
      (M.hw = Math.max(4, Math.ceil(oe / 2))),
      (M.hh = Math.max(4, Math.ceil(fe / 2))),
      y.scene.setSize(oe, fe),
      y.motion.setSize(oe, fe),
      y.ldr.setSize(oe, fe),
      y.depthCopy)
    ) {
      y.depthCopy.setSize(oe, fe);
      let I = y.depthCopy.depthTexture.image;
      (I.width !== oe || I.height !== fe) &&
        ((I.width = oe), (I.height = fe), (y.depthCopy.depthTexture.needsUpdate = !0));
    }
    for (let I of [y.depthHalf, y.aoA, y.aoB, y.volA, y.volB]) I.setSize(M.hw, M.hh);
    let le = M.hw,
      R = M.hh;
    for (let I = 0; I < b; I++)
      (y.down[I].setSize(le, R),
        I < b - 1 && y.up[I].setSize(le, R),
        (le = Math.max(2, le >> 1)),
        (R = Math.max(2, R >> 1)));
    (y.streakA.setSize(y.down[2].width, y.down[2].height),
      y.streakB.setSize(y.down[2].width, y.down[2].height),
      ($ = !1),
      ue());
  }
  function ee() {
    if (!y.depthCopy) {
      let oe = new Tr(M.w, M.h);
      ((oe.type = Zs),
        (oe.minFilter = oe.magFilter = f),
        (y.depthCopy = new si(M.w, M.h, {
          type: u,
          format: _n,
          minFilter: f,
          magFilter: f,
          depthBuffer: !0,
          stencilBuffer: !1,
          depthTexture: oe,
          generateMipmaps: !1,
        })),
        i.setRenderTarget(y.depthCopy),
        i.setClearColor(0, 1),
        i.clear(!0, !0, !1),
        i.setRenderTarget(null));
    }
    return y.depthCopy.depthTexture;
  }
  function B(oe) {
    y.depthCopy && ((w.uniforms.tDepth.value = oe), l(w, y.depthCopy));
  }
  function P({ hdr: oe, camera: fe, sun: le, dt: R, post: I, exposure: se, time: ae, fast: k, thunder: ce }) {
    let ve = d(),
      _e = fe.projectionMatrix.elements,
      Te = 1 / _e[0],
      Pe = 1 / _e[5],
      Re = Te / Pe,
      Fe = oe.depthTexture;
    ((E.tAdapt.value = y.adapt[m].texture),
      (E.uExposure.value = se),
      (E.uAuto.value = J.autoExposure ? 1 : 0),
      (E.uKey.value = g.key),
      (E.uMinE.value = g.minExposure),
      (E.uMaxE.value = g.maxExposure),
      _ || ((N.uniforms.uAspect.value = 16 / 9), l(N, y.dirt), (_ = !0)),
      (S.uniforms.tDepth.value = Fe),
      (S.uniforms.uNear.value = fe.near),
      (S.uniforms.uFar.value = fe.far),
      l(S, y.depthHalf));
    let ze = 1 / M.hw,
      We = 1 / M.hh,
      Ne = !!ve.ao;
    Ne &&
      (z.uniforms.uTanHalf.value.set(Te, Pe),
      z.uniforms.uTexel.value.set(ze, We),
      (z.uniforms.uAspect.value = Re),
      (z.uniforms.uRadius.value = g.aoRadius),
      (z.uniforms.uIntensity.value = g.aoIntensity),
      l(z, y.aoA),
      (O.uniforms.tSrc.value = y.aoA.texture),
      O.uniforms.uDir.value.set(ze, 0),
      l(O, y.aoB),
      (O.uniforms.tSrc.value = y.aoB.texture),
      O.uniforms.uDir.value.set(0, We),
      l(O, y.aoA));
    let dt = (ve.volSteps | 0) > 0;
    if (dt) {
      let be = H.uniforms,
        Oe = e.level && e.level.interiorBoxes && e.level.interiorBoxes[0];
      if (e.level?.heightMist) {
        be.uSigma.value = g.volSigma;
        be.uMaxDist.value = g.volMaxDist;
        be.uFarHaze.value = g.volFarHaze;
      }
      Oe
        ? (be.uBoxMin.value.copy(Oe.min),
          be.uBoxMax.value.copy(Oe.max),
          (be.uBoxDustDensity.value = g.volInteriorDustDensity))
        : (be.uBoxDustDensity.value = 0);
      let pt = le.shadow && le.shadow.map ? le.shadow.map.texture : null;
      ((be.tShadow.value = pt),
        (be.uHasShadow.value = pt ? 1 : 0),
        pt && be.uShadowMatrix.value.copy(le.shadow.matrix),
        be.uCamWorld.value.copy(fe.matrixWorld),
        be.uCamPos.value.setFromMatrixPosition(fe.matrixWorld),
        be.uTanHalf.value.set(Te, Pe),
        (be.uFarZ.value = fe.far));
      let ut = le.intensity * g.volSunScale;
      be.uSunRad.value.set(le.color.r * ut, le.color.g * ut, le.color.b * ut);
      let nn = g.volAmbient * (1 + ce * 1.5);
      (be.uAmb.value.set(en.fog.r * nn, en.fog.g * nn, en.fog.b * nn),
        l(H, y.volA),
        (q.uniforms.tSrc.value = y.volA.texture),
        q.uniforms.uDir.value.set(ze, 0),
        l(q, y.volB),
        (q.uniforms.tSrc.value = y.volB.texture),
        q.uniforms.uDir.value.set(0, We),
        l(q, y.volA));
    }
    {
      let be = U.uniforms;
      ((be.tColor.value = oe.texture),
        (be.tDepth.value = Fe),
        be.uHalfRes.value.set(M.hw, M.hh),
        (be.uNear.value = fe.near),
        (be.uFar.value = fe.far),
        (be.uAoOn.value = Ne ? 1 : 0),
        (be.uVolOn.value = dt ? 1 : 0),
        (be.uAoStrength.value = g.aoStrength),
        l(U, y.scene));
    }
    let xe = y.scene.texture;
    if ((ie.multiplyMatrices(fe.projectionMatrix, fe.matrixWorldInverse), ve.motionBlur && $ && R > 0)) {
      let be = T.uniforms;
      ((be.tDepth.value = Fe),
        be.uInvViewProj.value.copy(X.copy(ie).invert()),
        be.uPrevViewProj.value.copy(F),
        (be.uShutter.value = Math.min(0.5, 1 / 190 / Math.max(R, 0.001))),
        be.uRes.value.set(M.w, M.h),
        l(T, y.motion),
        (xe = y.motion.texture));
    }
    if ((F.copy(ie), ($ = !0), ve.bloom)) {
      let be = xe,
        Oe = M.w,
        pt = M.h;
      for (let bt = 0; bt < b; bt++)
        ((D.uniforms.tSrc.value = be),
          D.uniforms.uTexel.value.set(1 / Oe, 1 / pt),
          (D.uniforms.uFirst.value = bt === 0 ? 1 : 0),
          l(D, y.down[bt]),
          (be = y.down[bt].texture),
          (Oe = y.down[bt].width),
          (pt = y.down[bt].height));
      let ut = y.down[b - 1];
      for (let bt = b - 2; bt >= 0; bt--)
        ((C.uniforms.tLow.value = ut.texture),
          (C.uniforms.tHigh.value = y.down[bt].texture),
          C.uniforms.uTexel.value.set(1 / ut.width, 1 / ut.height),
          l(C, y.up[bt]),
          (ut = y.up[bt]));
      let nn = 1 / y.streakA.width;
      ((G.uniforms.tSrc.value = y.down[2].texture),
        G.uniforms.uDir.value.set(nn * 1.5, 0),
        (G.uniforms.uThreshold.value = g.streakThreshold),
        l(G, y.streakA),
        (G.uniforms.tSrc.value = y.streakA.texture),
        G.uniforms.uDir.value.set(nn * 5, 0),
        (G.uniforms.uThreshold.value = 0),
        l(G, y.streakB));
    }
    (ne.copy(Mn.dir).multiplyScalar(500).add(re.setFromMatrixPosition(fe.matrixWorld)).project(fe),
      fe.getWorldDirection(re));
    let Ie = re.dot(Mn.dir) > 0.05,
      Be = Math.max(Math.abs(ne.x), Math.abs(ne.y)),
      Xe = Ie ? 1 - Math.min(1, Math.max(0, (Be - 1) / 0.3)) : 0,
      Me = ne.x * 0.5 + 0.5,
      we = ne.y * 0.5 + 0.5;
    {
      let be = j.uniforms,
        Oe = y.adapt[m],
        pt = y.adapt[1 - m];
      ((be.tPrev.value = Oe.texture),
        (be.tLum.value = ve.bloom ? y.down[b - 1].texture : xe),
        (be.tDepth.value = Fe),
        be.uSunUv.value.set(Me, we),
        (be.uSunOn.value = Xe),
        (be.uAspect.value = Re));
      let ut = A < 2 || k;
      ((be.uRate.value = ut ? (A < 2 ? 1 : 0.6) : 1 - Math.exp(-R / g.adaptTau)),
        (be.uVisRate.value = ut ? 1 : 1 - Math.exp(-R / 0.12)),
        post6?.meter(xe, R, ce, I.flash, A < 2, k),
        l(j, pt),
        (m = 1 - m),
        A++);
    }
    {
      let be = Q.uniforms;
      ((be.tScene.value = xe),
        (E.tAdapt.value = y.adapt[m].texture),
        be.uSunUv.value.set(Me, we),
        (be.uSunOn.value = Xe),
        (be.uAspect.value = Re),
        (be.uTime.value = ae),
        (be.uBloom.value = ve.bloom ? g.bloom : 0),
        (be.uDirt.value = ve.bloom ? g.dirt : 0),
        (be.uStreak.value = ve.bloom ? g.streak : 0),
        (be.uFlare.value = g.flare),
        (be.uAgxMix.value = g.agxMix),
        (be.uCA.value = g.ca),
        (be.uVignette.value = g.vignette),
        (be.uDamage.value = V(I.damage)),
        (be.uLowHealth.value = V(I.lowHealth)),
        (be.uAds.value = V(I.ads)),
        (be.uFlash.value = V(I.flash)),
        (be.uFade.value = V(I.fade)),
        (be.uSaturation.value = Number.isFinite(I.saturation) ? I.saturation : 1),
        l(Q, y.ldr));
    }
    {
      let be = K.uniforms;
      if (e.visual) {
        be.tSrc.value = e.visual.resolve(i, y.ldr, l);
        be.uFxaa.value = be.tSrc.value === y.ldr.texture ? 1 : 0;
      }
      (be.uTexel.value.set(1 / M.w, 1 / M.h),
        (be.uTime.value = ae),
        (be.uGrain.value = g.grain),
        (be.uSharpen.value = g.sharpen),
        l(K, null));
    }
  }
  let V = (oe) => (oe > 0 ? (oe < 1 ? oe : 1) : 0);
  function Y() {
    for (let fe of r) fe.dispose();
    let oe = [
      y.scene,
      y.motion,
      y.ldr,
      y.depthHalf,
      y.aoA,
      y.aoB,
      y.volA,
      y.volB,
      y.streakA,
      y.streakB,
      y.dirt,
      ...y.down,
      ...y.up,
      ...y.adapt,
    ];
    y.depthCopy && oe.push(y.depthCopy);
    for (let fe of oe) fe.dispose();
  }
  let L = new Uint16Array(4);
  function Z() {
    try {
      i.readRenderTargetPixels(y.adapt[m], 0, 0, 1, 1, L);
      let oe = P0.fromHalfFloat(L[0]),
        fe = Math.min(g.maxExposure, Math.max(g.minExposure, Math.pow(g.key / Math.max(oe, 1e-4), 0.85)));
      return { lum: +oe.toFixed(4), auto: +fe.toFixed(3), sunVis: +P0.fromHalfFloat(L[1]).toFixed(2) };
    } catch {
      return null;
    }
  }
  let J = {
    readAdapt: Z,
    run: P,
    resize: me,
    copyDepth: B,
    ensureDepthCopy: ee,
    applyQuality: ue,
    dispose: Y,
    materials: r,
    rt: y,
    size: M,
    TUNE: g,
    autoExposure: !0,
    pass: l,
    quad: s,
    fsCam: o,
  };
  return J;
}
var Jy = 2,
  Ky = 1;
async function Hg(i) {
  let e = i.params || {},
    t = document.getElementById('view'),
    n = new gf({ canvas: t, antialias: !1, powerPreference: 'high-performance', alpha: !1, depth: !0, stencil: !1 });
  ((n.outputColorSpace = Vn),
    (n.toneMapping = ys),
    (n.toneMappingExposure = 1),
    (n.shadowMap.enabled = !0),
    (n.shadowMap.type = gc),
    (n.shadowMap.autoUpdate = !1),
    (n.autoClear = !1),
    (n.info.autoReset = !1),
    n.setClearColor(0, 1));
  let s = n.getContext(),
    o = { post: !1, shadow: !1, sky: !1, other: 0 };
  n.debug.onShaderError = (ie, F, X, ne) => {
    let re = '',
      $ = '';
    try {
      ((re = ie.getShaderSource(ne) || ''),
        ($ =
          (ie.getShaderInfoLog(ne) || '') +
          ' ' +
          (ie.getShaderInfoLog(X) || '') +
          ' ' +
          (ie.getProgramInfoLog(F) || '')));
    } catch {}
    let ue = 'material';
    (re.includes(Bg)
      ? ((o.post = !0), (ue = 'post pass ' + (re.match(/CHOKEPOINT_POST (\S+)/) || [])[1]))
      : re.includes('CHOKEPOINT_SKY')
        ? ((o.sky = !0), (ue = 'sky'))
        : re.includes(Yy)
          ? ((o.shadow = !0), (ue = 'material (soft shadow chunk active)'))
          : o.other++,
      console.error(`[render] shader error in ${ue}: ${$.trim().slice(0, 700)}`));
  };
  let r = new ir(),
    a = new Wn(Pi.fov, 16 / 9, 0.08, 900);
  (a.layers.set(vf), (a.rotation.order = 'YXZ'), r.add(a));
  let l = new Wn(Pi.viewFov, 16 / 9, 0.01, 10);
  l.layers.set(zc);
  let c = Oy(),
    u = Hy(c);
  r.add(u.mesh);
  let h = new W0(Mn.color, Mn.intensity);
  ((h.name = 'sun'), (h.castShadow = !0));
  let f = Gy(h, ...worldBox.shadow.map((point) => new W(...point))),
    p = () => Math.min(i.quality.shadow || 2048, n.capabilities.maxTextureSize);
  (h.shadow.mapSize.set(p(), p()),
    (h.shadow.bias = -12e-5),
    (h.shadow.normalBias = 0.02),
    (h.shadow.radius = 1),
    (h.shadow.autoUpdate = !0),
    r.add(h, h.target));
  let d = !1;
  try {
    d = !i.visual?.stockShadows && qy(f, skySource.directSun ?
      { taps: i.quality.name === 'low' ? 12 : 24, searchTaps: 12 } :
      { taps: i.quality.name === 'low' ? 10 : 16, searchTaps: 8 });
  } catch (ie) {
    console.warn('[render] soft shadows unavailable: ' + ie);
  }
  let v = 6,
    g = [];
  for (let ie = 0; ie < v; ie++) {
    let F = new Qr(16777215, 0, 12, 2);
    ((F.userData = { busy: !1, ttl: 0, dur: 0, peak: 0, persistent: !1 }), r.add(F), g.push(F));
  }
  let x = {
      flash(ie, F = 16763008, X = 30, ne = 10, re = 0.06) {
        let $ =
          g.find((ue) => !ue.userData.busy) ||
          g.filter((ue) => !ue.userData.persistent).sort((ue, me) => ue.userData.ttl - me.userData.ttl)[0];
        $ &&
          ($.position.copy(ie),
          $.color.set(F),
          ($.distance = ne),
          ($.intensity = X),
          Object.assign($.userData, { busy: !0, ttl: re, dur: re, peak: X, persistent: !1 }));
      },
      acquire() {
        let ie = g.find((F) => !F.userData.busy);
        return ie
          ? ((ie.userData.busy = !0),
            (ie.userData.persistent = !0),
            (ie.intensity = 0),
            {
              light: ie,
              release() {
                ((ie.userData.busy = !1), (ie.userData.persistent = !1), (ie.intensity = 0));
              },
            })
          : null;
      },
      update(ie) {
        for (let F of g) {
          let X = F.userData;
          X.busy &&
            !X.persistent &&
            ((X.ttl -= ie), X.ttl <= 0 ? ((X.busy = !1), (F.intensity = 0)) : (F.intensity = X.peak * (X.ttl / X.dur)));
        }
      },
    },
    y = null;
  i.visual?.combat?.bindLights(g, x);
  try {
    (i.visual?.sky(u), (y = Vy(n, u)), (r.environment = y.texture), (r.environmentIntensity = Jy));
  } catch (ie) {
    console.error('[render] environment capture failed: ' + ((ie && ie.stack) || ie));
  }
  let b = new Tr(4, 4);
  ((b.type = Zs), (b.minFilter = b.magFilter = Gn));
  let m = new si(4, 4, {
      type: js,
      format: _n,
      minFilter: Zt,
      magFilter: Zt,
      depthBuffer: !0,
      stencilBuffer: !1,
      depthTexture: b,
      samples: i.quality.msaa | 0,
      generateMipmaps: !1,
    }),
    A = null,
    _ = e.post !== '0';
  if (
    (e.ao === '0' && (i.quality.ao = !1),
    e.vol === '0' && (i.quality.volSteps = 0),
    e.bloom === '0' && (i.quality.bloom = !1),
    e.mb === '1' && (i.quality.motionBlur = !0),
    _)
  )
    try {
      A = jy(n, i, { noiseTex: c });
    } catch (ie) {
      ((_ = !1),
        console.error('[render] post chain failed to initialise, using forward fallback: ' + ((ie && ie.stack) || ie)));
    }
  let M = !!(e.shot || e.show),
    E = !1,
    w = { t: 99, power: 0, value: 0 };
  i.events &&
    i.events.on &&
    i.events.on('thunder', (ie) => {
      ((w.t = 0), (w.power = Math.min(1, (ie && ie.intensity) || 0.6)));
      let F = Math.PI * (0.55 + Math.random() * 0.9);
      u.material.uniforms.uFlashDir.value
        .set(Math.cos(F), 0.35 + Math.random() * 0.3, Math.sin(F) * (Math.random() < 0.5 ? -1 : 1))
        .normalize();
    });
  let S = {
    scale: 1,
    enabled: !(e.shot || e.show || e.dynres === '0'),
    acc: 0,
    n: 0,
    settle: 3.5,
    upWait: 4,
    upDelay: 4,
    rafStamp: null,
    samples: new Float32Array(45),
    slowWindows: 0,
  };
  function z(frameMs) {
    if (!S.enabled || !_) return;
    // The inherited argument is the render-start interval. In uncapped mode it
    // tracks render-start cadence; raw RAF quantization must not reduce quality.
    // Explicit pacing uses accepted RAF intervals to avoid wall-phase jitter.
    const stamp = i.framePacing?.targetFPS === 60 ? i.framePacing.timestamp : null;
    if (Number.isFinite(stamp)) {
      if (S.rafStamp === null) {
        S.rafStamp = stamp;
        return;
      }
      if (stamp === S.rafStamp) return;
      frameMs = stamp - S.rafStamp;
      S.rafStamp = stamp;
      if (frameMs < 0) {
        S.acc = 0;
        S.n = 0;
        S.slowWindows = 0;
        S.floorHits = 0;
        return;
      }
    } else {
      S.rafStamp = null;
    }
    if (frameMs > 1500) {
      S.acc = 0;
      S.n = 0;
      S.slowWindows = 0;
      S.floorHits = 0;
      return;
    }
    S.settle -= frameMs / 1000;
    S.upWait -= frameMs / 1000;
    if (S.settle > 0) {
      S.acc = 0;
      S.n = 0;
      S.slowWindows = 0;
      return;
    }
    S.samples[S.n++] = frameMs;
    S.acc += frameMs;
    if (S.n < 45 && S.acc < 900) return;
    const mean = S.acc / S.n;
    // Sort only the populated window, in place. The same buffer is reused.
    for (let a = 1; a < S.n; a++) {
      const value = S.samples[a];
      let b = a - 1;
      while (b >= 0 && S.samples[b] > value) {
        S.samples[b + 1] = S.samples[b];
        b--;
      }
      S.samples[b + 1] = value;
    }
    const p95 = S.samples[Math.ceil(S.n * 0.95) - 1],
      overloaded = mean > 17.5 || p95 > 20;
    S.acc = 0;
    S.n = 0;
    S.slowWindows = overloaded ? S.slowWindows + 1 : 0;
    const sustained = S.slowWindows >= 2,
      healthy = mean < 16.9 && p95 < 20;
    let scale = S.scale;
    if (sustained && scale > 0.6) {
      scale = mean > 45 || p95 > 45 ? 0.6 : Math.max(0.6, scale - (mean > 30 || p95 > 30 ? 0.2 : 0.1));
      S.upDelay = Math.min(60, S.upDelay * 2);
      S.upWait = S.upDelay;
    } else if (healthy && scale < 1 && S.upWait <= 0) {
      scale = Math.min(1, scale + 0.1);
      S.upWait = 2;
    } else if (healthy && scale >= 1) {
      S.upDelay = 4;
    }
    scale = Math.round(scale * 10) / 10;
    // A resolution change cannot reduce fixed-size shadow work. Retain the
    // inherited quality-floor fallback, driven by the same sustained budget.
    if (scale <= 0.6 && sustained) {
      S.floorHits = (S.floorHits || 0) + 1;
      const next = { ultra: 'high', high: 'medium', medium: 'low' }[i.quality.name];
      if (S.floorHits >= 2 && next && Pr[next]) {
        S.floorHits = 0;
        S.scale = 0.8;
        S.settle = 2;
        S.upDelay = 4;
        S.slowWindows = 0;
        console.log(
          '[render] sustained ' +
            mean.toFixed(1) +
            ' ms mean / ' +
            p95.toFixed(1) +
            ' ms p95 at minimum scale: dropping quality to ' +
            next,
        );
        try {
          N.setQuality({ ...Pr[next] });
          i.events.emit('quality:auto', { name: next });
        } catch {}
        return;
      }
    } else {
      S.floorHits = 0;
    }
    if (scale !== S.scale) {
      S.scale = scale;
      S.settle = 1;
      S.slowWindows = 0;
      N.resize();
    }
  }
  let H = [],
    O = {},
    q = (ie, F) => {
      O[ie] || ((O[ie] = 1), console.error(F));
    },
    U = { calls: 0, tris: 0 },
    T = 0,
    D = 0;
  function C() {
    (a.updateMatrixWorld(!0),
      (l.matrixAutoUpdate = !1),
      (l.matrixWorldAutoUpdate = !1),
      l.matrixWorld.copy(a.matrixWorld),
      l.matrixWorldInverse.copy(l.matrixWorld).invert());
  }
  function G() {
    (n.toneMapping !== xc && (n.toneMapping = xc),
      (n.toneMappingExposure = 0.6 * N.exposure * (1 - Math.min(1, Math.max(0, N.post.fade)))),
      n.setRenderTarget(null),
      n.clear(),
      (n.shadowMap.needsUpdate = !0),
      n.render(r, a),
      i.level?.drawWeather?.(n, a),
      n.clearDepth(),
      n.render(r, l));
  }
  function j(ie) {
    (n.toneMapping !== ys && (n.toneMapping = ys),
      (n.toneMappingExposure = 1),
      n.setRenderTarget(m),
      n.clear(!0, !0, !1),
      (i.quality.name === 'ultra' || e.shot || (T & 1) === 0 || !h.shadow.map) && (n.shadowMap.needsUpdate = !0),
      n.render(r, a),
      E && (A.copyDepth(b), n.setRenderTarget(m)),
      i.level?.drawWeather?.(n, a, A.rt.depthCopy?.depthTexture),
      s.depthRange(0, 0.05));
    let F = r.environmentIntensity,
      X = r.environment,
      ne = N.interiorEnv && i.level && i.level.interiorBoxes && i.level.interiorBoxes[0],
      re = !!(
        ne &&
        ne.min &&
        a.position.x > ne.min.x &&
        a.position.x < ne.max.x &&
        a.position.z > ne.min.z &&
        a.position.z < ne.max.z &&
        a.position.y < ne.max.y
      );
    (re && (r.environment = N.interiorEnv), (r.environmentIntensity = F * (re ? Ky / Jy : 1) * (N.viewFill || 1.35)));
    try {
      n.render(r, l);
    } finally {
      (s.depthRange(0, 1), (r.environmentIntensity = F), (r.environment = X));
    }
    if (
      (A.run({
        hdr: m,
        camera: a,
        sun: h,
        dt: ie,
        post: N.post,
        exposure: N.exposure * (i.visual?.exposure ?? 1),
        time: i.time ? i.time.t : T / 60,
        fast: M,
        thunder: w.value,
      }),
      n.setRenderTarget(null),
      o.post)
    )
      throw new Error('a post shader failed to compile');
  }
  let N = {
      renderer: n,
      scene: r,
      camera: a,
      viewCamera: l,
      sun: h,
      sky: u.mesh,
      sunDir: Mn.dir.clone(),
      lightPool: x,
      post: { damage: 0, lowHealth: 0, ads: 0, flash: 0, fade: 0, saturation: 1, focusDist: 0, shake: 0, wet: 1 },
      exposure: 1,
      env: y ? y.texture : null,
      interiorEnv: null,
      resolution: new Ae(4, 4),
      depthTextureIsLive: !1,
      tune: A ? A.TUNE : {},
      get advanced() {
        return _;
      },
      get autoExposure() {
        return A ? A.autoExposure : !1;
      },
      set autoExposure(ie) {
        A && (A.autoExposure = !!ie);
      },
      get depthTexture() {
        if (!A) return null;
        E = !0;
        try {
          return A.ensureDepthCopy();
        } catch {
          return null;
        }
      },
      addPrePass(ie) {
        H.push(ie);
      },
      renderWorld(ie, F) {
        let X = n.getRenderTarget(),
          ne = n.shadowMap.needsUpdate,
          re = n.toneMapping,
          $ = n.toneMappingExposure,
          ue = ie.layers.mask;
        (ie.layers.disable(zc), (n.shadowMap.needsUpdate = !1), (n.toneMapping = ys), (n.toneMappingExposure = 1));
        try {
          (n.setRenderTarget(F), n.clear(), n.render(r, ie));
        } finally {
          ((ie.layers.mask = ue),
            n.setRenderTarget(X),
            (n.shadowMap.needsUpdate = ne),
            (n.toneMapping = re),
            (n.toneMappingExposure = $));
        }
      },
      async onLevelReady() {
        n.shadowMap.needsUpdate = !0;
        try {
          K();
        } catch (ie) {
          console.error('[render] interior probe failed: ' + ((ie && ie.stack) || ie));
        }
        try {
          if ((_ && n.setRenderTarget(m), await n.compileAsync(r, a), N.interiorEnv)) {
            let ie = r.environment;
            r.environment = N.interiorEnv;
            try {
              n.compile(r, l);
            } finally {
              r.environment = ie;
            }
          }
        } catch {}
        (n.setRenderTarget(null), (S.settle = 3.5), (S.acc = 0), (S.n = 0));
      },
      setQuality(ie) {
        i.quality = ie = i.visual?.quality(ie) ?? ie;
        let F = p();
        h.shadow.mapSize.x !== F &&
          (h.shadow.mapSize.set(F, F), h.shadow.map && (h.shadow.map.dispose(), (h.shadow.map = null)));
        let X = ie.msaa | 0;
        (m.samples !== X && ((m.samples = X), m.dispose()), A && A.applyQuality(), N.resize());
      },
      resize() {
        let ie = Math.max(2, t.clientWidth || window.innerWidth),
          F = Math.max(2, t.clientHeight || window.innerHeight),
          X = Math.min(window.devicePixelRatio || 1, 2),
          ne = i.quality.scale || 1;
        if (_) {
          (n.setPixelRatio(X), n.setSize(ie, F, !1));
          let re = ne * S.scale,
            $ = { low: 1e6, medium: 15e5, high: 23e5, ultra: 37e5 }[i.quality.name] || 23e5,
            ue = ie * X * F * X * re * re;
          ue > $ && (re *= Math.sqrt($ / ue));
          let me = Math.max(16, Math.round(ie * X * re)),
            ee = Math.max(16, Math.round(F * X * re));
          (m.setSize(me, ee),
            (b.image.width !== me || b.image.height !== ee) &&
              ((b.image.width = me), (b.image.height = ee), (b.needsUpdate = !0)),
            A && A.resize(me, ee),
            N.resolution.set(me, ee));
        } else
          (n.setPixelRatio(X * ne),
            n.setSize(ie, F, !1),
            N.resolution.set(Math.round(ie * X * ne), Math.round(F * X * ne)));
        ((a.aspect = l.aspect = ie / F), a.updateProjectionMatrix(), l.updateProjectionMatrix());
      },
      frame(ie) {
        i.visual?.combat?.update(ie);
        i.visual?.equipment?.update(ie);
        let F = performance.now();
        (D && z(F - D), (D = F), T++, n.info.reset(), x.update(ie));
        let X = i.time ? i.time.t : T / 60;
        ((u.material.uniforms.uTime.value = X),
          (w.t += ie),
          (w.value =
            w.t < 0.9
              ? w.power * Math.exp(-w.t * 5) * (0.55 + 0.45 * Math.sin(w.t * 47) * Math.sin(w.t * 13 + 1)) * 0.35
              : 0),
          (u.material.uniforms.uFlash.value = Math.max(0, w.value)),
          C());
        for (let ne of H)
          try {
            ne(n, r, a);
          } catch (re) {
            q('pre', '[render] pre-pass threw: ' + ((re && re.stack) || re));
          }
        if (_)
          try {
            j(ie);
          } catch (ne) {
            _ = !1;
            try {
              (s.depthRange(0, 1), n.setRenderTarget(null));
            } catch {}
            (console.error(
              '[render] advanced pipeline disabled, falling back to forward rendering: ' + ((ne && ne.stack) || ne),
            ),
              N.resize());
          }
        (_ || G(), (U = { calls: n.info.render.calls, tris: n.info.render.triangles }));
      },
      stats() {
        let ie = n.info;
        return {
          calls: U.calls,
          tris: U.tris,
          geos: ie.memory.geometries,
          tex: ie.memory.textures,
          programs: ie.programs ? ie.programs.length : 0,
          res: [N.resolution.x, N.resolution.y],
          scale: S.scale,
          advanced: _,
          softShadows: d,
          adapt: A && e.shot ? A.readAdapt() : void 0,
        };
      },
    },
    Q = null;
  function K() {
    let ie = i.level && i.level.interiorBoxes;
    if (!ie || !ie.length) return;
    let F = ie[0],
      X = (F.min.x + F.max.x) / 2,
      ne = (F.min.z + F.max.z) / 2,
      re = F.min.y + Math.min(2.4, (F.max.y - F.min.y) * 0.4);
    if (!Q) {
      let ee = new D0(128, { type: js, generateMipmaps: !1 });
      ((Q = { cubeRT: ee, cam: new z0(0.15, 300, ee), pmrem: new ia(n), out: null }), Q.cam.layers.set(vf));
    }
    (Q.cam.position.set(X, re, ne), Q.cam.updateMatrixWorld(!0));
    let $ = n.toneMapping;
    ((n.toneMapping = ys), (u.material.uniforms.uEnv.value = 1), (n.shadowMap.needsUpdate = !0));
    try {
      Q.cam.update(n, r);
    } finally {
      ((u.material.uniforms.uEnv.value = 0), (n.toneMapping = $), n.setRenderTarget(null));
    }
    (Q.out && Q.out.dispose(), (Q.out = Q.pmrem.fromCubemap(Q.cubeRT.texture)), (N.interiorEnv = Q.out.texture));
    let ue = 0,
      me = new Set();
    (r.traverse((ee) => {
      let B = ee.material ? (Array.isArray(ee.material) ? ee.material : [ee.material]) : null;
      if (B)
        for (let P of B)
          !P ||
            me.has(P) ||
            !P.userData ||
            P.userData.interior !== !0 ||
            !('envMap' in P) ||
            (me.add(P),
            (P.envMap = N.interiorEnv),
            P.userData.keepEnvIntensity || (P.envMapIntensity = Ky),
            (P.needsUpdate = !0),
            ue++);
    }),
      ue && console.log(`[render] interior probe assigned to ${ue} material(s)`));
  }
  ((N.captureInteriorProbe = K), N.resize(), window.addEventListener('resize', () => N.resize()));
  try {
    let ie = new Qt({ color: 8421504 }),
      F = new Qe(new un(1, 1, 1), ie);
    ((F.castShadow = F.receiveShadow = !0), F.position.set(0, 0.5, -3), r.add(F));
    let X = () => {
      (C(), _ ? j(0.016) : G());
    };
    try {
      X();
    } catch (ne) {
      _ &&
        ((_ = !1),
        console.error(
          '[render] advanced pipeline failed its self test, using forward fallback: ' + ((ne && ne.message) || ne),
        ));
    }
    if (o.shadow && d) {
      (Xy(),
        (d = !1),
        (o.shadow = !1),
        (n.shadowMap.type = Eh),
        (h.shadow.radius = 2),
        ie.dispose(),
        (F.material = new Qt({ color: 8421505 })),
        console.warn('[render] soft shadow chunk rejected by the driver, using stock PCF'));
      try {
        X();
      } catch {
        _ = !1;
      }
    }
    if (
      (o.sky && console.error('[render] sky shader failed to compile'),
      r.remove(F),
      F.geometry.dispose(),
      ie.dispose(),
      F.material.dispose(),
      !_)
    ) {
      try {
        (s.depthRange(0, 1), n.setRenderTarget(null));
      } catch {}
      N.resize();
    }
    T = 0;
  } catch (ie) {
    console.error('[render] self test threw: ' + ((ie && ie.stack) || ie));
  }
  return N;
}

var qg = {};
var Qy = `
in vec3 position; out vec2 vUv;
void main(){ vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
  e3 = `
precision highp float; precision highp int;
uniform vec4 uP; uniform float uSeed; uniform float uTexel;
in vec2 vUv;
layout(location=0) out vec4 o0; layout(location=1) out vec4 o1; layout(location=2) out vec4 o2;
#define TAU 6.28318530718
#define sat(x) clamp(x, 0.0, 1.0)
#define OV(D, k) { float k_ = sat(k); nt = mix(nt, D, k_); ta = mix(ta, 0.0, k_); }
vec3 L(float r, float g, float b){ return pow(vec3(r, g, b), vec3(2.2)); }
uvec3 pcg3(uvec3 v){ v = v * 1664525u + 1013904223u; v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y; v ^= v >> 16u; v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y; return v; }
vec3 h3(vec2 c, vec2 per, float s){ c = mod(c, per); return vec3(pcg3(uvec3(uint(c.x + 0.5), uint(c.y + 0.5), uint(s + uSeed)))) * (1.0 / 4294967296.0); }
float gn(vec2 p, vec2 per, float s){
  vec2 i = floor(p), f = p - i; vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  float a = dot(h3(i, per, s).xy * 2.0 - 1.0, f);
  float b = dot(h3(i + vec2(1.0, 0.0), per, s).xy * 2.0 - 1.0, f - vec2(1.0, 0.0));
  float c = dot(h3(i + vec2(0.0, 1.0), per, s).xy * 2.0 - 1.0, f - vec2(0.0, 1.0));
  float d = dot(h3(i + vec2(1.0, 1.0), per, s).xy * 2.0 - 1.0, f - vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}
// fractal noise, ~0..1 centred on 0.5 (std ~0.18)
float fbm(vec2 uv, vec2 f, int oct, float s){
  float a = 0.5, v = 0.0, t = 0.0;
  for (int i = 0; i < oct; i++){ v += a * gn(uv * f, f, s + float(i) * 7.0); t += a; a *= 0.5; f *= 2.0; }
  return sat(v / t * 1.8 + 0.5);
}
// voronoi: x = F1, y = F2, z = cell random, w = second cell random
vec4 vor(vec2 p, vec2 per, float s){
  vec2 i = floor(p), f = p - i; float d1 = 9.0, d2 = 9.0; vec2 id = vec2(0.0);
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++){
    vec2 o = vec2(float(x), float(y)); vec3 r = h3(i + o, per, s); vec2 d = o + r.xy - f; float dd = dot(d, d);
    if (dd < d1){ d2 = d1; d1 = dd; id = vec2(r.z, fract(r.z * 37.0 + r.x * 11.0)); } else if (dd < d2) d2 = dd;
  }
  return vec4(sqrt(d1), sqrt(d2), id);
}
// scattered straight scratches: f cells per tile, w half-width (cells), base angle + spread, density 0..1
float scr(vec2 uv, float f, float s, float w, float ang, float spread, float dens){
  vec2 p = uv * f; vec2 i = floor(p); vec2 fr = p - i; float m = 0.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++){
    vec2 o = vec2(float(x), float(y)); vec3 r = h3(i + o, vec2(f), s); vec3 r2 = h3(i + o, vec2(f), s + 31.0);
    vec2 c = o + r.xy - fr; float a = ang + (r.z - 0.5) * spread; vec2 dir = vec2(cos(a), sin(a));
    float al = dot(c, dir), ac = dot(c, vec2(-dir.y, dir.x)); float len = 0.15 + r2.x * 0.8;
    m = max(m, smoothstep(w, w * 0.3, abs(ac)) * smoothstep(len, len * 0.7, abs(al)) * step(r2.y, dens) * (0.35 + 0.65 * r2.z));
  }
  return m;
}
void emit(vec3 c, float a, float h, float ao, float r, float m){
  o0 = vec4(sqrt(clamp(c, 0.0, 1.0)), sat(a));
  o1 = vec4(sat(ao), clamp(r, 0.03, 1.0), sat(m), 1.0);
  float hh = sat(h) * 255.0; float fl = floor(hh); o2 = vec4(fl / 255.0, hh - fl, 0.0, 1.0);
}
// soft, grainy rust patch mask: f = patch frequency, th = threshold (higher = rarer)
float rustMask(vec2 uv, vec2 f, float th, float s){
  float n = fbm(uv, f, 5, s), g = fbm(uv, f * 14.0, 3, s + 50.0);
  return smoothstep(th, th + 0.14, n + (g - 0.5) * 0.3) * (0.5 + 0.5 * g);
}
// ---- shared paint damage model ----
float chipsF(vec2 uv, vec2 f, float s, float dens, float rmax){
  vec4 v = vor(uv * f, f, s); float e = fbm(uv, f * 3.0, 3, s + 3.0) - 0.5; float r = rmax * (0.25 + 0.75 * v.w);
  return step(v.z, dens) * smoothstep(r, r * 0.55, v.x + e * 0.6);
}
// chip: 0 = intact paint .. 1 = through to substrate; stain: thin oxide halo; run: rust run below damage (-V is down)
void paintDmg(vec2 uv, float amt, out float chip, out float stain, out float run){
  float wearN = fbm(uv, vec2(3.0), 6, 21.0);
  float zone = smoothstep(0.58, 0.82, fbm(uv, vec2(2.0), 3, 22.0));      // damage clusters; most of the panel is clean
  float dn = (0.012 + 0.085 * zone) * (0.5 + amt);
  float c1 = chipsF(uv, vec2(20.0, 11.0), 23.0, dn, 0.24);                // vertically stretched flakes
  float c2 = chipsF(uv, vec2(64.0, 40.0), 24.0, dn * 1.6, 0.34);
  float th = 0.925 - 0.06 * amt;
  float c3 = smoothstep(th, th + 0.03, wearN + (fbm(uv, vec2(40.0), 3, 25.0) - 0.5) * 0.12);
  float s1 = scr(uv, 5.0, 26.0, 0.0035, 0.0, 0.4, 0.2 + 0.25 * amt);
  float s2 = scr(uv, 16.0, 27.0, 0.009, 1.57, 0.5, 0.12 + 0.2 * amt);
  float sbreak = smoothstep(0.4, 0.65, fbm(uv, vec2(50.0), 2, 28.0));
  chip = sat(max(max(c1, c2), max(c3, max(s1, s2) * sbreak)));
  vec4 v = vor(uv * vec2(20.0, 11.0), vec2(20.0, 11.0), 23.0);
  float b1 = step(v.z, dn) * smoothstep(0.42, 0.14, v.x) * (0.3 + 0.7 * v.w);
  float bn = fbm(uv, vec2(36.0), 4, 29.0);
  stain = sat(max(b1 * smoothstep(0.4, 0.7, bn) * 0.8, smoothstep(th - 0.03, th + 0.02, wearN) * smoothstep(0.4, 0.7, bn) * 0.7));
  float streak = fbm(uv, vec2(120.0, 1.0), 3, 30.0);
  float rr = 0.0;
  for (int i = 1; i <= 4; i++){
    vec2 q = uv + vec2(0.0, float(i) * 0.034);
    float src = max(chipsF(q, vec2(20.0, 11.0), 23.0, dn, 0.24), smoothstep(th, th + 0.03, fbm(q, vec2(3.0), 6, 21.0)));
    rr = max(rr, src * (1.0 - float(i) / 5.0));
  }
  run = rr * smoothstep(0.5, 0.78, streak);
}
`,
  t3 = `
void main(){ surf(vUv); }`,
  Tn = {};
Tn.asphalt = `
void surf(vec2 uv){
  vec4 a = vor(uv * 110.0, vec2(110.0), 1.0);
  vec4 b = vor(uv * 230.0 + 3.0, vec2(230.0), 2.0);
  float big = fbm(uv, vec2(3.0), 4, 5.0), mid = fbm(uv, vec2(24.0), 4, 6.0), fine = fbm(uv, vec2(300.0), 2, 7.0);
  float jag = fbm(uv, vec2(420.0), 2, 8.0) - 0.5;
  float sa = smoothstep(0.46, 0.3, a.x + jag * 0.3 - (a.y - a.x) * 0.2 + (1.0 - a.w) * 0.12) * step(a.z, 0.62);
  float sb = smoothstep(0.46, 0.3, b.x + jag * 0.2 + (1.0 - b.w) * 0.15) * step(b.z, 0.85);
  float h = max(sa * (0.45 + 0.55 * a.w), sb * 0.5 * (0.5 + 0.5 * b.w));
  h = h * 0.6 + fine * 0.3 + mid * 0.1;
  float wearK = smoothstep(0.3, 0.7, big);
  float stone = sat(max(sa, sb * 0.8));
  vec3 stA = mix(L(0.28, 0.28, 0.29), L(0.45, 0.43, 0.41), a.w); stA = mix(stA, L(0.42, 0.35, 0.28), step(0.9, a.z * 0.5 + a.w * 0.6));
  vec3 stB = mix(L(0.26, 0.26, 0.28), L(0.44, 0.43, 0.42), b.w);
  vec3 col = L(0.13, 0.13, 0.135) * (0.8 + 0.4 * mid);
  col = mix(col, stB, sb * 0.7 * (0.45 + 0.55 * wearK));
  col = mix(col, stA, sa * (0.5 + 0.45 * wearK));
  col *= 0.8 + 0.4 * big;
  float cn = fbm(uv + vec2(0.13, 0.4), vec2(2.0), 3, 9.0);
  float band = smoothstep(0.016, 0.009, abs(cn - 0.5) + (fbm(uv, vec2(70.0), 2, 13.0) - 0.5) * 0.008) * smoothstep(0.4, 0.6, fbm(uv, vec2(2.0), 2, 12.0));
  col = mix(col, L(0.075, 0.075, 0.08), band * 0.93);
  h = mix(h, 0.74 + fine * 0.05 + sa * 0.04, band * 0.88);
  float r = mix(0.93, 0.74, stone * (0.4 + 0.6 * wearK)); r = mix(r, 0.36, band);
  float oil = smoothstep(0.72, 0.86, fbm(uv + 0.5, vec2(5.0), 4, 14.0)); col *= 1.0 - oil * 0.45; r = mix(r, 0.5, oil * 0.6);
  emit(col, 1.0, h, mix(0.55, 1.0, smoothstep(0.0, 0.6, h)), r, 0.0);
}`;
Tn.concrete = `
void surf(vec2 uv){
  float big = fbm(uv, vec2(2.0), 5, 1.0), mid = fbm(uv, vec2(12.0), 5, 2.0), fine = fbm(uv, vec2(180.0), 3, 3.0);
  float form = fbm(uv, vec2(2.0, 7.0), 5, 4.0);
  vec4 po = vor(uv * 70.0, vec2(70.0), 5.0); float pore = step(po.z, 0.35) * smoothstep(0.16 * po.w + 0.03, 0.02, po.x);
  vec4 po2 = vor(uv * 260.0, vec2(260.0), 6.0); float pore2 = step(po2.z, 0.5) * smoothstep(0.3 * po2.w, 0.05, po2.x);
  vec2 wu = uv + (vec2(fbm(uv, vec2(6.0), 3, 7.0), fbm(uv, vec2(6.0), 3, 8.0)) - 0.5) * 0.12 + (vec2(fbm(uv, vec2(48.0), 3, 17.0), fbm(uv, vec2(48.0), 3, 18.0)) - 0.5) * 0.022;
  vec4 cr = vor(wu * 3.0, vec2(3.0), 9.0);
  float crack = smoothstep(0.0045, 0.0012, cr.y - cr.x) * smoothstep(0.45, 0.6, fbm(uv, vec2(3.0), 2, 10.0));
  float chip = smoothstep(0.83, 0.87, fbm(uv, vec2(7.0), 4, 11.0) + (fine - 0.5) * 0.08 + (mid - 0.5) * 0.06);
  vec4 ag = vor(uv * 140.0, vec2(140.0), 12.0); float stone = smoothstep(0.5, 0.3, ag.x) * step(ag.z, 0.6);
  vec2 dj = min(uv, 1.0 - uv); float jd = min(dj.x, dj.y);
  float joint = smoothstep(0.0022, 0.0012, jd), jstain = smoothstep(0.07, 0.0, jd + (mid - 0.5) * 0.04);
  float h = 0.6 + (mid - 0.5) * 0.25 + (fine - 0.5) * 0.12 + (form - 0.5) * 0.06;
  h -= pore * 0.35 + pore2 * 0.08 + crack * 0.2; h = mix(h, 0.42 + stone * 0.12 + fine * 0.08, chip); h = mix(h, 0.05, joint);
  vec3 col = L(0.53, 0.52, 0.49) * (0.72 + 0.4 * big + 0.22 * (mid - 0.5) + 0.08 * (form - 0.5));
  col *= mix(vec3(1.04, 1.0, 0.94), vec3(0.95, 1.0, 1.05), fbm(uv, vec2(3.0), 3, 13.0));
  float st = smoothstep(0.55, 0.8, fbm(uv, vec2(4.0), 5, 14.0)); col *= 1.0 - st * 0.3;
  float ef = smoothstep(0.66, 0.85, fbm(uv, vec2(5.0), 4, 15.0)) * sat(fine * 1.6 - 0.2); col = mix(col, L(0.68, 0.67, 0.64), ef * 0.22);
  col *= 1.0 - pore * 0.5 - pore2 * 0.2 - crack * 0.6;
  vec3 agc = mix(L(0.38, 0.37, 0.35), L(0.54, 0.52, 0.47), ag.w); agc = mix(agc, L(0.46, 0.41, 0.34), step(0.45, ag.z));
  col = mix(col, mix(L(0.4, 0.39, 0.37) * (0.8 + 0.4 * fine), agc, stone * 0.8), chip);
  col *= 1.0 - jstain * 0.25; col = mix(col, L(0.1, 0.1, 0.1), joint);
  float r = 0.82 + (mid - 0.5) * 0.2 - (form - 0.5) * 0.15; r = mix(r, 0.95, chip); r = mix(r, 0.62, st * 0.3);
  float ao = 1.0 - pore * 0.5 - crack * 0.5 - joint * 0.6 - chip * 0.15;
  float pa = smoothstep(0.40, 0.47, fbm(uv, vec2(9.0), 5, 16.0) + (mid - 0.5) * 0.2) * (1.0 - chip) * (1.0 - crack) * (1.0 - pore);
  emit(col, pa, h, ao, r, 0.0);
}`;
Tn.brick = `
void surf(vec2 uv){
  float rows = 24.0, cols = 8.0; float y = uv.y * rows; float row = floor(y); float x = uv.x * cols + 0.5 * mod(row, 2.0); float cl = floor(x);
  vec2 f = vec2(fract(x), fract(y)); vec3 id = h3(vec2(cl, row), vec2(cols, rows), 1.0);
  float ed = fbm(uv, vec2(60.0), 3, 2.0);
  vec2 d = min(f, 1.0 - f) * vec2(225.0, 75.0);
  float mort = 5.0 + (ed - 0.5) * 5.0; float dm = min(d.x, d.y); float brick = smoothstep(mort, mort + 3.0, dm);
  float fine = fbm(uv, vec2(200.0), 3, 3.0), mid = fbm(uv, vec2(30.0), 4, 4.0);
  vec3 c = mix(L(0.52, 0.27, 0.2), L(0.42, 0.2, 0.15), id.x); c = mix(c, L(0.3, 0.17, 0.15), smoothstep(0.75, 1.0, id.y)); c = mix(c, L(0.58, 0.38, 0.26), smoothstep(0.85, 1.0, id.z));
  c *= (0.8 + 0.4 * mid) * (0.9 + 0.2 * fine);
  float pit = smoothstep(0.7, 0.8, fbm(uv, vec2(90.0), 3, 5.0)); c *= 1.0 - pit * 0.35;
  vec3 mc = L(0.5, 0.48, 0.44) * (0.75 + 0.5 * fine);
  float soot = smoothstep(0.5, 0.8, fbm(uv, vec2(3.0), 4, 6.0));
  vec3 col = mix(mc, c, brick) * (1.0 - soot * 0.35);
  float ef = smoothstep(0.7, 0.85, fbm(uv, vec2(5.0), 4, 7.0)) * brick; col = mix(col, L(0.7, 0.68, 0.64), ef * 0.3);
  float h = mix(0.25 + fine * 0.1, 0.7 + (mid - 0.5) * 0.15 + (fine - 0.5) * 0.1 - pit * 0.2 + (id.x - 0.5) * 0.12, brick);
  emit(col, 1.0, h, mix(0.6, 1.0, brick) * (1.0 - pit * 0.3), mix(0.95, 0.86 + (mid - 0.5) * 0.15, brick), 0.0);
}`;
Tn.epoxy = `
void surf(vec2 uv){
  float big = fbm(uv, vec2(3.0), 5, 1.0), mid = fbm(uv, vec2(20.0), 4, 2.0), fine = fbm(uv, vec2(250.0), 2, 3.0), mott = fbm(uv, vec2(9.0), 5, 11.0);
  vec3 col = L(0.41, 0.445, 0.435) * (0.78 + 0.3 * big + 0.22 * (mott - 0.5));
  col *= mix(vec3(1.03, 1.0, 0.97), vec3(0.95, 1.0, 1.03), fbm(uv, vec2(2.0), 3, 19.0));
  vec4 ag = vor(uv * 180.0, vec2(180.0), 12.0); col *= 1.0 + (ag.w - 0.5) * 0.14 * smoothstep(0.5, 0.2, ag.x);
  float gloss = smoothstep(0.35, 0.62, fbm(uv, vec2(5.0), 5, 4.0));          // sealer still intact
  float lane = smoothstep(0.35, 0.65, fbm(uv, vec2(1.0, 3.0), 3, 13.0));     // traffic lanes worn matt
  float worn = sat(1.0 - gloss * 0.85 + lane * 0.45 - 0.15);
  float sc1 = scr(uv, 14.0, 5.0, 0.012, 0.5, 6.3, 0.7), sc2 = scr(uv, 40.0, 6.0, 0.02, 0.0, 6.3, 0.5);
  float t1 = abs(uv.y - 0.31 - 0.06 * sin(uv.x * TAU)), t2 = abs(uv.x - 0.62 - 0.09 * sin(uv.y * TAU + 1.0));
  float t3 = abs(uv.y - 0.74 - 0.1 * sin(uv.x * TAU * 2.0 + 2.0)), t4 = abs(uv.x - 0.2 - 0.05 * sin(uv.y * TAU + 4.0));
  float tread = 0.6 + 0.4 * sin((uv.x + uv.y) * TAU * 90.0);
  float tm = smoothstep(0.022, 0.016, t1) * smoothstep(0.35, 0.6, fbm(uv, vec2(8.0), 3, 7.0)) + smoothstep(0.02, 0.014, t2) * smoothstep(0.4, 0.65, fbm(uv, vec2(6.0), 3, 8.0))
           + smoothstep(0.026, 0.018, t3) * smoothstep(0.45, 0.7, fbm(uv, vec2(5.0), 3, 14.0)) + smoothstep(0.018, 0.012, t4) * smoothstep(0.4, 0.65, fbm(uv, vec2(7.0), 3, 15.0));
  tm = sat(tm * tread);
  col = mix(col, L(0.1, 0.1, 0.105), tm * 0.75);
  col *= 1.0 - worn * 0.1; col = mix(col, col * 1.25, sc1 * 0.4);
  float dirt = smoothstep(0.55, 0.85, fbm(uv, vec2(2.0), 4, 9.0)); col = mix(col, L(0.3, 0.29, 0.26), dirt * 0.3);
  float r = mix(0.1, 0.52, worn) + sc1 * 0.2 + sc2 * 0.15 + tm * 0.3 + dirt * 0.2 + (mid - 0.5) * 0.12 + (mott - 0.5) * 0.1;
  float h = 0.5 + (fine - 0.5) * 0.05 + (mid - 0.5) * 0.06 - sc1 * 0.2 - sc2 * 0.08 + tm * 0.05 + (gloss - 0.5) * 0.03;
  float chip = smoothstep(0.87, 0.9, fbm(uv, vec2(14.0), 5, 10.0) + (fine - 0.5) * 0.06); col = mix(col, L(0.44, 0.44, 0.43) * (0.75 + 0.5 * fine), chip); h -= chip * 0.3; r = mix(r, 0.85, chip);
  emit(col, 1.0, h, 1.0 - chip * 0.2, r, 0.0);
}`;
var n3 = `
  float fine = fbm(uv, vec2(260.0), 2, 1.0), mid = fbm(uv, vec2(16.0), 4, 2.0), big = fbm(uv, vec2(2.0), 4, 3.0);
  float chalk = smoothstep(0.3, 0.8, fbm(uv, vec2(1.0, 2.0), 4, 4.0));
  float dirt = smoothstep(0.42, 0.85, fbm(uv, vec2(3.0, 2.0), 5, 5.0));
  float vs1 = fbm(uv, vec2(70.0, 1.0), 3, 6.0), vs2 = fbm(uv, vec2(22.0, 1.0), 3, 16.0), vs3 = fbm(uv, vec2(9.0, 2.0), 3, 17.0);
  float steel = smoothstep(0.55, 0.8, chip);
  float primer = smoothstep(0.15, 0.4, chip) * (1.0 - steel);
  float rustN = fbm(uv, vec2(60.0), 4, 7.0);
  float fresh = steel * smoothstep(0.78, 0.86, fbm(uv, vec2(25.0), 3, 8.0));
  vec3 rustC = mix(L(0.2, 0.135, 0.105), L(0.36, 0.23, 0.15), rustN);
  rustC = mix(rustC, L(0.5, 0.33, 0.18), smoothstep(0.7, 0.95, fbm(uv, vec2(120.0), 2, 9.0)) * 0.5);
  vec3 nt = vec3(0.0); float ta = shade * (0.9 + 0.2 * (mid - 0.5) + 0.2 * (big - 0.5));
  // dirt film: broad grime + fine and broad vertical wash streaks
  float df = sat(dirt * 0.3 + smoothstep(0.55, 0.85, vs1) * 0.3 * (0.4 + dirt) + smoothstep(0.55, 0.8, vs2) * 0.38 * (0.3 + dirt) + smoothstep(0.5, 0.8, vs3) * 0.2);
  float clean = smoothstep(0.6, 0.85, 1.0 - vs2) * 0.5;            // rain-washed lighter streaks
  float rs = sat(stain * 0.7 + run * 0.85);
  ta *= 1.0 + clean * 0.08 - chalk * 0.06;
  OV(vec3(0.72), chalk * 0.075 + clean * 0.02);
  OV(L(0.24, 0.22, 0.19), df * 0.42);
  OV(mix(L(0.3, 0.2, 0.14), L(0.44, 0.28, 0.16), rustN), rs * 0.5);
  OV(mix(L(0.5, 0.25, 0.2), L(0.55, 0.54, 0.5), 0.35), primer);
  OV(rustC, steel);
  OV(L(0.55, 0.55, 0.57), fresh);
  float h = 0.62 + (fine - 0.5) * 0.05 + (mid - 0.5) * 0.04;
  h = mix(h, 0.5, primer); h = mix(h, 0.36 + rustN * 0.14, steel); h += rs * 0.02 * rustN;
  float r = baseR + chalk * 0.26 + df * 0.3 - clean * 0.06 + (mid - 0.5) * 0.14 + (big - 0.5) * 0.1; r = mix(r, 0.75, primer); r = mix(r, 0.92, steel); r = mix(r, 0.35, fresh); r = mix(r, 0.72, rs * 0.6);
  float m = fresh * 0.95 + (steel - fresh) * 0.15;
  float ao = 1.0 - steel * 0.25 - primer * 0.1;
`;
Tn.paint = `
void surf(vec2 uv){
  float chip, stain, run; paintDmg(uv, uP.x, chip, stain, run);
  float shade = 0.8, baseR = 0.40;
  ${n3}
  emit(nt, ta, h, ao, r, m);
}`;
Tn.hazard = `
void surf(vec2 uv){
  float chip, stain, run; paintDmg(uv, 1.4, chip, stain, run);
  float shade = 1.0, baseR = 0.5;
  ${n3}
  float s = fract((uv.x + uv.y) * 5.0);
  float yel = smoothstep(0.244, 0.256, abs(s - 0.5) + (fbm(uv, vec2(80.0), 2, 41.0) - 0.5) * 0.02);
  vec3 pc = mix(L(0.1, 0.1, 0.11), L(0.86, 0.66, 0.1), yel);
  emit(nt + pc * ta, 1.0, h, ao, r, m);
}`;
Tn.hull = `
void surf(vec2 uv){
  float ry = uv.y * 2.0; float row = floor(ry); float fy = fract(ry); float sx = fract(uv.x + 0.5 * mod(row, 2.0));
  float dh = min(fy, 1.0 - fy) * 2.0, dv = min(sx, 1.0 - sx) * 4.0; float dseam = min(dh, dv);
  float wn = fbm(uv, vec2(200.0), 2, 1.0);
  float bead = smoothstep(0.012, 0.004, dseam + (wn - 0.5) * 0.004);
  float ripple = 0.75 + 0.25 * sin((uv.x + uv.y) * TAU * 400.0);
  float dish = cos(uv.x * TAU * 8.0) * 0.5 + 0.5;
  float big = fbm(uv, vec2(2.0), 4, 2.0), mid = fbm(uv, vec2(14.0), 4, 3.0), fine = fbm(uv, vec2(220.0), 2, 4.0);
  float roller = fbm(uv, vec2(120.0, 30.0), 3, 5.0);
  float seamK = smoothstep(0.12, 0.0, dseam);
  float pit = fbm(uv, vec2(70.0), 4, 7.0);
  float rust = smoothstep(0.72, 0.79, fbm(uv, vec2(10.0), 5, 6.0) + seamK * 0.2);
  rust *= smoothstep(0.3, 0.5, pit + rust * 0.3);
  float streak = fbm(uv, vec2(110.0, 1.0), 3, 8.0);
  float wp = 0.0;
  for (int i = 1; i <= 4; i++){
    vec2 q = uv + vec2(0.0, float(i) * 0.03); float qy = fract(q.y * 2.0);
    float qs = smoothstep(0.02, 0.0, min(qy, 1.0 - qy) * 2.0); float qr = smoothstep(0.72, 0.79, fbm(q, vec2(10.0), 5, 6.0));
    wp = max(wp, max(qs * 0.7, qr) * (1.0 - float(i) / 5.0));
  }
  float weep = wp * smoothstep(0.4, 0.75, streak);
  float salt = smoothstep(0.6, 0.85, fbm(uv, vec2(3.0, 9.0), 4, 9.0));
  vec3 nt = vec3(0.0); float ta = 0.82 * (0.88 + 0.2 * (big - 0.5) + 0.14 * (mid - 0.5) + 0.08 * (roller - 0.5));
  OV(vec3(0.6), salt * 0.025 * (0.5 + roller));
  OV(L(0.45, 0.27, 0.14), weep * 0.7);
  OV(mix(L(0.25, 0.16, 0.11), L(0.5, 0.31, 0.17), pit), rust);
  float h = 0.5 + (roller - 0.5) * 0.05 + (fine - 0.5) * 0.03 + bead * 0.35 * ripple + (dish - 0.5) * 0.1 - rust * 0.08 * (1.0 - pit);
  float r = 0.5 + (mid - 0.5) * 0.15 + salt * 0.2; r = mix(r, 0.9, rust); r = mix(r, 0.7, weep * 0.5);
  emit(nt, ta, h, 1.0 - rust * 0.2 - smoothstep(0.03, 0.012, dseam) * (1.0 - bead) * 0.3, r, rust * 0.1);
}`;
Tn.galv = `
void surf(vec2 uv){
  vec2 wu = uv + (vec2(fbm(uv, vec2(8.0), 2, 1.0), fbm(uv, vec2(8.0), 2, 2.0)) - 0.5) * 0.03;
  vec4 a = vor(wu * 22.0, vec2(22.0), 3.0); vec4 b = vor(wu * 50.0 + 1.5, vec2(50.0), 4.0);
  float sp = mix(a.w, b.w, 0.35);
  float edge = smoothstep(0.0, 0.08, a.y - a.x);
  float big = fbm(uv, vec2(2.0), 4, 5.0), fine = fbm(uv, vec2(200.0), 2, 6.0), mid = fbm(uv, vec2(20.0), 4, 7.0);
  vec3 col = vec3(0.56, 0.58, 0.6) * (0.72 + 0.4 * sp) * (0.92 + 0.16 * big);
  float wr = smoothstep(0.55, 0.85, fbm(uv, vec2(6.0), 5, 8.0)) * (0.4 + 0.6 * fbm(uv, vec2(90.0), 3, 10.0));
  col = mix(col, L(0.74, 0.74, 0.72), wr * 0.4);
  float rs = rustMask(uv, vec2(9.0), 0.8, 9.0);
  col = mix(col, L(0.42, 0.27, 0.16) * (0.7 + 0.6 * fine), rs);
  float r = 0.3 + 0.28 * sp + (mid - 0.5) * 0.15 + wr * 0.3; r = mix(r, 0.9, rs);
  float h = 0.5 + (sp - 0.5) * 0.08 * edge + (fine - 0.5) * 0.04 + wr * 0.05 * fine - (1.0 - edge) * 0.03;
  emit(col, 1.0, h, 1.0, r, 1.0 - wr * 0.45 - rs * 0.9);
}`;
Tn.metal = `
void surf(vec2 uv){
  float big = fbm(uv, vec2(2.0), 5, 1.0), mid = fbm(uv, vec2(18.0), 4, 2.0), fine = fbm(uv, vec2(240.0), 2, 3.0);
  float smudge = fbm(uv, vec2(5.0, 7.0), 5, 4.0);
  float s1 = scr(uv, 9.0, 5.0, 0.006, 0.2, 6.3, 0.6), s2 = scr(uv, 30.0, 6.0, 0.012, 1.0, 6.3, 0.5), s3 = scr(uv, 70.0, 7.0, 0.03, 2.0, 6.3, 0.4);
  float sc = sat(max(s1, max(s2 * 0.8, s3 * 0.5)));
  float rust = rustMask(uv, vec2(12.0), 0.74, 8.0) * uP.x;
  float scale_ = smoothstep(0.4, 0.7, fbm(uv, vec2(7.0), 4, 10.0));
  vec3 nt = vec3(0.0); float ta = 0.95 * (0.85 + 0.2 * (big - 0.5) + 0.16 * (mid - 0.5)) * (1.0 - scale_ * 0.18);
  OV(vec3(0.55, 0.56, 0.58), sc * 0.3);
  OV(mix(L(0.27, 0.17, 0.12), L(0.5, 0.31, 0.17), fbm(uv, vec2(90.0), 3, 11.0)), rust);
  float r = 0.42 + (smudge - 0.5) * 0.3 + (mid - 0.5) * 0.1 - sc * 0.15 + scale_ * 0.08; r = mix(r, 0.9, rust);
  float h = 0.5 + (fine - 0.5) * 0.04 + (mid - 0.5) * 0.04 - sc * 0.12 + rust * 0.08 * fine;
  emit(nt, ta, h, 1.0 - rust * 0.2, r, 1.0 - rust * 0.85);
}`;
Tn.brushed = `
void surf(vec2 uv){
  float l1 = fbm(uv, vec2(2.0, 300.0), 3, 1.0), l2 = fbm(uv, vec2(6.0, 120.0), 3, 2.0), l3 = fbm(uv, vec2(1.0, 500.0), 2, 12.0);
  float big = fbm(uv, vec2(3.0), 4, 3.0), smudge = fbm(uv, vec2(6.0), 5, 4.0);
  float sc = scr(uv, 12.0, 5.0, 0.008, 0.6, 6.3, 0.4);
  float tar = smoothstep(0.45, 0.9, fbm(uv, vec2(5.0), 5, 6.0));
  vec3 nt = vec3(0.0); float ta = 0.95 * (0.82 + 0.16 * (l1 - 0.5) + 0.14 * (l2 - 0.5) + 0.1 * (big - 0.5)) * (1.0 - tar * 0.13);
  OV(vec3(0.7), sc * 0.2);
  float r = 0.3 + (l1 - 0.5) * 0.2 + (smudge - 0.5) * 0.2 + tar * 0.18 - sc * 0.08;
  float h = 0.5 + (l1 - 0.5) * 0.2 + (l3 - 0.5) * 0.2 + (l2 - 0.5) * 0.1 - sc * 0.2;
  emit(nt, ta, h, 1.0, r, 1.0);
}`;
Tn.rust = `
void surf(vec2 uv){
  vec2 wu = uv + (vec2(fbm(uv, vec2(5.0), 3, 1.0), fbm(uv, vec2(5.0), 3, 2.0)) - 0.5) * 0.08;
  float n = fbm(wu, vec2(6.0), 7, 3.0);
  float fl = fbm(wu, vec2(11.0), 6, 4.0);
  float tf = fract(fl * 4.0); float layer = floor(fl * 4.0) / 4.0 + smoothstep(0.0, 0.45, tf) * 0.25;
  float flakeEdge = smoothstep(0.1, 0.0, tf) * smoothstep(0.4, 0.6, fbm(uv, vec2(9.0), 3, 14.0));
  vec4 pv = vor(uv * 70.0, vec2(70.0), 5.0); float pit = step(pv.z, 0.5) * smoothstep(0.35 * pv.w + 0.05, 0.03, pv.x);
  vec4 pv2 = vor(uv * 190.0, vec2(190.0), 15.0); float speck = smoothstep(0.35, 0.1, pv2.x) * step(pv2.z, 0.4);
  float grain = fbm(uv, vec2(220.0), 3, 6.0);
  float scaleI = smoothstep(0.75, 0.8, fbm(wu, vec2(4.0), 5, 7.0) + (grain - 0.5) * 0.1);
  float h = 0.25 + layer * 0.4 + (n - 0.5) * 0.3 + (grain - 0.5) * 0.14 - pit * 0.2 + speck * 0.04;
  h = mix(h, 0.8 + (grain - 0.5) * 0.04, scaleI);
  float t = sat(layer * 0.5 + n * 0.55 + (grain - 0.5) * 0.35);
  vec3 c = mix(L(0.26, 0.17, 0.13), L(0.4, 0.25, 0.16), smoothstep(0.25, 0.6, t));
  float bloom = smoothstep(0.55, 0.85, fbm(uv, vec2(7.0), 5, 8.0));
  c = mix(c, L(0.55, 0.34, 0.17), bloom * (0.35 + 0.65 * smoothstep(0.4, 0.7, t)));
  c = mix(c, L(0.62, 0.45, 0.25), smoothstep(0.7, 0.95, fbm(uv, vec2(34.0), 4, 18.0)) * 0.4);
  c = mix(c, L(0.2, 0.14, 0.12), sat(flakeEdge * 0.6 + pit * 0.7));
  c *= (0.8 + 0.4 * grain) * (0.9 + 0.2 * speck);
  float streak = fbm(uv, vec2(60.0, 2.0), 3, 9.0); c = mix(c, L(0.5, 0.31, 0.17), smoothstep(0.55, 0.8, streak) * 0.2);
  c = mix(c, L(0.3, 0.3, 0.33) * (0.8 + 0.4 * grain), scaleI);
  float r = 0.9 + (grain - 0.5) * 0.15 - bloom * 0.06; r = mix(r, 0.55, scaleI);
  emit(c, 1.0, h, 1.0 - pit * 0.4 - flakeEdge * 0.25, r, scaleI * 0.35);
}`;
Tn.diamond = `
void surf(vec2 uv){
  vec2 p = uv * 12.0; vec2 i = floor(p); vec2 q = fract(p) - 0.5; float par = mod(i.x + i.y, 2.0);
  vec2 d = (par < 0.5 ? vec2(q.x + q.y, q.x - q.y) : vec2(q.x - q.y, q.x + q.y)) * 0.7071;
  float e = length(d * vec2(1.0 / 0.46, 1.0 / 0.13));
  float loz = smoothstep(1.0, 0.55, e), top = smoothstep(0.75, 0.4, e);
  float big = fbm(uv, vec2(2.0), 4, 1.0), mid = fbm(uv, vec2(16.0), 4, 2.0), fine = fbm(uv, vec2(200.0), 2, 3.0);
  float wear = smoothstep(0.3, 0.7, big);
  float grime = (1.0 - loz) * smoothstep(0.3, 0.65, fbm(uv, vec2(8.0), 4, 4.0));
  float sc = scr(uv, 20.0, 5.0, 0.02, 0.0, 6.3, 0.5);
  vec3 col = vec3(0.42, 0.43, 0.45) * (0.85 + 0.3 * (mid - 0.5));
  col = mix(col, vec3(0.68, 0.69, 0.7), top * (0.4 + 0.6 * wear));
  col = mix(col, L(0.22, 0.19, 0.16), grime * 0.8);
  float rust = smoothstep(0.7, 0.86, fbm(uv, vec2(10.0), 5, 6.0) + (fine - 0.5) * 0.12) * (1.0 - top) * (0.6 + 0.4 * fine); col = mix(col, L(0.42, 0.27, 0.16) * (0.7 + 0.6 * fine), rust);
  float r = 0.5 + (mid - 0.5) * 0.15; r = mix(r, 0.22, top * (0.4 + 0.6 * wear)); r = mix(r, 0.85, grime); r = mix(r, 0.9, rust); r -= sc * 0.1;
  float h = 0.2 + loz * 0.7 + (fine - 0.5) * 0.03 - sc * 0.03 * top;
  emit(col, 1.0, h, mix(1.0, 0.6, smoothstep(1.5, 1.0, e) * (1.0 - loz)), r, 1.0 - grime * 0.8 - rust * 0.9);
}`;
Tn.corrugated = `
void surf(vec2 uv){
  float w = uv.x * 10.0; float cz = 0.5 + 0.5 * cos(w * TAU);
  float big = fbm(uv, vec2(2.0), 4, 1.0), fine = fbm(uv, vec2(160.0, 480.0), 2, 3.0);
  float streak = fbm(uv, vec2(40.0, 1.0), 3, 6.0), streak2 = fbm(uv, vec2(10.0, 1.0), 3, 16.0);
  float lapV = smoothstep(0.004, 0.0015, abs(uv.y - 0.012) * 2.286);
  float lapZone = smoothstep(0.32, 0.0, (uv.y - 0.012) * 2.286) * step(0.012, uv.y);       // drip end of the upper sheet
  float fi = floor(w + 0.5); float onC = step(mod(fi, 5.0), 0.5);
  float fd = length(vec2((w - fi) / 10.0 * 0.762, (uv.y - 0.5) * 2.286));
  float fast = onC * smoothstep(0.008, 0.006, fd), washer = onC * smoothstep(0.014, 0.011, fd) * (1.0 - fast);
  float rg = fbm(uv, vec2(90.0, 270.0), 3, 15.0);
  float which = smoothstep(0.45, 0.7, fbm(uv, vec2(3.0, 1.0), 3, 5.0));
  float rust = smoothstep(0.5, 0.95, lapZone * which * (0.55 + 0.9 * streak) + (rg - 0.5) * 0.22) * (0.5 + 0.5 * rg);
  vec3 col = vec3(0.43, 0.47, 0.52) * (0.9 + 0.2 * (big - 0.5)) * (0.95 + 0.1 * (streak2 - 0.5));
  col = mix(col, vec3(0.6, 0.62, 0.64), smoothstep(0.6, 0.9, streak) * 0.12);
  float dirtV = (1.0 - cz) * smoothstep(0.4, 0.75, fbm(uv, vec2(3.0, 2.0), 4, 7.0)) * 0.5;
  col = mix(col, L(0.25, 0.24, 0.22), dirtV * 0.6);
  col = mix(col, mix(L(0.24, 0.16, 0.12), L(0.42, 0.28, 0.17), rg), rust);
  col = mix(col, vec3(0.5, 0.52, 0.54), fast); col *= 1.0 - washer * 0.4;
  col *= 1.0 - lapV * 0.5;
  float h = cz * 0.9 + (fine - 0.5) * 0.008 + fast * 0.05 - lapV * 0.03;
  float r = 0.5 + (streak2 - 0.5) * 0.14 + (big - 0.5) * 0.12; r = mix(r, 0.8, dirtV); r = mix(r, 0.92, rust);
  emit(col, 1.0, h, mix(0.72, 1.0, smoothstep(0.0, 0.6, cz)) * (1.0 - lapV * 0.4), r, 0.72 * (1.0 - rust * 0.9) * (1.0 - dirtV * 0.6));
}`;
Tn.chainlink = `
void surf(vec2 uv){
  float n = 7.0; float a = (uv.x + uv.y) * n, b = (uv.x - uv.y) * n;
  float da = abs(fract(a) - 0.5), db = abs(fract(b) - 0.5);
  float rw = 0.044;
  float over = mod(floor(a) + floor(b), 2.0) < 0.5 ? 1.0 : -1.0;
  float pa = sqrt(max(0.0, 1.0 - (da / rw) * (da / rw))), pb = sqrt(max(0.0, 1.0 - (db / rw) * (db / rw)));
  float za = over * cos((fract(b) - 0.5) * 3.14159), zb = -over * cos((fract(a) - 0.5) * 3.14159);
  float ha = da < rw ? 0.45 + 0.2 * za + 0.3 * pa : 0.0, hb = db < rw ? 0.45 + 0.2 * zb + 0.3 * pb : 0.0;
  float px = uTexel * n * 1.41421;
  float alpha = max(smoothstep(rw + px * 0.5, rw - px * 0.5, da), smoothstep(rw + px * 0.5, rw - px * 0.5, db));
  float fine = fbm(uv, vec2(120.0), 3, 1.0);
  vec3 col = vec3(0.6, 0.62, 0.64) * (0.8 + 0.3 * fine);
  float rust = smoothstep(0.62, 0.75, fbm(uv, vec2(9.0), 4, 3.0)); col = mix(col, L(0.42, 0.26, 0.15), rust * 0.8);
  emit(col, alpha, max(ha, hb), 1.0, mix(0.4 + 0.2 * fine, 0.9, rust), 1.0 - rust * 0.9);
}`;
Tn.gunmetal = `
void surf(vec2 uv){
  float fine = fbm(uv, vec2(160.0), 3, 1.0), mid = fbm(uv, vec2(12.0), 4, 2.0), big = fbm(uv, vec2(2.0), 4, 3.0);
  vec4 g = vor(uv * 200.0, vec2(200.0), 4.0);
  float wear = smoothstep(0.66, 0.92, fbm(uv, vec2(4.0), 5, 5.0) + (fine - 0.5) * 0.1) * uP.x;
  float s1 = scr(uv, 8.0, 6.0, 0.005, 0.3, 6.3, 0.3), s2 = scr(uv, 24.0, 7.0, 0.011, 1.2, 6.3, 0.32), s3 = scr(uv, 60.0, 8.0, 0.03, 0.0, 6.3, 0.3);
  float sc = sat(max(s1 * uP.x, max(s2 * 0.8, s3 * 0.6)));
  float bright = sat(wear * 0.22 + sc * (0.3 + 0.4 * uP.x));
  float oil = smoothstep(0.4, 0.75, fbm(uv, vec2(3.0, 5.0), 4, 9.0));
  vec3 nt = vec3(0.0); float ta = 0.9 * (0.8 + 0.25 * (mid - 0.5) + 0.2 * (g.w - 0.5) + 0.15 * (big - 0.5));
  OV(vec3(0.42, 0.42, 0.44), bright * 0.6);
  float r = 0.58 + (g.w - 0.5) * 0.12 + (mid - 0.5) * 0.1 - oil * 0.14 - wear * 0.14; r = mix(r, 0.3, bright * 0.8);
  float h = 0.5 + (g.x - 0.5) * 0.12 + (fine - 0.5) * 0.1 - sc * 0.25 - wear * 0.05;
  emit(nt, ta, h, 1.0 - sc * 0.1, r, mix(0.75, 1.0, bright));
}`;
Tn.polymer = `
void surf(vec2 uv){
  vec4 g = vor(uv * 40.0, vec2(40.0), 1.0); vec4 g2 = vor(uv * 90.0 + 0.5, vec2(90.0), 2.0);
  float fine = fbm(uv, vec2(120.0), 2, 3.0), big = fbm(uv, vec2(3.0), 4, 4.0);
  float stip = smoothstep(0.6, 0.1, g.x) * (0.5 + 0.5 * g.w) * 0.7 + smoothstep(0.6, 0.1, g2.x) * 0.3;
  float scuff = smoothstep(0.62, 0.8, fbm(uv, vec2(4.0), 5, 5.0));
  float sc = scr(uv, 10.0, 6.0, 0.01, 0.5, 6.3, 0.4);
  vec3 nt = vec3(0.0); float ta = 0.92 * (0.9 + 0.12 * (big - 0.5) + 0.08 * (fine - 0.5));
  OV(vec3(0.45), sc * 0.25 + scuff * 0.06);
  float h = 0.3 + stip * 0.6 * (1.0 - scuff * 0.6) + (fine - 0.5) * 0.05 - sc * 0.2;
  float r = 0.62 + (stip - 0.5) * 0.1 + (big - 0.5) * 0.1 - scuff * 0.22 + sc * 0.1;
  emit(nt, ta, h, 0.8 + 0.2 * stip, r, 0.0);
}`;
Tn.carbon = `
void surf(vec2 uv){
  vec2 p = uv * 12.0; vec2 i = floor(p), q = fract(p);
  float warpTop = step(mod(i.x - i.y + 400.0, 4.0), 1.5);
  float prof = warpTop > 0.5 ? sin(q.x * 3.14159) : sin(q.y * 3.14159);
  float fib = warpTop > 0.5 ? fbm(uv, vec2(240.0, 12.0), 2, 1.0) : fbm(uv, vec2(12.0, 240.0), 2, 5.0);
  float h = 0.35 + 0.5 * pow(prof, 0.6) + (fib - 0.5) * 0.12;
  vec3 col = vec3(0.035, 0.036, 0.04) * (0.7 + 0.6 * fib) * (warpTop > 0.5 ? 1.0 : 0.8);
  float big = fbm(uv, vec2(2.0), 3, 2.0);
  emit(col, 1.0, h, 0.6 + 0.4 * prof, 0.32 + (fib - 0.5) * 0.2 + (big - 0.5) * 0.1, 0.0);
}`;
Tn.fabric = `
void surf(vec2 uv){
  float f = 36.0; vec2 p = uv * f; vec2 i = floor(p), q = fract(p);
  float top = mod(i.x + i.y, 2.0);
  float pw = sin(q.x * 3.14159), pf = sin(q.y * 3.14159);
  float h = top > 0.5 ? pw * (0.6 + 0.4 * pf) : pf * (0.6 + 0.4 * pw) * 0.85;
  float fz = fbm(uv, vec2(150.0), 3, 1.0), big = fbm(uv, vec2(2.0), 4, 2.0);
  float thr = h3(vec2(top > 0.5 ? i.x : i.y, top), vec2(f), 3.0).x;
  float ta = 0.9 * (0.55 + 0.45 * h) * (0.85 + 0.2 * (thr - 0.5) + 0.2 * (fz - 0.5) + 0.2 * (big - 0.5));
  emit(vec3(0.0), ta, 0.2 + h * 0.7 + (fz - 0.5) * 0.15, 0.5 + 0.5 * h, 0.92, 0.0);
}`;
Tn.armor = `
void surf(vec2 uv){
  float chip, stain, run; paintDmg(uv, 0.5, chip, stain, run);
  float fine = fbm(uv, vec2(200.0), 2, 1.0), mid = fbm(uv, vec2(14.0), 4, 2.0), big = fbm(uv, vec2(2.0), 4, 3.0);
  float grime = smoothstep(0.45, 0.8, fbm(uv, vec2(3.0, 4.0), 5, 4.0)); float sc = scr(uv, 14.0, 5.0, 0.008, 0.4, 6.3, 0.5);
  float sub = smoothstep(0.5, 0.75, chip), prim = smoothstep(0.15, 0.4, chip) * (1.0 - sub);
  vec3 nt = vec3(0.0); float ta = 0.85 * (0.92 + 0.14 * (mid - 0.5) + 0.1 * (big - 0.5));
  OV(L(0.2, 0.18, 0.15), grime * 0.07 * (0.5 + fine));
  OV(vec3(0.55), sc * 0.3);
  OV(L(0.5, 0.5, 0.47), prim);
  float wv = fbm(uv, vec2(160.0, 8.0), 2, 6.0);
  OV(L(0.4, 0.38, 0.33) * (0.6 + 0.8 * wv), sub);
  float h = 0.6 + (fine - 0.5) * 0.04 + (mid - 0.5) * 0.03 - prim * 0.1 - sub * 0.25 - sc * 0.08;
  float r = 0.36 + (mid - 0.5) * 0.1 + grime * 0.1 + sc * 0.15; r = mix(r, 0.6, prim); r = mix(r, 0.75, sub);
  emit(nt, ta, h, 1.0 - sub * 0.2, r, 0.0);
}`;
Tn.wood = `
void surf(vec2 uv){
  vec4 kv = vor(uv * vec2(2.0, 4.0), vec2(2.0, 4.0), 1.0); float isK = step(kv.z, 0.3);
  float knot = isK * smoothstep(0.2, 0.0, length((kv.x) * vec2(1.0))), core = isK * smoothstep(0.05, 0.03, kv.x);
  float wob = fbm(uv, vec2(1.0, 3.0), 3, 2.0);
  float ring = fract(uv.y * 44.0 + (wob - 0.5) * 2.4 + knot * knot * 4.0 + (fbm(uv, vec2(4.0, 30.0), 2, 12.0) - 0.5) * 0.35);
  float late = smoothstep(0.5, 0.92, ring) * (1.0 - smoothstep(0.92, 1.0, ring));
  float fib = fbm(uv, vec2(3.0, 260.0), 3, 3.0), fib2 = fbm(uv, vec2(8.0, 90.0), 3, 4.0);
  float saw = 0.5 + 0.5 * sin((uv.x + 0.02 * sin(uv.y * TAU * 2.0)) * TAU * 240.0);
  float sawK = smoothstep(0.35, 0.7, fbm(uv, vec2(3.0), 3, 5.0));
  float grey = smoothstep(0.2, 0.68, fbm(uv, vec2(2.0, 3.0), 5, 6.0));
  float crack = smoothstep(0.84, 0.87, fbm(uv, vec2(2.0, 110.0), 3, 7.0)) * smoothstep(0.45, 0.65, fbm(uv, vec2(5.0, 3.0), 3, 8.0));
  vec3 early = L(0.58, 0.49, 0.38), lateC = L(0.36, 0.28, 0.2);
  float bigv = fbm(uv, vec2(1.0, 2.0), 3, 21.0);
  vec3 col = mix(early, lateC, late * 0.9) * (0.85 + 0.6 * (fib - 0.5) + 0.4 * (fib2 - 0.5)) * (0.78 + 0.44 * bigv);
  col = mix(col, lateC * 0.8, knot * 0.5); col = mix(col, L(0.28, 0.17, 0.09), core);
  col = mix(col, L(0.47, 0.465, 0.45) * (0.7 + 0.6 * fib) * (1.0 - late * 0.3), grey * 0.82);
  float dirt = smoothstep(0.55, 0.85, fbm(uv, vec2(4.0), 5, 9.0)); col *= 1.0 - dirt * 0.35;
  col *= 1.0 - crack * 0.55;
  float h = 0.5 + (fib - 0.5) * 0.4 + (late - 0.5) * 0.2 - (saw - 0.5) * 0.12 * sawK + (fib2 - 0.5) * 0.15 - crack * 0.3 + core * 0.05;
  emit(col, 1.0, h, 1.0 - crack * 0.5, 0.82 + (fib - 0.5) * 0.15 + grey * 0.08 - core * 0.15, 0.0);
}`;
Tn.plastic = `
void surf(vec2 uv){
  float fine = fbm(uv, vec2(220.0), 3, 1.0), mid = fbm(uv, vec2(14.0), 4, 2.0), big = fbm(uv, vec2(2.0), 4, 3.0);
  float scuff = smoothstep(0.55, 0.75, fbm(uv, vec2(5.0, 8.0), 5, 4.0));
  float s1 = scr(uv, 7.0, 5.0, 0.005, 0.2, 6.3, 0.35), s2 = scr(uv, 22.0, 6.0, 0.012, 1.0, 6.3, 0.3), s3 = scr(uv, 50.0, 7.0, 0.03, 2.0, 6.3, 0.25);
  float sc = sat(max(s1, max(s2 * 0.8, s3 * 0.5)));
  float dirt = smoothstep(0.5, 0.85, fbm(uv, vec2(3.0), 5, 8.0));
  vec3 nt = vec3(0.0); float ta = 0.9 * (0.92 + 0.1 * (mid - 0.5) + 0.1 * (big - 0.5));
  OV(vec3(0.6), sc * 0.22 + scuff * 0.03 * fine);
  OV(L(0.25, 0.22, 0.18), dirt * 0.4);
  float h = 0.5 + (fine - 0.5) * 0.12 + (mid - 0.5) * 0.04 - sc * 0.25;
  emit(nt, ta, h, 1.0, 0.42 + (fine - 0.5) * 0.08 + scuff * 0.2 + sc * 0.2 + dirt * 0.2, 0.0);
}`;
Tn.tarp = `
void surf(vec2 uv){
  vec2 wu = uv + (vec2(fbm(uv, vec2(2.0), 3, 1.0), fbm(uv, vec2(2.0), 3, 2.0)) - 0.5) * 0.12;
  float f1 = 1.0 - abs(gn(wu * vec2(2.0, 7.0), vec2(2.0, 7.0), 3.0)) * 2.4;        // long drape folds
  float f2 = 1.0 - abs(gn(wu * vec2(5.0, 13.0) + 2.0, vec2(5.0, 13.0), 4.0)) * 2.4; // finer wrinkles
  f1 = smoothstep(0.0, 1.0, sat(f1)); f2 = smoothstep(0.2, 1.0, sat(f2));
  float bill = fbm(wu, vec2(2.0, 3.0), 3, 5.0);
  float scrim = max(smoothstep(0.42, 0.5, abs(fract(uv.x * 200.0) - 0.5)), smoothstep(0.42, 0.5, abs(fract(uv.y * 200.0) - 0.5)));
  float fine = fbm(uv, vec2(240.0), 2, 6.0), mid = fbm(uv, vec2(14.0), 4, 7.0);
  float h = 0.25 + bill * 0.35 + f1 * 0.22 + f2 * 0.07 + scrim * 0.02 + (fine - 0.5) * 0.012;
  float dirt = smoothstep(0.5, 0.85, fbm(uv, vec2(4.0), 5, 8.0) + (0.5 - f1) * 0.08);
  vec3 nt = vec3(0.0); float ta = 0.9 * (0.88 + 0.14 * (mid - 0.5)) * (1.0 - scrim * 0.06);
  OV(vec3(0.5), smoothstep(0.85, 1.0, f1) * 0.03);
  OV(L(0.3, 0.27, 0.22), dirt * 0.3);
  emit(nt, ta, h, 0.9 + 0.1 * smoothstep(0.1, 0.7, f1), 0.48 + (mid - 0.5) * 0.15 + dirt * 0.25, 0.0);
}`;
Tn.cardboard = `
void surf(vec2 uv){
  float fl = 0.5 + 0.5 * cos(uv.y * TAU * 140.0);
  float fib = fbm(uv, vec2(40.0, 160.0), 3, 1.0), fine = fbm(uv, vec2(250.0), 2, 2.0), big = fbm(uv, vec2(2.0), 4, 3.0);
  float sn = fbm(uv, vec2(3.0), 5, 4.0); float damp = smoothstep(0.62, 0.72, sn); float tide = smoothstep(0.61, 0.64, sn) * (1.0 - smoothstep(0.64, 0.7, sn));
  float crease = smoothstep(0.012, 0.004, abs(fbm(uv, vec2(2.0), 2, 5.0) - 0.5)) * smoothstep(0.5, 0.7, fbm(uv, vec2(3.0), 2, 6.0));
  vec3 col = L(0.66, 0.52, 0.36) * (0.85 + 0.2 * (fib - 0.5) + 0.12 * (fine - 0.5) + 0.2 * (big - 0.5)) * (0.97 + 0.06 * fl);
  col *= (1.0 - damp * 0.3) * (1.0 - tide * 0.18); col = mix(col, col * 1.25, crease * 0.5);
  col *= 1.0 - smoothstep(0.8, 0.9, fbm(uv, vec2(120.0), 2, 7.0)) * 0.2;
  float h = 0.5 + (fl - 0.5) * 0.12 + (fib - 0.5) * 0.15 + (fine - 0.5) * 0.08 - crease * 0.3 + damp * 0.2 * (fbm(uv, vec2(20.0), 3, 8.0) - 0.5);
  emit(col, 1.0, h, 1.0 - crease * 0.3, 0.9 - damp * 0.2 + (fib - 0.5) * 0.1, 0.0);
}`;
Tn.rope = `
void surf(vec2 uv){
  float a = (uv.x + uv.y) * 4.0; float prof = sin(fract(a) * 3.14159);
  float fib = fbm(uv, vec2(60.0), 3, 1.0);
  float yarn = 0.5 + 0.5 * sin((uv.x - uv.y) * 4.0 * TAU * 5.0 + 2.0 * sin(a * TAU));
  float h = pow(prof, 0.7) * 0.8 + yarn * 0.1 + (fib - 0.5) * 0.15;
  vec3 col = L(0.66, 0.6, 0.46) * (0.6 + 0.4 * prof) * (0.85 + 0.3 * (fib - 0.5)) * (0.92 + 0.16 * yarn);
  float dirt = smoothstep(0.4, 0.8, fbm(uv, vec2(3.0), 4, 2.0)); col = mix(col, L(0.25, 0.22, 0.18), dirt * 0.5 * (1.0 - prof * 0.5));
  emit(col, 1.0, h, 0.45 + 0.55 * prof, 0.95, 0.0);
}`;
Tn.tire = `
void surf(vec2 uv){
  float sv = fract(uv.y + 0.5) - 0.5; float v = abs(sv) * 2.0; float u = uv.x;
  float zig = 0.03 * abs(fract(u * 10.0) - 0.5) * 2.0;
  float g1 = smoothstep(0.035, 0.02, abs(v - 0.36 - zig)), g0 = smoothstep(0.03, 0.018, abs(v - zig * 0.5));
  float lat = smoothstep(0.06, 0.03, abs(fract(u * 10.0 + v * 1.2 * sign(sv)) - 0.5)) * step(0.4, v) * step(v, 0.8);
  float sipe = smoothstep(0.012, 0.005, abs(fract(u * 20.0 + v * 0.8) - 0.5)) * step(0.05, v) * step(v, 0.33);
  float groove = sat(max(max(g0, g1), max(lat, sipe * 0.6)));
  float side = smoothstep(0.84, 0.9, v);
  float rib = (0.5 + 0.5 * cos(v * TAU * 14.0)) * side;
  float fine = fbm(uv, vec2(200.0, 120.0), 3, 1.0), mid = fbm(uv, vec2(10.0, 6.0), 4, 2.0);
  float h = (1.0 - groove) * (1.0 - side) * 0.8 + side * (0.35 + rib * 0.1) + (fine - 0.5) * 0.04;
  float sediment = smoothstep(0.4, 0.75, fbm(uv, vec2(4.0, 3.0), 5, 3.0));
  vec3 col = vec3(0.022) * (0.8 + 0.5 * (mid - 0.5)); col = mix(col, L(0.22, 0.2, 0.17), sediment * 0.25 + groove * (1.0 - side) * 0.2);
  emit(col, 1.0, h, 1.0 - groove * 0.5 * (1.0 - side), 0.85 + (fine - 0.5) * 0.1 - side * 0.1, 0.0);
}`;
Tn.glass = `
void surf(vec2 uv){
  float d = uP.x;
  float big = fbm(uv, vec2(2.0), 5, 1.0), mid = fbm(uv, vec2(12.0), 4, 2.0), fine = fbm(uv, vec2(200.0), 2, 3.0);
  float sediment = sat(smoothstep(0.75 - 0.45 * d, 0.95 - 0.3 * d, big * 0.7 + mid * 0.3) + fine * 0.15 * d);
  float st2 = fbm(uv, vec2(120.0, 3.0), 2, 5.0);
  float trail = smoothstep(0.62, 0.72, fbm(uv, vec2(50.0, 1.0), 2, 4.0)) * smoothstep(0.3, 0.6, fbm(uv, vec2(50.0, 2.0), 2, 6.0));
  vec4 dv = vor(uv * 60.0, vec2(60.0), 7.0); float drop = step(dv.z, 0.45) * smoothstep(0.32 * dv.w + 0.06, 0.0, dv.x);
  vec4 dv2 = vor(uv * 150.0, vec2(150.0), 8.0); float drop2 = step(dv2.z, 0.5) * smoothstep(0.3 * dv2.w + 0.05, 0.0, dv2.x);
  sediment *= 1.0 - trail * 0.7;
  vec3 col = mix(L(0.5, 0.6, 0.62) * 0.25, L(0.5, 0.47, 0.4), sediment);
  float alpha = mix(0.16, 0.55 + 0.35 * d, sediment) + drop * 0.08 + (st2 - 0.5) * 0.05 * d;
  float h = 0.3 + drop * 0.5 + drop2 * 0.15 + trail * 0.06 * st2;
  float r = mix(0.03, 0.55, sediment); r = mix(r, 0.03, sat(drop * 2.0));
  emit(col, alpha, h, 1.0, r, 0.0);
}`;
Tn.water = `
void surf(vec2 uv){
  float a = fbm(uv, vec2(6.0, 10.0), 4, 1.0), b = fbm(uv + 0.3, vec2(20.0, 30.0), 3, 2.0);
  emit(L(0.1, 0.16, 0.18) * 0.5, 1.0, 0.5 + (a - 0.5) * 0.6 + (b - 0.5) * 0.2, 1.0, 0.06, 0.0);
}`;
var i3 = `
precision highp float;
uniform sampler2D tH; uniform vec2 uK; uniform float uTexel; in vec2 vUv; out vec4 o;
float H(vec2 uv){ vec4 t = texture(tH, uv); return t.r + t.g / 255.0; }
void main(){
  vec2 e = vec2(uTexel, 0.0);
  float l = H(vUv - e.xy), r = H(vUv + e.xy), d = H(vUv - e.yx), u = H(vUv + e.yx);
  float ld = H(vUv - e.xx), rd = H(vUv + vec2(e.x, -e.x)), lu = H(vUv + vec2(-e.x, e.x)), ru = H(vUv + e.xx);
  float gx = (r - l) * 0.5 + (ru + rd - lu - ld) * 0.25, gy = (u - d) * 0.5 + (ru + lu - rd - ld) * 0.25;
  vec3 n = normalize(vec3(-gx * uK.x, -gy * uK.y, 1.0));
  o = vec4(n * 0.5 + 0.5, 1.0);
}`,
  s3 = `
precision highp float;
uniform sampler2D tA; uniform float uSq; in vec2 vUv; out vec4 o;
void main(){ vec4 t = texture(tA, vUv); o = uSq > 0.5 ? vec4(t.rgb * t.rgb, t.a) : t; }`;
var o3 = '"Big Shoulders Display", "Barlow Condensed", "Arial Narrow", Impact, "Helvetica Neue", Arial, sans-serif',
  r3 = '"Barlow Condensed", "Arial Narrow", "Helvetica Neue", Arial, sans-serif',
  oA = '"IBM Plex Mono", "DejaVu Sans Mono", Menlo, Consolas, monospace',
  Ut = {
    white: [226, 223, 213],
    black: [24, 24, 26],
    yellow: [222, 172, 30],
    red: [168, 36, 28],
    navy: [24, 38, 58],
    orange: [206, 100, 30],
  },
  An = (i, e = 1) => `rgba(${i[0]},${i[1]},${i[2]},${e})`,
  rA = new Set(['I', '1', ' ', '-', '.', '/', ':', ',', "'", '!', '\xB7']);
function aA(i) {
  let e = i >>> 0;
  return () => {
    ((e |= 0), (e = (e + 1831565813) | 0));
    let t = Math.imul(e ^ (e >>> 15), 1 | e);
    return ((t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t), ((t ^ (t >>> 14)) >>> 0) / 4294967296);
  };
}
function lA(i) {
  let e = 2166136261;
  for (let t = 0; t < i.length; t++) ((e ^= i.charCodeAt(t)), (e = Math.imul(e, 16777619)));
  return e >>> 0;
}
function Wg(i, e) {
  let t = document.createElement('canvas');
  return ((t.width = i), (t.height = e), t);
}
function ra(i, e, t, n, s, o = 0.35, r = 9) {
  i.beginPath();
  for (let a = 0; a < r; a++) {
    let l = (a / r) * Math.PI * 2,
      c = n * (1 - o + s() * o * 2),
      u = e + Math.cos(l) * c,
      h = t + Math.sin(l) * c;
    a ? i.lineTo(u, h) : i.moveTo(u, h);
  }
  i.closePath();
}
function Ks(i, e, t, n, s) {
  if (n <= 0) return;
  (i.save(), (i.globalCompositeOperation = 'destination-out'));
  let o = Math.floor((n * e * t) / 700);
  for (let r = 0; r < o; r++) {
    let a = Math.pow(s(), 3) * t * 0.09 + 0.6;
    ((i.globalAlpha = 0.45 + s() * 0.55), ra(i, s() * e, s() * t, a, s, 0.5, 7), i.fill());
  }
  i.lineCap = 'round';
  for (let r = 0; r < n * 16; r++) {
    let a = s() * e,
      l = s() * t,
      c = (s() - 0.5) * 0.7,
      u = (0.1 + s() * 0.5) * e;
    ((i.globalAlpha = 0.5 + s() * 0.5),
      (i.lineWidth = 0.5 + s() * s() * 3),
      i.beginPath(),
      i.moveTo(a, l),
      i.lineTo(a + Math.cos(c) * u, l + Math.sin(c) * u),
      i.stroke());
  }
  i.globalAlpha = 0.8;
  for (let r = 0; r < (n * e * t) / 60; r++) i.fillRect(s() * e, s() * t, 1 + s(), 1 + s());
  for (let r = 0; r < n * 6; r++) {
    let a = s() * e,
      l = s() * t,
      c = (0.1 + s() * 0.25) * t,
      u = i.createRadialGradient(a, l, 0, a, l, c);
    (u.addColorStop(0, 'rgba(0,0,0,' + (0.25 + s() * 0.4) + ')'),
      u.addColorStop(1, 'rgba(0,0,0,0)'),
      (i.globalAlpha = 1),
      (i.fillStyle = u),
      i.fillRect(a - c, l - c, c * 2, c * 2));
  }
  i.restore();
}
function a3(i, e, t, n, s, o) {
  i.font = `${s} ${t}px ${n}`;
  let r = 0;
  for (let a of e) r += i.measureText(a).width + o;
  return r - o;
}
function qa(i, e, t, n, s, o, r = {}) {
  let a = r.font === 'sans' ? r3 : r.font === 'mono' ? oA : o3,
    l = r.weight || 700,
    c = r.spacing !== void 0 ? r.spacing : s * 0.06,
    u = r.font !== 'sans' && r.font !== 'mono' && r.bridges !== !1,
    h = a3(i, e, s, a, l, c),
    f = r.maxW && h > r.maxW ? r.maxW / h : r.fitW ? r.fitW / h : 1,
    p = Wg(Math.ceil(h * f) + 8, Math.ceil(s * 1.4)),
    d = p.getContext('2d');
  ((d.font = `${l} ${s}px ${a}`), (d.textBaseline = 'alphabetic'), (d.fillStyle = o), d.scale(f, 1));
  let v = 4 / f,
    g = s * 1.08;
  for (let y of e) {
    let b = d.measureText(y).width;
    (d.fillText(y, v, g),
      u &&
        !rA.has(y) &&
        (d.save(),
        (d.globalCompositeOperation = 'destination-out'),
        d.fillRect(v + b * 0.5 - s * 0.032, 0, s * 0.064, s * 1.4),
        d.restore()),
      (v += b + c));
  }
  let x = r.align === 'center' ? t - (h * f) / 2 : r.align === 'right' ? t - h * f : t;
  return (i.drawImage(p, x - 4, n - g), h * f);
}
function l3(i, e = 4) {
  let t = new Map(),
    n = [],
    s = 0;
  function o(v, g = {}) {
    let x = new xs(v);
    ((x.colorSpace = Vn),
      (x.anisotropy = e),
      (x.generateMipmaps = !0),
      (x.minFilter = Ln),
      (s += v.width * v.height * 4 * 1.34));
    let y = new Qt({
      map: x,
      transparent: !0,
      depthWrite: !1,
      polygonOffset: !0,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
      roughness: g.rough !== void 0 ? g.rough : 0.7,
      metalness: g.metal || 0,
      opacity: g.opacity !== void 0 ? g.opacity : 1,
    });
    return ((y.name = 'decal'), g.doubleSide && (y.side = Sn), { material: y, aspect: v.width / v.height, texture: x });
  }
  function r(v, g, x, y, b = {}) {
    let m = Wg(g, x),
      A = m.getContext('2d'),
      _ = () => {
        (A.setTransform(1, 0, 0, 1, 0, 0),
          A.clearRect(0, 0, g, x),
          (A.globalAlpha = 1),
          (A.globalCompositeOperation = 'source-over'),
          b.bleed && ((A.fillStyle = An(b.bleed, 0.012)), A.fillRect(0, 0, g, x)),
          y(A, g, x, aA(lA(v) + 17)));
      };
    _();
    let M = o(m, b);
    return (
      b.text &&
        n.push(() => {
          (_(), (M.texture.needsUpdate = !0));
        }),
      M
    );
  }
  function a(v, g, x, y) {
    ((v.lineJoin = 'round'),
      v.beginPath(),
      v.moveTo(g / 2, x * 0.12),
      v.lineTo(g * 0.9, x * 0.84),
      v.lineTo(g * 0.1, x * 0.84),
      v.closePath(),
      (v.lineWidth = g * 0.11),
      (v.strokeStyle = An(Ut.black)),
      v.stroke(),
      (v.fillStyle = y),
      v.fill(),
      (v.lineWidth = g * 0.035),
      (v.strokeStyle = An(Ut.black)),
      v.stroke());
  }
  function l(v, g, x, y, b, m, A, _) {
    v.fillStyle = v.strokeStyle = An(y);
    let M = x;
    (v.save(),
      v.translate(M * 0.5, M * 0.5),
      b(v, M * 0.38, An(_ || y)),
      v.restore(),
      qa(v, m, M * 1, x * 0.6, x * 0.42, An(y), { weight: 900, bridges: !1, maxW: g - M * 1.05, spacing: x * 0.012 }),
      (v.fillStyle = An(_ || y)),
      v.fillRect(M * 1, x * 0.67, g - M * 1.12, x * 0.022),
      qa(v, A, M * 1, x * 0.84, x * 0.115, An(y), {
        font: 'sans',
        weight: 600,
        spacing: x * 0.035,
        maxW: g - M * 1.1,
      }));
  }
  let c = {
      hazard_flammable: () =>
        r(
          'hazard_flammable',
          256,
          256,
          (v, g, x, y) => {
            (v.save(),
              v.translate(g / 2, x / 2),
              v.rotate(Math.PI / 4),
              (v.fillStyle = An(Ut.red)),
              v.fillRect(-86, -86, 172, 172),
              (v.strokeStyle = An(Ut.white)),
              (v.lineWidth = 5),
              v.strokeRect(-76, -76, 152, 152),
              v.restore(),
              v.save(),
              v.translate(g / 2, x / 2 - 8),
              (v.fillStyle = An(Ut.white)),
              v.beginPath(),
              v.moveTo(2, -64),
              v.bezierCurveTo(34, -28, 40, 6, 24, 28),
              v.bezierCurveTo(12, 44, -12, 44, -24, 28),
              v.bezierCurveTo(-40, 6, -20, -12, -15, -34),
              v.bezierCurveTo(-6, -28, 0, -44, 2, -64),
              v.fill(),
              (v.fillStyle = An(Ut.red)),
              v.beginPath(),
              v.moveTo(1, -10),
              v.bezierCurveTo(15, 6, 15, 24, 0, 31),
              v.bezierCurveTo(-15, 24, -13, 8, 1, -10),
              v.fill(),
              (v.fillStyle = An(Ut.white)),
              v.fillRect(-34, 50, 68, 6),
              v.restore(),
              qa(v, '3', g / 2, x * 0.9, 34, An(Ut.white), { align: 'center', weight: 900, bridges: !1 }),
              Ks(v, g, x, 0.3, y));
          },
          { bleed: Ut.red, text: !0 },
        ),
      hazard_voltage: () =>
        r(
          'hazard_voltage',
          256,
          256,
          (v, g, x, y) => {
            (a(v, g, x, An(Ut.yellow)),
              (v.fillStyle = An(Ut.black)),
              v.save(),
              v.translate(g / 2, x * 0.56),
              v.beginPath(),
              [
                [12, -58],
                [-24, 4],
                [-3, 4],
                [-16, 50],
                [26, -14],
                [5, -14],
                [22, -58],
              ].forEach((b, m) => (m ? v.lineTo(b[0], b[1]) : v.moveTo(b[0], b[1]))),
              v.closePath(),
              v.fill(),
              v.restore(),
              Ks(v, g, x, 0.3, y));
          },
          { bleed: Ut.yellow },
        ),
      hazard_general: () =>
        r(
          'hazard_general',
          256,
          256,
          (v, g, x, y) => {
            (a(v, g, x, An(Ut.yellow)),
              (v.fillStyle = An(Ut.black)),
              v.beginPath(),
              v.moveTo(g / 2 - 13, x * 0.34),
              v.lineTo(g / 2 + 13, x * 0.34),
              v.lineTo(g / 2 + 7, x * 0.62),
              v.lineTo(g / 2 - 7, x * 0.62),
              v.closePath(),
              v.fill(),
              v.beginPath(),
              v.arc(g / 2, x * 0.715, 11, 0, 7),
              v.fill(),
              Ks(v, g, x, 0.3, y));
          },
          { bleed: Ut.yellow },
        ),
      arrow: () =>
        r(
          'arrow',
          384,
          192,
          (v, g, x, y) => {
            ((v.fillStyle = An(Ut.white)),
              v.beginPath(),
              [
                [20, 68],
                [226, 68],
                [226, 22],
                [364, 96],
                [226, 170],
                [226, 124],
                [20, 124],
              ].forEach((b, m) => (m ? v.lineTo(b[0], b[1]) : v.moveTo(b[0], b[1]))),
              v.closePath(),
              v.fill(),
              (v.globalCompositeOperation = 'destination-out'),
              v.fillRect(118, 0, 9, x),
              v.fillRect(232, 0, 7, x),
              (v.globalCompositeOperation = 'source-over'),
              Ks(v, g, x, 0.5, y));
          },
          { bleed: Ut.white },
        ),
      no_entry: () =>
        r(
          'no_entry',
          256,
          256,
          (v, g, x, y) => {
            ((v.fillStyle = An(Ut.white)),
              v.beginPath(),
              v.arc(128, 128, 112, 0, 7),
              v.fill(),
              (v.fillStyle = An(Ut.red)),
              v.beginPath(),
              v.arc(128, 128, 102, 0, 7),
              v.fill(),
              (v.fillStyle = An(Ut.white)),
              v.fillRect(52, 106, 152, 44),
              Ks(v, g, x, 0.3, y));
          },
          { bleed: Ut.red },
        ),
      logo_a: () =>
        r(
          'logo_a',
          640,
          192,
          (v, g, x, y) => {
            (l(
              v,
              g,
              x,
              Ut.white,
              (b, m, A) => {
                ((b.lineWidth = m * 0.13),
                  b.beginPath(),
                  b.arc(0, 0, m * 0.92, 0.25 * Math.PI, 1.75 * Math.PI),
                  b.stroke(),
                  b.beginPath(),
                  b.moveTo(0, -m * 1.08),
                  b.lineTo(m * 0.26, 0),
                  b.lineTo(0, m * 0.62),
                  b.lineTo(-m * 0.26, 0),
                  b.closePath(),
                  b.fill(),
                  b.beginPath(),
                  b.moveTo(m * 0.5, 0),
                  b.lineTo(m * 1.12, -m * 0.1),
                  b.lineTo(m * 1.12, m * 0.1),
                  b.closePath(),
                  b.fill());
              },
              'NORDKAP LINE',
              'ARCTIC  \xB7  ATLANTIC  \xB7  FEEDER',
            ),
              Ks(v, g, x, 0.35, y));
          },
          { bleed: Ut.white, text: !0 },
        ),
      logo_b: () =>
        r(
          'logo_b',
          640,
          192,
          (v, g, x, y) => {
            (l(
              v,
              g,
              x,
              Ut.white,
              (b, m, A) => {
                b.fillStyle = A;
                for (let _ = 0; _ < 2; _++) {
                  let M = -m * 0.35 + _ * m * 0.55,
                    E = m * (0.3 - _ * 0.06);
                  (b.beginPath(),
                    b.moveTo(-m * 1.05, M - m * 0.25),
                    b.quadraticCurveTo(-m * 0.3, M - m * 0.2, 0, M + m * 0.35),
                    b.quadraticCurveTo(m * 0.3, M - m * 0.2, m * 1.05, M - m * 0.25),
                    b.quadraticCurveTo(m * 0.35, M + E * 0.2, 0, M + m * 0.35 + E),
                    b.quadraticCurveTo(-m * 0.35, M + E * 0.2, -m * 1.05, M - m * 0.25),
                    b.fill());
                }
              },
              'TERN OCEANIC',
              'CONTAINER SERVICES',
              Ut.orange,
            ),
              Ks(v, g, x, 0.35, y));
          },
          { bleed: Ut.white, text: !0 },
        ),
      logo_c: () =>
        r(
          'logo_c',
          640,
          192,
          (v, g, x, y) => {
            (l(
              v,
              g,
              x,
              Ut.navy,
              (b, m, A) => {
                (b.beginPath(),
                  b.arc(0, m * 0.25, m * 0.55, Math.PI, 0),
                  b.closePath(),
                  b.fill(),
                  (b.lineWidth = m * 0.1),
                  (b.lineCap = 'butt'));
                for (let _ = 0; _ < 7; _++) {
                  let M = Math.PI + ((_ + 0.5) / 7) * Math.PI;
                  (b.beginPath(),
                    b.moveTo(Math.cos(M) * m * 0.7, m * 0.25 + Math.sin(M) * m * 0.7),
                    b.lineTo(Math.cos(M) * m * 1.05, m * 0.25 + Math.sin(M) * m * 1.05),
                    b.stroke());
                }
                (b.fillRect(-m * 1.05, m * 0.42, m * 2.1, m * 0.13), b.fillRect(-m * 0.8, m * 0.68, m * 1.6, m * 0.1));
              },
              'AUREL PACIFIC',
              'DEEP SEA  \xB7  REEFER  \xB7  BULK',
            ),
              Ks(v, g, x, 0.35, y));
          },
          { bleed: Ut.navy, text: !0 },
        ),
      logo_d: () =>
        r(
          'logo_d',
          640,
          192,
          (v, g, x, y) => {
            (l(
              v,
              g,
              x,
              Ut.white,
              (b, m, A) => {
                (b.fillRect(-m, -m, m * 0.5, m * 2),
                  b.fillRect(m * 0.5, -m, m * 0.5, m * 2),
                  b.fillRect(-m, -m * 0.2, m * 2, m * 0.4),
                  (b.fillStyle = A),
                  b.fillRect(-m * 0.32, -m, m * 0.64, m * 0.5),
                  b.fillRect(-m * 0.32, m * 0.5, m * 0.64, m * 0.5));
              },
              'HOLMGARD',
              'INTERMODAL  FREIGHT',
              Ut.yellow,
            ),
              Ks(v, g, x, 0.35, y));
          },
          { bleed: Ut.white, text: !0 },
        ),
      berth4: () =>
        r(
          'berth4',
          640,
          224,
          (v, g, x, y) => {
            ((v.strokeStyle = An(Ut.yellow)),
              (v.lineWidth = 12),
              v.strokeRect(14, 14, g - 28, x - 28),
              (v.globalCompositeOperation = 'destination-out'));
            for (let b of [g * 0.25, g * 0.75]) v.fillRect(b - 6, 0, 12, x);
            ((v.globalCompositeOperation = 'source-over'),
              qa(v, 'BERTH 4', g / 2, x * 0.76, x * 0.66, An(Ut.yellow), {
                align: 'center',
                weight: 900,
                maxW: g - 80,
              }),
              Ks(v, g, x, 0.55, y));
          },
          { bleed: Ut.yellow, text: !0 },
        ),
      caution_stripes: () =>
        r(
          'caution_stripes',
          512,
          128,
          (v, g, x, y) => {
            ((v.fillStyle = An(Ut.black)),
              v.fillRect(0, 8, g, x - 16),
              v.save(),
              v.beginPath(),
              v.rect(0, 8, g, x - 16),
              v.clip(),
              (v.fillStyle = An(Ut.yellow)));
            for (let b = -x; b < g + x; b += 64)
              (v.beginPath(),
                v.moveTo(b, x),
                v.lineTo(b + 32, x),
                v.lineTo(b + 32 + x, 0),
                v.lineTo(b + x, 0),
                v.closePath(),
                v.fill());
            (v.restore(), Ks(v, g, x, 0.5, y));
          },
          { bleed: Ut.black },
        ),
      grime_streak: () =>
        r(
          'grime_streak',
          128,
          256,
          (v, g, x, y) => {
            for (let b = 0; b < 46; b++) {
              let m = g * (0.12 + 0.76 * (y() * 0.5 + y() * 0.5)),
                A = x * (0.25 + y() * 0.7),
                _ = 1.5 + y() * y() * 12,
                M = 0.05 + y() * 0.16,
                E = v.createLinearGradient(0, 0, 0, A);
              (E.addColorStop(0, `rgba(26,23,19,${M})`),
                E.addColorStop(0.15, `rgba(26,23,19,${M * 1.3})`),
                E.addColorStop(1, 'rgba(26,23,19,0)'),
                (v.fillStyle = E),
                v.fillRect(m - _ / 2 + (y() - 0.5) * 2, 0, _, A));
            }
          },
          { rough: 0.85, bleed: [26, 23, 19] },
        ),
      rust_run: () =>
        r(
          'rust_run',
          128,
          256,
          (v, g, x, y) => {
            for (let b = 0; b < 40; b++) {
              let m = g * (0.2 + 0.6 * (y() * 0.5 + y() * 0.5)),
                A = x * (0.2 + y() * 0.75),
                _ = 1.2 + y() * y() * 9,
                M = 0.08 + y() * 0.22,
                E = y() < 0.5 ? '118,52,18' : '150,78,26',
                w = v.createLinearGradient(0, 8, 0, A);
              (w.addColorStop(0, `rgba(${E},${M * 1.4})`),
                w.addColorStop(0.3, `rgba(${E},${M})`),
                w.addColorStop(1, `rgba(${E},0)`),
                (v.fillStyle = w),
                v.fillRect(m - _ / 2, 8, _, A));
            }
            for (let b = 0; b < 9; b++)
              ((v.fillStyle = `rgba(${y() < 0.5 ? '70,30,14' : '104,44,16'},${0.5 + y() * 0.4})`),
                ra(v, g * (0.3 + y() * 0.4), 6 + y() * 12, 3 + y() * 8, y, 0.5, 7),
                v.fill());
          },
          { rough: 0.9, bleed: [118, 52, 18] },
        ),
      oil_stain: () =>
        r(
          'oil_stain',
          256,
          256,
          (v, g, x, y) => {
            for (let b = 0; b < 26; b++) {
              let m = y() * 7,
                A = Math.pow(y(), 1.5) * g * 0.26,
                _ = g / 2 + Math.cos(m) * A,
                M = x / 2 + Math.sin(m) * A * 0.8,
                E = g * (0.06 + y() * 0.16),
                w = v.createRadialGradient(_, M, E * 0.2, _, M, E);
              (w.addColorStop(0, `rgba(10,10,11,${0.35 + y() * 0.3})`),
                w.addColorStop(0.75, 'rgba(12,11,10,0.22)'),
                w.addColorStop(1, 'rgba(12,11,10,0)'),
                (v.fillStyle = w),
                v.fillRect(_ - E, M - E, E * 2, E * 2));
            }
            for (let b = 0; b < 30; b++) {
              v.fillStyle = `rgba(10,10,11,${0.3 + y() * 0.4})`;
              let m = y() * 7,
                A = g * (0.25 + y() * 0.2);
              (v.beginPath(), v.arc(g / 2 + Math.cos(m) * A, x / 2 + Math.sin(m) * A, 1 + y() * 4, 0, 7), v.fill());
            }
          },
          { rough: 0.12, bleed: [10, 10, 11] },
        ),
      leak_stain: () =>
        r(
          'leak_stain',
          192,
          256,
          (v, g, x, y) => {
            for (let b = 0; b < 18; b++) {
              let m = g * (0.3 + y() * 0.4),
                A = x * (0.12 + y() * 0.2),
                _ = g * (0.1 + y() * 0.2),
                M = v.createRadialGradient(m, A, _ * 0.5, m, A, _);
              (M.addColorStop(0, 'rgba(150,146,130,0.0)'),
                M.addColorStop(0.8, `rgba(168,162,140,${0.18 + y() * 0.2})`),
                M.addColorStop(1, 'rgba(168,162,140,0)'),
                (v.fillStyle = M),
                v.fillRect(m - _, A - _, _ * 2, _ * 2));
            }
            for (let b = 0; b < 22; b++) {
              let m = g * (0.25 + 0.5 * y()),
                A = x * (0.3 + y() * 0.6),
                _ = 2 + y() * 9,
                M = 0.08 + y() * 0.16,
                E = y() < 0.6 ? '160,154,132' : '60,66,52',
                w = v.createLinearGradient(0, x * 0.2, 0, x * 0.2 + A);
              (w.addColorStop(0, `rgba(${E},${M})`),
                w.addColorStop(1, `rgba(${E},0)`),
                (v.fillStyle = w),
                v.fillRect(m, x * 0.2, _, A));
            }
          },
          { rough: 0.8, bleed: [160, 154, 132] },
        ),
      bullet_metal: () =>
        r(
          'bullet_metal',
          128,
          128,
          (v, g, x, y) => {
            ((v.fillStyle = 'rgba(96,52,40,0.9)'),
              ra(v, 64, 64, 30, y, 0.4, 11),
              v.fill(),
              (v.fillStyle = 'rgba(150,152,156,0.95)'),
              ra(v, 64, 64, 22, y, 0.3, 12),
              v.fill(),
              (v.strokeStyle = 'rgba(205,207,210,0.9)'),
              (v.lineWidth = 1));
            for (let m = 0; m < 14; m++) {
              let A = y() * 7;
              (v.beginPath(),
                v.moveTo(64 + Math.cos(A) * 9, 64 + Math.sin(A) * 9),
                v.lineTo(64 + Math.cos(A) * (16 + y() * 10), 64 + Math.sin(A) * (16 + y() * 10)),
                v.stroke());
            }
            let b = v.createRadialGradient(64, 64, 2, 64, 64, 12);
            (b.addColorStop(0, 'rgba(4,4,5,1)'),
              b.addColorStop(0.75, 'rgba(10,10,12,1)'),
              b.addColorStop(1, 'rgba(70,72,76,0.9)'),
              (v.fillStyle = b),
              ra(v, 64, 64, 12, y, 0.15, 12),
              v.fill(),
              (v.strokeStyle = 'rgba(230,232,235,0.85)'),
              (v.lineWidth = 1.5),
              v.beginPath(),
              v.arc(64, 64, 12.5, 3.6, 5.6),
              v.stroke());
          },
          { rough: 0.4, metal: 0.8, bleed: [96, 52, 40] },
        ),
      bullet_concrete: () =>
        r(
          'bullet_concrete',
          128,
          128,
          (v, g, x, y) => {
            let b = v.createRadialGradient(64, 64, 20, 64, 64, 60);
            (b.addColorStop(0, 'rgba(176,172,162,0.5)'),
              b.addColorStop(1, 'rgba(176,172,162,0)'),
              (v.fillStyle = b),
              v.fillRect(0, 0, g, x),
              (v.fillStyle = 'rgba(168,164,154,0.95)'),
              ra(v, 64, 64, 32, y, 0.35, 13),
              v.fill(),
              (v.fillStyle = 'rgba(120,116,108,0.95)'),
              ra(v, 65, 66, 20, y, 0.35, 11),
              v.fill(),
              (v.strokeStyle = 'rgba(40,38,36,0.8)'),
              (v.lineWidth = 1));
            for (let A = 0; A < 6; A++) {
              let _ = y() * 7,
                M = 64 + Math.cos(_) * 14,
                E = 64 + Math.sin(_) * 14;
              (v.beginPath(), v.moveTo(M, E));
              for (let w = 0; w < 5; w++)
                ((_ += (y() - 0.5) * 0.9), (M += Math.cos(_) * 8), (E += Math.sin(_) * 8), v.lineTo(M, E));
              v.stroke();
            }
            let m = v.createRadialGradient(64, 64, 1, 64, 64, 11);
            (m.addColorStop(0, 'rgba(18,17,16,1)'),
              m.addColorStop(1, 'rgba(60,58,54,0.95)'),
              (v.fillStyle = m),
              ra(v, 64, 64, 10, y, 0.3, 9),
              v.fill());
            for (let A = 0; A < 40; A++) {
              v.fillStyle = `rgba(${y() < 0.5 ? '90,86,80' : '190,186,176'},0.8)`;
              let _ = y() * 7,
                M = 10 + y() * 24;
              v.fillRect(64 + Math.cos(_) * M, 64 + Math.sin(_) * M, 1 + y() * 2, 1 + y() * 2);
            }
          },
          { rough: 0.95, bleed: [168, 164, 154] },
        ),
      scorch: () =>
        r(
          'scorch',
          256,
          256,
          (v, g, x, y) => {
            for (let b = 0; b < 40; b++) {
              let m = y() * 7,
                A = Math.pow(y(), 1.2) * g * 0.3,
                _ = g / 2 + Math.cos(m) * A,
                M = x / 2 + Math.sin(m) * A,
                E = g * (0.07 + y() * 0.15) * (1.2 - A / (g * 0.4)),
                w = v.createRadialGradient(_, M, 0, _, M, Math.max(4, E));
              (w.addColorStop(0, `rgba(8,7,6,${0.3 + y() * 0.3})`),
                w.addColorStop(1, 'rgba(8,7,6,0)'),
                (v.fillStyle = w),
                v.fillRect(0, 0, g, x));
            }
            v.strokeStyle = 'rgba(8,7,6,0.25)';
            for (let b = 0; b < 50; b++) {
              let m = y() * 7,
                A = g * 0.1,
                _ = g * (0.25 + y() * 0.22);
              ((v.lineWidth = 1 + y() * 3),
                v.beginPath(),
                v.moveTo(g / 2 + Math.cos(m) * A, x / 2 + Math.sin(m) * A),
                v.lineTo(g / 2 + Math.cos(m) * _, x / 2 + Math.sin(m) * _),
                v.stroke());
            }
          },
          { rough: 0.95, bleed: [8, 7, 6] },
        ),
      crack: () =>
        r(
          'crack',
          256,
          256,
          (v, g, x, y) => {
            ((v.lineCap = 'round'), (v.lineJoin = 'round'));
            let b = (m, A, _, M, E, w) => {
              ((v.strokeStyle = `rgba(20,19,18,${0.6 + 0.35 * Math.min(1, E / 2.5)})`),
                (v.lineWidth = E),
                v.beginPath(),
                v.moveTo(m, A));
              let S = Math.floor(M / 9);
              for (let z = 0; z < S; z++)
                ((_ += (y() - 0.5) * 0.8),
                  (m += Math.cos(_) * 9),
                  (A += Math.sin(_) * 9),
                  v.lineTo(m, A),
                  w > 0 &&
                    y() < 0.22 &&
                    (v.stroke(),
                    b(m, A, _ + (y() < 0.5 ? 1 : -1) * (0.5 + y() * 0.7), M * (0.3 + y() * 0.3), E * 0.6, w - 1),
                    (v.strokeStyle = `rgba(20,19,18,${0.6 + 0.35 * Math.min(1, E / 2.5)})`),
                    (v.lineWidth = E),
                    v.beginPath(),
                    v.moveTo(m, A)));
              v.stroke();
            };
            (b(g * 0.5, x * 0.5, y() * 7, g * 0.42, 2.6, 3),
              b(g * 0.5, x * 0.5, y() * 7 + 2, g * 0.4, 2.2, 3),
              b(g * 0.5, x * 0.5, y() * 7 + 4, g * 0.36, 1.8, 2));
          },
          { rough: 0.95, bleed: [20, 19, 18] },
        ),
      graffiti_tag: () =>
        r(
          'graffiti_tag',
          384,
          256,
          (v, g, x, y) => {
            ((v.lineCap = 'round'), (v.lineJoin = 'round'));
            let b = (_, M, E) => {
                ((v.strokeStyle = E), (v.lineWidth = M), v.beginPath(), v.moveTo(_[0][0], _[0][1]));
                for (let w = 1; w < _.length - 1; w += 2)
                  v.quadraticCurveTo(_[w][0], _[w][1], _[w + 1][0], _[w + 1][1]);
                v.stroke();
              },
              m = 'rgba(206,214,208,0.92)',
              A = [
                [
                  [40, 60],
                  [36, 130],
                  [48, 200],
                  [70, 150],
                  [44, 128],
                  [80, 110],
                  [104, 70],
                ],
                [
                  [104, 70],
                  [76, 140],
                  [108, 190],
                  [150, 200],
                  [150, 110],
                  [140, 60],
                  [112, 84],
                ],
                [
                  [168, 196],
                  [172, 120],
                  [186, 62],
                  [200, 110],
                  [226, 92],
                  [214, 150],
                  [236, 196],
                ],
                [
                  [250, 76],
                  [300, 60],
                  [318, 66],
                  [282, 110],
                  [262, 178],
                  [300, 200],
                  [334, 176],
                ],
              ];
            for (let _ of A) (b(_, 12, 'rgba(206,214,208,0.25)'), b(_, 7, m));
            (b(
              [
                [30, 222],
                [180, 236],
                [352, 206],
              ],
              5,
              m,
            ),
              b(
                [
                  [330, 40],
                  [344, 30],
                  [356, 44],
                ],
                5,
                m,
              ));
            for (let _ = 0; _ < 7; _++) {
              let M = 50 + y() * 290,
                E = 150 + y() * 50,
                w = 12 + y() * 46,
                S = v.createLinearGradient(0, E, 0, E + w);
              (S.addColorStop(0, m),
                S.addColorStop(1, 'rgba(206,214,208,0)'),
                (v.fillStyle = S),
                v.fillRect(M, E, 2 + y() * 2, w));
            }
            for (let _ = 0; _ < 260; _++)
              ((v.fillStyle = `rgba(206,214,208,${y() * 0.5})`), v.fillRect(30 + y() * 330, 40 + y() * 190, 1.2, 1.2));
            Ks(v, g, x, 0.25, y);
          },
          { rough: 0.6, bleed: [206, 214, 208] },
        ),
      csc_plate: () =>
        r(
          'csc_plate',
          288,
          200,
          (v, g, x, y) => {
            let b = v.createLinearGradient(0, 0, g, x);
            (b.addColorStop(0, 'rgb(150,152,150)'),
              b.addColorStop(0.5, 'rgb(176,178,176)'),
              b.addColorStop(1, 'rgb(138,140,138)'),
              (v.fillStyle = b),
              v.beginPath(),
              v.roundRect ? v.roundRect(3, 3, g - 6, x - 6, 8) : v.rect(3, 3, g - 6, x - 6),
              v.fill(),
              (v.strokeStyle = 'rgba(40,42,44,0.8)'),
              (v.lineWidth = 2),
              v.strokeRect(11, 11, g - 22, x - 22));
            for (let [_, M] of [
              [20, 20],
              [g - 20, 20],
              [20, x - 20],
              [g - 20, x - 20],
            ])
              ((v.fillStyle = 'rgb(96,98,98)'),
                v.beginPath(),
                v.arc(_, M, 5, 0, 7),
                v.fill(),
                (v.fillStyle = 'rgba(230,232,232,0.7)'),
                v.beginPath(),
                v.arc(_ - 1.2, M - 1.2, 2, 0, 7),
                v.fill());
            let m = 'rgba(28,30,32,0.92)';
            (qa(v, 'SAFETY APPROVAL PLATE', g / 2, 46, 19, m, {
              font: 'sans',
              weight: 600,
              align: 'center',
              spacing: 1.5,
              maxW: g - 60,
            }),
              [
                'APPROVAL REF   SL/PA-4207/19',
                'DATE MANUFACTURED   03/2019',
                'IDENT NO   SLTU 402719 6',
                'MAX GROSS   30 480 KG',
                'STACKING LOAD   192 000 KG',
                'RACKING TEST   150 KN',
                'NEXT EXAM   09/2027',
              ].forEach((_, M) => {
                (qa(v, _, 30, 70 + M * 16.5, 11, m, { font: 'mono', weight: 500, spacing: 0, maxW: g - 60 }),
                  (v.fillStyle = 'rgba(28,30,32,0.35)'),
                  v.fillRect(30, 73 + M * 16.5, g - 60, 1));
              }),
              (v.fillStyle = 'rgba(60,40,24,0.25)'));
            for (let _ = 0; _ < 30; _++) (ra(v, y() * g, y() * x, 2 + y() * 9, y, 0.5, 7), v.fill());
          },
          { rough: 0.45, metal: 0.75, text: !0 },
        ),
      numbers_0_9: () =>
        r(
          'numbers_0_9',
          640,
          128,
          (v, g, x, y) => {
            for (let b = 0; b < 10; b++)
              qa(v, String(b), b * 64 + 32, x * 0.86, x * 0.92, An(Ut.white), {
                align: 'center',
                weight: 900,
                maxW: 54,
              });
            Ks(v, g, x, 0.3, y);
          },
          { bleed: Ut.white, text: !0 },
        ),
    },
    u = Object.keys(c),
    h = new Set();
  function f(v) {
    let g = t.get('d:' + v);
    if (g) return g;
    let x = c[v];
    if (!x) (h.has(v) || (h.add(v), console.warn(`[mats] unknown decal "${v}"`)), (g = f('grime_streak')));
    else {
      let y = x();
      ((g = { material: y.material, aspect: y.aspect }), (g.material.name = 'decal_' + v));
    }
    return (t.set('d:' + v, g), g);
  }
  function p(v) {
    let g = 'n:' + v,
      x = t.get(g);
    if (x) return x;
    let y = f('numbers_0_9').material,
      b = y.map.clone();
    (b.repeat.set(0.1, 1), b.offset.set((Math.abs(v | 0) % 10) / 10, 0), (b.needsUpdate = !0));
    let m = y.clone();
    return (
      (m.map = b),
      n.push(() => {
        b.needsUpdate = !0;
      }),
      (x = { material: m, aspect: 0.5 }),
      t.set(g, x),
      x
    );
  }
  function d(v, g = {}) {
    v = String(v === void 0 ? '' : v).toUpperCase() || ' ';
    let x = Ut[g.color] ? g.color : 'white',
      y = g.font === 'sans' ? 'sans' : 'stencil',
      b = g.distress !== void 0 ? +g.distress : 0.35,
      m = `l:${v}|${x}|${y}|${b}`,
      A = t.get(m);
    if (A) return A;
    let _ = 128,
      M = 100,
      E = Wg(4, 4).getContext('2d'),
      w = y === 'sans' ? r3 : o3,
      S = y === 'sans' ? 600 : 700,
      z = M * 0.06,
      H = a3(E, v, M, w, S, z),
      O = Math.min(1, 2e3 / (H + 32)),
      q = Math.max(48, Math.ceil((H + 32) * O)),
      U = Math.ceil(_ * O),
      T = r(
        m,
        q,
        U,
        (D, C, G, j) => {
          (D.save(),
            D.scale(O, O),
            qa(D, v, 16, _ * 0.84, M, An(Ut[x]), { font: y, weight: S, spacing: z, fitW: H }),
            D.restore(),
            Ks(D, C, G, b, j));
        },
        { bleed: Ut[x], text: !0, rough: 0.65 },
      );
    return ((A = { material: T.material, aspect: T.aspect }), (A.material.name = 'label'), t.set(m, A), A);
  }
  try {
    if (typeof document < 'u' && document.fonts && document.fonts.load) {
      let v = 0,
        g = () => {
          v = 0;
          for (let x of n)
            try {
              x();
            } catch {}
        };
      for (let x of [
        '700 20px "Big Shoulders Display"',
        '900 20px "Big Shoulders Display"',
        '600 20px "Barlow Condensed"',
        '500 20px "IBM Plex Mono"',
      ])
        document.fonts.load(x).then(
          (y) => {
            y && y.length && !v && (v = setTimeout(g, 120));
          },
          () => {},
        );
    }
  } catch {}
  return { decal: f, label: d, number: p, names: u, bytes: () => s };
}
var c3 = {
    asphalt: { fn: 'asphalt', size: 1, tile: 2, bump: 1.6, hero: !0 },
    concrete: { fn: 'concrete', size: 1, tile: 3, bump: 2.5 },
    brick: { fn: 'brick', size: 0.5, tile: 1.8, bump: 6 },
    epoxy: { fn: 'epoxy', size: 0.5, tile: 4, bump: 3 },
    paint: { fn: 'paint', size: 1, tile: 2.5, bump: 2.5, p: [0.5] },
    hull: { fn: 'hull', size: 0.5, tile: 4, bump: 12 },
    galv: { fn: 'galv', size: 0.5, tile: 1, bump: 0.8 },
    metal: { fn: 'metal', size: 0.5, tile: 1, bump: 0.5, p: [1] },
    brushed: { fn: 'brushed', size: 0.5, tile: 0.5, bump: 0.4 },
    rust: { fn: 'rust', size: 0.5, tile: 1.2, bump: 3 },
    diamond: { fn: 'diamond', size: 0.5, tile: 0.5, bump: 2 },
    corrugated: { fn: 'corrugated', size: 0.5, tile: [0.762, 2.286], bump: 19 },
    chainlink: { fn: 'chainlink', size: 0.5, tile: 0.5, bump: 5 },
    hazard: { fn: 'hazard', size: 0.5, tile: 1, bump: 2.5 },
    gunmetal: { fn: 'gunmetal', size: 0.5, tile: 0.25, bump: 0.3, p: [0.6] },
    anodized: { fn: 'gunmetal', size: 0.5, tile: 0.25, bump: 0.25, p: [0.2], seed: 11 },
    polymer: { fn: 'polymer', size: 0.25, tile: 0.1, bump: 0.4 },
    carbon: { fn: 'carbon', size: 0.25, tile: 0.05, bump: 0.5 },
    fabric: { fn: 'fabric', size: 0.25, tile: 0.05, bump: 0.4 },
    armor: { fn: 'armor', size: 0.5, tile: 0.5, bump: 0.8 },
    wood: { fn: 'wood', size: 0.5, tile: 1.2, bump: 2.6 },
    plastic: { fn: 'plastic', size: 0.5, tile: 1, bump: 1 },
    tarp: { fn: 'tarp', size: 0.5, tile: 1.5, bump: 20 },
    cardboard: { fn: 'cardboard', size: 0.5, tile: 1, bump: 0.8 },
    rope: { fn: 'rope', size: 0.25, tile: 0.1, bump: 4 },
    tire: { fn: 'tire', size: 0.5, tile: [0.5, 0.3], bump: 7 },
    glass: { fn: 'glass', size: 0.5, tile: 1.5, bump: 1.5, p: [0.3] },
    glass_dirty: { fn: 'glass', size: 0.5, tile: 1.5, bump: 1.5, p: [1], seed: 40 },
    water: { fn: 'water', size: 0.25, tile: 4, bump: 30 },
  },
  cA = [0.42, 0.38, 0.5, 0],
  kc = [0.05, 0.62, 0.65, 0.7],
  aa = [0, 0.7, 0.55, 0.5],
  uA = [0.3, 0.6, 0.55, 0],
  i1 = [0.08, 0.62, 0.6, 0.5],
  u3 = [0.4, 0.5, 0.6, 0],
  s1 = [0, 1, 0, 0],
  o1 = [0.22, 0.12, 0.35, 0.35],
  hA = [0.14, 0.1, 0.8, 0.2],
  r1 = [0.07, 0.06, 3, 0],
  a1 = [0, 0, 1, 0],
  Nt = (i, e = {}) => ({ set: i, tint: 0, color: 16777215, rough: 1, metal: 1, wet: cA, macro: hA, nrm: 1, ...e }),
  Xa = (i) => Nt('paint', { tint: 1, color: i, wet: kc, macro: [0.2, 0.16, 0.4, 0.45] }),
  l1 = {
    asphalt: Nt('asphalt', { wet: [0.45, 0.3, 0.5, 0], macro: o1 }),
    concrete: Nt('concrete', { macro: o1 }),
    concrete_dirty: Nt('concrete', { color: 13616822, macro: [0.3, 0.15, 0.35, 0.9] }),
    concrete_painted: Nt('concrete', {
      tint: 2,
      color: 9343638,
      rough: 0.9,
      wet: [0.15, 0.55, 0.6, 0.3],
      macro: [0.14, 0.1, 0.5, 0.3],
    }),
    brick: Nt('brick'),
    floor_epoxy: Nt('epoxy', { wet: [0.04, 0.75, 0.4, 0], macro: [0.12, 0.2, 0.45, 0.25] }),
    paint_red: Xa(8200729),
    paint_blue: Xa(2047846),
    paint_green: Xa(2906692),
    paint_yellow: Xa(12159516),
    paint_orange: Xa(11751962),
    paint_white: Xa(12172214),
    paint_grey: Xa(5922920),
    paint_teal: Xa(2055523),
    steel_galv: Nt('galv', { wet: aa }),
    steel_dark: Nt('metal', { tint: 1, color: 4014406, rough: 1.15, wet: aa }),
    steel_worn: Nt('metal', { tint: 1, color: 9080466, rough: 0.9, wet: aa }),
    steel_bare: Nt('brushed', { tint: 1, color: 11843771, wet: aa, macro: r1 }),
    steel_rust: Nt('rust', { wet: uA }),
    diamond_plate: Nt('diamond', { wet: aa }),
    corrugated_roof: Nt('corrugated', { wet: aa }),
    chainlink: Nt('chainlink', { tint: 3, alphaCut: !0, side: 2, wet: s1, macro: a1 }),
    aluminium: Nt('brushed', { tint: 1, color: 12896459, rough: 1.15, wet: aa, macro: r1 }),
    brass: Nt('brushed', { tint: 1, color: 12753477, rough: 0.9, wet: aa, macro: [0.1, 0.08, 20, 0] }),
    hazard_stripes: Nt('hazard', { wet: kc }),
    gunmetal: Nt('gunmetal', { tint: 1, color: 2764081, wet: [0, 0.75, 0.6, 0.5], macro: [0.08, 0.06, 6, 0] }),
    anodized_black: Nt('anodized', {
      tint: 1,
      color: 1184790,
      rough: 0.72,
      metal: 0.9,
      wet: [0, 0.75, 0.6, 0.5],
      macro: [0.06, 0.05, 6, 0],
    }),
    polymer_black: Nt('polymer', { tint: 1, color: 1513498, wet: [0, 0.7, 0.6, 0.5], macro: [0.06, 0.06, 6, 0] }),
    polymer_tan: Nt('polymer', { tint: 1, color: 7299144, wet: [0, 0.7, 0.6, 0.5], macro: [0.06, 0.06, 6, 0] }),
    rubber: Nt('polymer', {
      tint: 1,
      color: 1052688,
      rough: 1.4,
      wet: [0.05, 0.6, 0.6, 0.4],
      macro: [0.06, 0.06, 6, 0],
    }),
    carbon: Nt('carbon', { wet: [0, 0.8, 0.6, 0.5], macro: [0.05, 0.05, 6, 0] }),
    glove_fabric: Nt('fabric', { tint: 1, color: 2303530, wet: [0.3, 0.7, 0.6, 0], macro: [0.08, 0.04, 8, 0] }),
    armor_white: Nt('armor', { tint: 1, color: 11449528, wet: kc, macro: [0.08, 0.08, 2.5, 0.15] }),
    armor_orange: Nt('armor', { tint: 1, color: 12670234, wet: kc, macro: [0.08, 0.08, 2.5, 0.15] }),
    wood_pallet: Nt('wood', { wet: u3, macro: [0.2, 0.1, 0.9, 0.4] }),
    wood_dark: Nt('wood', { color: 9074794, wet: u3, macro: [0.2, 0.1, 0.9, 0.4] }),
    plastic_blue: Nt('plastic', { tint: 1, color: 1920134, wet: i1 }),
    plastic_red: Nt('plastic', { tint: 1, color: 9314074, wet: i1 }),
    plastic_grey: Nt('plastic', { tint: 1, color: 4935508, wet: i1 }),
    tarp: Nt('tarp', { tint: 1, color: 3885626, wet: i1, macro: [0.1, 0.1, 1.2, 0.2] }),
    cardboard: Nt('cardboard', { wet: [0.4, 0.75, 0.6, 0] }),
    rope: Nt('rope', { macro: r1 }),
    tire: Nt('tire', { wet: [0.1, 0.6, 0.6, 0.3], macro: r1 }),
    glass: Nt('glass', { tint: 3, transparent: !0, wet: s1, macro: a1 }),
    glass_dirty: Nt('glass_dirty', { tint: 3, transparent: !0, wet: s1, macro: a1 }),
    hull_paint: Nt('hull', { tint: 1, color: 1778219, wet: kc, macro: o1 }),
    hull_red: Nt('hull', { tint: 1, color: 6233880, wet: kc, macro: o1 }),
    water_dark: Nt('water', { wet: s1, macro: a1 }),
  },
  fA = Nt('metal', { tint: 1, color: 8027520, wet: aa }),
  dA = `
varying vec3 vSlPos;
#ifdef SL_TRIPLANAR
varying vec3 vSlONrm; varying vec3 vSlAx; varying vec3 vSlAy;
#endif
`,
  pA = `
#ifdef SL_TRIPLANAR
  vSlPos = position; vSlONrm = normal;
  vec3 slAx = vec3(1.0, 0.0, 0.0), slAy = vec3(0.0, 1.0, 0.0);
  #ifdef USE_SKINNING
    slAx = (skinMatrix * vec4(slAx, 0.0)).xyz; slAy = (skinMatrix * vec4(slAy, 0.0)).xyz;
  #endif
  #ifdef USE_INSTANCING
    slAx = mat3(instanceMatrix) * slAx; slAy = mat3(instanceMatrix) * slAy;
  #endif
  vSlAx = normalize(mat3(modelViewMatrix) * slAx); vSlAy = normalize(mat3(modelViewMatrix) * slAy);
#else
  vec4 slWP = vec4(transformed, 1.0);
  #ifdef USE_INSTANCING
    slWP = instanceMatrix * slWP;
  #endif
  vSlPos = (modelMatrix * slWP).xyz;
#endif
`,
  mA = `
uniform float uSlWet; uniform vec4 uSlWetP; uniform vec4 uSlMacro; uniform vec3 uSlUv; uniform vec2 uSlX;
varying vec3 vSlPos;
#ifdef SL_TRIPLANAR
varying vec3 vSlONrm; varying vec3 vSlAx; varying vec3 vSlAy;
vec3 slTw; vec2 slUx; vec2 slUy; vec2 slUz;
vec4 slTri(sampler2D t){ return texture2D(t, slUx) * slTw.x + texture2D(t, slUy) * slTw.y + texture2D(t, slUz) * slTw.z; }
#endif
vec4 slORM; vec2 slUv; float slWetK = 0.0; float slUp = 0.0; float slMac = 0.5; float slMac2 = 0.5; float slBead = 0.0;
float slH(vec3 p){ p = fract(p * 0.3183099 + vec3(0.71, 0.113, 0.419)); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float slN3(vec3 x){
  vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(slH(i), slH(i + vec3(1.0, 0.0, 0.0)), f.x), mix(slH(i + vec3(0.0, 1.0, 0.0)), slH(i + vec3(1.0, 1.0, 0.0)), f.x), f.y),
             mix(mix(slH(i + vec3(0.0, 0.0, 1.0)), slH(i + vec3(1.0, 0.0, 1.0)), f.x), mix(slH(i + vec3(0.0, 1.0, 1.0)), slH(i + vec3(1.0, 1.0, 1.0)), f.x), f.y), f.z);
}
`,
  gA = `
#ifdef SL_TRIPLANAR
  { vec3 slOn = normalize(vSlONrm); vec3 slW3 = pow(abs(slOn), vec3(6.0)); slTw = slW3 / (slW3.x + slW3.y + slW3.z);
    vec3 slQ = vSlPos * uSlUv.z; slUx = slQ.zy; slUy = slQ.xz; slUz = slQ.xy; }
  vec4 sampledDiffuseColor = slTri(map);
  slORM = slTri(roughnessMap);
#else
  slUv = vMapUv * uSlUv.xy;
  vec4 sampledDiffuseColor = texture2D(map, slUv);
  slORM = texture2D(roughnessMap, slUv);
#endif
#ifdef SL_FX
  {
    #ifdef FLAT_SHADED
      vec3 slVN = normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition)));
    #else
      vec3 slVN = normalize(vNormal);
      #ifdef DOUBLE_SIDED
        slVN *= gl_FrontFacing ? 1.0 : -1.0;
      #endif
    #endif
    vec3 slWN = inverseTransformDirection(slVN, viewMatrix);
    vec3 slMp = vSlPos * uSlMacro.z;
    slMac = slN3(slMp); slMac2 = slN3(slMp * 3.7 + 11.3);
    float slM = slMac * 0.65 + slMac2 * 0.35 - 0.5;
    sampledDiffuseColor.rgb *= 1.0 + uSlMacro.x * slM * 2.0;
    float slGr = smoothstep(0.5, 0.85, slMac * 0.6 + slMac2 * 0.4 + (1.0 - slORM.r) * 0.3) * uSlMacro.w;
    sampledDiffuseColor.rgb *= 1.0 - slGr * 0.35;
    #if SL_TINT == 1
      sampledDiffuseColor.a *= 1.0 - slGr * 0.2;
    #endif
    // rain wetness: strongest on up-facing faces, streaky on verticals, none underneath
    slUp = smoothstep(0.15, 0.85, slWN.y);
    float slExpo = smoothstep(-0.4, -0.05, slWN.y);
    float slStreak = 0.0;
    #ifndef SL_TRIPLANAR
      float slSc = vSlPos.x + vSlPos.z;
      slStreak = slN3(vec3(slSc * 9.0, vSlPos.y * 0.55, slSc * 0.7 + 3.0)) * slN3(vec3(slSc * 29.0, vSlPos.y * 1.1, 7.0));
      slStreak = smoothstep(0.12, 0.42, slStreak) * smoothstep(0.3, 0.7, slN3(vec3(slSc * 1.1, vSlPos.y * 0.25, 1.7)));
    #endif
    float slW = uSlWet * uSlX.x * slExpo;
    slWetK = slW * mix(uSlWetP.z * (0.55 + 0.9 * slStreak), 0.75 + 0.5 * slMac, slUp);
    #ifndef SL_TRIPLANAR
      { float slLow = smoothstep(0.5, 0.0, vSlPos.y) * (1.0 - slUp) * slExpo;        // damp, splashed band where things meet the ground
        slWetK += slW * slLow * 0.6;
        float slLg = 1.0 - slLow * min(uSlMacro.w, 0.5) * 0.45;
        sampledDiffuseColor.rgb *= slLg;
        #if SL_TINT == 1
          sampledDiffuseColor.a *= slLg;
        #endif
      }
    #endif
    slWetK = clamp(slWetK, 0.0, 1.0);
    float slBf = clamp(1.0 - length(fwidth(vSlPos)) * 120.0, 0.0, 1.0);
    if (uSlWetP.w > 0.0 && slBf > 0.0) {
      float slB = slN3(vSlPos * 170.0) * 0.6 + slN3(vSlPos * 410.0 + 5.0) * 0.4;
      slBead = smoothstep(0.6, 0.68, slB) * uSlWetP.w * slW * slBf * (0.4 + 0.6 * slUp + 0.5 * slStreak);
    }
  }
#endif
#if SL_TINT == 1
  diffuseColor.rgb = sampledDiffuseColor.rgb + diffuse * sampledDiffuseColor.a;
#elif SL_TINT == 2
  { float slL = clamp(dot(sampledDiffuseColor.rgb, vec3(0.3333)) / 0.19, 0.55, 1.35);
    diffuseColor.rgb = mix(sampledDiffuseColor.rgb, diffuse * slL, sampledDiffuseColor.a * 0.96); }
#elif SL_TINT == 3
  diffuseColor *= sampledDiffuseColor;
#else
  diffuseColor.rgb *= sampledDiffuseColor.rgb;
#endif
#ifdef SL_FX
  { float slLum = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
    diffuseColor.rgb = mix(vec3(slLum), diffuseColor.rgb, 1.0 + 0.25 * slWetK * uSlWetP.x * 2.0);
    diffuseColor.rgb *= 1.0 - uSlWetP.x * slWetK; }
#endif
#ifdef SL_ACUT
  // alpha-tested wire mesh that survives distance: wires stay ~1 px wide through the mips (lowered threshold),
  // then dissolve into a stable ~1/3-coverage dither veil once the diamonds themselves are sub-pixel.
  { vec2 slFw = fwidth(slUv) * 512.0; float slLod = log2(max(max(slFw.x, slFw.y), 1e-4));
    float slThC = 0.5 * exp2(-clamp(slLod - 1.0, 0.0, 4.0));
    float slIgn = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
    float slTh = mix(slThC, 0.05 + slIgn * 0.80, smoothstep(3.5, 5.5, slLod));
    diffuseColor.a = sampledDiffuseColor.a > slTh ? 1.0 : 0.0;
    // sub-pixel wires: the surviving fragments stand in for a much thinner wire, so dim them (no white sheets in the sun)
    diffuseColor.rgb *= mix(1.0, 0.45, smoothstep(1.5, 4.5, slLod)); }
#endif
`,
  vA = `
float roughnessFactor = roughness * slORM.g;
#ifdef SL_FX
  roughnessFactor += uSlMacro.y * ((slMac2 - 0.5) * 1.4 + (slMac - 0.5) * 0.8);
  roughnessFactor = mix(roughnessFactor, roughnessFactor * uSlWetP.y, slWetK);
  roughnessFactor = mix(roughnessFactor, 0.05, slBead);
#endif
#if defined( USE_NORMALMAP_TANGENTSPACE ) && !defined( SL_TRIPLANAR )
  { float slNl = length(texture2D(normalMap, slUv).xyz * 2.0 - 1.0);
    roughnessFactor = sqrt(roughnessFactor * roughnessFactor + clamp(1.0 - slNl, 0.0, 1.0) * 0.6); }
#endif
roughnessFactor = clamp(roughnessFactor, 0.045, 1.0);
`,
  xA = `
float metalnessFactor = metalness * slORM.b;
`,
  yA = `
#ifdef SL_TRIPLANAR
  { vec3 slOn = normalize(vSlONrm);
    vec3 slTx = texture2D(normalMap, slUx).xyz * 2.0 - 1.0, slTy = texture2D(normalMap, slUy).xyz * 2.0 - 1.0, slTz = texture2D(normalMap, slUz).xyz * 2.0 - 1.0;
    slTx.xy *= normalScale; slTy.xy *= normalScale; slTz.xy *= normalScale;
    slTx = vec3(slTx.xy + slOn.zy, abs(slTx.z) * slOn.x); slTy = vec3(slTy.xy + slOn.xz, abs(slTy.z) * slOn.y); slTz = vec3(slTz.xy + slOn.xy, abs(slTz.z) * slOn.z);
    vec3 slNo = normalize(slTx.zyx * slTw.x + slTy.xzy * slTw.y + slTz.xyz * slTw.z);
    vec3 slA = normalize(vSlAx), slB = normalize(vSlAy); vec3 slC = cross(slA, slB);
    normal = normalize(slA * slNo.x + slB * slNo.y + slC * slNo.z);
    #ifdef DOUBLE_SIDED
      normal *= faceDirection;
    #endif
  }
#elif defined( USE_NORMALMAP_TANGENTSPACE )
  { vec3 mapN = texture2D(normalMap, slUv).xyz * 2.0 - 1.0;
    mapN.xy *= normalScale * (1.0 - 0.45 * slWetK * slUp);
    normal = normalize(tbn * mapN); }
#endif
`,
  bA = It.aomap_fragment.replace('texture2D( aoMap, vAoMapUv ).r', 'slORM.r');
function h3(i, e) {
  (Object.assign(i.uniforms, e),
    (i.vertexShader = i.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
` + dA,
      )
      .replace(
        '#include <project_vertex>',
        `#include <project_vertex>
` + pA,
      )),
    (i.fragmentShader = i.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
` + mA,
      )
      .replace('#include <map_fragment>', gA)
      .replace('#include <roughnessmap_fragment>', vA)
      .replace('#include <metalnessmap_fragment>', xA)
      .replace('#include <normal_fragment_maps>', yA)
      .replace('#include <aomap_fragment>', bA)));
}
async function Gg(i) {
  let e = i.renderer || (i.render && i.render.renderer),
    t = i.params || {},
    n = +(t.tex || 0) || (i.quality && i.quality.tex) || 1024,
    s = Math.min(n, 1024),
    o = Math.min(8, e.capabilities.getMaxAnisotropy ? e.capabilities.getMaxAnisotropy() : 1),
    r = { wet: { value: t.wet !== void 0 ? +t.wet : 1 } },
    a = { sets: 0, bytes: 0, ms: 0 },
    l = new cr(-1, 1, 1, -1, 0, 1),
    c = new ir(),
    u = new Qe(new rn(2, 2));
  ((u.frustumCulled = !1), c.add(u));
  let h = new Map(),
    f = new Map(),
    p = new Map(),
    d = 0,
    v = null,
    g = (O, q) =>
      new V0({ glslVersion: Ac, vertexShader: Qy, fragmentShader: O, uniforms: q, depthTest: !1, depthWrite: !1 });
  function x() {
    return (
      v ||
        (v = {
          normal: g(i3, { tH: { value: null }, uK: { value: new Ae() }, uTexel: { value: 0 } }),
          copy: g(s3, { tA: { value: null }, uSq: { value: 0 } }),
        }),
      v
    );
  }
  function y(O, q) {
    ((u.material = q), e.setRenderTarget(O), e.render(c, l));
  }
  function b(O, q) {
    let U = new si(O, O, {
      depthBuffer: !1,
      generateMipmaps: !0,
      minFilter: Ln,
      magFilter: Zt,
      wrapS: Is,
      wrapT: Is,
      anisotropy: o,
      colorSpace: q ? Vn : hi,
    });
    return ((a.bytes += O * O * 4 * 1.34), U);
  }
  function m(O) {
    let q = Math.round(s * O.size);
    return (O.hero && n >= 2048 && (q = 2048), Math.max(32, q));
  }
  function A(O) {
    let q = p.get(O);
    if (q) return q;
    let U = c3[O],
      T = performance.now(),
      D = m(U),
      C = Array.isArray(U.tile) ? U.tile : [U.tile, U.tile],
      G = h.get(D);
    G ||
      ((G = new si(D, D, {
        count: 3,
        depthBuffer: !1,
        generateMipmaps: !1,
        minFilter: Gn,
        magFilter: Gn,
        wrapS: Is,
        wrapT: Is,
      })),
      h.set(D, G));
    let j = f.get(U.fn);
    j ||
      ((j = g(e3 + Tn[U.fn] + t3, { uP: { value: new Dt() }, uSeed: { value: 0 }, uTexel: { value: 0 } })),
      f.set(U.fn, j));
    let N = U.p || [];
    (j.uniforms.uP.value.set(N[0] || 0, N[1] || 0, N[2] || 0, N[3] || 0),
      (j.uniforms.uSeed.value = U.seed || 0),
      (j.uniforms.uTexel.value = 1 / D));
    let Q = x(),
      K = e.getRenderTarget(),
      ie = e.autoClear,
      F = e.xr.enabled,
      X = e.shadowMap.autoUpdate;
    ((e.autoClear = !0), (e.xr.enabled = !1), (e.shadowMap.autoUpdate = !1), y(G, j));
    let ne = b(D, !0),
      re = b(D, !1),
      $ = b(D, !1);
    ((Q.copy.uniforms.tA.value = G.textures[0]),
      (Q.copy.uniforms.uSq.value = 1),
      y(ne, Q.copy),
      (Q.copy.uniforms.tA.value = G.textures[1]),
      (Q.copy.uniforms.uSq.value = 0),
      y(re, Q.copy),
      (Q.normal.uniforms.tH.value = G.textures[2]),
      (Q.normal.uniforms.uTexel.value = 1 / D),
      Q.normal.uniforms.uK.value.set((U.bump * 0.001 * D) / C[0], (U.bump * 0.001 * D) / C[1]),
      y($, Q.normal),
      e.setRenderTarget(K),
      (e.autoClear = ie),
      (e.xr.enabled = F),
      (e.shadowMap.autoUpdate = X));
    for (let ue of [ne, re, $]) (ue.texture.repeat.set(1 / C[0], 1 / C[1]), (ue.texture.name = 'sl_' + O));
    return (
      (q = { key: O, albedo: ne.texture, orm: re.texture, normal: $.texture, tile: C, size: D, targets: [ne, re, $] }),
      p.set(O, q),
      a.sets++,
      (a.ms += performance.now() - T),
      (d = performance.now()),
      q
    );
  }
  function _() {
    for (let O of h.values()) O.dispose();
    h.clear();
    for (let O of f.values()) O.dispose();
    f.clear();
  }
  let M = new Map(),
    E = new Set();
  function w(O, q = {}) {
    let U =
        O +
        '|' +
        (q.vertexColors ? 'v' : '') +
        (q.triplanar ? 't' + (q.scale || 1) : '') +
        (q.doubleSide ? 'd' : '') +
        (q.interior ? 'i' : '') +
        (q.color !== void 0 ? 'c' + q.color : ''),
      T = M.get(U);
    if (T) return T;
    let D = l1[O];
    D || (E.has(O) || (E.add(O), console.warn(`[mats] unknown material "${O}" \u2014 using fallback`)), (D = fA));
    let C;
    try {
      C = A(D.set);
    } catch (K) {
      return (
        E.has('gen:' + D.set) ||
          (E.add('gen:' + D.set), console.error(`[mats] texture set "${D.set}" failed: ${(K && K.message) || K}`)),
        (T = new Qt({
          color: q.color !== void 0 ? q.color : D.tint ? D.color : 8421504,
          roughness: 0.6,
          metalness: 0,
          vertexColors: !!q.vertexColors,
        })),
        (T.name = O),
        M.set(U, T),
        T
      );
    }
    let G = !!q.triplanar,
      j = !D.transparent && !D.alphaCut;
    ((T = new Qt({
      map: C.albedo,
      normalMap: C.normal,
      roughnessMap: C.orm,
      metalnessMap: C.orm,
      aoMap: C.orm,
      color: q.color !== void 0 ? q.color : D.color,
      roughness: D.rough,
      metalness: D.metal,
      vertexColors: !!q.vertexColors,
    })),
      T.normalScale.set(D.nrm, D.nrm),
      (T.name = O),
      (q.doubleSide || D.side === 2) && (T.side = Sn),
      D.transparent && ((T.transparent = !0), (T.depthWrite = !1), (T.envMapIntensity = 1.4)),
      D.alphaCut && (T.alphaTest = 0.5),
      (T.defines = { ...T.defines, SL_TINT: D.tint }),
      G && (T.defines.SL_TRIPLANAR = ''),
      j && (T.defines.SL_FX = ''),
      D.alphaCut && !G && (T.defines.SL_ACUT = ''));
    let N = {
      uSlWet: r.wet,
      uSlWetP: { value: new Dt(...D.wet) },
      uSlMacro: { value: new Dt(...D.macro) },
      uSlUv: { value: new W(1, 1, G ? (q.scale || 1) / C.tile[0] : C.size) },
      uSlX: { value: new Ae(q.interior ? 0.12 : 1, 0) },
    };
    ((T.userData.sl = N),
      (T.userData.set = C.key),
      (T.userData.tile = C.tile),
      q.interior && (T.userData.interior = !0),
      (T.onBeforeCompile = (K) => h3(K, N)));
    let Q = 'sl2|' + D.tint + (G ? 't' : '') + (j ? 'f' : '') + (D.alphaCut ? 'a' : '');
    return ((T.customProgramCacheKey = () => Q), M.set(U, T), T);
  }
  function S(O = 16777215, q = 4) {
    let U = 'em|' + O + '|' + q;
    if (M.has(U)) return M.get(U);
    let T = new Nn({ color: new Ve(O).multiplyScalar(q), toneMapped: !0 });
    return ((T.name = 'emissive'), M.set(U, T), T);
  }
  let z = l3(i, o);
  return {
    get: w,
    emissive: S,
    decal: z.decal,
    label: z.label,
    number: z.number,
    names: Object.keys(l1),
    decalNames: z.names,
    uniforms: r,
    update(O) {
      h.size && performance.now() - d > 4e3 && _();
    },
    prewarm(O) {
      for (let q of O || Object.keys(l1)) w(q);
    },
    stats() {
      return {
        sets: a.sets,
        textureMB: +(a.bytes / 1048576).toFixed(1),
        genMs: +a.ms.toFixed(0),
        decalMB: +(z.bytes() / 1048576).toFixed(1),
      };
    },
    tileOf(O) {
      let q = l1[O];
      return q ? c3[q.set].tile : 1;
    },
  };
}
var _A = new Set([
  'gunmetal',
  'anodized_black',
  'polymer_black',
  'polymer_tan',
  'rubber',
  'carbon',
  'glove_fabric',
  'armor_white',
  'armor_orange',
]);



var u1 = 0.42,
  Ls = window.__CHOKEPOINT_MAP?.cellSize ?? 0.75,
  [Ya, EA, ol, SA] = worldBox.bounds,
  qt = Math.round((EA - Ya) / Ls),
  Qs = Math.round((SA - ol) / Ls),
  yf = 0.5;
function d3(i) {
  let e = [],
    t = !0,
    n = new Uint8Array(qt * Qs),
    s = new W(),
    o = {
      boxes: e,
      bounds: { min: oi.min.clone(), max: oi.max.clone() },
      addBox(_, M, E = {}) {
        let w = f3(_),
          S = f3(M),
          z = {
            min: new W(Math.min(w.x, S.x), Math.min(w.y, S.y), Math.min(w.z, S.z)),
            max: new W(Math.max(w.x, S.x), Math.max(w.y, S.y), Math.max(w.z, S.z)),
            surface: E.surface || 'concrete',
            tag: E.tag || '',
            noNav: !!E.noNav,
            bulletOnly: !!E.bulletOnly,
            playerOnly: !!E.playerOnly,
          };
        return (e.push(z), (t = !0), z);
      },
      removeBox(_) {
        let M = e.indexOf(_);
        M >= 0 && (e.splice(M, 1), (t = !0));
      },
      build() {
        a();
      },
      raycast(_, M, E = 500) {
        let w = E,
          S = null,
          z = -1,
          H = 0,
          O = 0,
          q = _.x,
          U = _.y,
          T = _.z,
          D = M.x,
          C = M.y,
          G = M.z;
        if (C < -1e-6) {
          let F = (oi.groundY - U) / C;
          if (F > 0 && F < w)
            if (q + D * F <= oi.quayX) ((w = F), (O = 1));
            else {
              let ne = (oi.seaY - U) / C;
              ne > 0 && ne < w && ((w = ne), (O = 2));
            }
        }
        let j = D === 0 ? 1 / 0 : 1 / D,
          N = C === 0 ? 1 / 0 : 1 / C,
          Q = G === 0 ? 1 / 0 : 1 / G;
        for (let F = 0; F < e.length; F++) {
          let X = e[F];
          if (X.playerOnly) continue;
          let ne = 0,
            re = w,
            $ = -1,
            ue = 0,
            me,
            ee;
          if (D !== 0) {
            ((me = (X.min.x - q) * j), (ee = (X.max.x - q) * j));
            let B = -1;
            if (me > ee) {
              let P = me;
              ((me = ee), (ee = P), (B = 1));
            }
            if ((me > ne && ((ne = me), ($ = 0), (ue = B)), ee < re && (re = ee), ne > re)) continue;
          } else if (q < X.min.x || q > X.max.x) continue;
          if (C !== 0) {
            ((me = (X.min.y - U) * N), (ee = (X.max.y - U) * N));
            let B = -1;
            if (me > ee) {
              let P = me;
              ((me = ee), (ee = P), (B = 1));
            }
            if ((me > ne && ((ne = me), ($ = 1), (ue = B)), ee < re && (re = ee), ne > re)) continue;
          } else if (U < X.min.y || U > X.max.y) continue;
          if (G !== 0) {
            ((me = (X.min.z - T) * Q), (ee = (X.max.z - T) * Q));
            let B = -1;
            if (me > ee) {
              let P = me;
              ((me = ee), (ee = P), (B = 1));
            }
            if ((me > ne && ((ne = me), ($ = 2), (ue = B)), ee < re && (re = ee), ne > re)) continue;
          } else if (T < X.min.z || T > X.max.z) continue;
          $ < 0 || ((w = ne), (S = X), (z = $), (H = ue), (O = 0));
        }
        if (!S && !O) return null;
        let K = new W(q + D * w, U + C * w, T + G * w);
        if (O)
          return {
            dist: w,
            point: K,
            normal: new W(0, 1, 0),
            surface:
              O === 2 ? 'water' : i.level && i.level.groundSurfaceAt ? i.level.groundSurfaceAt(K.x, K.z) : 'concrete',
            box: null,
          };
        let ie = new W();
        return (ie.setComponent(z, H), { dist: w, point: K, normal: ie, surface: S.surface, box: S });
      },
      lineOfSight(_, M) {
        s.subVectors(M, _);
        let E = s.length();
        return E < 1e-4 ? !0 : (s.multiplyScalar(1 / E), !o.raycast(_, s, E - 0.05));
      },
      groundHeight(_, M, E = 50) {
        let w = _ <= oi.quayX ? oi.groundY : oi.seaY;
        for (let S = 0; S < e.length; S++) {
          let z = e[S];
          z.bulletOnly ||
            (_ >= z.min.x &&
              _ <= z.max.x &&
              M >= z.min.z &&
              M <= z.max.z &&
              z.max.y <= E &&
              z.max.y > w &&
              (w = z.max.y));
        }
        return w;
      },
      moveCapsule(_, M, E, w = 0.32, S = 1.8, z = !0) {
        let H = { onGround: !1, hitWall: !1, hitCeil: !1, surface: 'concrete' },
          O = M.x * E,
          q = M.z * E,
          U = Math.max(1, Math.ceil(Math.hypot(O, q) / (w * 0.6))),
          T = _.y;
        for (let K = 0; K < U; K++) {
          ((_.x += O / U), (_.z += q / U));
          for (let ie = 0; ie < 3; ie++) {
            let F = !1;
            for (let X = 0; X < e.length; X++) {
              let ne = e[X];
              if (ne.bulletOnly || ne.max.y <= _.y + (z ? u1 : 0.08) || ne.min.y >= _.y + S) continue;
              let re = Math.max(ne.min.x, Math.min(ne.max.x, _.x)),
                $ = Math.max(ne.min.z, Math.min(ne.max.z, _.z)),
                ue = _.x - re,
                me = _.z - $,
                ee = ue * ue + me * me;
              if (!(ee >= w * w)) {
                if (ee > 1e-10) {
                  let B = Math.sqrt(ee),
                    P = w - B;
                  ((ue /= B), (me /= B), (_.x += ue * P), (_.z += me * P));
                  let V = M.x * ue + M.z * me;
                  V < 0 && ((M.x -= ue * V), (M.z -= me * V));
                } else {
                  let B = _.x - ne.min.x,
                    P = ne.max.x - _.x,
                    V = _.z - ne.min.z,
                    Y = ne.max.z - _.z,
                    L = Math.min(B, P, V, Y);
                  L === B
                    ? ((_.x = ne.min.x - w), M.x > 0 && (M.x = 0))
                    : L === P
                      ? ((_.x = ne.max.x + w), M.x < 0 && (M.x = 0))
                      : L === V
                        ? ((_.z = ne.min.z - w), M.z > 0 && (M.z = 0))
                        : ((_.z = ne.max.z + w), M.z < 0 && (M.z = 0));
                }
                ((F = !0), (H.hitWall = !0));
              }
            }
            if (!F) break;
          }
        }
        let D = _.y + M.y * E,
          C = w * 0.7,
          G = _.x <= oi.quayX + C ? oi.groundY : -50,
          j = null,
          N = 1 / 0,
          Q = T + (z ? u1 : 0.08) + 1e-4;
        for (let K = 0; K < e.length; K++) {
          let ie = e[K];
          ie.bulletOnly ||
            _.x + C < ie.min.x ||
            _.x - C > ie.max.x ||
            _.z + C < ie.min.z ||
            _.z - C > ie.max.z ||
            (ie.max.y <= Q && ie.max.y > G && ((G = ie.max.y), (j = ie.surface)),
            ie.min.y >= T + S - 0.05 && ie.min.y < N && (N = ie.min.y));
        }
        return (
          M.y > 0 && D + S > N
            ? ((_.y = N - S), (M.y = 0), (H.hitCeil = !0))
            : D <= G
              ? ((_.y = G), M.y < 0 && (M.y = 0), (H.onGround = !0))
              : z && M.y <= 0 && D - G < u1
                ? ((_.y = G), (M.y = 0), (H.onGround = !0))
                : (_.y = D),
          H.onGround &&
            (H.surface = j || (i.level && i.level.groundSurfaceAt ? i.level.groundSurfaceAt(_.x, _.z) : 'concrete')),
          H
        );
      },
      nav: {
        cell: Ls,
        isWalkable(_, M) {
          r();
          let E = l(_, M);
          return E >= 0 && !n[E];
        },
        findPath(_, M) {
          r();
          let E = u(_.x, _.z),
            w = u(M.x, M.z);
          if (E < 0 || w < 0) return null;
          if (E === w) return [new W(M.x, 0, M.z)];
          let S = A(E, w);
          if (!S) return null;
          let z = [],
            H = 0;
          for (; H < S.length - 1; ) {
            let O = H + 1;
            for (let q = S.length - 1; q > H + 1; q--)
              if (h(S[H], S[q])) {
                O = q;
                break;
              }
            (z.push(c(S[O])), (H = O));
          }
          return (l(M.x, M.z) === w && z.length && z[z.length - 1].set(M.x, 0, M.z), z);
        },
        randomPoint(_, M) {
          r();
          for (let w = 0; w < 24; w++) {
            let S = Math.random() * 6.2832,
              z = Math.sqrt(Math.random()) * M,
              H = _.x + Math.cos(S) * z,
              O = _.z + Math.sin(S) * z,
              q = l(H, O);
            if (q >= 0 && !n[q]) return new W(H, 0, O);
          }
          let E = u(_.x, _.z);
          return E >= 0 ? c(E) : new W(_.x, 0, _.z);
        },
        clearLine(_, M) {
          r();
          let E = l(_.x, _.z),
            w = l(M.x, M.z);
          return E >= 0 && w >= 0 && h(E, w);
        },
        _grid: () => (r(), { blocked: n, w: qt, h: Qs, minX: Ya, minZ: ol, cell: Ls }),
      },
    };
  function r() {
    t && a();
  }
  function a() {
    ((n = new Uint8Array(qt * Qs)), (t = !1));
    for (let _ of e) {
      if (_.noNav || _.bulletOnly || _.max.y < u1 + 0.05 || _.min.y > 1.5) continue;
      let M = Math.max(0, Math.floor((_.min.x - yf - Ya) / Ls)),
        E = Math.min(qt - 1, Math.floor((_.max.x + yf - Ya) / Ls)),
        w = Math.max(0, Math.floor((_.min.z - yf - ol) / Ls)),
        S = Math.min(Qs - 1, Math.floor((_.max.z + yf - ol) / Ls));
      for (let z = w; z <= S; z++) for (let H = M; H <= E; H++) n[z * qt + H] = 1;
    }
    for (let _ = 0; _ < Qs; _++)
      for (let M = 0; M < qt; M++)
        (Ya + (M + 0.5) * Ls > oi.quayX - yf || M === 0 || _ === 0 || M === qt - 1 || _ === Qs - 1) &&
          (n[_ * qt + M] = 1);
  }
  function l(_, M) {
    let E = Math.floor((_ - Ya) / Ls),
      w = Math.floor((M - ol) / Ls);
    return E < 0 || w < 0 || E >= qt || w >= Qs ? -1 : w * qt + E;
  }
  function c(_) {
    return new W(Ya + ((_ % qt) + 0.5) * Ls, 0, ol + (Math.floor(_ / qt) + 0.5) * Ls);
  }
  function u(_, M) {
    let E = Math.floor((_ - Ya) / Ls),
      w = Math.floor((M - ol) / Ls);
    if (((E = Math.max(0, Math.min(qt - 1, E))), (w = Math.max(0, Math.min(Qs - 1, w))), !n[w * qt + E]))
      return w * qt + E;
    for (let S = 1; S <= 12; S++) {
      let z = -1,
        H = 1e9;
      for (let O = -S; O <= S; O++)
        for (let q = -S; q <= S; q++) {
          if (Math.max(Math.abs(q), Math.abs(O)) !== S) continue;
          let U = E + q,
            T = w + O;
          if (!(U < 0 || T < 0 || U >= qt || T >= Qs) && !n[T * qt + U]) {
            let D = q * q + O * O;
            D < H && ((H = D), (z = T * qt + U));
          }
        }
      if (z >= 0) return z;
    }
    return -1;
  }
  function h(_, M) {
    let E = _ % qt,
      w = Math.floor(_ / qt),
      S = M % qt,
      z = Math.floor(M / qt),
      H = Math.abs(S - E),
      O = Math.abs(z - w),
      q = E < S ? 1 : -1,
      U = w < z ? 1 : -1,
      T = H - O;
    for (let D = 0; D < 600; D++) {
      if (n[w * qt + E]) return !1;
      if (E === S && w === z) return !0;
      let C = 2 * T;
      if (C > -O && C < H) {
        if (n[w * qt + E + q] || n[(w + U) * qt + E]) return !1;
        ((T += H - O), (E += q), (w += U));
      } else C > -O ? ((T -= O), (E += q)) : ((T += H), (w += U));
    }
    return !1;
  }
  let f = new Float32Array(qt * Qs),
    p = new Int32Array(qt * Qs),
    d = new Uint32Array(qt * Qs),
    v = new Uint32Array(qt * Qs),
    g = 0,
    x = [],
    y = [];
  function b(_, M) {
    let E = x.length;
    for (x.push(_), y.push(M); E > 0; ) {
      let w = (E - 1) >> 1;
      if (y[w] <= M) break;
      ((x[E] = x[w]), (y[E] = y[w]), (E = w));
    }
    ((x[E] = _), (y[E] = M));
  }
  function m() {
    let _ = x[0],
      M = x.pop(),
      E = y.pop(),
      w = x.length;
    if (w) {
      let S = 0;
      for (;;) {
        let z = 2 * S + 1;
        if (z >= w || (z + 1 < w && y[z + 1] < y[z] && z++, y[z] >= E)) break;
        ((x[S] = x[z]), (y[S] = y[z]), (S = z));
      }
      ((x[S] = M), (y[S] = E));
    }
    return _;
  }
  function A(_, M) {
    (g++, (x.length = 0), (y.length = 0));
    let E = M % qt,
      w = Math.floor(M / qt),
      S = (O) => {
        let q = Math.abs((O % qt) - E),
          U = Math.abs(Math.floor(O / qt) - w);
        return q + U + (1.4142 - 2) * Math.min(q, U);
      };
    ((f[_] = 0), (d[_] = g), (p[_] = -1), b(_, S(_)));
    let z = 0;
    for (; x.length; ) {
      let O = m();
      if (O === M) break;
      if (v[O] === g) continue;
      if (((v[O] = g), ++z > 9e3)) return null;
      let q = O % qt,
        U = Math.floor(O / qt);
      for (let T = -1; T <= 1; T++)
        for (let D = -1; D <= 1; D++) {
          if (!D && !T) continue;
          let C = q + D,
            G = U + T;
          if (C < 0 || G < 0 || C >= qt || G >= Qs) continue;
          let j = G * qt + C;
          if (n[j] || v[j] === g || (D && T && (n[U * qt + C] || n[G * qt + q]))) continue;
          let N = f[O] + (D && T ? 1.4142 : 1);
          (d[j] !== g || N < f[j]) && ((f[j] = N), (d[j] = g), (p[j] = O), b(j, N + S(j)));
        }
    }
    if (d[M] !== g) return null;
    let H = [];
    for (let O = M; O !== -1; O = p[O]) H.push(O);
    return (H.reverse(), H);
  }
  return o;
}
function f3(i) {
  return i.isVector3 ? i.clone() : new W(i[0], i[1], i[2]);
}
var $g = {};
var Gi = {
    container20: [6.06, 2.59, 2.44, 'paint_red', 'metal'],
    container40: [12.19, 2.59, 2.44, 'paint_blue', 'metal'],
    container40hc: [12.19, 2.9, 2.44, 'paint_green', 'metal'],
    jersey_barrier: [3, 0.81, 0.6, 'concrete', 'concrete'],
    light_mast: [0.5, 14, 0.5, 'steel_galv', 'metal'],
    fence_panel: [3, 2.4, 0.08, 'chainlink', 'metal'],
    guard_booth: [2.6, 2.7, 2.2, 'paint_white', 'metal'],
    gate_arm: [5, 1.1, 0.3, 'hazard_stripes', 'metal'],
    bollard_mooring: [0.7, 0.6, 0.7, 'steel_dark', 'metal'],
    bollard_post: [0.17, 1, 0.17, 'paint_yellow', 'metal'],

    shelf_rack: [2.7, 4.2, 1.1, 'paint_orange', 'metal'],
    stairs_metal: [3, 2.6, 1, 'diamond_plate', 'metal'],
    catwalk: [3, 1.1, 1.2, 'diamond_plate', 'metal'],
    reefer_unit: [0.5, 2.3, 2.3, 'paint_white', 'metal'],
    barrel: [0.6, 0.9, 0.6, 'paint_blue', 'metal'],
    pallet: [1.2, 0.144, 1, 'wood_pallet', 'wood'],
    pallet_stack: [1.2, 1.15, 1, 'wood_pallet', 'wood'],
    crate_wood: [1.1, 1, 0.9, 'wood_pallet', 'wood'],
    crate_stack: [1.2, 1.9, 1, 'wood_pallet', 'wood'],
    ibc_tote: [1.2, 1.16, 1, 'plastic_grey', 'metal'],
    forklift: [3.4, 2.2, 1.25, 'paint_yellow', 'metal'],
    cable_reel: [1.3, 1.3, 0.8, 'wood_dark', 'wood'],
    tire_stack: [0.8, 1, 0.8, 'tire', 'rubber'],
    dumpster: [1.9, 1.35, 1.1, 'paint_green', 'metal'],
    generator: [2.2, 1.4, 1, 'paint_yellow', 'metal'],
    jerry_can: [0.35, 0.47, 0.17, 'paint_green', 'metal'],
    traffic_cone: [0.36, 0.7, 0.36, 'plastic_red', 'rubber'],
    gas_cylinders: [0.9, 1.6, 0.5, 'steel_dark', 'metal'],
    tarp_cargo: [2.4, 1.5, 1.4, 'tarp', 'dirt'],
    sandbags: [2, 0.9, 0.6, 'tarp', 'dirt'],
    toolbox_cart: [0.9, 0.95, 0.5, 'plastic_red', 'metal'],
    floodlight_stand: [1, 2.2, 1, 'paint_yellow', 'metal'],
    cardboard_boxes: [1, 0.8, 0.8, 'cardboard', 'wood'],
    pipe_stack: [6, 0.9, 1.2, 'steel_rust', 'metal'],
    sign_post: [0.6, 2.4, 0.08, 'paint_white', 'metal'],
  },
  Xg = {};
function _i(i, e) {
  Xg[i] = e;
}
function Yg(i) {
  return {
    names: () => Object.keys(Gi),
    has: (e) => !!Gi[e],
    build(e, t = {}) {
      if (Xg[e])
        try {
          let o = Xg[e](i, t);
          if (o) return ((o.userData.prop = e), o);
        } catch (o) {
          console.error(`[props] builder "${e}" threw`, o);
        }
      let n = Gi[e] || [1, 1, 1, 'concrete', 'concrete'];
      Gi[e] || console.warn(`[props] unknown prop "${e}"`);
      let s = new wt();
      return (
        s.add(Qi($e(n[0], n[1], n[2], 'bottom'), i.mats.get(n[3]))),
        (s.userData.colliders = [{ min: [-n[0] / 2, 0, -n[2] / 2], max: [n[0] / 2, n[1], n[2] / 2], surface: n[4] }]),
        (s.userData.size = [n[0], n[1], n[2]]),
        (s.userData.prop = e),
        s
      );
    },
  };
}




var RA = (i) => Math.max(0, Math.min(1, i)),
  mn = (i, e, t) => {
    let n = RA((t - i) / (e - i));
    return n * n * (3 - 2 * n);
  },
  Ir = (i, e, t) => [i[0] + (e[0] - i[0]) * t, i[1] + (e[1] - i[1]) * t, i[2] + (e[2] - i[2]) * t];
function p3(i, e, t, n = 0.01, s = 'center') {
  n = Math.max(5e-4, Math.min(n, i / 2 - 1e-4, e / 2 - 1e-4, t / 2 - 1e-4));
  let o = i / 2,
    r = e / 2,
    a = t / 2,
    l = new Float32Array(72),
    c = new Float32Array(72),
    u = new Float32Array(48),
    h = (x, y, b, m) => ((x > 0 ? 1 : 0) + (y > 0 ? 2 : 0) + (b > 0 ? 4 : 0)) * 3 + m;
  for (let x of [-1, 1])
    for (let y of [-1, 1])
      for (let b of [-1, 1]) {
        let m = [
            [x * o, y * (r - n), b * (a - n)],
            [x * (o - n), y * r, b * (a - n)],
            [x * (o - n), y * (r - n), b * a],
          ],
          A = [
            [x, 0, 0],
            [0, y, 0],
            [0, 0, b],
          ];
        for (let _ = 0; _ < 3; _++) {
          let M = h(x, y, b, _);
          (l.set(m[_], M * 3),
            c.set(A[_], M * 3),
            _ === 0
              ? ((u[M * 2] = m[_][2]), (u[M * 2 + 1] = m[_][1]))
              : _ === 1
                ? ((u[M * 2] = m[_][0]), (u[M * 2 + 1] = m[_][2]))
                : ((u[M * 2] = m[_][0]), (u[M * 2 + 1] = m[_][1])));
        }
      }
  let f = [],
    p = (x, y, b) => {
      let m = l[x * 3],
        A = l[x * 3 + 1],
        _ = l[x * 3 + 2],
        M = l[y * 3] - m,
        E = l[y * 3 + 1] - A,
        w = l[y * 3 + 2] - _,
        S = l[b * 3] - m,
        z = l[b * 3 + 1] - A,
        H = l[b * 3 + 2] - _,
        O = E * H - w * z,
        q = w * S - M * H,
        U = M * z - E * S,
        T = m + (M + S) / 3,
        D = A + (E + z) / 3,
        C = _ + (w + H) / 3;
      O * T + q * D + U * C >= 0 ? f.push(x, y, b) : f.push(x, b, y);
    },
    d = (x, y, b, m) => {
      (p(x, y, b), p(x, b, m));
    },
    v = [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ];
  for (let x of [-1, 1])
    (d(...v.map(([y, b]) => h(x, y, b, 0))),
      d(...v.map(([y, b]) => h(y, x, b, 1))),
      d(...v.map(([y, b]) => h(y, b, x, 2))));
  for (let x of [-1, 1])
    for (let y of [-1, 1])
      (d(h(-1, x, y, 1), h(1, x, y, 1), h(1, x, y, 2), h(-1, x, y, 2)),
        d(h(x, -1, y, 0), h(x, 1, y, 0), h(x, 1, y, 2), h(x, -1, y, 2)),
        d(h(x, y, -1, 0), h(x, y, 1, 0), h(x, y, 1, 1), h(x, y, -1, 1)));
  for (let x of [-1, 1]) for (let y of [-1, 1]) for (let b of [-1, 1]) p(h(x, y, b, 0), h(x, y, b, 1), h(x, y, b, 2));
  let g = new nt();
  return (
    g.setAttribute('position', new et(l, 3)),
    g.setAttribute('normal', new et(c, 3)),
    g.setAttribute('uv', new et(u, 2)),
    g.setIndex(f),
    s === 'bottom' && g.translate(0, e / 2, 0),
    g
  );
}





function cn(i, e) {
  return new rn(i, e);
}

function PA(i) {
  let e = i.index ? i.toNonIndexed() : i;
  return (e.computeVertexNormals(), e);
}


var f1 = new In(),
  Fc = new Lt(),
  g3 = new Ye(),
  d1 = new W(),
  p1 = new W(1, 1, 1);
function je(i, e = 0, t = 0, n = 0, s = null) {
  return (
    s ? (f1.set(s[0], s[1], s[2]), Fc.setFromEuler(f1)) : Fc.identity(),
    d1.set(e, t, n),
    g3.compose(d1, Fc, p1),
    i.applyMatrix4(g3),
    i
  );
}

var jn = class {
  constructor(e) {
    ((this.G = e), (this.buckets = new Map()), (this.stack = []), (this.m = null), (this.defCol = new Map()));
  }
  M(e, t) {
    return this.G.mats.get(e, t);
  }
  push(e) {
    return (this.stack.push(this.m), (this.m = this.m ? this.m.clone().multiply(e) : e.clone()), this);
  }
  pop() {
    return ((this.m = this.stack.pop()), this);
  }
  add(e, t, n, s) {
    this.m && t.applyMatrix4(this.m);
    let o = n || this.defCol.get(e);
    o && Lc(t, o);
    let r = this.buckets.get(e);
    return (r || ((r = { mat: e, geos: [], cast: !s }), this.buckets.set(e, r)), r.geos.push(t), t);
  }
  box(e, t, n, s, o, r, a, l = {}) {
    return this.add(
      e,
      je(l.r === 0 ? $e(t, n, s) : p3(t, n, s, l.r || Math.min(0.012, Math.min(t, n, s) * 0.25)), o, r, a, l.rot),
      l.col,
    );
  }
  cyl(e, t, n, s, o, r, a, l = {}) {
    let c = ot(t, n, s, l.seg || 12, !!l.open);
    return (l.flat && (c = PA(c)), this.add(e, je(c, o, r, a, l.rot), l.col));
  }
  tube(e, t, n, s = {}) {
    return this.add(e, Fn(t, n, s.seg || 6, !1, s.tension === void 0 ? 0.5 : s.tension), s.col);
  }
  bar(e, t, n, s, o = {}) {
    let r = new W(n[0] - t[0], n[1] - t[1], n[2] - t[2]),
      a = r.length(),
      l = ot(o.r2 === void 0 ? s : o.r2, s, a, o.seg || 6, !o.caps),
      c = new Lt().setFromUnitVectors(new W(0, 1, 0), r.normalize());
    return (
      l.applyMatrix4(new Ye().compose(new W((t[0] + n[0]) / 2, (t[1] + n[1]) / 2, (t[2] + n[2]) / 2), c, p1)),
      this.add(e, l, o.col)
    );
  }
  beam(e, t, n, s, o, r = {}) {
    let a = new W(n[0] - t[0], n[1] - t[1], n[2] - t[2]),
      l = a.length(),
      c = r.r === 0 ? $e(s, l, o) : p3(s, l, o, r.r || Math.min(s, o) * 0.2),
      u = new Lt().setFromUnitVectors(new W(0, 1, 0), a.normalize());
    return (
      r.twist && u.multiply(new Lt().setFromAxisAngle(new W(0, 1, 0), r.twist)),
      c.applyMatrix4(new Ye().compose(new W((t[0] + n[0]) / 2, (t[1] + n[1]) / 2, (t[2] + n[2]) / 2), u, p1)),
      this.add(e, c, r.col)
    );
  }
  decal(e, t, n, s, o, r, a) {
    return this.add(e.material, je(cn(a || t * e.aspect, t), n, s, o, r), null, !0);
  }
  parts() {
    let e = [];
    for (let t of this.buckets.values()) e.push({ mat: t.mat, geo: Ii(t.geos), cast: t.cast });
    return e;
  }
  group(e) {
    return Zg(this.parts(), e);
  }
};
function Zg(i, e) {
  let t = new wt();
  for (let n of i) {
    let s = new Qe(n.geo, (e && e.get(n.mat)) || n.mat);
    ((s.castShadow = n.cast), (s.receiveShadow = !0), t.add(s));
  }
  return t;
}

var m1 = new WeakMap();


var Bc = 2.438,
  _3 = {
    container20: { type: '22G1', gross: '30,480', tare: '2,230', net: '28,250', cu: '33.2', def: 'red' },
    container40: { type: '42G1', gross: '32,500', tare: '3,750', net: '28,750', cu: '67.7', def: 'blue' },
    container40hc: { type: '45G1', gross: '32,500', tare: '3,940', net: '28,560', cu: '76.3', def: 'green' },
  },
  v1 = ['SLTU 482915 7', 'HBMU 307144 2', 'NRDU 665201 9', 'OKTU 119873 4', 'VSLU 850362 1', 'TQLU 274590 6'],
  v3 = ['logo_a', 'logo_b', 'logo_c', 'logo_d'],
  jg = ['red', 'blue', 'green', 'yellow', 'orange', 'white', 'grey', 'teal'],
  Jt = { body: !0 },
  IA = 6,
  x3 = new Map(),
  y3 = 0.178,
  bf = 0.118,
  b3 = 0.162,
  Uo = { P: 0.278, d: 0.036, fo: 0.072, sl: 0.068 },
  x1 = { P: 0.209, d: 0.02, fo: 0.09, sl: 0.03 },
  y1 = { P: 0.25, d: 0.042, fo: 0.07, sl: 0.06 };


var ca = (i) => Gi[i].slice(0, 3),
  hn = Math.PI;








var Jg = ['hazard_general', 'no_entry', 'hazard_voltage', 'berth4', 'arrow', 'hazard_flammable'],
  E3 = ['AUTHORISED PERSONNEL ONLY', 'NO PEDESTRIANS', 'HI-VIS AND HELMET', 'AUTOMATED VEHICLES', 'KEEP CLEAR'];


var b1 = (i) => Gi[i].slice(0, 3),
  wi = Math.PI;






var es = Math.PI,
  Kg = new Ve(16752680),
  LA = new Ve(16721940),
  kA = new Ve(16767392);

// Optional procedural props for harbor scenes. Their registration is local to the level.
function $a(i) {
  let e = ((i | 0) * 2654435761) | 0;
  return () => {
    e = (e + 1831565813) | 0;
    let t = Math.imul(e ^ (e >>> 15), 1 | e);
    return ((t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t), ((t ^ (t >>> 14)) >>> 0) / 4294967296);
  };
}
function h1(i, e) {
  let t = Math.sin(i * 127.1 + e * 311.7) * 43758.5453;
  return t - Math.floor(t);
}
function ri(i, e) {
  let t = Math.floor(i),
    n = Math.floor(e),
    s = i - t,
    o = e - n,
    r = s * s * (3 - 2 * s),
    a = o * o * (3 - 2 * o),
    l = h1(t, n),
    c = h1(t + 1, n),
    u = h1(t, n + 1),
    h = h1(t + 1, n + 1);
  return l + (c - l) * r + (u - l) * a + (l - c - u + h) * r * a;
}
function m3(i, e, t, n, s, o) {
  let r = 0;
  for (let a = t; a < n; a += 9) {
    let l = i[a + 3] - i[a],
      c = i[a + 4] - i[a + 1],
      u = i[a + 5] - i[a + 2],
      h = i[a + 6] - i[a],
      f = i[a + 7] - i[a + 1],
      p = i[a + 8] - i[a + 2],
      d = c * p - u * f,
      v = u * h - l * p,
      g = l * f - c * h;
    r +=
      d * ((i[a] + i[a + 3] + i[a + 6]) / 3 - s[0]) +
      v * ((i[a + 1] + i[a + 4] + i[a + 7]) / 3 - s[1]) +
      g * ((i[a + 2] + i[a + 5] + i[a + 8]) / 3 - s[2]);
  }
  if (r < 0 != !!o)
    for (let a = t; a < n; a += 9) {
      for (let c = 0; c < 3; c++) {
        let u = i[a + 3 + c];
        ((i[a + 3 + c] = i[a + 6 + c]), (i[a + 6 + c] = u));
      }
      let l = (a / 3) * 2;
      for (let c = 0; c < 2; c++) {
        let u = e[l + 2 + c];
        ((e[l + 2 + c] = e[l + 4 + c]), (e[l + 4 + c] = u));
      }
    }
}
function la(i, e, t, { closed: n = !1, center: s = null, inward: o = !1, caps: r = !1 } = {}) {
  let a = [],
    l = [],
    c = i.length,
    u = n ? c : c - 1,
    h = [0];
  for (let g = 0; g < u; g++) {
    let x = i[g],
      y = i[(g + 1) % c];
    h.push(h[g] + Math.hypot(y[0] - x[0], y[1] - x[1]));
  }
  for (let g = 0; g < e.length - 1; g++) {
    let x = e[g],
      y = e[g + 1];
    for (let b = 0; b < u; b++) {
      let m = i[b],
        A = i[(b + 1) % c],
        _ = t(m[0], m[1], x, g),
        M = t(A[0], A[1], x, g),
        E = t(A[0], A[1], y, g + 1),
        w = t(m[0], m[1], y, g + 1);
      (a.push(..._, ...M, ...E, ..._, ...E, ...w),
        l.push(h[b], x, h[b + 1], x, h[b + 1], y, h[b], x, h[b + 1], y, h[b], y));
    }
  }
  let f = a.length,
    p = null,
    d = () => {
      if (s) return s;
      if (!p) {
        p = [0, 0, 0];
        for (let x = 0; x < f; x += 3) ((p[0] += a[x]), (p[1] += a[x + 1]), (p[2] += a[x + 2]));
        let g = 3 / f;
        ((p[0] *= g), (p[1] *= g), (p[2] *= g));
      }
      return p;
    };
  if ((m3(a, l, 0, f, d(), o), r && n)) {
    let g = 0,
      x = 0;
    for (let y of i) ((g += y[0]), (x += y[1]));
    ((g /= c), (x /= c));
    for (let y of [0, e.length - 1]) {
      let b = a.length,
        m = e[y],
        A = t(g, x, m, y);
      for (let _ = 0; _ < c; _++) {
        let M = i[_],
          E = i[(_ + 1) % c];
        (a.push(...A, ...t(M[0], M[1], m, y), ...t(E[0], E[1], m, y)), l.push(g, x, M[0], M[1], E[0], E[1]));
      }
      m3(a, l, b, a.length, d(), o);
    }
  }
  let v = new nt();
  return (
    v.setAttribute('position', new et(new Float32Array(a), 3)),
    v.setAttribute('uv', new et(new Float32Array(l), 2)),
    v.computeVertexNormals(),
    v
  );
}
function CA(i, e, t, n, s) {
  let o = i % e;
  o < 0 && (o += e);
  let r = e - n - 2 * s;
  return o <= n ? 0 : o < n + s ? (-t * (o - n)) / s : o <= n + s + r ? -t : -t * (1 - (o - n - s - r) / s);
}
function Uc(i, e, t, n, s, o, r = i) {
  let a = t - s - 2 * o,
    l = [0, s, s + o, s + o + a],
    c = [i],
    u = Math.floor((i - r) / t) - 1,
    h = Math.ceil((e - r) / t) + 1;
  for (let f = u; f <= h; f++)
    for (let p of l) {
      let d = r + f * t + p;
      d > i + 1e-4 && d < e - 1e-4 && c.push(d);
    }
  return (c.push(e), c.map((f) => [f, CA(f - r, t, n, s, o)]));
}
function pr(i, e, t = 5) {
  let n = [],
    s = Math.min(i, e) / 2,
    o = i / 2 - s,
    r = e / 2 - s;
  for (let u = 0; u < 4; u++)
    for (let h = 0; h <= t; h++) {
      let f = ((u + h / t) * Math.PI) / 2;
      n.push([Math.cos(f) * s + (u === 0 || u === 3 ? o : -o), Math.sin(f) * s + (u < 2 ? r : -r)]);
    }
  let a = [],
    l = [];
  for (let u = 0; u < n.length; u++) {
    let h = n[u],
      f = n[(u + 1) % n.length];
    (a.push(0, 0, 0, h[0], h[1], 0, f[0], f[1], 0),
      l.push(0.5, 0.5, h[0] / i + 0.5, h[1] / e + 0.5, f[0] / i + 0.5, f[1] / e + 0.5));
  }
  let c = new nt();
  return (
    c.setAttribute('position', new et(new Float32Array(a), 3)),
    c.setAttribute('uv', new et(new Float32Array(l), 2)),
    c.computeVertexNormals(),
    c
  );
}
function Nc(i, e) {
  let t = new rn(i, e),
    n = t.attributes.uv;
  for (let s = 0; s < n.count; s++) n.setXY(s, n.getX(s) * i, n.getY(s) * e);
  return t;
}
function mr(i, e = 10, t = 6, n = Math.PI * 2, s = 0, o = Math.PI) {
  return new ls(i, e, t, 0, n, s, o);
}
function g1(i, e = 16) {
  return new ar(
    i.map((t) => new Ae(t[0], t[1])),
    e,
  );
}
function _o(i = 0, e = 0, t = 0, n = null) {
  return (
    n ? (f1.set(n[0], n[1], n[2]), Fc.setFromEuler(f1)) : Fc.identity(),
    d1.set(i, e, t),
    new Ye().compose(d1, Fc, p1)
  );
}
function qi(i, e, t, n) {
  return ((i.userData.size = t), (i.userData.colliders = n), (i.name = e), i);
}
function Mi(i, e, t) {
  let n = m1.get(i.mats);
  n || ((n = new Map()), m1.set(i.mats, n));
  let s = 'L|' + e + '|' + JSON.stringify(t || {});
  if (!n.has(s)) {
    let o;
    try {
      o = i.mats.label(e, t || {});
    } catch {
      o = null;
    }
    n.set(s, o && o.material ? o : { material: i.mats.get('paint_white'), aspect: Math.max(1, e.length * 0.6) });
  }
  return n.get(s);
}
function Jn(i, e) {
  let t = m1.get(i.mats);
  t || ((t = new Map()), m1.set(i.mats, t));
  let n = 'D|' + e;
  if (!t.has(n)) {
    let s;
    try {
      s = i.mats.decal(e);
    } catch {
      s = null;
    }
    t.set(n, s && s.material ? s : { material: i.mats.get('paint_white'), aspect: 1 });
  }
  return t.get(n);
}
function zA(i, e, t, n, s) {
  let o = Gi[e][0],
    r = Gi[e][1],
    a = _3[e],
    l = $a(1e3 + t * 77 + e.length * 13),
    c = new jn(i),
    u = c.M('steel_galv'),
    h = c.M('wood_pallet'),
    f = Bc / 2,
    p = o / 2,
    d = f - 0.012,
    v = -p + 0.085,
    g = p - 0.135,
    x = 0.167,
    y = r - 0.06,
    b = [],
    m = Math.round((1 + l() * 2.4) * (0.4 + s)),
    A = [
      [-p * 0.75, -p * 0.05],
      [p - 2.2, p],
    ];
  for (let $ = 0; $ < m; $++) {
    let ue = l() < 0.5 ? 1 : -1,
      me = 0,
      ee = 0;
    do ((me = (l() * 2 - 1) * (p - 0.9)), ee++);
    while (ee < 8 && A.some((B) => me > B[0] - 0.4 && me < B[1] + 0.4 && l() < 0.9));
    b.push({ side: ue, x: ue * me, y: 0.45 + l() * 1.3, r: 0.22 + l() * 0.3, depth: 0.025 + l() * 0.04 });
  }
  let _ = [],
    M = Math.round((o / 2.2) * (0.5 + s) * (0.6 + l()));
  for (let $ = 0; $ < M * 2; $++)
    _.push({ side: $ % 2 ? 1 : -1, x: (l() * 2 - 1) * (p - 0.3), w: 0.05 + l() * 0.12, k: 0.4 + l() * 0.6 });
  let E = [0.5, 0.44, 0.38],
    w = [0.62, 0.38, 0.24],
    S = t * 9.7,
    z = ($, ue, me) => {
      let ee = 1 + (ri($ * 0.9 + S, ue * 1.7 + me * 0.4) - 0.5) * 0.16 * (0.5 + s);
      ee *= 0.94 + 0.06 * ri($ * 6.1 + me * 3.3, ue * 5 + S);
      let B = [ee, ee, ee],
        P = mn(0.62, 0.02, ue) * (0.45 + 0.5 * s) * (0.75 + 0.5 * ri($ * 2.3 + me, S));
      return ((B = Ir(B, [E[0] * ee, E[1] * ee, E[2] * ee], Math.min(1, P))), B);
    };
  c.defCol.set(Jt, z);
  let H = ($, ue, me) => {
      let ee = 0;
      for (let B of b)
        if (B.side === me) {
          let P = Math.hypot($ - B.x, (ue - B.y) * 0.9) / B.r;
          if (P < 1) {
            let V = 1 - P * P;
            ee += B.depth * V * V;
          }
        }
      return ee;
    },
    O = [0.035, 0.035, 0.04];
  for (let $ of [-1, 1])
    for (let ue of [0, 1])
      for (let me of [-1, 1]) {
        let ee = $ * (p - y3 / 2),
          B = ue ? r - bf / 2 : bf / 2,
          P = me * (f - b3 / 2);
        (c.box(Jt, y3, bf, b3, ee, B, P, { r: 0.012 }),
          c.add(Jt, je(pr(0.078, 0.052, 3), ee, B, me * (f + 0.0012), [0, me > 0 ? 0 : Math.PI, 0]), O),
          c.add(Jt, je(pr(0.064, 0.05, 3), $ * (p + 0.0012), B, P, [0, ($ * Math.PI) / 2, 0]), O),
          ue && c.add(Jt, je(pr(0.124, 0.064, 3), ee, r + 0.0012, P, [-Math.PI / 2, 0, 0]), O));
      }
  for (let $ of [-1, 1])
    (c.box(Jt, 0.085, r - 2 * bf + 0.01, 0.15, -p + 0.0465, r / 2, $ * (f - 0.079), { r: 0.014 }),
      c.box(Jt, 0.14, r - 2 * bf + 0.01, 0.056, p - 0.074, r / 2, $ * (f - 0.032), { r: 0.012 }),
      c.box(Jt, o - 0.2, 0.062, 0.062, -0.02, r - 0.031, $ * (f - 0.035), { r: 0.008 }),
      c.box(Jt, o - 0.2, 0.158, 0.05, -0.02, 0.012 + 0.079, $ * (f - 0.029), { r: 0.008 }));
  if (
    (c.box(Jt, 0.062, 0.062, Bc - 0.2, -p + 0.035, r - 0.031, 0, { r: 0.008 }),
    c.box(Jt, 0.05, 0.158, Bc - 0.2, -p + 0.029, 0.091, 0, { r: 0.008 }),
    c.box(Jt, 0.13, 0.12, Bc - 0.12, p - 0.072, r - 0.06, 0, { r: 0.01 }),
    c.box(Jt, 0.13, 0.158, Bc - 0.12, p - 0.072, 0.091, 0, { r: 0.01 }),
    c.box(Jt, 0.03, 0.012, Bc - 0.4, p - 0.012, r - 0.125, 0, { r: 0.003, rot: [0, 0, -0.5] }),
    e === 'container20')
  )
    for (let $ of [-1, 1])
      for (let ue of [-1.025, 1.025]) {
        (c.add(Jt, je(cn(0.36, 0.112), ue, 0.075, $ * (f - 0.0035), [0, $ > 0 ? 0 : Math.PI, 0]), O),
          c.box(Jt, 0.46, 0.018, 0.012, ue, 0.142, $ * (f - 0.002), { r: 0.003 }));
        for (let me of [-1, 1]) c.box(Jt, 0.018, 0.13, 0.01, ue + me * 0.19, 0.078, $ * (f - 0.003), { r: 0.003 });
      }
  let q = [x, 0.44, 1.25, r - 0.5, y],
    U = Uc(v, g, Uo.P, Uo.d, Uo.fo, Uo.sl, v + 0.02);
  for (let $ of [-1, 1]) {
    let ue = la(U, q, (B, P, V) => [B, V, $ * (d + P - H(B, V, $))], { center: [0, r / 2, 0] });
    ue.computeVertexNormals();
    let me = ue.attributes.position,
      ee = new Float32Array(me.count * 3);
    for (let B = 0; B < me.count; B++) {
      let P = me.getX(B),
        V = me.getY(B),
        Y = me.getZ(B),
        L = z(P, V, Y),
        Z = d - Math.abs(Y),
        J = mn(0.008, 0.034, Z);
      L = [L[0] * (1 - 0.17 * J), L[1] * (1 - 0.18 * J), L[2] * (1 - 0.18 * J)];
      let oe = mn(r - 0.75, y, V);
      if (oe > 0) {
        for (let le of _)
          if (le.side === $) {
            let R = Math.abs(P - le.x) / le.w;
            R < 1 &&
              (L = Ir(L, [L[0] * w[0], L[1] * w[1], L[2] * w[2]], oe * oe * le.k * (1 - R * R) * (0.45 + 0.55 * s)));
          }
      }
      let fe = H(P, V, $);
      (fe > 0.004 && (L = Ir(L, [L[0] * 0.66, L[1] * 0.46, L[2] * 0.36], Math.min(0.8, fe * 22))),
        (ee[B * 3] = L[0]),
        (ee[B * 3 + 1] = L[1]),
        (ee[B * 3 + 2] = L[2]));
    }
    (ue.setAttribute('color', new et(ee, 3)), c.buckets.get(Jt).geos.push(ue));
  }
  for (let $ of [-1, 1])
    for (let ue of o > 7 ? [-1, 1] : [1]) {
      let me = $ * ue * (p - 0.62),
        ee = r - 0.165,
        B = $ * (d - 0.004);
      c.box(Jt, 0.24, 0.1, 0.03, me, ee, B, { r: 0.008 });
      for (let P = -1; P <= 1; P++)
        c.add(Jt, je(cn(0.18, 0.012), me, ee + P * 0.026, $ * (d + 0.0116), [0, $ > 0 ? 0 : Math.PI, 0]), O);
    }
  {
    let $ = Uc(-f + 0.155, f - 0.155, y1.P, y1.d, y1.fo, y1.sl, -f + 0.155 + 0.03),
      ue = la($, [x, 1.25, y], (ee, B, P) => [-(p - 0.014 + B), P, ee], { center: [0, r / 2, 0] }),
      me = -(p - 0.014);
    c.add(Jt, ue, (ee, B, P) => {
      let V = z(ee, B, P),
        Y = mn(0.008, 0.038, ee - me);
      return [V[0] * (1 - 0.17 * Y), V[1] * (1 - 0.18 * Y), V[2] * (1 - 0.18 * Y)];
    });
  }
  {
    let $ = Uc(-p + 0.07, p - 0.13, x1.P, x1.d, x1.fo, x1.sl, -p + 0.1),
      ue = r - 0.008,
      me = la(
        $,
        o > 7 ? [-(f - 0.066), f - 0.066] : [-(f - 0.066), 0, f - 0.066],
        (ee, B, P) => [ee, ue + B + (Math.abs(P) < 0.01 ? 0.006 : 0), P],
        { center: [0, r / 2, 0] },
      );
    c.add(Jt, me, (ee, B, P) => {
      let V = 0.78 + 0.3 * ri(ee * 0.8 + S, P * 1.1),
        Y = mn(0.004, 0.018, ue - B);
      return [V * (1 - 0.25 * Y), V * (1 - 0.3 * Y) * 0.97, V * (1 - 0.32 * Y) * 0.94];
    });
  }
  let T = n > 0.03,
    D = 0.172;
  if (T) {
    let $ = (ee, B, P) => {
        let Y = (0.16 + 0.62 * mn(-p, p, ee) * mn(-p, p, ee)) * (0.8 + 0.2 * mn(0.2, 1.4, B));
        return [Y, Y, Y];
      },
      ue = Uc(v, g, Uo.P, Uo.d, Uo.fo, Uo.sl, v + 0.02);
    for (let ee of [-1, 1])
      c.add(
        Jt,
        la(ue, [D, y - 0.02], (B, P, V) => [B, V, ee * (d + P - 0.004)], { center: [0, r / 2, 0], inward: !0 }),
        $,
      );
    (c.add(Jt, je(cn(g - v, 2 * d), (v + g) / 2, y - 0.03, 0, [Math.PI / 2, 0, 0]), $),
      c.add(Jt, je(cn(2 * d, y - D), v + 0.03, (D + y) / 2, 0, [0, Math.PI / 2, 0]), $));
    let me = Nc(g - v + 0.1, 2 * d - 0.02);
    (c.add(h, je(me, (v + g) / 2 + 0.05, D, 0, [-Math.PI / 2, 0, 0]), (ee) => {
      let B = 0.3 + 0.6 * mn(-p, p, ee) ** 2;
      return [B, B * 0.97, B * 0.93];
    }),
      c.box(u, 0.05, 0.006, 2 * d - 0.1, p - 0.11, D + 0.001, 0, { r: 0.002 }));
  }
  let C = 0.175,
    G = r - 0.124,
    j = G - C,
    N = f - 0.058 - 0.004,
    Q = p - 0.066,
    K = ($, ue, me) => z($, ue, me),
    ie = [];
  for (let $ of [1, -1]) {
    let ue = n * ($ > 0 ? 1 : 0.88) * bs.degToRad($ > 0 ? 112 : 100),
      me = $ * (f - 0.058);
    c.push(_o(Q, 0, me, [0, -$ * ue, 0]));
    let ee = (k) => -$ * k,
      B = (C + G) / 2;
    c.box(Jt, 0.034, j, N - 0.006, 0, B, ee(N / 2), { r: 0.008, col: K });
    let P = e === 'container40hc' ? 7 : 6,
      V = C + 0.085,
      Y = G - 0.085,
      L = (Y - V) / P,
      Z = 0.019,
      J = 0.031,
      oe = [];
    for (let k = 0; k < P; k++) {
      let ce = V + k * L;
      oe.push([ce, Z], [ce + 0.022, Z], [ce + 0.05, J], [ce + L - 0.05, J], [ce + L - 0.022, Z]);
    }
    (oe.push([Y, Z]),
      c.add(
        Jt,
        la(oe, [0.075, N - 0.085], (k, ce, ve) => [ce, k, ee(ve)], { center: [-1, B, ee(N / 2)] }),
        (k, ce, ve) => z(k, ce, ve),
      ));
    let fe = (k) => V + (k + 0.5) * L,
      le = [0.05, 0.05, 0.05];
    (c.box(Jt, 0.022, j + 0.012, 0.018, 0.004, B, ee(N + 0.001), { r: 0, col: le }),
      c.box(Jt, 0.022, 0.016, N, 0.004, G + 0.004, ee(N / 2), { r: 0, col: le }),
      c.box(Jt, 0.022, 0.016, N, 0.004, C - 0.004, ee(N / 2), { r: 0, col: le }));
    let R = e === 'container40hc' ? 5 : 4;
    for (let k = 0; k < R; k++) {
      let ce = C + 0.16 + (k * (j - 0.32)) / (R - 1);
      (c.box(Jt, 0.012, 0.062, 0.15, 0.021, ce, ee(0.085), { r: 0 }),
        c.cyl(u, 0.013, 0.013, 0.086, 0.026, ce, ee(-0.002), { seg: 6, open: !0 }));
    }
    for (let k of [0.31, 0.83]) {
      c.cyl(u, 0.0155, 0.0155, j + 0.2, 0.052, B, ee(k), { seg: 7, open: !0 });
      for (let Te of [-1, 1])
        (c.add(u, je($e(0.03, 0.045, 0.085), 0.052 - 0.004, B + Te * (j / 2 + 0.065), ee(k))),
          c.box(Jt, 0.03, 0.05, 0.075, 0.052 - 0.012, B + Te * (j / 2 - 0.035), ee(k), { r: 0 }));
      for (let Te of [C + j * 0.3, C + j * 0.72]) c.box(Jt, 0.026, 0.04, 0.07, 0.052 - 0.012, Te, ee(k), { r: 0 });
      let ve = 1.02 + (k > 0.5 ? 0 : 0.13),
        _e = k > 0.5 ? -1 : 1;
      (c.box(u, 0.02, 0.05, 0.05, 0.052 + 0.008, ve, ee(k), { r: 0 }),
        c.box(u, 0.011, 0.032, 0.36, 0.052 + 0.016, ve, ee(k + _e * 0.19), { r: 0.004 }),
        c.box(Jt, 0.03, 0.07, 0.05, 0.052 - 0.008, ve, ee(k + _e * 0.33), { r: 0 }),
        c.box(u, 0.012, 0.085, 0.012, 0.052 + 0.012, ve + 0.005, ee(k + _e * 0.33), { r: 0 }));
    }
    let I = 0.031 + 0.0025,
      se = [0, Math.PI / 2, 0],
      ae = (k, ce, ve, _e, Te) => {
        let Pe = ce * k.aspect;
        (Te && Pe > Te && ((ce *= Te / Pe), (Pe = Te)), c.add(k.material, je(cn(Pe, ce), I, ve, ee(_e), se), null, !0));
      };
    if ($ < 0) {
      (ae(
        Mi(i, v1[t % v1.length], { color: 'white', font: 'stencil', distress: 0.3 }),
        0.115,
        fe(P - 1),
        N / 2,
        N - 0.24,
      ),
        ae(Mi(i, a.type, { color: 'white', font: 'stencil', distress: 0.3 }), 0.1, fe(P - 2), N / 2 + 0.2, 0.4));
      let k = { color: 'white', font: 'sans', distress: 0.2 };
      (ae(Mi(i, 'MAX GROSS ' + a.gross + ' KG', k), 0.052, fe(P - 3) + 0.062, N / 2 - 0.01, 0.44),
        ae(Mi(i, 'TARE ' + a.tare + ' KG   NET ' + a.net + ' KG', k), 0.045, fe(P - 3), N / 2 - 0.01, 0.44),
        ae(Mi(i, 'CU.CAP. ' + a.cu + ' CU.M', k), 0.045, fe(P - 3) - 0.062, N / 2 - 0.01, 0.44));
    } else
      (ae(Jn(i, v3[t % 4]), 0.2, fe(P - 1), N / 2, N - 0.36),
        ae(Jn(i, 'csc_plate'), 0.17, fe(1), N / 2 + 0.05, 0.36),
        e === 'container40hc' && ae(Jn(i, 'caution_stripes'), 0.1, G - 0.04, N / 2, N - 0.1));
    if ((c.pop(), T))
      for (let k = 0; k < 3; k++) {
        let ce = (N * k) / 3,
          ve = (N * (k + 1)) / 3,
          _e = [Q + Math.sin(ue) * ce, me - $ * Math.cos(ue) * ce],
          Te = [Q + Math.sin(ue) * ve, me - $ * Math.cos(ue) * ve];
        ie.push({
          min: [Math.min(_e[0], Te[0]) - 0.03, C, Math.min(_e[1], Te[1]) - 0.03],
          max: [Math.max(_e[0], Te[0]) + 0.03, G, Math.max(_e[1], Te[1]) + 0.03],
          surface: 'metal',
        });
      }
  }
  for (let $ of [1, -1])
    for (let ue of [0.31, 0.83])
      for (let me of [-1, 1]) {
        let ee = $ * (f - 0.058) - $ * ue;
        c.add(Jt, je($e(0.035, 0.05, 0.11), p - 0.03, me > 0 ? r - 0.07 : 0.115, ee));
      }
  let F = ($, ue, me, ee, B, P) => {
      let V = B * $.aspect;
      P && V > P && ((B *= P / V), (V = P));
      let Y = me - V / 2,
        L = me + V / 2,
        Z = ue > 0 ? Y : -L,
        J = ue > 0 ? L : -Y,
        oe = Uc(Math.max(v, Z), Math.min(g, J), Uo.P, Uo.d, Uo.fo, Uo.sl, v + 0.02),
        fe = ee - B / 2,
        le = ee + B / 2,
        R = la(oe, [fe, le], (ae, k, ce) => [ae, ce, ue * (d + k + 0.003 - H(ae, ce, ue))], { center: [0, r / 2, 0] }),
        I = R.attributes.position,
        se = R.attributes.uv;
      for (let ae = 0; ae < I.count; ae++) {
        let k = (I.getX(ae) - Z) / (J - Z);
        se.setXY(ae, ue > 0 ? k : 1 - k, (I.getY(ae) - fe) / B);
      }
      return (c.add($.material, R, null, !0), V);
    },
    X = Mi(i, v1[t % v1.length], { color: 'white', font: 'stencil', distress: 0.3 }),
    ne = Mi(i, a.type, { color: 'white', font: 'stencil', distress: 0.3 }),
    re = Jn(i, v3[t % 4]);
  for (let $ of [-1, 1]) {
    let ue = Math.min(r * 0.4, 1.05),
      me = Math.min(ue * re.aspect, e === 'container20' ? 2.2 : 3.4);
    F(re, $, e === 'container20' ? -0.75 : -p * 0.42, r * 0.52, me / re.aspect, me);
    let ee = Math.min(0.14 * X.aspect, 1.9);
    F(X, $, p - 0.3 - ee / 2, r - 0.32, 0.14, 1.9);
    let B = Math.min(0.11 * ne.aspect, 0.6);
    F(ne, $, p - 0.3 - B / 2, r - 0.52, 0.11, 0.6);
    let P = Math.round((1 + l() * 2) * (0.4 + s) * (o > 7 ? 1.6 : 1));
    for (let V = 0; V < P; V++) {
      let Y = Jn(i, l() < 0.6 ? 'rust_run' : 'grime_streak'),
        L = 0.5 + l() * 0.7,
        Z = Math.min(0.5, Math.max(0.16, L * Y.aspect));
      F({ material: Y.material, aspect: Z / L }, $, (l() * 2 - 1) * (p - 0.6), y - L / 2 - 0.005, L);
    }
  }
  return (
    T
      ? ie.push(
          { min: [-p, 0, -f], max: [p, D, f], surface: 'wood' },
          { min: [-p, r - 0.09, -f], max: [p, r, f], surface: 'metal' },
          { min: [-p, 0, -f], max: [p, r, -f + 0.07], surface: 'metal' },
          { min: [-p, 0, f - 0.07], max: [p, r, f], surface: 'metal' },
          { min: [-p, 0, -f], max: [-p + 0.07, r, f], surface: 'metal' },
        )
      : ie.push({ min: [-p, 0, -f], max: [p, r, f], surface: 'metal' }),
    { parts: c.parts(), colliders: ie }
  );
}
function M3(i, e, t = {}) {
  let n = _3[e],
    s = t.seed === void 0 ? 0 : Math.abs(Math.floor(t.seed)),
    o = s % IA,
    r = Math.round(bs.clamp(t.doors || 0, 0, 1) * 10) / 10,
    a = Math.round(bs.clamp(t.wear === void 0 ? 0.5 : t.wear, 0, 1) * 2) / 2,
    l = e + '|' + o + '|' + r + '|' + a,
    c = x3.get(i.mats);
  (c || ((c = new Map()), x3.set(i.mats, c)), c.has(l) || c.set(l, zA(i, e, o, r, a)));
  let u = c.get(l),
    h = t.color;
  jg.includes(h) || (h = t.seed === void 0 ? n.def : jg[(s * 7 + 3) % jg.length]);
  let f = Zg(u.parts, new Map([[Jt, i.mats.get('paint_' + h, { vertexColors: !0 })]])),
    p = Gi[e];
  return (
    (f.userData.color = h),
    (f.userData.doors = r),
    qi(
      f,
      e,
      [p[0], p[1], p[2]],
      u.colliders.map((d) => ({ min: d.min.slice(), max: d.max.slice(), surface: d.surface })),
    )
  );
}
function S3(i, e = {}) {
  let t = new jn(i),
    n = e.seed | 0,
    s = $a(n + 11),
    o = n * 3.7,
    r = t.M('concrete', { vertexColors: !0 }),
    a = [
      [-0.3, 0],
      [0.3, 0],
      [0.3, 0.076],
      [0.127, 0.33],
      [0.1, 0.57],
      [0.077, 0.79],
      [0.06, 0.81],
      [-0.06, 0.81],
      [-0.077, 0.79],
      [-0.1, 0.57],
      [-0.127, 0.33],
      [-0.3, 0.076],
    ],
    l = [-1.5, -1.47];
  for (let f = -1.25; f <= 1.26; f += 0.25) l.push(f);
  l.push(1.47, 1.5);
  let c = [];
  for (let f = 0; f < 7; f++) c.push([(s() * 2 - 1) * 1.5, s() * 0.8, 0.08 + s() * 0.14, s() < 0.5 ? 1 : -1]);
  let u = la(
    a,
    l,
    (f, p, d) => {
      let v = Math.abs(d) > 1.49 ? 1 : 0;
      return [d, p - v * 0.022 * (p / 0.81), f * (1 - v * 0.09)];
    },
    { closed: !0, caps: !0 },
  );
  t.add(r, u, (f, p, d) => {
    let v = 0.86 + 0.2 * ri(f * 1.3 + o, p * 3 + d * 2) + 0.08 * ri(f * 7, p * 9 + o),
      g = [v, v * 0.99, v * 0.97];
    g = Ir(g, [v * 0.5, v * 0.48, v * 0.44], mn(0.3, 0, p) * 0.8);
    let x = mn(0.55, 0.8, ri(f * 4.5 + o, 3.3)) * mn(0.25, 0.8, p);
    g = Ir(g, [v * 0.62, v * 0.6, v * 0.56], x * 0.6);
    let y = mn(0.6, 0.85, ri(f * 2.1 + o * 2, d * 3)) * mn(0.2, 0.33, p) * mn(0.62, 0.4, p);
    g = Ir(g, [0.22, 0.22, 0.22], y * 0.65);
    for (let b of c)
      if (Math.sign(d || 1) === b[3]) {
        let m = Math.hypot(f - b[0], p - b[1]) / b[2];
        m < 1 && (g = Ir(g, [1.12, 1.1, 1.05], (1 - m) * 0.7));
      }
    return (Math.abs(f) > 1.4 && (g = Ir(g, [1.08, 1.06, 1.02], 0.4 * ri(p * 9, d * 9 + o))), g);
  });
  let h = [0.05, 0.05, 0.05];
  for (let f of [-1, 1])
    for (let p of [-0.85, 0.85])
      (t.add(r, je(cn(0.3, 0.058), p, 0.03, f * 0.3008, [0, f > 0 ? 0 : hn, 0]), h),
        t.box(r, 0.34, 0.012, 0.012, p, 0.064, f * 0.3, { r: 0.003, col: [0.7, 0.7, 0.68] }));
  for (let f of [-0.9, 0.9])
    t.tube(
      t.M('steel_rust'),
      [
        [f - 0.05, 0.8, 0],
        [f - 0.04, 0.85, 0],
        [f + 0.04, 0.85, 0],
        [f + 0.05, 0.8, 0],
      ],
      0.008,
      { seg: 5 },
    );
  if (e.stripe) {
    let f = t.M('hazard_stripes');
    t.add(f, je(Nc(2.9, 0.118), 0, 0.8125, 0, [-hn / 2, 0, 0]));
    for (let p of [-1, 1]) t.add(f, je(Nc(2.9, 0.2), 0, 0.68, p * 0.0905, [p > 0 ? -0.108 : 0.108, p > 0 ? 0 : hn, 0]));
  }
  return qi(t.group(), 'jersey_barrier', ca('jersey_barrier'), [
    { min: [-1.5, 0, -0.3], max: [1.5, 0.33, 0.3], surface: 'concrete' },
    { min: [-1.5, 0.33, -0.13], max: [1.5, 0.81, 0.13], surface: 'concrete' },
  ]);
}
function w3(i, e, t, n, s, o, r, a, l) {
  (i.push(_o(s, o, r, [0, a, 0])),
    i.push(_o(0, 0, 0, [0, 0, l])),
    i.box(t, 0.1, 0.34, 0.46, 0.09, 0, 0, { r: 0.014 }),
    i.add(n, je(cn(0.4, 0.28), 0.1415, 0, 0, [0, hn / 2, 0]), null, !0),
    i.box(t, 0.012, 0.018, 0.47, 0.146, 0.156, 0, { r: 0 }),
    i.box(t, 0.012, 0.018, 0.47, 0.146, -0.156, 0, { r: 0 }),
    i.box(t, 0.012, 0.33, 0.018, 0.146, 0, 0.222, { r: 0 }),
    i.box(t, 0.012, 0.33, 0.018, 0.146, 0, -0.222, { r: 0 }),
    i.box(t, 0.09, 0.008, 0.48, 0.17, 0.175, 0, { r: 0, rot: [0, 0, -0.12] }));
  for (let c = -3; c <= 3; c++) i.add(t, je($e(0.045, 0.3, 0.008), 0.02, 0, c * 0.062));
  (i.pop(), i.box(e, 0.03, 0.05, 0.56, 0.02, -0.02, 0, { r: 0.004 }));
  for (let c of [-1, 1]) i.box(e, 0.1, 0.05, 0.012, 0.05, -0.02, c * 0.275, { r: 0, rot: [0, 0, l * 0.5] });
  i.pop();
}
function T3(i, e = {}) {
  let t = new jn(i),
    n = t.M('steel_galv'),
    s = t.M('concrete', { vertexColors: !0 }),
    o = t.M('steel_dark'),
    r = i.mats.emissive(16769981, e.on === !1 ? 0.02 : 8);
  (t.box(s, 0.8, 0.32, 0.8, 0, 0.16, 0, {
    r: 0.03,
    col: (x, y, b) => {
      let m = 0.62 + 0.36 * mn(0, 0.3, y) + 0.1 * ri(x * 5, b * 5);
      return [m, m, m * 0.97];
    },
  }),
    t.box(n, 0.5, 0.03, 0.5, 0, 0.335, 0, { r: 0.006 }));
  for (let x = 0; x < 8; x++) {
    let y = ((x + 0.5) * hn) / 4,
      b = Math.cos(y) * 0.215,
      m = Math.sin(y) * 0.215;
    (t.cyl(n, 0.014, 0.014, 0.1, b, 0.38, m, { seg: 6 }),
      t.cyl(n, 0.027, 0.027, 0.024, b, 0.362, m, { seg: 6, flat: !0 }));
  }
  let a = 0.35,
    l = 13.3,
    c = 0.168,
    u = 0.07,
    h = (x) => c + ((u - c) * (x - a)) / (l - a),
    f = [
      [a, 4.75, 0],
      [4.6, 9.15, 0.007],
      [9, l, 0.014],
    ];
  for (let [x, y, b] of f)
    t.cyl(n, h(y) + b, h(x) + b, y - x, 0, (x + y) / 2, 0, { seg: 8, flat: !0, open: !0, rot: [0, hn / 8, 0] });
  for (let x = 0; x < 4; x++) {
    let y = (x * hn) / 2;
    t.box(n, 0.012, 0.2, 0.12, Math.cos(y) * 0.2, 0.45, -Math.sin(y) * 0.2, { r: 0, rot: [0, y + hn / 2, 0] });
  }
  (t.cyl(n, 0.2, 0.2, 0.02, 0, 0.36, 0, { seg: 8, rot: [0, hn / 8, 0] }),
    t.cyl(n, 0.09, 0.09, 0.03, 0, l, 0, { seg: 8, rot: [0, hn / 8, 0] }));
  let p = h(1.05) * 0.924;
  (t.box(n, 0.13, 0.52, 0.012, 0, 1.05, p + 0.005, { r: 0.004 }),
    t.box(o, 0.03, 0.045, 0.012, 0.04, 1.05, p + 0.013, { r: 0.003 }),
    t.decal(Jn(i, 'hazard_voltage'), 0.09, -0.01, 1.2, p + 0.0125, null),
    t.tube(
      o,
      [
        [-0.3, 0.3, 0.28],
        [-0.3, 0.52, 0.28],
        [-0.24, 0.72, 0.2],
        [-0.1, 0.8, 0.1],
      ],
      0.024,
      { seg: 6 },
    ),
    t.cyl(o, 0.034, 0.034, 0.03, -0.3, 0.335, 0.28, { seg: 8 }),
    t.bar(n, [0.1, 3, -0.13], [0.42, 3, -0.13], 0.012),
    t.bar(n, [0.1, 3, 0.13], [0.42, 3, 0.13], 0.012),
    t.bar(n, [0.42, 3, -0.16], [0.42, 3, 0.16], 0.012, { caps: !0 }),
    t.bar(n, [0.42, 3, -0.13], [0.42, 3.09, -0.13], 0.012, { caps: !0 }),
    t.bar(n, [0.42, 3, 0.13], [0.42, 3.09, 0.13], 0.012, { caps: !0 }),
    t.cyl(n, h(3) + 0.012, h(3) + 0.012, 0.05, 0, 3, 0, { seg: 8, rot: [0, hn / 8, 0] }));
  let d = 0;
  for (let x = 3.45; x < 12.9; x += 0.38, d++) {
    let y = d % 2 ? 1 : -1;
    t.bar(n, [0, x, y * h(x) * 0.8], [0, x, y * (h(x) + 0.15)], 0.009, { seg: 5, caps: !0 });
  }
  let v = l + 0.12;
  (t.box(n, 0.1, 0.1, 1.9, 0, v, 0, { r: 0.012 }),
    t.box(n, 0.5, 0.07, 0.07, 0, v + 0.085, 0.55, { r: 0.01 }),
    t.box(n, 0.5, 0.07, 0.07, 0, v + 0.085, -0.55, { r: 0.01 }),
    t.beam(n, [0, l - 0.5, 0.08], [0, v - 0.03, 0.7], 0.04, 0.04),
    t.beam(n, [0, l - 0.5, -0.08], [0, v - 0.03, -0.7], 0.04, 0.04));
  for (let x of [-0.55, 0.55])
    (w3(t, n, o, r, 0.22, v - 0.14, x, 0, -0.62), w3(t, n, o, r, -0.22, v - 0.14, x, hn, -0.62));
  (t.box(o, 0.16, 0.2, 0.12, 0, l - 0.25, -0.14, { r: 0.01 }),
    t.bar(n, [0, v, 0], [0, 14, 0], 0.012, { r2: 0.003, seg: 5, caps: !0 }));
  let g = t.group();
  g.userData.lamps = [];
  for (let x of [-0.55, 0.55])
    for (let y of [-1, 1])
      g.userData.lamps.push({ pos: [y * 0.34, v - 0.22, x], dir: [y * 0.81, -0.58, 0], color: 16769981 });
  return qi(g, 'light_mast', ca('light_mast'), [
    { min: [-0.4, 0, -0.4], max: [0.4, 0.32, 0.4], surface: 'concrete' },
    { min: [-0.17, 0.32, -0.17], max: [0.17, 14, 0.17], surface: 'metal' },
  ]);
}
function A3(i, e = {}) {
  let t = new jn(i),
    n = $a((e.seed | 0) + 5),
    s = t.M('steel_galv'),
    o = t.M('concrete', { vertexColors: !0 }),
    r = t.M('chainlink', { doubleSide: !0 }),
    a = e.posts || 'both',
    l = e.lean === 1 ? 1 : -1,
    c = a === 'both' ? [-1.5, 1.5] : a === 'left' ? [-1.5] : a === 'right' ? [1.5] : [];
  for (let p of c) {
    (t.box(o, 0.32, 0.09, 0.32, p, 0.035, 0, {
      r: 0.02,
      col: (d, v) => {
        let g = 0.6 + 0.4 * mn(0, 0.08, v);
        return [g, g, g];
      },
    }),
      t.cyl(s, 0.03, 0.03, 2.02, p, 1.05, 0, { seg: 8, open: !0 }),
      t.cyl(s, 0.05, 0.05, 0.012, p, 0.086, 0, { seg: 8 }),
      t.bar(s, [p, 2.02, 0], [p, 2.4 - 0.02, l * 0.36], 0.019, { seg: 6, caps: !0 }),
      t.cyl(s, 0.034, 0.034, 0.05, p, 2.03, 0, { seg: 8 }));
    for (let d of [0.2, 1.05, 1.9]) t.cyl(s, 0.034, 0.034, 0.03, p, d, 0, { seg: 8, open: !0 });
  }
  t.bar(s, [-1.5, 2, 0.036], [1.5, 2, 0.036], 0.021, { seg: 7 });
  for (let p of [0.09, 1.02]) t.bar(s, [-1.5, p, 0.012], [1.5, p, 0.012], 0.0035, { seg: 4 });
  (t.box(s, 0.008, 1.9, 0.02, -1.462, 1.03, 0.012, { r: 0 }), t.box(s, 0.008, 1.9, 0.02, 1.462, 1.03, 0.012, { r: 0 }));
  let u = new rn(2.92, 1.93, 6, 3),
    h = u.attributes.position,
    f = u.attributes.uv;
  for (let p = 0; p < h.count; p++) {
    let d = h.getX(p),
      v = h.getY(p);
    (f.setXY(p, d + 1.5, v + 1),
      h.setZ(p, 0.012 + 0.02 * (ri(d * 1.3 + (e.seed | 0), v * 1.5) - 0.5) * (1 - Math.abs(d) / 1.46)));
  }
  (u.computeVertexNormals(), t.add(r, je(u, 0, 1.025, 0)));
  for (let p = 0; p < 3; p++) {
    let d = 0.3 + p * 0.33,
      v = 2.02 + d * 0.36,
      g = l * d * 0.36;
    t.bar(s, [-1.5, v, g], [1.5, v, g], 0.0032, { seg: 4 });
    for (let x = -1.42 + (p % 2) * 0.09; x < 1.45; x += 0.18)
      t.add(s, je($e(0.004, 0.032, 0.004), x, v, g, [n() * 3, 0, 0.8 + n()]));
  }
  for (let p = 0; p < 5; p++) t.add(s, je($e(0.012, 0.012, 0.03), -1.2 + p * 0.6, 2, 0.02));
  return qi(t.group(), 'fence_panel', ca('fence_panel'), [
    { min: [-1.5, 0, -0.04], max: [1.5, 2.4, 0.04], surface: 'metal' },
  ]);
}
function R3(i, e = {}) {
  let t = new jn(i),
    n = e.seed | 0,
    s = n * 1.3,
    o = 2.6,
    r = 2.2,
    a = o / 2,
    l = r / 2,
    c = t.M('paint_' + (['white', 'grey', 'teal'].includes(e.color) ? e.color : 'white'), { vertexColors: !0 }),
    u = t.M('steel_dark'),
    h = t.M('steel_galv'),
    f = t.M('glass', { doubleSide: !0 }),
    p = t.M('wood_dark'),
    d = t.M('polymer_black'),
    v = (H, O, q) => {
      let U = (0.9 + 0.14 * ri(H * 2 + s, O * 2 + q)) * (0.6 + 0.4 * mn(0.1, 0.7, O)) * (1 - 0.25 * mn(2.25, 2.45, O));
      return [U, U * 0.985, U * 0.96];
    };
  t.defCol.set(c, v);
  let g = 0.12,
    x = 1,
    y = 2.08,
    b = 2.42;
  t.box(u, o, 0.12, r, 0, 0.06, 0, { r: 0.015 });
  for (let H of [-0.7, 0.7]) t.box(u, o + 0.06, 0.06, 0.1, 0, 0.03, H, { r: 0.01 });
  for (let H of [-1, 1])
    for (let O of [-1, 1]) t.box(c, 0.09, b - g, 0.09, H * (a - 0.045), (b + g) / 2, O * (l - 0.045), { r: 0.012 });
  let m = 0.3,
    A = 1.12,
    _ = (H, O) => {
      let q = O > 0 ? [[-a + 0.09, m - 0.04]] : [[-a + 0.09, a - 0.09]];
      for (let [U, T] of q) {
        (t.box(c, T - U, x - g, 0.05, (U + T) / 2, (x + g) / 2, H, { r: 0.006 }),
          t.box(c, T - U, 0.05, 0.075, (U + T) / 2, x + 0.01, H + O * 0.005, { r: 0.008 }),
          t.box(f, T - U, y - x - 0.03, 0.008, (U + T) / 2, (x + y) / 2 + 0.01, H, { r: 0 }));
        let D = T - U > 1.6 ? 2 : 1;
        for (let C = 1; C <= D; C++)
          t.box(c, 0.04, y - x, 0.05, U + ((T - U) * C) / (D + 1), (x + y) / 2, H, { r: 0.006 });
        for (let C = 1; C < 3; C++)
          t.box(c, 0.006, x - g - 0.04, 0.056, U + ((T - U) * C) / 3, (x + g) / 2, H, { r: 0 });
      }
      t.box(c, o - 0.18, b - y, 0.05, 0, (b + y) / 2, H, { r: 0.006 });
    };
  (_(l - 0.03, 1), _(-l + 0.03, -1));
  for (let H of [-1, 1]) {
    let O = H * (a - 0.03);
    (t.box(c, 0.05, x - g, r - 0.18, O, (x + g) / 2, 0, { r: 0.006 }),
      t.box(c, 0.075, 0.05, r - 0.18, O + H * 0.005, x + 0.01, 0, { r: 0.008 }),
      t.box(f, 0.008, y - x - 0.03, r - 0.18, O, (x + y) / 2 + 0.01, 0, { r: 0 }),
      t.box(c, 0.05, y - x, 0.04, O, (x + y) / 2, 0, { r: 0.006 }),
      t.box(c, 0.05, b - y, r - 0.18, O, (b + y) / 2, 0, { r: 0.006 }));
  }
  let M = l - 0.03;
  (t.box(c, 0.05, y - g, 0.07, m - 0.015, (y + g) / 2, M, { r: 0.006 }),
    t.box(c, 0.05, y - g, 0.07, A + 0.015, (y + g) / 2, M, { r: 0.006 }),
    t.box(c, a - 0.09 - A - 0.04, y - g, 0.05, (a - 0.09 + A + 0.04) / 2, (y + g) / 2, M, { r: 0.006 }));
  let E = A - m - 0.02,
    w = (m + A) / 2;
  (t.box(c, E, x - g - 0.01, 0.04, w, (x + g) / 2, M + 0.005, { r: 0.006 }),
    t.box(c, E, 0.07, 0.04, w, y - 0.04, M + 0.005, { r: 0.006 }));
  for (let H of [-1, 1]) t.box(c, 0.07, y - x, 0.04, w + H * (E / 2 - 0.035), (x + y) / 2, M + 0.005, { r: 0.006 });
  (t.box(f, E - 0.12, y - x - 0.08, 0.008, w, (x + y) / 2 - 0.02, M + 0.005, { r: 0 }),
    t.box(h, E - 0.06, 0.22, 0.004, w, g + 0.14, M + 0.027, { r: 0 }),
    t.box(h, 0.03, 0.14, 0.02, m + 0.09, 1.05, M + 0.035, { r: 0.004 }),
    t.bar(h, [m + 0.09, 1, M + 0.06], [m + 0.2, 1, M + 0.06], 0.009, { caps: !0 }));
  for (let H of [0.4, 1.75]) t.cyl(h, 0.012, 0.012, 0.1, A + 0.002, H, M + 0.03, { seg: 6 });
  (t.box(u, 0.9, 0.03, 0.3, w, 0.105, l + 0.15, { r: 0.006 }),
    t.box(c, o + 0.36, 0.1, r + 0.4, 0, b + 0.05, 0, {
      r: 0.02,
      col: (H, O, q) => {
        let U = 0.72 + 0.2 * ri(H * 1.5, q * 1.5 + s);
        return [U, U, U * 0.97];
      },
    }),
    t.box(u, o + 0.3, 0.03, r + 0.34, 0, b + 0.112, 0, { r: 0.01 }));
  for (let H of [-1, 1]) t.box(h, o + 0.36, 0.06, 0.08, 0, b - 0.005, H * (l + 0.2 + 0.03), { r: 0.012 });
  t.tube(
    h,
    [
      [-a - 0.16, b - 0.03, l + 0.23],
      [-a - 0.1, b - 0.2, l + 0.1],
      [-a - 0.03, b - 0.4, l + 0.03],
      [-a - 0.03, 0.2, l + 0.03],
      [-a - 0.1, 0.06, l + 0.1],
    ],
    0.03,
    { seg: 6, tension: 0.2 },
  );
  let S = -a - 0.17;
  (t.box(c, 0.3, 0.52, 0.78, S, 0.62, -0.25, { r: 0.02 }),
    t.add(c, je(pr(0.44, 0.44, 6), S - 0.151, 0.62, -0.14, [0, -hn / 2, 0]), [0.06, 0.06, 0.06]));
  for (let H = -3; H <= 3; H++)
    t.add(u, je($e(0.006, 0.008, Math.sqrt(0.22 * 0.22 - (H * 0.06) ** 2) * 2), S - 0.154, 0.62 + H * 0.06, -0.14));
  t.cyl(u, 0.05, 0.05, 0.012, S - 0.156, 0.62, -0.14, { seg: 8, rot: [0, 0, hn / 2] });
  for (let H of [-0.55, 0.05]) t.beam(u, [-a, 0.32, H], [S - 0.1, 0.34, H], 0.03, 0.03, { r: 0 });
  (t.tube(
    t.M('rubber'),
    [
      [S + 0.05, 0.86, 0.14],
      [S + 0.06, 1, 0.2],
      [-a - 0.02, 1.25, 0.24],
      [-a - 0.02, 2.2, 0.24],
    ],
    0.014,
    { seg: 5 },
  ),
    t.add(t.M('floor_epoxy'), je(Nc(o - 0.1, r - 0.1), 0, 0.122, 0, [-hn / 2, 0, 0])),
    t.box(p, 0.6, 0.04, r - 0.3, -a + 0.4, 0.76, 0, { r: 0.008 }));
  for (let H of [-0.85, 0.85]) t.box(u, 0.5, 0.64, 0.03, -a + 0.4, 0.44, H, { r: 0.005 });
  (t.box(d, 0.05, 0.32, 0.5, -a + 0.3, 1.02, -0.3, { r: 0.01, rot: [0, 0.25, 0] }),
    t.add(
      i.mats.emissive(9418984, 1.6),
      je(cn(0.45, 0.27), -a + 0.3 + 0.027, 1.02, -0.3 - 0.007, [0, hn / 2 + 0.25, 0]),
      null,
      !0,
    ),
    t.box(d, 0.05, 0.1, 0.06, -a + 0.28, 0.83, -0.3, { r: 0.008 }),
    t.box(d, 0.18, 0.015, 0.22, -a + 0.28, 0.787, -0.3, { r: 0.004 }),
    t.box(d, 0.14, 0.02, 0.42, -a + 0.52, 0.79, -0.25, { r: 0.004 }),
    t.box(d, 0.46, 0.07, 0.46, -a + 1, 0.5, -0.2, { r: 0.02, rot: [0, 0.3, 0] }),
    t.box(d, 0.07, 0.55, 0.42, -a + 1.22, 0.86, -0.13, { r: 0.02, rot: [0, 0.3, -0.12] }),
    t.cyl(u, 0.025, 0.025, 0.36, -a + 1, 0.3, -0.2, { seg: 6 }));
  for (let H = 0; H < 5; H++) {
    let O = H * hn * 0.4;
    t.beam(u, [-a + 1, 0.16, -0.2], [-a + 1 + Math.cos(O) * 0.26, 0.14, -0.2 + Math.sin(O) * 0.26], 0.03, 0.025, {
      r: 0,
    });
  }
  (t.box(u, 0.2, 0.07, 0.1, w, y + 0.19, l + 0.03, { r: 0.012 }),
    t.add(
      i.mats.emissive(16767398, e.on === !1 ? 0.02 : 5),
      je(cn(0.17, 0.05), w, y + 0.152, l + 0.035, [hn / 2, 0, 0]),
      null,
      !0,
    ),
    t.decal(
      Mi(i, 'GATE CONTROL', { color: 'black', font: 'stencil', distress: 0.2 }),
      0.1,
      -0.45,
      (b + y) / 2,
      l - 0.003,
      null,
      0.9,
    ),
    t.decal(Jn(i, 'berth4'), 0.34, a - 0.003, 0.56, 0.3, [0, hn / 2, 0]),
    t.decal(Jn(i, 'no_entry'), 0.2, w, 0.72, M + 0.0265, null),
    t.decal(Jn(i, 'grime_streak'), 0.7, -0.6, 0.55, l - 0.003, null, 0.3),
    t.decal(Jn(i, 'rust_run'), 0.6, -a + 0.003 - 0, 0.6, 0.55, [0, -hn / 2, 0], 0.25));
  let z = t.group();
  return (
    (z.userData.lamps = [{ pos: [w, y + 0.14, l + 0.04], dir: [0, -1, 0.2], color: 16767398 }]),
    qi(z, 'guard_booth', ca('guard_booth'), [{ min: [-a, 0, -l], max: [a, 2.54, l], surface: 'metal' }])
  );
}
function C3(i, e = {}) {
  let t = new jn(i),
    n = bs.clamp(e.open || 0, 0, 1),
    s = t.M('paint_orange', { vertexColors: !0 }),
    o = t.M('paint_white'),
    r = t.M('paint_red'),
    a = t.M('steel_dark'),
    l = t.M('steel_galv'),
    c = t.M('paint_yellow'),
    u = -2.5 + 0.19,
    h = 0.92;
  (t.box(t.M('concrete'), 0.5, 0.06, 0.46, u, 0.03, 0, { r: 0.015 }),
    t.box(s, 0.36, 1, 0.3, u, 0.56, 0, {
      r: 0.02,
      col: (y, b) => {
        let m = 0.6 + 0.4 * mn(0.05, 0.5, b);
        return [m, m, m];
      },
    }),
    t.box(a, 0.4, 0.04, 0.34, u, 1.075, 0, { r: 0.012 }),
    t.box(s, 0.3, 0.6, 0.012, u, 0.5, 0.151, { r: 0.004, col: [0.9, 0.9, 0.9] }),
    t.cyl(l, 0.012, 0.012, 0.016, u + 0.1, 0.5, 0.16, { seg: 6, rot: [hn / 2, 0, 0] }),
    t.decal(Jn(i, 'hazard_general'), 0.14, u, 0.9, 0.153, null),
    t.decal(Jn(i, 'caution_stripes'), 0.08, u, 0.12, 0.153, null, 0.34),
    t.cyl(a, 0.03, 0.03, 0.05, u, 1.12, 0, { seg: 8 }),
    t.add(i.mats.emissive(16734750, 2.2), je(ot(0.026, 0.026, 0.045, 8), u, 1.165, 0), null, !0),
    t.push(_o(u, h, 0, [0, 0, n * 1.48])),
    t.cyl(a, 0.075, 0.075, 0.36, 0, 0, 0, { seg: 10, rot: [hn / 2, 0, 0] }));
  for (let y of [-1, 1]) t.box(a, 0.62, 0.11, 0.012, 0.05, 0, y * 0.175, { r: 0.004 });
  t.box(a, 0.3, 0.16, 0.3, -0.33, -0.02, 0, { r: 0.02 });
  let f = 4.62,
    p = 0.12,
    d = 9,
    v = f / d;
  for (let y = 0; y < d; y++)
    t.box(y % 2 ? o : r, v + 0.001, 0.1 - y * 0.003, 0.05, p + v * (y + 0.5), 0, 0, { r: 0.008 });
  (t.box(a, 0.03, 0.11, 0.06, p + f + 0.012, 0, 0, { r: 0.008 }),
    t.add(i.mats.emissive(16722450, 1.5), je($e(0.05, 0.03, 0.054), p + f - 0.5, 0.058, 0), null, !0),
    t.pop());
  let g = 2.5 - 0.1;
  (t.box(t.M('concrete'), 0.3, 0.05, 0.3, g, 0.025, 0, { r: 0.012 }),
    t.cyl(c, 0.04, 0.04, 0.8, g, 0.45, 0, { seg: 8 }),
    t.box(c, 0.14, 0.02, 0.16, g, 0.855, 0, { r: 0.005 }));
  for (let y of [-1, 1]) t.box(c, 0.14, 0.14, 0.014, g, 0.93, y * 0.073, { r: 0.004 });
  t.cyl(l, 0.07, 0.07, 0.01, g, 0.055, 0, { seg: 8 });
  let x = [
    { min: [u - 0.2, 0, -0.17], max: [u + 0.2, 1.1, 0.17], surface: 'metal' },
    { min: [g - 0.07, 0, -0.08], max: [g + 0.07, 1, 0.08], surface: 'metal' },
  ];
  return (
    n < 0.5 && x.push({ min: [u, h - 0.07, -0.04], max: [g, h + 0.07, 0.04], surface: 'metal' }),
    qi(t.group(), 'gate_arm', ca('gate_arm'), x)
  );
}
function P3(i, e = {}) {
  let t = new jn(i),
    n = (e.seed | 0) * 2.1,
    s = t.M('steel_dark', { vertexColors: !0 }),
    o = t.M('steel_rust'),
    r = (a, l, c) => {
      let u = mn(0.3, 0.4, l) * mn(0.47, 0.4, l),
        h = 0.75 + 0.4 * ri(a * 6 + n, c * 6 + l * 4) + u * 0.9;
      return [h, h * 0.97, h * 0.93];
    };
  (t.defCol.set(s, r),
    t.cyl(s, 0.34, 0.35, 0.045, 0, 0.0225, 0, { seg: 20 }),
    t.cyl(o, 0.37, 0.37, 0.006, 0, 0.003, 0, { seg: 20 }));
  for (let a = 0; a < 6; a++) {
    let l = (a * hn) / 3 + 0.3;
    (t.cyl(o, 0.026, 0.026, 0.03, Math.cos(l) * 0.285, 0.058, Math.sin(l) * 0.285, { seg: 6, flat: !0 }),
      t.cyl(o, 0.013, 0.013, 0.022, Math.cos(l) * 0.285, 0.08, Math.sin(l) * 0.285, { seg: 6 }));
  }
  (t.add(
    s,
    g1(
      [
        [0.25, 0.045],
        [0.21, 0.08],
        [0.165, 0.16],
        [0.145, 0.27],
        [0.15, 0.36],
        [0.17, 0.43],
        [0.19, 0.5],
        [0.17, 0.57],
        [0.1, 0.6],
        [0, 0.602],
      ],
      18,
    ),
  ),
    t.cyl(s, 0.105, 0.115, 0.5, 0, 0.485, 0, { seg: 14, open: !0, rot: [0, 0, hn / 2] }));
  for (let a of [-1, 1]) {
    let l = mr(0.108, 14, 8);
    (l.scale(0.55, 1, 1),
      t.add(s, je(l, a * 0.25, 0.485, 0)),
      t.cyl(s, 0.125, 0.125, 0.03, a * 0.235, 0.485, 0, { seg: 14, rot: [0, 0, hn / 2] }));
  }
  return qi(t.group(), 'bollard_mooring', ca('bollard_mooring'), [
    { min: [-0.3, 0, -0.22], max: [0.3, 0.6, 0.22], surface: 'metal' },
  ]);
}
function I3(i, e = {}) {
  let t = new jn(i),
    n = (e.seed | 0) * 1.7,
    s = t.M('paint_yellow', { vertexColors: !0 }),
    o = t.M('steel_galv'),
    r = 0.083,
    a = (u) => (u > 0.6 && u < 0.69) || (u > 0.78 && u < 0.87),
    l = [0.012, 0.3, 0.6, 0.6001, 0.69, 0.6901, 0.78, 0.7801, 0.87, 0.8701, 0.955];
  for (let u = 0; u < l.length - 1; u++) {
    let h = l[u],
      f = l[u + 1];
    if (f - h < 0.001) continue;
    let p = a((h + f) / 2);
    t.cyl(s, r, r, f - h, 0, (h + f) / 2, 0, {
      seg: 14,
      open: !0,
      col: (d, v, g) => {
        if (p) return [0.05, 0.05, 0.05];
        let x = (0.55 + 0.45 * mn(0, 0.35, v)) * (0.9 + 0.2 * ri(d * 30 + n, v * 6 + g * 30));
        return [x, x * 0.97, x * 0.9];
      },
    });
  }
  let c = mr(r, 14, 5, hn * 2, 0, hn / 2);
  (c.scale(1, 0.55, 1),
    t.add(s, je(c, 0, 0.955, 0), [0.95, 0.93, 0.88]),
    t.cyl(o, 0.085, 0.085, 0.012, 0, 0.006, 0, { seg: 4, rot: [0, hn / 4, 0] }),
    t.box(o, 0.17, 0.012, 0.17, 0, 0.006, 0, { r: 0.004 }));
  for (let u of [-1, 1]) for (let h of [-1, 1]) t.cyl(o, 0.011, 0.011, 0.012, u * 0.066, 0.017, h * 0.066, { seg: 6 });
  return (
    t.cyl(s, r + 0.006, r + 0.006, 0.02, 0, 0.022, 0, { seg: 14, open: !0, col: [0.5, 0.48, 0.42] }),
    qi(t.group(), 'bollard_post', ca('bollard_post'), [
      { min: [-0.085, 0, -0.085], max: [0.085, 1, 0.085], surface: 'metal' },
    ])
  );
}
function z3(i, e = {}) {
  let t = new jn(i),
    n = e.seed | 0,
    s = t.M('steel_galv'),
    o = t.M('aluminium'),
    r = t.M('paint_white'),
    a = t.M('paint_yellow'),
    l = Jg.includes(e.sign) ? e.sign : Jg[n % Jg.length];
  (t.box(t.M('concrete'), 0.3, 0.07, 0.3, 0, 0.03, 0, { r: 0.015 }),
    t.box(s, 0.05, 2.38, 0.05, 0, 1.2, 0, { r: 0.006 }),
    t.box(s, 0.058, 0.012, 0.058, 0, 2.395, 0, { r: 0.004 }),
    t.box(s, 0.13, 0.012, 0.13, 0, 0.07, 0, { r: 0.003 }));
  let c = ((n % 5) - 2) * 0.006;
  (t.push(_o(0, 0, 0, [0, 0, c])),
    t.box(o, 0.6, 0.6, 0.004, 0, 2.02, 0.031, { r: 0.0015 }),
    t.box(l.startsWith('hazard') ? a : r, 0.58, 0.58, 0.002, 0, 2.02, 0.034, { r: 8e-4 }),
    t.decal(Jn(i, l), 0.5, 0, 2.02, 0.0362, null, 0.5),
    t.box(o, 0.6, 0.22, 0.004, 0, 1.56, 0.031, { r: 0.0015 }),
    t.box(r, 0.58, 0.2, 0.002, 0, 1.56, 0.034, { r: 8e-4 }),
    t.decal(
      Mi(i, e.text || E3[n % E3.length], { color: 'black', font: 'sans', distress: 0.15 }),
      0.07,
      0,
      1.56,
      0.0362,
      null,
      0.52,
    ));
  for (let u of [1.85, 2.2, 1.56])
    (t.box(s, 0.5, 0.03, 0.012, 0, u, 0.024, { r: 0 }), t.box(s, 0.09, 0.04, 0.07, 0, u, -0.002, { r: 0.004 }));
  for (let [u, h] of [
    [-0.26, 2.28],
    [0.26, 2.28],
    [-0.26, 1.76],
    [0.26, 1.76],
  ])
    t.cyl(s, 0.008, 0.008, 0.004, u, h, 0.0365, { seg: 6, rot: [hn / 2, 0, 0] });
  return (
    t.pop(),
    qi(t.group(), 'sign_post', ca('sign_post'), [
      { min: [-0.03, 0, -0.03], max: [0.03, 2.4, 0.03], surface: 'metal' },
      { min: [-0.3, 1.44, 0.02], max: [0.3, 2.33, 0.04], surface: 'metal', bulletOnly: !0 },
    ])
  );
}
function D3(i, e = {}) {
  let t = new jn(i),
    n = e.seed | 0,
    s = $a(n + 3),
    o = t.M('paint_yellow'),
    r = t.M('steel_dark'),
    a = t.M('aluminium'),
    l = t.M('rubber'),
    c = i.mats.emissive(16773596, e.on === !1 ? 0.02 : 10);
  (t.cyl(a, 0.021, 0.021, 1.1, 0, 0.75, 0, { seg: 8, open: !0 }),
    t.cyl(a, 0.016, 0.016, 0.9, 0, 1.6, 0, { seg: 8, open: !0 }),
    t.cyl(r, 0.03, 0.03, 0.06, 0, 1.3, 0, { seg: 8 }),
    t.bar(r, [0.03, 1.3, 0], [0.085, 1.3, 0], 0.008, { caps: !0 }),
    t.box(r, 0.02, 0.03, 0.05, 0.09, 1.3, 0, { r: 0.005 }),
    t.cyl(r, 0.032, 0.032, 0.07, 0, 0.82, 0, { seg: 8 }),
    t.cyl(r, 0.03, 0.03, 0.05, 0, 0.36, 0, { seg: 8 }));
  for (let d = 0; d < 3; d++) {
    let v = (d * hn * 2) / 3 + 0.5,
      g = Math.cos(v),
      x = Math.sin(v);
    (t.bar(a, [g * 0.035, 0.82, x * 0.035], [g * 0.5, 0.025, x * 0.5], 0.013, { seg: 6 }),
      t.bar(a, [g * 0.03, 0.36, x * 0.03], [g * 0.3, 0.37, x * 0.3], 0.008, { seg: 5 }),
      t.add(l, je(mr(0.028, 8, 5), g * 0.5, 0.02, x * 0.5)));
  }
  t.box(r, 0.05, 0.04, 0.72, 0, 2.03, 0, { r: 0.008 });
  for (let d of [-1, 1]) {
    (t.push(_o(0.03, 2.03, d * 0.2, [0, d * -0.12, 0])),
      t.push(_o(0, 0, 0, [0, 0, -0.22])),
      t.box(o, 0.075, 0.24, 0.32, 0.06, 0.02, 0, { r: 0.012 }),
      t.add(c, je(cn(0.28, 0.2), 0.0985, 0.02, 0, [0, hn / 2, 0]), null, !0),
      t.box(r, 0.012, 0.25, 0.012, 0.1, 0.02, 0.157, { r: 0 }),
      t.box(r, 0.012, 0.25, 0.012, 0.1, 0.02, -0.157, { r: 0 }),
      t.box(r, 0.012, 0.012, 0.33, 0.1, 0.143, 0, { r: 0 }),
      t.box(r, 0.012, 0.012, 0.33, 0.1, -0.103, 0, { r: 0 }));
    for (let v = -3; v <= 3; v++) t.add(r, je($e(0.035, 0.2, 0.006), 0.008, 0.02, v * 0.043));
    (t.tube(
      o,
      [
        [0.05, 0.14, -0.1],
        [0.05, 0.2, -0.06],
        [0.05, 0.2, 0.06],
        [0.05, 0.14, 0.1],
      ],
      0.008,
      { seg: 5 },
    ),
      t.pop(),
      t.pop());
  }
  let u = s() * hn * 2,
    h = Math.cos(u),
    f = Math.sin(u);
  (t.tube(
    l,
    [
      [0, 2, 0.03],
      [-0.03, 1.7, 0.04],
      [0.035, 1.25, 0.02],
      [-0.03, 0.9, 0.03],
      [0.05, 0.5, 0.06],
      [0.12, 0.08, 0.1],
      [0.25, 0.012, 0.16],
      [0.3 + h * 0.3, 0.012, 0.2 + f * 0.3],
      [0.2 + h * 0.75 - f * 0.2, 0.012, 0.1 + f * 0.75 + h * 0.2],
      [h * 1.2, 0.012, f * 1.2],
    ],
    0.011,
    { seg: 5 },
  ),
    t.box(o, 0.09, 0.05, 0.06, h * 1.24, 0.026, f * 1.24, { r: 0.01, rot: [0, -u, 0] }));
  let p = t.group();
  return (
    (p.userData.lamps = [{ pos: [0.14, 2.03, 0], dir: [0.976, -0.218, 0], color: 16773596 }]),
    qi(p, 'floodlight_stand', ca('floodlight_stand'), [
      { min: [-0.12, 0, -0.12], max: [0.12, 2.2, 0.12], surface: 'metal' },
    ])
  );
}
function k3(i, e = {}) {
  let t = new jn(i),
    n = t.M('diamond_plate'),
    s = t.M('steel_dark'),
    o = t.M('paint_yellow'),
    r = t.M('steel_galv'),
    a = 12,
    l = 0.2,
    c = 0.2,
    u = -1.5,
    h = 0.5,
    f = u + a * c,
    p = [];
  for (let g = 0; g < a; g++) {
    let x = (g + 1) * l,
      y = u + g * c;
    (t.box(n, 0.25, 0.03, 0.9, y + 0.125, x - 0.015, 0, { r: 0.005 }),
      t.box(o, 0.035, 0.034, 0.9, y + 0.016, x - 0.015, 0, { r: 0.006 }));
    for (let b of [-1, 1]) t.box(s, 0.2, 0.05, 0.01, y + 0.13, x - 0.05, b * 0.452, { r: 0 });
    p.push({ min: [y, 0, -h], max: [y + c, x, h], surface: 'metal' });
  }
  for (let g of [-1, 1]) {
    (t.beam(s, [u + 0.07, 0.13, g * 0.465], [f + 0.04, 2.5, g * 0.465], 0.24, 0.014, { r: 0.004 }),
      t.box(r, 0.3, 0.012, 0.12, u + 0.06, 0.006, g * 0.465, { r: 0 }));
    for (let x of [-0.08, 0.1]) t.cyl(r, 0.012, 0.012, 0.02, u + 0.06 + x, 0.02, g * 0.5, { seg: 6 });
  }
  let d = (a + 1) * l;
  (t.box(n, 0.64, 0.035, 0.96, f + 0.3, d - 0.0175, 0, { r: 0.005 }),
    t.box(o, 0.035, 0.038, 0.96, f + 0.016, d - 0.0175, 0, { r: 0.006 }));
  for (let g of [-1, 1]) t.box(s, 0.66, 0.16, 0.06, f + 0.3, d - 0.115, g * 0.47, { r: 0.008 });
  (t.box(s, 0.06, 0.16, 0.96, 1.47, d - 0.115, 0, { r: 0.008 }),
    t.box(s, 0.06, 0.12, 0.9, f + 0.02, d - 0.1, 0, { r: 0.008 }));
  for (let g of [-1, 1])
    (t.box(s, 0.08, d - 0.19, 0.08, 1.44, (d - 0.19) / 2, g * 0.45, { r: 0.008 }),
      t.box(r, 0.18, 0.012, 0.18, 1.44, 0.006, g * 0.45, { r: 0 }),
      t.beam(s, [1.44, 1.5, g * 0.45], [f + 0.1, d - 0.2, g * 0.45], 0.05, 0.05, { r: 0.006 }));
  (t.beam(s, [1.44, 0.15, -0.42], [1.44, 2.2, 0.42], 0.045, 0.008, { r: 0 }),
    t.beam(s, [1.44, 0.15, 0.42], [1.44, 2.2, -0.42], 0.045, 0.008, { r: 0 }),
    t.box(s, 0.06, 0.06, 0.82, 1.44, 1.2, 0, { r: 0.006 }),
    p.push({ min: [f, d - 0.2, -h], max: [1.5, d, h], surface: 'metal' }));
  for (let g of [-1, 1])
    p.push({ min: [1.4, 0, g * 0.45 - 0.04], max: [1.48, d - 0.2, g * 0.45 + 0.04], surface: 'metal' });
  let v = (g) => ((g - u) / c) * l + l;
  for (let g of [-1, 1]) {
    let x = g * 0.485,
      y = [
        [u + 0.1, v(u + 0.1)],
        [u + 0.9, v(u + 0.9) - 0.1],
        [u + 1.7, v(u + 1.7) - 0.1],
        [f + 0.03, d],
        [1.47, d],
      ];
    for (let [b, m] of y)
      (t.bar(o, [b, m - 0.12, x], [b, m + 1, x], 0.019, { seg: 7 }),
        t.box(s, 0.07, 0.1, 0.012, b, m - 0.1, x - g * 0.012, { r: 0 }));
    for (let b of [1, 0.52]) {
      let m = b === 1 ? 0.021 : 0.016;
      (t.bar(o, [y[0][0], y[0][1] + b, x], [y[3][0], y[3][1] + b, x], m, { seg: 7 }),
        t.bar(o, [y[3][0], y[3][1] + b, x], [y[4][0], y[4][1] + b, x], m, { seg: 7 }),
        t.add(o, je(mr(m * 1.05, 7, 5), y[3][0], y[3][1] + b, x)),
        t.add(o, je(mr(m * 1.05, 7, 5), y[0][0], y[0][1] + b, x)),
        t.add(o, je(mr(m * 1.05, 7, 5), y[4][0], y[4][1] + b, x)));
    }
    (t.box(s, 0.6, 0.1, 0.008, f + 0.3, d + 0.05, g * 0.476, { r: 0 }),
      p.push({ min: [f, d, x - 0.03], max: [1.5, d + 1.02, x + 0.03], surface: 'metal' }));
  }
  return qi(t.group(), 'stairs_metal', b1('stairs_metal'), p);
}
function F3(i, e = {}) {
  let t = new jn(i),
    n = t.M('steel_dark'),
    s = t.M('paint_yellow'),
    o = t.M('steel_galv'),
    r = e.rails || 'both',
    a = r === 'both' ? [-1, 1] : r === 'left' ? [-1] : r === 'right' ? [1] : [],
    l = 0.05;
  for (let u = -0.51; u <= 0.511; u += 0.034) t.add(o, je($e(2.98, 0.03, 0.004), 0, l - 0.015, u));
  for (let u = -1.45; u <= 1.451; u += 0.1) t.add(o, je($e(0.006, 0.006, 1.04), u, l - 0.004, 0));
  for (let u of [-1, 1])
    (t.add(o, je($e(2.99, 0.032, 0.005), 0, l - 0.016, u * 0.525)),
      t.add(o, je($e(0.005, 0.032, 1.05), u * 1.493, l - 0.016, 0)));
  for (let u of [-1, 1]) t.box(n, 3, 0.18, 0.06, 0, l - 0.09, u * 0.565, { r: 0.008 });
  for (let u of [-1.45, -0.5, 0.5, 1.45]) t.box(n, 0.05, 0.1, 1.08, u, l - 0.085, 0, { r: 0.006 });
  let c = [{ min: [-1.5, l - 0.08, -0.6], max: [1.5, l, 0.6], surface: 'metal' }];
  for (let u of a) {
    let h = u * 0.565;
    t.box(n, 3, 0.1, 0.008, 0, l + 0.05, u * 0.535, { r: 0 });
    for (let f of [-1.42, 0, 1.42])
      (t.box(s, 0.045, 1.07, 0.045, f, l + 0.52, h, { r: 0.006 }),
        t.box(n, 0.09, 0.012, 0.09, f, l + 0.006, h, { r: 0 }));
    (t.bar(s, [-1.5, l + 1.05, h], [1.5, l + 1.05, h], 0.021, { seg: 7, caps: !0 }),
      t.bar(s, [-1.5, l + 0.55, h], [1.5, l + 0.55, h], 0.016, { seg: 6, caps: !0 }),
      c.push({ min: [-1.5, l, h - 0.035], max: [1.5, l + 1.05, h + 0.035], surface: 'metal' }));
  }
  return qi(t.group(), 'catwalk', b1('catwalk'), c);
}
function L3(i, e, t, n, s) {
  for (let o = -2; o <= 2; o++) i.add(e, je($e(0.14 + (o === 0 ? 0.02 : 0), 0.022, 1), t + o * 0.2525, n + 0.133, s));
  for (let o of [-1, 0, 1]) i.add(e, je($e(1.15, 0.022, 0.1), t, n + 0.111, s + o * 0.45));
  for (let o of [-1, 0, 1])
    for (let r of [-1, 0, 1]) i.add(e, je($e(0.14, 0.078, 0.1), t + r * 0.505, n + 0.061, s + o * 0.45));
  for (let o of [-1, 0, 1]) i.add(e, je($e(1.15, 0.022, 0.1), t, n + 0.011, s + o * 0.45));
}
function DA(i, e, t, n, s, o, r) {
  L3(i, e.wood, n, s, o);
  let a = s + 0.144;
  if (t === 'cartons') {
    let l = 2 + Math.floor(r() * 2),
      c = 0.36;
    for (let u = 0; u < l; u++)
      for (let h of [-1, 1])
        for (let f of [-1, 1])
          (u === l - 1 && r() < 0.25) ||
            (i.box(
              e.card,
              0.53,
              c - 0.006,
              0.46,
              n + h * 0.272 + (r() - 0.5) * 0.02,
              a + c * (u + 0.5),
              o + f * 0.237 + (r() - 0.5) * 0.02,
              { r: 0.008, rot: [0, (r() - 0.5) * 0.05, 0] },
            ),
            i.add(e.tape, je($e(0.535, 0.002, 0.05), n + h * 0.272, a + c * (u + 1) - 0.004, o + f * 0.237)));
    for (let u of [-0.3, 0.3])
      (i.add(e.poly, je($e(0.016, l * c + 0.004, 0.002), n + u, a + (l * c) / 2, o + 0.475)),
        i.add(e.poly, je($e(0.016, l * c + 0.004, 0.002), n + u, a + (l * c) / 2, o - 0.475)));
  } else if (t === 'wrapped') {
    let l = 0.9 + r() * 0.25;
    (i.box(e.card, 1.08, l, 0.92, n, a + l / 2, o, { r: 0.012 }),
      i.box(e.wrap, 1.1, l + 0.012, 0.94, n, a + l / 2 + 0.002, o, { r: 0.03 }));
    for (let c of [-1, 1])
      for (let u of [-1, 1]) i.box(e.card, 0.05, l * 0.96, 0.05, n + c * 0.535, a + l / 2, o + u * 0.455, { r: 0.004 });
    i.decal(
      Mi(i.G, 'LOT ' + (1e3 + Math.floor(r() * 8999)), { color: 'black', font: 'sans', distress: 0.1 }),
      0.06,
      n + 0.2,
      a + l * 0.7,
      o + 0.474,
      null,
      0.3,
    );
  } else if (t === 'drums') {
    for (let l of [-1, 1])
      for (let c of [-1, 1]) {
        let u = n + l * 0.285,
          h = o + c * 0.24,
          f = r() < 0.3 ? e.drum2 : e.drum;
        i.cyl(f, 0.225, 0.225, 0.86, u, a + 0.43, h, { seg: 14, open: !0 });
        for (let p of [0.29, 0.58]) i.cyl(f, 0.233, 0.233, 0.022, u, a + p, h, { seg: 14, open: !0 });
        (i.cyl(f, 0.232, 0.232, 0.02, u, a + 0.85, h, { seg: 14, open: !0 }),
          i.cyl(f, 0.232, 0.232, 0.02, u, a + 0.01, h, { seg: 14, open: !0 }),
          i.add(e.dark, je(pr(0.44, 0.44, 4), u, a + 0.845, h, [-wi / 2, 0, 0])),
          i.cyl(e.dark, 0.03, 0.03, 0.02, u + 0.13, a + 0.855, h, { seg: 6 }));
      }
    (i.add(e.poly, je($e(1.04, 0.03, 0.002), n, a + 0.6, o + 0.468)),
      i.add(e.poly, je($e(1.04, 0.03, 0.002), n, a + 0.6, o - 0.468)));
  } else if (t === 'pallets') {
    let l = 2 + Math.floor(r() * 4);
    for (let c = 0; c < l; c++) L3(i, e.wood, n + (r() - 0.5) * 0.04, a + c * 0.146, o + (r() - 0.5) * 0.04);
  }
}
function U3(i, e = {}) {
  let t = new jn(i),
    n = e.seed | 0,
    s = $a(n + 21),
    o = t.M('paint_blue', { vertexColors: !0 }),
    r = t.M('paint_orange'),
    a = t.M('steel_galv'),
    l = {
      wood: t.M('wood_pallet'),
      card: t.M('cardboard'),
      tape: t.M('polymer_tan'),
      poly: t.M('polymer_black'),
      wrap: t.M('glass_dirty'),
      drum: t.M('plastic_blue'),
      drum2: t.M('paint_red'),
      dark: t.M('steel_dark'),
    },
    c = 4.2,
    u = 1.305,
    h = 0.5,
    f = [0.04, 0.04, 0.05];
  for (let v of [-1, 1]) {
    for (let x of [-1, 1]) {
      (t.box(o, 0.09, c, 0.07, v * u, c / 2, x * h, {
        r: 0.008,
        col: (y, b) => {
          let m = 0.7 + 0.3 * mn(0, 0.5, b);
          return [m, m, m];
        },
      }),
        t.box(a, 0.14, 0.01, 0.12, v * u, 0.005, x * h, { r: 0 }));
      for (let y of [-0.05, 0.05]) t.cyl(a, 0.01, 0.01, 0.02, v * u + y, 0.016, x * h, { seg: 6 });
      for (let y = 0.12; y < c - 0.05; y += 0.1)
        for (let b of [-0.022, 0.022])
          t.add(o, je(cn(0.014, 0.034), v * u + b, y, x * (h + 0.0356), [0, x > 0 ? 0 : wi, 0]), f);
    }
    let g = [0.2, 1.1, 2, 2.9, 3.8];
    for (let x = 0; x < g.length; x++)
      (t.box(o, 0.03, 0.03, 2 * h - 0.07, v * u, g[x], 0, { r: 0 }),
        x < g.length - 1 &&
          t.beam(
            o,
            [v * u, g[x], x % 2 ? h - 0.04 : -h + 0.04],
            [v * u, g[x + 1], x % 2 ? -h + 0.04 : h - 0.04],
            0.03,
            0.03,
            { r: 0 },
          ));
    t.box(t.M('paint_yellow'), 0.14, 0.4, 0.02, v * u, 0.2, h + 0.06, { r: 0.006 });
  }
  let p = [1.45, 2.86];
  for (let v of p) {
    for (let g of [-1, 1]) {
      t.box(r, 2 * u - 0.09, 0.12, 0.05, 0, v, g * (h + 0.01), { r: 0.008 });
      for (let x of [-1, 1]) t.box(r, 0.012, 0.2, 0.065, x * (u - 0.051), v - 0.02, g * (h + 0.005), { r: 0 });
    }
    for (let g of [-0.85, 0, 0.85]) t.add(a, je($e(0.04, 0.025, 2 * h), g, v + 0.045, 0));
    for (let g = -0.45; g <= 0.451; g += 0.1) t.add(a, je($e(2 * u - 0.1, 0.005, 0.005), 0, v + 0.062, g));
    for (let g = -1.2; g <= 1.201; g += 0.2) t.add(a, je($e(0.005, 0.005, 2 * h + 0.04), g, v + 0.066, 0));
  }
  (t.decal(
    Mi(i, 'BAY ' + String.fromCharCode(65 + (n % 6)) + '-' + (10 + (n % 40)), {
      color: 'black',
      font: 'sans',
      distress: 0.1,
    }),
    0.07,
    0,
    p[0],
    h + 0.0365,
    null,
    0.34,
  ),
    t.decal(
      Mi(i, 'MAX 2000 KG / LEVEL', { color: 'black', font: 'sans', distress: 0.1 }),
      0.045,
      0.6,
      p[1],
      h + 0.0365,
      null,
      0.5,
    ));
  let d = ['cartons', 'wrapped', 'drums', 'cartons', 'wrapped', 'pallets', 'none'];
  return (
    [0, p[0] + 0.068, p[1] + 0.068].forEach((v, g) => {
      for (let x of [-1, 1]) {
        let y = d[Math.floor(s() * d.length)];
        (g === 2 && y === 'drums' && (y = 'wrapped'),
          y !== 'none' && DA(t, l, y, x * 0.615 + (s() - 0.5) * 0.03, v, (s() - 0.5) * 0.05, s));
      }
    }),
    qi(t.group(), 'shelf_rack', b1('shelf_rack'), [
      { min: [-1.35, 0, -0.55], max: [1.35, 4.2, 0.55], surface: 'metal' },
    ])
  );
}
function N3(i, e = {}) {
  let t = new jn(i),
    n = e.seed | 0,
    s = n * 2.3,
    o = t.M('paint_white', { vertexColors: !0 }),
    r = t.M('steel_dark'),
    a = t.M('steel_galv'),
    l = t.M('paint_grey'),
    c = t.M('brass'),
    u = t.M('rubber'),
    h = t.M('aluminium'),
    f = (g, x, y) => {
      let b = (0.86 + 0.18 * ri(y * 2 + s, x * 2)) * (0.62 + 0.38 * mn(0, 0.6, x));
      return [b, b * 0.985, b * 0.955];
    };
  t.defCol.set(o, f);
  let p = [0.05, 0.05, 0.055];
  e.flip || t.push(_o(0, 0, 0, [0, wi, 0]));
  let d = 0.13;
  t.box(o, 0.38, 2.3, 2.3, -0.06, 1.15, 0, { r: 0.012 });
  for (let g of [-1, 1]) t.box(o, 0.12, 2.3, 0.09, 0.19, 1.15, g * 1.105, { r: 0.012 });
  (t.box(o, 0.12, 0.09, 2.12, 0.19, 2.255, 0, { r: 0.012 }),
    t.box(o, 0.12, 0.1, 2.12, 0.19, 0.05, 0, { r: 0.012 }),
    t.box(o, 0.1, 0.06, 2.12, 0.18, 1.42, 0, { r: 0.01 }),
    t.box(o, 0.1, 0.06, 2.12, 0.18, 0.9, 0, { r: 0.01 }));
  for (let g of [0.3, 0.9, 1.5, 2.1])
    for (let x of [-1, 1]) t.cyl(a, 0.014, 0.014, 0.012, 0.255, g, x * 1.105, { seg: 6, rot: [0, 0, wi / 2] });
  for (let g of [-0.8, -0.3, 0.3, 0.8])
    for (let x of [0.05, 2.255]) t.cyl(a, 0.014, 0.014, 0.012, 0.255, x, g, { seg: 6, rot: [0, 0, wi / 2] });
  for (let g of [-1, 1]) {
    let x = g * 0.53,
      y = 1.83;
    (t.add(o, je(pr(0.66, 0.66, 6), d + 0.004, y, x, [0, wi / 2, 0]), p),
      t.cyl(o, 0.335, 0.345, 0.1, d + 0.05, y, x, { seg: 20, open: !0, rot: [0, 0, wi / 2] }),
      t.cyl(o, 0.36, 0.36, 0.014, d + 0.006, y, x, { seg: 20, open: !0, rot: [0, 0, wi / 2] }));
    for (let b = 0; b < 3; b++) t.add(r, je($e(0.012, 0.6, 0.12), d + 0.04, y, x, [(b * wi) / 3 + g * 0.4, 0.5, 0]));
    t.cyl(r, 0.07, 0.07, 0.06, d + 0.05, y, x, { seg: 10, rot: [0, 0, wi / 2] });
    for (let b = 0; b < 8; b++) {
      let m = (b * wi) / 4;
      t.add(a, je($e(0.005, 0.66, 0.005), d + 0.098, y, x, [m, 0, 0]));
    }
    for (let b of [0.12, 0.22, 0.32]) t.cyl(a, b, b, 0.006, d + 0.1, y, x, { seg: 20, open: !0, rot: [0, 0, wi / 2] });
  }
  t.decal(
    Mi(i, 'KELVAR  MARINE  REFRIGERATION', { color: 'black', font: 'sans', distress: 0.2 }),
    0.05,
    0.2505,
    2.255,
    0,
    [0, wi / 2, 0],
    1.2,
  );
  for (let g of [-1, 1]) {
    t.add(o, je(cn(0.98, 0.44), d + 0.004, 1.16, g * 0.53, [0, wi / 2, 0]), p);
    for (let x = 0; x < 9; x++)
      t.box(o, 0.06, 0.006, 0.98, d + 0.035, 0.965 + x * 0.049, g * 0.53, { r: 0, rot: [0, 0, -0.75] });
    t.box(o, 0.05, 0.46, 0.03, d + 0.03, 1.16, g * 0.53, { r: 0.005 });
  }
  (t.add(o, je(cn(1, 0.76), d + 0.004, 0.49, -0.53, [0, wi / 2, 0]), p),
    t.cyl(r, 0.15, 0.15, 0.46, d + 0.1, 0.36, -0.58, { seg: 14, open: !0, rot: [wi / 2, 0, 0] }));
  for (let g of [-1, 1]) {
    let x = mr(0.15, 14, 6);
    (x.scale(1, 1, 0.45), t.add(r, je(x, d + 0.1, 0.36, -0.58 + g * 0.23)));
  }
  (t.box(r, 0.26, 0.03, 0.5, d + 0.1, 0.19, -0.58, { r: 0.006 }),
    t.cyl(h, 0.07, 0.07, 0.4, d + 0.07, 0.5, -0.17, { seg: 10 }),
    t.tube(
      c,
      [
        [d + 0.1, 0.5, -0.5],
        [d + 0.1, 0.68, -0.5],
        [d + 0.08, 0.78, -0.4],
        [d + 0.08, 0.8, -0.2],
        [d + 0.07, 0.72, -0.17],
      ],
      0.012,
      { seg: 6 },
    ),
    t.tube(
      c,
      [
        [d + 0.12, 0.42, -0.36],
        [d + 0.14, 0.6, -0.33],
        [d + 0.1, 0.84, -0.34],
        [d + 0.06, 0.88, -0.6],
        [d + 0.03, 0.88, -0.9],
      ],
      0.009,
      { seg: 6 },
    ),
    t.tube(
      c,
      [
        [d + 0.1, 0.36, -0.82],
        [d + 0.1, 0.36, -0.93],
        [d + 0.06, 0.6, -0.96],
        [d + 0.04, 0.86, -0.96],
      ],
      0.012,
      { seg: 6 },
    ),
    t.box(t.M('paint_red'), 0.04, 0.05, 0.05, d + 0.12, 0.6, -0.33, { r: 0.008 }));
  let v = 0.55;
  (t.box(l, 0.11, 0.56, 0.74, d + 0.055, 0.5, v, { r: 0.012 }),
    t.box(l, 0.012, 0.5, 0.68, d + 0.114, 0.5, v, { r: 0.004 }),
    t.add(r, je(cn(0.26, 0.11), d + 0.1215, 0.66, v - 0.1, [0, wi / 2, 0])),
    t.add(i.mats.emissive(16757850, 2.4), je(cn(0.15, 0.05), d + 0.122, 0.665, v - 0.06, [0, wi / 2, 0]), null, !0),
    t.add(i.mats.emissive(5832570, 3), je(cn(0.014, 0.014), d + 0.122, 0.66, v - 0.2, [0, wi / 2, 0]), null, !0));
  for (let g = 0; g < 4; g++)
    for (let x = 0; x < 2; x++)
      t.box(r, 0.008, 0.03, 0.03, d + 0.122, 0.5 - x * 0.045, v - 0.04 - g * 0.045, { r: 0.003 });
  return (
    t.box(t.M('paint_red'), 0.03, 0.09, 0.03, d + 0.13, 0.42, v + 0.22, { r: 0.006 }),
    t.cyl(a, 0.012, 0.012, 0.1, d + 0.124, 0.5, v + 0.325, { seg: 6 }),
    t.decal(Jn(i, 'hazard_voltage'), 0.11, d + 0.1215, 0.64, v + 0.2, [0, wi / 2, 0]),
    t.tube(
      u,
      [
        [d + 0.06, 0.78, v + 0.2],
        [d + 0.06, 0.95, v + 0.25],
        [d + 0.05, 1.4, v + 0.5],
        [d + 0.05, 1.5, v - 0],
      ],
      0.012,
      { seg: 5 },
    ),
    t.tube(
      u,
      [
        [d + 0.06, 0.78, v - 0.2],
        [d + 0.06, 0.92, v - 0.3],
        [d + 0.05, 0.93, -0.1],
      ],
      0.01,
      { seg: 5 },
    ),
    t.cyl(a, 0.022, 0.022, 0.04, d + 0.06, 0.2, v + 0.2, { seg: 8 }),
    t.tube(
      u,
      [
        [d + 0.06, 0.2, v + 0.2],
        [d + 0.08, 0.12, v + 0.1],
        [d + 0.1, 0.16, v - 0.15],
        [d + 0.1, 0.2, v - 0.3],
        [d + 0.1, 0.13, v - 0.36],
        [d + 0.09, 0.12, v - 0.1],
        [d + 0.09, 0.14, v + 0.05],
      ],
      0.016,
      { seg: 6 },
    ),
    t.box(t.M('paint_blue'), 0.07, 0.07, 0.12, d + 0.09, 0.14, v + 0.1, { r: 0.015 }),
    t.decal(Jn(i, 'grime_streak'), 0.8, 0.2512, 0.5, -1.105, [0, wi / 2, 0], 0.08),
    e.flip || t.pop(),
    qi(t.group(), 'reefer_unit', b1('reefer_unit'), [
      { min: [-0.25, 0, -1.15], max: [0.25, 2.3, 1.15], surface: 'metal' },
    ])
  );
}
function B3(i, e = {}) {
  let t = e.seed | 0,
    n = t * 1.9,
    s = e.id || e.label || 'ABC'[t % 3],
    o = new jn(i),
    r = new jn(i),
    a = new jn(i),
    l = new jn(i),
    c = o.M('paint_grey', { vertexColors: !0 }),
    u = o.M('steel_dark'),
    h = o.M('steel_galv'),
    f = o.M('aluminium'),
    p = o.M('rubber'),
    d = o.M('concrete', { vertexColors: !0 }),
    v = (le, R, I) => {
      let se = (0.88 + 0.2 * ri(le * 3 + n, R * 3 + I * 2)) * (0.6 + 0.4 * mn(0.16, 0.7, R));
      return [se, se, se * 0.98];
    };
  (o.defCol.set(c, v),
    r.defCol.set(c, (le, R, I) => {
      let se = 0.9 + 0.14 * ri(le * 4 + n, R * 3);
      return [se, se, se];
    }));
  let g = [0.035, 0.035, 0.04],
    x = { em: !0 };
  (o.box(d, 1.36, 0.16, 0.96, 0, 0.08, 0, {
    r: 0.025,
    col: (le, R, I) => {
      let se = 0.6 + 0.38 * mn(0, 0.15, R) + 0.1 * ri(le * 5, I * 5);
      return [se, se, se * 0.97];
    },
  }),
    o.decal(Jn(i, 'caution_stripes'), 0.1, 0, 0.085, 0.4815, null, 1.2));
  for (let le of [-1, 1])
    for (let R of [-1, 1])
      (o.cyl(h, 0.016, 0.016, 0.03, le * 0.44, 0.185, R * 0.36, { seg: 6 }),
        o.box(h, 0.1, 0.012, 0.1, le * 0.44, 0.166, R * 0.36, { r: 0 }));
  let y = -0.5,
    b = 0.5,
    m = 0.18,
    A = 1.62,
    _ = -0.3,
    M = 0.3,
    E = 0.025,
    w = (m + A) / 2,
    S = A - m;
  o.box(c, 1, S, E, 0, w, _ + E / 2, { r: 0.006 });
  for (let le of [-1, 1]) o.box(c, E, S, 0.6, le * (0.5 - E / 2), w, 0, { r: 0.006 });
  (o.box(c, 1, E, 0.6, 0, m + E / 2, 0, { r: 0.006 }),
    o.box(c, 1, E, 0.6, 0, A - E / 2, 0, { r: 0.006 }),
    o.box(c, E, S, 0.58, 0, w, 0, { r: 0.004 }),
    o.box(c, 1, 0.12, E, 0, A - 0.06, M - E / 2, { r: 0.006 }),
    o.box(c, 1, 0.07, E, 0, m + 0.035, M - E / 2, { r: 0.006 }),
    o.box(u, 1.04, 0.04, 0.64, 0, m - 0.01, 0, { r: 0.008 }),
    o.box(c, 1.12, 0.05, 0.74, 0, A + 0.025, 0.01, { r: 0.012 }));
  for (let le of [-1, 1])
    o.tube(
      h,
      [
        [le * 0.4 - 0.04, A + 0.05, 0.2],
        [le * 0.4 - 0.03, A + 0.1, 0.2],
        [le * 0.4 + 0.03, A + 0.1, 0.2],
        [le * 0.4 + 0.04, A + 0.05, 0.2],
      ],
      0.008,
      { seg: 5 },
    );
  let z = (le, R, I) => [0.16, 0.16, 0.17];
  (o.add(c, je(cn(0.45, S - 0.06), -0.25, w, _ + E + 0.002), z),
    o.add(c, je(cn(0.55, S - 0.06), y + E + 0.002, w, 0, [0, es / 2, 0]), z),
    o.add(c, je(cn(0.55, S - 0.06), -E / 2 - 0.002, w, 0, [0, -es / 2, 0]), z));
  for (let le = 0; le < 5; le++) {
    let R = 0.42 + le * 0.22;
    (o.box(u, 0.42, 0.17, 0.4, -0.25, R, -0.05, { r: 0.008 }),
      o.box(f, 0.4, 0.02, 0.012, -0.25, R + 0.06, 0.152, { r: 0 }));
    for (let I = 0; I < 4; I++) a.add(x, je(cn(0.012, 0.012), -0.41 + I * 0.035, R - 0.04, 0.1512));
    for (let I = 0; I < 3; I++) o.add(u, je(pr(0.03, 0.022, 2), -0.2 + I * 0.06, R - 0.03, 0.1512), g);
  }
  let H = [p, p, p];
  for (let le = 0; le < 4; le++)
    o.tube(
      H[le % 3],
      [
        [-0.2 + (le % 3) * 0.06, 0.39 + le * 0.22, 0.15],
        [-0.14 + (le % 3) * 0.05, 0.36 + le * 0.22, 0.24],
        [-0.07, 0.55 + le * 0.22, 0.22],
        [-0.2 + ((le + 1) % 3) * 0.06, 0.61 + le * 0.22, 0.15],
      ],
      0.007,
      { seg: 5 },
    );
  let O = 0.474,
    q = 1.3,
    U = 0.9,
    T = (le, R, I) => {
      let se = R + O / 2,
        ae = 0;
      (le.box(c, O, q, 0.024, se, U, ae, { r: 0.006 }),
        le.box(c, O - 0.07, q - 0.07, 0.006, se, U, ae + 0.013, { r: 0.003 }));
      for (let ve of [U + 0.36, U - 0.4]) {
        le.add(c, je(cn(O - 0.14, 0.3), se, ve, ae + 0.0165), g);
        for (let _e = 0; _e < 7; _e++)
          le.box(c, O - 0.13, 0.034, 0.005, se, ve - 0.125 + _e * 0.042, ae + 0.027, { r: 0, rot: [0.75, 0, 0] });
        (le.box(c, 0.02, 0.31, 0.02, se - (O - 0.13) / 2, ve, ae + 0.022, { r: 0.003 }),
          le.box(c, 0.02, 0.31, 0.02, se + (O - 0.13) / 2, ve, ae + 0.022, { r: 0.003 }));
      }
      let k = I ? R + 0.07 : R + O - 0.07;
      (le.box(u, 0.045, 0.2, 0.02, k, U - 0.02, ae + 0.026, { r: 0.006 }),
        le.box(h, 0.028, 0.13, 0.018, k, U + 0, ae + 0.042, { r: 0.006 }),
        le.cyl(h, 0.012, 0.012, 0.012, k, U - 0.09, ae + 0.04, { seg: 8, rot: [es / 2, 0, 0] }));
      let ce = I ? R + O : R;
      for (let ve of [U - 0.5, U, U + 0.5]) le.cyl(h, 0.011, 0.011, 0.09, ce, ve, ae + 0.016, { seg: 6 });
    };
  (o.push(_o(0, 0, M - 0.004)),
    T(o, 0.013, !0),
    o.decal(
      Mi(i, 'RELAY ' + s, { color: 'yellow', font: 'stencil', distress: 0.15 }),
      0.12,
      0.013 + O / 2,
      U + 0.02,
      0.018,
      null,
      O - 0.1,
    ),
    o.decal(
      Mi(i, 'HARBORMASTER UPLINK', { color: 'white', font: 'sans', distress: 0.15 }),
      0.034,
      0.013 + O / 2,
      U - 0.1,
      0.018,
      null,
      O - 0.1,
    ),
    o.decal(Jn(i, 'hazard_voltage'), 0.13, 0.013 + O / 2 + 0.1, U + 0.14, 0.018, null),
    o.pop());
  let D = [-0.487, 0, M - 0.004];
  (T(r, 0, !1),
    r.decal(Jn(i, 'hazard_general'), 0.13, O / 2, U + 0.1, 0.018, null),
    r.box(c, O - 0.1, 0.03, 0.014, O / 2, U + 0.55, -0.018, { r: 0.003 }),
    r.box(c, O - 0.1, 0.03, 0.014, O / 2, U - 0.55, -0.018, { r: 0.003 }),
    r.box(c, 0.03, 1.1, 0.014, 0.07, U, -0.018, { r: 0.003 }),
    r.box(c, 0.03, 1.1, 0.014, O - 0.07, U, -0.018, { r: 0.003 }),
    r.box(u, 0.24, 0.3, 0.02, O / 2, U - 0.05, -0.02, { r: 0.004 }),
    r.add(
      Mi(i, 'WIRING DIAGRAM  SLT-R4', { color: 'white', font: 'sans', distress: 0.1 }).material,
      je(cn(0.2, 0.03), O / 2, U + 0.03, -0.0305, [0, es, 0]),
      null,
      !0,
    ));
  for (let le of [U + 0.36, U - 0.4]) r.add(c, je(cn(O - 0.14, 0.3), O / 2, le, -0.0125, [0, es, 0]), g);
  r.decal(
    Mi(i, 'ISOLATE BEFORE SERVICE', { color: 'white', font: 'sans', distress: 0.15 }),
    0.03,
    O / 2,
    U - 0.03,
    0.018,
    null,
    O - 0.1,
  );
  for (let le of [-1, 1]) {
    o.box(f, 0.012, 0.98, 0.5, le * 0.506, 1.06, 0, { r: 0.003 });
    for (let R = -6; R <= 6; R++) o.add(f, je($e(0.06, 0.94, 0.007), le * 0.54, 1.06, R * 0.038));
    o.box(c, 0.075, 0.03, 0.52, le * 0.54, 1.56, 0, { r: 0.006 });
  }
  for (let le = 0; le < 3; le++) {
    let R = -0.17 + le * 0.17,
      I = 0.44 - le * 0.02,
      se = 0.86 + le * 0.07;
    (o.tube(
      p,
      [
        [0.5, I, R],
        [0.6, I, R],
        [0.72 + le * 0.04, I - 0.06, R],
        [se - 0.02, 0.16, R + 0.02],
        [se, -0.03, R + 0.02],
      ],
      0.04,
      { seg: 8, tension: 0.4 },
    ),
      o.cyl(h, 0.055, 0.055, 0.05, 0.515, I, R, { seg: 8, flat: !0, rot: [0, 0, es / 2] }),
      o.cyl(h, 0.06, 0.066, 0.03, se, 0.015, R + 0.02, { seg: 8 }));
  }
  (o.tube(
    p,
    [
      [-0.3, 0.35, _],
      [-0.3, 0.33, _ - 0.1],
      [-0.34, 0.2, _ - 0.2],
      [-0.5, 0.165, _ - 0.3],
      [-0.9, 0.02, _ - 0.36],
      [-1.5, 0.018, _ - 0.2],
    ],
    0.022,
    { seg: 6 },
  ),
    o.box(u, 0.3, 0.22, 0.1, 0.2, 0.75, _ - 0.05, { r: 0.012 }),
    o.tube(
      p,
      [
        [0.2, 0.86, _ - 0.06],
        [0.2, 1.2, _ - 0.04],
        [-0.1, 1.55, _ - 0.03],
        [-0.3, 1.66, -0.16],
      ],
      0.012,
      { seg: 5 },
    ));
  let C = -0.3,
    G = -0.14,
    j = A + 0.05,
    N = 2.5,
    Q = [0, 1, 2].map((le) => [C + Math.cos(le * 2.094 + 0.52) * 0.085, G + Math.sin(le * 2.094 + 0.52) * 0.085]);
  o.box(h, 0.24, 0.012, 0.24, C, j + 0.006, G, { r: 0 });
  for (let le = 0; le < 3; le++) {
    let R = Q[le],
      I = Q[(le + 1) % 3];
    o.bar(h, [R[0], j, R[1]], [R[0], N, R[1]], 0.011, { seg: 6 });
    let se = 5,
      ae = (N - j) / se;
    for (let k = 0; k < se; k++)
      (o.bar(h, [R[0], j + k * ae, R[1]], [I[0], j + (k + 1) * ae, I[1]], 0.005, { seg: 4 }),
        o.bar(h, [R[0], j + (k + 1) * ae, R[1]], [I[0], j + (k + 1) * ae, I[1]], 0.005, { seg: 4 }));
  }
  (o.cyl(h, 0.11, 0.11, 0.014, C, N + 0.007, G, { seg: 10 }), o.cyl(u, 0.05, 0.06, 0.1, C, N + 0.06, G, { seg: 10 }));
  let K = (le, R, I) => {
    (o.cyl(u, 0.016, 0.02, 0.07, le, A + 0.085, R, { seg: 8 }),
      o.cyl(h, 0.011, 0.011, 0.06, le, A + 0.15, R, { seg: 6 }),
      o.bar(u, [le, A + 0.17, R], [le + 0.02, I, R - 0.015], 0.005, { r2: 0.0018, seg: 5, caps: !0 }));
  };
  (K(0.4, -0.24, 3.15),
    K(0.26, -0.24, 2.72),
    o.cyl(u, 0.03, 0.03, 0.26, 0.42, A + 0.18, 0.18, { seg: 8 }),
    o.add(u, je(mr(0.03, 8, 4, es * 2, 0, es / 2), 0.42, A + 0.31, 0.18)));
  let ie = g1(
    [
      [0, 0],
      [0.06, 0.006],
      [0.12, 0.024],
      [0.18, 0.054],
      [0.215, 0.078],
      [0.222, 0.078],
      [0.185, 0.05],
      [0.12, 0.016],
      [0.06, -0.003],
      [0, -0.01],
    ],
    18,
  );
  (ie.computeVertexNormals(),
    l.add(f, je(ie, 0, 0.3, 0.02, [es / 2 - 0.12, 0, 0])),
    l.cyl(f, 0.022, 0.03, 0.2, 0, 0.1, 0, { seg: 8 }),
    l.box(f, 0.07, 0.1, 0.06, 0, 0.26, -0.02, { r: 0.01 }));
  for (let le of [0.5, 2.6, 4.7])
    l.bar(f, [Math.cos(le) * 0.2, 0.3 + Math.sin(le) * 0.2, 0.09], [0, 0.325, 0.25], 0.0045, { seg: 4 });
  l.cyl(f, 0.022, 0.016, 0.05, 0, 0.325, 0.25, { seg: 8, rot: [es / 2, 0, 0] });
  let F = [C, N + 0.11, G];
  (o.box(u, 0.9, 0.07, 0.03, 0, A - 0.06, M + 0.012, { r: 0.008 }),
    a.add(x, je(cn(0.84, 0.036), 0, A - 0.06, M + 0.0275)));
  for (let le = 1; le < 6; le++) o.add(u, je($e(0.008, 0.05, 0.006), -0.42 + le * 0.14, A - 0.06, M + 0.028));
  (o.box(u, 0.6, 0.06, 0.03, 0, A - 0.06, _ - 0.012, { r: 0.008 }),
    a.add(x, je(cn(0.54, 0.03), 0, A - 0.06, _ - 0.0275, [0, es, 0])));
  for (let le of [-1, 1])
    (o.box(u, 0.03, 1.2, 0.03, le * 0.5, 0.86, M, { r: 0.008, rot: [0, es / 4, 0] }),
      a.add(x, je(cn(0.014, 1.14), le * 0.5, 0.86, M + 0.0215, [0, (le * es) / 4, 0]).translate(le * 0.0152, 0, 0)),
      a.add(x, je(cn(0.014, 0.9), le * 0.5715, 1.06, 0.262, [0, (le * es) / 2, 0])));
  for (let le of [-1, 1])
    (o.box(u, 0.03, 0.06, 0.46, le * 0.587, A - 0.01, 0, { r: 0.008 }),
      a.add(x, je(cn(0.4, 0.032), le * 0.6025, A - 0.01, 0, [0, (le * es) / 2, 0])));
  (o.cyl(u, 0.028, 0.028, 0.02, C + 0.2, A + 0.06, G, { seg: 8 }),
    o.bar(h, [C + 0.2, A + 0.06, G], [C + 0.2, 2.64, G], 0.009, { seg: 6 }),
    a.add(x, je(ot(0.045, 0.045, 0.1, 10), C + 0.2, 2.69, G)),
    o.cyl(u, 0.05, 0.05, 0.014, C + 0.2, 2.747, G, { seg: 10 }),
    o.cyl(u, 0.05, 0.05, 0.014, C + 0.2, 2.633, G, { seg: 10 }),
    o.decal(Jn(i, 'rust_run'), 0.5, 0.5135, 0.3, 0.2, [0, es / 2, 0], 0.14),
    o.decal(Jn(i, 'grime_streak'), 0.6, -0.2, 1.2, _ - 0.001, [0, es, 0], 0.2));
  let X = o.group(),
    ne = new wt();
  ((ne.userData.noMerge = !0), (ne.name = 'relay_dynamic'), X.add(ne));
  let re = i.mats.emissive(16752680, 4);
  re = re.clone();
  let $ = new Qe(Ii(a.buckets.get(x).geos), re);
  (($.userData.noMerge = !0), ne.add($));
  let ue = r.group().children.slice();
  for (let le of ue) (le.position.set(D[0], D[1], D[2]), (le.userData.noMerge = !0), ne.add(le));
  let me = l.group().children.slice();
  for (let le of me) (le.position.set(F[0], F[1], F[2]), (le.userData.noMerge = !0), ne.add(le));
  let ee = new Ve(),
    B = (le, R) => {
      if (re.userData && typeof re.userData.setEmissive == 'function') {
        re.userData.setEmissive(le, R);
        return;
      }
      re.emissive && re.emissive.isColor && re.isMeshStandardMaterial
        ? (re.emissive.copy(le), (re.emissiveIntensity = R))
        : re.uniforms && re.uniforms.color && re.uniforms.color.value && re.uniforms.color.value.isColor
          ? (re.uniforms.color.value.copy(le).multiplyScalar(R),
            re.uniforms.intensity && (re.uniforms.intensity.value = 1))
          : re.color && re.color.isColor && re.color.copy(le).multiplyScalar(R);
    },
    P = 'live',
    V = (t % 7) * 0.9,
    Y = 0,
    L = 0.7,
    Z = 0,
    J = 0,
    oe = 0,
    fe = X.userData;
  if (
    ((fe.state = P),
    (fe.beacon = [C + 0.2, 2.68, G]),
    (fe.interact = [0, 1, 0.75]),
    (fe.emissiveMaterial = re),
    (fe.level = 0),
    (fe.setState = (le) => {
      (le !== 'live' && le !== 'cutting' && le !== 'cut') ||
        (le !== P &&
          ((P = le), (fe.state = le), le === 'cut' && ((Y = 0), (oe = 1.32), (J = 2.5)), le === 'live' && (oe = 0)));
    }),
    (fe.update = (le) => {
      ((le = Math.min(le || 0, 0.1)), (V += le));
      let R = 0,
        I = Kg,
        se = 0.7;
      if (P === 'live') R = 5.5 + 3 * Math.sin(V * 2.2);
      else if (P === 'cutting') {
        let ae = Math.sin(V * 2 * es * 5.5) > 0;
        ((R = ae ? 9 : 0.5), (I = ae ? kA : Kg), (se = 2.6 + Math.sin(V * 9) * 1.5));
      } else if (((Y += le), (I = LA), (se = 0), Y < 0.3)) R = 9;
      else if (Y < 2.6) {
        let ae = 1 - (Y - 0.3) / 2.3;
        R = 7 * ae * ae * (Math.sin(Y * 37) * Math.sin(Y * 13.3) > -0.2 ? 1 : 0.08);
      } else R = 0;
      if (
        ((fe.level = R),
        B(ee.copy(I), R),
        (L += (se - L) * Math.min(1, le * (P === 'cut' ? 1.6 : 3))),
        Math.abs(L) > 0.001)
      )
        for (let ae of me) ae.rotateY(L * le);
      if (Math.abs(oe - Z) > 1e-4 || Math.abs(J) > 0.001) {
        J += (-(Z - oe) * 30 - J * 3.2) * le;
        let ae = Z + J * le;
        (ae < 0 && ((ae = 0), (J = Math.abs(J) * 0.3)), ae > 1.9 && ((ae = 1.9), (J = -Math.abs(J) * 0.4)));
        let k = ae - Z;
        Z = ae;
        for (let ce of ue) ce.rotateY(-k);
      }
    }),
    e.state === 'cut')
  ) {
    fe.setState('cut');
    for (let le = 0; le < 80; le++) fe.update(0.05);
  } else (e.state === 'cutting' && fe.setState('cutting'), fe.update(0), P === 'live' && B(ee.copy(Kg), 6));
  return qi(X, 'relay_node', [1.2, 2.4, .8], [
    { min: [-0.68, 0, -0.48], max: [0.68, 0.16, 0.48], surface: 'concrete' },
    { min: [-0.57, 0.16, -0.32], max: [0.57, 1.67, 0.33], surface: 'metal' },
    { min: [-0.42, 1.67, -0.26], max: [-0.18, 2.5, -0.02], surface: 'metal', bulletOnly: !0 },
  ]);
}

export function harborProps(game) {
  const models = new Map();
  const _i = (name, build) => models.set(name, build);
  for (let i of ['container20', 'container40', 'container40hc']) _i(i, (e, t) => M3(e, i, t));
  _i('jersey_barrier', S3);
  _i('light_mast', T3);
  _i('fence_panel', A3);
  _i('guard_booth', R3);
  _i('gate_arm', C3);
  _i('bollard_mooring', P3);
  _i('bollard_post', I3);
  _i('sign_post', z3);
  _i('floodlight_stand', D3);
  _i('stairs_metal', k3);
  _i('catwalk', F3);
  _i('shelf_rack', U3);
  _i('reefer_unit', N3);
  _i('relay_node', B3);
  const shared = game.props;
  return {
    names: () => [...new Set([...shared.names(), ...models.keys()])],
    has: (name) => models.has(name) || shared.has(name),
    build(name, params = {}) {
      if (!models.has(name)) return shared.build(name, params);
      const node = models.get(name)(game, params);
      node.userData.prop = name;
      return node;
    },
  };
}

var At = Math.PI,
  tt = Math.PI / 2,
  zi = (i, e, t) => Math.min(t, Math.max(e, i));
function Za(i, e, t) {
  let n = Math.imul(i, 374761393) ^ Math.imul(e, 668265263) ^ Math.imul(t, 2147483647);
  return ((n = Math.imul(n ^ (n >>> 13), 1274126177)), ((n ^ (n >>> 16)) >>> 0) / 4294967296);
}
function gn(i, e = 0, t = 0) {
  let n = Math.floor(i),
    s = Math.floor(e),
    o = Math.floor(t),
    r = i - n,
    a = e - s,
    l = t - o;
  ((r = r * r * (3 - 2 * r)), (a = a * a * (3 - 2 * a)), (l = l * l * (3 - 2 * l)));
  let c = (u, h, f) => u + (h - u) * f;
  return c(
    c(c(Za(n, s, o), Za(n + 1, s, o), r), c(Za(n, s + 1, o), Za(n + 1, s + 1, o), r), a),
    c(c(Za(n, s, o + 1), Za(n + 1, s, o + 1), r), c(Za(n, s + 1, o + 1), Za(n + 1, s + 1, o + 1), r), a),
    l,
  );
}
function Mf(i, e, t, n) {
  let s = new nt();
  return (
    s.setAttribute('position', new et(new Float32Array(i), 3)),
    e && s.setAttribute('normal', new et(new Float32Array(e), 3)),
    s.setAttribute('uv', new et(new Float32Array(t), 2)),
    n && s.setIndex(n),
    e || s.computeVertexNormals(),
    s
  );
}
function us(i, e = 16) {
  let t = i.length,
    n = [],
    s = [],
    o = [],
    r = [],
    a = [],
    l = [],
    c = [],
    u = 0,
    h = 0;
  for (let f = 0; f < t; f++) {
    let p = 0,
      d = 0;
    if (f > 0) {
      let g = i[f][0] - i[f - 1][0],
        x = i[f][1] - i[f - 1][1],
        y = Math.hypot(g, x);
      y > 1e-6 && ((p += g / y), (d += x / y), (h += y));
    }
    if (f < t - 1) {
      let g = i[f + 1][0] - i[f][0],
        x = i[f + 1][1] - i[f][1],
        y = Math.hypot(g, x);
      y > 1e-6 && ((p += g / y), (d += x / y));
    }
    let v = Math.hypot(p, d) || 1;
    (a.push(d / v), l.push(-p / v), c.push(h), (u = Math.max(u, i[f][0])));
  }
  for (let f = 0; f < t; f++)
    for (let p = 0; p <= e; p++) {
      let d = (p / e) * At * 2,
        v = Math.cos(d),
        g = Math.sin(d);
      (n.push(i[f][0] * v, i[f][1], i[f][0] * g), s.push(a[f] * v, l[f], a[f] * g), o.push((p / e) * At * 2 * u, c[f]));
    }
  for (let f = 0; f < t - 1; f++)
    if (!(Math.hypot(i[f + 1][0] - i[f][0], i[f + 1][1] - i[f][1]) < 1e-6))
      for (let p = 0; p < e; p++) {
        let d = f * (e + 1) + p,
          v = d + e + 1,
          g = v + 1,
          x = d + 1;
        (i[f][0] > 1e-6 && r.push(d, v, x), i[f + 1][0] > 1e-6 && r.push(v, g, x));
      }
  return Mf(n, s, o, r);
}
function Ge(i, e, t, n = 0.008, s = 'center') {
  let o = [i / 2, e / 2, t / 2];
  n = Math.min(n, o[0] * 0.9, o[1] * 0.9, o[2] * 0.9);
  let r = [],
    a = [],
    l = [],
    c = [];
  for (let p = 0; p < 8; p++)
    for (let d = 0; d < 3; d++) {
      let v = [p & 1 ? 1 : -1, p & 2 ? 1 : -1, p & 4 ? 1 : -1],
        g = [0, 1, 2].map((x) => v[x] * (o[x] - (x !== d ? n : 0)));
      (r.push(g[0], g[1], g[2]),
        a.push(d === 0 ? v[0] : 0, d === 1 ? v[1] : 0, d === 2 ? v[2] : 0),
        d === 0 ? l.push(g[2], g[1]) : d === 1 ? l.push(g[0], g[2]) : l.push(g[0], g[1]));
    }
  let u = (p, d) => p * 3 + d,
    h = (p, d, v, g, x, y) => {
      let b = r[d * 3] - r[p * 3],
        m = r[d * 3 + 1] - r[p * 3 + 1],
        A = r[d * 3 + 2] - r[p * 3 + 2],
        _ = r[v * 3] - r[p * 3],
        M = r[v * 3 + 1] - r[p * 3 + 1],
        E = r[v * 3 + 2] - r[p * 3 + 2];
      (m * E - A * M) * g + (A * _ - b * E) * x + (b * M - m * _) * y >= 0 ? c.push(p, d, v) : c.push(p, v, d);
    };
  for (let p = 0; p < 3; p++) {
    let d = (p + 1) % 3,
      v = (p + 2) % 3;
    for (let g of [0, 1]) {
      let x = [
          [0, 0],
          [1, 0],
          [1, 1],
          [0, 1],
        ].map(([b, m]) => (g << p) | (b << d) | (m << v)),
        y = [0, 0, 0];
      ((y[p] = g ? 1 : -1), h(u(x[0], p), u(x[1], p), u(x[2], p), ...y), h(u(x[0], p), u(x[2], p), u(x[3], p), ...y));
    }
    for (let g of [0, 1])
      for (let x of [0, 1]) {
        let y = (g << d) | (x << v),
          b = y | (1 << p),
          m = [0, 0, 0];
        ((m[d] = g ? 1 : -1),
          (m[v] = x ? 1 : -1),
          h(u(y, d), u(b, d), u(b, v), ...m),
          h(u(y, d), u(b, v), u(y, v), ...m));
      }
  }
  for (let p = 0; p < 8; p++) h(u(p, 0), u(p, 1), u(p, 2), p & 1 ? 1 : -1, p & 2 ? 1 : -1, p & 4 ? 1 : -1);
  let f = Mf(r, a, l, c);
  return (s === 'bottom' && f.translate(0, e / 2, 0), f);
}
function eo(i, e, t, n = 0.03, s = 3, o = 3, r = 3, a = 'center') {
  let l = new un(i, e, t, s, o, r),
    c = l.attributes.position,
    u = l.attributes.normal,
    h = l.attributes.uv,
    f = i / 2,
    p = e / 2,
    d = t / 2;
  n = Math.min(n, f * 0.95, p * 0.95, d * 0.95);
  let v = (x, y, b) => {
      if (Math.abs(x) > y - 1e-6 || b < 3) return x;
      let m = (2 * y) / b;
      return (x * (y - n)) / (y - m);
    },
    g = new W();
  for (let x = 0; x < c.count; x++) {
    let y = v(c.getX(x), f, s),
      b = v(c.getY(x), p, o),
      m = v(c.getZ(x), d, r),
      A = zi(y, -(f - n), f - n),
      _ = zi(b, -(p - n), p - n),
      M = zi(m, -(d - n), d - n);
    (g.set(y - A, b - _, m - M),
      (Math.abs(y) > f - 1e-5 ? 1 : 0) + (Math.abs(b) > p - 1e-5 ? 1 : 0) + (Math.abs(m) > d - 1e-5 ? 1 : 0) >= 2 &&
        g.lengthSq() > 1e-12 &&
        (g.normalize(), (y = A + g.x * n), (b = _ + g.y * n), (m = M + g.z * n), u.setXYZ(x, g.x, g.y, g.z)),
      c.setXYZ(x, y, b, m));
    let w = Math.abs(u.getX(x)),
      S = Math.abs(u.getY(x)),
      z = Math.abs(u.getZ(x));
    w >= S && w >= z ? h.setXY(x, m, b) : S >= w && S >= z ? h.setXY(x, y, m) : h.setXY(x, y, b);
  }
  return (a === 'bottom' && l.translate(0, e / 2, 0), l);
}
function to(i, e) {
  let t = i.attributes.position,
    n = new W();
  for (let s = 0; s < t.count; s++) (n.fromBufferAttribute(t, s), e(n, s), t.setXYZ(s, n.x, n.y, n.z));
  return i;
}
function gr(i) {
  let e = i.attributes.position,
    t = i.index,
    n = e.count,
    s = new Map(),
    o = (f) => Math.round(e.getX(f) * 2e3) + ',' + Math.round(e.getY(f) * 2e3) + ',' + Math.round(e.getZ(f) * 2e3),
    r = new Array(n);
  for (let f = 0; f < n; f++) r[f] = o(f);
  let a = new W(),
    l = new W(),
    c = new W(),
    u = t ? t.count : n;
  for (let f = 0; f < u; f += 3) {
    let p = t ? t.getX(f) : f,
      d = t ? t.getX(f + 1) : f + 1,
      v = t ? t.getX(f + 2) : f + 2;
    (a.fromBufferAttribute(e, p),
      l.fromBufferAttribute(e, d),
      c.fromBufferAttribute(e, v),
      l.sub(a),
      c.sub(a),
      l.cross(c));
    for (let g of [p, d, v]) {
      let x = s.get(r[g]);
      (x || ((x = [0, 0, 0]), s.set(r[g], x)), (x[0] += l.x), (x[1] += l.y), (x[2] += l.z));
    }
  }
  let h = new Float32Array(n * 3);
  for (let f = 0; f < n; f++) {
    let p = s.get(r[f]) || [0, 1, 0],
      d = Math.hypot(p[0], p[1], p[2]) || 1;
    ((h[f * 3] = p[0] / d), (h[f * 3 + 1] = p[1] / d), (h[f * 3 + 2] = p[2] / d));
  }
  return (i.setAttribute('normal', new et(h, 3)), i);
}
function M1(i) {
  if (i.index) {
    let t = i.index.array;
    for (let n = 0; n < t.length; n += 3) {
      let s = t[n + 1];
      ((t[n + 1] = t[n + 2]), (t[n + 2] = s));
    }
  } else
    for (let t of Object.keys(i.attributes)) {
      let n = i.attributes[t],
        s = n.itemSize,
        o = n.array;
      for (let r = 0; r < n.count; r += 3)
        for (let a = 0; a < s; a++) {
          let l = o[(r + 1) * s + a];
          ((o[(r + 1) * s + a] = o[(r + 2) * s + a]), (o[(r + 2) * s + a] = l));
        }
    }
  let e = i.attributes.normal.array;
  for (let t = 0; t < e.length; t++) e[t] = -e[t];
  return i;
}
function ev(i, e) {
  let t = i.groups[e];
  if (!t) return i;
  let n = Array.from(i.index.array);
  (n.splice(t.start, t.count), i.setIndex(n));
  for (let s of i.groups) s.start > t.start && (s.start -= t.count);
  return ((t.count = 0), i);
}
var O3 = new Lt(),
  FA = new W(0, 1, 0),
  _1 = new W(),
  H3 = new Ye();
function vn(i, e, t = 0.02, n = 6, s = !1, o = t) {
  _1.set(e[0] - i[0], e[1] - i[1], e[2] - i[2]);
  let r = _1.length();
  _1.normalize();
  let a = ot(o, t, r, n, !s);
  return (
    O3.setFromUnitVectors(FA, _1),
    H3.compose(new W((i[0] + e[0]) / 2, (i[1] + e[1]) / 2, (i[2] + e[2]) / 2), O3, new W(1, 1, 1)),
    a.applyMatrix4(H3),
    a
  );
}
function Mo(i, e, { soft: t = 0.6, caps: n = !0 } = {}) {
  let s = i.length,
    o = [],
    r = [],
    a = [],
    l = [],
    c = e / 2,
    u = [],
    h = 0,
    f = [0];
  for (let d = 0; d < s; d++) {
    let v = i[d],
      g = i[(d + 1) % s],
      x = g[0] - v[0],
      y = g[1] - v[1],
      b = Math.hypot(x, y) || 1;
    (u.push([y / b, -x / b]), (h += b), f.push(h));
  }
  let p = (d, v) => {
    let g = u[d],
      x = u[(v + s) % s];
    if (g[0] * x[0] + g[1] * x[1] > Math.cos(t)) {
      let y = g[0] + x[0],
        b = g[1] + x[1],
        m = Math.hypot(y, b) || 1;
      return [y / m, b / m];
    }
    return g;
  };
  for (let d = 0; d < s; d++) {
    let v = i[d],
      g = i[(d + 1) % s],
      x = p(d, d - 1),
      y = p(d, d + 1),
      b = o.length / 3;
    (o.push(v[0], v[1], c, v[0], v[1], -c, g[0], g[1], -c, g[0], g[1], c),
      r.push(x[0], x[1], 0, x[0], x[1], 0, y[0], y[1], 0, y[0], y[1], 0),
      a.push(f[d], c, f[d], -c, f[d + 1], -c, f[d + 1], c),
      l.push(b, b + 1, b + 2, b, b + 2, b + 3));
  }
  if (n) {
    let d = Xs.triangulateShape(
      i.map((v) => new Ae(v[0], v[1])),
      [],
    );
    for (let v of [1, -1]) {
      let g = o.length / 3;
      for (let x of i) (o.push(x[0], x[1], v * c), r.push(0, 0, v), a.push(x[0], x[1]));
      for (let x of d) v > 0 ? l.push(g + x[0], g + x[1], g + x[2]) : l.push(g + x[0], g + x[2], g + x[1]);
    }
  }
  return Mf(o, r, a, l);
}
function vr(i, e, t = !0) {
  let n = i.length,
    s = [],
    o = [],
    r = [],
    a = 0,
    l = Math.hypot(e[0], e[1], e[2]) * 2;
  for (let p = 0; p < n; p++)
    (p && (a += Math.hypot(i[p][0] - i[p - 1][0], i[p][1] - i[p - 1][1], i[p][2] - i[p - 1][2])),
      s.push(i[p][0] - e[0], i[p][1] - e[1], i[p][2] - e[2], i[p][0] + e[0], i[p][1] + e[1], i[p][2] + e[2]),
      o.push(a, 0, a, l));
  for (let p = 0; p < n - 1; p++) {
    let d = p * 2;
    r.push(d, d + 1, d + 3, d, d + 3, d + 2);
  }
  let c = Mf(s, null, o, r);
  if (!t) return c;
  let u = c.clone(),
    h = u.index.array;
  for (let p = 0; p < h.length; p += 3) {
    let d = h[p + 1];
    ((h[p + 1] = h[p + 2]), (h[p + 2] = d));
  }
  let f = u.attributes.normal.array;
  for (let p = 0; p < f.length; p++) f[p] = -f[p];
  return Ii([c, u]);
}
function _f(i, e) {
  return new rn(i, e);
}
function UA(i, e, t, n = 4) {
  let s = [],
    o = [],
    r = [],
    a = [];
  for (let l = 0; l <= n; l++) {
    let c = ((l / n - 0.5) * e) / i,
      u = Math.sin(c),
      h = Math.cos(c);
    (s.push(i * u, -t / 2, i * h, i * u, t / 2, i * h), o.push(u, 0, h, u, 0, h), r.push(l / n, 0, l / n, 1));
  }
  for (let l = 0; l < n; l++) {
    let c = l * 2;
    a.push(c, c + 2, c + 3, c, c + 3, c + 1);
  }
  return Mf(s, o, r, a);
}
function ja(i, e, t = 6, n = 12, s = At * 2) {
  let o = new Ci(i, e, t, n, s),
    r = o.attributes.uv;
  for (let a = 0; a < r.count; a++) r.setXY(a, r.getX(a) * s * i, r.getY(a) * 2 * At * e);
  return o;
}
function Y3(i, e = 8, t = 6) {
  let n = new ls(i, e, t),
    s = n.attributes.uv;
  for (let o = 0; o < s.count; o++) s.setXY(o, s.getX(o) * 2 * At * i, s.getY(o) * At * i);
  return n;
}
function NA(i, e) {
  let t = i.attributes.position.count,
    n = i.attributes.color;
  if ((n || ((n = new et(new Float32Array(t * 3).fill(1), 3)), i.setAttribute('color', n)), e === 1 || e == null))
    return i;
  let s = n.array;
  if (typeof e == 'function') {
    let l = i.attributes.position;
    for (let c = 0; c < t; c++) {
      let u = e(l.getX(c), l.getY(c), l.getZ(c));
      typeof u == 'number'
        ? ((s[c * 3] *= u), (s[c * 3 + 1] *= u), (s[c * 3 + 2] *= u))
        : ((s[c * 3] *= u[0]), (s[c * 3 + 1] *= u[1]), (s[c * 3 + 2] *= u[2]));
    }
    return i;
  }
  let o = typeof e == 'number' ? e : e[0],
    r = typeof e == 'number' ? e : e[1],
    a = typeof e == 'number' ? e : e[2];
  for (let l = 0; l < t; l++) ((s[l * 3] *= o), (s[l * 3 + 1] *= r), (s[l * 3 + 2] *= a));
  return i;
}
var V3 = {
  red: ['paint_red', 1],
  blue: ['paint_blue', 1],
  green: ['paint_green', 1],
  yellow: ['paint_yellow', 1],
  orange: ['paint_orange', 1],
  white: ['paint_white', 1],
  grey: ['paint_grey', 1],
  teal: ['paint_teal', 1],
  rust: ['steel_rust', 1],
  black: ['paint_grey', [0.2, 0.2, 0.22]],
  olive: ['paint_green', [0.75, 0.8, 0.45]],
};
function Ja(i, e = 'blue') {
  return V3[i] || V3[e];
}
var pI = new Ye(),
  W3 = new Lt(),
  G3 = new In(),
  q3 = new W(),
  Qg = new W();
function BA({ p: i = [0, 0, 0], r: e = [0, 0, 0], s: t = 1 } = {}) {
  return (
    G3.set(e[0], e[1], e[2]),
    W3.setFromEuler(G3),
    q3.set(i[0], i[1], i[2]),
    typeof t == 'number' ? Qg.set(t, t, t) : Qg.set(t[0], t[1], t[2]),
    new Ye().compose(q3, W3, Qg)
  );
}
var Kn = class {
    constructor(e, t, n = 1) {
      ((this.G = e),
        (this.name = t),
        (this.seed = Math.abs(n | 0)),
        (this.rng = il((this.seed + 1) * 7919 + t.length * 131)),
        (this.b = new Map()),
        (this.stack = [new Ye()]));
    }
    push(e) {
      return (this.stack.push(this.stack[this.stack.length - 1].clone().multiply(BA(e))), this);
    }
    pop() {
      return (this.stack.pop(), this);
    }
    mat(e, t) {
      return this.G.mats.get(e, { vertexColors: !0, ...(t || {}) });
    }
    add(e, t, n, s = 1, { raw: o = !1, cast: r = !0 } = {}) {
      let a = typeof e == 'string' ? this.mat(e) : e;
      (n && Dc(t, n), t.applyMatrix4(this.stack[this.stack.length - 1]), o || NA(t, s));
      let l = a.uuid + (r ? 'c' : 'n'),
        c = this.b.get(l);
      return (c || ((c = { mat: a, geos: [], raw: o, cast: r }), this.b.set(l, c)), c.geos.push(t), this);
    }
    decal(e, t, n, s) {
      return this.add(e.material, _f(t, s || t / (e.aspect || 1)), n, 1, { raw: !0, cast: !1 });
    }
    label(e, t, n, s, o) {
      let r = this.G.mats.label(e, t),
        a = Math.min(n, s * (r.aspect || 1));
      return this.add(r.material, _f(a, a / (r.aspect || 1)), o, 1, { raw: !0, cast: !1 });
    }
    cdecal(e, t, n, s, o) {
      return this.add(e.material, UA(t, n, o || n / (e.aspect || 1)), s, 1, { raw: !0, cast: !1 });
    }
    finish({ size: e, colliders: t, grime: n = 1, surface: s } = {}) {
      let o = new wt(),
        r = this.seed * 3.71;
      for (let c of this.b.values()) {
        let u = Ii(c.geos);
        if (!c.raw && n > 0 && u.attributes.color) {
          let f = u.attributes.position,
            p = u.attributes.normal,
            d = u.attributes.color.array;
          for (let v = 0; v < f.count; v++) {
            let g = f.getX(v),
              x = f.getY(v),
              y = f.getZ(v),
              b = p.getY(v),
              m = gn(g * 1.9 + r, x * 1.9, y * 1.9 + 5.3),
              A = gn(g * 9 + 2.1, x * 9 + r, y * 9),
              _ = (0.82 + 0.18 * m) * (0.92 + 0.08 * A) * (0.76 + 0.24 * zi(b * 0.6 + 0.62, 0, 1)),
              M = zi(1 - x / 0.2, 0, 1);
            ((_ *= 1 - 0.42 * M * M * (0.55 + 0.45 * A)),
              (_ = 1 + (_ - 1) * n),
              (d[v * 3] *= _),
              (d[v * 3 + 1] *= _ * (1 - 0.05 * M * n)),
              (d[v * 3 + 2] *= _ * (1 - 0.12 * M * n)));
          }
        }
        let h = new Qe(u, c.mat);
        ((h.castShadow = c.cast), (h.receiveShadow = !0), o.add(h));
      }
      let a = Gi[this.name] || [1, 1, 1, '', 'metal'],
        l = e || [a[0], a[1], a[2]];
      return (
        (o.userData.size = l),
        (o.userData.colliders = t || [
          { min: [-l[0] / 2, 0, -l[2] / 2], max: [l[0] / 2, l[1], l[2] / 2], surface: s || a[4] },
        ]),
        o
      );
    }
  },
  X3 = new Map();
function wf(i, e) {
  let t = X3.get(i);
  return (t || ((t = e()), X3.set(i, t)), t.clone(!0));
}
var j3 = (i, e, t) => {
  let n = zi((t - i) / (e - i), 0, 1);
  return n * n * (3 - 2 * n);
};
function $3(i, e, t = 0, n = 0) {
  let s = new lt.PlaneGeometry(i, e),
    o = s.attributes.uv,
    r = s.attributes.position;
  for (let a = 0; a < o.count; a++) o.setXY(a, r.getX(a) + t, r.getY(a) + n);
  return s;
}
var w1 = { pz: [0, 0, 0], nz: [0, At, 0], px: [0, tt, 0], nx: [0, -tt, 0] };
function OA(i) {
  let t = [
    [0, 0.016],
    [0.262, 0.016],
    [0.262, 0.016],
    [0.268, 0.002],
    [0.288, 0],
    [0.295, 0.008],
    [0.295, 0.022],
    [0.284, 0.034],
  ];
  for (let n of [0.305, 0.595])
    t.push([0.283, n - 0.03], [0.291, n - 0.018], [0.297, n], [0.291, n + 0.018], [0.283, n + 0.03]);
  return (
    t.push([0.284, 0.866], [0.295, 0.878], [0.295, 0.892], [0.288, 0.9], [0.268, 0.898]),
    i
      ? t.push([0.268, 0.898], [0.272, 0.888], [0.272, 0.03], [0.272, 0.03], [0, 0.03])
      : t.push([0.262, 0.884], [0.262, 0.884], [0, 0.884]),
    t
  );
}
function HA(i, e, t) {
  let n = new Kn(i, 'barrel', t),
    s = n.rng,
    o = 22,
    [r, a] = Ja(e.color, 'blue');
  e.lying && n.push({ p: [-0.45, 0.297, 0], r: [0, 0, -tt] });
  let l = us(OA(!!e.open), o),
    c = [];
  for (let d = 0; d < 2 + (t % 2); d++)
    c.push([s() * At * 2, s.range(0.12, 0.78), s.range(0.07, 0.13), s.range(0.006, 0.014)]);
  (to(l, (d) => {
    let v = Math.hypot(d.x, d.z);
    if (v < 0.27) return;
    let g = Math.atan2(d.z, d.x);
    for (let x of c) {
      let y = Math.abs(g - x[0]) % (At * 2);
      y > At && (y = At * 2 - y);
      let b = Math.hypot(y * 0.285, d.y - x[1]);
      if (b < x[2]) {
        let m = 1 - (x[3] * (0.5 + 0.5 * Math.cos((At * b) / x[2]))) / v;
        ((d.x *= m), (d.z *= m));
      }
    }
  }),
    l.computeVertexNormals());
  let u = l.attributes.normal,
    h = l.attributes.position.count / (o + 1);
  for (let d = 0; d < h; d++) {
    let v = d * (o + 1),
      g = v + o,
      x = u.getX(v) + u.getX(g),
      y = u.getY(v) + u.getY(g),
      b = u.getZ(v) + u.getZ(g),
      m = Math.hypot(x, y, b) || 1;
    (u.setXYZ(v, x / m, y / m, b / m), u.setXYZ(g, x / m, y / m, b / m));
  }
  let f = t * 2.37,
    p = e.color === 'rust';
  return (
    n.add(r, l, null, (d, v, g) => {
      let x = Math.hypot(d, g),
        y = Math.atan2(g, d);
      if (x < 0.27) {
        let w = v > 0.5 ? 0.62 + 0.3 * gn(d * 9 + f, g * 9) : 0.6;
        return [w, w, w];
      }
      let b = Math.pow(gn(y * 2.6 + f, 3.1), 2.2),
        m = v > 0.6 ? (0.88 - v) / 0.28 : v > 0.31 ? (0.6 - v) / 0.29 : (0.31 - v) / 0.31,
        A = 1 - 0.55 * b * (1 - 0.6 * zi(m, 0, 1)),
        M = (x > 0.289 ? 1 : 0) * (0.35 + 0.65 * gn(y * 7 + f, v * 20)),
        E = [A * (1 - 0.25 * M), A * (1 - 0.42 * M), A * (1 - 0.55 * M)];
      return (typeof a != 'number' && ((E[0] *= a[0]), (E[1] *= a[1]), (E[2] *= a[2])), E);
    }),
    e.open ||
      (n.add('steel_galv', ot(0.036, 0.038, 0.016, 8), { p: [0.17, 0.891, 0.02] }, 0.8),
      n.add('steel_galv', ot(0.017, 0.018, 0.014, 8), { p: [-0.16, 0.89, -0.08] }, 0.8)),
    !p &&
      t % 3 !== 2 &&
      n.cdecal(i.mats.decal('hazard_flammable'), 0.2855, 0.15, { p: [0, 0.455, 0], r: [0, 0.9 + t, 0] }),
    t % 2 === 0 &&
      n.cdecal(
        i.mats.label('UN 1202', {
          color: p || e.color === 'white' || e.color === 'yellow' ? 'black' : 'white',
          font: 'stencil',
          distress: 0.5,
        }),
        0.2855,
        0.2,
        { p: [0, 0.74, 0], r: [0, 2.6 + t, 0] },
      ),
    n.finish(e.lying ? { size: [0.9, 0.6, 0.6] } : {})
  );
}
function S1(i, e, { broken: t = !1, stamp: n = !0, bevel: s = !1 } = {}) {
  let o = s ? (u, h, f) => Ge(u, h, f, 0.004) : (u, h, f) => $e(u, h, f),
    r = () => {
      let u = e.range(0.62, 1),
        h = e.range(0.9, 1);
      return [u, u * (0.93 + 0.07 * h), u * (0.82 + 0.18 * h)];
    },
    a = (u = 0.003) => e.range(-u, u);
  for (let [u, h] of [
    [-0.45, 0.1],
    [0, 0.145],
    [0.45, 0.1],
  ])
    i.add('wood_pallet', o(1.2, 0.022, h), { p: [a(), 0.011, u + a()], r: [0, a(0.006), 0] }, r());
  let l = (u, h, f = 0.012) => [
    [-u / 2 + f, -h / 2],
    [u / 2 - f, -h / 2],
    [u / 2, -h / 2 + f],
    [u / 2, h / 2 - f],
    [u / 2 - f, h / 2],
    [-u / 2 + f, h / 2],
    [-u / 2, h / 2 - f],
    [-u / 2, -h / 2 + f],
  ];
  for (let u of [-0.5275, 0, 0.5275])
    for (let h of [-0.45, 0, 0.45])
      i.add(
        'wood_pallet',
        Mo(l(0.145, h === 0 ? 0.145 : 0.1), 0.078, { caps: !1, soft: 0 }),
        { p: [u + a(), 0.061, h + a()], r: [-tt, a(0.03), 0] },
        r().map((f) => f * 0.8),
      );
  for (let u of [-0.5275, 0, 0.5275])
    i.add('wood_pallet', o(0.145, 0.022, 1), { p: [u + a(), 0.111, a()], r: [0, a(0.006), 0] }, r());
  if (
    ([
      [-0.4275, 0.145],
      [-0.215, 0.1],
      [0, 0.145],
      [0.215, 0.1],
      [0.4275, 0.145],
    ].forEach(([u, h], f) => {
      (t && f === 3) ||
        i.add('wood_pallet', o(1.2, 0.022, h), { p: [a(), 0.133, u + a(0.006)], r: [a(0.004), a(0.008), 0] }, r());
    }),
    n)
  ) {
    let u = i.G.mats.label('EUR', { color: 'black', font: 'sans', distress: 0.6 });
    (i.decal(u, 0.085, { p: [-0.5275, 0.062, 0.5015] }),
      i.decal(u, 0.085, { p: [0.5275, 0.062, -0.5015], r: [0, At, 0] }));
  }
}
function VA(i, e, t) {
  let n = new Kn(i, 'pallet', t);
  return (S1(n, n.rng, { broken: !!e.broken, bevel: !0 }), n.finish());
}
function WA(i, e) {
  let t = new Kn(i, 'pallet_stack', e.seed || 0),
    n = t.rng,
    s = zi(e.count | 0 || 8, 1, 12);
  for (let o = 0; o < s; o++) {
    let r = o === s - 1;
    (t.push({
      p: [o ? n.range(-0.028, 0.028) : 0, o * 0.144, o ? n.range(-0.022, 0.022) : 0],
      r: [0, n.range(-0.035, 0.035) + (n() < 0.3 ? At : 0) + (r ? n.range(-0.06, 0.06) : 0), 0],
    }),
      S1(t, n, { broken: !r && n() < 0.2, stamp: o % 3 === 0, bevel: r }),
      t.pop());
  }
  return t.finish({ size: [1.2, s * 0.144, 1] });
}
function E1(i, e, t, n, { detail: s = !0, label: o = 'FRAGILE', code: r = 'B4-117', skids: a = !0 } = {}) {
  let l = i.rng,
    c = i.G,
    u = 0.022,
    h = 0.07,
    f = a ? 0.07 : 0,
    p = t - f,
    d = f + p / 2,
    v = (z = 1) => {
      let H = l.range(0.7, 1) * z;
      return [H, H * l.range(0.92, 1), H * l.range(0.82, 0.95)];
    },
    g = s ? (z, H, O) => Ge(z, H, O, 0.004) : (z, H, O) => $e(z, H, O);
  if (a)
    for (let z of [-(e / 2 - 0.13), 0, e / 2 - 0.13])
      i.add('wood_pallet', Ge(0.09, f, n - 0.02, 0.006), { p: [z, f / 2, 0] }, v(0.6));
  i.add(
    'wood_dark',
    $e(e - 2 * u - 0.012, p - u - 0.012, n - 2 * u - 0.012),
    { p: [0, f + (p - u - 0.012) / 2 + 0.002, 0] },
    0.25,
  );
  let x = Math.max(3, Math.round(p / 0.125)),
    y = p / x;
  for (let z = 0; z < x; z++) {
    let H = f + y * (z + 0.5);
    for (let [O, q, U] of [
      ['pz', e, n / 2 - u],
      ['nz', e, n / 2 - u],
      ['px', n, e / 2 - u],
      ['nx', n, e / 2 - u],
    ]) {
      let T = U - l.range(0, 0.004),
        D = O === 'pz' ? [0, H, T] : O === 'nz' ? [0, H, -T] : O === 'px' ? [T, H, 0] : [-T, H, 0];
      i.add('wood_pallet', $3(q - 0.03, y - 0.005, l() * 3, l() * 3), { p: D, r: w1[O] }, v());
    }
  }
  let b = Math.max(3, Math.round(n / 0.13)),
    m = (n - 0.02) / b;
  for (let z = 0; z < b; z++)
    i.add(
      'wood_pallet',
      $3(e - 0.03, m - 0.005, l() * 3, l() * 3),
      { p: [0, t - u - l.range(0, 0.003), -n / 2 + 0.01 + m * (z + 0.5)], r: [-tt, 0, 0] },
      v(),
    );
  let A = Math.atan2(p - 2 * h, e - 2 * h),
    _ = Math.hypot(e - 2 * h, p - 2 * h);
  for (let z of [1, -1]) {
    let H = z * (n / 2 - u / 2);
    (i.add('wood_pallet', g(e, h, u), { p: [0, f + h / 2, H] }, v(0.85)),
      i.add('wood_pallet', g(e, h, u), { p: [0, t - h / 2, H] }, v(0.85)));
    for (let U of [1, -1]) i.add('wood_pallet', g(h, p - 2 * h, u), { p: [U * (e / 2 - h / 2), d, H] }, v(0.85));
    s &&
      i.add(
        'wood_pallet',
        Ge(_, h * 0.85, u * 0.8, 0.004),
        { p: [0, d, z * (n / 2 - u * 0.6)], r: [0, 0, z * A] },
        v(0.8),
      );
    let O = z * (e / 2 - u / 2),
      q = n - 2 * u;
    for (let U of [1, -1]) i.add('wood_pallet', g(u, p, h), { p: [O, d, U * (q / 2 - h / 2)] }, v(0.85));
    (i.add('wood_pallet', g(u, h, q - 2 * h), { p: [O, f + h / 2, 0] }, v(0.85)),
      i.add('wood_pallet', g(u, h, q - 2 * h), { p: [O, t - h / 2, 0] }, v(0.85)),
      i.add('wood_pallet', g(e, u, h), { p: [0, t - u / 2, z * (n / 2 - h / 2)] }, v(0.85)),
      i.add('wood_pallet', g(h, u, n - 2 * h), { p: [z * (e / 2 - h / 2), t - u / 2, 0] }, v(0.85)));
  }
  s && i.add('wood_pallet', Ge(h, u, n - 2 * h, 0.004), { p: [0, t - u / 2, 0] }, v(0.85));
  let M = 0.085,
    E = () => {
      let z = l.range(0.55, 0.9);
      return [z, z * 0.9, z * 0.8];
    };
  for (let z of [1, -1])
    for (let H of [1, -1])
      for (let O of s ? [1, 0] : [1]) {
        let q = O ? t - M / 2 : f + M / 2,
          U = E();
        (i.add('steel_galv', $e(M, M, 0.003), { p: [z * (e / 2 - M / 2), q, H * (n / 2 + 0.0015)] }, U),
          i.add('steel_galv', $e(0.003, M, M), { p: [z * (e / 2 + 0.0015), q, H * (n / 2 - M / 2)] }, U),
          O && i.add('steel_galv', $e(M, 0.003, M), { p: [z * (e / 2 - M / 2), t + 0.0015, H * (n / 2 - M / 2)] }, U));
      }
  let w = n / 2 - u + 0.003,
    S = Math.min(0.11, p * 0.15);
  (o &&
    (i.label(o, { color: 'black', font: 'stencil', distress: 0.25 }, e * 0.4, S, {
      p: [-e * 0.2, t - h - S * 0.95, w],
    }),
    i.label(o, { color: 'black', font: 'stencil', distress: 0.25 }, e * 0.4, S, {
      p: [e * 0.2, t - h - S * 0.95, -w],
      r: [0, At, 0],
    }),
    i.decal(c.mats.decal('arrow'), Math.min(0.14, p * 0.2), { p: [e * 0.27, f + h + p * 0.16, w], r: [0, 0, tt] })),
    r &&
      i.label(r, { color: 'black', font: 'stencil', distress: 0.3 }, n * 0.5, S * 0.9, {
        p: [e / 2 - u + 0.003, d + p * 0.12, 0],
        r: w1.px,
      }),
    s &&
      i.decal(c.mats.decal('logo_b'), Math.min(0.2, p * 0.25), {
        p: [-(e / 2 - u + 0.003), d - p * 0.05, 0],
        r: w1.nx,
      }));
}
function GA(i, e) {
  let t = new Kn(i, 'crate_wood', e.seed || 0);
  return (
    E1(t, 1.1, 1, 0.9, {
      label: e.label === void 0 ? ['FRAGILE', 'THIS SIDE UP', 'KEEP DRY', 'MACHINE PARTS'][t.seed % 4] : e.label,
      code: e.code || 'B4-' + [117, 204, 318][t.seed % 3],
    }),
    t.finish()
  );
}
function qA(i, e) {
  let t = new Kn(i, 'crate_stack', e.seed || 0),
    n = t.rng;
  E1(t, 1.2, 0.95, 1, { label: 'HEAVY', code: 'SLT 04' + (t.seed % 2) });
  let s = {
    x: n.range(-0.1, 0.02),
    z: n.range(-0.05, 0.05),
    th: (n() < 0.5 ? -1 : 1) * n.range(0.1, 0.16),
    L: 0.86,
    W: 0.72,
  };
  (t.push({ p: [s.x, 0.95, s.z], r: [0, s.th, 0] }),
    E1(t, s.L, 0.6, s.W, { detail: !1, skids: !1, label: 'FRAGILE', code: 'B4-204' }),
    t.pop());
  let o = { x: s.x + n.range(-0.05, 0.05), z: s.z + n.range(-0.04, 0.04), th: n.range(-0.12, 0.12) };
  (t.push({ p: [o.x, 1.55, o.z], r: [0, o.th, 0] }),
    E1(t, 0.55, 0.35, 0.45, { detail: !1, skids: !1, label: '', code: '' }),
    t.pop());
  let r = (a, l, c, u, h) => {
    let f = (a - l.x - h * u * Math.sin(c)) / Math.cos(c);
    return l.z - f * Math.sin(c) + h * u * Math.cos(c);
  };
  for (let a of [-0.2, 0.17]) {
    let c = [],
      u = (h) => [
        [a, 0.09, h * 0.506],
        [a, 0.956, h * 0.506],
        [a, 1.556, r(a, s, s.th, s.W / 2, h) + h * 0.006],
        [a, 1.906, r(a, o, o.th, 0.225, h) + h * 0.006],
      ];
    (c.push(...u(1), ...u(-1).reverse()),
      t.add('paint_orange', vr(c, [0.02, 0, 0]), null, [1, 0.8, 0.5]),
      t.add('steel_worn', Ge(0.06, 0.09, 0.025, 0.006), { p: [a, 0.62, 0.5 + 0.016] }, 0.8),
      t.add('steel_dark', vn([a - 0.035, 0.66, 0.53], [a + 0.035, 0.66, 0.53], 0.008, 6, !0), null, 0.8));
  }
  return t.finish();
}
function XA(i, e) {
  let t = new Kn(i, 'ibc_tote', e.seed || 0),
    n = t.rng,
    s = () => n.range(0.75, 1);
  for (let y of [-0.44, 0, 0.44]) t.add('steel_galv', $e(1.2, 0.028, 0.1), { p: [0, 0.014, y] }, s());
  for (let y of [-0.54, 0, 0.54])
    for (let b of [-0.44, 0, 0.44]) t.add('steel_galv', Ge(0.12, 0.074, 0.1, 0.008), { p: [y, 0.065, b] }, s() * 0.85);
  for (let y of [-0.48, 0.48]) t.add('steel_galv', Ge(1.2, 0.03, 0.04, 0.006), { p: [0, 0.115, y] }, s());
  for (let y of [-0.58, 0.58]) t.add('steel_galv', Ge(0.04, 0.03, 0.92, 0.006), { p: [y, 0.115, 0] }, s());
  t.add('steel_galv', $e(1.12, 0.012, 0.92), { p: [0, 0.124, 0] }, 0.6);
  let o = 1.1,
    r = 0.95,
    a = 0.9,
    l = 0.13 + r / 2,
    c = eo(o, r, a, 0.07, 8, 6, 8);
  (to(c, (y) => {
    let b = y.x / (o / 2),
      m = y.y / (r / 2),
      A = y.z / (a / 2),
      _ = Math.cos(tt * m) * Math.cos(tt * A),
      M = Math.cos(tt * b) * Math.cos(tt * A),
      E = Math.cos(tt * b) * Math.cos(tt * m);
    (Math.abs(b) > 0.9 && (y.x += Math.sign(b) * (0.016 * _ + 0.004 * Math.abs(Math.sin((y.y * At) / 0.22)) * _)),
      Math.abs(A) > 0.9 && (y.z += Math.sign(A) * (0.016 * E + 0.004 * Math.abs(Math.sin((y.y * At) / 0.22)) * E)),
      m > 0.9 && (y.y += 0.012 * M - 0.01 * Math.max(0, 1 - Math.hypot(y.x, y.z) / 0.3)));
  }),
    gr(c));
  let u = 0.13 + r * n.range(0.45, 0.8),
    h = t.seed * 1.3,
    f = t.mat('plastic_grey', { color: 14278096 });
  (t.add(f, c, { p: [0, l, 0] }, (y, b, m) => {
    let A = j3(u - 0.03, u + 0.03, b + 0.02 * gn(y * 3 + h, m * 3)),
      _ = 0.9 + 0.1 * gn(y * 6, b * 6 + h, m * 6);
    return [_ * (0.52 + 0.48 * A), _ * (0.6 + 0.4 * A), _ * (0.66 + 0.34 * A)];
  }),
    t.add(f, ot(0.12, 0.125, 0.03, 14), { p: [0, 0.13 + r + 0.005, 0] }, 0.9),
    t.add(
      'plastic_red',
      us(
        [
          [0.105, 0],
          [0.105, 0.042],
          [0.105, 0.042],
          [0.09, 0.05],
          [0, 0.05],
        ],
        14,
      ),
      { p: [0, 0.13 + r + 0.015, 0] },
      0.9,
    ));
  for (let y = 0; y < 8; y++) {
    let b = (y * At) / 4;
    t.add(
      'plastic_red',
      $e(0.012, 0.04, 0.02),
      { p: [Math.cos(b) * 0.108, 0.13 + r + 0.036, Math.sin(b) * 0.108], r: [0, -b, 0] },
      0.8,
    );
  }
  let p = 0.575,
    d = 0.475,
    v = 0.13,
    g = 1.1,
    x = 0.011;
  for (let y of [0.2, 0.42, 0.64, 0.86, g]) {
    let b = y === g ? 0.014 : x;
    for (let m of [1, -1])
      (t.add('steel_galv', vn([-p, y, m * d], [p, y, m * d], b, 5), null, s()),
        t.add('steel_galv', vn([m * p, y, -d], [m * p, y, d], b, 5), null, s()));
  }
  for (let y of [1, -1]) {
    for (let b = -0.46; b <= 0.461; b += 0.184)
      t.add('steel_galv', vn([b, v, y * (d - 0.012)], [b, g, y * (d - 0.012)], x, 5), null, s());
    for (let b = -0.36; b <= 0.361; b += 0.18)
      t.add('steel_galv', vn([y * (p - 0.012), v, b], [y * (p - 0.012), g, b], x, 5), null, s());
    t.add('steel_galv', vn([y * 0.28, g + 0.01, -d], [y * 0.28, g + 0.01, d], 0.013, 5), null, s());
  }
  return (
    t.add('aluminium', Ge(0.42, 0.3, 0.004, 0.0015), { p: [-0.1, 0.72, d + 0.014] }, 0.85),
    t.label('IBC 1000 L', { color: 'black', font: 'sans', distress: 0.2 }, 0.36, 0.06, { p: [-0.1, 0.8, d + 0.0175] }),
    t.decal(i.mats.decal(['hazard_flammable', 'hazard_general'][t.seed % 2]), 0.15, { p: [-0.19, 0.67, d + 0.0175] }),
    t.decal(i.mats.decal('numbers_0_9'), 0.2, { p: [0, 0.66, d + 0.0175] }),
    t.decal(i.mats.decal('leak_stain'), 0.3, { p: [p + 0.004, 0.3, 0.02], r: w1.px }),
    t.add('polymer_black', vn([0.52, 0.2, 0], [0.575, 0.2, 0], 0.05, 10, !0), null, 1),
    t.add('plastic_red', vn([0.575, 0.2, 0], [0.598, 0.2, 0], 0.045, 10, !0), null, 0.9),
    t.add('plastic_red', Ge(0.02, 0.022, 0.13, 0.005), { p: [0.55, 0.262, 0.02], r: [0, 0.4, 0] }, 0.9),
    t.add('polymer_black', ot(0.012, 0.012, 0.03, 6), { p: [0.55, 0.245, 0] }),
    t.finish()
  );
}
function Z3(i, e, t, n = 0) {
  let s = [],
    o = (2 * i) / e;
  for (let r = 0; r < e; r++) {
    let a = -i + r * o + 0.003,
      l = -i + (r + 1) * o - 0.003,
      c = [a, (a + l) / 2, l],
      u = [],
      h = [],
      f = [],
      p = [],
      d = (y) => Math.sqrt(Math.max(0, i * i - y * y)),
      v = t() * 2,
      g = t() * 2;
    for (let y of c)
      (u.push(y, -d(y), 0, y, d(y), 0), h.push(0, 0, 1, 0, 0, 1), f.push(-d(y) + v, y + g, d(y) + v, y + g));
    p.push(0, 2, 3, 0, 3, 1, 2, 4, 5, 2, 5, 3);
    let x = new lt.BufferGeometry();
    (x.setAttribute('position', new lt.BufferAttribute(new Float32Array(u), 3)),
      x.setAttribute('normal', new lt.BufferAttribute(new Float32Array(h), 3)),
      x.setAttribute('uv', new lt.BufferAttribute(new Float32Array(f), 2)),
      x.setIndex(p),
      s.push(x));
  }
  return s;
}
function YA(i, e) {
  let t = new Kn(i, 'cable_reel', e.seed || 0),
    n = t.rng,
    s = 0.65,
    o = s,
    r = 0.4,
    a = 0.045,
    l = (y = 1) => {
      let b = n.range(0.7, 1) * y;
      return [b, b * n.range(0.93, 1), b * n.range(0.85, 0.97)];
    },
    c = n.range(-0.5, 0.5);
  t.push({ p: [0, o, 0], r: [0, 0, c] });
  for (let y of [1, -1]) {
    for (let b of Z3(s - 0.004, 9, n))
      t.add('wood_dark', b, { p: [0, 0, y * (r + n.range(0, 0.003))], r: [0, y > 0 ? 0 : At, 0] }, l());
    for (let b of Z3(s - 0.004, 9, n))
      t.add('wood_dark', b, { p: [0, 0, y * (r - a)], r: [0, y > 0 ? At : 0, tt] }, l(0.8));
    (t.add('wood_dark', ot(s, s, a, 24, !0), { p: [0, 0, y * (r - a / 2)], r: [tt, 0, 0] }, l(0.75)),
      t.add('steel_dark', ot(0.105, 0.105, 0.008, 12), { p: [0, 0, y * (r + 0.006)], r: [tt, 0, 0] }, 0.9),
      t.add('polymer_black', ot(0.04, 0.04, 0.004, 10), { p: [0, 0, y * (r + 0.0105)], r: [tt, 0, 0] }, 0.3));
    for (let b = 0; b < 6; b++) {
      let m = (b * At) / 3 + 0.3;
      t.add(
        'steel_galv',
        ot(0.017, 0.017, 0.014, 6),
        { p: [Math.cos(m) * 0.3, Math.sin(m) * 0.3, y * (r + 0.006)], r: [tt, 0, 0] },
        n.range(0.5, 0.9),
      );
    }
    (t.label(
      y > 0 ? 'NYY-J 4x95 mm2  500 m' : e.marking || 'CHOKEPOINT',
      { color: 'white', font: 'stencil', distress: 0.45 },
      0.7,
      0.085,
      { p: [0, 0.4, y * (r + 0.006)], r: [0, y > 0 ? 0 : At, 0] },
    ),
      y > 0 && t.decal(i.mats.decal('arrow'), 0.2, { p: [0.36, -0.2, r + 0.006], r: [0, 0, -1.2] }));
  }
  let u = 16,
    h = r - a,
    f = (2 * h) / u,
    p = 0.47,
    d = [];
  for (let y = 0; y <= u; y++) (d.push([p - 0.017, -h + y * f]), y < u && d.push([p, -h + (y + 0.5) * f]));
  let v = t.seed * 0.7;
  (t.add('rubber', us(d, 20), { r: [tt, 0, 0] }, (y, b, m) => 0.7 + 0.5 * gn(Math.atan2(b, y) * 2 + v, m * 30)),
    t.pop());
  let g = 0.2,
    x = [];
  for (let y = 1.9; y >= -0.25; y -= 0.36)
    x.push([Math.cos(y) * (p + 0.012), o + Math.sin(y) * (p + 0.012), g + (1.9 - y) * 0.02]);
  (x.push(
    [0.53, 0.3, g + 0.05],
    [0.56, 0.08, g + 0.06],
    [0.5, 0.024, g + 0.02],
    [0.3, 0.022, g - 0.1],
    [0.05, 0.022, g - 0.02],
    [-0.2, 0.022, g + 0.06],
    [-0.38, 0.022, g - 0.05],
  ),
    t.add('rubber', Fn(x, 0.02, 6, !1, 0.5), null, 0.9),
    t.add('brass', vn([-0.38, 0.022, g - 0.05], [-0.41, 0.022, g - 0.07], 0.014, 6, !0), null, 0.9));
  for (let y of [r - a / 2, -(r - a / 2)])
    (t.add(
      'wood_pallet',
      Mo(
        [
          [0.14, 0],
          [0.37, 0],
          [0.37, 0.1],
        ],
        0.1,
        { soft: 0 },
      ),
      { p: [0, 0, y] },
      l(0.8),
    ),
      t.add(
        'wood_pallet',
        Mo(
          [
            [-0.37, 0],
            [-0.14, 0],
            [-0.37, 0.1],
          ],
          0.1,
          { soft: 0 },
        ),
        { p: [0, 0, y] },
        l(0.8),
      ));
  return t.finish();
}
function tv(i, e, t, n = 20) {
  let s = i - t,
    o = Math.min(0.011, s * 0.08),
    r = [
      [t, e * 0.18],
      [t + s * 0.45, e * 0.035],
      [i - s * 0.2, e * 0.02],
      [i - s * 0.06, e * 0.07],
      [i, e * 0.17],
      [i, e * 0.17],
      [i, e * 0.355],
      [i - o, e * 0.385],
      [i, e * 0.415],
      [i, e * 0.585],
      [i - o, e * 0.615],
      [i, e * 0.645],
      [i, e * 0.83],
      [i, e * 0.83],
      [i - s * 0.06, e * 0.93],
      [i - s * 0.2, e * 0.98],
      [t + s * 0.45, e * 0.965],
      [t, e * 0.82],
      [t, e * 0.82],
      [t, e * 0.18],
    ],
    a = us(r, n),
    l = a.attributes.uv,
    c = r.length,
    u = [0];
  for (let v = 1; v < c; v++) u.push(u[v - 1] + Math.hypot(r[v][0] - r[v - 1][0], r[v][1] - r[v - 1][1]));
  let h = (u[8] + u[9]) / 2,
    f = h - u[4],
    p = u[4] - u[0],
    d = Math.max(1, Math.round((2 * At * i) / 0.5)) * 0.5;
  for (let v = 0; v < c; v++) {
    let g = v >= c - 2 ? -(f + p) : u[v] - h,
      x = Math.abs(g),
      y = Math.sign(g) * (x <= f + 1e-6 ? (x / f) * 0.126 : 0.126 + Math.min(1, (x - f) / p) * 0.022);
    for (let b = 0; b <= n; b++) l.setXY(v * (n + 1) + b, (b / n) * d, y);
  }
  return a;
}
function $A(i, e) {
  let t = new Kn(i, 'tire_stack', e.seed || 0),
    n = t.rng,
    s = zi(e.count | 0 || 4, 1, 5);
  for (let o = 0; o < s; o++) {
    let r = tv(0.39, 0.25, 0.215, s > 4 ? 16 : 20),
      a = {
        p: [o ? n.range(-0.022, 0.022) : 0, o * 0.25 - (o ? 0.004 : 0), o ? n.range(-0.022, 0.022) : 0],
        r: [0, n() * 6, 0],
      },
      l = n.range(0.75, 1),
      c = o * 3.1;
    t.add('tire', r, a, (u, h, f) => {
      let p = Math.hypot(u - a.p[0], f - a.p[2]);
      return l * (p < 0.23 ? 0.5 : 0.8 + 0.2 * gn(Math.atan2(f, u) * 3 + c, p * 30));
    });
  }
  return t.finish({ size: [0.8, s * 0.25, 0.8] });
}
function ZA(i, e, t) {
  let n = new Kn(i, 'jerry_can', t),
    [s, o] = Ja(e.color, 'olive'),
    r = eo(0.336, 0.36, 0.156, 0.022, 3, 3, 3, 'bottom'),
    a = (x, y) => (y > 0.3 && x > 0.04 ? y - (x - 0.04) * 0.5 : y);
  (to(r, (x) => {
    ((x.y = a(x.x, x.y)), Math.abs(x.z) > 0.07 && Math.abs(x.x) < 0.14 && x.y > 0.04 && x.y < 0.3 && (x.z *= 1.02));
  }),
    r.computeVertexNormals(),
    n.add(s, r, null, o),
    n.add(
      s,
      Mo(
        [
          [-0.172, 0],
          [0.172, 0],
          [0.172, 0.297],
          [0.045, 0.364],
          [-0.172, 0.364],
        ],
        0.007,
        { soft: 0 },
      ),
      null,
      typeof o == 'number' ? 0.8 : o.map((x) => x * 0.8),
    ));
  let l = 0.24,
    c = 0.2,
    u = -0.025,
    h = 0.165,
    f = Math.hypot(l, c) - 0.02,
    p = Math.atan2(c, l);
  for (let x of [1, -1]) {
    let y = x * 0.079;
    for (let b of [1, -1]) n.add(s, Ge(l, 0.016, 0.007, 0.003), { p: [u, h + (b * c) / 2, y] }, o);
    for (let b of [1, -1]) n.add(s, Ge(0.016, c, 0.007, 0.003), { p: [u + (b * l) / 2, h, y] }, o);
    for (let b of [1, -1]) n.add(s, Ge(f, 0.018, 0.008, 0.003), { p: [u, h, y], r: [0, 0, b * p] }, o);
  }
  for (let x of [-0.042, 0, 0.042])
    n.add(
      s,
      Fn(
        [
          [-0.135, 0.35, x],
          [-0.125, 0.42, x],
          [-0.09, 0.44, x],
          [-0.02, 0.44, x],
          [0.01, 0.42, x],
          [0.02, 0.35, x],
        ],
        0.0105,
        5,
        !1,
        0.5,
      ),
      null,
      o,
    );
  let d = [0.1, 0.33, 0],
    v = [0.42, 0.9, 0],
    g = (x) => [d[0] + v[0] * x, d[1] + v[1] * x, 0];
  return (
    n.add(s, vn(g(-0.02), g(0.07), 0.03, 8, !0), null, o),
    n.add('steel_dark', vn(g(0.07), g(0.1), 0.036, 8, !0), null, 0.9),
    n.add('steel_galv', Ge(0.07, 0.008, 0.02, 0.002), { p: g(0.108), r: [0, 0, -0.44] }, 0.8),
    n.decal(i.mats.decal('hazard_flammable'), 0.055, { p: [0.125, 0.25, 0.0795] }),
    n.decal(i.mats.decal('hazard_flammable'), 0.055, { p: [-0.125, 0.25, -0.0795], r: [0, At, 0] }),
    n.finish()
  );
}
function jA(i, e, t) {
  let n = new Kn(i, 'traffic_cone', t),
    s = n.rng,
    o = t * 4.1;
  e.lying && (n.push({ p: [-0.34, 0.18, 0], r: [0, s() * 6, 0] }), n.push({ r: [0, 0, -tt + 0.16] }));
  let r = (h) => 0.128 + ((0.031 - 0.128) * (h - 0.05)) / (0.685 - 0.05);
  n.add('rubber', Ge(0.36, 0.03, 0.36, 0.008, 'bottom'), null, 0.9);
  let a = (h, f, p) => {
      let d = gn(Math.atan2(p, h) * 3 + o, f * 14);
      return d > 0.68 ? 0.45 : 0.85 + 0.15 * d;
    },
    l = (h, f, p = [], d = []) => us([...p, [r(h), h], [r(f), f], ...d], 16),
    c = n.mat('plastic_red', { color: 12734234 }),
    u = n.mat('plastic_grey', { color: 13224386 });
  return (
    n.add(
      c,
      l(0.05, 0.36, [
        [0.165, 0.03],
        [0.15, 0.04],
        [0.136, 0.05],
      ]),
      null,
      a,
    ),
    n.add(u, l(0.36, 0.5), null, (h, f, p) => 0.85 * a(h, f, p)),
    n.add(c, l(0.5, 0.56), null, a),
    n.add(u, l(0.56, 0.61), null, (h, f, p) => 0.85 * a(h, f, p)),
    n.add(
      c,
      l(
        0.61,
        0.685,
        [],
        [
          [0.028, 0.696],
          [0.018, 0.7],
          [0.018, 0.7],
          [0, 0.7],
        ],
      ),
      null,
      a,
    ),
    e.lying && (n.pop(), n.pop()),
    n.finish(e.lying ? { size: [0.72, 0.36, 0.36] } : {})
  );
}
function JA(i, e) {
  let t = new Kn(i, 'gas_cylinders', e.seed || 0),
    n = t.rng,
    s = 12,
    o = () => n.range(0.6, 0.9);
  t.add('diamond_plate', Ge(0.9, 0.016, 0.5, 0.004, 'bottom'), null, 0.8);
  for (let u of [-0.43, 0.43])
    (t.add('steel_dark', Ge(0.04, 1.14, 0.04, 0.005), { p: [u, 0.585, -0.225] }, o()),
      t.add('steel_dark', Ge(0.036, 0.036, 0.43, 0.005), { p: [u, 1.06, -0.01] }, o()),
      t.add('steel_dark', Ge(0.036, 0.036, 0.43, 0.005), { p: [u, 0.3, -0.01] }, o()),
      t.add('steel_dark', Ge(0.036, 0.32, 0.036, 0.005), { p: [u, 0.16, 0.19] }, o()),
      t.add('steel_galv', ja(0.016, 0.004, 4, 8), { p: [u - Math.sign(u) * 0, 1.06, 0.215], r: [0, tt, 0] }, 0.8));
  for (let u of [0.45, 1.06]) t.add('steel_dark', Ge(0.9, 0.04, 0.036, 0.005), { p: [0, u, -0.225] }, o());
  (t.add('paint_yellow', Ge(0.3, 0.2, 0.004, 0.001), { p: [0, 0.76, -0.245] }, 0.9),
    t.decal(i.mats.decal('hazard_flammable'), 0.15, { p: [0, 0.76, -0.2475], r: [0, At, 0] }));
  let r = [
      ['paint_red', 1],
      ['paint_white', 1],
      ['paint_blue', 1],
      ['paint_yellow', 1],
      ['paint_grey', 0.5],
    ],
    a = [
      ['paint_grey', 0.75],
      ['paint_grey', 0.55],
      ['paint_red', [0.55, 0.4, 0.4]],
      ['paint_blue', 0.8],
    ];
  for (let u = 0; u < 3; u++) {
    let h = (u - 1) * 0.272,
      f = 1 - n.range(0, 0.05),
      p = 0.115,
      d = r[(t.seed + u * 2) % r.length],
      v = a[(t.seed + u) % a.length],
      g = u * 5.3 + t.seed,
      x = n() * 6;
    (t.push({ p: [h, 0.016, 0.015 + n.range(-0.01, 0.01)], r: [0, x, 0], s: [1, f, 1] }),
      t.add(
        v[0],
        us(
          [
            [0, 0.012],
            [0.095, 0.012],
            [0.095, 0.012],
            [0.1, 0],
            [0.111, 0],
            [p, 0.008],
            [p, 0.4],
            [p, 0.8],
            [p, 1.22],
          ],
          s,
        ),
        null,
        (y, b, m) => {
          let A = gn(Math.atan2(m, y) * 3 + g, b * 5),
            _ = A > 0.7 ? 0.55 : 1,
            M = typeof v[1] == 'number' ? [v[1], v[1], v[1]] : v[1];
          return [M[0] * _, M[1] * _ * (A > 0.7 ? 0.85 : 1), M[2] * _ * (A > 0.7 ? 0.7 : 1)];
        },
      ),
      t.add(
        d[0],
        us(
          [
            [p, 1.22],
            [0.111, 1.285],
            [0.098, 1.34],
            [0.075, 1.385],
            [0.052, 1.41],
            [0.04, 1.42],
          ],
          s,
        ),
        null,
        d[1],
      ),
      t.add(
        'steel_dark',
        us(
          [
            [0.04, 1.42],
            [0.057, 1.42],
            [0.057, 1.42],
            [0.057, 1.448],
            [0.057, 1.448],
            [0.05, 1.452],
            [0.053, 1.53],
            [0.046, 1.565],
            [0.026, 1.585],
            [0, 1.588],
          ],
          s,
        ),
        null,
        0.8,
      ));
    for (let y of [0, At])
      t.add(
        'polymer_black',
        ot(0.016, 0.016, 0.004, 6),
        { p: [Math.cos(y) * 0.052, 1.5, Math.sin(y) * 0.052], r: [0, -y, tt] },
        0.2,
      );
    (u !== 1 &&
      t.cdecal(i.mats.decal(u ? 'hazard_general' : 'hazard_flammable'), p + 0.0015, 0.1, {
        p: [0, 1.08, 0],
        r: [0, n.range(-0.5, 0.5) - x, 0],
      }),
      t.cdecal(
        i.mats.label(['ACETYLENE', 'OXYGEN', 'ARGON', 'PROPANE'][(t.seed + u) % 4], {
          color: 'white',
          font: 'stencil',
          distress: 0.4,
        }),
        p + 0.0015,
        0.2,
        { p: [0, 0.86, 0], r: [0, n.range(-0.4, 0.4) - x, 0] },
      ),
      t.pop());
  }
  let l = 19,
    c = (u) => {
      let h = 0.215;
      for (let f = -1; f <= 1; f++) {
        let p = u - f * 0.272;
        Math.abs(p) < 0.115 && (h = Math.max(h, 0.015 + Math.sqrt(0.123 * 0.123 - p * p) + 0));
      }
      return Math.max(h, 0.1);
    };
  for (let u = 0; u < l; u++) {
    let h = u / (l - 1),
      f = -0.425 + 0.85 * h,
      p = Math.max(c(f), c(f - 0.03), c(f + 0.03)) + 0.004,
      d = 1.05 - 0.035 * Math.sin(At * ((h * 3) % 1)) - 0.01;
    t.add(
      'steel_galv',
      ja(0.017, 0.0045, 3, 6),
      { p: [f, d, p], r: [u % 2 ? tt : 0.15, 0, 0], s: [1.35, 1, 1] },
      n.range(0.6, 0.95),
    );
  }
  return t.finish();
}
function KA(i, e) {
  let t = new Kn(i, 'pipe_stack', e.seed || 0),
    n = t.rng,
    s = 0.1365,
    o = 0.012,
    r = 0.08,
    a = 14,
    l = (h = 1) => {
      let f = n.range(0.6, 0.95) * h;
      return [f, f * 0.95, f * 0.86];
    };
  for (let h of [-2.2, 0, 2.2]) {
    t.add(
      'wood_dark',
      Ge(0.11, r, 1.2, 0.008),
      { p: [h + n.range(-0.1, 0.1), r / 2, 0], r: [0, n.range(-0.03, 0.03), 0] },
      l(),
    );
    for (let f of [1, -1])
      t.add(
        'wood_pallet',
        Mo(
          f > 0
            ? [
                [0, 0],
                [0.158, 0],
                [0.158, 0.1],
              ]
            : [
                [-0.158, 0],
                [0, 0],
                [-0.158, 0.1],
              ],
          0.1,
          { soft: 0 },
        ),
        { p: [h, r, f * 0.44], r: [0, -tt, 0] },
        l(0.9),
      );
  }
  let c = [4, 3, 2],
    u = 2 * s * Math.sin(At / 3);
  c.forEach((h, f) => {
    for (let p = 0; p < h; p++) {
      let d = (p - (h - 1) / 2) * 2 * s,
        v = r + s + f * u,
        g = n.range(5.78, 5.92),
        x = n.range(-3, 3 - g) * 0.999 + 0,
        y = Math.max(-3, Math.min(3 - g, x)) + g / 2,
        b = n() < 0.7 ? 'steel_rust' : 'steel_dark',
        m = n() * 50,
        A = n.range(0.75, 1),
        _ = new lt.CylinderGeometry(s, s, g, a, 4, !0);
      {
        let w = _.attributes.uv,
          S = _.attributes.position;
        for (let z = 0; z < w.count; z++) w.setXY(z, w.getX(z) * 2 * At * s, S.getY(z));
      }
      let M = { p: [y, v, d], r: [n() * 6, 0, tt] };
      t.add(b, _, M, (w, S, z) => A * (0.75 + 0.35 * gn(w * 1.3 + m, z * 9, S * 9)));
      let E = M1(ot(s - o, s - o, g - 0.002, a, !0));
      t.add(
        'steel_rust',
        E,
        M,
        (w) => 0.16 + 0.5 * j3(g / 2 + Math.abs(y) - 0.9, g / 2 + Math.abs(y) + 0.2, Math.abs(w - y) + Math.abs(y)),
      );
      for (let w of [1, -1])
        t.add(
          b,
          us(
            w > 0
              ? [
                  [s, 0],
                  [s - o, 0],
                ]
              : [
                  [s - o, 0],
                  [s, 0],
                ],
            a,
          ),
          { p: [y + (w * g) / 2, v, d], r: [0, 0, -tt] },
          A * 1.1,
        );
    }
  });
  for (let h of [-1.35, 1.5]) {
    let p = 2 * s,
      d = r + s + 2 * u + s + 0.004,
      v = [],
      g = [
        [-(1.5 * p + s + 0.004), r + s],
        [-(0.5 * p + s * 0.5 + 0.004), r + s + 2 * u + s * 0.87],
        [-0.5 * p, d],
        [0.5 * p, d],
        [0.5 * p + s * 0.5 + 0.004, r + s + 2 * u + s * 0.87],
        [1.5 * p + s + 0.004, r + s],
        [1.5 * p, r - 0.004],
        [-1.5 * p, r - 0.004],
        [-(1.5 * p + s + 0.004), r + s],
      ];
    for (let x of g) v.push([h, x[1], x[0]]);
    (t.add('steel_dark', vr(v, [0.016, 0, 0]), null, 0.7),
      t.add('steel_galv', Ge(0.04, 0.012, 0.05, 0.003), { p: [h, d + 0.005, 0.03] }, 0.8));
  }
  return (
    t.cdecal(
      i.mats.label('API 5L X52  273.1 x 12.5  HEAT 40719', { color: 'white', font: 'stencil', distress: 0.5 }),
      s + 0.002,
      0.2,
      { p: [0.9, r + s + 2 * u, s], r: [-tt + 0.9, 0, tt] },
      1.6,
    ),
    t.finish()
  );
}
function J3(i) {
  (i('barrel', (e, t = {}) => {
    let n = Math.abs(t.seed | 0) % 4;
    return wf(`barrel|${t.color}|${!!t.lying}|${!!t.open}|${n}`, () => HA(e, t, n));
  }),
    i('pallet', (e, t = {}) => {
      let n = Math.abs(t.seed | 0) % 4;
      return wf(`pallet|${!!t.broken}|${n}`, () => VA(e, t, n));
    }),
    i('pallet_stack', (e, t = {}) => WA(e, t)),
    i('crate_wood', (e, t = {}) => GA(e, t)),
    i('crate_stack', (e, t = {}) => qA(e, t)),
    i('ibc_tote', (e, t = {}) => XA(e, t)),
    i('cable_reel', (e, t = {}) => YA(e, t)),
    i('tire_stack', (e, t = {}) => $A(e, t)),
    i('jerry_can', (e, t = {}) => {
      let n = Math.abs(t.seed | 0) % 2;
      return wf(`jerry|${t.color}|${n}`, () => ZA(e, t, n));
    }),
    i('traffic_cone', (e, t = {}) => {
      let n = Math.abs(t.seed | 0) % 3;
      return wf(`cone|${!!t.lying}|${n}`, () => jA(e, t, n));
    }),
    i('gas_cylinders', (e, t = {}) => JA(e, t)),
    i('pipe_stack', (e, t = {}) => KA(e, t)));
}
var Q3 = (i, e, t) => {
  let n = zi((t - i) / (e - i), 0, 1);
  return n * n * (3 - 2 * n);
};
function nv(i, e, t = 0, n = 0) {
  let s = new lt.PlaneGeometry(i, e),
    o = s.attributes.uv,
    r = s.attributes.position;
  for (let a = 0; a < o.count; a++) o.setXY(a, r.getX(a) + t, r.getY(a) + n);
  return s;
}
function QA(i, e) {
  let t = new Kn(i, 'tarp_cargo', e.seed || 0),
    n = t.rng,
    s = t.seed * 1.7,
    o = 0.144,
    r = [
      [-1.06, -0.12, -0.58, 0.58, n.range(0.98, 1.12)],
      [-0.06, 1.06, -0.58, 0.12, n.range(1.32, 1.42)],
      [0.02, 0.62, 0.16, 0.58, n.range(0.72, 0.86)],
      [0.66, 1.06, 0.18, 0.56, n.range(0.5, 0.62)],
    ];
  for (let N of [-0.6, 0.6]) (t.push({ p: [N, 0, 0], r: [0, 0, 0] }), S1(t, n, { stamp: !1 }), t.pop());
  for (let N of r) {
    let Q = N[1] - N[0],
      K = N[3] - N[2],
      ie = N[4] - o,
      F = (N[0] + N[1]) / 2,
      X = (N[2] + N[3]) / 2,
      ne = n.range(0.7, 0.95);
    (t.add('wood_pallet', Ge(Q, ie, K, 0.006), { p: [F, o + ie / 2, X] }, [ne, ne * 0.95, ne * 0.88]),
      t.add('wood_pallet', $e(Q + 0.012, 0.07, K + 0.012), { p: [F, o + 0.04, X] }, ne * 0.75));
  }
  let a = 1.9,
    l = 22,
    c = 14,
    u = -1.125,
    h = 1.125,
    f = -0.645,
    p = 0.645,
    d = 5,
    v = (N, Q) => {
      let K = 0.3;
      for (let ie of r) {
        let F = Math.max(ie[0] - N, 0, N - ie[1]),
          X = Math.max(ie[2] - Q, 0, Q - ie[3]),
          ne = Math.hypot(F, X);
        K = Math.max(K, ie[4] - 0.95 * ne - 0.9 * ne * ne);
      }
      return (
        K +
        0.016 +
        0.022 * gn(N * 5 + s, Q * 5) +
        0.008 * Math.sin(N * 23 + Q * 7 + s) +
        0.006 * Math.sin(Q * 31 - N * 5)
      );
    },
    g = [],
    x = [],
    y = [],
    b = (N, Q) => Q * (l + 1) + N;
  for (let N = 0; N <= c; N++)
    for (let Q = 0; Q <= l; Q++) {
      let K = u + ((h - u) * Q) / l,
        ie = f + ((p - f) * N) / c;
      (g.push(K, v(K, ie), ie), x.push(K * a, ie * a));
    }
  for (let N = 0; N < c; N++)
    for (let Q = 0; Q < l; Q++) {
      let K = b(Q, N),
        ie = b(Q + 1, N),
        F = b(Q + 1, N + 1),
        X = b(Q, N + 1);
      y.push(K, X, ie, ie, X, F);
    }
  let m = [];
  for (let N = 0; N < l; N++) m.push([N, 0, 0, -1]);
  for (let N = 0; N < c; N++) m.push([l, N, 1, 0]);
  for (let N = l; N > 0; N--) m.push([N, c, 0, 1]);
  for (let N = c; N > 0; N--) m.push([0, N, -1, 0]);
  let A = m.length,
    _ = (l + 1) * (c + 1),
    M = new Map(),
    E = n() * A;
  m.forEach((N, Q) => {
    M.set(N[0] + ',' + N[1], Q);
    let K = (N[0] === 0 || N[0] === l) && (N[1] === 0 || N[1] === c),
      ie = N[2],
      F = N[3];
    K && ((ie = N[0] === 0 ? -0.707 : 0.707), (F = N[1] === 0 ? -0.707 : 0.707));
    let X = b(N[0], N[1]),
      ne = g[X * 3],
      re = g[X * 3 + 1],
      $ = g[X * 3 + 2],
      ue = Math.abs(Q - E);
    ue = Math.min(ue, A - ue);
    let me = 0.17 + 0.07 * Math.sin(Q * 0.55 + s) + 0.07 * gn(Q * 0.31 + s, 2.2) + 0.3 * Math.exp((-ue * ue) / 14),
      ee = n() * 6;
    for (let B = 1; B <= d; B++) {
      let P = B / d,
        V = re + (me - re) * (0.25 * P + 0.75 * P * P) - (B === 1 ? 0.02 : 0),
        Y = (N[0] === 5 || N[0] === 16) && N[2] === 0 ? 0.035 * Math.sin(Math.PI * P) : 0,
        L =
          P * (0.04 * Math.sin(Q * 1.7 + ee * 0.2) + 0.028 * Math.sin(Q * 0.83 + 1.3 + s)) +
          0.02 * P * gn(Q * 0.8, B * 0.9 + s) -
          Y,
        Z = (B === 1 ? 0.028 : 0.04 + 0.03 * P) + L + (K ? 0.012 * P : 0),
        J = zi(ne + ie * Z, -1.2, 1.2),
        oe = zi($ + F * Z, -0.7, 0.7),
        fe = re - V;
      (g.push(J, V, oe), x.push((ne + ie * (Z + fe)) * a, ($ + F * (Z + fe)) * a));
    }
  });
  let w = (N, Q) => (Q === 0 ? b(m[N][0], m[N][1]) : _ + N * d + (Q - 1));
  for (let N = 0; N < A; N++)
    for (let Q = 0; Q < d; Q++) {
      let K = (N + 1) % A,
        ie = w(N, Q),
        F = w(K, Q),
        X = w(K, Q + 1),
        ne = w(N, Q + 1);
      y.push(ie, F, ne, F, X, ne);
    }
  let S = new lt.BufferGeometry();
  (S.setAttribute('position', new lt.BufferAttribute(new Float32Array(g), 3)),
    S.setAttribute('uv', new lt.BufferAttribute(new Float32Array(x), 2)),
    S.setIndex(y),
    S.computeVertexNormals());
  let z = S.attributes.normal,
    H = S.attributes.position,
    O = (N, Q) => [H.getX(N) + z.getX(N) * Q, H.getY(N) + z.getY(N) * Q, H.getZ(N) + z.getZ(N) * Q],
    q = [];
  for (let N of [5, 16]) {
    let Q = [],
      K = M.get(N + ',0'),
      ie = M.get(N + ',' + c);
    Q.push([H.getX(w(K, d)), 0.11, -0.52]);
    for (let F = d; F >= 1; F--) Q.push(O(w(K, F), 0.007));
    for (let F = 0; F <= c; F++) Q.push(O(b(N, F), 0.007));
    for (let F = 1; F <= d; F++) Q.push(O(w(ie, F), 0.007));
    (Q.push([H.getX(w(ie, d)), 0.11, 0.52]), q.push(Q));
  }
  let U = 6,
    T = [],
    D = M.get('0,' + U),
    C = M.get(l + ',' + U);
  T.push([-1.1, 0.1, H.getZ(w(D, d))]);
  for (let N = d; N >= 1; N -= 2) T.push(O(w(D, N), 0.012));
  for (let N = 0; N <= l; N += 2) T.push(O(b(N, U), 0.012));
  for (let N = 1; N <= d; N += 2) T.push(O(w(C, N), 0.012));
  (T.push([1.1, 0.1, H.getZ(w(C, d))]),
    t.add(t.mat('tarp', { doubleSide: !0 }), S, null, (N, Q, K) => {
      let ie = gn(N * 2.3 + s, Q * 2.3, K * 2.3),
        F = gn(N * 11, Q * 11, K * 11 + s);
      return (0.72 + 0.28 * ie) * (0.9 + 0.1 * F) * (0.8 + 0.2 * Q3(0.15, 0.6, Q));
    }));
  for (let N of q) {
    t.add('paint_orange', vr(N, [0.024, 0, 0]), null, [1, 0.82, 0.5]);
    let Q = N[N.length - 4];
    (t.add('steel_worn', Ge(0.065, 0.1, 0.03, 0.006), { p: [Q[0], Q[1], Q[2] + 0.014], r: [0.25, 0, 0] }, 0.8),
      t.add(
        'steel_dark',
        Ge(0.02, 0.09, 0.012, 0.003),
        { p: [Q[0] + 0.03, Q[1] + 0.06, Q[2] + 0.04], r: [0.9, 0, 0] },
        0.8,
      ));
  }
  t.add('rope', Fn(T, 0.009, 4, !1, 0.5), null, 0.85);
  let G = [2.4, 1.5, 1.4],
    j = Math.max(...r.map((N) => N[4])) + 0.04;
  return t.finish({ size: G, colliders: [{ min: [-1.2, 0, -0.7], max: [1.2, j, 0.7], surface: 'dirt' }] });
}
function eR(i, e, t, n) {
  let s = ev(eo(i, e, t, Math.min(e * 0.46, 0.075), 3, 3, 3), 3),
    o = n() * 9,
    r = n.range(-0.05, 0.05),
    a = n.range(0.4, 1);
  return (
    to(s, (l) => {
      let c = l.x / (i / 2),
        u = l.z / (t / 2),
        h = l.y / (e / 2),
        f = 1 - 0.22 * Math.pow(Math.abs(c), 2.5);
      ((l.z *= f * (h < 0 ? 1.05 : 1)),
        (l.y = (l.y + e / 2) * (1 - 0.3 * Math.pow(Math.abs(c), 3)) - e / 2),
        h > 0 && (l.y += 0.016 * Math.cos(tt * c) * Math.cos(tt * u)),
        (l.y -= a * 0.018 * Math.abs(c) * Math.abs(c) * (h > -0.9 ? 1 : 0) + r * l.x * 0.3));
      let p = gn(l.x * 9 + o, l.y * 9, l.z * 9 + o) - 0.5;
      ((l.x += p * 0.014), (l.z += p * 0.016), h > -0.9 && (l.y += p * 0.014));
    }),
    gr(s)
  );
}
function tR(i, e) {
  let t = new Kn(i, 'sandbags', e.seed || 0),
    n = t.rng,
    s = 0.18,
    o = zi(e.courses | 0 || 5, 1, 7),
    r = t.mat(K3[0], K3[1]),
    a = (l, c, u, h) => {
      let f = s * n.range(1.02, 1.12),
        p = n() < 0.3 ? n.range(0.55, 0.75) : n.range(0.82, 1),
        d = n() * 30,
        v = {
          p: [u[0] + n.range(-0.012, 0.012), u[1] + f / 2 - 0.004, u[2] + n.range(-0.012, 0.012)],
          r: [n.range(-0.03, 0.03), h + n.range(-0.06, 0.06), 0],
        };
      t.add(r, eR(l, f, c, n), v, (g, x, y) => {
        let b = gn(g * 7 + d, x * 7, y * 7);
        return [p * (0.85 + 0.15 * b), p * (0.84 + 0.15 * b), p * (0.8 + 0.16 * b)];
      });
      for (let g of [1, -1])
        t.add(
          r,
          vr(
            [
              [g * (l / 2 - 0.004), n.range(-0.008, 0.008), -c * 0.27],
              [g * (l / 2 - 0.002), n.range(-0.008, 0.008), c * 0.27],
            ],
            [g * 0.009, 0.001, 0],
          ),
          v,
          p * 0.9,
        );
    };
  for (let l = 0; l < o; l++) {
    let c = l * s,
      u = l === o - 1;
    if (l % 2 === 0)
      for (let h = 0; h < 3; h++)
        for (let f of [1, -1]) (u && h === 2 && f === 1 && o > 2) || a(0.655, 0.3, [(h - 1) * 0.655, c, f * 0.148], 0);
    else for (let h = 0; h < 5; h++) (u && h === 0 && o > 2) || a(0.585, 0.385, [(h - 2) * 0.392, c, 0], tt);
  }
  return t.finish({ size: [2, o * s, 0.6], surface: 'dirt' });
}
var K3 = ['glove_fabric', { color: 9207134 }];
function Oc(
  i,
  e,
  t,
  n,
  s,
  { crush: o = 0, damp: r = 0.3, open: a = !1, tape: l = !0, label: c = '', arrow: u = !1, tint: h = 1 } = {},
) {
  let f = i.rng,
    p = i.G,
    d = f() * 40;
  i.push(s);
  let v = (_) => {
      if (!o) return;
      let M = zi(_.y / t, 0, 1),
        E = M * M;
      ((_.y -=
        o *
        t *
        0.32 *
        E *
        (0.55 + 0.45 * Math.cos(((At * _.x) / e) * 0.9 + 0.5)) *
        (0.8 + 0.2 * Math.cos((At * _.z) / n))),
        (_.z *= 1 + 0.1 * o * Math.sin(At * M)),
        (_.x += 0.12 * o * t * M + 0.02 * o * Math.sin(At * M) * Math.sign(_.x)));
    },
    g = eo(e, t, n, 0.007, 4, 5, 4, 'bottom');
  (a && ev(g, 2), o && (to(g, v), gr(g)));
  let x = r * t,
    y = (_, M, E) => {
      let w = gn(_ * 6 + d, M * 3, E * 6 + d),
        S = Q3(x - 0.03, x + 0.04, M + 0.08 * (w - 0.5)),
        z = (0.86 + 0.14 * gn(_ * 13, M * 13 + d, E * 13)) * h;
      return [z * (0.5 + 0.5 * S), z * (0.47 + 0.53 * S), z * (0.42 + 0.58 * S)];
    };
  {
    let _ = g.attributes.position,
      M = new Float32Array(_.count * 3);
    for (let E = 0; E < _.count; E++) {
      let w = y(_.getX(E), _.getY(E), _.getZ(E));
      ((M[E * 3] = w[0]), (M[E * 3 + 1] = w[1]), (M[E * 3 + 2] = w[2]));
    }
    g.setAttribute('color', new lt.BufferAttribute(M, 3));
  }
  i.add('cardboard', g);
  let b = 0.0025;
  if (a) {
    let _ = Math.min(0.16, t * 0.6);
    i.add('cardboard', nv(e - 0.012, n - 0.012), { p: [0, t - _, 0], r: [-tt, 0, 0] }, 0.45 * h);
    for (let [E, w, S] of [
      [0, e, n / 2],
      [At, e, n / 2],
      [tt, n, e / 2],
      [-tt, n, e / 2],
    ])
      i.add(
        'cardboard',
        M1(nv(w - 0.012, _)),
        { p: [Math.sin(E) * (S - 0.006), t - _ / 2, Math.cos(E) * (S - 0.006)], r: [0, E, 0] },
        0.55 * h,
      );
    let M = (E, w, S) => {
      let z = Math.sin(S),
        H = Math.cos(S);
      return [E, w, z, H];
    };
    for (let E of [1, -1]) {
      let w = f.range(0.3, 1.9),
        S = n / 2 - 0.01;
      i.add(
        'cardboard',
        vr(
          [
            [0, t, (E * n) / 2],
            [0, t + Math.sin(w) * S * 0.5, E * (n / 2 + Math.cos(w) * S * 0.5)],
            [0, t + Math.sin(w) * S, E * (n / 2 + Math.cos(w) * S + 0.01)],
          ],
          [e / 2 - 0.004, 0, 0],
        ),
        null,
        0.9 * h,
      );
    }
    for (let E of [1, -1]) {
      let w = f.range(0.9, 2.3),
        S = n / 2 - 0.02;
      i.add(
        'cardboard',
        vr(
          [
            [(E * e) / 2, t, 0],
            [E * (e / 2 + Math.cos(w) * S), t + Math.sin(w) * S, 0],
          ],
          [0, 0, n / 2 - 0.004],
        ),
        null,
        0.82 * h,
      );
    }
  } else if (l) {
    let M = [];
    M.push([-e / 2 - b, t - 0.075, 0]);
    for (let w = 0; w <= 8; w++) M.push([(-0.5 + w / 8) * (e + 2 * b), t + b, 0]);
    M.push([e / 2 + b, t - 0.075, 0]);
    let E = new lt.Vector3();
    for (let w of M) (E.set(w[0], w[1], w[2]), v(E), (w[0] = E.x), (w[1] = E.y + (o ? 0.004 : 0)), (w[2] = E.z));
    i.add('polymer_tan', vr(M, [0, 0, 0.025], !1), null, 0.9);
  }
  let m = n / 2 + b,
    A = Math.min(0.055, t * 0.2);
  if (
    (c &&
      !o &&
      (i.label(c, { color: 'black', font: 'sans', distress: 0.3 }, e * 0.6, A, { p: [-e * 0.1, t * 0.62, m] }),
      i.add('paint_white', nv(0.11, 0.075), { p: [e * 0.26, t * 0.3, m - 0.001] }, 0.9, { cast: !1 }),
      i.decal(p.mats.decal('numbers_0_9'), 0.095, { p: [e * 0.26, t * 0.3, m + 6e-4] })),
    u && !o)
  )
    for (let _ of [1, -1])
      i.decal(p.mats.decal('arrow'), Math.min(0.09, t * 0.3), {
        p: [_ * (e / 2 + b), t * 0.55, _ * n * 0.2],
        r: [0, _ * tt, tt],
      });
  i.pop();
}
function nR(i, e) {
  let t = new Kn(i, 'cardboard_boxes', e.seed || 0),
    n = t.rng,
    s = () => n.range(-0.015, 0.015),
    o = () => n.range(0.82, 1);
  return (
    Oc(
      t,
      0.5,
      0.38,
      0.44,
      { p: [-0.23 + s(), 0, -0.16 + s()], r: [0, n.range(-0.05, 0.05), 0] },
      { damp: 0.45, label: 'FRAGILE', arrow: !0, tint: o() },
    ),
    Oc(
      t,
      0.42,
      0.33,
      0.4,
      { p: [0.26 + s(), 0, -0.17 + s()], r: [0, n.range(-0.08, 0.08), 0] },
      { damp: 0.5, label: 'KEEP DRY', tint: o() },
    ),
    Oc(
      t,
      0.46,
      0.28,
      0.4,
      { p: [-0.24 + s(), 0.38, -0.15 + s()], r: [0, n.range(-0.2, 0.2), 0] },
      { crush: 1, damp: 0.75, tint: o() * 0.92 },
    ),
    Oc(
      t,
      0.33,
      0.26,
      0.32,
      { p: [0.27 + s(), 0.33, -0.18 + s()], r: [0, n.range(-0.3, 0.3), 0] },
      { open: !0, damp: 0.1, label: '', arrow: !0, tint: o() },
    ),
    Oc(
      t,
      0.3,
      0.16,
      0.24,
      { p: [-0.26 + s(), 0.565, -0.16 + s()], r: [0.03, n.range(-0.5, 0.5), -0.09] },
      { damp: 0.2, label: 'HX-2291', tint: o() },
    ),
    Oc(
      t,
      0.36,
      0.26,
      0.3,
      { p: [0.06 + s(), 0.105, 0.2], r: [0.62, n.range(-0.25, 0.25), 0] },
      { damp: 0.9, crush: 0.25, tint: o() * 0.85 },
    ),
    t.finish()
  );
}
function eb(i) {
  (i('tarp_cargo', (e, t = {}) => QA(e, t)),
    i('sandbags', (e, t = {}) => tR(e, t)),
    i('cardboard_boxes', (e, t = {}) => nR(e, t)));
}
var tb = new lt.Quaternion(),
  iR = new lt.Vector3(0, 1, 0),
  T1 = new lt.Vector3(),
  nb = new lt.Matrix4();
function zr(i, e, t, n, s = 0.006, o = !1) {
  T1.set(e[0] - i[0], e[1] - i[1], e[2] - i[2]);
  let r = T1.length();
  T1.normalize();
  let a = o ? $e(t, r, n) : Ge(t, r, n, s);
  return (
    tb.setFromUnitVectors(iR, T1),
    nb.compose(new lt.Vector3((i[0] + e[0]) / 2, (i[1] + e[1]) / 2, (i[2] + e[2]) / 2), tb, new lt.Vector3(1, 1, 1)),
    a.applyMatrix4(nb),
    a
  );
}
var sR = (i) => {
  let e = 0;
  for (let t = 0; t < i.length; t++) {
    let n = i[t],
      s = i[(t + 1) % i.length];
    e += n[0] * s[1] - s[0] * n[1];
  }
  return e < 0 ? i.slice().reverse() : i;
};
function ib(i, e, t, n, s, o, r, a, l, c) {
  let u = tv(t, n, r, a);
  (i.push({ p: [e, t, o > 0 ? s - n / 2 : -(s - n / 2)], r: [o > 0 ? tt : -tt, 0, 0] }),
    i.push({ r: [0, c() * 6, 0] }));
  let h = c() * 20;
  i.add('tire', u, null, (p, d, v) => {
    let g = Math.hypot(p, v);
    return g < r + 0.01 ? 0.45 : 0.78 + 0.22 * gn(Math.atan2(v, p) * 3 + h, g * 30);
  });
  let f = n * 0.8;
  (i.add(
    'paint_yellow',
    us(
      [
        [r + 0.006, f + 0.012],
        [r - 0.012, f + 0.016],
        [r - 0.03, f - 0.02],
        [r * 0.62, f - 0.05],
        [r * 0.5, f - 0.02],
        [r * 0.42, f - 0.012],
        [0, f - 0.012],
      ],
      14,
    ),
    null,
    (p, d, v) => (Math.hypot(p, v) > r * 0.7 ? [0.55, 0.5, 0.42] : [0.8, 0.78, 0.7]),
  ),
    i.add(
      'steel_dark',
      us(
        [
          [0, n * 0.2],
          [r + 0.004, n * 0.2],
        ],
        10,
      ),
      null,
      0.4,
    ),
    i.add('steel_dark', ot(r * 0.2, r * 0.24, 0.035, 8), { p: [0, f, 0] }, 0.7));
  for (let p = 0; p < 6; p++) {
    let d = (p * At) / 3;
    i.add(
      'steel_galv',
      ot(0.011, 0.012, 0.016, 6),
      { p: [Math.cos(d) * r * 0.33, f - 0.006, Math.sin(d) * r * 0.33] },
      c.range(0.5, 0.8),
    );
  }
  (i.pop(), i.pop());
}
function oR(i, e) {
  let t = new Kn(i, 'forklift', e.seed || 0),
    n = t.rng,
    s = zi(+e.forksUp || 0, 0, 1),
    o = s * 1.5,
    r = o / 2,
    [a, l] = Ja(e.color, 'yellow'),
    c = (K = 1) => (typeof l == 'number' ? l * K : l.map((ie) => ie * K)),
    u = 'steel_dark',
    h = () => n.range(0.68, 0.95),
    f = e.number || ['04', '07', '12', '22'][t.seed % 4],
    p = 0.33,
    d = 0.23,
    v = 0.22,
    g = 0.47,
    x = 0.27,
    y = 0.18,
    b = -1.1,
    m = 0.46;
  for (let K of [1, -1]) (ib(t, v, p, d, g, K, 0.195, 24, 0, n), ib(t, b, x, y, m, K, 0.155, 20, 0, n));
  (t.add(u, vn([v, p, -0.4], [v, p, 0.4], 0.07, 8), null, 0.5),
    t.add(u, Ge(0.12, 0.1, 0.78, 0.01), { p: [b, x, 0] }, 0.5),
    t.add(u, Ge(1.95, 0.34, 0.68, 0.02), { p: [-0.425, 0.37, 0] }, 0.55));
  for (let K of [1, -1]) {
    (t.add(a, Ge(0.6, 0.3, 0.17, 0.02), { p: [-0.47, 0.4, K * 0.42] }, c(0.92)),
      t.add('diamond_plate', Ge(0.3, 0.012, 0.16, 0.003), { p: [-0.32, 0.556, K * 0.42] }, 0.7),
      t.add(u, ot(0.03, 0.03, 0.02, 8), { p: [-0.62, 0.56, K * 0.42] }, 0.6));
    let ie = [],
      F = p + 0.035,
      X = p + 0.06;
    for (let ne = 0; ne <= 7; ne++) {
      let re = 0.12 + ((At - 0.5) * ne) / 7;
      ie.push([v + Math.cos(re) * X, p + Math.sin(re) * X]);
    }
    for (let ne = 7; ne >= 0; ne--) {
      let re = 0.12 + ((At - 0.5) * ne) / 7;
      ie.push([v + Math.cos(re) * F, p + Math.sin(re) * F]);
    }
    t.add(a, Mo(ie, 0.27, { soft: 0.7 }), { p: [0, 0, K * 0.475] }, c(0.95));
  }
  t.add('diamond_plate', $e(0.66, 0.016, 0.68), { p: [0.2, 0.548, 0] }, 0.6);
  for (let K of [-0.12, 0.1]) t.add('rubber', Ge(0.1, 0.02, 0.07, 0.006), { p: [0.33, 0.6, K], r: [0, 0, 0.5] }, 0.8);
  let A = eo(0.62, 0.63, 1.12, 0.12, 3, 3, 3);
  (to(A, (K) => {
    if (K.y > 0.1) {
      let ie = (K.y - 0.1) / 0.215;
      K.x += 0.03 * ie * (K.x < 0 ? 1 : 0);
    }
  }),
    t.add(a, gr(A), { p: [-1.39, 0.915, 0] }, c(0.97)),
    t.add(a, Ge(0.56, 0.37, 0.64, 0.05), { p: [-1.4, 0.43, 0] }, c(0.85)),
    t.add('hazard_stripes', Ge(0.014, 0.085, 0.84, 0.004), { p: [-1.702, 0.77, 0] }, 0.95),
    t.label(f, { color: 'black', font: 'stencil', distress: 0.35 }, 0.4, 0.2, {
      p: [-1.703, 0.96, 0],
      r: [0, -tt, 0],
    }));
  for (let K of [1, -1])
    (t.add(i.mats.emissive(16722450, 0.16), Ge(0.012, 0.05, 0.11, 0.004), { p: [-1.69, 1.1, K * 0.37] }, 1, {
      raw: !0,
    }),
      t.add(u, Ge(0.016, 0.066, 0.126, 0.004), { p: [-1.684, 1.1, K * 0.37] }, 0.4),
      t.label(e.marking || 'QUAY', { color: 'black', font: 'sans', distress: 0.3 }, 0.42, 0.085, {
        p: [-1.39, 0.99, K * 0.5625],
        r: [0, K > 0 ? 0 : At, 0],
      }),
      t.add(u, Ge(0.06, 0.05, 0.02, 0.004), { p: [-1.67, 0.44, K * 0.05] }, 0.5));
  (t.add('steel_worn', ot(0.02, 0.02, 0.13, 8), { p: [-1.68, 0.44, 0] }, 0.7),
    t.add(a, Ge(0.98, 0.46, 0.94, 0.04), { p: [-0.59, 0.79, 0] }, c()));
  for (let K of [1, -1]) {
    (t.label(f, { color: 'black', font: 'stencil', distress: 0.35 }, 0.3, 0.19, {
      p: [-0.84, 0.8, K * 0.4715],
      r: [0, K > 0 ? 0 : At, 0],
    }),
      t.add(u, $e(0.34, 0.2, 0.004), { p: [-0.36, 0.8, K * 0.47] }, 0.2));
    for (let ie = 0; ie < 5; ie++)
      t.add(a, $e(0.34, 0.03, 0.006), { p: [-0.36, 0.72 + ie * 0.04, K * 0.474], r: [K * 0.5, 0, 0] }, c(0.85));
  }
  t.add(u, Ge(0.4, 0.05, 0.4, 0.01), { p: [-0.54, 1.045, 0] }, 0.5);
  let _ = eo(0.46, 0.1, 0.46, 0.04, 3, 3, 3);
  (to(_, (K) => {
    K.y > 0 && (K.y -= 0.018 * Math.cos(K.x * 5) * Math.cos(K.z * 5));
  }),
    t.add('rubber', gr(_), { p: [-0.53, 1.115, 0] }, 1));
  let M = eo(0.1, 0.5, 0.44, 0.04, 3, 4, 3);
  (to(M, (K) => {
    K.x > 0 && (K.x -= 0.02 * Math.cos(K.z * 5.5));
  }),
    t.add('rubber', gr(M), { p: [-0.8, 1.39, 0], r: [0, 0, 0.16] }, 1));
  for (let K of [1, -1]) t.add(u, zr([-0.78, 1.08, K * 0.24], [-0.82, 1.3, K * 0.24], 0.03, 0.012, 0.004), null, 0.5);
  t.add(
    a,
    Mo(
      [
        [0.2, 0.55],
        [0.54, 0.55],
        [0.54, 1],
        [0.46, 1.12],
        [0.3, 1.14],
        [0.21, 1.02],
      ],
      0.7,
      { soft: 0.5 },
    ),
    null,
    c(),
  );
  let E = Math.atan2(0.12, 0.09);
  (t.push({ p: [0.253, 1.082, 0], r: [0, 0, E] }),
    t.add(u, Ge(0.012, 0.13, 0.44, 0.004), { p: [-0.006, 0, 0] }, 0.45),
    t.add(i.mats.emissive(9429168, 0.3), _f(0.09, 0.05), { p: [-0.0135, 0.01, 0.1], r: [0, -tt, 0] }, 1, {
      raw: !0,
      cast: !1,
    }),
    t.decal(i.mats.decal('csc_plate'), 0.09, { p: [-0.0135, 0, -0.12], r: [0, -tt, 0] }),
    t.add('plastic_red', ot(0.016, 0.016, 0.02, 8), { p: [-0.02, 0, 0.19], r: [0, 0, tt] }, 0.9),
    t.add('steel_bare', ot(0.009, 0.009, 0.02, 6), { p: [-0.018, -0.03, -0.01], r: [0, 0, tt] }, 0.9),
    t.pop());
  let w = [0.3, 1.1, 0.04],
    S = [0.1, 1.31, 0.04];
  (t.add(u, vn(w, S, 0.024, 8), null, 0.5),
    t.push({ p: S, r: [0, 0, Math.atan2(S[1] - w[1], S[0] - w[0])] }),
    t.add('rubber', ja(0.165, 0.014, 6, 18), { r: [0, tt, 0] }, 1));
  for (let K = 0; K < 3; K++) {
    let ie = (K * At * 2) / 3 + 0.5;
    t.add(u, vn([-0.01, 0, 0], [0, Math.cos(ie) * 0.16, Math.sin(ie) * 0.16], 0.009, 5), null, 0.5);
  }
  (t.add(u, ot(0.035, 0.04, 0.03, 10), { p: [-0.005, 0, 0], r: [0, 0, tt] }, 0.5),
    t.add('rubber', ot(0.016, 0.014, 0.045, 8), { p: [0.03, 0.16, 0.02], r: [0, 0, tt] }, 1),
    t.pop());
  for (let K = 0; K < 3; K++) {
    let ie = -0.2 - K * 0.055,
      F = [0.33, 1.12, ie],
      X = [0.25 - K * 0.012, 1.3 - K * 0.01, ie - 0.01];
    (t.add('steel_bare', vn(F, X, 0.007, 5), null, 0.8), t.add('rubber', Y3(0.02, 7, 5), { p: X }, 1));
  }
  {
    let K = [0.3, 1.1, 0.27],
      ie = [0.2, 1.24, 0.29];
    (t.add('steel_bare', vn(K, ie, 0.008, 5), null, 0.8),
      t.add('plastic_red', ot(0.016, 0.016, 0.07, 7), { p: ie, r: [0, 0, 0.6] }, 0.9));
  }
  let z = 2.045,
    H = [];
  for (let K of [1, -1]) {
    let ie = [0.47, 1.08, K * 0.4],
      F = [0.27, z, K * 0.46],
      X = [-1, 1, K * 0.44],
      ne = [-0.95, z, K * 0.46];
    (t.add(u, zr(ie, F, 0.06, 0.05, 0.01), null, h()),
      t.add(u, zr(X, ne, 0.06, 0.05, 0.01), null, h()),
      t.add(u, zr([0.3, z, K * 0.46], [-0.98, z, K * 0.46], 0.05, 0.06, 0.01), null, h()),
      t.add(u, Ge(0.09, 0.012, 0.08, 0.003), { p: [0.47, 1.085, K * 0.4] }, 0.5),
      t.add(u, Ge(0.09, 0.012, 0.08, 0.003), { p: [-1, 1.024, K * 0.44] }, 0.5));
    let re = 0.36,
      $ = 1.66;
    (t.add(u, eo(0.085, 0.1, 0.13, 0.02, 3, 3, 3), { p: [re + 0.045, $, K * 0.47] }, 0.45),
      t.add(i.mats.emissive(16773330, 0.7), Ge(0.006, 0.075, 0.105, 0.002), { p: [re + 0.089, $, K * 0.47] }, 1, {
        raw: !0,
      }),
      t.add(u, vn([0.385, 1.5, K * 0.42], [0.42, 1.52, K * 0.57], 0.008, 5), null, 0.5),
      t.add(u, Ge(0.022, 0.17, 0.1, 0.006), { p: [0.42, 1.52, K * 0.573], r: [0, K * 0.25, 0] }, 0.5),
      t.add('steel_bare', $e(0.002, 0.15, 0.084), { p: [0.408, 1.52, K * 0.57], r: [0, K * 0.25, 0] }, 1),
      H.push(
        { min: [-1.03, 1, K > 0 ? 0.41 : -0.5], max: [-0.92, z, K > 0 ? 0.5 : -0.41], surface: 'metal' },
        { min: [0.24, 1.08, K > 0 ? 0.37 : -0.5], max: [0.5, z, K > 0 ? 0.5 : -0.37], surface: 'metal' },
      ));
  }
  for (let K of [0.28, -0.96]) t.add(u, Ge(0.05, 0.06, 0.92, 0.01), { p: [K, z, 0] }, h());
  for (let K = 0; K < 8; K++) t.add(u, Ge(0.03, 0.028, 0.9, 0.006), { p: [-0.83 + K * 0.139, z + 0.012, 0] }, h());
  (t.add(
    u,
    Fn(
      [
        [0.44, 1.2, 0.44],
        [0.47, 1.25, 0.49],
        [0.41, 1.55, 0.5],
        [0.36, 1.6, 0.455],
      ],
      0.011,
      5,
      !1,
      0.5,
    ),
    null,
    0.5,
  ),
    t.add(u, ot(0.045, 0.05, 0.03, 10), { p: [-0.86, z + 0.045, 0.3] }, 0.5),
    t.add(
      i.mats.emissive(16747026, 0.9),
      us(
        [
          [0.04, 0],
          [0.04, 0.06],
          [0.03, 0.082],
          [0, 0.09],
        ],
        10,
      ),
      { p: [-0.86, z + 0.06, 0.3] },
      1,
      { raw: !0 },
    ));
  let O = -1.4,
    q = 1.23 + 0.05 + 0.155;
  for (let K of [-0.2, 0.2])
    (t.add(u, Ge(0.3, 0.07, 0.04, 0.008), { p: [O, 1.262, K] }, 0.5),
      t.add(u, ot(0.159, 0.159, 0.035, 16, !0), { p: [O, q, K], r: [tt, 0, 0] }, 0.35));
  (t.add(
    'steel_galv',
    us(
      [
        [0, -0.37],
        [0.08, -0.36],
        [0.132, -0.33],
        [0.155, -0.27],
        [0.155, 0.27],
        [0.132, 0.33],
        [0.08, 0.36],
        [0, 0.37],
      ],
      16,
    ),
    { p: [O, q, 0], r: [tt, 0, 0] },
    (K, ie, F) => 0.8 + 0.2 * gn(K * 8, ie * 8, F * 8),
  ),
    t.add('steel_galv', ot(0.09, 0.09, 0.07, 12, !0), { p: [O, q, 0.39], r: [tt, 0, 0] }, 0.7),
    t.add('steel_galv', ot(0.02, 0.02, 0.05, 8), { p: [O, q, 0.39], r: [tt, 0, 0] }, 0.9),
    t.add(
      'rubber',
      Fn(
        [
          [O, q, 0.41],
          [O + 0.05, q - 0.02, 0.46],
          [O + 0.2, q - 0.15, 0.44],
          [-1.07, 1.1, 0.38],
          [-1, 0.98, 0.36],
        ],
        0.012,
        5,
        !1,
        0.5,
      ),
      null,
      1,
    ),
    t.push({ p: [O, q, 0], r: [0, 0, 0.7] }),
    t.cdecal(i.mats.decal('hazard_flammable'), 0.157, 0.12, { p: [0, 0, -0.05], r: [-tt, 0, 0] }),
    t.cdecal(i.mats.label('LPG', { color: 'red', font: 'stencil', distress: 0.3 }), 0.157, 0.16, {
      p: [0, 0, 0.14],
      r: [-tt, 0, 0],
    }),
    t.pop());
  let U = 0.6,
    T = 0.73,
    D = 0.375,
    C = 0.08,
    G = 2.02;
  for (let K of [1, -1]) {
    let ie = K * D,
      F = [
        [U, ie],
        [T, ie],
        [T, ie - K * 0.065],
        [T - 0.014, ie - K * 0.065],
        [T - 0.014, ie - K * 0.014],
        [U + 0.014, ie - K * 0.014],
        [U + 0.014, ie - K * 0.065],
        [U, ie - K * 0.065],
      ];
    (t.add(u, Mo(sR(F.map((P) => [P[0], -P[1]])), G - C, { soft: 0 }), { p: [0, (C + G) / 2, 0], r: [-tt, 0, 0] }, h()),
      t.add(u, Ge(0.085, 1.86, 0.036, 0.006), { p: [0.665, 0.13 + r + 0.93, K * 0.335] }, h() * 1.25),
      t.decal(i.mats.decal('hazard_general'), 0.1, { p: [0.665, 1.3, K * (D + 0.002)], r: [0, K > 0 ? 0 : At, 0] }));
    let X = [0.36, 0.66, K * 0.3],
      ne = [0.6, 0.86, K * 0.33],
      re = [0.5, 0.777, K * 0.317];
    (t.add(u, vn(X, re, 0.034, 8, !0), null, 0.55), t.add('steel_bare', vn(re, ne, 0.018, 6), null, 1));
    let $ = K * 0.13,
      ue = 1.9 + r,
      me = 0.055,
      ee = [
        [0.725, 0.5 + o, $],
        [0.725, ue, $],
      ];
    for (let P = 0.5; P < At; P += 0.55) ee.push([0.67 + Math.cos(P) * me, ue + Math.sin(P) * me, $]);
    ee.push([0.615, ue, $], [0.615, 1, $]);
    let B = 0;
    for (let P = 0; P < ee.length - 1; P++) {
      let V = ee[P],
        Y = ee[P + 1],
        L = Math.hypot(Y[0] - V[0], Y[1] - V[1]),
        Z = Math.max(1, Math.round(L / 0.058));
      for (let J = 0; J < Z; J++, B++) {
        let oe = J / Z,
          fe = (J + 0.86) / Z,
          le = (R) => [V[0] + (Y[0] - V[0]) * R, V[1] + (Y[1] - V[1]) * R, $];
        t.add('steel_worn', zr(le(oe), le(fe), 0.011, B % 2 ? 0.034 : 0.022, 0, !0), null, B % 2 ? 0.55 : 0.75);
      }
    }
    t.add(u, ot(me - 0.006, me - 0.006, 0.04, 12), { p: [0.67, ue, $], r: [tt, 0, 0] }, 0.7);
  }
  (t.add(u, Ge(0.04, 0.09, 0.78, 0.008), { p: [U - 0.012, 1.96, 0] }, h()),
    t.add(u, Ge(0.04, 0.12, 0.78, 0.008), { p: [U - 0.012, 0.42, 0] }, h()),
    t.add(u, Ge(0.07, 0.09, 0.66, 0.008), { p: [0.665, 1.99 + r, 0] }, h()),
    t.add(u, ot(0.048, 0.048, 1.15, 10), { p: [0.645, 0.72, 0] }, 0.6),
    t.add(u, ot(0.055, 0.055, 0.05, 10), { p: [0.645, 1.3, 0] }, 0.5),
    t.add('steel_bare', ot(0.027, 0.027, 0.64 + r, 8, !0), { p: [0.645, 1.31 + (0.64 + r) / 2, 0] }, 1),
    t.label('MAX 2500 kg', { color: 'yellow', font: 'stencil', distress: 0.3 }, 0.5, 0.05, {
      p: [U - 0.033, 0.42, 0],
      r: [0, -tt, 0],
    }));
  for (let K of [0.21, 0.245])
    t.add(
      'rubber',
      Fn(
        [
          [0.6, 1.25, K],
          [0.59, 1.65 + r * 0.6, K],
          [0.655, 1.86 + r, K + 0.005],
          [0.735, 1.6 + r * 1.2, K],
          [0.74, 0.56 + o, K],
        ],
        0.011,
        5,
        !1,
        0.5,
      ),
      null,
      1,
    );
  t.push({ p: [0, o, 0] });
  let j = 0.06;
  for (let K of [j + 0.12, j + 0.5]) t.add(u, Ge(0.04, 0.1, 1.02, 0.008), { p: [0.755, K, 0] }, h());
  t.add('hazard_stripes', $e(0.003, 0.06, 0.4), { p: [0.7765, j + 0.5, 0] }, 0.9);
  for (let K of [1, -1])
    (t.add(u, Ge(0.03, 0.5, 0.06, 0.006), { p: [0.745, j + 0.31, K * 0.3] }, h()),
      t.add(u, Ge(0.11, 0.36, 0.022, 0.005), { p: [0.685, j + 0.31, K * 0.305] }, h()),
      t.add(u, Ge(0.03, 0.78, 0.04, 0.006), { p: [0.755, j + 0.94, K * 0.5] }, h()),
      t.add('steel_worn', ot(0.04, 0.04, 0.03, 10), { p: [0.67, j + 0.2, K * 0.325], r: [tt, 0, 0] }, 0.7));
  (t.add(u, Ge(0.03, 0.04, 1.04, 0.006), { p: [0.755, j + 1.33, 0] }, h()),
    t.add(u, Ge(0.02, 0.03, 1, 0.004), { p: [0.755, j + 0.94, 0] }, h()));
  for (let K = -2; K <= 2; K++) t.add(u, Ge(0.02, 0.76, 0.02, 0.004), { p: [0.755, j + 0.94, K * 0.165] }, h());
  let N = 0.035;
  for (let K of [1, -1]) {
    let ie = Mo(
      [
        [0.777, N],
        [1.45, N],
        [1.7, N + 0.006],
        [1.7, N + 0.016],
        [0.87, N + 0.046],
        [0.826, N + 0.075],
        [0.822, N + 0.62],
        [0.777, N + 0.62],
      ],
      0.1,
      { soft: 0.45 },
    );
    (t.add('steel_worn', ie, { p: [0, 0, K * 0.26] }, (F, X, ne) => {
      let re = zi((F - 0.8) / 0.9, 0, 1),
        $ = gn(F * 14, ne * 30 + K);
      return (0.5 + 0.5 * re) * (0.8 + 0.2 * $);
    }),
      t.add(u, Ge(0.075, 0.05, 0.112, 0.006), { p: [0.772, j + 0.575, K * 0.26] }, 0.55),
      t.add(u, Ge(0.03, 0.04, 0.112, 0.006), { p: [0.79, j + 0.07, K * 0.26] }, 0.55));
  }
  t.pop();
  let Q = Math.max(2.2, 0.06 + o + 1.36, 2.04 + r);
  return t.finish({
    size: [3.4, Q, 1.25],
    colliders: [
      { min: [-1.7, 0, -0.6], max: [0.58, 1.24, 0.6], surface: 'metal' },
      { min: [-1.56, 1.24, -0.4], max: [-1.22, 1.6, 0.4], surface: 'metal' },
      { min: [-0.88, 1.24, -0.24], max: [-0.7, 1.66, 0.24], surface: 'rubber' },
      { min: [0.56, 0, -0.42], max: [0.78, 2.04 + r, 0.42], surface: 'metal' },
      { min: [0.72, o, -0.53], max: [0.8, o + 1.42, 0.53], surface: 'metal' },
      { min: [0.8, o, -0.33], max: [1.7, o + 0.1, 0.33], surface: 'metal' },
      { min: [-1.02, 2, -0.5], max: [0.32, 2.1, 0.5], surface: 'metal' },
      ...H,
    ],
  });
}
function rR(i, e) {
  let t = new Kn(i, 'generator', e.seed || 0),
    n = t.rng,
    [s, o] = Ja(e.color, 'yellow'),
    r = (m = 1) => (typeof o == 'number' ? o * m : o.map((A) => A * m)),
    a = 'steel_dark',
    l = 0.46,
    c = 1.03,
    u = 0.3,
    h = 1.16,
    f = (u + h) / 2;
  for (let m of [1, -1]) {
    t.add(a, Ge(2.2, 0.14, 0.1, 0.012), { p: [0, 0.07, m * 0.4] }, 0.6);
    for (let A of [-0.45, 0.45]) t.add(a, $e(0.22, 0.075, 0.004), { p: [A, 0.075, m * 0.451] }, 0.12);
  }
  for (let m of [-0.85, 0, 0.85]) t.add(a, $e(0.1, 0.1, 0.72), { p: [m, 0.07, 0] }, 0.55);
  (t.add(a, Ge(2.1, 0.17, 0.94, 0.012), { p: [0, 0.215, 0] }, 0.8),
    t.add(s, Ge(2.06, h - u, l * 2, 0.025), { p: [0, f, 0] }, r()),
    t.add(s, Ge(2.13, 0.045, 0.99, 0.014), { p: [0, h + 0.02, 0] }, r(0.9)));
  for (let m of [-0.52, 0.52]) t.add(s, $e(0.04, 0.012, 0.95), { p: [m, h + 0.046, 0] }, r(0.85));
  for (let m of [1, -1]) {
    let A = m > 0 ? 0 : At;
    ([-0.66, 0, 0.66].forEach((_, M) => {
      (t.add(s, Ge(0.62, 0.72, 0.012, 0.006), { p: [_, f + 0.01, m * (l + 0.004)] }, r(n.range(0.9, 1))),
        t.add(a, $e(0.03, 0.11, 0.016), { p: [_ + 0.27, f, m * (l + 0.012)] }, 0.6),
        t.add('steel_galv', $e(0.012, 0.03, 0.006), { p: [_ + 0.27, f + 0.03, m * (l + 0.022)] }, 0.8));
      for (let E of [-0.25, 0.25])
        t.add('steel_galv', ot(0.009, 0.009, 0.06, 5, !0), { p: [_ - 0.305, f + E, m * (l + 0.012)] }, 0.7);
      if (M > 0) {
        let E = M === 2 ? 8 : 5,
          w = 0.42,
          S = M === 2 ? f + 0.14 : f - 0.16;
        t.add(a, $e(w, E * 0.05, 0.004), { p: [_ - 0.03, S, m * (l + 0.0105)] }, 0.12);
        for (let z = 0; z < E; z++)
          t.add(
            s,
            $e(w, 0.04, 0.005),
            { p: [_ - 0.03, S + (z - (E - 1) / 2) * 0.05, m * (l + 0.018)], r: [m * 0.6, 0, 0] },
            r(0.82),
          );
        M === 2 && t.decal(i.mats.decal('rust_run'), 0.3, { p: [_ - 0.03, S - 0.36, m * (l + 0.011)], r: [0, A, 0] });
      }
    }),
      t.label(e.label || 'GEN-0' + (1 + (t.seed % 2)), { color: 'black', font: 'stencil', distress: 0.35 }, 0.5, 0.13, {
        p: [-0.66 * m, f + 0.17, m * (l + 0.0108)],
        r: [0, A, 0],
      }),
      t.decal(i.mats.decal('hazard_voltage'), 0.15, {
        p: [-0.66 * m - m * 0.18, f - 0.17, m * (l + 0.0108)],
        r: [0, A, 0],
      }));
  }
  t.add(a, $e(0.004, 0.66, 0.74), { p: [c + 0.001, f, 0] }, 0.1);
  for (let m = 0; m < 11; m++)
    t.add(s, $e(0.006, 0.046, 0.74), { p: [c + 0.012, f - 0.3 + m * 0.06, 0], r: [0, 0, -0.6] }, r(0.8));
  for (let m of [1, -1])
    (t.add(s, $e(0.03, 0.72, 0.03), { p: [c + 0.012, f, m * 0.385] }, r(0.9)),
      t.add(s, $e(0.03, 0.03, 0.8), { p: [c + 0.012, f + m * 0.345, 0] }, r(0.9)));
  let p = -c - 0.004,
    d = 0.14;
  (t.add(a, Ge(0.01, 0.44, 0.52, 0.004), { p: [p, 0.87, d] }, 0.45),
    t.add(s, Ge(0.075, 0.014, 0.56, 0.004), { p: [p - 0.03, 1.1, d], r: [0, 0, 0.12] }, r(0.9)));
  for (let m of [1, -1]) t.add(s, $e(0.06, 0.44, 0.012), { p: [p - 0.025, 0.87, d + m * 0.268] }, r(0.9));
  let v = p - 0.0055,
    g = [0, -tt, 0];
  (t.add(i.mats.emissive(8840104, 0.32), _f(0.13, 0.07), { p: [v - 0.001, 0.99, d - 0.12], r: g }, 1, {
    raw: !0,
    cast: !1,
  }),
    t.add(a, Ge(0.008, 0.09, 0.15, 0.003), { p: [v + 0.003, 0.99, d - 0.12] }, 0.3),
    t.add('steel_galv', ot(0.02, 0.02, 0.012, 10), { p: [v - 0.004, 1, d + 0.19], r: [0, 0, tt] }, 0.7),
    t.add(
      i.mats.emissive(4063082, 3.2),
      ot(0.013, 0.013, 0.014, 10),
      { p: [v - 0.009, 1, d + 0.19], r: [0, 0, tt] },
      1,
      { raw: !0 },
    ),
    t.add(s, ot(0.042, 0.042, 0.006, 12), { p: [v - 0.003, 0.8, d + 0.17], r: [0, 0, tt] }, 1),
    t.add(
      'plastic_red',
      us(
        [
          [0, 0],
          [0.018, 0],
          [0.018, 0.018],
          [0.03, 0.02],
          [0.03, 0.034],
          [0.02, 0.042],
          [0, 0.044],
        ],
        10,
      ),
      { p: [v - 0.004, 0.8, d + 0.17], r: [0, 0, tt] },
      0.95,
    ));
  for (let m = 0; m < 3; m++) {
    let A = d - 0.2 + m * 0.105;
    (t.add('aluminium', ot(0.04, 0.042, 0.012, 10), { p: [v - 0.004, 0.86, A], r: [0, 0, tt] }, 0.8),
      t.add('aluminium', ot(0.034, 0.034, 0.002, 10), { p: [v - 0.0105, 0.86, A], r: [0, 0, tt] }, 1),
      t.add(a, $e(0.002, 0.028, 0.004), { p: [v - 0.0125, 0.868, A + 0.005], r: [n.range(-1, 1), 0, 0] }, 0.3));
  }
  for (let m = 0; m < 5; m++)
    t.add(
      m === 0 ? 'plastic_red' : a,
      $e(0.014, 0.04, 0.022),
      { p: [v - 0.006, 0.74, d - 0.2 + m * 0.03], r: [0, 0, n() < 0.5 ? 0.25 : -0.25] },
      0.8,
    );
  (t.decal(i.mats.decal('hazard_voltage'), 0.13, { p: [-c - 0.002, 0.95, -0.28], r: g }),
    t.label('DANGER', { color: 'red', font: 'stencil', distress: 0.3 }, 0.22, 0.05, {
      p: [-c - 0.002, 0.82, -0.28],
      r: g,
    }));
  let x = [
    ['plastic_red', 0.02],
    ['plastic_blue', 0.2],
    ['plastic_blue', -0.25],
  ];
  for (let [m, A] of x)
    (t.add(a, Ge(0.02, 0.12, 0.1, 0.006), { p: [-c - 0.008, 0.5, A] }, 0.4),
      t.add(m, vn([-c - 0.01, 0.5, A], [-c - 0.06, 0.47, A], 0.036, 10, !0), null, 0.9));
  (t.add('plastic_blue', vn([-c - 0.06, 0.47, 0.2], [-c - 0.068, 0.39, 0.2], 0.03, 8, !0, 0.02), null, 0.85),
    t.add(
      'rubber',
      Fn(
        [
          [-c - 0.066, 0.4, 0.2],
          [-c - 0.064, 0.25, 0.21],
          [-c - 0.05, 0.06, 0.26],
          [-c + 0.05, 0.016, 0.4],
          [-c + 0.3, 0.016, 0.478],
          [-0.35, 0.016, 0.486],
        ],
        0.014,
        5,
        !1,
        0.5,
      ),
      null,
      1,
    ));
  let y = h + 0.0425;
  (t.add(a, Ge(0.2, 0.012, 0.14, 0.004), { p: [0, y + 0.004, 0] }, 0.6),
    t.add('steel_galv', ja(0.045, 0.014, 5, 10), { p: [0, y + 0.058, 0] }, 0.7));
  let b = [0.72, y, 0.24];
  return (
    t.add('steel_rust', ot(0.062, 0.066, 0.025, 12), { p: [b[0], y + 0.012, b[2]] }, 0.6),
    t.add(
      'steel_rust',
      ot(0.04, 0.04, 0.17, 12, !0),
      { p: [b[0], y + 0.085, b[2]] },
      (m, A) => 0.45 + 0.55 * zi((y + 0.17 - A) / 0.17, 0, 1),
    ),
    t.add('steel_rust', ot(0.034, 0.034, 0.002, 10), { p: [b[0], y + 0.15, b[2]] }, 0.08),
    t.add('steel_rust', ot(0.046, 0.046, 0.005, 12), { p: [b[0] - 0.012, y + 0.186, b[2]], r: [0, 0, 0.5] }, 0.6),
    t.decal(i.mats.decal('scorch'), 0.3, { p: [b[0], y + 0.001, b[2]], r: [-tt, 0, 0] }),
    t.add(a, vn([-0.72, 0.25, 0.46], [-0.72, 0.32, 0.5], 0.03, 8, !0), null, 0.6),
    t.add('plastic_red', vn([-0.72, 0.32, 0.5], [-0.72, 0.338, 0.51], 0.037, 10, !0), null, 0.9),
    t.decal(i.mats.decal('hazard_flammable'), 0.11, { p: [-0.52, 0.215, 0.4712] }),
    t.label('DIESEL', { color: 'white', font: 'stencil', distress: 0.4 }, 0.2, 0.05, { p: [-0.34, 0.215, 0.4712] }),
    t.finish({ colliders: [{ min: [-1.1, 0, -0.5], max: [1.1, 1.21, 0.5], surface: 'metal' }] })
  );
}
function aR(i, e) {
  let t = new Kn(i, 'dumpster', e.seed || 0),
    n = t.rng,
    [s, o] = Ja(e.color, 'green'),
    r = (M = 1) => (typeof o == 'number' ? o * M : o.map((E) => E * M)),
    a = 0.89,
    l = 0.2,
    c = 1.12,
    u = 0.3,
    h = 0.5,
    f = -0.44,
    p = -0.5,
    d = 0.022,
    v = [
      [-h, c],
      [-u, l],
      [-f, l],
      [-p, c],
      [-p - d, c],
      [-f - d * 0.8, l + d],
      [-u + d * 0.8, l + d],
      [-h + d, c],
    ],
    g = t.seed * 2.3;
  t.add(s, Mo(v, a * 2, { soft: 0 }), { r: [0, tt, 0] }, (M, E, w) => {
    let S = Math.abs(w) < 0.4 && E > l + 0.01 && E < c - 0.01 && Math.abs(M) < a - 0.01;
    return r(0.9 + 0.1 * gn(M * 3 + g, E * 3));
  });
  for (let M of [1, -1]) {
    (t.add(
      s,
      Mo(
        [
          [-h, c],
          [-u, l],
          [-f, l],
          [-p, c],
        ],
        d,
        { soft: 0 },
      ),
      { p: [M * (a - d / 2), 0, 0], r: [0, tt, 0] },
      r(0.95),
    ),
      t.add(s, Ge(0.05, 0.045, h - p + 0.04, 0.008), { p: [M * a, c, 0] }, r(0.9)));
    for (let E of [-0.22, 0.14]) t.add(s, Ge(0.03, 0.84, 0.05, 0.006), { p: [M * (a + 0.012), 0.66, E] }, r(0.9));
    (t.add(s, Ge(0.035, 0.1, 0.84, 0.008), { p: [M * (a + 0.014), 0.93, 0] }, r(0.85)),
      t.add('steel_worn', vn([M * (a + 0.01), 0.93, 0.3], [M * (a + 0.065), 0.93, 0.3], 0.03, 10, !0), null, 0.7),
      t.add('steel_worn', ot(0.042, 0.042, 0.008, 10), { p: [M * (a + 0.064), 0.93, 0.3], r: [0, 0, tt] }, 0.6));
  }
  (t.add(s, Ge(a * 2 + 0.04, 0.045, 0.05, 0.008), { p: [0, c, h] }, r(0.9)),
    t.add(s, Ge(a * 2 + 0.04, 0.045, 0.05, 0.008), { p: [0, c, p] }, r(0.9)));
  let x = Math.atan2(h - u, c - l),
    y = Math.atan2(p - f, c - l);
  for (let M of [-0.6, -0.2, 0.2, 0.6])
    (t.add(s, zr([M, l + 0.03, u + 0.022], [M, c - 0.04, h + 0.012], 0.055, 0.03, 0.006), null, r(0.9)),
      t.add(s, zr([M, l + 0.03, f - 0.016], [M, c - 0.04, p - 0.012], 0.055, 0.03, 0.006), null, r(0.9)));
  t.add(
    s,
    zr(
      [-a, l + 0.5, u + 0.022 + (0.5 * (h - u)) / (c - l)],
      [a, l + 0.5, u + 0.022 + (0.5 * (h - u)) / (c - l)],
      0.03,
      0.06,
      0.006,
    ),
    { r: [0, 0, 0] },
    r(0.88),
  );
  let b = (M) => u + ((M - l) * (h - u)) / (c - l) + 0.003;
  (t.label(
    e.label || 'B4 WASTE ' + (11 + (t.seed % 2)),
    { color: 'white', font: 'stencil', distress: 0.5 },
    0.36,
    0.09,
    { p: [-0.4, 0.93, b(0.93)], r: [-x, 0, 0] },
  ),
    t.decal(i.mats.decal('grime_streak'), 0.36, { p: [0.4, 0.82, b(0.82)], r: [-x, 0, 0] }),
    t.decal(i.mats.decal('rust_run'), 0.3, { p: [0, 0.5, b(0.5)], r: [-x, 0, 0] }),
    t.decal(i.mats.decal('logo_c'), 0.26, { p: [0.4, 0.42, b(0.42)], r: [-x, 0, 0] }),
    t.decal(i.mats.decal('leak_stain'), 0.34, { p: [-0.4, 0.45, b(0.45)], r: [-x, 0, 0] }));
  let m = c + 0.045,
    A = p - 0.02;
  t.add('steel_galv', vn([-a - 0.02, m, A], [a + 0.02, m, A], 0.013, 6, !0), null, 0.7);
  let _ = (M, E) => {
    t.push({ p: [M, m, A], r: [E, 0, 0] });
    let w = 1.07,
      S = eo(0.885, 0.04, w, 0.016, 3, 3, 4);
    (to(S, (H) => {
      H.y > 0 && (H.y += 0.018 * Math.cos((H.z / w) * At) * Math.cos((H.x / 0.885) * At));
    }),
      S.computeVertexNormals());
    let z = n.range(0.75, 0.95);
    t.add('plastic_grey', S, { p: [0, 0.005, w / 2] }, z);
    for (let H of [-0.26, 0.26])
      t.add('plastic_grey', Ge(0.07, 0.016, w - 0.16, 0.006), { p: [H, 0.036, w / 2] }, z * 0.9);
    t.add('plastic_grey', Ge(0.3, 0.035, 0.05, 0.01), { p: [0, 0.02, w + 0.01] }, z * 0.8);
    for (let H of [-0.3, 0.3]) t.add('plastic_grey', Ge(0.08, 0.03, 0.09, 0.008), { p: [H, 0.005, 0.03] }, z * 0.8);
    t.pop();
  };
  (_(-0.45, 0), _(0.45, tt + 0.07 + n.range(0, 0.05)));
  for (let [M, E, w, S] of [
    [0.45, 0.93, 0.05, 1],
    [0.66, 0.9, -0.24, 0.8],
    [0.22, 0.86, -0.2, 0.85],
  ]) {
    let z = eo(0.46 * S, 0.4 * S, 0.42 * S, 0.17 * S, 3, 3, 3),
      H = n() * 20;
    (to(z, (O) => {
      let q = gn(O.x * 9 + H, O.y * 9, O.z * 9) - 0.5;
      ((O.x += q * 0.06), (O.z += q * 0.06), (O.y += q * 0.04));
    }),
      t.add('polymer_black', gr(z), { p: [M, E, w], r: [n() * 0.5, n() * 6, 0] }, 0.8));
  }
  t.add(
    'cardboard',
    vr(
      [
        [0.2, 0.9, 0.2],
        [0.24, 1.14, 0.26],
        [0.3, 1.2, 0.33],
      ],
      [0.16, 0, -0.05],
    ),
    null,
    0.7,
  );
  for (let M of [-0.7, 0.7])
    for (let E of [-0.3, 0.17]) {
      (t.push({ p: [M, 0, E], r: [0, n() * 6, 0] }),
        t.add('steel_galv', Ge(0.13, 0.012, 0.11, 0.003), { p: [0, 0.194, 0] }, 0.7));
      for (let w of [1, -1])
        t.add('steel_galv', zr([0, 0.19, w * 0.034], [0.035, 0.08, w * 0.034], 0.05, 0.006, 0, !0), null, 0.65);
      (t.add('rubber', ot(0.08, 0.08, 0.045, 14), { p: [0.035, 0.08, 0], r: [tt, 0, 0] }, 0.9),
        t.add('steel_galv', ot(0.035, 0.035, 0.05, 8), { p: [0.035, 0.08, 0], r: [tt, 0, 0] }, 0.6),
        t.pop());
    }
  return t.finish({ colliders: [{ min: [-0.95, 0.05, -0.56], max: [0.95, 1.2, 0.55], surface: 'metal' }] });
}
function lR(i, e) {
  let t = new Kn(i, 'toolbox_cart', e.seed || 0),
    n = t.rng,
    [s, o] = Ja(e.color, 'red'),
    r = (y = 1) => (typeof o == 'number' ? o * y : o.map((b) => b * y)),
    a = 0.04,
    l = 0.74,
    c = 0.125,
    u = 0.785,
    h = 0.23;
  (t.add(s, Ge(l, u - c, h * 2, 0.012), { p: [a, (c + u) / 2, 0] }, r()),
    t.add('steel_dark', Ge(l + 0.01, 0.02, h * 2 + 0.01, 0.006), { p: [a, c + 0.004, 0] }, 0.5));
  let f = [0.075, 0.075, 0.1, 0.13, 0.19],
    p = 1 + (t.seed % 3),
    d = u - 0.03;
  (f.forEach((y, b) => {
    let m = b === p ? 0.05 : n() < 0.3 ? 0.004 : 0,
      A = d - y / 2;
    if (
      (t.add(s, Ge(l - 0.05, y - 0.01, 0.014, 0.004), { p: [a, A, h + 0.005 + m] }, r(n.range(0.9, 1))),
      t.add('aluminium', Ge(l - 0.09, 0.016, 0.016, 0.004), { p: [a, A + y / 2 - 0.02, h + 0.019 + m] }, 0.85),
      m > 0.01)
    ) {
      (t.add('steel_dark', $e(l - 0.07, y - 0.02, m), { p: [a, A, h + m / 2] }, 0.4),
        t.add('polymer_black', $e(l - 0.08, 0.004, m), { p: [a, A + y / 2 - 0.012, h + m / 2] }, 0.3));
      for (let _ = 0; _ < 4; _++)
        t.add(
          'steel_bare',
          vn(
            [a - 0.25 + _ * 0.15, A + y / 2 - 0.016, h + 0.008],
            [a - 0.23 + _ * 0.15, A + y / 2 - 0.014, h + m - 0.012],
            0.007,
            5,
            !0,
          ),
          null,
          0.8,
        );
    }
    d -= y;
  }),
    t.add(
      'steel_bare',
      ot(0.011, 0.011, 0.008, 8),
      { p: [a + l / 2 - 0.06, u - 0.016, h + 0.004], r: [tt, 0, 0] },
      0.8,
    ),
    t.add('rubber', $e(l - 0.04, 0.006, h * 2 - 0.04), { p: [a, u + 0.003, 0] }, 0.9),
    t.add(s, Ge(l, 0.03, 0.014, 0.004), { p: [a, u + 0.013, -h + 0.007] }, r(0.95)));
  for (let y of [1, -1])
    t.add(s, Ge(0.014, 0.03, h * 2, 0.004), { p: [a + y * (l / 2 - 0.007), u + 0.013, 0] }, r(0.95));
  t.add(
    'aluminium',
    Fn(
      [
        [a - l / 2, 0.56, -0.17],
        [-0.41, 0.6, -0.17],
        [-0.435, 0.73, -0.17],
        [-0.435, 0.73, 0.17],
        [-0.41, 0.6, 0.17],
        [a - l / 2, 0.56, 0.17],
      ],
      0.012,
      6,
      !1,
      0.2,
    ),
    null,
    0.85,
  );
  for (let y of [1, -1])
    for (let b of [1, -1]) {
      (t.push({ p: [a + y * (l / 2 - 0.07), 0, b * (h - 0.06)], r: [0, y > 0 ? n() * 6 : 0, 0] }),
        t.add('steel_galv', Ge(0.08, 0.008, 0.07, 0.002), { p: [0, 0.119, 0] }, 0.7));
      for (let m of [1, -1])
        t.add('steel_galv', zr([0, 0.117, m * 0.022], [0.02, 0.05, m * 0.022], 0.035, 0.004, 0, !0), null, 0.65);
      (t.add('rubber', ot(0.05, 0.05, 0.03, 12), { p: [0.02, 0.05, 0], r: [tt, 0, 0] }, 0.9),
        t.add('steel_galv', ot(0.02, 0.02, 0.034, 6), { p: [0.02, 0.05, 0], r: [tt, 0, 0] }, 0.6),
        t.pop());
    }
  (t.label(e.label || 'MAINT ' + (1 + (t.seed % 2)), { color: 'white', font: 'stencil', distress: 0.4 }, 0.3, 0.07, {
    p: [a + l / 2 + 0.002, 0.6, 0],
    r: [0, tt, 0],
  }),
    t.decal(i.mats.decal('logo_d'), 0.2, { p: [a + l / 2 + 0.002, 0.42, 0], r: [0, tt, 0] }),
    t.decal(i.mats.decal('grime_streak'), 0.3, { p: [a, 0.45, -h - 0.002], r: [0, At, 0] }));
  let v = u + 0.006;
  (t.push({ p: [a - 0.18, v, 0.08], r: [0, 0.5, 0] }),
    t.add('steel_bare', Ge(0.2, 0.006, 0.02, 0.002), { p: [0, 0.004, 0] }, 0.9),
    t.add('steel_bare', ja(0.016, 0.006, 4, 10), { p: [0.11, 0.005, 0], r: [tt, 0, 0] }, 0.9),
    t.add('steel_bare', ja(0.017, 0.006, 4, 7, At * 1.4), { p: [-0.112, 0.005, 0], r: [tt, 0, 2.2] }, 0.9),
    t.pop(),
    t.push({ p: [a + 0.02, v, -0.1], r: [0, -0.3, 0] }),
    t.add('wood_pallet', vn([-0.14, 0.014, 0], [0.12, 0.016, 0], 0.012, 6, !0, 0.01), null, 0.9),
    t.add('steel_dark', Ge(0.032, 0.03, 0.1, 0.006), { p: [0.125, 0.017, 0.005] }, 0.8),
    t.pop(),
    t.push({ p: [a + 0.2, v, 0.1], r: [0, 0.12, 0] }),
    t.add('polymer_black', Ge(0.22, 0.014, 0.05, 0.004), { p: [0, 0.007, 0] }, 0.6));
  for (let y = 0; y < 6; y++)
    t.add(
      'steel_bare',
      ot(0.008 + y * 0.0014, 0.008 + y * 0.0014, 0.03, 8),
      { p: [-0.085 + y * 0.034, 0.029, 0] },
      0.9,
    );
  (t.pop(),
    t.add('plastic_blue', ot(0.032, 0.032, 0.13, 12), { p: [a + 0.28, v + 0.065, -0.12] }, 0.9),
    t.add(
      'steel_bare',
      us(
        [
          [0.032, 0],
          [0.028, 0.012],
          [0.014, 0.018],
          [0.014, 0.018],
          [0.014, 0.03],
          [0, 0.03],
        ],
        10,
      ),
      { p: [a + 0.28, v + 0.13, -0.12] },
      0.9,
    ),
    t.add('plastic_red', ot(0.012, 0.012, 0.014, 8), { p: [a + 0.28, v + 0.165, -0.12] }, 0.95),
    t.add('paint_yellow', vn([a - 0.3, v + 0.012, -0.13], [a - 0.2, v + 0.012, -0.16], 0.014, 7, !0), null, 0.9),
    t.add('steel_bare', vn([a - 0.2, v + 0.012, -0.16], [a - 0.08, v + 0.01, -0.196], 0.004, 5, !0), null, 0.9));
  let g = eo(0.2, 0.02, 0.15, 0.009, 4, 3, 4),
    x = n() * 9;
  return (
    to(g, (y) => {
      ((y.y += 0.012 * gn(y.x * 30 + x, y.z * 30) * (y.y > 0 ? 1 : 0)), (y.x += 0.012 * (gn(y.z * 20, x) - 0.5)));
    }),
    t.add(t.mat('glove_fabric', { color: 8203044 }), gr(g), { p: [a - 0.26, v + 0.01, 0.12], r: [0, 0.8, 0] }, 0.9),
    t.finish()
  );
}
function sb(i) {
  (i('forklift', (e, t = {}) => oR(e, t)),
    i('generator', (e, t = {}) => rR(e, t)),
    i('dumpster', (e, t = {}) => aR(e, t)),
    i('toolbox_cart', (e, t = {}) => lR(e, t)));
}
J3(_i);
eb(_i);
sb(_i);
var cv = {};
var cR = new Set(['traffic_cone', 'jerry_can']);
function ob(i) {
  let e = new wt();
  e.name = 'level-static';
  let t = new wt();
  t.name = 'level-dynamic';
  let n = [],
    s = [],
    o = [],
    r = i.rng && i.rng.fork ? i.rng.fork() : Math.random,
    a = (T, D) => T + (D - T) * r(),
    l = (T, D) => i.mats.get(T, D),
    c = (T, D) => i.mats.get(T, { interior: !0, ...(D || {}) }),
    u = (T) => (typeof T == 'string' ? l(T) : T);
  function h(T, D, C = {}) {
    let G = Qi(T, u(D), { cast: C.cast !== !1, recv: C.recv !== !1 });
    return (
      C.p && G.position.set(C.p[0], C.p[1], C.p[2]),
      C.r && G.rotation.set(C.r[0] || 0, C.r[1] || 0, C.r[2] || 0),
      (C.parent || e).add(G),
      G
    );
  }
  function f(T, D, C, G, j, N, Q, K = {}) {
    let ie = K.bevel ? Wi(D, C, G, K.bevel) : $e(D, C, G);
    return h(ie, T, { ...K, p: [j, N, Q] });
  }
  function p(T, D, C, G, j, N, Q, K = {}) {
    return f(T, Math.abs(j - D), Math.abs(N - C), Math.abs(Q - G), (D + j) / 2, (C + N) / 2, (G + Q) / 2, K);
  }
  function d(T, D, C, G, j, N, Q = {}) {
    let K = ot(Q.rTop ?? D, D, C, Q.seg || 12, !!Q.open),
      ie = Q.axis === 'x' ? [0, 0, Math.PI / 2] : Q.axis === 'z' ? [Math.PI / 2, 0, 0] : Q.r || [0, 0, 0];
    return h(K, T, { ...Q, p: [G, j, N], r: ie });
  }
  function v(T, D, C = 0.03, G = {}) {
    return h(Fn(D, C, G.radial || 6, !1, G.tension ?? 0.5), T, G);
  }
  function g(T, D, C, G = 0.015, j = {}) {
    let N = new W(...D),
      Q = new W(...C),
      K = N.distanceTo(Q),
      ie = ot(G, G, K, j.seg || 6),
      F = h(ie, T, j);
    return (
      F.position.copy(N).add(Q).multiplyScalar(0.5),
      F.quaternion.setFromUnitVectors(new W(0, 1, 0), Q.sub(N).normalize()),
      F
    );
  }
  function x(
    T,
    D,
    C,
    G,
    j,
    N,
    { depth: Q = 0.4, width: K = 0.2, tf: ie = 0.02, tw: F = 0.012, depthAxis: X = null, r: ne = null } = {},
  ) {
    let re = new wt();
    (re.position.set(G, j, N), ne && re.rotation.set(ne[0] || 0, ne[1] || 0, ne[2] || 0));
    let $ = X || (D === 'y' ? 'z' : 'y'),
      ue = ['x', 'y', 'z'].find((P) => P !== D && P !== $),
      me = (P, V, Y) => {
        let L = {};
        return ((L[D] = P), (L[$] = V), (L[ue] = Y), [L.x, L.y, L.z]);
      },
      ee = (P) => {
        let V = { x: 0, y: 0, z: 0 };
        return ((V[$] = P), [V.x, V.y, V.z]);
      },
      B = u(T);
    for (let P of [-1, 1]) h($e(...me(C, ie, K)), B, { parent: re, p: ee(P * (Q / 2 - ie / 2)) });
    return (h($e(...me(C, Q - 2 * ie, F)), B, { parent: re }), e.add(re), re);
  }
  function y(T, D, C, G, j, N, Q = 'z+', K = 0) {
    let ie = new rn(D, C),
      F = new Qe(ie, T);
    return (
      (F.castShadow = !1),
      (F.receiveShadow = !0),
      F.position.set(G, j, N),
      Q === 'z-'
        ? (F.rotation.y = Math.PI)
        : Q === 'x+'
          ? (F.rotation.y = Math.PI / 2)
          : Q === 'x-'
            ? (F.rotation.y = -Math.PI / 2)
            : Q === 'y+' && ((F.rotation.x = -Math.PI / 2), (F.rotation.z = K)),
      e.add(F),
      F
    );
  }
  function b(T, D, C, G, j, N, Q) {
    try {
      let K = i.mats.decal(T);
      return !K || !K.material ? null : y(K.material, D, D / (K.aspect || 1), C, G, j, N, Q);
    } catch {
      return null;
    }
  }
  function m(T, D, C, G, j, N, Q) {
    try {
      let K = i.mats.label(T, Q || {});
      return !K || !K.material ? null : y(K.material, D * (K.aspect || 4), D, C, G, j, N);
    } catch {
      return null;
    }
  }
  function A(T, D, C, G, j, N, Q = 'concrete', K = {}) {
    return i.physics.addBox([T, D, C], [G, j, N], { surface: Q, ...K });
  }
  let _ = new $n();
  function M(T, D, C = {}) {
    let G = T.userData.colliders || [],
      j = Math.abs(Math.sin(2 * D)) > 0.2;
    for (let N of G) {
      let Q = [N];
      if (j) {
        let K = N.max[0] - N.min[0],
          ie = N.max[2] - N.min[2],
          F = K >= ie ? 0 : 2,
          X = Math.max(K, ie),
          ne = Math.max(0.25, Math.min(K, ie)),
          re = Math.min(10, Math.max(1, Math.round(X / ne)));
        if (re > 1) {
          Q = [];
          for (let $ = 0; $ < re; $++) {
            let ue = N.min.slice(),
              me = N.max.slice();
            ((ue[F] = N.min[F] + (X * $) / re),
              (me[F] = N.min[F] + (X * ($ + 1)) / re),
              Q.push({ min: ue, max: me, surface: N.surface }));
          }
        }
      }
      for (let K of Q)
        if (
          (_.min.set(K.min[0], K.min[1], K.min[2]),
          _.max.set(K.max[0], K.max[1], K.max[2]),
          _.applyMatrix4(T.matrixWorld),
          !(_.max.y - _.min.y < 0.2 && _.max.y < 0.3))
        ) {
          if (j) {
            let ie = (_.max.x - _.min.x) * 0.07,
              F = (_.max.z - _.min.z) * 0.07;
            ((_.min.x += ie), (_.max.x -= ie), (_.min.z += F), (_.max.z -= F));
          }
          i.physics.addBox(_.min, _.max, { surface: K.surface || N.surface || 'metal', ...(C.colOpts || {}) });
        }
    }
  }
  function E(T, D, C, G = 0, j = {}, N = 0, Q = {}) {
    let K = i.props.build(T, j);
    return (
      K.position.set(D, N, C),
      (K.rotation.y = G),
      (Q.dynamic ? t : e).add(K),
      K.updateMatrixWorld(!0),
      !Q.noCol && !cR.has(T) && M(K, G, Q),
      typeof K.userData.update == 'function' && s.push((ie) => K.userData.update(ie)),
      o.push({ name: T, x: D, y: N, z: C, yaw: G }),
      K
    );
  }
  function w(T, D, C = 0, G = 0, j = {}) {
    let N = E('stairs_metal', T, D, C, j, G),
      Q = Math.abs(Math.cos(C)) > 0.5;
    return (n.push(Q ? [T - 1.5, D - 0.5, T + 1.5, D + 0.5] : [T - 0.5, D - 1.5, T + 0.5, D + 1.5]), N);
  }
  function S(T, D, C = 0, G = 0, j = {}, N = [!0, !0]) {
    let Q = N[0] && N[1] ? 'both' : N[0] ? 'left' : N[1] ? 'right' : 'none',
      K = E('catwalk', T, D, C, { ...j, rails: Q }, G),
      ie = Math.abs(Math.cos(C)) > 0.5,
      F = ie ? 1.5 : 0.6,
      X = ie ? 0.6 : 1.5;
    return (n.push([T - F, D - X, T + F, D + X]), K);
  }
  let z = { 20: 'container20', 40: 'container40', hc: 'container40hc' },
    H = { container20: 2.59, container40: 2.59, container40hc: 2.9 },
    O = { container20: 6.06, container40: 12.19, container40hc: 12.19 };
  function q(T, D, C, G = 0, j = 1) {
    let N = 0,
      Q = [];
    for (let K = 0; K < C.length; K++) {
      let [ie, F, X = {}] = C[K],
        ne = z[ie],
        re = (X.dx || 0) + (K ? a(-0.05, 0.05) * j : 0),
        $ = (X.dz || 0) + (K ? a(-0.04, 0.04) * j : 0),
        ue = G + a(-1, 1) * 0.022 * j * (K ? 0.6 : 1) + (X.flip ? Math.PI : 0),
        me = E(
          ne,
          T + re,
          D + $,
          ue,
          { color: F, seed: Math.floor(a(1, 99999)), wear: X.wear ?? a(0.2, 0.85), doors: X.doors || 0 },
          N,
        ),
        ee = O[ne],
        B = H[ne],
        P = Math.abs(Math.cos(G)) > 0.5,
        V = (P ? ee : 2.44) / 2,
        Y = (P ? 2.44 : ee) / 2;
      if ((n.push([T + re - V, D + $ - Y, T + re + V, D + $ + Y]), X.reefer)) {
        let L = -(ee / 2 + 0.2),
          Z = Math.cos(ue),
          J = Math.sin(ue);
        E('reefer_unit', T + re + L * Z, D + $ - L * J, ue, { seed: K + 3 }, N + 0.14);
      }
      (Q.push(me), (N += B));
    }
    return { top: N, objs: Q };
  }
  function U(T, D) {
    for (let C of n) if (T >= C[0] && T <= C[2] && D >= C[1] && D <= C[3]) return !0;
    return !1;
  }
  return {
    G: i,
    THREE: lt,
    staticRoot: e,
    dynRoot: t,
    metalRects: n,
    updaters: s,
    placed: o,
    rng: r,
    rnd: a,
    M: l,
    MI: c,
    add: h,
    box: f,
    slab: p,
    cyl: d,
    tube: v,
    rod: g,
    ibeam: x,
    quad: y,
    decal: b,
    label: m,
    col: A,
    place: E,
    stairs: w,
    catwalk: S,
    stack: q,
    isMetal: U,
  };
}
var Dr = 4;
function rb(i, { scale: e = 0.5, maxW: t = 2048 } = {}) {
  let n = { count: 0, material: null, update() {} };
  if (typeof document > 'u') return n;
  let s = new Map();
  if (
    (i.traverse((b) => {
      if (!b.isMesh || Array.isArray(b.material)) return;
      let m = b.material;
      if (!m || m.name !== 'label' || !m.map || !m.map.image || !m.map.image.width) return;
      let A = b,
        _ = !1;
      for (; A; ) {
        if (A.userData && A.userData.noMerge) {
          _ = !0;
          break;
        }
        A = A.parent;
      }
      _ || (s.has(m) || s.set(m, []), s.get(m).push(b));
    }),
    s.size < 2)
  )
    return n;
  let o = [...s.keys()].map((b) => {
    let m = b.map.image;
    return { m: b, img: m, w: Math.max(4, Math.ceil(m.width * e)), h: Math.max(4, Math.ceil(m.height * e)) };
  });
  o.sort((b, m) => m.h - b.h || m.w - b.w);
  let r = 0,
    a = 0,
    l = 0;
  for (let b of o) {
    let m = Math.min(b.w, t - 2 * Dr);
    (m < b.w && ((b.h = Math.max(4, Math.round((b.h * m) / b.w))), (b.w = m)),
      r + b.w + 2 * Dr > t && ((r = 0), (a += l), (l = 0)),
      (b.x = r + Dr),
      (b.y = a + Dr),
      (r += b.w + 2 * Dr),
      (l = Math.max(l, b.h + 2 * Dr)));
  }
  let c = t,
    u = bs.ceilPowerOfTwo(Math.max(16, a + l));
  if (u > 4096) return n;
  let h = document.createElement('canvas');
  ((h.width = c), (h.height = u));
  let f = h.getContext('2d'),
    p = () => {
      (f.setTransform(1, 0, 0, 1, 0, 0),
        (f.globalAlpha = 1),
        (f.globalCompositeOperation = 'source-over'),
        f.clearRect(0, 0, c, u));
      for (let b of o)
        (f.drawImage(b.img, b.x - Dr, b.y - Dr, b.w + 2 * Dr, b.h + 2 * Dr),
          f.clearRect(b.x, b.y, b.w, b.h),
          f.drawImage(b.img, b.x, b.y, b.w, b.h),
          (b.version = b.m.map.version));
    };
  p();
  let d = o[0].m,
    v = new xs(h);
  ((v.colorSpace = d.map.colorSpace), (v.anisotropy = d.map.anisotropy), (v.generateMipmaps = !0), (v.minFilter = Ln));
  let g = d.clone();
  ((g.map = v), (g.name = 'label_atlas'));
  let x = new Map();
  for (let b of o) {
    let m = b.x / c,
      A = (b.x + b.w) / c,
      _ = 1 - b.y / u,
      M = 1 - (b.y + b.h) / u;
    for (let E of s.get(b.m)) {
      let w = E.geometry.uuid + '|' + b.m.uuid,
        S = x.get(w);
      if (!S) {
        S = E.geometry.clone();
        let z = S.attributes.uv;
        if (z) {
          for (let H = 0; H < z.count; H++)
            z.setXY(H, m + bs.clamp(z.getX(H), 0, 1) * (A - m), M + bs.clamp(z.getY(H), 0, 1) * (_ - M));
          z.needsUpdate = !0;
        }
        x.set(w, S);
      }
      ((E.geometry = S), (E.material = g));
    }
  }
  let y = 0;
  return {
    count: o.length,
    material: g,
    size: [c, u],
    update(b) {
      if (!(y > 8)) {
        y += b;
        for (let m of o)
          if (m.m.map.version !== m.version) {
            (p(), (v.needsUpdate = !0));
            break;
          }
      }
    },
  };
}
function Hc(i, e, t, n, s = 0) {
  let o = new wt();
  return (o.position.set(e, s, t), (o.rotation.y = n), i.staticRoot.add(o), o);
}
function Rn(i, e, t, n, s, o, r, a, l, c = 0, u = null) {
  let h = Qi(c ? Wi(n, s, o, c) : $e(n, s, o), typeof t == 'string' ? i.M(t) : t);
  return (h.position.set(r, a, l), u && h.rotation.set(u[0], u[1], u[2]), e.add(h), h);
}
function ov(i, e, t, n, s, o, r, a, l = null, c = 8) {
  let u = Qi(ot(n, n, s, c), typeof t == 'string' ? i.M(t) : t);
  return (u.position.set(o, r, a), l && u.rotation.set(l[0], l[1], l[2]), e.add(u), u);
}
function rv(i, e, t, n, s, o, r, a = 'metal', l = 0) {
  let c = Math.abs(Math.cos(n)),
    u = Math.abs(Math.sin(n)),
    h = Math.abs(Math.sin(2 * n)) > 0.2 ? 0.9 : 1,
    f = ((s * c + o * u) / 2) * h,
    p = ((s * u + o * c) / 2) * h;
  i.col(e - f, l, t - p, e + f, l + r, t + p, a);
}
function Ka(i, e, t, n = 0, s = 'paint_blue', o = 1) {
  let r = Hc(i, e, t, n),
    a = 2.2,
    l = 1.2,
    c = 1.25,
    u = i.M(s),
    h = i.M('steel_dark');
  Rn(i, r, h, a, 0.05, l, 0, 0.13, 0);
  for (let d of [-1, 1]) Rn(i, r, u, 0.1, 0.1, l, d * (a / 2 - 0.25), 0.05, 0);
  for (let d of [-1, 1])
    for (let v of [-1, 1])
      Rn(i, r, u, 0.07, c - 0.1, 0.07, d * (a / 2 - 0.035), 0.1 + (c - 0.1) / 2, v * (l / 2 - 0.035), 0.008);
  for (let d of [-1, 1])
    (Rn(i, r, u, a, 0.06, 0.06, 0, c - 0.03, d * (l / 2 - 0.03), 0.008),
      Rn(i, r, u, a, 0.05, 0.05, 0, 0.62, d * (l / 2 - 0.03)),
      Rn(i, r, i.M('chainlink'), a - 0.14, c - 0.25, 0.012, 0, 0.15 + (c - 0.25) / 2, d * (l / 2 - 0.035)));
  for (let d of [-1, 1])
    (Rn(i, r, u, 0.06, 0.06, l, d * (a / 2 - 0.03), c - 0.03, 0, 0.008),
      Rn(i, r, i.M('chainlink'), 0.012, c - 0.25, l - 0.14, d * (a / 2 - 0.035), 0.15 + (c - 0.25) / 2, 0));
  let f = i.M('steel_worn'),
    p = i.M('steel_rust');
  for (let d = 0; d < 14; d++) {
    let v = (d * 0.618 + o * 0.37) % 1,
      g = (d * 0.414 + o * 0.11) % 1,
      x = 1.5 + g * 0.9;
    ov(
      i,
      r,
      d % 3 ? f : p,
      0.014,
      x,
      -a / 2 + 0.25 + v * (a - 0.9),
      0.16 + (x / 2) * 0.96,
      -l / 2 + 0.2 + g * (l - 0.4),
      [0.1 * (g - 0.5), 0, 0.28 * (v - 0.3)],
      5,
    );
  }
  for (let d = 0; d < 6; d++) {
    let v = (d * 0.37 + o * 0.2) % 1;
    ov(
      i,
      r,
      p,
      0.035,
      0.42,
      a / 2 - 0.45 + (v - 0.5) * 0.3,
      0.22 + d * 0.05,
      (v - 0.5) * 0.7,
      [Math.PI / 2 + v, v * 3, 0.2],
      6,
    );
  }
  return (rv(i, e, t, n, a, l, c, 'metal'), r);
}
function Qa(i, e, t, n = 0, s = 'paint_red') {
  let o = Hc(i, e, t, n),
    r = 1.1,
    a = 0.8,
    l = 0.75,
    c = i.M(s);
  for (let h of [-1, 1]) Rn(i, o, c, 0.09, 0.1, a, h * 0.36, 0.05, 0);
  Rn(i, o, c, r, 0.04, a, 0, 0.12, 0);
  for (let h of [-1, 1]) Rn(i, o, c, r, l - 0.1, 0.03, 0, 0.1 + (l - 0.1) / 2, h * (a / 2 - 0.015), 0.006);
  for (let h of [-1, 1]) Rn(i, o, c, 0.03, l - 0.1, a, h * (r / 2 - 0.015), 0.1 + (l - 0.1) / 2, 0, 0.006);
  for (let h of [-1, 1])
    for (let f of [-1, 1]) Rn(i, o, c, 0.06, l, 0.06, h * (r / 2 - 0.02), l / 2, f * (a / 2 - 0.02), 0.01);
  Rn(i, o, i.M('steel_dark'), r - 0.08, 0.04, a - 0.08, 0, l - 0.22, 0);
  let u = i.M('steel_worn');
  for (let h = 0; h < 12; h++) {
    let f = (h * 0.618) % 1,
      p = (h * 0.37) % 1;
    Rn(i, o, u, 0.16, 0.11, 0.1, (f - 0.5) * (r - 0.3), l - 0.16 + (h % 3) * 0.03, (p - 0.5) * (a - 0.25), 0.012, [
      p,
      f * 3,
      f,
    ]);
  }
  return (rv(i, e, t, n, r, a, l, 'metal'), o);
}
function Ef(i, e, t, n = 0, s = 9) {
  let o = Hc(i, e, t, n),
    r = i.M('steel_worn'),
    a = i.M('steel_rust');
  for (let l of [-1.1, 1.1]) Rn(i, o, 'wood_dark', 0.1, 0.08, 0.7, l, 0.04, 0, 0.008);
  for (let l = 0; l < s; l++) {
    let c = l < 5 ? 0 : 1,
      u = c ? l - 5 : l;
    ov(
      i,
      o,
      l % 2 ? r : a,
      0.016,
      3.4 + (l % 3) * 0.12,
      ((l % 3) - 1) * 0.06,
      0.1 + c * 0.03,
      (u - (c ? 1.5 : 2)) * 0.045 + c * 0.02,
      [0, 0.01 * (l - 4), Math.PI / 2],
      5,
    );
  }
  for (let l = 0; l < s; l += 3) Rn(i, o, a, 0.07, 0.05, 0.03, 1.72, 0.11, (l - 4) * 0.02);
  return o;
}
function e0(i, e, t, n = 0) {
  let s = Hc(i, e, t, n),
    o = new ji();
  (o.moveTo(-0.16, 0),
    o.lineTo(0.16, 0),
    o.lineTo(0.16, 0.05),
    o.lineTo(-0.1, 0.19),
    o.lineTo(-0.16, 0.19),
    o.closePath());
  let r = new rr(o, { depth: 0.2, bevelEnabled: !1 });
  return (
    r.translate(0, 0, -0.1),
    s.add(Qi(r, i.M('rubber'))),
    Rn(i, s, 'paint_yellow', 0.012, 0.16, 0.18, -0.166, 0.1, 0),
    s
  );
}
function Sf(i, e, t, n, s = 'x-', o = 3.2) {
  let r = s[0] === 'x';
  (i.cyl('steel_galv', 0.045, o, e, o / 2, t, { seg: 8 }), i.box('steel_dark', 0.3, 0.02, 0.3, e, 0.01, t));
  let a = 1.1,
    l = 0.62,
    c = 0.03;
  i.box('paint_yellow', r ? c : a, l, r ? a : c, e, o - l / 2 - 0.05, t, { bevel: 0.01 });
  let u = s[1] === '+' ? 1 : -1,
    h = r ? e + u * (c / 2 + 0.003) : e,
    f = r ? t : t + u * (c / 2 + 0.003);
  (i.label(n, 0.4, h, o - l / 2 - 0.05, f, s, { color: 'black', font: 'stencil', distress: 0.35 }),
    i.col(e - 0.06, 0, t - 0.06, e + 0.06, o, t + 0.06, 'metal', { noNav: !0 }));
}
function av(i, e, t, n = 2, s = !0, o = 0.02) {
  let u = ['paint_grey', 'paint_teal', 'paint_grey', 'steel_rust'];
  for (let d = 0; d < n; d++) {
    let v = Hc(
        i,
        e + (d ? 0.12 * Math.sin(d * 2.1) : 0),
        t + (d ? 0.18 * Math.cos(d * 1.7) : 0),
        (s ? Math.PI / 2 : 0) + o * (d % 2 ? -1 : 1.3),
        0,
      ),
      g = 0.1 + d * (0.5 + 0.1);
    for (let y of [-3.6, 0, 3.6]) Rn(i, v, 'wood_dark', 0.14, 0.1, 4.2 - 0.2, y, g - 0.1 / 2, 0, 0.01);
    let x = i.M(u[d % u.length]);
    (Rn(i, v, x, 10.4, 0.5 - 0.08, 4.2, 0, g + (0.5 - 0.08) / 2, 0, 0.03),
      Rn(i, v, x, 10.4 - 0.5, 0.08, 4.2 - 0.5, 0, g + 0.5 - 0.04, 0, 0.02));
    for (let y of [-1.4, -0.7, 0, 0.7, 1.4]) Rn(i, v, x, 10.4 - 0.9, 0.05, 0.09, 0, g + 0.5 + 0.02, y, 0.01);
    for (let y of [-1, 1])
      for (let b of [-1, 1])
        (Rn(i, v, 'steel_dark', 0.32, 0.12, 0.32, y * (10.4 / 2 - 0.35), g + 0.5 - 0.02, b * (4.2 / 2 - 0.35), 0.02),
          Rn(
            i,
            v,
            'paint_yellow',
            0.5,
            0.5 - 0.1,
            0.02,
            y * (10.4 / 2 - 0.5),
            g + (0.5 - 0.08) / 2,
            b * (4.2 / 2 + 0.006),
          ));
    for (let y of [-1, 1]) Rn(i, v, 'rubber', 0.04, 0.12, 4.2 - 0.4, y * (10.4 / 2 + 0.01), g + 0.1, 0);
  }
  let h = 0.1 + n * (0.5 + 0.1),
    f = (s ? 4.2 : 10.4) / 2 + 0.05,
    p = (s ? 10.4 : 4.2) / 2 + 0.05;
  return (i.col(e - f, 0, t - p, e + f, h, t + p, 'metal'), i.metalRects.push([e - f, t - p, e + f, t + p]), h);
}
function Lr(i, e, t = 0.025, n = 'rubber', s = null) {
  let o = [];
  for (let r = 0; r < e.length; r++) {
    let a = e[r];
    if ((o.push([a[0], a.length > 2 ? a[2] : (s ?? t * 0.9), a[1]]), r < e.length - 1)) {
      let l = e[r + 1],
        c = l[0] - a[0],
        u = l[1] - a[1],
        h = Math.hypot(c, u);
      if (h > 2.2 && a.length < 3 && l.length < 3) {
        let f = Math.floor(h / 1.6);
        for (let p = 1; p < f; p++) {
          let d = p / f,
            v = Math.sin((r * 3.1 + p) * 2.3) * Math.min(0.28, h * 0.04);
          o.push([a[0] + c * d - (u / h) * v, s ?? t * 0.9, a[1] + u * d + (c / h) * v]);
        }
      }
    }
  }
  return i.tube(n, o, t, { radial: 6, cast: !1 });
}
function lv(i, e, t, n = 0) {
  let s = Hc(i, e, t, n);
  return (
    Rn(i, s, 'concrete', 0.7, 0.12, 0.5, 0, 0.06, 0, 0.015),
    Rn(i, s, 'paint_grey', 0.55, 0.9, 0.3, 0, 0.57, 0, 0.015),
    Rn(i, s, 'steel_dark', 0.5, 0.03, 0.34, 0, 1.03, 0),
    Rn(i, s, 'hazard_stripes', 0.3, 0.12, 0.01, 0, 0.8, 0.156),
    rv(i, e, t, n, 0.7, 0.5, 1.05, 'metal'),
    s
  );
}
const skySource = {
  directSun: false,
  set gain(value) { Jy=value; },
  set interiorGain(value) { Ky=value; },
  get volume() { return $6; },
  set volume(value) { $6=value; },
  get fragment() {
    return H6;
  },
  set fragment(value) {
    H6 = value;
  },
};

export {
  $e,
  By,
  Dy,
  Ef,
  Fo,
  Gg,
  Hg,
  Ii,
  Ka,
  Lc,
  Lr,
  Mn,
  Ng,
  Pi,
  Pr,
  Qa,
  Qi,
  Sf,
  Ug,
  Wi,
  Yg,
  Zn,
  av,
  bi,
  d3,
  dr,
  e0,
  en,
  f3,
  il,
  kn,
  lv,
  ob,
  oi,
  ot,
  rb,
  sa,
  skySource,
  sl,
  u1,
  zy,
};
