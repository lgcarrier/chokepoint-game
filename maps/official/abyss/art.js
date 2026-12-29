import { createChasmMesher } from '../../shared/chasm-art.js';
import { createEnvironmentArtKit } from '../../shared/common.js';
import { bastionChop } from '../../shared/bastion-sea.js';
import { finishes } from '../line42/finishes.js';
import { interiors } from './interiors.js';
import { forest } from './forest.js';
import { ocean } from './ocean.js';
import { illuminate } from './lighting.js';
import { machinery } from './machinery.js';
import { scaleMosaic } from './mosaic.js';
import { gallery } from './gallery.js';

// Wayfinding shares a single print sheet. Draw the vectors at full resolution
// before mip generation so small direction arrows survive a long approach.
function signs(T,root) {
  const canvas=document.createElement('canvas');
  canvas.width=2048;canvas.height=4096;
  const ctx=canvas.getContext('2d'),slots=new Map(),sheet=createChasmMesher(T);
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  const material=new T.MeshBasicMaterial({map,name:'Abyss wayfinding'});
  function sign(text,x,y,z,w,h,yaw=0,bg='#10233a',fg='#ffffff',accent) {
    const key=[text,bg,fg,accent].join('|');
    if(!slots.has(key)){
      const slot=slots.size,u=slot%2*1024,v=Math.floor(slot/2)*96;
      if(v+96>canvas.height)throw Error('Abyss sign atlas full');
      ctx.fillStyle=bg;ctx.fillRect(u,v,1024,96);
      ctx.save();ctx.translate(u+512,v+50);ctx.scale(1024/96*h/w,1);
      const half=w/h*48;
      if(accent){
        ctx.fillStyle=accent;ctx.fillRect(-half+12,-35,69,67);
        ctx.strokeStyle=bg;ctx.lineWidth=7;ctx.lineJoin='round';ctx.lineCap='round';
        ctx.beginPath();ctx.moveTo(-half+28,0);ctx.lineTo(-half+46,-18);
        ctx.lineTo(-half+64,0);ctx.moveTo(-half+46,-17);ctx.lineTo(-half+46,18);ctx.stroke();
        for(let j=0;j<3;j++)ctx.fillRect(half-40+j*9,-24,4,46);
        ctx.translate(18,0);
      }
      ctx.font='bold '+(accent?59:69)+'px Arial, sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.fillStyle=fg;ctx.fillText(text,0,0,accent?half*2-156:w/h*86);
      ctx.restore();slots.set(key,[u,v]);
    }
    const [u,v]=slots.get(key),a=(u+3)/2048,b=(u+1021)/2048,c=1-(v+93)/canvas.height,d=1-(v+3)/canvas.height;
    const dx=w/2*Math.cos(yaw),dz=-w/2*Math.sin(yaw);
    sheet.face(material,[[x-dx,y-h/2,z-dz],[x+dx,y-h/2,z+dz],[x+dx,y+h/2,z+dz],[x-dx,y+h/2,z-dz]],
      [Math.sin(yaw),0,Math.cos(yaw)],1,[[a,c],[b,c],[b,d],[a,d]]);
  }
  return {sign,build:()=>sheet.build(root)};
}


