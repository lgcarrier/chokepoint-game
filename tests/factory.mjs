import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three/three.module.min.js';
import {square,group,mesh} from './district-fixture.js';
import {factoryTerrain} from './factory-fixture.js';
import {createFactoryTerrain,validateFactoryTerrain} from '../maps/community/v2/factory-terrain.js';
import {roundLocations} from '../maps/community/v2/terrain.js';
import '../engine/rules/simulation.js';

const V=THREE.Vector3;
function fixture(){
  const t=factoryTerrain();
  t.doors=[{id:'hinge',min:[-1,0,-.1],max:[1,2,.1],axis:[0,1,0],pivot:[-1,1,0],
    angle:Math.PI/2,speed:Math.PI/2,wait:4,triggers:[],
    positions:[-1,0,0,1,0,0,1,2,0,-1,0,0,1,2,0,-1,2,0]}];
  t.breakables=[{id:'grille',min:[4,0,3],max:[6,2,3.1],glass:false,health:1,site:null,
    positions:[4,0,3,6,0,3,6,2,3,4,0,3,6,2,3,4,2,3]}];
  t.ladders=[{min:[2,0,4],max:[3,3,4.2]}];
  const names=new Map([...t.doors,...t.breakables].map(b=>[b.id,group(b.id,[mesh()])]));
  return {t,names};
}

test('Defusal terrain limits music to the built-in synthesizers and validates sphere and hinge data',()=>{
  const {t,names}=fixture();
  assert.equal(validateFactoryTerrain(t,names),t);
  for(const mutate of [
    t=>t.audio[0].eqProfile='unsupported',t=>t.audio[1].synth='custom',
    t=>delete t.audio[0].eqProfile,t=>t.audio[0].url='http://example.invalid',
    t=>t.audio[1].gain=2,t=>t.audio[1].range=150,t=>t.audio[0].position=[0,0,500],
    t=>t.audio[1].id=t.audio[0].id,t=>t.teams.OPS.buyZones[0].radius=0,
    t=>t.teams.MRC.buyZones[0].center[2]=20,t=>t.doors[0].angle=0,
    t=>t.doors[0].axis[2]=1,t=>t.doors[0].pivot=[6,0,0],
    t=>t.breakables[0].positions.pop(),(t,n)=>n.delete('grille')
  ]){
    const {t,names}=fixture();
    mutate(t,names);
    assert.throws(()=>validateFactoryTerrain(t,names),/Invalid/,String(mutate));
  }
});

async function setup(context){
  const {t,names}=fixture();
  const previous=globalThis.window;
  context.after(()=>{if(previous===undefined)delete globalThis.window;else globalThis.window=previous;});
  globalThis.window={__CHOKEPOINT_MAP:{name:'Plaza',variant:'defusal',mode:'defusal',worldBox:square().world}};
  const {d3,Dy,il}=await import('../engine/world.js'),{sAP}=await import('../engine/physics.js');
  const g={THREE,events:Dy(),rng:il(1),render:{post:{}},player:{pos:new V(8,0,-8),vel:new V(),alive:true}};
  const root=new THREE.Group();
  for(const key of names.keys()){
    const object=new THREE.Group();object.name=key;root.add(object);
  }
  g.physics=sAP(d3(g),g,1.8);
  g.level=createFactoryTerrain(g,t,root);
  return {g,t,root,level:g.level};
}

test('A pivoting panel rotates its collision, holds and closes. The grille reappears on round start',async context=>{
  const {g,level,root}=await setup(context);
  const ray=x=>g.physics.raycast(new V(x,1,-1),new V(0,0,1),6);
  assert.equal(level.diagnostics().doors[0].t,0);
  assert.equal(g.physics.ladders.length,1);
  assert.equal(ray(0).surface,'wood');
  const actor={alive:true,position:new V(0,0,1)};
  g.matchRounds={state:{players:[actor]}};
  level.update(.5);
  assert.equal(level.diagnostics().doors[0].t,.5);
  level.update(.5);
  assert.equal(level.diagnostics().doors[0].t,1);
  assert.ok(!ray(0));
  assert.ok(root.getObjectByName('hinge').position.distanceTo(new V(-1,0,-1))<1e-8);
  actor.alive=false;level.update(3.99);
  assert.equal(level.diagnostics().doors[0].t,1);
  level.update(1);
  assert.equal(level.diagnostics().doors[0].t,0);
  assert.equal(ray(0).surface,'wood');
  const hit={from:'player',point:new V(5,1,3)};
  assert.equal(ray(5).surface,'wood');
  g.events.emit('impact',hit);
  assert.equal(level.diagnostics().breakables[0].dead,true);
  assert.ok(!hit.audioHandled&&!ray(5));
  g.events.emit('match:roundEvent',{type:'roundStart'});
  assert.equal(ray(5).surface,'wood');
});

test('Each spawn buys in a sphere, both teams reach the charges and audio keeps its emitter positions',async context=>{
  const {g,t,level}=await setup(context);
  const location=globalThis.location;
  context.after(()=>{if(location===undefined)delete globalThis.location;else globalThis.location=location;});
  globalThis.location=new URL('http://localhost/');
  const api=await import('../engine/defusal.js');
  const map=roundLocations(g,t,5,api);
  for(const team of ['OPS','MRC']){
    assert.equal(map.spawns[team].length,5);
    const zone=map.buyZones[team][0],p=map.spawns[team][0];
    assert.ok(CZ.contains(zone,p));
    assert.ok(CZ.contains(zone,{...p,z:p.z+3}));
    assert.ok(!CZ.contains(zone,{...p,z:p.z+3,y:p.y+1}));
  }
  for(const id of ['A','B'])assert.ok(CZ.contains(map.sites[id],map.siteGoals[id]));
  assert.deepEqual(level.packageAudio.emitters,t.audio);
});
