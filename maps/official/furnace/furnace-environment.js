import { Mn, Pr, en, skySource } from '../../../engine/world.js';

/* The supplied draft ends at the perimeter walls. Everything in this module
 * is authored presentation. The mill skyline and signs add no colliders. */
function furnaceConfigure() {
  Mn.dir.set(-.48, .77, .42).normalize();
  Mn.color.setRGB(1, .90, .75);
  Mn.intensity = 4.2;
  en.zenith.setRGB(.23, .36, .45);
  en.horizon.setRGB(.67, .63, .54);
  en.horizonAway.setRGB(.47, .54, .58);
  en.fog.setRGB(.54, .57, .57);
  skySource.fragment = `
    precision highp float;
    varying vec3 vDir;
    uniform float uEnv;
    uniform vec3 uSunDir,uZen,uHor,uHorAway,uSunCol;
    void main() {
      vec3 d = normalize(vDir);
      float h = max(d.y, 0.);
      float s = max(dot(d, uSunDir), 0.);
      float towards = dot(normalize(d.xz + vec2(.0001)), normalize(uSunDir.xz)) * .5 + .5;
      vec3 horizon = mix(uHorAway, uHor, towards * towards);
      vec3 sky = mix(horizon, uZen, pow(smoothstep(0., .95, h), .50));
      sky += uSunCol * (.10 * pow(s, 12.) + .4 * pow(s, 140.));
      sky += uSunCol * (1. - uEnv) * 36. * smoothstep(.99993, .99998, s);
      gl_FragColor = vec4(mix(sky, vec3(.19, .19, .17), smoothstep(0., .55, -d.y)), 1.);
    }`;
  for (const preset of Object.values(Pr)) preset.rain = 0;
}

function furnaceGround(G) {
  return {
    stub: false, kind: 'dry-furnace', wetnessAt: () => 0, isPuddle: () => false,
    surfaceAt: (x, z) => G.level?.groundSurfaceAt(x, z) || 'concrete',
    update() { G.render.post.wet = 0; G.mats.uniforms.wet.value = 0; },
  };
}

function furnaceLighting(G, root) {
  G.render.post.wet = 0;
  G.mats.uniforms.wet.value = 0;
  Object.assign(G.render.tune, {volSigma: .0011, volInteriorDustDensity: 1, volFarHaze: .18,
    aoRadius: .27, aoIntensity: .65, aoStrength: .55, grain: .003, ca: .0001,
    bloom: .036, vignette: .11, lookSat: 1.02});
  if (G.params.source !== '1') furnaceSigns(G.THREE, root);
  return {lamps: [], stats: {weather: 'dry', sunDirection: Mn.dir.toArray()}};
}

