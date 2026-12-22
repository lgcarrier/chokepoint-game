// Evacuation points and sentry posts depend on the layered navigation graph.
// Each escort takes the best route for the civilians actually following it.
import {zoneBox} from './terrain.js';

function roundMap(G,t,teamSize=5){
  const {physics,THREE:{Vector3}}=G;
  const vector=({x,y,z})=>new Vector3(x,y,z);
  const floor=([x,originY,z])=>{
    const y=physics.groundHeight(x,z,originY+.025);
    if(!Number.isFinite(y)||originY-y>1.3||!physics.canStand(new Vector3(x,y,z),1.8,.32))return null;
    const node=physics.matchDebug.nearestNav(x,y,z);
    return node&&Math.abs(node.y-y)<=.3&&Math.hypot(node.x-x,node.z-z)<=1.1?{x,y,z}:null;
  };
  const spaced=(p,others,distance)=>others.every(other=>Math.abs(other.y-p.y)>=1.8||
    Math.hypot(other.x-p.x,other.z-p.z)>=distance);
  const spawns={OPS:[],MRC:[]},buyZones={};
  for(const team of ['OPS','MRC']){
    const entry=t.teams[team];
    buyZones[team]=entry.buyZones.map(zoneBox);
    for(const point of entry.starts.map(floor).filter(Boolean)){
      if(spaced(point,spawns[team],.64)&&buyZones[team].some(b=>CZ.contains(b,point)))spawns[team].push(point);
      if(spawns[team].length===teamSize)break;
    }
    if(spawns[team].length<teamSize)throw Error('Invalid loft starts for '+team);
  }
  const hostages=t.hostages.map(floor);
  if(hostages.some(point=>!point))throw Error('Invalid hostage floor');
  const rescueZones=t.rescue.map(zoneBox);

  function routeLength(from, to) {
    const path = physics.nav.findPath(vector(from), vector(to));
    const last = path?.at(-1);
    if (!last || CZ.distance(last, to) > 1.1) return Infinity;
    let distance = 0, previous = from;
    for (const point of path) {
      distance += CZ.distance(point, previous);
      previous = point;
    }
    return distance + CZ.distance(to, previous);
  }

  function candidates(zone) {
    const center = CZ.center(zone);
    const nx = Math.max(1, Math.ceil((zone.max.x - zone.min.x) / .75));
    const nz = Math.max(1, Math.ceil((zone.max.z - zone.min.z) / .75));
    const points = new Map();
    for (let row = 0; row < nz; row++) {
      for (let col = 0; col < nx; col++) {
        const x = zone.min.x + (col + .5) * (zone.max.x - zone.min.x) / nx;
        const z = zone.min.z + (row + .5) * (zone.max.z - zone.min.z) / nz;
        for (const y of physics.matchDebug.floorsAt(x, z)) {
          if (!CZ.contains(zone, { x, y, z })) continue;
          const node = physics.matchDebug.nearestNav(x, y, z);
          if (node && Math.abs(node.y - y) <= .3 && CZ.contains(zone, node) &&
              physics.canStand(vector(node), 1.8, .32)) points.set(node.id, { x: node.x, y: node.y, z: node.z });
        }
      }
    }
    const inset = point => Math.min(1.6, point.x - zone.min.x, zone.max.x - point.x,
      point.z - zone.min.z, zone.max.z - point.z);
    return [...points.values()].sort((a, b) => inset(b) - inset(a) || CZ.distance(a, center) - CZ.distance(b, center));
  }

  const goals = rescueZones.map(zone => {
    for (const point of candidates(zone)) {
      const distances = hostages.map(hostage => routeLength(hostage, point));
      if (distances.some(Number.isFinite)) return { point, distances };
    }
    throw Error('Map has a rescue volume with no reachable floor');
  });
  for (const [index, hostage] of hostages.entries()) {
    if (!goals.some(goal => Number.isFinite(goal.distances[index])) ||
        !spawns.OPS.every(start => Number.isFinite(routeLength(start, hostage)))) {
      throw Error('Map has an unreachable hostage ' + (index + 1));
    }
  }
  const rescueGoal = goals[0].point;
  function rescueFor(hostageIndices) {
    let best = rescueGoal, distance = Infinity;
    for (const goal of goals) {
      const total = hostageIndices.reduce((sum, index) => sum + goal.distances[index], 0);
      if (total < distance) {
        best = goal.point;
        distance = total;
      }
    }
    return best;
  }

  const guardPositions = [];
  for (const radius of [3, 5, 7]) {
    for (const hostage of hostages) {
      for (const angle of [0, Math.PI / 2, Math.PI, 3 * Math.PI / 2]) {
        const x = hostage.x + radius * Math.cos(angle);
        const z = hostage.z + radius * Math.sin(angle);
        const point = physics.matchDebug.nearestNav(x, hostage.y, z);
        if (!point || Math.abs(point.y - hostage.y) > .4 || !spaced(point, guardPositions, 2.4) ||
            !physics.canStand(vector(point), 1.8, .32) ||
            !spawns.MRC.every(start => Number.isFinite(routeLength(start, point)))) continue;
        guardPositions.push({ x: point.x, y: point.y, z: point.z });
        if (guardPositions.length === teamSize) break;
      }
      if (guardPositions.length === teamSize) break;
    }
    if (guardPositions.length === teamSize) break;
  }
  if (!guardPositions.length) throw Error('Map has no reachable defensive posts');
  return { spawns, buyZones, hostages, guardPositions, rescueZones, rescueGoal, rescueFor, affinitySeeds:t.affinitySeeds };
}

