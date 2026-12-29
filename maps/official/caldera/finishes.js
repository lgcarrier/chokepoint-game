import {mineralFinishes} from './mineral.js';
import {bake,grain,random} from '../gorge/finishes.js';

// The chapel and rooftops share warm, staggered flags. The long faces
// alternate in length to keep a quiet field behind players and markings.
export function paving(T){
  return bake(T,'caldera-travertine',1024,1024,5.6,5.6,(u,v,dust)=>{
    const row=Math.floor(v*10),cols=[7,8,6,9,7][row%5];
    const a=u*cols+.34*(row%3),x=a%1,y=(v*10)%1;
    const stone=random(Math.floor(a)%cols,row),bloom=grain(u,v,8,8),grit=grain(u,v,128,128);
    const dx=Math.min(x,1-x),dy=Math.min(y,1-y);
    const edge=Math.min(dx,dy,.74*(dx+dy-.033))+.012*(dust-.6)-.045*grit**6;
    const t=Math.max(0,Math.min(1,(edge-.005)/.023));
    const bevel=t*t*(3-2*t),fossil=grain(u+.12*bloom,v,32,32);
    const line=Math.max(0,1-19*Math.abs(fossil-.5));
    const pores=Math.max(0,1-9*(.37*dust+.63*grit));
    const vein=grain(u+.029*fossil,v+.018*bloom,16,128);
    const tone=108+bevel*(68+41*(stone-.5))+25*(bloom-.5)+22*(grit-.5)
      +26*(dust-.5)+17*(vein-.5)-17*line-37*pores;
    return [tone+8,tone,tone-14+16*(stone-.5),
      .0046*bevel+.0011*grit+.00064*dust-.00042*line-.0012*pores,
      .93-bevel*(.21+.18*stone+.09*vein),.53+.47*bevel-.19*pores];
  });
}

export function islandFinishes(T,k){
  mineralFinishes(T,k);
  k.flagstone=paving(T);
}

// One atlas with separate contact and lamp heights on each storey.
// The same wall footprint casts into the stone and onto the foot of the
// plaster. The two levels never bake lamp spill through the slab at Mid.
export function patina(T,l,k,night,steps=[]){
  const n=1024,pixels=new Uint8Array(n*n*8);
  function stamp(x,z,X,Z,y,r,channel=0,sx=0,sz=0,power=1){
    const layer=y<(channel?2.3:0)?n:0;
    for(let j=Math.max(0,Math.floor((z-r)*10));j<Math.min(n,(Z+r)*10);j++){
      for(let i=Math.max(0,Math.floor((x-r)*10));i<Math.min(n,(X+r)*10);i++){
        const u=(i+.5)*.1,v=(j+.5)*.1;
        const d=Math.hypot(Math.max(x-u,0,u-X),Math.max(z-v,0,v-Z));
        if(d>=r)continue;
        const weight=Math.round(255*power*(1-d/r)**2),p=((layer+j)*n+i)*4+channel;
        if(pixels[p]>=weight)continue;
        pixels[p]=weight;
        pixels[p+1]=Math.round((y+(u-x)*sx+(v-z)*sz+4)*12);
      }
    }
  }
  for(const {bottom:p,id} of l.walls){
    const xs=p.map(v=>v[0]),zs=p.map(v=>v[2]),x=Math.min(...xs),X=Math.max(...xs),z=Math.min(...zs),Z=Math.max(...zs);
    const height=(a,b)=>p.find(v=>v[0]===a&&v[2]===b)[1],y=height(x,z);
    stamp(x,z,X,Z,y,id==='parapet'?.79:1.59,0,(height(X,z)-y)/(X-x),(height(x,Z)-y)/(Z-z));
  }
  for(const {x,y,z,w,d,kind} of l.props){
    if(kind==='crate'&&l.crates.some(c=>Math.abs(c.max.y-y)<.01&&x>=c.min.x&&x<=c.max.x&&z>=c.min.z&&z<=c.max.z))continue;
    stamp(x-w/2,z-d/2,x+w/2,z+d/2,y,.78);
  }
  for(const [x,y,z] of [...l.lamps,...l.sconces])stamp(x,z,x,z,y,6.8,2);
  if(night>0)for(const [x,y,z] of steps)stamp(x,z,x,z,y,2.89,2,0,0,.81*night);
  const map=new T.DataTexture(pixels,n,n*2);
  map.magFilter=map.minFilter=T.LinearFilter;map.needsUpdate=true;
  for(const m of [k.flagstone,k.limestone,k.darkStone,k.plaster,k.blue,k.wave,k.cobble,k.basalt,k.wood,k.sack]){
    const key=m.customProgramCacheKey(),prior=m.onBeforeCompile.bind(m);
    m.customProgramCacheKey=()=>key+'-caldera-contact';
    m.onBeforeCompile=(shader,renderer)=>{
      prior(shader,renderer);
      Object.assign(shader.uniforms,{calderaField:{value:map},calderaNight:{value:night}});
      const vary='varying vec3 calderaPos;\n';
      shader.vertexShader=vary+shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\ncalderaPos=position;');
      shader.fragmentShader=vary+'uniform sampler2D calderaField;uniform float calderaNight;\n'+shader.fragmentShader
        .replace('#include <map_fragment>',`#include <map_fragment>
          vec3 p=calderaPos;
          vec2 uvField=p.xz/vec2(102.4,204.8);
          vec4 upper=texture2D(calderaField,uvField),lower=texture2D(calderaField,uvField+vec2(0.,.5));
          vec2 baseHeight=vec2(upper.g,lower.g)*21.25-4.;
          vec2 lampHeight=vec2(upper.a,lower.a)*21.25-4.;
          float mineral=texture2D(map,vec2(.246*p.x+.21*p.z,.139*p.y+.041*p.z)).r;
          vec2 contact=vec2(upper.r,lower.r)*(1.-smoothstep(vec2(.06),vec2(.42+.69*mineral),abs(p.y-baseHeight)));
          float rim=max(contact.r,contact.g);
          float dapple=sin(.71*p.x+.48*sin(p.z*1.04))+cos(p.z*.88+p.x*.64);
          diffuseColor.rgb*=(1.+.053*dapple)*(1.-rim*vec3(.68,.63,.55));
          vec2 dLamp=lampHeight-p.y;
          vec2 lamp=vec2(upper.b,lower.b)/(1.+dLamp*dLamp*.32);
          float cellar=1.-smoothstep(1.6,2.5,p.y);
          float amber=mix(lamp.x,lamp.y,cellar);
          totalEmissiveRadiance+=vec3(1.,.51,.19)*amber*(.05+calderaNight*.55+cellar*.37)
            *(.5+1.6*diffuseColor.rgb);
        `);
    };
  }
}
