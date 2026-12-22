// The same mask drives the wet surface, puddle splashes and gameplay probes.
// Only fixed engine shaders run here. Maps supply only validated geometry.
import {
  DataTexture,
  RGBAFormat,
  UnsignedByteType,
  RepeatWrapping,
  ClampToEdgeWrapping,
  LinearFilter,
  LinearMipmapLinearFilter,
  NoColorSpace,
  CanvasTexture,
  Vector3,
  Vector4,
  Matrix4,
  Vector2,
  MeshStandardMaterial,
  PlaneGeometry,
  Mesh,
  PerspectiveCamera,
  WebGLRenderTarget,
  HalfFloatType,
  LinearSRGBColorSpace,
  Plane,
  MathUtils,
  BufferGeometry,
  BufferAttribute,
  Sphere,
  InstancedBufferGeometry,
  InstancedBufferAttribute,
  ShaderMaterial,
  AdditiveBlending,
  DoubleSide,
  Group,
} from '../../../vendor/three/three.module.min.js';
import { en, Mn, oi } from '../../../engine/world.js';

function noiseSeed(x, z, seed) {
  let bits = Math.imul(x | 0, 374761393) ^ Math.imul(z | 0, 668265263) ^ Math.imul(seed | 0, 1274126177);
  bits = Math.imul(bits ^ (bits >>> 13), 1274126177);
  return ((bits ^ (bits >>> 16)) >>> 0) / 4294967296;
}
function latticeNoise(x, z, seed, period) {
  let floorX = Math.floor(x),
    floorZ = Math.floor(z),
    dx = x - floorX,
    dz = z - floorZ,
    fadeX = dx * dx * (3 - 2 * dx),
    fadeZ = dz * dz * (3 - 2 * dz),
    x0 = floorX,
    x1 = floorX + 1,
    z0 = floorZ,
    z1 = floorZ + 1;
  period &&
    ((x0 = ((x0 % period) + period) % period),
    (x1 = ((x1 % period) + period) % period),
    (z0 = ((z0 % period) + period) % period),
    (z1 = ((z1 % period) + period) % period));
  let a = noiseSeed(x0, z0, seed),
    b = noiseSeed(x1, z0, seed),
    c = noiseSeed(x0, z1, seed),
    d = noiseSeed(x1, z1, seed);
  return a + (b - a) * fadeX + (c - a) * fadeZ + (a - b - c + d) * fadeX * fadeZ;
}
function fractalNoise(x, z, seed, octaves = 4, period = 0) {
  let total = 0,
    gain = 0.5,
    sum = 0;
  for (let l = 0; l < octaves; l++) {
    total += gain * latticeNoise(x, z, seed + l * 17, period);
    sum += gain;
    x *= 2;
    z *= 2;
    period *= 2;
    gain *= 0.5;
  }
  return total / sum;
}
const saturate = (i) => (i < 0 ? 0 : i > 1 ? 1 : i),
  smoothRange = (i, e, t) => {
    let n = saturate((t - i) / (e - i));
    return n * n * (3 - 2 * n);
  },
  waterLine = 0.385,
  puddleScale = 1,
  puddleDepthOffset = 0.02;
function puddleHeight(apron, x, z) {
  const { puddles, rutBounds, rutCenters, rutFades } = apron;

  let height =
    0.5 +
    (fractalNoise(x / 8.5, z / 8.5, 11, 4) - 0.47) * 0.3 +
    (fractalNoise(x / 2.4, z / 2.4, 23, 3) - 0.5) * 0.14;
  for (let n = 0; n < puddles.length; n++) {
    let s = puddles[n],
      o = (x - s[0]) / (s[2] * puddleScale),
      r = (z - s[1]) / (s[3] * puddleScale),
      a = o * o + r * r;
    a < 9 && (height -= (s[4] + puddleDepthOffset) * Math.exp(-a * a));
  }
  if (x > rutBounds[0] && x < rutBounds[1]) {
    let n = 0.5 + 0.5 * latticeNoise(x / 6, 3.1, 5),
      s = (z - rutCenters[0]) / 0.5,
      o = (z - rutCenters[1]) / 0.5,
      r = (z - rutCenters[2]) / 0.5,
      a = (z - rutCenters[3]) / 0.5,
      l =
        smoothRange(0.14, 0.34, fractalNoise(x / 9, 7.7, 19, 2)) *
        smoothRange(rutFades[0], rutFades[1], x) *
        (1 - smoothRange(rutFades[2], rutFades[3], x));
    height -=
      0.22 * (0.55 + 0.45 * n) * l * (Math.exp(-s * s) + Math.exp(-o * o)) +
      0.09 *
        n *
        (1 - smoothRange(0.3, 0.6, fractalNoise(x / 9, 7.7, 19, 2))) *
        (Math.exp(-r * r) + Math.exp(-a * a));
  }
  const quayX = apron.edge ?? oi.quayX;
  height += 0.25 * smoothRange(quayX - 1.4, quayX - 0.2, x);
  return height;
}

function wetMask(apron, size) {
  let bytes = new Uint8Array(size * size * 4),
    { x0: x0, z0: z0, size: extent } = apron.mask,
    step = extent / size;
  for (let r = 0; r < size; r++) {
    let a = z0 + (r + 0.5) * step;
    for (let l = 0; l < size; l++) {
      let c = x0 + (l + 0.5) * step,
        u = (r * size + l) * 4,
        h = puddleHeight(apron, c, a);
      bytes[u] = Math.round(saturate(0.5 + (h - waterLine) * 2.5) * 255);
      bytes[u + 1] = Math.round(
        saturate(0.5 + (fractalNoise(c / 5.5, a / 5.5, 41, 3) - 0.5) * 1.5 + (0.5 - h) * 0.9) * 255,
      );
      let f =
        smoothRange(0.6, 0.78, fractalNoise(c / 1.4, a / 1.4, 77, 4)) *
        smoothRange(0.47, 0.62, fractalNoise(c / 9, a / 9, 91, 2));
      bytes[u + 2] = Math.round(saturate(f) * 255);
      bytes[u + 3] = Math.round(
        saturate(fractalNoise(c / 22, a / 0.9, 57, 3) * 0.6 + fractalNoise(c / 13, a / 13, 63, 3) * 0.4) *
          255,
      );
    }
  }
  return bytes;
}
function sampleWetMask(mask, bytes, size, x, z, channel) {
  let col = ((x - mask.x0) / mask.size) * size - 0.5,
    row = ((z - mask.z0) / mask.size) * size - 0.5;
  col = col < 0 ? 0 : col > size - 1.001 ? size - 1.001 : col;
  row = row < 0 ? 0 : row > size - 1.001 ? size - 1.001 : row;
  let x0 = col | 0,
    z0 = row | 0,
    dx = col - x0,
    dz = row - z0,
    start = (z0 * size + x0) * 4 + channel,
    stride = size * 4;
  return (
    ((bytes[start] * (1 - dx) + bytes[start + 4] * dx) * (1 - dz) +
      (bytes[start + stride] * (1 - dx) + bytes[start + stride + 4] * dx) * dz) /
    255
  );
}
function surfaceDetail(size) {
  let detail = new Uint8Array(size * size * 4),
    normal = new Uint8Array(size * size * 4),
    heights = new Float32Array(size * size),
    slopes = new Float32Array(size * size);
  for (let r = 0; r < size; r++)
    for (let a = 0; a < size; a++) {
      let l = a / size,
        c = r / size,
        u = r * size + a,
        h = fractalNoise(l * 96, c * 96, 3, 2, 96) * 0.6 + fractalNoise(l * 40, c * 40, 9, 2, 40) * 0.4,
        f = fractalNoise(l * 6, c * 6, 21, 4, 6),
        p = (fractalNoise(l * 8, c * 8, 31, 2, 8) - 0.5) * 0.25,
        d = (fractalNoise(l * 8, c * 8, 37, 2, 8) - 0.5) * 0.25,
        v = 1 - Math.abs(2 * fractalNoise((l + p) * 5, (c + d) * 5, 43, 3, 5) - 1),
        g = fractalNoise(l * 28, c * 28, 51, 3, 28);
      detail[u * 4] = Math.round(saturate(h) * 255);
      detail[u * 4 + 1] = Math.round(saturate(f) * 255);
      detail[u * 4 + 2] = Math.round(saturate(v) * 255);
      detail[u * 4 + 3] = Math.round(saturate(g) * 255);
      heights[u] = h;
      slopes[u] = fractalNoise(l * 9, c * 9, 71, 4, 9);
    }
  let wrap = (r) => (r + size) % size;
  for (let r = 0; r < size; r++)
    for (let a = 0; a < size; a++) {
      let l = r * size + a,
        c = (heights[r * size + wrap(a + 1)] - heights[r * size + wrap(a - 1)]) * 2.2,
        u = (heights[wrap(r + 1) * size + a] - heights[wrap(r - 1) * size + a]) * 2.2,
        h = (slopes[r * size + wrap(a + 2)] - slopes[r * size + wrap(a - 2)]) * 9,
        f = (slopes[wrap(r + 2) * size + a] - slopes[wrap(r - 2) * size + a]) * 9;
      normal[l * 4] = Math.round(saturate(0.5 - c) * 255);
      normal[l * 4 + 1] = Math.round(saturate(0.5 - u) * 255);
      normal[l * 4 + 2] = Math.round(saturate(0.5 - h) * 255);
      normal[l * 4 + 3] = Math.round(saturate(0.5 - f) * 255);
    }
  return { det: detail, nrm: normal };
}
function dataTexture(bytes, size, { repeat: repeat = true, aniso: anisotropy = 1 } = {}) {
  let texture = new DataTexture(bytes, size, size, RGBAFormat, UnsignedByteType);
  texture.wrapS = texture.wrapT = repeat ? RepeatWrapping : ClampToEdgeWrapping;
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = anisotropy;
  texture.colorSpace = NoColorSpace;
  texture.needsUpdate = true;
  return texture;
}

