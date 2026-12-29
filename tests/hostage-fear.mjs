import assert from 'node:assert/strict';
import test from 'node:test';
import { Vector3 } from '../vendor/three/three.module.min.js';
import { MATCH_ROUND_CONFIG } from '../engine/rules/config.js';
import { createBoxPhysics } from '../engine/simulation/collision.js';
import '../engine/rules/buy.js';

const point = (x,z,y=0) => ({x,y,z});
const lane = (x=.65, y=1.2) => ({from:point(x,-8,y),to:point(x,8,y)});
const use = (operator, h) => ({[operator.id]:{interact:true,hostageId:h?.id}});

// Exercise the objective with controlled player positions but real detection,
// proximity, use timing, award rules, collision queries and pose updates.
function rescue(positions=[point(0,0)], hz=60, hooks={}) {
  const physics=createBoxPhysics({bounds:[-16,16,-16,16],min:[-16,-2,-16],max:[16,8,16]}, {cellSize:.1});
  const eye=(p,height)=>new Vector3(p.x,p.y+height,p.z);
  const sight=(a,b,ah=1.2,bh=1.2)=>physics.lineOfSight(eye(a,ah),eye(b,bh));
  const map={hostages:positions,spawns:{OPS:[point(0,1),point(-8,1)],MRC:[point(0,-8)]},
    rescueZones:[{min:point(-3,12,-.1),max:point(3,14,2)}],rescueGoal:point(0,13)};
  const match=CZ.createMatch({config:{...MATCH_ROUND_CONFIG,hostageSpeed:4.9,botBuy:false},
    map,mode:'hostage',playerTeam:'OPS',teamSizes:{OPS:2,MRC:1},seed:18,
    hooks:{lineOfSight:sight,hostageSight:sight,hostageWalk:physics.nav.clearLine,...hooks}});
  match.tick(1/hz,{},match.state.freezeRemaining);
  const [lead,helper]=match.alive('OPS'), [enemy]=match.alive('MRC');
  lead.position=point(0,1);
  const hostages=match.state.objective.hostages;
  const volumes=CZ.createRoundHitVolumes({Vector3},()=>match);
  volumes.reset();
  function step(frames, controls={}) {
    for (let i=0;i<frames;i++) {
      match.mode.update(1/hz,controls);
      volumes.update(1/hz);
    }
  }
  const fire=(...paths)=>match.hostageGunfire(enemy,paths.length ? paths : [lane()]);
  step(.6*hz,use(lead));
  assert.ok(hostages.every(h=>h.leader===lead.id && h.used));
  return {match,lead,helper,enemy,hostages,step,fire,physics,sight};
}

test('A pellet volley produces one flinch and keeps the escort moving',()=>{
  const {lead,hostages:[h],step,fire}=rescue();
  lead.position=point(0,5);
  fire(...Array.from({length:9},(_,i)=>lane(.55+i*.04)));
  step(6);
  assert.equal(h.fear,'flinch');
  assert.equal(h.leader,lead.id);
  assert.ok(h.position.z>0 && h.cower>0);
  step(25);
  assert.equal(h.fear,null);
  assert.equal(h.cower,0);
  step(90);
  fire();
  assert.equal(h.fear,'flinch','a later stray shot starts a new window');
});

test('A full two quiet seconds clears the near-miss window at each tick rate',()=>{
  for (const hz of [20,60,120]) {
    const {hostages:[h],fire,step}=rescue(undefined,hz);
    fire();
    step(2*hz);
    fire();
    assert.equal(h.fear,'flinch',hz+' Hz');
  }
});

test('Gunfire must pass close on the same floor and the exposed side of cover',()=>{
  const {match,lead,physics,hostages:[h],fire}=rescue();
  match.hostageGunfire(lead,[{from:point(0,.5,1.2),to:point(0,6,1.2)}]);
  fire(lane(1.01),lane(0,3.4),lane(0,-1.8));
  assert.equal(h.fear,null);
  physics.addBox([-1,0,-.5],[1,3,-.4]);
  fire({from:point(.3,-8,1.2),to:point(.3,-.5,1.2)});
  assert.equal(h.fear,null,'a stopped shot is occluded even with a wall thinner than the fear radius');
  fire({from:point(.3,8,1.2),to:point(.3,-.4,1.2)});
  assert.equal(h.fear,'flinch');
});

