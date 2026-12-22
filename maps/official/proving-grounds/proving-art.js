import { quebecArtKit } from '../../shared/basilique-art.js';
import { drydockFinish } from '../../shared/drydock-finishes.js';
import { provingGraphics, provingTimber } from './proving-finishes.js';
import { provingLightChart } from './proving-lighting.js';
import { provingWorkshop } from './proving-rotunda.js';
import { decorateProvingStations } from './proving-stations.js';
import { decorateProvingCanyon } from './proving-canyon.js';

// A running bond veneer with chipped mortar, rough fired faces and recessed joints.
function provingBrick(T){
  const size=1024,sheet=document.createElement('canvas');
  sheet.width=sheet.height=size;
  const c=sheet.getContext('2d'),relief=sheet.cloneNode(),b=relief.getContext('2d');
  let seed=2114;
  const rng=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  c.fillStyle='#97887b';c.fillRect(0,0,size,size);
  b.fillStyle='#454545';b.fillRect(0,0,size,size);
  for(let j=0;j<32;j++)for(let i=-1;i<10;i++){
    const x=102.4*(i+(j%2)*.5)+1.4,y=j*32+1.7;
    const t=rng()*36;
    c.fillStyle='rgb('+(118+t)+','+(61+t*.7)+','+(45+t*.6)+')';
    for(const ctx of [c,b]){
      if(ctx===b)ctx.fillStyle='#cacaca';
      ctx.beginPath();ctx.roundRect(x,y,99.4,28.6,1.8);ctx.fill();
    }
    for(let k=0;k<65;k++){
      c.fillStyle=k%2?'#46241525':'#dfb9912a';
      c.fillRect(x+rng()*96,y+rng()*27,5*rng(),2*rng());
    }
  }
  // Kiln bloom and pinholes vary across courses. Roughness follows the
  // pitted faces and the recessed mortar, in the relief texture's G channel.
  const pigment=c.getImageData(0,0,size,size),bed=b.getImageData(0,0,size,size);
  for(let j=0;j<size;j++)for(let i=0;i<size;i++){
    const t=(j*size+i)*4,u=i*2*Math.PI/size,v=j*2*Math.PI/size;
    const m=bed.data[t]/255,grain=rng()-.5,voids=rng()<.019?1:0;
    const patch=Math.sin(5*u+Math.sin(3*v))*Math.sin(7*v+Math.sin(11*u))*.6+
      .4*Math.cos(u*23+3*Math.sin(v*4));
    const delta=18*grain+patch*17-voids*33;
    for(let k=0;k<3;k++)pigment.data[t+k]+=delta;
    bed.data[t]+=grain*15+patch*11-voids*52;
    bed.data[t+1]=247-37*m+patch*18+grain*14+voids*15;
  }
  c.putImageData(pigment,0,0);b.putImageData(bed,0,0);
  const map=new T.CanvasTexture(sheet),bumpMap=new T.CanvasTexture(relief);
  map.colorSpace=T.SRGBColorSpace;
  for(const m of [map,bumpMap]){m.wrapS=m.wrapT=T.RepeatWrapping;m.repeat.set(.33,.33);m.anisotropy=8;}
  return new T.MeshStandardMaterial({name:'proving-brick',map,bumpMap,bumpScale:.015,roughnessMap:bumpMap,vertexColors:true,roughness:1});
}

// Wayfinding shares a single type atlas and a single opaque draw.
function provingSigns(T,draw){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=2048;
  const c=canvas.getContext('2d'),slots=new Map(),map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  const mat=new T.MeshStandardMaterial({name:'proving-signs',map,emissiveMap:map,emissive:0xffffff,emissiveIntensity:.41,roughness:.53});
  return function sign(text,[x,y,z],yaw,w,h,color='#e4edee',bg='#192837',batch=draw){
    const key=[text,color,bg].join('/');
    if(!slots.has(key)){
      const n=slots.size;
      if(n>=80)throw Error('Training sign atlas overflow');
      const x=n%4*512,y=Math.floor(n/4)*102;
      c.fillStyle=bg;c.fillRect(x,y,512,102);
      c.fillStyle=color;c.textAlign='center';c.textBaseline='middle';
      c.font='900 72px Helvetica Neue,Arial,sans-serif';
      c.save();c.translate(x+256,y+54);c.scale(Math.min(470/c.measureText(text).width,5*h/w),1);c.fillText(text,0,0);c.restore();
      slots.set(key,[[x+3,y+99],[x+509,y+99],[x+509,y+3],[x+3,y+3]].map(([u,v])=>[u/2048,1-v/2048]));
    }
    const a=Math.cos(yaw),b=Math.sin(yaw),p=(u,v)=>[x+a*w*u,y+v*h,z-b*w*u];
    batch.polygon(mat,[p(-.5,-.5),p(.5,-.5),p(.5,.5),p(-.5,.5)],[b,0,a],1,slots.get(key));
  };
}

