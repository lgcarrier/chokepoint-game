import { createChasmMesher } from '../../shared/chasm-art.js';
import { hs } from '../../../engine/harbor.js';

// Chokepoint's production crane and freighter share their local coordinate
// system with their lamps. Only the shore fittings below use map coordinates.
function isotopeHarborNightLights(G,port) {
  const T=G.THREE,{root,machine,vessel,road,quayY,kit}=port;
  root.updateMatrixWorld(true);
  const work=[.68,.88,1],sodium=[1,.52,.17],tungsten=[1,.75,.40];
  const lamps=[],coronas=[],reflectionLights=[];
  const draw=createChasmMesher(T,kit);
  const world=(group,xyz)=>group.localToWorld(new T.Vector3(...xyz)).toArray();
  const ship=p=>world(vessel,p),crane=p=>world(machine,p),shore=p=>p;
  let windows=0;
  function paneMaterial(name,color) {
    return new T.MeshBasicMaterial({name,color:new T.Color().setRGB(...color),vertexColors:true});
  }
  const ivory=paneMaterial('isotope-bridge-tungsten',[2.7,1.54,.61]);
  const cabin=paneMaterial('isotope-instrument-glass',[.49,1.2,1.43]);
  const white=paneMaterial('isotope-harbor-work-diffuser',[3.4,4.35,4.8]);
  const amber=paneMaterial('isotope-harbor-sodium-diffuser',[4.4,2.0,.47]);
  function box(space,material,x0,y0,z0,x1,y1,z1,shade=1) {
    const a=space([x0,y0,z0]),b=space([x1,y1,z1]);
    draw.box(material,Math.min(a[0],b[0]),a[1],Math.min(a[2],b[2]),
      Math.max(a[0],b[0]),b[1],Math.max(a[2],b[2]),{shade});
  }
  function window(space,material,x0,y0,z0,x1,y1,z1,shade) {
    box(space,material,x0,y0,z0,x1,y1,z1,shade);windows++;
  }
  function flood(space,from,to,color,power,radius,glow,reflection=0) {
    const position=space(from),target=space(to);
    lamps.push({position,target,color,power,radius});
    if(glow)coronas.push({position,color,radius:glow});
    if(reflection)reflectionLights.push({position,color,intensity:reflection});
  }
  // Paint the glass openings inside the native mullions; several bunks are
  // unlit and the wheelhouse instrument panes run cooler than occupied cabins.
  const decks=[[7.2,13,0],[6.7,15.9,.5],[6.3,18.7,1]];
  for(let d=0;d<decks.length;d++){
    const [half,floor,setback]=decks[d];
    for(const side of [-1,1])for(let z=-54.2-setback,j=0;z>-65;z-=1.45,j++){
      if((j*5+d*3+(side<0?1:0))%9<3)continue;
      const x=41+side*(half+.036);
      window(ship,(j+d)%6===0?cabin:ivory,x-.005,floor+1.31,z-.28,x+.005,floor+1.79,z+.28,.70+(j%3)*.15);
    }
    for(let x=41-half+1,j=0;x<41+half-.6;x+=1.5,j++)if((j+2*d)%4!==1){
      const z=-53-setback+.032;
      window(ship,ivory,x-.28,floor+1.31,z,x+.28,floor+1.79,z+.01,.68+(j%3)*.12);
    }
  }
  for(let x=35.25,j=0;x<47.1;x+=1.05,j++){
    window(ship,j%5===0?cabin:ivory,x-.43,22.88,-54.455,x+.43,23.66,-54.445,.68+(j%4)*.10);
  }
  for(const side of [-1,1])for(let j=0;j<4;j++){
    const x=41+side*6.536,z=-55.25-j*1.13;
    window(ship,j===2?ivory:cabin,x-.006,22.85,z-.47,x+.006,23.69,z+.47,.78);
  }
  // The cantilevered crane operator's cab looks out over the spreader.
  for(const side of [2.345,4.405]){
    for(let j=0;j<3;j++){
      const x=41.50+j*.69;
      window(crane,cabin,x,19.36,side,x+.56,20.47,side+.006,.68+j*.10);
    }
  }
  for(const z of [2.48,3.49])
    window(crane,cabin,43.66,18.70,z,43.664,20.48,z+.79,.83);
  // Original worklight bars are fixed to both sides of the boom at these
  // stations. Their native bulb faces and warning beacons remain in place.
  for(const x of [15,33,47.5,59.5])for(const side of [-1,1]){
    const y=21.072,z=side*3.10,emitters=x===15?2:3;
    for(let j=0;j<emitters;j++){
      const bx=x+(j-(emitters-1)/2)*.46;
      box(crane,white,bx-.137,y-.006,z-.137,bx+.137,y+.003,z+.137);
    }
    flood(crane,[x,y,z],[x+.6,x===59.5?4.5:3.0,side*5.3],work,2.55,14.0,
      2.15,side===-1&&x===47.5?1.25:0);
  }
  for(const side of [-1,1]){
    flood(crane,[23.5,12.05,side*5.2],[23.5,.04,side*6.5],tungsten,2.35,12.8,1.6);
  }
  // An up-light at each crosshead picks out the load-bearing cantilevers.
  for(const side of [-1,1]){
    box(crane,kit.steel,26.94,22.93,side*3.32-.20,27.47,23.22,side*3.32+.20);
    box(crane,amber,26.99,23.23,side*3.32-.14,27.42,23.25,side*3.32+.14);
    flood(crane,[27.21,23.26,side*3.32],[27.70,30.25,side*1.55],sodium,2.50,6.5,1.10);
  }
  flood(crane,[28.2,29.23,0],[45.5,22.85,0],tungsten,1.3,6.7,.86);
  // Lamps fitted to the native foremast crossarm, bridge wings and boat deck.
  // The foremast also carries the original white masthead navigation signal.
  const foreY=hs(7)+10;
  for(const side of [-1,1]){
    const x=41+2.25*side;
    box(ship,kit.steel,x-.24,foreY-.34,-19.79,x+.24,foreY,-19.28);
    box(ship,ivory,x-.21,foreY-.35,-19.78,x+.21,foreY-.335,-19.46);
    flood(ship,[x,foreY-.35,-19.66],[41+5.6*side,18,-29.2],tungsten,3.0,9.0,1.65,side===1?1.6:0);
    const wing=41+side*7.04;
    box(ship,kit.steel,wing-.25,21.30,-53.64,wing+.25,21.55,-53.25);
    box(ship,white,wing-.21,21.29,-53.60,wing+.21,21.31,-53.25);
    flood(ship,[wing,21.29,-53.35],[41+side*6.8,15.5,-42.8],work,2.55,8.7,1.70,side===1?1.35:0);
    // Working deck lanterns on short poles fixed to the open side walkways.
    for(const z of [-30.5,-44.5]){
      const footing=41+side*7.78;
      const arm=41+side*8.05;
      draw.beam(kit.zinc,ship([footing,13,z]),ship([footing,16.2,z]),.084,.084,8);
      draw.beam(kit.zinc,ship([footing,16.18,z]),ship([arm,16.23,z]),.061);
      box(ship,kit.steel,arm-.18,16.12,z-.20,arm+.18,16.30,z+.20);
      box(ship,ivory,arm-.16,16.05,z-.16,arm+.16,16.12,z+.16);
      flood(ship,[arm,16.04,z],[footing,12.4,z+2.2],tungsten,1.95,4.9,1.13,side===1&&z===-30.5?.9:0);
    }
  }
  // The first occupied cabin in the aft row spills light onto the side deck.
  flood(ship,[47.35,20.19,-55.20],[48.95,12.10,-60.5],sodium,1.12,6.3,.72,.7);
  // Quay high masts face the stacks, leaving clear sight of the ship's profile.
  for(const [x,z,tx,tz] of [[167,5,176,14],[166.3,66,174,78],[172.5,107,183,98],
                            [221,51,211,42]]){
    const height=14.9,a=[x,quayY,z],b=[x,quayY+height,z];
    draw.box(kit.wall,x-.54,quayY,z-.54,x+.54,quayY+.56,z+.54);
    draw.beam(kit.zinc,a,b,.15,.11,9);
    draw.beam(kit.steel,[x,quayY+height-.7,z],[x-.87,quayY+height,z],.10);
    draw.box(kit.steel,x-1.28,b[1]-.17,z-.58,x-.48,b[1]+.16,z+.58);
    draw.box(amber,x-1.25,b[1]-.20,z-.51,x-.52,b[1]-.165,z+.51);
    flood(shore,[x-.88,b[1]-.21,z],[tx,quayY+.1,tz],sodium,2.65,12.6,1.91,
      z===5||z===66?1.75:0);
  }
  for(const [x,y,z] of road){
    box(shore,ivory,x-.25,y-.115,z-.115,x+.25,y-.101,z+.115);
    flood(shore,[x,y-.12,z],[x,y-4.8,z],tungsten,2.4,5.6,1.28);
  }
  // Occupied dispatch office and the gooseneck lamps over its sign.
  for(let z=83,i=0;z<101;z+=3,i++){
    if(i===2)continue;
    for(const pane of [.56,1.56])window(shore,ivory,196.832,quayY+4.61,z+pane,
      196.845,quayY+6.26,z+pane+.80,.64+(i%3)*.11);
  }
  for(const z of [86.6,92,97.4]){
    draw.beam(kit.steel,[196.9,quayY+10.13,z],[196.24,quayY+10.12,z],.060);
    box(shore,kit.zinc,195.98,quayY+9.97,z-.29,196.47,quayY+10.15,z+.29);
    box(shore,white,196.00,quayY+9.949,z-.25,196.42,quayY+9.972,z+.25);
    flood(shore,[196.17,quayY+9.94,z],[196.80,quayY+7.4,z],work,1.45,2.6,.61);
  }
  // The garage dispatch fascia is part of the terminal mesh at the station.
  for(const x of [69.1,72,74.9]){
    draw.beam(kit.steel,[x,3.05,26.22],[x,3.07,26.73],.041);
    box(shore,kit.zinc,x-.20,2.99,26.65,x+.20,3.10,26.86);
    box(shore,white,x-.18,2.974,26.67,x+.18,2.99,26.85);
    flood(shore,[x,2.97,26.77],[x,1.42,26.22],tungsten,1.75,1.84,.36);
  }
  const medium=isotopeBakeHarborLight(T,root,lamps);
  const fittings=new T.Group();fittings.name='isotope-harbor-night-fittings';
  const built=draw.build(fittings);root.add(fittings);
  const halo=isotopeHarborCoronas(T,coronas);
  root.add(halo);
  return {reflectionLights,stats:{windows,workLights:lamps.length,glows:coronas.length,
    reflectionSources:reflectionLights.length,realTimeLights:0,materialBatches:medium.materials,
    atlasBytes:medium.bytes,drawCalls:built.staticDraws+1},update(t){halo.material.uniforms.time.value=t;}};
}

