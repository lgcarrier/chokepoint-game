import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {test} from 'node:test';
import {CP_WEAPON_DATA} from '../engine/combat/arsenal.js';
import {isSniper, scopeLevels} from '../engine/combat/firearms.js';
import {createInspectorCatalog} from '../engine/sprites/inspector-catalog.js';

const root = new URL('../assets/vintage/', import.meta.url);
const json = url => JSON.parse(readFileSync(url,'utf8'));

// Compare with the disk inventory, independently of viewKey. This catches
// newly shipped variants even if nobody remembered to wire them to a menu.
function sheetsOnDisk() {
  const sheets = new Map();
  for (const file of readdirSync(fileURLToPath(root), {recursive:true})) {
    if (!file.endsWith('.json')) continue;
    const sheet = json(new URL(file,root));
    if (sheet.hudSize || file === 'practice/c4.json') sheets.set(file.slice(0,-5), sheet);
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
      ...guns,...VintageAssets.equipment,'c4',...(team === 'vip' ? [] : ['defuse'])
    ]));
    const shields = choices.filter(v => v.id === 'ballistic_shield');
    assert.equal(shields.length,7);
    assert.deepEqual(shields.filter(v => v.suppressed).map(v => v.companion), ['rh_45_covert']);
    assert.equal(choices.find(v => v.id === 'c4').key,team === 'MRC' ? 'equipment/'+skin+'/c4' : null);
    assert.equal(choices.some(v => v.variant === 'defuse_training'), team === 'OPS');
  }
  assert.deepEqual(passive.map(p => p.id), ['ballistic_vest','vest_helmet','defusal_kit','nvg']);
  assert.equal(passive.find(p => p.id === 'nvg').overlay, 'cp-nvg-screen');

  const props = new Set(['projectile','dropped','plantedOn','plantedOff','bomb_idle','bomb_defused']);
  for (const view of views) {
    const {skin, variant, team, id, companion, suppressed} = view;
    const side = variant === 'defuse_training' ? null : team;
    assert.equal(view.key,VintageAssets.viewKey(skin,id,side,companion,suppressed));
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
