import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from '../vendor/three/three.module.min.js';
import '../match-rules.js';
import '../engine/rules/simulation.js';
import '../engine/rules/buy.js';
import '../engine/rules/demolition.js';
import { MATCH_ROUND_CONFIG } from '../engine/rules/config.js';
import { CP_WEAPON_DATA } from '../engine/combat/arsenal.js';
import { actorCrosshairSpread } from '../engine/combat/firearms.js';
import { createFrimasWorld } from '../engine/simulation/frimas-world.js';
import { FlashbangExposure } from '../engine/simulation/flashbang.js';
import { flashTarget } from '../engine/simulation/equipment.js';
import { createBoxPhysics } from '../engine/simulation/collision.js';
import { addTrianglePhysics } from '../engine/physics.js';
import { actorEyeHeight, createRoundBots } from '../engine/simulation/round-bots.js';
import { createHumanCombat } from '../engine/simulation/human-combat.js';
import { roundConfig } from '../engine/simulation/round.js';
import { soloEquipmentFixture } from './fixtures/solo-equipment.js';

const {map, physics:world} = createFrimasWorld();
const guns = CP_WEAPON_DATA.guns, knife = 'combat_knife', dt = 1 / 60;
const forward = {x:0,y:0,z:1};

// Freeze the other combatants. Both controllers see the same body volumes
// on a clear lane, with the impact point measured from a fixed eye height.
function duel(bot, distance = .7, height = 1.22) {
  const eyeHeight = () => height;
  const physics = {...world, raycast:() => null};
  const equipment = {enemyBlinded:() => false, occludes:() => false};
  const impacts = [];
  const eventsHost = {emit(type,event) { if (type === 'impact') impacts.push(event); }};
  const bots = createRoundBots({THREE:{Vector3}, physics, cpEquipment:equipment, events:eventsHost},
    {map, tactical:true, eyeHeight, blinded:() => false});
  const config = roundConfig(MATCH_ROUND_CONFIG, {mode:'defusal', tactical:true,
    settings:CZMatchRules.settings('defusal','chokepoint'), firearms:Object.keys(guns)});
  const {resolveBotShot, weaponDamage} = bots.hooks;
  const match = CZ.createMatch({config, map, mode:'defusal', playerTeam:'spectator',
    teamSizes:{OPS:1,MRC:1}, humanSeats:new Set(['OPS-0','MRC-0']), seed:18,
    hooks:{resolveBotShot, weaponDamage, botControl:() => ({})}});
  bots.installBrain(match,18);
  const {state} = match, attacker = match.getPlayer('OPS-0'), victim = match.getPlayer('MRC-0');
  state.phase = 'live';
  match.random = () => .5;
  const radius = height >= 1.48 ? .18 : height >= 1.02 ? .29 : height >= .72 ? .25 : .23;
  Object.assign(attacker, {human:!bot, position:{x:0,y:0,z:0},yaw:0,pitch:0,onGround:true,weapon:knife,inventory:[knife]});
  Object.assign(victim, {position:{x:0,y:0,z:distance+radius},yaw:Math.PI,armor:0,helmet:false});
  bots.hitVolumes.reset();
  const human = createHumanCombat({match, physics, bots, eyeHeight, equipment, onImpact:event => impacts.push(event)});
  const attack = (stab = false) => bot
    ? match.fire(attacker.id, victim.id, {bot:true, secondaryKnife:stab, direction:forward})
    : human.update(attacker, {fire:!stab,secondary:stab}, dt);
  function advance(frames) {
    for (let i=0; i<frames; ++i) match.tick(dt);
  }
  const events = type => state.events.filter(event => event.type === type);
  return {match, bots, human, physics, equipment, attacker, victim, attack, advance, events, impacts};
}

function recover({match, attacker, victim}, weapon, mode) {
  const position = victim.position;
  Object.assign(victim, {weapon, inventory:[knife,weapon], position:{...attacker.position}});
  victim.ammo[weapon] = {ammo:guns[weapon].magSize, reserve:0, ...mode};
  assert.ok(match.drop(victim.id, {weaponOnly:true}));
  assert.ok(match.pickup(attacker.id, match.state.drops[0]));
  victim.position = position;
}

