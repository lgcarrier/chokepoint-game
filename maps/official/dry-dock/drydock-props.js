
/* Cover and dressing. Containers, the forklift and the racking are Black
 * Squall props placed without their own colliders: the layout's hulls already
 * stand where they do, so the headless tests and the game agree. The tanker
 * and the crate joinery are authored here from the shared finishes. */
function drydockCrateJoinery(mesher, { min, max }) {
  const [x0, y0, z0] = min, [x1, y1, z1] = max, w = .11, t = .03;
  const tiers = y1 - y0 > 1.5 ? [y0, (y0 + y1) / 2, y1] : [y0, y1];
  const board = (...box) => mesher.box('crateFrame', ...box);
  for (const z of [z0 - t, z1]) {
    board(x0, y0, z, x0 + w, y1, z + t); board(x1 - w, y0, z, x1, y1, z + t);
    for (const y of tiers) board(x0 + w, Math.min(y1 - w, Math.max(y0, y - w / 2)), z, x1 - w, Math.min(y1, Math.max(y0 + w, y + w / 2)), z + t);
  }
  for (const x of [x0 - t, x1]) {
    board(x, y0, z0, x + t, y1, z0 + w); board(x, y0, z1 - w, x + t, y1, z1);
    for (const y of tiers) board(x, Math.min(y1 - w, Math.max(y0, y - w / 2)), z0 + w, x + t, Math.min(y1, Math.max(y0 + w, y + w / 2)), z1 - w);
  }
  // One brace per long face, laid corner to corner.
  for (let k = 1; k < tiers.length; k++) {
    const a = tiers[k - 1] + w, b = tiers[k] - w;
    for (const [z, n] of [[z0 - t - .002, -1], [z1 + t + .002, 1]]) {
      const run = x1 - x0 - 2 * w, rise = b - a, length = Math.hypot(run, rise), px = -rise / length * .05, py = run / length * .05;
      mesher.poly('crateFrame', [[x0 + w - px, a - py, z], [x1 - w - px, b - py, z], [x1 - w + px, b + py, z], [x0 + w + px, a + py, z]], [0, 0, n]);
    }
  }
  board(x0, y1, z0, x0 + w, y1 + t, z1); board(x1 - w, y1, z0, x1, y1 + t, z1);
}

