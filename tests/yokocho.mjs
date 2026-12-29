import test from 'node:test';
import { tracePlayerPellet } from '../engine/combat/firearms.js';
import { CP_WEAPON_DATA } from '../engine/combat/arsenal.js';
import assert from 'node:assert/strict';
import { Vector3 } from '../vendor/three/three.module.min.js';
import { worlds } from '../maps/official/worlds.js';
import { addBasiliqueCollision } from '../maps/shared/basilique-layout.js';
import { yokochoLayout } from '../maps/official/yokocho/layout.js';
import { yokochoMap } from '../maps/official/yokocho/gameplay.js';
import { addTrianglePhysics } from '../engine/physics.js';
import { createBoxPhysics } from '../engine/simulation/collision.js';
import { createDefusalPlantSurfaces } from '../engine/simulation/defusal.js';
import { createMatchRoundNav } from '../engine/bots/navigation.js';
import { createHumanMovement } from '../engine/simulation/human-movement.js';
import { observeGameplaySound } from '../engine/simulation/sounds.js';
import { MATCH_ROUND_CONFIG } from '../engine/rules/config.js';
import '../engine/rules/buy.js';
import '../engine/rules/demolition.js';

const layout=yokochoLayout(),physics=addTrianglePhysics(createBoxPhysics(worlds.yokocho),1.8);
const game={physics,level:{layout,...addBasiliqueCollision(physics,layout)}};
const point=([x,y,z])=>({x,y,z}),vec=p=>new Vector3().copy(p);
const up=new Vector3(0,1,0);
// Independently specified traversals through the fourteen doorway pairs
// from the concept. Do not infer expected passages from the bot graph.
const north=[47,0,13],south=[50,0,90],A=[20,.5,27],B=[81,.5,24],mid=[51,0,39];
const sky=[29,4,30.6],west=[21,0,64],east=[76,-3.2,62],lower=[48,-3.2,62],gate=[59,0,26],fire=[34,.5,19];
const front=[[16,0,59],[16,0,52],[20,0,44],[20,.5,38],[20,.5,34],A];
const back=[[34,.5,19],[32,.5,19],[20,.5,19],[18.7,.5,22],A];
const routes={
  'north fire':[north,[38,0,19],fire],
  'fire A':[fire,[34,.5,22],[34,4,30.6],sky,[29,4,20],[10,4,20],[10,.5,33],[10,.5,34],[20,.5,34],A],
  'north mid':[north,[48,0,31],[51,0,33],mid],
  'north gate':[north,[56,0,20],[57.35,0,20],[57.35,0,24],gate],
  'gate B':[gate,[64,0,26],[64,0,20],[68,.5,20],[72,.5,20],[78,.5,22],B],
  'mid gate':[mid,[57,0,37],[58,0,32],gate],
  'mid fire':[mid,[44,0,37],[39,0,35],[39,0,19],fire],
  'south west':[south,[36,0,89],[24,0,87],[24,0,82],[23,0,68],west],
  'west A':[west,...front],
  'south lower':[south,[50,0,84],[50,-3.2,74],lower],
  'lower mid':[lower,[42.5,-3.2,62],[42.5,0,48],[47,0,44],mid],
  'lower east':[lower,[53,-3.2,62],[72,-3.2,62],east],
  'south east':[south,[68,0,90],[76,0,87],[76,0,84],[76,-3.2,74],east],
  'east B':[east,[81,-3.2,57],[81,-3.2,46],[81,.5,36],B]
};
function walk(path,weapon='combat_knife'){
  const actor={weapon,position:point(path[0])},controller=createHumanMovement({physics,players:[]});
  controller.reset(actor);
  let ticks=0,clearance=Infinity;
  for(const [x,y,z] of path.slice(1)){
    const start=ticks;
    while(Math.hypot(actor.position.x-x,actor.position.z-z)>.18){
      const p=actor.position;
      assert.ok(ticks-start<600,'Stuck '+JSON.stringify(p)+' towards '+[x,y,z]);
      actor.yaw=Math.atan2(x-p.x,z-p.z);
      controller.move(actor,{forward:1,right:0,walk:false,crouch:false,jump:false},1/60);
      ticks++;
      const eye=vec(actor.position).addScaledVector(up,.04);
      const roof=physics.raycast(eye,up,12);
      if(roof)clearance=Math.min(clearance,roof.dist+.04);
      assert.ok(clearance>=2.1-1e-5,'Headroom '+clearance+' at '+eye.toArray());
    }
    assert.ok(Math.abs(actor.position.y-y)<.25,'Expected '+[x,y,z]+' reached '+JSON.stringify(actor.position));
  }
  return {seconds:ticks/60,clearance};
}

