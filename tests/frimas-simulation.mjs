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

test('Seed 1 preserves opening movement, first shot, interrupted plant and B kit defuse', () => {
  const {events,snapshots} = round(1);
  const spawn = snapshots.find(s=>s.tick===600).players[0];
  assert.deepEqual([spawn.position,spawn.money,spawn.ammo],[[27.728,6.5,21.747],150,12]);
  const shot = events.find(e=>e.type==='shot');
  assert.deepEqual([shot.tick,shot.player,shot.weapon,shot.target,shot.distance],
    [1079,'OPS-1','rh_45_covert','MRC-2',2.38]);
  const actions = events.filter(e=>['plantStarted','planted','defuseStarted','defused'].includes(e.type));
  assert.deepEqual(actions.map(e=>[e.tick,e.type,e.site,e.player]),[
    [1963,'plantStarted','B','MRC-1'],[2680,'plantStarted','B','MRC-3'],
    [2860,'planted','B','MRC-3'],[4200,'defuseStarted','B','OPS-4'],[4500,'defused','B','OPS-4'],
  ]);
});

test('Seed 17 preserves a three-second A plant before elimination', () => {
  const {events,reason} = round(17);
  const times = ['plantStarted','planted'].map(type=>events.find(e=>e.type===type && e.site==='A').tick);
  assert.deepEqual(times,[2203,2203+3*TICK_RATE]);
  assert.equal(reason,'elimination');
  assert.ok(!events.some(e=>e.type==='bombExploded'));
});

test('Seed 7 preserves a three-second B plant and 35-second fuse despite a defuse attempt', () => {
  const {events} = round(7);
  const times = ['plantStarted','planted','defuseStarted','bombExploded'].map(type=>events.find(e=>e.type===type && e.site==='B').tick);
  assert.deepEqual(times,[1989,1989+3*TICK_RATE,3335,1989+38*TICK_RATE]);
});

test('V3-B runs all ten seats from the packaged weights and matches the seed 2 browser round', () => {
  round(2,'ml');
});

test('Shot traces follow the animated stance and stop at the first exposed actor', () => {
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
  assert.equal(trace(.85).part,'head');
});

test('Frimas cancels a displaced defuse and explosion wins an exact fuse tie', () => {
  const {map} = createFrimasWorld();
  const match = CZ.createMatch({config:MATCH_ROUND_CONFIG, mode:'defusal', map, seed:1,
    playerTeam:'spectator', hooks:{stationaryDefuse:true}});
  const {state,mode} = match, o = state.objective;
  const player = match.alive('OPS')[0];
  player.position = {...map.siteGoals.A};
  player.hasDefusalKit = false;
  Object.assign(o,{site:'A',planted:true,carrier:null,position:{...player.position},fuse:35});
  state.phase = 'planted';
  const use = {[player.id]:{interact:true}};
  mode.update(1/TICK_RATE,use);
  assert.equal(o.required,10);
  player.position.x+=.002;
  mode.update(1/TICK_RATE,use);
  assert.equal(o.actor,null);
  assert.equal(o.progress,0);
  o.fuse=10;
  for (let i=0;i<10*TICK_RATE;i++) mode.update(1/TICK_RATE,use);
  assert.equal(o.resolution,'exploded');
  assert.equal(state.score.MRC,1);
  assert.equal(state.events.some(e=>e.type==='defused'),false);
});
