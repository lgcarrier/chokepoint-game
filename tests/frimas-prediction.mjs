import assert from 'node:assert/strict';
import test from 'node:test';
import { createFrimasSimulation } from '../engine/simulation/frimas.js';
import { createFrimasWorld } from '../engine/simulation/frimas-world.js';
import { createMovementPrediction } from '../engine/simulation/prediction.js';

const {physics} = createFrimasWorld();
const seat = 'OPS-0';
const wire = value => JSON.parse(JSON.stringify(value));
function room() {
  const game = createFrimasSimulation({humans:[seat,'OPS-1']});
  const player = game.state.players.find(p=>p.id===seat);
  const prediction = createMovementPrediction(physics);
  while (game.state.phase==='freeze') game.step();
  function snapshot() {
    // Exercise the actual JSON boundary. A client has no references to
    // server vectors, contact history, player objects or the live match.
    const {id,alive,human,position,yaw,pitch,speed,walking,crouching,crouchBlend,onGround,weapon,scoped} = player;
    return wire({id,alive,human,position,yaw,pitch,speed,walking,crouching,crouchBlend,onGround,weapon,scoped,
      movement:game.movementState(seat)});
  }
  function reset() {
    const players = game.state.players.map(({id,human,alive,position,crouching})=>
      wire({id,human,alive,position,crouching}));
    return prediction.reset(snapshot(),players);
  }
  function advance(input = {}, ticks = 1) {
    for (let i=0;i<ticks;i++) {
      const actor=prediction.step(input);
      game.step({[seat]:input});
      assert.deepEqual(actor.position,player.position);
      assert.deepEqual(actor.vel,player.vel);
      for (const field of ['yaw','pitch','speed','onGround','walking','crouching','crouchBlend'])
        assert.equal(actor[field],player[field],field);
      assert.equal(actor.presentationEyeHeight,game.eyeHeight(seat));
    }
  }
  return {game,player,prediction,snapshot,reset,advance};
}

test('Replaying movement from mid-jump, airborne tuck and touchdown preserves eye and jump edges',()=>{
  const {player,reset,advance}=room();
  reset();
  advance({forward:1,yaw:0,pitch:.25,jump:true},9);
  reset();
  advance({forward:1,jump:true,crouch:true},6);
  assert.ok(player.crouching && !player.onGround);
  reset();
  advance({jump:true},30);
  assert.ok(player.onGround);
  reset();
  advance({jump:true},12);
  assert.ok(player.onGround,'A held jump must not retrigger after reconciliation');
  advance();
  advance({jump:true});
  assert.ok(!player.onGround);
});

test('A partial crouch, walk, diagonal acceleration, collision and braking replay exactly',()=>{
  const {reset,advance,player}=room();
  reset();
  advance({forward:1,right:-1,walk:true,crouch:true},15);
  assert.ok(player.ducking && !player.crouching);
  reset();
  advance({forward:1,crouch:true},11);
  assert.ok(player.crouching);
  advance({yaw:Math.PI,forward:1},65);
  assert.ok(player.position.z>=8.59 && player.position.z<8.60);
  reset();
  advance({right:1},6);
  advance({},15);
  assert.equal(player.speed,0);
});

test('The other human blocks prediction and owner history is discarded on seat transfer',()=>{
  const {game,player,prediction,reset,advance}=room();
  const other=game.state.players.find(p=>p.id==='OPS-1');
  other.position={...player.position,z:player.position.z+1};
  reset();
  advance({forward:1},18);
  assert.ok(Math.abs(other.position.z-player.position.z-.58)<1e-8);
  game.setController(seat,'bot');
  assert.equal(game.movementState(seat),null);
  assert.equal(reset(),null);
  assert.equal(prediction.step({forward:1}),null);
  game.setController(seat,'human');
  assert.ok(reset());
  advance({right:1},5);
});

test('Replaying a damaging fall repeatedly never mutates input snapshots, fires or applies damage',()=>{
  const {game,player,prediction,snapshot,reset,advance}=room();
  player.position={x:28,y:13.5,z:30};
  for (let i=0;i<42;i++) game.step();
  assert.ok(!player.onGround);
  const packet=snapshot(), before=structuredClone(packet);
  const ticks=game.tick, events=game.state.events.length;
  for (let n=0;n<3;n++) {
    prediction.reset(packet);
    for (let i=0;i<36;i++) prediction.step({fire:true,interact:true});
    assert.ok(prediction.actor.onGround);
    assert.deepEqual(packet,before);
  }
  assert.equal(game.tick,ticks);
  assert.equal(game.state.events.length,events);
  assert.equal(player.health,100);
  reset();
  advance({},36);
  assert.ok(player.health<100);
  assert.equal(game.state.events.filter(e=>e.type==='damage' && e.player===seat).length,1);
});
