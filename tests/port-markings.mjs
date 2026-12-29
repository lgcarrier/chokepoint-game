import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three/three.module.min.js';
import {worlds} from '../maps/official/worlds.js';

// Read the prints attached to the finished meshes, including cached panels.
// This also catches a detailed prop silently falling back to a plain box.
async function inventory(t) {
  globalThis.window = {__CHOKEPOINT_MAP:{worldBox:worlds['dry-dock']}};
  t.after(() => { delete globalThis.window; });
  const {Yg, harborProps} = await import('../engine/world.js');
  const get = name => new THREE.MeshStandardMaterial({name});
  const print = name => ({material:get(name), aspect:2});
  const game = {THREE, mats:{get, label:print, decal:print, emissive:() => get('lamp')}};
  game.props = Yg(game);
  return harborProps(game);
}

function prints(node) {
  const names = new Set();
  node.traverse(child => {
    for (const material of [child.material].flat()) if (material) names.add(material.name);
  });
  return names;
}

test('All four container liveries keep the same cargo bounds and service plates', async t => {
  const props = await inventory(t);
  for (const doors of [0, 1]) {
    const original = props.build('container20', {seed:0, doors}).userData;
    for (const [seed, logo] of ['logo_a','logo_b','logo_c','logo_d'].entries()) {
      const box = props.build('container20', {seed, doors});
      const names = prints(box);
      assert.ok(names.has(logo) && names.has('csc_plate'));
      assert.ok([...names].some(name => /^CP-\d{2} \d{6}$/.test(name)));
      assert.deepEqual(box.userData.size, original.size);
      assert.deepEqual(box.userData.colliders, original.colliders);
    }
  }
});

test('Cargo, cold storage and electrical equipment carry the new port markings', async t => {
  const props = await inventory(t);
  for (const [id, expected] of Object.entries({
    pallet:['CP'], crate_wood:['CP-204'], cable_reel:['CHOKEPOINT'],
    reefer_unit:['REFRIGERATION UNIT 04', 'hazard_voltage'],
    relay_node:['SECURITY UPLINK', 'WIRING DIAGRAM  CP-R7', 'ISOLATE BEFORE SERVICE'],
    dumpster:['INDUSTRIAL WASTE 12'],
  })) {
    const names = prints(props.build(id, {seed:7}));
    for (const name of expected) assert.ok(names.has(name), id+' missing '+name);
  }
});