function drydockTanker(mesher, { x, z }) {
  // Coordinates run from the front bumper towards the tank. Keep the mirrors,
  // tires and service ladder within the same vehicle clearance as the old cab.
  const nose = x - 3.75;
  const box = (m,x0,y0,z0,x1,y1,z1) => mesher.box(m,nose+x0,y0,z+z0,nose+x1,y1,z+z1);
  const drum = (m,axis,u,y,w,radius,length,segments=32) =>
    mesher.cylinder(m,axis,[nose+u,y,z+w],radius,length,segments);
  const panel = (m,points,normal) => mesher.poly(m,points.map(([u,y,w])=>[nose+u,y,z+w]),normal);
  for (const side of [-1,1]) {
    const edge = side*.68;
    box('steelBar',.10,.55,edge-.095,7.38,.85,edge+.095);
    for (const u of [1.04,5.07,6.37]) {
      drum('tire','z',u,.50,side*1.015,.5,.38,40);
      mesher.cylinder('enamel','z',[nose+u,.50,z+side*1.21],.302,.045,28,{tint:0x574737});
      drum('steelDeck','z',u,.50,side*1.236,.214,.026);
      mesher.cylinder('enamel','z',[nose+u,.50,z+side*1.254],.104,.028,16,{tint:0x172529});
      for (let k=0;k<8;k++) {
        const angle=k*Math.PI/4;
        mesher.cylinder('enamel','z',[nose+u+Math.cos(angle)*.155,.50+Math.sin(angle)*.155,z+side*1.259],.029,.035,6,{tint:0x30281e});
      }
    }
    box('steelDoor',4.53,1.033,side*1.02-.23,6.92,1.12,side*1.02+.23);
    box('tire',6.82,.27,side*1.02-.18,6.91,1.04,side*1.02+.18);
  }
  for (const u of [2.76,4.27,6.72]) box('steelBar',u,.82,-.69,u+.14,1.36,.69);
  for (const u of [1.04,5.07,6.37]) drum('steelBar','z',u,.50,0,.085,2.25,16);
  box('cabPaint',.08,1.01,-1.06,2.23,1.61,1.06);
  box('steelDoor',.015,.65,-1.12,.16,.89,1.12);
  box('steelBar',.055,.99,-.71,.08,1.52,.71);
  for (let k=0;k<7;k++) box('steelDeck',.045,1.018+k*.073,-.66,.061,1.041+k*.073,.66);
  for (const side of [-1,1]) {
    const w=side*.88;
    box('steelDoor',.055,1.13,w-.14,.085,1.45,w+.14);
    box('lamp',.042,1.18,w-.105,.056,1.39,w+.105);
  }
  // The sloped, divided windshield shares its rake with the corner pillars.
  const front = (y,w) => [.09+(y-1.61)*.52,y,w];
  panel('cabPaint',[front(1.61,-1.06),front(1.61,1.06),front(2.32,.99),front(2.32,-.99)],[-1,.52,0]);
  for (const [lo,hi] of [[-.94,-.022],[.022,.94]]) {
    const gasket = (y,w) => { const p=front(y,w); p[0]-=.006; return p; };
    panel('tire',[gasket(1.655,lo-.018),gasket(1.655,hi+.018),gasket(2.28,hi+.018),gasket(2.28,lo-.018)],[-1,.52,0]);
    const glass = (y,w) => { const p=front(y,w); p[0]-=.014; return p; };
    panel('cabGlass',[glass(1.68,lo),glass(1.68,hi),glass(2.26,hi),glass(2.26,lo)],[-1,.52,0]);
    const blade = (y,w) => { const p=glass(y,w); p[0]-=.008; return p; };
    panel('tire',[blade(1.71,lo+.07),blade(1.736,lo+.07),blade(1.82,hi-.08),blade(1.794,hi-.08)],[-1,.52,0]);
  }
  box('cabPaint',.44,2.31,-1.04,2.21,2.40,1.04);
  box('cabPaint',1.97,1.60,-1.035,2.20,2.32,1.035);
  for (const side of [-1,1]) {
    const outer = side*1.04;
    const sideFace = (m,coords,d=0) => panel(m,coords.map(([u,y])=>[u,y,outer+side*d]),[0,0,side]);
    sideFace('cabPaint',[[.09,1.61],[2.20,1.61],[2.20,2.32],[.46,2.32]]);
    sideFace('tire',[[.24,1.665],[1.91,1.665],[1.91,2.28],[.53,2.28]],.005);
    sideFace('cabGlass',[[.27,1.69],[.66,1.69],[.66,2.25],[.55,2.25]],.009);
    sideFace('cabGlass',[[.72,1.69],[1.88,1.69],[1.88,2.25],[.72,2.25]],.009);
    const w=side*1.074;
    box('steelDoor',.68,1.055,w-.012,1.96,1.581,w+.012);
    box('cabPaint',.71,1.08,w-.02,1.93,1.56,w+.02);
    box('steelBar',1.69,1.47,w-.036,1.88,1.515,w+.036);
    for (const y of [.44,.70]) box('steelDeck',1.58,y,side*1.02-.14,2.22,y+.065,side*1.02+.14);
    box('steelBar',.56,2.08,Math.min(outer,side*1.23),.60,2.12,Math.max(outer,side*1.23));
    box('steelBar',.50,1.84,side*1.24-.042,.61,2.15,side*1.24+.042);
    box('cabGlass',.61,1.86,side*1.24-.035,.62,2.13,side*1.24+.035);
    drum('steelDeck','x',2.93,.65,side*.94,.24,.95);
    drum('steelDoor','x',3.67,.53,side*.99,.058,.48,12);
  }
  // Tank shell with dished end caps, retaining bands, fill ports and valve line.
  // Split the wrap at the underside to keep the side panels continuous.
  const skin=(k,u)=>[nose+u,1.69+.925*Math.sin(k*Math.PI/24),z+.925*Math.cos(k*Math.PI/24)];
  for(let k=-12;k<36;k++){
    const a=skin(k,2.54),b=skin(k,7.26),c=skin(k+1,7.26),d=skin(k+1,2.54);
    const uv=p=>[(p[0]-nose-2.54)*5/4.72,(k+(p===a||p===b?0:1))*5/48];
    mesher.poly('tank',[a,b,c,d],[0,a[1]-1.69,a[2]-z],{uv});
  }
  for (const [end,dir] of [[2.54,-1],[7.26,1]])
    for (const [offset,radius,length] of [[.035,.897,.07],[.093,.81,.046],[.127,.68,.026]])
      drum('tank','x',end+dir*offset,1.69,0,radius,length,48);
  for (const u of [2.74,3.83,5.17,6.44,7.12]) drum('steelDoor','x',u,1.69,0,.941,.075,48);
  for (const u of [3.51,5.68]) {
    drum('steelBar','y',u,2.61,0,.224,.08);
    drum('steelDeck','y',u,2.665,0,.245,.04);
    for (const w of [-.18,.18]) box('steelDoor',u-.04,2.68,w-.023,u+.04,2.70,w+.023);
  }
  drum('steelDoor','x',4.94,.94,.76,.074,3.85,16);
  drum('steelDoor','z',4.85,.97,.9,.096,.31,16);
  drum('markerRed','z',4.85,.97,1.09,.148,.04,20);
  box('steelDoor',7.21,.67,-1.10,7.42,.87,1.10);
  for (const w of [-.87,.87]) box('markerRed',7.42,.71,w-.13,7.44,.81,w+.13);
  for (const w of [-.22,.22]) drum('steelDeck','y',7.46,1.68,w,.026,1.78,12);
  for (let k=0;k<6;k++) drum('steelDeck','z',7.46,.9+k*.30,0,.021,.44,12);
}

