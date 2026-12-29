import { Vector3 } from '../../../vendor/three/three.module.min.js';
import { createDefusalLocations } from '../../../engine/simulation/defusal.js';

// Resolve the physical support for each actor, including under the bridge.
// The mixer and bot hearing both multiply the range by contact loudness.
export function createYokochoFootfalls({physics,level}){
  const probe=new Vector3(),down=new Vector3(0,-1,0);
  return (event,emit)=>{
    if(event.type!=='step')return emit(event);
    if(event.walking)return;
    const {position:p}=event;
    const floor=physics.raycast(probe.set(p.x,p.y+.2,p.z),down,.75)?.surface;
    const step=(audioMaterial,radius,eqProfile,gain=.64,pitch=1)=>
      emit({...event,audioMaterial,eqProfile,gain,pitch,range:radius/(event.loudness||1)});
    switch(floor){
      case 'wet_asphalt':
        if(level.weather?.snowAt?.(p))return step('snow',18);
        // Outside the storm and on sheltered paving, the rain mask lifts.
        return (level.weather?.wetnessAt?.(p)??1)>0 ?
          step('asphalt',16,undefined,.47) : step('asphalt',20);
      case 'arcade_linoleum': return step('concrete',22,'glass_gallery',.68,1.10);
      case 'karaoke_carpet_tile': return step('wood',18,'muffled_wall',.39,.88);
      case 'metal_fire_stairs': return step('metal',27);
      case 'subway_tile_reverb': return step('stone',28,'stone_vault');
      case 'concrete_basement_reverb': return step('concrete',27,'parking_garage',.61,.92);
      default: return emit(event);
    }
  };
}

// The opening uses the same landings and thresholds as the map survey.
// The shared tactical brain owns contact, grenades, recovery and retakes.
function attackLanes(layout){
  const taxi='spawn_mercs_taxi_stand',west='west_izakaya_backstreet',stairs='north_arcade_stairs';
  const lower='mid_subway_underpass',mid='mid_shotengai_arcade',east='east_karaoke_basement';
  const torii='north_torii_connector',arcade='site_a_retro_arcade',bar='site_b_karaoke_hall';
  function path(...zones){
    const points=[];
    for(let i=1;i<zones.length;i++){
      const from=zones[i-1],to=zones[i];
      const link=layout.connections.find(e=>e.from===from&&e.to===to);
      if(!link)throw Error('Missing Yokocho approach '+from+' → '+to);
      for(const [x,y,z] of [...link.via,layout.anchors[to]])points.push({x,y,z});
    }
    return points;
  }
  // The split is complete as soon as the supports reach the inside
  // balcony. Do not send them down the distant stairs to the carrier.
  const mezzanine=path(taxi,lower,mid,stairs,arcade);
  const landing=mezzanine.findIndex(p=>layout.at(p.x,p.z,p.y)?.id==='balcony');
  if(landing<0)throw Error('Missing Yokocho balcony landing');
  return {
    west:path(taxi,west,arcade),
    mezzanine:mezzanine.slice(0,landing+1),
    east:path(taxi,east,bar),
    torii:path(taxi,lower,mid,torii,bar)
  };
}

