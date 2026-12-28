import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createOperatorComparison} from '../tools/operators/compare.mjs';
import {anchor,band,loadout,paintingCache,paintingURL} from '../engine/sprites/inspector-operator-paintings.js';

test('D8 roster works without the legacy archive, while legacy comparisons fail explicitly',async t=>{
  const root=await mkdtemp(join(tmpdir(),'d8-comparison-'));
  t.after(()=>rm(root,{recursive:true,force:true}));
  await writeFile(join(root,'chokepoint.html'),'<head></head>');
  await assert.rejects(createOperatorComparison(root,root),{code:'ENOENT'});
  const server=await createOperatorComparison(root,root,true,true);
  function request(path){
    const url=new URL(path,'http://localhost');
    const res={
      writeHead(status,headers){this.status=status;this.headers=headers;return this},
      end(body){this.body=body}
    };
    assert(server.page({method:'GET'},res,url.pathname,url.searchParams));
    return res;
  }
  for(const path of ['/','/play']){
    const redirect=request(path+'?roster=1');
    assert.equal(redirect.status,302);
    const live=request(redirect.headers.Location);
    assert.equal(live.status,200);
    assert.match(live.body,/inspector-operator-roster\.js/);
    assert.doesNotMatch(live.body,/inspector-operator-painted\.js|name="operator-c"/);
    const legacy=request(path);
    assert.equal(legacy.status,503);assert.match(legacy.body,/Missing original operator archive/);
  }
  assert.equal(server.asset('/__original/roster.json'),null);
  const archive=join(root,'output/whole-operators/original');
  await mkdir(join(archive,'roster'),{recursive:true});
  await writeFile(join(archive,'roster.json'),JSON.stringify({OPS:['gi_7'],MRC:[],heldItems:{gi_7:[]}}));
  await assert.rejects(createOperatorComparison(root,root,true),/Missing original operator gi_7/);
});

test('D8 live matches use the actual variant and complete action tick',()=>{
  const base={skin:'gi_7',clip:'runReload',item:'kestrel_m4',atlas:'gi_7-kestrel_m4_suppressed'};
  assert.equal(loadout(base),'kestrel_m4_suppressed');
  assert.equal(loadout({...base,atlas:'gi_7-unarmed'}),null);
  assert.equal(loadout({...base,atlas:'gi_7'}),null);
  assert.equal(loadout({...base,atlas:'gi_7',clip:'death'}),'unarmed');
  assert.equal(loadout({...base,atlas:'gi_7-unarmed',clip:'objective'}),'unarmed');
  assert.equal(loadout({...base,atlas:'gi_7-ballistic_shield_falcon_50',item:'ballistic_shield'}),'ballistic_shield_falcon_50');
  const record={skin:base.skin,item:loadout(base),ready:new Set(['runReload/level/3/22','runReload/top/0/22'])};
  assert.equal(paintingURL(record,'runReload','level',3,22,true),'/__d8/detail/gi_7/kestrel_m4_suppressed/runReload/level/3/22.png');
  assert.equal(paintingURL(record,'runReload','top',6,22,false),'/__d8/frames/gi_7/kestrel_m4_suppressed/runReload/top/0/22.png');
  for(const params of [['run','level',3,6],['runReload','level',3,6],['runReload','level',4,22],['runReload','above',3,22]])
    assert.equal(paintingURL(record,...params),null);
});

test('D8 camera bands use hysteresis and a gait-specific centre',()=>{
  const angle=(degrees,previous)=>band(degrees*Math.PI/180,previous);
  assert.equal(angle(33),'level');
  assert.equal(angle(33,'above'),'above');
  assert.equal(angle(-65,'bottom'),'bottom');
  assert.equal(angle(-65,'below'),'below');
  assert.equal(angle(72,'above'),'top');
  assert.deepEqual([1,2,3,4].map(tick=>anchor('death',tick)),[.81,.63,.32,.32]);
  for(const clip of ['crouchJumpFire','raisedCrouchWalk','objectiveRaisedKneeling','objective'])assert.equal(anchor(clip,1),.63);
  for(const clip of ['idle','jump','objectiveLowStanding'])assert.equal(anchor(clip,1),.92);
});

test('D8 decodes are deduplicated, bounded, and discarded on teardown',async()=>{
  const pending=new Map(),calls=[],disposed=[];
  const cache=paintingCache(url=>new Promise((resolve,reject)=>{
    calls.push(url);
    pending.set(url,{ok:()=>resolve({url,dispose(){disposed.push(url)}}),fail:reject});
  }),2,1);
  const draw=(...urls)=>{
    const result=urls.map(cache.get);
    cache.flush();return result;
  };
  assert.deepEqual(draw('a','a','b',null),[null,null,null,null]);
  draw('a','b');
  assert.deepEqual(calls,['a']);
  pending.get('a').ok();await Promise.resolve();
  assert.equal(draw('a','c')[0].url,'a');
  assert.deepEqual(calls,['a','c']);
  pending.get('c').fail();await Promise.resolve();
  for(let i=0;i<100;i++)draw('c');
  assert(cache.failed('c'));assert.deepEqual(calls,['a','c']);
  for(const url of ['d','e']){
    draw(url);pending.get(url).ok();await Promise.resolve();
  }
  assert.deepEqual(disposed,['a']);
  draw('f');
  cache.dispose();
  pending.get('f').ok();await Promise.resolve();
  assert.deepEqual(disposed,['a','d','e','f']);
  assert.equal(cache.get('f'),null);
});
