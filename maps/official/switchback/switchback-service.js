import { createChasmMesher } from '../../shared/chasm-art.js';
import { nightshiftSedan } from '../../shared/nightshift-art.js';

// Three parked cars have one common trim kit. The fourth metal obstacle at
// the cliff is almost entirely buried in the rock. Dress its exposed hull
// as a retaining basket instead of leaving half a sedan inside the cliff.
function switchbackVehicles(T,root,layout,k,draw) {
  const {box,face,beam}=draw;
  const wire=k.iron,metal=k.steel;
  for(const b of layout.boxes.filter(b=>/^parked-car-(hull|cabin)-3$/.test(b.id))){
    const [x,y,z]=b.min,[X,Y,Z]=b.max,base=y<8.1?8:y;
    box(k.granite,x,base,z,X,Y,Z);
    for(let j=0;j<10;j++){
      const t=z+(Z-z)*j/9;
      box(wire,x-.016,base,t-.009,x+.012,Y,t+.009);
    }
    for(let h=base+.04;h<Y;h+=.151){
      box(wire,x-.018,h-.009,z,x+.02,h+.009,Z);
      box(wire,x,h-.009,z-.013,X,h+.009,z+.013);
    }
    box(wire,x-.02,Y-.044,z-.02,X,Y+.004,Z+.02);
    if(base===8){
      for(const a of [39,39.5,40])for(const dir of [-1,1])
        beam(k.paint,[x-.036,8.56,a-.112],[x-.036,8.56+dir*.28,a+.11],.016,.058);
    }
  }
  const tile=document.createElement('canvas');
  tile.width=tile.height=128;
  const ctx=tile.getContext('2d'),shade=ctx.createRadialGradient(64,64,0,64,64,64);
  shade.addColorStop(0,'rgba(22,14,9,.82)');
  shade.addColorStop(.6,'rgba(22,14,9,.55)');
  shade.addColorStop(1,'rgba(22,14,9,0)');
  ctx.fillStyle=shade;ctx.fillRect(0,0,128,128);
  const contact=new T.MeshBasicMaterial({map:new T.CanvasTexture(tile),transparent:true,depthWrite:false});
  contact.name='switchback-contact';
  const shadows=createChasmMesher(T,k);
  function shadow(x,y,z,w,d,slope=0) {
    const p=(u,v)=>[x+w*u,y+.018-v*d*slope,z+d*v];
    shadows.face(contact,[p(-1,-1),p(1,-1),p(1,1),p(-1,1)],[0,1,0],1,[[0,0],[1,0],[1,1],[0,1]]);
  }
  const carKit={carBlue:k.enamel,carOlive:k.wine,windshield:k.windscreen,rubber:k.tyre,
    metal,frame:wire,chalk:k.white,red:k.red};
  let extra={staticDraws:0,triangles:0};
  for(const prop of [...layout.landscape.cars,...layout.manor.sedans]){
    const {id,position:[x,y,z],size:[w,h,d]}=prop;
    if(id==='estate-car-3')continue;
    const slope=id==='estate-car-2'?8/43:0,across=w>d,L=Math.max(w,d),W=Math.min(w,d);
    const car=slope?createChasmMesher(T,k):draw;
    const body=id.endsWith('2')?k.wine:k.enamel;
    const at=(u,v,s)=>across?[x+s*L,y+h*v,z+u*W]:[x+u*W,y+h*v,z+s*L];
    const part=(m,a,b,c,A,B,C)=>car.box(m,...at(a,b,c),...at(A,B,C));
    nightshiftSedan(car,carKit,prop);
    shadow(x,y,z,w*.615,d*.65,slope);
    for(const side of [-1,1]){
      const u=side*.492;
      for(const s of [-.32,.32]){
        const v=at(u,.24,s);
        shadow(v[0],y-slope*(v[2]-z),v[2],.34,.27,slope);
        car.beam(k.tyre,at(side*.382,.237,s),at(u,.237,s),h*.241,h*.241,20);
        car.beam(wire,at(u,.237,s),at(u*1.011,.237,s),h*.153,h*.153,16);
        car.beam(metal,at(u*1.011,.237,s),at(u*1.013,.237,s),h*.124,h*.124,16);
        for(let j=0;j<6;j++){
          const t=j*Math.PI/3,ax=.237+.078*Math.cos(t),r=s+Math.sin(t)*h*.078/L;
          car.beam(wire,at(u*1.013,ax,r),at(u*1.022,ax,r),.045,.045,6);
        }
      }
      for(const s of [-.188,.06])part(metal,u-.007,.497,s,u+.007,.523,s+.058);
      part(wire,u-.005,.286,-.238,u+.005,.318,.238);
      part(metal,u-.005,.556,-.25,u+.005,.578,.31);
      part(body,side*.513-.039,.61,.194,side*.513+.039,.663,.217);
      for(const [s,r] of [[-.23,-.11],[.3,.155],[.015,.019]])
        car.beam(body,at(u,.572,s),at(side*.387,.938,r),.036,.046);
      part(wire,-.464,.237,side*.488-.012,.464,.319,side*.488+.012);
      part(k.paint,-.124,.314,side*.493-.009,.124,.404,side*.493+.009);
    }
    for(let i=0;i<8;i++)part(wire,-.235+i*.06,.407,.483,-.19+i*.06,.49,.493);
    if(slope){
      const group=new T.Group();extra=car.build(group);
      for(const m of group.children){
        const pos=m.geometry.attributes.position;
        for(let j=0;j<pos.count;j++)pos.setY(j,pos.getY(j)-slope*(pos.getZ(j)-z));
        m.geometry.computeVertexNormals();m.geometry.computeBoundingSphere();
      }
      root.add(group);
    }
  }
  for(const {position:[x,y,z],size:[w,,d],yaw} of layout.manor.furniture){
    const turn=Math.abs(Math.sin(yaw))>.9;
    shadow(x,y,z,(turn?d:w)*.74,(turn?w:d)*.74);
  }
  shadow(37.75,11.5,19.14,2,2.21);
  for(const {x,y,z} of layout.manor.boilers)shadow(x,y,z,1.94,2.31);
  const contacts=new T.Group();root.add(contacts);
  const stats=shadows.build(contacts);
  for(const m of contacts.children)m.castShadow=m.receiveShadow=false;
  return {staticDraws:stats.staticDraws+extra.staticDraws,triangles:stats.triangles+extra.triangles};
}