for (const bot of [false, true]) {
  const who = bot ? 'Bot' : 'Human';

  test(who + ' knife measures reach to the body surface and stops at walls', () => {
    for (const [stab, reach] of [[false, 1.2192], [true, .8128]]) {
      const inside = duel(bot, reach - .001);
      assert.ok(inside.attack(stab));
      assert.equal(inside.victim.health, stab ? 35 : 80);
      assert.equal(inside.attacker.cooldown, stab ? 1.1 : .4);
      const outside = duel(bot, reach + .001);
      assert.ok(outside.attack(stab));
      assert.equal(outside.victim.health, 100);
      assert.equal(outside.attacker.cooldown, stab ? 1 : .35);
      assert.equal(outside.events('shot')[0].contact, 'miss');
      if (bot) {
        for (const d of [inside, outside]) {
          const point = {...d.victim.position, y:1.22};
          assert.equal(d.bots.botCombat.canFire(d.attacker, d.victim, point, stab), d === inside);
        }
      }
    }
    const wall = duel(bot);
    wall.physics.raycast = () => ({dist:.25, surface:'wood'});
    assert.ok(wall.attack());
    assert.equal(wall.events('shot')[0].contact, 'world');
    assert.equal(wall.victim.health, 100);
    assert.equal(wall.attacker.cooldown, .35);
  });

  test(who + ' knife applies opening and repeat damage and resets for the next round', () => {
    const {match, attacker, attack, advance, events} = duel(bot);
    assert.ok(attack());
    advance(23);
    assert.equal(attack(), false);
    advance(1);
    assert.ok(attack());
    advance(48); // Exactly 0.8 s still counts as a repeat.
    assert.ok(attack());
    advance(49);
    assert.ok(attack());
    assert.deepEqual(events('damage').map(e => e.amount), [20,15,15,20]);
    match.startRound();
    assert.equal(attacker.cooldown, 0);
    assert.equal(attacker.lastSlash, undefined);
  });

  test(who + ' knife treats all body contacts alike and applies vest and helmet protection', () => {
    for (const height of [.4, .9, 1.22, 1.6]) {
      const {victim, attack, events} = duel(bot, .5, height);
      if (height===.4) victim.position.x=.15; // Aim through a shin, clear of the leg gap.
      Object.assign(victim, {armor:100, helmet:true});
      assert.ok(attack());
      const head = height > 1.48;
      assert.equal(victim.health, head ? 32 : 83);
      assert.equal(victim.armor, head ? 94 : 98.5);
      assert.equal(events('damage')[0].hitgroup, head ? 'head' : 'chest');
    }
  });

  test(who + ' stab uses horizontal attack direction and triples damage from behind', () => {
    const {attacker, victim, attack, events} = duel(bot);
    victim.yaw = 0;
    if (bot) attacker.yaw = Math.PI; // The resolved ray, not the previous facing, determines the hit.
    assert.ok(attack(true));
    assert.equal(events('damage')[0].amount, 195);
    assert.equal(events('death')[0].backstab, true);
    assert.equal(events('shot')[0].secondaryKnife, true);
  });

  test(who + ' recovers a suppressed gun with its actual damage, falloff and sound flag', () => {
    for (const [weapon, damage, modifier] of [['rh_45_covert',30,.79], ['kestrel_m4',33,.95]]) {
      const d = duel(bot, 25);
      recover(d, weapon, {silenced:true});
      assert.ok(d.attack());
      const [shot] = d.events('shot');
      assert.equal(shot.silenced, true);
      assert.equal(shot.distance, 25);
      assert.ok(Math.abs(d.events('damage')[0].amount - damage * modifier ** (25 / 12.7)) < 1e-8);
      assert.equal(d.attacker.ammo[weapon].ammo, guns[weapon].magSize - 1);
    }
  });
}

