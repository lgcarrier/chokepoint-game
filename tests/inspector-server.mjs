import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdtemp, mkdir, rm, symlink, utimes, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createCandidatePreview } from '../tools/inspector-candidates.mjs';

const game = fileURLToPath(new URL('../',import.meta.url));
const statusPath = '/__candidate/status.json', prefix = '/__candidate/assets/vintage/';
const pistol = 'pistols/B/rh_45_covert.json', shield = 'weapons/ballistic_shield_rh_45_covert.webp';

async function fixture(t) {
  const root = await mkdtemp(join(tmpdir(),'chokepoint-candidate-'));
  t.after(() => rm(root,{recursive:true,force:true}));
  const art = join(root,'art'), bake = join(art,'build/bake');
  const assets = join(bake,'assets/vintage'), report = join(bake,'report.json');
  const preview = createCandidatePreview(game,art);
  async function request(path, {method='GET', headers={}, query={}}={}) {
    const req = {method,socket:{localPort:8768},headers:{host:'127.0.0.1:8768',...headers}};
    const res = {
      headers:{},
      setHeader(name,value) { this.headers[name] = value; },
      writeHead(code,values) { this.code = code; Object.assign(this.headers,values); return this; },
      end(data) { this.body = data?.toString(); }
    };
    await preview(req,res,path,new URLSearchParams(query));
    assert.equal(res.headers['Cache-Control'],'no-store');
    assert.equal(res.headers['Cross-Origin-Resource-Policy'],'same-origin');
    return res;
  }
  async function status() {
    const res = await request(statusPath);
    assert.equal(res.code,200);
    return JSON.parse(res.body);
  }
  async function put(path) {
    const file = join(assets,path);
    await mkdir(dirname(file),{recursive:true});
    await writeFile(file,'candidate '+path);
  }
  const bakeReport = items => writeFile(report,JSON.stringify({mode:'bake',items}));
  return {request,status,put,assets,report,bakeReport};
}

test('only a complete nine-operator bake serves the five practice-only defuse pairs', async t => {
  const {request,status,put,report} = await fixture(t);
  const practice = ['jackal_crew','red_cell','free_rifles','cold_front','vip'];
  const files = practice.flatMap(id => ['json','webp'].map(ext => 'equipment/'+id+'/defuse-c4.'+ext));
  const other = ['equipment/vip/defuse.json','equipment/unknown/defuse-c4.json','equipment/vip/defuse-c4.png'];
  for (const path of [...files,...other]) await put(path);
  const bake = (preview,files,differences=[]) => writeFile(report,JSON.stringify({
    mode:'bake',preview,items:{'defuse-c4':{files,differences}}
  }));
  for (const preview of ['defuse',undefined]) {
    await bake(preview,19);
    assert.deepEqual((await status()).defuseOperators,practice);
    for (const path of files) assert.equal((await request(prefix+path)).code,200);
    for (const path of other) assert.equal((await request(prefix+path)).code,404);
  }
  for (const args of [['defuse',9],[undefined,9],['defuse',19,['missing equipment/vip/defuse-c4.json']]]) {
    await bake(...args);
    assert.equal((await status()).defuseOperators,undefined);
    for (const path of files) assert.equal((await request(prefix+path)).code,404);
  }
});

test('Only complete nine-operator C4 bakes expose the five additional practice outfit pairs', async t => {
  const {request,status,put,report} = await fixture(t);
  const practice = ['gi_7','sonder_9','c_squadron','navtac','vip'];
  const files = practice.flatMap(id => ['json','webp'].map(ext => 'equipment/'+id+'/c4.'+ext));
  const other = ['equipment/vip/c4.png','equipment/unknown/c4.json','equipment/vip/c4-source.webp'];
  for (const path of [...files,...other]) await put(path);
  const bake = (preview,files) => writeFile(report,JSON.stringify({
    mode:'bake',preview,items:{c4:{files,differences:[]}}
  }));
  for (const preview of ['c4',undefined]) {
    await bake(preview,19);
    assert.deepEqual((await status()).c4Operators,practice);
    for (const path of files) assert.equal((await request(prefix+path)).code,200);
    for (const path of other) assert.equal((await request(prefix+path)).code,404);
  }
  for (const args of [['c4',9],[undefined,9]]) {
    await bake(...args);
    assert.equal((await status()).c4Operators,undefined);
    for (const path of files) assert.equal((await request(prefix+path)).code,404);
  }
});

