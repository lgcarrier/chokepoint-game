
// Circular service assemblies echo the two inlaid disks on the floor.
// The bunker crown sits over the open well, clear of the upper gallery.
function provingCrown(kit,x,y,z,r,pit){
  const {k,draw,lids,print,note}=kit;
  const batch=pit?lids:draw,{beam,polygon}=batch;
  const count=pit?64:48,down=[0,-1,0],accent=pit?k.red:k.cyan;
  const point=(i,d,h)=>[x+r*d*Math.cos(i*2*Math.PI/count),y+h,z+r*d*Math.sin(i*2*Math.PI/count)];
  function band(m,i,d,D,h,H,w=1){
    const a=point(i,d,h),b=point(i+w,d,h),c=point(i+w,D,H),e=point(i,D,H);
    polygon(m,[a,b,c,e],d===D?[a[0]-x,0,a[2]-z]:down);
  }
  for(let i=0;i<count;i++){
    band(k.iron,i,.57,1,0,0);
    band(k.steel,i,1,1,0,.35);
    band(k.steel,i,.57,.57,.35,0);
    for(const d of [.58,.96]){
      band(accent,i,d,d+.032,-.025,-.025);
      if(i%4!==0)band(k.light,i,d+.006,d+.019,-.031,-.031);
    }
    band(k.steel,i+.037,.645,.905,-.042,-.042,.916);
    for(const d of [.67,.855])band(i%4?k.iron:accent,i+.15,d,d+.03,-.048,-.048,.7);
    if(i%4===0){
      beam(k.steel,point(i,.61,-.063),point(i,.97,-.063),.086);
      beam(k.iron,point(i,.993,.087),point(i,1.14,.35),.12);
      batch.box(accent,point(i,1,.038).map(v=>v-.071),point(i,1,.038).map(v=>v+.071));
    }
    if(!pit)beam(k.iron,point(i,.21,.021),point(i+.61,.58,.021),.082,.12);
  }
  if(!pit){
    const q=(u,v)=>[x+u*.59,y-.066,z+v*.59];
    print('rotor',[q(-1,1),q(-1,-1),q(1,-1),q(1,1)],down);
  }
  note(pit?'pit-light-gantry':'pod-ventilator');
}