test('A bot uses normal fire and spread on a recovered burst weapon and preserves the selector', () => {
  for (const [weapon, spread] of [['volk_9x19', .01], ['rafale_556', .014]]) {
    const d = duel(true, 5);
    recover(d, weapon, {burst:true});
    const trace = d.match.hooks.resolveBotShot;
    d.match.hooks.resolveBotShot = (p, shot) => {
      assert.ok(Math.abs(shot.spread - spread) < 1e-8);
      assert.equal(shot.profile.damage, guns[weapon].damage);
      return trace(p, shot);
    };
    assert.ok(d.attack());
    assert.equal(d.attacker.cooldown, guns[weapon].cycleTime);
    assert.ok(d.match.drop(d.attacker.id, {weaponOnly:true}));
    assert.equal(d.match.state.drops[0].ammo.burst, true);
  }
});

test('Solo melee keeps recovery through reselect and clears it on reset', async t => {
  const {G, equipment, step, log} = soloEquipmentFixture(t);
  const attacks = [];
  G.enemies.raycast = () => ({enemy:{yaw:Math.PI}, part:'body'});
  G.cpCombat = {damageEnemy(_, damage, point, direction, group, info) {
    attacks.push([damage, group, info.armorRatio]);
  }};
  await equipment.select(knife);
  step(9);
  assert.ok(equipment.secondary());
  assert.equal(log(knife)[0].data.backstab, true);
  await equipment.select(knife);
  step(65);
  assert.equal(equipment.primary(), false);
  step();
  assert.ok(equipment.primary());
  step(24);
  assert.ok(equipment.primary());
  equipment.reset();
  await equipment.select(knife);
  step(9);
  assert.ok(equipment.primary());
  assert.deepEqual(attacks, [195,20,15,20].map(damage => [damage,'chest',.85]));
});

function wall(d, thickness, height=3) {
  const box = createBoxPhysics({bounds:[-4,4,-4,20],min:[-4,0,-4],max:[4,4,20]});
  box.addBox([-2,0,4],[2,height,4+thickness],{surface:'wood'});
  d.physics.raycast = box.raycast;
}

test('A shared wall face cannot expose a shoulder behind a second solid', () => {
  for (const bot of [false,true]) {
    for (const gap of [null,0,1e-13,-1e-13]) {
      const d = duel(bot,10,1.36);
      recover(d,'kestrel_m4',{});
      d.victim.position.x=.28;
      const physics = addTrianglePhysics(createBoxPhysics({bounds:[-4,4,-4,20],min:[-4,0,-4],max:[4,4,20]}));
      function face(z,entry) {
        physics.addTriangles([-2,0,z, 2,0,z, 0,4,z],entry ? [0,2,1] : [0,1,2],'wood');
      }
      face(4,true);
      face(4.1,false);
      if (gap!=null) face(4.1+gap,true);
      d.physics.raycast=physics.raycast;
      assert.ok(d.attack());
      const damage=d.events('damage');
      if (gap==null) assert.equal(damage[0]?.hitgroup,'chest');
      else assert.equal(damage.length,0);
    }
  }
});

test('A fired pellet can penetrate thin cover without making the target visible to a bot', () => {
  for (const thickness of [.1, 2]) {
    for (const bot of [false,true]) {
      const d = duel(bot,10);
      recover(d,'kestrel_m4',{});
      d.victim.health = 1;
      wall(d,thickness);
      assert.equal(d.bots.botCombat.canFire(d.attacker,d.victim),false);
      assert.equal(d.impacts.length,0, 'a sight probe must be silent');
      assert.ok(d.attack());
      assert.equal(d.impacts.length,1);
      assert.equal(d.impacts[0].surface,'wood');
      const [shot] = d.events('shot');
      if (thickness === 2) {
        assert.equal(d.victim.health,1);
        assert.equal(shot.distance,4);
      } else {
        assert.ok(Math.abs(shot.distance - 10) < .002);
        const g = guns.kestrel_m4;
        const expected = g.damage * g.rangeModifier ** (shot.distance / 12.7) * .6;
        assert.ok(Math.abs(d.events('damage')[0].amount - expected) < 1e-8);
        assert.equal(d.events('death')[0].wallbang,true);
      }
    }
  }
});

