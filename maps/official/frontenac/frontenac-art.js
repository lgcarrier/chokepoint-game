import { quebecArtKit, quebecProps } from '../../shared/basilique-art.js';
import { frontenacFinishes } from './frontenac-finishes.js';
import { basiliquePortal } from '../../shared/basilique-ornaments.js';
import { frontenacChateau } from './frontenac-chateau.js';
import { frontenacDetails } from './frontenac-details.js';
import { frontenacInteriors } from './frontenac-interiors.js';
import { frontenacFestival, frontenacLanding } from './frontenac-festival.js';
import { frontenacLandscape } from './frontenac-landscape.js';
import { basiliqueSnowBanks } from '../../shared/basilique-winter.js';

// These materials and meshes are owned by the level. The limestone, flag,
// oak, brass, marble, turned fixtures and stock props use the Québec kit.
function buildFrontenacArt(G,layout,root){
  const climate=window.CZFrontenacClimate,day=climate.daylight;
  const snowy=climate.season==='winter';
  const kit=quebecArtKit(G,day,['FRIMAS','C A P   C R I S T A L']);
  const {T,k,draw,lids,cub,lathe,note,frame,lamp,beaconSites,copper,profiles,wallBands,inventory,lampSites}=kit;
  const {polygon,beam,box}=draw,{sin,cos,PI}=Math,up=[0,1,0],down=[0,-1,0];
  frontenacFinishes(kit);
  k.darkGlass=k.glass;k.darkGlass.color.setHex(0x324555);
  k.lit=k.windowLit;k.lit.emissiveIntensity=.44+1.5*(1-day);
  k.darkStone.color.setRGB(.22,.264,.31);
  k.limestone.color.setRGB(.84,.89,.98);
  k.iron.color.setHex(0x223636);
  k.skyVault.color.setHex(0xb2a189);
  k.wood.color.setHex(0xf9d5b4);
  for(const w of layout.walls){
    const {a,b,height:h,depth,kind,id}=w,d=depth/2,{len,slab,q}=frame(a,b);
    const reveal=/^ballroom-(?:z1|steps|south)/.test(id);
    const cap=reveal?frame(a,b,lids).slab:slab;
    const m=kind==='tunnel'?k.cellar:kind==='screen'?k.wood:k.limestone;
    for(const {quad,normal} of w.returns)polygon(k.limestone,quad,normal,.73);
    if(kind==='fence'||kind==='balcony'){
      const {n,stride}=w.rail;
      for(let i=0;i<=n;i++){
        const u=len*i/n,r=i%stride===0||i===n?.056:.017;
        slab(k.iron,u-r,u+r,.35,h+.04,-r,r);
        if(r>.05)slab(k.bronze,u-.077,u+.077,h+.04,h+.10,-.077,.077);
      }
      for(const y of [.44,h-.2,h])slab(k.iron,0,len,y,y+.04,-.043,.043);
      if(snowy)slab(k.snow,0,len,h+.04,h+.07,-.044,.044);
    }else{
      if(reveal)cap(m,0,len,1.05,h,-d,d);
      // The plinth hides the first 35 cm. Darken the first two exposed
      // courses along the local grade, including on the sloped landings.
      const shade=kind==='tunnel'?.76:.98;
      slab(m,0,len,0,.48,-d,d,shade*.69);
      slab(m,0,len,.48,.62,-d,d,shade*.84);
      slab(m,0,len,.62,reveal?1.05:h,-d,d,shade);
      cap(m,-.01,len+.01,h-.163,h+.013,-d-.041,d+.041);
      if(h>2.1)slab(m,0,len,.35,.408,-d-.023,d+.023,.83);
      if(kind==='stair'||kind==='rampart'){
        if(snowy)slab(k.snow,-.008,len+.008,h+.013,h+.09,-d-.044,d+.044);
        if(kind==='rampart'){
          const count=Math.round(len/3.4);
          for(let i=0;i<count;i++){
            const u=len*(i+.5)/count;
            slab(k.limestone,u-.82,u+.82,h,h+.52,-d,d);
            if(snowy)slab(k.snow,u-.86,u+.86,h+.52,h+.62,-d-.035,d+.035);
          }
        }
      }
    }
    // One stone batch. Each closed prism follows the grade on both long
    // faces and wraps both ends, including the jambs of open doors.
    slab(k.darkStone,-.014,len+.014,0,.35,-d-.038,d+.038);
    wallBands.push({wall:id,height:.35,y:a[1],endY:b[1],length:len});
  }
  for(const f of layout.floors){
    const {id,surface,x0,x1,z0,z1,ya,yb}=f;
    const m=surface==='snowy_cobblestone'?k.cobble:surface==='ballroom_marble_reverb'?k.pavement:
      surface==='hollow_dufferin_boardwalk'?k.wood:f.ceiling?k.cellarFloor:k.flagstone;
    if(ya===yb){
      polygon(id==='dufferin'?k.shadow:m,f.top,up);
      if(id==='dufferin'){
        box(k.wood,[x0,ya-.17,z0],[x1,ya-.012,z1]);
        const n=Math.ceil((x1-x0)/.174),w=(x1-x0)/n;
        for(let i=0;i<n;i++){
          const l=x0+i*w,step=3.35,offset=step*((i*17)%5)/5;
          for(let start=z0-offset;start<z1;start+=step){
            const lo=Math.max(start,z0),hi=Math.min(start+step,z1);
            if(hi-lo<.04)continue;
            // The short ends and the backing are below the deck. Use
            // closed side returns and local UVs to seat the grain per board.
            const a=l+.004,b=l+w-.004,c=lo+.006,e=hi-.006,Y=ya+.022;
            const shade=.72+.39*sin(i*373.5+start*1.49)**2;
            const u=w*(i%8),v=lo-start;
            polygon(k.deck,[[a,Y,c],[a,Y,e],[b,Y,e],[b,Y,c]],up,shade,
              [[u,v],[u,v+e-c],[u+w,v+e-c],[u+w,v]]);
            for(const [x,s] of [[a,-1],[b,1]])
              polygon(k.deck,[[x,ya,c],[x,ya,e],[x,Y,e],[x,Y,c]],[s,0,0],shade*.61);
            for(const [z,s] of [[c,-1],[e,1]])
              polygon(k.deck,[[a,ya,z],[b,ya,z],[b,Y,z],[a,Y,z]],[0,0,s],shade*.58);
          }
        }
      }
      continue;
    }
    // Draw stepped nosings no more than half a riser from the smooth hull.
    const alongX=f.axis==='x',len=alongX?x1-x0:z1-z0;
    const n=Math.ceil(Math.max(len/.47,Math.abs(ya-yb)/.155));
    const delta=(yb-ya)/n,run=len/n;
    for(let i=0;i<n;i++){
      const u=i*run,v=u+run,y=ya+delta*(i+.5);
      function tread(m,l,r,h,H,s=1){
        const lo=alongX?[x0+l,y+h,z0]:[x0,y+h,z0+l],hi=alongX?[x0+r,y+H,z1]:[x1,y+H,z0+r];
        box(m,lo,hi,s);
      }
      tread(m,u,v,-Math.abs(delta)-.12,0,.86+.14*sin(i*4.87)**2);
      if(!alongX&&!f.ceiling&&surface==='stone')kit.treads.push({f,y,z:z0+u,step:run});
      const lip=delta>0?u:v-.047;
      tread(k.darkStone,lip-.01,lip+.066,-.055,.003);
      tread(k.marble,lip-.012,lip+.068,-.033,.009,.83);
    }
  }
  for(const {base,top,id} of layout.roofs){
    const cap=id==='gallery'?draw:lids;
    cap.polygon(k.cellar,base.map(([x,y,z])=>[x,y-.032,z]),down,.73);
    cap.polygon(snowy?k.snow:copper,top,up);
    for(let i=0;i<4;i++){
      const j=(i+1)%4;
      cap.polygon(k.limestone,[base[i],base[j],top[j],top[i]],[base[i][2]-base[j][2],0,base[j][0]-base[i][0]]);
    }
  }
  for(const portal of layout.portals){
    const {axis,curve,cap,y,depth,id,center,plane}=portal,d=depth/2;
    const batch=/^ballroom-(south|steps)/.test(id)?lids:draw;
    for(let i=0;i<20;i++){
      batch.polygon(k.cellar,[curve(i,-d),curve(i,d),curve(i+1,d),curve(i+1,-d)],down,.7);
      for(const s of [-1,1]){
        const a=curve(i,s*d),b=curve(i+1,s*d);
        batch.polygon(k.limestone,[a,b,[b[0],y+cap,b[2]],[a[0],y+cap,a[2]]],axis==='x'?[s,0,0]:[0,0,s]);
      }
    }
    for(const s of [-1,1]){
      const q=(u,v,t=0)=>axis==='x'?[plane+s*(d+t),y+v,center-s*u]:[center+s*u,y+v,plane+s*(d+t)];
      basiliquePortal(portal,q,k,batch,note);
      for(const t of [-1,1]){
        const x=t*(portal.width/2+.15);
        batch.beam(k.marble,q(x,.35,.08),q(x,portal.height-portal.rise,.08),.3,.16);
        beam(k.darkStone,q(x,0,.084),q(x,.35,.084),.34,.188);
        if(portal.width>=3.8&&batch===draw){
          beam(k.bronze,q(x,2.86,.1),q(x,2.86,.41),.068);
          lamp(q(x,2.59,.41));
        }
      }
    }
  }
  const variant=globalThis.__CHOKEPOINT_MAP?.variant;
  const markings=variant==='hostage'?{R:layout.vipGoal}:variant==='vip'?{S:layout.vipGoal}:
    variant==='defusal'?{A:[17.6,6.5,30],B:[80.3,6,27]}:{B:[80.3,6,27]};
  quebecProps(layout,kit,markings);
  for(const {kind,position:[x,y,z],size:[w,h,d]} of layout.props){
    if(kind==='timber')cub(k.wood,x,y,z,w,h,d);

  }
  // Back the non-playable wings at street level. Facades against the
  // controller remain defined by the perimeter and portal loops above.
  for(const [x,z,X,Z] of [[24,-6,74,8.03],[36.5,-9.8,55.5,-6],[28,8,38,16],[54,8,68,16],
    [30.05,26,41.95,41.95],[54.05,26,67.95,41.95]])box(k.limestone,[x,-9,z],[X,10,Z]);
  frontenacChateau(layout,kit);
  frontenacDetails(layout,kit,markings);
  frontenacInteriors(layout,kit);
  frontenacFestival(layout,kit);
  frontenacLanding(layout,kit);
  frontenacLandscape(G,layout,kit);
  if(climate.winter)basiliqueSnowBanks(T,draw,kit.treads);
  if(climate.season==='autumn')frontenacLeafLitter(layout,kit);
  frontenacLighting(layout,kit,day,climate.weather==='coastal-wind');
  const cut=new T.Group();cut.name='frontenac-cutaway';root.add(cut);
  const main=draw.build(root),caps=lids.build(cut);
  for(const g of profiles.values())g.dispose();
  return {wallBands,inventory,beaconSites,lampSites,triangles:main.triangles+caps.triangles,
    staticDraws:main.draws+caps.draws,cutaway(on){cut.visible=!on;}};
}