function furnaceSigns(T, root) {
  const panels = new Map();
  // Enamel signs at the two lane portals and on the far walls of each site.
  function panel(letter, name, x, y, z, yaw) {
    if (!panels.has(letter)) {
      const canvas = document.createElement('canvas');
      canvas.width = 768;
      canvas.height = 256;
      const c = canvas.getContext('2d');
      c.fillStyle = '#2d3636'; c.fillRect(0, 0, 768, 256);
      c.strokeStyle = '#c7c7ac'; c.lineWidth = 4; c.strokeRect(9, 9, 750, 238);
      c.fillStyle = letter === 'A' ? '#cc713e' : '#427e86';
      c.fillRect(20, 20, 197, 216);
      c.textAlign = 'center'; c.fillStyle = '#fff5dd'; c.font = 'bold 192px sans-serif';
      c.fillText(letter, 118, 199);
      c.textAlign = 'left'; c.fillStyle = '#f4ecd5'; c.font = 'bold 70px sans-serif';
      const words = name.split(' ');
      c.fillText(words[0], 248, 122); c.fillText(words[1], 248, 203);
      c.fillStyle = '#c6c9b4'; c.font = 'bold 22px monospace'; c.fillText('FURNACE   /   WORKS', 250, 54);
      for (const bx of [17, 751]) for (const by of [17, 239]) {
        c.fillStyle = '#68685e'; c.fillRect(bx - 2, by - 2, 4, 4);
      }
      const texture = new T.CanvasTexture(canvas);
      texture.colorSpace = T.SRGBColorSpace; texture.anisotropy = 4;
      panels.set(letter, new T.MeshStandardMaterial({map: texture, roughness: .74, metalness: .12}));
    }
    const sign = new T.Mesh(plate, panels.get(letter));
    sign.position.set(x, y, z); sign.rotation.y = yaw;
    sign.name = 'furnace-site-' + letter; sign.receiveShadow = true;
    root.add(sign);
  }
  const plate = new T.PlaneGeometry(4.2, 1.4);
  panel('A', 'SMELTER FLOOR', 16.4, 4.15, 3.014, 0);
  panel('B', 'COOLING VAT', -25.0, 4.15, 3.014, 0);
  panel('A', 'SMELTER FLOOR', 27.986, 3.75, -8, -Math.PI / 2);
  panel('B', 'COOLING VAT', -27.986, 4.00, -8, Math.PI / 2);
  panel('A', 'SMELTER FLOOR', 16.9, 4.15, 1.986, Math.PI);
  panel('B', 'COOLING VAT', -16.9, 4.15, 1.986, Math.PI);
}

