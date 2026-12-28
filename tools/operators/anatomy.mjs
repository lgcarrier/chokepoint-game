// Offline C+++ study. Shoulder landmarks are in the rotating chest frame.
// The motion bake fits each uniform to this rig in native sprite pixels.
import {fittedSuit} from './plus-art.mjs';
import {add,mix,sub} from './movement.mjs';
import {rotate} from './studio.mjs';
import {firearms} from './firearms.mjs';

const tactical={halfWidth:26.5,height:49,radii:[15,15.5,15,13.8,13,13.3,12.6,12.2,12.9,12.6,12,11,10]};
// A rolled sleeve ends at the elbow. Taper the exposed arm into the
// wrist in the same continuous sweep instead of adding a leather cuff.
const rolled={halfWidth:26.5,height:49,radii:[15,15.5,15,13.8,13,13.3,10.3,9.8,9.2,8.6,7.6,6.7,5.9]};
const cuts={
  cold_front:{halfWidth:28.5,height:49,radii:[16,16.4,15.8,14.4,13.6,13.7,13,12.2,13.2,12.9,12.1,11.1,10]},
  gi_7:tactical,sonder_9:tactical,c_squadron:tactical,navtac:tactical,
  jackal_crew:rolled,red_cell:rolled,free_rifles:rolled
};

// Retract the complete gun and both contacts together on a long reach.
// Intersect its barrel axis with the comfortable reach sphere of the support
// arm. Leaving room before full extension keeps a bend at the elbow.
function seatStock(socket,fixed,rotation,contact){
  const v=sub(add(fixed,rotate(contact,rotation)),socket);
  const axis=rotate([0,0,1],rotation);
  const along=v.reduce((sum,n,i)=>sum+n*axis[i],0);
  const radius=78;
  const room=Math.sqrt(Math.max(0,radius**2+along**2-Math.hypot(...v)**2));
  const pull=Math.max(0,along-room);
  for(let i=0;i<3;i++)fixed[i]-=pull*axis[i];
}

function posture(p,state,cut){
  if(p.fall)return p;
  const {low,run,hip,chest,joint,head}=p;
  const long=!!firearms[state.item]?.support;
  // Counter the loaded hip, letting the chest carry some of the weight.
  // Preserve the original cycle, all leg contacts and the camera-independent aim.
  if(p.moving)chest[2]*=-.68;
  if(!p.reach){
    const neck=joint([0,low?67:86,1]);
    head[1]=mix(head,neck,low?.4:.64)[1]+(low?2:0);
    head[0]=head[0]*.68+neck[0]*.32;
    if(run)head[2]+=3;
    p.crown=rotate([0,1,0],[low?5:run?4:1,0,chest[2]*.28]);
  }
  p.shoulder=s=>{
    const forward=long&&s>0||p.reach;
    const lift=state.event==='objectiveLowStanding'?-6:state.event==='objectiveOverheadKneeling'?6:0;
    return joint([s*(cut.halfWidth-(forward?2:0)),cut.height-(low?3:0)+lift,forward?12:3]);
  };
  p.seat=(fixed,o,contact)=>seatStock(p.shoulder(1),fixed,o,contact);
  // Free hands settle beside the thighs instead of bracing against the belt.
  // Draw and use poses still own the occupied hand's target.
  p.relaxed=s=>add(hip,[s*39,low?14:run?1:-13,low?49:19+s*p.swing*25]);
  return p;
}

export function anatomyArt(skin,version){
  if(!Object.hasOwn(cuts,skin))throw Error('Unknown uniform '+skin);
  if(version==='cpp')return fittedSuit(skin);
  if(version!=='cppp')throw Error('Unknown anatomy study '+version);
  const cut=cuts[skin],suit=fittedSuit(skin,cut.radii);
  return {...suit,pose:state=>posture(suit.pose(state),state,cut),
    freeArmPole:s=>[s*.2,-.4,-.85],fallSuit:fittedSuit(skin)};
}
