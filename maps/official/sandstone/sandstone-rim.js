
// Surveyed floor edges in world metres. The same line sets the parapet,
// playable floor and the crown of the exposed bedrock.
function sandstoneRims(){
  return [
    {id:'yard-west',floor:'supply-yard',axis:'z',outward:[-1,0],points:[
      [8,72],[7.60,73.50],[6.05,74.40],[6.35,76.75],[8.72,78.40],[9.08,80.30],
      [7.78,81.40],[6.95,82.85],[6.74,85.02],[8.02,86.95],[8.44,88.15],
      [8.44,92.98],[7.34,93.63],[6.30,95.40]]},
    {id:'yard-south',floor:'supply-yard',axis:'x',outward:[0,1],points:[
      [6.30,95.40],[9.75,96.35],[12.80,96.05],[14.10,94.45],[16.55,93.05],
      [18.10,93.30],[20.45,95.43],[23.18,96.36],[25.40,95.68],[26.85,94.24],
      [28.55,93.48],[30,93.55],[34.90,93.55],[36,94]]},
    {id:'spawn-south',floor:'south-alley',axis:'x',outward:[0,1],points:[
      [40,96],[41.95,95.46],[46.60,95.48],[48.60,96.25],[50.45,98.30],[53.10,98.72],
      [55.55,96.82],[57.32,95.42],[59.25,95.53],[61.75,95.63],[64.95,95.63],[66,96]]}
  ];
}

// Build each surviving wall section as a tapered masonry block with a real
// mortar joint. The rails above the low sections follow the same bends.
function buildSandstoneRim(scarp,scarps,walls,face){
  const {id,points}=scarp;
  const masonry={
    'yard-west':[0,3,4,9,10], 'yard-south':[0,3,8,11,12], 'spawn-south':[0,1,5,8,10]
  }[id];
  const isLookout=i=>!masonry.includes(i);
  // The surveyed edges run continuously with the cliff on their left.
  function normal([x,z],[X,Z]){
    const dx=X-x,dz=Z-z,length=Math.hypot(dx,dz);
    return [-dz/length,dx/length];
  }
  const normals=points.slice(1).map((p,i)=>normal(points[i],p));
  const samePoint=(a,b)=>a[0]===b[0]&&a[1]===b[1];
  const incoming=scarps.find(s=>s.floor===scarp.floor&&samePoint(s.points.at(-1),points[0]));
  const outgoing=scarps.find(s=>s.floor===scarp.floor&&samePoint(s.points[0],points.at(-1)));
  const firstNormal=incoming?normal(incoming.points.at(-2),points[0]):normals[0];
  const lastNormal=outgoing?normal(points.at(-1),outgoing.points[1]):normals.at(-1);
  // Adjacent sections share the bisector at a bend. This avoids wedge-shaped
  // gaps and the overlapping rectangular ends of independently rotated walls.
  const miters=points.map((p,i)=>{
    const a=normals[i-1]||firstNormal,b=normals[i]||lastNormal;
    const d=1+a[0]*b[0]+a[1]*b[1];
    return [(a[0]+b[0])/d,(a[1]+b[1])/d];
  });
  function prism(foot,head,mat,surface,shade=1,closeTop=true){
    for(let j=0;j<4;j++){
      const k=(j+1)%4,dx=foot[k][0]-foot[j][0],dz=foot[k][2]-foot[j][2];
      face([foot[j],foot[k],head[k],head[j]],[dz,0,-dx],mat,surface,false,shade);
    }
    if(closeTop)face(head,[0,1,0],mat,surface,false,shade);
  }
  const postAt=new Set();
  for(let i=0;i<normals.length;i++){
    const [x,z]=points[i],[X,Z]=points[i+1],length=Math.hypot(X-x,Z-z),normal=normals[i];
    const lookout=isLookout(i),depth=lookout?.48:.70;
    const point=(u,h,offset=0)=>{
      const mx=miters[i][0]+u*(miters[i+1][0]-miters[i][0]),mz=miters[i][1]+u*(miters[i+1][1]-miters[i][1]);
      return [x+(X-x)*u+mx*offset,h,z+(Z-z)*u+mz*offset];
    };
    // Leave a sliver of mortar between blocks. The strip on each end fits
    // entirely inside this joint, including at an acute bend.
    const joint=.026/length;
    const ring=(lo,hi,depth,a,b)=>[point(lo,a,-depth/2),point(hi,b,-depth/2),
      point(hi,b,depth/2),point(lo,a,depth/2)];
    const broken=.5+.5*Math.sin(1.63*i+x*.16);
    const h0=lookout?.63+.12*broken:1.60+.75*broken;
    const h1=lookout?.68+.06*Math.sin(i*.9):h0-.28+.41*Math.sin(i*2.3);
    const base=ring(joint,1-joint,depth,0,0),head=ring(joint,1-joint,depth-.10,h0,h1);
    const surface=lookout?'ashlar':'wall';
    prism(base,head,surface,'stone',.96-.035*(i%3),false);
    const trim=ring(joint,1-joint,depth+.024,0,0);
    for(let j=0;j<4;j++){
      const k=(j+1)%4,dir=j===0?-1:j===2?1:0,along=j===1?1:j===3?-1:0;
      const n=[normal[0]*dir+along*(X-x)/length,0,normal[1]*dir+along*(Z-z)/length];
      const a=trim[j],b=trim[k],inset=along?.008:0;
      const p=(v,y)=>[v[0]+inset*n[0],y,v[2]+inset*n[2]];
      face([p(a,0),p(b,0),p(b,.35),p(a,.35)],n,'darkStone',null);
    }
    const cap=ring(joint,1-joint,depth-.035,h0+.095,h1+.095);
    prism(head,cap,lookout?'breachedStone':'ashlar','stone',.95);
    walls.push({id:id+'-rim-'+i,kind:'parapet',axis:scarp.axis,x0:x,z0:z,x1:X,z1:Z,y0:0,y1:0,
      height:Math.max(h0,h1)+.095,depth,scarp:id,footprint:base.map(p=>[p[0],p[2]])});
    if(!lookout)continue;
    // Joined timber on the low wall leaves the escarpment visible between
    // rails from standing and crouching height. Shot and movement collision
    // follow each actual post and rail; the openings remain transparent.
    function timber(lo,hi,r,bottom,top){
      const foot=ring(lo,hi,r,bottom,bottom),cap=ring(lo,hi,r,top,top);
      prism(foot,cap,'wood','wood');
      face(foot,[0,-1,0],'wood','wood');
    }
    timber(0,1,.085,1.055,1.15);
    timber(0,1,.125,1.73,1.86);
    const bays=Math.ceil(length/2.12);
    for(let j=0;j<=bays;j++){
      const u=j/bays,key=j===0?i:j===bays?i+1:null;
      if(key!==null && postAt.has(key))continue;
      if(key!==null)postAt.add(key);
      const half=.075/length;
      timber(u-half,u+half,.16,h0+(h1-h0)*u+.035,1.95);
    }
  }
}

export { buildSandstoneRim, sandstoneRims };
