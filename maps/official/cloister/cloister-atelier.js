
// Abbey workshops. Painted glass, processional hangings and inlaid stone are
// drawn once during loading. A single panel UV spans each piece of cloth.
function cloisterWorkshop(T,kit) {
  let seed=417;
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  function painted(name,w,h,paint,options={}) {
    const sheet=document.createElement('canvas');
    sheet.width=w;sheet.height=h;
    const c=sheet.getContext('2d');
    paint(c,w,h);
    const map=new T.CanvasTexture(sheet);
    map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;map.wrapS=T.RepeatWrapping;
    return new T.MeshStandardMaterial({name:'cloister-'+name,map,vertexColors:true,
      side:T.DoubleSide,roughness:.87,...options});
  }
  function rays(c,count,radius,length,width,glass){
    for(let i=0;i<count;i++){
      c.rotate(2*Math.PI/count);
      c.save();c.translate(0,-radius);
      c.fillStyle=glass?['#4ba4a3','#cb783b','#f6c676','#43799f'][i%4]:'#ffda7f';
      c.beginPath();c.moveTo(0,0);
      c.bezierCurveTo(width,-length*.34,width*.54,-length*.76,0,-length);
      c.bezierCurveTo(-width*.54,-length*.76,-width,-length*.34,0,0);
      c.fill();c.stroke();c.restore();
    }
  }
  kit.rose=painted('rose-window',768,768,c=>{
    c.translate(384,384);
    c.fillStyle='#143749';c.fillRect(-384,-384,768,768);
    const ring=(r,color,w)=>{c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.stroke();};
    ring(343,'#ce9257',36);ring(268,'#edd79a',7);
    c.strokeStyle='#f0d292';c.lineWidth=4;
    rays(c,32,278,80,40,true);rays(c,16,83,178,64,true);
    ring(80,'#ffc658',9);rays(c,8,0,71,39,false);
    for(let i=0;i<6000;i++){
      c.fillStyle=rnd()<.44?'#fff2':'#05142322';
      c.fillRect(rnd()*768-384,rnd()*768-384,2+rnd()*8,1+rnd()*6);
    }
  },{roughness:.31,metalness:.27});
  kit.panes=painted('leaded-panes',256,512,(c,w,h)=>{
    const sky=c.createLinearGradient(0,0,0,h);
    sky.addColorStop(0,'#233040');sky.addColorStop(.38,'#7caaa8');sky.addColorStop(1,'#1e3034');
    c.fillStyle=sky;c.fillRect(0,0,w,h);
    c.strokeStyle='#222c2b';c.lineWidth=4;
    for(let j=0;j<=10;j++)for(let i=0;i<=5;i++){
      const x=i*64+(j%2)*32-32,y=j*52;
      c.beginPath();c.moveTo(x-32,y);c.lineTo(x,y-52);c.lineTo(x+32,y);c.lineTo(x,y+52);c.closePath();
      c.fillStyle=rnd()<.13?'#f5a74766':rnd()<.5?'#133f5466':'#dfc98421';
      c.fill();c.stroke();c.fillStyle='#d9bf87';c.fillRect(x-4,y-5,8,10);
    }
  },{roughness:.34,metalness:.32});
  kit.panes.emissiveMap=kit.panes.map;kit.panes.emissive.setHex(0xfd9543);
  kit.rose.emissiveMap=kit.rose.map;kit.rose.emissive.setHex(0xffc28b);
  const night=1-(window.CZCloisterClimate?.daylight??1);
  kit.panes.emissiveIntensity=.05+night*.73;
  kit.rose.emissiveIntensity=.38+night*.91;
  for(const [key,hue] of [['marine','#12495a'],['vintage','#882635']]){
    kit[key]=painted(key+'-standard',384,768,(c,w,h)=>{
      c.fillStyle=hue;c.fillRect(0,0,w,h);
      c.strokeStyle='#eeb869';c.lineWidth=11;c.strokeRect(15,14,w-30,h-30);
      c.lineWidth=3;c.strokeRect(32,33,w-64,h-66);
      c.translate(192,302);c.rotate(Math.PI/4);
      c.strokeRect(-101,-101,202,202);c.lineWidth=1.6;
      rays(c,8,17,76,34,false);
      c.rotate(-Math.PI/4);c.fillStyle='#efbe60';
      for(let i=0;i<3;i++)c.fillRect(-76+i*66,211,19,130-60*Math.abs(i-1));
      c.rotate(Math.PI/4);c.fillRect(-10,-10,20,20);
      c.resetTransform();
      for(let i=0;i<3000;i++){
        c.fillStyle=rnd()<.45?'#ffdc9920':'#0001';c.fillRect(rnd()*w,rnd()*h,rnd()*7,1);
      }
    });
  }
  kit.seal=painted('abbey-seal',384,224,(c,w,h)=>{
    c.fillStyle='#c4aa78';c.fillRect(0,0,w,h);
    c.strokeStyle='#462f24';c.lineWidth=6;c.strokeRect(9,9,w-18,h-18);
    c.translate(192,71);rays(c,8,5,44,19,false);
    c.font='bold 47px Georgia';c.textAlign='center';c.fillStyle='#422822';
    c.fillText('ABBATIA',0,100);
    for(let j=0;j<4300;j++){c.fillStyle=rnd()<.5?'#e8ce973b':'#2f1f1326';c.fillRect(rnd()*w-192,rnd()*h-71,4,1+rnd()*3);}
  });
  kit.inlay=painted('marble-ribbon',512,128,c=>{
    c.fillStyle='#463d38';c.fillRect(0,0,512,128);
    for(let i=0;i<8;i++){
      c.fillStyle=i%2?'#d0b487':'#e6d5b5';
      c.fillRect(i*64+1,3,62,122);
      c.fillStyle='#295459';c.fillRect(i*64,18,64,92);
      c.save();c.translate(i*64+32,64);c.rotate(Math.PI/4);
      c.fillStyle=i%2?'#cd7b50':'#ffe7b2';c.fillRect(-19,-19,38,38);
      c.fillStyle='#403530';c.fillRect(-8,-8,16,16);c.restore();
    }
    for(let j=0;j<12000;j++){
      c.fillStyle=rnd()<.42?'#f9d6ad44':'#402c253d';c.fillRect(rnd()*512,rnd()*128,2+rnd()*6,rnd()*4);
    }
  });
}