test('Standing and crouched operators share the same physical hit zones and firing heights', () => {
  const d = duel(true,10,1.68);
  const {attacker, victim, bots} = d;
  recover(d,'kestrel_m4',{});
  victim.health = 200;
  wall(d,2,1.5);
  assert.equal(actorEyeHeight(attacker),1.68);
  assert.equal(bots.botCombat.inspectRay(attacker,forward).origin.y,1.68);
  assert.ok(d.attack());
  assert.equal(d.events('damage')[0].hitgroup,'head');
  attacker.crouching = true;
  bots.hitVolumes.update(dt);
  assert.equal(attacker.hitboxScale,1.26 / CZ.standingHitHeight);
  bots.hitVolumes.update(.1);
  assert.ok(Math.abs(actorEyeHeight(attacker)-.762)<1e-9);
  const ray = (height,x=0) => bots.hitVolumes.raycast(new Vector3(x,height,-3),new Vector3(0,0,1),20,'observer');
  assert.equal(ray(.2),null); // Two visible gaps between the boots.
  for (const [height,part,x] of [[.2,'leg',.15],[.55,'stomach'],[.82,'chest'],[.913,'chest'],[1.10,'head'],[1.27,'head']]) {
    assert.equal(ray(height,x).actor,attacker);
    assert.equal(ray(height,x).part,part);
  }
  assert.equal(ray(1.29).actor,victim);
  assert.equal(ray(1.81).part,'head');
  assert.equal(ray(1.83),null);
});

test('Human and bot shots use the same damage factors at the centre and lateral edges', () => {
  for (const bot of [false,true]) {
    for (const [height,zone,factor,x=0,crouching=true,yaw=Math.PI] of [
      [1.10,'head',4],[.82,'chest',1],[.54,'stomach',1.25],[.28,'legs',.75,.17],
      [1.35,'chest',1,.27,false],[1.22,'chest',1,.32,false],
      [1.64,'head',4,-.26,false,Math.PI/2],[1.10,'head',4,-.26,true,Math.PI/2],
      [.72,'chest',1,.28],[.5,'chest',1,.31],[.34,'legs',.75,.28],
    ]) {
      const d = duel(bot,10,height);
      recover(d,'kestrel_m4',{});
      Object.assign(d.victim,{human:false,crouching,health:200,yaw});
      d.victim.position.x=x;
      d.bots.hitVolumes.update(dt);
      assert.ok(d.attack());
      const [damage] = d.events('damage'), [shot] = d.events('shot');
      assert.equal(damage.hitgroup,zone);
      const raw = 32 * .97 ** (shot.distance / 12.7);
      assert.ok(Math.abs(damage.amount - raw * factor) < 1e-8);
    }
  }
});

test('A crouched face or crown above cover is visible, and a covered head stays hidden', () => {
  const {attacker,victim,bots,match} = duel(false,10,1.68);
  victim.human = false;
  victim.crouching = true;
  bots.hitVolumes.update(dt);
  const visible = height => bots.hitVolumes.visiblePoint(attacker,victim,actorEyeHeight,
    (from,point)=>point.y>height);
  function visibleGroup(height) {
    const point=visible(height),eye=new Vector3(0,actorEyeHeight(attacker),0);
    const hit=bots.hitVolumes.raycast(eye,point.clone().sub(eye).normalize(),20,attacker.id);
    assert.equal(hit.actor,victim);
    return hit.part;
  }
  assert.equal(visibleGroup(0),'chest');
  assert.equal(visibleGroup(1),'head');
  assert.ok(visible(1.20).y > 1.20);
  assert.equal(visible(1.29),null);
  victim.crouching = false;
  Object.assign(match.state.objective,{actor:victim.id,action:'defuse',stance:null});
  bots.hitVolumes.update(dt);
  assert.equal(visibleGroup(1),'head');
  match.state.objective.stance = 'standing';
  bots.hitVolumes.update(dt);
  assert.equal(visibleGroup(1.40),'head');
});

