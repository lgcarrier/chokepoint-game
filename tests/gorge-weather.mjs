import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../vendor/three/three.module.min.js';
import { worlds } from '../maps/official/worlds.js';
import { createLayout, addCollision } from '../maps/official/gorge/layout.js';
import { createBoxPhysics } from '../engine/simulation/collision.js';
import { addTrianglePhysics } from '../engine/physics.js';

test('Gorge keeps the church, covered market and shop dry at every hour', async t => {
  globalThis.window = {__CHOKEPOINT_MAP:{id:'gorge',worldBox:worlds.gorge}};
  globalThis.location = {search:''};
  t.after(() => { delete globalThis.window; delete globalThis.location; });
  const {configure,createEnvironment,ground} = await import('../maps/official/gorge/environment.js');
  const {Mn} = await import('../engine/world.js');
  const layout = createLayout(), physics = addTrianglePhysics(createBoxPhysics(worlds.gorge),1.8);
  addCollision(physics,layout);
  const sheltered = new Set(['hostage_zone_hillside_church','mid_covered_market_bridge','east_riverfront_corner_store']);
  for (const storm of [false,true]) for (const hour of [null,...Array.from({length:24},(_,i)=>i)]) {
    location.search = '?layer='+(storm?'rainstorm':'clear') + (hour===null?'':'&hour='+hour);
    configure();
    const sounds = [], kit = {windowLit:{},lantern:{},goldLight:{}};
    const G = {
      THREE:T, physics, camera:new T.PerspectiveCamera(), scene:new T.Scene(),
      player:{pos:new T.Vector3()}, quality:{name:'high'}, mats:{uniforms:{wet:{value:1}}},
      render:{sun:new T.DirectionalLight(Mn.color,Mn.intensity),sky:{material:{uniforms:{}}},tune:{},post:{}},
      game:{state:'playing'}, audio:{audible:true,emitGameplaySound:e=>sounds.push(e.type)},
    };
    const level = G.level = createEnvironment(G,layout,new T.Group(),kit);
    const snapshot = level.weather.snapshot();
    assert.equal(snapshot.weather,storm?'rainstorm':'clear');
    assert.equal(snapshot.hour,hour);
    assert.equal(snapshot.rainInstances>0,storm);
    assert.equal(snapshot.lights.length,4);
    assert(snapshot.lights.every(light=>Number.isFinite(light.intensity)));
    if (hour===0) {
      assert.equal(snapshot.body,'moon');
      assert(kit.lantern.emissiveIntensity>4);
    }
    if (hour===null) assert.deepEqual(snapshot.sun,new T.Vector3(-.58,.54,.61).normalize().toArray());
    for (const {id,anchor} of layout.zones) {
      const [x,y,z] = anchor, wet = storm && !sheltered.has(id);
      G.camera.position.set(x,y+1.68,z);
      G.player.pos.set(x,y,z);
      level.update(0);
      ground(G).update();
      assert.equal(G.render.post.wet>0,wet,id);
      assert.equal(level.groundWetnessAt(x,z)>0,wet,id);
    }
    if (hour===null) {
      for (let tick=0;tick<86;tick++) level.update(.25);
      assert.equal(level.weather.snapshot().flash>.99,storm);
      assert.deepEqual(sounds,[]);
      for (let tick=0;tick<8;tick++) level.update(.25);
      assert.deepEqual(sounds,storm?['thunder']:[]);
    }
  }
});
