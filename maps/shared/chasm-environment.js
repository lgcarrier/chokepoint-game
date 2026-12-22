import { Mn, Pr, Ug, en, skySource } from '../../engine/world.js';

// Two low overcast layers shear at different speeds across the mountain pass.
function chasmConfigure() {
  Mn.dir.set(-.55,.81,.47).normalize();
  Mn.color.setRGB(1,.925,.82); Mn.intensity=3.22;
  en.zenith.setRGB(.19,.25,.34); en.horizon.setRGB(.67,.76,.85);
  en.horizonAway.setRGB(.43,.53,.64); en.fog.setRGB(.57,.68,.78);
  for (const preset of Object.values(Pr)) preset.rain=0;
  skySource.fragment=`precision highp float;
  varying vec3 vDir;
  uniform float uEnv,uChasmGust;
  uniform vec2 uChasmDrift;
  uniform vec3 uSunDir,uZen,uHor,uHorAway,uSunCol;
  ${Ug}
  void main(){
    vec3 d=normalize(vDir);
    float sun=max(0.,dot(d,uSunDir)), h=max(d.y,0.);
    float bearing=.5+.5*dot(normalize(d.xz+vec2(.0001)),normalize(uSunDir.xz));
    vec3 horizon=mix(uHorAway,uHor,bearing);
    vec2 p=d.xz/(h+.15);
    float deck=fbm3(p*1.12-uChasmDrift*.36+vec2(4.1,11.7));
    vec2 low=p*vec2(2.4,4.9)-uChasmDrift*1.65;
    float scud=fbm3(low+deck*2.+7.);
    float thickness=smoothstep(.22,.83,deck*.65+scud*.35+uChasmGust*.15);
    vec3 cloud=mix(vec3(.56,.64,.72),uZen,thickness);
    cloud+=uSunCol*.17*pow(sun,6.)*(1.-.83*thickness);
    float stream=smoothstep(.36,.66,scud)*(.34+.34*uChasmGust);
    cloud=mix(cloud,vec3(.22,.29,.38)+.20*deck,stream);
    float depth=smoothstep(-.075,.29,h);
    vec3 sky=mix(horizon,cloud,depth);
    gl_FragColor=vec4(sky,1.);
  }`;
}
function chasmGround(G) {
  return {stub:false,kind:'alpine',wetnessAt:()=>0,isPuddle:()=>false,
    surfaceAt:(x,z)=>G.level?.groundSurfaceAt(x,z)||'snow',
    update(){ G.render.post.wet=0; G.mats.uniforms.wet.value=0; }};
}
function chasmLighting(G,root,layout) {
  const T=G.THREE;
  Object.assign(G.render.tune,{volSigma:.00105,volInteriorDustDensity:.32,volFarHaze:.14,
    aoRadius:.48,aoIntensity:1.04,aoStrength:.81,grain:.002,ca:.0001,bloom:.021,vignette:.055,lookSat:1.08,agxMix:.14,flare:0});
  G.scene.environmentIntensity=.79;
  G.render.sun.shadow.intensity=.69;
  G.render.sun.shadow.normalBias=.065;
  G.render.sun.shadow.bias=-.00032;
  G.render.post.wet=0; G.mats.uniforms.wet.value=0;
  const fill=new T.HemisphereLight(0xd7e7fa,0xa2afb9,.78);
  root.add(fill);
  const lamps=[];
  const cloister=layout.cloisterLanterns.map(([x,y,z])=>[x,y-.30,z,84,16]);
  for(const [x,y,z,power,dist] of [[81,6,24.5,25,16],[90,5.4,44,19,14],[60,-1.8,52.8,44,13],...cloister]) {
    const lamp=new T.PointLight(0xffd29b,power,dist,2);
    lamp.position.set(x,y,z); root.add(lamp); lamps.push(lamp);
  }
  return lamps;
}

