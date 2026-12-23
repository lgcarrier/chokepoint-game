// Run against a served solo build. Use --jobs=1 for timing comparisons on an idle machine.
// Example: npm run test:solo:all -- --filter frontenac/defusal,proving-grounds --rounds 3
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { chromium } from 'playwright';
import registry from '../registry.json' with { type: 'json' };

export function plan({filter = '', scrimmage = false, seed = 18, rounds = 1, ops = 5, mrc = 5} = {}) {
  assert(!scrimmage || !filter,'Use --scrimmage or --filter, not both');
  const filters = new Set(filter ? filter.split(',') : []);
  if (scrimmage) filters.add('proving-grounds/scrimmage');
  const missions = registry.flatMap(map => map.variants.map(variant => ({
    map:map.id, variant:variant.id, key:map.id + '/' + variant.id, url:variant.url,
    mode:variant.objective || variant.id, singleRound:!!variant.side
  })));
  // Scrimmage reuses the practice map and variant. Give it a distinct test
  // key while retaining the registry identity for launch and coverage checks.
  const range = missions.find(m => m.key === 'proving-grounds/practice');
  missions.push({...range, key:'proving-grounds/scrimmage', mode:'defusal', url:range.url+'&scrimmage=1'});
  for (const value of filters) {
    assert(missions.some(m => m.key === value || m.map === value), 'Unknown mission or map ' + value);
  }
  return missions.filter(m => !filters.size || filters.has(m.map) || filters.has(m.key))
    .flatMap(m => m.mode === 'practice' ? [{...m, seed}] :
      ['scripted','ml'].map(policy => ({...m, seed, policy, rounds:m.singleRound ? 1 : rounds, ops, mrc})));
}

function stats(rounds) {
  const sum = fn => rounds.reduce((s,r) => s + fn(r),0);
  const wins = team => rounds.filter(r => r.winner === team).length;
  const reasons = {};
  for (const r of rounds) {
    const reason = r.reason.split(' · ')[0];
    reasons[reason] = (reasons[reason] || 0) + 1;
  }
  const ticks = sum(r => r.performance.ticks), ms = sum(r => r.performance.ms);
  const requested = sum(r => r.movement.requestedMovementSeconds);
  const stalled = sum(r => r.movement.stalledSeconds);
  const completed = sum(r => Number(/^(bomb exploded|bomb defused|hostages rescued|VIP extracted|VIP intercepted)/.test(r.reason)));
  return {
    rounds:rounds.length, wins:{OPS:wins('OPS'), MRC:wins('MRC')}, opsWinRate:wins('OPS')/rounds.length,
    reasons, objectives:{completed, completionRate:completed/rounds.length,
      bombsPlanted:sum(r => r.events.planted || 0), hostagesRescued:sum(r => r.events.hostageRescued || 0)},
    movement:{requestedSeconds:requested, stalledSeconds:stalled, stalledRatio:requested ? stalled/requested : null,
      routeFailures:sum(r => r.movement.routeFailures || 0)},
    performance:{ticks, meanStepMs:ms/ticks, worstRoundP95Ms:Math.max(...rounds.map(r => r.performance.p95Ms)),
      overBudget:sum(r => r.performance.overBudget)}
  };
}

export function summarize(runs) {
  const passed = runs.filter(r => !r.error), grouped = {}, warnings = [];
  const builds = [...new Set(passed.map(r => r.build).filter(Boolean))];
  const failedKeys = new Set(runs.filter(r => r.error).map(r => r.key));
  const covered = passed.filter(r => !failedKeys.has(r.key));
  for (const run of passed.filter(r => r.policy)) {
    for (const round of run.rounds) {
      const {requestedMovementSeconds:requested, stalledSeconds:stalled} = round.movement;
      // AI counters exclude intentional waits and the first 0.8 s of each stall.
      if (stalled >= 4 || (stalled >= 1 && stalled >= .05 * requested)) {
        warnings.push({key:run.key, policy:run.policy, round:round.number, stalledSeconds:stalled});
      }
      for (const group of [run.policy, run.policy+'/'+run.mode, run.policy+'/'+run.key]) {
        (grouped[group] ||= []).push(round);
      }
    }
  }
  const groups = Object.fromEntries(Object.entries(grouped).map(([k,v]) => [k,stats(v)]));
  const complete = !failedKeys.size && builds.length <= 1;
  const compare = (a,b) => ({
    meanStepMsDelta:b.performance.meanStepMs - a.performance.meanStepMs,
    opsWinRateDelta:b.opsWinRate - a.opsWinRate,
    objectiveRateDelta:b.objectives.completionRate - a.objectives.completionRate
  });
  return {
    builds, maps:new Set(covered.map(r => r.map)).size,
    missions:new Set(covered.filter(r => r.key === r.map+'/'+r.variant).map(r => r.key)).size,
    passed:passed.length, failed:runs.length-passed.length, warnings, groups,
    mlMinusScripted:complete && groups.scripted && groups.ml ? compare(groups.scripted,groups.ml) : null
  };
}

