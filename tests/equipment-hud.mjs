import assert from 'node:assert/strict';
import test from 'node:test';
import { CP_WEAPON_DATA } from '../engine/combat/arsenal.js';
import { CPWeaponRules, installCPFireModes } from '../engine/combat/firearms.js';
import { installCPInventory } from '../engine/combat/inventory.js';
import { prefs } from '../engine/combat/slots.js';
import { dm } from '../engine/sprites/controller.js';
import { soloEquipmentFixture } from './fixtures/solo-equipment.js';

const guns=CP_WEAPON_DATA.guns;
const pistol='rh_45_covert';

// Exercise the actual inventory, controller, fire modes and equipment. Only the
// DOM and sprite loading need stand-ins for the headless input and HUD checks.
async function fixture(t, ids=['apex_338',pistol]){
  const solo=soloEquipmentFixture(t);
  const {G}=solo;
  const nodes=[];
  document.createElement=()=>{
    const node=Object.assign(new EventTarget(),{
      attributes:{},classList:{toggle(){}},append(){},replaceChildren(){},remove(){},
      setAttribute(name,value){this.attributes[name]=value;},
    });
    nodes.push(node);
    return node;
  };
  globalThis.CPCombatUI={icon:()=>null,itemName:id=>id};
  t.after(()=>{delete globalThis.CPCombatUI;});
  Object.assign(G.cp,{
    diagnostics:{},firearms:ids,weapon:{entry:{name:ids[0],clips:[]}},
    async equipWeapon(id){this.weapon.entry.name=id;return this.weapon;},
    async equipEquipment(id){return this.equipWeapon(id);},
    dispose(){},holsterWeapon(){},
  });
  const weapon=G.weapon=await dm(G);
  const profile=guns[ids[0]];
  Object.assign(weapon,{profile,ammo:profile.magSize,magSize:profile.magSize,reserve:profile.reserveMax});
  G.combat={playerShot(){}};
  G.vintageAssets.queueTracer=()=>{};
  const modes=installCPFireModes(G);
  const inventory=installCPInventory(G);
  const byClass=cls=>nodes.find(el=>el.className===cls);
  const button=byClass('cp-touch-silencer'), hint=byClass('cp-inventory-hint');
  async function key(code){
    const event=Object.assign(new Event('keydown',{cancelable:true}),{code});
    window.dispatchEvent(event);
    await new Promise(resolve=>setImmediate(resolve));
    inventory.update();
    return event.defaultPrevented;
  }
  function update(dt=0){
    modes.update(dt);
    inventory.update();
  }
  t.after(()=>inventory.hidePicker());
  return {...solo,button,hint,weapon,modes,inventory,key,update};
}

test('shield HUD previews the actual sidearm shot, reload and magazine, then restores the rifle',async t=>{
  const {G,equipment,weapon,inventory,modes,step,press,log,hint}=await fixture(t);
  modes.restoreSilencer(true,pistol);
  assert.equal(equipment.crosshairSpread,null);
  assert.ok(await equipment.select('ballistic_shield'));
  step(10);
  assert.equal(weapon.profile.id,'apex_338');
  assert.equal(equipment.ballisticShieldName,guns[pistol].name);
  assert.equal(weapon.magSize,guns[pistol].magSize);
  const accuracy=equipment.state().ballisticShieldAccuracy;
  const expected=CPWeaponRules.previewSpread(guns[pistol],G.player,accuracy,10/60,{silenced:true});
  assert.equal(equipment.crosshairSpread,expected);
  assert.deepEqual(equipment.state().ballisticShieldAccuracy,accuracy);
  G.player.crouching=true;
  const crouched=equipment.crosshairSpread;
  assert.ok(crouched<expected);
  assert.ok(equipment.primary());
  assert.equal(log('ballisticShieldFire')[0].data.spread,crouched);
  step();
  assert.equal(weapon.ammo,guns[pistol].magSize-1);
  press('reload',false);
  step();
  inventory.update();
  assert.equal(weapon.state,'idle');
  assert.equal(equipment.ballisticShieldReloading,true);
  assert.match(hint.textContent,/Reloading/);
  assert.doesNotMatch(hint.textContent,/R reload/);
  step(Math.ceil(guns[pistol].reloadTime*60));
  assert.equal(equipment.ballisticShieldReloading,false);
  assert.equal(weapon.ammo,guns[pistol].magSize);
  assert.equal(weapon.reserve,guns[pistol].reserveMax-1);
  assert.ok(equipment.secondary());
  inventory.update();
  assert.match(hint.textContent,/lower shield/);
  assert.doesNotMatch(hint.textContent,/reload|drop|fire/);
  assert.ok(await inventory.select('apex_338'));
  assert.equal(equipment.crosshairSpread,null);
  assert.equal(weapon.magSize,guns.apex_338.magSize);
  assert.equal(weapon.ammo,guns.apex_338.magSize);
});

