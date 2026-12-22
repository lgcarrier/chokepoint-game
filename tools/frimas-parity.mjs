// Compare the Node simulation to independent manual-clock browser traces.
// Store compact fingerprints in Git. Keep full browser traces in output/.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { createTrace } from './frimas-reference.cjs';
import { createNodeMatch, timing } from './frimas-headless.mjs';
import { TICK_RATE } from '../engine/simulation/frimas.js';

const fixture = new URL('../tests/fixtures/frimas-rounds.json',import.meta.url);
export const expected = () => JSON.parse(readFileSync(fixture, 'utf8'));
const fingerprint = trace => createHash('sha256').update(JSON.stringify(trace)).digest('hex');

function readCapture(dir, policy, seed, full) {
  const name = (full ? 'match-' : '') + policy + '-' + seed + '.json';
  return JSON.parse(readFileSync(join(dir, name), 'utf8'));
}

function summarize(seed, policy, trace, equipment) {
  const details = trace.rounds
    ? {score:trace.score, rounds:trace.rounds.length, equipment:fingerprint(equipment)}
    : {winner:trace.winner, reason:trace.reason};
  return {seed, policy, ticks:trace.ticks, ...details, sha256:fingerprint(trace)};
}

function baseline(dir) {
  const cases = [], matches = [];
  let build, browser;
  for (const policy of ['scripted','ml']) {
    const seeds = policy === 'scripted' ? Array.from({length:30},(_,i)=>i+1) : [1,2,18];
    for (const full of [false,true]) {
      for (const seed of full ? [18] : seeds) {
        const r = readCapture(dir, policy, seed, full);
        build ??= r.build;
        browser ??= r.browser;
        assert.deepEqual([r.build, r.browser, r.seed, r.policy, r.botMode], [build,browser,seed,policy,'tactical']);
        if (full) assert.ok(r.equipment.length && r.trace.rounds.length >= 16);
        (full ? matches : cases).push(summarize(seed, policy, r.trace, r.equipment));
      }
    }
  }
  return {build, browser, cases, matches};
}

export function verifyRun(reference, dir) {
  const {seed, policy} = reference;
  const full = !!reference.rounds;
  const trace = createTrace(), samples = [];
  const game = createNodeMatch({seed, policy, onEquipment:full ? trace.onEquipment : undefined});
  trace.record(0,game.state);
  const end = full ? 'matchEnd' : 'roundEnd';
  const limit = 180*TICK_RATE*(full ? 30 : 1);
  while (game.state.phase !== end && game.tick < limit) {
    const start = performance.now();
    game.step();
    samples.push(performance.now()-start);
    trace.record(game.tick,game.state);
  }
  assert.equal(game.state.phase, end);
  const result = full ? trace.matchResult() : trace.result();
  if (full) {
    assert.equal(result.events.filter(e=>e.type==='sideswap').length,1);
    assert.equal(result.score.OPS+result.score.MRC,result.rounds.length);
    assert.ok(Math.max(result.score.OPS,result.score.MRC)===16 || result.rounds.length===30);
    game.step();
    assert.equal(game.tick, result.ticks, 'Terminal match must stay stopped');
  }
  if (dir) {
    const saved = readCapture(dir,policy,seed,full);
    assert.deepEqual(JSON.parse(JSON.stringify(result)), saved.trace);
    if (full) assert.deepEqual(trace.equipment,saved.equipment);
  }
  assert.deepEqual(summarize(seed,policy,result,trace.equipment), reference);
  const stats = game.diagnostics();
  assert.ok(stats.combat.shots > 0 && stats.ai.metrics.heard > 0);
  if (policy === 'ml') assert.ok(stats.policy.applied > 0 && stats.policy.peakBatch === 10);
  else assert.equal(stats.policy, null);
  return {result, equipment:trace.equipment, tickMs:timing(samples)};
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const {values} = parseArgs({options:{
    baseline:{type:'string'}, compare:{type:'string'}, match:{type:'boolean'},
    policy:{type:'string',default:'scripted'},
  }});
  if (!['scripted','ml','all'].includes(values.policy)) throw RangeError('Expected --policy scripted, ml or all');
  if (values.baseline) console.log(JSON.stringify(baseline(values.baseline), null, 2));
  else {
    const {build,browser,cases,matches} = expected();
    const runs = (values.match ? matches : cases).filter(r=>values.policy==='all' || values.policy===r.policy);
    assert.ok(runs.length);
    console.log('Checking '+values.policy+' on Node '+process.version+' against Chrome '+browser);
    let failures = 0;
    for (const entry of runs) {
      try {
        const {result,equipment,tickMs} = verifyRun(entry,values.compare);
        console.log(JSON.stringify({seed:entry.seed,policy:entry.policy,ticks:result.ticks,events:result.events.length,
          snapshots:result.snapshots.length,score:result.score,equipment:equipment.length,tickMs}));
      } catch (error) {
        failures++;
        console.error(entry.policy,entry.seed,error.message.slice(0,1600));
        if (entry.policy==='ml') console.error('For V3-B runtime differences see docs/frimas-headless.md');
      }
    }
    const unit = values.match ? 'matches' : 'rounds';
    console.log(runs.length-failures+'/'+runs.length+' Frimas '+unit+' matched Chromium build '+build);
    if (failures) process.exitCode = 1;
  }
}
