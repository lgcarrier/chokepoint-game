import assert from 'node:assert/strict';
import {test} from 'node:test';
import * as T from '../vendor/three/three.module.min.js';
import {validateWeather} from '../maps/community/v2/arid-weather.js';

const weather=()=>({
  sky:'wisps',label:'entry-haze',lamps:[1,0],dust:[[2,2,-1,1,1,1]],volume:[1,0,-2,3,3,0]
});
const lamp=()=>({kind:'PointLight',children:[]});
const graph=()=>({kind:'Group',children:[lamp(),{kind:'Group',children:[lamp()]}]});

test('Arid weather accepts only bounded zones and references to local lamps',()=>{
  const data=weather();
  assert.equal(validateWeather(data,graph()),data);
  assert.doesNotThrow(()=>validateWeather({...data,sky:'clear',dust:[],volume:null},graph()));
  for(const change of [
    w=>w.sky='sky.glsl',w=>w.label='<image>',w=>w.module='script.js',
    w=>w.lamps=[2],w=>w.lamps=[0,0],w=>w.lamps=[.2],w=>w.lamps=[-1],
    w=>w.dust[0].pop(),w=>w.dust[0][2]=Infinity,w=>w.dust[0][4]=-1,
    w=>w.dust[0][3]=35,w=>w.dust=Array(25).fill(w.dust[0]),
    w=>w.volume[2]=NaN,w=>w.volume[3]=1,w=>w.volume=[0,0,0]
  ]) {
    const bad=weather();
    change(bad);
    assert.throws(()=>validateWeather(bad,graph()),/Invalid/,String(change));
  }
  const cycle=graph();
  cycle.children.push(cycle);
  assert.throws(()=>validateWeather(data,cycle),/Invalid/);
});

test('Local lamps brighten the night sprites and the wind drives threshold dust',async t=>{
  globalThis.window={__CHOKEPOINT_MAP:{worldBox:{
    min:[-20,0,-20],max:[20,12,20],bounds:[-20,20,-20,20]
  }}};
  globalThis.location={search:''};
  t.after(()=>{delete globalThis.window;delete globalThis.location});
  const {configure,installWeather,finish}=await import('../maps/community/v2/arid-light.js');
  const {Mn,en,Pr,skySource}=await import('../engine/world.js');
  const api={Mn,en,Pr,get H6(){return skySource.fragment},set H6(s){skySource.fragment=s}};
  const data={sun:[1,2,1],colors:Array.from({length:5},()=>[1,1,1]),graphics:{initial:{sun:6}},
    weather:{...weather(),sky:'clear'},terrain:{}};
  configure(api,data);
  assert.equal(Mn.intensity,6);
  assert.doesNotMatch(api.H6,/float wisps/);
  assert.ok(Object.values(Pr).every(q=>q.rain===0));
  data.weather.sky='wisps';
  location.search='?hour=12';
  configure(api,data);
  assert.match(api.H6,/float wisps/);
  assert.equal(window.CZDesertDaylight.body,'sun');
  location.search='?hour=0';
  configure(api,data);
  assert.equal(window.CZDesertDaylight.body,'moon');
  assert.match(api.H6,/discUV/);
  assert.ok(Mn.intensity<1);
  const G={THREE:T,params:{},render:{post:{},tune:{}}};
  let elapsed=0;
  const level={root:new T.Group(),update(dt){elapsed+=dt}};
  const a=new T.PointLight(0xffffff,3,5),b=new T.PointLight(0xffffff,1,8);
  b.position.set(7,3,5);
  level.root.add(a,new T.Group().add(b));
  installWeather(G,data,level);
  assert.deepEqual(level.shedLights,[b,a]);
  assert.equal(level.spriteDaylightAt(a.position),1);
  assert.equal(level.spriteDaylightAt(new T.Vector3(-12,0,0)),.23);
  assert.equal(level.interiorBoxes.length,1);
  assert.deepEqual(level.interiorBoxes[0].max.toArray(),[3,3,0]);
  const dust=level.root.getObjectByName(data.weather.label);
  assert.equal(dust.geometry.attributes.position.count,28);
  assert.ok(dust.material.uniforms.tint.value.r<.2);
  level.update(.5);
  assert.equal(dust.material.uniforms.time.value,.5);
  level.desertStorm={intensityAt:(x,z)=>(x===2&&z===-1?1:0)};
  level.update(.5);
  assert.equal(dust.material.uniforms.time.value,2);
  assert.equal(elapsed,1);
  assert.equal(G.render.post.wet,0);
  G.render.tune.maxExposure=2;
  finish(G);
  assert.equal(G.render.tune.maxExposure,1.15);
  assert.equal(G.render.tune.flare,0);
  dust.geometry.dispose();
  dust.material.dispose();
});

