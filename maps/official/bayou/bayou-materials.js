import { matchMaterial } from '../../shared/industrial-materials.js';
import { createMasonryFinish } from '../../shared/masonry-finishes.js';
import { bayouFinish } from './bayou-finishes.js';
import { bayouCypressBark, bayouPlantAtlas } from './bayou-wetlands.js';

// All architectural finishes share the original metre-scale material banks.
// The botanical cutouts are drawn once, at startup, into a mipmapped atlas.
function bayouRandom(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function createBayouMaterials(G) {
  const T=G.THREE;
  const depot=(name,tint,inside=false,options)=>{
    const mat=matchMaterial(G,name,inside,false,options);
    if(tint)mat.color.set(tint);
    return mat;
  };
  const solid=(color,roughness=.9,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness,vertexColors:true});
  const earth=createMasonryFinish(T,'packed-earth',true),stone=createMasonryFinish(T,'ashlar',true);
  earth.color.set(0xc7c4b6);stone.color.set(0x929e93);
  stone.onBeforeCompile=()=>{};stone.customProgramCacheKey=()=>'bayou-kickplate';
  const wood=bayouFinish(T,'deck'),siding=bayouFinish(T,'siding'),tin=bayouFinish(T,'zinc');
  const timber=wood.clone(),wet=wood.clone();
  wood.color.set(0xe5dcd0);timber.color.set(0xeabf9a);wet.color.set(0x91a08d);
  const kit={wood,timber,siding,mud:earth,wet,
    stone:depot('concrete_dirty',0x999888),trim:stone,tin,plate:bayouFinish(T,'plate'),
    roof:depot('corrugated_roof',0xc2c2b4,true),rust:depot('steel_rust',0xbb8566),zinc:depot('steel_galv',0xa7b2ab),
    steel:depot('steel_worn',0xb3bab0),paint:solid(0x596653,.79,.13),
    brass:solid(0xd5a052,.44,.58),glow:solid(0xffdb92,.31),
    rope:solid(0x947f56),bark:bayouCypressBark(T),leaf:bayouPlantAtlas(T),reed:solid(0x7e824a),
    moss:solid(0x738253),cut:solid(0xc39e64),ink:solid(0x29342c)};
  kit.upright=siding.clone();kit.upright.color.set(0xc6a67d);
  kit.glow.emissive.setRGB(4.4,1.78,.46);
  const enamel=bayouFinish(T,'enamel');
  for(const [key,color] of [['red',0xb13c27],['teal',0x236264],['ivory',0xffe8b9]]){
    const mat=enamel.clone();mat.color.set(color);kit[key]=mat;
  }
  // Saw marks and annual rings on the cut ends use board-local UVs.
  kit.cut.map=siding.map;
  kit.cut.customProgramCacheKey=()=>'bayou-endgrain';
  kit.cut.onBeforeCompile=s=>{
    s.vertexShader='varying vec2 cutUV;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ncutUV=uv;');
    s.fragmentShader='varying vec2 cutUV;\n'+s.fragmentShader.replace('#include <map_fragment>',`
      float offset=fract(dot(floor(cutUV),vec2(.276,.719)));
      vec2 cutPoint=(fract(cutUV)-vec2(.34+.42*offset,.21+.55*offset))*vec2(1.,.49);
      float scuff=texture2D(map,vMapUv*.37).r;
      float angle=length(cutPoint)*104.+scuff*2.+offset*4.;
      diffuseColor.rgb*=.68+.5*scuff+.16*sin(angle)+.075*sin(angle*2.5);
    `);
  };
  // The long wall UV starts at each brush's own floor, on both faces.
  // Break up the waterline with streaks and tide marks on zinc and cypress.
  for(const [key,base,tint] of [['shed',siding,0xb67645],['ferry',siding,0x327474],
      ['ranger',siding,0x4e7865],['bridge',siding,0xa23e2d],['sheet',tin,0x829794]]){
    const mat=base.clone(),coat=new T.Color(tint);
    mat.customProgramCacheKey=()=>'bayou-cladding-'+key;
    mat.onBeforeCompile=s=>{
      s.uniforms.byCoat={value:coat};
      s.vertexShader='varying vec2 byWall;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nbyWall=uv;');
      s.fragmentShader='varying vec2 byWall;uniform vec3 byCoat;\n'+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
        float streak=texture2D(map,vMapUv*vec2(1.77,.63)).g;
        float chip=texture2D(map,vMapUv*vec2(4.33,2.8)).g;
        float varnish=smoothstep(.105,.23,.62*diffuseColor.g+.25*streak+.13*chip);
        float lower=1.-smoothstep(.24,.68+.70*streak,byWall.y);
        float peeled=smoothstep(.17,.36,streak*.54+chip*.46);
        vec3 opaque=byCoat*(.51+1.61*diffuseColor.g);
        diffuseColor.rgb=mix(diffuseColor.rgb,opaque,varnish*(.65+.33*peeled)*${key==='shed'?'.62':key==='sheet'?'.42':'.93'});
        diffuseColor.rgb*=mix(vec3(.46,.52,.39),vec3(1.),1.-lower);
        diffuseColor.rgb*=.84+.55*chip;`);
    };
    kit[key]=mat;
  }
  // Oxidation follows a sheet's lower edge and fastenings, leaving enough
  // exposed zinc to catch skylight. No checkerboard of whole red roof panels.
  const patina=new T.MeshStandardMaterial({name:'bayou-weathered-tin',color:0xffffff,
    map:kit.roof.map,roughness:.72,metalness:.26,vertexColors:true,side:T.DoubleSide});
  patina.onBeforeCompile=s=>{
    s.vertexShader='varying vec3 bySheet;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nbySheet=position;');
    s.fragmentShader=`varying vec3 bySheet;
      float sheetHash(vec2 p){return fract(sin(dot(p,vec2(13.7061,37.377)))*19434.35);}
      float sheetNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(sheetHash(i),sheetHash(i+vec2(1.,0.)),f.x),mix(sheetHash(i+vec2(0.,1.)),sheetHash(i+vec2(1.)),f.x),f.y);}
      `+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
        vec2 p=bySheet.xz;
        float island=sheetNoise(p*.42)*.58+sheetNoise(p*1.3)*.25+sheetNoise(p*3.4)*.17;
        float fleck=sheetNoise(p*8.6),age=smoothstep(.48,.65,island+.063*(fleck-.5));
        vec3 zinc=vec3(.49,.49,.415)*(.8+.25*fleck);
        vec3 oxide=mix(vec3(.20,.065,.026),vec3(.37,.173,.069),fleck);
        diffuseColor.rgb=mix(zinc,oxide,age)*(.88+.18*diffuseColor.r);`);
  };
  patina.customProgramCacheKey=()=>'bayou-mottled-zinc';kit.patina=patina;
  kit.sedge=solid(0x7d8248);kit.sedge.side=T.DoubleSide;
  kit.darkReed=solid(0x585231);kit.glass=solid(0x345656,.17,.56);
  kit.glass.emissive.setHex(0xffb451);kit.glass.emissiveIntensity=.035+.68*window.CZBayouClimate.darkness;
  for(const [key,mat] of Object.entries(kit))mat.name='bayou-'+key;
  return kit;
}

export { bayouRandom, createBayouMaterials };
