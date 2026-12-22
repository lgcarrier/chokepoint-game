
// One 2K chart for the training village, adapted from the Nightshift windows.
// Include the far side of the room in the print. The open skybridge uses real glass.
function provingStationPrint(T,draw){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=2048;
  const c=canvas.getContext('2d'),uv=[],tau=2*Math.PI;
  function cell(x,y,w){
    uv.push([[x+4,y+w-4],[x+w-4,y+w-4],[x+w-4,y+4],[x+4,y+4]].map(([a,b])=>[a/2048,1-b/2048]));
  }
  let seed=2602;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  function rect(color,x,y,w,h){c.fillStyle=color;c.fillRect(x,y,w,h);}
  function circle(color,r,w=0){
    c.beginPath();c.arc(0,0,r,0,tau);
    if(w){c.strokeStyle=color;c.lineWidth=w;c.stroke();}else{c.fillStyle=color;c.fill();}
  }
  for(let i=0;i<8;i++){
    const x=i%4*512,y=i<4?0:512;
    cell(x,y,512);
    c.save();c.translate(x,y);c.beginPath();c.rect(0,0,512,512);c.clip();
    if(i<4){
      const grad=c.createLinearGradient(120,0,420,490);
      const palette=[['#60788a','#283d4b','#10252d'],['#82939c','#42525e','#232e37'],
        ['#58646b','#253239','#18232a'],['#eed09e','#cca672','#59514b']][i];
      grad.addColorStop(0,palette[0]);grad.addColorStop(.52,palette[1]);grad.addColorStop(1,palette[2]);
      rect(grad,0,0,512,512);
      rect('#0b17264d',0,0,512,44);
      for(let j=0;j<(i===1?17:i===2?2:6);j++){
        rect('#14203073',0,19+j*20,512,9);rect('#edf2ef4d',0,15+j*20,512,5);
      }
      rect('#0d192886',i%2?419:66,0,7,512);
      for(let j=0;j<9;j++)
        rect('#1420327d',rand()*530-22,334+rand()*163,64+rand()*87,200);
      c.save();c.transform(1,-.52,0,1,0,100);rect('#e7f5fc14',0,227,512,40);rect('#e7f5fc20',0,272,512,9);c.restore();
      for(const d of [0,1,2,3]){
        c.rotate(tau/4);c.translate(0,-512);
        rect('#0b111d75',0,0,512,21);rect('#0d131a52',0,21,512,17);
        for(let j=0;j<35;j++)rect('#0b14241a',rand()*512,0,rand()*8,rand()*104);
      }
    } else if(i<6){
      // A weathered axial fan and a cast iron street drain, including the
      // recessed openings. Each tiny repeated grille is a single quad.
      rect(i===4?'#8c979b':'#323b3c',0,0,512,512);
      c.translate(256,256);circle('#2a3030',239);circle('#a1a5a1',229,5);circle('#10191c',216);
      if(i===4){
        for(let j=0;j<7;j++){
          c.rotate(tau/7);c.fillStyle='#46535b';c.beginPath();c.moveTo(0,0);
          c.bezierCurveTo(-40,-150,29,-230,118,-160);c.bezierCurveTo(78,-135,56,-54,0,0);c.fill();
        }
        circle('#32383b',55);circle('#99a4a7',51,4);
        for(let r=68;r<=214;r+=17)circle('#849297',r,4);
        for(let j=0;j<6;j++){c.rotate(tau/6);rect('#58656c',-3,37,6,184);}
        circle('#727e82',36);circle('#1b2833',9);
      }else{
        circle('#484c48',207);circle('#949386',194,5);
        for(let j=0;j<36;j++){c.rotate(tau/36);rect('#141917',-8,85,16,91);rect('#87877b',8,85,5,94);}
        circle('#222a2b',68,9);circle('#aaa396',61,4);
      }
      c.translate(-256,-256);
    }else{
      const colour=i===6?'#21dbe2':'#ffad22';
      c.translate(256,256);
      for(let j=0;j<4;j++){
        c.rotate(tau/4);rect(colour,-237,-237,119,19);rect(colour,-237,-237,19,119);
        rect(colour,-8,-248,16,71);rect(colour,-4,-102,8,74);
      }
      circle(colour,151,12);circle(colour,13);
      c.translate(-256,-256);
    }
    for(let j=0;j<2500;j++){
      if(i>=6)c.clearRect(rand()*512,rand()*512,rand()*11,rand()*2);
      else rect(j%2?'#1d120d25':'#efe6c918',rand()*512,rand()*512,rand()*4,rand()*7);
    }
    c.restore();
  }
  // Screen-printed plywood bay codes and oversized masonry stencils use
  // the lower half of this chart, independent of the small wayfinding type.
  for(let i=0;i<22;i++){
    const x=i%8*256,y=1024+Math.floor(i/8)*256;
    cell(x,y,256);
    c.save();c.translate(x,y);
    const street=i<4,upper=i>=13;
    const id=street?'0'+(i+1):(upper?'B':'A')+(1+(i-4)%9);
    const pigment=street?'#f6ecd6':'#233440';
    rect(street?(i%2?'#943f29':'#1e5362'):upper?'#6ed4d5':'#ffbe45',16,26,224,197);
    c.fillStyle=pigment;c.textBaseline='middle';c.textAlign='center';
    c.font='900 152px Arial, sans-serif';c.fillText(id,128,127,203);
    c.clearRect(10,119,234,5);
    for(let j=0;j<4;j++)rect(pigment,29+j*52,201,39,6);
    for(let j=0;j<860;j++)c.clearRect(rand()*256,rand()*256,rand()*4,rand()*2);
    c.restore();
  }
  const map=new T.CanvasTexture(canvas);map.anisotropy=8;map.colorSpace=T.SRGBColorSpace;
  const print=new T.MeshStandardMaterial({name:'pg-training-bays',map,alphaTest:.42,vertexColors:true,
    emissiveMap:map,emissive:0xffffff,emissiveIntensity:.29,roughness:.48,metalness:.18});
  return (cell,points,n,shade=1)=>draw.polygon(print,points,n,shade,uv[cell]);
}

