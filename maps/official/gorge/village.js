import {villageProceduralFinish} from '../../shared/village-procedural-finishes.js';
import {createCloisterOrnaments} from '../cloister/cloister-ornaments.js';

const {PI,sin,cos}=Math, signs=[-1,1];
const cardinals={S:[0,1],E:[1,0],N:[0,-1],W:[-1,0]};
const chartUV=[[0,0],[1,0],[1,1],[0,1]];

// Pitch and eave timbers share the same section across the two banks and
// market bridge. Thin half-round tile caps remain visible against the sky.
export function tiledRoof(k,mesh,x,z,X,Z,y,rise,{alongX=true,gable=k.plaster}={}) {
  const {face,beam}=mesh;
  const p=(u,v,w)=>alongX?[u,v,w]:[w,v,u];
  const l=(alongX?x:z)-.32,r=(alongX?X:Z)+.32;
  const center=alongX?(z+Z)/2:(x+X)/2,half=(alongX?Z-z:X-x)/2+.42;
  const peak=y+rise,eave=y-.05,slant=Math.hypot(half,peak-eave);
  const count=Math.round((r-l)/.265),pitch=(r-l)/count;
  for(const s of signs) {
    const edge=center+half*s;
    const surface=h=>[p(l,eave+h,edge),p(r,eave+h,edge),p(r,peak+h,center),p(l,peak+h,center)];
    face(k.terracotta,surface(0),[0,1,0],1,[[0,0],[r-l,0],[r-l,slant],[0,slant]]);
    face(k.wood,surface(-.088),[0,-1,0],.7);
    beam(k.wood,p(l,eave-.085,edge),p(r,eave-.085,edge),.072,.098);
    // The tile plane crosses the outside wall slightly above the flat lid.
    // Continue the wall up to the soffit so sky cannot show under the eaves.
    const rim=edge-.42*s,wallTop=eave+(peak-eave)*.42/half-.04;
    if(gable&&wallTop>y)
      face(gable,[p(l+.32,y,rim),p(r-.32,y,rim),p(r-.32,wallTop,rim),p(l+.32,wallTop,rim)],p(0,0,s));
    for(const end of [l,r])beam(k.wood,p(end,eave-.048,edge),p(end,peak-.048,center),.061,.078);
    for(let i=0;i<count;i++) {
      const u=l+(i+.5)*pitch;
      if(i%3===1)beam(k.wood,p(u,y-.245,edge),p(u,y-.092,edge-s*.55),.062,.07);
      const cap=(j,top)=>p(u+pitch*.29*cos(j*PI/4),(top?peak:eave)+.065*sin(j*PI/4),top?center:edge+s*.056);
      const shade=.83+.26*sin(4.12*i+l+z)**2;
      for(let j=0;j<4;j++)
        face(k.tileEdge,[cap(j,0),cap(j+1,0),cap(j+1,1),cap(j,1)],[0,1,0],shade);
    }
    if(gable) {
      const end=s>0?r-.32:l+.32;
      const a=center-half+.42,b=center+half-.42;
      const triangle=[p(end,wallTop,a),p(end,wallTop,b),p(end,peak-.04,center)];
      face(gable,triangle,p(s,0,0));
      if(wallTop>y)face(gable,[p(end,y,a),p(end,y,b),triangle[1],triangle[0]],p(s,0,0));
    }
  }
  beam(k.tileEdge,p(l-.08,peak+.04,center),p(r+.08,peak+.04,center),.135,.125,10);
}

// The facade's local +U is right when seen from the street. +D points toward
// the street. This keeps the artwork on doors and windows upright.
function facade(mesh,x,y,z,side) {
  const [nx,nz]=cardinals[side],normal=[nx,0,nz];
  const p=(u,v,d)=>[x+u*nz+d*nx,y+v,z-u*nx+d*nz];
  function block(m,u,v,d,w,h,t,shade=1) {
    const [a,b,c]=p(u,v,d),dx=(nx?t:w)/2,dz=(nx?w:t)/2;
    mesh.box(m,a-dx,b,c-dz,a+dx,b+h,c+dz,{shade});
  }
  function panel(m,u,v,d,w,h,shade=1,uv=chartUV) {
    mesh.face(m,[p(u-w/2,v,d),p(u+w/2,v,d),p(u+w/2,v+h,d),p(u-w/2,v+h,d)],normal,shade,uv);
  }
  return {p,block,panel,normal};
}

function joinery(T,name,w,h) {
  const chart=villageProceduralFinish(name,[w,h]);
  const map=new T.CanvasTexture(chart.canvas),relief=new T.CanvasTexture(chart.heightCanvas);
  map.colorSpace=T.SRGBColorSpace;
  map.anisotropy=relief.anisotropy=8;
  return new T.MeshStandardMaterial({name:'gorge-'+name,map,bumpMap:relief,bumpScale:chart.relief,
    roughnessMap:relief,roughness:1,vertexColors:true,side:T.DoubleSide});
}

