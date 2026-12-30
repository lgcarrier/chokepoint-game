import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { groundProfiles } from '../engine/sprites/ground-weapons.js';
import { groundPlacement } from '../engine/sprites/ground-placement.js';
import { CP_WEAPON_DATA } from '../engine/combat/arsenal.js';
import { suppressorDuration } from '../engine/combat/firearms.js';
import { grenadeIds } from '../engine/simulation/equipment.js';
import { createFrimasWorld } from '../engine/simulation/frimas-world.js';
import { MULTIPLAYER_DEFUSAL_MAPS, MULTIPLAYER_RESCUE_MAPS } from '../engine/simulation/multiplayer-maps.js';

const root = new URL('../assets/vintage/ground/',import.meta.url);
const manifest = JSON.parse(readFileSync(new URL('profiles.json',root)));
const guns = Object.keys(CP_WEAPON_DATA.guns);
const suppressed = guns.filter(id=>suppressorDuration(id)).map(id=>id+'-suppressed');

test('every weapon, suppressor and loose accessory has an exact traced texture in the shared catalog',()=>{
  const expected = [...guns,...suppressed,...grenadeIds,'ballistic_shield','combat_knife','defusal_kit','c4'].sort();
  assert.deepEqual(Object.keys(groundProfiles).sort(),expected);
  assert.deepEqual(Object.keys(manifest).sort(),expected);
  assert.deepEqual(readdirSync(root).sort(),[...expected.map(id=>id+'.webp'),'profiles.json'].sort());
  for (const id of expected) {
    const {width,height,shapes} = manifest[id];
    const file = readFileSync(new URL(id+'.webp',root));
    assert.equal(file.toString('ascii',8,16),'WEBPVP8X',id);
    assert.equal(file.readUIntLE(24,3)+1,width,id);
    assert.equal(file.readUIntLE(27,3)+1,height,id);
    assert.equal(!!groundProfiles[id].flight,grenadeIds.has(id));
    assert.ok(groundProfiles[id].length>0 && groundProfiles[id].thickness>0);
    assert.ok(shapes.length);
    for (const {outer,holes} of shapes) for (const path of [outer,...holes]) {
      assert.ok(path.length>=3,id);
      for (const [x,y] of path) assert.ok(x>=0 && x<=width && y>=0 && y<=height,id);
    }
  }
  for (const id of suppressed) {
    const gun=id.slice(0,-'-suppressed'.length);
    const height=key=>groundProfiles[key].length*manifest[key].height/manifest[key].width;
    assert.ok(groundProfiles[id].length>groundProfiles[gun].length);
    assert.ok(Math.abs(height(id)/height(gun)-1)<.03,id);
  }
});

test('first person starts recovery on a released hand, including for a spectator',async t=>{
  globalThis.location = new URL('https://example.invalid/');
  t.after(()=>{delete globalThis.location;});
  const {throwProgress} = await import('../engine/sprites/gear-renderer.js');
  for (const type of grenadeIds) {
    const art=JSON.parse(readFileSync(new URL('../equipment/gi_7/'+type+'.json',root)));
    let seconds=0;
    const ends=art.frameDurationsMs.throw.map(ms=>seconds+=ms/1000);
    const atlas={frameEnds:{throw:ends},vintageGunCells:art.gunFrames};
    const at=progress=>throwProgress(atlas,progress)*seconds;
    assert.ok(at(0)>=ends[1] && at(0)<ends[2]);
    assert.ok(at(.5)>at(0) && at(.5)<at(1));
    assert.equal(at(1),seconds);
  }
});

test('every network layout supports all firearms and the shield on both teams’ spawn floors',()=>{
  for (const [mode,ids] of [['defusal',MULTIPLAYER_DEFUSAL_MAPS],['hostage',MULTIPLAYER_RESCUE_MAPS]]) {
    for (const id of ids) {
      const {physics,map}=createFrimasWorld({},id,mode);
      for (const side of ['OPS','MRC']) {
        const position=map.spawns[side][0];
        const owner={alive:true,id:'owner',yaw:.7,position};
        for (const key of [...guns,...suppressed,'ballistic_shield']) {
          const item=key.replace('-suppressed','');
          const {length:width}=groundProfiles[key];
          const depth=manifest[key].height/manifest[key].width*width;
          const drop={owner:owner.id,item,position};
          const opts={drop,drops:[drop],players:[owner],network:true,physics,width,depth,seed:18};
          const pose=groundPlacement(opts);
          const tag=[id,mode,side,key].join('/');
          assert.ok(Math.hypot(pose.x-position.x,pose.y-position.y,pose.z-position.z)<.651,tag);
          assert.ok(Math.abs(physics.groundHeight(pose.x,pose.z,pose.y+.1)-pose.y)<.02,tag);
          assert.ok(Number.isFinite(pose.yaw) && pose.normal[1]>.64,tag);
          // Reconnection after the owner has moved or become hidden.
          assert.deepEqual(groundPlacement({...opts,players:[{...owner,yaw:2.9,position:null}]}),pose,tag);
        }
      }
    }
  }
});
