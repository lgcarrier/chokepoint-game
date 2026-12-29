import { createKowloonMaterials } from './kowloon-materials.js';
import { createNocturneBatches } from '../../shared/nocturne-art.js';
import { kowloonSigns } from './kowloon-neon.js';
import { dressKowloonBuildings, dressKowloonStation } from './kowloon-buildings.js';
import { dressKowloonProps } from './kowloon-props.js';
import { dressKowloonInteriors } from './kowloon-interiors.js';
import { dressKowloonDistrict, kowloonWicking } from './kowloon-district.js';
import { kowloonIrradiance } from './kowloon-environment.js';

// All structural solids, stairs, railings and their trim follow the same
// end points as the collision survey. The upper batch lifts for the plan view.
function kowloonFrame(a,b,batch){
  const dx=b[0]-a[0],dz=b[2]-a[2],len=Math.hypot(dx,dz),nx=dz/len,nz=-dx/len;
  const q=(u,v,t=0)=>[a[0]-nz*u+nx*t,a[1]+(b[1]-a[1])*u/len+v,a[2]+nx*u+nz*t];
  function slab(mat,l,r,y,Y,d,D,shade=1){
    for(const [t,s] of [[d,-1],[D,1]])
      batch.polygon(mat,[q(l,y,t),q(r,y,t),q(r,Y,t),q(l,Y,t)],[s*nx,0,s*nz],shade);
    for(const [u,s] of [[l,-1],[r,1]])
      batch.polygon(mat,[q(u,y,d),q(u,y,D),q(u,Y,D),q(u,Y,d)],[-s*nz,0,s*nx],shade*.87);
    for(const [v,s] of [[y,-1],[Y,1]])
      batch.polygon(mat,[q(l,v,d),q(r,v,d),q(r,v,D),q(l,v,D)],[0,s,0],shade);
  }
  return {q,slab,len};
}
function kowloonStructure(ctx){
  const {draw,high,kit:k,layout,wallBands,cuboid,shadow}=ctx,{polygon,beam,box}=draw;
  const up=[0,1,0],down=[0,-1,0];
  for(const w of layout.walls){
    const {id,a,b,kind,height:h,depth}=w,d=depth*.5;
    const {len,q,slab}=kowloonFrame(a,b,draw);
    const upper=kowloonFrame(a,b,high).slab;
    const ceramic=kind==='station'||kind==='arcade'||kind==='tile';
    const mat=ceramic?k.tile:k.concrete;
    for(const {quad,normal} of w.returns)polygon(k.concrete,quad,normal,.76);
    // One stone batch covers the inside, outside, cap and both jamb returns.
    // Sloping strips keep a vertical 35 cm section along the entire flight.
    slab(k.stone,-.005,len+.005,0,.35,-d-.027,d+.027);
    wallBands.push({wall:id,height:.35,ends:[a,b],length:len});
    if(w.rail){
      for(const v of [.44,h-.20,h])slab(k.iron,0,len,v,v+.04,-.058,.058);
      for(let i=0;i<=w.rail.n;i++){
        const u=len*i/w.rail.n,post=i%w.rail.stride===0||i===w.rail.n;
        beam(k.steel,q(u,.33),q(u,h+.04),post?.092:.035);
        if(post)slab(k.iron,u-.068,u+.068,.35,.49,-.068,.068);
      }
      slab(k.chrome,0,len,h+.04,h+.06,-.058,.058);
      continue;
    }
    const cut=kind==='shop'?4.15:kind==='arcade'?1.46:h;
    slab(mat,0,len,.35,cut,-d,d);
    if(h>cut)upper(mat,0,len,cut,h,-d,d);
    if(ceramic){
      slab(k.glaze,0,len,.35,.92,-d-.012,d+.012);
      slab(k.chrome,0,len,.92,.945,-d-.015,d+.015);
      (kind==='arcade'?upper:slab)(k.glaze,0,len,3.35,3.72,-d-.013,d+.013);
    }
    if(kind!=='shop'){
      (cut<h?upper:slab)(ceramic?k.glaze:k.stone,-.01,len+.01,h-.1,h+.033,-d-.047,d+.047);
    }
    if(kind==='stair'||kind==='tile'){
      const side=w.inward[0]*(b[2]-a[2])/len-w.inward[2]*(b[0]-a[0])/len;
      const at=(u,v,t)=>q(u,v,t*side);
      beam(k.chrome,at(.04,.99,d+.126),at(len-.04,.99,d+.126),.064);
      const n=Math.ceil(len/1.65);
      for(let j=0;j<=n;j++){
        const u=.09+(len-.18)*j/n;
        beam(k.steel,at(u,.83,d),at(u,.98,d+.126),.042);
      }
    }
  }
  for(const f of layout.floors){
    const {x0,x1,z0,z1,ya,yb,id}=f;
    const elevated=f.zone==='mid_overhead_catwalk',station=f.surface==='subway_tile_reverb';
    const mat=f.surface==='wet_market_tile_reverb'||station?k.floor:f.surface==='wet_asphalt'?k.road:
      f.surface==='hollow_steel_catwalk'?k.steel:k.paving;
    const batch=id==='night-market'?high:draw;
    if(elevated&&id!=='short-steps'){
      polygon(k.deck,f.top,up);
      const frame=kowloonFrame(f.top[0],f.top[3],draw);
      frame.slab(k.iron,0,x1-x0,-.42,-.012,-(z1-z0),0);
      for(const z of [z0,z1]){
        const {len,q,slab}=kowloonFrame([x0,ya,z],[x1,yb,z],draw);
        slab(k.steel,0,len,-.37,-.056,-.095,.095);
        for(const v of [-.413,-.08])slab(k.iron,0,len,v,v+.068,-.18,.18);
        for(let u=.22;u<len;u+=1.05)beam(k.iron,q(u,-.39),q(u,-.04),.061,.28);
      }
      continue;
    }
    if(ya===yb){
      if(id==='night-market'){
        // Only lift the patch directly over the concourse on a survey shot.
        const patch=(mesh,l,t,r,b)=>mesh.polygon(mat,[[l,0,t],[l,0,b],[r,0,b],[r,0,t]],up);
        patch(draw,x0,z0,47,z1);patch(draw,47,73,x1,z1);patch(high,47,z0,x1,73);
      }else batch.polygon(mat,f.top,up);
      continue;
    }
    const horizontal=f.axis==='x',span=horizontal?x1-x0:z1-z0;
    const count=Math.ceil(Math.abs(ya-yb)/.165),step=span/count,rise=(yb-ya)/count;
    const escalator=id==='escalators';
    for(let j=0;j<count;j++){
      const y=ya+j*rise+Math.max(0,rise),edge=step*(rise>0?j:j+1);
      const tread=(u,v,h,H)=>horizontal?[[x0+u,y+h,z0],[x0+v,y+H,z1]]:[[x0,y+h,z0+u],[x1,y+H,z0+v]];
      box(mat,...tread(j*step,(j+1)*step,-Math.abs(rise)-.088,0),.92+.075*Math.sin(j*17)**2);
      box(escalator||station?k.yellow:k.concrete,...tread(edge-.025,edge+.021,-.025,.006),1.28);
      box(k.iron,...tread(edge-.019,edge+.019,-.056,-.025));
      if(escalator)for(let x=x0+.28;x<x1-.28;x+=.085){
        const z=z0+j*step+.019,Z=z0+(j+1)*step-.036;
        polygon(k.iron,[[x,y+.004,z],[x+.018,y+.004,z],[x+.018,y+.004,Z],[x,y+.004,Z]],up,.82);
      }
    }
    if(escalator)for(const x of [x0+.3,x1-.3]){
      const {slab}=kowloonFrame([x,ya,z0],[x,yb,z1],draw);
      slab(k.chrome,.12,span-.12,.045,.87,-.115,.115);
      slab(k.glass,.16,span-.16,.21,.83,-.122,.122);
      slab(k.rubber,.075,span-.075,.87,.957,-.139,.139);
      slab(k.cyan,.16,span-.16,.17,.192,-.125,.125);
    }
  }
  for(const r of layout.roofs){
    if(r.id==='hall')continue;
    high.polygon(k.concrete,r.base,down);
    high.polygon(k.paving,r.top,up);
    for(let i=0;i<4;i++){
      const j=(i+1)%4;
      high.polygon(k.stone,[r.base[i],r.base[j],r.top[j],r.top[i]],[r.base[i][2]-r.base[j][2],0,r.base[j][0]-r.base[i][0]]);
    }
  }
  for(const g of layout.gates){
    const batch=g.h>5?high:draw;
    batch.box(g.h>5?k.tile:k.concrete,g.min,g.max);
    const {slab}=kowloonFrame(g.q(g.lo),g.q(g.hi),batch);
    slab(k.iron,-.07,g.hi-g.lo+.07,3.42,3.65,-.295,.295);
    slab(k.white,.28,g.hi-g.lo-.28,3.401,3.42,-.082,.082);
  }
  for(const p of layout.props.filter(p=>p.kind==='pillar')){
    const [x,y,z]=p.position,h=p.size[1];
    cuboid(k.stone,x,y,z,1.08,.35,1.08);
    cuboid(k.glaze,x,y+.35,z,1.012,1.13,1.012);
    cuboid(k.chrome,x,y+1.48,z,1.029,.035,1.029);
    cuboid(k.tile,x,y+1.515,z,1,h-1.515,1);
    cuboid(k.glaze,x,y+h-.62,z,1.05,.28,1.05);
    cuboid(k.concrete,x,y+h-.36,z,1.19,.36,1.19);
    shadow(x,y,z,1.17,1.17);
  }
}

