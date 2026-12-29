import { basiliqueGround, createBasiliqueWeather } from '../../shared/basilique-environment.js';
import { isotopeRainCover } from '../../shared/isotope-storm.js';
export { configure } from './polar-sky.js';
export { backdrop } from './icefield.js';

export function ground(G) {
  return {...basiliqueGround(G),kind:'aurora'};
}

// Both the glazed span and its deck shelter the court. Stair and tunnel
// covers follow the actual grade instead of a box projected over the exits.
export function shelterChart(T,layout) {
  const rainFaces=layout.slabs.map(s=>s.top).concat(layout.canopies??[]);
  return isotopeRainCover(T,{boxes:layout.boxes,rainFaces,ramps:[],glass:[]},
    {size:512,origin:-8,span:128,bottom:-6,range:24});
}

function ambience(layout,climate) {
  const {weather}=climate;
  const cold=weather==='snowstorm',storm=weather==='rainstorm',heat=weather==='heat-wave';
  const above=(kind,fallback)=>{
    const p=layout.props.find(p=>p.kind===kind);
    return p?[p.x,p.y+p.h+.12,p.z]:fallback;
  };
  return [
    {id:'maritime-wind',synth:heat?'wind':'alpine_blizzard',diffuse:true,position:[50,8,50],range:148,
      gain:cold?.24:storm?.16:heat?.047:.091},
    {id:'cryo-cooling',synth:'fan',position:above('console',[20,4.2,26]),range:24,gain:.097},
    {id:'geothermal',synth:'hum',position:above('turbine',[76,5,26]),range:28,gain:.12,eqProfile:'stone_vault'},
    {id:'trench-steam',synth:'steam',position:[47.86,-2.32,68.5],range:17,gain:.096,eqProfile:'parking_garage'},
    {id:'glacier',synth:'ice_groan',position:[82,-1,61],range:24,gain:.085,triggered:true,interval:19.7},
    {id:'sound',synth:'sea',position:[-18,-6,52],range:52,gain:storm?.21:.105},
  ];
}

// Industrial textures replace Three's roughness and metalness chunks, so
// the standard wetness/snow hooks cannot modify the final material there.
function industrialWeather(root,cover,rain,winter) {
  if (!rain&&!winter) return;
  const seen=new Set();
  root.traverse(({material:m})=>{
    if (!m?.userData?.sl || m.transparent || seen.has(m) ||
        !Object.hasOwn(m.defines,'SL_FX') || Object.hasOwn(m.defines,'SL_TRIPLANAR')) return;
    seen.add(m);
    const before=m.onBeforeCompile.bind(m),key=m.customProgramCacheKey();
    m.customProgramCacheKey=()=>key+(rain?'|aurora-rain':'|aurora-powder');
    m.onBeforeCompile=(shader,renderer)=>{
      before(shader,renderer);
      shader.uniforms.polarRoof={value:cover.texture};
      shader.uniforms.polarBounds={value:cover.bounds};
      shader.uniforms.polarDepth={value:rain||1};
      shader.fragmentShader=`
        uniform sampler2D polarRoof;
        uniform vec4 polarBounds;
        uniform float polarDepth;
      `+shader.fragmentShader.replace('#include <lights_physical_fragment>',`
        vec2 uvPolar=(vSlPos.xz-polarBounds.x)/polarBounds.y;
        float roofY=polarBounds.z+texture2D(polarRoof,uvPolar).r*polarBounds.w;
        float openAir=smoothstep(-.26,-.06,vSlPos.y-roofY);
        ${rain?`
          float thaw=polarDepth*openAir*mix(.07,.92,slUp)*(.66+.34*slMac);
          roughnessFactor=mix(roughnessFactor,min(roughnessFactor,.17+.14*slORM.g),thaw);
          diffuseColor.rgb*=1.-.25*thaw;`:`
          float frost=slUp*openAir*smoothstep(.12,.62,.68*slMac+.32*slMac2);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.64,.75,.85),frost);
          roughnessFactor=mix(roughnessFactor,.94,frost);
          metalnessFactor*=1.-frost;`}
        #include <lights_physical_fragment>`);
    };
    m.needsUpdate=true;
  });
}

export function createEnvironment(G,layout,root) {
  const T=G.THREE,climate=window.CZAuroraClimate;
  const heat=climate.weather==='heat-wave', rain=climate.weather==='rainstorm'?1:climate.weather==='coastal-rain'?.57:0;
  const cover=shelterChart(T,layout);
  const lampSites=layout.lamps.map(([x,y,z,color=0xebf8ff,power=1])=>({x,y,z,color,power}));
  const weather=createBasiliqueWeather(G,root,layout,{lampSites,beaconSites:[]},{
    id:'aurora',climate,cover,rainScale:rain,particles:()=>null,fog:heat?[36,124]:[45,155],
    ambience:ambience(layout,climate),
    gain(id,base,inside) {
      const machinery=id!=='sound';
      return base*(inside===machinery?1:.23);
    },
    snowSurface:{id:'aurora',accumulation:`
      float snowTop=uSnowBounds.z+texture2D(uSnowRoof,snowUv).r*uSnowBounds.w;
      float exposed=smoothstep(-.26,-.07,snowPoint.y-snowTop);
      float buildUp=fleck+uSnowDepth-.19;`}
  });
  for(const [index,lamp] of weather.lights.entries()){
    lamp.name='aurora-luminaire-'+index;
    lamp.distance=13;
  }
  G.mats.uniforms.wet.value=0;
  industrialWeather(root,cover,rain,climate.winter);
  Object.assign(G.render.tune,{aoRadius:.72,aoStrength:.87,aoIntensity:1.46,lookSat:1.07,
    grain:.0017,ca:.0001,bloom:climate.body==='moon'?.047:.031});
  return {
    weather,shedLights:weather.lights,ambientSources:weather.ambientSources,ambientGain:weather.ambientGain,
    spriteDaylightAt:weather.spriteDaylightAt,wetnessAt:weather.wetnessAt,groundWetnessAt:weather.groundWetnessAt,
    update:weather.update,
  };
}