test('Without reachable shelter, sustained fire makes followers kneel until two quiet seconds',()=>{
  for (const hz of [20,60,120]) {
    const {lead,hostages:[h],fire,step}=rescue(undefined,hz);
    fire();
    step(1.5*hz);
    fire();
    lead.position=point(0,4);
    step(hz);
    assert.equal(h.fear,'cover');
    assert.equal(h.leader,lead.id);
    assert.equal(h.hostagePose.mode,'cower');
    assert.deepEqual(h.position,point(0,0));
    fire();
    step(2*hz-1);
    assert.equal(h.fear,'cover');
    step(1);
    assert.equal(h.fear,null);
    assert.equal(h.leader,lead.id);
    assert.equal(h.cower,0);
    assert.ok(h.position.z>0);
  }
});

test('Followers move to distinct sheltered spots without crossing the incoming fire',()=>{
  const start=[point(-.5,0),point(.5,0)];
  const {physics,hostages,fire,step,sight}=rescue(start);
  physics.addBox([.85,0,-1.4],[3,2,-1.2]);
  physics.addBox([-3,0,-1.4],[-.85,2,-1.2]);
  const shot=lane(0);
  fire(shot);
  step(3);
  fire(shot);
  step(1);
  for (const h of hostages) assert.equal(h.hostagePose.mode,'walk');
  step(59);
  for (const [index,h] of hostages.entries()) {
    assert.equal(h.fear,'cover');
    assert.equal(h.hostagePose.mode,'cower');
    assert.ok(h.position.x*start[index].x>0);
    const travel=CZ.distance(start[index],h.position);
    assert.ok(travel>0 && travel<=2.001);
    assert.ok(!sight(shot.from,h.position,0,1.05));
  }
  assert.ok(CZ.distance(hostages[0].position,hostages[1].position)>=.84);
});

test('Two nearby civilians cannot reserve the same patch of cover',()=>{
  // Two narrow pockets on the same side of the lane. Both civilians
  // initially prefer the nearer one, but there is room for just one there.
  const near=p=>p.x>.6 && Math.abs(p.z)<.30;
  const backup=p=>p.x>1.85 && Math.abs(p.z)>.65;
  const {hostages:[a,b],fire,step}=rescue([point(0,-.72),point(0,.72)],60,{
    hostageSight:(origin,p)=>!near(p) && !backup(p),
  });
  const shot=lane(-.6);
  fire(shot);
  fire(shot);
  for (let i=0;i<60;i++) {
    step(1);
    assert.ok(CZ.distance(a.position,b.position)>=.84);
  }
  assert.ok(near(a.position) && backup(b.position));
});

test('A closed approach or drop vetoes nearby cover, and a blocked route alone never causes panic',()=>{
  const {match,physics,hostages:[h],lead,fire,step}=rescue();
  let probes=0;
  match.hooks.hostageWalk=()=>{probes++;return false;};
  match.hooks.movePlayer=actor=>actor.position;
  physics.addBox([-3,0,-1.4],[-.85,2,-1.2]);
  lead.position=point(0,9);
  step(240);
  assert.equal(h.leader,lead.id);
  assert.equal(h.fear,null);
  fire();
  fire();
  step(30);
  assert.ok(probes>0);
  assert.deepEqual(h.position,point(0,0));
  assert.equal(h.hostagePose.mode,'cower');
});

test('A hit triggers cover immediately, extraction still counts and death clears the reaction',()=>{
  const {match,hostages:[a,b],enemy,lead,step}=rescue([point(-.5,0),point(.5,0)]);
  for (const h of [a,b]) {
    assert.ok(match.damageHostage(h.id,10,enemy.id));
    assert.equal(h.fear,'cover');
    assert.equal(h.health,90);
  }
  a.position=point(0,12.01);
  step(1);
  assert.ok(a.rescued);
  assert.equal(a.fear,null);
  assert.equal(lead.points,1);
  match.damageHostage(b.id,100,enemy.id);
  step(1);
  assert.equal(b.fear,null);
  assert.equal(b.leader,null);
  assert.equal(b.hostagePose,null);
  assert.equal(match.state.phase,'live');
});

