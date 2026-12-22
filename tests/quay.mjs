import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three/three.module.min.js';
import {square, group, mesh} from './district-fixture.js';
import {validateQuayTerrain, createQuayTerrain, installQuayRounds} from '../maps/community/v2/quay-terrain.js';

function fixture(){
  const {terrain:t,world}=square();
  for(const key of ['pool','lamps','animals','destructibles','radius'])delete t[key];
  const zone=x=>({min:[x-2,0,-3],max:[x+2,2,3]});
  for(const [team,starts] of Object.entries(t.teams))
    t.teams[team]={starts,buyZones:[zone(starts[0][0])]};
  t.rescue=zone(-9);
  t.relays=[-6,0,6].map((x,i)=>({id:'relay_'+i,label:'Control '+i,pos:[x,0,4],yaw:0,zone:'plaza'}));
  t.enemySpawns=[['ground','plaza',[8,0,8]]];
  t.coverPoints=[[5,0,8]];
  t.boxes=[{min:[2,0,8],max:[3,1,9],surface:'wood'}];
  t.doors=[
    {id:'gate',min:[0,0,-1],max:[.2,2,1],axis:[0,0,1],speed:2,distance:2,wait:1},
    {id:'hinge',min:[-6,0,-1],max:[-5.8,2,1],pivot:[-6,1,-1],angle:Math.PI/2,speed:Math.PI/2,wait:1},
  ];
  t.breakables=[{id:'pane',min:[4,0,0],max:[5,1,.1],glass:true,health:40}];
  t.ladders=[{min:[2,0,4],max:[3,3,4.2]}];
  t.audio[0].eqProfile='am_radio';
  t.audio[0].breakable=true;
  t.contacts=[{surface:'dirt',base:'concrete',positions:t.collision[0].positions}];
  const names=new Map([...t.doors,...t.breakables].map(({id})=>[id,group(id,[mesh()])]));
  return {t,names,world};
}

test('Rescue terrain checks every interactive group and rejects unsupported records',()=>{
  const {t,names}=fixture();
  assert.equal(validateQuayTerrain(t,names),t);
  for(const change of [
    (t,n)=>n.set('gate',null), (t,n)=>n.delete('pane'), (t,n)=>n.set('hinge',mesh()),
    t=>t.contacts[0].base='invalid', t=>t.boxes[0].surface='invalid', t=>t.doors[1].angle=0,
    t=>t.doors[1].pivot=[2,3,4], t=>t.doors[0].axis=[1,0,1], t=>t.doors[1].id='gate',
    t=>t.breakables[0].health=0, t=>t.breakables[0].onBreak='callback',
    t=>t.ladders[0].max[1]=.1, t=>t.audio[0].track='external.ogg', t=>t.teams.OPS.starts.pop(),
    t=>t.rescue.min[0]=-25, t=>t.hostages=[], t=>t.relays.pop(), t=>t.cast.salt=[300],
    t=>t.visitor.standard=[-1], t=>t.coverPoints[0][1]=10, t=>t.enemySpawns[0][0]='invalid',
  ]){
    const {t,names}=fixture();
    change(t,names);
    assert.throws(()=>validateQuayTerrain(t,names),/Invalid/,String(change));
  }
});

test('Moving doors react to hostages, breakable panes reset and solo relays remain playable',async context=>{
  const {t,names,world}=fixture();
  const previous=globalThis.window;
  context.after(()=>{if(previous===undefined)delete globalThis.window;else globalThis.window=previous;});
  const map={name:'Landing',variant:'hostage',group:'hostage',worldBox:world};
  globalThis.window={__CHOKEPOINT_MAP:map};
  const {d3,Dy,il}=await import('../engine/world.js');
  const {sAP}=await import('../engine/physics.js');
  const V=THREE.Vector3;
  const G={THREE,events:Dy(),rng:il(1),renderer:{shadowMap:{}},player:{pos:new V(9,0,9),alive:false}};
  const root=new THREE.Group(),relays=[];
  for(const key of names.keys()){
    const o=new THREE.Group();o.name=key;root.add(o);
  }
  for(const row of t.relays){
    const relay=new THREE.Group(),dynamic=new THREE.Group();
    relay.name='relay_node';relay.position.set(...row.pos);dynamic.name='relay_dynamic';
    dynamic.add(new THREE.Mesh(),new THREE.Mesh(),new THREE.Mesh());
    relay.add(dynamic);root.add(relay);relays.push(relay);
  }
  function create(){
    G.physics=sAP(d3(G),G);
    return G.level=createQuayTerrain(G,t,root);
  }
  const level=create();
  assert.equal(G.physics.boxes.length,4);
  assert.equal(G.physics.ladders.length,1);
  assert.ok(relays.every(r=>!r.visible));
  const api={installMatchRounds:(game,config,options)=>options.createMap(game)};
  const layout=await installQuayRounds(G,{},t,'hostage',api);
  assert.equal(layout.hostages.length,5);
  assert.equal(layout.spawns.MRC.length,5);
  const captive={position:new V(0,0,0),health:100};
  G.matchRounds={canMove:false,state:{players:[],objective:{hostages:[captive]}}};
  const door=()=>level.diagnostics().doors[0];
  level.update(.7);
  assert.equal(door().collision,true);
  level.update(.1);
  assert.equal(door().collision,false);
  captive.rescued=true;
  level.update(2);
  assert.equal(door().collision,true);
  G.matchRounds.state.players.push({alive:true,position:new V(-6,0,0)});
  level.update(1);
  assert.equal(root.getObjectByName('hinge').rotation.y,Math.PI/2);
  const hit={from:'player',point:new V(4.5,.5,0)};
  G.events.emit('impact',hit);
  assert.equal(level.diagnostics().breakables[0].hp,12);
  G.events.emit('impact',hit);
  assert.equal(hit.audioHandled,true);
  assert.equal(root.getObjectByName('pane').visible,false);
  level.reset();
  assert.equal(G.physics.boxes.length,4);
  assert.equal(root.getObjectByName('pane').visible,true);
  assert.equal(level.diagnostics().breakables[0].hp,40);
  delete G.matchRounds;
  map.group='solo';map.variant='standard';
  G.events=Dy();
  const solo=create();
  assert.equal(solo.solo,true);
  assert.ok(relays.every(r=>r.visible));
  assert.equal(await installQuayRounds(G,{},t,'standard',api),undefined);
  relays[0].userData.setState('cut');
  solo.update(.1);
  assert.equal(relays[0].userData.state,'cut');
});
