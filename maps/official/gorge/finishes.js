// Tangent-space relief, with height and UV repeat in metres. All of the
// quarter-sawn boards use the same field, including the painted shutters.
const mix=(a,b,t)=>a+(b-a)*t;
const smooth=x=>x<0?0:x>1?1:x*x*(3-2*x);
export function random(x,y){
  let h=Math.imul(x+1541,374761393)^Math.imul(y+149,668265263);
  h=Math.imul(h^(h>>>13),1274126177);
  return ((h^(h>>>16))>>>0)/4294967296;
}
export function grain(u,v,w,h){
  const a=u*w,b=v*h,i=Math.floor(a),j=Math.floor(b);
  const x=i&(w-1),y=j&(h-1),X=(i+1)&(w-1),Y=(j+1)&(h-1),t=smooth(a-i);
  return mix(mix(random(x,y),random(X,y),t),mix(random(x,Y),random(X,Y),t),smooth(b-j));
}

export function bake(T,name,w,h,s,t,sample){
  const color=new Uint8ClampedArray(4*w*h),normal=new Uint8ClampedArray(color.length);
  const orm=new Uint8ClampedArray(color.length),height=new Float32Array(w*h);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=y*w+x,j=i*4;
    const [r,g,b,z,rough,ao]=sample((x+.5)/w,(y+.5)/h,random(x,y));
    height[i]=z;
    color[j]=r;color[j+1]=g;color[j+2]=b;
    orm[j]=ao*255;orm[j+1]=rough*255;
    color[j+3]=orm[j+3]=normal[j+3]=255;
  }
  const at=(x,y)=>height[((y+h)%h)*w+(x+w)%w];
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=4*(y*w+x),dx=(at(x-1,y)-at(x+1,y))*w/(2*s),dy=(at(x,y-1)-at(x,y+1))*h/(2*t);
    const f=127.5/Math.hypot(dx,dy,1);
    normal[i]=127.5+dx*f;normal[i+1]=127.5+dy*f;normal[i+2]=127.5+f;
  }
  function texture(data,channel){
    const map=new T.DataTexture(new Uint8Array(data.buffer),w,h,T.RGBAFormat);
    map.name='gorge-'+name+'-'+channel;
    if(data===color)map.colorSpace=T.SRGBColorSpace;
    map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(1/s,1/t);
    map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;
    map.generateMipmaps=true;map.anisotropy=8;map.needsUpdate=true;
    return map;
  }
  const packed=texture(orm,'orm');
  return new T.MeshStandardMaterial({name:'gorge-'+name,vertexColors:true,side:T.DoubleSide,
    map:texture(color,'albedo'),normalMap:texture(normal,'normal'),aoMap:packed,roughnessMap:packed,roughness:1});
}

function hardwood(u,v,dust){
  const ribbon=grain(u,v,8,4),drift=grain(u,v,32,8);
  // Bend the fibres around oval knots. Periodic displacement also keeps
  // the growth rings aligned through the end of a long joist.
  const i=Math.floor(u*3),j=Math.floor(v*4);
  const a=u*3-i-.29-.42*random(i,j+36),b=v*4-j-.25-.5*random(i+51,j);
  const knot=smooth((grain(u,v,4,4)-.54)*4)*smooth(1-Math.hypot(a*5.4,b*8.6));
  const p=u+.019*ribbon+.0045*drift+.037*a*knot*9;
  const late=Math.sin(2*Math.PI*(p*98+drift*.46+.17*grain(u,v,64,16)));
  const fibre=grain(p,v,256,16),split=smooth((.38-fibre*.69-grain(p,v,128,8)*.31)*4.8);
  const ring=(.5+.5*late)**3, pore=smooth((.23-dust)*6);
  const tone=(ribbon-.5)*31+(drift-.5)*22+(fibre-.5)*33+(dust-.5)*21-14*ring-22*split-34*knot;
  return [146+tone,103+tone*.89,72+tone*.68,
    .0017*drift+.0008*fibre-.0013*split-.00045*ring-.00052*pore,
    .48+.26*drift+.09*ring+.12*split,.99-.27*split-.17*pore];
}

