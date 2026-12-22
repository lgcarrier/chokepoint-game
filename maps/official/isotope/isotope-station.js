import { isotopePlantEquipment } from './isotope-machinery.js';

// The new details use the station's existing three batches (fixed, section,
// roof). In particular, lifting the roof also lifts the crane and its rigging.
function isotopeStation(layout,main,upper,roof,kit) {
  const {darkSteel:iron,zinc,paint,oxide,yellow,ink,copper,amber,ice}=kit;
  const {box,beam}=main;
  // Face-on local coordinates. +u is screen right when facing the panel.
  function elevation(draw,axis,plane,sign) {
    const along=axis==='x',normal=along?[0,0,sign]:[sign,0,0];
    const point=(u,y,d)=>along?[u,y,plane+sign*d]:[plane+sign*d,y,u];
    function block(mat,u,v,y,h,d=0,t=.08){
      const a=point(u,y,d),b=point(v,h,d+t);
      draw.box(mat,Math.min(a[0],b[0]),y,Math.min(a[2],b[2]),Math.max(a[0],b[0]),h,Math.max(a[2],b[2]));
    }
    function panel(id,u,y,w,h,d,shade=1) {
      const dx=(along?sign:-sign)*w*.5;
      const [a,b,c,e]=kit.charts[id];
      draw.face(kit.instruments,[point(u-dx,y-h/2,d),point(u+dx,y-h/2,d),
        point(u+dx,y+h/2,d),point(u-dx,y+h/2,d)],normal,shade,[[a,b],[c,b],[c,e],[a,e]]);
    }
    function windows(lo,hi,bottom,top,count,warm) {
      const step=(hi-lo)/count;
      block(iron,lo-.08,hi+.08,bottom-.08,top+.08,0,.05);
      block(zinc,lo-.16,hi+.16,bottom-.115,bottom-.035,.015,.23);
      block(iron,lo-.15,hi+.15,top,top+.12,0,.29);
      for(let j=0;j<count;j++){
        const x=lo+(j+.5)*step,dim=(j+Math.floor(lo))%5===0;
        panel(dim?'night':warm?'honey':'sea',x,(top+bottom)/2,step,top-bottom,.06,dim?.48:1);
        block(iron,x-.022,x+.022,bottom,top,.06,.047);
      }
      for(let j=0;j<=count;j++){
        const at=lo+step*j;
        block(zinc,at-.045,at+.045,bottom-.05,top+.04,.045,.13);
      }
      const mid=bottom+(top-bottom)*.68;
      block(iron,lo,hi,mid-.028,mid+.028,.065,.065);
    }
    function bank(lo,y,n) {
      for(let j=0;j<n;j++){
        const at=lo+j*1.04;
        block(iron,at,at+1.02,y,y+1.67,0,.065);
        block(paint,at+.035,at+.975,y+.04,y+1.63,.06,.047);
        panel('bay'+j%4,at+.51,y+1.17,.86,.43,.11);
        for(let i=0;i<5;i++)block(iron,at+.20,at+.83,y+.14+i*.071,y+.174+i*.071,.105,.018);
        block(zinc,at+.09,at+.128,y+.53,y+.81,.105,.044);
        block(j%3?ice:amber,at+.74,at+.93,y+1.5,y+1.54,.11,.02);
      }
    }
    return {block,panel,windows,bank,point};
  }
  // A local return above each kickplate. Trim runs carry the authored slope
  // and storey of walkways, trench walls and both sides of the west screen.
  for(const w of layout.boxes){
    if(w.kind!=='wall'||w.render===false)continue;
    const [x,y,z]=w.min,[ex,ey,ez]=w.max,along=ex-x>ez-z;
    const axis=along?'x':'z',a=along?x:z,b=along?ex:ez;
    const edge=w.id.startsWith('edge-'),low=w.id.startsWith('west-screen');
    const draw=w.id.startsWith('hall-south')?upper:main;
    for(const sign of [-1,1]){
      const plane=(sign>0?w.max:w.min)[along?2:0],wall=elevation(draw,axis,plane,sign);
      const extra=(w.trimRuns||[]).filter(r=>r.side===sign&&r.axis===axis);
      function band(start,end,y0,y1){
        // The ramp meets a second, flush brush at grade. Continue the
        // band across the seam instead of tapering it to zero at the top.
        const ramp=w.id.startsWith('core-west')&&y0!==y1;
        const h=ramp?.68:Math.min(ey-Math.max(y0,y1)-.08,edge?.81:low?.68:1.23);
        if(h<.51||end-start<.25)return;
        const p=wall.point,normal=along?[0,0,sign]:[sign,0,0];
        const strip=(mat,f,g,off)=>draw.face(mat,[p(start,y0+f,off),p(end,y1+f,off),
          p(end,y1+g,off),p(start,y0+g,off)],normal);
        strip(edge?kit.darkConcrete:paint,.35,h,.009);
        strip(y0<0||edge?yellow:ink,h,h+.053,.011);
        strip(iron,.343,.389,.025);
      }
      if(w.id.startsWith('hall-west')&&sign<0)band(53,b,y,y);
      else if(!extra.length||y===0)band(a,b,y,y);
      for(const r of extra)band(r.start,r.end,r.y0,r.y1);
      if(edge&&b-a>2.5) {
        wall.block(iron,a,b,ey-.145,ey-.068,.044,.04);
        for(let i=a+.63;i<b-.26;i+=4.8){
          wall.block(iron,i-.085,i+.085,.36,ey-.06,.024,.048);
          wall.block(amber,i-.053,i+.053,1.37,1.64,.073,.008);
        }
      }
    }
  }
  // Mount door equipment on the jambs and lintel, never inside an opening.
  for(const d of layout.doors)for(const side of [-1,1]){
    const draw=d.id.startsWith('hall-south')?upper:main;
    const {block}=elevation(draw,d.axis,d.plane+.21*side,side);
    const {start:a,end:b,top:y,bottom:f}=d,mid=(a+b)*.5;
    const cold=d.style==='hut'||d.style==='gallery'||d.style==='armored';
    const lamp=cold?ice:amber;
    for(const edge of [a-.19,b+.02]){
      block(iron,edge,edge+.17,f,y+.24,.047,.087);
      block(zinc,edge+.05,edge+.12,f+.23,y+.08,.136,.027);
      for(let i=0;i<4;i++)block(yellow,edge,edge+.17,f+.25+i*.31,f+.4+i*.31,.165,.019);
    }
    block(iron,a-.2,b+.2,y+.15,y+.27,.05,.15);
    block(cold?paint:oxide,a-.18,b+.18,y+.055,y+.16,.064,.148);
    block(iron,mid-.68,mid+.68,y+.1,y+.28,.20,.11);
    block(lamp,mid-.58,mid+.58,y+.136,y+.204,.31,.011);
  }

  const south=elevation(upper,'x',53.79,-1),north=elevation(main,'x',26.21,1);
  const west=elevation(main,'z',32.21,1),east=elevation(upper,'z',61.79,-1);
  south.windows(33.35,44.85,6,8.18,4,true);south.windows(49,60.4,6,8.18,4,false);
  south.panel('A',47,6.9,3.35,1.69,.066);south.bank(46.2,.47,4);
  north.windows(33.45,47.45,6.08,8.17,5,false);north.windows(55.1,60.6,6.08,8.17,2,false);
  north.panel('A',39.18,2.42,2.89,1.45,.055);
  west.windows(33.48,45.31,5.82,8.18,4,true);
  west.windows(47.28,52.1,5.82,8.18,2,true);
  east.windows(27.94,41.7,6.28,8.18,5,false);east.windows(47.7,52.25,6.28,8.18,2,false);
  east.bank(46.6,.4,4);
  for(const wall of [west,east])for(const at of [27.3,32.76,46.52,52.74]){
    wall.block(iron,at-.15,at+.15,0,9.44,0,.155);
    wall.block(paint,at-.21,at+.21,.13,9.29,.159,.07);
    for(const h of [1.45,4.07,8.11])wall.block(zinc,at-.23,at+.23,h,h+.155,.206,.04);
  }
  // Stiffened girders, cross bracing and the bridge crane on its two rails.
  function truss(x0,x1,y,z,n,drop) {
    roof.box(iron,x0,y-drop,z-.072,x1,y-drop+.11,z+.072);
    roof.box(zinc,x0,y-.11,z-.065,x1,y,z+.065);
    for(let i=0;i<n;i++){
      const step=(x1-x0)/n,x=x0+i*step;
      roof.beam(iron,[x,i%2?y-.07:y-drop+.05,z],[x+step,i%2?y-drop+.05:y-.07,z],.057);
    }
  }
  for(const z of [27.2,32.6,46.2,52.7])truss(32.23,61.81,8.88,z,20,.83);
  for(const x of [32.8,61.2]){
    roof.box(iron,x-.19,7.81,26.23,x+.19,8.09,53.78);
    roof.box(zinc,x-.09,8.09,26.23,x+.09,8.17,53.78);
    for(const z of [27.2,32.6,46.2,52.7])
      roof.beam(iron,[x<47?32.23:61.77,7.01,z],[x,7.9,z],.11);
  }
  for(const z of [35.25,37.15]){
    roof.box(yellow,32.52,8.2,z-.16,61.45,8.92,z+.16);
    for(const y of [8.18,8.89])roof.box(iron,32.49,y,z-.23,61.5,y+.09,z+.23);
    for(let x=33.1;x<61.4;x+=1.56)roof.box(oxide,x-.05,8.25,z-.2,x+.05,8.94,z+.2);
    elevation(roof,'x',z,z>36?1:-1).panel('lift',46.7,8.57,3.35,.59,.209);
  }
  roof.box(oxide,49.95,7.73,34.86,52.8,8.31,37.52);
  roof.beam(iron,[50.39,7.64,36.2],[52.26,7.64,36.2],.34,.34,18);
  for(const x of [50.7,51.99])for(const z of [36.06,36.34])
    roof.beam(iron,[x,7.65,z],[51.34+(x-51.34)*.31,6.51,z],.026);
  roof.box(yellow,50.98,6.23,35.96,51.7,6.68,36.44);
  for(let i=0;i<9;i++){
    const hook=j=>[51.34+.185*Math.sin(j*.51),6.08+.185*Math.cos(j*.51),36.2];
    roof.beam(iron,hook(i),hook(i+1),.05,.05,6);
  }
  for(const x of [38.4,55.6])for(const z of [28.2,43.8,50.25]){
    for(const side of [-1,1])roof.beam(iron,[x+side*.74,9.51,z],[x+side*.74,7.72,z],.022);
    roof.box(iron,x-1,7.56,z-.17,x+1,7.77,z+.17);
    roof.box(ice,x-.93,7.49,z-.126,x+.93,7.57,z+.126);
  }
  // The balcony is carried by triangular brackets against the concrete.
  for(const x of [37.5,40.9,47.2,51.2,55.2,59.9]){
    box(iron,x-.09,4.06,26.2,x+.09,4.3,30);
    beam(iron,[x,2.64,26.19],[x,4.16,29.86],.081);
  }
  for(const z of [31,34.1,36.6,42.1,46.8,50.45]){
    box(iron,58,4.06,z-.09,61.82,4.3,z+.09);
    beam(iron,[61.81,2.64,z],[58.1,4.16,z],.081);
  }
  box(iron,36,4.07,29.94,58,4.34,30.03);
  box(yellow,36,4.28,30.03,58,4.375,30.06);
  box(iron,57.95,4.07,30,58.1,4.34,51);
  box(yellow,57.93,4.28,30,57.95,4.375,51);
  isotopeServiceRooms(layout,main,roof,kit,elevation,truss);
  isotopePlantEquipment(layout,main,kit,elevation);
}

