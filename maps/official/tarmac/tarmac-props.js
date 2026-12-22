import { marqueeWheel } from '../../shared/marquee-exterior.js';

// One chart for stamped and printed detail, shared by the apron and terminal.
// Coordinates are in pixels, with an inset around each rectangle for mipmaps.
function tarmacEquipmentChart(T){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=2048;
  const c=canvas.getContext('2d');
  const white='#f4f6f3',ink='#162d44',blue='#137fbe',gold='#ffc138',navy='#133357';
  const regions={};
  function rect(color,x,y,w,h){c.fillStyle=color;c.fillRect(x,y,w,h);}
  function label(s,x,y,h,color=white,maxWidth=960,font='bold'){
    c.font=font+' '+h+'px Arial, sans-serif';c.fillStyle=color;
    c.fillText(s,x,y,maxWidth);
  }
  function region(id,x,y,w,h,base,paint){
    const l=(x+3)/2048,r=(x+w-3)/2048,b=1-(y+h-3)/2048,t=1-(y+3)/2048;
    regions[id]=[[l,b],[r,b],[r,t],[l,t]];
    c.save();c.translate(x,y);c.beginPath();c.rect(0,0,w,h);c.clip();
    rect(base,0,0,w,h);paint();c.restore();
  }
  function airline(x,y,scale){
    c.save();c.translate(x,y);c.scale(scale,scale);
    rect(navy,0,0,144,132);
    c.fillStyle=white;c.beginPath();c.moveTo(10,104);c.lineTo(61,22);
    c.lineTo(86,61);c.lineTo(98,44);c.lineTo(137,104);
    c.lineTo(97,71);c.lineTo(78,91);c.lineTo(59,59);c.fill();
    c.fillStyle=blue;c.beginPath();c.moveTo(16,112);c.lineTo(138,89);c.lineTo(81,112);c.fill();
    label('NORD',175,115,132,navy,388,'italic 900');
    label('AIR',580,115,132,blue,251,'italic 900');
    c.restore();
  }
  function barcode(x,y,w,h){
    for(let j=0;j<w;j+=7)rect(ink,x+j,y,1+(31*j%5),h);
  }
  let seed=98753;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(const [i,side] of ['curtain','panel'].entries()){
    region(side,1024*i,0,1024,768,i?'#b5bfc7':'#64768a',()=>{
      // Scuffed aluminium vs the creases of a woven door curtain.
      for(let u=0;u<1024;u++){
        const a=i?.045:.056*Math.cos(u*.017)+.066*Math.cos(.043*u)+.105;
        rect('rgba(23,42,64,'+(rand()*.074+a)+')',u,0,1,768);
      }
      for(let j=0;j<5000;j++)
        rect(j%2?'#ffffff25':'#101d2722',rand()*1024,rand()*768,rand()*14+1,rand()*1.65+.3);
      for(let j=0;j<1024;j+=32){
        for(const y of [20,746]){
          rect('#151f2d70',j,y,7,7);rect('#ffffff99',j+1,y+1,5,3);
        }
      }
      rect(white,107,94,810,170);
      airline(155,123,.86);
      rect(white,107,286,810,144);
      rect(white,109,504,282,167);rect(ink,109,504,282,39);
      label('YMX  /  SERVICE',121,533,25);
      label('TARE  89 KG',121,587,32,ink);barcode(121,608,242,44);
      rect(gold,661,562,244,74);label('↑  HAUT   UP  ↑',674,611,33,ink,219);
      if(!i)for(const x of [46,958]){
        rect('#263241',x,0,22,768);rect('#8296a6',x+3,0,4,768);
        rect('#bec9cf',x-7,532,36,74);rect('#41515c',x-3,545,28,44);
      }
    });
  }
  region('counter',0,768,1024,224,white,()=>airline(66,41,1.07));
  const flights=[
    ['Vancouver','YVR','384','06:40'],['Paris','CDG','740','07:35'],
    ['Québec','YQB','125','07:55'],['Calgary','YYC','526','08:25']
  ];
  for(const [i,[name,code,no,time]] of flights.entries())
    region('display'+i,512*(i%2),992+288*Math.floor(i/2),512,288,ink,()=>{
      c.scale(.5,.5);
      rect(blue,0,0,1024,100);
      label('DÉPART  /  DEPARTURE',36,73,56);label(time,820,73,56,white,174);
      label(name,33,282,140);
      rect('#486986',35,319,951,4);
      label('NR  '+no,38,416,68);label(code,805,416,68);
      rect(gold,0,463,1024,113);
      label('EMBARQUEMENT  /  BOARDING',40,543,62,ink,942);
    });
  for(const [i,number] of ['T R 6   2 M 7','G R 2   6 C 1'].entries())
    region('plates'+i,512*i,1568,512,192,white,()=>{
      c.scale(.5,.5);
      label('Québec',372,89,79,navy);
      label(number,77,288,207,navy,861);
      label('Je me souviens',324,357,45,navy);
    });
  for(let j=0;j<16;j++)
    region('serial'+j,256*(j%4),1760+48*Math.floor(j/4),256,48,white,()=>{
      label('AKE  0'+(5613+137*j)+'  NR',9,36,31,ink,236);
    });
  region('case',0,1952,512,96,white,()=>{
    label('YMX',16,76,77,ink);barcode(221,14,273,69);
  });
  region('id',512,1952,512,96,gold,()=>label('YMX • 309',45,78,84,ink,433));
  region('windscreen',1024,768,1024,576,ink,()=>{
    for(let y=0;y<576;y++){
      const r=14+42*Math.exp(-Math.pow((y-290)/119,2));
      rect('rgb('+r+','+(r+13)+','+(r+24)+')',0,y,1024,1);
    }
    for(let i=0;i<19;i++)rect('#131c2a77',i*61,304-56*rand(),62,332);
    for(const x of [30,227,241,827,873]){
      c.save();c.translate(x,0);c.rotate(.32);rect('#a7bcce19',0,-30,x%2?46:112,688);c.restore();
    }
  });
  region('screening',1024,1344,1024,128,ink,()=>{
    label('CONTRÔLE   /   SCREENING',138,92,77,white,831);
    rect(gold,41,32,50,65);
  });
  region('warning',1024,1472,1024,128,gold,()=>{
    for(let x=-140;x<1210;x+=128){
      c.save();c.translate(x,0);c.rotate(.61);rect('#1a242d',0,-160,51,480);c.restore();
    }
  });
  region('service',1024,1600,1024,192,navy,()=>{
    label('YMX',35,148,144,white,330,'italic 900');rect(gold,394,30,10,133);
    label('SERVICES AU SOL',437,85,58,white,551);label('GROUND SERVICES',437,155,56,white,551);
  });
  region('roller',1024,1792,1024,256,'#2b3541',()=>{
    // Narrow grooves break up the specular highlight on the luggage belt.
    for(let y=0;y<256;y+=8)rect('#526476',0,y,1024,1);
    for(let x=0;x<1024;x+=64)rect('#0c1521',x,0,4,256);
    for(const x of [504,546]){
      c.beginPath();c.moveTo(x,86);c.lineTo(x+35,128);c.lineTo(x,170);
      c.lineWidth=15;c.strokeStyle='#e3e1d1';c.stroke();
    }
  });
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  const finish=new T.MeshStandardMaterial({name:'tarmac-equipment',map,vertexColors:true,roughness:.43});
  const display=finish.clone();display.name='tarmac-displays';display.emissive.setHex(0xffffff);
  display.emissiveMap=map;display.emissiveIntensity=.62;
  return {regions,finish,display};
}