function createCloisterAtelier(G,layout,kit,draw,lids,patina,note){
  const T=G.THREE,{beam,polygon,box}=draw;
  const cube=(m,x,y,z,w,h,d,tint=1)=>box(m,[x-w/2,y-h/2,z-d/2],[x+w/2,y+h/2,z+d/2],tint);
  const pi=Math.PI;
  cloisterWorkshop(T,kit);

  // p maps a local facade point (across, up, out) to world coordinates.
  function rose(p,r) {
    const centre=p(0,0,.034),out=p(0,0,1).map((v,i)=>v-centre[i]);
    const q=(i,f,z)=>p(Math.cos(pi*i/24)*f*r,Math.sin(pi*i/24)*f*r,z);
    const chart=i=>[.5+.5*Math.cos(pi*i/24),.5+.5*Math.sin(pi*i/24)];
    const bands=[[.88,.034],[.90,.102],[.96,.102],[.98,.148],[1.09,.148],[1.13,.043],[1.13,0]];
    for(let i=0;i<48;i++){
      polygon(kit.rose,[centre,q(i,.88,.034),q(i+1,.88,.034)],out,1,[[.5,.5],chart(i),chart(i+1)]);
      for(let j=1;j<bands.length;j++){
        const [a,d]=bands[j-1],[b,t]=bands[j];
        polygon(j===2?kit.enamel:kit.marble,[q(i,a,d),q(i+1,a,d),q(i+1,b,t),q(i,b,t)],out,i%4<2?.9:1);
      }
      if(i%3===0)beam(kit.marble,q(i,.224,.056),q(i,.90,.056),.040,.039);
    }
    note('rose-window');
  }
  function banner(p,w,h,red) {
    const style=red?kit.vintage:kit.marine;
    const normal=p(0,0,1).map((v,i)=>v-p(0,0,0)[i]);
    beam(kit.bronze,p(-w*.65,0,.146),p(w*.65,0,.146),.039);
    for(const side of [-1,1]){
      beam(kit.iron,p(w*.57*side,0,0),p(w*.57*side,0,.146),.05);
      beam(kit.brass,p(w*.62*side,0,.146),p(w*.69*side,0,.146),.085);
    }
    const point=(f,g)=>p((f-.5)*w,-h*g+.27*h*Math.abs(f-.5)*g**4,
      .137+.037*Math.sin(f*19+g*.84)*(.36+g)+.018*Math.cos(f*33-g));
    for(let i=0;i<24;i++)for(let j=0;j<5;j++){
      const a=i/24,b=(i+1)/24,c=j/5,d=(j+1)/5;
      polygon(style,[point(a,c),point(b,c),point(b,d),point(a,d)],normal,1,[[a,1-c],[b,1-c],[b,1-d],[a,1-d]]);
    }
    note('processional-banner');
  }
  function lamp(x,y,z,dx,dz,overhead=0) {
    const X=x+dx*.265,Z=z+dz*.265,dest=overhead?lids:draw;
    if(overhead)dest.beam(kit.iron,[x,y+.23,z],[x,overhead,z],.037);
    else {
      cube(kit.bronze,x,y+.22,z,.06+.14*Math.abs(dz),.36,.06+.14*Math.abs(dx));
      beam(kit.iron,[x,y+.35,z],[X,y+.35,Z],.05);
      beam(kit.iron,[x,y+.06,z],[X,y+.35,Z],.036);
      beam(kit.iron,[X,y+.24,Z],[X,y+.35,Z],.038);
    }
    const ring=(mat,r,h,R,H,shade)=>{
      const p=(i,r,h)=>[X+r*Math.cos(i*pi/3),y+h,Z+r*Math.sin(i*pi/3)];
      for(let i=0;i<6;i++) {
        const a=p(i,r,h),b=p(i+1,r,h),c=p(i+1,R,H),d=p(i,R,H);
        dest.polygon(mat,[a,b,c,d],[a[0]-X,0,a[2]-Z],shade);
        if(mat===kit.lantern)dest.beam(kit.iron,a,d,.022);
      }
    };
    ring(kit.bronze,.035,-.26,.155,-.176);
    ring(kit.brass,.155,-.176,.155,-.15);
    ring(kit.lantern,.135,-.15,.174,.14);
    ring(kit.iron,.19,.14,.19,.176);
    ring(kit.enamel,.19,.176,.026,.279);
    patina.lamp(X,y,Z);note('lantern');
  }
  function wall(w,p,len) {
    const h=w.height,half=w.depth/2;
    if(w.kind==='pier')return;
    const trim=(mat,y,deep,height,shade)=>{
      for(const s of [-1,1])beam(mat,p(.001,y,s*(half+deep)),p(.999,y,s*(half+deep)),.06,height);
    };
    if(h>2.5){
      trim(kit.marble,.387,.015,.068);
      trim(kit.marble,h-.255,.025,.079);
      trim(kit.tileEdge,h-.17,.042,.058);
    }
    const id=w.id;
    if(id==='garden-edge-3-1')rose((u,v,d)=>p(.5+u/len,3.22+v,half+d),1.41);
    for(const [name,offset,red] of [
      ['garden-edge-3-1',4.96,false],['garden-edge-3-1',13.04,false],
      ['bell-court-edge-0-1',5.43,false],['bell-court-edge-0-1',16.58,false],
      ['cellar-edge-3-1',5.74,true],['cellar-edge-3-1',17.24,true],
      ['cellar-edge-2-1',4.85,true],['cloister-edge-0-1',5.43,false],
      ['cloister-edge-2-1',10.65,false],['gatehouse-edge-3-3',4.40,false]
    ])if(id===name)banner((u,v,d)=>p((offset+u)/len,h-.59+v,half+d),1.06,Math.min(h-1.47,2.88),red);
  }
  function arcade(){
    // Lanterns stay tied to their supports and to the overview roof group.
    for(const z of [48.4,54.6,60.5,66.1,71.9])lamp(83,.53,z,0,0,2.48);
    for(const x of [66.4,73.7])lamp(x,-.20,59,0,0,.65);
    for(const [x,y,z,dx,dz] of [[47.26,2.89,30.9,1,0],[53.74,2.89,30.9,-1,0],
      [46.75,2.28,84.26,0,1],[58.3,2.28,84.26,0,1],[55.64,2.74,14.56,-1,0],
      [55.64,2.74,20.43,-1,0],[72.57,2.36,23.84,-1,0],[88.69,2.49,35.74,0,-1],
      [77.21,2.49,35.74,0,-1],[41.26,-.57,66.6,1,0],[60.74,-.57,66.6,-1,0],
      [95.74,2.38,23.46,-1,0],[95.74,2.4,29.7,-1,0],[36.26,3.1,44.84,1,0],
      [65.74,3.1,40,-1,0],[6.26,6.03,26.8,1,0],[6.26,6.03,32.5,1,0],
      [48.26,.9,79.5,1,0],[56.74,.9,79.5,-1,0]])lamp(x,y,z,dx,dz);
    // Pairs of sconces on the vault wall and terrace approach remain
    // visible from the dark side of each turn, clear of the window bays.
    for(const z of [52.9,57.6,67.08])lamp(87.74,-1.02,z,-1,0);
    for(const z of [49.54,67.1])lamp(78.26,-1.02,z,1,0);
    for(const z of [24.45,29.55])lamp(30.34,5.83,z,1,0);
    lamp(10.88,5.95,20.56,1,0);
    for(const x of [78.75,84.45,90.3])lamp(x,2.56,12.26,0,1);
    // Exposed tie beams and braces on the arcade roof make each bay read
    // from the inside. The dropped pendants sit well above standing height.
    for(const [start,count,step,z,base,ridge] of [[36,5,6,37,5.55,7.45],[12.4,3,5.8,19,8.95,11.05]]){
      for(let i=0;i<=count;i++){
        const x=start+step*i;
        beam(kit.wood,[x,base-.13,z-3.13],[x,base-.13,z+3.13],.22,.26);
        beam(kit.wood,[x,base-.13,z],[x,ridge-.05,z],.19);
        for(const s of [-1,1]){
          beam(kit.wood,[x,base-.08,z+s*1.66],[x,ridge-.44,z+s*.20],.135);
          cube(kit.bronze,x,base-.13,z+s*2.4,.242,.282,.128);
        }
      }
      for(let i=0;i<count;i++)lamp(start+step*(i+.5),base-1.09,z,0,0,ridge-.05);
    }
    // Inlaid strips define the change from open court to covered walkway.
    for(const [a,b,y,z] of [[36.36,65.64,.5,40.24],[6.36,29.64,3.5,22.55],[73.46,95.65,0,18.43],
      [41.36,60.64,-3.2,67.28],[38.35,65.65,0,85.14]]){
      const n=Math.round((b-a)/1.23);
      polygon(kit.inlay,[[a,y+.005,z],[b,y+.005,z],[b,y+.005,z+.28],[a,y+.005,z+.28]],[0,1,0],.92,[[0,0],[n,0],[n,1],[0,1]]);
    }
    // Retaining face below the Mid parapet. The spring discharges straight
    // into the existing pool, clear of the rim and the two access aisles.
    rose((u,v,d)=>[54.8+u,-1.31+v,50+d],1.16);
    for(const s of [-1,1]){
      const x=54.8+s*2.47;
      cube(kit.marble,x,-1.63,50.055,.65,2.83,.112);
      cube(kit.enamel,x,-1.63,50.124,.45,2.58,.034);
      lamp(x,-.39,50.13,0,1);
      beam(kit.bronze,[x,-1.46,50.12],[x,-1.46,50.62],.14);
      beam(kit.brass,[x,-1.46,50.53],[x,-1.46,50.62],.18);
      const jet=t=>[x,-1.46-1.72*t*t,50.62+1.04*t];
      for(let i=0;i<12;i++)beam(kit.foam,jet(i/12),jet((i+1)/12),.044+.013*Math.sin(i*5));
    }
  }
  return {wall,arcade};
}

