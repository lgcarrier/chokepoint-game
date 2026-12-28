// Rough-sawn eastern white pine and worn, oiled floorboards. Both are baked
// along the grain, then transposed for the mesher's horizontal/vertical UVs.
// Height in metres, sRGB pigment, linear normals and occlusion/roughness/metal.
const fract=x=>x-Math.floor(x);
const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
const mix=(a,b,t)=>a+(b-a)*t;
function hash(x,y){
  let n=Math.imul(x+17,0x4c957f2d)^Math.imul(y+61,0x859c719d);
  n=Math.imul(n^(n>>>16),0x27d4eb2d);
  return ((n^(n>>>15))>>>0)/4294967296;
}

export function boards(T,vertical){
  const width=vertical?768:1024,height=vertical?1024:768;
  const run=vertical?5.6:4.6,span=vertical?2.64:2.16;
  const dx=vertical?span:run,dy=vertical?run:span;
  const size=width*height,color=new Uint8ClampedArray(4*size),relief=new Float32Array(size);
  const normal=new Uint8ClampedArray(4*size),surface=new Uint8ClampedArray(4*size);
  const data=Float32Array.from({length:65536},(_,i)=>hash(i&255,i>>8));
  const sample=(x,y)=>data[(x&255)+((y&255)<<8)];
  function noise(u,v,m,n){
    const a=fract(u)*m,b=fract(v)*n,x=a|0,y=b|0,X=(x+1)%m,Y=(y+1)%n,t=smooth(a-x);
    return mix(mix(sample(x,y),sample(X,y),t),mix(sample(x,Y),sample(X,Y),t),smooth(b-y));
  }
  for(let r=0;r<12;r++){
    const offset=vertical?0:sample(r,13),age=sample(r,12),knot=.16+.68*sample(r,19);
    for(let j=0;j<64;j++)for(let i=0;i<1024;i++){
      const t=(j+.5)/64,u=fract((i+.5)/1024+offset),v=(r+t)/12;
      const index=vertical?i*width+r*64+j:(r*64+j)*width+i,k=index*4;
      const dust=hash(i,j+r*64)-.5,broad=noise(u,v,8,16),wisp=noise(u,v,32,64);
      const a=(u-knot)*run,b=(t-.28-.44*sample(r,17))*span/12;
      const d=Math.sqrt(.31*a*a+b*b),bulge=smooth(1-d*7);
      const warped=v+.009*broad+.0016*wisp+b*.51*bulge;
      const ring=noise(u,warped,7,144),lines=noise(u,warped,18,251);
      const latewood=(.5+.5*Math.sin(6.283185*(warped*218+ring*.57+wisp*.13)))**4;
      const crack=smooth((.23-.78*lines-.22*ring)*7);
      const seam=Math.min(Math.min(t,1-t)*span/12,vertical?1:Math.min(u,1-u)*run);
      const bevel=smooth((seam+.0016*dust-.0008)/.007);
      const nail=vertical?false:Math.hypot((fract(u*4+.54)-.5)*run/4,(Math.abs(t-.5)-.308)*span/12)<.006;
      const heart=smooth(1-d*22),growth=heart*(Math.sin(d*570)*20-53);
      const wear=vertical?0:smooth(1-seam*57)*bevel;
      const tone=33*(age-.5)+31*(broad-.5)+25*(wisp-.5)+38*(lines-.5)+24*(ring-.5)
        +21*dust-17*latewood+growth-34*crack-73*(1-bevel)+18*wear;
      const silver=vertical?18*smooth((wisp*.25+age*.75-.25)*1.6):0;
      color[k]=nail?62:156+tone-silver*.67;
      color[k+1]=nail?53:109+tone*.87+silver*.37;
      color[k+2]=nail?43:72+tone*.68+silver;
      relief[index]=.0048*bevel+.0009*lines+.00057*ring-.00055*latewood+.00034*dust
        -.0012*crack-.0005*heart-(nail?.001:0)+.0017*t*(1-t);
      surface[k]=255*(.46+.54*bevel-.16*crack);
      surface[k+1]=255*((vertical?.63:.39)+.2*broad+.08*lines+.14*crack+.1*(1-bevel)-.14*wear);
      surface[k+2]=nail?181:0;
      color[k+3]=normal[k+3]=surface[k+3]=255;
    }
  }
  for(let i=0;i<size;i++){
    const row=i-i%width;
    const a=(relief[row+(i+width-1)%width]-relief[row+(i+1)%width])*width/(2*dx);
    const b=(relief[(i+size-width)%size]-relief[(i+width)%size])*height/(2*dy);
    const scale=127/Math.sqrt(1+a*a+b*b);
    normal[4*i]=128+scale*a;normal[4*i+1]=128+scale*b;normal[4*i+2]=128+scale;
  }
  function texture(bytes){
    const map=new T.DataTexture(new Uint8Array(bytes.buffer),width,height);
    if(bytes===color)map.colorSpace=T.SRGBColorSpace;
    map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(1/dx,1/dy);
    map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;
    map.generateMipmaps=true;map.anisotropy=8;map.needsUpdate=true;
    return map;
  }
  const orm=texture(surface);
  return new T.MeshStandardMaterial({map:texture(color),normalMap:texture(normal),aoMap:orm,
    roughnessMap:orm,metalnessMap:orm,metalness:1,roughness:1,vertexColors:true,side:T.DoubleSide});
}

