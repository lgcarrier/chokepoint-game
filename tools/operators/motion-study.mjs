// C study. One loop covers the same travel as advanceOperatorStride. Track
// the planted sole in world space, then roll the boot over the toe at push-off.
// Coordinates use the bake's native pixels, before final sway and rise.
import {skeleton, bend, add, sides} from './movement.mjs';
import {rotate} from './studio.mjs';

const pixelsPerMetre = 256 / 2.25;
const rad = Math.PI / 180;
const cycles = {
  walk: {
    distance:2.2, lead:47, width:15, sway:5, yaw:6, forward:10,
    // Null Z means the sole is in contact. The other Z keys are the
    // recovery arc, which passes under the pelvis before the next plant.
    boot:[[null,0,-8],[null,0,0],[null,0,0],[null,0,22],
          [-53,2,48],[-37,11,49],[-11,8,26],[30,6,1]],
    rise:[-2,-1,2,1], load:[-1,0,1,0], pitch:[1,0,-1,0],
  },
  run: {
    distance:3.6, lead:45, width:12, sway:3, yaw:8, forward:15,
    boot:[[null,0,-10],[null,0,0],[null,0,26],[-66,1,54],
          [-59,19,70],[-29,34,67],[-5,26,39],[35,16,6]],
    rise:[0,-2,0,2], load:[-3,-4,-1,0], pitch:[1,2,0,-1],
  },
  crouchWalk: {
    distance:1.6, lead:37, width:19, sway:4, yaw:4, forward:15,
    boot:[[null,0,-3],[null,0,0],[null,0,0],[null,0,16],
          [-43,0,47],[-28,5,53],[-15,11,32],[20,6,5]],
    rise:[-1,0,1,0], load:[-2,-1,0,-1], pitch:[1,0,-1,0],
  }
};

export function studyPose(state) {
  const {step=0,event,stage=0}=state;
  if (event==='death' && stage<2) return backwardFall(stage);
  const pose=skeleton(state);
  if (pose.fall) return pose;
  const {low,run,hip,head,chest}=pose;
  const cycle=cycles[state.gait];
  // Keep the face over the chest as the body bends. Equipment follows this
  // same frame, including the two independently held pistols.
  if (!cycle) {
    if (low) head[2]-=6;
    return pose;
  }
  const phase=step*Math.PI/4;
  const stride=Math.cos(phase), weight=Math.sin(phase+.16);
  const sway=Math.round(-cycle.sway*weight), rise=cycle.rise[step%4];
  const impact=event==='hit' && stage===0;
  hip[1]+=cycle.load[step%4];
  // The opposite shoulder leads the planted foot slightly. Keep the weapon
  // near its sight line, allowing more swing only in the unoccupied hand.
  const swing=Math.cos(phase+.18);
  chest[0]+=-2*pose.swing+cycle.pitch[step%4];
  chest[1]+=-8*pose.swing-cycle.yaw*swing;
  chest[2]=(low?1:run?2:1.5)*weight;
  head[0]+=Math.round(cycle.sway*weight*.44);
  head[2]=cycle.forward-4*pose.recoil-(impact?12:0)+Math.round(Math.sin(phase*2));
  const joint=v=>add(hip,rotate(v,chest));

  const legs=sides.map(s=>{
    const key=(step+(s>0?4:0))%8;
    const [free,lift,flex]=cycle.boot[key];
    const co=Math.cos(flex*rad), si=Math.sin(flex*rad);
    const contact=flex>0?25:-11;
    // Pivot on the ground contact. Compensate for the whole figure's offset
    // so a planted boot does not slide sideways or float.
    const forward=free??(cycle.lead-key*cycle.distance*pixelsPerMetre/8+contact*(1-co)+12*si);
    const foot=[s*cycle.width-sway,lift-rise,forward];
    const ankle=add(foot,[0,12*co+si*contact,0]);
    const socket=add(hip,[s*14,1+s*weight*1.5,-s*stride*(low?4:6)]);
    const knee=bend(socket,ankle,[s*(low?.26:.11),0,1],low?41:46);
    return {s,foot,ankle,knee,socket,flex};
  });
  return {...pose,hip,head,chest,joint,legs,swing,sway,rise};
}

// Recoil while the boots still have purchase, then land on the hips with
// the heels sliding forward. The painted resting pose continues along -Z.
function backwardFall(stage) {
  const hip=stage?[0,34,-9]:[0,79,-4];
  const chest=stage?[-62,-2,1]:[-22,-5,5];
  const joint=v=>add(hip,rotate(v,chest));
  const head=joint([0,84,stage?8:4]);
  const hands=stage?[[-58,12,-4],[53,16,10]]:[[-61,86,16],[33,111,41]];
  const legs=sides.map(s=>{
    const socket=add(hip,[14*s,0,-s*3]);
    const ankle=stage ? [s*21,18,s<0?79:69] : [s*23,15,s<0?31:-11];
    const knee=bend(socket,ankle,[s*.45,1,1],46);
    return {s,socket,ankle,knee,flex:stage?(s<0?-51:-33):s<0?-6:8};
  });
  return {hip,chest,joint,head,hands,legs,fall:true,sway:0,rise:0};
}
