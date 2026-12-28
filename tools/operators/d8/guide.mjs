// Orthographic paint references only. The model never enters the game.
// All the cameras see the same skeleton, contacts and solid equipment.
import {Studio,align,rotate} from '../studio.mjs';
import {skeleton,add,sub,mix,bend,sides} from '../movement.mjs';
import {studyPose} from '../motion-study.mjs';
import {equipment} from '../operator.mjs';
import {glove} from '../hands.mjs';

const palettes={
  // headwear, jacket, pants, webbing, boot, mask or skin
  gi_7:        [0x474861,0x444964,0x555667,0x424047,0x3b383c,0x73add5],
  sonder_9:    [0xc8a08a,0x41405a,0x474761,0x433f48,0x393438,0x262329],
  c_squadron:  [0x4e4857,0x47465c,0x535361,0x45414a,0x383335,0x363038],
  navtac:      [0x767451,0x77774d,0x727250,0x454339,0x413a34,0x282622],
  jackal_crew: [0x643f2d,0xaba088,0xb89370,0x905f3a,0x614134,0xcb9168],
  red_cell:    [0x333037,0x4d567c,0x505574,0xa6743f,0x966c46,0x292631],
  free_rifles: [0x513426,0x8d372c,0xb89474,0x683e31,0x6b4331,0xbf8157],
  cold_front:  [0xf7e8da,0xdacabc,0xdacabc,0x884d3d,0x664b3b,0x2d292a]
};
const viewPitch={level:0,above:45,below:-45,top:90,bottom:-90};
const merc=new Set(['jackal_crew','free_rifles','red_cell']);

// D's original eight-step low walk. For action variants retain footfall,
// turn and weight, and layer the same reactions used by the held-item rig.
function crawl(state){
  const pose=skeleton(state),step=state.step,k=step>>1,mid=step%2,pass=k%2,side=k<2?1:-1;
  const hip=mid?[side*(pass?-5:-2.6),pass?63:61,-10]:[pass?-side*6:side*2,pass?65:59,pass?-9:-11];
  const delta=pose.head[2]-22-pose.swing;
  const head=add(hip,[-hip[0]*.56+pose.head[0],63,32+delta]);
  const chest=[26+pose.chest[0]-30-2*pose.swing,side*(mid?(pass?2.6:-7.7):(pass?-4:-9.2))+pose.chest[1]-8*pose.swing,0];
  const joint=p=>add(hip,rotate(p,chest));
  const legs=sides.map(s=>{
    const swing=s===side;
    const [x,y,z,flex]=mid?(swing?(pass?[20,18,14,2]:[20,31,-29,47]):(pass?[22,20,-18,19]:[22,12,22,0])):
      [pass?(swing?16:20):23,pass?(swing?29:12):(swing?27:12),pass?(swing?-16:6):(swing?-36:38),swing?(pass?29:53):0];
    const ankle=[x*s,y,z],socket=add(hip,[15*s,1,(swing?-1:1)*(mid&&pass?-1:3)]);
    return {s,ankle,socket,knee:bend(socket,ankle,[s*.22,0,1],42),flex};
  });
  return {...pose,hip,head,chest,joint,legs,rise:0,sway:0,swing:Math.cos(step*Math.PI/4)};
}
export function model(state){
  const {skin}=state;
  const pose=state.event==='death'?skeleton(state):state.gait==='crouchWalk'?crawl(state):studyPose(state);
  const {hip,head,chest,joint,legs,fall,low}=pose;
  const g=new Studio();
  const [hat,shirt,pants,vest,boot,face]=palettes[skin],dark=0x27232a;
  const arctic=skin==='cold_front',bare=merc.has(skin);
  function limb(a,b,w,c){
    g.oval(mix(a,b,.5),[w,Math.hypot(...sub(b,a))+w*.7,w],c,align(sub(b,a)));
  }
  g.oval(hip,[60,38,46],pants,chest);
  g.oval(joint([0,29,0]),[67,79,52],vest,chest);
  g.oval(joint([0,32,-20]),[46,44,23],vest,chest);
  g.oval(joint([0,57,0]),[39,45,38],shirt,chest);
  for(const s of sides){
    g.box(joint([s*24,7,13]),[17,20,18],vest,chest);
    for(const x of [-1,0,1])g.box(joint([x*15,26+7*s,24]),[13,12,9],vest,chest);
  }
  const rot=fall?chest:[0,0,0];
  const h=p=>add(head,rotate(p,rot));
  g.oval(head,[arctic?55:47,55,51],hat,rot);
  g.oval(h([0,-5,15]),[arctic?35:39,39,27],face,rot);
  if(skin==='c_squadron')g.oval(h([0,-14,29]),[20,20,16],dark,rot);
  if(skin==='free_rifles')g.oval(h([0,4,0]),[49,11,54],shirt,rot);
  for(const s of sides){
    if(!bare&&!arctic)g.oval(h([s*22,-1,1]),[10,20,18],hat,rot);
    if(skin!=='gi_7')g.oval(h([s*8,-2,27]),[11,5,4],bare||skin==='c_squadron'?dark:0xc4926c,rot);
  }
  for(const {s,knee,socket,ankle,flex} of legs){
    limb(socket,knee,34,pants);limb(knee,ankle,27,pants);
    g.oval(knee,[31,30,32],pants);
    g.box(add(mix(socket,knee,.4),[s*14,0,0]),[12,20,21],pants);
    limb(ankle,mix(ankle,knee,.38),25,boot);
    g.group(ankle,[flex,6*s,fall?-Math.max(0,chest[2]-21):0],()=>{
      g.oval([0,-2,6],[24,22,42],boot);
      g.box([0,-9,6],[23,6,40],dark);
    });
  }
  const hands=equipment(g,state,pose);
  for(const [i,{p,rot,kind}] of hands.entries()){
    const s=sides[i],shoulder=joint([s*25,47,3]);
    const elbow=bend(shoulder,p,fall?[s*.35,-.15,1]:[s*.46,-1,-.28],37);
    if(fall)elbow[1]=Math.max(elbow[1],13);
    limb(shoulder,elbow,28,shirt);
    g.oval(elbow,[23,24,24],shirt);
    limb(elbow,p,bare?17:23,bare?(skin==='red_cell'?0xbb7651:face):shirt);
    glove(g,skin,p,s,rot,kind);
  }
  return {g,pose};
}