// The inlet uses the same ring vertices as the cut into the mountain.
// Carry the drain pipes along the wall and around the actual service elbow.
function switchbackUtilities(layout,k,draw) {
  const {face,box,beam}=draw;
  const {iron,steel,copper,verdigris,brass,paint,red}=k;
  const feet=4.5;
  for(const f of layout.faces){
    if(!f.id.startsWith('storm-drain-arch-'))continue;
    const [,,b,a]=f.points;
    const stone=(t,outer)=>a.map((q,i)=>{
      const v=q+(b[i]-a[i])*t;
      if(i===2)return v+.09;
      const origin=i===0?83.5:feet;
      return origin+(v-origin)*(outer?1.132:1.008);
    });
    for(let j=0;j<3;j++){
      const l=(j+.025)/3,r=(j+.975)/3;
      const pts=[stone(l,false),stone(r,false),stone(r,true),stone(l,true)];
      face(k.stone,pts,[0,0,1],.61+.19*(j%2));
      for(let i=0;i<4;i++){
        const u=pts[i],v=pts[(i+1)%4],back=p=>[p[0],p[1],p[2]-.11];
        face(k.trim,[u,v,back(v),back(u)],[v[1]-u[1],u[0]-v[0],0]);
      }
    }
  }
  for(const [i,mat] of [verdigris,copper].entries()){
    const x=85.18-i*.11,y=5.7+i*.37,z=25.48+i*.12;
    beam(mat,[x,y,51.85],[x,y,z],.096,.096,10);
    beam(mat,[x,y,z],[76.23,y,z],.096,.096,10);
    for(const t of [51.76,49.42,46,42.6,39.2,35.8,32.4,29,26]){
      beam(iron,[x,y,t-.07],[x,y,t+.07],.127,.127,12);
      beam(steel,[x,y,t],[85.37,y,t],.033);
    }
  }
  for(const [x,y,m] of [[85.18,5.7,verdigris],[85.07,6.07,copper]]){
    beam(iron,[x,y,51.79],[x,y,51.89],.147,.147,12);
    beam(m,[x,y,51.89],[x,y,51.94],.117,.117,12);
    beam(iron,[x,y,51.94],[x,y,51.953],.086,.086,12);
  }
  for(const s of [-1,1]){
    const x=83.5+1.45*s;
    box(iron,x-.138,feet+.003,28.82,x+.138,feet+.009,51.5);
    for(let j=0;j<174;j++){
      const z=28.86+.13*j;
      box(steel,x-.138,feet+.009,z,x+.138,feet+.022,z+.041);
    }
    for(const z of [32.4,35.8,39.2,42.6,46,49.4]){
      const x=83.5+1.814*s;
      box(iron,x-.036,4.5,z-.082,x+.036,6.11,z+.042);
      for(const y of [4.96,5.89])beam(brass,[x,y,z],[x-.071*s,y,z],.041,.041,6);
    }
  }
  for(const {x,z} of layout.manor.boilers){
    const wheel=[x-.82,6.58,z+1.48];
    beam(copper,[x-.82,6.31,z+.55],[x-.82,7.34,z+.55],.078,.078,10);
    beam(copper,[x-.82,7.34,z+.55],[x-.82,7.34,21.6],.078,.078,10);
    beam(iron,[x-.82,6.58,z+.55],wheel,.047,.047,8);
    const at=i=>[wheel[0]+.24*Math.cos(i*Math.PI/8),wheel[1]+.24*Math.sin(i*Math.PI/8),wheel[2]];
    for(let j=0;j<16;j++){
      beam(red,at(j),at(j+1),.026,.026,6);
      if(j%4===0)beam(iron,wheel,at(j),.019);
    }
    beam(brass,wheel,[wheel[0],wheel[1],wheel[2]+.054],.064,.064,6);
    for(let i=0;i<13;i++){
      const a=x-1.26+i*.19,b=z+1.82;
      face(i%2?iron:k.paint,[[a,4.514,b],[a+.19,4.514,b],[a+.37,4.514,b+.21],[a+.18,4.514,b+.21]],[0,1,0]);
    }
  }
  for(const [j,m] of [copper,verdigris,iron].entries()){
    const y=6.77+.29*j;
    beam(m,[42.32,y,14.41],[75.62,y,14.41],.081,.081,10);
    beam(m,[75.62,y,14.41],[75.62,y,31.64],.081,.081,10);
    for(const x of [43,47,51,55,59,63,67,71,75]){
      box(steel,x-.052,y-.113,14.17,x+.052,y+.113,14.52);
    }
  }
  for(const x of [62.32,63.70,65.08]){
    for(let j=0;j<11;j++)box(iron,x-.34,4.85+j*.058,15.415,x+.34,4.873+j*.058,15.425);
    for(let i=0;i<5;i++)beam(i===1?k.amber:iron,[x-.28+.108*i,5.96,15.41],[x-.28+.108*i,5.96,15.46],.03,.03,8);
  }
  for(const z of [28,30.25,32.5]){
    box(iron,66.18,11.11,z-.062,79.82,11.19,z+.062);
    for(const x of [66.3,70.08,75.91,79.7])box(steel,x-.04,11.12,z-.042,x+.04,11.405,z+.042);
  }
  for(const x of [76.02,78.69])box(paint,x,8.006,24.95,x+.076,8.013,31.63);
  box(paint,76.02,8.006,24.94,78.766,8.013,25.02);
  for(const x of [70,76]){
    box(iron,x-.092,8,34.196,x+.092,10.55,34.29);
    for(let i=0;i<7;i++)box(paint,x-.09,8.12+i*.318,34.292,x+.09,8.27+i*.318,34.30);
  }
  for(const x of [70.24,75.76]){
    // Tracks turn into the garage above the open shutter.
    beam(iron,[x,10.56,33.77],[x,10.88,33.44],.047);
    beam(iron,[x,10.88,33.44],[x,10.88,28.02],.046);
    for(const z of [28.11,30.25,32.50])beam(steel,[x,10.88,z],[x,11.17,z],.031);
  }
  for(const [i,m] of [k.enamel,k.wine,k.enamel].entries()){
    const x=77.51+i*.26;
    box(m,x-.095,8.93,17.50,x+.095,9.19,17.77);
    box(paint,x-.084,9.01,17.77,x+.084,9.115,17.777);
    box(iron,x-.074,9.19,17.56,x+.034,9.227,17.66);
  }
  // Reflector tabs and corrugated flanges follow the exact grade and bends.
  for(const [i,{a,b,wood}] of layout.landscape.rails.entries()){
    const p=(q,h)=>[q[0],q[1]+h,q[2]];
    if(wood){
      if(Math.min(a[1],b[1])>13){
        beam(k.walnut,p(a,-.125),p(b,-.125),.086,.15);
        beam(k.walnut,p(a,.12),p(b,.863),.032);
        beam(k.walnut,p(a,.863),p(b,.12),.032);
      }
      continue;
    }
    for(const h of [.68,.844])beam(iron,p(a,h),p(b,h),.052,.018);
    beam(iron,p(a,.5),p(a,.89),.065);
    const side=i%3?k.red:paint;
    beam(side,p(a,.68),p(a,.81),.072);
  }
}

export { switchbackUtilities, switchbackVehicles };