// Runs inside Chromium. Advance the real solo simulation one tick at a time.
// Measure the step itself, excluding draws, startup, and test diagnostics.
async function simulate({map, variant, mode, seed, policy, rounds, ops, mrc}) {
  const view = window.__spectator, g = window.__G, match = g.matchRounds;
  const check = (ok, message) => { if (!ok) throw Error(message); };
  view.manual(true);
  view.draw();
  await view.ready();
  const level = window.__CHOKEPOINT_MAP;
  check(level.id === map && level.variant === variant && match.mode === mode, 'Wrong mission');
  if (variant === 'practice') check(level.scrimmage, 'Missing practice scrimmage');
  check(view.state().neutral && match.rules === 'chokepoint' && !match.human, 'Expected neutral spectator');
  const start = match.diagnostics();
  check(start.seed === seed && start.botMode === 'tactical', 'Wrong seed or bot setting');
  let events = {};
  g.events.on('match:roundEvent', ({type}) => { events[type] = (events[type] || 0) + 1; });
  const results = [];
  for (let number = 1; number <= rounds; number++) {
    events = {};
    const s = match.state;
    const count = team => s.players.filter(p => p.team === team && !p.human).length;
    check(s.round === number && count('OPS') === ops && count('MRC') === mrc, 'Unexpected round or roster');
    const before = {...s.score}, timings = [], initial = s.players.map(p => ({...p.position}));
    let moved = 0;
    for (let tick = 0; tick < 300 * 60 && s.phase !== 'roundEnd'; tick++) {
      const t = performance.now();
      view.step(1);
      timings.push(performance.now() - t);
      if (tick % 60 === 0) {
        let mobile = 0;
        s.players.forEach(({position:{x,y,z}},i) => {
          check(Number.isFinite(x+y+z), 'Invalid player position');
          if (Math.hypot(x-initial[i].x,z-initial[i].z) > 1) mobile++;
        });
        moved = Math.max(moved,mobile);
        if (tick % 1200 === 0) await new Promise(resolve => setTimeout(resolve,0));
      }
    }
    check(s.phase === 'roundEnd' && ['OPS','MRC'].includes(s.winner) && s.reason &&
      s.score[s.winner] === before[s.winner] + 1, 'Missing result or score after round ' + number);
    check(moved, 'No bot moved more than one metre');
    const {requestedMovementSeconds, stalledSeconds, stallsByRole, stallsByState, stallSamples, routeFailures} =
      match.ai.diagnostics().roundMetrics;
    check(Number.isFinite(stalledSeconds + requestedMovementSeconds), 'Missing movement counters');
    const ms = timings.reduce((sum,t) => sum+t,0);
    timings.sort((a,b) => a-b);
    results.push({number, winner:s.winner, reason:s.reason, events, moved,
      movement:{requestedMovementSeconds, stalledSeconds, stallsByRole, stallsByState, stallSamples, routeFailures},
      performance:{ticks:timings.length, ms, meanMs:ms/timings.length,
        p95Ms:timings[Math.ceil(.95*timings.length)-1], overBudget:timings.filter(t => t > 1000/60).length}});
    if (number < rounds) {
      for (let i=0; i<600 && match.state.round === number; i++) view.step(1);
    }
  }
  view.draw();
  await view.ready();
  const d = g.botPolicy.diagnostics();
  check(d.mode === policy && !d.error, 'Policy changed or failed: ' + JSON.stringify(d));
  if (policy === 'ml') {
    check(d.seats.length === ops + mrc && d.model && d.model === window.CPBotModelHash &&
      d.predictions > 0 && d.applied > 0, 'V3-B did not control the full roster: ' + JSON.stringify(d));
  }
  check(!Object.values(g.matchQA.errors).some(Boolean), JSON.stringify(g.matchQA.errors));
  return {rounds:results, controller:d, build:window.CPGameplayBuild, mapHash:level.hash};
}

