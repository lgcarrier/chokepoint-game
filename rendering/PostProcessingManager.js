// Extend the engine's existing linear HDR chain at material creation.
const grades = {
  // RGB balance of open shadows, RGB balance of highlights, bloom gain.
  harbour:  [[.98,1.01,1.04],[1.025,1,.98],.077],
  tarmac:   [[.98,1,1.035],[1.015,1,.98],.069],
  kowloon:  [[.97,1.015,1.06],[1.01,.985,1.055],.105],
  canopy:   [[1.04,1.015,.96],[1.04,1.015,.975],.076],
  terminal:[[.97,1.01,1.055],[1.035,1.005,.965],.080],
  monsoon:[[.985,1.02,1.07],[1.06,1.015,.945],.092],
  sandstone:[[1.03,1.01,.98],[1.04,1,.95],.072],
  limestone:[[.985,1.01,1.025],[1.025,1,.975],.076],
  alpine:   [[.97,1.005,1.045],[1.02,1.005,.99],.078],
  frost:    [[.97,1.01,1.04],[1,1.005,1.015],.063],
  marsh:    [[1.02,1.02,.955],[1.035,1.01,.975],.084],
  dusk:     [[.985,1.01,1.06],[1.05,1,.975],.096]
};

// A changed engine chunk must fail an integration check rather than silently
// coupling exposure to the highlights-only pyramid again.
function edit(material,anchor,source){
  const shader=material.fragmentShader;
  if(shader.split(anchor).length!==2)throw Error('Unexpected HDR shader block: '+anchor);
  material.fragmentShader=shader.replace(anchor,source);
}

// Spatial GTAO at half resolution. For each slice through the eye ray, find
// the two horizons and integrate the visible projected cosine. Fixed spatial
// rotation avoids temporal noise on sprite cutouts. No history or velocity.
const horizonAO=`
  vec3 eye = normalize(-P);
  float visibility = 0.0;
  for(int i=0; i<3; ++i){
    float theta = (float(i) + rot / 6.2831853) * 1.04719755;
    vec2 dir = vec2(cos(theta),sin(theta));
    vec3 tangent = normalize(vec3(dir,0.0) - eye * dot(vec3(dir,0.0),eye));
    float nx = dot(n,tangent), nz = max(0.0,dot(n,eye));
    float projected = max(length(vec2(nx,nz)),0.0001);
    float angle = atan(nx,max(nz,0.0001));
    vec2 horizon = vec2(-nx,nx) / projected;
    vec2 stepUv = dir * vec2(1.0/uAspect,1.0) * rUv;
    for(int j=0; j<3; ++j){
      // More samples near contact. Snap to the actual half-depth texel.
      float distanceUV = j==0 ? 0.105 : (j==1 ? 0.35 : 0.76);
      for(int side=0; side<2; ++side){
        vec2 st = vUv + (side==0 ? 1.0 : -1.0) * stepUv * distanceUV;
        st = (floor(st/uTexel)+0.5)*uTexel;
        float z = texture2D(tDepthHalf,st).r;
        vec3 v = vpos(st,z)-P;
        float d2 = dot(v,v);
        float cosine = (dot(v,eye)-0.006-0.0015*z0)*inversesqrt(max(d2,1e-6));
        float falloff = 1.0-smoothstep(0.06,1.0,d2/R2);
        horizon[side] += max(0.0,cosine-horizon[side])*falloff;
      }
    }
    vec2 h = acos(clamp(horizon,-1.0,1.0))*vec2(1.0,-1.0);
    visibility += 0.25*(2.0*nz + 2.0*(h.x+h.y)*nx -
      projected*(cos(2.0*h.x-angle)+cos(2.0*h.y-angle)));
  }
  float ao = clamp(1.0-uIntensity*(1.0-visibility/3.0),0.38,1.0);
`;

// Only explicit debug comparisons replace the engine's Phase 5 AO chain.
function diagnosticAO({ao,blur,composite,tune},variant){
  const shader=ao.fragmentShader;
  const from=shader.indexOf('  float sum = 0.0;'), to=shader.indexOf('  ao = mix(ao,');
  if(from<0||to<=from)throw Error('Unexpected AO shader');
  const spiral=shader.slice(from,to);
  const horizons=variant==='gtao';
  edit(ao,spiral,horizons?horizonAO:spiral.replaceAll('AO_TAPS','8'));
  Object.assign(tune,{aoRadius:horizons?.84:.70,aoIntensity:horizons?1.06:1.18,
    aoStrength:horizons?.87:.72});
  blur.defines.BLUR_TOL='0.018';
  // If none of the depth samples matches a thin foreground silhouette,
  // discard the background occlusion. Do not alter fog/volume upsampling.
  edit(composite,'ao /= ws; vol /= ws;',
    'ao = mix(1.0, ao/ws, smoothstep(3.0, 20.0, ws)); vol /= ws;');
}

