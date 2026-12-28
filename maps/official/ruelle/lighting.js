import {weatherField} from './finishes.js';

// Pack three storeys of diffuse light (RGB) and contact shade (A) into
// one texture. Distant landings stay readable when their point lights
// leave the four dynamic slots. The rainy-day shader chains on top.
export function bakeStreetLight({T,root,lampSites,daylight,layout,k},rainCover){
  const size=512,scale=size/100,atlas=new Uint8ClampedArray(size*size*3*4);
  const from=x=>Math.max(0,Math.floor(x*scale)),to=x=>Math.min(size,Math.ceil(x*scale));
  for(const {min:[x,y,z],max:[X,Y,Z]} of layout.boxes){
    if(Y-y<.2||![0,3.4,-3.5].includes(y))continue;
    const start=y<0?0:y===0?size:size*2;
    for(let j=from(z-.8);j<to(Z+.8);j++)for(let i=from(x-.8);i<to(X+.8);i++){
      const a=(i+.5)/scale,b=(j+.5)/scale;
      const d=Math.hypot(Math.max(0,x-a,a-X),Math.max(0,z-b,b-Z));
      const offset=((start+j)*size+i)*4+3;
      atlas[offset]=Math.max(atlas[offset],170*Math.max(0,1-d/.8)**2);
    }
  }
  function pool(layer,x,z,tint,power,radius){
    const c=new T.Color(tint);
    for(let j=from(z-radius);j<to(z+radius);j++)for(let i=from(x-radius);i<to(x+radius);i++){
      const dx=(i+.5)/scale-x,dz=(j+.5)/scale-z;
      const light=power*Math.max(0,1-(dx*dx+dz*dz)/(radius*radius))**3;
      const offset=((layer*size+j)*size+i)*4;
      atlas[offset]+=light*c.r;atlas[offset+1]+=light*c.g;atlas[offset+2]+=light*c.b;
    }
  }
  for(const site of lampSites){
    const {x,y,z,power=1}=site;
    site.color??=0xffc488;
    const layer=y<0?0:y<4.4?1:2;
    pool(layer,x,z,site.color,62*power,layer===1?7.6:5.8);
    // The high pendants in the open well also light the shop below.
    if(layer===2&&x>73&&x<83&&z>25&&z<35)pool(1,x,z,0xffebc5,46,6.7);
  }
  // Light strung over the A mark and the soffit over the spirals.
  pool(1,20,36,0xffbd79,152,12);
  // Apron spill from the light strings and the high window at Mid. Carry
  // warm bounce down the risers on both sides of the underground crossing.
  for(const x of [12,20,28])for(const z of [31,42])pool(1,x,z,0xffd29e,56,7.4);
  for(const [x,z] of [[46,25],[47,35],[46,42],[45,52],[46,62],[60,23]]){
    pool(1,x,z,0xffdbaf,108,8.6);
  }
  const evening=1-daylight;
  for(const [x,z] of [[42,46],[51,45],[53,54],[52,59],[44,54]]){
    pool(1,x,z,0xffdcaf,56+135*evening,6.4);
  }
  pool(1,78,49,0xffd39b,50+94*evening,10.2);
  pool(1,78,60,0xa0cafa,37+96*evening,10.4);
  pool(1,66,54,0xffcb92,80,5.2);
  for(const [x,z] of [[41.6,58],[47.7,75],[66.6,60]]){
    pool(1,x,z,0xffc58e,134,6.3);pool(0,x,z,0xffda9f,106,6.3);
  }
  for(const [x,z] of [[48,54.2],[87.8,48.2]]){
    pool(1,x+2,z,0xffc78e,140,6.8);
    pool(2,x,z-2,0xffc78e,102,6.5);
  }
  const chart=new T.DataTexture(new Uint8Array(atlas.buffer),size,size*3);
  chart.minFilter=chart.magFilter=T.LinearFilter;chart.needsUpdate=true;
  const materials=new Set(),wear=weatherField(T);
  root.traverse(({material:m,isInstancedMesh})=>{
    if(!isInstancedMesh&&m?.isMeshStandardMaterial&&m.vertexColors&&!m.transparent)materials.add(m);
  });
  for(const m of materials){
    const before=m.onBeforeCompile.bind(m),key=m.customProgramCacheKey();
    const road=m===k.asphalt,paving=road||m===k.yard||m===k.flagstone;
    const clay=m===k.redBrick||m===k.ochreBrick||m===k.sageBrick;
    const wood=m===k.wood||m===k.cedar||m===k.parquet;
    const surface=road?'road':paving?'paving':clay?'brick':wood?'wood':'';
    m.customProgramCacheKey=()=>key+'|ruelle-light|'+surface;
    m.onBeforeCompile=(shader,renderer)=>{
      before(shader,renderer);
      if(surface)weatherSurface(shader,wear,clay,wood,road,rainCover);
      shader.uniforms.uRuelleLight={value:chart};
      shader.uniforms.uRuellePower={value:.22+1.03*(1-daylight)};
      shader.vertexShader='varying vec3 vRuelle;\n'+shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\nvRuelle=(modelMatrix*vec4(transformed,1.)).xyz;');
      shader.fragmentShader=`uniform sampler2D uRuelleLight;
        uniform float uRuellePower;
        varying vec3 vRuelle;
      `+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
        vec2 streetUV=clamp(vRuelle.xz*.01,.002,.998);
        float upper=step(0.,vRuelle.y);
        float blend=smoothstep(-.6,.0,vRuelle.y)*(1.-upper)+smoothstep(2.75,3.4,vRuelle.y)*upper;
        vec2 chartUV=vec2(streetUV.x,(streetUV.y+upper)/3.);
        vec4 spill=mix(texture2D(uRuelleLight,chartUV),texture2D(uRuelleLight,chartUV+vec2(0.,1./3.)),blend);
        float grade=min(abs(vRuelle.y+3.5),min(abs(vRuelle.y),abs(vRuelle.y-3.4)));
        float contact=spill.a*(1.-smoothstep(.01,.58,grade));
        diffuseColor.rgb*=1.-contact;
        totalEmissiveRadiance+=diffuseColor.rgb*spill.rgb*uRuellePower*(1.-smoothstep(5.6,8.9,vRuelle.y));`);
    };
  }
}

// Paving reads the broad field in metres. Vertical boards and brickwork
// use their original planar charts, so runs always descend with gravity.
function weatherSurface(shader,wear,clay,wood,road,rainCover){
  shader.uniforms.uRuelleWear={value:wear};
  shader.fragmentShader='uniform sampler2D uRuelleWear;\n'+shader.fragmentShader;
  const anchor='#include <emissivemap_fragment>';
  if(clay||wood){
    shader.fragmentShader=shader.fragmentShader.replace(anchor,anchor+`
      vec4 aging=texture2D(uRuelleWear,vMapUv*vec2(.253,.17));
      float runoff=smoothstep(.52,.82,aging.g)*(.28+aging.b);
      float patina=runoff*(.5+contact)+.58*aging.a;
      diffuseColor.rgb*=vec3(1.12,1.09,1.06)-vec3(.25,.29,.31)*patina;
      roughnessFactor=clamp(roughnessFactor+.18*(aging.r-.5)-.10*runoff,.32,.99);`);
    return;
  }
  // Industrial materials supply their own roughness chunk. Resolve both
  // kinds of paving after it, using the exact roof mask for each fragment.
  let finish=`
    vec4 stone=texture2D(uRuelleWear,vRuelle.xz*.094);
    vec4 pits=texture2D(uRuelleWear,vRuelle.xz*.57);
    float wear=stone.r*.71+stone.b*.18+pits.b*.11;
    float grime=smoothstep(.53,.77,wear+contact*.33);
    diffuseColor.rgb*=${road?'1.55':'1.0'}*(.75+.49*stone.a+.22*(pits.r-.5));
    diffuseColor.rgb*=mix(vec3(1.),vec3(.65,.62,.53),grime);
    roughnessFactor=clamp(roughnessFactor+(stone.a-.5)*.36,.22,.96);`;
  if(rainCover){
    shader.uniforms.uRoadRoof={value:rainCover.texture};
    shader.uniforms.uRoadBounds={value:rainCover.bounds};
    shader.fragmentShader='uniform sampler2D uRoadRoof; uniform vec4 uRoadBounds;\n'+shader.fragmentShader;
    finish+=`
      vec2 posUV=(vRuelle.xz-uRoadBounds.x)/uRoadBounds.y;
      float topY=uRoadBounds.z+texture2D(uRoadRoof,posUV).r*uRoadBounds.w;
      float damp=smoothstep(-.29,-.02,vRuelle.y-topY);
      float water=smoothstep(.49,.64,wear+.16*(pits.r-.5))*damp;
      roughnessFactor=mix(roughnessFactor,mix(.39,.115,water),damp*.94);
      diffuseColor.rgb*=1.-${road?'.17':'.02'}*damp-.21*water;
      // Approximate the striped canopy and warm window reflections by
      // intersecting the mirrored sightline with the storefront plane.
      vec3 ray=vRuelle-cameraPosition;
      if(damp>0. && ray.z<-.1 && vRuelle.z>44.7 && vRuelle.z<77. && vRuelle.x>65.){
        vec2 q=vRuelle.xy+vec2(ray.x,-ray.y)*(44.7-vRuelle.z)/ray.z;
        q+=(pits.rb-.5)*vec2(1.1,2.64)+vec2(stone.b-.5,stone.g-.5);
        float apron=smoothstep(67.3,68.,q.x)*(1.-smoothstep(84.1,84.9,q.x));
        float band=1.-smoothstep(.04,2.62,abs(q.y-3.1));
        float fade=(1.-smoothstep(56.,75.,vRuelle.z))*smoothstep(65.,69.,vRuelle.x);
        vec3 glow=mix(vec3(.96,.26,.12),vec3(1.,.8,.51),.54+.46*cos(q.x*7.84));
        totalEmissiveRadiance+=glow*band*apron*fade*water*(.068+.039*uRuellePower);
      }`;
    if(road)finish+=`
      // Asphalt has a low base reflectance. Keep the blue skylight visible
      // in the wet stretches beyond the four nearest point lights.
      float grazing=1.-clamp(abs(ray.y)/max(.01,length(ray)),.0,1.);
      totalEmissiveRadiance+=(vec3(.012,.019,.028)*grazing+
        vec3(.075,.06,.046)*spill.rgb)*damp*(.16+.88*water);`;
  }
  shader.fragmentShader=shader.fragmentShader.replace(anchor,anchor+finish);
}
