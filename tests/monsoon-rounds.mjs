import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three/three.module.min.js';
import {worlds} from '../maps/official/worlds.js';
import {createLayout,addCollision} from '../maps/official/monsoon/layout.js';
import {slidingDoors} from '../maps/official/monsoon/pavilions.js';
import {createChasmMesher} from '../maps/shared/chasm-art.js';
import {roundMap} from '../maps/official/monsoon/gameplay.js';
import {addTrianglePhysics} from '../engine/physics.js';
import {createBoxPhysics} from '../engine/simulation/collision.js';
import {createFrimasWorld} from '../engine/simulation/frimas-world.js';
import {observeGameplaySound} from '../engine/simulation/sounds.js';
import {createMatchRoundNav} from '../engine/bots/navigation.js';
import {createMatchBotAI} from '../engine/bots/decisions.js';
import {tracePlayerPellet} from '../engine/combat/firearms.js';
import {CP_WEAPON_DATA} from '../engine/combat/arsenal.js';
import {MATCH_ROUND_CONFIG} from '../engine/rules/config.js';
import '../engine/rules/buy.js';
import '../engine/rules/demolition.js';

const {Vector3} = THREE;
const layout = createLayout(), physics = addTrianglePhysics(createBoxPhysics(worlds.monsoon),1.8);
addCollision(physics,layout);
const game = {THREE,physics,level:{layout}};
const start = (map,playerTeam='spectator',mode='defusal') =>
  CZ.createMatch({map,config:MATCH_ROUND_CONFIG,mode,seed:18,playerTeam});
const xyz = ({x,y,z}) => [x,y,z];
const eye = ({x,y,z}) => new Vector3(x,y+CZ.movement.standingEye,z);

test('Monsoon solo missions reserve the player slot, purchase and intended objectives',()=>{
  for (const [variant,team,sites,spawn] of [
    ['monsoon_service_intercept','OPS',['B'],[47,1.5,48]],
    ['monsoon_bungalow_sweep','MRC',['A','B'],layout.spawns.MRC[0]],
  ]) {
    const map = roundMap(game,false,variant), match = start(map,team);
    assert.equal(map.missionTeam,team);
    assert.deepEqual(Object.keys(map.sites),sites);
    assert.deepEqual(xyz(match.getPlayer('human').position),spawn);
    assert.ok(match.buy('human',team==='OPS'?'defusal_kit':'smoke_grenade'));
    match.tick(1/60,{},match.state.freezeRemaining);
    map.onLive?.(match);
    if (team==='MRC') assert.equal(match.state.objective.carrier,'human');
  }
  const standard = roundMap(game);
  assert.deepEqual(xyz(standard.spawns.OPS[0]),layout.spawns.OPS[0]);
  assert.deepEqual(standard.buyZones,layout.buyZones);
});

test('Hostage Rescue reverses the teams and both guests can reach the pier',()=>{
  const map = roundMap(game,true), match = start(map,'OPS','hostage');
  const nav = createMatchRoundNav(game,map,{tactical:true});
  for (const p of match.state.players) {
    assert.ok(map.buyZones[p.team].some(v=>CZ.contains(v,p.position)));
    assert.equal(p.position.y,p.team==='OPS'?0:2.5);
  }
  assert.equal(match.state.objective.hostages.length,2);
  for (const h of match.state.objective.hostages) {
    assert.ok(CZ.contains(layout.sites.B,h.position));
    // Followers use clearance-checked steering for the bridge and spa corners.
    h.leader='human';
    const extracted = () => map.rescueZones.some(v=>CZ.contains(v,h.position));
    for (let i=0;i<2400 && !extracted();i++) h.position=nav.movePlayer(h,map.rescueGoal,1/60,4.9);
    assert.ok(extracted(),JSON.stringify(nav.status(h)));
  }
});

