import assert from 'node:assert/strict';
import test from 'node:test';
import { createFrimasSimulation, MAX_REWIND_TICKS } from '../engine/simulation/frimas.js';
import { MATCH_ROUND_CONFIG } from '../engine/rules/config.js';

const teams=['OPS','MRC'];
const roster=sizes=>teams.flatMap(team=>Array.from({length:sizes[team]},(_,i)=>team+'-'+i));

function goLive(game) {
  while (game.state.phase==='freeze' && game.tick<400) game.step();
  assert.equal(game.state.phase,'live');
}

for (let OPS=1;OPS<=5;OPS++) for (let MRC=1;MRC<=5;MRC++) {
  test('Frimas '+OPS+'v'+MRC+' spawns only the selected slots with a human on each side',()=>{
    const teamSizes=Object.freeze({OPS,MRC});
    const humans=['OPS-'+(OPS-1),'MRC-'+(MRC-1)];
    const game=createFrimasSimulation({teamSizes,humans});
    const {players,objective}=game.state;
    const expected=roster(teamSizes);
    assert.deepEqual(players.map(p=>p.id),expected);
    assert.deepEqual(players.filter(p=>p.human).map(p=>p.id),humans);
    assert.deepEqual(game.diagnostics().ai.bots.map(p=>p.id).sort(),expected.filter(id=>!humans.includes(id)).sort());
    assert.equal(players.find(p=>p.id===objective.carrier)?.team,'MRC');
    for (const p of players) {
      assert.equal(p.team,p.id.slice(0,3));
      assert.ok(p.alive && [p.position.x,p.position.y,p.position.z].every(Number.isFinite));
    }
    for (const side of teams) {
      const missing=side+'-'+teamSizes[side];
      assert.throws(()=>game.setController(missing,'human'),RangeError);
      assert.throws(()=>game.step({[missing]:{forward:1}}),RangeError);
    }
    assert.equal(game.tick,0);
    game.step(Object.fromEntries(humans.map(id=>[id,{buy:'ballistic_vest'}])));
    assert.ok(players.filter(p=>p.human).every(p=>p.armor===100));
  });
}

test('all ten Frimas operators move and fire on one tick with independent shot histories',()=>{
  const teamSizes={OPS:5,MRC:5};
  const humans=roster(teamSizes);
  const game=createFrimasSimulation({teamSizes,humans,maxRewindTicks:MAX_REWIND_TICKS});
  goLive(game);
  const {players}=game.state;
  assert.equal(game.diagnostics().ai.bots.length,0);
  const starts=players.map(p=>({z:p.position.z,ammo:p.ammo[p.weapon].ammo}));
  // Use the native spawn headings. Aim upward so no teammate blocks a shot.
  const commands=Object.fromEntries(humans.map((id,i)=>[id,{forward:1,pitch:.3+i*.03}]));
  for (let i=0;i<10;i++) game.step(commands);
  for (const id of humans) commands[id].fire=true;
  const views=Object.fromEntries(humans.map((id,i)=>[id,game.tick-i]));
  game.step(commands,views);
  const shots=game.state.events.filter(e=>e.type==='shot');
  assert.equal(shots.length,10);
  for (const [i,p] of players.entries()) {
    const direction=p.team==='OPS' ? 1 : -1;
    assert.ok((p.position.z-starts[i].z)*direction>.25,p.id+' did not move');
    assert.equal(p.ammo[p.weapon].ammo,starts[i].ammo-1);
    assert.equal(shots.find(e=>e.player===p.id)?.rewindTick,views[p.id]);
  }
});

test('asymmetric rosters keep seat ownership through halftime and bot handoffs',()=>{
  const teamSizes={OPS:2,MRC:5}, humans=['OPS-1','MRC-4'];
  const game=createFrimasSimulation({teamSizes,humans});
  const {state}=game;
  goLive(game);
  // Advance the round clock at the halftime boundary. The rules still
  // perform the side swap, equipment reset, C4 assignment and respawn.
  state.round=MATCH_ROUND_CONFIG.mp_halftime;
  state.remaining=.01;
  game.step();
  assert.equal(state.phase,'roundEnd');
  state.endRemaining=.01;
  game.step();
  assert.equal(state.phase,'freeze');
  assert.deepEqual(state.players.map(p=>p.id),roster(teamSizes));
  assert.deepEqual(state.players.filter(p=>p.human).map(p=>p.id),humans);
  assert.ok(state.players.every(p=>p.team!==p.id.slice(0,3)));
  assert.equal(state.players.find(p=>p.id===state.objective.carrier)?.team,'MRC');
  assert.equal(game.setController('MRC-4','bot'),true);
  assert.throws(()=>game.step({'MRC-4':{fire:true}}),RangeError);
  assert.equal(game.setController('MRC-4','human'),true);
  game.step({'MRC-4':{buy:'defusal_kit'}});
  assert.equal(state.players.find(p=>p.id==='MRC-4').hasDefusalKit,true);
});

test('team sizes and human assignments reject invalid and out-of-roster values',()=>{
  const valid={OPS:2,MRC:3};
  const invalid=[null,false,'5v5',[],{},{OPS:2},{MRC:3},{ops:2,mrc:3},{...valid,bots:true}];
  for (const side of teams) {
    for (const size of [0,-1,1.5,6,NaN,Infinity,'2',true,undefined])
      invalid.push({...valid,[side]:size});
  }
  for (const teamSizes of invalid) assert.throws(()=>createFrimasSimulation({teamSizes}),RangeError);
  for (const humans of [['OPS-2'],['MRC-3'],['MRC-2','MRC-2'],['OPS-0','MRC-4']])
    assert.throws(()=>createFrimasSimulation({teamSizes:valid,humans}),RangeError);
});
