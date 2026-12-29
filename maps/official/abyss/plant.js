// Shared print stock for pressure gauges, the process mimic panel, safety
// stripes and trench drains. Wall coordinates are metres on a local X/Y plane.
function instrumentation({G:{THREE:T},world}){
  const sheet=document.createElement('canvas');sheet.width=1024;sheet.height=1024;
  const ctx=sheet.getContext('2d'),ink='#102431',cyan='#6bffe2',amber='#ffb436',ivory='#e3e7de';
  function rect(c,x,y,w,h){ctx.fillStyle=c;ctx.fillRect(x,y,w,h);}
  function text(c,x,y,s,msg){
    ctx.fillStyle=c;ctx.font='bold '+s+'px Arial';ctx.fillText(msg,x,y);
  }
  function dot(c,x,y,r){
    ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.fillStyle=c;ctx.fill();
  }
  rect(ink,0,0,1024,1024);
  // Live status display with two filter loops, inlet pressure and outflow.
  rect('#204351',0,0,1024,72);
  text(ivory,35,51,40,'CIRCUIT MARIN    /    FILTRATION');
  dot(cyan,815,37,11);text(cyan,844,47,28,'EN LIGNE');
  for(let i=1;i<31;i++)rect('#203a46',i*32,89,1,390);
  for(let i=3;i<=15;i++)rect('#203a46',32,i*32,960,1);
  for(const [y,c,id] of [[188,cyan,'01'],[376,amber,'02']]){
    rect(c,69,y-4,635,8);
    text(c,47,y-26,37,id);
    for(let i=0;i<3;i++){
      const x=206+165*i;
      rect(c,x-38,y-56,76,112);
      rect(ink,x-33,y-51,66,102);
      for(let j=0;j<6;j++)rect(c,x-24,y-23+j*9,48,3);
      dot(ink,x+83,y,21);dot(c,x+83,y,18);dot(ink,x+83,y,13);
      rect(c,x+81,y-11,4,22);
    }
    rect('#1d3740',707,y-69,271,139);
    text(ivory,734,y-24,27,'PRESSION');
    text(c,734,y+42,52,id==='01'?'148':'152');text(ivory,862,y+41,30,'kPa');
  }
  rect('#ffbd3d',0,512,1024,112);
  for(let x=-30;x<1024;x+=128){
    ctx.fillStyle='#202421';ctx.beginPath();
    for(const [u,v] of [[0,512],[64,512],[0,624],[-64,624]])ctx.lineTo(x+u,v);
    ctx.fill();
  }
  rect('#51616b',0,640,1024,112);rect('#111922',0,649,1024,94);
  for(let i=0;i<32;i++){
    rect('#839197',i*32,649,11,94);rect('#434d56',i*32+8,649,6,94);
  }
  for(let j=0;j<2;j++){
    ctx.save();ctx.translate(128+j*256,896);
    dot('#71828a',0,0,126);dot(ink,0,0,117);dot(ivory,0,0,109);
    for(let i=-12;i<=12;i++){
      ctx.save();ctx.rotate(i*.19);
      rect(i>7?'#c7331a':ink,-2,-100,4,i%3===0?22:10);ctx.restore();
    }
    text(ink,-20,61,22,'kPa');
    for(let i=-2;i<=2;i++){
      const x=66*Math.sin(i*.94),y=-66*Math.cos(i*.94);
      ctx.textAlign='center';text(ink,x,y+6,17,(i+2)*50);ctx.textAlign='start';
    }
    ctx.rotate(j?.77:-.41);rect('#ce4027',-5,-86,10,106);dot(ink,0,0,13);
    ctx.restore();
  }
  rect('#ffc248',512,768,512,256);
  text(ink,551,844,47,'ATTENTION');
  rect(ink,552,870,428,8);
  text(ink,550,935,35,'HAUTE PRESSION');
  text(ink,550,985,26,'ACCÈS RÉSERVÉ');
  const map=new T.CanvasTexture(sheet);map.anisotropy=8;map.colorSpace=T.SRGBColorSpace;
  const material=new T.MeshStandardMaterial({name:'abyss-instruments',roughness:.57,map,emissiveMap:map,
    emissive:0xffffff,emissiveIntensity:.32,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  const bounds={monitor:[0,0,1024,512],caution:[0,512,1024,112],drain:[0,640,1024,112],
    dialA:[1,769,254,254],dialB:[257,769,254,254],pressure:[512,768,512,256]};
  return (id,x,y,z,w,h,yaw=0,flat=false)=>{
    const [l,t,W,H]=bounds[id],u=(l+3)/1024,U=(l+W-3)/1024,v=1-(t+H-3)/1024,V=1-(t+3)/1024;
    const a=Math.cos(yaw),b=Math.sin(yaw);
    const points=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([s,k])=>[
      x+a*s*w/2-(flat?b*k*h/2:0),y+(flat?0:k*h/2),z-b*s*w/2-(flat?a*k*h/2:0)]);
    world.face(material,points,flat?[0,1,0]:[b,0,a],1,[[u,v],[U,v],[U,V],[u,V]]);
  };
}

export function serviceDetails(api){
  const {part,roofPart,fixture,layout,kit,world,sign}=api;
  const {beam}=world,pi=Math.PI;
  const print=instrumentation(api);
  // Flush electrical cabinets against solid returns. Negative local
  // depth goes into the wall. Keep the passage clear of projecting props.
  function cabinet(x,y,z,yaw,monitor){
    const a=Math.cos(yaw),b=Math.sin(yaw);
    function fit(m,u,v,d,w,h,thick){
      part(m,x+a*u+b*d,y+v,z-b*u+a*d,w,h,thick,0,yaw);
    }
    function decal(name,u,v,d,w,h){
      print(name,x+a*u+b*d,y+v,z-b*u+a*d,w,h,yaw);
    }
    fit('trim',0,0,.046,2.27,1.69,.114);
    fit('steel',0,0,.105,2.198,1.616,.058);
    if(monitor){
      fit('dark',-.183,.197,.15,1.698,.938,.077);
      decal('monitor',-.183,.196,.193,1.582,.793);
      for(let j=0;j<4;j++){
        fit('trim',.859,.478-.204*j,.151,.265,.137,.061);
        fit(j===3?'gold':'cyan',.86,.478-.204*j,.187,.144,.048,.024);
      }
      fixture(x+b*.37,y,z+a*.37,0x56edff,.43,false,y<2);
    }else{
      for(const s of [-1,1]){
        fit('trim',s*.502,.209,.146,.921,.814,.046);
        decal(s<0?'dialA':'dialB',s*.502,.214,.173,.701,.701);
      }
    }
    decal('pressure',-.668,-.508,.143,.634,.317);
    for(let i=0;i<6;i++)fit('trim',.376,-.641+i*.053,.159,1.217,.027,.041);
    for(const s of [-1,1])for(const t of [-1,1])fit('silver',s*1.032,t*.738,.144,.055,.055,.04);
    // The low pump room shares its roof slab with the public gallery.
    // Terminate both conduits below the underside of that slab.
    const cap=y<0?.1-y-.064:1.803;
    for(const s of [-1,1]){
      fit('trim',s*.73,(cap+.84)/2,.077,.106,cap-.84,.068);
      fit(s<0?'yellow':'silver',s*.73,(cap+.84)/2,.118,.057,cap-.84,.054);
    }
    fit('dark',0,cap,.07,1.702,.107,.136);
  }
  cabinet(38,4.94,11.32,pi/2,true);cabinet(60,4.94,11.31,-pi/2,false);
  cabinet(90.1,.48,46,0,true);cabinet(76,.48,46,0,false);
  cabinet(78,.458,76.1,pi/2,true);cabinet(87,.458,86,pi,false);
  cabinet(94,.458,71.76,-pi/2,true);
  cabinet(52,-1.196,71,pi,true);
  // The kitchen approach doubles back at this otherwise blind landing.
  part('trim',61.94,3.93,26.429,3.22,.812,.149);
  sign('←   CUISINE',61.94,3.93,26.346,3.098,.639,pi,'#392c22','#ffcd80');
  part('gold',61.94,3.516,26.376,2.961,.027,.046);
  fixture(61.94,3.537,26.06,0xffb669,1.31);
  for(let j=0;j<9;j++)part('steel',61.94,4.58+j*.094,26.431,3.146,.053,.147,.282);
  // High-level ventilation above solid risers, inlet and outlet lamps.
  for(const [x,z,s] of [[85.5,69,1],[85.5,58,-1]]){
    part('trim',x,1.797,z+s*.06,4.26,1.246,.123);
    part('silver',x,1.851,z+s*.131,3.926,1.014,.043);
    for(let i=0;i<10;i++)part('dark',x,1.431+.094*i,z+s*.173,3.832,.067,.098,-s*.37);
    for(const j of [-1,0,1])part('steel',x+j*1.88,1.857,z+s*.22,.083,.914,.052);
    for(const t of [-1,1]){
      const u=x+t*1.873;
      part('trim',u,.465,z+s*.118,.268,.821,.24);
      part('gold',u,.465,z+s*.248,.133,.631,.031);
      fixture(u,.46,z+s*.268,0xff7735,1.08,false,true);
    }
  }
  // Floor drains are inset, with a painted perimeter at the skids.
  for(const {kind,x,y,z,d,w} of layout.props)if(kind==='filter'){
    for(const s of [-1,1]){
      print('caution',x,y+.175,z+s*(d/2+.004),w-.15,.144,s<0?pi:0);
      for(let j=0;j<3;j++){
        const length=(d-.18)/3;
        print('drain',x+s*(w/2+.2),y+.002,z+(j-1)*length,length-.02,.191,pi/2,true);
      }
    }
  }
  // Paired skirting and overhead cable runs follow the actual grade
  // on the return stairs. Saddle brackets stop at the stair wall.
  for(const {x,X,z,Z,ya,yb,across,kind,ceiling} of layout.ramps){
    if(kind==='garden'||kind==='public')continue;
    const point=(s,t,h,offset)=>[across?x+t*(X-x):s<0?x+offset:X-offset,
      ya+t*(yb-ya)+h,across?s<0?z+offset:Z-offset:z+t*(Z-z)];
    for(const s of [-1,1]){
      for(const [h,r,material] of [[.59,.071,kit.trim],[.602,.026,kit.silver],[1.56,.036,kit.dark],[1.679,.028,kind==='service'?kit.yellow:kit.teal]]){
        const d=h===.602?.077:.035;
        beam(material,point(s,.012,h,d),point(s,.988,h,d),r,r,6);
      }
      for(const t of [.095,.29,.5,.71,.905]){
        const [u,y,v]=point(s,t,1.582,.042);
        part('steel',u,y,v,across?.093:.098,.419,across?.098:.093);
        const [a,b,c]=point(s,t,.87,.074);
        part('dark',a,b,c,across?.086:.144,.256,across?.144:.086);
        part('silver',a,b-.116,c,across?.119:.155,.044,across?.155:.119);
      }
    }
    const n=Math.ceil(Math.hypot(X-x,Z-z)/2.4);
    for(let i=0;i<n;i++){
      const u=(x+X)/2+(across?(X-x)*((i+.5)/n-.5):0);
      const v=(z+Z)/2+(across?0:(Z-z)*((i+.5)/n-.5));
      roofPart('steel',u,ceiling-.062,v,across?.122:X-x,.141,across?Z-z:.122);
    }
  }
  // Isolation valves feed the lower membrane tanks. The central posts
  // cross the water pit well outside the playable grating.
  for(const [x,w] of [[45.5,5],[53.3,3.4]]){
    for(const s of [-1,1]){
      const u=x+s*(w/2-.154);
      for(const y of [1.28,2.53]){
        beam(kit.teal,[u,y,9],[u,y,22],.108,.108,10);
        for(const z of [10,14,18,21.81])beam(kit.silver,[u,y,z-.056],[u,y,z+.056],.145,.145,10);
      }
      for(const z of [10,13,16,19,21.7]){
        part('dark',u,2.28,z,.188,1.484,.176);
        part('cyan',u,2.824,z,.208,.035,.196);
        fixture(u,2.75,z,0x20dbed,.49);
      }
    }
    for(const s of [-1,1])part('gold',x+s*(w/2-.26),6.1,21.804,.038,2.34,.057);
    print('caution',x,5.152,21.791,w-.86,.22,pi);
    for(let i=0;i<5;i++)part('steel',x,7.778+.127*i,21.918,w-.53,.073,.163);
    sign('LAVAGE    /    RETOUR',x,4.336,21.898,w-.92,.41,pi,'#1c3647','#80e2ed');
    part('trim',x,4.335,21.963,w-.818,.497,.117);
  }
  for(const u of [39.4,44.25,49.8,54.3,58.6]){
    roofPart('steel',u,9.84,13,.249,.451,18);
    for(const t of [-1,1])roofPart('dark',u+t*.128,9.617,13,.102,.083,18);
  }
  return print;
}
