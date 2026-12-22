import { bastionRim } from '../official/bastion/bastion-layout.js';
import { createNocturneBatches } from './nocturne-art.js';
import { Mn, en } from '../../engine/world.js';

// A signed distance chart keeps the Atlantic out of the sunken cistern and
// lets the breakers follow the actual faceted wall, dock and two breakwaters.
function bastionSurfChart(T) {
  const rim=bastionRim().flatMap(([x,z])=>x===66&&z===69?
    [[66,69],[62,69],[62,75.5],[38,75.5],[38,69]]:[[x,z]]);
  const size=544,origin=-18,span=136,reach=7.5;
  const distance=new Uint8Array(size*size).fill(255),land=new Uint8Array(size*size);
  const pixel=v=>Math.floor((v-origin)*size/span);
  const metre=i=>origin+(i+.5)*span/size;
  for(const ring of [rim,[[2,46.5],[14,46.5],[14,49.5],[2,49.5]],[[86,46.5],[98,46.5],[98,49.5],[86,49.5]]]){
    const edges=ring.map(([x,z],i)=>{
      const [u,v]=ring[(i+1)%ring.length];
      return {x,z,u,v,dx:u-x,dz:v-z};
    });
    for(let j=0;j<size;j++){
      const row=metre(j);
      const crossings=edges.filter(e=>(e.z>row)!==(e.v>row))
        .map(e=>pixel(e.x+(row-e.z)*e.dx/e.dz)).sort((a,b)=>a-b);
      for(let i=1;i<crossings.length;i+=2)land.fill(1,j*size+crossings[i-1],j*size+crossings[i]);
    }
    for(const {x,z,u,v,dx,dz} of edges){
      const left=pixel(Math.min(x,u)-reach),right=pixel(Math.max(x,u)+reach);
      const far=pixel(Math.min(z,v)-reach),near=pixel(Math.max(z,v)+reach);
      for(let j=far;j<=near;j++)for(let i=left;i<=right;i++){
        const a=metre(i)-x,b=metre(j)-z;
        const t=Math.min(1,Math.max(0,(a*dx+b*dz)/(dx*dx+dz*dz)));
        const dist=Math.hypot(a-t*dx,b-t*dz);
        const k=i+j*size;
        distance[k]=Math.min(distance[k],Math.round(dist*255/reach));
      }
    }
  }
  for(let k=0;k<distance.length;k++)distance[k]=Math.round(127.5+(land[k]?-.5:.5)*distance[k]);
  const map=new T.DataTexture(distance,size,size,T.RedFormat);
  map.name='bastion-surf-waterline';
  map.minFilter=map.magFilter=T.LinearFilter;
  map.needsUpdate=true;
  return {map,extent:new T.Vector3(origin,span,reach)};
}

// Bake a seamless patch of wind chop once. RG stores wave slopes, B is the
// water height and A gives the fine cell edges of aerated surf. Mip levels
// quiet the fine normals when looking along the surface from the parapet.
function bastionChop(T) {
  const size=512,field=new Float32Array(size*size),rgba=new Uint8ClampedArray(4*size*size);
  let seed=7143;
  const random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  const smooth=t=>t*t*(3-2*t),mix=(a,b,t)=>a+(b-a)*t;
  for(let n=8;n<=256;n*=2){
    const cells=Float32Array.from({length:n*n},random),amp=.5*Math.pow(8/n,.93);
    const cell=(u,v)=>cells[(u%n)+n*(v%n)];
    for(let j=0;j<size;j++)for(let i=0;i<size;i++){
      const x=i*n/size,y=j*n/size,u=Math.floor(x),v=Math.floor(y);
      const fx=smooth(x-u),fy=smooth(y-v);
      field[i+j*size]+=amp*mix(mix(cell(u,v),cell(u+1,v),fx),mix(cell(u,v+1),cell(u+1,v+1),fx),fy);
    }
  }
  const h=(i,j)=>field[(i&511)+size*(j&511)];
  const cells=Float32Array.from({length:32*32*2},random);
  for(let j=0;j<size;j++)for(let i=0;i<size;i++){
    const x=i/16,y=j/16;
    let a=10,b=10;
    for(let v=Math.floor(y)-1;v<=Math.floor(y)+1;v++)for(let u=Math.floor(x)-1;u<=Math.floor(x)+1;u++){
      const k=2*((u&31)+32*(v&31));
      const d=(x-u-cells[k])**2+(y-v-cells[k+1])**2;
      if(d<a){b=a;a=d;}else if(d<b)b=d;
    }
    const k=4*(i+j*size);
    rgba[k]=128+2100*(h(i+1,j)-h(i-1,j));
    rgba[k+1]=128+2100*(h(i,j+1)-h(i,j-1));
    rgba[k+2]=128+360*(h(i,j)-.5);
    rgba[k+3]=255*Math.max(0,1-6*(Math.sqrt(b)-Math.sqrt(a)));
  }
  const map=new T.DataTexture(new Uint8Array(rgba.buffer),size,size);
  map.name='bastion-wind-chop';
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;
  map.generateMipmaps=true;map.anisotropy=4;map.needsUpdate=true;
  return map;
}

