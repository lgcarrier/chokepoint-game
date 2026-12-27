import { Mn, en } from '../../../engine/world.js';
import { bastionChop } from '../../shared/bastion-sea.js';

export const gates=[35,43,51];
const pool=-12,reservoir=10;

// A rounded weir feeds a long channel under the two bridges. Both concrete
// cheeks and the dynamic water skin sample this profile in world metres.
export function chuteHeight(z) {
  const d=Math.max(0,z-26);
  return 9.55-12*(1-Math.exp(-d*d/63))-10*Math.pow(d/40,1.66);
}

function falls(T,root,uniforms) {
  const vertices=[],coords=[],indices=[];
  for(const x of gates){
    let elapsed=0;
    for(let i=0;i<=64;i++){
      // Start inside the lower gate flange (Z 25.95–26.085) so a
      // grazing angle from the stair never sees a slit behind the jet.
      const z=26.04+i*.625,y=chuteHeight(z);
      if(i){
        const dz=.625,dy=chuteHeight(z-dz)-y;
        // Advect the foam with local flow speed. Its spacing increases as
        // gravitational head converts to kinetic energy below each gate.
        elapsed+=Math.hypot(dz,dy)/Math.sqrt(20+19.62*(reservoir-y));
      }
      for(let j=0;j<=18;j++){
        const u=j/9-1,n=vertices.length/3;
        vertices.push(x+u*3.42,y,z);
        // Independent outlet phases prevent one noise row from forming a
        // horizontal band across all three chutes at the same instant.
        coords.push(u,elapsed+(x-gates[0])*.091);
        if(i&&j)indices.push(n-20,n-1,n,n-20,n,n-19);
      }
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(coords,2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const mat=new T.MeshStandardMaterial({name:'spillway-aerated-water',roughness:.46});
  mat.customProgramCacheKey=()=>'spillway-aerated-water-2';
  mat.onBeforeCompile=s=>{
    Object.assign(s.uniforms,uniforms);
    const common='uniform sampler2D chop; uniform float flowTime; varying vec4 flow;\n';
    s.vertexShader=common+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      flow=vec4(position.x,uv.y-flowTime,abs(uv.x),position.z);
      float roll=texture2D(chop,flow.xy*vec2(.094,.34)).b-.5;
      float curl=smoothstep(.68,.96,flow.z);
      float head=smoothstep(26.2,30.,position.z);
      float boil=texture2D(chop,flow.xy*vec2(.23,.81)).b-.5;
      transformed+=normal*(roll*.46+boil*.23+(.23+boil*.32)*curl)*head;
    `);
    s.fragmentShader=common+s.fragmentShader.replace('#include <map_fragment>',`
      vec2 f=flow.xy;
      // Fast sheets pick up air as they clear the lip. Slower, torn-up
      // margins form narrow standing plumes against the concrete cheeks.
      float edge=smoothstep(.69,.98,flow.z);
      float head=smoothstep(26.2,31.5,flow.w);
      vec4 volume=texture2D(chop,f*vec2(.094,.34));
      vec4 churn=texture2D(chop,f*vec2(.25,1.23)+vec2(.012*volume.b,flowTime*.093));
      f.x+=.61*(volume.b-.5)+.29*(churn.b-.5)*head;
      vec4 streak=texture2D(chop,f*vec2(.29,.32)+vec2(0.,flowTime*.017));
      f.x+=.098*(streak.b-.5);
      vec4 strands=texture2D(chop,f*vec2(1.18,.89)+vec2(.021*volume.b,.041*flowTime));
      vec4 drops=texture2D(chop,f*vec2(1.29,2.8)+.078*churn.rg);
      // Cross-currents peel off the chute dividers, breaking the long
      // ribbons into cells of foam. The disturbed pockets move more
      // slowly than the clear jet and grow towards the hydraulic jump.
      vec2 eddy=f*vec2(.145,1.61)+vec2(0.,flowTime*.33);
      vec4 pockets=texture2D(chop,eddy+.090*(churn.rg-.5)+.036*(strands.rg-.5));
      float air=.23*volume.b+.32*streak.b+.18*strands.b+.15*churn.b+.12*pockets.b;
      air+=.15*edge+.094*head+.044*smoothstep(33.,63.,flow.w);
      float plume=smoothstep(.36,.822,air);
      float frothCells=smoothstep(.4,.79,.25*churn.b+.48*pockets.b+.27*drops.b+.22*edge);
      float fleck=.11*drops.a+.13*strands.a+.14*pockets.a+.24*(drops.b-.5);
      vec3 core=mix(vec3(.008,.045,.048),vec3(.012,.103,.112),head);
      vec3 froth=mix(vec3(.22,.36,.38),vec3(.66,.72,.71),plume);
      float aerated=plume*plume+fleck*.54+head*frothCells*.43;
      diffuseColor.rgb=mix(core,froth,clamp(aerated,0.,1.))*(.61+.33*drops.b+.22*strands.b+.22*pockets.b);
      diffuseColor.rgb*=mix(.52,1.,smoothstep(26.3,28.5,flow.w))*(1.-.33*smoothstep(.9,1.,flow.z));
    `).replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      roughnessFactor=.24+.37*clamp(aerated,0.,1.);
    `).replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      vec2 chopSlope=(volume.rg+strands.rg+drops.rg+pockets.rg-2.)*vec2(.41,.32);
      vec3 across=mat3(viewMatrix)*vec3(1.,0.,0.);
      normal=normalize(normal-across*chopSlope.x-cross(across,normal)*chopSlope.y);
    `);
  };
  const sheet=new T.Mesh(geo,mat);
  sheet.name='spillway-discharge';
  sheet.receiveShadow=true;
  root.add(sheet);
}

// Slice the actual cliff, foundation and pier triangles at the two water
// levels. A quarter-metre distance field follows the shoreline even at low
// shadow quality and costs one bilinear texture sample in the water pass.
function shoreline(T,root) {
  const width=512,height=768,field=new Uint8Array(width*height).fill(255);
  function trace(x,z,X,Z) {
    const count=Math.max(1,Math.ceil(Math.max(Math.abs(X-x),Math.abs(Z-z))*4));
    for(let i=0;i<=count;i++){
      const u=Math.floor((x+(X-x)*(i/count)+16)*4),v=Math.floor((z+(Z-z)*(i/count)+56)*4);
      if(u>=0&&u<width&&v>=0&&v<height)field[u+v*width]=0;
    }
  }
  root.traverse(o=>{
    if(!o.isMesh||o.isInstancedMesh||!(o.name==='spillway-canyon-wall'||o.name.startsWith('chasm-')))return;
    const p=o.geometry.attributes.position.array;
    for(const level of [reservoir,pool])for(let i=0;i<p.length;i+=9){
      const a=p[i+1]>level,b=p[i+4]>level,c=p[i+7]>level;
      if(a===b&&a===c)continue;
      const k=a===b?i+6:b===c?i:i+3,j=k===i+6?i:k+3,l=j===i+6?i:j+3;
      const f=(level-p[k+1])/(p[j+1]-p[k+1]),g=(level-p[k+1])/(p[l+1]-p[k+1]);
      const z=p[k+2]+(p[j+2]-p[k+2])*f,Z=p[k+2]+(p[l+2]-p[k+2])*g;
      if(level===pool?Math.max(z,Z)<18:Math.min(z,Z)>18)continue;
      trace(p[k]+(p[j]-p[k])*f,z,p[k]+(p[l]-p[k])*g,Z);
    }
  });
  // Two chamfer passes. One texel is eight distance units on an axis.
  for(const d of [1,-1])for(let z=1;z<height-1;z++)for(let x=1;x<width-1;x++){
    const i=d===1?x+width*z:field.length-1-x-width*z,row=i-width*d;
    field[i]=Math.min(field[i],field[i-d]+8,field[row]+8,field[row-1]+11,field[row+1]+11);
  }
  const tex=new T.DataTexture(field,width,height,T.RedFormat);
  tex.name='spillway-shoreline';
  tex.minFilter=tex.magFilter=T.LinearFilter;
  tex.needsUpdate=true;
  return tex;
}

function basins(T,root,uniforms) {
  const geo=new T.BufferGeometry(),p=[],indices=[];
  // Keep only the hydraulic jump finely tessellated. The surrounding
  // reservoir and quiet reaches still use the same opaque water draw.
  const range=(start,n)=>Array.from({length:n},(_,i)=>start+i);
  function plane(y,xs,zs) {
    const stride=xs.length;
    for(const z of zs)for(const x of xs){
      const n=p.length/3;
      p.push(x,y,z);
      if(x!==xs[0]&&z!==zs[0])indices.push(n-stride-1,n-1,n,n-stride-1,n,n-stride);
    }
  }
  plane(reservoir,[-100,200],[-104,18.02]);
  plane(pool,[-100,...range(26,35),200],[17.94,...range(57,21),248]);
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const mat=new T.MeshLambertMaterial({name:'spillway-basin'});
  const shore={value:null};
  mat.customProgramCacheKey=()=>'spillway-basin';
  mat.onBeforeCompile=s=>{
    Object.assign(s.uniforms,uniforms);
    s.uniforms.shore=shore;
    s.vertexShader=`
      varying vec3 basin,basinNormal;
      uniform sampler2D chop;
      uniform float flowTime;
      float jumpHeight(vec2 p){
        vec2 impact=p-vec2(43.,66.);
        float axis=8.*clamp(floor(impact.x*.125+.5),-1.,1.);
        float roll=1.-smoothstep(1.,8.,length(vec2(impact.x-axis,impact.y*.94)));
        float upwelling=texture2D(chop,p*.061-vec2(0.,flowTime*.16)).b;
        return roll*(.17+1.04*upwelling);
      }
    `+s.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        // Central differences across one grid metre give the foam a continuous
        // highlight across the triangle edges of the moving hydraulic jump.
        vec2 p=position.xz,d=vec2(.5,0.);
        transformed.y+=jumpHeight(p);
        basinNormal=vec3(jumpHeight(p-d)-jumpHeight(p+d),1.,jumpHeight(p-d.yx)-jumpHeight(p+d.yx));
        basin=transformed;
      `);
    s.fragmentShader=`
      varying vec3 basin,basinNormal;
      uniform vec3 zenith,sky,key,sunColor;
      uniform float flowTime,day,storm,flash;
      uniform sampler2D chop,shore;
    `+s.fragmentShader.replace('#include <shadowmap_pars_fragment>',
      '#include <shadowmap_pars_fragment>\n#include <shadowmask_pars_fragment>')
      .replace('#include <opaque_fragment>','outgoingLight=diffuseColor.rgb;\n#include <opaque_fragment>')
      .replace('#include <map_fragment>',`
      vec2 p=basin.xz;
      vec3 eye=normalize(cameraPosition-basin);
      float tail=1.-step(0.,basin.y);
      vec3 surface=normalize(basinNormal);
      float bankDist=texture2D(shore,(p+vec2(16.,56.))/vec2(128.,192.)).r*7.97;
      float channel=smoothstep(65.,99.,p.y)*tail;
      vec2 stream=p-vec2(26.*channel,0.);
      vec2 drift=mix(vec2(.39,-.19),vec2(0.,2.1),tail)*flowTime*(1.+storm*.35);
      vec4 broad=texture2D(chop,(stream-drift)*vec2(.019,.013));
      vec2 advect=stream+tail*vec2(1.8,.65)*(broad.bg-.5)+.45*(broad.rg-.5);
      vec4 swell=texture2D(chop,mat2(.8,.6,-.6,.8)*(advect-drift*.82)*vec2(.053,.074));
      vec4 ripple=texture2D(chop,(advect-drift*.65)*vec2(.194,.35));
      vec2 slope=(.27*(broad.rg-.5)+.33*(swell.rg-.5)+.19*(ripple.rg-.5))*(.42+.62*tail+.49*storm);
      vec3 n=normalize(surface+vec3(-slope.x,0.,-slope.y));
      float grazing=pow(1.-clamp(dot(n,eye),0.,1.),3.7);
      vec3 reflection=reflect(-eye,n);
      vec3 above=mix(sky,zenith,smoothstep(.05,.86,reflection.y));
      float ridge=.20+.05*cos(reflection.x*21.)+.03*sin(reflection.z*47.)+.48*(1.-smoothstep(0.,7.8,bankDist));
      vec3 bank=sky*vec3(.115,.145,.135)*(.58+.65*broad.b);
      above=mix(bank,above,smoothstep(ridge-.12,ridge+.18,reflection.y));
      float lit=getShadowMask();
      vec3 deep=mix(vec3(.004,.010,.017),vec3(.011,.048,.046),day);
      vec3 water=mix(deep*(.49+.74*broad.b+.36*swell.b),above,.038+.79*grazing);
      water*=mix(.61,1.,lit)*mix(.50,1.,smoothstep(.05,4.7,bankDist));
      float spec=max(0.,dot(n,normalize(eye+key)));
      water+=sunColor*lit*(pow(spec,470.)+.052*pow(spec,57.))*(.085+2.4*day)*(1.-.84*storm);
      // The three turbulent wakes merge below the stairs. Warp fine foam
      // filaments in the same moving frame as the larger sheets of water.
      vec2 jet=advect-vec2(43.,66.);
      float dist=length(vec2(jet.x-8.*clamp(floor(jet.x*.125+.5),-1.,1.),jet.y*.56));
      vec4 lace=texture2D(chop,(advect-drift+.48*(swell.bg-.5))*vec2(.035,.022));
      float filaments=.28*lace.a+.25*swell.a+.28*ripple.a+.23*swell.b+.30*ripple.b;
      float boil=1.-smoothstep(1.,7.,dist+1.9*(swell.b-.5));
      float wake=(1.-smoothstep(0.,22.,abs(jet.x)))*(1.-smoothstep(0.,53.,abs(jet.y)));
      float eddy=smoothstep(.43,.83,filaments+.51*(broad.b-.52)+.15*lace.b);
      float foam=tail*(boil*(.52+.45*ripple.b)+wake*(.071+.96*eddy));
      float line=1.-smoothstep(.09,1.41,bankDist+.68*(broad.b-.5)+.59*(swell.b-.5));
      foam+=line*(.19+.55*tail)*(.19+.81*eddy);
      vec3 white=mix(sky*.44,vec3(.61,.72,.70),day)*(.52+.48*lit)*(.77+.34*ripple.b);
      white*=1.+.62*dot(surface-vec3(0.,1.,0.),key);
      water=mix(water,white,clamp(foam,0.,1.));
      diffuseColor.rgb=water+vec3(.1,.17,.21)*flash*(.4+grazing);
    `);
  };
  const water=new T.Mesh(geo,mat);
  water.name='spillway-reservoir-tailrace';
  water.receiveShadow=true;
  // Level mesh batches finish after buildWater. Bake when the geometry
  // is available and before any shader samples its first frame.
  water.onBeforeRender=()=>{
    if(!shore.value)shore.value=shoreline(T,root.parent||root);
  };
  root.add(water);
}

// A single soft-particle draw. Small spray fans peel away from the weir,
// larger billows drift downstream, clear of the playable deck and gallery.
function spray(T,root,uniforms) {
  const p=[],uv=[],seeds=[],indices=[];
  for(const x of gates)for(let j=0;j<80;j++){
    const n=p.length/3,fall=j<46,vapour=j>=72;
    const phase=j*2.31+x,z=fall?28.5+j*.32:65+2.75*Math.sin(phase*4);
    const side=j%2?1:-1;
    const u=x+(fall?side*(2.91+.17*Math.sin(phase)):Math.sin(phase*3.12)*3.04);
    const y=fall?chuteHeight(z):pool;
    const radius=fall?.82:vapour?4.3:1.78;
    for(const [s,t] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
      p.push(u,y,z);uv.push(s,t);seeds.push(phase,radius);
    }
    indices.push(n,n+1,n+2,n,n+2,n+3);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setAttribute('phase',new T.Float32BufferAttribute(seeds,2));
  geo.setIndex(indices);
  geo.computeBoundingSphere();
  geo.boundingSphere.radius+=16;
  const mat=new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,
    vertexShader:`
      uniform float flowTime,storm;
      attribute vec2 phase;
      varying vec2 offset,grain;
      varying float opacity;
      varying vec3 mistPoint;
      void main(){
        bool fan=phase.y<1.;
        float billow=step(3.,phase.y);
        float seed=sin(phase.x*6.39);
        float age=fract(phase.x+flowTime*(fan?1.35:mix(.74,.22,billow))*(1.+.21*seed));
        float r=(.52+.78*age)*phase.y;
        float rise=4.*age*(1.-age);
        vec3 center=position;
        if(fan){
          center+=vec3(seed*age*.26,rise*.43-age*2.2,age*3.6);
        }else{
          center+=vec3(age*seed*2.,rise*(1.2+.63*seed),age*3.5);
          center+=billow*vec3((1.+storm)*age*2.5,age*6.4,age*3.);
        }
        vec4 p=modelViewMatrix*vec4(center,1.);
        p.xy+=uv*r*(fan?vec2(.82,1.58):vec2(1.23,1.));
        mistPoint=cameraPosition+p.xyz*mat3(viewMatrix);
        gl_Position=projectionMatrix*p;
        offset=uv;
        opacity=(fan?.32:mix(.62,.24,billow))*sin(age*3.14159);
        grain=uv*.19+vec2(phase.x,phase.x-age*.26);
      }`,
    fragmentShader:`
      uniform sampler2D chop;
      uniform vec3 sky;
      uniform float day,flash,storm;
      varying vec2 offset,grain;
      varying float opacity;
      varying vec3 mistPoint;
      void main(){
        vec4 cloud=texture2D(chop,grain);
        vec4 spindrift=texture2D(chop,grain*4.1+.09*cloud.rg);
        float density=.60*cloud.b+.40*spindrift.b;
        float a=(1.-smoothstep(.03,.94,dot(offset,offset)))*opacity*smoothstep(.14,.84,density);
        // Feather off beneath the sloping landing. An expanding billboard
        // would otherwise clip through the treads in a hard diagonal.
        float stair=-2.-clamp(mistPoint.z-62.,0.,28.)*(6./28.);
        float approach=1.-smoothstep(4.8,6.8,abs(mistPoint.x-51.));
        a*=1.-approach*smoothstep(stair-2.4,stair-.72,mistPoint.y)*smoothstep(56.,59.,mistPoint.z);
        vec3 vapour=mix(sky*.66,vec3(.69,.81,.83),.84*day)*(.65+.38*density)*(1.-.43*storm);
        gl_FragColor=vec4(vapour+vec3(.42)*flash,a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const mist=new T.Mesh(geo,mat);
  mist.name='spillway-whitewater-spray';
  root.add(mist);
}

export function buildWater(G,root) {
  const T=G.THREE,climate=window.CZSpillwayClimate;
  const uniforms={
    flowTime:{value:0},chop:{value:bastionChop(T)},day:{value:climate.daylight},
    storm:{value:Number(climate.weather==='rainstorm')},flash:{value:0},
    key:{value:Mn.dir},sunColor:{value:Mn.color},sky:{value:en.horizonAway},zenith:{value:en.zenith}
  };
  basins(T,root,uniforms);
  falls(T,root,uniforms);
  spray(T,root,uniforms);
  return dt=>{
    if(Number.isFinite(dt))uniforms.flowTime.value+=dt;
    uniforms.flash.value=G.render.sky.material.uniforms.uBasiliqueSheet?.value??0;
  };
}
