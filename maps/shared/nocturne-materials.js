import { createIndustrialMaterials } from './terracotta-materials.js';
import { createMasonryFinish } from './masonry-finishes.js';
import { villageProceduralFinish } from './village-procedural-finishes.js';

// Reuse the playable village and desert finishes. Their metre-scaled albedo,
// normal and roughness maps are shared by every patch of matching stonework.
function createNocturneMaterials(G, hd=false) {
  const T = G.THREE;
  const courtyard = createIndustrialMaterials(T, false);
  function stone(kind, name, r, g, b) {
    const mat = createMasonryFinish(T, kind, hd);
    mat.name = 'nocturne-' + name;
    mat.color.setRGB(r, g, b);
    // Nocturne models contact with the continuous stone plinth. Its geometry
    // doesn't carry the imported map's wall-to-floor attribute.
    mat.onBeforeCompile = () => {};
    mat.customProgramCacheKey = () => 'nocturne-stone-v1';
    return mat;
  }
  function pigment(name, color, options = {}) {
    return new T.MeshStandardMaterial({name:'nocturne-' + name, color, roughness:.88,
      vertexColors:true, side:T.DoubleSide, ...options});
  }
  const timber = villageProceduralFinish('oldWood', hd ? [512, 1024] : [256, 512]);
  const grain = new T.CanvasTexture(timber.canvas);
  const relief = new T.CanvasTexture(timber.heightCanvas);
  grain.colorSpace = T.SRGBColorSpace;
  for (const texture of [grain, relief]) {
    texture.wrapS = texture.wrapT = T.RepeatWrapping;
    texture.repeat.set(1 / 1.85, 1 / 3.7);
    texture.anisotropy = hd ? 8 : 4;
  }
  const roof = courtyard.get('', 'roof');
  roof.name = 'nocturne-terracotta-terracotta';
  roof.map.repeat.set(.54, .54);
  roof.color.setRGB(.8, .77, .81);
  const kit = {
    limestone: stone('ashlar','limestone',1.18,1.40,1.58),
    plaster: stone('lime','limewash',1.06,1.25,1.49),
    cobble: stone('paving','cobbles',.70,.80,.92),
    darkStone: hd ? null : stone('ashlar','basalt-plinth',.39,.46,.56),
    cliff: stone('sandstone','river-cut',1.08,1.16,1.31),
    gravel: stone('packed-earth','garden-gravel',.68,.77,.73),
    wood: pigment('village-oak',0xc6a183,{map:grain,bumpMap:relief,bumpScale:.008,roughnessMap:relief}),
    terracotta: roof,
    shutter: pigment('painted-shutter',0x647984),
    iron: pigment('wrought-iron',0x373c40,{metalness:.39,roughness:.62}),
    shadow: pigment('window-recess',0x292d34),
    glass: pigment('window-glass',0x546979,{metalness:.35,roughness:.34}),
    windowLit: pigment('lit-curtain',0xefbc77,{emissive:0xf69c48,emissiveIntensity:.48}),
    lantern: pigment('opal-lantern',0xffdfac,{emissive:0xffc276,emissiveIntensity:2.25}),
    water: pigment('fountain-water',0x4b7283,{metalness:.42,roughness:.22}),
    foam: pigment('fountain-ripples',0x98b5be,{roughness:.34,metalness:.15}),
    foliage: pigment('cypress-foliage',0x435348),
    ochre: pigment('ochre-render',0xbea389),
    tileEdge: pigment('tile-nose',0x9c6c57),
  };
  // Weathered village setts inherit the mineral pigment from Masonry.
  // Individual rounded shoulders, chipped joints, varied granite blocks and
  // tightly spaced courses keep the tread scale legible up close.
  const resolution=hd?768:512,rows=16,columns=12,paint=new Uint8Array(resolution*resolution*4),heights=new Float32Array(resolution*resolution);
  const orm=hd?new Uint8Array(paint.length):null;
  const inherited=kit.cobble.map.image, dst=new Uint8Array(paint.length);
  function hash(x,y,seed){
    let n=Math.imul(x+79,1597334677)^Math.imul(y+29,3812015801)^seed;
    n=Math.imul(n^(n>>>17),2246822519);return((n^(n>>>13))>>>0)/4294967296;
  }
  const mod=(v,n)=>(v%n+n)%n;
  for(let z=0;z<resolution;z++)for(let x=0;x<resolution;x++){
    const u=x/resolution,v=z/resolution;
    const zz=v*rows+.045*Math.sin(u*Math.PI*8)+.022*Math.sin(u*Math.PI*18+4*Math.PI*v),r=Math.floor(zz),row=mod(r,rows);
    const xx=u*columns+((hd?row:r)%2)*.48+.085*Math.sin(v*6*Math.PI+row*.65),cell=Math.floor(xx);
    const boundary=k=>k+(hash(mod(k,columns),row,125)-.5)*.49;
    let col=cell;if(xx<boundary(col))col--;else if(xx>boundary(col+1))col++;
    const w=boundary(col+1)-boundary(col),horizontal=(xx-boundary(col))/w,vertical=zz-r;
    const localId=hash(mod(col,columns),row,367),grain=hash(x,z,15);
    const qx=(Math.abs(horizontal-.5)-.41)*1.38,qz=Math.abs(vertical-.5)-.38;
    const distance=.09-Math.hypot(Math.max(0,qx),Math.max(0,qz))-Math.min(0,Math.max(qx,qz))+(grain-.5)*.037;
    const t=Math.max(0,Math.min(1,distance/.13)),round=t*t*(3-2*t);
    const oldPixel=4*(Math.floor(z*inherited.height/resolution)*inherited.width+Math.floor(x*inherited.width/resolution));
    const inheritedTone=(inherited.data[oldPixel]-157)*.36;
    const joint=114+(grain-.5)*21;
    const granite=146+48*(localId-.5)+inheritedTone+18*(grain-.5);
    const tone=joint+(granite-joint)*round;
    const j=4*(z*resolution+x);paint.set([tone+2,tone+1,tone-1+5*(localId-.5),255],j);
    heights[z*resolution+x]=round*.008+(grain-.5)*.0015;
    if(hd){
      const nick=hash(x>>2,z>>2,413), crystal=hash(x>>1,z>>1,92);
      const wear=Math.max(0,Math.min(1,(distance+.027-.045*nick**5)/.105));
      const crown=wear*wear*(3-2*wear);
      const patina=hash(mod(col,columns),row,869);
      const sediment=(crystal-.5)*16+(grain-.5)*22+inheritedTone*1.7;
      const grey=91+sediment+crown*(41+59*(localId-.5)+14*(nick-.5));
      paint.set([grey+18*patina,grey+6,grey+12-17*patina,255],j);
      heights[j>>2]=crown*(.009+.004*localId+.0014*nick)+.0012*grain+.0007*crystal;
      orm.set([139+116*crown,232-crown*(57+75*patina)+14*grain,0,255],j);
    }
  }
  for(let z=0;z<resolution;z++)for(let x=0;x<resolution;x++){
    const h=(i,j)=>heights[mod(j,resolution)*resolution+mod(i,resolution)];
    const dx=(h(x+1,z)-h(x-1,z))*resolution/6,dz=(h(x,z+1)-h(x,z-1))*resolution/6;
    const n=Math.hypot(dx,dz,1);dst.set([127.5-127.5*dx/n,127.5+(hd?-1:1)*127.5*dz/n,127.5+127.5/n,255],4*(z*resolution+x));
  }
  function settTexture(pixels,color){
    const texture=new T.DataTexture(pixels,resolution,resolution,T.RGBAFormat);
    if(color)texture.colorSpace=T.SRGBColorSpace;
    texture.magFilter=T.LinearFilter;texture.minFilter=T.LinearMipmapLinearFilter;texture.generateMipmaps=true;
    texture.wrapS=texture.wrapT=T.RepeatWrapping;texture.repeat.setScalar(1/3.25);texture.anisotropy=hd?8:6;texture.needsUpdate=true;
    return texture;
  }
  kit.cobble.map=settTexture(paint,true);kit.cobble.normalMap=settTexture(dst,false);
  for(const key of ['roughnessMap','aoMap','metalnessMap'])kit.cobble[key]=null;
  kit.cobble.metalness=.04;kit.cobble.roughness=.78;kit.cobble.color.setRGB(.83,.87,.95);
  if(hd){
    kit.cobble.aoMap=kit.cobble.roughnessMap=settTexture(orm,false);
    kit.cobble.roughness=1;kit.cobble.metalness=0;
    kit.darkStone=kit.limestone.clone();
    kit.darkStone.name='nocturne-basalt-plinth';
    kit.darkStone.color.setRGB(.48,.60,.74);
    kit.darkStone.customProgramCacheKey=kit.limestone.customProgramCacheKey;
    kit.limestone.color.setRGB(1.16,1.54,1.94);
    kit.plaster.color.setRGB(1.04,1.15,1.34);
    kit.wood.color.setRGB(.89,.68,.55);
    kit.shutter.color.setHex(0x46747b);
    kit.windowLit.emissiveIntensity=1.02;
    kit.lantern.emissiveIntensity=4.8;
    kit.brass=pigment('antique-brass',0xefaf59,{metalness:.48,roughness:.36});
    kit.enamel=pigment('verdigris',0x28565a,{metalness:.28,roughness:.5});
    kit.wine=pigment('madder',0x9a3544);
    kit.marble=pigment('carved-stone',0xfff4ea,{map:kit.plaster.map,normalMap:kit.plaster.normalMap,
      roughnessMap:kit.plaster.roughnessMap});
    kit.lemon=pigment('citron',0xfab73b);
    kit.tomato=pigment('tomato',0xca4123);
    kit.leaf=pigment('vine-leaf',0x73934c);
    kit.bloom=pigment('geranium',0xf54864,{emissive:0xab142a,emissiveIntensity:.28});
    kit.goldLight=pigment('festoon',0xffdc94,{emissive:0xffab43,emissiveIntensity:9});
    kit.water.color.setHex(0x31788b);
    kit.water.roughness=.16;
    kit.foam.emissive.setHex(0x386679);
    kit.terracotta.map.anisotropy=8;
  }
  kit.cliff.customProgramCacheKey=()=>'nocturne-strata-v1';
  kit.cliff.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 quarryPos;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nquarryPos=(modelMatrix*vec4(transformed,1.)).xyz;');
    shader.fragmentShader=`varying vec3 quarryPos;
      float quarryHash(vec2 p){return fract(sin(dot(p,vec2(89.17,37.85)))*13751.273);}
      float quarryNoise(vec2 p){vec2 i=floor(p),t=fract(p);t=t*t*(3.-2.*t);
        return mix(mix(quarryHash(i),quarryHash(i+vec2(1.,0.)),t.x),mix(quarryHash(i+vec2(0.,1.)),quarryHash(i+vec2(1.,1.)),t.x),t.y);}
      `+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
        vec2 strata=vec2(.81*quarryPos.x+.58*quarryPos.z,quarryPos.y-.12*quarryPos.x+.18*quarryPos.z);
        float inclusion=quarryNoise(strata*.82),grain=quarryNoise(strata*9.8);
        float beds=fract(strata.y*2.6+.58*inclusion+.23*grain);
        float seam=1.-smoothstep(.018,.12,min(beds,1.-beds));
        vec3 slate=mix(vec3(.20,.208,.207),vec3(.47,.44,.38),inclusion*.78+grain*.22);
        diffuseColor.rgb=mix(slate,diffuseColor.rgb,.28)*(1.-.39*seam)+vec3(.04,.046,.048)*smoothstep(.77,.9,grain);
      `);
  };
  return kit;
}

export { createNocturneMaterials };
