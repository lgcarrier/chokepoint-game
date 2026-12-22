// cpmap/2 industrial decoration. These are visual elements only. Collision,
// cover and walkable surfaces are defined by the separate solid inventory.
const finishes = ['vent','hatch','burner','gauge'];
const shapes = ['box','cylinder','cone'];

function check(condition, field) {
  if (!condition) throw new Error('Invalid cpmap/2 art: ' + field);
}

function fields(value, names, field) {
  check(value && Object.getPrototypeOf(value) === Object.prototype &&
    Object.keys(value).length === names.length && names.every(k => Object.hasOwn(value,k)), field);
}

function list(value, lo, hi, field) {
  check(Array.isArray(value) && value.length >= lo && value.length <= hi, field);
}

const number = (n, min, max) => Number.isFinite(n) && n >= min && n <= max;
const coord = n => number(n,-512,512);
const angle = n => number(n,-2*Math.PI,2*Math.PI);
const length = n => number(n,.001,32);
const color = n => Number.isInteger(n) && number(n,0,0xffffff);
const line = s => typeof s === 'string' && s.length > 0 && s.length <= 36 &&
  /^[\p{L}\p{M}\p{N} .,/()'’&+–—_-]+$/u.test(s);

function twoLines(pair) {
  list(pair,2,2,'text lines');
  check(line(pair[0]) && line(pair[1]), 'painted text');
}

function validateEquipment(equipment) {
  fields(equipment,['labels','panels'],'equipment');
  const {labels,panels} = equipment;
  fields(labels,['vent','burner','gauge'],'equipment labels');
  twoLines(labels.vent);
  twoLines(labels.burner);
  check(line(labels.gauge), 'gauge text');
  list(panels,1,128,'panel count');
  let total = 0;
  for (const p of panels) {
    fields(p,['center','yaw','top','width','height','finish','bars'],'panel');
    list(p.center,3,3,'panel center');
    check(coord(p.center[0]) && coord(p.center[1]) && coord(p.center[2]) &&
      angle(p.yaw) && typeof p.top === 'boolean', 'panel transform');
    check(length(p.width) && length(p.height) && finishes.includes(p.finish), 'panel finish or size');
    list(p.bars,0,64,'panel bars');
    total += p.bars.length;
    check(total <= 512,'total bar count');
    for (const row of p.bars) {
      list(row,6,6,'bar');
      const [x,y,w,h,rgb,rot] = row;
      check(number(x,-32,32) && number(y,-32,32) && length(w) && length(h) &&
        color(rgb) && angle(rot), 'bar transform or color');
    }
  }
}

function validateSigns(signs) {
  fields(signs,['size','header','designs','mounts'],'signs');
  list(signs.size,2,2,'sign size');
  check(length(signs.size[0]) && length(signs.size[1]) && line(signs.header), 'sign dimensions or header');
  list(signs.designs,1,8,'sign design count');
  const letters = new Set();
  for (const design of signs.designs) {
    fields(design,['letter','accent','lines'],'sign design');
    const {letter,accent,lines} = design;
    check(typeof letter === 'string' && /^[A-Z0-9]$/.test(letter) && !letters.has(letter), 'sign letter');
    check(typeof accent === 'string' && /^#[a-fA-F0-9]{6}$/.test(accent), 'sign accent');
    twoLines(lines);
    letters.add(letter);
  }
  list(signs.mounts,1,64,'sign count');
  for (const row of signs.mounts) {
    list(row,5,5,'sign mount');
    const [letter,x,y,z,yaw] = row;
    check(letters.has(letter) && coord(x) && coord(y) && coord(z) && angle(yaw), 'sign reference or placement');
  }
}

function validateSkyline(skyline) {
  fields(skyline,['name',...shapes],'skyline');
  check(typeof skyline.name === 'string' && /^[a-z][a-z0-9-]{0,31}$/.test(skyline.name), 'skyline name');
  let total = 0;
  for (const shape of shapes) {
    list(skyline[shape],0,1024,shape);
    total += skyline[shape].length;
    check(total <= 1024,'total skyline instances');
    for (const row of skyline[shape]) {
      list(row,9,9,'skyline instance');
      const [x,y,z,w,h,d,rgb,rx,rz] = row;
      check(coord(x) && coord(y) && coord(z) && number(w,.001,512) && number(h,.001,512) &&
        number(d,.001,512) && color(rgb) && angle(rx) && angle(rz), shape + ' transform or color');
    }
  }
}

export function validateArt(art) {
  fields(art,['equipment','signs','skyline'],'art');
  if (art.equipment !== null) validateEquipment(art.equipment);
  if (art.signs !== null) validateSigns(art.signs);
  if (art.skyline !== null) validateSkyline(art.skyline);
  return art;
}

// One immutable 2×2 atlas per map. The package supplies the lettering.
// Restricting references to the four built-in finishes bounds texture memory.
export function paintEquipment(T, root, art, prefix) {
  if (!art.equipment) return null;
  const {labels,panels} = art.equipment;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1024;
  const c = canvas.getContext('2d'), tile = 512;
  function rect(x, y, w, h, color) { c.fillStyle = color; c.fillRect(x,y,w,h); }
  function circle(x, y, r, color) {
    c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fillStyle = color; c.fill();
  }
  function stencil(text, x, y, size, color) {
    c.fillStyle = color; c.font = `bold ${size}px sans-serif`; c.fillText(text, x, y);
  }
  function bolts(x, y, w, h) {
    for (const bx of [x, x + w]) for (const by of [y, y + h]) {
      circle(bx + 1, by + 2, 5, '#1e2928'); circle(bx, by, 4, '#98a29c');
      rect(bx - 2, by, 4, 1, '#344341');
    }
  }
  function grille(x, y, w, h) {
    rect(x, y, w, h, '#243137');
    for (let row = 4; row < h - 6; row += 14) {
      rect(x + 4, y + row, w - 8, 6, '#5d6a6b');
      rect(x + 4, y + row, w - 8, 2, '#879190');
    }
  }
  function paint(index, background, draw) {
    c.save(); c.translate((index % 2) * tile, Math.floor(index / 2) * tile);
    rect(0, 0, tile, tile, background); draw(); c.restore();
  }
  paint(0, '#537574', () => {
    rect(0, 35, 512, 12, '#b7b5a1'); rect(0, 401, 512, 7, '#385658');
    stencil(labels.vent[0], 25, 111, 44, '#e1e3c9');
    stencil(labels.vent[1], 27, 145, 18, '#c8d9cf');
    for (const x of [25, 264]) grille(x, 180, 222, 173);
    bolts(11, 16, 490, 479);
  });
  paint(1, '#57635f', () => {
    circle(256, 256, 226, '#94a29a'); circle(256, 256, 216, '#2c393a');
    circle(256, 256, 199, '#1b3537');
    c.save(); c.beginPath(); c.arc(256, 256, 193, 0, Math.PI * 2); c.clip();
    for (let x = 55; x < 455; x += 23) rect(x, 48, 4, 417, '#486463');
    for (let y = 55; y < 455; y += 23) rect(48, y, 417, 4, '#63807b');
    c.restore(); bolts(20, 20, 472, 472);
  });
  paint(2, '#864c38', () => {
    rect(13, 13, 486, 486, '#423f38'); rect(22, 22, 468, 468, '#8b5040');
    stencil(labels.burner[0], 44, 96, 54, '#e6d1a4');
    rect(45, 116, 422, 6, '#c89b64');
    rect(48, 149, 306, 261, '#343d3a'); rect(59, 160, 284, 239, '#685841');
    rect(74, 175, 254, 209, '#343b39');
    const heat = c.createLinearGradient(0, 194, 0, 360);
    heat.addColorStop(0, '#602f29'); heat.addColorStop(.64, '#d16c32'); heat.addColorStop(1, '#efa145');
    rect(90, 194, 221, 168, heat);
    for (let x = 108; x < 309; x += 32) rect(x, 193, 11, 172, '#403c33');
    rect(89, 271, 225, 12, '#464138'); grille(372, 149, 86, 170);
    stencil(labels.burner[1], 48, 457, 24, '#e0c6a3'); bolts(29, 31, 454, 450);
  });
  paint(3, '#667068', () => {
    rect(12, 12, 488, 487, '#343d39'); rect(19, 19, 474, 473, '#71766c');
    stencil(labels.gauge, 39, 106, 63, '#e9ddbc');
    rect(39, 127, 427, 5, '#b4ac94');
    for (const x of [111, 245]) {
      circle(x, 226, 53, '#41453d'); circle(x, 226, 45, '#d5cdad');
      for (let j = 0; j <= 8; j++) {
        const a = (140 + j * 32) * Math.PI / 180;
        circle(x + Math.cos(a) * 35, 226 + Math.sin(a) * 35, 2, '#504b41');
      }
      c.beginPath(); c.moveTo(x, 230); c.lineTo(x+16, 202); c.strokeStyle='#753f37'; c.lineWidth=5; c.stroke();
    }
    rect(353, 167, 91, 167, '#474c44');
    circle(398, 214, 17, '#a3b286'); circle(398, 280, 17, '#b96a48');
    grille(44, 351, 405, 97); bolts(28, 27, 456, 458);
  });
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace; texture.anisotropy = 4;
  const positions = [], normals = [], uvs = [], indices = [], relief = [];
  const upward = new T.Vector3(0, 1, 0);
  function face(x,y,z,yaw,top=false) {
    const right = new T.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
    const up = top ? new T.Vector3(-Math.sin(yaw) || 0,0,-Math.cos(yaw)) : upward;
    const normal = right.clone().cross(up);
    const origin = new T.Vector3(x,y,z);
    const frame = new T.Matrix4().makeBasis(right,up,normal).setPosition(origin);
    return {
      panel(width,height,index) {
        const offset = positions.length / 3;
        for (const [u,v] of [[0,0],[1,0],[1,1],[0,1]]) {
          const p = origin.clone().addScaledVector(right, (u-.5)*width)
            .addScaledVector(up, (v-.5)*height).addScaledVector(normal,.004);
          positions.push(p.x,p.y,p.z); normals.push(normal.x,normal.y,normal.z);
          // Half-texel inset keeps adjacent atlas plates off their neighbours.
          uvs.push(((index % 2) * tile + .5 + u * (tile - 1)) / canvas.width,
            1 - (Math.floor(index / 2) * tile + .5 + (1-v) * (tile-1)) / canvas.height);
        }
        indices.push(offset,offset+1,offset+2,offset,offset+2,offset+3);
      },
      bar(cx,cy,w,h,color,angle=0) {
        const local = new T.Matrix4().makeRotationZ(angle).scale(new T.Vector3(w,h,.018));
        local.setPosition(cx,cy,.014); relief.push({matrix: frame.clone().multiply(local), color});
      },
    };
  }

  for (const panel of panels) {
    const f = face(...panel.center, panel.yaw, panel.top);
    f.panel(panel.width,panel.height,finishes.indexOf(panel.finish));
    for (const bar of panel.bars) f.bar(...bar);
  }

  const geometry = new T.BufferGeometry(); geometry.setIndex(indices);
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions,3));
  geometry.setAttribute('normal', new T.Float32BufferAttribute(normals,3));
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uvs,2));
  const plates = new T.Mesh(geometry,new T.MeshStandardMaterial({map: texture,roughness:.72,metalness:.20}));
  plates.name = prefix + '-machine-plates'; plates.receiveShadow = true;
  root.add(plates);
  if (!relief.length) return {panels: panels.length, fittings: 0, meshes: 1};
  const rails = new T.InstancedMesh(new T.BoxGeometry(1,1,1),
    new T.MeshStandardMaterial({roughness:.56,metalness:.44}),relief.length);
  relief.forEach(({matrix,color},n) => { rails.setMatrixAt(n,matrix); rails.setColorAt(n,new T.Color(color)); });
  rails.name = prefix + '-machine-fittings'; rails.computeBoundingSphere(); rails.receiveShadow = true;
  root.add(rails);
  return {panels: indices.length / 6, fittings: relief.length, meshes: 2};
}

