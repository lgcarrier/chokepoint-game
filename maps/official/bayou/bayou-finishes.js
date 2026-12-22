import { bayouRandom } from './bayou-materials.js';

// Metre UVs. Pigment is sRGB, pores and relief are linear. Generate a single
// tile per construction method and share its mip chains between colourways.
function bayouFinish(T, kind) {
  const size=512, count=size*size, vertical=kind==='siding', zinc=kind==='zinc', plate=kind==='plate', enamel=kind==='enamel';
  const period=plate?[1.12,1.12]:zinc?[2.16,3.2]:vertical?[2.4,4.4]:[3.84,2.4];
  const albedo=new Uint8ClampedArray(count*4), heights=new Float32Array(count);
  const normals=new Uint8Array(count*4), surface=new Uint8ClampedArray(count*4);
  const rng=bayouRandom(33481), lattice=Float32Array.from({length:256*256},rng);
  const sample=(x,y)=>lattice[(x&255)+((y&255)<<8)];
  const sat=x=>Math.max(0,Math.min(1,x)), smooth=x=>x*x*(3-2*x), frac=x=>x-Math.floor(x);
  const blend=(a,b,f)=>a+f*(b-a);
  function noise(u,v,w,h) {
    const x=frac(u)*w,y=frac(v)*h,i=x|0,j=y|0,k=(i+1)%w,l=(j+1)%h,a=smooth(x-i);
    return blend(blend(sample(i,j),sample(k,j),a),blend(sample(i,l),sample(k,l),a),smooth(y-j));
  }
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const u=(x+.5)/size,v=(y+.5)/size,i=y*size+x,k=4*i;
    const macro=noise(u,v,6,5),grain=rng()-.5,grit=noise(u,v,93,107)-.5;
    let red,green,blue,height,ao,rough,metal;
    if(zinc||plate||enamel){
      const rib=Math.cos(u*32*Math.PI),lap=frac(2*u)<.009;
      const drip=noise(u,v,112,5), blotch=noise(u,v,17,13);
      const bolt=Math.hypot((frac(u*8)-.5)*.27,(frac(v*4)-.5)*.8);
      const corrosion=smooth(sat((.52*macro+.23*blotch+.25*drip+grit*.15+grain*.06+(lap?.19:0)-.54)*6));
      // Raised chequered tread on the service ramp, flutes on the sheds.
      const a=frac((u+v)*8)-.5,b=frac((u-v)*8)-.5;
      const bead=Math.max(0,1-a*a*9-b*b*122,1-(.5-Math.abs(b))**2*9-(.5-Math.abs(a))**2*122);
      const stain=corrosion*(plate?.22:.61), fastener=!plate&&bolt<.016;
      const tone=(plate?118+28*bead:171+12*rib-(lap?38:0))+(macro-.5)*29+grit*24+grain*19+(drip-.5)*27;
      red=blend(tone,122+grit*52,stain);green=blend(tone+6,74+grain*38,stain);blue=blend(tone+4,38+grain*32,stain);
      if(fastener){red=green=blue=bolt>.010?48:168;}
      height=(plate?bead*.003:rib*.006+(fastener?.007:0)-(lap?.0015:0))+.00075*grit+.00039*grain;
      if(enamel){
        const chips=smooth(sat((stain+grit*.31-.47)*8));
        red=green=blue=228+grain*19+grit*26+macro*15-chips*91;
        height=.00053*grit+.00036*grain-.001*chips;
        ao=.98-.18*chips;rough=.52+.16*macro+.18*chips;metal=.12+.41*chips;
      }else{
        ao=plate?.85+.15*bead:lap?.68:.97;rough=.45+.39*stain+.11*grit;metal=.53-.46*stain;
      }
    }else{
      const rowCoord=(vertical?u:v)*12,row=Math.floor(rowCoord),t=frac(rowCoord);
      const along=frac((vertical?v:u)+sample(row,36)),across=(row+t)/12;
      const dx=(along-.18-.60*sample(row,72))*3.8,dy=(t-.27-.46*sample(row,19))*.2;
      const knot=Math.sqrt(dx*dx*.31+dy*dy), swell=Math.exp(-knot*knot*215);
      const warp=across+(noise(along,across,5,14)-.5)*.014+(noise(along,across,22,27)-.5)*.0024+dy*.28*swell;
      const fibre=noise(along,warp,8,249),ring=noise(along,warp,5,85);
      const split=smooth(sat((.265-fibre*.7-ring*.30)*9));
      const hair=Math.sin(6.283185*(warp*177+ring*.57+along*2));
      const gap=Math.min(t,1-t)*.20,seam=Math.min(gap,Math.min(along,1-along)*period[vertical?1:0]);
      const edge=smooth(sat((seam-.001)/.009)), wear=smooth(sat((.019-seam)*65));
      const nail=Math.hypot((frac(along*3+.5)-.5)*1.28,(Math.abs(t-.5)-.29)*.20);
      const head=!vertical&&nail<.009;
      let tone=156+(sample(row,76)-.5)*40+(ring-.5)*38+(fibre-.5)*47+hair*6+grit*18+grain*21+(macro-.5)*31;
      tone+=swell*(Math.sin(knot*450)*23-24)-split*29+wear*16-(1-edge)*88;
      if(head)tone=nail<.005?87:47;
      red=tone+12;green=tone-12-ring*7;blue=tone-43+8*macro;
      ao=.55+.45*edge-.14*split;rough=.66+.2*macro+split*.09;metal=head?.59:0;
      height=.005*edge+.0017*fibre+.0013*ring-.0017*split+.0005*grain+.00017*hair+(head?.002:0);
    }
    heights[i]=height;
    albedo[k]=red;albedo[k+1]=green;albedo[k+2]=blue;albedo[k+3]=255;
    surface[k]=ao*255;surface[k+1]=rough*255;surface[k+2]=metal*255;surface[k+3]=255;
  }
  for(let i=0;i<count;i++){
    const row=i-i%size,x=(heights[row+(i+size-1)%size]-heights[row+(i+1)%size])*size/(2*period[0]);
    const y=(heights[(i+count-size)%count]-heights[(i+size)%count])*size/(2*period[1]);
    const scale=127/Math.sqrt(1+x*x+y*y);
    normals.set([128+x*scale,128+y*scale,128+scale,255],4*i);
  }
  function texture(bytes){
    const map=new T.DataTexture(new Uint8Array(bytes.buffer),size,size,T.RGBAFormat);
    map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(1/period[0],1/period[1]);
    map.generateMipmaps=true;map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;
    map.anisotropy=8;map.needsUpdate=true;return map;
  }
  const map=texture(albedo),orm=texture(surface);
  map.colorSpace=T.SRGBColorSpace;
  return new T.MeshStandardMaterial({map,normalMap:texture(normals),aoMap:orm,roughnessMap:orm,metalnessMap:orm,
    metalness:1,roughness:1,vertexColors:true,side:T.DoubleSide});
}