// Library props arrive as many small meshes. Everything static that shares a
// material and vertex layout becomes one draw, in place.
function drydockMergeProps(T, group) {
  group.updateMatrixWorld(true);
  const buckets = new Map();
  group.traverse(object => {
    if (!object.isMesh || object.isInstancedMesh || object.isSkinnedMesh || Array.isArray(object.material)) return;
    const attributes = object.geometry.attributes;
    const layout = Object.keys(attributes).sort().map(name => name + attributes[name].itemSize).join(',');
    const key = [object.material.uuid, layout, object.castShadow, object.receiveShadow, object.renderOrder].join('|');
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key).push(object);
  });
  let before = 0, after = 0;
  for (const meshes of buckets.values()) {
    before += meshes.length; after++;
    if (meshes.length < 2) continue;
    const parts = meshes.map(mesh => {
      const part = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
      part.applyMatrix4(mesh.matrixWorld);
      return part;
    });
    const merged = new T.BufferGeometry();
    for (const name of Object.keys(parts[0].attributes)) {
      const size = parts[0].attributes[name].itemSize;
      const values = new parts[0].attributes[name].array.constructor(parts.reduce((sum, part) => sum + part.attributes[name].count * size, 0));
      let offset = 0;
      for (const part of parts) { values.set(part.attributes[name].array, offset); offset += part.attributes[name].count * size; }
      merged.setAttribute(name, new T.BufferAttribute(values, size, parts[0].attributes[name].normalized));
    }
    merged.computeBoundingSphere();
    const first = meshes[0], mesh = new T.Mesh(merged, first.material);
    mesh.name = 'drydock-props-' + (first.material.name || after);
    mesh.castShadow = first.castShadow; mesh.receiveShadow = first.receiveShadow; mesh.renderOrder = first.renderOrder;
    for (const old of meshes) old.parent.remove(old);
    for (const part of parts) part.dispose();
    group.add(mesh);
  }
  return { before, after };
}

function buildDrydockProps(i, b, mesher, layout) {
  let props = 0;
  layout.props.forEach((prop, index) => {
    const { type, x, y, z, yaw = 0, ...options } = prop;
    if (type === 'tanker') { drydockTanker(mesher, prop); props++; return; }
    if (!i.props.has(type)) return;
    const placed = b.place(type, x, z, yaw, { seed: 4100 + index * 17, wear: .55, ...options }, y, { noCol: true });
    // Every stencilled label is its own texture and draw. Keep the container
    // markings, which read from across a site, and drop the small print.
    if (!type.startsWith('container')) {
      const labels = [];
      placed.traverse(object => { if (object.isMesh && object.material?.name === 'label') labels.push(object); });
      for (const label of labels) label.parent.remove(label);
    }
    props++;
  });
  for (const brush of layout.boxes) if (brush.material === 'crateWood') drydockCrateJoinery(mesher, brush);
  // Stains from the Chokepoint decal sheet, where machinery has stood.
  for (const [name, size, x, z] of [['oil_stain', 2.2, 91, 49], ['oil_stain', 1.6, 78, 26.5], ['grime_streak', 2.4, 86.25, 54]])
    b.decal(name, size, x, .012, z, 'y+', 0);
  return { props };
}

export { buildDrydockProps, drydockMergeProps };
