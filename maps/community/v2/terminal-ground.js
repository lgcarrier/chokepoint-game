// Split a maritime weather field around a paved central level. All geometry
// is supplied by the validated package, all rendering logic lives here.
import {oi,skySource} from '../../../engine/world.js';
import {harborGround, fractalNoise, latticeNoise, sampleWetMask, smoothRange, saturate, glslNumber} from './harbor-ground.js';

export function configure(api,data) {
  const [sun,zenith,horizon,away,fog]=data.colors;
  api.Mn.dir.set(...data.sun).normalize();
  api.Mn.color.setRGB(...sun);
  api.Mn.intensity=data.graphics.initial.sun;
  api.en.zenith.setRGB(...zenith);
  api.en.horizon.setRGB(...horizon);
  api.en.horizonAway.setRGB(...away);
  api.en.fog.setRGB(...fog);
  skySource.directSun=false;
  skySource.gain=2;
  Object.assign(oi,{groundY:0, seaY:data.weather.seaY, quayX:10000});
}

export async function terminalGround(G,weather) {
  const T=G.THREE, pavement=new T.BufferGeometry();
  pavement.setAttribute('position',new T.Float32BufferAttribute(weather.positions,3));
  // Recompute from float positions after import so signed zero is retained.
  pavement.computeVertexNormals();
  pavement.computeBoundingSphere();
  pavement.computeBoundingBox();
  const mask=weather.apron.mask;
  const edge=weather.apron.plane[2]+weather.apron.plane[0]/2;
  let pass;
  const ground=await harborGround(G,{...weather.apron,edge},{pavement,prePass:fn=>pass=fn});
  ground.kind='terminal';
  ground.root.name=weather.name+'-weather-ground';
  ground.apron.name=weather.name+'-wet-pavement';
  ground.harbor=harborWater(G,ground,weather,edge);
  const compile=ground.apron.material.onBeforeCompile;
  ground.apron.material.onBeforeCompile=shader=>{
    compile(shader);
    const patch=(anchor,replacement)=>{
      if(!shader.fragmentShader.includes(anchor))throw new Error('Terminal ground shader anchor missing: '+anchor.slice(0,65));
      shader.fragmentShader=shader.fragmentShader.replace(anchor,replacement);
    };
    const concrete=weather.apron.concrete.map(glslNumber).join(', ');
    patch(`float conc = smoothstep(${concrete}, gxz.x + (d1.g - 0.5) * 0.6);`,'float conc = 0.0;');
    // Keep the original crack masks for depression depth and puddle behavior.
    // Their visual repair seal is narrow and charcoal, not a repeating black
    // network competing with the playable scene at eye height.
    patch('alb = mix(alb, vec3(0.018, 0.018, 0.02), max(max(tar, seal * 0.4) * 0.94, crack * 0.9));',
      'alb = mix(alb, vec3(0.043, 0.044, 0.046), max(tar * .52, max(seal * .10, crack * .22)));');
    patch('(0.62 + 0.76 * grain)', '(0.87 + 0.26 * grain)');
    // Keep standing-water depth/footstep masks intact. Between puddles, the
    // existing broad detail field separates damp aggregate from soaked film.
    patch('float damp = (1.0 - dryP) * uWetG;',
      'float damp = (1.0 - dryP) * uWetG * mix(.48,1.0,smoothstep(.24,.72,d1.g*.65+mk.g*.35));');
    // Basin shape now lives in the shared CPU/GPU mask. Leave only aggregate-
    // scale variation in the shader so splashes and footsteps follow its edge.
    patch('float depth = 0.5 - mk.r + (sn - 0.5) * 0.11 + (d1.g - 0.5) * 0.03 + (grain - 0.5) * 0.012 + groove * 0.04 + crack * 0.02 - paint * 0.01;',
      'float depth = 0.5 - mk.r + (sn - 0.5) * .018 + (d1.g - 0.5) * .008 + (grain - 0.5) * .004 + groove * .025 + crack * .012 - paint * .01;');
    patch('float bandW = 0.05 + 0.15 * sn1 * sn1 + 0.05 * d1.g;',
      'float bandW = .025 + .055 * mk.g + .045 * sn1;');
    patch('float fringe = smoothstep(-0.65, -0.02, depth);',
      'float fringe = smoothstep(-.28, -.015, depth);');
    patch('alb += vec3(0.11, 0.105, 0.095) * smoothstep(0.58, 0.78, d2.a)',
      'alb += vec3(0.052, 0.050, 0.045) * smoothstep(0.58, 0.78, d2.a)');
    patch('rough = mix(rough, 0.13, film * 0.8);',
      'rough = mix(rough, .13+.06*(1.0-grain), film * 0.8);');
    patch('rough = mix(clamp(rough, 0.1, 1.0), 0.055, puddle);',
      'rough = mix(clamp(rough, .1, 1.0), mix(.085,.055,smoothstep(.015,.11,depth))+.012*uRain, puddle);');
    patch('float wsum = puddle + film * 0.2;',
      'float wsum = puddle + film * .06;');
    patch('(n1.rg - 0.5) * mix(2.1, 0.7, max(film, soak * 0.6)) + (n0.ba - 0.5) * 0.3',
      '(n1.rg - 0.5) * mix(1.25, 0.55, max(film, soak * 0.6)) + (n0.ba - 0.5) * 0.10');
  };
  ground.apron.material.customProgramCacheKey=()=> 'terminal-apron-4';
  ground.apron.material.needsUpdate=true;

  const size=ground.maskTexture.image.width, raw=ground.maskTexture.image.data;
  const covered=new Uint8Array(size*size),roof=new Float32Array(size*size),step=mask.size/size;
  // Triangle rasterization in world XZ; interpolated height correctly shelters
  // under the source's sloped warehouse roof and elevated bridge/underpass.
  function raster(a,b,c,write) {
    const den=(b[2]-c[2])*(a[0]-c[0])+(c[0]-b[0])*(a[2]-c[2]);
    if(Math.abs(den)<1e-9)return;
    const x0=Math.max(0,Math.ceil((Math.min(a[0],b[0],c[0])-mask.x0)/step-.5));
    const x1=Math.min(size-1,Math.floor((Math.max(a[0],b[0],c[0])-mask.x0)/step-.5));
    const z0=Math.max(0,Math.ceil((Math.min(a[2],b[2],c[2])-mask.z0)/step-.5));
    const z1=Math.min(size-1,Math.floor((Math.max(a[2],b[2],c[2])-mask.z0)/step-.5));
    for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++) {
      const wx=mask.x0+(x+.5)*step,wz=mask.z0+(z+.5)*step;
      const u=((b[2]-c[2])*(wx-c[0])+(c[0]-b[0])*(wz-c[2]))/den;
      const v=((c[2]-a[2])*(wx-c[0])+(a[0]-c[0])*(wz-c[2]))/den;
      if(u>=-.0001&&v>=-.0001&&u+v<=1.0001)write(z*size+x,u*a[1]+v*b[1]+(1-u-v)*c[1]);
    }
  }

  function triangles(vertices,write) {
    for(let k=0;k<vertices.length;k+=9) {
      raster(vertices.slice(k,k+3),vertices.slice(k+3,k+6),vertices.slice(k+6,k+9),write);
    }
  }
  triangles(pavement.attributes.position.array,cell=>covered[cell]=1);
  triangles(weather.shelters,(cell,y)=>{if(y>roof[cell])roof[cell]=y;});
  // Refine the shared depression mask at load time. Rain splashes, footsteps
  // and the wet material use the same warped basin edges.
  const maskSource=raw.slice(),maskStarted=performance.now();
  function refineBasin(wx,wz){
    const dx=(fractalNoise(wx*.24,wz*.24,137,2)-.5)*1.75+(latticeNoise(wx*.92,wz*.92,149)-.5)*.33;
    const dz=(fractalNoise(wx*.24+13.4,wz*.24-8.1,157,2)-.5)*1.45+(latticeNoise(wx*.92+5.2,wz*.92,163)-.5)*.28;
    const basin=.5-sampleWetMask(mask,maskSource,size,wx+dx,wz+dz,0);
    const edge=(fractalNoise(wx*.82,wz*.82,173,2)-.5)*.075+(latticeNoise(wx*2.4,wz*2.4,179)-.5)*.022;
    const crown=smoothRange(.58,.83,latticeNoise(wx*.41,wz*.41,181))*smoothRange(.12,.32,basin)*.42;
    const depth=Math.min(.34,basin)+edge-crown;
    const damp=saturate(sampleWetMask(mask,maskSource,size,wx+dx,wz+dz,1)*.82+smoothRange(-.14,.015,depth)*.18);
    return [depth,damp];
  }
  const field=new Uint8Array(size*size*4);
  let pavementPixels=0,puddlePixels=0,shelteredPixels=0,originalPuddlePixels=0,raisedPixels=0;
  for(let cell=0;cell<covered.length;cell++) {
    const k=cell*4,shade=roof[cell]>.35;
    field[k]=covered[cell]?255:0;field[k+1]=Math.min(255,Math.round(roof[cell]/32*255));field[k+3]=255;
    if(covered[cell])pavementPixels++;
    if(covered[cell]&&shade)shelteredPixels++;
    if(!covered[cell]||shade){raw[k]=255;raw[k+1]=0;raw[k+2]=0;}
    else{
      const wasWater=raw[k]<124;if(wasWater)originalPuddlePixels++;
      const wx=mask.x0+(cell%size+.5)*step,wz=mask.z0+(Math.floor(cell/size)+.5)*step;
      const [basin,damp]=refineBasin(wx,wz);
      raw[k]=Math.round(saturate(.5-basin)*255);raw[k+1]=Math.round(damp*255);
      if(raw[k]<124)puddlePixels++;else if(wasWater)raisedPixels++;
    }
  }
  ground.maskTexture.needsUpdate=true;
  const fieldTexture=new T.DataTexture(field,size,size,T.RGBAFormat,T.UnsignedByteType);
  fieldTexture.colorSpace=T.NoColorSpace;fieldTexture.minFilter=fieldTexture.magFilter=T.NearestFilter;
  fieldTexture.generateMipmaps=false;fieldTexture.needsUpdate=true;
  const fieldRect=new T.Vector3(mask.x0,mask.z0,1/mask.size);
  const fieldGLSL=`
uniform sampler2D uYardField;
uniform vec3 uYardRect;
vec2 yardField(vec2 worldXZ){
  vec2 uv=(worldXZ-uYardRect.xy)*uYardRect.z;
  if(any(lessThan(uv,vec2(0.0)))||any(greaterThan(uv,vec2(1.0))))return vec2(0.0);
  return textureLod(uYardField,uv,0.0).rg;
}
`;
  const splash=ground.root.children.find(o=>o.name==='rainSplash');
  for(const mesh of [ground.rain,splash])if(mesh) {
    const mat=mesh.material;
    mat.uniforms.uYardField={value:fieldTexture};mat.uniforms.uYardRect={value:fieldRect};
    mat.vertexShader=fieldGLSL+mat.vertexShader;
    if(mesh===ground.rain) {
      mat.vertexShader=mat.vertexShader.replace('kill = 1.0 - uDrip;','kill = 1.0;');
      mat.vertexShader=mat.vertexShader.replace(
         'if (p.y < (p.x > uQuayX ? uSeaY : 0.0)) kill = 1.0;',
         `if (p.y < ((p.x >= ${glslNumber(weather.shoreline)} || p.x <= -${glslNumber(weather.shoreline)}) ? ${glslNumber(weather.seaY)} : max(0.0, yardField(p.xz).g * 32.0 - 0.06))) kill = 1.0;`);
    }else{
      mat.vertexShader=mat.vertexShader.replace(
        'if (p.x > uSplashEdge || wInside(p + vec3(0.0, 0.2, 0.0))) kill = 1.0;',
        'vec2 af = yardField(p.xz); if (af.r < 0.5 || af.g * 32.0 > 0.35 || wInside(p + vec3(0.0, 0.2, 0.0))) kill = 1.0;');
    }
    mat.needsUpdate=true;
  }
  const pixel=(x,z)=>{
    const a=Math.floor((x-mask.x0)/step),b=Math.floor((z-mask.z0)/step);
    return a>=0&&b>=0&&a<size&&b<size?b*size+a:-1;
  };
  const exposed=(x,z)=>{const k=pixel(x,z);return k>=0&&covered[k]&&roof[k]<.35;};
  const depth=(x,z)=>exposed(x,z)?.5-sampleWetMask(mask,raw,size,x,z,0):-.2;
  ground.puddleDepth=depth;
  ground.isPuddle=(x,z)=>depth(x,z)>.015;
  const originalWetness=ground.wetnessAt.bind(ground);
  ground.wetnessAt=(x,z)=>exposed(x,z)?originalWetness(x,z):.12;
  ground.shelterHeightAt=(x,z)=>{const k=pixel(x,z);return k<0?0:roof[k];};
  ground.pavementAt=(x,z)=>{const k=pixel(x,z);return k>=0&&!!covered[k];};
  const originalUpdate=ground.update.bind(ground),globalWet=G.mats.uniforms.wet;
  // A standing pool remains smoother than damp wall paint at the default wet
  // setting. Zero wetness still produces a dry yard, and the slider stays live.
  ground.uniforms.uWetG={value:Math.min(1,globalWet.value*1.65)};
  const diagnostics={system:'sheltered pavement',sea:true,harbor:ground.harbor,maskResolution:size,
    maskRect:[mask.x0,mask.z0,mask.size],pavementSquareMetres:+(pavementPixels*step*step).toFixed(1),
    shelteredSquareMetres:+(shelteredPixels*step*step).toFixed(1),
    puddleSquareMetres:+(puddlePixels*step*step).toFixed(1),
    previousPuddleSquareMetres:+(originalPuddlePixels*step*step).toFixed(1),
    raisedOrReshapedSquareMetres:+(raisedPixels*step*step).toFixed(1),maskRefinementMs:Math.round(performance.now()-maskStarted),
    puddleShape:'shared warped depressions with aggregate crowns',planarScale:0,reflectionPasses:0,reflectionSkipped:0};
  ground.diagnostics=diagnostics;
  G.render.addPrePass((renderer,scene,camera)=>{
    const cp=camera.position,roofY=ground.shelterHeightAt(cp.x,cp.z);
    const inside=roofY>cp.y+.1||(G.level.interiorBoxes||[]).some(b=>
      cp.x>b.min.x&&cp.x<b.max.x&&cp.y>b.min.y&&cp.y<b.max.y&&cp.z>b.min.z&&cp.z<b.max.z);
    if(inside||!ground.planar.enabled||globalWet.value<.02||puddlePixels===0||cp.y>16) {
      ground.uniforms.uReflOn.value=0;ground.planar.active=false;diagnostics.reflectionSkipped++;diagnostics.planarScale=0;return;
    }
    // Only round-based play schedules reflections. Solo renders a new
    // reflection for every visible frame, even when the player is still.
    if(G.matchRounds&&G.visual?.refreshMirror&&!G.visual.refreshMirror(camera,ground))return;
    const originalScale=G.quality.planar;
    try{G.quality.planar=Math.min(originalScale||0,.35);diagnostics.planarScale=G.quality.planar;pass(renderer,scene,camera);diagnostics.reflectionPasses++;}
    finally{G.quality.planar=originalScale;}
  });
  ground.update=dt=>{
    originalUpdate(dt);ground.uniforms.uWetG.value=Math.min(1,globalWet.value*1.65);
    if(ground.rain.material.uniforms.uDrip)ground.rain.material.uniforms.uDrip.value=0;
  };
  ground.setRain(G.params.rain!==undefined?Number(G.params.rain):weather.rain);
  ground.update(0);
  return ground;
}

