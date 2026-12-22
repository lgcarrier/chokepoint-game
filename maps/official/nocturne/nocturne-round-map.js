import { createDefusalLocations, installDefusalRounds } from '../../../engine/defusal.js';
import { playNocturneFootfall } from './nocturne-audio.js';
import { createNocturneWindowBots } from './nocturne-window-bots.js';
import { createNocturneCoverBots } from './nocturne-cover-bots.js';
import { createRescueBotObjectives } from '../../../engine/bots/rescue.js';
import { installMatchRounds } from '../../../engine/match.js';

// Match positions are in world metres, with the manor to the north. Both
// variants resolve feet against the same layered collision and navigation.
function createNocturneRoundMap(G, mode) {
  const {layout} = G.level;
  const {floor, staging} = createDefusalLocations(G, 'Nocturne');
  const anchor = name => floor(...layout.anchors[name]);
  const attackersAtBridge = mode === 'defusal';
  const spawns = {}, buyZones = {};
  for (const team of ['OPS','MRC']) {
    const side = attackersAtBridge ? (team === 'OPS' ? 'MRC' : 'OPS') : team;
    spawns[team] = layout.spawns[side].map(p => ({...floor(...p), yaw:side === 'OPS' ? 0 : Math.PI}));
    buyZones[team] = layout.buyZones[side];
  }
  const map = {spawns, buyZones, playFootfall:playNocturneFootfall,
    createBotPositioning:options => createNocturneBotPositioning(G, options)};
  if (attackersAtBridge) {
    const siteGoals = {A:floor(...layout.siteGoals.A), B:floor(...layout.siteGoals.B)};
    return {...map, sites:layout.sites, siteGoals, staging, crates:G.level.crates || [],
      sitePositions:{A:[siteGoals.A, anchor('manor_mezzanine'), anchor('manor_cellar_stair')],
        B:[siteGoals.B, anchor('apartments_block'), anchor('olive_alley_east')]}};
  }

  // Route recipes reference the same bidirectional connections as the map
  // hull tests. Reverse an edge's intermediate points when leaving the manor.
  function route(names) {
    const points = [];
    for (let i = 1; i < names.length; i++) {
      const from = names[i-1], to = names[i];
      const edge = layout.connections.find(e => e.from === from && e.to === to || e.to === from && e.from === to);
      if (!edge) throw new Error(`Missing Nocturne passage from ${from} to ${to}`);
      const waypoints = edge.from === from ? edge.via : edge.via.slice().reverse();
      for (const [x,y,z] of [...waypoints, layout.anchors[to]]) points.push({x,y,z});
    }
    return points;
  }
  const bridge = 'spawn_ct_bridge', square = 'market_square', apartments = 'apartments_block';
  const manor = 'manor_ground', garden = 'rear_garden', west = 'grande_rue_west';
  return {...map,
    hostages:layout.hostages.map(p => floor(...p)), rescueZones:layout.rescueZones,
    rescueGoal:floor(...layout.rescueGoal),
    guardPositions:[west, square, apartments, manor, 'olive_alley_east'].map(anchor),
    scenario:globalThis.__CHOKEPOINT_MAP?.variant,
    missionTeam:globalThis.__CHOKEPOINT_MAP?.side,
    routes:{
      market:route([bridge, square]),
      parvis:route([bridge, square, 'manor_parvis', manor]),
      balcony:route([bridge, square, apartments, 'manor_mezzanine']),
      east:route([bridge, 'olive_alley_east', 'manor_cellar_stair', manor]),
      cellar:route([manor, garden, west, 'wine_cellar', square, bridge]),
    },
    apartmentPost:anchor(apartments),
  };
}

function createNocturneBotPositioning(G, options) {
  const {match, nav} = options;
  const windows = createNocturneWindowBots({...options, G});
  const cover = createNocturneCoverBots(G, nav);
  return {
    choose(bot, goal, context) {
      const state = match.state;
      const priority = context.priority || goal?.interact || goal?.navigation?.urgent ||
        state.phase === 'planted' || state.remaining < 15 || goal?.role === 'escort-support' &&
          state.objective.hostages?.some(h => h.leader && !h.rescued);
      const heard = context.contact?.position;
      const closeContact = heard && Math.hypot(heard.x-bot.position.x, heard.y-bot.position.y, heard.z-bot.position.z) < 5;
      const post = windows.objective(bot, goal, {now:context.now, navStatus:context.navStatus,
        visualThreat:context.sight?.position, priority:priority || closeContact || !!context.previousTarget?.coverId});
      const windowTarget = post !== goal && post;
      const shelter = cover.decide({...context, bot, goal, priority:priority || !!windowTarget});
      const target = windowTarget || shelter;
      return target ? {...target, localPosition:true, logicalId:target.coverId ?? target.windowId} : null;
    },
    noteShot:cover.noteShot,
    cancel(bot) { cover.cancel(bot); windows.cancel(bot); },
    reset() { cover.reset(); windows.reset(); },
    diagnostics() { return {windows:windows.diagnostics()}; },
  };
}

