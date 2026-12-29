// The weapon supplies the palm transform. Build each grasp once in its local
// space so that all the knuckles follow recoil, aim and reload together.
import {align} from './studio.mjs';
import {add,sub,scale,mix,bend} from './movement.mjs';

// Dorsum, fingers, heel of the hand, cuff binding. The mercenaries' rolled
// sleeves leave their forearms and hands uncovered.
const colors={
  cold_front:[0x794843,0x8f5a50,0x5e3633,0xa37265],
  gi_7:[0x424359,0x56576a,0x2e2d3e,0x76748b],
  c_squadron:[0x48434b,0x5c555c,0x312f35,0x756e76],
  sonder_9:[0x4b4245,0x625659,0x342d33,0x846f63],
  navtac:[0x473e33,0x605446,0x332e26,0x847451],
  jackal_crew:[0xc78860,0xd4986d,0xa46243],
  red_cell:[0xd4915d,0xe4a166,0xb56c41],
  free_rifles:[0xbc7951,0xd18b5e,0x9f5b3b]
};
const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x];
const unit=a=>scale(a,1/(Math.hypot(...a)||1));

// A strand has a ring at each joint. Tapering the last phalanx and flattening
// the pads keeps the silhouette distinct even when each digit is 3 px wide.
function handMesh(kind){
  const layers=new Map();
  function strand(layer,path,axis=[0,1,0]){
    if(!layers.has(layer))layers.set(layer,{position:[],normal:[],indices:[]});
    const {position,normal,indices}=layers.get(layer);
    const n=10;
    let across=axis;
    for(let j=0;j<path.length;j++){
      const p=path[j],prev=path[j-1]||p,next=path[j+1]||p;
      const tangent=unit(sub(next,prev));
      const out=unit(cross(tangent,across));
      across=cross(out,tangent);
      const base=position.length/3, r=p[3], d=p[4]??r;
      const slope=(next[3]-prev[3])/Math.hypot(...sub(next,prev));
      for(let i=0;i<n;i++){
        const a=i*2*Math.PI/n,x=Math.cos(a),y=Math.sin(a);
        const offset=add(scale(across,x*r),scale(out,y*d));
        position.push(...add(p,offset));
        normal.push(...unit(sub(add(scale(across,x),scale(out,y*r/d)),scale(tangent,slope))));
        if(j){
          const b=base+i,c=base+(i+1)%n;
          indices.push(b-n,c-n,b,c-n,b,c);
        }
      }
    }
  }
  const palm=(path,axis)=>strand(0,path,axis);
  const finger=(path,axis)=>strand(1,path,axis);
  const heel=(path,axis)=>strand(2,path,axis);
  // Barrel runs parallel to the fore-end. The fingertips wrap up its far
  // side and the thumb extends forward along the near side.
  if(kind==='support'||kind==='knife'||kind==='tool'){
    const knife=kind==='knife',tool=kind==='tool';
    const x=knife?0:tool?-.5:-4,y=knife?0:tool?4:3;
    const w=knife?3.2:tool?5.5:4;
    palm([[1,-2,-10,.2],[1,-2,-8,5.3,5.9],[x+w,-1,-4,6.1,5.1],
      [x+w,-.5,2,5.8,4.3],[x+w,0,6,4.4,3.5],[x+w,0,8,.3]]);
    heel([[0,-3,-7,.1],[x/2,-3,-4,4.2,6],[x,-3,1,3.7,6],[x,-3,6,1]]);
    for(let i=0;i<4;i++){
      const z=5.5-i*3.65,r=2.08-(i===3?.4:0),rise=y+2-i*.72;
      finger([[x+w+1,-1,z,r],[x+w,-3.6,z,r+.15],[x,-4.1,z,r-.1],
        [x-w,-2.9,z,r+.05],[x-w-1.2,y-3,z+.1,r-.24],
        [x-w-1.4,y-1,z+.2,r-.1],[x-w-.7,rise,z+.3,r-.55],
        [x-w+.3,rise+1,z+.3,.1]],[0,0,1]);
    }
    finger([[3,0,-6,3.2],[x+w+2,y,-3,3],[x+w+1.4,y+2,1,2.5],
      [x+w+.6,y+2.8,6,2],[x+w,y+2.8,8,.15]]);
  }else if(kind==='idle'||kind==='reach'){
    const open=kind==='reach';
    // The resting hand hangs beside the belt. A released or working hand
    // opens forward, with the index finger reaching farthest.
    const at=([x,y,z,r,d])=>open?[x,-z,-y,r,d]:[x,y,z,r,d];
    const axis=open?[0,1,0]:[0,0,1];
    palm([[0,9,0,.2],[0,5,0,6.1,5.3],[1,0,0,7.4,5.3],
      [1,-3,0,7,4.2],[1,-5,0,.3]].map(at),axis);
    for(let i=0;i<4;i++){
      const z=5.1-3.4*i,r=i===3?1.65:1.96;
      const tip=-11+i*.85;
      const curl=open?[[1,tip+1,z,r-.45],[.25,tip-1,z,.1]]:
        [[-2,tip+1,z,r-.25],[-4,tip+3,z,r-.4],[-4,tip+4,z,.1]];
      finger([[3.2,-2,z,r],[2.9,-5,z,r],[1.7,tip+3,z,r-.1],...curl].map(at),axis);
    }
    finger([[-1,4,3,3.3],[-3,.5,5,2.9],[-5,-3,open?8:5,2.2],
      [-5,-5,open?9:4,.1]].map(at),axis);
  }else{
    // For a pistol or long gun, the trigger finger sits above the three
    // curled fingers. Other holds follow the radius and depth of the prop.
    const box=kind==='box',grenade=kind==='grenade',brace=kind==='brace';
    const spread=box?9.6:grenade?10.9:brace?5.5:4.7;
    const outer=box?5:grenade?7:brace?2:5;
    const far=brace?-10:box?-4:-5;
    heel([[0,-1,-10,.2],[0,-1,-8,5.3,5.2],[1,-1,-5,7.1,6],[2,-1,-2,5,3]]);
    palm([[2,-1,-8,.2],[outer-1,-1,-5,6.1,4.4],[outer,-1,-1,7.8,4.4],
      [outer,-1,spread*.7,7.2,3.1],[outer,-1,spread,1,1]]);
    for(let i=0;i<4;i++){
      const r=i===3?1.7:2;
      const y=4.2-i*3.7+(brace?-1.2:0);
      const z=spread+(i===0&&!box&&!brace&&!grenade?2:0)-i*(grenade?1.25:.35);
      const end=grenade?(i===3?-1:0):i===0&&!box&&!brace?-2:far;
      const mid=(outer-1.2+end)/2;
      finger([[outer,y,-1,r],[outer+1.8,y,z*.56,r+.34],
        [outer-.6,y-.35,z,r],[outer-3,y-.7,z+1,r-.1],
        [mid,y-.4,z+1.2,r-.31],[end+1.6,y-.35,z+.45,r-.15],
        [end+.45,y-.3,z-.5,r-.4],[end,y-.3,z-1.45,.1]]);
    }
    for(const y of [-3.9,-.4,3.1]){
      finger([[outer+2.3,y*.63,-5,.12],[outer+3.7,y*.82,-2,.64],
        [outer+3.85,y,1,.95],[outer+2.65,y,spread*.57,.65],[outer+1,y,spread*.74,.15]]);
    }
    if(grenade){
      finger([[-1,-1,-4,3.5],[-5,1,-3,3.2],[-7,4,-1,2.6],[-8,8,2,2],[-8,9,3,.1]]);
    }else if(box||brace){
      finger([[1,0,-6,3.7],[outer,4,-4,3.2],[outer,6,1,2.5],
        [outer-1,6,5,2],[outer-2,6,7,.1]]);
    }else{
      finger([[1,0,-7,3.6],[-3,2,-6,3.4],[-5,3,-3,2.85],
        [-5,2.8,1.8,2.4],[-4.6,2.7,4.5,1.95],[-4,2.7,6,.1]]);
    }
  }
  return Array.from(layers,([index,{position,normal,indices}])=>[index,{
    attributes:{position:{array:position},normal:{array:normal}},index:{array:indices}
  }]);
}