export function paintSigns(T, root, art, prefix) {
  const signs = art.signs;
  if (!signs) return;
  const designs = new Map(signs.designs.map(design => [design.letter,design]));
  const panels = new Map();
  const plate = new T.PlaneGeometry(...signs.size);
  for (const [letter,x,y,z,yaw] of signs.mounts) {
    const design = designs.get(letter);
    if (!panels.has(letter)) {
      const canvas = document.createElement('canvas');
      canvas.width = 768;
      canvas.height = 256;
      const c = canvas.getContext('2d');
      c.fillStyle = '#2d3636'; c.fillRect(0, 0, 768, 256);
      c.strokeStyle = '#c7c7ac'; c.lineWidth = 4; c.strokeRect(9, 9, 750, 238);
      c.fillStyle = design.accent;
      c.fillRect(20, 20, 197, 216);
      c.textAlign = 'center'; c.fillStyle = '#fff5dd'; c.font = 'bold 192px sans-serif';
      c.fillText(letter, 118, 199);
      c.textAlign = 'left'; c.fillStyle = '#f4ecd5'; c.font = 'bold 70px sans-serif';
      const words = design.lines;
      c.fillText(words[0], 248, 122); c.fillText(words[1], 248, 203);
      c.fillStyle = '#c6c9b4'; c.font = 'bold 22px monospace'; c.fillText(signs.header, 250, 54);
      for (const bx of [17, 751]) for (const by of [17, 239]) {
        c.fillStyle = '#68685e'; c.fillRect(bx - 2, by - 2, 4, 4);
      }
      const texture = new T.CanvasTexture(canvas);
      texture.colorSpace = T.SRGBColorSpace; texture.anisotropy = 4;
      panels.set(letter, new T.MeshStandardMaterial({map: texture, roughness: .74, metalness: .12}));
    }
    const sign = new T.Mesh(plate, panels.get(letter));
    sign.position.set(x, y, z); sign.rotation.y = yaw;
    sign.name = prefix + '-site-' + letter; sign.receiveShadow = true;
    root.add(sign);
  }
}

