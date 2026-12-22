
// The southern clearing looks north at the terrace, aqueduct and signal hangar.
// Floor edges are the survey: matching elevations open a passage; different
// storeys can overlap without cutting a hole in either one's boundary.
function createCanopyLayout() {
  const floors=[],faces=[],boxes=[],walls=[],banks=[],props=[],shelters=[];
  const N='spawn_mercs_expedition_camp',S='spawn_spec_ops_jungle_lz';
  const A='hostage_1_temple_terrace',B='hostage_2_comm_hangar';
  const W='west_red_dirt_trail',K='temple_steps_short',M='mid_stone_aqueduct';
  const R='mid_river_gorge',C='north_jungle_connector',E='east_temple_tunnels';
  const surfaces={dirt:'dirt',paving:'stone',riverbed:'water',riverbank:'dirt',metal:'metal',tunnelStone:'stone_tunnel_reverb'};
  function floor(id,x0,z0,x1,z1,ya,material='dirt',axis='z',yb=ya) {
    floors.push({id,x0,z0,x1,z1,ya,yb,material,axis});
  }
  floor(N,38,6,54,22,1);
  floor(S,38,84,66,96,0);
  floor(A,6,16,30,38,3.5,'paving');
  floor('temple-stair',30,26,39,32,3.5,'paving','x',.5);
  floor('camp-stair',39,22,44,26,1,'paving','z',.5);
  floor(K,39,26,44,32,.5,'paving');
  floor('west-aqueduct-ramp',39,32,44,38,.5,'paving','z',2);
  floor('camp-aqueduct-ramp',47,22,53,38,1,'paving','z',2);
  floor('camp-path',54,14,64,22,1);
  floor(C,64,14,72,28,1);
  floor('path-bend',60,22,64,28,1);
  floor('east-aqueduct-ramp',60,28,66,38,1,'paving','z',2);
  // Hangar slab and the four pieces of its yard tile a single rectangle.
  floor(B,75,12,95,25,1,'metal');
  floor('hangar-apron',72,25,96,36,1);
  floor('hangar-west',72,12,75,25,1);
  floor(M,38,38,66,46,2,'paving');

  floor('western-camp-trail',21,84,38,91,0);
  floor('trail-turnout',17,75,25,84,0);
  floor('trail-bend',11,67,25,75,0);
  floor(W,10,55,18,67,0);
  floor('trail-incline',10,45,19,55,1.6,'dirt','z',0);
  floor('terrace-trail',13,38,21,45,3.5,'dirt','z',1.6);

  floor('river-descent',49,70,57,84,-2.5,'riverbank','z',0);
  floor('river-ford',49,58,61,70,-2.5,'riverbed');
  floor(R,50,32,58,58,-2.5,'riverbed');
  floor('river-stair-foot',42,61,49,69,-2.5,'paving');
  floor('aqueduct-stair',42,46,48,61,2,'paving','z',-2.5);
  floor('undercroft',58,32,70,37,-2.5,'tunnelStone','x',-2);
  floor('undercroft-bend',70,32,76,52,-2,'tunnelStone');
  floor('undercroft-exit',76,47,79,52,-2,'tunnelStone');
  floor('hangar-stair',79,36,87,48,1,'tunnelStone','z',-2);
  floor(E,79,48,87,71,-2,'tunnelStone');
  floor('tunnel-mouth',79,71,87,84,-2,'tunnelStone','z',0);
  floor('eastern-camp-trail',66,84,87,91,0);

  const inside=(f,x,z)=>x>=f.x0&&x<=f.x1&&z>=f.z0&&z<=f.z1;
  const grade=(f,x,z)=>f.ya+(f.yb-f.ya)*(f.axis==='x'?(x-f.x0)/(f.x1-f.x0):(z-f.z0)/(f.z1-f.z0));
  function face(points,normal,material,surface=null,walkable=false,shade=1,wallId) {
    faces.push({points,normal,material,surface,walkable,shade,wallId});
  }
  function box(id,kind,min,max,material,surface,visible=false) {
    boxes.push({id,kind,min,max,material,surface,visible});
  }
  function wall(id,x0,z0,x1,z1,y0,y1,height,depth=.45,material='wall') {
    const alongX=z0===z1,dx=alongX?0:depth/2,dz=alongX?depth/2:0;
    const ring=[[x0-dx,y0,z0-dz],[x1-dx,y1,z1-dz],[x1+dx,y1,z1+dz],[x0+dx,y0,z0+dz]];
    const normals=alongX?[[0,0,-1],[1,0,0],[0,0,1],[-1,0,0]]:[[-1,0,0],[0,0,1],[1,0,0],[0,0,-1]];
    const top=ring.map(([x,y,z])=>[x,y+height,z]);
    const surface=material==='metalWall'?'metal':'stone';
    walls.push({id,x0,z0,x1,z1,y0,y1,height,depth,material});
    for(let i=0;i<4;i++){
      const j=(i+1)%4,p=ring[i],q=ring[j],n=normals[i];
      face([p,q,top[j],top[i]],n,material,surface);
      const strip=(p,h)=>[p[0]+n[0]*.012,p[1]+h,p[2]+n[2]*.012];
      face([strip(p,0),strip(q,0),strip(q,.35),strip(p,.35)],n,'darkStone',null,false,1,id);
    }
    face(top,[0,1,0],material==='metalWall'?'metalWall':'paving',surface);
  }

  // Natural route edges are broken limestone banks. The silhouette varies
  // with world position, including where consecutive floor pieces meet.
  function bank(f,lo,hi,at,normal,clearance) {
    const count=Math.ceil((hi-lo)/1.35),rows=[];
    const western=f.id===W||f.id.includes('trail')||f.id==='western-camp-trail';
    for(let i=0;i<=count;i++){
      const s=lo+(hi-lo)*i/count,[x,z]=at(s),y=grade(f,x,z);
      const wave=.5+.5*Math.sin(.24*x+.19*z+.92*Math.sin(.6*x-.33*z));
      const seam=.5+.5*Math.cos(.79*x-.87*z),fault=Math.sin(.44*x+.63*z);
      const shoulder=.16+.59*wave,crest=.66+.79*wave+.32*seam;
      const h=Math.min(clearance,western?1.22+.87*wave+.24*seam:1.42+.86*wave+.23*seam);
      const bite=i===0||i===count?0:western?-.15-.67*wave:-.08-.44*wave;
      const point=(out,high,skew=0)=>[x+normal[0]*out+normal[2]*skew,y+high,z+normal[2]*out-normal[0]*skew];
      rows.push([point(bite,-.09),point(bite+.10,h*(.24+.08*seam)),point(shoulder,h*(.44+.13*seam)),
        point(shoulder-.19-.12*seam,h*(.50+.15*seam)),point(crest,h, i===0||i===count?0:.19*fault)]);
    }
    for(let i=1;i<rows.length;i++){
      const a=rows[i-1],b=rows[i],n=[-normal[0],.25,-normal[2]];
      banks.push({footA:a[0],footB:b[0],crestA:a[4],crestB:b[4],inwardNormal:n});
      for(let j=0;j<4;j++){
        const shade=.83+.10*Math.sin(i*1.24+j*.32)+(j===1?.07:0);
        face([a[j],b[j],b[j+1]],n,'cliff','stone',false,shade);
        face([a[j],b[j+1],a[j+1]],n,'cliff','stone',false,shade+.028);
      }
    }
  }
  for(const f of floors){
    const ring=[[f.x0,f.z0],[f.x0,f.z1],[f.x1,f.z1],[f.x1,f.z0]];
    const top=ring.map(([x,z])=>[x,grade(f,x,z),z]);
    const river=f.material==='riverbed'||f.material==='riverbank';
    face(top,[0,1,0],f.material,river?null:surfaces[f.material],true);
    const bottom=[M,'camp-aqueduct-ramp','east-aqueduct-ramp','hangar-apron'].includes(f.id);
    if(bottom)face(top.map(([x,y,z])=>[x,y-.4,z]),[0,-1,0],'wall','stone');
    for(const axis of ['x','z'])for(const side of [-1,1]){
      const alongX=axis==='x',q=alongX?(side<0?f.z0:f.z1):(side<0?f.x0:f.x1);
      const lo=alongX?f.x0:f.z0,hi=alongX?f.x1:f.z1;
      const at=(s,offset=0)=>alongX?[s,q+side*offset]:[q+side*offset,s];
      const n=alongX?[0,0,side]:[side,0,0];
      const neighbors=floors.filter(g=>g!==f&&(alongX?g.z0<=q+side*.02&&g.z1>=q+side*.02:g.x0<=q+side*.02&&g.x1>=q+side*.02));
      const cuts=[...new Set([lo,hi,...neighbors.flatMap(g=>alongX?[g.x0,g.x1]:[g.z0,g.z1]).filter(s=>s>lo&&s<hi)])].sort((a,b)=>a-b);
      for(let k=1;k<cuts.length;k++){
        const a=cuts[k-1],b=cuts[k],mid=(a+b)/2,p=at(mid),outside=at(mid,.02);
        if(neighbors.some(g=>inside(g,...outside)&&Math.abs(grade(f,...p)-grade(g,...outside))<.08))continue;
        const u=at(a),v=at(b),y0=grade(f,...u),y1=grade(f,...v);
        const deep0=bottom?y0-.4:-4.4,deep1=bottom?y1-.4:-4.4;
        face([[u[0],y0,u[1]],[v[0],y1,v[1]],[v[0],deep1,v[1]],[u[0],deep0,u[1]]],n,bottom?'wall':'cliff','stone');
        const constructed=f.material==='paving'||f.material==='tunnelStone'||f.id===N;
        if(!constructed){
          if(f.id===B)continue;
          bank(f,a,b,at,n,f.material==='riverbed'?2.32:3);
          continue;
        }
        const covered=f.material==='tunnelStone',parapet=f.id===M||f.id.includes('aqueduct')||f.id==='temple-stair';
        let h=covered?2.6:parapet?1.18:f.id===A?(alongX&&side<0?4.3:1.12):2.1;
        if(f.id===N)h=alongX&&side<0?3.05:1.4;
        const depth=parapet?.38:.5,aa=at(a,depth/2),bb=at(b,depth/2);
        wall(f.id+'-'+axis+side+'-'+a,...aa,...bb,y0,y1,h,depth,covered?'tunnelStone':'wall');
      }
    }
    // Discrete nosings describe the stairs visually. Actors follow a continuous grade.
    if(['temple-stair','aqueduct-stair','hangar-stair'].includes(f.id)){
      const n=Math.ceil(Math.abs(f.ya-f.yb)/.15),alongX=f.axis==='x';
      const lo=alongX?f.x0:f.z0,hi=alongX?f.x1:f.z1;
      for(let i=0;i<n;i++){
        const a=lo+(hi-lo)*i/n,b=lo+(hi-lo)*(i+1)/n,y=f.ya+(f.yb-f.ya)*i/n+.012;
        const shape=(s,y)=>alongX?[[s,y,f.z0],[s,y,f.z1]]:[[f.x0,y,s],[f.x1,y,s]];
        const [p,q]=shape(a,y),[r,s]=shape(b,y),[t,u]=shape(b,y+(f.yb-f.ya)/n);
        face([p,q,s,r],[0,1,0],'paving');
        face([r,s,u,t],alongX?[1,0,0]:[0,0,1],'darkStone');
      }
    }
  }

  // The water and the adjoining sediment share this shoreline in the renderer,
  // footstep mixer and collision world. The last metre fans out onto dry soil.
  const riverEdges=[];
  for(let i=0;i<=83;i++){
    const z=32+i*.5,taper=Math.max(.01,Math.min(1,(73.5-z)/5.65));
    const widening=Math.min(1,Math.max(0,(z-57)/4));
    const span=(3.62+1.35*widening+.28*Math.sin(z*.53)+.13*Math.cos(z*1.71))*taper;
    const center=54+.54*widening+.55*Math.sin((z-44)*.29)*taper;
    const f=floors.find(f=>(f.material==='riverbed'||f.material==='riverbank')&&z>=f.z0&&z<=f.z1);
    riverEdges.push([Math.max(f.x0+.035,center-span),Math.min(f.x1-.035,center+span),z,grade(f,center,z),f.x0,f.x1]);
  }
  for(let i=1;i<riverEdges.length;i++){
    const [lo,hi,z,y]=riverEdges[i-1],[Lo,Hi,Z,Y]=riverEdges[i];
    const f=floors.find(f=>(f.material==='riverbed'||f.material==='riverbank')&&(z+Z)/2>f.z0&&(z+Z)/2<f.z1);
    for(const [a,b,A,B,surface] of [[f.x0,lo,f.x0,Lo,'dirt'],[lo,hi,Lo,Hi,'water'],[hi,f.x1,Hi,f.x1,'dirt']])
      face([[a,y,z],[A,Y,Z],[B,Y,Z],[b,y,z]],[0,1,0],null,surface,true);
  }
  const descent=floors.find(f=>f.id==='river-descent'),end=riverEdges[riverEdges.length-1];
  face([[descent.x0,end[3],end[2]],[descent.x0,descent.yb,descent.z1],
    [descent.x1,descent.yb,descent.z1],[descent.x1,end[3],end[2]]],[0,1,0],null,'dirt',true);

  // The corrugated shell has a recessed service opening facing the yard.
  for(const [id,x,z,X,Z] of [['back',75,12,95,12],['left',75,12,75,25],['right',95,12,95,25],
    ['bay-left',75,25,80.5,25],['bay-right',88.5,25,95,25]])
    wall('hangar-'+id,x,z,X,Z,1,1,4.8,.25,'metalWall');
  shelters.push({min:[75,1,12],max:[95,8.45,25]});
  // Match the curved metal skin rendered by the scene, including ballistic hits.
  for(let i=0;i<20;i++){
    const x=75+i,X=x+1,roof=u=>5.8+2.65*Math.sqrt(Math.max(0,1-((u-85)/10)**2));
    face([[x,roof(x),12],[X,roof(X),12],[X,roof(X),25],[x,roof(x),25]],
      [0,-1,0],null,'metal');
  }
  box('radio-racks','propHull',[78.02,1,12.27],[81.51,2.91,12.80],'metal','metal');
  wall('expedition-blast-screen',43,18.8,49.5,18.8,1,1,2.55,.65);
  wall('trail-ruin',10.3,52.1,12.6,52.1,.464,.464,1.68,.73);
  wall('trail-ruin-return',17.65,50.6,18.9,50.6,.704,.704,1.04,.73);
  wall('temple-broken-return',7,17.4,7,23.7,3.5,3.5,3.55,.75);

  // Radial masonry surrounds the real river opening. The arch backs into
  // the deck, leaving a 3.8 m clear crown and a fully traversable riverbed.
  for(const [z0,z1] of [[38,46]]){
    const profile=(a,z,outer)=>[54+(4.06+outer)*Math.cos(a),-.62+(1.93+outer)*Math.sin(a),z];
    for(let i=0;i<17;i++){
      const a=i*Math.PI/17,b=(i+1)*Math.PI/17,m=(a+b)/2;
      face([profile(a,z0,0),profile(b,z0,0),profile(b,z1,0),profile(a,z1,0)],
        [-Math.cos(m),-Math.sin(m),0],'tunnelStone','stone');
      for(const [z,sign] of [[z0,-1],[z1,1]]){
        const p=profile(a,z+sign*.18,0),q=profile(b,z+sign*.18,0);
        const r=profile(a,z+sign*.18,.40),s=profile(b,z+sign*.18,.40);
        face([p,q,s,r],[0,0,sign],'paving','stone',false,.83+(i%3)*.08);
        face([r,s,[s[0],1.6,s[2]],[r[0],1.6,r[2]]],[0,0,sign],'wall','stone');
      }
    }
    shelters.push({min:[50,-2.6,z0],max:[58,1.6,z1]});
  }
  wall('aqueduct-west-pier',50,45.925,52.18,45.925,-2.5,-2.5,4.12,.65);
  wall('aqueduct-east-pier',55.82,45.925,58,45.925,-2.5,-2.5,4.12,.65);

  // Keyed limestone gateways mark the transitions into Short and Long.
  function gateway(id,x,y,z,axis,span) {
    const radius=span/2,depth=.72,band=.38,spring=2.15;
    const p=(s,h,d)=>axis==='x'?[x+s,y+h,z+d]:[x+d,y+h,z+s];
    for(const sign of [-1,1]){
      const s=sign<0?-radius-band:radius,a=p(s,0,0),b=p(s+band,0,0);
      wall(id+'-jamb-'+sign,a[0],a[2],b[0],b[2],y,y,spring,depth);
    }
    const normal=(s,h,d)=>axis==='x'?[s,h,d]:[d,h,s];
    const point=(a,r,d)=>p((radius+r)*Math.cos(a),spring+(1.04+r)*Math.sin(a),d);
    for(let i=0;i<13;i++){
      const a=i*Math.PI/13,b=(i+1)*Math.PI/13,m=(a+b)/2;
      const shade=.82+.09*(i%3);
      for(const d of [-depth/2,depth/2])face([point(a,0,d),point(b,0,d),point(b,band,d),point(a,band,d)],
        normal(0,0,Math.sign(d)),'paving','stone',false,shade);
      for(const r of [0,band]){
        const side=r?1:-1;
        face([point(a,r,-depth/2),point(b,r,-depth/2),point(b,r,depth/2),point(a,r,depth/2)],
          normal(side*Math.cos(m),side*Math.sin(m),0),'wall','stone');
      }
    }
  }
  gateway('north-camp-gate',41.5,1,22,'x',4.05);
  gateway('long-ruined-gate',38,0,87.5,'z',4.5);

  // The east nave follows both ramps. Springers stay above 2.60 m even
  // at the edges, where two escorts can pass side by side.
  for(const f of floors.filter(f=>['hangar-stair',E,'tunnel-mouth'].includes(f.id))){
    const spring=2.6,rise=1.25,point=(a,z,r)=>[83+(4+r)*Math.cos(a),grade(f,83,z)+spring+(rise+r)*Math.sin(a),z];
    for(let i=0;i<14;i++){
      const a=i*Math.PI/14,b=(i+1)*Math.PI/14,m=(a+b)/2;
      for(const r of [0,.3]){
        const sign=r?1:-1;
        face([point(a,f.z0,r),point(b,f.z0,r),point(b,f.z1,r),point(a,f.z1,r)],
          [sign*Math.cos(m),sign*Math.sin(m),0],r?'cliff':'tunnelStone','stone',false,.94+.06*(i%2));
      }
      for(const z of [36,84])if(z===f.z0||z===f.z1)
        face([point(a,z,0),point(b,z,0),point(b,z,.3),point(a,z,.3)],[0,0,z===36?-1:1],'paving','stone');
    }
    shelters.push({min:[79,Math.min(f.ya,f.yb),f.z0],max:[87,Math.max(f.ya,f.yb)+spring+rise,f.z1]});
  }
  for(const f of floors.filter(f=>f.id.startsWith('undercroft'))){
    const roof=[[f.x0,f.z0],[f.x0,f.z1],[f.x1,f.z1],[f.x1,f.z0]].map(([x,z])=>[x,grade(f,x,z)+2.6,z]);
    face(roof,[0,-1,0],'tunnelStone','stone');
    shelters.push({min:[f.x0,Math.min(f.ya,f.yb),f.z0],max:[f.x1,Math.max(f.ya,f.yb)+2.6,f.z1]});
  }

  function canopyPosts(id,x,y,z,w,h,d){
    for(const sx of [-1,1])for(const sz of [-1,1]){
      const u=x+sx*w/2,v=z+sz*d/2;
      box(id+'-leg-'+sx+sz,'propHull',[u-.038,y,v-.038],[u+.038,y+h,v+.038],'wood','wood');
    }
  }
  function prop(id,kind,x,y,z,w,h,d,yaw=0){
    props.push({id,kind,position:[x,y,z],size:[w,h,d],yaw});
    const surface=({pillar:'stone',crate:'wood',sandbag:'dirt',tent:'wood',door:'wood'})[kind];
    if(kind==='tent'){
      canopyPosts(id,x,y,z,w,h-.73,d);
      shelters.push({min:[x-w/2,y,z-d/2],max:[x+w/2,y+h,z+d/2]});
    }else if(kind==='door'){
      const c=Math.cos(yaw),s=Math.sin(yaw);
      const rotated=(u,v)=>[x+u*c+v*s,y,z-u*s+v*c];
      const base=[rotated(-w/2,-d/2),rotated(-w/2,d/2),rotated(w/2,d/2),rotated(w/2,-d/2)];
      const cap=base.map(([x,y,z])=>[x,y+h,z]);
      for(let i=0;i<4;i++){
        const j=(i+1)%4,p=base[i],q=base[j];
        face([p,q,cap[j],cap[i]],[(p[0]+q[0])/2-x,0,(p[2]+q[2])/2-z],null,surface);
      }
      face(cap,[0,1,0],null,surface);
      face(base,[0,-1,0],null,surface);
    }else box(id,'propHull',[x-w/2,y,z-d/2],[x+w/2,y+h,z+d/2],kind,surface);
  }
  for(const [i,[x,z,h]] of [[9,18.7,4.7],[18,18.7,3.5],[27.5,19.4,4.4],[9,34.9,3.7],[26.7,34.4,2.45],[23.5,27,3.8]].entries())
    prop('temple-column-'+i,'pillar',x,3.5,z,1.22,h,1.22);
  for(const [i,[x,y,z,w,h,d]] of [[12.1,3.5,21,2.3,1.25,1.6],[19.4,3.5,33.7,1.55,1.7,1.5],[28.6,3.5,24,1.5,1.4,1.6],
    [41.9,1,13.5,2.2,1.35,1.6],[78.7,1,17.5,2.5,1.95,1.8],[92.4,1,20.6,1.7,2.2,2.1],
    [74.8,1,30.7,2,1.45,2],[92.3,1,32.6,2.2,1.45,2],[42,0,92.8,2,1.2,1.5],[22.3,0,72.7,1.85,1.4,1.5]].entries())
    prop('jungle-supply-'+i,'crate',x,y,z,w,h,d);
  for(const [i,[x,y,z,w,d]] of [[51,1,9.6,3.5,1.1],[41.2,1,16.8,2.3,1.15],[90.6,1,27.5,4.4,1.25],
    [78,1,33.7,3.25,1],[63.5,0,86.5,2.4,1.1]].entries())
    prop('expedition-sandbags-'+i,'sandbag',x,y,z,w,1.14,d);
  for(const [i,[x,y,z,w,h,d]] of [[41.9,0,88.5,4.6,3.0,3.65],[59.8,0,86.8,4.5,2.95,3.1],
    [12.2,3.5,20.8,4.7,3.35,3.9],[42.3,1,13.35,4,3.1,3.25]].entries())
    prop('camp-canopy-'+i,'tent',x,y,z,w,h,d);
  canopyPosts('temple-textile-north',23.25,3.5,18.55,5.1,3.09,3.65);
  for(const s of [-1,1]){
    const yaw=s*24*Math.PI/180,d=2.05;
    prop('aqueduct-timber-leaf-'+s,'door',54+s*2.30+Math.sin(yaw)*d/2,-2.5,
      46.22+Math.cos(yaw)*d/2,.26,2.87,d,yaw);
  }

  const anchors={[N]:[46,1,14],[S]:[52,0,89],[A]:[16,3.5,24],[B]:[84,1,22],[W]:[14.8,0,60],
    [K]:[41,.5,29],[M]:[51,2,41],[R]:[54,-2.5,43],[C]:[66.5,1,21],[E]:[83,-2,57]};
  const zones=[
    [N,'North Expedition Camp',38,6,54,22,1,9],[S,'South Clearing & Extraction',38,84,66,96,0,8],
    [A,'Temple Terrace',6,16,30,38,3.5,12],[B,'Signal Hangar',72,12,96,36,1,10],
    [W,'Long A · Red-Dirt Trail',6,38,38,91,0,7],[K,'Temple Steps',30,22,44,38,.5,7],
    [M,'Mid · Stone Aqueduct',38,38,66,46,1.6,9],[R,'River Gorge',42,32,61,84,-3,1.5],
    [C,'North Jungle Path',54,14,72,38,1,9],[E,'East Temple Tunnels',70,32,87,84,-2.5,3.5]
  ].map(([id,name,x,z,X,Z,minY,maxY])=>({id,name,min:[x,z],max:[X,Z],minY,maxY,anchor:anchors[id]}));
  const connections=[];
  function link(from,to,...via){connections.push({from,to,via});}
  link(N,K,[42.3,1,17.8],[41.6,1,19.7],[41,1,22],[41,.5,26]);
  link(K,A,[39,.5,29],[30,3.5,29],[21,3.5,29]);
  link(N,M,[50.9,1,16.6],[50.6,1,22],[50.8,2,38]);
  link(N,C,[53,1,18],[62,1,18]);
  link(C,B,[71.7,1,26],[77,1,27.5],[84.2,1,26]);
  link(M,C,[61.7,2,41],[63,2,38],[63,1,28],[66,1,26]);
  link(M,K,[41.6,2,40],[41.5,2,38],[41.5,.5,32]);
  link(S,W,[37,0,87],[23,0,87],[22.5,0,82],[20.4,0,72],[15.8,0,71.8],[15,0,65]);
  link(W,A,[14.8,0,55],[15.7,1.6,45],[16.5,3.5,38],[16,3.5,30]);
  link(S,R,[53.5,0,84],[53.5,-2.5,70],[54,-2.5,59]);
  link(R,M,[54,-2.5,47],[53,-2.5,60],[51,-2.5,64.5],[45,-2.5,64.5],[45,-2.5,61],[45,2,46],[45,2,41]);
  link(R,E,[54,-2.5,35],[58,-2.5,35],[70,-2,35],[73,-2,35],[73,-2,49.9],[81,-2,49.9]);
  link(S,E,[66,0,88],[82.5,0,88],[82.5,0,84],[82.5,-2,71]);
  link(E,B,[83,-2,48],[83,1,36],[83.5,1,26]);
  const spawns={MRC:[[44,1,13.2],[46.7,1,14],[46,1,10.7],[41.7,1,20.4],[47.9,1,12.1]],
    OPS:[[51,0,87],[53.5,0,88.3],[44.7,0,89.9],[63.2,0,89.2],[52.4,0,93.2]]};
  const vec=([x,y,z])=>({x,y,z}),volume=(min,max)=>({min:vec(min),max:vec(max)});
  const buyZones={MRC:[volume([38,.9,6],[54,3.3,22])],OPS:[volume([38,-.1,84],[66,2.3,96])]};
  const hangarHostages=[anchors[B],[86.4,1,22.4],[82,1,19.8],[85.2,1,19.3]];
  const hostages=[anchors[A],hangarHostages[0],[22.4,3.5,22.2],hangarHostages[1]];
  const rescueGoal=[52,0,91],rescueZones=[volume([45,-.1,88],[59,2.2,96])];
  const siteGoals={A:[17,3.5,26],B:[86,1,21]},sites={A:volume([13,3.4,21.8],[21,5.8,31]),B:volume([81,.9,17],[90,3.3,24.5])};
  const chokes={west:[14.6,.48,52],exit:[80.3,-.30,41.2],mid:anchors[M]};
  return {floors,faces,boxes,walls,banks,riverEdges,props,shelters,grade,zones,anchors,connections,spawns,hostages,hangarHostages,rescueGoal,
    rescueZones,buyZones,sites,siteGoals,chokes,ramps:floors.filter(f=>f.ya!==f.yb)};
}