function provingControl(kit,layout){
  const {k,frame,draw,lids,cub,print,note,lampSites}=kit;
  const {beam,polygon}=draw,{cos,sin,PI}=Math;
  const up=[0,1,0];
  // Recessed cable chases, latches, segmented fascia and thermal fins.
  provingCrown(kit,71.5,6.49,60,3.42,false);
  for(const s of [-1,1]){
    const x=71.5+4.78*s;
    cub(k.steel,x,6.77,60,2.72,.15,7.56);
    for(const t of [-1,1]){
      cub(k.iron,x+.86*t,6.728,60,.49,.13,7.21);
      for(let j=0;j<23;j++)cub(k.steel,x+.86*t,6.697,56.66+j*.302,.37,.035,.156);
      cub(k.cyan,x+.49*t,6.713,60,.043,.067,7.18);
    }
    for(const z of [56.32,63.68])cub(k.yellow,x,6.68,z,2.52,.115,.13);
  }
  for(const [x,z,nx,nz,w] of [[71.5,64,0,1,13],[71.5,56,0,-1,13],[65,60,-1,0,8],[78,60,1,0,8]]){
    const p=(u,h,d)=>[x+nz*u+nx*d,h,z-nx*u+nz*d];
    const {slab}=frame(p(0,0,0),p(-1,0,0));
    const n=Math.round(w/1.5);
    for(let i=0;i<n;i++){
      const l=w*(i/n-.5)+.039,r=w*((i+1)/n-.5)-.039;
      slab(k.ribbed,l,r,6.99,7.235,.14,.171);
      slab(k.steel,l,r,10.24,10.51,.14,.19);
      for(const u of [l+.07,r-.07])slab(k.iron,u-.03,u+.03,10.34,10.406,.19,.214);
    }
    for(const side of [-1,1]){
      const u=(w/2-.316)*side;
      slab(k.iron,u-.16,u+.16,7.39,10.57,.1,.187);
      for(const h of [7.57,9.7,10.07])slab(k.yellow,u-.17,u+.17,h,h+.18,.18,.22);
      for(let j=0;j<9;j++)slab(k.steel,u-.11,u+.11,7.95+j*.175,8.04+j*.175,.18,.201);
    }
    if(nz!==-1){
      slab(k.iron,-2.42,2.42,6.72,7.93,.131,.23);
      const panel=(l,r,a,b,d)=>[p(l,a,d),p(r,a,d),p(r,b,d),p(l,b,d)];
      print('identity',panel(-2.34,2.34,6.77,7.875,.232),[nx,0,nz]);
      for(const u of [-2.46,2.46])slab(k.cyan,u-.047,u+.047,6.76,7.89,.145,.236);
    }
  }
  // Edge stringers and ties track the actual slope of the pod bridge.
  const stair=layout.floors.find(f=>f.id==='pod-stair');
  const underside=(u,v)=>[u,layout.grade(stair,u,v)-.305,v];
  for(const u of [74.14,77.86]){
    beam(k.iron,underside(u,48),underside(u,56),.18,.23);
    beam(k.cyan,underside(u-.104,48),underside(u-.104,56),.047);
  }
  for(let j=0;j<10;j++){
    const z=48.41+.8*j;
    beam(k.steel,underside(74.22,z),underside(77.78,z),.11,.141);
    for(const x of [74.38,77.62])cub(k.yellow,x,underside(x,z)[1]-.1,z,.21,.052,.144);
  }
  // Ribbed panels and a narrow light strip above each vent.
  for(const wall of layout.walls.filter(w=>w.zone==='hub'&&w.height===9)){
    const batch=wall.cut?lids:draw;
    const {len,slab}=frame(wall.a,wall.b,batch),count=Math.max(1,Math.round(len/4.45));
    const pitch=len/count;
    for(let i=0;i<count;i++){
      const u=(i+.5)*pitch;
      slab(k.iron,u-.17,u+.17,.36,3.83,-.258,.258);
      slab(k.yellow,u-.116,u+.116,.44,.98,-.35,.35);
      if(len<2.4)continue;
      slab(k.iron,u-.457*pitch,u+.457*pitch,4.67,5.99,-.221,.221);
      slab(k.ribbed,u-.442*pitch,u+.442*pitch,4.78,5.89,-.241,.241);
      for(const offset of [-.37,0,.37])slab(k.steel,u+pitch*offset-.036,u+pitch*offset+.036,4.67,6.01,-.265,.265);
      for(const y of [5.93,7.86])slab(k.cyan,u-.32*pitch,u+.32*pitch,y,y+.039,-.252,.252);
    }
  }
  // Raised glass surrounds and split service panels point inwards, towards
  // the marked starting spot. The paired south gates have different offsets.
  for(const g of layout.doors){
    const {x,z,yaw:a,width:w}=g,r=w/2,n=[sin(a),0,cos(a)];
    const batch=z===78?lids:draw,id=Number(g.label.slice(0,2))-1;
    const p=(u,h,d)=>[x+cos(a)*u+n[0]*d,h,z-sin(a)*u+n[2]*d];
    const {slab}=frame(p(0,0,0),p(-1,0,0),batch);
    for(const s of [-1,1]){
      const u=s*(r+1.71);
      const route=s<0;
      const panel=(name,W,H,y,d)=>print(name,[p(u-W/2,y,d),p(u+W/2,y,d),
        p(u+W/2,y+H,d),p(u-W/2,y+H,d)],n,batch);
      slab(k.steel,-u-1.27,-u+1.27,.36,3.83,.195,.34);
      slab(k.iron,-u-1.14,-u+1.14,.52,3.47,.335,.379);
      panel(route?'route'+id:'plan',2.124,route?2.124:1.062,route?1.02:1.59,.39);
      panel('vent',2.12,.33,.592,.387);
      if(!route)for(const y of [1.16,2.86])slab(k.cyan,-u-.94,-u+.94,y,y+.036,.38,.401);
      slab(k.light,-u-.91,-u+.91,3.53,3.598,.34,.451);
      slab(k.iron,-u-1.27,-u+1.27,3.60,3.72,.32,.461);
      const [X,Y,Z]=p(u,3.25,.66);
      lampSites.push({x:X,y:Y,z:Z,tint:[.34,.83,1],radius:1.68,power:.49});
      note('gate-display');
    }
    for(const side of [-1,1]){
      const u=side*(r-.65);
      const ribbon=(l,r,start,end,h,m)=>polygon(m,[p(l,h,start),p(r,h,start),p(r,h,end),p(l,h,end)],up);
      const length=id<3?(x===70?13.6:15.7):5.6;
      ribbon(u-.123,u+.123,.22,length,.011,k.iron);
      ribbon(u-.038,u+.038,.23,length,.015,id===3?k.red:k.cyan);
      for(let j=0;j<length-1;j+=1.24)ribbon(u-.097,u+.097,j+.38,j+.55,.019,k.white);
    }
  }
  // Service channel around the starting circle. The five paths end outside
  // the rim. Brass locking dogs land on the broad bevel, away from the type.
  for(let i=0;i<96;i++){
    const p=(t,r,h)=>[70+r*cos(t*PI/48),h,60+r*sin(t*PI/48)];
    const band=(m,a,b,l,r,h)=>polygon(m,[p(a,l,h),p(b,l,h),p(b,r,h),p(a,r,h)],up);
    band(k.iron,i,i+1,3.66,4.02,.011);
    band(k.grate,i+.02,i+.96,3.72,3.954,.017);
    if(i%4===0)band(k.yellow,i+.19,i+.79,3.74,3.941,.023);
  }
  for(const {kind,position:[x,y,z],size:[w,h,d],yaw} of layout.props){
    if(kind==='console'){
      const screen=(id,W,H,t,s)=>print(id,[[x+W/2,t,z-s],[x-W/2,t,z-s],[x-W/2,t+H,z-s],[x+W/2,t+H,z-s]],[0,0,-1]);
      const id=x===69||x===96?'plan':x<69||x===85?'scope0':'scope1';
      cub(k.iron,x,y+.961,z+.072,1.17,.391,.088);
      screen(id,1.105,.345,y+.982,-.024);
      print('keyboard',[[x+.265,y+.976,z-.069],[x-.265,y+.976,z-.069],[x-.265,y+.976,z-.31],[x+.265,y+.976,z-.31]],up);
      for(const s of [-1,1]){
        cub(k.ribbed,x+s*.5,y+.21,z,.32,.6,d+.018);
        for(const b of [.27,.67])cub(k.black,x+s*.5,y+b,z,.35,.079,d+.046);
        cub(k.cyan,x+s*.5,y+.76,z-.35,.21,.036,.021);
      }
      note('telemetry-console');
    }
    if(kind==='bench'){
      for(const s of [-1,1]){
        cub(k.ribbed,x+s*1.44,y+.212,z,.31,.609,.843);
        cub(k.iron,x+s*1.44,y+.762,z,.409,.072,.865);
        cub(k.black,x+s*1.44,y+.029,z,.42,.128,.865);
      }
      for(const j of [-1,0,1]){
        const X=x+1.03*j;
        cub(k.grate,X,.215,z,.967,.414,.69);
        for(const s of [-1,1]){
          cub(k.black,X,.435,z+s*.365,.34,.093,.053);
          cub(k.steel,X,.452,z+s*.393,.23,.06,.015);
          cub(k.black,X,1.156,z+s*.244,.823,.031,.025);
          for(const t of [-1,1])cub(k.steel,X+t*.265,1.032,z+s*.255,.072,.132,.041,1.6);
          print('tag',[[X-s*.094,1.013,z+s*.253],[X+s*.094,1.013,z+s*.253],
            [X+s*.094,1.1,z+s*.253],[X-s*.094,1.1,z+s*.253]],[0,0,s]);
        }
        cub(k.black,X,1.18,z,.318,.043,.118);
      }
    }
    if(kind==='rack'){
      const s=cos(yaw),u=(t,b,l)=>[x+s*t,y+b,z+s*l];
      for(const t of [-1.98,0,1.98])cub(k.cyan,x+t,2.299,z,.062,.34,.858);
      for(const t of [-2.066,2.066])for(const b of [.12,.92,1.84,2.49])cub(k.steel,x+t,b,z,.183,.093,.879,1.7);
      cub(k.iron,x,2.59,z,4.26,.114,.872);
      for(const t of [-1.44,1.44]){
        const p=(l,b)=>u(t+l,b,.438);
        print('tape',[p(-.53,2.599),p(.53,2.599),p(.53,2.685),p(-.53,2.685)],[0,0,s]);
      }
    }
  }
}