test('A friendly or a raised shield still intercepts a bot shot after an exit', () => {
  for (const shield of [true,false]) {
    const d = duel(true,10);
    recover(d,'kestrel_m4',{});
    wall(d,.1);
    if (shield) d.equipment.blocksShot = () => ({point:new Vector3(0,1.22,9.8),dist:9.8,surface:'ballistic_shield'});
    else d.victim.team = d.attacker.team;
    assert.ok(d.attack());
    assert.equal(d.victim.health,100);
    if (shield) assert.equal(d.events('shot')[0].distance,9.8);
    assert.equal(d.bots.botCombat.diagnostics()[shield?'blockedBallisticShield':'blockedFriendly'],1);
    assert.deepEqual(d.impacts.map(h=>h.surface),shield?['wood','ballistic_shield']:['wood']);
  }
});

test('Human and bot shot rays match the observer preview after a pickup and a reload', () => {
  for (const bot of [false,true]) {
    for (const [id,onGround,burst,expected] of [
      ['rh_308_auto',true,false,.0261], ['rh_sub5',false,false,.04],
      ['rh_u45',false,false,.048], ['m10_micro',false,false,.05625],
      ['bauer_a77',true,false,.004], ['rafale_556',true,false,.014],
      // A bot keeps the owner's burst setting on the gun but fires in standard mode.
      ['rafale_556',true,true,bot ? .014 : .004], ['volk_9x19',true,true,bot ? .01 : .03],
    ]) {
      const d = duel(bot,10);
      recover(d,id,{burst});
      const {match,attacker} = d;
      d.victim.position.x = 4;
      const shot = () => {
        attacker.onGround = onGround;
        // Two .75 samples per axis give half the maximum offset.
        match.random = () => .75;
        const preview = actorCrosshairSpread(attacker,match.state.elapsed);
        assert.ok(Math.abs(preview-expected)<1e-10,id);
        assert.ok(d.attack(),id);
        const {x,y,z} = d.events('shot').at(-1).direction;
        assert.ok(Math.abs(-x/z-preview/2)<1e-10,id);
        assert.ok(Math.abs(y/z-preview/2)<1e-10,id);
        assert.equal(!!attacker.ammo[id].burst,burst);
      };
      shot();
      if (burst && !bot) continue; // The human still has two queued shots.
      attacker.ammo[id].reserve = 1;
      assert.ok(match.reload(attacker.id));
      for (let i = 0; i <= Math.ceil(guns[id].reloadTime/dt); ++i) {
        if (!bot) d.human.update(attacker,{},dt);
        d.advance(1);
      }
      assert.equal(attacker.reload,null);
      assert.equal(attacker.ammo[id].ammo,guns[id].magSize);
      shot();
    }
  }
});

test('Held automatic fire preserves the same sub-tick remainder for both controllers', () => {
  function shoot(bot) {
    const d = duel(bot,10);
    recover(d,'kestrel_m4',{});
    d.victim.position.x = 3;
    const shots = [];
    d.match.hooks.botControl = () => ({fire:true,enemyId:d.victim.id});
    d.match.hooks.botFire = (p,enemy,control,carry) =>
      d.match.fire(p.id,enemy.id,{bot:true,direction:forward,carry});
    for (let i=0;i<60;i++) {
      const before = d.attacker.ammo.kestrel_m4.ammo;
      if (!bot) d.attack();
      d.advance(1);
      if (d.attacker.ammo.kestrel_m4.ammo < before) shots.push(i);
    }
    return shots;
  }
  const human = shoot(false);
  assert.deepEqual(human,[0,6,11,16,21,27,32,37,42,48,53,58]);
  assert.deepEqual(shoot(true),human);
});

