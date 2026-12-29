// Run directly with Node. The real atlas reader sees only local project files.
// The texture stand-ins inspect headers, so this check does not need a GPU.
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve, dirname, join, sep, basename} from 'node:path';
import test from 'node:test';
import {CP_WEAPON_DATA} from '../engine/combat/arsenal.js';
import {hitBounds} from '../engine/simulation/hit-volumes.js';
import {size} from './sprite-size.js';

const root = fileURLToPath(new URL('../assets/vintage/', import.meta.url));
const json = file => JSON.parse(readFileSync(file,'utf8'));
const counts = {actors:0, gait:0, views:0, layers:0, clips:0, poses:0, rectangles:0, tiled:0};

// Derive firearm coverage from the armory, independently of the sprite
// manifests. The ordinary shield includes a Kron P28 by default.
const teams = {
  OPS:['gi_7','sonder_9','c_squadron','navtac'],
  MRC:['jackal_crew','red_cell','free_rifles','cold_front'],
};
const operators = [...teams.OPS, ...teams.MRC];
const heldItems = [...Object.keys(CP_WEAPON_DATA.guns),'rh_45_covert_suppressed','kestrel_m4_suppressed',
  'combat_knife','frag_grenade','stun_grenade','smoke_grenade','c4','ballistic_shield','defusal_kit','unarmed'];
const companions = ['rh_45_covert','rh_45_covert_suppressed','volk_9x19','falcon_50','arden_57','combat_knife'];
const variants = [...heldItems,...companions.map(item => 'ballistic_shield_'+item)];
const standing = hitBounds({crouching:false}).top;
const kneeling = hitBounds({crouching:true}).top;

function expectedClips(item) {
  const counts = {idle:2,walk:8,run:8,crouch:2,crouchWalk:8,jump:4,crouchJump:4};
  const shield = item.startsWith('ballistic_shield');
  if (shield) Object.assign(counts, {raised:2,raisedWalk:8,raisedRun:8,raisedCrouch:2,raisedCrouchWalk:8,
    raisedJump:4,raisedCrouchJump:4});
  if (item === 'unarmed') Object.assign(counts, {death:4,objectiveOverheadKneeling:2,objectiveShelfStanding:2});
  if (item === 'unarmed' || item === 'defusal_kit') Object.assign(counts, {objective:3,objectiveLowStanding:2,
    objectiveStanding:2,objectiveRaisedKneeling:2,objectiveRaisedStanding:2});
  if (item === 'c4') counts.objective = 3;
  function action(name, stages) {
    const suffix = name[0].toUpperCase()+name.slice(1);
    counts[name] = counts['crouch'+suffix] = stages;
    for (const gait of ['walk','run','crouchWalk','jump','crouchJump']) counts[gait+suffix] = counts[gait]*stages;
  }
  action('hit',2);
  if (item.endsWith('combat_knife')) action('fire',3);
  else if (item.endsWith('_grenade')) {
    action('prime',1);
    action('throw',2);
  } else if (shield || CP_WEAPON_DATA.guns[item.replace(/_suppressed$/,'')]) {
    action('fire',2);
    if (item === 'moretti_twin_40') action('fireLeft',2);
    action('reload',3);
  }
  return counts;
}

function tileCount({width,height}, key) {
  assert.ok(width % 16 === 0 && height % 16 === 0,key+' tile atlas');
  return width/16 * (height/16);
}

