import { worlds } from '../../maps/official/worlds.js';
import { Vector3 } from '../../vendor/three/three.module.min.js';
import { MULTIPLAYER_MAPS } from './multiplayer-maps.js';
import { createFrontenacCollision, createFrontenacGroundSurface, createFrontenacRoundMap } from '../../maps/official/frontenac/frontenac-gameplay.js';
import { createLayout as gorgeLayout, addCollision as gorgeCollision } from '../../maps/official/gorge/layout.js';
import { roundMap as createGorgeMap } from '../../maps/official/gorge/gameplay.js';
import { stationLayout, stationCollision } from '../../maps/official/line42/layout.js';
import { createStationMap } from '../../maps/official/line42/gameplay.js';
import { createLayout as spillwayLayout, addCollision as spillwayCollision } from '../../maps/official/spillway/layout.js';
import { createSpillwayMap } from '../../maps/official/spillway/gameplay.js';
import { ruelleLayout, ruelleCollision } from '../../maps/official/ruelle/layout.js';
import { ruelleMap } from '../../maps/official/ruelle/gameplay.js';
import { ferryLayout, ferryCollision } from '../../maps/official/ferry/layout.js';
import { createFerryMap } from '../../maps/official/ferry/gameplay.js';
import { betonLayout, betonCollision } from '../../maps/official/beton/layout.js';
import { createBetonMap } from '../../maps/official/beton/gameplay.js';
import { createLayout as sugarLayout, addCollision as sugarCollision } from '../../maps/official/sugar-shack/layout.js';
import { roundMap as createSugarMap } from '../../maps/official/sugar-shack/gameplay.js';
import { addTrianglePhysics } from '../physics.js';
import { createBoxPhysics } from './collision.js';
import { createDefusalPlantSurfaces } from './defusal.js';

// Use the same layout, collision and objective builders as solo, without
// constructing the renderer or reading a browser's selected solo mission.
function layeredLevel(physics, buildLayout, addCollision) {
  const layout = buildLayout();
  const collision = addCollision(physics, layout);
  return { layout, crates: collision?.crates ?? layout.crates };
}

const defusal = {
  frontenac: {
    level: createFrontenacCollision,
    surface: createFrontenacGroundSurface,
    round: game => createFrontenacRoundMap(game, 'defusal', 'defusal'),
  },
  gorge: {
    level: physics => layeredLevel(physics, gorgeLayout, gorgeCollision),
    round: game => createGorgeMap(game, false),
  },
  line42: {
    level: physics => layeredLevel(physics, stationLayout, stationCollision),
    round: game => createStationMap(game, 'defusal', 'defusal'),
  },
  spillway: {
    level: physics => layeredLevel(physics, spillwayLayout, spillwayCollision),
    round: game => createSpillwayMap(game, false, 'defusal'),
  },
  ruelle: {
    level: physics => layeredLevel(physics, ruelleLayout, ruelleCollision),
    round: game => ruelleMap(game, false, 'defusal'),
  },
  ferry: {
    level: physics => layeredLevel(physics, ferryLayout, ferryCollision),
    round: game => createFerryMap(game, 'defusal', 'defusal'),
  },
  beton: {
    level: physics => layeredLevel(physics, betonLayout, betonCollision),
    round: game => createBetonMap(game, 'defusal', 'defusal'),
  },
  'sugar-shack': {
    level: physics => layeredLevel(physics, sugarLayout, sugarCollision),
    round: game => createSugarMap(game, false, 'defusal'),
  },
};

// Each room owns its collision index, navigation, openings and plant targets.
export function createFrimasWorld(view, mapId = 'frontenac') {
  if (!MULTIPLAYER_MAPS.includes(mapId)) throw RangeError('Unsupported multiplayer map');
  let surface;
  const physics = addTrianglePhysics(createBoxPhysics(worlds[mapId], {
    groundSurfaceAt: (x,z) => surface?.(x,z) ?? 'concrete',
  }), 1.8);
  const scenario = defusal[mapId];
  const level = scenario.level(physics);
  surface = scenario.surface?.(physics);
  const map = scenario.round({ THREE: { Vector3 }, physics, level });
  const surfaces = createDefusalPlantSurfaces({ physics }, map, view);
  return { physics, map, ...level, surfaces };
}
