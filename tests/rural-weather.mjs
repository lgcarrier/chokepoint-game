import assert from 'node:assert/strict';
import {test} from 'node:test';
import * as T from '../vendor/three/three.module.min.js';
import {presentationEntry} from '../maps/community/v2/presentation.js';
import {validateWeather} from '../maps/community/v2/rural-weather.js';
import {artwork} from './district-fixture.js';

function weather(){
  return {
    exterior:1,interior:.6,mist:[-2,5],lampGroup:0,
    lamps:[[0,-1,0,1,0,0,1,2],[2,1,0,0,1,0,.5,3],[2,0,1,0,0,1,.3,6]],
    probe:{center:[1,2,3],refresh:[-3,-1,-4,3,5,4],subject:1,group:2}
  };
}
function tree() {
  const lamp=()=>({kind:'PointLight'}),target=()=>({kind:'Object3D'});
  const beam=target=>({kind:'SpotLight',cast:true,target});
  const group=(...children)=>({kind:'Group',children});
  return group(group(lamp(),lamp(),lamp(),lamp()),group(),group(beam(1),target(),beam(3),target()));
}

test('A backup actor is restricted to its variant and cover comments to encoder versions',()=>{
  const jpg=Buffer.from(artwork.cover,'base64');
  function encode(tag) {
    const intro=Buffer.from([255,254,0,tag.length+2]);
    return Buffer.concat([jpg.subarray(0,2),intro,Buffer.from(tag),jpg.subarray(2)]).toString('base64');
  }
  const source={...artwork,signal:'windpump',cover:encode('Lavc1.23.4\0'),backup:'solo'};
  assert.equal(presentationEntry(source).loading.backup,'solo');
  for(const extra of [{backup:'../solo'},{backup:'<script>'},{backup:true},
    {cover:encode('Lavc1.23.4\0x')},{cover:encode('https://example.invalid')}])
    assert.throws(()=>presentationEntry({...source,...extra}),/Invalid/);
});

test('A local reflection accepts only bounded fog, light sources and a paired rig',()=>{
  const data=weather();
  assert.equal(validateWeather(data,tree()),data);
  assert.doesNotThrow(()=>validateWeather({...data,probe:null,mist:null},tree()));
  for(const change of [
    d=>d.script='lamp.js',d=>d.exterior=0,d=>d.interior=Infinity,d=>d.mist[1]=0,d=>d.mist[0]='1.0;',
    d=>d.lampGroup=-1,d=>d.lamps[0].pop(),d=>d.lamps[1][3]=Infinity,d=>d.lamps[0][7]=0,
    d=>d.lamps=Array(193).fill(d.lamps[0]),d=>d.probe.subject=2,d=>d.probe.group=11,
    d=>d.probe.center[0]=NaN,d=>d.probe.refresh[3]=-4,d=>d.probe.url='https://example.invalid',
    (_,g)=>g.children[0].children.pop(),(_,g)=>g.children[2].children[0].target=3,
    (_,g)=>g.children[2].children[1].late=true
  ]) {
    const bad=weather(),root=tree();
    change(bad,root);
    assert.throws(()=>validateWeather(bad,root),/Invalid/,String(change));
  }
});

test('A solid floor blocks lower lights, and a single probe excludes its reflective subject',async t=>{
  globalThis.window={__CHOKEPOINT_MAP:{worldBox:{
    min:[-20,-5,-20],max:[20,12,20],bounds:[-20,20,-20,20]
  }}};
  t.after(()=>{delete globalThis.window});
  const {configure,installWeather}=await import('../maps/community/v2/rural-light.js');
  const {Mn,en,Pr,skySource}=await import('../engine/world.js');
  const api={Mn,en,Pr,get H6(){return skySource.fragment},set H6(s){skySource.fragment=s}};
  const data={sun:[1,2,1],colors:Array.from({length:5},()=>[1,1,1]),
    graphics:{initial:{sun:5}},weather:weather()};
  configure(api,data);
  assert.match(skySource.volume,/mistPocket/);
  assert.match(api.H6,/float cloud/);
  const root=new T.Group(), lamps=Array.from({length:4},()=>new T.PointLight());
  const lights=[new T.SpotLight(),new T.SpotLight()];
  const rig=new T.Group().add(lights[0],lights[0].target,lights[1],lights[1].target);
  const material=new T.MeshStandardMaterial();
  material.userData.localProbe=true;
  const subject=new T.Group().add(new T.Mesh(new T.BoxGeometry(1,1,1),material));
  root.add(new T.Group().add(...lamps),subject,rig);
  let captures=0,elapsed=0;
  const relay=new T.Group();
  relay.visible=false;
  root.add(relay);
  lamps[3].position.set(1,2,3);
  lamps[3].color.setRGB(.4,.3,.1);
  lamps[3].distance=1;
  const level={root,objectives:[{object:relay}],update(dt){elapsed+=dt}};
  const texture=new T.Texture();
  class Camera extends T.CubeCamera {
    update() {
      assert.equal(subject.visible,false);
      assert.equal(relay.visible,true);
      assert.deepEqual(this.position.toArray(),[1,2,3]);
      assert.ok(lamps.every(l=>l.intensity===0));
      captures++;
    }
  }
  class Generator {
    fromCubemap(){return {texture}}
    dispose(){}
  }
  const G={THREE:{...T,CubeCamera:Camera,PMREMGenerator:Generator},camera:new T.PerspectiveCamera(),
    scene:new T.Scene().add(root),renderer:{toneMapping:T.ACESFilmicToneMapping,
      getRenderTarget:()=>null,setRenderTarget:target=>assert.equal(target,null)},
    physics:{raycast:(_o,direction)=>direction.y<0},
    render:{post:{wet:1}},mats:{uniforms:{wet:{value:1}}}};
  installWeather(G,data,level);
  assert.equal(level.shedLights[0].intensity,1.7);
  assert.equal(level.shedLights[0].distance,3);
  assert.equal(level.shedLights[2].intensity,0);
  assert.deepEqual(lamps[3].position.toArray(),[0,0,0]);
  assert.deepEqual(lamps[3].color.toArray(),[1,1,1]);
  assert.equal(lamps[3].distance,5.2);
  assert.equal(G.mats.uniforms.wet.value,0);
  assert.equal(material.envMap,texture);
  assert.equal(subject.visible,true);
  assert.equal(relay.visible,false);
  assert.equal(G.renderer.toneMapping,T.ACESFilmicToneMapping);
  for(const spot of lights)spot.shadow.needsUpdate=false;
  level.update(.125);
  assert.ok(lights.every(l=>l.shadow.needsUpdate));
  for(const spot of lights)spot.shadow.needsUpdate=false;
  G.camera.position.x=15;
  level.update(.125);
  assert.ok(lights.every(l=>!l.shadow.needsUpdate));
  assert.ok(lamps.every(l=>!l.intensity));
  assert.equal(captures,1);
  assert.equal(elapsed,.25);
  data.weather.mist=null;
  configure(api,data);
  assert.doesNotMatch(skySource.volume,/mistPocket/);
  texture.dispose();
  material.dispose();
  subject.children[0].geometry.dispose();
});
