import { basiliqueConfigure, basiliqueGround, basiliqueLeaves, createBasiliqueWeather } from '../../shared/basilique-environment.js';

function frontenacConfigure(){
  const climate=basiliqueConfigure({snowfall:true,seasons:['summer','autumn'],sun(light,sky,layer){
    if(layer==='summer'||layer==='rainstorm'){
      light.dir.set(-.46,.81,.52).normalize();
      light.color.setHex(0xfff0d4);light.intensity=4.52;
      sky.zenith.setRGB(.061,.278,.61);
      sky.horizon.setRGB(.93,.939,.98);
      sky.horizonAway.setRGB(.48,.69,.88);
      sky.fog.setHex(0xc0d5df);
      return;
    }
    if(layer==='autumn'){
      light.dir.set(-.65,.49,.6).normalize();
      light.color.setHex(0xffd399);light.intensity=4.42;
      sky.zenith.setRGB(.107,.315,.51);
      sky.horizon.setRGB(1.11,.77,.485);
      sky.horizonAway.setRGB(.63,.72,.78);
      sky.fog.setHex(0xe5d6c7);
      return;
    }
    light.dir.set(-.58,.34,.74).normalize();
    light.color.setHex(0xffd699);light.intensity=4.04;
    sky.zenith.setRGB(.14,.24,.43);
    sky.horizon.setRGB(1.19,.79,.56);
    sky.horizonAway.setRGB(.54,.59,.76);
    sky.fog.setHex(0xc7d2de);
  }});
  // The original coastal wind keeps its own low sun and loose powder.
  // Explicit winter modes use the shared snowfall and snow accumulation.
  climate.season=climate.weather==='autumn'?'autumn':
    ['summer','rainstorm'].includes(climate.weather)?'summer':'winter';
  window.CZFrontenacClimate=climate;
}
function frontenacGround(G){return basiliqueGround(G);}
function frontenacBackdrop(G){
  const root=new G.THREE.Group();root.name='cap-cristal';G.scene.add(root);
  return {stub:false,root,skyline:root,boat:null,crane:null,ship:null,gulls:null,update(){}};
}
// Wind lifts loose powder above uncovered surfaces. The rain profile uses
// the same height mask and replaces airborne snow with its own streaks.
function frontenacPowder(T,root,cover,climate,drift){
  if(climate.weather!=='coastal-wind')return null;
  const geometry=new T.InstancedBufferGeometry(),time={value:0};
  geometry.setIndex([0,1,2,2,1,3]);
  geometry.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,-1,1,0,1,1,0],3));
  const count=1800,data=new Float32Array(4*count);
  let seed=1924;
  for(let i=0;i<data.length;i++)data[i]=(seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296;
  geometry.setAttribute('seed',new T.InstancedBufferAttribute(data,4));geometry.instanceCount=count;
  const m=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,
    uniforms:{time,drift,cover:{value:cover.texture},bounds:{value:cover.bounds},day:{value:climate.daylight}},
    vertexShader:`
      attribute vec4 seed;
      uniform float time;uniform vec2 drift;uniform vec4 bounds;uniform sampler2D cover;
      varying float opacity;varying vec2 v;
      void main(){
        vec3 extent=vec3(43.,18.,43.);
        vec3 p=extent*seed.xyz+vec3(drift.x*.63,-time*(.52+.62*seed.w),drift.y*.67);
        p.z+=.55*sin(time*1.12+seed.x*77.);
        vec3 rel=mod(p-cameraPosition+extent*.5,extent)-extent*.5;
        p=cameraPosition+rel;
        float y=bounds.z+bounds.w*texture2D(cover,(p.xz-bounds.x)/bounds.y).r;
        opacity=smoothstep(y,y+.32,p.y)*(1.-smoothstep(13.,21.,length(rel)))*smoothstep(.3,1.4,length(rel));
        vec4 eye=viewMatrix*vec4(p,1.);
        eye.xy+=position.xy*(.013+.025*seed.w);
        gl_Position=projectionMatrix*eye;v=position.xy;
      }`,
    fragmentShader:`
      varying float opacity;varying vec2 v;uniform float day;
      void main(){
        gl_FragColor=vec4(vec3(.78,.86,.99)*(.38+day),opacity*(1.-smoothstep(.06,.94,dot(v,v)))*.65);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`});
  const mesh=new T.Mesh(geometry,m);mesh.name='frontenac-powder';mesh.frustumCulled=false;root.add(mesh);
  return {mesh,time,powder:true};
}
// Blend exposure tests, never the roof heights themselves. A half-metre
// grid can otherwise stamp square holes into the snow under each awning.
// Only the powder edge shifts, so dry interiors and flake culling still
// use the original roof chart. Follow the plaza and terrace foot traffic.
const frontenacSnowSurface={id:'frimas',accumulation:`
  vec2 chart=vec2(textureSize(uSnowRoof,0));
  vec2 cell=snowUv*chart-.5+(grainSnow.rb-.5)*vec2(1.2,.73)
      +(driftSnow.br-.5)*vec2(.64,1.32);
  vec2 uv=(floor(cell)+.5)/chart,stepUV=1./chart;
  vec4 roofs=vec4(texture2D(uSnowRoof,uv).r,texture2D(uSnowRoof,uv+vec2(stepUV.x,0.)).r,
      texture2D(uSnowRoof,uv+vec2(0.,stepUV.y)).r,texture2D(uSnowRoof,uv+stepUV).r);
  vec4 clearSky=smoothstep(-.30,-.11,snowPoint.y-uSnowBounds.z-roofs*uSnowBounds.w);
  vec2 edge=mix(clearSky.xz,clearSky.yw,fract(cell.x));
  float exposed=smoothstep(.03,.94,mix(edge.x,edge.y,fract(cell.y))+.25*(fleck-.5));
  if(any(lessThan(snowUv,vec2(0.)))||any(greaterThanEqual(snowUv,vec2(1.))))exposed=1.;
  float walk=abs(snowPoint.z-49.+.4*sin(.32*snowPoint.x));
  float tread=(1.-smoothstep(.46,1.86,walk))*smoothstep(5.1,5.5,snowPoint.y);
  float lane=abs(abs(snowPoint.z-100.+.39*sin(.27*snowPoint.x))-.82);
  float wheel=(1.-smoothstep(.09,.29,lane))*smoothstep(43.,49.,snowPoint.x);
  float buildUp=fleck+uSnowDepth-.32*tread-.29*wheel;
`};

