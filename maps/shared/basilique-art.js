import { createCloisterMaterials } from './cloister-masonry.js';
import { createNocturneBatches } from './nocturne-art.js';
import { basiliqueWorkshop } from './basilique-finishes.js';
import { basiliqueArchitecture } from '../official/basilique/basilique-architecture.js';
import { basiliqueLandscape } from '../official/basilique/basilique-landscape.js';
import { marqueeVan } from './marquee-exterior.js';
import { basiliqueCase } from './basilique-atelier.js';

// Cloister quarry PBR, Nocturne mesh batching, a local palette for Montreal.
function quebecArtKit(G,daylight,place){
  const T=G.THREE,k=createCloisterMaterials(G),draw=createNocturneBatches(T),lids=createNocturneBatches(T);
  const {polygon,beam,box}=draw,wallBands=[],inventory={},beaconSites=[],lampSites=[],candles=[],treads=[];
  const note=id=>inventory[id]=(inventory[id]||0)+1;
  const {sin,cos,PI}=Math,up=[0,1,0],down=[0,-1,0];
  const cub=(m,x,y,z,w,h,d,s=1)=>box(m,[x-w/2,y,z-d/2],[x+w/2,y+h,z+d/2],s);
  k.limestone.color.setRGB(.84,.95,1.02);k.flagstone.color.setRGB(.85,.89,.93);
  k.darkStone=k.limestone.clone();k.darkStone.name='basilique-grey-granite';
  k.darkStone.color.setRGB(.31,.34,.36);
  k.wood.color.setHex(0xd3a57d);k.marble.color.setHex(0xd6e6ed);k.iron.color.setHex(0x363737);
  k.lantern.emissiveIntensity=1.05+(1-daylight)*2.8;

  k.asphalt=k.gravel.clone();k.asphalt.name='basilique-asphalt';k.asphalt.color.setRGB(.19,.22,.26);

  basiliqueWorkshop(T,k,daylight,place);
  const profiles=new Map(),models=new Map(),finishes=new Map();
  const catalog=new Map(window.portProps.map(entry=>[entry.id,entry]));
  function prop(id,[x,y,z],size){
    if(!models.has(id)){
      const entry=catalog.get(id);
      const obj=entry?window.buildPortInventoryProp(G,entry,'industrial'):G.props.build(id,{seed:11});
      const bounds=new T.Box3().setFromObject(obj),center=bounds.getCenter(new T.Vector3());
      models.set(id,{obj,center,size:bounds.getSize(new T.Vector3()).toArray(),base:bounds.min.y});
    }
    const {obj,center,size:native,base}=models.get(id);
    const scale=size.map((v,i)=>v/native[i]);
    obj.scale.set(...scale);obj.position.set(x-center.x*scale[0],y-base*scale[1],z-center.z*scale[2]);
    draw.model(obj,m=>{
      if(!m.isMeshStandardMaterial)return m;
      if(!finishes.has(m)){
        const local=m===G.mats.get('wood_pallet')?k.wood:m.clone();
        local.onBeforeCompile=()=>{};local.customProgramCacheKey=()=>'basilique-inventory';
        finishes.set(m,local);
      }
      return finishes.get(m);
    });
    note(id);
  }
  function lathe(mat,x,y,z,profile,n=24){
    const key=JSON.stringify([profile,n]);
    if(!profiles.has(key))profiles.set(key,new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),n));
    const mesh=new T.Mesh(profiles.get(key),mat);mesh.position.set(x,y,z);draw.model(mesh);
  }
  // A tangent frame can follow an arbitrary arc chord and the local stair
  // grade. Use metres for UVs even on the short curved returns.
  function frame(a,b,batch=draw){
    const {polygon}=batch;
    const len=Math.hypot(b[0]-a[0],b[2]-a[2]),dx=(b[0]-a[0])/len,dz=(b[2]-a[2])/len;
    const q=(u,v=0,t=0)=>[a[0]+dx*u+dz*t,a[1]+(b[1]-a[1])*u/len+v,a[2]+dz*u-dx*t];
    const normal=s=>[s*dz,0,-s*dx];
    function slab(m,l,r,base,top,d,e,shade=1){
      for(const [t,s] of [[d,-1],[e,1]])
        polygon(m,[q(l,base,t),q(r,base,t),q(r,top,t),q(l,top,t)],normal(s),shade);
      for(const [u,s] of [[l,-1],[r,1]])polygon(m,[q(u,base,d),q(u,base,e),q(u,top,e),q(u,top,d)],[dx*s,0,dz*s],shade*.94);
      for(const [v,n] of [[top,up],[base,down]])polygon(m,[q(l,v,d),q(l,v,e),q(r,v,e),q(r,v,d)],n,shade);
    }
    return {len,q,slab,normal};
  }
  function lamp([x,y,z]){
    const r=.13;
    for(const sign of [-1,1])beam(k.iron,[x-r,y-.15,z+sign*r],[x+r,y+.18,z+sign*r],.015);
    cub(k.lantern,x,y-.19,z,.22,.37,.22);
    for(const sign of [-1,1]){
      cub(k.iron,x,y+sign*.20-.025,z,.32,.05,.32);
      for(const t of [-1,1])cub(k.iron,x+sign*r,y-.2,z+t*r,.025,.4,.025);
    }
    lathe(k.iron,x,y+.21,z,[[.23,0],[.064,.115],[.043,.17],[.001,.17]],8);
    lampSites.push({x,y,z});note('lantern');
  }
  const copper=basiliqueCopper(T);
  return {T,k,draw,lids,cub,lathe,prop,note,frame,lamp,beaconSites,copper,candles,treads,
    profiles,wallBands,inventory,lampSites};
}
function buildBasiliqueArt(G,layout,root){
  const kit=quebecArtKit(G,window.CZBasiliqueClimate.daylight);
  const {T,k,draw,lids,cub,lathe,note,frame,lamp,beaconSites,copper,candles,treads,
    profiles,wallBands,inventory,lampSites}=kit;
  const {polygon,beam,box}=draw,{sin,cos}=Math,up=[0,1,0],down=[0,-1,0];
  for(const w of layout.walls){
    const {a,b,height:h,depth,kind,id}=w,d=depth/2,{len,slab}=frame(a,b);
    const mat=kind==='tunnel'?k.cellar:k.limestone;
    const reveal=/^nave-(?:x1|z1|south)/.test(id);
    const header=reveal?frame(a,b,lids).slab:slab;
    for(const {quad,normal} of w.returns)polygon(k.limestone,quad,normal,.72);
    if(kind==='fence'||kind==='parapet'){
      const iron=kind==='fence',{n,stride}=w.rail,{q}=frame(a,b);
      const finish=iron?k.iron:k.limestone;
      for(let j=0;j<=n;j++){
        const u=j*len/n;
        if(j===0||j===n||j%stride===0){
          const r=iron?.255:.205;
          slab(mat,u-r,u+r,.04,h+.09,-r,r,.91);
          slab(k.darkStone,u-r-.024,u+r+.024,0,.35,-r-.031,r+.031);
          slab(mat,u-r-.06,u+r+.06,h+.09,h+.22,-r-.06,r+.06);
          if(iron){
            const t=q(u,h+.22);lathe(k.limestone,...t,[[.22,0],[.14,.1],[.07,.17],[.001,.17]],8);
            if(j>0&&j<n)lamp(q(u,h+.60));
          }
        }else if(iron){
          beam(k.iron,q(u,.34),q(u,h+.07),.036);
          lathe(k.iron,...q(u,h+.07),[[.05,0],[.001,.125]],4);
        }else{
          lathe(mat,...q(u,.41),[[.127,0],[.129,.06],[.071,.09],[.113,.2],[.109,.27],[.051,.48],[.102,.56],[.103,.64]],8);
        }
      }
      for(const v of iron?[.48,1.72,1.94]:[.35,h-.17])slab(finish,0,len,v,v+(iron?.066:.079),-d,d);
    }else{
      if(reveal)header(mat,0,len,1.03,h,-d,d);
      slab(mat,0,len,0,reveal?1.03:h,-d,d,kind==='tunnel'?.70:.98);
      if(h>2.5)slab(mat,0,len,.35,.414,-d-.026,d+.026,.86);
    }
    slab(k.darkStone,-.012,len+.012,0,.35,-d-.034,d+.034);
    wallBands.push({wall:id,height:.35,y:a[1],endY:b[1],length:len});
    if(kind!=='fence')header(mat,-.035,len+.035,h-.138,h+.022,-d-.055,d+.055);
    if(kind==='stair')slab(mat,-.04,len+.04,h-.221,h-.139,-d-.027,d+.027,.76);
  }
  for(const f of layout.floors){
    const m=f.surface==='wood'?k.wood:f.surface==='concrete'?k.asphalt:f.surface==='cathedral_marble_reverb'?k.pavement:f.ceiling?k.cellarFloor:k.flagstone;
    if(f.ya===f.yb){polygon(m,f.top,up);continue;}
    // Smooth physical incline, individual treads above it. The shadow line
    // and the board ends sit on the exposed side of each nosing.
    const n=Math.max(Math.ceil(Math.abs(f.ya-f.yb)/.163),Math.round((f.axis==='x'?f.x1-f.x0:f.z1-f.z0)/.48));
    const wood=m===k.wood,stairs=f.axis==='x',rise=(f.ya-f.yb)/n;
    const step=(stairs?f.x1-f.x0:f.z1-f.z0)/n;
    for(let i=0;i<n;i++){
      const y=f.ya-rise*i,depth=rise+.028,shade=.86+.13*sin(12.3*i)**2;
      if(!stairs&&!f.ceiling)treads.push({f,y,z:f.z0+step*i,step});
      const section=(a,b,h,H)=>stairs?
        [[f.x0+step*i+a,y+h,f.z0],[f.x0+step*i+b,y+H,f.z1]]:
        [[f.x0,y+h,f.z0+step*i+a],[f.x1,y+H,f.z0+step*i+b]];
      if(wood){
        const width=(f.x1-f.x0)/3;
        for(let j=0;j<3;j++){
          const [lo,hi]=section(0,step,-depth,0);
          lo[0]=f.x0+j*width+.003;hi[0]=lo[0]+width-.006;
          box(k.cedar,lo,hi,shade*(.84+.16*cos(i+5*j)**2));
        }
      }else box(m,...section(0,step,-depth,0),shade);
      box(m,...section(step-.052,step+.016,-.041,.004),1.08);
      box(wood?k.iron:k.darkStone,...section(step,step+.004,-.059,-.041),.77);
      if(wood){
        for(const x of [f.x0+.245,f.x1-.245]){
          const z=f.z0+step*(i+.5);
          cub(k.stoneGreen,x,y+.003,z,.154,.006,step-.007);
          cub(k.brass,x,y+.01,z,.033,.004,step-.012);
          cub(k.brass,x,y+.01,z,.081,.005,.068);
        }
        for(const x of [f.x0+.064,f.x1-.064]){
          const z=f.z0+step*(i+.5);
          cub(k.wood,x,y,z,.128,.085,step+.02,.77);
          cub(k.bronze,x,y+.085,z,.036,.009,.036);
        }
      }
    }
  }
  for(const {base,top,id} of layout.roofs){
    const cap=id==='nave'||base[0][1]<10?lids:draw;
    const roof=['mountain','nave-landing','vestry-steps','quarry','entry','link','bend','mouth','vestry'].includes(id);
    cap.polygon(k.cellar,base,down,.64);cap.polygon(roof?copper:k.limestone,top,up);
    if(roof){
      const [a,b,c]=top;
      for(let x=a[0]+.25;x<c[0];x+=.69)cap.beam(k.enamel,[x,a[1]+.027,a[2]],[x,b[1]+.027,b[2]],.044,.063);
      for(const x of [a[0],c[0]])cap.beam(k.enamel,[x,a[1],a[2]],[x,b[1],b[2]],.105,.138);
    }
    for(let i=0;i<4;i++){
      const j=(i+1)%4;
      cap.polygon(k.limestone,[base[i],base[j],top[j],top[i]],[base[i][2]-base[j][2],0,base[j][0]-base[i][0]]);
    }
  }
  for(const {axis,curve,cap,y,depth,id} of layout.portals){
    const {polygon}=id==='nave-south'?lids:draw;
    for(let i=0;i<20;i++){
      const d=depth/2;
      polygon(k.cellar,[curve(i,-d),curve(i,d),curve(i+1,d),curve(i+1,-d)],down,.7);
      for(const s of [-1,1]){
        const a=curve(i,s*d),b=curve(i+1,s*d);
        polygon(k.limestone,[a,b,[b[0],y+cap,b[2]],[a[0],y+cap,a[2]]],axis==='x'?[s,0,0]:[0,0,s]);
      }
    }
  }
  basiliqueArchitecture(G,layout,kit);
  const landscape=basiliqueLandscape(G,layout,root,kit);
  basiliqueMasonry(T,k,layout,lampSites,candles);
  const cut=new T.Group();cut.name='nave-and-crypt-roofs';root.add(cut);
  const main=draw.build(root),caps=lids.build(cut);
  for(const g of profiles.values())g.dispose();
  return {wallBands,inventory,beaconSites,lampSites,triangles:main.triangles+caps.triangles+landscape.triangles,
    staticDraws:main.draws+caps.draws+landscape.draws,update:landscape.update,cutaway(on){cut.visible=!on;}};
}

