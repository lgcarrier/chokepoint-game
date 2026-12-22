
// One seamless, linear-data tile supplies the newly exposed rock throughout
// the pass. R stores mineral value, GB signed relief slopes, A pale inclusions.
// A full-resolution tile spans 4.35 metres on a freshly broken rock face.
function createWhiteoutGranite(G) {
  const T=G.THREE, size=1024, mask=size-1;
  const bytes=new Uint8Array(size*size*4);
  const height=new Float32Array(size*size);
  function field(period,seed) {
    const lattice=new Float32Array(period*period),wrap=period-1;
    for(let i=0;i<lattice.length;i++){
      let h=Math.imul(i+seed,0x45d9f3b);
      h=Math.imul(h^(h>>>16),0x45d9f3b);
      lattice[i]=((h^(h>>>16))>>>0)/4294967296;
    }
    return (u,v)=>{
      const x=u*period,y=v*period,ix=Math.floor(x),iy=Math.floor(y);
      const fx=x-ix,fy=y-iy,tx=fx*fx*(3-2*fx),ty=fy*fy*(3-2*fy);
      const a=(iy&wrap)*period,b=((iy+1)&wrap)*period,c=ix&wrap,d=(ix+1)&wrap;
      return (lattice[a+c]*(1-tx)+lattice[a+d]*tx)*(1-ty)+(lattice[b+c]*(1-tx)+lattice[b+d]*tx)*ty;
    };
  }
  const warp=field(4,173),blocks=field(8,315),partings=field(16,97);
  const chips=field(64,77),crystals=field(256,23),salt=field(512,31);
  const clamp=n=>Math.max(0,Math.min(n,1)),tau=2*Math.PI;
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const u=x/size,v=y/size,i=y*size+x;
    const drift=warp(u,v)-.5, block=blocks(u+.14*drift,v-.09*drift);
    const split=partings(u,v),chip=chips(u,v),crystal=crystals(u,v),grain=salt(u,v);
    const fold=u+v*3+.39*drift+.075*(split-.5);
    const plane=Math.sin(tau*fold);
    const joint=Math.max(0,1-Math.abs(plane)*6.6)*clamp((block-.2)*2.5);
    const lamina=Math.max(0,1-Math.abs(Math.sin(tau*(fold*2+block*.20+.1)))*5);
    const quartz=clamp((crystal*.66+chip*.34-.59)*3.7)+.52*lamina*clamp((split-.35)*2);
    const mica=clamp((.44-crystal*.7-grain*.3)*3);
    const tone=clamp(.11+.28*block+.24*split+.17*chip+.10*grain+.21*quartz-.26*joint-.10*mica);
    bytes[i*4]=Math.round(tone*255);
    bytes[i*4+3]=Math.round(clamp(quartz)*255);
    height[i]=.23*block+.21*split+.11*chip+.038*crystal+.011*grain-.15*joint+.025*quartz;
  }
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const i=y*size+x;
    const dx=height[y*size+((x+1)&mask)]-height[y*size+((x-1)&mask)];
    const dy=height[((y+1)&mask)*size+x]-height[((y-1)&mask)*size+x];
    bytes[i*4+1]=Math.round(clamp(.5+dx*3.5)*255);
    bytes[i*4+2]=Math.round(clamp(.5+dy*3.5)*255);
  }
  const tile=new T.DataTexture(bytes,size,size,T.RGBAFormat);
  tile.name='whiteout-granite-mineral-and-relief';
  tile.wrapS=tile.wrapT=T.RepeatWrapping;tile.generateMipmaps=true;
  tile.minFilter=T.LinearMipmapLinearFilter;tile.magFilter=T.LinearFilter;
  tile.anisotropy=4;tile.needsUpdate=true;
  const rock=new T.MeshStandardMaterial({name:'whiteout-fractured-granite',side:T.DoubleSide,
    roughness:.86,vertexColors:true});
  rock.userData.graniteTile=tile;
  rock.customProgramCacheKey=()=>'whiteout-fractured-granite-1';
  rock.onBeforeCompile=s=>{
    s.uniforms.graniteTile={value:tile};
    s.vertexShader='varying vec3 rockPoint,rockNormal;\n'+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nrockPoint=position;rockNormal=normal;');
    s.fragmentShader=whiteoutGraniteShader+'\nvarying vec3 rockPoint,rockNormal;\n'+s.fragmentShader
      .replace('#include <map_fragment>',`
        vec3 grainNormal=normalize(rockNormal);
        vec3 rockWeight=pow(abs(grainNormal),vec3(5.));
        rockWeight/=dot(rockWeight,vec3(1.));
        GraniteSample rockSample=whiteoutGraniteAt(rockPoint,rockWeight);
        // Frost catches on the shoulders above slanting joints. The vertical
        // fracture planes retain exposed mineral even inside the snowline.
        float catchment=smoothstep(.27,.80,grainNormal.y);
        float drift=.17*sin(rockPoint.z*.84+rockPoint.x*.34)+.10*sin(rockPoint.y*1.63);
        float rime=smoothstep(.43,.83,catchment+drift+.18*rockSample.feldspar);
        diffuseColor.rgb=mix(rockSample.colour,vec3(.66,.73,.77),rime*.84);`)
      .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
        roughnessFactor=clamp(roughnessFactor+.065-.14*rockSample.feldspar,.58,.96);`)
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
        vec3 relief=rockSample.slope-grainNormal*dot(grainNormal,rockSample.slope);
        normal=normalize(normal-mat3(viewMatrix)*relief*faceDirection);`);
  };
  return rock;
}

const whiteoutGraniteShader=`
  uniform sampler2D graniteTile;
  struct GraniteSample {vec3 colour;vec3 slope;float feldspar;};
  GraniteSample whiteoutGraniteAt(vec3 p,vec3 w){
    // The two large-scale folds describe the same formation across different
    // props and both banks. Local quartz grains remain fixed in world space.
    float warp=.085*sin(p.x*.68+p.y*.37)+.11*sin(p.z*.47-p.y*.32);
    vec3 q=p*.23;q.y+=warp+q.x*.19-q.z*.125;
    vec4 x=texture2D(graniteTile,q.zy),y=texture2D(graniteTile,q.xz+vec2(.31,.22)),z=texture2D(graniteTile,q.xy+vec2(.15,.47));
    float grain=dot(w,vec3(x.r,y.r,z.r));
    float quartz=dot(w,vec3(x.a,y.a,z.a));
    float dip=dot(p,vec3(.19,.72,-.24))+warp*1.7;
    float bed=.5+.5*sin(dip+.69*sin(.43*dip+p.x*.15));
    float bedding=smoothstep(.24,.85,bed*.63+grain*.37);
    float vein=abs(sin(dip*1.86+.36*sin(p.z*.5)+.29*grain));
    float joint=(1.-smoothstep(.008,.10,vein))*smoothstep(.32,.62,grain);
    vec3 charcoal=vec3(.053,.058,.061),feldspar=vec3(.365,.337,.300);
    vec3 rock=mix(charcoal,feldspar,.61*smoothstep(.12,.83,grain)+.34*bedding);
    rock=mix(rock,vec3(.47,.47,.446),quartz*(.26+.22*bed));
    rock*=1.-.38*joint;
    vec3 g=w.x*vec3(0.,x.b-.5,x.g-.5)+w.y*vec3(y.g-.5,0.,y.b-.5)+w.z*vec3(z.g-.5,z.b-.5,0.);
    return GraniteSample(rock,g*1.34,quartz);
  }`;

export { createWhiteoutGranite, whiteoutGraniteShader };
