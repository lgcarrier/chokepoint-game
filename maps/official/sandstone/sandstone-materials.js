import { createMasonryFinish } from '../../shared/masonry-finishes.js';

// A course of star tiles. U is the repeat along the moulding, V spans its
// width. Colour, joint relief and glaze wear all use the same cut pattern.
function sandstoneFaience(T) {
  const n=192,size=n*n*4,colour=new Uint8Array(size),normal=new Uint8Array(size);
  const surface=new Uint8Array(size),height=new Float32Array(n*n);
  let state=736;
  const roll=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const id=j*n+i,x=Math.abs((i+.5)/n-.5),y=Math.abs((j+.5)/n-.5);
    const star=Math.min(Math.max(x,y),Math.SQRT1_2*(x+y));
    const border=Math.abs(y-.437),diamond=.5-x+y;
    const joint=Math.min(Math.abs(star-.235),Math.abs(star-.178),Math.abs(star-.079),
      Math.abs(diamond-.144),Math.abs(border-.023),.5-x,.5-y);
    const cut=Math.min(1,joint*58),wear=roll(),mottle=8*Math.sin(23*x+Math.cos(y*22))+16*(wear-.5);
    const brass=border<.023||star<.079||diamond<.144;
    const rgb=brass?[223,157,74]:star<.178?[27,129,121]:star<.235?[242,221,168]:
      y>.46?[99,54,37]:[19,66,83];
    const intact=wear<.017?.42:cut;
    for(let k=0;k<3;k++)colour[id*4+k]=Math.max(0,Math.min(255,63+intact*(rgb[k]-63)+mottle));
    colour[id*4+3]=255;
    height[id]=.8*intact+.08*wear;
    surface.set([175+80*cut,225-116*intact+18*wear,0,255],id*4);
  }
  const sample=(i,j)=>height[((j+n)%n)*n+(i+n)%n];
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const x=sample(i-1,j)-sample(i+1,j),y=sample(i,j-1)-sample(i,j+1);
    const gain=127/Math.hypot(x,y,1);
    normal.set([128+x*gain,128+y*gain,128+gain,255],4*(j*n+i));
  }
  const texture=data=>{
    const map=new T.DataTexture(data,n,n,T.RGBAFormat);
    if(data===colour)map.colorSpace=T.SRGBColorSpace;
    map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=8;map.generateMipmaps=true;
    map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;map.needsUpdate=true;
    return map;
  };
  const orm=texture(surface);
  return new T.MeshStandardMaterial({name:'Sandstone · eight-point faience',vertexColors:true,side:T.DoubleSide,
    map:texture(colour),normalMap:texture(normal),roughnessMap:orm,aoMap:orm,roughness:1});
}