function kowloonKit(G,layout,options){
  const T=G.THREE,kit=createKowloonMaterials(G),draw=createNocturneBatches(T),high=createNocturneBatches(T);
  const inventory={},lamps=[],wallBands=[],halos=[],models=new Map(),finishes=new Map();
  const cuboid=(mat,x,y,z,w,h,d,shade=1)=>draw.box(mat,[x-w/2,y,z-d/2],[x+w/2,y+h,z+d/2],shade);
  const catalog=new Map(window.portProps.map(e=>[e.id,e]));
  function place(id,x,y,z,yaw,size){
    if(!models.has(id)){
      const obj=window.buildPortInventoryProp(G,catalog.get(id),'industrial');
      const bounds=new T.Box3().setFromObject(obj);
      models.set(id,{obj,center:bounds.getCenter(new T.Vector3()),size:bounds.getSize(new T.Vector3()).toArray(),base:bounds.min.y});
    }
    const {obj,center,size:native,base}=models.get(id);
    const scale=size.map((v,i)=>v/native[i]);
    obj.scale.set(...scale);obj.rotation.y=yaw;
    obj.position.set(x-center.x*scale[0],y-base*scale[1],z-center.z*scale[2]);
    draw.model(obj,m=>{
      if(!m.isMeshStandardMaterial)return m;
      if(!finishes.has(m)){
        const local=m.clone();local.onBeforeCompile=()=>{};local.customProgramCacheKey=()=>'kowloon-inventory';
        finishes.set(m,local);
      }
      return finishes.get(m);
    });
    inventory[id]=(inventory[id]||0)+1;
  }
  const shade=document.createElement('canvas');shade.height=shade.width=128;
  const c=shade.getContext('2d');
  for(let j=0;j<128;j++)for(let i=0;i<128;i++){
    const d=Math.hypot(Math.max(0,Math.abs(i-64)-34),Math.max(0,Math.abs(j-64)-34));
    c.fillStyle='rgba(0,0,0,'+(.69*Math.max(0,1-d/29)**2)+')';c.fillRect(i,j,1,1);
  }
  const contact=new T.MeshBasicMaterial({map:new T.CanvasTexture(shade),transparent:true,depthWrite:false,name:'kowloon-contacts'});
  function shadow(x,y,z,w,d){
    const a=w*.86,b=d*.86,Y=y+.013;
    draw.polygon(contact,[[x-a,Y,z-b],[x+a,Y,z-b],[x+a,Y,z+b],[x-a,Y,z+b]],[0,1,0],1,[[0,0],[1,0],[1,1],[0,1]]);
  }
  return {G,T,layout,kit,draw,high,lamps,inventory,wallBands,cuboid,sign:kowloonSigns(T,draw,high,options),shadow,place,halos,
    glow:(...args)=>halos.push(args)};
}

