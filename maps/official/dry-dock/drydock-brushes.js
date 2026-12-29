import { registerDrydockPropCollision } from './drydock-placements.js';

// Dry Dock layout. Metres, Y up, +X east, +Z south, at the coordinates of the
// reviewed spec (reference/de_drydock.json). One inventory drives drawing,
// collision, footsteps, penetration and the generated navigation graph.
function createDrydockLayout() {
  const boxes = [], ramps = [], sheets = [], breakables = [], crates = [], props = [], arches = [];
  const roofs = [];
  const BASE = -4, LOW = 5.5, HIGH = 7.5, CLIP = 12, SPLIT = 60;

  function box(x0, y0, z0, x1, y1, z1, material, options = {}) {
    const brush = { min: [x0, y0, z0], max: [x1, y1, z1], material,
      castShadow: options.castShadow !== false, render: options.render !== false,
      noNav: !!options.noNav, playerOnly: !!options.playerOnly };
    boxes.push(brush);
    // A downward sheet just above an unreachable top keeps the layered graph
    // from placing isolated nodes on walls and roofs.
    if (options.cap) sheets.push([x0, z0, x1, z1, y1 + .05]);
    return brush;
  }
  const wall = (x0, y0, z0, x1, y1, z1, material = 'sandstone') =>
    box(x0, y0, z0, x1, y1, z1, material, { cap: true });
  const clip = (x0, y0, z0, x1, z1) =>
    box(x0, y0, z0, x1, CLIP, z1, 'clip', { render: false, noNav: true, playerOnly: true, castShadow: false });
  const hull = (x0, y0, z0, x1, y1, z1, material) =>
    box(x0, y0, z0, x1, y1, z1, material, { render: false });

  // A slope along one axis: ya at the low coordinate, yb at the high one. The
  // wedge is closed (top, both cheeks, high end) so it also works free-standing.
  function ramp(x0, z0, x1, z1, axis, ya, yb, material, options = {}) {
    const lo = Math.min(ya, yb), hi = Math.max(ya, yb), base = options.base ?? BASE;
    if (base < lo) box(x0, base, z0, x1, lo, z1, material, { castShadow: options.castShadow });
    const polys = [];
    const P = (x, y, z) => [x, y, z];
    if (axis === 'z') {
      polys.push({ normal: [0, 1, 0], points: [P(x0, ya, z0), P(x1, ya, z0), P(x1, yb, z1), P(x0, yb, z1)] });
      const zh = ya > yb ? z0 : z1, zl = ya > yb ? z1 : z0;
      for (const [x, n] of [[x0, -1], [x1, 1]])
        polys.push({ normal: [n, 0, 0], points: [P(x, lo, zh), P(x, hi, zh), P(x, lo, zl)] });
      polys.push({ normal: [0, 0, zh < zl ? -1 : 1],
        points: [P(x0, lo, zh), P(x1, lo, zh), P(x1, hi, zh), P(x0, hi, zh)] });
    } else {
      polys.push({ normal: [0, 1, 0], points: [P(x0, ya, z0), P(x0, ya, z1), P(x1, yb, z1), P(x1, yb, z0)] });
      const xh = ya > yb ? x0 : x1, xl = ya > yb ? x1 : x0;
      for (const [z, n] of [[z0, -1], [z1, 1]])
        polys.push({ normal: [0, 0, n], points: [P(xh, lo, z), P(xh, hi, z), P(xl, lo, z)] });
      polys.push({ normal: [xh < xl ? -1 : 1, 0, 0],
        points: [P(xh, lo, z0), P(xh, lo, z1), P(xh, hi, z1), P(xh, hi, z0)] });
    }
    const item = { min: [x0, lo, z0], max: [x1, hi, z1], axis, ya, yb, material, polys,
      stairs: !!options.stairs, castShadow: options.castShadow !== false };
    ramps.push(item);
    return item;
  }
  const floor = (x0, z0, x1, z1, y, material) => box(x0, BASE, z0, x1, y, z1, material, { castShadow: false });

  // 1. OPEN GROUND. Everything outside these footprints is solid depot mass.
  const open = [
    [34, 5, 66, 18],   // Spec-Ops courtyard
    [14, 8, 34, 22],   // north arch rotation
    [66, 8, 86, 22],   // north loading bay
    [8, 22, 32, 46],   // arch courtyard, site B
    [68, 22, 94, 56],  // warehouse, site A
    [40, 18, 56, 38],  // mid ramp
    [38, 38, 60, 62],  // underpass
    [42, 62, 58, 82],  // mid slope
    [34, 82, 66, 95],  // south staging
    [70, 56, 92, 84],  // freight avenue
    [58, 76, 70, 82],  // staging forecourt to the avenue
    [8, 46, 20, 82],   // drainage tunnel
    [14, 82, 34, 87],  // staging lane to the tunnel
    [20, 56, 38, 62],  // lower tunnel link
    [32, 40, 38, 48],  // viaduct west landing
    [60, 40, 68, 48],  // viaduct east landing above the service duct
    [65, 31, 68, 40],  // viaduct stair to the roof
  ];
  const solid = (x, z) => !open.some(([x0, z0, x1, z1]) => x >= x0 && x < x1 && z >= z0 && z < z1);
  // Roofs belong to buildings rather than to the cells used to fill the map.
  // Boundaries cross the corridor grid independently. The first matching lot
  // supplies the elevation, roof finish and whether its edge has stone coping.
  const lots = [
    [0,0,21,22,7.5,'roofBallast'], [21,0,38,12,11.5,'limeRoof'],
    [38,0,57,5,7.5,'roofBallast'], [57,0,73,8,9.5,'limeRoof'],
    [73,0,88,8,5.5,'roofSheet'], [88,0,100,22,8.3,'roofBallast'],
    [0,22,8,36,9.5,'limeRoof'], [0,36,8,46,6.3,'roofBallast'], [32,22,40,38,8.1,'limeRoof'],
    [56,18,65,40,7.8,'roofBallast'], [65,18,68,40,5.5,'roofMembrane'],
    [94,22,100,43,9.5,'roofSheet'], [94,43,100,56,5.5,'roofBallast'],
    [60,48,68,60,5.5,'roofMembrane'], [58,60,70,76,9.5,'limeRoof'],
    [92,56,100,69,7.5,'roofMembrane'], [92,69,100,84,11.5,'limeRoof'],
    [0,82,14,94,8.1,'limeRoof'], [0,94,22,100,11.5,'roofBallast'], [22,87,34,100,9.5,'limeRoof'],
    [34,95,48,100,8.2,'roofBallast'], [48,95,64,100,10,'limeRoof'], [70,84,88,100,9.7,'roofSheet'],
  ].map(([x0,z0,x1,z1,top,finish]) => ({x0,z0,x1,z1,top,finish}));
  const north = {top:LOW, finish:'limeRoof'}, south = {top:HIGH, finish:'roofBallast'};
  const terraces = [0,1,2].flatMap(band =>
    [3.65,4.55,5.55].map(height => ({top:height + band*1.15, finish:'packedSand', terrace:true})));
  function district(x,z) {
    if (z >= 46 && z < 82 && x < 36) {
      const tier = x < 4 ? 1 : x < 23 ? 0 : x < 29 ? 1 : 2;
      return terraces[(z < 68 ? 0 : z < 76 ? 1 : 2)*3 + tier];
    }
    return lots.find(l => x>=l.x0 && x<l.x1 && z>=l.z0 && z<l.z1) || (z<SPLIT ? north : south);
  }
  const cells = Array.from({length:10000}, (_,i) => {
    const x=i%100,z=Math.floor(i/100);
    return solid(x,z) ? district(x,z) : null;
  });
  const cell = (x,z) => x<0 || z<0 || x>=100 || z>=100 ? null : cells[z*100+x];
  const used = new Uint8Array(cells.length);
  for (let z=0;z<100;z++) for (let x=0;x<100;x++) {
    const lot=cell(x,z);
    if (!lot || used[z*100+x]) continue;
    const free = (u,v) => !used[v*100+u] && cell(u,v)===lot;
    let x1=x+1,z1=z+1;
    while (x1<100 && free(x1,z)) x1++;
    function clear(row) {
      for (let u=x;u<x1;u++) if (!free(u,row)) return false;
      return true;
    }
    while (z1<100 && clear(z1)) z1++;
    for (let v=z;v<z1;v++) used.fill(1,v*100+x,v*100+x1);
    const brush=box(x,BASE,z,x1,lot.top,z1,'sandstone',{cap:true});
    brush.topMaterial=lot.finish;
  }
  // One coping run per exposed roof edge. Coplanar pieces of the same roof
  // have no seam. Return edges meet the long courses at a butt joint.
  for (const alongX of [true,false]) for (const side of [-1,1]) {
    for (let q=0;q<100;q++) {
      const lotAt = s => alongX ? cell(s,q) : cell(q,s);
      const edge = s => {
        const here=lotAt(s), next=alongX ? cell(s,q+side) : cell(q+side,s);
        return here && !here.terrace && here.top>(next?.top ?? BASE) ? here.top : 0;
      };
      let s=0;
      while (s<100) {
        const top=edge(s);
        if (!top) { s++; continue; }
        let end=s+1;
        while (end<100 && edge(end)===top) end++;
        const width=.27, cross=q+(side>0 ? 1-width : 0);
        const a=s+(!alongX && (lotAt(s-1)?.top ?? BASE)<top ? width : 0);
        const b=end-(!alongX && (lotAt(end)?.top ?? BASE)<top ? width : 0);
        const from=alongX ? [a,top,cross] : [cross,top,a];
        const to=alongX ? [b,top+.30,cross+width] : [cross+width,top+.30,b];
        box(...from,...to,'ashlar',{noNav:true});
        s=end;
      }
    }
  }
  // Broken bedding stone collects at the feet of the retaining steps.
  const rubbleSites = [[2,50],[5,57],[2,66],[6,71],[3,77],
    [22,49],[26,53],[31,50],[21.6,65],[27,69],[33,72],[24,78],[31,80]];
  for (const [x,z] of rubbleSites) {
    for (let piece=0;piece<4;piece++) {
      const cx=x+Math.sin(x*5+piece*2.3)*1.1, cz=z+Math.cos(z*3+piece*1.6)*1.05;
      const lot=cell(Math.floor(cx),Math.floor(cz));
      if (!lot?.terrace) continue;
      const scale=piece ? .25+.14*piece : .82;
      const bottom=[], rim=[], cap=[], angle=x+piece*2, y=lot.top;
      for (let k=0;k<6;k++) {
        const theta=angle+k*Math.PI/3, radius=scale*(.86+.14*Math.sin(3*x+k*4));
        const dx=radius*1.35*Math.cos(theta), dz=radius*.8*Math.sin(theta);
        bottom.push([cx+dx,y-.07,cz+dz]);
        rim.push([cx+dx*.94,y+scale*(.16+.04*Math.cos(theta)),cz+dz*.94]);
        cap.push([cx+dx*.62+.09*scale,y+scale*(.42+.08*Math.sin(theta)),cz+dz*.62]);
      }
      // A ledge cannot support a slab that straddles its downhill edge.
      if (bottom.some(([u,,v]) => (cell(Math.floor(u),Math.floor(v))?.top ?? BASE) < y)) continue;
      const polys=[{points:cap,normal:[0,1,0]}];
      for (let k=0;k<6;k++) {
        const j=(k+1)%6, outward=[rim[k][0]+rim[j][0]-2*cx,0,rim[k][2]+rim[j][2]-2*cz];
        polys.push({points:[bottom[k],bottom[j],rim[j],rim[k]],normal:outward},
          {points:[rim[k],rim[j],cap[j],cap[k]],normal:[outward[0],1,outward[2]]});
      }
      roofs.push({material:'quarryRock',polys});
    }
  }

  // 2. FLOORS
  floor(34, 5, 66, 18, 0, 'concreteFloor');
  floor(14, 8, 34, 22, 0, 'sandFloor');
  floor(66, 8, 86, 22, 0, 'concreteFloor');
  floor(8, 22, 32, 46, 0, 'sandFloor');
  floor(68, 22, 94, 56, 0, 'slabFloor');
  ramp(40, 18, 56, 38, 'z', 0, -2.5, 'stoneFloor', { castShadow: false }).finish = 'guardPaving';
  // Packed sand supports the level container over the falling approach.
  // A level sand pad supports the generator at the uphill height of its feet.
  box(76.72,1.62,69.22,77.94,1.938092,71.53,'packedSand');
  ramp(76.72,68.83,77.94,69.22,'z',1.604,1.938092,'packedSand',{base:1.60});
  const bedTop = -1.4115;
  box(40.29,-1.82,29.24,46.47,bedTop,31.80,'packedSand');
  ramp(40.29,31.80,46.47,32.32,'z',bedTop,-1.79,'packedSand',{base:-1.82});
  ramp(46.47,29.24,46.94,31.80,'x',bedTop,-1.82,'packedSand',{base:-1.82});
  floor(38, 38, 60, 62, -2.5, 'stoneFloor');
  ramp(42, 62, 58, 82, 'z', -2.5, 2.5, 'sandFloor', { castShadow: false });
  floor(34, 82, 66, 95, 2.5, 'sandFloor');
  ramp(70, 56, 92, 76, 'z', 0, 2.5, 'sandFloor', { castShadow: false });
  floor(70, 76, 92, 84, 2.5, 'sandFloor');
  floor(58, 76, 70, 82, 2.5, 'sandFloor');
  floor(8, 46, 20, 62, 0, 'tunnelFloor');
  ramp(8, 62, 20, 82, 'z', 0, 2.5, 'tunnelFloor', { castShadow: false });
  floor(14, 82, 34, 87, 2.5, 'sandFloor');
  ramp(20, 56, 38, 62, 'x', 0, -2.5, 'stoneFloor', { castShadow: false });

  // 3. WALLS AND PORTALS BETWEEN ADJOINING GROUND
  // Courtyard to mid ramp: 7 m corridor.
  wall(40, 0, 17.7, 44.5, LOW, 18.3); wall(51.5, 0, 17.7, 56, LOW, 18.3);
  // Courtyard to both rotations: 6 m corridors.
  for (const x of [34, 66]) { wall(x - .3, 0, 8, x + .3, LOW, 10); wall(x - .3, 0, 16, x + .3, LOW, 18); }
  // North arch into site B: 5 m.
  wall(14, 0, 21.7, 20.5, LOW, 22.3); wall(25.5, 0, 21.7, 32, LOW, 22.3);
  wall(20.5, 3.6, 21.7, 25.5, LOW, 22.3);
  arches.push({ id: 'north-arch', axis: 'x', at: 22, from: 20.5, to: 25.5, base: 0, height: 3.6, depth: .6, jambs: true });
  // Mid double doors: a 4.2 m opening whose two fixed leaves leave a 1.4 m slit.
  wall(40, -2.5, 37.7, 45.775, 3.2, 38.3); wall(49.975, -2.5, 37.7, 56, 3.2, 38.3);
  wall(45.775, .5, 37.7, 49.975, 3.2, 38.3);
  box(45.775, -2.5, 37.95, 47.175, .5, 38.05, 'steelDoor');
  box(48.575, -2.5, 37.95, 49.975, .5, 38.05, 'steelDoor');
  props.push({ type: 'masonry', x: 47.875, y: -2.5, z: 38, width: 4.2, height: 3, gap: 1.4 });
  // Underpass to mid slope: 8 m.
  wall(42, -2.5, 61.7, 46, LOW, 62.3); wall(54, -2.5, 61.7, 58, LOW, 62.3);
  // Mid slope to south staging: 8 m.
  wall(42, 2.5, 81.7, 46, HIGH, 82.3); wall(54, 2.5, 81.7, 58, HIGH, 82.3);
  // The forecourt overlooks the top of the slope from behind a wall.
  wall(57.7, 1, 76, 58.3, HIGH, 81.7);
  for (const [z0, z1] of [[75.55, 76], [82, 82.45]])
    wall(69.55, 2.44, z0, 70.45, HIGH, z1);
  wall(69.55, 6.9, 76, 70.45, HIGH, 82);
  arches.push({ id: 'avenue-arch', axis: 'z', at: 70, from: 76, to: 82, base: 2.5, height: 4.4, depth: .9, jambs: true });
  // Underpass to lower link, lower link to tunnel: 3.6 m arches.
  wall(37.7, -2.5, 56, 38.3, LOW, 57.2); wall(37.7, -2.5, 60.8, 38.3, LOW, 62);
  wall(37.7, .5, 57.2, 38.3, LOW, 60.8);
  arches.push({ id:'lower-link-arch', axis:'z', at:38, from:57.2, to:60.8,
    base:-2.5, height:3, rise:.65, depth:.6, jambs:true });
  wall(20, 0, 56, 20.3, LOW, 57.2); wall(20, 0, 60.8, 20.3, LOW, 62);
  wall(20, 3, 57.2, 20.3, LOW, 60.8);
  // Tunnel exit into site B: 4 m arch.
  wall(8, 0, 45.7, 12, 3.6, 46.3); wall(16, 0, 45.7, 20, 3.6, 46.3);
  wall(12, 3.2, 45.7, 16, 3.6, 46.3);
  arches.push({ id: 'tunnel-arch', axis: 'x', at: 46, from: 12, to: 16, base: 0, height: 3.2, depth: .6, jambs: true });
  // Tunnel mouth at the staging lane: 5 m.
  wall(19, 2.5, 82, 20, HIGH, 82.3);

  // Cast-concrete barrel. Both the soffit and the weather face follow the
  // tunnel grade from the B courtyard to staging. Expansion ribs close
  // against the same shell and leave the side portal open to the connector.
  const spring = z => 3.68 + Math.max(0,z-62)*.125;
  const vault = (k,z,outer,rib=0) => {
    const t=k*Math.PI/20;
    return [14-(outer ? 6.0 : 5.74)*Math.cos(t),
      spring(z)+((outer ? 3.72+rib : 3.4)*Math.sin(t))+(outer ? .12+rib*.3 : 0),z];
  };
  const polys=[];
  const face=(points,normal,lining=false)=>polys.push({points,normal,lining});
  const stations=[45.7,50,56,62,68,74,81.75];
  for (let i=0;i<stations.length;i++) {
    const start=stations[i], end=stations[i+1] ?? 82;
    for (const [z0,z1,rib] of [[start,start+.25,.15],[start+.25,end,0]]) {
      if (z0>=z1) continue;
      for (let k=0;k<20;k++) {
        const t=(k+.5)*Math.PI/20, out=[-Math.cos(t),Math.sin(t),0];
        for (const outer of [true,false]) {
          const p=(index,z)=>vault(index,z,outer,rib);
          face([p(k,z0),p(k+1,z0),p(k+1,z1),p(k,z1)],outer ? out : out.map(n=>-n),!outer);
        }
        if (rib) for (const [z,side] of [[z0,-1],[z1,1]]) {
          const joinsInner=z===45.7 || z===82;
          face([vault(k,z,!joinsInner),vault(k+1,z,!joinsInner),vault(k+1,z,true,rib),vault(k,z,true,rib)],[0,0,side]);
        }
      }
      for (const [k,side] of [[0,-1],[20,1]]) {
        const p=(index,z)=>vault(index,z,true,rib);
        // Continuous abutment tops seal the spring even where bordering
        // terrace roofs step below it. The walls below are the actual lots.
        face([p(k,z0),p(k,z1),vault(k,z1,false),vault(k,z0,false)],[side,-1,0]);
        const bottom = 3.25;
        const start = p(k,z0), finish = p(k,z1);
        const innerStart = vault(k,z0,false), innerEnd = vault(k,z1,false);
        const atBase = ([x,,z]) => [x,bottom,z];
        face([start,finish,atBase(finish),atBase(start)],[side,0,0]);
        face([innerStart,innerEnd,atBase(innerEnd),atBase(innerStart)],[-side,0,0],true);
        face([atBase(start),atBase(finish),atBase(innerEnd),atBase(innerStart)],[0,-1,0]);
      }
    }
  }
  // Fill the north tympanum between the original carved doorway and the arch.
  for (let k=0;k<20;k++) {
    const a=vault(k,45.7,false),b=vault(k+1,45.7,false);
    for (const [z,side] of [[45.7,-1],[46.3,1]]) face([[a[0],3.6,z],[b[0],3.6,z],[b[0],b[1],z],[a[0],a[1],z]],[0,0,side]);
  }
  roofs.push({material:'concreteWall',polys});
  // The lateral connector keeps a flat soffit under the stepped sand terrace.
  for (let k = 0; k < 3; k++) {
    const x = 20.3 + k * 5.8, ceiling = -2.5 * (x - 20) / 18 + 3.2;
    const top=terraces[k].top;
    box(x, ceiling, 56, x+5.8, top, 62, 'concreteWall', {cap:true}).topMaterial='packedSand';
  }

  // 4. VIADUCT (deck 3.2) OVER THE UNDERPASS
  const bridge = box(38, .3, 40, 60, 3.2, 48, 'stoneDeck');
  bridge.finish = 'ashlar';
  bridge.topMaterial = 'guardPaving';
  box(43, -2.5, 40, 44.2, .3, 48, 'ashlar'); box(53.8, -2.5, 40, 55, .3, 48, 'ashlar');
  box(38, 3.2, 40, 60, 4.3, 40.4, 'ashlar');
  box(38, 3.2, 47.6, 60, 4.3, 48, 'ashlar');
  for (const z of [40, 47.6]) { clip(38, 4.3, z, 42, z + .4); clip(56, 4.3, z, 60, z + .4); }
  // West landing: balcony over site B, short ramp into the guardhouse.
  floor(34.4, 40, 38, 48, 3.2, 'guardPaving');
  floor(32, 44, 34.4, 48, 3.2, 'guardPaving');
  ramp(32, 40, 34.4, 44, 'x', 2.5, 3.2, 'guardPaving');
  box(32, 3.2, 44, 32.4, 4.3, 46, 'ashlar');
  clip(32, 4.3, 44, 32.4, 46);
  // East landing. The service duct climbs beneath it, 2.2 m wide.
  floor(60, 40, 68, 45, 3.2, 'stoneDeck').topMaterial = 'guardPaving';
  ramp(60, 45, 68, 48, 'x', -2.5, 0, 'ductFloor', { castShadow: false });
  for (const [z0,z1] of [[45,45.275],[47.475,48]]) {
    const cheek = box(60,-2.5,z0,68,3.2,z1,'stoneDeck');
    cheek.finish = 'steelDeck';
    cheek.topMaterial = 'guardPaving';
  }
  box(60, 2.25, 45.275, 68, 3.2, 47.475, 'stoneDeck').topMaterial = 'guardPaving';
  // The duct ceiling runs parallel to its floor, 2.25 m above it.
  ramps.push({ min: [60, -.25, 45.275], max: [68, 2.25, 47.475], material: 'stoneDeck', finish: 'steelDeck', castShadow: false, polys: [
    { normal: [0, -1, 0], points: [[60, -.25, 45.275], [68, 2.25, 45.275], [68, 2.25, 47.475], [60, -.25, 47.475]] },
    { normal: [-1, 0, 0], points: [[60, -.25, 45.275], [60, 2.25, 45.275], [60, 2.25, 47.475], [60, -.25, 47.475]] },
  ] });
  // Stair to the roof along the warehouse's west wall.
  ramp(65, 34.3, 68, 40, 'z', 7, 3.2, 'guardPaving', { stairs: true });
  floor(65, 31, 68, 34.3, 7, 'guardPaving');
  clip(64, LOW, 31, 65, 40); clip(64, LOW, 30, 68, 31);

  // Seal the adjacent low roofs while retaining the two stair exits to the high roof.
  clip(60,LOW,22,68,31); clip(60,LOW,48,68,60);
  // Raised mesh guards follow the exposed sides of the roof stair landings.
  const roofGuards = [[65,31,68,31],[65,31,65,40],[70,56,70,58.4],[70,58.4,72,58.4]];
  for (const [x0,z0,x1,z1] of roofGuards) clip(x0-.035,7,z0-.035,x1+.035,z1+.035);

  // 5. WAREHOUSE (interior 68.5..93.5 x 22.5..55.5, roof deck 7.0)
  const lower = (x0, y0, z0, x1, y1, z1) => box(x0, y0, z0, x1, y1, z1, 'concreteWall');
  lower(68, 0, 22, 75.1, 3.5, 22.5); lower(78.9, 0, 22, 94, 3.5, 22.5); lower(75.1, 2.8, 22, 78.9, 3.5, 22.5);
  lower(68, 0, 55.5, 83, 3.5, 56); lower(89.5, 0, 55.5, 94, 3.5, 56);
  lower(68, 0, 22.5, 68.5, 3.5, 45.275); lower(68, 0, 47.475, 68.5, 3.5, 55.5); lower(68, 2.2, 45.275, 68.5, 3.5, 47.475);
  lower(93.5, 0, 22.5, 94, 3.5, 55.5);
  props.push({ type: 'armoredDoor', x: 77, y: 0, z: 22.25, width: 3.8, height: 2.8 });
  // Corrugated upper facade and parapet, 0.1 m of steel: rifles pass, pistols
  // do not. Two gaps above 7.0 admit the stairs.
  const panel = (x0, z0, x1, z1, top = 8) => box(x0, 3.5, z0, x1, top, z1, 'corrugated', { cap: top > 7 });
  panel(68, 22, 94, 22.1); panel(93.9, 22.1, 94, 55.9);
  panel(68, 55.9, 70.2, 56); panel(70.2, 55.9, 71.8, 56, 7); panel(71.8, 55.9, 94, 56);
  panel(68, 22.1, 68.1, 31.2); panel(68, 31.2, 68.1, 34.1, 7); panel(68, 34.1, 68.1, 55.9);
  clip(68, 8, 22, 94, 22.1); clip(93.9, 8, 22.1, 94, 55.9);
  clip(68, 8, 55.9, 70.2, 56); clip(71.8, 8, 55.9, 94, 56);
  clip(68, 8, 22.1, 68.1, 31.2); clip(68, 8, 34.1, 68.1, 55.9);
  // Half-raised rolling shutter: 2.6 m of clearance under 0.1 m of steel.
  box(83, 2.6, 55.7, 89.5, 3.5, 55.8, 'shutter');
  // The shutter guides and drum are also a narrow crawl ledge under the eave.
  for (const x of [83,89.38]) hull(x,0,55.62,x+.12,5,55.9,'steelBar');
  hull(82.9,4.7,55.35,89.6,5.15,55.88,'steelBar');
  hull(83.12,3.5,55.7,89.38,4.7,55.8,'shutter');
  props.push({ type: 'shutter', x: 86.25, y: 0, z: 55.75, width: 6.5, clearance: 2.6, height: 5 });
  // Roof deck around the two skylights.
  const roof = (x0, z0, x1, z1) => box(x0, 6.7, z0, x1, 7, z1, 'roofSheet');
  // Sheet metal surrounds a clear drop inside the elbow, directly over the office.
  roof(68.1,22.1,73,52.65); roof(68.1,54.15,73,55.9);
  roof(68.1,52.65,71.45,54.15); roof(72.95,52.65,73,54.15);
  // A folded sheet-metal floor and skin enclose the longer intake.
  // At the elbow the floor ends at the office shaft, leaving the grille exposed.
  const duct = (x0,y0,z0,x1,y1,z1) => box(x0,y0,z0,x1,y1,z1,'steelDeck');
  const intakeEnd = 81.65, soffit = 8.31, lid = 8.41;
  box(69.93,7,52.80,71.35,8.21,54.02,'cabPaint');
  duct(71.35,7,51.30,intakeEnd,7.10,52.65);
  duct(71.35,7.10,51.30,intakeEnd,soffit,51.40);
  duct(71.35,7.10,51.40,71.45,soffit,52.65);
  duct(71.35,7,52.65,71.45,soffit,54.25);
  duct(72.95,7.10,52.55,intakeEnd,soffit,52.65);
  duct(72.95,7,52.65,73.05,soffit,54.25);
  duct(71.45,7,54.15,72.95,soffit,54.25);
  duct(71.35,soffit,51.30,intakeEnd,lid,52.65);
  duct(71.35,soffit,52.65,73.05,lid,54.25);
  roof(73, 22.1, 79, 28); roof(73, 38, 79, 55.9);
  roof(79, 22.1, 83, 55.9); roof(83, 22.1, 89, 36); roof(83, 46, 89, 55.9); roof(89, 22.1, 93.9, 55.9);
  // Mechanical units stand on intact roof sheet, clear of the two stair exits and skylights.
  const rooftopUnits = [[74.5, 49.5], [85.8, 28]];
  for (const [x, z] of rooftopUnits) hull(x - 1.35, 7, z - .95, x + 1.35, 8.29, z + .95, 'propHull');
  // Rolled I-sections carry the skylights. Each flange and web has its own
  // solid, so impacts under the roof and feet on the top flange agree.
  function skylightGirder(alongX, from, to, centre, top, depth, width) {
    const strip = (halfWidth, y0, y1, finish) => alongX
      ? box(from, y0, centre-halfWidth, to, y1, centre+halfWidth, finish, { noNav: true })
      : box(centre-halfWidth, y0, from, centre+halfWidth, y1, to, finish, { noNav: true });
    const bottom = top-depth, flange = .045;
    strip(width/2, bottom, bottom+flange, 'steelDoor');
    strip(.024, bottom+flange, top-flange, 'steelBar');
    strip(width/2, top-flange, top, 'steelDoor');
  }
  for (const [x, z, crossMembers] of [[73, 28, [31.33, 34.67]], [83, 36, [40.8]]]) {
    for (const centre of [z-.14, z+10.14]) skylightGirder(true, x-.28, x+6.28, centre, 7.15, .76, .28);
    for (const centre of [x-.14, x+6.14]) skylightGirder(false, z, z+10, centre, 7.15, .76, .28);
    for (const centre of crossMembers) skylightGirder(true, x-.14, x+6.14, centre, 6.915, .39, .18);
  }
  // Slim steel anti-fall bars leave half a metre of daylight between them.
  // The square above the landing stack remains completely open after a break.
  const bar = (x0, z0, x1, z1) => box(x0, 6.78, z0, x1, 6.9, z1, 'steelBar', { noNav: true });
  for (let k = 0; k < 10; k++) {
    const offset = .25 + k*.6, a = 73+offset, b = 83+offset;
    if (a+.1 > 74.5 && a < 77.5) {
      bar(a,28,a+.1,31.5); bar(a,34.5,a+.1,38);
    } else bar(a,28,a+.1,38);
    bar(b,36,b+.1,46);
  }
  bar(74.3, 31.4, 77.7, 31.5); bar(74.3, 34.5, 77.7, 34.6);
  // Bodies are 0.64 m across. Bridge the smaller slots for the controller's
  // discrete foot probes; shots and grenade rays still use the individual bars.
  for (const [x0,z0,x1,z1] of [[73,28,79,31.5],[73,34.5,79,38],[73,31.5,74.5,34.5],
    [77.5,31.5,79,34.5],[83,36,89,46]]) {
    box(x0,6.78,z0,x1,6.9,z1,'steelBar',{ render: false, noNav: true, playerOnly: true });
  }
  breakables.push({ id:'mezzanine-vent-grille', kind:'vent', health:5,
    bounds:{min:[71.45,6.66,52.65],max:[72.95,6.76,54.15]} });
  const pane = (id, x0, z0, x1, z1, drop = false) =>
    breakables.push({ id, kind: 'glass', health: 28, drop, bounds: { min: [x0, 6.92, z0], max: [x1, 7, z1] } });
  pane('skylight-1-drop', 74.5, 31.5, 77.5, 34.5, true);
  pane('skylight-1-north', 73, 28, 79, 31.5); pane('skylight-1-south', 73, 34.5, 79, 38);
  pane('skylight-1-west', 73, 31.5, 74.5, 34.5); pane('skylight-1-east', 77.5, 31.5, 79, 34.5);
  pane('skylight-2-north', 83, 36, 89, 41); pane('skylight-2-south', 83, 41, 89, 46);
  // Catwalk: north run plus a west leg above the service door.
  box(68.5, 3, 22.5, 93.5, 3.2, 26, 'steelDeck'); box(68.5, 3, 26, 70.5, 3.2, 50, 'steelDeck');
  // Rails stop bodies, not bullets. The graph sees them, so bots keep clear.
  const rail = (x0, z0, x1, z1, y = 3.2) =>
    box(x0, y, z0, x1, y + 1.05, z1, 'clip', { render: false, playerOnly: true, castShadow: false });
  // The old west catwalk turns along the two glazed faces of the dispatch office.
  box(68.5, 3, 50, 79.5, 3.2, 55.5, 'steelDeck');
  // Give players and the navigation grid a full lane past the stored cartons.
  box(70.5, 3, 46, 71.45, 3.2, 50, 'steelDeck');
  rail(70.5, 25.92, 91, 26); rail(70.42, 26, 70.5, 46);
  rail(70.5, 46, 71.45, 46.08); rail(71.37, 46.08, 71.45, 50);
  rail(71.45, 50, 79.5, 50.08); rail(79.42, 50.08, 79.5, 55.5);
  props.push({ type: 'rail', points: [[91,26],[70.5,26],[70.5,46.04],[71.41,46.04],[71.41,50.04],[79.46,50.04],[79.46,55.5]], y: 3.2 });
  const mezzanineColumns = [[69.0,50.5],[78.9,50.5],[69.0,54.95],[78.9,54.95]];
  for (const [x,z] of mezzanineColumns) hull(x-.15,0,z-.15,x+.15,3,z+.15,'steelBar');
  box(68.5,3.2,51.6,77.55,3.96,51.72,'concreteWall');
  box(77.43,3.2,51.72,77.55,3.96,53.48,'concreteWall');
  box(77.43,3.2,53.48,77.55,6.7,53.55,'steelDoor');
  box(77.43,3.2,55.12,77.55,6.7,55.5,'corrugated');
  box(77.43,5.65,53.55,77.55,6.7,55.12,'corrugated');
  // Lower sill on the side window and fixed pane collision above both sills.
  hull(68.5,3.96,51.63,77.5,6.7,51.69,'mezzanineGlass');
  hull(77.46,3.96,51.69,77.52,6.7,53.48,'mezzanineGlass');
  box(68.35,3.2,51.72,68.55,6.7,55.62,'concreteWall');
  box(68.55,3.2,55.46,77.43,6.7,55.68,'concreteWall');
  const workstations = [[69.10,53.15,Math.PI/2],[72.35,54.94,Math.PI],[75.4,52.22,0]];
  for (const [x,z,yaw] of workstations) {
    const sideways = yaw === Math.PI/2, dx = sideways ? .39 : .775, dz = sideways ? .775 : .39;
    hull(x-dx,3.2,z-dz,x+dx,3.975,z+dz,'deskHull');
    const cx=x+Math.sin(yaw)*.82, cz=z+Math.cos(yaw)*.82;
    hull(cx-.25,3.2,cz-.25,cx+.25,4.12,cz+.25,'propHull');
  }
  ramp(91.3, 26, 93.5, 30.8, 'z', 3.2, 0, 'steelDeck', { stairs: true, base: 0 });
  // Exterior steel stair from the avenue to the roof.
  ramp(72, 56, 82.5, 58.4, 'x', 7, 0, 'steelDeck', { stairs: true, base: 0 });
  box(70, 0, 56, 72, 7, 58.4, 'steelDeck');
  rail(70, 58.32, 72, 58.4, 7);
  clip(69, LOW, 56, 70, 59);

  // 6. SITE A COVER
  for (const [x, z] of [[79.5, 30], [80, 42]]) {
    hull(x, 0, z, x + 6.06, 2.59, z + 2.44, 'containerHull');
    props.push({ type: 'container20', x: x + 3.03, y: 0, z: z + 1.22, yaw: 0, color: x < 80 ? 'blue' : 'teal' });
  }
  const crate = (x0, y0, z0, x1, y1, z1, plant = false) => {
    const brush = box(x0, y0, z0, x1, y1, z1, 'crateWood');
    if (plant) crates.push({ min: { x: x0, y: y0, z: z0 }, max: { x: x1, y: y1, z: z1 } });
    return brush;
  };
  // Timber cover is under 0.9 m deep on its short axis so a rifle goes through.
  crate(84.5, 0, 37.6, 86.9, 2, 38.45, true);   // post-plant stack
  crate(74.8, 0, 31.8, 77.2, 1.67, 34.2, true); // landing under Skylight 1

  // Depot dressing with real hulls: forklift and racking inside, a long box in
  // the loading bay.
  const dress = (type, x0, y0, z0, x1, y1, z1, yaw = 0, options = {}) => {
    hull(x0, y0, z0, x1, y1, z1, 'propHull');
    props.push({ type, x: (x0 + x1) / 2, y: y0, z: (z0 + z1) / 2, yaw, ...options });
  };
  dress('forklift', 89.6, 0, 50.4, 93, 2.2, 51.65);
  dress('shelf_rack', 92.35, 0, 34.6, 93.45, 4.2, 37.3, Math.PI / 2);
  dress('shelf_rack', 92.35, 0, 37.85, 93.45, 4.2, 40.55, Math.PI / 2);
  dress('container40', 69, 0, 8.4, 81.19, 2.59, 10.84, 0, { color: 'red', wear: .8 });

  // 7. SITE B: GUARDHOUSE, ARCADE, TANKER, CRATES
  box(26, 0, 38, 32, 2.5, 44, 'sandstone').topMaterial = 'guardPaving';
  ramp(18, 40, 26, 44, 'x', 0, 2.5, 'guardPaving', { base: 0 });
  const post = (x0, y0, z0, x1, y1, z1) => box(x0, y0, z0, x1, y1, z1, 'plaster');
  post(26, 2.5, 38, 32, 3.5, 38.3); post(26, 4.5, 38, 32, 5.2, 38.3);
  post(26, 3.5, 38, 27.2, 4.5, 38.3); post(30.8, 3.5, 38, 32, 4.5, 38.3);
  post(26, 2.5, 43.7, 32, 5.2, 44);
  for (const x of [26, 31.7]) {
    post(x, 2.5, 38.3, x + .3, 5.2, 40.6); post(x, 2.5, 43.4, x + .3, 5.2, 43.7);
    post(x, 4.9, 40.6, x + .3, 5.2, 43.4);
  }
  box(26, 5.2, 38, 32, 5.5, 44, 'plaster', { cap: true });
  clip(26, 5.5, 38, 32, 44);
  for (let k = 0; k < 6; k++) box(11, 0, 24 + k * 3.6, 12.2, 3.4, 25.2 + k * 3.6, 'ashlar');
  box(11, 3.4, 24, 12.2, 4.5, 43.2, 'ashlar', { cap: true });
  arches.push({ id: 'arcade', axis: 'z', at: 11.6, from: 24, to: 43.2, base: 0, height: 3.4, depth: 1.2, bays: 5 });
  hull(15, 0, 31, 17.3, 2.4, 33.6, 'truckHull'); hull(17.3, 0, 31, 22.5, 2.7, 33.6, 'truckHull');
  props.push({ type: 'tanker', x: 18.75, y: 0, z: 32.3, yaw: 0, length: 7.5, height: 2.7, width: 2.6 });
  crate(26.5, 0, 25, 28.7, 1.3, 25.8, true);
  crate(8.6, 0, 42.8, 9.4, 1.3, 45);
  crate(22.5, 0, 36.6, 24.7, 1.3, 37.4, true);

  // 8. LANE COVER
  crate(40.2, -2.5, 50, 42.4, -.6, 52.2);              // underpass
  box(42, -1.3, 26, 45, .8, 26.6, 'concreteWall');     // mid ramp barrier
  crate(51, -2, 30, 53.2, .2, 32.2);
  crate(44, -.8, 70, 46.2, 1.9, 72.2);                 // mid slope
  crate(53.5, -1.8, 66, 55.7, .9, 68.2);
  crate(88.5, 1, 66, 90.9, 3.5, 68.4);                 // freight avenue
  crate(71, 1.5, 70, 73.4, 3.9, 72.4);
  crate(48.8, 0, 14.6, 51.2, 1.3, 16.4);               // spawn cover
  crate(48.8, 2.5, 84, 51.2, 3.8, 85.8);
  crate(70, 0, 16.5, 72.2, 1.9, 18.7);                 // loading bay
  crate(27, 0, 10, 29.2, 1.9, 12.2);                   // north arch rotation

  // Camera yaw is measured from -Z. Spec-Ops assemble facing the north wall.
  const spawnCameraYaw = { OPS: 0, MRC: 0 };
  const spawns = {
    OPS: [[42, 0, 10], [46, 0, 12], [50, 0, 10], [54, 0, 12], [58, 0, 10]],
    MRC: [[42, 2.5, 89], [46, 2.5, 87], [50, 2.5, 89], [54, 2.5, 87], [58, 2.5, 89]],
  };
  const anchors = {
    spawn_ct: [50, 0, 11], spawn_t: [50, 2.5, 89], site_a_warehouse: [79, 0, 37],
    warehouse_catwalk: [81, 3.2, 24.2], warehouse_roof: [81, 7, 50], alley_a_freight: [86, 1.75, 70],
    mid_slope_t: [50, 0, 72], mid_underpass: [50, -2.5, 54], mid_viaduct: [50, 3.2, 44],
    mid_north_ramp: [48, -1.25, 28], warehouse_service_duct: [64, -1.25, 46.375],
    site_b_courtyard: [18, 0, 36.5], b_guardhouse: [29, 2.5, 41], tunnel_b_drainage: [14, 0, 56],
    lower_b_connector: [29, -1.25, 59], ct_rot_west: [24, 0, 15], ct_rot_east: [76, 0, 15],
  };
  const chokes = {
    garage_door_a: [86.25, 0, 56.6], warehouse_roof_skylights: [81, 7, 41],
    mid_double_doors: [47.875, -2.5, 38], b_tunnel_exit: [14, 0, 46], warehouse_duct: [69, 0, 46.375],
  };
  return { boxes, ramps, roofs, sheets, breakables, crates, props, rooftopUnits, roofGuards, mezzanineColumns, workstations, arches, spawns, anchors, chokes,
    spawnCameraYaw, bounds: { min: [0, BASE, 0], max: [100, CLIP, 100] } };
}