// Paint is composited in the original order. Red and green encode the two
// road paints, blue holds rubber. The surface shader applies dirt and wear.
function markingTexture(apron, size, anisotropy) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, size, size);
  const { x0, z0, w, h } = apron.area;
  const sx = size / w,
    sz = size / h;
  ctx.setTransform(sx, 0, 0, sz, -x0 * sx, -z0 * sz);
  ctx.globalCompositeOperation = 'lighter';
  const colors = ['#ff0000', '#00ff00'];
  function stripe(x1, z1, x2, z2, width, color, dash = []) {
    ctx.strokeStyle = colors[color];
    ctx.lineWidth = width;
    ctx.lineCap = 'butt';
    ctx.setLineDash(dash);
    ctx.beginPath();
    ctx.moveTo(x1, z1);
    ctx.lineTo(x2, z2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  function frame(x1, z1, x2, z2, width, color) {
    ctx.strokeStyle = colors[color];
    ctx.lineWidth = width;
    ctx.setLineDash([]);
    ctx.strokeRect(x1, z1, x2 - x1, z2 - z1);
  }
  function stencil(text, x, z, height, angle, color) {
    ctx.save();
    ctx.translate(x, z);
    ctx.rotate(angle);
    ctx.scale(height / 100, height / 100);
    ctx.font = '900 100px "Big Shoulders Display", "Barlow Condensed", Impact, "Arial Narrow", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = colors[color];
    let cursor = -ctx.measureText(text).width / 2;
    ctx.fillText(text, cursor, 0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#000';
    for (const ch of text) {
      const width = ctx.measureText(ch).width;
      if (!' I1'.includes(ch)) ctx.fillRect(cursor + width * 0.36, -60, 4.5, 120);
      cursor += width;
    }
    ctx.globalCompositeOperation = 'lighter';
    ctx.restore();
  }
  function hatch(x1, z1, x2, z2, color, step = 1.1, width = 0.14) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(x1, z1, x2 - x1, z2 - z1);
    ctx.clip();
    const span = x2 - x1 + (z2 - z1);
    for (let dx = 0; dx < span; dx += step) stripe(x1 + dx, z1, x1 + dx - (z2 - z1), z2, width, color);
    ctx.restore();
    frame(x1, z1, x2, z2, 0.15, color);
  }
  function arrow(x, z, direction, color) {
    ctx.save();
    ctx.translate(x, z);
    ctx.scale(direction, 1);
    ctx.fillStyle = colors[color];
    ctx.beginPath();
    ctx.moveTo(-1.6, -0.14);
    ctx.lineTo(0.5, -0.14);
    ctx.lineTo(0.5, -0.5);
    ctx.lineTo(1.7, 0);
    ctx.lineTo(0.5, 0.5);
    ctx.lineTo(0.5, 0.14);
    ctx.lineTo(-1.6, 0.14);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  for (const [kind, ...args] of apron.marks) {
    switch (kind) {
      case 'line':
        stripe(...args);
        break;
      case 'frame':
        frame(...args);
        break;
      case 'arrow':
        arrow(...args);
        break;
      case 'label':
        stencil(...args);
        break;
      case 'hatch':
        hatch(...args);
        break;
      case 'band': {
        const [x1, z1, x2, z2, color] = args;
        ctx.fillStyle = colors[color];
        ctx.fillRect(x1, z1, x2 - x1, z2 - z1);
        break;
      }
      case 'ring': {
        const [x, z, rx, rz, width, color] = args;
        ctx.strokeStyle = colors[color];
        ctx.lineWidth = width;
        ctx.beginPath();
        ctx.ellipse(x, z, rx, rz, 0, 0, Math.PI * 2);
        ctx.stroke();
        break;
      }
    }
  }
  ctx.lineCap = 'round';
  function rubber(x, z, width, opacity) {
    ctx.strokeStyle = 'rgba(0,0,255,' + opacity + ')';
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(x, z);
  }
  for (const [x1, z1, x2, z2, bow, opacity] of apron.tyrePairs) {
    for (const axle of [-0.95, 0.95])
      for (const tread of [-0.16, 0.16]) {
        rubber(x1, z1 + axle + tread, 0.26, opacity);
        ctx.quadraticCurveTo((x1 + x2) / 2, (z1 + z2) / 2 + bow + axle + tread, x2, z2 + axle + tread);
        ctx.stroke();
      }
  }
  for (const [x1, z1, cx, cz, x2, z2, opacity] of apron.tyreCurves) {
    rubber(x1, z1, 0.3, opacity);
    ctx.quadraticCurveTo(cx, cz, x2, z2);
    ctx.stroke();
  }
  for (const [x1, z1, x2, z2, width, opacity] of apron.scuffs) {
    rubber(x1, z1, width, opacity);
    ctx.lineTo(x2, z2);
    ctx.stroke();
  }
  const texture = new CanvasTexture(canvas);
  texture.flipY = false;
  texture.colorSpace = NoColorSpace;
  texture.wrapS = texture.wrapT = ClampToEdgeWrapping;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.magFilter = LinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = anisotropy;
  texture.needsUpdate = true;
  return texture;
}

const apronCommon = `
uniform float uTime, uRain, uWetG, uReflOn, uReflLod, uMarkRes, uMaskRes;
uniform sampler2D uMask, uMarks, uDetail, uDetailN, uRefl;
uniform vec3 uMaskRect; uniform vec4 uMarkRect; uniform mat4 uReflMatrix; uniform vec2 uReflScale;
varying vec3 vGWorld;
float gRough; vec2 gNxz; float gPuddle; float gWet; float gFilm; float gSoak;
vec3 gHash3(vec2 p){ vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.xxy + q.yzz) * q.zyx); }
float gH1(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float gVN(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(gH1(i), gH1(i + vec2(1.0, 0.0)), f.x), mix(gH1(i + vec2(0.0, 1.0)), gH1(i + vec2(1.0, 1.0)), f.x), f.y); }
// 4-tap B-spline bicubic of the base level: no texel edge of a data map can ever show, however close the camera is
vec4 gBicubic(sampler2D t, vec2 uv, float res){
  vec2 p = uv * res - 0.5; vec2 i = floor(p); vec2 f = p - i; vec2 f2 = f * f, f3 = f2 * f;
  vec2 w0 = (1.0 - 3.0 * f + 3.0 * f2 - f3) / 6.0, w1 = (4.0 - 6.0 * f2 + 3.0 * f3) / 6.0;
  vec2 w2 = (1.0 + 3.0 * f + 3.0 * f2 - 3.0 * f3) / 6.0, w3 = f3 / 6.0;
  vec2 g0 = w0 + w1, g1 = w2 + w3;
  vec2 h0 = (i + w1 / g0 - 0.5) / res, h1 = (i + w3 / g1 + 1.5) / res;
  return (textureLod(t, vec2(h0.x, h0.y), 0.0) * g0.x + textureLod(t, vec2(h1.x, h0.y), 0.0) * g1.x) * g0.y
       + (textureLod(t, vec2(h0.x, h1.y), 0.0) * g0.x + textureLod(t, vec2(h1.x, h1.y), 0.0) * g1.x) * g1.y;
}
// one sparse layer of rain rings: every cell gets a new drop (position, size, strength) each cycle, thin soft crest
// that fades as it expands. Returns a slope (xz) contribution.
vec2 gRipple(vec2 p, float t, float cell, float seed){
  vec2 q = p / cell + seed * 17.3; vec2 id = floor(q); vec2 f = fract(q);
  vec3 h0 = gHash3(id + seed);
  float tt = t * (0.5 + 0.55 * h0.x) + h0.y * 9.0;
  float cyc = floor(tt), life = fract(tt);
  vec3 h = gHash3(id + seed + cyc * 7.31);
  vec3 hc = gHash3(id.yx + cyc * 3.71 + seed * 5.0);
  float on = step(h.z, 0.16 + 0.5 * uRain);
  float rmax = mix(0.1, 0.36, h.x * h.x);
  vec2 c = mix(vec2(rmax + 0.05), vec2(0.95 - rmax), hc.xy);
  vec2 dv = (f - c) * cell; float d = length(dv);
  float r = life * rmax * cell;
  float w = 0.005 + 0.02 * life;
  float x = (d - r) / w;
  float ring = x * exp(-x * x) * 2.3;
  float amp = 1.0 - life; amp = amp * amp * on * mix(0.3, 1.0, h.y) * smoothstep(0.0, 0.06, life);
  return (dv / max(d, 1e-4)) * ring * amp;
}
`,
  apronMap = (concrete) => `
{
  vec2 gxz = vGWorld.xz;
  float gDist = length(cameraPosition - vGWorld);
  // ---- unique large-scale masks (puddle height, dampness, oil, wear) ----
  vec2 muv = (gxz - uMaskRect.xy) * uMaskRect.z;
  float mIn = smoothstep(0.0, 0.05, min(min(muv.x, 1.0 - muv.x), min(muv.y, 1.0 - muv.y)));
  vec4 mk = mix(vec4(0.66, 0.5, 0.0, 0.5), gBicubic(uMask, muv, uMaskRes), mIn);
  // ---- tiling detail ----
  vec4 d1 = texture2D(uDetail, gxz * 0.21);
  vec4 d2 = texture2D(uDetail, gxz * 1.37 + 0.37);
  vec4 n1 = texture2D(uDetailN, gxz * 1.37 + 0.37);
  vec4 n0 = texture2D(uDetailN, gxz * 0.21);
  float grain = d2.r;
  // ---- slabs: 6 m expansion joints with tar sealing ----
  vec2 sj = gxz / 6.0;
  vec2 sf = (0.5 - abs(fract(sj) - 0.5)) * 6.0;
  float jd = min(sf.x, sf.y) + (d1.a - 0.5) * 0.035;
  float jaa = fwidth(jd) + 1e-5;
  float tarW = 0.022 + 0.03 * d1.g;
  float tar = (1.0 - smoothstep(tarW - jaa, tarW + jaa, jd)) * clamp(tarW / jaa, 0.0, 1.0);
  float groove = (1.0 - smoothstep(0.004, 0.012 + jaa, jd)) * clamp(0.02 / jaa, 0.0, 1.0);
  vec2 sid = floor(sj);
  float sh = fract(sin(dot(sid, vec2(127.1, 311.7))) * 43758.5453);
  float sh2 = fract(sh * 7.31 + 0.13);
  // ---- cracks, some sealed with tar ----
  float crArea = smoothstep(0.6, 0.76, mk.a * 0.7 + sh * 0.45);
  float cfw = fwidth(d1.b) * 1.5 + 0.004;
  float crack = smoothstep(0.955 - cfw, 0.975, d1.b) * crArea;
  float seal = smoothstep(0.915 - cfw, 0.94, d1.b) * crArea * step(0.72, sh2);
  // ---- base albedo: worn asphalt in the yard, concrete slabs on the quay ----
  float conc = smoothstep(${concrete}, gxz.x + (d1.g - 0.5) * 0.6);
  vec3 alb = mix(vec3(0.125, 0.125, 0.13), vec3(0.22, 0.215, 0.2), conc);
  alb *= (0.8 + 0.4 * sh2) * (0.8 + 0.4 * d1.g) * (0.62 + 0.76 * grain);
  alb += vec3(0.11, 0.105, 0.095) * smoothstep(0.58, 0.78, d2.a) * (1.0 - conc * 0.6);    // pale aggregate
  float polish = smoothstep(0.38, 0.72, mk.a);                                            // traffic-polished lanes
  alb *= mix(1.0, 0.78, polish);
  alb = mix(alb, vec3(0.018, 0.018, 0.02), max(max(tar, seal * 0.4) * 0.94, crack * 0.9));
  alb *= 1.0 - 0.62 * mk.b;                                                               // oil
  // ---- painted markings (worn, chipped) + tyre rubber ----
  vec2 kuv = (gxz - uMarkRect.xy) * uMarkRect.zw;
  float kIn = step(0.0, kuv.x) * step(kuv.x, 1.0) * step(0.0, kuv.y) * step(kuv.y, 1.0);
  vec3 mp = texture2D(uMarks, kuv).rgb;
  float kpx = max(fwidth(kuv.x), fwidth(kuv.y)) * uMarkRes;
  if (kpx < 1.0) mp = mix(gBicubic(uMarks, kuv, uMarkRes).rgb, mp, smoothstep(0.5, 1.0, kpx));   // magnified: no texel blocks
  mp *= kIn;
  float kw = clamp(kpx * 0.5, 0.16, 0.5);
  // chips: world-space procedural noise down to sub-centimetre (never the texels of a map)
  float chipN = 0.5;
  if (max(mp.r, mp.g) > 0.02) {
    float cf2 = 1.0 - smoothstep(6.0, 18.0, gDist), cf3 = 1.0 - smoothstep(2.5, 7.0, gDist);
    chipN = gVN(gxz * 17.0) * 0.45 + mix(0.5, gVN(gxz * 57.0 + 11.0), cf2) * 0.33 + mix(0.5, gVN(gxz * 181.0 + 5.0), cf3) * 0.22;
  }
  float chip = chipN * 0.62 + d1.a * 0.38;
  float wear = clamp(mk.a * 1.25 - 0.22 + mp.b * 0.6, 0.0, 1.0);
  float Group = mix(0.24, 0.55, wear);
  float keep = smoothstep(Group - 0.045, Group + 0.045, chip) * (1.0 - max(tar, crack));
  float eN = (chipN - 0.5) * 0.55 * (1.0 - kw * 2.0);
  float pY = smoothstep(0.5 - kw, 0.5 + kw, mp.r + eN) * keep;
  float pW = smoothstep(0.5 - kw, 0.5 + kw, mp.g + eN) * keep;
  alb *= 1.0 - 0.6 * mp.b * (1.0 - 0.5 * conc);
  float fade = 0.72 + 0.28 * d1.g;
  alb = mix(alb, vec3(0.52, 0.34, 0.035) * fade, pY * 0.94);
  alb = mix(alb, vec3(0.47, 0.47, 0.44) * fade, pW * 0.94);
  float paint = max(pY, pW);
  // ---- water: one continuous gradient  standing water -> soaked band -> damp -> drier patches ----
  // organic shoreline: world-space noise (40 / 15 / 5 cm) on the water-level comparison, independent of the mask res
  float sf2 = 1.0 - smoothstep(25.0, 60.0, gDist), sf3 = 1.0 - smoothstep(8.0, 22.0, gDist);
  float sn1 = gVN(gxz * 2.5 + 3.0), sn2 = mix(0.5, gVN(gxz * 6.7 + 17.0), sf2), sn3 = mix(0.5, gVN(gxz * 20.0 + 9.0), sf3);
  float sn = sn1 * 0.5 + sn2 * 0.3 + sn3 * 0.2;
  float depth = 0.5 - mk.r + (sn - 0.5) * 0.11 + (d1.g - 0.5) * 0.03 + (grain - 0.5) * 0.012 + groove * 0.04 + crack * 0.02 - paint * 0.01;
  float puddle = smoothstep(0.0, 0.035, depth) * uWetG;                 // mirror weight (~5 cm ramp)
  float deep = smoothstep(0.0, 0.22, depth);                           // 0 at the rim (bed shows) .. 1 a hand deep
  float bandW = 0.05 + 0.15 * sn1 * sn1 + 0.05 * d1.g;                  // soaked band, roughly 10-30 cm, varies along the shore
  float soak = smoothstep(-bandW, 0.0, depth) * uWetG;
  float fringe = smoothstep(-0.65, -0.02, depth);                      // damp halo, about a metre
  float dryP = 1.0 - smoothstep(0.2, 0.42, mk.g + fringe * 0.55 + (d1.g - 0.5) * 0.25 + (sn - 0.5) * 0.12);
  float damp = (1.0 - dryP) * uWetG;
  float wet = clamp(damp * 0.7 + soak * 0.3, 0.0, 1.0);
  float film = clamp(soak * (1.0 - smoothstep(0.35, 0.95, grain + (1.0 - soak) * 0.6)) + groove * 0.5, 0.0, 1.0) * (1.0 - paint * 0.4);
  alb *= mix(0.95, mix(0.7, 0.54, 1.0 - paint), damp);
  alb *= mix(1.0, 0.5, soak);
  // standing water: shallow rim shows the wet bed, deeper water goes murky and dark (never a black cut-out)
  alb = mix(alb, alb * mix(0.85, 0.4, deep) + vec3(0.004, 0.006, 0.0065) * deep, puddle);
  diffuseColor.rgb *= alb;
  // ---- roughness: dry ~0.72 -> damp 0.36..0.56 -> soaked 0.1..0.2 -> water 0.055, all smooth ramps ----
  float rough = mix(0.74, 0.42, damp) + (grain - 0.5) * 0.24 + (d1.g - 0.5) * 0.16 + conc * 0.03 - paint * 0.05;
  rough -= polish * 0.07 + mk.b * 0.16 + max(tar, seal) * 0.1;
  rough = mix(rough, 0.2 + (grain - 0.5) * 0.14, soak * 0.9);
  rough = mix(rough, 0.13, film * 0.8);
  rough += smoothstep(10.0, 80.0, gDist) * 0.04;
  rough = mix(clamp(rough, 0.1, 1.0), 0.055, puddle);
  // ---- normal (world xz slope): aggregate grain + lumps break up the mirror outside puddles ----
  vec2 nxz = (n1.rg - 0.5) * mix(2.1, 0.7, max(film, soak * 0.6)) + (n0.ba - 0.5) * 0.3;
  nxz *= 1.0 - puddle;
  float wsum = puddle + film * 0.2;
  vec2 wv = texture2D(uDetailN, gxz * 0.13 + uTime * vec2(0.031, 0.017)).ba - 0.5;
  vec2 wv2 = texture2D(uDetailN, gxz.yx * 0.31 - uTime * vec2(0.043, 0.027)).ba - 0.5;
  if (wsum > 0.004) {
    float rf = 1.0 - smoothstep(10.0, 34.0, gDist);
    vec2 rip = vec2(0.0);
    if (rf > 0.0) {
      vec2 gp2 = vec2(0.8 * gxz.x - 0.6 * gxz.y, 0.6 * gxz.x + 0.8 * gxz.y);
      vec2 r2 = gRipple(gp2, uTime * 0.87, 1.31, 2.0);
      rip = gRipple(gxz, uTime, 0.83, 1.0) + vec2(0.8 * r2.x + 0.6 * r2.y, -0.6 * r2.x + 0.8 * r2.y) * 0.9 + gRipple(gxz.yx, uTime * 1.13, 0.57, 3.0).yx * 0.6;
      rip *= rf * (0.3 + 0.7 * uRain) * 0.3 * smoothstep(0.0, 0.08, depth);
    }
    nxz += (rip + (wv * 0.03 + wv2 * 0.018) * (0.4 + 0.6 * deep)) * wsum;
    rough += (1.0 - rf) * 0.03 * puddle * uRain;
  }
  gSoak = soak;
  gRough = rough; gNxz = nxz; gPuddle = puddle; gWet = wet; gFilm = film;
}
`,
  apronReflections = `
{
  vec3 gV = normalize(cameraPosition - vGWorld);
  vec4 rc = uReflMatrix * vec4(vGWorld.x, 0.0, vGWorld.z, 1.0);
  vec2 ruv = rc.xy / max(rc.w, 1e-4);
  vec2 gf = normalize(-gV.xz + vec2(1e-5)); vec2 gs = vec2(-gf.y, gf.x);
  float sinE = clamp(gV.y, 0.03, 1.0);
  float dk = (gPuddle + gFilm * 0.15 + 0.03) / (1.0 + length(cameraPosition - vGWorld) * 0.07);
  vec2 tilt = vec2(dot(gNxz, gs) * sinE, dot(gNxz, gf)) * dk;
  tilt = clamp(tilt, vec2(-0.12), vec2(0.12));
  ruv += tilt * uReflScale;
  float r = material.roughness;
  // puddles: sharp mirror. Damp asphalt: only a heavily blurred, vertically stretched reflection that tightens a
  // little at grazing angles (so it reads as a sheen, not as a second mirror)
  float graz = pow(1.0 - clamp(gV.y, 0.0, 1.0), 5.0);
  float lodP = clamp(r * 9.5 - 0.45, 0.0, 6.5) + 0.9;      // puddles: a touch soft, never razor sharp
  float lodD = clamp(3.0 + r * 6.5 - 3.4 * graz, 2.0, 7.5);
  float lod = mix(mix(lodD, min(lodD, 2.6 + r * 5.0), gSoak), lodP, gPuddle) + uReflLod;
  vec2 st = vec2(0.0, r * 0.11 + (1.0 - gPuddle) * 0.05);
  vec2 lo = vec2(0.002), NoColorSpace = vec2(0.998);
  vec3 pr = textureLod(uRefl, clamp(ruv, lo, NoColorSpace), lod).rgb * 0.5
          + textureLod(uRefl, clamp(ruv + st, lo, NoColorSpace), lod + 0.6).rgb * 0.25
          + textureLod(uRefl, clamp(ruv - st * 0.6, lo, NoColorSpace), lod + 0.6).rgb * 0.25;
  pr = min(pr, vec3(48.0));
  float pw = mix(1.0 - smoothstep(0.55, 0.9, r), 1.0, max(gPuddle, gSoak)) * uReflOn;
  radiance = mix(radiance, pr, pw);
}
`;

function apronMesh(game, textures, apron, pavement) {
  const { mask, area, plane } = apron;
  // Keep the two smoothstep edges constant to preserve rounding in the
  // reflection pass. Only validated numbers are converted to GLSL literals.
  const concrete = apron.concrete.map(glslNumber).join(', ');
  let uniforms = {
      uTime: { value: 0 },
      uRain: { value: 0.6 },
      uWetG: (game.mats && game.mats.uniforms && game.mats.uniforms.wet) || { value: 1 },
      uReflOn: { value: 0 },
      uReflLod: { value: 0 },
      uMarkRes: { value: textures.marks.image.width },
      uMaskRes: { value: textures.mask.image.width },
      uMask: { value: textures.mask },
      uMarks: { value: textures.marks },
      uDetail: { value: textures.detail },
      uDetailN: { value: textures.detailN },
      uRefl: { value: textures.black },
      uMaskRect: { value: new Vector3(mask.x0, mask.z0, 1 / mask.size) },
      uMarkRect: { value: new Vector4(area.x0, area.z0, 1 / area.w, 1 / area.h) },
      uReflMatrix: { value: new Matrix4() },
      uReflScale: { value: new Vector2(0.5, 0.5) },
    },
    material = new MeshStandardMaterial({ color: 16777215, roughness: 1, metalness: 0 });
  material.name = 'apron_wet';
  material.userData.cpFinish = 'wet';
  material.onBeforeCompile = (r) => {
    (Object.assign(r.uniforms, uniforms),
      (r.vertexShader =
        `varying vec3 vGWorld;
` +
        r.vertexShader.replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
  vGWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;`,
        )),
      (r.fragmentShader = r.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
` + apronCommon,
        )
        .replace('#include <map_fragment>', apronMap(concrete))
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = gRough;')
        .replace(
          '#include <normal_fragment_maps>',
          `#include <normal_fragment_maps>
  normal = normalize(mat3(viewMatrix) * normalize(vec3(-gNxz.x, 1.0, -gNxz.y)));`,
        )
        .replace(
          '#include <lights_physical_fragment>',
          `#include <lights_physical_fragment>
  material.specularColor = mix(material.specularColor, vec3(0.075), max(gPuddle, gSoak * 0.5));`,
        )
        .replace(
          '#include <lights_fragment_maps>',
          `#include <lights_fragment_maps>
` + apronReflections,
        )
        .replace(
          '#include <lights_fragment_end>',
          `#include <lights_fragment_end>
  reflectedLight.directSpecular = min(reflectedLight.directSpecular, vec3(40.0));`,
        )));
  };
  material.customProgramCacheKey = () => 'harbor-apron-3:' + concrete;
  let geometry = pavement ?? new PlaneGeometry(plane[0], plane[1], 1, 1)
      .rotateX(-Math.PI / 2)
      .translate(plane[2], 0, plane[3]),
    mesh = new Mesh(geometry, material);
  mesh.receiveShadow = true;
  mesh.castShadow = false;
  mesh.name = 'apron';
  mesh.matrixAutoUpdate = false;
  mesh.updateMatrix();
  return { mesh: mesh, material: material, uniforms: uniforms };
}

function planarReflection(game, uniforms, hide) {
  let camera = new PerspectiveCamera();
  camera.layers.set(0);
  camera.matrixAutoUpdate = true;
  let target = new WebGLRenderTarget(16, 16, {
    type: HalfFloatType,
    format: RGBAFormat,
    colorSpace: LinearSRGBColorSpace,
    minFilter: LinearMipmapLinearFilter,
    magFilter: LinearFilter,
    generateMipmaps: true,
    depthBuffer: true,
    stencilBuffer: false,
    samples: 0,
  });
  target.texture.name = 'planarReflection';
  let eye = new Vector3(),
    lookAt = new Vector3(),
    rotation = new Matrix4(),
    resolution = new Vector2(),
    plane = new Plane(),
    clip = new Vector4(),
    q = new Vector4(),
    bias = new Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1),
    visibility = [],
    reflection = { target: target, camera: camera, enabled: true, active: false };
  function reflect(renderer, scene, source) {
    let scale = game.quality.planar || 0;
    if (!reflection.enabled || scale <= 0) {
      uniforms.uReflOn.value = 0;
      reflection.active = false;
      return;
    }
    if ((eye.setFromMatrixPosition(source.matrixWorld), eye.y < 0.03)) {
      uniforms.uReflOn.value = 0;
      reflection.active = false;
      return;
    }
    let viewport = game.render && game.render.resolution;
    viewport && viewport.x > 8 ? resolution.copy(viewport) : renderer.getDrawingBufferSize(resolution);
    let width = Math.max(64, Math.round((resolution.x * scale) / 16) * 16),
      height = Math.max(32, Math.round((resolution.y * scale) / 8) * 8);
    (target.width !== width || target.height !== height) && target.setSize(width, height);
    rotation.extractRotation(source.matrixWorld);
    lookAt.set(0, 0, -1).applyMatrix4(rotation).add(eye);
    camera.position.set(eye.x, -eye.y, eye.z);
    camera.up.set(0, 1, 0).applyMatrix4(rotation);
    camera.up.y = -camera.up.y;
    lookAt.y = -lookAt.y;
    camera.lookAt(lookAt);
    camera.near = source.near;
    camera.far = source.far;
    camera.updateMatrixWorld(true);
    camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
    camera.projectionMatrix.copy(source.projectionMatrix);
    uniforms.uReflMatrix.value
      .copy(bias)
      .multiply(camera.projectionMatrix)
      .multiply(camera.matrixWorldInverse);
    plane.normal.set(0, 1, 0);
    plane.constant = 0.01;
    plane.applyMatrix4(camera.matrixWorldInverse);
    clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
    let elements = camera.projectionMatrix.elements;
    q.x = (Math.sign(clip.x) + elements[8]) / elements[0];
    q.y = (Math.sign(clip.y) + elements[9]) / elements[5];
    q.z = -1;
    q.w = (1 + elements[10]) / elements[14];
    clip.multiplyScalar(2 / clip.dot(q));
    elements[2] = clip.x;
    elements[6] = clip.y;
    elements[10] = clip.z + 1;
    elements[14] = clip.w;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    let projection = source.projectionMatrix.elements;
    uniforms.uReflScale.value.set(projection[0] * 0.5, projection[5] * 0.5);
    uniforms.uReflLod.value = Math.log2(Math.max(height, 1) / 270);
    for (let w = 0; w < hide.length; w++) {
      visibility[w] = hide[w].visible;
      hide[w].visible = false;
    }
    try {
      game.render.renderWorld(camera, target);
    } finally {
      for (let w = 0; w < hide.length; w++) hide[w].visible = visibility[w];
    }
    uniforms.uRefl.value = target.texture;
    uniforms.uReflOn.value = 1;
    reflection.active = true;
  }
  reflection.pass = reflect;
  return reflection;
}
const swell = [
    [-0.92, 0.39, 9.5, 0.06],
    [-0.75, -0.66, 5.7, 0.04],
    [-0.99, 0.12, 3.3, 0.026],
    [-0.5, 0.87, 2, 0.016],
  ],
  chop = [
    [-0.8, 0.6, 1.31, 0.02],
    [-0.95, -0.31, 0.83, 0.014],
    [-0.35, -0.94, 0.57, 0.01],
    [-0.6, 0.8, 0.39, 0.007],
    [-1, 0.05, 0.27, 0.005],
    [0.3, 0.95, 0.47, 0.006],
    [-0.86, -0.51, 0.21, 0.0035],
  ];
