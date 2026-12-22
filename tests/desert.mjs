import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three/three.module.min.js';
import {square, group, mesh} from './district-fixture.js';
import {desertTerrain} from './desert-fixture.js';
import {validateDesertTerrain,createDesertTerrain} from '../maps/community/v2/desert-terrain.js';

function names(t){
  return new Map(t.crateIds.map(id=>[id,group(id,[mesh()])]));
}

test('Desert editions require matching crate groups and bounded shelter geometry',()=>{
  const valid=desertTerrain();
  assert.equal(validateDesertTerrain(valid,names(valid)),valid);
  for(const change of [
    (t,n)=>n.delete('box_a'),(t,n)=>n.set('box_a',null),(t,n)=>n.set('box_a',mesh()),
    t=>t.crateIds.pop(),t=>t.crateIds[1]=t.crateIds[0],t=>t.crates[0].site='C',
    t=>t.visitor.remaster=[256],t=>t.visitor.extra=[1],t=>t.audio[0].id='desert-gust',
    t=>t.audio[0].track='recording',t=>t.audio[0].synth='script',t=>t.cover=[],
    t=>t.cover[0].positions.pop(),t=>t.cover[0].loose=-1,t=>t.cover[0].positions[0]=13,
    t=>t.cover[1].positions[1]=NaN,t=>t.cover[0].rasterize='custom',
    t=>t.cover[0].positions=Array(32).fill(t.cover[0].positions).flat(),
  ]){
    const t=desertTerrain(),n=names(t);
    change(t,n);
    assert.throws(()=>validateDesertTerrain(t,n),/Invalid/,String(change));
  }
});

async function host(context){
  const old=globalThis.window;

  let release;
  globalThis.window={
    __CHOKEPOINT_MAP:{name:'Dunes',variant:'defusal',worldBox:square().world},
    addEventListener(type,f){if(type==='pagehide')release=f;},
    removeEventListener(){},
  };
  const {d3,Dy,il}=await import('../engine/world.js');
  const {sAP}=await import('../engine/physics.js');
  const G={THREE,events:Dy(),rng:il(1),render:{tune:{}},params:{seed:5},
    camera:new THREE.PerspectiveCamera(),scene:new THREE.Scene()};
  const sky=new THREE.Group();
  sky.name='sky';
  sky.material={uniforms:Object.fromEntries(['uZen','uHor','uHorAway','uSunCol'].map(k=>[k,{value:new THREE.Color()}]))};
  G.scene.add(sky);
  context.after(()=>{
    release?.({persisted:false});
    if(old===undefined)delete globalThis.window;else globalThis.window=old;
  });
  G.physics=sAP(d3(G),G,1.8);
  const t=desertTerrain(),root=new THREE.Group();
  for(const id of t.crateIds){
    const obj=new THREE.Group();obj.name=id;obj.add(new THREE.Mesh());root.add(obj);
  }
  G.level=createDesertTerrain(G,t,root);
  return {G,t};
}

test('Only the matching charge removes cover and restarting restores its collision',async context=>{
  const {G,t}=await host(context);
  const closed=()=>G.level.diagnostics().breakables.map(b=>!b.dead);
  const hit=()=>G.physics.raycast(new THREE.Vector3(2.25,.8,-7),new THREE.Vector3(0,0,1),3);
  assert.ok(hit());
  G.events.emit('impact',{point:new THREE.Vector3(...t.crates[0].min),from:'player'});
  assert.deepEqual(closed(),[true,true]);
  const revision=G.physics.nav.revision;
  G.events.emit('match:roundEvent',{type:'bombExploded',site:'A'});
  assert.ok(G.physics.nav.revision>revision);
  assert.deepEqual(closed(),[false,true]);
  assert.ok(!hit());
  assert.equal(G.level.root.getObjectByName('box_a').visible,false);
  G.events.emit('match:roundEvent',{type:'roundStart'});
  assert.ok(hit());
  G.events.emit('match:roundEvent',{type:'bombExploded',site:'B'});
  assert.deepEqual(closed(),[true,false]);
  G.level.reset();
  assert.deepEqual(closed(),[true,true]);
});

test('Sand fronts mask distant reports and steps, with less masking under a roof',async context=>{
  const {G,t}=await host(context);
  const {installDesertStorm}=await import('../maps/community/v2/desert-storm.js');
  const location=globalThis.location;
  globalThis.location=new URL('http://localhost/');
  context.after(()=>{if(location===undefined)delete globalThis.location;else globalThis.location=location;});
  await import('../engine/rules/simulation.js');
  const {createWindHearing}=await import('../engine/defusal.js');
  const level=installDesertStorm(G,G.level,t);
  assert.equal(level.desertStorm,undefined);
  assert.equal(level.windAcousticsAt,undefined);
  G.params.layer='sandstorm';
  installDesertStorm(G,level,t);
  const {desertStorm:storm}=level;
  assert.equal(storm.exposureAt(-8,1.6,0),0);
  assert.equal(storm.exposureAt(0,1.6,0),1);
  assert.deepEqual(level.packageAudio.emitters.map(a=>a.id),['breeze','desert-gust']);
  const {footstepHearingScale,gunshotHearingScale}=createWindHearing(G);
  const listener={position:new THREE.Vector3()},source=new THREE.Vector3(30,1.6,0);
  let peak=0,quiet=0;
  for(let n=0;n<480;n++){
    level.update(.1);
    if(storm.intensityAt(0,0)>.9){
      assert.ok(footstepHearingScale(listener)<.75);
      assert.equal(gunshotHearingScale(listener,source,7),1);
      assert.ok(gunshotHearingScale(listener,source,30)<1);
      assert.ok(level.windAcousticsAt(-8,1.6,0).gain<level.windAcousticsAt(0,1.6,0).gain);
      peak++;
    }
    if(footstepHearingScale(listener)===1)quiet++;
  }
  assert.ok(peak&&quiet);
});
