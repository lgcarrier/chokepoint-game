import { createDefusalLocations, installDefusalRounds } from '../../../engine/defusal.js';
import { installMatchRounds } from '../../../engine/match.js';
import { createRescueBotObjectives } from '../../../engine/bots/rescue.js';

// Both game modes keep the same sea-gate and parapet starts. The bridge and
// cistern overlap in plan, so resolve every footstep on its actual storey.
function createBastionFootfalls(G) {
  const origin=new G.THREE.Vector3(), down=new G.THREE.Vector3(0,-1,0);
  const surface=({x,y,z})=>G.physics.raycast(origin.set(x,y+.18,z),down,.65)?.surface;
  const contacts={
    stone:{audioMaterial:'stone',range:20},
    concrete:{audioMaterial:'concrete',range:19},
    gallery_stone_reverb:{audioMaterial:'stone',range:26,eqProfile:'stone_vault'},
    treasury_stone_reverb:{audioMaterial:'stone',range:27,eqProfile:'stone_vault'},
    metal:{audioMaterial:'metal',range:28},
    water:{audioMaterial:'water',range:28},
  };
  return {
    audibleWalkAt:position=>position.y<0&&surface(position)==='water',
    playFootfall(event,emit) {
      if(event.type!=='step')return emit(event);
      const contact=contacts[surface(event.position)];
      if(!contact)return emit(event);
      const range=event.walking?5:contact.range;
      return emit({...event,...contact,range:range/(event.loudness||1),...(event.walking && {gain:.17})});
    },
  };
}

function createBastionRoundMap(G,mode) {
  const {layout,crates}=G.level, {floor,staging}=createDefusalLocations(G,'Bastion');
  const dock='spawn_mercs_zodiac_dock', west='west_battery_stairs', east='east_cell_galleries';
  const cistern='mid_sunken_cistern', mid='mid_courtyard_catwalk';
  const northwest='north_parapet_west', northeast='north_parapet_east';
  const A='site_a_watchtower_deck', B='site_b_treasury_vault';
  const at=id=>floor(...layout.anchors[id]);
  const spawns={};
  for(const team of ['OPS','MRC'])
    spawns[team]=layout.spawns[team].map(p=>({...floor(...p),yaw:team==='OPS'?Math.PI:0}));
  const map={spawns,buyZones:layout.buyZones,...createBastionFootfalls(G)};
  if(mode==='hostage')return {...map,hostages:layout.hostages.map(p=>floor(...p)),
    rescueGoal:floor(...layout.rescueGoal),rescueZones:layout.rescueZones,
    guardPositions:[at(west),at(cistern),at(east),spawns.MRC[0],spawns.MRC[4]]};

  // Follow each physical doorway in order even if the graph has a shorter
  // approach via a different gallery. Shared AI takes over when the objective
  // changes or a route becomes obstructed.
  function route(...ids) {
    const points=[];
    for(let i=1;i<ids.length;i++){
      const from=ids[i-1],to=ids[i];
      const link=layout.connections.find(e=>e.from===from&&e.to===to || e.from===to&&e.to===from);
      const via=link.from===from?link.via:[...link.via].reverse();
      for(const [x,y,z] of via)points.push({x,y,z});
      points.push(at(to));
    }
    return points;
  }
  const lanes={
    battery:route(dock,west,A), short:route(dock,cistern,mid,northwest,A),
    cells:route(dock,east,B), cross:route(dock,cistern,mid,northeast,B),
  };
  const views=[at(west),at(northwest),at(cistern),at(east),at(northeast)];
  const posts=layout.posts.map((p,i)=>({position:floor(...p),lookAt:views[i]}));
  const variant=globalThis.__CHOKEPOINT_MAP?.variant;
  const hold=variant==='bastion_courtyard_hold', breach=variant==='bastion_zodiac_assault';
  const near=(a,b)=>Math.abs(a.y-b.y)<.9&&Math.hypot(a.x-b.x,a.z-b.z)<1.25;
  const siteGoals={A:floor(...layout.siteGoals.A),B:floor(...layout.siteGoals.B)};
  Object.assign(map,{crates,staging,sites:layout.sites,siteGoals,
    sitePositions:{A:[posts[0].position,posts[1].position,floor(...layout.chokes.west)],
      B:[posts[3].position,posts[4].position,floor(...layout.chokes.exit)]},
    createOpening({match,site,round,seed}) {
      const offset=(seed+round-1)>>>0, orders=new Map();
      const split=site==='A'?['battery','battery','battery','short','short']:
        hold||offset%2?['cross','cross','cross','cells','cells']:Array(5).fill('cells');
      for(const team of ['OPS','MRC']) {
        const squad=match.state.players.filter(p=>p.team===team);
        squad.forEach((p,i)=>{
          const slot=hold&&team==='OPS'?[2,0,1,3,4][i]:breach&&team==='MRC'?i:(i+offset)%squad.length;
          orders.set(p.id,team==='OPS'?{post:posts[slot]}:{lane:split[slot],next:0});
        });
      }
      return (bot,context)=>{
        const {objective,remaining,roundElapsed}=match.state;
        if(objective.planted||objective.actor||objective.droppedAt!=null||remaining<15||roundElapsed>38)return null;
        const order=orders.get(bot.id);
        if(!order)return null;
        if(order.post)return {role:'site-defense',...order.post};
        const carrying=objective.carrier===bot.id;
        if(carrying&&match.mode.siteFor(bot)===site)return null;
        const path=lanes[order.lane], status=context?.navStatus;
        while(order.next<path.length&&near(bot.position,path[order.next]))order.next++;
        const position=path[order.next];
        if(!position)return null;
        if(status?.state==='failed'&&status.target&&near(status.target,position)){
          order.next=path.length;
          return null;
        }
        return {role:'bastion-'+order.lane,position,mustAdvance:carrying};
      };
    },
  });
  if(hold||breach) {
    const site=hold?'B':'A';
    map.missionTeam=hold?'OPS':'MRC';
    map.targetSite=site;
    map.sites={[site]:layout.sites[site]};
    map.siteGoals={[site]:siteGoals[site]};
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

function installBastionDefusalRounds(G,config) {
  const solo=globalThis.__CHOKEPOINT_MAP?.group==='solo';
  return installDefusalRounds(G,solo?{...config,mp_maxrounds:1,mp_halftime:0,mp_startmoney:3200}:config,
    'Bastion',game=>createBastionRoundMap(game,'defusal'));
}

function installBastionHostageRounds(G,config) {
  return installMatchRounds(G,{...config,hostageSpeed:4.9},{mapName:'Bastion',
    createMap:game=>createBastionRoundMap(game,'hostage'),createBotObjective:createRescueBotObjectives,
    individualHostageMarkers:true,titlePremise:'Escort all four hostages from the Zodiac dock to the north parapet.'});
}

export { installBastionDefusalRounds, installBastionHostageRounds };
