import assert from 'node:assert/strict';
import test from 'node:test';
import { Vector3 } from '../vendor/three/three.module.min.js';
import { CPWeaponRules } from '../engine/combat/firearms.js';
import { createFrimasSimulation, MAX_REWIND_TICKS } from '../engine/simulation/frimas.js';

const ops = 'OPS-0', merc = 'MRC-1';
const origin = new Vector3(0,1.62,0), forward = new Vector3(0,0,1);
function fixture() {
  const players = [0,5,10].map((z,i)=>({
    id:[ops,merc,'MRC-2'][i], human:i===0, alive:true, position:{x:0,y:0,z},
  }));
  const state = {players, objective:{}};
  const volumes = CZ.createRoundHitVolumes({Vector3},()=>({state}));
  volumes.reset();
  function shot(tick) {
    volumes.setShotTicks({[ops]:tick});
    return volumes.rewindShot(ops);
  }
  return {volumes,shot,players};
}

test('Fractional view ticks interpolate target positions and animated stance without moving live bodies',()=>{
  const {volumes,shot,players} = fixture();
  const [,near,far] = players;
  near.position.x = -.3;
  volumes.record(99,4);
  near.position.x = .3;
  near.crouching = true;
  volumes.update(.1);
  volumes.record(100,4);
  const before = structuredClone(players);
  const half = shot(99.5);
  assert.equal(half.raycast(origin,forward).actor,far);
  // Halfway between standing and crouching, the head spans 1.195–1.5444 m.
  assert.equal(half.raycast(new Vector3(0,1.18,0),forward,6)?.part,'chest');
  const hit = half.raycast(new Vector3(0,1.4,0),forward);
  assert.equal(hit.actor,near);
  assert.equal(hit.part,'head');
  assert.equal(hit.point.z,5-.18);
  assert.equal(volumes.raycast(origin,forward,12,ops).actor,far);
  assert.deepEqual(players,before);
});

test('A past profile exposes the front of the head and clears the back in either stance',()=>{
  const {volumes,shot,players} = fixture();
  const target = players[1];
  for (const [crouching,y,tick] of [[false,1.62,30],[true,1.10,32]]) {
    target.crouching = crouching;
    target.yaw = Math.PI/2;
    volumes.update(.1);
    volumes.record(tick,4);
    target.yaw = -Math.PI/2;
    volumes.record(tick+1,4);
    const east = shot(tick), west = shot(tick+1);
    for (const sign of [-1,1]) {
      const from = new Vector3(sign*.22,y,0);
      const front = (sign>0 ? east : west).raycast(from,forward,6);
      assert.equal(front?.actor,target);
      assert.equal(front.part,'head');
      assert.equal((sign>0 ? west : east).raycast(from,forward,6),null);
    }
    assert.equal(target.yaw,-Math.PI/2);
  }
});

test('Fractional yaw takes the short arc across ±π while the live target faces +Z',()=>{
  const {volumes,shot,players} = fixture();
  const target = players[1];
  target.yaw = Math.PI-.7;
  volumes.record(70,4);
  target.yaw = -Math.PI+.7;
  volumes.record(71,4);
  target.yaw = 0;
  const past = shot(70.5);
  const east = new Vector3(1,0,0);
  const front = new Vector3(-5,1.62,5-.22), back = new Vector3(-5,1.62,5+.22);
  const hit = past.raycast(front,east,6);
  assert.equal(hit?.part,'head');
  assert.equal(past.raycast(back,east,6),null);
  assert.equal(volumes.raycast(front,east,6,ops),null);
  assert.equal(volumes.raycast(back,east,6,ops)?.part,'head');
  assert.equal(target.yaw,0);
  target.yaw = Math.PI;
  assert.ok(Math.abs(hit.dist-volumes.raycast(front,east,6,ops).dist)<1e-8);
});

