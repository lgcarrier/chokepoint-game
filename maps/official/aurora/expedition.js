import {skybridgeExterior,freightDetails,portalDetails} from './cladding.js';
import {harborProps} from '../../../engine/world.js';
import {antenna} from './antenna.js';
import {carrier} from './track-carrier.js';

// The field fleet, flight deck and cold-chain paperwork share one atlas.
// The two peaks and latitude repeat the station seal on the cryo consoles.
function markings(T,{face}){
  const sheet=document.createElement('canvas');sheet.width=2048;sheet.height=1024;
  const ctx=sheet.getContext('2d'),cells={};
  const ink='#102736',blue='#117696',white='#edfcff',yellow='#ffc04f',red='#cd4227';
  const rect=(col,x,y,w,h)=>{ctx.fillStyle=col;ctx.fillRect(x,y,w,h);};
  function cell(id,x,y,w,h,paint){
    ctx.save();ctx.translate(x,y);ctx.beginPath();ctx.rect(0,0,w,h);ctx.clip();
    paint(w,h);
    ctx.restore();
    const l=(x+3)/2048,r=(x+w-3)/2048,t=1-(y+3)/1024,b=1-(y+h-3)/1024;
    cells[id]=[[l,b],[r,b],[r,t],[l,t]];
  }
  function text(col,str,x,y,size,w){
    ctx.font='900 '+size+'px Arial, sans-serif';ctx.fillStyle=col;ctx.fillText(str,x,y,w);
  }
  function peaks(){
    rect(blue,9,9,246,238);
    const poly=(col,p)=>{ctx.beginPath();for(const [x,y] of p)ctx.lineTo(x,y);ctx.fillStyle=col;ctx.fill();};
    poly(white,[[27,191],[124,57],[150,97],[175,65],[239,191]]);
    poly(blue,[[66,191],[123,118],[137,144],[153,130],[186,191]]);
  }
  cell('radio',0,0,1024,256,()=>{
    rect(white,0,0,1024,256);peaks();
    text(ink,'AURORA',285,151,145,708);rect(blue,293,166,694,6);
    text(blue,'78°17′ N     /     POLAR RESEARCH     /     COMMS',295,218,33,692);
  });
  for(const [j,id] of ['west','east'].entries())cell(id,0,256+j*256,816,256,()=>{
    rect(white,0,0,816,256);peaks();text(ink,'AURORA',272,93,91,542);
    rect(ink,276,109,515,6);text(ink,'FIELD UNIT',279,202,69,242);
    text(j?blue:red,j?'E–12':'E–07',542,211,110,239);
  });
  cell('crate',0,768,512,256,()=>{
    rect(white,0,0,512,256);rect(red,9,9,494,66);text(white,'COLD CHAIN',28,62,54,435);
    text(ink,'AUR  /  78N',22,146,67,381);text(ink,'↑↑',411,152,93,82);
    for(let j=0;j<87;j++)rect(ink,24+j*5.34,169,1+j*11%4,55);
  });
  cell('stripe',512,768,512,96,()=>{
    rect(yellow,0,0,512,96);
    for(let x=-96;x<512;x+=96){
      ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x+48,0);ctx.lineTo(x+144,96);
      ctx.lineTo(x+96,96);ctx.fillStyle=ink;ctx.fill();
    }
  });
  cell('bay',512,864,512,160,()=>{
    rect(ink,0,0,512,160);rect(yellow,8,8,496,144);
    text(ink,'H     04',19,117,125,469);
    rect(ink,185,11,7,139);
  });
  cell('pad',1024,0,1024,1024,()=>{
    ctx.translate(512,512);
    for(const [r,w,col] of [[490,13,white],[345,25,yellow]]){
      ctx.beginPath();ctx.arc(0,0,r,0,2*Math.PI);ctx.strokeStyle=col;ctx.lineWidth=w;ctx.stroke();
    }
    for(let i=0;i<24;i++){
      ctx.rotate(Math.PI/12);rect(i%6?white:yellow,-6,-486,12,i%6?25:66);
    }
    for(const s of [-1,1])rect(white,s*122-38,-192,76,384);
    rect(white,-104,-34,208,68);text(white,'04',-56,447,88,110);
    for(let j=0;j<13000;j++){
      const r=495*Math.sqrt(j/13000),a=2.39996*j;
      ctx.clearRect(Math.sin(a)*r,Math.cos(a)*r,1+j%4,1+j%3);
    }
  });
  const map=new T.CanvasTexture(sheet);map.name='aurora-expedition';map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  const mat=new T.MeshStandardMaterial({name:'aurora-field-plates',map,alphaTest:.48,roughness:.64,
    emissiveMap:map,emissive:0xffffff,emissiveIntensity:.23});
  return (id,points,n)=>face(mat,points,n,1,cells[id]);
}

