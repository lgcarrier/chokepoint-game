// Node entry point. No browser, local web server or dist/ required.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { cpus } from 'node:os';
import { pathToFileURL } from 'node:url';
import { setTimeout as sleep } from 'node:timers/promises';
import { parseArgs } from 'node:util';
import { createFrimasSimulation, TICK_RATE } from '../engine/simulation/frimas.js';

const read = path => readFileSync(new URL('../' + path, import.meta.url));

function loadV3B() {
  const manifest = JSON.parse(read('assets/ml/bots-v3-b.json'));
  const bytes = read('assets/ml/bots-v3-b.bin');
  const digest = createHash('sha256').update(bytes).digest('hex');
  // The ML browser runner pins exactly this field when evaluating a candidate.
  const pin = /window\.CPBotModelHash\s*=\s*'([a-f0-9]{64})'/.exec(read('engine/start.js'))?.[1];
  if (digest !== pin || digest !== manifest.sha256) throw Error('V3-B fingerprint mismatch');
  const kernel = CPBotInference.create(manifest, bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length));
  return { manifest, kernel };
}

export function createNodeMatch({seed = 18, policy = 'scripted', humans = [], onEquipment} = {}) {
  if (!['scripted', 'ml'].includes(policy)) throw RangeError('Expected --policy scripted or ml');
  return createFrimasSimulation({ seed, model:policy === 'ml' ? loadV3B() : null, humans, onEquipment });
}

const budget = 1000 / TICK_RATE;
const ms = n => Number(n.toFixed(3));
export function timing(samples) {
  samples.sort((a,b) => a-b);
  const p = fraction => ms(samples[Math.ceil(fraction * samples.length)-1]);
  return { p50:p(.50), p95:p(.95), p99:p(.99), max:p(1), overBudget:samples.filter(n=>n>budget).length };
}

async function main() {
  const {values} = parseArgs({options:{
    seed:{type:'string', default:'18'}, policy:{type:'string', default:'scripted'},
    humans:{type:'string'},inputs:{type:'string'},
    rounds:{type:'string'}, realtime:{type:'boolean', default:false},
  }});
  const rounds = values.rounds === undefined ? Infinity : Number(values.rounds);
  if (values.rounds !== undefined && (!Number.isInteger(rounds) || rounds < 1 || rounds > 30))
    throw RangeError('Expected --rounds between 1 and 30');
  const humans = values.humans?.split(',') ?? [];
  const inputs = values.inputs ? JSON.parse(readFileSync(values.inputs,'utf8')) : {};
  if (!inputs || typeof inputs!=='object' || Array.isArray(inputs) ||
      Object.keys(inputs).some(t=>!Number.isSafeInteger(+t) || +t<1 || String(+t)!==t)) {
    throw TypeError('Expected a JSON object keyed by positive tick numbers');
  }
  const begin = performance.now();
  const game = createNodeMatch({seed:Number(values.seed), policy:values.policy, humans});
  const samples = [], results = [];
  const start = performance.now();
  let peakLag = 0;
  while (game.state.phase !== 'matchEnd' && results.length < rounds) {
    // The simulation receives only fixed steps. Cap synchronous catch-up
    // work per turn and yield instead of skipping deadlines or stretching dt.
    let steps = 1;
    if (values.realtime) {
      const debt = (performance.now()-start)/budget - game.tick;
      if (debt < 1) {
        await sleep(Math.max(1, Math.floor((1-debt)*budget)));
        continue;
      }
      peakLag = Math.max(peakLag, debt-1);
      steps = Math.min(5, Math.floor(debt));
    }
    for (let i=0; i<steps; i++) {
      if (game.tick >= 180*30*TICK_RATE) throw Error('Exceeded full-match deadline');
      const before = performance.now();
      const {phase,round,winner,reason,score} = game.step(inputs[game.tick+1]);
      samples.push(performance.now()-before);
      if (phase === 'roundEnd' && round > results.length) {
        results.push({round, tick:game.tick, winner, reason, score:{...score}});
        if (round >= rounds) break;
      }
      if (phase === 'matchEnd') break;
    }
    if (steps === 5) await sleep(0);
  }
  const elapsedMs = performance.now()-start;
  const {policy} = game.diagnostics();
  console.log(JSON.stringify({
    map:'frontenac', variant:'defusal', seed:game.seed, policy:values.policy, players:game.state.players.length,
    humans:game.state.players.filter(p=>p.human).map(({id,team,kills,deaths,points})=>
      ({id,team,kills,deaths,points,weapons:game.state.weaponStats[id] ?? {}})),
    node:process.version, cpu:cpus()[0].model, realtime:values.realtime, hz:TICK_RATE,
    setupMs:ms(start-begin), elapsedMs:ms(elapsedMs), simulatedSeconds:game.tick/TICK_RATE,
    ticks:game.tick, phase:game.state.phase, score:game.state.score, tickMs:timing(samples),
    peakLagMs:values.realtime ? ms(peakLag*budget) : undefined, rssMiB:Math.round(process.memoryUsage().rss/1048576),
    model:policy?.model, inference:policy?.backend, results,
  }, null, 2));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(error => { console.error(error); process.exitCode = 1; });
}