for (let i of swell.concat(chop)) {
  let e = Math.hypot(i[0], i[1]);
  i[0] /= e;
  i[1] /= e;
  i[4] = (2 * Math.PI) / i[2];
  i[5] = Math.sqrt(9.81 * i[4]);
}
function glslNumber(value) {
  if (!Number.isFinite(value)) throw Error('Invalid harbor coordinate');
  return value.toFixed(Number.isInteger(value) ? 1 : 5);
}
function seaHeight(x, z, time, quayX) {
  let amplitude = 1 - MathUtils.smoothstep(Math.hypot(x - quayX, z), 50, 220),
    displacement = 0;
  for (let o of swell) displacement += o[3] * Math.sin(o[4] * (o[0] * x + o[1] * z) - o[5] * time);
  return oi.seaY + displacement * amplitude;
}

const swellDisplacement = swell.map(
    (i) =>
      `  { float ph = ${glslNumber(i[4])} * dot(vec2(${glslNumber(i[0])}, ${glslNumber(i[1])}), swp.xz) - ${glslNumber(i[5])} * uTime; sdisp.y += ${glslNumber(i[3])} * sin(ph); sdisp.xz += vec2(${glslNumber(i[0])}, ${glslNumber(i[1])}) * (${glslNumber(i[3] * 0.6)} * cos(ph)); }`,
  ).join(`
`),
  swellSlope = swell.map(
    (i) =>
      `  slopeA += vec2(${glslNumber(i[0])}, ${glslNumber(i[1])}) * (${glslNumber(i[3] * i[4])} * cos(${glslNumber(i[4])} * dot(vec2(${glslNumber(i[0])}, ${glslNumber(i[1])}), sxz) - ${glslNumber(i[5])} * uTime));`,
  ).join(`
`),
  chopSlope = chop.map(
    (i) =>
      `  slopeB += vec2(${glslNumber(i[0])}, ${glslNumber(i[1])}) * (${glslNumber(i[3] * i[4])} * cos(${glslNumber(i[4])} * dot(vec2(${glslNumber(i[0])}, ${glslNumber(i[1])}), sxz) - ${glslNumber(i[5])} * uTime));`,
  ).join(`
`),
  seaCommon = `
uniform float uQuayX, uHullRadius; uniform vec4 uHull;
uniform float uTime; uniform sampler2D uDetail, uDetailN; uniform vec3 uHazeA, uHazeB, uSunDirW;
varying vec3 vGWorld; varying float vSAmp;
float gRough; vec2 gNxz; float gOcc; float gSDist; float gSpark;
`,
  seaMap = `
{
  vec2 sxz = vGWorld.xz;
  float sd = length(cameraPosition - vGWorld); gSDist = sd;
  vec2 slopeA = vec2(0.0), slopeB = vec2(0.0);
${swellSlope}
${chopSlope}
  float nearB = 1.0 - smoothstep(25.0, 110.0, sd);
  vec2 t1 = texture2D(uDetailN, sxz * 0.113 + uTime * vec2(-0.021, 0.009)).ba - 0.5;
  vec2 t2 = texture2D(uDetailN, sxz * 0.031 + uTime * vec2(-0.007, -0.004)).ba - 0.5;
  vec2 t3 = texture2D(uDetailN, sxz.yx * 0.39 + uTime * vec2(0.031, -0.027)).ba - 0.5;
  gNxz = slopeA * vSAmp + slopeB * nearB + t1 * 0.2 + t2 * 0.24 + t3 * 0.1 * nearB;
  // Foam and scum along the quay wall and the moored hull.
  float dq = sxz.x - uQuayX;
  vec2 hq = abs(sxz - uHull.xy) - uHull.zw;
  float dh = length(max(hq, 0.0)) + min(max(hq.x, hq.y), 0.0) - uHullRadius;
  float de = min(dq, dh);
  vec4 fn = texture2D(uDetail, sxz * 0.41 + uTime * vec2(-0.012, 0.007));
  vec4 fn2 = texture2D(uDetail, sxz * 0.093 + uTime * vec2(0.004, 0.003));
  float band = 1.0 - smoothstep(0.0, 0.2 + fn2.g * fn2.g * 2.2, de);
  float foam = clamp(band * smoothstep(0.5, 0.68, fn.a * 0.55 + fn.r * 0.25 + fn2.g * 0.3 + band * 0.2), 0.0, 1.0) * step(-0.3, de);
  float scum = (1.0 - smoothstep(0.0, 5.0, de)) * smoothstep(0.4, 0.7, fn2.g);
  vec3 alb = vec3(0.0045, 0.013, 0.017);
  alb = mix(alb, vec3(0.03, 0.04, 0.034), scum * 0.6);
  alb = mix(alb, vec3(0.3, 0.32, 0.3), foam * 0.7);
  diffuseColor.rgb *= alb;
  // wind structure: broad cat's-paw patches (ruffled, darker, duller) between calmer slicks, plus long swell shading
  vec4 fn3 = texture2D(uDetail, sxz * 0.0123 + uTime * vec2(0.0016, 0.0011));
  float gust = smoothstep(0.38, 0.62, fn2.g * 0.45 + fn3.g * 0.75 - 0.1);
  float swell = sin(dot(sxz, vec2(-0.118, 0.05)) - uTime * 0.55 + fn3.a * 5.0) * 0.5 + 0.5;
  gNxz = gNxz * mix(0.4, 1.35, gust) + vec2(-0.92, 0.39) * (swell - 0.5) * 0.07;
  gSpark = mix(0.55, 1.0, swell) * mix(1.0, 0.6, gust);
  diffuseColor.rgb *= mix(1.0, 0.6, gust);
  gRough = mix(mix(0.1, 0.32, smoothstep(12.0, 380.0, sd)) * mix(0.62, 1.5, gust), 0.65, max(foam, scum * 0.3));
  gNxz *= 1.0 - foam * 0.6;
  gOcc = mix(0.3, 1.0, smoothstep(0.0, 8.0, de)) * mix(0.8, 1.05, swell);
}
`,
  seaHaze = `
{
  vec3 sdir = normalize(vGWorld - cameraPosition);
  float toSun = pow(max(dot(normalize(sdir.xz + vec2(1e-5)), normalize(uSunDirW.xz)), 0.0), 3.0);
  vec3 hz = mix(uHazeA, uHazeB, toSun);
  outgoingLight = mix(outgoingLight, hz, smoothstep(220.0, 860.0, gSDist) * 0.8);
}
`;

