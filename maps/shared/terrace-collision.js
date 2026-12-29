// Metres, Y up. A slab has paired bottom and top quads in upward order.
const rect=(x,z,X,Z,y)=>[[x,y,z],[x,y,Z],[X,y,Z],[X,y,z]];
const lift=([x,y,z],h)=>[x,y+h,z];

export function faces({top,bottom},emit){
  emit(top,[0,1,0],'top');
  emit(bottom.toReversed(),[0,-1,0],'bottom');
  for(let i=0;i<4;i++){
    const j=(i+1)%4,a=bottom[i],b=bottom[j];
    emit([a,b,top[j],top[i]],[a[2]-b[2],0,b[0]-a[0]],'side');
  }
}

export function addTerraceCollision(physics,l,arches,edgeTag){
  const batches=new Map();
  function polygon(vertices,surface,cap=false){
    const id=(cap?'cap/':'solid/')+surface;
    if(!batches.has(id))batches.set(id,[]);
    const buffer=batches.get(id);
    for(let i=2;i<vertices.length;i++)buffer.push(...vertices[0],...vertices[i-1],...vertices[i]);
  }
  for(const s of l.slabs)faces(s,(p,n,side)=>{
    polygon(p,s.surface,side==='top'&&s.kind!=='floor');
    // Mask buried nav samples where a wall and the paving share a plane.
    if(side==='bottom'&&s.kind==='wall')polygon(p.map(v=>lift(v,.04)),s.surface);
  });
  // Protect curved entries with the same nine arch chords as the
  // carved stone. These downward soffits never become bot walk surfaces.
  for(const [axis,x,z,r,y,rise,depth] of arches){
    function vertex(i,side,top=false){
      const a=i*Math.PI/9,p=[x,top?y:y-rise*(1-Math.sin(a)),z];
      p[axis]+=side*depth/2;p[2-axis]+=Math.cos(a)*r;
      return p;
    }
    for(let i=0;i<9;i++){
      const arc=[vertex(i,1),vertex(i,-1),vertex(i+1,-1),vertex(i+1,1)];
      polygon(axis===0?arc:arc.reverse(),'stone');
      for(const side of [-1,1])polygon([vertex(i,side),vertex(i+1,side),vertex(i+1,side,true),vertex(i,side,true)],'stone');
    }
  }
  for(const {min,max,surface,kind} of l.boxes){
    physics.addBox(min,max,{surface,tag:kind});
    polygon(rect(min[0],min[2],max[0],max[2],max[1]+.035).reverse(),surface);
  }
  for(const {a,b,style,h} of l.rails){
    // Solid parapet and two rails for projectiles. The player clip follows
    // the drop and prevents leaving the arena even on a crouch jump.
    const material=style==='timber'||style==='quay'?'wood':'metal';
    for(const y of [(1.22+h)/2,1.22])polygon([lift(a,y-.042),lift(b,y-.042),lift(b,y+.042),lift(a,y+.042)],material);
    const steps=Math.max(1,Math.ceil(Math.abs(b[1]-a[1])/.35));
    const at=t=>a.map((v,i)=>v+(b[i]-v)*t);
    for(let i=0;i<steps;i++){
      const p=at(i/steps),q=at((i+1)/steps);
      const min=p.map((v,j)=>Math.min(v,q[j])+(j===1?.32:-.055));
      const max=p.map((v,j)=>Math.max(v,q[j])+(j===1?2.95:.055));
      physics.addBox(min,max,{surface:material,tag:edgeTag,noNav:true,playerOnly:true});
    }
  }
  for(const [id,vertices] of batches){
    physics.addTriangles(Float32Array.from(vertices),Uint32Array.from({length:vertices.length/3},(_,i)=>i),
      id.split('/')[1],{noNav:id.startsWith('cap/')});
  }
  physics.build();
}