export function aquarium(G,layout,root){
  const T=G.THREE,kit=finishes(G),world=createChasmMesher(T),lids=createChasmMesher(T);
  const roofGroup=new T.Group(),print=signs(T,root),lamps=[],instances=new Map();
  roofGroup.name='Abyss ceilings';root.add(roofGroup);
  const fixture=(x,y,z,color=0xfff5d9,power=1,along=false,lower=false)=>lamps.push({x,y,z,color,power,along,lower});
  function finish(name,source,color,roughness=source.roughness){
    const m=source.clone();m.name=name;m.color.setHex(color);m.roughness=roughness;return m;
  }
  kit.sapele=finish('sapele',kit.batten,0xffffff,.85);
  kit.marble=finish('marble',kit.tread,0xffffff);
  kit.rock=finish('rock',kit.concrete,0x526457);
  kit.wet=finish('wet',kit.concrete,0xaebfbe,.45);
  kit.linen=finish('linen',kit.tread,0xd3c5ae);
  kit.ocean=scaleMosaic(T);
  kit.gold=kit.amber;
  kit.white.color.setHex(0xe1eaef);
  kit.trim.color.setHex(0x151f2b);
  kit.tile.color.setHex(0xaac5cb);
  kit.floor.color.setHex(0xb1c6d6);
  const unit=new T.BoxGeometry(1,1,1),transform=new T.Object3D();
  unit.setAttribute('color',new T.BufferAttribute(new Float32Array(72).fill(1),3));
  const painted=new T.MeshStandardMaterial({roughness:.53,metalness:.13});
  function draw(parent){
    return (name,x,y,z,w,h,d,rx=0,ry=0,rz=0)=>{
      const tint=name.startsWith('#'),material=tint?painted:kit[name];
      if(!material)throw Error('Unknown aquarium finish '+name);
      const key=(parent===root?'':'roof-')+(tint?'paint':name);
      if(!instances.has(key))instances.set(key,{material,parent,items:[]});
      transform.position.set(x,y,z);transform.rotation.set(rx,ry,rz);transform.scale.set(w,h,d);transform.updateMatrix();
      instances.get(key).items.push({matrix:transform.matrix.clone(),color:tint?new T.Color(name):null});
    };
  }
  const part=draw(root),roofPart=draw(roofGroup);
  for(const b of [...layout.slabs,...layout.boxes]){
    if(!b.material)continue;
    const draw=layout.roofs.includes(b)?lids:world;
    draw.box(kit[b.material],...b.min,...b.max);
  }
  for(const {points,normal} of layout.vault){
    world.face(kit.dado,points,normal.map(n=>-n));
    world.face(kit.dado,points,normal);
  }
  // The wall thickness wraps both door reveals. One extra instance on
  // each tread keeps the 350 mm band measured from finished floor level.
  function trim(x,y,z,X,Z){
    part('kickplate',(x+X)/2,y+.175,(z+Z)/2,X-x+.029,.35,Z-z+.029);
  }
  kit.kickplate=kit.trim;
  for(const {min:[x,y,z],max:[X,Y,Z],grade,material} of layout.walls){
    if(grade){
      const {ya,yb,count,across}=grade;
      for(let i=0;i<count;i++){
        const t=i/count,u=(i+1)/count,base=ya+(yb-ya)*(t+u)/2;
        if(across)trim(x+(X-x)*t,base,z,x+(X-x)*u,Z);
        else trim(x,base,z+(Z-z)*t,X,z+(Z-z)*u);
      }
    }else{
      trim(x,y,z,X,Z);
      if(material==='rock'||Y-y<2.5)continue;
      const band=(mat,dy,h,d)=>part(mat,(x+X)/2,y+dy,(z+Z)/2,X-x+d,h,Z-z+d);
      const home=material==='linen',plant=material==='concrete'||material==='steel';
      const stripe=home?'#a6845c':plant?'#cd8337':'teal';
      world.box(home?kit.sapele:plant?kit.steel:kit.dado,x-.008,y+.35,z-.008,X+.008,y+1.02,Z+.008);
      band('silver',1.036,.034,.043);band(stripe,1.12,.075,.032);
      band('dark',Y-y-.23,.39,.07);
      if(Y-y>4){
        band(stripe,3.86,.15,.028);
        band('silver',3.71,.036,.04);
        const n=Math.ceil(Math.max(X-x,Z-z)/3.3);
        for(let i=1;i<n;i++){
          const t=i/n,d=Y-y-.39;
          part(plant?'steel':'silver',X-x>Z-z?x+t*(X-x):(x+X)/2,y+.35+d/2,
            Z-z>X-x?z+t*(Z-z):(z+Z)/2,X-x>Z-z?.082:X-x+.073,d,Z-z>X-x?.082:Z-z+.073);
        }
      }
    }
  }
  // The stream bed sits below the two exposed deck-to-wall contacts.
  trim(15,0,86,30,86.2);
  trim(30,0,76,30.22,80);
  for(const {x,z,X,Z,ya,yb,count,across,material,kind} of layout.ramps){
    for(let i=0;i<count;i++){
      const a=i/count,b=(i+1)/count,top=ya+(yb-ya)*(a+b)/2;
      const u=across?x+a*(X-x):x,U=across?x+b*(X-x):X;
      const v=across?z:z+a*(Z-z),V=across?Z:z+b*(Z-z);
      world.box(kit[material],u,top-.28,v,U,top,V);
      const edge=yb>ya?.041:-.041;
      part(kind==='garden'?'dark':'yellow',across?(yb>ya?u:U)+edge:(x+X)/2,top+.006,
        across?(z+Z)/2:(yb>ya?v:V)+edge,across?.048:U-u,.012,across?V-v:.048);
    }
  }
  for(const {axis,sign,at,start,end,h,y,label,back} of layout.portals){
    const mid=(start+end)/2,w=end-start;
    function frame(mat,u,v,width,height,depth,offset=0){
      if(axis===2)part(mat,u,y+v,at+offset,width,height,depth);
      else part(mat,at+offset,y+v,u,depth,height,width);
    }
    frame('dark',mid,h+.28,w+.38,.66,.68);
    for(const s of [-1,1]){
      const u=mid+s*(w/2+.04);
      frame('steel',u,h/2,.19,h,.58);
      frame('silver',u,h/2,.092,h,.62);
      frame('trim',u,.175,.23,.35,.63);
      const dir=s*sign,offset=dir*.35;
      const word=s===-1?label:back;
      const warm=/POMPES|ENTRETIEN|FILTRATION|CUISINE/.test(word);
      const colour=warm?'#ffb658':'#61e1de';
      print.sign(word,axis===2?mid:at+offset,y+h+.31,axis===2?at+offset:mid,
        w-.14,.46,axis===2?(dir>0?0:Math.PI):dir*Math.PI/2,warm?'#502819':'#063747','#fffdeb',colour);
      frame('silver',mid,h+.569,w+.12,.029,.048,dir*.341);
      frame('trim',mid,h+.631,w+.27,.094,.125,dir*.32);
      for(const side of [-1,1]){
        const u=mid+side*(w/2+.073);
        frame('trim',u,h*.5,.186,h-.66,.047,dir*.326);
        frame(warm?'#cd6e24':'teal',u,h*.5,.114,h-.68,.021,dir*.359);
        frame(warm?'gold':'cyan',u,h-.687,.065,.499,.012,dir*.375);
        frame('steel',u,h-.089,.245,.202,.122,dir*.351);
        frame('silver',u,.392,.217,.076,.109,dir*.35);
      }
      frame(warm?'gold':'cyan',mid,h-.044,w-.23,.034,.18,dir*.19);
    }
    fixture(axis===2?mid:at,y+h,axis===2?at:mid,0xbbf5ff,.93,axis===0,y<-.5);
  }
  const mesh=new T.Mesh(),matrix=new T.Matrix4();
  const crates=createEnvironmentArtKit(T,(_,type)=>type==='wood'?kit.wood:kit.steel);
  for(const {kind,x,y,z,w,h,d} of layout.props)if(kind==='crate'){
    const braces=crates.crate(w,h,d);
    for(const side of [-1,1]){
      const face=z+side*(d/2+.019);
      part('white',x+w*.24*side,y+h*.29,face,.324,.176,.012);
      for(let i=0;i<8;i++)part('dark',x+(w*.24-.084+i*.023)*side,y+h*.29,face+side*.01,.01,.086,.009);
      // Two tension straps wrap over the lid. Their buckles and the
      // freight plate stay inside the profile of the existing wooden cleats.
      const strap=z+d*.313*side;
      part('trim',x,y+h+.008,strap,w+.04,.018,.047);
      for(const s of [-1,1]){
        const end=x+s*(w*.5+.017);
        part('trim',end,y+h*.5,strap,.015,h,.047);
        part('silver',end+s*.011,y+h*.72,strap,.023,.109,.084);
        part('dark',end+s*.021,y+h*.72,strap,.014,.065,.046);
      }
      const u=x+side*w*.5;
      part('dark',u+side*.006,y+h*.54,z,.015,.253,.434);
      print.sign('AB',u+side*.018,y+h*.54,z,.406,.224,side*Math.PI/2,'#155596');
    }
    braces.position.set(x,y+h/2,z);
    // Feed the shared crate fittings into the same material batches as the
    // gallery so each wood rail or bolt costs no additional draw call.
    for(const group of braces.children)for(let i=0;i<group.count;i++){
      group.getMatrixAt(i,matrix);matrix.decompose(mesh.position,mesh.quaternion,mesh.scale);
      mesh.position.add(braces.position);mesh.geometry=group.geometry;
      mesh.material=group.material.name.includes('wood')?kit.batten:kit.steel;
      world.model(mesh);
    }
  }

  const api={G,root,layout,roofGroup,roofPart,part,world,kit,sign:print.sign,fixture,chop:bastionChop(T)};
  const swim=ocean(api),flow=forest(api);
  interiors(api);machinery(api);gallery(api);
  world.build(root);lids.build(roofGroup);print.build(root);
  for(const [name,{material,parent,items}] of instances){
    const batch=new T.InstancedMesh(unit,material,items.length);
    batch.name='abyss-'+name;
    items.forEach(({matrix,color},i)=>{batch.setMatrixAt(i,matrix);if(color)batch.setColorAt(i,color);});
    batch.computeBoundingSphere();parent.add(batch);
  }
  illuminate(T,root,layout,lamps);
  let staticDraws=0,triangles=0;
  root.traverse(o=>{
    if(!o.isMesh)return;
    o.castShadow=false;o.receiveShadow=false;
    staticDraws++;
    triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.count??1);
  });
  return {staticDraws,triangles,trimCount:instances.get('kickplate').items.length,
    update(dt){swim(dt);flow(dt);},cutaway(active){roofGroup.visible=!active;}};
}
