import { createMasonryFinish } from '../../shared/masonry-finishes.js';

// These finishes belong to the monastery. Whiteout uses the original, shared kit.
// All coordinates are metres except the UVs on painted borders and prayer flags.
function chasmMonasteryFinishes(T) {
  const start=performance.now();
  let bytes=0;
  const sat=x=>Math.max(0,Math.min(1,x));
  const blend=(a,b,t)=>a+(b-a)*t;
  function noise(x,y,n) {
    const i=Math.floor(x*=n),j=Math.floor(y*=n);
    const hash=(a,b)=>{
      let h=Math.imul((a+n)%n+85,374761393)^Math.imul((b+n)%n+172,668265263);
      h=Math.imul(h^(h>>>13),1274126177);
      return ((h^(h>>>16))>>>0)/4294967296;
    };
    const u=x-i,v=y-j,t=u*u*(3-2*u);
    return blend(blend(hash(i,j),hash(i+1,j),t),blend(hash(i,j+1),hash(i+1,j+1),t),v*v*(3-2*v));
  }
  // One height field drives both derivatives. The packed map is AO, roughness,
  // metalness, with continuous wrapping on the last texel of each course.
  function bake(name,size,period,pigment,recipe) {
    const albedo=new Uint8ClampedArray(size*size*4),orm=new Uint8ClampedArray(albedo.length);
    const normal=new Uint8ClampedArray(albedo.length),heights=new Float32Array(size*size);
    for(let j=0;j<size;j++)for(let i=0;i<size;i++){
      const u=i/size,v=j/size,k=j*size+i;
      const a=noise(u,v,5),b=noise(u,v,19),c=noise(u,v,57),grain=noise(u,v,size);
      const [tone,h,rough,metal=0,ao=1,color=pigment]=recipe(u,v,a,b,c,grain);
      heights[k]=h;
      for(let l=0;l<3;l++)albedo[k*4+l]=color[l]*tone;
      orm[4*k]=255*ao;orm[4*k+1]=255*rough;orm[4*k+2]=255*metal;
      normal[4*k+3]=albedo[4*k+3]=orm[4*k+3]=255;
    }
    const sample=(i,j)=>heights[((j+size)%size)*size+(i+size)%size];
    for(let j=0;j<size;j++)for(let i=0;i<size;i++){
      const k=4*(j*size+i),s=size/(2*period);
      const x=(sample(i-1,j)-sample(i+1,j))*s,y=(sample(i,j-1)-sample(i,j+1))*s;
      const r=127.5/Math.hypot(x,y,1);
      normal[k]=127.5+x*r;normal[k+1]=127.5+y*r;normal[k+2]=127.5+r;
    }
    const texture=(pixels,channel)=>{
      const t=new T.DataTexture(new Uint8Array(pixels.buffer),size,size,T.RGBAFormat);
      if(channel==='colour')t.colorSpace=T.SRGBColorSpace;
      t.name='chasm-'+name+'-'+channel;
      t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.setScalar(1/period);
      t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;
      t.generateMipmaps=true;t.anisotropy=8;t.needsUpdate=true;
      bytes+=pixels.byteLength;
      return t;
    };
    const packed=texture(orm,'orm');
    return new T.MeshStandardMaterial({name:'chasm-'+name,vertexColors:true,side:T.DoubleSide,
      map:texture(albedo,'colour'),normalMap:texture(normal,'normal'),roughnessMap:packed,
      aoMap:packed,metalnessMap:packed,metalness:1,roughness:1});
  }
  const snow=bake('wind-crust',512,3.8,[218,232,243],(u,v,a,b,c,g)=>{
    const curl=6.283185*(v*12+u*4+a*2.8+b*.45);
    const wave=Math.pow(.5+.5*Math.sin(curl),4),frost=wave*(.27+.73*a);
    return [.88+.106*a+.054*b+.036*c+.055*g+.071*frost,
      a*.027+b*.007+c*.003+g*.0016+frost*.006,.79+.17*b-.11*frost];
  });
  const jade=bake('serpentine',512,2.6,[66,124,102],(u,v,a,b,c,g)=>{
    const w=Math.sin(6.283185*(v*4-u*2+.72*a+.22*b+.08*c+.02*g));
    const vein=Math.pow(Math.abs(w),24)*(.31+.69*b);
    return [.63+.35*a+.18*b+.14*c+.09*g+vein*.21,
      .002*b+.00055*g+.0008*vein,.43+.17*c+.1*vein,.09];
  });
  const bronze=bake('cast-bronze',256,1.32,[184,117,52],(u,v,a,b,c,g)=>{
    const patina=sat((.46*a+.34*b+.14*c+.06*g-.65)*3.6),pit=sat((.3-c*.55-g*.45)*8);
    return [.76+.21*b+.1*c+.12*g-pit*.33,.002*a+.001*c+.00063*g-.002*pit,
      .33+.19*b+.21*patina,.70-.48*patina,1-pit*.38,
      [184-90*patina,117+15*patina,52+58*patina]];
  });
  const gold=bake('gilt',128,.64,[252,181,76],(u,v,a,b,c,g)=>
    [.84+.085*a+.09*b+.08*g,.00077*b+.00042*g,.25+.17*b,.64]);
  // Painted lotus rosettes on a blue-green field with two gilt pinstripes.
  const border=bake('lotus',256,1,[25,83,88],(u,v,a,b,c,g)=>{
    const x=u-.5,y=v-.5,r=Math.hypot(x,y),theta=Math.atan2(y,x);
    const petals=r-.253-.098*Math.cos(8*theta);
    const band=Math.abs(y),line=band>.418||Math.abs(petals)<.020||r<.085||Math.abs(r-.12)<.014;
    const wear=sat((.36-b*.5-c*.3-g*.2)*8);
    const gilt=line&&wear<.8,red=petals<0||band>.365;
    return [.74+.26*a+.13*c+.12*g-.33*wear,.002*g+(gilt?.008:red?.004:0),
      gilt?.41:.72,gilt?.48:0,1-wear*.17,gilt?[244,182,83]:red?[164,49,30]:[20,82,88]];
  });
  const cedar=createMasonryFinish(T,'wood',true);
  const red=cedar.clone();
  red.name='chasm-cinnabar';red.color.setHex(0xfc7362);
  const paint=red.clone();paint.name='chasm-ink';paint.color.setHex(0x52484b);
  const lime=createMasonryFinish(T,'lime',true).clone();
  lime.name='chasm-limewash';lime.color.setRGB(1.18,1.30,1.49);
  const ashlar=createMasonryFinish(T,'ashlar',true).clone();
  ashlar.name='chasm-cut-granite';ashlar.color.setRGB(.78,.99,1.35);
  // A single joint pattern, with mineral and mortar relief at exactly the
  // same scale as the pigment. No second grid drawn over the stone.
  const stone=ashlar.clone();
  stone.name='chasm-schist-masonry';stone.color.setRGB(.46,.74,1.15);
  const plinth=stone.clone();
  plinth.name='chasm-frosted-footing';plinth.color.setRGB(.36,.57,.81);
  plinth.customProgramCacheKey=()=> 'chasm-salt-line';
  plinth.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
      vec2 p=vMapUv*3.52;
      float flake=texture2D(map,vMapUv*5.7).r;
      float h=p.y+.025*sin(p.x*12.)+.05*sin(p.x*3.)+.11*(flake-.5);
      float tide=1.-smoothstep(.025,.135,h);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.39,.48,.54),tide*.65)*(.61+.39*smoothstep(.0,.29,h));`);
  };
  const rope=bake('hemp',128,.36,[134,102,71],(u,v,a,b,c,g)=>{
    const twist=Math.sin(6.283185*(u*9+v*10+.08*b));
    return [.86+twist*.18+.19*g,.0017*twist+.0009*g,.86];
  });
  const window=new T.MeshStandardMaterial({name:'chasm-amber-paper',color:0xc2834b,vertexColors:true,
    emissive:0xffa34c,emissiveIntensity:.73,roughness:.69});
  return {window,plinth,rope,cedar,snow,jade,bronze,gold,border,red,paint,lime,ashlar,stone,
    bake:{ms:performance.now()-start,customBaseBytes:bytes}};
}

// Grounding for static objects only. Three independent masks prevent an object
// on the bridge from darkening the ice seven metres below. Alpha holds frost.
function chasmContactMap(T,layout,kit){
  const n=1024,scale=n/100,map=new Uint8Array(n*n*4);
  function stamp(x,z,w,d,channel,reach,amount,round=false){
    const radius=round?Math.max(w,d)*.5:0;
    const x0=Math.floor((x-w*.5-reach)*scale),x1=(x+w*.5+reach)*scale;
    const z0=Math.floor((z-d*.5-reach)*scale),z1=(z+d*.5+reach)*scale;
    for(let j=Math.max(0,z0);j<Math.min(n,z1);j++)for(let i=Math.max(0,x0);i<Math.min(n,x1);i++){
      const dx=Math.abs((i+.5)/scale-x),dz=Math.abs((j+.5)/scale-z);
      const edge=round?Math.hypot(dx*2*radius/w,dz*2*radius/d)-radius:
        Math.hypot(Math.max(0,dx-w*.5),Math.max(0,dz-d*.5));
      const t=Math.max(0,1-Math.max(0,edge)/reach),k=(j*n+i)*4+channel;
      map[k]=Math.max(map[k],Math.round(255*amount*t*t*(3-2*t)));
    }
  }
  for(const {kind,position:[x,y,z],size:[w,,d]} of layout.landmarks){
    if(kind==='bell'){
      stamp(x,z,1.68,1.68,0,1.44,.53,true);
      continue;
    }
    const stone=kind==='boulder',channel=y<-4?1:y>=3?2:0;
    stamp(x,z,w*.96,d*.96,channel,.54,.61,stone);
    if(channel===1)stamp(x,z,w,d,3,.92,.79,stone);
  }
  for(const {min:[x,y,z],max:[xx,yy,zz],material,id,render} of layout.boxes){
    if(!render||material!=='stoneWall'||yy<1.7||y>1.6||id.includes('roof'))continue;
    stamp((x+xx)/2,(z+zz)/2,xx-x,zz-z,0,.52,.41);
  }
  const texture=new T.DataTexture(map,n,n,T.RGBAFormat);
  texture.magFilter=texture.minFilter=T.LinearFilter;texture.needsUpdate=true;
  texture.name='chasm-static-contacts';
  for(const [key,channel] of [['paving','r'],['snowStone','r'],['ice','g'],['bridgeWood','b']]){
    const mat=kit[key],previous=mat.onBeforeCompile;
    mat.customProgramCacheKey=()=> 'chasm-contacts-'+key;
    mat.onBeforeCompile=shader=>{
      previous(shader);
      shader.uniforms.contacts={value:texture};
      shader.vertexShader='varying vec3 contactP;\n'+shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\ncontactP=vec3(position.x,normal.y,position.z);');
      shader.fragmentShader='uniform sampler2D contacts;varying vec3 contactP;\n'+shader.fragmentShader.replace(
        '#include <color_fragment>',`#include <color_fragment>
          if(contactP.y>.7){
            vec4 imprint=texture2D(contacts,contactP.xz*.01);
            ${key==='ice'?`
              float flakes=texture2D(map,contactP.xz*.74).r;
              float rime=smoothstep(.08,.82,imprint.a+(flakes-.29)*.53);
              diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.68,.79,.84),rime*.89);`:''}
            diffuseColor.rgb*=1.-imprint.${channel};
          }`);
    };
  }
}

export { chasmContactMap, chasmMonasteryFinishes };
