import * as THREE from '../../vendor/three/three.module.min.js';
import { installCPEquipment } from '../../engine/combat/equipment.js';
import { FlashbangExposure } from '../../engine/simulation/flashbang.js';

// Run the solo equipment controller and projectile simulation without a renderer.
export function soloEquipmentFixture(t, { match = false, physics } = {}) {
  const noop = () => {};
  const element = () => ({
    classList:{toggle:noop}, dataset:{}, style:{}, append:noop, setAttribute:noop,
    addEventListener:noop, remove:noop, prepend:noop,
  });
  const events = new EventTarget();
  globalThis.document = {createElement:element, body:element()};
  globalThis.window = Object.assign(new EventTarget(), {
    FlashbangExposure, createFlashbangWorld:() => ({prewarm:noop, reset:noop, update:noop, burst:noop, dispose:noop}),
  });
  const calls = [], edges = new Set(), consumed = [];
  let time = 0;
  const G = {
    THREE, scene:new THREE.Scene(), camera:new THREE.PerspectiveCamera(),
    cp:{equipEquipment:async id => ({id})},
    player:{alive:true, pos:new THREE.Vector3(), eye:new THREE.Vector3(0,1.68,0), vel:new THREE.Vector3()},
    enemies:{list:[]}, game:{state:'playing'}, inventory:{state:() => ({active:'kz_47'}), select:noop},
    physics:physics ?? {raycast:() => null, groundHeight:() => 0, lineOfSight:() => true},
    vintageAssets:{iconURL:() => '', createWorldProp:() => ({root:new THREE.Group(), ready:Promise.resolve(), dispose:noop})},
    input:{fire:false, ads:false, pressed:button => edges.has(button)},
    events:{
      emit(name, data) { calls.push({time, name, data}); events.dispatchEvent(new Event(name)); },
      on(name, fn) { events.addEventListener(name, fn); return () => events.removeEventListener(name, fn); },
    },
    matchRounds:match ? {
      canEquip:() => true, canFight:true, human:{id:'OPS-0',alive:true},
      consumeEquipment:id => consumed.push(id),
    } : null,
  };
  const equipment = installCPEquipment(G);
  if (match) equipment.setRoundCounts({frag_grenade:1,stun_grenade:2,smoke_grenade:1});
  t.after(() => { equipment.dispose(); delete globalThis.window; delete globalThis.document; });
  function step(count = 1, dt = 1/60, substeps = 1) {
    for (let i = 0; i < count; i++) {
      for (let step = 0; step < substeps; step++) {
        time += dt / substeps;
        equipment.update(dt / substeps, step);
      }
      edges.clear();
    }
  }
  // The real input keeps pressed() true through the frame even after a short tap.
  function press(button, held = true) { edges.add(button); G.input[button] = held; }
  const log = name => calls.filter(e => e.name === 'equipment:' + name);
  return {G, equipment, step, press, log, consumed};
}
