import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three/three.module.min.js';
import {square,group,mesh} from './district-fixture.js';
import {ruralTerrain} from './rural-fixture.js';
import {createRuralTerrain,validateRuralTerrain,installRuralRounds} from '../maps/community/v2/rural-terrain.js';

const V=THREE.Vector3;
function fixture(){
  const t=ruralTerrain();
  t.doors=[{id:'hinge',min:[-1,0,-.1],max:[1,2,.1],pivot:[-1,1,0],speed:Math.PI/2,angle:Math.PI/2,wait:2,
    positions:[-1,0,0,1,0,0,1,2,0,-1,0,0,1,2,0,-1,2,0]}];
  t.breakables=[{id:'window',min:[4,0,3],max:[6,2,3.1],glass:true,health:40,
    positions:[4,0,3,6,0,3,6,2,3,4,0,3,6,2,3,4,2,3]}];
  t.ladders=[{min:[2,0,4],max:[3,3,4.2]}];
  t.water=[{min:[-3,-1,-9],max:[3,.1,-8]}];
  const names=new Map([...t.doors,...t.breakables].map(b=>[b.id,group(b.id,[mesh()])]));
  return {t,names};
}

test('The shared rescue and solo terrain checks all layers, motion data, sounds and actor references',()=>{
  const {t,names}=fixture();
  assert.equal(validateRuralTerrain(t,names),t);
  for(const mutate of [
    t=>t.baseCount=0,t=>t.baseCount=3,t=>t.baseCount=.5,t=>t.premise='<b>',
    t=>t.visitor.remaster=[-1],t=>t.teams.MRC.pop(),t=>t.radius=-1,t=>t.cast.theme=[12],
    t=>t.enemySpawns.pop(),t=>t.enemySpawns[0][1]='missing',t=>t.relays.pop(),
    t=>t.relays[0].id=t.relays[1].id,t=>t.audio[0].track='code.js',t=>t.audio[0].synth='unsupported',
    (t,n)=>n.set('hinge',null),(t,n)=>n.delete('window'),t=>t.breakables[0].id='hinge',
    t=>t.breakables[0].positions[1]=7,t=>t.breakables[0].health=0,t=>t.breakables[0].onBreak='code',
    t=>t.doors[0].speed=0,t=>t.doors[0].angle=0,t=>t.doors[0].pivot[2]=5,t=>t.doors[0].positions.pop(),
    t=>t.ladders[0].max[1]=0,t=>t.water[0].max[1]=-2,t=>t.interiorBoxes.push([3,3,3,2,2,2])
  ]){
    const {t,names}=fixture();
    mutate(t,names);
    assert.throws(()=>validateRuralTerrain(t,names),/Invalid/,String(mutate));
  }
});

async function stage(context,variant='hostage'){
  const {t,names}=fixture(),solo=variant!=='hostage';
  const previous=globalThis.window;
  context.after(()=>{if(previous===undefined)delete globalThis.window;else globalThis.window=previous;});
  globalThis.window={__CHOKEPOINT_MAP:{name:'Plaza',group:solo?'solo':'hostage',variant,worldBox:square().world}};
  const {d3,Dy,il}=await import('../engine/world.js'),{sAP}=await import('../engine/physics.js');
  const g={THREE,events:Dy(),rng:il(1),renderer:{shadowMap:{}},render:{post:{}},enemies:{list:[]},
    player:{pos:new V(8,0,-8),vel:new V(),alive:true}};
  const root=new THREE.Group();
  for(const key of names.keys()){
    const object=new THREE.Group();object.name=key;root.add(object);
  }
  for(const r of t.relays){
    const relay=new THREE.Group(),dynamic=new THREE.Group();
    relay.name='relay_node';relay.position.set(...r.pos);dynamic.name='relay_dynamic';
    dynamic.add(new THREE.Mesh(),new THREE.Mesh(),new THREE.Mesh());
    relay.add(dynamic);root.add(relay);
  }
  g.physics=sAP(d3(g),g,solo?1.5:1.8);
  g.level=createRuralTerrain(g,t,root);
  return {g,t,root,level:g.level};
}

