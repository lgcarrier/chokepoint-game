import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from '../vendor/three/three.module.min.js';
import '../match-rules.js';
import '../engine/rules/simulation.js';
import '../engine/rules/buy.js';
import '../engine/rules/demolition.js';
import '../engine/simulation/hit-volumes.js';
import { MATCH_ROUND_CONFIG } from '../engine/rules/config.js';
import { CP_WEAPON_DATA } from '../engine/combat/arsenal.js';
import { CPWeaponRules } from '../engine/combat/firearms.js';
import { createFrimasWorld } from '../engine/simulation/frimas-world.js';
import { createHumanCombat } from '../engine/simulation/human-combat.js';
import { createRoundEquipment } from '../engine/simulation/equipment.js';
import { createRoundHearing } from '../engine/simulation/hearing.js';
import { resolveRoundDamage, roundConfig } from '../engine/simulation/round.js';

const { physics, map } = createFrimasWorld();
const guns = CP_WEAPON_DATA.guns;
const dt = 1/60;

// Freeze the remaining seats in their spawns using the real match clock,
// hit volumes, damage path and collision on the Frimas boardwalk.
function fixture(weapon = 'rh_45_covert', mode = 'defusal') {
  const config = roundConfig(MATCH_ROUND_CONFIG, {mode, tactical:true,
    settings:CZMatchRules.settings(mode,'chokepoint'), firearms:Object.keys(guns)});
  const humanSeats = new Set(['OPS','MRC'].flatMap(team => map.spawns[team].map((_,i) => team+'-'+i)));
  const board = mode==='hostage' ? {...map,hostages:[{x:58,y:5.5,z:54}],hostageCast:{theme:['silver_fox']}} : map;
  const match = CZ.createMatch({config, map:board, mode, playerTeam:'spectator', seed:18, humanSeats});
  const { state } = match, shooter = match.getPlayer('OPS-0'), victim = match.getPlayer('MRC-0');
  while (state.phase === 'freeze') match.tick(dt);
  Object.assign(shooter, {position:{x:53,y:5.5,z:54}, yaw:Math.PI/2, pitch:Math.atan2(-.46,5), onGround:true});
  Object.assign(victim, {position:{x:58,y:5.5,z:54}, yaw:-Math.PI/2, onGround:true});
  if (!shooter.inventory.includes(weapon)) shooter.inventory.push(weapon);
  shooter.weapon = weapon;
  if (guns[weapon]) shooter.ammo[weapon] = {ammo:guns[weapon].magSize, reserve:guns[weapon].reserveMax};
  const hitVolumes = CZ.createRoundHitVolumes({Vector3}, () => match);
  hitVolumes.reset();
  const impacts = [], eyeHeight = () => 1.68;
  const hearing = createRoundHearing({match, map, physics, getAI:() => null});
  const equipment = createRoundEquipment({match, physics, eyeHeight, hearing});
  const combat = createHumanCombat({match, physics, bots:{hitVolumes}, eyeHeight, equipment,
    onImpact:hit => impacts.push(hit)});
  combat.reset(shooter);
  function step(input = {}) {
    const fired = combat.update(shooter, input, dt);
    match.tick(dt);
    return fired;
  }
  function advance(count, input) {
    for (let i=0; i<count; ++i) step(input);
  }
  const events = type => state.events.filter(e => e.type === type);
  return {match, state, shooter, victim, step, advance, combat, impacts, equipment, events, hitVolumes,
    magazine:shooter.ammo[weapon]};
}

// The public maps are defusal only. Exercise the server's real weapon and
// rewind code with a rescue objective on the same collision fixture.
test('Authoritative shots use the hostage frame at the render tick, including between ticks',()=>{
  for (const at of [undefined,10,10.25,10.75]) {
    const {state,shooter,victim,hitVolumes,step,events}=fixture('rh_45_covert','hostage');
    victim.position.z+=4;
    const [h]=state.objective.hostages;
    assert.equal(h.skin,'silver_fox');
    h.yaw=0; // shooter looks along +X, viewing the right profile
    Object.assign(h.hostagePose,{mode:'walk',frame:0});
    hitVolumes.record(10,4);
    h.hostagePose.frame=1;
    hitVolumes.record(11,4);
    if (at!=null) hitVolumes.setShotTicks({[shooter.id]:at});
    shooter.pitch=Math.atan2(.23-1.68,5);
    const before=h.health;
    assert.ok(step({fire:true}));
    const [shot]=events('shot');
    assert.equal(shot.rewindTick,at);
    if (at<10.5) {
      assert.equal(shot.target,null);
      assert.equal(h.health,before);
    } else {
      assert.equal(shot.target,h.id);
      assert.equal(h.health,before-CPWeaponRules.damageAtDistance(guns[shooter.weapon], shot.distance)*.75);
    }
  }
});

