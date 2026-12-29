import {Vector3} from '../../../vendor/three/three.module.min.js';
import {createDefusalLocations} from '../../../engine/simulation/defusal.js';
import {quebecHostageCast} from '../../shared/quebec-hostages.js';
import {thawSurface} from './thaw.js';

// Resolve the actual contact, including the room beneath the dirt deck.
// Walking is quiet except for the suction of the wet tracks.
export function contacts(physics){
  const probe=new Vector3(),down=new Vector3(0,-1,0);
  function support({x,y,z}){
    const material=physics.raycast(probe.set(x,y+.22,z),down,.83)?.surface;
    return material==='dirt'?thawSurface(x,z):material;
  }
  function playFootfall(event,emit){
    if(event.type!=='step')return emit(event);
    const p=event.position,material=support(p);
    if(event.walking&&material!=='mud')return;
    const step=(audioMaterial,radius,eqProfile,pitch=1)=>emit({...event,audioMaterial,eqProfile,pitch,
      range:radius/(event.loudness||1),...(event.walking&&{gain:.24})});
    switch(material){
      case 'mud':return step('thaw_mud',event.walking?3:20);
      case 'snow':return step('slush',20);
      case 'gravel':return step('gravel',19);
      case 'stone':return step('stone',28,'stone_vault',.88);
      case 'wood':return p.x>=13&&p.x<=39&&p.z>=17&&p.z<=42 ?
        step('wood',26,'stone_vault',.87):step('wood',25,undefined,.84);
      default:return emit(event);
    }
  }
  return {support,playFootfall,audibleWalkAt:p=>support(p)==='mud'};
}

// The common coordinator still owns dropped bombs, plants and retakes.
// Only opening lanes and defensive angles are local to the sugar bush.
function opening({match,site,seed,round},posts,lanes,mission){
  const offset=mission?0:(seed+round)>>>0;
  const plan=site==='A'?['grove','grove','grove','cellarA','cellarA']:
    offset%2?['porch','porch','porch','porch','porch']:['porch','porch','cellarB','cellarB','cellarB'];
  const orders=new Map();
  for(const team of ['OPS','MRC'])match.state.players.filter(p=>p.team===team).forEach((p,i)=>{
    const slot=(offset+i)%5;
    orders.set(p.id,team==='OPS'?{post:posts[slot]}:{lane:plan[slot],next:0});
  });
  return (bot,context)=>{
    const {objective,remaining,roundElapsed}=match.state,order=orders.get(bot.id);
    if(!order||bot.botTakeoverRound===round||objective.planted||objective.actor||objective.droppedAt!=null||
       remaining<15||roundElapsed>36)return null;
    if(context?.navStatus?.state==='failed'){orders.delete(bot.id);return null;}
    if(order.post)return {role:'site-defense',...order.post};
    const carrying=objective.carrier===bot.id;
    if(carrying&&match.mode.siteFor(bot)===site)return null;
    const path=lanes[order.lane];
    while(path[order.next]&&CZ.distance(bot.position,path[order.next])<1.32)order.next++;
    const position=path[order.next];
    return position?{role:'sugar-'+order.lane,position,mustAdvance:carrying}:null;
  };
}

export function roundMap(G,rescue,variant=globalThis.__CHOKEPOINT_MAP?.variant){
  const l=G.level.layout,{floor,staging}=createDefusalLocations(G,'Sugar Shack');
  const at=([x,z,y=0])=>floor(x,y,z),spawns={},buyZones={};
  for(const team of ['OPS','MRC']){
    const side=rescue?(team==='OPS'?'MRC':'OPS'):team;
    spawns[team]=l.spawns[side].map(p=>({...floor(...p),yaw:side==='OPS'?Math.PI:0}));
    buyZones[team]=l.buyZones[side];
  }
  const {playFootfall,audibleWalkAt}=contacts(G.physics);
  const map={spawns,buyZones,playFootfall,audibleWalkAt};
  if(rescue)return {...map,id:'sugar-shack',hostageCast:quebecHostageCast,
    hostageGroups:[[0,1,2,3]],
    hostages:l.hostages.map(p=>floor(...p)),rescueGoal:floor(...l.rescueGoal),
    rescueZones:l.rescueZones,guardPositions:[[77,23],[65,26],[81,38],[60,39],[73,35]].map(at)};
  const A=floor(...l.goals.A),B=floor(...l.goals.B);
  const cellar=[[48,86],[47.7,73,-3.2],[47.7,63,-3.2],[55.7,60,-3.2],[55.7,49.2],[53.5,49.2],[53.5,41]];
  const lane=(points,goal)=>[...points.map(at),goal];
  const lanes={
    grove:lane([[29,85],[17,80],[17,72],[16,63],[17,56],[17.5,52],[21,46],[21,37]],A),
    porch:lane([[63,83],[73,78],[82,74],[86,71],[86,66],[82,63],[74,63],[70.5,59],[72.5,54],[82,51],[82,45],[82,40]],B),
    cellarA:lane([...cellar,[43,36],[36,36]],A),
    cellarB:lane([...cellar,[58,36],[65,36],[75,34],[75,31],[77.5,31]],B)
  };
  const post=(from,to)=>({position:at(from),lookAt:at(to)});
  const a=[post([22,32],[21,46]),post([31,35],[43,36])],mid=post([53.5,40],[53.5,49]);
  const b=[post([83,37],[82,45]),post([69,34],[61,36])];
  const hold=variant==='sugar_boiler_hold',breach=variant==='sugar_forest_flank',mission=hold||breach;
  const posts=mission?[...a,mid,post([32,28],[26,31]),post([43,38],[36,36])]:[...a,mid,...b];
  Object.assign(map,{staging,crates:l.crates,sites:l.sites,siteGoals:{A,B},
    sitePositions:{A:[A,...a.map(p=>p.position)],B:[B,...b.map(p=>p.position)]},
    createOpening:options=>opening(options,posts,lanes,mission)});
  if(mission){
    map.missionTeam=hold?'OPS':'MRC';
    map.targetSite='A';
    map.sites={A:l.sites.A};
    map.siteGoals={A};
    if(breach)map.onLive=match=>{match.state.objective.carrier=match.getPlayer('human').id;};
  }
  return map;
}
