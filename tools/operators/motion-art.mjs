// C++++ is an offline animation pass on the fitted uniforms. The existing
// stride clock, event stages, world pivot and grip solver stay in charge.
import {anatomyArt} from './anatomy.mjs';
import {add,bend,sides} from './movement.mjs';
import {rotate} from './studio.mjs';

const rad=Math.PI/180;
const pixelsPerMetre=256/2.25;
// One half-cycle from strike to passing to push-off, repeated on the other
// leg. Distances match advanceOperatorStride in engine/sprites/actors.js.
// Each boot key is [forward, lift, pitch]. Null locks a ground contact.
const gait={
  walk:{
    distance:2.2,lead:47,width:15,weight:7,twist:9,roll:3,
    hip:[91,94,98,95],pitch:[1,2,-1,-2],lean:[0,2,0,-2],nod:[-2,-2,1,2],carry:[-2,-3,1,3],
    boot:[[null,0,-11],[null,0,0],[null,0,0],[null,0,27],
          [-51,3,50],[-32,13,45],[2,10,16],[36,5,-6]]
  },
  run:{
    distance:3.6,lead:45,width:12,weight:5,twist:13,roll:4,
    hip:[88,84,93,99],pitch:[3,6,3,-1],lean:[2,4,3,0],nod:[-1,-7,-3,4],carry:[-1,-8,-5,5],
    boot:[[null,0,-12],[null,0,0],[null,0,32],[-61,5,61],
          [-54,26,74],[-23,40,61],[11,30,25],[42,14,-5]]
  },
  crouchWalk:{
    distance:1.6,lead:37,width:20,weight:8,twist:7,roll:3,
    hip:[50,53,57,53],pitch:[1,0,-3,-1],lean:[0,0,-2,-1],nod:[-2,-1,2,1],carry:[-3,-1,2,1],
    boot:[[null,0,-5],[null,0,0],[null,0,0],[null,0,20],
          [-40,2,43],[-23,9,41],[0,8,21],[28,4,1]]
  }
};

function leg(p,s,offset,boot){
  const [forward,lift,flex,across]=boot;
  const socket=add(p.hip,offset),cos=Math.cos(flex*rad),sin=Math.sin(flex*rad);
  const contact=flex>0?25:-11;
  const foot=[across-p.sway,lift,forward];
  const ankle=add(foot,[0,12*cos+sin*contact,0]);
  const knee=bend(socket,ankle,[s*(p.low?.3:.12),0,1],p.low?41:46);
  return {s,socket,knee,ankle,foot,flex};
}

function stepLeg(p,s,cycle,step,stride,weight){
  const k=(step+(s>0?4:0))%8;
  const [free,lift,flex]=cycle.boot[k];
  const angle=flex*rad,contact=flex>0?25:-11;
  // Unrotate the pivot offset exactly. A planted sole travels backwards
  // at match speed even when the ankle is pushing up over the toe.
  const z=free??(cycle.lead-k*cycle.distance*pixelsPerMetre/8+
    contact*(1-Math.cos(angle))+12*Math.sin(angle));
  const across=s*(cycle.width+(free===null?0:lift*.1));
  const socket=[s*14,1+s*weight*2.5,-s*stride*(p.low?4:7)];
  return leg(p,s,socket,[z,lift,flex,across]);
}

function stridePose(p,state,cycle){
  const {step,item}=state,i=step%4,phase=step*Math.PI/4;
  const swing=Math.cos(phase+.18),weight=Math.sin(phase+.22);
  const free=item==='unarmed'||item==='combat_knife'||item.endsWith('_grenade');
  const {low,run,chest,hip,head}=p;
  // Transfer weight onto the loaded leg. The pelvis leads the chest and
  // the unoccupied wrist trails the shoulder during the direction change.
  p.sway=Math.round(-cycle.weight*weight);
  p.rise=0;
  hip[1]=cycle.hip[i];
  p.legs=sides.map(s=>stepLeg(p,s,cycle,step,Math.cos(phase),weight));
  chest[0]+=cycle.lean[i];
  chest[1]=(state.event==='reload'?8:0)-cycle.twist*(free?1.25:.85)*Math.cos(phase-.1);
  chest[2]=-cycle.roll*weight;
  // Aiming is quieter than the jacket. Counter only part of the side sway,
  // and let the held object settle a little later than the skull.
  head[0]=(state.event==='hit'&&state.stage===0?2:0)-p.sway*.36;
  head[1]=(low?115:run?176:180)+cycle.nod[i];
  head[2]+=(run?5:low?1:2)+cycle.pitch[i]*.45;
  p.crown=rotate([0,1,0],[(low?5:run?6:1)+cycle.pitch[i]*.42,0,.34*chest[2]]);
  p.carry=add(head,[swing*.9,cycle.carry[i]-cycle.nod[i],0]);
  p.carryPitch=(run?2.4:1.25)*Math.sin(2*phase-.6);
  p.swing=swing;
  const arm=Math.cos(phase-.28);
  p.relaxed=s=>{
    const lead=s*arm;
    if(low)return add(hip,[s*40,13+lead*6,41+lead*12]);
    if(run)return add(hip,[s*38,14+lead*16,23+lead*34]);
    return add(hip,[s*38,-11+7*lead*lead,15+lead*28]);
  };
}

