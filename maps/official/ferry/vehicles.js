import { marqueeVan, marqueeWheel } from '../../shared/marquee-exterior.js';

const sides=[-1,1];
const sizes={sedan:[4.8,1.52,1.94],van:[5.4,2.32,2.15],truck:[8.4,3.15,2.55],diesel:[4.2,2.1,1.8]};

// One print sheet for the cargo body, individual Québec plates and machinery.
// The windscreen shares its mipmaps, but uses a polished clear finish.
function ferryPrint(T){
  const canvas=document.createElement('canvas');
  canvas.width=2048;canvas.height=1024;
  const c=canvas.getContext('2d'),uv={};
  const ink='#152f4b',sea='#177e87',white='#f2f2ef',gold='#ecad2e';
  const rect=(color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
  function label(text,x,y,size,width,color=ink,font='bold'){
    c.fillStyle=color;c.font=font+' '+size+'px Arial, sans-serif';c.fillText(text,x,y,width);
  }
  function tile(id,x,y,w,h,base,paint){
    const l=(x+3)/2048,r=(x+w-3)/2048,b=1-(y+h-3)/1024,t=1-(y+3)/1024;
    uv[id]=[[l,b],[r,b],[r,t],[l,t]];
    c.save();c.translate(x,y);c.beginPath();c.rect(0,0,w,h);c.clip();
    rect(base,0,0,w,h);paint();c.restore();
  }
  let seed=7321;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  tile('box',0,0,1536,576,'#efece4',()=>{
    rect(sea,0,461,1536,9);rect(ink,0,485,1536,44);
    label('ESTUAIRE',406,289,181,920,ink,'italic 900');
    label('T R A N S P O R T      •      R I M O U S K I',444,365,41,850,sea);
    label('D 07',1410,439,24,84);
    for(const i of [0,1,2]){
      c.beginPath();c.moveTo(121,277+i*42);c.lineTo(334,91+i*57);
      c.lineTo(311,207+i*44);c.closePath();c.fillStyle=i===0?ink:sea;c.fill();
    }
    for(let j=0;j<1536;j++){
      rect('rgba(61,52,42,'+random()*.052+')',j,0,1,576);
      rect('rgba(80,54,34,.06)',j,574-random()*29,1,32);
    }
    for(let j=4;j<1536;j+=128){
      rect('#34261324',j,0,2,576);rect('#ffffffad',j+2,0,1,576);
      for(let i=15;i<576;i+=30){rect('#1b1b205c',j+8,i,4,4);rect('#ffffffa1',j+8,i,3,2);}
    }
    for(let i=0;i<900;i++)rect('#68452119',random()*1536,486+random()*90,random()*21,1.5);
  });
  tile('glass',0,576,1024,448,ink,()=>{
    const grad=c.createLinearGradient(0,0,0,448);
    ['#213244','#516979','#2e4551','#233343','#161e27'].forEach((col,i)=>grad.addColorStop(i/4,col));
    rect(grad,0,0,1024,448);
    for(const x of [151,667]){
      rect('#07121d7a',x,271,222,150);
      for(const dx of [77,147])rect('#a7bbbe40',x+dx,222,6,64);
      const cover=c.createLinearGradient(0,155,0,265);
      cover.addColorStop(0,'#1b2c3c70');cover.addColorStop(1,'#101d2a91');
      rect(cover,x+28,154,164,104);
      rect('#98b1b622',x+35,154,150,3);
    }
    c.save();c.translate(0,155);c.rotate(-.083);
    for(const x of [74,393,712])for(const y of [-14,0]){
      rect('#a8d1e624',x-9,y-3,222,11);rect('#c4eff58c',x,y,204,5);
    }
    c.restore();c.save();c.rotate(.41);
    for(const x of [145,202,641,932,962])rect('#bfd9dd21',x,-600,x===202?85:19,1080);
    c.restore();
    rect('#16232e99',0,0,1024,28);rect('#10192088',0,395,1024,55);
    for(let i=0;i<1920;i++)rect('#a9cbe11a',random()*1024,random()*448,1+random()*3,1);
  });
  const plateCount=12;
  for(let i=0;i<plateCount;i++){
    tile('plate'+i,1536+i%2*256,Math.floor(i/2)*128,256,128,white,()=>{
      rect(ink,5,5,246,118);rect(white,9,9,238,110);
      label('Québec',88,32,24,100);label('Je me souviens',56,112,18,153);
      label('K'+(i*3%10)+'T '+(12+i*5)+String.fromCharCode(65+i),21,88,61,214);
    });
  }
  // Prism lenses and a maker's data plate share the four unused registration
  // cells. Separate bright and dark bands read even on the far vehicle row.
  for(const [i,id] of ['tail','head'].entries()){
    tile(id,1536+i*256,768,256,128,ink,()=>{
      const lens=c.createLinearGradient(0,4,0,124);
      const colors=i?['#8499a0','#f4f5ee','#809197','#d2ecf4']:['#661611','#f04720','#8a120e','#e33819'];
      colors.forEach((v,j)=>lens.addColorStop(j/3,v));
      rect(lens,5,5,246,118);
      for(let x=8;x<250;x+=8)rect('#ffffff45',x,8,2,111);
      for(let y=13;y<123;y+=12)rect('#17161641',6,y,244,2);
      rect(i?'#f3f5ed':'#fc9076',18,21,222,10);
      rect(i?'#e6e2df':'#e5d9c5',16,85,59,22);
      rect('#cb5e12',202,67,41,45);
    });
  }
  tile('filter',1536,896,256,128,white,()=>{
    rect(sea,7,5,242,118);label('FILTRE',16,59,56,219,white);
    label('HUILE   /   10 µm',16,101,28,219,white);
  });
  tile('serial',1792,896,256,128,ink,()=>{
    rect('#bfc7c4',4,4,248,120);rect(ink,9,9,238,110);
    label('TRAVERSE',20,44,36,207,white);
    label('D6-1800    360 kW',20,71,21,205,gold);
    for(let j=0;j<48;j++)rect(white,20+4.5*j,82,1+j%3,24);
  });
  tile('panel',1024,576,512,320,'#b9c2bb',()=>{
    rect(ink,10,10,492,300);rect(sea,18,20,476,60);
    label('GROUPE ÉLECTROGÈNE',38,64,34,433,white);
    rect('#081f27',29,107,213,87);label('1 800',46,169,58,167,'#9ef1cb');
    label('TR / MIN',72,230,29,155,white);
    for(let i=0;i<3;i++){
      const y=107+53*i;
      label(['HUILE','CHARGE','EAU'][i],261,y+31,21,103,white);
      for(let j=0;j<10-i;j++)rect(j>7?gold:'#72d19d',367+j*11,y+7,8,27);
    }
    rect('#67868a',28,268,456,4);
  });
  tile('warning',1024,896,512,128,gold,()=>{
    rect(ink,9,9,494,110);label('DANGER',34,86,66,237,gold);
    label('HAUTE',305,56,35,162,white);label('TENSION',305,95,35,162,white);
  });
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  const print=new T.MeshStandardMaterial({name:'ferry-fleet-print',map,roughness:.54,vertexColors:true});
  const pane=print.clone();pane.name='ferry-laminated-glass';pane.roughness=.18;pane.metalness=.17;
  // Fade at the outer edge to keep the undercarriage grounded indoors too.
  const patch=document.createElement('canvas');patch.width=patch.height=128;
  const g=patch.getContext('2d'),pixels=g.createImageData(128,128);
  for(let i=0;i<128*128;i++){
    const u=(i%128-63.5)/63.5,v=((i>>7)-63.5)/63.5;
    pixels.data[i*4+3]=Math.round(163*Math.max(0,1-u**4-v**4)**2);
  }
  g.putImageData(pixels,0,0);
  const shadow=new T.MeshBasicMaterial({name:'ferry-vehicle-contact',map:new T.CanvasTexture(patch),
    transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  return {uv,print,pane,shadow,plateCount};
}

// Models share the colliders' pivot and +X nose. The two possible directions
// are fore and aft, so all rectangular parts can stay in the static box batch.
function localVehicle(T,draw,p,sheet,index){
  const [w,h,d]=sizes[p.kind],a=p.w/w,b=p.h/h,c=p.d/d,sign=Math.cos(p.yaw||0)<0?-1:1;
  const pos=([x,y,z])=>[p.x+sign*a*x,p.y+b*y,p.z+sign*c*z];
  const normal=([x,y,z])=>[sign*x,y,sign*z];
  function face(m,pts,n,shade=1,uv){
    draw.polygon(m,pts.map(pos),normal(n),shade,uv);
  }
  function box(m,x,y,z,width,height,depth,shade=1){
    draw.box(m,pos([x-sign*width/2,y,z-sign*depth/2]),pos([x+sign*width/2,y+height,z+sign*depth/2]),shade);
  }
  function bar(m,start,end,width,depth=width){draw.beam(m,pos(start),pos(end),width,depth);}
  function tube(m,start,end,r,R=r,steps=12,caps=true){
    const axis=new T.Vector3(...end).sub(new T.Vector3(...start)).normalize();
    const u=new T.Vector3(Math.abs(axis.y)>.94?1:0,Math.abs(axis.y)>.94?0:1,0).cross(axis).normalize();
    const v=new T.Vector3().crossVectors(axis,u);
    const ring=(point,radius)=>Array.from({length:steps},(_,i)=>{
      const theta=(i+.5)*Math.PI*2/steps;
      return new T.Vector3(...point).addScaledVector(u,radius*Math.cos(theta)).addScaledVector(v,radius*Math.sin(theta)).toArray();
    });
    const lo=ring(start,r),hi=ring(end,R);
    for(let j=0;j<steps;j++){
      const k=(j+1)%steps;
      face(m,[lo[j],hi[j],hi[k],lo[k]],lo[j].map((q,i)=>q-start[i]));
    }
    if(caps){face(m,lo,axis.clone().negate().toArray());face(m,hi,axis.toArray());}
  }
  function paint(id,pts,n,shade=1,part=0,parts=1){
    let uv=sheet.uv[id];
    if(parts>1){
      const step=(uv[1][0]-uv[0][0])/parts;
      uv=uv.map(([,v],i)=>[uv[0][0]+(part+(i===1||i===2?1:0))*step,v]);
    }
    face(id==='glass'?sheet.pane:sheet.print,pts,n,shade,uv);
  }
  function plate(x,y){
    paint('plate'+index%sheet.plateCount,[[x,y,-.168],[x,y,.168],[x,y+.168,.168],[x,y+.168,-.168]],[-1,0,0]);
  }
  function contact(x,z,l,r){
    face(sheet.shadow,[[x-l,.011,z-r],[x-l,.011,z+r],[x+l,.011,z+r],[x+l,.011,z-r]],
      [0,1,0],1,[[0,0],[0,1],[1,1],[1,0]]);
  }
  contact(0,0,w*.616,d*.69);
  return {face,box,bar,tube,paint,plate,contact};
}

// Paired tyre stops sit wholly inside the parked vehicle's outline. Their
// wedge height matches the tyre profile on the full-size plate deck.
function chocks({face,contact},k,x,z,r){
  for(const s of sides)for(const t of sides){
    const p=(d,h,o)=>[x+t*d,h,s*z+o],D=.084;
    const tip=r*.40,heel=r*.84;
    for(const u of sides)face(k.yellow,[p(tip,.011,u*D),p(heel,.011,u*D),p(heel,.145,u*D)],[0,0,u]);
    face(k.yellow,[p(tip,.011,D),p(tip,.011,-D),p(heel,.145,-D),p(heel,.145,D)],[0,1,0]);
    face(k.yellow,[p(heel,.011,D),p(heel,.011,-D),p(heel,.145,-D),p(heel,.145,D)],[t,0,0]);
    contact(x+t*heel*.8,s*z,.203,.186);
  }
}

function wheels(ctx,k,axles,r,offset){
  const hub={iron:k.steel,chassis:k.rubber,wheelBright:k.metal,sash:k.dark,rubber:k.rubber};
  for(const s of sides)for(const x of axles){
    const at=(u,v,w)=>[x+w,v,s*offset+u];
    marqueeWheel({beam:ctx.tube,face:ctx.face},hub,at,0,r*Math.cos(Math.PI/16),0,r,s);
    ctx.contact(x,s*offset,.49,.24);
  }
}

// The two apron vans keep their graphite panels and window guards. Fit
// the ferry wordmark to the inset cargo panels above the belt stripes.
function tacticalVan(ctx,k,livery){
  const {box,bar,face,tube,plate,paint}=ctx;
  const [length,height,width]=sizes.van;
  const body={
    box:(m,x,y,z,X,Y,Z)=>box(m,(x+X)/2,y,(z+Z)/2,X-x,Y-y,Z-z),
    face(m,points,n,shade){
      if(m===k.glass)paint('glass',points,n);
      else if(m)face(m,points,n,shade);
    },
    beam:(m,a,b,w,d,n)=>n?tube(m,a,b,w,d,n):bar(m,a,b,w,d)
  };
  marqueeVan(body,{...k,iron:k.dark,frame:k.rubber,chassis:k.steel,ink:k.rubber,windshield:k.glass,
    enamel:k.teal,brass:k.yellow,wheelBright:k.metal,sash:k.rubber,lamp:k.white,contact:null,streetChart(){}},
    {position:[0,0,0],size:sizes.van});
  for(const s of sides){
    // Reverse the panel's horizontal axis at port so the print faces out.
    const side=(x,y)=>[length*x,height*y,s*width*.479];
    const logo=(u,v)=>side(-.206+s*u*.247,v);
    face(livery.mat,[logo(-1,.687),logo(1,.687),logo(1,.879),logo(-1,.879)],[0,0,s],1,livery.uv.line);
    face(k.white,[side(-.489,.406),side(.43,.406),side(.43,.43),side(-.489,.43)],[0,0,s]);
    for(const x of [-.467,-.429,.369,.407])
      face(k.yellow,[side(x,.436),side(x+.02,.436),side(x+.02,.488),side(x,.488)],[0,0,s],1.25);
    for(let i=0;i<4;i++)bar(k.dark,[-2.687,1.59+i*.119,s*.135],[-2.687,1.59+i*.119,s*.856],.017);
    box(k.dark,-1.019,2.27,s*.741,2.9,.041,.048);
    for(const x of [-2.39,-1.14,.33])box(k.dark,x,2.24,s*.741,.072,.06,.08);
    box(k.steel,2.516,.804,s*.769,.083,.068,.181);
    for(const x of [-1.728,1.62])ctx.contact(x,s*.956,.54,.23);
  }
  box(k.teal,length*.431,1.315,0,.017,.106,1.995);
  box(k.yellow,length*.431,1.426,0,.017,.035,1.995,1.22);
  for(let i=-3;i<=3;i++)box(k.van,-1,2.246,i*.17,2.91,.028,.055);
  plate(-2.694,.896);
  chocks(ctx,k,-1.728,.944,sizes.van[1]*.167);
}

// The side sheets stop at the real arch instead of burying the wheels in a
// box. The rolled lip and tyre well form a dark return around each tyre.
function saloon(ctx,k,body){
  const {box,bar,face,paint,plate}=ctx;
  const axles=[-1.505,1.474];
  wheels(ctx,k,axles,.346,.875);
  box(k.rubber,0,.184,0,4.52,.533,1.43);
  box(body,0,.287,0,4.557,.459,1.39,.72);
  for(const s of sides){
    const n=[0,0,s],p=(x,y,z=.927)=>[x,y,z*s];
    for(const x of axles){
      const arch=(i,r,z)=>p(x-r*Math.cos(i*Math.PI/16),.285+r*Math.sin(i*Math.PI/16),z);
      for(let i=0;i<16;i++){
        const a=arch(i,.41,.927),b=arch(i+1,.41,.927);
        face(body,[a,b,p(b[0],.775),p(a[0],.775)],n);
        face(body,[a,b,arch(i+1,.382,.946),arch(i,.382,.946)],n,1.23);
        face(k.rubber,[arch(i,.382,.946),arch(i+1,.382,.946),arch(i+1,.38,.69),arch(i,.38,.69)],[x-a[0],-.5,0]);
      }
    }
    for(const [l,r] of [[-2.184,-1.915],[-1.095,1.064],[1.884,2.17]]){
      face(body,[p(l,.285),p(r,.285),p(r,.775),p(l,.775)],n);
      face(body,[p(l,.285),p(r,.285),p(r,.196,.879),p(l,.196,.879)],n,.61);
    }
    bar(k.dark,p(-1.103,.228,.901),p(1.081,.228,.901),.039);
    box(k.rubber,-.018,.372,s*.929,2.131,.043,.013);
    box(k.metal,-.018,.397,s*.939,2.123,.015,.011);
    // Shoulder folds into a four-door cabin. Glass and seals share the
    // opening vertices so the pillars remain crisp at eye level.
    const cabin=[p(-1.667,.921,.84),p(1.307,.921,.84),p(.537,1.436,.667),p(-.903,1.436,.667)];
    paint('glass',cabin,n,.74);
    for(let i=0;i<4;i++)bar(i===0?k.metal:body,cabin[i],cabin[(i+1)%4],i===0?.024:.079);
    bar(k.rubber,p(-.19,.92,.846),p(-.213,1.44,.673),.075);
    bar(body,p(-1.31,.921,.846),p(-.827,1.424,.67),.034);
    for(const [a,b] of [[-1.012,-1.326],[-.19,-.19],[1.016,1.115]]){
      bar(k.dark,p(a,.251),p(b,.774),.011);
      bar(k.dark,p(b,.774),p(b,.919,.848),.011);
    }
    for(const x of [-1.107,.02]){
      box(k.dark,x,.752,.926*s,.2,.049,.025);
      box(k.metal,x,.769,.94*s,.156,.024,.023);
    }
    bar(k.dark,p(.917,.961,.799),p(.96,1.043,.924),.04);
    box(body,.952,1.039,.898*s,.115,.079,.144);
    box(k.glass,.891,1.045,.9*s,.01,.063,.123);
    bar(k.rubber,p(1.259,.962,.617),p(1.155,1.034,-.016),.016);
    face(body,[p(-2.184,.775),p(2.17,.775),p(1.307,.921,.84),p(-1.667,.921,.84)],n,1.13);
    face(body,[p(2.17,.775),p(2.186,.807,.749),p(1.307,.921,.84)],n);
    face(body,[p(-2.184,.775),p(-2.192,.855,.751),p(-1.667,.921,.84)],n);
    const end=(x,y,z)=>[x*s,y,z];
    const nose=s===1;
    const x=nose?2.17:2.184,y=nose?.807:.855;
    for(const t of sides){
      const u=(X,Y,Z)=>end(X,Y,t*Z);
      face(body,[u(x,.285,.927),u(x,.775,.927),u(2.34,.727,.732),u(2.34,.285,.732)],[s,0,t]);
      face(body,[u(x,.196,.879),u(x,.285,.927),u(2.34,.285,.732),u(2.34,.233,.732)],[s,0,t],.61);
      face(body,[u(x,.775,.927),u(2.34,.727,.732),u(nose?2.186:2.192,y,nose?.749:.751)],[s,1,t]);
      const lamp=[u(2.353,.534,.437),u(2.352,.544,.739),u(2.352,.696,.736),u(2.353,.654,.414)];
      paint(nose?'head':'tail',lamp,[s,0,0]);
      face(nose?k.orange:k.red,[lamp[1],u(x+.02,.556,.918),u(x+.021,.675,.919),lamp[2]],[s,0,t]);
      bar(k.metal,lamp[0],lamp[1],.012);
      bar(k.dark,lamp[2],lamp[3],.012);
      bar(k.dark,u(2.35,.419,.416),u(2.35,.419,.731),.02);
    }
    box(body,s*2.311,.282,0,.067,.449,1.465);
    box(body,s*2.313,.233,0,.16,.18,1.575,.9);
    box(k.rubber,s*2.39,.242,0,.015,.069,1.503);
    const span=(x,y,z)=>[x*s,y,z];
    face(body,[span(2.34,.727,-.732),span(2.34,.727,.732),span(nose?2.186:2.192,y,nose?.749:.751),
      span(nose?2.186:2.192,y,nose?-.749:-.751)],[s,1,0]);
    const base=nose?1.307:1.667,top=nose?.537:.903;
    face(body,[span(nose?2.186:2.192,y,nose?-.749:-.751),span(nose?2.186:2.192,y,nose?.749:.751),span(base,.921,.84),span(base,.921,-.84)],[0,1,0]);
    paint('glass',[span(base,.921,-.84),span(base,.921,.84),span(top,1.436,.667),span(top,1.436,-.667)],[s,1,0]);
    bar(k.dark,span(base,.925,-.84),span(base,.925,.84),.028);
    const shoulder=nose?2.186:2.192;
    for(const t of sides){
      bar(k.dark,span(base,.923,t*.679),span(shoulder,y+.003,t*.607),.009);
      bar(k.dark,span(shoulder,y+.003,t*.607),span(2.316,nose?.741:.75,t*.607),.009);
      bar(k.metal,span(base,.924,t*.822),span(top,1.436,t*.656),.017);
    }
    if(!nose){
      for(let i=1;i<=7;i++){
        const u=i/8,w=.76-.153*u;
        const at=(z,t=0)=>span(base+(top-base)*(u+t)+.005,.921+.515*(u+t),z);
        face(k.rust,[at(-w),at(w),at(w,.004),at(-w,.004)],[-1,1,0],.52);
      }
      box(k.rubber,-1.648,.923,0,.057,.026,.43);
      box(k.red,-1.678,.925,0,.011,.019,.38);
    }
    face(body,[span(top,1.436,-.667),span(top,1.436,.667),span(top-.163,1.52,.601),span(top-.163,1.52,-.601)],[s,1,0]);
    face(body,[p(-.903,1.436,.667),p(.537,1.436,.667),p(.374,1.52,.601),p(-.74,1.52,.601)],n);
  }
  box(body,-.183,1.456,0,1.114,.064,1.202);
  box(k.rubber,2.351,.533,0,.021,.146,.816);
  for(let i=0;i<4;i++)box(k.steel,2.365,.55+i*.033,0,.009,.012,.76);
  box(k.metal,2.374,.575,0,.012,.059,.097);
  box(k.rubber,2.394,.323,0,.012,.065,.823);
  box(k.rubber,-2.348,.483,0,.009,.218,.411);
  box(k.metal,-2.352,.705,0,.015,.026,.817);
  box(k.dark,-2.316,.75,0,.015,.011,1.222);
  plate(-2.354,.503);
}

// A cab-over delivery truck. The liftgate, reflective strips and cargo rails
// face the same way as the cab when the vehicle is parked in reverse.
function freight(ctx,k){
  const {box,bar,tube,face,paint,plate}=ctx;
  const {white,metal,rubber,dark,steel}=k;
  wheels(ctx,k,[-2.66,2.97],.425,1.047);
  chocks(ctx,k,-2.66,1.041,.425);
  box(dark,-.02,.39,0,7.97,.372,1.72);
  box(white,-1.15,.871,0,5.81,2.197,2.41);
  for(const y of [.795,3.035])box(metal,-1.15,y,0,5.87,.109,2.493);
  // Cab skin from sill to roof with softened front corners.
  const stations=[
    [.48,1.872,3.961,1.007],[.81,1.873,4.118,1.027],[1.378,1.866,4.139,1.027],
    [1.485,1.862,4.101,1.02],[2.325,1.88,3.746,.968],[2.464,1.902,3.621,.926],[2.53,2.044,3.417,.812]
  ];
  const ring=([y,l,r,w])=>[[l,y,-w],[r-.143,y,-w],[r,y,.145-w],[r,y,w-.145],[r-.143,y,w],[l,y,w]];
  const normals=[[0,0,-1],[1,0,-1],[1,0,0],[1,0,1],[0,0,1],[-1,0,0]];
  for(let i=1;i<stations.length;i++){
    const a=ring(stations[i-1]),b=ring(stations[i]);
    for(let j=0;j<a.length;j++){
      const t=(j+1)%a.length;
      face(white,[a[j],a[t],b[t],b[j]],normals[j],j===1||j===3?1.17:.97);
    }
  }
  face(white,ring(stations.at(-1)),[0,1,0]);
  face(dark,ring(stations[0]),[0,-1,0]);
  const wind=[[4.107,1.49,-.872],[4.107,1.49,.872],[3.752,2.325,.814],[3.752,2.325,-.814]];
  paint('glass',wind,[1,0,0]);
  for(let j=0;j<4;j++)bar(rubber,wind[j],wind[(j+1)%4],.037);
  box(dark,4.045,.391,0,.268,.321,2.054);
  box(rubber,4.135,.793,0,.041,.429,1.368);
  for(let i=0;i<6;i++)box(steel,4.159,.83+i*.067,0,.031,.031,1.299);
  box(metal,4.175,.959,0,.042,.122,.159);
  box(dark,4.181,.509,0,.03,.148,.737);
  for(const s of sides){
    const n=[0,0,s],at=(x,y,z)=>[x,y,z*s];
    const window=[at(2.062,1.486,1.029),at(3.9,1.486,1.029),at(3.545,2.306,.978),at(2.062,2.306,.978)];
    paint('glass',window,n,.87);
    for(let i=0;i<4;i++)bar(rubber,window[i],window[(i+1)%4],.032);
    bar(rubber,at(3.437,1.49,1.03),at(3.337,2.31,.978),.049);
    bar(rubber,at(4.095,1.548,.752),at(4.021,1.729,.024),.016);
    for(const y of [1.57,2.163])bar(dark,at(3.533,y,1.009),at(3.659,y,1.194),.021);
    box(dark,3.669,1.566,1.2*s,.126,.637,.133);
    box(k.glass,3.599,1.61,1.2*s,.02,.541,.119);
    box(rubber,2.196,1.284,1.029*s,.252,.076,.032);
    box(metal,2.18,1.328,1.049*s,.189,.029,.022);
    bar(steel,at(1.995,.6,1.034),at(1.995,1.49,1.031),.013);
    bar(steel,at(1.995,1.49,1.031),at(1.995,2.38,.96),.013);
    box(metal,2.181,.332,1.016*s,.671,.083,.293);
    box(white,4.176,.436,.814*s,.045,.209,.344,1.36);
    paint('head',[at(4.199,.436,.642),at(4.199,.436,.986),
      at(4.199,.645,.986),at(4.199,.645,.642)],[1,0,0]);
    box(k.orange,4.173,.65,.874*s,.038,.052,.235);
    // Recessed step, reflective cab stripe and amber markers. The active
    // vehicle clearance ends at the cab roof, below the freight box.
    for(let i=0;i<4;i++)box(rubber,2+i*.127,.416,s*1.114,.062,.006,.075);
    bar(k.blue,at(2.017,1.103,1.03),at(3.964,1.103,1.03),.018,.091);
    bar(metal,at(2.017,1.178,1.03),at(3.964,1.178,1.03),.014,.026);
    box(k.orange,3.577,2.44,s*.765,.139,.052,.112);
    box(steel,2.712,.904,s*1.028,.71,.057,.016);
    bar(steel,at(3.931,.737,1.032),at(3.934,1.489,1.029),.013);
    for(const x of [-2.66,2.97]){
      const arc=i=>at(x+.493*Math.cos(i*Math.PI/12),.423+.493*Math.sin(i*Math.PI/12),1.105);
      for(let i=0;i<12;i++)bar(dark,arc(i),arc(i+1),.045,.084);
      box(rubber,x-.49,.088,1.019*s,.047,.37,.284);
    }
    tube(steel,at(-1.85,.491,.851),at(.45,.491,.851),.24,.24,18);
    bar(metal,at(-2.012,.315,1.145),at(1.624,.315,1.145),.057,.104);
    for(const x of [-1.802,1.458]){
      box(dark,x,.367,1.112*s,.071,.425,.062);
      box(dark,x,.704,.994*s,.071,.085,.302);
    }
    for(const x of [-1.55,-.096])tube(dark,at(x,.491,.851),at(x+.08,.491,.851),.248,.248,18);
    paint('box',[at(-1.15-s*2.88,.891,1.21),at(-1.15+s*2.88,.891,1.21),
      at(-1.15+s*2.88,3.032,1.21),at(-1.15-s*2.88,3.032,1.21)],n);
    for(const x of [-4.04,1.728])box(steel,x,.867,s*1.209,.075,2.177,.074);
    for(let j=0;j<12;j++)box(j%2?k.white:k.red,-3.847+j*.491,.824,s*1.248,.405,.048,.009);
    for(const x of [-3.91,-1.55,.81,1.58])box(k.orange,x,.739,s*1.165,.134,.057,.081);
    box(steel,-4.074,.881,.565*s,.052,2.142,1.147);
    box(white,-4.111,.942,.566*s,.03,2.02,1.083);
    for(let i=0;i<5;i++)box(i%2?white:k.red,-4.132,2.836,s*(.176+.186*i),.01,.048,.176);
    tube(metal,at(-4.161,.925,.319),at(-4.161,2.983,.319),.023);
    for(const y of [1.061,1.882,2.789]){
      box(dark,-4.137,y,.319*s,.112,.048,.086);
      box(steel,-4.136,y,1.058*s,.053,.08,.32);
    }
    bar(dark,at(-4.181,1.332,.31),at(-4.181,1.288,.613),.033);
    box(dark,-3.97,.273,.78*s,.128,.495,.094);
    box(k.red,-4.128,.577,.913*s,.085,.166,.29);
    box(k.orange,-4.129,.577,1.112*s,.085,.166,.089);
  }
  box(steel,-4.067,.247,0,.137,.149,2.342);
  plate(-4.151,.61);
}

// Six-cylinder marine genset. A common exhaust header, branch pipes, filter
// cartridges, cooling fins and a local control station surround the block.
function genset(ctx,k){
  const {box,bar,tube,paint}=ctx;
  const {dark,steel,metal,green,rubber}=k;
  box(dark,0,.061,0,4.148,.237,1.685);
  box(steel,0,.297,0,4.199,.064,1.718);
  box(green,.509,.393,0,2.41,.998,.849);
  box(dark,.509,1.391,0,2.425,.062,.87);
  for(let j=0;j<6;j++){
    const x=-.48+j*.389;
    box(green,x,1.452,0,.35,.235,.799,1.15);
    box(green,x,1.685,0,.291,.052,.741,.87);
    for(const s of sides){
      const y=s===1?1.811:1.582;
      const a=[x,1.164,s*.393],b=[x,1.202,s*.523],c=[x,y,s*.64];
      tube(steel,a,b,.074,.076,10,false);
      tube(metal,b,c,.067,.067,10,false);
      tube(dark,a,[x,1.178,s*.465],.1,.1,8);
      box(green,x,.701,s*.462,.32,.31,.09,.78);
      box(steel,x,.758,s*.507,.224,.19,.021);
      for(const t of sides)box(metal,x+t*.081,.833,s*.523,.027,.034,.018);
    }
  }
  for(const s of sides){
    const y=s===1?1.811:1.582,z=s*.64;
    tube(green,[-.771,y,z],[1.607,y,z],.126,.126,16);
    for(const x of [-.73,.016,1.393])tube(steel,[x,y,z],[x+.056,y,z],.151,.151,16);
    // Bolted manifold flanges, fuel lines, header support and the return into
    // the heat exchanger. Only the exposed ends of the tubes need caps.
    tube(metal,[-.81,y,z],[-.763,y,z],.138,.138,12);
    tube(dark,[-.821,y,z],[-.804,y,z],.082,.082,12);
    for(let i=0;i<6;i++){
      const a=i*Math.PI/3,Z=z+.112*Math.sin(a),Y=y+.112*Math.cos(a);
      tube(steel,[-.836,Y,Z],[-.807,Y,Z],.017,.017,6);
    }
    tube(rubber,[1.572,y,z],[1.741,y,z],.094,.094,12,false);
    tube(metal,[1.651,y,z],[1.69,y,z],.109,.109,12);
    bar(steel,[-.435,.644,s*.641],[-.435,1.065,s*.49],.048);
    bar(steel,[1.419,.644,s*.641],[1.419,1.065,s*.49],.048);
    for(const a of [.74,.835]){
      bar(a===.74?rubber:metal,[-.538,a,s*.545],[.559,a,s*.545],.027);
      bar(metal,[-.538,a,s*.545],[-.725,a+.245,s*.472],.028);
    }
    for(const x of [-1.696,-.593,.364,1.426]){
      box(rubber,x,0,.714*s,.334,.087,.31);
      box(green,x,.362,.455*s,.274,.137,.374);
      tube(metal,[x,.488,.567*s],[x,.537,.567*s],.045,.045,6);
    }
    tube(steel,[-.74,.657,s*.641],[1.721,.657,s*.641],.034);
    for(const x of [.556,.83,1.099]){
      tube(s===1?k.white:k.yellow,[x,.739,s*.647],[x,1.104,s*.647],.099);
      tube(dark,[x,1.09,s*.647],[x,1.136,s*.647],.105);
      tube(steel,[x,1.109,s*.647],[x,1.123,s*.488],.028);
      // Wrap the label over three facets of the filter housing.
      const lip=(j,v)=>{
        const a=(j-1.5)*Math.PI/6;
        return [x+s*.102*Math.sin(a),v,s*(.647+.102*Math.cos(a))];
      };
      for(let j=0;j<3;j++)
        paint('filter',[lip(j,.888),lip(j+1,.888),lip(j+1,.959),lip(j,.959)],[0,0,s],1,j,3);
      tube(steel,[x,.762,s*.647],[x,.792,s*.647],.103,.103,12,false);
    }
    const at=(u,v)=>[-1.384+s*u,v,s*.489];
    box(dark,-1.384,1.407,s*.225,.778,.606,.512);
    paint('panel',[at(-.346,1.562),at(.346,1.562),at(.346,1.994),at(-.346,1.994)],[0,0,s]);
    box(steel,-1.384,2.013,.225*s,.811,.036,.555);
    box(metal,-1.384,2.003,.509*s,.81,.043,.053);
    box(k.cool,-1.384,1.993,.508*s,.603,.013,.018);
    for(let i=0;i<4;i++)tube(i===3?k.red:i===0?k.yellow:metal,at(-.29+i*.154,1.493),
      [-1.384+s*(-.29+i*.154),1.493,s*.527],.036);
    const tag=(u,v)=>[1.874+s*u,v,s*.765];
    paint('serial',[tag(-.143,1.224),tag(.143,1.224),tag(.143,1.368),tag(-.143,1.368)],[0,0,s]);
    for(let i=0;i<5;i++)box(dark,1.88,.715+i*.084,s*.763,.249,.043,.035);
  }
  // Alternator and shrouded radiator at opposite ends.
  tube(green,[-2.079,.954,0],[-.651,.954,0],.586,.586,20);
  for(let j=0;j<13;j++){
    const x=-1.948+j*.089;
    tube(green,[x,.954,0],[x+.034,.954,0],.625,.625,20);
  }
  tube(dark,[-2.086,.954,0],[-2.077,.954,0],.489,.49,20);
  for(let j=-5;j<=5;j++){
    const r=Math.sqrt(.465**2-(.08*j)**2);
    bar(steel,[-2.093,.954+j*.08,-r],[-2.093,.954+j*.08,r],.018,.012);
  }
  box(green,1.879,.364,0,.361,1.36,1.522);
  box(rubber,2.066,.444,0,.024,1.161,1.339);
  for(let j=0;j<17;j++)box(steel,2.084,.5+.063*j,0,.027,.019,1.304);
  box(green,1.867,1.728,0,.408,.135,1.571,1.13);
  paint('warning',[[2.078,1.738,.217],[2.078,1.738,-.217],[2.078,1.848,-.217],[2.078,1.848,.217]],[1,0,0]);
  tube(rubber,[1.358,1.707,0],[1.358,2.009,0],.068);
  tube(rubber,[1.328,2.009,0],[1.917,2.009,0],.068);
  tube(rubber,[1.876,2.009,0],[1.876,1.839,0],.068);
  for(const x of [1.47,1.78])tube(metal,[x,2.009,0],[x+.037,2.009,0],.077);
}

export function drawVehicles({T,draw,k,layout,livery}){
  const sheet=ferryPrint(T);
  const enamel=(name,color,roughness=.29)=>new T.MeshStandardMaterial({
    name:'ferry-'+name,color,roughness,metalness:.19,vertexColors:true
  });
  const coats=[0xb8c0c3,0x3e535e,0x992f24,0xe0d8c7,0x304058].map((color,i)=>enamel('saloon-'+i,color));
  const green=k.white.clone();green.name='ferry-engine';green.color.setHex(0x46877e);
  green.roughness=.79;green.normalScale.multiplyScalar(1.64);
  const kit={...k,van:enamel('graphite',0x252b33,.39),green};
  let plate=0,car=0;
  for(const prop of layout.props){
    if(!Object.hasOwn(sizes,prop.kind))continue;
    const ctx=localVehicle(T,draw,prop,sheet,plate++);
    switch(prop.kind){
      case 'van':tacticalVan(ctx,kit,livery);break;
      case 'truck':freight(ctx,kit);break;
      case 'diesel':genset(ctx,kit);break;
      case 'sedan':saloon(ctx,kit,coats[car++%coats.length]);break;
    }
  }
}
