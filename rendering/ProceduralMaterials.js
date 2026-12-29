import {profileFor} from './RenderProfiles.js';
// Phase 2. Restrict the treatment to architectural finishes. A level has its own
// texture bank, independent of the simulation seed and of the presentation style.
// Select actual world finishes by their public names. Many maps reuse a
// construction kit. Keep signage, lights, glass, characters and equipment out.
const cloister={
  stone:['cloister-cut-limestone','cloister-cellar-limestone','cloister-travertine',
    'cloister-cut-limestone-course','nocturne-basalt-plinth','basilique-grey-granite',
    'basilique-grès','basilique-hornfels','frontenac-schiste'],
  deck:['cloister-flagstones','nocturne-garden-gravel','basilique-asphalt'],
  steel:['nocturne-wrought-iron','cloister-aged-brass','cloister-aged-bell-bronze','basilique-verdigris'],
  wood:['nocturne-oak','basilique-cedar','frimas-meleze'], brick:['frimas-brique']
};
const desert={
  cement:['Masonry · lime','Masonry · screed','Masonry · lime-repair'],
  stone:['Masonry · ashlar','Masonry · sandstone','Masonry · dressed-block',
    'Sandstone · dressed arch blocks','Sandstone · sunlit limestone'],
  deck:['Masonry · loose-sand','Masonry · paving'],
  wood:['Masonry · wood','Sandstone · painted cedar'],
  steel:['Masonry · metal','Sandstone · oiled steel','Sandstone · hammered brass']
};
const harbor={
  cement:['concrete','concrete_dirty','concrete_painted'],
  deck:['floor_epoxy','diamond_plate'],
  steel:['steel_galv','steel_worn','corrugated_roof']
};
const community={
  stone:['yard-stone'],brick:['yard-terracotta'],sheet:['yard-zinc'],
  wood:['yard-wood'],steel:['yard-steel'],deck:['yard-paving']
};
const finishes = {
  sandstone:desert,
  'dry-dock':{cement:['drydock-concrete','concrete'],deck:['drydock-deck'],enamel:['drydock-enamel'],
    steel:['drydock-zinc','drydock-tank'],stone:desert.stone,wood:desert.wood},
  chasm:{stone:['chasm-cut-granite','chasm-schist-masonry','chasm-outer-basalt','chasm-quarry-schist'],
    deck:['chasm-paving','chasm-blue-slate'],wood:['chasm-cedar','chasm-silvered-cedar'],steel:['chasm-iron','chasm-cast-bronze']},
  whiteout:{stone:['whiteout-fractured-granite','whiteout-alpine-bedrock'],
    deck:['chasm-paving','whiteout-weathered-deck'],steel:['whiteout-blued-iron','whiteout-brushed-aluminum'],wood:['whiteout-larch']},
  isotope:{cement:['isotope-formwork','concrete','concrete_dirty'],deck:['asphalt','diamond_plate'],
    steel:['isotope-oxide','isotope-copper','corrugated_roof'],enamel:['isotope-enamel']},
  bayou:{wood:['bayou-siding','bayou-timber','bayou-charred-oak','bayou-wood'],
    stone:['bayou-stone','bayou-sooted-firestone'],steel:['bayou-tin','bayou-zinc','bayou-steel','bayou-patina'],
    wet:['bayou-wet'],deck:['bayou-mud']},
  nocturne:{wood:['nocturne-oak','nocturne-painted-shutter'],cement:['nocturne-limewash'],
    stone:['nocturne-limestone','nocturne-carved-stone','nocturne-basalt-plinth'],
    deck:['nocturne-garden-gravel','nocturne-cobbles'],steel:['nocturne-wrought-iron','nocturne-antique-brass']},
  nightshift:{brick:['nightshift-brick'],cement:['nightshift-lime-plaster','concrete','concrete_dirty'],
    deck:['nightshift-city-pavers','asphalt'],wood:['nightshift-sapele'],steel:['nightshift-anodized-aluminium','nightshift-antiqued-brass']},
  switchback:{stone:['switchback-granite','switchback-rock','switchback-fieldstone','switchback-stone'],
    wood:['switchback-walnut','switchback-cedar','switchback-wood'],deck:['switchback-asphalt','switchback-gravel','switchback-caveFloor'],
    cement:['switchback-concrete','switchback-plaster'],steel:['switchback-steel','switchback-iron','switchback-brass']},
  marquee:{wood:['marquee-carved-walnut','marquee-ebonized-timber','marquee-coffered-mahogany','marquee-sanded-stage-boards'],
    stone:['marquee-carved-limestone','marquee-rusticated-limestone','marquee-calacatta'],
    cement:['marquee-house-ochre-plaster'],steel:['marquee-aged-brass','marquee-wrought-iron']},
  cloister,bastion:cloister,basilique:cloister,frontenac:cloister,
  'proving-grounds':{stone:['proving-section-granite','proving-moraine','switchback-glacial-granite'],
    cement:['drydock-concrete'],deck:['drydock-deck','basilique-asphalt'],brick:['proving-brick'],steel:['proving-gunmetal']},
  ferry: {
    deck:['drydock-deck','rig09-plate','rig09-grate'],
    steel:['drydock-zinc','rig09-steel','rig09-iron','ferry-kickplate'],
    enamel:['rig09-white','ferry-navy','ferry-cream','rig09-blue','rig09-rust','rig09-yellow']
  },
  rig09: {
    deck:['drydock-deck','rig09-plate','rig09-grate'],
    steel:['drydock-zinc','rig09-steel','rig09-iron','rig09-kickplate'],
    enamel:['rig09-white','rig09-blue','rig09-rust','rig09-yellow']
  },
  tarmac: {
    cement:['drydock-concrete','concrete'],
    deck:['ymx-terrazzo','ymx-asphalt','drydock-deck'],
    enamel:['drydock-enamel','ymx-teal','ymx-fascia','ymx-orange','tarmac-freight-enamel'],
    steel:['drydock-zinc','ymx-frames','ymx-alloy','ymx-champagne','ymx-kickplate',
      'tarmac-freight-steel','tarmac-freight-aluminum','tarmac-brushed','tarmac-graphite','tarmac-alloy'],
    wood:['ymx-oak']
  },
  kowloon: {
    cement:['Masonry · screed','kowloon-jade-render','kowloon-rose-render'],
    stone:['Masonry · ashlar'],
    deck:['Masonry · paving','kowloon-bitumen','kowloon-terrazzo','kowloon-safety-tread'],
    enamel:['kowloon-porcelain','kowloon-glaze','kowloon-vermilion','kowloon-awning'],
    steel:['kowloon-charcoal','kowloon-rolled-steel','kowloon-nickel'],
    wood:['kowloon-timber']
  },
  canopy: {
    stone:['Canopy wall','Canopy dark limestone base','Canopy cliff','Canopy mossed boulders',
      'Canopy solar relief','Canopy stepped fret','Canopy submerged cobble'],
    deck:['Canopy paving','Canopy dirt','Canopy wet sandbars','Canopy leaf mould','Canopy wet tunnel'],
    wood:['Canopy wood','Canopy expedition crate battens'],
    steel:['Canopy iron','Canopy pressed steel floor','Canopy relay warm alloy',
      'Canopy relay oxidised turquoise','Canopy gold'],
    sheet:['Canopy metal','Canopy relay teal sheet']
  },

};

