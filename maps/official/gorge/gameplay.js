import {createDefusalLocations} from '../../../engine/simulation/defusal.js';
import {createRescueBotObjectives} from '../../../engine/bots/rescue.js';

export const footsteps={
  cobble:['stone',19],stair:['stone',21],concrete:['concrete',20],wood:['wood',24],
  wet:['concrete',17],shop:['wood',22],church:['stone',26],sand:['dirt',17]
};
function footfalls(G){
  const probe=new G.THREE.Vector3(),down=new G.THREE.Vector3(0,-1,0);
  return (event,emit)=>{
    if(event.type!=='step')return emit(event);
    if(event.walking)return;
    const {x,y,z}=event.position;
    const surface=G.physics.raycast(probe.set(x,y+.23,z),down,.8)?.surface;
    if(!footsteps[surface])return emit(event);
    const [audioMaterial,radius]=footsteps[surface];
    return emit({...event,audioMaterial,range:radius/(event.loudness||1),
      ...(surface==='church'&&{eqProfile:'stone_vault'})});
  };
}

export function roundMap(G,rescue,mission=globalThis.__CHOKEPOINT_MAP?.variant){
  const l=G.level.layout,{floor,staging}=createDefusalLocations(G,'Gorge');
  const at=pts=>pts.map(p=>floor(...p)),spawns={},buyZones={};
  for(const team of ['OPS','MRC']){
    const side=rescue?team:team==='OPS'?'MRC':'OPS';
    spawns[team]=l.spawns[side].map(p=>({...floor(...p),yaw:side==='OPS'?0:Math.PI}));
    buyZones[team]=l.buyZones[side];
  }
  const map={spawns,buyZones,playFootfall:footfalls(G)};
  if(!rescue){
    const A=floor(...l.goals.A),B=floor(...l.goals.B);
    return {...map,prepareSiteRoutes:true,sites:l.sites,crates:l.crates,staging,siteGoals:{A,B},
      sitePositions:{A:[A,...at([[58,9.5,15],[69,9.5,24]])],B:[B,...at([[74,1.5,64],[81,1.5,72]])]}};
  }
  return {...map,missionTeam:mission==='gorge_church_siege'?'OPS':mission==='gorge_high_ground_hold'?'MRC':undefined,
    hostages:at(l.hostages),rescueGoal:floor(...l.rescueGoal),rescueZones:l.rescueZones,
    guardPositions:at([[61.5,9.5,12.5],[68,9.5,18.6],[48,8,19.5],[74,4.5,44],[74,1.5,72]]),
    intercept:at([[38,8,18],[51,2.5,44],[58,-1.8,72]]),
    approaches:[
      at([[23,2.5,45],[15,2.5,41],[16,8,21],[38,8,18]]),
      at([[23,2.5,45],[48,2.5,44],[71,4.5,44]]),
      at([[51,-1.8,72],[74,1.5,71],[81,1.5,64],[81,4.5,44]])
    ]};
}

// Posts react to the objective state only. Never track an unseen escort.
// The shared rescue planner owns all interactions, recoveries and regrouping.
export function gorgeBots(options){
  const {match,map}=options,rescue=createRescueBotObjectives(options);
  let round;
  const orders=new Map();
  return {objective(bot,ordinal,roster,context){
    if(round!==match.state.objective){
      round=match.state.objective;
      orders.clear();
      for(const team of ['OPS','MRC'])match.state.players.filter(p=>p.team===team).forEach((p,i)=>{
        orders.set(p.id,{slot:i,lane:map.approaches[[0,1,2,0,1][i]],next:0});
      });
    }
    const order=orders.get(bot.id);
    if(bot.team==='MRC'){
      const intercept=order.slot>=2&&round.hostages.some(h=>h.leader&&!h.rescued);
      return {role:'guard',position:intercept?map.intercept[order.slot-2]:map.guardPositions[order.slot]};
    }
    if(match.state.roundElapsed<29&&round.hostages.every(h=>!h.used&&h.health>0)){
      if(context?.navStatus?.state==='failed')order.next=order.lane.length;
      while(order.next<order.lane.length&&CZ.distance(bot.position,order.lane[order.next])<1.35)order.next++;
      if(order.lane[order.next])return {role:'gorge-approach',position:order.lane[order.next]};
    }
    return rescue.objective(bot,ordinal,roster,context);
  }};
}
