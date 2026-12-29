import { marqueeVan } from '../../shared/marquee-exterior.js';

// The fruit, ice, fish scales and hand-lettered prices use one 2K sheet.
// The bottom layer in a tray is packed flat. Individual fruit above that
// layer sample a single piece of skin, with real relief at the rim.
function kowloonMarketSheet(T,random) {
  const sheet=document.createElement('canvas');
  sheet.width=2048;sheet.height=1024;
  const c=sheet.getContext('2d');
  function oval(x,y,w,h,color,angle=0) {
    c.beginPath();c.ellipse(x,y,w,h,angle,0,2*Math.PI);c.fillStyle=color;c.fill();
  }
  const colors=[
    ['#ffcc54','#f08514','#93320a'],['#ff7467','#d6231c','#721326'],
    ['#def27d','#8eb730','#315823'],['#fee673','#edbc24','#b3670d']
  ];
  for(const [k,[light,base,dark]] of colors.entries()){
    c.save();c.translate(512*k,0);
    c.fillStyle=dark;c.fillRect(0,0,512,512);
    c.beginPath();c.rect(0,0,512,512);c.clip();
    for(let i=0;i<8;i++)for(let j=0;j<8;j++){
      const x=32+64*i,y=32+64*j;
      const coat=c.createRadialGradient(x-9,y-10,4,x,y,33);
      coat.addColorStop(0,light);coat.addColorStop(.63,base);coat.addColorStop(1,dark);
      oval(x,y,32,32,coat);
      for(let a=0;a<18;a++)
        oval(x+48*(random()-.5),y+48*(random()-.5),.75,1,'#5a321029');
      oval(x,y,3,3,'#6c4818');
      if(k===1||random()<.28){
        const angle=random()*Math.PI*2;
        for(let f=0;f<(k===1?5:1);f++){
          const t=angle+f*1.257;
          oval(x+6*Math.cos(t),y+6*Math.sin(t),8,2.9,'#497329',t);
        }
      }
    }
    c.restore();
  }
  c.save();c.translate(0,512);
  c.fillStyle='#aac3c9';c.fillRect(0,0,512,512);
  for(let i=0;i<3200;i++){
    c.save();c.translate(random()*512,random()*512);c.rotate(random()*Math.PI);
    c.fillStyle=i%2?'#f4ffff99':'#40627666';
    c.fillRect(-8,-6,16,12);c.fillStyle='#ffffff88';c.fillRect(-8,-6,15,3);c.restore();
  }
  c.restore();
  for(const k of [0,1]){
    c.save();c.translate(512,512+256*k);
    const skin=c.createLinearGradient(0,0,0,256);
    for(const [stop,color] of [[0,k?'#802731':'#152d44'],[.28,k?'#ed8670':'#6695ac'],
      [.47,k?'#ffce97':'#a7c4be'],[.84,'#fff9df'],[1,'#77888e']])skin.addColorStop(stop,color);
    c.fillStyle=skin;c.fillRect(0,0,1024,256);
    for(let i=0;i<13;i++)for(let j=0;j<34;j++){
      const x=244+j*23+i%2*11,y=10+i*20;
      oval(x,y,14,10,'#08182738');oval(x+2,y,13,9,random()>.5?'#ffffff38':'#f6e3bb29');
    }
    c.lineWidth=8;c.strokeStyle='#56121b88';
    c.beginPath();c.moveTo(237,0);c.quadraticCurveTo(355,104,222,256);c.stroke();
    for(let i=0;i<3;i++)oval(224+i*23,151,5,39,'#a0282299',.32);
    oval(136,86,36,36,'#deb445');oval(136,86,30,30,'#111f27');oval(125,73,10,9,'#fcffff');
    c.restore();
  }
  for(const [i,[name,price]] of [['甜橙',16],['番茄',12],['青蘋果',24],['檸檬',18],['海鱸',65],['紅衫魚',42]].entries()){
    c.save();c.translate(1536+i%2*256,512+Math.floor(i/2)*168);
    c.fillStyle='#fff2c9';c.fillRect(0,0,256,168);
    c.strokeStyle='#b11e1c';c.lineWidth=5;c.strokeRect(9,9,238,150);
    c.fillStyle='#1f2225';c.font='bold 45px "PingFang HK", sans-serif';c.fillText(name,20,59);
    c.fillStyle='#a7121e';c.font='italic bold 80px Arial';c.fillText('$'+price,18,137);
    c.font='bold 29px "PingFang HK", sans-serif';c.fillText('/斤',173,138);
    c.restore();
  }
  const map=new T.CanvasTexture(sheet);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;map.name='kowloon-wet-market';
  return new T.MeshStandardMaterial({name:map.name,map,roughness:.46,vertexColors:true});
}