function furnaceBackdrop(G) {
  const T = G.THREE, root = new T.Group();
  root.name = 'furnace-mill-skyline';
  G.scene.add(root);
  const result = {stub: false, root, skyline: root, boat: null, crane: null, ship: null, gulls: null, update() {}};
  if (G.params.source === '1') return result;

  // Each kind uses one instanced draw and a per-part colour. Nothing in the
  // skyline casts into the playable area or participates in physics.
  const batches = new Map([['box', []], ['cylinder', []], ['cone', []]]);
  const matrix = new T.Object3D();
  function place(kind, x, y, z, w, h, d, color, rx = 0, rz = 0) {
    matrix.position.set(x, y, z); matrix.scale.set(w, h, d); matrix.rotation.set(rx, 0, rz);
    matrix.updateMatrix(); batches.get(kind).push([matrix.matrix.clone(), color]);
  }
  const box = (...args) => place('box', ...args);
  const cyl = (...args) => place('cylinder', ...args);
  box(0, -1.3, 0, 360, .6, 340, 0x777872);
  function hall(x, z, width, depth, height, color) {
    box(x, height / 2 - .8, z, width, height, depth, color);
    box(x, height - .77, z, width + .55, .34, depth + .55, 0x414c50);
    // Sawtooth roof monitors admit light from their vertical north faces.
    for (let mz = z - depth / 2 + 3; mz < z + depth / 2 - 2; mz += 5) {
      box(x, height - .03, mz - 1.7, width - 1, 1.4, .18, 0x55727c);
      box(x, height + .18, mz, width - .7, .25, 3.9, 0x515c5f, .30);
      for (let mx = x - width / 2 + 1; mx < x + width / 2; mx += 3.3)
        box(mx, height, mz - 1.81, .17, 1.5, .14, 0x383f40);
    }
    for (const face of [-1, 1]) {
      const fz = z + face * (depth / 2 + .025);
      box(x, height - 3.1, fz, width - 1.2, 1.65, .10, 0x536f79);
      for (let mx = x - width / 2 + 1; mx < x + width / 2; mx += 3.3)
        box(mx, height / 2, fz, .24, height - 1.1, .22, 0x525858);
    }
  }
  function stack(x, z, height, diameter) {
    cyl(x, height / 2, z, diameter, height, diameter, 0x93634e);
    for (const fraction of [.20, .46, .65, .80, .94, 1])
      cyl(x, height * fraction, z, diameter + .16, .22, diameter + .16, 0x534f49);
    for (const fraction of [.70, .85])
      cyl(x, height * fraction, z, diameter + .035, 1.05, diameter + .035, 0xb2a898);
    cyl(x, height + .22, z, diameter + .38, .42, diameter + .38, 0x414445);
  }
  hall(13, -44, 38, 18, 12, 0x887065);
  hall(-48, -3, 20, 31, 10.8, 0x748182);
  hall(45, 13, 22, 25, 12.2, 0x796e61);
  hall(-12, 46, 35, 16, 9.5, 0x72746d);
  stack(24, -48, 26, 2.9); stack(31, -47, 20, 2.4);
  stack(50, 5, 22, 2.7); stack(-9, 55, 16, 2.9);
  // Riveted tanks in the cooling yard, with ring stiffeners and conical lids.
  for (const [x, z, diameter, height] of [[-36, -15, 7.2, 11], [-39, -25, 8, 14]]) {
    cyl(x, height / 2, z, diameter, height, diameter, 0x788784);
    for (let y = 2.5; y <= height; y += 2.5)
      cyl(x, y, z, diameter + .15, .14, diameter + .15, 0x536562);
    place('cone', x, height + .78, z, diameter + .2, 1.56, diameter + .2, 0x65726f);
  }
  // Suspended pipe bridge outside the north wall.
  for (const x of [-29, -16, -3, 10, 23]) {
    for (const z of [-32, -30]) box(x, 5.35, z, .28, 10.7, .28, 0x665a50);
    box(x, 9.9, -31, .33, .28, 3.1, 0x665a50);
  }
  for (const [z, diameter] of [[-31.8, .70], [-30.5, .49]])
    cyl(-3, 10.45, z, diameter, 55, diameter, 0x98785c, 0, Math.PI / 2);

  // A ladle crane over the rear service yard identifies the smelter from
  // either spawn. The entire span is beyond the north retaining wall.
  const crane = 0xbb793f, rail = 0x544f47;
  for (const x of [-6, 27]) {
    for (const z of [-33, -38]) {
      box(x, 8.3, z, .64, 16.6, .68, crane);
      box(x, .6, z, 1.16, 1.2, 1.16, rail);
    }
    box(x, 16.7, -35.5, 1.0, .72, 6.0, crane);
  }
  for (const z of [-34.5, -36.5]) {
    for (const y of [16.9, 18.8]) box(10.5, y, z, 34.3, .26, .27, crane);
    for (let j = 0; j < 12; j++) {
      const run = 33 / 12;
      box(-6 + run * (j + .5), 17.85, z, .20, Math.hypot(run,1.9), .23, crane,
        0, (j % 2 ? 1 : -1) * Math.atan2(run, 1.9));
    }
  }
  box(16.5, 18.75, -35.5, 3.2, .85, 2.7, rail);
  box(14.7, 17.5, -33.8, 1.8, 1.9, 1.65, crane);
  box(14.7, 17.87, -32.96, 1.48, .70, .04, 0x536e77);
  for (const x of [15.9, 17.1]) cyl(x, 15.9, -35.4, .10, 5.0, .10, rail);
  cyl(16.5, 12.4, -35.4, 2.7, 1.85, 2.7, 0x6c5d53);
  cyl(16.5, 13.32, -35.4, 2.85, .22, 2.85, rail);

  const geometry = {box: new T.BoxGeometry(), cylinder: new T.CylinderGeometry(.5,.5,1,20),
    cone: new T.ConeGeometry(.5,1,20)};
  const material = new T.MeshStandardMaterial({roughness: .84, metalness: .16});
  for (const [kind, parts] of batches) {
    const mesh = new T.InstancedMesh(geometry[kind], material, parts.length);
    for (let i = 0; i < parts.length; i++) {
      mesh.setMatrixAt(i, parts[i][0]); mesh.setColorAt(i, new T.Color(parts[i][1]));
    }
    mesh.computeBoundingSphere(); root.add(mesh);
  }
  return result;
}

export { furnaceBackdrop, furnaceConfigure, furnaceGround, furnaceLighting };
