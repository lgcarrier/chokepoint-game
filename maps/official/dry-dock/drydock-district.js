
// Local facade coordinates: s runs along the wall, t points out of it.
// Colours are sRGB. All small painted parts use the same enamel batch.
function drydockDetailKit(mesh, charts) {
  const stats={windows:0,signs:0,arches:0,trusses:0};
  const box=(color,...bounds)=>mesh.box('enamel',...bounds,{tint:color});
  function beam(color,a,b,width,depth=width) {
    const cross=(p,q)=>[p[1]*q[2]-p[2]*q[1],p[2]*q[0]-p[0]*q[2],p[0]*q[1]-p[1]*q[0]];
    const unit=p=>{const m=Math.hypot(...p);return p.map(n=>n/m);};
    const axis=unit(b.map((v,k)=>v-a[k]));
    const right=unit(cross(axis,Math.abs(axis[1])>.99?[1,0,0]:[0,1,0])),up=cross(axis,right);
    const end=p=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([s,t])=>p.map((v,i)=>v+.5*(s*right[i]*width+t*up[i]*depth)));
    const lo=end(a),hi=end(b);
    for(let k=0;k<4;k++){
      const j=(k+1)%4;
      const n=lo[k].map((v,i)=>v+lo[j][i]-2*a[i]);
      mesh.poly('enamel',[lo[k],lo[j],hi[j],hi[k]],n,{tint:color});
    }
    mesh.poly('enamel',lo,axis.map(n=>-n),{tint:color});
    mesh.poly('enamel',hi,axis,{tint:color});
  }
  function wall(axis,plane,side) {
    const alongX=axis==='x', flip=alongX?side<0:side>0;
    const pt=(s,y,t=0)=>alongX?[s,y,plane+t*side]:[plane+t*side,y,s];
    const normal=alongX?[0,0,side]:[side,0,0];
    function panel(color,s0,y0,t0,s1,y1,t1,material='enamel') {
      const a=pt(s0,y0,side<0?t1:t0),b=pt(s1,y1,side<0?t0:t1);
      mesh.box(material,...a,...b,{tint:color});
    }
    function art(name,s,y,w,h,t=.035) {
      const [u,v,du,dv]=charts[name],a=s-w/2,b=s+w/2,lo=y-h/2,hi=y+h/2;
      const uv=p=>[u+du*(flip?b-p[alongX?0:2]:p[alongX?0:2]-a)/w,v+dv*(p[1]-lo)/h];
      mesh.poly('graphics',[pt(a,lo,t),pt(b,lo,t),pt(b,hi,t),pt(a,hi,t)],normal,{uv,castShadow:false});
    }
    function sign(name,s,y,w,h,t=.02) {
      panel(0x293335,s-w/2-.025,y-h/2-.025,Math.min(0,t-.025),s+w/2+.025,y+h/2+.025,t+.025);
      art(name,s,y,w,h,t+.028); stats.signs++;
    }
    function strip(s0,s1,y,h,t,key='frieze'){
      const count=Math.max(1,Math.round((s1-s0)/(h*8))),pitch=(s1-s0)/count;
      for(let k=0;k<count;k++) art(key,s0+pitch*(k+.5),y,pitch,h,t);
    }
    return {pt,panel,sign,art,strip,normal};
  }
  return {mesh,box,beam,wall,stats};
}

