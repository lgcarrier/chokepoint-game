import test, { before } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import * as T from '../vendor/three/three.module.min.js';
import { ferryLayout } from '../maps/official/ferry/layout.js';
import { ferryArt } from '../maps/official/ferry/art.js';

const layout=ferryLayout(),root=new T.Group(),labels=new Set();
const material=name=>root.getObjectByName('ferry/ferry-'+name).material;
let art;

// Build the ship once with its actual indexed batches, local textures and
// closed roofs. The canvas records labels only. Substitute the fitted bounds
// for inventory crates and bollards and omit the catalogue espresso machine.
before(()=>{
  const canvas={
    fillText:s=>labels.add(s),createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
    createLinearGradient:()=>({addColorStop(){}}),putImageData(){},save(){},restore(){},
    moveTo(){},lineTo(){},beginPath(){},closePath(){},clearRect(){},arc(){},fill(){},stroke(){},
    rect(){},clip(){},fillRect(){},roundRect(){},translate(){},rotate(){},scale(){},
    bezierCurveTo(){},setTransform(){}
  };
  const wood=new T.MeshStandardMaterial();
  const vectors=['uSlX','uSlUv','uSlMacro','uSlWetP'];
  wood.userData.sl=Object.fromEntries(vectors.map(key=>[key,{value:new T.Vector4()}]));
  const G={THREE:T,mats:{get:()=>wood}};
  globalThis.document={createElement:()=>({getContext:()=>canvas})};
  globalThis.window={
    portProps:[{id:'crate_wood'},{id:'bollard_mooring'}],
    buildPortInventoryProp:()=>new T.Mesh(new T.BoxGeometry(),wood),
    buildInteriorProp:()=>new T.Group()
  };
  try{art=ferryArt(G,layout,root,{daylight:.2,weather:'rainstorm'});}
  finally{delete globalThis.document;delete globalThis.window;}
});

test('Ferry HD retains the pre-remaster layout, collision order, spawns and objectives',()=>{
  const digest=createHash('sha256').update(JSON.stringify(layout)).digest('hex');
  assert.equal(digest,'d02843b5ee09d3a7237ec0b9047f126880c20f0b588a408c2e3fe1bcc06df370');
  assert.equal(art.trim.instances,layout.walls.length);
  assert.equal(art.trim.height,.35);
});

test('Ferry pressings, tread plugs and café finishes retain their physical scale and data channels',()=>{
  for(const [name,w,h] of [['bulkhead',2.4,2.4],['tread',1.6,1.6],['cafe-oak',.87,2.3],['cafe-twill',.32,.32]]){
    const m=material(name);
    assert.equal(m.aoMap,m.roughnessMap);
    for(const map of [m.map,m.normalMap,m.roughnessMap]){
      assert.equal(map.colorSpace,map===m.map?T.SRGBColorSpace:T.NoColorSpace);
      assert.deepEqual(map.repeat.toArray(),[1/w,1/h]);
      assert.equal(map.wrapS,T.RepeatWrapping);
      assert.equal(map.wrapT,T.RepeatWrapping);
      assert.ok(map.generateMipmaps&&map.anisotropy>=4);
      assert.equal(map.image.data.length,m.map.image.width*m.map.image.height*4);
    }
  }
  // First screw is 32 mm from the crimp on a 300 mm pitch. The deck
  // fastener is centered in the 3.6% flange at one eighth of a plate.
  for(const [name,u,v] of [['bulkhead',.032/2.4,.30/2.4],['tread',.018,.125]]){
    const m=material(name),{data,width:n}=m.roughnessMap.image;
    assert.equal(m.metalnessMap,m.roughnessMap);
    const pixel=x=>4*(Math.floor(v*n)*n+Math.floor(x*n));
    const seam=pixel(0),head=pixel(u),field=pixel(.1);
    assert.ok(data[seam]<data[field],name+' cavity');
    assert.ok(data[head+1]<data[field+1]&&data[head+2]>data[field+2],name+' exposed metal');
    assert.ok(Math.abs(m.normalMap.image.data[seam]-128)>15,name+' recessed edge');
  }
});

test('Ferry maps the fleet, workshop and café graphics inside their atlas gutters',()=>{
  for(const label of ['EMBARQUEMENT','FREIN À MAIN','PERCÉ','SAGUENAY'])assert.ok(labels.has(label),label);
  for(const id of ['graphics','workshop','cafe-signs']){
    const mesh=root.getObjectByName('ferry/ferry-'+id);
    assert.equal(mesh.material.map.colorSpace,T.SRGBColorSpace);
    const {uv,position}=mesh.geometry.attributes;
    assert.ok(uv.count>0&&uv.count===position.count);
    assert.ok(uv.array.every(v=>v>0&&v<1),id);
  }
});

