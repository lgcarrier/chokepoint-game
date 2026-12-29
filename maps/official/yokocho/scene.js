import {matchPerformance} from '../../../engine/performance.js';
import {Mn,en} from '../../../engine/world.js';
import {addBasiliqueCollision} from '../../shared/basilique-layout.js';
import {basiliqueConfigure,basiliqueGround,createBasiliqueWeather} from '../../shared/basilique-environment.js';
import {isotopeRainCover} from '../../shared/isotope-storm.js';
import {kowloonBackdrop} from '../kowloon/kowloon-environment.js';
import {yokochoLayout} from './layout.js';
import {buildDistrict} from './district.js';
import {defusal,hostage} from './rounds.js';

function configure(){
  const climate=basiliqueConfigure({authoredHour:0,snowfall:true,
    layer:id=>['coastal-wind','winter','snow','snowstorm'].includes(id)?id:'rainstorm',
    sun:sun=>sun.dir.set(-.46,.7,-.54).normalize()});
  if(climate.hour===null||climate.hour===0){
    Mn.dir.set(-.46,.70,-.54).normalize();
    Mn.color.setHex(0x95b8e4);Mn.intensity=.69;
    en.zenith.setHex(0x101c36);en.horizon.setHex(0x455574);
    en.horizonAway.setHex(0x354360);en.fog.setHex(climate.winter?0x394b66:0x182639);
  }
  window.CZYokochoClimate=climate;
}

function districtWeather(G,root,layout,art,climate){
  const tops=layout.faces.filter(f=>f.normal[1]>0).map(f=>f.points);
  const cover=isotopeRainCover(G.THREE,{boxes:layout.boxes,rainFaces:tops.concat(layout.rainFaces),ramps:[],glass:[]},
    {size:560,origin:-6,span:112,bottom:-6,range:32});
  const ambience=[
    {id:'maritime-wind',synth:'wind',diffuse:true,position:[50,5,50],range:145,gain:.092},
    {id:'city-boulevard',synth:'hum',position:[48,1,98],range:80,gain:.077},
    {id:'passing-traffic',synth:'flyby',position:[37,1,98],range:58,gain:.115,triggered:true,interval:14.3},
    {id:'arcade-chime',synth:'coin_return',position:[15,2,31],range:21,gain:.12,triggered:true,interval:9.7},
    {id:'drinks',synth:'hum',position:[19,1,54],range:12,gain:.073},
    {id:'refrigerator',synth:'fan',position:[50.6,-2,58],range:14,gain:.066},
    {id:'utility',synth:'pipe',position:[77,-2,64],range:19,gain:.07,eqProfile:'parking_garage'},
    {id:'subway',synth:'drip',position:[49,-2.4,48],range:19,gain:.084,eqProfile:'stone_vault'}
  ];
  const weather=createBasiliqueWeather(G,root,layout,art,{climate,cover,id:'yokocho',fog:[40,135],ambience,
    particles:()=>null,gain:(id,base,inside)=>{
      if(['utility','subway','refrigerator'].includes(id))return base*(G.camera.position.y<0?1:.06);
      return base*(id==='arcade-chime'?(inside?1:.23):inside?.3:1);
    }});
  // Pooling water extends under the cars and awnings. Filter the street
  // mask once, leaving the exact height lookup for cover and footsteps.
  if(climate.weather==='rainstorm'){
    const road=art.asphalt,T=G.THREE;
    const {width,data}=cover.texture.image,field=new Uint8Array(data.length);
    const grade=(.18-cover.bounds.z)*255/cover.bounds.w;
    for(let y=2;y<width-2;y++)for(let x=2;x<width-2;x++){
      let wet=0;
      for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++)
        if(data[(y+j)*width+x+i]<grade)wet+=(3-Math.abs(i))*(3-Math.abs(j));
      field[y*width+x]=Math.round(wet*255/81);
    }
    const water=new T.DataTexture(field,width,width,T.RedFormat);
    water.minFilter=water.magFilter=T.LinearFilter;water.needsUpdate=true;
    road.addEventListener('dispose',()=>water.dispose());
    const rain=root.getObjectByName('yokocho-downpour');
    const ripples=rain&&!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches&&G.quality.name!=='low';
    const before=road.onBeforeCompile.bind(road),key=road.customProgramCacheKey();
    road.customProgramCacheKey=()=>key+'-yokocho-runoff'+(ripples?'-drops':'');
    road.onBeforeCompile=(shader,renderer)=>{
      before(shader,renderer);
      shader.uniforms.uPavement={value:water};
      shader.fragmentShader='uniform sampler2D uPavement;\n'+shader.fragmentShader.replace('float mapDamp=',`
        vec2 edge=abs(mapWetPos.xz-vec2(50.,39.))-vec2(5.,7.);
        float scatter=texture2D(roughnessMap,mapWetPos.xz*.16).g;
        float runoff=texture2D(uPavement,mapRoofUv).r;
        mapRain=mix(mapRain,smoothstep(.02,.89,runoff+.15*(scatter-.5)),1.-step(.02,abs(mapWetPos.y)));
        float spray=max(edge.x,edge.y)+.66*(scatter-.5);
        mapRain=max(mapRain,.77*smoothstep(-1.64,.28,spray)*(1.-smoothstep(0.,.82,spray)));
        float mapDamp=`);
      if(ripples){
        // Use the rain pass's clock so that pausing freezes the rings too.
        shader.uniforms.uRainTime=rain.material.uniforms.t;
        shader.fragmentShader='uniform float uRainTime;\n'+shader.fragmentShader.replace('#include <normal_fragment_maps>',`
          #include <normal_fragment_maps>
          vec2 cell=mapWetPos.xz*1.66;
          vec3 jitter=fract(floor(cell).xyx*vec3(.1031,.1030,.0973));
          jitter+=dot(jitter,jitter.yzx+33.33);
          jitter=fract((jitter.xxy+jitter.yzz)*jitter.zyx);
          vec2 delta=fract(cell)-.5-(jitter.xy-.5)*.33;
          float age=fract(jitter.z+uRainTime*(.93+.36*jitter.x));
          float crest=(length(delta)-.302*age)*34.;
          float drop=(1.-smoothstep(.09,.94,age))*(1.-smoothstep(.66,1.9,abs(crest)));
          float nearby=1.-smoothstep(3.,10.,length(vViewPosition));
          vec2 tilt=delta*crest*drop*nearby*mapRain*mapUp*.83;
          normal=normalize(normal+mat3(viewMatrix)*vec3(tilt.x,0.,tilt.y));
        `);
      }
    };
  }
  return weather;
}

