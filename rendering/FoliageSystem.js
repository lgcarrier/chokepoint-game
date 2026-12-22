import {profileFor} from './RenderProfiles.js';
// The level supplies surveyed roots in its own coordinate system. Rendering
// owns the meshes, the variation seed and the wind. No physics registrations.
function randomStream(seed) {
  return () => ((seed = (Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
}

const palettes = {
  harbour:    [0x83935c,0x929e59,0x687740],
  sandstone:  [0xa59c56,0xc5aa66,0x8e8642],
  limestone:  [0x699142,0x8caa4f,0x476e33],
  alpine:     [0x679247,0x89a855,0x48733a],
  frost:      [0x738458,0x959b73,0x5a7048],
  marsh:      [0x71833c,0x9ea853,0x52662a],
  dusk:       [0x578548,0x87a659,0x48774b],
  tarmac: [0x719148,0x516e36,0x88a55d],
  kowloon: [0x579342,0x95b554,0x317653],
  canopy: [0x68913c,0x93ae46,0x5e873d],
  terminal: [0x83905a,0xb2a468,0x727c48],
  monsoon: [0x689047,0x89a643,0x3f7244],
};

function cluster(T,kind,map) {
  const rand=randomStream(19917), pos=[], colors=[], bend=[], indices=[],uv=[];
  const palette=palettes[profileFor(map)].map(c=>new T.Color(c));
  let bladeCount=0;
  const point=(x,y,z,c,shade,weight)=>{
    pos.push(x,y,z);
    colors.push(c.r*shade,c.g*shade,c.b*shade);
    bend.push(weight);
  };
  // Every blade has two curved edges, a raised midrib and a single tip. Order
  // by golden angle so a shorter index range still covers the entire rosette.
  function blade(x,y,z,angle,reach,h,sag,w,c,segments) {
    const dx=Math.cos(angle),dz=Math.sin(angle);
    const twist=rand()*.94-.47;
    for(let j=0;j<=segments;j++){
      const t=j/segments, n=bend.length, tip=j===segments;
      const r=reach*t*(.31+.69*t), Y=y+h*t-sag*t*t;
      const a=angle+twist*t, half=w*(.16+Math.sin(t*Math.PI*.91))*(1-t*t*t);
      const shade=.27+.88*Math.sqrt(t), weight=t*t;
      if(tip){
        point(x+dx*r,Y,z+dz*r,c,shade,weight);
        indices.push(n-3,n-2,n,n-2,n-1,n);
      }else{
        for(let s=-1;s<=1;s++)point(x+dx*r-s*half*Math.sin(a),
          Y-Math.abs(s)*half*.40,z+dz*r+s*half*Math.cos(a),c,shade*(s===0?1.09:.93),weight);
        if(j)for(let i=n-3;i<n-1;i++)indices.push(i,i+1,i+3,i+3,i+1,i+4);
      }
    }
  }
  if(kind==='crown'){
    // Layers of drooping fronds on all sides of a common branch junction.
    // The original leaf masks break up their edges at the distant skyline.
    for(let k=0;k<10;k++){
      const a=k*2.4, dx=Math.cos(a),dz=Math.sin(a), n=bend.length;
      const lift=.63+rand()*.43, spread=.32+rand()*.21;
      for(let j=0;j<=3;j++){
        const t=j/3, h=-.47+lift*t+.083*Math.sin(t*Math.PI);
        for(let side=-1;side<=1;side++){
          const w=side*(.20+.13*Math.sin(t*Math.PI));
          const r=spread*(.34+.59*Math.sin(t*2.56))-.13*Math.abs(side);
          point(dx*r-dz*w,h-Math.abs(side)*.112,dz*r+dx*w,palette[k%3],.62+.51*t,t*t);
          uv.push((side+1)*.5,t);
        }
        if(j)for(let i=n+3*(j-1);i<n+3*(j-1)+2;i++)indices.push(i,i+1,i+3,i+1,i+4,i+3);
      }
    }
  }else if(kind==='branch'){
    // A bent central rib carries staggered pairs of folded lateral shoots.
    // The fine, perforated tips retain Canopy's procedural leaflet painting.
    for(let i=0;i<5;i++)for(const side of [-1,1]){
      const n=bend.length;
      for(let j=0;j<=2;j++)for(let edge=0;edge<=1;edge++){
        const t=(i+edge)/5, r=j*.5;
        const x=side*r*(.43+rand()*.07), y=t-.5+(i%2 ? .03 : -.025)*r;
        const z=.17*Math.cos(x*Math.PI)-.26*t*t+.087*Math.sin(r*Math.PI)+r*.09*(rand()-.5);
        point(x,y,z,palette[i%3],.72+.32*t,t*t);
        uv.push(x+.5,t);
      }
      for(let j=n;j<n+4;j+=2)indices.push(j,j+1,j+2,j+2,j+1,j+3);
    }
  }else{
    const box=kind==='box', broad=box||kind==='pot'||kind==='fern';
    const blades=box?32:kind==='pot'?31:broad?21:map==='switchback'?6:map==='canopy'?11:16;
    bladeCount=blades;
    for(let i=0;i<blades;i++){
      const angle=i*2.39996+rand()*.38, spread=.18+rand()*.32;
      const x=kind==='pot' ? .27*Math.cos(angle) : (rand()-.5)*(box ? .82 : .13);
      const z=kind==='pot' ? .27*Math.sin(angle) : (rand()-.5)*(box ? .16 : .13);
      const height=(.81+rand()*.27)*(1.19-spread*(broad?1.28:.97));
      const arch=spread*(broad?2.18:1.24);
      const reach=box?spread*.53:kind==='pot'?spread*.49:spread;
      blade(x,0,z,angle,reach,height+arch,arch,
        (broad ? .064 : .021)*(.72+rand()*.52),palette[i%3],broad?4:3);
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('leafFlex',new T.Float32BufferAttribute(bend,1));
  if(uv.length){
    // Tints sit on top of a coloured texture instead of replacing its pigment.
    for(let i=0;i<bend.length;i++){
      const value=kind==='crown' ? .88+.51*bend[i] : .85+.36*bend[i];
      colors.fill(value,i*3,i*3+3);
    }
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  }
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  g.userData.blades=bladeCount;
  g.setIndex(indices);
  g.computeVertexNormals();
  g.computeBoundingSphere();
  return g;
}

const wind = `
  #include <begin_vertex>
  vec3 leafRoot = (modelMatrix * instanceMatrix[3]).xyz;
  float phase = dot(leafRoot.xz, vec2(.46,.29));
  float gust = sin(uLeafTime * 1.86 + phase) + .38 * sin(uLeafTime * 3.14 + phase * 2.17 + leafRoot.z);
  transformed += leafBreeze * (leafFlex * gust);
`;

function windShader(shader,time) {
  shader.uniforms.uLeafTime=time;
  shader.vertexShader='attribute float leafFlex; attribute vec3 leafBreeze; uniform float uLeafTime;\n'+
    shader.vertexShader.replace('#include <begin_vertex>',wind);
}

function transmission(shader,T,info){
  const lights=T.ShaderChunk.lights_fragment_begin;
  const sun=lights.indexOf('getDirectionalLightInfo(');
  const direct=lights.indexOf('RE_Direct( directLight',sun);
  if(sun<0 || direct<0 || !shader.fragmentShader.includes('#include <lights_fragment_begin>'))return;
  const scatter=`
    reflectedLight.directDiffuse += diffuseColor.rgb * directLight.color * .102
      * pow(max(0.0, dot(-directLight.direction,geometryViewDir)), 3.0)
      * (.32 + .68 * max(0.0, dot(-geometryNormal,directLight.direction)));
  `;
  shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_begin>',
    lights.slice(0,direct)+scatter+lights.slice(direct));
  info.transmission=true;
}

// These are already modelled leaves or folded sprays. Preserve their native
// textures, batches and seasonal visibility. Animate in metres even on merged
// world meshes. Match leaf batches explicitly to avoid wood and leaf litter.
const leafNames=new Set([
  'Sandstone · vine leaves','nocturne-cypress-foliage','nocturne-vine-leaf',
  'cloister-ivy-tip','nocturne-geranium','cloister-lavender','frimas-feuillage',
  'switchback-spruce-needles','switchback-gardens','bayou-leaf',
]);
function animateLeaves(G,map,info){
  const visited=new Set();
  const clock={get value(){return G.time.t;}};
  G.scene?.traverse(obj=>{
    if(!obj.isMesh || obj.isSkinnedMesh)return;
    // The palm kits also have nameless materials and use generic colour
    // names. Identify these by the owning mesh, never by colour alone.
    const palm=(map==='sandstone' && /^sandstone-date-palm-interior-(leaf|lime)$/.test(obj.name)) ||
      (map==='dry-dock' && obj.name==='drydock-props-interior-leaf');
    for(const m of Array.isArray(obj.material)?obj.material:[obj.material]){
      if(!m || (!palm && !leafNames.has(m.name)) || visited.has(m) || m.transparent ||
         !(m.isMeshStandardMaterial || m.isMeshLambertMaterial))continue;
      visited.add(m);
      const compile=m.onBeforeCompile, key=m.customProgramCacheKey();
      m.customProgramCacheKey=()=>key+'|leaf-sway-1';
      m.onBeforeCompile=function(shader,renderer){
        compile.call(this,shader,renderer);
        shader.uniforms.uLeafTime=clock;
        shader.vertexShader='uniform float uLeafTime;\n'+shader.vertexShader.replace('#include <project_vertex>',`
          #include <project_vertex>
          vec3 leafWorld = cameraPosition + mvPosition.xyz * mat3(viewMatrix);
          float wave = dot(leafWorld.xz,vec2(.46,.29)) + uLeafTime*1.86;
          float sway = .012 * (sin(wave) + .36*sin(wave*1.77 + leafWorld.y*2.4));
          mvPosition.xyz += mat3(viewMatrix)*vec3(.91,0.,.41)*sway;
          gl_Position = projectionMatrix * mvPosition;
        `);
        if(m.isMeshStandardMaterial)transmission(shader,G.THREE,info);
      };
      m.needsUpdate=true;
    }
  });
  info.authored=visited.size;
}

// Use the real sun radiance after Three applies its shadow term. Only thin
// leaves viewed against the light transmit it. No emissive outlines at night.
function leafMaterial(T,time,info) {
  const material=new T.MeshStandardMaterial({name:'Wind foliage',side:T.DoubleSide,
    vertexColors:true,roughness:.81,metalness:0});
  material.customProgramCacheKey=()=> 'foliage-transmission-v1';
  material.onBeforeCompile=shader=>{
    windShader(shader,time);
    transmission(shader,T,info);
  };
  return material;
}

const amplitude={grass:.041,fern:.038,box:.026,pot:.013,branch:.023,crown:.011};

export function createFoliage(G,map,stats) {
  const T=G.THREE, rand=randomStream(937143);
  const info=stats.foliage={batches:[],transmission:false,instances:0,triangles:0};
  const queue=new Map(), batches=[], time={value:0};
  const detail=new Map();
  let material,leafSkin,installed=false;
  function foliageMap(kind,texture){
    detail.set(kind,texture);
  }
  function add(parent,kind,item){
    if(!queue.has(parent))queue.set(parent,new Map());
    const bank=queue.get(parent);
    if(!bank.has(kind))bank.set(kind,[]);
    bank.get(kind).push(item);
  }
  function plant(parent,kind,pos,width,height,yaw=rand()*Math.PI*2,depth=width){
    const spread=.86+rand()*.14;
    add(parent,kind,{pos,rot:[0,yaw,0],scale:[width*spread,height*(.84+rand()*.16),depth*spread]});
  }
  function airfield(parent,y,onGrass) {
    if(['winter','snowstorm'].includes(G.params.layer))return;
    for(let i=0;i<340;i++){
      const x=96.16+rand()*18, z=-54.85+rand()*3.68;
      if(onGrass(x,z))plant(parent,'grass',[x,y-.005,z],.49,.18+rand()*.16);
    }
  }
  function batch(parent,kind,items) {
    if(!items.length)return;
    const geometry=cluster(T,kind,map);
    const textured=detail.has(kind);
    const mesh=new T.InstancedMesh(geometry,textured?leafSkin:material,items.length);
    const breeze=new Float32Array(items.length*3);
    const pose=new T.Object3D(), tint=new T.Color(), direction=new T.Vector3(), inverse=new T.Quaternion();
    items.forEach((item,i)=>{
      pose.position.fromArray(item.pos);
      pose.rotation.set(...item.rot,'YXZ');
      pose.scale.fromArray(item.scale);
      pose.updateMatrix();
      mesh.setMatrixAt(i,pose.matrix);
      const k=.75+rand()*.38;
      tint.setRGB(k*(.85+rand()*.28),k,k*(.78+rand()*.34));
      if(item.color)tint.multiply(item.color);
      mesh.setColorAt(i,tint);
      // Transform the prevailing wind into local space once. A rotated blade
      // still leans downwind. The root has zero weight even in a gust.
      direction.set(.91,0,.41).applyQuaternion(inverse.copy(pose.quaternion).invert())
        .multiplyScalar(amplitude[kind]*pose.scale.y).divide(pose.scale).toArray(breeze,i*3);
    });
    geometry.setAttribute('leafBreeze',new T.InstancedBufferAttribute(breeze,3));
    mesh.name='Foliage · '+kind;
    mesh.userData.environmentArt={collision:'none'};
    mesh.receiveShadow=true;
    mesh.raycast=()=>{};
    mesh.onBeforeRender=()=>{time.value=G.time.t;};
    // Keep the perforated silhouette at rest in the sun cache. A custom
    // depth shader for the slight tip motion invalidates every static caster
    // in Canopy on every frame. Three copies the colour map and alpha test.
    mesh.castShadow=kind==='branch' && !!items[0].shadows;
    mesh.computeBoundingSphere();
    mesh.boundingSphere.radius+=.30;
    parent.add(mesh);
    const record={kind,count:items.length,triangles:0};
    info.batches.push(record);
    info.instances+=items.length;
    batches.push({mesh,record});
  }
  function quality(q) {
    info.density=q.foliageDensity ?? 1;
    info.triangles=0;
    for(const {mesh,record} of batches){
      const {geometry}=mesh;
      const blades=geometry.userData.blades;
      const count=blades ? Math.round(blades*info.density)*(geometry.index.count/blades) : geometry.index.count;
      geometry.setDrawRange(0,count);
      record.triangles=count/3*mesh.count;
      info.triangles+=record.triangles;
    }
  }
  function install(){
    const start=performance.now();
    if(installed)return;
    installed=true;
    animateLeaves(G,map,info);
    if(queue.size)material=leafMaterial(T,time,info);
    if(detail.size){
      // Each level has a single type of textured canopy above the ground layer.
      leafSkin=leafMaterial(T,time,info);
      leafSkin.map=detail.values().next().value;
      leafSkin.alphaTest=.36;
    }
    for(const [parent,kinds] of queue)for(const [kind,items] of kinds)batch(parent,kind,items);
    queue.clear();
    quality(G.quality);
    info.installMs=Math.round((performance.now()-start)*10)/10;
  }
  function dispose(){
    for(const {mesh} of batches){
      mesh.removeFromParent();
      mesh.geometry.dispose();
      mesh.dispose();
    }
    batches.length=0;
    material?.dispose();
    leafSkin?.map.dispose();
    leafSkin?.dispose();
  }
  return {add,plant,airfield,foliageMap,install,quality,dispose};
}
