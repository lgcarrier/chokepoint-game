import { createDefusalLocations } from '../../../engine/simulation/defusal.js';
import { stationFootfalls } from './audio.js';

export const stationName = 'Line 42';
const close = (a,b) => Math.abs(a.y-b.y)<.8 && Math.hypot(a.x-b.x,a.z-b.z)<1.25;

// Allocate the opening once, including the human slot. The route never uses
// opposing positions. Drop it on contact with an objective or failed leg so
// the common coordinator can recover the charge or plan a retake.
function opening({match, site, round, seed}, lanes, posts, mission) {
  const offset = (seed+round-1)>>>0;
  const attack = site==='A' ? ['lockers','lockers','lockers','tube','tube'] :
    !mission && offset%3===0 ? ['overpass','overpass','pinch','pinch','pinch'] :
    ['mid','train','overpass','train','mid'];
  const orders = new Map();
  for (const team of ['OPS','MRC']) {
    const squad = match.state.players.filter(p=>p.team===team);
    squad.forEach((player,i)=>{
      // Reserve one Mid slot for the human carrying the C4 in Subterranean
      // Line. A smaller skirmish still rotates through all five posts.
      const slot = mission ? i : (i+offset)%posts.length;
      if (team==='OPS') orders.set(player.id,{post:posts[slot]});
      else orders.set(player.id,{lane:attack[slot],next:0});
    });
  }
  return (bot,context)=>{
    const {objective,remaining,roundElapsed} = match.state;
    if (bot.botTakeoverRound===round || objective.planted || objective.actor ||
        objective.droppedAt!=null || remaining<15 || roundElapsed>40) return null;
    const order = orders.get(bot.id);
    if (!order) return null;
    const status = context?.navStatus;
    const failed = p => status?.state==='failed' && status.target && close(status.target,p);
    if (order.post) {
      if (!failed(order.post.position)) return {role:'site-defense',...order.post};
      orders.delete(bot.id);
      return null;
    }
    const carrying = objective.carrier===bot.id;
    if (carrying && match.mode.siteFor(bot)===site) return null;
    const path = lanes[order.lane];
    while (order.next<path.length && close(bot.position,path[order.next])) order.next++;
    const position = path[order.next];
    if (!position || failed(position)) {
      orders.delete(bot.id);
      return null;
    }
    return {role:'line42-'+order.lane,position,mustAdvance:carrying};
  };
}

export function createStationMap(G, mode, variant=globalThis.__CHOKEPOINT_MAP?.variant) {
  const {layout,crates} = G.level;
  const {floor,staging} = createDefusalLocations(G,stationName);
  const ground = p => floor(...p);
  const spawns = {};
  for (const team of ['OPS','MRC']) {
    // Face the blast door and the open street beside the vans respectively.
    const yaw = team==='OPS' ? Math.PI/2 : -3*Math.PI/4;
    spawns[team] = layout.spawns[team].map(p=>({...ground(p),yaw}));
  }
  const map = {spawns,buyZones:layout.buyZones,playFootfall:stationFootfalls(G.physics,layout)};
  const upper = (x,z) => floor(x,-4,z);
  const lower = (x,z) => floor(x,-8.5,z);
  const lockers = upper(15.5,37), mezzanine = upper(21.5,46.5);
  const westGate = upper(30,38.7), eastGate = upper(64,38.6);
  if (mode==='hostage') return {
    ...map, hostages:layout.hostages.map(ground), rescueZones:layout.rescueZones,
    rescueGoal:ground(layout.rescueGoal),
    guardPositions:[lockers,mezzanine,westGate,ground(layout.anchors.tickets),eastGate],
  };

  const hold = variant==='line42_platform_hold', breach = variant==='line42_turnstile_breach';
  const B = ground(layout.siteGoals.B), A = ground(layout.siteGoals.A);
  const landing = lower(48,54.5), arch = lower(56,54.5);
  const west = lower(22,70.9), tube = ground(layout.anchors.tube);
  const bridge = floor(66,-5.2,51), farSide = floor(86,-5.2,51);
  const throughMid = [upper(52.5,36),upper(47.5,41),landing,arch];
  const throughEast = [upper(55,36),eastGate,upper(72,35.8),ground(layout.anchors.east),lower(81.8,49.8)];
  const lanes = {
    lockers:[upper(52.5,36),westGate,A],
    tube:[...throughMid,lower(57,64.7),tube,west,mezzanine],
    mid:[...throughMid,B],
    train:[...throughEast,lower(82,68),floor(78,-8.14,68),floor(74,-8.14,68),lower(70,68)],
    overpass:[...throughEast,lower(86,62.5),farSide,bridge,lower(66,62.5)],
    pinch:[...throughMid,lower(57,64.7),tube,west,ground(layout.anchors.control),ground(layout.anchors.transfer)],
  };
  const post = (position,lookAt) => ({position,lookAt});
  const mid = post(lower(58.8,55),landing);
  const platform = post(lower(64,66),lower(70,68));
  const overpass = post(bridge,farSide);
  const posts = hold || breach ?
    [overpass,mid,platform,post(lower(61,58),arch),post(lower(68,70),lower(82,68))] :
    [post(lockers,upper(22,29)),platform,mid,post(mezzanine,upper(21.5,29.5)),overpass];
  Object.assign(map,{
    crates,staging,sites:layout.sites,siteGoals:{A,B},
    sitePositions:{A:[lockers,mezzanine,westGate], B:[platform.position,mid.position,bridge]},
    createOpening:options=>opening(options,lanes,posts,hold || breach),
  });
  if (hold || breach) {
    map.missionTeam = hold ? 'OPS' : 'MRC';
    map.targetSite = 'B';
    map.sites = {B:layout.sites.B};
    map.siteGoals = {B};
    if (hold) {
      const {x,y,z} = bridge;
      spawns.OPS[0] = {x,y,z,yaw:-Math.PI/2};
      const supply = {min:{x:x-1.5,y:y-.15,z:z-1.5},max:{x:x+1.5,y:y+2,z:z+1.5}};
      map.buyZones = {...layout.buyZones,OPS:[...layout.buyZones.OPS,supply]};
    } else {
      map.onLive = match=>{match.state.objective.carrier = match.getPlayer('human').id;};
    }
  }
  return map;
}
