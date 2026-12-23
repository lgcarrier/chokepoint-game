import assert from 'node:assert/strict';
import test from 'node:test';
import '../engine/rules/simulation.js';
import '../engine/rules/buy.js';
import '../engine/rules/demolition.js';
import '../engine/rules/vip.js';
import { Vector3 } from '../vendor/three/three.module.min.js';
import { createGrenadeSimulation } from '../engine/simulation/equipment.js';
import { resolveRoundDamage } from '../engine/simulation/round.js';
import { MATCH_ROUND_CONFIG } from '../engine/rules/config.js';

const modes = ['defusal', 'hostage', 'vip'];
const sides = ['OPS', 'MRC', 'spectator'];
const opposite = { OPS:'MRC', MRC:'OPS', spectator:'spectator' };
const point = (x,z) => ({ x, y:0, z });
const box = z => ({ min:{ x:-6, y:-1, z:z-2 }, max:{ x:6, y:2, z:z+2 } });
const spawns = z => Array.from({ length:5 }, (_,i) => point(2*i-4, z));
const map = {
  spawns: { OPS:spawns(-20), MRC:spawns(20) },
  buyZones: { OPS:[box(-20)], MRC:[box(20)] },
  sites: { A:box(0) }, siteGoals: { A:point(0,0) },
  hostages: [-3,-1,1,3].map(x => point(x,12)),
  rescueGoal: point(0,-12), rescueZones: [box(-12)],
  vipSpawn: point(0,-17), exits: { S:{ goal:point(0,-12), zone:box(-12) } },
};

function create(mode, playerTeam, teamSizes, playerRole, config = MATCH_ROUND_CONFIG) {
  return CZ.createMatch({ config, map, mode, seed:18, playerTeam, teamSizes, playerRole });
}

function verifyOpening(match, sizes, side, humanVip = false) {
  const { players, phase } = match.state;
  assert.equal(phase, 'freeze');
  assert.equal(players.length, sizes.OPS + sizes.MRC);
  assert.equal(new Set(players.map(p => p.id)).size, players.length);
  const human = match.getPlayer('human');
  assert.deepEqual(players.filter(p => p.human).map(p => p.team), side === 'spectator' ? [] : [side]);
  for (const team of ['OPS','MRC']) {
    const squad = match.alive(team);
    assert.equal(squad.length, sizes[team]);
    squad.forEach((p,i) => {
      const vip = humanVip && p === human;
      assert.deepEqual(p.position, vip ? map.vipSpawn : map.spawns[team][i]);
      assert.equal(p.health, match.config.health);
    });
  }
  if (side === 'spectator') {
    assert(!human);
    assert.equal(match.canBuy('human'), false);
  } else if (!humanVip) {
    assert.equal(human.money, match.config.mp_startmoney);
    assert.equal(human.armor, 0);
    assert.equal(match.canBuy('human'), true);
    assert.equal(match.buy('human','ballistic_vest'), true);
    assert.equal(human.armor, match.config.armor);
    assert.equal(match.buy('human','ballistic_vest'), false);
    assert.equal(human.money, match.config.mp_startmoney - match.config.items.ballistic_vest.price);
  }
}

// Isolate the rules from level geometry. Move the actors into interaction
// range and let each mode complete the objective and award the round itself.
function completeObjective(match, mode, humanVip = false) {
  const { state, config } = match;
  const objective = state.objective;
  assert.equal(objective.kind, mode);
  match.tick(1/60, {}, state.freezeRemaining);
  assert.equal(state.phase, 'live');
  const ops = match.alive('OPS')[0];
  if (mode === 'defusal') {
    const carrier = match.getPlayer(objective.carrier);
    assert(carrier.alive && carrier.team === 'MRC');
    carrier.position = { ...map.siteGoals.A };
    match.mode.update(config.plantTime, { [carrier.id]:{ interact:true } });
    assert.equal(state.phase, 'planted');
    assert.equal(objective.site, 'A');
    ops.position = { ...objective.position };
    match.mode.update(config.defuseTime, { [ops.id]:{ interact:true } });
    assert.equal(objective.resolution, 'defused');
  } else if (mode === 'hostage') {
    assert.deepEqual(objective.hostages.map(h => h.position), map.hostages);
    for (const h of objective.hostages) {
      assert.equal(h.health, config.hostageHealth);
      assert.equal(h.leader, null);
      ops.position = { ...h.position };
      match.mode.update(config.hostageUseTime, { [ops.id]:{ interact:true, hostageId:h.id } });
      assert.equal(h.leader, ops.id);
      ops.position = { ...map.rescueGoal };
      match.mode.update(CZ.distance(h.position, ops.position) / config.hostageSpeed, {});
      assert.equal(h.rescued, true);
    }
  } else {
    const vip = objective.vip;
    assert(vip.alive && vip.isVip && !vip.rescued);
    assert.deepEqual(vip.position, map.vipSpawn);
    assert.equal(vip === match.getPlayer('human'), humanVip);
    if (!humanVip) {
      const leader = match.getPlayer(vip.leader);
      assert(leader.alive && leader.team === 'OPS');
      leader.position = { ...map.rescueGoal };
    }
    vip.position = { ...map.rescueGoal };
    match.mode.update(1/60, {});
    assert.equal(objective.exit, 'S');
  }
  assert.equal(state.phase, 'roundEnd');
  assert.equal(state.winner, 'OPS');
}

