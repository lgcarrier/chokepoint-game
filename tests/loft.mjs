import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three/three.module.min.js';
import {square,group,mesh} from './district-fixture.js';
import {loftTerrain} from './loft-fixture.js';
import {createLoftTerrain,validateLoftTerrain,installLoftRounds} from '../maps/community/v2/loft-terrain.js';
import {createLadders} from '../maps/community/v2/ladders.js';
import '../engine/rules/simulation.js';
import '../engine/audio/sound.js';

const V=THREE.Vector3;
function fixture(){
  const t=loftTerrain();
  const trigger={min:[-2,.5,-2],max:[-1,1,-1]};
  t.doors=[{id:'gate',min:[-1,0,-.1],max:[1,2,.1],axis:[0,1,0],distance:3,speed:1,wait:2,
    button:9,triggers:[trigger],positions:[-1,0,0,1,0,0,1,2,0,-1,0,0,1,2,0,-1,2,0]}];
  t.breakables=[{id:'window',min:[4,0,3],max:[6,2,3.1],glass:true,health:1,
    positions:[4,0,3,6,0,3,6,2,3,4,0,3,6,2,3,4,2,3]},
    {id:'panel',min:[4,0,-3],max:[6,2,-2.9],glass:false,health:150,
    positions:[4,0,-3,6,0,-3,6,2,-3,4,0,-3,6,2,-3,4,2,-3]}];
  t.ladders=[{min:[2,0,4],max:[3,3,4.2]}];
  const names=new Map([...t.doors,...t.breakables].map(b=>[b.id,group(b.id,[mesh()])]));
  return {t,names};
}

test('Multiple rescue volumes, sliding doors, contact sounds and speaker records are strictly bounded',()=>{
  const {t,names}=fixture();
  assert.equal(validateLoftTerrain(t,names),t);
  for(const mutate of [
    t=>t.visitor=[-1],t=>t.teams.OPS.starts.pop(),t=>t.teams.MRC.buyZones=[],t=>t.cast.theme=[12],
    t=>t.hostages.pop(),t=>t.rescue[0].cells[0][0][0]=2,t=>t.rescue[1].max[2]=30,t=>t.rescue=[],
    t=>t.audio[0].eqProfile='other',t=>t.audio[0].track='remote.ogg',t=>t.contacts[0].surface='unknown',
    (t,n)=>n.set('gate',null),(t,n)=>n.delete('window'),t=>t.breakables[0].id='panel',
    t=>t.breakables[0].positions[1]=7,t=>t.breakables[0].health=0,t=>t.breakables[0].onBreak='code',
    t=>t.doors[0].button=-1,t=>t.doors[0].pivot=[0,0,0],t=>t.doors[0].axis=[1,1,0],
    t=>t.doors[0].triggers=[],t=>t.doors[0].positions.pop(),t=>t.ladders[0].max[1]=0
  ]){
    const {t,names}=fixture();
    mutate(t,names);
    assert.throws(()=>validateLoftTerrain(t,names),/Invalid/,String(mutate));
  }
});

async function stage(context){
  const {t,names}=fixture();
  const previous=globalThis.window;
  context.after(()=>{if(previous===undefined)delete globalThis.window;else globalThis.window=previous;});
  globalThis.window={__CHOKEPOINT_MAP:{name:'Plaza',variant:'hostage',group:'hostage',worldBox:square().world}};
  const {d3,Dy,il}=await import('../engine/world.js'),{sAP}=await import('../engine/physics.js');
  const g={THREE,events:Dy(),rng:il(1),render:{post:{}},player:{pos:new V(8,0,-8),vel:new V(),alive:true}};
  const root=new THREE.Group();
  for(const key of names.keys()){
    const object=new THREE.Group();object.name=key;root.add(object);
  }
  g.physics=sAP(d3(g),g,1.8);
  g.level=createLoftTerrain(g,t,root);
  return {g,t,root,level:g.level};
}

