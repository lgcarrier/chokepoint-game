// Package contents supply positions, materials and mission data only.
// Rendering, collision, navigation and match logic all belong to the game.
import { drawYard, drawSurroundings } from './yard.js';

const centre = ([x,z,X,Z]) => [(x+X)/2,(z+Z)/2];
const zone = ([x,z,X,Z]) => ({min:{x,y:0,z}, max:{x:X,y:2.6,z:Z}});
const surfaces = {stone:'concrete',terracotta:'concrete',wood:'wood',zinc:'metal',steel:'metal',paving:'concrete'};

export function solids(data) {
  const [w,d] = data.size.map(v=>v/2);
  const boxes = [];
  function box(area,height,material,bottom=0) {
    const [x,z,X,Z] = area;
    boxes.push({min:[x,bottom,z], max:[X,height,Z], material, surface:surfaces[material]});
  }
  box([-w-1,-d-1,w+1,d+1],0,'paving',-.5);
  box([-w-1,-d-1,w+1,-d],8,'stone');
  box([-w-1,d,w+1,d+1],8,'stone');
  box([-w-1,-d,-w,d],8,'stone');
  box([w,-d,w+1,d],8,'stone');
  for (const {area,height,material} of data.blocks) box(area,height,material);
  return boxes;
}

function rounds(api,G,data,variant,name) {
  const {floor,staging} = api.createDefusalLocations(G,name);
  const at = ([x,z]) => floor(x,0,z);
  const spawns = {}, buyZones = {};
  for (const side of ['OPS','MRC']) {
    const [X,Z] = centre(data.buyZones[side==='OPS'?'MRC':'OPS']);
    spawns[side] = data.spawns[side].map(([x,z]) => ({
      ...at([x,z]), yaw:Math.atan2(x-X,z-Z)
    }));
    buyZones[side] = [zone(data.buyZones[side])];
  }
  if (variant.id==='hostage') {
    const hostages = variant.hostages.map(at);
    const rescueGoal = at(centre(variant.rescue));
    return {spawns,buyZones,hostages,rescueGoal,rescueZones:[zone(variant.rescue)],
      guardPositions:[...hostages,spawns.MRC[0]].slice(0,5)};
  }
  const sites = {}, siteGoals = {}, sitePositions = {};
  for (const [letter,area] of Object.entries(variant.sites)) {
    sites[letter] = zone(area);
    siteGoals[letter] = at(centre(area));
    sitePositions[letter] = staging(siteGoals[letter]);
  }
  return {spawns,buyZones,sites,siteGoals,sitePositions,staging,crates:G.level.crates};
}

