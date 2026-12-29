import assert from 'node:assert/strict';
import test from 'node:test';
import { createNodeMatch } from '../tools/frimas-headless.mjs';
import { expected, verifyRun } from '../tools/frimas-parity.mjs';
import { TICK_RATE } from '../engine/simulation/frimas.js';
import { MATCH_ROUND_CONFIG } from '../engine/rules/config.js';
import { createFrimasWorld } from '../engine/simulation/frimas-world.js';
import { Vector3 } from '../vendor/three/three.module.min.js';

const round = (seed,policy='scripted') =>
  verifyRun(expected().cases.find(r=>r.seed===seed && r.policy===policy)).result;

test('Frimas rejects unseeded, out-of-range and unsupported runs', () => {
  for (const seed of [0,-1,1.5,2**32,NaN]) assert.throws(()=>createNodeMatch({seed}),RangeError);
  assert.throws(()=>createNodeMatch({policy:'random'}),RangeError);
});

test('Two rooms share no roster, controller, navigation or clock state', () => {
  assert.equal(typeof window,'undefined');
  assert.equal(typeof document,'undefined');
  const a = createNodeMatch({seed:1}), b = createNodeMatch({seed:1});
  assert.equal(a.state.players.length,10);
  for (const team of ['OPS','MRC']) {
    assert.equal(a.state.players.filter(p=>p.team===team && !p.human).length,5);
  }
  assert.notEqual(a.state.players[0].position,b.state.players[0].position);
  for (let i=0;i<600;i++) {
    a.step();
    if (i%2===0) b.step();
  }
  assert.equal(a.state.phase,'live');
  assert.equal(b.state.phase,'freeze');
  assert.equal(b.tick,300);
  for (let i=0;i<300;i++) b.step();
  assert.deepEqual(b.state.players,a.state.players);
  assert.deepEqual(b.state.events,a.state.events);
});

test('Seed 1 preserves the opening knife run and first shot, then interrupts a B defuse', () => {
  const {events,snapshots} = round(1);
  const runner = snapshots.find(s=>s.tick===420).players.find(p=>p.id==='MRC-0');
  assert.deepEqual([runner.weapon,runner.position],['combat_knife',[47.123,-7,98.875]]);
  const spawn = snapshots.find(s=>s.tick===600).players[0];
  assert.deepEqual([spawn.position,spawn.money,spawn.ammo],[[27.728,6.5,21.747],150,12]);
  const shot = events.find(e=>e.type==='shot');
  assert.deepEqual([shot.tick,shot.player,shot.weapon,shot.target,shot.distance],
    [1137,'MRC-1','volk_9x19','OPS-1',208.077]);
  const actions = events.filter(e=>['plantStarted','planted','defuseStarted','defused'].includes(e.type));
  assert.deepEqual(actions.map(e=>[e.tick,e.type,e.site,e.player]),[
    [1984,'plantStarted','B','MRC-1'],[1984+3*TICK_RATE,'planted','B','MRC-1'],
    [3465,'defuseStarted','B','OPS-0'],
  ]);
  assert.equal(events.find(e=>e.type==='death'&&e.player==='OPS-0').tick,3674);
});

test('Seed 4 loses four A planters before they can finish', () => {
  const {events,reason} = round(4);
  const actions = events.filter(e=>e.type==='plantStarted'||e.type==='planted');
  assert.deepEqual(actions.map(e=>[e.tick,e.type,e.site,e.player]),[
    [1314,'plantStarted','A','MRC-1'],[1972,'plantStarted','A','MRC-3'],
    [2334,'plantStarted','A','MRC-2'],[2585,'plantStarted','A','MRC-0'],
  ]);
  for (const {tick,player} of actions) {
    const death = events.find(e=>e.type==='death' && e.player===player);
    assert.ok(death.tick>tick && death.tick<tick+3*TICK_RATE);
  }
  assert.equal(reason,'elimination');
  assert.ok(!events.some(e=>e.type==='bombExploded'));
});

test('Seed 3 completes a fresh three-second plant at A after an interruption', () => {
  const {events,reason} = round(3);
  const actions = events.filter(e=>e.type==='plantStarted'||e.type==='planted');
  assert.deepEqual(actions.map(e=>[e.tick,e.type,e.site,e.player]),[
    [1945,'plantStarted','A','MRC-1'],
    [2252,'plantStarted','A','MRC-2'],[2252+3*TICK_RATE,'planted','A','MRC-2'],
  ]);
  assert.equal(reason,'elimination');
});

test('Seed 7 completes the five-second B defuse with a kit', () => {
  const {events} = round(7);
  const actions = events.filter(e=>['plantStarted','planted','defuseStarted','defused'].includes(e.type));
  assert.deepEqual(actions.map(e=>[e.tick,e.type,e.site,e.player]),[
    [1962,'plantStarted','B','MRC-1'],[1962+3*TICK_RATE,'planted','B','MRC-1'],
    [3060,'defuseStarted','B','OPS-4'],[3060+5*TICK_RATE,'defused','B','OPS-4'],
  ]);
});