// Masonry' metre-scaled stone, road, timber and iron keep their original
// albedo, normals and packed roughness. Each variant shares the baked textures.
function createSandstoneMaterials(G) {
  const T=G.THREE;
  function finish(kind) {
    const m=createMasonryFinish(T,kind,true);
    // Native brushes have an extra floor-gap attribute. The new fortress
    // models its wall contact, cut stones and repairs in the static mesh.
    m.onBeforeCompile=()=>{};
    m.customProgramCacheKey=()=>'sandstone-masonry';
    return m;
  }
  function tint(source,color,name) {
    const m=source.clone();
    m.color.set(color);
    m.name='Sandstone · '+name;
    return m;
  }
  function pigment(name,color,roughness=.9,metalness=0) {
    return new T.MeshStandardMaterial({name:'Sandstone · '+name,color,roughness,metalness,
      vertexColors:true,side:T.DoubleSide});
  }
  const wall=finish('lime'),ashlar=finish('ashlar'),paving=finish('paving');
  const sand=finish('loose-sand'),wood=finish('wood'),iron=finish('metal'),cliff=finish('sandstone');
  for(const [m,scale,bump] of [[paving,1.27,.82],[ashlar,1.08,.87],[wall,1.27,.87],[cliff,1.19,.86]]){
    for(const texture of new Set([m.map,m.normalMap,m.roughnessMap]))texture.repeat.multiplyScalar(scale);
    m.normalScale.setScalar(bump);
  }
  wall.color.setRGB(1.01,.92,.84);
  const cutStone=finish('dressed-block');
  const limestone=tint(cutStone,0xfff2db,'sunlit limestone');
  // The survey passes the local height above each wall foot in the V channel.
  // Tower blocks and arch segments use a separate unmasked lime finish.
  const stucco=tint(wall,0xfffbf3,'tower limewash');
  wall.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 fortPosition; varying float fortGap;\n'+shader.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\n fortPosition=position;fortGap=uv.y;');
    shader.fragmentShader=`varying vec3 fortPosition; varying float fortGap;
      float fortHash(vec2 p){return fract(sin(mod(dot(p,vec2(127.1,311.7)),3.14159))*43758.55);}
      float fortNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        return mix(mix(fortHash(i),fortHash(i+vec2(1.,0.)),f.x),
          mix(fortHash(i+vec2(0.,1.)),fortHash(i+1.),f.x),f.y);}
    `+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
      vec2 w=vec2(fortPosition.x+fortPosition.z,fortPosition.y);
      float cloud=fortNoise(w*vec2(.36,.57)),streak=fortNoise(w*vec2(1.8,.26)),grit=fortNoise(w*7.);
      float foot=1.-smoothstep(.28,.64+.48*grit+.21*cloud,fortGap);
      float loss=smoothstep(.615,.72,.44*cloud+.30*fortNoise(w*1.8)+.26*grit+.06*foot);
      vec2 bonds=w*vec2(1.90,4.25);bonds.x+=mod(floor(bonds.y),2.)*.51+.07*grit;
      vec2 joint=min(fract(bonds),1.-fract(bonds));
      float mortar=1.-smoothstep(.012,.09,min(joint.x,joint.y));
      float quarry=fortHash(floor(bonds));
      vec3 stoneGrain=vec3(.79,.75,.69)*(.78+.44*quarry)*(1.-.30*mortar);
      diffuseColor.rgb*=mix(vec3(1.),stoneGrain,loss)*(.87+.20*cloud+.055*grit);
      diffuseColor.rgb*=1.-smoothstep(.52,.84,streak)*.14;
      diffuseColor.rgb*=mix(vec3(1.),vec3(.76,.62,.52),foot*(.65+.35*grit));
    `);
  };
  wall.customProgramCacheKey=()=>'sandstone-weathered-lime';
  wood.color.set(0xe2c6ae);
  const kit={
    wall,ashlar,paving,sand,wood,iron,cliff,limestone,stucco,
    mosaic:sandstoneFaience(T),
    freight:tint(wood,0xd0e6c2,'olive shipping boards'),
    hub:pigment('dull chrome',0x817f73,.42,.47),
    sienna:tint(cutStone,0xecad88,'burnt sienna'),
    quarry:tint(cutStone,0xe9dac0,'sawn blocks'),
    brass:pigment('hammered brass',0xd59a4c,.39,.52),
    verdigris:tint(cutStone,0x49baa8,'copper green'),
    oxide:tint(cutStone,0xde7a54,'fired clay'),
    shutter:tint(wood,0x64cdd4,'painted cedar'),
    leaves:pigment('vine leaves',0x50743c,.93),
    blossom:pigment('bougainvillea',0xcd3f63,.85),
    lowerSand:tint(sand,0xe0c9ad,'packed underpass sand'),
    vaultStone:tint(paving,0xbbaea3,'tunnel paving'),
    darkStone:tint(ashlar,0x938077,'weathered kickplate'),
    paleStone:tint(ashlar,0xf5eada,'dressed arch blocks'),
    domeStone:tint(ashlar,0xdfddd0,'bleached dome shell'),
    domeJoint:tint(ashlar,0x827c70,'exposed dome core'),
    recess:tint(wood,0x685c52,'shutter recess'),
    insetStone:tint(ashlar,0xb5a187,'recessed masonry'),
    breachedStone:tint(ashlar,0xb99b7d,'exposed rubble core'),
    metal:tint(iron,0xd4c6a5,'oiled steel'),
    carBlue:pigment('dusty blue enamel',0x576c71,.74,.23),
    carOlive:pigment('faded lorry enamel',0x6d7055,.83,.18),
    salvagePaint:tint(iron,0xe6b698,'oxidized saloon body'),
    windshield:pigment('dusty glazing',0x42585c,.38,.26),
    salvageGlass:pigment('sand-etched glazing',0x454f4e,.83,.06),
    rubber:pigment('aged tyres',0x322f2c,.96),
    red:pigment('unlit tail lights',0x964a38,.68),
    chalk:pigment('ivory lamp glass',0xc8bca0,.58),
    frame:tint(iron,0xa89c88,'window frame'),
    cloth:pigment('truck canvas',0x858369,.97),
    awning:tint(cutStone,0xea774e,'madder canvas'),
    ember:pigment('oil lantern glass',0xf1bb75,.74),
  };
  kit.buttressBase=kit.darkStone;
  kit.ember.emissive.setHex(0xffba63);kit.ember.emissiveIntensity=1.55;
  // A coarsely woven, rag-edged cargo net. Alpha testing lets the canopy cast
  // dappled shade and keeps the dome, skyline and poles visible through it.
  const n=192,net=new Uint8Array(n*n*4);
  let state=3157;
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    state=(Math.imul(state,1664525)+1013904223)>>>0;
    const sx=Math.sin(x*Math.PI/48),sy=Math.cos(y*Math.PI/32);
    const patch=Math.sin(x*Math.PI/24+sy)+Math.cos(y*Math.PI/24+sx*2);
    const cellX=(x+Math.round(1.6*sy)+n)%12,cellY=(y+Math.round(1.8*sx)+n)%12;
    const weave=cellX<1.6||cellY<1.6;
    const rag=Math.sin((x+y)*Math.PI/6)*.12+patch+Math.cos(x*Math.PI/12+sy*3)*.30;
    const grain=(state/4294967296-.5)*17,value=(patch+.5)*13+grain+(weave?9:0);
    net.set([90+value,86+value,62+value,weave||rag>.38?255:0],(y*n+x)*4);
  }
  const map=new T.DataTexture(net,n,n,T.RGBAFormat);
  map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;
  map.repeat.setScalar(.62);map.generateMipmaps=true;map.minFilter=T.LinearMipmapLinearFilter;
  map.magFilter=T.LinearFilter;map.anisotropy=4;map.needsUpdate=true;
  kit.net=pigment('woven supply canopy',0xffffff,.99);
  kit.net.map=map;kit.net.alphaTest=.43;
  kit.freight.color.setRGB(.64,1.13,.89);
  kit.shutter.color.setRGB(.09,1.25,2.13);
  kit.verdigris.color.setRGB(.065,.58,.86);
  kit.verdigris.roughness=.61;
  kit.shutter.roughness=.82;
  cliff.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 rockP;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n rockP=position;');
    shader.fragmentShader='varying vec3 rockP;\n'+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
      float drift=rockP.x*.65+rockP.z*.38;
      float beds=rockP.y*2.7+.44*sin(drift)+.22*sin(drift*2.47)+.038*sin(16.*drift);
      float seam=1.-smoothstep(.009,.088,abs(fract(beds)-.5));
      diffuseColor.rgb*=vec3(1.,.956,.86)*(.99+.058*cos(6.28*beds)+.07*sin(2.52*beds)-.135*seam);
    `);
  };
  cliff.customProgramCacheKey=()=>'sandstone-strata';
  for(const m of [kit.windshield,kit.salvageGlass]){
    m.onBeforeCompile=shader=>{
      shader.vertexShader='varying vec3 autoP;\n'+shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\n autoP=position;');
      shader.fragmentShader='varying vec3 autoP;\n'+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
        vec3 v=normalize(autoP-cameraPosition);
        float skyline=smoothstep(-.05,.12,v.y-.05*sin(v.x*18.)+.04*cos(27.*v.z));
        diffuseColor.rgb*=mix(vec3(.47,.46,.45),vec3(1.45,1.77,2.),skyline);
      `);
    };
    m.customProgramCacheKey=()=>'sandstone-glass';
  }
  return kit;
}

// Static footprints in map metres. The upper and lower paths overlap at Mid,
// so their occlusion is kept in separate channels. Blue marks drift edges.
function sandstoneContacts(T,layout) {
  const n=1024,px=n/104,data=new Uint8Array(n*n*4);
  function stamp(x,z,w,d,channel,spread,strength) {
    const X=(x+2)*px,Z=(z+2)*px,rx=w*px/2,rz=d*px/2,pad=spread*px;
    for(let j=Math.max(0,Math.floor(Z-rz-pad));j<Math.min(n,Z+rz+pad);j++)
      for(let i=Math.max(0,Math.floor(X-rx-pad));i<Math.min(n,X+rx+pad);i++){
        const dx=Math.max(0,Math.abs(i+.5-X)-rx),dz=Math.max(0,Math.abs(j+.5-Z)-rz);
        const m=Math.max(0,1-Math.sqrt(dx*dx+dz*dz)/pad);
        const k=(j*n+i)*4+channel;
        data[k]=Math.max(data[k],255*strength*m*m);
      }
  }
  for(const {position:[x,y,z],size:[w,h,d],kind} of layout.props){
    if(kind==='canopy'||kind==='tower'||y>3.51)continue;
    const vehicle=kind==='truck'||kind==='sedan';
    stamp(x,z,w*.94,d*.94,y<0?1:0,vehicle?.72:.45,vehicle?.87:.76);
  }
  for(const w of layout.walls){
    if(w.scarp)continue;
    const dx=w.x1-w.x0,dz=w.z1-w.z0;
    stamp(w.x0+dx/2,w.z0+dz/2,dx+(w.axis==='z'?w.depth:0),dz+(w.axis==='x'?w.depth:0),
      w.y0<0||w.y1<0?1:0,.52,.51);
  }
  for(const {min:a,max:b} of layout.doors)stamp((a[0]+b[0])/2,(a[2]+b[2])/2,b[0]-a[0],b[2]-a[2],0,.32,.76);
  for(const [x,z,w,d] of [[16.5,38,11,0],[82,32,8,0],[33,72,6,0],[82,85,8,0],[54,18.5,0,7],[63,29,6,0]])
    stamp(x,z,w,d,2,1.55,1);
  const map=new T.DataTexture(data,n,n,T.RGBAFormat);
  map.minFilter=map.magFilter=T.LinearFilter;map.needsUpdate=true;
  return map;
}

export { createSandstoneMaterials, sandstoneContacts };
