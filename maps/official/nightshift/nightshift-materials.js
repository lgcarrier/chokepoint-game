import { createOfficeMaterials } from '../../shared/interior-materials.js';
import { nightshiftSurfaces } from './nightshift-surfaces.js';
import { matchMaterial } from '../../shared/industrial-materials.js';

// Chokepoint supplies cast concrete and galvanized steel. The headquarters owns its finish bank.
function createNightshiftMaterials(G) {
  const T = G.THREE, office = createOfficeMaterials(T, false);
  function officeFinish(name, texture, tint) {
    const m = office.get('', texture).clone();
    m.name = 'nightshift-' + name;
    m.color.set(tint);
    return m;
  }
  function finish(name, color, roughness = .8, metalness = 0) {
    return new T.MeshStandardMaterial({name:'nightshift-' + name,color,roughness,metalness,vertexColors:true});
  }
  const kit = {
    ...nightshiftSurfaces(T),
    enamel:finish('petrol-enamel-trim',0x245052,.38,.18),
    amber:finish('opal-glass',0xffd394,.42),
    fabric:officeFinish('upholstery','carpet',0xa2b9cf),
    glass:officeFinish('curtain-wall','glass',0xa9c7df),
    metal:matchMaterial(G,'steel_galv',false),
    concrete:matchMaterial(G,'concrete',false),
    kickplate:matchMaterial(G,'concrete_dirty',true),
    roof:finish('roof-felt',0x374457), exterior:finish('spandrel',0x526079,.62,.17),
    frame:finish('anodized-aluminium',0x3a434c,.48,.43),
    rubber:finish('rubber',0x282e35), bark:finish('dormant-bark',0x61504a),
    glacier:finish('snow-crust',0xc5d9ed), brass:finish('antiqued-brass',0xbba06c,.46,.53),
    chalk:finish('porcelain',0xe8e4d8), rack:finish('graphite',0x38434c,.69,.25),
    chassis:finish('galvanized-chassis',0x84939a,.51,.32),cableBlue:finish('data-blue',0x466688),
    cableTeal:finish('data-teal',0x478176),cableAmber:finish('fibre-amber',0xb1844e),
    indicator:finish('link-green',0x92cb95),lamp:finish('fluorescent',0xffedc9), cyan:finish('phosphor',0x65d4d9),
    carBlue:finish('slate-enamel',0x586a7d,.32,.54), carOlive:finish('petrol-enamel',0x476861,.33,.43),
    windshield:finish('tinted-windscreen',0x45586a,.17,.36), red:finish('tail-light',0xaa3d34,.38),
  };
  kit.amber.emissive.setRGB(2.6,1.23,.35);
  kit.fabric.color.multiplyScalar(1.55);
  kit.fabricTeal=kit.fabric.clone();kit.fabricTeal.name='nightshift-petrol-fabric';kit.fabricTeal.color.setRGB(.65,1.02,1.02);
  kit.fabricBlue=kit.fabric.clone();kit.fabricBlue.name='nightshift-blue-fabric';kit.fabricBlue.color.setRGB(.64,.89,1.22);
  kit.runner=kit.carpet.clone();kit.runner.name='nightshift-reception-runner';kit.runner.color.setRGB(.39,.74,.62);
  kit.runner.polygonOffset=true;kit.runner.polygonOffsetFactor=-1;kit.runner.polygonOffsetUnits=-2;

  kit.metal.color.multiplyScalar(1.7);
  kit.exterior.color.multiplyScalar(1.42);
  kit.kickplate.color.setRGB(.27,.31,.37);
  kit.glass.opacity=.28;
  kit.glass.map=kit.glass.map.clone();
  kit.glass.map.repeat.set(.22,.34);
  kit.glass.roughness=.26;
  kit.glass.onBeforeCompile=s=>{
    s.vertexShader='varying vec3 nsWindowP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nnsWindowP=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader='varying vec3 nsWindowP;\n'+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
      vec2 q=vec2(nsWindowP.x*.63+nsWindowP.z*.81,nsWindowP.y);
      float band=.4+.3*sin(q.x*.72+q.y*1.49)+.18*sin(q.x*1.45+q.y*3.03);
      float frost=smoothstep(.72,.94,band)*.12;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.32,.40,.44),.25+frost);
      diffuseColor.a*=.76+.31*band;`);
  };
  kit.glass.customProgramCacheKey=()=> 'nightshift-glazing-2';
  kit.snow.onBeforeCompile=s=>{
    s.vertexShader='varying vec3 nsSnowP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nnsSnowP=position;');
    s.fragmentShader='varying vec3 nsSnowP;\n'+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
      vec2 p=nsSnowP.xz;
      float ripple=.5+.25*sin(p.x*.43+p.y*.21+1.8*sin(p.y*.27+p.x*.043))+.25*cos(p.x*.19-p.y*.37+1.4*cos(p.x*.31));
      float grain=.5+.5*cos(p.x*3.6+p.y*6.1+1.85*sin(p.x*.89));
      float path=nsSnowP.z-(89.+1.8*sin(p.x*.084)+.12*sin(p.x*.72));
      float tyre=1.-smoothstep(.06,.36,abs(abs(path)-.78)+grain*.09);
      float packed=1.-smoothstep(.6,2.85,abs(path));
      diffuseColor.rgb*=.868+.092*ripple+.037*grain-.28*tyre-.11*packed;`);
  };
  kit.snow.customProgramCacheKey=()=> 'nightshift-snow-2';

  kit.glass.side=T.FrontSide;
  kit.lamp.emissive.setHex(0xffd69b); kit.lamp.emissiveIntensity=1.3;
  kit.indicator.emissive.setHex(0x82bc7f);kit.indicator.emissiveIntensity=.56;
  kit.cyan.emissive.setHex(0x5cbfd0); kit.cyan.emissiveIntensity=.75;

  return kit;
}

