// Baked contact and lantern falloff. Store the signed distance to the
// nearest support at three elevations so a lantern below the market never
// lights the roof above. No screen-space passes or per-stall lights.
export function finish(T,l,k,night){
  const n=1024,pixels=new Uint8Array(n*n*12);
  function stamp(x,y,z,rx,rz,radius,light=false,round=false){
    const level=y-(light?2.62:0);
    const layer=level<-.6?0:level<3.94?1:2;
    const clamp=t=>Math.max(0,Math.min(n,Math.floor(10*t)));
    const X=clamp(x+rx+radius),Z=clamp(z+rz+radius);
    for(let i=clamp(x-rx-radius);i<X;i++)for(let j=clamp(z-rz-radius);j<Z;j++){
      const u=Math.abs((i+.5)/10-x),v=Math.abs((j+.5)/10-z);
      const d=round?Math.max(0,Math.hypot(u,v)-rx):Math.hypot(Math.max(0,u-rx),Math.max(0,v-rz));
      if(d>=radius)continue;
      const p=((layer*n+j)*n+i)*4+(light?2:0),gain=Math.round(255*(1-d/radius)**2);
      if(pixels[p]<gain){
        pixels[p]=gain;
        pixels[p+1]=Math.round((y+4)*12);
      }
    }
  }
  for(const {bottom:b,stepped} of l.walls){
    if(stepped)continue;
    const [x,y,z]=b[0],[X,,Z]=b[2];
    stamp((x+X)/2,y,(z+Z)/2,Math.abs(X-x)/2,Math.abs(Z-z)/2,1.14);
  }
  for(const {x,y,z,w,d,kind,dir} of l.props){
    if(kind==='line'||kind==='planks')continue;
    const turned=dir==='E'||dir==='W';
    stamp(x,y,z,(turned?d:w)/2,(turned?w:d)/2,.73,false,kind==='vat'||kind==='fountain');
  }
  for(const [x,y,z] of l.lamps)stamp(x,y,z,0,0,6.5,true);
  const map=new T.DataTexture(pixels,n,n*3);
  map.magFilter=map.minFilter=T.LinearFilter;map.needsUpdate=true;
  for(const [finish,keys] of Object.entries({
    wood:['wood'],stone:['limestone','darkStone','marble','mosaic','tile'],deck:['cobble','flagstone'],
    cement:['plaster','adobe','brick','clay']
  }))for(const key of keys){
    const m=k[key],cacheKey=m.customProgramCacheKey(),prior=m.onBeforeCompile.bind(m);
    m.userData.cpFinish=finish;
    m.customProgramCacheKey=()=>cacheKey+'-medina';
    m.onBeforeCompile=(shader,renderer)=>{
      prior(shader,renderer);
      shader.uniforms.mdWash={value:map};shader.uniforms.mdNight={value:night};
      const varying='varying vec3 mdWorld;\n';
      shader.vertexShader=varying+shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\nmdWorld=position;');
      shader.fragmentShader=varying+'uniform sampler2D mdWash; uniform float mdNight;\n'+shader.fragmentShader
        .replace('#include <map_fragment>',`#include <map_fragment>
          vec3 wp=mdWorld;
          vec2 coord=clamp(wp.xz/102.4,vec2(.001),vec2(.999))*vec2(1.,1./3.);
          vec4 low=texture2D(mdWash,coord);
          vec4 mid=texture2D(mdWash,coord+vec2(0.,1./3.));
          vec4 high=texture2D(mdWash,coord+vec2(0.,2./3.));
          float chip=texture2D(map,wp.xy*.137+wp.z*.23).r;
          vec3 distanceY=abs(vec3(low.g,mid.g,high.g)*21.25-4.-wp.y);
          vec3 footing=vec3(low.r,mid.r,high.r)*(1.-smoothstep(vec3(.025),vec3(.51+.64*chip),distanceY));
          float contact=max(footing.r,max(footing.g,footing.b));
          float wear=sin(wp.x*.53+wp.z*.75)+sin(wp.x*.75-wp.z*.37+2.*chip);
          diffuseColor.rgb*=(1.+.059*wear)*(1.-contact*vec3(.63,.61,.53));
          float vault=1.-smoothstep(.06,1.45,wp.y);
          vec4 spill=mix(mix(mid,high,smoothstep(4.48,5.49,wp.y)),low,vault);
          float distY=spill.a*21.25-4.-wp.y;
          float glow=spill.b/(1.+distY*distY*.245);
          vec2 span=abs(wp.xz-vec2(48.,42.))-vec2(11.6,1.6);
          float bridge=(1.-smoothstep(-.2,1.2,max(span.x,span.y)))*smoothstep(1.2,1.49,wp.y)*(1.-smoothstep(3.9,4.51,wp.y));
          diffuseColor.rgb*=mix(vec3(1.),vec3(.59,.72,.81),max(vault,.62*bridge)*(1.-smoothstep(.02,.35,glow)));
          totalEmissiveRadiance+=vec3(1.,.465,.142)*glow*(.102+.37*vault+.57*mdNight);
        `);
    };
  }
}
