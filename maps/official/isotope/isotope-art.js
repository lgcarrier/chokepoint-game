import { createIsotopeMaterials } from './isotope-materials.js';
import { isotopeInstruments } from './isotope-finishes.js';
import { createChasmMesher } from '../../shared/chasm-art.js';
import { isotopeStation } from './isotope-station.js';

// Static surfaces, catalogue props and the entire kickplate share material
// batches. The three render groups allow a roof-off architectural overview.
function buildIsotopeArt(G,layout,root,rainCover) {
  const T=G.THREE,kit=createIsotopeMaterials(G,rainCover);
  isotopeInstruments(T,kit);
  const main=createChasmMesher(T,kit), upper=createChasmMesher(T,kit), roof=createChasmMesher(T,kit);
  const roofGroup=new T.Group(),sectionGroup=new T.Group();
  roofGroup.name='isotope-removable-roofs';sectionGroup.name='isotope-reactor-section';
  root.add(roofGroup,sectionGroup);
  let trimRuns=0,trimmedWalls=0;
  const wallBrushes=layout.boxes.filter(b=>b.kind==='wall'&&b.render!==false);
  const catalogue={};
  const note=key=>{catalogue[key]=(catalogue[key]||0)+1;};
  function sectionWall(b) {
    return (b.kind==='wall'||b.kind==='other') && b.max[1]>=0 &&
      b.max[2]>=53.6 && b.min[2]<=54.4 && b.min[0]>=31 && b.max[0]<=64;
  }
  function material(name){
    if(!kit[name])throw new Error('Unknown Isotope surface '+name);
    return kit[name];
  }
  function kickplate(b) {
    const [x,y,z]=b.min,[ex,ey,ez]=b.max;
    function run(axis,side,start,end,y0,y1) {
      if(end-start<.001)return;
      const alongX=axis==='x',plane=alongX?(side<0?z:ez):(side<0?x:ex);
      const p=(s,h,offset)=>alongX?[s,h,plane+side*offset]:[plane+side*offset,h,s];
      const normal=alongX?[0,0,side]:[side,0,0];
      const lo=Math.max(y,y0),hi=Math.max(y,y1);
      const top=b.id.startsWith('core-west')&&y1>y0?.35:ey;
      const a=Math.min(top,lo+.35),c=Math.min(top,hi+.35);
      if(lo>=a && hi>=c)return;
      main.face(kit.kickplate,[p(start,lo,.024),p(end,hi,.024),p(end,c,.024),p(start,a,.024)],normal);
      main.face(kit.kickplate,[p(start,a,.024),p(end,c,.024),p(end,c,0),p(start,a,0)],[0,1,0],1.10);
      trimRuns++;
    }
    for(const sign of [-1,1]){
      run('x',sign,x,ex,y,y);
      // Ramp-side trim follows the descending grade, starting at 53 m.
      if(b.id.startsWith('hall-west')&&sign<0)run('z',sign,53,ez,y,y);
      else run('z',sign,z,ez,y,y);
    }
    for(const r of b.trimRuns||[])if(Math.abs(r.y0-y)>.001||Math.abs(r.y1-y)>.001){
      run(r.axis,r.side,r.start,r.end,r.y0,r.y1);
    }
    trimmedWalls++;
  }
  for(const b of layout.boxes) {
    if(b.render===false)continue;
    const [x,y,z]=b.min,[ex,ey,ez]=b.max;
    const mat=material(b.material);
    const isGarage=b.id.includes('garage')&&b.kind==='roof';
    const removableRoof=(b.kind==='roof'&&!isGarage)||b.id.startsWith('skylight-');
    const drawing=removableRoof?roof:sectionWall(b)?upper:main;
    const isASlab=b.kind==='floor' && Math.abs(ey)<.02 && x>=31.95&&ex<=62.05 && z>=25.95&&ez<=54.05;
    const top=b.kind==='floor'&&b.material==='concrete'?kit.paving:
      b.kind==='floor'&&b.material==='metal'?kit.deck:isGarage?kit.roof:mat;
    if(isASlab){
      // The removable southeast quadrant exposes the turbine below the
      // reactor. The fixed portion still supports the entire reactor foot.
      for(const [l,r,threshold] of [[x,Math.min(ex,44.2),43.1],[Math.max(x,44.2),Math.min(50.1,ex),41.8],
        [Math.max(x,50.1),ex,36.8]]) {
        if(r<=l)continue;
        if(z<threshold)main.box(mat,l,y,z,r,ey,Math.min(ez,threshold),{top});
        if(ez>threshold)upper.box(mat,l,y,Math.max(z,threshold),r,ey,ez,{top});
      }
    } else if(/^hall-east/.test(b.id)&&b.max[2]>43.2){
      if(z<43.2)main.box(mat,x,y,z,ex,ey,43.2,{top});
      upper.box(mat,x,y,Math.max(43.2,z),ex,ey,ez,{top});
    } else if(b.id==='vent-offset-baffle'){
      drawing.box(kit.darkSteel,x,y,z,ex,ey,ez,{top:kit.grate});
      for(let xx=x+.24;xx<ex;xx+=.52)drawing.box(kit.metal,xx-.027,y-.06,z,xx+.027,y,ez);
    } else drawing.box(mat,x,y,z,ex,ey,ez,{top});
    if(b.kind==='wall') {
      kickplate(b);
      const length=Math.max(ex-x,ez-z);
      if(b.id.startsWith('edge-'))
        main.box(kit.darkConcrete,x,-1.32,z,ex,y-.01,ez);
      if(ey-y>2.5 && length>1 && Math.min(ex-x,ez-z)<1.2) {
        // A narrow cap throws a contact shadow along the cast concrete.
        drawing.box(mat,x-.037,ey-.115,z-.037,ex+.037,ey+.027,ez+.037,{shade:.94});
      }
    }
  }
  for(const r of layout.ramps) {
    const mat=material(r.material);
    for(const f of r.polys)main.face(mat,f.points,f.normal);
    if(!r.stairs)continue;
    const rise=r.yb-r.ya,steps=Math.ceil(Math.abs(rise)/.18),alongX=r.axis==='x';
    const [x,,z]=r.min,[ex,,ez]=r.max;
    for(let i=0;i<steps;i++) {
      const low=i/steps,high=(i+1)/steps;
      const y=r.ya+rise*(rise>0?high:low)+.008;
      const a=alongX?x+(ex-x)*low:x,b=alongX?x+(ex-x)*high:ex;
      const c=alongX?z:z+(ez-z)*low,d=alongX?ez:z+(ez-z)*high;
      main.box(mat,a,y-Math.abs(rise/steps)-.015,c,b,y,d);
      const f=rise>0?0:1,lip=.036;
      if(alongX){const at=a+(b-a)*f;main.box(kit.yellow,at-lip*.5,y-.01,c,at+lip*.5,y+.002,d);}
      else{const at=c+(d-c)*f;main.box(kit.yellow,a,y-.01,at-lip*.5,b,y+.002,at+lip*.5);}
    }
  }
  function rail(a,b) {
    const lift=(p,h)=>[p[0],p[1]+h,p[2]];
    const distance=Math.hypot(b[0]-a[0],b[2]-a[2]);
    const count=Math.max(1,Math.ceil(distance/2.1));
    for(const [m,h,r] of [[kit.yellow,1.02,.038],[kit.zinc,.55,.023]])
      main.beam(m,lift(a,h),lift(b,h),r,r,6);
    for(let j=0;j<=count;j++){
      const p=a.map((v,k)=>v+(b[k]-v)*j/count);
      main.beam(kit.darkSteel,p,lift(p,1.02),.03);
      main.box(kit.zinc,p[0]-.075,p[1],p[2]-.075,p[0]+.075,p[1]+.035,p[2]+.075);
    }
  }
  for(const {a,b} of layout.rails||[])rail(a,b);

  function plate(glyph,x,y,z,w,yaw=0) {
    const [u0,v0,u1,v1]=kit.signs[glyph],h=w*.3125;
    const c=Math.cos(yaw),s=Math.sin(yaw);
    const p=(u,v)=>[x+c*u,y+v,z-s*u];
    main.face(kit.sign,[p(-w/2,-h/2),p(w/2,-h/2),p(w/2,h/2),p(-w/2,h/2)],[s,0,c],1,
      [[u0,v0],[u1,v0],[u1,v1],[u0,v1]]);
  }
  const templates=new Map();
  function template(id,color) {
    const key=id+'/'+color;
    if(!templates.has(key)) {
      const mesh=G.props.build(id,{seed:408,color,wear:.56,doors:0});
      if(!mesh)throw new Error('Missing Isotope catalogue model '+id);
      const bounds=new T.Box3().setFromObject(mesh);
      templates.set(key,{mesh,base:bounds.min.y,center:bounds.getCenter(new T.Vector3()),span:bounds.getSize(new T.Vector3())});
    }
    return templates.get(key);
  }
  function cargo(id,position,size,color) {
    const {mesh,base,center,span}=template(id,color);
    const [x,y,z]=position, [w,h,d]=size,rotate=id==='container20'&&d>w;
    const sx=(rotate?d:w)/span.x, sy=h/span.y, sz=(rotate?w:d)/span.z;
    mesh.rotation.y=rotate?Math.PI/2:0;mesh.scale.set(sx,sy,sz);
    mesh.position.set(x-(rotate?center.z*sz:center.x*sx),y-base*sy,z-(rotate?-center.x*sx:center.z*sz));
    main.model(mesh);note(id);
  }
  function boltRing(x,y,z,r,n,size) {
    for(let j=0;j<n;j++){
      const a=j*2*Math.PI/n;
      main.lathe(kit.darkSteel,x+r*Math.cos(a),y,z+r*Math.sin(a),[[0,size],[size*.70,size]],6);
    }
  }
  function vessel(p,number) {
    const [x,y,z]=p.position,[w,h,d]=p.size, r=Math.min(w,d)*.5;
    const isSilo=p.type==='silo',body=isSilo?kit.tealSteel:kit.metal;
    main.lathe(kit.darkSteel,x,y,z,[[0,r],[.16,r],[.22,r*.93]],32);
    const shape=isSilo?[[.02,.84],[.055,.94],[.12,.97],[.87,.97],[.91,.95],[.96,.82],[.988,.52],[1,.22]]:
      [[.04,.79],[.12,.79],[.16,.96],[.19,.99],[.55,.99],[.59,.97],[.61,1],[.65,1],
        [.67,.96],[.73,.89],[.79,.74],[.83,.54],[.85,.34],[.88,.29],[.92,.29],[.93,.18],[.986,.18]];
    main.lathe(body,x,y,z,shape.map(([height,rad])=>[height*h,rad*r]),40);
    for(const level of (isSilo?[.12,.35,.6,.865]:[.16,.21,.555,.61,.647])){
      const rad=r*(isSilo?.985:level===.16?.968:level<.60?.997:1.012);
      main.lathe(kit.zinc,x,y+level*h,z,[[0,rad-.027],[.015,rad],[.066,rad],[.082,rad-.027]],40);
    }
    main.lathe(kit.darkSteel,x,y+h*.985,z,[[0,r*.21],[.085,r*.21],[.105,r*.16]],24);
    if(isSilo){
      const yaw=2.68;
      plate(String(number).padStart(2,'0'),x+Math.sin(yaw)*r*.977,y+h*.6-.45,z+Math.cos(yaw)*r*.977,
        Math.min(1.24,r*.65),yaw);
      const ladderX=x-r*.72,ladderZ=z+r*.72;
      for(const dx of [-.24,.24])main.beam(kit.zinc,[ladderX+dx,y+.28,ladderZ+dx],[ladderX+dx,y+h*.93,ladderZ+dx],.023,.023,6);
      for(let yy=.5;yy<h*.92;yy+=.35)
        main.beam(kit.zinc,[ladderX-.24,y+yy,ladderZ-.24],[ladderX+.24,y+yy,ladderZ+.24],.019,.019,6);
    }else{
      boltRing(x,y+.657*h,z,r*.98,36,.086);
      for(let j=0;j<16;j++){
        const a=j*Math.PI/8,dx=Math.cos(a),dz=Math.sin(a);
        main.beam(kit.darkSteel,[x+dx*r*.985,y+h*.22,z+dz*r*.985],
          [x+dx*r*.985,y+h*.55,z+dz*r*.985],.027);
        main.beam(kit.zinc,[x+dx*r*.90,y+h*.727,z+dz*r*.90],
          [x+dx*r*.35,y+h*.85,z+dz*r*.35],.021);
      }
      main.lathe(kit.zinc,x,y+h*.92,z,[[0,r*.32],[.09,r*.32],[.12,r*.18]],30);
      boltRing(x,y+h*.92+.09,z,r*.27,12,.058);
      for(const sign of [-1,1]) {
        const px=x+sign*r*.73;
        main.beam(kit.darkSteel,[px,y+.17,z+r*.50],[px,y+h*.29,z+r*.50],.21,.21,12);
        main.beam(kit.zinc,[px,y+h*.29,z+r*.50],[px,y+h*.29,z+r*.68],.21,.21,12);
        main.beam(kit.rust,[px,y+h*.29,z+r*.65],[px,y+h*.29,z+r*.70],.27,.27,14);
      }
    }
    note(p.type);
  }
  function turbine(p){
    const [x,y,z]=p.position,[w,h,d]=p.size;
    main.box(kit.darkConcrete,x-w/2,y,z-d/2,x+w/2,y+h*.12,z+d/2);
    for(const side of [-1,1]){
      const xx=x+side*w*.236,cy=y+h*.52,rad=Math.min(w*.226,h*.44);
      const axle=(m,a,b,r)=>main.beam(m,[xx,cy,z+a*d],[xx,cy,z+b*d],r,r,28);
      main.box(kit.tealSteel,xx-rad*.72,y+.09*h,z-d*.4,xx+rad*.72,cy,z+d*.4);
      axle(kit.tealSteel,-.45,.46,rad*.9);
      for(const f of [-.43,-.24,.2,.42])axle(kit.zinc,f,f+.048,rad);
      axle(kit.darkSteel,.46,.48,rad*.83);
      for(let j=0;j<11;j++){
        const a=j*Math.PI*2/11,by=cy+Math.sin(a)*rad*.74,bx=xx+Math.cos(a)*rad*.74;
        main.beam(kit.zinc,[xx,cy,z+d*.484],[bx,by,z+d*.484],.018);
      }
      axle(kit.metal,.48,.495,rad*.2);
      for(let j=0;j<9;j++){
        const theta=(j+.5)*Math.PI/9,dx=Math.cos(theta)*rad,dy=Math.sin(theta)*rad;
        main.beam(kit.darkSteel,[xx+dx*.89,cy+dy*.89,z-d*.37],[xx+dx*.89,cy+dy*.89,z+d*.39],.041);
      }
      main.beam(kit.zinc,[xx,cy+rad*.93,z-d*.12],[xx,cy+rad*1.28,z-d*.12],.21,.21,14);
      main.beam(kit.darkSteel,[xx,cy+rad*1.25,z-d*.12],[xx,cy+rad*1.32,z-d*.12],.29,.29,16);
    }
    note(p.type);
  }
  let siloIndex=0,containerIndex=0;
  for(const p of layout.props) {
    const [x,y,z]=p.position,[w,h,d]=p.size;
    switch(p.type){
      case 'port': {
        const {mesh}=template(p.model,p.color);
        mesh.position.fromArray(p.position);mesh.rotation.y=p.yaw;mesh.scale.set(1,1,1);
        main.model(mesh);note(p.model);
        break;
      }
      case 'reactor':vessel(p,0);break;
      case 'silo':vessel(p,++siloIndex);break;
      case 'turbine':turbine(p);break;
      case 'crate':case 'hazardCrate':
        cargo('crate_wood',p.position,p.size,p.type==='hazardCrate'?'yellow':'brown');
        if(p.type==='hazardCrate')main.box(kit.hazard,x-w*.5-.008,y+h*.69,z-d*.5-.008,x+w*.5+.008,y+h*.85,z+d*.5+.008);
        break;
      case 'container':cargo('container20',p.position,p.size,['teal','orange','grey'][containerIndex++%3]);break;
      case 'console':
        main.box(kit.tealSteel,x-w*.5,y,z-d*.5,x+w*.5,y+h,z+d*.5);
        for(let i=0;i<4;i++){
          const left=x-w*.46+i*w*.235;
          main.box(kit.darkSteel,left,y+h*.43,z+d*.5,left+w*.195,y+h*.85,z+d*.5+.028);
          main.box(i===1?kit.yellow:kit.ink,left+.04,y+h*.69,z+d*.5+.029,left+w*.135,y+h*.76,z+d*.5+.036);
        }
        note(p.type);break;
      default:throw new Error('Unknown Isotope prop '+p.type);
    }
  }
  // Explicit backing faces keep the bilingual wayfinding clear of windows,
  // cabinet banks, shutter tracks and projecting braces on the same walls.
  plate('H',45.68,2.16,54.247,2.31);
  plate('S',56.62,2.03,54.247,1.89);
  plate('S',76.62,-2.76,30.253,2.42);
  plate('R',18.15,2.61,61.758,2.79,Math.PI);
  plate('I',37.02,2.04,15.752,3.76,Math.PI);
  plate('G',86.92,2.13,25.744,2.75,Math.PI);
  isotopeProcessLines(layout,main,roof,kit);
  isotopeMachineryDetails(layout,main,kit);
  isotopeStation(layout,main,upper,roof,kit);
  isotopeShoreline(layout,main,kit);
  const a=main.build(root),b=upper.build(sectionGroup),c=roof.build(roofGroup);
  let trimDraws=0;
  for(const group of [root,sectionGroup,roofGroup])for(const child of group.children)if(child.isMesh){
    child.name='isotope-'+(child.material.name||'finish');
    if(child.material===kit.kickplate){child.userData.includesKickplates=true;trimDraws++;}
  }
  const fascia=new T.Group(),edge=createChasmMesher(T,kit);
  fascia.name='isotope-cutaway-edges';root.add(fascia);
  // Section paint delineates the slab cut in the launcher illustration. It
  // disappears together with the cut when the complete floor is restored.
  function sectionEdge(a,b){
    const dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);
    const sx=dx/length,sz=dz/length,n=[-sz,0,sx];
    const at=(along,height,offset)=>[a[0]+sx*along+n[0]*offset,height,a[1]+sz*along+n[2]*offset];
    edge.face(kit.darkSteel,[at(0,0,.01),at(length,0,.01),at(length,-.42,.01),at(0,-.42,.01)],n);
    edge.face(kit.darkSteel,[at(0,.007,-.42),at(length,.007,-.42),at(length,.007,.01),at(0,.007,.01)],[0,1,0]);
    for(let t=.12;t+.65<length;t+=.86){
      edge.face(kit.yellow,[at(t,0,.018),at(t+.43,0,.018),at(t+.65,-.42,.018),at(t+.22,-.42,.018)],n);
      edge.face(kit.yellow,[at(t,.013,.01),at(t+.43,.013,.01),at(t+.64,.013,-.42),at(t+.21,.013,-.42)],[0,1,0]);
    }
  }
  for(const [a,b] of [[[32,43.1],[44.2,43.1]],[[44.2,43.1],[44.2,41.8]],
    [[44.2,41.8],[50.1,41.8]],[[50.1,41.8],[50.1,36.8]],[[50.1,36.8],[62,36.8]]])sectionEdge(a,b);
  const section=edge.build(fascia);fascia.visible=false;
  const counts={finishes:kit.finishStats,meshes:a.staticDraws+b.staticDraws+c.staticDraws,cutawayMeshes:section.staticDraws,triangles:a.triangles+b.triangles+c.triangles,
    materials:new Set([...root.children,...sectionGroup.children,...roofGroup.children].filter(o=>o.material).map(o=>o.material)).size,
    props:Object.values(catalogue).reduce((sum,n)=>sum+n,0),catalogue,wallCount:wallBrushes.length,
    trimmedWalls,trimRuns,trimDraws,trimHeightM:.35};
  return {stats:counts,cutaway(enabled){roofGroup.visible=sectionGroup.visible=!enabled;fascia.visible=enabled;}};
}