function createNocturneHostageBots(options) {
  const {match, map, seed} = options;
  const fallback = createRescueBotObjectives(options);
  const opening = new Map(), evacuation = new Map();
  let hostageState, cellarRound;
  const near = (a,b) => Math.abs(a.y-b.y) < .8 && Math.hypot(a.x-b.x, a.z-b.z) < 1.15;
  function reset(objective) {
    hostageState = objective;
    opening.clear(); evacuation.clear();
    const team = match.state.players.filter(p => p.team === 'OPS');
    const offset = ((seed + match.state.round - 1) >>> 0) % team.length;
    team.forEach((p,index) => {
      const slot = (offset+index)%team.length;
      const lane = map.scenario === 'nocturne_night_extract' ? 'market' : ['balcony','balcony','east','parvis','parvis'][slot];
      opening.set(p.id,{lane, index:0});
    });
    cellarRound = (seed + match.state.round) % 3 === 0 && map.scenario !== 'nocturne_night_extract';
  }
  function nextPoint(order, position, status) {
    const path = map.routes[order.lane];
    while (order.index < path.length && near(position,path[order.index])) order.index++;
    const next = path[order.index];
    if (next && status?.state === 'failed' && status.target && near(status.target,next)) {
      order.index = path.length;
      return null;
    }
    return next;
  }
  return {objective(bot, ordinal, roster, context) {
    const state = match.state, hostages = state.objective.hostages;
    if (hostageState !== state.objective) reset(state.objective);
    if (bot.team === 'OPS' && hostages.every(h => !h.used) && match.config.mp_roundtime*60-state.remaining < 38) {
      const order = opening.get(bot.id);
      const next = nextPoint(order, bot.position, context?.navStatus);
      if (next) return {role:'nocturne-'+order.lane, position:next};
      // In Midnight Extraction, the market team visibly holds the diversion
      // for a few seconds before continuing on to the ordinary rescue job.
      if (order.lane === 'market' && near(bot.position,map.routes.market.at(-1))) {
        order.arrived ??= state.elapsed;
        if (state.elapsed-order.arrived < 4) return {role:'nocturne-market', position:{...bot.position}};
      }
    }
    const base = fallback.objective(bot, ordinal, roster, context);
    if (bot.team !== 'OPS' || !cellarRound || state.remaining < 25) return base;
    if (base?.role === 'escort' && hostages.some(h => !h.rescued && h.leader === bot.id)) {
      // Keep the shared escort's wait for trailing hostages. On a designated
      // cellar extraction, use the garden, west street and lower vault.
      if (near(bot.position,base.position)) return base;
      // The garden detour is roughly 198 m. If time is short when the
      // escort starts, use the direct bridge route instead.
      if (!evacuation.has(bot.id)) {
        if (state.remaining < 65) return base;
        evacuation.set(bot.id,{lane:'cellar',index:0});
      }
      const next = nextPoint(evacuation.get(bot.id), bot.position, context?.navStatus);
      if (next) return {...base, position:next, walking:false};
    } else {
      evacuation.delete(bot.id);
      if (base?.role === 'escort-support' && evacuation.size) return {...base, position:map.apartmentPost};
    }
    return base;
  }};
}

function installNocturneHostageRounds(G, config) {
  const mission = globalThis.__CHOKEPOINT_MAP?.side;
  const settings = {...config, hostageSpeed:4.9, ...(mission && {mp_maxrounds:1, mp_halftime:0})};
  return installMatchRounds(G, settings, {
    mapName:'Nocturne', createMap:game => createNocturneRoundMap(game,'hostage'),
    createBotObjective:createNocturneHostageBots, individualHostageMarkers:true,
    titlePremise:'Escort all four manor hostages across the village to the bridge, or defend the manor.',
  });
}

function installNocturneDefusalRounds(G, config) {
  return installDefusalRounds(G, config, 'Nocturne', game => createNocturneRoundMap(game,'defusal'));
}

export { installNocturneDefusalRounds, installNocturneHostageRounds };