// The gallery stacks use the surveyed box extents. Pinched seams, tucked
// ends and an alternating bond give each layer its own readable silhouette.
function provingCanvasStack(kit,x,y,z,w,h,d){
  const {T,k,draw,note}=kit;
  if(!k.canvas){
    k.canvas=k.wood.clone();k.canvas.name='proving-duck-canvas';
    k.canvas.color.setHex(0xc6b692);k.canvas.roughness=.97;
    k.canvas.bumpScale=.002;k.canvas.roughnessMap=null;
  }
  const {sin,cos,abs,PI}=Math;
  const round=t=>Math.sign(t)*abs(t)**.54;
  for(let row=0;row<4;row++){
    const n=3+row%2;
    for(let j=0;j<n;j++){
      const a=z-d/2+(j+.5)*d/n,q=j*3.21+row*4.45+z;
      const point=(i,b)=>{
        const t=i*PI/6,r=(1-abs(2*b)**4)**.31;
        const seam=.976+.014*sin(q+2*t)+.007*cos(q+7*t);
        return [x+round(cos(t))*w*.5*r*seam,y+(row+.5+b)*h/4,a+round(sin(t))*.5*d/n*r*seam];
      };
      const levels=[-.5,-.416,-.075,.01,.409,.5];
      for(let m=0;m<levels.length-1;m++)for(let i=0;i<12;i++){
        const t=(i+.5)*PI/6,l=levels[m],u=levels[m+1];
        const quad=[point(i,l),point(i+1,l),point(i+1,u),point(i,u)];
        if(!m)quad.shift();if(m===4)quad.pop();
        draw.polygon(k.canvas,quad,[cos(t),l+u,sin(t)],(.86+.136*sin(q))*
          [.48,.88,.54,.96,1][m]);
      }
    }
  }
  note('sandbags');
}