// Bake diffuse pools from the actual ceiling panels and bollards into a shared campus light field.
// Each source touches only its own footprint. The green channel records
// ground contacts, so the deck above the furniture never receives them.
function nightshiftLightField(T, fixtures, layout) {
  const size=512, bytes=new Uint8Array(size*size*4),step=100/size;
  const pool=new Float32Array(size*size);
  function stamp(x,z,w,d,write){
    const x1=Math.min(size,Math.ceil((x+w)/step)),z1=Math.min(size,Math.ceil((z+d)/step));
    for(let j=Math.max(0,Math.floor((z-d)/step));j<z1;j++)
      for(let i=Math.max(0,Math.floor((x-w)/step));i<x1;i++)
        write(j*size+i,(i+.5)*step-x,(j+.5)*step-z);
  }
  for(const f of fixtures){
    stamp(f.x,f.z,f.radius,f.radius,(i,x,z)=>{
      const d=(x*x+z*z)/(f.radius*f.radius);
      if(d<1)pool[i]+=f.gain*(1-d)**2;
    });
  }
  function contact(cx,cz,width,depth){
    const w=width*.48,d=depth*.48;
    stamp(cx,cz,w+1.2,d+1.2,(i,x,z)=>{
      const dx=Math.max(0,Math.abs(x)-w),dz=Math.max(0,Math.abs(z)-d);
      bytes[4*i+1]=Math.max(bytes[4*i+1],255*Math.exp(-(dx*dx+dz*dz)*6.8));
    });
  }
  for(const {min,max,kind} of layout.boxes){
    if(min[1]!==0||!['propHull','column','wall'].includes(kind))continue;
    contact((min[0]+max[0])/2,(min[2]+max[2])/2,max[0]-min[0],max[2]-min[2]);
  }
  for(const f of fixtures)if(f.y<1)contact(f.x,f.z,.23,.23);
  for(let i=0;i<pool.length;i++){
    const k=4*i;
    bytes[k]=Math.min(255,pool[i]*140);
    bytes[k+2]=Math.min(255,Math.round(255*pool[i]**2*.34));bytes[k+3]=255;
  }
  const tex=new T.DataTexture(bytes,size,size,T.RGBAFormat);
  tex.minFilter=tex.magFilter=T.LinearFilter;
  tex.needsUpdate=true;
  return function apply(material){
    if(material.userData.nightshiftBounce || material.transparent || !material.isMeshStandardMaterial) return;
    const previous=material.onBeforeCompile, key=material.customProgramCacheKey();
    material.onBeforeCompile=function(s,r){
      previous.call(this,s,r);
      s.uniforms.nsLightfield={value:tex};
      s.vertexShader='varying vec3 nsWorldPos;\n'+s.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
        vec4 nsP=vec4(transformed,1.);
        #ifdef USE_INSTANCING
        nsP=instanceMatrix*nsP;
        #endif
        nsWorldPos=(modelMatrix*nsP).xyz;`);
      s.fragmentShader='varying vec3 nsWorldPos; uniform sampler2D nsLightfield;\n'+s.fragmentShader.replace('#include <aomap_fragment>',`#include <aomap_fragment>
        vec3 lightfield=texture2D(nsLightfield,nsWorldPos.xz/100.).rgb;
        // The parking lights illuminate the garage interior. Its snowy roof sees only the winter sky.
        if(nsWorldPos.x>=67.98 && nsWorldPos.x<=92.02 && nsWorldPos.z>=77.98 && nsWorldPos.z<=89.02 && nsWorldPos.y>=3.70)lightfield.rb=vec2(0.);
        float contact=lightfield.g*(1.-smoothstep(.015,.48,max(nsWorldPos.y,0.)));
        float falloff=1.-.47*smoothstep(3.,7.5,nsWorldPos.y);
        float cool=smoothstep(65.8,66.5,nsWorldPos.x)*(1.-smoothstep(35.9,36.4,nsWorldPos.z));
        vec3 bounce=mix(vec3(1.06,.735,.445),vec3(.48,.86,1.0),cool);
        reflectedLight.indirectDiffuse+=diffuseColor.rgb*(lightfield.r+.18*lightfield.b)*bounce*falloff;
        reflectedLight.indirectDiffuse*=1.-.61*contact;
        reflectedLight.indirectSpecular*=1.-.55*contact;
        reflectedLight.directDiffuse*=1.-.29*contact;`);
    };
    material.customProgramCacheKey=()=>key+'-nightshift-bounce-v3';
    material.userData.nightshiftBounce=true;
  };
}

export { createNightshiftMaterials, nightshiftLightField };
