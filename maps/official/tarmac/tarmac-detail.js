
// Original Mirabel travel prints, concourse displays and service stencils.
// One opaque sheet keeps even the small repair panels in the same batch.
function tarmacStationery(T){
  const sheet=document.createElement('canvas'),n=2048;
  sheet.width=sheet.height=n;
  const c=sheet.getContext('2d'),uv={};
  const navy='#0e243b',cream='#fff1cf',gold='#f9ba39',teal='#087786',ice='#92eee1',orange='#fb6746';
  function rect(col,x,y,w,h){c.fillStyle=col;c.fillRect(x,y,w,h);}
  function text(str,x,y,size,col=cream,width=1900,weight=800){
    c.fillStyle=col;c.font=weight+' '+size+'px Arial, sans-serif';c.fillText(str,x,y,width);
  }
  function path(col,p){
    c.beginPath();for(const a of p)c.lineTo(...a);
    c.closePath();c.fillStyle=col;c.fill();
  }
  function disk(col,x,y,r){
    c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fill();
  }
  function cell(id,x,y,w,h,col,paint){
    c.save();c.translate(x,y);c.beginPath();c.rect(0,0,w,h);c.clip();rect(col,0,0,w,h);
    paint();c.restore();
    const a=(x+4)/n,b=(x+w-4)/n,l=1-(y+h-4)/n,t=1-(y+4)/n;
    uv[id]=[[a,l],[b,l],[b,t],[a,t]];
  }
  let seed=812;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const cities=['QUÉBEC','GASPÉSIE','NUNAVIK'];
  for(const [i,name] of cities.entries())cell('print'+i,i*512,0,512,768,navy,()=>{
    const sky=c.createLinearGradient(0,0,0,445);
    sky.addColorStop(0,[orange,'#167b9d','#12275c'][i]);
    sky.addColorStop(1,[cream,'#f7eace','#42d9aa'][i]);
    rect(sky,0,0,512,680);
    disk(i===2?ice:cream,i===0?151:362,258,94);
    if(i===2){
      for(let j=0;j<124;j++)disk(cream,rand()*512,rand()*369,rand()*1.9);
      for(let j=0;j<510;j+=2){
        const y=147+53*Math.sin(j*.013)+50*Math.cos(j*.023);
        const g=c.createLinearGradient(0,y,0,y+175);
        g.addColorStop(0,'#63eee000');g.addColorStop(1,'#63eee0cb');
        rect(g,j,y,2,120+rand()*48);
      }
    }else for(let j=0;j<13;j++)rect('#fff2c777',rand()*500-70,110+rand()*176,45+rand()*159,1+rand()*6);
    for(let j=0;j<3;j++){
      const ridge=[[0,530]];
      for(let x=0;x<=536;x+=19)ridge.push([x,344+j*45+45*Math.sin(3*j+x*.019+i*2)+rand()*28]);
      path(['#688f9c',teal,navy][j],[...ridge,[536,530]]);
    }
    rect('#338698',0,485,512,180);
    for(let j=0;j<156;j++)rect([ice,cream,navy][j%3],rand()*512,485+rand()*150,rand()*72,rand()*4);
    if(i===0){
      // Copper roofs on the cliff above the river.
      path(navy,[[108,435],[512,408],[512,600],[0,593]]);
      for(const [x,y,w] of [[182,355,270],[236,273,92],[350,316,78],[117,379,97],[280,359,67]]){
        rect('#c95238',x,y,w,436-y);
        rect('#742d36',x+w*.65,y,w*.35,436-y);
        path(teal,[[x-7,y],[x+w*.26,y-w*.77],[x+w*.75,y-w*.76],[x+w+7,y]]);
        path(navy,[[x+w*.65,y],[x+w*.75,y-w*.76],[x+w+7,y]]);
        for(let u=x+9;u<x+w-5;u+=16)for(let v=y+9;v<427;v+=21)rect(cream,u,v,6,11);
      }
    }else if(i===1){
      path(navy,[[0,349],[108,390],[87,468],[288,517],[192,547],[0,554]]);
      path(cream,[[118,462],[140,277],[171,277],[194,478]]);
      path(orange,[[127,393],[132,349],[179,349],[184,393]]);
      rect(navy,124,262,63,20);rect(cream,136,224,38,39);
      path(orange,[[119,225],[155,187],[193,225]]);
      for(const x of [268,338,418]){
        const y=486+x%47;
        path(cream,[[x,y],[x+29,y],[x+28,y-71]]);
        path(navy,[[x-3,y+5],[x+46,y+5],[x+33,y+15],[x+4,y+15]]);
      }
    }
    for(let j=0;j<53;j++){
      const x=rand()*512,h=(rand()*120+38)*(1.1-Math.sin(x*Math.PI/512)*.8);
      for(let a=0;a<3;a++)path(navy,[[x,644-h+a*h*.23],[x-h*.19,644-h*.42+a*h*.24],[x+h*.19,644-h*.42+a*h*.24]]);
    }
    rect(navy,0,623,512,145);text(name,24,708,87,cream,462,900);
    text('TARMAC FREIGHT     /     Q C     •     0'+(i+1),28,747,22,ice,455);
    for(let k=0;k<13200;k++)rect(k%2?'#fcf2de26':'#00131d1d',rand()*512,rand()*622,2,2);
  });
  cell('cabinet',1536,0,512,768,'#45576a',()=>{
    rect('#84939a',13,13,486,742);rect('#243344',27,31,457,228);
    text('YMX    TR - 02',49,92,52);rect(teal,47,114,417,99);
    for(let i=0;i<24;i++)rect(ice,59+i*16,195,13,-29-rand()*48);
    for(let i=0;i<3;i++){
      disk(navy,68+i*77,329,33);disk([ice,gold,orange][i],68+i*77,329,23);
    }
    rect(cream,303,293,149,104);text('02',324,375,92,navy);
    for(let i=0;i<9;i++){rect(navy,48,462+i*27,414,16);rect('#b6c6ce',48,475+i*27,414,4);}
  });
  // Wide boarding screens double as destination strips on the security wall.
  const flights=[['Vancouver','YVR','384','06 h 40'],['Paris','CDG','740','07 h 35'],
    ['Québec','YQB','125','07 h 55'],['Calgary','YYC','526','08 h 25']];
  for(const [i,[city,code,no,time]] of flights.entries())
    cell('flight'+i,i%2*1024,768+(i>>1)*256,1024,256,navy,()=>{
      const accent=[ice,gold,'#ff8866','#8ad9fc'][i];
      rect(accent,0,0,18,256);text(city,51,147,127,cream,632);
      text(time,724,81,54,accent,258);text('TF  '+no,726,151,51,cream,246);
      rect('#30516a',50,176,928,4);
      text(code+'     /     TARMAC FREIGHT',53,232,36,accent,538);
      text('EMBARQUEMENT',623,232,37,accent,356);
    });
  cell('arrive',0,1280,1536,256,navy,()=>{
    rect(gold,10,10,257,236);
    path(navy,[[57,158],[134,116],[116,54],[138,40],[168,99],[210,78],[230,87],[202,111],[183,124],[192,186],[175,195],[148,144],[67,180]]);
    rect(navy,48,208,181,8);
    text('Départs',307,177,185,cream,691);text('DEPARTURES',1055,112,60,gold,427);
    text('Y M X   •   0 1',1057,187,54,ice,410);
  });
  cell('line',1536,1280,512,256,'#134455',()=>{
    text('TRI   /   BHS',26,87,74,cream,460);rect(orange,26,106,460,9);
    text('L I G N E    0 2',26,209,62,ice,463);
  });
  cell('hazard',0,1536,1024,256,'#1b2630',()=>{
    for(let x=-270;x<1200;x+=158)path('#edaa18',[[x,0],[x+79,0],[x+281,256],[x+202,256]]);
    for(let i=0;i<5400;i++)rect('#0f253b6b',rand()*1024,rand()*256,rand()*7+1,rand()*4);
    for(const x of [26,998])for(const y of [25,230]){disk(navy,x,y,12);disk('#aab1b3',x,y,7);}
  });
  cell('vent',1024,1536,1024,256,'#55646e',()=>{
    for(let i=0;i<12;i++){
      rect('#101c26',21,14+i*19,982,14);rect('#acb8bf',21,27+i*19,982,3);
    }
    for(let x=116;x<1024;x+=199)rect('#748890',x,12,10,229);
  });
  for(const [j,label] of ['01','02','03','04','05','06'].entries())
    cell('stop'+j,j*192,1792,192,256,navy,()=>{
      rect(gold,8,8,176,39);text('Y M X',42,40,35,navy);
      text(label,14,196,138,cream,163);text('DÉPARTS',21,236,32,gold,154);
    });
  cell('ship',1152,1792,896,256,cream,()=>{
    rect(orange,0,0,68,256);rect(teal,68,0,42,256);
    text('TARMAC FREIGHT',144,142,105,navy,710,900);text('F R E T    /    C A R G O',152,218,48,teal,660);
  });
  const map=new T.CanvasTexture(sheet);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  return {uv,material:new T.MeshStandardMaterial({name:'ymx-print',map,roughness:.47,vertexColors:true,
    emissive:0xffffff,emissiveMap:map,emissiveIntensity:.28})};
}