for(const [name,path] of Object.entries({...routes,'rear threshold':back,
  'beneath bridge':[lower,[47,-3.2,56],[48,-3.2,42],[57.4,-3.2,42],[57.4,0,53],[53,0,54],[51,0,49],mid]})){
  test(name+' both ways at a run',()=>{
    walk(path);walk(path.toReversed());
  });
}
test('The ten reference zones connect on foot and in the layered navigation grid',t=>{
  const ids=['north','south','A','B','west','fire','mid','lower','gate','east'];
  const lookup=new Map(['spawn_spec_ops_shrine_alley','spawn_mercs_taxi_stand','site_a_retro_arcade',
    'site_b_karaoke_hall','west_izakaya_backstreet','north_arcade_stairs','mid_shotengai_arcade',
    'mid_subway_underpass','north_torii_connector','east_karaoke_basement'].map((v,i)=>[v,ids[i]]));
  assert.deepEqual(layout.connections.map(c=>lookup.get(c.from)+' '+lookup.get(c.to)).sort(),Object.keys(routes).sort());
  assert.deepEqual(layout.zones.map(z=>z.id).sort(),[...lookup.keys()].sort());
  const {navNodes,navTiming}=physics.matchDebug.stats();
  t.diagnostic(navNodes+' nodes in '+navTiming.components+' components');
  assert.equal(navTiming.components,1);
  for(const start of [north,south])assert.equal(physics.matchDebug.navigationReport(new Vector3(...start)).reachable,navNodes);
  for(const [x,z,lo,hi] of [[49,46,-3.2,0],[24,19,.5,4],[29,29,.5,4]]){
    for(const y of [lo,hi]){
      assert.ok(Math.abs(physics.groundHeight(x,z,y+.1)-y)<.001);
      assert.ok(Math.abs(physics.matchDebug.nearestNav(x,y,z).y-y)<.01);
    }
    assert.ok(!physics.lineOfSight(new Vector3(x,lo+1.68,z),new Vector3(x,hi+1.68,z)));
  }
});

const defusal=yokochoMap(game,false,'defusal'),rescue=yokochoMap(game,true,'hostage');
const watch=yokochoMap(game,false,'yokocho_rain_sweep'),wrap=yokochoMap(game,false,'yokocho_neon_breach');
const {standingEye,crouchedEye}=CZ.movement;
const matchFor=(map,playerTeam)=>CZ.createMatch({map,playerTeam,config:MATCH_ROUND_CONFIG,
  mode:map===rescue?'hostage':'defusal',seed:18});
function supported(p){
  assert.ok(Math.abs(physics.groundHeight(p.x,p.z,p.y+.1)-p.y)<.001,'Missing floor at '+vec(p).toArray());
  assert.ok(physics.canStand(vec(p),2.1,.32),'Blocked at '+vec(p).toArray());
}

test('All variants have five clear buy positions per side and no opposing spawn sightline',()=>{
  const eyes=p=>[standingEye,crouchedEye].flatMap(h=>[-.3,0,.3].map(dx=>new Vector3(p.x+dx,p.y+h,p.z)));
  for(const map of [defusal,rescue,watch,wrap]){
    const {OPS,MRC}=map.spawns;
    const goals=map===rescue?[...map.hostages,map.rescueGoal]:Object.values(map.siteGoals);
    for(const [team,starts] of Object.entries(map.spawns)){
      assert.equal(starts.length,5);
      for(const [i,p] of starts.entries()){
        supported(p);
        assert.ok(map.buyZones[team].some(zone=>CZ.contains(zone,p)));
        for(const other of starts.slice(i+1))assert.ok(CZ.distance(p,other)>.64);
        for(const goal of goals)assert.ok(physics.nav.findPath(vec(p),vec(goal))?.length);
      }
    }
    for(const a of OPS.flatMap(eyes))for(const b of MRC.flatMap(eyes))
      assert.equal(physics.lineOfSight(a,b),false,'Exposed starts '+a.toArray()+' to '+b.toArray());
    for(const team of map.missionTeam?[map.missionTeam]:['OPS','MRC']){
      const match=matchFor(map,team);
      assert.ok(match.state.players.every(p=>match.canBuy(p.id)));
      assert.equal(match.buy('human','ballistic_vest'),true);
    }
  }
});


