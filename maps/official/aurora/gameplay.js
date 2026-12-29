import {Vector3} from '../../../vendor/three/three.module.min.js';
import {createDefusalLocations} from '../../../engine/simulation/defusal.js';

// Ground contacts are height-aware. In particular steel and snow share
// the same plan coordinates throughout the central span.
const cues={snow:['snow',16],lab:['concrete',21],hall:['metal',24],
  tunnel:['stone',26],bridge:['metal',28],pipe:['metal',29]};
function footfalls(physics){
  const origin=new Vector3(),down=new Vector3(0,-1,0);
  return (event,emit)=>{
    if(event.type!=='step')return emit(event);
    if(event.walking)return;
    const {x,y,z}=event.position;
    const cue=cues[physics.raycast(origin.set(x,y+.21,z),down,.78)?.surface];
    if(!cue)return emit(event);
    const [audioMaterial,range]=cue;
    return emit({...event,audioMaterial,range:range/(event.loudness||1),...(range>=26&&{eqProfile:'stone_vault'})});
  };
}
export function roundMap(G,rescue=false,variant=globalThis.__CHOKEPOINT_MAP?.variant){
  const l=G.level.layout,{floor,staging}=createDefusalLocations(G,'Aurora');
  const at=points=>points.map(p=>floor(...p));
  const spawns={};
  for(const team of ['OPS','MRC'])spawns[team]=at(l.spawns[team]).map(p=>({...p,yaw:team==='OPS'?Math.PI:0}));
  const map={spawns,buyZones:l.buyZones,playFootfall:footfalls(G.physics)};
  if(rescue)return {...map,hostages:at(l.hostages),rescueGoal:floor(...l.rescueGoal),rescueZones:l.rescueZones,
    guardPositions:at([[10,0,68],[50,-3.2,72],[82,-3.2,66],[54,0,89],[60,0,87]])};
  const watch=variant==='aurora_skybridge_hold',breach=variant==='aurora_blackout_breach';
  const siteGoals={A:floor(...l.goals.A),B:floor(...l.goals.B)};
  const posts=at([[23,1.5,35],[16.5,1.5,38],[50,4.5,35],[73,1.5,34],[85,1.5,37]]);
  const looks=at([[17,1.5,35],[13,1.5,41],[50,.5,49],[68,1.5,39.5],[82,1.5,41]]);
  const lower=at([[50,0,84],[50.6,-3.2,71],[50,-3.2,63],[50,.5,49],[51,.5,41]]);
  const lanes={
    west:at([[40,0,85],[21,0,84],[11,0,77],[11,0,61],[12,0,53],[13,1.5,41],[17.5,1.5,38],[18,1.5,35]]),
    lab:[...lower,...at([[45.8,.5,45.5],[41.8,.5,45.2],[41.8,.5,39.5],[30,1.5,39.5]])],
    hall:[...lower,...at([[56,.5,39.5],[72,1.5,39.5]])],
    ice:at([[63.5,0,84],[63.5,-3.2,71],[82,-3.2,70],[82,-3.2,55],[82,1.5,40],[80,1.5,37]]),
  };
  const sites=watch?{B:l.sites.B}:breach?{A:l.sites.A}:l.sites;
  if(watch){
    map.missionTeam='OPS';map.targetSite='B';
    spawns.OPS[0]={...posts[2],yaw:-Math.PI/2};
    map.buyZones={...l.buyZones,OPS:[...l.buyZones.OPS,{min:{x:48,y:4.4,z:33.3},max:{x:52,y:6.6,z:36.7}}]};
  }
  if(breach){
    map.missionTeam='MRC';map.targetSite='A';
    map.onLive=match=>{match.state.objective.carrier=match.getPlayer('human').id;};
  }
  return {...map,staging,crates:l.crates,sites,siteGoals:watch?{B:siteGoals.B}:breach?{A:siteGoals.A}:siteGoals,
    sitePositions:{A:[siteGoals.A,posts[0],posts[1]],B:[siteGoals.B,posts[3],posts[4]]},
    createOpening({match,site,seed,round}){
      const offset=(seed+round-1)>>>0,orders=new Map();
      const split=site==='A'?['west','west','west','lab','lab']:
        watch||offset%2?['ice','ice','hall','hall','hall']:Array(5).fill('ice');
      for(const team of ['OPS','MRC']){
        match.state.players.filter(p=>p.team===team).forEach((p,i)=>{
          const slot=watch||breach?i:(i+offset)%5;
          orders.set(p.id,team==='OPS'?{post:watch?[2,0,1,3,4][slot]:slot}:{lane:split[slot],next:0});
        });
      }
      return (bot,context)=>{
        const {objective,remaining,roundElapsed}=match.state;
        if(objective.planted||objective.actor||objective.droppedAt!=null||remaining<15||roundElapsed>39||bot.botTakeoverRound===round)return null;
        const order=orders.get(bot.id);
        if(!order)return null;
        if(order.post!=null)return {role:'site-defense',position:posts[order.post],lookAt:looks[order.post]};
        const carrying=objective.carrier===bot.id;
        if(carrying&&match.mode.siteFor(bot)===site)return null;
        const path=lanes[order.lane];
        const near=p=>Math.abs(p.y-bot.position.y)<.96&&Math.hypot(p.x-bot.position.x,p.z-bot.position.z)<1.32;
        while(order.next<path.length&&near(path[order.next]))order.next++;
        const position=path[order.next];
        if(!position||context?.navStatus?.state==='failed')return null;
        return {role:'aurora-'+order.lane,position,mustAdvance:carrying};
      };
    }
  };
}
