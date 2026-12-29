import {Vector3} from '../../../vendor/three/three.module.min.js';
import {createDefusalLocations} from '../../../engine/simulation/defusal.js';

// [boot sample, storm range, dry range, early reflections]. Both the mixer
// and the bot brain hear a single contact at the actor's actual floor.
export const footsteps = {
  pier:    ['wood',     15, 21],
  tile:    ['stone',    16, 21],
  bridge:  ['wood',     20, 24],
  wood:    ['wood',     23, 23],
  service: ['concrete', 28, 28, 'stone_vault'],
};

function footfalls(G) {
  const probe = new Vector3(), down = new Vector3(0,-1,0);
  const rain = (globalThis.CZMonsoonClimate?.rainIntensity ?? .9) / .9;
  return (event,emit) => {
    if (event.type !== 'step') return emit(event);
    if (event.walking) return;
    const {x,y,z} = event.position;
    const floor = G.physics.raycast(probe.set(x,y+.18,z),down,.65);
    const cue = footsteps[floor?.surface];
    if (!cue) return emit(event);
    const [audioMaterial,storm,dry,eqProfile] = cue;
    const masking = G.level.wetnessAt?.(event.position) === 0 ? 0 : rain;
    const radius = dry + (storm-dry)*masking;
    return emit({...event,audioMaterial,eqProfile,range:radius/(event.loudness || 1)});
  };
}

const near = (a,b) => Math.abs(a.y-b.y)<.95 && Math.hypot(a.x-b.x,a.z-b.z)<1.28;

// The opening assigns positions once. Combat, utility, C4 recovery and
// retakes stay with the common coordinator and its normal perception.
function opening({match,site,round,seed}, posts, lanes, intercept) {
  const offset = (seed+round-1)>>>0;
  const split = site==='A' ? ['west','west','west','bar','bar']
    : intercept || offset%2 ? ['laundry','lagoon','lagoon','laundry','lagoon']
    : Array(5).fill('laundry');
  const orders = new Map();
  for (const team of ['OPS','MRC']) {
    match.state.players.filter(p=>p.team===team).forEach((p,i)=>{
      const slot = intercept ? i : (i+offset)%posts.length;
      orders.set(p.id,team==='OPS' ? {post:posts[slot]} : {lane:split[slot],next:0});
    });
  }
  return (bot,context) => {
    const {objective,remaining,roundElapsed} = match.state;
    if (objective.planted || objective.actor || objective.droppedAt!=null || remaining<15 ||
        roundElapsed>38 || bot.botTakeoverRound===round) return null;
    const order = orders.get(bot.id);
    if (!order) return null;
    const carrier = objective.carrier===bot.id;
    if (carrier && match.mode.siteFor(bot)===site) return null;
    let position = order.post?.position;
    if (!order.post) {
      const route = lanes[order.lane];
      while (route[order.next] && near(bot.position,route[order.next])) order.next++;
      position = route[order.next];
    }
    const nav = context?.navStatus;
    if (!position || (nav?.state==='failed' && nav.target && near(nav.target,position))) {
      orders.delete(bot.id);
      return null;
    }
    return order.post ? {role:'site-defense',...order.post}
      : {role:'monsoon-'+order.lane,position,mustAdvance:carrier};
  };
}

export function roundMap(G,rescue=false,variant=globalThis.__CHOKEPOINT_MAP?.variant) {
  const l = G.level.layout, {floor,staging} = createDefusalLocations(G,'Monsoon');
  const at = p => floor(...p);
  const spawns = {}, buyZones = {};
  for (const team of ['OPS','MRC']) {
    const side = rescue ? (team==='OPS'?'MRC':'OPS') : team;
    spawns[team] = l.spawns[side].map(p=>({...at(p),yaw:side==='OPS'?Math.PI:0}));
    buyZones[team] = l.buyZones[side];
  }
  const map = {spawns,buyZones,playFootfall:footfalls(G)};
  const mid = floor(47,1.5,48), east = floor(65,1.5,48);
  const bungalow = floor(70,2.5,29), stair = floor(84,2.5,40);
  const B = at(l.goals.B);
  if (rescue) return {...map,hostages:l.hostages.map(at),rescueGoal:at(l.rescueGoal),
    rescueZones:l.rescueZones,guardPositions:[floor(70,2.5,36),stair,B,east,bungalow]};

  const intercept = variant==='monsoon_service_intercept';
  const sweep = variant==='monsoon_bungalow_sweep';
  const A = at(l.goals.A), west = floor(30,1.5,48), gate = floor(47,1.5,60);
  const long = floor(16,3,34), terrace = floor(28,3,32);
  const laundry = floor(77,-2.5,60), underpass = floor(53,-2.5,60);
  const lanes = {
    west:[floor(25,0,85),floor(17,1.5,69),long,A],
    bar:[gate,mid,west,terrace,A],
    lagoon:[gate,mid,east,bungalow,B],
    laundry:[floor(53,-2.5,72),underpass,laundry,stair,B],
  };
  const post = (position,lookAt) => ({position,lookAt});
  const positions = [post(mid,gate),post(bungalow,east),post(stair,floor(84,0,47))];
  if (intercept) {
    positions.push(post(east,mid),post(B,floor(83,2.5,31)));
    map.missionTeam = 'OPS';
    map.targetSite = 'B';
    spawns.OPS[0] = {...mid,yaw:Math.PI};
    buyZones.OPS = [...buyZones.OPS,{min:{x:45.5,y:1.35,z:46.5},max:{x:48.5,y:3.4,z:49.5}}];
  } else {
    positions.push(post(A,long),post(terrace,west));
    if (sweep) {
      map.missionTeam = 'MRC';
      map.onLive = match=>{
        const human = match.getPlayer('human');
        if (human?.team==='MRC') match.state.objective.carrier = human.id;
      };
    }
  }
  return {...map,crates:l.crates,staging,sites:intercept?{B:l.sites.B}:l.sites,
    siteGoals:intercept?{B}:{A,B},sitePositions:{A:[long,terrace,A],B:[bungalow,stair,B]},
    createOpening:options=>opening(options,positions,lanes,intercept)};
}