// Dress the exact curve shared by both reveals of each gate and bridge bay.
// Edge strips return to the spandrel. Leave a thin mortar gap between blocks.
function drydockArchivolt(mesh,point,face,curve,at,depth,base,jambs) {
  const half=depth/2;
  for (const side of [-1,1]) {
    const normal=face(side);
    const pt=(p,d,relief)=>point(p.s+p.ns*d,p.y+p.ny*d,at+side*(half+relief));
    function band(a,b,start,end,h,color,material='enamel') {
      mesh.poly(material,[pt(a,start,h),pt(b,start,h),pt(b,end,h),pt(a,end,h)],normal,{tint:color});
    }
    const between=(a,b,t)=>({s:a.s+(b.s-a.s)*t,y:a.y+(b.y-a.y)*t,ns:a.ns+(b.ns-a.ns)*t,ny:a.ny+(b.ny-a.ny)*t});
    for(let k=1;k<curve.length;k++){
      const a=curve[k-1],b=curve[k],key=k===(curve.length/2);
      const gap=Math.min(.15,.009/Math.hypot(b.s-a.s,b.y-a.y));
      const p=between(a,b,gap),q=between(a,b,1-gap);
      const height=key?.113:.081;
      band(a,b,0,.37,.049,0x735844);
      band(p,q,0,.35,height,key?0xffd89c:k%4===2?0xb66343:0xfff5dc,'cutStone');
      band(a,b,.35,.445,.094,0x125359);
      band(a,b,.445,.475,.088,0xe7b866);
      const centre=between(a,b,.5);
      mesh.poly('enamel',[pt(between(a,b,.24),.397,.098),pt(centre,.36,.098),
        pt(between(a,b,.76),.397,.098),pt(centre,.436,.098)],normal,{tint:0xffebbf});
      const outward=point((a.ns+b.ns)*.5,(a.ny+b.ny)*.5,0);
      mesh.poly('enamel',[pt(a,.475,.088),pt(b,.475,.088),pt(b,.475,0),pt(a,.475,0)],outward,{tint:0x96643c});
      mesh.poly('cutStone',[pt(p,0,.049),pt(p,0,height),pt(q,0,height),pt(q,0,.049)],outward.map(n=>-n));
    }
    if (jambs) for(const p of [curve[0],curve.at(-1)]) {
      const span=(a,b)=>[p.s+p.ns*a,p.s+p.ns*b].sort((x,y)=>x-y);
      const rect=(s,d,y0,y1,t,color)=>{
        const [l,r]=span(s,d);
        mesh.box('enamel',...point(l,y0,at+side*half+Math.min(0,side*t)),
          ...point(r,y1,at+side*half+Math.max(0,side*t)),{tint:color});
      };
      rect(.35,.445,base+.08,p.y,.094,0x125359);
      rect(.445,.475,base+.08,p.y,.088,0xe7b866);
      for(const y of [p.y-.18,base+.27]) {
        rect(0,.53,y-.05,y+.05,.14,0xc48a53);
        rect(0,.51,y+.05,y+.086,.127,0xf4d196);
      }
    }
  }
}

