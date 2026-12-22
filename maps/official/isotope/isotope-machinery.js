
// Close-range service details remain on the machinery's existing footprint.
// No extra obstacles or lights are registered with the controller.
function isotopePlantEquipment(layout,main,kit,elevation) {
  const {box,beam,face,lathe}=main;
  const {darkSteel:iron,zinc,paint,oxide,yellow,amber,ice,copper,ink}=kit;
  const tube=(m,a,b,r,n=10)=>beam(m,a,b,r,r,n);
  function arc(m,x,y,z,r0,r1,t0,t1,n){
    const at=(i,r)=>[x+Math.sin(i)*r,y,z+Math.cos(i)*r];
    for(let i=0;i<n;i++){
      const a=t0+i*(t1-t0)/n,b=t0+(i+1)*(t1-t0)/n;
      face(m,[at(a,r0),at(a,r1),at(b,r1),at(b,r0)],[0,1,0]);
    }
  }
  // Flush deck channels and castellated inspection covers.
  function drain(x,z,y,length,sideways=false){
    const strip=(m,a,b,c,d,h)=>{
      const p=(u,v)=>sideways?[x+v,y+h,z+u]:[x+u,y+h,z+v];
      face(m,[p(a,c),p(b,c),p(b,d),p(a,d)],[0,1,0]);
    };
    strip(iron,-.15,.15,0,length,.007);
    for(const dx of [-.16,.14])strip(zinc,dx,dx+.02,0,length,.009);
    for(let j=.025;j<length-.035;j+=.098)strip(zinc,-.14,.14,j,j+.033,.011);
  }
  for(const [x,z,y,l] of [[42.7,35,0,8],[51.3,35,0,8],[34.47,64,0,7],
    [51.48,64,0,7],[83.8,33,0,19],[70.92,39,0,15],[43.11,34,-5,10],[50.89,34,-5,10]])drain(x,z,y,l);
  drain(74,27.04,0,12,true);drain(63.2,32.38,-5,15.33,true);
  // Travel lanes stop short of the door and the transfer pit.
  function line(x,z,y,length,width,across=false,m=yellow){
    const a=across?length:width,b=across?width:length;
    face(m,[[x,y,z],[x+a,y,z],[x+a,y,z+b],[x,y,z+b]],[0,1,0]);
  }
  for(const x of [39.96,44.05,52.21,55.39])line(x,62.8,.013,8.42,.09);
  for(const x of [41.12,46.88])line(x,73.07,.013,4.81,.112);
  for(const x of [78.41,84.09])line(x,13.48,.012,14.62,.11);
  for(const z of [31.27,33.72])line(62.3,z,-4.987,16.49,.081,true);
  for(const z of [34.23,43.79])line(43.13,z,-4.987,7.74,.069,true,ink);
  for(const [x,z] of [[42,67.4],[53.8,67.4],[81.25,22.65]]){
    for(let j=0;j<3;j++)for(const s of [-1,1]){
      const h=z+j*.56;
      face(ink,[[x,.012,h],[x+s*.68,.012,h+.35],[x+s*.68,.012,h+.55],[x,.012,h+.2]],[0,1,0]);
    }
  }
  const vessel=layout.props.find(p=>p.type==='reactor'),[x,y,z]=vessel.position;
  const tau=2*Math.PI,ring=(m,h,r,t)=>lathe(m,x,y+h,z,[[0,r],[t,r]],48);
  arc(iron,x,.007,z,2.73,3.58,0,tau,72);
  for(let i=0;i<48;i++){
    const a=i*tau/48;
    arc(i%2?yellow:kit.metal,x,.011,z,3.07,3.49,a,a+tau/48-.009,2);
    if(i%2===0)arc(ink,x,.008,z,3.72,3.78,a,a+tau/50,3);
    const bx=x+Math.sin(a)*2.84,bz=z+Math.cos(a)*2.84;
    lathe(zinc,bx,.008,bz,[[0,.057],[.022,.057]],6);
  }
  ring(iron,1.33,2.75,.23);ring(copper,1.39,2.77,.074);
  ring(iron,3.01,2.749,.24);ring(amber,3.13,2.764,.036);
  ring(paint,3.65,2.789,.29);ring(yellow,3.71,2.8,.095);
  ring(copper,4.18,2.58,.115);
  ring(iron,5.27,.898,.32);ring(ice,5.36,.918,.055);
  for(let i=0;i<24;i++){
    const t=i*tau/24,dx=Math.sin(t),dz=Math.cos(t);
    const p=(r,h)=>[x+dx*r,h,z+dz*r];
    tube(zinc,p(2.746,3.86),p(2.81,3.86),.048,6);
    if(i%3===0){
      tube(oxide,p(1.46,4.94),p(1.46,5.24),.161);
      tube(zinc,p(1.46,5.19),p(1.46,5.31),.198);
      tube(copper,p(1.46,5.31),p(.764,5.31),.089);
    }
    if(i%6!==2&&i%6!==4)continue;
    // External liquid lines follow the jacket. Keep them inside its box hull.
    tube(iron,p(2.787,.21),p(2.787,.73),.149);
    tube(i%6===2?copper:paint,p(2.787,.71),p(2.787,3.04),.135);
    for(const h of [.73,1.31,2.74])tube(zinc,p(2.787,h),p(2.787,h+.116),.168);
    tube(zinc,p(2.78,2.97),p(2.59,3.27),.104);
  }
  for(const s of [-1,1]){
    const e=elevation(main,'x',z+s*2.742,s);
    e.block(iron,x-.935,x+.935,1.65,2.94,-.23,.246);
    e.block(zinc,x-.873,x+.873,1.722,2.864,.014,.016);
    e.panel('A',x,2.296,1.65,1.044,.034);
    const side=elevation(main,'z',x+s*2.73,s);
    side.block(iron,z-.77,z+.77,1.72,2.9,-.2,.22);
    side.panel('scope',z,2.35,1.38,.71,.024);
    side.panel('bay1',z,1.898,1.38,.18,.025);
  }

  // Twin enclosed impellers with separate blades, rim bolts, axial caps
  // and illuminated inspection slots. Keep the existing hubs and guards.
  const skid=layout.props.find(p=>p.type==='turbine');
  const [tx,ty,tz]=skid.position,[w,h,d]=skid.size;
  for(const s of [-1,1]){
    const cx=tx+s*w*.236,cy=ty+h*.52;
    for(const end of [-1,1]){
      const base=tz+end*d*.482;
      const point=(t,r,off)=>[cx+Math.sin(t)*r,cy+Math.cos(t)*r,base+off*end];
      const disc=(m,a,b,r,n=30)=>tube(m,point(0,0,a),point(0,0,b),r,n);
      if(end<0)disc(iron,-.22,.005,.96);
      for(let i=0;i<18;i++){
        const t=i*tau/18;
        face(i%2?paint:zinc,[point(t,.24,.029),point(t+.16,.84,.018),
          point(t+.39,.84,.017),point(t+.15,.24,.051)],[0,0,end],.86);
        tube(zinc,point(t,1.017,-.074),point(t,1.017,.056),.044,6);
      }
      for(const [r,off,m,rad] of [[1,-.024,oxide,.087],[.905,.048,zinc,.036],[.772,.053,ice,.019],[.38,.062,iron,.025]]){
        for(let i=0;i<32;i++)tube(m,point(i*tau/32,r,off),point((i+1)*tau/32,r,off),rad,6);
      }
      disc(yellow,.051,.071,.27,18);disc(iron,.071,.084,.183,16);disc(zinc,.084,.09,.119,8);
    }
    for(let j=0;j<3;j++){
      const xx=cx+s*(.23+j*.222);
      tube(j===1?paint:copper,[xx,ty+3.18,tz-1.87],[xx,ty+3.18,tz+1.87],.086);
      for(const zz of [-1.55,-.23,1.59])tube(zinc,[xx,ty+3.18,tz+zz],[xx,ty+3.18,tz+zz+.08],.108);
    }
    const side=elevation(main,'z',tx+s*2.32,s);
    side.block(iron,tz-.64,tz+.64,ty+.58,ty+1.82,-.33,.41);
    side.panel('dial',tz-.331,ty+1.41,.49,.49,.089);
    side.panel('dial',tz+.331,ty+1.41,.49,.49,.089);
    side.panel('bay2',tz,ty+.83,1.18,.43,.093);
  }
  for(const end of [-1,1]){
    const e=elevation(main,'x',tz+end*2.5,end);
    e.block(oxide,tx-2.46,tx+2.46,ty+.04,ty+.44,0,.02);
    e.panel('B',tx,ty+.24,.84,.38,.028);
    for(const i of [-1,1])e.block(amber,tx+i*1.45-.46,tx+i*1.45+.46,ty+.18,ty+.25,.028,.014);
  }

  let count=0;
  for(const silo of layout.props.filter(p=>p.type==='silo')){
    const [sx,sy,sz]=silo.position;
    const label='tank'+(++count);
    for(const [axis,plane,at,side] of [['z',sx-2.445,sz,-1],['x',sz+2.445,sx,1]]){
      const panel=elevation(main,axis,plane,side);
      panel.block(iron,at-.806,at+.806,2.76,4.42,-.18,.21);
      panel.panel(label,at,3.59,1.47,1.47,.041);
      panel.block(amber,at-.56,at+.56,4.33,4.399,.035,.025);
    }
    for(const level of [2.44,5.84,6.41]){
      lathe(level===5.84?yellow:iron,sx,sy+level,sz,[[0,2.453],[.144,2.453]],40);
    }
    for(const s of [-1,1]){
      const xx=sx+s*1.29;
      tube(copper,[xx,.04,sz+2.1],[xx,6.17,sz+2.1],.089);
      for(const h of [.34,2.51,5.8])tube(zinc,[xx,h,sz+2.1],[xx,h+.119,sz+2.1],.134);
    }
    for(let j=0;j<12;j++){
      const a=j*tau/12;
      const ring=(t,h)=>[sx+Math.sin(t)*1.82,h,sz+Math.cos(t)*1.82];
      tube(iron,ring(a,6.92),ring(a,7.48),.033,5);
      tube(yellow,ring(a,7.48),ring(a+tau/12,7.48),.042,6);
    }
    arc(yellow,sx,.013,sz,2.76,2.84,0,tau,48);
  }
}

export { isotopePlantEquipment };