// Periodic value noise. Wrap the lattice, including the neighbour on the far
// edge, so that both the pigment and its height derivatives survive repetition.
function hash(x,y,seed) {
  let h = Math.imul(x,1597334677) ^ Math.imul(y,3812015801) ^ seed;
  h = Math.imul(h ^ (h >>> 16),0x45d9f3b);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296 - .5;
}
const smooth = t => t*t*(3-2*t);
const unit = x => Math.min(1, Math.max(0,x));
function noise(u,v,w,h,seed) {
  const x=u*w, y=v*h, i=Math.floor(x), j=Math.floor(y);
  const a=smooth(x-i), b=smooth(y-j), k=(i+1)%w, l=(j+1)%h;
  return (1-b)*((1-a)*hash(i,j,seed)+a*hash(k,j,seed))+
          b*((1-a)*hash(i,l,seed)+a*hash(k,l,seed));
}

function bake(kind, size) {
  const n=size*size, height=new Float32Array(n);
  const field=kind==='field', wood=kind==='wood', sheet=kind==='sheet';
  const colour=field ? null : new Uint8ClampedArray(4*n), surface=new Uint8ClampedArray(4*n);
  for(let y=0;y<size;y++) for(let x=0;x<size;x++){
    const u=x/size, v=y/size, i=y*size+x, p=i*4;
    const grain=hash(x,y,54321);
    // Each octave uses a lattice with mean within 0.006 of neutral.
    const cloud=noise(u,v,4,4,8806)+.58*noise(u,v,9,9,6812)+.34*noise(u,v,19,19,2413)
      +.21*noise(u,v,43,43,31713)+.14*noise(u,v,97,97,41018)+.09*noise(u,v,213,213,1245);
    const patches=noise(u,v,7,7,6143)+.48*noise(u,v,16,16,17220)+.23*noise(u,v,53,53,24679);
    if(field){
      // XY hold slopes. ZW encode independent mineral and moisture fields.
      const pore=unit((-grain-.395)*11)*unit(.62-cloud);
      height[i]=.55*cloud+.26*noise(u,v,145,145,332)+.13*grain-.36*pore;
      surface[p+2]=255*(.5+.79*cloud+.09*grain-.14*pore);
      surface[p+3]=255*(.5+.87*patches+.16*cloud+.08*grain);
      continue;
    }
    // Machining lines are interrupted by wear. Sheet flutes match the original
    // Canopy panel (32 rolls per three-metre tile). Timber fibres run along V.
    const line=wood ? noise(u,v,173,6,377) : noise(u,v,6,205,111);
    const scratch=unit((-line-.28)*9)*unit(.7+patches);
    const pattern=wood ? Math.sin(Math.PI*2*(u*24+.55*noise(u,v,8,3,611))) :
      sheet ? Math.cos(Math.PI*64*u) : 0;
    height[i]=.11*cloud+.09*grain+.19*line-.29*scratch+(sheet ? .58 : .09)*pattern;
    surface[p+1]=255*(.835+.23*patches+.22*line+.09*grain-.25*scratch+.05*pattern);
    surface[p+3]=255;
    const albedo=244+16*cloud+10*grain+13*line-22*scratch+5*pattern;
    colour[p]=colour[p+1]=colour[p+2]=albedo;
    colour[p+3]=255;
  }
  const normal=field ? surface : new Uint8ClampedArray(4*n);
  for(let y=0;y<size;y++) for(let x=0;x<size;x++){
    const p=(y*size+x)*4;
    const dx=height[y*size+(x+size-1)%size]-height[y*size+(x+1)%size];
    const dy=height[((y+size-1)%size)*size+x]-height[((y+1)%size)*size+x];
    const z=1/Math.sqrt(1+dx*dx+dy*dy);
    normal[p]=127.5*(1+dx*z);
    normal[p+1]=127.5*(1+dy*z);
    if(!field){
      normal[p+2]=127.5*(1+z);
      normal[p+3]=255;
    }
  }
  return {colour,normal,surface};
}

