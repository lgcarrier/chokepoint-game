import { createChasmMesher } from '../../shared/chasm-art.js';
import { whiteoutBridge, whiteoutSkyline } from './whiteout-alpine.js';
import { createSwitchbackNeedles, growSwitchbackFir } from '../../shared/switchback-landscape.js';
import { chasmMountainRelief, chasmTriplanarReliefShader } from '../../shared/chasm-environment.js';
import { whiteoutGraniteShader } from './whiteout-rock.js';

// All static ice, timber, snow and granite share the same material batches
// as the props. The repeated firs use Switchback's native branch meshes.
function buildWhiteoutTerrain(G,layout,kit,draw,root,tracks){
  const T=G.THREE,{face,box,beam,lathe}=draw;
  const iceFinish=(name,color,roughness)=>{
    const mat=kit.ice.clone();mat.name='whiteout-'+name;mat.color.setHex(color);
    mat.roughness=roughness;mat.side=T.DoubleSide;mat.vertexColors=true;return mat;
  };
  kit.darkIce??=iceFinish('ice-kickplate',0x3a6d81,.48);
  kit.darkIce.customProgramCacheKey=()=>'whiteout-weathered-ice-foot';
  kit.darkIce.onBeforeCompile=s=>{
    s.uniforms.graniteTile={value:kit.canyonGranite.userData.graniteTile};
    s.vertexShader='varying vec3 footPoint;varying float footHeight;\n'+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nfootPoint=position;footHeight=uv.y-1024.;');
    s.fragmentShader='uniform sampler2D graniteTile;varying vec3 footPoint;varying float footHeight;\n'+s.fragmentShader
      .replace('#include <map_fragment>',`
        vec2 plane=vec2(footPoint.x+footPoint.z,footPoint.y);
        float inclusions=texture2D(graniteTile,plane*vec2(.51,1.2)).r;
        float edge=footHeight>=-.001 && footHeight<=1.001
          ? smoothstep(.28,1.,abs(footHeight-.5)*2.+(inclusions-.5)*1.5) : 0.;
        diffuseColor.rgb=mix(vec3(.047,.115,.15),vec3(.17,.29,.32),
          smoothstep(.30,.7,inclusions)*.48+.48*edge);`);
  };
  const materials={...kit,canyonGranite:kit.canyonGranite||kit.cliffRock,caveWall:iceFinish('blue-ice-wall',0x87bbca,.38),
    caveVault:iceFinish('deep-vault',0x7199aa,.45)};
  // Soften the dark crevasse engraving on the broad cave walls. Cloudy
  // scattering is strongest near the surface of the glacial intrusions.
  for(const key of ['caveWall','caveVault']){
    const m=materials[key];m.bumpScale=.016;
    m.emissive.setHex(key==='caveWall'?0x244959:0x173940);m.emissiveIntensity=.38;
    m.customProgramCacheKey=()=>'whiteout-cloudy-ice-3';
    m.onBeforeCompile=shader=>{
      shader.uniforms.graniteTile={value:kit.canyonGranite.userData.graniteTile};
      shader.vertexShader='varying vec3 icePoint,iceNormal;\n'+shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\nicePoint=position;iceNormal=normal;');
      shader.fragmentShader='uniform sampler2D graniteTile; varying vec3 icePoint,iceNormal;\n'+shader.fragmentShader
        .replace('#include <map_fragment>',`#include <map_fragment>
        vec3 nIce=abs(normalize(iceNormal));
        vec2 iceUV=nIce.y>.72?icePoint.xz:(nIce.x>nIce.z?icePoint.zy:icePoint.xy);
        vec4 mineral=texture2D(graniteTile,iceUV*.24);
        float bubbles=mineral.r;
        float cloud=texture2D(graniteTile,iceUV*.068).r;
        vec3 crack=texture2D(map,iceUV*.116+vec2(.019*cloud,.011*bubbles)).rgb;
        float pressure=dot(icePoint,vec3(.47,1.36,-.35))+.52*sin(icePoint.z*.68)+.19*sin(icePoint.x*1.56);
        float seam=abs(sin(pressure+.33*bubbles));
        float silt=(1.-smoothstep(.035,.26,seam))*(.22+.68*bubbles);
        float pale=(1.-smoothstep(.017,.10,abs(sin(pressure+.29+.22*bubbles))))*.29;
        float trappedAir=dot(diffuseColor.rgb,vec3(.21,.61,.18));
        float clarity=smoothstep(.12,.74,.56*crack.g+.44*trappedAir+.62*(cloud-.44)+.53*(bubbles-.49));
        vec3 blue=mix(vec3(.012,.117,.176),vec3(.60,.91,.94),clarity);
        blue+=vec3(.26,.33,.36)*mineral.a*smoothstep(.41,.68,cloud);
        diffuseColor.rgb=mix(mix(blue,vec3(.12,.17,.18),silt*.61),vec3(.69,.82,.83),pale*bubbles);
        diffuseColor.rgb*=.76+.39*crack;
        `).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
          roughnessFactor=.23+.26*clarity+.08*bubbles;`)
        .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
          vec2 slope=(mineral.gb-.5)*.51;
          vec3 grit=nIce.y>.72?vec3(slope.x,0.,slope.y):(nIce.x>nIce.z?vec3(0.,slope.y,slope.x):vec3(slope,0.));
          normal=normalize(normal-mat3(viewMatrix)*grit);`);
    };
  }
  materials.bridgeWood=kit.bridgeWood.clone();
  materials.bridgeWood.polygonOffset=true;
  materials.bridgeWood.polygonOffsetFactor=-1;
  materials.bridgeWood.polygonOffsetUnits=-2;
  materials.bridgeWood.name='whiteout-weathered-deck';
  materials.bridgeWood.customProgramCacheKey=()=>'whiteout-weathered-deck';
  materials.bridgeWood.onBeforeCompile=shader=>{
    shader.uniforms.graniteTile={value:kit.canyonGranite.userData.graniteTile};
    shader.vertexShader='varying vec3 deckPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\ndeckPoint=position;');
    shader.fragmentShader='uniform sampler2D graniteTile;varying vec3 deckPoint;\n'+shader.fragmentShader
      .replace('#include <map_fragment>',`#include <map_fragment>
        float board=floor((deckPoint.x-34.)*2.);
        float age=fract(sin(board*17.3)*4358.27);
        float knotZ=.25+2.9*age, across=fract((deckPoint.x-34.)*2.)-.5;
        vec2 knot=vec2(across-.29*sin(board*2.1),(deckPoint.z-38.-knotZ)*1.85);
        float bend=.16*exp(-2.8*dot(knot,knot))+.026*sin(deckPoint.z*4.+board);
        float fibre=texture2D(graniteTile,vec2(deckPoint.x*1.83+bend,deckPoint.z*.12+age)).r;
        float colour=dot(diffuseColor.rgb,vec3(.32,.55,.13));
        vec3 cedar=mix(vec3(.048,.032,.022),vec3(.46,.32,.22),clamp(.49*fibre+1.82*colour,0.,1.));
        float frost=smoothstep(1.23,1.81,abs(deckPoint.z-40.)+.82*(fibre-.53));
        float end=max(34.-deckPoint.x,deckPoint.x-69.);
        frost=max(frost,smoothstep(.28,1.16,end+1.37*(fibre-.5)+.18*sin(deckPoint.z*4.)));
        float edge=smoothstep(.41,.5,abs(across));
        diffuseColor.rgb=cedar*(.66+.55*age)*(1.-.53*exp(-35.*dot(knot,knot))-.47*edge);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.68,.78,.86),frost*.9);`);
  };
  const slice=new T.Group();slice.name='whiteout-section-shell';root.add(slice);
  const removable=createChasmMesher(T,kit),ground=[],section=[];
  for(const f of layout.faces){
    if(f.render===false)continue;
    const bedrock=f.id==='canyon-crest'||f.id==='canyon-apron'||f.id==='snowfield'||f.id==='perimeter-strata'||
      f.id.startsWith('talus')||f.id.endsWith('-mountain')||f.id.endsWith('-portal');
    if(bedrock){(f.sectionShell?section:ground).push(f);continue;}
    // Encode relative height solely on the cave kickplates. Their perimeter
    // blends with the sill even as the gallery floor climbs and turns.
    const trimUV=f.id.endsWith('-wall-kickplate') ?
      f.points.map(([x,y,z],i)=>[x+z,1024+(i===1||i===2?1:0)]) : undefined;
    const boardUV=f.material==='bridgeWood'?f.points.map(([x,,z])=>[z+Math.floor(f.points[0][0]*2)*.73,x]):null;
    (f.sectionShell?removable:draw).face(materials[f.material],f.points,f.normal,f.shade??1,boardUV||trimUV);
  }
  const alpine=whiteoutAlpineMaterial(G,kit,tracks);
  whiteoutGroundMesh(T,ground,alpine,root,layout);
  whiteoutGroundMesh(T,section,alpine,slice,layout);
  const skyline=whiteoutSkyline(layout,kit,draw);
  whiteoutBridge(layout,kit,draw);
  const d=layout.bridgeAt;
  for(const side of [-1,1]){
    const z=40+side*1.77;
    let last=null;
    for(let i=0;i<=28;i++){
      const x=34+35*i/28,y=d(x),t=i/28;
      const high=y+1.12+2.2*(2*t-1)**2,here=[x,high,z];
      if(last){
        beam(kit.charcoal,last,here,.073,.073,6);
        beam(kit.rope,[last[0],d(last[0])+1.04,z-side*.025],[x,y+1.04,z-side*.025],.037,.037,6);
        beam(kit.rope,[last[0],d(last[0])+.46,z],[x,y+.46,z],.021,.021,5);
        beam(kit.charcoal,[last[0],d(last[0])-.18,z],[x,y-.18,z],.093,.085,6);
      }
      if(i%2===0)beam(kit.charcoal,[x,y-.19,z],here,.024,.024,5);
      if(i%4===0||i===28)beam(kit.bridgeWood,[x,y-.24,z],[x,y+1.11,z],.082,.088);
      last=here;
    }
    for(const end of [-1,1]){
      const x=end===-1?34:69,anchor=x+end*2.18;
      beam(kit.timber,[x,3.54,z],[x,7.46,z],.17,.17,8);
      beam(kit.charcoal,[x,7.30,z],[anchor,4.12,z+side*.33],.066,.066,6);
      lathe(kit.charcoal,x,7.12,z,[[0,.213],[.13,.205]],8);
      box(kit.cliffRock,anchor-.31,3.77,z+side*.33-.3,anchor+.31,4.22,z+side*.33+.3);
      // The backstay bears on an iron shoe pinned into the exposed abutment.
      const az=z+side*.33;
      box(kit.charcoal,anchor-.23,4.218,az-.17,anchor+.23,4.27,az+.17);
      for(const offset of [-.14,.14])lathe(kit.bronze,anchor+offset,4.258,az,[[0,.046],[.042,.046]],6);
      for(const y of [6.88,7.16]){
        box(kit.charcoal,x-.19,y,z-.19,x+.19,y+.083,z+.19);
        beam(kit.bronze,[x,y+.041,z+side*.18],[x,y+.041,z+side*.211],.032,.032,6);
      }
    }
  }
  // Exposed floor beams sit on the lower cables. From the river the beams,
  // saddles and retaining bolts cast separate shadows under the planks.
  for(let i=0;i<=14;i++){
    const x=34.2+i*34.6/14,y=d(x)-.26;
    box(kit.bridgeWood,x-.105,y-.12,38.04,x+.105,y+.10,41.96);
    for(const side of [-1,1]){
      const z=40+side*1.78;
      box(kit.charcoal,x-.125,y-.13,z-.13,x+.125,y-.093,z+.13);
      for(const offset of [-.081,.081])
        lathe(kit.charcoal,x+offset,y-.156,z,[[0,.028],[.052,.028]],6);
    }
  }
  for(let i=1;i<70;i++){
    const x=34+i*.5,y=d(x);
    face(kit.shade,[[x-.012,y+.005,38.23],[x+.013,y+.005,38.23],
      [x+.013,y+.005,41.77],[x-.012,y+.005,41.77]],[0,1,0],.82);
    for(const dir of [-1,1]){
      const z=40+dir*1.75,w=.15+.14*Math.cos(i*1.73)+.07*Math.sin(i*.71);
      face(kit.snow,[[x-.47,d(x-.47)+.012,z],[x-.02,y+.013,z],
        [x-.04,y+.014,z-dir*w],[x-.32,d(x-.32)+.014,z-dir*w*.56]],[0,1,0],.90);
    }
  }
  // Fir shoring and individual ice teeth frame the openings; the central
  // part of every cross section has at least standing-height clearance.
  function shore(s,branch){
    const center=branch?layout.sideSection(s):layout.caveSection(s);
    const p=(u,h)=>branch?[s,center.y+h,center.z+u]:[center.x+u,center.y+h,s];
    const width=branch?2.54:3.24;
    for(const dir of [-1,1]){
      beam(kit.timber,p(dir*width,-.04),p(dir*(width-.24),3.47),.12,.13);
      beam(kit.timber,p(dir*(width-.11),2.34),p(dir*(width-1.05),3.52),.095,.10);
      for(const height of [.28,2.11,2.26,3.05]){
        const [x,y,z]=p(dir*(width-.24*(height+.04)/3.51),height);
        box(height===2.11?kit.red:kit.charcoal,x-.143,y,z-.143,x+.143,y+.094,z+.143);
        if(height===2.26)lathe(kit.bronze,x,y+.094,z,[[0,.156],[.047,.156]],8);
      }
      const origin=p(dir*(width-.21),3.19);
      box(kit.charcoal,origin[0]-.15,origin[1],origin[2]-.14,origin[0]+.15,origin[1]+.10,origin[2]+.14);
    }
    beam(kit.timber,p(-width+.13,3.51),p(width-.13,3.51),.15,.16);
    const [x,y,z]=p(.58,2.83);
    beam(kit.charcoal,p(.58,3.51),p(.58,3.16),.024,.024,6);
    lathe(kit.charcoal,x,y+.28,z,[[0,.184],[.09,.111],[.135,.057]],10);
    lathe(kit.lamplight,x,y+.05,z,[[0,.075],[.21,.098],[.23,.086]],8);
    lathe(kit.charcoal,x,y,z,[[0,.112],[.065,.105]],8);
    for(let i=0;i<4;i++){
      const a=i*Math.PI/2,dx=.104*Math.cos(a),dz=.104*Math.sin(a);
      beam(kit.charcoal,[x+dx,y+.03,z+dz],[x+dx,y+.31,z+dz],.01);
    }
  }
  const bores=[[[37.2,45.3,54.8,68.7,75.7],false],[[70.1,76.9],true]];
  for(const [runs,branch] of bores)for(const a of runs)shore(a,branch);
  for(const [runs,branch] of bores){
    let prev;
    for(let i=0;i<runs.length-1;i++)for(let j=0;j<=10;j++){
      if(i&&j===0)continue;
      const t=j/10,a=runs[i]+t*(runs[i+1]-runs[i]);
      const s=branch?layout.sideSection(a):layout.caveSection(a);
      const y=s.y+3.42-.41*Math.sin(t*Math.PI);
      const current=branch?[a,y,s.z+.58]:[s.x+.58,y,a];
      if(prev)beam(kit.charcoal,prev,current,.021,.021,5);
      prev=current;
    }
  }
  // Mineral seeps feed groups of different ages on a single fracture.
  // The entrance collars have their own ice. Hide these roof pendants with
  // the removed vault when exposing the gallery in the sectional view.
  function seep(station,branch,dir,salt){
    const count=3+salt%4;
    for(let j=0;j<count;j++){
      const fan=j/(count-1)-.5,along=station+fan*(1.4+.12*salt);
      const s=branch?layout.sideSection(along):layout.caveSection(along);
      const radius=branch?3.2:4.05,off=dir*radius*(.42+.17*Math.cos(j*1.9+salt)+.06*fan);
      const x=branch?along:s.x+off,z=branch?s.z+off:along;
      const h=.18+.60*(1-Math.abs(fan)*1.56)+.19*Math.cos(salt+j*2.42);
      const rootHeight=s.y+4.58-Math.abs(off/radius)**2*2.35;
      const r=.045+.096*h;
      removable.lathe(kit.icicle,x,rootHeight-h,z,[[0,.004],[h*.57,r*.52],[h*.86,r],[h,r*1.43]],6,along);
    }
  }
  for(const [z,dir,salt] of [[41.8,-1,9],[47.7,1,3],[52.8,-1,6],[59.1,1,8],[67.8,-1,5],[70.2,1,3]])seep(z,false,dir,salt);
  seep(74.5,true,1,5);seep(79.5,true,-1,7);
  removable.build(slice);
  const needles=createSwitchbackNeedles(T);
  // Rime settles on the upper surfaces of the existing spruce sprays.
  const canvas=needles.map.image,ctx=canvas.getContext('2d'),pix=ctx.getImageData(0,0,canvas.width,canvas.height);
  for(let y=0;y<canvas.height;y++)for(let x=0;x<canvas.width;x++){
    const i=(y*canvas.width+x)*4;
    if(!pix.data[i+3])continue;
    const vein=Math.sin(.115*y+1.1*Math.sin(.048*x))+.62*Math.cos(.089*x-.067*y)+.31*Math.sin(.22*x+.14*y);
    const frost=Math.max(0,Math.min(1,(vein+.05)*1.4))*.81;
    // Leave individual needle tips visible between the patches of rime.
    const fringe=Math.abs(x-canvas.width*.5)/(canvas.width*.5);
    pix.data[i+3]*=Math.min(1,Math.max(.05,(1.08-fringe)*2.1+.21*Math.cos(.36*y+.031*x)));
    for(let k=0;k<3;k++)pix.data[i+k]=pix.data[i+k]*(1-frost)+[201,215,220][k]*frost;
  }
  ctx.putImageData(pix,0,0);needles.map.needsUpdate=true;
  needles.alphaTest=.38;
  const pose=new T.Object3D();
  for(let v=0;v<3;v++){
    const proto=createChasmMesher(T,kit),group=new T.Group(),list=layout.trees.concat(skyline.trees).filter(t=>t.v===v);
    growSwitchbackFir(proto,kit.timber,needles,v,v===1);
    // Offset shorter, hanging fans between the taller trees' primary whorls.
    for(let k=0;k<(v===1?24:36);k++){
      const a=k*2.399+v*1.44,c=Math.cos(a),s=Math.sin(a);
      const h=1+k*.143,len=(1.57-.18*h)*(1+.21*Math.sin(k*4.4));
      const p=(u,l,y)=>[len*(c*u-s*l),h+y,len*(s*u+c*l)];
      proto.face(needles,[p(0,0,0),p(.52,-.27,-.24),p(1,0,-.62),p(.49,.27,-.25)],
        [c*.53,1,s*.53],.85+.025*h,[[.5,0],[0,.54],[.5,1],[1,.54]]);
    }
    proto.build(group);
    for(const part of group.children){
      const inst=new T.InstancedMesh(part.geometry,part.material,list.length);
      inst.name='whiteout-fir-'+v+'-'+part.material.name;inst.castShadow=true;inst.receiveShadow=true;
      list.forEach((t,i)=>{
        const scale=t.h/7;
        pose.position.set(t.x,t.y-.20,t.z);pose.rotation.set(0,t.angle,0);
        pose.scale.set(scale*(1.13+.13*Math.sin(t.angle)),scale,scale*1.12);pose.updateMatrix();
        inst.setMatrixAt(i,pose.matrix);
      });
      inst.computeBoundingSphere();root.add(inst);
    }
  }
  return {crags:skyline.crags,rimFirs:skyline.trees.length,trees:layout.trees.length,groundTriangles:layout.faces.filter(f=>f.id==='snowfield').length,
    bridgePlanks:70,caveKickplates:layout.faces.filter(f=>f.id.endsWith('kickplate')).length,
    canyonBanks:layout.canyonGeology.banks.length,steepCanyonFaces:layout.canyonGeology.steepFaces,
    canyonSnowShelves:layout.canyonGeology.snowShelves,canyonTalusFans:layout.canyonGeology.talusFans,mountainRibs:layout.faces.filter(f=>f.id.endsWith('-mountain')).length};
}

