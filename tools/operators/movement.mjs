// Art-space coordinates are measured at native sprite resolution. Yaw affects
// projection only. All eight cameras see the same joints at a given key.
import {rotate} from './studio.mjs';
export const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
export const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
export const scale=(a,k)=>[a[0]*k,a[1]*k,a[2]*k];
export const mix=(a,b,k)=>add(a,scale(sub(b,a),k));
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const normal=a=>scale(a,1/(Math.hypot(...a)||1));
export const sides=[-1,1];
export function bend(from,to,pole,length){
  const axis=normal(sub(to,from)),height=Math.sqrt(Math.max(0,length**2-dot(sub(to,from),sub(to,from))*.25));
  const unit=normal(sub(pole,scale(axis,dot(axis,pole))));
  return add(mix(from,to,.5),scale(unit,height));
}

const strides={
  walk:[[41,0,-7],[20,0,0],[0,0,0],[-20,0,6],[-39,0,35],[-36,9,56],[-9,13,32],[24,8,3]],
  run:[[56,0,-14],[20,0,0],[-20,0,4],[-55,2,54],[-62,20,67],[-49,51,86],[-5,54,58],[41,26,20]],
  crouchWalk:[[37,0,0],[18,0,0],[0,0,0],[-18,0,15],[-36,0,54],[-31,5,62],[-10,9,41],[16,7,12]]
};
export function skeleton({gait='idle',step=0,event,stage=0}){
  if(event==='death')return fall(stage);
  const low=gait.startsWith('crouch')||event==='objective'||event?.endsWith('Kneeling');
  const jump=gait==='jump'||gait==='crouchJump', run=gait==='run';
  const moving=!!strides[gait];
  const phase=moving?step*Math.PI/4:0,swing=moving?Math.round(Math.cos(phase)):0;
  const sway=moving?Math.round(-Math.sin(phase)*(low?4:run?3:5)):0;
  const rise=moving?Math.round(Math.cos(phase*2)*(low?-1.4:run?2.5:-1.8)):step%2?1:0;
  const recoil=/^fire/.test(event)&&stage===0?1:0;
  const hit=event==='hit'&&stage===0;
  const reach=event?.startsWith('objective');
  const lean=(low?30:run?17:8)+(hit?-10:reach?6:0)-2*recoil+2*swing;
  const turn=(moving?8*swing:0)+(event==='reload'?8:0);
  const hip=[0, low?55:run?93:95,low?-9:run?-6:0];
  const chest=[lean,turn,0],joint=v=>add(hip,rotate(v,chest));
  const head=[hit?3:0,low?116:181,hip[2]+(low?31:run?27:11)-4*recoil-(hit?15:0)+swing];
  const legs=sides.map(s=>{
    const key=(step+(s>0?4:0))%8;
    let [forward,lift,flex]=moving?strides[gait][key]:[s*(low?-31:-9),0,low&&s>0?47:0];
    if(jump){
      const t=step%4;
      forward=(s>0?-1:1)*[18,32,26,20][t];
      flex=(s>0?[18,64,41,4]:[-3,8,15,0])[t];
      lift=s>0?[0,17,10,0][t]:0;
    }
    const foot=[s*(low?20:17)-sway*.82,lift-rise,forward];
    const ankle=add(foot,[0,12*Math.cos(flex*Math.PI/180)+Math.abs(Math.sin(flex*Math.PI/180))*(flex>0?25:11),0]);
    const socket=add(hip,[s*14,1,-s*Math.cos(phase)*(moving?5:0)]);
    const knee=bend(socket,ankle,[s*(low?.32:.14),0,1],low?41:46);
    return {s,foot,ankle,knee,socket,flex};
  });
  return {hip,head,chest,legs,joint,low,swing,sway,rise,run,moving,recoil,reach};
}

// Collapse onto the right side, with the legs folding and the arms releasing
// the item. Project that same fall for all observers, including the end pose.
function fall(stage){
  const hip=[[0,86,0],[-8,58,0],[-12,33,0],[-13,34,0]][stage];
  const chest=[[6,0,12],[12,0,31],[5,0,63],[0,0,91]][stage];
  const joint=v=>add(hip,rotate(v,chest));
  const head=joint([0,84,9]);
  const hands=[[[-46,81,20],[33,94,24]],[[-70,39,23],[35,67,16]],
    [[-77,12,31],[0,42,38]],[[-118,11,33],[-33,18,45]]][stage];
  const legs=sides.map(s=>{
    const socket=joint([s*12,0,0]);
    const ankle=[[s*16,13,s*-13],[s*16+11,13,s*-20],[s*14+52,13,s*-21],[s*8+68,13,s*-24]][stage];
    const knee=bend(socket,ankle,[.28,.12,1],45);
    return {s,socket,ankle,knee,flex:0};
  });
  return {hip,chest,head,legs,hands,joint,fall:true,sway:0,rise:0};
}
