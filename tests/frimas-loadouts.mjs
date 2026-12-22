import assert from 'node:assert/strict';
import test from 'node:test';
import { createNodeMatch } from '../tools/frimas-headless.mjs';
import { MATCH_ROUND_CONFIG } from '../engine/rules/config.js';
import { atItemLimit, roundItemPrice } from '../engine/rules/simulation.js';
import { CP_WEAPON_DATA } from '../engine/combat/arsenal.js';
import { grenadeIds } from '../engine/simulation/equipment.js';

const OPS = 'OPS-0', MRC = 'MRC-1';
function room(onEquipment) {
  const game = createNodeMatch({seed:18, humans:[OPS,MRC], onEquipment});
  const actor = id => game.state.players.find(p=>p.id===id);
  const live = () => {
    while (game.state.phase==='freeze' && game.tick<400) game.step();
    assert.equal(game.state.phase,'live');
  };
  return {game,actor,live};
}

test('Both seats pay the quoted armor upgrade price and respect equipment limits', () => {
  const {game,actor}=room();
  const config=MATCH_ROUND_CONFIG;
  const buy=id=>game.step({[OPS]:{buy:id},[MRC]:{buy:id}});
  for (const id of [OPS,MRC]) actor(id).money=2500;
  buy('ballistic_vest');
  for (const id of [OPS,MRC]) {
    const p=actor(id);
    assert.equal(p.money,1850);
    assert.equal(atItemLimit(config,p,'ballistic_vest'),true);
    assert.equal(atItemLimit(config,p,'vest_helmet'),false);
    assert.equal(roundItemPrice(config,p,'vest_helmet'),350);
  }
  buy('vest_helmet');
  buy('vest_helmet');
  for (const id of [OPS,MRC]) {
    const p=actor(id);
    assert.equal(p.money,1500);
    assert.equal(atItemLimit(config,p,'vest_helmet'),true);
    p.armor=60;
    assert.equal(atItemLimit(config,p,'vest_helmet'),false);
    assert.equal(roundItemPrice(config,p,'vest_helmet'),650);
  }
  buy('vest_helmet');
  buy('stun_grenade');
  for (const id of [OPS,MRC]) assert.equal(atItemLimit(config,actor(id),'stun_grenade'),false);
  buy('stun_grenade');
  buy('stun_grenade');
  for (const id of [OPS,MRC]) {
    assert.equal(atItemLimit(config,actor(id),'stun_grenade'),true);
    assert.equal(actor(id).money,450);
  }
});

test('Every firearm can be purchased, aimed, fired, reloaded and returned to after a switch', () => {
  // Pair opposite seats to exercise both buyers in the same authoritative
  // ticks. Buy each starting pistol from the other side, where it is new.
  const queues = {OPS:[],MRC:[]};
  for (const id of Object.keys(CP_WEAPON_DATA.guns)) {
    const {team, purchasable} = MATCH_ROUND_CONFIG.items[id];
    assert.notEqual(purchasable,false,id);
    const side = team!=='both' ? team : id==='rh_45_covert' ? 'MRC' : id==='volk_9x19' ? 'OPS' :
      queues.OPS.length <= queues.MRC.length ? 'OPS' : 'MRC';
    queues[side].push(id);
  }
  let checked = 0;
  while (queues.OPS.length || queues.MRC.length) {
    const {game,actor,live} = room();
    const seats = [actor(OPS),actor(MRC)].filter(p=>queues[p.team].length);
    const targets = seats.map(p=>({p,id:queues[p.team].shift()}));
    const play = command => game.step(Object.fromEntries(targets.map(({p,id})=>[p.id,command(id)])));
    // Only the fixture grants funds. All purchases must pass the real shop.
    for (const p of seats) p.money=16000;
    play(id=>({buy:id}));
    for (const {p,id} of targets) {
      assert.equal(p.weapon,id);
      assert.equal(p.money,16000-MATCH_ROUND_CONFIG.items[id].price,id);
    }
    play(id=>({buy:MATCH_ROUND_CONFIG.items[id].slot==='primary'?'primammo':'secammo'}));
    live();
    for (const t of targets) t.reserve=t.p.ammo[t.id].reserve;
    play(()=>({ads:true,fire:true,pitch:.75}));
    for (const {p,id} of targets) assert.equal(p.ammo[id].ammo,CP_WEAPON_DATA.guns[id].magSize-1,id);
    play(()=>({reload:true}));
    for (const {p,id} of targets) assert.equal(p.reload?.weapon,id);
    for (let tick=0;tick<300 && seats.some(p=>p.reload);tick++) game.step();
    for (const {p,id,reserve} of targets) {
      const gun = CP_WEAPON_DATA.guns[id];
      assert.equal(p.reload,null,id);
      assert.equal(p.ammo[id].ammo,gun.magSize,id);
      assert.equal(p.ammo[id].reserve,reserve-1,id);
      const events = game.state.events.filter(e=>e.player===p.id && e.weapon===id);
      assert.equal(events.filter(e=>e.type==='shot').length,1,id);
      assert.deepEqual(events.filter(e=>e.type==='reloadStage').map(e=>e.cue),
        gun.reloadShell ? ['reload_shell'] : ['reload_magout','reload_magin','reload_bolt'],id);
    }
    play(()=>({weapon:'combat_knife'}));
    for (const p of seats) assert.equal(p.weapon,'combat_knife');
    play(id=>({weapon:id,fire:true}));
    for (const {p,id} of targets) {
      assert.equal(p.weapon,id);
      assert.ok(p.drawUntil>game.state.elapsed,id);
      assert.equal(p.ammo[id].ammo,CP_WEAPON_DATA.guns[id].magSize,id);
      checked++;
    }
  }
  assert.equal(checked,Object.keys(CP_WEAPON_DATA.guns).length);
});

test('Human grenades survive a cancelled pin and detonate only once across a bot handoff', () => {
  for (const type of grenadeIds) {
    const events=[];
    const {game,actor,live}=room((tick,name,event)=>{
      if (event.ownerId===OPS && event.type===type) events.push({tick,name});
    });
    const p=actor(OPS), hold={[OPS]:{grenade:type,fire:true}};
    game.step({[OPS]:{buy:type}});
    live();
    game.step(hold);
    assert.equal(game.movementState(OPS).heldGrenade,type);
    game.setController(OPS,'bot');
    game.setController(OPS,'human');
    assert.equal(game.movementState(OPS).heldGrenade,undefined);
    assert.equal(p.grenades[type],1);
    for (let tick=0;tick<75;tick++) game.step(hold);
    assert.deepEqual(events.map(e=>e.name),['pin','pin']);
    assert.equal(p.ammo[p.weapon].ammo,12);
    game.step({[OPS]:{yaw:Math.PI/2,pitch:.25}});
    assert.equal(p.grenades[type],0);
    game.setController(OPS,'bot');
    game.step();
    game.setController(OPS,'human');
    // Smoke waits for its canister to settle after the 1.5 s fuse.
    for (let tick=0;tick<240;tick++) game.step();
    assert.deepEqual(events.filter(e=>e.name!=='bounce').map(e=>e.name),['pin','pin','throw','detonate'],type);
    assert.equal(p.grenades[type],0);
  }
});