function drawDrydockRoofs(mesher, layout) {
  for (const roof of layout.roofs) for (const face of roof.polys)
    if (face.lining) {
      // Unroll the cast lining along its arc so board joints continue around the crown.
      const uv = ([x,y,z]) => {
        const spring=3.68 + Math.max(0,z-62)*.125;
        const angle=Math.acos(Math.max(-1,Math.min(1,(14-x)/5.74)));
        const arc=angle*4.7 + (x<14 ? 1 : -1)*Math.min(0,y-spring);
        return [z/3.2,arc/2];
      };
      mesher.poly('vaultLining',face.points,face.normal,{uv});
    } else mesher.poly(roof.material,face.points,face.normal);
  // The existing tunnel lamps hang from the new crown on threaded drop rods.
  for (const [z, mount] of [[52,3.57],[66,4.17],[78,5.42]]) {
    const ceiling=7.08 + Math.max(0,z-62)*.125;
    mesher.cylinder('steelBar','y',[14,(mount+ceiling)/2,z],.034,ceiling-mount,8);
  }
}

const DRYDOCK_SURFACES = {
  quarryRock: 'stone',
  sandFloor: 'sand', packedSand: 'sand', stoneFloor: 'stone', stoneDeck: 'stone', guardPaving: 'stone', concreteFloor: 'concrete', slabFloor: 'concrete', tunnelFloor: 'concrete', ductFloor: 'vent',
  sandstone: 'concrete', ashlar: 'concrete', plaster: 'concrete', concreteWall: 'concrete',
  corrugated: 'metal', shutter: 'metal', roofSheet: 'metal', steelDeck: 'metal', steelBar: 'metal', steelDoor: 'metal',
  containerHull: 'metal', truckHull: 'metal', mezzanineGlass: 'glass', deskHull: 'wood', propHull: 'metal', cabPaint: 'metal', crateWood: 'wood', clip: 'concrete',
};

