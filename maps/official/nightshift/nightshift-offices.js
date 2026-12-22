
// Four original screen prints. The waterfront mural hangs over the director's
// desk, the chart is in the council chamber and the prints mark the west wing.
function nightshiftPrints(T) {
  const sheet=document.createElement('canvas');
  sheet.width=1536;sheet.height=1152;
  const c=sheet.getContext('2d');
  const ink='#193c47',sea='#34777d',sage='#9abbb1',red='#c65435',gold='#eab45e',ivory='#f5e5bc';
  function rect(color,x,y,w,h){c.fillStyle=color;c.fillRect(x,y,w,h);}
  function disk(color,x,y,r){c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fill();}
  function poly(color,...p){
    c.beginPath();c.moveTo(p[0],p[1]);
    for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);
    c.fillStyle=color;c.fill();
  }
  function label(text,x,y,size,color){
    c.fillStyle=color;c.font='bold '+size+'px sans-serif';c.fillText(text,x,y);
  }
  function crane(x,y,s,tint){
    c.save();c.translate(x,y);c.scale(s,Math.abs(s));
    poly(tint,-45,0,-21,-105,21,-105,38,0,28,0,10,-79,-12,-79,-35,0);
    rect(tint,-31,-117,64,15);rect(tint,-17,-147,34,32);
    poly(tint,-63,-110,-67,-125,144,-217,151,-213,12,-120,0,-122,112,-195);
    rect(tint,144,-213,2,106);rect(tint,139,-109,11,10);
    c.restore();
  }
  rect(ivory,0,0,1024,512);
  disk(red,655,176,138);
  for(let i=0;i<39;i++){
    const h=38+(i*61)%64;
    rect(sage,i*27,305-h,26,h);
    if(i%9===2)rect(sage,i*27+12,157,8,124);
  }
  rect(sea,0,296,1024,216);
  for(let i=0;i<64;i++)rect(i%3?ivory:gold,(181*i)%992,314+i*3,25+i%7*6,3);
  crane(885,300,-1,ink);crane(965,300,-.75,ink);
  crane(90,300,.93,ink);crane(185,300,.67,ink);
  // Icebreaker in profile with a swept prow and a reflected boot stripe.
  poly(ink,198,303,544,303,583,267,811,247,724,369,240,369);
  poly(red,233,348,739,348,718,374,244,374);
  for(let i=0;i<13;i++)disk(ivory,298+i*21,320,4);
  rect(ink,319,223,149,80);rect(ink,371,165,96,66);
  rect(red,322,154,33,90);rect(ink,322,152,33,17);
  rect(ink,355,195,137,10);rect(ink,297,241,200,10);
  for(let i=0;i<5;i++)rect(ivory,382+i*16,176,9,11);
  for(let i=0;i<9;i++)rect(gold,329+i*15,267,8,11);
  rect(ink,411,86,5,92);rect(ink,393,103,41,4);
  poly(red,416,86,456,96,416,107);
  poly(ivory,746,364,820,331,804,350,927,365,830,365,872,378,555,378);
  for(let i=0;i<7;i++)rect(i%2?ink:red,309+i*34,384+i*14,406-i*52,5);
  // Soundings and a chain of piers along a stylised stretch of river.
  c.save();c.translate(0,512);c.beginPath();c.rect(0,0,1024,512);c.clip();
  rect(sea,0,0,1024,512);
  for(let i=0;i<4;i++){
    c.save();c.translate(-i*17,-i*16);
    poly([sage,'#77a89e',gold,ivory][i],0,0,940,0,726,111,583,119,335,293,263,288,0,529);
    c.restore();
  }
  for(let i=0;i<9;i++){
    c.save();c.translate(271+i*38,273-i*25);
    c.rotate(-.62);rect(ink,-11,-71,16,124+i%3*31);c.restore();
  }
  for(let i=0;i<20;i++){rect('#1b4a5044',i*55,0,2,512);rect('#1b4a5044',0,i*55,1024,2);}
  for(let i=0;i<48;i++)label(String(10+i*13%17),266+i*113%730,370+(i*83)%120,12,sage);
  c.strokeStyle=ivory;c.lineWidth=2;
  for(const r of [61,74,79]){c.beginPath();c.arc(846,201,r,0,2*Math.PI);c.stroke();}
  for(let i=0;i<8;i++){
    c.save();c.translate(846,201);c.rotate(i*Math.PI/4);const len=i%2?41:73;
    poly(ivory,0,0,0,-len,11,-8);poly(gold,0,0,0,-len,-11,-8);c.restore();
  }
  label('N',836,104,24,ivory);label('BASSIN  03',38,66,42,ink);
  label('POSTES À QUAI',40,96,20,sea);
  c.restore();
  for(let i=0;i<2;i++){
    c.save();c.translate(1024,i*512);
    rect(ivory,0,0,512,512);rect(i?ink:sage,24,24,464,357);
    disk(i?gold:red,315,153,96);
    if(i){
      poly(ivory,150,351,195,124,247,124,286,351);
      rect(red,181,204,79,37);rect(red,174,129,87,25);
      rect(sage,199,87,38,40);poly(red,164,94,218,59,271,94);
      poly(gold,236,99,491,32,491,179,236,111);
    }else crane(155,361,1.38,ink);
    for(let j=0;j<3;j++)rect(j%2?ink:sea,24,346+j*12,464,12);
    label(i?'GASPÉSIE':'MONTRÉAL',39,456,62,ink);
    c.restore();
  }
  for(const [i,city] of ['VANCOUVER','MONTRÉAL','LONDRES'].entries()){
    rect(ink,i*512,1024,512,128);
    c.save();c.textAlign='center';label(city,i*512+256,1110,58,ivory);c.restore();
  }
  const map=new T.CanvasTexture(sheet);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  return new T.MeshStandardMaterial({name:'nightshift-screen-prints',map,roughness:.71,
    emissive:0xffffff,emissiveMap:map,emissiveIntensity:.16});
}