// Printed vinyl, dispenser labels and licence plates share a second
// chart. The same pad is readable from either side of a fare gate.
function kowloonMarketTransfers(T,polygon){
  const canvas=document.createElement('canvas');
  canvas.width=1024;canvas.height=512;
  const c=canvas.getContext('2d');
  c.textAlign='center';c.textBaseline='middle';
  function text(label,x,y,size,color){
    c.font='bold '+size+'px "PingFang HK", Arial, sans-serif';c.fillStyle=color;c.fillText(label,x,y);
  }
  for(const i of [0,1])for(const j of [0,1]){
    const x=i*512,y=j*128;
    c.fillStyle=j?'#ffd049':'#fffbdb';c.fillRect(x,y,512,128);
    c.strokeStyle='#1b2123';c.lineWidth=6;c.strokeRect(x+12,y+10,488,108);
    text(i?'KL 2089':'KW 7751',x+256,y+68,92,'#15171e');
  }
  c.fillStyle='#193848';c.fillRect(0,256,512,256);
  c.fillStyle='#fbb521';c.fillRect(12,268,488,232);
  text('拍卡入閘',256,333,78,'#131e25');
  text('TAP CARD HERE',256,441,52,'#131e25');
  c.fillStyle='#213036';c.fillRect(512,256,512,256);
  for(let y=269;y<510;y+=15){
    c.fillStyle='#727f85';c.fillRect(522,y,492,8);
    c.fillStyle='#afb5af';c.fillRect(522,y,492,3);
  }
  for(const x of [512,754,1010]){
    c.fillStyle='#7a8583';c.fillRect(x,256,14,256);
  }
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  const decal=new T.MeshStandardMaterial({name:'kowloon-vinyl',map,roughness:.5,
    emissiveMap:map,emissive:0xffffff,emissiveIntensity:.13,vertexColors:true});
  return (u,v,h,points,normal)=>{
    const l=u+.004,r=u+.496,b=1-v-h+.008,t=1-v-.008;
    polygon(decal,points,normal,1,[[l,b],[r,b],[r,t],[l,t]]);
  };
}