// Triangulate a convex face so its winding agrees with the requested normal.
function drydockTriangles(polys) {
  const out = [];
  for (const { points, normal } of polys) for (let k = 1; k + 1 < points.length; k++) {
    const a = points[0], b = points[k], c = points[k + 1];
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const facing = n[0] * normal[0] + n[1] * normal[1] + n[2] * normal[2];
    out.push(...(facing >= 0 ? [a, b, c] : [a, c, b]));
  }
  return out;
}

function addDrydockCollision(physics, layout, { openPanes = false } = {}) {
  for (const brush of layout.boxes) {
    brush.solid = physics.addBox(brush.min, brush.max, { surface: DRYDOCK_SURFACES[brush.material],
      tag: 'drydock-' + brush.material, noNav: brush.noNav, playerOnly: brush.playerOnly });
  }
  const register = (points, surface) => physics.addTriangles(Float32Array.from(points.flat()),
    Uint32Array.from({ length: points.length }, (_, index) => index), surface);
  for (const roof of layout.roofs) {
    register(drydockTriangles(roof.polys), DRYDOCK_SURFACES[roof.material]);
    // Downward clearance sheets track each facet, as on the inaccessible
    // solid lots. They keep the crown and rubble out of the bot graph.
    const caps=roof.polys.filter(f=>f.normal[1]>.01).map(f=>({
      normal:f.normal.map(n=>-n),points:f.points.map(([x,y,z])=>[x,y+.05,z])
    }));
    register(drydockTriangles(caps),'concrete');
  }
  for (const item of layout.ramps) register(drydockTriangles(item.polys), DRYDOCK_SURFACES[item.material]);
  const caps = layout.sheets.map(([x0, z0, x1, z1, y]) =>
    ({ normal: [0, -1, 0], points: [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]] }));
  register(drydockTriangles(caps), 'concrete');
  // Glass carries the player until it is shot out. Bots never route across it.
  const panes = openPanes ? [] : layout.breakables.map(data => ({ data,
    box: drydockBreakableBox(physics, data) }));
  registerDrydockPropCollision(register);
  physics.build();
  return { crates: layout.crates, panes };
}

function drydockBreakableBox(physics, data) {
  return physics.addBox(data.bounds.min, data.bounds.max, {
    surface: data.kind === 'vent' ? 'metal' : 'glass', tag: data.id, noNav: true
  });
}

export { addDrydockCollision, createDrydockLayout, drawDrydockRoofs, drydockBreakableBox, drydockTriangles };
