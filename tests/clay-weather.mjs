import assert from 'node:assert/strict';
import {test} from 'node:test';
import * as T from '../vendor/three/three.module.min.js';
import {validateWeather} from '../maps/community/v2/clay-weather.js';
import {profileFor} from '../rendering/RenderProfiles.js';
import {presentationEntry} from '../maps/community/v2/presentation.js';
import {artwork} from './district-fixture.js';

function weather(){
  return {sources:[[1,0,0],[-1,0,0],[0,2,0],[0,0,3],[0,4,0]],
    power:8,fade:2,radius:10,color:[.75,.4,.1]};
}
function tree(){
  return {children:Array.from({length:4},()=>({kind:'PointLight',distance:5}))};
}

test('A pair of chimneys is a predefined loading effect',()=>{
  const scene={...artwork,signal:'chimneys',weather:'embers',first:'MRC'};
  const {loading}=presentationEntry(scene);
  assert.equal(loading.signal,'chimneys');
  assert.equal(loading.first,'MRC');
  assert.throws(()=>presentationEntry({...scene,signal:'chimneys.css'}),/Invalid/);
});

test('Hillside lighting accepts only bounded fixtures and four unshadowed lamps',()=>{
  const d=weather();
  assert.equal(validateWeather(d,tree()),d);
  for(const change of [
    x=>x.url='village.js',x=>x.sources=[],x=>x.sources=Array(257).fill([1,2,3]),x=>x.sources[0][2]=600,
    x=>x.sources[1].pop(),x=>x.color[0]=Infinity,x=>x.color[1]='0.4',x=>x.color[2]=-1,
    x=>x.power=25,x=>x.radius=NaN,x=>x.fade=0,x=>x.fade=x.radius+1,
    (_,g)=>g.children.pop(),(_,g)=>g.children[2].cast=true,(_,g)=>g.children[1].late=true,
    (_,g)=>g.children[3].distance=0
  ]){
    const data=weather(),root=tree();
    change(data,root);
    assert.throws(()=>validateWeather(data,root),/Invalid/,String(change));
  }
});

test('The fifth fixture sets the fade distance, with live updates for paused camera movement',async t=>{
  globalThis.window={__CHOKEPOINT_MAP:{worldBox:{
    min:[-40,-20,-40],max:[40,20,40],bounds:[-40,40,-40,40]
  }}};
  t.after(()=>{delete globalThis.window});
  const {Mn,en,Pr,skySource}=await import('../engine/world.js');
  const {configure,installWeather}=await import('../maps/community/v2/clay-light.js');
  const data={sun:[2,3,4],colors:Array.from({length:5},()=>[1,.7,.5]),
    graphics:{initial:{sun:5}},weather:weather()};
  configure({Mn,en,Pr,set H6(value){skySource.fragment=value}},data);
  assert.equal(profileFor('clay'),'limestone');
  assert.equal(skySource.directSun,false);
  assert.match(skySource.fragment,/float nearHill/);
  assert.deepEqual(Mn.dir.toArray(),new T.Vector3(2,3,4).normalize().toArray());
  assert.equal(Mn.intensity,5);
  assert.ok(Object.values(Pr).every(p=>p.rain===0));
  const lamps=Array.from({length:4},()=>new T.PointLight(0xffffff,5,5,2));
  const root=new T.Group().add(...lamps);
  const scene=new T.Scene().add(root);
  const G={THREE:T,camera:new T.PerspectiveCamera(),scene,
    mats:{uniforms:{wet:{value:1}}},render:{post:{wet:1}}};
  let draws=0,ticks=0;
  scene.onBeforeRender=function(){assert.equal(this,scene);draws++};
  const level={root,update(dt){assert.equal(this,level);ticks+=dt}};
  installWeather(G,data,level);
  assert.deepEqual(level.shedLights,lamps);
  const power=()=>lamps.map(l=>l.intensity);
  const draw=c=>scene.onBeforeRender(null,scene,c);
  assert.equal(G.mats.uniforms.wet.value,0);
  draw(new T.PerspectiveCamera());
  assert.deepEqual(power(),[0,0,0,0]);
  draw(G.camera);
  assert.deepEqual(power(),[8,8,8,4]);
  assert.deepEqual(lamps.map(l=>l.position.toArray()),data.weather.sources.slice(0,4));
  assert.deepEqual(lamps[0].color.toArray(),data.weather.color);
  G.camera.position.x=-.24;
  draw(G.camera);
  assert.equal(lamps[0].position.x,1);
  G.camera.position.x=-.25;
  draw(G.camera);
  assert.equal(lamps[0].position.x,-1);
  G.camera.position.x=50;
  draw(new T.PerspectiveCamera());
  assert.equal(lamps[0].intensity,8);
  level.update(.5);
  assert.equal(ticks,.5);
  assert.equal(draws,5);
  assert.deepEqual(power(),[0,0,0,0]);
});