function dressKowloonProps(ctx) {
  const {T,kit,draw,layout,cuboid,lamps,glow,sign,place,shadow}=ctx;
  const {polygon,beam,box}=draw,up=[0,1,0],tau=2*Math.PI;
  let seed=0xe235;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const sheet=kowloonMarketSheet(T,random),transfer=kowloonMarketTransfers(T,polygon);
  const uv=(x,y)=>[x/2048,1-y/1024];
  const chart=(x,y,w,h)=>[uv(x,y+h),uv(x+w,y+h),uv(x+w,y),uv(x,y)];
  const cloth=[0x43857d,0xd09d67,0xad4544,0x687d4c].map((color,i)=>{
    const m=kit.canvas.clone();m.name='kowloon-waxed-cotton-'+i;
    m.color.setHex(color);m.side=T.DoubleSide;
    return m;
  });
  const lacquer=new T.MeshStandardMaterial({name:'kowloon-van-paint',color:0x1c2631,metalness:.4,roughness:.32,vertexColors:true});
  // A compact series of smooth half-shells shares the printed produce
  // beneath them. All the individual pieces still merge into the tray draw.
  const fruitModels=Array.from({length:4},(_,k)=>Array.from({length:8},(_,i)=>{
    const g=new T.SphereGeometry(1,5,2,0,tau,0,Math.PI/2);
    const {position,uv:coords}=g.attributes,colors=[];
    for(let j=0;j<position.count;j++){
      const u=512*k+32+64*i+position.getX(j)*28;
      const v=32+64*((i*3)%8)+position.getZ(j)*28;
      coords.setXY(j,...uv(u,v));
      const shade=(.84+.24*random())*(.49+.55*position.getY(j));
      colors.push(shade,shade,shade);
    }
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    return new T.Mesh(g,sheet);
  }));
  function fruit(k,x,y,z,r){
    const model=fruitModels[k][Math.floor(8*random())];
    model.position.set(x,y-.001,z);
    model.scale.set(r,r*.91,r*(k===3?.74:1));
    model.rotation.y=random()*tau;
    draw.model(model);
  }

  // Fish lie on crushed ice, alternating head-to-tail. Convex flanks pick
  // up the ceiling pendants while the forked tails taper back into the ice.
  function fish(k,x,ice,z,length,side){
    const loc=(u,v,h)=>[x+side*u*length,ice(z+side*v*length)+h*length,z+side*v*length];
    const at=(u,v,t)=>uv(515+1018*u,515+(k-4)*256+250*(.5+v*t*.5));
    const sections=[[0,.026,.021],[.14,.09,.067],[.33,.114,.086],[.59,.09,.064],[.83,.024,.027]];
    for(const s of [-1,1]){
      for(let i=1;i<sections.length;i++){
        const [u,w,h]=sections[i-1],[U,W,H]=sections[i];
        polygon(sheet,[loc(u,0,h),loc(U,0,H),loc(U,W*s,0),loc(u,w*s,0)],up,1,
          [at(u,0,0),at(U,0,0),at(U,s,W*8.6),at(u,s,w*8.6)]);
      }
      polygon(sheet,[loc(.83,0,.027),loc(.83,s*.024,0),loc(1,s*.09,.01),loc(.956,0,.012)],
        up,.78,[at(.83,0,0),at(.83,s,.28),at(1,s,.94),at(.956,0,0)]);
      polygon(sheet,[loc(0,0,.021),loc(0,s*.026,0),loc(0,0,0)],[-side,0,0],.71,
        [at(0,0,0),at(0,s,.3),at(0,0,0)]);
    }
  }

  function tray(x,y,z,w,d,k,side) {
    const rim=k>3?kit.chrome:kit.wood,W=w-.082,D=d-.082;
    const a=k>3?0:k*512,b=k>3?512:0;
    const ice=Z=>y+(k>3?.009-.124*(Z-z)/D:0);
    const bed=(u,v)=>[x+u,ice(z+v),z+v];
    polygon(sheet,[bed(-W/2,D/2),bed(W/2,D/2),bed(W/2,-D/2),bed(-W/2,-D/2)],
      up,k>3?.56:.84,chart(a+3,b+3,506,506));
    for(const s of [-1,1]){
      cuboid(rim,x+s*(w-.046)/2,y-.108,z,.046,.18,d);
      cuboid(rim,x,y-.108,z+s*(d-.046)/2,W,k>3?.14-.061*s:.18,.046);
    }
    if(k>3){
      const length=Math.min(W*.46,D*.54);
      for(const s of [-1,1])for(let i=-1.5;i<=1.5;i++)
        fish(k,x+W*s*.25-length*s*.5,ice,z+i*(D*.24),length,s);
    }else{
      const cols=6,rows=4,r=.49*Math.min(W/cols,D/rows);
      for(let i=0;i<cols;i++)for(let j=0;j<rows;j++)
        fruit(k,x+W*((i+.46+random()*.08)/cols-.5),y,z+D*((j+.46+random()*.08)/rows-.5),r*(.91+.12*random()));
    }
    const label=(offset,h)=>[x+side*(w*.5+.003),y+h,z-side*offset];
    polygon(sheet,[label(-.122,-.099),label(.122,-.099),label(.122,.061),label(-.122,.061)],
      [side,0,0],1,chart(1539+k%2*256,515+Math.floor(k/2)*168,250,162));
  }

  // Two enamel imprints for the counter end panels and incoming freight.
  const labels=[true,false].map(seafood=>{
    const plate=document.createElement('canvas');plate.width=768;plate.height=256;
    const ink=plate.getContext('2d');
    ink.fillStyle=seafood?'#104758':'#602d21';ink.fillRect(0,0,768,256);
    ink.lineWidth=6;ink.fillStyle=ink.strokeStyle='#ffe9ba';ink.strokeRect(12,12,744,232);
    ink.beginPath();ink.ellipse(165,127,93,seafood?51:78,0,0,Math.PI*2);ink.fill();
    if(seafood){
      ink.beginPath();ink.moveTo(108,127);ink.lineTo(38,69);ink.lineTo(38,184);ink.fill();
      ink.beginPath();ink.ellipse(223,115,9,9,0,0,Math.PI*2);ink.fillStyle='#104758';ink.fill();
    }else{
      ink.fillStyle='#627535';ink.beginPath();ink.ellipse(183,56,49,15,-.44,0,Math.PI*2);ink.fill();
    }
    ink.fillStyle='#ffe9ba';ink.font='bold 104px sans-serif';
    ink.fillText(seafood?'鮮魚批發':'鮮果批發',291,142);
    ink.font='bold 35px Arial';ink.fillText(seafood?'WHOLESALE FISH':'WHOLESALE FRUIT',302,206);
    const map=new T.CanvasTexture(plate);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
    return new T.MeshStandardMaterial({name:seafood?'kowloon-fish':'kowloon-fruit',map,
      emissiveMap:map,emissive:0xffffff,emissiveIntensity:.15,vertexColors:true});
  });
  function imprint(s,x,y,z,w,seafood){
    const q=(u,v)=>[x+s*u*w,y+v*w/3,z];
    polygon(labels[seafood?0:1],[q(-.5,-.5),q(.5,-.5),q(.5,.5),q(-.5,.5)],
      [0,0,s],1,[[0,0],[1,0],[1,1],[0,1]]);
  }

  function display(p,index,stall) {
    const {position:[x,y,z],size:[w,h,d]}=p;
    const side=x<(stall?45:78)?1:-1;
    const seafood=stall?index%5===2:x<74;
    const frame=seafood?kit.steel:kit.wood,trim=seafood?kit.chrome:kit.iron;
    cuboid(kit.rubber,x,y,z,w-.18,.15,d-.16);
    cuboid(frame,x,y+.12,z,w-.10,h-.41,d-.10,.74);
    for(const s of [-1,1]){
      const end=z+s*(d/2-.031);
      cuboid(trim,x,y+.24,end,w*.72,w*.24+.05,.04);
      imprint(s,x,y+.265+w*.12,end+s*.023,w*.68,seafood);
      for(const t of [-1,1])cuboid(trim,x+s*(w/2-.055),y,z+t*(d/2-.055),.085,h-.20,.085);
      for(let j=0;j<3;j++){
        const xx=x+s*(w/2-.044),zz=z+(j-1)*d/3;
        cuboid(frame,xx,y+.168,zz,.026,h-.51,d/3-.070,.92+.18*random());
        cuboid(trim,xx+.019*s,y+h-.462,zz,.016,.042,.282,.61);
        for(const v of [-1,1]){
          cuboid(kit.chrome,xx+.026*s,y+h-.48,zz+v*.136,.017,.071,.028);
          cuboid(trim,xx+.017*s,y+.213,zz+v*(d/6-.12),.018,.056,.108);
        }
        if(!seafood)for(const i of [-1,0,1])
          cuboid(kit.wood,xx+.014*s,y+.283,zz+i*.26,.017,.346,.212,.59+.15*((index+j)%3));
        if(seafood&&j===1){
          const vent=(u,v)=>[xx+.016*s,y+v,zz-u*s];
          transfer(.5,.5,.5,[vent(-.33,.28),vent(.33,.28),vent(.33,.61),vent(-.33,.61)],[s,0,0]);
        }
      }
    }
    cuboid(trim,x,y+h-.298,z,w,.08,d);
    for(let j=0;j<3;j++){
      const k=seafood?4+(j+index)%2:stall?(j+index)%4:x===78?1+(j+index)%2:[0,3,2][(index+j)%3];
      tray(x,y+h-.11,z+(j-1)*(d-.02)/3,w-.026,(d-.066)/3,k,side);
    }
    if(stall)canopy(p,index,seafood,side);
  }

  // The translucent paper is printed in strips. Dark ribs interrupt the
  // lamp at each seam and the vertical gradient keeps the fitting readable.
  const paper=document.createElement('canvas');
  paper.width=256;paper.height=256;
  const c=paper.getContext('2d');
  const lit=c.createLinearGradient(0,0,0,256);
  for(const [t,color] of [[0,'#7d140a'],[.23,'#ef2807'],[.5,'#ff501c'],[.77,'#ef2807'],[1,'#7d140a']])
    lit.addColorStop(t,color);
  c.fillStyle=lit;c.fillRect(0,0,256,256);
  c.fillStyle='#580a0980';
  for(let i=8;i<256;i+=16)c.fillRect(0,i,256,2);
  c.fillStyle='#eeb853';
  for(const i of [39,211])c.fillRect(0,i,256,6);
  const map=new T.CanvasTexture(paper);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  const silk=new T.MeshStandardMaterial({name:'kowloon-paper-lantern',map,emissiveMap:map,
    emissive:0xffffff,emissiveIntensity:.89,roughness:.68,vertexColors:true});
  const gold=silk.clone();gold.color.setHex(0xffeca9);gold.emissive.setRGB(1.45,3.4,1.9);
  gold.name='kowloon-festival-silk';
  const profile=[[.018,-.24],[.114,-.23],[.155,-.15],[.18,0],[.155,.15],[.114,.23],[.018,.24]];
  const shell=new T.LatheGeometry(profile.map(q=>new T.Vector2(...q)),12);
  ctx.lanternShell=shell;
  const lantern=ctx.lantern=(x,y,z,batch=draw,warm=false)=>{
    const large=batch!==draw,wide=large?1.9:1,h=large?1.34:1;
    const mesh=new T.Mesh(shell,warm?gold:silk);
    mesh.position.set(x,y,z);mesh.scale.set(wide,h,wide);batch.model(mesh);
    for(const s of [-1,1]){
      const Y=y+s*.237*h,r=.093*wide;
      batch.box(kit.iron,[x-r,Y-.036,z-r],[x+r,Y+.034,z+r]);
      batch.box(kit.yellow,[x-r-.006,Y-.01,z-r-.006],[x+r+.006,Y+.012,z+r+.006]);
    }
    const v=y-.24*h;
    batch.beam(kit.red,[x,v,z],[x,v-.19*h,z],.048,.043);
    if(large){
      batch.beam(kit.yellow,[x,v-.12,z],[x,v-.18,z],.091);
      for(const dx of [-.04,0,.04])batch.beam(kit.red,[x+dx*.6,v-.18,z],[x+dx,v-.39,z],.034);
    }
    glow(x,y,z,warm?0xffb55b:0xff4823,large?1.26:.94);
  };
  function canopy(p,index,seafood,side){
    const {position:[x,y,z],size:[w,,d]}=p,canvas=cloth[index%4];
    const W=w/2+.14,D=d/2+.14;
    const roof=(i,j)=>{
      const u=i-1,v=j/8-1;
      const sag=.066*(1-v*v)+.031*Math.sin(v*18+index)*Math.abs(u);
      return [x+W*u,y+3.15-.45*Math.abs(u)-sag,z+D*v];
    };
    // Stretched panels dip between end frames. Their lower edges are cut
    // from the same vertices so a low view cannot see through the seam.
    const section=j=>index%3!==0&&j%4===0?kit.canvas:canvas;
    for(let i=0;i<2;i++)for(let j=0;j<16;j++)
      polygon(section(j),[roof(i,j),roof(i+1,j),roof(i+1,j+1),roof(i,j+1)],up,j%4===0?.91:1);
    for(const j of [0,4,8,12,16])for(const i of [0,2])
      beam(kit.canvas,roof(i,j),roof(1,j),.026,.016);
    // Tied-back weather curtains hang from the rear brace or one end.
    // Keep the hems inside the stall footprint and above the sightline.
    for(const rear of [true,false]){
      if(rear?index%3===0:index%2===0)continue;
      const s=index%3===1?-1:1;
      const pleat=(i,bottom)=>{
        const u=i/16,fold=.026*Math.cos(i*2.5);
        const drop=(rear?.46:.29)+.24*Math.sin(u*Math.PI)+.11*Math.sin(u*7+index);
        const Y=y+2.69-(bottom?drop:0);
        return rear?[x-side*(w/2-.056+fold),Y,z+(u-.5)*(d-.11)]:
          [x+(u-.5)*(w-.11),Y,z+s*(d/2-.057+fold)];
      };
      beam(kit.iron,pleat(0,false),pleat(16,false),.04);
      for(let i=0;i<16;i++){
        polygon(canvas,[pleat(i,false),pleat(i+1,false),pleat(i+1,true),pleat(i,true)],
          rear?[-side,0,0]:[0,0,s],i%3?.87:.66);
        beam(kit.canvas,pleat(i,true),pleat(i+1,true),.022);
      }
    }
    for(const s of [-1,1]){
      const ridge=s>0?2:0,end=s>0?16:0;
      for(let j=0;j<16;j++){
        const edge=(j,drop=0)=>{
          const [X,Y,Z]=roof(ridge,j);
          return [X+.016*s*Math.cos(j*2),Y-.205-.036*(j%2)-drop,Z];
        };
        polygon(section(j),[roof(ridge,j),roof(ridge,j+1),edge(j+1),edge(j)],[s,0,0],j%2?.86:.98);
        polygon(kit.canvas,[edge(j),edge(j+1),edge(j+1,.026),edge(j,.026)],[s,0,0]);
      }
      polygon(canvas,[roof(0,end),roof(1,end),roof(2,end)],[0,0,s]);
      beam(kit.iron,roof(0,end),roof(2,end),.051);
      for(const t of [-1,1]){
        const X=x+s*(w/2-.048),Z=z+t*(d/2-.048);
        const joint=[X,y+2.68,Z];
        beam(kit.steel,[X,y+1.02,Z],joint,.046);
        beam(kit.iron,[X,y+2.24,Z],[X-.39*s,y+2.68,Z],.029);
        beam(kit.steel,joint,[x,y+3.10,Z],.046);
      }
    }
    const front=x+side*(w/2-.048);
    beam(kit.steel,[front,y+2.62,z-d/2],[front,y+2.62,z+d/2],.055);
    for(const s of [-1,1]){
      const Z=z+1.35*s;
      beam(kit.iron,[front,y+2.63,Z],[front,y+2.21,Z],.023);
      lantern(front,y+2.08,Z);
    }
    // A cool strip over ice, warm lamps for fruit. Each fitting contributes
    // one world-space pool to the same field that lights the main street.
    for(const s of [-1,1])
      beam(kit.iron,[x,y+3.10,z+s*(d/2-.048)],[x,y+2.967,z+s*.91],.023);
    cuboid(kit.iron,x,y+2.94,z,.136,.053,2.08);
    cuboid(seafood?kit.white:kit.amber,x,y+2.892,z,.094,.05,1.98);
    lamps.push([x+side*.51,y+2.35,z,seafood?0xa9ebff:0xffb15c,1.14,7]);
    const X=x+(W+.067)*side;
    for(const t of [-1,1])beam(kit.iron,[front,y+2.636,z+t*.54],[X-.039*side,y+2.465,z+t*.54],.022);
    cuboid(kit.iron,X-.04*side,y+2.115,z,.076,.39,1.29);
    const name=seafood?'生猛海鮮':['新鮮果欄','時令蔬果','鮮果直送'][index%3];
    const print=sign(name,seafood?'cyan':index%3===1?'pink':'amber');
    const label=(u,v)=>[X,y+v,z-side*u];
    polygon(print,[label(-.61,2.14),label(.61,2.14),label(.61,2.48),label(-.61,2.48)],
      [side,0,0],1,[[0,0],[1,0],[1,1],[0,1]]);
  }

  function tarp(p,index){
    const {position:[x,y,z],size:[w,h,d]}=p;
    const clothMat=cloth[[1,0,3][index%3]];
    const W=w*.5-.043,D=d*.5-.043;
    // Only the pallet and the first few boards show below this cover.
    for(const s of [-1,0,1])cuboid(kit.wood,x+W*s*.78,y,z,.136,.097,d-.12,.53);
    cuboid(kit.wood,x,y+.097,z,w-.13,.096,d-.13);
    for(let i=0;i<3;i++)cuboid(kit.wood,x,y+.193+i*.127,z,w-.16,.122,d-.16,.73+i*.11);
    // The canvas wraps the corners. The tow straps run all the way from
    // the pallet, across the rounded shoulder and down the opposite side.
    const cap=y+h-.02;
    polygon(clothMat,[[x-W+.065,cap,z-D+.065],[x+W-.065,cap,z-D+.065],
      [x+W-.065,cap,z+D-.065],[x-W+.065,cap,z+D-.065]],up);
    for(const axis of [0,2])for(const s of [-1,1]){
      const q=(u,v,t)=>axis===0?[x+s*t,v,z+u]:[x+u,v,z+s*t];
      const normal=axis===0?[s,0,0]:[0,0,s];
      const L=axis===0?D:W,extent=axis===0?W:D;
      const points=i=>{
        const u=i/10-1,r=Math.abs(u),a=Math.sin(17*u+index+.75*axis);
        const wave=(.016*a+.011*Math.cos(10*u+index))*(1-r*r);
        return [q(u*L,y+.247+.19*r+.074*a*(1-r),extent+wave*1.26),
          q(u*L+.041*a*(1-r),y+.58,extent+wave),
          q(u*L+.082*(1-r)*s,cap-.115,extent+wave*.32),q(u*(L-.065),cap,extent-.065)];
      };
      for(let i=0;i<20;i++){
        const a=points(i),b=points(i+1);
        for(let j=0;j<3;j++)polygon(clothMat,[a[j],b[j],b[j+1],a[j+1]],normal,.82+.075*j);
      }
    }
    for(const u of [-.55,.55]){
      const xx=x+u*W;
      for(const s of [-1,1]){
        const zz=z+s*(D+.013),edge=[xx,cap-.113,zz],lip=[xx,cap+.006,z+s*(D-.065)];
        beam(kit.iron,[xx,y+.097,zz],edge,.052,.029);
        beam(kit.iron,edge,lip,.052,.024);
        cuboid(kit.chrome,xx,y+.49,zz,.084,.104,.044);
        cuboid(kit.rubber,xx,y+.51,zz,.048,.064,.049);
      }
      beam(kit.iron,[xx,y+.097,z-D-.013],[xx,y+.097,z+D+.013],.052,.024);
      beam(kit.iron,[xx,cap+.006,z-D+.065],[xx,cap+.006,z+D-.065],.052,.024);
    }
  }

  function turnstile(p){
    const {position:[x,y,z],size:[w,h,d]}=p;
    // The barrier panels are retracted into the body, clear of the actual
    // passage. Both approaches have a lit arrow and an angled tap pad.
    const W=w*.5,D=d*.5;
    cuboid(kit.rubber,x,y,z,w-.048,.133,d-.13);
    cuboid(kit.steel,x,y+.112,z,w-.029,h-.209,d-.039);
    cuboid(kit.iron,x,y+h-.155,z,w,.059,d);
    cuboid(kit.chrome,x,y+h-.096,z,w,.096,d-.58);
    for(const s of [-1,1]){
      const q=(u,v,t)=>[x+s*u,y+v,z+s*t];
      const panel=(mat,u,v,V,t)=>polygon(mat,[q(-u,v,t),q(u,v,t),q(u,V,t),q(-u,V,t)],[0,0,s]);
      panel(kit.iron,.176,h-.50,h-.224,D-.013);
      panel(kit.cyan,.026,h-.468,h-.367,D-.008);
      polygon(kit.cyan,[q(-.098,h-.374,D-.008),q(.098,h-.374,D-.008),q(0,h-.266,D-.008)],[0,0,s]);
      panel(kit.rubber,.147,.25,.29,D-.014);
      panel(kit.chrome,.233,.171,.192,D-.012);
      panel(kit.iron,.217,.308,.346,D-.012);
      panel(kit.white,.176,.316,.332,D-.009);
      for(const a of [-1,1]){
        const X=x+a*(W-.033),Z=z+s*(D-.061);
        cuboid(kit.chrome,X,y+.131,Z,.046,h-.298,.076);
        cuboid(kit.iron,X,y+h-.169,Z,.051,.034,.079);
        cuboid(kit.chrome,x+a*(W-.024),y+h+.001,z+s*.23,.025,.004,.678);
      }
      cuboid(kit.iron,x,y+h+.002,z+s*.502,.321,.006,.086);
      cuboid(kit.cyan,x,y+h+.009,z+s*.502,.255,.003,.025);
      const slope=(mat,u,t,T,lift)=>{
        const at=(u,t)=>q(u,h+lift-(t+.29)*.331,D+t);
        polygon(mat,[at(-u,t),at(u,t),at(u,T),at(-u,T)],up);
      };
      slope(kit.chrome,W,-.29,0,0);
      slope(kit.iron,.176,-.263,-.027,.005);
      const pad=(u,t)=>q(u,h+.011-(t+.29)*.331,D+t);
      transfer(0,.5,.5,[pad(-.153,-.066),pad(.153,-.066),pad(.153,-.219),pad(-.153,-.219)],up);
      for(const t of [-W,W])
        polygon(kit.chrome,[q(t,h-.096,D),q(t,h-.096,D-.29),q(t,h,D-.29)],[s*t,0,0]);
      cuboid(kit.rubber,x+s*(W-.015),y+.213,z,.016,.70,.129);
      const vent=(u,v)=>[x+s*(W-.009),y+v,z-s*u];
      transfer(.5,.5,.5,[vent(.17,.226),vent(.63,.226),vent(.63,.45),vent(.17,.45)],[s,0,0]);
      cuboid(kit.chrome,x+s*(W-.009),y+.235,z,.015,.651,.055);
    }
  }

  // Adapt Marquee's full-length panel van and turned wheels to the static
  // batches. Suppress its flat shadow and theatre graphics here.
  const vanKit={...kit,contact:null,van:lacquer,frame:kit.iron,chassis:kit.steel,ink:kit.rubber,lamp:kit.white,
    windshield:kit.glass,brass:kit.chrome,enamel:kit.iron,sash:kit.steel,wheelBright:kit.chrome,
    streetChart(){}};
  const vanDraw={
    face:(m,...args)=>{if(m!==vanKit.contact)polygon(m,...args);},
    box:(m,x,y,z,X,Y,Z)=>box(m,[x,y,z],[X,Y,Z]),
    beam(m,a,b,r,d,n){
      if(!n)return beam(m,a,b,r,d);
      const origin=new T.Vector3(...a),axis=new T.Vector3(...b).sub(origin);
      const g=new T.CylinderGeometry(r,d,axis.length(),n),mesh=new T.Mesh(g,m);
      mesh.position.copy(origin.addScaledVector(axis,.5));
      mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),axis.normalize());
      draw.model(mesh);g.dispose();
    }
  };
  let stalls=0,counters=0,tarps=0,vans=0;
  for(const p of layout.props){
    const {position:[x,y,z],size:[w,h,d]}=p;
    switch(p.kind){
      case 'stall':display(p,stalls++,true);break;
      case 'counter':display(p,counters++,false);break;
      case 'tarp':tarp(p,tarps++);break;
      case 'crate':{
        const nx=Math.max(1,Math.round(w/1.63)),ny=Math.max(1,Math.round(h/1.46));
        for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){
          const X=x+w*((i+.5)/nx-.5),Y=y+h*j/ny,W=w/nx-.012,H=h/ny;
          place('crate_wood',X,Y,z,0,[W,H,d]);
          if(x>=64&&z<=44)for(const s of [-1,1])
            imprint(s,X-s*.19*W,Y+.814*H,z+s*(d/2+.003),.49*W,x<78);
        }
        break;
      }
      case 'van':
        marqueeVan(vanDraw,vanKit,p);
        for(const s of [-1,1]){
          glow(x+.467*w,y+.48*h,z+.345*d*s,0xffebb7,.68);
          const plate=(u,v)=>[x+w*(s<0?-.499:.492),y+h*(s<0?.267:.33)+v,z-s*u];
          transfer(vans%2*.5,s<0?.25:0,.25,[plate(-.263,-.066),plate(.263,-.066),
            plate(.263,.066),plate(-.263,.066)],[s,0,0]);
        }
        vans++;
        break;
      case 'turnstile':turnstile(p);break;
      default:continue;
    }
    shadow(x,y,z,w,d);
  }
  for(const models of fruitModels)for(const model of models)model.geometry.dispose();
}

export { dressKowloonProps };