function decorateProvingStations(G,layout,art){
  const {T,k,draw,lids,note,cub,sign,lampSites}=art;
  const fr=globalThis.CZMapLanguage?.language==='fr';
  const {beam,polygon}=draw,up=[0,1,0],print=provingStationPrint(T,draw);
  function pool([x,y,z]){lampSites.push({x,y,z});}
  // Wall space points to the viewer. Keep architectural relief within
  // the player's footprint except above the traversable clearance.
  function facade(x,y,z,nx,nz){
    const p=(u,h,d=0)=>[x+nz*u+nx*d,y+h,z-nx*u+nz*d];
    function slab(m,u,h,w,H,d,e,s=1){
      const a=p(u-w/2,h,d),b=p(u+w/2,h+H,e);
      draw.box(m,a.map((v,i)=>Math.min(v,b[i])),a.map((v,i)=>Math.max(v,b[i])),s);
    }
    function chart(cell,u,h,w,H,d){
      print(cell,[p(u-w/2,h,d),p(u+w/2,h,d),p(u+w/2,h+H,d),p(u-w/2,h+H,d)],[nx,0,nz]);
    }
    function panel(text,u,h,w,H,d=.045,color,bg){
      slab(k.iron,u,h-H/2-.035,w+.074,H+.07,d-.05,d);
      sign(text,p(u,h,d+.008),Math.atan2(nx,nz),w,H,color,bg);
    }
    function fixture(u,h,w=1.4){
      slab(k.steel,u,h,w+.14,.17,-.014,.22);
      slab(k.light,u,h+.019,w,.111,.195,.249);
      slab(k.light,u,h-.016,w,.04,.057,.201);
      pool(p(u,h-.18,.44));note('wall-light');
    }
    function windowBay(u,h,w,H,cell){
      slab(k.iron,u,h,w,H,0,.09,.67);
      chart(cell,u,h+.068,w-.136,H-.14,.097);
      slab(k.steel,u,h+H*.54,w-.018,.048,.095,.131);
      if(w>1.09)slab(k.steel,u,h,.047,H,.084,.132);
      slab(k.concrete,u,h-.11,w+.19,.116,-.012,.203,1.07);
      slab(k.steel,u,h+H-.016,w+.135,.071,-.01,.15);
      note('window-bay');
    }
    return {p,slab,chart,panel,fixture,windowBay};
  }
  function floor(mat,x,y,z,w,d,shade=1){
    polygon(mat,[[x-w/2,y,z-d/2],[x+w/2,y,z-d/2],[x+w/2,y,z+d/2],[x-w/2,y,z+d/2]],up,shade);
  }
  function decal(cell,x,y,z,r){
    print(cell,[[x-r,y,z+r],[x+r,y,z+r],[x+r,y,z-r],[x-r,y,z-r]],up);
  }
  function chevron(mat,x,y,z,dx,dz){
    const p=(u,v)=>[x+dz*u+dx*v,y,z-dx*u+dz*v];
    for(const s of [-1,1])polygon(mat,[p(0,0),p(.55*s,-.47),p(.55*s,-.67),p(0,-.20)],up);
  }
  function stripLight(x,y,z,w,d,batch){
    const slab=(m,u,v,e)=>batch.box(m,[x-w/2-e,y+u,z-d/2-e],[x+w/2+e,y+v,z+d/2+e]);
    slab(k.iron,-.102,.008,.062);slab(k.light,-.15,-.099,0);
    note('ceiling-strip');
  }
  function northRange(){
    const end=facade(101.8,0,18,-1,0),side=facade(70,0,6.2,0,1);
    const start=facade(38.2,0,18,1,0);
    // Numbered lanes run east. The calibration stripe is continuous at
    // eye height, on the range wall and behind all five rows of targets.
    end.slab(k.steel,0,.37,20.8,6.12,0,.075,.69);
    for(let j=-10;j<=10;j++){
      end.slab(k.iron,j,.37,.053,6.16,.065,.106);
      end.slab(k.steel,j+.24,.47,.32,5.93,.075,.093,.48);
    }
    end.slab(k.yellow,0,1.57,20.8,.06,.114,.124);
    side.slab(k.yellow,4.5,1.57,54,.06,.002,.012);
    side.slab(k.steel,0,3.57,63.6,.23,.006,.091);
    side.slab(k.steel,0,6.32,63.6,.18,.006,.091);
    for(let j=0;j<8;j++){
      const x=42+8*j;
      for(let m=-1;m<=1;m++)side.windowBay(x-70+2.28*m,4.21,2.16,1.77,(j+m+4)%3);
      if(j===0)continue;
      side.slab(k.steel,x-74,1.67,.25,7.29,-.01,.14);
      side.slab(k.steel,x-74,.36,.25,1.19,-.01,.14);
    }
    for(const [n,z] of [10,14,18,22,26].entries()){
      const id='0'+(n+1);
      end.panel(id,z-18,4.52,2.16,1.49,.16,'#f8d081');
      end.fixture(z-18,5.64);
      start.windowBay(18-z,4.9,3.36,1.55,(n+2)%4);
      start.windowBay(18-z,1.12,3.36,1.48,(n+1)%3);
      for(const base of [0,3.8]){
        const a=base?45.9:47.97;
        for(const s of [-1,1])floor(k.yellow,a-.98,base+.009,z+s*1.1,2.07,.087);
        floor(k.yellow,a,base+.012,z,.12,2.25);
        chevron(k.white,a-.76,base+.017,z,1,0);
      }
      const u=z-2;
      for(const s of [-1,1])floor(k.steel,74,.009,u+s*.094,53,.07,.59);
      floor(k.darkStone,74,.007,u,53,.115);
      for(let j=0;j<26;j++)floor(k.white,49+j*2,.011,u,.54,.061);
      // Rail and return cable run overhead. The full width stays walkable.
      for(const r of [-1,1])beam(k.steel,[47.43,7.1,z+r*.142],[101.8,7.1,z+r*.142],.058,.084);
      for(const x of [58,73,98]){
        // The carriage idlers span the whole lane. Offset and moving
        // plates stay on the guide without raised collision on the route.
        floor(k.darkStone,x,.006,z,.392,3.68,.55);
        for(const r of [-1,1])floor(k.steel,x+r*.143,.009,z,.066,3.65,1.35);
        floor(k.yellow,x,.013,z-1.55,.113,.66);
        floor(k.yellow,x,.013,z+1.55,.113,.66);
      }
    }
    for(const x of [58,73,98]){
      const label=(x-48)+' m';
      side.panel(label,x-70,2.49,2.33,.85,.052);
      side.slab(k.yellow,x-70,.38,.093,1.13,.01,.02);
      for(const z of [8,28]){
        const f=facade(x,0,z,-1,0);
        f.panel(label,0,5.59,2.35,.64);
        for(const s of [-1,1])beam(k.steel,[x,5.87,z+s*.91],[x,8.99,z+s*.91],.046);
      }
    }
    side.panel(fr?'1,60 m':'1.60 m',-19.2,1.6,1.46,.42,.047);
    for(const z of [8,12,16,20,24,28]){
      // Recessed lane management panels sit in the gallery fascia.
      const face=facade(47,0,z,1,0);
      face.slab(k.iron,0,3.30,1.47,.46,0,.087);
      for(let j=-2;j<=2;j++)face.slab(j===0?k.cyan:k.steel,j*.254,3.48,.18,.066,.087,.11);
    }
    for(const z of [8,28])floor(k.yellow,74,.017,z+.24,53,.09);
    for(const x of [41.6,45.7]){
      for(const z of [10,18,26]){
        stripLight(x,3.57,z,.22,2.78,draw);pool([x,3.22,z]);
      }
    }
    for(const [i,z] of [30.3,33.3,36.3].entries()){
      const f=facade(82-[.10,.075,.175][i],0,z,-1,0);
      f.panel((fr?['GYPSE','ACIER','BÉTON']:['DRYWALL','STEEL','CONCRETE'])[i],0,2.34,1.93,.31,.05);
      for(const s of [-1,1])floor(k.yellow,79.53,.02,z+1.175,4.65,.07);
      chevron(k.yellow,78,.021,z,1,0);
    }
    // Preserve the full test face. The corner channels turn around the
    // outside of each board, leaving the three visible substrates distinct.
    for(const [i,z] of [30.3,33.3,36.3].entries()){
      const d=[.10,.075,.175][i],f=facade(82-d,0,z,-1,0);
      for(const s of [-1,1]){
        f.slab(k.iron,s*1.138,.337,.105,2.248,-2*d-.021,.028);
        f.slab(k.steel,s*1.138,.36,.069,2.16,.028,.041,1.3);
        f.slab(k.yellow,s*1.138,.395,.077,.32,.042,.05);
        for(const y of [.79,1.97,2.46])f.slab(k.black,s*1.138,y,.042,.043,.041,.057);
      }
      f.slab(k.iron,0,.316,2.42,.082,-2*d-.01,.047);
      f.slab(k.steel,0,2.576,2.44,.063,-2*d-.025,.06);
      for(const y of [.57,1.36,2.08])for(const t of [-1,1])
        f.slab(k.steel,t*.94,y,.057,.057,0,.017,1.7);
      if(i===0)f.slab(k.concrete,0,.432,.013,1.726,.002,.007,.75);
      if(i===1)for(const t of [-1,1])f.slab(k.iron,t*.612,.416,.012,1.74,.001,.006);
      note('material-channel');
    }
    // Overhead acoustic panels, each suspended from a real pair of roof
    // girders. Baffles stop above the gallery eye line to the furthest row.
    for(const x of [56,64,72,80,88,96]){
      for(const z of [8,12,16,20,24,28]){
        cub(k.iron,x,6.65,z,.089,.71,.096);
        cub(k.steel,x,6.36,z,.19,.34,.187);
        cub(k.yellow,x,6.43,z,.195,.095,.192);
      }
      for(const z of [10,14,18,22,26]){
        cub(k.iron,x,6.044,z,.243,.777,3.86);
        cub(k.ribbed,x,6.125,z,.284,.597,3.722,.79);
        cub(k.steel,x,5.988,z,.327,.114,3.94);
        cub(k.light,x,5.969,z,.161,.036,2.64);
        const f=facade(x-.148,0,z,-1,0);
        art.print('vent',[f.p(-1.734,6.176),f.p(1.734,6.176),f.p(1.734,6.63),f.p(-1.734,6.63)],[-1,0,0]);
        lampSites.push({x,y:5.81,z,tint:[.65,.83,1],radius:2.45,power:.33});
        note('acoustic-baffle');
      }
    }
    for(let j=0;j<5;j++){
      const z=10+4*j;
      for(const s of [-1,1]){
        end.slab(k.yellow,z-18+s*1.78,.41,.112,5.94,.127,.17);
        end.slab(k.steel,z-18+s*1.578,.42,.15,5.89,.113,.151);
        end.slab(k.cyan,z-18+s*1.578,3.99,.094,1.128,.152,.166);
        floor(k.yellow,52.91,.014,z+s*1.79,9.32,.068);
      }
      for(const a of [49.6,51.2,52.8,54.4,56]){
        floor(k.white,a,.019,z+1.646,.048,.21);
        floor(k.white,a,.019,z-1.646,.048,.21);
      }
      const lane=facade(101.8,0,z,-1,0);
      art.print('tape',[lane.p(-1.47,.54,.147),lane.p(1.47,.54,.147),
        lane.p(1.47,.827,.147),lane.p(-1.47,.827,.147)],[-1,0,0]);
    }
    for(const z of [7.11,36.8])for(const [i,y] of [6.67,6.96].entries()){
      beam(i?k.red:k.iron,[38.27,y,z],[101.8,y,z],.194);
      for(let j=0;j<12;j++)cub(k.steel,40+5.2*j,y-.143,z,.098,.284,.263,1.4);
    }
    for(let j=0;j<6;j++){
      const f=facade(47,0,8+4*j,1,0);
      f.slab(k.iron,0,2.70,3.41,.499,-.119,.037);
      art.print('vent',[f.p(-1.64,2.73,.042),f.p(1.64,2.73,.042),
        f.p(1.64,3.16,.042),f.p(-1.64,3.16,.042)],[1,0,0]);
      for(const t of [-1.58,1.58])beam(k.steel,f.p(t,3.18,.017),f.p(t,3.51,-1.26),.144);
    }
    // Open steel trusses remain visible below the removable roof. Short
    // hangers carry each lane's parallel pair of return cables.
    for(const x of [40,48,56,64,72,80,88,96]){
      const p=(j,h)=>[x,h,6.2+j*1.58];
      for(const h of [7.39,8.87])beam(k.steel,p(0,h),p(20,h),.214,.19);
      for(let j=0;j<20;j++){
        const top=j%2===0;
        beam(k.iron,p(j,top?7.47:8.78),p(j+1,top?8.78:7.47),.103);
        if(top)beam(k.steel,p(j,7.47),p(j,8.78),.085);
      }
      if(x>=48)for(const z of [10,14,18,22,26]){
        cub(k.steel,x,7.12,z,.13,.22,.08);
        cub(k.iron,x,7.069,z,.14,.074,.42);
      }
      for(const z of [8,16,24,32]){
        stripLight(x,7.283,z,.26,3.79,lids);
        if(x%16===0)pool([x,6.91,z]);
      }
      note('range-truss');
    }
    for(const z of [7,11.8,20,28,36.7])
      lids.beam(k.steel,[38.2,8.66,z],[101.8,8.66,z],.16,.19);
  }

  function utilityVillage(){
    const amber=7,blue=6;
    // The water tower sits on the earth between the back wall at X 134
    // and the eastern fence at 139. Keep its full rim inside that strip.
    function waterTower(){
      const X=136.56,Z=60,n=24;
      const p=(i,r,h)=>[X+r*Math.cos(2*Math.PI*i/n),h,Z+r*Math.sin(2*Math.PI*i/n)];
      const turn=(mat,profile)=>art.lathe(mat,X,0,Z,profile,n);
      for(let i=0;i<n;i+=6){
        const foot=p(i+3,2.06,-.46);
        cub(k.concrete,foot[0],foot[1],foot[2],.74,.87,.74);
        beam(k.iron,p(i+3,2.06,.35),p(i+3,1.64,7.79),.22);
        for(let j=0;j<2;j++){
          const a=.51+j*3.57,b=a+3.57,r=2.05-j*.2;
          beam(k.steel,p(i+3,r,a),p(i+9,r,a),.165);
          for(const s of [3,9])beam(k.steel,p(i+s,r,a),p(i+12-s,r-.2,b),.083);
        }
        beam(k.iron,p(i+3,1.65,7.65),p(i+9,1.65,7.65),.24);
      }
      turn(k.iron,[[.245,-.45],[.245,5.39],[.73,5.78],[1.59,7.38],[1.68,7.73]]);
      turn(k.steel,[[.01,7.71],[2.15,7.71],[2.15,7.88],[1.59,7.88]]);
      turn(k.red,[[1.68,7.88],[1.68,11.3]]);
      for(const y of [8.13,10.89])turn(k.white,[[1.687,y],[1.687,y+.2]]);
      for(const y of [7.94,8.59,10.61,11.21])turn(k.iron,[[1.707,y],[1.707,y+.065]]);
      turn(k.iron,[[1.62,11.29],[1.91,11.29],[1.91,11.42],[.23,12.4],[.21,12.65],[.01,12.65]]);
      for(let i=0;i<n;i+=2){
        beam(k.steel,p(i,1.9,11.4),p(i,.21,12.42),.065);
        beam(k.iron,p(i,2.11,7.84),p(i,2.11,8.91),.056);
        for(const h of [8.39,8.91])beam(h>8.5?k.yellow:k.steel,p(i,2.11,h),p(i+2,2.11,h),.058);
        if(i===12)continue;
        beam(k.red,p(i,1.68,8.65),p(i,1.68,10.61),.049);
      }
      // Two snow-covered ridges cut into the paint on the street side.
      const peak=(u,h)=>[X-1.701+.30*u*u,h,Z+u];
      for(const [offset,h,w] of [[-.32,10.31,.61],[.34,10.08,.52]]){
        for(const s of [-1,1])for(let j=0;j<3;j++)
          beam(k.white,peak(offset+s*w*j/3,h-w*j/3),peak(offset+s*w*(j+1)/3,h-w*(j+1)/3),.098);
      }
      cub(k.steel,X,12.62,Z,.085,1.14,.085);
      cub(k.light,X,13.65,Z,.155,.18,.155);
      note('village-water-tower');
    }
    waterTower();
    const shutter=facade(133.8,0,60,-1,0);
    shutter.slab(k.iron,0,.03,6.44,2.68,0,.078);
    for(let j=0;j<12;j++)shutter.slab(k.steel,0,.096+.17*j,5.91,.147,.073,.103,.93);
    for(const s of [-1,1]){
      shutter.slab(k.yellow,3.09*s,0,.211,2.57,.061,.15);
      for(let j=0;j<5;j++)shutter.slab(k.iron,3.09*s,.14+j*.516,.215,.234,.147,.158);
      shutter.slab(k.light,s*1.95,2.48,1.07,.095,.073,.164);
    }
    shutter.panel(fr?'ACCÈS FERMÉ':'ACCESS CLOSED',0,2.41,2.27,.34,.105,'#ffd67c');
    function workLight(x,y,z,direction,reach){
      const end=z+direction*reach;
      cub(k.iron,x,y-.28,z,.12,3.134,.12);
      cub(k.yellow,x,y+.064,z,.138,.28,.136);
      beam(k.steel,[x,y+2.79,z],[x,y+2.79,end],.101);
      beam(k.steel,[x,y+2.31,z],[x,y+2.752,z+direction*.52],.056);
      cub(k.iron,x,y+2.611,end,1.22,.169,.39);
      cub(k.light,x,y+2.574,end,1.091,.067,.329);
      cub(k.steel,x,y+.016,z,.24,.116,.231);
      for(const t of [-1,1])cub(k.steel,x+t*.42,y+2.564,end,.027,.073,.351);
      pool([x,y+2.366,end]);note('bridge-work-light');
    }
    function awning(f,u,w,colour){
      const {p,slab}=f;
      const n=15;
      for(let j=0;j<n;j++){
        const a=u-w/2+w*j/n,b=u-w/2+w*(j+1)/n;
        const stripe=[p(a,3.12),p(b,3.12),p(b,2.68,1.05),p(a,2.68,1.05)];
        polygon(j%2?k.white:colour,stripe,up);
        polygon(j%2?k.white:colour,stripe,[0,-1,0],.76);
        slab(j%2?k.white:colour,(a+b)/2,2.52,b-a,.16,1.03,1.056);
      }
      for(const s of [-1,1]){
        const t=u+s*w*.47;
        beam(k.iron,p(t,3.09),p(t,2.65,1.05),.052);
        beam(k.iron,p(t,2.36),p(t,2.65,1.05),.038);
      }
      slab(k.iron,u,2.63,w,.046,.98,1.03);
      // A short festoon on the valance, visible from the street only.
      for(let j=-6;j<=6;j++)slab(k.light,u+j*w/14,2.497,.048,.051,1.012,1.058);
      note('canvas-awning');
    }
    // Roof services cantilever from the brick cornices. All uprights,
    // housings and return ducts stay outside the playable roof rectangle.
    function roofService(f,i){
      const {p,slab,chart}=f;
      const centre=[-3.08,3.25,2.39,-2.26][i];
      const width=[2.82,2.16,2.35,1.83][i];
      for(const s of [-1,1]){
        const u=centre+s*(width/2-.18);
        slab(k.steel,u,7.77,.114,.145,0,1.05);
        beam(k.iron,p(u,7.18),p(u,7.82,.92),.095);
      }
      slab(k.grate,centre,7.907,width,.114,.04,1.11);
      if(i===0||i===3){
        // A bank of two belt-driven fans, and a tall single extractor.
        const twin=i===0,h=twin?1.28:1.94;
        slab(k.steel,centre,8.021,width-.15,h,.133,1.004,1.48);
        slab(k.iron,centre,8.021+h,width-.037,.085,.068,1.069);
        for(const u of twin?[centre-.64,centre+.64]:[centre]){
          chart(4,u,8.134,1.081,1.081,1.015);
          for(let j=0;j<6;j++)slab(k.iron,u,8.118+j*.189,1.01,.051,.106,.146);
        }
        if(!twin)for(let j=0;j<5;j++)slab(k.iron,centre,9.27+j*.133,1.42,.055,.992,1.067);
        for(const s of [-1,1])slab(k.yellow,centre+s*(width/2-.137),8.183,.064,.37,1.004,1.019);
        note('roof-extractor');
      }else{
        const stacks=i===1?[1.49,2.73,2.09]:[.97,1.48];
        for(const [j,h] of stacks.entries()){
          const u=centre+(j-(stacks.length-1)/2)*.689;
          const foot=p(u,8.02,.583);
          art.lathe(k.steel,...foot,[[.278,0],[.278,.13],[.195,.225],[.195,h-.217],
            [.238,h-.189],[.238,h-.114],[.172,h-.114],[.172,h-.244]],12);
          art.lathe(k.iron,...foot,[[.274,h-.029],[.274,h+.027],[.001,h+.119]],12);
          for(const s of [-1,1])slab(k.steel,u+s*.171,8.02+h-.13,.042,.14,.56,.61);
          art.lathe(i===1?k.red:k.yellow,...foot,[[.199,h-.54],[.199,h-.33]],12);
        }
        note('roof-flues');
      }
    }
    function block(x0,z0,x1,z1,i){
      const xc=(x0+x1)/2,zc=(z0+z1)/2,W=x1-x0,D=z1-z0;
      const south=z0>60,left=x0<115;
      const street=south?-1:1,alley=left?1:-1;
      const tint=left?k.steel:k.red;
      for(const [x,z,nx,nz] of [[xc,z0,0,-1],[xc,z1,0,1],[x0,zc,-1,0],[x1,zc,1,0]]){
        const f=facade(x+.125*nx,0,z+.125*nz,nx,nz);
        const {slab,chart,windowBay,fixture,panel,p}=f;
        const w=nx?D:W,main=nz===street,inside=nx===alley;
        const bays=Math.max(3,Math.round(w/2.98)),stride=w/bays;
        // Limestone course, cornice with a dark drip, rain leader, two
        // stories of masonry sills with individually recessed cross-sashes.
        slab(k.concrete,0,3.62,w+.122,.204,-.012,.061,1.06);
        slab(k.iron,0,7.53,w+.128,.11,0,.063);
        slab(k.concrete,0,7.65,w+.29,.32,-.013,.145,1.13);
        if(main||inside){
          slab(k.iron,0,3.53,w,.078,0,.08);
          slab(tint,0,7.24,w,.29,0,.038,.7);
          slab(k.concrete,0,7.19,w+.106,.077,0,.093);
          for(let j=0;j<=2*bays;j++){
            const x=(w-.35)*(j/(2*bays)-.5);
            slab(k.concrete,x,7.31,.216,.298,.033,.143,.9);
          }
          for(const s of [-1,1]){
            const u=s*(w/2-.135);
            slab(k.brick,u,.35,.269,6.84,0,.06,.72);
            for(const h of [.35,3.61,6.97])slab(k.concrete,u,h,.36,.21,.041,.116);
          }
        }
        const pipe=w/2-.37;
        slab(k.steel,pipe,.372,.105,7.18,.03,.146);
        for(const h of [.54,2.99,4.49,6.9])slab(k.iron,pipe,h,.183,.051,0,.18);
        for(let row=0;row<2;row++){
          const y=row*4;
          for(let j=0;j<bays;j++){
            const u=(j+.5)*stride-w/2;
            const bounce=inside&&!south&&j===2&&row===0 || main&&south&&j===0&&row===1;
            if(main&&row===1&&j===(south?bays-1:1)){
              chart(8+i,u,y+.52,2.63,2.63,.018);
              note('street-stencil');
            }else if(bounce){
              const colour=inside?amber:blue;
              chart(colour,u,y+.63,2.39,2.39,.019);
              for(const s of [-1,1])beam(inside?k.yellow:k.cyan,
                p(u+s*.35,y+1.81,.023),p(u+s*.65,y+1.81,.023),.053);
              note('wall-bounce');
            }else if((j+i*2+row)%5===3&&!main){
              // Grilles in a projecting cast concrete reveal.
              slab(k.concrete,u,y+1.21,1.43,1.51,0,.083);
              chart(4,u,y+1.29,1.28,1.28,.095);
              slab(k.steel,u,y+1.19,1.54,.08,0,.194);
            }else{
              const shop=main&&south&&!row;
              const cell=(i*3+j*3+row*2+(nx+1)*5)%7;
              const lit=main&&!row?j===(left?1:2):cell===5;
              windowBay(u,y+(shop?.61:.94),shop?2.12:1.35,shop?1.88:1.83,lit?3:cell%3);
              if(!shop)slab(k.concrete,u,y+2.83,1.64,.181,-.01,.105,.95);
              if(shop){
                // Recessed stall fronts with painted pilasters, brass kick
                // plates, a high transom and individual shop-window frames.
                slab(tint,u,.356,2.33,.149,0,.104,.69);
                slab(k.yellow,u,.434,1.95,.021,.103,.113);
                slab(tint,u,2.47,2.37,.122,.009,.171,.65);
                slab(k.iron,u,2.12,2.1,.062,.091,.141);
                for(const s of [-1,1]){
                  const post=u+s*1.103;
                  slab(tint,post,.372,.137,2.176,0,.156,.82);
                  slab(k.yellow,post,.861,.018,1.384,.156,.164);
                  slab(k.iron,post,2.29,.18,.133,.137,.188);
                  slab(k.steel,u+s*.491,2.17,.032,.312,.094,.131);
                }
                note('village-storefront');
              }else if(main||inside){
                for(const s of [-1,1]){
                  slab(k.concrete,u+s*.722,y+.89,.104,1.94,0,.061,.8);
                  slab(k.steel,u+s*.547,y+.75,.119,.13,.028,.121);
                }
                slab(k.concrete,u,y+2.755,.224,.331,.005,.139,1.21);
                slab(tint,u,y+3.011,1.76,.066,0,.153,.76);
                if(row&&!south){
                  // Juliet guards are recessed behind the projecting sill.
                  for(const a of [-.64,-.32,0,.32,.64])slab(k.iron,u+a,y+.93,.043,.58,.149,.193);
                  slab(tint,u,y+1.49,1.477,.062,.142,.194);
                }
              }
            }
          }
        }
        if(main){
          roofService(f,i);
          if(south){
            const centre=left?-1.64:1.55;
            awning(f,centre,3.95,left?k.yellow:k.red);
            slab(k.iron,centre,3.2,3.65,.26,0,.115);
            panel(left?'CAFÉ   DU   SOMMET':'MARCHÉ   BORÉAL',centre,3.332,3.7,.361,.148,
              '#ffe9b6',left?'#184649':'#803323');
            for(const y of [3.129,3.531])slab(k.yellow,centre,y,3.77,.023,.141,.177);
          }
          const t=south?(left?2.19:-2.27):(left?-2.48:-3.41);
          slab(k.iron,t,3.096,3.33,.36,0,.146);
          panel('0'+(i+1)+'   /   '+(south?(fr?'SUD':'SOUTH'):(fr?'NORD':'NORTH')),t,3.276,3.39,.433,.174);
          fixture(t,3.91,1.38);
          if(!south){
            // Conduit follows the upper belt course into a fused service box.
            const meter=left?-.12:-.43;
            for(const y of [3.177,3.38])slab(k.iron,2.63,y,5.55,.047,0,.056);
            slab(k.iron,meter,.401,.068,3.01,0,.095);
            slab(k.steel,meter,1.12,.508,.75,0,.111);
            slab(k.iron,meter,1.17,.44,.65,.104,.134);
            slab(k.yellow,meter,1.49,.18,.16,.133,.142);
            for(let j=0;j<3;j++)slab(k.steel,meter,1.22+j*.064,.32,.033,.133,.149);
          }
        }
        if(inside&&!south){
          fixture(2,3.76);
          panel(fr?'RUELLE':'ALLEY',-3.15,3.27,2.28,.46,.07,'#ffc454');
        }
      }
      // Flush access covers and scuppers let players cross the entire deck.
      const apron=zc+(south?2.73:-4.9);
      floor(k.darkStone,xc,8.004,apron,6.28,1.83,.64);
      floor(k.steel,xc,8.008,apron,3.08,1.68);
      for(let j=-8;j<=8;j++)floor(k.iron,xc+j*.157,8.014,apron,.091,1.36);
      for(const s of [-1,1]){
        const vent=xc+2.24*s;
        floor(k.steel,vent,8.008,apron,1.41,1.41);
        decal(4,vent,8.015,apron,.63);
        for(const t of [-1,1])floor(k.yellow,vent,8.018,apron+t*.793,1.23,.061);
        const edge=xc+s*(W/2-.317);
        floor(k.iron,edge,8.004,zc,.292,D-.54);
        for(let j=0;j<D;j++){
          floor(k.steel,edge,8.01,z0+.48+j,.221,.921,1.25);
          floor(k.black,edge,8.015,z0+.48+j,.082,.681,.43);
        }
      }
      const hX=xc+alley*W*.226,hZ=zc+street*D*.244;
      floor(k.iron,hX,8.005,hZ,2.29,2.73);
      floor(k.grate,hX,8.009,hZ,2.15,2.58,1.47);
      print(8+i,[[hX-1,8.017,hZ-1],[hX-1,8.017,hZ+1],
        [hX+1,8.017,hZ+1],[hX+1,8.017,hZ-1]],up);
      for(const s of [-1,1]){
        floor(k.steel,hX+s*.54,8.018,hZ-1.295,.32,.13,1.36);
        floor(k.black,hX+s*.54,8.018,hZ+1.059,.46,.164);
        floor(k.yellow,hX+s*.54,8.023,hZ+1.059,.358,.049);
      }
      for(let j=0;j<11;j++)floor(k.yellow,hX+(j-5)*.2,8.015,hZ-1.539,.124,.19);
      note('village-service-hatch');
      workLight(xc,8,(south?z1:z0)-street*.21,street,1.85);
      if(!south)workLight(xc,8,z1+.21,-1,1.88);
      // Roof stripes are launch references. Reserve the bullseye paint for
      // the two scored smoke pads and the corresponding wall deflectors.
      for(const s of [-1,1])chevron(left?k.cyan:k.yellow,xc,8.018,zc+s*.22,0,s);
      for(const t of [-1,1])floor(k.white,xc+t*(W/2-.64),8.013,zc,.079,D-1.28);
      // Slab joints and kerb paint end before crossing each of the alleys.
      const b=street>0?z1:z0;
      floor(k.concrete,xc,.012,b+street*.73,W+1.9,1.46,.87);
      floor(k.white,xc,.019,b+street*1.40,W+1.9,.103);
      for(let j=-2;j<=2;j++)
        floor(k.darkStone,xc+j*1.84,.016,b+street*.67,.023,1.34);
      floor(k.concrete,xc+alley*(W+.93)*.5,.013,zc,.93,D,.87);
      floor(k.white,xc+alley*(W*.5+.89),.017,zc,.072,D);
    }
    const buildings=layout.floors.filter(f=>f.id.startsWith('rooftop-')&&f.finish==='concrete');
    buildings.forEach(({x0,z0,x1,z1},i)=>block(x0,z0,x1,z1,i));
    for(let j=0;j<8;j++){
      for(const x of [109.2,121.3])floor(k.white,x,.016,56.92+.742*j,1.82,.36,.87);
    }
    for(const x of [98,101,104,107,124,127,130])floor(k.yellow,x,.016,59.5,1.77,.089);
    for(const x of [103.8,127]){
      decal(5,x,.02,57.82,.44);
      stripLight(x,3.77,60,1.9,.23,draw);pool([x,3.47,60]);
    }
    // Stay tight to the underside of the skyway. No street-level column
    // interrupts the crossings or the scoring volume in the alley.
    for(const z of [58.84,61.16]){
      for(const h of [3.39,3.71])beam(k.steel,[96,h,z],[133.5,h,z],.16,.08);
      beam(k.iron,[96,3.55,z],[133.5,3.55,z],.069,.34);
    }
    // Paired service runs hang from the lower flanges on each cross beam.
    for(const s of [-1,1]){
      const z=60+s*.801;
      beam(s>0?k.red:k.steel,[96,3.389,z],[133.49,3.389,z],.128);
      beam(k.iron,[96,3.401,z-s*.218],[133.49,3.401,z-s*.218],.077);
      for(let j=0;j<37;j++){
        const x=96.5+j;
        floor(k.iron,x,4.006,60+s*1.241,.992,.189,.86);
        floor(j%4===0?k.yellow:k.steel,x,4.012,60+s*1.241,.844,.066,1.3);
      }
    }
    for(const x of [100,104,108,112,116,120,124,128,132]){
      beam(k.steel,[x,3.62,58.84],[x,3.62,61.16],.138,.25);
      for(const s of [-1,1]){
        cub(k.iron,x,3.28,60+s*.713,.112,.096,.514);
        for(const d of [.498,.92])cub(k.steel,x,3.32,60+s*d,.062,.196,.052);
        cub(k.steel,x,3.473,60+s*1.155,.366,.238,.174);
        cub(k.yellow,x,3.514,60+s*1.241,.195,.072,.043);
        // There is no front rail over the spurs and stair openings.
        if(s<0&&[108,116,124,128].includes(x)||s>0&&[100,112,132].includes(x))continue;
        floor(k.steel,x,4.018,60+s*1.22,.26,.267,1.62);
      }
    }
    for(const x of [106.23,109.77,124.23,127.77]){
      beam(k.steel,[x,3.59,55],[x,3.59,58.83],.158,.314);
      beam(k.iron,[x<115?108:126,2.52,55.07],[x,3.45,57.28],.12,.13);
    }
    // South tie rods support the far girder. They terminate on the
    // outside of the railing and leave every stair opening unobstructed.
    for(const anchor of [106,124.5]){
      cub(k.steel,anchor,7.1,63.82,.476,.497,.179);
      for(const s of [-1,1]){
        const x=anchor+s*2.51;
        beam(k.iron,[anchor,7.37,63.74],[x,3.57,61.52],.075);
        cub(k.steel,x,3.38,61.36,.34,.37,.441);
        cub(k.yellow,x,3.54,61.599,.115,.117,.058);
      }
    }
    for(const x of [100.5,111.1,121,130.3])workLight(x,4,58.58,1,1.23);
    workLight(125,4,61.42,-1,1.16);
    for(const x of [103.5,121.5,130.6]){
      const marker=facade(x,0,58.74,0,-1);
      marker.panel(fr?'PASSERELLE':'BRIDGE',0,3.56,2.33,.49);
    }
    // Both pads use the exact drill centres. Keep paint within the narrow
    // bridge deck even when the scoring radius extends beyond its rail.
    for(const {id,position:[x,y,z]} of layout.smokePads){
      const roof=id==='bridge';
      decal(roof?blue:amber,x,y+.031,z,roof?1.21:1.82);
      for(const s of [-1,1])chevron(roof?k.cyan:k.yellow,x-2.17*s,y+.032,z,s,0);
      note('smoke-pad');
    }
  }

  function killhouse(){
    // Follow every plywood span and cut the upright pitch at the door
    // returns. Both sides receive a frame, a head plate and a colour flag.
    const parts=layout.walls.filter(w=>w.zone==='west'&&w.kind==='ply');
    for(const [i,w] of parts.entries()){
      const {slab,q,len,normal}=art.frame(w.a,w.b),h=w.height,d=w.depth/2;
      const n=Math.ceil(len/1.88);
      const pitch=(len-.138)/n;
      // The studs frame independently cut face sheets. Stagger the splice
      // at knee or shoulder level, then fasten each corner to its batten.
      for(let j=0;j<n;j++)for(const s of [-1,1]){
        const a=.069+pitch*j+.042,b=a+pitch-.084;
        const face=(m,l,r,y,Y,t,shade=1)=>polygon(m,
          [q(l,y,s*t),q(r,y,s*t),q(r,Y,s*t),q(l,Y,s*t)],normal(s),shade);
        const seam=(i+j)%2?1.17:2.29;
        face(k.iron,a,b,seam-.017,seam+.017,d+.009);
        for(const [y,Y] of [[.358,seam-.013],[seam+.013,h-.11]]){
          face(k.ply,a,b,y,Y,d+.006,.71+.36*Math.cos(i+j*7+y)**2);
          for(const u of [a+.054,b-.054])for(const v of [y+.05,Y-.05]){
            face(k.iron,u-.017,u+.017,v-.017,v+.017,d+.014);
            face(k.steel,u-.011,u+.011,v-.008,v+.013,d+.017,1.65);
          }
        }
        if(j===Math.floor(n/2)){
          const centre=(a+b)/2,r=Math.min(.73,(b-a)*.472);
          const y=seam<2?2.066:1.49;
          print(12+i,[q(centre+s*r,y-r,s*(d+.03)),q(centre-s*r,y-r,s*(d+.03)),
            q(centre-s*r,y+r,s*(d+.03)),q(centre+s*r,y+r,s*(d+.03))],normal(s));
          note('room-stencil');
        }
      }
      slab(k.wood,0,len,h-.11,h+.017,-d-.057,d+.057,1.18);
      for(let j=0;j<=n;j++){
        const t=.069+(len-.138)*j/n;
        slab(k.wood,t-.046,t+.046,.354,h-.11,-d-.041,d+.041,.76);
        for(const y of [.42,h-.32])slab(k.steel,t-.052,t+.052,y,y+.1,-d-.052,d+.052);
      }
      for(const s of [-1,1]){
        const signpost=s>0?len-.27:.27;
        const offsets=[s*d,s*(d+.018)].sort((a,b)=>a-b);
        slab(i%2?k.yellow:k.cyan,signpost-.10,signpost+.1,2.24,2.75,...offsets);
        if(len>5){
          const l=s>0?.15:len-.15,r=l+s*(len-.138)/n-s*.17;
          beam(k.wood,q(l,1.97,s*(d+.035)),q(r,2.99,s*(d+.035)),.055,.12);
        }
      }
      const trim=i<9?k.yellow:k.cyan;
      for(const s of [-1,1]){
        const badge=(m,u,v,r,H,offset)=>polygon(m,[q(u,v,s*offset),q(u+r,v,s*offset),
          q(u+r,v+H,s*offset),q(u,v+H,s*offset)],normal(s));
        badge(k.iron,0,.349,len,.13,d+.043);
        badge(trim,0,.436,len,.024,d+.047);
        for(let t=0;t<n;t++){
          const u=t*pitch+.162;
          badge(trim,u,h-.177,pitch-.192,.072,d+.017);
          badge(k.iron,u,h-.26,.134,.061,d+.018);
        }
        const a=s>0?.047:len-.047;
        for(let j=0;j<5;j++)badge(j%2?k.iron:trim,a-.052,.53+j*.145,.104,.145,d+.055);
        polygon(k.iron,[q(.02,.012,s*.17),q(len-.02,.012,s*.17),q(len-.02,.012,s*.223),q(.02,.012,s*.223)],up);
      }
      note('plywood-frame');
    }
    // At each floor, keep strips attached to actual soffits. The atrium
    // and stair openings omit all hanging obstructions at ground level.
    const upper=layout.floors.filter(f=>f.zone==='west'&&f.ya===3.6&&f.yb===3.6);
    for(const x of [8,14.5,21,27.5,34,40.5]){
      lids.beam(k.steel,[x,7.87,39.2],[x,7.87,69.8],.184,.26);
      for(const z of [43,50.8,57.3,65.6]){
        stripLight(x,7.74,z,.22,2.29,lids);
        pool([x,7.38,z]);
        if(!upper.some(f=>x>f.x0+.17&&x<f.x1-.17&&z>f.z0+1.28&&z<f.z1-1.28))continue;
        stripLight(x,3.37,z,.22,2.29,draw);
        pool([x,3.02,z]);
      }
    }
    for(const z of [40,49.6,58.6,69]){
      for(const t of [-1,1])lids.beam(t>0?k.red:k.steel,[6.2,7.61,z+t*.14],[43.8,7.61,z+t*.14],.079);
    }
    // Keep the clear stair and observation openings all the way through
    // the overhead service runs. Each housing follows one solid slab.
    for(const f of upper){
      const d=f.z1-f.z0;
      for(let x=f.x0+1.42;x<f.x1-.4;x+=3.18){
        cub(k.iron,x,3.244,(f.z0+f.z1)/2,.092,.114,d-.02);
        cub(k.steel,x,3.225,(f.z0+f.z1)/2,.144,.047,d-.02,1.35);
      }
    }
    for(const x of [8.61,15.11,21.61,28.11,34.61,41.11]){
      for(const z of [39.5,49.5,59.5,69.5])lids.beam(k.steel,[x,7.68,z],[x,7.99,z],.143);
      lids.box(k.iron,[x-.11,7.246,39.2],[x+.11,7.417,69.8]);
      for(let j=0;j<12;j++){
        const z=39.26+2.54*j;
        lids.beam(k.steel,[x,j%2?7.8:7.38,z],[x,j%2?7.38:7.8,z+2.54],.081);
        if(j%3===0)lids.box(k.yellow,[x-.12,7.222,z],[x+.12,7.484,z+.27]);
      }
    }
    for(const [z,direction] of [[50,-1],[58,1]]){
      cub(k.iron,25,3.087,z,10,.37,.12);
      cub(k.cyan,25,3.151,z,9.84,.064,.137);
      for(const x of [20,22.5,25,27.5,30]){
        beam(k.steel,[x,3.081,z],[x,3.37,z+direction*.64],.077);
      }
    }
    const north=facade(25,0,39.2,0,1),west=facade(6.2,0,54.5,1,0);
    for(const x of [10,15,20,25,30,35,40])north.windowBay(x-25,5.11,3.43,1.67,x%4);
    for(const z of [43,49,55,61,67])west.windowBay(54.5-z,5.11,4.21,1.67,(z+1)%3);
    for(const w of [north,west]){
      w.slab(k.steel,0,7.08,w===north?37.6:30.6,.136,-.01,.18);
      w.slab(k.yellow,0,4.42,w===north?37.6:30.6,.149,.006,.022);
    }
    const gate=facade(43.8,0,60,-1,0),course=facade(36.09,0,60,1,0);
    const reset=fr?'[ E ]   REPRISE':'[ E ]   RESET';
    course.panel('CQB    /    01',0,1.95,2.43,.52,.081,'#ffcf65');
    course.fixture(0,2.75);
    gate.panel(fr?'ARMURERIE':'ARMORY',-4.15,2.39,2.54,.48);
    gate.fixture(-4.15,2.87);
    const escape=facade(18,0,69.8,0,-1);
    escape.panel('CANYON',2.97,2.4,2.39,.48);escape.fixture(2.97,2.93);
    west.panel(fr?'02    /    ÉTAGE':'02    /    UPPER',11.5,4.31,3.16,.54,.066);
    // The finish gate uses the top of the return stair as its jambs. The
    // posts sit on the glass rails and the hanging signs clear 2.2 m.
    const start=facade(43.69,0,60,1,0),finish=facade(29,3.6,66,-1,0);
    start.slab(k.steel,0,2.63,4.39,.67,-.09,.10);
    start.panel(fr?'DÉPART':'START',0,2.96,3.28,.52,.12,'#ffcf65');
    finish.slab(k.steel,0,2.66,4.24,.69,-.09,.10);
    finish.panel(fr?'ARRIVÉE':'FINISH',0,3,3.28,.52,.12,'#52e0e6');
    for(const s of [-1,1]){
      finish.slab(k.steel,s*2,1.05,.134,1.61,-.076,.076);
      finish.slab(k.cyan,s*2,1.57,.069,.94,.076,.094);
      for(const f of [start,finish])f.slab(k.light,s*1.87,2.82,.128,.31,.109,.13);
    }
    const sensor=facade(43.8,0,57.56,-1,0);
    sensor.panel(reset,0,1.41,1.03,.246,.086);
    sensor.slab(k.steel,0,.81,.36,.41,0,.089);
    sensor.slab(k.red,0,.9,.19,.206,.089,.134);
    finish.panel(reset,-1.53,2.42,1.13,.26,.052);
    finish.slab(k.iron,-1.53,2.55,1.13,.12,0,.046);
    finish.slab(k.steel,-2,1.14,.21,.34,.075,.147);
    finish.slab(k.red,-2,1.23,.16,.16,.147,.18);
    for(let j=0;j<2;j++)for(let i=0;i<16;i++)
      floor((i+j)%2?k.white:k.iron,28.54+j*.25,3.619,64.126+i*.25,.25,.25);
    note('course-arch');
    for(const s of [-1,1]){
      const t=60+s*2.11;
      cub(k.steel,43.71,.35,t,.163,2.91,.22);
      cub(k.yellow,43.61,.36,t,.064,1.11,.21);
      for(let i=0;i<4;i++)cub(k.iron,43.59,.49+i*.26,t,.049,.119,.212);
      floor(k.yellow,41.6,.014,60+s*1.51,4.2,.09);
    }
    for(let i=0;i<12;i++){
      for(let j=0;j<2;j++)floor((i+j)%2?k.white:k.iron,43.025+j*.251,.019,58.62+i*.251,.25,.25);
    }
    chevron(k.yellow,42.44,.019,60,-1,0);
    chevron(k.yellow,39.8,.019,62.85,0,1);
    chevron(k.yellow,35.38,.019,63.47,-1,0);
    chevron(k.yellow,21.5,.019,43,-1,0);
    chevron(k.yellow,27.79,3.619,66,1,0);
    note('course-arch');
  }
  northRange();
  killhouse();
  utilityVillage();
}

export { decorateProvingStations };