test('equipment hints offer only supported attacks and no stowed firearm actions',async t=>{
  const {equipment,inventory,hint,button}=await fixture(t,['kestrel_m4',pistol]);
  for(const [item,pattern] of [
    ['combat_knife',/LMB slash · RMB stab/],
    ['ballistic_shield',/LMB slash · RMB raise shield/],
    ['frag_grenade',/Hold LMB or RMB · Release to throw/],
    ['c4',/Hold LMB to plant/],
  ]){
    assert.ok(await equipment.select(item));
    inventory.update();
    assert.equal(equipment.crosshairSpread,null);
    assert.equal(button.hidden,true);
    assert.match(hint.textContent,pattern);
    assert.doesNotMatch(hint.textContent,/silencer|reload|drop|aim/);
  }
});

test('practice panel accepts its advertised slot, last-item and night vision shortcuts',async t=>{
  const {key,inventory,equipment,hint}=await fixture(t);
  await key('KeyB');
  assert.equal(hint.hidden,true);
  assert.equal(await key('KeyN'),true);
  assert.equal(equipment.nightVisionOn,true);
  assert.equal(equipment.menuOpen,true);
  for(const [code,expected] of [['Digit2',pistol],['Numpad1','apex_338'],['Digit3','combat_knife'],
      ['KeyQ','apex_338'],['Digit4','frag_grenade'],['Digit5','c4']]){
    if(!equipment.menuOpen)await key('KeyB');
    assert.equal(await key(code),true);
    assert.equal(equipment.menuOpen,false);
    assert.equal(equipment.active||inventory.active,expected,code);
    assert.equal(hint.hidden,false);
  }
});

test('a practice panel shortcut still respects classic click confirmation',async t=>{
  const {G,key,inventory,equipment}=await fixture(t);
  const original=prefs.fast;
  t.after(()=>{prefs.fast=original;});
  prefs.fast=false;
  await key('KeyB');
  await key('Digit2');
  assert.equal(equipment.menuOpen,false);
  assert.equal(inventory.active,'apex_338');
  G.renderer={domElement:window};
  window.dispatchEvent(Object.assign(new Event('mousedown',{cancelable:true}),{button:0}));
  await Promise.resolve();
  assert.equal(inventory.active,pistol);
});

for(const [action,ids,state] of [
  ['Zoom',['bauer_a77','kron_552'],'scope'],
  ['Burst',['volk_9x19','rafale_556'],'burst'],
  ['Silencer',['kestrel_m4',pistol],'silenced'],
])test('touch '+action+' toggles both compatible weapons and follows aiming and reload state',async t=>{
  const {G,button,hint,weapon,inventory,modes,update,key}=await fixture(t,[...ids,'apex_338']);
  G.input.touch=true;
  for(const id of ids){
    await inventory.select(id);
    update();
    assert.equal(button.hidden,false);
    assert.equal(button.textContent,action);
    assert.match(hint.textContent,new RegExp(action));
    assert.doesNotMatch(hint.textContent,/RMB|T zoom|T silencer|T burst|R reload/);
    assert.equal(button.attributes['aria-pressed'],'false');
    if(action==='Zoom'){
      assert.equal(button.disabled,true);
      G.input.ads=true;
      weapon.ads=.94;
      update();
      assert.equal(button.disabled,true);
      weapon.ads=1;
      update();
    }
    assert.equal(button.disabled,false);
    button.dispatchEvent(new Event('click'));
    update();
    if(action==='Silencer')assert.equal(button.disabled,true);
    update(3);
    assert.equal(button.attributes['aria-pressed'],'true');
    assert.ok(modes.state()[state]);
    button.dispatchEvent(new Event('click'));
    update(3);
    assert.equal(button.attributes['aria-pressed'],'false');
    G.input.ads=false;
    weapon.state='reloading';
    update();
    assert.equal(button.disabled,true);
    weapon.state='idle';
    await key('KeyB');
    assert.equal(button.hidden,true);
    await key('KeyB');
  }
  await inventory.select('apex_338');
  update();
  assert.equal(button.hidden,true);
  assert.match(hint.textContent,/Tap AIM to cycle scope/);
});

