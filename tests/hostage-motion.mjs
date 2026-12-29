import assert from 'node:assert/strict';
import test from 'node:test';
import { Vector3 } from '../vendor/three/three.module.min.js';
import { createMatchRoundNav } from '../engine/bots/navigation.js';
import { MATCH_ROUND_CONFIG } from '../engine/rules/config.js';
import { addTrianglePhysics } from '../engine/physics.js';
import { createBoxPhysics } from '../engine/simulation/collision.js';
import { createLayout, addCollision } from '../maps/official/spillway/layout.js';
import { worlds } from '../maps/official/worlds.js';
import '../engine/rules/simulation.js';
import '../engine/rules/buy.js';

const point = (x,z,y=0) => ({x,y,z});
const config = {...MATCH_ROUND_CONFIG,hostageSpeed:4.9};
function fixture(positions, {map:overrides,...options}={}) {
  const map = {
    spawns:{OPS:[point(-10,-10),point(-10,-12)],MRC:[point(50,50)]},
    hostages:positions, rescueGoal:point(0,31),
    rescueZones:[{min:point(-3,30,-1),max:point(3,32,2)}],
    ...overrides,
  };
  const match = CZ.createMatch({config,map,mode:'hostage',playerTeam:'OPS',teamSizes:{OPS:2,MRC:1},
    seed:18,...options});
  match.tick(1/60,{},match.state.freezeRemaining);
  const [leader,partner] = match.alive('OPS');
  return {match,leader,partner,hostages:match.state.objective.hostages};
}

function spacing(hostages) {
  for (const [i,h] of hostages.entries()) for (const other of hostages.slice(i+1)) {
    if (h.rescued || other.rescued || Math.abs(h.position.y-other.position.y)>1) continue;
    const gap = Math.hypot(h.position.x-other.position.x,h.position.z-other.position.z);
    assert.ok(gap>=.84-1e-7, h.id+' and '+other.id+' separated by '+gap);
  }
}

test('Six followers merge, turn and enter extraction when their operator stops on its edge',()=>{
  for (const hz of [20,60,120]) {
    const {match,leader,hostages} = fixture([-2.5,-1.5,-.5,.5,1.5,2.5].map(x=>point(x,0)));
    leader.weapon = 'combat_knife';
    leader.position = point(0,2);
    for (const h of hostages) h.leader = leader.id;
    for (let i=0;i<12*hz && match.state.phase==='live';i++) {
      const t = i/hz;
      leader.walking = t<2;
      leader.position = point(Math.min(5,t*3,Math.max(0,15-t*4)),Math.min(30.01,2+t*5));
      match.mode.update(1/hz,{});
      spacing(hostages);
    }
    assert.equal(match.state.reason,'hostages rescued',hz+' Hz');
    assert.equal(leader.points,6);
    assert.ok(hostages.every(h=>CZ.contains(match.map.rescueZones[0],h.position)));
    assert.equal(match.state.events.filter(e=>e.type==='hostageRescued').length,6);
  }
});

test('A second exit draws the group past a leader standing on that threshold',()=>{
  const zone={min:point(8,30,-1),max:point(12,32,2)}, goal=point(10,31);
  const {match,hostages:[h],leader}=fixture([point(10,29)],{
    map:{rescueZones:[{min:point(-3,30,-1),max:point(3,32,2)},zone], exits:{B:{zone,goal}}},
    hooks:{movePlayer(actor,target){assert.equal(target,goal);}},
  });
  leader.position=point(10,30);
  h.leader=leader.id;
  match.mode.update(.05,{});
  assert.equal(h.rescued,false);
  match.mode.update(.25,{});
  assert.equal(h.rescued,true);
});

test('Turning back for another pickup gives the operator priority without pushing followers together',()=>{
  const physics={moveCapsule(pos,velocity,dt){pos.addScaledVector(velocity,dt);}};
  const nav=createMatchRoundNav({physics,THREE:{Vector3}},{},{tactical:true});
  const leader={id:'rescuer',team:'OPS',position:point(0,0)};
  const a={id:'hostage-0',leader:leader.id,health:100,position:point(0,.56)};
  const b={...a,id:'hostage-1',position:point(0,1.4)};
  const group=[a,b,leader];
  nav.beginFrame(group);
  nav.separateActors(group,1/60);
  spacing([a,b]);
  assert.equal(leader.position.z,0);
  b.rescued=true;
  nav.separateActors(group,1/60);
  assert.equal(leader.position.z,0);
  assert.ok(a.position.z>.57);
});

test('A walking queue keeps moving smoothly, runs to catch up and respects local terrain',()=>{
  const {match,hostages,leader} = fixture([point(0,-1.68),point(0,-.84),point(0,0)]);
  leader.position = point(0,1.4);
  leader.walking = true;
  for (const h of hostages) h.leader=leader.id;
  const walk = match.speed(leader);
  for (let i=0;i<90;i++) {
    const before = hostages.map(h=>h.position.z);
    leader.position.z+=walk/60;
    match.mode.update(1/60,{});
    spacing(hostages);
    if (i>3) for (const [j,h] of hostages.entries())
      assert.ok(Math.abs((h.position.z-before[j])*60-walk)<.001);
  }
  const {match:rescue,hostages:[one],leader:ops} = fixture([point(0,0)],{
    environment:{speedMultiplier:()=>.8,hostageSpeedMultiplier:()=>.5},
  });
  one.leader = ops.id;
  ops.weapon = 'combat_knife';
  const speed = gap => {
    const start = one.position.z;
    ops.position = point(0,start+gap);
    rescue.mode.update(.05,{});
    return (one.position.z-start)/.05;
  };
  assert.ok(Math.abs(speed(1.95)-5.39*.8*.5)<.001);
  assert.ok(Math.abs(speed(6)-6.86*.8*.5)<.001);
  ops.walking=true;
  assert.ok(Math.abs(speed(1.95)-6.86*.52*.8*.5)<.001);
  assert.equal(speed(1),0);
});

