
// Airfield outside the playable perimeter. All dimensions in metres.
// Retain the same paved surfaces and sign atlas as the walkable apron.
function buildTarmacHorizon(G,layout,draw,k,root){
  const T=G.THREE,{polygon,beam,box}=draw,{sin,cos,PI}=Math;
  const up=[0,1,0],south=[0,0,1],west=[-1,0,0],base=-.06;
  const cub=(m,x,y,z,w,h,d,shade=1)=>box(m,[x-w/2,y,z-d/2],[x+w/2,y+h,z+d/2],shade);
  const paint=(name,color,params={})=>new T.MeshStandardMaterial({
    name:'ymx-'+name,vertexColors:true,color,roughness:.82,...params});
  const glass=paint('tower-vision',0x345669,{metalness:.33,roughness:.22,emissive:0x113447,emissiveIntensity:.4});
  const windows=paint('office-glow',0xf6e5c4,{emissive:0xffcc78,emissiveIntensity:.96});
  const beacon=paint('obstruction-light',0xff381c,{emissive:0xff160d,emissiveIntensity:3});
  const pine=paint('spruce',0x405443,{side:T.DoubleSide});
  let seed=14471;
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  // A mown strip changes direction every 8 m. Subtle broken edges keep
  // the turf smooth when seen at a grazing angle through the curtain wall.
  const grass=new Uint8Array(256*256*4);
  for(let y=0;y<256;y++)for(let x=0;x<256;x++){
    const m=rnd()*23+6*cos(x*.0982+sin(y*.049))+4*sin(y*.0736)+((x+3*rnd())%128<64?6:-4);
    const i=4*(x+256*y);
    grass[i]=95+m;grass[i+1]=106+m;grass[i+2]=60+m;grass[i+3]=255;
  }
  const tile=new T.DataTexture(grass,256,256,T.RGBAFormat);
  tile.colorSpace=T.SRGBColorSpace;tile.wrapS=tile.wrapT=T.RepeatWrapping;tile.repeat.setScalar(1/32);
  tile.magFilter=T.LinearFilter;tile.minFilter=T.LinearMipmapLinearFilter;tile.generateMipmaps=true;tile.needsUpdate=true;
  const turf=paint('airfield-grass',0xffffff,{map:tile});
  function rect(m,x,z,X,Z,y=base+.014,s=1){
    polygon(m,[[x,y,z],[x,y,Z],[X,y,Z],[X,y,z]],up,s);
  }
  function line(m,x,z,X,Z,w=.14,y=base+.018){
    const f=.5*w/Math.hypot(X-x,Z-z),a=(Z-z)*f,b=(x-X)*f;
    polygon(m,[[x+a,y,z+b],[X+a,y,Z+b],[X-a,y,Z-b],[x-a,y,z-b]],up);
  }
  function sign(name,x,y,z,w,h,dx=1,dz=0){
    const point=(u,v)=>[x+u*dx,y+v,z+u*dz];
    const n=[-dz,0,dx];
    polygon(k.signs.material,[point(-w/2,0),point(w/2,0),point(w/2,h),point(-w/2,h)],n,1,k.signs.charts[name]);
  }
  // Cut the two runways and taxiway loop out of the turf. Shared boundaries
  // avoid depth fighting on the long sightlines from the apron and the tower.
  const fields=[
    [7,6,96,96,null],
    [-195,-83,295,-55,k.asphalt],[-82,-195,-54,295,k.asphalt],
    [-74,-23,133,-9,k.asphalt],[-39,-62,-25,82,k.asphalt],[115,-62,129,82,k.asphalt],
    [-72,52,-32,66,k.asphalt],[96,44,146,58,k.asphalt],
    [-55,86,185,108,k.asphalt],[-55,76,183,86,k.concrete],
    [-48,-9,115,86,k.concrete],[129,-9,182,86,k.concrete],
    [-51,-51,119,-23,k.concrete],[-177,-131,190,-89,k.concrete],
    [-138,-53,-86,108,k.concrete],[-50,115,159,170,k.asphalt],
    [26,108,43,115,k.asphalt],[95,108,110,115,k.asphalt],
    [-195,-195,295,295,turf]
  ];
  // Sparse tufts only along the grass side of the approach strips.
  if(G.visual?.foliage)G.visual.foliage.airfield(root,base,(x,z)=>
    fields.find(f=>x>=f[0]&&x<f[2]&&z>=f[1]&&z<f[3])?.[4]===turf);
  const cuts=i=>[...new Set(fields.flatMap(f=>[f[i],f[i+2]]))].sort((a,b)=>a-b);
  const xs=cuts(0),zs=cuts(1);
  for(let j=1;j<zs.length;j++){
    const z=zs[j-1],Z=zs[j];
    let start=xs[0],last;
    for(const x of xs){
      const mat=fields.find(f=>x>=f[0]&&x<f[2]&&z>=f[1]&&z<f[3])?.[4];
      if(mat!==last){
        if(last)rect(last,start,z,x,Z,base);
        last=mat;start=x;
      }
    }
  }

  for(const vertical of [false,true]){
    const paint=(a,b,c,d)=>vertical?rect(k.white,b+1,a,d+1,c):rect(k.white,a,b,c,d);
    for(const z of [-82.1,-56.3])for(const [l,r] of [[-188,-83],[-53,276]])paint(l,z,r,z+.34);
    for(let i=-180;i<=227;i+=13)paint(i,-69.31,i+6,-68.69);
    for(const x of [-156,142])for(let j=0;j<10;j++)paint(x,-80+j*2.25,x+13,-78.95+j*2.25);
    for(let i=-159;i<206;i+=12)for(const z of [-82.56,-55.44]){
      if(i>=-83&&i<=-54)continue;
      const p=vertical?[z+1,i]:[i,z];
      cub(k.glow,p[0],base,p[1],.38,.145,.38);
    }
  }
  for(const x of [-32,122]){
    line(k.gold,x,-55,x,81,.24);
    for(const a of [-6.5,6.5]){
      line(k.gold,x+a,-55,x+a,81,.136);
      for(let z=-52;z<80;z+=8){
        if(z>=-24&&z<=-8||z>43&&z<67)continue;
        cub(k.strip,x+a,base,z,.25,.15,.25);
      }
    }
    // Turning fillets painted from a single origin blend into the centreline.
    for(const s of [-1,1])for(let j=0;j<12;j++){
      const u=x<0?1:-1;
      const p=i=>[x+u*(8-8*cos(PI*i/24)),-16+s*(8-8*sin(PI*i/24))];
      line(k.gold,...p(j),...p(j+1),.185);
    }
  }
  line(k.gold,-68,-16,122,-16,.22);
  for(const z of [-22.4,-9.6]){
    line(k.gold,-54,z,115,z);
    for(let x=-47;x<115;x+=7.5)if(x<-39||x>-25)cub(k.strip,x,base,z,.24,.166,.24);
  }
  line(k.gold,96,51,155,51,.24);
  line(k.gold,-68,59,-32,59,.24);
  for(const x of [-17,12,37,68,91,109]){
    line(k.gold,x,-16,x,5.8,.14);
    line(k.gold,x-1.15,2,x+1.15,2);
    for(const z of [-6.4,-5.8])line(k.gold,x-5,z,x+5,z,.24);
  }
  for(const x of [-21,31,83,111]){
    cub(k.dark,x,.21,-8.8,4.4,1.48,.28);
    for(const s of [-1,1])cub(k.metal,x+1.4*s,base,-8.8,.17,.29,.18);
    sign('runway',x,.23,-8.64,4.36,1.44);
  }
  for(const z of [7,39,63]){
    cub(k.dark,114,.21,z,.26,1.48,4.4);
    for(const s of [-1,1])cub(k.metal,114,base,z+1.4*s,.17,.29,.18);
    sign('runway',113.85,.23,z,4.36,1.44,0,1);
  }
  // A pair of service lanes outside the boarding gates, with diagonal
  // clear zones at the bridge ends and double red equipment limits.
  for(const x of [-4.5,1.5,102.5,108.5]){
    line(k.white,x,0,x,79,.19);
    for(let z=1;z<79;z+=5)line(k.white,x-2.5,z,x-2.5,z+2,.13);
  }
  for(const x of [4,4.32,100,100.32])line(k.red,x,0,x,79,.155);
  for(let j=0;j<12;j++){
    line(k.white,-1.22,16+j,1.22,17+j,.172);
    line(k.white,102.9,14+j,105.1,15+j,.172);
  }
  line(k.red,7,3.5,100,3.5,.21);

  // Faceted control room. At apron height the cab stands clear of the
  // freighter door. Its angled glass is opaque to conceal the empty interior.
  const tx=107,tz=-32,n=16;
  const p=(i,y,r)=>[tx+r*cos(2*PI*i/n),y,tz+r*sin(2*PI*i/n)];
  function ring(mat,h,r,H,R){
    for(let i=0;i<n;i++){
      const a=2*PI*(i+.5)/n;
      polygon(mat,[p(i,h,r),p(i+1,h,r),p(i+1,H,R),p(i,H,R)],
        [cos(a)*(H-h),r-R,sin(a)*(H-h)],.93+.07*(i%2));
    }
  }
  function rim(m,y,r,a=.12){
    for(let i=0;i<n;i++)beam(m,p(i,y,r),p(i+1,y,r),a);
  }
  ring(k.concrete,base,4,3.1,3.48);
  ring(k.panel,3.1,3.48,19.9,2.31);
  ring(k.navy,19.9,2.31,20.25,3.06);
  ring(k.metal,20.25,3.06,22,5.52);
  ring(k.dark,22,5.52,22.54,5.52);
  ring(k.white,22.54,5.52,22.84,4.44);
  ring(glass,22.84,4.44,26.45,5.5);
  ring(k.white,26.45,5.5,26.5,5.98);
  ring(k.panel,26.5,5.98,27.22,5.98);
  ring(k.navy,27.22,5.98,27.62,4.56);
  ring(k.metal,27.62,4.56,27.85,3.22);
  polygon(k.dark,Array.from({length:n},(_,i)=>p(i,27.85,3.22)),up);
  rim(k.strip,22.48,5.545,.097);rim(k.navy,26.55,5.98,.167);
  rim(k.metal,23.58,5.45,.082);rim(k.metal,28.38,4.31,.08);
  for(let i=0;i<n;i++){
    if(i%2===0)beam(k.zinc,p(i,3.1,3.49),p(i,19.91,2.31),.246);
    else for(let j=0;j<5;j++){
      const r=3.39-j*.2,y=4.19+j*2.96;
      beam(glass,p(i,y,r),p(i,y+1.83,r-.128),.41,.195);
    }
    beam(k.dark,p(i,22.77,4.45),p(i,26.51,5.55),.185);
    beam(k.metal,p(i,22.52,5.45),p(i,23.6,5.45),.085);
    beam(k.metal,p(i,27.61,4.31),p(i,28.42,4.31),.072);
    if(i%4===1)beam(windows,p(i+.15,26,5.43),p(i+.85,26,5.43),.145);
  }
  cub(k.navy,tx,27.84,tz,3.8,1.01,3.9);
  for(const [dx,dz,h] of [[0,0,5],[-2,2,2.08],[2,1.82,3.12],[-2.1,-1.67,3.69]]){
    cub(k.dark,tx+dx,27.84,tz+dz,.14,h,.14);
    cub(beacon,tx+dx,27.84+h,tz+dz,.256,.277,.256);
  }
  beam(k.white,[tx-2.55,30.26,tz-.62],[tx+2.55,30.26,tz+.62],.55,.876);
  cub(k.zinc,tx-7,base,tz-.53,9.6,5.2,9.2);cub(k.panel,tx-7,5.14,tz-.53,10,.42,9.7);
  cub(k.dark,tx-7,1.37,tz+4.1,8.4,2.03,.14);
  sign('welcome',tx-7,1.65,tz+4.19,8.21,1.37);

  // Modular flight buildings. u follows the front, v points to the apron.
  function hangar(x,z,turn,w,h,d,terminal=false){
    const c=[1,0,-1,0][turn],s=[0,1,0,-1][turn];
    const pos=(u,y,v)=>[x+c*u-s*v,y,z+s*u+c*v];
    function part(m,u,y,v,l,r,b){
      const [X,,Z]=pos(u,y,v);
      cub(m,X,y,Z,s?b:l,r,s?l:b);
    }
    part(k.zinc,0,base,-d/2,w,h,d);
    part(k.band,0,base,0,w,.35,.12);
    part(k.panel,0,h-.12,-d/2,w+.82,.47,d+.84);
    part(k.navy,0,h-1.1,0,w,1,.245);
    if(terminal){
      for(let level=1;level<h-2.8;level+=3.4){
        part(glass,0,level,.14,w-.4,2.47,.15);
        for(let u=-w/2+1;u<w/2-1;u+=2.8){
          part(k.metal,u,level,.27,.16,2.47,.13);
          if(rnd()>.64)part(windows,u+.81,level+2,.22,1.42,.16,.14);
        }
        part(k.panel,0,level+2.48,.24,w,.28,.61);
      }
    }else{
      part(k.dark,0,.29,.23,w*.8,h-2.6,.45);
      for(let i=-3;i<=3;i++){
        const u=i*w*.11;
        part(k.panel,u,.3,.48,w*.107,h-2.86,.24);
        part(glass,u,h*.52,.63,w*.099,.89,.12);
        part(windows,u,h*.52+.63,.718,w*.067,.106,.09);
        part(k.dark,u,.38,.637,w*.108,.26,.11);
        part(k.teal,u,1.16,.617,w*.107,.407,.124);
        part(k.metal,u,h*.52-.14,.637,w*.108,.12,.09);
        part(k.navy,u,h-3.33,.642,w*.105,.26,.111);
      }
      for(const dir of [-1,1]){
        part(k.dark,dir*w*.453,.13,.12,w*.063,h-1.29,.48);
        for(const y of [.77,1.42,2.07])part(k.gold,dir*w*.453,y,.43,w*.053,.29,.242);
        part(k.strip,dir*w*.453,h-3.18,.42,w*.055,.211,.29);
        part(k.metal,dir*w*.46,h+.25,-.8,.174,2.21,.174);
        part(beacon,dir*w*.46,h+2.42,-.8,.283,.24,.283);
      }
      part(k.dark,0,h-2.395,.144,10.14,1.824,.163);
      sign('brand',...pos(0,h-2.19,.239),9.2,1.45,c,s);
    }
    for(let j=0;j<3;j++)part(k.metal,j*4-w*.31,h+.34,-d*.5,3.3,.78+rnd()*1.5,3);
    for(const u of [-w/2+.3,w/2-.3])part(beacon,u,h+.35,-1,.23,.25,.23);
  }
  hangar(151,16,1,48,13,27);
  hangar(161,67,1,47,11,15,true);
  hangar(26,-43,0,54,11,8,true);
  hangar(64,-36,0,21,7,13);
  hangar(-42,39,3,68,15,10,true);
  hangar(54,126,2,86,14,27,true);
  hangar(122,120,2,39,11,19,true);
  for(let i=0;i<6;i++)hangar(i*47-110,-101,0,42,12+rnd()*9,25);
  for(let i=0;i<3;i++)hangar(-100,i*49-15,3,41,13+rnd()*6,23);
  // Short jet bridges and concrete supports at the adjoining concourses.
  for(const x of [9,22,37]){
    cub(k.panel,x,3.7,-38,3,3,11);cub(glass,x,4.41,-32.4,2.92,1.57,.17);
    cub(k.dark,x,base,-33,1.22,3.76,1.18);
    cub(k.navy,x,6.7,-38,3.21,.25,11.22);
  }
  for(const z of [19,41,65]){
    cub(k.panel,-36,3.7,z,12,3,3);cub(glass,-29.8,4.41,z,.37,1.57,2.89);
    cub(k.dark,-31,base,z,1.22,3.76,1.18);
  }
  // Regional aircraft on the remote stands, using simple tapered sections.
  // These stands lie outside the three-storey occlusion chart.
  const patch=document.createElement('canvas');
  patch.width=patch.height=128;
  const ctx=patch.getContext('2d'),gradient=ctx.createRadialGradient(64,64,0,64,64,64);
  gradient.addColorStop(0,'rgba(9,16,24,.55)');
  gradient.addColorStop(1,'rgba(9,16,24,0)');
  ctx.fillStyle=gradient;ctx.fillRect(0,0,128,128);
  const shade=new T.MeshBasicMaterial({map:new T.CanvasTexture(patch),transparent:true,depthWrite:false});
  function regional(x,z,heading){
    const c=cos(heading),s=sin(heading);
    const p=(u,v,t)=>[x+u*c-t*s,v,z+t*c+u*s];
    const normal=(u,v,t)=>[u*c-t*s,v,t*c+u*s];
    const contact=(u,t,w,d)=>{
      const corner=(a,b)=>p(u+w*a,base+.026,t+d*b);
      polygon(shade,[corner(-1,-1),corner(1,-1),corner(1,1),corner(-1,1)],up,1,
        [[0,0],[1,0],[1,1],[0,1]]);
    };
    contact(-.22,0,8.7,2.08);contact(1,0,1.42,7.23);contact(-5,0,.66,.65);
    for(const side of [-1,1])contact(1,1.32*side,.73,.63);
    const sections=[[-8,1.42,.03],[-7.72,1.45,.49],[-7.22,1.58,.77],[-6.53,1.78,.937],
      [-5.6,1.88,1],[3.1,1.88,1],[5.1,2.13,.82],[8,2.58,.19]];
    for(let j=1;j<sections.length;j++){
      const at=([u,v,r],a)=>p(u,v+r*sin(a*PI/6),r*cos(a*PI/6));
      for(let i=0;i<12;i++){
        const a=sections[j-1],b=sections[j];
        polygon(i>=7&&i<11?k.navy:j===3&&i>0&&i<5?glass:k.white,
          [at(a,i),at(a,i+1),at(b,i+1),at(b,i)],normal(0,sin((i+.5)*PI/6),cos((i+.5)*PI/6)));
      }
    }
    for(const side of [-1,1]){
      polygon(k.navy,[p(2.9,2.78,0),p(6.6,5.6,0),p(7.55,5.6,0),p(7.72,2.58,0)],normal(0,0,side));
      beam(k.white,p(5.7,3.63,side*.02),p(7.33,4.63,side*.02),.15);
      for(let u=-5;u<3;u+=.47)beam(glass,p(u,1.98,side),p(u,2.219,side*.958),.17);
      for(const dy of [-1,1])for(const [u,len,d] of [[-2,8,3.9],[5,3,.97]])
        polygon(k.white,[p(u,u<0?1.7:2.62,0),p(u+d,u<0?1.7:2.62,0),p(u+d+1,u<0?2.43:3,len*side),p(u+d,u<0?2.43:3,len*side)],[0,dy,0]);
      beam(k.metal,p(-.54,2,3*side),p(2.58,2,3*side),.087);
      const point=(u,r,i)=>p(u,1.38+r*sin(i*PI/6),3*side+r*cos(i*PI/6));
      for(let i=0;i<12;i++){
        polygon(k.navy,[point(-1.33,.538,i),point(.38,.43,i),point(.38,.43,i+1),point(-1.33,.538,i+1)],
          normal(0,sin((i+.5)*PI/6),cos((i+.5)*PI/6)));
        beam(k.metal,point(-1.33,.538,i),point(-1.33,.538,i+1),.064);
        polygon(k.dark,[point(-1.33,0,0),point(-1.33,.538,i),point(-1.33,.538,i+1)],normal(-1,0,0));
        polygon(k.dark,[point(.38,0,0),point(.38,.43,i),point(.38,.43,i+1)],normal(1,0,0));
      }
      beam(k.metal,p(1,1,.73*side),p(1,.19,1.35*side),.117);
      beam(k.dark,p(1,.18,1.12*side),p(1,.18,1.5*side),.48);
    }
    beam(k.metal,p(-5,.12,0),p(-5,1.03,0),.117);
    beam(k.dark,p(-5,.133,-.22),p(-5,.133,.22),.39);
  }
  regional(17,-28,0);regional(141,67,PI);regional(-14,26,1.17);regional(87,-34,Math.PI*.13);regional(-17,57,-.68);

  for(const [a,b] of [[-53,7],[96,180]])for(let x=a;x+3<b;x+=6)line(k.white,x,91,x+3,91);
  for(let x=-53;x<174;x+=6)line(k.white,x,103,x+3,103);
  for(const z of [96.1,98.2,107.6])line(k.white,-52,z,179,z,.16);
  for(let x=-26;x<166;x+=16){
    cub(k.panel,x,base,97.12,15,.31,1.74);
    cub(pine,x,.23,97.12,13,.66,1.35);
    cub(k.dark,x,base,108,.22,8,.22);
    beam(k.metal,[x,7.94,108],[x,8.8,105],.19);
    cub(k.glow,x,8.67,104.71,.46,.18,1.13);
  }
  // Two forest belts behind the hangars. A cutout of overlapping
  // branches gives an irregular skyline even in the long lens views.
  const trees=document.createElement('canvas');trees.width=2048;trees.height=512;
  const c=trees.getContext('2d');
  c.fillStyle='#273937';c.fillRect(0,446,2048,66);
  for(let j=0;j<124;j++){
    const x=rnd()*2048,h=141+rnd()*318,y=488-h;
    const tone=36+Math.floor(rnd()*34);
    c.fillStyle=c.strokeStyle='rgb('+tone+','+(tone+17)+','+(tone+10)+')';
    c.fillRect(x-2,y,4,h);
    for(let b=0;b<95;b++){
      const f=(b+.3)/95,r=(.36+rnd()*.62)*(.028+.245*f)*h;
      const v=y+f*h,s=b%2?1:-1;
      c.beginPath();c.moveTo(x,v);
      for(let i=0;i<=8;i++)c.lineTo(x+s*r*i/8,v+r*(i*.077-.14*rnd()));
      c.lineTo(x,v+r*.73);c.fill();
      c.lineWidth=1.7;c.beginPath();
      for(let i=0;i<11;i++){
        const t=rnd();
        c.moveTo(x+s*r*t,v+r*t*.61);c.lineTo(x+s*r*(t+.14),v+r*(t*.61-.23*rnd()));
      }
      c.stroke();
    }
  }
  const forestMap=new T.CanvasTexture(trees);forestMap.colorSpace=T.SRGBColorSpace;
  forestMap.wrapS=T.RepeatWrapping;
  const forest=paint('treeline',0xffffff,{map:forestMap,alphaTest:.42,side:T.DoubleSide});
  for(const [radius,repeat,height] of [[186,19,17],[157,13,11]]){
    const ridge=t=>height+2.47*cos(8*t)+1.17*sin(27*t)+.47*sin(93*t);
    for(let j=0;j<256;j++){
      const a=2*PI*j/256,b=2*PI*(j+1)/256;
      const q=(angle,h)=>[50+radius*cos(angle),h,50+radius*sin(angle)];
      const n=[-cos(a),0,-sin(a)],u=repeat*j/256,v=repeat*(j+1)/256;
      polygon(pine,[q(a,base),q(b,base),q(b,ridge(b)-6),q(a,ridge(a)-6)],n,.54);
      polygon(forest,[q(a,ridge(a)-7),q(b,ridge(b)-7),q(b,ridge(b)+6),q(a,ridge(a)+6)],
        n,1,[[u,0],[v,0],[v,1],[u,1]]);
    }
  }
}

export { buildTarmacHorizon };
