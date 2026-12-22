import { createDefusalLocations, installDefusalRounds } from '../../../engine/defusal.js';

// The procedural draft specifies metres, Y-up, with the CT yard at negative Z.
function createFurnaceRoundMap(G) {
  const {floor, staging} = createDefusalLocations(G, 'Furnace');
  const zone = (minX, minZ, maxX, maxZ) => ({
    min: {x: minX, y: 0, z: minZ},
    max: {x: maxX, y: 2.6, z: maxZ},
  });
  const yardStarts = sign => [
    ...[-6, -2, 2, 6].map(x => floor(x, 0, sign * 21)),
    floor(0, 0, sign * 23),
  ];
  const spawns = {OPS: yardStarts(-1), MRC: yardStarts(1)};
  const buyZones = {OPS: [zone(-10, -25, 10, -17)], MRC: [zone(-10, 17, 10, 25)]};
  const sites = {A: zone(15, -13, 25, -3), B: zone(-25, -13, -15, -3)};

  // Use the draft's five guard posts for deployment. The two open ground
  // posts also give the carrier reachable plant targets inside each volume.
  const smelter = floor(20, 0, -10);
  const hut = floor(16.5, 0, -6);
  const coolingVat = floor(-20, 0, -11);
  const inspectionDeck = floor(-26.2, 2, -14);
  const mid = floor(0, 0, -11);
  const siteGoals = {A: smelter, B: coolingVat};
  const sitePositions = {A: [smelter, hut, mid], B: [coolingVat, inspectionDeck]};
  return {spawns, buyZones, sites, siteGoals, sitePositions, staging, crates: G.level.crates};
}

function installFurnaceRounds(G, config) {
  return installDefusalRounds(G, config, 'Furnace', createFurnaceRoundMap);
}

export { installFurnaceRounds };