function buildProvingArt(G,layout,root){
  const kit=quebecArtKit(G,window.CZProvingClimate.daylight);
  const {T,k,draw,lids,frame,wallBands}=kit;
  const up=[0,1,0],down=[0,-1,0];
  const paint=(name,color,extra={})=>new T.MeshStandardMaterial({name:'proving-'+name,color,vertexColors:true,roughness:.54,...extra});
  k.steel=drydockFinish(T,'enamel',2.4);
  k.steel.name='proving-gunmetal';k.steel.color.setHex(0x657582);k.steel.roughness=.82;
  k.steel.metalnessMap=null;k.steel.metalness=.48;
  k.ribbed=drydockFinish(T,'zinc',2.8);
  k.ribbed.color.setRGB(.46,.41,.39);
  k.glass=paint('glazing',0x78afcc,{roughness:.145,metalness:.26,transparent:true,opacity:.28,side:T.DoubleSide,depthWrite:false});
  k.yellow=paint('safety',0xf0ad22);k.red=paint('oxide',0xbc4536);k.cyan=paint('ice',0x53dded,{emissive:0x24788d});
  k.white=paint('ceramic',0xeae9df);k.black=paint('rubber',0x222933);
  k.light=paint('opal',0xf6f6e6,{emissive:0xfff6dd,emissiveIntensity:3.1});
  k.concrete=drydockFinish(T,'concrete',4,1024);
  k.grate=drydockFinish(T,'deck',1.28);
  k.grate.color.setRGB(.57,.62,.69);
  k.polish=k.concrete.clone();k.polish.roughness=.43;k.polish.metalness=.06;
  k.polish.normalScale.setScalar(.3);k.polish.color.setRGB(.79,.91,1);
  k.brick=provingBrick(T);
  k.floorboards=provingTimber(T);
  k.ply=k.wood.clone();k.ply.color.setRGB(1.9,1.62,1.35);
  for(const slot of ['map','normalMap','roughnessMap','bumpMap'])if(k.ply[slot]){
    k.ply[slot]=k.ply[slot].clone();
    k.ply[slot].repeat.set(.64,.64);
  }
  k.rope=k.wood;k.sheet=k.grate;k.drywall=k.marble;
  // The fixtures still light the far end of the workshop when the four
  // moving light slots are busy nearby. Preserve the material grain.
  const night=1-window.CZProvingClimate.daylight;
  if(night>.01)for(const [m,gain] of [[k.marble,.21],[k.polish,.078],[k.concrete,.05],[k.grate,.038],[k.ply,.056]]){
    m.emissiveMap=m.map;
    m.emissive.copy(m.color).multiplyScalar(gain*night);
  }
  kit.sign=provingSigns(T,draw);
  kit.print=provingGraphics(kit,layout);
  const cover=new T.Group();cover.name='proving-cutaway-shell';root.add(cover);
  const lighting=provingLightChart(kit,layout);
  for(const w of layout.walls){
    const {id,a,b,height:h,depth,kind}=w,d=depth/2;
    const {slab,len}=frame(a,b,w.cut?lids:draw);
    const glass=kind==='glass';
    if(glass||kind==='ply'||kind==='sheet'||kind==='drywall')slab(k[kind],0,len,0,h,-d,d);
    else {
      const batch=w.cut?lids:draw;
      frame(a,b,{polygon:(m,points,n,tone)=>lighting.face(batch,m,points,n,tone)})
        .slab(k[kind],0,len,0,h,-d,d);
    }
    slab(k.steel,-.01,len+.01,h-.075,h+.025,-d-.032,d+.032);
    if(glass)for(let j=0;j<=Math.ceil(len/1.65);j++){
      const u=j*len/Math.ceil(len/1.65);
      slab(k.steel,u-.045,u+.045,0,h,-d-.037,d+.037);
    }
    const levels=[0];
    if(w.zone==='hub'&&h===9)levels.push(4.2);
    if(w.zone==='west'&&h===8)levels.push(3.6);
    if(w.zone==='north'&&h===9&&a[0]<=47&&b[0]<=47)levels.push(3.8);
    if(w.zone==='north'&&a[2]===6&&b[2]===6)slab(k.darkStone,0,9,3.8,4.15,-d-.03,d+.03);
    if(w.zone==='pit'&&a[1]===-9&&h>8)levels.push(3.6,7);
    for(const y of levels)slab(k.darkStone,-.014,len+.014,y,y+.35,-d-.03,d+.03);
    wallBands.push({wall:id,height:.35,levels});
  }
  for(const f of layout.floors){
    const {top,bottom,finish}=f;
    const material=f.zone==='west'&&finish==='ply'?k.floorboards:k[finish];
    const batch=(f.zone==='pit'&&f.z0>=106||f.id==='mezz-s')?lids:draw;
    const {polygon}=batch;
    polygon(f.zone==='west'?k.ribbed:k.steel,bottom,down);
    if(Math.abs(f.ya-f.yb)>1&&f.id!=='canyon'){
      // The smooth incline is the physical walking plane. Tread centres sit
      // on it and nosings never project above foot level by half a step.
      const along=f.axis==='x',n=Math.ceil(Math.abs(f.ya-f.yb)/.16);
      const rise=(f.yb-f.ya)/n,step=(along?f.x1-f.x0:f.z1-f.z0)/n;
      const p=(u,v,h)=>along?[f.x0+step*u,h,v?f.z1-.008:f.z0+.008]:[v?f.x1-.008:f.x0+.008,h,f.z0+step*u];
      for(let j=0;j<n;j++){
        const y=f.ya+rise*(j+.5)+.04;
        batch.box(material,p(j,0,y-Math.abs(rise)-.018),p(j+1,1,y),.95+.05*(j%2));
        const nose=j+(rise<0?.85:0);
        batch.box(j%5===0?k.yellow:k.steel,p(nose,0,y),p(nose+.15,1,y+.008));
      }
    }else if(f.ya===f.yb)lighting.face(batch,material,top,up);
    else polygon(material,top,up);
    for(let j=0;j<4;j++){
      const l=(j+1)%4;
      polygon(k.steel,[top[j],top[l],bottom[l],bottom[j]],[top[j][2]-top[l][2],0,top[l][0]-top[j][0]]);
    }
  }
  for(const {base,top,finish} of layout.roofs){
    lids.box(k[finish],base[0],top[2]);
  }
  for(const {a,b,style} of layout.rails){
    if(style==='rope')continue;
    const batch=(a[2]===106&&b[2]===106||a[2]===72&&b[2]===72)?lids:draw;
    const {beam}=batch,{q,len,slab}=frame(a,b,batch);
    const n=Math.ceil(len/1.74),m=style==='glass'?k.steel:k.yellow;
    for(let j=0;j<=n;j++){
      const u=j*len/n;
      beam(m,q(u),q(u,1.1),.066);
      slab(k.iron,u-.074,u+.074,-.051,.075,-.071,.071);
      slab(k.steel,u-.055,u+.055,.075,.16,-.052,.052);
      slab(k.iron,u-.058,u+.058,.99,1.044,-.048,.048);
    }
    for(const y of [.55,1.07])beam(m,q(0,y),q(len,y),.065);
    if(style==='glass')slab(k.glass,0,len,.08,1.06,-.014,.014);
  }
  for(const {i,j,points:p} of layout.dome){
    const batch=i>=24?draw:lids;
    batch.polygon(j<0?k.steel:k.glass,p,up);
    batch.beam(k.iron,p[0],p[1],.13);
    if(j<8)batch.beam(k.steel,p[0],p[3],.12);
  }
  provingWorkshop(layout,kit);
  decorateProvingStations(G,layout,kit);decorateProvingCanyon(G,layout,kit);
  const body=draw.build(root),shell=lids.build(cover),lit=lighting.build(root,cover);
  root.traverse(node=>{if(node.material?.transparent)node.castShadow=false;});
  for(const geometry of kit.profiles.values())geometry.dispose();
  return {k,inventory:kit.inventory,wallBands,lampSites:kit.lampSites,
    triangles:body.triangles+shell.triangles+lit.triangles,staticDraws:body.draws+shell.draws+lit.draws,
    update(dt){kit.updateCanyon?.(dt);},
    cutaway(enabled){cover.visible=!enabled;}};
}

export { buildProvingArt };
