import {createDefusalLocations} from '../../../engine/simulation/defusal.js';

function footfalls(G) {
  const origin=new G.THREE.Vector3(),down=new G.THREE.Vector3(0,-1,0);
  const cues={
    asphalt:['concrete',18], concrete:['concrete',19], spray:['concrete',21],
    tunnel:['stone',25], hall:['concrete',27], metal:['metal',28],
  };
  return (event,emit)=>{
    if(event.type!=='step')return emit(event);
    const {x,y,z}=event.position;
    const hit=G.physics.raycast(origin.set(x,y+.21,z),down,.78);
    const cue=cues[hit?.surface];
    if(!cue)return emit(event);
    const [audioMaterial,range]=cue;
    return emit({...event,audioMaterial,range:event.walking?0:range/(event.loudness||1),
      ...(range>=25&&{eqProfile:'stone_vault'})});
  };
}

export function createSpillwayMap(G,hostage=false,variant=globalThis.__CHOKEPOINT_MAP?.variant) {
  const l=G.level.layout,{floor,staging}=createDefusalLocations(G,'Spillway');
  const spawns={};
  for(const team of ['OPS','MRC'])spawns[team]=l.spawns[team].map(p=>({
    ...floor(...p),yaw:team==='OPS'?Math.PI:0
  }));
  const map={spawns,buyZones:l.buyZones,playFootfall:footfalls(G)};
  const at=points=>points.map(p=>floor(...p));
  if(hostage)return {...map,hostages:at(l.hostages),rescueGoal:floor(...l.rescueGoal),
    rescueZones:l.rescueZones,guardPositions:at([[17,4,57],[22,-8,93],[51,-2,59],[40,-8,98],[53,-8,95]])};

  const watch=variant==='spillway_penstock_watch',breach=variant==='spillway_powerhouse_breach';
  const posts=at([[20,12,40],[25,12,29],[50,4,50],[75,0,49],[71,4,48]]);
  const looks=at([[17,4,57],[17,12,42],[34,4,52],[66,-.5,52],[58,4,48]]);
  const goals={A:floor(18,12,33),B:floor(83,0,51)};
  const lower=at([[51.5,-8,91],[51,-2,59],[51,-2,52]]);
  const lanes={
    west:at([[22,-8,93],[17,4,57],[17,12,42]]),
    crest:[...lower,...at([[46,-2,58],[31,4,58],[35,4,51],[59,4,49],[59,14,22],[33,12.75,22]])],
    gallery:[...lower,...at([[59,-2,52],[74,0,52]])],
    bridge:[...lower,...at([[46,-2,58],[31,4,58],[35,4,51],[64,4,48],[71,4,48],[71,0,61.5],[75,0,61]])],
  };
  Object.assign(map,{staging,crates:l.crates,sites:l.sites,siteGoals:goals,
    sitePositions:{A:[goals.A,posts[0],posts[1]],B:[goals.B,posts[3],posts[4]]},
    createOpening({match,site,seed,round}) {
      const offset=(seed+round-1)>>>0,orders=new Map();
      const split=site==='A'?['west','west','west','crest','crest']:
        watch||breach||offset%2?['gallery','gallery','bridge','bridge','bridge']:Array(5).fill('gallery');
      for(const team of ['OPS','MRC']){
        const players=match.state.players.filter(p=>p.team===team);
        players.forEach((p,i)=>{
          const slot=(watch||breach?i:i+offset)%posts.length;
          const post=watch?[2,0,1,3,4][slot]:slot;
          orders.set(p.id,team==='OPS'?{post}:{lane:split[slot],index:0});
        });
      }
      return (bot,context)=>{
        const {objective,remaining,roundElapsed}=match.state;
        if(objective.planted||objective.actor||objective.droppedAt!=null||remaining<15||roundElapsed>39)return null;
        const order=orders.get(bot.id);
        if(!order)return null;
        if(order.post!=null)return {role:'site-defense',position:posts[order.post],lookAt:looks[order.post]};
        const carrying=objective.carrier===bot.id;
        if(carrying&&match.mode.siteFor(bot)===site)return null;
        const path=lanes[order.lane];
        const close=p=>Math.abs(p.y-bot.position.y)<.95&&Math.hypot(p.x-bot.position.x,p.z-bot.position.z)<1.28;
        while(order.index<path.length&&close(path[order.index]))order.index++;
        const position=path[order.index];
        if(!position||context?.navStatus?.state==='failed')return null;
        return {role:'spillway-'+order.lane,position,mustAdvance:carrying};
      };
    }
  });
  if(watch||breach) {
    map.missionTeam=watch?'OPS':'MRC';
    map.targetSite='B';
    map.sites={B:l.sites.B};
    map.siteGoals={B:goals.B};
    if(watch) {
      spawns.OPS[0]={...posts[2],yaw:Math.PI/2};
      map.buyZones={...map.buyZones,OPS:[...map.buyZones.OPS,{min:{x:48,y:3.8,z:48},max:{x:52,y:6,z:52}}]};
    } else map.onLive=match=>{match.state.objective.carrier=match.getPlayer('human').id;};
  }
  return map;
}
