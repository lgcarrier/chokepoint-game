import { drydockArchivolt } from './drydock-district.js';

/* Authored masonry and steelwork over the collision layout. Nothing here adds
 * a collider: arches hang inside openings the brushes already leave square. */
function drydockArch(mesher, { axis, at, from, to, base, height, depth, bays, openings, rise, jambs }) {
  const point = (s, y, c) => axis === 'x' ? [s, y, c] : [c, y, s];
  const face = side => axis === 'x' ? [0, 0, side] : [side, 0, 0];
  const top = base + height, spans = openings || [];
  if (!openings) {
    if (bays) { const pitch = (to - from - depth) / bays; for (let k = 0; k < bays; k++) spans.push([from + depth + pitch * k, from + pitch * (k + 1)]); }
    else spans.push([from, to]);
  }
  for (const [s0, s1] of spans) {
    const half = (s1 - s0) / 2, centre = (s0 + s1) / 2, lift = rise ?? Math.min(half, height * .34), steps = half > 3 ? 25 : 17, curve = [];
    if (jambs) {
      const spring = top - lift;
      // The jamb lining projects slightly into the opening to clear the stone
      // behind it, while the spandrel still meets the full structural span.
      for (const [lo,hi] of [[s0-.36,s0+.035],[s1-.035,s1+.36]]) {
        const count = Math.ceil((spring-base)/.48);
        for (let row=0; row<count; row++) {
          const start = point(lo,base+row*(spring-base)/count,at-depth/2-.05);
          const end = point(hi,base+(row+1)*(spring-base)/count,at+depth/2+.05);
          mesher.box('ashlar',...start,...end,{shade: row%2 ? .93 : 1, grounded:row===0, trimBase:base});
        }
      }
    }
    for (let k = 0; k <= steps; k++) {
      const angle = k / steps * Math.PI, u = -Math.cos(angle), y = Math.sin(angle);
      // Outward normal of the ellipse, for the ring of voussoirs.
      const nx = u / half, ny = y / lift, length = Math.hypot(nx, ny) || 1;
      curve.push({ s: centre + u * half, y: top - lift + lift * y, ns: nx / length, ny: ny / length });
    }
    drydockArchivolt(mesher, point, face, curve, at, depth, base, jambs);
    for (let k = 0; k < steps; k++) {
      const a = curve[k], b = curve[k + 1];
      for (const side of [-1, 1]) {
        const c = at + side * depth / 2;
        mesher.poly('sandstone', [point(a.s, a.y, c), point(b.s, b.y, c), point(b.s, top, c), point(a.s, top, c)], face(side));
      }
      mesher.poly('ashlar', [point(a.s, a.y, at - depth / 2 - .05), point(b.s, b.y, at - depth / 2 - .05),
        point(b.s, b.y, at + depth / 2 + .05), point(a.s, a.y, at + depth / 2 + .05)], [0, -1, 0], { shade: .86 });
    }
  }
}