function buildKowloonArt(G,layout,root){
  const ctx=kowloonKit(G,layout);
  const {draw,high,kit,T,lamps,wallBands,halos,inventory}=ctx;
  kowloonStructure(ctx);
  const lids=new T.Group();lids.name='kowloon-upper-storeys';
  dressKowloonBuildings(ctx,lids);
  dressKowloonProps(ctx);
  dressKowloonStation(ctx);
  dressKowloonArcade(ctx);
  dressKowloonStreet(ctx);
  ctx.lanternShell.dispose();
  dressKowloonInteriors(ctx);
  dressKowloonDistrict(ctx);
  kowloonWicking(ctx);
  kowloonBacklots(ctx);
  const base=draw.build(root),roof=high.build(lids);
  root.add(lids);
  const reflections=ctx.sign.reflections(root,kit.road.normalMap);
  root.traverse(o=>{
    // The housing shell casts the shadow for its glazing and printed details.
    if(o.material?.transparent||o.material?.isMeshBasicMaterial||
       (o.material?.emissiveMap&&o.material.name!=='kowloon-housing-estates')||
       [kit.chrome,kit.paint,kit.yellow,kit.amber,kit.white,kit.pink,kit.cyan].includes(o.material))o.castShadow=false;
  });
  G.visual?.foliage?.install(); // Give plants the same light volume as the railings.
  kowloonIrradiance(T,root,lamps,kit,halos);
  const lampSites=lamps.map(([x,y,z,color,power])=>({x,y,z,color,power:power*.62}));
  return {staticDraws:base.draws+roof.draws+1+Number(reflections>0),triangles:base.triangles+roof.triangles+2*halos.length+reflections,
    wallBands,lampSites,beaconSites:[],inventory,cutaway(enabled){lids.visible=!enabled;}};
}

