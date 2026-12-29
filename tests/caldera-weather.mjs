import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../vendor/three/three.module.min.js';
import { worlds } from '../maps/official/worlds.js';
import { createLayout,addCollision } from '../maps/official/caldera/layout.js';
import { createBoxPhysics } from '../engine/simulation/collision.js';
import { addTrianglePhysics } from '../engine/physics.js';
import { profileFor } from '../rendering/RenderProfiles.js';

test('Caldera shelters both cellar routes under every weather and time choice', async t=>{
  globalThis.window={__CHOKEPOINT_MAP:{id:'caldera',worldBox:worlds.caldera}};
  globalThis.location={search:''};
  t.after(()=>{delete globalThis.window;delete globalThis.location;});
  const {configure,createWeather,ground}=await import('../maps/official/caldera/environment.js');
  const {Mn}=await import('../engine/world.js');
  const layout=createLayout(), physics=addTrianglePhysics(createBoxPhysics(worlds.caldera),1.8);
  addCollision(physics,layout);
  assert.equal(profileFor('caldera'),'limestone');
  const samples=[
    [45,5,14,true],[49,0,90,true],[17,6.5,28,true],[36,5,26,true],[10,3,59,true],[58,3.5,28,true],
    // Upper Mid and the lower vault occupy the same XZ column.
    [48,3,46,true],[48,-1.5,46,false],[48,-1.5,57,false],[65,-2.5,68,false],
    // Opposite sides of the cellar roof and the two sides of the gate.
    [82,3.5,23.5,false],[82,3.5,24.5,true],[81,3.5,28,true],[81,-2.5,68,false],
    [68,-.5,87,false],[64,0,87,true],[56,-1.5,54,true],[40,-1.5,68,true]
  ];
  for(const layer of ['coastal-wind','summer','rainstorm']) for(const hour of [null,...Array.from({length:24},(_,i)=>i)]) {
    const rain=layer==='rainstorm',sounds=[],root=new T.Group(),kit={windowLit:{},lantern:{},goldLight:{}};
    location.search='?layer='+layer+(hour===null?'':'&hour='+hour);
    configure();
    const G={
      THREE:T,physics,camera:new T.PerspectiveCamera(),scene:new T.Scene(),
      quality:{name:'high'},player:{pos:new T.Vector3()},mats:{uniforms:{wet:{value:1}}},
      render:{sun:new T.DirectionalLight(Mn.color,Mn.intensity),sky:{material:{uniforms:{}}},tune:{},post:{}},
      game:{state:'playing'},audio:{audible:true,emitGameplaySound:e=>sounds.push(e.type)}
    };
    const weather=createWeather(G,layout,root,kit);
    G.level={weather};
    const snapshot=weather.snapshot();
    assert.equal(snapshot.weather,layer);
    assert.equal(snapshot.hour,hour);
    assert.equal(snapshot.rainInstances>0,rain);
    assert.equal(snapshot.leaves>0,layer==='coastal-wind');
    assert.equal(snapshot.lights.length,4);
    assert(snapshot.lights.every(light=>Number.isFinite(light.intensity)));
    if(hour===0){
      assert.equal(snapshot.body,'moon');
      assert(kit.lantern.emissiveIntensity>4);
    }
    if(hour===null&&!rain) {
      assert.deepEqual(snapshot.sun,new T.Vector3(-.5,layer==='summer'?.94:.70,.51).normalize().toArray());
      assert.equal(G.scene.fog.far,layer==='summer'?157:200);
    }
    for(const [x,y,z,outside] of samples) {
      const key=layer+' '+hour+' at '+[x,y,z];
      G.camera.position.set(x,y+1.68,z);
      G.player.pos.set(x,y,z);
      weather.update(0);
      ground(G).update();
      assert.equal(G.render.post.wet>0,rain&&outside,key);
      assert.equal(weather.groundWetnessAt(x,z)>0,rain&&outside,key);
      assert.equal(weather.ambientGain('maritime-wind',1)>.3,outside,key);
      assert.equal(weather.ambientGain('vault-echo',1)>.3,!outside,key);
    }
    G.camera.position.set(44.5,.18,63);
    weather.update(0);
    assert(weather.lights.some(lamp=>lamp.position.distanceTo(G.camera.position)<2 && lamp.intensity>0));
    if(hour===null){
      const particles=root.getObjectByName(rain?'caldera-downpour':'caldera-bracts');
      if(layer!=='summer') {
        const uniforms=particles.material.uniforms;
        assert.equal((uniforms.time??uniforms.t).value,0);
        const before=uniforms.drift.value.clone();
        weather.update(.25);
        assert.equal((uniforms.time??uniforms.t).value,.25);
        assert(!before.equals(uniforms.drift.value));
      }else weather.update(.25);
      for(let tick=1;tick<86;tick++)weather.update(.25);
      assert.equal(weather.snapshot().flash>.99,rain);
      assert.deepEqual(sounds,[]);
      for(let tick=0;tick<8;tick++)weather.update(.25);
      assert.deepEqual(sounds,rain?['thunder']:[]);
    }
  }
  for(const [search,layer] of [['','coastal-wind'],['?layer=heat-wave','summer'],['?weather=coastal-rain','rainstorm']]){
    location.search=search;
    configure();
    assert.equal(window.CZCalderaClimate.weather,layer);
    assert.equal(window.CZCalderaClimate.hour,null);
  }
});
