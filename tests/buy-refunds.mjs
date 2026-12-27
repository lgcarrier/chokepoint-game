import assert from 'node:assert/strict';
import test from 'node:test';
import { roundAmmoOffer } from '../engine/rules/simulation.js';
import '../engine/rules/buy.js';
import '../engine/rules/demolition.js';
import { MATCH_ROUND_CONFIG } from '../engine/rules/config.js';
import { createFrimasSimulation } from '../engine/simulation/frimas.js';

const pos = z => ({x:0, y:0, z});
const zone = z => ({min:{x:-1,y:-1,z:z-1},max:{x:1,y:1,z:z+1}});
const map = {
  spawns:{OPS:[pos(0)],MRC:[pos(10)]},
  buyZones:{OPS:[zone(0)],MRC:[zone(10)]}, sites:{A:zone(5)},
};
const config = {...MATCH_ROUND_CONFIG, mp_startmoney:16000, botBuy:false,
  items:{...MATCH_ROUND_CONFIG.items,ballistic_shield:{team:'OPS',slot:'primary',price:2200}}};

function fixture() {
  const game = CZ.createMatch({config,map,teamSizes:{OPS:2,MRC:1},humanSeats:new Set(['OPS-1','MRC-0'])});
  const p = game.getPlayer('human');
  const buy = (item,options) => assert.equal(game.buy(p.id,item,options),true,item);
  function refund(item,price) {
    const balance = p.money;
    assert(game.refundable(p.id).includes(item),item);
    assert.equal(game.refundPrice(p.id,item),price,item);
    assert.equal(game.refund(p.id,item),true,item);
    assert.equal(p.money,balance + price,item);
    assert.deepEqual(game.state.events.at(-1),
      {type:'refund',time:game.state.elapsed,player:p.id,item,price,balance:p.money});
  }
  return {game,p,buy,refund};
}

test('refunds are tied to the buyer, zone, buy clock, life and round', () => {
  const {game,p,buy} = fixture();
  const item = 'frag_grenade';
  buy(item);
  assert.equal(game.refund('OPS-1',item),false);
  assert.equal(game.refund(p.id,'rh_45_covert'),false);
  assert.equal(game.refund(p.id,'nonsense'),false);
  p.position = pos(3);
  assert.deepEqual(game.refundable(p.id),[]);
  assert.equal(game.refund(p.id,item),false);
  p.position = pos(0);
  game.tick(0,{},game.state.freezeRemaining);
  assert.equal(game.state.phase,'live');
  assert.deepEqual(game.refundable(p.id),[item]);
  game.state.roundElapsed = config.mp_buytime * 60 + .01;
  assert.equal(game.refund(p.id,item),false);
  game.startRound();
  assert.equal(p.grenades[item],1);
  assert.equal(game.refund(p.id,item),false);
  buy('defusal_kit');
  game.tick(0,{},game.state.freezeRemaining);
  game.damage(p.id,500,'MRC-0');
  assert(!p.alive);
  assert.equal(game.refund(p.id,'defusal_kit'),false);
});

test('independent gear refunds restore the actual vest upgrade and respect wear', () => {
  const {game,p,buy,refund} = fixture();
  buy('ballistic_vest');
  buy('vest_helmet');
  buy('defusal_kit');
  buy('nvg');
  assert.equal(game.refund(p.id,'ballistic_vest'),false);
  refund('defusal_kit',200);
  assert(!p.hasDefusalKit);
  refund('vest_helmet',350);
  assert.equal(p.armor,100);
  assert(!p.helmet);
  refund('nvg',1250);
  assert(!p.nvg);
  refund('ballistic_vest',650);
  assert.equal(p.armor,0);
  assert.equal(game.refund(p.id,'ballistic_vest'),false);
  assert.equal(p.money,16000);
  buy('vest_helmet');
  game.tick(0,{},game.state.freezeRemaining);
  game.damage(p.id,50,'MRC-0');
  assert.equal(game.refund(p.id,'vest_helmet'),false);
  buy('vest_helmet');
  refund('vest_helmet',650);
  assert.equal(p.armor,75);
  assert.equal(p.health,75);
  assert(p.helmet);
  assert.equal(game.refund(p.id,'vest_helmet'),false);
});

