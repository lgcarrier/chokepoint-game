import { createDefusalLocations, installDefusalRounds } from '../../../engine/defusal.js';
import { createRescueBotObjectives } from '../../../engine/bots/rescue.js';
import { installMatchRounds } from '../../../engine/match.js';

function createCanopyRoundMap(G,mode) {
  const {layout,crates}=G.level;
  const {floor,staging}=createDefusalLocations(G,'Canopy');
  const anchor=id=>floor(...layout.anchors[id]),spawns={},buyZones={};
  const S='spawn_spec_ops_jungle_lz';
  const A='hostage_1_temple_terrace',B='hostage_2_comm_hangar',W='west_red_dirt_trail';
  const K='temple_steps_short',M='mid_stone_aqueduct',R='mid_river_gorge',E='east_temple_tunnels';
  for(const team of ['OPS','MRC']){
    const side=mode==='hostage'?team:team==='OPS'?'MRC':'OPS';
    spawns[team]=layout.spawns[side].map(p=>({...floor(...p),yaw:side==='OPS'?0:Math.PI}));
    buyZones[team]=layout.buyZones[side];
  }
  const probe=new G.THREE.Vector3(),down=new G.THREE.Vector3(0,-1,0);
  const contacts={dirt:['dirt',17],stone:['stone',21],metal:['metal',24],water:['water',27],stone_tunnel_reverb:['stone',28]};
  function playFootfall(event,emit){
    if(event.type!=='step')return emit(event);
    const {x,y,z}=event.position;
    const surface=G.physics.raycast(probe.set(x,y+.2,z),down,.75)?.surface;
    const contact=contacts[surface];
    return emit(contact?{...event,audioMaterial:contact[0],range:contact[1]/(event.loudness||1),
      ...(surface==='stone_tunnel_reverb'&&{eqProfile:'stone_vault'})}:event);
  }
  const map={spawns,buyZones,playFootfall};
  if(mode==='defusal'){
    const siteGoals={A:floor(...layout.siteGoals.A),B:floor(...layout.siteGoals.B)};
    return {...map,sites:layout.sites,siteGoals,crates,staging,
      sitePositions:{A:[siteGoals.A,anchor(K),anchor(W)],B:[siteGoals.B,anchor(E),floor(...layout.chokes.exit)]}};
  }
  function route(...ids){
    const path=[];
    for(let i=1;i<ids.length;i++){
      const a=ids[i-1],b=ids[i];
      const edge=layout.connections.find(e=>e.from===a&&e.to===b||e.from===b&&e.to===a);
      for(const [x,y,z] of [...(edge.from===a?edge.via:[...edge.via].reverse()),layout.anchors[b]])path.push({x,y,z});
    }
    return path;
  }
  const scenario=globalThis.__CHOKEPOINT_MAP?.variant;
  const raid=scenario==='canopy_hangar_snatch',hold=scenario==='canopy_aqueduct_hold';
  if(hold){
    spawns.MRC[0]={...anchor(M),yaw:Math.PI};
    const mid=spawns.MRC[0];
    buyZones.MRC=[...buyZones.MRC,{min:{x:mid.x-1.5,y:mid.y-.1,z:mid.z-1.5},max:{x:mid.x+1.5,y:mid.y+2,z:mid.z+1.5}}];
  }
  const hostages=(raid?layout.hangarHostages:layout.hostages).map(p=>floor(...p));
  return {...map,scenario,missionTeam:raid?'OPS':hold?'MRC':undefined,
    hostages,atHangar:hostages.map(p=>CZ.contains(layout.sites.B,p)),
    guardPositions:[floor(20,3.5,30.5),anchor(K),anchor(M),floor(81,1,30.2),floor(86.7,1,18.2)],
    rescueZones:layout.rescueZones,rescueGoal:floor(...layout.rescueGoal),
    routes:{west:route(S,W,A),mid:route(S,R,M,K,A),east:route(S,E,B),riverReturn:route(B,E,R,S)},
    intercept:{mid:anchor(M),west:anchor(W),river:anchor(R)}};
}

function createCanopyHostageBots(options) {
  const {match,map,seed=0}=options,shared=createRescueBotObjectives(options);
  const near=(a,b)=>Math.abs(a.y-b.y)<.75&&Math.hypot(a.x-b.x,a.z-b.z)<1.25;
  let objective;
  const orders=new Map(),escorts=new Map();
  function deploy(){
    objective=match.state.objective;
    orders.clear();escorts.clear();
    const lanes=map.scenario==='canopy_hangar_snatch'?['east','west','west','east','east']:
      map.scenario==='canopy_aqueduct_hold'?['mid','mid','east','west','mid']:['west','mid','east','east','west'];
    const offset=((seed+match.state.round)>>>0)%5;
    for(const team of ['MRC','OPS'])match.state.players.filter(p=>p.team===team).forEach((p,i)=>{
      const slot=(i+offset)%5;
      orders.set(p.id,{slot,lane:lanes[slot],next:0});
    });
  }
  function next(order,bot,status){
    const path=map.routes[order.lane];
    while(order.next<path.length&&near(bot.position,path[order.next]))order.next++;
    const p=path[order.next];
    if(p&&status?.state==='failed'&&status.target&&near(p,status.target)){order.next=path.length;return;}
    return p;
  }
  return {objective(bot,ordinal,roster,context){
    if(objective!==match.state.objective)deploy();
    const order=orders.get(bot.id),hostages=objective.hostages;
    if(bot.team==='MRC'){
      const east=order.slot<2;
      if(order.slot!==2&&hostages.some((h,i)=>h.leader&&!h.rescued&&map.atHangar[i]===east))
        return {role:'guard',position:order.slot%2?map.intercept.mid:east?map.intercept.river:map.intercept.west};
      return {role:'guard',position:map.guardPositions[order.slot]};
    }
    if(match.state.roundElapsed<34&&hostages.every(h=>h.health>0&&!h.used&&CZ.distance(bot.position,h.position)>match.config.interactionDistance)){
      const position=next(order,bot,context?.navStatus);
      if(position)return {role:'canopy-'+order.lane,position};
    }
    const job=shared.objective(bot,ordinal,roster,context);
    if(map.scenario==='canopy_hangar_snatch'&&job?.role==='escort'&&!near(job.position,bot.position)){
      if(!escorts.has(bot.id))escorts.set(bot.id,{lane:'riverReturn',next:0});
      const position=next(escorts.get(bot.id),bot,context?.navStatus);
      if(position)return {...job,position};
    }
    return job;
  }};
}

function installCanopyHostageRounds(G,config){
  const solo=globalThis.__CHOKEPOINT_MAP?.group==='solo';
  return installMatchRounds(G,{...config,hostageSpeed:4.9,...(solo&&{mp_maxrounds:1,mp_halftime:0,mp_startmoney:3200})},{
    mapName:'Canopy',createMap:game=>createCanopyRoundMap(game,'hostage'),createBotObjective:createCanopyHostageBots,
    individualHostageMarkers:true,titlePremise:globalThis.__CHOKEPOINT_MAP?.variant==='canopy_hangar_snatch'
      ?'Lead the captives from the signal hangar to the jungle clearing.'
      :'Lead the captives from the temple and signal hangar to the jungle clearing.'});
}
function installCanopyDefusalRounds(G,config){
  return installDefusalRounds(G,config,'Canopy',game=>createCanopyRoundMap(game,'defusal'));
}

export { installCanopyDefusalRounds, installCanopyHostageRounds };
