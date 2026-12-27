import {powerhouseCover} from './powerhouse.js';
import { basiliqueConfigure, basiliqueGround, createBasiliqueWeather } from '../../shared/basilique-environment.js';
import { isotopeRainCover } from '../../shared/isotope-storm.js';

// The host captures the reflection probe before constructing the level. Leave
// hour null for the authored morning so a replay preserves that distinction.
export function configure() {
  const climate = basiliqueConfigure({
    sun(key, sky) {
      key.dir.set(-.84, .61, .35).normalize();
      key.color.setHex(0xffe4b6);
      key.intensity = 5.68;
      sky.zenith.setRGB(.074, .294, .56);
      sky.horizon.setRGB(1.04, .87, .65);
      sky.horizonAway.setRGB(.47, .69, .83);
      sky.fog.setHex(0xb0c9d2);
    },
  });
  if (climate.weather === 'coastal-wind') climate.weather = 'clear';
  window.CZSpillwayClimate = climate;
}

export function backdrop(G) {
  // The landscape builds with the dam so it can share its material batches.
  const root = G.level.root.getObjectByName('spillway-canyon');
  return {stub:false, root, skyline:root, update(){}};
}

export function ground(G) {
  return {...basiliqueGround(G), kind:'spillway'};
}

// Water driven into the tailrace keeps the adjacent apron damp in clear air.
// Mask the upper decks and the covered gallery even where their XZ overlaps.
const impact = [43, -11, 66];
function sprayAt(T, x, y, z) {
  const distance = Math.hypot((x-impact[0])/20, (z-impact[2])/54);
  return .76 * (1-T.MathUtils.smoothstep(distance, .35, 1.18)) * (1-T.MathUtils.smoothstep(y, -1.6, 0));
}

// The industrial shaders replace Three's roughnessmap_fragment, the normal
// insertion point for the shared rain pass. Apply the film after their dry
// roughness floors, preserving the original textures, relief and cache keys.
function wetIndustrialSurfaces(T, root, cover, storm) {
  const seen = new Set();
  root.traverse(({material}) => {
    if (!material?.userData?.sl || material.transparent || seen.has(material) ||
        !Object.hasOwn(material.defines, 'SL_FX') || Object.hasOwn(material.defines, 'SL_TRIPLANAR')) return;
    seen.add(material);
    const compile = material.onBeforeCompile.bind(material), key = material.customProgramCacheKey();
    material.customProgramCacheKey = () => key + '|spillway-film';
    material.onBeforeCompile = (shader, renderer) => {
      compile(shader, renderer);
      shader.uniforms.spillwayRoof = {value:cover.texture};
      shader.uniforms.spillwayBounds = {value:cover.bounds};
      shader.uniforms.spillwayImpact = {value:new T.Vector2(impact[0], impact[2])};
      shader.uniforms.spillwayRain = {value:storm ? .94 : 0};
      shader.fragmentShader = `
        uniform sampler2D spillwayRoof;
        uniform vec4 spillwayBounds;
        uniform vec2 spillwayImpact;
        uniform float spillwayRain;
      ` + shader.fragmentShader.replace('#include <lights_physical_fragment>', `
        vec2 swUV = (vSlPos.xz-spillwayBounds.x)/spillwayBounds.y;
        float swTop = spillwayBounds.z + texture2D(spillwayRoof, swUV).r*spillwayBounds.w;
        float swDistance = length((vSlPos.xz-spillwayImpact)/vec2(20.,54.));
        float swSpray = .76*(1.-smoothstep(.35,1.18,swDistance))*(1.-smoothstep(-1.6,0.,vSlPos.y));
        float swWater = max(spillwayRain,swSpray)*smoothstep(-.42,-.24,vSlPos.y-swTop);
        float swFilm = swWater*mix(.09,1.,slUp)*(.58+.42*smoothstep(.25,.72,slMac));
        diffuseColor.rgb *= 1.-.24*swFilm;
        roughnessFactor = mix(roughnessFactor, min(roughnessFactor,.135+.15*slORM.g), swFilm);
        #include <lights_physical_fragment>
      `);
    };
    material.needsUpdate = true;
  });
}