// Flat-roof ventilation uses the same twin-fan arrangement as Chokepoint.
function drydockWarehouseServices(mesher, layout) {
  const box = (...args) => mesher.box(...args);
  const drum = (...args) => mesher.cylinder(...args);
  for (const [x, z] of layout.rooftopUnits) {
    box('steelBar', x-1.35, 7, z-.95, x+1.35, 7.16, z+.95);
    box('cabPaint', x-1.25, 7.16, z-.85, x+1.25, 8.10, z+.85);
    box('steelDeck', x-1.29, 8.10, z-.89, x+1.29, 8.20, z+.89);
    for (let row = 0; row < 8; row++) {
      const y = 7.27 + row * .095;
      for (const side of [-.86, .86]) box('steelBar', x-1.1, y, z+side-.012, x+1.1, y+.045, z+side+.012);
    }
    for (const dx of [-.65, .65]) {
      const cx = x+dx;
      drum('steelBar', 'y', [cx, 8.22, z], .43, .04, 24);
      for (let blade = 0; blade < 5; blade++) {
        const angle = blade * Math.PI * 2 / 5;
        const bladePoint = (radius, sweep, height) =>
          [cx + radius*Math.cos(angle+sweep), height, z + radius*Math.sin(angle+sweep)];
        mesher.poly('steelDoor', [bladePoint(.07,0,8.247), bladePoint(.35,.22,8.256),
          bladePoint(.36,.63,8.244), bladePoint(.08,.70,8.244)], [0,1,0]);
      }
      drum('steelDeck', 'y', [cx,8.252,z], .078, .016, 12);
      for (let k = -3; k <= 3; k++) {
        const offset = k * .1, half = Math.sqrt(.40 ** 2 - offset ** 2);
        box('steelDeck', x+dx-half, 8.26, z+offset-.012, x+dx+half, 8.29, z+offset+.012);
      }
    }
    // Folded service hatch and two turn latches on the condenser end panel.
    box('steelDeck', x+1.25,7.29,z-.57, x+1.27,7.98,z+.57);
    for (const dz of [-.43,.43]) box('steelBar',x+1.27,7.50,z+dz-.025,x+1.29,7.63,z+dz+.025);
  }

  // A folded zinc coping and its short cover straps follow each corrugated
  // parapet segment. The two stair openings end at deck level and stay clear.
  for (const { min, max, material } of layout.boxes) {
    if (material !== 'corrugated' || min[1] !== 3.5 || max[1] !== 8) continue;
    const alongX = max[0]-min[0] > max[2]-min[2], axis = alongX ? 0 : 2;
    const across = alongX ? 2 : 0, centre = (min[across]+max[across])/2;
    const cap = (start, end, half, low, high, finish) => alongX
      ? box(finish,start,low,centre-half,end,high,centre+half)
      : box(finish,centre-half,low,start,centre+half,high,end);
    // The long eave covers the corner; butt the return against its edge.
    const start = min[axis]+(!alongX && min[axis]===22.1 ? .055 : 0);
    const end = max[axis]-(!alongX && max[axis]===55.9 ? .055 : 0);
    cap(start,end,.105,8,8.065,'steelDeck');
    for (let s = start+2.4; s < end-.18; s += 3.6)
      cap(s-.035,s+.035,.114,8.006,8.077,'steelDoor');
  }

  // Cladding cap, gutter and downpipes follow the loading elevations.
  for (const z of [21.95, 56.05]) {
    box('steelDoor', 68.02, 6.74, z-.09, 93.98, 6.94, z+.09);
    for (const x of [69, 92.8]) {
      const outside = z < 22 ? z-.15 : z+.15;
      drum('steelDeck', 'y', [x, 3.56, outside], .085, 6.58, 12);
      for (const y of [.55, 2.75, 5.2]) drum('steelBar', 'y', [x, y, outside], .103, .055, 12);
    }
    const face = z < 22 ? z-.025 : z+.025;
    for (const x of [71.8, 81.3, 91.5]) {
      box('steelBar', x-.86, 4.13, face-.045, x+.86, 5.01, face+.045);
      for (let k = 0; k < 6; k++) {
        const y = 4.20+k*.13;
        box('steelDeck', x-.77, y, face-.075, x+.77, y+.043, face+.075);
      }
    }
  }
  // Weather hoods and work lights flank the loading shutter, above vehicle clearance.
  for (const x of [82.4, 90.1]) {
    box('steelBar', x-.36, 3.78, 55.98, x+.36, 4.10, 56.21);
    box('lamp', x-.27, 3.82, 56.21, x+.27, 4.01, 56.23);
  }
}

