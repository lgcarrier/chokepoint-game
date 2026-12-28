import { quebecArtKit,quebecProps } from '../../shared/basilique-art.js';
import { matchMaterial } from '../../shared/industrial-materials.js';
import { ceramic } from '../line42/finishes.js';
import { brick,timber } from './finishes.js';
import { murals } from './murals.js';
import { plateau,joinery as sashWindows } from './plateau.js';
import { depanneur } from './depanneur.js';
import { street } from './street.js';
import { interiors } from './interiors.js';
import { bakeStreetLight } from './lighting.js';
import { joinery } from './joinery.js';

function signs(T,draw){
  const sheet=document.createElement('canvas'),slots=new Map();
  sheet.width=2048;sheet.height=4096;
  const ctx=sheet.getContext('2d'),map=new T.CanvasTexture(sheet);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  const m=new T.MeshStandardMaterial({name:'ruelle-enamel',map,roughness:.42,emissiveMap:map,emissive:0x646464});
  return (text,x,y,z,w,h,yaw=0,bg='#163e38',fg='#fff')=>{
    const key=[text,bg,fg,w/h].join('|');
    if(!slots.has(key)){
      const i=slots.size,u=i%2*1024,v=(i>>1)*144;
      if(v+144>sheet.height)throw Error('Ruelle sign sheet full');
      ctx.fillStyle=bg;ctx.fillRect(u,v,1024,144);
      ctx.save();
      const civic=/^(rue |av\.|RUELLE|SOUS-SOL|LIVRAISON|SORTIE|RÉSERVE|ENTREPÔT|CAISSE|[←AB])/.test(text);
      if(civic){
        ctx.lineWidth=4;ctx.strokeStyle=fg;ctx.globalAlpha=.78;
        ctx.beginPath();ctx.roundRect(u+10,v+8,1004,128,12);ctx.stroke();
        ctx.fillStyle=fg;
        for(const x of [u+27,u+997]){ctx.beginPath();ctx.arc(x,v+72,4,0,2*Math.PI);ctx.fill();}
        ctx.globalAlpha=1;
      }
      ctx.translate(u+512,v+76);
      ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold '+(civic?92:101)+'px Arial, sans-serif';
      ctx.fillStyle=fg;ctx.scale(1024*h/(144*w),1);ctx.fillText(text,0,0,(civic?123:133)*w/h);
      ctx.restore();
      const a=(u+2)/2048,b=(u+1022)/2048,c=1-(v+142)/4096,d=1-(v+2)/4096;
      slots.set(key,[[a,c],[b,c],[b,d],[a,d]]);
    }
    const point=(s,t)=>[x+s*w*.5*Math.cos(yaw),y+t*h*.5,z-s*w*.5*Math.sin(yaw)];
    draw.polygon(m,[point(-1,-1),point(1,-1),point(1,1),point(-1,1)],[Math.sin(yaw),0,Math.cos(yaw)],1,slots.get(key));
  };
}

// Collapse differently coloured painted fittings into one vertex-colour draw.
function mergePaint(T,root,colors){
  const meshes=root.children.filter(o=>colors.has(o.material));
  if(!meshes.length)return;
  const count=meshes.reduce((n,m)=>n+m.geometry.attributes.position.count,0);
  const geo=new T.BufferGeometry(),index=[];
  for(const [name,w] of [['position',3],['normal',3],['color',3],['uv',2]])
    geo.setAttribute(name,new T.BufferAttribute(new Float32Array(count*w),w));
  let first=0;
  for(const part of meshes){
    const g=part.geometry,c=g.attributes.color,tint=part.material.color;
    for(let i=0;i<c.count;i++)c.setXYZ(i,c.getX(i)*tint.r,c.getY(i)*tint.g,c.getZ(i)*tint.b);
    for(const [name,attr] of Object.entries(geo.attributes))attr.array.set(g.attributes[name].array,first*attr.itemSize);
    for(const i of g.index.array)index.push(first+i);
    first+=c.count;root.remove(part);g.dispose();part.material.dispose();
  }
  geo.setIndex(index);geo.computeBoundingSphere();
  const batch=new T.Mesh(geo,new T.MeshStandardMaterial({name:'ruelle-paint',vertexColors:true,roughness:.62}));
  batch.castShadow=batch.receiveShadow=true;root.add(batch);
}