function opening({match,site,seed,round},lanes,posts,sweep,breach){
  const orders=new Map(),offset=(seed+round-1)>>>0;
  const split=site==='A'?['west','west','west','mezzanine','mezzanine']:
    sweep||offset%2?['torii','torii','torii','east','east']:Array(5).fill('east');
  const attackers=match.state.players.filter(p=>p.team==='MRC');
  // Keep a bot carrying C4 on the ground-floor approach to A. In Last
  // Token the human takes one of the two slots on the fire stairs.
  const lead=attackers.findIndex(p=>breach?p.human:p.id===match.state.objective.carrier);
  if(lead!==-1){
    const [carrier]=attackers.splice(lead,1);
    if(breach)attackers.push(carrier);
    else attackers.unshift(carrier);
  }
  attackers.forEach((p,i)=>orders.set(p.id,{lane:split[i],next:0}));
  const defenders=match.state.players.filter(p=>p.team==='OPS');
  // Leave surplus defenders in a single-site mission to the native planner.
  const slots=sweep?[2,3,4]:breach?[0,1,2]:posts.map((_,i)=>(offset+i)%posts.length);
  slots.forEach((slot,i)=>{
    if(defenders[i])orders.set(defenders[i].id,{post:posts[slot]});
  });
  return (bot,context)=>{
    const {objective,remaining,roundElapsed}=match.state;
    if(bot.botTakeoverRound===round||objective.planted||objective.actor||objective.droppedAt!=null||
      remaining<15||roundElapsed>40)return null;
    if(context?.navStatus?.state==='failed')orders.delete(bot.id);
    const order=orders.get(bot.id);
    if(!order)return null;
    if(order.post)return {role:'site-defense',...order.post};
    const carrying=objective.carrier===bot.id;
    if(carrying&&match.mode.siteFor(bot)===site)return null;
    const path=lanes[order.lane];
    while(order.next<path.length&&CZ.distance(bot.position,path[order.next])<1.25)order.next++;
    const position=path[order.next];
    return position?{role:'yokocho-'+order.lane,position,mustAdvance:carrying}:null;
  };
}

export function yokochoMap(G,rescue=false,variant=globalThis.__CHOKEPOINT_MAP?.variant){
  const {layout,crates}=G.level,{floor,staging}=createDefusalLocations(G,'Yokocho');
  const at=p=>floor(...p),spawns={},buyZones={};
  for(const team of ['OPS','MRC']){
    const side=rescue?(team==='OPS'?'MRC':'OPS'):team;
    spawns[team]=layout.spawns[side].map(p=>({...at(p),yaw:side==='OPS'?Math.PI:0}));
    buyZones[team]=layout.buyZones[side];
  }
  const map={spawns,buyZones,playFootfall:createYokochoFootfalls(G)};
  if(rescue)return {...map,id:'yokocho',hostageGroups:[[0,1],[2,3]],
    hostageCast:{theme:['dr_nakamura','luna','courier','chef','rockstar','disco_dave','janitor','magician']},
    hostages:layout.hostages.map(at),guardPositions:layout.posts.map(at),
    rescueGoal:at(layout.rescueGoal),rescueZones:layout.rescueZones};

  const sweep=variant==='yokocho_rain_sweep',breach=variant==='yokocho_neon_breach';
  const lanes=attackLanes(layout);
  const posts=layout.posts.map((p,i)=>({position:at(p),lookAt:at(layout.postViews[i])}));
  const siteGoals={A:at(layout.siteGoals.A),B:at(layout.siteGoals.B)};
  Object.assign(map,{crates,staging,sites:layout.sites,siteGoals,
    sitePositions:{A:[posts[0].position,posts[1].position,siteGoals.A],
      B:[posts[3].position,posts[4].position,siteGoals.B]},
    createOpening:options=>opening(options,lanes,posts,sweep,breach)});
  if(sweep||breach){
    const target=sweep?'B':'A';
    map.missionTeam=sweep?'OPS':'MRC';
    map.targetSite=target;
    map.sites={[target]:layout.sites[target]};
    map.siteGoals={[target]:siteGoals[target]};
    if(sweep){
      const {position:p,lookAt}=posts[2];
      spawns.OPS[0]={...p,yaw:Math.atan2(p.x-lookAt.x,p.z-lookAt.z)};
      buyZones.OPS=[...buyZones.OPS,{min:{x:p.x-1.5,y:p.y-.15,z:p.z-1.5},max:{x:p.x+1.5,y:p.y+2,z:p.z+1.5}}];
    }else map.onLive=match=>{match.state.objective.carrier=match.getPlayer('human').id;};
  }
  return map;
}