function ambience(layout, storm) {
  // Keep the sound origins just above the collision hulls, so each machine
  // doesn't muffle its own motor before the first free-space ray.
  const above = ({x,y,z,h}) => [x,y+h+.08,z];
  const motor = kind => above(layout.props.find(p => p.kind === kind));
  return [
    {id:'maritime-wind', synth:storm?'alpine_blizzard':'wind', diffuse:true, position:[50,8,50], range:152, gain:storm?.14:.10},
    {id:'spillway-gates', synth:'fountain', position:[43,9,29.5], range:54, gain:.27},
    {id:'tailrace', synth:'sea', position:impact, range:59, gain:.31},
    {id:'substation', synth:'hum', position:motor('transformer'), range:28, gain:.12},
    {id:'turbine', synth:'pipe', position:motor('turbine'), range:31, gain:.105, eqProfile:'stone_vault'},
    {id:'penstock', synth:'fan', position:motor('pipe'), range:23, gain:.085, eqProfile:'stone_vault'},
  ];
}

export function createEnvironment(G, layout, root) {
  const T = G.THREE, climate = window.CZSpillwayClimate, storm = climate.weather === 'rainstorm';
  // The shared rain sampler tests the highest solid surface in each column.
  // Rasterize the actual sloping slabs, including the east stair tunnel roof.
  // A 34 m height span keeps the combined 8-bit rounding and half-texel
  // grade error below the 24 cm wetness tolerance on the 80% west ramp.
  const cover = isotopeRainCover(T, {
    boxes:layout.boxes, rainFaces:[...layout.slabs.map(s => s.top),...powerhouseCover()], ramps:[], glass:[],
  }, {size:512, origin:-9, span:128, bottom:-12, range:34});
  const lampSites = layout.lamps.map(([x,y,z]) => {
    const height = y-G.physics.groundHeight(x,z,y-.3);
    const turbine=y===7.48, gallery=y===2.9;
    const color=turbine?0xffd191:gallery?0xffda94:0xffe9c9;
    return {x,y:y-.18,z,color,power:T.MathUtils.clamp(height*height*.104,1,turbine?6.6:4.2)};
  });
  const weather = createBasiliqueWeather(G, root, layout, {lampSites, beaconSites:[]}, {
    id:'spillway', climate, cover, fog:[65,220], particles:() => null,
    ambience:ambience(layout,storm),
    gain(id, base, inside) {
      const machinery = id === 'turbine' || id === 'penstock';
      return base * (inside === machinery ? 1 : .28);
    },
  });
  for (const [i, lamp] of weather.lights.entries()) {
    lamp.name = 'spillway-worklight-' + i;
    lamp.distance = 14;
  }
  // The gallery lights have no shadow maps. Fade through the thickness of
  // the bridge slab so they don't light the van and parapets from below.
  // Contact shadows stay small enough to read the wall returns and rail feet.
  Object.assign(G.render.tune,{aoRadius:.77,aoIntensity:1.62,aoStrength:.96,
    lookSat:1.075,agxMix:.19,grain:.0021});
  if(climate.hour==null&&!storm)G.scene.environmentIntensity=.62;
  G.render.sun.shadow.intensity=1;
  const update = weather.update;
  weather.update = dt => {
    update(dt);
    const belowDeck = 1 - T.MathUtils.smoothstep(G.camera.position.y, 3.3, 4);
    for (const lamp of weather.lights) {
      const {x,y,z} = lamp.position;
      if (x >= 32 && x < 68 && z >= 47 && z <= 56 && y < 3.3) lamp.intensity *= belowDeck;
    }
  };
  weather.update(0);
  if (climate.daylight < 1) root.add(new T.HemisphereLight(0xc7dcff,0x8298ac,.39*(1-climate.daylight)));

  // Disable the harbour's blanket wetness. The shared weather handles rain
  // on ordinary materials, the physical deck shader also gets dam spray.
  G.mats.uniforms.wet.value = 0;
  wetIndustrialSurfaces(T, root, cover, storm);
  const rainAt = weather.groundWetnessAt;
  weather.groundWetnessAt = (x,z) => {
    if (storm) return rainAt(x,z);
    const y = G.physics.groundHeight(x,z,(G.player?.pos.y ?? 0)+.48);
    return y+.24 < cover.heightAt(x,z) ? 0 : sprayAt(T,x,y,z);
  };
  return {
    weather, shedLights:weather.lights, ambientSources:weather.ambientSources, ambientGain:weather.ambientGain,
    spriteDaylightAt:weather.spriteDaylightAt, wetnessAt:weather.wetnessAt, groundWetnessAt:weather.groundWetnessAt,
    update:weather.update,
  };
}
