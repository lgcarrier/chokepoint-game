import assert from 'node:assert/strict';
import test from 'node:test';
import { addTrianglePhysics } from '../engine/physics.js';
import { createBoxPhysics } from '../engine/simulation/collision.js';
import { createDefusalBotObjectives } from '../engine/bots/defusal.js';

const world = { bounds:[0,11,0,11], min:[0,-4,0], max:[11,6,11] };
function arena(cellSize = 1) {
  const p = addTrianglePhysics(createBoxPhysics(world, {cellSize}), 1.8);
  p.addBox([0,-1,0],[11,0,11]);
  p.addBox([4,0,4],[7,2,7]);
  p.build();
  return p;
}
const from = {x:1.5,y:0,z:5.5}, to = {x:9.5,y:0,z:5.5};
const upper = {x:5.5,y:0,z:3.5}, lower = {...upper,z:7.5};
const route = (p, options) => p.nav.findPath(from,to,options)?.map(q=>Math.floor(q.z));

test('equal routes keep the same order through tactical searches and a graph rebuild', () => {
  const p = arena();
  const south = [6,7,7,7,7,7,6,5], north = [4,3,3,3,3,3,4,5];
  assert.deepEqual(route(p),south);
  assert.deepEqual(route(p,{lanePenalty:{...lower,radius:4}}),north);
  assert.deepEqual(route(p,{avoid:lower}),north);
  assert.deepEqual(route(p,{avoid:upper}),south);
  assert.deepEqual(route(p,{profile:'fast'}),south);
  assert.deepEqual(route(p),south);
  assert.equal(p.matchDebug.stats().navCacheHits,1);
  p.addBox([4,0,7],[7,2,9]);
  p.build();
  assert.deepEqual(route(p),north);
});

test('recycling danger costs never transfers another observer’s knowledge', () => {
  const p=arena();
  for(let i=0;i<140;i++) {
    const position=i%2 ? lower : upper;
    const path=route(p,{profile:'safe',knowledge:{id:i%2,revision:i,contacts:[{position}]}});
    assert.deepEqual(path,i%2 ? [4,3,2,1,1,1,1,1,2,3,4,5] : [6,7,8,9,9,9,9,9,8,7,6,5]);
  }
});

test('a moving door invalidates both successful and failed routes on a custom grid', () => {
  const p=arena(.7);
  const first=route(p);
  assert.deepEqual(first,[4,3,3,3,3,3,3,3,4,5,5]);
  const door=p.addMovingTriangles([5,0,0, 5,3,0, 5,3,11, 5,0,11],[0,1,2,0,2,3]);
  p.setTriangleNavigation(door,true);
  assert.equal(route(p),undefined);
  assert.equal(p.nav.lastSearchStatus,'unreachable');
  p.translateTriangles(door,[0,0,12]);
  assert.deepEqual(route(p),first);
});

test('floor and ceiling checks follow a capsule pushed outside its initial footprint', () => {
  function pushed(distantBoxes) {
    const p = addTrianglePhysics(createBoxPhysics(world));
    p.addBox([0,-1,0],[11,0,11]);
    p.addBox([2,0,2],[6,3,6]);
    p.addBox([6.1,0,2],[7,.2,6]);
    p.addBox([6.1,2.1,2],[7,3,6]);
    for(let i=0;i<distantBoxes;i++) p.addBox([0,0,i],[1,1,i+1]);
    const pos={x:5.4,y:.2,z:4}, vel={x:0,y:-1,z:0};
    const result=p.moveCapsule(pos,vel,1/60);
    return {pos,vel,result};
  }
  const original=pushed(0);
  assert.ok(original.pos.x>6 && original.result.hitWall && original.result.onGround);
  assert.equal(original.pos.y,.2);
  assert.deepEqual(pushed(10),original);
});

test('opening probes leave site history, regroup timing and team orders to the live roster', () => {
  function play(prepare) {
    const players=['OPS','MRC','MRC'].map((team,i)=>({
      id:String(i), team, alive:true, position:{x:i*10,y:0,z:0},
    }));
    const state={phase:'freeze',round:1,elapsed:0,players,objective:{kind:'defusal',carrier:'1'}};
    const map={spawns:{OPS:[players[0].position]},siteGoals:{A:{x:40,y:0,z:20},B:{x:-40,y:0,z:20}},
      staging:p=>[6,9,13].map(z=>({...p,z}))};
    let searches=0;
    const nav={estimate:()=>{searches++;return {reachable:true};}};
    const strategy=createDefusalBotObjectives({match:{state},map,seed:33,nav,tactical:true});
    if(prepare) {
      const before=structuredClone(state), probes=[];
      strategy.prepareSiteRoutes({estimate:()=>({reachable:false}),findPath:()=>{}},
        {chooseWatchPost:p=>probes.push(p)});
      assert.deepEqual(state,before);
      assert.equal(searches,0);
      assert.equal(probes.length,2);
    }
    state.phase='live';
    const decisions=[];
    for(let round=1;round<=10;round++) {
      state.round=round;
      for(const time of [6,9]) {
        state.elapsed=time;
        decisions.push(players.map((p,i)=>strategy.objective(p,i,players)));
      }
    }
    return {decisions,searches};
  }
  const live=play(false);
  assert.equal(live.decisions[0][1].role,'regroup');
  assert.equal(live.decisions[1][1].role,'plant');
  assert.deepEqual(play(true),live);
});