// Readable at both ends of an aisle. Use the face normal to keep text
// right-reading even on the back of a two-sided hanging board.
function kowloonBoard(batch,k,mat,x,y,z,nx,nz,w,h){
  const pos=(u,v,t)=>[x+nz*u+nx*t,y+v,z-nx*u+nz*t];
  batch.beam(k.iron,pos(-w/2-.052,0,-.056),pos(w/2+.052,0,-.056),.094,h+.094);
  batch.polygon(mat,[pos(-w/2,-h/2,0),pos(w/2,-h/2,0),pos(w/2,h/2,0),pos(-w/2,h/2,0)],
    [nx,0,nz],1,[[0,0],[1,0],[1,1],[0,1]]);
}

function dressKowloonArcade({T,kit:k,draw,high,sign,glow,lamps,cuboid}){
  const {beam,polygon,box}=high;
  const opal=new T.MeshStandardMaterial({name:'kowloon-roof-lights',color:0xffedc1,emissive:0xffdfaa,
    emissiveIntensity:.62+.32*window.CZKowloonClimate.daylight,side:T.DoubleSide,vertexColors:true});
  // Two pitched runs with luminous wired-glass strips and riveted trusses.
  // The underside of the tie beams is the hall's 10.5 m gameplay ceiling.
  for(const side of [-1,1]){
    const q=(u,z,h=0)=>[77.5+side*u,14-.24*u+h,z];
    for(const z of [16,44]){
      polygon(k.concrete,[[77.5,10.45,z],q(0,z),q(13.5,z),[77.5+side*13.5,10.45,z]],[0,0,z===16?-1:1]);
    }
    for(const [l,r,m] of [[0,4.2,k.steel],[4.2,7.7,opal],[7.7,13.97,k.steel]]){
      polygon(m,[q(l,15.68),q(l,44.32),q(r,44.32),q(r,15.68)],[0,1,0]);
      for(let z=15.8;z<=44.3;z+=m===opal?.94:.32)beam(k.iron,q(l,z),q(r,z),.039,.064);
      for(let u=l;u<=r;u+=1.75)beam(k.iron,q(u,15.65,-.055),q(u,44.35,-.055),.088,.15);
    }
    for(const z of [16,19.4,22.8,27.15,31.5,35.85,40.2,44]){
      const tie=u=>[77.5+side*u,10.63,z];
      beam(k.iron,tie(0),tie(13.6),.225,.26);
      beam(k.steel,q(0,z,-.14),q(13.7,z,-.14),.16,.23);
      for(let j=0;j<6;j++){
        const u=j*2.25;
        beam(k.iron,tie(u),q(u,z,-.14),.11);
        beam(k.iron,tie(u),q(u+2.25,z,-.14),.145);
      }
    }
  }
  for(const x of [65,70,74,78,82,86,90]){
    box(k.iron,[x-.08,10.42,16],[x+.08,10.65,44]);
    for(const z of [19.5,25.9,34.3,38.9]){
      const y=7.6+.43*Math.cos(x+z);
      high.beam(k.rubber,[x,y+.32,z],[x,10.59,z],.036);
      const shade=new T.Mesh(new T.LatheGeometry([[.014,.58],[.103,.58],[.103,.43],[.235,.38],[.416,.2],[.492,.04],[.492,0]]
        .map(([r,h])=>new T.Vector2(r,h)),16),k.red);
      shade.position.set(x,y,z);draw.model(shade);shade.geometry.dispose();
      const bulb=new T.Mesh(new T.SphereGeometry(.196,10,7),k.amber);
      bulb.position.set(x,y+.016,z);draw.model(bulb);bulb.geometry.dispose();
      lamps.push([x,y-.21,z,0xffb166,1.72,9.8]);
      glow(x,y-.17,z,0xffb454,2.42);
    }
  }
  for(const [x,n] of [[64,1],[91,-1]])for(let j=0;j<12;j++){
    const z=17.26+2.31*j;
    cuboid(k.iron,x+n*.26,8.24,z,.12,1.89,2.27);
    for(const v of [-.72,0,.72]){
      cuboid(j%5===2?opal:k.glass,x+n*.34,8.35,z+v,.066,1.69,.66,.6);
      cuboid(k.iron,x+n*.39,9.46,z+v,.042,.046,.67);
    }
    cuboid(k.chrome,x+n*.335,8.17,z,.24,.075,2.28);
  }
  const signs=[['鮮魚檔','cyan'],['蔬菜部','amber'],['水果檔','pink']];
  for(const [i,x] of [70,78,86].entries()){
    const mat=sign(...signs[i]);
    for(const z of [28.65,36.92]){
      for(const s of [-1,1]){
        kowloonBoard(draw,k,mat,x,7.15,z+.103*s,0,s,2.41,.79);
        high.beam(k.iron,[x+s*.9,7.58,z],[x+s*.9,10.55,z],.032);
      }
    }
  }
  // The central column can briefly screen the exit board on the way in.
  kowloonBoard(draw,k,sign('← 天橋','cyan'),70,5.36,32.086,0,1,.95,.307);
  // South entrance marquee, loading shutter rails and guide lights.
  for(const [x,z,nx,nz,legend] of [[79,44.36,0,1,'九龍街市'],[63.64,37,-1,0,'街市入口'],[63.64,19.5,-1,0,'上落貨區']]){
    kowloonBoard(high,k,sign(legend,'pink'),x,8.54,z,nx,nz,4.57,1.38);
    lamps.push([x+nx*.63,7.4,z+nz*.63,0xff3785,1.54,9]);
    for(const s of [-1,1]){
      const X=x+nz*2.15*s,Z=z+nx*2.15*s;
      high.beam(k.steel,[X,4,Z],[X,7.6,Z],.13);
      high.beam(k.white,[X,6.1,Z],[X,7.34,Z],.06);
    }
  }
}

