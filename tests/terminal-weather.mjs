import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../vendor/three/three.module.min.js';
import { validateWeather } from '../maps/community/v2/terminal-weather.js';
import { createSchedule, installReflections } from '../rendering/ReflectionManager.js';
import { createMonitors } from '../maps/community/v2/monitors.js';
import { makeQuality } from '../rendering/QualityPresets.js';

function weather() {
  // A small paved triangle, a raised shelter and a puddle on the exposed half.
  return {
    name:'basin', rain:.5, seaY:-2, shoreline:24, eastZ:-4, westZ:8,
    positions:[-8,0,-8, -8,0,8, 8,0,-8],
    shelters:[-8,3,-8, -8,3,0, 0,3,-8],
    apron:{
      mask:{x0:-20,z0:-20,size:40}, area:{x0:-20,z0:-20,w:40,h:40},
      plane:[40,40,0,0], hull:[-10,5,1,2,3], eave:[-8,8,4,2], concrete:[-20,20],
      rutBounds:[-12,12], rutCenters:[-5,-2,2,5], rutFades:[-15,-12,12,15],
      puddles:[[-2,-2,2,2,.8]], marks:[], tyrePairs:[], tyreCurves:[], scuffs:[]
    }
  };
}

test('Sheltered pavement rejects scripts, invalid layers and excessive raster work',()=>{
  const valid=weather();
  assert.equal(validateWeather(valid),valid);
  for(const change of [
    d=>d.script='level.js', d=>d.name='scene/1', d=>d.rain=2, d=>d.shoreline='1.0;',
    d=>d.eastZ=NaN, d=>d.westZ=Infinity, d=>d.seaY=0, d=>d.apron.mask.size=0,
    d=>d.apron.marks.push(['label','NORTH',1,2,1,0,0]), d=>d.apron.puddles[0][4]=-1,
    d=>d.positions[1]=Infinity, d=>d.positions=[], d=>d.positions.pop(), d=>d.positions[0]=null,
    d=>d.shelters.push(0), d=>d.shelters=Array(90009).fill(0),
    d=>d.shelters=[-500,2,-500,-500,2,500,500,2,-500]
  ]) {
    const bad=weather();
    change(bad);
    assert.throws(()=>validateWeather(bad),/Invalid/,String(change));
  }
});

test('Roof, pavement and sea share the same coverage as the rain shaders',async t=>{
  globalThis.window={__CHOKEPOINT_MAP:{worldBox:{
    min:[-20,0,-20],max:[20,12,20],bounds:[-20,20,-20,20]
  }}};
  t.after(()=>{delete globalThis.window});
  const {terminalGround,configure}=await import('../maps/community/v2/terminal-ground.js');
  const api=await import('../engine/world.js');
  const data=validateWeather(weather());
  configure(api,{sun:[1,2,1],colors:Array.from({length:5},()=>[1,1,1]),graphics:{initial:{sun:1}},weather:data});
  const passes=[];
  const G={THREE:T,scene:new T.Scene(),params:{},renderer:{capabilities:{}},
    render:{addPrePass:fn=>passes.push(fn)},quality:{tex:512,rain:.5},
    level:{interiorBoxes:[]},mats:{uniforms:{wet:{value:.5}}}};
  const ground=await terminalGround(G,data);
  assert.equal(passes.length,1);
  assert.equal(ground.shelterHeightAt(-6,-6),3);
  assert.equal(ground.pavementAt(-6,-6),true);
  assert.equal(ground.wetnessAt(-6,-6),.12);
  assert.equal(ground.isPuddle(-6,-6),false);
  assert.equal(ground.pavementAt(6,6),false);
  assert.equal(ground.pavementAt(-2,-2),true);
  assert.equal(ground.shelterHeightAt(-2,-2),0);
  assert.equal(ground.isPuddle(-2,-2),true);
  assert.equal(ground.seaHeight(0,0),-Infinity);
  assert.ok(Number.isFinite(ground.seaHeight(-26,0)));
  assert.ok(Number.isFinite(ground.seaHeight(26,0)));
  passes[0](null,null,{position:new T.Vector3(-6,1,-6)});
  assert.equal(ground.diagnostics.reflectionSkipped,1);
  const splash=ground.root.getObjectByName('rainSplash');
  for(const mesh of [ground.rain,splash]) assert.match(mesh.material.vertexShader,/yardField\(p\.xz\)/);
  for(const mesh of [ground.apron,ground.sea,...ground.sea.children]) {
    const shader={...T.ShaderLib.standard,uniforms:{}};
    mesh.material.onBeforeCompile(shader);
    if(mesh===ground.apron) assert.match(shader.fragmentShader,/float conc = 0.0;/);
    else assert.match(shader.vertexShader,/vec2 harborWaveXZ = /);
  }
});

test('Mirrors respect feed refresh, quality and abrupt camera moves',()=>{
  let now=0;
  const G={game:{state:'playing'},time:{frame:0},params:{},render:{resolution:{x:1280,y:720}},
    quality:makeQuality({},'terminal')({name:'high',planar:.5})};
  assert.equal(G.quality.planar,.30);
  assert.equal(makeQuality({},'harbour')({name:'high',planar:.5}).planar,.5);
  const video={frame:-1}, stats={}, ground={planar:{active:true}};
  const refresh=createSchedule(G,video,stats,()=>now), camera=new T.PerspectiveCamera();
  assert.equal(refresh(camera,ground),true);
  now=502;
  video.frame=G.time.frame;
  assert.equal(refresh(camera,ground),false);
  assert.equal(stats.videoDeferrals,1);
  G.time.frame++;
  assert.equal(refresh(camera,ground),true);
  camera.position.x+=2;
  assert.equal(refresh(camera,ground),true);
  assert.equal(refresh(camera,ground),false);
  G.render.resolution.x=1440;
  assert.equal(refresh(camera,ground),true);
});

test('Rendering a frame respects monitor culling before updating mirrors',()=>{
  const frames=[];
  const G={THREE:T,level:{root:new T.Group()},camera:new T.PerspectiveCamera(),
    time:{frame:3},visual:{},render:{frame(){frames.push('world')}}};
  const stats={};
  G.monitors=createMonitors(G,{feeds:[{name:'north',from:[0,0,0],direction:[0,0,0,1]}]});
  const screen=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:G.monitors.feeds[0].texture}));
  G.level.root.add(screen);
  G.monitors.registerScreen(screen);
  G.monitors.update=()=>{frames.push('camera');G.monitors.stats.updates++};
  installReflections(G,stats);
  screen.position.z=3;
  screen.updateMatrixWorld();
  G.render.frame();
  assert.deepEqual(frames,['world']);
  assert.equal(stats.video.culled,1);
  screen.position.z=-3;
  screen.updateMatrixWorld();
  G.render.frame();
  assert.deepEqual(frames,['world','camera','world']);
  assert.equal(stats.video.frame,3);
  G.monitors.dispose();
  screen.geometry.dispose();
  screen.material.dispose();
});
