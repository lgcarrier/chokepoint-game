
// The southern curtain stands on one fractured formation. All three surveyed
// parapets share a continuous cross-section where the yard turns the corner.
function createSandstoneScarpTerrain(layout) {
  const rims=layout.scarps,west=rims.find(r=>r.id==='yard-west').points;
  const yard=rims.find(r=>r.id==='yard-south').points,spawn=rims.find(r=>r.id==='spawn-south').points;
  const unit=v=>Math.max(0,Math.min(1,v));
  const smooth=t=>{const v=unit(t);return v*v*(3-2*v);};
  const towers=layout.props.filter(p=>p.kind==='tower'&&p.position[2]>85);
  const corners=[],sections=[];
  function corner(p,nx,nz) {corners.push({x:p[0],z:p[1],nx,nz});}
  corner([west[0][0],west[0][1]-5],-1,0);
  west.slice(0,-1).forEach(p=>corner(p,-1,0));
  corner(west[west.length-1],-Math.SQRT1_2,Math.SQRT1_2);
  yard.slice(1).forEach(p=>corner(p,0,1));
  // The unfortified saddle runs back to the actual supply passage at z91.
  const gap0=yard[yard.length-1][0],gap1=spawn[0][0];
  corner([gap0+.6,91.7],0,1);
  corner([gap1-.8,91.1],0,1);
  spawn.forEach(p=>corner(p,0,1));
  const end=spawn[spawn.length-1];
  corner([end[0]+5,end[1]-.7],0,1);
  let distance=0;
  for(let i=1;i<corners.length;i++){
    const a=corners[i-1],b=corners[i],len=Math.hypot(b.x-a.x,b.z-a.z);
    const n=Math.ceil(len/1.55);
    for(let j=0;j<n;j++){
      const t=j/n,nx=a.nx+t*(b.nx-a.nx),nz=a.nz+t*(b.nz-a.nz),d=Math.hypot(nx,nz);
      sections.push({x:a.x+t*(b.x-a.x),z:a.z+t*(b.z-a.z),nx:nx/d,nz:nz/d,s:distance+t*len});
    }
    distance+=len;
  }
  sections.push({...corners[corners.length-1],s:distance});
  // The cap widens into a rock pedestal under each tower, sized from its
  // actual footprint. A sliver of soil buries the bottom course.
  function pedestal(x,z,nx,nz){
    let widest=0;
    for(const p of towers){
      let near=0,far=12;
      for(const [v,n,c,r] of [[x,nx,p.position[0],p.size[0]/2],[z,nz,p.position[2],p.size[2]/2]]){
        const lo=c-r-.90,hi=c+r+.90;
        if(Math.abs(n)<.001){if(v<lo||v>hi)far=-1;}
        else {
          const u=(lo-v)/n,w=(hi-v)/n;
          near=Math.max(near,Math.min(u,w));far=Math.min(far,Math.max(u,w));
        }
      }
      if(near<=far)widest=Math.max(widest,far+.40);
    }
    return widest;
  }
  function crestDepth(s){return 6.38+.88*Math.sin(s*.138)+.68*Math.cos(s*.315+.42);}
  function details(s){return .50+.27*Math.sin(s*.59)+.23*Math.sin(s*1.41+.63);}
  for(const q of sections){
    const {s,x,z,nx,nz}=q,v=details(s),joint=Math.sin(s*.83+1.09),broad=Math.sin(s*.31-.28);
    const endWeight=smooth(s/4.8)*smooth((distance-s)/4.8);
    const inset=x>gap0&&x<gap1;
    const pad=pedestal(x,z,nx,nz);
    const seam=Math.max(...[8.7,17.2,29.8,37.7,50.2,64,70.8,82.6,94.9].map(
      jointAt=>1-smooth(Math.abs(s-jointAt)/1.65)));
    // At the overlooks the sandstone breaks off immediately under the low
    // sill. The ends of the adjacent, less-eroded beds project into the
    // ravine so a player can see their fractured side faces across each cut.
    const bay=(lo,hi,taper)=>smooth((x-lo)/taper)*smooth((hi-x)/taper);
    const inlet=nz>.9&&!pad?Math.max(bay(14.0,22.1,2.1),bay(24.7,29.0,1.25),bay(46.5,54.3,1.8)):0;
    const spur=nz>.9&&!pad?Math.max(bay(21.55,25.2,1.42),bay(53.42,57.33,1.42)):0;
    const width=Math.max(.56,.94+1.15*v+.54*broad-.83*seam)*(inset?.54:1);
    const lip=Math.max(pad,(1-inlet)*width+inlet*.29+3.05*spur);
    const depth=crestDepth(s)*endWeight+.38*(1-endWeight);
    const tip=.58+1.12*v-.88*seam;
    const sample=(d,h,slip=0)=>[x+nx*d+nz*slip,h,z+nz*d-nx*slip];
    const run=(d,h,k)=>sample(d,h,Math.min(1,Math.abs(nx*nz)*4+.40)*Math.sin(.63*s+k)*.36*endWeight);
    q.depth=depth;q.lip=lip;q.pad=pad;q.spur=spur;q.yardGap=inset;
    q.rows=[
      sample(-.04,-.025),
      sample(lip*.54,-.056-.035*v-.28*inlet),
      sample(lip,-.10-(pad?.013:.12)*v-(pad?0:.31*seam)-.73*inlet),
      run(Math.max(.24,lip+.14-.24*seam),-depth*(.15+.023*joint+.055*seam+.09*inlet),.4),
      run(Math.max(.18,lip-.27-.30*v),-depth*(.26+.035*broad+.11*inlet),.7),
      run(lip+.33+tip,-depth*(.29+.042*broad),1),
      run(lip+.18+tip,-depth*(.52+.055*joint),1.4),
      run(lip+.60+tip,-depth*(.66+.035*broad),2),
      run(lip+1.68+tip+.56*broad,-depth*(.70+.055*broad),2.6),
      run(lip+2.18+tip+.49*joint,-depth*.92,3),
      run(lip+4.6+.80*v,-depth-.59,3.4),
    ];
  }
  // Depress the exterior sand beneath the bluff. Several metres of rubble
  // floor pass before the far bank rises to the surrounding desert/groves.
  function cut(x,z,height){
    if(x>91||z<46||x< -27||z>125)return height;
    let best=Infinity,index=0,t=0;
    for(let i=1;i<sections.length;i++){
      const a=sections[i-1],b=sections[i],dx=b.x-a.x,dz=b.z-a.z;
      const u=unit(((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz));
      const ex=x-a.x-u*dx,ez=z-a.z-u*dz,d=ex*ex+ez*ez;
      if(d<best){best=d;index=i;t=u;}
    }
    const a=sections[index-1],b=sections[index],mix=(u,v)=>u+t*(v-u);
    const sx=mix(a.x,b.x),sz=mix(a.z,b.z),nx=mix(a.nx,b.nx),nz=mix(a.nz,b.nz);
    const outward=(x-sx)*nx+(z-sz)*nz;
    if(outward< -3.2)return height;
    let gap=Math.sqrt(best),s=mix(a.s,b.s),width=mix(a.lip,b.lip),depth=mix(a.depth,b.depth);
    const alluvium=smooth((gap-5.8)/6);
    if(alluvium>0){
      // At the cliff foot the sand follows the individual rock sections.
      // Across the channel the slope follows the average bedding line.
      // A nearest-section change here would crease the sand between spurs.
      let sum=0,radii=0,lips=0,depths=0,stations=0;
      for(let i=1;i<sections.length;i++){
        const q=sections[i],radius=Math.hypot(x-q.x,z-q.z);
        const w=(q.s-sections[i-1].s)*Math.exp((best-radius*radius)/52);
        sum+=w;radii+=w*radius;lips+=w*q.lip;depths+=w*q.depth;stations+=w*q.s;
      }
      const blend=(local,total)=>local+alluvium*(total/sum-local);
      gap=blend(gap,radii);width=blend(width,lips);depth=blend(depth,depths);s=blend(s,stations);
    }
    const heel=width+5.6;
    const inside=smooth((outward+3.2)/3.8);
    const far=smooth((heel+14.5-gap)/11.2);
    const ends=smooth((s+2.2)/5.5)*smooth((distance-s+2.2)/5.5);
    const bed=-depth+.16*Math.sin(.53*x+.35*z)+.18*Math.cos(.27*z-.43*x);
    return Math.min(height,height+(bed-height)*inside*far*ends);
  }
  function draw(kit,mesher){
    const {face}=mesher;
    for(let i=1;i<sections.length;i++){
      const a=sections[i-1],b=sections[i],r=a.rows,v=b.rows,s=(a.s+b.s)*.5;
      const nearCap=[0,1,0],front=[a.nx+b.nx,.34,a.nz+b.nz];
      for(let j=1;j<r.length;j++){
        const ledge=j===5||j===8,cap=j<=2,rubble=j===10;
        const grain=.063*Math.sin(s*.64+j*.78)+.047*Math.sin(s*2.13);
        const mineral=cap?.96:rubble?.79:ledge?.77:.57+.085*Math.sin(s*.21+j*.73);
        const exposedCap=j===2&&Math.sin(s*.45+.6)+.40*Math.sin(s*1.39)>-.20;
        const material=(cap&&!exposedCap)||rubble?kit.sand:kit.cliff,normal=cap||ledge||rubble?nearCap:front;
        face(material,[r[j-1],v[j-1],v[j]],normal,mineral+grain);
        face(material,[r[j-1],v[j],r[j]],normal,mineral+grain*.55+.025);
      }
      if((a.yardGap||b.yardGap)&&a.x>=gap0&&b.x<=gap1){
        face(kit.sand,[[a.x,-.027,90.9],[b.x,-.027,90.9],v[0],r[0]],nearCap,.96);
      }
    }
    // Split talus blocks have sheared flat heads with a couple of broad
    // inclined fracture planes. Different proportions separate fallen plates,
    // upright wedges and small scree without allocating another material.
    function block(p,along,across,h,angle,seed,shade){
      const ct=Math.cos(angle),st=Math.sin(angle),n=5+seed%3;
      const pt=(u,y,v)=>[p[0]+ct*u-st*v,p[1]+y,p[2]+st*u+ct*v];
      const foot=[],mid=[],head=[];
      for(let i=0;i<n;i++){
        const a=(i+.10*Math.sin(seed+i*2.3))*2*Math.PI/n;
        const u=along*Math.cos(a)*(1+.15*Math.cos(i*4.6+seed)),v=across*Math.sin(a)*(1+.15*Math.sin(i*1.9+seed));
        foot.push(pt(u*.84,-h*.55,v*.90));mid.push(pt(u,h*(.29+.12*Math.sin(a+seed)),v));
        head.push(pt(u*.65-along*.15,h*(.72+.24*Math.cos(a+.6)),v*.68));
      }
      const peak=pt(-along*.26,h,across*.11);
      for(let i=0;i<n;i++){
        const j=(i+1)%n,norm=[mid[i][0]+mid[j][0]-2*p[0],.24,mid[i][2]+mid[j][2]-2*p[2]];
        face(kit.cliff,[foot[i],foot[j],mid[j],mid[i]],norm,shade*.84);
        face(kit.cliff,[mid[i],mid[j],head[j]],norm,shade);
        face(kit.cliff,[mid[i],head[j],head[i]],norm,shade+.04);
        face(kit.cliff,[head[i],head[j],peak],[0,1,0],shade+.13);
      }
    }
    let seed=3856;
    const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
    const blend=(a,b,t)=>a.map((v,k)=>v+t*(b[k]-v));
    for(const target of [23.25,55.35]){
      const q=sections.reduce((best,q)=>q.spur>.6&&(!best||Math.abs(q.x-target)<Math.abs(best.x-target))?q:best,null);
      if(q){
        const p=blend(q.rows[4],q.rows[5],.78);
        block(p,1.14,.74,1.17,Math.atan2(-q.nx,q.nz)+.26,Math.floor(target),.84);
      }
    }
    for(let i=3;i<sections.length-3;i+=2){
      const a=sections[i],b=sections[i+1];
      if(a.depth<3)continue;
      const az=Math.atan2(-a.nx,a.nz);
      if(i%4===3&&!a.pad&&!b.pad&&a.lip>1.20){
        const p=blend(blend(a.rows[1],a.rows[2],.71),blend(b.rows[1],b.rows[2],.66),.56);
        block(p,.46+.49*rand(),.24+.17*rand(),.19+.22*rand(),az+(rand()-.5)*.48,i+8,.81);
      }
      // Fallen slabs catch on alternate terraces. The deep joint behind each
      // slab stays visible when looking down from the parapet.
      const bed=i%4===1?8:5;
      const ledge=blend(blend(a.rows[bed-1],a.rows[bed],.63),blend(b.rows[bed-1],b.rows[bed],.58),.43);
      if(rand()>.22)block(ledge,.56+rand()*.86,.28+rand()*.43,.33+rand()*.68,az+(rand()-.5)*1.2,i,.64+rand()*.12);
      for(let j=0;j<3+Math.floor(3*rand());j++){
        const t=rand(),p=blend(a.rows[10],b.rows[10],t);
        const push=1.06+rand()*2.86;
        p[0]+=a.nx*push;p[2]+=a.nz*push;
        p[1]=cut(p[0],p[2],-.10)-.06;
        const r=j===0?.67+rand()*.82:.13+rand()*.53;
        block(p,r,r*(.48+.55*rand()),r*(.42+.61*rand()),az+rand()*2.6,i+j,.64+rand()*.19);
      }
    }
    // Across the dry channel, resistant beds stand proud of the far bank in
    // a few headlands. Their sandy backs join the dunes; only the breached,
    // fort-facing side exposes the jointed strata.
    const headlands=[
      [17.4,114.3,5.6,3.05,1.63,-.24], [23.8,113.5,3.4,2.24,.85,.29],
      [44.2,115.1,5.1,2.92,1.50,-.23], [51.1,114.3,4.3,2.48,2.18,.18],
      [-10.7,83.4,4.0,2.75,1.35,1.18]
    ];
    headlands.forEach(([cx,cz,rx,rz,top,angle],index)=>{
      const n=11,cs=Math.cos(angle),sn=Math.sin(angle),rings=[[],[],[],[],[],[]],phase=4.31*index;
      for(let j=0;j<n;j++){
        const t=(j+.16*Math.sin(j*3.31+phase))*2*Math.PI/n;
        const irregular=.92+.15*Math.cos(j*1.97+phase),u=rx*irregular*Math.cos(t),v=rz*irregular*Math.sin(t);
        const dx=cs*u-sn*v,dz=sn*u+cs*v,crest=top+.23*Math.sin(j*2.3+phase)-.085*u;
        const inward=unit(.54-(index===4?-dx:dz)*.22);
        const foot=cut(cx+dx*1.17,cz+dz*1.17,-.08)-.48;
        const gap=crest-foot;
        for(const [k,w,h] of [[0,1.22,foot],[1,1.04,foot+gap*.38],[2,.85,foot+gap*.48],
          [3,.96,foot+gap*.56],[4,.80,crest-.42],[5,.64,crest]]){
          const taper=w+(1-inward)*(.18-.03*k);
          rings[k].push([cx+taper*dx+(k*.075),h,cz+taper*dz+(k*.07)]);
        }
      }
      for(let k=1;k<rings.length;k++)for(let j=0;j<n;j++){
        const next=(j+1)%n,a=rings[k-1],b=rings[k],normal=[a[j][0]+a[next][0]-2*cx,.35,a[j][2]+a[next][2]-2*cz];
        const shade=.67+.05*Math.sin(phase+j*3.22+k*.63)+(k===3?.11:0);
        face(kit.cliff,[a[j],a[next],b[next]],normal,shade);
        face(kit.cliff,[a[j],b[next],b[j]],normal,shade+.025);
      }
      const rim=rings[5],crown=[cx+.38,top+.27,cz+.43];
      for(let i=0;i<n;i++)
        face(i%4===1?kit.cliff:kit.sand,[rim[i],rim[(i+1)%n],crown],[0,1,0],.91);
    });
  }
  return {cut,draw};
}

export { createSandstoneScarpTerrain };
