// Bake two vertical views. The game rotates each view around the actor's
// pivot continuously, so there is just one image per vertical camera.
import {figure} from './operator.mjs';
import {sampleFrame} from './bake.mjs';
import {wardrobe} from './cloth.mjs';
import {rotate} from './studio.mjs';
import {add, bend, sides} from './movement.mjs';
import {plusArt} from './plus-art.mjs';

// C's final two keys are frontal/side paintings only. Continue its backward
// motion on the ground for the two cameras those paintings don't cover.
function restingPose({stage}){
  const landing=stage===2;
  const hip=[0,landing?24:18,-5],chest=[landing?-78:-90,-2,0];
  const joint=p=>add(hip,rotate(p,chest));
  const head=joint([0,84,9]),hands=[[-59,10,-3],[52,11,11]];
  const legs=sides.map(s=>{
    const socket=add(hip,[s*13,0,0]);
    const ankle=[s*20,14,landing?81-s*3:88-s*2];
    const knee=bend(socket,ankle,[s*.3,1,.2],46);
    return {s,socket,ankle,knee,flex:landing?-58:-70};
  });
  return {hip,chest,joint,head,hands,legs,fall:true,sway:0,rise:0};
}

export function poleRaster(state,pole,art=plusArt) {
  const up=pole==='top';
  const resting=state.event==='death'&&state.stage>=2;
  const study=resting?{...art,pose:restingPose}:art;
  // Use the back of the hood as the crown. A horizontal face swatch
  // projected straight up would make Cold Front stare into the camera.
  const {g,pose}=figure(state,up&&poseFacingUp(state)?0:4,study);
  const m=wardrobe(state.skin);
  for(const part of g.parts){
    if(part.texture===m[4])part.options={...part.options,rounded:true,region:[.04,.07,.92,.8]};
    if(part.texture===m[15]||part.texture===m[13]){
      part.options={...part.options,rounded:true};
    }
  }
  if(!up){
    // The boot turnaround only shows the upper. Paint the outsole under
    // it, respecting the original roll of both feet on every stride.
    for(const {ankle,flex,s} of pose.legs)g.group(ankle,[flex,7*s,0],()=>{
      g.oval([0,-14,5],[25,7,45],0x352c29);
      g.oval([0,-16,7],[22,4,38],0x201d1d);
      for(let i=-2;i<=2;i++)for(const side of sides){
        g.box([side*5,-18,7+i*6],[8,1.8,3.8],0x443732,[0,side*16,0]);
      }
    });
  }
  // Bias the render target toward the muzzle, then undo this bias in
  // the stored quad. The longest barrels keep their actual world length.
  // The new running carry brings the Apex muzzle farther forward. Reserve
  // eight more pixels for it without shifting the ground pivot or the boots.
  const longStride=pose.carry&&state.item==='apex_338'&&pose.run;
  const bias=pose.fall?0:longStride?32:pose.run?24:40;
  const center=[-pose.sway,0,bias];
  const {data}=g.render({width:768,height:512,center,scale:2,
    yaw:up?180:0,pitch:up?90:-90,finish:study.finish});
  const [x,,z]=pose.head;
  const anchor=[(192+(up?-1:1)*(x+pose.sway))/2,(128-z)/2];
  return sampleFrame(data,state,pole,anchor,0,-bias);
}
function poseFacingUp(state){
  return state.event==='death'&&state.stage>=1;
}