function textureBank(T, stats) {
  const tiles=new Map(), textures=new Map();
  function get(kind,channel) {
    const key=kind+'-'+channel;
    if(textures.has(key)) return textures.get(key);
    const size=kind==='field'||kind==='sheet'?512:256;
    if(!tiles.has(kind)) tiles.set(kind,bake(kind,size));
    const data=new Uint8Array(tiles.get(kind)[channel].buffer);
    const texture=new T.DataTexture(data,size,size,T.RGBAFormat,T.UnsignedByteType);
    texture.name='surface-'+key;
    texture.colorSpace=channel==='colour'?T.SRGBColorSpace:T.NoColorSpace;
    texture.wrapS=texture.wrapT=T.RepeatWrapping;
    texture.magFilter=T.LinearFilter;
    texture.minFilter=T.LinearMipmapLinearFilter;
    texture.generateMipmaps=true;
    texture.anisotropy=stats.maxAF;
    texture.needsUpdate=true;
    textures.set(key,texture);
    stats.textures++;
    stats.mipBytes+=Math.round(data.byteLength*4/3);
    return texture;
  }
  return {get,finish(){
    // Only channels actually attached to the level need to remain resident.
    tiles.clear();
    return ()=>{for(const tex of textures.values()) tex.dispose();};
  }};
}

