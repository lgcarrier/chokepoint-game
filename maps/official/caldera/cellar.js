import {bottleCase,crate,planter} from '../gorge/props.js';
import {dressEstate} from './estate.js';

// Four wood brands, each 256 px across. Cut little flecks out of the ink
// before the mip chain is generated so fine strokes recede with distance.
function brands(T){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=512;
  const g=canvas.getContext('2d');
  const text=(label,y,size)=>{
    g.font='bold '+size+'px Georgia';
    g.fillText(label,0,y);
  };
  for(let i=0;i<4;i++){
    g.save();g.translate(128+256*(i%2),128+256*(i>>1));
    g.textAlign='center';g.textBaseline='middle';
    g.fillStyle=g.strokeStyle=['#341c11','#561c19','#34251a','#f2deb0'][i];
    if(i<2){
      for(const r of [109,99]){
        g.lineWidth=r===109?7:3;
        g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.stroke();
      }
      text('ΚΤΗΜΑ',-62,23);
      text('ΚΑΛΔΕΡΑ',51,27);
      for(const s of [-1,1])g.fillRect(s*68-12,-9,24,5);
      for(let j=0;j<4;j++)for(let h=0;h<4-j;h++){
        g.beginPath();g.arc((h-(3-j)/2)*20,-30+j*18,9,0,Math.PI*2);g.fill();
      }
    }else{
      text(i===2?'Νº 03':'Νº 17',-6,66);
      for(const y of [-54,36])g.fillRect(-84,y,168,6);
    }
    g.restore();
  }
  g.globalCompositeOperation='destination-out';
  let seed=45793;
  const next=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  for(let j=0;j<13000;j++)g.fillRect(next()*512,next()*512,.5+next(),.6+5*next()**3);
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  return new T.MeshStandardMaterial({name:'caldera-cooper-brand',map,alphaTest:.35,roughness:.91});
}

// Horizontal French oak cooperage. The profile bulges at the bilge.
// Individual staves follow that curve, the steel hoops sit on the wood.
function barrel(k,{face},x,y,z,seed,ink){
  const at=(t,r,a)=>[x+r*Math.cos(a),y+r*Math.sin(a),z+t];
  const sides=16,step=2*Math.PI/sides;
  const profile=[[-.72,.403],[-.44,.454],[0,.484],[.44,.454],[.72,.403]];
  const age=1+.28*Math.cos(seed*11.82);
  for(let j=0;j<sides;j++){
    const a=(j+seed)*step,b=a+step;
    for(let i=1;i<profile.length;i++){
      const [t,r]=profile[i-1],[u,s]=profile[i];
      const shade=age*(.86+.17*Math.sin(seed*19+j*5.5));
      face(k.wood,[at(t,r,a),at(t,r,b),at(u,s,b),at(u,s,a)],
        [Math.cos(a+.2),Math.sin(a+.2),0],shade,
        [[j*.18,t],[j*.18+.17,t],[j*.18+.17,u],[j*.18,u]].map(([v,w])=>[v+Math.cos(seed),w+Math.sin(seed)]));
    }
    for(const sign of [-1,1]){
      const axis=[0,0,sign];
      for(const [t,r,dr] of [[.655,.422,.011],[.48,.451,.009],[.21,.473,.004]]){
        const p=sign*(t-.031),q=sign*(t+.031);
        const tone=1.68+.41*Math.cos(1.74*j+seed);
        face(k.iron,[at(p,r+dr,a),at(p,r+dr,b),at(q,r,b),at(q,r,a)],[Math.cos(a+.2),Math.sin(a+.2),0],tone);
        // Turn the exposed edge of the head hoop back onto the stave.
        if(t>.6)face(k.iron,[at(q,r,a),at(q,r,b),at(q,.408,b),at(q,.408,a)],axis,2.24);
      }
      face(k.wood,[at(sign*.72,.403,a),at(sign*.72,.403,b),at(sign*.72,.368,b),at(sign*.72,.368,a)],axis,age*(1.2+.23*Math.cos(j*3.71)));
      face(k.wood,[at(sign*.72,.368,a),at(sign*.72,.368,b),at(sign*.678,.368,b),at(sign*.678,.368,a)],
        [-Math.cos(a+.2),-Math.sin(a+.2),0],.46);
    }
  }
  for(const s of [-1,1]){
    const ring=Array.from({length:sides},(_,i)=>at(s*.678,.375,(i+seed)*step));
    const tilt=.23*Math.sin(seed*3.17),cs=Math.cos(tilt),sn=Math.sin(tilt);
    const p=(u,v,d)=>[x+s*(u*cs-v*sn),y+v*cs+u*sn,z+s*d],axis=[0,0,s];
    // End planks follow the grain even when a cask has rolled on its crib.
    face(k.wood,ring,axis,age,ring.map(([u,v])=>[cs*(v-y)-s*sn*(u-x)+Math.sin(seed),s*cs*(u-x)+sn*(v-y)]));
    for(let i=-2;i<=2;i++){
      const v=i*.132,w=Math.sqrt(.367**2-v*v);
      face(k.shadow,[p(-w,v,.679),p(w,v,.679),p(w,v+.004,.679),p(-w,v+.004,.679)],axis);
    }
    const hole=(r,d)=>Array.from({length:7},(_,i)=>p(r*Math.cos(i*2*Math.PI/7),-.258+r*Math.sin(i*2*Math.PI/7),d));
    const socket=hole(.057,.677),plug=hole(.038,.712);
    for(let j=0;j<7;j++){
      const i=(j+1)%7;
      face(k.brass,[socket[j],socket[i],plug[i],plug[j]],axis,.82);
    }
    face(k.wood,plug,axis,.46);
    const stamp=Math.floor((seed+13*s)*4.7)%6;
    if(stamp<4){
      const u=.5*(stamp%2),v=.5-.5*(stamp>>1),h=stamp<2?.008:.062;
      face(ink,[p(-.21,h-.21,.681),p(.21,h-.21,.681),p(.21,h+.21,.681),p(-.21,h+.21,.681)],axis,1,
        [[u,v],[u+.5,v],[u+.5,v+.5],[u,v+.5]]);
    }
  }
}

