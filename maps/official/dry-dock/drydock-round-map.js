import { createDefusalLocations, installDefusalRounds } from '../../../engine/defusal.js';

// Dry Dock round data in the layout's metres: Spec-Ops start north, Mercs south.
function createDrydockRoundMap(G) {
  const {floor, staging} = createDefusalLocations(G, 'Dry Dock');
  const zone = (minX, minZ, maxX, maxZ, y = 0, height = 2.6) => ({
    min: {x: minX, y: y - .1, z: minZ},
    max: {x: maxX, y: y + height, z: maxZ},
  });
  const starts = G.level.layout.spawns;
  const spawns = {OPS: starts.OPS.map(p => ({...floor(...p), yaw: G.level.layout.spawnCameraYaw.OPS})),
    MRC: starts.MRC.map(p => ({...floor(...p), yaw: G.level.layout.spawnCameraYaw.MRC}))};
  const buyZones = {OPS: [zone(34, 5, 66, 18)], MRC: [zone(34, 82, 66, 95, 2.5)]};
  // The plant volumes stop below the catwalk and the guardhouse floor.
  const sites = {A: zone(74, 28, 88, 46, 0, 2.2), B: zone(12, 26, 27, 41, 0, 2.2)};

  // Guard posts carry the default split: floor, catwalk and both entrances
  // for the warehouse; tanker, guardhouse, viaduct balcony and tunnel for B.
  const warehouse = floor(79, 0, 37);
  const catwalk = floor(81, 3.2, 24.2);
  const garageWatch = floor(88, 0, 25);
  const ductWatch = floor(72, 0, 36);
  const courtyard = floor(18, 0, 36.5);
  const guardhouse = floor(29, 2.5, 41);
  const balcony = floor(33.2, 3.2, 46);
  const tunnelWatch = floor(13.5, 0, 38);
  const siteGoals = {A: warehouse, B: courtyard};
  const sitePositions = {
    A: [warehouse, catwalk, garageWatch, ductWatch],
    B: [courtyard, guardhouse, balcony, tunnelWatch],
  };
  return {spawns, buyZones, sites, siteGoals, sitePositions, staging, crates: G.level.crates};
}

function installDrydockRounds(G, config) {
  return installDefusalRounds(G, config, 'Dry Dock', createDrydockRoundMap);
}

export { installDrydockRounds };
