import { matchMaterial } from '../../shared/industrial-materials.js';
import { nightshiftSurfaces } from '../nightshift/nightshift-surfaces.js';

// One 2.4 m repeat. The height field is in millimetres. Recess the grout,
// round each enamel arris and let the polish stop at the brass straps.
export function ceramic(T,floor) {
  const n=1024,mask=n-1;
  let seed=42;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const colors=new Uint8ClampedArray(4*n*n),normals=new Uint8ClampedArray(4*n*n);
  const orm=new Uint8ClampedArray(4*n*n),height=new Float32Array(n*n);
  const kiln=Float32Array.from({length:256},()=>random()-.5);
  const cells=Float32Array.from({length:65536},()=>random()-.5);
  const mix=(a,b,t)=>a+(b-a)*t;
  const smooth=t=>t<0?0:t>1?1:t*t*(3-2*t);
  function field(x,y,step){
    const u=x/step,v=y/step,i=u|0,j=v|0,m=n/step-1;
    const a=i+256*j,b=((i+1)&m)+256*j,c=i+256*((j+1)&m),d=((i+1)&m)+256*((j+1)&m);
    return mix(mix(cells[a],cells[b],smooth(u-i)),mix(cells[c],cells[d],smooth(u-i)),smooth(v-j));
  }
  const edge=(p,width)=>Math.abs((p+width/2)%width-width/2);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const k=4*(y*n+x),v=y+.5,u=x+.5+(!floor&&(y&64)?64:0);
    const a=floor?256:128,b=floor?256:64;
    const batch=kiln[(u/a|0)+(y/b|0)*16];
    const grain=random()-.5,cloud=.62*field(x,y,128)+.38*field(x,y,32),salt=field(x,y,4);
    const distance=Math.min(edge(u,a),edge(v,b))+.45*grain+.54*salt;
    const joint=1-smooth((distance-.45)/1.65);
    const bevel=smooth((distance-1)/(floor?2:5));
    // Brass keyline around a dark lozenge at the four-slab junction.
    const diagonal=edge(u,512)+edge(v,512);
    const key=floor&&diagonal<49,brass=key&&diagonal>42;
    const fleck=floor?smooth((Math.abs(salt+.12*grain)-.265)*13)*Math.sign(salt):0;
    const pigment=brass?[201,158,93]:key?[58,87,100]:floor?[168,161,149]:[213,219,214];
    const glaze=key?1:1-joint;
    const tone=1+batch*.106+cloud*.096+(floor?.094:.045)*grain+fleck*.195+salt*.038;
    for(let c=0;c<3;c++)colors[k+c]=mix(92+grain*26,pigment[c]*tone,glaze);
    height[k/4]=(key?1:bevel)*(floor?.92:1.67)+.15*cloud+.049*grain+.07*salt+.023*fleck;
    orm[k]=255-86*(1-glaze);
    orm[k+1]=brass?76:(floor?95:72)+batch*24+grain*12+cloud*64+salt*19+106*(1-glaze);
    orm[k+2]=brass?185:0;
    colors[k+3]=normals[k+3]=orm[k+3]=255;
  }
  const slope=.0005*n/2.4;
  for(let i=0;i<height.length;i++){
    const row=i&~mask,dx=slope*(height[row+((i-1)&mask)]-height[row+((i+1)&mask)]);
    const dy=slope*(height[(i-n)&(n*n-1)]-height[(i+n)&(n*n-1)]);
    const len=127/Math.sqrt(1+dx*dx+dy*dy);
    normals[4*i]=128+len*dx;normals[4*i+1]=128+len*dy;normals[4*i+2]=128+len;
  }
  function texture(data,channel) {
    const tex=new T.DataTexture(new Uint8Array(data.buffer),n,n);
    tex.name='line42-'+(floor?'terrazzo-':'enamel-')+channel;
    if(data===colors)tex.colorSpace=T.SRGBColorSpace;
    tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(1/2.4,1/2.4);
    tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;
    tex.anisotropy=8;tex.generateMipmaps=true;tex.needsUpdate=true;
    return tex;
  }
  const packed=texture(orm,'orm');
  return new T.MeshStandardMaterial({map:texture(colors,'color'),normalMap:texture(normals,'normal'),
    roughnessMap:packed,aoMap:packed,metalnessMap:floor?packed:null,metalness:floor?1:0,vertexColors:true});
}

