
// Local axes follow the airframe from tail to nose; the starboard wing points northeast.
function whiteoutAircraftFrame([x,y,z]) {
  const dx=.51450,dz=.85749;
  return (station,height,span)=>[x+station*dx+span*dz,y+height,z+station*dz-span*dx];
}

function createWhiteoutProps() {
  const props=[];
  function place(kind,id,x,y,z,w,h,d) {
    props.push({kind,id,position:[x,y,z],size:[w,h,d]});
  }
  place('aircraft','polar-freighter',12.5,4.5,19.6,16.9,5.8,14.6);
  place('cabin','radio-hut',77.4,4,13.8,6.2,3.8,4.7);
  place('cabin','rescue-station',91.7,4,13.6,6.4,4.0,5.0);
  place('cabin','field-dispensary',92.0,4,31.0,5.2,3.35,4.3);
  place('tent','north-tent',92.6,4,21,4.45,2.46,3.35);
  place('tent','south-tent',92.4,4,25.7,4.1,2.25,3.18);
  place('snowcat','rescue-carrier',76.2,4,22,2.38,2.36,5.45);
  place('snowcat','track-carrier',85.4,4,12.0,2.18,2.19,4.95);
  for(const [id,x,z,w,h,d] of [
    ['aft-freight',7.7,22.7,1.55,1.25,1.46],['airdrop',9.2,28.7,1.75,1.46,1.55],
    ['airdrop-low',10.9,29.5,1.24,.85,1.18],['black-box',15.1,30.0,1.24,.87,1.12],
    ['stricken-load',23.6,16.2,1.72,1.40,1.51],['crash-freight',25.55,17.4,1.28,1.04,1.15],
    ['village-supply',87.5,20.7,1.65,1.38,1.52],['village-supply-low',88.8,19.9,.94,.72,1.04],
    ['field-rations',76.1,30.2,1.55,1.29,1.35],['radio-cases',80.1,17.4,1.62,1.17,1.32]
  ])place('crate',id,x,id.startsWith('village')||id==='field-rations'||id==='radio-cases'?4:4.5,z,w,h,d);
  for(const [id,x,y,z] of [['village-fire',85.5,4,28.5],['valley-fire',39,-5,88],['wreck-fire',22.7,4.5,19.7]])
    place('campfire',id,x,y,z,1.46,.76,1.46);
  for(const [id,x,y,z] of [['ridge-flare',46,4,10],['west-bridge-flare',32,4,41.5],
    ['east-bridge-flare',71,4,41.8],['river-flare',54,-6,62],['cave-flare',84,-4.7,77],
    ['gallery-flare',81.1,-1.3,58],['upper-cave-flare',87.5,1.7,47],
    ['deck-flare-west',43.2,3.5,41.52],['deck-flare-east',62.8,3.6,38.48]])
    place('flare',id,x,y,z,.20,.34,.20);
  return props;
}

function whiteoutPropHulls(props) {
  const hulls=[];
  for(const {kind,id,position,size} of props){
    const [x,y,z]=position,[w,h,d]=size;
    function add(part,min,max,surface,flags={}){
      hulls.push({id:id+'-'+part,min,max,surface,render:false,...flags});
    }
    if(kind==='aircraft'){
      const p=whiteoutAircraftFrame(position);
      function patch(name,s,a,t,b,lo,hi){
        const cloud=[p(s,lo,t),p(s,lo,b),p(a,hi,t),p(a,hi,b)];
        add(name,[Math.min(...cloud.map(v=>v[0])),y+lo,Math.min(...cloud.map(v=>v[2]))],
          [Math.max(...cloud.map(v=>v[0])),y+hi,Math.max(...cloud.map(v=>v[2]))],'metal');
      }
      for(let i=-8;i<8;i++){
        if(i===2)continue;
        const r=i< -3?.40+1.08*(i+8)/5:i>5?1.36-(i-5)*.39:1.47;
        const offset=i>2?.75+(i-3)*.14:0;
        patch('barrel-'+i,i,i+1,offset-r*.80,offset+r*.80,.04,i< -3?1.9+r*.60:1.36+r);
      }
      for(const side of [-1,1])for(let j=1;j<(side<0?4:8);j++){
        const length=side<0?4:8,t=j/length,edge=side*j;
        patch('wing-'+side+'-'+j,-3.45+.42*t,-.55-1.67*t,edge,edge+side,
          Math.max(.08,1.46-.12*j),1.86-.09*j);
      }
    }else if(kind==='cabin'||kind==='tent'||kind==='snowcat'||kind==='crate'){
      const surface=kind==='snowcat'?'metal':kind==='tent'?'canvas':'wood';
      const low=kind==='snowcat'?.26:0;
      const top=kind==='cabin'?.74*h:kind==='tent'?.60*h:h;
      const hard=kind==='snowcat';
      add('body',[x-w/2,y+low,z-d/2],[x+w/2,y+top,z+d/2],surface,{playerOnly:!hard});
      if(hard)continue;
      // A closed player volume keeps the nav raster out of sealed buildings.
      // Shot tracing sees only the boards, stitched fabric or logs themselves.
      const thickness=kind==='crate'?.11:kind==='cabin'?.23:.03;
      function skin(part,x0,y0,z0,x1,y1,z1){
        add('shell-'+part,[x+x0,y+y0,z+z0],[x+x1,y+y1,z+z1],surface,{bulletOnly:true});
      }
      function sides(part,r,base,height){
        const t=thickness;
        skin(part+'-west',-w/2,base,-r,-w/2+t,height,r);
        skin(part+'-east',w/2-t,base,-r,w/2,height,r);
        skin(part+'-north',-w/2+t,base,-r,w/2-t,height,-r+t);
        skin(part+'-south',-w/2+t,base,r-t,w/2-t,height,r);
      }
      sides('lower',d/2,0,top);
      if(kind==='crate'){
        skin('bottom',-w/2,0,-d/2,w/2,thickness,d/2);
        skin('lid',-w/2,h-thickness,-d/2,w/2,h,d/2);
      }
      if(kind==='tent'||kind==='cabin'){
        let base=top,lastRadius=d/2;
        for(const [k,r,topH] of [[1,.33,.84],[2,.16,.94]]){
          const radius=d*r,high=h*topH;
          add('roof-'+k,[x-w/2,y+top,z-radius],[x+w/2,y+high,z+radius],surface,{playerOnly:true});
          sides('gable-'+k,radius,base,high);
          skin('roof-north-'+k,-w/2,base-thickness,-lastRadius,w/2,base,-radius);
          skin('roof-south-'+k,-w/2,base-thickness,radius,w/2,base,lastRadius);
          base=high;lastRadius=radius;
        }
        skin('ridge',-w/2,base-thickness,-lastRadius,w/2,base,lastRadius);
      }
    }
  }
  return hulls;
}

