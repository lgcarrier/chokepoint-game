import { Vector3 } from '../../../vendor/three/three.module.min.js';
import { createDefusalLocations } from '../../../engine/simulation/defusal.js';

function footfalls(physics) {
  const probe=new Vector3(),down=new Vector3(0,-1,0);
  const cues={
    weathered_steel_deck:{range:22},linoleum_tile_deck:{range:21,audioMaterial:'stone'},
    heavy_ribbed_steel_deck:{range:25,eqProfile:'glass_gallery'},
    hollow_steel_stairs:{range:28,audioMaterial:'vent'},
    engine_steel_grating_reverb:{range:29,audioMaterial:'grate',eqProfile:'stone_vault'}
  };
  return (event,emit)=>{
    if(event.type!=='step')return emit(event);
    if(event.walking)return;
    const {x,y,z}=event.position;
    const cue=cues[physics.raycast(probe.set(x,y+.18,z),down,.65)?.surface];
    return emit(cue?{...event,audioMaterial:'metal',...cue,range:cue.range/(event.loudness||1)}:event);
  };
}

function opening({match,site,seed,round},lanes,posts,mission) {
  const offset=(seed+round-1)>>>0,orders=new Map();
  const split=site==='A'?['port','port','port','mid','mid']:mission||offset%2?
    ['engine','engine','cars','cars','cars']:Array(5).fill('cars');
  for(const team of ['OPS','MRC']){
    match.state.players.filter(p=>p.team===team).forEach((p,i)=>{
      const slot=(mission?i:i+offset)%posts.length;
      orders.set(p.id,team==='OPS'?{post:posts[slot]}:{path:lanes[split[slot]],lane:split[slot],next:0});
    });
  }
  const near=(a,b)=>Math.abs(a.y-b.y)<.8&&Math.hypot(a.x-b.x,a.z-b.z)<1.2;
  return (bot,context)=>{
    const {objective,remaining,roundElapsed}=match.state,order=orders.get(bot.id);
    if(!order||bot.botTakeoverRound===round||objective.planted||objective.actor||
       objective.droppedAt!=null||remaining<15||roundElapsed>40)return null;
    const status=context?.navStatus;
    const failed=p=>status?.state==='failed'&&status.target&&near(status.target,p);
    if(order.post){
      if(!failed(order.post.position))return {role:'site-defense',...order.post};
      orders.delete(bot.id);
      return null;
    }
    const carrying=objective.carrier===bot.id;
    if(carrying&&match.mode.siteFor(bot)===site)return null;
    while(order.next<order.path.length&&near(bot.position,order.path[order.next]))order.next++;
    const position=order.path[order.next];
    if(!position||failed(position)){
      orders.delete(bot.id);
      return null;
    }
    return {role:'ferry-'+order.lane,position,mustAdvance:carrying};
  };
}

export function createFerryMap(G,mode,variant=globalThis.__CHOKEPOINT_MAP?.variant) {
  const {layout,crates}=G.level,{floor,staging}=createDefusalLocations(G,'Ferry');
  const ground=p=>floor(...p),spawns={},buyZones={};
  for(const team of ['OPS','MRC']){
    const side=mode==='hostage'?(team==='OPS'?'MRC':'OPS'):team;
    spawns[team]=layout.spawns[side].map(p=>({...ground(p),yaw:side==='OPS'?Math.PI/2:-Math.PI/2}));
    buyZones[team]=layout.buyZones[side];
  }
  const map={spawns,buyZones,playFootfall:footfalls(G.physics)};
  const main=(x,z)=>floor(x,0,z),upper=(x,z)=>floor(x,3.8,z),lower=(x,z)=>floor(x,-3.5,z);
  const A=ground(layout.siteGoals.A),B=ground(layout.siteGoals.B);
  if(mode==='hostage')return {...map,hostages:layout.hostages.map(ground),
    hostageCast:{theme:['sea_captain','chef','janitor','monsieur_laurent']},
    rescueGoal:ground(layout.rescueGoal),rescueZones:layout.rescueZones,
    guardPositions:[main(67,34),main(75,24),main(65,16),main(82,26),B]};
  const through=[main(30,35),main(31,31.4),lower(43,31.4)];
  const lanes={
    port:[main(25.5,10.3),upper(12,10.3),upper(12,14.4),upper(29,14.4),upper(29,10),upper(40.7,10),A],
    cars:[main(30,35),main(48,34.8),main(63,35.4),main(71.8,34),B],
    engine:[...through,lower(53,30),lower(53,21.4),lower(61,21.4),main(73,21.4),B],
    mid:[...through,lower(43,29),lower(40,29),lower(40,26.4),main(54,26.4),main(55,28.8),
      upper(68.5,28.8),upper(68.5,26.45),upper(63,26.45),upper(62,24.6),upper(46,24.6),A],
  };
  const watch=variant==='ferry_bridge_watch',breach=variant==='ferry_stern_breach',mission=watch||breach;
  const post=(position,lookAt)=>({position,lookAt});
  const guards=[post(upper(44.5,16),upper(40.7,12)),post(upper(48,24.6),upper(54,24.6)),
    post(upper(62,24.5),upper(67.8,28.8)),post(main(74,31),main(63,35.4)),post(main(75,23),main(73,21.4))];
  const posts=mission?[guards[2],post(main(66,15.8),main(60,15.8)),post(main(84,26),B),...guards.slice(3)]:guards;
  Object.assign(map,{crates,staging,sites:layout.sites,siteGoals:{A,B},
    sitePositions:{A:[guards[0].position,guards[1].position,A],B:[guards[3].position,guards[4].position,B]},
    createOpening:options=>opening(options,lanes,posts,mission)});
  if(mission){
    map.missionTeam=watch?'OPS':'MRC';
    map.targetSite='B';map.sites={B:layout.sites.B};map.siteGoals={B};
    if(breach)map.onLive=match=>{match.state.objective.carrier=match.getPlayer('human').id;};
  }
  return map;
}
