import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../vendor/three/three.module.min.js';
import {createChasmMesher} from '../maps/shared/chasm-art.js';
import {createLayout} from '../maps/official/caldera/layout.js';
import {masonry} from '../maps/official/caldera/masonry.js';
import {islandFinishes} from '../maps/official/caldera/finishes.js';
import {harborRose} from '../maps/official/caldera/inlay.js';

const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-5,a+' vs '+b);
const layout=createLayout();

test('Caldera keeps colour, relief and packed surface channels aligned',()=>{
  const k={marble:new T.MeshStandardMaterial()};
  islandFinishes(T,k);
  for(const m of [k.flagstone,k.plaster,k.basalt,k.blue,k.wave,k.sack]){
    assert.equal(m.map.colorSpace,T.SRGBColorSpace);
    assert.equal(m.normalMap.colorSpace,T.NoColorSpace);
    assert.equal(m.roughnessMap.colorSpace,T.NoColorSpace);
    assert.equal(m.aoMap,m.roughnessMap);
    for(const tex of [m.map,m.normalMap,m.aoMap]){
      assert.ok(tex.generateMipmaps);
      assert.equal(tex.wrapS,T.RepeatWrapping);
      assert.equal(tex.wrapT,T.RepeatWrapping);
      assert.equal(tex.image.width,m.map.image.width);
      assert.equal(tex.image.height,m.map.image.height);
      assert.ok(tex.repeat.equals(m.map.repeat));
    }
  }
  // At a joint the glaze gives way to rougher, more occluded grout.
  const {width,height,data}=k.wave.aoMap.image;
  const joint=4*width*(height/2),tile=joint+4*(width/8);
  assert.ok(data[joint]<data[tile]);
  assert.ok(data[joint+1]>data[tile+1]);
  assert.equal(data[joint+2],0);
  assert.equal(data[tile+2],0);
});

test('Caldera blue stairs carry whole waves between the marble margins on both axes',()=>{
  const stairs=layout.slabs.filter(s=>s.stairs&&s.material==='blue');
  assert.deepEqual(new Set(stairs.map(s=>s.axis)),new Set([0,2]));
  const k={blue:new T.MeshStandardMaterial(),wave:new T.MeshStandardMaterial()};
  for(const slab of stairs){
    const {axis,top:[a,,b]}=slab,across=2-axis;
    const n=Math.ceil(Math.abs(b[1]-a[1])/.18);
    const root=new T.Group(),mesh=createChasmMesher(T,k);
    let panels=0;
    masonry({slabs:[slab],rails:[],arches:[]},k,{
      box(m,x,y,z,X,Y,Z,opts){
        if(m===k.blue&&Y-y<.1)mesh.box(m,x,y,z,X,Y,Z,opts);
      },
      face(m,p,normal,shade,uv){
        if(m!==k.wave)return;
        panels++;
        assert.equal(normal[axis],Math.sign(a[1]-b[1]));
        const count=uv[1][0];
        assert.ok(Number.isInteger(count)&&count>0);
        assert.deepEqual(uv,[[0,0],[count,0],[count,1],[0,1]]);
        for(const [i,point] of p.entries()){
          close(point[axis],p[0][axis]);
          close(point[across],uv[i][0]===0?a[across]+.39:b[across]-.39);
        }
        assert.ok(p[2][1]>p[0][1]);
      }
    });
    assert.equal(panels,n,slab.id);
    // Inspect the actual triangulated tops to catch a swapped pair of UV
    // corners on the east-west flight, even when all four values are valid.
    mesh.build(root);
    const {position,normal,uv}=root.children[0].geometry.attributes;
    let vertices=0;
    for(let i=0;i<position.count;i++)if(normal.getY(i)===1){
      close(uv.getX(i),position.getComponent(i,across));
      close(uv.getY(i),position.getComponent(i,axis));
      vertices++;
    }
    assert.equal(vertices,6*n,slab.id);
  }
});

test('Caldera vault joints continue across chords at physical scale',()=>{
  for(const arch of layout.arches){
    const depth=arch[6];
    let run=0;
    masonry({slabs:[],rails:[],arches:[arch]},{},{
      box(){},
      face(m,[a,b,,d],normal,shade,uv){
        if(!uv)return;
        const start=new T.Vector3(...a);
        close(start.distanceTo(new T.Vector3(...b)),depth);
        const next=run+start.distanceTo(new T.Vector3(...d));
        assert.ok(next>run);
        for(const [i,[u,v]] of uv.entries()){
          close(u,i===1||i===2?depth:0);
          close(v,i<2?run:next);
        }
        run=next;
      }
    });
    assert.ok(run>2*arch[3]);
  }
});

test('Caldera compass lies on the harbor cobbles with its texture centered',()=>{
  const [[x,y,z],,[X,,Z]]=layout.slabs.find(s=>s.id==='harbor').top;
  const root=new T.Group(),mesh=createChasmMesher(T,{});
  harborRose(T,mesh);
  mesh.build(root);
  const [{geometry,material}]=root.children;
  const {position,normal,uv}=geometry.attributes;
  for(let i=0;i<position.count;i++){
    const u=position.getX(i),h=position.getY(i),v=position.getZ(i);
    assert.ok(x<=u&&u<=X&&z<=v&&v<=Z&&h>y&&h-y<.01);
    assert.equal(normal.getY(i),1);
    close(Math.hypot(u-48,v-89),2.69);
    close(uv.getX(i)*material.map.repeat.x,.5+(u-48)/5.4);
    close(uv.getY(i)*material.map.repeat.y,.5+(v-89)/5.4);
  }
});
