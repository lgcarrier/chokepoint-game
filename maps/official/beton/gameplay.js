import { createDefusalLocations } from '../../../engine/simulation/defusal.js';
import { betonFootfalls } from './audio.js';

export const betonName='Béton';
const near=(a,b)=>Math.abs(a.y-b.y)<.85&&Math.hypot(a.x-b.x,a.z-b.z)<1.25;

// The opening assigns the human's slot as well. No guard is told which site
// the attackers picked. On contact the shared tactical AI handles utility,
// recovery, planting and retakes using its own observations.
function opening({match,site,seed,round},posts,lanes,watch,breach) {
  const offset=(seed+round-1)>>>0;
  const attack=site==='A'?['west','west','west','garden','garden']:
    breach||offset%2===0?['lower','lower','lower','loft','loft']:
      ['lower','lower','bridge','bridge','bridge'];
  const orders=new Map();
  const squad=team=>match.state.players.filter(p=>p.team===team);
  squad('OPS').forEach((player,i)=>{
    const slot=watch?[2,0,1,3,4][i]:(i+offset)%posts.length;
    orders.set(player.id,{post:posts[slot]});
  });
  // Lead the rush with the carrier so the loft pair can finish its climb.
  const attackers=squad('MRC');
  const carrier=breach&&attackers.find(p=>p.human);
  const leader=attackers.findIndex(p=>p.id===(carrier?.id??match.state.objective.carrier));
  attackers.forEach((player,i)=>{
    const slot=(i-leader+attackers.length)%attackers.length;
    orders.set(player.id,{lane:attack[slot],next:0});
  });

  return (bot,context)=>{
    const {objective,remaining,roundElapsed}=match.state;
    if(bot.botTakeoverRound===round||objective.planted||objective.actor||
        objective.droppedAt!=null||remaining<15||roundElapsed>40)return null;
    const order=orders.get(bot.id);
    if(!order)return null;
    const carrying=objective.carrier===bot.id;
    let position=order.post?.position;
    if(!order.post){
      if(carrying&&match.mode.siteFor(bot)===site)return null;
      const path=lanes[order.lane];
      while(path[order.next]&&near(bot.position,path[order.next]))order.next++;
      position=path[order.next];
    }
    const status=context?.navStatus;
    if(!position||status?.state==='failed'&&status.target&&near(status.target,position)){
      orders.delete(bot.id);
      return null;
    }
    return order.post?{role:'site-defense',...order.post}:
      {role:'beton-'+order.lane,position,mustAdvance:carrying};
  };
}

export function createBetonMap(G,mode='defusal',variant=globalThis.__CHOKEPOINT_MAP?.variant) {
  const {layout,crates}=G.level;
  const {floor,staging}=createDefusalLocations(G,betonName);
  const ground=p=>floor(...p);
  const at=key=>ground(layout.anchors[key]);
  const rescue=mode==='hostage';
  const spawns={},buyZones={};
  for(const team of ['OPS','MRC']){
    // In a rescue the defenders guard the apartment. The rescuers start
    // beside the extraction zone and take both residents back downstairs.
    const side=rescue?(team==='OPS'?'MRC':'OPS'):team;
    spawns[team]=layout.spawns[side].map(p=>({...ground(p),yaw:side==='OPS'?Math.PI:0}));
    buyZones[team]=layout.buyZones[side];
  }
  const map={spawns,buyZones,playFootfall:betonFootfalls(G)};
  const sky=at('sky'),loft=floor(75,11,26.2),duplex=floor(78,7.5,40);
  if(rescue)return {
    ...map,hostages:layout.hostages.map(ground),
    rescueGoal:ground(layout.rescueGoal),rescueZones:layout.rescueZones,
    guardPositions:[at('B'),duplex,loft,sky,at('rear')],
  };

  const watch=variant==='beton_skybridge_watch',breach=variant==='beton_garage_breach';
  const A=ground(layout.siteGoals.A),B=ground(layout.siteGoals.B);
  const terrace=floor(18,7.5,44),bridgeHead=floor(52,7.5,40),portal=floor(62,7.5,40);
  const posts=[
    {position:floor(18,7.5,40.5),lookAt:terrace},
    {position:floor(35,7.5,40),lookAt:sky},
    {position:sky,lookAt:floor(52,7.5,41.4)},
    {position:duplex,lookAt:portal},
    {position:loft,lookAt:floor(78,7.5,43)},
  ];
  const garage=at('garage');
  const mid=[garage,at('mid'),bridgeHead];
  const east=[garage,at('east'),duplex];
  const lanes={
    west:[at('west'),terrace,A],
    garden:[...mid,sky,A],
    lower:[...east,B],
    loft:[...east,floor(86,7.5,37),at('loft'),loft],
    bridge:[...mid,portal,B],
  };
  Object.assign(map,{
    crates,staging,sites:layout.sites,siteGoals:{A,B},
    sitePositions:{A:[A,posts[0].position,posts[1].position],B:[B,duplex,loft]},
    createOpening:options=>opening(options,posts,lanes,watch,breach),
  });
  if(watch){
    // Either site remains in play. The first OPS seat watches the central
    // stair from the bridge and gets the same freeze-time shop as the plaza.
    map.missionTeam='OPS';
    const {x,y,z}=sky,look=posts[2].lookAt;
    spawns.OPS[0]={x,y,z,yaw:Math.atan2(x-look.x,z-look.z)};
    buyZones.OPS=[...buyZones.OPS,{min:{x:x-1.5,y:y-.15,z:z-1.5},max:{x:x+1.5,y:y+2,z:z+1.5}}];
  }else if(breach){
    map.missionTeam='MRC';
    map.targetSite='B';
    map.sites={B:layout.sites.B};
    map.siteGoals={B};
    map.onLive=match=>{
      const human=match.getPlayer('human');
      if(human?.team==='MRC')match.state.objective.carrier=human.id;
    };
  }
  return map;
}
