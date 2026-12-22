import { createNocturneMaterials } from './nocturne-materials.js';
import { villageDetailRecipe } from './village-detail-recipes.js';

// One quarry cut drives pigment, metre-scaled tangent normals and packed
// occlusion / roughness / non-metal. All noise periods close at the tile edges.
function cloisterQuarry(T, paving) {
  const size=1024, mask=size-1, span=paving?5.4:4.8;
  const pigment=new Uint8ClampedArray(size*size*4),normal=new Uint8Array(pigment.length);
  const orm=new Uint8ClampedArray(pigment.length),height=new Float32Array(size*size);
  let seed=paving?1038:18062;
  const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const field=Float32Array.from({length:65536},rnd);
  function noise(x,y,period) {
    const a=x*period/size,b=y*period/size,i=Math.floor(a),j=Math.floor(b);
    const s=a-i,t=b-j,u=s*s*(3-2*s),v=t*t*(3-2*t);
    const l=i&(period-1),r=(i+1)&(period-1),top=(j&(period-1))*256,bot=((j+1)&(period-1))*256;
    return (field[l+top]*(1-u)+field[r+top]*u)*(1-v)+(field[l+bot]*(1-u)+field[r+bot]*u)*v;
  }
  const smooth=t=>t<0?0:t>1?1:t*t*(3-2*t);
  const rows=paving?[140,107,167,112,132,106,145,115]:[88,103,69,87,93,78,86,105,76,77,74,88];
  const courses=[];
  let base=0;
  for(const [j,h] of rows.entries()){
    const cols=paving?5+j%3:6+j%3,step=size/cols,offset=(j%2)*.49*step;
    const edges=Array.from({length:cols},(_,i)=>offset+(i-.24+.48*rnd())*step);
    const blocks=edges.map((a,i)=>({a,b:edges[i+1]??(edges[0]+size),tint:rnd(),iron:rnd(),cut:2+rnd()*6,polish:rnd()}));
    for(let y=0;y<h;y++)courses.push({base,h,blocks,first:edges[0]});
    base+=h;
  }
  if(base!==size)throw Error('Incomplete limestone courses');
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const index=y*size+x,k=index*4;
    const cloud=noise(x,y,8),fossil=noise(x,y,32),chip=noise(x,y,128),sand=rnd();
    const warp=(fossil-.5)*3+(chip-.5)*2;
    const v=(y+warp+size)%size, row=courses[v|0];
    let u=x+2.5*(noise(y,x,32)-.5)+1.8*(chip-.5);
    if(u<row.first)u+=size;
    if(u>=row.first+size)u-=size;
    let block=row.blocks[0];
    for(let i=1;u>=block.b && i<row.blocks.length;i++)block=row.blocks[i];
    const dx=Math.max(block.a-u,u-block.b)+block.cut,dy=Math.abs(v-row.base-row.h/2)-row.h*.5+block.cut;
    const edge=block.cut-Math.hypot(Math.max(dx,0),Math.max(dy,0))-Math.min(0,Math.max(dx,dy));
    const d=edge+(sand-.5)*1.06-5.3*chip**7;
    const top=smooth((d+.2)/4.9), bevel=smooth((d-1)/9.5);
    const grain=(sand-.5)*16+(chip-.5)*17+(fossil-.5)*21+(cloud-.5)*27;
    const pits=smooth((noise(x,y,256)+.26*sand-.94)*6);
    const vein=Math.abs(noise(x+fossil*9,y*4+cloud*11,8)-.52);
    const shell=(1-smooth(vein*28))*fossil;
    const rock=(paving?160:191)+(block.tint-.5)*(paving?47:37)+grain-30*pits+shell*23;
    const face=rock*top+((paving?109:141)+grain*.65)*(1-top)+10*(top-bevel);
    pigment[k]=face+top*(paving?5:9)+block.iron*6;
    pigment[k+1]=face+2;
    pigment[k+2]=face-top*((paving?5:11)+block.iron*15);
    pigment[k+3]=255;
    height[index]=top*.004+bevel*.0038+.003*fossil+.0016*chip+.00074*sand-.0018*pits+.00048*shell;
    orm[k]=173+82*top-pits*32;
    orm[k+1]=240-top*((paving?46:22)+block.polish*43)+(cloud-.5)*32+8*pits;
    orm[k+3]=255;
  }
  const gain=size/(span*2);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const k=(y*size+x)*4;
    const a=(height[y*size+((x-1)&mask)]-height[y*size+((x+1)&mask)])*gain;
    const b=(height[((y-1)&mask)*size+x]-height[((y+1)&mask)*size+x])*gain;
    const f=127.5/Math.hypot(a,b,1);
    normal[k]=128+a*f;normal[k+1]=128+b*f;normal[k+2]=127.5+f;normal[k+3]=255;
  }
  const name=paving?'cloister-flagstones':'cloister-cut-limestone';
  function plate(data,channel) {
    const texture=new T.DataTexture(new Uint8Array(data.buffer),size,size,T.RGBAFormat);
    texture.name=name+'-'+channel;
    if(channel==='pigment')texture.colorSpace=T.SRGBColorSpace;
    texture.magFilter=T.LinearFilter;texture.minFilter=T.LinearMipmapLinearFilter;
    texture.wrapS=texture.wrapT=T.RepeatWrapping;texture.generateMipmaps=true;
    texture.repeat.setScalar(1/span);texture.anisotropy=8;texture.needsUpdate=true;
    return texture;
  }
  const packed=plate(orm,'orm');
  return new T.MeshStandardMaterial({name,map:plate(pigment,'pigment'),normalMap:plate(normal,'normal'),
    aoMap:packed,roughnessMap:packed,roughness:1,metalness:0,side:T.DoubleSide,vertexColors:true});
}