test('Rescue damage applies each existing multiplier exactly once and rejects rescued targets',()=>{
  const {match,state,shooter}=fixture('rh_45_covert','hostage');
  const [h]=state.objective.hostages;
  for (const [hitgroup,scale] of [['head',4],['chest',1],['stomach',1.25],['leg',.75]]) {
    const before=h.health;
    assert.ok(resolveRoundDamage(match,h,8,shooter.id,{type:'bullet',hitgroup}));
    assert.equal(h.health,before-8*scale);
  }
  h.rescued=true;
  assert.equal(resolveRoundDamage(match,h,8,shooter.id,{type:'bullet',hitgroup:'head'}),false);
});

test('Human aim resolves at the eye against another human, with armor, recoil and semi-auto edges', () => {
  const {shooter, victim, step, advance, magazine, events, state} = fixture();
  victim.armor = 100;
  assert.ok(step({fire:true, target:'MRC-1', damage:5000, direction:{x:0,y:0,z:1}}));
  const [shot] = events('shot');
  assert.equal(shot.target, victim.id);
  assert.equal(shot.origin.y, shooter.position.y + 1.68);
  assert.ok(shot.direction.x > .99 && shot.direction.y < 0);
  const damage = CPWeaponRules.damageAtDistance(guns[shooter.weapon], shot.distance);
  assert.equal(events('damage')[0].hitgroup, 'chest');
  assert.equal(victim.health, 100 - damage*.5);
  assert.equal(victim.armor, 100 - damage*.25);
  assert.equal(magazine.ammo, 11);
  assert.ok(shooter.punch.x < 0);
  advance(22, {fire:true});
  assert.equal(magazine.ammo, 11);
  assert.equal(shooter.punch.x, 0);
  step();
  assert.ok(step({fire:true}));
  assert.equal(state.weaponStats[shooter.id][shooter.weapon].hits, 2);
});

test('A teammate intercepts a shot without receiving damage when friendly fire is disabled', () => {
  const {match, victim, step, events} = fixture();
  const ally = match.getPlayer('OPS-1');
  ally.position = {...victim.position, x:55};
  step({fire:true});
  assert.equal(events('shot')[0].target, ally.id);
  assert.equal(ally.health, 100);
  assert.equal(victim.health, 100);
  assert.equal(events('damage').length, 0);
});

test('Smoke blocks vision only and flash impairment is recorded on a blind headshot', () => {
  const {shooter, victim, equipment, step, events} = fixture();
  shooter.pitch = 0;
  shooter.cpBlindRemaining = 1;
  equipment.clouds.push({position:new Vector3(55,7,54), radius:3, age:2});
  assert.ok(equipment.occludes(new Vector3(53,7,54),new Vector3(58,7,54)));
  assert.ok(step({fire:true}));
  assert.equal(victim.alive, false);
  const [death] = events('death');
  assert.ok(death.blind && death.headshot && !death.wallbang);
});

test('A sidearm stops at cover while a rifle penetrates a verified thin wooden panel', () => {
  const panel = physics.addBox([55,5.5,53], [55.15,8,55], {surface:'wood'});
  try {
    const blocked = fixture();
    blocked.step({fire:true});
    assert.equal(blocked.victim.health, 100);
    assert.equal(blocked.events('shot')[0].contact, 'world');
    assert.equal(blocked.impacts[0].source, blocked.shooter);
    const rifle = fixture('kz_47');
    rifle.step({fire:true});
    const [shot] = rifle.events('shot');
    assert.equal(shot.target, rifle.victim.id);
    assert.equal(rifle.victim.health, 100 - CPWeaponRules.damageAtDistance(guns.kz_47, shot.distance)*.6);
    assert.equal(rifle.impacts.length, 1);
    panel.max.x = 56.1;
    const thick = fixture('kz_47');
    thick.step({fire:true});
    assert.equal(thick.victim.health, 100);
  } finally {
    physics.removeBox(panel);
  }
});

