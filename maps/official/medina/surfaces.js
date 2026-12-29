import {bake,grain,random} from '../gorge/finishes.js';
import {dyeIndex} from './atelier.js';

const smooth=t=>t<0?0:t>1?1:t*t*(3-2*t);
const fract=x=>x-Math.floor(x);

// Hand-polished lime over a red scratch coat. The broad sweeps and the
// granular edge of each flake affect pigment, relief and roughness together.
function tadelakt(u,v,sand){
  const wash=grain(u,v,4,4),patch=grain(u,v,16,16);
  const blade=grain(u,v+.051*wash+.008*patch,8,64);
  const tooth=grain(u,v,64,64),grit=grain(u,v,256,256);
  const pore=smooth((.24-.64*grit-.36*sand)*9);
  const age=.47*wash+.21*patch+.14*tooth+.11*grit+.07*sand;
  const scuff=smooth((age-.53)*6);
  const peel=smooth((age-.665)*24),edge=4*peel*(1-peel);
  // Patches worn through the second coat reveal the bed and head joints.
  const y=v*28+.055*(tooth-.5)+.046*(grit-.5);
  const x=u*14+(Math.floor(y)&1)*.5+.053*patch+.023*grit;
  const bed=Math.min(.5-Math.abs(fract(y)-.5),2*(.5-Math.abs(fract(x)-.5)));
  const joint=peel*(1-smooth((bed-.013)*17));
  const split=smooth(1-103*Math.abs(patch+.125*tooth+.026*grit-.57))*scuff;
  const tone=30*(wash-.5)+19*(patch-.5)+15*(blade-.5)+14*(tooth-.5)
    +19*(grit-.5)+22*(sand-.5)+12*edge-23*pore-36*joint-32*split;
  return [208+tone-10*scuff-17*peel,180+tone-16*scuff-36*peel,144+tone-18*scuff-35*peel,
    .0031*blade+.0019*tooth+.0014*grit+.0008*sand-.0012*pore-.004*peel-.002*joint-.0014*split,
    .65+.16*blade+.098*scuff+.06*peel,.998-.18*pore-.22*joint-.18*split];
}

// Staggered sandstone setts. Adjacent cells evaluate the same displaced
// edge, even across the UV seam. Each worn shoulder has its own radius.
function setts(u,v,sand){
  const dust=grain(u,v,4,4),cloud=grain(u,v,16,16),chip=grain(u,v,128,128);
  const grit=grain(u,v,256,256);
  const y=v*20+.13*(cloud-.5)+.044*(chip-.5),j=Math.floor(y),row=(j+20)%20;
  const x=u*16+(row&1)*.5+.12*(grain(v,u,16,16)-.5)+.036*(grit-.5);
  const joint=i=>i+.37*(random(i&15,row+37)-.5);
  let i=Math.floor(x);
  if(x<joint(i))i--;
  else if(x>joint(i+1))i++;
  const tone=random(i&15,row),oxide=random(i&15,row+71);
  const r=.051+.118*oxide;
  const a=r-1.56*Math.min(x-joint(i),joint(i+1)-x),b=r-Math.min(y-j,j+1-y);
  const cut=r-Math.hypot(Math.max(0,a),Math.max(0,b))-Math.min(0,Math.max(a,b));
  const dist=cut+.023*(sand-.5)-.087*chip**6;
  const crown=smooth((dist-.015)*18),roll=smooth(dist*5.8);
  const pits=smooth((.21-.66*grit-.34*sand)*9);
  const vein=smooth(1-45*Math.abs(grain(u+v+.04*cloud,v+.009*chip,8,16)-.51));
  const grainTone=26*(cloud-.5)+18*(chip-.5)+23*(grit-.5)+21*(sand-.5)+15*vein-29*pits;
  const stone=91+grainTone+23*(dust-.5)+crown*(43+54*(tone-.5))+12*(crown-roll);
  return [stone+22*oxide+12*dust,stone+7,stone+11-22*oxide-9*dust,
    crown*(.005+.003*tone)+.004*roll+.002*chip+.001*grit+.001*sand-.0016*pits+.0006*vein,
    .99-crown*(.23+.17*oxide-.1*dust),.59+.41*crown-.15*pits];
}

// Packed earthen terraces have faint drying fissures and worn repair
// patches. Restrict the fractures to the drier parts of the surface.
function earth(u,v,sand){
  const mud=grain(u,v,4,4),dust=grain(u,v,16,16),grit=grain(u,v,128,128);
  const dry=smooth((mud+.28*dust-.53)*4);
  const line=Math.abs(grain(u+.04*dust,v+.016*grit,8,8)+.023*grit-.52);
  const split=dry*smooth(1-37*line),rim=dry*smooth(1-13*line)-split;
  const scrape=grain(u+v,v+.018*mud,16,128);
  const tone=(mud-.5)*32+(dust-.5)*22+(grit-.5)*22+(sand-.5)*25+(scrape-.5)*18-47*split+13*rim;
  return [196+tone,164+tone,123+tone,.004*dust+.002*grit+.0011*sand+.001*scrape-.003*split,
    .74+.12*dry+.09*grit,1-.32*split];
}