// The boat is built around its waterline, bow along +X. The individual
// sponsons, grab lines, helm, outboard and stowage share three material draws.
function bastionZodiac(T,storm) {
  const group=new T.Group(),draw=createNocturneBatches(T);
  const finish=(name,color,roughness,metalness)=>new T.MeshStandardMaterial({
    name:'bastion-'+name,color,roughness:roughness-(storm?.13:0),metalness,vertexColors:true});
  const rubber=finish('rubber',0x485361,.59,.05);
  const alloy=finish('alloy',0xb9c4c6,.43,.64);
  const canvas=finish('canvas',0xa28c6d,.84,.01);
  function part(mat,geometry,p,scale,axis){
    const mesh=new T.Mesh(geometry,mat);
    if(p)mesh.position.set(...p);
    if(scale)mesh.scale.set(...scale);
    if(axis)mesh.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),new T.Vector3(...axis).normalize());
    draw.model(mesh);
  }
  function tube(mat,points,r,steps=16,sides=6){
    const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
    part(mat,new T.TubeGeometry(path,steps,r,sides,false));
  }
  const hoop=(mat,p,axis,r,wire)=>part(mat,new T.TorusGeometry(r,wire,6,24),p,null,axis);
  const side=[[-2.20,.18,-.77],[-1.45,.18,-.77],[.65,.20,-.77],[1.4,.25,-.72],
    [1.85,.33,-.59],[2.14,.40,-.36],[2.24,.43,0]];
  tube(rubber,[...side,...side.slice(0,-1).reverse().map(([x,y,z])=>[x,y,-z])],.315,74,20);
  const cap=new T.SphereGeometry(1,16,10);
  for(const s of [-1,1]){
    part(rubber,cap,[-2.20,.18,s*.77],[.26,.315,.315]);
    for(const x of [-1.85,-1.0,.0,.80,1.45]){
      const y=x<0?.18:x<.8?.197:x<1?.204:.255,z=x>1?.715:.77;
      hoop(rubber,[x,y,s*z],[1,.02,x>1?-s*.15:0],.315,.016);
      draw.box(rubber,[x-.065,y+.29,s*z-.055],[x+.065,y+.35,s*z+.055],.48);
    }
    tube(alloy,[[-1.84,.52,s*.77],[-1.45,.46,s*.92],[-1,.52,s*.77],[-.5,.465,s*.92],
      [0,.53,s*.77],[.40,.47,s*.91],[.8,.545,s*.77],[1.19,.50,s*.88],[1.45,.59,s*.715]],.014,34);
    tube(rubber,[[-2.18,.18,s*1.08],[.7,.20,s*1.08],[1.43,.25,s*1.035],[2.04,.33,s*.84],
      [2.43,.40,s*.48],[2.55,.43,0]],.032,28);
    draw.beam(alloy,[-.44,.23,s*.32],[-.51,.68,s*.32],.032);
  }
  draw.box(rubber,[-1.92,-.095,-.55],[1.69,.115,.55],.28);
  for(let i=0;i<11;i++)draw.box(alloy,[-1.77+i*.31,.112,-.52],[-1.48+i*.31,.135,.52],.28);
  draw.box(alloy,[-1.94,.075,-.57],[-1.84,.46,.57],.39);
  // Outboard motor, shaft and cowling.
  draw.box(alloy,[-2.35,-.43,-.105],[-2.12,.52,.105],.22);
  draw.box(alloy,[-2.28,.25,-.18],[-1.81,.48,.18],.29);
  draw.box(rubber,[-2.50,.39,-.22],[-2.02,.81,.22],.34);
  part(rubber,cap,[-2.26,.785,0],[.255,.095,.225]);
  draw.box(alloy,[-2.507,.65,-.223],[-2.0,.70,.223],.66);
  // Two padded thwarts and a steering pedestal with a raked windscreen.
  for(const x of [-1.22,-.46]){
    draw.box(rubber,[x-.2,.15,-.38],[x+.2,.46,.38],.43);
    draw.box(canvas,[x-.22,.46,-.40],[x+.22,.535,.40],.84);
    draw.box(canvas,[x-.25,.52,-.38],[x-.18,.73,.38],.72);
  }
  draw.box(alloy,[.11,.14,-.33],[.56,.74,.33],.42);
  draw.box(rubber,[.085,.71,-.36],[.57,.81,.36],.58);
  draw.beam(alloy,[.15,.76,0],[-.06,.85,0],.04);
  hoop(rubber,[-.06,.85,0],[-1,.48,0],.144,.018);
  for(const s of [-1,1])draw.beam(alloy,[-.06,.85,0],[-.06,.85,s*.14],.014);
  for(const s of [-1,1])draw.beam(alloy,[.55,.75,s*.34],[.42,1.11,s*.34],.026);
  draw.beam(alloy,[.42,1.11,-.34],[.42,1.11,.34],.025);
  draw.beam(alloy,[.55,.79,0],[.42,1.10,0],.66,.02);
  for(const s of [-1,1]){
    draw.box(canvas,[.93,.14,s*.22-.18],[1.64,.45,s*.22+.18]);
    for(const x of [1.08,1.48])draw.box(rubber,[x,.14,s*.22-.19],[x+.044,.46,s*.22+.19],.44);
  }
  hoop(alloy,[0,.54,.77],[0,0,1],.058,.013);
  draw.build(group);
  for(const mesh of group.children){
    mesh.name=mesh.material.name;
    // Animated small craft stay out of the baked directional shadow pass.
    mesh.castShadow=false;
  }
  return group;
}

