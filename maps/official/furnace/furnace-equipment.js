
// Fixed machinery skins for the two source cover islands. The side panels,
// inspection grates and fasteners sit within 2.4 cm of the native solids.
function buildFurnaceEquipment(T, root) {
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
    stencil('COOLING WATER', 25, 111, 44, '#e1e3c9');
    stencil('RECIRCULATION   /   02', 27, 145, 18, '#c8d9cf');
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
    stencil('SMELTER  01', 44, 96, 54, '#e6d1a4');
    rect(45, 116, 422, 6, '#c89b64');
    rect(48, 149, 306, 261, '#343d3a'); rect(59, 160, 284, 239, '#685841');
    rect(74, 175, 254, 209, '#343b39');
    const heat = c.createLinearGradient(0, 194, 0, 360);
    heat.addColorStop(0, '#602f29'); heat.addColorStop(.64, '#d16c32'); heat.addColorStop(1, '#efa145');
    rect(90, 194, 221, 168, heat);
    for (let x = 108; x < 309; x += 32) rect(x, 193, 11, 172, '#403c33');
    rect(89, 271, 225, 12, '#464138'); grille(372, 149, 86, 170);
    stencil('INSPECTION', 48, 457, 24, '#e0c6a3'); bolts(29, 31, 454, 450);
  });
  paint(3, '#667068', () => {
    rect(12, 12, 488, 487, '#343d39'); rect(19, 19, 474, 473, '#71766c');
    stencil('PRESS  04', 39, 106, 63, '#e9ddbc');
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
    const up = top ? new T.Vector3(0,0,-1) : upward;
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

  // The square vat's original collision also supports planted items. Keep the
  // hatch flush with its top. Shallow crossbars and edge rails catch the sun.
  const lid = face(-20.25,1.85,-7.75,0,true); lid.panel(3.42,3.42,1);
  for (const v of [-.84,-.42,0,.42,.84])
    lid.bar(0,v,2*Math.sqrt(1.29*1.29-v*v),.044,0x879690);
  for (const [x,z,a] of [[-20.25,-6,0],[-18.5,-7.75,Math.PI/2],
    [-20.25,-9.5,Math.PI],[-22,-7.75,-Math.PI/2]]) {
    const jacket = face(x,.94,z,a); jacket.panel(3.43,1.75,0);
    for (const at of [-1.65,0,1.65]) jacket.bar(at,-.06,.045,1.46,0x687c76);
    jacket.bar(0,.80,3.45,.06,0x89978e);
  }
  // Each furnace door is mounted to an existing solid side wall. The hut's
  // north and south ends stay open across the full source aperture.
  for (const [x,a] of [[18.5,Math.PI/2],[14.5,-Math.PI/2]]) {
    const door = face(x,1.37,-6.25,a); door.panel(2.9,2.38,2);
    for (const hinge of [-.6,.48]) door.bar(-1.38,hinge,.12,.26,0x615b4e);
    door.bar(.95,-.5,.22,.055,0xb8a991);
  }
  const roof = face(16.5,3,-6.25,0,true); roof.panel(3.15,3.15,1);
  for (const offset of [-.8,-.4,0,.4,.8]) roof.bar(0,offset,2.23,.07,0x7e8072);
  for (const [z,a] of [[13.5,0],[10,Math.PI]]) {
    const press = face(18,1.14,z,a); press.panel(2.36,1.91,3);
    for (const at of [-1.76,1.76]) press.bar(at,0,.14,1.91,0x9b754b);
  }

  const geometry = new T.BufferGeometry(); geometry.setIndex(indices);
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions,3));
  geometry.setAttribute('normal', new T.Float32BufferAttribute(normals,3));
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uvs,2));
  const plates = new T.Mesh(geometry,new T.MeshStandardMaterial({map: texture,roughness:.72,metalness:.20}));
  plates.name = 'furnace-machine-plates'; plates.receiveShadow = true;
  const rails = new T.InstancedMesh(new T.BoxGeometry(1,1,1),
    new T.MeshStandardMaterial({roughness:.56,metalness:.44}),relief.length);
  relief.forEach(({matrix,color},n) => { rails.setMatrixAt(n,matrix); rails.setColorAt(n,new T.Color(color)); });
  rails.name = 'furnace-machine-fittings'; rails.computeBoundingSphere(); rails.receiveShadow = true;
  root.add(plates,rails);
  return {panels: indices.length / 6, fittings: relief.length, meshes: 2};
}

export { buildFurnaceEquipment };
