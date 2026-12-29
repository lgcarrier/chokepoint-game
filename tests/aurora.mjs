import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from '../vendor/three/three.module.min.js';
import {createLayout,addCollision} from '../maps/official/aurora/layout.js';
import {shell} from '../maps/official/aurora/shell.js';
import {roundMap} from '../maps/official/aurora/gameplay.js';
import {worlds} from '../maps/official/worlds.js';
import {createBoxPhysics} from '../engine/simulation/collision.js';
import {addTrianglePhysics} from '../engine/physics.js';
import {createDefusalLocations} from '../engine/simulation/defusal.js';

const layout=createLayout(),physics=addTrianglePhysics(createBoxPhysics(worlds.aurora),1.8);
addCollision(physics,layout);
const {floor}=createDefusalLocations({physics},'Aurora');
const vec=a=>new Vector3(...a), up=vec([0,1,0]);
const movement=CZ.movement, speed=movement.speed('combat_knife');

// Hand-drawn probes, independent of the graph. In particular two height
// levels share (50,35) and a path around the bunker cannot prove the span.
const links=[
  ['OPS → A Short',2,1.5,[45.5,14],[40,18],[40,24]],
  ['Cryo airlock → A',1.5,1.5,[40,24],[31,24]],
  ['OPS → courtyard',2,.5,[45.5,14],[48,25],[48,35],[50,42]],
  ['OPS → north walkway',2,1.5,[45.5,14],[56,18],[56,25]],
  ['generator doors → B',1.5,1.5,[56,25],[67,25]],
  ['A → bridge',1.5,4.5,[26,35],[26.6,29.05],[29.7,29.05],[29.7,35],[50,35]],
  ['bridge → B',4.5,1.5,[50,35],[74,35]],
  ['expedition → west',0,0,[48.5,90],[45,86],[37,85],[23,85],[21,78],[11,77],[11,62]],
  ['container choke → A',0,1.5,[11,62],[11.8,56],[12.7,49],[13,39]],
  ['expedition → trench',0,-3.2,[48.5,90],[50,81],[50.6,71]],
  ['trench → courtyard',-3.2,.5,[50.6,71],[50,60],[50,47]],
  ['trench → ice bulkhead',-3.2,-3.2,[50,63.7],[82,63.7]],
  ['expedition → garage',0,-3.2,[59,90],[63.5,85],[63.5,71],[82,70],[82,60]],
  ['ice stairs → B',-3.2,1.5,[82,60],[82,38]],
  ['lower Mid → A',.5,1.5,[46,39.5],[46,45.3],[41.8,45.3],[41.8,39.5],[30,39.5]],
  ['lower Mid → B',.5,1.5,[53,39.5],[71,39.5]],
];
function walk(y,route,dt=1/120){
  const pos=vec([route[0][0],y,route[0][1]]),vel=new Vector3();
  let ground=true,ticks=0;
  for(const [x,z] of route.slice(1)){
    const start=ticks;
    while(Math.hypot(pos.x-x,pos.z-z)>.23){
      if((ticks-start)*dt>12)assert.fail('Stopped at '+pos.toArray()+' toward '+[x,z]);
      const k=speed/Math.hypot(x-pos.x,z-pos.z);
      movement.approach(vel,(x-pos.x)*k,(z-pos.z)*k,(ground?movement.groundAcceleration:movement.airAcceleration)*dt);
      vel.y-=movement.gravity*dt/2;
      ground=physics.moveCapsule(pos,vel,dt,.32,movement.standHeight,true).onGround;
      if(!ground)vel.y-=movement.gravity*dt/2;
      if(ticks++%4===0)assert.ok(!physics.raycast(pos.clone().addScaledVector(up,.03),up,2.07),'Headroom at '+pos.toArray());
    }
  }
  return {pos,time:ticks*dt};
}
for(const [name,y,Y,...route] of links)test('Aurora '+name+' both ways',()=>{
  for(const [start,end,path] of [[y,Y,route],[Y,y,route.toReversed()]])for(const hz of [60,120]){
    const {pos}=walk(start,path,1/hz);
    assert.ok(Math.abs(pos.y-end)<.18,'Wrong landing '+pos.toArray());
  }
});

