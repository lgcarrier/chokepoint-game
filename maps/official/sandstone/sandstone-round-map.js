import { createDefusalLocations, createWindHearing, installDefusalRounds } from '../../../engine/defusal.js';

// Sandstone routes are expressed in the same metres, storeys and doorways as its collision mesh.
function createSandstoneRoundMap(G) {
  const {layout, crates} = G.level;
  const {floor, staging} = createDefusalLocations(G, 'Sandstone');
  const anchor = id => floor(...layout.anchors[id]);
  const south = 'spawn_mercs_south', west = 'south_west_compound', long = 'a_long_approach';
  const short = 'a_ramp_short', A = 'site_a_belvedere', B = 'site_b_courtyard';
  const mid = 'mid_bridge_doors', lower = 'mid_underpass', cross = 'ct_b_connector', tunnel = 'b_tunnel_cutaway';
  const siteGoals = {A:anchor(A), B:anchor(B)};
  const spawns = {};
  for (const [team, starts] of Object.entries(layout.spawns)) {
    spawns[team] = starts.map(coords => ({...floor(...coords), yaw:team === 'OPS' ? Math.PI : 0}));
  }

  function route(...zones) {
    const result = [];
    for (let i = 1; i < zones.length; i++) {
      const from = zones[i-1], to = zones[i];
      const edge = layout.connections.find(e => (e.from === from && e.to === to) || (e.from === to && e.to === from));
      if (!edge) throw new Error('Missing Sandstone passage from ' + from + ' to ' + to);
      const via = edge.from === from ? edge.via : [...edge.via].reverse();
      for (const [x,y,z] of via) result.push({x,y,z});
      result.push(anchor(to));
    }
    return result;
  }

  const underpassEntry = route(south,lower);
  const routes = {
    long:route(south,west,long,A), short:[...underpassEntry,...route(lower,mid,short,A)],
    tunnel:route(south,tunnel,B), cross:[...underpassEntry,...route(lower,mid,cross,B)],
  };
  const post = (at, towards) => ({position:anchor(at),lookAt:anchor(towards)});
  const posts = [post(A,long),post(short,mid),post(mid,lower),post(B,tunnel),post(cross,mid)];
  const scenario = globalThis.__CHOKEPOINT_MAP?.variant;
  const midControl = scenario === 'sandstone_mid_control', breach = scenario === 'sandstone_desert_split';
  const map = {
    spawns, buyZones:layout.buyZones, sites:layout.sites, siteGoals, staging, crates,
    sitePositions:{A:[siteGoals.A,anchor(short),anchor(long)], B:[siteGoals.B,anchor(cross),floor(...layout.chokes.b_tunnel_exit)]},
    playFootfall:createSandstoneFootfalls(G),
    ...(G.level.windAcousticsAt && createWindHearing(G)),
    createOpening({match, site, seed, round}) {
      const offset = (seed + round - 1) >>> 0;
      const lanes = site === 'A' ? ['long','long','long','short','short'] :
        offset % 2 ? ['cross','cross','cross','tunnel','tunnel'] : Array(5).fill('tunnel');
      // The Mid mission puts the human on listening duty above the underpass.
      // Both possible destinations share this entrance before the route forks.
      if (midControl) lanes.fill(site === 'A' ? 'short' : 'cross');
      const orders = new Map();
      for (const team of ['OPS','MRC']) {
        const roster = match.state.players.filter(p => p.team === team);
        roster.forEach((p,i) => {
          // Reserve the human's Mid post or Long A lane in the two solo missions.
          const slot = midControl && team === 'OPS' ? [2,0,1,3,4][i] :
            breach && team === 'MRC' ? i : (i + offset) % roster.length;
          orders.set(p.id,team === 'OPS' ? {post:posts[slot]} : {lane:lanes[slot], next:0});
        });
      }
      const near = (a,b) => Math.abs(a.y-b.y) < .85 && Math.hypot(a.x-b.x,a.z-b.z) < 1.3;
      return (bot, context) => {
        const bomb = match.state.objective;
        if (bomb.planted || bomb.droppedAt != null || bomb.actor || match.state.roundElapsed > 38 ||
            match.state.remaining < 15) return null;
        const order = orders.get(bot.id);
        if (!order) return null;
        if (order.post) return {role:'site-defense', ...order.post};
        if (bomb.carrier === bot.id && match.mode.siteFor(bot) === site) return null;
        const points = routes[order.lane];
        while (order.next < points.length && near(bot.position,points[order.next])) order.next++;
        // In Doorway Discipline the group forms up beneath the bridge. The
        // first twelve live seconds give the defender time to hear and call
        // the crossing before the attackers commit to their selected site.
        const liveSeconds = match.config.mp_roundtime * 60 - match.state.remaining;
        if (midControl && order.next >= underpassEntry.length && liveSeconds < 12)
          return {role:'sandstone-regroup',position:bot.position,lookAt:points[order.next]};
        const position = points[order.next];
        if (!position) return null;
        const status = context?.navStatus;
        if (status?.state === 'failed' && status.target && near(status.target,position)) {
          order.next = points.length;
          return null;
        }
        return {role:'sandstone-'+order.lane, position, mustAdvance:bomb.carrier === bot.id};
      };
    },
  };
  if (midControl) {
    map.missionTeam = 'OPS';
    const p = posts[2].position, look = posts[2].lookAt;
    spawns.OPS[0] = {...p,yaw:Math.atan2(p.x-look.x,p.z-look.z)};
    const forwardBuy = {min:{x:p.x-1.5,y:p.y-.15,z:p.z-1.5},max:{x:p.x+1.5,y:p.y+2,z:p.z+1.5}};
    map.buyZones = {...layout.buyZones, OPS:[...layout.buyZones.OPS,forwardBuy]};
  } else if (breach) {
    map.missionTeam = 'MRC';
    map.targetSite = 'A';
    map.sites = {A:layout.sites.A};
    map.siteGoals = {A:siteGoals.A};
    map.onLive = match => { match.state.objective.carrier = match.getPlayer('human').id; };
  }
  return map;
}

function createSandstoneFootfalls(G) {
  const origin = new G.THREE.Vector3(), down = new G.THREE.Vector3(0,-1,0);
  const contacts = {
    sand:{audioMaterial:'sand',range:18}, stone:{audioMaterial:'stone',range:22},
    packed_sand_reverb:{audioMaterial:'sand',range:25,eqProfile:'stone_vault'},
    stone_tunnel_reverb:{audioMaterial:'stone',range:27,eqProfile:'stone_vault'},
  };
  return (event, emit) => {
    if (event.type !== 'step') return emit(event);
    const {x,y,z} = event.position;
    const surface = G.physics.raycast(origin.set(x,y+.18,z),down,.65)?.surface;
    const contact = contacts[surface];
    return emit(contact ? {...event,...contact,range:contact.range / (event.loudness || 1)} : event);
  };
}

function installSandstoneRounds(G, config) {
  const mission = globalThis.__CHOKEPOINT_MAP?.group === 'solo';
  return installDefusalRounds(G,mission ? {...config,mp_maxrounds:1,mp_halftime:0,mp_startmoney:3200} : config,
    'Sandstone',createSandstoneRoundMap);
}

export { installSandstoneRounds };