test('only unspent, unprimed grenades purchased this round can be refunded', () => {
  const {game,p,buy,refund} = fixture();
  p.grenades.stun_grenade = 1;
  buy('stun_grenade');
  refund('stun_grenade',200);
  assert.equal(game.refund(p.id,'stun_grenade'),false);
  assert.equal(p.grenades.stun_grenade,1);
  p.grenades.stun_grenade--;
  buy('stun_grenade');
  buy('stun_grenade');
  p.primedGrenade = {type:'stun_grenade'};
  assert.equal(game.refund(p.id,'stun_grenade'),false);
  p.primedGrenade = null;
  p.grenades.stun_grenade--;
  refund('stun_grenade',200);
  assert.equal(game.refund(p.id,'stun_grenade'),false);
  assert.equal(p.grenades.stun_grenade,0);
  assert.equal(p.money,15800);
});

test('weapon replacements unwind exact magazines, drops, hand selection and prior ammo receipts', () => {
  const {game,p,buy,refund} = fixture();
  p.ammo.rh_45_covert = {ammo:5,reserve:15,silenced:true};
  buy('secammo');
  buy('falcon_50');
  buy('kestrel_m4');
  buy('primammo',{fillReserve:true});
  buy('ballistic_shield');
  assert.equal(game.state.drops.length,2);
  refund('falcon_50',650);
  assert.equal(p.weapon,'ballistic_shield');
  assert.deepEqual(p.ammo.rh_45_covert,{ammo:5,reserve:27,silenced:true});
  assert.equal(game.state.drops.length,1);
  refund('secammo',25);
  refund('ballistic_shield',2200);
  assert.equal(p.weapon,'kestrel_m4');
  assert.equal(p.ammo.kestrel_m4.reserve,90);
  assert.equal(game.state.drops.length,0);
  refund('kestrel_m4',3100+180);
  assert.equal(p.weapon,'rh_45_covert');
  assert.deepEqual(p.inventory,['combat_knife','rh_45_covert']);
  assert.deepEqual(p.ammo,{rh_45_covert:{ammo:5,reserve:15,silenced:true}});
  assert.equal(p.money,16000);
  assert.deepEqual(game.refundable(p.id),[]);
  buy('kestrel_m4');
  assert.equal(p.ammo.kestrel_m4.reserve,0);
});

test('replacement already picked up by another seat is never cloned, dropped guns cannot be resold', () => {
  const {game,p,buy,refund} = fixture();
  buy('kestrel_m4');
  buy('apex_338');
  assert(game.pickup('OPS-1'));
  refund('apex_338',4750);
  assert(!p.inventory.includes('kestrel_m4'));
  assert.equal(game.getPlayer('OPS-1').weapon,'kestrel_m4');
  assert.equal(game.refund('OPS-1','kestrel_m4'),false);
  buy('kestrel_m4');
  assert(game.drop(p.id,{weaponOnly:true}));
  assert(game.pickup(p.id));
  assert.equal(game.refund(p.id,'kestrel_m4'),false);
  assert.equal(p.money,16000-2*3100);
});

test('shared-caliber ammo quotes and refunds distinguish packs in either slot', () => {
  const {game,p,buy,refund} = fixture();
  buy('rh_u45');
  assert.deepEqual(roundAmmoOffer(config,p,'primammo'),game.ammoOffer(p.id,'primammo'));
  buy('primammo');
  buy('secammo');
  buy('primammo',{fillReserve:true});
  assert.equal(p.ammo.rh_45_covert.reserve,100);
  refund('secammo',25);
  assert.equal(p.ammo.rh_u45.reserve,88);
  refund('primammo',125);
  assert.equal(p.ammo.rh_45_covert.reserve,36);
  refund('rh_u45',1700+25);
  assert.equal(p.ammo.rh_45_covert.reserve,24);
  assert.equal(p.money,16000);
});

test('Moretti Twin .40 purchases and reloads use a separate reserve for humans and bots', () => {
  const game = CZ.createMatch({config,map,playerTeam:'MRC',teamSizes:{OPS:1,MRC:2},
    humanSeats:new Set(['OPS-0']),hooks:{botControl:() => ({})}});
  const shooters = [game.getPlayer('human'),game.getPlayer('MRC-1')];
  for (const p of shooters) {
    assert(game.buy(p.id,'rh_sub5'));
    assert.equal(p.ammo.rh_sub5.reserve,40); // Shared with the starting Volk.
    assert(game.buy(p.id,'moretti_twin_40'));
    assert.deepEqual(p.ammo.moretti_twin_40,{ammo:30,reserve:0});
    const offer = game.ammoOffer(p.id,'secammo');
    assert.deepEqual([offer.ammoType,offer.count,offer.price],['.40 S&W',30,20]);
    assert(game.buy(p.id,'secammo'));
    assert.equal(p.ammo.rh_sub5.reserve,40);
  }
  game.tick(0,{},game.state.freezeRemaining);
  for (const p of shooters) {
    assert(game.fire(p.id,null,{bot:!p.human,hits:[]}));
    assert(game.reload(p.id));
  }
  for (let i=0;i<5;i++) game.tick(1);
  for (const p of shooters) {
    assert.equal(p.ammo.moretti_twin_40.ammo,30);
    assert.equal(p.ammo.moretti_twin_40.reserve,29);
    assert.equal(p.ammo.rh_sub5.reserve,40);
  }
});

