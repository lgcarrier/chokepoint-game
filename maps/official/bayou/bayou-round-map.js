import { createDefusalLocations, installDefusalRounds } from '../../../engine/defusal.js';
import { createRescueBotObjectives } from '../../../engine/bots/rescue.js';
import { installMatchRounds } from '../../../engine/match.js';

// Both objectives use the same deck and spawn elevations. Defusal sends the
// attacking Mercs from the landing and puts its defenders in the ranger post.
function createBayouRoundMap(G,mode) {
  const {layout,crates}=G.level,{floor,staging}=createDefusalLocations(G,'Bayou');
  const anchor=id=>floor(...layout.anchors[id]);
  const spawns={},buyZones={};
  for(const team of ['OPS','MRC']) {
    const side=mode==='hostage'?team:team==='MRC'?'OPS':'MRC';
    spawns[team]=layout.spawns[side].map(p=>({...floor(...p),yaw:side==='OPS'?0:Math.PI}));
    buyZones[team]=layout.buyZones[side];
  }
  const shared={spawns,buyZones,playFootfall:createBayouFootfalls(G)};
  if(mode==='defusal') {
    const mill=floor(...layout.siteGoals.A),compound=floor(...layout.siteGoals.B);
    const siteGoals={A:mill,B:compound};
    return {...shared,sites:layout.sites,siteGoals,staging,crates,
      sitePositions:{A:[mill,...staging(mill)],B:[compound,...staging(compound)]}};
  }
  const dock='spawn_spec_ops_airboat_dock',west='west_cypress_boardwalk',canal='mid_canal_underpass';
  const bridge='mid_covered_bridge',culvert='east_boathouse_culvert';
  function route(...zones) {
    const points=[];
    for(let i=1;i<zones.length;i++) {
      const from=zones[i-1],to=zones[i];
      const edge=layout.connections.find(e=>e.from===from&&e.to===to || e.from===to&&e.to===from);
      const via=edge.from===from?edge.via:[...edge.via].reverse();
      for(const p of [...via,layout.anchors[to]])points.push({x:p[0],y:p[1],z:p[2]});
    }
    return points;
  }
  const hostages=layout.hostages.map(p=>floor(...p));
  return {...shared,scenario:globalThis.__CHOKEPOINT_MAP?.variant,missionTeam:globalThis.__CHOKEPOINT_MAP?.side,
    hostages,atMill:hostages.map(p=>CZ.contains(layout.sites.A,p)),
    rescueZones:layout.rescueZones,rescueGoal:floor(...layout.rescueGoal),
    routes:{west:route(dock,west),bridge:route(dock,canal,bridge),culvert:route(dock,culvert)},
    guardPositions:[[18.7,3.5,26.9],[23.1,3.5,25.5],[52,2.55,44.7],[85.5,.5,24.9],[80.4,.5,28.3]].map(p=>floor(...p)),
    cutoffs:{west:anchor(west),canal:anchor(canal),bridge:anchor(bridge)}};
}

function createBayouFootfalls(G) {
  const origin=new G.THREE.Vector3(),down=new G.THREE.Vector3(0,-1,0);
  const surfaces={mud:['dirt',16],wood:['wood',22],wood_planks:['wood',25],water:['water',28],metal:['metal',29]};
  return (event,emit)=>{
    if(event.type!=='step')return emit(event);
    const p=event.position;
    const surface=G.physics.raycast(origin.set(p.x,p.y+.28,p.z),down,.9)?.surface;
    const profile=surfaces[surface];
    return emit(profile?{...event,audioMaterial:profile[0],range:profile[1]/(event.loudness||1)}:event);
  };
}

function createBayouHostageBots(options) {
  const {map,match,seed=0}=options,shared=createRescueBotObjectives(options);
  let current=null;
  const orders=new Map();
  function deploy() {
    current=match.state.objective;
    orders.clear();
    const lanes=map.scenario==='bayou_culvert_ambush'?['culvert','culvert','bridge','culvert','west']:
      map.scenario==='bayou_silent_extract'?['west','bridge','west','culvert','west']:['west','culvert','bridge','west','culvert'];
    for(const team of ['OPS','MRC']) {
      const squad=match.state.players.filter(p=>p.team===team);
      squad.forEach((p,index)=>orders.set(p.id,{slot:index,lane:lanes[(index+seed+match.state.round)%lanes.length],index:0}));
    }
  }
  return {objective(bot,ordinal,roster,context) {
    if(current!==match.state.objective)deploy();
    const {hostages}=current,order=orders.get(bot.id);
    if(bot.team==='MRC') {
      let post=map.guardPositions[order.slot%map.guardPositions.length];
      // Defenders react to an objective pickup. Each pair leaving the other
      // compound watches two authored exits without reading an enemy position.
      if(order.slot>=3 && hostages.some((h,i)=>h.leader && !h.rescued && map.atMill[i]))
        post=order.slot===3?map.cutoffs.bridge:map.cutoffs.west;
      if(order.slot<=1 && hostages.some((h,i)=>h.leader && !h.rescued && !map.atMill[i]))
        post=order.slot===0?map.cutoffs.bridge:map.cutoffs.canal;
      return {role:'guard',position:post,guardPost:post};
    }
    if(match.state.roundElapsed<32 && hostages.every(h=>!h.used)) {
      const route=map.routes[order.lane];
      while(order.index<route.length && CZ.distance(bot.position,route[order.index])<1.15)order.index++;
      const next=route[order.index];
      if(next && context?.navStatus?.state==='failed' && context.navStatus.target &&
          CZ.distance(next,context.navStatus.target)<.15)order.index=route.length;
      if(order.index<route.length)return {role:'bayou-'+order.lane,position:next,
        walking:map.scenario==='bayou_silent_extract' && order.lane==='west' && order.index>=2};
    }
    return shared.objective(bot,ordinal,roster,context);
  }};
}

function installBayouHostageRounds(G,config) {
  const settings={...config,hostageSpeed:4.9};
  if(globalThis.__CHOKEPOINT_MAP?.group==='solo')Object.assign(settings,{mp_maxrounds:1,mp_halftime:0,mp_startmoney:3200});
  return installMatchRounds(G,settings,{mapName:'Bayou',createMap:game=>createBayouRoundMap(game,'hostage'),
    createBotObjective:createBayouHostageBots,individualHostageMarkers:true,
    titlePremise:'Bring the sawmill and smuggler compound hostages to the airboat landing.'});
}

function installBayouDefusalRounds(G,config) {
  return installDefusalRounds(G,config,'Bayou',game=>createBayouRoundMap(game,'defusal'));
}

export { installBayouDefusalRounds, installBayouHostageRounds };