// A small world-space irradiance atlas keeps the original wood, lettering,
// corrugation and hull textures visible inside the light pools. Every receiving
// surface samples the same field, even long single-quad crane or quay faces.
function isotopeBakeHarborLight(T,root,lamps) {
  const low=[64,-16,-26],high=[231,77,120];
  const nx=112,nz=96,ny=32,columns=8,width=nx*columns,height=nz*ny/columns;
  const data=new Uint8Array(width*height*4),energy=new Float32Array(nx*ny*nz*3);
  const pitch=[(high[0]-low[0])/(nx-1),(high[1]-low[1])/(ny-1),(high[2]-low[2])/(nz-1)];
  for(const {position:p,target:t,color,power,radius} of lamps){
    const dir=t.map((n,k)=>n-p[k]),length=Math.hypot(...dir);
    for(let a=0;a<3;a++)dir[a]/=length;
    const extra=radius*1.65,stop=t.map((v,k)=>v+.28*length*dir[k]);
    const lo=p.map((v,k)=>Math.max(0,Math.floor((Math.min(v,stop[k])-extra-low[k])/pitch[k])));
    const hi=p.map((v,k)=>Math.min([nx-1,ny-1,nz-1][k],Math.ceil((Math.max(v,stop[k])+extra-low[k])/pitch[k])));
    for(let iy=lo[1];iy<=hi[1];iy++)for(let iz=lo[2];iz<=hi[2];iz++)for(let ix=lo[0];ix<=hi[0];ix++){
      const x=low[0]+pitch[0]*ix-p[0],y=low[1]+pitch[1]*iy-p[1],z=low[2]+pitch[2]*iz-p[2];
      const along=x*dir[0]+y*dir[1]+z*dir[2],dist2=x*x+y*y+z*z;
      const u=along/length,spread=.36+radius*(.23+.77*Math.max(0,u));
      const radial=Math.sqrt(Math.max(0,dist2-along*along))/spread;
      const edge=Math.max(0,1-radial*radial);
      const attenuation=Math.min(1,Math.max(0,(1.48-u)/.48));
      const beam=u>0?edge*edge*attenuation*attenuation/(1+.86*u*u):0;
      const bounce=Math.max(0,1-Math.sqrt(dist2)/Math.max(2.7,radius*.62));
      const intensity=power*(beam+.60*bounce*bounce);
      if(intensity<=.001)continue;
      const i=3*((iy*nz+iz)*nx+ix);
      for(let k=0;k<3;k++)energy[i+k]+=color[k]*intensity;
    }
  }
  const gain=4.0;
  for(let iy=0;iy<ny;iy++)for(let iz=0;iz<nz;iz++)for(let ix=0;ix<nx;ix++){
    const src=((iy*nz+iz)*nx+ix)*3,dest=((Math.floor(iy/columns)*nz+iz)*width+iy%columns*nx+ix)*4;
    for(let k=0;k<3;k++)data[dest+k]=Math.round(Math.min(1,energy[src+k]/gain)*255);
    data[dest+3]=255;
  }
  const atlas=new T.DataTexture(data,width,height,T.RGBAFormat,T.UnsignedByteType);
  atlas.name='isotope-harbor-baked-worklights';atlas.colorSpace=T.NoColorSpace;
  atlas.magFilter=atlas.minFilter=T.LinearFilter;atlas.generateMipmaps=false;atlas.needsUpdate=true;
  const vector=a=>'vec'+a.length+'('+a.map(v=>v.toFixed(1)).join(',')+')';
  const code=`
    varying vec3 portWorkPosition;
    uniform sampler2D portWorkAtlas;
    vec2 portAtlasUV(vec3 p,float layer) {
      vec2 tile=vec2(mod(layer,${columns.toFixed(1)}),floor(layer/${columns.toFixed(1)}));
      return (tile*${vector([nx,nz])}+vec2(0.5)+p.xz*${vector([nx-1,nz-1])})/${vector([width,height])};
    }
    vec3 portLight(vec3 worldPos) {
      vec3 p=clamp((worldPos-${vector(low)})/${vector(high.map((v,k)=>v-low[k]))},0.0,1.0);
      float h=p.y*${(ny-1).toFixed(1)},l=floor(h);
      return ${gain.toFixed(1)}*mix(texture2D(portWorkAtlas,portAtlasUV(p,l)).rgb,
        texture2D(portWorkAtlas,portAtlasUV(p,min(l+1.0,${(ny-1).toFixed(1)}))).rgb,fract(h));
    }`;
  const adjusted=new Map();
  function lit(source) {
    if(!source?.isMeshStandardMaterial&&!source?.isMeshLambertMaterial&&!source?.isMeshPhongMaterial)return source;
    if(adjusted.has(source))return adjusted.get(source);
    const mat=source.clone(),compile=source.onBeforeCompile;
    mat.defines={...source.defines};
    mat.onBeforeCompile=function(shader,renderer) {
      compile.call(source,shader,renderer);
      shader.uniforms.portWorkAtlas={value:atlas};
      shader.vertexShader='varying vec3 portWorkPosition;\n'+shader.vertexShader.replace(
        '#include <project_vertex>','#include <project_vertex>\nportWorkPosition=(modelMatrix*vec4(transformed,1.)).xyz;');
      shader.fragmentShader=code+'\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*portLight(portWorkPosition);');
    };
    mat.customProgramCacheKey=()=>source.customProgramCacheKey()+'/isotope-harbor-night-1';
    adjusted.set(source,mat);return mat;
  }
  root.traverse(o=>{if(o.isMesh)o.material=Array.isArray(o.material)?o.material.map(lit):lit(o.material);});
  return {materials:adjusted.size,bytes:data.byteLength};
}

