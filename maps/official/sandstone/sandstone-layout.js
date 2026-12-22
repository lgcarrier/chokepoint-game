import { buildSandstoneRim, sandstoneRims } from './sandstone-rim.js';
import { sandstoneCurtain } from './sandstone-walls.js';
import { sandstoneLandmarks } from './sandstone-props.js';
import { sandstonePalms } from '../../shared/sandstone-palms.js';
import { createSandstoneScarpTerrain } from './sandstone-scarp.js';

// Metres, +Y up, +Z south. The walk surfaces are also the boundary plan:
// adjacent edges open at matching grades, including the two levels at Mid.
function createSandstoneLayout() {
  const floors=[],walls=[],boxes=[],faces=[],portals=[],doors=[],shelters=[];
  const scarps=sandstoneRims();
  const point=([x,y,z])=>({x,y,z});
  const volume=(a,b)=>({min:point(a),max:point(b)});
  function floor(id,x0,z0,x1,z1,ya,material='sand',axis='z',yb=ya,stairs=false,underside) {
    floors.push({id,x0,z0,x1,z1,ya,yb,axis,material,stairs,underside});
  }
  floor('belvedere',8,18,28,38,3.5,'paving');
  floor('a-short-steps',28,27,38,33,3.5,'paving','x',0,true);
  floor('a-short',38,22,43,37,0,'paving');
  floor('a-long-incline',11,38,22,52,3.5,'sand','z',0);
  floor('a-long',11,52,22,72,0);
  floor('supply-yard',8,72,36,94,0);
  floor('yard-to-south',36,84,40,91,0);
  floor('yard-stair',30,63,36,72,1.05,'paving','z',0,true);
  floor('yard-walk',30,50,36,63,1.05,'paving');
  floor('yard-landing',30,44,36,50,1.05,'paving');
  floor('yard-to-mid',36,44,40,49,1.05,'paving','x',0,true);
  floor('north-fort',38,8,54,22,0,'paving');
  floor('north-gate',47,22,53,37,0,'paving','z',0,false,-.33);
  floor('north-cross-entry',54,15,65,22,0);
  floor('north-cross',61,22,71,29,0);
  floor('b-gate-turn',68,29,71,32,0);
  floor('b-gate-throat',71,27.5,74,31.5,0);
  floor('mid-cross',60,29,66,37,0,'paving','z',0,false,-.34);
  floor('bridge-west',38,37,48,44,0,'paving','z',0,false,-.40);
  floor('bridge-west-return',40,44,48,49,0,'paving','z',0,false,-.40);
  floor('bridge-span',48,37,58,49,0,'paving','z',0,false,-.40);
  floor('bridge-east',58,37,64,49,0,'paving','z',0,false,-.40);
  floor('south-alley',40,84,66,96,0);
  floor('underpass-descent',48,69,56,84,-3.5,'sand','z',0);
  // The wadi dips at the bridge footing. The surrounding approaches, west
  // stair and eastern cross still meet the same surveyed 3.5 m lower grade.
  floor('underpass-north',48,32,56,38,-3.5,'lowerSand');
  floor('underpass-north-bed',48,38,56,41,-3.5,'lowerSand','z',-4.32);
  floor('underpass-bridge-bed',48,41,56,49,-4.32,'lowerSand');
  floor('underpass-south-bed',48,49,62,53.3,-4.32,'lowerSand','z',-3.5);
  floor('underpass',48,53.3,62,69,-3.5,'lowerSand');
  floor('stair-well',42,62,48,69,-3.5,'lowerSand');
  floor('steps-up-to-mid',42,49,48,62,0,'paving','z',-3.5,true);
  floor('lower-cross',56,33,72,38,-3.5,'vaultStone','x',-2);
  floor('east-link',72,33,76,46,-2,'vaultStone');
  floor('east-link-mouth',76,41,78,46,-2,'vaultStone');
  floor('b-court',74,12,96,32,0);
  floor('b-tunnel-north',78,32,86,41,0,'paving','z',-2);
  floor('b-tunnel-court-apron',78,41,86,47,-2,'paving');
  floor('b-tunnel',78,47,86,73,-2,'vaultStone');
  floor('b-tunnel-south',78,73,86,85,-2,'vaultStone','z',0);
  floor('south-east-apron',66,85,86,92,0);

  for(const f of floors){
    f.vault=f.id==='b-tunnel'||f.id==='b-tunnel-south';
    if(f.id==='supply-yard'){
      f.outline=[...scarps[0].points,...scarps[1].points.slice(1),[f.x1,f.z0]];
      f.fan=[20.5,86.25];
    }else if(f.id==='south-alley'){
      f.outline=[[f.x0,f.z0],...scarps[2].points,[f.x1,f.z0]];
      f.fan=[54.75,88];
    }
  }
  const grade=(f,x,z)=>f.ya+(f.yb-f.ya)*(f.axis==='x'?(x-f.x0)/(f.x1-f.x0):(z-f.z0)/(f.z1-f.z0));
  const skin=(f)=>({paving:'stone',sand:'sand',lowerSand:'packed_sand_reverb',vaultStone:'stone_tunnel_reverb'})[f.material];
  function face(points,normal,material,surface,walkable=false,shade=1) {
    faces.push({points,normal,material,surface,walkable,shade});
  }
  function box(id,min,max,material,surface,walkable=false,visible=true) {
    boxes.push({id,min,max,material,surface,walkable,visible});
  }
  for(const f of floors) {
    const {id,x0,z0,x1,z1,ya,yb,material,underside}=f;
    const deep=underside??-5.5;
    if(f.outline){
      // Each surveyed polygon is star-shaped about its fan. It replaces the
      // entire rectangular physics slab, including at the eroded inlets.
      const centre=[f.fan[0],ya,f.fan[1]];
      for(let i=0;i<f.outline.length;i++){
        const [ax,az]=f.outline[i],[bx,bz]=f.outline[(i+1)%f.outline.length];
        const a=[ax,ya,az],b=[bx,ya,bz];
        face([centre,a,b],[0,1,0],material,skin(f),true);
        // Adjacent aprons already meet at y=0. Only the unmodified sides
        // need the ordinary rectangular foundation visible from outside.
        if(az===z0&&bz===z0 || ax===x1&&bx===x1 || id==='south-alley'&&ax===x0&&bx===x0)
          face([a,b,[bx,deep,bz],[ax,deep,az]],[az-bz,0,bx-ax],'cliff','stone');
      }
      continue;
    }
    if(ya===yb) {
      box(id,[x0,deep,z0],[x1,ya,z1],material,skin(f),true,false);
    }
    const ring=[[x0,z0],[x0,z1],[x1,z1],[x1,z0]];
    const top=ring.map(([x,z])=>[x,grade(f,x,z),z]);
    face(top,[0,1,0],material,ya===yb?null:skin(f),true);
    for(let i=0;i<4;i++) {
      const a=top[i],b=top[(i+1)%4],normal=[[-1,0,0],[0,0,1],[1,0,0],[0,0,-1]][i];
      face([a,b,[b[0],deep,b[2]],[a[0],deep,a[2]]],normal,underside==null?'cliff':'ashlar',ya===yb?null:'stone');
    }
    if(underside!=null) face(ring.map(([x,z])=>[x,deep,z]),[0,-1,0],'ashlar',null);
  }

  // A wall's feet can slope. Record both end heights so its plinth follows the grade.
  function wall(id,axis,x0,z0,x1,z1,y0,y1,height,depth,kind='outer') {
    const w={id,axis,x0,z0,x1,z1,y0,y1,height,depth,kind};
    walls.push(w);
    if(sandstoneCurtain(w,face))return w;
    const dx=axis==='z'?depth/2:0,dz=axis==='x'?depth/2:0;
    const a=[x0-dx,y0,z0-dz],b=[x1-dx,y1,z1-dz],c=[x1+dx,y1,z1+dz],d=[x0+dx,y0,z0+dz];
    const lift=p=>[p[0],p[1]+height,p[2]];
    const ends=[a,b,c,d],normals=axis==='x'?[[0,0,-1],[1,0,0],[0,0,1],[-1,0,0]]:[[-1,0,0],[0,0,1],[1,0,0],[0,0,-1]];
    const solid=y0===y1?null:'stone';
    if(!solid)box(id,a,[c[0],c[1]+height,c[2]],'wall','stone',false,false);
    for(let i=0;i<4;i++) {
      const p=ends[i],q=ends[(i+1)%4],n=normals[i];
      face([p,q,lift(q),lift(p)],n,kind==='jamb'?'ashlar':'wall',solid);
      const trim=(v,h)=>[v[0]+n[0]*.016,v[1]+h,v[2]+n[2]*.016];
      face([trim(p,0),trim(q,0),trim(q,.35),trim(p,.35)],n,'darkStone',null);
    }
    face(ends.map(lift),[0,1,0],'ashlar',solid);
    return w;
  }
  // The beds pinch out and change dip along the wash. Keep the back of the
  // western escarpment flush with x48 where it shares a boundary with the stairs.
  function rockBank(f,axis,side,q,lo,hi) {
    const alongX=axis==='x',length=hi-lo,rings=[];
    const stairSide=!alongX&&side<0&&f.id!=='underpass-descent';
    const at=(u,out,y)=>alongX?[u,y,q+out*side]:[q+out*side,y,u];
    const n=Math.max(1,Math.ceil(length/1.46));
    for(let i=0;i<=n;i++) {
      const u=lo+i*length/n,x=alongX?u:q,z=alongX?q:u,base=grade(f,x,z);
      const wave=Math.sin(.39*u+q*.23)*.38+Math.sin(u*1.31+side)*.19;
      const joint=Math.sin(.94*u+side*2.1), fault=Math.sin(.51*u+q*.45);
      const washHeight=2.42+.72*Math.sin(u*.24+q*.12)+wave+.30*joint;
      const stairGrade=-3.5*Math.max(0,Math.min(1,(z-49)/13));
      const crest=stairSide?Math.max(base+1.15,stairGrade+1.23+.33*joint):
        base+Math.max(1.31,washHeight);
      const foot=f.id==='underpass-descent'?.31+.12*joint:stairSide?-1.05-.32*joint:-.38-.34*joint;
      const back=stairSide?-.035:1.3+.45*wave;
      const layers=[0,.26+.12*fault,.58+.10*joint,1];
      const frontage=[0,.23+.20*joint,.51+.27*fault,1];
      const pts=layers.map((level,k)=>{
        const skew=i===0||i===n?0:.32*Math.sin(u*.77+k*1.43);
        return at(u+skew,foot+(back-foot)*frontage[k],base-.22+(crest-base+.22)*level);
      });
      const width=stairSide?.025:1.35+.42*Math.cos(u*.54);
      pts.push(at(u,back+width,crest-(stairSide?.04:.35)));
      pts.push(at(u,back+width+(stairSide?.01:2.3),stairSide?stairGrade+.04:base-.60));
      rings.push(pts);
    }
    const inward=alongX?[0,.24,-side]:[-side,.24,0];
    for(let i=1;i<=n;i++)for(let k=0;k<rings[i].length-1;k++){
      const a=rings[i-1],b=rings[i],crest=k>=3;
      const hint=crest?[inward[0]*(k===3?.40:-.40),1,inward[2]*(k===3?.40:-.40)]:inward;
      const material=crest?'sand':'cliff',tint=.84+.055*Math.sin(i*1.43+k*.67);
      if((i+k)%2){
        face([a[k],b[k],a[k+1]],hint,material,'stone',false,tint+.04);
        face([b[k],b[k+1],a[k+1]],hint,material,'stone',false,tint);
      }else{
        face([a[k],b[k],b[k+1]],hint,material,'stone',false,tint);
        face([a[k],b[k+1],a[k+1]],hint,material,'stone',false,tint-.035);
      }
    }
    // End cuts are triangulated per stratum to follow the overhanging ledges.
    for(const [ring,sign] of [[rings[0],-1],[rings[n],1]]) {
      const normal=alongX?[sign,0,0]:[0,0,sign];
      const foot=ring[0],u=alongX?foot[0]:foot[2];
      const heel=at(u,stairSide?.001:1.12,foot[1]);
      for(let k=1;k<ring.length;k++)face([heel,ring[k-1],ring[k]],normal,'cliff','stone',false,.78);
    }
  }
  // Joint-bounded blocks shed from the wall. A shoulder and a tilted split
  // face give each stone a distinct fracture; all substantial rocks use the
  // same triangle hull for rendering and gameplay collision.
  function fallenRock(x,y,z,rx,h,rz,rotation,seed) {
    const count=5+seed%3,foot=[],shoulder=[],crown=[],rot=Math.cos(rotation),sin=Math.sin(rotation);
    const surface=h>.19?'stone':null;
    const orient=(a,b,up)=>[x+a*rot-b*sin,y+up,z+a*sin+b*rot];
    const noise=(i,k)=>Math.sin(i*16.37+seed*2.99+k*3.73);
    for(let i=0;i<count;i++){
      const t=2*Math.PI*(i+.11*noise(i,1))/count;
      const a=rx*Math.cos(t)*(1+.18*noise(i,2)),b=rz*Math.sin(t)*(1+.21*noise(i,3));
      const buried=orient(a*.91,b*.96,-Math.min(.23,h*.24));
      buried[1]=Math.min(buried[1],washFloor(buried[2])-.035);
      foot.push(buried);
      shoulder.push(orient(a*(1.02+.075*noise(i,4)),b*.96,h*(.46+.17*noise(i,5))));
      crown.push(orient(a*.61-rx*.09,b*(.65+.11*noise(i,6)),h*(.84+.13*noise(i,7))+.09*h*Math.cos(t)));
    }
    const peak=orient(-.19*rx,.08*rz,h);
    for(let i=0;i<count;i++){
      const j=(i+1)%count;
      const nx=(foot[i][0]+foot[j][0])*.5-x,nz=(foot[i][2]+foot[j][2])*.5-z,inv=1/(Math.hypot(nx,nz)||1);
      const hint=[nx*inv,.24,nz*inv], shade=.86+.11*noise(i,9);
      face([foot[i],foot[j],shoulder[j],shoulder[i]],hint,'cliff',surface,false,shade);
      face([shoulder[i],shoulder[j],crown[i]],hint,'cliff',surface,false,shade+.02);
      face([shoulder[j],crown[j],crown[i]],hint,'cliff',surface,false,shade+.085);
      face([crown[i],crown[j],peak],[0,1,0],'cliff',surface,false,.95+.035*noise(i,8));
    }
  }
  const washFloor=z=>z<53.3?-4.32+.82*Math.max(0,z-49)/4.3:-3.5;
  // Interlocking cleaved outcrops on the two exposed banks, followed by
  // blocks that have rolled free of the toe. Keep the central track, the
  // stair landing at z62, and the parked car's footprint clear.
  const outcrops=[
    [48.72,51.82,.73,1.88,1.28,-.26], [49.30,52.56,.64,.66,.84,.12],
    [48.66,54.92,.71,1.20,1.05,.36], [48.87,55.60,.61,.78,1.10,-.34],
    [48.88,57.76,.88,1.37,1.17,.31], [49.28,58.56,.68,.54,.58,-.48],
    [49.22,59.90,.60,.61,.75,-.24], [49.45,50.46,.45,.42,.51,.61],
    [61.65,51.03,1.02,1.41,1.64,.28], [60.58,52.51,.92,.85,1.19,-.26],
    [59.29,53.34,.78,.68,.89,.67], [58.35,52.68,.57,.45,.66,-.47],
    [61.58,56.94,.98,1.62,1.52,-.37], [60.41,57.64,.83,.82,.85,.56],
    [59.49,57.06,.56,.47,.80,.18], [61.62,61.23,1.18,1.08,1.44,-.53],
    [60.05,61.54,.60,.47,.70,.39]
  ];
  outcrops.forEach(([x,z,rx,h,rz,r],i)=>fallenRock(x,washFloor(z),z,rx,h,rz,r,i+11));
  // Finer fragments fan into the sand in pockets between the larger falls.
  for(const [cx,cz,reach,count,sign] of [[49.18,51.65,1.62,15,1],[49.28,55.28,1.39,14,1],
    [49.23,58.55,1.41,14,1],[60.2,52.95,2.26,18,-1],[60.60,57.63,2.12,18,-1],[60.81,61.67,1.95,12,-1]]){
    for(let i=0;i<count;i++){
      const sample=(k)=>{const a=Math.sin(i*71.04+k*17.13+cz*5.53)*4317.25;return a-Math.floor(a);};
      const x=cx+sign*reach*sample(1),z=cz+(sample(2)-.5)*3.3;
      const r=.075+.255*sample(3);
      fallenRock(x,washFloor(z),z,r,.29*r+.026,r*(.68+.55*sample(4)),sample(5)*Math.PI,i+Math.floor(cz));
    }
  }
  const within=(f,x,z)=>x>=f.x0&&x<=f.x1&&z>=f.z0&&z<=f.z1;
  for(const f of floors) for(const axis of ['x','z']) for(const side of [-1,1]) {
    const acrossX=axis==='x',q=acrossX?(side<0?f.z0:f.z1):(side<0?f.x0:f.x1);
    const lo=acrossX?f.x0:f.z0,hi=acrossX?f.x1:f.z1;
    const qOut=q+side*.02;
    const neighbors=floors.filter(g=>g!==f&&(acrossX?(qOut>=g.z0&&qOut<=g.z1):(qOut>=g.x0&&qOut<=g.x1)));
    const cuts=[...new Set([lo,hi,...neighbors.flatMap(g=>acrossX?[g.x0,g.x1]:[g.z0,g.z1]).filter(v=>lo<v&&v<hi)])].sort((a,b)=>a-b);
    const coord=(s,offset=0)=>acrossX?[s,q+offset]:[q+offset,s];
    let start=null;
    for(let k=0;k<cuts.length;k++) {
      const a=cuts[k],mid=(a+cuts[k+1])/2;
      const [x,z]=coord(mid,side*.02);
      const closed=k+1<cuts.length&&!neighbors.some(g=>within(g,x,z)&&Math.abs(grade(g,x,z)-grade(f,...coord(mid)))<.12);
      if(closed&&start===null)start=a;
      if(!closed&&start!==null) {
        const u=coord(start),v=coord(a),y0=grade(f,...u),y1=grade(f,...v);
        if(scarps.some(s=>s.floor===f.id&&s.axis===axis&&s.outward[acrossX?1:0]===side)){
          start=null;continue;
        }
        const wash=['underpass-south-bed','underpass','underpass-descent'].includes(f.id);
        const stairCheek=f.id==='steps-up-to-mid'&&axis==='z'&&side===1;
        const bridgePier=f.id==='underpass-south-bed'&&axis==='x'&&side<0;
        if(stairCheek||bridgePier){start=null;continue;}
        if(wash&&(axis==='z'||f.id==='underpass'&&side>0)){
          rockBank(f,axis,side,q,start,a);start=null;continue;
        }
        let height=3.35,kind='outer';
        if(f.id==='belvedere'||f.id==='b-court')height=4.15;
        if(f.id==='belvedere'&&axis==='x'&&side===1)height=1.45;
        if(f.id.startsWith('bridge')||f.id==='yard-walk'||f.id==='yard-stair'||f.id==='a-short-steps')
          {height=1.34;kind='parapet';}
        if(f.material==='lowerSand'||f.id==='lower-cross'||f.id==='east-link'||f.id==='steps-up-to-mid')height=2.7;
        if(f.id==='lower-cross')height=2.25;
        if(f.vault){height=2.45;kind='vault';}
        const depth=kind==='parapet'?.43:.64;
        const offset=side*depth/2;
        const a0=coord(start,offset),a1=coord(a,offset);
        wall(f.id+'-'+axis+'-'+side+'-'+start,axis,...a0,...a1,y0,y1,height,depth,kind);
        start=null;
      }
    }
  }
  for(const scarp of scarps)buildSandstoneRim(scarp,scarps,walls,face);
  function portal(id,x,y,z,axis,width,depth,spring,rise,thickness,hasDoors=false) {
    portals.push({id,x,y,z,axis,width,depth,spring,rise,thickness,doors:hasDoors});
    const p=(s,h,d)=>axis==='x'?[x+s,y+h,z+d]:[x+d,y+h,z+s];
    const dir=(s,h,d)=>axis==='x'?[s,h,d]:[d,h,s];
    const radius=width/2;
    for(const sign of [-1,1]) {
      const first=sign<0?-radius-thickness:radius,lo=p(first,0,0),hi=p(first+thickness,0,0);
      wall(id+'-jamb-'+sign,axis,lo[0],lo[2],hi[0],hi[2],y,y,spring,depth,'jamb');
    }
    const blocks=13;
    for(let k=0;k<blocks;k++) {
      const a=Math.PI*k/blocks,b=Math.PI*(k+1)/blocks,m=(a+b)/2;
      const profile=(t,outer,d)=>p((radius+outer)*Math.cos(t),spring+(rise+outer)*Math.sin(t),d);
      const h=depth/2,finish=k%4===1?'wall':'ashlar';
      for(const d of [-h,h])face([profile(a,0,d),profile(b,0,d),profile(b,thickness,d),profile(a,thickness,d)],dir(0,0,Math.sign(d)),finish,'stone',false,1-(k%3)*.045);
      for(const outer of [0,thickness]) {
        const sign=outer?1:-1;
        face([profile(a,outer,-h),profile(b,outer,-h),profile(b,outer,h),profile(a,outer,h)],
          dir(sign*Math.cos(m),sign*Math.sin(m),0),finish,'stone');
      }
    }
  }
  portal('north-short',40.5,0,22,'x',4.2,.9,2.0,1.25,.50);
  portal('mid-gate-pair',50,0,30,'x',4.6,1.12,2.0,1.45,.65,true);
  portal('north-b-cross',55,0,18.55,'z',5,1.0,2.0,1.25,.62);
  portal('long-doors',16.5,0,72,'x',5.6,1.2,2.1,1.35,.68,true);
  portal('b-courtyard-gate',74,0,29.5,'z',3.65,1.02,1.94,1.3,.58);
  portal('long-upper-gate',16.5,0,52,'x',5.0,1.0,1.97,1.43,.65,true);
  portal('tunnel-exit',82,-2,47,'x',6.35,1.0,1.9,1.55,.77);
  portal('tunnel-court-arch',82,0,32,'x',6.35,1.0,1.9,1.55,.77);
  portal('tunnel-south-arch',82,0,85,'x',6.35,1.0,1.9,1.55,.77);
  // Wall returns beside the Long doors funnel the lane through the gate.
  wall('long-door-left','x',11,72,13.02,72,0,0,3.25,1.05,'screen');
  wall('long-door-right','x',19.98,72,22,72,0,0,3.25,1.05,'screen');
  wall('long-upper-left','x',11,52,13.35,52,0,0,3.0,.9,'screen');
  wall('long-upper-right','x',19.65,52,22,52,0,0,3.0,.9,'screen');
  wall('north-court-screen','x',44.6,16.7,50.9,16.7,0,0,3.2,.76,'screen');
  wall('south-court-screen','x',48.2,86.1,55.8,86.1,0,0,2.95,.72,'screen');
  for(const [id,x,z,w,h] of [['mid',50,30,4.6,2.98],['long',16.5,72,5.6,3.08],['upper-long',16.5,52,5.0,2.92]]) {
    // Park the two leaves against opposite reveals. The central opening stays
    // passable for both teams, with cover on the inside face of each door.
    for(const s of [-1,1]) {
      const cx=x+s*(w/2-.28),cz=z+s*.74;
      const d={id:id+'-leaf-'+s,min:[cx-.14,0,cz-1.12],max:[cx+.14,h,cz+1.12]};
      doors.push(d);box(d.id,d.min,d.max,'wood','wood');
    }
  }
  // A continuous barrel vault follows the tunnel grade. The apertures at its
  // north, south and west endpoints are open in the physical shell too.
  for(const f of floors.filter(f=>f.vault)) {
    const spring=2.4,rise=1.64,radius=4,thickness=.40,segments=14;
    const v=(t,z,outer)=>[82+(radius+outer)*Math.cos(t),grade(f,82,z)+spring+(rise+outer)*Math.sin(t),z];
    for(let i=0;i<segments;i++) {
      const a=i*Math.PI/segments,b=(i+1)*Math.PI/segments,m=(a+b)/2;
      for(const outer of [0,thickness]) {
        const sign=outer?1:-1;
        face([v(a,f.z0,outer),v(b,f.z0,outer),v(b,f.z1,outer),v(a,f.z1,outer)],
          [sign*Math.cos(m),sign*Math.sin(m),0],outer?'wall':'ashlar','stone',false,i%2?.94:1);
      }
      for(const z of [47,85])if(z===f.z0||z===f.z1)
        face([v(a,z,0),v(b,z,0),v(b,z,thickness),v(a,z,thickness)],[0,0,z===47?-1:1],'ashlar','stone');
    }
    shelters.push({min:[78,Math.min(f.ya,f.yb),f.z0],max:[86,Math.max(f.ya,f.yb)+spring+rise,f.z1]});
  }
  // Masonry bridge over the excavated wadi. The radial stone arch actually
  // carries the deck: its curved underside continues to the other portal.
  // The jutting voussoirs, keyed crown and spandrels make a solid facade,
  // visible from the open wash at the southern foot of the stairs.
  const bridge={cx:52,r:3.61,spring:-2.89,rise:2.36,north:37.42,south:49.24,segments:19};
  const bp=(t,z,outer=0,ceiling=Infinity)=>[bridge.cx+(bridge.r+outer)*Math.cos(t),
    Math.min(ceiling,bridge.spring+(bridge.rise+outer)*Math.sin(t)),z];
  const footing=-4.43;
  const stoneBox=(id,x0,y0,z0,x1,y1,z1,m='ashlar')=>box(id,[x0,y0,z0],[x1,y1,z1],m,'stone');
  for(const side of [-1,1]){
    const jamb=bridge.cx+side*bridge.r,out=jamb+side*.67;
    stoneBox('bridge-spring-pier-'+side,Math.min(jamb,out),footing,bridge.north,Math.max(jamb,out),bridge.spring,bridge.south);
    for(const [z,dir] of [[bridge.north,-1],[bridge.south,1]]){
      const cz=z+dir*.16,thickness=.44;
      wall('bridge-rusticated-pier-'+side+'-'+dir,'x',Math.min(jamb,out),cz,Math.max(jamb,out),cz,
        footing,footing,bridge.spring-footing,thickness,'jamb');
      for(const offset of [.21,.60,1.01,1.41])
        stoneBox('bridge-impost-'+side+'-'+dir+'-'+offset,Math.min(jamb,out)-.055,footing+offset,cz-.245,
          Math.max(jamb,out)+.055,footing+offset+.14,cz+.245,'paleStone');
    }
  }
  for(let i=0;i<bridge.segments;i++){
    const a=Math.PI*i/bridge.segments,b=Math.PI*(i+1)/bridge.segments,m=(a+b)*.5;
    const inward=[-Math.cos(m),-Math.sin(m),0],facing=[Math.cos(m),Math.sin(m),0];
    const key=i===(bridge.segments-1)/2;
    // Longitudinal bays change stone shade under the arch, exposing the
    // thickness of the two dressed faces and the depth of the barrel.
    for(let bay=0;bay<5;bay++){
      const z0=bridge.north+(bridge.south-bridge.north)*bay/5,z1=z0+(bridge.south-bridge.north)/5;
      face([bp(a,z0),bp(b,z0),bp(b,z1),bp(a,z1)],inward,'ashlar','stone',false,.73+.045*((i+bay)%4));
    }
    for(const [z,dir] of [[bridge.north,-1],[bridge.south,1]]){
      const band=key?.73:.47+.06*Math.sin(i*2.7)**2;
      // The north face crosses the walk from the gate onto the bridge. Its
      // keystone sits beneath the paving; the south face has room to project.
      const ceiling=dir<0?-.065:Infinity;
      const front=z+dir*(key?.36:.24+(i%3)*.021);
      const back=z-dir*.05,n=[0,0,dir];
      const aa=bp(a,front,-.029),bb=bp(b,front,-.029);
      const A=bp(a,front,band,ceiling),B=bp(b,front,band,ceiling);
      face([aa,bb,B,A],n,key?'paleStone':i%5===1?'insetStone':'paleStone','stone',false,.79+.12*((i+1)%4)/3);
      face([aa,bb,bp(b,back),bp(a,back)],inward,'ashlar','stone',false,.72);
      face([A,B,bp(b,back,band,ceiling),bp(a,back,band,ceiling)],facing,'ashlar','stone');
      for(const [t,P,Q,sgn] of [[a,aa,A,-1],[b,bb,B,1]]){
        face([P,Q,bp(t,back,band,ceiling),bp(t,back)],[-sgn*Math.sin(t),sgn*Math.cos(t),0],'ashlar','stone',false,.64);
      }
      // Backing stones are visible up to the parapet course. Leave the
      // centre stone proud against the parapet, above the flat deck nosing.
      const p=bp(a,z),q=bp(b,z);
      const backingTop=Math.min(-.025,ceiling);
      face([p,q,[q[0],backingTop,z],[p[0],backingTop,z]],n,'ashlar','stone',false,.87);
    }
  }
  for(const [z,dir] of [[bridge.north,-1],[bridge.south,1]]){
    for(const [lo,hi] of [[47.94,bridge.cx-bridge.r],[bridge.cx+bridge.r,56.45]]){
      stoneBox('bridge-haunch-'+dir+'-'+lo,lo,bridge.spring,z-.12,hi,-.026,z+.12);
    }
  }
  // The east wing is a true solid abutment, closing the exposed side beneath
  // the previously floating deck. Its battered buttresses project into the
  // edge of the wash without narrowing the full-height route below the arch.
  stoneBox('east-bridge-abutment',56.24,footing,38.12,63.99,-.018,49.25);
  stoneBox('east-bridge-abutment-plinth',56.23,-4.28,49.21,64,-3.93,49.35,'darkStone');
  for(const x of [56.52,59.97,63.26]){
    const base=[[x-.49,footing,48.99],[x+.49,footing,48.99],
      [x+.49,footing,50.07],[x-.49,footing,50.07]];
    const head=[[x-.34,-.24,48.99],[x+.34,-.24,48.99],
      [x+.34,-.24,49.67],[x-.34,-.24,49.67]];
    const normals=[[0,0,-1],[1,0,0],[0,.10,1],[-1,0,0]];
    for(let i=0;i<4;i++)face([base[i],base[(i+1)%4],head[(i+1)%4],head[i]],normals[i],'ashlar','stone',false,.79);
    face(head,[0,1,0],'paleStone','stone');
  }
  // A level string course ties both wings across the crown. Individual cap
  // stones cast a narrow shadow above the outer arch blocks.
  for(let i=0;i<16;i++){
    const x=47.92+i*1.005;
    stoneBox('bridge-south-string-'+i,x,-.015,49.24,x+.98,.17,49.57,'paleStone');
  }
  for(const x of [48.20,52,55.82,59.97,63.25]){
    stoneBox('bridge-parapet-pier-'+x,x-.31,.02,49.0,x+.31,1.56,49.55);
    stoneBox('bridge-parapet-cap-'+x,x-.38,1.56,48.96,x+.38,1.75,49.61,'paleStone');
  }
  portals.push({id:'lower-bridge-arch',x:bridge.cx,y:footing,z:bridge.south,axis:'x',
    width:bridge.r*2,depth:.63,spring:bridge.spring-footing,rise:bridge.rise,thickness:.53,doors:false});
  shelters.push({min:[48.4,footing,bridge.north],max:[55.6,-.40,bridge.south]},
    {min:[60,-3.5,33],max:[66,-.34,37]});
  const props=sandstoneLandmarks(),crates=[];
  const palms=sandstonePalms();
  for(const {id,trunk} of palms){
    if(trunk)box(id,trunk.min,trunk.max,null,'wood',false,false);
  }
  for(const {id,kind,position:[x,y,z],size:[w,h,d],collide} of props) {
    if(collide===false)continue;
    const lo=[x-w/2,y,z-d/2],hi=[x+w/2,y+h,z+d/2];
    const wood=['crate','crate-stack','tarp-load','post'].includes(kind);
    if(kind==='crate'){
      const plank=.095;
      for(const axis of [0,1,2])for(const end of [0,1]){
        const a=lo.slice(),b=hi.slice();
        if(end)a[axis]=hi[axis]-plank;else b[axis]=lo[axis]+plank;
        box(id+'-board-'+axis+'-'+end,a,b,null,'wood',false,false);
      }
    } else {
      const surface=wood||kind==='pallet-stack'?'wood':kind==='sandbags'?'sand':
        ['dome','tower','stone-block'].includes(kind)?'stone':'metal';
      box(id,lo,hi,null,surface,false,false);
    }
    if(wood&&kind!=='post')crates.push(volume(lo,hi));
  }
  const anchors={spawn_spec_ops_north:[47,0,13],spawn_mercs_south:[54,0,91],
    site_a_belvedere:[20.5,3.5,28.8],site_b_courtyard:[88.8,0,20.25],
    a_ramp_short:[39.5,0,30.2],a_long_approach:[16.5,0,58],south_west_compound:[26,0,80],
    mid_bridge_doors:[50.5,0,41.4],mid_underpass:[51.8,-3.5,56.5],
    ct_b_connector:[65,0,25.5],b_tunnel_cutaway:[82,-2,54]};
  const chokes={a_long_choke:[16.5,.35,50.6],mid_bridge_doors:anchors.mid_bridge_doors,b_tunnel_exit:[82,-2,47]};
  const connections=[];
  function link(from,to,...via){connections.push({from,to,via});}
  link('spawn_spec_ops_north','a_ramp_short',[41.5,0,17.5],[40.5,0,22]);
  link('spawn_spec_ops_north','mid_bridge_doors',[52.1,0,17.4],[50,0,24],[50,0,30]);
  link('spawn_spec_ops_north','ct_b_connector',[52.1,0,17.4],[56,0,18.55],[63,0,20]);
  link('a_ramp_short','site_a_belvedere',[37.8,.07,30],[28,3.5,30]);
  link('a_ramp_short','mid_bridge_doors',[40.5,0,38],[45,0,41.4]);
  link('a_long_approach','site_a_belvedere',[16.5,0,52],[16.5,3.5,38]);
  link('south_west_compound','a_long_approach',[17.0,0,77],[16.5,0,72]);
  link('south_west_compound','mid_bridge_doors',[33,0,72],[33,1.05,62],[33,1.05,46.8],[40,0,46.8]);
  link('spawn_mercs_south','south_west_compound',[41.5,0,87.5],[35,0,87.5]);
  link('spawn_mercs_south','mid_underpass',[57,0,87.4],[54.5,0,84],[52,-3.5,68.6]);
  link('spawn_mercs_south','b_tunnel_cutaway',[65,0,88.5],[82,0,88.5],[82,0,85],[82,-2,72.8]);
  link('mid_underpass','mid_bridge_doors',[50,-3.5,65],[45,-3.5,65],[45,0,49],[45,0,46.5]);
  link('mid_underpass','b_tunnel_cutaway',[52,-3.5,35.5],[56,-3.5,35.5],[74,-2,35.5],[74,-2,43.5],[81.5,-2,43.5]);
  link('mid_bridge_doors','ct_b_connector',[62,0,43],[62.6,0,36],[62.6,0,28.5]);
  link('ct_b_connector','site_b_courtyard',[69.8,0,27.7],[71,0,29.5],[74,0,29.5]);
  link('b_tunnel_cutaway','site_b_courtyard',[82,-2,41],[82,0,32]);
  const spawns={OPS:[[42.6,0,14.2],[44.5,0,12],[47,0,13],[49.2,0,12],[53,0,18.1]],
    MRC:[[46.7,0,91],[50.5,0,89.5],[54,0,91],[57.1,0,89.7],[62.8,0,88.8]]};
  const sites={A:volume([12,3.40,22],[24,5.7,34]),B:volume([78,-.1,16],[92,2.2,28])};
  const buyZones={OPS:[volume([38,-.1,8],[54,2.4,22])],MRC:[volume([40,-.1,84],[66,2.4,96])]};
  const zones=[
    ['spawn_spec_ops_north','North Fortified Courtyard',38,8,54,22],['spawn_mercs_south','South Desert Alley',40,84,66,96],
    ['site_a_belvedere','Ruined Dome Belvedere',8,18,28,38],['site_b_courtyard','Arched Courtyard',74,12,96,32],
    ['a_ramp_short','Short Catwalk',28,22,43,37],['a_long_approach','West Long',11,38,22,72],
    ['south_west_compound','Southwest Supply Yard',8,72,36,94],['mid_bridge_doors','Mid Stone Bridge',38,37,64,49],
    ['mid_underpass','Lower Mid Underpass',48,32,56,69],['ct_b_connector','North Cross',54,15,74,29],
    ['b_tunnel_cutaway','East Vaulted Tunnel',78,32,86,85]
  ].map(([id,name,x0,z0,x1,z1])=>({id,name,min:[x0,z0],max:[x1,z1],anchor:anchors[id]}));
  const ramps=floors.filter(f=>f.ya!==f.yb).map(f=>({...f,min:[f.x0,Math.min(f.ya,f.yb),f.z0],max:[f.x1,Math.max(f.ya,f.yb),f.z1]}));
  const scarpTerrain=createSandstoneScarpTerrain({scarps,props});
  return {floors,ramps,walls,faces,boxes,portals,doors,shelters,props,palms,crates,anchors,chokes,connections,spawns,sites,buyZones,zones,scarps,scarpTerrain};
}