test('Rescue reverses the teams. Two pairs have routes to the taxi stand',()=>{
  assert.deepEqual(rescue.spawns.OPS,defusal.spawns.MRC);
  assert.deepEqual(rescue.spawns.MRC,defusal.spawns.OPS);
  assert.equal(rescue.hostages.length,4);
  assert.ok(rescue.rescueZones.some(z=>CZ.contains(z,rescue.rescueGoal)));
  for(const [i,hostage] of rescue.hostages.entries()){
    supported(hostage);
    assert.ok(CZ.contains(defusal.sites[i<2?'A':'B'],hostage));
    assert.ok(physics.nav.findPath(vec(hostage),vec(rescue.rescueGoal))?.length);
  }
});

test('Solo roles start on the bridge and at the intersection with a single site active',()=>{
  for(const [map,team,expected] of [[watch,'OPS',mid],[wrap,'MRC',south]]){
    assert.equal(map.missionTeam,team);
    const site=team==='OPS'?'B':'A';
    assert.equal(map.targetSite,site);
    assert.deepEqual(Object.keys(map.sites),[site]);
    assert.deepEqual(Object.keys(map.siteGoals),[site]);
    const match=matchFor(map,team);
    assert.ok(CZ.distance(match.getPlayer('human').position,point(expected))<.001);
    assert.equal(match.buy('human',team==='OPS'?'defusal_kit':'smoke_grenade'),true);
    match.tick(1/60,{},match.state.freezeRemaining);
    assert.equal(match.state.phase,'live');
    map.onLive?.(match);
    assert.equal(match.state.objective.carrier==='human',team==='MRC');
  }
  assert.ok(!watch.buyZones.OPS.some(z=>CZ.contains(z,point([51,-3.2,42]))));
});

test('Planting and defusing require the correct floor, including under the gallery',()=>{
  const match=matchFor(defusal,'MRC'),surfaces=createDefusalPlantSurfaces(game,defusal);
  for(const [site,pos,underGallery] of [['A',A],['B',B],['A',[25,.5,21.3],true]]){
    const position=point(pos),actor={position,yaw:0},above={position:{...position,y:4},yaw:0};
    supported(position);
    if(underGallery)supported(above.position);
    assert.equal(match.mode.siteFor(actor),site);
    assert.equal(match.mode.siteFor(above),undefined);
    assert.equal(surfaces.select(above,site,'standing'),null);
    for(const stance of ['standing','kneeling']){
      const target=surfaces.select(actor,site,stance);
      assert.equal(target?.surface,'floor');
      assert.ok(surfaces.canMaintainPlant(actor,site,target));
      assert.ok(surfaces.canUsePlantedBomb(actor,target,.8));
      assert.ok(!surfaces.canUsePlantedBomb(above,target,.8));
    }
  }
});

test('Running carries the surface cue and intended radius to bot hearing. Walking is silent',()=>{
  for(const [at,material,radius,eqProfile] of [
    [west,'asphalt',16],[A,'concrete',22,'glass_gallery'],[sky,'concrete',22,'glass_gallery'],
    [[34,2.25,25.5],'metal',27],[lower,'stone',28,'stone_vault'],[east,'concrete',27,'parking_garage'],
    [B,'wood',18,'muffled_wall']
  ]){
    const step={type:'step',position:point(at),loudness:material==='metal'?1.08:1};
    const cue=defusal.playFootfall(step,e=>e);
    assert.equal(cue.audioMaterial,material,at.join());
    assert.equal(cue.eqProfile,eqProfile,at.join());
    const heard=[];
    observeGameplaySound({observeSound:e=>heard.push(e)},'live',cue,step.position);
    assert.equal(heard.length,1,at.join());
    assert.ok(Math.abs(heard[0].radius-radius)<.001,at.join());
    defusal.playFootfall({...step,walking:true},()=>assert.fail('Audible walk at '+at));
  }
});

