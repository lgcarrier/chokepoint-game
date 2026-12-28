import { basiliqueMaples } from '../basilique/basilique-landscape.js';
import { createNocturneBatches } from '../../shared/nocturne-art.js';
import { gutterLeaves } from './street.js';

// Thin planting strips cut into the asphalt of the ruelle. The flush beds
// stop short of gates, stair wells and the bins. Only the existing solid
// fences and shed sides carry climbing vines above ankle height.
function verges({k,draw,range,litter,note}) {
  const {sin,cos,PI}=Math;
  const beds=[
    // Wall X, first and last Z, outward sign, creeper height.
    [44,24.36,26.14,1,0],[44,27.75,29.14,1,0],[48.4,22.34,23.92,-1,0],
    [48.4,25.74,27.75,-1,0],[53.6,31.71,33.49,-1,0],[53.6,36.75,39.89,-1,0],
    [45.45,33.5,37.31,1,2.2],[36.2,45.38,49.58,1,1.89],
    [53.8,40.19,43.96,-1,2.72],[53.8,49.28,56.97,-1,2.61],
    [37,50.42,52.87,1,0],[37,56.66,59.41,1,0],[37,63,65.32,1,0],
    [37,71.25,74.85,1,0],[54,59.75,61.32,-1,0],[54,70.16,74.59,-1,0]
  ];
  for(const [x,a,b,s,H] of beds){
    note('alley-verge');
    const p=(z,y,d)=>[x+s*d,y,z];
    const n=Math.ceil((b-a)/.17);
    const lip=i=>p(a+(b-a)*i/n,.008,.092+.235*Math.sin(PI*i/n)+.063*sin(2.3*i));
    for(let i=0;i<n;i++){
      const z=a+(b-a)*i/n;
      draw.polygon(k.gravel,[p(z,.008,.03),lip(i),lip(i+1),p(a+(b-a)*(i+1)/n,.008,.03)],
        [0,1,0],.19+.04*cos(i));
      const d=.093+.113*sin(PI*i/n),height=range(.18,.41);
      // Fold each hosta blade along its rib. Its tip curls back down.
      for(let j=0;j<7;j++){
        const angle=j*2.4+i*.81,r=range(.055,.191),h=height*range(.57,1);
        const leaf=(t,w,y)=>p(z+r*t*cos(angle)-w*sin(angle),.013+h*y,
          Math.max(.027,d+r*t*sin(angle)+w*cos(angle)));
        const m=j%3?k.moss:k.foliage;
        for(const edge of [-1,1]){
          draw.polygon(m,[leaf(0,0,0),leaf(.52,.038*edge,.77),leaf(1,0,.72),leaf(.51,0,.94)],
            [0,1,0],range(.87,1.65));
        }
      }
      if(i%8!==3)continue;
      // Maple drifts settle along the irregular lip, away from the roots.
      for(let j=0;j<16;j++){
        const angle=range(0,2*PI),r=range(.049,.12),depth=.315+range(0,1)**2*.55;
        const t=z+range(-.39,.39),h=range(.011,.037);
        const at=(u,v)=>p(t+r*(u*sin(angle)+v*cos(angle)),h+.004*u,depth+r*(u*cos(angle)-v*sin(angle)));
        const u=j%2?.753:.503,v=j%4<2?.003:.253;
        draw.polygon(litter,[at(-1,-1),at(1,-1),at(1,1),at(-1,1)],[0,1,0],range(.58,1.11),
          [[u,v],[u+.244,v],[u+.244,v+.244],[u,v+.244]]);
      }
    }
    if(!H)continue;
    const count=Math.floor((b-a)*1.75);
    for(let i=0;i<count;i++){
      const base=a+(i+.5)*(b-a)/count,h=H*range(.36,1),steps=Math.ceil(h/.128);
      const q=t=>p(base+.143*sin(t*7.45+3*i)+.072*sin(t*18),t*h,.083);
      for(let j=0;j<steps;j++){
        draw.beam(k.wood,q(j/steps),q((j+1)/steps),.014);
        for(const edge of [-1,1]){
          const [,y,z]=q((j+.5)/steps),r=range(.065,.134);
          const l=(u,v,fold)=>p(z+edge*r*(u+.29*v),y+r*(v-.44*u),.086+r*fold);
          const m=range(0,1)>.885?k.wine:j%3?k.foliage:k.moss;
          for(const t of [-1,1])draw.polygon(m,
            [l(0,0,0),l(.22,.61*t,.2),l(.78,.47*t,.31),l(1.48,0,.05),l(.62,0,.51)],
            [s,0,0],range(.9,1.93));
        }
      }
    }
  }
}

