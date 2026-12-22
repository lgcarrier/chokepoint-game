import { createDefusalLocations, installDefusalRounds } from '../../../engine/defusal.js';
import { installMatchRounds } from '../../../engine/match.js';
import { createRescueBotObjectives } from '../../../engine/bots/rescue.js';

// A deck may have another one over it. Resolve footfalls at the actor's feet.
function createRig09Footfalls(G){
  const probe=new G.THREE.Vector3(),down=new G.THREE.Vector3(0,-1,0);
  const surfaces={
    wet_steel_pier:{range:21},
    helipad_steel_deck:{range:22},
    heavy_steel_grating:{range:26},
    hollow_steel_grating:{range:28},
    hollow_steel_catwalk:{range:29},
    pipe_gallery_metal_reverb:{range:28,eqProfile:'stone_vault'},
    industrial_hall_steel_reverb:{range:27,eqProfile:'stone_vault'},
  };
  return (event,emit)=>{
    if(event.type!=='step')return emit(event);
    if(event.walking)return;
    const {x,y,z}=event.position;
    const cue=surfaces[G.physics.raycast(probe.set(x,y+.18,z),down,.65)?.surface];
    return emit(cue?{...event,audioMaterial:'metal',...cue,range:cue.range/(event.loudness||1)}:event);
  };
}

function createRig09RoundMap(G,mode){
  const {layout,crates}=G.level,{floor,staging}=createDefusalLocations(G,'Rig 09');
  const spawns={},buyZones={};
  for(const team of ['OPS','MRC']){
    // In rescue the team arrives by boat and escorts the crew back to the dock.
    const side=mode==='hostage'?(team==='OPS'?'MRC':'OPS'):team;
    spawns[team]=layout.spawns[side].map(p=>({...floor(...p),yaw:side==='OPS'?Math.PI:0}));
    buyZones[team]=layout.buyZones[side];
  }
  const map={spawns,buyZones,playFootfall:createRig09Footfalls(G)};
  const guards=layout.posts.map(p=>floor(...p));
  if(mode==='hostage')return {...map,
    hostages:layout.hostages.map(p=>floor(...p)),guardPositions:guards,
    rescueGoal:floor(...layout.rescueGoal),rescueZones:layout.rescueZones};

  const dock='spawn_mercs_boat_dock',west='west_exterior_rig_stairs',derrick='site_a_derrick_deck';
  const gallery='mid_lower_pipe_gallery',truss='mid_truss_catwalk',east='east_subdeck_stairs',hall='site_b_processing_hall';
  function lane(...zones){
    const path=[];
    for(let i=1;i<zones.length;i++){
      const from=zones[i-1],to=zones[i];
      const link=layout.connections.find(e=>e.from===from&&e.to===to||e.from===to&&e.to===from);
      if(!link)throw Error('Missing Rig 09 connection '+from+' → '+to);
      const via=from===link.from?link.via:[...link.via].reverse();
      for(const [x,y,z] of via)path.push({x,y,z});
      path.push(floor(...layout.anchors[to]));
    }
    return path;
  }
  const lanes={
    west:lane(dock,west,derrick),
    pinch:lane(dock,gallery,truss,derrick),
    manifold:lane(dock,gallery,east,hall),
    bridge:lane(dock,gallery,truss,hall),
  };
  const posts=['drill-stairs','truss','hatch','separator','process'].map((id,i)=>{
    const gate=layout.gates.find(g=>g.id===id);
    return {position:guards[i],lookAt:floor(...gate.q(gate.center))};
  });
  const variant=globalThis.__CHOKEPOINT_MAP?.variant;
  const watch=variant==='rig09_helipad_defense',breach=variant==='rig09_rhib_assault';
  const near=(a,b)=>Math.abs(a.y-b.y)<.9&&Math.hypot(a.x-b.x,a.z-b.z)<1.25;
  const siteGoals={A:floor(...layout.siteGoals.A),B:floor(...layout.siteGoals.B)};
  Object.assign(map,{sites:layout.sites,siteGoals,crates,staging,
    sitePositions:{A:[guards[0],guards[1],posts[0].lookAt],B:[guards[3],guards[4],posts[3].lookAt]},
    createOpening({match,site,seed,round}){
      const orders=new Map(),offset=(seed+round-1)>>>0;
      const split=site==='A'?['west','west','west','pinch','pinch']:
        watch||breach||offset%2?['manifold','manifold','bridge','bridge','bridge']:Array(5).fill('manifold');
      for(const team of ['OPS','MRC']){
        const squad=match.state.players.filter(p=>p.team===team);
        squad.forEach((p,i)=>{
          // The solo player takes the bridge post or leads the east staircase group.
          const slot=watch&&team==='OPS'?[2,0,1,3,4][i]:breach&&team==='MRC'?i:(i+offset)%squad.length;
          // In either solo operation the two A guards take support roles at B.
          if(team==='OPS'&&(watch||breach)&&slot<2)return;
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
        const path=lanes[order.lane],status=context?.navStatus;
        while(order.next<path.length&&near(bot.position,path[order.next]))order.next++;
        const position=path[order.next];
        if(!position)return null;
        if(status?.state==='failed'&&status.target&&near(status.target,position)){
          order.next=path.length;
          return null;
        }
        return {role:'rig09-'+order.lane,position,mustAdvance:carrying};
      };
    },
  });
  if(watch||breach){
    map.missionTeam=watch?'OPS':'MRC';
    map.targetSite='B';
    map.sites={B:layout.sites.B};
    map.siteGoals={B:siteGoals.B};
    if(breach)map.onLive=match=>{match.state.objective.carrier=match.getPlayer('human').id;};
  }
  return map;
}

function installRig09DefusalRounds(G,config){
  const solo=globalThis.__CHOKEPOINT_MAP?.group==='solo';
  return installDefusalRounds(G,solo?{...config,mp_maxrounds:1,mp_halftime:0,mp_startmoney:3200}:config,
    'Rig 09',game=>createRig09RoundMap(game,'defusal'));
}

function installRig09HostageRounds(G,config){
  return installMatchRounds(G,{...config,hostageSpeed:4.9},{mapName:'Rig 09',
    createMap:game=>createRig09RoundMap(game,'hostage'),createBotObjective:createRescueBotObjectives,
    individualHostageMarkers:true,titlePremise:'Escort the four crew members from the derrick and processing hall to the supply dock.'});
}

export { installRig09DefusalRounds, installRig09HostageRounds };