test('Ferry keeps light pools, contact shadows and cutaway changes on the intended decks',()=>{
  const m=material('tread'),shader={...T.ShaderLib.standard,uniforms:{}};
  m.onBeforeCompile(shader);
  const {deckSpill,deckContact,surveyCut,ferryWear}=shader.uniforms;
  assert.equal(ferryWear.value.colorSpace,T.NoColorSpace);
  assert.notEqual(m.customProgramCacheKey(),material('bulkhead').customProgramCacheKey());
  const sample=(field,x,z)=>{
    const {width,height,data}=field.value.image;
    const i=4*(Math.floor(z*height/64)*width+Math.floor(x*width/128));
    return data.subarray(i,i+4);
  };
  // RGBA = engine, vehicles, passengers and bridge. Crate under the
  // atrium companionway, then the café overhead fixture above the hold.
  for(const map of [deckSpill,deckContact]){
    const [engine,vehicle,passenger]=sample(map,60,29.4);
    assert.ok(engine>100&&vehicle===0&&passenger===0);
  }
  assert.ok(sample(deckSpill,45,21)[2]>100);
  assert.equal(sample(deckContact,45,21)[2],0);
  const roof=root.children.find(o=>o.isGroup);
  assert.ok(roof.visible);
  art.cutaway(true);
  assert.equal(surveyCut.value,1);
  assert.equal(roof.visible,false);
  art.cutaway(false);
  assert.equal(surveyCut.value,0);
  assert.ok(roof.visible);
});

test('Ferry fittings clear six portals, nine flights, five approach lanes and all start and objective positions',()=>{
  const lanes=[];
  function lane(id,x,y,z,X,Y,Z,grade=0){
    lanes.push({id,grade,box:new T.Box3(new T.Vector3(x,y,z),new T.Vector3(X,Y,Z))});
  }
  for(const {x,y,z,width,h,axis,to,back} of layout.doors){
    // The deepest existing jamb is the 122 mm glazed frame at A Long.
    const half=width/2-.13,dx=axis==='x'?.35:half,dz=axis==='x'?half:.35;
    lane(back+' to '+to,x-dx,y+.04,z-dz,x+dx,y+h-.04,z+dz);
  }
  // Shear each triangle into the grade of its flight. Allow for the
  // rendered 17 cm treads over the continuous ramp and the toe rails.
  for(const {id,x,X,z,Z,ya,yb} of layout.ramps)
    lane(id,x,ya+.2,z+.12,X,ya+2.1,Z-.12,(yb-ya)/(X-x));
  lane('promenade',40.38,3.86,9.2,41.02,5.90,18);
  lane('A Short',46,3.86,14.78,58,5.90,15.42);
  lane('car lane',26,.06,35.1,65,2.1,35.74);
  lane('machinery aisle',42.2,-3.44,30.58,61.3,-1.4,31.22);
  lane('B approach',70,.06,26.68,80,2.1,27.32);
  for(const [x,y,z] of [...Object.values(layout.spawns).flat(),...layout.hostages,...Object.values(layout.siteGoals)])
    lane('position '+[x,y,z],x-.32,y+.06,z-.32,x+.32,y+2.1,z+.32);

  const tri=new T.Triangle(),local=new T.Triangle();
  root.traverse(mesh=>{
    if(!mesh.isMesh)return;
    const {attributes,index}=mesh.geometry,p=attributes.position;
    for(const attr of Object.values(attributes))
      assert.ok(attr.count===p.count&&attr.array.every(Number.isFinite),mesh.name);
    for(let i=0;i<index.count;i+=3){
      tri.setFromAttributeAndIndices(p,index.array[i],index.array[i+1],index.array[i+2]);
      const {a,b,c}=tri;
      const x=Math.min(a.x,b.x,c.x),X=Math.max(a.x,b.x,c.x),z=Math.min(a.z,b.z,c.z),Z=Math.max(a.z,b.z,c.z);
      for(const {id,box,grade} of lanes){
        if(X<box.min.x||x>box.max.x||Z<box.min.z||z>box.max.z)continue;
        local.copy(tri);
        if(grade)for(const v of [local.a,local.b,local.c])v.y-=(v.x-box.min.x)*grade;
        if(box.intersectsTriangle(local))assert.fail(mesh.name+' blocks '+id+' near '+a.toArray());
      }
    }
  });
});