// Practice has no teams or AI. Exercise its actual inventory and Vintage assets.
async function practice() {
  const g = window.__G, {inventory, cpEquipment:gear, cp, weapon} = g;
  const check = (ok, message) => { if (!ok) throw Error(message); };
  check(g.provingDrills && window.__CHOKEPOINT_MAP.variant === 'practice' &&
    g.visual.stats.equipment.style === 'vintage', 'Missing practice range or Vintage presentation');
  const frames = window.__frames, firearms = cp.firearms;
  check(firearms.length === 24 && inventory.state().owned.length === firearms.length, 'Incomplete arsenal');
  const verifySprite = async id => {
    const d = cp.diagnostics;
    for (let i=0; i<20; i++) {
      await new Promise(requestAnimationFrame);
      if (d.frame?.startsWith(id+'/')) break;
    }
    // C4 uses its objective atlas, not the registered firearm atlas.
    const overlay = document.getElementById('vintage-weapon');
    check(d.activeWeapon === 'vintage/'+id && d.frame?.startsWith(id+'/') && !overlay.hidden &&
      (!firearms.includes(id) || d.vintage.registered), 'Missing sprite for '+id+' ('+d.frame+')');
  };
  for (const id of firearms) {
    check(await inventory.select(id) && inventory.active === id && weapon.ammo === weapon.magSize &&
      weapon.magSize > 0 && weapon.reserve > 0, 'Invalid weapon or ammunition for '+id);
    await verifySprite(id);
    check(inventory.takeAmmoFor(id) && weapon.ammo === weapon.magSize-1 &&
      inventory.reloadAmmoFor(id) && weapon.ammo === weapon.magSize, 'Magazine regression for '+id);
  }
  const held = ['combat_knife','frag_grenade','stun_grenade','smoke_grenade','c4','ballistic_shield'];
  for (const id of held) {
    check(await gear.select(id) && gear.active === id, 'Cannot equip '+id);
    await verifySprite(id);
  }
  check(await inventory.select(firearms[0]) && inventory.canHandle && !gear.active, 'Cannot resume firearm');
  const grants = ['ballistic_vest','vest_helmet','defusal_kit','nvg'];
  const kit = gear.state().defusal_kit;
  for (const id of grants) check(await gear.select(id), 'Cannot use '+id);
  const state = gear.state();
  check(state.armor === 100 && state.helmet && state.defusal_kit !== kit && state.nvg &&
    await gear.select('nvg') && !gear.nightVisionOn, 'Armor, kit or night vision regression');
  check(window.__frames > frames && !state.error && !inventory.state().error && !cp.diagnostics.errors.length,
    'Practice stopped or equipment failed');
  return {firearms, equipment:[...held,...grants], build:window.CPGameplayBuild};
}

