
// Survey coordinates are metres, with north at decreasing Z. Every traversable
// patch owns its boundary, so a graded doorway is open in both art and physics.
function createCloisterLayout() {
  const floors=[],walls=[],portals=[],roofs=[],props=[],boxes=[],faces=[],clips=[],lintels=[];
  const N='spawn_spec_ops_garden',S='spawn_mercs_gatehouse',A='site_a_bell_tower',B='site_b_wine_cellar';
  const W='west_coastal_lane',K='cloister_steps_short',M='mid_pillared_cloister',R='mid_rainwater_cistern';
  const C='north_abbey_connector',E='east_cellar_tunnel';
  const point=([x,y,z])=>({x,y,z});
  const volume=(a,b)=>({min:point(a),max:point(b)});
  function floor(zone,id,x0,z0,x1,z1,ya,material='limestone',axis='z',yb=ya,stairs=false,outline) {
    const corners=outline||[[x0,z0],[x0,z1],[x1,z1],[x1,z0]];
    floors.push({id,zone,x0,z0,x1,z1,ya,yb,axis,material,stairs,outline:corners});
  }
  floor(N,'garden',38,6,56,22,.5,'gravel');
  floor(N,'garden-postern',47,22,54,34,.5);
  floor(A,'bell-court',6,16,30,38,3.5);
  floor(K,'short-stairs',30,24,38,30,3.5,'limestone','x',.5,true);
  floor(K,'short-landing',38,22,44,34,.5);
  floor(M,'cloister',36,34,66,50,.5);
  floor(C,'garden-colonnade',56,14,65,21,.5,'cobble','x',0);
  floor(C,'cellar-cross',65,14,73,30,0,'cobble');
  floor(C,'cross-landing',60,26,65,30,0);
  floor(C,'mid-cross',60,30,66,34,0,'limestone','z',.5);
  floor(B,'cellar',73,12,96,36,0,'darkStone');
  floor(E,'vault-exit-stairs',78,36,88,48,0,'darkStone','z',-3.5,true);
  floor(E,'vault',78,48,88,72,-3.5,'darkStone');
  floor(E,'vault-gate-stairs',78,72,88,84,-3.5,'darkStone','z',0,true);
  floor(E,'vault-apron',66,84,88,92,0,'cobble');
  floor(S,'gatehouse',38,84,66,96,0,'cobble');
  floor(R,'gatehouse-descent',48,73,57,84,-3.2,'limestone','z',0,true);
  floor(R,'cistern',41,63,61,73,-3.2,'darkStone');
  floor(R,'cistern-east',49,50,61,63,-3.2,'darkStone');
  floor(R,'cistern-stairs',41,50,47,63,.5,'limestone','z',-3.2,true);
  floor(E,'cistern-cross',61,56,78,62,-3.2,'darkStone','x',-3.5);
  // A true bend along the cliff. The outer parapet and angled collision
  // follow the exact swept edges instead of stairstepping around A Long.
  const coast=[[38,8,19,3.5],[46,5,14,2.55],[55,4.5,13.5,1.3],[65,9,18,0],
    [74,15,24,0],[84,21,30,0]];
  for(let i=1;i<coast.length;i++){
    const [z,l,r,y]=coast[i-1],[Z,L,H,Y]=coast[i];
    floor(W,'cypress-bend-'+i,Math.min(l,L),z,Math.max(r,H),Z,y,'cobble','z',Y,false,[[l,z],[L,Z],[H,Z],[r,z]]);
  }
  floor(W,'coast-gate',21,84,38,92,0,'cobble');
  const grade=(f,x,z)=>f.ya+(f.yb-f.ya)*(f.axis==='x'?(x-f.x0)/(f.x1-f.x0):(z-f.z0)/(f.z1-f.z0));
  function contains(f,x,z) {
    // Clockwise in XZ (outward left in the world's Y-up projection).
    if(x<f.x0-.0001||z<f.z0-.0001||x>f.x1+.0001||z>f.z1+.0001)return false;
    return f.outline.every(([a,b],i)=>{
      const [c,d]=f.outline[(i+1)%f.outline.length];
      return (c-a)*(z-b)-(d-b)*(x-a)<.001;
    });
  }
  const surface=f=>f.zone===R?'cistern_stone_reverb':f.zone===B||f.zone===E&&f.material==='darkStone'?
    'cellar_stone_reverb':f.material==='gravel'?'gravel':f.material==='cobble'?'cobblestone':'stone';
  const at=(x,z)=>floors.find(f=>contains(f,x,z));
  const xyz=(x,z)=>{const f=at(x,z);if(!f)throw Error('Outside Cloister survey: '+[x,z]);return [x,grade(f,x,z),z];};
  function face(points,normal,surface,walkable=false){faces.push({points,normal,surface,walkable});}
  function box(id,min,max,surface='stone'){boxes.push({id,min,max,surface});}

  function wall(id,a,b,height,depth=.5,kind='facade',material='limestone',boundary=false) {
    const dx=b[0]-a[0],dz=b[2]-a[2],len=Math.hypot(dx,dz);
    const nx=dz/len,nz=-dx/len,h=depth/2;
    walls.push({id,a,b,height,depth,kind,material});
    const ring=[[a,1],[b,1],[b,-1],[a,-1]].map(([p,s])=>[p[0]+s*nx*h,p[1],p[2]+s*nz*h]);
    const top=ring.map(([x,y,z])=>[x,y+height,z]);
    const rectangular=a[1]===b[1]&&(!dx||!dz);
    if(rectangular)box(id,
      [Math.min(...ring.map(p=>p[0])),a[1],Math.min(...ring.map(p=>p[2]))],
      [Math.max(...ring.map(p=>p[0])),a[1]+height,Math.max(...ring.map(p=>p[2]))]);
    for(let i=0;!rectangular&&i<4;i++) {
      const j=(i+1)%4,n=[[nx,0,nz],[dx/len,0,dz/len],[-nx,0,-nz],[-dx/len,0,-dz/len]][i];
      face([ring[i],ring[j],top[j],top[i]],n,'stone');
    }
    if(!rectangular)face(top,[0,1,0],'stone');
    // Above a low exterior coping, only player movement is clipped. Shots,
    // visibility and shadows can still cross the parapet to the sea.
    if(boundary&&height<2.3){
      const count=dx&&dz?Math.ceil(len/.50):1;
      for(let i=0;i<count;i++){
        const p=a.map((v,j)=>v+(b[j]-v)*i/count),q=a.map((v,j)=>v+(b[j]-v)*(i+1)/count);
        clips.push({min:[Math.min(p[0],q[0])-.025,Math.min(p[1],q[1])+.06,Math.min(p[2],q[2])-.025],
          max:[Math.max(p[0],q[0])+.025,Math.max(p[1],q[1])+6,Math.max(p[2],q[2])+.025]});
      }
    }
  }
  function perimeter(f,x,z,nx,nz){
    if(f.zone===A)return nz<-.9?5.4:nx<-.9?4.15:1.16;
    if(f.zone===B)return nz<-.9?6.3:nx>.9?5.8:3.5;
    if(f.zone===W)return nx<-.4||nz>.8?1.16:2.8;
    if(f.zone===N)return nz<-.9?5.9:f.id==='garden-postern'?3.5:1.35;
    if(f.zone===M)return nz>.9?1.15:4.9;
    if(f.zone===S)return nz>.9?1.12:4.35;
    if(f.zone===K)return nx<-.9?2.7:1.3;
    if(f.zone===E)return f.id==='vault-apron'?1.35:5.05;
    if(f.zone===R)return 4.4;
    return 3.5;
  }
  const vertices=floors.flatMap(f=>f.outline);
  for(const f of floors){
    face(f.outline.map(([x,z])=>[x,grade(f,x,z),z]),[0,1,0],surface(f),true);
    for(let i=0;i<f.outline.length;i++){
      const [x,z]=f.outline[i],[X,Z]=f.outline[(i+1)%f.outline.length];
      const dx=X-x,dz=Z-z,len=Math.hypot(dx,dz),nx=-dz/len,nz=dx/len;
      const cuts=[0,1];
      for(const [u,v] of vertices){
        const t=((u-x)*dx+(v-z)*dz)/(len*len);
        if(t>.001&&t<.999&&Math.abs((u-x)*dz-(v-z)*dx)<.001)cuts.push(t);
      }
      const ts=[...new Set(cuts)].sort((a,b)=>a-b);
      for(let j=1;j<ts.length;j++){
        const mid=(ts[j-1]+ts[j])/2,u=x+dx*mid,v=z+dz*mid;
        const other=floors.find(g=>g!==f&&contains(g,u+nx*.027,v+nz*.027));
        const h=grade(f,u,v),adj=other?grade(other,u,v):-Infinity;
        if(other&&Math.abs(h-adj)<.06)continue;
        // At a drop, the upper coping and its solid retaining face enclose
        // both storeys. A second wall rising out of the lower floor hides it.
        if(other&&h<adj)continue;
        const ends=[ts[j-1],ts[j]].map(t=>[x+t*dx,grade(f,x+t*dx,z+t*dz),z+t*dz]);
        if(other){
          const [a,b]=ends;
          const base=p=>[p[0],grade(other,p[0],p[2]),p[2]];
          face([a,b,base(b),base(a)],[nx,0,nz],'stone');
        }
        const height=perimeter(f,u,v,nx,nz);
        wall(f.id+'-edge-'+i+'-'+j,...ends,height,.52,height<1.6?'parapet':'facade',
          [B,E,R].includes(f.zone)?'darkStone':'limestone',true);
      }
    }
  }
  function pier(id,x,y,z,w,h,d=w){
    wall(id,[x-w/2,y,z],[x+w/2,y,z],h,d,'pier');
  }
  function portal(id,axis,x,y,z,width,height,depth=.62,ring=.32,rise=Math.min(width*.31,height-2.2)){
    portals.push({id,axis,position:[x,y,z],width,height,depth,ring,rise});
    const local=(u,h,d)=>axis==='z'?[x+u,y+h,z+d]:[x+d,y+h,z+u];
    const radius=width/2,spring=height-rise,count=Math.max(9,Math.ceil(width*1.9))|1;
    for(const sign of [-1,1]){
      const c=sign*(radius+ring/2),lo=local(c-ring/2,0,-depth/2),hi=local(c+ring/2,height+ring+.05,depth/2);
      box(id+'-jamb-'+sign,lo,hi);
    }
    for(let i=1;i<=count;i++){
      const curve=(j,d)=>local(radius*Math.cos(j*Math.PI/count),spring+rise*Math.sin(j*Math.PI/count),d);
      const a=curve(i-1,-depth/2),b=curve(i,-depth/2),c=curve(i,depth/2),d=curve(i-1,depth/2);
      face([a,b,c,d],[0,-1,0],'stone');
      for(const sign of [-1,1]){
        const dep=sign*depth/2,n=axis==='z'?[0,0,sign]:[sign,0,0];
        const u=curve(i-1,dep),v=curve(i,dep),top=y+height+ring+.05;
        face([u,v,[v[0],top,v[2]],[u[0],top,u[2]]],n,'stone');
      }
    }
  }
  function doorway(id,axis,x,y,z,width,height,lo,hi,depth=.72) {
    const centre=axis==='x'?z:x;
    const point=u=>axis==='x'?[x,y,u]:[u,y,z];
    for(const [u,v] of [[lo,centre-width/2],[centre+width/2,hi]])if(v-u>.03)
      wall(id+'-cheek-'+u,point(u),point(v),height+.32,depth,'facade');
    portal(id,axis,x,y,z,width,height,depth);
  }
  function lintel(id,min,max) {
    lintels.push({id,min,max,material:'limestone'});box(id,min,max,'stone');
  }
  function roof(id,x0,z0,x1,z1,eave,ridge,axis='x'){
    roofs.push({id,x0,z0,x1,z1,eave,ridge,axis});
    box(id+'-ceiling',[x0,eave,z0],[x1,eave+.16,z1],'wood');
  }
  roof('bell-gallery',6,16,30,22.1,8.95,11.05);
  for(const x of [9.5,15.3,21.1,26.9])portal('bell-arcade-'+x,'z',x,3.5,21.55,5.18,4.85,.83,.31);
  roof('mid-arcade',36,34,66,40,5.55,7.45);
  for(const x of [39,45,51,57,63])portal('mid-arcade-'+x,'z',x,.5,39.3,5.38,4.65,.78,.31);
  portal('double-door-arch','z',50.5,.5,33.8,6.2,4,.9,.38);
  doorway('garden-arch','x',56,.5,17.5,4.6,3.7,14,21);
  doorway('terrace-stair-arch','x',29.94,3.5,27,4.2,3.75,24,30,.8);
  portal('gatehouse-arch','z',52.5,0,84.05,5.5,4.55,1.15,.65);
  roof('gatehouse-cap',47.7,80.7,57.3,84.3,5.28,6.95);
  portal('coast-gate','x',37.92,0,87.8,4.5,3.6,.84);
  portal('cistern-underpass','z',53.1,-3.2,66.6,5.4,3.23,.85);
  portal('cistern-vault-link','x',62,-3.22,59,4.2,3.22,.7);
  roof('cistern-neck',61,56,78,62,.72,1.12);
  roof('cistern-porch',49.8,63.8,56.4,69.4,.48,1.05);
  roof('wine-gallery',73,12,96,18,6.35,8.2);
  for(const x of [76.3,82.1,87.9,93.7])portal('wine-gallery-'+x,'z',x,0,17.45,5.18,5.82,.84,.31);
  roof('vault-roof',78,44,88,77,1.65,3.65,'z');
  for(const z of [45.5,51,57,63,69,74.7]){
    const y=xyz(83,z)[1];
    portal('wine-rib-'+z,'z',83,y,z,8.6,1.45-y,.56,.35,1.35);
  }
  doorway('cellar-north-door','x',73,0,27.15,4.5,4.4,14,30,.86);
  doorway('vault-to-cellar','z',83,0,36,5.4,4.3,78,88,.9);
  function prop(id,kind,x,z,w,h,d,yaw=0,surface='wood'){
    const position=xyz(x,z),y=position[1];
    props.push({id,kind,position,size:[w,h,d],yaw});
    if(kind==='cistern-water')return;
    const halfW=w/2,halfD=d/2;
    if(!yaw){
      box(id,[x-halfW,y,z-halfD],[x+halfW,y+h,z+halfD],surface);
      return;
    }
    const ring=[[-halfW,-halfD],[-halfW,halfD],[halfW,halfD],[halfW,-halfD]].map(([u,v])=>
      [x+u*Math.cos(yaw)+v*Math.sin(yaw),y,z-u*Math.sin(yaw)+v*Math.cos(yaw)]);
    const top=ring.map(([X,,Z])=>[X,y+h,Z]);
    for(let i=0;i<4;i++){
      const j=(i+1)%4,n=[(ring[i][0]+ring[j][0])/2-x,0,(ring[i][2]+ring[j][2])/2-z];
      face([ring[i],ring[j],top[j],top[i]],n,surface);
    }
    face(top,[0,1,0],surface);
  }
  prop('campanile','tower',8.53,19.45,4.7,10.5,4.2,0,'stone');
  for(const [id,x,z,w,h,d] of [['choir-supply',12.7,32.3,2.4,1.56,2],['bell-supply',24.7,21.1,2.8,1.6,2.15],
    ['altar-crates',26.75,32.8,2.05,1.38,1.65],['cloister-crates',59,44.95,2.6,1.28,1.7],
    ['gatehouse-crates',58.75,92.35,2.65,1.55,2],['cross-crates',67.3,17.35,1.7,1.4,1.43]])prop(id,'crate',x,z,w,h,d);
  for(const [id,x,z,w,h,d] of [['press-casks',92.9,21.7,3.7,2.3,2.5],['vintner-casks',76.8,29.9,3.4,1.9,2.1],
    ['north-vintage',82,14.4,4,2.2,2],['reserved-vintage',88.4,15.3,4.1,2.4,2.35],['wine-racks',91.7,31.65,3.5,2.1,2.35],
    ['vault-casks',86.1,51.5,2,1.65,3.1],['vault-store',79.8,65,2,1.58,2.85]])prop(id,'barrel-stack',x,z,w,h,d);
  for(const [x,z] of [[39.6,9.3],[54.25,9.45],[8.35,42.4],[6.6,52.6],[7.6,59.3],[11.75,66.85],[17.5,76.4],[22.1,82.9]])
    prop('cypress-'+z,'cypress',x,z,.50,6.75,.5);
  prop('herb-border','garden-bed',45,7.05,9,.38,1.45,0,'stone');
  prop('cypress-border','garden-bed',55.18,11.5,1.05,.38,3.7,0,'stone');
  prop('west-door-leaf','door-leaf',48.15,33,2.05,3.05,.22,-.85);
  prop('east-door-leaf','door-leaf',52.9,33,2.05,3.05,.22,.85);
  // The cistern basin is recessed behind a rim, while the public walkway
  // loops west of the water to reach the upper gallery.
  prop('cistern-reflection','cistern-water',54.8,54.9,7.3,.16,7.5,0,'stone');
  for(const [id,x,z,dx,dz] of [['w',51.03,54.9,.29,7.84],['e',58.57,54.9,.29,7.84],
    ['n',54.8,51.05,7.83,.28],['sw',52.06,58.75,2.35,.28],['se',57.56,58.75,2.35,.28]])pier('basin-rim-'+id,x,-3.2,z,dx,.48,dz);
  // A stone bridge carries the gatehouse passage over the bottom landing.
  // Its deep flank is above standing headroom on the recessed stair and
  // closes the line between the two opposing spawn courtyards.
  roof('postern-bridge',48,73,57,75.7,.48,2.25);
  lintel('postern-bridge-spandrel',[47.8,.35,73],[57.2,3.8,73.68]);
  for(const [id,kind,x,z] of [['bell-brazier','fire-barrel',25.9,35.7],['gate-brazier','fire-barrel',45.1,89.25],
    ['wine-brazier','fire-barrel',94,27.3],['mid-brazier','fire-barrel',38.2,46.65],
    ['coast-flare','flare',5.8,53.5],['vault-flare','flare',86.9,60.7],['cistern-flare','flare',60.45,70.8],
    ['terrace-flare','flare',39.25,24.2],['garden-flare','flare',53.4,14.4]]){
    const barrel=kind==='fire-barrel';
    prop(id,kind,x,z,barrel?.76:.16,barrel?1.03:.18,barrel?.76:.16,0,'metal');
  }
  const shelters=roofs.map(({id,x0,z0,x1,z1,eave})=>({id,min:[x0,-5,z0],max:[x1,eave,z1]}));
  const anchors={[N]:xyz(46,14),[S]:xyz(52,91),[A]:xyz(18.2,27.3),[B]:xyz(89.1,22.95),
    [K]:xyz(40.7,27),[W]:xyz(11,52),[M]:xyz(49.2,42),[R]:xyz(59.8,72.15),[E]:xyz(83,59),[C]:xyz(69.2,24)};
  const zones=[
    [N,'North Monastery Garden',38,6,56,22],[S,'South Village Gatehouse',38,84,66,96],
    [A,'Bell Tower Courtyard',6,16,30,38],[B,'Vaulted Wine Cellar',73,12,96,36],
    [W,'Coastal Cypress Lane',4,38,38,92],[K,'Abbey Terrace Steps',30,22,44,34],
    [M,'Pillared Cloister',36,34,66,50],[R,'Rainwater Cistern',41,50,61,84],
    [C,'North Cellar Archway',56,14,73,34],[E,'East Wine Vault',61,36,88,92]
  ].map(([id,name,x,z,X,Z])=>({id,name,min:[x,z],max:[X,Z],anchor:anchors[id]}));
  const connections=[];
  function link(from,to,...via){connections.push({from,to,via:via.map(([x,z])=>xyz(x,z))});}
  link(N,K,[41,20],[41,23]);
  link(K,A,[37.7,27],[29.9,27],[24,27]);
  link(N,M,[50.5,20.7],[50.5,30.4],[50.5,35.7],[51,39.3]);
  link(N,C,[55.9,17.5],[64.9,17.5],[69.2,19]);
  link(C,B,[69.5,27.1],[73,27.15],[79,26.6]);
  link(M,C,[61.9,41],[63,39],[63,30.8],[63,28],[66.4,28]);
  link(M,K,[39,40.3],[39,36.4],[40.8,33.2]);
  link(S,W,[48,89],[37.9,87.8],[24.6,87.7],[24.8,83],[19.5,74],[13.8,65],[9.6,55]);
  link(W,A,[10.2,46],[13.5,38],[16,33.4]);
  link(S,R,[52.2,86.1],[52.5,83],[52.5,73],[54.2,70.5]);
  link(R,M,[54.2,70.5],[49.1,69.2],[44,66.8],[44,63],[44,50],[45.2,45]);
  link(R,E,[59.4,68.15],[59.9,64],[60.4,59.7],[62,59],[77.5,59]);
  link(S,E,[62.3,87.9],[80.6,87.9],[83,84],[83,72]);
  link(E,B,[82.6,48],[83,36],[83,30]);
  const spawns={OPS:[[42.3,14.2],[46,12.3],[45.6,15.9],[49.1,16.4],[50.5,12.6]].map(p=>xyz(...p)),
    MRC:[[43.3,88.6],[49.5,89.7],[52.4,90.1],[55.5,89.8],[61.5,88.2]].map(p=>xyz(...p))};
  const sites={A:volume([12,3.38,22],[24,5.8,34]),B:volume([76,-.12,18],[90,2.4,30])};
  const siteGoals={A:anchors[A],B:anchors[B]};
  const buyZones={OPS:[volume([38,.4,6],[56,3,22])],MRC:[volume([38,-.1,84],[66,2.5,96])]};
  const chokes={west:xyz(11,48.5),exit:xyz(83,42.4),mid:anchors[M]};
  const hostages=[xyz(21.7,20.35),xyz(90.5,22.9),xyz(19.6,19.7),xyz(88,22.4)],rescueGoal=xyz(51.5,91);
  const rescueZones=[volume([45,-.1,88],[57,2.5,94.5])];
  return {floors,walls,faces,boxes,clips,lintels,portals,roofs,props,shelters,grade,at,surface,zones,anchors,connections,spawns,
    sites,siteGoals,buyZones,chokes,hostages,rescueGoal,rescueZones,ramps:floors.filter(f=>f.ya!==f.yb)};
}

