import {createChasmMesher} from '../../shared/chasm-art.js';
import {frieze,brackets,cupola} from './joinery.js';

const raise=([x,y,z],h)=>[x,y+h,z];
const between=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);

// Hipped roofs have a solid shadowed soffit in layout. Stepped reed
// courses overlap toward the eave, with a ragged skirt at the drip edge.
function hips(s,k,mesh){
  const {beam,face,lathe}=mesh;
  const {top,id}=s;
  const [x,y,z]=top[0],[X,,Z]=top[2],w=X-x,d=Z-z;
  const tiled=id==='portico'||id==='pergola';
  const apex=Math.min(w,d)*.35+.21,cut=Math.min(w,d)*.49;
  const upper=top.map(([u,h,v])=>[u+(u===x?cut:-cut),h+apex,v+(v===z?cut:-cut)]);
  const open=['portico','daybed','bar','gazebo','gate'].includes(id);
  const layers=Math.ceil(apex/(tiled?.285:.44));
  for(let i=0;i<4;i++){
    const j=(i+1)%4,a=top[i],b=top[j],c=upper[j],e=upper[i];
    const width=i%2?w:d,along=Math.hypot(apex,cut);
    const point=(t,r,h)=>raise(between(between(a,b,t),between(e,c,t),r),h);
    const uv=(t,r)=>[(1-t)*width+(2*t-1)*cut*r,r*along];
    for(let layer=0;layer<layers;layer++){
      const r=layer/layers,R=(layer+1)/layers;
      const lip=tiled?.045:.096,p=point(0,r,lip),q=point(1,r,lip);
      face(tiled?k.terracotta:k.thatch,[p,q,point(1,R,.006),point(0,R,.006)],[0,1,0],.94+.05*(layer%2),
        [uv(0,r),uv(1,r),uv(1,R),uv(0,R)]);
      face(tiled?k.tileEdge:k.thatch,[raise(p,-lip-.021),raise(q,-lip-.021),q,p],[a[2]-b[2],0,b[0]-a[0]],.64);
    }
    if(!tiled){
      const count=Math.floor(width*16);
      for(let u=0;u<count;u++){
        const v=(u+.5)/count,h=.07+.16*(.5+.5*Math.sin(u*763.4+i));
        face(k.thatch,[point(u/count,0,.06),point((u+1)/count,0,.06),point(v,-.022,-h)],
          [a[2]-b[2],0,b[0]-a[0]],.74+.25*Math.sin(u*36.7));
      }
    }
    // Inlaid bands stand just outside the fascia beam. Only exposed
    // eaves receive trim so neighbouring spa roofs share a plain valley.
    const dx=(a[2]-b[2])/width,dz=(b[0]-a[0])/width;
    const over=([u,h,v],drop,r)=>[u+dx*r,h-drop,v+dz*r];
    if(open||tiled||(i===0&&id==='spa-west')||(i===1&&id==='spa-south')){
      const depth=open?.155:.108,height=open?.25:.183;
      beam(k.wood,raise(a,-.267),raise(b,-.267),depth,height*.57);
      frieze(k,mesh,over(a,.267+height*.5,depth+.008),over(b,.267+height*.5,depth+.008),height);
      if(open)beam(k.brass,over(a,.422,.045),over(b,.422,.045),.085,.024);
    }
    beam(tiled?k.tileEdge:k.thatch,raise(a,.105),raise(e,.105),.094,.094,8);
    beam(k.wood,raise(a,-.23),raise(b,-.23),.093,.11);
    beam(k.wood,raise(a,-.32),raise(e,-apex-.32),.095);
    if(i===0){
      const count=Math.ceil(d/.73);
      for(let m=1;m<count;m++){
        const v=z+d*m/count;
        beam(k.wood,[x,y-.298,v],[X,y-.298,v],.047,.067);
      }
    }
  }
  beam(tiled?k.tileEdge:k.wood,raise(upper[0],.12),raise(upper[2],.12),.129,.129,8);
  if(open)brackets(s,k,mesh);
  if(id==='pergola'){
    // Carry the pergola on the existing rail uprights along the two
    // garden edges. Keep the entire 6 m passage clear underneath.
    for(const v of [18,24]){
      beam(k.wood,[x,6.01,v],[X,6.01,v],.115,.118);
      for(const u of [34,38]){
        beam(k.iron,[u,3.81,v],[u,5.94,v],.033);
        beam(k.brass,[u,5.78,v],[u,5.909,v],.082);
        for(const sign of [-1,1])
          beam(k.wood,[u,5.44,v],[u+sign*.49,5.98,v],.045);
      }
    }
  }
  if(id==='gazebo')cupola([(x+X)/2,y+apex+.24,(z+Z)/2],k,mesh);
  else if(open||tiled){
    const ridge=w>d?0:2;
    if(upper[2][ridge]-upper[0][ridge]>.38){
      for(const [u,h,v] of [upper[0],upper[2]]){
        lathe(k.wood,u,h,v,[[.056,.147],[.25,.171],[.29,.103]],8);
        lathe(k.brass,u,h,v,[[.27,.153],[.322,.153],[.38,.082],[.46,.108],[.67,.016]],8);
      }
    }
  }
}

