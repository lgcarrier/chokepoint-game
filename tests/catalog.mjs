import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir, stat } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { worlds } from '../maps/official/worlds.js';
import '../match-rules.js';

const root = new URL('../', import.meta.url);
const catalog = JSON.parse(await readFile(new URL('registry.json', root), 'utf8'));
const official = [
  'abyss', 'aurora', 'basilique', 'bastion', 'bayou', 'beton', 'caldera', 'canopy', 'chasm', 'cloister', 'dry-dock',
  'ferry', 'frontenac', 'gorge', 'isotope', 'kowloon', 'line42', 'marquee', 'medina', 'monsoon', 'nightshift',
  'nocturne', 'proving-grounds', 'rig09', 'ruelle', 'sandstone', 'spillway', 'sugar-shack', 'switchback', 'tarmac', 'whiteout', 'yokocho'
];

test('Official maps have a single scene entry point, bounds and cover art', async () => {
  const dirs = await readdir(new URL('maps/official/', root), {withFileTypes:true});
  assert.deepEqual(dirs.filter(d => d.isDirectory()).map(d => d.name).sort(), official);
  assert.deepEqual(catalog.map(m => m.id).sort(), official);
  assert.deepEqual(Object.keys(worlds).sort(), official);
  for (const map of catalog) {
    const {id, names, image} = map;
    assert.ok(names.en && names.fr, id);
    const [x0,x1,z0,z1] = worlds[id].bounds;
    assert.ok(x0 < x1 && z0 < z1, id);
    assert.equal(image, 'assets/launcher/vintage-maps/' + id + '.jpg');
    assert.equal(map.vintageImage, image);
    for (const file of [image, 'maps/official/' + id + '/' + (map.package ? id+'.cpmap' : 'scene.js')]) {
      assert.ok((await stat(new URL(file, root))).isFile(), file);
    }
  }
});

test('All 117 missions link to the common game page and declare their objectives', () => {
  const urls = new Set();
  const counts = {defusal:0, hostage:0, vip:0, solo:0, practice:0};
  for (const map of catalog) {
    assert.ok(map.variants.length > 0, map.id);
    const modes = new Set(map.variants.map(v => v.id));
    for (const v of map.variants) {
      assert.equal(v.url, 'chokepoint.html?map=' + map.id + '&variant=' + v.id);
      assert.ok(!urls.has(v.url), v.url);
      urls.add(v.url);
      if (v.id === 'practice') {
        assert.equal(map.id, 'proving-grounds');
        counts.practice++;
      } else if (v.group === 'solo') {
        assert.ok(['OPS','MRC'].includes(v.side), v.url);
        assert.ok(modes.has(v.objective), v.url);
        assert.ok(v.names.en && v.names.fr && v.briefing.en && v.briefing.fr, v.url);
        for (const lang of ['en','fr']) assert.ok(v.summary[lang].trim() && v.summary[lang] !== v.briefing[lang],v.url);
        counts.solo++;
      } else {
        assert.ok(['defusal','hostage','vip'].includes(v.id), v.url);
        assert.equal(v.id, v.group);
        counts[v.group]++;
      }
    }
  }
  assert.equal(urls.size, 117);
  assert.deepEqual(counts, {defusal:30, hostage:25, vip:3, solo:58, practice:1});
});

test('Next mission follows localized map order, wraps and skips training and local maps', t => {
  const list = [...catalog,{...catalog[0],mod:true,id:'mod-example'}];
  globalThis.document = {baseURI:'https://example.org/index.html'};
  globalThis.location = new URL(document.baseURI);
  t.after(() => { delete globalThis.document; delete globalThis.location; });
  for (const lang of ['en','fr']) {
    const missions = CPMapLinks.missions(list,lang);
    assert.equal(new Set(missions.map(m => m.map.id)).size,29);
    assert.equal(missions.length,58);
    assert.equal(new Set(missions.map(m => m.variant.summary[lang])).size,58);
    for (const [i,{map,variant}] of missions.entries()) {
      const next = missions[(i+1)%missions.length];
      if (i) assert.ok(map.names[lang].localeCompare(missions[i-1].map.names[lang],lang)>=0);
      const url = CPMapLinks.nextMissionURL(list,{id:map.id,variant:variant.id},lang);
      assert.equal(url.searchParams.get('map'),next.map.id);
      assert.equal(url.searchParams.get('variant'),next.variant.id);
      assert.equal(url.searchParams.get('rules'),'chokepoint');
    }
    assert.equal(CPMapLinks.nextMissionURL(list,{id:'proving-grounds',variant:'practice'},lang),null);
  }
});

test('Replay identifiers match the package version and the bundled bot policy', async () => {
  const entry = await readFile(new URL('engine/start.js', root), 'utf8');
  const pkg = JSON.parse(await readFile(new URL('package.json', root), 'utf8'));
  const model = await readFile(new URL('assets/ml/bots-v3-b.bin', root));
  const hash = createHash('sha256').update(model).digest('hex');
  assert.ok(entry.includes("window.CPGameplayBuild = 'chokepoint-" + pkg.version + "'"));
  assert.ok(entry.includes("window.CPBotModelHash = '" + hash + "'"));
});
