import { worlds } from '../../maps/official/worlds.js';
import { Vector3 } from '../../vendor/three/three.module.min.js';
import { MULTIPLAYER_MAPS, supportsMultiplayerMission } from './multiplayer-maps.js';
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
import { createBasiliqueLayout, addBasiliqueCollision } from '../../maps/shared/basilique-layout.js';
import { yokochoLayout } from '../../maps/official/yokocho/layout.js';
import { yokochoMap } from '../../maps/official/yokocho/gameplay.js';
import { createLayout as calderaLayout, addCollision as calderaCollision } from '../../maps/official/caldera/layout.js';
import { roundMap as createCalderaMap } from '../../maps/official/caldera/gameplay.js';
import { createLayout as auroraLayout, addCollision as auroraCollision } from '../../maps/official/aurora/layout.js';
import { roundMap as createAuroraMap } from '../../maps/official/aurora/gameplay.js';
import { createLayout as monsoonLayout, addCollision as monsoonCollision, rainCover as monsoonCover } from '../../maps/official/monsoon/layout.js';
import { roundMap as createMonsoonMap } from '../../maps/official/monsoon/gameplay.js';
import { createLayout as medinaLayout, addCollision as medinaCollision } from '../../maps/official/medina/layout.js';
import { roundMap as createMedinaMap } from '../../maps/official/medina/gameplay.js';
import { createBasiliqueRoundMap } from '../../maps/official/basilique/basilique-round-map.js';
import { createBastionLayout, addBastionCollision } from '../../maps/official/bastion/bastion-layout.js';
import { createBastionRoundMap } from '../../maps/official/bastion/bastion-round-map.js';
import { createCanopyLayout, addCanopyCollision } from '../../maps/official/canopy/canopy-layout.js';
import { createCanopyRoundMap, createCanopyHostageBots } from '../../maps/official/canopy/canopy-round-map.js';
import { createChasmLayout, addChasmCollision } from '../../maps/official/chasm/chasm-layout.js';
import { createChasmRoundMap } from '../../maps/official/chasm/chasm-round-map.js';
import { createCloisterLayout, addCloisterCollision } from '../../maps/official/cloister/cloister-layout.js';
import { createCloisterRoundMap } from '../../maps/official/cloister/cloister-round-map.js';
import { createDrydockLayout, addDrydockCollision } from '../../maps/official/dry-dock/drydock-brushes.js';
import { createDrydockRoundMap } from '../../maps/official/dry-dock/drydock-round-map.js';
import { createKowloonLayout } from '../../maps/official/kowloon/kowloon-layout.js';
import { createKowloonRoundMap } from '../../maps/official/kowloon/kowloon-round-map.js';
import { createMarqueeLayout, addMarqueeCollision } from '../../maps/official/marquee/marquee-layout.js';
import { createMarqueeRoundMap } from '../../maps/official/marquee/marquee-round-map.js';
import { createRig09Layout } from '../../maps/official/rig09/rig09-layout.js';
import { createRig09RoundMap } from '../../maps/official/rig09/rig09-round-map.js';
import { createSandstoneLayout, addSandstoneCollision } from '../../maps/official/sandstone/sandstone-layout.js';
import { createSandstoneRoundMap } from '../../maps/official/sandstone/sandstone-round-map.js';
import { createTarmacLayout } from '../../maps/official/tarmac/tarmac-layout.js';
import { createTarmacRoundMap } from '../../maps/official/tarmac/tarmac-round-map.js';
import { createWhiteoutLayout, addWhiteoutCollision } from '../../maps/official/whiteout/whiteout-layout.js';
import { createWhiteoutRoundMap } from '../../maps/official/whiteout/whiteout-round-map.js';
import { layeredLevel } from './layered-level.js';
import { interactiveScenarios } from './interactive-worlds.js';
import { addTrianglePhysics } from '../physics.js';
import { createBoxPhysics } from './collision.js';
import { createDefusalPlantSurfaces } from './defusal.js';

