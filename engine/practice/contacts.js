// Pad effects share the player's contact position and the native particle pool.
export function installContacts(G, layout) {
  const T = G.THREE;
  const up = new T.Vector3(0, 1, 0),
    point = new T.Vector3();
  const water = new Map(layout.surfaces.filter((pad) => pad.waterDepth > 0).map((pad) => [pad.id, pad]));
  const soft = { sand: 0x765e3d, dirt: 0x43392b, snow: 0x8598a0 };
  const ink = document.createElement('canvas');
  ink.width = 64;
  ink.height = 128;
  const brush = ink.getContext('2d');
  brush.fillStyle = '#fff';
  for (const [y, x, w] of [
    [9, 20, 24],
    [21, 12, 38],
    [34, 9, 44],
    [47, 11, 40],
    [60, 13, 36],
    [87, 15, 32],
    [101, 16, 30],
  ]) {
    brush.fillRect(x, y, w * 0.42, 8);
    brush.fillRect(x + w * 0.58, y + 2, w * 0.42, 8);
  }
  const stamp = new T.CanvasTexture(ink);
  const geometry = new T.PlaneGeometry(0.16, 0.31);
  geometry.rotateX(-Math.PI / 2);
  const prints = Array.from({ length: 24 }, () => {
    const material = new T.MeshBasicMaterial({
      map: stamp,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
    const mesh = new T.Mesh(geometry, material);
    mesh.visible = false;
    layout.root.add(mesh);
    return { mesh, time: 0 };
  });
  let next = 0;
  const counts = { prints: 0, grains: 0, splashes: 0 };
  function contact(event, landing) {
    const p = event?.pos ?? G.player.pos;
    const id = layout.audioMaterialAt(p);
    if (!id) return;
    point.copy(p);
    const offset = landing ? 0 : event.side === 'left' ? -0.1 : 0.1;
    point.x += Math.cos(G.player.yaw) * offset;
    point.z -= Math.sin(G.player.yaw) * offset;
    if (water.has(id)) {
      const pad = water.get(id);
      point.y = pad.top + pad.waterDepth;
      G.fx.splash(point, (landing ? 1.3 : 1) * (id === 'water_deep' ? 0.8 : 0.35));
      counts.splashes++;
    } else if (id === 'gravel') {
      G.fx.debris(point, { color: 0xa39884, normal: up, count: 4, size: 0.024, speed: 0.75 });
      counts.grains++;
    } else if (Object.hasOwn(soft, id)) {
      const print = prints[next];
      next = (next + 1) % prints.length;
      print.mesh.position.copy(point);
      print.mesh.position.y += 0.007;
      print.mesh.rotation.y = G.player.yaw;
      print.mesh.material.color.setHex(soft[id]);
      print.mesh.material.opacity = 0.62;
      print.mesh.visible = true;
      print.time = 12;
      if (id !== 'snow') G.fx.sediment(point, up, 0.2, 0.44, 0.36, 0.24);
      counts.prints++;
    }
  }
  const unsub = [
    G.events.on('player:step', (event) => contact(event, false)),
    G.events.on('player:land', (event) => contact(event, true)),
    G.events.on('game:state', ({ state, prev }) => {
      if (state === 'playing' && prev !== 'paused') for (const print of prints) print.mesh.visible = false;
    }),
  ];
  const effects = {
    counts,
    update(dt) {
      for (const print of prints) {
        if (!print.mesh.visible) continue;
        print.time -= dt;
        print.mesh.visible = print.time > 0;
        print.mesh.material.opacity = 0.62 * Math.max(0, Math.min(1, print.time / 2));
      }
    },
    dispose() {
      for (const off of unsub) off?.();
      for (const print of prints) {
        print.mesh.removeFromParent();
        print.mesh.material.dispose();
      }
      geometry.dispose();
      stamp.dispose();
    },
  };
  return effects;
}