function addCloisterCollision(physics,layout) {
  const batches=new Map();
  function polygon(points,normal,surface,cap) {
    if(!batches.has(surface))batches.set(surface,[]);
    const vertices=batches.get(surface);
    for(let i=1;i+1<points.length;i++){
      const a=points[0],b=points[i],c=points[i+1];
      const [ux,uy,uz]=b.map((v,j)=>v-a[j]),[vx,vy,vz]=c.map((v,j)=>v-a[j]);
      const ny=uz*vx-ux*vz,dot=(uy*vz-uz*vy)*normal[0]+ny*normal[1]+(ux*vy-uy*vx)*normal[2];
      const p=dot>=0?b:c,q=dot>=0?c:b;
      vertices.push(...a,...p,...q);
      if(cap&&ny*(dot>=0?1:-1)>0)for(const [x,y,z] of [a,q,p])vertices.push(x,y+.038,z);
    }
  }
  for(const {points,normal,surface,walkable} of layout.faces)polygon(points,normal,surface,!walkable);
  for(const {id,min,max,surface} of layout.boxes){
    physics.addBox(min,max,{surface,tag:id});
    const [x,,z]=min,[X,Y,Z]=max,y=Y+.035;
    polygon([[x,y,z],[X,y,z],[X,y,Z],[x,y,Z]],[0,-1,0],surface,false);
  }
  for(const {min,max} of layout.clips)physics.addBox(min,max,{playerOnly:true,noNav:true,tag:'abbey-boundary',surface:'stone'});
  for(const [surface,vertices] of batches)
    physics.addTriangles(Float32Array.from(vertices),Uint32Array.from({length:vertices.length/3},(_,i)=>i),surface);
  physics.build();
  const p=([x,y,z])=>({x,y,z});
  return {crates:layout.boxes.filter(b=>b.surface==='wood'&&layout.props.some(v=>v.id===b.id&&['crate','barrel-stack'].includes(v.kind)))
    .map(b=>({min:p(b.min),max:p(b.max)}))};
}

export { addCloisterCollision, createCloisterLayout };
