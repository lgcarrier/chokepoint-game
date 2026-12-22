import { createChasmMesher } from '../../shared/chasm-art.js';
import { bayouRandom } from './bayou-materials.js';
import { bayouContacts } from './bayou-finishes.js';
import { bayouPileClear } from './bayou-wetlands.js';
import { dressBayouWharf } from './bayou-wharf.js';
import { dressBayouFreight } from './bayou-freight.js';

// Collision brush faces, cover dimensions, piers, gates and roofs share the
// route survey. Details smaller than the player hull are batched by finish.
function buildBayouArt(G,layout,kit,root) {
  const T=G.THREE,main=createChasmMesher(T,kit),roof=createChasmMesher(T,kit),r=bayouRandom(93317);
  const roofGroup=new T.Group();roofGroup.name='bayou-roof-trusses-and-tin';root.add(roofGroup);
  const {beam,box,face,lathe}=main,water=-1.85,inventory={},templates=new Map();
  const note=k=>{inventory[k]=(inventory[k]||0)+1;};
  function cargo(id,position,size,color='brown') {
    const key=id+'-'+color;
    if(!templates.has(key)){
      const mesh=G.props.build(id,{seed:773,color,wear:.72,doors:0});
      if(!mesh)throw new Error('Missing Bayou catalogue prop '+id);
      const bounds=new T.Box3().setFromObject(mesh);
      templates.set(key,{mesh,center:bounds.getCenter(new T.Vector3()),span:bounds.getSize(new T.Vector3()),base:bounds.min.y});
    }
    const {mesh,center,span,base}=templates.get(key),[x,y,z]=position,[w,h,d]=size;
    const scale=[w/span.x,h/span.y,d/span.z];mesh.scale.fromArray(scale);
    mesh.position.set(x-center.x*scale[0],y-base*scale[1],z-center.z*scale[2]);main.model(mesh);note(id);
  }
  bayouContacts(T,layout,kit);
  for(const f of layout.faces){
    const mat=f.material==='tin'?kit.plate:kit[f.material];if(!mat)throw new Error('Unknown Bayou face material '+f.material);
    // On cross-planked gangways the grain runs across the walking direction,
    // including around bends. Preserve continuity across paired triangles.
    const path=layout.paths.find(p=>f.id===p.id||f.id.startsWith(p.id+'-'));
    let uv;
    if(path&&f.normal[1]>.55&&path.points.length>1){
      const center=f.points.reduce((a,p)=>a.map((v,k)=>v+p[k]/f.points.length),[0,0,0]);
      let best=Infinity;
      for(let i=1;i<path.points.length;i++){
        const a=path.points[i-1],b=path.points[i],dx=b[0]-a[0],dz=b[2]-a[2],l=Math.hypot(dx,dz)||1;
        const t=Math.max(0,Math.min(1,((center[0]-a[0])*dx+(center[2]-a[2])*dz)/(l*l)));
        const d=Math.hypot(center[0]-a[0]-dx*t,center[2]-a[2]-dz*t);
        if(d>=best)continue;best=d;uv=f.points.map(p=>[(p[0]*dz-p[2]*dx)/l,(p[0]*dx+p[2]*dz)/l]);
      }
    }
    face(mat,f.points,f.normal,f.normal[1]<-.4?.70:1,uv);
  }
  const walls=layout.boxes.filter(b=>b.kind==='wall'&&b.render!==false),trims=layout.boxes.filter(b=>b.kind==='trim'&&b.render!==false);
  for(const b of layout.boxes){
    if(b.render===false)continue;
    const [x,y,z]=b.min,[X,Y,Z]=b.max,wall=b.kind==='wall',m=b.kind==='post'?kit.upright:!wall?kit[b.material]:b.id.startsWith('culvert')?kit.tin:
      b.material==='tin'?kit.sheet:b.id.startsWith('ranger')?kit.ranger:
      /^(dock|boathouse)/.test(b.id)?kit.ferry:/bridge|gate-leaf/.test(b.id)?kit.bridge:kit.shed;
    if(!m)throw new Error('Unknown Bayou brush '+b.material);
    const target=b.kind==='roof'?roof:main;
    if(wall){
      const ring=[[x,z],[X,z],[X,Z],[x,Z]],corners=h=>ring.map(([u,v])=>[u,h,v]);
      face(m,corners(Y),[0,1,0]);face(m,corners(y),[0,-1,0]);
      for(let j=0;j<4;j++){
        const [u,v]=ring[j],[U,V]=ring[(j+1)%4],a=u+v,c=U+V;
        face(m,[[u,y,v],[U,y,V],[U,Y,V],[u,Y,v]],[V-v,0,u-U],1,[[a,0],[c,0],[c,Y-y],[a,Y-y]]);
      }
    }else target.box(m,x,y,z,X,Y,Z);
    if(!wall||Y-y<1.15)continue;
    const alongX=X-x>Z-z,lo=alongX?x:z,hi=alongX?X:Z,thick=alongX?Z-z:X-x;
    if(thick>1.1)continue;
    const pt=(s,h,side)=>alongX?[s,h,side>0?Z+.023:z-.023]:[side>0?X+.023:x-.023,h,s];
    const pole=b.material==='tin'?kit.rust:kit.upright;
    for(const side of [-1,1]){
      beam(pole===kit.upright?kit.timber:pole,pt(lo,Y-.12,side),pt(hi,Y-.12,side),.052,.07);
      if(hi-lo<1.2)continue;
      for(let j=0,n=Math.ceil((hi-lo)/2.15);j<=n;j++){
        const s=lo+.075+(hi-lo-.15)*j/n;
        beam(pole,pt(s,y+.36,side),pt(s,Y-.11,side),.041,.043);
      }
      if(b.material==='tin'&&!b.id.startsWith('culvert')){
        const count=Math.floor((hi-lo)/1.08);
        for(let j=0;j<count;j++){
          const s=lo+(j+.5)*(hi-lo)/count;
          beam(kit.zinc,pt(s,y+.355,side),pt(s,Y-.14,side),.022,.020);
        }
      }
    }
  }
  // Fly-screened sash windows and hinged storm shutters are let into solid
  // walls. Black interiors stop the painted glass implying a traversable hole.
  function windowAt(wallId,at,width=.96,height=.94,side=1){
    const b=walls.find(b=>b.id===wallId);if(!b)return;
    const [x,y,z]=b.min,[X,Y,Z]=b.max,longX=X-x>Z-z;
    const sill=y+1.09,pl=longX?(side>0?Z:z):(side>0?X:x),edge=(s,h,off)=>longX?[s,h,pl+side*off]:[pl+side*off,h,s];
    const normal=longX?[0,0,side]:[side,0,0];
    const rect=(m,a,b,c,d,off,val=1)=>face(m,[edge(a,b,off),edge(c,b,off),edge(c,d,off),edge(a,d,off)],normal,val);
    const a=at-width/2,c=at+width/2;
    rect(kit.ink,a-.11,sill-.09,c+.11,sill+height+.10,.076);
    rect(kit.glass,a,sill,c,sill+height,.081,.78);
    for(const u of [a-.015,at,c+.015])beam(kit.upright,edge(u,sill-.04,.099),edge(u,sill+height+.045,.099),.026,.037);
    for(const h of [sill-.04,sill+height*.52,sill+height+.05])beam(kit.timber,edge(a-.072,h,.108),edge(c+.072,h,.108),.032,.039);
    beam(kit.timber,edge(a-.15,sill-.10,.16),edge(c+.15,sill-.10,.16),.072,.065);
    for(const sign of [-1,1]){
      const end=sign<0?a-.10:c+.10,far=end+sign*width*.37;
      const length=Math.min(far,end),right=Math.max(far,end);
      rect(kit.paint,length,sill-.008,right,sill+height+.04,.092);
      for(let i=0;i<6;i++)beam(kit.timber,edge(length+.017,sill+.08+i*.155,.121),edge(right-.017,sill+.08+i*.155,.121),.029,.031);
      for(const h of [sill+.14,sill+height-.12])beam(kit.rust,edge(end,h,.13),edge(end+sign*.16,h,.13),.024,.020);
    }
    note('storm-shutter-window');
  }
  windowAt('dock-west-s0',42.3,1.46);windowAt('dock-west-w0',90.2,1.12,1,-1);
  windowAt('ranger-post-s1',47.55,1.42);windowAt('sawmill-s0',11.72,1.52,1.2);
  windowAt('sawmill-w1',26.1,1.36,1.08,-1);windowAt('mill-engine-room-s0',27.45,.85,.88);
  windowAt('boathouse-e0',70.25,1.43,1.2);windowAt('compound-office-s0',74.66,.93,.81);

  // Native roof hulls sit above head clearance. Open gables expose mortised
  // trusses underneath, overlapping individual sheets, seams, purlins and a
  // rolled ridge. This gives the bridge a different silhouette from a hut.
  for(const b of layout.buildings){
    const longX=b.axis==='x',u0=longX?b.x0:b.z0,u1=longX?b.x1:b.z1,v0=longX?b.z0:b.x0,v1=longX?b.z1:b.x1;
    const center=(v0+v1)*.5,e=b.eave,h=b.ridge,over=.39,span=(v1-v0)*.5;
    const p=(u,y,v)=>longX?[u,y,v]:[v,y,u];
    const isBridge=/bridge/.test(b.id),closedGable=!isBridge&&!/awning|dock-east|boathouse/.test(b.id);
    for(const side of [-1,1]){
      const lip=center+side*(span+over),edgeY=e-(h-e)*over/span;
      roof.beam(kit.timber,p(u0-.26,edgeY-.065,lip),p(u1+.26,edgeY-.065,lip),.089,.098);
      const sheetCount=Math.ceil((u1-u0+.74)/1.33);
      const sections=span>4.1?2:1;
      for(let j=0;j<sheetCount;j++)for(let k=0;k<sections;k++){
        const start=u0-.37+j*(u1-u0+.74)/sheetCount,end=u0-.37+(j+1)*(u1-u0+.74)/sheetCount;
        const v=k/sections,V=(k+1)/sections;
        const sample=(u,t)=>p(u,h+(edgeY-h)*t+.025,center+(lip-center)*t);
        const choice=r(),mat=choice<.13&&!isBridge?kit.tin:kit.patina;
        roof.face(mat,[sample(start,v),sample(end,v),sample(end,V),sample(start,V)],[0,1,0],.91+r()*.15);
        roof.beam(mat,sample(start,v),sample(start,V),.033,.034,6);
        for(let rib=1;rib<5;rib++)roof.beam(mat,sample(start+(end-start)*rib/5,v),sample(start+(end-start)*rib/5,V),.018,.021,5);
        if(k===1)roof.beam(kit.rust,sample(start,v),sample(end,v),.022,.02);
      }
    }
    roof.beam(kit.zinc,p(u0-.42,h+.036,center),p(u1+.42,h+.036,center),.108,.075,8);
    const n=Math.ceil((u1-u0)/3.24);
    for(let j=0;j<=n;j++){
      const u=u0+.10+(u1-u0-.2)*j/n;
      const a=p(u,e-.09,v0),z=p(u,e-.09,v1),top=p(u,h-.10,center);
      roof.beam(kit.timber,a,top,.091,.11);roof.beam(kit.timber,z,top,.091,.11);
      roof.beam(kit.timber,a,z,.093,.106);roof.beam(kit.timber,p(u,e-.03,center),top,.068,.065);
      for(const s of [-1,1])roof.beam(kit.timber,p(u,e,center+s*span*.59),p(u,(e+h)*.5,center),.044,.056);
      if(closedGable&&(j===0||j===n))roof.face(kit.siding,[a,z,top],longX?[j===0?-1:1,0,0]:[0,0,j===0?-1:1],.87);
    }
    if(b.id==='sawmill'){
      const xx=b.x0+1.38,zz=b.z0+2.1;
      lathe(kit.rust,xx,e,zz,[[0,.31],[2.5,.31],[2.57,.38],[2.68,.33],[4.23,.26],[4.3,.37],[4.42,.37]],16);
      // Framed clerestory ventilator above the saw carriage.
      const u=(u0+u1)*.5;
      roof.box(kit.siding,...p(u-1.10,h-.24,center-.49),...p(u+1.10,h+.60,center+.49));
      roof.box(kit.rust,...p(u-1.25,h+.6,center-.61),...p(u+1.25,h+.69,center+.61));
      for(let j=0;j<5;j++)for(const side of [-1,1])roof.beam(kit.steel,p(u-1,h+.08+j*.09,center+side*.50),p(u+1,h+.08+j*.09,center+side*.50),.018,.025);
    }
    note(isBridge?'covered-bridge':'gable-roof');
  }
  // Piles and diagonal braces stop at the underside of the deck. Above-deck
  // rails follow only the surveyed edge segments, including the junction gaps.
  function piling(x,y,z,radius){
    const bottom=water-1.2;
    if(y<=bottom+.1)return;
    lathe(kit.siding,x,bottom,z,[[0,radius*.81],[y-bottom-.11,radius],[y-bottom,radius*.96]],7,(x+z)*.34);
    if(y>water+.12)lathe(kit.wet,x,water-.18,z,[[0,radius*1.02],[.23,radius*1.015]],7,(x+z)*.34);
  }
  for(const pad of layout.pads){
    if(pad.material==='mud')continue;
    const ps=pad.points;
    for(let j=0;j<ps.length;j++){
      const a=ps[j],b=ps[(j+1)%ps.length],len=Math.hypot(a[0]-b[0],a[2]-b[2]);
      const n=Math.max(1,Math.ceil(len/3.6)),mix=t=>a.map((v,k)=>v+(b[k]-v)*t);
      for(let k=0;k<n;k++){
        const p=mix(k/n),q=mix((k+1)/n);piling(p[0],p[1]-.11,p[2],.145);
        if(p[1]>water+1.65){beam(kit.timber,[p[0],water+.30,p[2]],[q[0],q[1]-.28,q[2]],.067,.084);}
      }
    }
  }
  for(const edge of layout.edges){
    if(edge.material!=='wood'&&edge.material!=='timber')continue;
    const {a,b}=edge,len=Math.hypot(a[0]-b[0],a[2]-b[2]),n=Math.max(1,Math.ceil(len/2.38));
    const from=(t,h)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t+h,a[2]+(b[2]-a[2])*t];
    for(let j=0;j<=n;j++){
      const p=from(j/n,0);
      beam(kit.siding,[p[0],p[1]-.13,p[2]],[p[0],p[1]+.95,p[2]],.047,.057);
      if(j%2===0&&bayouPileClear(p[0],p[2]))piling(p[0],p[1]-.11,p[2],.098);
    }
    beam(kit.timber,from(0,.91),from(1,.91),.051,.057);
    beam(kit.rope,from(0,.46),from(1,.46),.022,.022,6);
  }
  // Full-width termination for the ramp where the mud pad buries the
  // tapered tip of the metal deck. The exposed ramp retains its slope.
  beam(kit.rust,[77.31,.512,34.66],[81.54,.512,34.66],.061,.018);
  face(kit.plate,[[77.31,.506,34.66],[81.54,.506,34.66],[81.54,.506,35],[77.31,.506,35]],[0,1,0]);
  // Ribbed, open-ended galvanized drain. The foot of each arch meets the
  // layout's two trimmed sidewalls; raised haunches keep the full lane clear.
  const pipe=layout.culvert;
  const cx=pipe.x,south=pipe.z1,north=pipe.z0,rad=pipe.width*.5+.14,shoulder=pipe.floor+2.45;
  const pipeP=(z,j,delta=0)=>{const a=j*Math.PI/16;return[cx+Math.cos(a)*(rad+delta),shoulder+Math.sin(a)*(.60+delta),z];};
  for(let j=0;j<16;j++){
    const a=(j+.5)*Math.PI/16;
    roof.face(kit.tin,[pipeP(north,j),pipeP(north,j+1),pipeP(south,j+1),pipeP(south,j)],[Math.cos(a),Math.sin(a),0],.79);
  }
  for(let i=0,n=Math.ceil((south-north)/.35);i<=n;i++){
    const z=north+(south-north)*i/n,hoop=i%8===0||i===n,thick=hoop?.082:.036;
    for(let j=0;j<16;j++)roof.beam(hoop?kit.rust:kit.tin,pipeP(z,j),pipeP(z,j+1),thick,thick,5);
  }
  note('corrugated-culvert');
  function lumber(x,y,z,w,h,d){
    const rows=Math.ceil(h/.21),cols=Math.max(2,Math.ceil(d/.36));
    for(let k=0;k<rows;k++)for(let j=0;j<cols;j++){
      const lo=y+.06+k*(h-.06)/rows,zz=z-d/2+j*d/cols,dx=(r()-.5)*.11;
      box(kit.timber,x-w/2+dx,lo,zz+.025,x+w/2+dx,lo+(h-.06)/rows*.80,zz+d/cols-.012,{shade:.81+.23*r()});
      for(const sign of [-1,1]){
        const ex=x+(w/2+.004)*sign+dx;
        face(kit.cut,[[ex,lo,zz+.025],[ex,lo,zz+d/cols-.012],[ex,lo+(h-.06)/rows*.80,zz+d/cols-.012],[ex,lo+(h-.06)/rows*.80,zz+.025]],[sign,0,0],.61+.35*r(),
          [[j,k],[j+1,k],[j+1,k+1],[j,k+1]]);
      }
    }
    for(const t of [-.34,.34]){
      box(kit.steel,x+t*w-.034,y+h-.028,z-d*.51,x+t*w+.034,y+h+.011,z+d*.51);
      for(const sign of [-1,1])beam(kit.steel,[x+t*w,y+.08,z+sign*d*.507],[x+t*w,y+h,z+sign*d*.507],.029,.015);
    }
    note('banded-sawn-lumber');
  }
  for(const prop of layout.props){
    const {type,position,size}=prop;
    if(type==='lumber')lumber(...position,...size);
    else if(type==='airboat')continue;
    else cargo(({crate:'crate_wood',crates:'crate_stack',drums:'barrel',reed:'pallet'})[type]||type,position,size,type==='barrel'?'grey':'brown');
  }
  // Wire-rope log derrick on the outside of the mill's piling grid. The
  // cable falls into the slough, beyond the playable deck.
  const base=[7.2,3.5,22.0],head=[7.0,9.15,22.15],tip=[3,10.8,27.7];
  piling(base[0],3.56,base[2],.46);
  beam(kit.timber,base,head,.22,.24);beam(kit.timber,[7.2,4.63,22],tip,.16,.21);
  for(const dx of [-.15,.15])beam(kit.steel,[head[0]+dx,head[1],head[2]],[tip[0]+dx,tip[1],tip[2]],.028,.028,6);
  beam(kit.rope,tip,[tip[0],1.55,tip[2]],.026,.026,7);
  beam(kit.rust,[tip[0],1.58,tip[2]],[tip[0]+.04,1.27,tip[2]-.12],.063,.07,7);
  for(const dx of [-.38,.38])beam(kit.timber,[7.2+dx,3.46,22.47],[7.2,5.12,22],.10,.11);
  note('sawmill-log-derrick');
  // Shallow draft airboat, pressed alloy hull, slatted deck, tube frames and
  // guarded pusher fan. Local +Z points at the transom on each mooring.
  function airboat(x,z,yaw,scale=1){
    const c=Math.cos(yaw),s=Math.sin(yaw),p=(xx,yy,zz)=>[x+(xx*c+zz*s)*scale,water+yy*scale,z+(-xx*s+zz*c)*scale];
    const localBeam=(m,a,b,t)=>beam(m,p(...a),p(...b),t*scale,t*scale,7);
    const stations=[[-3.05,.12,.48],[-2.43,.84,.40],[-1.41,1.11,.39],[1.64,1.14,.42],[2.85,.94,.49]];
    for(let j=1;j<stations.length;j++){
      const [a,w,h]=stations[j-1],[b,W,H]=stations[j];
      face(kit.siding,[p(-w,h-.041,a),p(w,h-.041,a),p(W,H-.041,b),p(-W,H-.041,b)],[0,1,0]);
      for(const sign of [-1,1]){
        face(kit.paint,[p(sign*w*.70,-.17,a),p(sign*W*.70,-.17,b),p(sign*W,H,b),p(sign*w,h,a)],[sign*c,.12,-sign*s]);
        const stripe=(x,y,z)=>p(sign*x,y,z);
        face(kit.red,[stripe(w*.946,h-.10,a),stripe(W*.946,H-.10,b),stripe(W,H-.012,b),stripe(w,h-.012,a)],[sign*c,.12,-sign*s]);
        localBeam(kit.zinc,[sign*w,h,a],[sign*W,H,b],.047);
      }
    }
    face(kit.paint,[p(-.94*.70,-.17,2.85),p(.94*.70,-.17,2.85),p(.94,.49,2.85),p(-.94,.49,2.85)],[s,0,c]);
    for(const sign of [-1,1]){
      localBeam(kit.zinc,[sign*.65,.38,.1],[sign*.53,1.30,.84],.047);
      localBeam(kit.zinc,[sign*.72,.41,2.64],[sign*.53,1.57,1.47],.056);
    }
    for(const zz of [-.96,.32]){
      for(const sign of [-1,1])localBeam(kit.zinc,[sign*.48,.41,zz-.22],[sign*.48,.82,zz+.12],.046);
      face(kit.paint,[p(-.55,.80,zz-.23),p(.55,.80,zz-.23),p(.55,.80,zz+.20),p(-.55,.80,zz+.20)],[0,1,0]);
      face(kit.red,[p(-.53,.8,zz+.18),p(.53,.8,zz+.18),p(.53,1.22,zz+.29),p(-.53,1.22,zz+.29)],[s,.1,c]);
    }
    const fy=1.54,fz=1.98,radius=.98,ring=(a,zz,rad)=>[Math.cos(a)*rad,fy+Math.sin(a)*rad,zz];
    for(const f of [-.24,.24])for(let j=0;j<30;j++)localBeam(kit.zinc,ring(j*Math.PI/15,fz+f,radius),ring((j+1)*Math.PI/15,fz+f,radius),.024);
    for(let j=0;j<18;j++){
      const a=j*Math.PI/9;
      localBeam(kit.steel,ring(a,fz-.24,radius),ring(a,fz+.24,radius),.016);
      localBeam(kit.steel,ring(a,fz+.24,.16),ring(a,fz+.24,radius),.012);
    }
    localBeam(kit.steel,[0,fy,fz-.50],[0,fy,fz+.12],.15);
    for(let j=0;j<3;j++){
      const a=j*2.0944+.72;
      face(kit.timber,[p(...ring(a,fz,.09)),p(...ring(a+.32,fz,.81)),p(...ring(a+.12,fz,.92)),p(...ring(a-.23,fz,.25))],[s,0,c]);
    }
    for(const zz of [-1.71,-1.42,-1.13,-.84,-.55,-.26,.03,.32,.61,.9,1.19])
      localBeam(kit.timber,[-.77,.369,zz],[.77,.369,zz],.026);
    for(const sign of [-1,1])localBeam(kit.red,[sign*.67,1.12,1.02],[sign*.68,1.91,1.97],.046);
    localBeam(kit.brass,[0,fy,fz+.13],[0,fy,fz+.31],.125);
    note('moored-airboat');
  }
  airboat(41.8,100.2,1.52);airboat(70.9,92.2,-.05,.86);airboat(91.25,71.2,.12,.86);
  // Landing accessories come from the same catalogue as the working port.
  // Tie the flat-bottomed hulls to piles clear of the walkable mooring.
  for(const [x,z,x1,z1] of [[43.6,99.1,43.4,100],[68.9,91.7,70.0,92.1],[89.7,71.8,90.45,71.9]]){
    piling(x,-.39,z,.23);
    cargo('bollard_mooring',[x,-.39,z],[.38,.34,.38],'grey');
    beam(kit.rope,[x,-.19,z],[x1,-1.36,z1],.025,.025,7);
  }
  // A small raft of marked sawlogs is tethered alongside the mill, grounded
  // in its use as a waterside mill rather than another cargo depot.
  for(let j=0;j<6;j++){
    const xx=3.2+j*.52,zz=16.2+.25*Math.sin(j*2),h=water+.05+r()*.08;
    beam(kit.bark,[xx,h,zz],[xx+.16,h,zz+5.52+j*.08],.25,.24,12);
    beam(kit.cut,[xx,h,zz-.018],[xx,h,zz+.012],.247,.236,12);
  }
  for(const z of [17.35,20.5])beam(kit.rope,[3,water+.25,z],[6.37,water+.26,z+.07],.052,.05,7);
  dressBayouWharf(G,layout,kit,main,note);
  dressBayouFreight(G,layout,kit,main,roof,note);
  const a=main.build(root),b=roof.build(roofGroup);
  root.traverse(mesh=>{if(mesh.isMesh){mesh.name=mesh.material.name||'bayou-catalogue';if(mesh.material===kit.trim)mesh.userData.bayouKickplates=trims.length;}});
  return {roofGroup,inventory,walls:walls.length,baseboards:trims.length,staticDraws:a.staticDraws+b.staticDraws,triangles:a.triangles+b.triangles};
}

export { buildBayouArt };