// Octagonal limestone with glazed green corner inserts.
function pavement(u,v,dust){
  const x=u*6,y=v*6,block=random(Math.floor(x),Math.floor(y));
  const a=Math.min(x%1,1-x%1),b=Math.min(y%1,1-y%1);
  const cloud=grain(u,v,16,16),salt=grain(u,v,128,128),cut=a+b-.245;
  const edge=(cut<0?-cut*.707:Math.min(a,b,cut*.707))+.009*(dust-.5)-.019*salt**5;
  const bevel=smooth((edge-.003)/.024);
  const line=smooth(1-30*Math.abs(grain(u+.05*cloud,v+u+.018*salt,8,8)-.48));
  const tone=21*(cloud-.5)+19*(salt-.5)+21*(dust-.5)-19*line+25*(block-.5);
  const pigment=cut<0?[44,94,92]:[204,190,158];
  return [mix(89,pigment[0]+tone,bevel),mix(83,pigment[1]+tone,bevel),mix(70,pigment[2]+tone,bevel),
    .0038*bevel+.00058*salt+.00041*dust-.00031*line,
    .87-bevel*(.36+.12*block-.095*cloud),.59+.41*bevel];
}

export function riverFinishes(T,k){
  k.wood=bake(T,'hardwood',512,1024,1.42,3.25,hardwood);
  k.shutter.normalMap=k.wood.normalMap;k.shutter.roughnessMap=k.wood.roughnessMap;
  k.pavement=bake(T,'octagons',768,768,3,3,pavement);
  k.cobble.color.setRGB(.92,.87,.81);
  k.gravel.color.setRGB(.88,.82,.71);
  k.glass.color.setHex(0x688d91);
  k.glass.roughness=.19;
  k.glass.metalness=.53;
  k.iron.color.setHex(0x364447);
  k.iron.roughness=.48;
  k.iron.metalness=.52;
}

// The mesher emits two triangles per rectangular board face. Its middle
// length edge (between the diagonal and the short end) is the grain axis.
// Use the same world-space projection on both triangles, even for braces.
export function dressTimber(T,geometry){
  const {uv,position:p,normal}=geometry.attributes;
  const point=new T.Vector3(),axis=new T.Vector3(),across=new T.Vector3();
  const edges=[new T.Vector3(),new T.Vector3(),new T.Vector3()];
  for(let i=0;i<p.count;i+=3){
    const flat=Math.abs(normal.getY(i))>.56;
    const a=flat||Math.abs(normal.getX(i))<=Math.abs(normal.getZ(i))?'getX':'getZ';
    const b=flat?'getZ':'getY';
    let authored=false;
    for(let j=0;j<3;j++){
      if(uv.getX(i+j)!==p[a](i+j)||uv.getY(i+j)!==p[b](i+j)){authored=true;break;}
      edges[j].fromBufferAttribute(p,i+j).sub(point.fromBufferAttribute(p,i+(j+1)%3));
    }
    if(authored)continue; // Keep the deck board and catalogue charts.
    edges.sort((u,v)=>u.lengthSq()-v.lengthSq());
    if(edges[1].lengthSq()<edges[0].lengthSq()*1.5)continue;
    axis.copy(edges[1]).normalize();
    const major=Math.max(Math.abs(axis.x),Math.abs(axis.y),Math.abs(axis.z));
    if(axis.x===-major||axis.y===-major||axis.z===-major)axis.negate();
    across.fromBufferAttribute(normal,i).cross(axis).normalize();
    for(let j=0;j<3;j++){
      point.fromBufferAttribute(p,i+j);
      uv.setXY(i+j,across.dot(point),axis.dot(point));
    }
  }
}