// The physical survey is a triangle mesh, but snow and the glacier edge are
// continuous across it. Average the local grade for shading alone, keeping
// the exact collision vertices and the sharp profile of large cliff breaks.
function whiteoutGroundMesh(T,faces,material,root,layout){
  const vertices=[],triangles=[],weights=[],gallery=[],counts=[],indices=new Map();
  function vertex(p,ice){
    const key=p.join(',');
    let i=indices.get(key);
    if(i==null){
      i=vertices.length/3;indices.set(key,i);
      vertices.push(...p);weights.push(0);counts.push(0);
      // Give the entire gallery a continuous ice bed, feathering the snow
      // across its three thresholds instead of cutting at triangle edges.
      const [x,y,z]=p,main=layout.caveSection(z),side=layout.sideSection(x);
      const tunnel=Math.min(5.9-Math.abs(x-main.x),z-34,79-z,3-Math.abs(y-main.y));
      const lateral=Math.min(5.1-Math.abs(z-side.z),x-67,83.5-x,3-Math.abs(y-side.y));
      gallery.push(Math.max(0,Math.min(1,.5*Math.max(tunnel,lateral))));
    }
    weights[i]+=ice?1:0;counts[i]++;return i;
  }
  for(const f of faces){
    const ids=f.points.map(p=>vertex(p,f.material==='ice'));
    for(let i=1;i<ids.length-1;i++){
      const [a,b,c]=[f.points[0],f.points[i],f.points[i+1]];
      const u=b.map((v,j)=>v-a[j]),v=c.map((n,j)=>n-a[j]);
      const dot=(u[1]*v[2]-u[2]*v[1])*f.normal[0]+(u[2]*v[0]-u[0]*v[2])*f.normal[1]+(u[0]*v[1]-u[1]*v[0])*f.normal[2];
      triangles.push(ids[0],...(dot<0?[ids[i+1],ids[i]]:[ids[i],ids[i+1]]));
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geo.setAttribute('gallery',new T.Float32BufferAttribute(gallery,1));
  geo.setAttribute('glacial',new T.Float32BufferAttribute(weights.map((n,i)=>n/counts[i]),1));
  geo.setIndex(triangles);geo.computeVertexNormals();geo.computeBoundingSphere();
  const mesh=new T.Mesh(geo,material);mesh.name='whiteout-glaciated-granite';
  mesh.castShadow=true;mesh.receiveShadow=true;root.add(mesh);
}

function whiteoutAlpineMaterial(G,kit,tracks){
  const T=G.THREE;
  const material=new T.MeshStandardMaterial({name:'whiteout-alpine-bedrock',roughness:.89,side:T.DoubleSide});
  material.customProgramCacheKey=()=> 'whiteout-alpine-bedrock-3';
  material.onBeforeCompile=s=>{
    s.uniforms.mineralRelief={value:chasmMountainRelief(G)};
    s.uniforms.graniteTile={value:kit.canyonGranite.userData.graniteTile};
    s.uniforms.prints={value:tracks};
    s.uniforms.snowRelief={value:kit.snow.normalMap};
    s.uniforms.arcticIce={value:kit.ice.map};s.uniforms.arcticPowder={value:kit.snow.map};
    s.vertexShader='attribute float glacial,gallery;varying float iceCover,caveBed;varying vec3 alpineP,alpineN;\n'+
      s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nalpineP=position;alpineN=normal;iceCover=glacial;caveBed=gallery;');
    s.fragmentShader=chasmTriplanarReliefShader+whiteoutGraniteShader+`
      uniform sampler2D arcticIce,arcticPowder,snowRelief,prints;
      varying float iceCover,caveBed;varying vec3 alpineP,alpineN;
      `+s.fragmentShader.replace('#include <map_fragment>',`
      vec3 g=normalize(alpineN);
      vec3 blend=pow(abs(g),vec3(3.));blend/=max(.001,blend.x+blend.y+blend.z);
      vec4 geology=strata(alpineP*.105,blend);
      GraniteSample rock=whiteoutGraniteAt(alpineP,blend);
      // Large corrugations split the smoother surveyed mass into tilted
      // ledges. Snow collects on the ledges and at the base of the walls.
      vec4 beds=strata(alpineP*.039+vec3(.29,.1,.7),blend);
      float drift=beds.w-.5,grain=geology.w-.5;
      float fold=dot(alpineP,vec3(.38,1.53,-.57))+13.6*drift+3.84*grain+1.8*sin(alpineP.z*.63+alpineP.x*.38);
      float shelf=sin(fold)+.34*sin(3.1*fold+.7)+.24*sin(7.4*fold+drift);
      float cut=smoothstep(.43,.96,shelf)*smoothstep(.33,.69,beds.w+.6*grain);
      float ridge=smoothstep(.47,.77,g.y+.85*drift+.63*grain+.066*shelf+.11*rock.feldspar);
      float powder=mix(ridge,1.,smoothstep(.73,.95,g.y));
      vec3 bedrock=rock.colour*(.51+.77*beds.w+.59*grain+.065*shelf-.34*cut);
      bedrock=mix(bedrock,vec3(.025,.035,.046),smoothstep(.37,.83,-drift-grain)*.78);
      vec2 flow=mat2(.91,-.414,.414,.91)*alpineP.xz;
      vec2 facePlane=abs(g.x)>abs(g.z)?alpineP.zy:alpineP.xy;
      vec2 driftUV=(g.y<.55?facePlane:flow)/4.8+vec2(.19*grain,.25*drift);
      vec3 crust=texture2D(arcticPowder,driftUV).rgb;
      vec2 wind=texture2D(snowRelief,driftUV).rg*2.-1.;
      vec4 track=texture2D(prints,alpineP.xz*.01);
      float exposed=smoothstep(.70,.94,g.y);
      float pressure=track.g*exposed;
      vec3 snow=crust*(.98+.25*grain+.19*drift);
      snow*=mix(vec3(1.),vec3(.41,.53,.62),pressure);
      snow*=1.-track.r*exposed*.91;
      vec2 sheet=alpineP.xz*.087+vec2(.035*drift,.018*grain);
      vec3 ice=texture2D(arcticIce,sheet).rgb;
      float air=smoothstep(.23,.64,ice.g+.43*grain+.33*drift);
      ice=mix(vec3(.026,.145,.183),vec3(.52,.82,.86),air)*(.79+ice);
      float inside=smoothstep(.04,.93,caveBed+.48*grain+.24*drift);
      float channel=max(inside,smoothstep(.15,.92,iceCover+.59*grain+.44*drift));
      ice*=mix(vec3(1.),vec3(.48,.68,.84),inside);
      ice+=vec3(.023,.067,.094)*inside;
      diffuseColor.rgb=mix(mix(bedrock,snow,powder),ice,channel);
    `).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
      roughnessFactor=mix(.82+.12*grain-.21*pressure,.24+.28*air,channel);
    `).replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      vec3 fracture=geology.xyz*.64+beds.xyz*.74+rock.slope+vec3(.023,.11,-.03)*shelf;
      vec2 pressed=(track.ba-vec2(.502))*exposed;
      vec3 powderN=vec3(.91*wind.x-.414*wind.y+pressed.x,0.,.414*wind.x+.91*wind.y+pressed.y);
      vec3 slope=mix(-fracture,powderN-geology.xyz*.14,powder);
      slope=mix(slope,-geology.xyz*.12+powderN*.14,channel);
      normal=normalize(normal+mat3(viewMatrix)*(slope-g*dot(slope,g)));
    `);
  };
  return material;
}

export { buildWhiteoutTerrain };