function rack(k,mesh,{x,y,z,w,h},ink){
  const n=Math.round(w/.97);
  for(const t of [-.5,.5]){
    mesh.box(k.wood,x-w/2,y,z+t-.093,x+w/2,y+.134,z+t+.093,{shade:.77});
    // Notched oak cradles sit under the hoops, with an iron shoe on
    // each exposed end. All components stay inside the penetration box.
    for(let i=0;i<=n;i++){
      const a=x-w/2+i*.97;
      const p=(dx,dy,side)=>[a+dx,y+dy,z+t+side*.088];
      const edge=side=>[p(i?-.208:0,.129,side),p(i<n?.208:0,.129,side),
        p(i<n?.101:0,.335,side),p(i?-.101:0,.335,side)];
      const back=edge(-1),front=edge(1);
      mesh.face(k.wood,back,[0,0,-1]);mesh.face(k.wood,front,[0,0,1]);
      for(let j=1;j<4;j++){
        const q=(j+1)%4;
        mesh.face(k.wood,[back[j],front[j],front[q],back[q]],[2-j,1,0],.82);
      }
      if(i===0||i===n){
        const u=a+(i?-.064:.064);
        mesh.box(k.iron,u-.034,y+.008,z+t-.096,u+.034,y+.34,z+t+.096);
        mesh.beam(k.brass,[u,y+.212,z+t],[u,y+.212,z+t+Math.sign(t)*.11],.019);
      }
    }
  }
  for(let row=0;row<(h>1.5?2:1);row++){
    for(let i=0;i<n-row;i++){
      barrel(k,mesh,x+(i-(n-row-1)/2)*.97,y+.576+.82*row,z,x*2.11+z+row+4*i,ink);
    }
  }
}

function burlap(k,{face},{x,y,z,w,h,d}){
  // Staggered woven bags with pinched corners and a raised side seam.
  for(let j=0;j<5;j++)for(let i=0;i<3;i++)for(let p=0;p<2;p++){
    const drift=Math.sin(x+37*i+j*12+p);
    const cx=x+(i-1)*w/3+.038*drift,cz=z+(p-.5)*d/2+.021*drift;
    let previous;
    for(const [v,r] of [[0,.75],[.22,.964],[.5,1],[.59,1.035],[.67,.984],[.89,.91],[1,.69]]){
      const half=t=>Math.sign(t)*Math.sqrt(Math.abs(t));
      const ring=Array.from({length:10},(_,a)=>{
        const q=(a+.5)*Math.PI/5,u=half(Math.cos(q))*r,b=half(Math.sin(q))*r;
        return [cx+w/6*(u+drift*b*.093),y+h*(j+v+.048*drift*u)/5,cz+d/4*b];
      });
      if(previous)for(let a=0;a<10;a++){
        const u=(a+1)%10;
        face(k.sack,[previous[a],previous[u],ring[u],ring[a]],[ring[a][0]-cx,0,ring[a][2]-cz],
          (v===.59?.71:1)*(.88+.14*drift));
      }
      if(v===1)face(k.sack,ring,[0,1,0]);
      previous=ring;
    }
  }
}