// Use the same atlas and wind field as the Mount Royal woods. Street maples
// are pruned high for sight lines and have a separate, flared root collar.
export function streetMaples({T,k,draw,cub,layout,root,climate,note},distant) {
  const {sin,cos,PI}=Math,clock={value:0},tau=2*PI;
  let state=9176;
  const random=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
  const range=(a,b)=>a+random()*(b-a);
  const {spray,litter}=basiliqueMaples(T,random,clock,climate);
  const bark=k.wood.clone();
  bark.name='ruelle-maple-bark';bark.color.setHex(0x67574e);
  const nursery=createNocturneBatches(T),sample=new T.Group();
  const stem=t=>[.006*sin(8*t),t,.01*(1-cos(t*6))];
  function limb(a,b,r,R,n){
    const axis=new T.Vector3(...b).sub(new T.Vector3(...a)).normalize();
    const u=new T.Vector3(1,0,0).cross(axis).normalize(),v=axis.clone().cross(u);
    const edge=(p,d,t)=>new T.Vector3(...p).addScaledVector(u,d*cos(t)).addScaledVector(v,d*sin(t)).toArray();
    for(let i=0;i<n;i++){
      const t=tau*i/n,q=tau*(i+1)/n;
      nursery.polygon(bark,[edge(a,r,t),edge(a,r,q),edge(b,R,q),edge(b,R,t)],edge([0,0,0],1,t),
        range(.65,1.12),[[i*.28,a[1]*10],[(i+1)*.28,a[1]*10],[(i+1)*.28,b[1]*10],[i*.28,b[1]*10]]);
    }
  }
  function sprayAt([x,y,z],a,r,tilt,dense){
    const p=(u,v)=>[x+r*(u*cos(a)-v*sin(a)*sin(tilt)),y+v*r*cos(tilt),z+r*(u*sin(a)+v*cos(a)*sin(tilt))];
    const l=dense?.503:.003;
    nursery.polygon(spray,[p(-1,-1),p(1,-1),p(1,1),p(-1,1)],[0,1,0],
      (.27+.92*y)*range(.8,1.1),[[l,.503],[l+.494,.503],[l+.494,.997],[l,.997]]);
  }
  limb(stem(-.015),stem(.057),.037,.022,11);
  limb(stem(.057),stem(.34),.022,.016,11);
  limb(stem(.34),stem(.73),.016,.008,8);
  limb(stem(.73),stem(.94),.008,.002,6);
  for(let i=0;i<14;i++){
    const t=i/14,azimuth=i*2.39996,y=.35+.43*t,r=range(.13,.178)*(1-.8*t*t);
    const fork=[r*cos(azimuth),y+range(.05,.11),r*sin(azimuth)];
    limb(stem(y),fork,.009,.004,5);
    for(let j=-1;j<=1;j++){
      const a=azimuth+j*.57,d=range(.065,.096)*(1-.77*t*t);
      const tip=[fork[0]+d*cos(a),y+range(.133,.19),fork[2]+d*sin(a)];
      limb(fork,tip,.004,.001,3);
      sprayAt(tip,a+1.57,range(.097,.137),range(-.72,.56),j===0);
      sprayAt(tip,a,range(.078,.111),range(-1.31,-.68),false);
      if(j===0||i%3===1){
        const edge=tip.map((p,n)=>p+.26*(p-fork[n]));
        sprayAt(edge,a+.82,.068+.011*cos(i),.79*sin(i*3.5+j),false);
      }
    }
  }
  nursery.build(sample);
  const trees=layout.props.filter(p=>p.kind==='tree').concat(distant);
  const palette=[0xdb491e,0xf6af2e,0xe56d26,0xd39424,0xcc3b1b,0xf5c444,0xc97022,0x929737];
  const frame=new T.Object3D(),color=new T.Color();
  for(const {geometry,material} of sample.children){
    if(material===spray){
      // Shade a volume rather than the flat individual leaf sprays.
      const {normal,position}=geometry.attributes,dir=new T.Vector3();
      for(let j=0;j<position.count;j++){
        dir.fromBufferAttribute(position,j);dir.y-=.54;dir.normalize();
        normal.setXYZ(j,dir.x,dir.y,dir.z);
      }
    }
    const mesh=new T.InstancedMesh(geometry,material,trees.length);
    mesh.name=material===spray?'ruelle-crowns':'ruelle-trunks';
    trees.forEach(({x,y,z,h},i)=>{
      const width=h*(.83+.09*cos(i*15.2));
      frame.position.set(x,y,z);frame.rotation.y=i*2.4;
      frame.scale.set(width,h,width);frame.updateMatrix();
      mesh.setMatrixAt(i,frame.matrix);
      if(material===spray)mesh.setColorAt(i,color.setHex(palette[i%palette.length]).multiplyScalar(range(1.22,1.82)));
    });
    mesh.castShadow=mesh.receiveShadow=true;
    mesh.computeBoundingSphere();root.add(mesh);
  }

  // Each tree pit uses a flush stone surround. Keep the drifts on the
  // uncovered street slabs and clear of openings down into the cellar.
  const contains=({min,max},x,z)=>min[0]<x&&x<max[0]&&min[2]<z&&z<max[2];
  const ground=layout.slabs.filter(b=>b.max[1]===0);
  const overhead=layout.slabs.filter(b=>b.min[1]>0).concat(layout.roofs);
  for(const {x,y,z} of trees){
    note('street-maple');
    cub(k.gravel,x,y+.004,z,1.26,.012,1.26,.37);
    for(const s of [-1,1]){
      cub(k.limestone,x+s*.665,y,z,.1,.048,1.43,.74);
      cub(k.limestone,x,y,z+s*.665,1.23,.048,.1,.74);
    }
    for(let i=0;i<105;i++){
      const a=range(0,tau),d=range(.45,4.2);
      const X=x+d*cos(a),Z=z+d*sin(a),r=range(.049,.119);
      if(!ground.some(b=>contains(b,X,Z))||overhead.some(b=>contains(b,X,Z)))continue;
      const t=range(0,tau),u=i%2?.753:.503,v=i%4<2?.003:.253;
      const h=range(.006,.017)+(Math.max(Math.abs(X-x),Math.abs(Z-z))<.72?.034:0);
      const corner=(s,w)=>[X+r*(s*cos(t)-w*sin(t)),y+h+.004*s,Z+r*(s*sin(t)+w*cos(t))];
      draw.polygon(litter,[corner(-1,-1),corner(1,-1),corner(1,1),corner(-1,1)],[0,1,0],range(.61,1.25),
        [[u,v],[u+.244,v],[u+.244,v+.244],[u,v+.244]]);
    }
  }
  verges({k,draw,range,litter,note});
  gutterLeaves(draw,litter,ground,layout.boxes,range,note);
  const still=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  return dt=>{if(!still&&Number.isFinite(dt))clock.value+=dt;};
}
