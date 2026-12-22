import { createDefusalLocations, installDefusalRounds } from '../../../engine/defusal.js';
import { installMatchRounds } from '../../../engine/match.js';
import { createRescueBotObjectives } from '../../../engine/bots/rescue.js';

// Resolve the surface under the actor, not the uppermost deck at that X/Z.
function createTarmacFootfalls(G) {
  const probe=new G.THREE.Vector3(),down=new G.THREE.Vector3(0,-1,0);
  const surfaces={
    tarmac_asphalt:{audioMaterial:'asphalt',range:18},
    tarmac_concrete:{audioMaterial:'concrete',range:19},
    terminal_terrazzo_reverb:{audioMaterial:'stone',range:24,eqProfile:'stone_vault'},
    hollow_jetway_steel:{audioMaterial:'metal',range:28},
    aircraft_aluminum_floor:{audioMaterial:'metal',range:26},
    baggage_tunnel_concrete_reverb:{audioMaterial:'concrete',range:27,eqProfile:'stone_vault'},
  };
  return (event,emit)=>{
    if(event.type!=='step')return emit(event);
    if(event.walking)return;
    const {x,y,z}=event.position;
    const sound=surfaces[G.physics.raycast(probe.set(x,y+.18,z),down,.65)?.surface];
    return emit(sound?{...event,...sound,range:sound.range/(event.loudness||1)}:event);
  };
}

function createTarmacRoundMap(G,mode) {
  const {layout,crates}=G.level,{floor,staging}=createDefusalLocations(G,'Tarmac');
  const spawns={},buyZones={};
  for(const team of ['OPS','MRC']){
    // In rescue the Spec Ops team arrives and extracts at the curb.
    const side=mode==='hostage'?(team==='OPS'?'MRC':'OPS'):team;
    spawns[team]=layout.spawns[side].map(p=>({...floor(...p),yaw:side==='OPS'?Math.PI:0}));
    buyZones[team]=layout.buyZones[side];
  }
  const map={spawns,buyZones,playFootfall:createTarmacFootfalls(G)};
  const guards=layout.posts.map(p=>floor(...p));
  if(mode==='hostage')return {...map,
    hostages:layout.hostages.map(p=>floor(...p)),guardPositions:guards,
    rescueGoal:floor(...layout.rescueGoal),rescueZones:layout.rescueZones};

  const curb='spawn_mercs_curbside',west='west_concourse_corridor',lounge='site_a_departure_lounge';
  const baggage='mid_baggage_conveyor_tunnel',bridge='mid_glass_jetway';
  const east='east_baggage_sortation',cargo='site_b_cargo_tarmac';
  const at=id=>floor(...layout.anchors[id]);
  function gate(id){
    const portal=layout.gates.find(p=>p.id===id);
    return floor(...portal.q(portal.center));
  }
  function route(...zones){
    const path=[];
    for(let i=1;i<zones.length;i++){
      const from=zones[i-1],to=zones[i];
      const link=layout.connections.find(e=>e.from===from&&e.to===to||e.from===to&&e.to===from);
      if(!link)throw Error('Missing Tarmac passage '+from+' → '+to);
      const via=link.from===from?link.via:[...link.via].reverse();
      for(const [x,y,z] of via)path.push({x,y,z});
      path.push(at(to));
    }
    return path;
  }
  const cargoGate=gate('cargo');
  const lanes={
    west:route(curb,west,lounge),
    short:route(curb,baggage,bridge,lounge),
    tunnels:route(curb,baggage,east,cargo),
    // Turn toward the apron on the upper landing. The sortation anchor is
    // downstairs, on the other squad's approach from the conveyor tunnel.
    service:[...route(curb,baggage,bridge),gate('east'),floor(81,0,47),cargoGate,at(cargo)],
  };
  // The service and conveyor routes meet just inside the cargo gate.
  const views=[gate('a-long'),gate('a-short'),gate('central'),cargoGate,cargoGate];
  const posts=guards.map((position,i)=>({position,lookAt:views[i]}));
  const variant=globalThis.__CHOKEPOINT_MAP?.variant;
  const hold=variant==='tarmac_jetway_hold',breach=variant==='tarmac_conveyor_breach';
  const near=(a,b)=>Math.abs(a.y-b.y)<.9&&Math.hypot(a.x-b.x,a.z-b.z)<1.25;
  const siteGoals={A:floor(...layout.siteGoals.A),B:floor(...layout.siteGoals.B)};
  Object.assign(map,{sites:layout.sites,siteGoals,crates,staging,
    sitePositions:{A:[guards[0],guards[1],views[0]],B:[guards[3],guards[4],views[3]]},
    createOpening({match,site,seed,round}){
      const orders=new Map(),offset=(seed+round-1)>>>0;
      const split=site==='A'?['west','west','west','short','short']:
        hold||breach||offset%2?['tunnels','tunnels','service','service','service']:Array(5).fill('tunnels');
      for(const team of ['OPS','MRC']){
        const squad=match.state.players.filter(p=>p.team===team);
        squad.forEach((p,i)=>{
          // Count the human in the split. Solo starts reserve the bridge or
          // baggage role, with the two lounge guards freed for B support.
          const slot=hold&&team==='OPS'?[2,0,1,3,4][i]:breach&&team==='MRC'?i:(i+offset)%squad.length;
          if(team==='OPS'&&(hold||breach)&&slot<2)return;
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
        return {role:'tarmac-'+order.lane,position,mustAdvance:carrying};
      };
    },
  });
  if(hold||breach){
    map.missionTeam=hold?'OPS':'MRC';
    map.targetSite='B';
    map.sites={B:layout.sites.B};
    map.siteGoals={B:siteGoals.B};
    if(hold){
      const {position:p,lookAt}=posts[2];
      spawns.OPS[0]={...p,yaw:Math.atan2(p.x-lookAt.x,p.z-lookAt.z)};
      buyZones.OPS=[...buyZones.OPS,{min:{x:p.x-1.5,y:p.y-.15,z:p.z-1.5},max:{x:p.x+1.5,y:p.y+2,z:p.z+1.5}}];
    }else map.onLive=match=>{match.state.objective.carrier=match.getPlayer('human').id;};
  }
  return map;
}

function installTarmacDefusalRounds(G,config) {
  const solo=globalThis.__CHOKEPOINT_MAP?.group==='solo';
  return installDefusalRounds(G,solo?{...config,mp_maxrounds:1,mp_halftime:0,mp_startmoney:3200}:config,
    'Tarmac',game=>createTarmacRoundMap(game,'defusal'));
}

function installTarmacHostageRounds(G,config) {
  return installMatchRounds(G,{...config,hostageSpeed:4.9},{mapName:'Tarmac',
    createMap:game=>createTarmacRoundMap(game,'hostage'),createBotObjective:createRescueBotObjectives,
    individualHostageMarkers:true,titlePremise:'Escort the four hostages from the lounge and cargo apron to the curbside vans.'});
}

export { installTarmacDefusalRounds, installTarmacHostageRounds };