function buildTarmacProps(G,layout,draw,k){
  const T=G.THREE,sheet=tarmacEquipmentChart(T);
  function material(name,color,roughness=.55,metalness=0,extra={}){
    return new T.MeshStandardMaterial({name:'tarmac-'+name,color,roughness,metalness,vertexColors:true,...extra});
  }
  const tyre=material('rubber',0x171b22,.85),ink=material('graphite',0x344151,.45,.25);
  const steel=material('brushed',0x8997a2,.38,.48),rim=material('alloy',0xd4dde3,.29,.46);
  const navy=material('navy',0x14355b,.51),seat=material('leather',0x274f76,.42);
  const tealSeat=material('upholstery',0x25606b,.52);
  const white=material('porcelain',0xf4f0e7,.36,.08),gold=material('tow',0xf5ae19,.38,.12);
  const red=material('red',0xc43432,.37,.09),paint=material('fleet',0x2f3a47,.24,.17);
  const light=material('lamp',0xffe4ac,.34,0,{emissive:0xffd691,emissiveIntensity:1.3});
  const signal=material('signal',0x28e2bc,.32,0,{emissive:0x18ec9a,emissiveIntensity:1.1});
  const bark=material('coir',0x745339,.87),leaf=material('leaf',0x568044,.59,0,{side:T.DoubleSide});
  const sides=[-1,1];
  // Prop sizes in the survey are world-aligned. Build local parts with +Z
  // facing passengers, then apply the same yaw to trim, lettering and fittings.
  function local({position:[x,y,z],yaw=0}){
    const c=Math.cos(yaw),s=Math.sin(yaw);
    const at=([u,v,w])=>[x+c*u+s*w,y+v,z+c*w-s*u];
    const normal=([u,v,w])=>[c*u+s*w,v,c*w-s*u];
    function face(mat,points,n,shade=1,uv){
      draw.polygon(mat,points.map(at),normal(n),shade,uv);
    }
    function box(mat,u,v,w,width,height,depth,shade=1){
      const a=at([u-width/2,v,w-depth/2]),b=at([u+width/2,v+height,w+depth/2]);
      draw.box(mat,a.map((d,i)=>Math.min(d,b[i])),a.map((d,i)=>Math.max(d,b[i])),shade);
    }
    function bar(mat,a,b,w,d=w){draw.beam(mat,at(a),at(b),w,d);}
    function tube(mat,a,b,r,R=r,n=12){
      const p=new T.Vector3(...at(a)),axis=new T.Vector3(...at(b)).sub(p);
      const g=new T.CylinderGeometry(R,r,axis.length(),n),part=new T.Mesh(g,mat);
      part.position.copy(p.addScaledVector(axis,.5));
      part.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),axis.normalize());
      draw.model(part);g.dispose();
    }
    function chart(id,points,n){
      const m=id.startsWith('display')||id==='screening'?sheet.display:sheet.finish;
      face(m,points,n,1,sheet.regions[id]);
    }
    function sticker(id,u,v,w,width,height,n=1){
      const l=u-width*n/2,r=u+width*n/2;
      chart(id,[[l,v,w],[r,v,w],[r,v+height,w],[l,v+height,w]],[0,0,n]);
    }
    function end(id,u,v,w,width,height,n){
      const l=w+width*n/2,r=w-width*n/2;
      chart(id,[[u,v,l],[u,v,r],[u,v+height,r],[u,v+height,l]],[n,0,0]);
    }
    return {face,box,bar,tube,chart,sticker,end};
  }

  // Marquee's turned wheel, recessed hub, metal spokes and individual lugs.
  function wheels(ctx,axles,r,offset){
    const adapter={beam:ctx.tube,face:ctx.face};
    const kit={rubber:tyre,iron:ink,wheelBright:rim,sash:steel,chassis:steel};
    const y=r;
    for(const x of axles)for(const s of sides){
      const wheel=(u,v,w)=>[x+w,v,s*offset+u];
      marqueeWheel(adapter,kit,wheel,0,y,0,r,s);
    }
  }
  function van(ctx,index){
    const {face,bar,box,chart,end}=ctx;
    wheels(ctx,[-1.78,1.71],.385,.944);
    box(tyre,0,.26,0,4.78,.39,1.69);
    // Cross sections from the sills to the roof gutters. Keep the tyre
    // sidewalls proud of the skins so the wheel wells have visible depth.
    const stations=[
      [.42,-2.54,2.54,.91],[.62,-2.61,2.62,.95],[1.02,-2.60,2.63,.966],
      [1.22,-2.48,2.63,.965],[1.32,-2.10,2.63,.963],[2.11,-1.49,2.61,.89],
      [2.22,-1.35,2.54,.849],[2.3,-1.16,2.39,.72]
    ];
    function ring([h,l,r,w]){
      return [[l+.15,h,-w],[r-.12,h,-w],[r,h,.117-w],[r,h,w-.117],
        [r-.12,h,w],[l+.15,h,w],[l,h,w-.15],[l,h,.15-w]];
    }
    const normals=[[0,0,-1],[1,0,-1],[1,0,0],[1,0,1],[0,0,1],[-1,0,1],[-1,0,0],[-1,0,-1]];
    for(let j=1;j<stations.length;j++){
      const a=ring(stations[j-1]),b=ring(stations[j]);
      for(let i=0;i<8;i++){
        const k=(i+1)%8;
        face(paint,[a[i],a[k],b[k],b[i]],normals[i],j===1?.58:i%2?1.28:1);
      }
    }
    face(paint,ring(stations.at(-1)),[0,1,0]);
    face(tyre,ring(stations[0]),[0,-1,0]);
    chart('windscreen',[[-2.109,1.32,-.777],[-2.109,1.32,.777],[-1.499,2.11,.73],[-1.499,2.11,-.73]],[-1,1,0]);
    for(const s of sides){
      const flank=z=>z*s;
      const wind=(x,y)=>[x,y,flank(.975-(y-1.32)*.093)];
      const pane=[wind(-1.914,1.346),wind(-.58,1.346),wind(-.58,2.06),wind(-1.361,2.06)];
      chart('windscreen',pane,[0,0,s]);
      for(let i=0;i<4;i++)bar(tyre,pane[i],pane[(i+1)%4],.026);
      bar(ink,wind(-1.595,1.35),wind(-1.257,2.07),.042);
      for(const [l,r] of [[-.47,1.02],[1.09,2.42]]){
        const panel=[wind(l,1.36),wind(r,1.36),wind(r,2.05),wind(l,2.05)];
        face(paint,panel,[0,0,s],.62);
        for(let i=0;i<4;i++)bar(ink,panel[i],panel[(i+1)%4],.014);
      }
      box(ink,0,.52,flank(.962),4.96,.106,.034);
      box(ink,.393,2.275,flank(.655),3.472,.025,.043);
      bar(steel,wind(-1.928,1.328),wind(2.456,1.328),.016);
      box(steel,.845,1.223,flank(.967),3.16,.021,.021);
      for(const x of [-.52,1.19]){
        bar(tyre,[x,.557,flank(.965)],[x,1.32,flank(.972)],.018);
        bar(tyre,wind(x,1.32),wind(x,2.167),.018);
      }
      for(const x of [-.73,-.29]){
        box(tyre,x,1.123,flank(.978),.224,.058,.045);
        box(steel,x,1.15,flank(.998),.17,.016,.018);
      }
      for(const x of [-1.78,1.71])for(let i=0;i<14;i++){
        const arch=(j,r)=>[x+r*Math.cos(j*Math.PI/14),.385+r*Math.sin(j*Math.PI/14),flank(1.036)];
        face(tyre,[arch(i,.392),arch(i,.458),arch(i+1,.458),arch(i+1,.392)],[0,0,s]);
      }
      box(tyre,-1.72,1.302,flank(.982),.205,.223,.126);
      end('windscreen',-1.613,1.323,flank(.982),.109,.177,1);
      box(tyre,2.604,.774,flank(.757),.088,.99,.153);
      box(red,2.644,.81,flank(.757),.042,.899,.123);
      box(white,2.658,1.12,flank(.757),.022,.081,.122);
      end('windscreen',2.64,1.36,flank(.383),.665,.643,1);
      box(tyre,2.635,.776,flank(.247),.057,.086,.25);
      box(ink,-2.598,.949,flank(.642),.067,.159,.342);
      box(light,-2.627,.975,flank(.648),.035,.102,.31);
      box(gold,-2.627,.988,flank(.795),.041,.079,.041);
      box(ink,-2.648,.547,flank(.63),.097,.13,.321);
      bar(tyre,[-2.118,1.347,flank(.729)],[-2.053,1.426,flank(.074)],.02);
    }
    for(const s of sides)box(tyre,2.575*s,.447,0,.234,.241,1.92);
    box(tyre,-2.616,.761,0,.068,.366,.939);
    for(let j=0;j<6;j++)box(ink,-2.652,.784+.055*j,0,.017,.024,.876);
    box(steel,-2.664,.858,0,.02,.144,.134);
    bar(tyre,[2.64,.638,0],[2.617,2.185,0],.015);
    box(red,2.607,2.116,0,.041,.058,.53);
    for(const s of sides)end('plates'+index%2,s*2.696,.478,0,.399,.155,s);
  }

  function tug(ctx){
    const {box,bar,chart,sticker,end,tube}=ctx;
    wheels(ctx,[-1.04,1.01],.303,.755);
    box(ink,0,.24,0,3.18,.367,1.39);
    box(gold,0,.474,0,3.254,.197,1.468);
    box(gold,-1.059,.671,0,1.088,.214,1.448);
    box(gold,.945,.671,0,1.307,.372,1.448);
    box(steel,.956,1.043,0,1.275,.035,1.269);
    box(ink,.881,1.079,0,.885,.012,.827);
    for(let j=0;j<11;j++)box(tyre,.467+.079*j,1.091,0,.038,.008,.784);
    // Panoramic cab, window posts, mirror brackets and the rotating beacon.
    box(ink,-.093,.668,0,1.178,.372,1.282);
    box(gold,-.091,1.519,0,1.276,.084,1.413);
    tube(tyre,[.176,1.603,.47],[.176,1.647,.47],.087);
    tube(gold,[.176,1.647,.47],[.176,1.75,.47],.07,.056);
    const windshield=[[-.773,1.026,-.633],[-.773,1.026,.633],[-.582,1.527,.633],[-.582,1.527,-.633]];
    chart('windscreen',windshield,[-1,1,0]);
    box(ink,-.699,.879,0,.149,.15,1.281);
    end('windscreen',.506,1.036,0,1.246,.487,1);
    for(const s of sides){
      const cab=[[-.768,1.026,s*.636],[.505,1.026,s*.636],[.505,1.532,s*.636],[-.582,1.532,s*.636]];
      chart('windscreen',cab,[0,0,s]);
      for(let j=0;j<4;j++)bar(ink,cab[j],cab[(j+1)%4],.065);
      box(gold,-.118,.674,s*.65,.815,.346,.039);
      for(const dx of [-.53,.29])box(ink,dx,.68,s*.669,.016,.332,.018);
      box(rim,-.097,1.013,s*.655,.86,.02,.033);
      box(ink,-.097,1.517,s*.702,1.251,.028,.019);
      bar(steel,[-.742,1.053,s*.259],[-.634,1.341,s*.509],.017);
      box(ink,1.476,.736,s*.73,.152,.256,.014);
      for(let j=0;j<4;j++)box(steel,1.476,.762+j*.06,s*.739,.142,.014,.009);
      box(tyre,.13,.94,s*.673,.16,.035,.031);
      box(ink,-.215,.291,s*.755,.898,.093,.175);
      bar(ink,[-.581,1.364,s*.622],[-.586,1.397,s*.81],.034);
      box(tyre,-.599,1.266,s*.8,.086,.166,.081);
      for(const x of [-1.04,1.01]){
        box(ink,x,.618,.754*s,.892,.051,.171);
        box(gold,x,.666,.743*s,.873,.055,.187);
      }
      box(tyre,s*1.578,.283,0,.234,.182,1.588);
      end('warning',s*1.698,.299,0,1.548,.153,s);
      box(ink,-1.598,.515,.542*s,.054,.214,.24);
      box(light,-1.632,.554,.542*s,.026,.142,.155);
      box(red,1.639,.576,.558*s,.043,.116,.162);
      sticker('id',1,.766,.727*s,.956,.182,s);
    }
    end('service',1.632,.711,0,1.308,.245,1);
    box(tyre,-1.63,.519,0,.05,.199,.65);
    for(let j=0;j<3;j++)box(ink,-1.658,.54+j*.058,0,.018,.019,.608);
  }

  function uld({face,box,tube,bar,sticker,end},index){
    // The sloping lower cheek clears the curved hold wall. A recessed
    // sill and corner extrusions clamp the pallet to its yellow dolly.
    for(const x of [-.72,.72])for(const s of sides){
      const axle=(z)=>[x,.169,z*s];
      box(ink,x,.153,s*.621,.28,.193,.183);
      tube(tyre,axle(.578),axle(.763),.169,.169,12);
      tube(steel,axle(.763),axle(.771),.096);
      tube(ink,axle(.771),axle(.784),.042,.042,8);
    }
    box(ink,0,.304,0,2.126,.114,1.589);
    box(gold,0,.355,0,2.2,.112,1.7);
    box(steel,0,.463,0,1.936,.067,1.535);
    const serial='serial'+index%16;
    for(const s of sides){
      const panel=(z)=>[[-.932,.522,z], [.932,.522,z],[1.045,.922,z],
        [1.045,1.739,z],[-1.045,1.739,z],[-1.045,.922,z]];
      const corners=panel(.756*s);
      const reversed=index%2?s<0:s>0;
      const front=reversed?'curtain':'panel';
      const uv=sheet.regions[front];
      const edge=uv[0][1]+(uv[2][1]-uv[0][1])*.33;
      const left=s<0?1:0,right=1-left,l=uv[left][0],r=uv[right][0];
      face(sheet.finish,corners,[0,0,s],1,[uv[left],uv[right],[r,edge],uv[2+left],uv[3-left],[l,edge]]);
      sticker(serial,0,1.067,.758*s,1.581,.211,s);
      const lower=s*.932,upper=s*1.045;
      face(steel,[[lower,.52,-.756],[lower,.52,.756],[upper,.922,.756],[upper,.922,-.756]],[s,-1,0]);
      end('panel',upper,.921,0,1.51,.821,s);
      end(serial,upper+s*.002,1.29,0,1.161,.139,s);
      for(const j of [-1,1]){
        box(rim,upper,.914,j*.754,.068,.86,.066);
        const u=panel(j*.754)[s<0?0:1];
        const v=panel(j*.754)[s<0?5:2];
        bar(rim,u,v,.061);
        box(ink,s*.926,.467,j*.755,.133,.073,.098);
      }
      box(rim,s*1.044,.899,0,.052,.043,1.52);
      for(const x of [-.845,.845]){
        box(steel,x,.493,s*.765,.061,1.252,.049);
        box(ink,x,.586,s*.792,.091,.091,.018);
        box(rim,x,.608,s*.807,.052,.015,.012);
      }
      sticker('warning',0,.365,.853*s,.578,.088,s);
    }
    box(rim,0,1.722,0,2.16,.056,1.574);
    box(steel,0,1.747,0,2.037,.042,1.458);
    for(let j=-3;j<=3;j++)box(rim,j*.27,1.787,0,.044,.012,1.384);
    for(const s of sides){
      box(ink,.954*s,1.786,0,.112,.014,1.452);
      box(index%2?k.vermilion:k.teal,.954*s,1.661,0,.193,.065,1.574);
    }
  }

  function belt({box,chart,sticker,end,tube},index){
    for(const x of [-2.74,0,2.74]){
      box(ink,x,.22,0,.08,.06,1.093);
      for(const s of sides){
        box(ink,x,0,s*.544,.214,.054,.167);
        box(steel,x,.054,s*.544,.091,.583,.091);
      }
    }
    box(ink,0,.402,0,5.987,.245,1.296);
    box(steel,0,.571,0,5.99,.081,1.345);
    box(tyre,0,.651,0,4.492,.048,1.185);
    for(let j=0;j<2;j++){
      const l=2.246*(j-1);
      chart('roller',[[l,.7,.562],[l+2.246,.7,.562],[l+2.246,.7,-.562],[l,.7,-.562]],[0,1,0]);
    }
    for(const s of sides){
      for(let j=0;j<6;j++){
        const x=s*(2.307+.112*j);
        tube(steel,[x,.654,-.548],[x,.654,.548],.052,.052,8);
      }
      box(steel,0,.638,.622*s,6,.147,.155);
      box(rim,0,.785,.623*s,6,.027,.153);
      box(gold,0,.742,.695*s,5.97,.036,.014);
      for(const x of [-2.74,0,2.74]){
        box(ink,x,.432,.662*s,.194,.156,.052);
        box(red,x,.478,.687*s,.085,.064,.021);
      }
      sticker('warning',1.345,.435,.651*s,.722,.098,s);
    }
    // Three rigid cabin bags, each with twin zip tracks, ribs and end wheels.
    for(let j=0;j<3;j++){
      const m=[red,navy,gold,seat,ink][(j+2*index)%5],x=(j-1)*1.81+.12*Math.sin(index*8+j),
        z=.18*Math.cos(index+j*5),h=j===1?.287:.337;
      box(tyre,x,.7,z,.823,h-.026,.467);
      for(const s of sides){
        box(m,x,.709,z+s*.13,.856,h-.015,.221);
        box(ink,x+.429,.773,z+s*.1,.033,.068,.027);
        for(let n=0;n<5;n++){
          box(m,x+(n-2)*.144,.714,z+s*.242,.051,h-.029,.027);
          box(m,x+(n-2)*.144,.69+h,z+s*.13,.051,.019,.214);
        }
        box(tyre,x-.407,.701,z+s*.22,.087,.077,.069);
        box(steel,x,.706,z+s*.069,.861,h-.01,.014);
      }
      box(tyre,x+.459,.795,z,.043,.039,.244);
      for(const dx of [-.098,.098])box(tyre,x+dx,.698+h,z,.036,.048,.036);
      box(ink,x,.742+h,z,.221,.021,.042);
      end('case',x+.433,.85,z,.311,.059,1);
      sticker('case',x,.763,z+.258,.313,.061);
    }
  }

  function desk({box,sticker},index){
    box(ink,0,0,0,2.82,.14,.984);
    box(white,0,.14,0,2.938,.676,1.066);
    box(steel,0,.811,0,2.996,.058,1.144);
    box(ink,0,.867,0,3,.044,1.2);
    box(navy,0,.269,.536,2.922,.039,.019);
    sticker('counter',0,.334,.535,1.922,.422);
    for(const s of sides){
      const x=.78*s;
      box(ink,x,.912,.143,.306,.019,.174);
      box(ink,x,.92,.152,.093,.146,.052);
      box(tyre,x,.952,.15,.519,.298,.061);
      sticker('display'+index%4,x,.966,.182,.486,.27);
      sticker('display'+index%4,x,.966,.118,.486,.27,-1);
      box(ink,x,.911,-.274,.412,.029,.166);
      for(let i=0;i<4;i++)box(steel,x,.94,-.207-.043*i,.387,.009,.021);
      box(tyre,x,.92,-.54,1.263,.012,.021);
      box(ink,x,.208,-.537,1.259,.527,.013);
      for(let i=0;i<3;i++){
        box(white,x,.222+.169*i,-.55,1.243,.153,.024);
        box(steel,x,.315+.169*i,-.576,.293,.024,.034);
      }
    }
    box(white,0,.914,.25,.292,.114,.249);
    box(ink,0,1.028,.236,.20,.023,.16);
    box(signal,0,1.049,.255,.133,.006,.046);
  }

  function seats({box,bar,face},index){
    // Five chairs, pressed steel pedestals, curved cushions and a separate
    // rail under the beam. The back panel carries a shallow moulded taper.
    box(ink,0,.281,-.026,3.49,.101,.119);
    for(const x of [-1.082,1.082]){
      box(steel,x,.042,-.019,.099,.275,.149);
      box(rim,x,.026,-.025,.121,.046,.651);
      for(const z of [-.305,.266])box(tyre,x,0,z,.142,.034,.134);
    }
    for(let j=0;j<6;j++){
      const x=(j-2.5)*.70;
      bar(rim,[x,.313,-.021],[x,.629,-.234],.05,.047);
      bar(steel,[x,.351,.026],[x,.626,.187],.04,.047);
      box(ink,x,.613,-.016,.069,.042,.489);
      if(j===5)break;
      const center=x+.35;
      const profile=[[.322,.347],[.384,.347],[.433,.306],[.449,.114],[.428,-.116],
        [.474,-.207],[.899,-.29],[1.06,-.342],[1.099,-.376],[1.056,-.425],[.439,-.293],[.351,-.226]];
      const p=(k,s)=>[center+s*(k>5&&k<10?.292:.309),...profile[k]];
      for(let k=0;k<profile.length;k++){
        const next=(k+1)%profile.length,n=[0,profile[k][1]-profile[next][1],profile[next][0]-profile[k][0]];
        face(k>8?navy:index%4===2?tealSeat:seat,[p(k,-1),p(k,1),p(next,1),p(next,-1)],n,k===5?.8:1);
      }
      // Folded metal seat-back escutcheon and stitched headrest seams.
      const back=(dx,h,d=.003)=>[center+dx,h,-.293-(h-.439)*.132/.617-d];
      for(const [m,w,v,h] of [[steel,.445,.834,.119],[ink,.421,.845,.098],[k.brass,.182,.886,.012]]){
        face(m,[back(-w/2,v,.014-w*.022),back(w/2,v,.014-w*.022),
          back(w/2,v+h,.014-w*.022),back(-w/2,v+h,.014-w*.022)],[0,0,-1]);
      }
      for(const side of sides){
        const edge=side*.253;
        face(steel,[back(edge,.492),back(edge+.006,.492),back(edge+.006,1.019),back(edge,1.019)],[0,0,-1]);
      }
      for(const s of sides){
        for(const cap of [[0,1,2,3,4,5,11],[11,5,6,7,8,9,10]])
          face(navy,cap.map(k=>p(k,s)),[s,0,0]);
        const x=center+s*.311;
        bar(steel,[x,.369,.29],[x,.372,-.264],.022,.026);
        bar(steel,[x,.372,-.264],[x,.949,-.381],.022,.026);
      }
    }
  }

  function scanner({box,sticker}){
    box(ink,0,2.28,0,2.176,.318,.778);
    for(const s of sides){
      box(white,.97*s,0,0,.238,2.6,.779);
      box(ink,.97*s,0,0,.26,.188,.799);
      box(steel,.97*s,.178,0,.26,.021,.798);
      sticker('screening',0,2.331,.392*s,1.604,.211,s);
      for(const t of sides){
        box(ink,.97*s,.197,t*.371,.123,2.023,.047);
        for(let i=0;i<10;i++)
          box(signal,.97*s,.275+i*.186,t*.396,.041,.133,.006);
      }
    }
  }

  function pillar({tube,bar},w,h){
    const lathe=(m,y,Y,a,b=a)=>tube(m,[0,y,0],[0,Y,0],a*w,b*w,28);
    lathe(ink,0,.35,.5);
    lathe(steel,.35,.387,.5,.472);
    lathe(white,.387,h-.245,.472);
    lathe(steel,h-.245,h-.195,.472,.5);
    lathe(ink,h-.195,h-.162,.5);
    lathe(white,h-.162,h,.5);
    if(w>.9){
      lathe(k.dark,2.35,h-.27,.476);
      for(let j=0;j<24;j++){
        const x=.482*Math.sin(j*Math.PI/12),z=.482*Math.cos(j*Math.PI/12);
        bar(k.wood,[x,2.4,z],[x,h-.316,z],.064);
      }
      for(const y of [2.29,h-.34])lathe(k.brass,y,y+.074,.503);
      lathe(light,2.205,2.289,.477);
      lathe(navy,.39,.66,.476);
    }else{
      lathe(k.teal,.402,.656,.477);
      lathe(k.brass,.656,.692,.477);
      lathe(steel,h*.5,h*.5+.014,.473);
    }
  }

  function planter({face,tube},index){
    // Tapered satin planter. A crown of folded strap-shaped leaves on
    // three stems keeps the silhouette open when seen from the ends.
    const pot=(m,y,Y,a,b=a)=>tube(m,[0,y,0],[0,Y,0],a,b,24);
    pot(ink,0,.079,.394);
    pot(white,.079,.616,.398,.485);
    pot(rim,.616,.654,.491);
    pot(bark,.654,.663,.454);
    for(let i=0;i<3;i++){
      const az=i*2.094+index*4.21,dx=Math.cos(az),dz=Math.sin(az),h=2.073-i*.335;
      const root=[dx*.151,.66,dz*.151],tip=[dx*.101,h,dz*.101];
      tube(bark,root,tip,.056,.035,8);
      for(let j=0;j<19;j++){
        const angle=j*2.39996+az,rx=Math.cos(angle),rz=Math.sin(angle);
        const t=j/19,spread=.47-.343*t*t;
        function point(k,s){
          const f=k*.25,w=[.007,.044,.058,.04,0][k]*s;
          return [tip[0]+rx*f*spread-rz*w,h-.19*(1-t)+f*(.376+.434*t)-f*f*(.726-.608*t)
            -Math.abs(w)*.48,tip[2]+rz*f*spread+rx*w];
        }
        for(let k=0;k<4;k++)for(const s of sides){
          const pts=[point(k,0),point(k,s),point(k+1,s)];
          if(k<3)pts.push(point(k+1,0));
          face(leaf,pts,[0,1,0],(.57+k*.19+t*.45)*(s<0?.88:1));
        }
      }
    }
  }

  const counts={};
  for(const p of layout.props){
    const ctx=local(p),i=counts[p.kind]??0;
    switch(p.kind){
      case 'van':van(ctx,i);break;
      case 'tug':tug(ctx);break;
      case 'uld':uld(ctx,i);break;
      case 'belt':belt(ctx,i);break;
      case 'desk':desk(ctx,i);break;
      case 'seats':seats(ctx,i);break;
      case 'scanner':scanner(ctx);break;
      case 'pillar':pillar(ctx,p.size[0],p.size[1]);break;
      case 'planter':planter(ctx,i);break;
      default:continue;
    }
    counts[p.kind]=i+1;
  }
  return counts;
}

export { buildTarmacProps };