function lantern(k,{lathe,beam,face},[x,y,z],post){
  const ring=(m,profile,n=8)=>lathe(m,x,y,z,profile,n);
  if(post){
    ring(k.iron,[[-3.32,.17],[-3.21,.17],[-3.17,.12],[-2.68,.084],[-2.6,.053],[-.37,.042],[-.25,.096]]);
    ring(k.brass,[[-2.83,.107],[-2.792,.107],[-2.77,.089]]);
    ring(k.brass,[[-.466,.074],[-.418,.057]]);
  }
  ring(k.iron,[[-.28,.087],[-.209,.178],[-.173,.143]]);
  ring(post?k.lantern:k.goldLight,[[-.177,.127],[.171,.18]]);
  ring(k.iron,[[.17,.211],[.205,.211],[.33,.06],[.409,.022]]);
  if(!post)ring(k.brass,[[-.35,.016],[-.285,.06],[-.266,.052]],6);
  // Narrow collars wrap the glass at the exact tangent of the lantern.
  // Only the exposed face of each brass band needs geometry.
  for(const [t,r,dr] of [[-.21,.18,-.012],[.067,.166,.003],[.197,.214,-.01]]){
    const p=(i,d,h)=>[x+d*Math.cos(i*Math.PI/4),y+h,z+d*Math.sin(i*Math.PI/4)];
    for(let i=0;i<8;i++)face(k.brass,[p(i,r,t),p(i+1,r,t),p(i+1,r+dr,t+.018),p(i,r+dr,t+.018)],
      [Math.cos(i*Math.PI/4),0,Math.sin(i*Math.PI/4)]);
  }
  for(const t of [0,1,2,3]){
    const a=t*Math.PI/2+Math.PI/4;
    const p=(r,j)=>[x+r*Math.cos(a),y+j,z+r*Math.sin(a)];
    beam(k.iron,p(.126,-.18),p(.181,.182),.014);
    beam(k.iron,p(.205,.208),p(.057,.33),.009);
  }
}

function bench(k,{box,beam},{x,y,z}){
  for(const side of [-1,1]){
    const u=x+side*.84;
    for(const q of [-1,1])beam(k.iron,[u,y,z+.24*q],[u,y+.41,z+.19*q],.032);
    beam(k.iron,[u,y+.39,z-.237],[u,y+.39,z+.28],.035);
    beam(k.iron,[u,y+.375,z-.2],[u,y+.899,z-.28],.029);
  }
  for(let i=0;i<4;i++){
    const t=z-.18+i*.119;
    box(k.wood,x-1.06,y+.41,t,x+1.06,y+.46,t+.106);
  }
  for(let i=0;i<3;i++){
    const t=y+.546+i*.129,v=z-.203-i*.02;
    box(k.wood,x-1.06,t,v,x+1.06,t+.115,v+.04);
    for(const side of [-1,1])beam(k.brass,[x+side*.84,t+.058,v+.04],[x+side*.84,t+.058,v+.049],.014,.014,6);
  }
}

export function furnishings(l,k,mesh,T){
  const ink=brands(T);
  dressEstate(k,mesh);
  for(const p of l.props){
    if(p.kind==='bench')bench(k,mesh,p);
    if(p.kind==='crate')crate(k,mesh,p);
    if(p.kind==='casks')rack(k,mesh,p,ink);
    if(p.kind==='sandbags')burlap(k,mesh,p);
    if(p.kind==='planter')planter(k,mesh,p.x,p.y,p.z);
  }
  for(const p of l.lamps)lantern(k,mesh,p,true);
  for(const [x,y,z] of l.sconces){
    const near=l.walls.map(({bottom:a})=>{
      const xs=a.map(p=>p[0]),zs=a.map(p=>p[2]);
      const fit=(v,values)=>Math.min(Math.max(...values),Math.max(Math.min(...values),v));
      const u=fit(x,xs),v=fit(z,zs);
      return {u,v,d:Math.hypot(x-u,z-v)};
    }).sort((a,b)=>a.d-b.d)[0];
    const contact=h=>[near.u,y+h,near.v];
    mesh.beam(k.iron,contact(.209),contact(.537),.069,.042);
    mesh.beam(k.iron,contact(.44),[x,y+.37,z],.036);
    mesh.beam(k.brass,contact(.258),[x,y+.37,z],.016);
    lantern(k,mesh,[x,y,z],false);
  }
  for(const p of [[77.42,4.88,34.6],[90.5,6.08,34],[84.3,-1.12,54.9],[51.6,-.29,48.6]])bottleCase(k,mesh,...p);
}