test('A past body must still be alive for every pellet, and an absent body cannot be resurrected',()=>{
  const {volumes,shot,players} = fixture();
  const [,near,far] = players;
  volumes.record(40,4);
  near.position.x = 3;
  volumes.record(41,4);
  volumes.setShotTicks({[ops]:40,[merc]:41});
  const past = volumes.rewindShot(ops);
  assert.equal(past.raycast(origin,forward).actor,near);
  assert.equal(volumes.rewindShot(merc).tick,41);
  assert.equal(volumes.rewindShot(far.id),undefined);
  near.alive = false;
  assert.equal(past.raycast(origin,forward).actor,far);
  assert.equal(past.raycast(origin,forward,7),null);
  volumes.record(42,4);
  near.alive = true;
  near.position.x = 0;
  assert.equal(shot(42).raycast(origin,forward).actor,far);
});

test('The history window expires, rejects invalid times and clears across gaps and round resets',()=>{
  const {volumes,shot} = fixture();
  assert.equal(shot(0),undefined);
  for (let i=0; i<=60; i++) volumes.record(i,MAX_REWIND_TICKS);
  assert.equal(shot(45).tick,45);
  assert.equal(shot(60).tick,60);
  for (const at of [44.99,60.1,-1,null,'55',NaN,Infinity]) assert.equal(shot(at),undefined);
  volumes.record(62,MAX_REWIND_TICKS);
  assert.equal(shot(60),undefined);
  assert.equal(shot(62).tick,62);
  volumes.reset();
  assert.equal(shot(62),undefined);
  for (const maxRewindTicks of [-1,.5,16,NaN]) {
    assert.throws(()=>createFrimasSimulation({maxRewindTicks}),RangeError);
  }
});

// A real Frimas round. Place the two players on the boardwalk, then let the
// target run across the shot line for 150 ms using ordinary movement inputs.
function boardwalk({weapon, crypt=false, maxRewindTicks=15}={}) {
  const game = createFrimasSimulation({seed:18,humans:[ops,merc],maxRewindTicks});
  if (weapon) game.step({[ops]:{weapon}});
  while (game.state.phase==='freeze') game.step();
  const shooter = game.state.players.find(p=>p.id===ops);
  const target = game.state.players.find(p=>p.id===merc);
  Object.assign(shooter.position,{x:crypt?54:53,y:5.5,z:54});
  Object.assign(target.position,{x:crypt || weapon==='combat_knife'?54:58,y:crypt?-1.5:5.5,z:54});
  game.step();
  const observed = game.tick;
  for (let i=0; i<9; i++) game.step({[merc]:{yaw:0,forward:1}});
  assert.ok(target.position.z > 54.4);
  function fire(at,pitch=0) {
    game.step({[ops]:{yaw:Math.PI/2,pitch,fire:true}}, {[ops]:at});
    return game.state.events.findLast(e=>e.type==='shot' && e.player===ops);
  }
  return {game,shooter,target,observed,fire};
}

test('An authorized historical shot hits a crossing player missed by live and stale rays',()=>{
  for (const history of [0,8,15]) {
    const {game,shooter,target,observed,fire} = boardwalk({maxRewindTicks:history});
    assert.throws(()=>game.validateInput(ops,{fire:true,rewindTick:observed}),TypeError);
    const shot = fire(observed);
    assert.equal(shooter.ammo[shooter.weapon].ammo,11);
    assert.ok(target.position.z>54.4);
    if (history===15) {
      assert.equal(shot.rewindTick,observed);
      assert.equal(shot.target,merc);
      assert.equal(target.health,0);
      assert.equal(shooter.kills,1);
      assert.equal(game.state.objective.carrier,null);
    } else {
      assert.equal(shot.rewindTick,undefined);
      assert.equal(shot.target,null);
      assert.equal(target.health,100);
    }
  }
});

