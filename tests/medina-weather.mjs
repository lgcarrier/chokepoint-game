import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../vendor/three/three.module.min.js';
import {worlds} from '../maps/official/worlds.js';
import {createLayout,addCollision} from '../maps/official/medina/layout.js';
import {createBoxPhysics} from '../engine/simulation/collision.js';
import {addTrianglePhysics} from '../engine/physics.js';
import {profileFor} from '../rendering/RenderProfiles.js';
import registry from '../registry.json' with {type:'json'};
import '../match-rules.js';
import '../engine/audio/emitters.js';

const map=registry.find(m=>m.id==='medina');
const layers=['coastal-wind','rainstorm','coastal-rain','heat-wave'];

test('Medina preserves each weather and hour across all four activities',t=>{
  globalThis.location=new URL('https://example.org/');
  globalThis.document={baseURI:location.href};
  globalThis.localStorage={getItem(){},setItem(){}};
  t.after(()=>{delete globalThis.location;delete globalThis.document;delete globalThis.localStorage;});
  const {weatherFor,mapURL,nextMissionURL,write,timeKey,weatherKey}=CPMapLinks;
  assert.equal(weatherFor(map),'coastal-wind');
  assert.equal(profileFor('medina'),'sandstone');
  assert.deepEqual(map.variants.map(v=>v.id),['defusal','hostage','medina_gallery_hold','medina_rooftop_sweep']);
  for(const layer of layers) for(let hour=0;hour<24;hour++) {
    write(timeKey,{medina:{moment:'custom',customHour:hour}});
    write(weatherKey,{medina:layer});
    for(const v of map.variants) {
      const query=mapURL(map,v).searchParams;
      assert.equal(query.get('layer'),layer);
      assert.equal(query.get('hour'),String(hour));
    }
    for(const locale of ['en','fr']) {
      const next=nextMissionURL(registry,{id:map.id,variant:'medina_gallery_hold'},locale);
      assert.equal(next.href,mapURL(map,map.variants[3]).href);
    }
  }
});

