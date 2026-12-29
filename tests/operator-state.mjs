import assert from 'node:assert/strict';
import test from 'node:test';
import '../engine/rules/simulation.js';
import { operatorFrameInfo, operatorBaseRow } from '../engine/simulation/operator-frames.js';
import { advanceOperatorPose, bindNativeOperator, markApproachingOperator, operatorEvent, resetOperatorPose } from '../engine/simulation/operator-state.js';

function fixture(options={}) {
  const actor = {team:'MRC', id:'MRC-0', alive:true, health:100, position:{x:0,y:0,z:0},
    onGround:true, weapon:'kz_47', ...options};
  const objective = {};
  let elapsed = 0;
  resetOperatorPose(actor,objective);
  const info = () => operatorFrameInfo(actor.operatorRow);
  function step(seconds = 1/60, travel = 0) {
    elapsed += seconds;
    actor.position.x += travel;
    advanceOperatorPose(actor,objective,seconds,elapsed);
    return info();
  }
  return {actor,objective,step,info};
}

test('The simulation tracks travel, active hand and independent action stages', () => {
  const {actor,step,info} = fixture();
  assert.deepEqual(info(),{variant:'kz_47',clip:'idle',frame:0});
  assert.equal(step(.1,.44).clip,'walk');
  assert.equal(step(.1,.44).clip,'run');
  actor.crouching = true;
  actor.weapon = 'moretti_twin_40';
  actor.ammo = {moretti_twin_40:{ammo:7}};
  operatorEvent(actor,'shot',actor.weapon);
  const shot = step(.09,.14);
  assert.equal(shot.clip,'crouchWalkFireLeft');
  assert.ok(shot.frame<8);
  assert.ok(step(.09,.14).frame>=8);
  actor.ammo.moretti_twin_40.ammo--;
  operatorEvent(actor,'shot',actor.weapon);
  const second = step(.02,.04);
  assert.equal(second.clip,'crouchWalkFire');
  assert.ok(second.frame<8);
  actor.reload = {weapon:actor.weapon,remaining:.2,duration:1};
  const reload = step(.02,.04);
  assert.equal(reload.clip,'crouchWalkReload');
  assert.ok(reload.frame>=16);
  assert.equal(operatorFrameInfo(operatorBaseRow(actor.operatorRow)).frame,2);
  operatorEvent(actor,'damage');
  assert.equal(step(.02,.04).clip,'crouchWalkHit');
  assert.equal(operatorFrameInfo(operatorBaseRow(actor.operatorRow)).clip,'crouchHit');
  actor.alive = false;
  step();
  assert.equal(actor.operatorRow,-1);
  actor.alive=true;
  actor.isVip=true;
  resetOperatorPose(actor,{});
  assert.equal(actor.operatorRow,undefined);
  assert.equal(fixture({weapon:undefined}).actor.operatorRow,undefined);
});

test('Grenade recovery retains the released item even when the firearm is already selected', () => {
  const {actor,step} = fixture({human:true,weapon:'kestrel_m4',ammo:{kestrel_m4:{silenced:true}}});
  actor.primedGrenade = {type:'frag_grenade'};
  assert.deepEqual(step(.1),{variant:'frag_grenade',clip:'prime',frame:0});
  actor.primedGrenade = null;
  actor.grenadeRecoveryUntil = .87;
  assert.deepEqual(step(.01),{variant:'frag_grenade',clip:'throw',frame:0});
  assert.deepEqual(step(.4),{variant:'frag_grenade',clip:'throw',frame:1});
  assert.deepEqual(step(.4),{variant:'kestrel_m4_suppressed',clip:'idle',frame:0});
});

