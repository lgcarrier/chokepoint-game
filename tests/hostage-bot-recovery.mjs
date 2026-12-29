import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from '../vendor/three/three.module.min.js';
import { createHostageRecovery, createRescueBotObjectives } from '../engine/bots/rescue.js';
import { createRoundBots } from '../engine/simulation/round-bots.js';
import { MATCH_ROUND_CONFIG } from '../engine/rules/config.js';
import { createBoxPhysics } from '../engine/simulation/collision.js';
import { addTrianglePhysics } from '../engine/physics.js';
import '../engine/rules/buy.js';

const point = (x,z=11,y=0) => ({x,y,z});
const ops = (id,x) => ({id,position:point(x),team:'OPS',alive:true});
const captive = (id,x,leader=null) => ({id,position:point(x),leader,health:100,used:true,progress:0});
const panic = (id,x) => ({...captive(id,x),fear:'panic',fearLeader:'original'});

test('The nearest available OPS bot can leave an escort route to reassure a captive', () => {
  const near=ops('near',5), far=ops('far',14), human={...ops('human',1),human:true};
  const dead={...ops('dead',2),alive:false}, guard={...ops('guard',2),team:'MRC'};
  const players=[far,near,human,dead,guard];
  const lost=panic('lost',0), follower=captive('following',6,near.id);
  const fresh={...captive('fresh',7),used:false};
  const match={state:{players,elapsed:0,objective:{hostages:[lost,follower,fresh]}}};
  const map={rescueGoal:point(30),guardPositions:[point(12)]};
  const planner=createRescueBotObjectives({map,match});
  const order=p=>planner.objective(p,0,players.filter(q=>!q.human));
  assert.notEqual(order(far).hostageId,lost.id);
  assert.deepEqual(order(near),{role:'recover-hostage',position:lost.position,
    hostageId:lost.id,interact:false,mustAdvance:true});
  assert.equal(order(guard).role,'guard');
  // The reinforcement should keep its assignment even if the other bot
  // briefly passes closer while approaching the second objective.
  far.position=point(1);
  assert.equal(order(near).hostageId,lost.id);
  near.alive=false;
  assert.equal(order(far).hostageId,lost.id);
  assert.equal(order(far).interact,true);
  lost.actor=human.id;
  lost.progress=.2;
  assert.notEqual(order(far).hostageId,lost.id);
  lost.health=0;
  assert.notEqual(order(far).hostageId,lost.id);
});

test('Recovery follows the shortest reachable route, reassigns failed approaches and skips finished rescues', () => {
  const near=ops('near',3), far=ops('far',7), players=[near,far], lost=panic('lost',0);
  const match={state:{players,objective:{hostages:[lost]}}};
  let failed=false, searches=0;
  const nav={
    estimate(from) { searches++; return {reachable:true,distance:from.x===3?14:8}; },
    status(bot) { return failed && bot===far ? {state:'failed',target:lost.position} : {}; },
  };
  const recover=createHostageRecovery(match,nav);
  assert.equal(recover(near,players),null);
  assert.equal(recover(far,players).hostageId,lost.id);
  assert.equal(searches,2);
  failed=true;
  assert.equal(recover(near,players).hostageId,lost.id);
  lost.rescued=true;
  assert.equal(recover(near,players),null);
});

test('An escort waits through cover and resumes without asking for another hold', () => {
  const bot=ops('lead',5), h=captive('following',4,bot.id);
  const map={rescueGoal:point(25)}, match={state:{players:[bot],objective:{hostages:[h]}}};
  const planner=createRescueBotObjectives({match,map});
  const order=()=>planner.objective(bot,0,[bot]);
  h.fear='cover';
  assert.deepEqual(order(),{role:'escort',position:bot.position,walking:true});
  h.fear='flinch';
  assert.deepEqual(order(),{role:'escort',position:map.rescueGoal,walking:true});
});

