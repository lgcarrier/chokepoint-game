// Run without any generated preview sheets.
import assert from 'node:assert/strict';
import test from 'node:test';
import {anatomyArt} from '../tools/operators/anatomy.mjs';
import {performanceFor} from '../tools/operators/clips.mjs';
import {equipment} from '../tools/operators/operator.mjs';
import {firearms} from '../tools/operators/firearms.mjs';
import {raster,variants} from '../tools/operators/bake.mjs';
import {sub} from '../tools/operators/movement.mjs';

const skins=['cold_front','gi_7'];
const rigOnly={group(){}}; // Skip the weapon meshes but retain real palm placements.
const distance=(a,b)=>Math.hypot(...sub(a,b));

function frontWidth(study,skin) {
  const {output}=raster({skin,gait:'idle',item:'unarmed',step:0},0,study);
  // The same 12 native rows as the unarmed front reference.
  let sum=0;
  for(let y=84;y<96;y++){
    const scan=output.subarray(y*384,(y+1)*384);
    const inside=pixel=>pixel>>>24>=118;
    sum+=scan.findLastIndex(inside)-scan.findIndex(inside)+1;
  }
  return sum/12;
}

for(const skin of skins){
  const base=anatomyArt(skin,'cpp'),trial=anatomyArt(skin,'cppp');
  test(skin+' gains shoulder width without changing gait, foot placement or fall',()=>{
    const old=frontWidth(base,skin),current=frontWidth(trial,skin);
    assert(current>old+9&&current<94,skin+' shoulder band '+old+' → '+current);
    for(const state of performanceFor(skin,'unarmed').rows){
      const a=base.pose(state),b=trial.pose(state);
      for(const field of ['hip','legs','sway','rise'])assert.deepEqual(b[field],a[field]);
      if(a.fall)for(const field of ['head','chest','hands'])assert.deepEqual(a[field],b[field]);
      if(state.gait==='run'&&!state.event){
        const gap=b.head[1]-(b.shoulder(1)[1]+b.shoulder(-1)[1])/2;
        assert(gap>31&&gap<42,'Running neck gap '+gap);
      }
    }
  });
  test(skin+' equipment stays in reach and long gun grip spacing is preserved',()=>{
    for(const variant of variants)for(const state of performanceFor(skin,variant).rows){
      const pose=trial.pose(state);
      if(pose.fall)continue;
      const hands=equipment(rigOnly,state,pose);
      for(const [i,hand] of hands.entries()){
        const socket=pose.shoulder(i?1:-1),reach=distance(socket,hand.p);
        assert(reach<2*trial.armLength(socket,hand.p),variant+' '+state.gait+' locked elbow');
      }
      if(!firearms[variant]?.support)continue;
      const original=equipment(rigOnly,state,base.pose(state));
      const separation=h=>sub(h[1].p,h[0].p);
      assert(distance(separation(original),separation(hands))<1e-6,variant+' grip mismatch');
      assert.deepEqual(hands[0].rot,original[0].rot);
      assert(distance(pose.shoulder(1),hands[1].p)<78.001);
    }
  });
}
