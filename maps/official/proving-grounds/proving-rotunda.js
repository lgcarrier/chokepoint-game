import { provingBunker, provingCanvasStack, provingControl, provingCrown } from './proving-workshop.js';

// Shared workshop details. Everything except the glazing and the sign atlas
// uses the same material batches as the structural surfaces.
function provingWorkshop(layout,kit){
  const {k,draw,lids,frame,cub,sign,lampSites,lathe}=kit;
  const {beam,polygon}=draw,{sin,cos,PI}=Math;
  const fr=window.CZMapLanguage.language==='fr',up=[0,1,0];
  const lamp=(x,y,z)=>lampSites.push({x,y,z});
  function light(x,y,z,w=2.1,d=.28,batch=draw){
    batch.box(k.black,[x-w*.5-.06,y,z-d*.5-.06],[x+w*.5+.06,y+.12,z+d*.5+.06]);
    batch.box(k.light,[x-w*.5,y-.045,z-d*.5],[x+w*.5,y+.02,z+d*.5]);
    lamp(x,y-.22,z);
  }
  // Both emblems occupy a single atlas. A small depth bias keeps the print
  // legible in the aerial cutaway as well as from player height.
  const {T}=kit,chart=document.createElement('canvas');
  chart.width=2048;chart.height=1024;
  const c=chart.getContext('2d'),map=new T.CanvasTexture(chart);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  const paint=new T.MeshStandardMaterial({name:'proving-decals',map,alphaTest:.52,
    emissive:0xffffff,emissiveMap:map,emissiveIntensity:.21*(1-window.CZProvingClimate.daylight),
    roughness:.55,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-3});
  for(const [x,y,z,r,pit] of [[70,0,60,3.65,0],[96,-9,96,6,1]]){
    const ink=pit?'#ffede0':'#79f5ff';
    c.save();c.translate(512+1024*pit,512);
    function disk(r,color){
      c.beginPath();c.arc(0,0,r,0,2*PI);c.fillStyle=color;c.fill();
    }
    disk(508,ink);disk(502,'#24303a');disk(460,ink);
    disk(452,pit?'#ae4435':'#364d63');
    c.fillStyle=ink;
    for(let i=0;i<64;i++){
      c.rotate(PI/32);c.fillRect(-13,470,26,21);
    }
    c.textAlign='center';c.font='900 78px Helvetica Neue, sans-serif';
    c.fillText(pit?(fr?'ZONE  03':'SITE  03'):(fr?'DÉPART':'START'),0,324);
    c.font='bold 37px Helvetica Neue, sans-serif';c.fillText('P R O V I N G    /    G R O U N D S',0,-260);
    for(let i=0;i<4;i++){
      c.rotate(PI/2);c.beginPath();c.moveTo(19,-15);c.lineTo(218,-96);
      c.lineTo(172,-25);c.lineTo(19,20);c.closePath();c.fill();
    }
    c.restore();
    const p=(u,v)=>[x+u*r,y+.009,z+v*r],l=pit*.5;
    polygon(paint,[p(-1,-1),p(-1,1),p(1,1),p(1,-1)],up,1,[[l,1],[l,0],[l+.5,0],[l+.5,1]]);
  }

  // Flush perimeter inlay and short wayfinding dashes. Leave an opening
  // on the axes of each gateway, including the offset canyon and pit runs.
  const stripe=k.yellow.clone();stripe.name='proving-wayfinding';
  Object.assign(stripe,{polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2});
  for(let j=0;j<160;j++){
    const p=(n,r)=>[70+cos(n*PI/80)*r,.008,60+sin(n*PI/80)*r];
    const [x,,z]=p(j,13.1);
    if(Math.abs(z-60)<1.64||z<60&&Math.abs(x-70)<1.68||z>60&&(x<62||x>77))continue;
    polygon(stripe,[p(j,12.97),p(j+.62,12.97),p(j+.8,13.16),p(j+.18,13.16)],up);
  }
  const shadow=new T.MeshBasicMaterial({name:'proving-contact',color:0x142130,
    transparent:true,opacity:.21,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2});
  for(const {kind,position:[x,y,z],size:[w,h,d]} of layout.props){
    if(!['bench','rack','column','locker','crate_wood','barrel','crate_stack','console','refill','tire_stack'].includes(kind))continue;
    for(const b of [.045,.145]){
      const p=(u,v)=>[x+u*(w/2+b),y+.004,z+v*(d/2+b)];
      polygon(shadow,[p(-1,-1),p(1,-1),p(1,1),p(-1,1)],up);
    }
  }
  // Suspended control room. Anchor each cable at the annular cap, with
  // tapered braces, a cable tray and a recessed illuminated belly.
  for(const x of [65.18,77.82])for(const z of [56.18,63.82]){
    const s=x<70?-1:1,t=z<60?-1:1;
    beam(k.steel,[x,10.32,z],[70+s*1.26,15.92,60+t*.82],.17);
    beam(k.iron,[x-s*.30,10.62,z],[70+s*.96,15.92,60+t*.82],.059);
    cub(k.steel,x,7.36,z,.22,3.62,.22);
    cub(k.yellow,x,10.62,z,.36,.35,.36);
  }
  for(const [a,b] of [[[65,7.5,56],[78,7.5,56]],[[65,7.5,64],[78,7.5,64]],
    [[65,7.5,56],[65,7.5,64]],[[78,7.5,56],[78,7.5,64]]]){
    const {slab,len}=frame(a,b);
    for(const [y,h,m] of [[-.53,.32,k.steel],[-.26,.14,k.iron],[-.12,.095,k.cyan],[.35,.11,k.iron],[2.6,.14,k.steel],[2.91,.16,k.iron]])
      slab(m,0,len,y,y+h,-.14,.14);
  }
  cub(k.black,71.5,6.97,60,12.82,.32,7.86);
  provingControl(kit,layout);
  for(const x of [66.72,76.28])light(x,6.704,60,.37,6.78);
  for(const z of [58.1,61.9])lampSites.push({x:71.5,y:6.34,z,radius:3.2,power:.27,tint:[.24,.74,1]});
  for(const x of [67.2,71.5,75.8])light(x,10.32,60,2.8);
  for(const p of layout.dome){
    const {i,j,points:t}=p;
    if(j<0||i%4||j===8)continue;
    const batch=i>=24?draw:lids;
    const under=([x,y,z])=>[x,y-.38,z];
    batch.beam(k.iron,under(t[0]),under(t[3]),.105);
    batch.beam(k.steel,t[0],under(t[0]),.064);
    batch.beam(k.steel,t[0],under(t[3]),.058);
  }
  lathe(k.iron,70,15.31,60,[[.02,0],[1.7,0],[1.92,.24],[1.86,.67],[.01,.67]],48);
  lathe(k.cyan,70,15.3,60,[[1.72,0],[1.8,.08],[1.85,.18]],48);
  // Curved soffit around the perimeter. Twin long ribs above real passages.
  for(let i=0;i<72;i++){
    const p=(j,h,r=1)=>[70+19.44*r*cos(j*PI/36),h,60+17.44*r*sin(j*PI/36)];
    const batch=i>=36?draw:lids;
    for(const [h,m,w] of [[8.67,k.steel,.28],[8.32,k.iron,.11],[8.18,k.light,.049]])
      batch.beam(m,p(i,h),p(i+1,h),w,.13);
    batch.beam(k.steel,p(i,8.32),p(i+1,8.67),.057);
    if(i%3===0)batch.beam(k.iron,p(i,8.32),p(i,9.07,1.022),.105);
  }
  for(const wall of layout.walls.filter(w=>w.zone==='hub'&&w.height===9)){
    const {slab,len,q}=frame(wall.a,wall.b,wall.cut?lids:draw);
    const n=Math.max(1,Math.round(len/4.45));
    for(let i=0;i<n;i++){
      const u=(i+.5)*len/n;
      slab(k.steel,u-.105,u+.105,.35,8.95,-.31,.31);
      slab(k.iron,u-.04,u+.04,.41,8.95,-.32,.32);
      if(len<2.4)continue;
      const w=.37*len/n;
      slab(k.black,u-w,u+w,6.15,7.45,-.217,.217);
      slab(k.steel,u-w+.05,u+w-.05,6.19,7.4,-.226,.226);
      for(let j=1;j<6;j++)slab(k.black,u-w+.09,u+w-.09,6.18+j*.19,6.22+j*.19,-.244,.244);
      slab(k.light,u-w+.08,u+w-.08,7.61,7.72,-.24,.24);
      const [x,y,z]=q(u,7.46);lamp(x+(70-x)*.045,y,z+(60-z)*.045);
    }
    for(const h of [3.84,4.38,7.97])slab(k.steel,0,len,h,h+.115,-.27,.27);
  }
  for(const x of [52,88])for(const z of [46,54,60,66,74])light(x,3.79,z,.29,2.15,z>72?lids:draw);
  for(const z of [45,75])for(const x of [57,62,67,73,78,83])light(x,3.79,z,2.1,.28,z>72?lids:draw);
  for(const x of [56,84])for(const z of [48.5,51.5,54.5,57.5]){
    const y=4.2*(58-z)/10;
    cub(k.light,x-.97,y+.14,z,.56,.035,.09);lamp(x,y+1.48,z);
  }
  for(const gate of layout.doors){
    const {x,z,width:w,yaw:a}=gate,r=w/2;
    const p=(u,y,v)=>[x+cos(a)*u+sin(a)*v,y,z-sin(a)*u+cos(a)*v];
    const {slab}=frame(p(-r,0,0),p(r,0,0),z===78?lids:draw);
    for(const u of [-.15,w+.15]){
      slab(k.black,u-.21,u+.21,0,3.91,-.26,.32);
      slab(k.steel,u-.155,u+.155,.23,3.82,.31,.42);
      slab(k.yellow,u-.145,u+.145,.19,.91,.41,.44);
      slab(k.cyan,u-.049,u+.049,1.1,3.02,.41,.44);
    }
    slab(k.steel,-.37,w+.37,3.03,3.94,-.19,.41);
    slab(k.light,.21,w-.21,2.988,3.035,.17,.38);
    const name=fr?({'01':'CHAMP DE TIR','02':'PARCOURS','03':'VILLAGE','04':'FOSSE','05':'CANYON'})[gate.label.slice(0,2)]:gate.label.slice(5);
    sign(gate.label.slice(0,2)+'   '+name,p(0,3.48,.423),a,w,.78,'#fbe0a7','#192837',z===78?lids:draw);
    for(const u of [-1,1])for(let j=0;j<6;j++)
      beam(k.yellow,p(u*(r-.15),.016,.42+j*.39),p(u*(r-.41),.016,.60+j*.39),.107,.012);
    lamp(...p(0,2.75,.95));
  }

  // Perforated lockers, lit display cases and equipment on the worktops.
  for(const {kind,position:[x,y,z],size:[w,h,d],yaw} of layout.props){
    if(kind==='rack'){
      const s=cos(yaw),u=(l,b,t)=>[x+s*l,y+b,z+s*t];
      const {slab}=frame(u(2.1,0,0),u(-2.1,0,0));
      cub(k.iron,x,y,z,w,h,.54);
      slab(k.black,0,w,.08,2.63,-.38,.295);
      slab(k.marble,.065,w-.065,.38,2.48,.296,.316);
      for(const a of [.04,2.1,4.16])slab(k.steel,a-.04,a+.04,.04,2.65,.27,.42);
      slab(k.light,.08,w-.08,2.43,2.48,.319,.414);
      for(let j=0;j<3;j++)for(const t of [1.07,3.13]){
        const b=.61+j*.61;
        // Silhouettes are original game props on a slotted display rail.
        slab(k.steel,t-.93,t+.93,b+.06,b+.105,.316,.331);
        const length=[.23,.52,.42][j];
        slab(k.black,t-.52,t+length,b,b+.132,.33,.396);
        for(let i=0;i<5;i++)slab(k.steel,t+length-.21+i*.044,t+length-.19+i*.044,b+.045,b+.118,.396,.403);
        slab(k.iron,t+length,t+[.48,.84,.78][j],b+.06,b+.098,.34,.379);
        if(j)slab(k.steel,t-.24,t+.18,b+.132,b+(j===2?.23:.16),.33,.396);
        if(j)slab(k.black,t-.79,t-.49,b-.075,b+.1,.33,.396);
        slab(k.black,t-.44,t-.34,b-.139,b,.33,.38);
        slab(k.black,t+.015,t+.172,b-.175,b,.33,.38);
        slab(k.yellow,t+.09,t+.129,b+.04,b+.114,.396,.402);
      }
      // Service face on the other side of the cabinet.
      for(const a of [.1,1.11,2.12,3.13]){
        slab(k.steel,a,a+.97,.18,2.48,-.391,-.38);
        for(const h of [.4,.51,2.11,2.22])slab(k.iron,a+.1,a+.87,h,h+.054,-.4,-.39);
        slab(k.yellow,a+.77,a+.87,1.1,1.31,-.413,-.39);
      }
      for(const t of [-1.52,1.52])sign('B   /   ARSENAL',u(t,.22,.416),yaw,.91,.23,'#ffd870');
      lamp(x,2.55,z+s*.8);
      sign(fr?'E    RAVITAILLEMENT':'E    RESUPPLY',u(0,.22,.416),yaw,2.25,.29);
    }else if(kind==='bench'||kind==='console'){
      const desk=kind==='console';
      for(const v of [-1,1])cub(k.steel,x+v*(w/2-.24),y,z,.37,.86,d-.04);
      cub(k.black,x,y+.09,z,w-.05,.12,d-.07);cub(k.steel,x,y+.82,z,w,.105,d);
      cub(k.iron,x,y+.92,z,w,.04,d);
      if(!desk)for(const dx of [-1.03,0,1.03]){
        cub(k.steel,x+dx,.96,z,.84,.22,.49);
        for(const s of [-1,1])cub(k.black,x+dx+s*.21,.97,z,.066,.23,.51);
        cub(k.yellow,x+dx,1.014,z,.20,.078,.497);
      }
    }else if(kind==='locker'){
      cub(k.iron,x,y,z,w,h,d);
      for(let j=-2;j<=2;j++){
        const a=z+j*.72;
        cub(k.steel,x,.14,a,w+.033,2.39,.69);
        for(let l=0;l<5;l++)cub(k.black,x,2.14+l*.056,a,w+.06,.026,.49);
        cub(k.yellow,x,1.25,a-.22,w+.076,.18,.055);
      }
    }else if(kind==='column'){
      cub(k.concrete,x,y,z,w,h,d);
      for(const b of [0,.44,2.87])cub(b===.44?k.red:k.steel,x,y+b,z,w+.025,b===0?.35:.22,d+.025);
    }else if(kind==='sandbags')provingCanvasStack(kit,x,y,z,w,h,d);
    else if(kind==='post')cub(k.steel,x,y,z,w,h,d);
    else if(kind==='refill'){
      kit.prop('crate_wood',[x,y,z],[w,h,d]);
      for(const s of [-1,1])sign(fr?'E   GRENADES':'E   REFILL',[x,y+.7,z+s*(d/2+.017)],s===1?0:PI,1.18,.3);
    }else if(kind!=='hurdle')kit.prop(kind,[x,y,z],[w,h,d]);
  }
  for(const x of [62,78])for(const z of [52,68]){
    for(const t of [-1,1])cub(k.yellow,x+t*2.46,.009,z,.057,.012,3.9);
  }
  // The bunker has its own red belt course and warm service lights on each
  // of its three landings. The landing identifiers also read from below.
  for(const w of layout.walls.filter(w=>w.zone==='pit'&&w.height>8)){
    const {slab,len,q}=frame(w.a,w.b,w.cut?lids:draw);
    for(const h of [0,3.6,7]){
      slab(h===7?k.cyan:h?k.yellow:k.red,0,len,h+.52,h+.85,-.213,.213);
      for(const dy of [2.53,2.66])slab(k.steel,0,len,h+dy,h+dy+.085,-.253,.253);
      const n=Math.ceil(len/6);
      for(let j=0;j<n;j++){
        const u=(j+.5)*len/n;
        if(w.a[2]===78&&w.b[2]===78&&h===7&&u<7)continue;
        slab(k.steel,u-.14,u+.14,h+.86,h+2.86,-.26,.26);
        slab(k.black,u-.96,u+.96,h+2.06,h+2.28,-.32,.32);
        slab(k.light,u-.82,u+.82,h+2.11,h+2.2,-.33,.33);
        const [x,y,z]=q(u,h+2.15);lamp(x+(97-x)*.06,y,z+(96-z)*.06);
      }
    }
  }
  for(const y of [-2,-5.4]){
    for(const x of [80,114])for(const z of [89,96,103]){
      light(x,y-.44,z,.37,2.54);
      beam(k.steel,[x-3.76,y-.32,z],[x+3.76,y-.32,z],.18);
    }
    for(const z of [86,109])for(const x of [86,93,100,107])light(x,y-.44,z,2.1,.28,z>106?lids:draw);
    for(const [x,a] of [[84,PI/2],[110,-PI/2]]){
      const code=y===-2?'01':'02';
      sign((fr?'NIVEAU   /   ':'LEVEL   /   ')+code,[x+sin(a)*.091,y-.53,96],a,3.55,.57,'#ffcf6b');
      cub(k.steel,x,y-.84,96,.16,.68,3.65);
    }
  }
  // Observation ports in the north and side walls. Metal frames sit proud
  // of the service conduits and carry a separate signal on each level.
  for(const [i,y] of [-2,-5.4,-9].entries()){
    const code='0'+(i+1),accent=[k.cyan,k.yellow,k.red][i];
    for(const [x,z,a] of [[76,96,PI/2],[118,96,-PI/2],[108,78,0],[86,78,0]]){
      if(z===78&&(i===0&&x===86||i===1&&x===108))continue;
      const p=(u,h,t)=>[x+cos(a)*u+sin(a)*t,y+h,z+cos(a)*t-sin(a)*u];
      const {slab}=frame(p(0,0,0),p(-1,0,0));
      slab(k.iron,-3.5,3.5,.07,2.59,.205,.36);
      slab(k.steel,-3.36,3.36,.19,2.42,.36,.39);
      slab(k.black,-3.22,3.22,.85,2.31,.39,.41);
      for(const u of [-3.1,-1.024,1.052]){
        slab(k.steel,u,u+2.04,.93,2.24,.41,.42);
        slab(k.glass,u,u+2.04,.93,2.24,.43,.445);
        slab(k.light,u+.16,u+1.88,2.14,2.17,.42,.43);
        for(const j of [0,1]){
          const l=u+.27+j*.82;
          slab(k.black,l,l+.68,.978,1.43,.42,.43);
          const t=l+.34;
          kit.print(j?'scope0':'scope1',[p(-t-.30,1.03,.433),p(-t+.30,1.03,.433),
            p(-t+.30,1.37,.433),p(-t-.30,1.37,.433)],[sin(a),0,cos(a)]);
        }
      }
      slab(accent,-3.48,3.48,.39,.52,.39,.43);
      for(const v of [-3.42,3.42]){
        slab(k.black,v-.09,v+.09,.31,2.56,.32,.47);
        slab(accent,v-.075,v+.075,1.91,2.39,.47,.49);
      }
      sign((fr?'NIVEAU  ':'LEVEL  ')+code,p(0,.67,.445),a,2.21,.34);
      lamp(...p(0,2.3,1.1));
    }
    if(i===2)continue;
    for(const x of [91,104]){
      cub(k.steel,x,y-.57,88,4.35,.54,.16);
      sign((i===0?'OBSERVATION':(fr?'REPRISE':'RETAKE'))+'   /   '+code,
        [x,y-.3,88.095],0,4.27,.49,i?'#ffd583':'#90f2fe');
      for(const s of [-1,1]){
        const knee=[x+2*s,y-.79,87.93];
        beam(k.iron,knee,[x+2*s,y-.17,88],.14);
        beam(k.iron,knee,[x+2*s,y-.17,86.1],.14);
        beam(k.yellow,[x+2*s,y-.69,87.93],[x+2*s,y-.59,87.93],.15);
      }
    }
  }
  provingBunker(kit);
  provingCrown(kit,96,.25,96,7.46,true);
  for(const x of [81,89,96,103,113])for(const z of [86,96,106]){
    if(z===96&&x>=89&&x<=103)continue;
    light(x,.79,z,3.4,.41,lids);
    if(z===86)lids.beam(k.steel,[x,.99,x===81?84:78.4],[x,.99,113.6],.18);
  }
  for(const x of [88,104]){
    for(let j=0;j<13;j++)cub(k.yellow,x,-8.992,89+j*1.22,.11,.008,.82);
    for(const z of [88.6,104.3])cub(k.yellow,x+(96-x)*.5,-8.99,z,7.92,.008,.113);
  }
  sign(fr?'FOSSE  /  03':'PIT  /  03',[96,-7.24,113.69],PI,5,.8);
  for(const x of [81,96,112])lamp(x,-.56,84.75);
}

export { provingWorkshop };
