import { createCloisterMaterials } from '../../shared/cloister-masonry.js';
import { createNocturneBatches } from '../../shared/nocturne-art.js';

// All static pieces, including the 35 cm plinths, share material batches.
// The salt-stained ashlar, paving, oak and iron come from the coastal abbey.
function buildBastionArt(G,layout,root){
  const T=G.THREE,k=createCloisterMaterials(G),draw=createNocturneBatches(T),lids=createNocturneBatches(T);
  const {polygon,beam,box}=draw,wallBands=[],inventory={},beaconSites=[],lampSites=[];
  const note=id=>inventory[id]=(inventory[id]||0)+1;
  const {sin,cos,PI}=Math,up=[0,1,0],down=[0,-1,0],move=(p,h)=>[p[0],p[1]+h,p[2]];
  const cub=(m,x,y,z,w,h,d,s=1)=>box(m,[x-w/2,y,z-d/2],[x+w/2,y+h,z+d/2],s);
  const XZ=([x,z],y)=>[x,y,z];
  k.limestone.color.setRGB(.94,.91,.89);k.flagstone.color.setRGB(.78,.81,.83);
  k.darkStone.map=k.limestone.map;k.darkStone.normalMap=k.limestone.normalMap;
  k.darkStone.color.setRGB(.31,.34,.36);
  k.wood.color.setHex(0xba8f68);k.iron.color.setHex(0x363737);
  k.lantern.emissiveIntensity=.52+(1-window.CZBastionClimate.daylight)*2.8;
  bastionPatina(T,k,layout);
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
        local.onBeforeCompile=()=>{};local.customProgramCacheKey=()=>'bastion-inventory';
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
  function frame(a,b){
    const len=Math.hypot(b[0]-a[0],b[2]-a[2]),dx=(b[0]-a[0])/len,dz=(b[2]-a[2])/len;
    const q=(u,v=0,t=0)=>[a[0]+dx*u+dz*t,a[1]+(b[1]-a[1])*u/len+v,a[2]+dz*u-dx*t];
    const normal=s=>[s*dz,0,-s*dx];
    function slab(m,l,r,base,top,d,e,shade=1){
      for(const [t,s] of [[d,-1],[e,1]])
        polygon(m,[q(l,base,t),q(r,base,t),q(r,top,t),q(l,top,t)],normal(s),shade,[[l,base],[r,base],[r,top],[l,top]]);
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
  function railing(a,b,h=1.095,iron=k.iron){
    const {q,len}=frame(a,b),n=Math.max(1,Math.round(len/1.66));
    for(let i=0;i<=n;i++){
      const u=len*i/n;
      beam(iron,q(u),q(u,h),.072);
      const p=q(u);
      cub(iron,p[0],p[1]-.018,p[2],.137,.098,.137,.89);
      cub(iron,p[0],p[1]+h-.043,p[2],.098,.079,.098);
      if(i&&len>.65){
        const v=len*(i-1)/n;
        beam(iron,q(v,.1,.016),q(u,h-.04,.016),.033,.042);
        beam(iron,q(v,h-.04,-.016),q(u,.1,-.016),.033,.042);
      }
    }
    for(const y of [.1,.51,h])beam(iron,q(0,y),q(len,y),y===h?.082:.041,.057);
  }
  function slit(q,u,v,d,s,width=.52,height=.76){
    const a=q(u-width/2,v,d),b=q(u+width/2,v,d);
    const {slab}=frame(a,b);
    const block=(m,l,r,h,H,e)=>slab(m,l,r,h,H,Math.min(0,e*s),Math.max(0,e*s));
    block(k.shadow,0,width,0,height,.018);
    block(k.limestone,-.13,width+.13,-.085,.005,.16);
    block(k.limestone,-.12,width+.12,height,height+.15,.09);
    for(const x of [0,width])block(k.cellar,x-.044,x+.044,.005,height,.079);
    for(const f of [.28,.5,.72])block(k.iron,width*f-.014,width*f+.014,0,height,.036);
  }
  function wall(w){
    const {a,b,height:h,kind}=w,d=w.depth*.5,{q,len,slab}=frame(a,b);
    const edge=kind==='battlement',jamb=kind==='jamb',cell=kind==='cell';
    const material=cell?k.cellar:k.limestone;
    slab(material,0,len,0,h,-d,d,cell?.28:kind==='tunnel'?.53:.87);
    slab(k.darkStone,-.012,len+.012,0,.35,-d-.036,d+.036,.96);
    wallBands.push({wall:w.id,height:.35,y:a[1],endY:b[1],length:len});
    if(w.id.includes('-rise-')){
      for(const sign of [-1,1]){
        const a=q(0,.03,sign*d),b=q(len,.03,sign*d);
        polygon(k.limestone,[a,b,[b[0],a[1],b[2]]],[sign,0,0],.86);
      }
    }
    if(kind==='stair'){
      // Carry the outer shell to the underside of the gallery cap.
      for(const s of [-1,1]){
        const a=q(0,h,s*d),b=q(len,h,s*d);
        polygon(k.limestone,[b,a,[b[0],a[1],b[2]]],[s,0,0],.86);
      }
    }
    if(!jamb&&!cell&&kind!=='stair'){
      slab(k.limestone,-.024,len+.024,h-.144,h-.045,-d-.044,d+.044,.72);
      slab(k.limestone,-.044,len+.044,h-.045,h+.067,-d-.083,d+.083,.96);
    }
    if(kind==='rampart'){
      // The ports end on a horizontal bed. The courses above them follow
      // the roof all the way to the taller parapet on the western curve.
      const left=q(0,0,-.427),right=q(len,0,-.427);
      polygon(k.limestone,[left,right,move(right,10-b[1]),move(left,10-a[1])],[0,0,1],.83);
      for(const y of [-.72,-.51])slab(k.limestone,0,len,y,y+.152,-.59,-.411,.81);
      slab(k.limestone,0,len,.926,1.025,-d-.044,d+.044,.72);
      slab(k.limestone,0,len,1.025,1.137,-d-.083,d+.083,.96);
    }
    if(edge&&len<3){
      // A continuous curved crown along the round ends of the fort.
      slab(k.limestone,-.032,len+.032,h+.03,h+.97,-d,d,.94);
      slab(k.limestone,-.041,len+.041,h+.97,h+1.18,-d-.08,d+.08,.96);
    }else if(edge){
      const n=Math.max(1,Math.round(len/3.75));
      for(let j=0;j<n;j++){
        const pitch=len/n,u=(j+.5)*pitch,r=pitch*.38;
        slab(k.limestone,u-r,u+r,h+.035,h+1.01,-d,d,.95);
        slab(k.limestone,u-r-.065,u+r+.065,h+1.01,h+1.18,-d-.07,d+.07,.9);
        for(const s of [-1,1])slit(q,u,h+.14,s*d,s,.61,.64);
      }
    }
    if((kind==='tunnel'||kind==='wall')&&h>2.9&&len>3.5){
      const n=Math.max(1,Math.round(len/5.5));
      for(let j=0;j<n;j++)for(const s of [-1,1])slit(q,len*(j+.5)/n,1.43,s*d,s,.74,1.01);
    }
    if(kind==='pier')slab(k.limestone,-.13,len+.13,h-.24,h,-d-.13,d+.13,.84);
  }
  for(const w of layout.walls)wall(w);
  for(const {a,b} of layout.rails)railing(a,b);
  // Cut arch rings with individual wedge faces and a projecting keystone.
  function arch({a,b,height:h,depth,ring,rise},upper=false){
    const {len,q,slab,normal}=frame(a,b),r=len/2,spring=h-rise,d=depth*.5;
    const n=Math.max(9,Math.ceil(len*2.3))|1;
    const arc=(t,e,k)=>q(r+(r+e)*cos(t),spring+(rise+e)*sin(t),k);
    for(let i=0;i<n;i++){
      const u=i*PI/n,v=(i+1)*PI/n,key=i===(n-1)/2;
      const e=ring+(key?.036:0),f=d+(key?.109:.056),shade=.75+.23*sin(i*13.71+a[0])**2;
      for(const s of [-1,1]){
        polygon(k.limestone,[arc(u,0,s*d),arc(v,0,s*d),q(r+r*cos(v),h+ring,s*d),q(r+r*cos(u),h+ring,s*d)],normal(s),.79);
        polygon(k.limestone,[arc(u+.003,0,s*f),arc(v-.003,0,s*f),arc(v-.003,e,s*f),arc(u+.003,e,s*f)],normal(s),shade);
        polygon(k.cellar,[arc(u,e,s*f),arc(v,e,s*f),arc(v,e,s*d),arc(u,e,s*d)],up,.79);
      }
      polygon(k.limestone,[arc(u,0,-f),arc(u,0,f),arc(v,0,f),arc(v,0,-f)],down,shade*.74);
    }
    slab(k.limestone,0,len,h+ring-.01,h+ring+.06,-d-.044,d+.044,.8);
    for(const l of [-ring,len]){
      if(upper){
        slab(k.limestone,l,l+ring,0,h+ring,-d,d,.86);
        slab(k.darkStone,l-.018,l+ring+.018,0,.35,-d-.04,d+.04);
      }
      slab(k.limestone,l-.09,l+ring+.09,spring-.105,spring,-d-.1,d+.1,.88);
      slab(k.limestone,l-.052,l+ring+.052,spring-.18,spring-.11,-d-.066,d+.066,.76);
    }
    note('cut-arch');
  }
  layout.portals.forEach(v=>arch(v));
  function pavement(f){
    const {surface,id,outline,thickness}=f;
    const top=outline.map(([x,z])=>[x,layout.grade(f,x,z),z]);
    const shade=surface==='water'?.47:surface==='gallery_stone_reverb'?.74:.94;
    const mat=surface==='metal'?k.wood:surface==='concrete'?k.cobble:surface==='water'?k.cellarFloor:k.flagstone;
    if(surface==='metal'){
      const n=Math.round((f.z1-f.z0)/.245),w=f.x1-f.x0;
      for(let j=0;j<n;j++){
        const pitch=(f.z1-f.z0)/n,z=f.z0+pitch*(j+.5);
        cub(k.wood,f.x0+w/2,f.ya-.126,z,w,.126,pitch-.009,.68+.28*sin(j*2.71)**2);
        for(const x of [f.x0+.2,f.x1-.2])cub(k.iron,x,f.ya,z,.032,.009,.034);
      }
      for(const x of [f.x0+.14,f.x0+w/2,f.x1-.14])cub(k.iron,x,f.ya-thickness,f.z0+(f.z1-f.z0)/2,.23,thickness-.11,f.z1-f.z0);
      if(id==='bridge')for(let j=0;j<=5;j++)cub(k.iron,50,4.24,42.6+1.74*j,2.73,.14,.13);
    }else polygon(mat,top,up,shade);
    if(thickness){
      const bottom=top.map(a=>move(a,-thickness)),m=surface==='metal'?k.iron:k.limestone;
      polygon(m,bottom,down,.68);
      for(let i=0;i<top.length;i++){
        const j=(i+1)%top.length,a=top[i],b=top[j];
        polygon(m,[a,b,bottom[j],bottom[i]],[a[2]-b[2],0,b[0]-a[0]],.86);
      }
    }
    if(f.ya!==f.yb&&!f.plane){
      const xAxis=f.axis==='x',lo=xAxis?f.x0:f.z0,hi=xAxis?f.x1:f.z1;
      const dy=f.yb-f.ya,n=Math.ceil(Math.abs(dy)/.143);
      for(let i=0;i<n;i++){
        const a=lo+(hi-lo)*i/n,b=lo+(hi-lo)*(i+1)/n,h=f.ya+dy*(dy>0?i+1:i)/n+.003;
        box(mat,[xAxis?a:f.x0,h-Math.abs(dy/n)-.02,xAxis?f.z0:a],[xAxis?b:f.x1,h,xAxis?f.z1:b],.8+.14*(i%2));
      }
    }
    if(id.includes('-turn-')){
      polygon(k.cellar,top.map(v=>move(v,4.12)),down,.61);
      polygon(k.flagstone,top.map(v=>move(v,4.32)),up,.85);
    }
  }
  layout.floors.forEach(pavement);
  for(const x of [48.7,51.3]){
    const a=[x,4.65,51.3],b=[x,-2,61],s=x<50?-1:1;
    polygon(k.limestone,[a,b,[x,-2,51.3]],[s,0,0],.75);
    cub(k.darkStone,x,-2,56.15,.06,.35,9.7);
  }
  cub(k.limestone,50,-2,51.31,2.6,6.65,.04);cub(k.darkStone,50,-2,51.3,2.6,.35,.095);
  // Grated spillways under the bridge springing. Keep the relief shallow
  // so that the paving at the foot of the flight stays clear.
  function spillway(a,b,sign,height){
    const {len,q,slab,normal}=frame(a,b),r=len/2;
    const spring=height-r;
    arch({a,b,height,depth:.13,ring:.18,rise:r},true);
    const edge=(u,v)=>q(u,v,.033*sign);
    const outline=[edge(0,0),edge(len,0)];
    for(let j=0;j<=16;j++)outline.push(edge(r+r*cos(j*PI/16),spring+r*sin(j*PI/16)));
    polygon(k.shadow,outline,normal(sign),.62);
    for(let j=1;j<10;j++){
      const u=len*j/10,top=spring+Math.sqrt(r*r-(u-r)**2);
      beam(k.iron,q(u,0,.067*sign),q(u,top,.067*sign),.044);
    }
    for(const v of [.49,spring]){
      beam(k.iron,q(0,v,.095*sign),q(len,v,.095*sign),.072,.041);
      for(const u of [r*.4,r,1.6*r])beam(k.bronze,q(u,v,.105*sign),q(u,v,.14*sign),.037);
    }
    slab(k.darkStone,-.25,len+.25,-.16,.08,-.154,.154);
  }
  spillway([49.19,-1.63,51.27],[50.81,-1.63,51.27],1,2.69);
  for(const [x,s] of [[48.7,-1],[51.3,1]]){
    spillway([x,-1.63,52.17],[x,-1.63,54.26],s,2.48);
    beam(k.limestone,[x,4.41,51.31],[x,-1.71,60.24],.19,.23);
    for(let j=0;j<3;j++)cub(k.limestone,x,3.5+.26*j,51.48,.39+.08*j,.256,.44+.1*j,.83);
    // Bronze scale fixed to the submerged corner.
    const z=51.63;
    cub(k.iron,x+.04*s,-1.81,z,.067,3.62,.18);
    for(let j=0;j<35;j++)cub(k.bronze,x+.08*s,-1.73+j*.1,z,.019,.021,j%5?.071:.16);
  }
  for(const y of [1.39,3.41,4.19])cub(k.limestone,50,y,51.24,2.75,.14,.22,.81);
  for(const b of layout.boxes)if(b.id.startsWith('treasury-screen')||b.id.startsWith('vault-partition')||b.id.startsWith('strongroom'))box(k.iron,b.min,b.max);
  // Complete the vault over the playable rooms. Only solid caps are hidden
  // by the survey switch. The same rib mouths remain visible from the court.
  for(const b of layout.roofs){
    const {x0,z0,x1,z1,eave,top}=b;
    if(b.id==='dock-vault'){
      box(k.cellar,[x0,eave,z0],[x1,eave+.22,z1],.64);
      // The new roof joins the two paved shoulders and the inner arcade.
      const [west,,,east]=layout.dockRoof;
      polygon(k.flagstone,layout.dockRoof,up,.88);
      polygon(k.limestone,[west,east,[east[0],top-.24,east[2]],[west[0],top-.24,west[2]]],[0,0,-1],.79);
      continue;
    }
    if(b.id!=='treasury-vault'){
      box(k.cellar,[x0,eave,z0],[x1,top,z1],.68);
      continue;
    }
    lids.box(k.limestone,[x0,eave,z0],[x1,top,z1],.8);
    lids.box(k.flagstone,[x0-.08,top,z0-.08],[x1+.08,top+.11,z1+.08],.94);
    for(const z of [z0,z1])lids.box(k.limestone,[x0-.09,eave-.15,z-.105],[x1+.09,eave+.09,z+.105],.79);
    if(b.id==='treasury-vault')lids.box(k.limestone,[x0,15.13,39.89],[x1,eave,40.06],.83);
    if(!b.id.includes('vault'))continue;
    const xAxis=b.axis==='x',a=xAxis?x0:z0,u=xAxis?x1:z1,r=(xAxis?z1-z0:x1-x0)/2;
    const archPoint=(i,t)=>{
      const v=PI*i/20,y=eave-.83+.82*sin(v),d=r+r*cos(v);
      return xAxis?[t,y,z0+d]:[x0+d,y,t];
    };
    for(let i=0;i<20;i++){
      const p=archPoint(i,a),q=archPoint(i+1,a);
      lids.polygon(k.limestone,[p,q,archPoint(i+1,u),archPoint(i,u)],down,.73);
      for(const t of [a,u]){
        const left=archPoint(i,t),right=archPoint(i+1,t);
        lids.polygon(k.limestone,[left,right,[right[0],eave,right[2]],[left[0],eave,left[2]]],xAxis?[t-a-.1,0,0]:[0,0,t-a-.1],.82);
      }
    }
  }
  // The lower ambulatory is playable. Above, each cell has a recessed oak
  // or iron door, stone sill, balcony floor and a physical front arcade.
  // A single enamel atlas keeps cell numbers and both landings in one batch.
  const tags=document.createElement('canvas');tags.width=1024;tags.height=1024;
  const paint=tags.getContext('2d');
  for(let i=0;i<16;i++){
    const x=(i%4)*256,y=(i>>2)*256;
    paint.fillStyle=i===0?'#8d3727':i===1?'#1d4250':'#223b3d';paint.fillRect(x,y,256,256);
    paint.strokeStyle='#dbb675';paint.lineWidth=6;paint.strokeRect(x+10,y+10,236,236);
    paint.fillStyle='#ffe7b0';paint.font='bold 112px Georgia';paint.textAlign='center';
    paint.fillText(i<2?'IV':String(i-1).padStart(2,'0'),x+128,y+146);
    paint.font='bold 38px Georgia';paint.fillText(i===0?'A':i===1?'B':'♦',x+128,y+210);
    for(const u of [25,231])for(const v of [25,231]){
      paint.beginPath();paint.arc(x+u,y+v,6,0,2*PI);paint.fill();
    }
  }
  const tiles=new T.CanvasTexture(tags);tiles.colorSpace=T.SRGBColorSpace;tiles.anisotropy=8;
  const enamel=new T.MeshStandardMaterial({name:'bastion-enamel',map:tiles,metalness:.24,roughness:.48,side:T.DoubleSide});
  function plaque(q,u,h,depth,sign,size,index){
    const x=index%4*.25+.003,y=.997-(index>>2)*.25,d=size/2;
    const pos=(i,j)=>q(u-i*d*sign,h+d*j,sign*depth);
    const [x0,,z0]=q(0,0),[x1,,z1]=q(1,0);
    polygon(enamel,[pos(-1,1),pos(1,1),pos(1,-1),pos(-1,-1)],[(z1-z0)*sign,0,(x0-x1)*sign],1,
      [[x,y],[x+.244,y],[x+.244,y-.244],[x,y-.244]]);
  }
  function tube(mat,points,r,sides=6){
    const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
    const g=new T.TubeGeometry(path,Math.max(10,points.length*2),r,sides);
    draw.model(new T.Mesh(g,mat));g.dispose();
  }
  const cord=new T.MeshStandardMaterial({name:'bastion-hawser',color:0x947349,roughness:.94});
  function coil(x,y,z,r){
    const pts=[];
    for(let i=0;i<124;i++){
      const t=i*PI/12,R=r*(1-.0049*i);
      pts.push([x+cos(t)*R,y+.029+.012*sin(t*2),z+sin(t)*R*.79]);
    }
    tube(cord,pts,.029);
  }
  // A vaulted soffit and iron tie rods distinguish the usable fourth walk.
  function vaultRibs(a,b,A,B,spring=10.43){
    const q=(t,w,y)=>[(a[0]+(b[0]-a[0])*t)*(1-w)+(A[0]+(B[0]-A[0])*t)*w,y,
      (a[1]+(b[1]-a[1])*t)*(1-w)+(A[1]+(B[1]-A[1])*t)*w];
    const arc=(i,t,drop)=>q(t,.5-.5*cos(i*PI/12),spring+.65*sin(i*PI/12)-drop);
    for(let i=0;i<12;i++){
      for(const [start,end,drop] of [[0,1,0],[0,.062,.115]])
        polygon(k.limestone,[arc(i,start,drop),arc(i,end,drop),arc(i+1,end,drop),arc(i+1,start,drop)],down,drop?.79:.62);
      polygon(k.cellar,[arc(i,.062,0),arc(i,.062,.115),arc(i+1,.062,.115),arc(i+1,.062,0)],up,.63);
    }
    beam(k.iron,q(.027,.09,spring-.06),q(.027,.94,spring-.06),.036);
    for(const w of [.15,.87])beam(k.bronze,q(.027,w-.045,spring-.06),q(.027,w+.045,spring-.06),.075);
  }
  function door(a,b,i,sign){
    const {q,len,slab}=frame(a,b),mid=len/2,width=Math.min(1.33,len*.54),r=width/2;
    const recess=sign*.194,barred=i%4===0;
    function part(mat,l,u,h,H,t,d,shade=1){
      slab(mat,mid+l,mid+u,h,H,recess+t*sign-d*.5,recess+t*sign+d*.5,shade);
    }
    part(k.shadow,-r,r,0,1.98,.005,.045);
    for(const s of [-1,1])part(k.limestone,s*r-.078,s*r+.078,0,1.96,.065,.16,.76);
    part(k.limestone,-r-.17,r+.17,1.94,2.10,.065,.18,.8);
    part(k.darkStone,-r-.16,r+.16,0,.35,.07,.18);
    for(let j=0;j<7;j++){
      const u=-r+.086+j*(width-.172)/7;
      part(barred?k.iron:k.wood,u+.006,barred?u+.039:u+(width-.172)/7-.005,.06,1.927,.057,.065,.58+.32*sin(i*3.3+j*4.11)**2);
    }
    for(const y of [.25,1.04,1.77])part(k.iron,-r+.06,r-.06,y,y+.068,.105,.041);
    if(!barred){
      part(k.bronze,r*.48,r*.72,.87,1.18,.139,.04);
      for(const y of [.28,1.07,1.8])for(const u of [-r+.16,0,r-.16])part(k.bronze,u-.025,u+.025,y-.024,y+.024,.134,.028);
      if(a[1]===8||a[1]===-2){
        plaque(q,mid,1.49,.317,sign,.256,2+(i%14));
        for(const [j,h] of [[0,1.987],[1,2.08],[2,2.146]]){
          const w=r*(1-j*.25);
          part(k.cellar,-w,w,h,h+.072,.11,.14,.91);
        }
        const hoop=Array.from({length:17},(_,i)=>q(mid+r*.62+.085*cos(i*PI/8),.99+.089*sin(i*PI/8),sign*.38));
        tube(k.bronze,hoop,.014);
      }
    }
    if(i%3===1)lamp(q(.35,1.67,sign*.36));
    note(barred?'iron-cell':'oak-cell');
  }
  // West and east casemates are four storeys high. The top tier uses the
  // same floors, railings and jambs as the traversable gallery in the survey.
  for(const [i,{a,b,A,B,kind}] of layout.arcades.entries()){
    const dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz),s=Math.sign((a[0]-A[0])*dz-(a[1]-A[1])*dx);
    const q=t=>[a[0]+dx*t,a[1]+dz*t];
    const landing=i===2||i===9;
    const lintel=top=>{
      const {slab}=frame(XZ(a,top),XZ(b,top));
      slab(k.limestone,-.026,length+.026,-.14,.014,-.399,.399,.88);
      slab(k.limestone,-.038,length+.038,-.23,-.14,-.35,.35,.64);
    };
    function cornice(h,deck){
      lintel(h);
      for(const [y,n] of [[h,up],[h-.23,down]])polygon(deck?k.flagstone:k.limestone,[a,b,B,A].map(p=>XZ(p,y)),n,deck?.93:.58);
    }
    function recessed(y,height){
      const {slab,len}=frame(XZ(A,y),XZ(B,y));
      slab(k.cellar,0,len,0,height,-.16,.16,.36);
      slab(k.darkStone,0,len,0,.35,-.2,.2);
    }
    function balcony(y){
      railing(XZ(q(.235/length),y),XZ(q(1-.235/length),y),.965);
    }
    if(kind!=='stair'){
      if(kind!=='cross'&&!(kind==='low'&&(a[0]===45||b[0]===55)))door(XZ(A,-2),XZ(B,-2),i,s);
      cornice(1.32,false);
      recessed(1.32,3.34);
      door(XZ(A,1.32),XZ(B,1.32),i+7,s);
      arch({a:XZ(q(.31/length),1.32),b:XZ(q(1-.31/length),1.32),height:2.97,depth:.65,ring:.31,rise:1.16},true);
      balcony(1.32);
      if(kind!=='north' || b[0]<=45||a[0]>=55)cornice(4.65,false);
      else lintel(4.34);
    }
    if(kind==='north'||i===0||i===7){
      const side=kind!=='north'||b[0]<=45||a[0]>=55;
      if(side){
        arch({a:XZ(q(.31/length),4.65),b:XZ(q(1-.31/length),4.65),height:3,depth:.58,ring:.31,rise:1.15},true);
        balcony(4.65);
      }
      if(i===0||i===7){
        recessed(4.65,3.35);
        door(XZ(A,4.65),XZ(B,4.65),i+14,s);
        cornice(8,false);
        arch({a:XZ(q(.31/length),8),b:XZ(q(1-.31/length),8),height:3,depth:.58,ring:.31,rise:1.15},true);
        recessed(8,3.35);door(XZ(A,8),XZ(B,8),i+8,s);
        balcony(8);cornice(11.35,true);
      }else{
        // Set the fourth order outside the stair stringers. The diagonal
        // treads and the three usable bridge portals stay clear behind it.
        cub(k.limestone,(a[0]+b[0])/2,7.82,40.36,length+.04,.22,.87,.86);
        cub(k.limestone,(a[0]+b[0])/2,11.23,40.37,length+.04,.14,.94,.97);
        railing([a[0]+.24,8,40.4],[b[0]-.24,8,40.4],.94);
        railing([a[0],11.37,40.37],[b[0],11.37,40.37],.96);
      }
      continue;
    }
    if(kind==='low'||kind==='stair'){
      if(kind==='stair')cornice(4.65,false);
      recessed(4.65,3.35);door(XZ(A,4.65),XZ(B,4.65),i+11,s);
    }else{
      if(kind==='cross')recessed(4.65,3.35);
      door(XZ(A,4.65),XZ(B,4.65),i+14,s);
      arch({a:XZ(q(.31/length),4.65),b:XZ(q(1-.31/length),4.65),height:3,depth:.65,ring:.31,rise:1.17},true);
    }
    balcony(4.65);
    lintel(8);
    polygon(k.limestone,[a,b,B,A].map(p=>XZ(p,7.78)),down,.64);
    vaultRibs(a,b,A,B);
    if(!landing)door(XZ(A,8),XZ(B,8),i+23,s);
    cornice(11.35,true);
    if(kind==='low'||kind==='stair')railing(XZ(a,11.35),XZ(b,11.35),1);
  }
  for(const x of [37,63])cub(k.limestone,x,-2,38.5,.28,6.33,2.84,.77);
  // Masonry on either side of the foot of the long flight. Keep the openings
  // beside the flight clear all the way through to the foot of the steps.
  for(const x of [45.66,54.34]){
    cub(k.cellar,x,-2,58.44,1.42,3.33,.36,.52);
    cub(k.darkStone,x,-2,58.44,1.53,.35,.43);
  }
  cub(k.cellar,50,1.39,58.42,7.59,3.08,.32,.48);
  cub(k.cellar,50,1.99,60.75,7.46,.24,4.53,.63);

  for(const x of [42,58]){
    cub(k.cellar,x,-2,36.97,13,13.35,.06,.41);
    for(let j=-1;j<2;j++){
      const a=x+j*3.66;
      door([a-1.8,8,37.11],[a+1.8,8,37.11],j+2,-1);
    }
  }
  for(const x of [48.45,51.55]){
    const t=x<50?-.055:.055;
    polygon(k.limestone,[[x+t,11.35,30.65],[x+t,11.35,37],[x+t,6.75,37]],[(x-50),0,0],.81);
  }
  polygon(k.cellar,layout.passage.map(p=>XZ(p,2.58)),down,.72);
  // Each port is cut out of the sea wall. The four splayed faces run
  // from the weathered mouth to a smaller barred opening deep in the stone.
  function port(a,b,base,top,visible,phase){
    const {len,q,slab,normal}=frame(XZ(a,0),XZ(b,0)),d=.427;
    const course=(a,b,l,r,v=.8)=>slab(k.limestone,a,b,l,r,-d,d,v);
    if(!visible){
      course(-.036,len+.036,base,top,.82+.08*sin(phase));
      return;
    }
    const n=Math.max(1,Math.round(len/4.5)),pitch=len/n;
    for(let i=0;i<n;i++){
      const u=(i+.5)*pitch,r=.584,l=i*pitch-.038,e=(i+1)*pitch+.038;
      const shade=.81+.064*cos(phase+2.8*i);
      let bottom=base;
      for(const h of [.58,4.38,8.18]){
        if(h<base)continue;
        const v=h+1.07;
        course(l,e,bottom,h,shade);
        bottom=v;
        course(l,u-r,h,v,shade);course(u+r,e,h,v,shade);
        const face=(mat,pts,s)=>polygon(mat,pts,normal(1),s);
        const mouth=[q(u-r,h,d),q(u+r,h,d),q(u+r,v,d),q(u-r,v,d)];
        const back=[q(u-.32,h+.19,-.29),q(u+.32,h+.19,-.29),q(u+.32,v-.19,-.29),q(u-.32,v-.19,-.29)];
        face(k.shadow,back,.16);
        for(let j=0;j<4;j++){
          const next=(j+1)%4;
          face(k.cellar,[mouth[j],mouth[next],back[next],back[j]],j===0?.8:.44);
        }
        slab(k.limestone,u-r-.11,u+r+.11,h-.13,h,-.02,d+.13,.87);
        for(let j=0;j<5;j++){
          const m=u-r-.12+(.28*j);
          slab(k.limestone,m,m+.278,v,v+.235,.35,d+.04+.014*sin(phase+j),.87+.1*sin(j*3+phase));
        }
        for(const off of [-.25,-.083,.083,.25])beam(k.iron,q(u+off,h+.11,-.11),q(u+off,v-.1,-.11),.032);
        beam(k.iron,q(u-.43,h+.49,-.105),q(u+.43,h+.49,-.105),.048);
      }
      course(l,e,bottom,top,shade);
    }
  }
  // The south face shares the same window reveals and projecting courses
  // as the curved ends. The arched entrances replace its bottom row.
  const rim=layout.rim;
  for(let i=0;i<rim.length;i++){
    const a=rim[i],b=rim[(i+1)%rim.length];
    const dock=a[1]>68.99&&b[1]>68.99;
    const {len,slab}=frame(XZ(a,0),XZ(b,0));
    const top=(a[0]+b[0])/2<34?11.85:11.35;
    port(a,b,dock?3.63:-3.4,dock?10:top,i%2===0||len>5,i);
    if(dock){
      slab(k.limestone,-.05,len+.05,3.74,3.93,.40,.61,.86);
      slab(k.limestone,-.05,len+.05,6.6,6.752,.411,.59,.81);
      continue;
    }
    slab(k.darkStone,-.043,len+.043,-3.47,-1.32,-.5,.51);
    for(const y of [-1.31,2.73,6.6,top-.72,top-.51])slab(k.limestone,-.067,len+.067,y,y+.152,.411,.59,.81);
  }
  // Crown above the vaulted stairs. The last few metres of the approach
  // are open to the sky. Only the slab over the treasury can be cut away.
  function cap(points,y){
    const v=points.map(([x,z])=>new T.Vector2(x,z));
    for(const indices of T.ShapeUtils.triangulateShape(v,[]))
      polygon(k.flagstone,indices.map(i=>XZ(points[i],y)),up,.86);
  }
  for(const [side,{inside,back}] of layout.court.entries()){
    const x=u=>side?100-u:u,y=side?11.35:11.85;
    const tail=(side?rim.slice(49):rim.slice(0,17).reverse()).filter(p=>p[1]>56);
    cap([[x(14.63),56],...tail,[x(37),69],[x(37),56]],y);
    cap([[x(34),40],[x(37),40],inside[1],[x(32),40.8]],y);
    for(const u of [19,23.6]){
      const X=x(u),sign=Math.sign(x(21)-X);
      const tri=[[X,8,42],[X,y,36],[X,y,42]];
      for(const d of [-.2,.2])polygon(k.limestone,tri.map(([a,b,c])=>[a+d,b,c]),[sign,0,0],.8);
      cub(k.limestone,X,y-.06,39,.47,1.1,6.09,.88);
      cub(k.limestone,X,y+1.04,39,.61,.14,6.16,.95);
      cub(k.limestone,X,3.58,50.5,.405,7.49,11,.68);
    }
    for(const z of [46.7,51.4,54.6]){
      const base=8*(56-z)/11;
      for(const u of [19.27,23.33])cub(k.limestone,x(u),base,z,.19,10.95-base,.46,.67);
    }
    for(const [u,z,h] of [[21.3,45.1,10.2],[21.3,51.25,7.12],[24,60,3.47],[32,64,3.47],[25.8,43.5,10.5]]){
      beam(k.iron,[x(u),h+.24,z],[x(u),z<56?10.98:4.12,z],.035);
      lamp([x(u),h,z]);
    }
    for(let i=0;i<6;i++){
      cub(k.darkStone,x(13-i*2),-3.4,48,1.998,2.65,3);
      cub(k.limestone,x(13-i*2),-.79,48,1.993,1.05-.09*sin(i*3.21),2.97,.67);
    }
  }
  // Deck fascia, drainage courses, tidal stain and the mooring ladder.
  cub(k.darkStone,50,-3.5,72.25,24,2.48,6.5);
  cub(k.limestone,50,-1.04,72.25,24,.92,6.5,.68);
  cub(k.darkStone,50,-.27,72.25,24.12,.145,6.63,.83);
  for(const x of [49.6,50.4]){
    beam(k.iron,[x,-3,75.77],[x,.31,75.77],.068);
    beam(k.iron,[x,.31,75.77],[x,.31,75.18],.068);
    beam(k.iron,[x,.31,75.18],[x,0,75.18],.068);
  }
  for(let i=0;i<9;i++)beam(k.iron,[49.6,-.34*i,75.75],[50.4,-.34*i,75.75],.04,.065);
  for(const x of [38,62])cub(k.darkStone,x,-.27,72.25,.16,.27,6.63);
  cub(k.darkStone,50,-.27,75.5,24.14,.27,.16);
  for(const x of [38.7,42,45,55,58,61.3]){
    cub(k.iron,x,-1.98,75.6,.32,1.91,.21);
    cub(k.iron,x,-.12,75.65,.42,.09,.28);
  }
  // The tower's curved courses use unwrapped metre UVs so the stone bond
  // runs all the way around the shaft. The lantern gallery has a ribbed lid.
  function watchtower(x,y,z,r){
    const point=(i,h,radius,segments=40)=>[x+radius*cos(i*2*PI/segments),y+h,z+radius*sin(i*2*PI/segments)];
    const ring=(mat,a,b,r0,r1,shade=1)=>{
      for(let i=0;i<40;i++){
        const angle=(i+.5)*PI/20,u=2.97*4*i/40,v=2.97*4*(i+1)/40;
        polygon(mat,[point(i,a,r0),point(i+1,a,r0),point(i+1,b,r1),point(i,b,r1)],
          [cos(angle),r0-r1,sin(angle)],shade,[[u,a],[v,a],[v,b],[u,b]]);
      }
    };
    ring(k.limestone,0,6.87,r,r*.88);
    ring(k.darkStone,0,.35,r+.06,r+.048);
    for(const [h,r0,r1] of [[.35,r+.052,r+.012],[2.8,r-.04,r-.045],[6.26,r-.17,r+.21],[6.52,r+.22,r+.24],[6.76,r+.25,r+.25]]){
      ring(k.limestone,h,h+.23,r0,r1,.86);ring(k.limestone,h+.23,h+.25,r1,r*.88);
    }
    ring(k.cellar,6.96,7.62,r+.17,r+.15);ring(k.limestone,7.62,7.73,r+.22,r+.22);
    ring(k.iron,7.72,7.735,r+.24,.001);
    for(let i=0;i<12;i++){
      beam(k.iron,point(i,7.65,r+.09,12),point(i,9.37,r+.09,12),.115);
      beam(k.iron,point(i,9.34,r+.12,12),point(i+1,9.34,r+.12,12),.15,.17);
      beam(k.bronze,point(i,9.41,r+.45,12),point(i,10.43,.24,12),.051);
      if(i%2===0){
        const a=point(i,3.6,r-.218,12),b=point(i+.39,3.6,r-.218,12);
        const {q,len}=frame(a,b);slit(q,len/2,0,.026,1,.28,1.08);
      }
    }
    ring(k.iron,9.23,9.42,r+.44,r+.51);
    ring(k.cellar,9.42,10.43,r+.51,.24);
    for(let i=0;i<4;i++)ring(k.iron,9.42+.25*i,9.46+.25*i,r+.54-.53*i,r+.45-.53*i,.72);
    lathe(k.iron,x,y+10.36,z,[[.31,0],[.21,.15],[.08,.24],[.024,1.5],[.001,1.56]]);
    lathe(k.bronze,x,y+7.71,z,[[.62,0],[.45,.34],[.35,.42],[.34,1.3],[.01,1.51]]);
    lathe(k.lantern,x,y+8.18,z,[[.36,0],[.36,.72]]);
  }
  function barrel(x,y,z,r,h){
    lathe(k.staves,x,y,z,[[r*.87,0],[r*.94,h*.22],[r,h*.5],[r*.94,h*.78],[r*.87,h]]);
    for(const [a,t] of [[.02,.91],[.19,.97],[.48,1.02],[.77,.97],[.94,.91]])
      lathe(k.iron,x,y+a*h,z,[[r*t,0],[r*t,.055],[r*t-.02,.059]]);
    const head=new T.Mesh(new T.CircleGeometry(r*.87,24),k.caskHead);
    head.rotation.x=-PI/2;head.position.set(x,y+h-.008,z);draw.model(head);head.geometry.dispose();
  }
  for(const {position,size,kind,id} of layout.props){
    const [x,y,z]=position,[w,h,d]=size;
    switch(kind){
      case 'tower':watchtower(x,y,z,w/2);break;
      case 'barrel':barrel(x,y,z,w/2,h);break;
      case 'bollard':prop('bollard_mooring',position,size);break;
      case 'crate':{
        const nx=Math.max(1,Math.round(w/1.38)),nz=Math.max(1,Math.round(d/1.54));
        for(let i=0;i<nx;i++)for(let j=0;j<nz;j++)
          prop('crate_wood',[x+w*((i+.5)/nx-.5),y,z+d*((j+.5)/nz-.5)],[w/nx-.014,h,d/nz-.014]);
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
  // Rippled shallow water over the central flagstones. Cut the shape out
  // around the solid stair base, keeping the playable ledges dry.
  const water=k.water;
  water.transparent=true;water.opacity=.93;water.depthWrite=false;
  water.color.setHex(0x123540);
  water.bumpMap=k.wood.bumpMap.clone();water.bumpMap.repeat.set(.28,.81);water.bumpScale=.11;
  for(const f of layout.floors.filter(f=>f.surface==='water')){
    polygon(water,f.outline.map(p=>XZ(p,-1.949)),up);
  }
  function mark(letter,center){
    const plate=document.createElement('canvas');plate.width=plate.height=768;
    const g=plate.getContext('2d');
    g.textAlign='center';g.textBaseline='middle';g.font='bold 650px Arial';g.fillStyle='#a83629';
    g.fillText(letter,384,407);
    g.globalCompositeOperation='destination-out';
    for(let i=0;i<16000;i++){
      g.fillStyle='rgba(0,0,0,'+(.12+.75*sin(i)**2)+')';
      g.fillRect(768*Math.abs(sin(i*91.21)),768*Math.abs(cos(i*1.391)),5,2);
    }
    const map=new T.CanvasTexture(plate);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
    const mat=new T.MeshStandardMaterial({name:'bastion-oxide-'+letter,map,alphaTest:.26,roughness:.89});
    const [x,y,z]=center,r=2.6;
    polygon(mat,[[x-r,y+.007,z-r],[x+r,y+.007,z-r],[x+r,y+.007,z+r],[x-r,y+.007,z+r]],up,1,[[0,1],[1,1],[1,0],[0,0]]);
  }
  mark('A',[26.27,11.85,46.3]);mark('B',[73.57,11.35,47.28]);
  // The sheltered gate passage runs between the three arch mouths. Its
  // vaulted ceiling, tie rods and lamps sit above the movement envelope.
  cub(k.limestone,50,-3.48,68.71,32,3.45,1.28,.68);
  cub(k.darkStone,50,-3.53,68.82,32.1,2.21,1.38);
  for(let j=0;j<6;j++){
    const l=38+j*4,r=l+4;
    vaultRibs([l,66.74],[r,66.74],[l,68.62],[r,68.62],3.44);
  }
  for(const x of [41.5,50,58.5]){
    beam(k.iron,[x,3.52,67.7],[x,4.12,67.7],.034);
    lamp([x,3.16,67.7]);
  }
  for(const sign of [-1,1]){
    for(const u of [13.59,6,2.38]){
      const x=50+sign*u;
      beam(k.iron,[x,3,69.89],[x,3.8,69.89],.046);
      beam(k.iron,[x,3.8,69.89],[x,3.8,69.46],.046);
      lamp([x,2.87,69.89]);
    }
    // Fold the two iron leaves back inside the central gate.
    for(let j=0;j<5;j++){
      const x=50+sign*(2.03+.085*j);
      beam(k.iron,[x,0,69.41-j*.38],[x,3.02,69.41-j*.38],.046);
    }
    for(const h of [.24,1.18,2.73])beam(k.iron,[50+sign*2.03,h,69.41],[50+sign*2.37,h,67.89],.072);
    cub(k.limestone,50+sign*6.77,1.36,61,5.5,2.76,4.33,.75);
  }
  // Shallow tide pool, iron grate and mitred border set into the court.
  for(const x of [40.85,44.55]){
    for(let i=0;i<8;i++)cub(k.darkStone,x,-2,43.625+i*1.25,.31,.119,1.236,.9);
  }
  for(const z of [42.87,53.13]){
    cub(k.darkStone,42.7,-2,z,4,.125,.28);
    for(let i=0;i<21;i++)cub(k.iron,41.09+i*.16,-1.946,z<50?43.3:52.7,.052,.034,.6);
  }
  for(const x of [48.7,51.3]){
    for(const y of [3.83,4.28])beam(k.iron,[x,y,42.6],[x,y,51.3],.095,.105);
    for(let j=0;j<10;j++){
      const a=42.6+j*.87,b=a+.87;
      beam(k.iron,[x,j%2?3.83:4.28,a],[x,j%2?4.28:3.83,b],.056,.073);
      if(j%2===0)beam(k.iron,[x,3.83,a],[50,4.28,a],.089);
    }
  }
  // Wet stone jetty with jointed facing, rusted fasteners and mooring ropes.
  for(let j=0;j<3;j++)for(let i=0;i<13;i++){
    const a=Math.max(38,38+i*2-(j%2)),b=Math.min(62,40+i*2-(j%2));
    if(b-a<.1)continue;
    cub(j===2?k.darkStone:k.cellar,(a+b)/2,-.83-j*.68,75.502,b-a-.026,.654,.056,.58+.09*sin(i+j*21));
  }
  for(const x of [38.72,42,45,55,58,61.28]){
    for(const h of [-.47,-1.62]){
      cub(k.iron,x,h,75.726,.43,.14,.049);
      for(const d of [-.129,.129])cub(k.bronze,x+d,h+.044,75.765,.049,.055,.046);
    }
    tube(cord,[[x-.12,.16,75.17],[x-.4,-.15,75.88],[x-.45,-.79,75.88],
      [x,-1.13,75.9],[x+.45,-.78,75.88],[x+.4,-.15,75.88],[x+.12,.16,75.17]],.046);
  }
  coil(41.36,.004,74.41,.54);coil(58.63,.004,74.34,.60);
  for(const [x,y,z] of [[24.65,11.85,53.37],[73.6,11.35,53.14],[37.6,-2,49.27],[58.1,-2,51.2]])coil(x,y,z,.55);
  for(const side of [0,1]){
    const x=u=>side?100-u:u,H=side?11.35:11.85;
    // Iron ventilation grates on the shoulders and the gatehouse roof.
    for(const [u,z] of [[24,58.65],[30.2,63.85],[42,62.4]]){
      const center=x(u);
      const [west,,,east]=layout.dockRoof;
      const level=u>west[0]?west[1]+(east[1]-west[1])*(center-west[0])/(east[0]-west[0]):H;
      cub(k.darkStone,center,level-.03,z,2.36,.27,1.84);
      cub(k.limestone,center,level+.24,z,2.21,.18,1.74,.86);
      cub(k.shadow,center,level+.42,z,1.94,.05,1.48);
      for(let i=0;i<10;i++)cub(k.iron,center-.88+.196*i,level+.464,z,.048,.047,1.55);
      for(const t of [-.52,.52])cub(k.iron,center,level+.484,z+t,2.04,.052,.055);
    }
    for(const [u,z] of [[31.94,58.07],[27.65,62.8],[18.27,57.97]]){
      prop('crate_wood',[x(u),H,z],[1.43,1.21,1.3]);
      barrel(x(u+1.22),H,z,.41,1.09);
    }
    const sign=side?-1:1;
    // Brass storey marker and hooded light at both turning landings.
    const outer=frame([x(19),8,42],[x(19),8,45]);
    cub(k.bronze,x(19.239),9.65,43.5,.035,.83,.83);
    plaque(outer.q,1.5,1.65,.26,sign,.74,side);
    lamp(outer.q(.59,1.81,sign*.33));
    const landingFrame=frame([x(23.6),8,42],[x(23.6),8,45]);
    plaque(landingFrame.q,1.5,2.86,.38,-sign,.23,side);
    for(const [z,h] of [[45,8],[53,2.18]]){
      const a=[x(19.41),h+1.04,z],b=[x(19.41),h-1.86,z+4];
      beam(k.iron,a,b,.065);
      for(let j=0;j<4;j++){
        const p=[a[0],a[1]-.725*j,a[2]+j];
        beam(k.iron,p,[x(19.15),p[1]-.15,p[2]],.042);
      }
    }
  }
  // A salt-faded harbour pennant distinguishes the landing from the battery.
  // The same compass rose repeats over the two stair mouths seen from Mid.
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=1024;
  const g=canvas.getContext('2d');
  g.fillStyle='#244553';g.fillRect(0,0,512,1024);
  g.strokeStyle='#cea862';g.lineWidth=12;g.strokeRect(25,22,462,979);
  g.lineWidth=4;g.strokeRect(38,36,436,951);
  for(const r of [123,132]){
    g.beginPath();g.arc(256,405,r,0,2*PI);g.stroke();
  }
  for(let i=0;i<16;i++){
    g.save();g.translate(256,405);g.rotate(i*PI/8);
    g.beginPath();g.moveTo(0,-(i%4===0?183:i%2?89:118));g.lineTo(-27,-17);g.lineTo(0,0);g.lineTo(27,-17);
    g.closePath();g.fillStyle=i%2?'#bd8947':'#f1d89c';g.fill();g.restore();
  }
  for(let i=0;i<3;i++){
    g.beginPath();
    for(let j=0;j<310;j++)g.lineTo(101+j,686+i*46+12*sin(j*PI/78));
    g.stroke();
  }
  for(let i=0;i<512;i++){
    g.fillStyle='rgba(20,23,20,'+(.065+.061*sin(i*.212))+')';g.fillRect(i,0,1,1024);
  }
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;
  const cloth=new T.MeshStandardMaterial({map:tex,name:'bastion-harbour-standard',side:T.DoubleSide,roughness:.94});
  function pennant(x,y,z,w){
    beam(k.bronze,[x-w*.63,y,z],[x+w*.63,y,z],.055);
    for(const s of [-1,1])beam(k.iron,[x+s*w*.54,y,z],[x+s*w*.54,y,z-.32],.048);
    const p=(u,v)=>[x+(u-.5)*w,y-2*w*v,z+.015+.024*sin(25*u+v*2)+v*.046*sin(u*10+v)];
    for(let j=0;j<7;j++)for(let i=0;i<24;i++){
      const a=i/24,b=(i+1)/24,c=j/7,d=(j+1)/7;
      polygon(cloth,[p(a,c),p(b,c),p(b,d),p(a,d)],[0,0,1],1,[[a,1-c],[b,1-c],[b,1-d],[a,1-d]]);
    }
  }
  for(const x of [45.65,54.35])pennant(x,4.19,69.65,1.02);
  for(const x of [41,59])pennant(x,8.03,40.58,.56);
  function direction(letter,x,z,sign){
    const c=document.createElement('canvas');c.width=512;c.height=256;
    const ctx=c.getContext('2d');
    ctx.fillStyle='#9e3b2c';ctx.font='bold 244px Arial';ctx.textAlign='center';
    ctx.fillText(letter,256-135*sign,218);
    ctx.translate(256+89*sign,135);ctx.scale(sign,1);
    ctx.beginPath();ctx.moveTo(-91,-18);ctx.lineTo(30,-18);ctx.lineTo(30,-87);
    ctx.lineTo(146,0);ctx.lineTo(30,87);ctx.lineTo(30,18);ctx.lineTo(-91,18);ctx.fill();
    const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
    const mat=new T.MeshStandardMaterial({name:'bastion-wayfinding-'+letter,map,alphaTest:.5});
    polygon(mat,[[x-1.42,.93,z],[x+1.42,.93,z],[x+1.42,2.35,z],[x-1.42,2.35,z]],[0,0,1],1,[[0,0],[1,0],[1,1],[0,1]]);
  }
  direction('A',46.1,66.764,-1);direction('B',53.9,66.764,1);
  for(const geo of profiles.values())geo.dispose();
  const roofGroup=new T.Group();roofGroup.name='treasury-and-gallery-caps';root.add(roofGroup);
  const main=draw.build(root),caps=lids.build(roofGroup);
  for(const mesh of root.children)if(mesh.material===water)mesh.castShadow=false;
  return {wallBands,inventory,beaconSites,lampSites,kit:k,triangles:main.triangles+caps.triangles,
    staticDraws:main.draws+caps.draws,cutaway(enabled){roofGroup.visible=!enabled;},
    update(dt){water.bumpMap.offset.x+=dt*.038;water.bumpMap.offset.y+=dt*.019;}};
}
// Cloister's HD quarry packs joint occlusion in the red channel (173–255).
// Weather only the local pigment bytes, leaving normals and roughness intact.
function bastionPatina(T,k,layout){
  let seed=245797;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  for(const material of [k.limestone,k.flagstone]){
    const {width:n,data:bytes}=material.map.image;
    const data=new Uint8ClampedArray(bytes.buffer,bytes.byteOffset,bytes.length);
    const occlusion=material.aoMap.image.data;
    const factors=new Float32Array(n*n);
    for(const size of [4,8,16,32,64,128,256]){
      const field=Float32Array.from({length:size*size},()=>random()-.5);
      const get=(x,y)=>field[(y%size)*size+(x%size)];
      for(let y=0;y<n;y++)for(let x=0;x<n;x++){
        const u=x*size/n,v=y*size/n,a=u|0,b=v|0,dx=u-a,dz=v-b;
        factors[y*n+x]+=((1-dz)*((1-dx)*get(a,b)+dx*get(a+1,b))+dz*((1-dx)*get(a,b+1)+dx*get(a+1,b+1)))*.115;
      }
    }
    for(let j=0;j<data.length;j+=4){
      const joint=Math.min(1,(255-occlusion[j])/82);
      const t=factors[j/4]+(random()-.5)*.073;
      const shade=.92+t-.31*joint;
      for(let i=0;i<3;i++)data[j+i]=(data[j+i]-188)*1.22+188*shade;
    }
    material.map.needsUpdate=true;
  }
  // Plan-space occlusion spans the immediate footprint of piers and props.
  // Separate channels keep the lower floors, galleries and rooftops from
  // casting contact shadows through the sealed roof of the gatehouse.
  const n=1024,m=n/100,contact=document.createElement('canvas');contact.width=contact.height=n;
  const g=contact.getContext('2d');
  g.fillStyle='#fff';g.fillRect(0,0,n,n);g.scale(m,m);g.lineCap='round';
  function stain(a,b,width){
    const mask=a[1]<1?'0,255,255':a[1]<10?'255,0,255':'255,255,0';
    for(const [w,o] of [[1.6,.095],[.83,.14],[.44,.18],[.22,.26],[.09,.35]]){
      g.strokeStyle='rgba('+mask+','+o+')';
      g.lineWidth=width+w;g.beginPath();g.moveTo(a[0],a[2]);g.lineTo(b[0],b[2]);g.stroke();
    }
  }
  for(const w of layout.walls)stain(w.a,w.b,w.depth);
  for(const {position:[x,y,z],size:[w,,d]} of layout.props){
    const l=Math.max(0,(w-d)/2),t=Math.max(0,(d-w)/2);
    stain([x-l,y,z-t],[x+l,y,z+t],Math.min(d,w));
  }
  const map=new T.CanvasTexture(contact);map.flipY=false;
  // Tileable red and green noise channels supply differently scaled rain
  // streaks and patches of salt. Their world-space coordinates wrap corners.
  const noiseData=new Uint8Array(256*256*4);
  for(let i=0;i<noiseData.length;i++)noiseData[i]=random()*256;
  const noise=new T.DataTexture(noiseData,256,256,T.RGBAFormat);
  noise.wrapS=noise.wrapT=T.RepeatWrapping;
  noise.magFilter=T.LinearFilter;noise.minFilter=T.LinearMipmapLinearFilter;
  noise.generateMipmaps=true;noise.needsUpdate=true;
  for(const material of [k.limestone,k.flagstone,k.cellar,k.cellarFloor,k.cobble,k.wood,k.darkStone]){
    material.customProgramCacheKey=()=>'bastion-contact-v1';
    material.onBeforeCompile=shader=>{
      shader.uniforms.fortContact={value:map};shader.uniforms.fortSalt={value:noise};
      shader.vertexShader='varying vec3 fortPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\nfortPoint=(modelMatrix*vec4(transformed,1.)).xyz;');
      shader.fragmentShader='uniform sampler2D fortContact,fortSalt;varying vec3 fortPoint;\n'+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
        vec3 p=fortPoint;
        vec3 occ=texture2D(fortContact,p.xz*.01).rgb;
        float level=min(abs(p.y+2.),min(abs(p.y),min(abs(p.y-4.65),min(abs(p.y-8.),min(abs(p.y-11.35),abs(p.y-11.85))))));
        float horizontal=abs(normalize(cross(dFdx(p),dFdy(p))).y);
        float nearFloor=(1.-smoothstep(.10,.74,level))*smoothstep(.62,.91,horizontal);
        float occlusion=p.y<1.?occ.r:(p.y<10.?occ.g:occ.b);
        float tide=1.-smoothstep(-1.7,1.15,p.y+.32*sin(p.z*4.+p.x*2.2)+.18*cos(p.x*7.+p.z*5.));
        float variation=.94+.055*sin(p.x*.55+p.z*.82+p.y)*sin(p.z*1.51-p.x*.73);
        vec2 uvSalt=p.xz*.0043+vec2(.0006,.0004)*p.y;
        float patchiness=.7*texture2D(fortSalt,uvSalt).r+.3*texture2D(fortSalt,uvSalt*3.7).g;
        float streak=texture2D(fortSalt,p.xz*.059+p.y*vec2(.0008,.0011)).g;
        float salt=(1.-horizontal)*smoothstep(.51,.86,patchiness)*(.24+.76*streak);
        float lichen=(1.-smoothstep(-1.2,3.9,p.y+patchiness*1.8))*smoothstep(.30,.75,streak);
        vec3 patina=mix(vec3(1.),vec3(.52,.53,.49),salt)*mix(vec3(1.),vec3(.5,.61,.48),lichen);
        diffuseColor.rgb*=patina*mix(1.,max(.22,occlusion),nearFloor)*variation*mix(vec3(1.),vec3(.42,.54,.5),tide);
        diffuseColor.rgb*=.865+.24*patchiness;`);
    };
  }
}

export { buildBastionArt };