function highlights({down,grade,final},profile){
  const [shade,lit]=grades[profile];
  down.uniforms.uBright={value:1.18};
  edit(down,'uniform float uFirst;', 'uniform float uFirst, uBright;');
  edit(down,'/ (w0 + w1 + w2 + w3 + w4);',`/ (w0 + w1 + w2 + w3 + w4);
    float light = luma(col);
    // Soft entry above threshold, with a common RGB scale to keep neon hues.
    float excess = max(light-uBright,0.0);
    col *= smoothstep(0.0,0.32,excess) * excess/max(light,0.0001);`);
  // tBlur used to read the bloom downsample even when bloom was disabled.
  // Preserve the ADS vignette and the existing weapon layer, keep edges sharp.
  edit(grade,'vec3 soft = texture2D(tBlur, vUv).rgb;', '');
  edit(grade,'col = mix(col, soft, uAds * 0.75 * smoothstep(0.22, 0.85, r2));','');
  edit(grade,'col = mix(col, bloom, uBloom);','col += bloom * uBloom;');
  const rgb=v=>'vec3('+v.map(x=>x.toFixed(3)).join(',')+')';
  edit(grade,'col *= mix(sh, hi, smoothstep(0.03, 0.55, l));',`
    // Keep the deepest blacks and near-white highlights neutral.
    vec3 balance = mix(sh*${rgb(shade)},hi*${rgb(lit)},smoothstep(0.025,0.48,l));
    col *= mix(vec3(1.0),balance,0.90*(1.0-smoothstep(0.60,1.0,l)));
    col *= 1.0 + 0.085*(1.0-smoothstep(0.025,0.23,l));`);
  edit(final,'col += (M.rgb - blur) * uSharpen * (1.0 - smoothstep(0.04, 0.22, contrast));',`
    // Gate detail by local contrast. Do not reintroduce subpixel stair steps
    // on the FXAA/SMAA result, or sharpen noise in near-black areas.
    float detail = smoothstep(0.008,0.040,contrast)*(1.0-smoothstep(0.065,0.19,contrast));
    col += clamp((M.rgb-blur)*uSharpen,vec3(-0.012),vec3(0.012))*detail;`);
}

function metering({adapt}){
  const u=adapt.uniforms;
  u.uDarkRate={value:1};
  u.uGuard={value:0};
  edit(adapt,'uniform sampler2D tPrev, tLum, tDepth;',`uniform sampler2D tPrev, tLum, tDepth;
    uniform float uDarkRate, uGuard;`);
  // Run on the existing 1x1 ping-pong pair. Ignore sky and the separately
  // encoded viewmodel depth. Bound influence of lamps and dark silhouettes.
  const src=adapt.fragmentShader;
  const from=src.indexOf('  float ls ='),to=src.indexOf('  float vis =');
  if(from<0||to<=from)throw Error('Unexpected luminance shader');
  edit(adapt,src.slice(from,to),`  float ls = 0.0, ws = 0.0;
  for(int i=0;i<96;++i){
    float t=(float(i)+0.5)/96.0;
    float angle=float(i)*2.39996323;
    vec2 uv=vec2(0.5,0.46)+vec2(cos(angle),sin(angle))*sqrt(t)*vec2(0.48,0.43);
    float z=texture2D(tDepth,uv).r;
    float w=(1.0-0.82*t)*step(0.05,z)*(1.0-step(0.99999,z));
    float l=clamp(luma(texture2D(tLum,uv).rgb),0.012,0.85);
    ls+=log2(l)*w;
    ws+=w;
  }
  float avg=exp2(ls/max(ws,0.001));
`);
  edit(adapt,'float a = mix(prev.r, avg, uRate);',`
  float old = prev.r>0.0 && prev.r<1e4 ? prev.r : 0.12;
  // A sky-only view should hold the last valid reading. Adapt in stops
  // with a faster response on exit and a small dead band against shimmer.
  avg = mix(old,avg,smoothstep(0.5,5.0,ws));
  float delta = log2(avg/old);
  float rate = delta>0.0 ? uRate : uDarkRate;
  float a = old*exp2(clamp(delta,-2.0,2.0)*rate*(1.0-uGuard)*smoothstep(0.015,0.08,abs(delta)));
  if (uRate>=0.9999) a=avg;`);
}

export function createPostProcessing(stats,options){
  const aoMode=options.dbg==='1' && ['gtao','ssao'].includes(options.postAO) ? options.postAO : 'stock';
  const info=stats.post={installed:false,profile:stats.profile};
  let passes,hang=0,authoredMax;
  function install(materials){
    passes=materials;
    authoredMax=passes.tune.maxExposure;
    if(aoMode!=='stock')diagnosticAO(passes,aoMode);
    highlights(passes,stats.profile);
    metering(passes);
    if(options.dbg==='1')api.readAdapt=materials.readAdapt;
    info.installed=true;
  }
  function quality(q){
    if(!passes)return;
    const {down,tune}=passes;
    const high=q.name==='high',low=q.name==='low';
    down.uniforms.uBright.value=high?1.15:1.32;
    // Some environment modules set a night ceiling after composer creation.
    // Preserve that ceiling and their sun flare on resize and preset changes.
    if(tune.maxExposure!==info.max)authoredMax=tune.maxExposure;
    Object.assign(tune,{key:.12,minExposure:low?.80:.66,
      maxExposure:Math.min(authoredMax,low?1.38:1.87),
      bloom:grades[stats.profile][2]*(high?1:.62),dirt:high?.032:.012,streak:high?.022:.009,
      sharpen:low?.16:high?.24:.21});
    Object.assign(info,{ao:q.ao?aoMode:'off',
      threshold:q.bloom?down.uniforms.uBright.value:null,quality:q.name,
      min:tune.minExposure,max:tune.maxExposure,sharpen:tune.sharpen});
  }
  function meter(scene,dt,thunder,flash,initial,fast){
    const u=passes.adapt.uniforms;
    // Always meter the unfiltered HDR scene, even on Low or after a resize.
    u.tLum.value=scene;
    const seconds=Math.min(.1,Math.max(0,dt||0));
    hang=Math.max(0,hang-seconds);
    if(stats.combat.glow>.035 || thunder>.04 || flash>.02)hang=.10;
    u.uGuard.value=hang>0?.96:0;
    u.uRate.value=initial?1:fast?.6:1-Math.exp(-seconds/.37);
    u.uDarkRate.value=initial?1:fast?.6:1-Math.exp(-seconds/.94);
    info.guarded=hang>0;
  }
  const api={install,quality,meter};
  return api;
}
