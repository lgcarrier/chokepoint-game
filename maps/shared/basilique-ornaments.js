
// Work in a wall's own elevation. The third coordinate points into the room.
function basiliquePortal(portal,q,k,batch,note){
  const {width,height,rise,cap,id}=portal;
  const r=width/2,base=height-rise;
  const {beam,polygon}=batch;
  const normal=q(0,0,1).map((a,i)=>a-q(0,0)[i]);
  const low=height<3.4,sections=20;
  const arc=(j,t,z)=>q((r+t)*Math.cos(Math.PI*j/sections),base+(rise+t)*Math.sin(Math.PI*j/sections),z);
  const bands=low?[k.ochreStone,k.marble]:[k.marble,k.ochreStone];
  // Match the 20 physical arch chords. The archivolt stays outside
  // the reveal and returns into the masonry on both faces.
  for(let i=0;i<sections;i++){
    const a=i+.012,b=i+1-.012;
    const boss=i===9||i===10,mat=boss?k.stoneGreen:bands[i%2];
    const outer=boss?Math.min(.375,cap-height+.02):.294;
    const d=boss?.208:.17;
    polygon(mat,[arc(a,.012,d),arc(b,.012,d),arc(b,outer,d),arc(a,outer,d)],normal,.98);
    polygon(mat,[arc(a,.012,.002),arc(b,.012,.002),arc(b,.012,d),arc(a,.012,d)],[0,-1,0],.75);
    polygon(mat,[arc(a,outer,.002),arc(b,outer,.002),arc(b,outer,d),arc(a,outer,d)],[0,1,0]);
    if(i<9||i>10)beam(k.stoneGreen,arc(i,.306,.156),arc(i+1,.306,.156),.067);
    beam(k.brass,arc(i,.056,d+.008),arc(i+1,.056,d+.008),.024);
  }
  for(const s of [-1,1]){
    const u=s*(r+.146);
    beam(k.ochreStone,q(u,.36,.161),q(u,base-.17,.161),.036,.26);
    for(const t of [-.09,.09])beam(k.stoneGreen,q(u+t,.39,.19),q(u+t,base-.19,.19),.04);
    for(const [h,m] of [[.41,k.brass],[base-.205,k.stoneGreen],[base-.16,k.brass]])
      beam(m,q(s*(r+.004),h,.15),q(s*(r+.336),h,.15),.12,.045);
  }
  const at=(u,h)=>q(u,height+h,.224);
  for(const s of [-1,1])for(const v of [.064,.306])beam(k.brass,at(0,v),at(s*.104,.185),.032);
  note('carved-'+id);
}

