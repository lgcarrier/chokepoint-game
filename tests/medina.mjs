import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from '../vendor/three/three.module.min.js';
import {createLayout,addCollision} from '../maps/official/medina/layout.js';
import {roundMap} from '../maps/official/medina/gameplay.js';
import {masonry} from '../maps/official/gorge/masonry.js';
import {worlds} from '../maps/official/worlds.js';
import {createBoxPhysics} from '../engine/simulation/collision.js';
import {addTrianglePhysics} from '../engine/physics.js';
import {createDefusalLocations} from '../engine/simulation/defusal.js';
import {createHumanMovement} from '../engine/simulation/human-movement.js';
import {observeGameplaySound} from '../engine/simulation/sounds.js';

const l=createLayout(),physics=addTrianglePhysics(createBoxPhysics(worlds.medina),1.8);
addCollision(physics,l);
const {floor}=createDefusalLocations({physics},'Medina');
const vec=p=>new Vector3(...p),up=vec([0,1,0]),m=CZ.movement,dt=1/120;
const knife=m.speed('combat_knife');

// Independent threshold traces from the supplied mockup and connection list.
// Each polyline crosses a specific opening, never a graph-selected detour.
const links=[
  ['Riad to Short',2.5,2.5,[44,12],[40.8,20],[38,21.5],[38,28]],
  ['Short to A',2.5,4.5,[38,28],[31,28],[29.6,30.4],[22,31]],
  ['Riad to souk',2.5,1.5,[44,12],[45,17],[48,20],[48,38]],
  ['Riad to gallery',2.5,2.5,[44,12],[47,11],[62,13]],
  ['Gallery steps to B',2.5,1.5,[62,13],[62,28],[66,28],[75.92,28],[75.92,32]],
  ['Souk bridge to Short',1.5,2.5,[48,39],[49,56],[52,57.5],[58,57.5],[58,42],[38,42],[38,28]],
  ['Souk to B',1.5,1.5,[48,39],[58,39],[66,38.2],[75.9,38],[76,35]],
  ['Gate to Spice Alley',0,0,[43,89],[28,85],[18,85],[18,68]],
  ['Spice Alley to A',0,4.5,[18,68],[10,68],[10,39],[18,38],[18,33],[22,31]],
  ['Gate to bazaar',0,-2,[43,89],[49,84],[49,68]],
  ['Bazaar to souk',-2,1.5,[49,68],[49,59],[41,59],[41.9,45],[42,39.5],[48,39.5]],
  ['Drain to cellar',-2,-3,[49,68],[60,68],[81,68]],
  ['Gate to cellar',0,-3,[43,89],[57,86],[68,85],[81,85],[81,80],[80,74],[81,68]],
  ['Cellar steps to B',-3,1.5,[81,68],[81,58],[83,54],[83,43],[76,43],[76,35]],
  ['Upper drying roof',4.5,6.8,[22,31],[15,31.8],[14,30],[14,21]],
  ['Gallery overlook',2.5,4.8,[62,13],[65,14],[81,14],[81,18],[89.5,18],[89.5,25]]
];

function walk(y,path,speed=knife){
  const p=vec([path[0][0],y,path[0][1]]),v=new Vector3();
  let grounded=true,ticks=0;
  for(const [x,z] of path.slice(1)){
    let limit=1600;
    while(Math.hypot(p.x-x,p.z-z)>.24){
      assert.ok(--limit,'Stopped at '+p.toArray()+' heading to '+[x,z]);
      const k=speed/Math.hypot(p.x-x,p.z-z);
      m.approach(v,(x-p.x)*k,(z-p.z)*k,dt*(grounded?m.groundAcceleration:m.airAcceleration));
      v.y-=m.gravity*dt/2;
      grounded=physics.moveCapsule(p,v,dt,.32,m.standHeight,true).onGround;
      if(!grounded)v.y-=m.gravity*dt/2;
      if(++ticks%3===0)assert.ok(!physics.raycast(p.clone().addScaledVector(up,.04),up,2.06),
        'Overhead obstruction at '+p.toArray());
    }
  }
  return {p,seconds:ticks*dt};
}
for(const [name,y,Y,...path] of links)test('Medina • '+name,()=>{
  for(const [start,end,route] of [[y,Y,path],[Y,y,path.toReversed()]]){
    const {p}=walk(start,route);
    assert.ok(Math.abs(p.y-end)<.15,'Wrong level '+p.toArray());
  }
});

test('Medina • all spawn slots can reach every zone, objective and navigation node',()=>{
  const {matchDebug,nav}=physics,{navNodes,navTiming}=matchDebug.stats();
  assert.equal(navTiming.components,1);
  assert.equal(l.zones.length,10);
  const goals=[...l.zones.map(z=>z.anchor),...l.hostages,l.rescueGoal,[14,6.8,21],[77,4.8,18],[46,4.8,42],[46,1.5,42]];
  for(const p of goals)floor(...p);
  for(const side of ['OPS','MRC']){
    assert.equal(l.spawns[side].length,5);
    for(const p of l.spawns[side]){
      assert.ok(CZ.contains(l.buyZones[side][0],floor(...p)));
      const report=matchDebug.navigationReport(vec(p),goals.map(vec));
      assert.equal(report.reachable,navNodes);
      for(const t of report.targets)assert.ok(t.reachable);
      for(const q of goals)assert.ok(nav.findPath(vec(p),vec(q)));
    }
  }
});
test('Medina • spawns are screened for both stances, including shoulder offsets',()=>{
  for(const a of l.spawns.OPS)for(const b of l.spawns.MRC)
    for(const h of [m.standingEye,m.crouchedEye])for(const k of [m.standingEye,m.crouchedEye])
      for(const i of [-.31,0,.31])for(const j of [-.31,0,.31]){
        const p=vec(a).add(vec([i,h,0])),q=vec(b).add(vec([j,k,0]));
        assert.ok(physics.raycast(p,q.clone().sub(p).normalize(),p.distanceTo(q)));
      }
});