function drydockMezzanine(mesher, layout) {
  const box = (...args) => mesher.box(...args);
  for (const [x,z] of layout.mezzanineColumns) {
    for (const y of [0,2.92]) box('steelDoor',x-.22,y,z-.22,x+.22,y+.08,z+.22);
    for (const side of [-.13,.10]) box('steelBar',x-.15,.08,z+side,x+.15,2.92,z+side+.03);
    box('steelBar',x-.025,.08,z-.10,x+.025,2.92,z+.10);
  }
  for (const z of [50.5,54.95]) box('steelBar',68.55,2.77,z-.09,79.47,3,z+.09);
  box('concreteWall',70.51,2.97,49.96,79.53,3.16,50.02);
  box('concreteWall',79.47,2.97,50.02,79.53,3.16,55.5);
  function glazing(front, start, end, plane, bays) {
    const rect = (mat,s0,y0,n0,s1,y1,n1) => front
      ? box(mat,s0,y0,n0,s1,y1,n1) : box(mat,n0,y0,s0,n1,y1,s1);
    for (let k=0;k<=bays;k++) {
      const s=start+(end-start)*k/bays;
      rect('rust',s-.045,3.91,plane-.065,s+.045,6.7,plane+.065);
    }
    for (const y of [3.98,5.55,6.63]) rect('rust',start,y-.044,plane-.065,end,y+.044,plane+.065);
    const pane = (s,y) => front ? [s,y,plane] : [plane,y,s];
    mesher.poly('mezzanineGlass',[pane(start,3.99),pane(end,3.99),pane(end,6.63),pane(start,6.63)],
      front ? [0,0,-1] : [1,0,0],{castShadow:false});
  }
  glazing(true,68.53,77.49,51.66,6);
  glazing(false,51.66,53.50,77.49,2);
  // Shift notices pinned to the framed board on the interior back wall.
  box('crateFrame',73.6,4.43,55.35,75.05,5.32,55.44);
  box('crateWood',73.65,4.48,55.335,75,5.27,55.35);
  for (const [x,y,w,h] of [[73.73,4.82,.23,.35],[74.06,4.66,.32,.27],[74.50,4.85,.25,.33],[74.63,4.54,.23,.20]]) {
    box('paper',x,y,55.322,x+w,y+h,55.335);
    box('rust',x+w*.49,y+h-.025,55.31,x+w*.49+.017,y+h-.007,55.322);
  }
  for (const x of [70.3,74.8]) {
    box('steelBar',x-.62,6.58,53.36,x+.62,6.70,53.72);
    box('lamp',x-.53,6.55,53.42,x+.53,6.58,53.66);
  }
}