function buildWhiteoutProps(G,root,layout,kit,draw,nightGlow=0) {
  const T=G.THREE, {face,box,beam,lathe}=draw;
  const catalogue={},emitters=[];
  const metal=(name,color,roughness,metalness)=>new T.MeshStandardMaterial({
    name:'whiteout-'+name,color,roughness,metalness,vertexColors:true,side:T.DoubleSide
  });
  const air=metal('brushed-aluminum',0xbac5c8,.59,.46);
  function paintwork(name,color){
    const m=kit.enamel.clone();
    m.name='whiteout-'+name;m.color.setHex(color);return m;
  }
  const shell=kit.enamel,steel=kit.charcoal,blue=paintwork('relay-blue',0x2f677e);
  const oxide=paintwork('oxide-red',0xcc3b20),green=paintwork('pine-green',0x356154);
  const lens=metal('beacon-lens',0xf5411e,.32,.21);
  lens.emissive.setHex(0xff3711);lens.emissiveIntensity=.82+nightGlow;
  const orange=paintwork('aviation-orange',0xe24c1e);
  const glass=metal('blue-smoke-glazing',0x294758,.28,.42);
  const canvas=kit.canvas;
  const dark=kit.charcoal, timber=kit.timber, snow=kit.snow;
  const trim=kit.darkIce||(kit.darkIce=kit.ice.clone());
  if(!trim.name.includes('whiteout')){trim.name='whiteout-dark-ice';trim.color.setHex(0x527986);}
  const amber=metal('window-amber',nightGlow>.15?0xd5a769:0x778a93,.47,.10);
  amber.emissive.setHex(0xffa442);amber.emissiveIntensity=1.60*nightGlow;
  const coals=metal('live-coals',0x3a2522,.97,.0);
  coals.emissive.setHex(0xff4c09);coals.emissiveIntensity=.11+1.5*nightGlow;
  function block(mat,x,y,z,w,h,d,shade=1,top=mat){
    box(mat,x-w/2,y,z-d/2,x+w/2,y+h,z+d/2,{shade,top});
  }
  function aircraft(origin){
    const p=whiteoutAircraftFrame(origin),N=(s,v,t)=>[.51450*s+.85749*t,v,.85749*s-.51450*t];
    const roll=-.12;
    function vertex(row,i,mode=0) {
      const [s,h,rw,rh,offset=0,tear=0]=row, a=i*Math.PI/10+roll;
      const twist=tear*(.24*Math.sin(i*12.23)+.36*Math.sin(i*2.08+.54));
      return p(s+twist,h+(rh-mode)*Math.sin(a),offset+(rw-mode)*Math.cos(a));
    }
    function rib(row,mat,thick){
      for(let j=0;j<20;j++)beam(mat,vertex(row,j,.045),vertex(row,j+1,.045),thick,thick,5);
    }
    function section(rows,exposed){
      for(let k=1;k<rows.length;k++)for(let j=0;j<20;j++){
        const a=j*Math.PI/10+roll+Math.PI/20,up=Math.sin(a),side=Math.cos(a),normal=N(0,up,side);
        const a0=vertex(rows[k-1],j),a1=vertex(rows[k-1],j+1),b0=vertex(rows[k],j),b1=vertex(rows[k],j+1);
        const station=(rows[k-1][0]+rows[k][0])/2;
        // The freighter has a distinct bare belly, a seam at the orange sill,
        // and snow retained on its crown. Bare torn edges expose the ring frames.
        const cockpit=(station>6.0&&station<6.85&&up>.30)||(station>5.7&&station<=6.0&&up>.30&&up<.62);
        const m=cockpit?glass:up<-.35?air:up<.02?orange:up>.83?snow:shell;
        face(m,[a0,a1,b1,b0],normal,.88+.10*(.5+.5*Math.cos(k*3.73+j*.41)));
        if(cockpit&&(j%2===0||up>.85))beam(air,a0,b0,.026,.021,5);
        if(cockpit&&k===3)beam(dark,b0,b1,.030,.024,5);
        if(exposed.includes(k)||exposed.includes(k-1)){
          face(dark,[vertex(rows[k-1],j,.065),vertex(rows[k-1],j+1,.065),vertex(rows[k],j+1,.065),vertex(rows[k],j,.065)],normal.map(a=>-a),.61);
          if(k===1||k===rows.length-1) {
            const cut=k===1?rows[0]:rows[k];
            beam(air,vertex(cut,j),vertex(cut,j+1),.034,.035,5);
          }
        }
        if(station<.95&&up>.08&&up<.8&&k%2===0)
          beam(air,a0,a1,.009,.008,4);
      }
    }
    const aft=[[-8.6,2.07,.15,.22],[-7.4,1.85,.57,.60],[-5.6,1.62,1.11,1.12],[-4.2,1.50,1.46,1.36],
      [-2.75,1.49,1.56,1.45],[-1.35,1.48,1.58,1.46],[.25,1.45,1.57,1.45],[1.55,1.43,1.55,1.41,0,1]];
    section(aft,[6,7]);
    const nose=[[3.4,1.21,1.55,1.40,.75,-1],[4.55,1.18,1.52,1.40,.94],[5.82,1.10,1.40,1.3,1.14],
      [6.10,1.07,1.36,1.26,1.18],[6.86,.94,1.16,1.07,1.31],[7.55,.80,.85,.77,1.42],
      [8.3,.68,.28,.33,1.54],[8.48,.65,.04,.09,1.57]];
    section(nose,[0,1]);
    // The nose sits in a scalloped bank of snow displaced by the impact.
    // The drifts taper to zero inside the existing airframe footprint.
    for(const [s,t,r,w,h] of [[7.39,1.14,1.45,1.01,.52],[8.04,1.88,1.13,.91,.42],[7.68,2.3,.87,.66,.30],[8.54,2.59,.58,.56,.17],
      [6.12,2.14,1.31,.62,.32],[-1.39,-.82,2.7,.7,.32],[-5.92,0,1.24,.77,.59]]){
      let last;
      for(const [v,a] of [[-.23,1.29],[.19,.93],[.77,.45],[1,.12]]){
        const loop=Array.from({length:15},(_,j)=>{
          const b=j*2*Math.PI/15,f=a*(.97+.14*Math.sin(3*b+s)+.08*Math.cos(7*b-s));
          return p(s+r*f*Math.cos(b),h*(v+.064*Math.cos(b*4-t)),t+w*f*Math.sin(b));
        });
        if(last)for(let j=0;j<15;j++){
          const k=(j+1)%15;
          face(snow,[last[j],last[k],loop[k],loop[j]],[0,1,0]);
        }
        last=loop;
      }
      face(snow,last,[0,1,0]);
    }
    // Panel breaks follow the same elliptical sections as the damaged skin.
    // Small flush heads and broken hinge lines catch the glancing light.
    for(const rows of [aft,nose]){
      for(let k=1;k<rows.length-1;k++){
        for(let j=0;j<20;j++){
          const a=vertex(rows[k],j,-.004),b=vertex(rows[k],j+1,-.004);
          const windscreen=rows===nose&&k===3;
          beam(windscreen?air:dark,a,b,windscreen?.021:.007,windscreen?.021:.007,4);
          if((j>11&&j<19)||windscreen)continue;
          for(const u of [.2,.72]){
            const at=t=>a.map((x,i)=>x+(b[i]-x)*t);
            beam(air,at(u-.029),at(u+.029),.014,.014,5);
          }
        }
      }
      for(let k=1;k<rows.length;k++)for(const j of [0,2,8,10,12,19]){
        beam(j===0||j===10?blue:dark,vertex(rows[k-1],j,-.008),vertex(rows[k],j,-.008),.009,.009);
      }
    }
    for(const side of [-1,1]){
      // Cargo access latches and tail ribs.
      for(const s of [-3.18,-2.91,-1.12,-.82]){
        const edge=side*(s< -2?1.53:1.604);
        beam(dark,p(s,1.41,edge),p(s+.12,1.41,edge),.036,.025,6);
      }
      for(const h of [2.86,3.38,4.63]){
        const end=-5.75-(h-2.03)*.47;
        beam(air,p(-8.32,h,side*.145),p(end,h,side*.145),.016);
      }
      face(blue,[p(-8.55,4.93,side*.146),p(-7.14,4.93,side*.146),
        p(-7.07,4.78,side*.146),p(-8.54,4.78,side*.146)],N(0,0,side));
    }
    // Ragged insulation and control looms remain inside the broken halves.
    for(const end of [-1,1])for(let j=0;j<14;j++){
      const u=(j+.5)*Math.PI/14,span=Math.cos(u),rise=Math.sin(u);
      const edge=end<0?1.49:3.51,offset=end<0?0:.79,high=end<0?1.46:1.2;
      const a=p(edge,high+rise*1.28,offset+span*1.38);
      const b=p(edge+end*.65,high+rise*1.22-.14,offset+span*1.25);
      const c=p(edge+end*1.46,high+rise*1.31,offset+span*1.34);
      beam(j%3===1?orange:air,a,b,.021,.021,5);
      beam(j%3===1?orange:air,b,c,.022,.022,5);
    }
    for(const s of [-.08,.82,1.43,3.60,4.18]){
      const f=s>2;
      rib([s,f?1.20:1.45,1.46,1.34,f?.78:0],air,.048);
    }
    for(const [s,back,off] of [[1.50,-.83,0],[3.46,5.26,.84]]){
      const forward=s<2?-1:1;
      // The pressurized cargo bulkhead and its frames are visible through both
      // halves of the rupture. Keep a true opening of about two metres between.
      const wall=forward>0?[back,1.1,1.34,1.22,1.05]:[back,1.43,1.44,1.31,off];
      face(dark,Array.from({length:20},(_,i)=>vertex(wall,i)),N(-forward,0,0),.62);
      for(let j=-1;j<=1;j++)beam(air,p(back-forward*.05,.55,off+j*.68),p(back-forward*.05,forward>0?2.05:2.35,off+j*.68),.045,.035);
      face(kit.shade,[p(back,.44,-1.13+off),p(s,.44,-1.13+off),p(s,.44,1.13+off),p(back,.44,1.13+off)],[0,1,0]);
      for(let j=0;j<7;j++){
        const a=j*.94+.72,span=Math.cos(a)*1.42,up=1.43+Math.sin(a)*1.27;
        beam(air,p(s+forward*.13,up,span+off),p(s-forward*.24,up-.15,span+.08+off),.027,.025,5);
      }
    }
    // Small dark ports sit inside full aluminium rims on both elevations.
    for(const [s,r,off] of [[-4.4,1.38,0],[-3.40,1.47,0],[-2.40,1.52,0],[-1.40,1.54,0],[-.40,1.53,0],[.57,1.51,0],[4.62,1.46,.95]])
      for(const sign of [-1,1]){
        function windowRing(rw,rh,delta){
          return Array.from({length:10},(_,j)=>{
            const a=2*Math.PI*j/10;
            return p(s+rw*Math.cos(a),2.006+rh*Math.sin(a),off+sign*(r+delta-.073-.081*Math.sin(a)));
          });
        }
        const lip=windowRing(.216,.232,.077);
        face(dark,lip,N(0,.22,sign));
        face(glass,windowRing(.166,.178,.088),N(0,.22,sign));
        const rim=windowRing(.218,.234,-.046);
        for(let j=0;j<10;j++){
          const k=(j+1)%10;
          face(air,[rim[j],rim[k],lip[k],lip[j]],N(0,.22,sign));
          beam(air,lip[j],lip[k],.018,.018,5);
        }
      }
    function foil(points,colors,thickness=.115){
      const v=points.map(a=>p(...a)),down=points.map(([s,y,t])=>p(s,y-thickness,t));
      face(colors[0],v,[0,1,0]);face(air,down,[0,-1,0]);
      for(let j=0;j<v.length;j++){
        const k=(j+1)%v.length;beam(colors[1],v[j],v[k],thickness*.46,thickness*.46,6);
      }
    }
    for(const side of [-1,1]){
      const reach=side<0?4.45:8.22,root=1.18;
      const at=(f,front)=>[-3.50+f*.67+(front?2.86-f*1.9:0),1.77-f*.65+(front?.05:0),side*(root+f*(reach-root))];
      for(let j=0;j<8;j++) {
        const a=j/8,b=(j+1)/8;
        const tips=[at(b,1),at(b,0)];
        if(j===7&&side<0){tips[0][1]-=.49;tips[0][0]-=.64;tips[1][1]-=.16;}
        foil([at(a,0),at(a,1),...tips],[j===6?orange:j%3===0?snow:shell,air]);
      }
      foil([[-7.81,2.1,side*.18],[-6.04,2.10,side*.22],[-7.28,2.20,side*3.43],[-8.1,2.18,side*3.16]],[shell,air]);
    }
    // Split vertical stabilizer with a rudder seam, counterweight and polar band.
    const tailPort=[[-7.87,1.97],[-5.75,2.03],[-7.43,5.62],[-8.65,5.87],[-8.46,3.34]];
    for(let i=0;i<tailPort.length;i++){
      const [s,h]=tailPort[i],[S,H]=tailPort[(i+1)%tailPort.length];
      face(air,[p(s,h,-.13),p(s,h,.13),p(S,H,.13),p(S,H,-.13)],N(H-h,s-S,0));
    }
    for(const sign of [-1,1]){
      face(shell,tailPort.map(([s,h])=>p(s,h,sign*.13)),N(0,0,sign));
      face(orange,[p(-8.57,5.49,sign*.139),p(-7.42,5.49,sign*.139),p(-7.66,5.04,sign*.139),p(-8.53,5.04,sign*.139)],N(0,0,sign));
      beam(air,p(-8.09,2.19,sign*.14),p(-8.18,5.70,sign*.14),.020,.015);
    }
    beam(air,p(-8.67,5.86,-.12),p(-7.44,5.63,.01),.094,.084,6);
    function nacelle(s,y,t,r,length){
      const front=p(s+length/2,y,t),rear=p(s-length/2,y,t);
      beam(dark,rear,front,r,r,16);
      beam(shell,p(s-length*.25,y,t),p(s+length*.285,y,t),r+.035,r+.035,16);
      beam(air,p(s+length*.48,y,t),front,r+.06,r+.06,16);
      beam(dark,front,p(s+length*.515,y,t),r*.86,r*.86,16);
      for(let j=0;j<9;j++){
        const a=j*2*Math.PI/9;
        const blade=[[0,.08],[.28,.77],[.59,.74]].map(([b,amount])=>p(s+length*.522,y+r*amount*Math.cos(a+b),t+r*amount*Math.sin(a+b)));
        face(air,blade,N(1,0,0),.67);
      }
      beam(air,front,p(s+length*.57,y,t),r*.20,r*.20,8);
    }
    nacelle(-1.87,.97,4.64,.57,1.94);
    nacelle(-1.64,.80,-2.94,.48,1.53);
    // Peeled skin curls away from rivet lines rather than ending on a clean
    // square cut. A fallen wingtip and fragments interrupt the snow at impact.
    for(const [s,h,t,ds,dh,dt] of [[1.19,2.61,.68,.81,-.20,.31],[1.34,1.85,-1.43,.58,-.43,-.39],
      [3.71,2.24,-.18,-.73,-.48,-.38],[3.53,.57,2.04,-.88,-.27,.29]]){
      const points=[p(s-.10,h+.14,t),p(s+.07,h-.20,t),p(s+ds,h+dh,t+dt),p(s+ds*.75,h+dh+.12,t+dt*.93)];
      face(air,points,[0,1,Math.sign(t)]);beam(air,points[0],points[3],.021,.019);
    }
    foil([[.8,.06,-5.33],[2.03,.19,-6.29],[3.78,.14,-5.82],[2.09,.04,-4.66]],[air,dark],.051);
    for(const [s,t,h] of [[2.61,-2.32,.24],[4.77,-3.53,.13],[1.42,2.44,.27],[6.51,-2.16,.14],[-.43,-4.77,.12]]){
      const pts=[p(s,.034,t),p(s+.61,.035,t-.27),p(s+1.02,h,t+.22),p(s+.28,.065,t+.46)];
      face(air,pts,[0,1,0],.73);beam(dark,pts[0],pts[2],.016,.014);
    }
    for(let j=0;j<13;j++){
      const s=1.52+.22*Math.sin(j*7.48), side=j%2?1:-1,dx=Math.sin(j*2.89)*.49;
      const start=p(s,1.72+.48*Math.cos(j*6.71),side*(1.05+j*.023));
      const bend=p(s+.31+dx,.86+.21*Math.cos(j*8.1),side*1.20);
      const end=p(s+.49+dx,.32+.20*Math.sin(j),side*(1.17+.17*Math.cos(j)));
      beam(dark,start,bend,.014,.014,5);beam(dark,bend,end,.014,.014,5);
    }
  }

  // One transparent stencil sheet serves the airframe, both site letters and
  // the French/English station signs. UVs select a cell in the shared batch.
  const chart=document.createElement('canvas');chart.width=1024;chart.height=512;
  const ink=chart.getContext('2d'),cells={};
  function stencil(key,x,y,w,h,lines,color,bg=null) {
    if(bg){ink.fillStyle=bg;ink.fillRect(x,y,w,h);}
    ink.fillStyle=color;ink.textAlign='center';ink.textBaseline='middle';
    for(const [line,px,offset] of lines){
      ink.font='bold '+px+'px sans-serif';
      ink.fillText(line,x+w/2,y+h*offset,w*.92);
    }
    cells[key]=[[x/1024,1-(y+h)/512],[(x+w)/1024,1-(y+h)/512],[(x+w)/1024,1-y/512],[x/1024,1-y/512]];
  }
  // A split ridge above a cargo sling. Repeat it on the fin and fuselage.
  function alpineMark(x,y,scale){
    ink.save();ink.translate(x,y);ink.scale(scale,scale);
    for(const [color,points] of [
      ['#234d60',[[0,56],[36,0],[45,14],[18,56]]],
      ['#234d60',[[42,32],[51,18],[76,56],[58,56]]],
      ['#be481b',[[27,56],[38,40],[49,56]]],
    ]){
      ink.fillStyle=color;ink.beginPath();
      for(const [u,v] of points)ink.lineTo(u,v);
      ink.closePath();ink.fill();
    }
    ink.restore();
  }
  stencil('cargo',0,0,512,96,[],'#354957');
  alpineMark(10,19,1);
  ink.font='900 56px sans-serif';ink.fillText('ALPINE FREIGHT',298,49,397);
  stencil('tail',0,98,256,62,[['ALP–714',44,.5]],'#344854');
  stencil('ridge',260,98,80,62,[],'#234d60');
  alpineMark(262,101,1);
  stencil('rescue',0,164,512,125,[['SECOURS EN MONTAGNE',40,.34],['ALPINE RESCUE  •  07',30,.74]],'#f1ece0','#374849');
  stencil('radio',0,294,512,90,[['RADIO  /  RELAY',47,.50]],'#f6f0df','#445758');
  stencil('field',0,390,512,110,[['POSTE DE SECOURS',44,.38],['FIRST AID',29,.77]],'#fff1da','#445758');
  stencil('unit',528,273,225,61,[['ALPINE  07',39,.5]],'#f4e8cf','#a53318');
  stencil('case',528,349,236,132,[['FRET  /  CARGO',25,.245],['YUL   047-9',32,.538],['▌▏▍▌▏▏▌▍▌▏▌',18,.84]],'#2e383f','#c6bfa4');
  stencil('alpine',775,351,235,114,[['SECOURS',40,.38],['UNITÉ  07',26,.74]],'#e9e4d6','#284248');
  for(const [letter,i] of [['A',0],['B',1]]){
    const x=526+i*244;stencil(letter,x,0,236,250,[[letter,229,.51]],'#b64028');
    // Interrupted strokes imitate stencil bridges and scuffed paint on snow.
    ink.clearRect(x+106,16,8,215);
    for(let j=0;j<360;j++)ink.clearRect(x+((j*137)%230),6+((j*83)%231),1+j%5,1+j%3);
  }
  const chartTex=new T.CanvasTexture(chart);chartTex.colorSpace=T.SRGBColorSpace;chartTex.anisotropy=4;
  const markings=new T.MeshStandardMaterial({name:'whiteout-field-stencils',map:chartTex,transparent:true,
    depthWrite:false,alphaTest:.20,side:T.DoubleSide,roughness:.96,polygonOffset:true,polygonOffsetFactor:-1});
  function print(key,corners,n){face(markings,corners,n,1,cells[key]);}
  function site(letter,x,y,z){
    const w=1.42,d=1.64;
    print(letter,[[x-w,y,z+d],[x+w,y,z+d],[x+w,y,z-d],[x-w,y,z-d]],[0,1,0]);
  }

  function cabin({id,position:[x,y,z],size:[w,h,d]}) {
    const left=x-w/2,right=x+w/2,near=z+d/2,far=z-d/2,eave=y+h*.72,ridge=y+h;
    function endgrain(cx,cy,cz,side,alongX){
      const disk=[],uv=[];
      for(let j=0;j<8;j++){
        const a=(j+.5)*Math.PI/4,c=Math.cos(a),s=Math.sin(a);
        disk.push(alongX?[cx+side*.002,cy+s*thick*.585,cz+c*.114]:
          [cx+c*.115,cy+s*thick*.595,cz+side*.002]);
        uv.push([.5+c*.48,.5+s*.48]);
      }
      face(kit.endgrain,disk,alongX?[side,0,0]:[0,0,side],1,uv);
    }
    block(timber,x,y,z,w,eave-y,d,.88);
    // Chamfered log courses and staggered end grain are visible even at a
    // grazing angle. The lowest 35 cm is a continuous glacial kickplate.
    const rows=Math.ceil((eave-y-.35)/.28),thick=(eave-y-.35)/rows;
    for(let j=0;j<rows;j++){
      const yy=y+.35+(j+.5)*thick,over=j%2?.085:.17;
      for(const zz of [far,near])beam(timber,[left-over,yy,zz],[right+over,yy,zz],.115,thick*.59,8);
      for(const xx of [left,right])beam(timber,[xx,yy,far-over],[xx,yy,near+over],.116,thick*.60,8);
      for(const sign of [-1,1]){
        for(const zz of [far,near])endgrain(x+sign*(w/2+over),yy,zz,sign,true);
        for(const xx of [left,right])endgrain(xx,yy,z+sign*(d/2+over),sign,false);
      }
    }
    block(trim,x,y,z,w+.27,.35,d+.27);
    for(const sign of [-1,1]){
      const ze=z+sign*(d/2+.36),r0=[left-.39,ridge,z],r1=[right+.39,ridge,z],
        e0=[left-.39,eave-.12,ze],e1=[right+.39,eave-.12,ze];
      // An exposed dark fascia separates the snow cover from the log wall.
      const roof=[r0,r1,e1,e0],caps=roof.map(([a,b,c])=>[a,b+.15,c]);
      face(kit.roof,roof,[0,1,sign]);
      face(snow,caps,[0,1,sign]);
      face(kit.bridgeWood,[e0,e1,caps[2],caps[3]],[0,0,sign]);
      for(const [a,b] of [[0,3],[1,2]])face(kit.bridgeWood,[roof[a],roof[b],caps[b],caps[a]],[a===0?-1:1,0,0]);
      for(let i=0;i<9;i++){
        const a=left+.19+i*w/9,depth=.11+.24*(.5+.5*Math.sin(i*12.33+x+ze));
        if(sign>0 && Math.abs(a-(x-.15*w))<1.36)continue;
        lathe(kit.icicle,a,eave-.10-depth,ze,[[0,.004],[depth,.045]],5);
      }
      for(const xx of [left,right]){
        face(timber,[[xx,eave,far],[xx,eave,near],[xx,ridge,z]],[xx===left?-1:1,0,0],.89);
        beam(kit.bridgeWood,[xx,eave,ze],[xx,ridge+.04,z],.081,.081);
      }
    }
    const doorX=x-.15*w,front=near+.136;
    block(kit.charcoal,doorX,y+.035,front,1.02,1.99,.075);
    block(kit.bridgeWood,doorX,y+.08,front+.046,.84,1.84,.035);
    for(const xx of [doorX-.44,doorX+.44])block(timber,xx,y+.045,front+.086,.09,1.97,.085);
    block(timber,doorX,y+1.94,front+.076,1.04,.11,.09);
    block(trim,doorX,y,front+.079,.84,.35,.022);
    block(glass,doorX,y+1.26,front+.077,.48,.52,.018);
    block(air,doorX+.28,y+.98,front+.107,.132,.041,.07);
    const stepW=1.65;
    block(kit.paving,doorX,y,near+.22,stepW,.115,.46,.87,snow);
    const label=id==='radio-hut'?'radio':id==='field-dispensary'?'field':'rescue';
    const boardY=Math.max(2.05,(eave-y)-.66),len=Math.min(2.47,w*.45),xx=doorX;
    block(dark,xx,y+boardY-.044,front+.305,len+.1,.517,.118);
    for(const sx of [-1,1])block(dark,xx+sx*len*.43,y+boardY+.28,front+.196,.061,.216,.29);
    print(label,[[xx-len/2,y+boardY,front+.372],[xx+len/2,y+boardY,front+.372],
      [xx+len/2,y+boardY+.43,front+.372],[xx-len/2,y+boardY+.43,front+.372]],[0,0,1]);
    const chimneyX=x+w*.25;
    // Each building gets its own trim and a vented gable. Shutters sit
    // open against the logs. The inner sash stays at the sealed window.
    const paint=id==='radio-hut'?blue:id==='rescue-station'?oxide:green;
    const lampX=doorX-.86;
    block(dark,lampX,y+1.59,front+.014,.15,.41,.092);
    beam(dark,[lampX,y+1.91,front],[lampX,y+1.91,front+.31],.034);
    lathe(dark,lampX,y+1.80,front+.29,[[0,.168],[.12,.071]],10);
    lathe(kit.lamplight,lampX,y+1.57,front+.29,[[0,.082],[.23,.103]],10);
    lathe(dark,lampX,y+1.51,front+.29,[[0,.105],[.068,.107]],8);
    for(const s of [-1,1]){
      const a=front+.29;
      beam(dark,[lampX+s*.096,y+1.55,a],[lampX+s*.096,y+1.81,a],.014);
    }
    // Steel straps, storm battens and a coloured door surround.
    for(let i=0;i<6;i++)block(paint,doorX+(i-2.5)*.134,y+.35,front+.072,.129,.84,.021,.92+.06*Math.sin(4*i));
    for(const v of [.48,1.74]) {
      block(dark,doorX-.32,y+v,front+.124,.39,.06,.024);
      for(const u of [-.40,-.23])block(kit.bronze,doorX+u,y+v+.011,front+.14,.04,.039,.011);
    }
    for(const s of [-1,1]){
      block(paint,doorX+s*.48,y+.16,front+.128,.11,1.82,.062);
      block(timber,doorX+s*.249,y+1.22,front+.102,.045,.585,.04);
    }
    block(timber,doorX,y+1.505,front+.10,.49,.039,.045);
    for(const v of [1.21,1.786])block(timber,doorX,y+v,front+.107,.55,.048,.046);
    for(const s of [-1,1]){
      const xx=x+s*(w/2+.142);
      block(dark,xx,eave+.048,z,.082,.37,1.08);
      for(let j=0;j<5;j++)block(paint,xx+s*.046,eave+.063+j*.069,z,.088,.038,1.11);
      for(const k of [-1,1]){
        const a=z+k*(d*.5+.305);
        beam(paint,[xx+s*.032,eave-.132,a],[xx+s*.032,ridge-.045,z],.08,.075);
        beam(timber,[xx,eave-.62,a-k*.62],[xx+s*.19,eave-.19,a-k*.25],.055);
      }
      block(paint,xx,eave-.15,z,.115,.147,d+.64);
      block(kit.snow,xx+s*.015,eave-.01,z,.15,.044,d+.31);
    }
    for(const sign of [-1,1]){
      const zz=z+sign*(d/2+.36);
      block(paint,x,eave-.213,zz,w+.81,.097,.112);
      block(dark,x,eave-.136,zz+sign*.063,w+.84,.063,.04);
      block(snow,x,eave+.008,zz+sign*.024,w+.83,.071,.144);
      for(let i=0;i<=8;i++){
        const u=left+.08+(w-.16)*i/8;
        block(timber,u,eave-.28,zz-sign*.17,.10,.13,.41,.78);
      }

      for(const side of [-1,1])block(air,chimneyX+side*.178,ridge+.51,z-.55+sign*.17,.042,.17,.042);
    }
    block(dark,chimneyX,ridge-.30,z-.55,.54,.11,.55);
    block(dark,chimneyX,ridge+.45,z-.55,.42,.08,.41);
    block(snow,chimneyX,ridge+.737,z-.55,.53,.073,.55);
    if(id==='radio-hut'){
      const px=x-w*.35,top=ridge+2.64;
      for(let j=0;j<5;j++){
        const a=px-.61+.315*j;
        beam(air,[a,top-.1,z-.36],[a,top-.1,z+.36],.019);
      }
      for(let j=0;j<6;j++)beam(j%2?oxide:shell,[px,ridge+j*.39,z],[px,ridge+j*.39+.39,z],.062,.062,6);
      lathe(lens,px,top-.02,z,[[0,.066],[.095,.057]],8);
      // The aerial feed terminates in a junction box beside the entry.
      const bx=x+.39;
      block(dark,bx,y+1.02,front+.073,.41,.6,.135);
      block(blue,bx,y+1.055,front+.15,.355,.52,.034);
      for(let j=0;j<4;j++)block(dark,bx,y+1.14+.061*j,front+.17,.245,.025,.019);
      beam(dark,[bx,y+.36,front+.074],[bx,eave-.08,front+.074],.026);
      beam(dark,[bx,eave-.08,front+.074],[px,ridge+.15,z],.023);
    }else{
      // A white rescue cross on a vermilion enamel plaque.
      const u=doorX+.94;
      block(dark,u,y+1.17,front+.044,.66,.66,.074);
      block(oxide,u,y+1.20,front+.093,.60,.60,.035);
      block(kit.paper,u,y+1.28,front+.116,.15,.44,.017);
      block(kit.paper,u,y+1.42,front+.127,.44,.15,.017);
    }
    function windowOn(frontWindow,cx,cz,sign){
      const at=(u,v,t)=>frontWindow?[cx+u,y+v,cz+sign*t]:[cx+sign*t,y+v,cz+u];
      const b=(m,u,v,t,width,height,thickness)=>block(m,...at(u,v,t),frontWindow?width:thickness,height,frontWindow?thickness:width);
      b(dark,0,1.04,.145,1.15,1.03,.046);
      b(amber,0,1.10,.173,.97,.88,.018);
      b(timber,0,1.07,.192,.052,.97,.056);b(timber,0,1.52,.194,1.10,.065,.056);
      for(const side of [-1,1])b(kit.bridgeWood,side*.57,1.02,.19,.095,1.15,.10);
      b(snow,0,1.01,.215,1.36,.08,.19);b(paint,0,2.03,.19,1.34,.10,.14);
      b(paint,0,.954,.21,1.34,.08,.20);
      for(const k of [-1,1]){
        b(paint,k*.552,1.048,.218,.11,1.04,.104);
        b(dark,k*.767,1.044,.149,.304,1.05,.051);
        for(let j=0;j<9;j++)b(paint,k*.767,1.065+j*.113,.192,.278,.097,.043);
        for(const h of [1.165,1.898]){
          b(dark,k*.70,h,.222,.31,.048,.03);
          b(kit.bronze,k*.79,h+.004,.244,.04,.04,.014);
        }
        b(air,k*.238,1.071,.186,.021,.93,.022);
      }
      b(snow,0,2.123,.19,1.34,.048,.16);
    }
    for(const sign of [-1,1]){
      windowOn(false,x+sign*w/2,z,sign);
      windowOn(true,x+sign*w*.26,far,-1);
    }
    windowOn(true,x+w*.27,near,1);

    block(air,chimneyX,ridge-.40,z-.55,.34,1.07,.36);
    block(kit.charcoal,chimneyX,ridge+.66,z-.55,.49,.08,.52);
    if(id==='radio-hut'){
      const poleX=x-w*.35,top=ridge+2.64;
      beam(air,[poleX,ridge,z],[poleX+.06,top,z],.042,.042,6);
      beam(air,[poleX-.61,top-.10,z-.23],[poleX+.65,top-.10,z+.23],.022,.022,5);
      for(const sign of [-1,1])beam(dark,[poleX,top-.52,z],[poleX+sign*1.66,eave+.14,z+sign*1.85],.011,.011,4);
    }
  }

  function tent({position:[x,y,z],size:[w,h,d]}) {
    const p=(s,v,t)=>[x+s*w/2,y+v*h,z+t*d/2];
    const cross=[[-1,.03],[-.94,.42],[-.62,.75],[0,1],[.62,.75],[.94,.42],[1,.03]];
    for(let k=0;k<cross.length-1;k++){
      const [t,a]=cross[k],[u,b]=cross[k+1];
      function pt(i,t,v){
        const s=i/4*2-1,sag=(i%2)*.042*Math.max(0,1-Math.abs(t)*.4);
        return p(s,v-sag,t-Math.sign(t)*sag*.42);
      }
      for(let i=0;i<4;i++)face(canvas,[pt(i,t,a),pt(i,u,b),pt(i+1,u,b),pt(i+1,t,a)],[0,1,t+u],.86+.03*((i+k)%4));
      for(const s of [-1,0,1])beam(kit.rope,p(s,a,t),p(s,b,u),.029,.028,6);
      if(k===2||k===3){
        for(let i=0;i<4;i++){
          const [a,b,c,d]=[pt(i,t,cross[k][1]),pt(i,u,cross[k+1][1]),pt(i+1,u,cross[k+1][1]),pt(i+1,t,cross[k][1])];
          const lerp=(p,q,f)=>p.map((v,j)=>v+(q[j]-v)*f+(j===1?.046:0));
          const extent=j=>.29+.18*Math.sin(j*2.3+z+k);
          const lo=k===2?1-extent(i):0,hi=k===2?1:extent(i);
          const nextLo=k===2?1-extent(i+1):0,nextHi=k===2?1:extent(i+1);
          face(snow,[lerp(a,b,lo),lerp(a,b,hi),lerp(d,c,nextHi),lerp(d,c,nextLo)],[0,1,0]);
        }
      }
    }
    for(const sign of [-1,1]){
      face(canvas,cross.map(([t,v])=>p(sign,v,t)),[sign,0,0],.85);
      const cloth=[p(sign*1.003,.04,-.49),p(sign*1.003,.04,.49),p(sign*1.003,.81,0)];
      face(kit.flagGreen,cloth,[sign,0,0],.66);
      beam(kit.rope,p(sign*1.008,.04,.01),p(sign*1.008,.81,0),.018);
      for(const side of [-1,1]){
        const seam=(a,t)=>p(sign*1.01,a,side*t);
        beam(kit.rope,seam(.16,.49),seam(.81,0),.018,.018,5);
        const corners=[seam(.255,.45),seam(.255,.792),seam(.48,.792),seam(.48,.45)];
        face(dark,corners,[sign,0,0]);
        for(let i=0;i<4;i++)beam(kit.rope,corners[i],corners[(i+1)%4],.017);
        for(const a of [.55,.68])beam(timber,seam(.26,a),seam(.48,a),.012);
      }
      const badge=(a,t)=>p(sign*1.042,a,-sign*t);
      block(steel,x+sign*(w/2+.053),y+.52*h,z,.062,.197*h,d*.309);
      print('alpine',[badge(.535,-.292),badge(.535,.292),badge(.705,.292),badge(.705,-.292)],[sign,0,0]);
      beam(kit.rope,p(sign*1.01,.75,-.28),p(sign*1.01,.75,.28),.048,.048,7);
      for(const side of [-1,1]){
        for(const k of [.03,.42,.75]){
          const z=k===.03?1:k===.42?.94:.62;
          const u=p(sign,k,side*z);
          block(orange,...u,.091,.104,.086);
        }
      }
      for(const side of [-1,1]){
        const anchor=p(sign*1.14,.01,side*1.13);
        beam(kit.rope,p(sign,.42,side*.94),anchor,.013,.013,5);
        beam(dark,anchor,[anchor[0],anchor[1]+.17,anchor[2]],.020);
      }
    }
    // Follow the canvas batter so the ice remains flush on the kick wall.
    for(const sign of [-1,1]){
      const t=sign*(1-.06*(.35/h-.03)/.39);
      face(trim,[p(-1,0,sign),p(1,0,sign),p(1,.35/h,t+sign*.008),p(-1,.35/h,t+sign*.008)],[0,.10,sign]);
      face(trim,[p(sign*1.007,0,-1),p(sign*1.007,0,1),p(sign*1.007,.35/h,Math.abs(t)),p(sign*1.007,.35/h,-Math.abs(t))],[sign,0,0]);
    }
  }
  function snowcat({position:[x,y,z],size:[w,h,d]}) {
    const at=(a,v,f)=>[x+a*w,y+v*h,z+f*d];
    const b=(m,a,v,f,width,height,length,shade=1,top=m)=>block(m,...at(a,v,f),width*w,height*h,length*d,shade,top);
    for(const side of [-1,1]){
      // Bogies remain visible inside the continuous belt; indexed tread bars
      // cover the lower straight and the leading/trailing curved segments.
      const points=[[-.49,.20],[-.45,.30],[.37,.30],[.48,.23],[.49,.14],[.42,.004],[-.42,.004],[-.49,.11]];
      for(let i=0;i<points.length;i++){
        const a=points[i],c=points[(i+1)%points.length];
        face(dark,[at(side*.31,a[1],a[0]),at(side*.50,a[1],a[0]),at(side*.50,c[1],c[0]),at(side*.31,c[1],c[0])],[0,(a[1]+c[1])>.38?1:-1,0]);
      }
      face(dark,points.map(([f,v])=>at(side*.409,v,f)),[side,0,0],.46);
      for(let i=0;i<6;i++){
        const f=-.38+i*.152,r=i===0||i===5?.179:.209;
        beam(dark,at(side*.30,.158,f),at(side*.491,.158,f),r,r,12);
        beam(air,at(side*.49,.158,f),at(side*.50,.158,f),r*.65,r*.65,12);
        beam(dark,at(side*.50,.158,f),at(side*.505,.158,f),r*.28,r*.28,8);
      }
      for(let j=0;j<18;j++){
        const f=-.43+j*.0505;
        b(air,side*.409,.281,f,.195,.024,.011,.62);
      }
    }
    b(dark,0,.258,0,.78,.14,.87);
    b(orange,0,.355,0,.88,.17,.88,.9);
    b(shell,0,.489,-.025,.91,.063,.82,1,snow);
    const wind=[[-.43,.55],[-.31,.925],[-.03,.93],[.014,.57]];
    for(const side of [-1,1]){
      const pts=wind.map(([f,v])=>at(side*(v>.8?.365:.425),v,f));
      face(glass,pts,[side,.15,0]);
      for(let i=0;i<4;i++)beam(shell,pts[i],pts[(i+1)%4],.032,.031);
      beam(shell,at(side*.40,.58,-.18),at(side*.37,.92,-.18),.026,.025);
      b(dark,side*.434,.48,-.087,.018,.028,.055);
    }
    face(glass,[at(-.423,.552,-.43),at(.423,.552,-.43),at(.365,.925,-.31),at(-.365,.925,-.31)],[0,.22,-1]);
    beam(shell,at(0,.56,-.427),at(0,.925,-.31),.031,.026);
    b(shell,0,.917,-.169,.80,.054,.319,1,snow);
    for(const side of [-1,1])b(amber,side*.32,.416,-.442,.13,.066,.019);
    b(dark,0,.386,-.449,.44,.102,.027);
    for(let j=0;j<4;j++)b(air,0,.395+j*.023,-.467,.38,.008,.008);
    b(shell,0,.514,.236,.79,.305,.394,.96,snow);
    b(orange,0,.667,.236,.80,.041,.399);
    for(const side of [-1,1]){
      b(dark,side*.4,.639,.225,.014,.127,.275);
      b(glass,side*.408,.652,.225,.014,.105,.25);
      for(const f of [.126,.322])b(air,side*.408,.542,f,.018,.077,.02);
    }
    const back=.437;
    b(dark,0,.526,back,.69,.273,.014);
    for(const side of [-1,1]){
      b(shell,side*.168,.540,back+.009,.313,.247,.021,.93);
      b(dark,side*.158,.653,back+.022,.21,.098,.008);
      b(glass,side*.158,.661,back+.028,.175,.079,.007);
      b(dark,side*.044,.586,back+.025,.049,.018,.018);
      for(const v of [.573,.721])b(air,side*.30,v,back+.024,.073,.015,.015);
      b(dark,side*.414,.376,.445,.081,.058,.023);
      b(orange,side*.414,.385,.459,.067,.036,.012);
    }
    b(dark,0,.251,.458,.78,.059,.068);
    b(air,0,.272,.493,.38,.016,.05);
    b(kit.charcoal,0,.377,.449,.23,.061,.014);
    b(kit.paper,0,.384,.460,.156,.042,.007);
    for(const side of [-1,1]){
      beam(dark,at(side*.365,.827,.13),at(side*.365,.827,.35),.024);
      for(const f of [.13,.35])beam(air,at(side*.365,.827,f),at(side*.365,.812,f),.019);
    }
    // The rear carrier doors, rack, and strapped weather cases share the
    // vehicle's original envelope, including the top of its cab.
    b(dark,0,.813,.238,.74,.025,.36);
    for(const side of [-1,1]){
      b(side===1?blue:oxide,side*.18,.84,.236,.316,.098,.28);
      for(const f of [.145,.32])b(dark,side*.18,.84,f,.325,.104,.018);
      b(kit.snow,side*.18,.944,.23,.318,.012,.217);
      b(steel,side*.443,.31,-.015,.11,.042,.817);
      b(kit.red,side*.434,.387,-.214,.02,.078,.35);
      for(let j=0;j<7;j++)b(dark,side*.449,.395,-.329+j*.027,.017,.068,.011);
      beam(dark,at(side*.39,.72,-.319),at(side*.47,.69,-.34),.019);
      b(dark,side*.47,.65,-.34,.056,.113,.023);
      b(air,side*.47,.659,-.325,.043,.09,.011);
      b(air,side*.398,.312,.459,.009,.108,.02);
      for(let j=0;j<6;j++){
        const f=-.38+j*.152;
        beam(oxide,at(side*.504,.158,f),at(side*.512,.158,f),.054,.054,8);
        for(let k=0;k<4;k++){
          const a=k*Math.PI/2;
          beam(steel,at(side*.497,.158+.037*Math.cos(a),f+.017*Math.sin(a)),
            at(side*.507,.158+.037*Math.cos(a),f+.017*Math.sin(a)),.014,.014,5);
        }
      }
      for(let j=0;j<19;j++)b(steel,side*.41,.007,-.411+j*.045,.199,.043,.012);
      b(kit.paper,side*.411,.56,.069,.018,.035,.033);
      b(lens,side*.38,.394,.475,.071,.03,.011);
      b(dark,side*.28,.97,-.29,.21,.03,.031);
      for(const j of [-1,1])b(kit.lamplight,side*.28+j*.049,.976,-.308,.071,.017,.009);
    }
    b(dark,0,.544,.47,.03,.24,.021);
    b(steel,0,.829,.416,.69,.023,.021);
    b(oxide,0,.392,.461,.231,.052,.016);
    print('unit',[at(-.105,.391,.472),at(.105,.391,.472),at(.105,.444,.472),at(-.105,.444,.472)],[0,0,1]);
    lathe(orange,x,y+h*.968,z-d*.133,[[0,.095],[.114,.085],[.135,.054]],10);
  }
  const crate=G.props.build('crate_wood',{seed:37,wear:.70});
  // Keep the shared Chokepoint crate joinery; its disposable stencil
  // generators would otherwise add one material pass per label.
  const labels=[];crate.traverse(obj=>{if(obj.material?.name==='label')labels.push(obj);});
  for(const label of labels)label.removeFromParent();
  const bounds=new T.Box3().setFromObject(crate),size=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3());
  function supply({position:[x,y,z],size:[w,h,d]}){
    crate.scale.set(w/size.x,h/size.y,d/size.z);
    crate.position.set(x-center.x*crate.scale.x,y-bounds.min.y*crate.scale.y,z-center.z*crate.scale.z);
    draw.model(crate);
    const a=x+w*.17,v=y+h*.45,l=w*.142,r=l*.53;
    for(const sign of [-1,1]){
      const at=(u,h)=>[a+u*sign,v+h,z+sign*(d*.5+.002)];
      print('case',[at(-l,-r),at(l,-r),at(l,r),at(-l,r)],[0,0,sign]);
    }
    // Wind scours the southern boards and leaves a patch of snow on the lid.
    face(snow,[[x-.46*w,y+h+.013,z-.43*d],[x+.43*w,y+h+.013,z-.43*d],[x+.39*w,y+h+.013,z-.11*d],
      [x+.03*w,y+h+.013,z+.15*d],[x-.36*w,y+h+.013,z+.28*d]],[0,1,0],.96);
  }

  function beacon(prop){
    const {kind,id,position:[x,,z]}=prop;
    const deck=id.startsWith('deck-flare-');
    const y=deck?layout.bridgeAt(x):layout.groundAt(x,z);
    const fire=kind==='campfire',lit=nightGlow>.015;
    if(fire){
      // Snow has melted back to a bed of charcoal within the granite ring.
      lathe(kit.shade,x,y+.009,z,[[0,.64],[.031,.62]],17);
      for(let j=0;j<10;j++){
        const a=j*2*Math.PI/10+.19,px=x+.59*Math.cos(a),pz=z+.59*Math.sin(a);
        lathe(kit.rock,px,y+.015,pz,[[0,.16],[.11,.185],[.19+.035*Math.sin(j*5.4),.093]],6,a);
      }
      for(let i=0;i<4;i++){
        const a=i*.87+.22;
        beam(i%2?kit.shade:timber,[x-.49*Math.cos(a),y+.11+i*.019,z-.49*Math.sin(a)],
          [x+.49*Math.cos(a),y+.17+i*.019,z+.49*Math.sin(a)],.096,.083,8);
      }
      lathe(coals,x,y+.17,z,[[0,.24],[.07,.28],[.10,.17]],11);
    } else {
      lathe(steel,x,y-.06,z-.10,[[0,.117],[.09,.117],[.135,.071]],8);
      lathe(kit.bronze,x,y+.029,z-.10,[[0,.107],[.021,.093]],8);
      beam(dark,[x,y+.011,z-.13],[x+.04,y+.24,z+.13],.048,.048,8);
      beam(orange,[x+.016,y+.12,z],[x+.055,y+.34,z+.19],.052,.052,8);
      beam(lit?coals:kit.paper,[x+.055,y+.33,z+.19],[x+.060,y+.36,z+.21],.054,.054,8);
    }
    if(lit)emitters.push({id,x:fire?x:x+.06,y:y+(fire?.24:.36),z:fire?z:z+.21,
      ground:y,fire,deck,color:fire?0xffa142:0xff5331});
  }
  for(const prop of layout.props){
    catalogue[prop.kind]=(catalogue[prop.kind]||0)+1;
    if(prop.kind==='aircraft'){
      aircraft(prop.position);
      const p=whiteoutAircraftFrame(prop.position);
      for(const sign of [-1,1]){
        function label(key,s0,s1,y0,y1,t0,t1){
          const a=sign>0?s1:s0,b=sign>0?s0:s1;
          print(key,[p(a,y0,t0*sign),p(b,y0,t0*sign),p(b,y1,t1*sign),p(a,y1,t1*sign)],[.85749*sign,.4,-.51450*sign]);
        }
        // Fit the stencil to the curved skin above the ports. Splitting
        // the print avoids pushing the centre of a flat quad into the hull.
        const corners=cells.cargo;
        for(let j=0;j<4;j++){
          const at=(u,v)=>{
            const s=sign>0?-.66-u*2.86:-3.52+u*2.86,h=2.26+.36*v;
            const r=1.576-.062*Math.max(0,-2.75-s);
            const t=r*Math.sqrt(1-((h-1.49)/1.46)**2)+.038;
            return p(s,h,t*sign);
          };
          const a=j/4,b=(j+1)/4;
          const uv=(u,v)=>[corners[u][0],corners[0][1]+v*(corners[2][1]-corners[0][1])];
          face(markings,[at(0,a),at(1,a),at(1,b),at(0,b)],[.85749*sign,.6,-.51450*sign],1,
            [uv(0,a),uv(1,a),uv(1,b),uv(0,b)]);
        }
        label('tail',-8.24,-7.24,3.91,4.16,.142,.142);
        label('ridge',-8.01,-7.47,4.18,4.599,.145,.145);
      }
    }else if(prop.kind==='cabin')cabin(prop);
    else if(prop.kind==='tent')tent(prop);
    else if(prop.kind==='snowcat')snowcat(prop);
    else if(prop.kind==='crate')supply(prop);
    else beacon(prop);
  }
  site('A',20,4.545,27);site('B',82,4.045,24);
  const lights=[],clock={value:0};
  if(emitters.length){
    // All flame tongues and sparks share one animated mesh; their bases stay
    // attached to their individual firebeds even at a low simulation rate.
    const positions=[],colors=[],heights=[],phases=[],v=new T.Color();
    function vertex(x,y,z,h,phase,color,power){
      positions.push(x,y,z);heights.push(h);phases.push(phase);
      v.setHex(color).multiplyScalar(power);colors.push(v.r,v.g,v.b);
    }
    for(const [j,e] of emitters.entries()){
      const size=e.fire?1:.38, count=e.fire?10:6,phase=j*2.89;
      for(let i=0;i<count;i++){
        const a=2*Math.PI*i/count,dx=.155*size*Math.cos(a),dz=.155*size*Math.sin(a),
          x=e.x+dx,z=e.z+dz,r=(.083+.023*Math.sin(i*8.14))*size,h=(.37+.42*(.5+.5*Math.sin(i*5.47+j)))*size;
        const ring=Array.from({length:5},(_,k)=>[x+r*Math.cos(k*2*Math.PI/5),e.y+.035,z+r*Math.sin(k*2*Math.PI/5)]);
        for(let k=0;k<5;k++){
          const points=[ring[k],ring[(k+1)%5],[x+.070,e.y+h,z-.026]];
          for(let n=0;n<3;n++)vertex(...points[n],n===2?h:0,phase+i*.65,n===2?(e.fire?0xff5e0d:0xff2812):0xffdc85,n===2?2.6:5.5);
        }
      }
      for(let i=0;i<6;i++){
        const a=i*8.72+j,h=(.43+i*.123)*size,px=e.x+Math.cos(a)*size*.21+.055*i*size,pz=e.z+Math.sin(a)*size*.15;
        for(const [dx,dy,dz] of [[-.014,0,0],[.012,.004,.008],[.005,.042,-.012]])
          vertex(px+dx,e.y+h+dy,pz+dz,h,phase+.73*i,0xffb13d,2.85);
      }
    }
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.setAttribute('fireHeight',new T.Float32BufferAttribute(heights,1));
    geo.setAttribute('firePhase',new T.Float32BufferAttribute(phases,1));
    const flame=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:true});
    flame.onBeforeCompile=shader=>{
      shader.uniforms.uWhiteoutFireTime=clock;
      shader.vertexShader='uniform float uWhiteoutFireTime;attribute float fireHeight;attribute float firePhase;\n'+shader.vertexShader.replace(
        '#include <begin_vertex>',`#include <begin_vertex>
        float phase=uWhiteoutFireTime*6.+firePhase;
        transformed.x+=fireHeight*(.14*sin(phase)+.07*cos(phase*1.63));
        transformed.y+=fireHeight*.15*cos(phase*.94);
        transformed.z+=fireHeight*.10*cos(phase*1.38);`);
    };
    const glow=new T.Mesh(geo,flame);glow.name='whiteout-flames-and-sparks';root.add(glow);
    // A broad soft reflection remains visible across the canyon. Three nearby
    // light slots also illuminate snow, faces, equipment, roofs and cave walls.
    const canvasGlow=document.createElement('canvas');canvasGlow.width=canvasGlow.height=96;
    const ctx=canvasGlow.getContext('2d'),g=ctx.createRadialGradient(48,48,0,48,48,48);
    g.addColorStop(0,'rgba(255,255,255,.88)');g.addColorStop(.17,'rgba(255,255,255,.62)');
    g.addColorStop(.5,'rgba(255,255,255,.16)');g.addColorStop(1,'rgba(255,255,255,0)');
    ctx.fillStyle=g;ctx.fillRect(0,0,96,96);
    const tex=new T.CanvasTexture(canvasGlow),verts=[],tints=[],uv=[];
    for(const e of emitters){
      // The narrow deck receives illumination directly from the nearest flare.
      // A flat ground reflection here would hang over the river at deck height.
      if(e.deck)continue;
      const r=e.fire?2.85:1.65;
      v.setHex(e.color).multiplyScalar(.28*nightGlow);
      for(const [a,b] of [[-1,-1],[-1,1],[1,1],[-1,-1],[1,1],[1,-1]]){
        const x=e.x+a*r,z=e.z+b*r;
        verts.push(x,layout.groundAt(x,z)+.024,z);tints.push(v.r,v.g,v.b);uv.push((a+1)/2,(b+1)/2);
      }
    }
    const plane=new T.BufferGeometry();
    plane.setAttribute('position',new T.Float32BufferAttribute(verts,3));plane.setAttribute('color',new T.Float32BufferAttribute(tints,3));
    plane.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    const halo=new T.Mesh(plane,new T.MeshBasicMaterial({map:tex,vertexColors:true,transparent:true,depthWrite:false,
      blending:T.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-1}));
    halo.name='whiteout-beacon-snow-reflections';root.add(halo);
    for(let i=0;i<Math.min(3,emitters.length);i++){
      const light=new T.PointLight(0xffae54,0,13,2);
      light.name='whiteout-firelight-'+i;root.add(light);lights.push(light);
    }
  }
  let nextSort=-1,chosen=[];
  function update(dt=0){
    if(!emitters.length)return;
    clock.value+=Math.max(0,dt);
    if(clock.value>=nextSort){
      const eye=G.camera.position;
      for(const e of emitters)e.distance=(eye.x-e.x)**2+(eye.z-e.z)**2+(eye.y-e.y)**2;
      chosen=emitters.slice().sort((a,b)=>a.distance-b.distance).slice(0,lights.length);
      nextSort=clock.value+.16;
    }
    for(let i=0;i<lights.length;i++){
      const l=lights[i],e=chosen[i],s=clock.value*6.5+e.x;
      l.position.set(e.x,e.y+(e.fire?.54:.25),e.z);l.color.setHex(e.color);
      l.intensity=nightGlow*(e.fire?58:32)*(.92+.068*Math.sin(s)+.033*Math.cos(s*2.11));
      l.distance=e.fire?15:10;
    }
  }
  update();
  return {catalogue,lights,emitters,update};
}

export { buildWhiteoutProps, createWhiteoutProps, whiteoutPropHulls };
