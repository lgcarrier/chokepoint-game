import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../vendor/three/three.module.min.js';
import {worlds} from '../maps/official/worlds.js';
import {createLayout,addCollision} from '../maps/official/monsoon/layout.js';
import {createBoxPhysics} from '../engine/simulation/collision.js';
import {addTrianglePhysics} from '../engine/physics.js';
import registry from '../registry.json' with {type:'json'};
import '../match-rules.js';

const map=registry.find(m=>m.id==='monsoon');
const layers=['rainstorm','coastal-rain','heat-wave','coastal-wind'];

test('Monsoon links share weather and time across all four activities and Next mission',t=>{
  globalThis.location=new URL('https://example.org/');
  globalThis.document={baseURI:location.href};
  globalThis.localStorage={getItem(){},setItem(){}};
  t.after(()=>{delete globalThis.location;delete globalThis.document;delete globalThis.localStorage;});
  const {weatherKey,timeKey,weatherFor,write,mapURL,nextMissionURL}=CPMapLinks;
  assert.equal(weatherFor(map),'rainstorm');
  assert.deepEqual(map.variants.map(v=>v.id),['defusal','hostage','monsoon_service_intercept','monsoon_bungalow_sweep']);
  for(const layer of layers)for(let hour=0;hour<24;hour++){
    write(weatherKey,{monsoon:layer});
    write(timeKey,{monsoon:{moment:'custom',customHour:hour}});
    for(const variant of map.variants){
      const query=mapURL(map,variant).searchParams;
      assert.equal(query.get('layer'),layer);
      assert.equal(query.get('hour'),String(hour));
    }
    const next=nextMissionURL(registry,{id:'monsoon',variant:'monsoon_service_intercept'},'fr');
    assert.equal(next.href,mapURL(map,map.variants[3]).href);
  }
});

test('Monsoon keeps the covered cabana, spa, staff stairways and laundry dry at all hours',async t=>{
  globalThis.window={__CHOKEPOINT_MAP:{id:'monsoon',worldBox:worlds.monsoon}};
  globalThis.location={search:''};
  t.after(()=>{delete globalThis.window;delete globalThis.location;});
  const {configure,createEnvironment,ground,bridgeLanterns}=await import('../maps/official/monsoon/environment.js');
  const {Mn}=await import('../engine/world.js');
  const layout=createLayout(),physics=addTrianglePhysics(createBoxPhysics(worlds.monsoon),1.8);
  addCollision(physics,layout);
  const brass={},caps=[];
  bridgeLanterns(layout,{brass},{beam(){},lathe(material,x,y,z){
    if(material===brass)caps.push([x,y,z]);
  }});
  assert.equal(caps.length,12);
  for(const [x,y,z] of caps)assert.ok(layout.rails.some(({style,a})=>
    style==='timber'&&a[0]===x&&a[2]===z&&Math.abs(a[1]+1.33-y)<1e-6),'Lamp missing its post');
  const samples=[
    [47,2.5,14,false],[42,0,86,true],[42,0,97,true],[21,3,29,true],[78,2.5,30,false],
    [17,1.5,69,true],[37,2.5,21,false],[61,2.5,21,true],
    // Arches on either side of the thatched canopy, two storeys at the pool lip.
    [37.5,2.47,48,true],[47,1.5,48,false],[56.5,2.47,48,true],
    [49.5,1.5,58,true],[49.5,-2.5,58,false],
    [53,-2.5,60,false],[77,-2.5,60,false],
    [53,-1.25,77,false],[65,-.5,55,false],[84,0,47,false],
  ];
  configure();
  assert.equal(window.CZMonsoonClimate.weather,'rainstorm');
  const byWeather={};
  for(const layer of layers)for(const hour of [null,...Array.from({length:24},(_,i)=>i)]){
    const wet=layer==='rainstorm'||layer==='coastal-rain';
    location.search='?layer='+layer+(hour===null?'':'&hour='+hour);
    configure();
    const sounds=[],kit={lantern:{},windowLit:{},goldLight:{}};
    const G={
      THREE:T,physics,camera:new T.PerspectiveCamera(),scene:new T.Scene(),quality:{name:'high'},
      player:{pos:new T.Vector3()},mats:{uniforms:{wet:{value:1}}},
      render:{sun:new T.DirectionalLight(Mn.color,Mn.intensity),sky:{material:{uniforms:{}}},tune:{},post:{}},
      game:{state:'playing'},audio:{audible:true,emitGameplaySound:e=>sounds.push(e.type)},
    };
    const root=new T.Group(),level=G.level=createEnvironment(G,layout,root,kit);
    const snapshot=level.weather.snapshot();
    assert.equal(snapshot.weather,layer);
    assert.equal(snapshot.hour,hour);
    assert.equal(snapshot.rainInstances>0,wet);
    assert.equal(snapshot.lights.length,4);
    if(hour===0){
      assert.equal(snapshot.body,'moon');
      assert.ok(kit.lantern.emissiveIntensity>4);
    }
    for(const [x,y,z,open] of samples){
      const tag=layer+' '+hour+' at '+[x,y,z];
      G.camera.position.set(x,y+1.68,z);
      G.player.pos.set(x,y,z);
      level.update(0);
      ground(G).update();
      assert.equal(G.render.post.wet>0,wet&&open,tag);
      assert.equal(level.groundWetnessAt(x,z)>0,wet&&open,tag);
      assert.equal(level.wetnessAt(G.player.pos)>0,wet&&open,tag);
    }
    if(hour!==null)continue;
    const source=level.ambientSources.find(s=>s.synth==='rain');
    assert.equal(!!source,wet);
    if(source){
      G.camera.position.set(42,1.68,86);
      const rain=level.ambientGain(source.id,source.gain), hum=level.ambientGain('plant-air',1);
      G.camera.position.set(53,-.82,60);
      assert.ok(level.ambientGain(source.id,source.gain)<rain*.3);
      assert.ok(level.ambientGain('plant-air',1)>hum*5);
      const mesh=root.getObjectByName('monsoon-downpour');
      assert.equal(snapshot.rainInstances,mesh.geometry.instanceCount);
      byWeather[layer]={rain,count:snapshot.rainInstances,wetness:level.wetnessAt(new T.Vector3(42,0,86))};
      for(let i=0;i<86;i++)level.update(.25);
      assert.equal(level.weather.snapshot().flash>.99,layer==='rainstorm');
      for(let i=0;i<5;i++)level.update(.25);
      assert.deepEqual(sounds,layer==='rainstorm'?['thunder']:[]);
    }else assert.equal(G.scene.fog.far,layer==='heat-wave'?145:210);
  }
  for(const metric of ['rain','count','wetness'])
    assert.ok(byWeather.rainstorm[metric]>byWeather['coastal-rain'][metric]*1.8,metric);
});
