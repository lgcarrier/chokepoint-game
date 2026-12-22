import { chasmFrontAt, createChasmWind } from './chasm-wind.js';

// The height field locates exposed ground. The air volume holds its sheltered
// fraction, so an observer can look out of a clear doorway into a dense front.
function stormSurfaceCover(T, {origin, span, floor, heightRange, low, layers, blendAir=false}, fill) {
  const size = 256, cell = span / size;
  const field = new Uint8Array(size * size * 2);
  function raster(x0, z0, x1, z1, loose, heightAt) {
    const first = a => Math.max(0, Math.ceil((a - origin) / cell - .5));
    const last = a => Math.min(size - 1, Math.floor((a - origin) / cell - .5));
    const left = first(x0), right = last(x1), bottom = last(z1);
    for (let j = first(z0); j <= bottom; j++) {
      const z = origin + (j + .5) * cell;
      for (let i = left; i <= right; i++) {
        const y = heightAt(origin + (i + .5) * cell, z);
        if (y === undefined) continue;
        const key = (j * size + i) * 2;
        const top = Math.min(255, Math.ceil((y - floor) * 255 / heightRange));
        if (top >= field[key]) {
          field[key] = top;
          field[key + 1] = Math.round(loose * 255);
        }
      }
    }
  }
  function triangle(a, b, c, loose) {
    const ax = a[0], az = a[2], bx = b[0] - ax, bz = b[2] - az;
    const cx = c[0] - ax, cz = c[2] - az, det = bx * cz - bz * cx;
    if (Math.abs(det) < .00001) return;
    raster(Math.min(ax, b[0], c[0]), Math.min(az, b[2], c[2]),
      Math.max(ax, b[0], c[0]), Math.max(az, b[2], c[2]), loose, (x, z) => {
        const u = ((x - ax) * cz - (z - az) * cx) / det;
        const v = (bx * (z - az) - bz * (x - ax)) / det;
        if (u >= -.00001 && v >= -.00001 && u + v <= 1.00001)
          return a[1] + u * (b[1] - a[1]) + v * (c[1] - a[1]);
      });
  }
  fill(raster, triangle);
  const texture = new T.DataTexture(field, size, size, T.RGFormat, T.UnsignedByteType);
  texture.minFilter = texture.magFilter = T.NearestFilter;
  texture.generateMipmaps = false;
  texture.needsUpdate = true;
  const texel = n => Math.max(0, Math.min(size - 1, Math.floor((n - origin) / cell)));
  function exposureAt(x, y, z) {
    const top = floor + field[2 * (texel(z) * size + texel(x))] * heightRange / 255;
    return T.MathUtils.smoothstep(y - top, .06, .65);
  }
  // A plume can feather past a roof edge. Interpolate open-air fractions in
  // three dimensions: averaging roof heights would invent a sloped roof.
  const grid = size / 2;
  const air = new Uint8Array(grid * grid * layers);
  for (let z = 0; z < grid; z++) for (let x = 0; x < grid; x++) {
    const cellIndex = 2 * ((2*z) * size + 2*x);
    const tops = [0,2,2*size,2*size+2].map(offset => floor + field[cellIndex+offset]*heightRange/255);
    const surface = z*grid + x;
    for (let j=0; j<layers; j++) {
      const y = low+j+.5;
      let open = 0;
      for (const top of tops) open += T.MathUtils.smoothstep(y-top,.06,.65);
      air[j*grid*grid+surface] = Math.round(open * (255/4));
    }
  }
  const airTexture = new T.Data3DTexture(air,grid,grid,layers);
  airTexture.format = T.RedFormat;
  airTexture.minFilter = airTexture.magFilter = T.LinearFilter;
  airTexture.needsUpdate = true;
  // Match the GPU's linear sampler at thresholds. Heights themselves must
  // never be interpolated across a tunnel mouth or a raised walkway.
  function airAt(x, y, z) {
    const gx = T.MathUtils.clamp((x-origin)*grid/span-.5, 0, grid-1);
    const gz = T.MathUtils.clamp((z-origin)*grid/span-.5, 0, grid-1);
    const gy = T.MathUtils.clamp(y-low-.5, 0, layers-1);
    const ix = Math.floor(gx), iz = Math.floor(gz), iy = Math.floor(gy);
    const dx = Math.min(ix+1,grid-1)-ix, dz = (Math.min(iz+1,grid-1)-iz)*grid;
    const at = ix + iz*grid + iy*grid*grid;
    const lerp = T.MathUtils.lerp;
    const tx = gx-ix, tz = gz-iz;
    const below = lerp(lerp(air[at],air[at+dx],tx),lerp(air[at+dz],air[at+dz+dx],tx),tz);
    const next = at + (Math.min(iy+1,layers-1)-iy)*grid*grid;
    const above = lerp(lerp(air[next],air[next+dx],tx),lerp(air[next+dz],air[next+dz+dx],tx),tz);
    return lerp(below,above,gy-iy)/255;
  }
  return { texture, bounds: new T.Vector4(origin, span, floor, heightRange),
    airTexture, airLevels:new T.Vector2(low,layers), exposureAt:blendAir ? airAt : exposureAt };
}

