import { Vector3 } from '../../../vendor/three/three.module.min.js';
import { createDefusalLocations } from '../../../engine/simulation/defusal.js';
import { createRescueBotObjectives } from '../../../engine/bots/rescue.js';

export const ambience=[
  ['west-falls','fountain',[23,1.2,51],21,.24],['bridge-rapids','sea',[10,.4,72],16,.20],
  ['treetop-spray','rain',[9,3,45],12,.14],['filtration','fan',[46,2,12],23,.11],
  ['tunnel','hum',[49,3,48],22,.095],['pump','pipe',[56,-1,60],14,.13],
  ['drain','drip',[49,-.4,56],11,.075],['compressor','pipe',[89,0,64],18,.10],
  ['manifold','drip',[81,1,48],14,.085],['foyer','fan',[50,5,84],18,.058],
  ['specimens','hum',[18,4,15],16,.072],['reef','fountain',[84,4,12],14,.06],
].map(([id,synth,position,range,gain])=>({id,synth,position,range,gain,eqProfile:'stone_vault'}));

function footfalls(physics){
  const probe=new Vector3(),down=new Vector3(0,-1,0);
  return (event,emit)=>{
    if(event.type!=='step')return emit(event);
    if(event.walking)return;
    const {x,y,z}=event.position;
    const material=physics.raycast(probe.set(x,y+.2,z),down,.65)?.surface;
    const step=(range,audioMaterial,echo=false)=>emit({...event,audioMaterial,
      range:range/(event.loudness||1),...(echo&&{eqProfile:'stone_vault'})});
    switch(material){
      case 'wood':return step(x<32?18:20,'wood');
      case 'tile':return x<32?step(21,'stone'):step(z<80?26:22,'stone',true);
      case 'metal':return step(29,'metal',true);
      case 'concrete':return step(27,'concrete',true);
      default:return emit(event);
    }
  };
}

export function abyssMap(G,mode,variant=globalThis.__CHOKEPOINT_MAP?.variant){
  const {layout:l,crates}=G.level,{floor,staging}=createDefusalLocations(G,'Abyss');
  const at=p=>floor(...p),spawns={},buyZones={};
  const rescue=mode==='hostage';
  for(const team of ['MRC','OPS']){
    const side=rescue?team:team==='MRC'?'OPS':'MRC';
    spawns[team]=l.spawns[side].map(p=>({...at(p),yaw:side==='OPS'?0:Math.PI}));
    buyZones[team]=l.buyZones[side];
  }
  const base={spawns,buyZones,playFootfall:footfalls(G.physics)};
  const A=at(l.siteGoals.A),B=at(l.siteGoals.B);
  const west=[floor(21.5,2.5,25),floor(18,2.5,31)];
  const east=[floor(79,2,21.8),floor(84.6,2,29.6)];
  // Prime the long routes between decks during the first buy freeze.
  if(!rescue)return {...base,prepareSiteRoutes:true,sites:l.sites,siteGoals:{A,B},crates,staging,
    sitePositions:{A:[A,...west],B:[B,...east]}};
  const missionTeam=variant==='abyss_pipe_extract'?'OPS':variant==='abyss_catwalk_lockdown'?'MRC':undefined;
  return {...base,id:'abyss',missionTeam,
    hostageCast:{pool:['dr_nakamura','field_biologist','sleep_deprived_technician','chef','scientist','professor_hawthorne']},
    hostages:l.hostages.map(at),rescueGoal:at(l.rescueGoal),rescueZones:l.rescueZones,
    guardPositions:[...west,floor(49,.5,34.4),...east],
    intercept:[floor(17,0,67),floor(49,.5,49),floor(58,-2.8,54)],
    approaches:[
      [[17,0,80],[17,0,60],[14,2.5,43],[18,2.5,32]],
      [[49,.5,66],[49,.5,35]],
      [[80, -1.5,83],[80,-1.5,56],[82,2,33]],
      [[58,-2.8,69],[58,-2.8,54],[81,-1.5,54],[82,2,33]],
    ].map(lane=>lane.map(at))};
}

// Keep the two guards on each wing until a pickup. Cutoffs use fixed
// landmarks, never the current location or heading of the opposing escort.
export function abyssBots(options){
  const {match,map}=options,shared=createRescueBotObjectives(options);
  let objective;
  const orders=new Map();
  return {objective(bot,ordinal,roster,context){
    if(objective!==match.state.objective){
      objective=match.state.objective;orders.clear();
      for(const team of ['OPS','MRC'])match.state.players.filter(p=>p.team===team).forEach((p,i)=>{
        const slots=map.missionTeam==='MRC'?[2,0,3,1,4]:[0,1,2,3,4];
        const lanes=map.missionTeam==='OPS'?[2,0,0,1,3]:[0,2,1,3,0];
        orders.set(p.id,{slot:slots[i],lane:map.approaches[lanes[i]],next:0});
      });
    }
    const order=orders.get(bot.id);
    if(!order)return shared.objective(bot,ordinal,roster,context);
    if(bot.team==='MRC'){
      const [west,east]=objective.hostages.map(h=>!!h.leader&&!h.rescued);
      let position=map.guardPositions[order.slot];
      if(west&&order.slot===3)position=map.intercept[0];
      if(east&&order.slot===1)position=map.intercept[2];
      if((west||east)&&order.slot===2)position=map.intercept[1];
      return {role:'guard',position};
    }
    if(match.state.roundElapsed<24&&objective.hostages.every(h=>!h.used&&h.health>0)){
      if(context?.navStatus?.state==='failed')order.next=order.lane.length;
      while(order.lane[order.next]&&CZ.distance(bot.position,order.lane[order.next])<1.3)order.next++;
      if(order.lane[order.next])return {role:'abyss-approach',position:order.lane[order.next]};
    }
    return shared.objective(bot,ordinal,roster,context);
  }};
}
