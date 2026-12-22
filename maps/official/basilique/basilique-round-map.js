import { createDefusalLocations, installDefusalRounds } from '../../../engine/defusal.js';
import { installMatchRounds } from '../../../engine/match.js';

// The wooden stair and crypt overlap. Resolve sound at the actor's feet so a
// listener below hears the right material even when the camera is outdoors.
function createBasiliqueFootfalls(G) {
  const origin=new G.THREE.Vector3(), down=new G.THREE.Vector3(0,-1,0);
  const surfaces={
    concrete:{audioMaterial:'concrete',range:18},
    stone:{audioMaterial:'stone',range:20},
    wood:{audioMaterial:'wood',range:24},
    crypt_stone_reverb:{audioMaterial:'stone',range:27,eqProfile:'stone_vault'},
    cathedral_marble_reverb:{audioMaterial:'stone',range:29,eqProfile:'stone_vault'},
  };
  return function playFootfall(event,emit) {
    if(event.type!=='step')return emit(event);
    if(event.walking)return;
    const {x,y,z}=event.position;
    const hit=G.physics.raycast(origin.set(x,y+.18,z),down,.65);
    const sound=surfaces[hit?.surface];
    if(sound&&!sound.eqProfile&&G.level.weather?.snowAt?.(event.position))
      return emit({...event,audioMaterial:'snow',range:sound.range/(event.loudness||1)});
    return emit(sound ? {...event,...sound,range:sound.range/(event.loudness||1)} : event);
  };
}

function createBasiliqueRoundMap(G,mode) {
  const {layout,crates}=G.level;
  const {floor,staging}=createDefusalLocations(G,'Basilique');
  const north='spawn_spec_ops_sanctuary', south='spawn_mercs_boulevard', plaza='south_lower_esplanade';
  const west='west_colonnade_ascent', east='east_rock_crypt_tunnel', mid='mid_grand_staircase_portico';
  const garden='north_sanctuary_west', gallery='north_sanctuary_east', crypt='mid_crypt_underpass';
  const A='site_a_colonnade_terrace', B='site_b_vaulted_nave';
  const at=id=>floor(...layout.anchors[id]);
  const crossing=id=>{
    const gate=layout.portals.find(p=>p.id===id);
    return floor(...gate.q(gate.center));
  };
  const spawns={};
  for(const team of ['OPS','MRC'])
    spawns[team]=layout.spawns[team].map(p=>({...floor(...p),yaw:team==='OPS'?Math.PI:0}));
  const map={spawns,buyZones:layout.buyZones,playFootfall:createBasiliqueFootfalls(G)};
  function path(...ids) {
    const result=[];
    for(let i=1;i<ids.length;i++) {
      const from=ids[i-1],to=ids[i];
      const link=layout.connections.find(e=>e.from===from&&e.to===to || e.from===to&&e.to===from);
      if(!link)throw Error('Missing Basilique crossing '+from+' → '+to);
      const via=link.from===from?link.via:[...link.via].reverse();
      for(const [x,y,z] of via)result.push({x,y,z});
      result.push(at(to));
    }
    return result;
  }
  if(mode==='vip') {
    const vipSpawn=floor(...layout.vipSpawn),goal=floor(...layout.vipGoal);
    const {x,y,z}=goal;
    const zone={min:{x:x-3,y:y-.15,z:z-3},max:{x:x+3,y:y+2,z:z+3}};
    // Both the companion and playable VIP must reach the vans at the gate.
    const routes=[path(north,mid,plaza,south),path(north,garden,A,west,plaza,south),
      path(north,gallery,B,east,plaza,south)];
    const guardPositions=[at(west),at(plaza),at(crypt),at(east),at(south)];
    const guardViews=[floor(...layout.chokes.west),floor(...layout.posts[2]),at(east),floor(...layout.chokes.exit),at(plaza)];
    return {...map,vipSpawn,hostages:[vipSpawn],routes,guardPositions,guardViews,
      exits:{S:{goal,zone}},rescueGoal:goal,rescueZones:[zone]};
  }

  const lanes={
    colonnade:path(south,plaza,west,A),
    garden:path(south,plaza,crypt,mid,garden,A),
    tunnel:path(south,plaza,east,B),
    narthex:path(south,plaza,mid,gallery,B),
  };
  // Aim at actual thresholds. The approach behind each gate turns behind a
  // pier or a change of grade, so its zone center is often out of sight.
  const sights=[crossing('west-stair'),crossing('a-short'),at(plaza),crossing('nave-south'),crossing('nave-west')];
  const posts=layout.posts.map((p,i)=>({position:floor(...p),lookAt:sights[i]}));
  const scenario=globalThis.__CHOKEPOINT_MAP?.variant;
  const hold=scenario==='basilique_dome_hold', breach=scenario==='basilique_autumn_assault';
  const near=(a,b)=>Math.abs(a.y-b.y)<.9&&Math.hypot(a.x-b.x,a.z-b.z)<1.25;
  const siteGoals={A:floor(...layout.siteGoals.A),B:floor(...layout.siteGoals.B)};
  Object.assign(map,{crates,staging,sites:layout.sites,siteGoals,
    sitePositions:{A:[posts[0].position,posts[1].position,floor(...layout.chokes.west)],
      B:[posts[3].position,posts[4].position,floor(...layout.chokes.exit)]},
    createOpening({match,site,round,seed}) {
      const offset=(seed+round-1)>>>0, orders=new Map();
      const split=site==='A'?['colonnade','colonnade','colonnade','garden','garden']:
        hold||breach||offset%2?['tunnel','tunnel','narthex','narthex','narthex']:Array(5).fill('tunnel');
      for(const team of ['OPS','MRC']) {
        const squad=match.state.players.filter(p=>p.team===team);
        squad.forEach((player,i)=>{
          // Count the human's slot. In the solo missions the human owns Mid
          // or one of the two tunnel seats, independent of the match seed.
          const slot=hold&&team==='OPS'?[2,0,1,3,4][i]:breach&&team==='MRC'?i:(i+offset)%squad.length;
          orders.set(player.id,team==='OPS'?{post:posts[slot]}:{lane:split[slot],next:0});
        });
      }
      return (bot,context)=>{
        const {objective,remaining,roundElapsed}=match.state;
        if(objective.planted||objective.actor||objective.droppedAt!=null||remaining<15||roundElapsed>40)return null;
        const order=orders.get(bot.id);
        if(!order)return null;
        if(order.post)return {role:'site-defense',...order.post};
        const carrying=objective.carrier===bot.id;
        if(carrying&&match.mode.siteFor(bot)===site)return null;
        const route=lanes[order.lane],status=context?.navStatus;
        while(order.next<route.length&&near(bot.position,route[order.next]))order.next++;
        const position=route[order.next];
        if(!position)return null;
        if(status?.state==='failed'&&status.target&&near(status.target,position)) {
          order.next=route.length;
          return null;
        }
        return {role:'basilique-'+order.lane,position,mustAdvance:carrying};
      };
    },
  });
  if(hold||breach) {
    map.missionTeam=hold?'OPS':'MRC';
    map.targetSite='B';
    map.sites={B:layout.sites.B};
    map.siteGoals={B:siteGoals.B};
    if(hold) {
      const {position:p,lookAt}=posts[2];
      spawns.OPS[0]={...p,yaw:Math.atan2(p.x-lookAt.x,p.z-lookAt.z)};
      const forwardBuy={min:{x:p.x-1.5,y:p.y-.15,z:p.z-1.5},max:{x:p.x+1.5,y:p.y+2,z:p.z+1.5}};
      map.buyZones={...layout.buyZones,OPS:[...layout.buyZones.OPS,forwardBuy]};
    } else {
      map.onLive=match=>{match.state.objective.carrier=match.getPlayer('human').id;};
    }
  }
  return map;
}