function addSandstoneCollision(physics,layout) {
  const batches=new Map(),exterior=new Map();
  function triangle(surface,a,b,c,dest=batches) {
    if(!dest.has(surface))dest.set(surface,[]);
    dest.get(surface).push(...a,...b,...c);
  }
  for(const {id,min,max,surface,walkable} of layout.boxes) {
    physics.addBox(min,max,{surface,tag:id});
    // Down-facing caps prevent isolated navigation islands on tall cover while
    // retaining its native side obstacles, projectile hits and physical tops.
    if(!walkable) {
      const [x,y,z]=max,h=y+.035,[u,,v]=min;
      triangle(surface,[u,h,v],[x,h,v],[x,h,z]);triangle(surface,[u,h,v],[x,h,z],[u,h,z]);
    }
  }
  function polygon(points,normal,surface,capTop,dest){
    for(let i=1;i+1<points.length;i++) {
      const a=points[0],b=points[i],c=points[i+1];
      const [ux,uy,uz]=b.map((v,j)=>v-a[j]),[vx,vy,vz]=c.map((v,j)=>v-a[j]);
      const n=[uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx];
      const reverse=n.reduce((sum,v,j)=>sum+v*normal[j],0)<0;
      const p=reverse?c:b,q=reverse?b:c;
      triangle(surface,a,p,q,dest);
      if(capTop&&normal[1]>.15) {
        const cap=v=>[v[0],v[1]+.036,v[2]];triangle(surface,cap(a),cap(q),cap(p));
      }
    }
  }
  for(const {points,normal,surface,walkable} of layout.faces){
    if(surface)polygon(points,normal,surface,!walkable,batches);
  }
  // Projectiles and debris hit the same shelves, fissures and fallen blocks
  // that players see. The rock below the guardrail is outside the bot routes.
  layout.scarpTerrain.draw({sand:'sand',cliff:'stone'},{
    face:(surface,points,normal)=>polygon(points,normal,surface,false,exterior)
  });
  for(const batch of [batches,exterior])for(const [surface,vertices] of batch){
    const indices=Uint32Array.from({length:vertices.length/3},(_,i)=>i);
    physics.addTriangles(Float32Array.from(vertices),indices,surface,{noNav:batch===exterior});
  }
  physics.build();
  return {crates:layout.crates};
}

export { addSandstoneCollision, createSandstoneLayout };
