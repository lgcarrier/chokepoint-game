import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import * as THREE from '../vendor/three/three.module.min.js';
import { addTrianglePhysics } from '../engine/physics.js';
import { createBoxPhysics } from '../engine/simulation/collision.js';
import { createGrenadeSimulation, grenadeIds } from '../engine/simulation/equipment.js';
import { createGrenadeFlight } from '../engine/sprites/grenade-flight.js';
import { prepareGroundWeapons } from '../engine/sprites/ground-weapons.js';

const v = (...xyz) => new THREE.Vector3(...xyz);
const up = v(0,1,0);
const arena = () => addTrianglePhysics(createBoxPhysics({bounds:[-30,30,-30,30],min:[-30,-5,-30],max:[30,5,30]}));
function fixture(physics,type) {
  const contact = {geometry:new THREE.PlaneGeometry(.12,.24).rotateX(-Math.PI/2),
    material:new THREE.MeshBasicMaterial({transparent:true})};
  let freed = 0;
  const prop = createGrenadeFlight({THREE,physics},type,{
    contact,width:.10,depth:.20,thickness:.08,
    mount(profile,{flight}) {
      assert.equal(flight,true);
      assert.equal(profile.position.y,-.04);
      return () => freed++;
    },
  });
  const body = prop.root.getObjectByName('Tumble'), shadow = prop.root.getObjectByName('Contact');
  assert.equal(shadow.geometry,contact.geometry);
  assert.notEqual(shadow.material,contact.material);
  shadow.material.addEventListener('dispose',()=>freed++);
  return {prop,body,shadow,freed:()=>freed};
}

for (const type of grenadeIds) test(type+' follows the native and guest trajectory through bounces with no gameplay side effects', () => {
  const physics = arena();
  physics.addBox([-30,-1,-30],[30,0,30]);
  const local = fixture(physics,type), guest = fixture(physics,type);
  const sim = createGrenadeSimulation({
    physics,ownerBlind:()=>false,surfaceAt:()=>'stone',event(){},blast(){},stun(){},
    effects:{
      spawn:p=>local.prop.updateFlight(p,0),
      move:local.prop.updateFlight,
      remove:()=>local.prop.dispose(),
    },
  });
  const p = sim.spawnGrenade(type,v(0,1.6,0),v(.2,-.45,-1),v(),'test');
  // The remote integrator deliberately omits the ID and the fuse.
  const remote = {position:p.position.clone(),velocity:p.velocity.clone(),bounces:0};
  guest.prop.updateFlight(remote,0);
  const initial = local.body.quaternion.clone();
  assert.ok(up.clone().applyQuaternion(initial).dot(p.velocity.clone().normalize()) < -.999);
  assert.equal(local.shadow.visible,false);
  let contact = false;
  for (let i=0;i<180 && sim.projectiles.length;i++) {
    sim.update(1/60);
    sim.moveProjectile(remote,1/60);
    const snapshot = structuredClone(remote);
    guest.prop.updateFlight(remote,1/60);
    assert.deepEqual(structuredClone(remote),snapshot);
    assert.deepEqual(local.prop.root.position,remote.position);
    assert.ok(local.body.quaternion.equals(guest.body.quaternion));
    if (i===6) assert.ok(initial.angleTo(local.body.quaternion)>.7);
    if (!local.shadow.visible) continue;
    contact = true;
    assert.ok(Math.abs(local.shadow.position.y + p.position.y - .003)<1e-7);
    assert.ok(local.shadow.material.opacity>0 && local.shadow.material.opacity<=1);
    const n = up.clone().applyQuaternion(local.body.quaternion.clone().invert());
    const extent = .05*Math.abs(n.x)+.04*Math.abs(n.y)+.1*Math.abs(n.z);
    assert.ok(local.body.position.y+p.position.y >= extent+.0049);
  }
  assert.ok(contact && p.bounces>0);
  assert.equal(sim.projectiles.length,0);
  if (type==='smoke_grenade') {
    assert.equal(sim.clouds.length,1);
    assert.equal(local.freed(),0);
    assert.ok(Math.abs(up.clone().applyQuaternion(local.body.quaternion).y)>.99999);
    assert.ok(Math.abs(local.body.position.y+p.position.y-.045)<1e-6);
  }
  sim.reset();
  guest.prop.dispose();
  assert.equal(local.freed(),2);
  assert.equal(guest.freed(),2);
});

test('restored smoke canister and shadow align to the floor below, even under another deck', () => {
  const physics = arena();
  physics.addTriangles([-3,-1.5,-3,-3,-1.5,3,3,1.5,3,3,1.5,-3],[0,1,2,0,2,3]);
  physics.addBox([-3,.25,-3],[3,.3,3]);
  const {prop,body,shadow} = fixture(physics,'smoke_grenade');
  const position = v(0,.06,0), normal = v(-.5,1,0).normalize();
  prop.updateFlight({position,velocity:v(),bounces:1},0);
  assert.deepEqual(prop.root.position,position);
  assert.ok(shadow.visible);
  for (const node of [body,shadow]) {
    const axis = up.clone().applyQuaternion(node.quaternion);
    assert.ok(Math.abs(axis.dot(normal))>.999999);
    const expected = node===shadow ? .003 : .045;
    assert.ok(Math.abs(normal.dot(node.position.clone().add(position))-expected)<1e-6);
  }
  prop.dispose();
});

test('the actual grenade silhouettes give both sides of the rotating shell a visible painted surface', async t => {
  // Supply just the browser image and canvas adapters. Use the real profile
  // data, indexed geometry, materials, transforms and Three.js face culling.
  t.mock.method(globalThis,'fetch',async url=>new Response(await readFile(url)));
  const prior = globalThis.document;
  t.after(()=>{if (prior) globalThis.document=prior; else delete globalThis.document;});
  globalThis.document = {createElement:()=>({getContext:()=>({drawImage(){}})})};
  class TextureLoader { async loadAsync() { return new THREE.Texture(); } }
  const renderer = {capabilities:{getMaxAnisotropy:()=>1},initTexture(){}};
  const library = await prepareGroundWeapons({THREE:{...THREE,TextureLoader},physics:arena(),renderer});
  t.after(()=>library.dispose());
  const ray = new THREE.Raycaster();
  for (const type of grenadeIds) {
    const prop = library.createProjectile(type);
    const body = prop.root.getObjectByName('Tumble');
    const parts = ['Profile','Reverse','Relief'].map(name=>prop.root.getObjectByName(name));
    for (const part of parts) {
      const normals = part.geometry.getAttribute('normal');
      for (let i=0;i<normals.count;i++) assert.ok(Math.abs(v().fromBufferAttribute(normals,i).length()-1)<1e-5);
    }
    const p = {position:v(1,2,3),velocity:v(3,4,-7)};
    for (let i=0;i<60;i++) {
      prop.updateFlight(p,1/60);
      prop.root.updateMatrixWorld();
      for (const sign of [-1,1]) {
        const axis = v(0,sign,0).applyQuaternion(body.quaternion);
        ray.set(p.position.clone().add(axis),axis.negate());
        const hit = ray.intersectObjects(parts)[0];
        assert.equal(hit?.object.name,sign===1?'Profile':'Reverse');
      }
    }
    prop.dispose();
  }
});
