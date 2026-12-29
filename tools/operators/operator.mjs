// Full-body bake. The torso, head, sleeves, cargo pockets and boots follow the
// same rig throughout the action, including when wrists pass below the belt.
import {Studio,rotate} from './studio.mjs';
import {wardrobe} from './cloth.mjs';
import {skeleton,add,sub,scale,mix,sides} from './movement.mjs';
import {firearms,drawFirearm,magazineAt} from './firearms.mjs';
import {drawEquipment,supportSpacing} from './equipment.mjs';

import {sleeve,glove} from './hands.mjs';

const short=new Set(['jackal_crew','red_cell','free_rifles']);
const grenades=new Set(['frag_grenade','smoke_grenade','stun_grenade']);
const top=(p,h)=>add(p,[0,h,0]);
const lower=(p,h)=>add(p,[0,-h,0]);

// The profile panel faces the camera even as the rib cage twists. Project
// its painted opening with the same tilt and depth padding as Raster.fabric.
export function profileSeam(a,b,width,depth,side,[u,v]){
  const [dx,dy,dz]=sub(a,b),length=Math.hypot(dy,dz);
  const height=length+depth*Math.abs(dx)/Math.hypot(dx,length);
  const up=(.5-v)*height/length,back=(u-.5)*width/length;
  // Raster.fabric uses 88% of the collar-to-belt depth change (t * .44).
  return add(mix(a,b,.5),[side*depth/2+dx*(.5-v)*.88,dy*up+dz*back,dz*up-dy*back]);
}

