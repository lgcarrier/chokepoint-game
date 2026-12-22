import { drydockFinish } from '../../shared/drydock-finishes.js';
import { createMasonryFinish } from '../../shared/masonry-finishes.js';
import { createIndustrialMaterials } from '../../shared/terracotta-materials.js';
import { villageProceduralFinish } from '../../shared/village-procedural-finishes.js';
import { tarmacAirframe } from './tarmac-aircraft.js';

// A 4.8 m repeat of honed stone chips, with shallow joints and a matching
// roughness field. Dry Dock provides the adjoining pours and rolled metal.
function tarmacTerrazzo(T){
  const n=1024,color=new Uint8ClampedArray(n*n*4),orm=new Uint8ClampedArray(color.length);
  const normals=new Uint8ClampedArray(color.length);
  let seed=421;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const chips=Float32Array.from({length:n*n},()=>random()-.5);
  for(let j=0;j<58000;j++){
    const u=random()*n|0,v=random()*n|0,c=random()*1.8-1.2;
    for(let y=0;y<2;y++)for(let x=0;x<3;x++)
      if(random()<.74)chips[((v+y)&1023)*n+((u+x)&1023)]=c;
  }
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const i=n*y+x,k=i*4,dx=(x&255)-127.5,dy=(y&255)-127.5;
    const d=127.5-Math.max(Math.abs(dx),Math.abs(dy)),joint=d<1;
    const grain=chips[i],v=166+grain*43+((x>>8)*13+(y>>8)*7)%11-(joint?74:0);
    color[k]=v+3;color[k+1]=v+2;color[k+2]=v;
    orm[k]=joint?182:255;orm[k+1]=joint?191:72+grain*32+random()*16;
    normals[k]=128+grain*6+(Math.abs(dx)>126?Math.sign(dx)*38:0);
    normals[k+1]=128+grain*5+(Math.abs(dy)>126?Math.sign(dy)*38:0);
    normals[k+2]=orm[k+3]=color[k+3]=normals[k+3]=255;
  }
  function plate(data,srgb=false){
    const t=new T.DataTexture(new Uint8Array(data.buffer),n,n,T.RGBAFormat);
    if(srgb)t.colorSpace=T.SRGBColorSpace;
    t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.setScalar(1/4.8);t.anisotropy=8;
    t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;
    return t;
  }
  const packed=plate(orm);
  return new T.MeshStandardMaterial({name:'ymx-terrazzo',map:plate(color,true),normalMap:plate(normals),
    roughness:1,roughnessMap:packed,aoMap:packed,vertexColors:true});
}