function dressKowloonStreet(ctx){
  const {T,kit:k,layout,draw,high,sign,glow,shadow,lamps,cuboid:c}=ctx;
  const {beam,polygon}=draw;
  const board=(...args)=>kowloonBoard(draw,k,...args);
  // Mount the blade lights and the flyover's lettering on built structure.
  function light(x,y,z,rgb,power=1,r=9,size=1.6){
    lamps.push([x,y,z,rgb,power,r]);glow(x,y,z,rgb,size);
  }
  const ice=0x71deff,gold=0xffba6a,rose=0xff328c;
  for(const [x,z,y,color,dir] of [
    [36.04,82.39,0,gold,1],[54.52,82.39,0,ice,-1],[24.4,90,0,gold,1],[64.5,91,0,gold,-1],
    [15.9,56.4,0,gold,1],[21.97,56.4,0,ice,-1],[22.4,62.35,0,gold,1],[15.45,76.22,0,rose,-1],
    [16.8,43.63,4.5,gold,1],[21.25,43.67,4.5,gold,-1],[27.97,24.45,4.5,ice,-1],
    [39,24.69,4,gold,1],[48.55,21.46,4,ice,-1],[58.9,29.63,4,gold,-1],
    [75.36,53.46,0,rose,1],[83.24,53.43,0,ice,-1],[56.33,81.89,0,ice,1],
    [49.8,50.13,0,ice,1],[56,69.6,0,rose,-1],[55.8,48.2,0,gold,-1]]){
    const top=y+4.45,X=x+1.45*dir;
    c(k.iron,x,y,z,.144,4.43,.144);c(k.steel,x,y,z,.207,.78,.207);
    beam(k.steel,[x,top-.04,z],[X,top+.18,z],.088);
    beam(k.steel,[x,top-.56,z],[x+.74*dir,top+.07,z],.046);
    c(k.iron,X,top,z,.93,.185,.368);c(color===ice?k.white:k.amber,X,top-.052,z,.815,.064,.285);
    light(X,top-.19,z,color,2,12,2.14);
  }
  // Crossing stripes, double kerb lines, drains and the traffic signal pair.
  for(const x of [26.1,40,51.5,58.45])for(let j=0;j<7;j++){
    c(k.paint,x,.004,83+j*.77,x===26.1?3.1:3.9,.006,.42,.72+.17*Math.sin(j*61));
  }
  for(let j=0;j<9;j++)c(k.paint,28+j*4.17,.005,90.3,2.34,.006,.147,.83);
  for(const z of [94.75,95.02])c(k.yellow,44.5,.006,z,39.8,.006,.13);
  for(const x of [11.3,11.56,26.5,26.76])c(k.yellow,x,.005,69,.14,.006,25);
  for(const x of [40.3,47.1])for(let j=0;j<7;j++){
    const z=54.9+j*3.8;
    c(k.iron,x,.004,z,.335,.009,3.78,.63);
    for(let i=0;i<26;i++){
      const v=z-1.86+i*.146;
      polygon(k.steel,[[x-.155,.019,v],[x+.155,.019,v],[x+.155,.019,v+.058],[x-.155,.019,v+.058]],[0,1,0]);
    }
  }
  for(const x of [28.55,61.6]){
    c(k.iron,x,0,82.28,.108,3.15,.108);
    c(k.rubber,x,2.15,82.32,.36,1.05,.23);
    for(let i=0;i<3;i++){
      const lens=new T.Mesh(new T.CylinderGeometry(.126,.126,.055,16),i===2?k.red:k.iron);
      lens.rotation.x=Math.PI/2;lens.position.set(x,2.38+.3*i,82.45);draw.model(lens);lens.geometry.dispose();
      c(k.iron,x,2.51+.3*i,82.515,.316,.038,.245);
    }
    glow(x,2.98,82.522,0xff2211,.69);
  }

  // Give the entrance a deep frame and distinguish it from the subway stairs.
  for(const [x,z,nx,nz,y,w,text,tone] of [
    [44.5,82.34,0,1,4.39,5.4,'九龍夜市','pink'],[44.5,81.65,0,-1,4.39,5.4,'彌敦道','cyan'],
    [58.5,82.32,0,1,3.15,4.57,'地下鐵路 ↓','cyan'],[52.5,49.64,0,-1,3.18,4.5,'地下鐵路 ↓','cyan'],
    [45.5,34.23,0,1,3.14,4.26,'北站 ↑','cyan'],[45.5,40.32,0,1,4.24,4.82,'廟街夜市','pink'],
    [19,44.24,0,1,7.62,4.5,'Ａ 市集','amber'],[34.28,37,1,0,7.52,3.89,'Ａ 天橋','cyan'],
    [79,56.25,0,1,3.2,5.73,'街市出口','cyan']]){
    board(sign(text,tone),x,y,z,nx,nz,w,1.05);
    for(const side of [-1,1]){
      const X=x-nx*.13+nz*side*(w*.5-.065),Z=z-nz*.13-nx*side*(w*.5-.065);
      const base=z===82.34||z===81.65?3.60:x===34.28?4.5:x===19?4.5:z===40.32?3.78:0;
      if(z===34.23){beam(k.iron,[X,y+.51,Z],[X,3.78,Z],.064);continue;}
      beam(k.iron,[X,base,Z],[X,y+.49,Z],.128);
    }
    light(x+nx*.33,y-.46,z+nz*.33,tone==='pink'?rose:tone==='amber'?gold:ice,1.8,11,2.1);
  }
  // A pair of dry light troughs underneath the steel footbridge.
  for(let x=40.4;x<56;x+=1.6){
    c(k.iron,x,3.542,37,.124,.245,5.95);
    c(k.steel,x,3.52,37,.225,.036,5.97);
  }
  for(const x of [42.75,48.98,53.95]){
    c(k.iron,x,3.41,37,.31,.17,4.53);
    c(k.white,x,3.37,37,.179,.052,4.36);
    light(x,3.26,37,0xb0edff,1.66,7,1.3);
  }
  for(let i=0;i<8;i++)for(const z of [34,40]){
    const x=35.64+i*3.74;
    if(z===40&&x>=37&&x<=40)continue;
    const base=x<37?4.2+(37-x)*.1:x>62?4.2-(x-62)*.1:4.2;
    c(k.iron,x,base,z,.162,5.64-base,.162);
    c(k.white,x,5.64,z,.188,.16,.188);
    c(k.iron,x,5.8,z,.202,.045,.202);
    light(x,5.72,z,z===34?ice:gold,.77,6,1.02);
  }
  for(let i=1;i<14;i++){
    const x=34.75+2*i,y=x<37?4.2+(37-x)*.1:x>62?4.2-(x-62)*.1:4.2;
    c(k.iron,x,y+.003,37,.032,.005,5.65);
    for(const z of [34.35,39.65])if(x>37&&x<62)c(k.yellow,x,y+.004,z,1.65,.006,.104);
  }
  for(const [x0,x1,z0,z1,h0,h1] of [[43,48,22,34,4,0],[17,21,44,56,4.5,0],[76,82,44,53,4,0],
    [50,55,50,62,0,-4.5],[56,61,73,82,-4.5,0],[76,82,56,67,0,-4.5],[37,40,40,52,4.2,0]]){
    for(const f of [.16,.5,.84])for(const s of [-1,1]){
      const X=s<0?x0+.268:x1-.268,Y=h0+(h1-h0)*f,Z=z0+(z1-z0)*f;
      if(x0===37&&s>0)continue;
      c(k.iron,X,Y+.46,Z,.065,.24,.58);
      c(k.white,X-s*.038,Y+.52,Z,.021,.094,.442);
      light(X-s*.08,Y+.59,Z,h0<0||h1<0?ice:gold,.58,5,.66);
    }
  }
  // The hoist house screens A Short. Each face gets a maintenance grille,
  // louvred intakes, drains and a run of refrigerant lines above the plinth.
  for(const s of [-1,1])for(let i=0;i<6;i++){
    const x=28+.352*s,z=25.9+2.43*i;
    c(k.steel,x,4.97,z,.105,1.01,2.06);
    c(k.iron,x+s*.058,5.06,z,.037,.82,1.86);
    for(let j=0;j<10;j++)c(k.chrome,x+s*.092,5.11+j*.076,z,.056,.021,1.81);
    c(k.yellow,x+s*.115,5.7,z+.74,.042,.11,.19);
  }
  // Weathered ground lettering with a clear path around each objective.
  if(window.__CHOKEPOINT_MAP?.variant!=='hostage'){
    for(const [name,x,y,z] of [['A',23,4.5,32.1],['B',74.4,4,26]]){
      if(name==='A' && window.__CHOKEPOINT_MAP?.group==='solo')continue;
      const canvas=document.createElement('canvas');canvas.width=canvas.height=512;
      const g=canvas.getContext('2d');g.fillStyle='#e33a26';g.font='bold 430px Arial';
      g.textAlign='center';g.fillText(name,256,394);g.fillRect(90,417,332,21);
      let seed=404;
      for(let i=0;i<7000;i++){
        seed=(Math.imul(seed,1664525)+1013904223)>>>0;
        g.clearRect(seed&511,(seed>>>10)&511,1+((seed>>>21)&3),1);
      }
      const map=new T.CanvasTexture(canvas);map.anisotropy=8;map.colorSpace=T.SRGBColorSpace;
      const mat=new T.MeshStandardMaterial({name:'kowloon-paint-'+name,map,alphaTest:.43,roughness:.58,emissive:0x430604});
      const corners=[[0,0],[1,0],[1,1],[0,1]];
      polygon(mat,corners.map(([u,v])=>[x+(u-.5)*5,y+.011,z+(.5-v)*5]),[0,1,0],1,corners);
    }
  }
  // Run electrical bundles over the street, with red festival lanterns
  // hung at the low point of each span. Nothing crosses the playable hull.
  for(const [x0,x1,z,y] of [[35,57.7,56,7.9],[35,57.7,67,6.8],[35,62,78,7.6],[10,28,61,9],[10,28,73,6.2],
    [24,65,87,9.9],[24,65,93,11],[7,34,26.1,14.2],[7,34,31.6,11.2]]){
    // The lantern run over A ends on a bracket at the parapet.
    if(x0===7){
      high.beam(k.steel,[34,5.9,z+1.7],[34,y+.62,z+1.7],.096);
      high.beam(k.iron,[34,y+.29,z+1.59],[34,y+.29,z+2.24],.066);
    }
    for(const wire of [0,1,2]){
      const q=t=>[x0+t*(x1-x0),y+(z===56?2.56:0)+.27*wire-(1.39+.2*wire)*4*t*(1-t),z+.23*wire+1.7*t];
      for(let j=0;j<20;j++)high.beam(k.rubber,q(j/20),q((j+1)/20),wire?.022:.046);
      if(wire||z===93)continue;
      for(let j=1;j<8;j++){
        const [X,Y,Z]=q(j/8);
        const cord=.21+.19*(j%2);
        high.beam(k.iron,[X,Y,Z],[X,Y-cord,Z],.031);
        ctx.lantern(X,Y-cord-.34,Z,high,j%3===0);
        lamps.push([X,Y-cord-.34,Z,j%3?0xff4211:gold,.86,8]);
      }
    }
  }
}

