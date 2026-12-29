import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import * as THREE from '../vendor/three/three.module.min.js';
import { createChasmMesher } from '../maps/shared/chasm-art.js';
import { createLayout } from '../maps/official/monsoon/layout.js';
import { resortFinishes } from '../maps/official/monsoon/finishes.js';
import { structure } from '../maps/official/monsoon/structure.js';
import { deckDetails } from '../maps/official/monsoon/deck-details.js';
import { pavilions } from '../maps/official/monsoon/pavilions.js';
import { hotel } from '../maps/official/monsoon/hotel.js';

const layout=createLayout();

test('Monsoon HD retains the original layout, prop hull order, spawn slots and objectives',()=>{
  const digest=createHash('sha256').update(JSON.stringify(layout)).digest('hex');
  assert.equal(digest,'755c0e3423b44e96dfb0194433f83da6b12883065f2afaf0d7205e8ab4b3e0ea');
});

test('Monsoon surface channels share metre scale and separate upper and lower contacts',()=>{
  const kit={};
  for(const type of ['wood','darkStone','limestone','plaster'])kit[type]=new THREE.MeshStandardMaterial();
  resortFinishes(THREE,kit,layout);
  for(const [m,size,metres] of [[kit.tile,1024,4],[kit.deck,1024,2.8],[kit.thatch,1024,2],[kit.service,512,3.2],[kit.canvas,256,.49]]){
    assert.equal(m.roughnessMap,m.aoMap);
    for(const tex of [m.map,m.normalMap,m.roughnessMap]){
      assert.equal(tex.colorSpace,tex===m.map?THREE.SRGBColorSpace:THREE.NoColorSpace);
      assert.deepEqual(tex.repeat.toArray(),[1/metres,1/metres]);
      assert.equal(tex.wrapS,THREE.RepeatWrapping);
      assert.equal(tex.wrapT,THREE.RepeatWrapping);
      assert.ok(tex.generateMipmaps&&tex.anisotropy>=4);
      assert.equal(tex.image.data.length,4*size*size);
    }
  }
  const shader={...THREE.ShaderLib.standard,uniforms:{}};
  kit.deck.onBeforeCompile(shader);
  const {data,width,height}=shader.uniforms.contactMap.value.image;
  const at=(x,z)=>{
    const i=(Math.floor(x*width/104)+width*Math.floor(z*height/104))*2;
    return [...data.subarray(i,i+2)];
  };
  assert.deepEqual(at(44,45),[106,255]); // pavilion column
  assert.deepEqual(at(58.6,57.1),[255,155]); // laundry cart under the lagoon
  assert.deepEqual(at(47,48),[255,255]); // open route
});

test('Monsoon trim clears the arch crests, stairs, spa door and four long views',()=>{
  // Exercise actual batched geometry. The drawing context is only a stand-in
  // for the colour of the compass inlay, which has no bearing on clearance.
  const mat=new THREE.MeshStandardMaterial({side:THREE.DoubleSide});
  const kit=new Proxy({},{get:()=>mat});
  const root=new THREE.Group(),mesh=createChasmMesher(THREE,kit);
  const context=new Proxy({},{get:()=>()=>{}});
  const prior=globalThis.document;
  try{
    globalThis.document={createElement:()=>({getContext:()=>context})};
    deckDetails(THREE,layout,kit,mesh);
  }finally{
    if(prior===undefined)delete globalThis.document;
    else globalThis.document=prior;
  }
  structure(layout,kit,mesh);
  pavilions(layout,kit,mesh);
  hotel(kit,mesh);
  mesh.build(root);
  root.updateMatrixWorld(true);
  for(const child of root.children)for(const attr of Object.values(child.geometry.attributes)){
    assert.ok(attr.array.every(Number.isFinite));
  }
  const v=p=>new THREE.Vector3(...p);
  function clear(a,b){
    const dir=v(b).sub(v(a)),ray=new THREE.Raycaster(v(a),dir.clone().normalize(),0,dir.length());
    const hit=ray.intersectObjects(root.children)[0];
    assert.equal(hit,undefined,'Trim at '+hit?.point.toArray()+' between '+a+' and '+b);
  }
  for(const {id,top,stairs,east} of layout.slabs){
    if(!stairs&&id!=='arch')continue;
    const center=(a,b)=>v(top[a]).lerp(v(top[b]),.5);
    const across=east||id==='arch',a=center(0,across?1:3),b=center(2,across?3:1);
    for(let i=0;i<=4;i++){
      const {x,y,z}=a.clone().lerp(b,i/4);
      clear([x,y+.13,z],[x,y+2.10,z]);
    }
  }
  for(const z of [19.45,21,22.55])clear([63,4.18,z],[65,4.18,z]);
  for(const [a,b] of [[[56.5,2.47,48],layout.goals.A],[[47,1.5,48],layout.goals.A],
    [[16,3,34],[16,1.5,53]],[[84,2.5,40],[83,2.5,30]]]){
    const eye=([x,y,z])=>[x,y+1.68,z];
    clear(eye(a),eye(b));
  }
});
