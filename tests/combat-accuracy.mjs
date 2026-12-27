import assert from 'node:assert/strict';
import test from 'node:test';
import { CP_WEAPON_DATA } from '../engine/combat/arsenal.js';
import { CPWeaponRules as rules, installCPFireModes } from '../engine/combat/firearms.js';

const { guns } = CP_WEAPON_DATA;
const standing = {onGround:true, speed:0};
const close = (actual, expected, label='spread') =>
  assert.ok(Math.abs(actual-expected) < 1e-12, `${label}: ${actual} vs ${expected}`);

function fire(profile, count) {
  const state = rules.createAccuracy(profile);
  const spreads = [];
  for (let i=0; i<count; i++) {
    const time = i*profile.cycleTime;
    if (i && profile.trigger==='semi') rules.recoverAccuracy(state, profile, time-.01, false);
    rules.recoverAccuracy(state, profile, time, true);
    spreads.push(rules.prepareAccuracy(profile, standing, state, time));
  }
  return {state, spreads};
}

test('Every automatic recovers its opening spread on the first shot after release', () => {
  const automatics = Object.values(guns).filter(p => ['SMG','Rifle','Machine gun'].includes(p.category));
  assert.equal(automatics.length,12);
  for (const gun of automatics) {
    const {state, spreads} = fire(gun, 20);
    const released = state.lastShot+.01;
    assert.ok(spreads.at(-1)>spreads[0],gun.id);
    rules.recoverAccuracy(state,gun,released,false);
    assert.equal(state.shots,15);
    close(rules.previewSpread(gun,standing,state,released+.399),spreads.at(-1),gun.id);
    const original = {...state};
    close(rules.previewSpread(gun,standing,state,released+.715),spreads[0],gun.id);
    assert.deepEqual(state,original);
    rules.recoverAccuracy(state,gun,released+.715,true);
    assert.equal(state.shots,0);
    close(state.accuracy,rules.createAccuracy(gun).accuracy,gun.id);
    close(rules.prepareAccuracy(gun,standing,state,released+.715),spreads[0],gun.id);
    assert.equal(state.shots,1);
    close(rules.previewSpread(gun,standing,state,released+1),spreads[1],gun.id);
  }
});

test('Automatic recovery catches up at 400 ms then every 22.5 ms, including on the press frame', () => {
  const gun = guns.kestrel_m4;
  for (const fps of [20,30,60,144,240,1]) {
    const {state} = fire(gun,9);
    rules.recoverAccuracy(state,gun,1,false);
    // A single late frame and a dense sequence of updates must agree.
    for (let frame=1; frame/fps<.5125; frame++) rules.recoverAccuracy(state,gun,1+frame/fps,false);
    const before = {...state};
    const expected = .02*(.3+27/220);
    close(rules.previewSpread(gun,standing,state,1.5125),expected);
    assert.deepEqual(state,before);
    rules.recoverAccuracy(state,gun,1.5125,true);
    assert.equal(state.shots,3);
    close(rules.prepareAccuracy(gun,standing,state,1.5125),expected);
    // A long frame with the trigger still down never counts as a release.
    rules.recoverAccuracy(state,gun,6,true);
    close(rules.prepareAccuracy(gun,standing,state,6),.02*(.3+64/220));
  }
});

test('Both a full recovery and a reload restore the opening spread', () => {
  for (const [gun,fresh,hot] of [
    [guns.kestrel_m4,.004,.02],
    [guns.kz_47,.0055,.034375],
    [guns.m10_micro,.0045,.0495],
    [guns.rafale_556,.014,.03],
    [guns.bauer_a77,.004,.02],
  ]) {
    const {state} = fire(gun,12);
    const release = state.lastShot+.01;
    rules.recoverAccuracy(state,gun,release,false);
    close(rules.previewSpread(gun,standing,state,release+.399),hot,gun.id);
    close(rules.previewSpread(gun,standing,state,release+1),fresh,gun.id);
    const reset = rules.reloadedAccuracy(gun,state);
    rules.recoverAccuracy(reset,gun,release,false);
    close(rules.previewSpread(gun,standing,reset,release+1),fresh,gun.id);
  }
});

test('Every SMG has airborne spread on draw, after a pause and after a reload', () => {
  const airborne = {onGround:false, speed:5, crouching:true};
  for (const [gun,ground,air] of [
    [guns.m10_micro,.0045,.05625], [guns.bauer_s9,.006,.05],
    [guns.rh_sub5,0,.04], [guns.rh_u45,0,.048], [guns.arden_r90,.009,.06],
  ]) {
    const {state} = fire(gun,6);
    rules.recoverAccuracy(state,gun,1,false);
    for (const history of [rules.createAccuracy(gun),rules.reloadedAccuracy(gun,state),state]) {
      close(rules.previewSpread(gun,standing,history,2),ground,gun.id);
      close(rules.previewSpread(gun,{onGround:false},history,2),air,gun.id);
      close(rules.prepareAccuracy(gun,airborne,history,2),air,gun.id);
      assert.ok(rules.previewSpread(gun,airborne,history,2+gun.cycleTime)>air,gun.id);
    }
  }
});

