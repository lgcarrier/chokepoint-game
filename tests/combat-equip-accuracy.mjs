import assert from 'node:assert/strict';
import test from 'node:test';
import { actorCrosshairSpread, CPWeaponRules } from '../engine/combat/firearms.js';
import { MATCH_ROUND_CONFIG } from '../engine/rules/config.js';
import { createFrimasSimulation } from '../engine/simulation/frimas.js';

function match() {
  const pos = z => ({x:0,y:0,z});
  const zone = z => ({min:{x:-1,y:-1,z:z-1},max:{x:1,y:1,z:z+1}});
  const map = {spawns:{OPS:[pos(0)],MRC:[pos(10)]},buyZones:{OPS:[zone(0)],MRC:[zone(10)]},
    sites:{A:zone(5)}};
  const config = {...MATCH_ROUND_CONFIG, mp_startmoney:16000, botBuy:false};
  return CZ.createMatch({config,map,playerTeam:'spectator',humanSeats:new Set(['OPS-0']),
    teamSizes:{OPS:1,MRC:1}});
}

function openingSpread(p) {
  return actorCrosshairSpread({...p,accuracy:null},1);
}

function fireRapidly(p) {
  const gun = CZ.weaponProfile(p.weapon);
  const state = CPWeaponRules.createAccuracy(gun);
  (p.accuracy ??= {})[p.weapon] = state;
  for (let i=0; i<5; i++) CPWeaponRules.prepareAccuracy(gun,p,state,i*gun.cycleTime);
  const hot = actorCrosshairSpread(p,1);
  assert.ok(hot > openingSpread(p));
  return hot;
}

test('Dropping, recovering and rebuying a weapon restore draw accuracy for humans and bots', () => {
  const game = match();
  for (const p of game.state.players) {
    const sidearm = p.weapon;
    fireRapidly(p);
    assert.ok(game.buy(p.id,'rh_sub5'));
    const hot = fireRapidly(p);
    assert.ok(game.selectWeapon(p.id,p.weapon));
    assert.ok(game.buy(p.id,'primammo'));
    assert.equal(actorCrosshairSpread(p,1),hot);

    assert.ok(game.drop(p.id,{weaponOnly:true}));
    assert.equal(p.weapon,sidearm);
    assert.equal(actorCrosshairSpread(p,1),openingSpread(p));
    assert.ok(game.pickup(p.id));
    assert.equal(p.weapon,'rh_sub5');
    assert.equal(actorCrosshairSpread(p,1),openingSpread(p));

    fireRapidly(p);
    assert.ok(game.drop(p.id,{weaponOnly:true}));
    assert.ok(game.buy(p.id,'rh_sub5'));
    assert.equal(actorCrosshairSpread(p,1),openingSpread(p));
  }
});

test('A refund resets spread only when it equips the returned gun', () => {
  const game = match(), p = game.getPlayer('OPS-0');
  assert.ok(game.buy(p.id,'rh_sub5'));
  fireRapidly(p);
  assert.ok(game.buy(p.id,'arden_r90'));
  assert.ok(game.refund(p.id,'arden_r90'));
  assert.equal(p.weapon,'rh_sub5');
  assert.equal(actorCrosshairSpread(p,1),openingSpread(p));

  assert.ok(game.buy(p.id,'arden_r90'));
  assert.ok(game.selectWeapon(p.id,'rh_45_covert'));
  const hot = fireRapidly(p);
  assert.ok(game.refund(p.id,'arden_r90'));
  assert.equal(p.weapon,'rh_45_covert');
  assert.equal(actorCrosshairSpread(p,1),hot);
});

test('A Frimas controller handoff preserves the active weapon’s shot history', () => {
  const game = createFrimasSimulation({seed:18,humans:['OPS-0','MRC-0'],teamSizes:{OPS:1,MRC:1}});
  while (game.state.phase === 'freeze') game.step();
  const p = game.state.players.find(actor => actor.id === 'OPS-0');
  const preview = () => actorCrosshairSpread(p,game.state.elapsed);
  const opening = preview();
  for (let i=0; i<=10; i++) game.step({[p.id]:{fire:i===0 || i===10}});
  const hot = preview();
  assert.ok(hot > opening);
  for (const kind of ['bot','human']) {
    assert.ok(game.setController(p.id,kind));
    assert.equal(preview(),hot);
  }
});
