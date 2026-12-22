import { tuneDesertDaylight } from '../../shared/desert-daylight.js';
import { createDesertStorm } from './desert-storm.js';

// Desert maps use the same weather at a given world position, including
// a spectator looking out of a tunnel. Only the camera samples the sky and mix.
function installDesertWeather(G, level, map) {
  const daylight = window.CZDesertDaylight;
  if (daylight) {
    tuneDesertDaylight(G.render.tune, daylight);
    // Illustrated actors and first-person gear bypass scene lighting. Sample the
    // same fixed daylight and the service lights near the sprite's world position.
    level.spriteDaylightAt = position => {
      let local = daylight.daylight;
      for (const lamp of level.shedLights || []) {
        if (!lamp.visible || lamp.intensity <= 0) continue;
        const reach = Math.min(8, lamp.distance);
        if (reach > 0) local = Math.max(local, 1 - lamp.position.distanceToSquared(position) / (reach * reach));
      }
      return .23 + .77 * local;
    };
  }
  if (G.params.layer !== 'sandstorm') return level;
  const storm = createDesertStorm(G, map, daylight?.sandLight);
  const {min, max} = map.bounds;
  const center = min.map((v, axis) => (v + max[axis]) / 2);
  const radius = Math.hypot(max[0] - min[0], max[2] - min[2]);
  const sky = G.scene.getObjectByName('sky').material.uniforms;
  const skyKeys = ['uZen', 'uHor', 'uHorAway', 'uSunCol'];
  const fairSky = skyKeys.map(key => sky[key].value.clone());
  const ochre = new G.THREE.Color(.74, .53, .30);
  if (daylight) ochre.multiply(new G.THREE.Color(...daylight.sandLight));
  const updateLevel = level.update.bind(level);
  const ambientGain = level.ambientGain?.bind(level);
  function update(dt) {
    storm.update(dt);
    updateLevel(dt);
    const {x, z} = G.camera.position;
    const intensity = storm.intensityAt(x, z);
    const veil = .10 + .83 * intensity;
    for (let i = 0; i < 3; i++) sky[skyKeys[i]].value.copy(fairSky[i]).lerp(ochre, veil);
    sky.uSunCol.value.copy(fairSky[3]).multiplyScalar(1 - .94 * intensity);
  }
  function release(event) {
    if (event.persisted) return;
    window.removeEventListener('pagehide', release);
    storm.dispose();
  }
  window.addEventListener('pagehide', release);
  Object.assign(level, {
    desertStorm:storm, drawWeather:storm.draw, obscuresSight:storm.obscuresSight,
    windAcousticsAt:storm.windAcousticsAt, update,
    ambientSources:[...(level.ambientSources || []), {id:'desert-gust', synth:'wind', variant:'sand_wind', diffuse:true,
      position:center, range:radius, gain:.32}],
    ambientGain(id, base) {
      if (id !== 'desert-gust') return ambientGain?.(id, base) ?? base;
      const {x, y, z} = G.camera.position;
      return base * storm.windAcousticsAt(x, y, z).gain;
    }
  });
  update(0);
  return level;
}

export { installDesertWeather };
