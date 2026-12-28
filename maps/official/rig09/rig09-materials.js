import { drydockFinish } from '../../shared/drydock-finishes.js';
import { rig09ServiceSheet } from './rig09-detail.js';

// Shared salt-streaked Dry Dock finishes plus two platform-specific walking
// surfaces. Each texel represents 3.125 mm of deck. Data maps remain linear.
function rig09WalkingSurface(T,grating){
  const n=1024,tile=drydockFinish(T,'enamel',3.2,n),map=tile.map.image.data;
  const packed=tile.roughnessMap.image.data,normal=tile.normalMap.image.data;
  tile.name=grating?'rig09-grate':'rig09-plate';
  for(let v=0;v<n;v++)for(let u=0;u<n;u++){
    const p=4*(v*n+u),x=(u%512)-255.5,y=(v%512)-255.5;
    const dx=256-Math.abs(x),dy=256-Math.abs(y);
    const seam=Math.min(dx,dy),rim=seam<7;
    const hole=grating&&!rim&&((u&15)>2&&(v&63)>3);
    const bolt=Math.hypot(dx-12,dy-12);
    const raw=map[p],oxide=Math.max(0,map[p]-map[p+2])/160;
    const wear=raw/230,shade=(hole?.41:rim?(seam<1?.41:seam<3?.68:1.06):1)*(bolt<5?.48:bolt<6?1.27:1);
    const value=(grating?144:121)*wear*shade;
    map[p]=value*.94+oxide*39;map[p+1]=value*1.02-oxide*10;map[p+2]=value*1.055-oxide*30;
    packed[p]=hole?133:seam<2?124:249;
    packed[p+1]=Math.min(255,packed[p+1]*(hole?1.36:grating?.82:.89));
    packed[p+2]=hole?50:Math.min(152,packed[p+2]+41);
    const nx=grating&&!rim?(u&15)===3?-70:(u&15)===15?70:0:0;
    const ny=grating&&!rim?(v&63)===4?-70:(v&63)===63?70:0:0;
    normal[p]=dx<3?128+Math.sign(x)*67:normal[p]+nx;
    normal[p+1]=dy<3?128+Math.sign(y)*67:normal[p+1]+ny;
  }
  return tile;
}

