
/* Architectural material finish for Match. Original Chokepoint texture objects,
 * normal/ORM data, wetness control and shader hooks remain the source of truth.
 * Props keep their original materials. This cache owns only map-surface variants.
 * Input UVs are metres (including the level's existing concrete-wall .75 scale).
 * Generated geometry can pass {vertexColors:false}; timber can additionally
 * pass {grainAxis:'v'} when its longitudinal UV follows V rather than U.
 */
const matchMaterialCaches = new WeakMap();
const matchSurfaceFields = new WeakMap();
function matchSurfaceState(i) {
  let state=matchSurfaceFields.get(i);
  if(!state){state={weather:null,contact:null,bounds:null,stats:null};matchSurfaceFields.set(i,state);}
  return state;
}
function matchApplySurfaceRelief(mat){
  const surface=mat.userData.matchSurface;
  if(!surface||surface.reliefPass)return;
  // Restore useful cast-concrete relief only in the map that opted into the
  // finish field. Other maps continue to use the shared API's prior response.
  if(/^concrete/.test(surface.source))mat.normalScale.multiplyScalar(1.65);
  surface.reliefPass=2;
}

// Only Chokepoint dressing opts into these fields. Other maps reuse the material
// API without inheriting Chokepoint's architecture or allocating these textures.
function matchPrepareSurfaceFinish(i,map,floorAt) {
  const state=matchSurfaceState(i);
  if(state.stats)return state.stats;
  const T=i.THREE,size=256,weather=new Uint8Array(size*size*4);
  const hash=(x,y,seed)=>{
    let n=Math.imul(x+seed,374761393)^Math.imul(y+seed*3,668265263);
    n=Math.imul(n^(n>>>13),1274126177);return((n^(n>>>16))>>>0)/4294967295;
  };
  const noise=(u,v,nx,ny,seed)=>{
    const x=u*nx,y=v*ny,ix=Math.floor(x),iy=Math.floor(y);
    const fx=x-ix,fy=y-iy,sx=fx*fx*(3-2*fx),sy=fy*fy*(3-2*fy);
    const a=hash(ix%nx,iy%ny,seed),b=hash((ix+1)%nx,iy%ny,seed);
    const c=hash(ix%nx,(iy+1)%ny,seed),d=hash((ix+1)%nx,(iy+1)%ny,seed);
    return a+(b-a)*sx+(c-a+(d-c-b+a)*sx)*sy;
  };
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const u=(x+.5)/size,v=(y+.5)/size,k=(y*size+x)*4;
    // R broad age; G gravity runoff; B sheltered-bay variation; A fine age.
    // These are linear data masks, entirely generated from numeric noise.
    weather[k]=Math.round(255*(.65*noise(u,v,4,4,31)+.35*noise(u,v,12,12,79)));
    weather[k+1]=Math.round(255*(.62*noise(u,v,32,4,157)+.38*noise(u,v,80,8,211)));
    weather[k+2]=Math.round(255*noise(u,v,8,6,277));
    weather[k+3]=Math.round(255*noise(u,v,64,32,349));
  }
  const weatherTexture=new T.DataTexture(weather,size,size,T.RGBAFormat,T.UnsignedByteType);
  weatherTexture.name='cp-original-weather-field';
  weatherTexture.colorSpace=T.NoColorSpace;
  weatherTexture.wrapS=weatherTexture.wrapT=T.RepeatWrapping;
  weatherTexture.magFilter=T.LinearFilter;weatherTexture.minFilter=T.LinearMipmapLinearFilter;
  weatherTexture.generateMipmaps=true;weatherTexture.needsUpdate=true;

  const min=map.bounds.min,max=map.bounds.max,radius=1.15;
  const spanX=max[0]-min[0],spanZ=max[2]-min[2],dx=spanX/size,dz=spanZ/size;
  const contacts=new Float32Array(size*size*4),nearest=new Float32Array(size*size).fill(Infinity);
  const segments=[];
  for(const f of map.faces||[]){
    if(f.modelId!==0||!(/^(concrete|brick)/.test(f.material))||Math.abs(f.normal[1])>.01)continue;
    const axis=Math.abs(f.normal[0])>.999?0:Math.abs(f.normal[2])>.999?2:-1;
    if(axis<0||f.bounds.max[1]-f.bounds.min[1]<.7)continue;
    const along=axis===0?2:0,a=f.bounds.min[along],b=f.bounds.max[along],plane=f.center[axis],base=f.bounds.min[1];
    if(b-a<.3)continue;
    // Sample the actual supporting floor along the face. Open spans, door
    // lintels and elevated walls cannot cast a fictitious band on lower floors.
    const count=Math.ceil((b-a)/.45),step=(b-a)/count;
    let run=null;
    for(let j=0;j<count;j++){
      const t=a+(j+.5)*step,p=[0,0,0];p[axis]=plane+f.normal[axis]*.08;p[along]=t;
      const support=floorAt(p[0],p[2],base+.12);
      if(support===null||Math.abs(support-base)>.13){run=null;continue;}
      if(run&&Math.abs(run.height-support)<.015)run.end=a+(j+1)*step;
      else{run={axis,plane,start:a+j*step,end:a+(j+1)*step,height:support};segments.push(run);}
    }
  }
  const margin=radius+Math.hypot(dx,dz);
  for(const s of segments){
    const loX=s.axis===0?s.plane:s.start,hiX=s.axis===0?s.plane:s.end;
    const loZ=s.axis===2?s.plane:s.start,hiZ=s.axis===2?s.plane:s.end;
    const x0=Math.max(0,Math.floor((loX-margin-min[0])/dx)),x1=Math.min(size-1,Math.ceil((hiX+margin-min[0])/dx));
    const z0=Math.max(0,Math.floor((loZ-margin-min[2])/dz)),z1=Math.min(size-1,Math.ceil((hiZ+margin-min[2])/dz));
    for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++){
      const wx=min[0]+(x+.5)*dx,wz=min[2]+(z+.5)*dz;
      const normal=(s.axis===0?wx:wz)-s.plane,t=s.axis===0?wz:wx;
      const end=Math.max(s.start-t,t-s.end,0),distance=Math.hypot(normal,end),pixel=z*size+x;
      if(distance>margin||distance>=nearest[pixel])continue;
      nearest[pixel]=distance;const k=pixel*4;
      // Store a finite segment, not a sampled shadow. Nearest filtering keeps
      // exact floor heights separate; the shader computes smooth distance to
      // this segment analytically. Sign of G encodes the wall's horizontal axis.
      contacts[k]=s.plane;contacts[k+1]=(s.height+1)*(s.axis===0?1:-1);
      contacts[k+2]=s.start;contacts[k+3]=s.end;
    }
  }
  const contactTexture=new T.DataTexture(contacts,size,size,T.RGBAFormat,T.FloatType);
  contactTexture.name='cp-supported-wall-segments';
  contactTexture.colorSpace=T.NoColorSpace;
  contactTexture.magFilter=contactTexture.minFilter=T.NearestFilter;
  contactTexture.generateMipmaps=false;contactTexture.needsUpdate=true;
  state.weather=weatherTexture;state.contact=contactTexture;
  state.bounds=new T.Vector4(min[0],min[2],1/spanX,1/spanZ);
  state.stats={version:1,weatherSize:size,contactSize:size,supportedSegments:segments.length,
    occupiedContactTexels:nearest.reduce((sum,d)=>sum+(Number.isFinite(d)?1:0),0),
    retainedTextureBytes:contacts.byteLength+Math.ceil(weather.byteLength*4/3),
    addedMeshes:0,addedDrawCalls:0,contactRadius:radius,heightTolerance:.18,
    provenance:'numeric procedural masks and supported native geometry; no image input'};
  for(const mat of matchMaterialCaches.get(i)?.values()||[]){matchApplySurfaceRelief(mat);mat.needsUpdate=true;}
  return state.stats;
}