export function backdrop(G, art, prefix, sourceOnly) {
  const {skyline} = art;
  const T = G.THREE, root = new T.Group();
  root.name = prefix + '-' + (skyline?.name || 'skyline');
  G.scene.add(root);
  const result = {stub: false, root, skyline: root, boat: null, crane: null, ship: null, gulls: null, update() {}};
  if (sourceOnly || !skyline) return result;

  // Each kind uses one instanced draw and a per-part colour. Nothing in the
  // skyline casts into the playable area or participates in physics.
  const matrix = new T.Object3D();
  const geometry = {
    box: skyline.box.length && new T.BoxGeometry(),
    cylinder: skyline.cylinder.length && new T.CylinderGeometry(.5,.5,1,20),
    cone: skyline.cone.length && new T.ConeGeometry(.5,1,20)
  };
  const material = new T.MeshStandardMaterial({roughness: .84, metalness: .16});
  for (const kind of shapes) {
    const parts = skyline[kind];
    if (!parts.length) continue;
    const mesh = new T.InstancedMesh(geometry[kind], material, parts.length);
    for (let i = 0; i < parts.length; i++) {
      const [x,y,z,w,h,d,color,rx,rz] = parts[i];
      matrix.position.set(x,y,z);
      matrix.scale.set(w,h,d);
      matrix.rotation.set(rx,0,rz);
      matrix.updateMatrix();
      mesh.setMatrixAt(i,matrix.matrix);
      mesh.setColorAt(i,new T.Color(color));
    }
    mesh.computeBoundingSphere();
    root.add(mesh);
  }
  return result;
}
