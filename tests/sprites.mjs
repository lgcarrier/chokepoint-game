// Run directly with Node. The real atlas reader sees only local project files.
// The texture stand-ins inspect headers, so this check does not need a GPU.
import assert from 'node:assert/strict';
import {readFileSync, readdirSync, openSync, readSync, closeSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve, dirname, join, sep} from 'node:path';
import test from 'node:test';

const root = fileURLToPath(new URL('../assets/vintage/', import.meta.url));
const json = file => JSON.parse(readFileSync(file,'utf8'));
const dimensions = new Map();
const counts = {actors:0, gait:0, views:0, layers:0, clips:0, poses:0, rectangles:0};

function size(file) {
  if (dimensions.has(file)) return dimensions.get(file);
  const header = Buffer.alloc(30);
  const fd = openSync(file,'r');
  try { assert.equal(readSync(fd,header), header.length, file); }
  finally { closeSync(fd); }
  let width, height;
  if (file.endsWith('.webp')) {
    assert.equal(header.toString('ascii',8,16), 'WEBPVP8X', file);
    width = header.readUIntLE(24,3)+1;
    height = header.readUIntLE(27,3)+1;
  } else {
    assert.equal(header.toString('ascii',1,4), 'PNG', file);
    width = header.readUInt32BE(16);
    height = header.readUInt32BE(20);
  }
  assert.ok(width && height,file);
  const result = {width,height};
  dimensions.set(file,result);
  return result;
}

function rect(file, [x,y,w,h]) {
  const {width,height} = size(file);
  assert.ok(x >= 0 && y >= 0 && w > 0 && h > 0 && x+w <= width && y+h <= height,
    file + ' crop ' + [x,y,w,h]);
  counts.rectangles++;
}

function* walk(folder) {
  for (const entry of readdirSync(folder,{withFileTypes:true})) {
    const file = join(folder,entry.name);
    if (entry.isDirectory()) yield* walk(file);
    else yield file;
  }
}

function checkSheet(file) {
  const sheet = json(file);
  const path = name => resolve(dirname(file), name);
  const image = path(sheet.image);
  size(image);
  if (sheet.upperOffsets || file.includes(sep+'locomotion'+sep)) {
    for (const [action,frames] of Object.entries(sheet.frames)) {
      if (sheet.upperOffsets) assert.equal(frames.length,sheet.upperOffsets[action].length,file);
      for (const row of sheet.upperOffsets ? frames : [frames]) {
        assert.equal(row.length,8,file);
        for (const cell of row) rect(image,cell);
      }
    }
    return;
  }
  for (const cell of Object.values(sheet.frames)) if (cell) rect(image,cell[0]);
  if (sheet.grid) {
    counts.actors++;
    const {columns,rows,actions} = sheet.grid;
    assert.equal(columns*rows, sheet.frames.length, file);
    for (const {row,count,fps} of Object.values(actions)) {
      assert.ok(row>=0 && count>0 && row+count<=rows && fps>0,file);
    }
    if (sheet.locomotion) counts.gait++;
    return;
  }
  if (sheet.gunLayer) {
    counts.layers++;
    const gun = path(sheet.gunLayer);
    for (const cell of Object.values(sheet.gunFrames)) if (cell) rect(gun,cell[0]);
  }
  if (sheet.hudSize) counts.views++;
  const used = new Set();
  for (const [name,frames] of Object.entries(sheet.clips)) {
    const durations = sheet.frameDurationsMs?.[name];
    if (durations) {
      assert.equal(frames.length,durations.length,file+' '+name);
      assert.ok(durations.every(t=>t>0),file+' '+name);
    }
    counts.clips++;
    for (const {x,y,w,h} of frames) {
      const key = [x,y,w,h].join(',');
      assert.ok(Object.hasOwn(sheet.frames,key),file+' '+key);
      if (sheet.gunLayer) assert.ok(Object.hasOwn(sheet.gunFrames,key),file+' '+key);
      used.add(key);
      counts.poses++;
    }
  }
  assert.equal(used.size,Object.keys(sheet.frames).length,file);
}

test('All Vintage crops, paired gun layers, timings and actor grids fit the shipped artwork', () => {
  for (const file of walk(root)) {
    if (!file.endsWith('.json') || !json(file).image?.endsWith('.webp')) continue;
    checkSheet(file);
  }
  assert.deepEqual(counts, {
    actors:336,gait:276,views:341,layers:333,clips:4563,poses:26088,rectangles:77961
  });
});

