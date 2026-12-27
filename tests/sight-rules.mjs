import test from 'node:test';
import assert from 'node:assert/strict';
import {CP_WEAPON_DATA} from '../engine/combat/arsenal.js';
import {actorCrosshairSpread, aimFov, aimSensitivity, CPWeaponRules as rules,
  crosshairGap, lowAmmoLimit, reticleType, scopeFov, scopeZoomLabel, showHipCrosshair,
  sightLookScale} from '../engine/combat/firearms.js';

test('Rifle optics preserve small screen-space corrections when entering zoom from ADS',()=>{
  const projected = (speed,fov)=>speed/Math.tan(fov*Math.PI/360);
  for (const id of ['bauer_a77','kron_552']) {
    const fov=scopeFov(id,1), scale=sightLookScale(id,1,aimSensitivity);
    assert.equal(scopeZoomLabel(74,fov),'1.93×');
    assert.equal(scopeZoomLabel(86,fov),'2.39×');
    assert.ok(scale<aimSensitivity);
    assert.ok(Math.abs(projected(aimSensitivity,aimFov)-projected(scale,fov))<1e-10);
    assert.equal(sightLookScale(id,0,.72),.72);
    assert.equal(scopeFov(id,2),null);
  }
});

test('Both sniper steps replace the hip mark, with slower tracking at higher magnification',()=>{
  assert.equal(showHipCrosshair(.65,0),true);
  assert.equal(showHipCrosshair(.651,0),false);
  for (const id of ['apex_338','bauer_recon','rh_308_auto','kron_550_dmr']) {
    const apex=id==='apex_338';
    assert.equal(showHipCrosshair(0,0),true);
    assert.equal(scopeFov(id,0),null);
    for (const step of [1,2]) {
      assert.equal(showHipCrosshair(0,step),false);
      assert.equal(scopeZoomLabel(74,scopeFov(id,step)),step===1?'2.76×':apex?'11.48×':'7.63×');
      const expected=step===1?8/15:apex?2/15:.2;
      assert.ok(Math.abs(sightLookScale(id,step,1)-expected)<1e-10);
    }
  }
});

test('Reticles follow the item in hand, including the shield companion and C4 actions',()=>{
  for (const {id,category} of Object.values(CP_WEAPON_DATA.guns)) {
    assert.equal(reticleType(id),'dynamic',id);
    if (category==='Pistol' && id!=='moretti_twin_40')
      assert.equal(reticleType('ballistic_shield',id),'dynamic',id);
  }
  assert.equal(reticleType('combat_knife'),'dot');
  assert.equal(reticleType('ballistic_shield','combat_knife'),'dot');
  for (const item of ['frag_grenade','smoke_grenade','stun_grenade'])
    assert.equal(reticleType(item),'grenade');
  for (const item of ['c4','defuse']) assert.equal(reticleType(item),'none');
});

test('The HUD projects shot offsets directly and handles a missing gun preview',()=>{
  assert.equal(crosshairGap(.0055,74,1080),8);
  assert.equal(crosshairGap(.034375,74,1080),28.5);
  // tan(.25) would overstate the projected offset at this resolution.
  assert.equal(crosshairGap(.25,90,400),54);
  assert.equal(crosshairGap(.85,74,1080),70);
  assert.equal(crosshairGap(0,74,1080),4);
  assert.equal(crosshairGap(null,74,1080,true),8);
  assert.equal(crosshairGap(null,60,480),8);
  assert.equal(crosshairGap(0,74,1080,true),14);
});

test('Previewing spread is read-only across a firing sequence, a stance change and a switch',()=>{
  const gun=CP_WEAPON_DATA.guns.kz_47;
  const history=rules.createAccuracy(gun);
  const actor={weapon:gun.id,ammo:{[gun.id]:{}},accuracy:{[gun.id]:history},onGround:true};
  const preview=()=>actorCrosshairSpread(actor,1.2);
  const start=preview();
  for(let i=0;i<12;i++) rules.prepareAccuracy(gun,actor,history,i*.1);
  const before=structuredClone(history);
  assert.ok(preview()>start);
  assert.equal(preview(),rules.prepareAccuracy(gun,actor,{...history},1.2));
  actor.onGround=false;
  assert.equal(preview(),rules.prepareAccuracy(gun,actor,{...history},1.2));
  assert.deepEqual(history,before);
  actor.weapon='combat_knife';
  assert.equal(preview(),null);
});

test('Low-ammo warnings use the actual belt or magazine, down to the final shell',()=>{
  for (const [size,count] of [[5,1],[7,1],[12,2],[20,4],[30,6],[100,20]]) {
    assert.equal(lowAmmoLimit(size),count);
  }
});