export function finishes(G) {
  const T=G.THREE,ns=nightshiftSurfaces(T);
  const paint=(color,roughness=.48,metalness=.13)=>new T.MeshStandardMaterial({color,roughness,metalness,vertexColors:true});
  const glow=(color,power)=>new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:power,vertexColors:true});
  const kit={
    asphalt:matchMaterial(G,'asphalt',false),brick:matchMaterial(G,'brick',false),
    concrete:matchMaterial(G,'concrete',false),wood:matchMaterial(G,'wood_pallet',true),
    steel:matchMaterial(G,'steel_galv',true),tile:ceramic(T,false),floor:ceramic(T,true),
    ceiling:ns.ceiling,deck:ns.deck,tread:ns.marble,trim:paint(0x343f49,.41),silver:paint(0x909ea8,.38,.49),
    dark:paint(0x253343),black:paint(0x111921),white:paint(0xc8d3d6),blue:paint(0x17558b),
    teal:paint(0x118c8c),yellow:paint(0xffbe20),red:paint(0xb73227),rubber:paint(0x17191b,.82,0),
    glass:new T.MeshStandardMaterial({color:0x91c8d9,metalness:.24,roughness:.14,
      opacity:.26,transparent:true,depthWrite:false,vertexColors:true}),
    light:glow(0xe5f4ff,1.7),amber:glow(0xffba62,2.4),cyan:glow(0x55edea,1.8),
  };
  kit.dado=kit.tile.clone();
  kit.dado.color.setHex(0x397790);
  kit.batten=ns.wood;
  kit.batten.color.setHex(0xc89e79);
  kit.wood.color.setHex(0xf8ce9b);
  kit.steel.color.multiplyScalar(.56);
  kit.steel.metalness=.43;
  kit.tile.color.setHex(0xe7e7df);
  kit.tread.color.setHex(0xc9cbd0);
  kit.ceiling.color.setHex(0x92a3ad);
  kit.floor.color.setHex(0xdddedf);
  for(const [name,m] of Object.entries(kit))m.name='line42-'+name;
  return kit;
}