// Channels describe the lower street, the dig and the terrace independently.
// Snow is blended into the walking material in world space. The middle of a
// traffic lane stays worn through while irregular banks collect at each edge.
function frontenacLighting(layout,{T,k,lampSites},day,looseSnow){
  function chart(scale,bg,paint){
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=128*scale;
    const ctx=canvas.getContext('2d');ctx.scale(scale,scale);
    ctx.fillStyle=bg;ctx.fillRect(0,0,128,128);
    paint(ctx);
    const t=new T.CanvasTexture(canvas);t.flipY=false;
    return t;
  }
  const contact=chart(12,'#fff',ctx=>{
    ctx.lineCap='round';
    function line([x,y,z],[X,,Z],width){
      const shade=y< -4?'0,255,255':y<3?'255,0,255':'255,255,0';
      for(const [falloff,alpha] of [[3.64,.08],[1.5,.13],[.64,.18],[.31,.23],[.14,.34],[.05,.52]]){
        ctx.beginPath();ctx.moveTo(x,z);ctx.lineTo(X,Z);
        ctx.strokeStyle='rgba('+shade+','+alpha+')';ctx.lineWidth=width+falloff;ctx.stroke();
      }
    }
    for(const w of layout.walls)line(w.a,w.b,w.depth);
    for(const [x,y,z,r] of layout.kiosks){
      line([x+2.7,y,z-4.4],[x+4.4,y,z-5.2],1.73*r);
    }
    for(const {position:[x,y,z],size:[w,,d]} of layout.props){
      const u=Math.max(0,(w-d)*.5),v=Math.max(0,(d-w)*.5);
      line([x-u,y,z-v],[x+u,y,z+v],Math.min(w,d));
    }
  });
  const light=chart(5,'#000',ctx=>{
    ctx.globalCompositeOperation='lighter';
    for(const {x,y,z} of lampSites){
      const r=y>10?8.5:5.6;
      const c=y< -1?'255,0,0':y<6?'0,255,0':'0,0,255';
      const g=ctx.createRadialGradient(x,z,0,x,z,r);
      for(const [t,p] of [[0,.82],[.19,.56],[.47,.22],[.78,.05],[1,0]])g.addColorStop(t,'rgba('+c+','+p+')');
      ctx.fillStyle=g;ctx.fillRect(x-r,z-r,2*r,2*r);
    }
  });
  const frost=looseSnow&&chart(8,'#000',ctx=>{
    let seed=1901;
    const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    ctx.globalCompositeOperation='lighter';
    const drift=(x,z,r,s,angle,alpha)=>{
      ctx.save();ctx.translate(x,z);ctx.rotate(angle);ctx.scale(r,s);
      const g=ctx.createRadialGradient(0,0,0,0,0,1);
      g.addColorStop(0,'rgba(255,255,255,'+alpha+')');g.addColorStop(1,'rgba(255,255,255,0)');
      ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore();
    };
    for(const w of layout.walls){
      const {a,b}=w,angle=Math.atan2(b[2]-a[2],b[0]-a[0]),length=Math.hypot(b[2]-a[2],b[0]-a[0]);
      if(w.kind==='tunnel')continue;
      for(let i=0;i<length;i+=.61){
        const t=i/length;
        drift(a[0]+t*(b[0]-a[0]),a[2]+t*(b[2]-a[2]),1+random()*4,.47+random()*2.6,angle,.4);
      }
    }
    for(let i=0;i<2200;i++)drift(random()*96,random()*116,.5+random()*2,.21+random()*1.32,-.45,.41+random()*.36);
  });
  if(frost)frost.wrapS=frost.wrapT=T.RepeatWrapping;
  const floors=new Set([k.flagstone,k.deck,k.cobble]);
  for(const m of [...floors,k.pavement,k.limestone,k.darkStone,k.marble,k.cellarFloor,k.cellar,k.cedar,k.brick,k.wood]){
    const previous=m.onBeforeCompile.bind(m),key=m.customProgramCacheKey(),powder=looseSnow&&floors.has(m);
    m.customProgramCacheKey=()=>key+'-frontenac-'+powder;
    m.onBeforeCompile=(s,r)=>{
      previous(s,r);
      Object.assign(s.uniforms,{ftShadow:{value:contact},ftLight:{value:light},ftDusk:{value:1-day}});
      if(powder)Object.assign(s.uniforms,{ftFrost:{value:frost},ftSnow:{value:k.snow.normalMap}});
      s.vertexShader='varying vec3 ftPoint;\n'+s.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\nftPoint=(modelMatrix*vec4(transformed,1.)).xyz;');
      s.fragmentShader='varying vec3 ftPoint; uniform sampler2D ftShadow,ftLight,ftFrost,ftSnow; uniform float ftDusk;\n'+
        s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
          vec3 ft=ftPoint;
          vec2 st=ft.xz/128.;
          vec3 level=mix(vec3(1.,0.,0.),vec3(0.,1.,0.),smoothstep(-4.75,-3.25,ft.y));
          level=mix(level,vec3(0.,0.,1.),smoothstep(2.6,4.4,ft.y));
          float flatY=abs(normalize(cross(dFdx(ft),dFdy(ft))).y);
          float occ=dot(texture2D(ftShadow,st).rgb,level);
          float glow=dot(texture2D(ftLight,st).rgb,level);
          float vault=step(ft.y,4.82)*step(46.99,ft.x)*step(ft.x,79.)*step(47.,ft.z)*step(ft.z,78.);
          float room=step(67.9,ft.x)*step(ft.x,94.1)*step(ft.z,38.1)*step(13.95,ft.z)*step(ft.y,13.6);
          float base=min(min(abs(ft.y+7.),abs(ft.y+1.5)),min(abs(ft.y-5.5),min(abs(ft.y-6.),abs(ft.y-6.5))));
          ${powder?`
          float wetEdge=texture2D(ftFrost,st).r;
          float flakes=texture2D(ftFrost,ft.xz*.025+vec2(.172,.54)).r;
          vec2 grain=texture2D(ftSnow,ft.xz*.36).rg-.5;
          float crust=texture2D(ftFrost,ft.xz*.137).r;
          float mask=wetEdge+.24*flakes+.27*crust+.06*sin(ft.x*3.7+ft.z*1.93)+1.74*grain.x;
          float powder=smoothstep(.36,.68,mask)*flatY*(1.-room)*(1.-vault)*(1.-step(8.,ft.y));
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.79,.88,.99)*(.91+.57*grain.y),powder);
          `:''}
          diffuseColor.rgb*=mix(1.,max(.15,occ),flatY*(1.-smoothstep(.04,.51,base)));
          diffuseColor.rgb*=1.-.53*vault-.29*room;
          float lamps=glow*(.18+1.05*ftDusk+.94*room+.77*vault)+glow*glow*.81;
          totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.51,.17)*lamps*(1.-smoothstep(7.5,12.8,ft.y));`);
      if(powder)s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>',
        '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.91,powder);');
    };
  }
}

// Windblown pockets follow the actual board tops and stone nosings. Leave
// the centre of each route, the kiosks and the underground passages clear.
function frontenacLeafLitter(layout,{T,draw,treads,note}){
  const sheet=document.createElement('canvas');sheet.width=512;sheet.height=128;
  const c=sheet.getContext('2d');
  const shape=new Path2D('M0 32L-31 41L-26 28L-56 10L-46 5L-53 -21L-30 -14L-27 -26L-14 -14L-21 -46L-11 -39L0 -58L11 -39L21 -46L14 -14L27 -26L30 -14L53 -21L46 5L56 10L26 28L31 41Z');
  const veins=new Path2D('M2 59L0 14V-44M-42 -7L0 20L42 -7M-21 34L0 25L21 34');
  for(const [i,color] of ['#b64c18','#ef9b22','#a5280d','#d7a236'].entries()){
    c.save();c.translate(64+128*i,64);c.fillStyle=color;c.fill(shape);
    c.strokeStyle='#692c14';c.lineWidth=3;c.stroke(veins);c.restore();
  }
  const map=new T.CanvasTexture(sheet);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  const leaf=new T.MeshStandardMaterial({name:'frimas-feuilles',map,alphaTest:.34,vertexColors:true,roughness:.86});
  let seed=1841;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  function drop(f,x,y,z,r){
    if(x<f.x0+.16||x>f.x1-.16||z<f.z0+.16||z>f.z1-.16||layout.at(x,z)!==f)return;
    if(layout.shelters.some(s=>x>s.min[0]&&x<s.max[0]&&z>s.min[2]&&z<s.max[2]&&s.max[1]>y))return;
    const angle=rand()*Math.PI*2,a=Math.cos(angle)*r,b=Math.sin(angle)*r,u=Math.floor(rand()*4)/4;
    const h=y+.005+.007*rand(),p=(i,j)=>[x+i*a-j*b,h+.002*i,z+i*b+j*a];
    draw.polygon(leaf,[p(-1,-1),p(-1,1),p(1,1),p(1,-1)],[0,1,0],.55+.51*rand(),
      [[u,0],[u,1],[u+.25,1],[u+.25,0]]);
    note('fallen-maple');
  }
  for(const f of layout.floors){
    if(f.ya!==f.yb||f.ceiling)continue;
    const w=f.x1-f.x0,d=f.z1-f.z0,h=f.ya+(f.id==='dufferin'?.022:0);
    for(let i=0;i<(w+d)*1.3;i++){
      const x=f.x0+(i%2?w*rand():i%4===0?.6:w-.6);
      const z=f.z0+(i%2?(i%4===1?.6:d-.6):d*rand());
      for(let j=0;j<9;j++)drop(f,x+(rand()-.5)*2.8,h,z+(rand()-.5)*2.8,.044+rand()*.079);
    }
  }
  for(const {f,y,z,step} of treads)for(let j=0;j<5;j++){
    const offset=.24+rand()**2*1.34;
    drop(f,j%2?f.x0+offset:f.x1-offset,y,z+step*(.36+rand()*.28),.04+rand()*.048);
  }
}

export { buildFrontenacArt };