function sectorObjectives({match,map,tactical=false,nav},createRescueBotObjectives){
  const strategy=createRescueBotObjectives({match,map,nav,tactical});
  const guardPosts = new Map(), sectors = new Map();
  let round;
  function roomPost(bot, post, status) {
    if (round !== match.state.objective) {
      round = match.state.objective;
      guardPosts.clear();
    }
    const revision = nav.mapRevision?.();
    const assigned = guardPosts.get(bot.id);
    if (assigned && assigned.revision === revision && assigned.post===post) return assigned.position;
    if (assigned) guardPosts.delete(bot.id);
    const here = bot.position, gap = CZ.distance(here,post);
    const obstructed = status?.target && CZ.distance(status.target,post) < .7 &&
      (status.stuck >= .5 || status.state === 'recovering' || status.state === 'failed');
    if (gap > (obstructed ? 5 : 3) || Math.abs(here.y-post.y) > .35 ||
        !nav.directWalk(here,post) || !nav.lineOfSight(here,post)) return null;
    // Each sentry covers the same hostage sector as the original assignment.
    // Static spawn positions suffice and disclose no movements by the other team.
    if (!sectors.has(post)) {
      const candidates = map.hostages.filter(p => Math.abs(post.y-p.y) < .35 && nav.lineOfSight(post,p));
      sectors.set(post,candidates.sort((a,b) => CZ.distance(a,post)-CZ.distance(b,post))[0]);
    }
    const sector = sectors.get(post);
    if (!sector || !nav.lineOfSight(here,sector) || map.hostages.some(p => CZ.distance(here,p) < .8)) return null;
    for (const [id,other] of guardPosts) {
      if (!match.getPlayer(id)?.alive) guardPosts.delete(id);
      else if (CZ.distance(here,other.position) < 1.35) return null;
    }
    const position = { ...here };
    guardPosts.set(bot.id,{ post, position, revision });
    return position;
  }
  return {
    objective(bot, ordinal, roster, context) {
      const route = strategy.objective(bot, ordinal, roster, context);
      if (tactical && route?.role === 'guard') {
        const position = roomPost(bot,route.guardPost,context?.navStatus) || route.position;
        return { ...route, position, supportHoldDistance: 3.3 };
      }
      if (route?.role !== 'escort') return route;
      const hostageIndices = [];
      for (const [index, hostage] of match.state.objective.hostages.entries()) {
        if (hostage.leader === bot.id && !hostage.rescued && hostage.health > 0) hostageIndices.push(index);
      }
      return { ...route, position: map.rescueFor(hostageIndices) };
    },
  };
}

export async function installLoftRounds(G,config,t,variant,api){
  if(variant!=='hostage')throw Error('Invalid loft variant');
  return api.installMatchRounds(G,config,{
    mapName:window.__CHOKEPOINT_MAP.name,
    createMap:game=>roundMap(game,t,config.teamSize),
    createBotObjective:options=>sectorObjectives(options,api.createRescueBotObjectives),
    titlePremise:'Spec-Ops escort the '+(t.hostages.length===4?'four ':'')+'hostages to a marked rescue zone. Mercs defend the hostages.',
    individualHostageMarkers:true
  });
}
