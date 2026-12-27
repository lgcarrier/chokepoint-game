import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three/three.module.min.js';
import {powerhouseCover} from '../maps/official/spillway/powerhouse.js';
import {isotopeRainCover} from '../maps/shared/isotope-storm.js';
import {createLayout,addCollision} from '../maps/official/spillway/layout.js';
import {worlds} from '../maps/official/worlds.js';
import {createBoxPhysics} from '../engine/simulation/collision.js';
import {addTrianglePhysics} from '../engine/physics.js';
import {createDefusalLocations} from '../engine/simulation/defusal.js';

const {Vector3}=THREE;
const layout=createLayout(), physics=addTrianglePhysics(createBoxPhysics(worlds.spillway),1.8);
addCollision(physics,layout);
const {floor}=createDefusalLocations({physics},'Spillway');
const vec=a=>new Vector3(...a);
const up=new Vector3(0,1,0), speed=CZ.movement.speed('combat_knife'), dt=1/120;

test('Spillway vault shelters every crane bay and leaves the outside walk exposed',()=>{
  const cover=isotopeRainCover(THREE,{
    boxes:layout.boxes, rainFaces:[...layout.slabs.map(s=>s.top),...powerhouseCover()], ramps:[], glass:[],
  },{size:512, origin:-9, span:128, bottom:-12, range:34});
  for(let z=33.25;z<62.9;z+=.25){
    for(let x=67;x<97;x+=.25){
      const roof=-12.5+Math.sqrt(29**2-(x+.125-82)**2);
      assert.ok(Math.abs(cover.heightAt(x,z)-roof)<.16,'Rain gap at '+[x,z]);
    }
  }
  assert.ok(cover.heightAt(66.8,57)<1.68);
  assert.ok(cover.heightAt(82,57)>16.3 && cover.heightAt(82,57)<16.9);
  cover.texture.dispose();
});

// Independent doorway probes from the mockup. XZ waypoints are deliberately
// hand drawn. Using findPath here could let the solver bypass a blocked door.
const links=[
  ['station → crest',14,14,[54.5,14],[54.5,22]],
  ['crest → A',14,12,[40,22],[27,22],[21,30]],
  ['station → cliff',14,14,[64,13],[76,14],[90,15]],
  ['cliff → B',14,0,[90,15],[90,36],[86,39]],
  ['crest → bridge',14,4,[59,23],[59,49]],
  ['bridge → B catwalk',4,0,[63,47],[71,47],[71,61],[75,61]],
  ['apron → west',-8,4,[35,95],[22,92],[19,86],[15,76],[17,64],[17,57]],
  ['west → A south gate',4,12,[17,57],[17,41],[18,33]],
  ['west → bridge',4,4,[17,57],[26,56],[34,52],[43,51]],
  ['apron → approach',-8,-2,[51,95],[51,87],[49,85],[49,80],[53.5,74],[53.5,65],[51,60]],
  ['approach → gallery',-2,-2,[51,60],[51,52]],
  ['gallery → bridge',-2,4,[50,52],[46,53],[46,58],[30.5,58],[30.5,54],[36,51]],
  ['gallery → B lower door',-2,0,[54,52.5],[74,52.5],[83,51]]
];

function walk(y,route) {
  const pos=vec([route[0][0],y,route[0][1]]),vel=new Vector3();
  let ticks=0,ground=true;
  for(const [x,z] of route.slice(1)) {
    let index=0;
    while(Math.hypot(pos.x-x,pos.z-z)>.23) {
      if(++index>1200)assert.fail('Blocked at '+pos.toArray()+' approaching '+[x,z]);
      const k=speed/Math.hypot(x-pos.x,z-pos.z);
      CZ.movement.approach(vel,(x-pos.x)*k,(z-pos.z)*k,
        (ground?CZ.movement.groundAcceleration:CZ.movement.airAcceleration)*dt);
      vel.y-=CZ.movement.gravity*dt/2;
      ground=physics.moveCapsule(pos,vel,dt,.32,CZ.movement.standHeight,true).onGround;
      if(!ground)vel.y-=CZ.movement.gravity*dt/2;
      if(ticks++%4===0)assert.ok(!physics.raycast(pos.clone().addScaledVector(up,.03),up,2.07),
        'Low ceiling at '+pos.toArray());
    }
  }
  return {pos,time:ticks*dt};
}