// Two stacked decks cross at Mid. Keep ground contacts in separate channels,
// and store light pools in the other two so no per-fragment light loop is needed.
function bayouContacts(T,layout,kit) {
  const res=1024, density=res/104, data=new Uint8Array(res*res*4);
  function stamp(x,z,w,d,channel,reach,amount){
    const sx=(x+2)*density,sz=(z+2)*density,rx=w*density*.5,rz=d*density*.5,r=reach*density;
    for(let j=Math.max(0,Math.floor(sz-rz-r));j<Math.min(res,sz+rz+r);j++){
      for(let i=Math.max(0,Math.floor(sx-rx-r));i<Math.min(res,sx+rx+r);i++){
        const dx=Math.max(0,Math.abs(i+.5-sx)-rx),dz=Math.max(0,Math.abs(j+.5-sz)-rz);
        const t=Math.max(0,1-Math.sqrt(dx*dx+dz*dz)/r),index=(j*res+i)*4+channel;
        data[index]=Math.max(data[index],Math.round(amount*t*t));
      }
    }
  }
  for(const b of layout.boxes){
    if(!['wall','post','cover','abutment'].includes(b.kind)||b.id==='compound-freight-upper')continue;
    const [x,y,z]=b.min,[X,,Z]=b.max;
    stamp((x+X)/2,(z+Z)/2,X-x,Z-z,y<0?1:0,b.kind==='cover'?.64:.49,225);
  }
  for(const b of layout.buildings)stamp((b.x0+b.x1)/2,(b.z0+b.z1)/2,b.x1-b.x0-.45,b.z1-b.z0-.45,b.y<0?1:0,1.24,56);
  for(const {position:[x,y,z],type} of layout.fixtures)if(type==='campfire')stamp(x,z,.72,.72,y<0?1:0,.65,204);
  for(const [x,z] of [[41.5,44],[59.5,44],[48,45.8],[54,45.8],[12,34],[18,34],[43.5,15],[44,9],[16,19],[26,22],[43,89],[76.153,32.73],[82.547,32.73],[71.76,23.953],[71.76,29.247],[82.153,13.16],[85.447,13.16],[73.07,21.72],[79.93,21.72],[88.01,22.72],[93.99,22.72],[62,88],[84,71],[82,46.375],[82,51.125],[82,55.875],[82,60.625]])
    stamp(x,z,.28,.28,x>80&&z>40?3:2,3.15,228);
  const mask=new T.DataTexture(data,res,res,T.RGBAFormat);
  mask.minFilter=mask.magFilter=T.LinearFilter;mask.needsUpdate=true;
  for(const key of ['timber','wood','mud','wet','plate']){
    const m=kit[key], low=key==='wet'||key==='plate';
    m.customProgramCacheKey=()=>'bayou-deck-'+key;
    m.onBeforeCompile=s=>{
      s.uniforms.byContacts={value:mask};
      s.vertexShader='varying vec3 byPos;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nbyPos=position;');
      s.fragmentShader='varying vec3 byPos; uniform sampler2D byContacts;\n'+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
        vec4 field=texture2D(byContacts,(byPos.xz+2.)/104.);
        vec2 shadeLight=${low?'field.ga':'(byPos.y<-.95?field.ga:field.rb)'};
        float byGrain=texture2D(map, vMapUv*.371+vec2(.07,.35)).r;
        diffuseColor.rgb*=mix(1.,.35,shadeLight.x)*(.83+.38*byGrain);
        ${key==='mud'?`
          float byGrit=texture2D(map,vMapUv*5.33).r;
          float bed=texture2D(map,vMapUv*.67+byGrit*.079).g;
          // Worn shortcuts interrupt the grass at the three main landings.
          vec2 xy=byPos.xz;
          float aisle=xy.y>70.?min(abs(xy.x-52.),abs(xy.y-86.+.068*(xy.x-52.))):
            xy.x<72.?abs(xy.x-65.):min(abs(xy.x-80.-.25*(xy.y-28.)),abs(xy.y-26.5+.1*(xy.x-72.)));
          float lichen=smoothstep(.457,.585,bed+.39*byGrain+.15*byGrit+.075*smoothstep(.5,4.,aisle));
          lichen*=.25+.75*smoothstep(.15,2.75,aisle+.76*byGrit);
          diffuseColor.rgb*=mix(vec3(1.29,1.06,.87),vec3(.54,.80,.36),lichen)*(.38+1.42*byGrit);
        `:''}`).replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
        totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.52,.69,.22)*shadeLight.y;`);
    };
  }
  return mask;
}

export { bayouContacts, bayouFinish };