for(const variant of ['hostage','restored','remaster']){
  test('Patrol checks and the correct collision layers load for '+variant,async context=>{
    const {g,t,level}=await stage(context,variant);
    assert.equal(level.solo,variant!=='hostage');
    assert.equal(level.diagnostics().nav.triangles,variant==='restored'?6:7);
    assert.equal(level.diagnostics().groundSpawnCount,6);
    assert.equal(level.diagnostics().airSpawnCount,1);
    assert.equal(g.physics.ladders.length,1);
    assert.equal(level.contactMaterial(new V(1,0,-8.5),true),'water');
    assert.equal(level.contactMaterial(new V(1,-.8,-8.5),true),'water_deep');
    assert.equal(level.visitorSalt,t.visitor[variant]);
    for(const {object} of level.objectives){
      assert.equal(object.visible,level.solo);
      object.userData.setState('cut');
    }
    level.update(.1);
    assert.ok(level.objectives.every(({object})=>object.userData.state==='cut'));
    const api={installMatchRounds:(game,cfg,options)=>options.createMap(game)};
    const layout=await installRuralRounds(g,{},t,variant,api);
    if(level.solo)return assert.equal(layout,undefined);
    assert.equal(layout.hostages.length,t.hostages.length);
    const width=b=>b.max.x-b.min.x;
    assert.equal(width(layout.buyZones.OPS[0]),6);
    assert.equal(width(layout.rescueZones[0]),4);
  });
}

test('Swing doors open away from either side, pause against actors and close after the hold time',async context=>{
  const {g,root,level}=await stage(context);
  const hinge=root.getObjectByName('hinge'),door=()=>level.diagnostics().doors[0];
  const openFrom=z=>{g.player.pos.set(0,0,z);level.update(.5);};
  openFrom(1.5);
  assert.equal(door().t,.5);
  assert.ok(hinge.rotation.y>0);
  level.reset();
  openFrom(-1.5);
  assert.equal(door().t,.5);
  assert.ok(hinge.rotation.y<0);
  const previous=door();
  g.enemies.list.push({alive:true,pos:new V(-1,0,1)});
  level.update(.5);
  assert.deepEqual(door(),previous);
  g.enemies.list.length=0;
  level.update(.5);
  assert.equal(door().t,1);
  g.player.pos.set(9,0,9);level.update(1.99);
  assert.equal(door().t,1);
  level.update(1);
  assert.equal(door().t,0);
  assert.ok(g.renderer.shadowMap.needsUpdate);
});

test('A moving-triangle hit only shatters its own pane and reset restores solid collision',async context=>{
  const {g,root,level}=await stage(context);
  const window=root.getObjectByName('window'),broken=()=>level.diagnostics().breakables[0];
  const trace=()=>g.physics.raycast(new V(5,1,1),new V(0,0,1),4);
  const pane=trace();
  assert.equal(pane.surface,'glass');
  let sounds=0;
  g.events.on('world:glassBreak',()=>sounds++);
  const fire=(from,tri)=>{const hit={from,point:new V(5,1,3),tri};g.events.emit('impact',hit);return hit;};
  fire('bot',pane.tri);
  fire('player',{movingGroup:{}});
  assert.equal(broken().hp,40);
  fire('player',pane.tri);
  assert.equal(broken().hp,12);
  assert.equal(fire('player',pane.tri).audioHandled,true);
  assert.equal(sounds,1);
  assert.equal(broken().collisionEnabled,false);
  assert.equal(window.visible,false);
  assert.ok(!trace());
  level.reset();
  assert.equal(window.visible,true);
  assert.equal(broken().hp,40);
  assert.equal(trace().surface,'glass');
});