// Continue across all four returns. Following each tread locally also leaves
// the outside of the east stair at street grade and keeps the doorways open.
function skirting({layout,k,draw}){
  const trim=k.darkStone.clone();trim.name='ruelle-baseboard';trim.color.setHex(0x544c47);
  let strips=0;
  function band(x,y,z,X,Z){
    draw.box(trim,[x-.018,y,z-.018],[X+.018,y+.35,Z+.018]);strips++;
  }
  for(const {id,min:[x,y,z],max:[X,,Z],grade} of layout.walls){
    if(!grade)band(x,y,z,X,Z);
    else{
      const {start,end}=grade;
      if(y===0)band(x,y,z,X,Z);
      for(let i=0;i<21;i++){
        const t=(i+.5)/21,base=t*(y<0?-3.5:3.4),a=start+(end-start)*i/21,b=start+(end-start)*(i+1)/21;
        const wall=id==='stair-right'?x:id==='stair-left'?X:null;
        band(wall??x,base,Math.min(a,b)+.018,wall??X,Math.max(a,b)-.018);
      }
    }
  }
  for(const [x,z,X,Z] of [[8,23.99,28,24],[36,24,36.01,40],[32,23.99,36,24]])band(x,3.4,z,X,Z);
  return {walls:layout.walls.length,strips,height:.35};
}

export function dress(G,root,layout,climate){
  const T=G.THREE,{daylight}=climate,kit=quebecArtKit(G,daylight,['RUELLE','L E   P L A T E A U']);
  const {draw,lids,k,inventory}=kit,roofs=new T.Group(),paints=new Map();
  const paint=color=>{
    if(!paints.has(color))paints.set(color,new T.MeshStandardMaterial({color,vertexColors:true}));
    return paints.get(color);
  };
  const api={...kit,G,root,daylight,climate,layout,paint,sign:signs(T,draw),windowSheet:sashWindows(T,daylight)};
  const clay=brick(T);
  for(const [name,value] of [['redBrick',0xd57154],['ochreBrick',0xffca7a],['sageBrick',0x92ae8e]]){
    k[name]=clay.clone();k[name].name='ruelle-'+name;k[name].color.setHex(value);
  }
  k.asphalt=matchMaterial(G,'asphalt',false);
  k.tile=ceramic(T,true);
  k.cellar=matchMaterial(G,'concrete',true);
  k.yard=k.cobble.clone();k.yard.color.setRGB(1.4,.82,.61);
  k.wood=timber(T,false);k.wood.color.setHex(0xcf9d74);
  k.cedar=k.wood.clone();k.cedar.name='ruelle-blond-cedar';k.cedar.color.setHex(0xf6d6a8);
  k.parquet=timber(T,true);k.parquet.color.setHex(0xd8a37c);
  k.shed=k.fence=k.wood;
  root.add(roofs);
  const cases=new Set(layout.props.filter(p=>p.kind==='crate').map(p=>p.id));
  for(const b of [...layout.boxes,...layout.slabs]){
    if(!b.material||cases.has(b.id))continue;
    const batch=layout.roofs.includes(b)?lids:draw;
    const deck=b.material==='wood'&&layout.slabs.includes(b);
    batch.box(deck?k.parquet:k[b.material],b.min,b.max);
  }
  for(const {points,material} of layout.infill)draw.polygon(k[material],points,[0,1,0]);
  const trim=skirting(api);
  // Keep the case builder and its cover dimensions. Alternate its seal
  // with a freight stencil on double-width stacks, using the enamel sheet.
  const seals=[0,0];
  const freight={...draw,polygon(m,points,n,shade,uv){
    if(m!==k.seal)return draw.polygon(m,points,n,shade,uv);
    const seal=++seals[n[2]>0?1:0];
    if(seal%2)return draw.polygon(m,points,n,shade,uv);
    const [a,,b]=points;
    const x=(a[0]+b[0])/2,y=(a[1]+b[1])/2,z=(a[2]+b[2])/2;
    const yaw=Math.atan2(n[0],n[2]);
    api.sign('↑  ↑',x,y+.044,z,.21,.14,yaw,'#a97645','#392921');
    api.sign(seal%4?'FRAGILE':'LOT  4362',x,y-.065,z,.365,.087,yaw,'#a97645','#392921');
  }};
  quebecProps(layout,{...api,draw:freight},layout.siteGoals);
  joinery(api);
  street(api);
  murals(api);
  interiors(api);
  depanneur(api);
  const update=plateau(api);
  draw.build(root);lids.build(roofs);
  mergePaint(T,root,new Set(paints.values()));

  let triangles=0,draws=0;
  root.traverse(o=>{
    if(!o.isMesh)return;
    if(o.material.transparent||o.material.isMeshBasicMaterial)o.castShadow=false;
    triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)*(o.count??1)/3;
    draws++;
  });
  return {...kit,inventory,triangles,draws,trim,update,light:cover=>bakeStreetLight(api,cover),cutaway:active=>{roofs.visible=!active;}};
}