// A second light mask keeps a barrel in the crypt from darkening the stair
// above it. Save the third channel for the street below the promenade.
function basiliqueMasonry(T,k,layout,lamps,candles){
  const c=document.createElement('canvas');c.width=c.height=1536;
  const ctx=c.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,1536,1536);
  ctx.scale(12,12);ctx.lineCap='round';
  function occlude(a,b,r){
    const color=a[1]<-3?'255,255,0':a[1]<3?'0,255,255':'255,0,255';
    for(const [falloff,alpha] of [[2.35,.063],[1.27,.09],[.74,.12],[.43,.17],[.23,.23],[.12,.28]]){
      ctx.strokeStyle='rgba('+color+','+alpha+')';ctx.lineWidth=r+falloff;
      ctx.beginPath();ctx.moveTo(a[0],a[2]);ctx.lineTo(b[0],b[2]);ctx.stroke();
    }
  }
  for(const {a,b,depth} of layout.walls)occlude(a,b,depth);
  for(const {position:[x,y,z],size:[w,,d]} of layout.props){
    const a=Math.max(0,(w-d)/2),b=Math.max(0,(d-w)/2);
    occlude([x-a,y,z-b],[x+a,y,z+b],Math.min(w,d));
  }
  const contact=new T.CanvasTexture(c);contact.flipY=false;
  // Soft spill from the whole fixture set remains when the four nearest
  // real-time lanterns move out of range. Use separate channels per storey.
  const glow=document.createElement('canvas');glow.width=glow.height=512;
  const pen=glow.getContext('2d');pen.fillStyle='#000';pen.fillRect(0,0,512,512);pen.scale(4,4);pen.globalCompositeOperation='lighter';
  function pool(x,y,z,r,b){
    const col=y<-1?'0,0,255':y<3?'255,0,0':'0,255,0',g=pen.createRadialGradient(x,z,0,x,z,r);
    for(const [t,power] of [[0,1],[.32,.59],[.68,.14],[1,0]])g.addColorStop(t,'rgba('+col+','+power*b+')');
    pen.fillStyle=g;pen.fillRect(x-r,z-r,r*2,r*2);
  }
  for(const {x,y,z} of lamps){
    pool(x,y-2.82,z,5.9,.35);
    pool(x,y-2.82,z,1.89,.81);
  }
  for(const [x,y,z] of [[80.25,5,20],[80.25,5,30],[47,5,28],[62,5,23.5]])pool(x,y,z,9.6,.87);
  for(const x of [43,55])pool(x,5,38,8,.76);
  for(const [x,y,z] of candles)pool(x,y,z,2.85,1);
  // Keep the far side of the loggia and the return from the lower
  // chapel readable after their lamps leave the four nearest slots.
  const night=1-window.CZBasiliqueClimate.daylight;
  for(const [x,z] of [[9,28.8],[9,34.6],[13,21],[21,20.6],[28,21]])pool(x,5,z,7,.53*night);
  for(const [x,z] of [[50.5,55.7],[54.4,57.3],[67.75,57.5]])pool(x,0,z,4.8,.42*night);
  for(const z of [46,57,71,84,94])for(const x of [42,56]){
    const level=z>80?-4:z>65?0:4;
    pool(x,level,z,11,.38*night);
  }
  const spill=new T.CanvasTexture(glow);spill.flipY=false;
  // A baked projection of the coloured lights runs only on the polished
  // nave floor. Treat the glass as diffuse skylight in storm conditions.
  const chart=document.createElement('canvas');chart.width=chart.height=1024;
  const brush=chart.getContext('2d');
  brush.scale(32,32);brush.translate(-65,-10);
  brush.globalCompositeOperation='lighter';
  const glass=k.leadlight.map.image;
  for(const [x,r] of [[70.25,1.21],[75.74,1.49],[80.25,1.92],[84.76,1.49],[91,1.49]]){
    brush.save();brush.translate(x,14.42);brush.transform(1,0,.30,1,0,0);
    brush.drawImage(glass,-r,.63,r*2,r*6.1);brush.restore();
  }
  for(const z of [17.8,23.4,29,34.6]){
    brush.save();brush.translate(93.72,z);brush.transform(0,1,-1,.61,0,0);
    brush.drawImage(glass,-1.52,.25,3.04,13.3);brush.restore();
  }
  const projection=new T.CanvasTexture(chart);projection.flipY=false;
  const strength=(1-night)*(window.CZBasiliqueClimate.weather==='rainstorm'?.23:1);
  for(const mat of [k.limestone,k.flagstone,k.cellar,k.cellarFloor,k.asphalt,k.darkStone,k.wood,k.marble,k.pavement,k.ochreStone,k.stoneGreen,k.cedar]){
    const prior=mat.onBeforeCompile.bind(mat);
    const inlay=mat===k.pavement;
    mat.customProgramCacheKey=()=>inlay?'basilique-inlay':'basilique-stone-v3';
    mat.onBeforeCompile=(shader,renderer)=>{
      prior(shader,renderer);
      if(inlay){
        shader.uniforms.uLeadlight={value:projection};
        shader.uniforms.uGlassSun={value:strength};
        shader.fragmentShader='uniform sampler2D uLeadlight;uniform float uGlassSun;\n'+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
          vec3 paint=texture2D(uLeadlight,(sitePos.xz-vec2(65.,10.))/32.,1.15).rgb;
          totalEmissiveRadiance+=paint*paint*paint*diffuseColor.rgb*uGlassSun*4.65;`);
      }
      shader.uniforms.uContact={value:contact};
      shader.uniforms.uLanternPool={value:spill};
      shader.uniforms.uTwilight={value:night};
      shader.vertexShader='varying vec3 sitePos;\n'+shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\nsitePos=(modelMatrix*vec4(transformed,1.)).xyz;');
      shader.fragmentShader='uniform sampler2D uContact,uLanternPool;uniform float uTwilight;varying vec3 sitePos;\n'+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
        vec3 p=sitePos;
        vec3 mask=texture2D(uContact,p.xz/128.).rgb;
        float occ=p.y < -3.?mask.b:(p.y<3.?mask.r:mask.g);
        float flatness=abs(normalize(cross(dFdx(p),dFdy(p))).y);
        float bed=min(abs(p.y+6.),min(abs(p.y),min(abs(p.y-5.),abs(p.y-5.5))));
        float contact=(1.-smoothstep(.04,.73,bed))*smoothstep(.65,.92,flatness);
        float runoff=texture2D(map,p.xz*.045+vec2(.0004,.0012)*p.y).r;
        float patina=smoothstep(.15,.59,runoff+.10*sin(.6*p.z+.8*p.x+.19*p.y));
        float vertical=(1.-flatness)*(.7+.22*cos(1.4*p.y));
        float underground=(1.-smoothstep(3.,4.,p.y))*smoothstep(45.,46.,p.x)*smoothstep(44.,47.,p.z)*(1.-smoothstep(70.1,72.1,p.z))*(1.-smoothstep(79.,80.,p.x));
        float nave=smoothstep(67.8,69.,p.x)*(1.-smoothstep(93.75,94.25,p.x))*(1.-smoothstep(37.4,38.2,p.z))*smoothstep(13.9,14.3,p.z);
        diffuseColor.rgb*=mix(1.,max(.18,occ),contact)*(.91+.09*patina);
        diffuseColor.rgb*=1.-.46*underground-.33*nave;
        diffuseColor.rgb*=mix(vec3(1.),vec3(.64,.70,.68),vertical*(1.-patina));
        vec3 pools=texture2D(uLanternPool,p.xz/128.).rgb;
        float illumination=mix(mix(pools.b,pools.r,smoothstep(-.78,.09,p.y)),pools.g,smoothstep(2.7,3.23,p.y));
        totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.49,.16)*(illumination*(.3+.9*uTwilight)+pow(illumination,3.)*(.94+1.54*underground))
          *(1.-smoothstep(6.,11.,p.y));
        float facade=(1.-smoothstep(3.,6.,abs(p.z-38.)))*smoothstep(37.,40.,p.x)*(1.-smoothstep(93.,95.,p.x));
        float wash=facade*smoothstep(6.,12.,p.y)*(1.-smoothstep(15.,22.,p.y));
        totalEmissiveRadiance+=uTwilight*diffuseColor.rgb*(wash*vec3(.24,.148,.07)+nave*vec3(.053,.058,.08));`);

    };
  }
}

