
// Continuous eroded island rim. The sea and rock mesh share the exact
// waterline, including the narrow inlets beside the western cypress walk.
function cloisterShoreline(){
  const anchors=[[8,3],[27,-1],[40,-6],[56,-4],[76,1],[96,6],[102,16],[103,32],[98,44],[98,63],[99.6,79],[97.4,88.7],[92.7,96.8],[78.6,100.8],[67,103],[43,104],[30,100],[15,94],[5,85],[.3,72],[-2,58],[.8,44],[-.8,29],[1,17]];
  const result=[];
  for(let i=0;i<anchors.length;i++){
    const [x,z]=anchors[i],[u,v]=anchors[(i+1)%anchors.length],dx=u-x,dz=v-z;
    const n=Math.ceil(Math.hypot(dx,dz)/2.05),l=Math.hypot(dx,dz);
    for(let j=0;j<n;j++){
      const t=j/n,jag=Math.sin(Math.PI*t)*(.45*Math.sin(j*8.7+i)+.37*Math.sin(j*1.61+i*3.6));
      result.push([x+dx*t+dz/l*jag,z+dz*t-dx/l*jag]);
    }
  }
  return result;
}

function buildCloisterCoast(G,layout,kit,draw,helpers){
  const {polygon}=draw,{cub,roof,windowBay,place}=helpers;
  const shore=cloisterShoreline(),layers=[[-9.2,-.34],[-7.8,0],[-6.4,.35],[-4.64,.70],[-2.82,1.0],[-1.42,1.65],[-.25,2.22]];
  function sample(i,j){
    const [x,z]=shore[(i+shore.length)%shore.length],nx=(50-x),nz=(49-z),l=Math.hypot(nx,nz);
    const [h,s]=layers[j],wave=j===1?0:.27*Math.sin(i*.28+j)+.32*Math.sin(i*.67-j*.43);
    const taper=s+(j===1?0:.42*Math.sin(i*2.14+j*.8));
    return [x+nx/l*taper,h+wave,z+nz/l*taper];
  }
  for(let i=0;i<shore.length;i++){
    const ni=(i+1)%shore.length,[x,z]=shore[i],n=[x-50,.17,z-49];
    for(let j=1;j<layers.length;j++){
      const a=sample(i,j),b=sample(ni,j),c=sample(ni,j-1),d=sample(i,j-1);
      const shade=.69+.24*Math.sin(i*2.3+j*3.81)**2;
      polygon(kit.cliff,[a,b,c],n,shade);polygon(kit.cliff,[a,c,d],n,shade*.94);
      if(j===4&&i%5===0){
        const q=sample(i,j),r=sample(ni,j);
        polygon(kit.moss,[q,r,[q[0]+.12,.57*q[1]+.43*d[1],q[2]+.18]],n,.77);
      }
    }
    const a=sample(i,6),b=sample(ni,6);
    // The rock shelf stops beneath the playable undercroft. At its edges the
    // shallow soil and rock lip are above sea level, including the cypress walk.
    const inner=p=>[50+(p[0]-50)*.94,-.44,49+(p[2]-49)*.94];
    polygon(kit.gravel,[a,b,inner(b),inner(a)],[0,1,0],.81);
    const bed=p=>[p[0],-5.05,p[2]];
    polygon(kit.cliff,[inner(a),inner(b),bed(inner(b)),bed(inner(a))],n,.74);
    polygon(kit.cliff,[bed(inner(a)),bed(inner(b)),[50,-5.05,49]],[0,1,0],.73);
  }
  // Limestone scree has flat beds and broken corners at the toe of the cliff.
  const rock=new G.THREE.Mesh(new G.THREE.IcosahedronGeometry(1,0),kit.cliff);
  for(let i=0;i<shore.length;i++){
    const [x,z]=shore[i],wave=Math.sin(i*2.71),l=Math.hypot(x-50,z-49);
    const cluster=Math.sin(.29*i)+.55*Math.sin(1.13*i);
    if(cluster<-.41)continue;
    for(let j=0;j<(cluster>.44?4:1);j++){
      const s=(.39+1.1*wave*wave)*(.97+.31*cluster)/(1+.37*j);
      const out=.8+1.1*Math.sin(i*2.1)**2+.54*j,off=Math.sin(i+j*2.78)*1.47;
      rock.position.set(x+((x-50)*out+(z-49)*off)/l,-7.86+.25*wave,z+((z-49)*out-(x-50)*off)/l);
      rock.rotation.set(.36*Math.sin(i),.5*i+j,.6*Math.cos(i*1.6+j));
      rock.scale.set(s*1.43,s*(.48+.24*wave),s);draw.model(rock);
    }
  }
  rock.geometry.dispose();
  // The background abbey and gatehouse wings occupy unplayable ground.
  // Trim, stone window surrounds and timber soffits also appear on these facades.
  function house(id,x0,z0,x1,z1,base,eave,ridge,axis){
    const x=(x0+x1)/2,z=(z0+z1)/2,w=x1-x0,d=z1-z0;
    cub(kit.plaster,x,base,z,w,eave-base,d);
    cub(kit.darkStone,x,base,z,w+.075,.35,d+.075);
    cub(kit.limestone,x,eave-.30,z,w+.11,.17,d+.11);
    cub(kit.limestone,x,eave-.13,z,w+.26,.15,d+.26);
    roof({id,x0,z0,x1,z1,eave,ridge,axis},false);
    for(const sign of [-1,1]){
      const nx=Math.max(1,Math.floor(w/4.0)),nz=Math.max(1,Math.floor(d/4.3));
      for(let i=0;i<nx;i++)windowBay('z',x0+(i+.5)*w/nx,eave-2.8,sign<0?z0:z1,sign,1.02,1.50,i%3===0);
      for(let i=0;i<nz;i++)windowBay('x',sign<0?x0:x1,eave-2.65,z0+(i+.5)*d/nz,sign,.76,1.38,false);
      for(const xx of [x0+.22,x1-.22]){
        const levels=Math.floor((eave-base)/.57);
        for(let j=1;j<levels;j++)cub(kit.limestone,xx,base+.57*j-.04,z+sign*(d/2+.012),j%2===0?.56:.88,.46,.078,.90+.08*(j%2));
      }
    }
  }
  // Grade the land behind the playable walls, following the actual bend and
  // leaving the lower cistern, true stairs and vaulted cross-passage open.
  // Earcut handles the inward corners around the stairs and the long west wing.
  function terrace(rim,grade,finish=kit.gravel){
    const shape=rim.map(([x,z])=>new G.THREE.Vector2(x,z));
    const pts=rim.map(([x,z])=>[x,grade(x,z),z]);
    for(const [i,j,k] of G.THREE.ShapeUtils.triangulateShape(shape,[]))polygon(finish,[pts[i],pts[j],pts[k]],[0,1,0],.95);
    for(let i=0;i<pts.length;i++){
      const a=pts[i],b=pts[(i+1)%pts.length];
      polygon(kit.cliff,[a,b,[b[0],-5.0,b[2]],[a[0],-5.0,a[2]]],[a[2]-b[2],0,b[0]-a[0]],.82);
    }
  }
  const westGrade=(x,z)=>Math.max(-.08,1.85-(z-38)*.076);
  terrace([[19.23,38.1],[30.1,38.1],[30.1,30.25],[37.72,30.25],[37.72,33.71],[35.70,33.71],
    [35.70,50.23],[40.70,50.23],[40.70,73.25],[47.7,73.25],[47.7,83.74],[30.20,83.74],
    [24.24,73.92],[18.29,64.9],[13.8,54.93],[14.3,46]],westGrade);
  terrace([[6.1,15.75],[6.1,9.1],[20,4],[32,-2],[56,-2],[67,1],[73.1,8.5],[89.9,8.7],[92,11.7],
    [72.7,11.7],[72.7,13.7],[56.25,13.7],[56.25,5.7],[37.75,5.7],[37.75,16],[30.25,16]],()=>.03);
  terrace([[30.25,16.15],[37.72,16.15],[37.72,21.85],[43.72,21.85],[43.72,22.15],[37.72,22.15],
    [37.72,23.72],[30.25,23.72]],()=>1.8);
  terrace([[30.25,30.28],[37.67,30.28],[37.67,33.70],[35.7,33.70],[35.7,37.7],[30.25,37.7]],()=>1.04);
  terrace([[54.28,22.27],[56.28,22.27],[56.28,21.27],[64.7,21.27],[64.7,25.7],[59.7,25.7],[59.7,33.70],[54.28,33.70]],()=>1.42);
  terrace([[66.28,30.28],[72.72,30.28],[72.72,36.28],[77.7,36.28],[77.7,55.7],[61.32,55.7],
    [61.32,50.28],[66.28,50.28]],()=>1.35);
  terrace([[61.30,62.28],[77.72,62.28],[77.72,83.7],[57.32,83.7],[57.32,73.30],[61.30,73.30]],()=>.42);
  terrace([[88.28,36.28],[95.7,36.28],[95.8,63],[93.1,78],[89.5,83.7],[88.28,83.7]],()=>.37);
  terrace([[4,15.8],[5.7,16],[5.7,38],[7.7,38.1],[4.74,45.8],[4.2,55],[8.71,65],[14.65,74.10],[20.71,84],
    [20.71,92.25],[16,90.7],[7.15,81.3],[2.92,70],[.6,57],[2.3,42],[1.7,29]],(x,z)=>Math.max(-.57,1.85-(z-38)*.10));
  // Each building is founded down to the rock bed; the plinth starts where
  // people see it. Foreground roofs frame the gatehouse and its recessed stairs.
  house('lay-brothers-hall',30.25,59.8,40.68,81.95,-.07,5.85,8.12,'z');
  house('gatehouse-porter',57.38,73.45,70.5,83.70,.39,4.1,6.24,'x');
  house('press-house',66.33,35.85,77.65,52.48,1.33,4.73,6.65,'z');
  house('sea-cellar',88.31,36.33,95.30,74.05,.36,4.22,6.2,'z');
  house('west-sacristy',25.7,41.1,35.65,56.1,1.5,4.50,6.51,'z');
  house('garden-refectory',31.5,-3.2,54.3,4.9,-.1,8.4,11.3,'x');
  house('abbey-east-wing',55.1,-.9,68.1,5.6,-.1,6.3,8.6,'x');
  // Garden trees are rooted into the hillside parcels, outside player clips.
  for(const [x,z,h] of [[4.35,27.3,6.1],[4.01,35.5,7.0],[2.7,47,6.6],[3.22,60.1,5.1],[8.7,68.7,7.4],
    [15.4,80.1,6.1],[21.3,45.0,6.6],[17.2,51.8,5.4],[23.7,61.4,6.2],[28.2,69.3,5.3],[74.9,70.4,6.0],
    [64.7,69.1,5.1],[68.6,66.1,4.5],[33.6,19.6,5.3],[61.8,23.1,4.9]]) {
    const y=x<20&&z>27?Math.max(-.57,1.85-(z-38)*.10):x<38&&z>38?westGrade(x,z):x>62?.42:1.64;
    place('italian-cypress',x,y,z,x*.3,[h*.20,h,h*.18]);
  }
  for(const [x,z,s] of [[28.7,3.3,6.6],[27.1,5.8,5.5],[32.9,5.6,7],[70.2,5.6,8.3],[73,5.5,6.6],[6.9,9,7.2],[5.2,12,5.0],[93.5,7.6,5.7]]){
    place('italian-cypress',x,-.23,z,x*.74,[s*.20,s,s*.18]);
  }
  return {shoreSamples:shore.length};
}

export { buildCloisterCoast, cloisterShoreline };