// Each atmospheric halo and its diffuse footprint are drawn in two batches
// for the whole road. Clip the latter at lane edges and changes of grade.
function lighting(T,layout,root){
  const night=1-window.CZAuroraClimate.daylight;
  const positions=[],tones=[],points=[],uv=[],colors=[];
  const c=new T.Color();
  function light(x,y,z,color,power,halo=1){
    if(power)layout.lamps.push([x,y,z,color,power]);
    c.setHex(color).multiplyScalar(halo*(.13+.87*night));
    positions.push(x,y,z);tones.push(c.r,c.g,c.b);
  }
  function pool(x,z,r,color,strength,x0,z0,x1,z1,height=()=>0){
    const a=Math.max(x-r,x0),b=Math.max(z-r,z0),u=Math.min(x+r,x1),v=Math.min(z+r,z1);
    if(a>=u||b>=v)return;
    c.setHex(color).multiplyScalar(strength*(.04+.96*night));
    for(const [px,pz] of [[a,b],[a,v],[u,v],[a,b],[u,v],[u,b]]){
      points.push(px,height(pz,px)+.026,pz);
      uv.push(.5+(px-x)/(2*r),.5+(pz-z)/(2*r));
      colors.push(c.r,c.g,c.b);
    }
  }
  // Shallow local spill on each facade, visible beyond the range of the
  // nearest four lights. Quads stay inside their own insulated bay.
  function wash({center:[x,y,z],normal:[a,,b],width,lab}){
    c.setHex(lab?0x7ed6ff:0xffbe6a).multiplyScalar(.035+.119*night);
    for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]){
      points.push(x+u*width*b,y+.88*v,z-u*width*a);
      uv.push(.5+u*.5,.5+v*.5);
      colors.push(c.r,c.g,c.b);
    }
  }
  for(const light of layout.sconceSpill??[])wash(light);
  function build(){
    for(const ground of [false,true]){
      const canvas=document.createElement('canvas');canvas.width=canvas.height=128;
      const ctx=canvas.getContext('2d'),g=ctx.createRadialGradient(64,64,0,64,64,64);
      for(const [r,v] of ground?[[0,.86],[.22,.68],[.52,.28],[.8,.06],[1,0]]:[[0,1],[.09,.68],[.2,.32],[.49,.08],[1,0]])
        g.addColorStop(r,'rgba(255,255,255,'+v+')');
      ctx.fillStyle=g;ctx.fillRect(0,0,128,128);
      const geo=new T.BufferGeometry(),attr=(name,a,n)=>geo.setAttribute(name,new T.Float32BufferAttribute(a,n));
      attr('position',ground?points:positions,3);attr('color',ground?colors:tones,3);
      if(ground)attr('uv',uv,2);
      const options={map:new T.CanvasTexture(canvas),transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexColors:true};
      const obj=ground?new T.Mesh(geo,new T.MeshBasicMaterial(options)):new T.Points(geo,new T.PointsMaterial({...options,size:3.35}));
      obj.name=ground?'aurora-road-spill':'aurora-exterior-glow';root.add(obj);
    }
  }
  return {light,pool,build};
}