// The material owns pigment, AO, decals, relief and weather. Add broad patterns
// *after* the map's hooks, while the inputs to Three's physical BRDF are linear.
// Reconstruct world position from mvPosition to also cover instanced geometry.
const vertex='#include <project_vertex>';
const lighting='#include <lights_physical_fragment>';
const fragment=`
{
  vec2 metres = vSurfaceWorld.xz + vSurfaceWorld.y * vec2(.63,.81);
  vec4 deposit = texture2D(uSurfaceField, metres * .043);
  vec4 detail = texture2D(uSurfaceField, metres * .62 + vec2(.31,.57));
  float chalk = deposit.b - .5 + .32 * (detail.b - .5);
  float damp = smoothstep(.53,.91,deposit.a + (detail.a - .5) * .38);
  diffuseColor.rgb *= 1.0 + uFinish.x * chalk;
  // Centre the tint near the mean covered area to preserve scene exposure.
  float exposed = smoothstep(.08,.30,roughnessFactor);
  diffuseColor.rgb *= mix(vec3(1.0), uDepositTint, (damp - .22) * uFinish.y * exposed);
  roughnessFactor = clamp(roughnessFactor + uFinish.z * exposed * (.22 + chalk - damp), .045, 1.0);
  // Surface gradient of the oblique projection, with its normal component removed.
  vec2 slope = detail.rg * 2.0 - 1.0;
  vec3 delta = mat3(viewMatrix) * vec3(slope.x, dot(slope,vec2(.63,.81)), slope.y);
  normal = normalize(normal + (delta - normal * dot(delta,normal)) * uFinish.w * exposed);
}
`;
// Pigment variation, deposit coverage, roughness range and relief amplitude.
const response = {
  brick:[.42,.82,.12,.32], cement:[.41,.75,.17,.33], stone:[.44,.94,.13,.38],
  deck:[.37,.82,.18,.26], wet:[.23,.44,.045,.06], wood:[.28,.55,.11,.14],
  steel:[.24,.54,.13,.105], sheet:[.26,.64,.14,.11], enamel:[.16,.31,.085,.06]
};
const deposits = {
  harbour:[.73,.71,.66], sandstone:[.81,.69,.52], limestone:[.77,.71,.62], alpine:[.65,.73,.60],
  frost:[.73,.79,.85], marsh:[.56,.70,.46], dusk:[.65,.68,.74],
  tarmac:[.74,.72,.68], kowloon:[.61,.71,.73],
  canopy:[.60,.77,.49], terminal:[.78,.69,.57], monsoon:[.61,.74,.55]
};

