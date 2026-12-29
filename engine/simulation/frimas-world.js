import { worlds } from '../../maps/official/worlds.js';
import { Vector3 } from '../../vendor/three/three.module.min.js';
import { MULTIPLAYER_MAPS, MULTIPLAYER_VARIANTS } from './multiplayer-maps.js';
import { createFrontenacCollision, createFrontenacGroundSurface, createFrontenacRoundMap } from '../../maps/official/frontenac/frontenac-gameplay.js';
import { createLayout as gorgeLayout, addCollision as gorgeCollision } from '../../maps/official/gorge/layout.js';
import { gorgeBots, roundMap as createGorgeMap } from '../../maps/official/gorge/gameplay.js';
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
import { abyssLayout, abyssCollision } from '../../maps/official/abyss/layout.js';
import { abyssMap, abyssBots } from '../../maps/official/abyss/gameplay.js';
import { addBasiliqueCollision } from '../../maps/shared/basilique-layout.js';
import { yokochoLayout } from '../../maps/official/yokocho/layout.js';
import { yokochoMap } from '../../maps/official/yokocho/gameplay.js';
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

const scenarios = {
  frontenac: {
    level: createFrontenacCollision,
    surface: createFrontenacGroundSurface,
    round: (game, variant) => createFrontenacRoundMap(game, variant, variant),
  },
  gorge: {
    level: physics => layeredLevel(physics, gorgeLayout, gorgeCollision),
    round: (game, variant) => createGorgeMap(game, variant === 'hostage', variant),
    rescueBots: gorgeBots,
  },
  line42: {
    level: physics => layeredLevel(physics, stationLayout, stationCollision),
    round: (game, variant) => createStationMap(game, variant, variant),
  },
  spillway: {
    level: physics => layeredLevel(physics, spillwayLayout, spillwayCollision),
    round: (game, variant) => createSpillwayMap(game, variant === 'hostage', variant),
  },
  ruelle: {
    level: physics => layeredLevel(physics, ruelleLayout, ruelleCollision),
    round: (game, variant) => ruelleMap(game, variant === 'hostage', variant),
  },
  ferry: {
    level: physics => layeredLevel(physics, ferryLayout, ferryCollision),
    round: (game, variant) => createFerryMap(game, variant, variant),
  },
  beton: {
    level: physics => layeredLevel(physics, betonLayout, betonCollision),
    round: (game, variant) => createBetonMap(game, variant, variant),
  },
  'sugar-shack': {
    level: physics => layeredLevel(physics, sugarLayout, sugarCollision),
    round: (game, variant) => createSugarMap(game, variant === 'hostage', variant),
  },
  abyss: {
    level: physics => layeredLevel(physics, abyssLayout, abyssCollision),
    round: (game, variant) => abyssMap(game, variant, variant),
    rescueBots: abyssBots,
  },
  yokocho: {
    level: physics => layeredLevel(physics, yokochoLayout,
      (world, layout) => addBasiliqueCollision(world, layout, 'yokocho-guard')),
    round: (game, variant) => yokochoMap(game, variant === 'hostage', variant),
  },
};

// Each room owns its collision index, navigation, openings and plant targets.
export function createFrimasWorld(view, mapId = 'frontenac', variant = 'defusal') {
  if (!MULTIPLAYER_MAPS.includes(mapId)) throw RangeError('Unsupported multiplayer map');
  if (!MULTIPLAYER_VARIANTS.includes(variant)) throw RangeError('Unsupported multiplayer variant');
  let surface;
  const physics = addTrianglePhysics(createBoxPhysics(worlds[mapId], {
    groundSurfaceAt: (x,z) => surface?.(x,z) ?? 'concrete',
  }), 1.8);
  const scenario = scenarios[mapId];
  const level = scenario.level(physics);
  surface = scenario.surface?.(physics);
  const map = scenario.round({ THREE: { Vector3 }, physics, level }, variant);
  if (variant === 'hostage') {
    if (!map.hostages?.length || !map.rescueZones?.length || !map.rescueGoal)
      throw RangeError('Unsupported multiplayer variant for '+mapId);
    return { physics, map, ...level, rescueBots:scenario.rescueBots };
  }
  const surfaces = createDefusalPlantSurfaces({ physics }, map, view);
  return { physics, map, ...level, surfaces };
}
