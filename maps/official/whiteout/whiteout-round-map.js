import { createDefusalLocations, createWindHearing, installDefusalRounds } from '../../../engine/defusal.js';

// Read contacts at the actor's feet, including the two levels at the bridge.
function createWhiteoutFootfalls(G) {
  const probe = new G.THREE.Vector3(), down = new G.THREE.Vector3(0,-1,0);
  const contacts = {
    snow: {range:17, audioMaterial:'snow'},
    snow_pine_trail: {range:16, audioMaterial:'snow'},
    wood: {range:26, audioMaterial:'wood'},
    ice: {range:22, audioMaterial:'snow'},
    ice_cave_reverb: {range:28, audioMaterial:'snow', eqProfile:'stone_vault'},
  };
  return (event, emit) => {
    if (event.type !== 'step') return emit(event);
    const {x,y,z} = event.position;
    const surface = G.physics.raycast(probe.set(x,y+.18,z),down,.65)?.surface;
    const contact = contacts[surface];
    if (!contact) return emit(event);
    const range = contact.range / (event.loudness || 1);
    emit({...event,...contact,range});
    if (surface === 'ice' || surface === 'ice_cave_reverb')
      emit({...event,type:'ice_crackle',gain:.24,range:contact.range,eqProfile:contact.eqProfile,hearing:null});
  };
}

function createWhiteoutRoundMap(G) {
  const {layout,crates} = G.level;
  const {floor,staging} = createDefusalLocations(G,'Whiteout');
  const A='site_a_crash', B='site_b_village', valley='spawn_mercs_valley';
  const bridge='mid_suspension_bridge', ravine='mid_frozen_ravine', caves='east_ice_caves';
  const at = id => floor(...layout.anchors[id]);
  const choke = id => floor(...layout.chokes[id]);
  const spawns = Object.fromEntries(Object.entries(layout.spawns).map(([team,starts]) => [
    team,starts.map(p => ({...floor(...p),yaw:team === 'OPS' ? Math.PI : 0})),
  ]));
  const siteGoals = {A:at(A),B:at(B)};
  const mid=at(bridge), trail=choke('pine_ridge_bend'), exit=choke('village_cave_exit');
  const east=choke('east_cliff_bend');
  function lane(...zones) {
    const points=[];
    for (let i=1; i<zones.length; i++) {
      const from=zones[i-1],to=zones[i];
      const edge=layout.connections.find(e => e.from===from && e.to===to || e.from===to && e.to===from);
      const via=edge.from===from ? edge.via : [...edge.via].reverse();
      for (const p of via) points.push({x:p[0],y:p[1],z:p[2]});
      points.push(at(to));
    }
    return points;
  }
  const routes={
    forest:lane(valley,'west_forest_trail',A),
    west:lane(valley,ravine,'ravine_west_switchback',bridge,A),
    caves:lane(valley,caves,B),
    east:lane(valley,ravine,'ravine_east_switchback',B),
  };
  const posts=[
    {position:siteGoals.A,lookAt:trail}, {position:at('north_ridge_connector'),lookAt:siteGoals.A},
    {position:mid,lookAt:at(ravine)}, {position:siteGoals.B,lookAt:exit}, {position:exit,lookAt:east},
  ];
  const mission=globalThis.__CHOKEPOINT_MAP?.variant;
  const blackbox=mission==='whiteout_blackbox', breach=mission==='whiteout_ice_breach';
  const map={
    spawns,sites:layout.sites,buyZones:layout.buyZones,crates,siteGoals,staging,
    sitePositions:{A:[siteGoals.A,posts[1].position,trail],B:[siteGoals.B,exit,east]},
    playFootfall:createWhiteoutFootfalls(G),
    ...(G.level.windAcousticsAt && createWindHearing(G)),
    createOpening({match,site,seed,round}) {
      const rotation=(seed+round-1)>>>0;
      const lanes=site==='A' ? ['forest','forest','forest','west','west'] :
        breach || rotation%2 ? ['caves','caves','caves','east','east'] : Array(5).fill('caves');
      const orders=new Map();
      for (const team of ['OPS','MRC']) {
        const roster=match.state.players.filter(p=>p.team===team);
        // Allocate the human a slot as well, preserving the split in solo play.
        const slots=team==='OPS' && blackbox ? [2,0,1,3,4] : [0,1,2,3,4];
        const lead=blackbox && team==='OPS' || breach && team==='MRC' ? 0 : rotation%roster.length;
        const ordered=[...roster].sort((a,b)=>Number(!!b.human)-Number(!!a.human));
        ordered.forEach((player,i)=>{
          const slot=slots[(i+lead)%slots.length];
          orders.set(player.id,team==='OPS' ? {post:posts[slot]} : {lane:lanes[slot],next:0});
        });
      }
      const near=(a,b)=>Math.abs(a.y-b.y)<.9 && Math.hypot(a.x-b.x,a.z-b.z)<1.3;
      return (bot,context)=>{
        const state=match.state, bomb=state.objective;
        if (bomb.planted || bomb.droppedAt!=null || bomb.actor || state.remaining<15 ||
            match.config.mp_roundtime*60-state.remaining>40) return null;
        const order=orders.get(bot.id);
        if (!order) return null;
        if (order.post) return {role:'site-defense',...order.post};
        if (bomb.carrier===bot.id && match.mode.siteFor(bot)===site) return null;
        const path=routes[order.lane];
        while (order.next<path.length && near(bot.position,path[order.next])) order.next++;
        const position=path[order.next];
        if (!position) return null;
        if (context?.navStatus?.state==='failed' && context.navStatus.target && near(context.navStatus.target,position)) {
          order.next=path.length;
          return null;
        }
        return {role:'whiteout-'+order.lane,position,mustAdvance:bomb.carrier===bot.id};
      };
    },
  };
  if (blackbox) {
    map.missionTeam='OPS';
    const look=at(ravine);
    spawns.OPS[0]={...mid,yaw:Math.atan2(mid.x-look.x,mid.z-look.z)};
    const supply={min:{x:mid.x-1.5,y:mid.y-.15,z:mid.z-1.5},max:{x:mid.x+1.5,y:mid.y+2,z:mid.z+1.5}};
    map.buyZones={...layout.buyZones,OPS:[...layout.buyZones.OPS,supply]};
  }
  if (breach) {
    map.missionTeam='MRC';
    map.targetSite='B';
    map.sites={B:layout.sites.B};
    map.siteGoals={B:siteGoals.B};
    map.onLive=match=>{match.state.objective.carrier=match.getPlayer('human').id;};
  }
  return map;
}

function installWhiteoutRounds(G,config) {
  const single=globalThis.__CHOKEPOINT_MAP?.group==='solo';
  return installDefusalRounds(G,single ? {...config,mp_maxrounds:1,mp_halftime:0,mp_startmoney:3200} : config,
    'Whiteout',createWhiteoutRoundMap);
}

export { installWhiteoutRounds };
