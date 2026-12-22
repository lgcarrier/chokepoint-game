import { drydockConfigure, drydockDesertRidges } from '../../shared/drydock-environment.js';
import { Mn, en } from '../../../engine/world.js';
import { installDesertWeather } from './desert-weather.js';

// Use the Dry Dock dune field and dry ground with a morning key over the fort.
function sandstoneConfigure() {
  drydockConfigure();
  Mn.dir.set(-.58, .64, .50).normalize();
  Mn.color.setRGB(1, .86, .64);
  en.zenith.setRGB(.20, .37, .58);
  en.horizon.setRGB(.90, .75, .53);
  en.horizonAway.setRGB(.67, .70, .70);
  en.fog.setRGB(.78, .66, .49);
}

function sandstoneBackdrop(G) {
  const T = G.THREE, root = new T.Group();
  root.name = 'sandstone-horizon';
  root.add(drydockDesertRidges(T));
  G.scene.add(root);
  return {stub:false, root, skyline:root, boat:null, crane:null, ship:null, gulls:null, update() {}};
}

function sandstoneWeatherMap(layout) {
  return {
    bounds: {min:[0, -4.5, 0], max:[100, 16, 100]},
    rasterizeCover(raster, triangle) {
      const loose = {sand:1, lowerSand:.80, paving:.26, vaultStone:.14};
      for (const {min, max, material} of layout.boxes) {
        raster(min[0], min[2], max[0], max[2], loose[material] || 0, () => max[1]);
      }
      // Sample the sloping vault itself. At either mouth, its centre and its
      // haunches shed sand at different heights above the rising floor.
      for (const {points, normal, material} of layout.faces) {
        if (normal[1] <= .02) continue;
        for (let i = 2; i < points.length; i++) {
          triangle(points[0], points[i-1], points[i], loose[material] || 0);
        }
      }
    }
  };
}

function installSandstoneWeather(G, level) {
  level.ambientGain = (id, gain) => {
    // The shared storm controller takes ownership of this same wind loop
    // when the selected layer has moving gusts.
    if (id !== 'desert-gust') return gain;
    const {x,y,z} = G.camera.position;
    const sheltered = level.layout.shelters.some(({min,max}) =>
      x >= min[0] && x <= max[0] && z >= min[2] && z <= max[2] && y >= min[1] && y <= max[1]);
    return sheltered ? gain*.30 : gain;
  };
  return installDesertWeather(G, level, sandstoneWeatherMap(level.layout));
}

export { installSandstoneWeather, sandstoneBackdrop, sandstoneConfigure };