function bastionMoorings(T,root,storm,seaLevel,bands) {
  const model=bastionZodiac(T,storm);
  const boats=[43,57].map((x,i)=>{
    const boat=i?model.clone():model;
    boat.name='bastion-zodiac-'+x;
    boat.position.set(x,seaLevel,77.25);
    root.add(boat);
    return boat;
  });
  // A rope crosses the quay before dropping to each moving D-ring. Only
  // the hanging length flexes. Both ropes share one dynamic draw.
  const ropes=createNocturneBatches(T),line=new T.MeshStandardMaterial({color:0xaa956f,roughness:.91});
  line.name='bastion-mooring-lines';
  for(const {position:{x}} of boats){
    const points=[[x,.23,74.8],[x,.19,75.37],[x,.157,75.61],[x+.06,-.31,75.78],
      [x+.10,-1.5,76.05],[x,seaLevel+.58,76.48]];
    const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
    ropes.model(new T.Mesh(new T.TubeGeometry(path,26,.028,7),line));
  }
  const lines=new T.Group();root.add(lines);ropes.build(lines);
  const mesh=lines.children[0],geometry=mesh.geometry;
  mesh.name=line.name;mesh.castShadow=false;
  const pos=geometry.attributes.position,rest=pos.clone(),offset=new T.Vector3();
  geometry.boundingSphere.radius+=.75;
  pos.setUsage(T.DynamicDrawUsage);
  return t=>{
    for(const boat of boats){
      const {x,z}=boat.position;
      let y=0,dx=0,dz=0;
      for(const wave of bands){
        const phase=x*wave.x+z*wave.y-wave.z*t;
        const slope=Math.cos(phase)*wave.w;
        y+=Math.sin(phase)*wave.w;
        dx+=slope*wave.x;dz+=slope*wave.y;
      }
      boat.position.y=seaLevel+y;
      boat.rotation.set(-Math.atan(dz),Math.PI,-Math.atan(dx));
      boat.updateMatrix();
      offset.set(0,.58,.77).applyMatrix4(boat.matrix);
      offset.x-=x;offset.y-=seaLevel+.58;offset.z-=76.48;
      for(let i=0;i<pos.count;i++){
        if(Math.abs(rest.getX(i)-x)>1)continue;
        const weight=Math.min(1,Math.max(0,-rest.getY(i)/(-seaLevel-.58)));
        pos.setXYZ(i,rest.getX(i)+weight*offset.x,rest.getY(i)+weight*offset.y,rest.getZ(i)+weight*offset.z);
      }
    }
    pos.needsUpdate=true;
  };
}

