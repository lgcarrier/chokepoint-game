import { Mn, Pr, Ug, en, skySource } from '../../../engine/world.js';
import { configureDesertDaylight, tuneDesertDaylight } from '../../shared/desert-daylight.js';
import { chasmBackdrop } from '../../shared/chasm-environment.js';
import { createWindblownStorm, stormSurfaceCover } from '../../shared/chasm-storm.js';

// The hour and weather are fixed match settings. Set the sky before the host
// bakes its reflection probe so ice, fuselage panels and the horizon agree.
function whiteoutConfigure() {
  const query = new URLSearchParams(location.search);
  const rawHour = query.get('hour');
  const hour = typeof rawHour === 'string' && /^(?:[01]?\d|2[0-3])$/.test(rawHour) ? Number(rawHour) : null;
  const storm = query.get('layer') === 'snowstorm';
  Mn.dir.set(-.55,.58,.60).normalize();
  Mn.color.setRGB(1,.908,.771);
  Mn.intensity = 3.48;
  en.zenith.setRGB(.104,.237,.476);
  en.horizon.setRGB(.67,.81,.93);
  en.horizonAway.setRGB(.46,.65,.82);
  en.fog.setRGB(.64,.75,.84);
  for (const preset of Object.values(Pr)) preset.rain = 0;
  configureDesertDaylight(String(hour ?? 12));
  const daylight = window.CZDesertDaylight;
  // Compress the shared diurnal arc to Whiteout's lower arctic meridian.
  const arcticElevation = (.58 / Math.hypot(.55,.60)) / (.91 / .42);
  Mn.dir.y *= arcticElevation;
  Mn.dir.normalize();
  daylight.direction = Mn.dir.toArray();
  const moon = daylight.body === 'moon';
  const lightTint = daylight.sandLight.map((c,i) => c * (moon ? [1.09,1.02,.86][i] : 1));
  window.CZWhiteoutClimate = {hour, weather:storm?'snowstorm':'clear',
    daylight:daylight.daylight, body:daylight.body, lightTint};
  if (storm) Mn.intensity *= .78;
  skySource.fragment = `precision highp float;
    varying vec3 vDir;
    uniform float uEnv,uChasmGust;
    uniform vec2 uChasmDrift;
    uniform vec3 uSunDir,uZen,uHor,uHorAway,uSunCol;
    ${Ug}
    void main() {
      vec3 d = normalize(vDir);
      float h = max(0., d.y);
      float bearing = dot(normalize(d.xz + vec2(.0001)),normalize(uSunDir.xz))*.5+.5;
      float alignment = max(0.,dot(uSunDir,d));
      vec3 horizon = mix(uHorAway,uHor,bearing*bearing);
      vec3 sky = mix(horizon,uZen,pow(smoothstep(-.03,.86,h),.49));
      vec2 p = d.xz / (.13+h);
      float deck = fbm3(p*1.42 + vec2(4.1,11.7) - uChasmDrift*.36);
      float grain = fbm3(p*vec2(2.6,5.3) + deck*1.9 - uChasmDrift*1.55);
      float bank = smoothstep(.33,.73,deck*.66+grain*.34);
      float cloud = ${storm?'(.68+.27*bank+.05*uChasmGust)':'(.70*bank*bank)'};
      vec3 vapour = mix(horizon*.88,uZen*.29 + horizon*.75,bank);
      sky = mix(sky,vapour,cloud*smoothstep(-.12,.19,d.y));
      float disc = smoothstep(${moon?'.99989,.99992':'.99991,.99995'},alignment);
      sky += uSunCol * (1.-cloud*.94) *
        (${moon?'.06':'0.17'}*pow(alignment,48.) + disc*(1.-uEnv)*${moon?'1.9':'4.2'});
      sky = mix(sky,uHorAway*.74,smoothstep(-.03,.48,-d.y));
      gl_FragColor = vec4(sky,1.);
    }`;
}

function whiteoutBackdrop(G) {
  const backdrop = chasmBackdrop(G);
  backdrop.root.name = 'whiteout-mountain-ranges';
  for (const peak of backdrop.root.children) peak.material.color.setRGB(...window.CZWhiteoutClimate.lightTint);
  return backdrop;
}

function whiteoutLighting(G, root, climate) {
  const day = climate.daylight;
  Object.assign(G.render.tune, {volSigma:.0009, volFarHaze:.132, volInteriorDustDensity:.06,
    aoRadius:.63, aoIntensity:1.14, aoStrength:.87, grain:.002, ca:.0001,
    bloom:.033, vignette:.055, lookSat:1.11, agxMix:.14});
  tuneDesertDaylight(G.render.tune,climate);
  G.render.tune.flare *= .40;
  G.scene.environmentIntensity = .42+.48*day;
  G.render.sun.shadow.intensity = .72;
  G.render.sun.shadow.normalBias = .045;
  G.render.sun.shadow.bias = -.00025;
  G.render.post.wet = G.mats.uniforms.wet.value = 0;
  const fill = new G.THREE.HemisphereLight(0xeaf3ff,0xb4cfe9,.27+.56*day);
  if (climate.body === 'moon') fill.color.setHex(0x809fcc);
  root.add(fill);
}

function whiteoutStorm(G, layout, climate) {
  if (climate.weather !== 'snowstorm') return null;
  const cover = stormSurfaceCover(G.THREE, {
    origin:-14, span:128, floor:-18, heightRange:60, low:-10, layers:36, blendAir:true
  }, (raster, triangle) => {
    for (const {points,normal,surface} of layout.faces) {
      if (!surface || normal[1]<=0) continue;
      const powder = surface === 'wood' ? .31 : surface === 'ice' ? .58 : .94;
      for (let j=2;j<points.length;j++) triangle(points[0],points[j-1],points[j],powder);
    }
    for (const {min,max} of layout.boxes)
      raster(min[0],min[2],max[0],max[2],.32,()=>max[1]);
  });
  return createWindblownStorm(G,cover,{climate:'whiteout',particleLight:climate.lightTint});
}

export { whiteoutBackdrop, whiteoutConfigure, whiteoutLighting, whiteoutStorm };
