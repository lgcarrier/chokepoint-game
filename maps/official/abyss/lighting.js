// Two 20 cm light fields keep the pool of warm light beneath the moving
// sharks independent of the cool vault. RGBA stores bounce and contact.
// The second texture records the shape of the reflected lamps and floor Y.
export function illuminate(T,root,{slabs,ramps,boxes},fixtures){
  const n=512,side=n*n*4;
  const field=new Uint8ClampedArray(side*2),image=new Uint8ClampedArray(side*2);
  function stamp(layer,x,z,w,d,fn){
    for(let j=Math.max(0,Math.floor(5*(z-d)));j<Math.min(n,5*(z+d));j++)
      for(let i=Math.max(0,Math.floor(5*(x-w)));i<Math.min(n,5*(x+w));i++)
        fn(layer*side+4*(i+n*j),Math.abs((i+.5)/5-x),Math.abs((j+.5)/5-z));
  }
  function level(x,z,X,Z,base,layer){
    stamp(layer,(x+X)/2,(z+Z)/2,(X-x)/2+.24,(Z-z)/2+.24,k=>{
      const y=base((k/4%n+.5)/5,(Math.floor(k/4/n)%n+.5)/5);
      image[k+3]=(y+4)*32;
    });
  }
  for(const {min:[x,,z],max:[X,y,Z]} of slabs)level(x,z,X,Z,()=>y,+(y<-.5));
  // The east stair climbs above the public floor but stays in the
  // maintenance light field all the way to the restaurant threshold.
  for(const {x,X,z,Z,ya,yb,across,kind} of ramps)
    level(x,z,X,Z,(u,v)=>ya+(yb-ya)*Math.max(0,Math.min(1,across?(u-x)/(X-x):(v-z)/(Z-z))),+(kind==='service'));
  for(const {x,y,z,color,power,along,lower} of fixtures){
    const rgb=new T.Color(color).toArray(),r=y>4?6.15:4.7;
    stamp(+lower,x,z,r,r,(k,u,v)=>{
      const w=Math.max(0,1-(u*u+v*v)/(r*r))**2;
      const glow=Math.exp(-13*(Math.max(0,u-(along?.1:1.06))**2+Math.max(0,v-(along?1.06:.1))**2));
      for(let i=0;i<3;i++){
        field[k+i]+=w*power*154*rgb[i];
        image[k+i]+=glow*power*230*rgb[i];
      }
    });
  }
  for(const {min:[x,y,z],max:[X,Y,Z]} of boxes){
    if(Y-y<.16||y>3.1)continue;
    const w=(X-x)/2,d=(Z-z)/2;
    stamp(+(y<-.5),x+w,z+d,w+1.5,d+1.5,(k,u,v)=>{
      const edge=Math.hypot(Math.max(0,u-w),Math.max(0,v-d));
      field[k+3]=Math.max(field[k+3],Math.exp(-edge*3)*192);
    });
  }
  function texture(buffer){
    const map=new T.DataTexture(new Uint8Array(buffer.buffer),n,n*2);
    map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;
    map.generateMipmaps=true;map.needsUpdate=true;
    return {value:map};
  }
  const pool=texture(field),bulbs=texture(image);
  const materials=new Set();
  root.traverse(o=>{if(o.material?.isMeshStandardMaterial)materials.add(o.material);});
  for(const m of materials){
    const previous=m.onBeforeCompile.bind(m),key=m.customProgramCacheKey();
    const polished=['line42-floor','seafloor','wet','sapele','line42-deck'].includes(m.name);
    m.customProgramCacheKey=()=>key+'-abyss-'+polished+'-'+(m.name==='line42-deck');
    m.onBeforeCompile=(shader,renderer)=>{
      previous(shader,renderer);
      shader.uniforms.abyssPool=pool;
      shader.uniforms.abyssBulbs=bulbs;
      if(m.name==='line42-deck')shader.defines.ABYSS_GRATING=1;
      if(polished)shader.defines.ABYSS_REFLECT=1;
      shader.vertexShader='varying vec3 roomPoint;\n'+shader.vertexShader.replace('#include <project_vertex>',`
        #include <project_vertex>
        vec4 obj=vec4(transformed,1.);
        #ifdef USE_INSTANCING
          obj=instanceMatrix*obj;
        #endif
        roomPoint=(modelMatrix*obj).xyz;`);
      shader.fragmentShader='varying vec3 roomPoint; uniform sampler2D abyssPool, abyssBulbs;\n'+
        shader.fragmentShader.replace('#include <lights_fragment_end>',`
        #include <lights_fragment_end>
        {
        vec3 p=roomPoint;
        bool service=(p.x>=66. && p.z>=36.) || (p.x>56.5 && p.z>=71. && p.z<80.) ||
          (p.x>=53.7 && p.x<57.45 && p.z>=36. && p.z<46.) ||
          (p.x>=60.4 && p.z>=52. && p.z<=55.4) ||
          (p.z>=46. && p.z<71. && p.x>=45.65 && p.y<=.16);
        float layer=service?.5:0.;
        vec2 coord=p.xz/vec2(102.4,204.8)+vec2(0.,layer);
        vec4 bounce=texture2D(abyssPool,coord);
        float base=textureLod(abyssBulbs,coord,0.).a*7.96875-4.;
        float contact=bounce.a*(1.-smoothstep(.01,.65,abs(p.y-base)));
        vec3 normW=inverseTransformDirection(normal,viewMatrix);
        float wall=1.-abs(normW.y);
        vec3 fill=layer>.1?vec3(.047,.068,.092):vec3(.09,.137,.18);
        vec3 indirect=fill+bounce.rgb*(1.05+.21*wall);
        // Grazing light from the two submerged side rails. Keep the
        // water's colour out of the plant and trench underneath.
        if(!service && p.z>36. && p.z<62. && abs(p.x-49.)<3.1){
          float edge=smoothstep(1.64,2.97,abs(p.x-49.));
          indirect+=vec3(.022,.4,.49)*edge*(1.-smoothstep(1.16,1.68,p.y));
        }
        reflectedLight.indirectDiffuse+=diffuseColor.rgb*indirect;
        reflectedLight.indirectDiffuse*=(1.-contact)*(1.-.28*wall*(1.-smoothstep(.0,.54,abs(p.y-base))));
        reflectedLight.directDiffuse*=1.-.81*contact;
        reflectedLight.indirectSpecular*=.62;
        bool works=p.x>37.7 && p.x<60.3 && p.z<=22.3;
        if(works){
          float pit=smoothstep(-.25,3.,p.y);
          reflectedLight.indirectDiffuse*=mix(.23,.66,pit);
          reflectedLight.directDiffuse*=.38;
          reflectedLight.indirectSpecular*=.58;
        }else if(!service && (p.z>79.||p.z<36.)){
          reflectedLight.indirectDiffuse*=.76;
          reflectedLight.directDiffuse*=.66;
        }
        #ifdef ABYSS_GRATING
          // Antialias the narrow steel slots at a grazing angle.
          vec2 gr=p.xz*vec2(13.,6.);
          vec2 aa=max(fwidth(gr),vec2(.001));
          vec2 seam=smoothstep(vec2(.11)-aa,vec2(.11)+aa,abs(fract(gr)-.5));
          float slot=mix(seam.x*seam.y,.42,smoothstep(.15,.95,max(aa.x,aa.y)));
          reflectedLight.indirectDiffuse*=1.-slot*.78;
          reflectedLight.directDiffuse*=1.-slot*.78;
        #endif
        #ifdef ABYSS_REFLECT
          vec3 ray=reflect(normalize(p-cameraPosition),normW);
          float range=(service?(p.y< -2.?2.62:4.13):p.z>=80.?5.28:4.)/max(ray.y,.085);
          vec2 projected=coord+ray.xz*range/vec2(102.4,204.8);
          vec3 highlights=texture2D(abyssBulbs,projected,roughnessFactor*3.).rgb;
          float gloss=1.-smoothstep(.23,.77,roughnessFactor);
          float visibility=(1.-smoothstep(7.,22.,range))*smoothstep(.85,1.,normW.y);
          reflectedLight.indirectSpecular+=highlights*gloss*visibility*(1.-contact)*(.21+.48*pow(1.-clamp(ray.y,0.,1.),2.));
        #endif
        }`);
    };
  }
}
