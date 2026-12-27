import { createChasmMesher } from '../../shared/chasm-art.js';
import { chasmMountainRelief, chasmTriplanarReliefShader } from '../../shared/chasm-environment.js';
import { sandstonePalmCrown } from '../../shared/sandstone-palms.js';
import { bayouCypressBark, bayouPlantAtlas } from '../bayou/bayou-wetlands.js';
import { createWhiteoutGranite, whiteoutGraniteShader } from '../whiteout/whiteout-rock.js';
import { waterline, waterfalls, sheetPoint, buildRiver } from './river.js';

// Chasm's broad relief breaks up the 1k Whiteout mineral tile. Moss collects
// on the shelves, pale vertical streaks follow faults toward the wet toe.
function limestone(G) {
  const mat=createWhiteoutGranite(G),relief=chasmMountainRelief(G);
  mat.name='gorge-karst';
  mat.customProgramCacheKey=()=>mat.name;
  mat.onBeforeCompile=s=>{
    s.uniforms.graniteTile={value:mat.userData.graniteTile};
    s.uniforms.mineralRelief={value:relief};
    const varyings='varying vec3 cliffPoint,cliffAxis;\n';
    s.vertexShader=varyings+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\ncliffPoint=position;cliffAxis=normal;');
    s.fragmentShader=whiteoutGraniteShader+chasmTriplanarReliefShader+varyings+s.fragmentShader
      .replace('#include <map_fragment>',`
        vec3 axis=normalize(cliffAxis);
        vec3 weight=pow(abs(axis),vec3(5.));
        weight/=dot(weight,vec3(1.));
        vec4 beds=strata(cliffPoint*vec3(.029,.054,.029),weight);
        vec4 streaks=strata(cliffPoint*vec3(.145,.023,.145),weight);
        GraniteSample mineral=whiteoutGraniteAt(cliffPoint,weight);
        float vein=smoothstep(.2,.83,beds.w*.54+streaks.w*.46);
        // The iron wash follows runoff gullies while narrow shelly beds
        // track the tilt of the local limestone. Keep both across facets.
        float wash=smoothstep(.47,.72,streaks.w+.19*(beds.w-.5));
        float dip=dot(cliffPoint,vec3(.17,1.6,-.24))+beds.w*2.4+.41*streaks.w;
        float joint=1.-smoothstep(.03,.23,abs(sin(dip))+.035*mineral.feldspar);
        float chalk=(.46+.84*vein)*(1.-.36*joint*(1.-wash));
        vec3 karst=mineral.colour*mix(vec3(.93,1.03,1.09),vec3(1.4,1.19,.95),wash)*chalk;
        float wetSide=smoothstep(-4.94,-3.17,cliffPoint.y);
        float green=wetSide*smoothstep(.54,.91,.39*axis.y+.38*beds.w+.35*streaks.w+.18*mineral.feldspar+.13*joint);
        float tide=1.-smoothstep(-5.,-4.02,cliffPoint.y+.65*streaks.w);
        vec3 moss=mix(vec3(.019,.046,.017),vec3(.124,.173,.045),vein)*(.56+2.63*mineral.colour);
        float ridge=smoothstep(69.,87.,length(cliffPoint.xz-50.));
        float forest=smoothstep(.32,.61,.56*beds.w+.44*streaks.w+axis.y*.3)*ridge;
        green=max(green,forest);
        diffuseColor.rgb=mix(karst,moss,green*.92)*mix(vec3(1.),vec3(.31,.43,.41),tide);
      `).replace('#include <normal_fragment_maps>',`
        vec3 bump=.79*mineral.slope+.78*beds.xyz+.43*streaks.xyz;
        normal=normalize(normal-mat3(viewMatrix)*(bump-axis*dot(bump,axis))*faceDirection);
      `).replace('#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        roughnessFactor-=tide*.43+.14*wash+.09*mineral.feldspar;
      `);
  };
  return mat;
}

// Broad, ribbed leaves on the low terraces use folded half-blades. Keep
// the midrib and fine branching veins aligned with those folds.
function heliconia(T,draw) {
  const canvas=document.createElement('canvas');canvas.width=256;canvas.height=512;
  const c=canvas.getContext('2d'),g=c.createLinearGradient(0,0,256,0);
  for(const [t,col] of [[0,'#598232'],[.46,'#8bad48'],[.5,'#bbc87c'],[.54,'#40652d'],[1,'#759935']])
    g.addColorStop(t,col);
  c.fillStyle=g;c.fillRect(0,0,256,512);
  for(let i=0;i<75;i++)for(const s of [-1,1]){
    c.beginPath();c.moveTo(128,i*8);
    c.quadraticCurveTo(128+s*75,i*8-34,128+s*133,i*8-79+8*Math.sin(i));
    c.strokeStyle=i%3?'rgba(207,214,111,.45)':'rgba(22,52,22,.33)';
    c.lineWidth=i%3?.95:1.75;c.stroke();
  }
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  const leaf=new T.MeshStandardMaterial({name:'gorge-broadleaf',map,bumpMap:map,bumpScale:.005,
    side:T.DoubleSide,roughness:.61,vertexColors:true});
  return ([x,y,z],size)=>{
    for(let i=0;i<8;i++){
      const a=i*2.4+x,reach=size*(.61+.32*Math.cos(i*8+z)),lift=size*1.54-reach*.52;
      const p=(t,side)=>{
        const d=side*size*.12*Math.sin(Math.PI*t);
        return [x+reach*t*Math.cos(a)+d*Math.sin(a),y-.04+lift*t*(1.9-t*1.28)-Math.abs(d)*.58,
          z+reach*t*Math.sin(a)-d*Math.cos(a)];
      };
      for(const s of [-1,1])for(let j=0;j<4;j++){
        const a=j/4,b=a+.25,u=.5+s*.5;
        const corners=[p(a,0),p(b,0),p(b,s),p(a,s)],uv=[[.5,a],[.5,b],[u,b],[u,a]];
        if(j===0){corners.pop();uv.pop();}
        if(j===3){corners.splice(2,1);uv.splice(2,1);}
        draw.face(leaf,corners,[0,1,0],.59+.15*j,uv);
      }
    }
  };
}

// Use the existing cutout atlas and its mip chain. On Gorge the first
// cell carries broad fig leaves, the spare reed cell a flowering creeper.
function canopy(map) {
  const c=map.image.getContext('2d');
  let seed=21943;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  function blade(x,y,a,len,w,colour){
    c.save();c.translate(x,y);c.rotate(a);
    c.fillStyle=colour;
    c.beginPath();c.moveTo(0,0);
    c.bezierCurveTo(-w,-len*.34,-w*.66,-len*.8,0,-len);
    c.bezierCurveTo(w*.58,-len*.64,w,-len*.32,0,0);
    c.fill();
    c.strokeStyle='rgba(229,230,153,.44)';c.lineWidth=1;
    c.beginPath();c.moveTo(0,0);c.lineTo(.6,-len*.81);c.stroke();
    c.restore();
  }
  for(const flowers of [false,true]){
    c.save();
    if(flowers)c.translate(512,512);
    c.clearRect(0,0,512,512);
    c.beginPath();c.rect(5,5,502,507);c.clip();
    for(let i=-4;i<=4;i++){
      const a=i*.22+.14*random(),len=434-48*Math.abs(i)+random()*25;
      let x=256,y=512;
      for(let j=1;j<=12;j++){
        const t=j/12,bend=a+.27*Math.sin(i+t*6)+a*t*.25;
        const u=x+Math.sin(bend)*len/12,v=y-Math.cos(bend)*len/12;
        c.lineWidth=8-t*5;c.strokeStyle='#685331';
        c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke();
        x=u;y=v;
        if(j<3)continue;
        for(const side of [-1,1]){
          const d=bend+side*(.61+random()*.86);
          const l=(34+random()*47)*(1.12-.43*t);
          const hue=75+random()*32,light=22+t*17+random()*12;
          blade(x,y,d,l,l*.36,'hsl('+hue+',39%,'+light+'%)');
          if(flowers&&t>.61&&random()<.42){
            for(let k=0;k<5;k++)blade(x,y,k*1.256,10+random()*13,10,k%2?'#f1573b':'#f89844');
          }
        }
      }
    }
    c.restore();
  }
}

function rainforest(T,root,draw,rand) {
  const bark=bayouCypressBark(T),sprays=bayouPlantAtlas(T);
  canopy(sprays.map);
  bark.name='gorge-trunks';bark.side=T.DoubleSide;
  sprays.name='gorge-vines';sprays.alphaTest=.34;sprays.color.set(0xe4f3eb);
  const {sin,cos}=Math;
  const uv=[[0,.5],[.5,.5],[0,0],[.5,0]].map(([u,v])=>
    [[u+.002,v+.002],[u+.498,v+.002],[u+.498,v+.498],[u+.002,v+.498]]);
  function spray(type,x,y,z,a,w,h,d,shade) {
    const roll=.21*sin(x*.72+z+a*4);
    // Droop the lower edge only. Lifting the opposite tip would poke
    // through the grade beside the stairs and through the low bridge.
    const edge=(side,t)=>[x+d*t*cos(a)+side*w*sin(a)*.5,y+t*(h+Math.min(0,roll*side*w)),
      z+d*t*sin(a)-side*w*cos(a)*.5];
    const points=[edge(1,0),edge(-1,0),edge(-1,1),edge(1,1)];
    if(type===1)points.reverse();
    draw.face(sprays,points,[0,1,0],shade,uv[type]);
  }
  function shrub([x,y,z],size,grass=false) {
    for(let i=0;i<6;i++){
      const a=i*2.4,xs=size*(.69+rand()*.51);
      const blossom=y<8&&i%2===1&&cos(z*.74+x)>.12;
      spray(grass?2:blossom?3:0,x,y-.06,z,a,xs,xs*(.43+.63*rand()),xs*(.3+rand()*.38),.71+rand()*.59);
    }
  }
  function vines([x,y,z],a,length) {
    for(let j=0;j<3;j++){
      const theta=a+.66*(j-1);
      spray(1,x,y,z,theta,length*.5,-length*(.54+.71*rand()),.56,.62+rand()*.28);
    }
  }
  // Foliage drapes over outward-facing ledges in several hanging lengths.
  // The mass of low saplings hides the parts of the cliff between emergents.
  function thicket(p,a,h) {
    const [x,y,z]=p;
    for(let i=0;i<5;i++){
      const t=a+i*2.4,w=h*(.77+rand()*.5);
      spray(0,x,y-.21,z,t,w*1.41,h*(.58+.59*rand()),w*.65,.7+.75*rand());
    }
    if(h<2.2)return;
    const len=h*(.97+rand());
    for(const sign of [-1,1]){
      const direction=a+sign*.33;
      spray(1,x,y-.05,z,direction,h*.52,-len*(.64+rand()*.62),1.18,.39+rand()*.38);
      // Cross the curtain with trailing green sprays, anchored at the lip.
      spray(0,x,y+.11,z,direction,h*.68,-len*.43,1.08,.62+.37*rand());
    }
  }
  function fig([x,y,z],h) {
    if(h>5.3)h*=.77+.21*sin(x*.51+z*.67);
    const crown=[x+h*(rand()-.5)*.32,y+h*(.34+.11*sin(z*.67)),z+h*(rand()-.5)*.32];
    draw.beam(bark,[x,y-.33,z],crown,.042*h,.035*h,5);
    const spread=.56+.36*cos(x*.73-z);
    for(let j=0;j<4;j++)spray(0,x,y-.12,z,j*2.4+x,h*.43,h*.33,h*.27,.91);
    const phase=rand()*6.28;
    for(let i=0;i<6;i++){
      const a=i*2.4+phase,r=h*(.12+rand()*.23)*(.81+.41*spread);
      const end=[crown[0]+r*cos(a),crown[1]+h*(.16+.24*rand()+.16*sin(i+x)),crown[2]+r*sin(a)];
      draw.beam(bark,crown,end,h*.017,h*.012,3);
      for(let j=0;j<6;j++){
        const angle=a+2.4*j,l=h*(.28+rand()*.26);
        spray(0,...end,angle,l*1.14,l*(rand()*1.12-.26),l*(.42+rand()*.46),.88+.70*rand());
      }
      if(i===0)vines(end,a,h*.51);
      if(h>5.3)for(let k=0;k<3;k++){
        const angle=a+2.09*k,span=h*(.35+.11*cos(a+k));
        spray(0,...end,angle,span,span*(.6+.44*sin(angle)),span*.46,1.12+.37*sin(angle*3));
      }
    }
  }
  // Dry Dock/Sandstone crowns are instanced. Lean the whole palm about
  // its rooted base, keeping the upper stem attached under every rotation.
  const palms=[];
  function palm([x,y,z],height) {
    const yaw=rand()*6.28,lean=height*(rand()-.5)*.22,w=height*(.39+.093*rand());
    // The low pier palm leans clear of the elevated wharf.
    const tx=x+(x===57&&z===65?-1.25:lean*cos(yaw)),tz=z+lean*sin(yaw);
    const collar=[tx,y+.619*height,tz];
    draw.beam(bark,[x,y-.35,z],collar,.026*height,.025*height,8);
    draw.lathe(bark,tx,collar[1],tz,[[-.58,.18],[-.22,.37],[.07,.22]],8);
    palms.push({tx,y,tz,height,w,yaw});
  }
  function finish(){
    const crown=sandstonePalmCrown(T),pose=new T.Object3D();
    for(const [part,geo] of Object.entries(crown)){
      const mat=new T.MeshStandardMaterial({name:'gorge-'+part,vertexColors:true,
        color:part==='interior-leaf'?0x778447:0x6a903d,side:T.DoubleSide,roughness:.82});
      const batch=new T.InstancedMesh(geo,mat,palms.length);batch.name=mat.name;
      batch.castShadow=true;batch.receiveShadow=true;
      for(const [i,{tx,y,tz,height,w,yaw}] of palms.entries()){
        pose.position.set(tx,y,tz);pose.rotation.y=yaw;pose.scale.set(w,height,w);pose.updateMatrix();
        batch.setMatrixAt(i,pose.matrix);
      }
      batch.computeBoundingSphere();root.add(batch);
    }
  }
  return {shrub,vines,fig,palm,thicket,finish};
}

// Coordinates are [x,z,topY,xRadius,zRadius]. Two belts of broken towers
// leave a winding opening along the river, with the lower foothills closer
// to the town. The broad gap at the south end frames the extraction dock.
const banks=[
  [5,108,13,13,13],[-2,91,11,7,11],[-4,75,17,8,14],[-4,54,20,11,14],
  [-5,43,25,10,7],[-12,30,18,9,13],[-2,21,22,8,9],[2,7,19,7,8],
  [14,2,24,9,8],[26,-4,20,10,11],[28,-20,28,12,11],[36,-37,18,10,10],
  [62,-26,26,11,15],[68,-8,22,14,11],[84,2,24,11,12],[100,7,31,8,11],
  [108,18,22,9,8],[113,31,20,12,12],[100,39,24,7,9],[99,53,19,9,10],
  [104,68,16,10,14],[99,85,14,7,12],[90,93,9,9,9],[92,108,14,11,13]
];
const terraces=[
  [7.8,28.5,5.6,5,6],[8,43,2.5,5,8],[10,56,2.1,10,8],[14,61,-1.6,8,6],
  [23,27,6.6,8,6],[24,34,2.1,9,8],[31,27,3.7,5,7],[33,36,1.65,4,5],
  [34,52.5,.8,5,6],[31,56,-.4,7,5],[30,62,-1.95,6,6],[34,67,-2.8,6,6],
  [34,76,-2.73,5,6],[30,86,-2.85,5,4],[18,87,-2.61,12,5],[4,83,-1.6,4,8],
  [53,10,7.97,6,8],[57,30.3,7.68,5,6],[62,31.2,6.38,6,7],[62,36,3.18,6,6],
  [73,31,6.7,5,8],[89,39,4,4,5],[88,47,3.8,4,5],[72,54,2.81,6,5],
  [70,58,1.26,7,7],[89,57,1.21,8,9],[87,85,.54,9,6],[78,82,-.38,5,4],
  [61,51,.74,4,5],[62,60,.54,4,5],[57,65,-2.3,4,4]
];

export function buildLandscape(G,root,kit,mesh,layout) {
  const T=G.THREE,group=new T.Group();
  group.name='gorge-canyon';root.add(group);
  const stone=limestone(G),rockWash=[],planting=[],rims=[],shelves=[];
  const near=createChasmMesher(T,kit),far=createChasmMesher(T,kit);
  let seed=19366;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const plants=rainforest(T,group,near,rand);
  const {cos,sin,PI}=Math;
  const surfaces=layout.slabs.filter(s=>s.kind==='floor').map(({top})=>{
    const xs=top.map(p=>p[0]),zs=top.map(p=>p[2]);
    const [a,b,c]=top,ax=b[0]-a[0],az=b[2]-a[2],bx=c[0]-a[0],bz=c[2]-a[2];
    const slopeA=(b[1]-a[1])/(ax*bz-az*bx),slopeB=(c[1]-a[1])/(ax*bz-az*bx);
    return {x0:Math.min(...xs),x1:Math.max(...xs),z0:Math.min(...zs),z1:Math.max(...zs),
      height:(x,z)=>a[1]+(x-a[0])*(bz*slopeA-az*slopeB)+(z-a[2])*(ax*slopeB-bx*slopeA)};
  });
  function clearance(x,z,margin) {
    let limit=Infinity;
    for(const s of surfaces){
      if(x>=s.x0-margin&&x<=s.x1+margin&&z>=s.z0-margin&&z<=s.z1+margin){
        const xx=Math.max(s.x0,Math.min(s.x1,x)),zz=Math.max(s.z0,Math.min(s.z1,z));
        limit=Math.min(limit,s.height(xx,zz));
      }
    }
    return limit;
  }
  // Tilted limestone beds and small shelves share the same fracture planes
  // around a column. Place foliage on emitted crowns, never floating at the
  // nominal height of an outcrop. Keep cliff edges below the local grade.
  function tower(x,z,h,rx,rz,mode) {
    const tall=mode==='rim'||mode==='far',distant=mode==='far',bank=mode==='town';
    const draw=distant?far:near,count=distant?9:tall?13:bank?10:7;
    const centre=[x,Math.min(h,clearance(x,z,.12)-.44),z];
    const phase=rand()*6.28,tilt=rand()-.5;
    const rings=tall&&!distant?
      [[0,1.05],[.23,.93],[.25,1],[.56,.89],[.58,.81],[.64,.88],[.94,.84],[.989,.73]]:
      distant?[[0,1.27],[.38,1.02],[.69,.72],[.92,.43]]:
      bank?[[0,1.16],[.47,1],[.55,.88],[.84,.89],[.99,.69]]:[[0,1.14],[.72,1],[.97,.62]];
    const points=Array.from({length:count},(_,j)=>{
      const a=(j+.31*rand())*2*PI/count+phase,r=.77+rand()*.29;
      return [cos(a)*rx*r,sin(a)*rz*r,rand()-.5];
    });
    let prev;
    const bottom=mode==='rapid'?waterline-1.9:waterline-3.1;
    for(const [along,radius] of rings) {
      const ring=points.map(([u,v,f],i)=>{
        // Break the undercut into isolated shelves. A constant radius and
        // elevation here make one dark line across the entire river bend.
        const toe=mode==='rim'&&(along===.23||along===.25);
        const bedding=toe?.051*sin(phase+i*.84)+.032*tilt:0;
        const bevel=toe&&along===.23?.065+.041*cos(i*1.73+phase):0;
        const r=(radius+bevel)*(.96+rand()*.09),xx=x+u*r,zz=z+v*r;
        const grade=along+bedding;
        const dy=grade*(.19*tilt*u-.072*v+f*Math.min(.19*(h-bottom),rx*.29));
        const top=bottom+grade*(centre[1]-bottom)+dy;
        return [xx,Math.min(top,clearance(xx,zz,bank?2.23:1.67)-.47),zz];
      });
      // Split the longest exposed faces on a second, broken seam. Keep
      // both endpoints of every shared edge identical, including at the
      // transition to a path. The new ledges are rooted inside the bank.
      if(prev&&!distant&&(along===.56||along===.94||bank&&along===.84)){
        const seam=prev.map(([px,py,pz],i)=>{
          const [qx,qy,qz]=ring[i],t=.48+.19*sin(phase+i*1.24);
          const sx=px+t*(qx-px),sy=py+t*(qy-py),sz=pz+t*(qz-pz);
          const inset=.025+.13*(.5+.5*cos(phase*3+i*2.3));
          const xx=sx+(x-sx)*inset,zz=sz+(z-sz)*inset;
          if(clearance(xx,zz,1.8)<Infinity||qy-py<1.2)return [sx,sy,sz];
          const p=[xx,sy,zz];
          if((xx-x)*(50-x)+(zz-z)*(50-z)>0&&inset>.138&&sy>waterline+.42)
            shelves.push({p,a:Math.atan2(zz-z,xx-x)});
          return p;
        });
        for(let j=0;j<count;j++){
          const k=(j+1)%count,n=[prev[j][0]-x,.16,prev[j][2]-z];
          const shade=.77+.12*sin(j+phase);
          draw.face(stone,[prev[j],prev[k],seam[k]],n,shade);
          draw.face(stone,[prev[j],seam[k],seam[j]],n,shade);
        }
        prev=seam;
      }
      if(prev)for(let j=0;j<count;j++){
        const k=(j+1)%count,n=[ring[j][0]-x,.09,ring[j][2]-z];
        const shade=(.64+rand()*.33)*(.72+.31*along);
        draw.face(stone,[prev[j],prev[k],ring[k]],n,shade);
        draw.face(stone,[prev[j],ring[k],ring[j]],n,shade+.024);
      }
      if((tall&&!distant&&along===.64)||(bank&&along===.99))planting.push(...ring);
      if(mode==='rim'&&(along===.94||along===.64))for(const p of ring){
        const toward=(p[0]-x)*(50-x)+(p[2]-z)*(50-z);
        if(toward>0)rims.push({p,a:Math.atan2(p[2]-z,p[0]-x),high:along>.9});
      }
      prev=ring;
    }
    for(let j=0;j<count;j++)draw.face(stone,[centre,prev[j],prev[(j+1)%count]],[0,1,0],.82+rand()*.17);
    if(mode==='rapid')rockWash.push([x,z,rx*.86,rz*.86]);
    if(!distant&&mode!=='rapid'){
      for(const [i,p] of prev.entries()){
        const gap=clearance(p[0],p[2],1.65);
        if(i%3===1&&p[1]>waterline+.54&&p[1]+1.56<gap){
          plants.shrub(p,tall?3.2:1.48,i%2===0);
          if(p[1]>-.5)plants.vines(p,Math.atan2(p[2]-z,p[0]-x),tall?4.8:2.24);
        }
      }
    }
    return centre;
  }
  // Low overlapping jungle ridges leave a saddle behind the church tower.
  for(let j=0;j<36;j++){
    const a=j*2*PI/36,r=98+22*rand()+Math.max(0,sin(a))**6*51;
    const height=16+rand()*11+9*cos(a*5)+4*cos(a*9);
    tower(50+r*cos(a),50+r*sin(a),height,19+12*rand(),19+12*rand(),'far');
  }
  for(const [x,z,h,rx,rz] of banks){
    const p=tower(x,z,h,rx,rz,'rim');
    plants.fig(p,7+7*rand());
    for(let i=0;i<4;i++){
      const a=1.572*i+rand(),xx=x+rx*.67*cos(a),zz=z+rz*.64*sin(a);
      if(clearance(xx,zz,2)<Infinity||waterfalls.some(f=>Math.hypot(xx-f.x,zz-f.z)<7))continue;
      const b=tower(xx,zz,h*(.54+.53*rand()),rx*.55,rz*.61,'rim');
      if(rand()>.32)plants.fig(b,4+6*rand());
    }
  }
  // Central channels sit on sloped shelves, with the two jambs set back
  // from the falling sheet. Rapids and spray meet the toes at the waterline.
  for(const fall of waterfalls){
    const {dx,dz,y,w}=fall;
    const lip=sheetPoint(fall,0,0);
    tower(lip[0]-dx*4,lip[2]-dz*4,y-.21,5,5,'rim');
    for(const sign of [-1,1]){
      const p=tower(lip[0]-dx*1.8-sign*dz*(w*.5+3.17),lip[2]-dz*1.8+sign*dx*(w*.5+3.17),
        y+.72+2.4*rand(),3.62,3.72,'rim');
      plants.fig(p,5+2*rand());
    }
    for(let i=0;i<10;i++){
      const a=i*2.4;
      tower(fall.x+5*cos(a),fall.z+5*sin(a),-4.36+rand(),1.14,1.41,'rapid');
    }
  }
  const palmSites=[0,2,5,8,10,14,15,17,19,23,26,30];
  for(const [i,params] of terraces.entries()){
    const p=tower(...params,'town');
    if(palmSites.includes(i))plants.palm(p,9.21+2.5*rand());
    else if(clearance(p[0],p[2],3)===Infinity)plants.fig(p,3.3+rand()*1.8);
    for(let j=0;j<6;j++){
      const a=j*2.4,xx=p[0]+cos(a)*params[3],zz=p[2]+sin(a)*params[4];
      if(clearance(xx,zz,1.33)<Infinity)continue;
      const radius=.72+1.42*rand();
      const top=waterline+(p[1]-waterline)*(.07+.78*rand());
      const b=tower(xx,zz,top,radius,1.3*radius,'town');
      if(j%2===0)plants.shrub(b,.83+rand());
    }
  }
  // Broken runs of whitewater, with quieter pools at the jetty and store.
  for(const [x,z,n] of [[36,3,9],[34,34,11],[39,55,10],[45,82,8],[51,98,12]]){
    for(let i=0;i<n;i++){
      const xx=x+i*1.42,zz=z+3.31*sin(i*.71)+rand()*1.4,r=.49+rand()**2*1.57;
      if(clearance(xx,zz,r)<Infinity)continue;
      tower(xx,zz,waterline+.11+r*rand()*.78,r,r*(.79+rand()*.65),'rapid');
    }
  }
  // The river turns west after the extraction jetty. Smaller outcrops
  // overlap its far bank, replacing the flat rock wall at the horizon.
  for(const [x,z,h,r] of [[16,109,4,8],[21,115,9,7],[27,123,6,7],[36,129,4,8],
    [84,102,6,8],[75,108,4,5],[77,115,11,8],[65,123,16,9],[56,139,20,14]]){
    const c=tower(x,z,h,r,r*1.22,'rim');
    plants.fig(c,6.4+3*rand());
  }
  const broadleaf=heliconia(T,near);
  for(const [i,p] of planting.entries()){
    if(p[1]<waterline+.35||clearance(p[0],p[2],2.05)!==Infinity)continue;
    if(i%13===1&&p[2]<97&&p[0]>0&&p[0]<100)broadleaf(p,1.21+.61*rand());
    else if(i%5===0){
      const size=1.53+1.47*rand();
      if(p[1]>2)ledge(p,Math.atan2(50-p[2],50-p[0]),size*.87);
      plants.shrub(p,size,i%4===1);
      if(i%2===0)plants.vines(p,Math.atan2(50-p[2],50-p[0]),size*1.65);
    }
  }
  // Close the view between the nearer buttresses with a second folded
  // hillside. The outer ridgeline is lower beside the upstream gorge.
  for(let j=0;j<29;j++){
    const a=(j+.45)*2*PI/29,r=83+rand()*8+Math.max(0,sin(a))**6*56;
    const height=11+rand()*8+4*sin(a*7);
    tower(50+r*cos(a),50+r*sin(a),height,11+9*rand(),11+9*rand(),'far');
  }
  for(const {p,a,high} of rims){
    if(p[1]<3||clearance(p[0],p[2],3.9)!==Infinity)continue;
    const uphill=p[2]<25;
    if(rand()>(high?(uphill?.86:.56):(uphill?.47:.25)))continue;
    plants.thicket(p,a,(high?2.96:1.63)+rand()*(uphill?2.54:1.68));
  }
  // A sandy tongue outside the rope rail returns into a line of exposed
  // pebbles. Stop before the moorings on either side of the jetty.
  const shore=[[32,80,0,-1],[39,80,0,-1],[44,80,.71,-.71],
    [44,84,1,0],[44,88,1,0],[44,92,.71,.71],[42.1,92,0,1],[38.2,92,0,1]];
  let last;
  for(let j=1;j<shore.length;j++){
    const a=shore[j-1],b=shore[j],steps=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/.59);
    for(let i=j===1?0:1;i<=steps;i++){
      const [x,z,dx,dz]=a.map((v,k)=>v+(b[k]-v)*i/steps);
      const width=z>=92&&x<42?.38:1.63+.46*sin(z*1.25+x*.66)+rand()*.46;
      const reach=width*Math.min(1,Math.hypot(x-32,z-80),Math.hypot(x-38.2,z-92));
      const edge=[[x,-3.56,z],[x+dx*reach*.52,-3.83-rand()*.38,z+dz*reach*.52],
        [x+dx*reach,-5.13,z+dz*reach]];
      if(last)for(let k=0;k<2;k++){
        mesh.face(kit.gravel,[last[k],edge[k],edge[k+1]],[0,1,0],k?.66:.93);
        mesh.face(kit.gravel,[last[k],edge[k+1],last[k+1]],[0,1,0],k?.66:.93);
      }
      if(reach>1&&rand()<.78){
        const r=.25+rand()*.66,s=reach*(.41+rand()*.45);
        tower(x+dx*s,z+dz*s,-4.62+r*.99,r,r*.84,'rapid');
      }
      last=edge;
    }
  }
  // A loose block at the mouth of a fissure gives the roots a small
  // sloping shelf. Its back corner and lower tip bury into the parent.
  function ledge([x,y,z],a,size){
    const point=(u,v,h)=>[x+size*(cos(a)*v-sin(a)*u),y+size*h,z+size*(sin(a)*v+cos(a)*u)];
    const rim=[point(-.46,.08,-.028),point(-.22,.43,-.074),point(.25,.34,-.135),
      point(.52,-.12,-.084),point(-.14,-.32,.094)];
    const bottom=point(.084,-.14,-.58);
    near.face(stone,rim,[0,1,0],.77);
    for(let i=0;i<rim.length;i++){
      const p=rim[i],q=rim[(i+1)%rim.length];
      near.face(stone,[p,q,bottom],[p[0]+q[0]-2*x,-.3,p[2]+q[2]-2*z],.66);
    }
  }
  // Keep this last group on a separate part of the random stream so its
  // density never moves an existing cliff, tree or rapids boulder.
  for(const {p,a} of shelves){
    if(rand()>.59)continue;
    const size=.72+.82*rand();
    ledge(p,a,size*1.44);
    plants.shrub(p,size,rand()<.31);
    if(p[1]>0&&size>1.1)plants.vines(p,a,size*1.84);
  }
  for(const i of palmSites){
    const [x,z,y]=terraces[i];
    if(clearance(x,z,1.58)===Infinity){
      plants.shrub([x,y,z],1.43,true);
      broadleaf([x,y,z],1.15+rand()*.46);
    }
  }
  plants.finish();
  near.build(group);
  const backdrop=new T.Group();backdrop.name='gorge-distant-cliffs';group.add(backdrop);
  far.build(backdrop);
  for(const obj of backdrop.children)obj.castShadow=false;
  const banksMesh=group.children.find(obj=>obj.material===stone);
  return buildRiver(G,group,kit,rockWash,banksMesh.geometry.attributes.position);
}
