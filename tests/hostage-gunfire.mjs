import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from '../vendor/three/three.module.min.js';
import { createMatchBotCombat } from '../engine/bots/combat.js';
import { CP_WEAPON_DATA } from '../engine/combat/arsenal.js';
import { installCPCombat } from '../engine/combat/firearms.js';
import { dm as createWeapon } from '../engine/sprites/controller.js';
import { createBoxPhysics } from '../engine/simulation/collision.js';
import { createRoundEquipment } from '../engine/simulation/equipment.js';
import { createHumanCombat } from '../engine/simulation/human-combat.js';
import { resolveRoundDamage } from '../engine/simulation/round.js';
import { soloEquipmentFixture } from './fixtures/solo-equipment.js';

const {Vector3} = THREE, guns = CP_WEAPON_DATA.guns;
const noop = () => {};
function fixture(weapon) {
  const physics = createBoxPhysics({bounds:[-10,10,-10,10], min:[-10,-1,-10], max:[10,10,10]});
  physics.addBox([-10,-1,-10], [10,0,10]);
  const shooter = {id:'MRC-0', team:'MRC', human:true, alive:true, onGround:true, position:new Vector3(),
    weapon, inventory:[weapon], ammo:{[weapon]:{ammo:10}}, yaw:0, pitch:0};
  const shots = [], damage = [], hostages = [];
  const match = {
    state:{phase:'live', elapsed:0, players:[shooter], weaponStats:{}, objective:{kind:'hostage', hostages}},
    config:{muzzleRevealTime:.2}, canFight:true, human:shooter, random:() => .5,
    emit:noop, updateBotAccuracy:noop, getPlayer:() => shooter,
    hostageGunfire(who, segments) { assert.equal(who, shooter); shots.push(segments); },
    damageHostage(...args) { damage.push(args); },
  };
  const hitVolumes = CZ.createRoundHitVolumes(THREE, () => match);
  const equipment = {enemyBlinded:() => false};
  const eyeHeight = () => 1.22;
  const human = createHumanCombat({match, physics, bots:{hitVolumes}, eyeHeight, equipment});
  const bot = createMatchBotCombat({THREE, physics, cpEquipment:equipment},
    {getMatch:() => match, raycastActors:hitVolumes.raycast, eyeHeight});
  return {physics, shooter, match, shots, damage, hostages, hitVolumes, human, bot, equipment};
}

test('Solo, server and bot shotguns each report one volley of actual pellet paths to cover', async () => {
  const profile = guns.moretti_12g;
  const {physics, shooter, match, shots, human, bot} = fixture(profile.id);
  physics.addBox([-2,0,3],[2,3,4]);
  let sample = 0;
  match.random = () => .3 + (++sample % 7) * .05;
  const G = {THREE, physics, matchRounds:match, camera:new THREE.PerspectiveCamera(),
    cp:{equipWeapon:noop,diagnostics:{}}, player:{eye:new Vector3(0,1.22,0)},
    cpModes:{random:match.random, prepareShot:noop, fired:noop, resetAction:noop},
    combat:{playerShot:noop,enemyShot:noop,reset:noop,stats:{shots:0}}, events:{emit:noop},
    enemies:{raycast:() => null}};
  G.camera.rotation.y = Math.PI;
  G.weapon = await createWeapon(G);
  G.weapon.profile = profile;
  installCPCombat(G);
  G.weapon.cpFireRound();
  assert.ok(human.update(shooter,{fire:true},1/60));
  assert.ok(!human.update(shooter,{fire:true},1/60));
  bot.resolveShot(shooter,{profile,direction:new Vector3(0,0,1)});
  assert.equal(shots.length,3);
  for (const volley of shots) {
    assert.equal(volley.length,profile.pellets);
    assert.ok(new Set(volley.map(s => s.to.x)).size > 1);
    for (const {from,to} of volley) {
      assert.deepEqual(from.toArray(),[0,1.22,0]);
      assert.ok(Math.abs(to.z-3) < 1e-8);
    }
  }
});