test('Human handoff preserves cooldown and reload progress, and switching enforces a draw delay', () => {
  const {shooter, magazine, step, advance, combat, events} = fixture();
  step({fire:true});
  combat.reset(shooter);
  assert.equal(step({fire:true}), false);
  step({reload:true});
  advance(60);
  const remaining = shooter.reload.remaining;
  combat.reset(shooter);
  assert.equal(shooter.reload.remaining, remaining);
  assert.equal(step({weapon:'kz_47', fire:true}), false);
  assert.equal(shooter.weapon, 'rh_45_covert');
  advance(110);
  assert.equal(magazine.ammo, 12);
  assert.equal(magazine.reserve, 99);
  assert.deepEqual(events('reloadStage').map(e => e.phase), ['magout','magin','bolt']);
  assert.equal(step({weapon:'combat_knife', fire:true}), false);
  assert.equal(shooter.weapon, 'combat_knife');
  advance(18, {fire:true});
  assert.equal(events('shot').length, 1);
  advance(2, {fire:true});
  assert.equal(events('shot').length, 2);
});

test('Knife reach, repeated slashes and backstabs use the attack direction', () => {
  const {shooter, victim, step, advance, events} = fixture('combat_knife');
  shooter.pitch = Math.atan2(-.43,1.2);
  victim.position.x = 54.2;
  assert.equal(step({ads:true}), false);
  assert.equal(shooter.aiming, false);
  assert.ok(step({secondary:true}));
  assert.equal(events('shot')[0].contact, 'miss');
  advance(60);
  assert.ok(step({fire:true}));
  assert.equal(victim.health, 80);
  advance(24);
  assert.ok(step({fire:true}));
  assert.equal(victim.health, 65);
  advance(24);
  victim.position.x = 53.9;
  victim.yaw = shooter.yaw;
  assert.ok(step({secondary:true}));
  assert.equal(victim.alive, false);
  assert.equal(events('death')[0].backstab, true);
});

test('Shotgun reloads commit one shell at a time and pellets share a single shot record', () => {
  const {shooter, state, step, advance, magazine, events} = fixture('moretti_12g');
  magazine.ammo = 0;
  step({reload:true});
  advance(50);
  assert.equal(magazine.ammo, 0);
  advance(9);
  assert.equal(magazine.ammo, 1);
  assert.ok(step({fire:true}));
  assert.equal(magazine.ammo, 0);
  assert.equal(magazine.reserve, 31);
  assert.equal(shooter.reload, null);
  assert.equal(events('shot').length, 1);
  assert.equal(state.weaponStats[shooter.id][shooter.weapon].hits, 1);
  assert.ok(events('damage').length > 1);
});

test('Ordinary aim changes neither firing mode nor shot spread, and ends on reload or interaction', () => {
  for (const id of ['rh_45_covert','kestrel_m4','volk_9x19','rafale_556','kz_47']) {
    const hip = fixture(id), aimed = fixture(id);
    hip.advance(12);
    aimed.advance(12, {ads:true});
    assert.equal(aimed.shooter.aiming, true);
    assert.ok(hip.step({fire:true}));
    assert.ok(aimed.step({ads:true,fire:true}));
    assert.deepEqual(aimed.events('shot'), hip.events('shot'));
    assert.deepEqual(aimed.magazine, hip.magazine);
    aimed.step({ads:true,interact:true});
    assert.equal(aimed.shooter.aiming, false);
    aimed.step({ads:true,reload:true});
    assert.ok(aimed.shooter.reload);
    assert.equal(aimed.shooter.aiming, false);
  }
});