test('A damaging frag sends a follower away from the blast, even if the thrower is on the other side',()=>{
  const {match,hostages:[h],enemy,physics,sight,step}=rescue();
  const blast=point(0,-5,.1);
  enemy.position=point(0,8);
  physics.addBox([.7,0,-1.4],[3,2,-1.2]);
  match.damageHostage(h.id,8,enemy.id,blast);
  step(60);
  assert.equal(h.fear,'cover');
  assert.equal(h.hostagePose.mode,'cower');
  assert.ok(!sight(blast,h.position,0,1.05));
  assert.ok(sight(enemy.position,h.position));
});

test('Distance alone cannot break an escort while the leader stays visible',()=>{
  const {lead,hostages:[h],fire,step}=rescue();
  lead.position=point(0,9);
  for (let second=0;second<4;second++) {
    fire();
    fire();
    step(60);
    assert.equal(h.fear,'cover');
    assert.equal(h.leader,lead.id);
  }
  step(120);
  assert.equal(h.fear,null);
  assert.equal(h.leader,lead.id);
  assert.ok(h.position.z>0);
});

test('Losing a living escort requires continuous distance and lost sight, then a fresh, visible OPS hold',()=>{
  const {match,lead,enemy,helper,physics,hostages:[h],fire,step}=rescue();
  fire();
  fire();
  physics.addBox([-3,0,4],[3,3,4.2]);
  lead.position=point(0,7);
  step(90);
  lead.position=point(0,6);
  step(1);
  lead.position=point(0,7);
  fire();
  step(179);
  assert.equal(h.leader,lead.id);
  step(1);
  assert.equal(h.fear,'panic');
  assert.equal(h.leader,null);
  assert.equal(h.fearLeader,lead.id);
  assert.equal(h.hostagePose.mode,'cower');
  helper.position=point(0,2.51);
  step(40,use(helper,h));
  assert.equal(h.progress,0);
  helper.position=point(0,2);
  const gate=physics.addBox([-1,0,1],[1,2,1.1]);
  step(40,use(helper,h));
  assert.equal(h.progress,0);
  physics.removeBox(gate);
  enemy.position=point(0,-1);
  step(40,use(enemy,h));
  assert.equal(h.leader,null);
  step(30,use(helper,h));
  assert.ok(h.progress>0);
  step(1);
  assert.equal(h.progress,0);
  const money=helper.money;
  step(35,use(helper,h));
  assert.equal(h.leader,null);
  step(1,use(helper,h));
  assert.equal(h.leader,helper.id);
  assert.equal(h.fear,null);
  assert.equal(h.fearLeader,null);
  assert.equal(h.progress,0);
  assert.equal(helper.money,money);
  fire();
  fire();
  match.damageHostage(h.id,5,enemy.id);
  assert.equal(h.health,95,'reassurance gives no damage immunity');
  assert.equal(h.fear,null);
  step(121);
  match.damageHostage(h.id,5,enemy.id);
  assert.equal(h.fear,'cover');
  match.damage(helper.id,500,enemy.id);
  assert.equal(h.leader,null);
  assert.equal(h.fear,null);
});

test('One reassurance only regroups visible, nearby members of the same escort',()=>{
  const {match,lead,helper,physics,hostages,enemy,step}=rescue(
    [point(0,0),point(1,0),point(2,0),point(-1,0),point(0,-1)]);
  const [first,near,far,separate,hidden]=hostages;
  separate.leader=helper.id;
  for (const h of hostages) match.damageHostage(h.id,1,enemy.id);
  physics.addBox([-6,0,4],[6,3,4.2]);
  lead.position=point(0,9);
  helper.position=point(1,9);
  step(180);
  assert.ok(hostages.every(h=>h.fear==='panic'));
  lead.position=point(-.22,1.45);
  physics.addBox([-.5,0,-.6],[.5,2,-.5]);
  assert.ok(match.inRange(lead,separate.position));
  assert.ok(CZ.distance(lead.position,hidden.position)<match.config.interactionDistance);
  assert.ok(!match.inRange(lead,hidden.position));
  assert.ok(CZ.distance(lead.position,far.position)>match.config.interactionDistance);
  step(36,use(lead,first));
  assert.equal(first.leader,lead.id);
  assert.equal(near.leader,lead.id);
  for (const h of [far,separate,hidden]) assert.equal(h.fear,'panic',h.id);
});