function basiliqueOrnaments(layout,kit,elevation,copper,turrets){
  const {k,draw,lids,lathe,cub,note,lamp}=kit;
  const {cos,sin,PI}=Math,tau=PI*2;
  const {beam}=draw,gold=k.brass;
  const normal=q=>q(0,0,1).map((a,i)=>a-q(0,0)[i]);
  function panel(m,q,l,b,r,t,d,repeats=1,batch=draw){
    batch.polygon(m,[q(l,b,d),q(r,b,d),q(r,t,d),q(l,t,d)],normal(q),1,
      [[0,0],[repeats,0],[repeats,1],[0,1]]);
  }
  function roundel(m,q,r,d,batch=draw){
    const points=[],uv=[];
    for(let j=0;j<48;j++){
      const x=cos(j*tau/48),y=sin(j*tau/48);
      points.push(q(x*r,y*r,d));uv.push([.5+.5*x,m===k.leadlight?.754+.238*y:.5+.5*y]);
    }
    batch.polygon(m,points,normal(q),1,uv);
  }
  function rim(m,q,r,t,d,batch=draw,count=32){
    const at=i=>q(r*cos(tau*i/count),r*sin(tau*i/count),d);
    for(let j=0;j<count;j++)batch.beam(m,at(j),at(j+1),t);
  }
  // Folds turn over the head rod and taper toward a weighted hem.
  function hanging(q,w,h,batch=draw){
    const point=(i,j)=>{
      const u=i/12,v=j/4;
      return q(w*(u-.5),-h*v+.043*v*sin(7*PI*u),.18+.051*sin(7*PI*u+.48*v)+.046*v*v);
    };
    for(let i=0;i<12;i++)for(let j=0;j<4;j++){
      const uv=(i,j)=>[i/12,1-j/4];
      batch.polygon(k.banner,[point(i,j),point(i+1,j),point(i+1,j+1),point(i,j+1)],normal(q),1,
        [uv(i,j),uv(i+1,j),uv(i+1,j+1),uv(i,j+1)]);
    }
    batch.beam(gold,q(-w*.6,0,.18),q(w*.6,0,.18),.068);
    for(const s of [-1,1]){
      batch.beam(k.bronze,q(s*w*.55,0,-.025),q(s*w*.55,0,.18),.058);
      batch.beam(gold,q(s*w*.6,-.053,.18),q(s*w*.6,.053,.18),.093);
    }
    note('processional-banner');
  }
  function frieze(q,w,t,batch=draw){
    panel(k.band,q,-w/2,-t/2,w/2,t/2,.046,Math.round(w/(4*t)),batch);
    for(const s of [-1,1]){
      batch.beam(k.stoneGreen,q(-w/2,s*(t/2+.043),.02),q(w/2,s*(t/2+.043),.02),.124,.088);
      batch.beam(gold,q(-w/2,s*t/2,.069),q(w/2,s*t/2,.069),.033);
    }
  }
  // Enamel clock and real hands on the pediment. Time follows the selected sky.
  const dial=elevation(49,17.96,40.46);
  roundel(k.dial,dial,.867,.13);
  rim(k.stoneGreen,dial,.933,.175,.078);rim(gold,dial,.85,.06,.167);rim(gold,dial,1.017,.045,.143);
  const hour=window.CZBasiliqueClimate.hour??15.67;
  for(const [v,r,w] of [[hour/12,.475,.067],[hour%1,.68,.043]]){
    const pos=t=>dial(t*sin(tau*v),t*cos(tau*v),.195);
    beam(gold,pos(-.116),pos(r),w);
  }
  roundel(gold,dial,.087,.242);
  for(const s of [-1,1]){
    const p=t=>dial(s*t,1.801-t*.418,.06);
    beam(k.ochreStone,p(.03),p(6.48),.21,.19);
    beam(gold,dial(s*1.05,.04,.064),dial(s*3.98,.04,.064),.058);
    for(let i=0;i<9;i++){
      const t=1.2+i*.35;
      beam(k.ochreStone,dial(s*t,-.07,.013),dial(s*t,1.62-t*.39,.013),.14,.111);
    }
    hanging(elevation(s<0?45.29:51.96,12.15,36.32),.91,3.55);
    hanging(elevation(s<0?44.39:50.96,12.67,19.67,-1),.93,3.74);
  }
  for(let i=0;i<31;i++)cub(k.marble,42.09+i*.46,16.017,40.43,.234,.248,.42);
  frieze(elevation(48,11.8,20.32),10.3,.345);
  frieze(elevation(49,12.51,36.32),13.9,.37);
  // Rose above the long approach, with a deep moulding and stone spokes.
  const rose=elevation(81,17.18,38.28);
  roundel(k.leadlight,rose,2.32,.114,lids);
  for(const [r,w,d,m] of [[2.42,.3,.12,k.ochreStone],[2.58,.115,.21,k.marble],[2.27,.084,.2,gold],[.67,.106,.17,k.stoneGreen]])
    rim(m,rose,r,w,d,lids,48);
  for(let i=0;i<16;i++){
    const ray=r=>rose(r*cos(i*PI/8),r*sin(i*PI/8),.16);
    lids.beam(k.stoneGreen,ray(.69),ray(2.28),.081);
  }
  for(const x of [70.3,74.92,87.2,91.65])hanging(elevation(x,17.61,38.28),1.27,2.42,lids);
  for(let i=0;i<52;i++)lids.box(k.marble,[68+i*.5,19.78,38.24],[68.28+i*.5,20.08,38.86]);
  for(const [x,z,y,w,n] of [[60,22,25.12,10.97,24],[60,22,40.46,1.42,8],...turrets.map(([x,z,,t])=>[x,z,t+3.12,1.84,8])]){
    const big=w>5;
    lathe(copper,x,y-.69,z,[[w-.21,0],[w+.01,.06],[w+.06,.28],[w+.21,.37]],n*2);
    lathe(gold,x,y-.42,z,[[w+.09,0],[w+.22,.081],[w+.22,.136]],n*2);
    if(big){
      lathe(k.stoneGreen,x,y-5.14,z,[[w-.32,0],[w+.18,.19],[w+.18,.54],[w-.36,.63]],64);
      for(let i=0;i<n;i++){
        const a=tau*i/n,at=(r,v)=>[x+r*cos(a),y+v,z+r*sin(a)];
        beam(k.ochreStone,at(10.97,-4.52),at(10.97,-.64),.37);
        for(const v of [-4.49,-.89])beam(gold,at(10.97,v),at(10.97,v+.134),.48);
        for(let j=0;j<=18&&i%2===0;j++){
          const rib=t=>at(11*Math.cos(t)+.232,12.9*Math.sin(t));
          beam(gold,rib(j*1.46/19),rib((j+1)*1.46/19),.058);
        }
      }
    }
  }
  // Five pipe towers against the gallery's uninterrupted east wall.
  // Their lowest projecting corbel is above the player's standing height.
  const organ=elevation(67.68,5,25.9,0,1);
  function chest(m,l,h,r,H,d){
    cub(m,67.68-d/2,h+5,25.9+(l+r)/2,d,H-h,r-l);
  }
  chest(k.wood,-4.32,2.52,4.32,5.87,.35);
  chest(k.stoneGreen,-4.62,2.45,4.62,2.71,.78);
  chest(gold,-4.68,2.68,4.68,2.79,.84);
  for(let i=-2;i<=2;i++){
    const u=i*1.68,h=[7.78,5.85,6.51][Math.abs(i)],d=i%2?.66:.91;
    chest(k.wood,u-.84,2.86,u+.84,h,d-.38);
    chest(k.shadow,u-.74,3.25,u+.74,h-.18,d-.35);
    for(const s of [-1,1]){
      chest(k.cedar,u+s*.746-.07,2.79,u+s*.746+.07,h+.07,d);
      chest(gold,u+s*.746-.1,h-.26,u+s*.746+.1,h-.155,d+.025);
      beam(gold,organ(u+s*.7,h,d),organ(u,h+.465,d),.089);
    }
    chest(k.cedar,u-.85,h-.15,u+.85,h+.04,d+.05);
    chest(gold,u-.87,h,u+.87,h+.07,d+.067);
    for(let j=-4;j<=4;j++){
      const l=u+j*.149,top=h-.27-Math.abs(j)*.167;
      const point=organ(l,3.22,d-.106+.09*cos(.66*j));
      lathe(k.pipe,...point,[[.024,0],[.066,.41],[.068,.46],[.071,top-3.22],[.055,top-3.22],[.055,top-3.34]],10);
      beam(k.shadow,[point[0]-.066,8.69,point[2]],[point[0]-.066,8.798,point[2]],.089,.018);
      note('organ-pipe');
    }
    chest(k.cedar,u-.72,2.84,u+.72,3.28,d);
    panel(k.band,organ,u-.7,2.912,u+.7,3.21,d+.01);
  }
  for(const z of [21.99,24.26,27.55,29.81]){
    beam(k.wood,[67.6,7.17,z],[67,7.49,z],.18);
    beam(k.bronze,[67.71,7.18,z],[67,7.18,z],.063);lamp([67,7.04,z]);
  }
  frieze(elevation(80.25,6.26,14.275),14.4,.32);
  frieze(elevation(93.727,5.77,26,0,1),21.9,.286,lids);
  for(const x of [73.66,77.82,82.68,86.83]){
    const q=elevation(x,5,14.274);
    beam(k.ochreStone,q(0,1.51,.02),q(0,8.82,.02),.27,.14);
    beam(gold,q(0,1.58,.15),q(0,8.82,.15),.046);
  }
  for(const x of [75.95,84.55])hanging(elevation(x,16.85,14.28),1.35,2.91);
  for(const z of [20.6,26.2,31.8])hanging(elevation(93.72,12.17,z,0,1),1.15,3.81,lids);
  for(const [x,y,z,r] of [[47,5,27.63,2.57],[62,5,18.7,1.7],[80.25,5,18.63,2.21],[49,5,43.54,1.72],[46.45,5,12.28,1.72],
    [20.8,5.5,20.95,1.54],[50,-6,101.45,1.93]]){
    roundel(k.medallion,(u,v,t)=>[x+u,y+t,z-v],r,.016);
    note('stone-roundel');
  }
  // Gold-edged marble bands turn up the plinths in the west loggia.
  for(const [x,y,z,X,Z] of [[11.42,10.54,24,11.42,36],[6,10.54,24,30,24],[6,10.54,36,11.42,36]]){
    const w=X-x+Z-z;
    frieze(elevation((x+X)/2+(Z-z)*.29/w,y,(z+Z)/2+(X-x)*.29/w,(X-x)/w,(z-Z)/w),w,.261);
  }
  for(const [axis,lo,hi] of [['x',6,30],['z',24,36]]){
    const at=(u,y,t)=>axis==='x'?[u,y,23.6+t]:[11+t,y,u];
    for(const [v,w,m] of [[9.79,.105,k.ochreStone],[9.96,.1,k.stoneGreen],[10.06,.052,gold]])
      beam(m,at(lo,v,.43),at(hi,v,.43),.19,w);
    for(let i=lo;i<hi;i+=.4)beam(k.marble,at(i,9.86,.45),at(i,10.07,.45),.169);
    for(let i=lo+2;i<hi;i+=4){
      const q=axis==='x'?elevation(i,10.08,23.58):elevation(11,10.08,i,0,-1);
      if((axis==='x'&&i===8)||(axis==='z'&&i===34))hanging(q,.81,2.18);
    }
  }
  // Inset brass rosettes and drop rings, mirrored with each open leaf.
  for(const {kind,position:[x,y,z]} of layout.props)if(kind==='door'){
    for(const s of [-1,1]){
      const q=elevation(x+s*.222,y,z,0,-s);
      for(const v of [-.43,.43])for(let i=0;i<4;i++){
        const at=(u,t,d)=>q(u+v,t+.54+i*.865,d);
        roundel(k.medallion,at,.141,.023);
        rim(gold,at,.14,.017,.034,draw,12);
      }
      for(const t of [-.858,0,.858]){
        beam(k.bronze,q(t,.06,-.05),q(t,3.59,-.05),.06);
        for(let i=0;i<=4;i++)beam(gold,q(t,.12+i*.85,-.004),q(t,.12+i*.85,.036),.054);
      }
      const ring=(u,v,d)=>q(u-.688*s,1.29+v,d);
      rim(gold,ring,.134,.044,.094,draw,18);
      beam(k.bronze,ring(0,.13,-.05),ring(0,.13,.125),.072);
      note('door-ring');
    }
  }
}

export { basiliqueOrnaments, basiliquePortal };
