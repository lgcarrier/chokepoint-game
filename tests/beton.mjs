import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from '../vendor/three/three.module.min.js';
import { worlds } from '../maps/official/worlds.js';
import { betonLayout,betonCollision } from '../maps/official/beton/layout.js';
import { addTrianglePhysics } from '../engine/physics.js';
import { createBoxPhysics } from '../engine/simulation/collision.js';
import { createHumanMovement } from '../engine/simulation/human-movement.js';
import '../engine/rules/buy.js';
import '../engine/rules/demolition.js';

const layout=betonLayout(),physics=addTrianglePhysics(createBoxPhysics(worlds.beton),1.8);
const {crates}=betonCollision(physics,layout);
const point=([x,y,z])=>({x,y,z}),vec=p=>new Vector3().copy(p);
const up=new Vector3(0,1,0);
// Independently chosen waypoints from the supplied cutaway and route list.
const north=[46,7.5,14],south=[50,0,90],A=[22,7.5,34],B=[75,7.5,30];
const sky=[50,7.5,40],west=[22,3.5,62],east=[78,-3.5,73],garage=[50,-3.5,72];
const mid=[48,3.5,50],rear=[61,7.5,21],loft=[83,11,24];
const routes={
  'north A':[north,[38,7.5,20],[30,7.5,20],[30,7.5,28],[27.5,7.5,32.7],A],
  'north mid':[north,[48,7.5,23],[48,3.5,43],mid],
  'north rear':[north,[54,7.5,21],rear],
  'rear B':[rear,[84,7.5,21],[84,7.5,25],[75,7.5,25],B],
  'A sky':[A,[31.6,7.5,30.75],[35.6,7.5,30.75],[35.6,7.5,40],sky],
  'sky B':[sky,[79.8,7.5,41],[80.2,7.5,34],[78,7.5,32],[78,7.5,25],[75,7.5,25],B],
  'south west':[south,[45.6,0,90],[45.6,0,83.5],[22,0,83.5],west],
  'west A':[west,[18,3.5,62],[18,7.5,41],[32.3,7.5,41],[32.3,7.5,33.5],A],
  'west mid':[west,[27.2,3.5,62],[28,3.5,56],[38,3.5,56],mid],
  'south garage':[south,garage],
  'garage mid':[garage,[46,-3.5,76.4],[42,-3.5,76.4],[42,3.5,51],mid],
  'garage east':[garage,[66,-3.5,72],[74,-3.5,72],east],
  'east B':[east,[78,0,61.5],[82,0,61.5],[82,3.5,51.5],[78,3.5,51.5],[78,7.5,39],[80.2,7.5,37],[80.2,7.5,33.6],[78,7.5,32],[78,7.5,25],[75,7.5,25],B],
  'mid sky':[mid,[48,3.5,53.5],[52,3.5,53.5],[52,7.5,40],sky],
  'north sky':[north,[53.4,7.5,20],[53.4,7.5,40],sky]
};
const interior=[B,[75,7.5,25],[78,7.5,25],[78,7.5,32],[80.2,7.5,33.6],[80.2,7.5,36],[86,7.5,38],[86,11,25],loft];
function walk(path,weapon='combat_knife'){
  const actor={weapon,position:point(path[0])},controller=createHumanMovement({physics,players:[]});
  controller.reset(actor);
  let ticks=0,clearance=Infinity;
  for(const [x,y,z] of path.slice(1)){
    const start=ticks;
    while(Math.hypot(actor.position.x-x,actor.position.z-z)>.18){
      const p=actor.position;
      assert.ok(ticks-start<600,'Stuck '+JSON.stringify(p)+' towards '+[x,y,z]);
      actor.yaw=Math.atan2(x-p.x,z-p.z);
      controller.move(actor,{forward:1,right:0,walk:false,crouch:false,jump:false},1/60);
      ticks++;
      const eye=vec(actor.position).addScaledVector(up,.04);
      const roof=physics.raycast(eye,up,12);
      if(roof)clearance=Math.min(clearance,roof.dist+.04);
      assert.ok(clearance>=2.1-1e-5,'Headroom '+clearance+' at '+eye.toArray());
    }
    assert.ok(Math.abs(actor.position.y-y)<.25,'Expected '+[x,y,z]+' reached '+JSON.stringify(actor.position));
  }
  return {seconds:ticks/60,clearance};
}
for(const [name,path] of Object.entries({...routes,'B loft':interior})){
  test(name+' both ways at a run',t=>{
    const {seconds,clearance}=walk(path),back=walk(path.toReversed());
    const min=Math.min(clearance,back.clearance);
    t.diagnostic(seconds.toFixed(2)+'s, '+(isFinite(min)?min.toFixed(2)+'m headroom':'open sky'));
  });
}
test('The ten zones, the thirteen links and both Mid approaches form one connected map',t=>{
  assert.deepEqual(layout.connections.map(c=>c.from+' '+c.to).sort(),Object.keys(routes).sort());
  assert.deepEqual(layout.zones.map(z=>z.id).sort(),[...new Set(Object.keys(routes).flatMap(k=>k.split(' ')))].sort());
  const {navNodes,navTiming}=physics.matchDebug.stats();
  t.diagnostic(navNodes+' nodes in '+navTiming.components+' components');
  assert.equal(navTiming.components,1);
  for(const start of [north,south])assert.equal(physics.matchDebug.navigationReport(new Vector3(...start)).reachable,navNodes);
  for(const [x,z,lo,hi] of [[47,40,3.5,7.5],[83,24,7.5,11]]){
    for(const y of [lo,hi]){
      assert.ok(Math.abs(physics.groundHeight(x,z,y+.1)-y)<.001);
      assert.ok(Math.abs(physics.matchDebug.nearestNav(x,y,z).y-y)<.01);
    }
    assert.ok(!physics.lineOfSight(new Vector3(x,lo+1.68,z),new Vector3(x,hi+1.68,z)));
  }
});
test('Protected starts, open skybridge and loft holds',()=>{
  const eye=([x,y,z])=>new Vector3(x,y+1.68,z);
  for(const a of layout.spawns.OPS)for(const b of layout.spawns.MRC)
    assert.equal(physics.lineOfSight(eye(a),eye(b)),false);
  assert.ok(physics.lineOfSight(eye([35.4,7.5,40]),eye([70,7.5,40])));
  assert.ok(physics.lineOfSight(eye([76,11,26.6]),eye(B)));
});
test('Both teams fit their buy zones and the duplex plant stays on its lower floor',()=>{
  for(const [team,starts] of Object.entries(layout.spawns)){
    assert.equal(starts.length,5);
    for(const [i,p] of starts.entries()){
      assert.ok(layout.buyZones[team].some(zone=>CZ.contains(zone,point(p))));
      assert.equal(physics.groundHeight(p[0],p[2],p[1]+.1),p[1]);
      for(const other of starts.slice(i+1))assert.ok(vec(point(p)).distanceTo(vec(point(other)))>.8);
    }
  }
  for(const [site,p] of Object.entries(layout.siteGoals))assert.ok(CZ.contains(layout.sites[site],point(p)));
  assert.ok(CZ.contains(layout.sites.B,point([75,7.5,25])));
  assert.ok(!CZ.contains(layout.sites.B,point([75,11,25])));
  assert.equal(crates.length,layout.props.filter(p=>p.kind==='crate').length);
  for(const {min,max} of layout.boxes)assert.ok(min.every((v,i)=>Number.isFinite(v+max[i])&&v<max[i]));
});