test('Medina • simultaneous supports and covered routes',()=>{
  for(const [x,z,y,surface,cover] of [[48,42,4.8,'wood',false],[48,42,1.5,'cobble',true],
    [47,58,1.5,'cobble',false],[47,58,-2,'vault',true],[81,68,-3,'vault',true],
    [77,18,1.5,'wet',true],[77,18,4.8,'wood',true],[22,31,4.5,'adobe',false]]){
    const p=vec([x,y+.2,z]),hit=physics.raycast(p,vec([0,-1,0]),.35);
    assert.ok(Math.abs(hit.point.y-y)<.01);
    assert.equal(hit.surface,surface);
    assert.equal(!!physics.raycast(p,up,12),cover);
  }
});

test('Medina • 0.35 m dark stone kickplates follow every wall edge and stair tread',t=>{
  const darkFaces=new Map(),kit=new Proxy({},{get:(_,key)=>key});
  const strips=masonry({slabs:l.slabs.filter(s=>s.kind!=='stock'),rails:l.rails},kit,{
    box(){},beam(){},
    face(material,p,n,shade=1){if(material==='darkStone')darkFaces.set(p,shade);}
  });
  let index=0;
  for(const wall of l.walls)for(const [edge,a] of wall.bottom.entries()){
    const b=wall.bottom[(edge+1)%4];
    const count=wall.stepped?Math.max(1,Math.ceil(Math.abs(a[1]-b[1])/.185)):1;
    for(let i=0;i<count;i++){
      const strip=strips[index++],where=wall.id+' at '+a+' tread '+i;
      assert.ok(darkFaces.get(strip)<1,where);
      for(const end of [0,1]){
        const foot=strip[end],top=strip[3-end];
        assert.ok(Math.abs(top[1]-foot[1]-.35)<1e-8,where);
        for(const axis of [0,1,2]){
          const fraction=(i+(axis===1&&wall.stepped ? .5 : end))/count;
          // Allow the 9 mm projection and the mitres at corners.
          assert.ok(Math.abs(foot[axis]-a[axis]-(b[axis]-a[axis])*fraction)<.011,where);
        }
      }
    }
  }
  assert.equal(index,strips.length);
  t.diagnostic(l.walls.length+' walls and parapets, '+index+' kickplates');
});

test('Medina • crouch jumps from the drying crate and lower coping stay inside A',()=>{
  const controls=createHumanMovement({physics,players:[]});
  for(const [start,yaw,jumps,peak] of [
    [[29.9,8.22,22],Math.atan2(.8,1),1,9.75],
    [[28.8,4.5,36.2],Math.PI/2,2,7.45]
  ]){
    const actor={position:vec(start),human:true,alive:true,weapon:'combat_knife',yaw};
    controls.reset(actor);
    let highest=start[1];
    for(let tick=0;tick<jumps*50+8;tick++){
      const frame=tick%50;
      controls.move(actor,{forward:1,right:0,walk:false,jump:frame===8,crouch:frame>8&&frame<44},1/60);
      highest=Math.max(highest,actor.position.y);
      assert.ok(actor.position.x<32,'Crossed the east edge from '+start);
    }
    assert.ok(highest>peak,'Jump did not clear the original rim from '+start);
    assert.ok(actor.onGround);
    if(jumps===2)assert.ok(Math.abs(actor.position.y-6.05)<.01,'Landed on an invisible rim');
  }
});

test('Medina • running cues follow the surface underfoot and walking is silent',()=>{
  const map=roundMap({physics,level:{layout:l}});
  for(const [point,radius,material,profile] of [
    [[48,1.5,42],19,'stone'],[[48,4.8,42],27,'wood'],[[22,4.5,31],20,'stone'],
    [[44,2.5,12],21,'stone'],[[10,2.25,49],21,'stone'],
    [[77,1.5,18],23,'stone'],[[77,4.8,18],27,'wood'],
    [[47,-2,58],28,'stone','stone_vault'],[[81,-3,68],28,'stone','stone_vault']
  ]){
    const step={type:'step',position:vec(point),loudness:.8},heard=[];
    map.playFootfall(step,event=>{
      assert.equal(event.audioMaterial,material);
      assert.equal(event.eqProfile,profile);
      observeGameplaySound({observeSound:cue=>heard.push(cue.radius)},'live',event,event.position);
    });
    assert.deepEqual(heard,[radius],'Bot hearing at '+point);
    map.playFootfall({...step,walking:true},()=>assert.fail('Audible walk at '+point));
  }
});