test('Roster, held items, gait, scopes, shields, objectives, and practice gear resolve through the game loader', async t => {
  const local = url => {
    const file = fileURLToPath(url);
    assert.ok(file.startsWith(root),file);
    return file;
  };
  const globals = {
    location:new URL('../chokepoint.html?map=furnace&variant=defusal',import.meta.url),
    window:{},
    fetch:async url => ({ok:true, json:async () => json(local(url))}),
    Image:class { async decode() { Object.assign(this, size(local(this.src))); } }
  };
  for (const [key,value] of Object.entries(globals)) {
    const previous = Object.getOwnPropertyDescriptor(globalThis,key);
    globalThis[key] = value;
    t.after(() => {
      if (previous) Object.defineProperty(globalThis,key,previous);
      else delete globalThis[key];
    });
  }
  const {VintageAssets: art} = await import('../engine/sprites/atlas.js');
  const T = {TextureLoader: class {
    async loadAsync(url) { return {image:size(local(url))}; }
  }};
  const roster = await art.getRoster();
  const ids = new Set(json(new URL('../registry.json',import.meta.url)).map(entry => entry.id));
  for (const id of Object.keys(roster.vintageHostageThemes)) assert.ok(ids.has(id),id);
  const cast = [...roster.OPS,...roster.MRC,...roster.special];
  const extras = Object.keys(roster.vintageNPCs);
  const {atlases} = await art.loadRoster(T,true,true,extras);
  for (const id of [...roster.OPS,...roster.MRC,...roster.hostages,...extras]) assert.ok(atlases[id],id);
  for (const [id,items] of Object.entries(roster.heldItems)) for (const item of items) {
    const actor = await art.loadHeldActor(T,id+'-'+item);
    assert.ok(actor.gait,id+' '+item);
    for (const [index,pose] of actor.gait.rows.entries()) {
      assert.equal(pose.feet.length,actor.frames.columns);
      for (let d=0;d<actor.frames.columns;d++) {
        const [box] = art.actorCell(actor,actor.gait.start+index,d);
        assert.ok(box[2]>0 && box[3]>0);
      }
    }
  }
  const items = readdirSync(join(root,'props')).filter(f=>f.endsWith('.webp')).map(f=>f.slice(0,-5));
  for (const id of items) size(local(art.iconURL(id)));
  const carried = items.filter(id=>!id.endsWith('-suppressed') && !['ballistic_vest','vest_helmet','defusal_kit','nvg','c4'].includes(id));
  for (const skin of cast) {
    const team = roster.OPS.includes(skin) ? 'OPS' : roster.MRC.includes(skin) ? 'MRC' : 'vip';
    const cloth = await art.operatorImage(skin);
    assert.equal(cloth.width,3*cloth.height);
    for (const id of [...carried,'c4','defuse']) {
      const key = art.viewKey(skin,id,team);
      assert.ok(key,skin+' '+id);
      const view = await art.loadView(T,id,key);
      assert.ok(view.frames && view.vintageCells && view.hudSize,key);
      if (id === 'defuse') {
        assert.equal(key,'equipment/'+skin+'/defuse-c4');
        assert.ok(view.gunImage && !view.objectiveOverlay,key);
        assert.equal(art.viewKey(skin,id,null),key);
        assert.equal(art.viewKey(skin,'defuse_training',team),skin === 'vip' ? null : 'equipment/'+skin+'/defuse');
        for (const [prefix,count,seconds] of [['kit',29,5],['nokit',197,10]]) {
          assert.equal(view.frames[prefix+'_full'].length,count,key);
          assert.equal(view.frames[prefix+'_abort'].length,4,key);
          assert.equal(view.frames[prefix+'_done'].length,3,key);
          assert.ok(Math.abs(view.frameEnds[prefix+'_full'].at(-1) - seconds) < 1e-6,key);
        }
      }
      if (id === 'c4') {
        assert.equal(key,'equipment/'+skin+'/c4');
        assert.ok(view.gunImage && view.objectiveOverlay && view.codeEntry.length===5,key);
        assert.deepEqual(Object.fromEntries(Object.entries(view.frames).map(([name,clip]) => [name,clip.length])),
          {idle:6,draw:6,plant:17,abortPress:3,abortDrop:5,release:4},key);
        for (const frame of view.frames.plant.slice(11)) assert.ok(frame.c4?.led && frame.c4.display,key);
        for (const {x,y,w,h} of view.frames.release) assert.ok(view.vintageCells[[x,y,w,h].join(',')],key);
      }
    }
    for (const tool of ['rh_45_covert','falcon_50','combat_knife','arden_57','kron_p28','volk_9x19']) {
      const key = art.viewKey(skin,'ballistic_shield',team,tool,true);
      assert.ok((await art.loadView(T,'ballistic_shield',key)).frames.raised,key);
    }
  }
  assert.equal(art.viewKey('unknown','c4','MRC'),null);
  const charge = await art.loadItem(T,'c4');
  assert.equal(charge.image.height,charge.arms.height);
  assert.ok(charge.frames.plant.length);
  const brick = await art.loadView(T,'c4','c4-brick/world');
  for (const name of ['34','top34','front']) assert.ok(brick.frames[name][0].anchor);
  await art.loadC4Overlay();
  for (const ui of ['apex_338-scope','rifle-scope','portraits']) size(join(root,'ui',ui+'.png'));
  assert.deepEqual(size(join(root,'ui','operator-lineup.png')), {width:4*144, height:(4+Math.ceil(roster.special.length/4))*216});
});

