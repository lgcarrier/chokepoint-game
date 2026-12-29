import assert from 'node:assert/strict';
import test from 'node:test';
import registry from '../registry.json' with { type: 'json' };
import { plan, summarize } from '../tools/solo-validation.mjs';

test('all official solo missions get paired bot runs except the human practice range', () => {
  const tasks = plan();
  const registered = tasks.filter(t => t.key === t.map+'/'+t.variant);
  const missions = Map.groupBy(registered, t => t.key);
  const keys = registry.flatMap(m=>m.variants.map(v=>m.id+'/'+v.id));
  assert.deepEqual(new Set(missions.keys()),new Set(keys));
  assert.equal(registered.length,2*keys.length-1);
  assert.equal(tasks.length,registered.length+2);
  assert.equal(missions.get('proving-grounds/practice').length,1);
  for (const [key,runs] of missions) {
    for (const run of runs) {
      const url = new URL(run.url,'http://127.0.0.1/');
      assert.equal(url.searchParams.get('map')+'/'+url.searchParams.get('variant'),key);
    }
    if (runs[0].mode === 'practice') continue;
    assert.deepEqual(runs.map(t => t.policy),['scripted','ml']);
    assert.deepEqual({...runs[0], policy:'ml'},runs[1]);
    assert(['defusal','vip','hostage'].includes(runs[0].mode));
  }
});

test('the Proving Grounds scrimmage gets two bot runs without replacing the practice inventory check', () => {
  const tasks = plan({filter:'proving-grounds'});
  assert.equal(tasks.length,3);
  const paired = plan({scrimmage:true});
  assert.deepEqual(tasks.filter(t => t.policy),paired);
  assert.deepEqual(paired.map(t => t.policy),['scripted','ml']);
  for (const t of paired) {
    const q = new URL(t.url,'http://127.0.0.1/').searchParams;
    assert.equal(t.mode,'defusal');
    assert.equal(q.get('variant'),'practice');
    assert.equal(q.get('scrimmage'),'1');
  }
  assert.equal(plan({filter:'proving-grounds/practice'}).length,1);
});

test('reruns can target a map, a single side-locked mission and a reproducible asymmetric roster', () => {
  const tasks = plan({filter:'frontenac/frontenac_crypt_read,proving-grounds/practice',ops:1,mrc:4,rounds:2,seed:19});
  assert.equal(tasks.length,3);
  for (const {ops,mrc,rounds,seed,mode} of tasks.filter(t => t.policy)) {
    assert.deepEqual([ops,mrc,rounds,seed,mode],[1,4,1,19,'defusal']);
  }
  assert.equal(plan({filter:'frontenac/defusal',rounds:2})[0].rounds,2);
  assert.throws(() => plan({filter:'frontenac,missing'}),/Unknown/);
});

function round(reason, winner, events, ticks, ms, stalledSeconds) {
  return {number:1, reason, winner, events, movement:{requestedMovementSeconds:50, stalledSeconds},
    performance:{ticks, ms, p95Ms:2, overBudget:1}};
}

test('reports keep objective events separate from wins, weight timings by ticks and flag sustained stalls', () => {
  const [scripted,ml] = plan({filter:'frontenac/defusal'});
  const summary = summarize([
    {...scripted, rounds:[
      round('elimination','MRC',{planted:1},600,600,0.4),
      round('bomb defused','OPS',{planted:1,defused:1},1200,300,3)
    ]},
    {...ml, rounds:[
      round('bomb exploded','MRC',{planted:1},600,720,0),
      round('timeout','OPS',{},600,780,0)
    ]}
  ]);
  const s = summary.groups.scripted;
  assert.equal(s.performance.meanStepMs,.5);
  assert.equal(s.performance.overBudget,2);
  assert.equal(summary.mlMinusScripted.meanStepMsDelta,.75);
  assert.deepEqual(s.wins,{OPS:1,MRC:1});
  assert.deepEqual(s.objectives,{completed:1,completionRate:.5,bombsPlanted:2,hostagesRescued:0});
  assert.deepEqual(s,summary.groups['scripted/frontenac/defusal']);
  assert.equal(summary.warnings.length,1);
  assert.equal(summary.warnings[0].stalledSeconds,3);
});

test('VIP exits are grouped and incomplete runs never give a policy comparison', () => {
  const [a,b,c,d] = plan({filter:'marquee/vip,marquee/hostage'});
  const summary = summarize([
    {...a,rounds:[round('VIP extracted · north','OPS',{},900,900,0)]},
    {...b,rounds:[round('VIP held until timeout','MRC',{},900,700,0)]},
    {...c,rounds:[round('hostages rescued','OPS',{hostageRescued:4},700,500,0)]},
    {...d,error:'simulation failed'}
  ]);
  assert.equal(summary.groups.scripted.objectives.completed,2);
  assert.equal(summary.groups.scripted.objectives.hostagesRescued,4);
  assert.equal(summary.groups['scripted/vip'].reasons['VIP extracted'],1);
  assert.equal(summary.groups.ml.objectives.completed,0);
  assert.equal(summary.failed,1);
  assert.equal(summary.missions,1);
  assert.equal(summary.mlMinusScripted,null);
});

test('a rebuild mid-run invalidates timing comparisons', () => {
  const results = plan({filter:'frontenac/defusal'}).map((task,i) => ({
    ...task,build:'build-'+i,rounds:[round('elimination','OPS',{},950,550,0)]
  }));
  const summary = summarize(results);
  assert.equal(summary.builds.length,2);
  assert.equal(summary.mlMinusScripted,null);
});
