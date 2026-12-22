import { createDefusalLocations, installDefusalRounds } from '../../../engine/defusal.js';
import { installMatchRounds } from '../../../engine/match.js';

// The crypt and the timber promenade share XZ coordinates. Sample under the
// actor's feet so that both the audio mix and bot hearing use the right floor.
function createFrontenacFootfalls(G) {
  const probe=new G.THREE.Vector3(),down=new G.THREE.Vector3(0,-1,0);
  const surfaces={
    snowy_cobblestone:{audioMaterial:'snow',range:17},
    stone:{audioMaterial:'stone',range:20},
    hollow_dufferin_boardwalk:{audioMaterial:'wood',range:26},
    archaeological_crypt_reverb:{audioMaterial:'stone',range:28,eqProfile:'stone_vault'},
    funicular_shaft_reverb:{audioMaterial:'stone',range:27,eqProfile:'stone_vault'},
    ballroom_marble_reverb:{audioMaterial:'stone',range:25,eqProfile:'stone_vault'},
  };
  return function playFootfall(event,emit) {
    if(event.type!=='step')return emit(event);
    if(event.walking)return;
    const {x,y,z}=event.position;
    const hit=G.physics.raycast(probe.set(x,y+.18,z),down,.65);
    const sound=surfaces[hit?.surface];
    if(!sound)return emit(event);
    // Seasonal samples share the same hearing radius as the original route.
    const weather=G.level.weather;
    let material=sound.audioMaterial;
    if(material==='snow'&&weather?.season&&weather.season!=='winter')material='stone';
    if(!sound.eqProfile&&weather?.snowAt?.(event.position))material='snow';
    return emit({...event,...sound,audioMaterial:material,range:sound.range/(event.loudness||1)});
  };
}

function createFrontenacRoundMap(G,mode) {
  const {layout,crates}=G.level;
  const {floor,staging}=createDefusalLocations(G,'Frimas');
  const north='spawn_spec_ops_courtyard',south='spawn_mercs_petit_champlain',landing='south_cliff_landing';
  const west='west_breakneck_stairs',east='east_funicular_shaft',mid='mid_dufferin_boardwalk';
  const arch='north_courtyard_west',gallery='north_courtyard_east',crypt='mid_fort_st_louis_crypt';
  const A='site_a_bastion_terrace',B='site_b_grand_ballroom';
  const at=id=>floor(...layout.anchors[id]);
  const spawns={};
  for(const team of ['OPS','MRC'])
    spawns[team]=layout.spawns[team].map(p=>({...floor(...p),yaw:team==='OPS'?Math.PI:0}));
  const map={spawns,buyZones:layout.buyZones,playFootfall:createFrontenacFootfalls(G)};

  // Use actual thresholds in both directions so a return route cannot skip
  // the service tunnel or overshoot the landing under the terrace.
  function path(...ids) {
    const result=[];
    for(let i=1;i<ids.length;i++) {
      const from=ids[i-1],to=ids[i];
      const link=layout.connections.find(e=>e.from===from&&e.to===to || e.from===to&&e.to===from);
      if(!link)throw Error('Missing Frontenac crossing '+from+' → '+to);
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
    const routes=[path(north,mid,crypt,landing,south),path(north,arch,A,west,landing,south),
      path(north,gallery,B,east,south)];
    const guardPositions=[west,landing,crypt,east,south].map(at);
    const guardViews=layout.guardViews.map(p=>floor(...p));
    return {...map,vipSpawn,hostages:[vipSpawn],routes,guardPositions,guardViews,
      exits:{S:{goal,zone}},rescueGoal:goal,rescueZones:[zone]};
  }

  const lanes={
    stairs:path(south,landing,west,A),
    timber:path(south,landing,crypt,mid,A),
    funicular:path(south,east,B),
    boardwalk:path(south,landing,crypt,mid,B),
  };
  const views=['west-stair','a-short','crypt-exit','ballroom-south','ballroom-west'];
  const posts=layout.posts.map((p,i)=>{
    const gate=layout.portals.find(portal=>portal.id===views[i]);
    return {position:floor(...p),lookAt:floor(...gate.q(gate.center))};
  });
  const scenario=globalThis.__CHOKEPOINT_MAP?.variant;
  const hold=scenario==='frontenac_crypt_read',breach=scenario==='frontenac_funicular_breach';
  const near=(a,b)=>Math.abs(a.y-b.y)<.9&&Math.hypot(a.x-b.x,a.z-b.z)<1.25;
  const siteGoals={A:floor(...layout.siteGoals.A),B:floor(...layout.siteGoals.B)};
  Object.assign(map,{crates,staging,sites:layout.sites,siteGoals,
    sitePositions:{A:[posts[0].position,posts[1].position,floor(...layout.chokes.west)],
      B:[posts[3].position,posts[4].position,floor(...layout.chokes.exit)]},
    createOpening({match,site,round,seed}) {
      const offset=(seed+round-1)>>>0,orders=new Map();
      const split=site==='A'?['stairs','stairs','stairs','timber','timber']:
        hold||breach||offset%2?['funicular','funicular','boardwalk','boardwalk','boardwalk']:Array(5).fill('funicular');
      for(const team of ['OPS','MRC']) {
        const squad=match.state.players.filter(p=>p.team===team);
        squad.forEach((player,i)=>{
          // In solo the human takes the Mid post or a funicular slot. The two
          // unused A defenders fall through to normal B-only support orders.
          const slot=hold&&team==='OPS'?[2,0,1,3,4][i]:breach&&team==='MRC'?i:(i+offset)%squad.length;
          if(team==='OPS'&&(hold||breach)&&slot<2)return;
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
        return {role:'frontenac-'+order.lane,position,mustAdvance:carrying};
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

function createFrontenacVipBots({match,map,seed=0}) {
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

function installFrontenacDefusalRounds(G,config) {
  const solo=globalThis.__CHOKEPOINT_MAP?.group==='solo';
  return installDefusalRounds(G,solo?{...config,mp_maxrounds:1,mp_halftime:0,mp_startmoney:3200}:config,
    'Frimas',game=>createFrontenacRoundMap(game,'defusal'));
}

function installFrontenacVipRounds(G,config) {
  return installMatchRounds(G,{...config,hostageSpeed:5.38},{
    mode:'vip',mapName:'Frimas',createMap:game=>createFrontenacRoundMap(game,'vip'),
    createBotObjective:createFrontenacVipBots,
    titlePremise:'Escort the VIP from the courtyard to the vans in Le P’tit Grelot.',
  });
}

export { installFrontenacDefusalRounds, installFrontenacVipRounds };
