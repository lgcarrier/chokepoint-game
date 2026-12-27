import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {test} from 'node:test';
import {CP_WEAPON_DATA} from '../engine/combat/arsenal.js';
import {isSniper, scopeLevels} from '../engine/combat/firearms.js';
import {createInspectorCatalog, createCandidateCatalog, matchingAction} from '../engine/sprites/inspector-catalog.js';

const root = new URL('../assets/vintage/', import.meta.url);
const json = url => JSON.parse(readFileSync(url,'utf8'));

test('defuse comparisons use the approved nine views and pair the original MRC sheet by time', async () => {
  const assets = {async viewMetadata(key) { return json(new URL(key+'.json',root)); }};
  const views = [
    {skin:'red_cell',team:'MRC',variant:'defuse',key:'equipment/red_cell/defuse-c4'},
    {skin:'red_cell',team:'MRC',variant:'defuse_training',key:'equipment/red_cell/defuse'},
    {skin:'vip',team:'vip',variant:'defuse',key:'equipment/vip/defuse-c4'}
  ].map(v => ({...v,id:'defuse'}));
  const active = {items:['defuse-c4'],failed:[],defuseOperators:['red_cell','vip']};
  const game = await createCandidateCatalog({views},assets,active);
  assert.equal(game.actions.length,12);
  const original = {items:['defuse-c4','defuse'],failed:[]};
  const {views:[mrc,vip],actions} = await createCandidateCatalog(game,assets,original);
  assert.equal(actions.length,10); // only one copy of the original MRC sheet
  assert.equal(mrc.key,'equipment/red_cell/defuse');
  assert.equal(mrc.source.key,'equipment/red_cell/defuse-c4');
  assert.match(vip.problem,/no defuse view/);
  const withoutKit = mrc.actions.find(a => a.id === 'nokit_full');
  const {frameMap} = matchingAction(mrc,withoutKit);
  assert.equal(frameMap.length,53);
  assert.ok(frameMap.every((frame,i) => frame >= 0 && frame < 197 && (!i || frame >= frameMap[i-1])));
  assert.equal(frameMap.at(-1),196);
  const kit = mrc.actions.find(a => a.id === 'kit_full');
  assert.equal(matchingAction(mrc,kit).frameMap.length,29); // equal counts, different durations
  assert.throws(() => matchingAction(mrc,mrc.actions.find(a => a.id === 'kit_in')),/no matching/);
  const partial = await createCandidateCatalog(game,assets,{items:['defuse-c4'],failed:[]});
  assert.equal(partial.actions.length,0);
});

test('painted C4 practice candidates keep the original view and compare by plant progress', async () => {
  const practice = {id:'plant', count:20, duration:3000, durations:Array(20).fill(150)};
  const source = {id:'c4',variant:'c4',skin:'vip',key:null,actions:[practice]};
  const game = {views:[source]};
  const names = [];
  const assets = {async viewMetadata(key) {
    names.push(key);
    return json(new URL(key+'.json',root));
  }};
  const report = {items:['c4'],failed:[]};
  assert.equal((await createCandidateCatalog(game,assets,report)).actions.length,0);
  const candidate = await createCandidateCatalog(game,assets,{...report,c4Operators:['vip']});
  const [view] = candidate.views;
  assert.deepEqual(names,['equipment/vip/c4']);
  assert.equal(source.key,null);
  const plant = view.actions.find(a => a.id === 'plant');
  assert.equal(plant.count,17);
  const match = matchingAction(view,plant);
  assert.equal(match.frameMap.length,17);
  assert.deepEqual(match.frameMap.slice(0,3),[0,2,5]);
  assert.equal(match.frameMap.at(-1),19);
  assert.equal(practice.frameMap,undefined);

  // A frozen Phase 1 bake has the opposite layout after promotion.
  const restored = await createCandidateCatalog(candidate,assets,{items:['practice','c4'],failed:[]});
  const legacy = restored.views[0];
  assert.equal(legacy.key,null);
  assert.equal(view.key,'equipment/vip/c4');
  const back = matchingAction(legacy,legacy.actions.find(a => a.id === 'plant'));
  assert.equal(back.frameMap.length,20);
  assert.deepEqual(back.frameMap.slice(0,5),[0,0,1,1,2]);
  assert.equal(back.frameMap.at(-1),15);
  assert.equal((await createCandidateCatalog(candidate,assets,report)).actions.length,0);
  assert.throws(() => matchingAction(view,view.actions.find(a => a.id === 'release')), /no matching/);
});