function tarmacDetails(layout,kit){
  const {T,k,draw,lids,up,quad,cube,pad,lampSites}=kit;
  const {beam,polygon}=draw,prints=tarmacStationery(T);
  // tangent points to the viewer's right for all four wall orientations.
  function mount(x,y,z,nx=0,nz=1){
    const p=(u,v,t)=>[x+nz*u+nx*t,y+v,z-nx*u+nz*t];
    const block=(m,u,v,t,w,h,d,shade)=>cube(m,...p(u,v,t),nx?d:w,h,nx?w:d,shade);
    const label=(id,u,v,t,w,h)=>polygon(prints.material,[p(u-w/2,v,t),p(u+w/2,v,t),
      p(u+w/2,v+h,t),p(u-w/2,v+h,t)],[nx,0,nz],1,prints.uv[id]);
    return {p,block,label};
  }
  function inlay(id,x,y,z,w,d){
    const corners=quad(x,y,z,w,d);
    polygon(prints.material,[corners[3],corners[2],corners[1],corners[0]],up,1,prints.uv[id]);
  }
  // Suspended annular lamps. Closed upper and lower lips avoid seeing
  // through the drum from the mezzanine. Lens and housing lift with the roof.
  function pendant(x,y,z,r,top){
    const n=40,point=(i,h,t)=>[x+(r+t)*Math.cos(2*Math.PI*i/n),y+h,z+(r+t)*Math.sin(2*Math.PI*i/n)];
    const profile=[[0,.19,k.dark],[0,.117,k.brass],[0,.02,k.dark],[-.017,0,k.glow],
      [-.169,0,k.brass],[-.183,.03,k.dark],[-.183,.19,k.metal],[0,.19]];
    for(let i=0;i<n;i++){
      const a=(i+.5)*2*Math.PI/n;
      for(let j=1;j<profile.length;j++){
        const [t,h,m]=profile[j-1],[v,b]=profile[j];
        lids.polygon(m,[point(i,h,t),point(i+1,h,t),point(i+1,b,v),point(i,b,v)],
          [(h-b)*Math.cos(a),v-t,(h-b)*Math.sin(a)]);
      }
      if(i%10===0)lids.beam(k.dark,point(i,.19,-.09),point(i,top-y,-.09),.027);
    }
  }
  for(const [x,z,h] of [[20.8,26.5,4],[20.8,36,4],[18.5,68,0],[18.5,76.3,0]]){
    const top=h+5.5,low=top-1.23;
    pendant(x,low,z,2.35,top);pendant(x,low+.4,z,1.47,top);
    lampSites.push({x,y:low-.15,z,color:0xffc17c,power:2.4});
    if(h===0)for(const s of [-1,1]){
      // Brass hoops echo the lit rings in the polished terrazzo.
      const r=2.86+s*.055;
      const pt=(i,t)=>[x+(r+t)*Math.sin(Math.PI*i/30),h+.005,z+(r+t)*Math.cos(Math.PI*i/30)];
      for(let i=0;i<60;i++)polygon(k.brass,[pt(i,0),pt(i+1,0),pt(i+1,.027),pt(i,.027)],up);
    }
  }
  // Backlit art on fluted oak. Keep the works attached to solid walls,
  // including on the two climbs where the wainscot runs on a grade.
  function gallery(x,y,z,nx,nz,w,h,id){
    const {block,label}=mount(x,y,z,nx,nz);
    block(k.dark,0,0,.03,w,h,.06);
    const count=Math.ceil(w/.146);
    for(let j=0;j<count;j++)
      block(k.wood,w*((j+.5)/count-.5),.018,.068,.092,h-.036,.072,.81+.19*Math.sin(31*j));
    for(const u of [-1,1])block(k.brass,u*(w/2-.022),0,.084,.044,h,.045);
    const fh=Math.min(h-.38,w*1.23),fw=fh*.668;
    block(k.dark,0,(h-fh)/2-.076,.107,fw+.152,fh+.152,.054);
    block(k.brass,0,(h-fh)/2-.031,.143,fw+.062,fh+.062,.026);
    label('print'+id,0,(h-fh)/2,.16,fw,fh);
    block(k.glow,0,h-.035,.124,w-.12,.031,.04);
  }
  for(const [x,y,z,nx,nz,w,h,i] of [
    [41,5.28,22.815,0,-1,5.45,3.05,1],[53,5.28,22.815,0,-1,5.45,3.05,0],
    [55.815,5.28,9,-1,0,4.92,3.05,0],[55.815,5.28,20,-1,0,4.9,3.05,2],
    [11.1,5.29,43.815,0,-1,5.23,3.55,1],[23.33,5.3,43.815,0,-1,3.75,3.53,2],
    [25.1,1.28,56.185,0,1,5.94,3.58,2],[11,1.28,56.185,0,1,4.99,3.58,0],
    [12.4,1.27,81.815,0,-1,4.61,3.62,1],[18.3,1.27,81.815,0,-1,4.64,3.62,0]
  ])gallery(x,y,z,nx,nz,w,h,i);
  for(const side of [-1,1])for(let i=0;i<3;i++){
    const z=46.6+3.52*i,y=(56-z)/3;
    gallery(side===1?14.185:20.815,y+1.57,z,side,0,2.97,2.86,side===1?i:2-i);
  }

  // Secondary departure boards stay above the sightline to the gate desks.
  for(const [i,x] of [12,18,24,30].entries()){
    const {block,label}=mount(x,0,19.5);
    block(k.dark,0,6.55,0,3.37,1.86,.112);
    label('flight'+i,0,7.615,.067,3.27,.751);
    block(k.brass,0,7.557,.066,3.32,.034,.055);
    block(k.glow,0,6.547,0,3.09,.02,.085);
  }
  // Scanner lanes, brass boarding queue rail caps and the check-in island.
  for(const x of [47,49.7]){
    pad(k.teal,x,4.004,16.8,1.62,4.02);
    for(const s of [-1,1]){
      pad(k.brass,x+s*.77,4.012,16.8,.04,3.99);
      for(let i=0;i<3;i++)beam(k.white,[x+s*.33,4.017,15.53+i*.61],[x,4.017,15.82+i*.61],.083,.008);
    }
  }
  for(const [x,y,z,w,h,d] of [[21.45,4,29,6.5,1.28,.41],[15,0,72,12,2.68,.62],[22,0,63,14,2.45,.54]]){
    cube(k.wood,x,y+h-.048,z,w+.038,.052,d+.042);
    for(const s of [-1,1]){
      cube(k.brass,x,y+h-.101,z+s*(d/2+.019),w,.047,.03);
      cube(k.glow,x,y+.372,z+s*(d/2+.018),w-.065,.02,.026);
      for(let j=0;j<w-.5;j+=.19)
        cube(k.wood,x-w*.5+.09+j,y+.413,z+s*(d/2+.016),.105,h-.53,.044);
    }
  }
  for(const [x,z] of [[11.4,31],[27.7,31],[25,75]]){
    const lounge=z<40;
    for(const dir of [-1,1]){
      pad(k.brass,x+.164*dir,lounge?4.007:.007,z,.036,lounge?25.66:13.37);
      if(!lounge&&dir>0)pad(k.teal,x,.004,z,.258,13.37);
    }
  }

  // Swept bridge soffit. Girders turn into shallow diagonal haunches
  // above the transoms. The open north bay never has a vertical infill.
  for(const side of [-1,1]){
    const z=40+side*2.63;
    for(const [dz,y,w,d,m] of [[0,7.43,.59,.25,k.dark],[-.18,7.296,.099,.025,k.glow],
      [.193,7.3,.04,.034,k.strip],[.5,7.43,.19,.143,k.metal],[-.47,7.49,.079,.109,k.brass]])
      lids.beam(m,[34.09,y,z+side*dz],[65.91,y,z+side*dz],w,d);
    for(let i=0;i<12;i++){
      const x=34.27+i*2.61;
      lids.beam(k.metal,[x,7.42,z-.306],[x,7.42,z+.306],.099,.259);
    }
    for(const x of [35.8,39.6,43.4,47.2,51,54.8,58.6,62.4,65.7]){
      const p=(u,v)=>[x,7.6-v,40+side*u];
      lids.beam(k.metal,p(0,.103),p(3.26,.103),.146,.207);
      lids.beam(k.dark,p(3.08,.1),p(3.82,.569),.182,.208);
      lids.beam(k.brass,p(3.08,.22),p(3.82,.691),.143,.05);
      if(side>0||x<43.5||x>51){
        pad(k.dark,x,4.005,40+side*1.61,.147,3.21);
        pad(k.metal,x,4.008,40+side*1.61,.045,3.21);
      }
    }
    for(let i=0;i<8;i++){
      const x=35.8+i*3.8;
      pad(k.strip,x,4.012,40+side*3.14,2.6,.048);
    }
  }
  // Canopy cladding and illuminated stop markers. The signs project only
  // above the canopy edge or within the depth of their supporting column.
  for(let z=82.13;z<86;z+=.217)lids.beam(k.wood,[21,4.247,z],[64,4.247,z],.127,.086);
  for(const [y,h,d,m] of [[4.14,.141,.34,k.dark],[4.285,.077,.356,k.glow],[4.365,.73,.321,k.navy],[5.09,.078,.372,k.brass]])
    lids.box(m,[20.92,y,85.95],[64.08,y+h,85.95+d]);
  for(let x=21.1;x<64;x+=.361)lids.box(k.metal,[x,4.376,86.265],[x+.047,5.087,86.371]);
  for(const [i,x] of [22,30,38,46,55,63].entries()){
    const {block,label}=mount(x,0,85.45);
    block(k.dark,0,2.18,.351,.654,.896,.089);
    label('stop'+i,0,2.215,.401,.59,.812);
    block(k.glow,0,3.062,.393,.63,.018,.041);
  }
  for(const x of [25.6,50.5]){
    const {block,label}=mount(x,0,86.361);
    block(k.dark,0,4.04,.047,6.13,1.16,.171);
    label('arrive',0,4.111,.139,6.005,1);
  }
  tarmacBaggage(layout,kit,mount,inlay);
  tarmacApron(kit,mount,inlay,prints);
}