// Check stationary fallbacks before applying the moving hit/reload patches.
// Each patch stores compact IDs for the base tiles shared with that page.
function applyMotion(file, sheet, capacity) {
  const {grid,tiles} = sheet;
  assert.deepEqual(grid.poles,['top','bottom'],file);
  assert.equal(grid.supplement,sheet.image.replace('.webp','.motion.json'),file);
  const {image,baseCount,shared,cells} = json(join(dirname(file),grid.supplement));
  assert.equal(image,grid.supplement.replace('.json','.webp'),file);
  assert.equal(shared.length,baseCount,file);
  assert.equal(new Set(shared).size,baseCount,file);
  assert.ok(shared.every(id=>Number.isInteger(id) && id>0 && id<=capacity),file);
  const limit = baseCount + tileCount(size(join(dirname(file),image)),image);
  const patched = new Set();
  for (const [i,frame,codes,anchor] of cells) {
    assert.ok(Number.isInteger(tiles[i]) && !patched.has(i),file+' patch '+i);
    patched.add(i);
    tiles[i] = codes;
    sheet.frames[i] = frame;
    sheet.satchelAnchors[i] = anchor;
  }
  const expected = new Set();
  for (const [name,{row,count,strideCount}] of Object.entries(grid.actions)) {
    if (!strideCount || !/(Hit|Reload)$/.test(name)) continue;
    // The second stage of a hit returns to the original stride.
    const n = name.endsWith('Hit') ? strideCount : count;
    for (let i=0;i<n*grid.columns;i++) expected.add(row*grid.columns+i);
  }
  assert.deepEqual(patched,expected,file);
  return {patched,limit};
}

