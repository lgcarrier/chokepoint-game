// Three depth layers of angular ridges. The renderer supplies the shader.
// Packages contain only centres, heights and left/right angular widths.
const dense = (a,min,max) => Array.isArray(a) && a.length>=min && a.length<=max &&
  Object.keys(a).length===a.length;
const bounded = (n,min,max) => Number.isFinite(n) && n>=min && n<=max;

export function validatePeaks(peaks) {
  if (!dense(peaks,3,3) || !peaks.every(layer=>dense(layer,2,12) && layer.every(p=>
    dense(p,4,4) && bounded(p[0],-Math.PI,Math.PI) && bounded(p[1],0,1) &&
    bounded(p[2],.001,Math.PI) && bounded(p[3],.001,Math.PI)))) {
    throw Error('Invalid cpmap/2 ridge profile');
  }
  return peaks;
}

// Format only validated numbers. Keep the order of the peaks and the
// precision of the nested maximum in each layer on all shader backends.
function ridge(layer) {
  const terms=layer.map(point=>'alpinePeak(a, '+point.map(n=>n.toFixed(7)).join(', ')+')');
  const start='profile = max('+terms[0]+', '+terms[1]+');';
  return [start, ...terms.slice(2).map(term=>'profile = max(profile, '+term+');')].join('\n        ');
}

