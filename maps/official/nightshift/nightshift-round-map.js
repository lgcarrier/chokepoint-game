import { createDefusalLocations, installDefusalRounds } from '../../../engine/defusal.js';
import { createNightshiftFootfalls } from './nightshift-audio.js';
import { createRescueBotObjectives } from '../../../engine/bots/rescue.js';
import { installMatchRounds } from '../../../engine/match.js';

function createNightshiftRoundMap(G, mode) {
  const {layout, crates} = G.level;
  const {floor, staging} = createDefusalLocations(G,'Nightshift');
  const anchor = id => floor(...layout.anchors[id]);
  const plaza = 'spawn_ct_plaza', yard = 'west_snow_courtyard', hall = 'west_main_hall';
  const atrium = 'atrium_lobby_ground', bridge = 'atrium_skybridge', landing = 'east_upper_landing';
  const office = 'east_cubicle_floor', server = 'east_server_room';
  const conference = 'north_conference_projector', executive = 'north_executive_suite';
  const spawns = {}, buyZones = {};
  for (const team of ['OPS','MRC']) {
    // Both attacking teams approach from the plaza in their respective modes.
    const side = mode === 'hostage' ? team : team === 'OPS' ? 'MRC' : 'OPS';
    spawns[team] = layout.spawns[side].map(point => ({...floor(...point),yaw:side === 'OPS' ? 0 : Math.PI}));
    buyZones[team] = layout.buyZones[side];
  }
  const map = {spawns, buyZones, playFootfall:createNightshiftFootfalls(G)};
  if (mode === 'defusal') {
    const siteGoals = {A:floor(...layout.siteGoals.A), B:floor(...layout.siteGoals.B)};
    return {...map, sites:layout.sites, siteGoals, staging, crates,
      sitePositions:{A:[siteGoals.A,anchor(office),anchor(landing)], B:[siteGoals.B,anchor(bridge),anchor(hall)]}};
  }

  function route(...zones) {
    const path = [];
    for (let i=1;i<zones.length;i++) {
      const a=zones[i-1], b=zones[i];
      const edge=layout.connections.find(e=>(e.from===a && e.to===b) || (e.from===b && e.to===a));
      if (!edge) throw new Error(`Nightshift route has no connection from ${a} to ${b}`);
      const via = edge.from===a ? edge.via : [...edge.via].reverse();
      for (const [x,y,z] of via) path.push({x,y,z});
      path.push(anchor(b));
    }
    return path;
  }
  const scenario = globalThis.__CHOKEPOINT_MAP?.variant;
  const missionTeam = {nightshift_after_hours:'OPS', nightshift_hostile_takeover:'MRC'}[scenario];
  const hostages = scenario === 'nightshift_after_hours' ? layout.suiteHostages : layout.hostages;
  return {...map, missionTeam, scenario,
    hostages:hostages.map(point => floor(...point)),
    guardPositions:[hall,bridge,landing,office,executive].map(anchor),
    rescueZones:layout.rescueZones, rescueGoal:floor(...layout.rescueGoal),
    routes:{
      skybridge:route(plaza,atrium,bridge,landing,executive),
      cubicles:route(plaza,office,server,executive),
      west:route(plaza,yard,hall,conference),
    },
  };
}

function createNightshiftHostageBots(options) {
  const {match,map,seed=0} = options;
  const shared = createRescueBotObjectives(options);
  const near = (a,b) => Math.abs(a.y-b.y) < .65 && Math.hypot(a.x-b.x,a.z-b.z) < 1.2;
  let objective;
  const orders = new Map();
  function deploy() {
    objective=match.state.objective;
    orders.clear();
    const team=match.state.players.filter(p=>p.team==='OPS');
    const lanes=map.scenario==='nightshift_after_hours'
      ? ['cubicles','skybridge','cubicles','skybridge','cubicles'] : ['west','skybridge','skybridge','cubicles','cubicles'];
    const offset=((seed+match.state.round)>>>0)%lanes.length;
    team.forEach((p,i)=>orders.set(p.id,{lane:lanes[(i+offset)%lanes.length],next:0}));
  }
  return {objective(bot,ordinal,roster,context) {
    if (objective!==match.state.objective) deploy();
    const order=orders.get(bot.id);
    if (order && match.config.mp_roundtime*60-match.state.remaining < 36 &&
        objective.hostages.every(h=>h.health>0 && !h.used && CZ.distance(bot.position,h.position)>match.config.interactionDistance)) {
      const points=map.routes[order.lane];
      while (order.next<points.length && near(bot.position,points[order.next])) order.next++;
      const next=points[order.next], status=context?.navStatus;
      if (next && status?.state==='failed' && status.target && near(next,status.target)) order.next=points.length;
      else if (next) return {role:'nightshift-'+order.lane,position:next};
    }
    return shared.objective(bot,ordinal,roster,context);
  }};
}

function installNightshiftHostageRounds(G, config) {
  const mission = globalThis.__CHOKEPOINT_MAP?.group === 'solo';
  const settings = {...config, hostageSpeed:4.9};
  if (mission) Object.assign(settings,{mp_maxrounds:1, mp_halftime:0, mp_startmoney:3200});
  return installMatchRounds(G,settings,{
    mapName:'Nightshift',createMap:game=>createNightshiftRoundMap(game,'hostage'),
    createBotObjective:createNightshiftHostageBots,individualHostageMarkers:true,
    titlePremise:'Escort the employees to South Plaza, or defend the executive wing.',
  });
}

function installNightshiftDefusalRounds(G, config) {
  return installDefusalRounds(G,config,'Nightshift',game=>createNightshiftRoundMap(game,'defusal'));
}

export { installNightshiftDefusalRounds, installNightshiftHostageRounds };