function chasmSnowCover(T, layout) {
  const powder = { snowStone: 1, snowIce: .94, snow: 1, ice: .78, cliff: .60, paving: .56 };
  return stormSurfaceCover(T, {origin:-14, span:128, floor:-16, heightRange:36, low:-8, layers:32}, (raster, triangle) => {
    function face({ points, normal, material, finish }) {
      if (normal[1] <= 0) return;
      for (let i = 2; i < points.length; i++) triangle(points[0], points[i - 1], points[i], powder[material || finish] || 0);
    }
    for (const { min, max, material } of layout.boxes)
      raster(min[0], min[2], max[0], max[2], powder[material] || 0, () => max[1]);
    for (const ramp of layout.ramps) face({ ...ramp.polys[0], material: ramp.material });
    layout.roofFaces.forEach(face);
    layout.yardTerrace.forEach(face);
    layout.ascentTerrace.forEach(face);
  });
}

// The same travelling cross-section as chasmFrontAt, in world metres.
const chasmFrontGLSL = `uniform vec4 uFront;
  uniform vec2 uCenter;
  uniform float uPeak;
  float localFront(vec2 xz) {
    float along = dot(xz - uCenter, uFront.xy);
    return uPeak * (1. - smoothstep(.22, 1., abs(along - uFront.z) / uFront.w));
  }`;

