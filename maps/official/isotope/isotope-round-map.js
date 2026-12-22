import { createDefusalLocations, installDefusalRounds } from '../../../engine/defusal.js';

// Named routes use the same doorways and floor elevations as the collision shell.
function createIsotopeRoundMap(G) {
  const {layout, crates} = G.level;
  const {floor, staging} = createDefusalLocations(G, 'Isotope');
  const point = id => floor(...layout.anchors[id]);
  const spawns = {};
  for (const [team, starts] of Object.entries(layout.spawns)) {
    spawns[team] = starts.map(p => ({...floor(...p), yaw:team === 'OPS' ? Math.PI : 0}));
  }
  const A = 'site_a_reactor_hall', B = 'site_b_containment_core';
  const goals = {A:point(A), B:point(B)};
  const post = (at, towards) => ({position:point(at), lookAt:point(towards)});
  const posts = [
    post(A, 'control_hut'), post('site_a_rafters_heaven', 'breaker_squeaky'),
    post('outside_yard_east', 'spawn_t'), post('outside_garage', 'outside_yard_east'),
    post('west_ramp_hall', 't_lobby'),
  ];
  function route(...names) {
    const points = [];
    for (let i = 1; i < names.length; i++) {
      const edge = layout.connections.find(e => e.from === names[i-1] && e.to === names[i]);
      for (const [x,y,z] of edge.via) points.push({x,y,z});
      points.push(point(names[i]));
    }
    return points;
  }
  const routes = {
    hut:route('spawn_t','t_lobby','control_hut',A),
    breaker:route('spawn_t','t_lobby','breaker_squeaky',A),
    vent:route('spawn_t','t_lobby','breaker_squeaky',A,B),
    gallery:route('spawn_t','outside_yard_east','outside_pipe_catwalk','site_a_rafters_heaven'),
    secret:route('spawn_t','outside_yard_east','secret_service_tunnel',B),
    ramp:route('spawn_t','t_lobby','west_ramp_hall',B),
  };
  const map = {
    spawns, crates, buyZones:layout.buyZones, sites:layout.sites, siteGoals:goals, staging,
    sitePositions:{A:[goals.A,point('site_a_rafters_heaven'),point('control_hut')],
      B:[goals.B,point('secret_service_tunnel'),point('west_ramp_hall')]},
    playFootfall(event, emit) {
      if (event.type !== 'step') return emit(event);
      const lower = event.position.y < -2;
      const metal = ['metal','grate','vent'].includes(event.surface);
      emit({...event, range:metal ? (lower ? 28 : 26) : 18});
    },
    createOpening({match, site, seed, round}) {
      const orders = new Map();
      for (const team of ['OPS','MRC']) {
        const roster = match.state.players.filter(p => p.team === team);
        const slotFor = i => ((i + seed + round) >>> 0) % roster.length;
        const lanes = site === 'A' ? ['hut','hut','breaker','vent','gallery'] : ['secret','secret','secret','ramp','ramp'];
        const carrier = roster.findIndex(p => p.id === match.state.objective.carrier);
        if (carrier >= 0 && site === 'A') {
          // Give the carrier an A entrance and keep both flanks occupied.
          const slot = slotFor(carrier);
          if (slot >= 3) [lanes[2],lanes[slot]] = [lanes[slot],lanes[2]];
        }
        roster.forEach((p,i) => {
          const slot = slotFor(i), lane = lanes[slot];
          orders.set(p.id, team === 'OPS' ? {post:posts[slot]} : {points:routes[lane], lane, index:0});
        });
      }
      return (bot, context) => {
        const bomb = match.state.objective;
        if (bomb.planted || bomb.droppedAt != null || bomb.actor || match.state.roundElapsed > 36) return null;
        const order = orders.get(bot.id);
        if (!order) return null;
        if (order.post) return {role:'site-defense', ...order.post};
        if (bomb.carrier === bot.id && match.mode.siteFor(bot) === site) return null;
        const near = (a,b) => Math.abs(a.y-b.y) < .85 && Math.hypot(a.x-b.x,a.z-b.z) < 1.35;
        while (order.index < order.points.length && near(bot.position,order.points[order.index])) order.index++;
        const position = order.points[order.index];
        if (!position) return null;
        if (context?.navStatus?.state === 'failed' && context.navStatus.target && near(context.navStatus.target,position)) {
          order.index = order.points.length;
          return null;
        }
        return {role:'isotope-'+order.lane, position, mustAdvance:bomb.carrier === bot.id};
      };
    },
  };
  const variant = globalThis.__CHOKEPOINT_MAP?.variant;
  if (variant === 'vent-blitz' || variant === 'core-retake') {
    const retake = variant === 'core-retake';
    map.missionTeam = retake ? 'OPS' : 'MRC';
    map.targetSite = 'B';
    // Scenario setup shares the normal plant volumes, timers and victory rules.
    if (retake) {
      const defenderZones = ['ct_rot_west_ramp',A,'outside_yard_east','ct_rot_heaven','outside_garage'];
      map.spawns.OPS = defenderZones.map((id,i) => ({...point(id),yaw:i === 0 ? Math.PI : 0}));
      map.spawns.MRC = [goals.B, ...staging(goals.B)].slice(0,5);
    } else {
      // B is the only valid plant volume during the vent mission. Preserve both
      // labelled overview markers for the shared presentation.
      map.sites = {B:layout.sites.B};
    }
    map.onLive = match => {
      const bomb = match.state.objective;
      if (retake) {
        const position = {...goals.B};
        Object.assign(bomb,{carrier:null, planted:true, site:'B', position,
          placement:{position,surface:'floor',stance:'standing',yaw:0}});
        match.state.phase = 'planted';
        match.state.remaining = bomb.fuse;
        const player = match.getPlayer('human');
        if (player) player.hasDefusalKit = true;
        match.emit('planted',{position,site:'B'});
      } else {
        bomb.carrier = match.getPlayer('human')?.id || bomb.carrier;
      }
    };
  }
  return map;
}

function installIsotopeRounds(G, config) {
  const mission = globalThis.__CHOKEPOINT_MAP?.group === 'solo';
  return installDefusalRounds(G, mission ? {...config,mp_maxrounds:1,mp_halftime:0,mp_startmoney:3200} : config,
    'Isotope', createIsotopeRoundMap);
}

export { installIsotopeRounds };