// A single projected stain chart per workshop. Register runoff to the same
// vat segments as the rim droplets and to the hang points of each hide.
function stains(T,material,props,basin){
  const n=512,ox=basin?62:4,oz=15,scale=n/32;
  const pixels=new Uint8Array(n*n*4);
  const pigments=[[192,41,16],[27,68,153],[233,150,18],[146,63,12],[186,141,86],[140,28,31],[117,61,34]];
  const hides=[pigments[0],pigments[1],pigments[2],[36,125,103],pigments[4]];
  function dab(x,z,r,tint,strength){
    const cx=(x-ox)*scale,cz=(z-oz)*scale,radius=r*scale;
    for(let v=Math.max(0,Math.floor(cz-radius));v<Math.min(n,cz+radius);v++)
      for(let u=Math.max(0,Math.floor(cx-radius));u<Math.min(n,cx+radius);u++){
        const d=Math.hypot(u+.5-cx,v+.5-cz)/radius;
        const a=255*strength*smooth((1-d)*2.2)*(.5+.5*random(u,v)),i=(v*n+u)*4;
        if(a>pixels[i+3]){
          pixels.set(tint,i);pixels[i+3]=a;
        }
      }
  }
  for(const {kind,x,y,z,w,seed,dir} of props){
    if(basin?kind!=='vat':kind!=='rack'||y<4)continue;
    for(let j=0;j<42;j++){
      const a=random(seed,j),b=random(seed,j+80),t=random(seed,j+148);
      if(basin){
        const angle=seed*Math.PI/14+.86*a,r=w*.5+.59*b*b;
        dab(x+r*Math.cos(angle),z+r*Math.sin(angle),.1+.44*t*t,pigments[dyeIndex(seed)],.46+.52*b);
      }else{
        const index=j%3,along=(index-1)*w*.284+.47*(a-.5),across=(b-.5)*1.16;
        const side=dir==='W'||dir==='E';
        dab(x+(side?across:along),z+(side?along:across),.09+.38*t*t,hides[(index*3+seed)%5],.58);
      }
    }
  }
  const map=new T.DataTexture(pixels,n,n);
  map.name='medina-'+(basin?'vat':'rack')+'-runoff';
  map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;
  map.generateMipmaps=true;map.needsUpdate=true;
  material.addEventListener('dispose',()=>map.dispose());
  const before=material.onBeforeCompile.bind(material),key=material.customProgramCacheKey();
  material.customProgramCacheKey=()=>key+'-runoff-'+ox;
  material.onBeforeCompile=(shader,renderer)=>{
    before(shader,renderer);
    // finish.js supplies mdWorld from the static batch. Restrict the stain
    // to its support so roof caps and other floors stay clean.
    shader.uniforms.mdSpillMap={value:map};
    shader.fragmentShader='uniform sampler2D mdSpillMap;\n'+shader.fragmentShader
      .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
        vec4 mdDye=texture2D(mdSpillMap,(mdWorld.xz-vec2(${ox}.,${oz}.))/32.);
        float mdSupport=${basin?'abs(mdWorld.y-1.5)':'min(abs(mdWorld.y-4.5),abs(mdWorld.y-6.8))'};
        float mdStain=mdDye.a*(1.-step(.002,mdSupport));
        diffuseColor.rgb*=mix(vec3(1.),mdDye.rgb*mdDye.rgb,mdStain);
        roughnessFactor=mix(roughnessFactor,.4,mdStain);`);
  };
}

export function surfaces(T,k,layout){
  function plate(name,n,w,h,sample){
    const m=bake(T,name,n,n,w,h,sample);
    m.name='medina-'+name;
    m.map.name=m.name+'-albedo';m.normalMap.name=m.name+'-normal';m.aoMap.name=m.name+'-orm';
    return m;
  }
  const lime=plate('tadelakt',1024,5.6,5.6,tadelakt);
  const paving=plate('setts',1024,4.8,3.84,setts);
  const terrace=plate('earthen-roof',512,3.2,3.2,earth);
  // Clone only the UV transforms. The kiln brick and paving share their
  // stone profiles, and neighbouring façades lose plaster at different spots.
  function variant(source,name,transform){
    const m=source.clone();
    m.name='medina-'+name;
    for(const channel of ['map','normalMap','roughnessMap']){
      m[channel]=source[channel].clone();
      transform(m[channel]);
    }
    m.aoMap=m.roughnessMap;
    return m;
  }
  const brick=variant(paving,'kiln-brick',t=>t.repeat.set(1/7.36,1/4.4));
  brick.normalScale.set(.72,.88);
  brick.color.setRGB(1.23,.78,.62);
  paving.roughness=.86;
  k.brick=brick;
  k.clay=variant(lime,'rose-lime',t=>t.offset.set(5/14,10/28));
  k.clay.color.setRGB(.88,.52,.37);
  k.plaster=lime;lime.color.setRGB(1,.87,.76);
  k.cobble=paving;
  k.adobe=terrace;
  k.flagstone.color.setRGB(1.04,.97,.91);
  k.darkStone.color.setRGB(.55,.49,.43);
  stains(T,k.flagstone,layout.props,true);
  stains(T,k.adobe,layout.props,false);
}