function isotopeProcessLines(layout,main,roof,kit) {
  const {beam,box,face}=main;
  const tube=(m,a,b,r,n=12)=>beam(m,a,b,r,r,n);
  const stroke=(m,x0,z0,x1,z1,y,w)=>{
    const dx=x1-x0,dz=z1-z0,l=Math.hypot(dx,dz),u=-dz*w/(2*l),v=dx*w/(2*l);
    face(m,[[x0-u,y,z0-v],[x0+u,y,z0+v],[x1+u,y,z1+v],[x1-u,y,z1-v]],[0,1,0]);
  };
  // Twin supply/return mains leave the hall above Heaven, crossing the yard
  // on high steel saddles before splitting to each cooling vessel.
  for(const [lane,rad] of [[0,.30],[1,.24],[2,.16]]) {
    const y=6.2+lane*.57,z=42.0+lane*.62;
    tube(lane===1?kit.tealSteel:kit.zinc,[62,y,z],[86.9,y,z],rad,18);
    for(let x=63.5;x<87;x+=3.1)tube(kit.darkSteel,[x,y,z],[x+.092,y,z],rad+.042);
    tube(kit.tealSteel,[86.75,y,33.95],[86.75,y,52.0],rad*.86);
    for(const at of [34,43,52])tube(kit.zinc,[86.67,y,at],[88.74,y,at],rad);
  }
  for(const x of [62.2,70.5,85.8]){
    box(kit.darkSteel,x-.18,5.76,41.2,x+.18,5.98,44.25);
    const footing=x===70.5?4.92:0;
    // One intermediate span ties back to the catwalk above standing height.
    if(x===70.5) {
      beam(kit.darkSteel,[67.88,4.3,41.35],[x,5.85,41.35],.080);
      beam(kit.darkSteel,[67.88,4.3,43.78],[x,5.85,43.78],.080);
    } else for(const at of [41.47,43.85]){
      // Cantilevers are anchored to concrete or the existing silo shell.
      const footX=x===62.2?61.98:88.6;
      beam(kit.darkSteel,[footX,Math.max(footing,3.7),at],[x,5.87,at],.092);
    }
  }
  for(const z of [27.2,32.6,46.2,52.7]){
    box(kit.concrete,32.17,0,z-.19,32.39,9.42,z+.19);
    roof.box(kit.darkSteel,32.26,8.83,z-.13,61.86,9.12,z+.13);
  }
  // Both skylights have a raised curb and cross members. They disappear with
  // the hall roof in an inspection cutaway.
  for(const w of layout.glass||[]) {
    const [x,y,z]=w.min,[ex,ey,ez]=w.max;
    if(w.id==='decon-observation'){
      for(const end of [x,ex])box(kit.darkSteel,end-.084,y-.08,z-.19,end+.084,ey+.08,ez+.19);
      for(const edge of [y,ey])box(kit.zinc,x,edge-.075,z-.19,ex,edge+.075,ez+.19);
      continue;
    }
    if(!w.id.startsWith('skylight'))continue;
    for(const edge of [z,ez])roof.box(kit.darkSteel,x-.10,y-.07,edge-.10,ex+.1,y+.15,edge+.10);
    for(const edge of [x,ex])roof.box(kit.darkSteel,edge-.10,y-.07,z,edge+.10,y+.15,ez);
    for(let at=z+1.47;at<ez;at+=1.47)roof.box(kit.zinc,x,y+.022,at-.028,ex,y+.10,at+.028);
  }
  for(const xx of [62.4,67.7]){
    box(kit.darkSteel,xx-.12,4.01,35,xx+.12,4.31,63);
    box(kit.zinc,xx-.20,4.01,35,xx+.20,4.07,63);
  }
  for(const zz of [35.6,42.7,48.6,53.1]){
    box(kit.darkSteel,62.19,2.58,zz-.20,62.32,4.31,zz+.20);
    beam(kit.darkSteel,[62.27,2.72,zz],[67.82,4.18,zz],.083);
    box(kit.zinc,62.27,4.12,zz-.12,67.9,4.30,zz+.12);
  }
  // The garage's light folded sheet roof retains its silhouette on the card.
  for(const side of [-1,1]){
    const edge=19+side*7.15;
    face(kit.roof,[[65.8,5.30,edge],[90.2,5.30,edge],[90.2,6.07,19],[65.8,6.07,19]],[0,1,side*.10]);
    box(kit.darkSteel,65.75,5.12,edge-.08,90.25,5.34,edge+.08);
  }
  for(const x of [66,90])face(kit.roof,[[x,5.26,11.9],[x,5.26,26.1],[x,6.07,19]],[x===66?-1:1,0,0]);
  box(kit.zinc,65.76,6.0,18.89,90.25,6.1,19.11);
  for(const x of [70,73.5,86.8]){
    box(kit.darkSteel,x-1.14,3.32,26.215,x+1.14,4.43,26.24);
    for(let y=3.44;y<4.41;y+=.16)box(kit.zinc,x-1.08,y,26.24,x+1.08,y+.05,26.30);
  }
  if(layout.doors)for(const d of layout.doors){
    const along=d.axis==='x',half=.218,header=d.top,base=d.bottom;
    function panel(m,a,b,lo,hi,offset,depth) {
      if(along)box(m,a,lo,d.plane+offset,b,hi,d.plane+offset+depth);
      else box(m,d.plane+offset,lo,a,d.plane+offset+depth,hi,b);
    }
    const casing=d.style==='hut'||d.style==='breaker'?kit.tealSteel:kit.darkSteel;
    for(const sign of [-1,1]){
      const plane=sign*half-.017;
      for(const edge of [d.start-.085,d.end]){
        panel(casing,edge,edge+.085,base,header+.12,plane,.055);
        if(d.style==='armored'||d.style==='secret')
          panel(kit.yellow,edge,edge+.085,base+.70,base+1.2,plane+sign*.009,.055);
      }
      panel(casing,d.start-.09,d.end+.09,header,header+.15,plane,.055);
      if(d.style==='shutter')for(let y=header+.12;y<4.92;y+=.18)
        panel(kit.zinc,d.start,d.end,y,y+.105,plane,.055);
    }
  }
  // Removable concrete floor labels use paint strips rather than decal meshes.
  for(const s of Object.values(layout.sites||{})){
    const {min,max}=s,y=min.y< -1?-4.987:.013;
    const corners=[[min.x,min.z],[max.x,min.z],[max.x,max.z],[min.x,max.z]];
    for(let i=0;i<4;i++){
      const [x,z]=corners[i];
      for(const k of [(i+1)%4,(i+3)%4]){
        const [a,b]=corners[k],len=Math.hypot(a-x,b-z),run=Math.min(2.6,len*.24);
        stroke(kit.yellow,x,z,x+(a-x)*run/len,z+(b-z)*run/len,y,.15);
      }
    }
  }
  // Painted clearance paths on the southern yard mirror the reference's long
  // parallel curves and provide a scale cue when leaving the spawn.
  for(let k=0;k<3;k++) {
    let prev;
    for(let j=0;j<=24;j++) {
      const t=j/24,x=31+29*t,z=90+k*1.03-2.65*Math.sin(Math.PI*t)**2;
      if(prev)stroke(k===1?kit.ink:kit.yellow,...prev,x,z,.014,.12);
      prev=[x,z];
    }
  }
  for(const [x,z] of [[66.8,69.7],[71,75],[85,61],[74,28.5],[57.7,12]]){
    for(let i=0;i<6;i++)stroke(kit.ink,x+i*.33,z,x+i*.33+.58,z-1.05,.013,.14);
  }
  for(const [x,y,z] of [[41,-.49,31],[52.5,-.49,45.6],[38,-.49,45],[57,-.49,34],[65,-.5,32.3],
    [77,-.5,32.3],[38,9.49,31],[54,9.49,46],[36,5.7,68],[50,5.7,69],[77,4.96,18]]) {
    box(kit.darkSteel,x-1.3,y-.13,z-.17,x+1.3,y,z+.17);
    box(kit.lamp,x-1.20,y-.155,z-.12,x+1.20,y-.13,z+.12);
  }
  // Service conduits run on the lower core walls. Separate collars and valves
  // catch light at floor level, away from the objective area.
  for(const [j,y] of [[0,-1.02],[1,-1.61],[2,-2.10]]){
    tube(j===1?kit.tealSteel:kit.zinc,[33.1,y,53.48],[60.85,y,53.48],j===2?.12:.17);
    for(let x=34;x<61;x+=3.2)tube(kit.darkSteel,[x,y,53.48],[x+.07,y,53.48],j===2?.152:.203);
  }
}

