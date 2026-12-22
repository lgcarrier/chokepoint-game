import assert from 'node:assert/strict';
import {test} from 'node:test';
import * as T from '../vendor/three/three.module.min.js';
import {validateWeather} from '../maps/community/v2/rail-weather.js';
import {presentationEntry} from '../maps/community/v2/presentation.js';
import {artwork} from './district-fixture.js';

function weather(){
  const cue=(id,x,delay,wait)=>({id,pos:[x,3,0],min:[x,1,0],max:[x+1,2,1],delay,wait});
  return {lamps:[[3,0,0],[1,0,0]],hum:[[2,0,3]],wind:[[-1,0,0]],
    triggers:[cue('jet',0,2,10),cue('wren',5,.5,6)]};
}
function graph(){
  return {children:Array.from({length:4},()=>({kind:'PointLight',distance:9}))};
}
test('The freight loading screen uses a built-in train animation',()=>{
  const p={...artwork,signal:'train',weather:'rain',first:'MRC'};
  assert.equal(presentationEntry(p).loading.signal,'train');
  assert.throws(()=>presentationEntry({...p,signal:'train.css'}),/Invalid/);
});
test('Interior fixtures and proximity sounds must stay within bounded positions and delays',()=>{
  const valid=weather();
  assert.equal(validateWeather(valid,graph()),valid);
  for(const change of [
    w=>w.hum[0][1]=Infinity,w=>w.wind[0].pop(),w=>w.lamps=Array(257).fill([0,0,0]),
    w=>w.wind=Array(33).fill([0,0,0]),w=>w.triggers[0].id='wren',
    w=>w.triggers[0].id='https://example.com',w=>w.triggers[0].url='s.wav',
    w=>w.triggers[0].pos[2]=-600,w=>w.triggers[0].max[2]=0,
    w=>w.triggers[0].delay=-1,w=>w.triggers[0].wait=0,w=>w.triggers[1].delay=7,
    w=>w.triggers[0].wait=900,(_,g)=>g.children.pop(),(_,g)=>g.children[0].late=true,
    (_,g)=>g.children[1].cast=true
  ]){
    const data=weather(),root=graph();
    change(data,root);
    assert.throws(()=>validateWeather(data,root),/Invalid/,String(change));
  }
});

test('Only live actors trigger sounds, with delayed playback, paused clocks and retrigger limits',async t=>{
  globalThis.window={__CHOKEPOINT_MAP:{worldBox:{
    min:[-20,0,-20],max:[20,12,20],bounds:[-20,20,-20,20]
  }}};
  t.after(()=>{delete globalThis.window});
  const {Mn,en,Pr,skySource}=await import('../engine/world.js');
  const {configure,installWeather}=await import('../maps/community/v2/rail-light.js');
  const data={sun:[1,3,4],colors:Array.from({length:5},()=>[1,.7,.5]),
    graphics:{initial:{sun:5}},weather:weather()};
  configure({Mn,en,Pr,set H6(value){skySource.fragment=value}},data);
  assert.match(skySource.fragment,/float skyField/);
  const field=skySource.fragment.split('float skyField')[1].split('void main')[0];
  assert.equal(field.match(/skyHash\(/g)?.length,4,'Each cloud cell requires all four corners');
  assert.equal(skySource.directSun,false);
  assert.deepEqual(Mn.dir.toArray(),new T.Vector3(1,3,4).normalize().toArray());
  assert.ok(Object.values(Pr).every(p=>p.rain===0));
  const actor={alive:false,position:new T.Vector3()};
  const received=[],handles=[];
  const G={THREE:T,spectator:{active:false},player:{alive:true,pos:new T.Vector3()},
    camera:new T.PerspectiveCamera(),render:{post:{}},mats:{uniforms:{wet:{value:1}}},
    game:{state:'playing'},events:{emit(...args){received.push(args)}},
    matchRounds:{state:{players:[actor]}},
    audio:{ctx:{state:'running'},emitGameplaySound(){},loop(kind){
      const ref={kind,setPos(pos){this.pos=pos},setGain(gain){this.gain=gain}};
      handles.push(ref);
      return ref;
    }}};
  const level={root:new T.Group().add(...Array.from({length:4},()=>new T.PointLight()))};
  const ground=installWeather(G,data,level);
  level.update(0);
  assert.deepEqual(level.shedLights.map(l=>l.intensity),[4,4,0,0]);
  assert.equal(level.shedLights[0].position.x,1);
  assert.equal(G.mats.uniforms.wet.value,0);
  ground(2);
  assert.equal(received.length,0);
  actor.alive=true;
  actor.position.set(-.31,0,.2);
  level.update(0);
  actor.position.x=5;
  ground(.5);
  G.game.state='paused';
  level.update(5);
  assert.equal(received.length,0);
  G.game.state='playing';
  level.update(.5);
  assert.deepEqual(received,[['world:ambient',{id:'wren'}]]);
  ground(1);
  assert.deepEqual(received.at(-1),['world:ambient',{id:'jet'}]);
  ground(1);
  assert.equal(received.length,2);
  assert.equal(handles.length,0);
  G.spectator.active=true;
  G.camera.position.x=50;
  ground(.35);
  assert.ok(level.shedLights.every(l=>!l.intensity));
  delete G.audio.emitGameplaySound;
  G.spectator.active=false;
  actor.alive=false;
  ground(.35);
  assert.deepEqual(handles.map(h=>h.gain),[.16,0,.09,0]);
  G.game.state='paused';
  ground(.35);
  assert.ok(handles.every(h=>h.gain===0));
});