test('Solo bot cooldown and reload use active combat time, with a bounded catch-up', () => {
  const d = duel(true,10);
  recover(d,'kestrel_m4',{});
  assert.ok(d.attack());
  d.attacker.ammo.kestrel_m4.reserve = 1;
  assert.ok(d.match.reload(d.attacker.id));
  const duration = d.attacker.reload.duration;
  d.match.tick(.05,{},.1);
  assert.equal(d.attacker.cooldown,0);
  assert.equal(d.attacker.reload.remaining,duration-.1);
  d.match.tick(.05,{},1);
  assert.equal(d.attacker.reload.remaining,duration-.1-.25);
});

test('Flash exposure uses view pitch and recoil and keeps independent sight and scoring deadlines', () => {
  for (const human of [false,true]) {
    const actor = {human,punch:{x:-10,y:0}}, state = {elapsed:2};
    const eye = new Vector3(), position = new Vector3(0,5,Math.sqrt(75));
    const flash = clear => flashTarget({position,eye,yaw:0,pitch:Math.PI/9,clear,actor,enemy:actor,state});
    assert.equal(flash(()=>false),null);
    assert.equal(actor.blindedUntil,undefined);
    const peak = flash(()=>true);
    const envelope = FlashbangExposure.envelope();
    envelope.add(peak,2);
    assert.ok(Math.abs(peak.alpha - FlashbangExposure.curve(10,1).alpha)<1e-9);
    assert.ok(Math.abs(envelope.opacity(actor.visionBlockedUntil)-.5)<1e-9);
    assert.ok(Math.abs(envelope.opacity(actor.blindedUntil)-.08)<1e-9);
    const strong = actor.visionBlockedUntil, impaired = actor.blindedUntil;
    state.elapsed = strong - .01;
    FlashbangExposure.record(actor,state.elapsed,FlashbangExposure.curve(20,1));
    assert.equal(actor.visionBlockedUntil,strong);
    assert.ok(actor.blindedUntil > impaired);
  }
});

test('A faint flash still counts for kill credit without locking a bot out of combat', () => {
  for (const bot of [false,true]) {
    const d = duel(bot,5);
    recover(d,'rh_45_covert',{});
    d.victim.health = 1;
    FlashbangExposure.record(d.attacker,0,FlashbangExposure.curve(20,1));
    assert.ok(d.attack());
    assert.equal(d.events('death')[0].blind,true);
  }
  const d = duel(true,5);
  recover(d,'rh_45_covert',{});
  FlashbangExposure.record(d.attacker,0,FlashbangExposure.curve(10,1));
  assert.equal(d.attack(),false);
  d.match.state.elapsed = d.attacker.visionBlockedUntil;
  assert.ok(d.attack());
  d.match.startRound();
  assert.equal(d.attacker.visionBlockedUntil,0);
  assert.equal(d.attacker.blindedUntil,0);
});

test('All 24 standard guns resolve the same first shot, pellets, armor and recoil for both controllers', () => {
  function firstShot(bot,weapon) {
    const d = duel(bot,6);
    recover(d,weapon,{});
    // Let every pellet resolve, even for a point-blank shotgun blast.
    Object.assign(d.victim,{health:500,armor:100,helmet:true});
    assert.ok(d.attack(),weapon);
    const damage = d.events('damage').map(event=>event.amount);
    assert.equal(damage.length,guns[weapon].pellets || 1,weapon);
    assert.ok(damage.every(n=>n>0),weapon);
    return {damage, armor:d.victim.armor, ammo:d.attacker.ammo[weapon].ammo,
      recovery:d.attacker.cooldown, recoil:d.attacker.punch};
  }
  for (const weapon of Object.keys(guns)) assert.deepEqual(firstShot(true,weapon),firstShot(false,weapon),weapon);
});

test('Bots choose a stab in reach and a slash farther out, and hold fire out of reach', () => {
  for (const [distance,stab] of [[.6,true],[1.15,false],[1.22,null]]) {
    const d = duel(true,distance);
    const point = {...d.victim.position,y:1.22};
    const fired = d.bots.hooks.botFire(d.attacker,d.victim,{aimDirection:forward,aimPoint:point});
    assert.equal(fired,stab!==null);
    assert.equal(d.events('shot')[0]?.secondaryKnife,stab ?? undefined);
  }
});
