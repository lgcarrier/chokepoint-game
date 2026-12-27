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
import { addTrianglePhysics } from '../physics.js';
import { createBoxPhysics } from './collision.js';
import { createDefusalPlantSurfaces } from './defusal.js';

// Use the same layout, collision and objective builders as solo, without
// constructing the renderer or reading a browser's selected solo mission.
function layeredLevel(physics, buildLayout, addCollision) {
  const layout = buildLayout();
  addCollision(physics, layout);
  return { layout, crates: layout.crates };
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
    level(physics) {
      const layout = stationLayout();
      return { layout, ...stationCollision(physics, layout) };
    },
    round: game => createStationMap(game, 'defusal', 'defusal'),
  },
  spillway: {
    level: physics => layeredLevel(physics, spillwayLayout, spillwayCollision),
    round: game => createSpillwayMap(game, false, 'defusal'),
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