// Permanent pools of lamplight and occlusion stay put when the four nearest
// dynamic lights change. RG covers the planks, BA covers the separate cellar.
export function indoorLight(T,layout,k,lamps){
  const width=1024,height=512,texels=10,data=new Uint8Array(width*height*4);
  function mark(x,z,X,Z,r,c,strength){
    // Overlap in plan, but pack each floor separately in the same texture.
    if(c>=2){z-=48;Z-=48;}
    const left=Math.max(0,Math.floor((x-r)*texels)),end=Math.min(width,(X+r)*texels);
    for(let j=Math.max(0,Math.floor((z-r)*texels));j<Math.min(height,(Z+r)*texels);j++)
      for(let i=left;i<end;i++){
        const u=(i+.5)/texels,v=(j+.5)/texels,dx=Math.max(0,x-u,u-X),dz=Math.max(0,z-v,v-Z);
        const t=Math.max(0,1-(dx*dx+dz*dz)/(r*r)),q=4*(j*width+i)+c;
        data[q]=Math.max(data[q],strength*t*t*t);
      }
  }
  for(const {min:[x,y,z],max:[X,,Z]} of [...layout.walls,...layout.posts]){
    const channel=y<0?2:0;
    mark(x,z,X,Z,1.55,channel,94);
    mark(x,z,X,Z,.45,channel,203);
  }
  for(const [x,y,z] of layout.lamps)mark(x,z,x,z,y*1.16,1,235);
  for(const {x,y,z} of lamps)if(y<0)mark(x,z,x,z,3.67,3,228);
  const field=new T.DataTexture(data,width,height);
  field.magFilter=field.minFilter=T.LinearFilter;field.needsUpdate=true;
  for(const [m,below] of [[k.deck,false],[k.cobble,true]]){
    m.customProgramCacheKey=()=>below?'sugar-vault-floor':'sugar-boards';
    m.onBeforeCompile=shader=>{
      shader.uniforms.sugarLight={value:field};
      shader.vertexShader='varying vec2 sugarFloor;\n'+shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\nsugarFloor=position.xz;');
      shader.fragmentShader='uniform sampler2D sugarLight; varying vec2 sugarFloor;\n'+shader.fragmentShader
        .replace('#include <map_fragment>',`#include <map_fragment>
          vec2 bounce=texture2D(sugarLight,(sugarFloor-vec2(0.,${below?'48.':'0.'}))/vec2(102.4,51.2)).${below?'ba':'rg'};
          float streak=texture2D(map,vMapUv*.283+vec2(.71,.32)).r;
          float wetEdge=smoothstep(.14,.86,bounce.x+.37*streak);
          diffuseColor.rgb*=(.81+.6*streak)*(1.-bounce.x*.84);`)
        .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
          roughnessFactor=clamp(roughnessFactor-${below?'.23*wetEdge+.11*streak':'.09*streak'},.26,1.);`)
        .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
          totalEmissiveRadiance+=diffuseColor.rgb*vec3(.68,.324,.097)*bounce.y;`);
    };
  }
  k.siding.customProgramCacheKey=()=>'sugar-weatherboard';
  k.siding.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 sidingPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nsidingPoint=position;');
    shader.fragmentShader='varying vec3 sidingPoint;\n'+shader.fragmentShader
      .replace('#include <map_fragment>',`#include <map_fragment>
        float aged=texture2D(map,vMapUv*vec2(1.79,.19)+.17).r;
        float drip=1.-smoothstep(.3,.56+aged*.72,sidingPoint.y);
        float eave=smoothstep(3.74,5.32,sidingPoint.y+.38*aged);
        diffuseColor.rgb*=(.87+.46*aged)*(1.-vec3(.48,.34,.22)*drip-.34*eave);`);
  };
}
