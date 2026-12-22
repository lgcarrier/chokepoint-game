// Long-form simulation check. Both human seats are driven through the same
// public input API a local host uses. No forced positions, kills or scores.
import assert from 'node:assert/strict';
import { createNodeMatch, timing } from './frimas-headless.mjs';
import { TICK_RATE } from '../engine/simulation/frimas.js';

for (const pair of [['OPS-0','OPS-1'],['OPS-0','MRC-1']]) {
  const game = createNodeMatch({seed:18, humans:pair});
  const {state} = game;
  const players = pair.map(id=>state.players.find(p=>p.id===id));
  const originalTeams = players.map(p=>p.team);
  const score = [], samples = [];
  const movement = new Set(), firing = new Set();
  const shotCount = id => Object.values(state.weaponStats[id] || {}).reduce((sum,row)=>sum+row.shots,0);
  const controllers = () => state.players.filter(p=>p.human).length;
  let round = 0, live = 0, firstTick = 0;
  let replaced = false, reclaimed = false;
  assert.equal(state.players.length,10);
  assert.equal(game.diagnostics().policy,null);
  assert.equal(game.diagnostics().ai.bots.length,8);
  while (state.phase!=='matchEnd') {
    assert.ok(game.tick<30*180*TICK_RATE,'Match must terminate');
    if (round!==state.round) {
      round=state.round;
      live=0;
      firstTick=game.tick;
      assert.equal(controllers(),2);
      for (const [i,actor] of players.entries()) {
        assert.ok(actor.alive && actor.health===100 && actor.human);
        assert.equal(actor.team===originalTeams[i],round<=15);
        if (round===1 || round===16) assert.equal(actor.money,800);
      }
    }
    const commands = {};
    if (state.phase==='freeze' && game.tick===firstTick) {
      for (const p of players) commands[p.id]={buy:'autobuy'};
    }
    if (state.phase==='live' || state.phase==='planted') {
      live++;
      if (round===1 && live===60) {
        game.setController(pair[1],'bot');
        replaced=true;
        assert.equal(game.diagnostics().ai.bots.length,9);
      }
      if (round===1 && live===180) {
        game.setController(pair[1],'human');
        reclaimed=true;
        assert.equal(game.diagnostics().ai.bots.length,8);
      }
      for (const p of players) {
        if (!p.human || !p.alive) continue;
        commands[p.id]={forward:live<=240?1:0,walk:live>180,fire:live%30===1,reload:live%450===0};
      }
    }
    const attempts = pair.filter(id=>commands[id]?.fire && !firing.has(id)).map(id=>[id,shotCount(id)]);
    const start = performance.now();
    game.step(commands);
    samples.push(performance.now()-start);
    for (const [id,before] of attempts) {
      if (shotCount(id)>before) firing.add(id);
    }
    if (state.phase==='roundEnd' && score.length<round) {
      assert.equal(state.score.OPS+state.score.MRC,round);
      score.push([round,state.winner,state.reason]);
    }
    for (const p of players) {
      if (p.human && p.alive && commands[p.id]?.forward && p.speed>.2) movement.add(p.id);
    }
  }
  const shots = {};
  for (const id of pair) {
    assert.ok(movement.has(id),id+' should move under human control');
    assert.ok(firing.has(id),id+' should fire under human control');
    shots[id]=shotCount(id);
  }
  assert.ok(score.length>=16 && score.length<=30 && (Math.max(state.score.OPS,state.score.MRC)===16 || score.length===30));
  assert.ok(replaced && reclaimed);
  const end = game.tick;
  game.step();
  assert.equal(game.tick,end);
  console.log(JSON.stringify({pair,rounds:score.length,score:state.score,ticks:end,shots,replaced,reclaimed,tickMs:timing(samples)}));
}
