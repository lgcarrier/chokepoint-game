import assert from 'node:assert/strict';
import test from 'node:test';
import { Vector3 } from '../vendor/three/three.module.min.js';
import { CPWeaponRules, installCPCombat, typedArmor } from '../engine/combat/firearms.js';
import { MATCH_ROUND_CONFIG } from '../engine/rules/config.js';
import { createFrimasSimulation } from '../engine/simulation/frimas.js';
import { createFrimasWorld } from '../engine/simulation/frimas-world.js';
import { resolveRoundDamage } from '../engine/simulation/round.js';

const map = createFrimasWorld().map;
const teamSizes = {OPS:1, MRC:1};
function soloMatch(settings = {}) {
  const match = CZ.createMatch({map, teamSizes, mode:'defusal',
    config:{...MATCH_ROUND_CONFIG, botBuy:false, ...settings}, hooks:{botControl:() => ({})}});
  match.state.phase = 'live';
  return match;
}
function close(actual, expected) {
  assert.ok(Math.abs(actual - expected) < 1e-8, `${actual} vs ${expected}`);
}

test('Blast damage stays continuous when the last vest point is spent', () => {
  for (const type of ['frag_grenade','c4','explosion']) {
    for (const [armor, hp, left] of [
      [0,80,0], [1,78,0], [19,42,0], [19.75,40.5,0], [20,40,0], [21,40,1], [100,40,80],
    ]) {
      const hit = typedArmor(80, armor, .5, 'generic', false, type);
      assert.deepEqual(hit, {healthDamage:hp, armorLeft:left, armorDamage:armor-left}, type);
    }
  }
});

test('Practice frags and C4 spend the last armor the same way for the player and a target', () => {
  const noop = () => {};
  const player = {alive:true, armor:100, helmet:true, damage(n) { this.loss = n; }};
  const target = {damage(n) { this.loss = n; }};
  const combat = installCPCombat({
    cp:{equipWeapon:noop, diagnostics:{}}, weapon:{profile:CZ.weaponProfile('volk_9x19')},
    combat:{playerShot:noop,enemyShot:noop,reset:noop}, player,
  });
  // Multiple hits leave 19 points before the final blast.
  for (const [type,raw,loss,left] of [
    ['c4',324,162,19], ['frag_grenade',80,42,0], ['c4',80,80,0],
  ]) {
    combat.damagePlayer(raw,null,{type});
    combat.damageEnemy(target,raw,null,null,'generic',{type});
    assert.deepEqual([player.loss,player.armor,player.helmet],[loss,left,left>0]);
    assert.deepEqual([target.loss,target.cpArmor,target.cpHelmet],[loss,left,left>0]);
  }
});

test('Practice shots use the crouched silhouette and bypass armor on leg hits', () => {
  const noop = () => {};
  const player = {alive:true, pos:new Vector3(), crouching:true, armor:100, helmet:true,
    damage(n) { this.loss = n; }};
  const host = {cp:{equipWeapon:noop,diagnostics:{}}, weapon:{profile:CZ.weaponProfile('volk_9x19')},
    combat:{playerShot:noop,enemyShot:noop,reset:noop}, physics:{raycast:()=>null}, player};
  installCPCombat(host);
  const shoot = y => host.combat.enemyShot(new Vector3(0,y,-5),new Vector3(0,0,1),{damage:10});
  assert.equal(shoot(1.27),false);
  assert.equal(shoot(.25),true);
  assert.equal(player.armor,100);
  close(player.loss,10 * .75 * .98 ** ((5-.23)/12.7));
  assert.equal(shoot(1.10),true);
  close(player.loss,10 * 4 * .775 * .98 ** ((5-.18)/12.7));
});

test('Surviving a frag with no armor removes the helmet even after buying a new vest', () => {
  const match = soloMatch();
  for (const target of match.state.players) {
    Object.assign(target, {armor:19, helmet:true});
    assert.ok(resolveRoundDamage(match, target, 80, null, {type:'frag_grenade', hitgroup:'generic'}));
    assert.deepEqual([target.health, target.armor, target.helmet], [58,0,false]);
    assert.ok(match.buy(target.id, 'ballistic_vest'));
    assert.deepEqual([target.armor, target.helmet], [100,false]);
    resolveRoundDamage(match, target, 10, null, {type:'bullet', hitgroup:'head'});
    assert.deepEqual([target.health, target.armor], [18,100]);
  }
});