function gridSteps(start, end, step, growth, maxStep) {
  let coords = [start],
    coord = start,
    gap = step;
  for (; coord < end - 0.001; ) {
    coord = Math.min(end, coord + gap);
    coords.push(coord);
    gap = Math.min(maxStep, gap * growth);
  }
  return coords;
}
function seaMesh(textures, apron) {
  const { plane, hull } = apron;
  const quayX = apron.edge ?? oi.quayX,
    edge = quayX - 2.5,
    limit = plane[1] / 2 - 2;
  let seaY = oi.seaY,
    cols = gridSteps(edge, 880, 0.75, 1.075, 120),
    sideRows = gridSteps(48, 880, 0.9, 1.085, 120),
    rows = sideRows
      .map((M) => -M)
      .reverse()
      .concat(gridSteps(-48 + 0.9, 48 - 0.9, 0.9, 1, 0.9), sideRows.slice(0)),
    width = cols.length,
    height = rows.length,
    corners = 12,
    positions = new Float32Array((width * height + corners) * 3),
    indices = [],
    cursor = 0;
  for (let M = 0; M < height; M++)
    for (let E = 0; E < width; E++) {
      positions[cursor++] = cols[E];
      positions[cursor++] = seaY;
      positions[cursor++] = rows[M];
    }
  for (let M = 0; M < height - 1; M++)
    for (let E = 0; E < width - 1; E++) {
      let w = M * width + E,
        S = w + 1,
        z = w + width,
        H = z + 1;
      indices.push(w, z, S, S, z, H);
    }
  let addQuad = (M, E, w, S) => {
    let z = cursor / 3;
    for (let [H, O] of [
      [M, E],
      [w, E],
      [M, S],
      [w, S],
    ]) {
      positions[cursor++] = H;
      positions[cursor++] = seaY;
      positions[cursor++] = O;
    }
    indices.push(z, z + 2, z + 1, z + 1, z + 2, z + 3);
  };
  addQuad(-880, -880, edge, -limit);
  addQuad(-880, limit, edge, 880);
  addQuad(-880, -limit, -limit, limit);
  let geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(positions, 3));
  let normals = new Float32Array(positions.length);
  for (let M = 1; M < normals.length; M += 3) normals[M] = 1;
  geometry.setAttribute('normal', new BufferAttribute(normals, 3));
  geometry.setIndex(indices);
  geometry.boundingSphere = new Sphere(new Vector3(0, seaY, 0), 1300);
  let hazeA = en.horizonAway.clone().multiplyScalar(0.85),
    hazeB = en.horizon.clone().multiplyScalar(0.8),
    uniforms = {
      uTime: { value: 0 },
      uHull: { value: new Vector4(...hull.slice(0, 4)) },
      uHullRadius: { value: hull[4] },
      uQuayX: { value: quayX },
      uDetail: { value: textures.detail },
      uDetailN: { value: textures.detailN },
      uHazeA: { value: hazeA },
      uHazeB: { value: hazeB },
      uSunDirW: { value: Mn.dir.clone() },
    },
    material = new MeshStandardMaterial({ color: 16777215, roughness: 0.1, metalness: 0 });
  material.name = 'sea';
  material.onBeforeCompile = (M) => {
    (Object.assign(M.uniforms, uniforms),
      (M.vertexShader =
        `uniform float uQuayX; uniform float uTime; varying vec3 vGWorld; varying float vSAmp;
` +
        M.vertexShader.replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
  vec3 swp = (modelMatrix * vec4(transformed, 1.0)).xyz;
  vSAmp = 1.0 - smoothstep(50.0, 220.0, distance(swp.xz, vec2(uQuayX, 0.0)));
  vec3 sdisp = vec3(0.0);
${swellDisplacement}
  transformed += sdisp * vSAmp;
  vGWorld = swp;`,
        )),
      (M.fragmentShader = M.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
` + seaCommon,
        )
        .replace('#include <map_fragment>', seaMap)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = gRough;')
        .replace(
          '#include <normal_fragment_maps>',
          `#include <normal_fragment_maps>
  normal = normalize(mat3(viewMatrix) * normalize(vec3(-gNxz.x, 1.0, -gNxz.y)));`,
        )
        .replace(
          '#include <lights_fragment_maps>',
          `#include <lights_fragment_maps>
  radiance *= gOcc; iblIrradiance *= gOcc;`,
        )
        .replace(
          '#include <lights_fragment_end>',
          `#include <lights_fragment_end>
  { // sun glitter: strongest along the sun's azimuth, calmer to the sides; broken by swell and cat's paws
    vec3 sv = normalize(vGWorld - cameraPosition);
    float az = max(dot(normalize(sv.xz + vec2(1e-5)), normalize(uSunDirW.xz)), 0.0);
    reflectedLight.directSpecular = min(reflectedLight.directSpecular, vec3(40.0)) * gSpark * mix(0.3, 1.0, az * az * az);
  }`,
        )
        .replace(
          '#include <opaque_fragment>',
          seaHaze +
            `
#include <opaque_fragment>`,
        )));
  };
  material.customProgramCacheKey = () => 'harbor-sea-1';
  let mesh = new Mesh(geometry, material);
  mesh.name = 'sea';
  mesh.receiveShadow = true;
  mesh.castShadow = false;
  mesh.frustumCulled = false;
  mesh.matrixAutoUpdate = false;
  let skirtMaterial = new MeshStandardMaterial({ color: 724238, roughness: 0.55, metalness: 0 }),
    skirt = new Mesh(
      new PlaneGeometry(plane[1], 4.4).rotateY(Math.PI / 2).translate(quayX - 0.12, -2.18, plane[3]),
      skirtMaterial,
    );
  skirt.name = 'quaySkirt';
  skirt.receiveShadow = true;
  skirt.matrixAutoUpdate = false;
  return { mesh: mesh, skirt: skirt, uniforms: uniforms, material: material };
}