function buildDrydockArchitecture(mesher, layout) {
  // Windblown sand thins out into the drainage tunnel, following its grade.
  for (const [left,right,seam,sign] of [[12,16,46,1],[14,19,82,-1]]) {
    function reach(x) { return 2.6+.52*Math.sin(x*2.1)+.26*Math.cos(x*4.7); }
    const point=(x,t)=>{
      const z=seam+sign*t*reach(x);
      return [x,.008+Math.max(0,z-62)*.125,z];
    };
    for(let x=left;x<right;x+=.25) {
      const opacityAt=([u,,z])=>Math.max(0,1-Math.abs(z-seam)/reach(u));
      mesher.poly('thresholdSand',[point(x,0),point(x+.25,0),point(x+.25,1),point(x,1)],
        [0,1,0],{castShadow:false,opacityAt});
    }
  }
  drydockWarehouseServices(mesher, layout);
  drydockMezzanine(mesher, layout);
  // Steel safety mesh and kick plates mark the edges that lead onto the lower roofs.
  for (const [x0,z0,x1,z1] of layout.roofGuards) {
    const base = x0 === 65 ? 5.5 : 7;
    const length=Math.hypot(x1-x0,z1-z0), steps=Math.ceil(length/.23);
    for (let i=0;i<=steps;i++) {
      const t=i/steps, x=x0+(x1-x0)*t,z=z0+(z1-z0)*t;
      const r=i===0 || i===steps || i%8===0 ? .045 : .012;
      mesher.box('steelBar',x-r,base,z-r,x+r,9.15,z+r);
    }
    for (const y of [base+.03,base+.52,8.05,8.58,9.12])
      mesher.box('steelDoor',x0-.03,y,z0-.03,x1+.03,y+(y===7.03?.17:.04),z1+.03);
  }
  // Closed freight shutter inset against the west perimeter wall.
  mesher.box('shutter',14.01,.08,11.8,14.08,4.38,19.35);
  for (const z of [11.70,19.35]) mesher.box('steelBar',14,0,z,14.21,4.54,z+.10);
  for (let i=0;i<22;i++) mesher.box('steelDoor',14.08,.10+i*.19,11.80,14.105,.12+i*.19,19.35);
  mesher.box('steelBar',14,4.39,11.58,14.36,4.82,19.56);
  mesher.box('steelBar',14.08,.01,11.80,14.17,.12,19.35);
  // Fan housing on the outside of the elbow leaves the entire intake hollow.
  mesher.cylinder('steelBar','y',[70.64,8.24,53.4],.41,.07,24);
  for (let k=-3;k<=3;k++) {
    const z=k*.095, dx=Math.sqrt(.39**2-z**2);
    mesher.box('steelDeck',70.64-dx,8.275,53.39+z,70.64+dx,8.30,53.41+z);
  }
  for (let k=0;k<7;k++) mesher.box('steelBar',70.02,7.26+k*.115,52.76,71.24,7.30+k*.115,52.80);
  // Rolled seams and an intake rim identify the crawlable HVAC shell.
  for (const x of [73.30,74.95,76.60,78.25,79.90,81.59]) {
    mesher.box('steelBar',x,8.41,51.27,x+.06,8.46,52.68);
    for (const z of [51.27,52.62]) mesher.box('steelBar',x,7,z,x+.06,8.41,z+.06);
  }
  for (const arch of layout.arches) drydockArch(mesher, arch);
  // The viaduct reads as three low vaults between its piers.
  drydockArch(mesher, { axis: 'x', at: 44, depth: 8, base: -2.5, height: 2.8, rise: .55,
    openings: [[38, 43], [44.2, 53.8], [55, 60]] });

  // Pilasters and string courses break up the long sandstone walls.
  const avenue = z => z < 76 ? 2.5 * (z - 56) / 20 : 2.5;
  const pilaster = (x0, y, z0, x1, z1) =>
    mesher.box('ashlar', x0, y - .1, z0, x1, y + 4.6, z1, {grounded:true});
  for (let z = 60; z <= 80; z += 4) pilaster(91.72, avenue(z), z - .3, 92, z + .3);
  for (let z = 62; z <= 74; z += 4) pilaster(70, avenue(z), z - .3, 70.28, z + .3);
  for (let z = 26; z <= 42; z += 4) pilaster(8, 0, z - .3, 8.28, z + .3);
  for (let z = 24; z <= 36; z += 4) pilaster(31.72, 0, z - .3, 32, z + .3);
  for (let x = 38; x <= 62; x += 4) { pilaster(x - .3, 0, 5, x + .3, 5.28); pilaster(x - .3, 2.5, 94.72, x + .3, 95); }
  mesher.box('ashlar', 8, 4.5, 22.3, 8.34, 4.8, 45.7);
  mesher.box('ashlar', 31.66, 4.5, 22.3, 32, 4.8, 38);
  mesher.box('ashlar', 34, 4.5, 5, 66, 4.8, 5.34);
  mesher.box('ashlar', 34, 7, 94.66, 66, 7.3, 95);
  mesher.box('ashlar', 25.8, 5.5, 37.8, 32.2, 5.62, 44.2, {topMaterial:'roofMembrane'});

  // Rolling shutter: guides, bottom bar, the rolled curtain and its drum box.
  mesher.box('steelBar', 83, 0, 55.62, 83.12, 5, 55.9); mesher.box('steelBar', 89.38, 0, 55.62, 89.5, 5, 55.9);
  mesher.box('steelBar', 83.12, 2.5, 55.66, 89.38, 2.6, 55.84);
  mesher.box('shutter', 83.12, 3.5, 55.7, 89.38, 4.7, 55.8);
  mesher.box('steelBar', 82.9, 4.7, 55.35, 89.6, 5.15, 55.88);
  // Rear armoured door, swung flat against the inside wall, in a steel frame.
  mesher.box('steelDoor', 78.95, 0, 22.5, 82.6, 2.75, 22.6);
  mesher.box('steelBar', 75.1, 0, 21.94, 75.22, 2.8, 22.56); mesher.box('steelBar', 78.78, 0, 21.94, 78.9, 2.8, 22.56);
  mesher.box('steelBar', 75.1, 2.68, 21.94, 78.9, 2.8, 22.56);
  // Mid double doors: frame, and three stiffening ribs on each fixed leaf.
  mesher.box('steelBar', 45.775, -2.5, 37.86, 45.9, .5, 38.14); mesher.box('steelBar', 49.85, -2.5, 37.86, 49.975, .5, 38.14);
  for (const [x0, x1] of [[45.9, 47.175], [48.575, 49.85]]) for (const y of [-2.2, -1, .2])
    mesher.box('steelBar', x0, y - .05, 37.92, x1, y + .05, 38.08);
  // Dark glazing gaskets sit inside the rolled steel perimeter beams.
  for (const [x0, z0, x1, z1] of [[73, 28, 79, 38], [83, 36, 89, 46]]) {
    for (const x of [x0, x1-.055]) mesher.box('steelBar', x,6.995,z0,x+.055,7.015,z1);
    for (const z of [z0, z1-.055]) mesher.box('steelBar', x0+.055,6.995,z,x1-.055,7.015,z+.055);
  }

  // Handrails: level runs from the layout, and sloped runs beside the stairs.
  function rail(a, b) {
    const length = Math.hypot(b[0] - a[0], b[2] - a[2]), posts = Math.max(1, Math.round(length / 1.6));
    for (let k = 0; k <= posts; k++) {
      const t = k / posts, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, z = a[2] + (b[2] - a[2]) * t;
      mesher.box('steelBar', x - .025, y, z - .025, x + .025, y + 1.05, z + .025);
    }
    const across = [(b[2] - a[2]) / length, 0, -(b[0] - a[0]) / length];
    for (const h of [.52, 1.02]) for (const side of [-1, 1]) {
      const o = across.map(v => v * side * .025);
      mesher.poly('steelBar', [[a[0] + o[0], a[1] + h - .03, a[2] + o[2]], [b[0] + o[0], b[1] + h - .03, b[2] + o[2]],
        [b[0] + o[0], b[1] + h + .03, b[2] + o[2]], [a[0] + o[0], a[1] + h + .03, a[2] + o[2]]], across.map(v => v * side));
    }
  }
  for (const prop of layout.props) if (prop.type === 'rail')
    for (let k = 1; k < prop.points.length; k++)
      rail([prop.points[k - 1][0], prop.y, prop.points[k - 1][1]], [prop.points[k][0], prop.y, prop.points[k][1]]);
  rail([82.5, 0, 58.36], [72, 7, 58.36]); rail([72, 7, 58.36], [70.04, 7, 58.36]);
  rail([91.34, 3.2, 26], [91.34, 0, 30.8]);

  // Stencilled site plates on the approaches to each bombsite.
  function sign(letter, x0, y0, z0, x1, y1, z1, normal) {
    const along = Math.abs(normal[0]) > .5 ? 2 : 0, from = along ? z0 : x0, to = along ? z1 : x1;
    // Text reads left to right for a viewer standing in front of the plate.
    const flip = along ? normal[0] > 0 : normal[2] < 0;
    const uv = p => [flip ? (to - p[along]) / (to - from) : (p[along] - from) / (to - from), (p[1] - y0) / (y1 - y0)];
    const points = along ? [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]]
      : [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]];
    mesher.poly('sign' + letter, points, normal, { uv, castShadow: false });
  }
  sign('A', 84.15, 3.75, 56.03, 88.35, 5.15, 56.03, [0, 0, 1]);
  sign('A', 74.9, 3.9, 22.53, 79.1, 5.3, 22.53, [0, 0, 1]);
  sign('A', 74.9, 3.9, 21.97, 79.1, 5.3, 21.97, [0, 0, -1]);
  sign('B', 20.9, 4.11, 21.67, 25.1, 5.47, 21.67, [0, 0, -1]);
  sign('B', 11.9, 3.7, 45.67, 16.1, 5.1, 45.67, [0, 0, -1]);
  sign('B', 31.63, 3, 26, 31.63, 4.4, 30.2, [-1, 0, 0]);
}

export { buildDrydockArchitecture };
