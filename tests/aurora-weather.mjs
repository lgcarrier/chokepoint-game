import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../vendor/three/three.module.min.js';
import {worlds} from '../maps/official/worlds.js';
import {createLayout,addCollision} from '../maps/official/aurora/layout.js';
import {canopies} from '../maps/official/aurora/canopies.js';
import {createBoxPhysics} from '../engine/simulation/collision.js';
import {addTrianglePhysics} from '../engine/physics.js';
import registry from '../registry.json' with {type:'json'};
import '../match-rules.js';

const layers=['clear','winter','snowstorm','rainstorm','coastal-rain','heat-wave'];
const hours=[null,...Array.from({length:24},(_,i)=>i)];

test('Aurora selector shares the chosen conditions across both modes and solo missions',t=>{
  globalThis.location=new URL('https://example.org/');
  globalThis.document={baseURI:location.href};
  globalThis.localStorage={getItem(){},setItem(){}};
  t.after(()=>{delete globalThis.location;delete globalThis.document;delete globalThis.localStorage;});
  const map=registry.find(m=>m.id==='aurora');
  const {weatherKey,timeKey,weatherFor,write,mapURL}=CPMapLinks;
  assert.equal(weatherFor(map),'clear');
  assert.deepEqual(map.variants.map(v=>v.id),['defusal','hostage','aurora_skybridge_hold','aurora_blackout_breach']);
  for(const layer of layers)for(const hour of hours) {
    write(weatherKey,{aurora:layer});
    write(timeKey,{aurora:hour===null?{moment:'default'}:{moment:'custom',customHour:hour}});
    for(const variant of map.variants){
      const {searchParams:params}=mapURL(map,variant);
      assert.equal(params.get('layer'),layer==='clear'?null:layer);
      assert.equal(params.get('hour'),hour===null?null:String(hour));
    }
  }
});

test('Aurora keeps weather and the chosen hour independent across the sheltered routes',async t=>{
  globalThis.window={__CHOKEPOINT_MAP:{id:'aurora',worldBox:worlds.aurora}};
  globalThis.location={search:''};
  t.after(()=>{delete globalThis.window;delete globalThis.location;});
  const {configure,createEnvironment,shelterChart,ground}=await import('../maps/official/aurora/environment.js');
  const {Mn}=await import('../engine/world.js');
  const layout=createLayout(),physics=addTrianglePhysics(createBoxPhysics(worlds.aurora),1.8);
  addCollision(physics,layout);
  // Emit the actual dome, gable polygons and ceiling fixture coordinates.
  const skip=()=>{};
  canopies(layout,{},{box:skip,lathe:skip,face:skip,beam:skip},skip);
  const cover=shelterChart(T,layout);
  assert.ok(cover.heightAt(19.5,26.5)>14.8);
  assert.ok(cover.heightAt(78,35)>12.5);
  assert.ok(cover.heightAt(82,44)>cover.heightAt(82,51)+2);
  const samples=[
    [47.5,2,14,true],[51,0,89,true],[10,0,60,true],
    [26,1.5,34.8,false],[77,1.5,31.5,false],
    // Court immediately outside, underneath and inside the span.
    [50,.5,32.5,true],[50,.5,35,false],[50,4.5,35,false],[50,.5,37.5,true],
    // Both sides of the two exposed trench stairs, the link and the ice ramp.
    [50,-2.79,60,true],[50,-3.2,62,false],[50,-3.2,75,false],[50,-2.8,77,true],
    [65,-3.2,63.7,false],[82,-3.2,61,false],[82,-.85,48,false],[63.5,-1.6,79,false]
  ];
  const precipitation={};
  for(const layer of layers)for(const hour of hours){
    const shower=layer==='coastal-rain',storm=layer==='rainstorm',rain=shower||storm;
    const snow=layer==='winter'||layer==='snowstorm';
    const params=new URLSearchParams();
    if(layer!=='clear')params.set('layer',layer);
    if(hour!==null)params.set('hour',hour);
    location.search='?'+params;
    configure();
    const sounds=[],root=new T.Group();
    const G={THREE:T,physics,camera:new T.PerspectiveCamera(),scene:new T.Scene(),
      quality:{name:'high'},player:{pos:new T.Vector3()},mats:{uniforms:{wet:{value:1}}},
      render:{sun:new T.DirectionalLight(Mn.color,Mn.intensity),sky:{material:{uniforms:{}}},tune:{},post:{}},
      game:{state:'playing'},audio:{audible:true,emitGameplaySound:e=>sounds.push(e.type)}};
    G.level=createEnvironment(G,layout,root);
    const weather=G.level.weather,snapshot=weather.snapshot();
    assert.equal(snapshot.weather,layer);
    assert.equal(snapshot.hour,hour);
    assert.equal(snapshot.rainInstances>0,rain);
    assert.equal(snapshot.snowInstances>0,snow);
    assert.equal(snapshot.lights.length,4);
    assert.ok(snapshot.lights.every(l=>Number.isFinite(l.intensity)));
    if(hour===null||hour===0)assert.equal(snapshot.body,'moon');
    if(hour===12)assert.equal(snapshot.body,'sun');
    const terrain=ground(G);
    for(const [x,y,z,outside] of samples){
      const where=layer+' '+hour+' at '+[x,y,z];
      G.camera.position.set(x,y+1.68,z);
      G.player.pos.set(x,y,z);
      weather.update(0);
      terrain.update();
      assert.equal(G.render.post.wet>0,rain&&outside,where);
      assert.equal(weather.groundWetnessAt(x,z)>0,rain&&outside,where);
      assert.equal(weather.snowAt(G.camera.position),snow&&outside,where);
      assert.equal(weather.ambientGain('maritime-wind',1)>.3,outside,where);
    }
    if(hour!==null)continue;
    if(rain){
      const source=weather.ambientSources.find(s=>s.synth==='rain');
      const foot=new T.Vector3(51,0,89);
      precipitation[layer]={instances:snapshot.rainInstances,gain:source.gain,wetness:weather.wetnessAt(foot)};
    }
    const particles=root.getObjectByName(rain?'aurora-downpour':'basilique-snowfall');
    if(rain||snow){
      const uniforms=particles.material.uniforms;
      const before=uniforms.drift.value.clone();
      weather.update(.25);
      assert.equal((uniforms.t??uniforms.time).value,.25);
      assert.ok(!before.equals(uniforms.drift.value));
      for(let j=1;j<86;j++)weather.update(.25);
      assert.equal(weather.snapshot().flash>.99,storm);
      assert.deepEqual(sounds,[]);
      for(let j=0;j<8;j++)weather.update(.25);
      assert.deepEqual(sounds,storm?['thunder']:[]);
    }
  }
  for(const metric of ['instances','gain','wetness'])
    assert.ok(precipitation.rainstorm[metric]>precipitation['coastal-rain'][metric]);
});