for(const [name,y,Y,...route] of links)test('Spillway '+name+' in both directions',()=>{
  for(const [start,end,path] of [[y,Y,route],[Y,y,route.toReversed()]]) {
    const {pos}=walk(start,path);
    assert.ok(Math.abs(pos.y-end)<.22,'Unexpected landing '+pos.toArray());
  }
});

test('Spillway catches uphill jumps on the west road and in the cliff tunnel',()=>{
  for(const [x,z,landing,grade] of [[17.125,53.7,12,z=>4+(54-z)*.8],[90,33.2,14,z=>(34-z)*.875]]) {
    for(const hz of [20,30,60,120])for(const v of [6.223,6.35,speed]) {
      const tick=1/hz,half=CZ.movement.gravity*tick/2;
      const pos=vec([x,grade(z-.32),z]);
      const velocity=vec([0,CZ.movement.jumpImpulse,-v]);
      let landed=false;
      for(let i=0;i<4*hz&&pos.y<landing-.01;i++) {
        velocity.y-=half;
        const hit=physics.moveCapsule(pos,velocity,tick,.32,CZ.movement.standHeight,true,true);
        landed ||= hit.onGround;
        if(!hit.onGround)velocity.y-=half;
        assert.ok(pos.y>=Math.min(landing,grade(pos.z))-.003,'Sank below ramp at '+pos.toArray());
      }
      assert.ok(landed&&Math.abs(pos.y-landing)<.01,'Missed upper landing at '+pos.toArray());
    }
  }
});

test('Spillway has one connected walkable network and supported objective anchors',()=>{
  const {matchDebug,nav}=physics;
  const {navNodes,navTiming}=matchDebug.stats();
  assert.equal(navTiming.components,1);
  const targets=[...layout.zones.map(z=>z.anchor),...layout.hostages,layout.rescueGoal];
  const origins=[...layout.spawns.OPS,...layout.spawns.MRC];
  assert.equal(layout.zones.length,10);
  for(const a of [...origins,...targets])floor(...a);
  for(const a of origins) {
    const report=matchDebug.navigationReport(vec(a),targets.map(vec));
    assert.equal(report.reachable,navNodes);
    assert.ok(report.targets.every(t=>t.reachable));
    for(const b of targets)assert.ok(nav.findPath(vec(a),vec(b)));
  }
  for(const s of layout.walls)for(const [i,v] of s.top.entries())assert.ok(v[1]-s.bottom[i][1]>=.35);
  assert.deepEqual(matchDebug.floorsAt(50,52),[-2,4]);
  assert.equal(physics.raycast(vec([50,-1.9,52]),up,10).surface,'asphalt');
  assert.equal(physics.raycast(vec([83,1.68,51]),up,14).point.y,12);
  assert.ok(!physics.raycast(vec([50,5.68,52]),up,20));
  for(const [site,p] of [['A',[18,12,33]],['B',[83,0,51]]]) {
    assert.ok(CZ.contains(layout.sites[site],vec(p)));
    assert.ok(!CZ.contains(layout.sites[site],vec(p).addScaledVector(up,4)));
  }
});

test('Spillway screens opposing starts including crouch and shoulder offsets',()=>{
  for(const ops of layout.spawns.OPS)for(const mrc of layout.spawns.MRC)
    for(const h of [1.68,.762])for(const k of [1.68,.762])
      for(const x of [-.31,0,.31])for(const z of [-.31,0,.31]) {
        const a=vec(ops).add(vec([x,h,0])),b=vec(mrc).add(vec([z,k,0]));
        assert.ok(physics.raycast(a,b.clone().sub(a).normalize(),a.distanceTo(b)),a.toArray()+' → '+b.toArray());
      }
});