function rig09Graphics(T){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=2048;
  const c=canvas.getContext('2d'),charts={};
  const white='#efece2',red='#bd3525',ink='#18272f',gold='#ffc13d',blue='#14526a';
  const rect=(color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
  function text(label,x,y,size,color=white,width=480,align='left'){
    c.textAlign=align;c.font='900 '+size+'px Arial, sans-serif';c.fillStyle=color;c.fillText(label,x,y,width);
  }
  function chart(id,x,y,w,h,paint){
    c.save();c.translate(x,y);c.beginPath();c.rect(0,0,w,h);c.clip();paint(w,h);c.restore();
    const l=(x+3)/2048,r=(x+w-3)/2048,b=1-(y+h-3)/2048,t=1-(y+3)/2048;
    charts[id]=[[l,b],[r,b],[r,t],[l,t]];
  }
  function ring(r,stroke,color){
    c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.strokeStyle=color;c.lineWidth=stroke;c.stroke();
  }
  function barcode(x,y,h){
    for(let j=0;j<40;j++)rect(ink,x+j*4,y,j*7%3+1,h);
  }
  const signs=[['Control','09','CONTROL'],['Helipad','H','HELIDECK'],['Derrick','A','DRILL FLOOR'],
    ['Process','B','PROCESSING'],['Truss','M','TRUSS BRIDGE'],['Pier','01','SUPPLY PIER'],
    ['Crane','W','WEST CRANE'],['Gallery','02','PUMP ROOM'],['Manifold','E','MANIFOLD']];
  signs.forEach(([id,code,label],i)=>chart(id,i%3*512,128*Math.floor(i/3),512,128,()=>{
    rect(white,0,0,512,128);rect(ink,7,7,498,114);
    rect(code==='A'||code==='B'?red:blue,9,9,106,110);
    text(code,62,98,91,white,96,'center');text(label,130,83,53,white,352);
    rect(gold,130,100,350,5);
  }));
  chart('hazard',1536,0,256,256,()=>{
    rect(gold,0,0,256,256);
    c.beginPath();c.moveTo(128,21);c.lineTo(19,225);c.lineTo(237,225);c.closePath();c.strokeStyle=ink;c.lineWidth=11;c.stroke();
    c.fillStyle=ink;c.beginPath();
    for(const [x,y] of [[122,73],[157,73],[129,119],[164,111],[112,196],[123,141],[98,150]])c.lineTo(x,y);
    c.fill();
  });
  chart('rating',0,384,512,168,()=>{
    rect(white,0,0,512,168);rect(red,9,9,494,37);
    text('DANGER    /    HIGH PRESSURE',18,38,30,white,475);
    text('R09   HP-27',14,107,50,ink,288);barcode(330,68,46);
    text('INSPECT BEFORE OPERATION    •    160 BAR',16,149,24,ink,470);
  });
  chart('swl',512,384,512,128,()=>{
    rect(gold,0,0,512,128);text('SWL    20 t',256,102,106,ink,460,'center');
  });
  chart('derrick',1024,384,1024,256,()=>{
    rect(white,0,0,1024,256);rect(red,15,15,64,226);
    text('RIG  09',539,218,245,ink,855,'center');
  });
  chart('cargo',0,576,768,192,()=>{
    rect(white,0,0,768,192);rect(blue,9,9,184,174);
    text('09',101,144,136,white,165,'center');
    text('NORTH SEA',220,109,105,ink,515);text('O F F S H O R E     S U P P L Y',222,160,31,blue,510);
  });
  chart('load',768,640,512,256,()=>{
    rect(white,0,0,512,256);text('N S R U    30518 4',20,83,62,ink,470);
    rect(ink,20,101,470,7);text('MAX. GR.    30 480 KG',20,151,32,ink);text('TARE           2 250 KG',20,195,31,ink,270);
    text('22G1',20,238,39,ink);barcode(327,175,54);
  });
  chart('flight',0,1024,1024,1024,()=>{
    c.translate(512,512);ring(498,13,white);ring(317,32,gold);
    rect(white,-146,-190,68,380);rect(white,78,-190,68,380);rect(white,-88,-31,175,62);
    text('09',0,460,113,white,195,'center');
  });
  for(const [i,id] of ['A','B'].entries())chart(id,1024+512*i,1024,512,512,()=>{
    c.translate(256,256);ring(225,23,red);text(id,0,121,349,red,291,'center');
  });
  for(const [i,id] of ['A','B'].entries())chart('sector'+id,1024+512*i,1536,512,512,()=>{
    rect(white,0,0,512,512);rect(red,13,13,486,486);text(id,256,364,408,white,415,'center');
    text(i?'PROCESSING':'DRILL FLOOR',256,462,55,white,430,'center');
  });
  chart('egress',1280,640,768,192,()=>{
    rect('#0e604f',0,0,768,192);text('←   MUSTER POINT',378,135,107,white,707,'center');
  });
  chart('pump',0,824,760,192,()=>{
    rect(gold,0,0,760,192);text('02',22,155,159,ink,197);
    rect(ink,210,20,7,152);text('PUMP ROOM',240,108,84,ink,478);text('KEEP HATCH CLEAR',242,160,39,ink,470);
  });
  // Fine paint loss leaves the underlying steel and its roughness exposed.
  let seed=9157;
  for(let i=0;i<30000;i++){
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    c.clearRect(rand()*2048,rand()*2048,rand()*3,rand()*2);
  }
  const map=new T.CanvasTexture(canvas);map.name='rig09-markings';map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  const material=new T.MeshStandardMaterial({name:'rig09-signage',map,alphaTest:.46,roughness:.63,vertexColors:true,
    emissiveMap:map,emissive:0xffffff,emissiveIntensity:.16});
  return {material,charts};
}

function rig09Materials(T,daylight){
  const enamel=drydockFinish(T,'enamel',2.8,1024);
  function paint(name,color,roughness=1){
    const m=enamel.clone();m.name='rig09-'+name;m.color.setHex(color);m.roughness=roughness;return m;
  }
  const basic=(name,color,extra={})=>new T.MeshStandardMaterial({name:'rig09-'+name,color,vertexColors:true,roughness:.68,...extra});
  const zinc=drydockFinish(T,'zinc',3.6,1024);
  zinc.color.setRGB(1.84,1.22,1.08);
  const sheet=zinc.map.image.data;
  for(let i=0;i<sheet.length;i+=4){
    const tarnish=Math.max(0,sheet[i]-sheet[i+2]+17)*.41;
    sheet[i]-=.64*tarnish;sheet[i+1]+=.44*tarnish;sheet[i+2]+=tarnish;
  }
  const steel=paint('steel',0xcad0cf,.67);
  steel.metalnessMap=null;steel.metalness=.67;
  const stripe=paint('stripe',0xffffff);
  const pixels=new Uint8Array(256*256*4);
  for(let y=0;y<256;y++)for(let x=0;x<256;x++){
    pixels.set((x+y)%128<64?[241,176,45,255]:[40,42,41,255],4*(x+y*256));
  }
  stripe.map=new T.DataTexture(pixels,256,256);stripe.map.colorSpace=T.SRGBColorSpace;
  stripe.map.wrapS=stripe.map.wrapT=T.RepeatWrapping;stripe.map.repeat.setScalar(1.5);
  stripe.map.generateMipmaps=true;stripe.map.minFilter=T.LinearMipmapLinearFilter;stripe.map.magFilter=T.LinearFilter;stripe.map.needsUpdate=true;
  return {plate:rig09WalkingSurface(T,false),grate:rig09WalkingSurface(T,true),deck:drydockFinish(T,'deck',1.6,1024),
    service:rig09ServiceSheet(T,daylight),signs:rig09Graphics(T),steel,zinc,stripe,iron:paint('iron',0x59636b),white:paint('white',0xe5e3d9),
    yellow:paint('yellow',0xffbd38),rust:paint('rust',0xb3513b),blue:paint('blue',0x437089),red:paint('red',0xe13c24),
    dark:paint('dark',0x343b40),orange:paint('orange',0xff7028),band:paint('kickplate',0x29343e),
    black:basic('black',0x1b2023),rubber:basic('rubber',0x25282a,{roughness:.88}),
    glass:basic('glazing',0x224355,{metalness:.28,roughness:.12,envMapIntensity:1.4}),
    glow:basic('lamp',0xfffcee,{emissive:0xffe7c1,emissiveIntensity:3.5}),
    cool:basic('task',0xc5eafa,{emissive:0x90e6ff,emissiveIntensity:2.55}),
    amber:basic('beacon',0xe85322,{emissive:0xff3908,emissiveIntensity:2.8})};
}

// Tarmac's contact field, with one channel for each deck elevation.
function rig09Contact(T,layout,k,fixtures){
  const n=1024,px=n/102.4,bytes=new Uint8Array(n*n*4).fill(255);
  function mark(x,y,z,w,d,reach,amount){
    const channel=y< -1.5?0:y>8?3:y>2?2:1;
    const x0=Math.max(0,Math.floor((x-w/2-reach)*px)),z0=Math.max(0,Math.floor((z-d/2-reach)*px));
    const x1=Math.min(n,Math.ceil((x+w/2+reach)*px)),z1=Math.min(n,Math.ceil((z+d/2+reach)*px));
    for(let j=z0;j<z1;j++)for(let i=x0;i<x1;i++){
      const dx=Math.max(0,Math.abs((i+.5)/px-x)-w/2),dz=Math.max(0,Math.abs((j+.5)/px-z)-d/2);
      const falloff=Math.max(0,1-Math.hypot(dx,dz)/reach);
      const index=4*(j*n+i)+channel;
      bytes[index]=Math.min(bytes[index],255*(1-amount*falloff*falloff));
    }
  }
  for(const {a,b,depth} of layout.walls)if(a[1]===b[1]){
    mark((a[0]+b[0])/2,a[1],(a[2]+b[2])/2,Math.abs(a[0]-b[0])+depth,Math.abs(a[2]-b[2])+depth,1.03,.46);
  }
  for(const {min:a,max:b} of layout.boxes){
    if(![-4,.5,6,10].includes(a[1]))continue;
    mark((a[0]+b[0])/2,a[1],(a[2]+b[2])/2,b[0]-a[0],b[2]-a[2],1.04,.72);
  }
  const chart=new T.DataTexture(bytes,n,n,T.RGBAFormat);chart.needsUpdate=true;
  chart.magFilter=T.LinearFilter;chart.minFilter=T.LinearMipmapLinearFilter;chart.generateMipmaps=true;
  // Low-frequency spill survives the four-light budget at the far end of
  // each aisle. Classify by the receiving floor, not the luminaire height.
  const res=512,scale=res/102.4,light=new Uint8Array(res*res*4);
  for(const {x,z,deck,radius,strength} of fixtures){
    const channel=deck< -1.5?0:deck>8?3:deck>2?2:1;
    for(let j=Math.max(0,Math.floor((z-radius)*scale));j<Math.min(res,(z+radius)*scale);j++){
      for(let i=Math.max(0,Math.floor((x-radius)*scale));i<Math.min(res,(x+radius)*scale);i++){
        const r2=(((i+.5)/scale-x)**2+((j+.5)/scale-z)**2)/(radius*radius);
        const p=4*(j*res+i)+channel;
        light[p]=Math.min(255,light[p]+255*strength*Math.max(0,1-r2)**3);
      }
    }
  }
  const spill=new T.DataTexture(light,res,res,T.RGBAFormat);spill.needsUpdate=true;
  spill.magFilter=T.LinearFilter;spill.minFilter=T.LinearFilter;
  const wear=rig09DeckWear(T);
  for(const m of [k.deck,k.grate,k.plate]){
    m.customProgramCacheKey=()=>'rig09-deck-hd';
    m.onBeforeCompile=shader=>{
      shader.uniforms.rigMask={value:chart};
      shader.uniforms.rigSpill={value:spill};
      shader.uniforms.rigWear={value:wear};
      shader.uniforms.rigNight={value:1-window.CZRig09Climate.daylight};
      shader.vertexShader='varying vec3 rigPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\nrigPoint=position;');
      shader.fragmentShader='varying vec3 rigPoint;uniform sampler2D rigMask,rigSpill,rigWear;uniform float rigNight;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        vec4 occ=texture2D(rigMask,rigPoint.xz/102.4);
        float level=rigPoint.y;
        float contact=level < -1.5 ? occ.r : (level > 8. ? occ.a : (level > 2. ? occ.b : occ.g));
        vec4 pool=texture2D(rigSpill,rigPoint.xz/102.4);
        float bounce=level < -1.5 ? pool.r : (level > 8. ? pool.a : (level > 2. ? pool.b : pool.g));
        vec3 patina=texture2D(rigWear,rigPoint.xz/12.8).rgb;
        vec3 rigVariation=texture2D(rigWear,(rigPoint.zx+level)/23.7).rgb;
        float damp=smoothstep(.47,.74,patina.r*.58+rigVariation.r*.42);
        float scaleRust=smoothstep(.5,.85,patina.g+.33*(1.-contact)+.22*rigVariation.r);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.255,.098,.037),scaleRust*.67);
        diffuseColor.rgb*=contact*(1.06-.25*damp-.31*patina.b);
      `).replace('#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        roughnessFactor=clamp(roughnessFactor+scaleRust*.22+.08*patina.b-.245*damp,.21,.95);
      `).replace('#include <emissivemap_fragment>',`
        #include <emissivemap_fragment>
        totalEmissiveRadiance+=diffuseColor.rgb*bounce*vec3(1.,.81,.56)*(.39+1.26*rigNight);
      `);
    };
  }
}

