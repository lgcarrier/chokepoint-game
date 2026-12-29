import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from '../vendor/three/three.module.min.js';
import {createLayout,addCollision} from '../maps/official/caldera/layout.js';

import {masonry} from '../maps/official/caldera/masonry.js';
import {worlds} from '../maps/official/worlds.js';
import {createBoxPhysics} from '../engine/simulation/collision.js';
import {addTrianglePhysics} from '../engine/physics.js';
import {createDefusalLocations} from '../engine/simulation/defusal.js';

const l=createLayout(),physics=addTrianglePhysics(createBoxPhysics(worlds.caldera),1.8);
addCollision(physics,l);
const {floor}=createDefusalLocations({physics},'Caldera'),vec=p=>new Vector3(...p),up=vec([0,1,0]);
const movement=CZ.movement,dt=1/120,speed=movement.speed('combat_knife');

// Hand-traced passage probes, independent of pathfinding. Each XZ polyline
// starts and ends on a flat landing and must cross its specific threshold.
const routes=[
  ['square to west portico',5,5,[45,14],[39,18],[36,18],[36,26]],
  ['short to chapel',5,6.5,[36,26],[26,27],[17,28]],
  ['square to rooftop',5,3,[45,14],[48,19],[48,44]],
  ['square to cooperage',5,3.5,[45,14],[54,18],[64,18],[64,22],[58,22],[58,29]],
  ['cooperage to wine court',3.5,3.5,[58,29],[68,30],[81,28]],
  ['mid west stairs',3,5,[48,44],[38,43],[38,31],[36,26]],
  ['mid east stairs',3,3.5,[48,44],[51,41],[59,41],[58,29]],
  ['harbor to bend',0,3,[49,90],[34,85],[16,85],[16,59],[10,59]],
  ['bend to chapel',3,6.5,[10,59],[9,42],[9,36],[14,32],[17,28]],
  ['harbor to vault',0,-1.5,[49,90],[48,85],[48,68]],
  ['vault to blue steps through the well',-1.5,3,[48,68],[48,53],[56,53],[56,41],[48,41],[48,44]],
  ['vault to blue steps by the west flight',-1.5,3,[48,68],[40,68],[40,44],[48,44]],
  ['vault to tunnel',-1.5,-2.5,[48,68],[81,68]],
  ['harbor to east',0,-2.5,[49,90],[65,87],[81,87],[81,68]],
  ['tunnel to wine court',-2.5,3.5,[81,68],[81,36],[81,28]]
];

function walk(y,route){
  const pos=vec([route[0][0],y,route[0][1]]),velocity=new Vector3();
  let grounded=true,ticks=0;
  for(const [x,z] of route.slice(1)){
    let remaining=1200;
    while(Math.hypot(x-pos.x,z-pos.z)>.235){
      assert.ok(--remaining,'Blocked at '+pos.toArray()+' approaching '+[x,z]);
      const k=speed/Math.hypot(x-pos.x,z-pos.z);
      movement.approach(velocity,(x-pos.x)*k,(z-pos.z)*k,
        dt*(grounded?movement.groundAcceleration:movement.airAcceleration));
      velocity.y-=movement.gravity*dt/2;
      grounded=physics.moveCapsule(pos,velocity,dt,.32,movement.standHeight,true).onGround;
      if(!grounded)velocity.y-=movement.gravity*dt/2;
      if(++ticks%3===0)assert.ok(!physics.raycast(pos.clone().addScaledVector(up,.03),up,2.07),
        'Low clearance at '+pos.toArray());
    }
  }
  return {pos,seconds:ticks*dt};
}
for(const [name,y,Y,...route] of routes)test('Caldera '+name+' both directions',()=>{
  for(const [start,end,path] of [[y,Y,route],[Y,y,route.toReversed()]]){
    const {pos}=walk(start,path);
    assert.ok(Math.abs(pos.y-end)<.2,'Wrong landing '+pos.toArray());
  }
});

test('Caldera forms one layered graph from all ten starts',t=>{
  const {matchDebug,nav}=physics,{navNodes,navTiming}=matchDebug.stats();
  assert.equal(navTiming.components,1,JSON.stringify(matchDebug.stats()));
  t.diagnostic(JSON.stringify(matchDebug.stats()));
  assert.equal(l.zones.length,10);
  assert.equal(l.hostages.length,2);
  const targets=[...l.zones.map(z=>z.anchor),...l.hostages,l.rescueGoal,...Object.values(l.goals)];
  for(const a of targets)floor(...a);
  for(const team of ['OPS','MRC']){
    assert.equal(l.spawns[team].length,5);
    for(const a of l.spawns[team]){
      assert.ok(CZ.contains(l.buyZones[team][0],floor(...a)));
      const report=matchDebug.navigationReport(vec(a),targets.map(vec));
      assert.equal(report.reachable,navNodes);
      assert.ok(report.targets.every(t=>t.reachable));
      for(const b of targets)assert.ok(nav.findPath(vec(a),vec(b)));
    }
  }
  for(const [id,goal] of Object.entries(l.goals)){
    assert.ok(CZ.contains(l.sites[id],vec(goal)));
    assert.ok(!CZ.contains(l.sites[id],vec(goal).addScaledVector(up,3)));
  }
});

test('Caldera starts are screened at both stances and shoulder offsets',()=>{
  const heights=[movement.standingEye,movement.crouchedEye];
  for(const ops of l.spawns.OPS)for(const mrc of l.spawns.MRC)
    for(const h of heights)for(const k of heights)for(const x of [-.31,0,.31])for(const z of [-.31,0,.31]){
      const a=vec(ops).add(vec([x,h,0])),b=vec(mrc).add(vec([z,k,0]));
      assert.ok(physics.raycast(a,b.clone().sub(a).normalize(),a.distanceTo(b)),a.toArray()+' to '+b.toArray());
    }
});