test('candidate clips have independent timings and only pair with corresponding game frames', async () => {
  const original = {id:'idle', count:2, durations:[50,50]};
  const production = {views:[
    {skin:'gi_7',id:'c4',variant:'c4',key:null,actions:[original]},
    {skin:'gi_7',id:'defuse',variant:'defuse',key:'equipment/gi_7/defuse-c4'},
    {skin:'gi_7',id:'defuse',variant:'defuse_training',key:'equipment/gi_7/defuse'},
    {skin:'gi_7',id:'rh_45_covert',variant:'rh_45_covert',key:'pistols/B/rh_45_covert'}
  ]};
  const reads = [];
  const assets = {async viewMetadata(key) {
    reads.push(key);
    if (key === 'equipment/gi_7/defuse') throw Error('Bad manifest');
    return {clips:{idle:[{},{}]},frameDurationsMs:{idle:[25,80]}};
  }};
  const {views, actions} = await createCandidateCatalog(production, assets,
    {items:['practice','defuse'],failed:['defuse-c4']});
  assert.deepEqual(reads, ['practice/c4','equipment/gi_7/defuse']);
  assert.match(views[1].problem,/failed/);
  assert.match(views[2].problem,/Bad manifest/);
  assert.match(views[3].problem,/does not include/);
  assert.equal(actions.length,1);
  assert.equal(actions[0].duration,105);
  assert.equal(matchingAction(views[0],actions[0]), original);
  assert.deepEqual(original.durations,[50,50]);
  assert.throws(() => matchingAction(views[0],{id:'idle',count:3}), /Frame counts differ/);
  assert.throws(() => matchingAction(views[0],{id:'newclip'}), /no matching/);
});

// Compare with the disk inventory, independently of viewKey. This catches
// newly shipped variants even if nobody remembered to wire them to a menu.
function sheetsOnDisk() {
  const sheets = new Map();
  for (const file of readdirSync(fileURLToPath(root), {recursive:true})) {
    if (!file.endsWith('.json')) continue;
    const sheet = json(new URL(file,root));
    if (sheet.hudSize) sheets.set(file.slice(0,-5), sheet);
  }
  return sheets;
}