function chasmGroundPowder(T, uniforms, seeds, sand, monastery) {
  // Three overlapping puffs per windrow give it depth even looking along
  // the wind. Their centres travel through world space with the falling snow.
  const geometry = new T.InstancedBufferGeometry(), vertices = [], indices = [];
  for (let puff = 0; puff < 3; puff++) {
    const base = puff * 4;
    vertices.push(-1, 0, puff, 1, 0, puff, -1, 1, puff, 1, 1, puff);
    indices.push(base, base + 1, base + 2, base + 2, base + 1, base + 3);
  }
  geometry.setIndex(indices);
  geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute('aSeed', new T.InstancedBufferAttribute(seeds.slice(0, 180 * 4), 4));
  const material = new T.ShaderMaterial({
    defines: sand ? {SANDSTORM: 1} : {},
    uniforms, transparent: true, depthTest: true, depthWrite: false,
    vertexShader: `
      ${chasmFrontGLSL}
      attribute vec4 aSeed;
      uniform float uTime, uGust;
      uniform vec2 uDrift, uWind;
      uniform vec4 uCoverBounds;
      uniform sampler2D uCover;
      varying vec2 vUv;
      varying vec3 vWorld;
      varying float vAlpha, vPhase;
      void main() {
        float puff = position.z, phase = aSeed.y * 6.28318, scale = .74 + .68 * aSeed.w;
        vec2 windward = normalize(uWind + vec2(.00001, 0.));
        vec2 crosswind = vec2(-windward.y, windward.x);
        vec2 p = aSeed.xz * 66. + uDrift * (.60 + .18 * aSeed.w);
        p += windward * (puff - 1.) * 1.65 * scale +
             crosswind * .27 * sin(phase + uTime * .69 + puff);
        vec2 relative = mod(p - cameraPosition.xz + 33., 66.) - 33.;
        p = cameraPosition.xz + relative;
        // Interpolate ground height across texels on ramps. Disqualify the
        // narrow interpolation band spanning a roof edge or a vertical drop.
        vec2 cell = (p - uCoverBounds.x) / uCoverBounds.y * 256. - .5;
        vec2 uv = (floor(cell) + .5) / 256., blend = fract(cell);
        vec2 a = texture2D(uCover, uv).rg;
        vec2 b = texture2D(uCover, uv + vec2(1./256., 0.)).rg;
        vec2 c = texture2D(uCover, uv + vec2(0., 1./256.)).rg;
        vec2 d = texture2D(uCover, uv + vec2(1./256.)).rg;
        vec2 field = mix(mix(a, b, blend.x), mix(c, d, blend.x), blend.y);
        float discontinuity = (max(max(a.r, b.r), max(c.r, d.r)) -
                              min(min(a.r, b.r), min(c.r, d.r))) * uCoverBounds.w;
        float ground = uCoverBounds.z + field.r * uCoverBounds.w;
        vec2 right = normalize(vec2(viewMatrix[0][0], viewMatrix[2][0]) + vec2(.00001));
        float crest = localFront(p);
        float width = scale * (1.65 + .72 * crest + 1.03 * abs(dot(windward, right)) + .23 * puff);
        float rise = scale * (1.04 + .28 * crest + .29 * puff) * (.86 + .14 * sin(phase + uTime * .9));
        #ifdef SANDSTORM
        width *= 1.32;
        rise *= .58 + .26 * crest;
        #endif
        vec2 xz = p + right * position.x * width;
        vWorld = vec3(xz.x, ground + .01 + position.y * rise, xz.y);
        vUv = position.xy;
        vPhase = phase * 3. + puff * 2.;
        vAlpha = ${monastery?'(.145 + .15 * uGust + .705 * crest)':'(.40 + .22 * uGust + .38 * crest)'} * field.g *
                 (1. - smoothstep(.54, 1.6, discontinuity)) *
                 (1. - smoothstep(24., 32., length(relative))) *
                 smoothstep(.4, 2.8, length(relative)) * (.70 + .30 * aSeed.w);
        if (vAlpha < .004) { gl_Position = vec4(2., 2., 2., 1.); return; }
        gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.);
      }`,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uParticleLight;
      uniform vec4 uCoverBounds;
      uniform sampler2D uCover;
      varying vec2 vUv;
      varying vec3 vWorld;
      varying float vAlpha, vPhase;
      float hash(vec2 p) {
        vec3 h = fract(p.xyx * .1031);
        h += dot(h, h.yzx + 33.33);
        return fract((h.x + h.y) * h.z);
      }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3. - 2. * f);
        return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x),
                   mix(hash(i + vec2(0., 1.)), hash(i + 1.), f.x), f.y);
      }
      void main() {
        vec2 uv = (vWorld.xz - uCoverBounds.x) / uCoverBounds.y;
        vec2 field = texture2D(uCover, uv).rg;
        float above = vWorld.y - (uCoverBounds.z + field.r * uCoverBounds.w);
        float contact = smoothstep(.01, .18, above) * (1. - smoothstep(1.3, 1.85, above));
        vec2 p = vec2(vUv.x * 2.1 - uTime * .49, vUv.y * 1.8 - uTime * .17) + vPhase;
        float broad = noise(p), fine = noise(2.8 * p + 9.);
        float vertical = (vUv.y - .32 - .22 * (broad - .5)) * 2.1;
        float shape = 1. - smoothstep(.12, 1., vUv.x * vUv.x + vertical * vertical);
        float veil = smoothstep(.19, .80, .72 * broad + .28 * fine);
        float alpha = .49 * vAlpha * field.g * contact * shape * veil;
        if (alpha < .003) discard;
        #ifdef SANDSTORM
        gl_FragColor = vec4(uParticleLight * mix(vec3(.42,.247,.103), vec3(.86,.58,.30), broad), alpha);
        #else
        gl_FragColor = vec4(uParticleLight * mix(vec3(.64, .75, .85), vec3(1.12, 1.19, 1.23), broad), alpha);
        #endif
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const mesh = new T.Mesh(geometry, material);
  mesh.name = sand ? 'windblown-ground-sand' : 'chasm-blowing-powder';
  mesh.frustumCulled = false;
  return mesh;
}