export function alpineSky(peaks) {
  const ridges=validatePeaks(peaks).map(ridge);
  return `
    precision highp float;
    varying vec3 vDir;
uniform vec3 uHorAway;
    uniform float uEnv;
    uniform vec3 uSunDir, uSunCol;

    float alpineHash(vec2 p) {
      vec3 q = fract(p.xyx * vec3(.1031, .1030, .0973));
      q += dot(q, q.yzx + 33.33);
      return fract((q.x + q.y) * q.z);
    }

    float alpineNoise(vec2 p) {
      vec2 cell = floor(p);
      vec2 f = fract(p);
      f = f * f * (3. - 2. * f);
      return mix(
        mix(alpineHash(cell), alpineHash(cell + vec2(1., 0.)), f.x),
        mix(alpineHash(cell + vec2(0., 1.)), alpineHash(cell + vec2(1.)), f.x),
        f.y
      );
    }

    float alpineTerrain(vec2 p) {
      return .55 * alpineNoise(p) + .29 * alpineNoise(p * 2.17 + 9.)
        + .16 * alpineNoise(p * 4.71 - 13.);
    }

    float alpinePeak(float azimuth, float center, float height, float left, float right) {
      float offset = azimuth - center;
      // Angular wrapping makes the authored peaks continuous across the panorama seam.
      offset = mod(offset + 3.14159265, 6.28318531) - 3.14159265;
      float flank = max(0., 1. - abs(offset) / (offset < 0. ? left : right));
      return height * flank * (.62 + .38 * flank);
    }

    float alpineRidge(float a, vec2 anchor, int layer) {
      float profile;
      if (layer == 0) {
        ${ridges[0]}
      } else if (layer == 1) {
        ${ridges[1]}
      } else {
        ${ridges[2]}
      }
      float salt = float(layer) * 17.;
      float ledges = alpineNoise(anchor * 39. + salt) + .35 * alpineNoise(anchor * 109. - salt);
      return profile + .036 * (ledges - .65) - (.105 + .032 * float(layer));
    }

    vec3 alpineRock(
      float h, float ridge, float slope, vec2 anchor, int layer, vec3 atmosphere, float toward
    ) {
      float depth = max(0., ridge - h);
      vec2 projection = anchor * (1. + .47 * depth);
      vec2 rockUV = vec2(projection.x + .43 * projection.y, h + .26 * anchor.y);
      float broken = alpineTerrain(rockUV * vec2(33., 44.) + float(layer) * 13.);
      float gullies = alpineNoise(rockUV * vec2(79., 24.) + vec2(broken * 4., .63 * depth));
      float grain = alpineNoise(rockUV * 237.);
      float strata = alpineNoise(rockUV * vec2(16., 196.) + vec2(0., broken * 4.));
      float face = clamp(.52 + 1.35 * slope + .75 * (broken - .5) - .35 * gullies, 0., 1.);
      vec3 rock = mix(vec3(.063, .092, .14), vec3(.32, .31, .274), face);
      rock += (grain - .5) * .035 + (strata - .5) * .07;
      float snowLine = .018 + .040 * float(layer) + gullies * .095 + broken * .064;
      float snow = smoothstep(snowLine - .016, snowLine + .025, h)
        * (1. - smoothstep(.035, .16, depth + .041 * gullies));
      vec3 frost = mix(vec3(.24, .36, .49), vec3(.91, .89, .82), face);
      rock = mix(rock, frost, snow);
      float mist = .14 + .19 * (2. - float(layer))
        + .25 * (1. - smoothstep(-.27, .10, h)) + .085 * toward;
      return mix(rock, atmosphere, clamp(mist, 0., .85));
    }

    void main() {
      vec3 d = normalize(vDir);
      float h = d.y;
      float azimuth = atan(d.z, d.x);
      vec2 anchor = vec2(cos(azimuth), sin(azimuth));
      float mu = max(dot(d, uSunDir), 0.);
      float toward = pow(max(dot(anchor, normalize(uSunDir.xz)), 0.), 3.);
      vec3 horizon = mix(vec3(.45, .63, .79), vec3(.79, .80, .77), .32 * toward);
      vec3 sky = mix(horizon, vec3(.045, .205, .49), pow(max(h, 0.), .62));
      // Clear alpine blue stays legible around a warm, concentrated solar aureole.
      sky += uSunCol * (.018 * pow(mu, 25.) + .085 * pow(mu, 360.));
      sky += vec3(1., .79, .52) * .11 * pow(mu, 1050.);

      if (h > .018) {
        // Patches of fair-weather cloud sit above the ridges on a wide cloud plane.
        vec2 cloudUV = d.xz / max(.14, h + .075) * vec2(1.39, 1.85) + vec2(6.5, -4.9);
        float broad = alpineTerrain(cloudUV);
        float wisps = alpineNoise(cloudUV * vec2(2.8, 5.6) + broad) * .17;
        float fine = alpineNoise(cloudUV * vec2(7.1, 11.3) + broad * 2.);
        float mass = broad + wisps + (fine-.5)*.055;
        float cloud = smoothstep(.59, .68, mass) * smoothstep(.018, .12, h);
        float relief = smoothstep(.52,.80,mass) * (.78+.22*fine);
        vec3 litCloud = mix(vec3(.34, .46, .58), vec3(.99, .97, .91), relief);
        litCloud += vec3(1.,.84,.65) * pow(mu, 12.) * .12 * cloud;
        sky = mix(sky, litCloud, cloud * .88);
      }
      sky += uSunCol * smoothstep(.999943, .999973, mu) * 19. * (1. - uEnv);
      vec3 air = mix(vec3(.36, .50, .64), vec3(.63, .71, .78), .57 * toward);
      if (h < 0.) {
        sky = mix(horizon, air, smoothstep(0., .42, -h));
      }

      float edge = max(fwidth(h) * 1.1, .00055);
      if (h < .31) {
        vec3 ranges = vec3(0.);
        float airCoverage = 1.;
        float side = dot(anchor, uSunDir.zx * vec2(-1., 1.));
        float daylight = 2. * smoothstep(-.28, .28, side) - 1.;
        for (int layer = 2; layer >= 0; --layer) {
          if (airCoverage <= 0.) break;
          float ridge = alpineRidge(azimuth, anchor, layer);
          float coverage = smoothstep(-edge, edge, ridge - h);
          if (coverage > 0.) {
            // Project the crest slope down the face along diagonal ribs and gullies.
            float depth = max(0., ridge - h);
            float fold = .74 * sin(6. * azimuth + float(layer) * 2.) + .22;
            float slopeA = azimuth + depth * fold;
            float lightA = slopeA + .045;
            float faceHeight = alpineRidge(slopeA, vec2(cos(slopeA), sin(slopeA)), layer);
            float lightHeight = alpineRidge(lightA, vec2(cos(lightA), sin(lightA)), layer);
            float slope = daylight * clamp((lightHeight - faceHeight) * 11., -.36, .36);
            ranges += airCoverage * coverage * alpineRock(h, ridge, slope, anchor, layer, air, toward);
            airCoverage *= 1. - coverage;
          }
        }
        sky = sky * airCoverage + ranges;
        // Low valley haze softens the foot of the ranges and joins the nadir.
        sky = mix(sky, air * .76, smoothstep(.18, .77, -h) * .86);
      }

      gl_FragColor = vec4(mix(sky, min(sky, vec3(2.5)), uEnv), 1.);
    }
  `;
}