// A lower delivery road links the backs of the shops. Keep it outside the
// playable network, stopping its paving exactly at every shaft and flight.
function kowloonBacklots({kit:k,layout,high,draw,sign,cuboid:c,lamps,glow}){
  const xcuts=[...new Set([-45,145,...layout.floors.flatMap(f=>[f.x0,f.x1])])].sort((a,b)=>a-b);
  const zcuts=[...new Set([-45,145,...layout.floors.flatMap(f=>[f.z0,f.z1])])].sort((a,b)=>a-b);
  for(let i=1;i<xcuts.length;i++)for(let j=1;j<zcuts.length;j++){
    const x=xcuts[i-1],X=xcuts[i],z=zcuts[j-1],Z=zcuts[j];
    const f=layout.at((x+X)/2,(z+Z)/2);
    if(f&&(f.ya<.1||f.yb<.1))continue;
    high.polygon(k.road,[[x,-.05,z],[x,-.05,Z],[X,-.05,Z],[X,-.05,z]],[0,1,0]);
  }
  for(const f of layout.floors.filter(f=>['service','long-steps','short-steps','upper-exit','terrace-steps'].includes(f.id))){
    for(const [i,j] of [[0,1],[2,3]]){
      const a=f.top[i],b=f.top[j];
      high.polygon(k.concrete,[a,b,[b[0],-.07,b[2]],[a[0],-.07,a[2]]],[i?1:-1,0,0]);
    }
  }
  for(const x of [36,59.4]){
    high.box(k.concrete,[x-.47,-.08,34.25],[x+.47,3.57,39.75]);
    high.box(k.stone,[x-.5,-.06,34.21],[x+.5,.35,39.79]);
    high.box(k.steel,[x-.65,3.46,34.05],[x+.65,3.79,39.95]);
  }
  for(const z of [41.3,46.1]){
    high.box(k.yellow,[56.3,-.045,z],[75.75,-.036,z+.128]);
    high.box(k.stone,[57,-.047,z+.15],[75.7,.064,z+.43]);
  }
  for(let j=0;j<6;j++)high.box(k.paint,[57+j*3,-.044,44.7],[58.82+j*3,-.034,44.78]);
  for(const x of [66.2,73.6])for(let i=0;i<8;i++){
    const z=47.5+2.28*i;
    high.box(k.yellow,[x,-.047,z],[x+.098,-.033,z+1.81]);
  }
  for(const [x,z] of [[65.2,46.6],[73,59],[59.6,32],[35,50.8]]){
    high.beam(k.steel,[x,0,z],[x,5,z],.127);
    high.beam(k.iron,[x,5,z],[x+1.38,5,z],.15);
    high.box(k.amber,[x+.76,4.82,z-.18],[x+1.5,4.94,z+.18]);
    lamps.push([x+1.1,4.75,z,0xffa356,1.9,10]);
  }

  const placard=(x,y,z,nx,nz,label,tone='amber',w=2.7)=>{
    kowloonBoard(draw,k,sign(label,tone),x,y,z,nx,nz,w,w*.285);
    const color=tone==='cyan'?0x51e9ff:tone==='pink'?0xff4385:0xffb463;
    lamps.push([x+nx*.52,y,z+nz*.52,color,1.34,8]);
    glow(x+nx*.02,y,z+nz*.02,color,w*.6);
  };
  placard(50.9,2.54,82.367,0,1,'地鐵  B →','cyan',4.35);
  placard(38.62,2.54,82.367,0,1,'← A  露台','amber',4.28);
  placard(42.5,1.89,73.327,0,1,'夜市 →','cyan');
  placard(17.8,1.75,62.795,0,1,'A 市集 →');
  placard(19.94,1.61,76.2,0,1,'← A 西街');
  placard(45.34,5.98,17.57,0,-1,'← B    A →','cyan',4.1);
  placard(59.315,5.94,19.95,-1,0,'街市 B →','pink');
  placard(64.37,6.33,25.6,1,0,'← 天橋  北站 →','cyan',4.05);
  placard(63.64,6.13,25.45,-1,0,'← 街市 B','pink',3.9);
  placard(29.04,5.4,43.63,0,-1,'← A','amber',1.9);
  placard(26.42,5.3,43.63,0,-1,'西街 →','cyan',1.9);
  // Transit safety stripes and poster frames at the blind corners.
  for(const id of ['route-board','kiosk','parcel-office','tram-board','dispatch-booth']){
    const w=layout.walls.find(w=>w.id===id);
    const {len,slab}=kowloonFrame(w.a,w.b,draw);
    const d=w.depth/2+.009;
    slab(k.yellow,0,len,.54,.617,-d,d);
    slab(k.yellow,0,len,.674,.704,-d,d);
    for(let u=.17;u<len;u+=2.17)slab(k.stone,u-.07,u+.07,.36,w.height-.114,-d-.022,d+.022);
  }
  for(const [x,z,y,rgb] of [[22,31,8.85,0xffcb80],[14,32,8.5,0xffad5c],[30,36,8.68,0x43d4ff],
    [46.4,11.8,9.66,0x99deff],[62,23,8.39,0xffaf71],[19.4,67,5.37,0xffac61]]){
    const left=x<34?7:x<53?38:56,right=x<34?34:x<53?56:64;
    const line=(u,h)=>high.beam(k.rubber,[u,h,z],[x,y+.28,z],.031);
    if(z===67){line(10,7.44);line(28,7.44);}
    else {
      line(left,y+1.5);
      if(left===56)high.beam(k.steel,[left,4,z],[left,y+1.5,z],.089);
      high.beam(k.steel,[right-.22,y-4.3,z],[right-.22,y+1.08,z],.083);
      line(right-.22,y+1.03);
    }
    c(k.iron,x,y+.05,z,.97,.21,.47);c(k.white,x,y,z,.8,.065,.32);
    lamps.push([x,y-.2,z,rgb,3.37,12]);
    glow(x,y-.19,z,rgb,1.84);
  }
}

export { kowloonKit, buildKowloonArt, kowloonBoard, kowloonFrame };
