import assert from 'node:assert/strict';
import test from 'node:test';
import { createFrimasSimulation, MULTIPLAYER_RESCUE_MAPS, TICK_RATE } from '../engine/simulation/frimas.js';
import { hostageSpacing } from '../engine/bots/rescue.js';

const ops='OPS-0', merc='MRC-0';
const options={mapId:'sugar-shack',variant:'hostage',teamSizes:{OPS:1,MRC:1},humans:[ops,merc]};

function live(game) {
  while (game.state.phase==='freeze' && game.tick<400) game.step();
  assert.equal(game.state.phase,'live');
}

test('Rooms default to defusal and reject unrelated mission IDs',()=>{
  const game=createFrimasSimulation();
  assert.equal(game.variant,'defusal');
  assert.equal(game.objectiveSnapshot().kind,'defusal');
  assert.equal(game.hostageTarget(ops),undefined);
  for(const variant of ['vip','gorge_church_siege',null,{},''])
    assert.throws(()=>createFrimasSimulation({variant}),/Unsupported multiplayer variant/);
});

for(const mapId of MULTIPLAYER_RESCUE_MAPS) {
  test(mapId+' hosts its official Rescue mission with mixed human and bot seats',()=>{
    const game=createFrimasSimulation({...options,mapId,teamSizes:{OPS:2,MRC:2}});
    const {objective,players}=game.state;
    assert.equal(game.variant,'hostage');
    assert.equal(objective.kind,'hostage');
    assert.equal(objective.hostages.length,['abyss','gorge','ruelle','beton','caldera','aurora','monsoon','medina'].includes(mapId)?2:4);
    assert.equal(new Set(objective.hostages.map(h=>h.skin)).size,objective.hostages.length);
    assert.ok(players.every(p=>game.canBuy(p.id)&&!p.hasDefusalKit));
    assert.throws(()=>game.validateInput(ops,{buy:'defusal_kit'}),/Invalid human input/);
    assert.throws(()=>game.validateInput(ops,{hostageId:'hostage-0'}),/Invalid human input/);
    const packet=game.objectiveSnapshot();
    assert.equal(game.state.remaining,180);
    live(game);
    for(let i=0;i<24;i++)game.step({[ops]:{interact:true},[merc]:{drop:'bomb'}});
    assert.ok(players.some(p=>!p.human && p.speed>0));
    assert.ok(packet.hostages.every((h,i)=>h.hostagePose.mode==='idle' && !h.leader &&
      h.position!==objective.hostages[i].position && h.hostagePose!==objective.hostages[i].hostagePose &&
      Object.keys(h.hostagePose).sort().join()==='frame,gait,mode'));
    // Marquee's second Spec-Ops seat can already reach the dressing room.
    // The human holding E at spawn must not recruit anyone at a distance.
    for(const h of objective.hostages) {
      if(mapId==='marquee' && h.id==='hostage-0') {
        assert.equal(h.actor,'OPS-1');
        assert.ok(h.progress>0);
      } else assert.equal(h.progress,0);
    }
  });
}

// Stage only the operator at each pickup and exit. Every hostage navigates
// from the authored spawn to extraction on the host's own round clock.
const exits={
  bastion:[[46,11.35,31.2]],
  bayou:[[52,0,88]],
  canopy:[[52,0,91]],
  cloister:[[51.5,0,91]],
  kowloon:[[45,0,90]],
  marquee:[[11.6,0,65.9],[106.8,0,23]],
  nightshift:[[50,0,87]],
  nocturne:[[50,0,88]],
  rig09:[[49,-4,89]],
  switchback:[[50,0,90]],
  tarmac:[[45,0,91]],
};
for(const [mapId,zones] of Object.entries(exits)) {
  test(mapId+' lets a human recruit and extract all four hostages and resets the round',()=>{
    const game=createFrimasSimulation({...options,mapId});
    const {state}=game, leader=state.players[0], {hostages}=state.objective;
    const spawns=game.objectiveSnapshot().hostages.map(h=>h.position);
    live(game);
    for(const [i,h] of hostages.entries()) {
      Object.assign(leader.position,{...h.position,z:h.position.z+.75});
      for(let tick=0;tick<36;tick++)game.step({[ops]:{yaw:Math.PI,pitch:-.75,interact:true}});
      assert.equal(h.leader,ops,h.id+' was not recruited');
      const [x,y,z]=zones[i%zones.length];
      Object.assign(leader.position,{x,y,z});
      game.step();
      assert.equal(h.rescued,false,'The hostage must cross the threshold');
      for(let tick=0;tick<40*TICK_RATE && !h.rescued;tick++)game.step();
      assert.ok(h.rescued,h.id+' did not reach extraction');
      assert.equal(state.phase,i===hostages.length-1?'roundEnd':'live');
    }
    assert.equal(state.reason,'hostages rescued');
    assert.equal(state.score.OPS,1);
    for(let tick=0;tick<6*TICK_RATE && state.phase==='roundEnd';tick++)game.step();
    assert.equal(state.round,2);
    const next=game.objectiveSnapshot().hostages;
    assert.deepEqual(next.map(h=>h.position),spawns);
    assert.ok(next.every(h=>!h.leader && !h.rescued && !h.used));
  });
}