export function buildVillage(G,layout,k,mesh) {
  const {box,face,beam,lathe}=mesh;
  const door=joinery(G.THREE,'oldDoor',240,512),sash=joinery(G.THREE,'windowWhite',350,512);
  const carpet=joinery(G.THREE,'redRug',512,512);
  const {art,stillLife,sign,tiles}=k.ceramics;
  const inventory=new Map();
  function prop(name,x,y,z,yaw=0) {
    if(!inventory.has(name)) {
      const entry=window.portProps.find(e=>e.id===name);
      const model=window.buildPortInventoryProp(G,entry,'industrial');
      // Keep the catalogue silhouettes, fit hardware and wood to the village
      // batches, and avoid carrying the port's per-instance shader attributes.
      model.traverse(o=>{
        if(!o.isMesh)return;
        const material=o.material;
        if(material===G.mats.get('wood_pallet'))o.material=k.wood;
        else if(material===G.mats.get('steel_galv')||material===G.mats.get('steel_dark'))o.material=k.iron;
      });
      inventory.set(name,model);
    }
    const model=inventory.get(name);
    model.position.set(x,y,z);model.rotation.y=yaw;mesh.model(model);
  }

  function light(x,y,z,ceiling) {
    beam(k.iron,[x,y+.24,z],[x,ceiling,z],.025);
    lathe(k.iron,x,y,z,[[-.36,.025],[-.27,.24],[-.22,.25]],8);
    lathe(k.lantern,x,y,z,[[-.21,.199],[.16,.237]],8);
    lathe(k.iron,x,y,z,[[.15,.32],[.19,.32],[.31,.065]],8);
    for(const a of [0,PI/2,PI,PI*1.5])
      beam(k.iron,[x+.19*cos(a),y-.24,z+.19*sin(a)],[x+.25*cos(a),y+.18,z+.25*sin(a)],.018);
    layout.lamps.push([x,y,z]);
  }

  // Fabric dips slightly between battens. The valance and its metal arms
  // clear the player even at the front of the canopy.
  function awning(f,u,y,w,tint,reach=1.04) {
    const {p,normal}=f;
    const strips=Math.ceil(w/.32)|1;
    for(let i=0;i<strips;i++) {
      const l=u-w/2+i*w/strips,r=l+w/strips,m=i%2?k.marble:tint;
      const at=(s,t)=>p(s,y-.4*t-.068*sin(t*PI),t*reach);
      for(const t of [0,.5])
        face(m,[at(l,t),at(r,t),at(r,t+.5),at(l,t+.5)],[0,1,0],.93);
      face(m,[at(l,1),at(r,1),p(r,y-.51,reach),p((l+r)/2,y-.55,reach+.007),p(l,y-.51,reach)],normal,.88);
    }
    beam(k.iron,p(u-w/2,y-.43,reach-.025),p(u+w/2,y-.43,reach-.025),.022);
    for(const s of signs) {
      const end=u+s*(w/2-.06);
      beam(k.iron,p(end,y-.64,0),p(end,y-.43,reach-.03),.019);
    }
  }

  function flowerBox({p,block,normal},u,v) {
    block(k.tileEdge,u,v-.18,.19,.93,.19,.245,.79);
    block(k.tileEdge,u,v-.04,.19,.96,.052,.265);
    for(let j=0;j<21;j++) {
      const x=u-.39+.78*j/20, y=v+.14+.085*cos(13.7*j+u);
      const z=.22+.116*sin(j*1.23),leaf=j%2?k.leaf:k.foliage;
      face(leaf,[p(x,v,.19),p(x-.09,y-.05,z),p(x,y,z+.07),p(x+.09,y-.04,z)],normal);
      if(j%3===0) {
        const c=p(x,y,z+.07);
        for(let i=0;i<4;i++) {
          const petal=t=>p(x+.065*cos(t),y+.065*sin(t),z+.085);
          face(k.bloom,[c,petal(i*PI/2-.66),petal(i*PI/2+.66)],normal);
        }
      }
    }
  }

  // Trailing bougainvillea around the balconies. Each spray begins at a
  // timber edge and curls outward, with bracts only on the sunward tips.
  function vine({p,normal},u,v,d,size) {
    for(let j=-6;j<=6;j++) {
      const length=size*(1-.1*Math.abs(j))*(.79+.21*sin(j*2.1+u));
      const stem=t=>p(u+j*.115+.08*sin(j+t*4),v+.04-length*t,d+.18*Math.sqrt(t));
      const count=Math.ceil(length*10);
      let start=p(u+j*.115+.08*sin(j),v-.025,d-.067);
      for(let i=1;i<=count;i++) {
        const a=i*21.4+j*7.37+v,t=i/count,end=stem(t);
        const tip=(l,h,r)=>p(u+j*.115+.08*sin(j+t*4)+l,v+.04-length*t+h,d+.18*Math.sqrt(t)+r);
        for(const s of signs) {
          const side=s*(.092+.048*cos(a+s)),out=.076+.063*sin(a+s),drop=.067+.075*cos(a-s);
          const dart=tip(side,-drop,out),mid=tip(.64*side,.057-drop*.45,out+.016);
          const material=i%3?k.leaf:k.foliage,shade=.78+.3*sin(a);
          face(material,[start,mid,dart],normal,shade);
          face(material,[start,dart,end],normal,shade*.76);
          face(material,[end,dart,tip(.44*side,-drop*.59-.047,out*.49)],normal,shade*.92);
        }
        if(sin(a)>-.12)for(let n=0;n<3;n++){
          const q=a+n*2.1;
          const petal=(angle,r,z)=>tip(r*cos(angle),r*sin(angle),z+.037*sin(a));
          face(k.bloom,[end,petal(q-.88,.044,.136),petal(q,.083,.169),petal(q+.91,.046,.127)],
            normal,1.15+.49*cos(a+n));
        }
        start=end;
      }
    }
  }

  function windowBay(f,u,v,seed,shutters,flowers=seed%5===1) {
    const {block,panel,p,normal}=f;
    panel(k.shadow,u,v-.05,.012,1.31,1.71);
    panel(seed%7===0?k.windowLit:sash,u,v,.032,1.13,1.61,seed%7===0?.96:.64);
    block(k.limestone,u,v-.105,.095,1.44,.12,.28);
    block(k.wood,u,v+1.61,.056,1.31,.105,.146,.76);
    block(k.wood,u,v,.055,.055,1.61,.062);
    block(k.wood,u,v+1.115,.063,1.13,.064,.076);
    for(const s of signs) {
      block(k.wood,u+s*.589,v,.048,.067,1.61,.115);
      // The gathered cloth sits between the glass and the timber muntins.
      if(seed%7===0||seed%5===3) {
        const drape=(i,t)=>p(u+s*(.56-i*(.203+.123*cos(PI*t*1.63))/6),
          v+1.118-1.098*t,.059+.018*cos(i*PI));
        for(let i=0;i<6;i++)for(let j=0;j<4;j++) {
          const a=j/4,b=(j+1)/4;
          face(k.marble,[drape(i,a),drape(i+1,a),drape(i+1,b),drape(i,b)],normal,.79+.14*cos(i*PI));
        }
        block(k.brass,u+s*.514,v+.43,.071,.117,.037,.031);
      }
      if(!shutters)continue;
      const x=u+s*.886,paint=[k.wood,k.shutter,k.shutter,k.enamel,k.wine][seed%5];
      block(paint,x,v,.048,.485,1.6,.071,.75);
      for(let i=0;i<11;i++) {
        const y=v+.098+i*.127;
        face(paint,[p(x-.209,y,.122),p(x+.209,y,.122),p(x+.209,y+.105,.085),p(x-.209,y+.105,.085)],normal);
      }
      for(const h of [.02,1.49]){
        block(paint,x,v+h,.104,.475,.09,.052);
        panel(k.iron,x-s*.12,v+h+.018,.133,.264,.051);
        panel(k.brass,x-s*.048,v+h+.027,.136,.033,.033);
      }
    }
    if(flowers)flowerBox(f,u,v+.056);
  }

  function doorway(f,u,v) {
    f.panel(k.shadow,u,v,.018,1.37,2.32);
    f.panel(door,u,v+.025,.034,1.14,2.25);
    f.block(k.limestone,u,v+2.29,.062,1.59,.19,.206);
    for(const s of signs) {
      f.block(k.wood,u+s*.62,v,.059,.089,2.3,.137);
      f.block(k.wood,u+s*.504,v+.043,.058,.08,2.18,.063);
      f.block(k.iron,u-.463,v+1.126+s*.863,.095,.236,.078,.028);
    }
    for(const h of [.09,.925,1.913,2.174])f.block(k.wood,u,v+h,.051,.926,.067,.048);
    f.block(k.iron,u+.36,v+.958,.055,.076,.23,.043);
    f.block(k.brass,u+.36,v+1.086,.076,.107,.036,.097);
  }

  function gallery(f,v,w,depth) {
    const {block,p}=f;
    block(k.wood,0,v-.15,depth/2,w,.15,depth,.8);
    for(const y of [v+.13,v+.91]) {
      block(k.wood,0,y,depth-.051,w,.089,.107);
      for(const s of signs)block(k.wood,s*(w/2-.05),y,depth/2,.105,.089,depth);
    }
    const posts=Math.ceil(w/.235);
    for(let i=0;i<=posts;i++) {
      const u=(i/posts-.5)*(w-.11),size=i%5===0||i===posts?.098:.045;
      block(k.wood,u,v,depth-.05,size,.92,size);
    }
    for(const s of signs)for(let i=1;i<depth/.22;i++)block(k.wood,s*(w/2-.05),v,i*.22,.046,.92,.046);
    const joists=Math.ceil(w/1.35);
    for(let i=0;i<=joists;i++) {
      const u=(i/joists-.5)*(w-.25);
      block(k.wood,u,v-.32,depth/2,.136,.17,depth+.13);
      beam(k.wood,p(u,v-.89,0),p(u,v-.27,depth*.73),.052);
    }
  }

  function house({x,z,X,Z,y,h,material,front},index) {
    const width=X-x,depth=Z-z,two=h>6,level=h/2,rise=Math.min(2.31,Math.min(width,depth)*.26);
    tiledRoof(k,mesh,x,z,X,Z,y+h,rise,
      {alongX:width>=depth,gable:k[material]});
    if(index%3!==1){
      const a=x+width*(width>=depth?.24:.44),b=z+depth*(width>=depth?.38:.72),top=y+h+rise+.58;
      box(k.plaster,a-.36,y+h,b-.26,a+.36,top,b+.26);
      box(k.tileEdge,a-.43,top-.115,b-.32,a+.43,top+.034,b+.32);
      for(const s of signs)lathe(k.tileEdge,a+s*.179,top,b,[[0,.146],[.32,.119],[.35,.15],[.42,.15],[.42,.102],[.27,.094]],8);
    }
    for(const [side,[nx,nz]] of Object.entries(cardinals)) {
      const f=facade(mesh,(x+X+nx*width)/2,y,(z+Z+nz*depth)/2,side);
      const w=nx?depth:width,primary=side===front,bays=Math.max(1,Math.floor(w/2.37));
      const tint=[k.shutter,k.tileEdge,k.ochre][index%3];
      f.block(k.wood,0,h-.23,.038,w+.09,.224,.148,.69);
      if(two)f.block(k.wood,0,level-.19,.034,w+.08,.153,.135);
      for(const s of signs)f.block(k.limestone,s*(w/2-.125),.35,.023,.241,h-.59,.097,.86);
      for(let j=0;j<bays;j++) {
        const u=((j+.5)/bays-.5)*w,seed=index*5+j+(nx?2:0);
        const entrance=primary&&j===Math.floor((bays-1)/2);
        if(entrance)doorway(f,u,0);
        else windowBay(f,u,.89,seed,w/bays>2.48);
        if(two) {
          if(entrance&&index%2===0)doorway(f,u,level);
          else windowBay(f,u,level+.82,seed+3,w/bays>2.48);
        }
      }
      if(primary) {
        if(two&&index%2===0) {
          gallery(f,level,w-.36,1.18);
          vine(f,(index===0?1:-1)*w*.28,level+.97,1.18,1.42);
          if(index%4===0&&index!==0) {
            const u=w*.277;
            f.panel(carpet,u,level+.19,1.205,1.28,.816);
            face(carpet,[f.p(u-.64,level+1.005,1.205),f.p(u+.64,level+1.005,1.205),
              f.p(u+.64,level+1.005,1.04),f.p(u-.64,level+1.005,1.04)],[0,1,0],1,chartUV);
          }
        }
        awning(f,0,two&&index%2===0?h-.39:2.985,w*(index%3===0?.72:.96),tint,1.28);
        const plaque=({0:6,1:2,2:1,6:4,7:1,8:3})[index];
        if(plaque!==undefined) {
          if(two&&index%2===0)sign(f,index%4?0:-.31,level+.24,1.247,2.52,plaque);
          else sign(f,0,3.086,.05,2.35,plaque);
        }
        if(!two)vine(f,w*.32,h-.1,.139,Math.min(.93,h-3.17));
      }
      if(primary||two)tiles(f,0,h-.53,.02,w-.51,.212);
    }
  }
  layout.houses.forEach(house);

  // A line of drying linens joins upper floors above the east switchback.
  // Keep the centre sag and lowest hem well above the jump envelope.
  const line=t=>[80.77+t*3.56,10.13-.47*t-.37*sin(PI*t),41.74+t*4.53];
  for(let i=0;i<16;i++)beam(k.iron,line(i/16),line((i+1)/16),.014);
  for(const [start,width,fall,m] of [[.14,.12,.84,k.marble],[.29,.22,1.1,k.shutter],
    [.54,.09,.66,k.wine],[.65,.14,.94,carpet]]) {
    function fold(t,h){
      const [x,y,z]=line(start+width*t),a=.008*sin(17*t)+h*(.14+.039*cos(t*9)+.048*sin(17*t));
      return [x+a,y-h*(fall+.025*cos(t*5)),z-a*.78];
    }
    for(let i=0;i<12;i++){
      const a=i/12,b=(i+1)/12;
      face(m,[fold(a,0),fold(b,0),fold(b,1),fold(a,1)],[-1,0,1],1,[[a,1],[b,1],[b,0],[a,0]]);
    }
  }

  // The village reuses Cloister's carved travertine portal and its exact
  // chord count. Fill between the spring and header, including the soffit.
  const ornaments=createCloisterOrnaments(G,k,{...mesh,polygon:face,
    box:(m,a,b,shade)=>box(m,...a,...b,{shade})},()=>{});
  function arch(axis,x,y,z,width,height,rise,depth,ring) {
    const f=facade(mesh,x,y,z,axis==='x'?'E':'S'),r=width/2,n=Math.max(9,Math.ceil(width*1.9))|1;
    const point=(i,d,upper)=>f.p(r*cos(i*PI/n),height-(upper?0:rise*(1-sin(i*PI/n))),d*depth/2);
    for(let i=0;i<n;i++) {
      for(const s of signs)face(k.limestone,[point(i,s),point(i+1,s),point(i+1,s,true),point(i,s,true)],
        f.normal.map(t=>s*t),.85);
      face(k.limestone,[point(i,1),point(i,-1),point(i+1,-1),point(i+1,1)],[0,-1,0],.68);
    }
    ornaments.portal({axis,position:[x,y,z],width,height,rise,depth,ring,id:'sanctuary'});
    // Tie the spring stones back to the capitals on both faces of each portal.
    for(const s of signs)for(const d of signs)
      f.block(k.limestone,s*(r+.5*ring),height-rise-.17,d*(depth/2+.026),ring-.008,.17,.102);
  }
  function cross(f,u,v,d,scale) {
    f.block(k.brass,u,v,d,scale*.14,scale*1.35,.12);
    f.block(k.brass,u,v+scale*.84,d,scale*.88,scale*.15,.13);
    f.block(k.marble,u,v+scale*.81,d+.065,scale*.21,scale*.21,.054);
  }

  function rose(f,u,v,r) {
    const {p,normal}=f;
    const at=(i,s,d)=>p(u+cos(i*PI/24)*r*s,v+sin(i*PI/24)*r*s,d);
    face(k.shadow,Array.from({length:48},(_,i)=>at(i,1,.037)),normal);
    for(let i=0;i<48;i++) {
      for(const [a,b,l,h] of [[1.08,1.04,0,.132],[1.04,.93,.132,.132],[.93,.9,.132,.038],[.31,.27,.065,.065]]) {
        face(a===.31?k.brass:k.limestone,[at(i,a,l),at(i+1,a,l),at(i+1,b,h),at(i,b,h)],normal);
      }
      if(i%4===0) {
        face(i%8?k.enamel:k.windowLit,[at(i+.32,.38,.051),at(i+1.9,.855,.051),at(i+3.67,.38,.051)],normal);
        face(k.wine,[at(i-1.45,.856,.054),at(i,.456,.054),at(i+1.45,.856,.054)],normal);
        face(k.brass,[at(i,.29,.054),at(i+.21,.88,.054),at(i-.21,.88,.054)],normal);
      }
    }
    face(k.windowLit,Array.from({length:16},(_,i)=>at(i*3,.227,.044)),normal);
  }

  function belfry(x,y,z) {
    const half=1.55,base=y+2.14;
    box(k.plaster,x-half,y,z-half,x+half,base,z+half);
    // The west dial is legible from across the arch, just clear of the eave.
    const dial=facade(mesh,x-half,y+1.03,z,'W');
    const point=(i,r,d)=>dial.p(r*cos(i*PI/6),r*sin(i*PI/6),d);
    beam(k.brass,dial.p(0,0,0),dial.p(0,0,.119),.754,.754,32);
    beam(k.enamel,dial.p(0,0,.115),dial.p(0,0,.133),.67,.67,32);
    for(let i=0;i<12;i++)beam(k.marble,point(i,.494,.145),point(i,.612,.145),.023);
    for(const i of [1,5])beam(k.brass,dial.p(0,0,.174),point(i,i===1?.53:.365,.174),.031);
    beam(k.brass,dial.p(0,0,.14),dial.p(0,0,.214),.084,.084,12);
    for(const h of [base-.29,base+3.12]) {
      box(k.limestone,x-1.71,h,z-1.71,x+1.71,h+.26,z+1.71);
      box(k.marble,x-1.79,h+.26,z-1.79,x+1.79,h+.34,z+1.79);
    }
    for(const s of signs)for(const t of signs) {
      const X=x+s*1.23,Z=z+t*1.23;
      box(k.plaster,X-.32,base,Z-.32,X+.32,base+3.14,Z+.32);
      for(const h of [0,1.97,3.04])
        box(k.limestone,X-.376,base+h,Z-.376,X+.376,base+h+.15,Z+.376);
      lathe(k.marble,X,base+3.43,Z,[[0,.17],[.11,.21],[.25,.094],[.35,.142],[.5,.016]],8);
    }
    for(const [side,[nx,nz]] of Object.entries(cardinals)) {
      const {p,normal}=facade(mesh,x+nx*half,base,z+nz*half,side);
      const arc=(i,d,h=0)=>p((.91+h)*cos(i*PI/12),2.12+(.83+h)*sin(i*PI/12),d);
      for(let i=0;i<12;i++) {
        for(const d of [0,-.64])face(k.plaster,[arc(i,d),arc(i+1,d),p(.91*cos((i+1)*PI/12),3.14,d),
          p(.91*cos(i*PI/12),3.14,d)],normal);
        face(k.limestone,[arc(i,0),arc(i,-.64),arc(i+1,-.64),arc(i+1,0)],[0,-1,0]);
        face(k.marble,[arc(i,.048),arc(i+1,.048),arc(i+1,.048,.157),arc(i,.048,.157)],normal,.92);
      }
    }
    beam(k.wood,[x-1.55,base+2.11,z],[x+1.55,base+2.11,z],.16);
    lathe(k.iron,x,base+.36,z,[[0,.09],[.17,.14],[.3,.03],[1.74,.046]],12);
    const bronze=k.brass.clone();bronze.color.setHex(0xa87a48);bronze.name='gorge-cast-bell';
    lathe(bronze,x,base+.62,z,[[0,.82],[.08,.82],[.16,.7],[.4,.553],[.86,.432],[1.1,.352],[1.22,.1],[1.41,.095]],24);
    for(const [r,h] of [[.73,.147],[.468,.781],[.421,.94]])lathe(k.brass,x,base+.62+h,z,[[0,r],[.032,r]],24);
    const dome=base+3.47;
    lathe(k.limestone,x,dome,z,[[0,1.56],[.12,1.56],[.17,1.42]],28);
    const profile=Array.from({length:10},(_,i)=>[.17+1.52*sin(i*PI/18),Math.max(.048,1.42*cos(i*PI/18))]);
    lathe(k.enamel,x,dome,z,profile,32);
    for(let i=0;i<8;i++) {
      const pt=([h,r])=>[x+r*cos(i*PI/4),dome+h,z+r*sin(i*PI/4)];
      for(let j=1;j<profile.length;j++)beam(k.brass,pt(profile[j-1]),pt(profile[j]),.04);
    }
    lathe(k.brass,x,dome+1.61,z,[[0,.19],[.19,.14],[.26,.069]],16);
    cross(facade(mesh,x,dome+1.78,z,'S'),0,0,0,.86);
  }

  function sanctuary(f) {
    const {p,block,normal}=f;
    // Folded gilt leaves around the cross. Offset the ridges so each half
    // catches a different highlight as the player walks up the aisle.
    for(let i=0;i<40;i++) {
      const at=(j,r,d)=>p(r*cos(j*PI/20),3.08+r*sin(j*PI/20),d);
      const ridge=at(i,.44,.194),tip=at(i,i%2?1.04:1.35,.15);
      for(const s of signs)face(k.brass,[at(i,.22,.152),at(i+.47*s,.45,.153),tip,ridge],normal,s<0?.8:1.31);
    }
    block(k.wood,0,4.94,.072,4.6,.37,.25,.69);
    tiles(f,0,5,.208,4.48,.26);
    for(const s of signs){
      const u=s*1.98;
      block(k.limestone,u,.35,.071,.43,4.63,.172);
      block(k.enamel,u,.75,.15,.325,3.78,.077);
      for(const i of [-1,0,1])block(k.brass,u+.104*i,.81,.192,.03,3.66,.028);
      for(const v of [.36,4.56]){
        block(k.wood,u,v,.09,.58,.38,.246);
        block(k.brass,u,v+.14,.134,.611,.084,.198);
      }
      beam(k.wood,p(s*2.26,5.29,.113),p(0,5.82,.113),.105,.088);
      block(k.wood,s*3.66,.36,.035,3.72,1.25,.115,.71);
      for(let i=0;i<6;i++){
        const x=s*(2.52+i*.54);
        block(k.wood,x,.45,.095,.47,.82,.047,.53);
        block(k.wood,x,.51,.12,.35,.70,.031);
      }
      tiles(f,s*3.85,1.32,.12,3.24,.26);
      block(k.wood,s*3.78,1.6,.121,3.4,.083,.232);
      for(let i=-2;i<=2;i++){
        const [x,y,z]=p(s*3.51+i*.223,1.683,.129),h=.326-.073*Math.abs(i);
        lathe(k.brass,x,y,z,[[0,.092],[.034,.072],[.073,.067]],8);
        lathe(k.marble,x,y,z,[[.071,.052],[h,.052]],8);
        lathe(k.lantern,x,y+h,z,[[0,.012],[.043,.025],[.119,.001]],6);
      }
    }
  }

  function church() {
    const floor=9.5,ceiling=15.5;
    tiledRoof(k,mesh,60,6,72,17,ceiling+.25,2.58,{alongX:false});
    belfry(61.52,ceiling+.25,15.45);
    // Entry gate, the aisle from the west and the broad doors off the steps.
    for(const s of signs) {
      const z=18+s*2.25;
      box(k.plaster,55,11.83,z-.25,55.5,13.5,z+.25);
      box(k.limestone,54.88,13.5,z-.31,55.62,13.72,z+.31);
      lathe(k.marble,55.25,13.72,z,[[0,.16],[.1,.12],[.24,.192],[.38,.108],[.48,.012]],12);
    }
    arch('x',55.25,floor,18,4,3.45,1.05,.5,.4);
    cross(facade(mesh,55.25,13.5,18,'W'),0,0,0,.72);
    arch('x',60.2,floor,12.5,3,3.6,1,.4,.36);
    arch('z',66,floor,16.8,4,3.6,1,.4,.36);
    prop('village-bell-pull',59.867,11.15,14.85,-PI/2);
    const front=facade(mesh,66,floor,17,'S');
    front.block(k.limestone,0,5.95,.079,12.15,.28,.226);
    tiles(front,0,5.981,.2,11.9,.211);
    cross(front,0,6.571,.074,1.02);
    rose(facade(mesh,60,floor,12.5,'W'),0,4.87,.77);
    for(const s of signs) {
      const westFront=facade(mesh,60,floor,11.5,'W');
      const sideWall=facade(mesh,s>0?72:60,floor,11.5,s>0?'E':'W');
      for(const a of signs) {
        const u=a*4.946;
        sideWall.block(k.limestone,u,.35,.045,.54,5.63,.207);
        sideWall.block(k.marble,u,5.4,.105,.68,.32,.242);
      }
      sideWall.block(k.limestone,0,5.72,.079,11.12,.24,.226);
      tiles(sideWall,0,5.744,.201,10.99,.186);
      for(const u of [2.54,5.58]){
        front.block(k.marble,u*s,.35,.061,.32,5.62,.214);
        front.block(k.limestone,u*s,.36,.09,.51,.645,.223);
        front.block(k.limestone,u*s,5.57,.083,.58,.36,.312);
        front.block(k.enamel,u*s,5.643,.226,.59,.109,.052);
      }
      for(let j=0;j<13;j++)front.block(k.marble,s*(.21+j*.436),6.39,.087,.158,.123,.211);
      beam(k.limestone,front.p(0,8.573,.099),front.p(s*5.92,6.166,.099),.113,.094);
      tiles(front,s*3.962,1.49,.029,2.54,.278);
      vine(front,s*4.89,5.94,.149,1.94);
      vine(westFront,s*4.28,5.88,.165,1.58);
      const gate=facade(mesh,55,floor,18,'W');
      vine(gate,s*3.58,2.32,.052,1.38);
      const south=facade(mesh,66,floor,s>0?17:16.6,s>0?'S':'N');
      rose(south,0,4.96,.81);
      for(const t of signs) {
        const x=s>0?60:60.4,west=facade(mesh,x,floor,12.5,s>0?'W':'E');
        if(s<0)south.block(k.limestone,t*5.26,.35,.041,.41,5.63,.18);
        windowBay(south,t*3.63,2.34,1,false,s>0);
        if(t<0)windowBay(west,s*t*3.93,2.23,1,false,s>0);
      }
      const east=facade(mesh,s>0?72:71.6,floor,11.5,s>0?'E':'W');
      for(let j=-1;j<=1;j++) {
        windowBay(east,j*3.4,2.23,1,false,s>0);
        rose(east,j*3.4,4.59,.47);
      }
    }
    for(const z of [7.2,9.5,11.8,14.1,16]) {
      box(k.wood,60.38,ceiling-.25,z-.1,71.62,ceiling,z+.1);
      for(const s of signs) {
        beam(k.wood,[66+s*5.6,13.91,z],[66+s*4.31,15.31,z],.097);
        const a=66+s*4.27;
        box(k.brass,a-.062,15.23,z-.125,a+.062,15.49,z+.125);
      }
    }
    for(let i=-3;i<=3;i++){
      const x=66+1.55*i;
      box(k.wood,x-.057,15.38,6.4,x+.057,15.5,16.6);
    }
    for(const z of [9.5,14.1])light(66,13.57,z,15.28);
    const apse=facade(mesh,66,floor,6.4,'S');
    apse.block(k.wood,0,.35,.057,3.46,4.69,.143);
    apse.panel(carpet,0,.54,.14,3.1,4.32,.74);
    sanctuary(apse);
    cross(apse,0,1.22,.221,2.05);
    for(const s of signs) {
      apse.block(k.brass,s*1.615,.46,.154,.048,4.48,.045);
      rose(apse,s*3.515,3.32,1.05);
    }
    for(let i=0;i<4;i++) {
      const z=6.54+i*2.5;
      face(carpet,[[65.05,floor+.008,z+2.5],[66.95,floor+.008,z+2.5],
        [66.95,floor+.008,z],[65.05,floor+.008,z]],[0,1,0],.89,chartUV);
    }
  }

  function store() {
    // Broad verandas wrap the shop's upper storey. Brackets are confined
    // above the three opening heads, so the west/east shortcut stays clear.
    const top=5.95;
    const room={x:69.44,z:66.38,X:79.62,Z:76.56,y:top,h:3.72,material:'ochre',front:'W'};
    box(k.ochre,room.x,top,room.z,room.X,top+room.h,room.Z);
    box(k.darkStone,room.x-.02,top,room.z-.02,room.X+.02,top+.35,room.Z+.02);
    house(room,layout.houses.length);
    const veranda=facade(mesh,74,top,78,'S');
    const river=facade(mesh,68,top,72,'W');
    for(const f of [river,veranda]) {
      f.block(k.wood,0,-.21,0,12.16,.215,.3);
      f.block(k.wood,0,.88,0,12.11,.122,.147);
      for(let j=-15;j<=15;j++) {
        const w=j%5===0?.115:.062;
        f.block(k.wood,j*.396,0,0,w,.883,w);
      }
      awning(f,0,-1.01,11.49,f===river?k.tileEdge:k.shutter,1.16);
    }
    for(const x of [69.8,72.6,75.4,78.25])box(k.wood,x-.112,5.47,66.24,x+.112,5.7,77.74);
    for(const x of [72.6,75.4])light(x,4.54,72,5.6);
    for(const side of ['E','W']) {
      const x=side==='E'?80:68,f=facade(mesh,x,1.5,71,side);
      for(const s of signs)f.block(k.wood,2.1*s,.35,.039,.163,2.9,.179);
      f.block(k.wood,0,3.205,.039,4.54,.23,.154);
      const u=side==='E'?-4.5:4.5,inner=facade(mesh,x+(side==='E'?-.3:.3),1.5,71,side==='E'?'W':'E');
      windowBay(f,u,1.07,1,true);
      windowBay(inner,-u,1.07,0,false);
      for(const s of signs)inner.block(k.wood,2.1*s,.35,.039,.163,2.9,.179);
      inner.block(k.wood,0,3.205,.039,4.54,.23,.154);
    }
    const north=facade(mesh,74,1.5,66,'N'),south=facade(mesh,74,1.5,78,'S');
    for(const s of signs) {
      windowBay(north,s*4.1,.96,3,true);
      windowBay(facade(mesh,74,1.5,66.3,'S'),s*4.1,.96,0,false);
      north.block(k.wood,2.1*s,.35,.039,.163,2.9,.179);
      windowBay(south,s*4.64,.98,3,true);
      windowBay(facade(mesh,74,1.5,77.7,'N'),s*4.64,.98,0,false);
    }
    const east=facade(mesh,79.7,1.5,67.64,'W');
    east.block(k.wood,0,1.08,.047,1.86,1.32,.109);
    east.panel(art,0,1.12,.11,1.78,1.24,1,stillLife);
    // Timber display hatch behind the veranda, with paired sliding shutters.
    south.block(k.wood,0,.86,.038,5.69,1.98,.14);
    for(const s of signs) {
      south.block(k.shutter,s*1.4,.93,.114,2.77,1.84,.072);
      for(let j=0;j<13;j++)south.block(k.shutter,s*1.4,1.02+j*.126,.158,2.62,.038,.056,.69);
    }
    awning(north,0,3.32,4.74,k.shutter);
    const back=facade(mesh,74,1.5,77.7,'N');
    back.block(k.wood,0,.35,.025,7.8,2.45,.062,.49);
    for(let i=-4;i<=4;i++){
      back.block(k.enamel,i*.856,.42,.064,.81,2.28,.036);
      back.block(k.wood,i*.856,.47,.078,.73,2.16,.038,.55);
    }
    back.block(k.wood,0,2.77,.064,7.93,.14,.15);
    tiles(back,0,2.98,.018,10.9,.31);
    sign(back,0,2.94,.05,3.66,5);
    for(const side of ['E','W']){
      const outside=facade(mesh,side==='E'?80:68,1.5,71,side);
      for(const s of signs) {
        outside.block(k.enamel,s*2.38,.35,.039,.33,2.85,.131);
        outside.block(k.brass,s*2.38,3.01,.066,.41,.08,.16);
      }
      if(side==='E')sign(outside,0,3.47,.05,3.26,5);
    }
    for(const f of [river,veranda]){
      tiles(f,0,-.18,.159,12,.168);
      sign(f,0,.132,.098,3.65,5);
      for(const s of signs)vine(f,s*4.34,.95,.097,1.09);
    }
  }
  church();store();
}