test('A77 and 552 require raised sights for their optic and keep legacy secondary controls', () => {
  for (const id of ['bauer_a77','kron_552']) {
    const {shooter,step,advance} = fixture(id);
    step({ads:false,secondary:true});
    assert.equal(shooter.scoped, false);
    step({ads:true});
    step({ads:true,secondary:true});
    assert.equal(shooter.aiming, true);
    assert.equal(shooter.scoped, false);
    advance(10,{ads:true});
    step({ads:true,secondary:true});
    assert.equal(shooter.scopeLevel, 1);
    step({ads:false});
    assert.equal(shooter.scoped, false);
    assert.equal(shooter.aiming, false);
    const legacy = fixture(id);
    legacy.step({secondary:true});
    legacy.step();
    assert.equal(legacy.shooter.scopeLevel, 1);
  }
});

test('Suppressor deadlines block aim and fire until completion and cancel on use or switch', () => {
  for (const [id,seconds] of [['rh_45_covert',3],['kestrel_m4',2]]) {
    const {step,advance,state,shooter,magazine,events} = fixture(id);
    step({ads:true});
    const deadline = state.elapsed + seconds;
    assert.equal(step({secondary:true,ads:true,fire:true}), false);
    assert.equal(shooter.aiming, false);
    assert.equal(shooter.silencerUntil, deadline);
    advance(seconds*60-1, {ads:true,fire:true});
    assert.equal(events('shot').length, 0);
    assert.ok(step({ads:true,fire:true}));
    assert.equal(shooter.silencerUntil, 0);
    assert.equal(shooter.aiming, true);
    assert.equal(events('shot')[0].silenced, true);
    step({secondary:true});
    assert.ok(shooter.silencerUntil > state.elapsed);
    step({interact:true});
    assert.equal(shooter.silencerUntil, 0);
    advance(20);
    step({secondary:true});
    assert.ok(shooter.silencerUntil > state.elapsed);
    step({weapon:'combat_knife',ads:true});
    assert.equal(shooter.aiming, false);
    assert.equal(shooter.silencerUntil, 0);
    advance(seconds*60);
    assert.equal(magazine.silenced, true);
  }
});

test('Bolt scope and scheduled burst honor action locks independently of ordinary aim', () => {
  const sniper = fixture('apex_338');
  sniper.step({ads:true,secondary:true});
  assert.equal(sniper.shooter.aiming, false);
  assert.equal(sniper.shooter.scopeLevel, 1);
  sniper.step({fire:true});
  assert.equal(sniper.shooter.scoped, false);
  sniper.advance(88);
  assert.equal(sniper.shooter.scopeLevel, 1);
  const burst = fixture('volk_9x19');
  burst.step({secondary:true, ads:true, fire:true});
  assert.equal(burst.shooter.aiming, true);
  burst.advance(12);
  assert.equal(burst.shooter.aiming, false);
  assert.equal(burst.events('shot').length, 3);
  assert.equal(burst.magazine.ammo, 17);
  burst.advance(20);
  burst.step({fire:true});
  burst.step({interact:true});
  burst.advance(12);
  assert.equal(burst.events('shot').length, 4);
});

test('Held fire carries fractional cadence for automatic guns but never repeats a semi-auto press', () => {
  for (const profile of Object.values(guns)) {
    const {shooter, advance, magazine, events} = fixture(profile.id);
    shooter.pitch = .8;
    advance(60, {fire:true, reload:true});
    const expected = profile.trigger === 'semi' ? 1 : Math.floor((59*dt) / profile.cycleTime) + 1;
    assert.equal(events('shot').length, expected, profile.id);
    assert.equal(magazine.ammo, profile.magSize - expected, profile.id);
    assert.equal(shooter.reload, null, profile.id);
    assert.ok(events('shot').every(e => Math.abs(e.direction.length() - 1) < 1e-9));
  }
});

test('A dry trigger starts delayed auto-reload without creating ammunition or advancing while frozen', () => {
  const {state, shooter, step, combat, magazine, advance, events} = fixture();
  state.phase = 'freeze';
  assert.equal(combat.update(shooter, {fire:true}, dt), false);
  assert.equal(magazine.ammo, 12);
  state.phase = 'live';
  magazine.ammo = 0;
  assert.equal(step({fire:true}), false);
  advance(18);
  assert.equal(shooter.reload, null);
  advance(2);
  assert.equal(shooter.reload.weapon, shooter.weapon);
  advance(163);
  assert.equal(magazine.ammo, 12);
  assert.equal(magazine.reserve, 88);
  assert.equal(events('shot').length, 0);
});