test('Solo uses native jump, reload, shield, grenade and landing states without changing the match inventory', () => {
  const {actor,step} = fixture({human:true});
  const player = {onGround:true,vel:{y:0}};
  const cpEquipment = {active:null};
  const weapon = {reloadProgress:.55};
  bindNativeOperator(actor,{player,cpEquipment,weapon});
  assert.deepEqual(step(),{variant:'kz_47',clip:'reload',frame:1});
  weapon.reloadProgress=null;
  player.onGround=false;
  player.vel.y=4;
  assert.equal(step().clip,'jump');
  actor.crouching = true;
  cpEquipment.active = 'ballistic_shield';
  cpEquipment.ballisticShieldCompanion='rh_45_covert';
  cpEquipment.ballisticShieldSuppressed=true;
  actor.ballisticShieldRaised=true;
  player.vel.y=0;
  operatorEvent(actor,'damage');
  assert.deepEqual(step(),{variant:'ballistic_shield_rh_45_covert_suppressed',clip:'raisedCrouchJump',frame:1});
  player.vel.y=-4;
  assert.equal(step().frame,2);
  player.onGround=true;
  assert.equal(step().frame,3);
  assert.equal(step(.1).clip,'raisedCrouch');
  cpEquipment.active='stun_grenade';
  cpEquipment.grenadePrimed=true;
  assert.equal(step().clip,'crouchPrime');
  cpEquipment.grenadePrimed=false;
  operatorEvent(actor,'throw','stun_grenade');
  assert.equal(step().clip,'crouchThrow');
  assert.equal(actor.weapon,'kz_47');
});

test('The planter approaches on foot before working at the support height', () => {
  const {actor,step,objective} = fixture();
  Object.assign(objective,{actor:actor.id,action:'plant',stance:'kneeling',plantTarget:{position:{y:1.3}}});
  markApproachingOperator(actor);
  assert.equal(step(.05,.1).clip,'crouchWalk');
  assert.deepEqual(step(),{variant:'unarmed',clip:'objectiveOverheadKneeling',frame:0});
  actor.hasDefusalKit=true;
  Object.assign(objective,{action:'defuse',stance:'standing',placement:{position:{y:.8}}});
  assert.deepEqual(step(),{variant:'defusal_kit',clip:'objectiveRaisedStanding',frame:0});
});

test('Redrawing the same tick cannot advance recoil and the native magazine decides which hand fires', () => {
  const {actor,step} = fixture({human:true,weapon:'moretti_twin_40',ammo:{moretti_twin_40:{ammo:8}}});
  bindNativeOperator(actor,{player:{onGround:true},cpEquipment:{},weapon:{ammo:7}});
  operatorEvent(actor,'shot',actor.weapon);
  const first = step(.1);
  assert.equal(first.clip,'fireLeft');
  assert.equal(first.frame,0);
  assert.deepEqual(step(0),first);
  assert.deepEqual(step(.05),first);
  assert.equal(step(.04).frame,1);
  assert.equal(step(.08).clip,'idle');
});

test('A real Frimas hit samples the shooter and target together at the end of the tick', async () => {
  const {createFrimasSimulation} = await import('../engine/simulation/frimas.js');
  const game = createFrimasSimulation({seed:18,humans:['OPS-0','MRC-0'],teamSizes:{OPS:1,MRC:1}});
  while (game.state.phase === 'freeze') game.step();
  const [shooter, target] = game.state.players;
  Object.assign(shooter.position,{x:53,y:5.5,z:54});
  Object.assign(target.position,{x:58,y:5.5,z:54});
  game.step();
  game.step({'OPS-0':{yaw:Math.PI/2,pitch:-.11,fire:true}});
  assert.ok(target.alive && target.health < 100);
  assert.deepEqual(operatorFrameInfo(shooter.operatorRow),{variant:shooter.weapon,clip:'fire',frame:0});
  assert.deepEqual(operatorFrameInfo(target.operatorRow),{variant:target.weapon,clip:'hit',frame:0});
  for(let i=0;i<10;i++) game.step();
  assert.equal(operatorFrameInfo(shooter.operatorRow).clip,'idle');
  assert.deepEqual(operatorFrameInfo(target.operatorRow),{variant:target.weapon,clip:'hit',frame:1});
});
