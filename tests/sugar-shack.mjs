import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three/three.module.min.js';
import {createChasmMesher} from '../maps/shared/chasm-art.js';
import {quebecHostageCast} from '../maps/shared/quebec-hostages.js';
import {buildRoofs} from '../maps/official/sugar-shack/timber-roofs.js';
import {createLayout,addCollision} from '../maps/official/sugar-shack/layout.js';
import {worlds} from '../maps/official/worlds.js';
import {createBoxPhysics} from '../engine/simulation/collision.js';
import {addTrianglePhysics} from '../engine/physics.js';
import {createDefusalLocations} from '../engine/simulation/defusal.js';
import {tracePlayerPellet} from '../engine/combat/firearms.js';
import {CP_WEAPON_DATA} from '../engine/combat/arsenal.js';
import '../engine/audio/sound.js';
import {roundMap} from '../maps/official/sugar-shack/gameplay.js';
import {buildWalls} from '../maps/official/sugar-shack/art.js';

const {Vector3}=THREE;
const l=createLayout(),physics=addTrianglePhysics(createBoxPhysics(worlds['sugar-shack']),1.8);
addCollision(physics,l);
const {floor}=createDefusalLocations({physics},'Sugar Shack');
const vec=p=>new Vector3(...p),up=vec([0,1,0]),movement=CZ.movement;

// Trace the 13 passages from the drawing independently of AI routing. Each
// polyline crosses the specific doorway or stair, including both landings.
const west=[[56,89],[46,87],[29,85],[18,81],[17,72],[16,63]];
const long=[[16,63],[17,56],[17.5,52],[18,49],[21,46],[21,39],[24,32],[26,31]];
const east=[[56,89],[63,83],[73,78],[82,74],[86,71],[86,66],[82,63],[74,63]];
const taffy=[[74,63],[72,59],[73,55],[82,51],[82,45],[82,40],[79,35]];
const yard=[[45,13],[47,22],[49,31],[49,39]];
const sideA=[[45,13],[44,21],[39,22],[37,22],[36,28],[26,31]];
const porch=[[45,13],[50,19],[53,20],[57,21]];
const sideB=[[57,21],[61,23],[66,23],[70,23],[76,24],[77.5,30],[77.5,35],[79,35]];
const midA=[[49,39],[43,36],[36,36],[29,35],[26,31]];
const midB=[[49,39],[49.5,31],[52,27.5],[56.5,32],[58,36],[65,36],[68,34],[75,34],[75,31],[77.5,31],[79,35]];
const south=[[56,89],[48,86],[47.7,83],[47.7,74],[47.7,68]];
const climb=[[47.7,68],[48,63],[54,62],[55.7,59],[55.7,49.2],[53.5,49.2],[53.5,41],[49,39]];
const routes=[
  ['north to barn',0,0,sideA],['north to yard',0,0,yard],['north to porch',0,0,porch],
  ['porch to hall',0,0,sideB],['yard to barn',0,0,midA],['yard to hall',0,0,midB],
  ['south to grove',0,0,west],['grove to barn',0,0,long],
  ['grove to cellar',0,-3.2,[[16,63],[17,66],[19,68.6],[26,68.6],[38,68.6],[47.7,68]]],
  ['south to cellar',0,-3.2,south],['cellar to yard',-3.2,0,climb],
  ['south to east',0,0,east],['east through taffy to hall',0,0,taffy]
];

function walk(y,route,speed=movement.speed('combat_knife')){
  const dt=1/120,pos=vec([route[0][0],y,route[0][1]]),velocity=new Vector3();
  let ticks=0,grounded=true;
  for(const [x,z] of route.slice(1)){
    let budget=700;
    while(Math.hypot(x-pos.x,z-pos.z)>.23){
      assert.ok(--budget,'Blocked at '+pos.toArray()+' toward '+[x,z]);
      const k=speed/Math.hypot(x-pos.x,z-pos.z);
      movement.approach(velocity,(x-pos.x)*k,(z-pos.z)*k,dt*(grounded?movement.groundAcceleration:movement.airAcceleration));
      velocity.y-=movement.gravity*dt/2;
      grounded=physics.moveCapsule(pos,velocity,dt,.32,movement.standHeight,true).onGround;
      if(!grounded)velocity.y-=movement.gravity*dt/2;
      if(++ticks%3===0)assert.ok(!physics.raycast(pos.clone().addScaledVector(up,.03),up,2.07),'Headroom at '+pos.toArray());
    }
  }
  return {pos,seconds:ticks*dt};
}
for(const [name,y,Y,route] of routes)test('Sugar Shack '+name+' in both directions',()=>{
  for(const [start,end,path] of [[y,Y,route],[Y,y,route.toReversed()]]){
    const {pos}=walk(start,path);
    assert.ok(Math.abs(pos.y-end)<.2,'Wrong landing '+pos.toArray());
  }
});

