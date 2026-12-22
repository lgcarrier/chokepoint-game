import { createDefusalLocations, installDefusalRounds } from '../../../engine/defusal.js';
import { installMatchRounds } from '../../../engine/match.js';
import { createRescueBotObjectives } from '../../../engine/bots/rescue.js';

// Resolve contact directly below each actor, including overlapped levels in Mid.
function createKowloonFootfalls(G) {
  const probe=new G.THREE.Vector3(),down=new G.THREE.Vector3(0,-1,0);
  const profiles={
    wet_asphalt:{audioMaterial:'asphalt',range:18},
    wet_concrete:{audioMaterial:'concrete',range:19},
    hollow_steel_catwalk:{audioMaterial:'metal',range:28},
    subway_tile_reverb:{audioMaterial:'stone',range:27,eqProfile:'stone_vault'},
    wet_market_tile_reverb:{audioMaterial:'stone',range:25,eqProfile:'stone_vault'},
  };
  return (event,emit)=>{
    if(event.type!=='step')return emit(event);
    if(event.walking)return;
    const {x,y,z}=event.position;
    const sound=profiles[G.physics.raycast(probe.set(x,y+.18,z),down,.65)?.surface];
    return emit(sound?{...event,...sound,range:sound.range/(event.loudness||1)}:event);
  };
}

function createKowloonRoundMap(G,mode) {
  const {layout,crates}=G.level,{floor,staging}=createDefusalLocations(G,'Kowloon');
  const north='spawn_spec_ops_transit_plaza',south='spawn_mercs_intersection';
  const terrace='site_a_market_terrace',hall='site_b_wet_market_hall',west='west_tenement_street';
  const bridge='mid_overhead_catwalk',mid='mid_neon_market_alley',subway='mid_subway_concourse';
  const alley='north_plaza_connector_east',east='east_neon_back_alley';
  const at=id=>floor(...layout.anchors[id]);
  const spawns={},buyZones={};
  for(const team of ['OPS','MRC']){
    // The rescue team starts and extracts at the southern intersection.
    const side=mode==='hostage'?(team==='OPS'?'MRC':'OPS'):team;
    spawns[team]=layout.spawns[side].map(p=>({...floor(...p),yaw:side==='OPS'?Math.PI:0}));
    buyZones[team]=layout.buyZones[side];
  }
  const map={spawns,buyZones,playFootfall:createKowloonFootfalls(G)};
  if(mode==='hostage')return {...map,
    hostages:layout.hostages.map(p=>floor(...p)),guardPositions:layout.posts.map(p=>floor(...p)),
    rescueGoal:floor(...layout.rescueGoal),rescueZones:layout.rescueZones};

  function route(...ids){
    const path=[];
    for(let i=1;i<ids.length;i++){
      const a=ids[i-1],b=ids[i];
      const link=layout.connections.find(e=>e.from===a&&e.to===b||e.from===b&&e.to===a);
      if(!link)throw Error('Missing Kowloon passage '+a+' → '+b);
      const via=link.from===a?link.via:[...link.via].reverse();
      for(const [x,y,z] of via)path.push({x,y,z});
      path.push(at(b));
    }
    return path;
  }
  const paths={
    west:route(south,west,terrace),
    catwalk:route(south,subway,mid,bridge,terrace),
    east:route(south,subway,east,hall),
    loading:route(south,mid,north,alley,hall),
    escalators:route(south,subway,mid,bridge,hall),
  };
  // Watch the stair crests rather than the obscured landings below.
  // The catwalk post looks over the south rail, past the stalls in Mid.
  const views=[floor(19,4.5,44),at(bridge),floor(45,0,65),floor(79,4,44),floor(58,4.2,37)];
  const posts=layout.posts.map((p,i)=>({position:floor(...p),lookAt:views[i]}));
  const variant=globalThis.__CHOKEPOINT_MAP?.variant;
  const watch=variant==='kowloon_catwalk_watch',breach=variant==='kowloon_subway_breach';
  const near=(a,b)=>Math.abs(a.y-b.y)<.9&&Math.hypot(a.x-b.x,a.z-b.z)<1.25;
  const siteGoals={A:floor(...layout.siteGoals.A),B:floor(...layout.siteGoals.B)};
  Object.assign(map,{sites:layout.sites,siteGoals,crates,staging,
    sitePositions:{A:[posts[0].position,posts[1].position,views[0]],
      B:[posts[3].position,posts[4].position,views[3]]},
    createOpening({match,site,seed,round}){
      const orders=new Map(),offset=(seed+round-1)>>>0;
      const split=site==='A'?['west','west','west','catwalk','catwalk']:
        watch||breach?['east','east','escalators','escalators','escalators']:
        offset%2?['loading','loading','loading','east','east']:Array(5).fill('east');
      for(const team of ['OPS','MRC']){
        const squad=match.state.players.filter(p=>p.team===team);
        squad.forEach((p,i)=>{
          // Count the player's slot in the split. In Midnight Signal the
          // bridge post belongs to the player, leaving two guards per site.
          const slot=watch&&team==='OPS'?[2,0,1,3,4][i]:breach&&team==='MRC'?i:(i+offset)%squad.length;
          orders.set(p.id,team==='OPS'?{post:posts[slot]}:{lane:split[slot],next:0});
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
        const path=paths[order.lane],status=context?.navStatus;
        while(order.next<path.length&&near(bot.position,path[order.next]))order.next++;
        const position=path[order.next];
        if(!position)return null;
        if(status?.state==='failed'&&status.target&&near(status.target,position)){
          order.next=path.length;
          return null;
        }
        return {role:'kowloon-'+order.lane,position,mustAdvance:carrying};
      };
    },
  });
  if(watch||breach){
    map.missionTeam=watch?'OPS':'MRC';
    map.targetSite='B';
    map.sites={B:layout.sites.B};
    map.siteGoals={B:siteGoals.B};
    if(watch){
      const {position:p,lookAt}=posts[2];
      spawns.OPS[0]={...p,yaw:Math.atan2(p.x-lookAt.x,p.z-lookAt.z)};
      buyZones.OPS=[...buyZones.OPS,{min:{x:p.x-1.5,y:p.y-.15,z:p.z-1.5},max:{x:p.x+1.5,y:p.y+2,z:p.z+1.5}}];
    }else map.onLive=match=>{match.state.objective.carrier=match.getPlayer('human').id;};
  }
  return map;
}

function installKowloonDefusalRounds(G,config) {
  const solo=globalThis.__CHOKEPOINT_MAP?.group==='solo';
  return installDefusalRounds(G,solo?{...config,mp_maxrounds:1,mp_halftime:0,mp_startmoney:3200}:config,
    'Kowloon',game=>createKowloonRoundMap(game,'defusal'));
}

function installKowloonHostageRounds(G,config) {
  return installMatchRounds(G,{...config,hostageSpeed:4.9},{mapName:'Kowloon',
    createMap:game=>createKowloonRoundMap(game,'hostage'),createBotObjective:createRescueBotObjectives,
    individualHostageMarkers:true,titlePremise:'Escort the four hostages from the market to the south intersection.'});
}

export { installKowloonDefusalRounds, installKowloonHostageRounds };
