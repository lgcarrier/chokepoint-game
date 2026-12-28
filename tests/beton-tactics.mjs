import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from '../vendor/three/three.module.min.js';
import { worlds } from '../maps/official/worlds.js';
import { betonLayout, betonCollision } from '../maps/official/beton/layout.js';
import { createBetonMap } from '../maps/official/beton/gameplay.js';
import { riverAudio } from '../maps/official/beton/audio.js';
import { addTrianglePhysics } from '../engine/physics.js';
import { createBoxPhysics } from '../engine/simulation/collision.js';
import { createMatchRoundNav } from '../engine/bots/navigation.js';
import { MATCH_ROUND_CONFIG } from '../engine/rules/config.js';
import '../engine/rules/buy.js';
import '../engine/rules/demolition.js';

const layout=betonLayout(),physics=addTrianglePhysics(createBoxPhysics(worlds.beton),1.8);
const game={physics,THREE:{Vector3},level:{layout,...betonCollision(physics,layout)}};
const map=createBetonMap(game);
const start=(map,playerTeam='spectator',seed=18,mode='defusal')=>
  CZ.createMatch({config:MATCH_ROUND_CONFIG,map,playerTeam,seed,mode});
const point=p=>new Vector3(p.x,p.y,p.z);
const eye=p=>point(p).add(new Vector3(0,1.68,0));

test('The bridge watch and garage breach preserve buying and objective ownership',()=>{
  for(const [variant,team,sites] of [
    ['beton_skybridge_watch','OPS',['A','B']],['beton_garage_breach','MRC',['B']],
  ]){
    const mission=createBetonMap(game,'defusal',variant);
    assert.equal(mission.missionTeam,team);
    assert.deepEqual(Object.keys(mission.sites),sites);
    const match=start(mission,team);
    const spawn=match.getPlayer('human').position;
    assert.deepEqual(point(spawn).toArray(),layout.anchors[team==='OPS'?'sky':'south']);
    assert.ok(match.buy('human',team==='OPS'?'defusal_kit':'smoke_grenade'));
    match.tick(1/60,{},match.state.freezeRemaining);
    mission.onLive?.(match);
    if(team==='MRC')assert.equal(match.state.objective.carrier,'human');
  }
  assert.equal(map.buyZones.OPS.length,1);
});

test('Rescue reverses the teams and both residents can follow a route back to the quay',()=>{
  const rescue=createBetonMap(game,'hostage');
  const match=start(rescue,'OPS',18,'hostage');
  assert.equal(match.state.objective.hostages.length,2);
  for(const player of match.state.players){
    const point=player.position;
    assert.ok(rescue.buyZones[player.team].some(z=>CZ.contains(z,point)));
    assert.equal(point.y,player.team==='OPS'?0:7.5);
  }
  const nav=createMatchRoundNav(game,rescue,{tactical:true});
  for(const h of match.state.objective.hostages){
    assert.ok(CZ.contains(map.sites.B,h.position));
    const safe=()=>rescue.rescueZones.some(zone=>CZ.contains(zone,h.position));
    for(let i=0;i<2100&&!safe();i++)h.position=nav.movePlayer(h,rescue.rescueGoal,1/60,4.9);
    assert.ok(safe(),JSON.stringify(nav.status(h)));
  }
});

// Run each order in isolation with the same layered steering and 60 Hz
// capsule as a tactical match. No simulated fire, crowd or human input.
for(const [site,seed,split] of [
  ['A',18,['garden','garden','west','west','west']],
  ['B',18,['loft','loft','lower','lower','lower']],
  ['B',17,['bridge','bridge','bridge','lower','lower']],
]){
  test('Tactical opening to '+site+' via '+split[0],()=>{
    const match=start(map,'spectator',seed);
    const opening=map.createOpening({match,site,seed,round:1});
    const attacks=[],posts=[];
    const nav=createMatchRoundNav(game,map,{tactical:true});
    for(const bot of match.state.players){
      bot.onGround=true;
      const {role,position,lookAt}=opening(bot);
      const defender=bot.team==='OPS';
      if(defender){
        assert.ok(physics.lineOfSight(eye(position),eye(lookAt)));
        posts.push(position.x<36?'A':position.x>64?'B':'mid');
      }else attacks.push(role.replace('beton-',''));
      for(let i=0;i<2100;i++){
        const target=opening(bot,{navStatus:nav.status(bot)});
        if(!target||defender&&CZ.distance(bot.position,position)<1.25)break;
        bot.position=nav.movePlayer(bot,target.position,1/60,5.38);
      }
      const p=bot.position;
      assert.notEqual(nav.status(bot).state,'failed');
      if(defender)assert.ok(CZ.distance(p,position)<1.25);
      else if(role==='beton-loft')assert.ok(p.y===11&&p.z<27&&p.x<78);
      else assert.equal(match.mode.siteFor(bot),site);
    }
    assert.deepEqual(posts.sort(),['A','A','B','B','mid']);
    assert.deepEqual(attacks.sort(),split);
    match.state.objective.planted=true;
    for(const bot of match.state.players)assert.equal(opening(bot),null);
  });
}

test('Glass, garage, stairs and exposed surfaces share the intended running radii with bot hearing',()=>{
  for(const [at,range,material,profile] of [
    [[50,0,90],18,'asphalt'],[[22,7.5,34],21,'gravel'],[[48,3.5,40],19,'concrete'],
    [[48,7.5,40],25,'stone','glass_gallery'],[[61,7.5,21],25,'stone','glass_gallery'],
    [[78,-1.75,67],27,'stone','stone_vault'],[[50,-3.5,72],28,'concrete','parking_garage'],
  ]){
    const event={type:'step',position:new Vector3(...at),loudness:.88};
    const heard=map.playFootfall(event,e=>e);
    assert.equal(heard.audioMaterial,material);
    assert.equal(heard.eqProfile,profile);
    assert.ok(Math.abs(heard.range*event.loudness-range)<1e-6);
    map.playFootfall({...event,walking:true},()=>assert.fail('audible walk'));
  }
});

test('The winter waterfront drops leaf rustle and keeps port signals out of bot hearing',()=>{
  const signals=[];
  const audio=riverAudio({game:{state:'playing'},audio:{audible:true,emitGameplaySound:e=>signals.push(e)}},
    {weather:'snowstorm',winter:true});
  assert.ok(!audio.sources.some(s=>s.id==='bouleaux'));
  assert.ok(audio.gain('fleuve',1,true)<audio.gain('fleuve',1,false));
  assert.ok(audio.gain('parking',1,true)>audio.gain('parking',1,false));
  audio.update(15);
  assert.equal(signals.length,1);
  assert.equal(signals[0].type,'foghorn');
  assert.equal(signals[0].hearing,null);
});