test('Aurora connects the entire graph from every start and supports both elevations at Mid',()=>{
  const {matchDebug,nav}=physics;
  const {navNodes,navTiming}=matchDebug.stats();
  assert.equal(navTiming.components,1);
  const targets=[...layout.zones.map(z=>z.anchor),...layout.hostages,layout.rescueGoal,[50,.5,35]];
  const origins=[...layout.spawns.OPS,...layout.spawns.MRC];
  assert.equal(layout.zones.length,10);
  for(const p of [...origins,...targets])floor(...p);
  for(const a of origins){
    const report=matchDebug.navigationReport(vec(a),targets.map(vec));
    assert.equal(report.reachable,navNodes);
    for(const b of targets)assert.ok(nav.findPath(vec(a),vec(b)));
  }
  assert.deepEqual(matchDebug.floorsAt(50,35).slice(0,2),[.5,4.5]);
  for(const [x,y,z,Y] of [[50,.5,35,4.1],[50,4.5,35,7.6],[50,-3.2,68,.99],[82,-3.2,63,1],[16,1.5,25,8.5],[77,1.5,31,9]]){
    const hit=physics.raycast(vec([x,y+.02,z]),up,15);
    assert.ok(Math.abs(hit.point.y-Y)<.005,'Roof '+[x,y,z]);
  }
  assert.ok(!physics.raycast(vec([50,.6,42]),up,20));
});

test('Aurora screens opposing starts at both stances and across the capsule',()=>{
  for(const ops of layout.spawns.OPS)for(const mrc of layout.spawns.MRC)
    for(const h of [1.68,.762])for(const k of [1.68,.762])
      for(const x of [-.31,0,.31])for(const z of [-.31,0,.31]){
        const a=vec(ops).add(vec([x,h,0])),b=vec(mrc).add(vec([z,k,0]));
        assert.ok(physics.raycast(a,b.clone().sub(a).normalize(),a.distanceTo(b)),a.toArray()+' → '+b.toArray());
      }
});

test('Aurora kickplates cover all wall returns and follow slopes at 35 cm',()=>{
  const l=createLayout(),kit={trim:{name:'trim'}},panels=[];
  const report=shell(l,kit,{box(){},beam(){},face(mat,v,n){
    if(mat===kit.trim&&n[1]===0)panels.push(v);
  }},()=>{});
  // Each upper glazing panel rests on its own trimmed opaque sill.
  const glass=l.walls.filter(s=>s.material==='glass');
  for(const s of glass)assert.ok(l.walls.some(w=>w.material==='sill'&&
    w.top.every((p,i)=>p.every((v,j)=>Math.abs(v-s.bottom[i][j])<1e-6))));
  assert.equal(panels.length,(l.walls.length-glass.length)*4);
  assert.equal(report.runs,panels.length);
  for(const [a,b,c,d] of panels)for(const [p,q] of [[a,d],[b,c]]){
    assert.equal(p[0],q[0]);
    assert.equal(p[2],q[2]);
    assert.ok(Math.abs(q[1]-p[1]-.35)<1e-6);
  }
  assert.ok(panels.some(([a,b])=>Math.abs(a[1]-b[1])>4));
});

test('Aurora round anchors, buy zones and footstep ranges follow the active floor',()=>{
  for(const variant of ['hostage','defusal','aurora_skybridge_hold','aurora_blackout_breach']){
    const map=roundMap({physics,level:{layout}},variant==='hostage',variant);
    for(const team of ['OPS','MRC'])for(const p of map.spawns[team])assert.ok(map.buyZones[team].some(b=>CZ.contains(b,p)));
    if(variant==='hostage')assert.equal(map.hostages.length,2);
    else for(const [site,p] of Object.entries(map.siteGoals))assert.ok(CZ.contains(map.sites[site],p));
    const radii=[];
    for(const [x,y,z] of [[50,.5,35],[50,4.5,35],[50,-3.2,68],[82,-3.2,61],[26,1.5,35],[77,1.5,31]]){
      for(const walking of [false,true])map.playFootfall({type:'step',position:{x,y,z},walking},e=>radii.push(e.range));
    }
    assert.deepEqual(radii,[16,28,29,26,21,24]);
  }
});