// The same four bands drive the sea mesh and the moored craft. Even when
// all crests coincide in a storm, the surface stays below the -2 m cistern.
function bastionBackdrop(G) {
  const T=G.THREE,root=new T.Group(),climate=window.CZBastionClimate;
  const storm=climate.weather==='rainstorm',clock={value:0},seaLevel=-2.65;
  const bands=[[.24,-.13,.13],[.11,.39,.076],[-.32,.46,.056],[.68,-.35,.038]]
    .map(([x,z,a])=>new T.Vector4(x,z,Math.sqrt(9.81*Math.hypot(x,z)),a*(storm?1.68:1)));
  const geometry=new T.PlaneGeometry(2,2,128,128);
  geometry.rotateX(-Math.PI/2);
  const coords=geometry.getAttribute('position');
  const stretch=v=>v*95+Math.sign(v)*Math.pow(Math.max(0,Math.abs(v)-.8)*5,3)*995;
  for(let i=0;i<coords.count;i++)coords.setXYZ(i,stretch(coords.getX(i)),0,stretch(coords.getZ(i)));
  geometry.computeBoundingSphere();
  const shore=bastionSurfChart(T);
  const material=new T.ShaderMaterial({
    uniforms:{clock,bands:{value:bands},day:{value:climate.daylight},storm:{value:Number(storm)},
      key:{value:Mn.dir},sunColor:{value:Mn.color},sky:{value:en.horizonAway},zenith:{value:en.zenith},
      shoreMap:{value:shore.map},shoreExtent:{value:shore.extent},chopMap:{value:bastionChop(T)},
      sheet:G.render.sky.material.uniforms.uBastionSheet},
    vertexShader:`uniform vec4 bands[4];uniform float clock;
      varying vec3 vWorld,vWave;
      void main(){
        vec4 pos=modelMatrix*vec4(position,1.);
        vWave=vec3(0.);
        for(int i=0;i<4;i++){
          vec4 w=bands[i];
          float phase=dot(pos.xz,w.xy)-w.z*clock;
          vWave+=vec3(w.xy*cos(phase),sin(phase))*w.w;
        }
        pos.y+=vWave.z;
        vWorld=pos.xyz;
        gl_Position=projectionMatrix*viewMatrix*pos;
      }`,
    fragmentShader:`uniform float clock,day,storm,sheet;
      uniform vec3 key,sunColor,sky,zenith,shoreExtent;
      uniform sampler2D shoreMap,chopMap;
      varying vec3 vWorld,vWave;
      void main(){
        vec2 p=vWorld.xz;
        float shore=(texture2D(shoreMap,(p-shoreExtent.x)/shoreExtent.y).r*2.-1.)*shoreExtent.z;
        if(shore<-.035)discard;
        vec3 eye=cameraPosition-vWorld;
        float dist=length(eye);
        eye/=max(.01,dist);
        vec2 wind=vec2(.87,-.32)*clock*(1.+.54*storm);
        vec4 broad=texture2D(chopMap,(p-wind)*vec2(.037,.024));
        vec2 twist=(broad.rg-.5)*1.18;
        vec2 oblique=mat2(.80,.60,-.60,.80)*(p+twist);
        vec4 chop=texture2D(chopMap,(oblique-wind*.67)*vec2(.099,.061));
        vec4 fine=texture2D(chopMap,(p+twist*.32-wind*.45)*vec2(.29,.19));
        float detail=1.-smoothstep(155.,380.,dist);
        vec2 slope=vWave.xy+detail*(1.+.56*storm)*
          (.34*(broad.rg-.5)+.30*(chop.rg-.5)+.20*(fine.rg-.5));
        vec3 n=normalize(vec3(-slope.x,1.,-slope.y));
        float grazing=pow(1.-clamp(dot(n,eye),0.,1.),3.0);
        float fleck=.58*broad.b+.34*chop.b+.08*fine.b;
        float crest=smoothstep(-.22,.36,vWave.z+.36*(fleck-.5));
        vec3 deep=mix(vec3(.004,.019,.034),mix(vec3(.015,.097,.115),vec3(.017,.062,.088),storm),day);
        vec3 water=deep*(.56+.64*crest+.58*(fleck-.5));
        vec3 reflection=mix(zenith,sky,clamp(.58+grazing+.27*fleck,0.,1.));
        water=mix(water,reflection,.038+.68*grazing);
        vec3 halfVec=normalize(eye+key);
        float shine=max(0.,dot(n,halfVec));
        float glint=pow(shine,255.)+.12*pow(shine,32.);
        water+=sunColor*glint*(.18+1.65*day)*(1.-.79*storm);
        water*=.64+.36*smoothstep(.0,4.6,shore);
        // Spindrift on windward crests and broken lace at the foot of the fort.
        float surge=1.02+.94*crest+1.38*(broad.b-.5)+.39*sin(clock*1.43+p.x*.48-p.y*.37);
        float wash=1.-smoothstep(.02,1.1+storm*.7,abs(shore-surge*(1.+.33*storm)));
        float bubbles=clamp(.06+.72*chop.a+.55*fine.a+.52*smoothstep(.50,.8,chop.b),0.,1.);
        float foam=wash*bubbles*(.6+.6*broad.a)+.37*(1.-smoothstep(.12,.82,shore))*fine.b;
        foam+=.69*smoothstep(.78,.96,crest)*smoothstep(.57,.80,chop.b)*bubbles;
        // The near-water shadow and small collar of wash follow each hull.
        vec2 hull=vec2(abs(p.x-50.)-7.,p.y-77.25);
        float boat=length(vec2(max(abs(hull.x)-1.49,0.),hull.y))-.97;
        foam=foam*smoothstep(.04,.50,boat)+.19*bubbles*(1.-smoothstep(.02,.31,abs(boat)));
        water=mix(water,mix(sky*.67,vec3(.69,.81,.81),day),clamp(foam,0.,.93));
        water*=.48+.52*smoothstep(-.12,.64,boat);
        water+=vec3(.12,.17,.21)*sheet*(.3+grazing)*(.70+.5*fleck);
        water=mix(water,sky*.91,smoothstep(122.,573.,dist)*.9);
        gl_FragColor=vec4(water,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`});
  const sea=new T.Mesh(geometry,material);
  sea.name='bastion-atlantic-sea';
  sea.position.set(50,seaLevel,50);
  root.name='bastion-coast';
  root.add(sea);G.scene.add(root);
  const move=bastionMoorings(T,root,storm,seaLevel,bands);
  move(0);
  return {stub:false,root,skyline:root,boat:null,crane:null,ship:null,gulls:null,
    update(dt){if(Number.isFinite(dt)){clock.value+=dt;move(clock.value);}}};
}

export { bastionBackdrop, bastionChop, bastionMoorings };
