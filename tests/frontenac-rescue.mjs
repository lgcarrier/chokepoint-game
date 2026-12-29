import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from '../vendor/three/three.module.min.js';
import { worlds } from '../maps/official/worlds.js';
import { quebecHostageCast } from '../maps/shared/quebec-hostages.js';
import { createFrontenacCollision, createFrontenacRoundMap } from '../maps/official/frontenac/frontenac-gameplay.js';
import { addTrianglePhysics } from '../engine/physics.js';
import { createBoxPhysics } from '../engine/simulation/collision.js';
import { createMatchRoundNav } from '../engine/bots/navigation.js';
import { createRescueBotObjectives } from '../engine/bots/rescue.js';
import { MATCH_ROUND_CONFIG } from '../engine/rules/config.js';
import '../engine/rules/buy.js';

const physics=addTrianglePhysics(createBoxPhysics(worlds.frontenac),1.8);
const game={physics,THREE:{Vector3},level:createFrontenacCollision(physics)};
const map=createFrontenacRoundMap(game,'hostage');

test('Frimas rescue reverses both teams at the vans and divides the captives between the Bastion and ballroom',()=>{
  const defusal=createFrontenacRoundMap(game,'defusal');
  const vip=createFrontenacRoundMap(game,'vip');
  assert.deepEqual(vip.spawns,defusal.spawns);
  assert.deepEqual(vip.buyZones,defusal.buyZones);
  assert.deepEqual(map.rescueGoal,vip.exits.S.goal);
  assert.equal(map.hostageCast,quebecHostageCast);
  assert.equal(map.id,'frontenac');
  assert.ok(CZ.contains(map.rescueZones[0],map.rescueGoal));
  assert.equal(map.sites,undefined);
  assert.equal(map.vipSpawn,undefined);
  for(const [team,side] of [['OPS','MRC'],['MRC','OPS']]){
    const positions=starts=>starts.map(({x,y,z})=>[x,y,z]).sort((a,b)=>a[0]-b[0]);
    assert.deepEqual(positions(map.spawns[team]),positions(defusal.spawns[side]));
    for(const spawn of map.spawns[team])assert.ok(map.buyZones[team].some(z=>CZ.contains(z,spawn)));
  }
  assert.deepEqual(map.hostages.map(({x,y,z})=>game.level.layout.at(x,z,y).id),
    ['bastion','ballroom','bastion','ballroom']);
});

// Exercise both approach routes and the return trip with live collision,
// follow distance and the round timer. Leave shooting out of this drill.
test('Frimas guards reach all five posts and OPS lead both pairs to the vans',()=>{
  const nav=createMatchRoundNav(game,map,{tactical:true});
  const hooks={
    movePlayer:nav.movePlayer,settlePlayer:nav.settle,lineOfSight:nav.lineOfSight,
    botControl(bot){
      const squad=match.alive(bot.team);
      const target=orders.objective(bot,squad.indexOf(bot),squad,{navStatus:nav.status(bot)});
      return {target,walking:target.walking};
    }
  };
  const match=CZ.createMatch({config:{...MATCH_ROUND_CONFIG,hostageSpeed:4.9},map,
    mode:'hostage',playerTeam:'spectator',seed:18,hooks});
  const orders=createRescueBotObjectives({match,map,nav,tactical:true});
  const {state}=match,{hostages}=state.objective,actors=[...state.players,...hostages];
  const dt=1/60;
  match.tick(dt,{},state.freezeRemaining);
  for(let i=0;i<match.config.mp_roundtime*60/dt&&state.phase==='live';i++){
    nav.beginFrame(actors);
    match.tick(dt);
    nav.separateActors(actors,dt);
  }
  assert.equal(state.score.OPS,1);
  assert.ok(hostages.every(h=>h.rescued&&CZ.contains(map.rescueZones[0],h.position)));
  for(const post of map.guardPositions)
    assert.ok(match.alive('MRC').some(p=>CZ.distance(p.position,post)<1));
});