test('Sugar Shack timings from the lead spawn through the indicated gates',t=>{
  const join=(a,b)=>a.concat(b.slice(1));
  const overland=[[56,89],[50,71],[50,66],[53.2,56],[53.2,41],[49,39]];
  // Also check the exposed shortcut and the two lane contacts. Timings on
  // the covered rotation aren't a lower bound on what a player can do.
  const shortcut=[[49,39],[52,40],[57,37],...midB.slice(5)];
  const shed=[[17,56],[17.5,52],[18,49],[21,46],[21,39],[23,34],[29,31],[36,28]];
  const pavilion=[[82,50],[82,45],[82,40],[79,35]];
  const paths={northA:sideA,northB:join(porch,sideB),southA:join(west,long),southB:join(east,taffy),
    northYard:yard,southYard:overland,rotate:join(midA.toReversed(),midB),
    exposedRotation:join(midA.toReversed(),shortcut),
    northSheds:sideA.slice(0,4).concat(shed.toReversed()),southSheds:west.concat([shed[0]]),
    northPavilion:join(join(porch,sideB),pavilion.toReversed()),southPavilion:east.concat(taffy.slice(1,4),[pavilion[0]]),
    southCellarYard:join(south,climb),southCellarA:join(join(south,climb),midA)};
  const targets={northA:5.1,northB:7.2,southA:13.6,southB:13.4,northYard:4.3,southYard:8.4,rotate:12.2};
  const times={};
  for(const [name,path] of Object.entries(paths)){
    const seconds=times[name]=walk(0,path).seconds;
    t.diagnostic(name+' '+seconds.toFixed(2)+' s ('+walk(0,path,movement.speed('kz_47')).seconds.toFixed(2)+' rifle)');
    if(name in targets)assert.ok(Math.abs(seconds-targets[name])<=.5,name+' '+seconds);
  }
  assert.ok(times.rotate>=11.5);
  const length=path=>path.slice(1).reduce((sum,[x,z],i)=>sum+Math.hypot(x-path[i][0],z-path[i][1]),0);
  const ratio=length(paths.northA)/length(paths.northB);
  assert.ok(ratio>=.65&&ratio<=.8,ratio);
});

test('Sugar Shack kickplates cover all four sides of every wall and step with the stairs',()=>{
  const kit={darkStone:'stone',darkWood:'wood'};
  const bands=buildWalls(l,kit,{box(){},face(material,strip){
    assert.ok(['wood','stone'].includes(material));
    for(const [a,b] of [[0,3],[1,2]])assert.ok(Math.abs(strip[b][1]-strip[a][1]-.35)<1e-6);
  }});
  for(const w of l.walls){
    const faces=bands.filter(b=>b.id===w.id);
    assert.equal(faces.length,w.stair?23:4,w.id);
    if(w.stair)assert.equal(new Set(faces.map(b=>b.strip[0][1])).size,21);
  }
});

test('Sugar Shack porch and taffy roofs stop at the inside faces of the dining hall walls',()=>{
  const roofs=l.roofs.filter(r=>['porch','taffy','hall'].includes(r.id));
  const hall=roofs.find(r=>r.id==='hall');
  const kit=Object.fromEntries(['wood','darkWood','cream','iron','brass','snow'].map(name=>
    [name,new THREE.MeshStandardMaterial({name})]));
  // The hall has its own interior braces. Only the adjoining roofs must
  // stay outside. Their rain planes still overlap at the seams by design.
  function interiorVertices(parts){
    const mesh=createChasmMesher(THREE,kit),root=new THREE.Group();
    const cover=buildRoofs(THREE,{roofs:parts},kit,mesh);
    assert.equal(cover.length,parts.length*2,'both rain planes on each roof');
    mesh.build(root);
    let count=0;
    for(const child of root.children){
      const p=child.geometry.attributes.position;
      for(let i=0;i<p.count;i++){
        const x=p.getX(i),z=p.getZ(i);
        if(x>hall.x0+.32 && x<hall.x1-.32 && z>hall.z0+.32 && z<hall.z1-.32)count++;
      }
    }
    return count;
  }
  const inside=interiorVertices([hall]);
  assert.ok(inside>0);
  assert.equal(interiorVertices(roofs),inside);
});

test('Sugar Shack steel stops a KZ-47 round, the dining screens and tabletops allow penetration',()=>{
  for(const [start,dir,surface,through] of [
    [[21,1.2,25.5],[0,0,-1],'metal',false],[[68,1.2,29],[1,0,0],'wood',true],[[73,1.05,29],[0,0,-1],'wood',true]
  ]){
    const diagnostics={blocked:0,penetrations:0};
    const shot=tracePlayerPellet(physics,vec(start),vec(dir),CP_WEAPON_DATA.guns.kz_47,{},{
      diagnostics,worldHit(){},
      raycastActors(p,d,limit,eye){
        const dist=3.9-p.distanceTo(eye);
        return dist>=0&&dist<=limit?{dist}:null;
      },
      actorHit(enemy,damage){return {enemy,damage};}
    });
    assert.equal(diagnostics.lastShot.trace[0].surface,surface);
    assert.equal(diagnostics.lastShot.hitEnemy,through);
    if(through)assert.ok(shot.damage>0&&diagnostics.penetrations===1);
  }
});