// One relief tile serves the island, its neighboring ledges and the ranges.
const chasmReliefTextures=new WeakMap();
function chasmMountainRelief(G) {
  if(chasmReliefTextures.has(G))return chasmReliefTextures.get(G);
  const T=G.THREE;
  const size=128, data=new Uint8Array(size*size*4), relief=new Float32Array(size*size);
  function grain(x,y,seed) {
    let h=Math.imul(x+139,374761393)^Math.imul(y+379,668265263)^seed;
    h=Math.imul(h^(h>>>13),1274126177);
    return ((h^(h>>>16))>>>0)/4294967296;
  }
  function noise(u,v,n,seed) {
    const x=u*n,y=v*n,ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy;
    const tx=fx*fx*(3-2*fx),ty=fy*fy*(3-2*fy);
    const x0=(ix%n+n)%n,y0=(iy%n+n)%n,x1=(x0+1)%n,y1=(y0+1)%n;
    return ((1-tx)*grain(x0,y0,seed)+tx*grain(x1,y0,seed))*(1-ty)+
      ((1-tx)*grain(x0,y1,seed)+tx*grain(x1,y1,seed))*ty;
  }
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const u=x/size,v=y/size,i=y*size+x;
    const warp=noise(u,v,4,31)-.5;
    const slab=noise(u+.13*warp,v-.08*warp,8,81),chip=noise(u,v,23,117),grit=noise(u,v,51,191);
    const split=Math.abs(Math.sin(Math.PI*(u*3-v*4+warp*.96+chip*.13)));
    const fissure=Math.max(0,1-split*5.8)*(.38+.62*slab);
    relief[i]=slab*.50+chip*.26+grit*.13-fissure*.2;
    data[4*i]=Math.max(0,Math.min(255,51+slab*107+chip*45+grit*40-fissure*71));
    data[4*i+3]=255;
  }
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const offset=(y*size+x)*4;
    const dx=relief[y*size+(x+1)%size]-relief[y*size+(x+size-1)%size];
    const dy=relief[((y+1)%size)*size+x]-relief[((y+size-1)%size)*size+x];
    data[offset+1]=Math.max(0,Math.min(255,128+dx*365));
    data[offset+2]=Math.max(0,Math.min(255,128+dy*365));
  }
  const tex=new T.DataTexture(data,size,size,T.RGBAFormat);
  tex.name='chasm-alpine-mineral-relief';
  tex.wrapS=tex.wrapT=T.RepeatWrapping;
  tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;
  tex.generateMipmaps=true;tex.anisotropy=4;tex.needsUpdate=true;
  chasmReliefTextures.set(G,tex);return tex;
}

// RGB carries mineral pigment and the two signed relief derivatives. Blend
// each derivative in its own world plane before perturbing a face normal.
const chasmTriplanarReliefShader=`uniform sampler2D mineralRelief;
  vec4 strata(vec3 p,vec3 weight){
    vec3 a=texture2D(mineralRelief,p.zy).rgb;
    vec3 b=texture2D(mineralRelief,p.xz).rgb;
    vec3 c=texture2D(mineralRelief,p.xy).rgb;
    vec3 grad=weight.x*vec3(0.,a.b-.5,a.g-.5)+
      weight.y*vec3(b.g-.5,0.,b.b-.5)+weight.z*vec3(c.g-.5,c.b-.5,0.);
    return vec4(grad,dot(vec3(a.r,b.r,c.r),weight));
  }`;