function drydockDistrict(detail, layout) {
  const {mesh,box,beam,wall,stats}=detail;
  const blue=0x12545a, dark=0x263334, brass=0xd49447, cream=0xffdda3, clay=0x99492f;
  const timber=0x75412a;
  stats.arches=layout.arches.reduce((n,a)=>n+(a.bays||1),3);
  // The upper storeys of the customs district. Closed shutters and louvred
  // transoms sit on solid walls, with deeply shadowed reveals between them.
  function windowBay(w,s,y,variant) {
    const {panel,pt}=w;
    const painted=[blue,0x247671,0x893e29,0x286577][variant%4];
    panel(dark,s-.73,y,.002,s+.73,y+1.84,.066);
    panel(0x253536,s-.62,y+.13,.066,s+.62,y+1.71,.082);
    for(const d of [-.68,.68])panel(timber,s+d-.055,y,.065,s+d+.055,y+1.79,.17);
    for(const h of [.05,1.49,1.77])panel(timber,s-.68,y+h-.045,.067,s+.68,y+h+.045,.17);
    for(const d of [-.42,-.21,0,.21,.42])panel(brass,s+d-.012,y+1.48,.10,s+d+.012,y+1.76,.13);
    for(const d of [-.313,.313]){
      const x=s+d;
      panel(painted,x-.303,y+.114,.09,x+.303,y+1.44,.164);
      panel(variant%2?0x202e29:0x352922,x-.247,y+.172,.164,x+.247,y+1.386,.169);
      for(let j=0;j<13;j++){
        const h=y+.19+j*.091;
        // Sloped slats above their shared dark backing. Leave an open joint
        // between adjacent folds instead of drawing hidden box faces.
        mesh.poly('enamel',[pt(x-.245,h,.206),pt(x+.245,h,.206),
          pt(x+.245,h+.067,.17),pt(x-.245,h+.067,.17)],w.normal,{tint:painted});
      }
      for(const dy of [.2,1.32])panel(dark,x+Math.sign(d)*.17-.1,y+dy,.202,x+Math.sign(d)*.17+.1,y+dy+.046,.228);
    }
    panel(0xffefd6,s-.88,y-.13,-.01,s+.88,y+.025,.31,'cutStone');
    panel(timber,s-.94,y+1.82,0,s+.94,y+1.97,.36);
    panel(clay,s-1,y+1.97,-.01,s+1,y+2.04,.42);
    for(const u of [-.78,-.49,.49,.78])panel(timber,s+u-.05,y+1.71,.015,s+u+.05,y+1.84,.32);
    if(variant%3===1) {
      // A striped sunshade on raking arms with a stitched hanging valance.
      for(const d of [-.94,.94])beam(dark,pt(s+d,y+1.61,.05),pt(s+d,y+1.64,.91),.042);
      for(let j=0;j<11;j++){
        const u=s-1.01+j*.184,color=j%2?cream:clay;
        beam(color,pt(u+.092,y+2.08,.02),pt(u+.092,y+1.66,.94),.185,.035);
        panel(color,u,y+1.53+.016*(j%2),.925,u+.184,y+1.665,.953);
      }
    }
    if(variant%3===0) {
      panel(clay,s-.64,y+.02,.12,s+.64,y+.24,.33);
      panel(0xc16b3f,s-.68,y+.20,.104,s+.68,y+.26,.37);
      // Folded leaves follow trailing stems. Offset both the bloom size and
      // the hanging length along the planter, keeping roots inside the soil.
      const rand=n=>.5+.5*Math.sin(s*42.7+n*91.71+y*4.4);
      const leaf=(x,h,t,dx,dy,r,tint)=>{
        const p=pt(x,h,t),a=pt(x+dx*.46-dy*r,h+dy*.47+dx*r,t+.032);
        const b=pt(x+dx*.57+dy*r,h+dy*.54-dx*r,t+.047);
        const tip=pt(x+dx,h+dy,t+.028);
        mesh.poly('enamel',[p,a,tip,b],w.normal,{tint,castShadow:false});
      };
      for(let j=0;j<14;j++){
        const u=s-.6+j*.092, height=y+.33+.2*rand(j);
        const n=j%3===0?5+Math.floor(rand(j+17)*6):3;
        let x=u,h=height;
        for(let k=0;k<n;k++){
          const i=j*32+k,drift=.06*Math.sin(i*1.3+y),d=k%2?1:-1;
          const t=k===0?.29:.401;
          leaf(x,h,t,d*(.074+rand(i)*.108),.05-.17*rand(i+2),.295,rand(i+4)>.4?0x496120:0x81923f);
          leaf(x,h,t,drift,-.122,.24,0x465524);
          if(k<2&&rand(i+14)>.32)for(let l=0;l<5;l++) {
            const a=l*1.257+j;
            leaf(x,h+.01,t+.064,.065*Math.cos(a),.065*Math.sin(a),.47,l%2?0xe6597e:0xb51c55);
          }
          x+=drift; h-=.071;
        }
      }
    }
    stats.windows++;
  }
  const facades=[
    // axis, plane, outward sign, sill, centres, seed
    ['z',8,1,5.36,[24.5,27.6,30.7,33.8],0],
    ['z',32,-1,5.06,[24.7,28.4,31.5,35.4],1],
    ['x',8,1,4.8,[16,19],3],['x',8,1,6.12,[23.4,26.6,29.8,32.7],1],
    ['x',5,1,4.98,[36,40,44,48,52,56,60,64],0],
    ['x',18,-1,2.38,[35.7,38.45,57.75,61,64.2],1],
    ['x',17.7,-1,2.65,[42.4,53.7],2],
    ['z',40,1,3.08,[20.4,23.4,27,30.4,34.4],2],
    ['z',56,-1,3.57,[20.4,24,28,32,35.6],0],
    ['z',38,1,1.15,[50.3,54.1],3],['z',60,-1,1.24,[50.3,54.1,58.7],0],
    ['z',42,1,2.84,[64.6,68,72,75.5,79.2],1],
    ['z',58,-1,3.51,[64.6,68.1,71.4,74.6],0],
    ['x',82.3,1,4.69,[44,56],1],['x',82,1,4.8,[36,39.5],3],
    ['x',95,-1,7.54,[50,54,58,62],0],
    ['x',87,-1,5.3,[24.1,28,32],4],
    ['z',70,1,5.69,[61,65,69,73],2],['z',92,-1,5.4,[60,64,67],0],
    ['z',92,-1,6.7,[71,75,79,82.5],1],['x',84,-1,6,[73,76.6,80,83.5,86.6],1],
    ['z',86,-1,2.89,[10,14,18.5],0],
  ];
  for(const [axis,plane,side,y,centres,seed] of facades) {
    const w=wall(axis,plane,side);
    centres.forEach((s,j)=>windowBay(w,s,y,seed+j));
  }
  // The arcade is crowned with timber outriggers and a strip of ceramic tile.
  for(const side of [-1,1]){
    const w=wall('z',side>0?12.2:11,side);
    w.panel(blue,23.96,4.04,.001,43.24,4.34,.064);
    w.strip(24,43.2,4.19,.247,.069);
    w.panel(timber,23.86,4.4,-.1,43.34,4.55,.26);
    for(let j=0;j<6;j++) {
      const s=24.6+3.6*j;
      for(const y of [.4,2.08]){
        w.panel(blue,s-.59,y,.003,s+.59,y+.12,.072);
        w.panel(brass,s-.59,y+.12,.002,s+.59,y+.16,.052);
      }
      w.panel(0xffebc5,s-.6,1.93,0,s+.6,2.06,.1,'cutStone');
    }
  }
  for(let j=0;j<32;j++)box(timber,10.48,4.52,24+j*.61,12.72,4.68,24.12+j*.61);
  box(clay,10.58,4.68,23.83,12.62,4.78,43.37);
  box(0xe38a49,10.51,4.77,23.78,12.69,4.84,43.42);

  // The guardhouse stays open across its single window and both ramp exits.
  for(const side of [-1,1]){
    const w=wall('x',side<0?38:38.3,side);
    w.panel(timber,27,3.39,0,31,3.5,.16);
    w.panel(blue,27,4.5,0,31,4.64,.14);
    for(const x of [27.11,30.89]) w.panel(timber,x-.09,3.5,0,x+.09,4.5,.10);
    w.strip(26.08,31.92,4.91,.21,.025);
    if(side>0) w.sign('plan',26.69,4,.84,.58);
  }
  for(const [x,side] of [[26,-1],[26.3,1],[31.7,-1],[32,1]]) {
    const w=wall('z',x,side);
    w.panel(timber,40.48,2.5,0,40.6,4.91,.094);
    w.panel(timber,43.4,2.5,0,43.52,4.91,.094);
    w.panel(timber,40.46,4.9,0,43.56,5.12,.11);
    w.sign(side===-1?'customs':'schedule',39.46,4.03,1.81,side===-1?.68:1.1);
    for(const h of [2.88,4.88])w.panel(blue,38.34,h,0,40.43,h+.085,.03);
  }
  wall('x',43.7,-1).sign('plan',29.5,3.91,2.36,1.48);
  for(let k=0;k<6;k++)box(timber,26.32+k,5.06,38.3,26.45+k,5.2,43.7);
  for(const z of [37.66,44.21])box(blue,25.65,5.37,z,32.35,5.57,z+.13);
  for(const x of [25.68,32.17])box(blue,x,5.37,37.79,x+.15,5.57,44.21);
  for(let k=0;k<12;k++)box(timber,26+k*.52,5.12,37.55,26.11+k*.52,5.24,37.99);
  // Cut stone course, inset medallions and glazed stringers along the viaduct.
  for(const side of [-1,1]){
    const w=wall('x',side===1?48:40,side);
    for(const y of [1.04,3.08]) {
      w.panel(0xffe0b3,38,y-.1,-.01,60,y+.075,.13,'cutStone');
      w.panel(blue,38,y+.075,0,60,y+.14,.095);
    }
    for(const x of [39.65,43.6,54.4,58.35]){
      w.panel(0xffe1b5,x-.44,1.19,0,x+.44,2.93,.1,'cutStone');
      w.panel(blue,x-.28,1.46,.1,x+.28,2.7,.14);
      for(const d of [-.28,.28]) {
        beam(brass,w.pt(x-.247,2.08+d,.17),w.pt(x,2.08,.17),.046);
        beam(brass,w.pt(x+.247,2.08+d,.17),w.pt(x,2.08,.17),.046);
      }
    }
    w.strip(38.12,59.88,3.91,.225,.03);
    w.sign('under',49,2.05,3.9,1.43,.047);
    const inner=wall('x',side===1?47.6:40.4,-side);
    inner.strip(38.02,59.98,4.04,.15,.019);
    for(let j=0;j<22;j++)w.panel(0xffedcd,38.004+j,4.3,-.41,38.996+j,4.34,.055,'cutStone');
  }
  // Riveted, inset panels on both faces of the existing fixed steel leaves.
  for(const side of [-1,1]){
    const w=wall('x',38+side*.05,side);
    for(const [x,sgn] of [[46.54,1],[49.21,-1]]){
      for(const y of [-1.6,-.4]){
        w.panel(blue,x-.6,y-.53,.002,x+.6,y+.53,.026);
        for(let j=0;j<6;j++)w.panel(0x38a6a2,x-.56+j*.19,y-.49,.026,x-.4+j*.19,y+.49,.036,'crateWood');
      }
      for(const y of [-2.2,-1,.2]){
        w.panel(0x524132,x-.605,y-.075,.032,x+.605,y+.075,.069);
        for(let j=0;j<5;j++){
          const p=x-.52+.26*j;
          mesh.cylinder('enamel','z',w.pt(p,y,.078),.056,.02,12,{tint:dark});
          mesh.cylinder('enamel','z',w.pt(p,y,.097),.035,.028,6,{tint:brass});
        }
        for(const d of [-1,1]){
          const u=x+d*.52;
          mesh.poly('enamel',[w.pt(u-.119,y,.075),w.pt(u,y-.128,.075),w.pt(u+.119,y,.075),
            w.pt(u,y+.128,.075)],w.normal,{tint:brass});
        }
      }
      const u=x+sgn*.406;
      w.panel(dark,u-.103,-1.573,.036,u+.103,-1.069,.064);
      for(const y of [-1.49,-1.14])w.panel(brass,u-.035,y-.04,.035,u+.035,y+.04,.122);
      w.panel(brass,u-.028,-1.49,.122,u+.028,-1.14,.166);
      for(const y of [-2.36,.34])w.panel(0x235355,x-.601,y-.082,.002,x+.601,y+.088,.03);
    }
  }
  const north=wall('x',37.7,-1);
  north.sign('under',47.88,1.53,3.24,1.14);
  north.strip(40.1,55.9,2.78,.22,.04);
  wall('x',5,1).sign('terminal',48,2.91,3.25,1.22);
  for(const d of [-1,1]){
    const w=wall('x',32.3+1.06*d,d);
    w.art('waybill',16.32,1.285,.68,.247,.039);
    const strap=wall('x',32.3+.925*d,d);
    strap.sign('cargo',19.5,1.685,1.05,.389,.045);
  }
  for(const [z,side,start,end,y] of [[5,1,34,66,4.64],[95,-1,34,66,7.16]]){
    const w=wall('x',z,side);
    w.panel(blue,start,y-.15,.34,end,y+.15,.39);
    w.strip(start,end,y,.22,.394);
    for(let x=36;x<66;x+=4) {
      if(z===5&&x===48)continue;
      for(const d of [-.78,.78])w.panel(timber,x+d-.04,y-2.89,.004,x+d+.04,y-.94,.10);
      w.panel(dark,x-.75,y-2.85,.006,x+.75,y-.99,.04);
      for(let k=0;k<8;k++)w.panel(blue,x-.74,y-2.81+.22*k,.04,x+.74,y-2.63+.22*k,.09);
      w.panel(cream,x-.93,y-3.01,.001,x+.93,y-2.84,.18);
    }
  }
  for(const x of [44,56]) wall('x',82.3,1).sign(x===44?'arrowB':'arrowA',x,4.1,1.75,.66);
  for(const x of [42.3,53.7]) wall('x',17.7,-1).sign(x<48?'northB':'northA',x,1.81,1.72,.65);
  wall('x',22.3,1).sign('west',23,4.78,3.14,1.13);
  wall('z',14,1).sign('customs',15.6,3.42,4.2,1.53,.125);
  wall('z',68,-1).sign('bridge',42.67,5.23,4.11,1.5);
  wall('x',45.7,-1).strip(9.45,18.55,5.36,.155,.075);
  wall('x',46.3,1).sign('bay2',10.14,2.04,1.48,1.48);
  // Container labels remain clear of braces and corners on each timber stack.
  for(const b of layout.boxes) if(b.material==='crateWood'){
    const [x,y,z]=b.min,[r,h,t]=b.max;
    for(const [face,side] of [[z,-1],[t,1]])wall('x',face,side).art('waybill',x+(r-x)*.26,h-.29,Math.min(.42,(r-x)*.23),.146,.01);
  }
  drydockRoofline(detail);
}

