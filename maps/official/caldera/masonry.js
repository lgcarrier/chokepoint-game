import {faces} from '../../shared/terrace-collision.js';

const lift=([x,y,z],h)=>[x,y+h,z];
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const risers=(a,b)=>Math.max(1,Math.ceil(Math.abs(a[1]-b[1])/.18));

function stair({top:t,axis,material},k,{box,face}){
  const i=axis===2?1:3,n=risers(t[0],t[i]),d=(t[0][1]-t[i][1])/n;
  for(let j=0;j<n;j++){
    const a=mix(t[0],t[i],j/n),b=mix(t[4-i],t[2],(j+1)/n),y=(a[1]+b[1])/2;
    const mat=k[material];
    const ledge=material==='blue'?k.blue:material==='basalt'?k.darkStone:k.limestone;
    box(mat,a[0],y-.22,a[2],b[0],y-.047,b[2],{shade:.73});
    a[axis]-=.012;b[axis]+=.012;
    const topUV=axis===0?[[a[2],a[0]],[a[2],b[0]],[b[2],b[0]],[b[2],a[0]]]:undefined;
    box(ledge,a[0],y-.047,a[2],b[0],y,b[2],{shade:.93+.07*Math.cos(j*3.87),topUV});
    const edge=d>0?b[axis]:a[axis],r=[...a],s=[...b];
    r[axis]=edge-.008;s[axis]=edge+.008;
    const blue=material==='blue',across=2-axis;
    box(blue?k.marble:ledge,r[0],y-.026,r[2],s[0],y+.002,s[2],{shade:blue?.8:1.38});
    if(!blue)continue;
    // Lime margins leave the nose of each tread readable on descent.
    const span=b[across]-a[across];
    for(const side of [-1,1]){
      const l=[...a],h=[...b];l[axis]-=.003;h[axis]+=.003;
      if(side<0)h[across]=l[across]+.39;
      else l[across]=h[across]-.39;
      box(k.marble,l[0],y-.042,l[2],h[0],y+.005,h[2],{shade:.83});
    }
    const normal=[0,0,0];normal[axis]=Math.sign(d);
    const at=(along,height)=>{
      const p=[...a];p[axis]=edge-.007*normal[axis];
      p[across]+=along;p[1]=height;return p;
    };
    const repeat=Math.round((span-.78)/1.1);
    const low=y-Math.abs(d)+.004;
    face(k.wave,[at(.39,low),at(span-.39,low),at(span-.39,y-.048),at(.39,y-.048)],
      normal,1,[[0,0],[repeat,0],[repeat,1],[0,1]]);
  }
}

// Both open cellar stairs have iron handrails. Keep their brackets close
// to the stringers and end before the openings on the lower landing.
function handrails({top},k,{beam}){
  for(const s of [-1,1]){
    const [a,b]=s===1?[top[0],top[1]]:[top[3],top[2]];
    const p=(t,h,depth)=>lift(mix(a,b,t),h).map((v,i)=>i?v:v+s*depth);
    beam(k.iron,p(.024,.981,.102),p(.976,.981,.102),.036,.036,8);
    for(let i=0;i<=5;i++){
      const t=.024+.952*i/5;
      beam(k.brass,p(t,.874,-.008),p(t,.874,.103),.024);
      beam(k.iron,p(t,.874,.103),p(t,.981,.103),.024);
      beam(k.iron,p(t,.874,-.006),p(t,.874,.023),.071,.071,8);
      beam(k.brass,p(t-.004,.981,.102),p(t+.004,.981,.102),.044,.044,8);
    }
  }
}

// Recessed lamps sit in the gap between the kickplate and coping.
// Their centers also locate the small pools in the contact atlas.
export function stairLights(l,k,{face}){
  const lights=[];
  for(const {top,stairs,material,axis,id} of l.slabs){
    if(!stairs||!(material==='blue'||id==='well'||id==='vault-steps'))continue;
    const across=2-axis,i=axis===2?1:3;
    const count=Math.ceil((top[i][axis]-top[0][axis])/4);
    const depth=material==='blue'?.17:0;
    for(let j=0;j<count;j++)for(const s of [-1,1]){
      const center=mix(top[0],top[i],(j+.5)/count);
      const n=[0,0,0];n[across]=s;
      const p=(u,v,d)=>{
        const q=lift(center,v+.422);
        q[axis]+=u;
        q[across]=(s===1?top[0]:top[2])[across]+s*(depth+d);
        return q;
      };
      for(const [m,w,h,d] of [[k.iron,.161,.066,.016],[k.lantern,.118,.032,.021]])
        face(m,[p(-w,-h,d),p(w,-h,d),p(w,h,d),p(-w,h,d)],n);
      lights.push(p(0,0,.021));
    }
  }
  return lights;
}

