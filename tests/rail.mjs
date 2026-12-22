import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three/three.module.min.js';
import {group,mesh,square} from './district-fixture.js';
import {railTerrain} from './factory-fixture.js';
import {createFactoryTerrain,validateFactoryTerrain} from '../maps/community/v2/factory-terrain.js';
import {createMatchRoundNav} from '../engine/bots/navigation.js';

const V=THREE.Vector3;
function fixture(){
  const t=railTerrain();
  t.breakables=['A','B'].map((site,i)=>{
    const x=i*6+3;
    return {id:'pallet_'+i,min:[x,0,-7],max:[x+1,1,-6.9],health:1,glass:false,site,triggerOnly:true,
      positions:[x,0,-7,x+1,0,-7,x+1,1,-7,x,0,-7,x+1,1,-7,x,1,-7]};
  });
  const names=new Map(t.breakables.map(b=>[b.id,group(b.id,[mesh()])]));
  return {t,names};
}

test('Only the rail profile accepts a short connector, linked demolition cargo and triggered ambience',()=>{
  const {t,names}=fixture();
  assert.equal(validateFactoryTerrain(t,names,{rail:true}),t);
  assert.throws(()=>validateFactoryTerrain(t,names),/Invalid/);
  for(const mutate of [
    t=>t.connector.lanes=0,t=>t.connector.lanes=1.5,t=>t.connector.lanes=5,
    t=>t.connector.upper[0]=1,t=>t.connector.upper[1]=2,t=>t.connector.lower[2]=10,
    t=>t.connector.lower[1]=0,t=>t.connector.onJump='code',t=>delete t.connector,
    t=>t.breakables[0].triggerOnly=false,t=>t.breakables[1].glass=true,t=>t.breakables[0].site=null,
    t=>t.audio[0].triggered=false,t=>delete t.audio[1].triggered,t=>t.audio[1].synth='custom',
    t=>t.audio[0].src='remote.wav'
  ]){
    const {t,names}=fixture();
    mutate(t);
    assert.throws(()=>validateFactoryTerrain(t,names,{rail:true}),/Invalid/,String(mutate));
  }
});

async function setup(context){
  const {t,names}=fixture();
  const previous=globalThis.window;
  context.after(()=>{if(previous===undefined)delete globalThis.window;else globalThis.window=previous;});
  globalThis.window={__CHOKEPOINT_MAP:{name:'Trench',mode:'defusal',variant:'defusal',worldBox:square().world}};
  const {d3,Dy,il}=await import('../engine/world.js'),{sAP}=await import('../engine/physics.js');
  const g={THREE,events:Dy(),rng:il(1),render:{post:{}},params:{},input:{}};
  const root=new THREE.Group();
  for(const key of names.keys()){
    const group=new THREE.Group();group.name=key;root.add(group);
  }
  g.physics=sAP(d3(g),g,1.8);
  g.level=createFactoryTerrain(g,t,root);
  const upper=new V(...t.connector.upper),lower=new V(...t.connector.lower);
  return {g,t,root,upper,lower,connector:g.level.connector};
}

test('Navigation reaches both floors without replacing already valid routes',async context=>{
  const {g,lower,upper}=await setup(context);
  const {nav}=g.physics,info=g.level.diagnostics().connector;
  assert.notEqual(info.upperComponent,info.lowerComponent);
  assert.ok(nav.findPath(lower,upper).some(p=>p.connectorJump===true));
  assert.ok(nav.findPath(upper,lower).some(p=>p.connectorJump===false));
  const route=nav.findPath(lower,new V(-2,-.9,4));
  assert.ok(route.every(p=>p.connectorJump===undefined));
});

for(const hz of [20,30,60]){
  test('Concurrent jumps complete at '+hz+' Hz even after a change to a stationary order',async context=>{
    const {g,t,lower,upper,connector}=await setup(context);
    const dt=1/hz,nav=createMatchRoundNav(g,{}, {tactical:true});
    connector.navigation(nav,true);
    const actors=Array.from({length:t.connector.lanes},(_,i)=>({id:'unit'+i,alive:true,team:'OPS',
      position:lower.clone().add(new V(1.5*i,0,0))}));
    nav.beginFrame(actors,{dt});
    for(const a of actors){
      a.position=nav.movePlayer(a,upper,dt,3.8);
      assert.equal(nav.status(a).state,'special');
    }
    for(let i=0;i<hz;i++)nav.beginFrame(actors,{dt});
    for(const [i,a] of actors.entries()){
      assert.ok(Math.abs(a.position.y-upper.y)<.03);
      assert.ok(a.position.z<0);
      assert.equal(a.position.x,lower.x+1.5*i);
      assert.notEqual(nav.status(a).state,'special');
    }
  });
}

test('Impacts leave both cargo groups solid. Each explosion clears only the matching site',async context=>{
  const {g,t,root}=await setup(context);
  const solid=()=>t.breakables.map(({min})=>!!g.physics.raycast(new V(min[0]+.5,.5,-8),new V(0,0,1),2));
  for(const b of t.breakables)g.events.emit('impact',{from:'player',point:new V(b.min[0]+.5,.5,-7)});
  assert.deepEqual(solid(),[true,true]);
  for(const [i,b] of t.breakables.entries()){
    g.events.emit('match:roundEvent',{type:'bombExploded',site:b.site});
    assert.deepEqual(solid(),i===0?[false,true]:[true,false]);
    assert.equal(root.getObjectByName(b.id).visible,false);
    g.events.emit('match:roundEvent',{type:'roundStart'});
    assert.deepEqual(solid(),[true,true]);
  }
});

test('Basic movement can climb the ledge and clearing a round cancels any jump in progress',async context=>{
  const {g,lower,upper,connector}=await setup(context);
  const nav=createMatchRoundNav(g,{},{tactical:false});
  connector.navigation(nav,false);
  const actor={id:'basic',alive:true,team:'MRC',position:lower.clone()};
  const step=()=>actor.position=nav.movePlayer(actor,upper,1/60,3.8);
  step();
  assert.equal(nav.status(actor).state,'special');
  nav.reset();
  assert.notEqual(nav.status(actor).state,'special');
  actor.position=lower.clone();
  step();
  for(let i=0;i<60&&nav.status(actor).state==='special';i++)step();
  assert.ok(Math.abs(actor.position.y-upper.y)<.03);
  assert.ok(actor.position.z<0);
});

test('Only stationed support roles replace a midair position with a supported waypoint',async context=>{
  const {upper,lower,connector}=await setup(context);
  const position={x:upper.x,y:(upper.y+lower.y)/2,z:upper.z};
  const strategy={objective:role=>({role,position})};
  connector.orders(strategy,true);
  assert.equal(strategy.objective('attack').position,position);
  for(const role of ['postplant','site-defense','defuse-cover']){
    const next=strategy.objective(role).position;
    assert.ok(Math.abs(next.y-upper.y)<.03||Math.abs(next.y-lower.y)<.03);
    assert.ok(Math.hypot(next.x-position.x,next.z-position.z)<1);
  }
});