// Fixed representative lines, from the human seat with the knife out.
// Keep the proposal as a comparison, without modifying shared movement.
test('Aurora measures opening routes, rotation and choke arrivals',t=>{
  const north=[45.5,14],south=[48.5,90],A=[25.4,35.25],B=[77.4,31.9];
  const northA=[north,[40.5,18.9],[40,24],[28,24],[26.5,29],[26.3,32],A];
  const northB=[north,[56,18],[56,25],[66,25],[71,25],[71,30],B];
  const west=[south,[43,85],[39,84.8],[25,81.65],[16,77.3],[11,72.4],[11,62],[11.8,56]];
  const lock=[[12.9,44],[13,41],[17.3,37.7],[17.8,35.3],[21,35.3]];
  const east=[south,[59,88],[63.5,85],[63.5,70.3],[82,70.3],[82,55],[82,43]];
  const hall=[[82,39.6],[80,38],[80,34],B];
  const observed={};
  const record=(name,y,target,path)=>{
    const {time}=walk(y,path);
    observed[name]=+time.toFixed(2);
    t.diagnostic(name+' '+time.toFixed(2)+'s, draft '+target+'s, delta '+(time-target).toFixed(2)+'s');
  };
  record('OPS-A',2,5.2,northA);
  record('OPS-B',2,7.3,northB);
  record('MRC-A',0,13.4,[...west,...lock,A]);
  record('MRC-B',0,13.5,[...east,...hall]);
  // Both sides race to the same point. West is the foot of the raised
  // lab approach at the cargo pinch. East is one metre below the B door
  // in plan. Direct races take the diagonals through the open doorways.
  const cargo=[12.5,52],ice=[81,43];
  record('OPS-West',2,7.9,[north,[40.22,19.89],[38.41,22.53],[18.1,28.85],[17.32,35.86],[14.32,41.74],cargo]);
  record('MRC-West',0,9.3,[...west,cargo]);
  record('OPS-Mid',2,4.2,[north,[47.9,21],[48,28],[50,39]]);
  record('MRC-Mid',0,8,[south,[50,80],[50.6,71],[50,49],[50,39]]);
  record('OPS-Ice',2,7.3,[north,[54.7,19.72],[54.85,23.03],[64.7,24.39],[78.6,30.9],[79.8,36.2],ice]);
  record('MRC-Ice',0,9.6,[south,[60.2,86.1],[64.8,83.4],[65.53,73.59],[78.5,68.49],ice]);
  record('Bridge',1.5,9.2,[A,[26.6,29.05],[29.7,29.05],[29.7,35],[73,35],B]);
  record('Bunker',1.5,12.5,[...northA.toReversed(),...northB.slice(1)]);
  for(const [key,target] of Object.entries({'OPS-A':5.2,'OPS-B':7.3,'MRC-A':13.4,'MRC-B':13.5,
    'OPS-Mid':4.2,'MRC-Mid':8,'OPS-West':7.9,'MRC-West':9.3,'OPS-Ice':7.3,'MRC-Ice':9.6}))
    assert.ok(Math.abs(observed[key]-target)<=.5,key);
  assert.ok(observed.Bridge>=9 && Math.abs(observed.Bridge-9.2)<=.6);
  assert.ok(Math.abs(observed.Bunker-12.5)<=.6);
  // Cutting the corners of the landing or using the extra ground-level
  // doors must also leave time to react to a rotation.
  const rotations=[
    [A,[26.2,29.18],[28.4,28.95],[31.05,33.93],[72.8,34],B],
    ...[[34.3,38.67],[44.76,40.23]].map(([z,v])=>[A,[28,37.9],[36,v],[41.3,v],[42.7,z],[45.7,z],
      [55,39.5],[58.8,v],[64,v],[72.6,39],[75.16,35.29],B])
  ];
  for(const [i,line] of rotations.entries()){
    const times=[line,line.toReversed()].map(route=>walk(1.5,route).time);
    t.diagnostic(['Bridge inside turn','Under the span','Around cargo'][i]+' both ways '+times.map(n=>n.toFixed(2)).join(' / '));
    assert.ok(times.every(n=>n>=9));
  }
  const length=path=>path.slice(1).reduce((sum,[x,z],i)=>sum+Math.hypot(x-path[i][0],z-path[i][1]),0);
  const ratio=length(northA)/length(northB);
  t.diagnostic('OPS approach length ratio '+ratio.toFixed(3));
  assert.ok(ratio>=.65&&ratio<=.8);
  // Following the aisle centres instead of a racing line costs time.
  // Retain the first measurements as a separate reference for playtests.
  const aisles=[
    ['OPS to west cargo south',2,[north,[40,18],[40,24],[34,24],[27,26.5],[17.3,27.5],[17,30],[17.6,36.9],[13,41],west.at(-1)]],
    ['MRC to west cargo south',0,west],
    ['OPS to ice centre',2,[...northB.slice(0,-1),[78,32],[80.25,35],[82,40],east.at(-1)]],
    ['MRC to ice centre',0,east]
  ];
  for(const [name,start,route] of aisles)t.diagnostic(name+' '+walk(start,route).time.toFixed(2)+'s');
});
