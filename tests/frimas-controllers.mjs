import assert from 'node:assert/strict';
import test from 'node:test';
import { createNodeMatch } from '../tools/frimas-headless.mjs';

const ops = 'OPS-0', merc = 'MRC-1';
function match(humans=[ops,merc], extra={}) {
  const game=createNodeMatch({seed:18,humans,...extra});
  const {state} = game;
  const actor = id => state.players.find(p=>p.id===id);
  function advance(count,commands) {
    for (let i=0;i<count;i++) game.step(commands);
  }
  function live() {
    while (state.phase==='freeze' && game.tick<400) game.step();
    assert.equal(state.phase,'live');
  }
  return {game,state,actor,advance,live};
}

test('Co-op seats are reserved before purchases and only accept valid player intent', () => {
  const second = 'OPS-1';
  const {game,state,actor,advance,live} = match([ops,second]);
  assert.deepEqual(state.players.filter(p=>p.human).map(p=>[p.id,p.money,p.armor]),
    [[ops,800,0],[second,800,0]]);
  const bots = game.diagnostics().ai.bots;
  assert.equal(bots.filter(p=>p.team==='OPS').length,3);
  assert.equal(bots.filter(p=>p.team==='MRC').length,5);
  assert.equal(game.diagnostics().policy,null);
  const initial = structuredClone(state);
  assert.equal(game.eyeHeight(ops),1.68);
  assert.equal(game.eyeHeight(merc),1.62);
  assert.doesNotThrow(()=>game.validateInput(ops,{forward:1,fire:true}));
  assert.throws(()=>game.validateInput(merc,{forward:1}),RangeError);
  assert.throws(()=>game.validateInput(second,{damage:1}),TypeError);
  for (const invalid of [
    {forward:1.01},{right:-2},{yaw:NaN},{pitch:Infinity},{fire:1},{health:100},
    {target:'MRC-0'},{position:{x:2,y:4,z:1}},{damage:999},{dt:.1},{moving:false},
    {plantTarget:{}},{buy:'constructor'},{weapon:'no_such_gun'},{grenade:'c4'},null,
  ]) assert.throws(()=>game.step({[ops]:{buy:'defusal_kit'},[second]:invalid}),TypeError);
  assert.throws(()=>game.step({[merc]:{fire:true}}),RangeError);
  assert.throws(()=>game.setController('OPS-5','human'),RangeError);
  assert.throws(()=>game.setController(ops,'ml'),RangeError);
  assert.equal(game.tick,0);
  assert.deepEqual(structuredClone(state),initial);
  game.step({[ops]:{buy:'defusal_kit'},[second]:{buy:'ballistic_vest'}});
  assert.equal(actor(ops).money,600);
  assert.equal(actor(second).money,150);
  assert.equal(actor(second).armor,100);
  assert.ok(actor(ops).hasDefusalKit && !actor(second).hasDefusalKit);
  advance(30,{[ops]:{fire:true,forward:1,jump:true},[second]:{right:1,yaw:.1}});
  assert.deepEqual(actor(ops).position,initial.players[0].position);
  assert.equal(actor(ops).ammo.rh_45_covert.ammo,12);
  assert.equal(actor(second).yaw,.1);
  live();
  advance(20,{[ops]:{forward:1},[second]:{right:1}});
  assert.ok(actor(ops).position.z>initial.players[0].position.z+1);
  assert.ok(actor(second).position.x<initial.players[1].position.x-1);
  advance(20);
  assert.equal(actor(ops).speed,0);
  assert.equal(actor(second).speed,0);
  assert.equal(actor(second).yaw,.1);
});

test('Unknown, duplicate and ML-backed human assignments fail before play', () => {
  for (const humans of [[ops,ops],['OPS-5'],['human'],['ops-0'],[{}],'OPS-0'])
    assert.throws(()=>createNodeMatch({humans}),/seat/);
  assert.throws(()=>createNodeMatch({humans:[ops],policy:'ml'}),/scripted/);
});

test('Headless plant, interruption, facing checks, kit defuse and next round use the real match clock', () => {
  const {game,state,actor,advance,live} = match();
  game.step({[ops]:{buy:'defusal_kit'}});
  live();
  const o = state.objective;
  assert.equal(o.carrier,merc);
  // Stage only the feet at B. Commands cannot supply an objective or its location.
  Object.assign(actor(merc).position,{x:86.5,y:6,z:28.6});
  const plant = {[merc]:{interact:true,yaw:0,fire:true}};
  advance(15,plant);
  assert.equal(o.action,'plant');
  assert.ok(o.progress>0);
  game.step({[merc]:{forward:1,interact:true}});
  assert.equal(o.actor,null);
  advance(4);
  advance(180,plant);
  assert.equal(o.planted,false);
  game.step(plant);
  assert.equal(state.phase,'planted');
  assert.equal(o.site,'B');
  assert.equal(actor(merc).ammo.volk_9x19.ammo,20);
  Object.assign(actor(ops).position,{...o.position,z:o.position.z+.53});
  game.step({[ops]:{yaw:0,pitch:0,interact:true}});
  assert.equal(o.actor,null);
  const defuse = {[ops]:{yaw:Math.PI,pitch:-1.25,interact:true,fire:true}};
  advance(20,defuse);
  assert.equal(o.actor,ops);
  assert.equal(o.required,5);
  game.setController(ops,'bot');
  assert.equal(o.progress,0);
  game.setController(ops,'human');
  advance(300,defuse);
  assert.equal(state.phase,'planted');
  game.step(defuse);
  assert.equal(o.resolution,'defused');
  assert.equal(state.phase,'roundEnd');
  assert.equal(state.score.OPS,1);
  assert.equal(actor(ops).ammo.rh_45_covert.ammo,12);
  advance(301);
  assert.equal(state.round,2);
  assert.equal(state.phase,'freeze');
  assert.equal(actor(ops).human,true);
  assert.equal(actor(merc).human,true);
  assert.equal(game.diagnostics().ai.bots.length,8);
});

