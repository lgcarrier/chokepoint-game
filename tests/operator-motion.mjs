import {test} from 'node:test';
import assert from 'node:assert/strict';
import {motionArt} from '../tools/operators/motion-art.mjs';
import {anatomyArt} from '../tools/operators/anatomy.mjs';
import {skins,variants} from '../tools/operators/bake.mjs';
import {performanceFor} from '../tools/operators/clips.mjs';
import {equipment,figure} from '../tools/operators/operator.mjs';
import {wardrobe} from '../tools/operators/cloth.mjs';
import {add,sub} from '../tools/operators/movement.mjs';
import {rotate} from '../tools/operators/studio.mjs';
import {firearms} from '../tools/operators/firearms.mjs';

const near=(a,b)=>assert(Math.abs(a-b)<1e-6,a+' differs from '+b);
const rigOnly={group(){}};
const distance=(a,b)=>Math.hypot(...sub(a,b));

// Alpha alone misses an open armhole when the back of the vest shows
// through it. Paint the inside bright green for this depth test only.
function markedLining([u,v]){
  const size=100,data=Buffer.alloc(size*size*4);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    if(((x+.5-u*size)/13)**2+((y+.5-v*size)/16)**2<=1)
      data.writeUInt32LE(0xff00ff00,4*(y*size+x));
  }
  return [{width:size,height:size,data}];
}

for(const skin of skins){
  const art=motionArt(skin),base=anatomyArt(skin,'cppp');
  const cycle=(gait,n)=>Array.from({length:n},(_,step)=>art.pose({gait,step,skin,item:'unarmed'}));

  test(skin+' covers the side vest opening through both halves of the M4 stride',()=>{
    const panel=wardrobe(skin)[6],lining=markedLining(art.armhole);
    for(const direction of [2,6])for(let step=0;step<8;step++){
      const state={skin,item:'kestrel_m4',gait:'run',step};
      const {g}=figure(state,direction,art);
      g.parts.find(part=>part.texture===panel).texture=lining;
      const {data}=g.render({width:384,height:256,center:[0,108,0],yaw:45*direction,finish:pass=>pass});
      let visible=0;
      for(let i=0;i<data.length;i+=4)
        if(data[i]===0&&data[i+1]>128&&data[i+2]===0)visible++;
      assert.equal(visible,0,`Open armhole at ${direction*45}°, run frame ${step+1}`);
    }
  });

  test(skin+' rolls from heel to toe at match speed with no lateral slip',()=>{
    for(const [gait,metres] of [['walk',2.2],['run',3.6],['crouchWalk',1.6]]){
      const frames=cycle(gait,8);
      const travelled=metres*256/2.25/8;
      const stance=gait==='run'?3:4;
      for(let i=0;i<2;i++){
        const start=frames[i*4],foot=start.legs[i].foot;
        for(let k=0;k<8;k++){
          const p=frames[(i*4+k)%8],leg=p.legs[i];
          const pivot=leg.flex>0?25:-11;
          const point=add(leg.ankle,rotate([0,-12,pivot],[leg.flex,0,0]));
          if(k<stance){
            near(point[0]+p.sway,foot[0]+start.sway);
            near(point[1]+p.rise,0);
            near(point[2]-pivot+k*travelled,foot[2]-12*Math.sin(start.legs[i].flex*Math.PI/180)
              +11*(1-Math.cos(start.legs[i].flex*Math.PI/180)));
          }else assert(point[1]+p.rise>0,'Swing foot must clear the ground');
        }
      }
      for(let k=0;k<4;k++){
        near(frames[k].sway,-frames[k+4].sway);
        near(frames[k].hip[1],frames[k+4].hip[1]);
        near(frames[k].chest[2],-frames[k+4].chest[2]);
      }
    }
  });

  test(skin+' breathes with planted boots and absorbs the physics landing',()=>{
    for(const mode of ['idle','crouch']){
      const [rest,inhale]=cycle(mode,2);
      assert.deepEqual(rest.legs,inhale.legs);
      assert(inhale.shoulder(1)[1]>rest.shoulder(1)[1]+1);
      const [up,apex,down,land]=cycle(mode==='idle'?'jump':'crouchJump',4);
      for(let i=0;i<2;i++){
        assert(apex.legs[i].foot[1]>up.legs[i].foot[1]);
        assert(apex.legs[i].foot[1]>down.legs[i].foot[1]);
        near(land.legs[i].foot[1],0);
      }
      assert(land.hip[1]<rest.hip[1]-6);
      assert(land.chest[0]>rest.chest[0]);
    }
  });

  test(skin+' keeps the C+++ reach, grip and stance through all held actions',()=>{
    for(const variant of variants)for(const state of performanceFor(skin,variant).rows){
      const p=art.pose(state);
      if(p.fall||p.reach){
        const original=base.pose(state);
        for(const part of ['legs','chest','head','hands'])assert.deepEqual(p[part],original[part]);
        continue;
      }
      if(state.event){
        const neutral=art.pose({...state,event:undefined});
        assert.deepEqual(p.legs,neutral.legs);
      }
      const hands=equipment(rigOnly,state,p);
      hands.forEach((hand,i)=>{
        const shoulder=p.shoulder(i?1:-1);
        assert(distance(shoulder,hand.p)<2*art.armLength(shoulder,hand.p),variant+' '+state.gait);
      });
      if(!firearms[variant]?.support)continue;
      const original=equipment(rigOnly,state,base.pose(state));
      const grip=pair=>distance(pair[1].p,pair[0].p);
      near(grip(hands),grip(original));
      assert(distance(p.shoulder(1),hands[1].p)<=78.001);
      if(state.event==='fire')assert.deepEqual(hands[0].rot,original[0].rot);
    }
  });
}