// The main renderer integrates along the view ray up to the actual world
// surface. The forward fallback uses the scene depth buffer directly.
function chasmSquall(T, weather, cover, uniforms, seeds, sand) {
  const geometry = new T.InstancedBufferGeometry();
  geometry.setIndex([0,1,2, 2,1,3]);
  geometry.setAttribute('position', new T.Float32BufferAttribute([
    -1,-1,0, 1,-1,0, -1,1,0, 1,1,0
  ], 3));
  // Smaller steps near the player keep the boundary of shelter and the first
  // few metres of rails or masonry readable when a front crosses a doorway.
  const edges = [0, 1.5, 3.2, 5.2, 7.6, 10.5, 14, 18, 22.5, 28, 35, 44, 55, 70, 90, 116, 148];
  const planes = [];
  for (let i = edges.length - 1; i > 0; i--)
    planes.push((edges[i] + edges[i-1]) / 2, edges[i] - edges[i-1]);
  geometry.setAttribute('aSlab', new T.InstancedBufferAttribute(new Float32Array(planes), 2));
  geometry.instanceCount = planes.length / 2;
  const side = 64;
  const grains = Uint8Array.from(seeds.subarray(0, side * side), s => s * 255);
  const noise = new T.DataTexture(grains, side, side, T.RedFormat);
  noise.minFilter = noise.magFilter = T.LinearFilter;
  noise.wrapS = noise.wrapT = T.RepeatWrapping;
  noise.needsUpdate = true;
  const density = .19;
  const {x: edgeStart, y: edgeEnd} = uniforms.uMapEdge.value;
  const material = new T.ShaderMaterial({
    defines: sand ? {SANDSTORM: 1} : {},
    uniforms: { ...uniforms, uGrains: { value: noise }, uAir:{value:cover.airTexture}, uAirLevels:{value:cover.airLevels}, uDensity: { value: density },
      uDepth: { value:null }, uRaymarch:{value:false}, uClip:{value:new T.Vector2()} },
    transparent: true, depthTest: true, depthWrite: false,
    vertexShader: `
      attribute vec2 aSlab;
      uniform bool uRaymarch;
      varying vec2 vUv;
      varying vec3 vRay;
      varying vec2 vSlab;
      void main() {
        vUv = position.xy * .5 + .5;
        vec2 xy = position.xy / vec2(projectionMatrix[0].x, projectionMatrix[1].y);
        vec3 eyeDir = vec3(xy, -1.);
        vRay = eyeDir * mat3(viewMatrix);
        vSlab = aSlab;
        gl_Position = uRaymarch ? vec4(position.xy, -1., 1.) : projectionMatrix * vec4(eyeDir*aSlab.x, 1.);
      }`,
    fragmentShader: `
      ${chasmFrontGLSL}
      uniform vec4 uCoverBounds;
      uniform vec2 uDrift, uClip;
      uniform float uTime, uDensity;
      uniform vec3 uParticleLight;
      uniform vec2 uMapEdge;
      uniform sampler2D uGrains, uDepth;
      uniform highp sampler3D uAir;
      uniform vec2 uAirLevels;
      uniform bool uRaymarch;
      varying vec2 vUv, vSlab;
      varying vec3 vRay;
      vec4 scatter(vec3 world, float metres, float path) {
        float crest = localFront(world.xz);
        vec2 edge = abs(world.xz - uCenter);
        float air = (1. - smoothstep(uMapEdge.x,uMapEdge.y,max(edge.x,edge.y))) *
                    (1. - smoothstep(24.,55.,world.y)) * smoothstep(2.5,9.5,metres);
        if (crest * air < .002) return vec4(0.);
        vec3 voxel=vec3((world.xz-uCoverBounds.x)/uCoverBounds.y,(world.y-uAirLevels.x)/uAirLevels.y);
        air *= texture(uAir,voxel).r;
        if (air <= .001) return vec4(0.);
        vec2 flow = world.xz - uDrift * .88;
        vec2 crosswind = vec2(-uFront.y, uFront.x);
        vec2 uv = vec2(dot(flow,uFront.xy)*.17,world.y*.55 + dot(flow,crosswind)*.30);
        float roll = texture2D(uGrains,uv/64.).r;
        float grain = texture2D(uGrains,(uv*3.3+vec2(roll,uTime*.21))/64.).r;
        float eddy = .30 + 1.03*roll + .38*grain;
        float alpha = 1. - exp(-uDensity * crest * air * eddy * path);
        #ifdef SANDSTORM
        vec3 color = uParticleLight * mix(vec3(.33,.199,.098), vec3(.83,.605,.355), .70*roll+.30*grain);
        #else
        vec3 color = uParticleLight * mix(vec3(.45,.57,.69),vec3(.84,.91,.97),.70*roll+.30*grain);
        #endif
        return vec4(color*alpha,alpha);
      }
      void main() {
        float rayLength = length(vRay);
        vec3 dir = vRay / rayLength;
        vec4 sum = vec4(0.);
        // A stationary subpixel pattern breaks up ray-march contours at
        // overhangs without making the snow flicker when the camera is still.
        float dither=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
        if (uRaymarch) {
          float depth = texture2D(uDepth,vUv).r;
          float end = min(158.,uClip.x*uClip.y*rayLength /
                          (uClip.y - depth*(uClip.y-uClip.x)));
          // Clip the ray to the moving bank before sampling it. This also
          // avoids marching through clear sky on the far side of the front.
          float offset = dot(cameraPosition.xz-uCenter,uFront.xy)-uFront.z;
          float slope = dot(dir.xz,uFront.xy);
          float start = 2.5;
          if (abs(slope)>.0001) {
            float a=(-uFront.w-offset)/slope, b=(uFront.w-offset)/slope;
            start=max(start,min(a,b)); end=min(end,max(a,b));
          } else if (abs(offset)>=uFront.w) discard;
          if (end<=start) discard;
          float stepSize=1.8;
          for(int i=0;i<20;i++) {
            float segment=min(stepSize,end-start), sampleAt=start+(.16+.68*dither)*segment;
            sum+=(1.-sum.a)*scatter(cameraPosition+dir*sampleAt,sampleAt,segment);
            start+=segment;
            if(start>=end || sum.a>.988) break;
            stepSize*=1.17;
          }
        } else {
          // Stratify depth across neighbouring pixels to soften intersections
          // on renderers that only expose a hardware depth buffer.
          float plane=max(.01,vSlab.x+(dither-.5)*vSlab.y);
          float metres=plane*rayLength;
          gl_FragDepth=uClip.y*(plane-uClip.x)/(plane*(uClip.y-uClip.x));
          sum=scatter(cameraPosition+dir*metres,metres,vSlab.y*rayLength);
        }
        if(sum.a<.002) discard;
        // WebGL requires all paths to write depth if one branch does so.
        if(uRaymarch) gl_FragDepth=0.;
        gl_FragColor=vec4(sum.rgb/sum.a,sum.a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const mesh = new T.Mesh(geometry, material);
  mesh.name = sand ? 'travelling-sand-front' : 'chasm-travelling-squall';
  mesh.renderOrder = -1;
  mesh.frustumCulled = false;

  function obscuresSight(from, to) {
    if (!weather.front.peak) return false;
    const dx = to.x-from.x, dy = to.y-from.y, dz = to.z-from.z;
    const distance = Math.hypot(dx,dy,dz);
    const threshold = 2.8; // Under six percent of the original contrast.
    if (distance * density * weather.front.peak < threshold) return false;
    const samples = Math.min(80, Math.ceil(distance / 2.5)), step = distance / samples;
    let opticalDepth = 0;
    for (let i = 0; i < samples; i++) {
      const t = (i+.5)/samples, x = from.x+dx*t, y = from.y+dy*t, z = from.z+dz*t;
      const rim = (1 - T.MathUtils.smoothstep(Math.max(Math.abs(x-weather.front.centerX), Math.abs(z-weather.front.centerZ)), edgeStart, edgeEnd)) *
        (1 - T.MathUtils.smoothstep(y, 24, 55));
      const near = .5 * (T.MathUtils.smoothstep(t*distance,2.5,9.5) +
        T.MathUtils.smoothstep((1-t)*distance,2.5,9.5));
      opticalDepth += density * step * near * rim * chasmFrontAt(weather.front,x,z) * cover.exposureAt(x,y,z);
      if (opticalDepth > threshold) return true;
    }
    return false;
  }
  return { mesh, obscuresSight, noise };
}

function createChasmStorm(G, layout) {
  return createWindblownStorm(G, chasmSnowCover(G.THREE, layout), {monastery:true});
}

function createWindblownStorm(G, cover, {centerX=50, centerZ=50, halfX=50, halfZ=50, climate='chasm', monastery=false, particleLight=[1,1,1]}) {
  const T = G.THREE, sand = climate === 'sand';
  const edgeRadius = Math.max(halfX, halfZ);
  const geometry = new T.InstancedBufferGeometry();
  geometry.setIndex([0, 1, 2, 2, 1, 3]);
  geometry.setAttribute('position', new T.Float32BufferAttribute([
    -1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0
  ], 3));
  const budgets = { test: 4600, low: 4600, medium: 6400, high: 8400, ultra: 9600 };
  const seeds = new Float32Array(9600 * 4);
  let state = 0xd52b7141;
  for (let i = 0; i < seeds.length; i++) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    seeds[i] = state / 4294967296;
  }
  geometry.setAttribute('aSeed', new T.InstancedBufferAttribute(seeds, 4));
  const uniforms = {
    uParticleLight: { value: new T.Vector3(...particleLight) },
    uFront: { value: new T.Vector4() }, uPeak: { value: 0 },
    uCenter: { value: new T.Vector2(centerX, centerZ) },
    uMapEdge: { value: new T.Vector2(edgeRadius + 11, edgeRadius + 37) },
    uTime: { value: 0 }, uGust: { value: 0 },
    uWind: { value: new T.Vector2() }, uDrift: { value: new T.Vector2() },
    uCover: { value: cover.texture }, uCoverBounds: { value: cover.bounds }
  };
  const material = new T.ShaderMaterial({
    defines: sand ? {SANDSTORM: 1} : {},
    uniforms, transparent: true, depthWrite: false, depthTest: true,
    vertexShader: `
      ${chasmFrontGLSL}
      attribute vec4 aSeed;
      uniform float uTime, uGust;
      uniform vec2 uWind, uDrift;
      uniform vec4 uCoverBounds;
      uniform sampler2D uCover;
      varying vec2 vFlake;
      varying float vAlpha, vGrain;
      void main() {
        const vec3 volume = vec3(54., 28., 54.);
        float grain = aSeed.w;
        #ifdef SANDSTORM
        float fall = mix(.08, .42, grain);
        #else
        float fall = mix(1.45, 3.10, grain);
        #endif
        float phase = 6.2831853 * fract(aSeed.x * 19. + aSeed.z * 7.);
        float flutter = uTime * (.74 + grain * .39) + phase;
        vec3 p = aSeed.xyz * volume;
        p.xz += uDrift * (.88 + .24 * grain);
        p.y -= uTime * fall;
        // A metre-scale eddy bends adjacent trajectories together. Smaller
        // flutter varies by flake so the column never moves like a rigid sheet.
        float eddy = uTime * .87 + aSeed.y * 8. + aSeed.z * 6.;
        p.xz += vec2(sin(eddy), cos(eddy * 1.33)) * (.08 + .68 * uGust)
             + vec2(sin(flutter), cos(.83 * flutter)) * (.10 + .12 * grain);
        vec3 relative = mod(p - cameraPosition + volume * .5, volume) - volume * .5;
        p = cameraPosition + relative;
        float crest = localFront(p.xz);
        vec2 coverUv = (p.xz - uCoverBounds.x) / uCoverBounds.y;
        float top = uCoverBounds.z + texture2D(uCover, coverUv).r * uCoverBounds.w;
        float openAir = smoothstep(top, top + .35, p.y);
        float horizontal = length(relative.xz);
        float edge = (1. - smoothstep(21., 27., horizontal)) *
                     (1. - smoothstep(11., 14., abs(relative.y)));
        float distanceToEye = length(relative);
        vAlpha = openAir * edge * smoothstep(.34, .95, distanceToEye) *
                 mix(.60, .86, grain) * (.81 + .19 * crest);
        #ifdef SANDSTORM
        vAlpha *= (.27 + .60 * crest) * (.38 + .62 * exp(-max(0., p.y - top) / 3.8));
        #endif
        vGrain = grain;
        vFlake = position.xy;
        if (vAlpha < .002) { gl_Position = vec4(2., 2., 2., 1.); return; }
        vec4 eye = viewMatrix * vec4(p, 1.);
        vec2 drift = uWind * (.88 + .24 * grain) +
                     vec2(cos(eddy), -1.33 * sin(1.33 * eddy)) * (.07 + .59 * uGust);
        vec3 motion = mat3(viewMatrix) * vec3(drift.x, -fall, drift.y);
        vec2 projected = motion.xy - eye.xy * motion.z / min(-.1, eye.z);
        float speed = length(projected);
        vec2 along = speed > .001 ? projected / speed : vec2(0., 1.);
        vec2 across = vec2(along.y, -along.x);
        // Distant fine powder stays just large enough to survive sampling.
        float radius = mix(.012, .048, grain * grain) + .00072 * distanceToEye;
        #ifdef SANDSTORM
        radius *= .64;
        #endif
        eye.xy += across * position.x * radius +
                  along * position.y * (radius + min(speed, 16.) * (.006 + .008 * crest));
        gl_Position = projectionMatrix * eye;
      }`,
    fragmentShader: `
      uniform vec3 uParticleLight;
      varying vec2 vFlake;
      varying float vAlpha, vGrain;
      void main() {
        float r = dot(vFlake, vFlake);
        float alpha = vAlpha * (1. - smoothstep(.06, 1., r));
        if (alpha < .012) discard;
        #ifdef SANDSTORM
        gl_FragColor = vec4(uParticleLight * mix(vec3(.33,.19,.07), vec3(.93,.693,.36), vGrain), alpha);
        #else
        gl_FragColor = vec4(uParticleLight * mix(vec3(.63, .75, .88), vec3(1.16, 1.21, 1.28), vGrain), alpha);
        #endif
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const snow = new T.Mesh(geometry, material);
  snow.name = sand ? 'airborne-sand-grains' : 'chasm-windblown-snow';
  snow.frustumCulled = false;
  snow.renderOrder = 1;
  const powder = chasmGroundPowder(T, uniforms, seeds, sand, monastery);
  const weather = createChasmWind(G, {centerX, centerZ, halfX, halfZ, climate}), { wind, front } = weather;
  const squall = chasmSquall(T, weather, cover, uniforms, seeds, sand);
  const scene = new T.Scene();
  scene.add(powder, snow, squall.mesh);
  // Request the host's reusable depth copy. It is refreshed after opaque
  // geometry and remains valid when the render scale or quality changes.
  if (G.render?.advanced) void G.render.depthTexture;
  function draw(renderer, camera, depth) {
    if (!snow.visible) return;
    const u = squall.mesh.material.uniforms;
    u.uRaymarch.value = !!depth;
    u.uDepth.value = depth || null;
    u.uClip.value.set(camera.near,camera.far);
    squall.mesh.geometry.instanceCount = depth ? 1 : squall.mesh.geometry.getAttribute('aSlab').count;
    renderer.render(scene,camera);
  }

  function update(dt) {
    const step = Math.max(0, Number.isFinite(dt) ? dt : 0);
    weather.update(step);
    uniforms.uFront.value.set(front.headingX, front.headingZ, front.offset, front.halfWidth);
    uniforms.uPeak.value = front.peak;
    uniforms.uTime.value = wind.time;
    uniforms.uGust.value = wind.gust;
    uniforms.uWind.value.set(wind.x, wind.z);
    uniforms.uDrift.value.addScaledVector(uniforms.uWind.value, step);
    geometry.instanceCount = budgets[G.quality?.name] || 6400;
    powder.geometry.instanceCount = Math.floor(geometry.instanceCount / 54);
    powder.visible = snow.visible;
    squall.mesh.visible = snow.visible && front.peak > 0;
  }
  function windAcousticsAt(x,y,z) {
    const exposure = .30 + .70 * cover.exposureAt(x,y,z);
    const local = chasmFrontAt(front,x,z);
    const approach = sand ? chasmFrontAt(front, x-front.headingX*front.speed*.9, z-front.headingZ*front.speed*.9) : 0;
    const level = .72 + .56 * wind.gust + .70 * Math.max(local, approach*.78);
    // Hearing ranges are tuned for the background crosswind. The rise above
    // that lull masks quieter sounds in proportion to local shelter.
    const excess = Math.max(0,level - 1.03) * exposure;
    return { gain:level * exposure, excess, footstepRangeScale:1 / (1 + 1.55 * excess) };
  }
  update(0);
  return {
    wind, update, draw, windAcousticsAt, obscuresSight: squall.obscuresSight, exposureAt: cover.exposureAt,
    intensityAt(x,z) { return chasmFrontAt(front,x,z); },
    setCutaway(enabled) {
      snow.visible = !enabled;
      powder.visible = !enabled;
      squall.mesh.visible = !enabled && front.peak > 0;
    },
    diagnostics() { return { seed: weather.seed, visible: snow.visible, particles: geometry.instanceCount, wind: { ...wind }, front: { ...front },
      powderVisible: powder.visible, powderWindrows: powder.geometry.instanceCount }; },
    dispose() {
      for (const mesh of [snow, powder, squall.mesh]) {
        mesh.removeFromParent();
        mesh.geometry.dispose();
        mesh.material.dispose();
      }
      cover.texture.dispose();
      cover.airTexture.dispose();
      squall.noise.dispose();
    }
  };
}

export { createChasmStorm, createWindblownStorm, stormSurfaceCover };