function isotopeServiceRooms(layout,main,roof,kit,elevation,truss) {
  const {box,beam}=main;
  const {darkSteel:iron,zinc,paint,oxide,yellow,amber,ice,copper}=kit;
  const wall=(axis,plane,side)=>elevation(main,axis,plane,side);
  // Support the long overhangs from the retaining walls. A diagonal
  // cantilever keeps the whole width of the west lane open.
  for(const z of [26.58,33.38,40.22,47.32,54.76,61.44]){
    for(const [start,end,base] of [[9.92,15.94,2.09],[24.04,31.89,1.13]]){
      roof.box(iron,start-.115,base,z-.115,start+.115,5.41,z+.115);
      roof.box(oxide,start-.123,base+.14,z-.127,start+.123,base+.61,z+.127);
      roof.beam(iron,[start,3.54,z],[start+3.55,5.29,z],.103);
      roof.box(iron,start-.12,5.21,z-.092,end,5.50,z+.092);
      roof.box(zinc,start-.12,5.18,z-.14,end,5.24,z+.14);
    }
  }
  for(const x of [10.09,15.93,24.09,31.86]){
    roof.box(iron,x-.095,5.18,26,x+.095,5.69,62);
    roof.box(yellow,x-.108,5.46,26,x+.108,5.58,62);
    for(const z of [30.4,43.2,57.6])roof.box(ice,x-.073,5.12,z-1.08,x+.073,5.185,z+1.08);
  }
  const west=wall('z',31.79,-1);
  west.windows(34.1,45.36,2.34,4.35,4,false);
  west.bank(47.2,.49,3);
  west.panel('B',29.37,.075,3.24,1.62,.05);
  // Lower routes. Collars sit on the pipe and the rails above it tie
  // back to the slab. Neither the vent nor the decon observation is covered.
  function run(x0,x1,z,y,materials,rad,step,ceiling) {
    for(const [j,m] of materials.entries()){
      const at=z+j*step;
      beam(m,[x0,y,at],[x1,y,at],rad,rad,12);
      for(let x=x0+.64;x<x1-.15;x+=3.64){
        beam(zinc,[x,y,at],[x+.09,y,at],rad+.035,rad+.035,12);
        beam(iron,[x+.05,y+rad,at],[x+.05,ceiling,at],.032);
      }
    }
  }
  run(32.18,61.84,28.24,-.91,[paint,copper,zinc],.159,.48,-.38);
  run(32.18,61.84,50.38,-.92,[oxide,zinc],.192,.56,-.38);
  run(62.11,79.85,30.66,-1.23,[copper,paint],.145,.41,-.38);
  run(62.11,79.85,34.17,-1.12,[zinc,oxide],.111,.27,-.38);
  for(const [at,side] of [[30.21,1],[34.79,-1]]){
    const panel=wall('x',at,side);
    for(let x=62.58;x<75;x+=3.92){
      panel.block(iron,x,x+.16,-5,-.39,.016,.095);
      panel.block(zinc,x+.032,x+.126,-4.48,-1.36,.115,.037);
      panel.block(amber,x+.028,x+.132,-3.43,-2.94,.154,.014);
      box(iron,x,-.76,30.24,x+.15,-.38,34.75);
    }
    panel.block(oxide,62.36,74.7,-2.13,-2,.016,.032);
    panel.block(iron,62.36,74.7,-2.29,-2.18,.016,.072);
  }
  wall('x',30.21,1).bank(68.04,-4.48,2);
  wall('z',79.79,-1).panel('B',32.46,-2.83,2.77,1.38,.056);
  wall('x',26.21,1).bank(44.2,-4.59,6);
  wall('x',26.21,1).panel('B',54.4,-2.87,3.8,1.9,.075);
  wall('x',53.79,-1).bank(37.5,-4.57,4);
  wall('x',53.79,-1).bank(51.6,-4.57,4);
  wall('x',20.21,1).bank(35.59,-4.58,4);
  wall('z',42.29,-1).panel('B',23.34,-2.78,3,1.5,.07);
  for(const x of [35.28,42.76,51.02,59.63])for(const z of [32.2,41.7,48.8]){
    if(x>50&&x<52&&z>40)continue;
    box(iron,x-.12,-.62,z-3.21,x+.12,-.38,z+3.21);
    box(ice,x-.061,-.669,z-.88,x+.061,-.615,z+.88);
  }
  for(const [x,z] of [[33.1,35.1],[33.1,44.7],[33.1,49.4],[61.24,39.2],[61.24,46.8]]){
    box(iron,x-.15,-.82,z-.29,x+.15,-.38,z+.29);
    box(amber,x-.116,-.93,z-.24,x+.116,-.82,z+.24);
  }
  // Zinc ties, recessed riser lighting and a stripe follow the actual
  // grade of Secret, decon and the ramp. Their caps stay below the deck.
  for(const r of layout.ramps.filter(r=>r.id==='secret-stairs'||r.id==='decon-stairs'||r.id==='west-ramp')){
    const alongX=r.axis==='x',start=r.min[alongX?0:2],end=r.max[alongX?0:2];
    for(const s of [-1,1]){
      const plane=(s>0?r.min:r.max)[alongX?2:0]+s*.214;
      const side=wall(r.axis,plane,s);
      for(let u=start+1.54;u<end-1.02;u+=2.76){
        const y=r.ya+(r.yb-r.ya)*(u-start)/(end-start)+.72;
        if(y>-.22&&r.id!=='west-ramp')continue;
        side.block(iron,u-.28,u+.28,y-.105,y+.105,.022,.052);
        side.block(amber,u-.22,u+.22,y-.045,y+.05,.075,.009);
      }
    }
  }

  // Dispatch, distribution boards and freight bays share the same modular
  // framing. The tall middle section over the entrance is kept clear.
  const front=wall('x',62.21,1),back=wall('x',77.79,-1);
  front.windows(32.8,39.5,2.82,4.84,3,true);front.windows(44.56,51.42,2.82,4.84,3,false);
  front.panel('A',36.38,1.94,2.56,1.28,.076);
  front.bank(45.21,.42,5);front.bank(55.56,.42,2);
  back.windows(27.2,39.66,2.86,4.68,5,false);back.windows(48,57,2.86,4.68,4,true);
  wall('z',26.21,1).bank(65,.46,5);
  wall('z',57.79,-1).windows(64,76.52,2.4,4.66,5,false);
  wall('z',57.79,-1).panel('04',70.26,1.54,3.11,1.48,.057);
  for(const z of [63.16,67.89,73.51,77.14])truss(26.19,57.81,5.8,z,19,.62);
  for(const x of [27.9,55.75]){
    roof.box(iron,x-.49,4.83,62.2,x+.49,5.32,77.84);
    for(let z=62.55;z<77.66;z+=1.87)roof.box(zinc,x-.53,4.8,z,x+.53,5.5,z+.062);
  }
  // Narrow control rooms have sheet walls of their own (.16 m thick).
  wall('z',47.92,-1).panel('scope',56.23,2.04,2.34,1.17,.044);
  wall('z',38.08,1).bank(55.01,.44,4);
  wall('z',50.08,1).bank(55.07,.44,4);
  wall('z',57.92,-1).panel('A',57.47,1.89,2.86,1.43,.063);
  for(const [x,z] of [[43,58],[54,58]]){
    roof.box(iron,x-1.05,3.2,z-.19,x+1.05,3.41,z+.19);
    roof.box(ice,x-.96,3.14,z-.12,x+.96,3.21,z+.12);
  }
  for(let j=0;j<4;j++){
    const x=45.368+j*.54;
    wall('x',56.84,1).panel(j===2?'scope':'bay'+j,x,.815,.417,.27,.008);
  }
  wall('x',25.79,-1).bank(35.1,.44,5);
  wall('x',25.79,-1).panel('A',59.27,2.8,3.22,1.61,.057);
  wall('x',16.21,1).windows(35.3,48.6,4.64,6.49,5,false);
  wall('x',16.21,1).windows(50,64.55,4.64,6.49,5,true);
  for(const z of [17.46,22.86])truss(34.2,65.81,7.4,z,17,.71);
  const dock=wall('x',12.21,1);
  dock.windows(67.45,79.94,2.62,4.42,5,true);
  for(const x of [80.46,87.4]){
    dock.block(iron,x,x+.137,.02,3.91,0,.128);
    for(let i=0;i<5;i++)dock.block(yellow,x,x+.137,.25+i*.34,.42+i*.34,.128,.012);
  }
  dock.block(iron,80.46,87.54,3.76,3.96,.014,.16);
  dock.block(amber,83.3,84.7,3.82,3.9,.176,.012);
  wall('x',12.21,1).bank(73.5,.45,5);
  wall('z',89.79,-1).panel('G',19,2.36,4,2,.085);
  wall('x',25.79,-1).bank(68.1,.44,5);
  for(const z of [13.41,18.87,24.57])truss(66.2,89.79,4.99,z,14,.67);
  run(66.18,89.8,16.52,4.14,[copper,paint],.135,.42,5);
  run(26.2,57.81,75.15,4.72,[zinc,paint],.155,.44,5.8);

  // Exterior elevations. Insulated ducts with return ends, louvred penthouses,
  // roofline warning lamps and striped exhaust stacks above the cooling plant.
  function parapet(axis,plane,side,a,b,y) {
    const e=elevation(roof,axis,plane,side);
    e.block(iron,a,b,y-.13,y+.37,-.15,.33);
    e.block(zinc,a,b,y+.32,y+.45,-.22,.49);
    e.block(paint,a,b,y-.38,y-.14,-.05,.14);
    for(let u=a+.81;u<b-.95;u+=4.5){
      e.block(iron,u-.36,u+.36,y-.37,y-.17,.08,.14);
      e.block(ice,u-.27,u+.27,y-.34,y-.25,.226,.013);
    }
  }
  parapet('x',78.21,1,25.84,58.16,5.8);
  parapet('x',15.79,-1,33.86,66.04,7.4);
  parapet('z',62.21,1,26,54,9.5);
  parapet('z',58.21,1,62,78,5.8);
  const fence=wall('x',78.21,1);
  fence.windows(27.18,39.89,3.02,4.9,5,true);fence.windows(47.88,56.89,3.02,4.9,4,false);
  wall('x',84.21,1).panel('04',44.19,1.58,4,1.99,.047);
  wall('z',58.21,1).windows(63.61,76.51,3,4.88,5,true);
  wall('z',62.21,1).windows(27.38,41.31,6.12,8.48,5,true);
  wall('z',62.21,1).windows(47.18,52.81,6.12,8.48,2,true);
  const apron=wall('x',15.79,-1);
  apron.windows(35.39,47.63,4.71,6.53,5,true);apron.windows(50.66,64.61,4.71,6.53,5,true);
  apron.bank(56.58,.41,4);
  wall('x',26.21,1).panel('G',86.92,2.16,3.02,1.48,.039);
  for(const [x,y,z,w] of [[33,6.07,73,8],[52,6.07,66,6],[39,7.67,21,5],[60,7.67,19,7],
    [58,9.77,31,6],[53,9.77,49,11],[22,4.77,17,8]]){
    roof.box(iron,x-w/2,y,z-1.31,x+w/2,y+1.88,z+1.31);
    roof.box(zinc,x-w/2-.16,y+1.89,z-1.42,x+w/2+.16,y+2.02,z+1.42);
    for(const s of [-1,1]){
      const f=elevation(roof,'x',z+1.31*s,s);
      for(let i=0;i<8;i++)f.block(paint,x-w/2+.14,x+w/2-.14,y+.18+.19*i,y+.29+.19*i,0,.138);
      for(let i=x-w/2+.24;i<x+w/2;i+=1.18)f.block(zinc,i,i+.065,y,y+1.88,.12,.069);
    }
    roof.box(amber,x-w*.44,y+2.02,z-.13,x-w*.44+.21,y+2.28,z+.13);
  }
  for(const [x,y,z,h] of [[35.1,9.77,47.51,12],[38.5,9.77,47.51,10.47],[62.41,7.67,22.86,6.12]]){
    const ring=(m,f,t,r)=>roof.lathe(m,x,y,z,[[f,r],[t,r]],22);
    roof.lathe(paint,x,y,z,[[0,1.36],[1.48,1.32],[2.12,.83],[h,.68]],24);
    for(const level of [.18,.43,.69,.89])ring(zinc,level*h,level*h+.09,.89-level*.159);
    for(const level of [.65,.81,.95])ring(oxide,level*h,level*h+.68,.812-level*.121);
    ring(iron,h,h+.19,.77);ring(amber,h+.19,h+.256,.709);
    for(let i=0;i<4;i++){
      const a=i*Math.PI/2;
      roof.beam(iron,[x+1.73*Math.cos(a),y,z+1.73*Math.sin(a)],[x,y+4.71,z],.085);
    }
  }
}

export { isotopeStation };
