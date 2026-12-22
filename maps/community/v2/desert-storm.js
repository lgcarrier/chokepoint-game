import {installDesertWeather} from '../../official/sandstone/desert-weather.js';

// The shelter mesh is independent of the visual detail level. Wind, sound,
// the particles and bot vision all use the same local exposure field.
export function installDesertStorm(G,level,terrain){
  const map={
    bounds:terrain.bounds,
    rasterizeCover(_raster,triangle){
      for(const {positions:p,loose} of terrain.cover){
        for(let i=0;i<p.length;i+=9)
          triangle(p.slice(i,i+3),p.slice(i+3,i+6),p.slice(i+6,i+9),loose);
      }
    }
  };
  installDesertWeather(G,level,map);
  if(level.desertStorm){
    // Package audio takes precedence over the catalog's default emitters.
    level.packageAudio={emitters:[...terrain.audio,...level.ambientSources]};
  }
  return level;
}