const hands=new Map();
export function glove(g,skin,palm,side,o=[0,0,0],kind='grip',gloves){
  if(!hands.has(kind))hands.set(kind,handMesh(kind));
  const palette=gloves?.palette??colors[skin],size=gloves?.size??1;
  for(const [i,mesh] of hands.get(kind))g.mesh(mesh,palm,[side*size,size,size],palette[i],o);
}

// Short sleeves expose the forearm between the rolled hem and the palm.
// Paint the highlights lengthwise so tendons converge toward a narrow wrist.
const forearms=new Map();
function forearm(skin){
  if(forearms.has(skin))return forearms.get(skin);
  const color=colors[skin][0];
  const levels=[96,48,24].map(width=>{
    const height=width*2,data=new Uint8Array(width*height*4);
    for(let y=0;y<height;y++)for(let x=0;x<width;x++){
      const t=y/height,u=(x+.5)*2/width-1;
      const r=(.87+.15*Math.sin(Math.PI*Math.min(1,t*2))-.28*t)
        *Math.sqrt(1-Math.max(0,(.15-t)/.15,(t-.9)/.1)**2);
      if(Math.abs(u)>=r)continue;
      const a=u/r;
      const delta=a-.32*t+.24*Math.sin(t*4);
      const band=(x,w)=>Math.exp(-x*x*w);
      const grain=Math.sin(51*x+32*y+6*Math.sin(7*x+9*y))*.06;
      const stroke=t+.045*Math.sin(a*6);
      const tendon=a-.21*Math.cos(t*4.5)-.022*Math.sin(28*t+8*a);
      const light=.95-.09*a-.31*a**4+.17*band(delta,8)-.24*band(delta-.45,75)
        +.08*band(delta-.59,120)-.22*band(t-.06,210)
        +(.24*band(tendon+.27,140)-.18*band(tendon+.16,160))*t
        +(.17*band(tendon-.25,240)-.23*band(tendon-.15,240))*t
        +(.04*Math.sin(68*t+14*a)+.055*Math.sin(120*t+24*a))*band(stroke-.35,55)
        -.19*band(stroke-.84,760)+.14*band(stroke-.87,760)
        +.14*band(t-.25,65)*band(a+.3,14)+grain;
      const p=(y*width+x)*4;
      for(let i=0;i<3;i++)data[p+i]=Math.min(255,((color>>(16-i*8))&255)*light);
      data[p+3]=255;
    }
    return {width,height,data};
  });
  forearms.set(skin,levels);
  return levels;
}

