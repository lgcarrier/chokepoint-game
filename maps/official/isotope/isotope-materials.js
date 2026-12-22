import { matchMaterial } from '../../shared/industrial-materials.js';
import { createMasonryFinish } from '../../shared/masonry-finishes.js';
import { isotopeFinishes } from './isotope-finishes.js';

// Chokepoint supplies the base industrial finishes. The exposed bedrock
// uses Masonry' quarried rock. Every architectural UV is in metres.
function createIsotopeMaterials(G,rainCover) {
  const T = G.THREE;
  const depot = name => matchMaterial(G, name, false);
  const rock = createMasonryFinish(T, 'sandstone');
  rock.color.setRGB(.55, .73, .86);
  const kit = {
    paving: depot('concrete_dirty'), rock,
    metal: depot('steel_worn'), darkSteel: depot('steel_dark'), grate: depot('diamond_plate'),
    zinc: depot('steel_galv'), tealSteel: depot('paint_teal'), wood: depot('wood_pallet'),
    yellow: depot('paint_yellow'), roof: depot('corrugated_roof'),
    rust: depot('steel_rust'), hazard: depot('hazard_stripes'),
  };
  // A separately tinted instance keeps the kickplate in one batch and
  // preserves the colour, normal and roughness textures of the donor.
  kit.darkConcrete = matchMaterial(G, 'concrete', true);
  kit.darkConcrete.color.setRGB(.70,.74,.76);
  kit.kickplate = matchMaterial(G,'concrete_dirty',true);
  kit.kickplate.color.setRGB(.38,.44,.47);
  kit.tealSteel.color.setHex(0x397782);
  kit.zinc.color.multiplyScalar(.66);
  kit.yellow.color.setHex(0xeeb335);
  kit.grate.normalScale.multiplyScalar(.27);
  kit.grate.userData.sl.uSlUv.value.x*=2.5;
  kit.grate.userData.sl.uSlUv.value.y*=2.5;
  kit.grate.roughness=.91;
  isotopeFinishes(T,kit);
  // Form-tie holes and gravity streaks only on vertical cast faces. The
  // 1.8 m shutter edges have matching bevels in the procedural normal map.
  kit.concrete.customProgramCacheKey=()=> 'isotope-cast-v2';
  kit.concrete.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 isoCast;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\nisoCast=vec3(uv,abs(normal.y));');
    shader.fragmentShader='varying vec3 isoCast;\n'+shader.fragmentShader.replace(
      '#include <roughnessmap_fragment>',`
        vec2 offset=(fract(isoCast.xy/1.8)-.5)*1.8;
        float aa=max(.002,length(fwidth(isoCast.xy))*.60);
        float hole=1.-smoothstep(.018,.018+aa,length(abs(offset)-.635));
        float streak=texture2D(map,isoCast.xy*vec2(.93,.051)).r;
        float panel=fract(dot(floor(isoCast.xy/1.8),vec2(.3781,.74847)));
        diffuseColor.rgb *= mix(.99+.16*streak+.11*panel-.55*hole,1.,isoCast.z);
        #include <roughnessmap_fragment>`);
  };
  // Pooled water catches the actual courtyard fixtures at grazing angles.
  // The rain pass and these concrete slabs share the same roof height field.
  const pavingShader=kit.paving.onBeforeCompile, pavingKey=kit.paving.customProgramCacheKey();
  kit.paving.customProgramCacheKey=()=>pavingKey+'/isotope-rain-pools-hd';
  kit.paving.onBeforeCompile=shader=>{
    pavingShader(shader);
    shader.uniforms.isoRainRoof={value:rainCover.texture};
    shader.uniforms.isoRainBounds={value:rainCover.bounds};
    shader.uniforms.isoRainTime=rainCover.time;
    shader.fragmentShader=`uniform sampler2D isoRainRoof;uniform vec4 isoRainBounds;uniform float isoRainTime;
      vec2 isoImpactNormal(vec2 p){
        vec2 cell=floor(p);float seed=fract(sin(dot(cell,vec2(13.71,52.65)))*43758.54);
        vec2 delta=fract(p)-mix(vec2(.28),vec2(.72),fract(seed*vec2(15.3,41.8)));
        float r=length(delta),age=fract(isoRainTime*(.62+.61*seed)+seed*19.);
        float front=(r-.26*age)*38.;
        return delta/max(.01,r)*front*exp(-front*front)*(1.-age);
      }\n`+shader.fragmentShader.replace(
      '#include <normal_fragment_begin>',`
        float isoRoof=isoRainBounds.z+isoRainBounds.w*texture2D(isoRainRoof,(vSlPos.xz-isoRainBounds.x)/isoRainBounds.y).r;
        float isoExposed=step(isoRoof-.17,vSlPos.y);
        float isoDepression=.61*slN3(vec3(vSlPos.x*.53,3.,vSlPos.z*.72))+.26*slN3(vSlPos*1.7)+.13*slN3(vSlPos*5.2);
        float isoFilm=isoExposed*mix(.35,.95,smoothstep(.37,.67,isoDepression));
        roughnessFactor=mix(roughnessFactor,.135,isoFilm);
        diffuseColor.rgb*=1.-.40*isoFilm;
        #include <normal_fragment_begin>`).replace('#include <lights_physical_fragment>',`
        float isoDetail=1.-smoothstep(.018,.09,fwidth(vSlPos.x)+fwidth(vSlPos.z));
        if(isoFilm*isoDetail>.3){
          vec2 rings=isoImpactNormal(vSlPos.xz*2.8)+isoImpactNormal(vSlPos.zx*3.3+19.).yx;
          normal=normalize(normal+mat3(viewMatrix)*vec3(rings.x,0.,rings.y)*(.21*isoFilm*isoDetail));
        }
        #include <lights_physical_fragment>`);
  };
  kit.lamp = new T.MeshStandardMaterial({name:'isotope-fluorescent',color:0xe7efdc,emissive:0xf1efd7,emissiveIntensity:2.8});
  kit.ink = new T.MeshStandardMaterial({name:'isotope-equipment-legend',color:0xcad7cc,roughness:.82,vertexColors:true});
  // The markings form one atlas. Coordinates name actual spaces, vessels
  // and maintenance circuits; one material draws all the signs on the site.
  const labels = [
    ['A','REACTOR','RÉACTEUR','01'], ['B','CONTAINMENT','CONFINEMENT','02'],
    ['H','CONTROL','COMMANDE','03'], ['S','SERVICE','ENTRETIEN','04'],
    ['R','WEST RAMP','RAMPE OUEST','05'], ['G','GARAGE','GARAGE','06'],
    ['01','COOLING','REFROIDISSEMENT','P1'], ['02','COOLING','REFROIDISSEMENT','P2'],
    ['03','COOLING','REFROIDISSEMENT','P3'], ['I','ISOTOPE','GÉOTHERMIE','07'],
  ];
  const canvas=document.createElement('canvas');
  canvas.width=1024; canvas.height=1024;
  const ctx=canvas.getContext('2d'), width=512, height=160;
  const signs={};
  labels.forEach(([glyph,en,fr,id],i)=>{
    const x=(i%2)*width, y=Math.floor(i/2)*height;
    ctx.save();ctx.translate(x,y);
    ctx.fillStyle='#d2d2ba';ctx.fillRect(0,0,width,height);
    ctx.fillStyle='#374f50';ctx.fillRect(5,5,width-10,height-10);
    ctx.fillStyle=i===1?'#c89841':'#e0d1a9';ctx.fillRect(10,10,129,140);
    ctx.fillStyle='#293a3d';ctx.textAlign='center';ctx.font='bold 86px sans-serif';
    ctx.fillText(glyph,75,108);
    ctx.textAlign='left';ctx.fillStyle='#c7bf9e';ctx.font='bold 16px monospace';
    ctx.fillText('ISOTOPE   /   '+id,158,39);
    ctx.fillStyle='#ede8d4';ctx.font='bold 33px sans-serif';ctx.fillText(en,157,90);
    ctx.font='bold 21px sans-serif';ctx.fillText(fr,158,127);
    ctx.fillStyle='#929b89';
    for(const cx of [6,width-6])for(const cy of [6,height-6]){ctx.beginPath();ctx.arc(cx,cy,2,0,Math.PI*2);ctx.fill();}
    ctx.restore();
    signs[glyph]=[(x+1)/1024,1-(y+height-1)/1024,(x+width-1)/1024,1-(y+1)/1024];
  });
  const atlas = new T.CanvasTexture(canvas);atlas.colorSpace=T.SRGBColorSpace;atlas.anisotropy=4;
  kit.sign = new T.MeshStandardMaterial({name:'isotope-wayfinding',map:atlas,roughness:.83});
  kit.signs=signs;
  return kit;
}

export { createIsotopeMaterials };