function createCloisterMaterials(G) {
  const T=G.THREE,kit=createNocturneMaterials(G,true);
  kit.limestone=cloisterQuarry(T,false);
  kit.flagstone=cloisterQuarry(T,true);
  // Local trim palette also works with the original village kit.
  function finish(name,color,options={}){
    return new T.MeshStandardMaterial({name:'cloister-'+name,color,vertexColors:true,
      roughness:.82,side:T.DoubleSide,...options});
  }
  kit.brass=finish('aged-brass',0xe9ad54,{metalness:.52,roughness:.36});
  kit.enamel=finish('majolica',0x236164,{metalness:.18,roughness:.33});
  kit.marble=finish('travertine',0xfff1da,{map:kit.plaster.map,normalMap:kit.plaster.normalMap,roughnessMap:kit.plaster.roughnessMap});
  kit.wine=finish('madder',0x962f40);
  kit.shutter.color.setHex(0x356964);
  kit.lantern.emissiveIntensity=4.3;
  kit.glass.color.setHex(0x426063);
  kit.iron.color.setHex(0x333233);
  kit.cellar=kit.limestone.clone();kit.cellar.name='cloister-cellar-limestone';kit.cellar.color.setRGB(.85,.77,.66);
  kit.cellarFloor=kit.flagstone.clone();kit.cellarFloor.name='cloister-cellar-flags';kit.cellarFloor.color.setRGB(.78,.72,.62);
  kit.darkStone.color.setRGB(.49,.54,.57);
  // Wine cellar props retain Village's cradle and tap, with Village's original
  // registered end-grain and stave artwork on their respective surfaces.
  for(const [slot,recipe] of [['staves','wBarrelSide'],['caskHead','wBarrelTop']]){
    const plate=villageDetailRecipe(recipe,[512,512]),map=new T.CanvasTexture(plate.canvas);
    map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
    const relief=new T.CanvasTexture(plate.heightCanvas);
    relief.anisotropy=8;
    kit[slot]=new T.MeshStandardMaterial({name:'cloister-'+slot,map,color:0xffdfb5,
      metalness:0,roughness:1,bumpMap:relief,bumpScale:plate.relief,roughnessMap:relief,vertexColors:true,side:T.DoubleSide});
  }
  // Nocturne's outcrop shader is tuned for a dark stream bank. Preserve its
  // native PBR channels and use a broader, quieter limestone bedding profile.
  kit.cliff.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 cloisterCliffPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ncloisterCliffPoint=(modelMatrix*vec4(transformed,1.)).xyz;');
    shader.fragmentShader='varying vec3 cloisterCliffPoint;\n'+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
      vec3 stone=cloisterCliffPoint;
      float drift=sin(stone.x*.23+stone.z*.17)*.19+cos(stone.z*.55-stone.x*.39)*.06;
      float lamina=fract((stone.y+drift)*.92);
      float seam=1.-smoothstep(.018,.080,min(lamina,1.-lamina));
      float damp=1.-smoothstep(-7.65,-5.72,stone.y+drift);
      float mineral=.5+.5*sin(stone.y*1.5+stone.z*.20+stone.x*.13+drift);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.71,.67,.53),.34+.10*mineral)*(1.-.24*seam);
      diffuseColor.rgb*=mix(vec3(1.),vec3(.51,.58,.58),damp);`);
  };
  kit.cliff.customProgramCacheKey=()=>'cloister-coast-pbr';
  kit.cliff.color.setRGB(.97,1.09,1.18);
  kit.terracotta.color.setRGB(1.04,.85,.70);
  kit.terracotta.map.repeat.set(.49,.47);
  kit.tileEdge.color.setHex(0xad603b);
  kit.plaster.color.setRGB(1.01,1.15,1.28);
  kit.water.color.setHex(0x207783);
  kit.water.normalMap=kit.plaster.normalMap;
  kit.water.normalScale.set(1.08,1.08);
  kit.water.roughness=.215;kit.water.metalness=.24;
  kit.bronze=new T.MeshStandardMaterial({name:'cloister-aged-bell-bronze',color:0x887149,metalness:.62,roughness:.48,vertexColors:true});
  kit.sitePaint=new T.MeshStandardMaterial({name:'cloister-oxide-paint',color:0x975442,roughness:.94,vertexColors:true});
  kit.moss=new T.MeshStandardMaterial({name:'cloister-rock-lichen',color:0x7c8053,roughness:.97,vertexColors:true});
  return kit;
}

export { createCloisterMaterials };