const rainCommon = `
uniform vec3 uBoxMin[4]; uniform vec3 uBoxMax[4];
bool wInside(vec3 p){
  for (int i = 0; i < 4; i++) { if (all(greaterThan(p, uBoxMin[i])) && all(lessThan(p, uBoxMax[i]))) return true; }
  return false;
}
float wPhase(float c){ float g = 0.72; return (1.0 - g * g) / (12.566 * pow(1.0 + g * g - 2.0 * g * c, 1.5)); }
`,
  rainVertex = `
uniform vec4 uEave; uniform float uQuayX,uSeaY;
uniform float uTime, uRain, uPix, uDrip; uniform vec3 uVel, uBox, uSunDir, uSunCol, uAmb;
attribute vec4 aSeed;
varying vec3 vCol; varying float vA; varying vec2 vUv;
${rainCommon}
uniform vec4 uSky[8];   // roof openings (x, z, half w, half d): rain falls through these into the shed
bool wSky(vec3 p){
  for (int i = 0; i < 8; i++) { if (abs(p.x - uSky[i].x) < uSky[i].z && abs(p.z - uSky[i].y) < uSky[i].w) return true; }
  return false;
}
void main(){
  vUv = position.xy;
  float sp = 0.82 + 0.36 * aSeed.w;
  vec3 vel = uVel * sp;
  vec3 p; float len; float kill = 0.0;
  if (aSeed.w < 0.0) {                       // Water falls in a thin line below a roof edge.
    float T = 1.19; float t = fract(uTime / T * (0.9 + 0.2 * aSeed.y) + aSeed.z) * T;
    p = vec3(mix(uEave.x, uEave.y, aSeed.x), uEave.z - 4.9 * t * t, uEave.w + 0.05 * sin(aSeed.x * 911.0));
    vel = vec3(0.0, -9.81 * t - 0.3, 0.0); len = 0.022 * length(vel) + 0.03;
    kill = 1.0 - uDrip;
    if (fract(aSeed.x * 37.7) > 0.55 + 0.45 * uRain) kill = 1.0;
  } else {
    p = aSeed.xyz * uBox + vel * uTime;
    p = mod(p - cameraPosition + 0.5 * uBox, uBox) - 0.5 * uBox + cameraPosition;
    len = 0.03 * length(vel);
    if (fract(aSeed.w * 7.13 + aSeed.x) > uRain) kill = 1.0;
    if (wInside(p) && !wSky(p)) kill = 1.0;
  }
  if (p.y < (p.x > uQuayX ? uSeaY : 0.0)) kill = 1.0;
  vec3 dir = normalize(vel);
  vec3 toP = p - cameraPosition; float dist = length(toP);
  vec3 side = normalize(cross(dir, toP));
  float w0 = 0.005 + 0.004 * fract(aSeed.w * 3.7);
  float w = max(w0, dist * uPix * 0.75);
  vec3 wp = p + dir * (len * (position.y - 0.5)) + side * (w * position.x);
  float a = (w0 / w) * smoothstep(0.7, 2.6, dist) * (1.0 - smoothstep(0.38, 0.5, dist / uBox.x));
  float c = dot(toP / max(dist, 1e-3), uSunDir);
  vCol = uAmb + uSunCol * wPhase(c);
  vA = a * (0.55 + 0.45 * fract(aSeed.w * 13.3));
  gl_Position = kill > 0.5 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * viewMatrix * vec4(wp, 1.0);
}`,
  rainFragment = `
varying vec3 vCol; varying float vA; varying vec2 vUv;
void main(){
  float x = 1.0 - abs(vUv.x) * 2.0;
  float e = smoothstep(0.0, 0.12, vUv.y) * smoothstep(1.0, 0.55, vUv.y);
  gl_FragColor = vec4(vCol, vA * x * e);
}`,
  splashVertex = `
uniform float uSplashEdge; uniform float uTime, uRain; uniform vec3 uSunDir, uSunCol, uAmb, uMaskRect; uniform sampler2D uMask;
attribute vec4 aSeed;
varying vec3 vCol; varying float vA; varying vec2 vUv; varying float vLife;
${rainCommon}
vec2 sHash(vec2 p){ vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
void main(){
  vUv = position.xy;
  float period = 0.26 + 0.14 * aSeed.z;
  float tt = uTime / period + aSeed.w * 10.0; float cyc = floor(tt); float life = fract(tt);
  vec2 r = sHash(aSeed.xy * 91.7 + cyc * 0.371);
  vec2 rr = r - 0.5; rr *= 0.35 + 1.3 * abs(rr);                    // denser near the player
  vec2 snap = floor(cameraPosition.xz / 4.0) * 4.0;
  vec3 p = vec3(snap.x + rr.x * 30.0, 0.0, snap.y + rr.y * 30.0);
  float kill = 0.0;
  vec2 muv = (p.xz - uMaskRect.xy) * uMaskRect.z;
  float inM = step(0.0, muv.x) * step(muv.x, 1.0) * step(0.0, muv.y) * step(muv.y, 1.0);
  float pud = step(textureLod(uMask, muv, 0.0).r, 0.49) * inM;
  float k = fract(aSeed.w * 5.3 + cyc * 0.17);
  if (pud < 0.5 && k > 0.3) kill = 1.0;
  if (k > 0.2 + 0.8 * uRain) kill = 1.0;
  if (p.x > uSplashEdge || wInside(p + vec3(0.0, 0.2, 0.0))) kill = 1.0;
  float sz = mix(0.04, 0.08, aSeed.z) * mix(0.65, 1.0, pud);
  float wd = sz * (0.7 + 1.5 * life), ht = sz * (0.4 + 1.3 * sin(life * 3.14159));
  vec3 toP = p - cameraPosition; float dist = length(toP);
  vec3 side = normalize(vec3(toP.z, 0.0, -toP.x));
  vec3 wp = p + side * (wd * position.x * 2.0) + vec3(0.0, ht * position.y + 0.004, 0.0);
  float c = dot(toP / max(dist, 1e-3), uSunDir);
  vCol = uAmb * 1.4 + uSunCol * wPhase(c) * 0.8;
  vA = (1.0 - life) * (1.0 - smoothstep(11.0, 15.0, dist)) * mix(0.5, 1.0, pud);
  vLife = life;
  gl_Position = kill > 0.5 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * viewMatrix * vec4(wp, 1.0);
}`,
  splashFragment = `
varying vec3 vCol; varying float vA; varying vec2 vUv; varying float vLife;
void main(){
  float x = vUv.x * 2.0, y = vUv.y;
  // little crown: a rim arc that opens outward, plus a few thrown droplets
  float dome = smoothstep(1.0, 0.25, length(vec2(x * 1.15, y * 1.5)));
  float crown = dome * (0.35 + 0.65 * smoothstep(0.25, 0.75, length(vec2(x, y * 1.4))));
  float core = smoothstep(0.5, 0.0, length(vec2(x * 1.6, (y - 0.25) * 1.6))) * (1.0 - vLife);
  float dots = smoothstep(0.16, 0.05, length(vec2(abs(x) - 0.75, y - 0.82))) + smoothstep(0.14, 0.04, length(vec2(x - 0.2, y - 0.93)));
  float a = clamp(crown * 0.5 + core * 0.8 + dots * 0.0, 0.0, 1.0) * vA * 0.6;
  if (a < 0.003) discard;
  gl_FragColor = vec4(vCol, a);
}`;