test('The animation inspector covers every first-person sheet and clip without decoding images', async t => {
  const sheets = sheetsOnDisk(), reads = new Set();
  const globals = {
    location:new URL('../inspector.html',import.meta.url),
    async fetch(url) {
      assert.ok(url.href.startsWith(root.href) && url.pathname.endsWith('.json'),url.href);
      assert.ok(!reads.has(url.href), 'Repeated fetch: '+url.href);
      reads.add(url.href);
      return {ok:true, json:async () => json(url)};
    }
  };
  for (const [name, value] of Object.entries(globals)) {
    const original = Object.getOwnPropertyDescriptor(globalThis,name);
    globalThis[name] = value;
    t.after(() => {
      if (original) Object.defineProperty(globalThis,name,original);
      else delete globalThis[name];
    });
  }
  const {VintageAssets} = await import('../engine/sprites/atlas.js');
  const {operators, views, actions, passive} = await createInspectorCatalog(VintageAssets);
  const roster = await VintageAssets.getRoster();
  assert.deepEqual(operators.map(op => op.id), [...roster.OPS,...roster.MRC,...roster.special]);
  assert.deepEqual(new Set(views.map(view => view.key || 'practice/c4')), new Set(sheets.keys()));
  assert.equal(reads.size, sheets.size+1); // one roster and one request per distinct sheet
  assert.deepEqual(actions, views.flatMap(view => view.actions));
  assert.equal(new Set(actions.map(action => action.key)).size, actions.length);
  assert.equal(new Set(views.map(v => v.skin+'/'+v.variant)).size, views.length);
  const guns = Object.keys(CP_WEAPON_DATA.guns);
  for (const {id:skin, team} of operators) {
    const choices = views.filter(view => view.skin === skin);
    assert.deepEqual(new Set([...choices,...passive].map(v => v.id)), new Set([
      ...guns,...VintageAssets.equipment,'c4','defuse'
    ]));
    const shields = choices.filter(v => v.id === 'ballistic_shield');
    assert.equal(shields.length,7);
    assert.deepEqual(shields.filter(v => v.suppressed).map(v => v.companion), ['rh_45_covert']);
    const charge = choices.find(v => v.id === 'c4');
    assert.equal(charge.key,'equipment/'+skin+'/c4');
    assert.equal(charge.actions.reduce((sum, a) => sum+a.count,0),41);
    const defuse = choices.find(v => v.variant === 'defuse');
    assert.equal(defuse.key,'equipment/'+skin+'/defuse-c4');
    assert.equal(defuse.actions.reduce((sum,a) => sum+a.count,0),240);
    assert.equal(choices.some(v => v.variant === 'defuse_training'), team !== 'vip');
  }
  assert.deepEqual(passive.map(p => p.id), ['ballistic_vest','vest_helmet','defusal_kit','nvg']);
  assert.equal(passive.find(p => p.id === 'nvg').overlay, 'cp-nvg-screen');

  const props = new Set(['projectile','dropped','plantedOn','plantedOff','bomb_idle','bomb_defused']);
  for (const view of views) {
    const {skin, variant, team, id, companion, suppressed} = view;
    const item = variant === 'defuse_training' ? variant : id;
    assert.equal(view.key,VintageAssets.viewKey(skin,item,team,companion,suppressed));
    const sheet = sheets.get(view.key || 'practice/c4');
    const clips = view.actions.filter(action => !action.scopeLevel);
    assert.deepEqual(new Set(clips.map(a => a.id)), new Set(Object.keys(sheet.clips).filter(k => !props.has(k))));
    for (const action of view.actions) {
      const {clip, durations, duration, count, scopeLevel} = action;
      assert.equal(action.key, [skin,variant,action.id].join('/'));
      assert.ok(action.name.length && !action.name.includes('_'), action.key);
      assert.equal(count,durations.length,action.key);
      assert.ok(count && durations.every(ms => Number.isFinite(ms) && ms > 0),action.key);
      assert.equal(duration,durations.reduce((a,b)=>a+b,0),action.key);
      if (scopeLevel && isSniper(id)) {
        assert.equal(count,1);
        continue;
      }
      assert.equal(count,sheet.clips[clip].length,action.key);
      const timing = sheet.frameDurationsMs?.[clip];
      if (timing) assert.deepEqual(durations,timing,action.key);
      if (clip === 'plant') assert.equal(duration,3000,action.key);
      if (clip === 'attach') assert.equal(duration,id === 'rh_45_covert' ? 3000 : 2000,action.key);
    }
    const scopes = view.actions.filter(a => a.scopeLevel);
    assert.deepEqual(scopes.map(a => a.fov), scopeLevels[id] || []);
    for (const [i, scope] of scopes.entries()) {
      assert.equal(scope.id, 'scope'+(i+1));
      assert.equal(scope.scopeKind,isSniper(id) ? 'sniper' : 'rifle');
      assert.equal(scope.clip,isSniper(id) ? 'idle' : 'aim');
    }
  }
  const frames = actions.reduce((sum,a) => sum+a.count,0);
  t.diagnostic(`${operators.length} operators, ${views.length} views, ${actions.length} checklist entries, ${frames} frames`);
});