test('Medina shelters the bazaar and cellar while the souk bridge stays exposed',async t=>{
  globalThis.window={__CHOKEPOINT_MAP:{id:'medina',worldBox:worlds.medina}};
  globalThis.location={search:''};
  t.after(()=>{delete globalThis.window;delete globalThis.location;});
  const {configure,createEnvironment,ground}=await import('../maps/official/medina/environment.js');
  const {Mn}=await import('../engine/world.js');
  const layout=createLayout(),physics=addTrianglePhysics(createBoxPhysics(worlds.medina),1.8);
  addCollision(physics,layout);
  configure();
  assert.equal(window.CZMedinaClimate.weather,'coastal-wind');
  assert.deepEqual(Mn.dir.toArray(),new T.Vector3(-.56,.62,.55).normalize().toArray());
  const points=[
    [44,2.5,12,true],[43,0,89,true],[22,4.5,31,true],[76,1.5,35,true],
    [48,1.5,39,true],[48,1.5,42,false],[48,4.8,42,true],[48,1.5,45,true],
    [46,1.5,58,true],[46,-2,58,false],[49,-2,68,false],[65,-3,68,false],
    [81,-3,68,false],[83,1.5,43,true],[83,-.75,50,false],
    [81,4.8,18,false],[81,1.5,18,false]
  ];
  const showers={};
  for(const layer of layers) for(const hour of [null,...Array.from({length:24},(_,i)=>i)]) {
    location.search='?layer='+layer+(hour===null?'':'&hour='+hour);
    configure();
    const sounds=[],root=new T.Group(),kit={windowLit:{},lantern:{}};
    const G={
      THREE:T,physics,scene:new T.Scene(),camera:new T.PerspectiveCamera(),
      quality:{name:'high'},player:{pos:new T.Vector3()},mats:{uniforms:{wet:{value:1}}},
      render:{sun:new T.DirectionalLight(Mn.color,Mn.intensity),sky:{material:{uniforms:{}}},tune:{},post:{}},
      game:{state:'playing'},audio:{audible:true,emitGameplaySound:e=>sounds.push(e.type)}
    };
    const level=G.level=createEnvironment(G,layout,root,kit);
    const snapshot=level.weather.snapshot(),storm=layer==='rainstorm',wet=storm||layer==='coastal-rain';
    assert.equal(snapshot.weather,layer);
    assert.equal(snapshot.hour,hour);
    assert.equal(snapshot.rainInstances>0,wet);
    if(hour===0) {
      assert.equal(snapshot.body,'moon');
      assert(kit.lantern.emissiveIntensity>4);
    }
    for(const [x,y,z,exposed] of points) {
      const label=layer+' '+hour+' at '+[x,y,z];
      G.camera.position.set(x,y+1.68,z);
      G.player.pos.set(x,y,z);
      level.update(0);
      ground(G).update();
      assert.equal(G.render.post.wet>0,wet&&exposed,label);
      assert.equal(level.groundWetnessAt(x,z)>0,wet&&exposed,label);
      assert.equal(level.ambientGain('maritime-wind',1)>.3,exposed,label);
    }
    if(hour!==null)continue;
    const particles=root.getObjectByName(wet?'medina-downpour':'medina-dust');
    const uniforms=particles.material.uniforms;
    const before=uniforms.drift.value.clone();
    level.update(.25);
    assert(!before.equals(uniforms.drift.value));
    assert.equal((uniforms.t??uniforms.time).value,.25);
    if(!wet) {
      assert.equal(G.scene.fog.far,layer==='heat-wave'?136:175);
      continue;
    }
    const source=level.ambientSources.find(s=>s.synth==='rain');
    G.camera.position.set(48,6.48,42);
    const rain=level.ambientGain(source.id,source.gain);
    showers[layer]=[snapshot.rainInstances,rain,level.wetnessAt(G.camera.position)];
    G.camera.position.set(81,-1.32,68);
    assert(level.ambientGain(source.id,source.gain)<rain*.3);
    assert.equal(level.ambientGain('vault-cellar',1),1);
    for(let tick=1;tick<86;tick++)level.update(.25);
    assert.equal(level.weather.snapshot().flash>.99,storm);
    assert.deepEqual(sounds,[]);
    for(let tick=0;tick<6;tick++)level.update(.25);
    assert.deepEqual(sounds,storm?['thunder']:[]);
  }
  showers.rainstorm.forEach((v,i)=>assert(v>showers['coastal-rain'][i]*2));
});

test('The souk murmur preloads once and plays locally without alerting bots',async t=>{
  globalThis.document={baseURI:'https://example.org/'};
  globalThis.window={__CHOKEPOINT_MAP:{id:'medina'}};
  t.after(()=>{delete globalThis.document;delete globalThis.window;});
  const played=[],samples=[];
  const source={id:'souk',synth:'market_murmur',position:[51,4,51],range:28,gain:.08};
  const G={game:{state:'playing'},level:{ambientSources:[source]}};
  const audio={
    listenerPosition:{x:51,y:4,z:51},stopLoop(){},
    ctx:{state:'running',createBuffer(ch,length){
      const data=new Float32Array(length);
      samples.push(data);
      return {getChannelData:()=>data};
    }},
    emitGameplaySound(e){played.push(e);return {};}
  };
  const manager=createCPDiegeticAudio(G,audio);
  t.after(()=>manager.dispose());
  await manager.preload();
  assert.equal(samples.length,1);
  const peak=samples[0].reduce((p,x)=>Math.max(p,Math.abs(x)),0);
  assert(peak>.1&&peak<1);
  manager.update(.2);
  manager.reset();
  manager.update(.2);
  assert.equal(samples.length,1);
  assert.equal(played.length,2);
  assert.equal(played[0].buffer,played[1].buffer);
  assert.equal(played[0].hearing,null);
});