function rainGeometry(drops, drips, random) {
  let geometry = new InstancedBufferGeometry();
  geometry.setAttribute(
    'position',
    new BufferAttribute(new Float32Array([-0.5, 0, 0, 0.5, 0, 0, -0.5, 1, 0, 0.5, 1, 0]), 3),
  );
  geometry.setIndex([0, 1, 2, 2, 1, 3]);
  let seeds = new Float32Array((drops + drips) * 4);
  for (let o = 0; o < (drops + drips) * 4; o++) seeds[o] = random();
  for (let o = drops; o < drops + drips; o++) seeds[o * 4 + 3] = -1;
  geometry.setAttribute('aSeed', new InstancedBufferAttribute(seeds, 4));
  geometry.instanceCount = drops + drips;
  geometry.boundingSphere = new Sphere(new Vector3(), 1e5);
  return geometry;
}
function rainField(game, textures, apron) {
  let random = game.rng && game.rng.fork ? game.rng.fork() : Math.random,
    density = Math.max(0.15, game.quality.rain || 0.5),
    drops = Math.round(9e3 * density),
    drips = 260,
    splashes = Math.round(900 * density),
    minBounds = [0, 1, 2, 3].map(() => new Vector3()),
    maxBounds = [0, 1, 2, 3].map(() => new Vector3()),
    sun = Mn.color.clone().multiplyScalar(1.9),
    ambient = en.fog.clone().multiplyScalar(0.15),
    shared = {
      uTime: { value: 0 },
      uRain: { value: 0.6 },
      uBoxMin: { value: minBounds },
      uBoxMax: { value: maxBounds },
      uSunDir: { value: Mn.dir.clone() },
      uSunCol: { value: sun },
      uAmb: { value: ambient },
    },
    openings = [0, 1, 2, 3, 4, 5, 6, 7].map(() => new Vector4(0, 0, -1, -1)),
    uniforms = {
      ...shared,
      uSky: { value: openings },
      uPix: { value: 0.002 },
      uEave: { value: new Vector4(...apron.eave) },
      uQuayX: { value: oi.quayX },
      uSeaY: { value: oi.seaY },
      uDrip: { value: 0 },
      uVel: { value: new Vector3(-2.6, -9.4, 1.1) },
      uBox: { value: new Vector3(26, 15, 26) },
    },
    material = new ShaderMaterial({
      uniforms: uniforms,
      vertexShader: rainVertex,
      fragmentShader: rainFragment,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      side: DoubleSide,
      fog: false,
    }),
    rain = new Mesh(rainGeometry(drops, drips, random), material);
  rain.frustumCulled = false;
  rain.renderOrder = 900;
  rain.name = 'rain';
  rain.matrixAutoUpdate = false;
  rain.castShadow = rain.receiveShadow = false;
  let splashUniforms = {
      ...shared,
      uSplashEdge: { value: oi.quayX - 0.3 },
      uMask: { value: textures.mask },
      uMaskRect: { value: new Vector3(apron.mask.x0, apron.mask.z0, 1 / apron.mask.size) },
    },
    splashMaterial = new ShaderMaterial({
      uniforms: splashUniforms,
      vertexShader: splashVertex,
      fragmentShader: splashFragment,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      side: DoubleSide,
      fog: false,
    }),
    splash = new Mesh(rainGeometry(splashes, 0, random), splashMaterial);
  splash.frustumCulled = false;
  splash.renderOrder = 890;
  splash.name = 'rainSplash';
  splash.matrixAutoUpdate = false;
  let level = 0.6,
    target = 0.6,
    thunder = 22 + random() * 25,
    time = 0,
    resolution = new Vector2();
  return {
    rain: rain,
    splash: splash,
    wind: uniforms.uVel.value,
    setRain(w) {
      target = Math.min(1, Math.max(0, w));
    },
    get rainLevel() {
      return level;
    },
    update(w) {
      time += w;
      level += (target - level) * Math.min(1, w * 0.8);
      shared.uTime.value = time;
      shared.uRain.value = level;
      rain.visible = splash.visible = level > 0.01;
      let S = game.camera;
      if (S) {
        let O = game.render && game.render.resolution;
        O && O.x > 8 ? resolution.copy(O) : game.renderer.getDrawingBufferSize(resolution);
        uniforms.uPix.value = (2 * Math.tan((S.fov * Math.PI) / 360)) / Math.max(1, resolution.y);
      }
      let z = (game.level && game.level.interiorBoxes) || [];
      for (let O = 0; O < 4; O++) {
        let q = z[O];
        q && q.min && q.max
          ? (minBounds[O].set(q.min.x - 0.15, q.min.y - 1, q.min.z - 0.15),
            maxBounds[O].set(q.max.x + 0.15, q.max.y + 0.3, q.max.z + 0.15))
          : (minBounds[O].set(0, 0, 0), maxBounds[O].set(0, 0, 0));
      }
      uniforms.uDrip.value = z.length ? 1 : 0;
      let H = (game.level && game.level.skylights) || [];
      for (let O = 0; O < 8; O++) {
        let q = H[O];
        q && q.w > 0
          ? openings[O].set(q.x, q.z, q.w * 0.5, (q.d || q.w) * 0.5)
          : openings[O].set(0, 0, -1, -1);
      }
      thunder -= w;
      thunder <= 0 &&
        ((thunder = 30 + random() * 30), game.events.emit('thunder', { intensity: 0.3 + 0.7 * random() }));
    },
  };
}