test('Candidate routes follow completed jobs across missing, changed, partial and failed bakes', async t => {
  const {request,status,put,report,bakeReport} = await fixture(t);
  assert.equal((await status()).available,false);
  for (const file of [pistol,shield,'practice/c4.png','uniforms/gi_7.png','ui/c4-overlay.json']) await put(file);
  await writeFile(report,'{');
  assert.equal((await status()).available,false);
  const exact = {differences:[]};
  await bakeReport({rh_45_covert:{differences:['changed '+pistol]},ballistic_shield_rh_45_covert:exact,practice:exact});
  const build = await status();
  assert.deepEqual(build.items,['ballistic_shield_rh_45_covert','practice','rh_45_covert']);
  assert.equal(build.available,true);
  assert.equal((await status()).revision,build.revision);
  assert.equal((await request(prefix+pistol,{query:{v:build.revision}})).body,'candidate '+pistol);
  assert.equal((await request(prefix+'practice/c4.png')).headers['Content-Type'],'image/png');
  assert.equal((await request(prefix+'uniforms/gi_7.png')).code,200);
  assert.equal((await request(prefix+'ui/c4-overlay.json')).code,200);
  const head = await request(prefix+shield,{method:'HEAD'});
  assert.equal(head.headers['Content-Type'],'image/webp');
  assert.equal(head.body,undefined);
  await utimes(report,1000,1000);
  assert.notEqual((await status()).revision,build.revision);
  assert.equal((await request(prefix+pistol,{query:{v:build.revision}})).code,409);

  // All original files still exist. A failed job and an older, unselected
  // job must both be inaccessible while the new practice job is available.
  await bakeReport({rh_45_covert:{differences:['rh_45_covert failed (private details)']},practice:exact});
  const partial = await status();
  assert.deepEqual(partial.items,['practice']);
  assert.deepEqual(partial.failed,['rh_45_covert']);
  assert.ok(!JSON.stringify(partial).includes('private details'));
  assert.equal((await request(prefix+pistol)).code,404);
  assert.equal((await request(prefix+shield)).code,404);
  assert.equal((await request(prefix+'practice/c4.png')).code,200);
});

test('Only same-origin loopback requests for recognized first-person files reach the private bake', async t => {
  const {request,put,assets,bakeReport} = await fixture(t);
  for (const file of [pistol,'ui/portraits.png','pistols/B/unreleased.json','build/bake/report.json']) await put(file);
  await bakeReport({rh_45_covert:{differences:[]},unreleased:{differences:[]}});
  for (const headers of [{host:'elsewhere.test:8768'}, {origin:'http://localhost:8768'},
      {origin:'null'}, {'sec-fetch-site':'cross-site'}, {'sec-fetch-site':'same-site'}]) {
    assert.equal((await request(statusPath,{headers})).code,403);
    assert.equal((await request(prefix+pistol,{headers})).code,403);
  }
  const headers = {origin:'http://127.0.0.1:8768','sec-fetch-site':'same-origin'};
  assert.equal((await request(prefix+pistol,{headers})).code,200);
  for (const path of ['ui/portraits.png','pistols/B/unreleased.json','build/bake/report.json',
      '../report.json','../../reference/sha256.json','/etc/passwd','pistols/B/../B/rh_45_covert.json'])
    assert.equal((await request(prefix+path)).code,404);
  assert.equal((await request('/__candidate/report.json')).code,404);
  await symlink(join(assets,'ui/portraits.png'),join(assets,'pistols/B/rh_45_covert.webp'));
  await assert.rejects(request(prefix+'pistols/B/rh_45_covert.webp'),/symbolic link/);
  await symlink(join(assets,'pistols/B'),join(assets,'pistols/C'));
  await assert.rejects(request(prefix+'pistols/C/rh_45_covert.json'),/symbolic link/);
});