function isotopeCoastCorners() {
  return [[29,2],[67,2],[91.5,10.8],[95.5,25],[95.5,82.5],[67.2,96.2],[24.8,96.2],
    [8.5,63],[8.5,25],[12.9,12.7]];
}

function isotopeShoreline(layout,draw,kit) {
  // The headland wraps the slab silhouette. Its cap is below the lowest
  // playable level, keeping the stacked tunnels, stairs and landings clear.
  const ends=isotopeCoastCorners();
  const coast=[];
  for(let i=0;i<ends.length;i++){
    const a=ends[i],b=ends[(i+1)%ends.length];
    const count=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/2);
    for(let j=0;j<count;j++)coast.push([a[0]+(b[0]-a[0])*j/count,a[1]+(b[1]-a[1])*j/count]);
  }
  const wave=(i,p)=>Math.sin(i*.91+p)*.42+Math.cos(i*.25-p)*.32+Math.sin(i*1.77+p)*.22;
  const beds=[[-.55,.3],[-1.16,.96],[-2.78,1.37],[-3.24,1.47],[-3.53,.83],[-5.69,.79],
    [-6.09,.52],[-6.69,.76],[-9.9,.22],[-10.23,.8],[-12.36,1.80],[-14.5,2.16]];
  const sections=beds.map(([y,offset],k)=>coast.map(([x,z],i)=>{
    const nx=x-50,nz=z-50,l=Math.hypot(nx,nz),drift=offset+1.15*wave(i,2)+.92*wave(i,k*.57)+.63*Math.sin(i*.16+k*.58);
    return [x+nx/l*drift,y+.81*wave(i,.43*k)+.35*Math.sin(i*.15+k),z+nz/l*drift];
  }));
  for(let k=1;k<sections.length;k++)for(let i=0;i<coast.length;i++){
    const n=(i+1)%coast.length,a=sections[k-1][i],b=sections[k-1][n],c=sections[k][n],d=sections[k][i];
    const normal=[a[0]-50,.15,a[2]-50],shade=.67+.27*wave(i,k*.63)+(k===3||k===6?.32:0);
    draw.face(kit.rock,[a,b,d],normal,shade);draw.face(kit.rock,[b,c,d],normal,shade*.963);
  }
  // The triangulated rock cap dips beneath *every* supported lower route.
  // A safety margin around each slab keeps triangles straddling its edge
  // from poking through the floor inside the tunnel or at the foot of a ramp.
  const lower=[...layout.boxes.filter(b=>b.kind==='floor'&&b.min[1]<-1),...layout.ramps.filter(r=>Math.min(r.ya,r.yb)<-1)];
  function rockHeight(x,z) {
    let height=-.74;
    for(const b of lower){
      const gap=Math.hypot(Math.max(b.min[0]-x,0,x-b.max[0]),Math.max(b.min[2]-z,0,z-b.max[2]));
      height=Math.min(height,b.min[1]-.85+Math.max(0,gap-4)*.92);
    }
    return height;
  }
  let last=sections[0];
  for(let ring=1;ring<24;ring++){
    const t=ring/24, next=sections[0].map(([x,,z])=>{
      const a=x+(50-x)*t,b=z+(50-z)*t;return [a,rockHeight(a,b),b];
    });
    for(let i=0;i<coast.length;i++){
      const n=(i+1)%coast.length;
      draw.face(kit.rock,[last[i],last[n],next[i]],[0,1,0],.88);
      draw.face(kit.rock,[last[n],next[n],next[i]],[0,1,0],.88);
    }
    last=next;
  }
  draw.face(kit.rock,last,[0,1,0],.88);

  // Concrete outfalls are set into the southern cliff below the yard. The
  // dark return and the projecting collar make their depth legible at sea.
  for(const x of [49.7,55.5]){
    const cy=-5.65,r=1.86,z0=96.0,z1=98.65;
    const pipe=(m,a,b,rad)=>draw.beam(m,[x,cy,a],[x,cy,b],rad,rad,32);
    pipe(kit.concrete,z0,z1,r);
    pipe(kit.darkConcrete,z1-.14,z1+.15,r+.12);
    pipe(kit.darkSteel,z1+.145,z1+.16,r*.84);
    for(const dx of [-.96,-.60,-.24,.12,.48,.84]){
      const h=Math.sqrt((r*.81)**2-dx**2);
      draw.beam(kit.rust,[x+dx,cy-h,z1+.19],[x+dx,cy+h,z1+.19],.038,.038,6);
    }
  }
}

