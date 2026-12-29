import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {Vector3} from '../vendor/three/three.module.min.js';
import '../engine/simulation/hit-volumes.js';
import {operatorBaseRow,operatorClips,operatorFrameInfo,operatorRow} from '../engine/simulation/operator-frames.js';
import {operatorShape} from '../engine/simulation/operator-shapes.js';

const load=name=>JSON.parse(readFileSync(new URL('../assets/vintage/'+name+'.json',import.meta.url)));
const roster=load('roster'),skins=[...roster.OPS,...roster.MRC];

test('Every fitted row matches the shipped clips, including all shield companions and motion aliases',()=>{
  const skin=skins[0];
  const items=s=>[...roster.heldItems[s],...roster.shieldCompanions[s].map(id=>'ballistic_shield_'+id)];
  for(const other of skins)assert.deepEqual(items(other),items(skin));
  const rows=new Set();
  for(const variant of items(skin)){
    const name='roster/'+skin+'-'+variant;
    const {grid,tiles}=load(name);
    const patch=new Set(load(name+'.motion').cells.map(([i])=>i));
    assert.deepEqual(operatorClips(variant),grid.actions);
    for(const [clip,action] of Object.entries(grid.actions))for(let frame=0;frame<action.count;frame++){
      const row=operatorRow(variant,clip,frame),base=operatorBaseRow(row);
      assert.ok(!rows.has(row));
      rows.add(row);
      assert.deepEqual(operatorFrameInfo(row),{variant,clip,frame});
      const fallback=operatorFrameInfo(base);
      for(let d=0;d<8;d++){
        const i=(action.row+frame)*8+d;
        assert.equal(patch.has(i),base!==row);
        if(base!==row)assert.equal(tiles[i],(grid.actions[fallback.clip].row+fallback.frame)*8+d);
      }
      assert.equal(!!operatorShape(row,frame%10),clip!=='death');
    }
  }
  assert.equal(rows.size,10463);
});

// Aim through fixed points read on the C++++ drawings, independent of the
// simulator's joint projection. Pixel coordinates are in the native cell.
const eye=new Vector3(0,1,10);
function aim(x,y){
  return new Vector3((x-192)*2.25/256,(235.52-y)*2.25/256,0).sub(eye).normalize();
}
test('The hittable body follows the art and ignores barrels, loose kit, leg gaps and the empty space behind a leaning head',()=>{
  for(const skin of skins){
    const actor={id:'target',alive:true,position:new Vector3(),skin};
    function shot(item,clip,frame,dir,x,y){
      actor.operatorRow=operatorRow(item,clip,frame);
      actor.yaw=-dir*Math.PI/4;
      return CZ.firstBodyOnRay(eye,aim(x,y),11,[actor])?.part;
    }
    assert.equal(shot('volk_9x19','crouch',1,6,217,110),'head');
    assert.equal(shot('volk_9x19','crouch',1,6,192,110),undefined);
    assert.equal(shot('apex_338','idle',0,2,115,90),'chest');
    assert.equal(shot('apex_338','idle',0,2,76,83),undefined);
    assert.equal(shot('unarmed','idle',0,0,192,217),undefined);
    assert.equal(shot('unarmed','idle',0,0,174,226),'leg');
    assert.equal(shot('unarmed','objectiveOverheadKneeling',1,0,206,65),'chest');
    assert.equal(shot('ballistic_shield','raised',0,0,145,162),undefined);
    actor.alive=false;
    assert.equal(shot('unarmed','death',0,0,192,120),undefined);
  }
});

test('Rewind freezes the visible boot and hand positions across an equipment and stride change',()=>{
  const target={id:'target',alive:true,team:'OPS',weapon:'kz_47',yaw:-Math.PI/2,position:new Vector3()};
  const state={players:[target],objective:{}};
  const volumes=CZ.createRoundHitVolumes({Vector3},()=>({state}));
  volumes.reset();
  target.operatorRow=operatorRow('kz_47','run',3);
  volumes.record(20,4);
  target.operatorRow=operatorRow('unarmed','idle',0);
  volumes.record(21,4);
  for(const [x,y,part] of [[253,210,'leg'],[111,100,'chest']]){
    const ray=aim(x,y);
    assert.equal(volumes.raycast(eye,ray,12,'observer'),null);
    volumes.setShotTicks({observer:20.49});
    const rewound=volumes.rewindShot('observer');
    assert.equal(rewound.raycast(eye,ray,12).part,part);
    volumes.setShotTicks({observer:20.5});
    assert.equal(volumes.rewindShot('observer').raycast(eye,ray,12),null);
    target.alive=false;
    assert.equal(rewound.raycast(eye,ray,12),null);
    target.alive=true;
  }
});