test('Verified penetration splits the path at solid cover and the next segment stops at a civilian', () => {
  const {physics, shooter, shots, damage, hostages, hitVolumes, human} = fixture('kz_47');
  physics.addBox([-2,0,3],[2,3,3.1],{surface:'wood'});
  hostages.push({id:'hostage-0',skin:'hank',position:new Vector3(0,0,6),health:100});
  hitVolumes.reset();
  assert.ok(human.update(shooter,{fire:true},1/60));
  assert.equal(shots.length,1);
  const [before, after] = shots[0];
  assert.equal(before.to.z,3);
  assert.ok(after.from.z > 3.1 && after.from.z < 3.11);
  assert.ok(after.to.z > 5.6 && after.to.z < 6);
  assert.equal(damage.length,1);
  assert.equal(damage[0][0],'hostage-0');
  assert.equal(damage[0][2],shooter.id);
});

test('Bot sight probes and knives are quiet, shots respect maximum range and raised shields', () => {
  const {bot, shooter, shots, match, hitVolumes, equipment} = fixture('rh_45_covert');
  const profile = guns[shooter.weapon], direction = new Vector3(0,0,1);
  bot.inspectRay(shooter,direction);
  bot.resolveShot(shooter,{profile:null,direction});
  assert.equal(shots.length,0);
  bot.resolveShot(shooter,{profile,direction});
  assert.equal(shots[0][0].to.z,profile.maxDistance);
  const target = {id:'OPS-0',team:'OPS',human:true,alive:true,position:new Vector3(0,0,4)};
  match.state.players.push(target);
  hitVolumes.reset();
  equipment.blocksShot = () => ({point:new Vector3(0,1.22,3.55),dist:3.55});
  assert.equal(bot.canFire(shooter,target),false);
  assert.equal(shots.length,1);
  bot.resolveShot(shooter,{profile,direction});
  assert.equal(shots[1][0].to.z,3.55);
});

test('Solo and server frags pass the actual blast origin and skip sheltered or rescued hostages', t => {
  const {physics, shooter, match, hostages, damage} = fixture('rh_45_covert');
  physics.addBox([1.5,0,-1],[1.6,.32,1]);
  for (const [id,extra] of [{},{hostagePose:{mode:'cower'}},{rescued:true}].entries())
    hostages.push({id:'hostage-'+id, position:new Vector3(3,0,0), health:100, ...extra});
  const {G, equipment:solo, log} = soloEquipmentFixture(t,{match:true,physics});
  G.matchRounds = match;
  shooter.position.x = 12;
  G.player.pos.copy(shooter.position);
  G.enemies.list = hostages.map(roundActor => ({roundActor,pos:roundActor.position,alive:!roundActor.rescued}));
  G.cpCombat = {damageEnemy(enemy,amount,point,dir,hitgroup,options) {
    resolveRoundDamage(match,enemy.roundActor,amount,options.ownerId,{...options,hitgroup});
  }};
  const server = createRoundEquipment({
    physics,match,getAI:() => ({grenadeDetonated:noop}),hearing:{emit:noop,surfaceAt:() => 'concrete'},
    resolveDamage:(...args) => resolveRoundDamage(match,...args),
  });
  for (const equipment of [solo,server]) {
    const owner = {...shooter, position:new Vector3(), grenades:{frag_grenade:1}};
    assert.ok(equipment.throwRoundGrenade('frag_grenade',owner,new Vector3()));
    for (let i = 0; i < 100; i++) equipment.update(1/60);
  }
  assert.equal(damage.length,2);
  assert.deepEqual(damage[0],damage[1]);
  const [id,amount,attacker,origin] = damage[0];
  assert.equal(id,'hostage-0');
  assert.ok(amount > 0);
  assert.equal(attacker,shooter.id);
  assert.deepEqual(origin,log('detonate')[0].data.position);
});
