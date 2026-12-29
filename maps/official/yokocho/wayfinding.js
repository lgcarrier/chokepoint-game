import {kowloonBoard,kowloonFrame} from '../kowloon/kowloon-art.js';

// A shared print run for the route diagram, last-train displays and safety
// panels. Maps describe the actual route choices at the ticket concourse.
function printRun(T){
  const canvas=document.createElement('canvas');canvas.width=2048;canvas.height=1024;
  const c=canvas.getContext('2d');
  const text=(label,x,y,h,color='#e6ecea')=>{
    c.font='bold '+h+'px sans-serif';c.fillStyle=color;c.fillText(label,x,y);
  };
  const rect=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h);};
  for(let i=0;i<4;i++){
    c.save();c.translate(1024*(i%2),512*(i>>1));
    rect(0,0,1024,512,'#0f202d');rect(12,12,1000,488,'#efeee1');
    rect(24,24,976,96,'#142934');
    text(['横丁駅    YOKOCHO  /  GUIDE','出口    EXIT  •  SOUTH','設備室    SERVICE','終電    LAST TRAIN'][i],48,94,56);
    if(i===0){
      for(const [a,b,x,X,y,color] of [['アーケード','カラオケ',166,820,223,'#c53957'],['西口','サービス',312,752,363,'#14868c']]){
        rect(x,y,X-x,21,color);
        for(const [u,label] of [[x,a],[X,b]]){
          c.beginPath();c.arc(u,y+10,26,0,Math.PI*2);c.fillStyle=color;c.fill();
          text(label,u-c.measureText(label).width*.34,y-33,39,'#132b39');
        }
      }
      rect(485,223,22,223,'#1c5168');rect(477,213,38,38,'#112940');
      rect(477,355,38,38,'#112940');
      text('A   GAME CENTER',46,300,30,'#b32846');text('KARAOKE   B',737,300,30,'#b32846');
      text('タクシー   TAXI',539,454,35,'#132b39');
    }else if(i===1){
      for(const [x,title,sub] of [[43,'← B','KARAOKE'],[549,'A →','GAME CENTER']]){
        rect(x,142,437,297,x<100?'#145c78':'#b53259');
        text(title,x+79,332,150);text(sub,x+61,402,42);
      }
    }else if(i===2){
      rect(36,147,950,310,'#ecae25');
      for(let j=0;j<16;j++)rect(52+j*58,161,29,27,'#252e32');
      text('立入禁止',147,347,146,'#21272c');text('AUTHORIZED PERSONNEL ONLY',116,417,47,'#21272c');
    }else{
      rect(25,143,973,337,'#10212a');
      for(const [j,stop] of ['23:49    急行   Express      01','23:56    普通   Local           02','00:14    普通   Local           01'].entries()){
        text(stop,67,226+j*105,57,j?'#72eadb':'#ffc54b');
        rect(52,258+j*105,903,2,'#4c7070');
      }
    }
    c.restore();
  }
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  return new T.MeshBasicMaterial({map,name:'yokocho-transit-print'});
}