// Exercise all ten slots with the game's real steering, isolated from combat
// and crowding. Contact and bomb interactions release the opening order.
for (const [site,seed,expected] of [
  ['A',18,['bar','bar','west','west','west']],
  ['B',18,['laundry','laundry','laundry','laundry','laundry']],
  ['B',19,['lagoon','lagoon','lagoon','laundry','laundry']],
]) test('Monsoon opening to '+site+' via '+expected[0],()=>{
  const map = roundMap(game), match = start(map);
  const nav = createMatchRoundNav(game,map,{tactical:true});
  const order = map.createOpening({match,site,seed,round:1});
  const posts = [], attacks = [];
  for (const bot of match.state.players) {
    bot.onGround=true;
    const {role,position,lookAt} = order(bot), defending = bot.team==='OPS';
    if (defending) {
      posts.push(position.x<34?'A':position.x>63?'B':'Mid');
      assert.ok(physics.lineOfSight(eye(position),eye(lookAt)));
    }
    else attacks.push(role.replace('monsoon-',''));
    for (let i=0;i<2300;i++) {
      const next = order(bot,{navStatus:nav.status(bot)});
      if (!next || (defending && CZ.distance(bot.position,position)<1.25)) break;
      bot.position=nav.movePlayer(bot,next.position,1/60,5.38);
    }
    assert.notEqual(nav.status(bot).state,'failed');
    if (defending) assert.ok(CZ.distance(bot.position,position)<1.25);
    else assert.equal(match.mode.siteFor(bot),site,JSON.stringify({role,bot:bot.position}));
  }
  assert.deepEqual(posts.sort(),['A','A','B','B','Mid']);
  assert.deepEqual(attacks.sort(),expected);
  match.state.objective.planted = true;
  for (const bot of match.state.players) assert.equal(order(bot),null);
});

test('Multiplayer storm masks exposed steps but leaves the portico and lower route dry',()=>{
  const {map} = createFrimasWorld({},'monsoon','hostage');
  for(const [x,y,z,range] of [[47,2.5,14,21],[47,2.5,22,16],[49.5,1.5,58,16],[49.5,-2.5,58,28]]){
    const position = new Vector3(x,y,z);
    const cue = map.playFootfall({type:'step',position},event=>event);
    assert.equal(cue.range,range);
  }
});

test('One step, one hearing stimulus, silent walking and a dry service echo in every climate',t=>{
  const original = globalThis.CZMonsoonClimate;
  t.after(()=>{globalThis.CZMonsoonClimate=original;});
  for (const rainIntensity of [.90,.42,0]) {
    globalThis.CZMonsoonClimate = {rainIntensity};
    const map = roundMap(game);
    for (const [x,y,z,storm,dry,material,profile] of [
      [42,0,86,15,21,'wood'],
      [21,3,29,16,21,'stone'],
      [39,2.5,48,20,24,'wood'],
      [78,2.5,30,23,23,'wood'],
      [49.5,1.5,58,16,21,'stone'],
      [49.5,-2.5,58,28,28,'concrete','stone_vault'],
      [53,-2.5,60,28,28,'concrete','stone_vault'],
      [77,-2.5,60,28,28,'concrete','stone_vault'],
    ]) {
      const position = new Vector3(x,physics.groundHeight(x,z,y+.1),z);
      const step = {type:'step',position,loudness:.82}, heard = [];
      map.playFootfall(step,e=>{
        assert.equal(e.audioMaterial,material,position.toArray().join());
        assert.equal(e.eqProfile,profile);
        observeGameplaySound({observeSound:cue=>heard.push(cue)},'live',e,position);
      });
      map.playFootfall({...step,walking:true},()=>assert.fail('audible walk'));
      assert.equal(heard.length,1);
      assert.ok(Math.abs(heard[0].radius-(dry+(storm-dry)*rainIntensity/.9))<1e-5);
    }
  }
});

test('At 18 m a tactical guard loses the runner in the storm, but hears the service rotation',t=>{
  const original = globalThis.CZMonsoonClimate;
  t.after(()=>{globalThis.CZMonsoonClimate=original;});
  for (const [x,y,z,X,Z,rainIntensity,heard] of [
    [17,1.5,53,17,71,.9,false],
    [17,1.5,53,17,71,.42,true],
    [17,1.5,53,17,71,0,true],
    [53,-2.5,61,71,61,.9,true],
  ]) {
    globalThis.CZMonsoonClimate = {rainIntensity};
    const map = roundMap(game);
    const match = CZ.createMatch({map,config:{...MATCH_ROUND_CONFIG,botMode:'tactical'},mode:'defusal',
      teamSizes:{OPS:1,MRC:1},seed:18,playerTeam:'MRC'});
    const runner = match.getPlayer('human'), guard = match.state.players.find(p=>p.team==='OPS');
    runner.position={x,y,z};
    guard.position={x:X,y,z:Z};
    const nav = createMatchRoundNav(game,map,{tactical:true});
    // Isolate hearing from visual contacts and retain normal wall occlusion.
    const ai = createMatchBotAI({match,map,nav,visible:()=>false,soundClear:(a,b)=>physics.lineOfSight(eye(a),eye(b))});
    match.tick(1/60,{},match.state.freezeRemaining);
    map.playFootfall({type:'step',source:runner,position:runner.position},
      e=>observeGameplaySound(ai,match.state.phase,e,e.position));
    for (let i=0;i<15;i++) ai.update(1/60);
    assert.equal(!!ai.observation(guard).sound,heard);
  }
});

