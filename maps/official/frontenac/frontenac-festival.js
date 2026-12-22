
// Each festival has a seasonal emblem on the pennants, the
// entrance marquee and the bandstands. All metalwork uses the existing
// bronze, iron and lamp batches. No extra lights per bulb.
function frontenacFestivalEmblem(c,autumn){
  c.save();
  if(autumn){
    const leaf=[[-6,184],[-4,111],[-113,134],[-102,101],[-188,31],[-157,16],
      [-171,-56],[-104,-41],[-88,-69],[-50,-16],[-72,-142],[-33,-119],[0,-190]];
    c.beginPath();
    for(const [x,y] of leaf)c.lineTo(x,y);
    for(const [x,y] of leaf.reverse())c.lineTo(-x,y);
    c.closePath();c.fillStyle='#ee8b35';c.fill();
    c.lineWidth=7;c.strokeStyle='#ffd785';c.stroke();
    for(const [x,y] of [[0,-155],[134,-23],[-134,-23]]){
      c.beginPath();c.moveTo(0,89);c.lineTo(x,y);c.stroke();
    }
  }else{
    for(let i=0;i<18;i++){
      c.rotate(Math.PI/9);
      c.beginPath();c.moveTo(0,35);c.quadraticCurveTo(-46,115,0,189);
      c.quadraticCurveTo(46,115,0,35);c.fillStyle=i%2?'#fbd46f':'#f39c33';c.fill();
    }
    for(const [r,color] of [[65,'#ffe8a9'],[54,'#77383a'],[33,'#ba5632']]){
      c.beginPath();c.arc(0,0,r,0,2*Math.PI);c.fillStyle=color;c.fill();
    }
  }
  c.restore();
}
function frontenacFestival(layout,kit){
  const {T,k,draw,lathe,cub,note,copper,frame,lamp}=kit;
  const {beam,polygon,box}=draw,{PI,sin,cos,abs}=Math,up=[0,1,0];
  const {iron,brass,bronze,stoneGreen,lantern,darkStone,snow}=k;
  const season=window.CZFrontenacClimate.season??'winter',snowy=season==='winter',autumn=season==='autumn';
  function ornament(q,r,thickness){
    for(let i=0;i<6;i++){
      const a=PI*i/3;
      const p=(u,v)=>q(r*(cos(a)*u+sin(a)*v),r*(sin(a)*u-cos(a)*v));
      beam(brass,p(0,0),p(1,0),thickness);
      for(const s of [-1,1]){
        if(snowy)beam(brass,p(.53,0),p(.78,.221*s),thickness*.8);
        else{
          beam(brass,p(.23,0),p(.61,.195*s),thickness*.8);
          beam(brass,p(.61,.195*s),p(1,0),thickness*.8);
        }
      }
    }
  }
  function globe(p,r){
    // Five-sided pearl bulbs are small at eye height.
    lathe(lantern,...p,[[.001,-r],[.92*r,-.34*r],[.85*r,.48*r],[.08*r,r]],5);
  }
  function festoon(a,b,sag,pitch=.48){
    const n=Math.ceil(Math.hypot(b[0]-a[0],b[2]-a[2])/pitch);
    const p=t=>a.map((x,i)=>x+(b[i]-x)*t-(i===1?4*sag*t*(1-t):0));
    for(let i=0;i<n;i++){
      beam(iron,p(i/n),p((i+1)/n),.015);
      const [x,y,z]=p((i+.5)/n);
      cub(bronze,x,y-.078,z,.042,.083,.042);
      globe([x,y-.113,z],.046);
      if(!snowy)for(const s of [-1,1])for(let j=0;j<4;j++){
        const root=p((i+(j+.5)/4)/n),a=1.7*i+j*.76;
        const leaf=(v,u)=>[root[0]+.119*v*cos(a)+u*sin(a),root[1]-v*(.104+.067*cos(j+i)),
          root[2]+s*(v*.132*sin(a)-u*cos(a))];
        polygon(autumn?(j%2?k.wine:brass):k.foliage,
          [root,leaf(.41,.054),leaf(1,0),leaf(.41,-.051)],up,1.43+.53*sin(a));
      }
    }
  }
  // Complement the wine-red ballroom hangings with ribbed teal velvet
  // standards, embroidered in gold. A folded hem changes the silhouette.
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=1024;
  const c=canvas.getContext('2d');
  const ink=c.createLinearGradient(0,0,0,1024);
  const colors=snowy?['#103f49','#1c6368','#0c2939']:autumn?['#722032','#982934','#461129']:['#123c73','#206aaa','#111c4c'];
  ink.addColorStop(0,colors[0]);ink.addColorStop(.44,colors[1]);ink.addColorStop(1,colors[2]);
  c.fillStyle=ink;c.fillRect(0,0,512,1024);
  for(let i=0;i<512;i++){
    c.fillStyle='rgba(1,19,25,'+(.13+.081*cos(i*.083)+.042*sin(i*1.714))+')';c.fillRect(i,0,1,1024);
  }
  c.translate(256,385);
  for(const [d,w] of [[232,9],[216,3]]){
    c.strokeStyle='#deac5f';c.lineWidth=w;
    c.beginPath();c.moveTo(-d,-368);c.lineTo(d,-368);c.lineTo(d,437);
    c.lineTo(0,592);c.lineTo(-d,437);c.closePath();c.stroke();
  }
  if(!snowy)frontenacFestivalEmblem(c,autumn);
  else for(let i=0;i<12;i++){
    c.rotate(PI/6);c.strokeStyle=i%2?'#f8d783':'#c88c40';c.lineWidth=i%2?10:4;
    c.beginPath();c.moveTo(0,0);c.lineTo(0,193);
    for(const s of [-1,1])for(const t of [89,134]){
      c.moveTo(0,t);c.lineTo(s*38,t+34);
    }
    c.stroke();
  }
  c.fillStyle='#fbe6ac';c.textAlign='center';c.font='bold 76px Georgia,serif';
  c.fillText('FRIMAS',0,338);
  c.font='bold 39px Georgia,serif';c.fillText('•  1 8 9 7  •',0,414);
  for(const y of [-237,226,365])c.fillRect(-168,y,336,5);
  for(const y of [-292,491]){c.beginPath();c.moveTo(0,y-43);c.lineTo(24,y);c.lineTo(0,y+43);c.lineTo(-24,y);c.fill();}
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  const cloth=new T.MeshStandardMaterial({name:'frimas-etendard',map,roughness:.81,
    side:T.DoubleSide,vertexColors:true,emissive:0xffcf8f,emissiveMap:map,emissiveIntensity:.14});
  function standard(x,y,z,w,h,normal=1){
    const point=(t,v)=>[x+normal*w*(t-.5),y-h*v,z+normal*(.045*sin(6*PI*t+.72*v)+.038*v)];
    for(let j=0;j<18;j++){
      const u=j/18,v=(j+1)/18,tip=t=>1-.14*abs(2*t-1);
      const strip=(a,b,c,d)=>polygon(cloth,[point(u,a),point(v,b),point(v,c),point(u,d)],[0,0,normal],1,
        [[u,1-a],[v,1-b],[v,1-c],[u,1-d]]);
      strip(0,0,.8,.8);strip(.8,.8,tip(v),tip(u));
      beam(brass,point(u,tip(u)),point(v,tip(v)),.028);
    }
    beam(brass,[x-w*.67,y,z],[x+w*.67,y,z],.072);
    for(const s of [-1,1]){
      const X=x+s*w*.46;
      beam(iron,[X,y,z],[X,y+.14,z-normal*.46],.066);
      cub(brass,x+s*w*.67,y-.066,z,.116,.132,.12);
    }
    note('standard-frimas');
  }
  // Street-level hotel salon, closed against the existing masonry. Keep
  // the 2.7 m headroom below its cantilever clear at the nearest spawn.
  function salon(){
    const x=46,z=8.27;
    const q=(u,v,t)=>[x+u,6+v,z+t];
    function block(m,a,b,l,h,d,D){box(m,q(a,l,d),q(b,h,D));}
    block(iron,-1.17,1.17,.025,2.56,.02,.109);
    for(const s of [-1,1]){
      const u=.54*s;
      block(stoneGreen,u-.529,u+.529,.04,2.49,.104,.139);
      block(k.panes,u-.402,u+.402,.76,2.33,.138,.151);
      block(k.wood,u-.424,u+.424,.157,.647,.133,.158);
      for(const v of [.15,.648,.769,1.82,2.33])block(brass,u-.442,u+.442,v,v+.028,.142,.172);
      for(const a of [-.408,.408,0])block(bronze,u+a-.019,u+a+.019,.78,2.35,.143,.17);
      const a=s*.148;
      beam(brass,q(a,1.01,.216),q(a,1.58,.216),.046);
      for(const v of [1.01,1.58])beam(brass,q(a,v,.15),q(a,v,.219),.061);
      block(brass,s*1.117-.04,s*1.117+.04,.03,2.53,.106,.156);
    }
    block(darkStone,-1.17,1.17,0,.067,.012,.236);
    // Curved copper canopy with separately framed translucent-looking
    // panes and a scalloped edge. Only the upper skin catches snowfall.
    const arch=(t,d)=>q(3.42*t,3.09+.65*(1-t*t),d);
    for(let j=0;j<20;j++){
      const a=j/10-1,b=(j+1)/10-1,A=arch(a,1.94),B=arch(b,1.94);
      const skin=[arch(a,.015),arch(b,.015),B,A];
      polygon(j%2?copper:k.panes,skin,up,.9,[[0,0],[1,0],[1,1],[0,1]]);
      layout.rainFaces.push(skin);
      beam(iron,skin[0],A,.069,.106);
      beam(iron,A,B,.14,.22);
      beam(brass,[A[0],A[1]-.089,A[2]+.077],[B[0],B[1]-.089,B[2]+.077],.038);
      if(snowy)beam(snow,[A[0],A[1]+.115,A[2]],[B[0],B[1]+.115,B[2]],.157,.052);
      if(j%2===0)globe([A[0],A[1]-.16,A[2]],.064);
    }
    beam(iron,arch(1,.015),arch(1,1.94),.069,.106);
    for(const s of [-1,1]){
      for(const a of [1.51,3.36]){
        beam(iron,q(s*a,3.93,.02),arch(s*a/3.42,1.89),.041);
        block(bronze,s*a-.127,s*a+.127,3.78,3.99,.008,.289);
      }
      standard(x+s*5.57,12.48,8.75,1.05,3.89);
    }
    ornament((u,v)=>q(u,3.69+v,2.064),.445,.036);
    note('salon');
  }
  salon();
  // Laced ironwork and droplet lights under both kiosks. The filigree
  // stays within the original frieze, clear of the space between columns.
  for(const [x,y,z,r] of layout.kiosks){
    const p=(i,R,h)=>[x+R*sin((i+.5)*PI/4),y+h,z+R*cos((i+.5)*PI/4)];
    for(let i=0;i<8;i++){
      const a=p(i,r+.32,3.38),b=p(i+1,r+.32,3.38);
      festoon(a,b,.24,.39);
      const {q,len}=frame(a,b);
      ornament((u,v)=>q(len*.5+u,.056+v,.066),.215,.018);
      for(const s of [-1,1]){
        beam(brass,q(len*.5+s*.21,.059,.033),q(len*.5+s*(len*.5-.05),.059,.033),.026);
        const t=s<0?0:len;
        beam(bronze,q(t,-.043,.045),q(t,.38,.045),.061);
      }
      const u=p(i,r,0);
      lathe(bronze,...u,[[.17,.81],[.115,.914],[.088,1.02],[.084,1.14]],8);
    }
    note('festive-kiosk');
  }
  // Swags follow the real line of lampposts. Never span a stair opening.
  for(const w of layout.walls){
    const {len,q,slab}=frame(w.a,w.b);
    if(w.kind==='rampart'&&len>2){
      const n=Math.round(len/3.4),d=w.depth*.5;
      slab(darkStone,.01,len-.01,.93,1.11,-d-.026,d+.026);
      slab(copper,.01,len-.01,1.086,1.132,-d-.047,d+.047);
      for(let j=0;j<n;j++){
        const u=len*(j+.5)/n;
        slab(darkStone,u-.874,u+.874,1.727,1.82,-d-.034,d+.034);
        // Space the pools of light between the two approaches to A.
        if(j%3===1){
          const [x,y,z]=q(u);
          lathe(iron,x,y+1.81,z,[[.215,0],[.218,.148],[.126,.214],[.11,.35],[.183,.43]],10);
          lamp([x,y+2.47,z]);
        }
      }
    }
    if(w.kind==='balcony'&&len>=10.6){
      const n=Math.ceil(len/10.6);
      for(let j=1;j<n;j++)festoon(q((j-.5)*len/n,3.10),q((j+.5)*len/n,3.10),.45);
    }
    if(w.kind==='stair'){
      const d=w.depth*.5;
      slab(stoneGreen,0,len,.875,.986,-d-.021,d+.021);
      slab(brass,0,len,.968,.994,-d-.035,d+.035);
      for(let t=.42;t<len-.21;t+=2.4)slab(darkStone,t-.047,t+.047,.353,.882,-d-.019,d+.019);
    }
  }
  for(const x of [43.72,52.28])standard(x,9.84,42.68,.94,1.85);
  for(const x of [33.16,38.84,56.99,64.98])standard(x,15.94,42.62,.89,3.97);
  for(const x of [32.32,36.13])standard(x,9.77,16.53,1.06,2.71);
  standard(23.23,10.36,40.74,.85,1.39);
  // Connect the lights to solid supports instead of free ends.
  festoon([37.8,11.53,16.12],[53.95,11.53,16.12],1.29);
  festoon([42.21,11.53,36.84],[53.79,11.53,36.84],1.29);
}

