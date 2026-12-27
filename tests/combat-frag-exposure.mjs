import assert from 'node:assert/strict';
import test from 'node:test';
import { Vector3 } from '../vendor/three/three.module.min.js';
import { createBoxPhysics } from '../engine/simulation/collision.js';
import { blastAt, CPEquipmentRules, createRoundEquipment } from '../engine/simulation/equipment.js';
import { soloEquipmentFixture } from './fixtures/solo-equipment.js';

// A grenade dropped straight down on a raised floor. Halfway to the targets,
// a 32 cm wall blocks the crouched body and a 60 cm wall blocks both bodies
// while leaving a standing operator's eyes exposed.
const floor = 5;
function arena(cover) {
  const physics = createBoxPhysics({bounds:[-10,10,-10,10],min:[-10,0,-10],max:[10,10,10]});
  physics.addBox([-10,0,-10],[10,floor,10]);
  if (cover) physics.addBox([1.5,floor,-1],[1.6,floor+cover,1]);
  return physics;
}

for (const [crouching,cover,exposed] of [
  [false,0,true], [true,0,true], [false,.32,true], [true,.32,false], [false,.60,false],
]) {
  test(`Frag exposure agrees in solo and multiplayer, ${crouching?'crouched':'standing'} with ${cover} m cover`, t => {
    const physics = arena(cover);
    const {G, equipment:solo, log} = soloEquipmentFixture(t,{match:true,physics});
    const target = (id,human) => ({id,human,alive:true,position:{x:3,y:floor,z:0},crouching:!crouching});
    const human = target('OPS-0',true), bot = target('OPS-1',false);
    const state = {phase:'live',elapsed:0,players:[human,bot]};
    const hits = [];
    G.matchRounds.state = state;
    G.matchRounds.human = human;
    G.player.pos.copy(human.position);
    G.player.crouching = human.crouching;
    G.player.eye.set(3,floor+1.68,0);
    G.enemies.list.push({alive:true, pos:new Vector3().copy(bot.position), roundActor:bot});
    G.cpCombat = {
      damagePlayer(amount,origin,options) { hits.push(['solo human',amount,options]); },
      damageEnemy(enemy,amount,point,direction,group,options) { hits.push(['solo bot',amount,options]); },
    };
    const multiplayer = createRoundEquipment({
      physics, match:{state,getPlayer:id=>state.players.find(p=>p.id===id)},
      getAI:()=>({grenadeDetonated(){}}), hearing:{emit(){},surfaceAt:()=>'concrete'}, eyeHeight:()=>1.68,
      resolveDamage(actor,amount,owner,options) { hits.push([actor.human?'network human':'network bot',amount,options]); },
    });
    for (const equipment of [solo,multiplayer]) {
      const owner = {id:'MRC-0', alive:true, position:{x:0,y:floor,z:0}, grenades:{frag_grenade:1}};
      assert.ok(equipment.throwRoundGrenade('frag_grenade',owner,new Vector3(0,floor,0)));
    }
    for (let i=0; i<100; ++i) {
      // Use the posture at detonation, including a change during the fuse.
      if (i===60) human.crouching = bot.crouching = G.player.crouching = crouching;
      solo.update(1/60);
      multiplayer.update(1/60);
      state.elapsed+=1/60;
    }
    assert.equal(log('detonate').length,1);
    assert.equal(multiplayer.projectiles.length,0);
    const point = new Vector3(3,floor+(crouching ? .4 : .8),0);
    const distance = point.distanceTo(log('detonate')[0].data.position);
    const expected = 100*(1-distance/8.89);
    assert.deepEqual(hits.map(([who])=>who).sort(),exposed ? ['network bot','network human','solo bot','solo human'] : []);
    for (const [who,amount,options] of hits) {
      assert.ok(Math.abs(amount-expected)<1e-9,who);
      assert.equal(options.armorRatio,.5);
      assert.equal(options.type,'frag_grenade');
      assert.equal(options.ownerId,'MRC-0');
    }
  });
}

test('Solid cover still blocks frags and leaves C4 blast falloff unchanged', () => {
  const physics = arena(1);
  const origin = new Vector3(0,floor+.05,0), target = new Vector3(3,floor+.8,0);
  const {heDamage,heRadius,bombDamage,bombRadius} = CPEquipmentRules;
  assert.equal(blastAt(physics,origin,target,heDamage,heRadius,'frag_grenade'),0);
  assert.equal(blastAt(physics,origin,target,bombDamage,bombRadius,'c4'),bombDamage*(1-origin.distanceTo(target)/bombRadius));
});

test('The same flash creates equal sight and scoring windows in both hosts, including takeover', t => {
  const physics = arena(0);
  const {G, equipment:solo, log} = soloEquipmentFixture(t,{match:true,physics});
  const operator = human => ({id:human?'OPS-0':'OPS-1',alive:true,human,
    position:{x:0,y:floor,z:6},yaw:Math.PI,pitch:-.25});
  const [player,bot,humanSeat,botSeat] = [true,false,true,false].map(operator);
  const state = {phase:'live',elapsed:0,players:[humanSeat,botSeat]};
  G.matchRounds.state = state;
  G.matchRounds.human = player;
  G.player.pos.copy(player.position);
  G.player.yaw = 0;
  G.player.eye.copy(G.player.pos).add(new Vector3(0,1.68,0));
  G.camera.rotation.x = player.pitch;
  G.enemies.list.push({alive:true, pos:G.player.pos.clone(), flashEye:G.player.eye.clone(), yaw:bot.yaw, roundActor:bot});
  const multiplayer = createRoundEquipment({
    physics, match:{state,getPlayer:id=>state.players.find(p=>p.id===id)},
    getAI:()=>({grenadeDetonated(){}}), hearing:{emit(){},surfaceAt:()=>'concrete'}, eyeHeight:()=>1.68,
  });
  for (const equipment of [solo,multiplayer]) {
    const owner = {id:'MRC-0',alive:true,position:{x:0,y:floor,z:0},grenades:{stun_grenade:1}};
    assert.ok(equipment.throwRoundGrenade('stun_grenade',owner,new Vector3(0,floor,0)));
  }
  for (let i=0;i<100;i++) {
    solo.update(1/60);
    multiplayer.update(1/60);
    state.elapsed+=1/60;
  }
  assert.equal(log('detonate').length,1);
  assert.ok(player.visionBlockedUntil>state.elapsed);
  assert.ok(player.blindedUntil>player.visionBlockedUntil);
  for (const actor of [bot,humanSeat,botSeat]) {
    assert.ok(Math.abs(player.visionBlockedUntil - actor.visionBlockedUntil)<1e-9);
    assert.ok(Math.abs(player.blindedUntil - actor.blindedUntil)<1e-9);
  }
  const before = solo.state().flash.opacity;
  G.matchRounds.human = bot;
  solo.adoptOperator(bot);
  assert.ok(Math.abs(before-solo.state().flash.opacity)<1e-9);
});
