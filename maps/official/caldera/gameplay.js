import { Vector3 } from '../../../vendor/three/three.module.min.js';
import { createDefusalLocations } from '../../../engine/simulation/defusal.js';

// Source material, running radius in metres and optional room response.
export const footsteps={
  cobble:['stone',19],flagstone:['stone',20],stair:['stone',22],
  vault:['stone',28,'volcanic_cellar'],wood:['wood',23],stone:['stone',20]
};

// Bake four damped reflections and two diffusion stages into each distinct
// take once. The tail stays on its original spatial voice, so occlusion,
// direction, round cleanup and the single gameplay hearing cue stay intact.
const responses=new WeakMap();
export function footstepResponse(ctx,buffer,profile){
  if(profile!=='volcanic_cellar')return buffer;
  if(responses.has(buffer))return responses.get(buffer);
  const {numberOfChannels,length,sampleRate:hz}=buffer;
  const wet=ctx.createBuffer(numberOfChannels,length+Math.ceil(hz*.96),hz);
  const echo=new Float32Array(wet.length);
  const damping=1-Math.exp(-2*Math.PI*4200/hz);
  for(let ch=0;ch<numberOfChannels;ch++){
    const dry=buffer.getChannelData(ch),out=wet.getChannelData(ch);
    for(const seconds of [.0289,.0373,.0437,.0521]){
      const delay=Math.round(hz*seconds),decay=.001**(seconds/.94);
      echo.fill(0,0,delay);
      let low=0;
      for(let i=delay;i<out.length;i++){
        const j=i-delay;
        low+=damping*((j<length?dry[j]:0)+echo[j]*decay-low);
        echo[i]=low;
        out[i]+=.216*low;
      }
    }
    for(const seconds of [.0077,.0031]){
      const delay=Math.round(hz*seconds);
      for(let i=0;i<out.length;i++){
        const v=out[i]+(i<delay?0:.58*echo[i-delay]);
        echo[i]=v;
        out[i]=(i<delay?0:echo[i-delay])-.58*v;
      }
    }
    for(let i=0;i<length;i++)out[i]+=.88*dry[i];
  }
  responses.set(buffer,wet);
  return wet;
}

function footfalls(physics){
  const origin=new Vector3(),down=new Vector3(0,-1,0);
  return (event,emit)=>{
    if(event.type!=='step')return emit(event);
    if(event.walking)return;
    // Probe at the emitter's feet. Mid has two different supports at one XZ.
    const {x,y,z}=event.position;
    const surface=physics.raycast(origin.set(x,y+.22,z),down,.78)?.surface;
    const contact=footsteps[surface];
    if(!contact)return emit(event);
    const [audioMaterial,radius,eqProfile]=contact;
    return emit({...event,audioMaterial,eqProfile,range:radius/(event.loudness||1),
      ...(eqProfile&&{pitch:.93})});
  };
}

// First contact, grenade decisions, recovery, planting and retakes belong to
// the tactical AI. Defenders never receive the attacking team's destination.
function opening({match,site,round,seed},posts,lanes,watch,breach){
  const offset=(seed+round-1)>>>0;
  const attack=site==='A'?['cliff','cliff','cliff','short','short']:
    watch||offset%2?['vault','vault','vault','east','east']:Array(5).fill('east');
  const orders=new Map();
  const defenders=match.state.players.filter(p=>p.team==='OPS');
  const slots=watch?[2,3,4]:breach?[0,1,2]:posts.map((_,i)=>(offset+i)%posts.length);
  // A mission restricts the active site, so leave spare defenders to the
  // native single-site planner. Blue Steps reserves the watch for seat one.
  slots.forEach((slot,i)=>{
    if(defenders[i])orders.set(defenders[i].id,{post:posts[slot]});
  });
  const attackers=match.state.players.filter(p=>p.team==='MRC');
  const carrier=attackers.findIndex(p=>breach?p.human:p.id===match.state.objective.carrier);
  if(carrier>=0){
    const [lead]=attackers.splice(carrier,1);
    if(breach)attackers.push(lead);
    else attackers.unshift(lead);
  }
  attackers.forEach((p,i)=>orders.set(p.id,{lane:attack[i],next:0}));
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
    while(path[order.next]&&CZ.distance(bot.position,path[order.next])<1.25)order.next++;
    const position=path[order.next];
    return position?{role:'caldera-'+order.lane,position,mustAdvance:carrying}:null;
  };
}

export function roundMap(G,rescue=false,variant=globalThis.__CHOKEPOINT_MAP?.variant){
  const {layout:l}=G.level,{floor,staging}=createDefusalLocations(G,'Caldera');
  const at=p=>floor(...p);
  const spawns={},buyZones={};
  for(const team of ['OPS','MRC']){
    const side=rescue?(team==='OPS'?'MRC':'OPS'):team;
    spawns[team]=l.spawns[side].map(p=>({...at(p),yaw:side==='OPS'?Math.PI:0}));
    buyZones[team]=l.buyZones[side];
  }
  const map={spawns,buyZones,playFootfall:footfalls(G.physics)};
  const short=floor(36,5,26),roof=floor(38,5,31),court=floor(58,3.5,29);
  if(rescue)return {...map,id:'caldera',
    hostageCast:{theme:['brother_matteo','marina','sea_captain','nonna_rosa','sofia','chef']},
    hostages:l.hostages.map(at),rescueZones:l.rescueZones,rescueGoal:at(l.rescueGoal),
    guardPositions:[floor(45,5,14),floor(48,5,20),short,court,floor(64,3.5,18)]};

  const watch=variant==='caldera_rooftop_watch',breach=variant==='caldera_cliff_breach';
  const A=at(l.goals.A),B=at(l.goals.B);
  const west=floor(9,6.5,36),door=floor(68,3.5,30),east=floor(81,3.5,36);
  const posts=[
    {position:floor(12,6.5,32),lookAt:west},
    {position:floor(26,6.5,28),lookAt:short},
    {position:roof,lookAt:floor(38,3,43)},
    {position:floor(81,3.5,31),lookAt:east},
    {position:floor(74,3.5,30),lookAt:door}
  ];
  const lower=floor(48,-1.5,68);
  const lanes={
    cliff:[floor(32,0,85),floor(16,3,59),floor(9,3,59),west,A],
    short:[lower,floor(40,-1.5,68),floor(40,3,52),floor(38,3,40),roof,short,A],
    vault:[lower,floor(48,-1.5,54),floor(56,-1.5,54),floor(56,3,41),court,door,B],
    east:[floor(65,0,87),floor(81,-2.5,87),floor(81,-2.5,53),east,B]
  };
  if(watch){
    map.missionTeam='OPS';
    map.targetSite='B';
    spawns.OPS[0]={...roof,yaw:Math.PI};
    const {x,y,z}=roof;
    buyZones.OPS=[...buyZones.OPS,{min:{x:x-1.5,y:y-.15,z:z-1.5},max:{x:x+1.5,y:y+2,z:z+1.5}}];
  }else if(breach){
    map.missionTeam='MRC';
    map.targetSite='A';
    map.onLive=match=>{
      const human=match.getPlayer('human');
      if(human?.team==='MRC')match.state.objective.carrier=human.id;
    };
  }
  const site=map.targetSite,goals={A,B};
  return {...map,staging,crates:l.crates,
    sites:site?{[site]:l.sites[site]}:l.sites,siteGoals:site?{[site]:goals[site]}:goals,
    sitePositions:{A:[A,posts[0].position,posts[1].position],B:[B,posts[3].position,posts[4].position]},
    createOpening:options=>opening(options,posts,lanes,watch,breach)};
}