test('Seed 22 completes the ten-second B defuse without a kit', () => {
  const {events} = round(22);
  const actions = events.filter(e=>['plantStarted','planted','defuseStarted','defused'].includes(e.type));
  assert.deepEqual(actions.map(e=>[e.tick,e.type,e.site,e.player]),[
    [1445,'plantStarted','B','MRC-1'],[1445+3*TICK_RATE,'planted','B','MRC-1'],
    [2999,'defuseStarted','B','OPS-4'],[2999+10*TICK_RATE,'defused','B','OPS-4'],
  ]);
});

test('Seed 9 restarts the A defuse with a five-second kit after an interruption', () => {
  const {events} = round(9);
  const actions = events.filter(e=>['plantStarted','planted','defuseStarted','defused'].includes(e.type));
  assert.deepEqual(actions.map(e=>[e.tick,e.type,e.site,e.player]),[
    [1573,'plantStarted','A','MRC-2'],[1573+3*TICK_RATE,'planted','A','MRC-2'],
    [2071,'defuseStarted','A','OPS-1'],
    [2772,'defuseStarted','A','OPS-4'],[2772+5*TICK_RATE,'defused','A','OPS-4'],
  ]);
  assert.equal(events.find(e=>e.type==='death'&&e.player==='OPS-1').tick,2413);
});

test('Seed 21 lets the 35-second B fuse expire', () => {
  const {events,reason} = round(21);
  const times = ['planted','bombExploded'].map(type=>events.find(e=>e.type===type && e.site==='B').tick);
  assert.deepEqual(times,[2142,2142+35*TICK_RATE]);
  assert.ok(!events.some(e=>e.type==='defuseStarted'));
  assert.equal(reason,'bomb exploded');
});

test('V3-B runs all ten seats from the packaged weights and matches the seed 2 browser round', () => {
  round(2,'ml');
});

test('Shot traces follow the physical stance and stop at the first exposed actor', () => {
  const actors = [0,5,10].map(z=>({id:String(z),alive:true,position:{x:0,y:0,z}}));
  const state = {players:actors,objective:{}};
  const volumes = CZ.createRoundHitVolumes({Vector3},()=>({state}));
  volumes.reset();
  const trace = (height,range=12) =>
    volumes.raycast(new Vector3(0,height,0),new Vector3(0,0,1),range,actors[0].id);
  for (const [y,part] of [[1.62,'head'],[1.22,'chest'],[.85,'stomach'],[.52,'leg']]) {
    const hit = trace(y);
    assert.equal(hit.actor,actors[1]);
    assert.equal(hit.part,part);
  }
  actors[1].crouching = true;
  for (let i=0;i<6;i++) volumes.update(1/TICK_RATE);
  assert.equal(trace(1.62,8),null);
  assert.equal(trace(1.62).actor,actors[2]);
  assert.equal(trace(.85).part,'chest');
  assert.equal(trace(1.10).part,'head');
});

test('Frimas cancels a displaced defuse and explosion wins an exact 35-second fuse tie', () => {
  const {map} = createFrimasWorld();
  const match = CZ.createMatch({config:MATCH_ROUND_CONFIG, mode:'defusal', map, seed:1,
    playerTeam:'spectator', hooks:{stationaryDefuse:true}});
  const {state,mode} = match, o = state.objective;
  const carrier = match.getPlayer(o.carrier), player = match.alive('OPS')[0];
  carrier.position = {...map.siteGoals.A};
  state.phase = 'live';
  const plant = {[carrier.id]:{interact:true}};
  for (let i=0;i<3*TICK_RATE;i++) mode.update(1/TICK_RATE,plant);
  assert.equal(state.phase,'planted');
  assert.equal(o.fuse,35);
  player.position = {...map.siteGoals.A};
  player.hasDefusalKit = false;
  const use = {[player.id]:{interact:true}};
  mode.update(1/TICK_RATE,use);
  assert.equal(o.required,10);
  player.position.x+=.002;
  mode.update(1/TICK_RATE,use);
  assert.equal(o.actor,null);
  assert.equal(o.progress,0);
  // Two ticks have elapsed since planting. Start the final attempt with
  // exactly the ten seconds a defender without a kit would need.
  for (let i=2;i<25*TICK_RATE;i++) mode.update(1/TICK_RATE,{});
  assert.ok(Math.abs(o.fuse-10)<1e-9);
  for (let i=0;i<10*TICK_RATE-1;i++) mode.update(1/TICK_RATE,use);
  assert.equal(o.resolution,null);
  mode.update(1/TICK_RATE,use);
  assert.equal(o.resolution,'exploded');
  assert.equal(state.events.filter(e=>e.type==='bombExploded').length,1);
  assert.equal(state.score.MRC,1);
  assert.equal(state.events.some(e=>e.type==='defused'),false);
});