// The standing seams are modelled on the domes. Vary oxidation across the
// sheets independently of their size, including tiny salt and runoff streaks.
function basiliqueCopper(T){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=1024;
  const ctx=canvas.getContext('2d');
  let seed=3701;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  ctx.fillStyle='#497769';ctx.fillRect(0,0,1024,1024);
  for(let j=0;j<8;j++)for(let i=0;i<8;i++){
    const x=i*128,y=j*128,t=rand();
    ctx.fillStyle='rgb('+(61+26*t)+','+(109+31*t)+','+(99+28*t)+')';
    ctx.fillRect(x+1,y+2,126,125);
    ctx.fillStyle='rgba(216,255,243,.21)';ctx.fillRect(x+1,y+2,125,1.5);
    for(let h=0;h<75;h++){
      ctx.fillStyle=h%4?'rgba(18,40,41,.048)':'rgba(240,235,186,.06)';
      ctx.fillRect(x+3+rand()*115,y+2+rand()*36,rand()*8,rand()*93);
    }
  }
  for(let i=0;i<20000;i++){
    ctx.fillStyle=i%3?'rgba(15,31,30,.06)':'rgba(255,252,189,.07)';
    ctx.fillRect(rand()*1024,rand()*1024,rand()*3,rand()*7);
  }
  const map=new T.CanvasTexture(canvas);
  map.wrapS=map.wrapT=T.RepeatWrapping;map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  map.repeat.set(1/7.6,1/10.4);
  return new T.MeshStandardMaterial({name:'basilique-verdigris',map,roughness:.52,metalness:.26,vertexColors:true,side:T.DoubleSide});
}