test('Bungalow screens and crate skins allow verified exits, spa plinths, bar and laundry carts stop rounds',()=>{
  // Place an isolated test contact four metres down each shot. The shared
  // pellet solver must find an exit through the actual collision geometry.
  for (const [origin,dir,weapon,surface,exits] of [
    [[71,3.9,26],[1,0,0],'kz_47','wood',1],
    [[75,3.9,22],[0,0,1],'kz_47','wood',1],
    [[17.8,3.94,33],[0,0,-1],'apex_338','wood',2],
    [[21,4.1,23],[0,0,-1],'kz_47','concrete',0],
    [[81.65,3.6,30],[0,0,-1],'kz_47','concrete',0],
    [[78,-1.3,59],[0,0,-1],'kz_47','metal',0],
  ]) {
    const diagnostics = {blocked:0,penetrations:0};
    const shot = tracePlayerPellet(physics,new Vector3(...origin),new Vector3(...dir),CP_WEAPON_DATA.guns[weapon],{},{
      diagnostics,worldHit(){},
      raycastActors(p,d,limit,start) {
        const dist = 4-p.distanceTo(start);
        return dist>=0 && dist<=limit ? {dist} : null;
      },
      actorHit(enemy,damage,dist,wallbang){return {enemy,damage,wallbang};},
    });
    assert.equal(diagnostics.lastShot.trace[0].surface,surface);
    assert.equal(diagnostics.penetrations,exits);
    assert.equal(diagnostics.lastShot.hitEnemy,exits>0);
    if (exits>0) assert.ok(shot.wallbang && shot.damage>0);
  }
});

test('Multiplayer keeps the spa entrance open on both sides of a round reset',()=>{
  for(const localMatch of ['coop','versus']){
    const local = addTrianglePhysics(createBoxPhysics(worlds.monsoon),1.8);
    addCollision(local,layout);
    const root = new THREE.Group(), kit = {iron:{},wood:{},brass:{},pane:{}};
    const door = slidingDoors({params:{localMatch},THREE,physics:local},root,kit,createChasmMesher(THREE,kit));
    const leaves = root.children.filter(o=>o.name==='spa-sliding-glass');
    assert.equal(leaves.length,2);
    assert.ok(!local.boxes.some(b=>b.tag==='spa-leaf'));
    for(const step of [()=>door.update(3),()=>door.reset()]){
      step();
      assert.ok(leaves.every(g=>Math.abs(g.position.z-21)>=3));
      assert.ok(!local.raycast(new Vector3(62,4,20),new Vector3(1,0,0),4));
    }
  }
});

test('Sliding spa doors clear a running capsule from either side, respond to guests and close on reset',()=>{
  const local = addTrianglePhysics(createBoxPhysics(worlds.monsoon),1.8);
  addCollision(local,layout);
  const root = new THREE.Group(), kit = {iron:{},wood:{},brass:{},pane:{}};
  const player = {pos:new Vector3(58,2.5,21),alive:true};
  const state = {players:[],objective:{hostages:[]}};
  const door = slidingDoors({player,THREE,physics:local,matchRounds:{state}},root,kit,createChasmMesher(THREE,kit));
  const leaves = root.children.filter(o=>o.name==='spa-sliding-glass');
  const boxes = local.boxes.filter(b=>b.tag==='spa-leaf');
  const closed = () => local.raycast(new Vector3(62,4,20),new Vector3(1,0,0),4)?.surface==='glass';
  assert.equal(leaves.length,2);
  assert.equal(boxes.length,2);
  for (const direction of [1,-1]) {
    assert.ok(closed());
    const position = new Vector3(64-6*direction,2.5,21);
    if (direction===1) player.pos=position;
    else {
      player.pos=new Vector3(47,2.5,14);
      state.players=[{alive:true,position}];
    }
    const speed = CZ.movement.speed('combat_knife');
    for (let i=0;i<130 && direction*(position.x-64)<5;i++) {
      door.update(1/60);
      for (const [j,b] of boxes.entries()) assert.ok(Math.abs((b.max.z+b.min.z)/2-leaves[j].position.z)<1e-6);
      if (Math.abs(position.x-64)<1) assert.ok(!closed());
      local.moveCapsule(position,new Vector3(speed*direction,-.1,0),1/60,.32,1.8,true);
    }
    assert.ok(direction*(position.x-64)>=5);
    for (let i=0;i<160;i++) door.update(1/60);
  }
  assert.ok(closed());
  state.objective.hostages=[{health:100,leader:'human',position:new Vector3(62,2.5,21)}];
  for (let i=0;i<24;i++) door.update(1/60);
  assert.ok(!closed());
  door.reset();
  assert.ok(closed());
});
