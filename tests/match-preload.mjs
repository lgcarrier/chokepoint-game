import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { installMatchPreload, matchArtPlan, prepareSets } from '../engine/sprites/match-preload.js';
import { CP_WEAPON_DATA } from '../engine/combat/arsenal.js';

const roster = JSON.parse(readFileSync(new URL('../assets/vintage/roster.json',import.meta.url)));
const firearms = Object.keys(CP_WEAPON_DATA.guns);
const viewKey = (skin, id) => skin + '/' + id;

test('all 16 fixed operator sheets are distinct, valid and independent of the player choice', () => {
  const plan = matchArtPlan(roster,firearms,'gi_7','OPS',viewKey);
  assert.equal(new Set(plan.actors).size,16);
  for (const key of plan.actors) {
    const [skin,id] = key.split('-');
    assert(roster.heldItems[skin].includes(id));
  }
  assert.equal(plan.views.length,24);
  assert.deepEqual(plan.actors,matchArtPlan(roster,firearms,'red_cell','MRC',viewKey).actors);
});

test('asset progress reflects completed sets, with at most four at once and one retry', async () => {
  let running = 0, peak = 0, attempts = 0;
  const reports = [];
  const jobs = Array.from({length:13},(_,i)=>({phase:'operators',load:async () => {
    peak = Math.max(++running,peak);
    await new Promise(resolve => setImmediate(resolve));
    running--;
    if (!i && ++attempts === 1) throw Error('Temporary failure');
  }}));
  assert.equal(await prepareSets(jobs,({done})=>reports.push(done)),true);
  assert.equal(peak,4);
  assert.equal(attempts,2);
  assert.deepEqual(reports,Array.from({length:14},(_,i)=>i));
});

test('cancellation prevents queued work and readiness',async () => {
  const c = new AbortController();
  let n = 0;
  const jobs = Array.from({length:18},()=>({load:async signal=>{
    n++;
    c.abort();
    assert(signal.aborted);
  }}));
  assert.equal(await prepareSets(jobs,null,c.signal),false);
  assert.equal(n,1);
});

test('a team change reuses common sheets, and only warms the new sleeves once',async () => {
  const operator = {skin:'gi_7',team:'OPS'};
  const G = {cp:{firearms},vintageAssets:{operator},params:{}};
  const actors = [],views = [];
  installMatchPreload(G,{getRoster:async()=>roster,viewKey,
    prefetchHeld:async key=>actors.push(key),prefetchView:async key=>views.push(key)});
  const first = G.vintageAssets.prepareUniform();
  assert.equal(first,G.vintageAssets.prepareUniform());
  assert(await first);
  assert.equal(G.vintageAssets.prepareUniform(),undefined);
  Object.assign(operator,{team:'MRC',skin:'red_cell'});
  assert(await G.vintageAssets.prepareUniform());
  assert.equal(actors.length,16);
  assert.equal(views.length,48);
  assert(views.slice(24).every(k=>k.startsWith('red_cell/')));
});