test('A teammate reassures a separated pair with one hold while still leading another hostage',()=>{
  const map={hostages:[point(10),point(11),point(8)],rescueGoal:point(20),
    spawns:{OPS:[point(1),point(9),point(17)],MRC:[point(22)]},guardPositions:[point(22)],
    rescueZones:[{min:point(19,8,-.1),max:point(22,14,2)}]};
  const match=CZ.createMatch({config:MATCH_ROUND_CONFIG,map,mode:'hostage',
    playerTeam:'OPS',teamSizes:{OPS:3,MRC:1},seed:18});
  const {state}=match, [human,near,far]=match.alive('OPS'), [a,b,other]=state.objective.hostages;
  const planner=createRescueBotObjectives({match,map});
  const order=p=>planner.objective(p,0,[near,far]);
  match.tick(1/60,{},state.freezeRemaining);
  for(const h of [a,b]) Object.assign(h,{used:true,fear:'panic',fearLeader:human.id});
  Object.assign(other,{used:true,leader:near.id});
  const before=near.money;
  const target=order(near);
  assert.equal(target.role,'recover-hostage');
  assert.equal(target.interact,true);
  match.mode.update(.3,{[near.id]:target});
  assert.notEqual(order(far).role,'recover-hostage');
  assert.equal(order(near).hostageId,target.hostageId);
  match.mode.update(.3,{[near.id]:order(near)});
  assert.ok([a,b,other].every(h=>h.leader===near.id && !h.fear));
  assert.equal(near.money,before);
  assert.equal(order(near).role,'escort');
});

// Start mid-rescue. The operator is within interaction distance on the
// wrong side of a wall and still has a second captive following them.
for (const tactical of [false,true]) test('An isolated '+(tactical?'tactical':'classic')+
  ' bot rounds the wall, holds use and extracts both hostages',()=>{
  const physics=addTrianglePhysics(createBoxPhysics({bounds:[0,24,0,24],min:[0,-4,0],max:[24,6,24]}),1.8);
  physics.addBox([0,-1,0],[24,0,24]);
  physics.addBox([10.8,0,8],[11.2,3,14]);
  physics.build();
  const map={hostages:[point(10.4),point(13)],rescueGoal:point(4),
    rescueZones:[{min:point(2,9,-.1),max:point(6,13,2)}],guardPositions:[point(22,22)],
    spawns:{OPS:[point(11.6)],MRC:[point(22,22)]}};
  const game={THREE:{Vector3},physics,cpEquipment:{occludes:()=>false}};
  const bots=createRoundBots(game,{map,tactical,blinded:()=>true,sampleFootsteps(){},
    createBotObjective:tactical?createRescueBotObjectives:undefined});
  const match=CZ.createMatch({config:{...MATCH_ROUND_CONFIG,hostageSpeed:4.9,botMode:tactical?'tactical':'classic'},
    map,mode:'hostage',seed:18,teamSizes:{OPS:1,MRC:1},playerTeam:'spectator',hooks:bots.hooks});
  bots.installBrain(match,18);
  bots.reset();
  bots.hitVolumes.reset();
  const {state}=match,[bot]=match.alive('OPS'),[lost,follower]=state.objective.hostages;
  Object.assign(lost,{fear:'panic',fearLeader:bot.id,cower:1,used:true});
  Object.assign(follower,{leader:bot.id,used:true});
  const dt=1/60;
  match.tick(dt,{},state.freezeRemaining);
  assert.ok(CZ.distance(bot.position,lost.position)<match.config.interactionDistance);
  assert.equal(match.inRange(bot,lost.position),false);
  let hold=0;
  for (let i=0;i<1200&&state.phase==='live';i++) {
    match.tick(dt);
    bots.afterTick(dt);
    if (lost.progress>0) {
      assert.equal(lost.actor,bot.id);
      assert.ok(match.inRange(bot,lost.position));
      hold+=dt;
    }
  }
  assert.ok(hold>=match.config.hostageUseTime-dt-1e-8);
  assert.equal(lost.fear,null);
  assert.equal(state.reason,'hostages rescued');
  assert.equal(bot.points,2);
  assert.equal(state.events.filter(e=>e.type==='hostageFollow').length,1);
});
