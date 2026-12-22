
// Shared by the two hillside maps. All coordinates are in player metres.
function createQuebecSurvey(name){
  const floors=[],walls=[],portals=[],props=[],boxes=[],faces=[],clips=[],roofs=[],rainFaces=[],shelters=[];
  const p=([x,y,z])=>({x,y,z}),volume=(a,b)=>({min:p(a),max:p(b)});
  const face=(points,normal,surface='stone',walkable=false)=>faces.push({points,normal,surface,walkable});
  const box=(id,min,max,surface='stone')=>boxes.push({id,min,max,surface});
  const lift=([x,y,z],h)=>[x,y+h,z];
  const grade=(f,x,z)=>f.ya+(f.yb-f.ya)*(f.axis==='x'?(x-f.x0)/(f.x1-f.x0):(z-f.z0)/(f.z1-f.z0));
  const at=(x,z,y=100)=>floors.reduce((hit,f)=>x>=f.x0&&x<=f.x1&&z>=f.z0&&z<=f.z1&&grade(f,x,z)<=y+.01&&
    (!hit||grade(f,x,z)>grade(hit,x,z))?f:hit,null);
  const xyz=(x,z,y)=>{const f=at(x,z,y);if(!f)throw Error('Outside '+name+' '+[x,z,y]);return [x,grade(f,x,z),z];};
  function floor(zone,id,x0,z0,x1,z1,ya,yb=ya,surface='stone',ceiling=0,axis='z'){
    const f={zone,id,x0,z0,x1,z1,ya,yb,surface,axis,ceiling};
    floors.push(f);
    f.top=[[x0,z0],[x0,z1],[x1,z1],[x1,z0]].map(([x,z])=>[x,grade(f,x,z),z]);
    face(f.top,[0,1,0],surface,true);
    if(ceiling){
      const base=f.top.map(v=>lift(v,ceiling)),top=base.map(v=>lift(v,.48));
      face(base,[0,-1,0]);rainFaces.push(top);
      roofs.push({id,base,top,zone});
      shelters.push({id,min:[x0,Math.min(ya,yb)-.1,z0],max:[x1,Math.max(ya,yb)+ceiling,z1]});
    }
  }
  function wall(id,a,b,height,depth=.54,kind='wall',outside=false,footing=-9){
    const dx=b[0]-a[0],dz=b[2]-a[2],len=Math.hypot(dx,dz),nx=dz/len,nz=-dx/len;
    const ring=[[a,1],[b,1],[b,-1],[a,-1]].map(([v,s])=>[v[0]+s*nx*depth/2,v[1],v[2]+s*nz*depth/2]);
    const top=ring.map(v=>lift(v,height));
    const balcony=kind==='balcony',iron=kind==='fence'||balcony,step=balcony?.174:iron?.178:.365;
    const rail=iron||kind==='parapet'?{n:Math.max(1,Math.round(len/step)),stride:Math.round(4.2/step)}:null;
    const base=footing;
    const returns=[];
    if(outside)for(const i of [0,2]){
      const p=ring[i],q=ring[i+1],quad=[p,q,[q[0],base,q[2]],[p[0],base,p[2]]];
      const normal=[q[2]-p[2],0,p[0]-q[0]];
      returns.push({quad,normal});
      face(quad,normal);
    }
    walls.push({id,a,b,height,depth,kind,ring,top,outside,rail,returns});
    function solid(low,high,surface='stone'){
      const base=ring.map(v=>lift(v,low)),cap=ring.map(v=>lift(v,high));
      for(let i=0;i<4;i++){
        const j=(i+1)%4;
        face([base[i],base[j],cap[j],cap[i]],[[nx,0,nz],[dx/len,0,dz/len],[-nx,0,-nz],[-dx/len,0,-dz/len]][i],surface);
      }
      face(cap,[0,1,0],surface);
    }
    if(rail){
      // Keep sightlines between the posts. A separate player clip keeps
      // the entire rail impassable, including the gaps between iron bars.
      solid(0,iron?.35:.429);
      if(balcony)for(const v of [.44,height-.2,height])solid(v,v+.04,'metal');
      else if(iron)for(const v of [.48,1.72,1.94])solid(v,v+.066,'metal');
      else solid(height-.17,height+.022);
      const point=(u,h)=>[a[0]+dx*u/len,a[1]+h,a[2]+dz*u/len];
      for(let j=0;j<=rail.n;j++){
        const pier=j%rail.stride===0||j===rail.n,u=j*len/rail.n;
        const r=balcony?(pier?.056:.017):pier?(iron?.255:.205):(iron?.018:.087),h=balcony?height+.04:pier?height+.22:height;
        face([point(u-r,.35),point(u+r,.35),point(u+r,h),point(u-r,h)],[nx,0,nz],iron&&!pier?'metal':'stone');
      }
    }else solid(0,height);
    if(outside&&height<3)clips.push({min:[Math.min(a[0],b[0])-.03,Math.min(a[1],b[1]),Math.min(a[2],b[2])-.03],
      max:[Math.max(a[0],b[0])+.03,Math.max(a[1],b[1])+4,Math.max(a[2],b[2])+.03]});
  }
  function perimeter(emit){
    for(const f of floors)for(const axis of ['x','z'])for(const sign of [0,1]){
      const along=axis==='x'?'z':'x',plane=f[axis+sign],l=f[along+0],r=f[along+1];
      const peers=floors.filter(g=>g[axis+(1-sign)]===plane&&g[along+0]<r&&g[along+1]>l);
      const cuts=[...new Set([l,r,...peers.flatMap(g=>[Math.max(g[along+0],l),Math.min(g[along+1],r)])])].sort((a,b)=>a-b);
      function point(t,g=f){const x=axis==='x'?plane:t,z=axis==='x'?t:plane;return [x,grade(g,x,z),z];}
      for(let i=1;i<cuts.length;i++){
        const u=cuts[i-1],v=cuts[i],a=point(u),b=point(v);
        if(peers.some(g=>g[along+0]<=u&&g[along+1]>=v&&Math.abs(point(u,g)[1]-a[1])<.001&&Math.abs(point(v,g)[1]-b[1])<.001))continue;
        emit(f,axis,sign,plane,u,a,b);
      }
    }
  }
  // A gate's impost, voussoirs and actual aperture share this curve.
  function gate(id,axis,plane,y,lo,hi,center,width,height,cap=height+.38,depth=.64){
    const r=width/2,rise=Math.min(r*.86,height-2.25);
    const q=(u,v=0,d=0)=>axis==='x'?[plane+d,y+v,u]:[u,y+v,plane+d];
    for(const [l,t] of [[lo,center-r],[center+r,hi]])if(t>l)wall(id+'-'+l,q(l),q(t),cap,depth,'jamb');
    const curve=(i,d)=>q(center-r*Math.cos(Math.PI*i/20),height-rise+rise*Math.sin(Math.PI*i/20),d);
    const portal={id,axis,plane,y,center,width,height,cap,depth,rise,q,curve};
    portals.push(portal);
    for(let i=0;i<20;i++){
      const d=depth/2;
      face([curve(i,-d),curve(i,d),curve(i+1,d),curve(i+1,-d)],[0,-1,0]);
      for(const s of [-1,1]){
        const a=curve(i,s*d),b=curve(i+1,s*d);
        face([a,b,[b[0],y+cap,b[2]],[a[0],y+cap,a[2]]],axis==='x'?[s,0,0]:[0,0,s]);
      }
    }
    rainFaces.push([q(lo,cap,-depth/2),q(hi,cap,-depth/2),q(hi,cap,depth/2),q(lo,cap,depth/2)]);
  }
  function prop(kind,x,z,w,h,d,surface='stone',level){
    const id=kind+'-'+props.length,position=xyz(x,z,level),y=position[1];
    props.push({id,kind,position,size:[w,h,d]});
    if(kind!=='flare')box(id,[x-w/2,y,z-d/2],[x+w/2,y+h,z+d/2],surface);
  }
  return {floors,walls,portals,props,boxes,faces,clips,roofs,rainFaces,shelters,volume,face,lift,grade,at,xyz,
    floor,wall,gate,perimeter,prop};
}