// Use the same layout, collision and objective builders as solo, without
// constructing the renderer or reading a browser's selected solo mission.
function layeredScenario(layout, collision, round, rescueBots) {
  return { level: physics => layeredLevel(physics, layout, collision), round, rescueBots };
}

const scenarios = {
  ...interactiveScenarios,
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
  caldera: {
    level: physics => layeredLevel(physics, calderaLayout, calderaCollision),
    round: (game, variant) => createCalderaMap(game, variant === 'hostage', variant),
  },
  aurora: {
    level: physics => layeredLevel(physics, auroraLayout, auroraCollision),
    round: (game, variant) => createAuroraMap(game, variant === 'hostage', variant),
  },
  monsoon: {
    level(physics) {
      const level = layeredLevel(physics, monsoonLayout, monsoonCollision);
      const cover = monsoonCover(level.layout);
      level.wetnessAt = p => p.y + .18 < cover.heightAt(p.x, p.z) ? 0 : 1;
      return level;
    },
    round: (game, variant) => createMonsoonMap(game, variant === 'hostage', variant),
  },
  medina: {
    level: physics => layeredLevel(physics, medinaLayout, medinaCollision),
    round: (game, variant) => createMedinaMap(game, variant === 'hostage', variant),
  },
  basilique: layeredScenario(createBasiliqueLayout, addBasiliqueCollision, createBasiliqueRoundMap),
  bastion: layeredScenario(createBastionLayout, addBastionCollision, createBastionRoundMap),
  canopy: layeredScenario(createCanopyLayout, addCanopyCollision, createCanopyRoundMap, createCanopyHostageBots),
  chasm: layeredScenario(createChasmLayout, addChasmCollision, createChasmRoundMap),
  cloister: layeredScenario(createCloisterLayout, addCloisterCollision, createCloisterRoundMap),
  'dry-dock': layeredScenario(createDrydockLayout,
    (world, layout) => addDrydockCollision(world, layout, { openPanes:true }), createDrydockRoundMap),
  kowloon: layeredScenario(createKowloonLayout, (world, layout) => addBasiliqueCollision(world, layout, 'kowloon-guard'), createKowloonRoundMap),
  marquee: layeredScenario(createMarqueeLayout, addMarqueeCollision, createMarqueeRoundMap),
  rig09: layeredScenario(createRig09Layout, (world, layout) => addBasiliqueCollision(world, layout, 'rig09-guard'), createRig09RoundMap),
  sandstone: layeredScenario(createSandstoneLayout, addSandstoneCollision, createSandstoneRoundMap),
  tarmac: layeredScenario(createTarmacLayout, (world, layout) => addBasiliqueCollision(world, layout, 'tarmac-guard'), createTarmacRoundMap),
  whiteout: layeredScenario(createWhiteoutLayout, addWhiteoutCollision, createWhiteoutRoundMap),
};

// Each room owns its collision index, navigation, openings and plant targets.
export function createFrimasWorld(view, mapId = 'frontenac', variant = 'defusal') {
  if (!MULTIPLAYER_MAPS.includes(mapId)) throw RangeError('Unsupported multiplayer map');
  if (!supportsMultiplayerMission(mapId, variant)) throw RangeError('Unsupported multiplayer variant for '+mapId);
  let surface;
  const physics = addTrianglePhysics(createBoxPhysics(worlds[mapId], {
    groundSurfaceAt: (x,z) => surface?.(x,z) ?? 'concrete',
  }), 1.8);
  const scenario = scenarios[mapId];
  const level = scenario.level(physics);
  surface = scenario.surface?.(physics);
  const map = scenario.round({ THREE: { Vector3 }, physics, level, missionVariant:variant }, variant);
  if (variant === 'hostage') {
    if (!map.hostages?.length || !map.rescueZones?.length || !map.rescueGoal)
      throw RangeError('Unsupported multiplayer variant for '+mapId);
    return { physics, map, ...level, rescueBots:scenario.rescueBots };
  }
  const surfaces = createDefusalPlantSurfaces({ physics }, map, view);
  return { physics, map, ...level, surfaces };
}
