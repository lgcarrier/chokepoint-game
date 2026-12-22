// Authoring data only. The game reads the resulting JSON, never this generator.
function machinery() {
  const panels = [];
  function face(x,y,z,yaw,top=false) {
    const bars = [];
    return {
      panel(width,height,finish) {
        panels.push({center:[x,y,z],yaw,top,width,height,finish,bars});
      },
      bar(cx,cy,w,h,color,angle=0) { bars.push([cx,cy,w,h,color,angle]); }
    };
  }

  // The square vat's original collision also supports planted items. Keep the
  // hatch flush with its top. Shallow crossbars and edge rails catch the sun.
  const lid = face(-20.25,1.85,-7.75,0,true); lid.panel(3.42,3.42,'hatch');
  for (const v of [-.84,-.42,0,.42,.84])
    lid.bar(0,v,2*Math.sqrt(1.29*1.29-v*v),.044,0x879690);
  for (const [x,z,a] of [[-20.25,-6,0],[-18.5,-7.75,Math.PI/2],
    [-20.25,-9.5,Math.PI],[-22,-7.75,-Math.PI/2]]) {
    const jacket = face(x,.94,z,a); jacket.panel(3.43,1.75,'vent');
    for (const at of [-1.65,0,1.65]) jacket.bar(at,-.06,.045,1.46,0x687c76);
    jacket.bar(0,.80,3.45,.06,0x89978e);
  }
  // Each furnace door is mounted to an existing solid side wall. The hut's
  // north and south ends stay open across the full source aperture.
  for (const [x,a] of [[18.5,Math.PI/2],[14.5,-Math.PI/2]]) {
    const door = face(x,1.37,-6.25,a); door.panel(2.9,2.38,'burner');
    for (const hinge of [-.6,.48]) door.bar(-1.38,hinge,.12,.26,0x615b4e);
    door.bar(.95,-.5,.22,.055,0xb8a991);
  }
  const roof = face(16.5,3,-6.25,0,true); roof.panel(3.15,3.15,'hatch');
  for (const offset of [-.8,-.4,0,.4,.8]) roof.bar(0,offset,2.23,.07,0x7e8072);
  for (const [z,a] of [[13.5,0],[10,Math.PI]]) {
    const press = face(18,1.14,z,a); press.panel(2.36,1.91,'gauge');
    for (const at of [-1.76,1.76]) press.bar(at,0,.14,1.91,0x9b754b);
  }

  return {
    labels: {
      vent: ['COOLING WATER', 'RECIRCULATION   /   02'],
      burner: ['SMELTER  01', 'INSPECTION'],
      gauge: 'PRESS  04'
    },
    panels
  };
}

const signs = {
  size: [4.2,1.4],
  header: 'FURNACE   /   WORKS',
  designs: [
    {letter:'A', accent:'#cc713e', lines:['SMELTER','FLOOR']},
    {letter:'B', accent:'#427e86', lines:['COOLING','VAT']}
  ],
  // Letter followed by X, Y, Z and yaw in radians.
  mounts: [
    ['A', 16.4, 4.15, 3.014, 0],
    ['B', -25.0, 4.15, 3.014, 0],
    ['A', 27.986, 3.75, -8, -Math.PI/2],
    ['B', -27.986, 4, -8, Math.PI/2],
    ['A', 16.9, 4.15, 1.986, Math.PI],
    ['B', -16.9, 4.15, 1.986, Math.PI]
  ]
};

function skyline() {
  const parts = {box:[], cylinder:[], cone:[]};
  function place(kind, x, y, z, w, h, d, color, rx = 0, rz = 0) {
    parts[kind].push([x,y,z,w,h,d,color,rx,rz]);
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

  return {name:'mill-skyline', ...parts};
}

export const art = {equipment:machinery(), signs, skyline:skyline()};