// The ballroom and nave use the same fluted marble and suspended brass work.
function quebecFixtures({k,draw,cub,lathe}){
  const {PI,sin,cos}=Math,tau=2*PI,{beam}=draw;
  const granite=k.limestone,trim=k.marble,iron=k.iron,gold=k.brass;
  function column(x,y,z,w,h,fluted=true){
    const r=w*.5;
    cub(k.darkStone,x,y,z,w+.092,.35,w+.092);
    cub(trim,x,y+.35,z,w+.02,.14,w+.02);
    const profile=[[r,.47],[r,.53],[r*.85,.63],[r*.92,.67],[r*.91,.74],[r*.82,.81],
      [r*.78,.87],[r*.716,h-.91],[r*.77,h-.85],[r*.78,h-.76],[r*.72,h-.71],
      [r*.8,h-.64],[r*.86,h-.52],[r*1.07,h-.39],[r*1.09,h-.28]];
    lathe(trim,x,y,z,profile,32);
    if(fluted)for(let i=0;i<16;i++){
      const a=i*PI/8,u=r*cos(a),v=r*sin(a);
      beam(trim,[x+.785*u,y+.85,z+.785*v],[x+.72*u,y+h-.88,z+.72*v],.067,.055);
    }
    for(const v of [.56,h-.71]){
      lathe(k.stoneGreen,x,y+v,z,[[r*.81,0],[r*.92,.04],[r*.92,.104],[r*.83,.15]],24);
      lathe(gold,x,y+v,z,[[r*.93,.047],[r*.93,.089]],24);
    }
    for(const [dy,H,s] of [[-.36,.13,1.12],[-.23,.21,1.26],[-.06,.09,1.34]])
      cub(granite,x,y+h+dy,z,w*s,H,w*s);
    for(const a of [.74,h-.79])lathe(gold,x,y+a,z,[[r*.815,0],[r*.825,.009],[r*.818,.046]],24);
  }
  function chandelier(x,z,y,ceiling){
    beam(iron,[x,y,z],[x,ceiling,z],.058);
    lathe(gold,x,y-.49,z,[[.02,0],[.28,.31],[.14,.46],[.14,.78],[.035,1]],16);
    for(let i=0;i<12;i++){
      const q=(i,h=0,r=1.29)=>[x+r*cos(i*tau/12),y+h,z+r*sin(i*tau/12)];
      beam(gold,q(i),q(i+1),.085,.135);
      beam(k.stoneGreen,q(i,-.103),q(i+1,-.103),.084,.088);
      beam(gold,q(i,-.158),q(i+1,-.158),.097,.029);
      for(const s of [-1,1])beam(gold,q(i,-.15),q(i+s*.46,-.32,1.25),.028);
      lathe(k.lantern,...q(i+.5,-.486,1.25),[[.008,0],[.055,.114],[.012,.172]],6);
      if(i%3===0){
        beam(k.bronze,[x,y+1.67,z],q(i),.035);
        beam(gold,[x,y+.15,z],q(i,.42,.78),.069);
        beam(gold,q(i,.42,.78),q(i),.058);
      }
      lathe(gold,...q(i),[[.11,0],[.075,.06],[.13,.15]],12);
      lathe(k.lantern,...q(i,.14),[[.062,0],[.075,.21],[.002,.32]],8);
    }
  }
  return {column,chandelier};
}