test('spent practice C4 stops offering plant on keyboard and touch while fire is held',async t=>{
  const {G,equipment,inventory,hint,step}=await fixture(t);
  G.level={solo:true,objectives:[{pos:G.player.pos.clone()}]};
  assert.ok(await equipment.select('c4'));
  for(const touch of [false,true]){
    G.input.touch=touch;
    inventory.update();
    assert.match(hint.textContent,touch?/Hold FIRE to plant/:/Hold LMB to plant/);
  }
  G.input.fire=true;
  step(260);
  assert.equal(equipment.active,'c4');
  assert.equal(equipment.counts.c4,0);
  for(const touch of [false,true]){
    G.input.touch=touch;
    inventory.update();
    assert.doesNotMatch(hint.textContent,/plant|reload|aim/i);
    if(!touch)assert.match(hint.textContent,/E use/);
  }
});

test('touch USE can defuse practice C4 after the carried firearm returns',async t=>{
  const {G,equipment,step,log}=await fixture(t);
  G.level={solo:true,objectives:[{pos:G.player.pos.clone()}]};
  G.input.touch=true;
  assert.ok(await equipment.select('c4'));
  G.input.fire=true;
  step(182);
  assert.equal(log('plant').length,1);
  G.input.fire=false;
  step(42);
  await Promise.resolve();
  assert.equal(equipment.active,null);
  G.input.down=action=>action==='interact';
  step(100);
  assert.ok(equipment.practiceDefuseElapsed>1);
  G.input.down=()=>false;
  step();
  assert.equal(equipment.practiceDefuseElapsed,0);
  G.input.down=action=>action==='interact';
  step(302);
  assert.equal(log('defused').length,1);
  assert.equal(equipment.practiceFuse,0);
});

test('practice tool changes restart the defuse clock and never fire a hidden gun',async t=>{
  const {G,equipment,inventory,step,log}=await fixture(t);
  G.level={solo:true,objectives:[{pos:G.player.pos.clone()}]};
  assert.ok(await equipment.select('c4'));
  G.input.fire=true;
  step(182);
  G.input.fire=false;
  step(42);
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(equipment.active,null);
  assert.ok(inventory.canFire);
  G.input.down=action=>action==='interact';
  step(120);
  assert.equal(inventory.canFire,false);
  assert.ok(await equipment.select('defusal_kit'));
  assert.equal(equipment.practiceDefuseElapsed,0);
  assert.equal(G.player.hasDefusalKit,false);
  step(360);
  assert.equal(log('defused').length,0);
  assert.ok(await equipment.select('defusal_kit'));
  assert.equal(equipment.practiceDefuseElapsed,0);
  assert.equal(G.player.hasDefusalKit,true);
  step(299);
  assert.equal(log('defused').length,0);
  step();
  assert.equal(log('defused').length,1);
  assert.equal(log('defuseStart').length,3);
  assert.ok(inventory.canFire);
});

test('an uninterrupted practice defuse without tools completes at ten seconds',async t=>{
  const {G,equipment,step,log}=await fixture(t);
  G.level={solo:true,objectives:[{pos:G.player.pos.clone()}]};
  assert.ok(await equipment.select('defusal_kit'));
  assert.ok(await equipment.select('c4'));
  G.input.fire=true;
  step(182);
  G.input.fire=false;
  step(42);
  await new Promise(resolve=>setImmediate(resolve));
  G.input.down=action=>action==='interact';
  step(599);
  assert.equal(log('defused').length,0);
  step();
  assert.equal(log('defused').length,1);
  assert.equal(equipment.practiceDefuseElapsed,0);
});

test('defusing in practice prevents unseen equipment attacks',async t=>{
  const {G,equipment,step,press,log}=await fixture(t);
  G.level={solo:true,objectives:[{pos:G.player.pos.clone()}]};
  assert.ok(await equipment.select('c4'));
  G.input.fire=true;
  step(182);
  G.input.fire=false;
  step(42);
  await new Promise(resolve=>setImmediate(resolve));
  for(const id of ['combat_knife','ballistic_shield','stun_grenade']){
    assert.ok(await equipment.select(id));
    step(20);
    G.input.down=action=>action==='interact';
    press('fire');
    step(65);
    G.input.fire=false;
    press('ads');
    step(4);
    G.input.ads=false;
    step(12);
    assert.ok(equipment.practiceDefuseElapsed>1);
    G.input.down=()=>false;
    step(20);
  }
  for(const name of ['combat_knife','ballisticShieldToggle','pin','throw'])assert.equal(log(name).length,0,name);
  press('fire');
  step();
  assert.equal(log('pin').length,1);
});