function screen(s,k,mesh){
  const {box}=mesh;
  const [x,y,z]=s.bottom[0],[X,Y,Z]=s.top[2],along=X-x>Z-z;
  for(const u of [x,X])for(const v of [z,Z])box(k.wood,u-.046,y+.35,v-.046,u+.046,Y,v+.046,{shade:.6});
  for(const h of [y+.37,Y-.18])box(k.wood,x-.026,h,z-.026,X+.026,h+.104,Z+.026,{shade:.66});
  for(let i=1;i<(along?X-x:Z-z)/.46;i++){
    const u=x+(along?i*.46:0),v=z+(along?0:i*.46);
    box(k.wood,u-.014,y+.4,v-.014,along?u+.014:X+.014,Y-.11,along?Z+.014:v+.014,{shade:.68});
  }
  // Vertical blinds are backed by the solid timber partition. Finish
  // both sides, keeping the centre clear for the botanical prints.
  const span=along?X-x:Z-z;
  for(const side of [-1,1]){
    const p=(u,h,r)=>along?[x+u,h,side===1?Z+r:z-r]:[side===1?X+r:x-r,h,z+u];
    const strip=(m,h,H,r)=>mesh.face(m,[p(0,h,r),p(span,h,r),p(span,H,r),p(0,H,r)],
      along?[0,0,side]:[side,0,0]);
    strip(k.enamel,y+.51,y+.64,.018);
    strip(k.brass,y+.59,y+.621,.024);
    strip(k.brass,Y-.624,Y-.584,.022);
    strip(k.wood,Y-.57,Y-.15,.023);
    const rev=along?side<0:side>0;
    frieze(k,mesh,p(rev?span:0,Y-.53,.031),p(rev?0:span,Y-.53,.031),.315,.57);
  }
}

