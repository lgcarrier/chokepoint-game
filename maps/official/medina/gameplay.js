import {Vector3} from '../../../vendor/three/three.module.min.js';
import {createDefusalLocations} from '../../../engine/simulation/defusal.js';

export const footsteps={
  cobble:['stone',19],adobe:['stone',20],tile:['stone',21],wet:['stone',23],
  wood:['wood',27],vault:['stone',28,'stone_vault'],stair:['stone',21],stone:['stone',20]
};

function footfalls(physics){
  const origin=new Vector3(),down=new Vector3(0,-1,0);
  return (event,emit)=>{
    if(event.type!=='step')return emit(event);
    if(event.walking)return;
    const {x,y,z}=event.position;
    const surface=physics.raycast(origin.set(x,y+.22,z),down,.78)?.surface;
    const contact=footsteps[surface];
    if(!contact)return emit(event);
    const [audioMaterial,radius,eqProfile]=contact;
    return emit({...event,audioMaterial,range:radius/(event.loudness||1),eqProfile});
  };
}

// Public defensive lanes never depend on the chosen attack. Release a bot
// to the normal planner on a failed path, dropped bomb, plant or late round.
function opening({match,site,round,seed},lanes,posts,mission){
  const orders=new Map(),offset=(seed+round)>>>0;
  const rush=site==='B'&&offset%2===0;
  const attack=site==='A'?['west','west','west','bridge','bridge']:
    rush?Array(5).fill('cellar'):['souk','souk','souk','cellar','cellar'];
  const roster=team=>match.state.players.filter(p=>p.team===team);
  const attackers=roster('MRC');
  if(mission==='A')attackers.sort((a,b)=>Number(a.human)-Number(b.human));
  attackers.forEach((p,i)=>orders.set(p.id,{lane:attack[i],next:0}));
  const formation=mission==='A'?[0,1,2]:mission==='B'?[3,4,2]:[0,1,2,3,4];
  roster('OPS').forEach((p,i)=>{
    const slot=formation[mission?i:(i+offset)%5];
    if(slot!=null)orders.set(p.id,{post:posts[slot]});
  });
  return (bot,context)=>{
    const {objective,roundElapsed,remaining}=match.state;
    if(objective.planted||objective.droppedAt!=null||objective.actor||remaining<15||
       roundElapsed>38||bot.botTakeoverRound===round)return null;
    if(context?.navStatus?.state==='failed')orders.delete(bot.id);
    const order=orders.get(bot.id);
    if(!order)return null;
    if(order.post)return {role:'site-defense',...order.post};
    const carrying=bot.id===objective.carrier;
    if(carrying&&match.mode.siteFor(bot)===site)return null;
    const path=lanes[order.lane];
    while(path[order.next]&&CZ.distance(bot.position,path[order.next])<1.23)order.next++;
    const position=path[order.next];
    return position?{role:'medina-'+order.lane,position,mustAdvance:carrying}:null;
  };
}

export function roundMap(G,rescue=false,variant=globalThis.__CHOKEPOINT_MAP?.variant){
  const {layout:l}=G.level,{floor,staging}=createDefusalLocations(G,'Medina');
  const at=p=>floor(...p),spawns={},buyZones={};
  for(const team of ['OPS','MRC']){
    const side=rescue?(team==='OPS'?'MRC':'OPS'):team;
    spawns[team]=l.spawns[side].map(p=>({...at(p),yaw:side==='OPS'?Math.PI:0}));
    buyZones[team]=l.buyZones[side];
  }
  const map={spawns,buyZones,playFootfall:footfalls(G.physics)};
  if(rescue)return {...map,id:'medina',hostages:l.hostages.map(at),
    rescueZones:l.rescueZones,rescueGoal:at(l.rescueGoal),
    guardPositions:[[42,2.5,11],[48,2.5,19],[38,2.5,24],[52,2.5,14],[62,2.5,13]].map(at)};
  const A=at(l.goals.A),B=at(l.goals.B);
  const watch=variant==='medina_gallery_hold',sweep=variant==='medina_rooftop_sweep';
  const roof=floor(77,4.8,18.8),short=floor(38,2.5,28),west=floor(10,4.5,39);
  const south=floor(83,1.5,43),arch=floor(63,1.5,38);
  const posts=[
    {position:floor(18,4.5,37),lookAt:west},
    {position:floor(25,4.5,30.7),lookAt:short},
    {position:floor(45,4.8,42),lookAt:floor(47,1.5,49)},
    {position:roof,lookAt:south},
    {position:floor(73,1.5,38),lookAt:arch}
  ];
  const bazaar=[floor(49,-2,68),floor(41,-2,59),floor(42,1.5,45)];
  const lanes={
    west:[floor(18,0,85),floor(10,0,68),west,floor(18,4.5,38),A],
    bridge:[...bazaar,floor(57,1.5,57),floor(58,4.8,42),floor(38,4.8,42),short,A],
    souk:[...bazaar,floor(48,1.5,39),arch,floor(76,1.5,38),B],
    cellar:[floor(70,-3,85),floor(81,-3,68),floor(83,-3,57),south,B]
  };
  if(watch){
    map.missionTeam='OPS';
    map.targetSite='B';
    spawns.OPS[0]={...roof,yaw:Math.PI};
    buyZones.OPS=[...buyZones.OPS,{min:{x:75,y:4.7,z:16.5},max:{x:79,y:7,z:20}}];
  }else if(sweep){
    map.missionTeam='MRC';
    map.targetSite='A';
    map.onLive=match=>{
      const human=match.getPlayer('human');
      if(human?.team==='MRC')match.state.objective.carrier=human.id;
    };
  }
  const site=map.targetSite,goals={A,B};
  return {...map,staging,crates:l.crates,sites:site?{[site]:l.sites[site]}:l.sites,
    siteGoals:site?{[site]:goals[site]}:goals,
    sitePositions:{A:[A,posts[0].position,posts[1].position],B:[B,roof,posts[4].position]},
    createOpening:options=>opening(options,lanes,posts,site)};
}