const shots={
  arcade:[20,2.18,35,20,3.4,22],mezzanine:[23,5.68,21,18.2,2.4,30],
  karaoke:[79,2.18,31,83,2.72,19],bar:[84,2.18,26,91,2.31,23],
  shrine:[48,1.68,20,47,3.5,4],torii:[52,1.68,19.75,63,2.38,20],
  lanterns:[17.5,1.68,68,19,3.19,52],porch:[19.8,1.68,50,20,3.36,36],
  taxi:[39.1,1.68,92.4,52,2.3,84],intersection:[50,1.68,92,50,1.79,81],
  bridge:[50.7,1.68,49.1,49,3.25,30],return:[57.6,1.68,53,57.6,-.93,42],
  fire:[34,2.18,18,34,4.5,30],subway:[47.6,-1.52,67.5,50,-1.5,54],
  underpass:[50,-1.52,42,48,-1.4,56],service:[75.6,-1.52,66,80,-1.38,55],
  east:[80.8,-1.52,48,81,1.6,36],booths:[77,2.18,19.3,81,2.55,14],
  overview:[68,57,87,50,0,50]
};

async function level(G){
  matchPerformance(G);
  const T=G.THREE,vec=p=>new T.Vector3(...p),root=new T.Group(),climate=window.CZYokochoClimate;
  root.name='yokocho';G.scene.add(root);
  const layout=yokochoLayout(),{crates}=addBasiliqueCollision(G.physics,layout,'yokocho-guard');
  const art=buildDistrict(G,layout,root,climate),weather=districtWeather(G,root,layout,art,climate);
  const stats={tris:art.triangles,meshes:art.draws,props:layout.props.length,brushes:layout.boxes.length,
    ramps:layout.ramps.length,crates:crates.length,doors:0,breakables:0};
  const diagnostics=()=>({map:'yokocho',geometry:stats,inventory:art.inventory,baseboards:art.trim,
    weather:weather.snapshot(),nav:G.physics.matchDebug.stats()});
  window.__yokocho={layout,shots,diagnostics,cutaway(active){art.cutaway(active);weather.cutaway(active);}};
  const down=new T.Vector3(0,-1,0),p=new T.Vector3();
  return {root,layout,crates,weather,stats,diagnostics,zones:layout.zones,playerStart:{pos:vec(layout.spawns.OPS[0]),yaw:Math.PI},
    extraction:{pos:vec(layout.rescueGoal),radius:4},objectives:[],enemySpawns:[],coverPoints:[],placed:[],skylights:[],
    cinematicPath:['arcade','lanterns','shrine','bridge','subway','karaoke'].map(key=>({
      pos:shots[key].slice(0,3),look:shots[key].slice(3)})),
    interiorBoxes:layout.shelters.map(s=>({min:vec(s.min),max:vec(s.max)})),
    vantage:{stairsFoot:vec(layout.anchors.north_arcade_stairs),roof:vec(layout.posts[1])},
    groundSurfaceAt(x,z){return G.physics.raycast(p.set(x,(G.player?.pos?.y??0)+.45,z),down,16)?.surface||'stone';},
    shedLights:weather.lights,ambientSources:weather.ambientSources,ambientGain:weather.ambientGain,
    spriteDaylightAt:p=>Math.max(p.y<0?.71:.5,weather.spriteDaylightAt(p)),
    wetnessAt:weather.wetnessAt,groundWetnessAt:weather.groundWetnessAt,reset(){},update:weather.update};
}

export function createScene(mode){
  if(!['defusal','hostage'].includes(mode))throw Error('Unsupported mission');
  return {configure,level,backdrop:kowloonBackdrop,ground:basiliqueGround,installRounds:mode==='hostage'?hostage:defusal};
}