export function pavilions(l,k,mesh){
  const {box,beam,lathe}=mesh;
  for(const s of l.roofs){
    if(s.material==='wood')hips(s,k,mesh);
    else{
      const [x,y,z]=s.bottom[0],[X,Y,Z]=s.bottom[2],width=X-x;
      const slope=(Y-y)/(Z-z);
      for(const [u,h,side] of [[z,y,1],[Z,Y,-1]]){
        const v=u+side*.065;
        box(k.steel,x+.3,h-.306,v-.065,x+1.37,h+.02,v+.065);
        box(k.iron,x+.38,h-.226,v-.078,x+1.29,h-.074,v+.078);
        if(width>6)box(k.steel,X-.88,h-.23,v-.065,X-.29,h+.02,v+.065);
      }
      for(const a of [.53,.77,1.05]){
        const r=a<1?.066:.093;
        beam(a<.6?k.enamel:k.steel,[x+a,y-.17,z],[x+a,Y-.17,Z],r,r,8);
      }
      for(let v=z+.52;v<Z;v+=2.4){
        const h=y+(v-z)*slope;
        box(k.iron,x+.35,h-.29,v,x+1.3,h-.24,v+.05);
        for(const a of [.4,1.24])box(k.steel,x+a,h-.26,v,x+a+.035,h+.02,v+.036);
      }
      if(width>6)for(const a of [.48,.59,.72])
        beam(k.iron,[X-a,y-.145,z],[X-a,Y-.145,Z],.04,.04,6);
    }
  }
  for(const s of l.walls){
    if(s.id==='screen')screen(s,k,mesh);
    if(s.id==='basement'||s.id==='retaining'){
      const [x,y,z]=s.bottom[0],[X,Y,Z]=s.bottom[2];
      for(const h of [1.06,1.17,2.73]){
        const m=h===1.17?k.lemon:k.enamel,r=h===1.06?.065:.021;
        if(X-x>Z-z)box(m,x,y+h-r,z-.016,X,y+h+r,Z+.016);
        else for(const u of [x,X])beam(m,[u,y+h,z],[u,Y+h,Z],.016,r);
      }
    }
    if(['suite','gate','totem'].includes(s.id)){
      const [x,y,z]=s.bottom[0],[X,Y,Z]=s.top[2];
      box(k.wood,x-.046,Y-.185,z-.046,X+.046,Y,Z+.046);
      for(const u of [x,X])for(const v of [z,Z])
        box(k.wood,u-.055,y+.35,v-.055,u+.055,Y,v+.055);
      if(s.id!=='suite'){
        box(k.brass,x-.049,Y-.199,z-.049,X+.049,Y-.161,Z+.049);
        box(k.wood,x-.026,y+.363,z-.026,X+.026,y+.529,Z+.026,{shade:.52});
        for(const [a,b,v] of [[x,X,Z+.014],[X,x,z-.014]])
          frieze(k,mesh,[a,Y-.479,v],[b,Y-.479,v],.262,.67);
      }else{
        box(k.enamel,x-.018,2.87,z-.018,X+.018,3.08,Z+.018);
        box(k.brass,x-.021,3.065,z-.021,X+.021,3.094,Z+.021);
        box(k.wood,x-.026,5.86,z-.026,X+.026,5.98,Z+.026,{shade:.66});
      }
    }
  }
  // Closed shutters on B's exterior indicate a wall, unlike the sliding
  // glass in the garden. West faces also read from the high point of Mid.
  // The short northern bay ends before the garden railing at z=18.
  for(const [z,r] of [[17.14,.53],[29.34,.77],[31.62,.77]]){
    box(k.wood,63.92,3.24,z-r-.06,64.01,5.77,z+r+.06);
    box(k.windowLit,63.879,3.32,z-r+.03,63.92,5.71,z+r-.03);
    for(let i=0;i<15;i++)box(k.wood,63.81,3.38+i*.15,z-r+.01,63.92,3.487+i*.15,z+r-.01);
    box(k.marble,63.74,3.17,z-r-.18,64,3.29,z+r+.18);
    for(const v of [z-r,z,z+r])
      box(k.enamel,63.783,3.29,v-.043,63.92,5.75,v+.043);
    for(const h of [3.34,5.65])box(k.brass,63.771,h,z-r-.067,63.86,h+.044,z+r+.067);
  }
  for(const x of [70,73.6,77.2,80.4,88.25,90.33]){
    box(k.wood,x-.88,3.22,39.98,x+.88,5.91,40.073);
    box(k.windowLit,x-.78,3.32,40.06,x+.78,5.78,40.086);
    for(let i=0;i<14;i++)box(k.wood,x-.81,3.38+i*.17,40.08,x+.81,3.504+i*.17,40.14);
    box(k.marble,x-.94,3.16,39.98,x+.94,3.27,40.19);
    for(const u of [x-.805,x,x+.805])
      box(k.enamel,u-.052,3.27,40.07,u+.052,5.78,40.166);
    for(const h of [3.31,5.712])box(k.brass,x-.87,h,40.08,x+.87,h+.047,40.178);
  }
  for(const [x,y,z] of [[22,1.74,82.05],[37.94,1.74,82.05],[45.55,1.74,82.05],
    [49.61,1.74,82.05],[42,3.4,69.05],[49.1,3.4,69.05],[63.86,4.23,23.4],[63.86,4.23,18.6]]){
    box(k.iron,x-.119,y-.36,z-.11,x+(x>60?.155:.119),y+.36,z+.11);
    box(k.lantern,x-.132,y-.29,z-.129,x+.132,y+.29,z+.129);
    for(const h of [-.209,.178])box(k.brass,x-.14,y+h,z-.134,x+.14,y+h+.032,z+.134);
    for(const h of [-.355,.28])box(k.wood,x-.166,y+h,z-.163,x+.166,y+h+.075,z+.163);
    for(const u of [x-.128,x+.128])for(const v of [z-.126,z+.126])
      beam(k.iron,[u,y-.3,v],[u,y+.3,v],.016);
  }
  box(k.wood,53.95,5.55,13.96,55.05,5.74,24.04);
  for(const x of [53.96,55.04]){
    const west=x<54;
    const start=west?14:24,end=west?24:14;
    frieze(k,mesh,[x,5.083,start],[x,5.083,end],.406,.813);
    box(k.brass,x-.066,3.285,14,x+.066,3.324,24);
    for(const z of [14.08,17.64,21.36,23.88]){
      box(k.wood,x-.047,2.86,z-.07,x+.047,5.62,z+.07);
      box(k.lantern,x-.073,4.16,z-.1,x+.073,4.55,z+.1);
      for(const h of [4.135,4.517])box(k.brass,x-.086,h,z-.112,x+.086,h+.044,z+.112);
      for(const v of [z-.092,z+.092])box(k.iron,x-.078,4.165,v-.012,x+.078,4.525,v+.012);
    }
  }
  // Fixed lintel of the spa entrance, outside the moving leaf groups.
  frieze(k,mesh,[63.86,5.854,19],[63.86,5.854,23],.259);
  frieze(k,mesh,[64.46,5.854,23],[64.46,5.854,19],.259);
  for(const [x,y,z,color] of l.lamps){
    if(color){
      box(k.iron,x-1.16,y-.04,z-.278,x+1.16,y+.12,z+.278);
      for(const v of [z-.112,z+.112])beam(k.strip,[x-1.07,y-.066,v],[x+1.07,y-.066,v],.06,.06,8);
      for(const s of [-1,1])box(k.steel,x+s*1.105-.038,y-.124,z-.256,x+s*1.105+.038,y,z+.256);
    }else{
      // Folded paper shades are hung from a shallow tray. The shorter
      // shade over each daybed leaves the original headroom intact.
      const scale=y<4?.93:y===5.6?1.08:1.3;
      const bulb=[[-.29,.14],[-.08,.281],[.17,.224],[.22,.118]];
      const profile=path=>path.map(([h,r])=>[h,r*scale]);
      lathe(k.lantern,x,y,z,profile(bulb),10);
      lathe(k.enamel,x,y,z,profile([[-.333,.111],[-.306,.173],[-.275,.153]]),10);
      lathe(k.wood,x,y,z,profile([[.161,.29],[.196,.295],[.277,.105]]),10);
      lathe(k.brass,x,y,z,profile([[-.102,.279],[-.081,.293],[-.065,.288]]),10);
      beam(k.iron,[x,y+.22,z],[x,y+.6,z],.029);
      for(let j=0;j<10;j++){
        const a=j*Math.PI/5,p=(r,v)=>[x+scale*r*Math.cos(a),y+v,z+scale*r*Math.sin(a)];
        beam(k.brass,p(.14,-.3),p(.286,-.08),.012);
        beam(k.wood,p(.286,-.08),p(.224,.18),.014);
      }
    }
  }
}