// Gameplay supplies the jump arc. The four existing keys mean rising,
// apex, descending and grounded impact, including a midair crouch change.
function jumpPose(p,step){
  const {low,hip,chest,head}=p;
  p.rise=0;
  hip[1]=(low?[54,55,55,47]:[92,94,96,83])[step];
  chest[0]+=[4,9,-3,10][step];
  chest[1]+=[-4,-7,-2,2][step];
  chest[2]=[2,3,-1,-2][step];
  head[1]+=[-2,-4,0,low?-7:-11][step];
  head[2]+=[4,8,1,8][step];
  p.crown=rotate([0,1,0],[[4,8,0,10][step],0,chest[2]*.4]);
  p.carry=add(head,[0,[3,6,2,-3][step],-3]);
  p.carryPitch=[-4,-7,3,6][step];
  const lead=[[28,12,-7],[37,26,6],[30,6,-9],[18,0,0]];
  const trail=[[-29,6,42],[-28,23,54],[-19,10,23],[-13,0,0]];
  p.legs=sides.map(s=>{
    const [z,y,angle]=(s<0?lead:trail)[step];
    return leg(p,s,[s*14,1,-s*4],[z,y*(low?.58:1),angle,s*(low?20:16)]);
  });
  p.relaxed=s=>add(hip,[s*[43,48,47,41][step],[13,23,11,3][step],25+s*[20,16,7,-4][step]]);
}

// Layer action accents onto the current stride. Hand targets still come
// from the held object, including magazine withdrawal and the release key.
function actionPose(p,{event,stage=0,item}){
  const {chest,head}=p;
  if(event==='reload'){
    const dip=[.35,1,.2][stage];
    chest[0]+=3*dip;
    head[1]-=2*dip;
    p.crown=rotate(p.crown,[8*dip,0,3*dip]);
  }else if(event==='hit'){
    chest[2]+=5;
    head[0]+=2;
    p.crown=rotate(p.crown,[-7,0,5]);
  }else if(event==='throw'||(item==='combat_knife'&&event==='fire')){
    const turn=event==='throw'?[-12,16][stage]:[-8,3,12][stage];
    chest[1]+=turn;
    chest[0]+=turn*.23;
  }else if(p.recoil){
    const side=event==='fireLeft'?1:-1;
    chest[2]+=side*1.8;
    p.crown=rotate(p.crown,[-2,0,side]);
  }
}

function animate(p,state){
  if(p.fall||p.reach)return p;
  const {gait:mode,step=0,event}=state;
  if(gait[mode])stridePose(p,state,gait[mode]);
  else if(mode==='jump'||mode==='crouchJump')jumpPose(p,step);
  else if(!event&&step===1){
    // Inhale through the collar, leaving the boots at their resting anchors.
    // Undo the base idle's one-pixel translation before lifting the shoulders.
    p.rise=0;
    for(const leg of p.legs){
      leg.foot[1]++;leg.ankle[1]++;
      leg.knee=bend(leg.socket,leg.ankle,[leg.s*(p.low?.32:.14),0,1],p.low?41:46);
    }
    p.chest[0]-=1.6;
    const base=p.shoulder;
    p.shoulder=s=>add(base(s),[s*.45,1.6,-.4]);
    p.head[1]+=.4;
    p.carry=add(p.head,[0,.45,-.4]);
  }
  if(event)actionPose(p,state);
  return p;
}

export function motionArt(skin){
  const suit=anatomyArt(skin,'cppp');
  // Centres of the painted armholes in the unflipped side panels (UV).
  const armhole=skin==='cold_front'?[.48,.35]:skin==='free_rifles'?[.57,.36]:[.55,.31];
  return {...suit,armhole,fallSuit:{...suit.fallSuit,armhole},
    pose:state=>animate(suit.pose(state),state)};
}