export function createScene(api,data,selected) {
  const id = typeof selected === 'string' ? selected : selected?.id;
  const variant = data.variants.find(v=>v.id===id);
  if (!variant) throw new Error('Unavailable map variant');
  const name = data.names.en;
  const [w,d] = data.size.map(v=>v/2);
  function configure() {
    const {Mn:sun,en:sky,Pr:presets} = api;
    sun.dir.set(-.56,.83,.37).normalize();
    sun.color.setRGB(1,.88,.73);
    sun.intensity = 4;
    sky.zenith.setRGB(.11,.33,.55);
    sky.horizon.setRGB(.87,.78,.65);
    sky.horizonAway.setRGB(.54,.68,.74);
    sky.fog.setRGB(.66,.68,.64);
    for (const preset of Object.values(presets)) preset.rain = 0;
    api.H6 = `
      precision highp float;
      varying vec3 vDir;
      uniform float uEnv;
      uniform vec3 uSunDir,uZen,uHor,uHorAway,uSunCol;
      void main(){
        vec3 d = normalize(vDir);
        float facing = max(0.0, dot(d,uSunDir));
        vec3 horizon = mix(uHorAway,uHor,smoothstep(-0.5,0.8,facing));
        vec3 sky = mix(horizon,uZen,pow(max(d.y,0.0),0.54));
        sky += uSunCol * (0.14 * pow(facing,18.0) + 0.74 * pow(facing,210.0));
        sky += uSunCol * (1.0-uEnv) * 32.0 * smoothstep(0.99989,0.99997,facing);
        gl_FragColor=vec4(sky,1.0);
      }`;
  }
  function level(G) {
    api.matchPerformance(G);
    const T = G.THREE;
    const vector = (x,z,height=0) => new T.Vector3(x,height,z);
    const brushes = solids(data), crates = [];
    for (const {min,max,material,surface} of brushes) {
      const box = G.physics.addBox(min,max,{surface,tag:'yard-'+material});
      if (material==='wood' || material==='steel') crates.push({min:box.min,max:box.max});
    }
    const root = drawYard(T,data,variant,brushes);
    G.scene.add(root);
    G.render.post.wet = 0;
    G.mats.uniforms.wet.value = 0;
    Object.assign(G.render.tune,{volSigma:.0011,volFarHaze:.18,aoRadius:.27,aoIntensity:.65,
      aoStrength:.55,grain:.003,ca:.0001,bloom:.036,vignette:.11,lookSat:1.02});
    const [x,z] = data.spawns.MRC[0];
    const [X,Z] = data.spawns.OPS[0];
    const extraction = variant.rescue ? centre(variant.rescue) : [X,Z];
    const points = variant.sites ? Object.values(variant.sites).map(centre) : variant.hostages;
    const cinematicPath = [[x,z],...points,[X,Z]].map(([a,b]) => ({
      pos:[a,1.65,b],look:[0,1.35,0]
    }));
    const stats = {tris:brushes.length*12,meshes:root.children.length,brushes:brushes.length,
      crates:crates.length,props:0,doors:0,breakables:0};
    const down = vector(0,0,-1);
    return {
      root,brushes,crates,stats,cinematicPath,
      diagnostics:()=>({map:data.id,variant:id,version:data.version,sourceGeometry:stats}),
      playerStart:{pos:vector(x,z),yaw:Math.atan2(x-X,z-Z)},
      extraction:{pos:vector(...extraction),radius:2},
      objectives:[],enemySpawns:[],coverPoints:[],placed:[],
      zones:[{name:'yard',min:[-w,-d],max:[w,d]}],
      interiorBoxes:[],skylights:[],shedLights:[],
      vantage:{stairsFoot:vector(x,z),roof:vector(X,Z)},
      groundSurfaceAt(x,z) {
        const h = (G.player?.pos.y ?? 0)+.4;
        return G.physics.raycast(vector(x,z,h),down,2)?.surface || 'concrete';
      },
      reset(){},update(){ G.render.post.wet=0; }
    };
  }
  function backdrop(G) {
    const root = drawSurroundings(G.THREE,data);
    G.scene.add(root);
    return {stub:false,root,skyline:root,boat:null,crane:null,ship:null,gulls:null,update(){}};
  }
  function ground(G) {
    return {stub:false,kind:'dry-yard',isPuddle:()=>false,wetnessAt:()=>0,
      surfaceAt:(x,z)=>G.level.groundSurfaceAt(x,z),
      update(){ G.render.post.wet=0; G.mats.uniforms.wet.value=0; }};
  }
  function installRounds(G,config) {
    const createMap = game=>rounds(api,game,data,variant,name);
    if (variant.id==='defusal') return api.installDefusalRounds(G,config,name,createMap);
    return api.installMatchRounds(G,{...config,hostageSpeed:4.9},{
      mapName:name,createMap,createBotObjective:api.createRescueBotObjectives,
      individualHostageMarkers:true,titlePremise:'Escort the hostages to the rescue zone.'
    });
  }
  return {configure,level,backdrop,ground,installRounds,bounds:[-w-2,w+2,-d-2,d+2],maxHeight:30};
}
