import assert from 'node:assert/strict';
import test from 'node:test';
import { Vector3 } from '../vendor/three/three.module.min.js';
import { createFrimasSimulation, TICK_RATE } from '../engine/simulation/frimas.js';
import { createFrimasWorld } from '../engine/simulation/frimas-world.js';
import { actorEyeHeight, createRoundBots } from '../engine/simulation/round-bots.js';
import { createDefusalBotObjectives } from '../engine/bots/defusal.js';
import { CPEquipmentRules, createGrenadeSimulation } from '../engine/simulation/equipment.js';
import { MATCH_ROUND_CONFIG } from '../engine/rules/config.js';
import { soloEquipmentFixture } from './fixtures/solo-equipment.js';

const OPS = 'OPS-0', MRC = 'MRC-0';
const start = {x:54,y:5.5,z:54}, target = {x:64,y:5.5,z:50};
const pinTicks = Math.ceil(TICK_RATE * CPEquipmentRules.pullPinSeconds);
const recoveryTicks = Math.ceil(TICK_RATE * CPEquipmentRules.throwSeconds);

// Hold the two seats in a clear lane. The bot makes its own decision and
// the human taps throw, then both attempt to fire at the same target.
function duel(human = false) {
  const events = [];
  const game = createFrimasSimulation({
    seed:18, humans:human ? [MRC,OPS] : [MRC], teamSizes:{OPS:1,MRC:1},
    onEquipment(tick,name,event) {
      if (event.ownerId === OPS && name !== 'bounce') events.push({tick,name});
    },
  });
  for (let i=0; i<400 && game.state.phase === 'freeze'; i++) game.step();
  assert.equal(game.state.phase, 'live');
  const attacker = game.state.players.find(p => p.id === OPS);
  const enemy = game.state.players.find(p => p.id === MRC);
  Object.assign(attacker, {position:{...start},yaw:Math.PI,weapon:'rh_45_covert'});
  attacker.grenades.frag_grenade = 1;
  Object.assign(enemy, {position:{...target},armor:100,helmet:true});
  function step(input) {
    const from = game.state.events.length;
    Object.assign(attacker.position, start);
    game.step(input ? {[OPS]:input} : {});
    for (const event of game.state.events.slice(from)) {
      if (event.player === OPS && ['shot','reload'].includes(event.type)) events.push({tick:game.tick,name:event.type});
    }
  }
  if (human) step({grenade:'frag_grenade',yaw:Math.atan2(10,-4)});
  else for (let i=0; i<300 && !attacker.primedGrenade; i++) step();
  assert.equal(events.at(-1)?.name, 'pin');
  assert.equal(attacker.grenades.frag_grenade, 1);
  return {game, attacker, events, step};
}

test('Frimas bot and human grenades share the pin, recovery and fuse clocks', () => {
  for (const human of [false,true]) {
    const {game, attacker, events, step} = duel(human);
    const pin = events.at(-1).tick;
    const act = () => step(human ? {fire:true} : undefined);
    for (let i=1; i<pinTicks; i++) act();
    assert.equal(attacker.grenades.frag_grenade, 1);
    assert.equal(events.at(-1).name, 'pin');
    act();
    assert.equal(attacker.grenades.frag_grenade, 0);
    const launch = pin + pinTicks;
    assert.deepEqual(events.at(-1), {tick:launch,name:'throw'});
    for (let i=1; i<recoveryTicks; i++) act();
    assert.equal(events.at(-1).name, 'throw');
    act();
    assert.deepEqual(events.at(-1), {tick:launch+recoveryTicks,name:'shot'});
    for (let i=recoveryTicks; i<95; i++) act();
    assert.deepEqual(events.filter(e => e.name === 'detonate'),
      [{tick:launch+91,name:'detonate'}], 'the 1.5 s fuse crosses zero on tick 91 at 60 Hz');
    assert.equal(events.filter(e => e.name === 'throw').length, 1);
  }
});

test('Frimas bot handoff cancels an unfinished pin without throwing or spending the item', () => {
  const {game,attacker,events,step} = duel();
  game.setController(OPS,'human');
  assert.equal(attacker.primedGrenade, null);
  for (let i=0; i<=pinTicks; i++) step();
  assert.equal(attacker.grenades.frag_grenade, 1);
  assert.equal(events.at(-1).name, 'pin');
});