for (const {pose,crouch,rewind,group} of [
  {pose:'crouching',crouch:true,rewind:false,group:'head'},
  {pose:'standing after crouching, with rewind',crouch:false,rewind:true,group:'head'},
  {pose:'standing after crouching, without rewind',crouch:false,rewind:false,group:'chest'},
]) {
  test(`A Frimas shot aimed at 1.10 m hits the ${group} of a human target (${pose})`,()=>{
    const opponent = 'MRC-0';
    const game = createFrimasSimulation({seed:18, humans:[ops,opponent],
      teamSizes:{OPS:1,MRC:1}, maxRewindTicks:MAX_REWIND_TICKS});
    while (game.state.phase==='freeze') game.step();
    const [shooter,target] = game.state.players;
    Object.assign(shooter.position,{x:53,y:5.5,z:54});
    Object.assign(target.position,{x:58,y:5.5,z:54});
    // The crouched head leans forward of the feet. Face the shooter for
    // this centre-line stance test. The profile test below aims off axis.
    const yaw = -Math.PI/2;
    for (let i=0; i<35; i++) game.step({[opponent]:{crouch:true,yaw}});
    assert.equal(target.crouching,true);
    const observed = game.tick;
    for (let i=0; i<3; i++) game.step({[opponent]:{crouch,yaw}});
    assert.equal(target.crouching,crouch);
    const pitch = Math.atan2(1.10-game.eyeHeight(ops),5);
    game.step({[ops]:{yaw:Math.PI/2,pitch,fire:true}, [opponent]:{crouch,yaw}},
      rewind ? {[ops]:observed} : undefined);
    const shot = game.state.events.findLast(e=>e.type==='shot' && e.player===ops);
    assert.equal(shot.rewindTick,rewind ? observed : undefined);
    assert.equal(shot.target,opponent);
    const damage = game.state.events.findLast(e=>e.type==='damage' && e.player===opponent);
    assert.equal(damage.hitgroup,group);
    const base = CPWeaponRules.damageAtDistance(CZ.weaponProfile(shot.weapon),shot.distance);
    assert.equal(damage.amount,base*(group==='head' ? 4 : 1));
  });
}

test('Rewind tracks the facing of a stationary crouching human through a half turn',()=>{
  const opponent = 'MRC-0';
  for (const rewind of [false,true]) {
    const game = createFrimasSimulation({seed:18, humans:[ops,opponent],
      teamSizes:{OPS:1,MRC:1}, maxRewindTicks:MAX_REWIND_TICKS});
    while (game.state.phase==='freeze') game.step();
    const [shooter,target] = game.state.players;
    // A shot parallel to +X passes 22 cm in front of a target facing +Z.
    Object.assign(shooter.position,{x:53,y:5.5,z:54.22});
    Object.assign(target.position,{x:58,y:5.5,z:54});
    for (let i=0; i<35; i++) game.step({[opponent]:{crouch:true,yaw:0}});
    assert.equal(target.crouching,true);
    assert.equal(target.yaw,0);
    const observed = game.tick;
    const turn = {crouch:true,yaw:Math.PI};
    game.step({[opponent]:turn});
    const pitch = Math.atan2(1.10-game.eyeHeight(ops),5);
    game.step({[ops]:{yaw:Math.PI/2,pitch,fire:true},[opponent]:turn},rewind ? {[ops]:observed} : undefined);
    const shot = game.state.events.findLast(e=>e.type==='shot' && e.player===ops);
    assert.equal(shot.rewindTick,rewind ? observed : undefined);
    assert.equal(shot.target,rewind ? opponent : null);
    const damage = game.state.events.findLast(e=>e.type==='damage' && e.player===opponent);
    assert.equal(damage?.hitgroup,rewind ? 'head' : undefined);
    assert.equal(target.yaw,Math.PI);
  }
});

test('Rewound hitgroups resolve damage against current armor and positions',()=>{
  const {target,observed,fire} = boardwalk();
  target.armor = 100;
  const shot = fire(observed,Math.atan2(-.46,5));
  assert.equal(shot.target,merc);
  assert.ok(target.health<100 && target.health>80);
  assert.ok(target.armor<100);
  assert.ok(target.position.z>54.4);
});

test('A historical head below the Frimas boardwalk is still behind solid cover',()=>{
  const {target,observed,fire} = boardwalk({crypt:true});
  const shot = fire(observed,-Math.PI/2);
  assert.equal(shot.rewindTick,observed);
  assert.equal(shot.contact,'world');
  assert.ok(shot.distance<1.7);
  assert.equal(target.health,100);
});

test('A knife swing tests current reach even when the host supplies an older view tick',()=>{
  const {target,observed,fire} = boardwalk({weapon:'combat_knife'});
  target.position.x = 58;
  const shot = fire(observed);
  assert.equal(shot.rewindTick,undefined);
  assert.equal(shot.contact,'miss');
  assert.equal(target.health,100);
});