// Use the supporting tread datum on each return, including the upper side
// of the two stairwells where the retained pavement has another elevation.
function skirt(a,b,n,stepped,k,mesh,baseboards){
  const along=n[0]?2:0;
  const count=stepped?risers(a,b):1;
  const offset=(p,d)=>p.map((v,i)=>v+n[i]*d/Math.hypot(...n));
  if(count>1){
    // The lower half of a tread can expose the sloped stringer on its
    // seaward side. Continue its backing just below the first visible edge.
    mesh.face(k.darkStone,[lift(a,-.095),lift(b,-.095),lift(b,.11),lift(a,.11)]
      .map(p=>offset(p,.005)),n,.6);
  }
  for(let j=0;j<count;j++){
    const l=offset(mix(a,b,j/count),.009),r=offset(mix(a,b,(j+1)/count),.009);
    if(stepped)l[1]=r[1]=(l[1]+r[1])/2;
    const side=Math.sign(r[along]-l[along]);
    if(j===0)l[along]-=.009*side;
    if(j+1===count)r[along]+=.009*side;
    const strip=[l,r,lift(r,.35),lift(l,.35)];
    baseboards.push(strip);
    mesh.face(k.darkStone,strip,n,.62);
    mesh.face(k.darkStone,[lift(l,.312),lift(r,.312),strip[2],strip[3]].map(p=>offset(p,.004)),n,1.26);
  }
}

function rail({a,b,h},k,{beam}){
  const n=Math.ceil(Math.hypot(a[0]-b[0],a[2]-b[2])/1.7);
  const at=(i,y)=>lift(mix(a,b,i/n),y);
  beam(k.limestone,lift(a,h),lift(b,h),.206,.055);
  for(const y of [h+.1,1.148,1.22])beam(k.enamel,lift(a,y),lift(b,y),y===1.22?.043:.019);
  for(let i=0;i<=n;i++){
    if(i%4===0||i===n){
      beam(k.plaster,at(i,h-.02),at(i,1.26),.144);
      beam(k.limestone,at(i,1.24),at(i,1.317),.175);
      beam(k.marble,at(i,1.317),at(i,1.355),.142);
    }else beam(k.enamel,at(i,h+.048),at(i,1.22),.034);
    if(i===n)continue;
    for(const s of [0,1])beam(k.enamel,at(i+s,h+.101),at(i+1-s,1.147),.021);
    // The enamel diagonals meet at a cast diamond with a brass boss.
    for(const s of [-1,1])for(const t of [-1,1]){
      beam(k.enamel,at(i+.5+s*.12,.89),at(i+.5,.89+t*.147),.013);
    }
    beam(k.brass,at(i+.5,.841),at(i+.5,.94),.069,.069,6);
  }
}

