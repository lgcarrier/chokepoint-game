import { createOfficeMaterials } from '../../shared/interior-materials.js';
import { createMasonryFinish } from '../../shared/masonry-finishes.js';
import { matchMaterial } from '../../shared/industrial-materials.js';
import { bakeProceduralLimestone } from './procedural-limestone.js';
import { switchbackParquet, switchbackTextile } from './switchback-finishes.js';
import { switchbackTalusMaterial } from '../../shared/switchback-landscape.js';

// Masonry timber, paving and ashlar; Chokepoint asphalt, steel and concrete;
// Office glass and upholstery; Foothold's weathered limestone field.
function createSwitchbackMaterials(G) {
  const T=G.THREE, office=createOfficeMaterials(T,false);
  function dyed(material,tint) {
    const result=material.clone();
    result.color.set(tint);
    result.vertexColors=true;
    return result;
  }
  function solid(color,roughness=.85,metalness=0) {
    return new T.MeshStandardMaterial({color,roughness,metalness,vertexColors:true});
  }
  const ground=createMasonryFinish(T,'packed-earth',true),timber=createMasonryFinish(T,'wood',true);
  const ashlar=createMasonryFinish(T,'ashlar',true),paving=createMasonryFinish(T,'paving',true);
  const concrete=matchMaterial(G,'concrete',false),steel=matchMaterial(G,'steel_galv',false);
  const rockField=bakeProceduralLimestone(512,6821);
  // Boost the relief along the existing seeded fracture field. Occluded
  // seams carry crushed feldspar and cool green lichen in sheltered pockets.
  for(let i=0;i<rockField.albedo.length;i+=4){
    const a=rockField.albedo,h=rockField.height[i]/255,o=rockField.orm;
    const fleck=(Math.sin(i*37.1)*10987.43)%1;
    const value=(a[i]-168)*2.05+fleck*13+(h-.52)*83;
    const moss=Math.max(0,.46-h)*2;
    a[i]=Math.max(19,Math.min(242,131+value-20*moss));
    a[i+1]=Math.max(20,Math.min(245,133+value+12*moss));
    a[i+2]=Math.max(17,Math.min(245,132+value-47*moss));
    o[i+1]=Math.min(252,149+h*104+fleck*12);
  }
  function rockMap(bytes,srgb=false) {
    const t=new T.DataTexture(bytes,rockField.width,rockField.heightPixels,T.RGBAFormat);
    if(srgb)t.colorSpace=T.SRGBColorSpace;
    t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.setScalar(.21);t.generateMipmaps=true;
    t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.anisotropy=8;t.needsUpdate=true;
    return t;
  }
  const rock=new T.MeshStandardMaterial({map:rockMap(rockField.albedo,true),bumpMap:rockMap(rockField.height),
    bumpScale:.155,color:0xc1c4ca,aoMap:rockMap(rockField.orm),roughness:.91,vertexColors:true});
  rock.roughnessMap=rock.aoMap;
  const kit={rock,parquet:switchbackParquet(T),rug:switchbackTextile(T),print:switchbackTextile(T,true),
    walnut:dyed(timber,0x967463),oxide:dyed(timber,0xf77e68),fir:dyed(timber,0x559298),
    verdigris:solid(0x3c706a,.53,.31),iron:solid(0x292c30,.59,.42),copper:solid(0xb66436,.44,.48),
    enamel:solid(0x325463,.31,.42),wine:solid(0x9b3024,.42,.29),tyre:solid(0x25232a),
    windscreen:solid(0x233748,.19,.28),fieldstone:dyed(ashlar,0xdad9d5),stone:dyed(paving,0xd5d8d6),gravel:dyed(ground,0xcec8b5),
    grass:dyed(ground,0x91ab7e),soil:dyed(ground,0xc4ac91),concrete,steel,
    cedar:dyed(timber,0xffd4a9),wood:timber,bark:dyed(timber,0x7f7668),
    plaster:dyed(office.get('','plaster'),0xffefd9),fabric:dyed(office.get('','carpet'),0xd1af8d),
    marble:dyed(rock,0xe0dbcc),trim:dyed(rock,0x545551),asphalt:matchMaterial(G,'asphalt',false),
    darkSteel:dyed(steel,0x686b70),brass:solid(0xb89c65,.43,.49),pine:solid(0x435e40),
    hedge:dyed(ground,0x496a48),paint:solid(0xd4c9a6),white:solid(0xf1e8cd),red:solid(0x9c4540),
    amber:solid(0xffb351,.52),roof:solid(0x4f5558,.72),
    glass:dyed(office.get('','glass'),0xbecfd2)};
  kit.trim.roughness=.65;
  kit.caveFloor=dyed(ground,0x7c8795);
  kit.caveFloor.roughness=.57;
  // Mix oblique strata at two scales on the much longer cave runs.
  rock.onBeforeCompile=s=>{
    s.vertexShader='varying vec3 sbCliff;\n'+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n sbCliff=position;');
    s.fragmentShader='varying vec3 sbCliff;\n'+s.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      vec2 p=vec2(sbCliff.x+sbCliff.z*.47,sbCliff.y+.27*sbCliff.x-.11*sbCliff.z);
      vec3 broad=texture2D(map,p*.071).rgb;
      vec3 grit=texture2D(map,vMapUv*mat2(1.57,-1.8,1.8,1.57)+broad.rg*.32).rgb;
      float vein=abs(sin(p.y*2.7+broad.r*3.+grit.g*1.4));
      diffuseColor.rgb=mix(diffuseColor.rgb,broad,.46)*(.46+grit*2.02)*(.76+.24*smoothstep(.035,.23,vein));
    `);
  };
  rock.customProgramCacheKey=()=>'switchback-outcrop';
  kit.granite=switchbackTalusMaterial(kit.rock);
  kit.fieldstone.color.setRGB(.57,.78,1.19);
  kit.granite.color.setRGB(.60,.64,.72);
  kit.plaster.color.setHex(0xe7d9bb);
  kit.stone.color.setRGB(.76,.88,1.17);
  kit.darkSteel.color.setHex(0x414349);
  kit.concrete.color.setHex(0xb6b6b8);
  kit.glass.color.setHex(0x5f99ae);
  kit.cedar.color.setRGB(.92,.84,.78);
  kit.asphalt.color.setRGB(1.03,1.03,1.04);
  kit.asphalt.roughness=.92;
  const mixAsphalt=kit.asphalt.onBeforeCompile;
  const asphaltKey=kit.asphalt.customProgramCacheKey();
  kit.asphalt.onBeforeCompile=function(shader,renderer){
    mixAsphalt.call(this,shader,renderer);
    shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',
      '#include <color_fragment>\n diffuseColor.rgb=diffuseColor.rgb*vec3(1.04,.96,.87)+vec3(.019,.015,.013);');
  };
  kit.asphalt.customProgramCacheKey=()=>asphaltKey+'-estate-weathered-asphalt';
  kit.amber.emissive.setHex(0xff8b27);kit.amber.emissiveIntensity=1.4;
  kit.glass.opacity=.24;kit.glass.transparent=true;kit.glass.depthWrite=false;kit.glass.roughness=.2;
  kit.glass.map=null;
  kit.roof.bumpMap=rock.bumpMap;kit.roof.bumpScale=.024;
  // Staggered slate joints read on both the low pitches and the accessible roof deck.
  kit.roof.onBeforeCompile=s=>{
    s.vertexShader='varying vec3 sbRoof;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nsbRoof=position;');
    s.fragmentShader='varying vec3 sbRoof;\n'+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
      vec2 p=sbRoof.xz*vec2(2.35,3.72);
      p.x+=mod(floor(p.y),2.0)*.5;
      vec2 tile=floor(p),frac=fract(p),dist=min(frac,1.0-frac);
      float id=fract(sin(dot(tile,vec2(23.7,78.2)))*43758.5453);
      vec2 joint=smoothstep(vec2(.012),vec2(.037)+min(fwidth(p),vec2(.26)),dist);
      float lap=smoothstep(.0,.19,frac.y);
      diffuseColor.rgb*=vec3(.78,.92,1.04)*(.31+.37*id+.46*min(joint.x,joint.y)*(.54+.46*lap));
    `);
  };
  kit.roof.customProgramCacheKey=()=>'switchback-slate-v1';
  // Keep the existing grain in the grass field and vary the meadow by metres
  // to avoid painting bright rectangles of identical lawn along the hillside.
  kit.grass.onBeforeCompile=s=>{
    s.vertexShader='varying vec3 sbMeadow;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nsbMeadow=position;');
    s.fragmentShader='varying vec3 sbMeadow;\n'+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
      vec2 p=sbMeadow.xz;
      float tuft=sin(p.x*1.7+.8*sin(p.y*.6))*cos(.8*p.y+.63*sin(p.x*2.7));
      float patchTone=sin(p.x*.21+p.y*.27+1.31*sin(p.y*.29))*.5+.5;
      diffuseColor.rgb*=mix(vec3(.64,.76,.63),vec3(1.12,1.02,.85),patchTone)+tuft*.06;
    `);
  };
  kit.grass.customProgramCacheKey=()=>'switchback-meadow-v1';
  for(const [key,mat] of Object.entries(kit))mat.name='switchback-'+key;
  return kit;
}

export { createSwitchbackMaterials };