test('Sugar Shack routes footsteps by actual floor, including the two levels of Mid',()=>{
  const m=roundMap({physics,level:{layout:l}},false,'defusal');
  const ctx={sampleRate:24000,createBuffer(channels,n){
    const samples=new Float32Array(n);
    return {getChannelData:()=>samples};
  }};
  const clips=new Set();
  for(const [point,material,radius,echo] of [
    [[56,0,89],'thaw_mud',20],[[45,0,13],'gravel',19],[[47.7,0,68],'slush',20],
    [[47.7,-3.2,68],'stone',28,'stone_vault'],[l.goals.A,'wood',26,'stone_vault'],[l.goals.B,'wood',25]
  ]){
    const position=vec(point);
    const step=walking=>m.playFootfall({type:'step',side:'left',loudness:.8,position,walking},e=>e);
    const event=step(false),mud=material==='thaw_mud';
    assert.equal(event.audioMaterial,material);
    assert.equal(event.eqProfile,echo);
    assert.equal(event.range*event.loudness,radius);
    assert.equal(m.audibleWalkAt(position),mud);
    assert.equal(step(true)?.range,mud?3/.8:undefined);
    const samples=CPAudioSFX.buffer(ctx,event).getChannelData(0);
    assert.ok(samples.every(Number.isFinite)&&samples.some(n=>Math.abs(n)>.01));
    clips.add(samples);
  }
  assert.equal(clips.size,5);
});

test('Sugar Shack splits, retakes and mission restrictions use the same round map',()=>{
  const game={physics,level:{layout:l}};
  const map=roundMap(game,false,'defusal');
  const players=Object.entries(map.spawns).flatMap(([team,starts])=>
    starts.map((position,i)=>({id:team+i,team,position})));
  const state={players,remaining:90,roundElapsed:1,objective:{}};
  for(const [site,seed,lanes] of [['A',1,{grove:3,cellarA:2}],['B',2,{porch:5}],['B',1,{porch:2,cellarB:3}]]){
    state.objective={};
    const order=map.createOpening({match:{state},site,seed,round:1});
    const defenders=players.slice(0,5).map(p=>order(p).position.x);
    assert.equal(defenders.filter(x=>x<39).length,2);
    assert.equal(defenders.filter(x=>x>63).length,2);
    const attackers=players.slice(5).map(p=>order(p).role);
    for(const [lane,n] of Object.entries(lanes))assert.equal(attackers.filter(v=>v==='sugar-'+lane).length,n);
    state.objective.planted=true;
    for(const p of players)assert.equal(order(p),null);
  }
  for(const [id,team] of [['sugar_boiler_hold','OPS'],['sugar_forest_flank','MRC']]){
    const mission=roundMap(game,false,id);
    assert.equal(mission.missionTeam,team);
    assert.deepEqual(Object.keys(mission.sites),['A']);
  }
  const rescue=roundMap(game,true);
  assert.equal(rescue.hostages.length,4);
  assert.equal(rescue.hostageCast,quebecHostageCast);
  assert.equal(rescue.id,'sugar-shack');
  assert.equal(rescue.spawns.OPS[0].z,map.spawns.MRC[0].z);
  assert.ok(CZ.contains(rescue.rescueZones[0],rescue.rescueGoal));
});

test('Sugar Shack has one walkable network through both layers and no spawn sightline',()=>{
  const {matchDebug,nav}=physics,{navNodes,navTiming,navLayers}=matchDebug.stats();
  assert.equal(navTiming.components,1);
  assert.ok(navLayers>0);
  assert.equal(l.zones.length,9);
  const targets=[...l.zones.map(z=>z.anchor),...l.hostages,l.rescueGoal,[47.7,0,68]];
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
  const eyes=[movement.standingEye,movement.crouchedEye];
  for(const p of l.spawns.OPS)for(const q of l.spawns.MRC)
    for(const h of eyes)for(const k of eyes)for(const x of [-.31,0,.31])for(const u of [-.31,0,.31]){
      const a=vec(p).add(vec([x,h,0])),b=vec(q).add(vec([u,k,0]));
      assert.ok(physics.raycast(a,b.clone().sub(a).normalize(),a.distanceTo(b)),a.toArray()+' to '+b.toArray());
    }
  for(const [p,ceiling] of [[[26,.1,31],5.6],[[79,.1,35],5.3],[[47.7,-3,68],-.2]])
    assert.ok(Math.abs(physics.raycast(vec(p),up,10).point.y-ceiling)<.001);
  assert.equal(physics.raycast(vec([47.7,.1,68]),up,10),null);
});