// Carved spandrels fill the space between the arc and its supporting slab.
// Alternating radial voussoirs, separated by fine mortar reveals, project
// from the rib face. The broad spans use vaulted masonry all the way back.
function vault([axis,x,z,r,y,rise,depth,finish],k,{face}){
  const long=depth>2,mat=k[finish],end=2-axis;
  const dir=s=>axis===2?[0,0,s]:[s,0,0];
  const point=(i,side,t=0,d=0,flat=false)=>{
    const a=Math.PI*i/9,p=[x,flat?y:y-rise+(rise+t)*Math.sin(a),z];
    p[end]+=(r+t)*Math.cos(a);
    p[axis]+=side*(depth/2+d);
    return p;
  };
  let run=0;
  for(let i=0;i<9;i++){
    const j=i+1;
    const a=point(i,1),b=point(i,-1),c=point(j,-1),d=point(j,1);
    const normal=[0,-1,0];
    // Carry bed joints lengthwise under the barrel, with the repeat in
    // metres measured along the actual chord instead of the horizontal span.
    const next=run+Math.hypot(d[1]-a[1],d[end]-a[end]);
    face(mat,[a,b,c,d],normal,long?.78:.86,[[0,run],[depth,run],[depth,next],[0,next]]);
    run=next;
    for(const s of [-1,1]){
      const p=point(i,s),q=point(j,s),P=point(i,s,0,0,true),Q=point(j,s,0,0,true);
      face(mat,[p,q,Q,P],dir(s),.82);
      if(long)continue;
      const keystone=i===4,t=keystone?.38:.263,f=keystone?.126:.065;
      const l=i+.011,h=j-.011;
      const block=[point(l,s,-.01,f),point(h,s,-.01,f),point(h,s,t,f),point(l,s,t,f)];
      const rock=keystone&&y>3?k.marble:k.limestone;
      // A continuous recessed mortar bed closes the fine reveals behind
      // the projected blocks, including the flanks of the deeper key.
      face(k.darkStone,[point(i,s,-.006,.048),point(j,s,-.006,.048),
        point(j,s,.248,.048),point(i,s,.248,.048)],dir(s),.73);
      face(k.darkStone,[p,q,point(j,s,-.006,.048),point(i,s,-.006,.048)],normal,.7);
      face(rock,block,dir(s),keystone?.84:.91+.12*Math.sin(i*7.14));
      face(k.limestone,[block[0],block[1],q,p],normal,.62);
      face(k.limestone,[block[2],block[3],point(l,s,t),point(h,s,t)],[0,1,0],.94);
      for(const e of [l,h]){
        const n=[0,0,0];
        n[end]=(e===l?1:-1)*Math.sin(e*Math.PI/9);
        n[1]=(e===l?-1:1)*Math.cos(e*Math.PI/9);
        face(rock,[point(e,s,0),point(e,s,-.01,f),point(e,s,t,f),point(e,s,t)],n,.74);
      }
      // A second, narrow return catches light around each exposed archivolt.
      const rim=(i,r,d)=>point(i,s,r,d);
      const trim=finish==='plaster'?k.enamel:k.darkStone;
      face(trim,[rim(l,.07,f+.003),rim(h,.07,f+.003),rim(h,.097,f+.003),rim(l,.097,f+.003)],dir(s));
    }
  }
}

export function masonry(l,k,mesh){
  const baseboards=[];
  for(const s of l.slabs){
    faces(s,(p,n,side)=>{
      const floor=s.kind==='floor';
      if(floor&&s.stairs&&side==='top')return;
      const m=k[floor&&side!=='top'?'basalt':s.material];
      mesh.face(m,p,n,side==='bottom'?.58:1);
      if(side!=='side'||s.kind!=='wall')return;
      skirt(p[0],p[1],n,s.stepped,k,mesh,baseboards);
      if(s.id==='stringer'&&n[0]&&[52.42,59.58].includes(p[0][0])){
        const at=v=>[v[0],3,v[2]];
        skirt(at(p[0]),at(p[1]),n,false,k,mesh,baseboards);
      }
    });
    if(s.stairs){
      stair(s,k,mesh);
      if(s.id==='well'||s.id==='vault-steps')handrails(s,k,mesh);
    }
    if(s.id==='wall'||s.id==='pier'||s.id==='stringer'){
      const [x,y,z]=s.top[0],[X,,Z]=s.top[2];
      mesh.box(k.limestone,x-.061,y-.14,z-.061,X+.061,y+.027,Z+.061);
      if(s.id==='pier'){
        const a=s.bottom[0][1];
        for(const v of [a+.38,a+2.42]){
          mesh.box(k.limestone,x-.053,v-.04,z-.053,X+.053,v+.101,Z+.053,{shade:.92});
          mesh.box(k.limestone,x-.084,v+.09,z-.084,X+.084,v+.15,Z+.084);
        }
      }
    }
  }
  for(const r of l.rails)rail(r,k,mesh);
  for(const a of l.arches)vault(a,k,mesh);
  // The west portico crosses a second opening into Short. Carry its
  // southern spring on a lintel between the houses, above head clearance.
  mesh.box(k.wood,33.97,7.39,19.984,40.03,7.618,20.32);
  mesh.box(k.limestone,33.99,7.616,19.987,40.01,7.76,20.357);
  for(const x of [34.16,35.39,37.63,38.37,39.84])
    mesh.box(k.iron,x-.042,7.37,19.974,x+.042,7.612,20.344);
  mesh.box(k.marble,37.454,7.408,15.6,38.524,7.56,16.035);
  mesh.box(k.marble,37.56,7.254,15.647,38.286,7.409,15.99);
  return baseboards;
}