export function armBend(s,shoulder,palm,reach,study,kind){
  const relaxed=kind==='idle'&&study?.freeArmPole?.(s);
  const elbow=bend(shoulder,palm,reach==='fall'?[s*.35,-.15,1]:relaxed||[s*.46,-1,-.28],
    study?.armLength?.(shoulder,palm)??37);
  if(reach==='fall')elbow[1]=Math.max(elbow[1],13);
  return elbow;
}

export function sleeve(g,skin,m,s,shoulder,palm,reach,near,study,kind,seam=shoulder){
  const palette=colors[skin],bare=palette.length===3;
  const elbow=armBend(s,shoulder,palm,reach,study,kind);
  const axis=unit(sub(elbow,palm)),back=d=>add(palm,scale(axis,d));
  const options={sections:true,flip:s<0,light:near?1:.86};
  // The wrist is always connected, including end-on views of a bent arm.
  g.rod(back(12),back(1),11.5,palette[bare?0:2]);
  g.oval(back(4),[12,12,12],palette[0]);
  // Fit only the fabric to the vest once the elbow and grip are solved.
  if(study)return study.sleeve(g,m,s,seam,elbow,back,palette,bare&&forearm(skin),near);
  if(bare){
    g.oval(elbow,[15,16,15],palette[2]);
    g.cloth(elbow,back(6.6),20,17,forearm(skin),{...options,cap:.41});
    g.cloth(mix(shoulder,elbow,-.12),mix(shoulder,elbow,.88),27,27,m[8],
      {...options,cap:.46,rounded:true,region:[0,0,1,.81]});
    g.cloth(mix(elbow,shoulder,.22),mix(elbow,palm,.07),25,25,m[8],
      {...options,cap:.12,rounded:true,region:[.04,.62,.92,.235]});
  }else{
    g.cloth(mix(elbow,shoulder,.24),mix(elbow,palm,.16),22,22,m[8],
      {...options,cap:.6,rounded:true,region:[.13,.47,.74,.33]});
    g.cloth(shoulder,elbow,28,28,m[8],
      {...options,cap:.93,rounded:true,region:[0,0,1,.83]});
    g.cloth(elbow,back(12),24,25,m[9],
      {...options,cap:.7,rounded:true,region:[.04,.08,.92,.89]});
    g.group(back(10),align(axis),()=>{
      g.rod([0,-2,0],[0,3,0],15,palette[2]);
      g.rod([0,-1.5,0],[0,-.5,0],15.1,palette[3]);
    });
  }
}