function checkOperatorSheet(file, sheet, imageSize) {
  const {grid,frames,tiles} = sheet;
  const key = basename(file,'.json');
  const [name,pole] = key.split('.');
  const [skin, item = 'unarmed'] = name.split('-');
  const columns = pole ? 1 : 8;
  if (pole) assert.ok(['top','bottom'].includes(pole),key);
  assert.ok(operators.includes(skin) && variants.includes(item),key);
  assert.equal(sheet.image,skin+'-'+item+(pole?'.'+pole:'')+'.webp',key);
  assert.ok(!sheet.locomotion && grid.rearPistolRow == null,key);
  assert.deepEqual([grid.columns,grid.directions,grid.cellWidth,grid.cellHeight],[columns,columns,192,128],key);
  assert.equal(grid.worldWidth/grid.worldHeight,grid.cellWidth/grid.cellHeight,key);
  assert.equal(grid.crouchHeight,kneeling,key);
  assert.ok(grid.footY > 0 && grid.footY <= 1,key);
  const capacity = tileCount(imageSize,key);
  assert.equal(tiles?.length,frames.length,key+' tile maps');
  for (const [i,ref] of tiles.entries()) {
    if (typeof ref==='string') continue;
    assert.ok(Number.isInteger(ref) && ref>=0 && ref<i && typeof tiles[ref]==='string',key+' alias '+i);
    assert.deepEqual(frames[i],frames[ref],key+' alias crop '+i);
    assert.deepEqual(sheet.satchelAnchors[i],sheet.satchelAnchors[ref],key+' alias anchor '+i);
  }
  const motion = pole ? null : applyMotion(file,sheet,capacity);
  const codes = tiles.map(ref=>typeof ref==='number'?tiles[ref]:ref);
  const actual = {}, expected = expectedClips(item), actionAt = [];
  let next = 0;
  for (const [name,{row,count,strideCount,fps}] of Object.entries(grid.actions).sort((a,b) => a[1].row-b[1].row)) {
    assert.equal(row,next,key+'/'+name+' gap or overlap');
    const gait = /^(walk|run|crouchWalk|jump|crouchJump)[A-Z]/.exec(name)?.[1];
    assert.equal(strideCount,gait ? expected[gait] : undefined,key+'/'+name+' stride');
    if (gait) assert.equal(fps,grid.actions[gait].fps,key+'/'+name+' cadence');
    actual[name] = count;
    const poses = new Set();
    for (let i=0;i<count;i++) {
      actionAt.push(name);
      const start = columns*(row+i);
      const views = codes.slice(start,start+columns);
      assert.equal(new Set(views).size,columns,key+'/'+name+' frame '+i+' duplicate yaw');
      // One angle can hide a hand or magazine. Compare the whole turn.
      poses.add(views.join(','));
    }
    if (/walk|run|jump/i.test(name)) assert.equal(poses.size,count,key+'/'+name+' repeated step');
    next += count;
  }
  assert.deepEqual(actual,expected,key);
  assert.equal(next,grid.rows,key);
  assert.equal(sheet.satchelAnchors?.length,frames.length,key);
  const metres = grid.worldHeight/grid.cellHeight, feet = grid.footY*grid.cellHeight;
  for (const [index,cell] of frames.entries()) {
    const row = Math.floor(index/columns), name = actionAt[row];
    const label = key+'/'+name+' row '+row+' direction '+index%columns;
    assert.ok(cell,label);
    const [[x,y,w,h],left,top,right,bottom,[dx,dy]] = cell;
    assert.ok(x === 0 && y === 0 && Number.isInteger(w) && w > 0 && Number.isInteger(h) && h > 0,label);
    // Vertical cameras offset their canvas forward for long barrels.
    const margin = pole ? 20 : 0;
    assert.ok(left >= 0 && top >= -margin && right <= grid.cellWidth && bottom <= grid.cellHeight,label);
    assert.ok(w === (right-left)*2 && h === (bottom-top)*2,label+' density');
    assert.ok(Number.isInteger(dx) && dx >= 0 && dx < 16 && Number.isInteger(dy) && dy >= 0 && dy < 16,label+' inset');
    // The tight crop can start inside the first tile. Code 0 is transparent.
    // Every other little-endian code is one plus its index in the WebP.
    const bytes = Buffer.from(codes[index],'base64');
    assert.equal(bytes.length,2*Math.ceil((w+dx)/16)*Math.ceil((h+dy)/16),label+' map size');
    assert.equal(bytes.toString('base64'),codes[index],label+' encoding');
    let largest = 0;
    for (let i=0;i<bytes.length;i+=2) largest = Math.max(largest,bytes.readUInt16LE(i));
    const limit = motion?.patched.has(index) ? motion.limit : capacity;
    assert.ok(largest > 0 && largest <= limit,label+' missing or out-of-range tiles');
    counts.tiled++;
    if (name !== 'death') {
      // A tool may reach above the helmet. Use the crown anchor for height.
      const [u,v] = sheet.satchelAnchors[index];
      assert.ok(u >= left && u <= right && v >= top && v <= bottom,label+' satchel');
      if (pole) continue;
      const low = /crouch/i.test(name) || name === 'objective' || name.endsWith('Kneeling');
      const phase = (row-grid.actions[name].row)%4;
      const jumping = /jump/i.test(name), running = /run/i.test(name);
      const compression = (low ? kneeling : standing) - (feet-v)*metres;
      const lift = (feet-bottom)*metres;
      // Catch vertical drift without pinning a landing or run to rest height.
      const dip = running ? [.07,.12,.08,.02][phase] : jumping ?
        (low ? [.02,.03,0,.06] : [.04,.05,.02,.11])[phase] : /walk/i.test(name) ? .025 : 0;
      assert.ok(Math.abs(compression-dip) < (jumping || running ? .03 : .05),label+' crown');
      if (jumping && phase===1) assert.ok(Math.abs(lift-(low ? .09 : .18)) < .03,label+' tuck');
      else if (jumping && phase===3) assert.ok(Math.abs(lift)<.01,label+' landing');
      else if (jumping) assert.ok(lift>=-.01 && lift<.06,label+' airborne');
      else assert.ok(Math.abs(lift) < (low && !/walk/i.test(name) ? .041 : .03),label+' feet');
    }
  }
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

function checkSheet(file, sheet) {
  const path = name => resolve(dirname(file), name);
  const image = path(sheet.image);
  const imageSize = size(image);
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
  if (sheet.grid?.wholeBody) checkOperatorSheet(file,sheet,imageSize);
  else for (const cell of Object.values(sheet.frames)) if (cell) rect(image,cell[0]);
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

test('All Vintage crops, paired gun layers, timings and actor grids fit the shipped artwork', t => {
  for (const file of walk(root)) {
    if (!file.endsWith('.json')) continue;
    if (file.endsWith('.motion.json')) continue; // read alongside the base sheet
    const sheet = json(file);
    if (sheet.image?.endsWith('.webp')) checkSheet(file,sheet);
  }
  // Each skin also ships a direct base manifest for tools, sharing the
  // unarmed bitmap. Count these duplicate references only in the disk audit.
  const rows = item => Object.values(expectedClips(item)).reduce((n,count) => n+count,0);
  const active = variants.reduce((n,item) => n+rows(item),0) * 10 * operators.length;
  const aliases = rows('unarmed') * 8 * operators.length;
  assert.deepEqual(counts, {
    actors:61+8*(40*3+1),gait:1,views:341,layers:333,clips:4563,poses:26088,tiled:active+aliases,
    // 28,761 first-person and world crops, 6,432 civilians/VIP, 8,544 split gait layers.
    rectangles:43737
  });
  t.diagnostic(active+' playable whole-body views across 320 loadouts, plus '+aliases+' base references');
});

test('Roster, held items, gait, scopes, shields, objectives, and practice gear resolve through the game loader', async t => {
  const local = url => {
    const file = fileURLToPath(url);
    assert.ok(file.startsWith(root),file);
    return file;
  };
  const globals = {
    location:new URL('../chokepoint.html?map=chasm&variant=defusal',import.meta.url),
    window:{},
    document:{createElement:() => ({getContext:() => new Proxy({}, {get:() => () => {}})})},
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
  assert.equal(roster.artRevision,'whole-v2');
  const ids = new Set(json(new URL('../registry.json',import.meta.url)).map(entry => entry.id));
  for (const id of Object.keys(roster.vintageHostageThemes)) assert.ok(ids.has(id),id);
  const cast = [...roster.OPS,...roster.MRC,...roster.special];
  const extras = Object.keys(roster.vintageNPCs);
  const {atlases} = await art.loadRoster(T,true,true,extras);
  for (const id of [...roster.OPS,...roster.MRC,...roster.hostages,...extras]) assert.ok(atlases[id],id);
  assert.equal(heldItems.length,34);
  assert.equal(variants.length,40);
  for (const [team,skins] of Object.entries(teams)) assert.deepEqual(roster[team],skins);
  for (const skin of operators) {
    assert.deepEqual(roster.heldItems[skin].toSorted(),heldItems.toSorted(),skin);
    assert.deepEqual(roster.shieldCompanions[skin].toSorted(),companions.toSorted(),skin);
    assert.equal(roster.aliases[skin],'roster/'+skin+'-unarmed');
    assert.equal(atlases[skin],atlases[skin+'-unarmed'],skin);
    assert.equal(await art.loadHeldActor(T,skin),atlases[skin],skin);
    assert.deepEqual(json(join(root,'roster',skin+'.json')),json(join(root,'roster',skin+'-unarmed.json')),skin);
    for (const item of variants) {
      const key = skin+'-'+item;
      const actor = await art.loadHeldActor(T,key);
      const {rows,columns,wholeBody} = actor.frames;
      assert.ok(wholeBody && !actor.gait,key);
      const sheet = json(join(root,'roster',key+'.json'));
      for (let row=0;row<rows;row++) for (let d=0;d<columns;d++) {
        const index = row*columns+d, label = key+' row '+row+' direction '+d;
        const cell = art.actorCell(actor,row,d), {tiles,insetX,insetY} = cell[5];
        const expected = sheet.frames[index];
        assert.deepEqual(cell.slice(0,5),expected.slice(0,5),label);
        assert.deepEqual([insetX,insetY],expected[5],label);
        assert.ok(tiles instanceof Uint16Array,label);
        const entry = sheet.tiles[index];
        const bytes = Buffer.from(Number.isInteger(entry)?sheet.tiles[entry]:entry,'base64');
        assert.equal(tiles.length*2,bytes.length,label);
        for (let i=0;i<tiles.length;i++) if (tiles[i] !== bytes.readUInt16LE(2*i)) assert.fail(label+' tile '+i);
      }
      await art.motion(actor);
      assert.ok(actor.motionReady,key);
      const {cells,shared} = json(join(root,'roster',actor.frames.supplement));
      for (const [index,frame,codes,anchor] of cells) {
        const cell = art.actorCell(actor,Math.floor(index/columns),index%columns);
        assert.deepEqual(cell.slice(0,5),frame.slice(0,5),key);
        assert.deepEqual(actor.satchelAnchors[index],anchor,key);
        const {tiles,over} = cell[5];
        const bytes = Buffer.from(codes,'base64');
        assert.equal(tiles.length*2,bytes.length,key);
        for (let i=0;i<tiles.length;i++) {
          const id = bytes.readUInt16LE(2*i);
          if (tiles[i] !== (shared[id-1] ?? 0) || over[i] !== Math.max(0,id-shared.length))
            assert.fail(key+' moving cell '+index+' tile '+i);
        }
      }
      for (const pole of ['top','bottom']) {
        const camera = await art.loadHeldActor(T,key+'.'+pole);
        assert.deepEqual(camera.frames.actions,actor.frames.actions,key+' '+pole+' timing');
        assert.equal(camera.frames.columns,1,key);
        for (let row=0;row<rows;row++) assert.ok(art.actorCell(camera,row,0)[5].tiles.length,key);
      }
    }
  }
  // The VIP remains on its original layered stride.
  for (const id of roster.special) {
    const actor = await art.loadHeldActor(T,id);
    assert.ok(actor.gait,id);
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
    for (const companion of ['kron_p28',...companions]) {
      const tool = companion.replace(/_suppressed$/,'');
      const key = art.viewKey(skin,'ballistic_shield',team,tool,tool !== companion);
      assert.equal(key,'equipment/'+skin+'/ballistic_shield_'+companion);
      assert.ok((await art.loadView(T,'ballistic_shield',key)).frames.raised,key);
    }
  }
  assert.equal(art.viewKey('unknown','c4','MRC'),null);
  const charge = await art.loadItem(T,'c4');
  assert.equal(charge.image.height,charge.arms.height);
  assert.ok(charge.frames.plant.length);
  const brick = await art.loadView(T,'c4','c4-brick/world');
  for (const name of ['34','top34','front']) assert.ok(brick.frames[name][0].anchor);
  await t.test('C4 clears raised site paint without moving its projected foot or changing its size', async t => {
    const THREE = await import('../vendor/three/three.module.min.js');
    const {VintageC4Brick} = await import('../engine/sprites/c4.js');
    const root = new THREE.Group(), camera = new THREE.PerspectiveCamera();
    root.position.set(20.476,4.5,27.559);
    const prop = await VintageC4Brick.create(THREE,root);
    t.after(() => prop.dispose());
    prop.update(9.6,'red_100',0);
    const {mesh} = prop;
    assert.ok(mesh.material.depthTest && mesh.material.depthWrite);
    // Same top view and timer, two different cameras, then a low side view.
    for (const [x,y,z] of [[.256,.762,.019],[0,1.6,-.1],[3,.5,1]]) {
      camera.position.set(x,y,z).add(root.position);
      camera.lookAt(root.position);
      camera.updateMatrixWorld();
      prop.sample(camera);
      const foot = new THREE.Vector3().setFromMatrixPosition(mesh.matrixWorld);
      const expected = root.position.clone().project(camera), actual = foot.clone().project(camera);
      assert.ok(Math.hypot(expected.x-actual.x,expected.y-actual.y) < 1e-9);
      assert.ok(Math.abs(mesh.scale.x / camera.position.distanceTo(foot) -
        .38 / camera.position.distanceTo(root.position)) < 1e-9);
      assert.ok(foot.distanceTo(root.position) <= .1225, 'within the physical brick');
      if (y > .5) assert.ok(foot.y > 4.545, 'above Whiteout site A paint');
    }
  });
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
  const {guns} = CP_WEAPON_DATA;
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