function nightshiftOffices(T,layout,body,roof,kit,fixtures) {
  const {wood,brass,frame,lamp,chalk,rubber,enamel:petrol}=kit;
  const prints=nightshiftPrints(T);
  // Address each face in metres along the wall and out from its solid plane.
  // These pieces stop at the existing reveals, above the full 35 cm skirting.
  function wall(side,plane) {
    const [nx,nz]={N:[0,-1],S:[0,1],W:[-1,0],E:[1,0]}[side];
    const point=(u,y,d)=>nx?[plane+nx*d,y,u]:[u,y,plane+nz*d];
    function slab(mat,a,y,d,b,Y,D,shade=1){
      const v=point(a,y,d),w=point(b,Y,D);
      body.box(mat,...v.map((n,i)=>Math.min(n,w[i])),...v.map((n,i)=>Math.max(n,w[i])),{shade});
    }
    function panels(a,b,top,mat=wood){
      const count=Math.ceil((b-a)/1.23),size=(b-a)/count;
      slab(rubber,a,.352,-.001,b,top,.013);
      for(let i=0;i<count;i++)
        slab(mat,a+size*i+.009,.36,.011,a+size*(i+1)-.009,top-.044,.033,1-.045*(i%3));
      slab(brass,a,top-.042,.012,b,top,.056);
      slab(wood,a,.353,.013,b,.394,.045);
    }
    function art(index,u,y,w,h) {
      const x0=u-w/2,x1=u+w/2,b=y-h/2,t=y+h/2;
      slab(frame,x0-.072,b-.072,-.001,x1+.072,t+.072,.075);
      slab(brass,x0-.038,b-.038,.07,x1+.038,t+.038,.091);
      const sign=nz||-nx,l=u-sign*w/2,r=u+sign*w/2;
      const caption=index>=4;
      const x=caption?(index-4)*512:index<2?0:1024,z=caption?1024:(index%2)*512;
      const a=(x+3)/1536,A=(x+(index<2?1024:512)-3)/1536;
      const v=1-(z+(caption?128:512)-3)/1152,V=1-(z+3)/1152;
      body.face(prints,[point(l,b,.095),point(r,b,.095),point(r,t,.095),point(l,t,.095)],
        [nx,0,nz],1,[[a,v],[A,v],[A,V],[a,V]]);
    }
    function wash(u,y,w) {
      for(const s of [-.37,.37])slab(frame,u+w*s-.022,y,-.001,u+w*s+.022,y+.06,.19);
      slab(brass,u-w/2,y-.016,.141,u+w/2,y+.073,.261);
      slab(lamp,u-w/2+.05,y-.027,.155,u+w/2-.05,y-.014,.245);
      const [x,,z]=point(u,y,.77);
      fixtures.push({x,y,z,radius:3.85,gain:1.13});
    }
    // Deep-set clock faces in the executive port-time display and copy room.
    function clock(u,y,r,hour){
      const sign=nz||-nx;
      const hand=(angle,len,d)=>point(u+sign*len*Math.sin(angle),y+len*Math.cos(angle),d);
      body.beam(frame,point(u,y,0),point(u,y,.09),r,r,32);
      body.beam(brass,point(u,y,.09),point(u,y,.12),r*.966,r*.966,32);
      body.beam(chalk,point(u,y,.12),point(u,y,.129),r*.855,r*.855,32);
      for(let i=0;i<12;i++){
        const a=i*Math.PI/6;
        body.beam(frame,hand(a,r*(i%3?.66:.56),.133),hand(a,r*.78,.133),i%3?.009:.016);
      }
      body.beam(frame,point(u,y,.141),hand(hour*Math.PI/6,r*.53,.141),.024);
      body.beam(frame,point(u,y,.149),hand(Math.PI*1.5,r*.72,.149),.015);
      body.beam(kit.red,point(u,y,.162),hand(.48,r*.71,.162),.007);
    }
    // Recessed files in flanking millwork. The largest reveal is 14 cm deep.
    function casework(u){
      const a=u-.735,b=u+.735;
      slab(frame,a,.39,.031,b,3.24,.054);
      for(const x of [a,b-.048])slab(wood,x,.39,.054,x+.048,3.24,.14);
      for(let i=0;i<3;i++){
        const x=a+.058+i*.453;
        slab(wood,x,.4,.055,x+.444,1.10,.129);
        slab(brass,x+.14,.986,.129,x+.30,1.012,.146);
      }
      const dyes=[kit.cableBlue,kit.red,kit.cableTeal,kit.cableAmber,chalk];
      for(let j=0;j<5;j++){
        const y=1.11+j*.52;
        slab(wood,a+.048,y,.05,b-.048,y+.049,.144);
        if(j===4)break;
        for(let i=0;i<11;i++){
          const x=a+.078+.118*i,key=Math.floor(u)+3*j+Math.floor(i/3);
          if((key+j)%11===0)continue;
          slab(dyes[key%5],x,y+.049,.056,x+.105,y+.365+.021*(key%5),.118);
          slab(chalk,x+.011,y+.212,.117,x+.094,y+.280,.123);
        }
      }
    }
    return {panels,art,slab,wash,casework,clock};
  }
  const north=wall('S',10.14),south=wall('N',25.86);
  for(const [a,b] of [[12.2,25.5],[28.5,41.8],[42.2,53.5],[56.5,65.8]])north.panels(a,b,3.43);
  for(const [a,b] of [[12.2,23.9],[27.7,35.9],[40.1,41.8],[42.2,62.45]])south.panels(a,b,1.10);
  north.art(0,60.9,2.08,4.94,2.13);
  for(const x of [57.55,64.28,13.24,24.42])north.casework(x);
  north.art(1,18.85,2.10,5.32,2.27);
  north.art(2,46.3,2.04,1.78,1.82);
  north.art(3,48.54,2.04,1.78,1.82);
  for(const x of [18.85,33.3,47.42,60.9])north.wash(x,3.52,3.68);
  // The original projection surface sits 8 cm from its support. Leave it
  // clear and give the retractable screen a case, weighted hem and baffles.
  north.slab(frame,31.01,3.275,.028,35.59,3.44,.19);
  north.slab(frame,31.08,1.044,.028,35.52,1.125,.122);
  for(const x of [29.65,36.92,39.28,43.51,51.43]){
    north.slab(petrol,x-.78,.41,.03,x+.78,3.34,.05);
    for(let i=-5;i<=5;i++)north.slab(wood,x+i*.138-.03,.44,.05,x+i*.138+.03,3.33,.111);
  }
  south.art(3,16.55,2.22,1.87,1.76);south.art(2,19.64,2.22,1.87,1.76);
  south.art(0,31.75,2.22,3.71,1.76);south.art(1,58.44,2.22,3.71,1.76);
  south.slab(petrol,48.73,1.29,-.001,54.37,3.11,.043);
  for(const [i,hour] of [6.75,9.75,2.75].entries()){
    const x=53.23-i*1.68;
    south.clock(x,2.36,.622,hour);
    south.art(4+i,x,1.535,1.02,.218);
  }
  for(const x of [18.1,31.75,51.55,58.44])south.wash(x,3.34,3.36);
  const partition=wall('W',41.86);
  for(const [a,b] of [[10.28,16.1],[19.9,25.7]]){
    partition.panels(a,b,3.43,petrol);
    const mid=(a+b)/2;
    for(const offset of [-2.1,-1.92,-1.74,1.74,1.92,2.1]){
      partition.slab(wood,mid+offset-.041,.41,.03,mid+offset+.041,3.34,.112);
    }
    partition.slab(brass,mid-.19,1.47,.025,mid+.19,2.79,.082);
    partition.slab(lamp,mid-.106,1.62,.078,mid+.106,2.64,.149);
    fixtures.push({x:41.21,y:2.13,z:mid,radius:3.93,gain:1.18});
  }
  // Slatted timber rafts and brass-framed opal light bars. Keep suspension
  // hardware and diffuser with the ceiling when taking a cutaway.
  function pendant(x,z,h,width){
    for(let j=-6;j<=6;j++){
      const zz=z+.185*j;
      roof.box(wood,x-width/2,h-.204,zz-.054,x+width/2,h-.012,zz+.054);
    }
    for(const s of [-1,1]){
      const xx=x+s*width*.36;
      roof.box(brass,xx-.039,h-.26,z-1.19,xx+.039,h-.20,z+1.19);
      for(const v of [-.31,.31])roof.beam(frame,[xx,h-.25,z+v],[xx,h-1.02,z+v],.018);
    }
    const a=x-width*.421,b=x+width*.421;
    roof.box(petrol,a,h-1.08,z-.41,b,h-.92,z+.41);
    roof.box(lamp,a+.04,h-1.22,z-.37,b-.04,h-1.075,z+.37);
    for(const y of [h-1.24,h-1.086])for(const side of [-.398,.398])
      roof.box(brass,a,y,z+side-.032,b,y+.035,z+side+.032);
    for(const xx of [a,b])roof.box(brass,xx-.046,h-1.24,z-.44,xx+.046,h-.936,z+.44);
    fixtures.push({x,y:h-1.29,z,radius:5.7,gain:1.36});
  }
  const prop=id=>layout.props.find(p=>p.id===id);
  for(const [id,w] of [['board-table',8.26],['executive-desk',4.62],['executive-lounge',4.31],['west-break-table',3.1]]){
    const [x,,z]=prop(id).position;
    pendant(x,z,id==='west-break-table'?3.8:4.2,w);
  }
  // Leather blotters, meeting pads and water cups, clear of the projector.
  const table=prop('board-table'),[tx,,tz]=table.position,[tw,ty,td]=table.size;
  for(const side of [-1,1])for(const frac of [-.35,-.12,.12,.35]){
    const x=tx+frac*tw,z=tz+side*(td/2-.34);
    body.box(petrol,x-.39,ty+.002,z-.247,x+.39,ty+.011,z+.247);
    body.box(chalk,x-.118,ty+.011,z-.16,x+.118,ty+.022,z+.16);
    body.box(brass,x+.14,ty+.011,z-.067,x+.151,ty+.022,z+.09);
    body.lathe(chalk,x-side*.28,ty+.011,z-side*.145,[[0,.043],[.102,.052],[.102,.043],[.08,.043]],10);
  }
  // Brass and stained wood marquetry in the suite floor. No new surface type.
  const point=(a,r)=>[54+Math.sin(a)*r,.006,18.74-Math.cos(a)*r];
  for(let i=0;i<96;i++){
    const a=i*Math.PI/48,b=(i+1)*Math.PI/48;
    for(const r of [2.55,2.72])body.face(brass,[point(a,r),point(a,r+.038),point(b,r+.038),point(b,r)]);
    body.face(brass,[point(a-.007,2.589),point(a,2.589),point(a,2.71),point(a-.007,2.71)]);
  }
  for(let i=0;i<16;i++){
    const a=i*Math.PI/8,tip=point(a,i%2?1.43:i%4?1.94:2.53);
    for(const side of [-1,1])body.face(side===1?brass:frame,[point(a,0),tip,point(a+side*Math.PI/16,.65)]);
  }
  // Partial-height enamel panels follow the native room breaks. The west
  // corridor's cast-metal clock and card rack remain visible above them.
  const west=wall('E',20.14),copy=wall('W',19.86),hall=wall('N',9.86);
  for(const [a,b] of [[26.15,28.1],[30.7,38.06],[41.7,47.2],[50,53.83]]){
    west.panels(a,b,1.12,petrol);copy.panels(a,b,1.12);
  }
  west.art(3,33.15,2.04,1.85,1.78);west.art(2,46.03,2.01,1.28,1.54);
  west.clock(52.82,2.15,.47,9.75);
  wall('S',38.34).art(0,22.03,2.05,2.85,1.52);
  wall('S',26.14).art(1,29.93,2.04,3.23,1.68);
  for(const [z,side,id] of [[26.14,'S',2],[34.86,'N',3],[35.14,'S',1],[43.86,'N',0],[44.14,'S',3]]){
    const w=wall(side,z);
    w.panels(8.21,19.86,1.12,petrol);
    if(z===35.14)w.clock(13.93,2.19,.62,9.75);
    else w.art(id,13.93,2.19,id<2?3.61:1.63,1.62);
    w.wash(13.93,3.23,1.64);
  }
  for(const [a,b] of [[12.22,25.5],[28.5,53.5],[56.5,73.4],[80.6,81.78]])hall.panels(a,b,1.08,petrol);
  for(const [i,x] of [18.85,35,47,64.32].entries()){
    hall.art(i,x,2.06,i<2?3.47:1.53,1.57);
    hall.wash(x,3.08,1.65);
  }
  for(const end of [wall('E',12.14),wall('W',81.86)]){
    end.panels(4.21,9.79,3.03);
    end.clock(7,1.92,.78,9.75);
    end.wash(7,3.19,1.95);
  }
  for(const z of [29,34,42.55,47.64,52.7]){
    roof.box(wood,20.15,3.531,z-.13,31.85,3.794,z+.13);
    roof.box(brass,20.15,3.501,z-.11,31.85,3.533,z+.11);
    roof.box(lamp,23.56,3.487,z-.065,28.45,3.502,z+.065);
    fixtures.push({x:26,y:3.42,z,radius:4.5,gain:.68});
  }
}

export { nightshiftOffices };
