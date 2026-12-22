import { createDefusalLocations, installDefusalRounds } from '../../../engine/defusal.js';
import { createRescueBotObjectives } from '../../../engine/bots/rescue.js';
import { installMatchRounds } from '../../../engine/match.js';

// All positions are in world metres. Both modes and both solo missions share
// the same doorways, stair landings and stacked objective floors.
function createSwitchbackRoundMap(G, mode) {
  const {layout, crates} = G.level;
  const {floor, staging} = createDefusalLocations(G, 'Switchback');
  const anchor = name => floor(...layout.anchors[name]);
  const turnout = 'spawn_spec_ops_base', lower = 'switchback_road_lower', court = 'switchback_road_upper';
  const forest = 'forest_trail_west', gardens = 'terraced_gardens_west', ridge = 'upper_pine_ridge';
  const cave = 'mountain_cave_east', drain = 'sewer_conduit_east', basement = 'manor_basement_mechanical';
  const veranda = 'manor_veranda_west', hall = 'manor_ground_floor', garage = 'manor_garage_east';
  const roof = 'manor_roof_deck', suite = 'manor_upper_floor';
  const spawns = {}, buyZones = {};
  for (const team of ['OPS','MRC']) {
    // Attackers start at the turnout. The site defenders start in the manor.
    const side = mode === 'hostage' ? team : team === 'MRC' ? 'OPS' : 'MRC';
    spawns[team] = layout.spawns[side].map(coordinates => ({
      ...floor(...coordinates), yaw:side === 'OPS' ? 0 : Math.PI,
    }));
    buyZones[team] = layout.buyZones[side];
  }
  const map = {spawns, buyZones, playFootfall:createSwitchbackFootfalls(G),obscuresVision:layout.landscape.obscuresVision};
  if (mode === 'defusal') {
    const siteGoals = {A:floor(...layout.siteGoals.A), B:floor(...layout.siteGoals.B)};
    return {...map, sites:layout.sites, siteGoals, staging, crates,
      sitePositions:{A:[siteGoals.A,anchor(veranda),anchor(garage)], B:[siteGoals.B,anchor(drain),...staging(siteGoals.B).slice(0,3)]}};
  }
  function route(...zones) {
    const points = [];
    for (let i=1; i<zones.length; i++) {
      const from = zones[i-1], to = zones[i];
      const edge = layout.connections.find(e => (e.from===from && e.to===to) ||
        (!e.oneWay && e.from===to && e.to===from));
      if (!edge) throw new Error(`Switchback has no passage from ${from} to ${to}`);
      const via = edge.from === from ? edge.via : [...edge.via].reverse();
      for (const [x,y,z] of [...via,layout.anchors[to]]) points.push({x,y,z});
    }
    return points;
  }
  const metadata = globalThis.__CHOKEPOINT_MAP || {};
  return {...map, scenario:metadata.variant, missionTeam:metadata.side,
    hostages:layout.hostages.map(coords => floor(...coords)), rescueGoal:floor(...layout.rescueGoal),
    rescueZones:layout.rescueZones, guardPositions:[suite,veranda,garage,basement,gardens].map(anchor),
    routes:{
      road:route(turnout,lower,court,hall), garage:route(turnout,lower,court,garage,hall),
      veranda:route(turnout,forest,gardens,veranda,hall), sewer:route(turnout,cave,drain,basement,hall),
      ridge:route(turnout,forest,gardens,ridge,roof,suite),
      forestReturn:route(hall,veranda,gardens,forest,turnout),
    },
  };
}

function createSwitchbackFootfalls(G) {
  const down = new G.THREE.Vector3(0,-1,0), probe = new G.THREE.Vector3();
  // Sample the actor's actual storey. A hall footfall directly above the
  // mechanical room should sound like timber while the engineer below hears concrete.
  const ranges = {dirt:15, grass:15, asphalt:20, wood:22, slate:24, wet_rock_reverb:26,
    wet_concrete_reverb:28, dirt_pine:15, wood_planks:22, slate_roof:24};
  return (event,emit) => {
    if (event.type !== 'step') return emit(event);
    const p = event.position;
    const surface = G.physics.raycast(probe.set(p.x,p.y+.20,p.z),down,.70)?.surface;
    const reach = ranges[surface];
    let material = event.audioMaterial;
    if (surface === 'slate' || surface === 'slate_roof') material = 'stone';
    if (surface === 'wet_rock_reverb' || surface === 'wet_concrete_reverb') material = 'water';
    if (reach == null) return emit(event);
    return emit({...event,audioMaterial:material,range:reach/(event.loudness || 1)});
  };
}