// Fixture energy and dark contact falloff on a 20 cm grid. The station's
// two main levels have disjoint footprints. The bridge and cars get their
// own local lights, and only the bottom storey receives the floor contact.
export function bakeStationLight(T,root,fixtures,{boxes,slabs,ramps}) {
  const n=512,pixels=new Uint8ClampedArray(n*n*4),emitters=new Uint8ClampedArray(n*n*4);
  function stamp(x,z,w,d,fn) {
    for(let j=Math.max(0,Math.floor((z-d)*5));j<Math.min(n,(z+d)*5);j++)
      for(let i=Math.max(0,Math.floor((x-w)*5));i<Math.min(n,(x+w)*5);i++)
        fn(4*(n*j+i),Math.abs((i+.5)/5-x),Math.abs((j+.5)/5-z));
  }
  // Record the actual supporting elevation in the unused alpha channel
  // of the emitter sheet. Extend each footprint through the wall return.
  // A horizontal band at -4 m would leave a floating shadow over Mid.
  for(const {id,min:[x,bottom,z],max:[X,y,Z]} of slabs){
    if(id==='overpass-deck')continue;
    // The quay has cut-outs under each car. Use the base of the chassis.
    const ground=id.startsWith('train-')?bottom:y;
    stamp((x+X)/2,(z+Z)/2,(X-x)/2+.34,(Z-z)/2+.34,k=>{emitters[k+3]=-30*ground;});
  }
  for(const {id,x,X,z,Z,ya,yb} of ramps){
    // Use a narrow return on the east stair, whose back is exposed to
    // the flat platform. Nothing should climb the outside of that wall.
    const pad=id==='east'?.075:.22;
    stamp((x+X)/2,(z+Z)/2,(X-x)/2+pad,(Z-z)/2,k=>{
      const along=(Math.floor(k/(4*n))+.5)/5;
      emitters[k+3]=-30*(ya+(yb-ya)*Math.min(1,Math.max(0,(along-z)/(Z-z))));
    });
  }
  for(const {x,y,z,color,power,long} of fixtures){
    const rgb=new T.Color(color).toArray(),r=y>0?5.4:4.55;
    stamp(x,z,r,r,(k,u,v)=>{
      const intensity=Math.max(0,1-(u*u+v*v)/(r*r))**2;
      for(let i=0;i<3;i++)pixels[k+i]+=intensity*power*(y>0?162:147)*rgb[i];
    });
    // A second field records only visible strips and street lamps. Project
    // their soft, mip-filtered shapes into the polish without a mirror pass.
    if(long===undefined && y<4)continue;
    const w=y>4?.32:long?.2:1.21,d=y>4?.51:long?1.21:.2;
    stamp(x,z,w+.8,d+.8,(k,u,v)=>{
      const dx=Math.max(0,u-w),dz=Math.max(0,v-d);
      const glow=Math.exp(-10*(dx*dx+dz*dz))*power;
      for(let i=0;i<3;i++)emitters[k+i]+=rgb[i]*glow*220;
    });
  }
  for(const {min:[x,y,z],max:[X,Y,Z]} of boxes){
    if(![0,-4,-8.5].includes(y)||Y-y<.2)continue;
    const w=(X-x)/2,d=(Z-z)/2;
    stamp(x+w,z+d,w+1,d+1,(k,u,v)=>{
      const edge=Math.hypot(Math.max(0,u-w),Math.max(0,v-d));
      pixels[k+3]=Math.max(pixels[k+3],Math.exp(-edge*2.85)*214);
    });
  }
  const field=new T.DataTexture(new Uint8Array(pixels.buffer),n,n);
  field.magFilter=field.minFilter=T.LinearFilter;field.needsUpdate=true;
  const lights=new T.DataTexture(new Uint8Array(emitters.buffer),n,n);
  lights.magFilter=T.LinearFilter;lights.minFilter=T.LinearMipmapLinearFilter;
  lights.generateMipmaps=true;lights.needsUpdate=true;
  const materials=new Set();
  root.traverse(o=>{if(o.material?.isMeshStandardMaterial)materials.add(o.material);});
  for(const m of materials){
    const previous=m.onBeforeCompile.bind(m),key=m.customProgramCacheKey();
    const polished=m.name==='line42-floor'||m.name==='line42-asphalt';
    m.customProgramCacheKey=()=>key+'-line42-light-'+polished;
    m.onBeforeCompile=(shader,renderer)=>{
      previous(shader,renderer);
      shader.uniforms.metroField={value:field};
      shader.uniforms.metroLights={value:lights};
      if(polished)shader.defines.METRO_POLISH=1;
      shader.vertexShader='varying vec3 metroWorld;\n'+shader.vertexShader.replace('#include <project_vertex>',`
        #include <project_vertex>
        vec4 localMetro=vec4(transformed,1.);
        #ifdef USE_INSTANCING
          localMetro=instanceMatrix*localMetro;
        #endif
        metroWorld=(modelMatrix*localMetro).xyz;`);
      shader.fragmentShader='varying vec3 metroWorld; uniform sampler2D metroField,metroLights;\n'+
        shader.fragmentShader.replace('#include <lights_fragment_end>',`
        #include <lights_fragment_end>
        vec4 pool=texture2D(metroField,metroWorld.xz/102.4);
        float inside=1.-smoothstep(-.5,.05,metroWorld.y);
        float base=-8.5*textureLod(metroLights,metroWorld.xz/102.4,0.).a;
        float contact=pool.a*(1.-smoothstep(.025,.64,abs(metroWorld.y-base)));
        vec3 N=inverseTransformDirection(normal,viewMatrix);
        float wall=1.-abs(N.y);
        vec3 bounce=vec3(.102,.128,.17)+pool.rgb*(.93+.32*wall);
        reflectedLight.indirectDiffuse+=diffuseColor.rgb*mix(pool.rgb*.68,bounce,inside);
        float cavity=1.-.26*wall*(1.-smoothstep(0.,.56,abs(metroWorld.y-base)));
        reflectedLight.indirectDiffuse*=(1.-contact)*cavity;
        reflectedLight.indirectSpecular*=1.-.57*inside;
        reflectedLight.directDiffuse*=1.-.72*contact;
        #ifdef METRO_POLISH
          vec3 ray=reflect(normalize(metroWorld-cameraPosition),N);
          float ceiling=inside<.5?4.87:(base>-5.?-.68:(metroWorld.z<78. && metroWorld.x>56.?-2.6:-5.37));
          float distanceToLight=(ceiling-metroWorld.y)/max(ray.y,.08);
          vec2 lamp=(metroWorld.xz+ray.xz*distanceToLight)/102.4;
          vec3 gleam=texture2D(metroLights,lamp,roughnessFactor*2.).rgb;
          float gloss=1.-smoothstep(.24,.59,roughnessFactor);
          float falloff=(1.-smoothstep(8.,23.,distanceToLight))*smoothstep(.85,1.,N.y);
          float grazing=1.-clamp(ray.y,0.,1.);
          reflectedLight.indirectSpecular+=gleam*gloss*falloff*(1.-contact)*(.118+.25*grazing*grazing);
        #endif
        `);
    };
  }
}
