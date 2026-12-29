import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from '../vendor/three/three.module.min.js';
import {worlds} from '../maps/official/worlds.js';
import {createLayout,addCollision} from '../maps/official/medina/layout.js';
import {roundMap} from '../maps/official/medina/gameplay.js';
import {addTrianglePhysics} from '../engine/physics.js';
import {createBoxPhysics} from '../engine/simulation/collision.js';
import {createMatchRoundNav} from '../engine/bots/navigation.js';
import {MATCH_ROUND_CONFIG} from '../engine/rules/config.js';
import '../engine/rules/buy.js';
import '../engine/rules/demolition.js';

const layout=createLayout(),physics=addTrianglePhysics(createBoxPhysics(worlds.medina),1.8);
addCollision(physics,layout);
const game={physics,THREE:{Vector3},level:{layout}};
const start=(map,playerTeam,seed=18,mode='defusal')=>CZ.createMatch({map,playerTeam,seed,mode,config:MATCH_ROUND_CONFIG});

for(const [variant,team,site,spawn] of [
  ['medina_gallery_hold','OPS','B',[77,4.8,18.8]],
  ['medina_rooftop_sweep','MRC','A',layout.spawns.MRC[0]]
])test('Medina mission '+variant+' reserves the human opening',()=>{
  const map=roundMap(game,false,variant),match=start(map,team),player=match.getPlayer('human');
  assert.deepEqual([map.missionTeam,map.targetSite],[team,site]);
  assert.deepEqual(Object.keys(map.sites),[site]);
  assert.ok(new Vector3(...spawn).distanceTo(player.position)<.001);
  assert.ok(match.buy('human',team==='OPS'?'defusal_kit':'smoke_grenade'));
  match.tick(1/60,{},match.state.freezeRemaining);
  map.onLive?.(match);
  const order=map.createOpening({match,site,seed:18,round:1})(player);
  if(team==='OPS')assert.ok(CZ.distance(order.position,player.position)<.001);
  else assert.deepEqual([match.state.objective.carrier,order.role],[player.id,'medina-bridge']);
});

test('Medina rescue reverses starts and both hostages reach the south gate',()=>{
  const map=roundMap(game,true),nav=createMatchRoundNav(game,map,{tactical:true});
  const {players,objective}=start(map,'OPS',18,'hostage').state;
  for(const p of players){
    assert.equal(p.position.y,p.team==='OPS'?0:2.5);
    assert.ok(map.buyZones[p.team].some(v=>CZ.contains(v,p.position)));
  }
  assert.equal(objective.hostages.length,2);
  for(const h of objective.hostages){
    h.leader='human';
    const safe=()=>map.rescueZones.some(v=>CZ.contains(v,h.position));
    assert.ok(CZ.contains(layout.buyZones.OPS[0],h.position));
    for(let i=0;i<2100&&!safe();i++)h.position=nav.movePlayer(h,map.rescueGoal,1/60,4.9);
    assert.ok(safe(),JSON.stringify(nav.status(h)));
  }
});

// Exercise every slot independently, without combat or teammate congestion.
for(const [site,seed,lanes] of [
  ['A',18,['west','west','west','bridge','bridge']],
  ['B',18,['souk','souk','souk','cellar','cellar']],
  ['B',17,Array(5).fill('cellar')]
])test('Medina defusal 2-1-2 against '+lanes.join('/'),()=>{
  const map=roundMap(game),match=start(map,'spectator',seed),{players,objective}=match.state;
  const nav=createMatchRoundNav(game,map,{tactical:true}),order=map.createOpening({match,site,seed,round:1});
  const posts=[],routes=[];
  assert.deepEqual(Object.keys(map.sites),['A','B']);
  for(const bot of players){
    bot.onGround=true;
    const {position,role}=order(bot),defender=bot.team==='OPS';
    if(defender)posts.push(position.x<32?'A':position.x>64?'B':'Mid');
    else routes.push(role.replace('medina-',''));
    for(let i=0;i<2100;i++){
      const target=order(bot,{navStatus:nav.status(bot)});
      if(!target||defender&&CZ.distance(bot.position,position)<1.25)break;
      bot.position=nav.movePlayer(bot,target.position,1/60,5.38);
    }
    assert.notEqual(nav.status(bot).state,'failed');
    if(defender)assert.ok(CZ.distance(bot.position,position)<1.25);
    else assert.deepEqual([match.mode.siteFor(bot),order(bot)],[site,null],role);
  }
  assert.deepEqual(posts.sort(),['A','A','B','B','Mid']);
  assert.deepEqual(routes,lanes);
  objective.planted=true;
  for(const bot of players)assert.equal(order(bot),null);
});