function createSwitchbackHostageBots(options) {
  const {map,match,seed=0} = options;
  const shared = createRescueBotObjectives(options);
  const orders = new Map(), returning = new Map();
  const near = (a,b) => Math.abs(a.y-b.y)<.85 && Math.hypot(a.x-b.x,a.z-b.z)<1.25;
  let currentRound, forestExtraction;
  function next(order,p,status) {
    const path = map.routes[order.lane];
    while (order.index<path.length && near(p,path[order.index])) order.index++;
    const point = path[order.index];
    if (point && status?.state==='failed' && status.target && near(status.target,point)) {
      order.index=path.length;
      return null;
    }
    return point;
  }
  function deploy() {
    const {state} = match;
    currentRound = state.objective;
    orders.clear(); returning.clear();
    const ops = state.players.filter(p => p.team === 'OPS');
    const turn = (seed + state.round - 1) >>> 0;
    let lanes;
    if (map.scenario === 'switchback_sewer_breach') {
      // The human takes the tunnel while their four teammates draw attention
      // on the road. Leave the player free to choose any entrance.
      lanes = ['road','garage','road','garage','road'];
    } else if (map.scenario === 'switchback_glass_siege') {
      lanes = ['ridge','veranda','garage','sewer','sewer'];
    } else {
      lanes = turn%2 ? ['ridge','sewer','sewer','veranda','veranda'] : ['garage','garage','garage','sewer','sewer'];
    }
    ops.forEach((p,i) => orders.set(p.id,{lane:lanes[(i+turn)%lanes.length],index:0}));
    forestExtraction = !map.missionTeam && turn%3 === 0;
  }
  return {objective(bot,ordinal,roster,context) {
    if (currentRound !== match.state.objective) deploy();
    const hostages = currentRound.hostages;
    const remaining = match.state.remaining;
    if (bot.team === 'OPS' && match.state.roundElapsed<55 && hostages.every(h => !h.used && h.health>0 &&
        CZ.distance(bot.position,h.position)>match.config.interactionDistance)) {
      const order = orders.get(bot.id);
      const waypoint = next(order,bot.position,context?.navStatus);
      if (waypoint) return {role:'switchback-'+order.lane, position:waypoint};
    }
    const job = shared.objective(bot,ordinal,roster,context);
    if (!forestExtraction || remaining<40 || job?.role!=='escort') return job;
    // Keep the shared wait for lagging hostages, then rejoin the west garden trail.
    if (near(bot.position,job.position)) return job;
    if (!returning.has(bot.id)) returning.set(bot.id,{lane:'forestReturn',index:0});
    const waypoint = next(returning.get(bot.id),bot.position,context?.navStatus);
    return waypoint ? {...job,position:waypoint} : job;
  }};
}

function installSwitchbackHostageRounds(G, config) {
  const mission = globalThis.__CHOKEPOINT_MAP?.group === 'solo';
  const settings = {...config,hostageSpeed:4.9};
  if (mission) Object.assign(settings,{mp_maxrounds:1,mp_halftime:0,mp_startmoney:3200});
  return installMatchRounds(G,settings,{
    mapName:'Switchback',createMap:game=>createSwitchbackRoundMap(game,'hostage'),
    createBotObjective:createSwitchbackHostageBots,individualHostageMarkers:true,
    titlePremise:'Escort all four manor hostages to the lower road turnout.',
  });
}

function installSwitchbackDefusalRounds(G, config) {
  return installDefusalRounds(G,config,'Switchback',game=>createSwitchbackRoundMap(game,'defusal'));
}

export { installSwitchbackDefusalRounds, installSwitchbackHostageRounds };
