import {addSandstonePalms} from '../../shared/sandstone-palms.js';
import {ribbonUV} from './inlay.js';

// Unplayable old quarter, built out to the horizon. Keep the low roof
// between A and the souk below both shooting positions.
export function district(G,skyline,k,mesh){
  const {box,lathe,face}=mesh;
  let seed=6543;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  function house(x,z,X,Z,y,bottom=-7,details=true){
    const m=rand()>.67?k.clay:k.plaster,shade=.7+.43*rand();
    box(m,x,bottom,z,X,y,Z,{top:k.adobe,shade});
    box(k.adobe,x-.086,y-.129,z-.086,X+.086,y+.054,Z+.086,{shade});
    for(const u of [x,X-.26])box(m,u,y,z,u+.26,y+.427,Z,{shade});
    for(const v of [z,Z-.26])box(m,x+.26,y,v,X-.26,y+.427,v+.26,{shade});
    if(rand()<.42){
      const a=x+.75+(X-x-2)*rand(),b=z+.75+(Z-z-2)*rand();
      box(m,a,y,b,a+.61,y+1.39,b+.66);
      box(k.limestone,a-.064,y+1.3,b-.05,a+.673,y+1.42,b+.716);
    }
    if(!details)return;
    for(const s of [0,1]){
      const across=s===0,sign=(across?z:x)>50?-1:1;
      const span=across?X-x:Z-z;
      const p=(u,v,d)=>across?[x+u,y+v,(sign>0?Z:z)+sign*d]:[(sign>0?X:x)+sign*d,y+v,z+u];
      const panel=(m,u,v,d,w,h)=>face(m,[p(u,v,d),p(u+w,v,d),p(u+w,v+h,d),p(u,v+h,d)],across?[0,0,sign]:[sign,0,0]);
      for(let j=.88;j<span-1.06;j+=2.22+rand()){
        panel(k.wood,j-.09,-2.71,.021,.99,1.42);
        panel(rand()<.15?k.windowLit:k.shadow,j,-2.64,.034,.809,1.24);
        panel(k.wood,j+.377,-2.64,.04,.055,1.24);
        panel(k.marble,j-.158,-2.77,.052,1.12,.127);
        if(rand()>.48)panel(k.shutter,j+.89,-2.64,.03,.33,1.27);
      }
    }
  }
  for(const block of [
    [23.2,43,30,54,6.04],[30,43,35.44,56.8,5.58],[32.48,30,35.82,42,3.61],
    [22.2,56.16,29,64,7.04],[29.2,57,35.41,66,8.28],[31.6,66.2,43,73.32,5.9],
    [32,9,35.7,18,11.35],[56.11,32.31,57.49,35.4,6.84],
    [60.6,44,63.9,54.62,9.16],[60.6,54.7,69,62.72,7.44],
    [64.35,50.3,70.31,54.24,7.93],[70.5,50.4,75.18,61,6.12],
    [54.62,60.5,60.5,65.4,7.56],[54.7,70.61,65,74.26,9.26],[65.15,70.66,75.3,81.48,7.62],
    [58.5,74.54,64.94,81.37,6.22],[86.55,53.18,97,65.2,7.88],
    [86.56,65.5,94.58,72,8.9],[86.57,72.16,95.13,84.3,6.2],
    [64.8,88.55,76.48,98.2,6.3],[76.62,88.55,88.4,97.7,7.5],
    [78.3,4.55,88.3,11.3,8.5],[88.66,4.7,96.3,15.95,10.6],
    [1.14,6,7,17.7,10.26],[8,2,18.6,9.91,12.3],[19,3,30.65,11.72,11.2],
    ])house(...block);
  // Above the tunnels, continuous inhabited roofs conceal the cutaway.
  for(const [x,z,X,Z,y,base] of [
    [76,56,85.95,66.3,6.52,2.68],[76,66.43,86,78.1,8.87,2.68],
    [76.1,78.32,86,87.88,6.31,2.68],[68.66,82.1,76,87.55,7.49,2.68],
    [54.94,66.05,64,69.88,5.82,2.02],[64.21,66.1,75.8,69.88,5.2,2.02],
    [44.86,62.41,53.58,73.57,5.36,2.29]
  ])house(x,z,X,Z,y,base,false);
  for(let r=0;r<3;r++)for(const sign of [-1,1])for(const axis of [0,1]){
    const a=sign<0?-9-r*10:100+r*10;
    for(let i=-30;i<135;){
      const w=5+rand()*9,d=6.9+rand()*2.86,h=5+rand()*8+r*1.6;
      if(axis)house(i,a,i+w,a+d,h,-7,r<2);
      else house(a,i,a+d,i+w,h,-7,r<2);
      i+=w+.35+rand()*.47;
    }
  }
  box(k.gravel,-430,-7.7,-430,530,-6.73,530);
  // Slender tile-banded watch towers break up the flat earth roofline.
  for(const [x,z,y,w] of [[8.1,-5,20,3.8],[65.7,56.9,16.72,3.75],[103.4,9,19,4],[-5.6,76,17,4.36],
    [43.6,-10,21,4.2],[87,106,22.3,4.31]]){
    const b=(m,t,r,h)=>box(m,x-r,t,z-r,x+r,t+h,z+r);
    b(k.adobe,0,w/2,y);b(k.tile,y-1.32,w*.508,.69);b(k.marble,y-.68,w*.52,.19);
    b(k.wood,y-.48,w*.54,.12);b(k.enamel,y-.385,w*.583,.156);
    b(k.wood,y-4.18,w*.512,.141);b(k.tile,y-4.45,w*.504,.268);
    for(const side of [-1,1])for(const axis of [0,2]){
      const point=(u,v,d)=>{
        const a=[x,y+v,z];a[axis]+=side*(w/2+d);a[2-axis]+=u;return a;
      };
      const n=axis?[0,0,side]:[side,0,0];
      for(const u of [-.59,.59]){
        for(let i=0;i<8;i++){
          const p=(j,r)=>point(u+r*Math.cos(j*Math.PI/8),-1.86+r*Math.sin(j*Math.PI/8),.039);
          face(k.marble,[p(i,.27),p(i,.4),p(i+1,.4),p(i+1,.27)],n);
          face(k.shadow,[point(u,-1.86,.034),p(i,.271),p(i+1,.271)],n);
        }
        for(const s of [-1,1]){
          const c=u+s*.34;
          face(k.marble,[point(c-.06,-3.8,.04),point(c+.06,-3.8,.04),
            point(c+.06,-1.85,.04),point(c-.06,-1.85,.04)],n);
        }
      }
      for(const u of [-1,1]){
        const a=point(u*(w/2-.195),-4.09,.037),b=point(u*(w/2-.195),-1.29,.037);
        mesh.beam(k.clay,a,b,.144,.097);
      }
      face(k.inlay,[point(-w/2,-1.3,.048),point(w/2,-1.3,.048),
        point(w/2,-.7,.048),point(-w/2,-.7,.048)],n,1,ribbonUV(0,w,.6));
    }
    for(let i=0;i<6;i++)for(const s of [-1,1]){
      const u=w*(i/5-.5);
      box(k.marble,x+u-.21,y,z+s*w/2-.14,x+u+.21,y+.64,z+s*w/2+.14);
      box(k.marble,x+s*w/2-.14,y,z+u-.21,x+s*w/2+.14,y+.64,z+u+.21);
    }
    for(const s of [-1,1])for(const d of [-.59,.59]){
      box(k.shadow,x+d-.28,y-3.79,z+s*w/2-.024,x+d+.28,y-1.81,z+s*w/2+.024);
      box(k.shadow,x+s*w/2-.024,y-3.79,z+d-.28,x+s*w/2+.024,y-1.81,z+d+.28);
    }
    b(k.plaster,y,w*.25,2.44);b(k.tile,y+1.92,w*.26,.32);b(k.enamel,y+2.33,w*.327,.16);
    lathe(k.enamel,x,y,z,[[2.48,1.57],[3.81,.19],[3.92,.1]],4,Math.PI/4);
    lathe(k.brass,x,y,z,[[3.74,.061],[4.13,.117],[4.26,.206],[4.49,.07],[5,.026]],10);
  }
  for(const [x,z,y,r] of [[26.3,59.75,7.04,2.88],[79.85,70.61,8.87,3.07],
    [27,-5,11,5.6],[62,-12,11,6.2],[104,39,12.35,4.14],[34,69.4,5.9,2.51]]){
    const profile=Array.from({length:14},(_,i)=>[r*.85*Math.sin(i*Math.PI/26),r*Math.cos(i*Math.PI/26)]);
    // The drum stays within the inhabited storey above the cellar vault.
    lathe(k.plaster,x,0,z,[[y-4,r],[y-.28,r],[y-.23,r*1.04],[y,r*1.04]],28);
    lathe(k.enamel,x,y,z,[[-.24,r*1.05],[-.082,r*1.05]],28);
    lathe(k.marble,x,y,z,profile,40);
    for(let j=0;j<16;j++){
      const angle=j*Math.PI/8;
      const at=(a,i)=>[x+(profile[i][1]+.012)*Math.cos(a),y+profile[i][0],z+(profile[i][1]+.012)*Math.sin(a)];
      for(let i=0;i<12;i++)face(k.enamel,[at(angle,i),at(angle+.018,i),at(angle+.018,i+1),at(angle,i+1)],[0,1,0],.73);
    }
    lathe(k.brass,x,y+r*.85,z,[[-.122,r*.24],[-.033,r*.194],[.061,r*.108],[.101,.081]],24);
    lathe(k.brass,x,y+r*.85,z,[[0,.1],[.3,.055],[.4,.126],[.56,.047],[.94,.017]],10);
  }
  const palms=[[4.86,0,32,12],[33.74,0,46.8,10.7],[28.4,0,57,10.8],[20,-1,98,12.12],
    [31,0,4.55,13.6],[58.5,0,1.3,12],[88,0,8,17.81],[96,0,44,11.43],
    [66.23,0,54,13.25],[61.3,0,63.4,10.6],[73,0,77,13.23],[32,0,72.4,10.12],
    [27,0,9,17.25],[0,0,83,11.8]];
  addSandstonePalms(G,skyline,palms.map(([x,y,z,height],i)=>({
    position:[x,y,z],height,width:height*.638,yaw:i*2.4,setting:'grove'
  })),k,mesh);
  // This call creates private instanced crown geometry for Medina. Bend
  // only the upright inner fans, keeping blades and midribs registered.
  for(const {geometry:g,name} of skyline.children){
    if(!/^sandstone-date-palm-interior-(leaf|lime)$/.test(name))continue;
    const p=g.attributes.position;
    for(let i=0;i<p.count;i++){
      const t=Math.max(0,p.getY(i)-.83);
      p.setXYZ(i,p.getX(i)*(1+.84*t),p.getY(i)-.53*t,p.getZ(i)*(1+.84*t));
    }
    g.computeVertexNormals();g.computeBoundingSphere();
  }
}