function chasmBackdrop(G) {
  const T=G.THREE,root=new T.Group(),tau=2*Math.PI;
  root.name='chasm-himalayan-ridges';G.scene.add(root);
  const relief=chasmMountainRelief(G),weather=G.scene.getObjectByName('sky').material.uniforms;
  // East is zero degrees, then south. Separate peaks, hanging valleys and cols
  // put the visibly lower home ridge in front of a second, higher snowline.
  // Entries are bearing, summit radius, elevation, ridge width and face depth.
  const foothills=[
    [-176,156,46,52,79],[-144,195,79,82,91],[-119,162,44,49,79],
    [-95,197,69,76,95],[-67,174,87,70,86],[-39,193,40,69,96],
    [-10,163,52,67,77],[14,186,72,83,94],[42,180,37,71,91],
    [75,196,56,81,96],[103,171,87,79,92],[133,193,62,66,106],[158,185,33,70,87]
  ];
  const highPeaks=[
    [-165,335,119,151,137],[-140,400,158,161,139],[-107,345,107,117,133],
    [-81,389,169,149,158],[-54,359,123,153,131],[-25,396,149,165,141],
    [1,357,111,140,152],[29,404,166,149,164],[57,367,94,136,155],
    [79,352,126,135,122],[111,405,146,156,157],[139,357,136,142,155],[164,382,104,141,144]
  ];
  function range(entries,far) {
    const positions=[],indices=[],hollows=[],segments=far?264:322,bands=far?28:41;
    const peaks=entries.map(([bearing,radius,top,width,depth],i)=>{
      const a=bearing*Math.PI/180,dx=Math.cos(a),dz=Math.sin(a),orientation=a+.29*Math.sin(i*8.2);
      return {x:radius*dx,z:radius*dz,dx:Math.cos(orientation),dz:Math.sin(orientation),
        width,depth,top,phase:i*2.34+.74};
    });
    // Join selected summits along a broken crest. Broad shoulders and offset
    // buttresses alternate with deep passes, leaving a distinct skyline in
    // each courtyard instead of a repeating series of conical peaks.
    const passes=far?[24,58,40,21,48,29,32,63,51,23,32,46,21]:
      [12,31,39,17,26,50,14,22,45,24,14,36,21];
    const ribs=[];
    function rib(a,b,grade) {
      const dx=b.x-a.x,dz=b.z-a.z;
      ribs.push({a,b,dx,dz,length2:dx*dx+dz*dz,grade});
    }
    peaks.forEach((peak,i)=>{
      const other=peaks[(i+1)%peaks.length],dx=other.x-peak.x,dz=other.z-peak.z;
      const length=Math.hypot(dx,dz),rough=far?1.55:1;
      let prev=peak;
      for(const t of [.22,.48,.72,1]){
        const swell=Math.sin(Math.PI*t),offset=swell*(8*Math.sin(i*7.71+t*7)-5)*rough;
        const node={x:peak.x+dx*t-dz*offset/length,z:peak.z+dz*t+dx*offset/length,
          top:peak.top+(other.top-peak.top)*t-passes[i]*swell+
            (Math.sin(11*t+i*2.18)*6+Math.cos(t*16+.88*i)*4)*swell*rough};
        rib(prev,node,1.17+.21*Math.sin(i*5.83+t*2.1));
        if(t===.22||t===.72){
          const radius=Math.hypot(node.x,node.z),reach=(24+12*Math.sin(i*5.23+t))*rough;
          const twist=Math.sin(9.78*i+11*t)*reach*.57;
          const toe={x:node.x-(node.x*reach+node.z*twist)/radius,
            z:node.z-(node.z*reach-node.x*twist)/radius,top:node.top-reach*.83};
          rib(node,toe,1.55);
        }
        prev=node;
      }
    });
    function elevation(x,z) {
      // Bedforms cross ring boundaries in Cartesian space. The softer col is
      // incised by smaller gullies which branch away from the summit.
      let best=-57;
      const warp=Math.sin(.036*x+.029*z)+.46*Math.cos(.087*z-.021*x);
      const gully=Math.sin(.128*x+.084*z+1.4*warp)*.7+.3*Math.cos(.23*z-.07*x+warp);
      for(const p of peaks){
        const dx=x-p.x,dz=z-p.z;
        if(Math.abs(dx)>p.width+p.depth||Math.abs(dz)>p.width+p.depth)continue;
        const tangent=(-dx*p.dz+dz*p.dx)/p.width,radial=(dx*p.dx+dz*p.dz)/p.depth;
        const dist=Math.hypot(tangent,radial);
        if(dist>1.65)continue;
        const azimuth=Math.atan2(tangent,radial);
        const main=Math.abs(Math.sin(3*azimuth+p.phase+.52*dist+.22*warp));
        const branch=Math.abs(Math.sin(7*azimuth-p.phase+2.5*dist+.67*main));
        const profile=dist*(.76+.27*main+.13*branch);
        const height=p.top-(p.top+47)*profile;
        best=Math.max(best,height);
      }
      for(const {a,b,dx,dz,length2,grade} of ribs){
        const lx=x-a.x,lz=z-a.z,t=Math.max(0,Math.min(1,(lx*dx+lz*dz)/length2));
        const across=Math.hypot(lx-dx*t,lz-dz*t);
        const height=a.top+(b.top-a.top)*t-across*grade+Math.min(8,.34*across)*gully;
        best=Math.max(best,height);
      }
      const tectonic=2.7*Math.sin(.081*x+.044*z)+1.7*Math.sin(.036*z-.145*x)+
        1.0*Math.cos(.192*z+.109*x);
      return best+tectonic;
    }
    const floorAt=(j,k)=>positions[3*(j*segments+(k+segments)%segments)+1];
    for(let j=0;j<=bands;j++){
      const u=j/bands,r=far?232+297*u:j===0?3:64+204*(j-1)/(bands-1);
      for(let i=0;i<segments;i++){
        const angle=(i+.29*Math.sin(14.72*i+j*4.2))*tau/segments;
        const radius=r+((j>0&&j<bands)?1.25*Math.sin(5.29*i-j*2.4):0);
        const x=radius*Math.cos(angle),z=radius*Math.sin(angle);
        const raw=elevation(x,z);
        // Leave a deep valley underneath the inhabited ledges at the rim.
        const level=Math.max(0,Math.min(1,(radius-82)/35));
        const height=far?raw:-54+(raw+54)*level*level*(3-2*level);
        positions.push(50+x,height,50+z);
        if(j===0)continue;
        const a=(j-1)*segments+i,b=(j-1)*segments+(i+1)%segments,c=j*segments+i,d=j*segments+(i+1)%segments;
        if((i+j)%2)indices.push(a,b,c,b,d,c);
        else indices.push(a,b,d,a,d,c);
      }
    }
    for(let j=0;j<=bands;j++)for(let i=0;i<segments;i++){
      const y=floorAt(j,i),inner=Math.max(0,j-2),outer=Math.min(bands,j+2);
      const lip=(floorAt(inner,i)+floorAt(outer,i)+floorAt(j,i-2)+floorAt(j,i+2))*.25-y;
      hollows.push(Math.max(-1,Math.min(1,lip*.115)));
    }
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    geometry.setAttribute('shelter',new T.Float32BufferAttribute(hollows,1));
    geometry.setIndex(indices);geometry.computeVertexNormals();
    const material=new T.MeshBasicMaterial({name:far?'chasm-high-snow-fields':'chasm-exposed-schist'});
    material.customProgramCacheKey=()=>far?'chasm-high-alpine-range-1':'chasm-home-alpine-range-1';
    material.onBeforeCompile=shader=>{
      shader.uniforms.mineralRelief={value:relief};
      shader.uniforms.mountainSun={value:Mn.dir};
      shader.uniforms.rangeGust=weather.uChasmGust;
      shader.uniforms.rangeWhiteout=weather.uChasmWhiteout;
      shader.uniforms.rangeDrift=weather.uChasmDrift;
      shader.vertexShader='attribute float shelter; varying vec3 rangeP,rangeN; varying float rangeHollow;\n'+shader.vertexShader
        .replace('#include <begin_vertex>','#include <begin_vertex>\nrangeP=position;rangeN=normal;rangeHollow=shelter;');
      shader.fragmentShader=`${chasmTriplanarReliefShader}
        uniform vec3 mountainSun; uniform float rangeGust,rangeWhiteout; uniform vec2 rangeDrift;
        varying vec3 rangeP,rangeN; varying float rangeHollow;
      `+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
        vec3 n=normalize(rangeN);
        vec3 w=pow(abs(n),vec3(4.));w/=max(.001,w.x+w.y+w.z);
        vec4 mantle=strata(rangeP/47.5+vec3(.21,.55,.74),w);
        vec4 chips=strata(rangeP/8.4+vec3(.31,.06,.16),w);
        vec3 reliefN=normalize(n-(mantle.xyz*.98+chips.xyz*.52));
        float lamina=dot(rangeP,vec3(.035,.119,-.046))+1.4*mantle.w+chips.w*.14;
        float shelf=smoothstep(.53,.8,sin(6.283*lamina));
        float lee=dot(n.xz,vec2(.85,-.53))*.068;
        float deposit=n.y+lee+max(0.,rangeHollow)*.115+(.65*mantle.w+.35*chips.w-.5)*.53;
        deposit+=smoothstep(-20.,100.,rangeP.y)*.064+.03*shelf;
        float snow=smoothstep(.51,.695,deposit);
        vec3 lightDir=normalize(mountainSun);
        float rockLight=.39+.61*max(0.,dot(reliefN,lightDir));
        vec3 rock=mix(vec3(.054,.071,.081),vec3(.245,.232,.203),
          clamp(mantle.w*.92+chips.w*.33-.27,0.,1.));
        rock*=rockLight*(.84+.22*chips.w+.17*shelf);
        float snowLight=max(0.,dot(normalize(n-mantle.xyz*.36),lightDir));
        vec3 powder=mix(vec3(.29,.388,.48),vec3(.84,.88,.88),snowLight);
        powder*=(.92+.12*mantle.w+.037*chips.w);
        vec3 face=mix(rock,powder,snow)*(1.-max(rangeHollow,0.)*.19);
        float distanceHaze=smoothstep(95.,435.,length(cameraPosition-rangeP));
        float mist=${far?'.39+.24*distanceHaze':'.10+.33*distanceHaze'};
        vec2 driftUV=rangeP.xz/385.-rangeDrift*.09;
        float bank=texture2D(mineralRelief,driftUV).r;
        float fray=texture2D(mineralRelief,driftUV*3.1+rangeP.y*.001).r;
        float ceiling=19.+46.*bank+14.*fray+12.*rangeGust;
        float cloudBand=1.-smoothstep(4.,24.,abs(rangeP.y-ceiling));
        float broken=smoothstep(.34,.67,.72*bank+.28*fray);
        mist+=(1.-mist)*cloudBand*broken*(.39+.36*rangeGust);
        mist+=(1.-mist)*rangeGust*(.10+.20*distanceHaze);
        mist+=(1.-mist)*rangeWhiteout*(.41+.32*distanceHaze);
        diffuseColor.rgb*=mix(face,mix(vec3(.40,.50,.60),vec3(.64,.72,.79),rangeGust),mist);`);
    };
    const mesh=new T.Mesh(geometry,material);
    mesh.name=far?'chasm-far-snowline':'chasm-shale-ridges';return mesh;
  }
  root.add(range(highPeaks,true),range(foothills,false));
  root.userData.scenery={ranges:2,summits:foothills.length+highPeaks.length,materialProjection:'world-space triplanar',
    triangles:root.children.reduce((n,o)=>n+o.geometry.index.count/3,0)};
  return {stub:false,root,skyline:root,boat:null,crane:null,ship:null,gulls:null,update(){}};
}

export { chasmBackdrop, chasmConfigure, chasmGround, chasmLighting, chasmMountainRelief, chasmTriplanarReliefShader };