function harborWater(G,ground,weather,edge) {
  const T=G.THREE,sea=ground.sea,skirt=ground.root.children.find(o=>o.name==='quaySkirt');
  if(!sea?.geometry?.index||!sea.material?.onBeforeCompile||!skirt)
    throw new Error('Original harbor sea and quay skirt must exist before harbor adaptation');
  const geometry=sea.geometry,position=geometry.attributes.position,index=geometry.index;

  const {shoreline,eastZ,westZ}=weather,sourceEdge=edge-2.5,sourceQuay=edge-.12;
  const shift=shoreline-sourceEdge,offset=shoreline-edge;
  const retained=[],min=new T.Vector3(Infinity,Infinity,Infinity),max=new T.Vector3(-Infinity,-Infinity,-Infinity);

  // Strip the wraparound quads from the adaptive mesh before translating
  // the two basins to opposite sides of the land.
  for(let k=0;k<index.count;k+=3) {
    const a=index.getX(k),b=index.getX(k+1),c=index.getX(k+2);
    if(Math.min(position.getX(a),position.getX(b),position.getX(c))<sourceEdge-.001)continue;
    retained.push(a,b,c);
    for(const j of [a,b,c]) {
      min.x=Math.min(min.x,position.getX(j));max.x=Math.max(max.x,position.getX(j));
      min.y=Math.min(min.y,position.getY(j));max.y=Math.max(max.y,position.getY(j));
      min.z=Math.min(min.z,position.getZ(j));max.z=Math.max(max.z,position.getZ(j));
    }
  }
  if(!retained.length||Math.abs(min.x-sourceEdge)>.001||index.count-retained.length!==18)
    throw new Error('harbor sea topology changed: expected one eastern grid and six wraparound triangles');
  const removedTriangles=(index.count-retained.length)/3;
  geometry.setIndex(retained);
  // Bounds must exclude the now unreferenced wraparound vertices and include
  // the original 14.2 cm swell. Keep the sea's original culling policy.
  geometry.boundingBox=new T.Box3(min.clone().addScalar(-.16),max.clone().addScalar(.16));
  geometry.boundingSphere=geometry.boundingBox.getBoundingSphere(new T.Sphere());
  const material=sea.material,compile=material.onBeforeCompile,cacheKey=material.customProgramCacheKey;

  const east={shorelineX:shoreline,sourceOffset:[offset,0,eastZ],yaw:0,shipFoam:false,shaderPatched:false,
    worldBounds:{min:[shoreline,min.y,min.z+eastZ],max:[max.x+shift,max.y,max.z+eastZ]}};
  const west={shorelineX:-shoreline,sourceOffset:[-offset,0,westZ],yaw:Math.PI,shipFoam:true,shaderPatched:false,
    worldBounds:{min:[-max.x-shift,min.y,-max.z+westZ],max:[-shoreline,max.y,-min.z+westZ]}};
  sea.position.set(shift,0,eastZ);sea.updateMatrix();
  skirt.position.set(shoreline-sourceQuay,0,eastZ);skirt.updateMatrix();skirt.updateMatrixWorld(true);
  // Both basins share the original reflection exclusion and wave clock.
  const westSea=sea.clone(false);westSea.name=weather.name+'-west-sea';westSea.material=material.clone();
  westSea.position.set(-2*shift,0,westZ-eastZ);westSea.rotation.y=Math.PI;westSea.updateMatrix();
  sea.add(westSea);sea.updateMatrixWorld(true);
  const westSkirt=skirt.clone(false);westSkirt.name=weather.name+'-west-quay-skirt';
  westSkirt.position.set(-shoreline+sourceQuay,0,westZ);westSkirt.rotation.y=Math.PI;westSkirt.updateMatrix();
  ground.root.add(westSkirt);westSkirt.updateMatrixWorld(true);
  function patchWater(target,side,mirrored) {
    target.onBeforeCompile=function(shader,renderer) {
      compile.call(this,shader,renderer);
      const worldAnchor='vec3 swp = (modelMatrix * vec4(transformed, 1.0)).xyz;';
      const displacement='transformed += sdisp * vSAmp;';
      const fragmentAnchor='vec2 sxz = vGWorld.xz;';
      const normalAnchor='normal = normalize(mat3(viewMatrix) * normalize(vec3(-gNxz.x, 1.0, -gNxz.y)));';
      const foamAnchor='float de = min(dq, dh);';
      if(!shader.vertexShader.includes(worldAnchor)||!shader.vertexShader.includes(displacement)||
         !shader.fragmentShader.includes(fragmentAnchor)||!shader.fragmentShader.includes(normalAnchor)||
         !shader.fragmentShader.includes(foamAnchor)||(shader.vertexShader.match(/swp\.xz/g)||[]).length!==5)
        throw new Error('Original harbor sea shader anchors changed');
      // vGWorld stays in world space: camera distance, sun glitter, fog and
      // lighting must use the actual harbor, while wave/foam coordinates move.

      const coord=`swp.xz - vec2(${glslNumber(side.sourceOffset[0])}, ${glslNumber(side.sourceOffset[2])})`;
      const sourceXZ=mirrored?'-('+coord+')':coord;
      shader.vertexShader=shader.vertexShader.replaceAll('swp.xz','harborWaveXZ')
        .replace(worldAnchor,worldAnchor+'\n  vec2 harborWaveXZ = '+sourceXZ+';')
        .replace(displacement,displacement+'\n  transformed.x = max(transformed.x, '+glslNumber(sourceEdge)+');');
      shader.fragmentShader=shader.fragmentShader.replace(fragmentAnchor,
        'vec2 sxz = '+sourceXZ.replace('swp.xz','vGWorld.xz')+';');
      if(mirrored)shader.fragmentShader=shader.fragmentShader.replace(normalAnchor,
        'normal = normalize(mat3(viewMatrix) * normalize(vec3(gNxz.x, 1.0, gNxz.y)));');
      else shader.fragmentShader=shader.fragmentShader.replace(foamAnchor,'float de = dq;');
      side.shaderPatched=true;
    };

    target.customProgramCacheKey=function(){return cacheKey.call(this)+'-basin-'+side.sourceOffset.join(',')+'-'+sourceEdge+'-'+mirrored;};
    target.needsUpdate=true;
  }
  patchWater(material,east,false);patchWater(westSea.material,west,true);
  const seaHeight=ground.seaHeight.bind(ground);
  ground.seaHeight=(x,z)=>{
    const side=x>=shoreline?east:x<=-shoreline?west:null;
    if(!side||x<side.worldBounds.min[0]||x>side.worldBounds.max[0]||
       z<side.worldBounds.min[2]||z>side.worldBounds.max[2])return -Infinity;

    return side===east?seaHeight(x-offset,z-eastZ):seaHeight(-x-offset,westZ-z);
  };
  return {system:'mirrored harbor',seaY:+min.y.toFixed(6),basins:{east,west},
    triangles:retained.length/3*2+4,removedWraparoundTriangles:removedTriangles,
    drawCalls:4,sharedSeaGeometry:true,sharedSkirtGeometry:true,extraTextureReads:0,
    extraRenderTargets:0,extraLights:0,extraUpdateCallbacks:0,
    originalTimeUniform:true,originalReflectionExclusion:true};
}