// Silhouettes above the closed lots. All tower bases are on existing roofs,
// away from the accessible landing. Cable runs sag between fixed eyelets.
function drydockRoofline({wall,mesh,box,beam}) {
  const teal=0x175c60,brass=0xd69948,iron=0x293639,clay=0xbc643d;
  for(const [x,y,z,h] of [[4,9.5,32,4.1],[29,11.5,4,3.4],[38,5.5,21,3.55],[62,9.5,72,3.9],[96,11.5,78,2.91]]){
    const top=y+h;
    mesh.box('plaster',x-1.56,y,z-1.55,x+1.56,top,z+1.55);
    for(const side of [-1,1])for(const axis of ['z','x']){
      const centre=axis==='x'?x:z;
      const w=wall(axis,axis==='x'?z+side*1.55:x+side*1.56,side);
      w.panel(iron,centre-1.21,top-2.25,0,centre+1.21,top-.61,.04);
      for(let j=-3;j<=3;j++)w.panel(0xf3d698,centre+.36*j-.056,top-2.25,.04,centre+.36*j+.056,top-.61,.21);
      w.strip(centre-1.53,centre+1.53,top-.32,.206,.04);
    }
    box(clay,x-1.8,top,z-1.8,x+1.8,top+.14,z+1.8);
    box(brass,x-1.92,top+.14,z-1.92,x+1.92,top+.24,z+1.92);
    for(let j=0;j<6;j++)box(teal,x-1.59+.61*j,top+.24,z-1.64,x-1.49+.61*j,top+.42,z+1.64);
  }
  function wire(a,b,sag){
    const point=t=>a.map((v,k)=>v+(b[k]-v)*t-(k===1?4*t*(1-t)*sag:0));
    for(let j=0;j<12;j++)beam(iron,point(j/12),point((j+1)/12),.028);
    for(const p of [a,b])mesh.cylinder('enamel','y',p,.095,.24,8,{tint:iron});
  }
  for(const [a,b,sag] of [
    [[8,7.94,30],[32,7.54,32],1.45],[[8,7.58,30],[32,7.16,32],1.7],
    [[40,7.12,25],[56,6.6,26],1.31],[[42,5.3,73],[58,6,73],.84],
    [[39,6.85,5],[38,5.27,18],.86],[[66,5.14,16.5],[68,6.71,22],.51],
    [[70,8.71,66],[92,7.09,66],1.54],[[70,8.46,66],[92,6.87,66],1.77],
    [[34,7.41,87],[33,7.42,82],.5]
  ]) wire(a,b,sag);
  // A steel water tank on a braced trestle, and the lattice loading crane.
  for(const [x,y,z] of [[59.6,7.8,27],[94.9,7.5,63],[11,7.5,14]]) {
    for(const d of [-1,1]){
      for(const e of [-1,1])box(iron,x+d*1.03-.08,y,z+e*1.03-.08,x+d*1.03+.08,y+2.76,z+e*1.03+.08);
      for(const k of [-1,1])beam(iron,[x+k,y,z+d],[x-k,y+2.72,z+d],.081);
    }
    mesh.cylinder('enamel','y',[x,y+4.12,z],1.55,2.83,32,{tint:teal});
    for(const h of [2.78,3.24,4.91,5.51])mesh.cylinder('enamel','y',[x,y+h,z],1.59,.112,32,{tint:h>4?brass:iron});
    mesh.cylinder('enamel','y',[x,y+5.63,z],1.66,.15,32,{tint:iron});
    mesh.cylinder('enamel','y',[x+1.24,y+1.57,z],.11,3.14,10,{tint:clay});
  }
  // Off-map quayside machinery, clear of the north sheds.
  const gold=0xd48225;
  for(const x of [85,88]) for(const z of [-23,-20]){
    box(gold,x-.2,-.1,z-.2,x+.2,20,z+.2);
    for(let j=0;j<7;j++){
      if(x===85)beam(gold,[85,j*2.8,z],[88,2.8+j*2.8,z],.206);
      if(z===-23)beam(gold,[x,j*2.8,-23],[x,2.8+j*2.8,-20],.206);
    }
  }
  box(iron,84.3,19.6,-23.9,88.7,20.2,-19.1);
  box(gold,83.1,20.2,-20.9,85.6,22.47,-19.1);
  box(0x274750,83.2,20.82,-19.1,85.48,22.27,-19.06);
  for(const z of [-22.55,-20.45]){
    for(const h of [22.6,24.63])box(gold,56,h,z-.095,97,h+.21,z+.095);
    for(let j=0;j<20;j++)beam(gold,[56+j*2.05,22.72+2*(j%2),z],[58.05+j*2.05,24.72-2*(j%2),z],.145);
    for(const x of [84,89])beam(gold,[x,20.1,z],[86.5,29.2,z],.24);
    for(const x of [56,71,97])beam(iron,[x,24.75,z],[86.5,29.1,z],.075);
    for(const x of [65,68])beam(iron,[x,22.71,z],[x,17.91,z],.049);
  }
  box(iron,93,20.5,-23,97,22.6,-20);
  box(gold,64.5,17.45,-22.72,68.5,17.96,-20.28);
}

export { drydockArchivolt, drydockDetailKit, drydockDistrict };