test('Opening times, in seconds from rest with a knife to the indicated anchor',t=>{
  const link=(...keys)=>keys.flatMap((key,i)=>routes[key].slice(i?1:0));
  const walks={
    opsA:[...routes['north fire'],...back.slice(1)],
    opsB:link('north gate','gate B'),mercsA:link('south west','west A'),mercsB:link('south east','east B'),
    opsMid:routes['north mid'],mercsMid:[south,[50,-3.2,74],[47,-3.2,63],[43.4,-3.2,61.5],[43.4,0,49.3],mid],
    rotation:[...back.toReversed(),[38,0,19],[47,0,19],...link('north gate','gate B').slice(1)],
    flank:[...routes['lower mid'].slice(0,-1),...routes['mid fire'].slice(1),...back.slice(1)],
    mercsApron:link('south lower','lower mid').slice(0,-1),
    westOps:[...routes['north fire'],...back.slice(1),...front.slice(1,-1).toReversed(),[16,0,54]],
    westMercs:[...routes['south west'],[16,0,59],[16,0,54]],
    eastOps:[...link('north gate','gate B'),[81,.5,36],[81,-2.46,44]],
    eastMercs:[...routes['south east'],[81,-3.2,57],[81,-3.2,46],[81,-2.46,44]]
  };
  const times={};
  for(const [name,path] of Object.entries(walks)){
    times[name]=walk(path).seconds;
    t.diagnostic(name+' '+times[name].toFixed(2));
  }
  for(const [name,target] of Object.entries({opsA:5.2,opsB:7.3,mercsA:13.4,mercsB:13.5,opsMid:4.2,
    mercsMid:8,rotation:12.5,flank:12.6,westMercs:9.3})){
    assert.ok(Math.abs(times[name]-target)<=.5,name);
  }
  assert.ok(times.rotation>=11.5);
  const ratio=times.opsA/times.opsB;
  assert.ok(ratio>=.65&&ratio<=.8);
});

// A player can cut inside the tactical waypoints and bypass the site
// centres on the way to the flank chokes. Measure those lines separately.
test('Direct runs around the vending corner, deliveries wall and rear door',t=>{
  const alley=[north,[38.9,0,16.85],[32,.5,19.9],[26,.5,24]];
  const torii=[north,[55.4,0,21.05],[58.45,0,23.96],[61.79,0,24.34],[66.1,0,21.12],[68,.5,21.25]];
  const stair=[81,-2.46,44];
  const direct={
    directA:[...alley,A],directB:[...torii,B],
    directWest:[...alley,[21.5,.5,29.65],[19.4,.5,38],[18.6,0,42],[16,0,54]],
    directEastOps:[...torii,[72,.5,22.1],[78,.5,28],[81,.5,35],stair],
    directEastMercs:[south,[66,0,88.35],[75,0,85],[76,-3.2,74],[78,-3.2,65],[81,-3.2,56],stair],
    directRotation:[A,alley[3],alley[2],[55.5,0,19.9],...torii.slice(2),B]
  };
  for(const [name,path] of Object.entries(direct)){
    const knife=walk(path).seconds,rifle=walk(path,'kestrel_m4').seconds;
    assert.ok(knife<rifle,name);
    t.diagnostic(name+' '+knife.toFixed(2)+' knife, '+rifle.toFixed(2)+' Kestrel M4');
  }
});