test('An unsafe waiting step cannot start a detour or move the hostage off their floor',()=>{
  let probes=0;
  const physics={nav:{clearLine(){probes++;return false;}}};
  const nav=createMatchRoundNav({physics,THREE:{Vector3}},{});
  const {match,hostages:[h]}=fixture([point(0,0)],{hooks:{movePlayer:nav.movePlayer}});
  for(let i=0;i<900;i++) match.mode.update(1/60,{});
  assert.ok(probes>0);
  assert.deepEqual(h.position,point(0,0));
  assert.equal(nav.diagnostics().searches,0);
});

test('Opposing escorts can pass, and hostages on another floor do not block steps',()=>{
  const {match,hostages,leader,partner} = fixture([point(-3,0),point(3,0),point(-2,0,4)]);
  leader.position = point(5,0);
  partner.position = point(-5,0);
  hostages[0].leader=leader.id;
  hostages[1].leader=partner.id;
  for(let i=0;i<120;i++){
    match.mode.update(1/60,{});
    spacing(hostages);
    if (i===12) assert.equal(hostages[0].position.z,0);
  }
  assert.ok(hostages[0].position.x>3 && hostages[1].position.x< -3);
});

test('Waiting is local, repeatable and independent of combat dice. Holding use stops a shuffle',()=>{
  const positions = [point(0,0),point(1.3,0)];
  const {match,hostages,leader} = fixture(positions);
  const replay = fixture(positions);
  const [h] = hostages;
  let turned=false, crouched=false, stepped=false, different=false;
  for(let i=0;i<1200;i++){
    const before = h.position;
    match.mode.update(1/60,{});
    replay.match.mode.update(1/60,{});
    assert.deepEqual(hostages,replay.hostages);
    spacing(hostages);
    for(const [j,actor] of hostages.entries()) assert.ok(CZ.distance(positions[j],actor.position)<=.44);
    turned ||= Math.abs(h.yaw)>.8;
    crouched ||= h.cower===1;
    different ||= h.cower!==hostages[1].cower;
    if (turned && crouched && different && CZ.distance(before,h.position)>0) { stepped=true;break; }
  }
  assert.ok(stepped);
  assert.equal(match.random(),fixture(positions).match.random());
  const start = {...h.position};
  leader.position = point(start.x,start.z+2.49);
  const use = {[leader.id]:{interact:true,hostageId:h.id}};
  for(let i=0;i<36;i++) match.mode.update(1/60,use);
  assert.deepEqual(h.position,start);
  assert.equal(h.leader,leader.id);
  assert.equal(h.cower,0);
  assert.equal(hostages[1].leader,null);
});

test('Losing an escort anchors the next wait there. Recruitment pays once per captive',()=>{
  const {match,hostages:[h],leader,partner} = fixture([point(0,0)]);
  const recruit = p => {
    p.position = point(h.position.x,h.position.z+1);
    match.mode.update(.6,{[p.id]:{interact:true,hostageId:h.id}});
    assert.equal(h.leader,p.id);
  };
  recruit(leader);
  leader.position=point(0,16);
  for(let i=0;i<120;i++) match.mode.update(1/60,{});
  const stop = {...h.position};
  assert.ok(stop.z>10);
  leader.alive=false;
  match.mode.onDeath(leader);
  for(let i=0;i<900;i++){
    match.mode.update(1/60,{});
    assert.ok(CZ.distance(stop,h.position)<=.44);
  }
  const money=partner.money;
  recruit(partner);
  assert.equal(partner.money,money);
});

test('Two followers clear the uphill spray screen on Spillway without cutting the corner',()=>{
  const physics=addTrianglePhysics(createBoxPhysics(worlds.spillway),1.8);
  const layout=createLayout();
  addCollision(physics,layout);
  for (const hz of [20,30,60,120]) {
    const nav=createMatchRoundNav({physics,THREE:{Vector3}},{},{tactical:true});
    const {match,hostages,leader}=fixture([
      point(51.87712,70.25591,-3.70055),point(51.57203,69.47229,-3.53263),
    ],{hooks:{movePlayer:nav.movePlayer}});
    leader.position=point(55,11,14);
    for(const h of hostages) h.leader=leader.id;
    for(let i=0;i<3*hz;i++){
      nav.beginFrame(hostages,{dt:1/hz});
      match.mode.update(1/hz,{});
      nav.separateActors(hostages,1/hz);
      spacing(hostages);
    }
    assert.ok(hostages.every(h=>h.position.z<64),hz+' Hz');
  }
});