test('A live actor on the switch raises the sliding mesh and collision together, then the gate closes',async context=>{
  const {g,level,root}=await stage(context);
  assert.equal(level.diagnostics().button,9);
  assert.equal(level.diagnostics().ladderCount,1);
  assert.equal(level.contactMaterial(new V(3,0,0),true),'snow');
  assert.equal(level.contactMaterial(new V(3,0,0),false),null);
  const gate=root.getObjectByName('gate');
  const trace=()=>g.physics.raycast(new V(0,1,-1),new V(0,0,1),2);
  const actor={position:new V(-1.5,0,-1.5),alive:false};
  g.matchRounds={state:{players:[actor]}};
  level.update(1);
  assert.equal(gate.position.y,0);
  assert.equal(trace().surface,'metal');
  actor.alive=true;
  level.update(3);
  assert.equal(gate.position.y,3);
  assert.ok(!trace());
  actor.position.set(8,0,-8);level.update(1);
  assert.equal(level.diagnostics().doors[0].hold,1);
  level.update(1);
  assert.equal(gate.position.y,2);
  g.events.emit('match:roundEvent',{type:'roundStart'});
  assert.equal(gate.position.y,0);
  assert.equal(trace().surface,'metal');
});

test('Glass breaks instantly while solid panels survive five hits and recover with the round',async context=>{
  const {g,level,root}=await stage(context);
  let glass=0;
  g.events.on('world:glassBreak',()=>glass++);
  const shoot=z=>g.events.emit('impact',{from:'player',point:new V(5,1,z)});
  shoot(3);
  assert.equal(glass,1);
  assert.equal(root.getObjectByName('window').visible,false);
  for(let i=0;i<5;i++)shoot(-3);
  assert.equal(level.diagnostics().breakables[1].hp,10);
  shoot(-3);
  assert.equal(level.diagnostics().breakables[1].hp,0);
  assert.equal(root.getObjectByName('panel').visible,false);
  assert.equal(glass,1);
  g.events.emit('match:roundEvent',{type:'roundStart'});
  assert.equal(root.getObjectByName('panel').visible,true);
  assert.equal(level.diagnostics().breakables[1].hp,150);
});

test('Escorts select an exit for their own group and guards wait at viable lines of sight',async context=>{
  const {g,t}=await stage(context);
  let route;
  const api={installMatchRounds:(game,cfg,opts)=>opts,createRescueBotObjectives:()=>({objective:()=>route})};
  const options=await installLoftRounds(g,{teamSize:5},t,'hostage',api);
  const map=options.createMap(g);
  assert.equal(map.hostages.length,4);
  assert.equal(map.guardPositions.length,5);
  assert.ok(map.rescueFor([0,1]).z<0);
  assert.ok(map.rescueFor([2,3]).z>0);
  const bot={id:'watch',position:{x:5,y:0,z:-5}};
  const hostages=map.hostages.map((p,i)=>({health:100,leader:i>=2?bot.id:null}));
  const match={state:{objective:{hostages}},getPlayer:()=>bot};
  let revision=0;
  const nav={mapRevision:()=>revision,lineOfSight:()=>true,directWalk:()=>true};
  const orders=options.createBotObjective({match,map,tactical:true,nav});
  route={role:'escort',position:map.rescueGoal};
  assert.equal(orders.objective(bot).position,map.rescueFor([2,3]));
  const guardPost={x:4,y:0,z:-6};
  route={role:'guard',position:guardPost,guardPost};
  const sentry=orders.objective(bot);
  assert.deepEqual(sentry.position,bot.position);
  assert.equal(sentry.supportHoldDistance,3.3);
  revision++;nav.lineOfSight=()=>false;
  assert.equal(orders.objective(bot).position,guardPost);
});

test('A recessed ladder selects an unobstructed mount and releases onto real support',()=>{
  const physics={
    ladders:[],addLadder(min,max){this.ladders.push({min:new V(...min),max:new V(...max)});},
    groundHeight:()=>0,canStand:p=>p.z>.6,
    moveCapsule(p,v,dt){p.addScaledVector(v,dt);return {onGround:v.y<0};}
  };
  const input={move:{x:0,y:1}},g={THREE,physics,input};
  const ladder=createLadders(g,[{min:[-1,0,0],max:[1,4,.1]}],{deepWall:true});
  const actor={pos:new V(0,1,1),vel:new V(),forward:new V(0,0,-1),pitch:0};
  ladder.update(actor,.1);
  assert.equal(ladder.active,true);
  assert.ok(actor.pos.z>.6);
  input.move.y=-1;ladder.update(actor,.1);
  assert.equal(ladder.active,false);
  assert.equal(actor.onGround,true);
});