test('A second hostage keeps walking while shortening strides down the Frimas cliff stairs',()=>{
  const game=createFrimasSimulation({...options,mapId:'frontenac'});
  live(game);
  const {players:[leader],objective:{hostages:[front,rear]}}=game.state;
  leader.position={x:41.875,y:4.26,z:58.975};
  front.position={x:41.875,y:4.949,z:57.5};
  rear.position={x:41.875,y:5.366,z:56.608};
  front.leader=rear.leader=ops;
  const frames=new Set();
  for(let i=0;i<TICK_RATE;i++) {
    const {y,z}=rear.position;
    game.step({[ops]:{forward:1,walk:true,yaw:0}});
    assert.equal(rear.hostagePose.mode,'walk','Interrupted stride at step '+i);
    assert.ok(rear.position.z>z && rear.position.y<y);
    assert.ok(Math.hypot(front.position.x-rear.position.x,front.position.z-rear.position.z)>=hostageSpacing-1e-7);
    frames.add(rear.hostagePose.frame);
  }
  assert.deepEqual([...frames],[0,1,2,3]);
});

test('The host selects one visible captive, cancels partial use on handoff and retains completed escorts',()=>{
  const game=createFrimasSimulation(options);
  const {players:[leader,opponent],objective:{hostages}}=game.state;
  // Place two civilians in the same view cone. A client can only hold E.
  Object.assign(leader.position,{x:74,y:0,z:22});
  Object.assign(opponent.position,{x:75,y:0,z:22});
  Object.assign(hostages[0].position,{x:75,y:0,z:20.5});
  const target=hostages[1];
  live(game);
  const use={interact:true,yaw:Math.PI};
  game.step({[ops]:{...use,yaw:0},[merc]:use});
  assert.equal(game.hostageTarget(ops),undefined);
  assert.equal(game.hostageTarget(merc),undefined);
  assert.ok(hostages.every(h=>!h.progress));
  game.step({[ops]:use});
  assert.equal(game.hostageTarget(ops),target);
  assert.ok(game.canSee(ops,target.id));
  assert.ok(target.progress>0);
  assert.equal(hostages[0].progress,0);
  const partial=game.objectiveSnapshot().hostages[1];
  assert.equal(partial.actor,ops);
  game.setController(ops,'bot');
  assert.equal(target.progress,0);
  assert.equal(game.hostageTarget(ops),undefined);
  game.setController(ops,'human');
  for(let i=0;i<36;i++)game.step({[ops]:use});
  assert.equal(target.leader,ops);
  assert.equal(hostages[0].leader,null);
  assert.ok(!partial.leader && partial.progress>0);
  assert.equal(game.objectiveSnapshot().hostages[1].actor,null);
  game.setController(ops,'bot');
  game.step();
  assert.equal(target.leader,ops);
  game.setController(ops,'human');
  assert.equal(target.leader,ops);
});