function quebecProps(layout,kit,markings){
  const {T,k,draw,cub,lathe,note,lamp,beaconSites}=kit;
  const {PI,sin,cos}=Math,tau=2*PI,up=[0,1,0],{beam,box,polygon}=draw;
  const granite=k.limestone,trim=k.marble,iron=k.iron,gold=k.brass;
  const {column}=quebecFixtures(kit);
  // Reuse the panel van from Marquee without its theatre livery. The
  // shared van builder expects radial beams for the tyres and turned hubs.
  const paint=k.iron.clone();paint.color.setHex(0x1b222a);paint.roughness=.39;
  const vehicleKit={...k,van:paint,frame:iron,chassis:iron,ink:k.shadow,red:k.wine,lamp:k.lantern,
    windshield:k.glass,sash:k.bronze,rubber:k.shadow,wheelBright:trim,contact:k.shadow,
    streetChart:(body,id,points,normal)=>body.face(paint,points,normal,.86)};
  const vehicleDraw={face:polygon,box:(m,x,y,z,X,Y,Z)=>box(m,[x,y,z],[X,Y,Z]),
    beam(m,a,b,r,d,n){
      if(!n)return beam(m,a,b,r,d);
      const origin=new T.Vector3(...a),axis=new T.Vector3(...b).sub(origin);
      const g=new T.CylinderGeometry(r,d,axis.length(),n),mesh=new T.Mesh(g,m);
      mesh.position.copy(origin.addScaledVector(axis,.5));
      mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),axis.normalize());
      draw.model(mesh);g.dispose();
    }};
  for(const p of layout.props){
    const {position,size,kind,id}=p,[x,y,z]=position,[w,h,d]=size;
    switch(kind){
      case 'van':marqueeVan(vehicleDraw,vehicleKit,p);break;
      case 'pilaster':
        cub(granite,x,y,z,w,h,d);
        cub(k.darkStone,x,y,z,w+.06,.35,d+.06);
        break;
      case 'pier':case 'porch-column':case 'column':
        column(x,y,z,w,h);
        if(kind==='pier')for(const s of [-1,1]){
          beam(iron,[x,y+3.11,z],[x+w*.74*s,y+3.11,z],.063);
          lamp([x+w*.74*s,y+2.85,z]);
        }
        break;
      case 'bench':
        for(let i=0;i<5;i++)cub(k.cedar,x-.28+i*.14,y+.448,z,.125,.068,d);
        for(let i=0;i<3;i++)cub(k.wood,x-.32,y+.57+i*.158,z,.067,.128,d);
        for(const s of [-1,1]){
          for(const a of [-1,1])cub(iron,x+a*.29,y,z+s*.97,.072,a<0?.99:.65,.07);
          cub(iron,x,y+.38,z+s*.97,.75,.07,.068);
          cub(k.bronze,x,y+.653,z+s*.97,.678,.051,.095);
          for(let i=0;i<3;i++)cub(gold,x-.278,y+.61+i*.158,z+s*.97,.023,.031,.032);
        }
        break;
      case 'door':
        cub(k.bronze,x,y,z,w,h,d);
        for(const s of [-1,1])for(const u of [-1,1])for(let i=0;i<4;i++){
          const y0=y+.17+i*.865;
          cub(gold,x+s*.137,y0,z+u*.43,.044,.753,.72,.63);
          cub(k.bronze,x+s*.16,y0+.047,z+u*.43,.045,.659,.62,.84);
          cub(k.enamel,x+s*.19,y0+.1,z+u*.43,.036,.55,.514,.73);
          for(const a of [-1,1])beam(gold,[x+s*.218,y0+.14,z+u*.43],[x+s*.218,y0+.37,z+u*.43+a*.217],.039);
          for(const a of [-1,1])beam(gold,[x+s*.218,y0+.61,z+u*.43],[x+s*.218,y0+.37,z+u*.43+a*.217],.039);
        }
        for(const u of [-1,1])cub(gold,x+u*.234,y+1.12,z-.68,.054,.63,.063);
        break;
      case 'hedge':
        cub(k.darkStone,x,y,z,w,.35,d);
        cub(granite,x,y+.35,z,w+.04,.138,d+.04);
        cub(k.foliage,x,y+.488,z,w-.29,.4,d-.32);
        for(let i=0;i<240;i++){
          const angle=i*2.399,rx=sin(i*14),rz=cos(i*8.71);
          const a=x+(w*.46)*rx,b=z+(d*.46)*rz,c=y+.96+.14*sin(i*3.751);
          const dx=.13*cos(angle),dz=.13*sin(angle);
          polygon(i%23===0?k.ochre:i%5?k.foliage:k.moss,[[a-dx,c,b-dz],[a+dz,c-.18,b-dx],[a+dx,c,b+dz],[a-dz,c+.084,b+dx]],up,.76+.53*sin(3.71*i)**2);
        }
        for(let i=0;i<24;i++){
          const a=i*1.63;
          cub(i%3?k.foliage:k.moss,x+sin(a)*1.09,y+.54,z+.45*cos(a*3.56),.33,.35+.21*sin(a*3)**2,.32);
        }
        break;
      case 'sandbags':{
        const g=new T.SphereGeometry(1,12,8),mesh=new T.Mesh(g,k.sacking||k.ochre);
        if(k.sacking){
          const pos=g.attributes.position;
          for(let i=0;i<pos.count;i++){
            const round=x=>Math.sign(x)*Math.abs(x)**.63;
            pos.setXYZ(i,round(pos.getX(i)),round(pos.getY(i)),round(pos.getZ(i)));
          }
          g.computeVertexNormals();
        }
        for(let j=0;j<5;j++)for(let i=0;i<4;i++)for(const s of [-1,1]){
          mesh.position.set(x-.38*w+(i+.14*(j%2))*w*.246,y+.12+j*.226,z+s*.23);
          mesh.scale.set(.426,.16,.249);mesh.rotation.y=.096*sin(i+j*13);
          if(k.sacking){
            mesh.scale.set(.386,.126,.23);mesh.rotation.z=.04*cos(j+3*i);
            mesh.position.x=x+(i-1.5)*.75+((j%2)-.5)*.17;
          }
          draw.model(mesh);
        }
        g.dispose();break;
      }
      case 'crate':{
        const nx=Math.max(1,Math.round(w/1.38)),nz=Math.max(1,Math.round(d/1.54));
        for(let i=0;i<nx;i++)for(let j=0;j<nz;j++)
          basiliqueCase(kit,x+w*((i+.5)/nx-.5),y,z+d*((j+.5)/nz-.5),w/nx-.014,h,d/nz-.014);
        break;
      }
      case 'fire-barrel':{
        const r=w/2;
        lathe(k.iron,x,y,z,[[.001,0],[r,0],[r,.04],[r*.94,.08],[r*.94,h-.05],[r,h-.03],[r,h],[r*.86,h],[r*.85,h-.27]]);
        for(const t of [.31,.73])lathe(k.iron,x,y+t,z,[[r*.93,0],[r,.01],[r,.04],[r*.93,.05]]);
        for(let j=0;j<5;j++){
          const u=.31*cos(j*2.35),v=.31*sin(j*2.35);
          beam(k.wood,[x-u,y+h-.16,z-v],[x+u,y+h-.06+.045*j,z+v],.096,.091);
        }
        beaconSites.push({id,x,y:y+h,z,fire:true});break;
      }
      case 'flare':
        lathe(k.sitePaint,x,y,z,[[.02,0],[.078,.02],[.068,h-.03],[.04,h],[.006,h]],12);
        beaconSites.push({id,x,y:y+h,z,fire:false});break;
    }
    note(kind);
  }
  // Stencilled paint and smaller enamel wayfinding signs share the same
  // coordinate scale on both sides of the cross passage.
  function stencil(text){
    const canvas=document.createElement('canvas');canvas.width=canvas.height=768;
    const g=canvas.getContext('2d');
    g.textAlign='center';g.textBaseline='middle';g.font='bold 500px Arial';g.fillStyle='#ab3220';
    g.fillText(text,384,407);
    g.strokeStyle='#ab3220';g.lineWidth=31;g.beginPath();g.arc(384,384,348,0,tau);g.stroke();
    g.globalCompositeOperation='destination-out';
    for(let i=0;i<22000;i++){
      g.fillStyle='rgba(0,0,0,'+(.12+.75*sin(i)**2)+')';
      g.fillRect(768*Math.abs(sin(i*91.21)),768*Math.abs(cos(i*1.391)),5,2);
    }
    const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
    return new T.MeshStandardMaterial({name:'basilique-oxide-'+text,map,alphaTest:.26,side:T.DoubleSide,roughness:.89});
  }
  for(const [letter,[x,y,z]] of Object.entries(markings)){
    const r=2.89;
    polygon(stencil(letter),[[x-r,y+.024,z-r],[x+r,y+.024,z-r],[x+r,y+.024,z+r],[x-r,y+.024,z+r]],up,1,[[0,1],[1,1],[1,0],[0,0]]);
  }
}

export { buildBasiliqueArt, quebecArtKit, quebecFixtures, quebecProps };
