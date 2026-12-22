import { createDefusalLocations } from '../../../engine/defusal.js';
import { createMarqueeFootfalls } from './marquee-environment.js';
import { installMatchRounds } from '../../../engine/match.js';
import { createRescueBotObjectives } from '../../../engine/bots/rescue.js';

function createMarqueeRoundMap(G, mode) {
  const {layout} = G.level;
  const {floor} = createDefusalLocations(G,'Marquee');
  const scenario = globalThis.__CHOKEPOINT_MAP?.variant;
  const missionTeam = {marquee_encore_escape:'OPS', marquee_box_seat:'MRC'}[scenario];
  const worldPoint = ([x,y,z]) => ({x,y,z});
  const royal='spawn_spec_ops_vip', foyer='grand_foyer', corridor='north_dressing_corridor';
  const dock='backstage_scene_dock', pit='auditorium_floor_pit', stage='proscenium_stage';
  const loft='stage_fly_loft', alpha='extraction_alpha_limo', beta='extraction_beta_vans';
  const spawns={};
  const buyZones={...layout.buyZones};
  for (const side of ['OPS','MRC']) spawns[side] = layout.spawns[side].map(point => ({
    ...floor(...point), yaw:side === 'OPS' ? Math.PI : 0,
  }));
  const flyPost=floor(...layout.anchors[loft]);
  if (scenario==='marquee_box_seat') {
    // The mission opens on the rigging. The rest of the defending squad
    // still deploys from the dressing rooms and covers the two exits.
    spawns.MRC[0]={...flyPost,yaw:Math.PI*.75};
    buyZones.MRC=[...buyZones.MRC,{min:{x:flyPost.x-1,y:flyPost.y-.15,z:flyPost.z-1},
      max:{x:flyPost.x+1,y:flyPost.y+2.1,z:flyPost.z+1}}];
  }
  function path(...zones) {
    const result=[];
    for (let i=1; i<zones.length; i++) {
      const from=zones[i-1], to=zones[i];
      const link=layout.connections.find(edge => edge.from===from && edge.to===to || edge.to===from && edge.from===to);
      if (!link) throw new Error('Missing Marquee connection '+from+' → '+to);
      const via=link.from===from ? link.via : link.via.slice().reverse();
      result.push(...via.map(worldPoint),worldPoint(layout.anchors[to]));
    }
    return result;
  }
  const exits = {};
  for (const [index,key] of ['A','B'].entries()) {
    if (key==='A' && scenario==='marquee_encore_escape') continue;
    exits[key] = {zone:layout.rescueZones[index], goal:floor(...layout.escortGoals[key])};
  }
  const vipSpawn = floor(...layout.vipSpawn);
  const routes = {
    A:path(royal,foyer,alpha), B:path(royal,corridor,dock,beta),
  };
  const posts = [foyer,alpha,stage,dock,beta].map(id => floor(...layout.anchors[id]));
  return {
    spawns, buyZones, missionTeam, scenario, exits, routes, vipSpawn,
    rescueZones:Object.values(exits).map(e => e.zone), rescueGoal:(exits.A || exits.B).goal,
    guardPositions:posts, flyPost, pitPost:floor(...layout.anchors[pit]),
    foyerPost:worldPoint(layout.chokes.foyer_choke), dockPost:worldPoint(layout.chokes.scene_dock_choke),
    hostages:mode==='vip' ? [vipSpawn] : layout.hostages.map(point => floor(...point)),
    playFootfall:createMarqueeFootfalls(G),
    zoneAt(id,point) {
      const zone=layout.zones.find(zone => zone.id===id);
      return point.x>=zone.min[0] && point.x<=zone.max[0] && point.z>=zone.min[1] && point.z<=zone.max[1] &&
        point.y>=zone.minY-.2 && point.y<=zone.maxY;
    },
  };
}