export function bounds({width,height,data}){
  let l=width,t=height,r=0,b=0;
  for(let y=0,i=3;y<height;y++)for(let x=0;x<width;x++,i+=4)if(data[i]){
    if(x<l)l=x;if(x>=r)r=x+1;if(y<t)t=y;b=y+1;
  }
  if(!r)throw Error('Empty guide');
  return [l,t,r,b];
}

// Render with overscan first. Elongated weapons can cross the nominal cell
// boundary in steep views. Fit only when necessary, around the same pivot.
export function guide({state,elevation,dir},density=2,rig=model(state)){
  const {pose,g}=rig;
  const level=elevation==='level',yaw=elevation==='top'?180:dir*45;
  const pivot=pose.fall?[.81,.63,.32,.32][state.stage]:pose.low?.63:.92;
  const center=[-pose.sway,(level?108:pivot*256/2.25)-pose.rise,0];
  const width=384*density,height=256*density,pad=96*density;
  const options={width:width+2*pad,height:height+2*pad,yaw,pitch:viewPitch[elevation],center};
  let scale=state.gait==='crouchWalk'?.958:1;
  const render=()=>g.render({...options,scale:scale*density});
  let image=render(),box=bounds(image);
  const safe=5*density;
  const factor=Math.min(1,(height/2-safe)/Math.max(options.height/2-box[1],box[3]-options.height/2),
    (width/2-safe)/Math.max(options.width/2-box[0],box[2]-options.width/2));
  if(!level&&factor<1){
    scale*=factor;
    image=render();box=bounds(image);
  }
  let top=pad;
  if(level){
    // Keep boot contact and body weight in the same native frame as B.
    if(pose.fall)top=box[3]-236*density;
    else top=Math.min(box[1]-safe,Math.max(top,box[3]-height+safe));
  }
  const native=box.map((v,i)=>(v-(i%2?top:pad))/density);
  if(native[0]<1||native[1]<1||native[2]>383||native[3]>255)
    throw Error('Clipped guide '+JSON.stringify({state,elevation,dir,native}));
  const data=Buffer.alloc(width*height*4);
  for(let y=0;y<height;y++){
    const start=((top+y)*options.width+pad)*4;
    image.data.copy(data,y*width*4,start,start+width*4);
  }
  return {width,height,data,bounds:native,scale,pivot};
}