test('VIP uniforms share their standing pose and wrap into additional lineup rows', async () => {
  const {operatorLineup} = await import('../engine/sprites/operator-picker.js');
  const roster = json(join(root,'roster.json'));
  const special = ['vip','vip2','vip3','vip4','vip5'];
  const {rows, cards} = operatorLineup({...roster, special});
  assert.deepEqual(cards.vip.map(card=>card.id),special);
  for (const {id, column, idle, selected} of cards.vip) {
    assert.equal(id, rows[idle][0][column]);
    assert.equal(idle, selected);
    assert.equal(rows[idle][1], null);
  }
  assert.equal(cards.vip[4].idle,5);
  assert.equal(cards.vip[4].column,0);
});

test('The complete arsenal drives muzzle, recoil, reload and shell events without a view model', async () => {
  const THREE = await import('../vendor/three/three.module.min.js');
  const {dm} = await import('../engine/sprites/controller.js');
  const {CP_WEAPON_DATA: {guns}} = await import('../engine/combat/arsenal.js');
  const {installCPFireModes} = await import('../engine/combat/firearms.js');
  assert.equal(Object.keys(guns).length,24);
  for (const profile of Object.values(guns)) {
    const events = [];
    const traces = [], rays = [], shells = [];
    const camera = new THREE.PerspectiveCamera(70,16/9,.01,1000);
    const input = {fire:false, ads:false};
    const host = {
      THREE, camera, input, viewCamera:{fov:54}, game:{state:'playing'},
      player:{eye:new THREE.Vector3(0,1.68,0),vel:new THREE.Vector3(),alive:true,onGround:true,speed:0},
      events:{on(){}, emit:(type,info) => events.push({type,...info})},
      weaponRandom:() => .52,
      fx:{tracer(){}, shell:point=>shells.push(point.clone())},
      combat:{playerShot:(_,direction)=>{rays.push(direction.clone());}},
      vintageAssets:{queueTracer:(muzzle,end)=>traces.push([muzzle.clone(),end.clone()])}
    };
    const weapon = host.weapon = await dm(host);
    Object.assign(weapon,{profile,magSize:profile.magSize,ammo:profile.magSize,reserve:profile.reserveMax});
    const modes = installCPFireModes(host);
    const tick = () => { modes.update(1/60); weapon.update(1/60); };
    tick();
    input.fire = true;
    tick();
    input.fire = false;
    tick();
    assert.equal(camera.children.length,0,profile.id);
    assert.equal(weapon.root.children.length,0,profile.id);
    assert.equal(weapon.ammo,profile.magSize-1,profile.id);
    assert.equal(rays.length,profile.pellets,profile.id);
    assert.equal(traces.length,1,profile.id);
    assert.equal(shells.length,1,profile.id);
    assert.ok(traces[0][0].z<0 && traces[0][1].z<traces[0][0].z,profile.id);
    assert.ok(Number.isFinite(camera.rotation.x) && camera.rotation.x!==0,profile.id);
    assert.equal(events.filter(e=>e.type==='weapon:fire' && e.weaponId===profile.id).length,1,profile.id);
    assert.ok(weapon.reloadNow(),profile.id);
    assert.equal(weapon.reloadProgress,0);
    const seconds = profile.reloadTime ?? profile.reloadStart + profile.reloadShell;
    for (let i=0;i<Math.ceil(seconds*60)+1;i++) tick();
    assert.equal(weapon.ammo,profile.magSize,profile.id);
    assert.equal(weapon.reserve,profile.reserveMax-1,profile.id);
    assert.equal(weapon.reloadProgress,null);
    assert.deepEqual(events.filter(e=>e.type==='weapon:reload').map(e=>e.phase),
      profile.reloadShell ? ['start','shellStart','shell','done'] : ['start','magout','magin','bolt','done'],profile.id);
  }
});

test('HUD variants, objective glyphs and charge overlays match the declared sheets', async () => {
  await import('../assets/hud/items/index.js');
  const hud = resolve(root,'../hud/items');
  for (const sheet of Object.values(globalThis.CPItemAtlas.sheets)) {
    for (const path of Object.values(sheet.images)) {
      const file = join(hud,path);
      const {width,height} = size(file);
      assert.deepEqual([width,height],sheet.size,path);
      for (const frame of Object.values(sheet.frames)) rect(file,frame);
    }
  }
  const ui = join(root,'ui');
  for (const overlay of Object.values(json(join(ui,'c4-overlay.json')))) {
    for (const frame of Object.values(overlay.rects)) rect(join(ui,overlay.image),frame);
  }
  const practice = join(root,'practice');
  const sheet = json(join(practice,'c4.json'));
  for (const {x,y,w,h} of Object.values(sheet.clips).flat()) {
    rect(join(practice,sheet.image), [x,y,w,h]);
    rect(join(practice,sheet.arms), [x,y,w,h]);
  }
});
