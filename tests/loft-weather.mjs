import assert from 'node:assert/strict';
import {test} from 'node:test';
import * as T from '../vendor/three/three.module.min.js';
import {profileFor} from '../rendering/RenderProfiles.js';
import {presentationEntry} from '../maps/community/v2/presentation.js';
import {validateWeather} from '../maps/community/v2/loft-weather.js';
import {artwork} from './district-fixture.js';

function weather() {
  return {
    fixtures:[[1,0,0],[-1,0,0],[2,1,0],[0,3,0],[0,0,35]],
    light:[.75,.5,.8,9],idle:0x112233,bounce:[0xabcdef,0x777777,1],
    ambient:[[1,2,3,true],[-1,0,5,false]]
  };
}
function tree() {
  return {children:Array.from({length:4},()=>({kind:'PointLight',distance:10}))};
}
test('Garage accents use the supplied deck and a built-in shutter',()=>{
  const loading=presentationEntry({...artwork,signal:'garage',weather:'snow'}).loading;
  assert.equal(loading.signal,'garage');
  assert.equal(loading.weather,'snow');
  assert.throws(()=>presentationEntry({...artwork,signal:'garage.js'}),/Invalid/);
});
test('Indoor lighting rejects external sounds, unbounded values and mismatched pools',()=>{
  const data=weather();
  assert.equal(validateWeather(data,tree()),data);
  for(const change of [
    d=>d.source='extra.js',d=>d.idle=-1,d=>d.bounce[0]=1.2,d=>d.bounce[1]=0x1000000,
    d=>d.bounce[2]=0,d=>d.light[0]=Infinity,d=>d.light[3]=20,d=>d.light.pop(),
    d=>d.fixtures[0][0]=NaN,d=>d.fixtures=[],d=>d.fixtures=Array(257).fill([1,1,1]),
    d=>d.ambient=Array(17).fill([1,1,1,true]),d=>d.ambient[0][3]='https://example.com',
    d=>d.ambient[0][0]=99999,d=>d.ambient[1].pop(),
    (_,g)=>g.children[0].cast=true,(_,g)=>g.children[2].late=true,
    (_,g)=>g.children[0].kind='SpotLight',(_,g)=>g.children.pop()
  ]){
    const d=weather(),g=tree();
    change(d,g);
    assert.throws(()=>validateWeather(d,g),/Invalid/,String(change));
  }
});
test('A dry, cold sky uses one calibrated hemisphere and four pooled lights with optional audio',async t=>{
  globalThis.window={__CHOKEPOINT_MAP:{worldBox:{
    min:[-40,-20,-40],max:[40,20,40],bounds:[-40,40,-40,40]
  }}};
  t.after(()=>{delete globalThis.window});
  const {configure,installWeather}=await import('../maps/community/v2/loft-light.js');
  const {Mn,en,Pr,skySource}=await import('../engine/world.js');
  const data={sun:[1,3,2],colors:Array.from({length:5},()=>[1,.5,.8]),
    graphics:{initial:{sun:3}},weather:weather()};
  const fragment=skySource.fragment;
  const api={Mn,en,Pr,set H6(value){skySource.fragment=value}};
  configure(api,data);
  assert.equal(profileFor('loft'),'frost');
  assert.equal(skySource.fragment,fragment);
  assert.equal(skySource.directSun,false);
  assert.equal(Mn.intensity,3);
  assert.deepEqual(Mn.dir.toArray(),new T.Vector3(1,3,2).normalize().toArray());
  assert.ok(Object.values(Pr).every(p=>p.rain===0));
  const root=new T.Group(),first=new T.Group(),last=new T.Group();
  const lamps=Array.from({length:4},()=>new T.PointLight(0xffffff,10,10,2));
  root.add(first,...lamps,last);
  const level={root},loops=[];
  const G={THREE:T,render:{post:{wet:1}},mats:{uniforms:{wet:{value:1}}},
    game:{state:'playing'},camera:new T.PerspectiveCamera(),spectator:{active:false},
    audio:{ctx:{state:'running'},emitGameplaySound(){},loop(name,params){
      const entry={name,params,gains:[]};
      loops.push(entry);
      return {setGain(value){entry.gains.push(value)}};
    }}};
  const update=installWeather(G,data,level);
  assert.equal(root.children[0],first);
  const hemisphere=root.children[1];
  assert.ok(hemisphere.isHemisphereLight);
  assert.equal(hemisphere.parent,root);
  assert.equal(hemisphere.groundColor.getHex(),data.weather.bounce[1]);
  assert.equal(root.children.at(-1),last);
  assert.deepEqual(level.shedLights,lamps);
  assert.equal(G.render.post.wet,0);
  assert.equal(G.mats.uniforms.wet.value,0);
  assert.ok(lamps.every(l=>l.intensity===0&&l.color.getHex()===data.weather.idle));
  G.player={pos:new T.Vector3()};
  update(0);
  assert.deepEqual(lamps.map(l=>l.position.toArray()),data.weather.fixtures.slice(0,4));
  assert.ok(lamps.every(l=>l.intensity===9));
  assert.equal(loops.length,0);
  G.spectator.active=true;
  G.camera.position.set(0,0,35);
  delete G.audio.emitGameplaySound;
  update(.125);
  assert.equal(lamps[0].position.x,1);
  update(.125);
  assert.deepEqual(lamps.map(l=>l.intensity),[9,0,0,0]);
  assert.equal(lamps[0].position.z,35);
  assert.deepEqual(loops.map(l=>[l.name,l.params.pos,l.params.ref,l.gains[0]]),[
    ['wind',[1,2,3],18,.13],['relay_hum',[-1,0,5],6,.12]
  ]);
  G.game.state='paused';
  update(.25);
  assert.deepEqual(loops.map(l=>l.gains[1]),[0,0]);
  G.game.state='playing';
  update(.25);
  assert.deepEqual(loops.map(l=>l.gains[2]),[.13,.12]);
});
