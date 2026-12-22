import { createWindblownStorm, stormSurfaceCover } from '../../shared/chasm-storm.js';

// sky brushes belong to collision but do not shelter the street from sand.
// The exposed height includes the visible undersides of vaults whose tops are sky.
function createDesertStorm(G, map, sandLight) {
  const {min, max} = map.bounds;
  const halfX = (max[0] - min[0]) / 2, halfZ = (max[2] - min[2]) / 2;
  const margin = 8, origin = Math.floor(Math.min(min[0], min[2]) - margin);
  const floor = Math.floor(min[1]) - 3;
  const bounds = {origin, span:Math.ceil(Math.max(max[0], max[2]) + margin) - origin,
    floor, heightRange:Math.ceil(max[1]) + 4 - floor, low:floor, layers:32, blendAir:true};
  const loose = {sediment_sand:1, sediment_road:.66, sediment_stone:.38, sediment_plaster:.20};
  const cover = stormSurfaceCover(G.THREE, bounds, map.rasterizeCover || ((_raster, triangle) => {
    for (const surface of map.surfaces) {
      if (surface.classname !== 'worldspawn' && surface.classname !== 'func_wall') continue;
      const {positions, normals, material} = surface;
      for (let i = 0; i < positions.length; i += 9) {
        const ny = normals[i + 1];
        if (Math.abs(ny) < .05) continue;
        triangle(positions.slice(i, i + 3), positions.slice(i + 3, i + 6), positions.slice(i + 6, i + 9),
          ny > .5 ? loose[material] || 0 : 0);
      }
    }
  }));
  return createWindblownStorm(G, cover, {
    centerX:min[0] + halfX, centerZ:min[2] + halfZ, halfX, halfZ, climate:'sand', particleLight:sandLight
  });
}

export { createDesertStorm };