function matchMaterial(i, name, inside, transparent = false, options = {}) {
  let cache = matchMaterialCaches.get(i);
  if (!cache) { cache = new Map(); matchMaterialCaches.set(i, cache); }
  const vertexColors=options.vertexColors!==false, grainAxis=options.grainAxis==='v'?'v':'u';
  const key = name + ':' + !!inside + ':' + !!transparent + ':' + vertexColors + ':' + grainAxis;
  if (cache.has(key)) return cache.get(key);
  const T = i.THREE, finishState=matchSurfaceState(i), source = i.mats.get(name, {interior: inside, vertexColors});
  if (!source?.userData?.sl) throw new Error('Original Chokepoint material unavailable: ' + name);
  const mat = source.clone();
  // MeshStandardMaterial.copy does not preserve custom defines or callbacks.
  mat.defines = {...source.defines};
  const uniforms = {};
  for (const [uniform, entry] of Object.entries(source.userData.sl)) {
    uniforms[uniform] = uniform === 'uSlWet' ? entry : {
      value: entry.value?.clone ? entry.value.clone() : entry.value
    };
  }
  mat.userData = {...source.userData, sl: uniforms, matchSurface: {version: 13, source: name, vertexColors, grainAxis}};
  // Source chain-link brushes already have outward-facing front/back sheets.
  // Drawing both sides doubles the diamonds and creates a moire pattern.
  mat.side = name==='chainlink'?T.FrontSide:T.DoubleSide;
  const concrete = /^concrete/.test(name), brick = name === 'brick';
  const facadeGlass = name === 'glass' && !inside;
  const masonry = concrete || brick, corrugated = name === 'corrugated_roof';
  const wood = name === 'wood_pallet' || name === 'wood_dark';
  const paintedSteel = name === 'hull_paint';
  const galvanized = name === 'steel_galv', wornSteel = name === 'steel_worn';
  const canvas = name === 'tarp', staticAsphalt = name === 'asphalt';
  const architectural = facadeGlass || masonry || corrugated || wood || paintedSteel || galvanized || wornSteel || canvas || staticAsphalt;
  if (architectural) {
    // Dry masonry stays diffuse; wet masonry darkens slightly and retains a
    // broad lobe. The original droplet sparkle belongs on close props and water.
    uniforms.uSlMacro.value.x = corrugated ? .035 : .025;
    uniforms.uSlMacro.value.y = .025;
    uniforms.uSlMacro.value.w = .035;
    // Wet darkening, wet roughness multiplier, vertical exposure, texture AO,
    // normal strength: distinct responses for sheet metal, fabric and masonry.
    const response = facadeGlass ? [.025,.94,.12,.10,.06]
      : corrugated ? [.025,.85,.42,.40,.28]
      : paintedSteel ? [.035,.92,.32,.32,.10]
      : wood ? [.10,.94,.18,.25,.085]
      : galvanized ? [.025,.94,.30,.24,.18]
      : wornSteel ? [.025,.93,.30,.28,inside?.045:.20]
      : canvas ? [.16,.98,.20,.28,.055]
      : staticAsphalt ? [.16,.86,.20,.28,.18]
      : [.14,.74,.22,inside?.4:.55,brick?.52:.34];
    uniforms.uSlWetP.value.x=response[0];uniforms.uSlWetP.value.y=response[1];uniforms.uSlWetP.value.z=response[2];
    uniforms.uSlWetP.value.w = 0;
    if (inside) uniforms.uSlX.value.x = 0;
    mat.aoMapIntensity=response[3];mat.normalScale.multiplyScalar(response[4]);
    if(wood){
      // Original 44 growth rings per 1.2m tile read as corrugations on large
      // shipping cases. Sawn timber has millimetre grain, not centimetre waves.
      uniforms.uSlUv.value.x=.8;uniforms.uSlUv.value.y=8;
      mat.metalness=0;mat.roughness=1.05;
    }
    if(paintedSteel){
      // This original ship-hull set is also mapped onto the native truck.
      // Scale its 4m plates to 1.6m truck panels and retain the supplied blue
      // paint tint; coated steel and rust both have a dielectric surface.
      uniforms.uSlUv.value.x=2.5;uniforms.uSlUv.value.y=2.5;
      mat.metalness=0;mat.roughness=1.12;
    }
    if(galvanized){
      // HVAC zinc spangle is millimetre-scale and nearly flat; construction
      // panel joins are already supplied by actual geometry.
      uniforms.uSlUv.value.x=6;uniforms.uSlUv.value.y=6;
    }
    if(wornSteel){uniforms.uSlUv.value.x=2;uniforms.uSlUv.value.y=2;}
    if(canvas){
      // The vehicle mesh provides drape and tension. This map contributes
      // surface weave, not a second set of centimetre-deep liquid waves.
      uniforms.uSlUv.value.x=3;uniforms.uSlUv.value.y=3;
      mat.metalness=0;mat.roughness=1.3;
    }
    if(staticAsphalt)mat.metalness=0;
    if(facadeGlass){mat.metalness=0;mat.roughness=.70;}
  }
  if (transparent) { mat.transparent = true; mat.opacity = .3; mat.depthWrite = false; }
  const sourceCompile = source.onBeforeCompile, sourceKey = source.customProgramCacheKey.bind(source);
  mat.onBeforeCompile = shader => {
    sourceCompile(shader);
    Object.assign(shader.uniforms, uniforms);
    if (!architectural) return;
    const bakedWeather=!!finishState.weather&&(masonry||corrugated),bakedContact=!!finishState.contact&&masonry;
    function patch(anchor, replacement) {
      if (!shader.fragmentShader.includes(anchor)) throw new Error('Chokepoint surface shader anchor missing: ' + name + ' / ' + anchor.slice(0, 65));
      shader.fragmentShader = shader.fragmentShader.replace(anchor, replacement);
    }
    if(concrete||bakedContact){
      // Original concrete maps remain the asset. Orientation selects a finer
      // cast/slab texture scale without splitting the existing draw batches.
      shader.vertexShader=shader.vertexShader.replace('#include <common>',
        '#include <common>\nvarying float vMatchConcreteUp;\nvarying float vMatchSurfaceY;');
      shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\nvMatchSurfaceY=normalize(mat3(modelMatrix)*normal).y;\nvMatchConcreteUp=abs(vMatchSurfaceY);');
      shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
        varying float vMatchConcreteUp;
        varying float vMatchSurfaceY;
        float matchTraffic(vec2 p,vec2 a,vec2 b){
          vec2 d=b-a;float t=clamp(dot(p-a,d)/dot(d,d),0.0,1.0);
          return 1.0-smoothstep(.35,1.8,length(p-a-t*d));
        }
      `);
      if(concrete)patch('slUv = vMapUv * uSlUv.xy;',
        'slUv = vMapUv * uSlUv.xy * mix(1.0,2.25,smoothstep(.65,.96,vMatchConcreteUp));');
    }
    if(bakedWeather){
      shader.uniforms.uMatchWeather={value:finishState.weather};
      shader.fragmentShader=shader.fragmentShader.replace('#include <common>',
        '#include <common>\nuniform sampler2D uMatchWeather;');
    }
    if(bakedContact){
      shader.uniforms.uMatchContact={value:finishState.contact};
      shader.uniforms.uMatchContactBounds={value:finishState.bounds};
      shader.fragmentShader=shader.fragmentShader.replace('#include <common>',
        '#include <common>\nuniform sampler2D uMatchContact;\nuniform vec4 uMatchContactBounds;');
    }
    if(wood&&grainAxis==='v')patch('slUv = vMapUv * uSlUv.xy;', 'slUv = vMapUv.yx * uSlUv.xy;');
    const sampling = 'slORM = texture2D(roughnessMap, slUv);';
    let finish = `
      float matchWorldPixel=max(length(dFdx(vSlPos)),length(dFdy(vSlPos)));
      float matchContact=1.0-smoothstep(.08,1.35,max(vSlPos.y,0.0));
      float matchDetail=1.0-smoothstep(.012,.075,matchWorldPixel);
    `;
    if(bakedWeather)finish+=`
      float matchFinishUp=${masonry?'vMatchConcreteUp':'abs(normalize(cross(dFdx(vSlPos),dFdy(vSlPos))).y)'};
      vec2 matchWeatherUv=mix(vec2(vSlPos.x+vSlPos.z,vSlPos.y),vSlPos.xz,
        smoothstep(.65,.96,matchFinishUp))*.025;
      vec4 matchWeather=texture2D(uMatchWeather,matchWeatherUv);
    `;
    if(bakedContact)finish+=`
      vec2 matchContactUv=(vSlPos.xz-uMatchContactBounds.xy)*uMatchContactBounds.zw;
      vec4 matchWall=texture2D(uMatchContact,matchContactUv);
      float matchAxis=step(0.0,matchWall.g);
      float matchWallPlane=abs(mix(vSlPos.z,vSlPos.x,matchAxis)-matchWall.r);
      float matchWallAlong=mix(vSlPos.x,vSlPos.z,matchAxis);
      float matchWallEnd=max(max(matchWall.b-matchWallAlong,matchWallAlong-matchWall.a),0.0);
      float matchWallDistance=length(vec2(matchWallPlane,matchWallEnd));
      float matchRise=vSlPos.y-(abs(matchWall.g)-1.0);
      float matchAtFloor=(1.0-smoothstep(.06,.18,abs(matchRise)))*smoothstep(.65,.96,vMatchSurfaceY);
      float matchAtWall=step(-.06,matchRise)*(1.0-smoothstep(.10,.85,matchRise))
        *(1.0-smoothstep(.15,.45,abs(vMatchSurfaceY)));
      float matchFieldValid=step(.5,abs(matchWall.g))*step(0.0,matchContactUv.x)*step(0.0,matchContactUv.y)
        *step(matchContactUv.x,1.0)*step(matchContactUv.y,1.0);
      matchContact=matchFieldValid*(1.0-smoothstep(.08,1.15,matchWallDistance))*(matchAtFloor+matchAtWall);
    `;
    if(facadeGlass){
      finish += `
        vec3 portPaneNormal=abs(normalize(cross(dFdx(vSlPos),dFdy(vSlPos))));
        float portPaneU=portPaneNormal.x>portPaneNormal.z?vSlPos.z:vSlPos.x;
        float portPane=slH(vec3(floor((portPaneU+1.6)/3.2),floor((vSlPos.y+1.725)/3.45),11.8));
        sampledDiffuseColor.rgb=mix(vec3(.14,.19,.22),sampledDiffuseColor.rgb,.10)*mix(.68,1.14,portPane);
        sampledDiffuseColor.a=.62+.20*portPane;
        slORM.g=.28+.22*portPane;slORM.b=0.0;
      `;
    } else if (galvanized) {
      finish += `
        sampledDiffuseColor.rgb=mix(vec3(.50,.525,.55),sampledDiffuseColor.rgb,.18);
        // Low-contrast zinc bloom and dull runoff are broad enough to remain
        // stable in motion. The original fine spangle stays in the source map.
        float matchZinc=slN3(vSlPos*vec3(1.7,.28,1.7)+vec3(4.2,7.1,1.6));
        float matchZincBloom=smoothstep(.48,.77,matchZinc);
        sampledDiffuseColor.rgb*=mix(.94,1.035,matchZinc);
        sampledDiffuseColor.rgb=mix(sampledDiffuseColor.rgb,vec3(.43,.465,.48),matchZincBloom*.18);
        slORM.g=mix(.55,slORM.g,.22)+matchZincBloom*.09;
        slORM.b=mix(.92,slORM.b,.18);
      `;
    } else if (wornSteel) {
      finish += (inside ? `
        sampledDiffuseColor.rgb=mix(vec3(.040,.047,.048),sampledDiffuseColor.rgb*.12,.24);
        slORM.b=mix(.42,slORM.b,.20);
      ` : `sampledDiffuseColor.rgb*=.12;`) + `
        sampledDiffuseColor.a=mix(.80,.94,sampledDiffuseColor.a);
        slORM.g=mix(.60,slORM.g,.28);
        // Worn structural steel: quiet mill-scale fields with isolated dull
        // oxidation, rather than fine bright scratches on every visible pixel.
        float matchSteelAge=slN3(vSlPos*vec3(.48,.22,.48)+vec3(7.2,1.5,9.4));
        float matchSteelRun=slN3(vSlPos*vec3(3.4,.32,3.4)+vec3(2.8,8.1,4.6));
        float matchSteelOxide=smoothstep(.57,.77,matchSteelAge)*smoothstep(.46,.72,matchSteelRun);
        sampledDiffuseColor.rgb*=mix(.84,1.13,matchSteelAge);
        sampledDiffuseColor.rgb=mix(sampledDiffuseColor.rgb,vec3(.067,.038,.022),matchSteelOxide*.65);
        slORM.b*=1.0-matchSteelOxide*.85;
        slORM.g=mix(slORM.g,.91,matchSteelOxide);
      `;
    } else if (canvas) {
      finish += `
        sampledDiffuseColor.rgb*=.18;
        sampledDiffuseColor.a=mix(.82,.93,sampledDiffuseColor.a);
      `;
    } else if (staticAsphalt) {
      // The original low-roughness seal mask identifies the conspicuous loop
      // repairs. Retain their placement, with a shallow matte charcoal repair
      // instead of a black, shiny cord drawn across every warehouse floor.
      finish += `
        float matchSeal=1.0-smoothstep(.48,.68,slORM.g);
        sampledDiffuseColor.rgb=mix(vec3(.045,.046,.048),sampledDiffuseColor.rgb,.44);
        sampledDiffuseColor.rgb=mix(sampledDiffuseColor.rgb,vec3(.034,.035,.037),matchSeal*.88);
      `;
    } else if (paintedSteel) {
      // The original seam corrosion remains visible as local discoloration,
      // rather than large exposed ship-hull islands over the entire truck bed.
      finish += `
        sampledDiffuseColor.rgb*=mix(.12,.24,matchContact);
        sampledDiffuseColor.a=mix(.84,.96,sampledDiffuseColor.a);
      `;
    } else if (wood) {
      // Sawn boards age individually; original grain/knots remain visible.
      // Mineral streaks follow the timber rather than random black speckles.
      finish += `
        vec2 matchTimberUv=${grainAxis==='v'?'vMapUv.yx':'vMapUv'};
        float matchBoard=slH(vec3(floor(matchTimberUv.y/.16),floor(matchTimberUv.x/2.4),3.8));
        float matchTimberAge=slN3(vSlPos*.38+vec3(3.4,8.9,2.7));
        float matchTimberStreak=slN3(vec3(matchTimberUv*vec2(.65,11.0),6.2));
        float matchTimberDirt=smoothstep(.51,.76,matchTimberAge)*smoothstep(.45,.75,matchTimberStreak);
        vec3 matchTimberBase=mix(vec3(.212,.151,.090),vec3(.236,.216,.174),matchBoard*.75);
        sampledDiffuseColor.rgb=mix(matchTimberBase,sampledDiffuseColor.rgb,.44)*mix(.86,1.08,matchBoard);
        sampledDiffuseColor.rgb=mix(sampledDiffuseColor.rgb,vec3(.088,.071,.044),matchTimberDirt*.40);
        sampledDiffuseColor.rgb*=1.0-matchContact*.09;
        slORM.g=mix(slORM.g,.94,matchTimberDirt*.55);
      `;
    } else if (brick) {
      // Offsets are whole bricks and even row counts. Mortar courses stay
      // aligned while the source tile's broad stains lose their periodic motif.
      finish += `
        vec3 matchBrickB=texture2D(map,slUv+vec2(.375,.5)).rgb;
        vec3 matchBrickC=texture2D(map,slUv+vec2(.625,.25)).rgb;
        float matchBlend=${bakedWeather?'matchWeather.b':'slN3(vSlPos*.09+vec3(3.7,1.2,8.9))'};
        sampledDiffuseColor.rgb=mix(sampledDiffuseColor.rgb,
          mix(matchBrickB,matchBrickC,matchBlend),.64);
        // Kiln color and mortar stay in the original maps. A continuous broad
        // exposure field breaks the facade into weathered and sheltered bays.
        float portBrickAge=${bakedWeather?'matchWeather.r':'slN3(vSlPos*vec3(.13,.18,.13)+vec3(1.8,4.2,8.7))'};
        sampledDiffuseColor.rgb*=mix(.88,1.08,portBrickAge);
        sampledDiffuseColor.rgb=mix(sampledDiffuseColor.rgb,sampledDiffuseColor.rgb*vec3(.67,.71,.67),matchContact*.24);
        slORM.g=mix(slORM.g,.89,.18+matchContact*.20);
      `;
    } else if (concrete) {
      finish += `
        float matchSlab=smoothstep(.65,.96,vMatchConcreteUp);
        float matchWalk=max(matchTraffic(vSlPos.xz,vec2(-18.2,-65.6),vec2(-23.5,-62.6)),
          matchTraffic(vSlPos.xz,vec2(-23.5,-62.6),vec2(-26.0,-64.5)));
        matchWalk=max(matchWalk,matchTraffic(vSlPos.xz,vec2(8.0,-59.0),vec2(-2.0,-70.0)));
        matchWalk*=matchSlab;
        sampledDiffuseColor.rgb=mix(mix(vec3(.225,.216,.197),vec3(.222,.218,.207),matchSlab),
          sampledDiffuseColor.rgb,mix(${bakedWeather?'.54,.62':'.20,.30'},matchSlab));
        sampledDiffuseColor.rgb*=1.0-.055*matchWalk;
        slORM.g=mix(slORM.g,mix(.84,.64,matchWalk),.65);
        ${bakedWeather?`
        // Patches vary at a few metres, while the original cast pores, joints
        // and aggregate supply smaller construction detail. Most stays quiet.
        float matchCastRepair=smoothstep(.56,.76,matchWeather.b)*(1.0-matchSlab);
        float matchCastAge=mix(.86,1.12,matchWeather.r);
        sampledDiffuseColor.rgb*=matchCastAge;
        sampledDiffuseColor.rgb=mix(sampledDiffuseColor.rgb,sampledDiffuseColor.rgb*vec3(.73,.79,.78),matchCastRepair*.50);
        slORM.g=mix(slORM.g,.94,matchCastRepair*.55);
        `:''}
        // Exterior coatings age in broad, gravity-aligned fields. Keep this
        // off interior slabs so their existing lighting/material response stays.
        ${inside?'':`
        float portWallAge=${bakedWeather?'matchWeather.r':'slN3(vSlPos*vec3(.22,.09,.22)+vec3(8.4,1.7,3.2))'};
        float portWallRun=${bakedWeather?'matchWeather.g':'slN3(vSlPos*vec3(2.3,.16,2.3)+vec3(3.4,8.2,1.9))'};
        float portWallDirt=smoothstep(.43,.72,portWallAge)*smoothstep(.48,.79,portWallRun)*(1.0-matchSlab);
        sampledDiffuseColor.rgb*=mix(.94,1.06,portWallAge)*(1.0-portWallDirt*${bakedWeather?'.27':'.15'});
        sampledDiffuseColor.rgb=mix(sampledDiffuseColor.rgb,vec3(.105,.108,.092),matchContact*.12*(1.0-matchSlab));
        slORM.g=mix(slORM.g,.92,portWallDirt*.45);
        `}

      `;
      if (name === 'concrete_painted') {
        // A continuous paint film with local abrasion at the plinth. The
        // original chip/aggregate mask is retained at a restrained contribution.
        finish += `sampledDiffuseColor.a=1.0-(1.0-sampledDiffuseColor.a)*mix(${bakedWeather?'.20,.42':'.035,.13'},matchContact);`;
      }
    } else if (corrugated) {
      finish += `
        vec2 matchRibUv=slUv*vec2(10.0,1.0);
        float matchRibPixel=max(length(dFdx(matchRibUv)),length(dFdy(matchRibUv)));
        matchDetail=1.0-smoothstep(.10,.45,matchRibPixel);
        // Steel ribs carry relief through normals. Their base color must not
        // alternate white/black once the pitch approaches a screen pixel.
        sampledDiffuseColor.rgb=mix(vec3(.39,.425,.46),sampledDiffuseColor.rgb,
          mix(${bakedWeather?'.24,.82':'.16,.58'},matchDetail));
      `;
      if(!inside)finish += `
        // Individual sheets age differently. Slow runoff streaks interrupt
        // the rib repetition without introducing another normal-map scale.
        float matchSheet=slH(vec3(floor(vMapUv.x/1.05),floor(vMapUv.y/4.2),7.3));
        float matchRunoff=${bakedWeather?'matchWeather.g':'slN3(vSlPos*vec3(1.8,.12,1.8)+vec3(13.7,4.8,1.2))'};
        float matchOxide=${bakedWeather?'matchWeather.r':'slN3(vSlPos*.17+vec3(6.2,2.9,8.1))'};
        float matchAge=smoothstep(.42,.79,matchRunoff)*(.28+.72*matchOxide);
        float matchRoofFacing=abs(normalize(cross(dFdx(vSlPos),dFdy(vSlPos))).y);
        float matchRoofDamp=smoothstep(.36,.68,matchOxide)*smoothstep(.65,.95,matchRoofFacing);
        sampledDiffuseColor.rgb*=mix(${bakedWeather?'.84,1.12':'.90,1.055'},matchSheet);
        sampledDiffuseColor.rgb=mix(sampledDiffuseColor.rgb,
          sampledDiffuseColor.rgb*vec3(.66,.62,.56),matchAge*${bakedWeather?'.58':'.38'});
        slORM.g=mix(slORM.g,.90,matchAge*.32);
        sampledDiffuseColor.rgb*=1.0-matchRoofDamp*.12;
        ${bakedWeather?`
        // Screw rows and sheet laps provide construction-sized interruptions
        // to the ribs. Only a minority of fittings carry broad oxidation.
        vec2 matchFixCell=floor(vMapUv/vec2(1.05,1.40));
        vec2 matchFixOffset=(fract(vMapUv/vec2(1.05,1.40))-.5)*vec2(1.05,1.40);
        float matchFixDistance=length(matchFixOffset);
        float matchFixAge=smoothstep(.52,.82,slH(vec3(matchFixCell,19.3)));
        float matchFixOxide=(1.0-smoothstep(.018,.13,matchFixDistance))*matchFixAge;
        float matchFixHead=(1.0-smoothstep(.010,.018,matchFixDistance))*matchDetail;
        float matchSheetLap=1.0-smoothstep(.008,.045,abs(fract(vMapUv.x/1.05+.5)-.5)*1.05);
        sampledDiffuseColor.rgb=mix(sampledDiffuseColor.rgb,vec3(.14,.075,.033),matchFixOxide*.52);
        sampledDiffuseColor.rgb*=1.0-matchFixHead*.40-matchSheetLap*(.05+.12*matchWeather.g);
        slORM.g=mix(slORM.g,.95,matchFixOxide*.70);
        slORM.b*=1.0-matchFixOxide*.80;
        `:''}
      `;
    }
    if(bakedContact)finish+=`
      // A narrow, diffuse accumulation at real joins. This is static dirt,
      // independent from the original live rain/wetness uniforms below.
      sampledDiffuseColor.rgb*=1.0-matchContact*.18;
      slORM.r*=1.0-matchContact*.16;
      slORM.g=mix(slORM.g,.91,matchContact*.18);
    `;
    patch(sampling, sampling + finish);
    if (name === 'concrete_painted') {
      patch('float slL = clamp(dot(sampledDiffuseColor.rgb, vec3(0.3333)) / 0.19, 0.55, 1.35);',
        'float slL = clamp(dot(sampledDiffuseColor.rgb, vec3(0.3333)) / 0.215, '+(bakedWeather?'0.78, 1.20':'0.90, 1.075')+');');
    }
    // Rain exposure is directional. Wall moisture is primarily the splash
    // band at ground contact; random tall wet columns no longer tile the facade.
    patch('slWetK = slW * mix(uSlWetP.z * (0.55 + 0.9 * slStreak), 0.75 + 0.5 * slMac, slUp);',
      `slWetK = slW * mix(uSlWetP.z * (.32 + .68 * matchContact), .88, slUp);`);
    patch('slWetK += slW * slLow * 0.6;', 'slWetK += slW * slLow * .24;');
    // Geometric normal remains intact. Only unresolved texture relief is
    // reduced, with its energy moved into roughness instead of specular aliasing.
    patch('mapN.xy *= normalScale * (1.0 - 0.45 * slWetK * slUp);',
      'mapN.xy *= normalScale * mix(.12,1.0,matchDetail) * (1.0 - 0.45 * slWetK * slUp);');
    const roughness = 'roughnessFactor = clamp(roughnessFactor, 0.045, 1.0);';
    patch(roughness, roughness + (facadeGlass
      ? '\nroughnessFactor=max(roughnessFactor,.18);'
      : galvanized
      ? '\nroughnessFactor=max(roughnessFactor,.50);'
      : wornSteel
      ? '\nroughnessFactor=max(roughnessFactor,'+(inside?'.72':'.57')+');'
      : canvas
      ? '\nroughnessFactor=max(roughnessFactor,.84);'
      : staticAsphalt
      ? '\nroughnessFactor=max(roughnessFactor,'+(inside?'.84':'.68')+');'
      : paintedSteel
      ? '\nroughnessFactor=max(roughnessFactor,.64);'
      : wood
      ? '\nroughnessFactor=max(roughnessFactor,.86);'
      : corrugated
      ? '\nroughnessFactor=max(roughnessFactor,mix(.75,.57,matchDetail));'
      : '\nroughnessFactor=max(roughnessFactor,mix(.69,.60,slWetK));'));
    if(corrugated&&!inside)patch('roughnessFactor=max(roughnessFactor,mix(.75,.57,matchDetail));',
      'roughnessFactor=max(roughnessFactor,mix(.75,.57,matchDetail));\nroughnessFactor=mix(roughnessFactor,.39,matchRoofDamp*.68'+(bakedWeather?'*clamp(slWetK,0.0,1.0)':'')+');');
    if(concrete)patch('roughnessFactor=max(roughnessFactor,mix(.69,.60,slWetK));',
      'roughnessFactor=max(roughnessFactor,mix(.69,.60,slWetK));\nroughnessFactor=mix(max(roughnessFactor,'+(bakedWeather?'.76':'.80')+'),mix(.76,.61,matchWalk),matchSlab);');
  };
  mat.customProgramCacheKey = () => sourceKey() + '|cp-surface-13|' + (architectural ? name : 'original') + (wood?':'+grainAxis:'') + ':' + !!inside + ':' + !!finishState.weather;
  if(finishState.weather)matchApplySurfaceRelief(mat);
  cache.set(key, mat);
  return mat;
}

export { matchMaterial };