// A single depth-tested batch gives each diffuser a lens bloom, keeping its
// angular falloff and actual depth as the player moves behind stacks or hull.
function isotopeHarborCoronas(T,sources) {
  const p=[],uv=[],tint=[],radii=[],phase=[];
  const corners=[[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]];
  for(let i=0;i<sources.length;i++)for(const [u,v] of corners){
    const lamp=sources[i];
    p.push(...lamp.position);uv.push(u,v);tint.push(...lamp.color);radii.push(lamp.radius);phase.push(i*.927);
  }
  const geometry=new T.BufferGeometry();
  for(const [name,values,size] of [['position',p,3],['corner',uv,2],['lampTint',tint,3],
    ['radius',radii,1],['phase',phase,1]])geometry.setAttribute(name,new T.Float32BufferAttribute(values,size));
  const mat=new T.ShaderMaterial({name:'isotope-harbor-worklight-bloom',transparent:true,depthWrite:false,
    blending:T.AdditiveBlending,uniforms:{time:{value:0}},
    vertexShader:`attribute vec2 corner;attribute vec3 lampTint;attribute float radius;attribute float phase;
      varying vec2 vCorner;varying vec3 vTint;varying float vPhase;void main(){
        vec4 mv=modelViewMatrix*vec4(position,1.);mv.xy+=corner*radius;
        gl_Position=projectionMatrix*mv;vCorner=corner;vTint=lampTint;vPhase=phase;
      }`,
    fragmentShader:`uniform float time;varying vec2 vCorner;varying vec3 vTint;varying float vPhase;
      void main(){
        float r=dot(vCorner,vCorner);if(r>1.)discard;
        float strength=(exp(-6.8*r)*.23+exp(-45.*r)*.67)*(1.-smoothstep(.70,1.,r));
        strength*=.985+.015*sin(time*.91+vPhase);gl_FragColor=vec4(vTint,strength);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`});
  const mesh=new T.Mesh(geometry,mat);mesh.name='isotope-harbor-lamp-coronas';mesh.renderOrder=2;
  return mesh;
}

export { isotopeHarborNightLights };