test('Two near misses, separation and reassurance are reflected in host snapshots',()=>{
  const game=createFrimasSimulation(options);
  const [leader,opponent]=game.state.players;
  const spawn={...leader.position}, hall={x:74,y:0,z:21.8};
  Object.assign(leader.position,hall);
  Object.assign(opponent.position,{x:74.8,y:0,z:24});
  live(game);
  const read=()=>game.objectiveSnapshot().hostages[1];
  const use={[ops]:{yaw:Math.PI,interact:true}};
  const nearMiss={[merc]:{fire:true,yaw:Math.PI,pitch:-.1}};
  for(let i=0;i<36;i++)game.step(use);
  assert.equal(read().leader,ops);
  const paid=leader.money;
  game.step(nearMiss);
  assert.equal(read().fear,'flinch');
  for(let i=0;i<20;i++)game.step();
  game.step(nearMiss);
  assert.equal(read().fear,'cover');
  // Isolate loss of sight by moving just the operator back to spawn.
  Object.assign(leader.position,spawn);
  for(let i=0;i<3*TICK_RATE+1;i++)game.step();
  const panic=read();
  assert.equal(panic.health,100);
  assert.equal(panic.leader,null);
  assert.equal(panic.fear,'panic');
  assert.equal(panic.fearLeader,ops);
  assert.equal(panic.hostagePose.mode,'cower');
  Object.assign(leader.position,hall);
  for(let i=0;i<36;i++)game.step(use);
  assert.equal(read().leader,ops);
  assert.equal(read().fear,null);
  assert.equal(read().fearLeader,null);
  assert.equal(leader.money,paid);
});

// Exercise the authoritative controller using inputs only, with a neutral opponent.
function escortRound(mapId,route) {
  // Rooms with a custom cast pool draw Athlete without reseeding the match.
  const hostageSeed={frontenac:19,'sugar-shack':10}[mapId];
  const game=createFrimasSimulation({...options,mapId,maxRewindTicks:10,hostageSeed});
  assert.equal(game.seed,18);
  assert.equal(game.objectiveSnapshot().castSeed,hostageSeed);
  if(hostageSeed!==undefined)assert.ok(game.objectiveSnapshot().hostages.some(h=>h.skin==='athlete'));
  const {state}=game, leader=state.players[0], {hostages}=state.objective;
  const spawns=game.objectiveSnapshot().hostages.map(h=>h.position);
  game.step({[ops]:{weapon:'combat_knife'}});
  live(game);
  function step(input={}) {
    game.step({[ops]:input});
    for(const [i,h] of hostages.entries()) {
      if(h.rescued)continue;
      for(const other of hostages.slice(i+1)) {
        if(!other.rescued)assert.ok(CZ.distance(h.position,other.position)>=hostageSpacing-1e-7);
      }
    }
  }
  function follow(points,walkAt) {
    for(const [x,z] of points) {
      const until=game.tick+6*TICK_RATE;
      while(Math.hypot(leader.position.x-x,leader.position.z-z)>.45){
        if(state.phase==='roundEnd')return;
        assert.ok(game.tick<until,'Stalled approaching '+[x,z]);
        const walk=walkAt?.(leader.position) ?? false;
        step({forward:1,walk,yaw:Math.atan2(x-leader.position.x,z-leader.position.z)});
      }
    }
    for(let n=0;n<10 && state.phase==='live';n++)step();
  }
  function recruit(i,x,z) {
    const target=hostages[i];
    follow([[x,z]]);
    const yaw=Math.atan2(target.position.x-leader.position.x,target.position.z-leader.position.z);
    for(let n=0;n<36;n++)step({interact:true,yaw});
    assert.equal(target.leader,ops);
    assert.equal(target.cower,0);
  }
  route({hostages,follow,recruit});
  for(let n=0;n<5*TICK_RATE && state.phase==='live';n++)step();
  assert.equal(state.reason,'hostages rescued');
  assert.equal(state.winner,'OPS');
  assert.equal(state.events.filter(e=>e.type==='hostageRescued').length,spawns.length);
  const saved=game.objectiveSnapshot();
  for(let i=0;i<6*TICK_RATE && state.phase==='roundEnd';i++)game.step();
  assert.equal(state.round,2);
  const next=game.objectiveSnapshot().hostages;
  assert.deepEqual(next.map(h=>h.position),spawns);
  assert.equal(game.objectiveSnapshot().castSeed,hostageSeed);
  assert.ok(next.every(h=>!saved.hostages.some(prev=>prev.skin===h.skin)));
  assert.ok(next.every(h=>!h.leader && !h.rescued && !h.used));
  assert.ok(saved.hostages.every(h=>h.rescued));
}