function weather(material,field,tint,finish,stats) {
  const compile=material.onBeforeCompile, key=material.customProgramCacheKey();
  material.customProgramCacheKey=()=>key+'|surface-field-1';
  material.onBeforeCompile=function(shader,renderer) {
    compile.call(this,shader,renderer);
    if(!shader.vertexShader.includes(vertex)||!shader.fragmentShader.includes(lighting)){
      stats.skipped.push(material.name);
      return;
    }
    shader.uniforms.uSurfaceField={value:field};
    shader.uniforms.uDepositTint={value:tint};
    shader.uniforms.uFinish={value:finish};
    shader.vertexShader='varying vec3 vSurfaceWorld;\n'+shader.vertexShader.replace(vertex,
      vertex+'\n vSurfaceWorld = cameraPosition + mvPosition.xyz * mat3(viewMatrix);');
    shader.fragmentShader=`varying vec3 vSurfaceWorld;
      uniform sampler2D uSurfaceField;
      uniform vec3 uDepositTint;
      uniform vec4 uFinish;
    `+shader.fragmentShader.replace(lighting,fragment+lighting);
  };
  material.needsUpdate=true;
}

export function installSurfaces(G,map,stats) {
  const start=performance.now(), T=G.THREE;
  const info=stats.surfaces={materials:0,completed:0,textures:0,mipBytes:0,
    maxAF:G.renderer.capabilities.getMaxAnisotropy(),filtered:0,skipped:[]};
  const bank=textureBank(T,info), seen=new Set(), types=new Map();
  const port=G.ground?.kind==='harbor';
  const selection=port ? harbor : map.startsWith('mod-') ? community : finishes[map] ?? {};
  for(const [kind,names] of Object.entries(selection)){
    for(const name of names) types.set(name,kind);
  }
  const tint=new T.Vector3(...deposits[profileFor(map)]);
  function filter(texture){
    if(!texture || texture.isRenderTargetTexture || texture.anisotropy===info.maxAF) return;
    texture.anisotropy=info.maxAF;
    texture.needsUpdate=true;
    info.filtered++;
  }
  function apply(m,uv) {
    if(!m?.isMeshStandardMaterial || m.transparent || m.alphaTest || seen.has(m)) return;
    const name=map==='proving-grounds' ? m.name.replace(/^proving-lit-/,'') : m.name;
    const kind=m.userData?.cpFinish ?? types.get(name);
    if(!kind || (!uv && kind!=='wet')) return;
    seen.add(m);
    if(uv && (!m.map || (!m.normalMap && !m.bumpMap) || !m.roughnessMap)){
      const tile=kind==='wood'||kind==='sheet'?kind:'brushed';
      if(!m.map) m.map=bank.get(tile,'colour');
      if(!m.normalMap && !m.bumpMap){
        m.normalMap=bank.get(tile,'normal');
        if(tile==='sheet'||tile==='wood') m.normalMap.repeat.copy(m.map.repeat);
        m.normalScale.setScalar(tile==='sheet' ? .52 : .38);
      }
      if(!m.roughnessMap){
        m.roughnessMap=bank.get(tile,'surface');
        if(tile==='sheet'||tile==='wood') m.roughnessMap.repeat.copy(m.map.repeat);
        m.roughness=Math.min(1,m.roughness/.835);
      }
      info.completed++;
    }
    for(const tex of [m.map,m.normalMap,m.roughnessMap,m.metalnessMap,m.aoMap,m.bumpMap]) filter(tex);
    weather(m,bank.get('field','surface'),tint,new T.Vector4(...response[kind]),info);
    info.materials++;
  }
  G.scene.traverse(object=>{
    if(!object.isMesh || object.isSkinnedMesh) return;
    const uv=object.geometry?.attributes?.uv;
    if(Array.isArray(object.material)) object.material.forEach(m=>apply(m,uv));
    else apply(object.material,uv);
  });
  if(port || G.ground?.kind==='terminal'){
    filter(G.ground.uniforms.uDetail.value);
    filter(G.ground.uniforms.uDetailN.value);
  }
  info.bakeMs=Math.round((performance.now()-start)*10)/10;
  return bank.finish();
}