function createMarqueeVipBots({match,map,seed=0,visible}) {
  let objective, exit, waypoint=0, sighting=null, sightingsExpire=0, nextObservation=0;
  const near = (from,to) => Math.abs(from.y-to.y)<.85 && Math.hypot(from.x-to.x,from.z-to.z)<1.1;
  function observeDefenders(vip) {
    const {elapsed} = match.state;
    if (!visible || elapsed < nextObservation) return;
    nextObservation=elapsed+.5;
    // Rotate only on a locally visible approach; defenders receive no live
    // objective position across walls. A visible diversion can draw them too.
    for (const side of ['A','B']) {
      const zone=side==='A'?'grand_foyer':'backstage_scene_dock';
      let subject=null;
      if (map.zoneAt(zone,vip.position)) subject=vip;
      else if (side==='A' && map.scenario==='marquee_encore_escape')
        subject=match.alive('OPS').find(p=>map.zoneAt(zone,p.position));
      if (!subject) continue;
      const seen = match.alive('MRC').some(defender => {
        const dx=subject.position.x-defender.position.x, dz=subject.position.z-defender.position.z;
        return Math.hypot(dx,dz)<32 && dx*Math.sin(defender.yaw||0)+dz*Math.cos(defender.yaw||0)>0 &&
          visible(defender.position,subject.position,defender,subject);
      });
      if (seen) { sighting=side; sightingsExpire=elapsed+8; return; }
    }
  }
  return {objective(bot,ordinal,roster,context) {
    const state=match.state, vip=state.objective.vip;
    if (state.objective!==objective) {
      objective=state.objective; waypoint=0; sighting=null; sightingsExpire=0; nextObservation=0;
      exit=!map.exits.A || (state.round+seed)%2===0 ? 'B' : 'A';
    }
    if (bot.team==='MRC') {
      observeDefenders(vip);
      let post=map.guardPositions[ordinal % map.guardPositions.length];
      if (ordinal===2 && map.scenario==='marquee_box_seat') post=map.pitPost;
      if (state.elapsed<sightingsExpire && (sighting==='A' && ordinal===3 || sighting==='B' && ordinal===1))
        post=map.exits[sighting]?.goal || map.foyerPost;
      return {role:'guard',position:post,lookAt:ordinal<2?map.foyerPost:map.dockPost};
    }
    if (vip.leader===bot.id) {
      if (CZ.distance(bot.position,vip.position)>5)
        return {role:'escort',position:{...bot.position},walking:false};
      const route=map.routes[exit];
      while (waypoint<route.length && near(bot.position,route[waypoint])) waypoint++;
      if (context?.navStatus?.state==='failed' && context.navStatus.target && route[waypoint] &&
          near(context.navStatus.target,route[waypoint])) waypoint++;
      return {role:'escort',position:route[waypoint] || map.exits[exit].goal,walking:false};
    }
    if (map.scenario==='marquee_encore_escape' && state.roundElapsed<22 && ordinal<2)
      return {role:'foyer-diversion',position:ordinal ? map.foyerPost : map.guardPositions[0],walking:false};
    const leader=vip.human ? vip : match.getPlayer(vip.leader);
    const gap=CZ.distance(bot.position,vip.position);
    if (gap<3.1) return {role:'escort-support',position:{...bot.position},lookAt:map.pitPost};
    return {role:'escort-support',position:{...vip.position},walking:gap<5,teammateId:leader?.id};
  }};
}

function installMarqueeVipRounds(G,config) {
  const mission=globalThis.__CHOKEPOINT_MAP?.group==='solo';
  const settings={...config,hostageSpeed:5.38,...(mission && {mp_maxrounds:1,mp_halftime:0,mp_startmoney:3200})};
  return installMatchRounds(G,settings,{
    mode:'vip',mapName:'Marquee',createMap:game=>createMarqueeRoundMap(game,'vip'),
    createBotObjective:createMarqueeVipBots,
    titlePremise:'Escort the VIP to the marquee limousine or the loading dock vans.',
  });
}

function installMarqueeHostageRounds(G,config) {
  return installMatchRounds(G,{...config,hostageSpeed:4.9},{
    mapName:'Marquee',createMap:game=>createMarqueeRoundMap(game,'hostage'),
    createBotObjective:createRescueBotObjectives,individualHostageMarkers:true,
    titlePremise:'Bring the opera staff to the limousine or the loading dock vans.',
  });
}

export { installMarqueeHostageRounds, installMarqueeVipRounds };