function provingBunker(kit){
  const {k,draw,lids,print,frame,cub,lampSites,note}=kit;
  const {sin,cos,PI}=Math;
  // Wall-mounted cable trays and lift indicators remain under the rail,
  // above player clearance even on the lower storey. Leave the sight lines
  // through the existing pair of horizontal safety pipes fully open.
  for(const y of [-2,-5.4]){
    const tone=y===-2?k.cyan:k.yellow;
    for(const [x,z,nx,nz,len] of [[97,88,0,1,26],[97,106,0,-1,26],[84,97,1,0,18],[110,97,-1,0,18]]){
      const batch=z===106?lids:draw;
      const p=(t,h,d)=>[x+nz*t+nx*d,y+h,z-nx*t+nz*d];
      const {slab}=frame(p(0,0,0),p(-1,0,0),batch);
      const n=Math.round(len/3.15),step=len/n;
      slab(k.iron,-len/2,len/2,-.62,-.121,-.21,.03);
      slab(k.steel,-len/2,len/2,-.661,-.59,-.28,.051);
      for(let j=0;j<n;j++){
        const u=(j+.5)*step-len/2;
        if(z===88&&(Math.abs(u+6)<3.1||Math.abs(u-7)<3.1)||nx&&Math.abs(u+nx)<3)continue;
        const l=u-step/2+.15,r=u+step/2-.15;
        slab(k.ribbed,-r,-l,-.546,-.209,.031,.061);
        slab(tone,-r,-l,-.17,-.105,.032,.066);
        print(j%4===0?'tape':'vent',[p(l,-.496,.072),p(r,-.496,.072),
          p(r,-.241,.072),p(l,-.241,.072)],[nx,0,nz],batch);
        for(const t of [l-.081,r+.081]){
          slab(k.steel,-t-.054,-t+.054,-.72,-.09,-.21,.091);
          batch.beam(k.iron,p(t,-.67,0),p(t,-.24,-.84),.087);
        }
        note('bunker-tray');
      }
    }
    for(const x of [80,114])for(const s of [-1,1]){
      const a=x+s*1.84;
      for(const j of [0,1])draw.beam(j?tone:k.iron,[a+j*.16,y-.381,88],[a+j*.16,y-.381,106],j?.079:.157);
      for(let j=0;j<7;j++)cub(k.steel,a+.064,y-.48,89+j*2.59,.385,.246,.105);
    }
  }
  const p=(i,r,y)=>[96+r*cos(i*PI/16),y,96+r*sin(i*PI/16)];
  for(let i=0;i<32;i++){
    // A spoke over the atrium ties the ring to the roof. The cable tray
    // and light are visible from both balconies.
    if(i%2===0){
      lids.beam(k.steel,p(i,7.36,.44),p(i,8.44,1.068),.158);
      lids.beam(k.iron,p(i,4.54,.38),p(i,4.54,1.091),.114);
    }
    if(i%4===0){
      const [x,,z]=p(i,6,-.04);
      lampSites.push({x,y:.081,z,tint:[1,.24,.095],power:.53,radius:2.12,well:true});
    }
    const band=(m,a,b,r,R,y)=>draw.polygon(m,[p(a,r,y),p(a,R,y),p(b,R,y),p(b,r,y)],[0,1,0]);
    band(k.iron,i,i+1,6.08,6.51,-8.988);
    band(k.grate,i+.048,i+.952,6.13,6.466,-8.982);
    if(i%2===0)band(k.red,i+.185,i+.825,6.21,6.39,-8.977);
  }
  for(const x of [83,111])for(const z of [89,105]){
    for(const s of [-1,1]){
      cub(k.steel,x+s*.857,-8.64,z,.124,2.72,1.844);
      cub(k.iron,x,-6.24,z+s*.904,1.754,.273,.064);
      const q=(u,y)=>[x+s*u,y,z+s*.942];
      print('tape',[q(-.84,-6.204),q(.84,-6.204),q(.84,-6.012),q(-.84,-6.012)],[0,0,s]);
    }
  }
}

export { provingBunker, provingCanvasStack, provingControl, provingCrown };