function isotopeMachineryDetails(layout,draw,kit) {
  const {beam,box,face}=draw;
  const tube=(m,a,b,r,segments=14)=>beam(m,a,b,r,r,segments);
  // Painted chevrons are clipped at both ends, using the two shared steel
  // and yellow finishes. They follow the vent opening on the real deck.
  function stripe(a,b,c,d) {
    const lerp=(p,q,t)=>p.map((v,i)=>v+(q[i]-v)*t);
    const length=Math.hypot(...b.map((v,k)=>v-a[k]));
    const width=Math.hypot(...d.map((v,k)=>v-a[k]));
    const normal=[0,1,0], step=.72/length,skew=Math.min(.42,width*.72)/length;
    face(kit.darkSteel,[a,b,c,d],normal,.82);
    const lift=p=>[p[0],p[1]+.003,p[2]];
    for(let t=-step;t<1;t+=step){
      const phase=[[t,0],[t+step*.55,0],[t+step*.55+skew,1],[t+skew,1]];
      let poly=phase;
      for(const [edge,sign] of [[0,1],[1,-1]]){
        const next=[];
        for(let i=0;i<poly.length;i++){
          const p=poly[i],q=poly[(i+1)%poly.length],dp=(p[0]-edge)*sign,dq=(q[0]-edge)*sign;
          if(dp>=0)next.push(p);
          if((dp<0)!==(dq<0))next.push(lerp(p,q,dp/(dp-dq)));
        }
        poly=next;
      }
      if(poly.length>2)face(kit.yellow,poly.map(([u,v])=>lift(lerp(lerp(a,b,u),lerp(d,c,u),v))),normal);
    }
  }
  const opening=layout.vent;
  const [x,,z]=opening.min,[ex,,ez]=opening.max,band=.45,h=.022;
  stripe([x-band,h,z-band],[ex+band,h,z-band],[ex+band,h,z],[x-band,h,z]);
  stripe([x-band,h,ez],[ex+band,h,ez],[ex+band,h,ez+band],[x-band,h,ez+band]);
  stripe([x,h,z],[x,h,ez],[x-band,h,ez],[x-band,h,z]);
  stripe([ex+band,h,z],[ex+band,h,ez],[ex,h,ez],[ex,h,z]);
  const skid=layout.props.find(p=>p.type==='turbine');
  const [tx,ty,tz]=skid.position;
  const pad=[[tx-3.0,tz-2.6],[tx-2.6,tz-3.0],[tx+2.6,tz-3.0],[tx+3.0,tz-2.6],
    [tx+3.0,tz+2.6],[tx+2.6,tz+3.0],[tx-2.6,tz+3.0],[tx-3.0,tz+2.6]];
  face(kit.darkSteel,pad.map(([x,z])=>[x,ty+.017,z]),[0,1,0],.86);
  for(const side of [-1,1]){
    const end=tz+side*3.0;
    stripe([tx-2.55,ty+.019,end],[tx+2.55,ty+.019,end],
      [tx+2.55,ty+.019,end+side*.32],[tx-2.55,ty+.019,end+side*.32]);
  }
  for(const xx of [32.4,61.57])for(const zz of [36.5,43.5,49.5]){
    // Concrete wall ribs and raised machine bays share the enclosing face.
    box(kit.darkSteel,xx-.10,-3.96,zz-.10,xx+.10,-.53,zz+.10);
    const xFace=xx<40?xx+.115:xx-.115;
    box(kit.tealSteel,xFace-.035,-2.92,zz+.23,xFace+.035,-1.61,zz+2.23);
    for(let yy=-2.76;yy<=-1.70;yy+=.17)
      box(kit.darkSteel,xFace-.041,yy,zz+.31,xFace+.041,yy+.063,zz+2.13);
  }
  for(const [height,rad] of [[-1.02,.21],[-1.52,.15],[-3.7,.105]]){
    tube(kit.zinc,[32.47,height,34],[32.47,height,51.9],rad);
    for(let zz=35;zz<52;zz+=2.8)tube(kit.darkSteel,[32.47,height,zz],[32.47,height,zz+.081],rad+.034);
  }
  for(const zz of [35.1,44.7,49.4]){
    tube(kit.tealSteel,[32.56,-3.72,zz],[32.56,-1.25,zz],.142);
    tube(kit.metal,[32.52,-2.2,zz],[32.95,-2.2,zz],.095);
    for(let i=0;i<12;i++){
      const point=a=>[32.94,-2.2+.226*Math.cos(a),zz+.226*Math.sin(a)];
      tube(kit.yellow,point(i*Math.PI/6),point((i+1)*Math.PI/6),.028,6);
      if(i%4===0)tube(kit.yellow,[32.94,-2.2,zz],point(i*Math.PI/6),.015,6);
    }
  }
  // The three large elbows and pipe brackets tie the hall's seaward elevation
  // to the rack overhead. Their toes sit against the sheer wall below Heaven.
  for(let j=0;j<3;j++){
    const z=48.3+.75*j,y=6.2+j*.57,r=.23-.025*j,px=62.42;
    tube(kit.tealSteel,[px,.2,z],[px,y-.56,z],r);
    for(const elev of [.43,2.65,4.05])tube(kit.zinc,[px,elev,z],[px,elev+.10,z],r+.045);
    let prev=[px,y-.56,z];
    for(let k=1;k<=8;k++){
      const a=Math.PI*k/16,pt=[px,y-.56+.56*Math.sin(a),z-.56*(1-Math.cos(a))];
      tube(kit.zinc,prev,pt,r);prev=pt;
    }
    tube(kit.zinc,prev,[px,y,42+j*.62],r);
  }
  for(const s of layout.props.filter(p=>p.type==='silo')){
    const [sx,sy,sz]=s.position,rad=s.size[0]*.5;
    // Bolted inspection hatch faces the navigable side of the aisle.
    const at=sx-rad*.972;
    tube(kit.darkSteel,[at-.08,sy+1.12,sz],[at+.06,sy+1.12,sz],.46,22);
    tube(kit.tealSteel,[at-.13,sy+1.12,sz],[at-.075,sy+1.12,sz],.391,22);
    for(let i=0;i<12;i++){
      const a=Math.PI*i/6,py=sy+1.12+.425*Math.cos(a),pz=sz+.425*Math.sin(a);
      tube(kit.zinc,[at-.103,py,pz],[at-.077,py,pz],.028,6);
    }
  }
}

export { buildIsotopeArt, isotopeCoastCorners };
