
// Street-facing relief. All coordinates come from the rendered openings,
// walkable slabs and roof lines. No geometry is sent to the physics solver.
function createNocturneOrnaments(G,layout,k,{draw,roofs,cuboid,lamps}) {
  const T=G.THREE,{polygon,beam}=draw;
  let seed=21977;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const stats={flowerBoxes:0,portals:0,stalls:0,lanterns:0,bulbs:0,skirts:0};
  const pi=Math.PI;
  // A wash of mineral deposits follows the local contact line even where the
  // street runs uphill. Use one mipmapped stamp, clipped to each solid face.
  const n=256, stain=new Uint8Array(n*n*4);
  for(let x=0;x<n;x++)for(let y=0;y<n;y++){
    const u=x*2*pi/n,v=y/n,pore=random();
    const h=.46+.19*Math.cos(u*3)+.13*Math.sin(u*11)+.075*Math.sin(u*32);
    stain.set([65,46,29,Math.max(0,1-v)**2*(41+58*pore+63*(v<h*pore))],4*(x+y*n));
  }
  const map=new T.DataTexture(stain,n,n,T.RGBAFormat);
  map.wrapS=T.RepeatWrapping;map.generateMipmaps=true;
  map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;
  map.colorSpace=T.SRGBColorSpace;map.needsUpdate=true;
  const wash=new T.MeshBasicMaterial({name:'nocturne-waterline',map,transparent:true,
    opacity:.75,depthWrite:false,side:T.FrontSide});
  function skirt(p,lo,hi,y0,y1,normal,top){
    const h=Math.min(.53,top-Math.max(y0,y1)-.35);
    if(h<.075||hi-lo<.08)return;
    const point=(u,y,v)=>p(u,y+.35+v,.006);
    polygon(wash,[point(lo,y0,0),point(hi,y1,0),point(hi,y1,h),point(lo,y0,h)],normal,1,
      [[lo/2.7,0],[hi/2.7,0],[hi/2.7,1],[lo/2.7,1]]);
    stats.skirts++;
  }
  function lantern(x,h,z,base){
    stats.lanterns++;
    for(const [dy,w,t] of [[-.025,.31,.04],[.087,.39,.024],[.47,.41,.028],[.755,.092,.112]])
      cuboid(k.brass,x,h+dy,z,w,t,w);
    if(base===null)return;
    for(const [y,w] of [[base+.24,.23],[base+.78,.22],[h-.18,.17],[h-.10,.21]])
      cuboid(k.brass,x,y,z,w,.056,w);
    for(const s of [-1,1]){
      beam(k.iron,[x+s*.15,h-.015,z],[x+s*.05,h-.40,z],.035);
      beam(k.iron,[x,h-.015,z+s*.15],[x,h-.40,z+s*.05],.035);
    }
  }

  // Splayed double chamfers outline the portal on both approaches. Keeping
  // every vertex outside the inner ellipse preserves all the original gaps.
  function arch({axis,position:[x,y,z],width,height,depth,rise,ring,id}){
    const across=axis==='z',r=width/2,spring=height-rise;
    const at=(u,h,d)=>across?[x+u,y+h,z+d]:[x+d,y+h,z+u];
    const block=(mat,u,h,d,w,a,b)=>cuboid(mat,...at(u,h,d),across?w:b,a,across?b:w);
    const steps=Math.max(9,Math.ceil(width*2.4))|1;
    const cellar=id.startsWith('wine-')||id.startsWith('cellar-vault');
    const main=id.startsWith('manor-arcade');
    for(const side of [-1,1]){
      const point=(t,e,d)=>at((r+e)*Math.cos(t),spring+(rise+e)*Math.sin(t),side*(depth/2+d));
      const normal=across?[0,0,side]:[side,0,0];
      for(let j=0;j<steps;j++){
        const a=pi*j/steps,b=pi*(j+1)/steps,mid=(a+b)/2,center=j===(steps-1)/2;
        const band=(mat,lo,hi,d1,d2,tone=1)=>polygon(mat,[point(a,lo,d1),point(b,lo,d1),
          point(b,hi,d2),point(a,hi,d2)],normal,tone);
        band(k.marble,0,.038,.001,.061);
        band(k.enamel,.038,ring-.035,.061,.061,j%2?.85:1.16);
        band(k.brass,ring-.056,ring-.035,.065,.065);
        band(k.marble,ring-.035,ring+.016,.061,.005);
        const motif=(angle,e)=>point(angle,e,.068);
        const h=ring*.22,t=.061/Math.hypot(r*Math.sin(mid),rise*Math.cos(mid));
        polygon(center?k.brass:k.marble,[motif(mid-t,ring*.5),motif(mid,ring*.5+h),
          motif(mid+t,ring*.5),motif(mid,ring*.5-h)],normal);
      }
      for(const s of [-1,1]){
        const u=s*(r+ring*.5);
        for(const [h,w,a,mat] of [[.34,ring+.04,.058,k.marble],[spring-.22,ring+.04,.074,k.enamel],
           [spring-.151,ring+.063,.035,k.brass],[spring-.055,ring+.088,.073,k.marble]])
          block(mat,u,h,side*(depth/2+.081),w,a,.063);
        if(!cellar)for(let i=0;i<5;i++)
          block(k.marble,u,.40+i*(spring-.62)/5,side*(depth/2+.036),ring-.015,(spring-.62)/5-.014,.052);
      }
      if(!main&&!cellar) {
        const cap=side*(depth/2+.06);
        block(k.marble,0,height+.66,cap,width+.84,.17,.20);
        block(k.tileEdge,0,height+.83,cap,width+.96,.095,.27);
        block(k.enamel,0,height+.31,cap,.69,.36,.07);
        block(k.brass,0,height+.37,cap+side*.04,.30,.24,.034);
      }
    }
    stats.portals++;
  }

  // Closed windows alone receive the lattice, flower boxes and raised trim.
  function windowDetail({s,y,sign,axis,plane,lit,xyz,frame}){
    const normal=axis==='x'?[0,0,sign]:[sign,0,0];
    frame(k.marble,s,y+1.63,1.57,.065,.093,.32);
    frame(k.shadow,s,y+1.48,1.21,.046,.126,.105);
    for(const side of [-1,1]){
      frame(k.wood,s+side*.498,y+.045,.057,1.4,.169,.062);
      frame(k.brass,s+side*.66,y+.11,.048,.094,.221,.03);
      frame(k.brass,s+side*.66,y+1.396,.048,.094,.221,.03);
      if(lit){
        const fold=(u,h)=>xyz(s+side*u,y+h,.167);
        polygon(k.wine,[fold(.47,.09),fold(.29,.09),fold(.4,.68),fold(.21,1.39),fold(.47,1.39)],normal);
      }
    }
    frame(k.wood,s,y+1.085,.99,.032,.172,.047);
    if(y<2.35 || random()>.68)return;
    stats.flowerBoxes++;
    const paint=stats.flowerBoxes%3?k.tileEdge:k.enamel;
    frame(paint,s,y-.163,1.14,.202,.31,.269);
    frame(k.shadow,s,y+.032,1.09,.019,.31,.244);
    frame(paint,s,y-.025,1.23,.074,.31,.312);
    for(const side of [-1,1]){
      frame(k.iron,s+side*.43,y-.22,.053,.215,.45,.033);
      frame(k.iron,s+side*.43,y-.22,.053,.055,.25,.43);
      beam(k.iron,xyz(s+side*.43,y-.435,.016),xyz(s+side*.43,y-.202,.39),.039);
    }
    for(let j=0;j<17;j++){
      const u=s+(random()-.5)*1.05,h=y+.044,d=.27+random()*.14;
      const length=.12+.2*random(),dx=(random()-.5)*.37,drop=j%5===1;
      const tip=xyz(u+dx,h+(drop?-1:1)*length,drop?.57:d+.087);
      const base=xyz(u,h,d),mid=xyz(u+dx*.6,h+length*.49,d+.15);
      for(const side of [-1,1]){
        const wing=xyz(u+dx*.55+side*.068,h+(drop?-.13:length*.71),d+.18);
        polygon(j%3?k.leaf:k.foliage,[base,wing,tip,mid],normal,.57+random()*.72);
      }
      if(!drop&&j%3===0){
        const a=u+dx,b=h+length;
        for(let i=0;i<5;i++){
          const p=t=>xyz(a+.085*Math.cos(t),b+.065*Math.sin(t),d+.123);
          polygon(i%3?k.bloom:k.wine,[tip,p(i*2*pi/5),p((i+1)*2*pi/5)],normal);
        }
      }
    }
  }
  // Quoins, gutters, corbels and recessed gable vents use the roof's local
  // frame. The reveal on the party wall is intentionally hidden.
  function facade(b){
    const along=b.axis==='x',u0=along?b.x0:b.z0,u1=along?b.x1:b.z1;
    const v0=along?b.z0:b.x0,v1=along?b.z1:b.x1;
    const point=(u,h,v)=>along?[u,h,v]:[v,h,u];
    const e=b.eave,mid=(v0+v1)/2,thickness=b.house.furnishing?.17:.21;
    const bar=(m,u,h,v,w,a,d,t=1)=>cuboid(m,...point(u,h,v),along?w:d,a,along?d:w,t);
    const hidden=(p)=>layout.buildings.some(other=>other!==b&&p[0]>other.x0-.16&&p[0]<other.x1+.16&&
      p[2]>other.z0-.16&&p[2]<other.z1+.16&&p[1]<other.eave);
    for(const side of [-1,1]){
      const v=side<0?v0:v1,lip=v+side*.376;
      bar(k.marble,(u0+u1)/2,e-.14,v+side*.235,u1-u0+.5,.111,.14,.82);
      bar(k.enamel,(u0+u1)/2,e-.027,lip,u1-u0+.68,.105,.142);
      for(let u=u0+.27;u<u1;u+=1.28){
        bar(k.wood,u,e-.29,v+side*.271,.152,.17,.18);
        bar(k.brass,u,e-.057,lip,.056,.147,.159);
      }
      for(const end of [-1,1]){
        const u=end<0?u0:u1;
        if(hidden(point(u+end*.27,b.base+2,v+side*.27)))continue;
        const start=b.base+.358,rows=Math.max(1,Math.ceil((e-start)/.46)),h=(e-start)/rows;
        for(let j=0;j<rows;j++){
          const w=j%2?.455:.286,d=j%2?.287:.454;
          bar(k.marble,u+end*(thickness+.066-w*.5),start+j*h,v+side*(thickness+.064-d*.5),w,h-.017,d,.76+.19*random());
        }
        if(end===side){
          const x=u-end*.438,z=v+side*(thickness+.092);
          bar(k.enamel,x,b.base+.08,z,.109,e-b.base-.08,.12);
          beam(k.enamel,point(x,e-.3,z),point(x,e-.027,lip),.118);
          for(let y=b.base+.22;y<e-.1;y+=2.06)bar(k.brass,x,y,z,.153,.051,.184);
        }
      }
      const edge=side<0?u0:u1;
      if(hidden(point(edge+side*.32,e+.35,mid)))continue;
      for(const v of [v0-.42,v1+.42])beam(k.wood,point(edge+side*.21,e+.05,v),point(edge+side*.21,b.ridge-.035,mid),.18,.20);
      bar(k.wood,edge+side*.18,e-.07,mid,.23,.18,v1-v0+.48);
      const g=point(edge+side*.06,e+.52,mid);
      bar(k.enamel,edge+side*.062,g[1],mid,.157,.83,1.04);
      for(let j=0;j<6;j++)bar(k.shutter,edge+side*.16,g[1]+.055+.123*j,mid,.08,.063,.86);
      for(const i of [-1,1])bar(k.marble,edge+side*.092,g[1]+(i>0?.83:-.09),mid,.23,.095,1.23);
    }
  }

  // Dormers grow out of the two actual slopes. The clock is the focal point
  // from the bridge, framed by the estate's two lines of roof windows.
  function estate(){
    const bar=(mat,x,y,z,w,h,d)=>roofs.box(mat,[x-w/2,y,z-d/2],[x+w/2,y+h,z+d/2]);
    for(const side of [-1,1]){
      const plane=23+side*7.95;
      for(const dx of [-14.1,-8.1,0,8.1,14.1]){
        const main=dx===0,x=50+dx,w=main?2.52:1.33,y=10.05,h=main?3.93:1.95;
        const p=(u,v,d)=>[x+u,y+v,plane+side*d];
        bar(k.limestone,x,y,plane-side*2.52,2*w,h,5.04);
        const apex=h+(main?1.77:1.01);
        const face=[p(-w,h,0),p(w,h,0),p(0,apex,0)];
        roofs.polygon(k.marble,face,[0,0,side]);
        roofs.polygon(k.limestone,face.map(([a,b,c])=>[a,b,c-side*5.04]),[0,0,-side]);
        for(const end of [-1,1]){
          const l=end*(w+.26);
          roofs.polygon(k.terracotta,[p(l,h-.06,.24),p(0,apex+.1,.24),p(0,apex+.1,-5.1),p(l,h-.06,-5.1)],[0,1,0]);
          roofs.beam(k.enamel,p(l,h-.06,.225),p(0,apex+.1,.225),.20,.16);
          roofs.beam(k.brass,p(l,h-.06,.34),p(0,apex+.1,.34),.053);
          bar(k.marble,...p(end*(w-.11),0,.06),.20,h,.19);
        }
        bar(k.enamel,...p(0,h-.09,.114),w*2+.32,.14,.3);
        bar(k.brass,...p(0,h+.075,.159),w*2,.041,.17);
        if(!main){
          bar(k.shadow,...p(0,.14,.063),1.58,h-.37,.104);
          for(const i of [-1,1])for(const j of [0,1])
            bar((dx>0)===(side>0)?k.windowLit:k.glass,...p(.35*i,.24+.72*j,.13),.635,.64,.076);
          bar(k.marble,...p(0,.058,.14),1.95,.17,.39);
          continue;
        }
        const c=(a,r,d)=>p(r*Math.sin(a),2.03+r*Math.cos(a),d);
        for(const [mat,r,d] of [[k.marble,1.79,.042],[k.enamel,1.64,.057],[k.brass,1.51,.072],[k.lantern,1.395,.09]]){
          roofs.polygon(mat,Array.from({length:64},(_,i)=>c(i*pi/32,r,d)),[0,0,side]);
        }
        for(let i=0;i<60;i++){
          const a=i*pi/30;
          roofs.beam(k.iron,c(a,i%5?1.25:1.08,.118),c(a,1.35,.118),i%5?.032:.095,.049);
        }
        roofs.beam(k.iron,c(-side*1.02,.95,.162),c(-side*1.02,-.18,.162),.114);
        roofs.beam(k.iron,c(side*.86,1.18,.167),c(side*.86,-.27,.167),.085);
        bar(k.brass,...p(0,1.908,.191),.25,.25,.09);
        bar(k.brass,...p(0,apex,.08),.093,.82,.11);
        bar(k.enamel,...p(0,apex+.59,.08),.235,.22,.235);
      }
      // The heraldic panels only hang below the balcony walking surface.
      for(const x of [39,45.4,54.6,61]){
        if(side<0)continue;
        const z=35.119;
        const bottom=4.09,top=6.19;
        const p=(u,y,d)=>[x+u,y,z+side*d];
        const normal=[0,0,side];
        const lo=.30;
        beam(k.brass,p(-lo-.14,top,.016),p(lo+.14,top,.016),.064);
        polygon(k.wine,[p(-lo,top,0),p(lo,top,0),p(lo,bottom+.31,0),p(0,bottom,0),p(-lo,bottom+.31,0)],normal);
        for(const s of [-1,1]){
          beam(k.brass,p(s*(lo-.027),top,.014),p(s*(lo-.027),bottom+.31,.014),.028);
          beam(k.brass,p(s*(lo-.027),bottom+.31,.014),p(0,bottom+.04,.014),.028);
        }
        for(let i=0;i<4;i++)for(let j=0;j<=i;j++){
          const u=(j-i*.5)*.107,v=top-1.34+i*.11;
          polygon(k.brass,[p(u-.054,v,.016),p(u,v+.06,.016),p(u+.054,v,.016),p(u,v-.06,.016)],normal);
        }
        beam(k.brass,p(0,top-.93,.017),p(.094,top-.71,.017),.04);
      }
    }
    // Half-open oak doors, at the old hinge centres.
    for(const s of [-1,1]){
      for(const t of [-1,1]){
        const x=50+s*1.96+t*.085;
        for(let i=0;i<5;i++)cuboid(k.wood,x,3.031,30.87+i*.29,.03,2.84,.274,.74+.22*random());
        for(const h of [3.35,4.29,5.30]){
          const a=x+t*.031;
          cuboid(k.iron,a,h,31.46,.058,.118,1.42);
          for(const z of [30.89,31.42,32.04])cuboid(k.brass,a+t*.046,h+.024,z,.046,.065,.065);
        }
      }
    }
  }
  function garland(a,b,sag,spacing=1.17){
    const n=Math.round(Math.hypot(b[2]-a[2],b[0]-a[0])/spacing);
    const point=t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t-4*t*(1-t)*sag,a[2]+(b[2]-a[2])*t];
    for(const p of [a,b])cuboid(k.brass,p[0],p[1]-.11,p[2],.177,.217,.177);
    for(let i=1;i<=n;i++){
      const [x,y,z]=point(i/n);
      beam(k.iron,point((i-1)/n),[x,y,z],.024);
      if(i===n)continue;
      cuboid(k.iron,x,y-.114,z,.063,.126,.063);
      const r=i%4?.069:.10,h=1.97*r;
      const loop=(j,scale,dy)=>[x+scale*r*Math.sin(j*pi/3),y-.1-h*dy,z+scale*r*Math.cos(j*pi/3)];
      for(let j=0;j<6;j++){
        const normal=[Math.sin((j+.5)*pi/3),0,Math.cos((j+.5)*pi/3)];
        polygon(k.goldLight,[loop(j,.44,0),loop(j+1,.44,0),loop(j+1,1,.59),loop(j,1,.59)],normal);
        polygon(k.goldLight,[loop(j,1,.59),loop(j+1,1,.59),loop(j,0,1)],[0,-1,0]);
      }
      stats.bulbs++;
    }
  }
  // Two engraved bands, coping and individual joints give the river bridge
  // and the long perimeter walls a readable top and underside.
  function embankments(){
    for(const b of layout.boxes){
      if(!b.id.startsWith('perimeter-')||!b.wall)continue;
      const {min,max}=b,along=b.id.startsWith('perimeter-z-'),a=along?0:2,d=2-a;
      const y=max[1],width=max[a]-min[a],mid=(max[d]+min[d])/2;
      if(width<.55)continue;
      const steps=Math.ceil(width/1.23),span=width/steps;
      const bar=(mat,u,v,w,h,t,shade=1)=>cuboid(mat,along?u:mid,v,along?mid:u,along?w:t,h,along?t:w,shade);
      bar(k.marble,(min[a]+max[a])/2,y-.154,width,.046,.383,.71);
      for(let i=0;i<steps;i++)bar(k.marble,min[a]+(i+.5)*span,y-.11,span-.014,.129,.435,.79+.19*random());
      if(!along&&(min[a]===72&&max[a]===82)){
        bar(k.enamel,77,y-.29,width,.135,.34);
        bar(k.brass,77,y-.278,width,.021,.353);
        for(let i=0;i<25;i++)for(const sign of [-1,1]){
          const p=(u,h)=>[mid+sign*.178,y-.214+h,72.2+i*.4+u];
          polygon(k.marble,[p(-.077,0),p(0,.05),p(.077,0),p(0,-.05)],[sign,0,0]);
        }
      }
    }
    for(const x of [46.85,53.15])for(let j=0;j<16;j++)
      cuboid(k.marble,x,.001,72.313+j*.625,.48,.009,.614,.6+random()*.23);
  }

  const fruit=new T.Mesh(new T.IcosahedronGeometry(1,0),k.lemon);
  function stall({position:[x,y,z],size:[w,h,d]}){
    const shade=stats.stalls++%2?k.enamel:k.wine,cols=13;
    const plank=w/cols;
    cuboid(k.wood,x,y+h-.179,z,w-.025,.17,d-.025,.7);
    cuboid(k.wood,x,y+.89,z,w,.055,d);
    for(const sign of [-1,1]){
      cuboid(shade,x+sign*(w-.048)/2,y+.07,z,.046,.805,d-.12);
      cuboid(k.brass,x+sign*(w-.048)/2,y+.80,z,.054,.048,d-.09);
      for(let i=-2;i<=2;i++)cuboid(k.wood,x+sign*(w/2+.004),y+.12,z+i*.316,.041,.628,.294,.67+.15*random());
    }
    // Low slatted trays and hand-stacked fruit. Set each row down on its
    // own shelf, keeping the counter-to-canopy sight line.
    for(let row=0;row<4;row++){
      const cx=x+(row-1.5)*.71,mat=[k.tomato,k.leaf,k.lemon,k.wine][(row+stats.stalls)%4];
      cuboid(k.wood,cx,y+.945,z,.675,.033,1.19,.62);
      for(const sign of [-1,1]){
        cuboid(k.wood,cx+sign*.316,y+.966,z,.038,.102,1.19);
        cuboid(k.wood,cx,y+.966,z+sign*.58,.66,.102,.038);
        cuboid(k.brass,cx,y+.994,z+sign*.607,.13,.047,.016);
      }
      for(let i=0;i<4;i++)for(let j=0;j<8;j++){
        const r=.064+random()*.012;
        fruit.position.set(cx+(i-1.5)*.139,y+.976+r,z+(j-3.5)*.136);
        fruit.scale.set(r,r*.96,r);fruit.rotation.set(i*1.1,j+random(),random());
        fruit.material=mat;draw.model(fruit);
      }
    }
    for(const s of [-1,1]){
      const v=z+s*d*.5;
      for(const offset of [-1,0,1]){
        const u=x+offset*1.06;
        cuboid(k.wood,u,y+.187,v+s*.015,.96,.554,.04,.78);
        for(const side of [-1,1]){
          cuboid(shade,u+side*.471,y+.163,v+s*.04,.052,.59,.048);
          cuboid(k.brass,u,y+.432+side*.282,v+s*.039,.967,.025,.035);
        }
        const p=(dx,dy,depth)=>[u+dx,y+.449+dy,v+s*depth];
        for(const [mat,a,b,t] of [[k.brass,.153,.154,.048],[shade,.086,.092,.057]])
          polygon(mat,[p(-a,0,t),p(0,b,t),p(a,0,t),p(0,-b,t)],[0,0,s]);
      }
      for(const offset of [-1,1]){
        const edge=x+offset*(w/2-.12);
        cuboid(k.wood,edge,y+.06,v-s*.115,.125,h-.16,.125);
        for(const height of [.08,.86,2.20])cuboid(k.brass,edge,y+height,v-s*.115,.15,.066,.158);
      }
      for(let j=0;j<cols;j++){
        const u=x+(j+.5)*plank-w/2;
        const p=(a,b)=>[u+plank*a,y+h+b,v+s*.012];
        polygon(j%2?shade:k.marble,[p(-.5,0),p(.5,0),p(.5,-.14),p(.25,-.185),p(-.25,-.185),p(-.5,-.14)],[0,0,s]);
        cuboid(k.wood,u,y+.062,v-s*.026,plank-.012,.812,.043,.73+.27*random());
      }
      for(const height of [.048,.805])cuboid(shade,x,y+height,v-s*.017,w,.105,.048);
      cuboid(k.marble,x,y+.91,v-s*.046,w,.036,.106);
      // Brass pendant lights stay in the shadow of the original counter.
      const xx=x+s*(w*.5-.38),zz=z+s*.58;
      cuboid(k.iron,xx,y+2.19,zz,.028,.18,.028);
      cuboid(k.brass,xx,y+2.135,zz,.255,.07,.255);
      cuboid(k.goldLight,xx,y+1.963,zz,.16,.172,.16);
      cuboid(k.brass,xx,y+1.92,zz,.19,.047,.19);
      lamps.push([xx,y+1.99,zz,.47]);
    }
    for(let i=0;i<cols;i++){
      const u=x-w*.5+i*plank;
      const p=(a,b)=>[u+a*plank,y+h+.008+.031*Math.sin(pi*a),z+d*b];
      for(let j=0;j<3;j++)
        polygon(i%2?shade:k.marble,[p(j/3,-.5),p((j+1)/3,-.5),p((j+1)/3,.5),p(j/3,.5)],[0,1,0]);
    }
  }

  function fountain(){
    const n=72;
    const point=(i,r,y)=>[50+Math.cos(i*2*pi/n)*r,y,56+Math.sin(i*2*pi/n)*r];
    for(let i=0;i<n;i++){
      const band=(mat,r,y,r2,y2,shade=1)=>{
        const angle=(i+.5)*2*pi/n;
        polygon(mat,[point(i,r,y),point(i+1,r,y),point(i+1,r2,y2),point(i,r2,y2)],
          [Math.cos(angle)*(y2-y),r-r2,Math.sin(angle)*(y2-y)],shade);
      };
      band(k.darkStone,1.86,.014,2.12,.014);
      band(k.brass,2.12,.014,2.16,.014);
      band(k.limestone,2.16,.014,2.22,.014,.83);
      band(i%2?k.enamel:k.limestone,2.22,.014,2.48,.014,.62+random()*.36);
      band(k.darkStone,2.48,.014,2.60,.014,.83+.15*random());
      band(k.brass,2.60,.014,2.63,.014);
      band(k.brass,1.901,.125,1.901,.163);
      band(k.enamel,1.902,.163,1.902,.475);
      band(k.brass,1.901,.475,1.901,.519);
      const angle=(i+.5)*pi/36;
      const diamond=(u,v)=>point(i+.5+u,1.905,.32+v);
      polygon(k.marble,[diamond(-.48,0),diamond(0,.123),diamond(.48,0),diamond(0,-.123)],
        [Math.cos(angle),0,Math.sin(angle)]);
    }
    for(let i=0;i<6;i++){
      const [x,,z]=point(i*12+3,.497,1.29);
      cuboid(k.brass,x,1.25,z,.14,.07,.14);
      cuboid(k.lantern,x,1.32,z,.076,.046,.076);
    }
    lamps.push([50,1.42,56,.74]);
  }

  // Wall-trained vines follow a wire on the opaque part of each elevation.
  // Keep the rootstock against the masonry and the tendrils out of the
  // apartment sight lines. Each plant has its own seeded branching silhouette.
  function espalier(axis,plane,side,u,base,top,width){
    const p=(a,y,d)=>axis==='x'?[plane+side*d,y,u+a]:[u+a,y,plane+side*d];
    const normal=axis==='x'?[side,0,0]:[0,0,side];
    const stalk=(a,y,f,reach)=>{
      const dz=.13+.084*random();
      // Connect the leaf petioles to the woody stem even on a long runner.
      const joint=t=>p(a+f*reach*t,y-t*t*reach*.64,dz);
      beam(k.foliage,p(a,y,.044),joint(0),.021);
      for(let j=0;j<3;j++)beam(k.foliage,joint(j/3),joint((j+1)/3),.019);
      for(let i=0;i<9;i++){
        const t=i/9,b=a+f*reach*t,c=y-t*t*reach*.64;
        const leaf=.064+.093*random(),dx=(i%2?-1:1)*leaf;
        const mat=random()<.54?k.foliage:k.leaf,tone=.48+random()*.69;
        const start=p(b,c,dz),tip=p(b+dx,c-leaf*1.35,dz+.088);
        for(const s of [-1,1])
          polygon(mat,[start,p(b+dx*.63+s*leaf*.63,c-leaf*.58+s*dx*.34,dz+.056),tip,
            p(b+dx*.42,c-leaf*.65,dz+.091)],normal,tone);
        if(random()>.22)continue;
        const rad=.048+random()*.063;
        for(let j=0;j<4;j++){
          const petal=t=>p(b+rad*Math.cos(t),c+rad*Math.sin(t),dz+.13);
          polygon(j===0?k.wine:k.bloom,[p(b,c,dz+.19),petal(j*pi/2),petal((j+1)*pi/2)],normal,.73+.41*random());
        }
      }
    };
    const trunk=t=>p(.117*Math.sin(11*t),base+t*(top-base),.062);
    for(let j=0;j<12;j++){
      beam(k.wood,trunk(j/12),trunk((j+1)/12),.095-.004*j);
      if(j>3)stalk(.117*Math.sin(j*11/12),base+(top-base)*j/12,j%2?1:-1,.21+random()*.34);
    }
    for(const side of [-1,1]){
      const branch=t=>p(side*t*width,top-.22*t+.074*Math.cos(t*11),.073);
      beam(k.iron,p(0,top,.034),p(side*width,top-.2,.034),.026);
      const runs=Math.ceil(width/.19);
      for(let i=0;i<runs;i++){
        const t=i/runs;
        beam(k.wood,branch(t),branch((i+1)/runs),.046);
        stalk(side*t*width,top-.22*t+.074*Math.cos(t*11),side,.21+random()*.85);
      }
    }
  }

  // Slab-local contact footprints. The outer fade ends on the level
  // market paving before the cellar stair or the uphill street begins.
  function contact(x,z,rx,rz,round=false){
    const count=round?48:4;
    const p=(i,t)=>{
      const a=(i+.5)*2*pi/count,r=round?1:Math.SQRT2;
      return [x+Math.cos(a)*r*(rx+t),.006,z+Math.sin(a)*r*(rz+t)];
    };
    for(let j=0;j<count;j++){
      const u=j/count,v=(j+1)/count;
      polygon(wash,[p(j,-.055),p(j+1,-.055),p(j+1,.47),p(j,.47)],[0,1,0],1,[[u,0],[v,0],[v,1],[u,1]]);
    }
  }

  function garden(){
    // Carved crest of the estate, centred above the garden entrance.
    const crest=(mat,r,z)=>polygon(mat,Array.from({length:32},(_,i)=>[50+r*Math.cos(i*pi/16),7.79+r*Math.sin(i*pi/16),z]),[0,0,-1]);
    crest(k.marble,1.04,13.74);
    crest(k.brass,.93,13.72);
    crest(k.enamel,.864,13.70);
    for(let j=0;j<4;j++)for(let i=0;i<=j;i++){
      const x=50+(i-.5*j)*.225,y=7.28+.197*j;
      polygon(k.brass,Array.from({length:10},(_,t)=>[x+.105*Math.cos(t*pi/5),y+.105*Math.sin(t*pi/5),13.678]),[0,0,-1]);
    }
    beam(k.brass,[50,7.98,13.684],[49.81,8.38,13.684],.067);
    polygon(k.brass,[[50,8.14,13.672],[50.22,8.35,13.672],[50.54,8.27,13.672],[50.32,8.08,13.672]],[0,0,-1]);

    for(const s of [-1,1]){
      const x=50+s*1.94;
      for(let i=0;i<7;i++)cuboid(k.marble,x,3+.435*i,13.73,.33,.42,.246,.78+.17*random());
      cuboid(k.marble,x,5.92,13.69,.51,.15,.38);
      cuboid(k.marble,50+3.048*s,3,11.41,.14,1.012,4.79,.83);
      cuboid(k.enamel,50+3.048*s,3.92,11.41,.157,.08,4.79);
      espalier('z',13.79,-1,50+s*6.4,4,6.78,3.7);
      // Lavender lines the river-facing parapet. Stop short of both landings.
      for(let j=0;j<54;j++){
        const x=50+s*(3.12+j*.285),z=4.12+.11*random();
        for(let i=0;i<7;i++){
          const dx=(random()-.5)*.35,dz=random()*.235,h=.10+random()*.31;
          const edge=[x+dx,4+h,z+dz];
          polygon(i%3?k.leaf:k.foliage,[[x-.045,4,z],edge,[x+.045,4,z]],[0,.4,1],.55+.43*random());
          if(i%2===0)polygon(k.bloom,[[edge[0]-.026,edge[1]-.04,edge[2]],edge,
            [edge[0]+.043,edge[1]+.08,edge[2]+.03],[edge[0]+.018,edge[1]-.034,edge[2]]],[0,.2,1],.67);
        }
      }
    }
    cuboid(k.marble,50,6.05,13.71,4.48,.25,.33);
    cuboid(k.enamel,50,6.3,13.72,4.92,.17,.42);
    cuboid(k.brass,50,6.47,13.70,4.84,.047,.44);
    for(const z of [51.5,41.5,57]){
      const base=z===57?0:z===51.5?4.1:7.1,h=z===57?2.75:z===51.5?1.7:1.6;
      for(const s of [-1,1]){
        cuboid(k.marble,34.258,base,z+s*1.61,.156,h,.216);
        cuboid(k.enamel,34.341,base+.05,z+s*1.6,.032,h-.05,.074);
        cuboid(k.marble,34.274,base+h-.13,z+s*1.663,.243,.13,.301);
      }
      cuboid(k.marble,34.277,base+h,z,.28,.182,3.72);
      cuboid(k.tileEdge,34.294,base+h+.182,z,.39,.104,3.86);
      if(base) cuboid(k.marble,34.283,base-.125,z,.302,.125,3.61);
    }
    espalier('x',34.21,1,60.9,0,6.42,2.61);
    espalier('x',34.21,1,47.8,.06,6.34,1.62);
    espalier('x',63.83,-1,68.6,0,5.61,3.7);
    espalier('x',40.17,1,39.8,1.5,5.98,1.41);
    espalier('x',72.17,1,42.61,1.83,5.2,2.2);
    espalier('x',21.79,-1,56.41,0,6.28,3.38);
    espalier('x',12.17,1,35.64,1.95,6.53,2.62);
  }

  function finish(windows){
    for(const w of windows)windowDetail(w);
    for(const b of layout.buildings)facade(b);
    for(const p of layout.portals)arch(p);
    for(const item of layout.props){
      if(item.kind==='stall')stall(item);
      if(item.kind==='stall'||item.kind==='counter')
        contact(item.position[0],item.position[2],item.size[0]/2,item.size[2]/2);
    }
    contact(50,56,2.63,2.63,true);
    fruit.geometry.dispose();
    estate();embankments();fountain();garden();
    garland([34.22,8.76,64.3],[63.81,6.14,69.6],1.68);
    garland([34.22,8.76,57.8],[63.81,7.37,46.1],1.86);
    garland([34.22,8.76,47.5],[63.81,7.37,46.1],1.54);
    garland([6.18,7.18,50.6],[21.78,8.83,54.9],1.61);
    garland([72.17,7.46,41.8],[84.83,8.43,38.9],1.28);
    return stats;
  }
  return {finish,skirt,lantern};
}

export { createNocturneOrnaments };
