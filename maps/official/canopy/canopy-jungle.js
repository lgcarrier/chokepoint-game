import { createChasmMesher } from '../../shared/chasm-art.js';
import { sandstonePalmCrown } from '../../shared/sandstone-palms.js';

// Survey the banks once for both their rock skin and the rooted foliage.
// All solid-looking trunks and boulders are planted outside the walk surfaces.
function buildCanopyJungle(G,root,layout,kit,draw) {
  const T=G.THREE;
  let seed=8092481;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const between=(a,b)=>a+(b-a)*rand(),tau=Math.PI*2;
  const clamp=(a,lo,hi)=>Math.min(hi,Math.max(lo,a));
  function survey(x,z) {
    let distance=Infinity,base=0;
    for(const f of layout.floors) {
      const xx=clamp(x,f.x0,f.x1),zz=clamp(z,f.z0,f.z1),r=(x-xx)**2+(z-zz)**2;
      if(r<=distance+.00001){
        const y=layout.grade(f,xx,zz);
        if(r<distance-.00001||y>base){distance=r;base=y;}
      }
    }
    const gap=Math.sqrt(distance),hills=Math.sin(x*.27+z*.14)+.65*Math.cos(z*.48-x*.18)+.46*Math.sin(x*.55-z*.49);
    // A nearest-floor Voronoi boundary between the gorge and the deck used
    // to leave a vertical triangle of soil. Blend their heights only in the
    // non-playable fill, keeping every surveyed edge at its original grade.
    if(gap>.01 && gap<9){
      let weight=0,total=0;
      for(const f of layout.floors){
        const xx=clamp(x,f.x0,f.x1),zz=clamp(z,f.z0,f.z1);
        const w=Math.max(0,1-(Math.hypot(x-xx,z-zz)-gap)/3.8)**2;
        weight+=w;total+=w*layout.grade(f,xx,zz);
      }
      base+=(total/weight-base)*clamp(Math.min(gap*.68,9-gap),0,1);
    }
    // Gradually rise from the actual player-side footing into jungle ridges.
    const relief=clamp(gap*.39,0,1),y=base-.14+relief*(clamp(gap*.54,0,3.4)+hills*.60);
    return {gap,y};
  }
  const plantSets=[[],[]],rockSets=[[],[]],near=new T.Group(),far=new T.Group();
  root.add(near,far);near.name='Canopy island vegetation';far.name='Canopy outer rainforest';
  let triangles=0,draws=0;
  // Cut the fill exactly along the survey instead of bridging over the sunken
  // river or the tunnel. Shared vertex samples keep the banks watertight.
  function roofGarden(x,z){
    if(z<36||z>84||x<78.7||x>87.3)return null;
    const f=layout.floors.find(q=>q.material==='tunnelStone'&&q.x0===79&&z>=q.z0&&z<=q.z1);
    if(!f)return null;
    const radius=(x-83)/4.3,arch=Math.sqrt(Math.max(0,1-radius*radius));
    return layout.grade(f,x,z)+2.6+1.55*arch+.18+.48*arch*(.5+.5*Math.cos(z*.43+radius*2.3));
  }
  // Soil and fractured rock continue over the eastern catacombs. Only the
  // arch ring and the portals are exposed, like the cutaway in the reference.
  for(let z=36;z<84;z+=2)for(let j=0;j<10;j++){
    const x=78.7+.86*j,X=j===9?87.3:x+.86,Z=z+2;
    const ring=[[x,z],[x,Z],[X,Z],[X,z]].map(([xx,zz])=>[xx,roofGarden(xx,zz),zz]);
    draw.face(j===0||j===9?kit.cliff:kit.soil,ring,[0,1,0]);
  }
  const cache=new Map();
  function vertex(x,z){
    const key=x+','+z;
    if(!cache.has(key))cache.set(key,[x,survey(x,z).y,z]);
    return cache.get(key);
  }
  const cuts=(axis)=>[...new Set([-29,130,...Array.from({length:68},(_,i)=>-18+2*i),...layout.floors.flatMap(f=>[f[axis+'0'],f[axis+'1']])])].sort((a,b)=>a-b);
  const xs=cuts('x'),zs=cuts('z');
  // Sample the actual two triangles emitted per cell. The height function
  // and linear interpolation can disagree by metres beside stacked paths.
  function support(x,z,roof=false){
    const i=xs.findIndex(a=>a>x),j=zs.findIndex(b=>b>z);
    const x0=roof?78.7+.86*Math.floor((x-78.7)/.86):xs[i-1];
    const z0=roof?2*Math.floor(z/2):zs[j-1];
    const x1=roof?x0+.86:xs[i],z1=roof?z0+2:zs[j];
    const u=(x-x0)/(x1-x0),v=(z-z0)/(z1-z0);
    const height=roof?roofGarden:(xx,zz)=>vertex(xx,zz)[1];
    return height(x0,z0)*(1-Math.max(u,v))+height(x1,z1)*Math.min(u,v)
      +Math.abs(u-v)*(u>v?height(x1,z0):height(x0,z1));
  }
  const outerDraw=createChasmMesher(T,kit);
  for(let i=1;i<xs.length;i++)for(let j=1;j<zs.length;j++){
    const x=(xs[i]+xs[i-1])/2,z=(zs[j]+zs[j-1])/2;
    if(layout.floors.some(f=>x>f.x0&&x<f.x1&&z>f.z0&&z<f.z1))continue;
    const a=vertex(xs[i-1],zs[j-1]),b=vertex(xs[i-1],zs[j]),c=vertex(xs[i],zs[j]),d=vertex(xs[i],zs[j-1]);
    const mesh=x<0||x>100||z<0||z>100?outerDraw:draw;
    // One finish per cell. A thin soil triangle beside a steep retaining
    // slope used to read as a hole through the limestone from below.
    const slope=Math.max(Math.abs(a[1]-b[1]),Math.abs(c[1]-b[1]),Math.abs(c[1]-d[1]),Math.abs(a[1]-d[1]));
    const material=slope>.52*Math.min(c[0]-a[0],c[2]-a[2])||survey(x,z).gap<4.5?kit.cliff:kit.soil;
    mesh.face(material,[a,b,c],[0,1,0]);
    mesh.face(material,[a,c,d],[0,1,0]);
  }
  const terrain=outerDraw.build(far);triangles+=terrain.triangles;draws+=terrain.staticDraws;
  // The cutaway removes the outer rainforest. Close its exposed boundary
  // with soil, weathered limestone beds and a broken talus toe.
  const section=new T.Group(),skirt=createChasmMesher(T,kit),perimeter=[];
  section.name='Canopy exposed island geology';root.add(section);section.visible=false;
  for(let i=0;i<50;i++)perimeter.push([i*2,0]);
  for(let i=0;i<50;i++)perimeter.push([100,i*2]);
  for(let i=0;i<50;i++)perimeter.push([100-i*2,100]);
  for(let i=0;i<50;i++)perimeter.push([0,100-i*2]);
  const rings=perimeter.map(([x,z],i)=>{
    const h=vertex(x,z)[1],nx=x===0?-1:x===100?1:0,nz=z===0?-1:z===100?1:0;
    const fissure=.5+.5*Math.sin(i*.71+Math.sin(.27*i)),joint=.5+.5*Math.cos(i*.33+.4*Math.sin(i));
    return [[0,h],[.18+.39*fissure,h-.49-.45*joint],[.22+.39*fissure,h-1.32-.48*joint],
      [.5+.42*joint,-1.8+.30*Math.sin(i*.14)],[-.03+.45*joint,-2.25+.29*Math.sin(i*.14)],
      [.40+1.27*fissure,-4.45+.49*Math.cos(i*.31)],[.68+1.25*fissure,-6.68+.08*Math.cos(i*.14)]]
      .map(([s,y])=>[x+nx*s,y,z+nz*s]);
  });
  for(let i=0;i<rings.length;i++){
    const a=rings[i],b=rings[(i+1)%rings.length],n=[(a[0][0]+b[0][0])*.5-50,0,(a[0][2]+b[0][2])*.5-50];
    for(let j=1;j<a.length;j++){
      const mat=j===1?kit.soil:j===2?kit.dirt:kit.cliff,shade=.72+.14*Math.cos(i*.54+j*.35);
      skirt.face(mat,[a[j-1],b[j-1],b[j]],n,shade);skirt.face(mat,[a[j-1],b[j],a[j]],n,shade+.02);
    }
  }
  const strata=skirt.build(section);triangles+=strata.triangles;draws+=strata.staticDraws;
  function paintLeaf(){
    const canvas=document.createElement('canvas');canvas.width=canvas.height=512;const c=canvas.getContext('2d');
    const shade=c.createLinearGradient(0,0,512,0);
    shade.addColorStop(0,'#a8b25a');shade.addColorStop(.46,'#798f45');shade.addColorStop(.505,'#b1bb75');shade.addColorStop(.53,'#567438');shade.addColorStop(1,'#889f4a');
    c.fillStyle=shade;c.fillRect(0,0,512,512);
    for(let i=0;i<95;i++)for(const sign of [-1,1]){
      const y=i*6; c.beginPath();c.moveTo(256,y);c.quadraticCurveTo(256+sign*133,y+27,256+sign*270,y+100+between(-7,7));
      c.strokeStyle=i%3?'rgba(198,207,127,.38)':'rgba(42,70,33,.36)';c.lineWidth=between(.65,1.8);c.stroke();
    }
    c.fillStyle='#b1ab71';c.fillRect(254,0,3,512);
    return canvas;
  }
  // A rendered dipterocarp spray carries several layers of individually
  // painted waxy leaves. The silhouette has real gaps between the leaflets.
  function paintSpray(){
    const canvas=document.createElement('canvas');canvas.width=canvas.height=1024;const c=canvas.getContext('2d');
    function stem(x0,y0,x1,y1,w){c.beginPath();c.moveTo(x0,y0);c.lineTo(x1,y1);c.strokeStyle='#6b6e40';c.lineWidth=w;c.stroke();}
    function blade(x,y,a,length,w){
      const light=between(.82,1.23),v=[between(65,101),between(101,137),between(52,66)];
      c.save();c.translate(x,y);c.rotate(a);
      const color=(k)=>'rgb('+v.map(n=>Math.min(255,Math.round(n*k*light))).join(',')+')';
      const g=c.createLinearGradient(0,-w,0,w);g.addColorStop(0,color(1.08));g.addColorStop(.48,color(1.15));g.addColorStop(.53,color(.78));g.addColorStop(1,color(.95));
      c.fillStyle=g;c.beginPath();c.moveTo(0,0);c.bezierCurveTo(length*.25,-w,length*.63,-w*.84,length,0);
      c.bezierCurveTo(length*.63,w*.7,length*.25,w,0,0);c.fill();
      c.strokeStyle=color(1.29);c.lineWidth=1.3;c.beginPath();c.moveTo(1,0);c.quadraticCurveTo(length*.5,-w*.1,length*.95,0);c.stroke();c.restore();
    }
    function branch(x,y,ang,len,depth) {
      const xx=x+Math.cos(ang)*len,yy=y+Math.sin(ang)*len;
      stem(x,y,xx,yy,depth*2+1.6);
      if(depth>0){
        for(let j=0;j<5;j++){
          const t=.26+j*.14,side=j%2?1:-1;
          branch(x+(xx-x)*t,y+(yy-y)*t,ang+side*between(.48,1.04),len*between(.44,.60),depth-1);
        }
        branch(xx,yy,ang+between(-.19,.19),len*.52,depth-1);
      }else{
        for(let j=0;j<6;j++)for(const side of [-1,1]){
          const t=.05+j*.145;
          blade(x+(xx-x)*t,y+(yy-y)*t,ang+side*between(.72,1.07),between(29,60)*(1.10-.32*t),between(8,16));
        }
        blade(xx,yy,ang,45,12);
      }
    }
    branch(510,982,-Math.PI/2,424,2);
    return canvas;
  }
  function textured(name,canvas,alpha=false){
    const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
    return new T.MeshStandardMaterial({name:'Canopy '+name,map:tex,side:T.DoubleSide,roughness:.88,alphaTest:alpha?.39:0});
  }
  const leaf=textured('ribbed heliconia leaves',paintLeaf()),spray=textured('rainforest branch foliage',paintSpray(),true);
  G.visual?.foliage?.foliageMap('branch',spray.map);
  const rib=new T.MeshStandardMaterial({name:'Canopy rachis',color:0x576f3e,vertexColors:true,side:T.DoubleSide,roughness:.93});
  const pinna=new T.MeshStandardMaterial({name:'Canopy palm blades',color:0x536e3f,vertexColors:true,side:T.DoubleSide,roughness:.83});
  const crown=sandstonePalmCrown(T);
  // Long fissures with pale lichens and collar scars around a tapered trunk.
  // This chart wraps a single stem, without the plank joints of the crates.
  function barkSurface(){
    const canvas=document.createElement('canvas');canvas.width=512;canvas.height=1024;
    const c=canvas.getContext('2d');
    c.fillStyle='#69503b';c.fillRect(0,0,512,1024);
    for(let i=0;i<1700;i++){
      const x=rand()*512,y=rand()*1200-176,w=1+rand()**2*13,h=15+rand()*180;
      c.beginPath();c.moveTo(x,y);
      c.bezierCurveTo(x+w,y+h*.28,x-w*.8,y+h*.62,x+w*.3,y+h);
      c.strokeStyle=i%2?'rgba(38,29,20,.27)':'rgba(170,148,115,.19)';
      c.lineWidth=w*.55;c.stroke();
    }
    for(let i=0;i<23;i++){
      const y=i*46+rand()*12;
      c.beginPath();c.moveTo(0,y);c.bezierCurveTo(185,y-9,367,y+18,512,y);
      c.strokeStyle='rgba(39,31,21,.36)';c.lineWidth=1+rand()*4;c.stroke();
    }
    for(let i=0;i<185;i++){
      const x=rand()*512,y=rand()*1024;
      c.fillStyle=i%3?'rgba(80,102,47,.53)':'rgba(179,177,130,.47)';
      for(let j=0;j<25;j++){
        c.beginPath();c.arc(x+between(-11,11),y+between(-20,20),rand()*6,0,tau);c.fill();
      }
    }
    return canvas;
  }
  const trunkMat=textured('rain-darkened bark',barkSurface());
  trunkMat.bumpMap=trunkMat.map;trunkMat.bumpScale=.031;
  const trunkGeo=new T.CylinderGeometry(.75,1,1,8);trunkGeo.translate(0,.5,0);
  const rockGeo=new T.IcosahedronGeometry(1,1),attr=rockGeo.attributes.position;
  for(let i=0;i<attr.count;i++){
    const x=attr.getX(i),y=attr.getY(i),z=attr.getZ(i),f=.91+.13*Math.sin(x*7.2+z*5.4+y*9.2);
    attr.setXYZ(i,x*f+.13*y,Math.max(-.76,y*f)*(.83+.13*Math.cos(x*6)),z*f);
  }
  rockGeo.computeVertexNormals();
  const rockNormals=rockGeo.attributes.normal;
  for(let i=0;i<attr.count;i++){
    const radial=new T.Vector3(attr.getX(i),attr.getY(i)*1.27,attr.getZ(i)).normalize();
    const blended=new T.Vector3().fromBufferAttribute(rockNormals,i).lerp(radial,.67).normalize();
    rockNormals.setXYZ(i,blended.x,blended.y,blended.z);
  }
  leaf.color.set(0xe7f6cd);leaf.roughness=.59;
  leaf.bumpMap=leaf.map;leaf.bumpScale=.003;
  const rockMat=kit.cliff.clone();rockMat.name='Canopy mossed boulders';rockMat.vertexColors=false;rockMat.color.set(0xc7cbbb);
  rockMat.customProgramCacheKey=()=>'canopy-river-stones';
  rockMat.onBeforeCompile=s=>{
    s.vertexShader='varying vec3 boulderP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nboulderP=(instanceMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader='varying vec3 boulderP;\n'+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
      vec2 p=boulderP.xz*.81+boulderP.yy*vec2(.64,1.02);
      vec3 grain=texture2D(map,p*.54).rgb;
      float v=dot(grain,vec3(.32,.57,.11));
      float strata=sin((boulderP.y+.19*boulderP.z-.11*boulderP.x)*18.+6.3*v);
      float humid=.5+.5*sin(p.x*.71+p.y*.39+sin(p.y)*.9);
      float grainFine=texture2D(map,p*3.15).r;
      float stain=smoothstep(.45,.71,.52*humid+.76*v+.43*grainFine);
      vec3 dry=vec3(.86,.76,.60)*(.095+v*.57);
      vec3 wet=vec3(.55,.56,.43)*(.060+v*.43);
      vec3 lime=mix(dry,wet,humid*.89)*(.89+.11*strata);
      diffuseColor.rgb=mix(lime,lime*vec3(.49,.92,.31),stain)*(.74+grainFine*1.24);
    `);
  };
  // A banana/heliconia crown folds in three dimensions. Missing strips break
  // the mature blades asymmetrically all the way down to their midribs.
  function heliconia(){
    const positions=[],uvs=[],indices=[];
    for(let leafNo=0;leafNo<8;leafNo++){
      const angle=leafNo*2.39+between(-.18,.18),reach=between(.63,1.18),height=between(.80,1.46),w=between(.11,.21);
      let base;
      for(let k=0;k<=7;k++){
        const t=k/7,a=angle+.13*Math.sin(leafNo+t*2),radius=reach*t**1.32;
        const spread=(Math.sin(Math.PI*t)**.78)*w;
        const x=Math.cos(a)*radius,z=Math.sin(a)*radius,y=height*(1.45*t-.83*t*t);
        const n=positions.length/3;
        for(const side of [-1,0,1]){
          const split=k===3+(leafNo%4)&&side===(leafNo%2?1:-1)?.27:1;
          const offset=side*spread*split;
          positions.push(x-offset*Math.sin(a),y-Math.abs(offset)*(.40+.34*t),z+offset*Math.cos(a));
          uvs.push((side+1)/2,t);
        }
        if(k>0)indices.push(base,n,base+1,n,n+1,base+1,base+1,n+1,base+2,n+1,n+2,base+2);
        base=n;
      }
    }
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));
    geo.setIndex(indices);geo.computeVertexNormals();return geo;
  }
  function birdNestFern(){
    const positions=[],uvs=[],indices=[];
    function pinna(a,b,c,d){
      const base=positions.length/3;positions.push(...a,...b,...c,...d);
      uvs.push(.5,0,0,.38,.5,1,1,.38);indices.push(base,base+1,base+2,base,base+2,base+3);
    }
    for(let j=0;j<10;j++){
      const ang=j*2.4,len=between(.72,1.13),lift=between(.60,1.1),dx=Math.cos(ang),dz=Math.sin(ang);
      const spine=(t,side=0)=>[dx*len*t-dz*side,lift*(1.93*t-1.49*t*t),dz*len*t+dx*side];
      for(let k=0;k<8;k++){
        const t=.055+k*.112,p=spine(t),q=spine(t+.13),l=(.035+.18*Math.sin(Math.PI*t)**.7)*(1.15-.39*t);
        pinna(p,spine(t+.055,-.014),q,spine(t+.055,.014));
        for(const side of [-1,1]){
          const tip=spine(t+.12,side*l);tip[1]-=.075*t;
          pinna(p,spine(t+.055,side*l*.58),tip,spine(t+.10,side*l*.52));
        }
      }
    }
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));
    g.setIndex(indices);g.computeVertexNormals();return g;
  }
  const fern=birdNestFern();
  const fan=heliconia(),card=new T.PlaneGeometry(1,1,2,2);
  const plane=card.attributes.position;
  for(let i=0;i<plane.count;i++){const x=plane.getX(i),y=plane.getY(i);plane.setZ(i,.17*Math.cos(x*3.14)-.26*(y+.5)**2);}
  card.computeVertexNormals();
  const dummy=new T.Object3D(),up=new T.Vector3(0,1,0),vec=new T.Vector3();
  function pose(p){
    dummy.position.fromArray(p.pos);dummy.rotation.set(...(p.rot||[0,0,0]),'YXZ');
    if(p.axis)dummy.quaternion.setFromUnitVectors(up,vec.fromArray(p.axis).normalize());
    dummy.scale.fromArray(p.scale);dummy.updateMatrix();
    return dummy.matrix;
  }
  // Test the transformed tips as well as the root. Keep the low overhang
  // outside the player centreline at the edges of each storey and ramp.
  const bounds=new T.Box3(),tip=new T.Vector3();
  function overhang(geometry,plant){
    const matrix=pose(plant);
    if(!geometry.boundingBox)geometry.computeBoundingBox();
    bounds.copy(geometry.boundingBox).applyMatrix4(matrix);
    // A branch card can cross the nave ceiling even though the player
    // capsule is clear. Reject the full hanging spray in the vault envelope.
    if(geometry===card&&bounds.max.x>=78.8&&bounds.min.x<=87.2&&
      bounds.max.z>=36&&bounds.min.z<=84&&bounds.min.y<5.1)return true;
    const pos=geometry.attributes.position,pad=.38;
    for(const f of layout.floors){
      if(bounds.max.x<=f.x0+pad||bounds.min.x>=f.x1-pad||bounds.max.z<=f.z0+pad||bounds.min.z>=f.z1-pad||
        bounds.max.y<Math.min(f.ya,f.yb)+.65||bounds.min.y>Math.max(f.ya,f.yb)+2.15)continue;
      for(let i=0;i<pos.count;i++){
        const {x,y,z}=tip.fromBufferAttribute(pos,i).applyMatrix4(matrix);
        if(x<=f.x0+pad||x>=f.x1-pad||z<=f.z0+pad||z>=f.z1-pad)continue;
        const delta=y-layout.grade(f,x,z);
        if(delta>.65&&delta<2.15)return true;
      }
    }
    return false;
  }
  function addMesh(group,geometry,mat,instances,shadows=true){
    // Split the dense foliage into regional batches so the renderer can
    // reject blades and fronds behind the player's view.
    if(group===near && instances.length*(geometry.index?.count||geometry.attributes.position.count)>90000){
      const cells=Array.from({length:9},()=>[]);
      for(const p of instances){
        const x=clamp(Math.floor(p.pos[0]/34),0,2),z=clamp(Math.floor(p.pos[2]/34),0,2);
        cells[x+z*3].push(p);
      }
      for(const cell of cells)batch(group,geometry,mat,cell,shadows);
    }else batch(group,geometry,mat,instances,shadows);
  }
  function batch(group,geometry,mat,instances,shadows){
    if(!instances.length)return;
    const obj=new T.InstancedMesh(geometry,mat,instances.length);
    for(const [idx,p] of instances.entries()){
      obj.setMatrixAt(idx,pose(p));
      if(p.color)obj.setColorAt(idx,p.color);
    }
    obj.name=mat.name;obj.castShadow=shadows;obj.receiveShadow=true;obj.computeBoundingSphere();group.add(obj);
    triangles+=(geometry.index?.count||geometry.attributes.position.count)/3*instances.length;draws++;
  }
  const trees=[];
  // Stagger the belts around the ruins, with low growth between the larger
  // trunks so the southern clearing retains its clear view of the aqueduct.
  for(let z=-18;z<122;z+=6.3)for(let x=-18;x<122;x+=6.3){
    const xx=x+between(-2.5,2.5),zz=z+between(-2.5,2.5),s=survey(xx,zz);
    const outside=xx<0||xx>100||zz<0||zz>100;
    if(s.gap<1.12||rand()<(outside?.42:.18))continue;
    const foreground=zz>81&&xx>15&&xx<83;
    const palm=rand()<(foreground?.86:.46);
    const h=(foreground?between(3.6,6.2):between(5.9,13.0))*(s.gap<2?.81:1);
    const phase=rand()*tau;
    if(xx>7.5&&xx<28.5&&zz>4.5&&zz<16)continue; // North temple sanctuary
    trees.push({x:xx,y:support(xx,zz)-.18,z:zz,h,palm,far:outside,phase,gap:s.gap});
  }
  for(let z=-5;z<106;z+=2.48)for(let x=-5;x<106;x+=2.48){
    const xx=x+between(-.97,.97),zz=z+between(-.97,.97),s=survey(xx,zz),outside=xx<0||xx>100||zz<0||zz>100;
    if(s.gap<.68||rand()<.24)continue;
    const size=Math.min(s.gap*.78,between(.70,2.28));
    plantSets[+outside].push({pos:[xx,support(xx,zz)-.055,zz],rot:[between(-.1,.1),rand()*tau,between(-.12,.12)],scale:[size,size*between(.78,1.28),size],color:new T.Color().setRGB(between(.54,1.08),between(.62,1.14),between(.62,.94))});
  }
  // Broken limestone at the head of the river, the exposed gorge and the
  // outer long trail. Distance keeps the full stone footprint out of play.
  for(let i=0;i<550;i++){
    const x=between(-3,103),z=between(-1,101),s=survey(x,z);
    if(s.gap<.95||s.gap>4.5||rand()<.25)continue;
    const d=Math.min(s.gap*.76,between(.56,2.84)),outside=x<0||x>100||z<0||z>100;
    rockSets[+outside].push({pos:[x,support(x,z)-.11,z],rot:[between(-.17,.17),rand()*tau,between(-.29,.29)],scale:[d,d*between(.46,.92),d*between(.67,.94)]});
  }
  // Rosettes of ribbon grass and occasional pendant red heliconia bracts.
  // Each pair of strips is folded about a lit ridge. Colour at the base
  // darkens as blades overlap, without an additional transparent card layer.
  function rosette(bloom){
    const positions=[],colors=[],indices=[];
    function point(p,c,k){
      positions.push(...p);colors.push(c[0]*k,c[1]*k,c[2]*k);
    }
    for(let i=0;i<15;i++){
      const a=i*2.4,dx=Math.cos(a),dz=Math.sin(a),h=between(.46,1.04),r=between(.17,.62);
      const w=between(.023,.057),tint=[between(.13,.29),between(.30,.43),between(.044,.077)];
      const p=(t,s=0)=>[dx*r*t*t-s*dz,h*t*(1.34-.79*t)-Math.abs(s)*.5,dz*r*t*t+s*dx];
      const n=positions.length/3;
      point(p(0),tint,.21);point(p(.50,-w),tint,.76);point(p(.52),tint,.95);
      point(p(.50,w),tint,.62);point(p(1),tint,1.12);
      indices.push(n,n+1,n+2,n+1,n+4,n+2,n,n+2,n+3,n+2,n+4,n+3);
    }
    if(bloom){
      const n=positions.length/3;
      for(const p of [[-.013,0,0],[.013,0,0],[.12,.99,0],[.094,.99,0],[0,0,-.013],[0,0,.013],[.11,.99,.013],[.11,.99,-.013]])
        point(p,[.24,.25,.043],1);
      indices.push(n,n+1,n+2,n,n+2,n+3,n+4,n+5,n+6,n+4,n+6,n+7);
      for(let i=0;i<6;i++){
        const y=.62+i*.067,x=.11*y,r=(i%2?-1:1)*(.23-.018*i),j=positions.length/3;
        point([x,y,0],[.58,.024,.011],1);
        point([x+r*.65,y+.029,-.044],[.88,.039,.012],1);
        point([x+r*.65,y+.029,.044],[.78,.037,.008],1);
        point([x+r*.26,y+.09,0],[1,.18,.012],1);
        point([x+r,y+.16,0],[1,.68,.054],1);
        indices.push(j,j+1,j+3,j+1,j+4,j+3,j,j+3,j+2,j+2,j+3,j+4,j,j+2,j+1,j+1,j+2,j+4);
      }
    }
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    geometry.setIndex(indices);geometry.computeVertexNormals();return geometry;
  }
  const grass=[],flowers=[];
  const herb=new T.MeshStandardMaterial({name:'Canopy sedges and heliconia',vertexColors:true,side:T.DoubleSide,roughness:.64});
  function tuft(p,size,flower=false){
    const tone=between(.48,.92);
    (flower?flowers:grass).push({pos:p,rot:[0,rand()*tau,0],scale:[size,size*between(.81,1.38),size],
      color:new T.Color(tone*between(.73,1.17),tone,tone*between(.73,1.17))});
  }
  // Limestone crests continue into soil behind each rock face. Soft talus,
  // trailing foliage and water-washed cobbles hide their formerly hard seams.
  const bankEnds=new Map(),profiles=new Map();
  for(const {footA,footB} of layout.banks){
    for(const p of [footA,footB])bankEnds.set(p,(bankEnds.get(p)||0)+1);
  }
  for(const [i,f] of layout.faces.entries()){
    const [a,b]=f.points;
    if(!bankEnds.has(a)||!bankEnds.has(b))continue;
    // The survey emits a pair of triangles for each stratum of a bank.
    // Their outer corners preserve the profile of a cut end exactly.
    const pair=layout.faces.slice(i,i+8);
    profiles.set(a,[a,...pair.filter((_,j)=>j%2===1).map(q=>q.points[2])]);
    profiles.set(b,[b,...pair.filter((_,j)=>j%2===0).map(q=>q.points[2])]);
  }
  // Projecting corners have two profiles ending at the same foot. Round
  // the return around the foot instead of exposing the triangular end caps.
  const joints=new Map(),joined=new Set(),shoulders=[];
  for(const [p,count] of bankEnds){
    if(count!==1)continue;
    const key=p.join(','),q=joints.get(key);
    if(!q){joints.set(key,p);continue;}
    const u=profiles.get(p),v=profiles.get(q),x=u[4][0]+v[4][0]-2*p[0],z=u[4][2]+v[4][2]-2*p[2];
    if(Math.abs(x*z)<.001||survey(p[0]+x*.2,p[2]+z*.2).gap<.01)continue;
    joined.add(p);joined.add(q);
    const m=u.map(([X,Y,Z],j)=>[p[0]+(X+v[j][0]-2*p[0])*.31,Y,p[2]+(Z+v[j][2]-2*p[2])*.31]);
    for(let i=1;i<u.length;i++){
      for(const side of [u,v]){
        const points=[side[i],m[i],m[i-1]];
        if(i>1)points.push(side[i-1]);
        draw.face(kit.cliff,points,[-x,.4,-z],.90);
      }
    }
    draw.face(kit.cliff,[u[4],m[4],v[4]],[0,1,0]);
    shoulders.push(m[2],m[4]);
    // Talus fills the exposed concave fold, set back from both routes at
    // the corner. Keep the rounded outer skin behind the controller line.
    const dx=Math.sign(x),dz=Math.sign(z);
    for(const [a,b,r,h] of [[.50,.53,.62,.45],[.71,.39,.47,.69],[.33,.81,.40,.20]]){
      const rock={pos:[p[0]+dx*a,p[1]+(m[4][1]-p[1])*h,p[2]+dz*b],
        scale:[r,r*1.52,r],rot:[0,(a+b)*7,.15],color:new T.Color(.81,.95,.88)};
      if(!overhang(rockGeo,rock))rockSets[0].push(rock);
    }
  }
  let edgeNo=0;
  for(const {footA:a,footB:b,crestA:c,crestB:d,inwardNormal:n} of layout.banks){
    // Return each rock ledge to its own footing. Sampling the next nearest
    // survey floor could otherwise send the apron through the tunnel below.
    const back=(p,q)=>[p[0]*.75+q[0]*.25,q[1]-.03,p[2]*.75+q[2]*.25];
    const ca=back(c,a),db=back(d,b);
    draw.face(kit.cliff,[c,d,db,ca],[-n[0],0,-n[2]]);
    for(const [p,q,s] of [[a,ca,-1],[b,db,1]]){
      if(bankEnds.get(p)!==1||joined.has(p))continue;
      const row=profiles.get(p);
      for(let i=1;i<row.length;i++)draw.face(kit.cliff,[row[i-1],row[i],q],
        [(b[0]-a[0])*s,0,(b[2]-a[2])*s]);
    }
    const inRiver=a[1]<-2.1&&a[0]>47&&a[0]<63,trail=a[0]<40||a[2]>83;
    const mixEdge=(p,q,t)=>p.map((v,k)=>v+(q[k]-v)*t);
    const t=rand(),crestPt=mixEdge(c,d,t);
    const lush=.5+.5*Math.cos(a[0]*1.42+a[2]*.81+Math.sin(a[0]*.61));
    if(!inRiver&&!trail&&edgeNo++%2)continue;
    // Start in crevices between the toe stones rather than distributing
    // plants evenly across the path. Draw only low growth near the player.
    for(let k=0;k<1+Math.floor(5*lush);k++){
      const [x,y,z]=mixEdge(a,b,rand()),r=between(.27,.66),off=between(.15,.43);
      tuft([x+n[0]*off,y+.072,z+n[2]*off],r);
    }
    if(lush>.26){
      for(let j=0;j<4;j++){
        const [x,y,z]=mixEdge(c,d,rand());
        tuft([x,y-.048,z],between(.42,1.21),j===0&&rand()<.36);
      }
    }
    for(let j=0;j<(inRiver?6:4);j++){
      const t=rand(),foot=a.map((v,k)=>v+(b[k]-v)*t),r=between(.12,inRiver?.83:.63);
      const off=-r*.19+between(-.18,.18);
      rockSets[0].push({pos:[foot[0]+n[0]*off,foot[1]+r*.15,foot[2]+n[2]*off],
        rot:[between(-.13,.13),between(0,tau),between(-.17,.17)],scale:[r,Math.min(.31,r*between(.49,.83)),r*.71],
        color:new T.Color().setRGB(between(.81,1.13),between(.84,1.15),between(.80,1.18))});
    }
    if(rand()<.92){
      const size=between(.74,1.64);
      const plant={pos:[crestPt[0],crestPt[1]-.06,crestPt[2]],rot:[.17,between(0,tau),.12],scale:[size,size*between(.56,1.06),size*.84],
        color:new T.Color().setRGB(.72,.88,.67)};
      // Where a retaining slope buries the crest, grow from its surface.
      if(survey(crestPt[0],crestPt[2]).gap>.08)
        plant.pos[1]=Math.max(plant.pos[1],support(crestPt[0],crestPt[2])-.05);
      plantSets[0].push(plant);
    }
  }
  // Water-smoothed pebbles and blades of sedge sit in the shallows. Keep the
  // highest grains below the step tolerance through the traversable ford.
  for(let j=0;j<245;j++){
    const z=between(47,72.2),side=rand()<.5?-1:1,widen=Math.min(1,Math.max(0,(z-57)/4)),taper=Math.max(.01,Math.min(1,(73.5-z)/5.65));
    const x=54+.54*widen+.55*Math.sin((z-44)*.29)*taper+side*((3.62+1.35*widen+.28*Math.sin(z*.53)+.13*Math.cos(z*1.71))*taper+between(-.48,.62));
    const f=layout.floors.find(q=>(q.material==='riverbed'||q.material==='riverbank')&&x>=q.x0&&x<=q.x1&&z>=q.z0&&z<=q.z1);
    if(!f)continue;
    const y=layout.grade(f,x,z),r=between(.06,.34);
    rockSets[0].push({pos:[x,y+.059,z],rot:[.09,rand()*tau,-.08],scale:[r,r*between(.14,.31),r*.73],
      color:new T.Color().setRGB(between(.80,1.30),between(.88,1.22),between(.72,1.12))});
    if(j%7===0){
      tuft([x,y+.038,z],between(.29,.72));
    }
  }
  for(const f of layout.floors.filter(q=>q.material==='dirt'||q.material==='paving')){
    const clusters=Math.ceil((f.x1-f.x0)*(f.z1-f.z0)/16);
    for(let i=0;i<clusters;i++){
      const cx=between(f.x0,f.x1),cz=between(f.z0,f.z1),patch=between(.18,.73);
      for(let j=0;j<14;j++){
        const x=clamp(cx+between(-patch,patch),f.x0+.02,f.x1-.02),z=clamp(cz+between(-patch,patch),f.z0+.02,f.z1-.02);
        const a=rand()*tau,l=between(.064,.21),w=l*between(.16,.32),dx=Math.cos(a),dz=Math.sin(a);
        const p=(t,s,h)=>{
          const u=x+dx*l*t-dz*w*s,v=z+dz*l*t+dx*w*s;
          return [u,layout.grade(f,u,v)+h,v];
        };
        const pts=[p(0,0,.007),p(.48,1,.015),p(1,0,.012),p(.48,-1,.010)];
        draw.face(j%3?kit.wood:kit.soil,pts,[0,1,0],between(.6,1.14));
      }
    }
  }
  for(let z=37;z<83;z+=1.75){
    const x=between(79.25,86.75),y=support(x,z,true),size=between(.71,1.73);
    plantSets[0].push({pos:[x,y-.05,z],rot:[.08,rand()*tau,.15],scale:[size,size*.84,size],color:new T.Color(.69,.85,.65)});
    if(z>43&&z<78&&rand()<.36)trees.push({x,y:y-.07,z,h:between(4.3,7),palm:true,far:false,phase:rand()*tau,gap:0});
  }
  // Lianas begin on a real bough. Their lowest point stays in the forest
  // and the alternating leaves are folded about the same hanging stem.
  function vine(start,end,h){
    const t=between(.28,.86),p=start.map((v,i)=>v+(end[i]-v)*t);
    const length=Math.min(h*.46,2*(survey(p[0],p[2]).gap-.52),between(1.6,4.8));
    if(length<1)return;
    const angle=rand()*tau,x=Math.cos(angle),z=Math.sin(angle);
    const point=u=>{
      const offset=.18*Math.sin(u*5.3)*Math.sin(u*2.5);
      return [p[0]+x*offset,p[1]-u*length,p[2]+z*offset];
    };
    let last=p;
    for(let i=1;i<=9;i++){
      const q=point(i/9),s=i%2?1:-1,r=between(.11,.29)*(1-i*.044);
      draw.beam(kit.rope,last,q,.012,.009,3);
      if(rand()<.75){
        const tip=[q[0]+s*x*r,q[1]-r*.83,q[2]+s*z*r];
        for(const side of [-1,1]){
          const edge=[q[0]+(s*x-side*z)*.42*r,q[1]-.15*r,q[2]+(s*z+side*x)*.42*r];
          draw.face(vineLeaves,[q,edge,tip],[0,1,0],1,[[.5,0],[(1+side)/2,.42],[.5,1]]);
        }
      }
      last=q;
    }
  }
  const vineLeaves=leaf.clone();vineLeaves.name='Canopy hanging liana leaves';
  vineLeaves.color.setRGB(.81,1.03,.61);
  const branchSeed=seed;
  for(const p of shoulders){
    tuft([p[0],p[1]-.04,p[2]],.69);
    plantSets[0].push({pos:[p[0],p[1]-.07,p[2]],rot:[.13,rand()*tau,.12],
      scale:[.82,.78,.76],color:new T.Color(.78,.91,.65)});
  }
  seed=branchSeed;
  let plants=grass.length+flowers.length;
  for(const [index,group] of [near,far].entries()){
    const stems=[],palms=[],sprays=[];
    function branch(a,b,r,color){
      const axis=b.map((v,j)=>v-a[j]);
      stems.push({pos:a,axis,scale:[r,Math.hypot(...axis),r],color});
    }
    for(const tree of trees.filter(t=>t.far===Boolean(index))){
      const {x,y,z,h,phase,palm}=tree,bark=new T.Color().setRGB(between(.76,1.16),between(.85,1.10),between(.75,.98));
      const drift=Math.min(h*between(.03,.12),tree.gap*.54),dx=Math.cos(phase)*drift,dz=Math.sin(phase)*drift;
      const trunkBase=[x,y,z],knee=[x+dx*.33,y+h*.31,z+dz*.33],top=[x+dx,y+h*(palm?.625:.58),z+dz],radius=h*(palm?.023:.035);
      branch(trunkBase,knee,radius,bark);branch(knee,top,radius*.82,bark);
      if(!index&&tree.gap>1.3){
        // Buttress roots terminate in the same terrain triangles as the trunk.
        for(let i=0;i<5;i++){
          const a=phase+i*tau/5,r=Math.min(radius*between(2.1,3.6),tree.gap*.65);
          const px=x+Math.cos(a)*r,pz=z+Math.sin(a)*r,py=support(px,pz)-.09;
          if(py<knee[1]-.4)branch([x+dx*.13,y+h*.13,z+dz*.13],[px,py,pz],radius*.52,bark);
        }
        if(rand()<.75)plantSets[0].push({pos:knee,rot:[.27,rand()*tau,.34],scale:[.92,.57,.92],
          color:new T.Color(.68,.89,.39)});
      }
      if(palm){
        const width=h*between(.83,1.06);
        const rot=[between(-.08,.08),phase,between(-.08,.08)];
        const offset=new T.Vector3(0,.611*h,0).applyEuler(new T.Euler(...rot,'YXZ'));
        palms.push({pos:[top[0]-offset.x,top[1]-offset.y,top[2]-offset.z],rot,scale:[width,h,width],color:new T.Color().setRGB(between(.78,1.12),between(.86,1.09),between(.65,.95))});
      }else{
        for(let j=0;j<6;j++){
          const a=phase+j*2.399,dist=h*between(.17,.33),tt=[top[0]+Math.cos(a)*dist,top[1]+h*between(.14,.28),top[2]+Math.sin(a)*dist];
          branch(top,tt,radius*.48,bark);
          if(!index&&rand()<.46)vine(top,tt,h);
          for(let k=0;k<8;k++){
            const ang=k*2.40+a,size=h*between(.35,.53),off=h*.117;
            sprays.push({pos:[tt[0]+Math.sin(ang)*off,tt[1]+between(-.15,.12)*h,tt[2]+Math.cos(ang)*off],
              rot:[between(-1.27,-.27),ang,between(-.72,.72)],scale:[size*1.28,size, size],color:new T.Color().setRGB(between(.77,1.14),between(.85,1.17),between(.71,1.03))});
          }
        }
      }
    }
    addMesh(group,trunkGeo,trunkMat,stems);
    for(const p of palms)while(p.scale[0]>.75&&overhang(crown['interior-lime'],p)){
      p.scale[0]*=.85;p.scale[2]*=.85;
    }
    addMesh(group,crown['interior-leaf'],rib,palms);
    addMesh(group,crown['interior-lime'],pinna,palms);
    const clear=sprays.filter(p=>!overhang(card,p));
    if(G.visual?.foliage){
      for(const p of clear){
        p.shadows=group===near;
        G.visual.foliage.add(group,'branch',p);
      }
    }else addMesh(group,card,spray,clear,index===0);
    const fans=[],ferns=[];
    for(const [i,plant] of plantSets[index].entries()){
      const frond=i%5===0;
      if(frond)plant.scale=[plant.scale[0]*1.12,plant.scale[1]*.83,plant.scale[2]*1.12];
      while(plant.scale[0]>.24&&overhang(frond?fern:fan,plant)){
        plant.scale[0]*=.76;plant.scale[2]*=.76;
      }
      if(plant.scale[0]<=.24&&overhang(frond?fern:fan,plant))continue;
      (frond?ferns:fans).push(plant);
    }
    plants+=fans.length+ferns.length;
    addMesh(group,fan,leaf,fans,false);addMesh(group,fern,leaf,ferns,false);
    addMesh(group,rockGeo,rockMat,rockSets[index]);
  }
  const originalGrass=rosette(false);
  if(G.visual?.foliage){
    for(const p of grass){
      p.scale[1]=Math.min(.58,p.scale[1]*.56);
      G.visual.foliage.add(near,'grass',p);
    }
  }else addMesh(near,originalGrass,herb,grass,false);
  addMesh(near,rosette(true),herb,flowers,false);
  return {trees:trees.length,plants,rocks:rockSets[0].length+rockSets[1].length,
    triangles,draws,cutaway(active){far.visible=!active;section.visible=active;}};
}

export { buildCanopyJungle };
