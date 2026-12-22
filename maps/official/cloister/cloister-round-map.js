import { createDefusalLocations, installDefusalRounds } from '../../../engine/defusal.js';
import { installMatchRounds } from '../../../engine/match.js';
import { createRescueBotObjectives } from '../../../engine/bots/rescue.js';

function createCloisterRoundMap(G,mode) {
  const {layout,crates}=G.level,{floor,staging}=createDefusalLocations(G,'Cloister');
  const S='spawn_mercs_gatehouse',A='site_a_bell_tower',B='site_b_wine_cellar';
  const W='west_coastal_lane',K='cloister_steps_short',M='mid_pillared_cloister',R='mid_rainwater_cistern';
  const C='north_abbey_connector',E='east_cellar_tunnel';
  const anchor=id=>floor(...layout.anchors[id]),spawns={},buyZones={};
  for(const team of ['OPS','MRC']){
    const side=mode==='defusal'?team:team==='OPS'?'MRC':'OPS';
    spawns[team]=layout.spawns[side].map(p=>({...floor(...p),yaw:side==='OPS'?Math.PI:0}));
    buyZones[team]=layout.buyZones[side];
  }
  const origin=new G.THREE.Vector3(),down=new G.THREE.Vector3(0,-1,0);
  const contacts={cobblestone:['stone',20],gravel:['gravel',20],stone:['stone',22],
    cistern_stone_reverb:['stone',26,'stone_vault'],cellar_stone_reverb:['stone',28,'stone_vault']};
  function playFootfall(event,emit){
    if(event.type!=='step')return emit(event);
    const {x,y,z}=event.position;
    const material=G.physics.raycast(origin.set(x,y+.18,z),down,.75)?.surface;
    const contact=contacts[material];
    return emit(contact?{...event,audioMaterial:contact[0],range:contact[1]/(event.loudness||1),eqProfile:contact[2]}:event);
  }
  if(mode==='hostage')return {spawns,buyZones,playFootfall,hostages:layout.hostages.map(p=>floor(...p)),
    rescueZones:layout.rescueZones,rescueGoal:floor(...layout.rescueGoal),
    guardPositions:[anchor(A),anchor(K),anchor(M),anchor(B),anchor(C)]};

  function route(...zones){
    const points=[];
    for(let i=1;i<zones.length;i++){
      const a=zones[i-1],b=zones[i],edge=layout.connections.find(e=>e.from===a&&e.to===b||e.from===b&&e.to===a);
      for(const [x,y,z] of edge.from===a?edge.via:[...edge.via].reverse())points.push({x,y,z});
      points.push(anchor(b));
    }
    return points;
  }
  const siteGoals={A:anchor(A),B:anchor(B)};
  const lanes={coast:route(S,W,A),steps:route(S,R,M,K,A),vault:route(S,E,B),cross:route(S,R,M,C,B)};
  const post=(position,lookAt)=>({position,lookAt});
  const posts=[post(floor(23.1,3.5,31.5),anchor(W)),post(floor(22.5,3.5,24.9),anchor(K)),
    post(floor(48.6,.5,43),anchor(R)),post(floor(89.7,0,25.6),anchor(E)),post(floor(79.4,0,20),anchor(C))];
  const variant=globalThis.__CHOKEPOINT_MAP?.variant;
  const hold=variant==='cloister_vintage_hold',breach=variant==='cloister_abbey_split';
  const near=(a,b)=>Math.abs(a.y-b.y)<.85&&Math.hypot(a.x-b.x,a.z-b.z)<1.25;
  const map={spawns,buyZones,crates,sites:layout.sites,siteGoals,staging,playFootfall,
    sitePositions:{A:[siteGoals.A,anchor(K),anchor(W)],B:[siteGoals.B,anchor(C),floor(...layout.chokes.exit)]},
    createOpening({match,site,round,seed}){
      const offset=(seed+round-1)>>>0,orders=new Map();
      const lanesAt=site==='A'?['coast','coast','coast','steps','steps']:
        offset%2?['cross','cross','cross','vault','vault']:Array(5).fill('vault');
      for(const team of ['OPS','MRC']){
        const roster=match.state.players.filter(p=>p.team===team);
        roster.forEach((p,i)=>{
          const slot=hold&&team==='OPS'?[2,0,1,3,4][i]:breach&&team==='MRC'?i:(i+offset)%roster.length;
          orders.set(p.id,team==='OPS'?{post:posts[slot]}:{lane:lanesAt[slot],next:0});
        });
      }
      return (bot,context)=>{
        const bomb=match.state.objective,order=orders.get(bot.id);
        if(!order||bomb.actor||bomb.planted||bomb.droppedAt!=null||match.state.roundElapsed>37||match.state.remaining<16)return null;
        if(order.post)return {role:'site-defense',...order.post};
        if(bomb.carrier===bot.id&&match.mode.siteFor(bot)===site)return null;
        const path=lanes[order.lane];
        while(order.next<path.length&&near(bot.position,path[order.next]))order.next++;
        const position=path[order.next],status=context?.navStatus;
        if(!position)return null;
        if(status?.state==='failed'&&status.target&&near(status.target,position)){order.next=path.length;return null;}
        return {role:'cloister-'+order.lane,position,mustAdvance:bomb.carrier===bot.id};
      };
    }};
  if(hold){
    const {position:p,lookAt}=posts[2];
    map.missionTeam='OPS';map.targetSite='B';
    spawns.OPS[0]={...p,yaw:Math.atan2(p.x-lookAt.x,p.z-lookAt.z)};
    buyZones.OPS=[...buyZones.OPS,{min:{x:p.x-2,y:p.y-.12,z:p.z-2},max:{x:p.x+2,y:p.y+2.3,z:p.z+2}}];
  }
  if(breach){
    map.missionTeam='MRC';map.targetSite='A';map.sites={A:layout.sites.A};map.siteGoals={A:siteGoals.A};
    map.onLive=match=>{match.state.objective.carrier=match.getPlayer('human').id;};
  }
  return map;
}
function installCloisterDefusalRounds(G,config) {
  const solo=globalThis.__CHOKEPOINT_MAP?.group==='solo';
  return installDefusalRounds(G,solo?{...config,mp_maxrounds:1,mp_halftime:0,mp_startmoney:3200}:config,
    'Cloister',game=>createCloisterRoundMap(game,'defusal'));
}
function installCloisterHostageRounds(G,config) {
  return installMatchRounds(G,{...config,hostageSpeed:4.9},{mapName:'Cloister',
    createMap:game=>createCloisterRoundMap(game,'hostage'),createBotObjective:createRescueBotObjectives,
    individualHostageMarkers:true,titlePremise:'Escort the abbey captives from the bell tower and wine cellar to the village gate.'});
}

export { installCloisterDefusalRounds, installCloisterHostageRounds };
