import { createDefusalLocations, createWindHearing, installDefusalRounds } from '../../../engine/defusal.js';
import { createChasmContactAudio } from './chasm-audio.js';

function createChasmRoundMap(G) {
  const {layout, crates} = G.level;
  const {floor, staging} = createDefusalLocations(G, 'Chasm');
  const point = coordinates => floor(...coordinates);
  const anchor = name => point(layout.anchors[name]);
  const choke = name => point(layout.chokes[name]);
  const spawns = {};
  for (const team of ['OPS', 'MRC']) {
    spawns[team] = layout.spawns[team].map(coordinates => ({
      ...point(coordinates), yaw: team === 'OPS' ? Math.PI : 0,
    }));
  }
  const siteGoals = {A:anchor('site_a_stupa'), B:anchor('site_b_sanctuary')};
  const terrace = anchor('site_a_terrace');
  const gallery = anchor('site_b_gallery');
  const mid = choke('bridge_center_mid');
  const doors = choke('double_doors_a');
  const cloister = choke('cloister_exit_a');
  const ascent = choke('gorge_to_b_ascent');
  function route(names) {
    const points = [];
    for (let i = 1; i < names.length; i++) {
      const link = layout.connections.find(edge => edge.from === names[i-1] && edge.to === names[i]);
      for (const coordinates of link.via) points.push(point(coordinates));
      if (i < names.length-1) points.push(anchor(names[i]));
    }
    return points;
  }
  const routes = {
    doors: route(['spawn_t','west_approach_doors','site_a_stupa']),
    cloister: route(['spawn_t','mid_bridge','mid_cloister','site_a_stupa']),
    sanctuary: route(['spawn_t','mid_bridge','b_pillar_ramp','site_b_sanctuary']),
    gorge: route(['spawn_t','mid_frozen_gorge','b_glacial_ascent','site_b_sanctuary']),
  };
  const posts = [
    {position:terrace, lookAt:doors}, {position:siteGoals.A, lookAt:cloister},
    {position:mid, lookAt:routes.sanctuary[1]},
    {position:siteGoals.B, lookAt:ascent}, {position:gallery, lookAt:anchor('b_pillar_ramp')},
  ];
  const {onIce, playFootfall} = createChasmContactAudio(G);
  const map = {
    spawns, buyZones:layout.buyZones, sites:layout.sites, siteGoals, staging, crates, playFootfall,
    ...createWindHearing(G),
    sitePositions:{A:[siteGoals.A, terrace, cloister], B:[siteGoals.B, gallery, ascent]},
  };
  map.createOpening = options => createChasmOpening(options, routes, posts, onIce);
  return map;
}

function createChasmOpening({match, site, seed, round}, routes, posts, onIce) {
  const orders = new Map();
  // Count the local player in the five slots without issuing them bot orders.
  // Keep an operator's route when a teammate is lost.
  for (const team of ['OPS', 'MRC']) {
    const players = match.state.players.filter(p => p.team === team);
    const offset = ((seed + round - 1) >>> 0) % players.length;
    players.forEach((player, index) => {
      const slot = (index + offset) % players.length;
      if (team === 'OPS') {
        orders.set(player.id, {post:posts[slot]});
      } else {
        const lane = site === 'A' ? (slot < 3 ? 'doors' : 'cloister') :
          (slot < 3 ? 'sanctuary' : 'gorge');
        orders.set(player.id, {lane, points:routes[lane], next:0});
      }
    });
  }
  return (bot, context) => {
    const state = match.state;
    const bomb = state.objective;
    if (bomb.planted || bomb.droppedAt != null || bomb.actor || state.remaining < 15 ||
        match.config.mp_roundtime * 60 - state.remaining > 30) return null;
    const order = orders.get(bot.id);
    if (!order) return null;
    if (order.post) return {role:'site-defense', ...order.post};
    if (bomb.carrier === bot.id && match.mode.siteFor(bot) === site) return null;
    const close = (a, b) => Math.abs(a.y-b.y) < .8 && Math.hypot(a.x-b.x, a.z-b.z) < 1.35;
    while (order.next < order.points.length && close(bot.position, order.points[order.next])) order.next++;
    const position = order.points[order.next];
    if (!position) return null;
    // Hand a failed leg back to the common objective coordinator, which can
    // recover from a changed route or reassign a dropped bomb.
    const status = context?.navStatus;
    if (status?.state === 'failed' && status.target && close(status.target, position)) {
      order.next = order.points.length;
      return null;
    }
    return {
      role:'chasm-' + order.lane, position,
      walking:order.lane === 'gorge' && (onIce(bot.position) || onIce(position)),
      mustAdvance:bomb.carrier === bot.id,
    };
  };
}

function installChasmRounds(G, config) {
  return installDefusalRounds(G, config, 'Chasm', createChasmRoundMap);
}

export { installChasmRounds };