test('Solo reload previews and actual shots agree for every stance, including Rafale burst', () => {
  for (const [gun,burst,ground,air] of [
    [guns.m10_micro,false,.0045,.05625], [guns.bauer_a77,false,.004,.115],
    [guns.rafale_556,false,.014,.10], [guns.rafale_556,true,.004,.09],
    [guns.rh_sub5,false,0,.04], [guns.rh_u45,false,0,.048],
  ]) {
    const weapon = {profile:gun, ammo:gun.magSize};
    const player = {...standing,alive:true};
    const modes = installCPFireModes({weapon,player,input:{fire:true},game:{state:'playing'},
      events:{on(){},emit(){}},weaponRandom:()=>.5});
    if (burst) assert.ok(modes.extra());
    for (const stance of [standing, {onGround:true,crouching:true,speed:0},
      {onGround:true,crouching:false,speed:gun.moveSpeed}, {onGround:false,speed:gun.moveSpeed}]) {
      Object.assign(player,stance);
      const expected = !stance.onGround ? air : stance.speed ? rules.previewSpread(gun,player,
        rules.createAccuracy(gun),0,{burst}) : ground;
      modes.prepareShot();
      modes.fired();
      modes.reloading();
      modes.update(gun.reloadTime);
      close(weapon.spread,expected,gun.id);
      modes.prepareShot();
      close(weapon.spread,expected,gun.id);
    }
  }
});

test('Pistols preserve rapid taps and grant recovery before the next shot', () => {
  for (const gun of Object.values(guns).filter(p=>p.category==='Pistol')) {
    const {state, spreads} = fire(gun,6);
    close(spreads[1],spreads[0],gun.id);
    assert.ok(spreads[2]>spreads[1],gun.id);
    rules.recoverAccuracy(state,gun,state.lastShot+.01,false);
    const before = {...state};
    close(rules.previewSpread(gun,standing,state,state.lastShot+2),spreads[0],gun.id);
    assert.deepEqual(state,before);
    // Shield companions fire before their recovery tick.
    close(rules.prepareAccuracy(gun,standing,state,state.lastShot+2),spreads[0],gun.id);
  }
});

test('Pistol recovery uses the elapsed interval only once and keeps the rapid-fire penalty', () => {
  const gun = guns.volk_9x19;
  for (const fps of [1,30,60,144]) {
    const {state,spreads} = fire(gun,3);
    close(spreads[2],.0148125);
    const before = state.accuracy;
    const start = state.lastShot;
    for (let frame=0; frame/fps<.4; frame++) rules.recoverAccuracy(state,gun,start+frame/fps,false);
    const recovered = before+(.4-.325)*.275;
    rules.recoverAccuracy(state,gun,start+.4,true);
    close(state.accuracy,recovered);
    close(rules.prepareAccuracy(gun,standing,state,start+.4),.1*(1-recovered));
    close(state.accuracy,recovered);
  }
});

test('Kron 550 and R&H 308 use the current shot interval and retain their own stance and scope factors', () => {
  for (const [gun,first,rapid] of [[guns.kron_550_dmr,.001,.013125],[guns.rh_308_auto,.0011,.020625]]) {
    const state = rules.createAccuracy(gun);
    const scoped = {scope:1};
    close(rules.prepareAccuracy(gun,standing,state,0,scoped),first);
    close(rules.prepareAccuracy(gun,standing,state,gun.cycleTime,scoped),rapid);
    const before = {...state};
    close(rules.previewSpread(gun,standing,state,3,scoped),first);
    assert.deepEqual(state,before);
    close(rules.prepareAccuracy(gun,standing,rules.reloadedAccuracy(gun,state),3,scoped),first);
  }
  const gun = guns.kron_550_dmr;
  const state = rules.createAccuracy(gun);
  close(state.accuracy,.98);
  close(rules.previewSpread(gun,standing,state,0),.026);
  close(rules.previewSpread(gun,{crouching:true},state,0,{scope:2}),.0008);
  close(rules.previewSpread(gun,{speed:1},state,0,{scope:1}),.15);
  close(rules.previewSpread(gun,{onGround:false},state,0,{scope:1}),.009);
});

test('Auto sniper hip fire adds 25 cm per axis at 10 m, independent of stance and recovery', () => {
  for (const gun of [guns.rh_308_auto,guns.kron_550_dmr]) {
    for (const stance of [standing,{crouching:true},{speed:gun.moveSpeed},{onGround:false,speed:4}]) {
      const state = rules.createAccuracy(gun);
      for (const time of [0,gun.cycleTime,3]) {
        const scoped = rules.previewSpread(gun,stance,state,time,{scope:1});
        close(rules.previewSpread(gun,stance,state,time,{scope:2}),scoped,gun.id);
        close(rules.previewSpread(gun,stance,state,time),scoped+.025,gun.id);
        close(rules.prepareAccuracy(gun,stance,state,time),scoped+.025,gun.id);
      }
    }
  }
});

test('Solo HUD previews and the next actual shot agree across a queued Rafale burst', () => {
  const weapon = {profile:guns.rafale_556, ammo:25};
  const input = {fire:true};
  const modes = installCPFireModes({weapon,input,player:{...standing,alive:true},
    game:{state:'playing'},events:{on(){},emit(){}},weaponRandom:()=>.5});
  assert.ok(modes.extra());
  modes.update(0);
  const initial = weapon.spread;
  modes.prepareShot();
  modes.fired();
  input.fire = false;
  modes.update(.15);
  assert.equal(modes.state().accuracy.releaseAt,null);
  modes.flushBurst();
  modes.update(.01);
  assert.ok(weapon.spread>initial);
  modes.update(.4);
  close(weapon.spread,initial);
  input.fire = true;
  modes.update(.01);
  modes.prepareShot();
  close(weapon.spread,initial);
});