// The leaves travel in their jambs. They never change the static navigation
// graph. Both teams, followers and the local player trigger the same sensor.
export function slidingDoors(G,root,k,mesh){
  const T=G.THREE,leaves=[];
  for(const y of [2.513,5.81])mesh.box(k.iron,63.87,y-.016,18.94,64.42,y+.016,23.06);
  mesh.box(k.wood,63.87,5.81,18.94,64.45,6.2,23.06);
  for(const side of [-1,1]){
    const group=new T.Group(),trim=createChasmMesher(T,k);
    group.name='spa-sliding-glass';root.add(group);
    trim.box(k.pane,-.026,2.54,-.95,.026,5.77,.95);
    for(const z of [-1,.949])trim.box(k.wood,-.056,2.5,z,.056,5.82,z+.051);
    for(const y of [2.53,3.47,5.71])trim.box(k.wood,-.056,y,-1,.056,y+.082,1);
    for(const u of [-.09,.09]){
      const z=-.88*side;
      trim.beam(k.brass,[u,3.58,z],[u,4.18,z],.025,.025,8);
      for(const h of [3.615,4.145])trim.beam(k.brass,[0,h,z],[u,h,z],.021,.021,8);
      trim.box(k.brass,u*.635-.006,3.503,-.95,u*.635+.006,3.532,.95);
    }
    trim.build(group);
    // Network rooms use the static opening. Keep the glass parked in the
    // jambs so local movement and shots see exactly what the host sees.
    if(G.params?.localMatch){
      group.position.set(64,0,21+side*3.06);
      continue;
    }
    const box=G.physics.addBox([63.96,2.5,19],[64.04,5.82,21],{surface:'glass',tag:'spa-leaf',noNav:true});
    leaves.push({group,side,box});
  }
  if(!leaves.length)return {reset(){},update(){}};
  let opening,hold;
  function place(t){
    opening=t;
    for(const {group,side,box} of leaves){
      const z=21+side*(1+t*2.06);
      group.position.set(64,0,z);box.min.z=z-1;box.max.z=z+1;
    }
  }
  function reset(){hold=0;place(0);}
  reset();
  const near=p=>p && Math.abs(p.x-64)<4.25 && Math.abs(p.z-21)<3.1 && Math.abs(p.y-2.5)<1.6;
  return {reset,update(dt){
    const r=G.matchRounds?.state;
    const active=(G.matchRounds?.human?.alive!==false&&near(G.player?.pos))||r?.players.some(p=>p.alive&&near(p.position))
      ||r?.objective?.hostages?.some(p=>!p.rescued&&p.health>0&&near(p.position));
    hold=active?1.4:Math.max(0,hold-dt);
    const next=Math.max(0,Math.min(1,opening+dt*(hold>0?3:-1.1)));
    if(next!==opening)place(next);
  }};
}