// Wayfinding, apron stencils, flight information and safety decals are
// authored once. Front and back of a portal have different destinations.
function tarmacGraphics(T,gates){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=2048;
  const c=canvas.getContext('2d'),charts={};
  const navy='#102438',white='#f5f9fc',gold='#ffca38',red='#be392d',aqua='#74dbef';
  const rect=(color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
  const text=(s,x,y,h,color=white,max=900,weight=700)=>{
    c.fillStyle=color;c.font=weight+' '+h+'px Arial, sans-serif';c.fillText(s,x,y,max);
  };
  function chart(id,x,y,w,h,draw){
    c.save();c.translate(x,y);c.beginPath();c.rect(0,0,w,h);c.clip();draw(w,h);c.restore();
    const l=(x+2)/2048,r=(x+w-2)/2048,t=1-(y+2)/2048,b=1-(y+h-2)/2048;
    charts[id]=[[l,b],[r,b],[r,t],[l,t]];
  }
  const english={'Aire B':'Apron B','Fret B':'Cargo B','Passerelle':'Skybridge','Sûreté':'Security',
    'Portes A':'Gates A','Tri • B':'Sorting B','Départs':'Departures','Bagages':'Baggage','Sortie':'Exit'};
  const labels=[...new Set(gates.flatMap(g=>[g.label,g.back]))];
  labels.forEach((name,i)=>chart(name,(i%3)*512,Math.floor(i/3)*128,512,128,()=>{
    rect(navy,0,0,512,128);rect(gold,10,10,104,108);
    text('↑',34,97,95,navy,70);text(name,137,65,57,white,358);text(english[name],140,107,33,gold,350,500);
  }));
  for(const [j,id] of ['A','B'].entries())chart(id,1536,512*j,512,512,()=>{
    c.strokeStyle=red;c.lineWidth=17;c.beginPath();c.arc(256,256,229,0,Math.PI*2);c.stroke();
    text(id,122,381,355,red,287,900);
  });
  chart('flights',0,400,1024,600,()=>{
    rect(navy,0,0,1024,600);rect(gold,8,8,1008,90);
    text('Départs  /  Departures',33,72,56,navy);text('YMX',845,72,58,navy);
    const destinations=['Québec','Moncton','Reykjavík','Toronto','Paris','Vancouver','Bruxelles','Halifax','Calgary'];
    destinations.forEach((name,i)=>{
      const y=148+i*51;
      rect(i%2?'#1c3950':'#132c43',8,y-39,1008,47);
      text('0'+(6+(i>>2))+' h '+['00','15','35','50'][i%4],27,y,32,gold);
      text('NA '+(106+31*i),192,y,32);text(name,355,y,34);
      text('A'+(12+i%4),653,y,34,aqua);text(i<2?'EMBARQUEMENT':i===3?'RETARDÉ':'À L’HEURE',759,y,26,i===3?'#ff8652':i<2?gold:'#90ecc0');
    });
  });
  for(let i=0;i<4;i++)chart('gate'+i,1024,400+i*150,512,150,()=>{
    rect('#124d7d',0,0,512,150);rect(gold,0,0,204,150);
    text('A'+(12+i),13,115,106,navy,176,900);
    text('PORTE',229,60,49);text('GATE',231,121,52,aqua);
  });
  chart('welcome',0,1024,1536,256,()=>{
    rect(navy,0,0,1536,256);rect(gold,10,10,406,236);
    text('YMX',34,191,177,navy,355,900);
    text('MONTRÉAL  •  MIRABEL',466,122,89,white,1030);
    text('A É R O P O R T   I N T E R N A T I O N A L',472,203,46,aqua,1015,500);
  });
  chart('sort',0,1280,1024,256,()=>{
    rect('#f3ac22',0,0,1024,256);text('02',32,207,205,navy);
    rect(navy,305,23,6,210);text('TRI DES BAGAGES',348,114,74,navy,641);text('BAGGAGE HANDLING',350,199,56,navy,625);
  });
  chart('cargo',1024,1280,1024,256,()=>{
    rect('#155380',0,0,1024,256);text('B',54,214,238,gold);
    text('FRET  /  CARGO',286,129,92);text('Z O N E   R É S E R V É E',293,205,46,white);
  });
  chart('runway',0,1540,768,256,()=>{
    rect('#202d38',0,0,768,256);rect('#cd351c',254,10,504,236);
    text('C',48,205,202,gold);text('06 – 24',279,200,160,white,451);
  });

  for(let i=0;i<2;i++)chart('belt'+i,1536,1024+128*i,512,128,()=>{
    rect(gold,0,0,512,128);text(i?'03':'01',11,103,105,navy);
    text('CONVOYEUR',176,60,47,navy,308);text('BAGGAGE BELT',177,106,35,navy,306);
  });
  chart('west',768,1540,768,256,()=>{
    rect(navy,0,0,768,256);rect(gold,14,14,221,228);text('←',22,188,197,navy);
    text('Portes A',274,127,103);text('Gates A',278,218,74,gold);
  });
  chart('notice',1536,1540,512,504,()=>{
    rect('#faf5e9',0,0,512,504);rect('#bd371f',12,12,488,132);
    text('ACCÈS LIMITÉ',25,102,68,white,461);text('RESTRICTED AREA',27,219,54,navy,452);
    text('LAISSEZ-PASSER',28,328,51,navy,444);text('OBLIGATOIRE',28,399,57,navy);
    rect('#bd371f',20,439,466,43);
  });
  chart('brand',0,1808,1536,240,()=>{
    rect('#f6faf9',0,0,1536,240);text('NORD',38,197,191,'#133357',596,900);text('AIR',635,197,191,'#137fbe',313,900);
    text('FRET',1036,117,110,navy);text('C A R G O',1045,196,68,navy);
  });
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  const material=new T.MeshStandardMaterial({name:'ymx-signs',map,roughness:.46,alphaTest:.45,vertexColors:true,
    emissiveMap:map,emissive:0xffffff,emissiveIntensity:.32});
  return {charts,material};
}

function tarmacMaterials(T,layout){
  const paint=(name,color,extra={})=>new T.MeshStandardMaterial({name:'ymx-'+name,color,roughness:.66,vertexColors:true,...extra});
  const concrete=drydockFinish(T,'concrete',8,1024);
  concrete.color.setRGB(1.01,1.05,1.15);
  const panel=drydockFinish(T,'enamel',3,1024);panel.color.setHex(0xe3e7e8);
  // The public terminal uses maintained enamel. Keep the Dry Dock grain and
  // reflection breakup with a much fainter oxide tint than the port sheets.
  const paintBytes=panel.map.image.data;
  for(let i=0;i<paintBytes.length;i+=4){
    const tone=paintBytes[i];
    paintBytes[i+1]=tone*.85+paintBytes[i+1]*.15;
    paintBytes[i+2]=tone*.9+paintBytes[i+2]*.1;
  }
  const deck=drydockFinish(T,'deck',1.4,1024);deck.metalness=.6;
  const zinc=drydockFinish(T,'zinc',2.8,512);
  const asphalt=createMasonryFinish(T,'packed-earth',true);
  asphalt.onBeforeCompile=()=>{};asphalt.customProgramCacheKey=()=>'tarmac-road';
  asphalt.color.setRGB(.17,.205,.24);asphalt.name='ymx-asphalt';
  const metal=paint('alloy',0xb9c4ca,{metalness:.58,roughness:.31});
  const brass=paint('champagne',0xd39550,{metalness:.55,roughness:.34});
  const teal=paint('teal',0x147882,{metalness:.17,roughness:.42});
  const vermilion=paint('orange',0xed5f27,{roughness:.49});
  const glazing=paint('curtain-glass',0x367789,{metalness:.32,roughness:.115,transparent:true,opacity:.31,
    depthWrite:false,side:T.DoubleSide,forceSinglePass:true});
  const mesh=createIndustrialMaterials(T,false).get('','{fence');mesh.transparent=false;mesh.depthWrite=true;
  mesh.map.repeat.setScalar(1.2);mesh.map.rotation=Math.PI/4;mesh.color.setHex(0xb9c3ca);
  const glow=paint('linear-led',0xfbf6df,{emissive:0xffeed7,emissiveIntensity:3});
  const strip=paint('blue-led',0x83edff,{emissive:0x52ccff,emissiveIntensity:1.75});
  const timber=villageProceduralFinish('oldWood',[512,1024]);
  const grain=new T.CanvasTexture(timber.canvas);grain.colorSpace=T.SRGBColorSpace;
  grain.wrapS=grain.wrapT=T.RepeatWrapping;grain.repeat.set(.55,.25);grain.anisotropy=8;
  const wood=paint('oak',0xffbd7b,{map:grain,roughness:.46});
  return {brass,teal,vermilion,concrete,panel,deck,zinc,asphalt,metal,glazing,mesh,glow,strip,wood,tile:tarmacTerrazzo(T),
    dark:paint('frames',0x283a49,{metalness:.39}),band:paint('kickplate',0x243141,{metalness:.42,roughness:.41}),
    white:paint('stripe',0xe8e9e3),gold:paint('safety',0xf2b418),red:paint('line',0xb03828),navy:paint('fascia',0x124b72),
    signs:tarmacGraphics(T,layout.gates)};
}

// Skylight blocked close to a wall or under an assembly. Separate channels
// for the three walking levels prevent the jetway casting through the tunnel.
// The chart modulates the actual floor shaders, including in storm conditions.
function tarmacContactChart(T,layout,k){
  const n=1024,px=n/102.4,bytes=new Uint8Array(n*n*4).fill(255);
  function mark(x,y,z,w,d,reach,amount){
    const channel=y< -1.5?0:y>2?2:1;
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
  for(const {kind,position:[x,y,z],size:[w,,d]} of layout.props){
    if(kind==='scanner')continue;
    const light=kind==='seats'||kind==='belt';
    mark(x,y,z,w*.91,d*.91,light?.67:.94,light?.58:.69);
    if(kind==='tug')mark(x,y,z,3,1.34,.78,.86);
    if(kind==='tug'||kind==='van'||kind==='uld')for(const s of [-1,1])for(const t of [-1,1])
      mark(x+s*w*.33,y,z+t*d*.4,.38,.25,.44,.84);
  }
  mark(79,0,18.5,22,3.4,3.25,.64);
  mark(75,0,23.6,3,5.6,.88,.72);
  for(const [x,,z,r] of tarmacAirframe().gear)mark(x,0,z,r*1.8,r*1.8,.81,.89);
  // The unused fourth channel carries local spill, independent of the
  // walls' three height layers. Separate the concourses from the lower bays.
  const spill=[[20.8,26.5,4.2],[20.8,36,4.2],[18.5,68,4.3],[18.5,76.3,4.1]];
  for(const f of layout.floors)if(f.ya===-3.5&&f.yb===f.ya){
    const w=f.x1-f.x0,d=f.z1-f.z0,nx=Math.max(1,Math.round(w/4.4)),nz=Math.max(1,Math.round(d/5.6));
    for(let x=0;x<nx;x++)for(let z=0;z<nz;z++)spill.push([f.x0+w*(x+.5)/nx,f.z0+d*(z+.5)/nz,3.2]);
  }
  for(const [cx,cz,r] of spill){
    for(let j=Math.floor((cz-r)*px);j<(cz+r)*px;j++)for(let i=Math.floor((cx-r)*px);i<(cx+r)*px;i++){
      const d=Math.hypot((i+.5)/px-cx,(j+.5)/px-cz)/r;
      const a=4*(j*n+i)+3;
      if(d<1)bytes[a]=Math.min(bytes[a],Math.round(255*d*d*(2-d*d)));
    }
  }
  const tex=new T.DataTexture(bytes,n,n,T.RGBAFormat);tex.needsUpdate=true;
  tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=true;
  const name='ymx-contact',wear=tarmacTraffic(T);
  for(const m of [k.tile,k.asphalt,k.concrete,k.deck]){
    const tile=m===k.tile,paved=m===k.asphalt||m===k.concrete;
    m.customProgramCacheKey=()=>tile?name+'-pendants':paved?name+'-traffic':name;
    m.onBeforeCompile=shader=>{
      shader.uniforms.ymxOcclusion={value:tex};
      if(paved){
        shader.uniforms.ymxWear={value:wear};
        shader.fragmentShader='uniform sampler2D ymxWear;\n'+shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
          #include <roughnessmap_fragment>
          vec3 wp=ymxPoint.xyz;
          vec2 addr=vec2(-1.);
          if(ymxPoint.w>.99){
            if(abs(wp.y)<.002 && wp.z>=12. && wp.z<42. && wp.x>=64. && wp.x<96.)
              addr=wp.xz-vec2(64.,12.);
            if(abs(wp.y)<.002 && wp.z>=82. && wp.z<96. && wp.x>=21. && wp.x<64.)
              addr=vec2(32.+(wp.x-21.)*32./43.,wp.z-82.);
            if(abs(wp.y+3.5)<.002 && wp.z>=61. && wp.z<74. && wp.x>=38. && wp.x<91.)
              addr=vec2(32.+(wp.x-38.)*32./53.,wp.z-45.);
          }
          float rubber=(1.-texture2D(ymxWear,addr/vec2(64.,32.)).r)*step(0.,addr.y);
          diffuseColor.rgb*=1.-rubber*.89;
          roughnessFactor=mix(roughnessFactor,.36,rubber);
        `);
      }
      shader.vertexShader='varying vec4 ymxPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\n ymxPoint=vec4(position,normal.y);');
      shader.fragmentShader='varying vec4 ymxPoint;uniform sampler2D ymxOcclusion;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        vec4 contact=texture2D(ymxOcclusion,ymxPoint.xz/102.4);
        ${tile?'totalEmissiveRadiance+=vec3(.103,.063,.028)*(1.-contact.a)*step(ymxPoint.x,34.);':''}
        ${paved?'totalEmissiveRadiance+=vec3(.034,.032,.028)*(1.-contact.a)*step(ymxPoint.y,-3.49)*step(.99,ymxPoint.w);':''}
        float shadowLevel=ymxPoint.y < -1.5 ? contact.r : (ymxPoint.y > 2. ? contact.b : contact.g);
        diffuseColor.rgb*=mix(1.,shadowLevel,step(.99,ymxPoint.w));
      `);
    };
  }
}

// Rubber from turning tyres polishes the porous apron. This auxiliary mask
// packs the apron, curb and lower cart lane into a single 32 px/m chart.
function tarmacTraffic(T){
  const canvas=document.createElement('canvas');canvas.width=2048;canvas.height=1024;
  const c=canvas.getContext('2d');
  c.fillStyle='white';c.fillRect(0,0,2048,1024);
  let state=0x5ead;
  const rng=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
  function tracks(paths){
    c.strokeStyle='#101727';c.lineCap='round';
    for(const [x,z,a,b,u,v,X,Z,width] of paths)for(let j=0;j<4;j++){
      c.save();c.translate(rng()*.36-.18,rng()*.46-.23);

      for(const s of [-1,1])for(let k=0;k<4;k++){
        const d=s*width+.058*(k-1.5);
        const normal=(x,z)=>[-z*d/Math.hypot(x,z),x*d/Math.hypot(x,z)];
        const [du,dv]=normal(a-x,b-z),[du2,dv2]=normal(X-u,Z-v);
        c.globalAlpha=.043+rng()*.073;c.lineWidth=.054+rng()*.012;
        c.beginPath();c.moveTo(x+du,z+dv);
        c.bezierCurveTo(a+du,b+dv,u+du2,v+dv2,X+du2,Z+dv2);c.stroke();
      }
      c.restore();
    }
  }
  function scuff(x,z,r){
    c.save();c.translate(x,z);c.rotate(rng()*Math.PI);
    for(let j=0;j<31;j++){
      const t=r*(.05+.44*rng());
      c.fillStyle=j<12?'#171a2642':'#3129193a';
      c.beginPath();c.ellipse(r*(rng()-.5)*2,r*(rng()-.5),t,t*(.2+rng()*.48),rng(),0,Math.PI*2);c.fill();
    }
    c.restore();
  }
  function section(x,z,w,h,u,v,paths,marks){
    const sx=w>32?32/w:1;
    c.save();c.scale(32,32);c.translate(u,v);c.scale(sx,1);c.translate(-x,-z);
    c.beginPath();c.rect(x,z,w,h);c.clip();
    for(const [a,b,r] of marks)scuff(a,b,r);
    tracks(paths);
    c.globalAlpha=1;
    for(let j=0;j<w*h*6;j++){
      const a=x+rng()*w,b=z+rng()*h;
      c.fillStyle=j%3?'#ffffff62':'#201c2727';c.fillRect(a,b,.013+rng()*.143,.01+rng()*.053);
    }
    for(let j=0;j<w*h/38;j++){
      c.lineWidth=.018+rng()*.024;c.strokeStyle='#26242c56';
      let a=x+Math.floor(rng()*w/4)*4,b=z+rng()*h;
      const angle=rng()*Math.PI*2;
      c.beginPath();c.moveTo(a,b);
      for(let i=0;i<21;i++){
        a+=.066*Math.cos(angle)+.144*(rng()-.5);b+=.066*Math.sin(angle)+.144*(rng()-.5);c.lineTo(a,b);
      }
      c.stroke();
    }
    c.restore();
  }
  section(64,12,32,30,0,0,[
    [64,30,75,30,72,38,83,38,.76],[80,42,79,34,81,28,94,28,.74],[69,25,64,25,66,36,73,36,.71],
    [88,37,92,37,98,31,92,22,.69],[82,18,89,18,92,18,96,18,1.65],[82,18,90,18,91,18,96,18,1.97],
    [70,18.5,73,18.5,79,18.5,86,18.5,.18],[84,38,88,38,92,33,92,26,.74]
  ],[[68.77,25,.93],[81.3,20.3,1.12],[79.1,24.28,1.23],[70.4,18.51,.63],[89.9,36.87,.88],
    [75,26.71,.52],[85.4,29,1.29],[79.44,39,.8],[91,33,.36]]);
  section(21,82,43,14,32,0,[
    [20,89,28,89,28,87.6,34,87.6,.935],[34,87.6,43,87.6,48,90,65,90,.93],
    [46,90,49,90,51,87.6,56,87.6,.91],[21,93.45,33,93,51,93.5,64,93.5,.9]
  ],[[32.2,87.6,.77],[52.7,87.65,1.07],[24,90,.76],[46.8,93.2,.55]]);
  section(38,61,53,13,32,16,[
    [49.5,74,49.5,64,54,65,64,65,.61],[64,65,73,65,81,67,81,61,.63],
    [42,61,42,69,45,72,54,72,.5]
  ],[[59,64.3,.73],[49.5,68,.77],[70.12,65.4,1.2]]);
  const map=new T.CanvasTexture(canvas);map.flipY=false;map.anisotropy=4;
  map.name='ymx-rubber-wear';return map;
}

export { tarmacContactChart, tarmacMaterials };