test('Medina escorts both hostages from the riad down Spice Alley to Medina Gate and resets',()=>{
  escortRound('medina',({follow,recruit})=>{
    const bazaar=[[49,85],[49,78],[49,59],[41,59],[41,45],[43,45],[43,39.3],[48,39.3]];
    const souk=[[58,39],[66,38],[66,33.2],[65,28],[62,28],[62,13],[54,12],[50,11]];
    follow([...bazaar,...souk]);
    recruit(1,47,11.2);
    recruit(0,44,11.2);
    const tannery=[[40,13],[40.8,19],[38,21],[38,28],[30,28],[29.5,30.2],[22,31],[18,33],[18,38]];
    const alley=[[10,39],[10,68],[18,68],[18,85],[28,85.5],[43,93]];
    follow([...tannery,...alley]);
  });
});

test('Monsoon escorts both spa guests along the promenade to the arrival pier and resets',()=>{
  escortRound('monsoon',({follow,recruit})=>{
    const laundry=[[53,85],[53,61],[65,61],[69,60],[77,60],[84,57],[84,38],[83,31]];
    follow(laundry);
    recruit(1,79.5,29.5);
    recruit(0,76,28.5);
    const garden=[[79.5,26],[79.5,22],[74.6,22],[69,21],[61,21],[58.6,20],[58.6,13],[53,12.8],[47,21]];
    const promenade=[[41,19.5],[28,21],[26,29],[21,30],[21,33.5],[16,34],[17,55],[17,69],[17,85],[42,88]];
    follow([...garden,...promenade]);
  });
});

test('Aurora escorts both researchers through the heated trench to the north bunker and resets',()=>{
  escortRound('aurora',({follow,recruit})=>{
    const trench=[[48,23],[48,32],[50,41],[50,58],[50.7,71],[50,81],[50,85]];
    follow(trench);
    recruit(1,53,85.6);
    recruit(0,48,85.6);
    follow([...trench.toReversed(),[48,13]]);
  });
});

test('Caldera escorts both villagers through the lower vault to the harbor and resets',()=>{
  escortRound('caldera',({follow,recruit})=>{
    follow([[48,84],[48,68],[40,68],[40,53],[38,43],[38,31],[36,18],[39,18]]);
    recruit(0,42.7,11.6);
    recruit(1,45,11.3);
    follow([[47.8,14],[48,41],[42,43],[40,53],[40,68],[48,68],[48,88],[53,95]]);
  });
});

test('A human leads all four from Sugar Shack to extraction and starts a clean next round',()=>{
  escortRound('sugar-shack',({hostages,follow,recruit})=>{
    const path=[[63,83],[73,78],[82,74],[86,71],[86,66],[82,63],[74,63],[72,59],[73,55],
      [82,51],[82,45],[82,40],[79,35],[77.3,34],[77.3,29],[77.3,24]];
    follow(path);
    assert.ok(hostages.some(h=>h.cower>0 || h.yaw!==0));
    for(const i of [3,2,1,0])recruit(i,hostages[i].position.x,22);
    follow([[77.3,22],...path.toReversed(),[56,89]],({z})=>z>25 && z<37);
  });
});

test('Frimas escorts both pairs down the funicular to the vans and resets for round two',()=>{
  escortRound('frontenac',({follow,recruit})=>{
    const funicular=[[56,100],[63,99],[71,99],[83,99],[83,93],[83,80],[83,65],[83,50],[83,38],[83,35]];
    const courtyard=[[82,29],[81,25],[78,24],[75,23.5],[71,23],[67,23],[61,20],[55,20],
      [48,20],[39,20],[35,21],[30,22],[22,22],[18,22]];
    follow([...funicular,[87,35],[87,33.4]]);
    recruit(3,88.7,31);
    recruit(1,86.5,30.55);
    follow([[86.4,35],[83,35],...courtyard]);
    recruit(2,17,23.4);
    recruit(0,14.5,23.4);
    follow([...courtyard.toReversed(),...funicular.toReversed(),[48,106.8]]);
  });
});
