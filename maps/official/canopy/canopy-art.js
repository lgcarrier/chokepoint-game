import { createCanopyMaterials } from './canopy-materials.js';
import { createChasmMesher } from '../../shared/chasm-art.js';
import { buildCanopyJungle } from './canopy-jungle.js';
import { buildCanopySignal } from './canopy-signal.js';
import { buildCanopyRuins } from './canopy-ruins.js';

// Architectural detailing stays in the same metre-space material batches as
// the survey. The roof skin and trusses share the exact hangar spring line.
function buildCanopyArt(G,root,layout) {
  const started=performance.now();
  const T=G.THREE,{kit,update}=createCanopyMaterials(T,layout),draw=createChasmMesher(T,kit);
  const bakeMs=performance.now()-started;
  const {box,face,beam,lathe}=draw,catalog={},models=new Map();
  const cub=(m,x,y,z,w,h,d,shade=1)=>box(m,x-w/2,y,z-d/2,x+w/2,y+h,z+d/2,{shade});
  function count(key){catalog[key]=(catalog[key]||0)+1;}
  for(const f of layout.faces)if(f.material)face(kit[f.material],f.points,f.normal,f.shade);
  for(const b of layout.boxes)if(b.visible)box(kit[b.material],...b.min,...b.max);
  // The gorge floods a muddy ford. Build a variable-width channel with
  // shallow shelves blending into bed sediment and the gently sloped exit.
  const riverEdges=layout.riverEdges;
  for(let j=1;j<riverEdges.length;j++){
    const [a,b,z,y,x0,x1]=riverEdges[j-1],[A,B,Z,Y,X0,X1]=riverEdges[j];
    face(kit.water,[[a,y+.074,z],[A,Y+.074,Z],[B,Y+.074,Z],[b,y+.074,z]],[0,1,0],1,[[0,0],[0,1],[1,1],[1,0]]);
    for(const [edge,next,bank,N,side] of [[a,A,x0,X0,-1],[b,B,x1,X1,1]]){
      const dry=kit.riverSilt;
      face(dry,[[bank,y+.046,z],[N,Y+.046,Z],[next,Y+.09,Z],[edge,y+.09,z]],[0,1,0]);
      face(dry,[[edge,y+.09,z],[next,Y+.09,Z],[next-side*.26,Y+.022,Z],[edge-side*.26,y+.022,z]],[0,1,0]);
    }
  }
  const jungle=buildCanopyJungle(G,root,layout,kit,draw);
  // Each dark stone kickplate belongs to a real wall in the collision survey.
  // Cut-carved pilasters and worn caps use the lighter site stone above it.
  function panel(m,x,y,z,w,h,side=1){
    face(m,[[x-w/2,y,z],[x+w/2,y,z],[x+w/2,y+h,z],[x-w/2,y+h,z]],[0,0,side],1,
      [[0,0],[1,0],[1,1],[0,1]]);
  }
  function pillar(p){
    const [x,y,z]=p.position,[w,h,d]=p.size;
    cub(kit.darkStone,x,y,z,w,.35,d);
    cub(kit.wall,x,y+.35,z,w*.9,.16,d*.9);
    cub(kit.wall,x,y+.51,z,w*.75,h-.92,d*.75);
    cub(kit.darkStone,x,y+h-.49,z,w*.85,.09,d*.85);
    cub(kit.wall,x,y+h-.4,z,w*.95,.20,d*.95);
    cub(kit.paving,x,y+h-.2,z,w,.20,d);
    for(const s of [-1,1])panel(kit.carving,x,y+h-.99,z+s*(d*.375+.006),w*.61,.47,s);
  }
  function native(prop,type){
    if(!models.has(type)){
      const model=G.props.build(type,{seed:439,wear:.73,color:'green',doors:0});
      const labels=[];model.traverse(o=>{if(o.isMesh&&o.material?.name==='label')labels.push(o);});
      for(const m of labels)m.removeFromParent();
      const b=new T.Box3().setFromObject(model);
      models.set(type,{model,center:b.getCenter(new T.Vector3()),size:b.getSize(new T.Vector3()),base:b.min.y});
    }
    const {model,center,size,base}=models.get(type),[x,y,z]=prop.position,[w,h,d]=prop.size;
    const rotate=(d>w)!==(size.z>size.x),a=(prop.yaw||0)+(rotate?Math.PI/2:0),s=Math.sin(a),c=Math.cos(a);
    const sx=(rotate?d:w)/size.x,sz=(rotate?w:d)/size.z,sy=h/size.y;
    model.scale.set(sx,sy,sz);model.rotation.y=a;
    model.position.set(x-center.x*sx*c-center.z*sz*s,y-base*sy,z+center.x*sx*s-center.z*sz*c);
    draw.model(model);
  }
  // Retain the port catalogue's fittings, then sheath the broad faces and
  // strap the packing boards. Scale each component to its own shipping case.
  function supplyCase(x,y,z,w,h,d,marked){
    native({position:[x,y,z],size:[w,h,d]},'crate_wood');
    for(const side of [-1,1]){
      for(const axis of ['x','z']){
        const along=axis==='x',width=along?w:d,depth=along?d:w;
        const p=(u,v,n)=>along?[x+u,y+v,z+side*(depth/2+n)]:[x+side*(depth/2+n),y+v,z+u];
        const plank=(mat,u,v,n,span,height,skin)=>{
          const pp=p(u,v,n);cub(mat,...pp,along?span:skin,height,along?skin:span);
        };
        const count=Math.max(3,Math.round(width/.24));
        for(let k=0;k<count;k++)plank(kit.wood,width*((k+.5)/count-.5),.045,.002,width/count-.009,h-.09,.016);
        for(const v of [.07,h-.17])plank(kit.pine,0,v,.021,width,.091,.039);
        for(const u of [-1,1])plank(kit.pine,u*(width/2-.066),.055,.021,.10,h-.11,.039);
        beam(kit.pine,p(-.39*width,.17,.031),p(.39*width,h-.19,.031),.038,.026);
        if(marked&&along){
          const a=p(-.21*width,h*.39,.063),b=p(.09*width,h*.39,.063),c=p(.09*width,h*.39+.17,.063),e=p(-.21*width,h*.39+.17,.063);
          face(kit.stencil,[a,b,c,e],[0,0,side],1,[[0,0],[1,0],[1,1],[0,1]]);
        }
      }
    }
    for(let i=0;i<5;i++)cub(kit.wood,x+w*((i+.5)/5-.5),y+h+.004,z,w/5-.008,.020,d-.018);
  }
  function cargo(p){
    const [x,y,z]=p.position,[w,h,d]=p.size;
    if(h<1.55){supplyCase(x,y,z,w,h,d,true);return;}
    supplyCase(x,y,z,w,h*.51,d,true);supplyCase(x+.045*w,y+h*.51,z-.036*d,w*.86,h*.49,d*.80,false);
  }
  function shelter(x,y,z,w,h,d,id){
    if(!layout.shelters.some(s=>s.id===id||(Math.abs(s.min[0]-(x-w/2))<.02&&Math.abs(s.min[2]-(z-d/2))<.02)))layout.shelters.push({id,min:[x-w/2,y,z-d/2],max:[x+w/2,y+h,z+d/2]});
  }
  function shade(p,open=true){
    const [x,y,z]=p.position,[w,h,d]=p.size,nx=10,nz=8,canvas=open?kit.sail:kit.cloth;
    const top=(u,v)=>{
      const sag=(open?.43:.33)*Math.sin(Math.PI*u)*Math.sin(Math.PI*v);
      const apex=open?.43*Math.sin(Math.PI*u):.96*(1-Math.abs(2*u-1));
      return [x+(u-.5)*w,y+h-(open?.48:1.02)+apex-sag-.08*Math.sin(Math.PI*v)+.052*Math.cos(22*u+6*v)*Math.sin(Math.PI*v),z+(v-.5)*d];
    };
    layout.canopyPanels??=[];
    for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
      const a=i/nx,b=(i+1)/nx,c=j/nz,e=(j+1)/nz;
      const panel=[top(a,c),top(a,e),top(b,e),top(b,c)];
      layout.canopyPanels.push(panel);
      face(canvas,panel,[0,1,0],.95+.04*Math.cos(i*1.1+j*.42));
    }
    for(const u of [0,1])for(const v of [0,1]){
      const t=top(u,v);
      beam(kit.wood,[t[0],y,t[2]],t,.038,.037,7);
      lathe(kit.iron,t[0],y,t[2],[[0,.097],[.061,.097],[.08,.061],[.27,.057]],8);
      for(const offset of [.02,.06,.10,.14])lathe(kit.wrap,t[0],t[1]-offset,t[2],[[0,.052],[.031,.052]],8);
      beam(kit.rope,[t[0],t[1]-.25,t[2]],top(u?.89:.11,v),.014);
    }
    // Seams follow the same vertices as the canvas, including the bowed
    // ridge. Rolled end flaps have an edge binding and two buckled ties.
    for(const u of [.2,.5,.8])for(let j=0;j<nz;j++){
      const a=top(u,j/nz),b=top(u,(j+1)/nz);
      beam(u===.5?kit.wood:kit.wrap,a,b,u===.5?.039:.013);
    }
    for(const v of [0,1]){
      for(let i=0;i<nx;i++)beam(kit.binding,top(i/nx,v),top((i+1)/nx,v),.028);
      if(open)continue;
      const yy=y+h-1.033,zz=z+(v-.5)*d;
      beam(kit.sail,[x-.48*w,yy,zz],[x+.48*w,yy,zz],.071,.077,9);
      for(const u of [-.38,-.22,.22,.38]){
        const xx=x+w*u;
        beam(kit.binding,[xx-.039,yy,zz],[xx+.039,yy,zz],.082,.087,8);
        cub(kit.gold,xx,yy-.042,zz+(v?.081:-.081),.081,.074,.014);
      }
    }
    if(!open){
      for(const v of [0,1]){
        // Peak, corner and a scalloped hem make a legible end gable. The open
        // passage beneath the flap still matches the four-post collision.
        for(let j=0;j<nx;j++){
          const a=top(j/nx,v),b=top((j+1)/nx,v);
          const hem=t=>y+h-.99+.12*Math.sin(Math.PI*t)-.06*Math.cos(t*4*Math.PI);
          face(kit.cloth,[a,b,[b[0],Math.min(b[1]-.04,hem((j+1)/nx)),b[2]],[a[0],Math.min(a[1]-.04,hem(j/nx)),a[2]]],[0,0,v?1:-1],.91);
        }
        beam(kit.wood,top(0,v),top(.5,v),.035,.034);beam(kit.wood,top(.5,v),top(1,v),.035,.034);
      }

      // Raised roll-up skirts follow the open-sided tent's collision. The
      // fabric is tied at each bay, above a standing operator's eye line.
      for(const u of [0,1])for(let j=0;j<nz;j++){
        const a=top(u,j/nz),b=top(u,(j+1)/nz),sign=u?1:-1;
        beam(kit.cloth,a,b,.065,.075,8);
        if(j%2===0)beam(kit.rope,[a[0],a[1]-.07,a[2]],[a[0]+.02*sign,a[1]+.07,a[2]],.016);
      }
    }
    if(!open){
      const sign=p.id.endsWith('1')?-1:1;
      const zz=z+d*.387,yy=y+h-.97;
      beam(kit.rope,top(.8,1),[x+w*.50,yy,z+d/2],.014);
      // Small lamps hang beside the posts, outside the centre aisle.
      const hook=top(sign>0?.8:.2,.875),end=[hook[0],yy+.19,zz];
      beam(kit.iron,hook,end,.013);
      lathe(kit.iron,end[0],yy,zz,[[.14,.13],[.21,.057]],8);
      lathe(kit.lens,end[0],yy,zz,[[.04,.048],[.14,.063]],8);
      lathe(kit.iron,end[0],yy,zz,[[.021,.078],[.044,.078]],8);
    }
    shelter(x,y,z,w,h,d,p.id);count(open?'shade-sail':'field-tent');
  }
  function door(p){
    const [x,y,z]=p.position,[w,h,d]=p.size,alongX=w>d,length=Math.max(w,d),thick=Math.min(w,d);
    const sn=Math.sin(p.yaw||0),cs=Math.cos(p.yaw||0);
    const at=(u,v,s)=>{
      const lx=alongX?u:s,lz=alongX?s:u;
      return [x+cs*lx+sn*lz,y+v,z-sn*lx+cs*lz];
    };
    const block=(m,u,v,s,l,height,depth)=>{
      const corners=[[u-l/2,s-depth/2],[u+l/2,s-depth/2],[u+l/2,s+depth/2],[u-l/2,s+depth/2]];
      const lo=corners.map(([U,S])=>at(U,v,S)),hi=corners.map(([U,S])=>at(U,v+height,S));
      face(m,hi,[0,1,0]);face(m,lo,[0,-1,0]);
      const center=at(u,v,s);
      for(let i=0;i<4;i++){
        const j=(i+1)%4,n=[(lo[i][0]+lo[j][0])*.5-center[0],0,(lo[i][2]+lo[j][2])*.5-center[2]];
        face(m,[lo[i],lo[j],hi[j],hi[i]],n);
      }
    };
    const boards=Math.max(3,Math.round(length/.20));
    for(let k=0;k<boards;k++){
      const u=length*((k+.5)/boards-.5),hh=h-.10*(Math.abs(u)/(length*.5))**2;
      block(kit.wood,u,0,0,length/boards-.008,hh,thick);
    }
    for(const s of [-1,1]){
      const off=s*(thick/2+.025);
      for(const v of [.19,.74]){
        block(kit.iron,0,h*v,off,length*.94,.12,.061);
        for(let k=0;k<5;k++){
          const u=length*((k+.5)/5-.5);
          beam(kit.iron,at(u,h*v+.058,off),at(u,h*v+.058,off+s*.047),.027,.027,6);
        }
      }
      beam(kit.wood,at(-.44*length,h*.24,s*thick/2),at(.44*length,h*.72,s*thick/2),.055,.034);
      // Both faces have a patinated escutcheon, captive ring, strap ends
      // and a water-darkened sill, using the rotated leaf coordinates.
      const u=length*.32,v=h*.48;
      block(kit.iron,u,v-.125,off,.192,.285,.067);
      beam(kit.gold,at(u,v+.055,off),at(u,v+.055,off+s*.062),.05,.045,10);
      const handle=t=>at(u+Math.cos(t)*.088,v-.03+Math.sin(t)*.096,off+s*.074);
      for(let j=0;j<14;j++)beam(kit.gold,handle(j*Math.PI/7),handle((j+1)*Math.PI/7),.013,.013,5);
      for(const t of [.19,.74])for(const e of [-.43,.43]){
        block(kit.iron,length*e,t*h-.034,off,.09,.187,.07);
        beam(kit.gold,at(length*e,t*h+.056,off),at(length*e,t*h+.056,off+s*.044),.026,.022,6);
      }
      block(kit.iron,0,.107,off,length*.99,.10,.035);
    }
  }
  for(const p of layout.props){
    count(p.kind);
    if(p.kind==='pillar')pillar(p);
    if(p.kind==='door')door(p);
    if(p.kind==='tent')shade(p,false);
    if(p.kind==='sandbag')native(p,'sandbags');
    if(p.kind==='crate')cargo(p);
  }
  // A pair of sailcloths mark the west objective. Posts stand next to
  // existing stocks at the terrace edge, leaving the central arcade open.
  shade({id:'temple-textile-north',position:[23.25,3.5,18.55],size:[5.1,3.37,3.65]});
  function hangar(){
    const cx=85,eave=5.8,half=10,rise=2.65,z0=11.78,z1=25.23;
    const point=(u,z,offset=0)=>[cx+u*half,eave+rise*Math.sqrt(Math.max(0,1-u*u))+offset,z];
    const levelUV=(u,z)=>[(u+1)*half,z-z0];
    for(let j=0;j<24;j++){
      const a=-1+2*j/24,b=a+2/24;
      face(kit.metalWall,[point(a,z0),point(a,z1),point(b,z1),point(b,z0)],[(a+b)*.27,1,0],.96+.033*Math.cos(j*2.47),
        [levelUV(a,z0),levelUV(a,z1),levelUV(b,z1),levelUV(b,z0)]);
    }
    for(const [z,s] of [[z0,-1],[z1,1]]){
      for(let j=0;j<26;j++){
        const a=-1+2*j/26,b=a+2/26,baseA=point(a,z),baseB=point(b,z);
        baseA[1]=baseB[1]=eave;
        const quad=[baseA,baseB,point(b,z),point(a,z)];
        // The corner triangles have a duplicate vertex on the spring line.
        face(kit.metalWall,quad.filter((p,i)=>!i||p.some((v,k)=>v!==quad[i-1][k])),[0,0,s]);
      }
      beam(kit.iron,[cx-half,eave,z],[cx+half,eave,z],.08,.065);
    }
    for(let k=0;k<=5;k++){
      const z=z0+(z1-z0)*k/5;
      for(let j=0;j<12;j++){
        const a=-1+j/6,b=a+1/6;
        beam(kit.iron,point(a,z,-.09),point(b,z,-.09),.065,.063);
        if((j%2)===0)beam(kit.iron,point(a,z,-.13),[cx+b*half,eave-.13,z],.033,.034);
      }
      beam(kit.iron,[cx-half,eave-.15,z],[cx+half,eave-.15,z],.045,.082);
      for(const s of [-1,1])beam(kit.iron,[cx+s*(half-.28),1.35,z],[cx+s*(half-.28),eave-.09,z],.062,.055);
    }
    for(const u of [-.69,-.37,0,.37,.69]){
      beam(kit.iron,point(u,z0+.14,-.12),point(u,z1-.14,-.12),.06,.064);
    }
    // Hipped slide tracks, rain gutters and their drop pipes are visible
    // both from the compound and when looking out through the open doors.
    for(const s of [-1,1]){
      const x=cx+s*(half+.045);
      beam(kit.iron,[x,eave-.035,z0],[x,eave-.035,z1],.079,.079,8);
      beam(kit.iron,[x,eave-.045,z0+.47],[x,1.24,z0+.47],.075,.075,8);
      for(let i=0;i<2;i++)cub(kit.iron,cx+s*(4.57+i*.64),4.36,z1+.022,.063,1.26,.045);
    }
    cub(kit.iron,cx,5.48,z1+.15,10.86,.13,.17);
    const louver=8;
    for(let i=0;i<louver;i++)cub(kit.iron,85,6.0+i*.085,z1+.033,2.45,.035,.083);
    dish(91.8,7.20,15.4,1.23,-.55);
    dish(78.22,7.24,21.5,.84,.63);
    const mast=[93.3,5.53,12.85],height=5.08;
    beam(kit.iron,mast,[mast[0],mast[1]+height,mast[2]],.064,.065,8);
    for(const dy of [2.68,3.26,3.88,4.47]){
      const span=.26+(4.48-dy)*.25;
      beam(kit.iron,[mast[0]-span,mast[1]+dy,mast[2]],[mast[0]+span,mast[1]+dy,mast[2]],.027,.029);
    }
    for(const [dx,dz] of [[-2.7,1.8],[-1.35,3.5],[.82,.29]])
      beam(kit.rope,[mast[0],mast[1]+4.34,mast[2]],point((mast[0]+dx-cx)/half,mast[2]+dz),.009,.009);
    // The communications compound backs onto the actual exterior banks.
    // Each run terminates before either surveyed entry to the yard.
    function fenceRun(x,z,X,Z){
      const length=Math.hypot(X-x,Z-z),count=Math.ceil(length/2.75);
      const point=(t,y)=>[x+(X-x)*t,y,z+(Z-z)*t];
      const h=3.52;
      face(kit.fence,[point(0,1.34),point(1,1.34),point(1,h),point(0,h)],[Z-z,0,x-X],1,
        [[0,0],[length,0],[length,2.18],[0,2.18]]);
      beam(kit.iron,point(0,h),point(1,h),.042,.042,7);
      beam(kit.iron,point(0,1.43),point(1,1.43),.033,.033,6);
      for(let i=0;i<=count;i++)beam(kit.iron,point(i/count,1.10),point(i/count,h+.09),.052,.052,7);
      for(const t of [0,1])beam(kit.iron,point(t,1.56),point(t+(t===0?1:-1)/count,h-.08),.025,.025,5);
    }
    fenceRun(95.9,14,95.9,35.9);fenceRun(95.9,35.9,88.2,35.9);
    fenceRun(78.0,35.9,72.3,35.9);fenceRun(72.3,35.9,72.3,29.7);
    // Open radio racks hug the back skin of the building.
    for(let j=0;j<4;j++){
      const x=78.4+j*.91;
      cub(kit.iron,x,1.05,12.51,.76,1.86,.48);
      for(let k=0;k<8;k++){
        cub(kit.metalWall,x,1.15+k*.201,12.762,.68,.126,.048,.65);
        cub(kit.gold,x+.25,1.18+k*.201,12.79,.055,.025,.012,.80);
      }
    }
  }
  function dish(x,y,z,r,yaw){
    lathe(kit.iron,x,y,z,[[0,r*.40],[.10,r*.39],[.13,r*.10],[.83,r*.105]],10);
    const c=new T.Vector3(x,y+.87*r,z),normal=new T.Vector3(Math.sin(yaw)*.74,.67,Math.cos(yaw)*.74).normalize();
    const u=new T.Vector3(Math.cos(yaw),0,-Math.sin(yaw)),v=normal.clone().cross(u).normalize();
    const pt=(t,a)=>c.clone().addScaledVector(normal,r*.27*t*t).addScaledVector(u,r*t*Math.cos(a)).addScaledVector(v,r*t*Math.sin(a)).toArray();
    const feed=c.clone().addScaledVector(normal,r*.72).toArray(),n=24;
    for(let j=0;j<n;j++){
      const a=j*2*Math.PI/n,b=(j+1)*2*Math.PI/n;
      face(kit.dish,[c.toArray(),pt(.5,a),pt(.5,b)],normal.toArray(),.96);
      face(kit.dish,[pt(.5,a),pt(1,a),pt(1,b),pt(.5,b)],normal.toArray(),.92+.055*(j%2));
      beam(kit.iron,pt(1,a),pt(1,b),.019,.019);
      if(j%8===0)beam(kit.iron,pt(.95,a),feed,.017,.017,5);
    }
    beam(kit.dish,feed,c.clone().addScaledVector(normal,r*.87).toArray(),.043,.043,7);
    count('satellite-dish');
  }
  function aqueductMasonry(){
    // Voussoirs, springer ledges and a continuous drip course give the bridge
    // a legible silhouette from the ford. The centre throat keeps its full
    // gameplay clearance; relief sits on the solid sides of the opening.
    for(const x of [51.09,56.91]){
      cub(kit.darkStone,x,-2.5,46.28,2.10,.35,.077);
      cub(kit.wall,x,-2.15,46.29,1.86,3.45,.081);
      cub(kit.paving,x,1.30,46.32,2.13,.12,.19);
      cub(kit.wall,x,1.42,46.33,2.17,.18,.22);
      const sign=x<54?1:-1,near=x+sign*.61;
      for(const y of [-1.89,-.54]){
        cub(kit.iron,near,y,46.34,.15,.26,.13);
        beam(kit.iron,[near,y+.052,46.29],[near,y+.052,46.45],.057,.057,8);
      }

    }
    for(let i=0;i<17;i++){
      const a=i*Math.PI/17+.004,b=(i+1)*Math.PI/17-.004,spring=-.64,z=46.21;
      const ring=(t,r,metal=false)=>[54+(4.06+r)*Math.cos(t),spring+(1.93+r)*Math.sin(t),z+(metal?.07:0)];
      const pts=[ring(a,.018),ring(b,.018),ring(b,.36),ring(a,.36)];
      face(kit.paving,pts,[0,0,1],.78+(i%3)*.055);
      if(i===8)face(kit.carving,[ring(a,.013,true),ring(b,.013,true),ring(b,.43,true),ring(a,.43,true)],[0,0,1],1,[[0,0],[1,0],[1,1],[0,1]]);
    }
    cub(kit.paving,54,1.63,46.20,9.17,.16,.29);cub(kit.wall,54,1.80,46.21,9.29,.13,.31);
    for(const [x,z] of [[48.9,46],[59.1,46],[48.9,38],[59.1,38]]){
      cub(kit.wall,x,2.0,z,.78,1.31,.64);
      cub(kit.darkStone,x,2,z,.81,.35,.69);
      cub(kit.paving,x,3.28,z,.94,.15,.77);
    }
  }
  function vaultRibs(){
    for(const z of [36.13,43.30,54.25,64.30,75.12,83.83]){
      const f=layout.floors.find(q=>q.x0===79&&z>=q.z0&&z<=q.z1),y=layout.grade(f,83,z);
      for(const side of [-1,1]){
        const x=83+side*3.926;
        cub(kit.wall,x,y,z,.16,2.54,.29,.9);cub(kit.darkStone,x,y,z,.19,.35,.32,.91);
        cub(kit.paving,x,y+2.49,z,.28,.13,.43);
        panel(kit.carving,x,y+1.62,z+.15,.14,.39);
      }
      for(let i=0;i<13;i++){
        const a=i*Math.PI/13,b=(i+1)*Math.PI/13;
        const p=(t,s,offset)=>[83+(4+offset)*Math.cos(t),y+2.60+(1.25+offset)*Math.sin(t),z+s*.16];
        face(kit.wall,[p(a,-1,-.13),p(a,1,-.13),p(b,1,-.13),p(b,-1,-.13)],[-Math.cos((a+b)*.5),-1,0],.78+.055*(i%3));
        for(const s of [-1,1])face(kit.paving,[p(a,s,0),p(a,s,-.13),p(b,s,-.13),p(b,s,0)],[0,0,s],.82+.045*(i%3));
      }
    }
  }
  aqueductMasonry();vaultRibs();
  hangar();
  buildCanopySignal(G,layout,kit,draw);
  buildCanopyRuins(G,layout,kit,draw);
  const built=draw.build(root);
  return {stats:{bakeMs,buildMs:performance.now()-started,triangles:built.triangles+jungle.triangles,staticDraws:built.staticDraws+jungle.draws,
      props:layout.props.length+jungle.trees+jungle.plants+jungle.rocks,materials:Object.keys(kit).length,catalog,
      trees:jungle.trees,understory:jungle.plants,rocks:jungle.rocks},
    cutaway:jungle.cutaway,update};
}

export { buildCanopyArt };