function dressed(g,skin,material,pose,direction,study){
  const {hip,head,chest,joint,legs,low}=pose;
  const d=Math.min(direction,8-direction), flip=direction>4;
  const oblique=d===1||d===3;
  const arctic=skin==='cold_front';
  const headWidth=arctic?56:skin==='c_squadron'?53:skin==='free_rifles'&&d!==0?54:46;
  const crown=pose.crown??(pose.fall?rotate([0,1,0],chest):[0,1,0]);
  const hem=pose.hem??-4;
  g.cloth(top(hip,13),lower(hip,18),51,33,material[11],{rounded:true,region:[.17,.63,.66,.28],light:.81});
  g.cloth(joint([0,low?52:61,0]),joint([0,hem+2,0]),55,42,material[5],{cap:0,region:[.21,.12,.58,.7],light:.8,rounded:true});
  g.cloth(sub(head,scale(crown,8)),joint([0,43,0]),36,34,material[7],{cap:0,rounded:true,region:[.2,.15,.6,.7],light:.86});
  const plank=d===2?6:d<2?5:7;
  const collar=joint([0,low?53:62,0]),belt=joint([0,hem,0]);
  const width=d===2?57:oblique?69:65,depth=52;
  g.cloth(collar,belt,width,depth,material[plank],{flip,cap:0});
  if(!arctic){
    g.cloth(joint([0,58,-21]),joint([0,-2,-21]),d===2?25:oblique?48:58,27,material[7],{flip,cap:0,light:.9});
  }
  // The view-dependent painted head has a rounded depth profile. A gun can
  // pass in front of it or disappear behind it at another angle.
  g.cloth(add(head,scale(crown,27)),sub(head,scale(crown,29)),headWidth+(oblique?3:0),54,material[d],{flip,cap:0});
  if(study){
    study.trousers(g,skin,material,pose,direction);
    if(d===2&&study.armhole)return profileSeam(collar,belt,width,depth,flip?-1:1,study.armhole);
    return;
  }
  for(const {s,knee,socket,ankle,flex} of legs){
    const near=direction===0||direction===4||s===(flip?-1:1);
    const lit=near?1:.82;
    g.cloth(top(knee,14),lower(knee,14),28,28,material[11],{cap:0,rounded:true,region:[.19,.52,.62,.35],light:lit});
    g.cloth(socket,knee,32,31,material[11],{flip:s<0,sections:true,rounded:true,cap:.89,light:lit,region:[.1,arctic||short.has(skin)?.09:.48,.8,arctic||short.has(skin)?.84:.48]});
    g.cloth(knee,mix(ankle,knee,.17),27,25,material[11],{sections:true,rounded:true,cap:.78,light:lit,region:[.08,arctic||short.has(skin)?.18:.5,.84,arctic||short.has(skin)?.78:.46]});
    const rot=[flex,7*s,pose.fall?-Math.max(0,pose.chest[2]-21):0],local=p=>add(ankle,rotate(p,rot));

    if(!arctic&&!short.has(skin)&&d<3){
      const guard=add(knee,[s*2,0,9]);
      g.cloth(top(guard,14),lower(guard,13),d===2?18:25,16,material[11],{region:[.13,.13,.74,.45],cap:0,rounded:true,light:lit});
    }
    const footSide=d===0||d===4?0:1;
    const bootTex=footSide?14:d===0?13:15;
    g.cloth(local([0,20,footSide?6:4]),local([0,-12,footSide?6:4]),footSide?(d===2?42:35):26,footSide?34:45,material[bootTex],{flip:footSide?flip:s<0,cap:0,light:lit});
    if(near&&(d===2||oblique)){
      const pouch=add(mix(socket,knee,.42),[15*s,0,0]);
      const axis=scale(sub(knee,socket),.25);
      g.cloth(sub(pouch,axis),add(pouch,axis),d===2?22:15,12,material[12],{flip,cap:.4});
    }
  }
  if(skin==='free_rifles')g.cloth(sub(head,scale(crown,16)),sub(head,scale(crown,32)),48,41,material[5],{region:[.22,.04,.56,.22],rounded:true});
}
export function equipment(g,state,pose){
  const {item,event,stage=0,raised}=state;
  const {low,hip,swing,run,moving,recoil,reach}=pose;
  const head=pose.carry??pose.head;
  const palms=[],gun=firearms[item],left=event==='fireLeft',shoot=event==='fire'||left;
  const reload=event==='reload',pull=reload?[.1,1,.3][stage]:0;
  const hand=(p,rot,kind)=>({p,rot,kind});
  if(pose.fall)return pose.hands.map(p=>hand(p,pose.chest,'idle'));
  if(gun?.support){
    const aim=shoot?-5:reload?[-14,-22,-6][stage]:(run?18:low?3:7)+(pose.carryPitch??0);
    const o=[aim, reload?14:(moving?2*swing:0),reload?-27:0];
    const stock=gun.stock || [0,9,-24];
    const rear=add(head,[-12,-22+(shoot?4:reload?-14:0),-6-recoil*4]);
    const fixed=sub(rear,rotate(stock,o));
    fixed[2]=Math.max(fixed[2],head[2]+16);
    const support=reload&&stage<2?(magazineAt(item,pull)||[0,-1,20]):gun.support;
    const contact=add(support,[4,-3,0]);
    pose.seat?.(fixed,o,contact);
    const here=p=>add(fixed,rotate(p,o));
    g.group(fixed,o,()=>drawFirearm(g,item,{reload:pull,recoil}));
    palms.push(hand(fixed,o));
    palms.push(hand(here(contact),o,'support'));
  } else if(gun){
    const dual=item==='moretti_twin_40';
    for(const s of dual?sides:[-1]){
      const pop=shoot&&(s===1?left:!left)&&stage===0;
      const o=[pop?-11:shoot?0:reload?-26:dual?14:9,dual?s*2:0,reload?20*s:0];
      const stagger=dual&&pose.stagger?pose.stagger:swing*3+6;
      const p=add(head,[dual?s*22:-4, (dual?-38:-29)+(pop?6:0)-s*stagger,(dual?47:53)+s*swing*6-(pop?6:reload?15:0)]);
      g.group(p,o,()=>drawFirearm(g,item,{reload:pull,recoil:pop?1:0}));
      palms.push(hand(p,o));
      if(!dual)palms.push(hand(add(p,reload?[6,-11-pull*9,0]:[9,-3,3]),o,reload?'support':'brace'));
    }
  } else if(reach){
    const near=low?55:104;
    const target={objective:25,objectiveStanding:80,objectiveLowStanding:65,objectiveShelfStanding:93,
      objectiveRaisedStanding:147,objectiveRaisedKneeling:105,objectiveOverheadKneeling:166}[event]??near;
    for(const s of sides){
      const p=[s*14,target+4*s*(stage===1?1:stage===2?-1:0),hip[2]+(low?57:42)];
      const o=[14,-s*15,0];
      palms.push(hand(p,o,item==='defusal_kit'?'tool':'reach'));
      if(item==='defusal_kit')g.group(p,o,()=>drawEquipment(g,item,{stage:s<0?'pliers':'reader'}));
    }
  } else if(item==='c4'||item==='defusal_kit'){
    // Cup the lower ends of the charge. A slight turn leaves the control
    // panel visible past the knuckles in both profile cameras.
    const charge=item==='c4';
    const o=charge?[5,13,-5]:[9,0,0],center=add(head,[0,-39,charge?35:30]);
    g.group(center,o,()=>drawEquipment(g,item));
    for(const s of sides){
      const grip=rotate([s*supportSpacing[item]/2,charge?-5:0,charge?-2:0],o);
      palms.push(hand(add(center,grip),o,'box'));
    }
  } else if(item==='ballistic_shield'){
    const sidearm=state.companion||'kron_p28',knife=sidearm==='combat_knife';
    const p=add(head,[raised?1:29,raised?-23:low?-36:-56,39]);
    const o=raised?[0,0,0]:[-14,37,-13];
    g.group(p,o,()=>drawEquipment(g,item,{raised}));
    const slash=knife&&shoot;
    const r=add(head,slash?[[-38,-32,26],[-20,-29,61],[-2,-44,47]][stage]:
      [raised?-32:-24,raised?-46:shoot?-23:reload?-32:-37,raised?23:reload?32:46]);
    const angle=slash?[[-39,-24,0],[-4,22,0],[18,51,0]][stage]:
      [knife?-20:shoot?-7:reload?-22:raised?35:10,knife?18:0,reload?-18:0];
    g.group(r,angle,()=>knife?drawEquipment(g,sidearm):drawFirearm(g,sidearm,{reload:pull,recoil}));
    palms.push(hand(r,angle,knife?'knife':'grip'),hand(p,o,'grip'));
  } else {
    const knife=item==='combat_knife', prime=event==='prime',throwing=event==='throw';
    const release=throwing&&stage===1;
    for(const s of sides){
      let p=pose.relaxed?.(s)??add(hip,[s*37,low?20:0,low?47:16+s*swing*29]);
      let o=[0,0,0];
      if(s<0&&knife){
        p=add(head,shoot?[[ -38,-26,14],[-5,-28,53],[25,-33,35]][stage]:[-29,-44,39]);
        o=shoot?[[-36,-30,0],[-4,36,0],[10,60,0]][stage]:[-23,27,0];
      }else if(grenades.has(item)){
        if(s<0)p=add(head,release?[-26,-23,47]:throwing?[-40,-9,-29]:prime?[-9,-37,41]:[-28,-46,36]);
        else if(prime)p=add(head,[6,-29,43]);
      }
      if(s<0&&item!=='unarmed'&&!release)g.group(p,o,()=>drawEquipment(g,item,{stage:prime?'prime':'idle'}));
      palms.push(hand(p,o,s<0&&knife?'knife':s<0&&grenades.has(item)&&!release?'grenade':release||prime?'reach':'idle'));
    }
  }
  return palms;
}
export function figure(state,direction,study){
  const {skin}=state,material=wardrobe(skin),g=new Studio(),pose=(study?.pose??skeleton)(state);
  if(pose.fall&&study?.fallSuit)study=study.fallSuit;
  const seam=dressed(g,skin,material,pose,direction,study);
  const hands=equipment(g,state,pose);
  for(const [i,{p,rot,kind}] of hands.entries()){
    const s=sides[i];
    const shoulder=pose.shoulder?.(s)??(study?pose.joint([s*24,43,3]):
      pose.joint([s*27,51,(s>0&&firearms[state.item]?.support)?14:1]));
    // Cover the armhole when the bracing arm reaches forward of the vest.
    if(!study){
      const cap=pose.joint([s*26,47,0]);
      g.cloth(top(cap,12),lower(cap,13),25,24,material[8],{rounded:true,cap:0,region:[.09,.06,.82,.43],light:.9});
    }
    const near=s*(direction<4?1:-1)>=0;
    sleeve(g,skin,material,s,shoulder,p,pose.fall?'fall':pose.reach,near,study,kind,near?seam:undefined);
    glove(g,skin,p,s,rot,kind,study?.gloves);
  }
  return {g,pose};
}