test('Cirrus skies accept only numeric pre-reflection intensities and ranges',()=>{
  const base=()=>({...weather(),sky:'cirrus',initial:[[5,8],[6,9]],volume:null,dust:[]});
  const data=base();
  assert.equal(validateWeather(data,graph()),data);
  for(const change of [
    w=>delete w.initial,w=>w.initial.pop(),w=>w.initial[0].push(1),
    w=>w.initial[1][0]=-1,w=>w.initial[0][0]=Infinity,w=>w.initial[0][1]=0,
    w=>w.initial[0][0]=33,w=>w.initial[1][1]='8',w=>w.initial[1][1]=100,
    w=>w.sky='wisps'
  ]){
    const invalid=base();
    change(invalid);
    assert.throws(()=>validateWeather(invalid,graph()),/Invalid/,String(change));
  }
});

test('The initial light pass preserves terrain interiors and later restores the full tunnel lights',async t=>{
  globalThis.window={__CHOKEPOINT_MAP:{worldBox:{
    min:[-20,0,-20],max:[20,12,20],bounds:[-20,20,-20,20]
  }}};
  globalThis.location={search:'?hour=12'};
  t.after(()=>{delete globalThis.window;delete globalThis.location});
  const {configure,installWeather,finish}=await import('../maps/community/v2/arid-light.js');
  const {Mn,en,Pr,skySource}=await import('../engine/world.js');
  const api={Mn,en,Pr,get H6(){return skySource.fragment},set H6(s){skySource.fragment=s}};
  const data={sun:[1,2,3],colors:Array.from({length:5},()=>[1,.7,.5]),graphics:{initial:{sun:5}},
    weather:{...weather(),sky:'cirrus',dust:[],volume:null,initial:[[5,8],[6,9]]},terrain:{}};
  configure(api,data);
  assert.match(api.H6,/float cirrusHash/);
  assert.equal(window.CZDesertDaylight.body,'sun');
  location.search='?hour=22';
  configure(api,data);
  assert.match(api.H6,/discUV/);
  const G={THREE:T,params:{},render:{post:{},tune:{}}};
  const a=new T.PointLight(0xffffff,11,12),b=new T.PointLight(0xffffff,12,13);
  b.position.set(7,3,5);
  const boxes=[new T.Box3(),new T.Box3()];
  const level={root:new T.Group().add(a,new T.Group().add(b)),interiorBoxes:boxes,update(){}};
  installWeather(G,data,level);
  assert.equal(level.interiorBoxes,boxes);
  assert.equal(level.root.getObjectByName(data.weather.label),undefined);
  const lamps=()=>level.shedLights.map(lamp=>[lamp.intensity,lamp.distance]);
  assert.deepEqual(lamps(),data.weather.initial);
  finish(G);
  assert.deepEqual(lamps(),[[12,13],[11,12]]);
  assert.equal(level.spriteDaylightAt(b.position),1);
  assert.equal(level.spriteDaylightAt(new T.Vector3(-11,0,0)),.23);
});