// Drive real opening orders individually with the layered bot steering.
// Squad congestion and combat are exercised separately in spectator runs.
for(const [site,seed,expected] of [
  ['A',17,{west:3,mezzanine:2}],['B',18,{east:5}],['B',17,{torii:3,east:2}]
]){
  test('Bot routes to '+site+' via '+Object.keys(expected).join(' and '),()=>{
    const match=matchFor(defusal,'spectator');
    const bots=match.state.players,attackers=bots.filter(p=>p.team==='MRC');
    const start=()=>defusal.createOpening({match,site,seed,round:1});
    for(const carrier of attackers){
      match.state.objective.carrier=carrier.id;
      const order=start(),assignments={};
      for(const bot of attackers){
        const lane=order(bot).role.slice('yokocho-'.length);
        assignments[lane]=(assignments[lane]||0)+1;
        if(bot===carrier)assert.ok(lane!=='mezzanine');
      }
      assert.deepEqual(assignments,expected);
    }
    const order=start(),nav=createMatchRoundNav({...game,THREE:{Vector3}},defusal,{tactical:true}),posts=[];
    for(const bot of bots){
      const first=order(bot);
      bot.onGround=true;
      for(let tick=0;tick<2100;tick++){
        const target=order(bot,{navStatus:nav.status(bot)});
        if(!target||bot.team==='OPS'&&CZ.distance(bot.position,target.position)<1.25)break;
        bot.position=nav.movePlayer(bot,target.position,1/60,5.38);
      }
      const pos=bot.position;
      assert.notEqual(nav.status(bot).state,'failed');
      if(bot.team==='OPS'){
        posts.push(pos.x<36?'A':pos.x>64?'B':'mid');
        assert.ok(CZ.distance(pos,first.position)<1.25);
        assert.ok(physics.lineOfSight(vec(first.position).addScaledVector(up,standingEye),
          vec(first.lookAt).addScaledVector(up,standingEye)),'Blind post '+JSON.stringify(first));
      }else if(first.role==='yokocho-mezzanine'){
        const goal=sky;
        assert.ok(CZ.distance(pos,point(goal))<1.25,first.role+' '+JSON.stringify(pos));
      }else assert.equal(match.mode.siteFor(bot),site);
    }
    assert.deepEqual(posts.sort(),['A','A','B','B','mid']);
    match.state.objective.planted=true;
    for(const bot of bots)assert.equal(order(bot),null);
  });
}


test('A rifle can penetrate a cabinet or booth but is stopped by pillars, vending machines and taxis',()=>{
  function fire(origin,direction,material,passes){
    const diagnostics={penetrations:0,blocked:0};
    const surfaces=[];
    tracePlayerPellet(physics,new Vector3(...origin),new Vector3(...direction),CP_WEAPON_DATA.guns.kestrel_m4,
      {range:8},{raycastActors:()=>null,worldHit:hit=>surfaces.push(hit.surface),diagnostics});
    assert.equal(surfaces[0],material);
    assert.equal(diagnostics.penetrations,passes?1:0);
  }
  fire([15.6,1.87,34],[0,0,-1],'wood',true);
  fire([72,1.85,15],[1,0,0],'wood',true);
  fire([25,2.04,27],[1,0,0],'concrete',false);
  fire([50.5,-1.8,60],[0,0,-1],'metal',false);
  fire([33,1,89],[0,0,-1],'metal',false);
});

test('Covered rooms have real ceilings. The lanes have open sky',()=>{
  for(const [x,y,z,h] of [[17,.5,26,7.5],[24,.5,20,3.68],[24,4,20,7.5],[81,.5,24,6.5],
    [50,-3.2,42,-.26],[50,0,42,6],[76,-3.2,62,.2],[47,0,13,null],[50,0,90,null],[17,0,64,null]]){
    const hit=physics.raycast(new Vector3(x,y+.1,z),up,13);
    if(h==null)assert.ok(!hit);else assert.ok(Math.abs(hit?.point.y-h)<.01,'Ceiling at '+[x,y,z]);
  }
  const eye=p=>new Vector3(...p).addScaledVector(up,standingEye);
  assert.ok(physics.lineOfSight(eye([21.6,4,20.8]),eye([20,.5,37])));
  assert.ok(physics.lineOfSight(eye([81,-.98,40]),eye([81,.5,30])));
  for(const start of layout.spawns.MRC)assert.ok(!physics.lineOfSight(eye(sky),eye(start)));
});

test('Rain only masks exposed asphalt. Snow and cover keep distinct contact sounds',()=>{
  const p=point(west),step={type:'step',position:p,loudness:.9};
  const hear=(wetness,snow)=>yokochoMap({...game,level:{...game.level,weather:{
    wetnessAt:()=>wetness,snowAt:()=>snow}}}).playFootfall(step,e=>[e.audioMaterial,Math.round(e.range*e.loudness)]);
  assert.deepEqual(hear(.78,false),['asphalt',16]);
  assert.deepEqual(hear(0,false),['asphalt',20]);
  assert.deepEqual(hear(0,true),['snow',18]);
});