test('a Frimas handoff after launch keeps the recovery and the single live grenade', () => {
  const {game,attacker,events,step} = duel();
  for (let i=0; i<pinTicks; i++) step();
  const launch = game.tick;
  assert.deepEqual(events.at(-1),{tick:launch,name:'throw'});
  game.setController(OPS,'human');
  attacker.ammo[attacker.weapon].ammo--;
  for (let i=1; i<recoveryTicks; i++) step({fire:true,reload:true});
  assert.equal(events.at(-1).name,'throw');
  step({fire:true});
  assert.deepEqual(events.at(-1),{tick:launch+recoveryTicks,name:'shot'});
  for (let i=0; i<TICK_RATE; i++) step();
  assert.equal(events.filter(e => e.name === 'detonate').length,1);
  assert.equal(attacker.grenades.frag_grenade,0);
});

function soloBot(t) {
  const {physics,map} = createFrimasWorld();
  const {G,log} = soloEquipmentFixture(t,{match:true,physics});
  const bots = createRoundBots(G,{map,tactical:true,createBotObjective:createDefusalBotObjectives,
    blinded:() => false,sampleFootsteps() {}});
  const match = CZ.createMatch({config:{...MATCH_ROUND_CONFIG,botMode:'tactical',botBuy:false},
    map,mode:'defusal',teamSizes:{OPS:1,MRC:1},humanSeats:new Set([MRC]),playerTeam:'spectator',seed:18,hooks:bots.hooks});
  G.matchRounds.state = match.state;
  bots.installBrain(match,18);
  bots.reset();
  match.tick(0,{},match.state.freezeRemaining);
  const bot = match.getPlayer(OPS);
  Object.assign(bot, {position:{...start},grenades:{frag_grenade:1,stun_grenade:2,smoke_grenade:1}});
  // The policy deliberately asks to attack, switch and reload each tick.
  // The tactical controller must block those actions until recovery ends.
  const control = {fire:true,reload:true,switchTo:'combat_knife'};
  G.botPolicy = {control:() => control};
  function step(grenade) {
    control.grenade = grenade;
    match.state.elapsed += 1/TICK_RATE;
    return bots.hooks.botControl(bot,1/TICK_RATE);
  }
  return {G, bots, bot, match, log, step};
}

test('solo bots launch once from their current eye with inherited movement, with hands occupied until recovery', t => {
  const {G, bots, bot, match, log, step} = soloBot(t);
  const request = {item:'stun_grenade',position:target};
  const busy = control => {
    assert.equal(control.fire,false);
    assert.equal(control.reload,false);
    assert.equal(control.switchTo,null);
  };
  busy(step(request));
  assert.equal(log('pin').length, 1);
  assert.equal(bot.grenades.stun_grenade, 2);
  bot.ammo[bot.weapon].ammo--;
  assert.equal(match.reload(OPS),false);
  assert.equal(match.fire(OPS,MRC,{bot:true}),false);
  for (let i=1; i<pinTicks; i++) busy(step(request));
  assert.equal(log('throw').length, 0);
  bot.position.x += .25;
  const velocity = {x:1.5,y:0,z:.2};
  bots.nav.handoff(bot, velocity);
  busy(step(request));
  assert.equal(bot.grenades.stun_grenade, 1);
  const eye = new Vector3(bot.position.x,bot.position.y+actorEyeHeight(bot),bot.position.z);
  const aim = new Vector3(target.x,target.y+.65,target.z).sub(eye);
  const expected = createGrenadeSimulation({physics:G.physics}).grenadeLaunch(eye,aim,velocity);
  assert.deepEqual(log('throw')[0].data.position, expected.position);
  assert.deepEqual(log('throw')[0].data.velocity, expected.velocity);
  for (let i=1; i<recoveryTicks; i++) busy(step(request));
  assert.equal(log('pin').length, 1);
  assert.equal(log('throw').length, 1);
  assert.ok(bot.grenadeRecoveryUntil > match.state.elapsed);
  assert.equal(match.reload(OPS),false);
  assert.equal(match.fire(OPS,MRC,{bot:true}),false);
  assert.equal(step().reload, true);
  assert.equal(match.reload(OPS),true);
});

test('solo bot cancels preparation on death, round end or newly unsafe release', t => {
  const {bot, bots, match, log, step} = soloBot(t);
  const request = {item:'frag_grenade',position:target};
  step(request);
  bot.alive = false;
  bots.afterTick(1/TICK_RATE);
  assert.equal(bot.primedGrenade,null);
  bot.alive = true;
  step(request);
  match.state.phase = 'roundEnd';
  bots.afterTick(1/TICK_RATE);
  assert.equal(bot.primedGrenade,null);
  match.state.phase = 'live';
  step(request);
  Object.assign(bot.position,target);
  for (let i=0; i<pinTicks; i++) step();
  assert.equal(bot.primedGrenade,null);
  assert.equal(bot.grenades.frag_grenade,1);
  assert.equal(log('pin').length,3);
  assert.equal(log('throw').length,0);
});