test('Recovering a fallen player’s Twin and Sub-5 transfers each caliber once', () => {
  const {game,p} = fixture();
  const victim = game.getPlayer('MRC-0');
  assert.ok(game.buy(victim.id,'rh_sub5'));
  assert.ok(game.buy(victim.id,'moretti_twin_40'));
  assert.ok(game.buy(victim.id,'secammo'));
  assert.ok(game.drop(p.id,{weaponOnly:true}));
  game.state.phase = 'live';
  assert.ok(game.damage(victim.id,100,p.id));
  p.position = {...victim.position};
  for (const [id,reserve] of [['moretti_twin_40',30],['rh_sub5',40]]) {
    const drop = game.state.drops.find(d => d.item === id);
    assert.equal(drop.ammo.reserve,reserve);
    assert.ok(game.pickup(p.id,drop));
    assert.equal(game.pickup(p.id,drop),false);
  }
  assert.equal(p.ammo.moretti_twin_40.reserve,30);
  assert.equal(p.ammo.rh_sub5.reserve,40);
});

test('Frimas fills and refunds .40 S&W independently of 9mm packs', () => {
  const id = 'MRC-0';
  const game = createFrimasSimulation({humans:[id,'OPS-0'],teamSizes:{OPS:1,MRC:1}});
  const p = game.state.players.find(actor => actor.id === id);
  const send = input => game.step({[id]:input});
  p.money = 2400;
  send({buy:'rh_sub5'});
  send({buy:'moretti_twin_40'});
  send({buy:'secammo',fillReserve:true});
  send({buy:'primammo'});
  assert.deepEqual([p.ammo.moretti_twin_40.reserve,p.ammo.rh_sub5.reserve,p.money],[120,70,0]);
  send({refund:'secammo'});
  assert.deepEqual([p.ammo.moretti_twin_40.reserve,p.ammo.rh_sub5.reserve,p.money],[0,70,80]);
  send({refund:'moretti_twin_40'});
  assert.deepEqual([p.ammo.volk_9x19.reserve,p.ammo.rh_sub5.reserve,p.money],[70,70,880]);
});

test('firing and reloading cannot revive a used weapon or spent ammo receipt', () => {
  const {game,p,buy,refund} = fixture();
  buy('kestrel_m4');
  buy('primammo');
  game.tick(0,{},game.state.freezeRemaining);
  assert(game.fire(p.id,null,{hits:[]}));
  assert(game.reload(p.id));
  for (let i=0;i<5 && p.reload;i++) game.tick(1);
  assert.equal(p.ammo.kestrel_m4.ammo,30);
  assert.equal(p.ammo.kestrel_m4.reserve,29);
  assert.equal(game.refund(p.id,'kestrel_m4'),false);
  assert.equal(game.refund(p.id,'primammo'),false);
  buy('primammo');
  refund('primammo',60);
  assert.equal(game.refund(p.id,'primammo'),false);
});

test('autobuy purchases are refundable individually and rebuy skips returned items', () => {
  const {game,p,refund} = fixture();
  assert(game.quickBuy(p.id,'autobuy'));
  refund('kestrel_m4',3280);
  refund('vest_helmet',1000);
  refund('defusal_kit',200);
  refund('secammo',175);
  assert.equal(p.money,16000);
  game.startRound();
  assert.equal(game.quickBuy(p.id,'rebuy'),false);
  assert.equal(p.money,16000);
  assert.deepEqual(game.refundable(p.id),[]);
});

test('the refund preview reflects the money cap and a full wallet cannot lose equipment', () => {
  const {game,p,buy,refund} = fixture();
  buy('smoke_grenade');
  game.award(p.id,300);
  assert.equal(game.refundPrice(p.id,'smoke_grenade'),0);
  assert.equal(game.refund(p.id,'smoke_grenade'),false);
  assert.equal(p.grenades.smoke_grenade,1);
  buy('defusal_kit');
  refund('smoke_grenade',200);
  assert.equal(p.money,config.mp_maxmoney);
});

