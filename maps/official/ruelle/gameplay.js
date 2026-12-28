import { Vector3 } from '../../../vendor/three/three.module.min.js';
import { createDefusalLocations } from '../../../engine/simulation/defusal.js';
import { volume } from './layout.js';

const contacts={
  asphalt:['asphalt',18],concrete:['concrete',19],tile:['stone',21],
  wood:['wood',25],metal:['metal',28],cellar:['concrete',27,'stone_vault']
};
export function contactAt(physics){
  const origin=new Vector3(),down=new Vector3(0,-1,0);
  return ({x,y,z})=>{
    const hit=physics.raycast(origin.set(x,y+.24,z),down,.9);
    return contacts[hit?.surface]??contacts.concrete;
  };
}

export function ruelleMap(G,rescue=false,variant=globalThis.__CHOKEPOINT_MAP?.variant){
  const {layout:l,crates}=G.level;
  const {floor,staging}=createDefusalLocations(G,'Ruelle');
  const support=contactAt(G.physics),at=p=>floor(...p);
  const spawns={},buyZones={};
  for(const team of ['OPS','MRC']){
    const end=rescue?(team==='OPS'?'MRC':'OPS'):team;
    spawns[team]=l.spawns[end].map(p=>({...at(p),yaw:end==='OPS'?Math.PI:0}));
    buyZones[team]=l.buyZones[end];
  }
  function playFootfall(event,emit){
    if(event.type!=='step')return emit(event);
    if(event.walking)return;
    const [sound,radius,eqProfile]=support(event.position);
    const audioMaterial=event.surface==='water'&&sound==='asphalt'?'water':sound;
    return emit({...event,audioMaterial,eqProfile,range:radius/(event.loudness||1)});
  }
  const map={spawns,buyZones,playFootfall};
  if(rescue)return {...map,hostages:l.hostages.map(at),rescueGoal:at(l.rescueGoal),rescueZones:l.rescueZones,
    guardPositions:[[62,0,22.8],[78,0,33],[82,0,41],[84,3.4,32],[70,0,37]].map(at)};
  const watch=variant==='ruelle_balcony_watch',wrap=variant==='ruelle_cellar_infil';
  const A=at(l.anchors.A),B=at(l.anchors.B),sky=at(l.anchors.sky);
  const mid=at(l.anchors.mid),gate=floor(20,0,50),east=floor(78,0,47);
  const posts=[
    [floor(18,0,30),gate],[floor(34,3.4,37),A],[mid,floor(46,0,56)],
    [floor(78,0,34),east],[floor(84,3.4,32),B]
  ];
  if(watch||wrap){
    map.missionTeam=watch?'OPS':'MRC';
    map.targetSite='A';
    posts.splice(2,3,[floor(41,0,42),mid],[floor(16.5,0,38),gate],[floor(33,0,45),mid]);
    if(watch){
      spawns.OPS[0]={...sky,yaw:Math.PI/2};
      buyZones.OPS=[...buyZones.OPS,volume(44,3.4,45,48,49)];
    }else map.onLive=match=>{match.state.objective.carrier=match.getPlayer('human').id;};
  }
  const lanes={
    long:[at(l.anchors.west),gate,A],
    cellar:[at(l.anchors.cellar),floor(41.6,0,51),floor(36.1,0,43),A],
    balcony:[at(l.anchors.cellar),floor(46,0,57.2),sky,floor(34,3.4,44)],
    front:[at(l.anchors.east),east,B],
    flat:[at(l.anchors.east),floor(85,0,51.2),floor(86.5,3.4,45.2),floor(84,3.4,32)]
  };
  // Reserve the carrier's slot for a route that ends on the plant floor.
  // A broken formation, lost bomb or site arrival hands back to the standard AI.
  function createOpening({match,site,round,seed}){
    const split=watch||(!wrap&&(seed+round)%2===0);
    const order=site==='B'?['front','front','front','flat','flat']:
      split?['long','long','long','balcony','balcony']:['cellar','long','long','cellar','cellar'];
    const slots=new Map();
    for(const team of ['OPS','MRC']){
      const roster=match.state.players.filter(p=>p.team===team);
      const carrier=roster.findIndex(p=>p.id===match.state.objective.carrier);
      if(carrier>0)[roster[0],roster[carrier]]=[roster[carrier],roster[0]];
      roster.forEach((p,i)=>slots.set(p.id,{slot:i%5,next:0}));
    }
    return (bot,context)=>{
      const {objective,roundElapsed,remaining}=match.state;
      if(objective.planted||objective.actor||objective.droppedAt!=null||roundElapsed>35||remaining<15||
         bot.botTakeoverRound===round)return null;
      if(context?.navStatus?.state==='failed')slots.delete(bot.id);
      const slot=slots.get(bot.id);
      if(!slot)return null;
      if(bot.team==='OPS'){
        const [position,lookAt]=posts[slot.slot];
        return {role:'site-defense',position,lookAt};
      }
      const carrying=objective.carrier===bot.id;
      if(carrying&&match.mode.siteFor(bot)===site)return null;
      const lane=order[carrying?0:slot.slot],path=lanes[lane];
      while(slot.next<path.length&&CZ.distance(path[slot.next],bot.position)<1.25)slot.next++;
      const position=path[slot.next];
      return position?{role:'ruelle-'+lane,position,mustAdvance:carrying}:null;
    };
  }
  return {...map,staging,crates,createOpening,sites:map.targetSite?{A:l.sites.A}:l.sites,
    siteGoals:map.targetSite?{A}:{A,B},sitePositions:{A:[A,posts[0][0],posts[1][0]],B:[B,east]}};
}