export function wayfinding(ctx){
  const {T,layout,draw,high,kit:k,cuboid:c,lamps,glow,sign}=ctx;
  const chart=printRun(T),blue=0x93eaff,gold=0xffc272,pink=0xff3c89;
  function light(x,y,z,col,power,r=6){
    lamps.push([x,y,z,col,power,r]);glow(x,y,z,col,.78);
  }
  function panel(i,x,y,z,nx,nz,w=2.9){
    const q=(u,v,d=0)=>[x+u*nz+nx*d,y+v,z-u*nx+nz*d];
    draw.beam(k.iron,q(-w/2-.045,0,-.042),q(w/2+.045,0,-.042),.082,w/2+.09);
    draw.polygon(chart,[q(-w/2,-w/4),q(w/2,-w/4),q(w/2,w/4),q(-w/2,w/4)],
      [nx,0,nz],1,[[0,0],[1,0],[1,1],[0,1]].map(([a,b])=>[(i%2+.006+.988*a)*.5,(1-(i>>1)+.006+.988*b)*.5]));
  }
  panel(0,47.5,1.31,36.29,0,1,2.78);
  panel(1,51,-1.75,56.7,0,-1);
  panel(3,45.3,-1.58,52,1,0,3.75);
  panel(0,49.4,-1.57,40.3,0,1,3.45);
  panel(3,45.3,-1.58,68,1,0,3.75);
  panel(2,75.4,-1.65,54.31,0,1,1.74);
  panel(2,81,-1.72,67.69,0,-1,1.74);
  panel(2,72.31,-1.67,48.7,1,0,1.61);
  const board=(text,tone,x,y,z,nx,nz,w,h=w*.291)=>{
    kowloonBoard(draw,k,sign(text,tone),x,y,z,nx,nz,w,h);
    light(x+nx*.52,y-.38,z+nz*.52,tone==='pink'?pink:tone==='amber'?gold:blue,1.14,7);
  };
  for(const [x,z,n,text,tone,w,y] of [
    [50.1,84,1,'地下鉄  ↓','cyan',4.2,3.36],[76,84,1,'B   カラオケ','pink',4,3.89],
    [42.5,50,-1,'地下鉄  ↓','cyan',5,3.3],[57.5,52,1,'地下鉄  ↓','cyan',5,3.3],
    // Suspend the north sign from the first interior rib, clear of the shop at Z 32.
    [50,46,1,'横丁商店街','amber',9.83,4.36],[50,33.4,-1,'横丁商店街','amber',9.83,4.36],
    [20,41.9,1,'A   ARCADE','pink',4.4,4.25],[34,21.9,-1,'2F  ↑','cyan',4,4.5]]){
    for(const s of [-1,1]){
      const X=x+s*(w*.5-.05);
      const bottom=x===34?.5:0;
      if(x===50)high.beam(k.iron,[x+s*2.38,y,z],[x+s*2.38,5.74,z],.056);
      else{
        c(k.iron,X,bottom,z,.14,y+.46-bottom,.14);
        c(k.chrome,X,bottom,z,.185,.46,.185);
        c(k[tone],X,y-1.96,z+.081*n,.071,1.65,.025);
      }
    }
    const W=x===50?5.33:w-.08,H=x===50?1.11:1.03;
    board(text,tone,x,y,z+n*.13,0,n,W,H);
    if(x===50)board(text,tone,x,y,z-n*.13,0,-n,W,H);
    else if(x===34)board('1F   ↓',tone,x,y,z-n*.13,0,-n,W,H);
    else if(x===42.5||x===57.5||x===50.1)board('出口   EXIT','amber',x,y,z-n*.13,0,-n,w-.08,H);
  }
  board('← A    B →','white',47.5,2.16,36.34,0,1,2.76,.53);
  board('ゲームセンター','pink',20,6.09,38.37,0,1,6.69,1.54);
  board('1F   A','pink',32.36,4.05,19.21,1,0,3.45);
  board('KARAOKE','pink',67.67,4.52,20,-1,0,5.24);
  board('カラオケ   B','amber',81,4.68,35.64,0,-1,4.9);
  board('タクシー','amber',52,5.02,95.32,0,-1,4.22);
  // Direction plates are just below the soffit. Keep the full headroom
  // over the treads and the rails open to sight across the bridge.
  for(const [x,z,nx,nz,text,tone] of [
    [47.3,59.5,0,1,'← A   B →','cyan'],[54,62,-1,0,'B  カラオケ','pink'],
    [42.53,60.34,0,1,'A   ↑','amber'],[49,73.45,0,-1,'タクシー  ↑','amber'],
    [70.5,62,1,0,'地下鉄   ↑','cyan'],[81,47,0,1,'B   ↑','pink'],[76,73.4,0,-1,'タクシー  ↑','amber'],
    [57.45,43.4,0,-1,'出口   EXIT','amber']]){
    board(text,tone,x,-.62,z,nx,nz,2.56,.54);
    if(x===57.45||x===42.53||x===49){
      const back=(u,v)=>[x-u*nz,-.62+v,z-nz*.112];
      draw.polygon(sign('地下鉄   SUBWAY','cyan'),[back(-1.28,-.27),back(1.28,-.27),back(1.28,.27),back(-1.28,.27)],
        [0,0,-nz],1,[[0,0],[1,0],[1,1],[0,1]]);
    }
    const soffit=x>=72?.2:x===54||x===70.5?-.2:-.26;
    for(const s of [-1,1])c(k.iron,x+s*nz-nx*.052,-.41,z+s*nx-nz*.052,.034,soffit+.42,.034);
  }
  for(const x of [17.67,22.33]){
    c(k.steel,x,.5,38,.39,4.72,.58);c(k.cyan,x,.81,38.31,.078,4.13,.048);
  }
  for(const [x,z,ny] of [[32.23,24,1.5],[32.23,26.3,2.65],[32.23,28.6,3.8],[8.26,28,2.72]]){
    const col=x<10?k.pink:k.cyan;
    c(k.iron,x,ny+.58,z,.077,.25,1.02);
    c(col,x+.027,ny+.66,z,.09,.084,.94);
    light(x+.25,ny+.86,z,x<10?pink:blue,.79,4.7);
  }
  // Two copper utility runs on the fire escape, carried by brackets.
  for(const z of [22.38,22.78,26.8,27.2]){c(k.chrome,32.29,3.29,z,.123,4.21,.13);
    for(let n=0;n<4;n++)c(k.iron,32.29,3.39+n*1.14,z,.18,.086,.18);}
  for(const [x,z,w,d] of [[48.9,44,6.4,.04],[49,52,6.4,.04],[49,67,6.4,.04],[63,62,.04,3.46],[79,52,8,.04]]){
    c(k.iron,x,-3.199,z,w,.004,d);
  }

  for(const f of layout.floors){
    if(!f.ceiling||f.id==='karaoke')continue;
    const {x0,x1,z0,z1}=f,across=x1-x0>z1-z0;
    const cold=f.surface==='subway_tile_reverb',n=Math.ceil(Math.max(x1-x0,z1-z0)/4.8);
    for(let j=0;j<n;j++){
      const t=(j+.5)/n,x=x0+(x1-x0)*(across?t:.5),z=z0+(z1-z0)*(across?.5:t);
      const y=layout.grade(f,x,z)+f.ceiling,span=Math.min(across?z1-z0:x1-x0,6.5);
      const pos=(u,v,s)=>[x+(across?s:u),y+v,z+(across?u:s)];
      high.beam(k.steel,pos(-span*.49,-.045,0),pos(span*.49,-.045,0),.18,.089);
      high.beam(k.iron,pos(-1.26,-.097,0),pos(1.26,-.097,0),.449,.11);
      for(const d of [-.103,.103])high.beam(cold?k.white:k.amber,pos(-1.1,-.158,d),pos(1.1,-.158,d),.079,.044);
      light(x,y-.24,z,cold?0xccf4ff:j%2?0xffdfac:0x8beded,cold?.76:1.04);
      if(!cold&&span>5)for(const dx of [-2.7,2.7]){
        high.beam(k.iron,pos(dx,-.085,-.32),pos(dx,-.085,.32),.14,.17);
        high.beam(k.amber,pos(dx,-.197,-.22),pos(dx,-.197,.22),.07,.058);
      }
    }
    // Longitudinal pipes, trunking and butterfly clips.
    const span=across?x1-x0:z1-z0;
    const at=(u,v,s)=>{
      const x=x0+(across?u:s),z=z0+(across?s:u);
      return [x,layout.grade(f,x,z)+v,z];
    };
    // Sleeves carry the supply lines into the soffit at open ends.
    for(const t of [.15,span-.15]){
      high.beam(k.iron,at(t,f.ceiling-.126,.35),at(t,f.ceiling-.126,1.143),.244,.269);
      high.beam(k.steel,at(t,f.ceiling-.263,.388),at(t,f.ceiling-.263,1.107),.182,.021);
    }
    for(const [offset,r,m] of [[.49,.16,k.iron],[.78,.079,k.steel],[1.04,.069,cold?k.glaze:k.red]]){
      high.beam(m,at(.15,f.ceiling-.141,offset),at(span-.15,f.ceiling-.141,offset),r,r);
      for(let j=.45;j<span;j+=1.92)high.beam(k.chrome,at(j,f.ceiling-.14,offset),at(j+.065,f.ceiling-.14,offset),r+.038);
    }
  }
  // Allow for the timetable cases, landing rails and recessed fans.
  const hatches={'junction-x1-44':[1,11.5],'junction-x1-64':[6],
    'junction-x0-44':[1],'junction-x0-66':[5.9],'subway-bend-z0-45':[8],
    'fast-bend-x0-60':[4.9],'utility-z0-53':[4.5,14.7],'utility-z1-53':[8.7],
    'basement-x1-46':[5.6,20.5],'basement-x0-64':[3.4],'basement-z0-72':[3.5]};
  for(const w of layout.walls){
    if(w.kind!=='service'&&w.kind!=='station')continue;
    const {a,b,inward}=w,{q,len,slab}=kowloonFrame(a,b,draw);
    if(!inward)continue;
    const side=Math.sign(inward[0]*(b[2]-a[2])-inward[2]*(b[0]-a[0]));
    if(a[1]!==b[1]){
      for(let j=.83;j<len;j+=2.2){
        const [x,y,z]=q(j,.5,side*.247);
        c(k.iron,x,y,z,.078,.23,.56);c(k.white,x+side*.04,y+.072,z,.036,.09,.48);
        light(x+side*.18,y+.12,z,blue,.48,4.62);
      }
    }else{
      for(const j of hatches[w.id]||[]){
        const t=.234*side;
        slab(k.steel,j-.54,j+.54,.35,2.09,t-.02,t+.02);
        slab(k.iron,j-.498,j+.498,.37,2.04,t+.022*side,t+.042*side);
        for(let i=0;i<12;i++)slab(k.steel,j-.39,j+.39,.53+i*.043,.55+i*.043,t+.043*side,t+.061*side);
        slab(k.chrome,j+.24,j+.38,1.09,1.12,t+.06*side,t+.085*side);
        for(const v of [.51,1.8])slab(k.steel,j-.5,j-.46,v,v+.12,t+.035*side,t+.059*side);
        slab(k.paint,j-.15,j+.15,1.54,1.63,t+.041*side,t+.047*side);
        slab(k.red,j-.13,j-.05,1.554,1.616,t+.046*side,t+.05*side);
      }
    }
  }
}