// Utility bays follow each floor's local datum, including the inclined
// luggage chute. All bracing is above the belts or tight to solid walls.
function tarmacBaggage(layout,kit,mount,inlay){
  const {k,lids,draw,pad}=kit;
  for(const f of layout.floors){
    const {x0,x1,z0,z1,id,ceiling}=f;
    if(!ceiling||!['upper','belts','sort','underpass','belt-west','belt-east','central','drop','cargo','service'].includes(id))continue;
    const y=(x,z)=>layout.grade(f,x,z)+ceiling;
    const pt=(x,z,v)=>[x,y(x,z)-v,z];
    // A suspended galvanized duct has a folded seam and cradle straps.
    // Long rooms run across the same joists as the service stair.
    const across=x1-x0>z1-z0;
    const a=across?x0:z0,b=across?x1:z1,span=across?z1-z0:x1-x0;
    const q=(u,t,v)=>across?pt(u,z1-t,v):pt(x1-t,u,v);
    const offset=Math.min(1.44,span*.21);
    for(const [t,v,w,d,m] of [[0,.305,.717,.392,k.metal],[.398,.307,.065,.33,k.dark],
      [.57,.437,.087,.086,k.vermilion],[-.678,.358,.146,.14,k.teal],[-.963,.331,.09,.09,k.dark]])
      lids.beam(m,q(a,offset+t,v),q(b,offset+t,v),w,d);
    const count=Math.ceil((b-a)/3.4);
    for(let i=0;i<count;i++){
      const u=a+(i+.5)*(b-a)/count;
      lids.beam(k.dark,q(u,offset-1.1,.536),q(u,offset+.708,.536),.076,.07);
      for(const s of [-1.046,.674])lids.beam(k.metal,q(u,offset+s,.54),q(u,offset+s,0),.047);
      lids.beam(k.dark,q(u-.046,offset,.32),q(u+.046,offset,.32),.76,.408);
      lids.beam(k.metal,q(u-.1,offset-.678,.358),q(u+.1,offset-.678,.358),.18);
    }
  }
  for(const w of layout.walls){
    const {a,b,height:h,inward:n,kind,floor}=w;
    if(!n||kind!=='panel'||!['belt-west','belt-east','underpass','belts','cargo','drop','central','service','sort','upper','air-stair','gate'].includes(floor))continue;
    const length=Math.hypot(b[0]-a[0],b[2]-a[2]);
    if(length<2)continue;
    const point=(u,v,t)=>[a[0]+(b[0]-a[0])*u/length+n[0]*t,a[1]+(b[1]-a[1])*u/length+v,a[2]+(b[2]-a[2])*u/length+n[2]*t];
    const items=Math.ceil(length/4.7),pitch=length/items;
    // Ribbed crash rails and conduit with stand-offs and boxed risers.
    for(const [v,t,width,d,m] of [[.51,.225,.08,.115,k.dark],[.56,.255,.036,.051,k.vermilion],
      [h-.66,.257,.082,.082,k.vermilion],[h-.856,.242,.065,.065,k.metal]])
      draw.beam(m,point(.13,v,t),point(length-.13,v,t),width,d);
    for(const u of [.15,length-.15]){
      draw.beam(k.dark,point(u,h-.942,.245),point(u,h-.555,.245),.142,.138);
    }
    for(let i=0;i<items;i++){
      const u=(i+.5)*pitch,{block,label}=mount(...point(u,0,.18),n[0],n[2]);
      block(k.dark,0,h-1.05,.061,.134,.81,.129);
      block(k.metal,0,1.218,.018,.092,h-2.23,.048);
      block(k.teal,0,h-1.376,.051,.326,.337,.106);
      block(i%2===0?k.strip:k.brass,0,h-1.23,.11,.219,.047,.016);
      block(k.dark,0,1.132,.03,.137,.137,.052);
      if(pitch>3.3){
        block(k.dark,.84,h-1.68,.045,1.07,.341,.071);
        label('vent',.84,h-1.652,.09,.999,.267);
      }
    }
  }
  for(const [x,y,z,nx,nz] of [[45.88,-3.5,61.19,0,1],[61.5,-3.5,73.81,0,-1],
    [74,-3.5,61.19,0,1],[90.81,-3.5,67,-1,0],[44.81,-3.5,50,-1,0],[54.19,-3.5,55,1,0],
    [50.7,-3.5,33.19,0,1],[76.19,0,43,1,0],[89,0,42.19,0,1]]){
    const {block,label}=mount(x,y,z,nx,nz);
    block(k.dark,0,.737,.082,.762,1.23,.166);
    label('cabinet',0,.784,.174,.698,1.129);
    block(k.metal,0,1.94,.068,.093,1.13,.061);
    block(k.vermilion,0,.386,.106,.46,.313,.152);
    label('hazard',0,.443,.19,.431,.151);
  }
  // Suspended signs over selected belts. The top of the
  // baggage is still the top of cover, leaving views clear over the cases.
  for(const [x,z,across] of [[41,52,false],[58,52,false],[59,63,true],
    [70.6,62.5,true],[44,66.2,false],[80,72.4,true]]){
    const h=layout.at(x,z,-3).ceiling-3.5;
    const {block,label}=mount(x,h,z,across?1:0,across?0:1);
    for(const u of [-.54,.54])block(k.metal,u,-.75,0,.033,.75,.034);
    block(k.dark,0,-1.03,0,1.61,.34,.534);
    block(k.glow,0,-1.05,0,1.4,.022,.14);
    for(const s of [-1,1]){
      const m=s>0?{label}:mount(x,h,z,across?-1:0,across?0:-1);
      m.label('line',0,-1.008,.281,.67,.301);
      for(const u of [-.564,.564])m.label('hazard',u,-.978,.281,.371,.236);
    }
    if(across)for(const s of [-1,1])inlay('hazard',x,-3.494,z+s*.91,3.3,.227);
  }
  for(const x of [46,53.1]){
    for(let j=0;j<5;j++)inlay('vent',x,-3.495,63.28+2.12*j,.37,1.97);
  }
  for(const [x,y,z,w] of [[49.5,-3.489,61.66,4.8],[50.5,-3.489,73.67,5.6],[80.5,-3.49,61.24,6.2],[80.5,.011,49.78,6.2]]){
    for(const s of [-1,1])inlay('hazard',x+s*w*.32,y,z,w*.31,.27);
    pad(k.white,x,y,z,w*.31,.059);
  }
  // Floor-to-ceiling fold-up loading door housing, on the solid returns only.
  for(const side of [-1,1]){
    const {block,label}=mount(79.5,0,42+side*.18,0,side);
    for(const u of [-2.34,2.34]){
      block(k.dark,u,.38,.107,.251,3.27,.216);
      for(let j=0;j<7;j++)label('hazard',u,.53+j*.316,.222,.228,.297);
      block(k.vermilion,u,2.81,.203,.24,.763,.092);
    }
    block(k.metal,0,3.61,.081,5.36,.45,.28);
    block(k.teal,0,3.699,.199,5.48,.27,.17);
    block(k.strip,0,3.766,.289,4.56,.048,.039);
  }
}