for (const mode of modes) for (const side of sides) {
  test(`Solo ${mode} · ${side} · all 25 opening rosters, objectives and halftime swaps`, () => {
    for (let OPS = 1; OPS <= 5; OPS++) for (let MRC = 1; MRC <= 5; MRC++) {
      const sizes = Object.freeze({ OPS, MRC });
      const match = create(mode, side, sizes);
      const { state } = match;
      const swapped = state.players.map(p => [p.id, p.human, opposite[p.team]]);
      verifyOpening(match, sizes, side);
      completeObjective(match, mode);
      state.round = match.config.mp_halftime;
      match.tick(1/60, {}, state.endRemaining);
      assert.equal(state.round, match.config.mp_halftime + 1);
      assert.deepEqual(state.score, { OPS:0, MRC:1 });
      assert.deepEqual(state.players.map(p => [p.id, p.human, p.team]), swapped);
      verifyOpening(match, { OPS:MRC, MRC:OPS }, opposite[side]);
      completeObjective(match, mode);
      assert.deepEqual(state.score, { OPS:1, MRC:1 });
    }
  });
}

test('a playable VIP uses one OPS seat and hands the role to a companion after the swap', () => {
  const match = create('vip', 'OPS', { OPS:1, MRC:5 }, 'vip');
  verifyOpening(match, { OPS:1, MRC:5 }, 'OPS', true);
  completeObjective(match, 'vip', true);
  match.state.round = match.config.mp_halftime;
  match.tick(1/60, {}, match.state.endRemaining);
  verifyOpening(match, { OPS:5, MRC:1 }, 'MRC');
  assert(!match.getPlayer('human').isVip);
  completeObjective(match, 'vip');
});

test('omitted sizes keep full defaults, the local bot quota and spectator behavior', () => {
  for (const mode of modes) for (const side of sides)
    verifyOpening(create(mode, side), { OPS:5, MRC:5 }, side);
  const config = { ...MATCH_ROUND_CONFIG, bot_quota:3 };
  verifyOpening(create('defusal', undefined, undefined, undefined, config), { OPS:2, MRC:2 }, 'OPS');
  verifyOpening(create('defusal', 'spectator', undefined, undefined, config), { OPS:5, MRC:5 }, 'spectator');
  verifyOpening(create('defusal', 'MRC', { OPS:1, MRC:5 }, undefined, config), { OPS:1, MRC:5 }, 'MRC');
});

test('local roster sizes reject invalid shapes and out-of-range or non-numeric counts', () => {
  const invalid = [null, false, '1v5', [], {}, { OPS:1 }, { MRC:5 }, { ops:1, mrc:5 }, { OPS:1, MRC:5, extra:0 }];
  for (const team of ['OPS','MRC']) for (const n of [0,-1,1.5,6,NaN,Infinity,'2',true,undefined])
    invalid.push({ OPS:2, MRC:3, [team]:n });
  for (const sizes of invalid) for (const side of sides)
    assert.throws(() => create('defusal', side, sizes), RangeError);
});

test('a delayed grenade keeps its thrower and controller through a handoff', () => {
  for (const controlled of [true,false]) {
    const match = CZ.createMatch({ config:MATCH_ROUND_CONFIG, map, mode:'defusal', seed:18,
      playerTeam:'OPS', teamSizes:{OPS:2,MRC:1},
      hooks:{ statsOwner:(actor,{humanThrow})=>(humanThrow ?? actor.human) ? 'human' : actor.id } });
    match.tick(1/60,{},match.state.freezeRemaining);
    const [actor] = match.alive('OPS').filter(p=>!p.human);
    const [target] = match.alive('MRC');
    actor.human = controlled;
    const simulation = createGrenadeSimulation({
      physics:{raycast:()=>null,groundHeight:()=>-100}, ownerBlind:()=>false, humanThrow:id=>match.getPlayer(id).human,
      event(){},
      blast(pos,damage,radius,type,ownerId,blind,humanThrow) {
        assert.equal(ownerId,actor.id);
        assert.equal(humanThrow,controlled);
        resolveRoundDamage(match,target,5,ownerId,{type,hitgroup:'generic',humanThrow});
      },
    });
    const p = simulation.spawnGrenade('frag_grenade',new Vector3(),new Vector3(0,0,1),null,actor.id);
    actor.human = !controlled;
    simulation.update(p.remaining+.01);
    const stats = match.state.weaponStats;
    assert(stats[controlled?'human':actor.id].frag_grenade.damage>0);
    assert(!stats[controlled?actor.id:'human']?.frag_grenade);
  }
});