function radioBase(prop,m,k,print,{light,pool},canopies) {
  const {x,y,z,w,h,d}=prop,{box,beam,lathe}=m;
  const {rubber,steel,white,dark,orange,snow,glow,amber,glass}=k;
  const top=y+h,front=z+d/2;
  const at=(u,b,f)=>[x+u,y+b,front+f];
  const block=(mat,u,b,f,W,H,D,shade=1)=>box(mat,...at(u-W/2,b,f-D/2),...at(u+W/2,b+H,f+D/2),{shade});
  const plate=(id,u,v,f,W,H)=>print(id,[at(u-W/2,v,f),at(u+W/2,v,f),at(u+W/2,v+H,f),at(u-W/2,v+H,f)],[0,0,1]);
  block(steel,0,0,-d/2,w,h,d);
  block(dark,0,0,-d/2,w+.068,.35,d+.068);
  block(white,0,h-.3,-d/2,w+.19,.22,d+.18);
  block(snow,0,h-.08,-d/2,w+.23,.146,d+.21);
  block(rubber,0,.35,.03,3.8,2.47,.085);
  for(const s of [-1,1]){
    // A closed, dogged split shutter under a projecting snow hood.
    block(dark,s*.943,0,.094,1.85,2.61,.072);
    block(steel,s*.943,.117,.139,1.72,2.39,.026);
    block(orange,s*.943,.425,.155,1.72,.088,.018);
    block(white,s*.943,1.427,.157,1.168,.497,.057);
    block(glass,s*.943,1.482,.192,1.043,.394,.022);
    block(dark,s*.235,1.079,.166,.244,.103,.068);
    block(white,s*1.958,.35,.084,.174,2.47,.23);
    for(const dx of [2.168,3.594,4.882])block(dark,s*dx,.35,.059,.109,3.36,.144);
    for(let j=0;j<17;j++)block(dark,s*2.884,.693+.067*j,.053,1.035,.044,.089);
    block(dark,s*4.233,1.383,.077,1.026,1.45,.172);
    block(white,s*4.233,1.418,.173,.939,1.363,.054);
    for(const u of [4.059,4.375])block(steel,s*u,.35,.076,.087,1.039,.112);
    plate('bay',s*4.233,2.258,.205,.822,.257);
    plate('stripe',s*4.233,1.582,.205,.82,.155);
    block(dark,s*3.378,2.642,.168,.682,.215,.376);
    block(glow,s*3.378,2.652,.365,.576,.15,.048);
    light(...at(s*3.378,2.717,.422),0xffe7c5,.4,.48);
    pool(x+s*3.378,front+.782,3.75,0xffdc97,.37,x-7,front,x+7,front+6,()=>y);
    // Guyed mast and the C-band antenna are bracketed to the bunker, clear
    // of the landing circle on its reinforced cantilever.
    block(dark,s*4.825,3.458,-2.096,3.845,.32,3.196);
    block(snow,s*4.825,3.776,-2.096,3.868,.087,3.218);
    canopies.push([[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>at(s*4.825+u*1.934,3.863,-2.096+v*1.609)));
    for(const f of [-3.41,-.75])beam(steel,at(s*4.928,1.277,f),at(s*6.619,3.51,f),.092);
  }
  // Cable glands, latches and the two status panels of the comms lock.
  for(const s of [-1,1]){
    for(const h of [.89,2.13]){
      block(steel,s*1.698,h,.166,.374,.093,.062);
      block(k.hull,s*1.84,h-.065,.192,.068,.224,.054);
    }
    for(const b of [1.561,1.688,1.815])block(k.hull,s*.94,b,.21,1.052,.009,.012);
    block(dark,s*.269,.867,.19,.27,.367,.066);
    block(white,s*.269,1.163,.232,.167,.026,.019);
    beam(orange,at(s*.269,.921,.254),at(s*.269,1.122,.254),.027,.027,8);
    for(const v of [.58,.85,1.12])block(k.hull,s*4.23,v,.12,.512,.064,.086);
    for(const v of [1.91,2.02,2.13]){
      block(steel,s*4.23,v,.208,.799,.059,.022);
      block(v===1.91?amber:glow,s*4.52,v+.01,.231,.129,.037,.028);
    }
    block(white,s*2.89,1.93,.088,1.22,.082,.192,1,snow);
    for(const v of [.48,2.31])block(orange,s*2.88,v,.108,.521,.055,.034);
    block(k.hull,s*2.13,2.209,.125,.127,.282,.152);
  }
  block(dark,0,2.731,.075,3.503,.882,.138);
  plate('radio',0,2.765,.15,3.23,.808);
  block(dark,0,3.608,.258,4.647,.097,.799);
  block(glow,0,3.577,.574,3.09,.043,.116);
  const cy=top+.526,cz=z-1.3;
  lathe(dark,x,top+.043,cz,[[0,3.56],[.26,4.29],[.379,4.3]],48);
  lathe(steel,x,cy-.119,cz,[[0,4.31],[.119,4.31]],48);
  canopies.push(Array.from({length:48},(_,i)=>[x+4.31*Math.cos(i*Math.PI/24),cy,cz+4.31*Math.sin(i*Math.PI/24)]));
  const quad=(a,b)=>[x+a,cy+.011,cz+b];
  print('pad',[quad(-4.244,4.244),quad(4.244,4.244),quad(4.244,-4.244),quad(-4.244,-4.244)],[0,1,0]);
  for(let i=0;i<16;i++){
    const ang=i*Math.PI/8,px=x+4.222*Math.cos(ang),pz=cz+4.222*Math.sin(ang);
    lathe(dark,px,cy,pz,[[0,.081],[.076,.065]],8);
    lathe(glow,px,cy+.075,pz,[[0,.055],[.038,.046]],8);
  }
  const base=top-.155;
  antenna(k,m,x-5.74,base,z);
  for(const [px,pz,H] of [[x+5.72,z,8.266],[x-6.403,z-1.252,6.853]]){
    const node=(i,t)=>[px+.445*(1-.78*t)*Math.cos(i*Math.PI*2/3),base+H*t,pz+.445*(1-.78*t)*Math.sin(i*Math.PI*2/3)];
    for(let i=0;i<3;i++){
      beam(steel,node(i,0),node(i,1),.045);
      for(let j=0;j<9;j++){
        beam(j>5?orange:dark,node(i,j/9),node(i+1,(j+1)/9),.024);
        beam(dark,node(i,j/9),node(i+1,j/9),.021);
      }
      beam(steel,node(i,.71),node(i,.93),.076);
    }
    lathe(steel,px,base+H-.1,pz,[[0,.054],[1.075,.03]],8);
    lathe(amber,px,base+H+.976,pz,[[0,.067],[.142,.057]],8);
    light(px,base+H+1.142,pz,0xff4a14,0,.65);
  }
}

// The same closed, corrugated 20 ft boxes as Béton and the plank
// joinery from Spillway. Only the visible upper lids carry wind-scoured snow.
function cargoBay(G,layout,mesh,k,print){
  const T=G.THREE,assets=new Map(),finishes=new Map(),port=harborProps(G);
  // Preserve the donor shader's wetness, normals and tint and add diffuse
  // bounce for the aisle-facing panels between the four nearest fixtures.
  function snowBounce(obj){
    const src=obj.material;
    if(!src?.userData?.sl||src.transparent)return;
    if(!finishes.has(src)){
      const mat=src.clone();
      mat.defines={...src.defines};mat.userData.sl=src.userData.sl;
      mat.customProgramCacheKey=()=>src.customProgramCacheKey()+'|aurora-cargo';
      mat.onBeforeCompile=(shader,renderer)=>{
        src.onBeforeCompile(shader,renderer);
        shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',`
          #include <emissivemap_fragment>
          float cargoBounce=0.30+0.37*max(0.0,dot(normal,normalize(mat3(viewMatrix)*vec3(-.5,.7,.3))));
          totalEmissiveRadiance+=diffuseColor.rgb*cargoBounce;
        `);
      };
      finishes.set(src,mat);
    }
    obj.material=finishes.get(src);
  }
  function place(id,color,{x,y,z,w,h,d},turn=false) {
    const key=id+color;
    if(!assets.has(key)){
      // Select the drum variation with a front-facing fuel hazard decal.
      const group=port.build(id,{color,seed:id==='barrel'?282:314,wear:.52});
      group.traverse(snowBounce);
      const box=new T.Box3().setFromObject(group);
      assets.set(key,{group,size:box.getSize(new T.Vector3()),center:box.getCenter(new T.Vector3()),base:box.min.y});
    }
    const {group,size,center,base}=assets.get(key);
    group.scale.set((turn?d:w)/size.x,h/size.y,(turn?w:d)/size.z);
    group.rotation.y=turn?Math.PI/2:0;
    const dx=center.x*group.scale.x,dz=center.z*group.scale.z;
    group.position.set(x-(turn?dz:dx),y-base*group.scale.y,z+(turn?dx:-dz));
    mesh.model(group);
  }
  for(const p of layout.props){
    const {kind,x,y,z,w,h,d}=p;
    if(kind==='drum'){
      place('barrel',x===5||x===10||z===64?'grey':'red',p);
      continue;
    }
    if(kind==='generator'){
      place('generator','yellow',p);
      continue;
    }
    if(kind==='crate'){
      place('crate_wood','brown',p);
      for(const s of [-1,1]){
        const at=(u,v)=>[x+u*s,y+v,z+s*(d/2+.011)];
        const l=w*.094,r=l+.389;
        print('crate',[at(l,h*.296),at(r,h*.296),at(r,h*.296+.194),at(l,h*.296+.194)],[0,0,s]);
      }
    }else if(kind==='container'){
      place('container20',z<55||z===69?'red':'blue',p,w<d);
      freightDetails(p,k,mesh);
      // Reflective tape on the two low rails picks out the long axis.
      for(const s of [-1,1])for(const end of [-1,1]){
        const at=(u,v)=>w<d?[x+s*(w/2+.003),y+v,z+end*2.49-s*u]
          :[x+end*2.49+s*u,y+v,z+s*(d/2+.003)];
        print('stripe',[at(-.283,.04),at(.283,.04),at(.283,.145),at(-.283,.145)],
          w<d?[s,0,0]:[0,0,s]);
      }
    }else continue;
    if(y<0||layout.roofs.some(({min:a,max:b})=>x>a[0]&&x<b[0]&&z>a[2]&&z<b[2]))continue;
    const point=(a,b,t)=>[x+w*a,y+h+t,z+d*b];
    const corners=[[-.5,-.44],[-.33,-.49],[.39,-.49],[.496,-.36],
      [.481,.126],[.311,.382],[-.118,.46],[-.458,.281]];
    const rim=corners.map(([u,v],i)=>point(u,v,.018+.027*Math.cos(i*3+x)));
    for(let i=0;i<rim.length;i++){
      const j=(i+1)%rim.length,a=rim[i],b=rim[j];
      mesh.face(k.snow,[a,b,point(0,-.13,.086)],[0,1,0]);
      mesh.face(k.snow,[a,b,point(...corners[j],-.045),point(...corners[i],-.045)],[a[0]-x,0,a[2]-z]);
    }
  }
}

function approaches(layout,m,k,{light,pool}){
  const {steel,dark,snow,glow,amber,orange}=k;
  const {lathe,box,beam}=m;
  const road=layout.slabs.filter(s=>['summit','long','switch','bend','straight','expedition'].includes(s.id));
  function spill(x,z,r,color,strength){
    for(const {top} of road){
      const [[a,y,b],,[u,Y,v]]=top;
      pool(x,z,r,color,strength,a,b,u,v,t=>y+(Y-y)*(t-b)/(v-b));
    }
  }
  function beacon(x,z) {
    const y=.48+Math.max(0,52-z)*.15;
    lathe(dark,x,y-.034,z,[[0,.154],[.149,.154],[.211,.088],[.266,.074]],8);
    lathe(steel,x,y,z,[[.212,.062],[2.182,.046]],8);
    for(const base of [.871,1.153,1.961])lathe(orange,x,y+base,z,[[0,.066],[.125,.064]],8);
    lathe(dark,x,y+2.061,z,[[0,.083],[.073,.124],[.145,.125]],10);
    lathe(amber,x,y+2.199,z,[[0,.107],[.246,.104],[.279,.079]],10);
    lathe(steel,x,y+2.462,z,[[0,.137],[.057,.101]],10);
    lathe(snow,x,y+2.518,z,[[0,.098],[.029,.081]],8);
    light(x,y+2.331,z,0xff8428,.63,1.76);
    spill(x,z,4.6,0xff8e3f,.474);
  }
  for(const z of [44,50,61,65.3,74,81])beacon(4,z);
  for(const z of [46,53,62.9,69])beacon(16,z);
  for(const x of [8,15])beacon(x,84);
  for(const x of [18,23,32,38.3])beacon(x,90);
  for(const x of [27,35])beacon(x,80);
  beacon(23.4,72);
  // Paired LED panels pitch down onto the expedition pad. The forward
  // masts frame the two departures from spawn without crossing a threshold.
  for(const [x,z,s] of [[45.3,84,1],[55.3,84,1],[47,96,-1],[63,96,-1]]){
    lathe(dark,x,.47,z,[[0,.161],[.364,.139],[.482,.087]],8);
    lathe(steel,x,.879,z,[[0,.084],[4.413,.057]],8);
    beam(dark,[x-.926,5.236,z],[x+.926,5.236,z],.081);
    for(const u of [-.432,.432]){
      const a=x+u;
      const local=(dx,dy,dz)=>[a+dx,5.206+.85*dy-.53*dz,z+s*(.53*dy+.85*dz)];
      beam(steel,local(-.349,0,.078),local(.349,0,.078),.124,.237);
      for(let i=0;i<3;i++){
        const l=-.298+.203*i,r=l+.187;
        m.face(glow,[local(l,-.166,.212),local(r,-.166,.212),local(r,.166,.212),local(l,.166,.212)],
          [0,-.53,s*.85]);
      }
      for(let i=0;i<6;i++)box(dark,a-.277+i*.105,5.04,z-.108,a-.25+i*.105,5.398,z+.098);
      light(...local(0,0,.365),0xffe4b4,0,.508);
    }
    layout.lamps.push([x,4.792,z+s*.622,0xffe1b2,1.69]);
    spill(x,z+s*2.894,6.26,0xffe1b2,.295);
  }
}

export function expedition(G,layout,kit,mesh,root){
  const T=G.THREE,k={...kit};
  k.rubber=new T.MeshStandardMaterial({name:'aurora-belt',color:0x1e262e,roughness:.86,vertexColors:true});
  k.amber=new T.MeshBasicMaterial({name:'aurora-beacon',color:new T.Color(5.85,1.14,.098)});
  const print=markings(T,mesh),fixtures=lighting(T,layout,root);
  let unit=0;
  layout.canopies??=[];
  for(const prop of layout.props){
    if(prop.kind==='bunker')radioBase(prop,mesh,k,print,fixtures,layout.canopies);
    if(prop.kind==='snowcat')carrier(prop,mesh,k,print,fixtures.light,unit++);
  }
  cargoBay(G,layout,mesh,k,print);
  approaches(layout,mesh,k,fixtures);
  skybridgeExterior(k,mesh,fixtures);
  portalDetails(layout,k,mesh,fixtures);
  // Light visible from the far side of a crossing, outside the budget
  // of the four closest real lamps. Clip the wash at each apron edge.
  const {pool}=fixtures;
  for(const x of [38,46,54,62])pool(x,35,5.3,0x92ceff,.29,36,30,64,38,()=>.5);
  pool(13,42.43,5.1,0xc3edff,.58,4,42,16,52,z=>.15*(52-z));
  pool(36.32,24,4.6,0xc3edff,.46,36,22,42.4,28,()=>1.5);
  pool(63.62,25,4.7,0xffc687,.48,54,22,64,28,()=>1.5);
  for(const z of [62.4,68.3,73.9])pool(50,z,3.7,0xff9842,.16,47,61,53,76,()=>-3.2);
  fixtures.build();
}
