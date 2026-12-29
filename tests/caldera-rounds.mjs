import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from '../vendor/three/three.module.min.js';
import { worlds } from '../maps/official/worlds.js';
import { createLayout,addCollision } from '../maps/official/caldera/layout.js';
import { roundMap,footstepResponse } from '../maps/official/caldera/gameplay.js';
import { addTrianglePhysics } from '../engine/physics.js';
import { createBoxPhysics } from '../engine/simulation/collision.js';
import { createMatchRoundNav } from '../engine/bots/navigation.js';
import { MATCH_ROUND_CONFIG } from '../engine/rules/config.js';
import { observeGameplaySound } from '../engine/simulation/sounds.js';
import '../engine/rules/buy.js';
import '../engine/rules/demolition.js';

const layout=createLayout(),physics=addTrianglePhysics(createBoxPhysics(worlds.caldera),1.8);
addCollision(physics,layout);
const game={physics,THREE:{Vector3},level:{layout}},map=roundMap(game);
const start=(map,playerTeam='spectator',seed=18,mode='defusal')=>
  CZ.createMatch({config:MATCH_ROUND_CONFIG,map,playerTeam,seed,mode});
const eye=p=>new Vector3(p.x,p.y+CZ.movement.standingEye,p.z);

test('Caldera missions reserve the rooftop watch and send the C4 through A Short',()=>{
  for(const [variant,team,site,spawn] of [
    ['caldera_rooftop_watch','OPS','B',[38,5,31]],
    ['caldera_cliff_breach','MRC','A',layout.spawns.MRC[0]]
  ]){
    const mission=roundMap(game,false,variant);
    assert.equal(mission.missionTeam,team);
    assert.deepEqual(Object.keys(mission.sites),[site]);
    assert.equal(mission.targetSite,site);
    const match=start(mission,team),player=match.getPlayer('human'),{x,y,z}=player.position;
    assert.deepEqual([x,y,z],spawn);
    assert.ok(match.buy('human',team==='OPS'?'defusal_kit':'smoke_grenade'));
    match.tick(1/60,{},match.state.freezeRemaining);
    mission.onLive?.(match);
    const orders=mission.createOpening({match,site,seed:18,round:1});
    if(team==='MRC'){
      assert.equal(match.state.objective.carrier,'human');
      assert.equal(orders(player).role,'caldera-short');
    }else{
      assert.deepEqual(orders(player).position,{x,y,z});
      const attackers=match.state.players.filter(p=>p.team==='MRC');
      assert.equal(attackers.filter(p=>orders(p).role==='caldera-vault').length,3);
    }
  }
  assert.equal(map.buyZones.OPS.length,1);
  assert.deepEqual(Object.keys(map.sites),['A','B']);
});

test('Caldera rescue swaps starts and both villagers can navigate to the harbor',()=>{
  const rescue=roundMap(game,true),match=start(rescue,'OPS',18,'hostage');
  for(const actor of match.state.players){
    assert.equal(actor.position.y,actor.team==='OPS'?0:5);
    assert.ok(rescue.buyZones[actor.team].some(z=>CZ.contains(z,actor.position)));
  }
  const hostages=match.state.objective.hostages;
  assert.equal(hostages.length,2);
  const nav=createMatchRoundNav(game,rescue,{tactical:true});
  for(const h of hostages){
    const safe=()=>rescue.rescueZones.some(z=>CZ.contains(z,h.position));
    assert.ok(!safe());
    for(let i=0;i<2100&&!safe();i++)h.position=nav.movePlayer(h,rescue.rescueGoal,1/60,4.9);
    assert.ok(safe(),JSON.stringify(nav.status(h)));
  }
});

// Exercise each slot in isolation with tactical steering, without gunfire or
// teammate congestion. The native planner takes over once the site is reached.
for(const [site,seed,lanes] of [
  ['A',18,['cliff','cliff','cliff','short','short']],
  ['B',17,['east','east','vault','vault','vault']],
  ['B',18,Array(5).fill('east')]
]){
  test('Caldera '+site+' opening through '+[...new Set(lanes)].join(' and '),()=>{
    const match=start(map,'spectator',seed),orders=map.createOpening({match,site,seed,round:1});
    const nav=createMatchRoundNav(game,map,{tactical:true});
    const posts=[],routes=[];
    for(const bot of match.state.players){
      bot.onGround=true;
      const {position,lookAt,role}=orders(bot),defender=bot.team==='OPS';
      if(defender){
        assert.ok(physics.lineOfSight(eye(position),eye(lookAt)));
        posts.push(position.x<30?'A':position.x>66?'B':'Mid');
      }else routes.push(role.replace('caldera-',''));
      for(let i=0;i<2100;i++){
        const target=orders(bot,{navStatus:nav.status(bot)});
        if(!target||defender&&CZ.distance(bot.position,position)<1.25)break;
        bot.position=nav.movePlayer(bot,target.position,1/60,5.38);
      }
      assert.notEqual(nav.status(bot).state,'failed');
      if(defender)assert.ok(CZ.distance(bot.position,position)<1.25);
      else assert.equal(match.mode.siteFor(bot),site);
    }
    assert.deepEqual(posts.sort(),['A','A','B','B','Mid']);
    assert.deepEqual(routes.sort(),lanes);
    match.state.objective.planted=true;
    for(const bot of match.state.players)assert.equal(orders(bot),null);
  });
}

test('Running above and below Mid gives distinct spatial cues and one bot stimulus per step',()=>{
  for(const [coords,radius,echo] of [
    [[49,0,90],19],[[38,4,36],22],[[48,3,48],20],[[48,-1.5,48],28,true],
    [[81,-2.5,53],28,true],[[81,3.5,22],28,true],[[81,3.5,28],20]
  ]){
    const event={type:'step',position:new Vector3(...coords),loudness:.88};
    const heard=[];
    map.playFootfall(event,e=>{
      assert.equal(e.audioMaterial,'stone');
      assert.equal(e.eqProfile,echo?'volcanic_cellar':undefined);
      observeGameplaySound({observeSound:cue=>heard.push(cue)},'live',e,e.position);
    });
    assert.deepEqual(heard.map(cue=>cue.radius),[radius]);
    map.playFootfall({...event,walking:true},()=>assert.fail('Audible walk'));
  }
});

test('The cellar response rings beyond the source, decays and leaves the outdoor take untouched',()=>{
  const ctx={createBuffer(numberOfChannels,length,sampleRate){
    const data=new Float32Array(length);
    return {numberOfChannels,length,sampleRate,getChannelData:()=>data};
  }};
  const hz=48000,source=ctx.createBuffer(1,480,hz);
  source.getChannelData(0)[0]=1;
  const response=footstepResponse(ctx,source,'volcanic_cellar');
  assert.equal(response,footstepResponse(ctx,source,'volcanic_cellar'));
  assert.equal(footstepResponse(ctx,source,undefined),source);
  assert.equal(source.getChannelData(0)[0],1);
  const samples=response.getChannelData(0);
  assert.ok(samples.every(n=>Number.isFinite(n)&&Math.abs(n)<=1));
  const energy=(a,b)=>samples.subarray(a*hz,b*hz).reduce((sum,x)=>sum+x*x,0);
  assert.equal(energy(.01,.02),0);
  assert.ok(energy(.02,.2)>.05);
  assert.ok(energy(.2,.4)>.001);
  assert.ok(energy(.7,.9)<energy(.2,.4)*.01);
});