test('The hit breaking a helmet retains helmet feedback, then head protection ends', () => {
  const match = soloMatch();
  for (const target of match.state.players) {
    Object.assign(target, {armor:10, helmet:true});
    const headshot = () => resolveRoundDamage(match, target, 10, null, {type:'bullet', hitgroup:'head'});
    headshot();
    assert.deepEqual([target.health, target.armor, target.helmet], [80,0,false]);
    assert.equal(match.state.events.at(-1).helmetHit, true);
    headshot();
    assert.equal(target.health, 40);
    assert.equal(match.state.events.at(-1).helmetHit, false);
  }
});

test('Players and bots pay the quoted upgrade or repair price and cannot buy duplicate armor', () => {
  const match = soloMatch({mp_startmoney:5000});
  for (const p of match.state.players) {
    const helmetPrice = () => match.buyItems(p.id).find(item => item.id === 'vest_helmet').price;
    assert.equal(helmetPrice(), 1000);
    assert.ok(match.buy(p.id, 'ballistic_vest'));
    assert.equal(match.buy(p.id, 'ballistic_vest'), false);
    assert.equal(helmetPrice(), 350);
    assert.ok(match.buy(p.id, 'vest_helmet'));
    assert.equal(match.buy(p.id, 'vest_helmet'), false);
    assert.equal(p.money, 4000);
    resolveRoundDamage(match, p, 40, null, {type:'frag_grenade'});
    assert.equal(helmetPrice(), 650);
    assert.ok(match.buy(p.id, 'vest_helmet'));
    assert.deepEqual([p.money,p.armor,p.helmet], [3350,100,true]);
  }
});

test('A tactical bot can budget exactly $350 for a final-round helmet upgrade', () => {
  for (const money of [349,350]) {
    const match = soloMatch({botMode:'tactical', mp_maxrounds:1});
    const bot = match.getPlayer('MRC-0');
    Object.assign(bot, {armor:100, helmet:false, money});
    match.botEconomy.buyRound();
    assert.equal(bot.helmet, money === 350);
    if (bot.helmet) assert.equal(bot.money, 0);
  }
});

test('Rules-only fire respects each pistol’s armor ratio and the struck body zone', () => {
  const match = soloMatch();
  const [human, bot] = match.state.players;
  human.position = {x:0,y:0,z:0};
  bot.position = {x:5,y:0,z:0};
  for (const [shooter, target] of [[human,bot], [bot,human]]) {
    const gun = CZ.weaponProfile(shooter.weapon);
    const raw = CPWeaponRules.damageAtDistance(gun,5) * 1.25;
    target.armor = 100;
    assert.ok(match.fire(shooter.id, target.id, {bot:!shooter.human,
      hits:[{targetId:target.id, hitgroup:'stomach'}]}));
    close(target.health, 100 - raw * gun.armorRatio);
    close(target.armor, 100 - raw * (1 - gun.armorRatio) / 2);
  }
});

for (const solo of [true,false]) {
  test(`Planted C4 uses the same blast protection on both teams in ${solo ? 'solo' : 'Frimas'}`, () => {
    const game = solo ? soloMatch() : createFrimasSimulation({teamSizes, humans:['OPS-0']});
    const {state} = game;
    state.phase = 'planted';
    const bomb = {x:55.5,y:5.5,z:39};
    Object.assign(state.objective, {carrier:null, planted:true, fuse:.001, position:bomb, site:'A'});
    for (const p of state.players) {
      Object.assign(p, {armor:p.human ? 20 : 100, helmet:true, position:{x:p.human ? 53 : 58,y:5.5,z:54}});
    }
    if (solo) game.tick(1/60);
    else game.step();
    assert.equal(state.reason, 'bomb exploded');
    const hits = state.events.filter(e => e.type === 'damage' && e.cause === 'c4');
    assert.equal(hits.length, 2);
    for (const p of state.players) {
      const hit = hits.find(e => e.player === p.id);
      assert.equal(hit.attacker, null);
      assert.ok(hit.armorHit && !hit.helmetHit);
      // A bot can move before detonation, so use its actual position at impact.
      const raw = 500 * (1 - CZ.distance(hit.position,bomb) / 20);
      close(p.health, 100 - (p.human ? raw - 40 : raw / 2));
      close(p.armor, p.human ? 0 : 100 - raw / 4);
      assert.equal(p.helmet, !p.human);
    }
  });
}