test('Bot takeover and return preserve airborne motion, magazine, cooldown, reload and C4 ownership', () => {
  const {game,state,actor,advance,live} = match();
  live();
  const p = actor(merc);
  advance(30,{[merc]:{forward:1}});
  game.step({[merc]:{fire:true,jump:true,yaw:3,pitch:.1,forward:1}});
  assert.ok(!p.onGround && p.cooldown>0 && p.vel.y>0);
  const {x,y,z}=p.vel, before={...p.position}, ammo=p.ammo[p.weapon].ammo, cooldown=p.cooldown;
  const other = game.diagnostics().ai.bots.find(b=>b.id==='MRC-2');
  assert.equal(game.setController(merc,'bot'),true);
  assert.equal(game.setController(merc,'bot'),false);
  assert.equal(game.diagnostics().ai.bots.length,9);
  assert.deepEqual(game.diagnostics().ai.bots.find(b=>b.id==='MRC-2'),other);
  assert.throws(()=>game.step({[merc]:{forward:1}}),/unassigned/);
  game.setController(merc,'human');
  assert.deepEqual(p.vel.toArray(),[x,y,z]);
  assert.equal(p.cooldown,cooldown);
  assert.deepEqual(p.position,before);
  assert.equal(p.yaw,3);
  assert.equal(p.pitch,.1);
  assert.equal(state.objective.carrier,merc);
  game.setController(merc,'bot');
  game.step();
  assert.ok(p.position.y>before.y);
  game.setController(merc,'human');
  assert.equal(p.ammo[p.weapon].ammo,ammo);
  advance(60);
  game.step({[merc]:{reload:true}});
  const remaining=p.reload.remaining;
  game.setController(merc,'bot');
  advance(5);
  assert.ok(p.reload.remaining<remaining);
  game.setController(merc,'human');
  advance(200);
  assert.equal(p.reload,null);
  assert.equal(p.ammo[p.weapon].ammo,20);
  assert.equal(state.objective.carrier,merc);
});

test('Weapon and C4 drops are independent, and a grenade consumes inventory only on release', () => {
  const events=[];
  const {game,state,actor,advance,live} = match([merc,'MRC-2'],{
    onEquipment:(tick,name,event)=>events.push({tick,name,...event}),
  });
  const p=actor(merc);
  game.step({[merc]:{buy:'smoke_grenade'}});
  live();
  game.step({[merc]:{drop:'weapon'}});
  assert.equal(state.objective.carrier,merc);
  assert.equal(p.weapon,'combat_knife');
  assert.equal(state.drops[0].item,'volk_9x19');
  advance(20); // Finish drawing the knife before interacting with the drop.
  game.step({[merc]:{interact:true}});
  assert.equal(p.weapon,'volk_9x19');
  assert.equal(state.drops.length,0);
  advance(25);
  game.step({[merc]:{drop:'bomb'}});
  assert.equal(state.objective.carrier,null);
  assert.ok(state.objective.dropped);
  game.step({[merc]:{interact:true}});
  assert.equal(state.objective.carrier,merc);
  advance(65,{[merc]:{grenade:'smoke_grenade',fire:true}});
  assert.equal(p.grenades.smoke_grenade,1);
  assert.equal(p.ammo[p.weapon].ammo,20);
  assert.equal(events.filter(e=>e.name==='pin' && e.ownerId===merc).length,1);
  game.step({[merc]:{pitch:.3,yaw:Math.PI/2}});
  assert.equal(p.grenades.smoke_grenade,0);
  const thrown=events.filter(e=>e.name==='throw' && e.ownerId===merc);
  assert.equal(thrown.length,1);
  assert.ok(thrown[0].velocity.x>0 && thrown[0].velocity.y>0);
});

test('Opposing humans hit through the shared ray path and cannot revive by changing controllers', () => {
  const {game,state,actor,live} = match();
  live();
  const attacker=actor(ops), target=actor(merc);
  Object.assign(attacker.position,{x:53,y:5.5,z:54});
  Object.assign(target.position,{x:58,y:5.5,z:54});
  game.step({[ops]:{yaw:Math.PI/2,fire:true}});
  assert.equal(target.health,0);
  assert.equal(target.alive,false);
  assert.equal(attacker.kills,1);
  assert.equal(state.weaponStats[ops].rh_45_covert.headshots,1);
  assert.ok(state.objective.dropped);
  game.setController(merc,'bot');
  game.setController(merc,'human');
  const feet = {...target.position};
  game.step({[merc]:{fire:true,forward:1,interact:true}});
  assert.deepEqual(target.position,feet);
  assert.equal(target.alive,false);
  assert.equal(target.deaths,1);
});