async function exercise(context, base, task) {
  const page = await context.newPage();
  const errors = new Set();
  page.on('pageerror', error => errors.add(error.message));
  page.on('console', msg => { if (msg.type()==='error') errors.add(msg.text()); });
  page.on('response', res => { if (res.status()>=400) errors.add(res.status()+' '+res.url()); });
  const url = new URL(task.url,base);
  const {seed, policy, ops, mrc} = task;
  const params = {seed, q:'low', dynres:0, look:'drag', ...(policy &&
    {policy, ops, mrc, dbg:1, spectator:1, manual:1, cam:'fpv', rules:'chokepoint', bots:'tactical'})};
  for (const [key,value] of Object.entries(params)) url.searchParams.set(key,value);
  let timer;
  async function play() {
    const response = await page.goto(url.href,{waitUntil:'domcontentloaded'});
    assert(response.ok(), 'Mission unavailable');
    if (policy) {
      await page.waitForFunction(() => window.__fatal || window.__spectator?.state().active);
    } else {
      await page.locator('#boot').waitFor({state:'hidden'});
      await page.locator('[data-s=title] [data-act=deploy]').click();
      await page.waitForFunction(() => window.__fatal || window.__G?.game?.state === 'playing' &&
        !window.__G.inventory?.state()?.busy && window.__G.cp?.diagnostics.ready);
    }
    assert.equal(await page.evaluate(() => window.__fatal),null);
    const data = await page.evaluate(policy ? simulate : practice, task);
    assert.deepEqual(await page.evaluate(() => window.__errors),[]);
    assert.deepEqual([...errors],[]);
    return data;
  }
  try {
    const deadline = new Promise((_,reject) => {
      timer = setTimeout(() => reject(Error('Mission timed out')), 120000 * (task.rounds || 1));
    });
    return {...task, ...await Promise.race([play(),deadline])};
  } catch (error) {
    return {...task, error:[error.message,...errors].join('\n').slice(0,1500)};
  } finally {
    clearTimeout(timer);
    await page.close();
  }
}

async function main() {
  const {values} = parseArgs({options:{
    filter:{type:'string'}, seed:{type:'string',default:'18'}, rounds:{type:'string',default:'1'},
    ops:{type:'string',default:'5'}, mrc:{type:'string',default:'5'},
    jobs:{type:'string',default:process.env.CHOKEPOINT_JOBS || '4'},
    report:{type:'string',default:'output/solo-validation/report.json'},
    scrimmage:{type:'boolean'}, help:{type:'boolean',short:'h'}
  }});
  if (values.help) {
    console.log([
      'npm run test:solo:all -- [options]',
      'Set CHOKEPOINT_URL to the served solo build (default http://127.0.0.1:8768/).',
      'Default run covers all missions, practice inventory and Proving Grounds scrimmage.',
      '  --filter MAP[,MAP/VARIANT...]  Run selected maps or missions',
      '  --scrimmage                   Run only the Proving Grounds scrimmage',
      '  --seed N                      Match seed (default 18)',
      '  --rounds N                    Consecutive rounds, 1–15 (single-round missions always play once)',
      '  --ops N --mrc N               Players per side, 1–5 (default 5 each)',
      '  --jobs N                      Parallel pages, 1–16 (default 4, use 1 for timing)',
      '  --report FILE                 JSON output (default output/solo-validation/report.json)'
    ].join('\n'));
    return;
  }
  for (const [key,max] of Object.entries({seed:0xffffffff,rounds:15,ops:5,mrc:5,jobs:16})) {
    const n = Number(values[key]);
    assert(Number.isInteger(n) && n>=1 && n<=max, 'Expected --'+key+' between 1 and '+max);
    values[key] = n;
  }
  const base = new URL('./',process.env.CHOKEPOINT_URL || 'http://127.0.0.1:8768/');
  const tasks = plan(values), runs = [];
  const browser = await chromium.launch({channel:process.env.CHROME_CHANNEL || 'chrome'});
  let done = 0, next = 0;
  async function worker() {
    const context = await browser.newContext({viewport:{width:960,height:540}});
    context.setDefaultTimeout(90000);
    while (next < tasks.length) {
      const index = next++, task = tasks[index];
      const run = runs[index] = await exercise(context,base,task);
      const result = run.error || (run.policy ? run.rounds.map(r => r.winner+' '+r.reason).join(', ') :
        run.firearms.length+' firearms, '+run.equipment.length+' equipment');
      console.log('['+(++done)+'/'+tasks.length+']',run.key,run.policy || '',result);
    }
    await context.close();
  }
  try {
    await Promise.all(Array.from({length:Math.min(values.jobs,tasks.length)}, worker));
  } finally { await browser.close(); }
  const summary = summarize(runs);
  await mkdir(dirname(values.report), {recursive:true});
  await writeFile(values.report, JSON.stringify({values,summary,runs},null,2)+'\n');
  const {groups,...overview} = summary;
  console.log(JSON.stringify({...overview, scripted:groups.scripted, ml:groups.ml},null,2));
  console.log('Report:',values.report);
  if (summary.builds.length > 1) console.error('The build changed during validation. Rerun against one build.');
  if (summary.failed || summary.builds.length > 1) process.exitCode = 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