// Equipment stands and concrete apron. All ground marks are flush decals.
// Edge lights sit on the perimeter plinth, beyond the running lanes.
function tarmacApron(kit,mount,inlay,sheet){
  const {k,draw,pad,cube,up}=kit,{polygon,beam}=draw;
  for(const x of [34,54.5])for(const s of [-1,1]){
    // Printed vinyl follows the rake of each delivery van.
    const u=x+.957;
    const face=mount(u,0,87.6,0,s);
    face.block(k.teal,0,.891,.973,2.48,.072,.018);
    const p=(dx,y)=>[u+s*dx,y,87.6+s*(.981-(y-1.32)*.093)];
    polygon(sheet.material,[p(-1.024,1.407),p(1.024,1.407),p(1.024,1.983),p(-1.024,1.983)],[0,0,s],1,sheet.uv.ship);
    for(const v of [0,.34])face.block(k.brass,v,.724,.979,.185,.09,.012);
  }
  for(const s of [-1,1]){
    const {block,label}=mount(72.3,0,29.3,s,0);
    block(k.navy,0,1.783,.481,7.72,.152,.104);
    block(k.metal,0,.525,.469,7.78,.151,.067);
    for(const u of [-2.917,2.917]){
      block(k.dark,u,.628,.49,1.267,.833,.095);
      for(const y of [.684,1.09])label('hazard',u,y,.544,1.196,.308);
      block(k.glow,u,1.702,.511,1.303,.081,.029);
    }
  }
  for(let i=0;i<8;i++){
    const x=66.5+i*4;
    for(const z of [12.06,41.939]){
      if(z>40&&x>75&&x<92)continue;
      cube(k.dark,x,.308,z,.37,.146,.154);
      cube(k.strip,x,.422,z,.245,.095,.149);
    }
  }
  for(let i=0;i<6;i++){
    const z=13.7+i*5.1;
    cube(k.dark,95.94,.305,z,.164,.124,.41);
    cube(k.strip,95.94,.418,z,.149,.089,.238);
  }
  // Filleted tug approach line into the stand, with in-pavement lights.
  for(const [cx,cz,r,sign] of [[87,31,4.8,1],[69,31.5,3.3,-1]]){
    const p=(i,t,y)=>[cx+sign*(r+t)*Math.cos(i*Math.PI/44),y,cz+(r+t)*Math.sin(i*Math.PI/44)];
    for(let i=0;i<22;i++){
      for(const [m,w,h] of [[k.dark,.159,.004],[k.gold,.084,.006]])
        polygon(m,[p(i,w,h),p(i+1,w,h),p(i+1,-w,h),p(i,-w,h)],up);
      if(i%5===0){
        const [x,,z]=p(i,.4,0);
        pad(k.dark,x,.01,z,.223,.224);pad(k.strip,x,.012,z,.127,.12);
      }
    }
    pad(k.gold,cx+sign*r,.006,cz-3.6,.168,7.2);
  }
  for(const [x,z,w,d] of [[67.8,26.56,4.2,.46],[86.47,31.63,6.6,.41],[75,27.03,3.63,.33],
    [34.2,85.69,7.11,.22],[54.6,85.69,6.47,.22],[91.2,38.4,3.94,.371]]){
    const count=Math.ceil(w/2.4);
    for(let j=0;j<count;j++)inlay('hazard',x-w/2+(j+.5)*w/count,.022,z,w/count-.024,d);
  }
  for(let i=0;i<7;i++)for(const [x,z] of [[27,86.31],[51,86.31],[66,37.13],[81,40.74]]){
    inlay('vent',x+i*1.69,.012,z,1.65,.263);
  }
  for(const [x,z] of [[67,32.7],[81.4,34.8],[90.1,27.2],[29.6,93],[47.6,88.5],[60.8,92.8]]){
    const pt=(i,r,y)=>[x+r*Math.cos(i*Math.PI/12),y,z+r*Math.sin(i*Math.PI/12)];
    for(const [m,r,y] of [[k.dark,.477,.005],[k.metal,.435,.008],[k.deck,.397,.011]])
      polygon(m,Array.from({length:24},(_,i)=>pt(i,r,y)),up,.67);
    for(let i=0;i<8;i++)pad(k.dark,...pt(i*3,.35,.013),.048,.048);
  }
  // Wind cones over the service lane and near the blast fence. A bowed
  // centreline and decreasing ring radii give the fabric real thickness.
  for(const [x,z] of [[99.3,34.7],[63.9,8.9],[17,88],[28,52]]){
    cube(k.dark,x,-.06,z,.5,.716,.5);
    cube(k.metal,x,.625,z,.113,7.94,.113);
    cube(k.vermilion,x,8.526,z,.17,.254,.17);
    const point=(j,i)=>{
      const a=i*Math.PI/6,r=.491-.045*j;
      return [x+.37+.585*j,7.96-.058*j-.017*j*j+Math.sin(a)*r,z-.172*j+Math.cos(a)*r];
    };
    beam(k.dark,[x,7.98,z],[x+.37,7.98,z],.062);
    for(let j=0;j<6;j++)for(let i=0;i<12;i++){
      const a=(i+.5)*Math.PI/6;
      polygon(j%2?k.white:k.vermilion,[point(j,i),point(j+1,i),point(j+1,i+1),point(j,i+1)],[0,Math.sin(a),Math.cos(a)]);
      if(!j)beam(k.dark,point(j,i),point(j,i+1),.032);
    }
  }
}

export { tarmacDetails };
