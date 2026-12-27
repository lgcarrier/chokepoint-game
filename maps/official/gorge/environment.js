import { basiliqueConfigure, basiliqueGround, createBasiliqueWeather } from '../../shared/basilique-environment.js';
import { isotopeRainCover } from '../../shared/isotope-storm.js';
import { waterfalls, waterline } from './river.js';

// Set the key and horizon before Chokepoint captures the reflection probe.
// With no hour selected, keep the reference's low afternoon light.
export function configure() {
  const climate = basiliqueConfigure({
    sun(key, sky) {
      key.dir.set(-.58, .54, .61).normalize();
      key.color.setHex(0xffebcc);
      key.intensity = 4.62;
      sky.zenith.setRGB(.079, .289, .59);
      sky.horizon.setRGB(1, .88, .72);
      sky.horizonAway.setRGB(.48, .72, .84);
      sky.fog.setHex(0xacc2c4);
    },
  });
  if (climate.weather === 'coastal-wind') climate.weather = 'clear';
  window.CZGorgeClimate = climate;
}

export function backdrop(G) {
  const root = G.level.root.getObjectByName('gorge-canyon');
  return {stub:false, root, skyline:root, update(){}};
}

export function ground(G) {
  return {...basiliqueGround(G), kind:'gorge'};
}

function ambience(storm, day) {
  const sources = [
    {id:'maritime-wind', synth:'wind', diffuse:true, position:[50,8,50], range:150, gain:storm ? .16 : .10},
    ...waterfalls.map(({x,y,z},i) => ({id:'falls-'+i, synth:'fountain',
      position:[x,(y+waterline)/2,z], range:38, gain:.26})),
    {id:'rapids', synth:'sea', position:[52,waterline+1,76], range:45, gain:.32},
    {id:'market-canvas', synth:'cloth', position:[49,6,44], range:22, gain:storm ? .12 : .065},
    {id:'nave-air', synth:'pipe', position:[64,13,13], range:17, gain:.04, eqProfile:'stone_vault'},
    {id:'dock-lines', synth:'rope_creak', position:[41,-3,89], range:17, gain:.085, triggered:true, interval:13.7},
  ];
  if (!storm) {
    sources.push({id:'riverbank', synth:day > .3 ? 'cicadas' : 'crickets', position:[29,4,59], range:42, gain:.055});
    if (day > .3) sources.push({id:'canopy-birds', synth:'bird', position:[72,12,37], range:43,
      gain:.10, triggered:true, interval:19.8});
  }
  return sources;
}

// The mesher bakes non-indexed triangles in world coordinates. Include the
// tile eaves and shop canopies which project beyond the solid building hull.
function shelters(layout, root, kit) {
  const faces = layout.slabs.map(s => s.top);
  const finishes = new Set([kit.terracotta, kit.marble, kit.shutter, kit.tileEdge, kit.ochre, kit.wood]);
  for (const part of root.children) {
    if (!part.isMesh || !finishes.has(part.material)) continue;
    const {position:p, normal:n} = part.geometry.attributes;
    const point = i => [p.getX(i), p.getY(i), p.getZ(i)];
    for (let i=0; i<p.count; i+=3) {
      if (n.getY(i) < .35) continue;
      const area = Math.abs((p.getX(i+1)-p.getX(i))*(p.getZ(i+2)-p.getZ(i))
        -(p.getX(i+2)-p.getX(i))*(p.getZ(i+1)-p.getZ(i))) / 2;
      if (area > .07) faces.push([point(i), point(i+1), point(i+2)]);
    }
  }
  return faces;
}

export function createEnvironment(G, layout, root, kit) {
  const T = G.THREE, climate = window.CZGorgeClimate;
  const storm = climate.weather === 'rainstorm', night = 1 - climate.daylight;
  // The same height chart masks the downpour, wet footsteps and specular
  // film, including the market bridge deck and church under their roofs.
  const cover = isotopeRainCover(T, {
    boxes:layout.boxes, rainFaces:shelters(layout,root,kit), ramps:[], glass:[],
  }, {size:512, origin:-8, span:128, bottom:-6, range:32});

  kit.windowLit.emissiveIntensity = .09 + .99 * night;
  kit.lantern.emissiveIntensity = .4 + 4.4 * night;
  kit.goldLight.emissiveIntensity = 1.4 + 7.6 * night;
  const lampSites = layout.lamps.map(([x,y,z]) => {
    const height = y - G.physics.groundHeight(x,z,y-.3);
    return {x,y:y-.18,z, color:0xffc783, power:T.MathUtils.clamp(height*height*.102, .85, 2.9)};
  });
  const weather = createBasiliqueWeather(G, root, layout, {lampSites, beaconSites:[]}, {
    id:'gorge', climate, cover, particles:() => null, fog:[45,160],
    ambience:ambience(storm,climate.daylight),
    gain:(_id,base,inside) => inside ? base*.34 : base,
  });
  for (const [i, lamp] of weather.lights.entries()) {
    lamp.name = 'gorge-lantern-' + i;
    lamp.distance = 12;
  }
  if (night > 0) root.add(new T.HemisphereLight(0xb6d3fa,0x8092ac,.42*night));
  G.mats.uniforms.wet.value = 0;
  return {
    weather, shedLights:weather.lights, ambientSources:weather.ambientSources, ambientGain:weather.ambientGain,
    spriteDaylightAt:weather.spriteDaylightAt, wetnessAt:weather.wetnessAt, groundWetnessAt:weather.groundWetnessAt,
    update:weather.update,
  };
}
