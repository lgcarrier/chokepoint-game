import { createNocturneBatches } from '../../shared/nocturne-art.js';
import { matchMaterial } from '../../shared/industrial-materials.js';
import { rig09Materials } from '../rig09/rig09-materials.js';
import { ceramic } from '../line42/finishes.js';
import { drawHull } from './hull.js';
import { drawSuperstructure } from './superstructure.js';
import { drawLounge } from './lounge.js';
import { drawVehicles } from './vehicles.js';
import { drawMachinery } from './machinery.js';
import { fitOut, finishDecks } from './outfit.js';
import { nonSlip, panelStock } from './finishes.js';
import { ferryLivery } from './livery.js';
import { outfitPromenade } from './promenade.js';

const up=[0,1,0];
function signs(T){
  const canvas=document.createElement('canvas'),c=canvas.getContext('2d'),uv={};
  canvas.width=canvas.height=2048;
  const navy='#102b45',white='#fff9ec',amber='#ffaf39';
  const labels={A:['A','CAFÉTÉRIA'],B:['B','PONT-GARAGE'],stern:['01','POUPE'],garage:['B','VÉHICULES'],
    atrium:['02','ATRIUM'],long:['A','PROMENADE'],short:['03','PASSERELLE'],engine:['00','MACHINES'],
    bridge:['03','TIMONERIE'],tunnel:['B','TRIBORD'],lounge:['02','SALON'],emergency:['+','SECOURS']};
  function frame(id,x,y,w,h){
    c.setTransform(1,0,0,1,x,y);
    const l=(x+2)/2048,r=(x+w-2)/2048,b=1-(y+h-2)/2048,t=1-(y+2)/2048;
    uv[id]=[[l,b],[r,b],[r,t],[l,t]];
  }
  function fill(color,x,y,w,h){c.fillStyle=color;c.fillRect(x,y,w,h);}
  function text(label,x,y,w,h,color,style='900'){
    c.fillStyle=color;c.font=style+' '+h+'px Arial, sans-serif';c.textAlign='center';c.fillText(label,x,y,w);
  }
  for(const [i,[id,[code,label]]] of Object.entries(labels).entries()){
    frame(id,i%2*1024,Math.floor(i/2)*256,1024,256);
    fill(white,0,0,1024,256);fill(navy,9,9,1006,238);
    fill(/[AB]/.test(code)?'#ce3c2a':id==='emergency'?'#107366':'#247386',16,16,222,224);
    text(code,128,201,202,205,white);text(label,632,159,696,108,white);
    fill(amber,277,188,710,8);
  }
  frame('ship',0,1536,2048,360);text('T R A V E R S E',1024,300,2000,315,navy,'italic 900');
  for(const [i,[id,words]] of [['port-arrow','◀   A    CAFÉTÉRIA'],['bay-arrow','B    GARAGE   ▶'],
    ['clearance','3,1 m     ▲     MAX.'],['riverline','TRAVERSIERS   •   QUÉBEC']].entries()){
    frame(id,512*i,1904,512,144);
    fill(id==='clearance'?amber:navy,0,0,512,144);
    text(words,256,97,477,70,id==='clearance'?navy:white);
  }
  const map=new T.CanvasTexture(canvas);map.anisotropy=8;map.colorSpace=T.SRGBColorSpace;
  const mat=new T.MeshStandardMaterial({name:'ferry-signs',map,alphaTest:.45,roughness:.5,
    emissiveMap:map,emissive:0x898989,emissiveIntensity:.5});
  return {mat,uv};
}

function modelLibrary(G,draw,inventory){
  const T=G.THREE,cache=new Map(),paints=new Map();
  const entries=new Map(window.portProps.map(p=>[p.id,p]));
  return (id,x,y,z,yaw=0,fit)=>{
    if(!cache.has(id)){
      const obj=window.buildPortInventoryProp(G,entries.get(id),'industrial');
      const bounds=new T.Box3().setFromObject(obj);
      cache.set(id,{obj,size:bounds.getSize(new T.Vector3()),center:bounds.getCenter(new T.Vector3()),base:bounds.min.y});
    }
    const {obj,size,center,base}=cache.get(id);
    obj.scale.set(...(fit||size.toArray())).divide(size);
    obj.rotation.y=yaw;
    const offset=new T.Vector3(center.x,base,center.z).multiply(obj.scale).applyQuaternion(obj.quaternion);
    obj.position.set(x,y,z).sub(offset);
    draw.model(obj,m=>{
      if(!m.isMeshStandardMaterial)return m;
      if(!paints.has(m)){
        const local=m.clone();local.onBeforeCompile=()=>{};local.customProgramCacheKey=()=>'ferry-cargo';
        paints.set(m,local);
      }
      return paints.get(m);
    });
    inventory[id]=(inventory[id]||0)+1;
  };
}