test('Frimas menu fills are one refundable purchase, while direct ammo shortcuts buy one pack', () => {
  const id = 'OPS-0';
  const game = createFrimasSimulation({humans:[id,'MRC-0'],teamSizes:{OPS:1,MRC:1}});
  const p = game.state.players.find(actor => actor.id === id);
  const send = input => game.step({[id]:input});
  for (const input of [{fillReserve:true}, {buy:'autobuy',fillReserve:true},
      {buy:'kestrel_m4',fillReserve:true}, {buy:'secammo',fillReserve:1},
      {buy:'primammo',refund:'primammo',fillReserve:true}]) {
    assert.throws(() => game.validateInput(id,input),/Invalid human input field fillReserve/);
  }
  const pistol = p.ammo.rh_45_covert;
  send({buy:'secammo'});
  assert.deepEqual([pistol.reserve,p.money],[36,775]);
  send({buy:'secammo',fillReserve:true});
  assert.deepEqual([pistol.reserve,p.money],[100,625]);
  assert.equal(game.refunds(id).refundPrices.secammo,150);
  send({buy:'secammo',fillReserve:true});
  assert.deepEqual([pistol.reserve,p.money],[100,625]);
  send({refund:'secammo'});
  assert.deepEqual([pistol.reserve,p.money],[36,775]);
  send({refund:'secammo'});
  assert.deepEqual([pistol.reserve,p.money],[24,800]);

  p.money = 3249;
  send({buy:'kestrel_m4'});
  send({buy:'primammo',fillReserve:true});
  assert.deepEqual([p.ammo.kestrel_m4.reserve,p.money],[60,29]);
  assert.equal(game.refunds(id).refundPrices.primammo,120);
  send({refund:'primammo'});
  assert.deepEqual([p.ammo.kestrel_m4.reserve,p.money],[0,149]);
  send({buy:'primammo',fillReserve:false});
  assert.deepEqual([p.ammo.kestrel_m4.reserve,p.money],[30,89]);
});

test('Frimas controller refunds respect the selected item, pin, throw and reload', () => {
  const id = 'OPS-0', opponent = 'MRC-0';
  const game = createFrimasSimulation({humans:[id,opponent],teamSizes:{OPS:1,MRC:1}});
  const p = game.state.players.find(actor => actor.id === id);
  // Only the fixture sets funds. Both seats use the host input validator.
  p.money = 16000;
  const send = input => game.step({[id]:input});
  const prices = () => game.refunds(id).refundPrices;
  send({buy:'kestrel_m4'});
  send({buy:'primammo'});
  send({buy:'stun_grenade'});
  send({weapon:'stun_grenade'});
  assert.equal(p.weapon,'stun_grenade');
  assert.equal(game.economy(id).primary,'kestrel_m4');
  assert.deepEqual(prices(),{kestrel_m4:3160,primammo:60,stun_grenade:200});
  assert.deepEqual(game.refunds(opponent).refundable,[]);
  assert.throws(() => send({refund:'not_an_item'}),TypeError);
  send({refund:'stun_grenade'});
  assert.equal(p.weapon,'kestrel_m4');
  send({buy:'smoke_grenade'});
  send({weapon:'smoke_grenade'});
  send({refund:'kestrel_m4'});
  assert.equal(p.weapon,'smoke_grenade');
  assert.equal(game.economy(id).primary,null);
  assert.equal(p.money,15700);
  for (let i=0;i<400 && game.state.phase==='freeze';i++) game.step();
  assert.equal(game.state.phase,'live');
  send({grenade:'smoke_grenade'});
  assert(p.primedGrenade);
  assert.deepEqual(prices(),{});
  send({grenade:'smoke_grenade',refund:'smoke_grenade'});
  assert.equal(p.money,15700);
  for (let i=0;i<120;i++) game.step();
  assert.equal(p.grenades.smoke_grenade,0);
  assert.equal(p.weapon,'rh_45_covert');
  send({refund:'smoke_grenade'});
  assert.equal(p.money,15700);
  send({buy:'kestrel_m4'});
  send({buy:'primammo'});
  assert.equal(p.ammo.kestrel_m4.reserve,30);
  for (let i=0;i<60;i++) game.step();
  send({fire:true,pitch:1});
  assert.equal(p.ammo.kestrel_m4.ammo,29);
  send({reload:true});
  assert(p.reload);
  for (let i=0;i<300 && p.reload;i++) game.step();
  assert.equal(p.ammo.kestrel_m4.ammo,30);
  assert.equal(p.ammo.kestrel_m4.reserve,29);
  assert.deepEqual(prices(),{});
  send({refund:'kestrel_m4'});
  assert.equal(p.money,12540);
  assert.equal(p.weapon,'kestrel_m4');
});
