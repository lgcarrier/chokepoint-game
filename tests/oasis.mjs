import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three/three.module.min.js';
import {group,mesh,square} from './district-fixture.js';
import {oasisTerrain} from './oasis-fixture.js';
import {createOasisTerrain,validateOasisTerrain,oasisLocations,installOasisRounds} from '../maps/community/v2/oasis-terrain.js';
import '../engine/rules/simulation.js';

const V=THREE.Vector3;
function fixture(){
  const t=oasisTerrain();
  t.cargo=[{id:'cargo',min:[.5,0,6],max:[1.5,1,7]}];
  t.collision.push({surface:'metal',positions:[.5,1,6,.5,1,7,1.5,1,7,.5,1,6,1.5,1,7,1.5,1,6]});
  return {t,names:new Map([['cargo',group('cargo',[mesh()])]])};
}

test('Permanent cover, site goals, shelf, shelters and patrol spawns are checked together',()=>{
  const {t,names}=fixture();
  assert.equal(validateOasisTerrain(t,names),t);
  for(const mutate of [
    t=>t.visitor.defusal=[-1],t=>t.teams.MRC.starts.pop(),t=>t.teams.OPS.buyZones=[],
    t=>t.sites.A=t.sites.B,t=>t.siteGoals.B[0]=8,t=>t.ledge.min[1]=3,t=>t.ledge.max[2]=6,
    t=>t.ledge.surface='brick',t=>t.cargo[0].onHit='code',t=>t.cargo[0].max[0]=32,
    (t,n)=>n.delete('cargo'),(t,n)=>n.set('cargo',null),
    t=>t.cover[0].loose=2,t=>t.cover[0].positions[0]=-222,t=>t.audio[0].id='desert-gust',
    t=>t.vantage.pop(),t=>t.interiorBoxes[0][4]=0,t=>t.relays[0].id=t.relays[1].id,
    t=>t.enemySpawns.pop(),t=>t.enemySpawns[1][1]='missing',t=>t.enemySpawns[0][2][1]=-4
  ]){
    const {t,names}=fixture();
    mutate(t,names);
    assert.throws(()=>validateOasisTerrain(t,names),/Invalid/,String(mutate));
  }
});

async function setup(context,solo){
  const {t}=fixture(),variant=solo?'standard':'defusal';
  const previous=globalThis.window,location=globalThis.location;
  context.after(()=>{
    if(previous===undefined)delete globalThis.window;else globalThis.window=previous;
    if(location===undefined)delete globalThis.location;else globalThis.location=location;
  });
  globalThis.location=new URL('http://localhost/');
  globalThis.window={__CHOKEPOINT_MAP:{name:'Square',group:solo?'solo':'defusal',variant,worldBox:square().world}};
  const {d3,Dy,il}=await import('../engine/world.js'),{sAP}=await import('../engine/physics.js');
  const g={THREE,events:Dy(),rng:il(1),render:{post:{}},params:{}};
  const root=new THREE.Group(),cargo=new THREE.Group();
  cargo.name='cargo';root.add(cargo);
  for(const r of t.relays){
    const relay=new THREE.Group(),dynamic=new THREE.Group();
    relay.name='relay_node';relay.position.set(...r.pos);dynamic.name='relay_dynamic';
    dynamic.add(new THREE.Mesh(),new THREE.Mesh(),new THREE.Mesh());
    relay.add(dynamic);root.add(relay);
  }
  g.physics=sAP(d3(g),g,1.5);
  g.level=createOasisTerrain(g,t,root);
  await installOasisRounds(g,{},t,variant);
  return {g,t,level:g.level,cargo};
}

for(const solo of [false,true]){
  test((solo?'Patrol':'Defusal')+' uses the shared fixed cover and the correct set of objectives',async context=>{
    const {g,level,cargo,t}=await setup(context,solo);
    assert.equal(level.solo,solo);
    assert.equal(level.visitorSalt,t.visitor[solo?'standard':'defusal']);
    assert.equal(level.diagnostics().objectiveChecks.length,3);
    assert.equal(level.diagnostics().groundSpawnCount,6);
    assert.equal(level.diagnostics().airSpawnCount,1);
    assert.equal(g.physics.boxes.length,solo?0:1);
    for(const {object} of level.objectives){
      assert.equal(object.visible,solo);
      object.userData.setState('cutting');
    }
    level.update(.05);
    assert.ok(level.objectives.every(({object})=>object.userData.level>0));
    const trace=()=>g.physics.raycast(new V(1,2,6.5),new V(0,-1,0),4);
    assert.equal(trace().surface,'metal');
    g.events.emit('impact',{from:'player',point:new V(1,1,6.5)});
    g.events.emit('match:roundEvent',{type:'bombExploded',site:'B'});
    assert.equal(trace().surface,'metal');
    assert.equal(cargo.visible,true);
  });
}

test('Defusal supports the shelf, cargo tops and acoustic masking at the listener',async context=>{
  const {g,t,level}=await setup(context,false);
  const api=await import('../engine/defusal.js');
  level.windAcousticsAt=()=>({footstepRangeScale:.4,excess:.75});
  const locations=oasisLocations(g,t,api);
  assert.deepEqual(locations.siteGoals.A,{x:0,y:0,z:-6});
  assert.ok(locations.sitePositions.A.length>=3&&locations.sitePositions.B.length>=3);
  const listener={position:{x:0,y:0,z:1}};
  assert.equal(locations.footstepHearingScale(listener),.4);
  assert.equal(locations.gunshotHearingScale(listener,listener.position,12),1);
  assert.ok(locations.gunshotHearingScale(listener,{x:33,y:0,z:1},33)<1);
  const surfaces=api.createDefusalPlantSurfaces(g,locations);
  function select(site,x,z,top){
    const position={x,y:0,z},eye=new V(x,1.68,z),target=new V(x,top,z+1);
    g.player={eye};
    g.camera={getWorldDirection:v=>v.copy(target).sub(eye).normalize()};
    return surfaces.select({position,human:true},site,'standing');
  }
  assert.equal(select('A',0,-5.8,1.1).surface,'ledge');
  assert.equal(select('B',1,5.5,1).surface,'crate');
});