function addCanopyCollision(physics,layout) {
  const triangles=new Map();
  function polygon(points,normal,surface,cap=false) {
    if(!triangles.has(surface))triangles.set(surface,[]);
    const vertices=triangles.get(surface);
    for(let i=1;i+1<points.length;i++){
      const a=points[0],b=points[i],c=points[i+1];
      const [ux,uy,uz]=b.map((v,j)=>v-a[j]),[vx,vy,vz]=c.map((v,j)=>v-a[j]);
      const dot=(uy*vz-uz*vy)*normal[0]+(uz*vx-ux*vz)*normal[1]+(ux*vy-uy*vx)*normal[2];
      const p=dot>=0?b:c,q=dot>=0?c:b;
      vertices.push(...a,...p,...q);
      if(cap&&(uz*vx-ux*vz)*(dot>=0?1:-1)>0){
        for(const [x,y,z] of [a,q,p])vertices.push(x,y+.035,z);
      }
    }
  }
  for(const f of layout.faces)if(f.surface)polygon(f.points,f.normal,f.surface,!f.walkable);
  for(const {id,min,max,surface} of layout.boxes){
    physics.addBox(min,max,{surface,tag:id});
    const [x,,z]=min,[X,Y,Z]=max,y=Y+.035;
    polygon([[x,y,z],[X,y,z],[X,y,Z],[x,y,Z]],[0,-1,0],surface);
  }
  for(const [surface,vertices] of triangles)
    physics.addTriangles(Float32Array.from(vertices),Uint32Array.from({length:vertices.length/3},(_,i)=>i),surface);
  physics.build();
  const point=([x,y,z])=>({x,y,z});
  return {crates:layout.boxes.filter(b=>b.material==='crate').map(b=>({min:point(b.min),max:point(b.max)}))};
}

export { addCanopyCollision, createCanopyLayout };
