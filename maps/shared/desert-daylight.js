import { Mn, en, skySource } from '../../engine/world.js';

// The map's authored light defines its midday meridian. Rotate the key around
// it in local map time; the selected hour stays fixed throughout the match.
function configureDesertDaylight(rawHour) {
  if (typeof rawHour !== 'string' || !/^(?:[01]?\d|2[0-3])$/.test(rawHour)) return;
  const hour = Number(rawHour);
  const phase = (hour - 12) * Math.PI / 12;
  const solarHeight = .82 * Math.cos(phase) + .09;
  const moon = solarHeight < 0;
  const meridian = Math.atan2(Mn.dir.z, Mn.dir.x);
  const east = -Math.sin(phase);
  const south = .55 * Math.cos(phase) - .13;
  const sign = moon ? -1 : 1;
  Mn.dir.set(sign * (south * Math.cos(meridian) - east * Math.sin(meridian)),
    Math.max(.045, Math.abs(solarHeight)),
    sign * (south * Math.sin(meridian) + east * Math.cos(meridian))).normalize();

  const smooth = (low, high, v) => {
    const t = Math.max(0, Math.min(1, (v-low)/(high-low)));
    return t*t*(3-2*t);
  };
  const twilight = smooth(-.23, .075, solarHeight);
  const daylight = smooth(.06, .62, solarHeight);
  const blend = (a,b,t) => a + (b-a)*t;
  function color(night, lowSun, day) {
    return night.map((n,i) => blend(blend(n, lowSun[i], twilight), day[i], daylight));
  }
  function skyColor(key, night, lowSun) {
    en[key].setRGB(...color(night, lowSun, en[key].toArray()));
  }
  skyColor('zenith', [.009,.019,.047], [.105,.175,.31]);
  skyColor('horizon', [.05,.078,.13], [.92,.37,.145]);
  skyColor('horizonAway', [.032,.053,.097], [.26,.235,.31]);
  skyColor('fog', [.035,.056,.093], [.52,.33,.235]);
  Mn.color.setRGB(...color([.48,.66,1.0], [1,.46,.19], Mn.color.toArray()));
  Mn.intensity = blend(blend(.57, 2.15, twilight), Mn.intensity, daylight);
  const profile = {hour, body:moon?'moon':'sun', direction:Mn.dir.toArray(), daylight,
    sandLight:color([.085,.16,.34], [.94,.50,.27], [1,1,1])};
  window.CZDesertDaylight = profile;
  if (!moon) {
    // Retain each map's authored solar disk, horizon and remaster cloud field.
    // The remaster uses this factor to fade its sunlit sediment and cloud highlights.
    skySource.fragment = '#define DESERT_DAYLIGHT ' + daylight.toFixed(5) + '\n' + skySource.fragment;
    return;
  }
  // Both the visible sky and the reflection capture use this shader. Omit the
  // moon disk from the probe as its directional contribution is already lit in 3D.
  skySource.fragment = `
    // CHOKEPOINT_SKY — desert local time
    precision highp float;
    varying vec3 vDir;
    uniform float uEnv;
    uniform vec3 uSunDir, uZen, uHor, uHorAway, uSunCol;
    void main() {
      vec3 d = normalize(vDir);
      float toward = max(0., dot(normalize(d.xz+vec2(.00001)),normalize(uSunDir.xz)));
      vec3 horizon = mix(uHorAway, uHor, toward*toward);
      vec3 sky = mix(horizon, uZen, pow(smoothstep(0.,.85,d.y),.47));
      float alignment = max(0.,dot(d,uSunDir));
      // In disk-relative coordinates the mare remain stable at every hour.
      vec3 right = normalize(cross(vec3(0.,1.,0.),uSunDir));
      vec2 discUV = vec2(dot(d,right),dot(d,cross(uSunDir,right))) / .013;
      float radius = length(discUV);
      float disc = (1.-smoothstep(.89,1.04,radius))*step(.998,alignment);
      float mare = smoothstep(.12,.49,length(discUV-vec2(-.19,.16)));
      float limb = 1.-.30*smoothstep(.55,1.,radius);
      sky += uSunCol*(.044*pow(alignment,75.) + .078*pow(alignment,850.)
        + disc * limb * mix(1.25,2.1,mare)*(1.-uEnv));
      sky = mix(sky,.62*uHorAway,smoothstep(0.,.5,-d.y));
      gl_FragColor = vec4(mix(sky,min(sky,vec3(4.)),uEnv),1.);
    }`;
}

function tuneDesertDaylight(tune, profile) {
  // Keep the eye adapted to night. Interior fixtures retain their authored
  // brightness and still contribute to the captured interior reflection.
  const day = profile.daylight;
  tune.maxExposure = 1.15 + .85*day;
  tune.flare = .16*day;
  tune.volSunScale = .12 + .73*day;
}

export { configureDesertDaylight, tuneDesertDaylight };