// The cutaway in the supplied perspective hides two ceilings. Model the
// crypt and its upper stair separately, including the underside of each deck.
function createBasiliqueLayout(){
  const N='spawn_spec_ops_sanctuary',S='spawn_mercs_boulevard',P='south_lower_esplanade';
  const A='site_a_colonnade_terrace',B='site_b_vaulted_nave',W='west_colonnade_ascent';
  const K='north_sanctuary_west',M='mid_grand_staircase_portico',R='mid_crypt_underpass';
  const C='north_sanctuary_east',E='east_rock_crypt_tunnel';
  const vault='crypt_stone_reverb',nave='cathedral_marble_reverb';
  const {floors,walls,portals,props,boxes,faces,clips,roofs,rainFaces,shelters,volume,face,lift,grade,at,xyz,
    floor,wall,gate,perimeter,prop}=createQuebecSurvey("Basilique");
  floor(N,'sanctuary',38,6,56,20,5);
  floor(K,'orchard',33,14,38,32,5);
  floor(K,'garden-steps',30,18,33,32,5.5,5,'stone',0,'x');
  floor(A,'colonnade',6,18,30,40,5.5);
  floor(W,'west-upper',18,40,26,55,5.5,2.65);
  floor(W,'west-landing',18,55,33,61,2.65);
  floor(W,'west-lower',25,61,33,72,2.65,0);
  floor(S,'boulevard',32,98,68,112,-6,-6,'concrete');
  floor(P,'lower-flight',42,90,58,98,-3,-6);
  floor(P,'carriageway',40,88,60,90,-3,-3,'concrete');
  floor(P,'upper-flight',42,80,58,88,0,-3);
  floor(P,'promenade',24,72,77,80,0);
  floor(M,'narthex',38,20,56,36,5,5,nave,10);
  floor(M,'porch',38,36,56,40,5,5,'stone',8);
  floor(M,'top-landing',42,40,56,47,5);
  floor(M,'upper-wood',42,47,46,55,5,4);
  floor(M,'pilgrimage',46,47,52,55,5,4,'wood');
  floor(M,'upper-east',52,47,56,55,5,4);
  floor(M,'half-landing',42,55,56,59,4);
  floor(M,'lower-west',42,59,46,72,4,0);
  floor(M,'lower-wood',46,59,52,72,4,0,'wood');
  floor(M,'lower-east',52,59,56,72,4,0);
  floor(C,'north-gallery',56,14,68,32,5,5,nave,9.5);
  floor(B,'nave',68,14,94,38,5,5,nave,15);
  floor(E,'nave-landing',71,38,79,41,5,5,vault,3.6);
  floor(E,'mountain',71,41,79,55,5,0,vault,3.6);
  floor(E,'quarry',71,55,79,65,0,0,vault,3.6);
  floor(E,'bend',68,65,79,70,0,0,vault,3.6);
  floor(E,'mouth',68,70,77,72,0,0,vault,3.6);
  floor(R,'understairs',46,47,56,59,0,0,vault,3.4);
  floor(R,'entry',56,59,64,72,0,0,vault,3.4);
  floor(R,'crypt',56,51,64,59,0,0,vault,3.4);
  floor(R,'link',64,55,71,60,0,0,vault,3.4);
  floor(R,'vestry-steps',58,39,64,51,5,0,vault,3.4);
  floor(R,'vestry',56,33,64,39,5,5,vault,3.4);

  // The lower hall has its own vaulted ceiling. The upper deck has a
  // continuous collidable soffit, including the sloped timber section.
  for(const f of floors)if(f.zone===M&&f.z0>=47&&f.z1<=59)face(f.top.map(v=>lift(v,-.11)),[0,-1,0]);
  // Split the perimeter at adjoining floor edges. Equal grades meet freely.
  // On stacked routes this emits separate wall bases at both elevations.
  perimeter((f,axis,sign,plane,u,a,b)=>{
      const kind=f.ceiling?(f.surface===vault?'tunnel':'facade'):f.zone===S?'fence':
        f.zone===N&&plane===6?'garden':f.ya!==f.yb?'stair':'parapet';
      const h=f.ceiling||({fence:2,garden:3.6,stair:1.12,parapet:1.16})[kind];
      // The entry shares its west wall with the lower stair. Thicken the
      // crypt side past the nosing so the sloping trim stays outdoors.
      const shared=f.id==='entry'&&axis==='x'&&!sign;
      if(shared){a[0]+=.06;b[0]+=.06;}
      wall(f.id+'-'+axis+sign+'-'+u,a,b,h,kind==='fence'?.22:shared?.66:.54,kind,true,axis==='x'&&plane===56&&Math.min(a[1],b[1])>=4&&a[2]>=47&&b[2]<=59?3.4:-9);
  });
  gate('northwest','x',38,5,14,20,17,4.2,3.85);
  gate('a-short','x',30,5.5,18,32,21,4.4,4.2);
  gate('sanctuary','z',20,5,38,56,48,4,5,10);
  gate('cloister','x',56,5,14,20,17,4.4,5.2,9.5);
  gate('nave-west','x',68,5,14,32,17.5,4.6,6.4,15);
  gate('east-aisle','x',56,5,20,32,27,4.2,5,10);
  gate('terrace','x',38,5,20,32,27,3.8,5,10);
  gate('bronze','z',36,5,38,56,49,4,4.85,10,.62);
  gate('west-stair','z',40,5.5,18,26,22,4.6,3.85);
  gate('lower-arch','z',71.88,0,56,64,60,4,3.14,3.6);
  gate('vestry','x',56,5,33,39,36,3.4,3.13,3.55);
  gate('catacomb','x',64,0,55,60,57.5,3.4,3.1,3.5);
  gate('mountain','z',71.88,0,68,77,71.4,4.2,3.32,3.91);
  gate('nave-south','z',38,5,71,79,73.6,4,3.3,15);
  // The dividing wall turns the path west, through the hall under the
  // wooden flight, before it rises into the vestry.
  wall('confessional',[53.6,0,54.3],[64,0,54.3],3.4,.52,'tunnel');
  // L-shaped western loggia and the nave's two aisles.
  for(const x of [9,13,17,21,25,28])prop('column',x,23.6,1,4.6,1);
  for(const z of [27.6,31.6,35.6])prop('column',11,z,1,4.6,1);
  for(const x of [10.6,15.8,27.52])prop('pilaster',x,18.39,.77,4.62,.77);
  for(const z of [21,26,31,35.54])prop('pilaster',6.41,z,.81,4.61,.81);
  for(const [x,X,z,Z] of [[6,30,18,23.96],[6,11.46,23.96,36.16]]){
    const base=[[x,10.1,z],[x,10.1,Z],[X,10.1,Z],[X,10.1,z]],top=base.map(v=>lift(v,.62));
    roofs.push({id:'arcade-'+z,base,top,zone:A});face(base,[0,-1,0]);rainFaces.push(top);
    shelters.push({min:[x,5.5,z],max:[X,10.1,Z]});
  }
  for(const x of [72.5,88])for(const z of [18.8,26,33.2])prop('pier',x,z,1.8,7.5,1.8);
  for(const x of [42.9,45.6,52.4,55.1])prop('porch-column',x,39,1.02,7.9,1.02);
  for(const x of [43,53])for(const z of [23.7,31.7])prop('pier',x,z,1.34,6.1,1.34);
  for(const x of [46.86,51.14])prop('door',x,37.06,.25,3.65,1.88,'metal');
  for(const x of [38.6,61.4])prop('van',x,103.4,5.4,2.3,2.1,'metal');
  for(const [x,z,w,h,d] of [[13.5,28,2.25,1.54,2.1],[23.8,27.75,2.72,1.65,1.6],[26.3,35,2.4,1.33,1.8],
    [16.8,35.2,2.5,1.35,1.75],[31,56.7,1.5,1.38,1.6],[19.6,59,1.67,1.23,1.7],[35,30.3,1.55,1.18,1.55],
    [78.5,22,2.23,1.6,2],[84.85,25,2.2,1.51,2],[76,30.7,2.2,1.39,1.87],[85.68,34.8,2.5,1.7,1.7],
    [70.57,25,1.58,1.86,1.58],[91,20.1,1.65,1.4,1.5],[66,30,1.58,1.2,1.41],[61.4,22.9,1.66,1.57,1.44],
    [53,12,1.53,1.35,1.62],[40.8,21.75,1.53,1.3,1.62],[52.84,43,1.9,1.27,1.71],
    [43.5,57,1.61,1.35,1.66],[33.6,74.5,2.84,1.5,1.7],[40,78,2.65,1.18,1.73],
    [56.4,73.45,1.66,1.36,1.7],[66,77.8,2.7,1.5,1.71],[76,78.8,1.58,1.4,1.74],
    [57.4,61,1.66,1.25,1.65],[62.8,66.1,1.34,1.37,1.54],[77.4,58.5,1.67,1.34,1.8],
    [76.6,68.7,2.28,1.28,1.44],[49,49.2,2.22,1.2,1.6]])prop('crate',x,z,w,h,d,'wood',z===49.2?0:undefined);
  for(const [x,z] of [[13.72,38.6],[27.4,30],[36.7,73.2],[48,78.4],[77.1,63.8],[54,19.1]])prop('sandbags',x,z,3.1,1.18,1,'sand');
  for(const [x,z] of [[41.8,8.2],[53.8,8.2],[39.86,11],[49.7,16.6],[35.6,15.5]])prop('hedge',x,z,2.7,1.1,1.45);
  for(const [x,z,level] of [[70,19.4],[92,23.5],[92,29],[69.5,32.2],[47.32,51.42,0],[77.98,61.5],[35,109]])
    prop('bench',x,z,.78,1.03,2.6,'wood',level);
  for(const [x,z,fire] of [[24.2,37.7,1],[42.1,16,1],[34.8,78.8,1],[55.2,100.5,1],
      [56.9,68,0],[80,37.3,0],[44.8,45.4,0],[69.2,73.2,0],[62.9,38,0],[77.85,65.6,0]]){
    prop(fire?'fire-barrel':'flare',x,z,fire?.76:.16,fire?1.03:.18,fire?.76:.16,'metal');
  }
  const anchors={[N]:xyz(46,13),[S]:xyz(50,102),[P]:xyz(50,76),[A]:xyz(16.6,30),[B]:xyz(85.7,28.8),
    [K]:xyz(35,22),[W]:xyz(24,58),[M]:xyz(49,39),[R]:xyz(59.5,57),[E]:xyz(74.8,58),[C]:xyz(63.5,22)};
  const zones=[
    [N,'Sanctuary Garden'],[S,'Boulevard Gatehouse'],[P,'Esplanade'],[A,'West Colonnade'],[B,'Vaulted Nave'],
    [W,'Hillside Stairs'],[K,'Garden Steps'],[M,'Grand Staircase and Portico'],[R,'Under-Stairs Crypt'],
    [C,'Narthex Gallery'],[E,'Mountain Tunnel']
  ].map(([id,name])=>{
    const parts=floors.filter(f=>f.zone===id),extent=(fn,k)=>fn(...parts.map(f=>f[k]));
    return {id,name,min:[extent(Math.min,'x0'),extent(Math.min,'z0')],max:[extent(Math.max,'x1'),extent(Math.max,'z1')],anchor:anchors[id]};
  });
  const connections=[];
  function link(from,to,...via){connections.push({from,to,via:via.map(q=>xyz(...q))});}
  link(N,K,[38,17]);
  link(K,A,[30,21],[23,21],[19,24.8]);
  link(N,M,[48,20],[49,36]);
  link(N,C,[56,17]);
  link(C,B,[68,17.5],[76.2,17.4],[81.4,20]);
  link(M,C,[49,36],[49,27],[56,27]);
  link(M,K,[49,36],[49,27],[38,27]);
  link(S,P,[50,98],[50,89],[50,80]);
  link(P,W,[29,72],[29,58]);
  link(W,A,[22,55],[22,40]);
  link(P,M,[49,72],[49,57],[49,49]);
  link(P,R,[60,71.88],[60,62]);
  link(R,M,[52,56,0],[52,52,0],[61,51],[61,39],[56,35],[49,34],[49,36]);
  link(R,E,[64,57.5],[71,57.5]);
  link(P,E,[71.4,71.88],[72.3,66.6],[75,66.6]);
  link(E,B,[75,55],[75,41],[73.6,38]);
  const spawns={OPS:[[43,11],[44.5,9],[47,15.7],[46,9.3],[47.5,11]].map(q=>xyz(...q)),
    MRC:[[44,101],[47,102],[50,101],[53,102],[57,98.95]].map(q=>xyz(...q))};
  const sites={A:volume([12,5.37,24],[24,8,36]),B:volume([74,4.87,20],[88,7.5,32])};
  const buyZones={OPS:[volume([38,4.85,6],[56,7.5,20])],MRC:[volume([32,-6.15,98],[68,-3.5,112])]};
  const chokes={west:xyz(22,52),mid:xyz(49,44),exit:xyz(73.6,43)};
  const posts=[[24.5,36.9],[23,23.4],[49,46],[77.1,34.9],[74.35,22.12]].map(q=>xyz(...q));
  return {floors,walls,faces,boxes,clips,portals,roofs,props,shelters,rainFaces,grade,at,zones,anchors,connections,
    spawns,sites,siteGoals:{A:anchors[A],B:anchors[B]},buyZones,chokes,posts,vipSpawn:xyz(46,14.2),vipGoal:xyz(50,108),
    ramps:floors.filter(f=>f.ya!==f.yb)};
}
function addBasiliqueCollision(physics,layout,guard='basilique-guard') {
  const batches=new Map();
  function polygon(points,normal,surface,walkable) {
    const key=(walkable||normal[1]<=0?"floor/":"shell/")+surface;
    if(!batches.has(key))batches.set(key,[]);
    const vertices=batches.get(key);
    for(let i=1;i+1<points.length;i++){
      const a=points[0],b=points[i],c=points[i+1];
      const [ux,uy,uz]=b.map((v,j)=>v-a[j]),[vx,vy,vz]=c.map((v,j)=>v-a[j]);
      const ny=uz*vx-ux*vz,dot=(uy*vz-uz*vy)*normal[0]+ny*normal[1]+(ux*vy-uy*vx)*normal[2];
      const p=dot>=0?b:c,q=dot>=0?c:b;
      vertices.push(...a,...p,...q);
    }
  }
  for(const {points,normal,surface,walkable} of layout.faces)polygon(points,normal,surface,walkable);
  for(const {id,min,max,surface} of layout.boxes){
    physics.addBox(min,max,{surface,tag:id});
    // Reject isolated nodes on props and roof caps while keeping the sides
    // in path searches. The thin overhead face follows Cloister's convention.
    const [x,,z]=min,[X,Y,Z]=max,y=Y+.035;
    polygon([[x,y,z],[X,y,z],[X,y,Z],[x,y,Z]],[0,-1,0],surface,false);
  }
  for(const {min,max} of layout.clips){
    physics.addBox(min,max,{playerOnly:true,noNav:true,tag:guard,surface:'stone'});
  }
  for(const [key,vertices] of batches)
    physics.addTriangles(Float32Array.from(vertices),Uint32Array.from({length:vertices.length/3},(_,i)=>i),key.split('/')[1],{noNav:key.startsWith('shell/')});
  physics.build();
  const p=([x,y,z])=>({x,y,z});
  return {crates:layout.boxes.filter(b=>b.surface==='wood'&&layout.props.some(v=>v.id===b.id&&v.kind==="crate"))
    .map(b=>({min:p(b.min),max:p(b.max)}))};
}

export { addBasiliqueCollision, createBasiliqueLayout, createQuebecSurvey };