function createFrontenacWeather(G,root,layout,art){
  const climate=window.CZFrontenacClimate;
  const {weather,season,daylight}=climate;
  const wind={summer:.077,autumn:.122,winter:.073,snowstorm:.27,rainstorm:.17};
  const effects=createBasiliqueWeather(G,root,layout,art,{id:'frontenac',climate,snowSurface:frontenacSnowSurface,
    particles:season==='autumn'?basiliqueLeaves:frontenacPowder,fog:[60,185],
    ambience:[
      {id:'maritime-wind',synth:'wind',diffuse:true,position:[50,8,58],range:148,gain:wind[weather]??.115},
      ...(season==='winter'?[]:[{id:'maple-rustle',synth:'cloth',position:[19,11,56],range:48,gain:season==='autumn'?.11:.063}]),
      ...(weather==='summer'&&daylight>.3?[{id:'terrace-birds',synth:'bird',position:[20,10,38],range:47,gain:.105,triggered:true,interval:21}]:[]),
      {id:'st-lawrence',synth:'sea',position:[55,-8,130],range:107,gain:.08},
      {id:'boards',synth:'rope_creak',position:[45,5.6,48],range:16,gain:.12,triggered:true,interval:9.2},
      {id:'crypt-echo',synth:'drip',position:[54,1,53],range:20,gain:.091,eqProfile:'stone_vault'},
      {id:'station',synth:'hum',position:[83,1,61],range:26,gain:.066,eqProfile:'stone_vault'},
      {id:'ballroom',synth:'pipe',position:[81,10,25],range:20,gain:.045,eqProfile:'stone_vault'}
    ],gain(id,base,inside){return base*((id==='station'||id==='ballroom')===inside?1:.19);}
  });
  return {...effects,season};
}

export { createFrontenacWeather, frontenacBackdrop, frontenacConfigure, frontenacGround };
