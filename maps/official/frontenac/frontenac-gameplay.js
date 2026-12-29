import { Vector3 } from '../../../vendor/three/three.module.min.js';
import { createDefusalLocations } from '../../../engine/simulation/defusal.js';
import { addBasiliqueCollision } from '../../shared/basilique-layout.js';
import { quebecHostageCast } from '../../shared/quebec-hostages.js';
import { createFrontenacLayout } from './frontenac-layout.js';

export function createFrontenacCollision(physics) {
  const layout = createFrontenacLayout();
  const { crates } = addBasiliqueCollision(physics, layout, 'frontenac-guard');
  return { layout, crates };
}

// The base world solver also tags contacts below the playable geometry.
// Spectators have no local feet, so sample from above the highest walkable floor.
export function createFrontenacGroundSurface(physics, weather, getFeet) {
  const down = new Vector3(0,-1,0), origin = new Vector3();
  return function groundSurfaceAt(x,z) {
    const feet = getFeet?.();
    const y = feet && Math.hypot(x-feet.x,z-feet.z)<1 ? feet.y+.4 : 16;
    const surface = physics.raycast(origin.set(x,y,z),down,30)?.surface || 'stone';
    return surface==='snowy_cobblestone' && weather?.season && weather.season!=='winter' ? 'stone' : surface;
  };
}

// The crypt and the timber promenade share XZ coordinates. Sample under the
// actor's feet so that both the audio mix and bot hearing use the right floor.
function createFrontenacFootfalls({ physics, level }) {
  const probe=new Vector3(),down=new Vector3(0,-1,0);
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
    const hit=physics.raycast(probe.set(x,y+.18,z),down,.65);
    const sound=surfaces[hit?.surface];
    if(!sound)return emit(event);
    // Seasonal samples share the same hearing radius as the original route.
    const weather=level.weather;
    let material=sound.audioMaterial;
    if(material==='snow'&&weather?.season&&weather.season!=='winter')material='stone';
    if(!sound.eqProfile&&weather?.snowAt?.(event.position))material='snow';
    return emit({...event,...sound,audioMaterial:material,range:sound.range/(event.loudness||1)});
  };
}

export function createFrontenacRoundMap({ physics, level }, mode, scenario) {
  const {layout,crates}=level;
  const {floor,staging}=createDefusalLocations({physics},'Frimas');
  const north='spawn_spec_ops_courtyard',south='spawn_mercs_petit_champlain',landing='south_cliff_landing';
  const west='west_breakneck_stairs',east='east_funicular_shaft',mid='mid_dufferin_boardwalk';
  const arch='north_courtyard_west',gallery='north_courtyard_east',crypt='mid_fort_st_louis_crypt';
  const A='site_a_bastion_terrace',B='site_b_grand_ballroom';
  const at=id=>floor(...layout.anchors[id]);
  const spawns={},buyZones={};
  for(const team of ['OPS','MRC']) {
    const side=mode==='hostage'?(team==='OPS'?'MRC':'OPS'):team;
    spawns[team]=layout.spawns[side].map(p=>({...floor(...p),yaw:side==='OPS'?Math.PI:0}));
    buyZones[team]=layout.buyZones[side];
  }
  if(mode==='hostage') {
    // Start the rescuer in the open square facing the arch, clear of the storefront.
    const squad=spawns.OPS;
    [squad[0],squad[2]]=[squad[2],squad[0]];
    squad[0].yaw=Math.atan2(squad[0].x-48,squad[0].z-94);
  }
  const map={spawns,buyZones,playFootfall:createFrontenacFootfalls({physics,level})};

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
  if(mode==='vip'||mode==='hostage') {
    const goal=floor(...layout.vipGoal);
    const {x,y,z}=goal;
    const zone={min:{x:x-3,y:y-.15,z:z-3},max:{x:x+3,y:y+2,z:z+3}};
    const rescue={...map,rescueGoal:goal,rescueZones:[zone]};
    if(mode==='hostage')return {...rescue,id:'frontenac',hostageCast:quebecHostageCast,
      hostageGroups:[[0,2],[1,3]],
      hostages:layout.hostages.map(p=>floor(...p)),guardPositions:[0,3,2,1,4].map(i=>floor(...layout.posts[i]))};
    const vipSpawn=floor(...layout.vipSpawn);
    const routes=[path(north,mid,crypt,landing,south),path(north,arch,A,west,landing,south),
      path(north,gallery,B,east,south)];
    const guardPositions=[west,landing,crypt,east,south].map(at);
    const guardViews=layout.guardViews.map(p=>floor(...p));
    return {...rescue,vipSpawn,hostages:[vipSpawn],routes,guardPositions,guardViews,exits:{S:{goal,zone}}};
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
        // A replacement may already be across the map. Let tactical planning
        // continue from the current position instead of replaying spawn orders.
        if (bot.botTakeoverRound===round) return null;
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