function createBasiliqueVipBots({match,map,seed=0}) {
  let objective,route,index;
  const near=(a,b)=>Math.abs(a.y-b.y)<.9&&Math.hypot(a.x-b.x,a.z-b.z)<1.15;
  return {objective(bot,ordinal,roster,context) {
    const state=match.state;
    if(state.objective!==objective) {
      objective=state.objective;
      route=map.routes[((state.round+seed-1)>>>0)%map.routes.length];
      index=0;
    }
    if(bot.team==='MRC') {
      const slot=ordinal%map.guardPositions.length;
      return {role:'guard',position:map.guardPositions[slot],lookAt:map.guardViews[slot]};
    }
    const {vip}=objective;
    const gap=CZ.distance(bot.position,vip.position);
    if(vip.leader===bot.id) {
      if(gap>5)return {role:'escort',position:{...bot.position}};
      while(index<route.length&&near(bot.position,route[index]))index++;
      const status=context?.navStatus;
      if(route[index]&&status?.state==='failed'&&status.target&&near(status.target,route[index]))index++;
      return {role:'escort',position:route[index]||map.rescueGoal,walking:false};
    }
    const leader=vip.human?vip:match.getPlayer(vip.leader);
    if(gap<3.1)return {role:'escort-support',position:{...bot.position},lookAt:map.rescueGoal};
    return {role:'escort-support',position:{...vip.position},walking:gap<5,teammateId:leader?.id};
  }};
}

function installBasiliqueDefusalRounds(G,config) {
  const solo=globalThis.__CHOKEPOINT_MAP?.group==='solo';
  return installDefusalRounds(G,solo?{...config,mp_maxrounds:1,mp_halftime:0,mp_startmoney:3200}:config,
    'Basilique',game=>createBasiliqueRoundMap(game,'defusal'));
}

function installBasiliqueVipRounds(G,config) {
  return installMatchRounds(G,{...config,hostageSpeed:5.38},{
    mode:'vip',mapName:'Basilique',createMap:game=>createBasiliqueRoundMap(game,'vip'),
    createBotObjective:createBasiliqueVipBots,
    titlePremise:'Escort the VIP from the sanctuary to the vans on the boulevard.',
  });
}

export { installBasiliqueDefusalRounds, installBasiliqueVipRounds };
