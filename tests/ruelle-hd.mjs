import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import * as T from '../vendor/three/three.module.min.js';
import {ruelleLayout} from '../maps/official/ruelle/layout.js';
import {brick,timber,weatherField} from '../maps/official/ruelle/finishes.js';
import {bakeStreetLight} from '../maps/official/ruelle/lighting.js';

test('Ruelle HD keeps the original ordered collision, objectives, stairs and shelter surfaces',()=>{
  const layout=ruelleLayout();
  const digest=createHash('sha256').update(JSON.stringify(layout)).digest('hex');
  assert.equal(digest,'17d3f14b1658939b4039c6f31ebe23b7257b2d0dbe79be4c86cf38eed395076d');
});

test('Ruelle mortar and maple plank joints share relief, pigment and packed surface channels',()=>{
  const clay=brick(T),boards=timber(T,true),cedar=timber(T,false);
  for(const m of [clay,boards,cedar]){
    const w=m===clay?1024:512;
    assert.equal(m.map.colorSpace,T.SRGBColorSpace);
    assert.equal(m.normalMap.colorSpace,T.NoColorSpace);
    assert.equal(m.roughnessMap.colorSpace,T.NoColorSpace);
    assert.equal(m.roughnessMap,m.aoMap);
    for(const texture of [m.map,m.normalMap,m.roughnessMap]){
      assert.deepEqual([texture.image.width,texture.image.height],[w,1024]);
      assert.deepEqual(texture.repeat.toArray(),m===clay?[1/2.4,1/2.4]:[1/1.28,1/3.2]);
      assert.equal(texture.wrapS,T.RepeatWrapping);
      assert.equal(texture.wrapT,T.RepeatWrapping);
      assert(texture.generateMipmaps);
    }
    const normal=m.normalMap.image.data,packed=m.aoMap.image.data;
    for(let i=0;i<normal.length;i+=4*137){
      assert(Math.abs(Math.hypot(normal[i]-128,normal[i+1]-128,normal[i+2]-128)-127)<2);
      assert.equal(packed[i+2],0);
    }
    if(m!==cedar){
      const seam=w*18*4,face=seam+(m===clay?51:32)*4;
      assert(packed[seam]<packed[face]);
      assert(packed[seam+1]>packed[face+1]);
    }
  }
  assert.deepEqual(weatherField(T).image.data,weatherField(T).image.data);
});

test('Ruelle keeps the industrial asphalt hook and isolates canopy reflections to storm shaders',()=>{
  function assemble(rain){
    const road=new T.MeshStandardMaterial({vertexColors:true});
    road.onBeforeCompile=s=>{s.uniforms.previous=true;};
    const root=new T.Group();
    root.add(new T.Mesh(new T.PlaneGeometry(),road));
    const cover={texture:new T.Texture(),bounds:new T.Vector4(-6,112,-6,24)};
    bakeStreetLight({T,root,lampSites:[],daylight:0,layout:ruelleLayout(),k:{asphalt:road}},rain?cover:null);
    const shader={uniforms:{},vertexShader:'#include <begin_vertex>',
      fragmentShader:'#include <color_fragment>\n#include <emissivemap_fragment>'};
    road.onBeforeCompile(shader);
    assert(shader.uniforms.previous);
    assert.equal(shader.uniforms.uRoadRoof?.value,rain?cover.texture:undefined);
    assert.equal(shader.fragmentShader.includes('float apron='),rain);
    assert.equal(shader.uniforms.uRuelleLight.value.image.height,512*3);
    assert.equal(shader.uniforms.uRuelleWear.value.image.width,256);
    assert.match(shader.vertexShader,/vRuelle=/);
  }
  assemble(true);assemble(false);
});