export function ferryArt(G,layout,root,climate) {
  const T=G.THREE,k=rig09Materials(T,climate.daylight),draw=createNocturneBatches(T),lids=createNocturneBatches(T);
  const lampSites=[],inventory={},graphics=signs(T),livery=ferryLivery(T),place=modelLibrary(G,draw,inventory);
  const paint=(name,color)=>{
    const m=k.white.clone();m.name='ferry-'+name;m.color.setHex(color);return m;
  };
  k.navy=paint('navy',0x1d3450);k.cream=paint('cream',0xeee7d5);
  // Keep the pitted Dry Dock enamel on exterior hardware. Painted cabin
  // surfaces use a desaturated print from the same mill with much less oxide.
  const sheet=k.white.map.clone(),pixels=k.white.map.image.data.slice();
  for(let i=0;i<pixels.length;i+=4){
    const v=231+.48*(pixels[i]-225);
    for(let j=0;j<3;j++)pixels[i+j]=.86*v+.14*pixels[i+j];
  }
  sheet.source=new T.Source({...k.white.map.image,data:pixels});sheet.needsUpdate=true;
  for(const m of [k.white,k.cream]){
    m.map=sheet;m.normalScale.multiplyScalar(.48);
  }
  k.metal=k.steel;k.steel=k.iron;k.band.name='ferry-kickplate';
  k.pane=new T.MeshStandardMaterial({name:'ferry-glass',color:0x93ccdd,transparent:true,
    opacity:.19,depthWrite:false,metalness:.29,roughness:.12});
  k.tile=ceramic(T,true);k.tile.name='ferry-terrazzo';
  k.bulkhead=panelStock(T);
  k.cabin=k.bulkhead.clone();k.cabin.color.setHex(0xfff0d7);k.cabin.name='ferry-cabin';
  nonSlip(k.deck);
  // Soften the bright grid in the engine room without losing the ribs
  // or the broader panel joints at grazing angles.
  const grate=k.grate.map.image.data;
  for(let j=0;j<grate.length;j+=4){
    for(let i=j;i<j+3;i++)grate[i]=Math.round(35+grate[i]*.64);
  }
  k.grate.normalScale.setScalar(.64);
  k.teal=paint('sea-green',0x147b82);
  k.brass=paint('brass',0xecad5b);k.brass.roughness=.59;k.brass.metalnessMap=null;k.brass.metalness=.55;
  k.wood=matchMaterial(G,'wood_pallet',true);k.wood.color.setHex(0xf4c291);
  const cub=(m,x,y,z,w,h,d,s=1)=>draw.box(m,[x-w/2,y,z-d/2],[x+w/2,y+h,z+d/2],s);
  function panel(id,x,y,z,w,h,nx,nz,group=draw){
    const p=(u,v)=>[x+nz*u,y+v,z-nx*u];
    const service=k.service.charts[id],ink=graphics.uv[id],fleet=livery.uv[id];
    group.polygon(fleet?livery.mat:ink?graphics.mat:service?k.service.paint:k.signs.material,
      [p(-w/2,0),p(w/2,0),p(w/2,h),p(-w/2,h)],[nx,0,nz],1,fleet||ink||service||k.signs.charts[id]);
  }
  function pipe(m,a,b,r,n=10,group=draw){
    const p=new T.Vector3(...a),d=new T.Vector3(...b).sub(p),len=d.length();
    const geo=new T.CylinderGeometry(r,r,len,n),uv=geo.attributes.uv;
    for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*2*Math.PI*r,uv.getY(i)*len);
    const part=new T.Mesh(geo,m);part.position.copy(p.addScaledVector(d,.5));
    part.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());
    group.model(part);geo.dispose();
  }
  const section={value:0},signals={value:0};
  const ctx={G,T,draw,lids,cub,k,layout,pipe,place,panel,lampSites,climate,section,livery,signals};
  const wallSet=new Set(layout.walls);
  for(const {min:[x,y,z],max:[X,Y,Z],material,cut} of layout.slabs){
    const group=cut?lids:draw;
    const top=[[x,Y,z],[x,Y,Z],[X,Y,Z],[X,Y,z]],bottom=top.map(([a,,b])=>[a,y,b]);
    group.polygon(k[material],top,up);
    group.polygon(k.bulkhead,bottom,[0,-1,0],.83);
    for(const [i,n] of [[-1,0,0],[0,0,1],[1,0,0],[0,0,-1]].entries()){
      const j=(i+1)%4;
      group.polygon(k.white,[top[i],top[j],bottom[j],bottom[i]],n);
    }
  }
  // The plinth replaces the bottom of a wall rather than layering coplanar
  // faces over it. All four returns, including the sills, share one batch.
  let bands=0;
  for(const b of layout.boxes){
    if(!b.material)continue;
    const {min:[x,y,z],max:[X,Y,Z],material,cut}=b,group=cut?lids:draw;
    const wall=wallSet.has(b);
    if(wall){
      draw.box(k.band,[x-.008,y,z-.008],[X+.008,y+.35,Z+.008]);
      bands++;
    }
    if(material==='stripe'){
      group.box(k.stripe,[x,y+.35,z],[X,y+1.48,Z]);
      group.box(k.bulkhead,[x,y+1.48,z],[X,Y,Z]);
      for(const h of [y+.35,y+1.48,Y-.22])group.box(k.steel,[x-.033,h,z-.033],[X+.033,h+.081,Z+.033]);
    }else{
      const lining=wall||b.id.endsWith('-header')||b.id==='cafe-roof'||b.id.startsWith('engine-lid');
      const finish=lining?(material==='cream'?k.cabin:k.bulkhead):k[material];
      group.box(finish,[x,y+(wall?.35:0),z],[X,Y,Z]);
    }
    if(material==='pane'){
      const along=X-x>Z-z;
      for(const h of [y,Y]){
        group.box(k.rubber,[x-(along?0:.019),h-.043,z-(along?.019:0)],[X+(along?0:.019),h+.043,Z+(along?.019:0)]);
        group.box(k.metal,[x-(along?0:.142),h-.018,z-(along?.142:0)],[X+(along?0:.142),h+.018,Z+(along?.142:0)]);
      }
    }
  }
  for(const {a,b,n,cut} of layout.rails){
    const group=cut?lids:draw;
    const p=(u,h)=>a.map((v,i)=>v+(b[i]-v)*u+(i===1?h:0));
    const run=(m,h,w,d)=>group.beam(m,p(0,h),p(1,h),w,d);
    // Use a vertical displacement even on the stairs for a true 35 cm reveal.
    const dx=b[0]-a[0],dz=b[2]-a[2];
    for(const s of [-1,1])group.polygon(k.band,[p(0,0),p(1,0),p(1,.35),p(0,.35)],[s*dz,0,-s*dx]);
    run(k.metal,.35,.114,.035);run(k.white,.7,.042,.045);run(k.white,1.1,.078,.074);
    for(let j=0;j<=n;j++){
      group.beam(k.white,p(j/n,.28),p(j/n,1.083),.064);
      group.beam(k.steel,p(j/n,.32),p(j/n,.49),.095);
    }
    for(let j=0;j<4*n;j++)if(j%4)group.beam(k.metal,p(j/(4*n),.36),p(j/(4*n),1.07),.024);
  }
  for(const {x,z,X,Z,ya,yb,count} of layout.ramps){
    const dy=(yb-ya)/count,dx=(X-x)/count,lo=Math.min(ya,yb);
    for(let i=0;i<count;i++){
      const top=ya+dy*(i+(dy>0?.83:.17));
      const l=x+i*dx,r=l+dx,e=dy>0?l:r-.054;
      draw.box(k.steel,[l,lo-.1,z],[r,top-.014,Z]);
      draw.box(k.plate,[l,top-.025,z],[r,top,Z]);
      draw.box(k.yellow,[e,top-.038,z],[e+.054,top+.004,Z]);
    }
    for(const edge of [z,Z]){
      draw.beam(k.white,[x,ya,edge],[X,yb,edge],.13,.22);
      const dir=edge===z?-1:1;
      if(Math.abs(ya-yb)>.35){
        const cut=.35*(X-x)/Math.abs(ya-yb);
        const start=ya>yb?x:x+cut,end=ya>yb?X-cut:X;
        const q=edge+.012*dir;
        draw.polygon(k.band,[[x,lo,q],[X,lo,q],[end,lo+.35,q],[start,lo+.35,q]],[0,0,dir]);
      }
    }
  }
  for(const {kind,x,y,z,w,h,d} of layout.props)if(kind==='crate'){
    place('crate_wood',x,y,z,0,[w,h,d]);
    for(const s of [-1,1]){
      panel('load',x,y+h*.46,z+s*(d/2+.01),.55,.275,0,s);
      for(const j of [-1,1])cub(k.dark,x+j*w*.3,y,z+s*d/2,.042,h,.022);
      cub(k.dark,x+s*w*.3,y+h,z,.042,.009,d);
    }
  }
  for(const [name,[x,y,z]] of Object.entries(layout.siteGoals)){
    const r=name==='A'?2.21:2.48;
    draw.polygon(k.signs.material,[[x-r,y+.014,z+r],[x+r,y+.014,z+r],[x+r,y+.014,z-r],[x-r,y+.014,z-r]],
      up,1,k.signs.charts[name]);
  }
  drawMachinery(ctx);drawVehicles(ctx);drawLounge(ctx);drawHull(ctx);drawSuperstructure(ctx);fitOut(ctx);
  outfitPromenade(ctx);
  const roof=new T.Group();root.add(roof);
  const a=draw.build(root),b=lids.build(roof);
  let trimDraws=0;
  root.traverse(mesh=>{
    if(!mesh.isMesh)return;
    const m=mesh.material;mesh.name='ferry/'+m.name;
    if(m===k.band)trimDraws++;
    if(m.transparent||m.isMeshBasicMaterial||[k.glow,k.cool,k.amber,k.signs.material,k.service.lit,
      k.service.windowGlass,graphics.mat,livery.mat].includes(m)||m.name==='ferry-banner')mesh.castShadow=false;
  });
  finishDecks(ctx,root);
  return {triangles:a.triangles+b.triangles,staticDraws:a.draws+b.draws,lampSites,inventory,signals,
    trim:{height:.35,walls:layout.walls.length,instances:bands,draws:trimDraws},
    cutaway(active){roof.visible=!active;section.value=active?1:0;}};
}
