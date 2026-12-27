import assert from 'node:assert/strict';
import test from 'node:test';
import { createRoundRadio, radioZone } from '../engine/radio.js';
import { createFrimasSimulation } from '../engine/simulation/frimas.js';
import { createFrontenacLayout } from '../maps/official/frontenac/frontenac-layout.js';

const level = {layout:createFrontenacLayout()};
const terrace = {x:54,y:5.5,z:54}, crypt = {x:54,y:-1.5,z:54};

test('map callouts prefer specific legacy landmarks and distinguish alternate floor bounds', () => {
  const yard = {name:'yard',min:[0,0],max:[100,100]};
  const warehouse = {name:'warehouse',min:[68,22],max:[94,56]};
  const site = {min:{x:74,y:-.1,z:28},max:{x:88,y:2.2,z:46}};
  const start = {min:{x:34,y:-.1,z:5},max:{x:66,y:2.6,z:18}};
  const map = {sites:{A:site},buyZones:{OPS:[start]}};
  const legacy = {zones:[yard,warehouse]};
  assert.equal(radioZone(legacy,map,{x:46,y:0,z:12}),'Spawn OPS');
  assert.equal(radioZone(legacy,map,{x:80,y:0,z:36}),'Site A');
  assert.equal(radioZone(legacy,map,{x:80,y:3.2,z:36}),'warehouse');
  assert.equal(radioZone({zones:[{...yard,y0:0,y1:6},{...yard,y0:6,y1:12,name:'Upper'}]}, {}, {x:16,y:8,z:10}),'Upper');
});

test('radio uses the named floor, respects overlapping vertical zones, and snapshots it at send time', () => {
  assert.equal(radioZone(level, {}, terrace), 'Terrasse des Flocons');
  assert.equal(radioZone(level, {}, crypt), 'Fort Givre');
  const bounds = {min:[50,50],max:[60,60]};
  assert.equal(radioZone({zones:[{...bounds,name:'Upper',minY:0},{...bounds,name:'Lower',maxY:0}]}, {}, crypt),'Lower');
  const orders = [], heard = [];
  const human = {id:'human',team:'OPS',alive:true,position:{...terrace}};
  const rounds = {human, state:{phase:'live'}, ai:{issueOrder:id=>orders.push(id)}};
  const radio = createRoundRadio({level, events:{emit:(name,info)=>{if (name==='radio:message') heard.push(info);}}}, rounds);
  assert.ok(radio.command('coverme'));
  Object.assign(human.position,crypt);
  assert.equal(radio.command('report'),false);
  radio.update(.1);
  assert.equal(heard[0].zone,'Terrasse des Flocons');
  radio.reset({pause:true});
  assert.equal(radio.command('report'),false);
  radio.update(2.4);
  assert.ok(radio.command('report'));
  assert.equal(radio.toggleMute(),true);
  radio.update(3);
  assert.equal(heard.length,1);
  assert.ok(radio.command('regroup'));
  radio.update(3);
  assert.deepEqual(orders,['coverme','report','regroup']);
  assert.equal(heard.length,1);
  radio.event({type:'planted'});
  radio.update(3);
  assert.equal(heard[1].id,'planted');
  assert.equal(heard[1].zone,'');
  radio.reset();
  assert.equal(radio.muted,true);
  radio.toggleMute();
  assert.ok(radio.command('coverme'));
  radio.update(.1);
  assert.equal(heard[2].zone,'Fort Givre');
});

test('a network call uses the original zone and the receiving seat’s team, even while observing', () => {
  const sender = {id:'OPS-0',team:'OPS',position:crypt};
  const rounds = {state:{players:[sender]}}, heard = [];
  const radio = createRoundRadio({level, spectator:{target:{team:'MRC'}},
    events:{emit:(name,info)=>{if (name==='radio:message') heard.push(info);}}}, rounds);
  radio.network = true;
  const call = {type:'radio',player:sender.id,team:'OPS',command:'enemyspot',origin:terrace,ping:true};
  radio.networkTeam = 'MRC';
  radio.event(call);
  radio.update(1);
  assert.equal(heard.length,0);
  radio.networkTeam = 'OPS';
  radio.event(call);
  radio.update(.1);
  assert.equal(heard[0].sender,sender);
  assert.equal(heard[0].zone,'Terrasse des Flocons');
  assert.equal(heard[0].text,'Hostile in sight!');
});

test('host validates radio IDs, limits each seat, and resolves visible targets and objectives', () => {
  const game = createFrimasSimulation({humans:['OPS-0','OPS-1','MRC-0'],teamSizes:{OPS:2,MRC:1}});
  const [sender,ally,enemy] = game.state.players;
  const ping = {radio:'ping',yaw:0,pitch:0};
  const calls = () => game.state.events.filter(e=>e.type==='radio');
  for (const radio of ['planted','grenade','__proto__','',0,null,{id:'go'},['roger']]) {
    assert.throws(()=>game.validateInput(sender.id,{radio}),TypeError);
  }
  sender.position = {x:46,y:6,z:15};
  enemy.position = {x:46,y:6,z:20};
  ally.position = {x:46,y:6,z:17};
  game.step({[sender.id]:ping});
  assert.equal(calls().length,0,'teammate blocks hostile ping');
  ally.position.x = 45;
  sender.visionBlockedUntil = 10;
  game.step({[sender.id]:ping});
  assert.equal(calls().length,0,'blind players cannot spot a target');
  sender.visionBlockedUntil = 0;
  game.step({[sender.id]:ping,[ally.id]:{radio:'report'}});
  game.step({[sender.id]:{radio:'go'},[ally.id]:{radio:'enemyspot'}});
  assert.deepEqual(calls().map(e=>[e.player,e.command]),[[sender.id,'enemyspot'],[ally.id,'report']]);
  for (let i=0;i<150;i++) game.step();
  sender.position = {...terrace};
  enemy.position = {...crypt};
  game.step({[sender.id]:{...ping,pitch:-Math.PI/2}});
  assert.equal(calls().length,2,'cannot spot an enemy through the floor');
  sender.position = {x:16,y:6.5,z:19};
  game.step({[sender.id]:ping});
  assert.equal(calls().length,3);
  assert.equal(calls()[2].command,'go');
  assert.deepEqual(calls()[0].origin,{x:46,y:6,z:15});
});