// Linear R = broad wet patches, G = exposed primer, B = drag marks.
// Seamless value noise and wrapped scratches over a 12.8 m span.
function rig09DeckWear(T){
  const n=1024,pixels=new Uint8ClampedArray(n*n*4);
  let state=77;
  const rand=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
  const noise=new Float32Array(256*256).map(rand);
  function field(x,y,size){
    const a=x*size/n,b=y*size/n,i=a|0,j=b|0,s=a-i,t=b-j;
    const sample=(x,y)=>noise[(x%size)+(y%size)*256];
    return (1-t)*((1-s)*sample(i,j)+s*sample(i+1,j))+t*((1-s)*sample(i,j+1)+s*sample(i+1,j+1));
  }
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const p=4*(j*n+i),patch=field(i,j,5),flake=field(i,j,128),grain=rand();
    pixels[p]=255*(.59*patch+.23*field(i,j,19)+.12*field(i,j,71)+.06*grain);
    pixels[p+1]=255*(.54*flake+.34*field(i,j,41)+.12*grain-.49)*2.13;
    pixels[p+3]=255;
  }
  for(let i=0;i<340;i++){
    const x=rand()*n,y=rand()*n,a=rand()*6.28,dx=Math.cos(a),dy=Math.sin(a);
    const length=8+rand()**3*130;
    for(let j=0;j<7;j++){
      const offset=rand()**2*17;
      for(let u=rand()*length*.5;u<length;u++){
        const X=Math.round(x+u*dx+offset*dy)&1023,Y=Math.round(y+u*dy-offset*dx)&1023;
        pixels[4*(X+Y*n)+2]=rand()*160;
      }
    }
  }
  const data=new T.DataTexture(new Uint8Array(pixels.buffer),n,n);
  data.name='rig09-deck-wear';data.wrapS=data.wrapT=T.RepeatWrapping;
  data.magFilter=T.LinearFilter;data.minFilter=T.LinearMipmapLinearFilter;
  data.generateMipmaps=true;data.anisotropy=4;data.needsUpdate=true;
  return data;
}

export { rig09Contact, rig09Materials };
