import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {join} from 'node:path';
import {catalog,compensation,job,jobs,paintingPath,performance as plan,resolvePose,root,skins,variants} from '../tools/operators/d8/catalog.mjs';
import {guide} from '../tools/operators/d8/guide.mjs';
import {prompt} from '../tools/operators/d8/sheet.mjs';

test('D8 covers every installed loadout and authors each distinct performance once',()=>{
  const data=catalog();
  assert.equal(skins.length,8);
  assert.equal(variants.length,40);
  assert.equal(data.items.length,320);
  let total=0,clips=0;
  for(const {skin,item,actions,total:count,painted,ready} of data.items){
    const p=plan(skin,item);
    clips+=Object.keys(actions).length;
    assert.equal(count,Object.values(p.clips).flat().length*26);
    assert.equal(new Set(ready).size,ready.length);
    const unique=new Set();
    for(const key of ready){
      const [clip,view,d,t]=key.split('/');
      const path=paintingPath(skin,item,clip,view,+d,+t,true);
      assert.ok(path);
      assert.ok(paintingPath(skin,item,clip,view,+d,+t,false));
      unique.add(path);
    }
    assert.equal(unique.size,painted);
    total+=count;
  }
  assert.equal(total,data.total);
  assert.equal(clips,9072);
  assert.equal(total,1660048);
  let cells=0,sheets=0;
  for(const {id,count} of jobs()){
    assert.ok(count>0&&count<=16,id);
    cells+=count;sheets++;
  }
  assert.equal(sheets,118224);
  assert.equal(cells,total);
});

test('D8 recovery poses alias the correct gait, never another grip, shield, stage or direction',()=>{
  const pose=(clip,dir,tick)=>resolvePose('cold_front','moretti_twin_40',clip,'above',dir,tick);
  const aiming=pose('crouchWalk',7,3);
  assert.deepEqual(pose('crouchWalkFireLeft',7,11),aiming);
  assert.deepEqual(pose('crouchWalkHit',7,11),aiming);
  assert.notEqual(pose('crouchWalkFireLeft',7,3).id,pose('crouchWalkFire',7,3).id);
  assert.notEqual(aiming.index,pose('crouchWalk',6,3).index);
  const raised=resolvePose('navtac','ballistic_shield_rh_45_covert_suppressed','raisedCrouchJump','top',0,4);
  assert.equal(raised.state.companion,'rh_45_covert_suppressed');
  assert.equal(raised.state.raised,true);
  assert.equal(raised.state.gait,'crouchJump');
  const sheet=job(raised.id);
  assert.equal(sheet.cells.length,4);
  assert.deepEqual(sheet.cells[raised.index],raised);
  assert.match(prompt({...sheet,rows:1,cols:4}),/suppressor/);
  assert.throws(()=>resolvePose('navtac','apex_338','jump','bottom',1,1));
  assert.throws(()=>resolvePose('navtac','c4','throw','level',2,1));
  for(const id of ['../x','navtac-unarmed-idle-top-2','navtac-c4-__proto__-top-1','navtac-c4-walk-bottom-01'])
    assert.throws(()=>job(id));
});

test('D8 3D camera projection keeps polar muzzle reach and level ground',()=>{
  const top=resolvePose('navtac','apex_338','idle','top',0,1);
  const shot=guide(top);
  const scale=compensation(top.state,shot.scale);
  assert.ok(scale>1&&scale<1.3);
  assert.ok(shot.bounds[1]>=4&&shot.bounds[3]<252);
  const roll=resolvePose('free_rifles','unarmed','death','level',0,4);
  const fallen=guide(roll);
  assert.equal(fallen.bounds[3],236);
  assert.equal(fallen.pivot,.32);
  const part=resolvePose('gi_7','ballistic_shield','runReload','level',7,23);
  assert.equal(part.state.step,6);
  assert.equal(part.state.stage,2);
  assert.equal(part.state.companion,'kron_p28');
});

test('when available, the D8 contact book covers every row in every installed clip',t=>{
  const file=join(root,'proof','index.json');
  if(!existsSync(file))return t.skip('No local contact book');
  const report=JSON.parse(readFileSync(file));
  const count=catalog().items.reduce((sum,{skin,item})=>{
    assert.ok(existsSync(join(root,'proof',skin+'-'+item+'.webp')));
    return sum+plan(skin,item).aliases.length;
  },0);
  assert.equal(count,report.rows);
});
