import { bayouRandom } from './bayou-materials.js';
import { createChasmMesher } from '../../shared/chasm-art.js';
import { bayouBlackwater } from './bayou-wetlands.js';

// The timber islands are separated by one continuous body of dark water.
// Cypress are planted outside the walkable hulls and instanced by age/shape.
function buildBayouEcology(G,layout,kit,root) {
  const T=G.THREE,waterY=-1.85,r=bayouRandom(710519),wetClock={value:0};
  // Sample every octave through the same periodic, filtered lattice. Arithmetic
  // hash variants on adjacent corners previously disagreed at distance and
  // made rectangular seams strikingly visible from the boarding jetty.
  const noiseSize=128,noiseBytes=new Uint8Array(noiseSize*noiseSize*4),noiseRandom=bayouRandom(29823);
  for(let i=0;i<noiseBytes.length;i+=4){const value=Math.floor(noiseRandom()*256);noiseBytes.set([value,value,value,255],i);}
  const noiseTexture=new T.DataTexture(noiseBytes,noiseSize,noiseSize,T.RGBAFormat);
  noiseTexture.wrapS=noiseTexture.wrapT=T.RepeatWrapping;noiseTexture.generateMipmaps=true;
  noiseTexture.minFilter=T.LinearMipmapLinearFilter;noiseTexture.magFilter=T.LinearFilter;noiseTexture.needsUpdate=true;
  const shadeCanvas=document.createElement('canvas');shadeCanvas.width=shadeCanvas.height=384;
  const occlusion=shadeCanvas.getContext('2d');occlusion.fillStyle='white';occlusion.fillRect(0,0,384,384);
  const shoreShade=new T.CanvasTexture(shadeCanvas);shoreShade.flipY=false;
  function shadow(x,z,rad,amount){
    const px=(x+46)*2,pz=(z+46)*2,gradient=occlusion.createRadialGradient(px,pz,0,px,pz,rad*2);
    gradient.addColorStop(0,`rgba(0,0,0,${amount})`);gradient.addColorStop(.45,`rgba(0,0,0,${amount*.7})`);gradient.addColorStop(1,'transparent');
    occlusion.fillStyle=gradient;occlusion.fillRect(px-rad*2,pz-rad*2,rad*4,rad*4);
  }
  // The buttressed base, flattened twig sprays and curtains under each elbow
  // are modelled together. Moss originates at the branch and hangs down.
  // Distant trees use a narrower branching hierarchy, with broad sprays
  // connected straight to the trunk. No view-dependent LOD transition.
  function treeTemplate(variant,far) {
    const rng=bayouRandom(1973+variant*5489),draw=createChasmMesher(T,kit);
    const {face,beam}=draw,dead=variant===3;
    const h=dead?11.5:12+variant*.92,leans=[.06+rng()*.65,.09+rng()*.51];
    const trunkAt=(y)=>[leans[0]*(y/h)**1.7,y,leans[1]*(y/h)**1.4];
    const lobes=far?3:6,sides=far?8:18,offset=rng()*6.3;
    let previous=null;
    for(const [fraction,rad,flare] of [[0,.85,.58],[.10,.61,.36],[.20,.39,.12],[.40,.29,.035],[.64,.21,.009],[.85,.09,.002],[1,.025,0]]){
      const y=h*fraction,mid=trunkAt(y);
      const ring=Array.from({length:sides},(_,j)=>{const a=j*2*Math.PI/sides+offset,rr=rad+flare*Math.cos(a*lobes+offset);
        return [mid[0]+rr*Math.cos(a),y,mid[2]+rr*Math.sin(a)];});
      if(previous)for(let j=0;j<sides;j++){
        const k=(j+1)%sides,a=(j+.5)*2*Math.PI/sides+offset;
        face(kit.bark,[previous[j],previous[k],ring[k],ring[j]],[Math.cos(a),.11,Math.sin(a)],.83+.14*(j%3),
          [[j*.25,previous[j][1]],[(j+1)*.25,previous[j][1]],[(j+1)*.25,y],[j*.25,y]]);
      }
      previous=ring;
    }
    if(!far)for(let j=0;j<6;j++){
      const angle=j*1.047+offset,dir=[Math.cos(angle),Math.sin(angle)],len=1.45+rng()*.7;
      const p=[dir[0]*len,-.06,dir[1]*len],base=[dir[0]*.36,1.65+rng(),dir[1]*.36];
      const a=[dir[0]*.55-dir[1]*.24,0,dir[1]*.55+dir[0]*.24],b=[dir[0]*.55+dir[1]*.24,0,dir[1]*.55-dir[0]*.24];
      const elbow=[p[0]*.54-dir[1]*.16,.59+rng()*.51,p[2]*.54+dir[0]*.16];
      for(const [side,edge] of [[1,a],[-1,b]]){
        const normal=[-dir[1]*side,.2,dir[0]*side];
        face(kit.bark,[edge,base,elbow],normal,.79,[[0,0],[.42,base[1]],[.16,.46]]);
        face(kit.bark,[edge,elbow,p],normal,.65,[[0,0],[.16,.46],[.27,-.36]]);
      }
    }
    const leafUV=[[.002,.502],[.498,.502],[.498,.998],[.002,.998]],mossUV=[[.502,.502],[.998,.502],[.998,.998],[.502,.998]];
    function spray(p,angle,span,rise,along,moss,shade) {
      const dx=Math.cos(angle),dz=Math.sin(angle),right=[-dz*span*.5,dx*span*.5];
      const end=[p[0]+dx*along,p[1]+rise,p[2]+dz*along];
      const wide=(v,side)=>[v[0]+side*right[0],v[1],v[2]+side*right[1]];
      const corners=moss?[wide(end,-1),wide(end,1),wide(p,1),wide(p,-1)]:[wide(p,-1),wide(p,1),wide(end,1),wide(end,-1)];
      face(kit.leaf,corners,[dx,.8,dz],shade,moss?mossUV:leafUV);
    }
    const branches=dead?9:far?13:22;
    for(let j=0;j<branches;j++){
      const f=j/branches,baseY=h*((dead?.38:.34)+f*.58),a=offset+j*2.399+rng()*.68;
      const len=(dead?2.6:variant===2?4.0:variant===1?2.9:3.25)*(.4+.68*Math.sin((.2+.78*f)*Math.PI))*(.74+rng()*.48);
      const start=trunkAt(baseY), elbow=[start[0]+Math.cos(a)*len*.45,baseY+.48+rng()*.9,start[2]+Math.sin(a)*len*.45];
      const tip=[start[0]+Math.cos(a)*len,elbow[1]+(dead?.4+rng():rng()*.52),start[2]+Math.sin(a)*len];
      if(far){
        beam(kit.bark,start,tip,.074,.089,3);
        if(!dead)for(let k=-1;k<=1;k++)spray(tip,a+k*1.96,3.9,1.97+rng(),1.85,false,.82+.22*rng());
        if(j%2===0&&f<.65)spray(tip,a,1.66,-2.54,.18,true,.88);
        continue;
      }
      beam(kit.bark,start,elbow,.108*(1-f)+.047,.105*(1-f)+.05,5);
      beam(kit.bark,elbow,tip,.052*(1-f)+.028,.061*(1-f)+.029,4);
      if(dead){
        const side=a+(j%2===1?-1:1)*.89;
        const twig=[tip[0]+.42*Math.cos(side),tip[1]+.33,tip[2]+.42*Math.sin(side)];
        beam(kit.bark,tip,twig,.024,.024,4);
        beam(kit.bark,elbow,[elbow[0]+.62*Math.cos(side),elbow[1]+.46,elbow[2]+.62*Math.sin(side)],.035,.045,4);
      }
      if(!dead)for(let k=0;k<4;k++){
        const t=.26+.21*k,px=elbow[0]+(tip[0]-elbow[0])*t,py=elbow[1]+(tip[1]-elbow[1])*t,pz=elbow[2]+(tip[2]-elbow[2])*t;
        spray([px,py,pz],a+(k%2?1:-1)*(.52+rng()*.84),1.7+rng()*1.19,(k%3===0?-.69:.61)+rng()*1.63,1.19+rng()*.84,false,.79+rng()*.39);
      }
      if(j%3!==0&&f<.78) {
        for(let k=0;k<2;k++)spray(elbow.map((x,i)=>x+(tip[i]-x)*k*.63),a+1.24+k*.49,
          .97+rng()*.98,-1.27-rng()*2.19,.07+rng()*.23,true,.87+rng()*.37);
      }
    }
    const group=new T.Group();draw.build(group);return group;
  }
  const padPolys=layout.pads.map(p=>p.points),segmentDistance=(x,z,a,b)=>{
    const dx=b[0]-a[0],dz=b[2]-a[2],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[2])*dz)/(dx*dx+dz*dz||1)));
    return Math.hypot(x-a[0]-t*dx,z-a[2]-t*dz);
  };
  function padDistance(x,z,poly){
    let inside=false,nearest=Infinity;
    for(let i=0,j=poly.length-1;i<poly.length;j=i++){
      const a=poly[i],b=poly[j];
      if((a[2]>z)!==(b[2]>z)&&x<(b[0]-a[0])*(z-a[2])/(b[2]-a[2])+a[0])inside=!inside;
      nearest=Math.min(nearest,segmentDistance(x,z,a,b));
    }
    return inside?0:nearest;
  }
  function routeSpace(x,z){
    let edge=Infinity;
    for(const poly of padPolys)edge=Math.min(edge,padDistance(x,z,poly));
    for(const p of layout.paths)for(let j=1;j<p.points.length;j++)edge=Math.min(edge,segmentDistance(x,z,p.points[j-1],p.points[j])-p.width*.5);
    return edge;
  }
  const groves=[[-12,37,16,69,44],[0,76,19,24,20],[17,-4,31,15,22],[55,-4,35,10,22],[98,14,22,18,20],[106,64,16,56,40],
    [25,51,9,13,4],[25,69,8,8,3],[37,28,4,7,2],[61,62,5,19,5],[68,34,7,8,3],[62,99,28,10,7],[13,106,32,13,16],[91,100,18,16,14],
    [-36,45,16,86,43],[45,-31,94,16,55],[133,45,17,93,45],[32,125,96,11,31]];
  const trees=[],forest=new T.Group();forest.name='bayou-cypress-groves';root.add(forest);
  for(const [cx,cz,rx,rz,count] of groves)for(let i=0,accepted=0;i<count*13&&accepted<count;i++){
    const a=r()*6.283,rad=Math.sqrt(r()),x=cx+rx*rad*Math.cos(a),z=cz+rz*rad*Math.sin(a);
    const scale=.55+r()*.88,variant=r()<.078?3:Math.floor(r()*3);
    if(routeSpace(x,z)<2.8*scale||trees.some(p=>Math.hypot(p.x-x,p.z-z)<(p.scale+scale)*2.10))continue;
    if(x>33&&x<69&&z>95&&z<120)continue;
    const far=routeSpace(x,z)>15;
    // Each horizon sector can be culled without traversing individual trees.
    const sector=Math.abs(x-50)>Math.abs(z-50)?(x<50?'west':'east'):(z<50?'north':'south');
    trees.push({x,z,scale,yaw:r()*6.283,variant,far,sector});accepted++;
  }
  // The mill and bonded stores tanks stand on independent pilings.
  // Remove overhanging crowns only after seeding the surrounding groves.
  for(let i=trees.length-1;i>=0;i--){
    const {x,z,scale}=trees[i];
    const crown=7.5*scale;
    if(Math.hypot(x-85.2,z-5.65)<crown+2.35||Math.hypot(x-24.8,z-14.25)<crown+2.5)trees.splice(i,1);
  }
  for(const tree of trees)shadow(tree.x-.65*tree.scale,tree.z+.55*tree.scale,tree.scale*4.2,.74);
  for(const b of layout.buildings){
    const radius=Math.min(b.x1-b.x0,b.z1-b.z0)*.81;
    const n=Math.max(1,Math.ceil(Math.max(b.x1-b.x0,b.z1-b.z0)/radius));
    for(let j=0;j<n;j++)shadow(b.axis==='x'?b.x0+(b.x1-b.x0)*(j+.5)/n:(b.x0+b.x1)*.5,
      b.axis==='z'?b.z0+(b.z1-b.z0)*(j+.5)/n:(b.z0+b.z1)*.5,radius,.66);
  }
  for(const p of layout.paths){
    for(let j=1;j<p.points.length;j++){
      const a=p.points[j-1],b=p.points[j],n=Math.ceil(Math.hypot(a[0]-b[0],a[2]-b[2])/(p.width*.42));
      for(let k=0;k<=n;k++)shadow(a[0]+k*(b[0]-a[0])/n,a[2]+k*(b[2]-a[2])/n,p.width*.85,.51);
    }
  }
  shoreShade.needsUpdate=true;
  const water=bayouBlackwater(T,layout,trees,waterY,wetClock,noiseTexture,shoreShade);
  root.add(water);
  const transform=new T.Object3D();let treeTriangles=0,treeDraws=0;
  for(const far of [false,true])for(let v=0;v<4;v++){
    const template=treeTemplate(v,far),group=trees.filter(t=>t.variant===v&&t.far===far);
    for(const sector of far?['north','east','south','west']:['inner']){
      const items=far?group.filter(t=>t.sector===sector):group;
      if(!items.length)continue;
      for(const part of template.children){
        const mesh=new T.InstancedMesh(part.geometry,part.material,items.length);
        const tint=new T.Color();
        items.forEach((item,i)=>{
          transform.position.set(item.x,waterY-.15,item.z);transform.rotation.y=item.yaw;
          transform.scale.set(item.scale,item.scale*(.91+.14*Math.abs(Math.sin(item.x))),item.scale);
          transform.updateMatrix();mesh.setMatrixAt(i,transform.matrix);
          const f=.5+.5*Math.sin(item.x*1.35+item.z*2.56);
          mesh.setColorAt(i,tint.setRGB(.70+f*.58,.83+.24*f,.83-.11*f));
        });
        mesh.name='bayou-cypress-'+sector+'-'+v+'-'+part.material.name;
        mesh.castShadow=mesh.receiveShadow=!far;
        mesh.computeBoundingSphere();forest.add(mesh);
        treeTriangles+=items.length*part.geometry.attributes.position.count/3;treeDraws++;
      }
    }
  }
  const ground=createChasmMesher(T,kit),{face,lathe,beam}=ground;
  // Root mats and clumps change from low marsh sedges at the silt toe to
  // raised grasses on the crest. Keep the interiors of the two yards open.
  // The legacy atlas consumes two samples per quad and three per blade.
  // Keep the same sequence for every downstream bank, root, lily and knee.
  function tussock(p,height,cane=false){
    const [x,y,z]=p,a=r()*Math.PI,span=(cane?.35:.49)*height;
    if(G.visual?.foliage){
      G.visual.foliage.plant(root,'grass',[x,y-.035,z],span*2,height,a);
      for(let i=0;i<3*2+7*3;i++)r();
      return;
    }
    for(let j=0;j<3;j++){
      const dx=Math.cos(a+j*1.047)*span,dz=Math.sin(a+j*1.047)*span;
      const u=cane?.502:.002,h=y+height*(.71+.43*r());
      face(kit.leaf,[[x-dx,y-.045,z-dz],[x+dx,y-.045,z+dz],[x+dx,h,z+dz],[x-dx,h,z-dz]],
        [dz,.5,-dx],.78+.32*r(),[[u,.002],[u+.496,.002],[u+.496,.498],[u,.498]]);
    }
    for(let j=0;j<7;j++){
      const dir=a+j*2.39,dx=Math.cos(dir),dz=Math.sin(dir),w=.012+r()*.012;
      const h=height*(.35+.51*r()),d=h*.41;
      const mid=[x+dx*d*.38,y+h*.62,z+dz*d*.38],edge=side=>[mid[0]-side*dz*w,mid[1],mid[2]+side*dx*w];
      face(kit.sedge,[[x,y-.057,z],edge(-1),[x+dx*d,y+h,z+dz*d],edge(1)],[dx,.32,dz],.61+.47*r());
    }
  }
  function inPassage(p){
    return layout.paths.some(path=>path.points.slice(1).some((b,i)=>
      segmentDistance(p[0],p[2],path.points[i],b)<path.width*.5+.6));
  }
  const bankSamples=layout.bankPlanting;
  for(let i=0;i<bankSamples.length;i++){
    const b=bankSamples[i],{normal:[nx,nz],top,shelf,toe}=b;
    if(inPassage(top)||inPassage(shelf))continue;
    if(r()>.12)tussock(top,.42+r()*.44);
    if(r()>.29)tussock(shelf,.59+r()*.84,r()<.29);
    if(r()>.41)tussock(toe,.84+r()*.64,true);
    if(i%6===1){
      const [x,y,z]=shelf,thick=.085+r()*.095,run=.62+r()*.67;
      beam(kit.bark,[x-.42*nz,y-.11,z+.42*nx],[x+nz*run,y-.23,z-nx*run],thick,thick*.82,7);
      beam(kit.bark,[x+.21*nz,y-.08,z-.21*nx],[x+.77*nx,y-.34,z+.67*nz],.053,.049,5);
    }
    if(i%4===0){
      const [x,y,z]=toe,h=.21+r()*.25,rad=.27+r()*.25;
      lathe(kit.mud,x,y-h*.7,z,[[0,rad],[h*.5,rad*1.05],[h,.58*rad]],7,r()*4);
    }
  }
  let reeds=0,lilies=0,knees=0;
  for(const tree of trees){
    if(tree.x<-8||tree.x>108||tree.z<-8||tree.z>109)continue;
    for(let i=0;i<5;i++){
      const a=r()*6.283,radius=1.24+r()*2.8,x=tree.x+Math.cos(a)*radius,z=tree.z+Math.sin(a)*radius;
      if(routeSpace(x,z)<.48)continue;
      const h=.24+r()*.75,thick=.09+r()*.12;
      lathe(kit.bark,x,waterY-.025,z,[[0,thick*1.34],[h*.36,thick],[h*.86,thick*.36],[h,.012]],6,a);knees++;
    }
  }
  for(let i=0;i<1580;i++){
    const x=-5+r()*108,z=-2+r()*105,d=routeSpace(x,z);
    if(d<.86||d>5.7)continue;
    if(r()<.53){
      if(d>3.7)continue;
      tussock([x,waterY,z],.77+r()*.82,r()<.61);
      reeds++;
    }else{
      for(let j=0;j<5;j++){
        const px=x+(r()-.5)*1.3,pz=z+(r()-.5)*1.3,rad=.10+r()*.18,a=r()*6.283,y=waterY+.012+.01*r();
        const points=[[px,y,pz]];
        for(let k=0;k<11;k++){const b=a+k*.55;points.push([px+rad*Math.cos(b),y+.008*Math.sin(b),pz+rad*.81*Math.sin(b)]);}
        face(kit.moss,points,[0,1,0],.62+r()*.43);lilies++;
      }
    }
  }
  // Damp planking has a continuous thin film with exposed grain and seams.
  // Change roughness in the existing wood pass to avoid z-fighting and hard
  // alpha edges between boards and an extra layer of opaque blue water.
  const oldWet=kit.wet.onBeforeCompile.bind(kit.wet),oldWetKey=kit.wet.customProgramCacheKey();
  kit.wet.onBeforeCompile=(s,renderer)=>{
    oldWet(s,renderer);s.uniforms.byWetNoise={value:noiseTexture};
    s.vertexShader='varying vec2 byWetXZ;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nbyWetXZ=position.xz;');
    s.fragmentShader='varying vec2 byWetXZ;uniform sampler2D byWetNoise;\n'+s.fragmentShader.replace('#include <normal_fragment_begin>',`#include <normal_fragment_begin>
      vec2 swampFilmUv=byWetXZ*.44;
      vec2 swampWarp=texture2D(byWetNoise,(swampFilmUv*.31+.5)/128.).rg;
      float swampPatch=texture2D(byWetNoise,(swampFilmUv+swampWarp*1.65+.5)/128.).r;
      float swampWater=smoothstep(.29,.73,swampPatch);
      roughnessFactor=mix(roughnessFactor,.18,.35+.60*swampWater);
      diffuseColor.rgb=mix(diffuseColor.rgb*.92,vec3(.055,.077,.054),.33*swampWater);`);
  };
  kit.wet.customProgramCacheKey=()=>oldWetKey+'-waterlogged';
  const undergrowth=ground.build(root);
  return {forest,water,stats:{trees:trees.length,treeDraws,treeTriangles,reeds,lilies,knees,undergrowthTriangles:undergrowth.triangles},
    update(dt){wetClock.value+=Math.min(.1,Math.max(0,dt||0));}};
}

export { buildBayouEcology };