export { fractalNoise, latticeNoise, sampleWetMask, smoothRange, saturate, glslNumber };

export async function harborGround(G, apron, { pavement = null, prePass = null } = {}) {
  const { mask } = apron;
  let high = (G.quality.tex || 512) >= 1024,
    anisotropy = Math.min(
      8,
      G.renderer.capabilities.getMaxAnisotropy ? G.renderer.capabilities.getMaxAnisotropy() : 1,
    ),
    maskSize = high ? 1024 : 512,
    bytes = wetMask(apron, maskSize),
    maskTexture = dataTexture(bytes, maskSize, { repeat: false, aniso: 2 }),
    detailSize = high ? 512 : 256,
    { det: detailPixels, nrm: normalPixels } = surfaceDetail(detailSize),
    detailTexture = dataTexture(detailPixels, detailSize, { aniso: anisotropy }),
    detailNormals = dataTexture(normalPixels, detailSize, { aniso: anisotropy });
  if (!pavement) try {
    document.fonts &&
      document.fonts.load &&
      (await Promise.race([
        document.fonts.load('900 40px "Big Shoulders Display"'),
        new Promise((M) => setTimeout(M, 350)),
      ]));
  } catch {}
  let markings = pavement
      ? new DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1)
      : markingTexture(apron, high ? 2048 : 1024, anisotropy),
    black = new DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
  if (pavement) markings.needsUpdate = true;
  black.needsUpdate = true;
  let textures = {
      mask: maskTexture,
      detail: detailTexture,
      detailN: detailNormals,
      marks: markings,
      black: black,
    },
    root = new Group();
  root.name = 'ground';
  let surface = apronMesh(G, textures, apron, pavement),
    sea = seaMesh(textures, apron),
    weather = rainField(G, textures, apron);
  root.add(surface.mesh, sea.mesh, sea.skirt, weather.rain, weather.splash);
  G.scene.add(root);
  let reflection = planarReflection(G, surface.uniforms, [
    surface.mesh,
    sea.mesh,
    weather.rain,
    weather.splash,
  ]);
  if (prePass) prePass(reflection.pass);
  else G.render?.addPrePass?.(reflection.pass);
  let sheltered = (M, E) => {
      let w = G.level && G.level.interiorBoxes;
      if (!w) return false;
      for (let S = 0; S < w.length; S++) {
        let z = w[S];
        if (z && z.min && M > z.min.x && M < z.max.x && E > z.min.z && E < z.max.z) return true;
      }
      return false;
    },
    onMask = (M, E) => M > mask.x0 && M < mask.x0 + mask.size && E > mask.z0 && E < mask.z0 + mask.size,
    elapsed = 0,
    ground = {
      kind: 'harbor',
      root,
      apron: surface.mesh,
      sea: sea.mesh,
      rain: weather.rain,
      planar: reflection,
      reflectionTarget: reflection.target,
      reflectionCamera: reflection.camera,
      maskTexture: maskTexture,
      uniforms: surface.uniforms,
      puddleDepth(M, E) {
        return M > oi.quayX || !onMask(M, E) || sheltered(M, E)
          ? -0.2
          : 0.5 - sampleWetMask(mask, bytes, maskSize, M, E, 0);
      },
      isPuddle(M, E) {
        return ground.puddleDepth(M, E) > 0.015;
      },
      wetnessAt(M, E) {
        if (M > oi.quayX) return 1;
        if (sheltered(M, E)) return 0.12;
        if (!onMask(M, E)) return 0.6;
        let w = 0.5 - sampleWetMask(mask, bytes, maskSize, M, E, 0);
        if (w > 0.015) return 1;
        let S = MathUtils.smoothstep,
          z = S(w, -0.11, 0),
          H = S(w, -0.65, -0.02),
          O = 1 - S(sampleWetMask(mask, bytes, maskSize, M, E, 1) + H * 0.55, 0.2, 0.42);
        return Math.min(0.95, 0.25 + (1 - O) * 0.4 + z * 0.3);
      },
      seaHeight(M, E) {
        return seaHeight(M, E, elapsed, apron.edge ?? oi.quayX);
      },
      setRain(M) {
        weather.setRain(M);
      },
      get rainLevel() {
        return weather.rainLevel;
      },
      setReflections(M) {
        reflection.enabled = !!M;
      },
      update(M) {
        elapsed += M;
        weather.update(M);
        surface.uniforms.uTime.value = elapsed;
        surface.uniforms.uRain.value = weather.rainLevel;
        sea.uniforms.uTime.value = elapsed;
      },
    };
  return ground;
}
