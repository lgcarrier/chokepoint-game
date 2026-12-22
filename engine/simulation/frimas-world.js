import { worlds } from '../../maps/official/worlds.js';
import { createFrontenacCollision, createFrontenacGroundSurface, createFrontenacRoundMap } from '../../maps/official/frontenac/frontenac-gameplay.js';
import { addTrianglePhysics } from '../physics.js';
import { createBoxPhysics } from './collision.js';
import { createDefusalPlantSurfaces } from './defusal.js';

// Exactly the official frontenac/defusal variant. A world owns every mutable
// collision index, path cache, opening and planting approach for one match.
export function createFrimasWorld(view) {
  let surface;
  const physics = addTrianglePhysics(createBoxPhysics(worlds.frontenac, {
    groundSurfaceAt: (x,z) => surface?.(x,z) ?? 'concrete',
  }), 1.8);
  const level = createFrontenacCollision(physics);
  surface = createFrontenacGroundSurface(physics);
  const map = createFrontenacRoundMap({ physics, level }, 'defusal', 'defusal');
  const surfaces = createDefusalPlantSurfaces({ physics }, map, view);
  return { physics, map, ...level, surfaces };
}