// Illustrated festival notices along the two formerly blank stretches of
// shelter wall. A single print sheet serves both sides of the stair ascent.
function frontenacLanding(layout,kit){
  const {T,draw,k,cub,note,copper,lamp}=kit,{polygon,beam}=draw;
  const {PI,cos,sin}=Math,front=[0,0,1];
  const season=window.CZFrontenacClimate.season??'winter',snowy=season==='winter',autumn=season==='autumn';
  const c=document.createElement('canvas');c.width=1536;c.height=1024;
  const ctx=c.getContext('2d');
  const ivory='#ffe4ab',ink='#102938',green='#1b5158',red='#9c3431';
  const path=(color,...points)=>{
    ctx.fillStyle=color;ctx.beginPath();
    for(const [x,y] of points)ctx.lineTo(x,y);
    ctx.closePath();ctx.fill();
  };
  function disc(x,y,r,tint){
    ctx.beginPath();ctx.arc(x,y,r,0,2*PI);ctx.fillStyle=tint;ctx.fill();
  }
  function type(text,y,size,color){
    ctx.fillStyle=color;ctx.font='bold '+size+'px Georgia,serif';
    ctx.textAlign='center';ctx.fillText(text,256,y,412);
  }
  for(let j=0;j<3;j++){
    ctx.save();ctx.translate(j*512,0);
    ctx.fillStyle=[red,ink,green][j];ctx.fillRect(0,0,512,1024);
    ctx.strokeStyle=ivory;
    for(const i of [14,25]){ctx.lineWidth=i===14?5:2;ctx.strokeRect(i,i,512-2*i,1024-2*i);}
    type(['LES NUITS','AU FORT','LE BAL'][j],118,66,ivory);
    type(['DU  G R E L O T','G I V R E',snowy?'DES  F L O C O N S':autumn?'DES  ÉRABLES':'DES  FLEURS'][j],178,42,ivory);
    ctx.fillStyle=ivory;ctx.fillRect(49,211,414,591);
    ctx.fillStyle=(snowy?['#69a5ad','#b14b38','#386588']:autumn?['#b14b38','#bf6b25','#963137']:['#5281ae','#18998e','#205b7c'])[j];
    ctx.fillRect(56,218,400,577);
    ctx.save();ctx.beginPath();ctx.rect(56,218,400,577);ctx.clip();
    disc(315,418,156,ivory);
    if(snowy)for(let i=0;i<180;i++)disc(60+396*sin(i*31)**2,214+(i*439)%540,1.6+2*cos(i*7)**2,ivory);
    path('#6c9a9c',[45,759],[45,512],[123,377],[256,567],[358,441],[480,555],[480,789]);
    if(snowy)path(ivory,[65,477],[123,377],[186,470],[121,422]);
    path(green,[0,587],[142,516],[230,592],[512,463],[512,820],[0,820]);
    if(j===2){
      if(!snowy){
        ctx.save();ctx.translate(256,440);frontenacFestivalEmblem(ctx,autumn);ctx.restore();
      }else for(let i=0;i<6;i++){
        ctx.save();ctx.translate(258,450);ctx.rotate(i*PI/3);
        path(ink,[-13,0],[-13,-65],[-67,-117],[-52,-132],[-13,-95],[0,-192],[13,-95],[52,-132],[67,-117],[13,-65],[13,0]);
        ctx.restore();
      }
    }else{
      for(const [x,h,w] of [[135,472,76],[366,437,76],[253,364,114]]){
        ctx.fillStyle=ink;ctx.fillRect(x-w*.5,h,w,660-h);
        if(!j)path(ink,[x-w*.63,h+6],[x,h-114],[x+w*.63,h+6]);
        else for(let a=0;a<3;a++)ctx.fillRect(x-w*.5+w*.39*a,h-19,w*.22,27);
        ctx.fillStyle=ivory;
        for(let a=0;a<2;a++)for(let b=h+21;b<620;b+=34)ctx.fillRect(x+(a-.5)*w*.38-5,b,10,19);
      }
    }
    path(snowy?'#e7d6ac':autumn?'#d07b30':'#75a04d',[0,680],[379,614],[512,664],[512,889],[0,889]);
    path('#729899',[0,831],[388,653],[472,639],[512,889]);
    for(const [x,y,h] of [[78,767,287],[152,812,173],[420,798,225],[349,797,98]]){
      for(let a=0;a<4;a++)path(ink,[x,y-h*(1-.166*a)],[x+h*(.17+a*.024),y-h*(.53-.18*a)],[x-h*(.17+a*.024),y-h*(.53-.18*a)]);
    }
    ctx.restore();
    type(['EN MUSIQUE','LA CRYPTE','SALLE DE BAL'][j],895,53,ivory);
    type(['DÈS  19  H','VISITE LIBRE','À  20  H'][j],968,38,ivory);
    ctx.restore();
  }
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  const paper=new T.MeshStandardMaterial({map,emissiveMap:map,emissive:0xffdc97,emissiveIntensity:.32,
    name:'frimas-affiches',roughness:.74});
  for(const [x,y,z,i] of [[40.62,-1.5,78.32,0],[42.54,-1.5,78.32,1],[44.46,-1.5,78.32,2],
    [57.92,-1.5,78.32,1],[51.87,5.5,42.32,2]]){
    const u=(i+.005)/3,U=(i+.995)/3;
    cub(k.iron,x,y+.58,z+.034,1.33,2.46,.102);
    cub(k.brass,x,y+.633,z+.089,1.217,2.35,.034);
    polygon(paper,[[x-.556,y+.698,z+.11],[x+.556,y+.698,z+.11],[x+.556,y+2.93,z+.11],[x-.556,y+2.93,z+.11]],front,1,[[u,0],[U,0],[U,1],[u,1]]);
    cub(copper,x,y+3.01,z+.078,1.42,.105,.214);
    if(snowy)cub(k.snow,x,y+3.115,z+.09,1.41,.042,.206);
    note('affiche');
  }
  for(const [l,r] of [[38,46.52],[51.48,61]]){
    const x=(l+r)/2;
    for(const a of [l+.53,r-.55]){
      for(let i=0;i<9;i++){
        const w=i%2?.73:.842;
        cub(k.darkStone,a,-1.15+i*.381,78.374,w,.371,.125,1.18+.29*sin(i*11)**2);
      }
      for(const h of [-1.16,2.19]){
        cub(k.ochreStone,a,h,78.38,.94,.14,.21);
        cub(k.marble,a,h+.12,78.39,.985,.076,.244);
      }
      beam(k.iron,[a,1.5,78.4],[a,1.5,78.71],.064);
      lamp([a,1.24,78.7]);
    }
    cub(k.stoneGreen,x,1.95,78.33,r-l,.172,.14);
    cub(k.brass,x,1.97,78.402,r-l,.027,.024);
    cub(k.darkStone,x,2.42,78.35,r-l,.295,.34);
    if(snowy)cub(k.snow,x,2.71,78.35,r-l,.092,.35);
    for(let u=l+1;u<r-1;u+=.39)cub(k.marble,u,2.29,78.394,.155,.175,.187);
  }
}

export { frontenacFestival, frontenacLanding };