test('Caldera preserves the long cliff angle, upper Mid duel and short sightline into B',()=>{
  function visible(a,b){
    const from=vec(a).addScaledVector(up,movement.standingEye);
    const to=vec(b).addScaledVector(up,movement.standingEye);
    return !physics.raycast(from,to.clone().sub(from).normalize(),from.distanceTo(to));
  }
  assert.ok(visible([9,6.5,36],[9,3,59]));
  assert.ok(visible([38,5,31],[38,3,47]));
  assert.ok(visible([81,3.5,38],[81,3.5,26]));
  assert.ok(!visible([81,-2.5,60],[81,3.5,26]));
  assert.ok(!visible([48,3,49],[48,-1.5,49]));
});

test('Caldera opening distances and rotation follow the connected route network',t=>{
  const {A,B}=l.goals,start=l.spawns.OPS[0];
  const metres=(a,b)=>{
    const from=vec(a),path=physics.nav.findPath(from,vec(b));
    assert.ok(path?.length);
    return path.reduce((d,p,i)=>d+p.distanceTo(i?path[i-1]:from),0);
  };
  const a=metres(start,A),b=metres(start,B),rotation=metres(A,B);
  t.diagnostic(JSON.stringify({a,b,ratio:a/b,rotation,knifeSpeed:speed}));
  assert.ok(a/b>=.65&&a/b<=.80);
  // A guard on the planner's chosen line. Actual keyboard runs are in the map notes.
  assert.ok(rotation/speed>=11.5);
});

test('Mid separates the cellar floor and roof, with a real stairwell open to the sky',()=>{
  for(const [x,y,z,ceiling] of [[48,-1.5,49,2.4],[81,-2.5,68,2.8],[82,3.5,19,8.5]]){
    assert.ok(Math.abs(physics.raycast(vec([x,y+.05,z]),up,8).point.y-ceiling)<.06);
    assert.ok(physics.canStand(vec([x,y,z]),movement.standHeight,.32));
  }
  for(const p of [[48,3.05,49],[56,-1.45,53],[81,3.55,28],[17,6.55,28]])
    assert.ok(!physics.raycast(vec(p),up,15));
  for(const y of [3,-1.5]){
    const p=vec([48,y,49]);
    assert.equal(physics.matchDebug.nearestNav(p.x,y,p.z).y,y);
    assert.equal(physics.raycast(p.clone().addScaledVector(up,.3),up.clone().negate(),1).surface,y===3?'flagstone':'vault');
  }
});

test('Caldera kickplates follow four sides of every wall and every individual riser in the basalt batch',t=>{
  const k=new Proxy({},{get:(_,key)=>key});
  const faces=[],finishes=new Set();
  const strips=masonry(l,k,{
    box:m=>finishes.add(m),beam:m=>finishes.add(m),
    face:(m,p,n,shade)=>{if(shade===.62&&m==='darkStone')faces.push(p);else finishes.add(m);}
  });
  assert.ok(finishes.has('darkStone'));
  assert.equal(faces.length,strips.length);
  const close=(x,y)=>Math.abs(x-y)<.011;
  for(const [i,strip] of strips.entries()){
    assert.equal(strip,faces[i]);
    for(const a of [0,1])assert.ok(Math.abs(strip[3-a][1]-strip[a][1]-.35)<1e-8);
  }
  for(const s of l.walls)for(let j=0;j<4;j++){
    const a=s.bottom[j],b=s.bottom[(j+1)%4];
    const n=s.stepped?Math.max(1,Math.ceil(Math.abs(a[1]-b[1])/.18)):1;
    for(let i=0;i<n;i++){
      const matches=(p,q)=>p.every((v,k)=>close(v,a[k]+(b[k]-a[k])*(k===1&&s.stepped?i+.5:q)/n));
      assert.ok(strips.some(([p,q])=>matches(p,i)&&matches(q,i+1)),s.id+' at '+a);
    }
  }
  t.diagnostic(l.walls.length+' walls, '+strips.length+' strips');
});

test('Caldera cover distinguishes two penetrable oak faces from the limestone ribs',async()=>{
  const {tracePlayerPellet}=await import('../engine/combat/firearms.js');
  const {CP_WEAPON_DATA}=await import('../engine/combat/arsenal.js');
  function through(x,y,z,weapon){
    const diagnostics={blocked:0,penetrations:0};
    const hit=tracePlayerPellet(physics,vec([x,y,z]),vec([0,0,-1]),CP_WEAPON_DATA.guns[weapon],{},{
      raycastActors:(p,d,r)=>p.z-(z-4)<r?{dist:p.z-(z-4)}:null,
      actorHit:()=>({enemy:true}),worldHit(){},diagnostics
    });
    return {hit,diagnostics};
  }
  for(const p of [[75.3,4.37,29],[18.5,7.32,35.8],[45,-.47,59]]){
    const {hit,diagnostics}=through(...p,'apex_338');
    assert.equal(hit.enemy,true,JSON.stringify({p,diagnostics}));
    assert.deepEqual(diagnostics.lastShot.trace.map(t=>t.surface),['wood','wood']);
    assert.equal(through(...p,'volk_9x19').hit.surface,'wood');
  }
  const {hit,diagnostics}=through(78,5.1,25.2,'apex_338');
  assert.equal(hit.surface,'concrete');
  assert.equal(diagnostics.penetrations,0);
});