// Winery cases share the old cover footprint down to the corner shoes.
// Boards are mapped along their grain, including the diagonal braces.
function cloisterCase(draw,kit,x,y,z,w,h,d) {
  const {box,polygon,beam}=draw;
  box(kit.wood,[x-w/2+.04,y,z-d/2+.04],[x+w/2-.04,y+h-.03,z+d/2-.04],.57);
  for(const across of [true,false])for(const sign of [-1,1]){
    const W=across?w:d,D=across?d:w,half=W/2-.006;
    const p=(u,v,t)=>across?[x+u,y+v,z+sign*(D/2-t)]:[x+sign*(D/2-t),y+v,z+u];
    const n=across?[0,0,sign]:[sign,0,0];
    function board(a,b,c,e,depth,tint){
      const length=Math.hypot(c-a,e-b),t=.068/length,du=(b-e)*t,dv=(c-a)*t;
      beam(kit.wood,p(a,b,depth+.022),p(c,e,depth+.022),.038,.134);
      polygon(kit.wood,[p(a-du,b-dv,depth),p(a+du,b+dv,depth),p(c+du,e+dv,depth),p(c-du,e-dv,depth)],
        n,tint,[[.035,0],[.23,0],[.23,length],[.035,length]]);
    }
    const count=Math.ceil(W/.23),span=(W-.18)/count;
    for(let i=0;i<count;i++){
      const u=.09-W/2+i*span,v=u+span-.006,a=1.85*(i%7)/7+.006,shift=.85*Math.sin(i*7+x);
      polygon(kit.wood,[p(u,.09,.036),p(v,.09,.036),p(v,h-.09,.036),p(u,h-.09,.036)],
        n,1.42+.28*Math.sin(2.7*i+z),[[a,shift],[a+.25,shift],[a+.25,h+shift],[a,h+shift]]);
    }
    for(const s of [-1,1]){
      const u=s*(half-.072),v=s<0?.073:h-.073;
      board(u,0,u,h,.008,1.32);
      board(-half+.141,v,half-.141,v,.009,1.42);
      for(const at of [.17,h-.17]){
        beam(kit.iron,p(u-.069,at,.008),p(u+.069,at,.008),.012,.102);
        for(const b of [-.036,.036])beam(kit.brass,p(u+b,at,.007),p(u+b,at,0),.027);
      }
    }
    board(-half+.18,.135,half-.18,h-.135,.006,1.56);
    const a=-W*.246-.24,b=a+.48,c=h*.704-.14;
    polygon(kit.seal,[p(a,c,.034),p(b,c,.034),p(b,c+.28,.034),p(a,c+.28,.034)],n,1,[[0,0],[1,0],[1,1],[0,1]]);
  }
  const count=Math.ceil(w/.24);
  for(let i=0;i<count;i++){
    const u=x-w/2+.05+i*(w-.10)/count;
    box(kit.wood,[u,y+h-.048,z-d/2+.048],[u+(w-.10)/count-.006,y+h,z+d/2-.048],1.1+.25*Math.cos(i*7));
  }
}

export { cloisterCase, createCloisterAtelier };
