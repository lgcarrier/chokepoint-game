import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from '../vendor/three/three.module.min.js';
import { worlds } from '../maps/official/worlds.js';
import { ruelleLayout,ruelleCollision } from '../maps/official/ruelle/layout.js';
import { ruelleMap } from '../maps/official/ruelle/gameplay.js';
import { addTrianglePhysics } from '../engine/physics.js';
import { createBoxPhysics } from '../engine/simulation/collision.js';
import { createDefusalPlantSurfaces } from '../engine/simulation/defusal.js';
import { createMatchRoundNav } from '../engine/bots/navigation.js';
import { createHumanMovement } from '../engine/simulation/human-movement.js';
import { observeGameplaySound } from '../engine/simulation/sounds.js';
import { MATCH_ROUND_CONFIG } from '../engine/rules/config.js';
import '../engine/rules/buy.js';
import '../engine/rules/demolition.js';

const layout=ruelleLayout(),physics=addTrianglePhysics(createBoxPhysics(worlds.ruelle),1.8);
const game={physics,level:{layout,...ruelleCollision(physics,layout)}};
const point=([x,y,z])=>({x,y,z}),vec=p=>new Vector3().copy(p);
const up=new Vector3(0,1,0);
// Independent walks through the actual apertures in the supplied cutaway.
// Turning around at the last landing must not require a jump or crouch.
const north=[46,0,12],south=[50,0,91],A=[20,0,36],B=[78,0,30],mid=[46,0,39];
const sky=[46,3.4,47],west=[20,0,64],east=[78,0,60],cellar=[47.7,-3.5,66.7],rear=[59,0,22.8];
function arc(x,z){
  return Array.from({length:9},(_,i)=>[x+3*Math.sin(i*Math.PI/8),3.4*i/8,z+3*Math.cos(i*Math.PI/8)]);
}
const spiral=[east,[78,0,51.2],[85,0,51.2],...arc(88,48.2),[86.5,3.4,45.2],[86.5,3.4,32],[84,3.4,32]];
const routes={
  'north A':[north,[30,0,16],[30,0,26],A],
  'north mid':[north,mid],
  'north rear':[north,[59,0,16],rear],
  'rear B':[rear,[67.45,0,22.8],[67.45,0,36.5],[75,0,36.5],B],
  'mid A':[mid,[42,0,43],[30,0,43],[30,0,40],[24,0,40],A],
  'mid sky':[mid,[46,0,48],[46,0,57.2],...arc(48,54.2),[46,3.4,51.2],sky],
  'sky A':[sky,[34,3.4,47],[34,3.4,25.6],[12.6,3.4,25.6],[12.6,0,36],A],
  'sky east':[sky,[55,3.4,47.45],[62.5,3.4,47.45],[62.5,0,59],[63.5,0,66],[78,0,66],east],
  'south west':[south,[20,0,84],west],
  'west A':[west,A],
  'south cellar':[south,[47.7,0,81],cellar],
  'cellar mid':[cellar,[41.6,-3.5,66],[41.6,0,51],[46,0,48],mid],
  'cellar east':[cellar,[66.6,-3.5,66.7],[66.6,0,54],[72,0,54],east],
  'south east':[south,[78,0,84],east],
  'east B':[east,B]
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
for(const [name,path] of Object.entries({...routes,'east flat':spiral})){
  test(name+' both ways at a run',()=>{
    walk(path);walk(path.toReversed());
  });
}
test('All ten zones, fifteen passages and two stacked landmarks belong to one connected map',t=>{
  assert.deepEqual(layout.connections.map(c=>c.from+' '+c.to).sort(),Object.keys(routes).sort());
  assert.deepEqual(layout.zones.map(z=>z.id).sort(),[...new Set(Object.keys(routes).flatMap(k=>k.split(' ')))].sort());
  const {navNodes,navTiming}=physics.matchDebug.stats();
  t.diagnostic(navNodes+' nodes in '+navTiming.components+' components');
  assert.equal(navTiming.components,1);
  for(const start of [north,south])assert.equal(physics.matchDebug.navigationReport(new Vector3(...start)).reachable,navNodes);
  for(const [x,z,lo,hi] of [[46,47,0,3.4],[86.5,32,0,3.4],[47,66.5,-3.5,0]]){
    for(const y of [lo,hi]){
      assert.ok(Math.abs(physics.groundHeight(x,z,y+.1)-y)<.001);
      assert.ok(Math.abs(physics.matchDebug.nearestNav(x,y,z).y-y)<.01);
    }
    assert.ok(!physics.lineOfSight(new Vector3(x,lo+1.68,z),new Vector3(x,hi+1.68,z)));
  }
  assert.ok(physics.lineOfSight(new Vector3(84,5.08,30),new Vector3(78,1.68,30)));
});

const defusal=ruelleMap(game,false,'defusal'),rescue=ruelleMap(game,true,'hostage');
const watch=ruelleMap(game,false,'ruelle_balcony_watch'),wrap=ruelleMap(game,false,'ruelle_cellar_infil');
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

test('Rescue reverses the teams and both shopkeepers can reach the south extraction',()=>{
  assert.deepEqual(rescue.spawns.OPS,defusal.spawns.MRC);
  assert.deepEqual(rescue.spawns.MRC,defusal.spawns.OPS);
  assert.equal(rescue.hostages.length,2);
  assert.ok(rescue.rescueZones.some(z=>CZ.contains(z,rescue.rescueGoal)));
  for(const hostage of rescue.hostages){
    supported(hostage);
    assert.ok(CZ.contains(defusal.sites.B,hostage));
    assert.ok(physics.nav.findPath(vec(hostage),vec(rescue.rescueGoal))?.length);
  }
});

test('Solo roles start on the bridge and at the intersection with only A active',()=>{
  for(const [map,team,expected] of [[watch,'OPS',sky],[wrap,'MRC',south]]){
    assert.equal(map.missionTeam,team);
    assert.equal(map.targetSite,'A');
    assert.deepEqual(Object.keys(map.sites),['A']);
    assert.deepEqual(Object.keys(map.siteGoals),['A']);
    const match=matchFor(map,team);
    assert.ok(CZ.distance(match.getPlayer('human').position,point(expected))<.001);
    assert.equal(match.buy('human',team==='OPS'?'defusal_kit':'smoke_grenade'),true);
    match.tick(1/60,{},match.state.freezeRemaining);
    assert.equal(match.state.phase,'live');
    map.onLive?.(match);
    assert.equal(match.state.objective.carrier==='human',team==='MRC');
  }
  assert.ok(!watch.buyZones.OPS.some(z=>CZ.contains(z,point([46,0,47]))));
});

test('Planting and defusing require the correct floor, including under the upstairs flat',()=>{
  const match=matchFor(defusal,'MRC'),surfaces=createDefusalPlantSurfaces(game,defusal);
  for(const [site,pos,underFlat] of [['A',A],['B',B],['B',[78,0,24.4],true]]){
    const position=point(pos),actor={position,yaw:0},above={position:{...position,y:3.4},yaw:0};
    supported(position);
    if(underFlat)supported(above.position);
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
    [[46,0,47],'asphalt',18],[sky,'wood',25],[[34,3.4,36],'wood',25],
    [[47.7,0,66.7],'asphalt',18],[cellar,'concrete',27,'stone_vault'],
    [[41.6,-1.75,58],'concrete',27,'stone_vault'],[rear,'concrete',19],
    [[78,0,24.4],'stone',21],[[78,3.4,24.4],'wood',25],
    [[51,1.7,54.2],'metal',28],[[90.8,1.7,48.2],'metal',28]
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
  const wet={type:'step',surface:'water',position:point(mid),loudness:1.15};
  const cue=defusal.playFootfall(wet,e=>e);
  assert.equal(cue.audioMaterial,'water');
  assert.ok(Math.abs(cue.range*cue.loudness-18)<.001);
});

test('The gate, balcony, alley, cellar arch and storefront have open sightlines beside real cover',()=>{
  for(const [from,to] of [[mid,north],[[20,0,57],A],[[20,3.4,26.5],[20,0,57]],
    [[78,0,46.5],B],[[50,-3.5,66.7],[53.5,-3.5,66.7]]]){
    const eye=p=>new Vector3(...p).addScaledVector(up,standingEye);
    assert.ok(physics.lineOfSight(eye(from),eye(to)),'Blocked view '+from+' to '+to);
  }
  for(const [from,to,material,low] of [
    [[17.5,0,52],[17.5,0,47],'wood'],[[28.4,0,36.5],[28.4,0,29],'wood'],
    [[74,0,41],[74,0,36],'wood'],[[62,0,86],[62,0,92],'metal'],
    [[50,-3.5,64],[53.5,-3.5,64],'concrete'],
    [[15.2,0,42],[15.2,0,37],'wood',true],[[70,0,30],[74,0,30],'concrete',true]
  ]){
    supported(point(from));supported(point(to));
    for(const h of [crouchedEye,standingEye]){
      const a=new Vector3(...from).addScaledVector(up,h),b=new Vector3(...to).addScaledVector(up,h);
      const visible=!!low&&h===standingEye;
      assert.equal(physics.lineOfSight(a,b),visible,'Cover from '+from+' to '+to+' at '+h);
      const hit=physics.raycast(a,b.clone().sub(a).normalize(),a.distanceTo(b));
      assert.equal(hit?.surface,visible?undefined:material);
    }
  }
});

// Drive real opening orders individually with the layered bot steering.
// Squad congestion and combat are exercised separately in spectator runs.
for(const [site,seed,expected] of [
  ['A',17,{long:3,balcony:2}],['A',18,{cellar:3,long:2}],['B',18,{front:3,flat:2}]
]){
  test('Bot routes to '+site+' via '+Object.keys(expected).join(' and '),()=>{
    const match=matchFor(defusal,'spectator');
    const bots=match.state.players,attackers=bots.filter(p=>p.team==='MRC');
    const start=()=>defusal.createOpening({match,site,seed,round:1});
    for(const carrier of attackers){
      match.state.objective.carrier=carrier.id;
      const order=start(),assignments={};
      for(const bot of attackers){
        const lane=order(bot).role.slice('ruelle-'.length);
        assignments[lane]=(assignments[lane]||0)+1;
        if(bot===carrier)assert.ok(!['flat','balcony'].includes(lane));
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
      }else if(first.role==='ruelle-flat'||first.role==='ruelle-balcony'){
        const goal=first.role==='ruelle-flat'?[84,3.4,32]:[34,3.4,44];
        assert.ok(CZ.distance(pos,point(goal))<1.25,first.role+' '+JSON.stringify(pos));
      }else assert.equal(match.mode.siteFor(bot),site);
    }
    assert.deepEqual(posts.sort(),['A','A','B','B','mid']);
    match.state.objective.planted=true;
    for(const bot of bots)assert.equal(order(bot),null);
  });
}

test('Pavement continues across the three buried stair returns without a collision lip',()=>{
  for(const [x,X,z] of [[39,45,61.5],[44,51,71],[63,70,63.5]]){
    for(const p of [[x,0,z],[(x+X)/2,0,z],[X,0,z]])supported(point(p));
    const route=[[x,0,z],[X,0,z]];
    walk(route);walk(route.toReversed());
    for(let u=x;u<=X;u+=.05)supported({x:u,y:0,z});
  }
});

test('East service return lets a defender turn back to the shop to defuse',()=>{
  const nav=createMatchRoundNav({...game,THREE:{Vector3}},defusal,{tactical:true});
  const bot={id:'retake',team:'OPS',position:{x:64.47,y:0,z:62.86},onGround:true,alive:true};
  const placement={x:78.3,y:0,z:31.44};
  for(let i=0;i<900&&CZ.distance(bot.position,placement)>.75;i++)
    bot.position=nav.movePlayer(bot,placement,1/60,5.38);
  assert.ok(CZ.distance(bot.position,placement)<=.75,JSON.stringify(nav.status(bot)));
});