// Single walkable layer in plan. Each stamp stores contact, floor height,
// lantern falloff and a separate lamp height. A stacked box cannot stain
// the floor through the box below it. No full-screen pass or dynamic lights.
export function riverPatina(T,k,layout,night){
  const n=1024,scale=10,bytes=new Uint8Array(n*n*4);
  function stamp(x,z,X,Z,y,r,strength,channel=0,slopeX=0,slopeZ=0){
    const left=Math.max(0,Math.floor((x-r)*scale)),right=Math.min(n,Math.ceil((X+r)*scale));
    const top=Math.max(0,Math.floor((z-r)*scale)),end=Math.min(n,Math.ceil((Z+r)*scale));
    for(let j=top;j<end;j++)for(let i=left;i<right;i++){
      const u=(i+.5)/scale,v=(j+.5)/scale,dx=Math.max(x-u,0,u-X),dz=Math.max(z-v,0,v-Z);
      const w=Math.max(0,1-Math.hypot(dx,dz)/r),index=(j*n+i)*4+channel;
      const weight=Math.round(255*strength*w*w);
      if(weight<=bytes[index])continue;
      bytes[index]=weight;
      bytes[index+1]=Math.round((y+5+(u-x)*slopeX+(v-z)*slopeZ)*12);
    }
  }
  for(const {id,bottom} of layout.walls){
    const xs=bottom.map(p=>p[0]),zs=bottom.map(p=>p[2]);
    const x=Math.min(...xs),X=Math.max(...xs),z=Math.min(...zs),Z=Math.max(...zs);
    const at=(a,b)=>bottom.find(p=>p[0]===a&&p[2]===b)[1],y=at(x,z);
    stamp(x,z,X,Z,y,id==='parapet'?.73:1.43,.95,0,(at(X,z)-y)/(X-x),(at(x,Z)-y)/(Z-z));
  }
  for(const {x,y,z,w,d,kind} of layout.props){
    if(kind==='crate'&&layout.crates.some(c=>Math.abs(c.max.y-y)<.01&&x>=c.min.x&&x<=c.max.x&&z>=c.min.z&&z<=c.max.z))continue;
    stamp(x-w/2,z-d/2,x+w/2,z+d/2,y,kind==='truck'?.88:.61,kind==='pew'?.64:1);
  }
  for(const [x,y,z] of layout.lamps)stamp(x,z,x,z,y,5.8,1,2);
  const field=new T.DataTexture(bytes,n,n,T.RGBAFormat);
  field.name='gorge-contact';field.magFilter=field.minFilter=T.LinearFilter;field.needsUpdate=true;
  for(const mat of [k.limestone,k.darkStone,k.riverstone,k.cobble,k.gravel,k.pavement,k.wood,k.plaster,k.salmon,k.blue,k.ochre]){
    const before=mat.onBeforeCompile.bind(mat),key=mat.customProgramCacheKey();
    const sand=mat===k.gravel;
    mat.customProgramCacheKey=()=>key+(sand?'-gorge-sand':'-gorge-wash');
    mat.onBeforeCompile=(shader,renderer)=>{
      before(shader,renderer);
      shader.uniforms.gorgeField={value:field};
      shader.uniforms.gorgeNight={value:night};
      const varying='varying vec3 gorgePos;\n';
      shader.vertexShader=varying+shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\ngorgePos=position;');
      shader.fragmentShader=varying+'uniform sampler2D gorgeField; uniform float gorgeNight;\n'+shader.fragmentShader
        .replace('#include <map_fragment>',`#include <map_fragment>
          vec3 gp=gorgePos;
          vec4 field=texture2D(gorgeField,gp.xz/102.4);
          float above=gp.y+5.-field.g*21.25;
          float fleck=texture2D(map,vec2(gp.x*.63+gp.z*.58,gp.y*.15+gp.z*.07)).r;
          float foot=field.r*(1.-smoothstep(.08,.42+.64*fleck,abs(above)));
          float tide=1.-smoothstep(-4.94,-3.73,gp.y+.49*fleck);
          float dapple=sin(gp.x*1.21+sin(gp.z*1.74))+sin(gp.z*.46-gp.x*.74);
          diffuseColor.rgb*=(1.+.049*dapple)*(1.-foot*vec3(.65,.58,.55));
          ${sand?`
            // Compact sand on the curve from the steps to the jetty.
            vec2 lane=vec2((gp.x-32.)*1.64,gp.z-92.);
            float trail=abs(length(lane)-7.7)+2.4*fleck+.29*dapple;
            float wear=1.-smoothstep(.62,2.38,trail);
            float wind=texture2D(map,vec2(.26*gp.x,.72*gp.z+.074*dapple)).r;
            diffuseColor.rgb*=mix(vec3(.9,.87,.79),vec3(1.48,1.33,1.19),wear)*(.82+wind*.92);
          `:''}
          diffuseColor.rgb*=mix(vec3(1.),vec3(.29,.43,.38),tide);
          float dy=field.a*21.25-5.-gp.y;
          float spill=field.b*(.24+.82*gorgeNight)/(1.+.24*dy*dy);
          totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.45,.61,.17)*spill;`)
        .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
          roughnessFactor=clamp(roughnessFactor+.07*foot+.034*dapple-.31*tide,.23,1.);`);
    };
  }
}
