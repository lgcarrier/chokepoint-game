import {tillTexture,tyreImprints} from './deposits.js';

// Tracks through the sugar bush. Bake distances once for the ground shader.
// Footfalls query the same field directly, even when there is no renderer.
const clamp=t=>Math.min(1,Math.max(0,t));
const ease=t=>t*t*(3-2*t);
const mix=(a,b,t)=>a+(b-a)*t;
const smooth=(a,b,x)=>ease(clamp((x-a)/(b-a)));
function hash(x,z){
  let h=Math.imul(x+317,374761393)^Math.imul(z+47,668265263);
  h=Math.imul(h^(h>>>13),1274126177);
  return ((h^(h>>>16))>>>0)/4294967296;
}
export function hillNoise(x,z){
  const i=Math.floor(x),j=Math.floor(z),s=ease(x-i),t=ease(z-j);
  return mix(mix(hash(i,j),hash(i+1,j),s),mix(hash(i,j+1),hash(i+1,j+1),s),t);
}

// Smooth the main service road into one continuous loop. Short branches
// to the lodge, entrances and cellar landings have no tyre ruts.
const roads=Array.from({length:32*32},()=>[]);
const haulRoutes=[];
function track(wheels,...points){
  const lane=[];
  if(wheels)haulRoutes.push(lane);
  const segment=(x,z,X,Z)=>{
    const u=X-x,v=Z-z,inv=1/(u*u+v*v);
    const edge={x,z,u,v,inv,wheels};
    if(wheels)lane.push(edge);
    for(let i=Math.floor((Math.min(x,X)-6)/4);i*4<=Math.max(x,X)+6;i++)
      for(let j=Math.floor((Math.min(z,Z)-6)/4);j*4<=Math.max(z,Z)+6;j++)
        roads[(j+3)*32+i+3]?.push(edge);
  };
  let [x,z]=points[0];
  for(let j=0;j<points.length-1;j++){
    const a=points[j-1]||points[j],b=points[j],c=points[j+1],d=points[j+2]||c;
    const n=Math.ceil(Math.hypot(b[0]-c[0],b[1]-c[1]));
    for(let i=1;i<=n;i++){
      const t=i/n;
      const evalAt=k=>mix(b[k],c[k],ease(t))+.5*t*(1-t)*((1-t)*(c[k]-a[k])+t*(b[k]-d[k]));
      const X=evalAt(0),Z=evalAt(1);
      segment(x,z,X,Z);x=X;z=Z;
    }
  }
}
track(1,[61,104],[59,89],[46,87],[28,86],[16,80],[10,67],[12,55],[19,46],[30,45],[44,40],
  [49,30],[47,21],[43,17]);
track(2,[60,98],[58,89],[63,83],[73,78],[82,74],[86,71],[86,66],[82,63],[74,63],[72,59],
  [73,55],[82,51],[82,47]);
track(3,[19,46],[29,46],[37,52],[48,52],[53.5,49],[53.3,41],[49,30]);
track(false,[10,65],[19,68],[28,69]);
track(false,[17,80],[21,73],[26,70]);
track(false,[21,49],[21,42]);track(false,[47,21],[39,22]);track(false,[47,39],[39,36]);
track(false,[48,26],[55,26],[63,23]);track(false,[58,37],[63,36]);
track(false,[72,54],[69,47],[63,43],[58,37],[53,34],[49,30]);
track(false,[44,87],[48,84]);track(false,[49,54],[54,50]);

function sample(x,z,out){
  const edges=roads[(Math.floor(z/4)+3)*32+Math.floor(x/4)+3];
  let west=36,east=36,mid=36,foot=36;
  for(const e of edges||[]){
    const a=x-e.x,b=z-e.z,t=clamp((a*e.u+b*e.v)*e.inv);
    const dd=(a-t*e.u)**2+(b-t*e.v)**2;
    if(e.wheels===1)west=Math.min(west,dd);
    else if(e.wheels===2)east=Math.min(east,dd);
    else if(e.wheels===3)mid=Math.min(mid,dd);
    else foot=Math.min(foot,dd);
  }
  const road=Math.sqrt(Math.min(west,east,mid));
  const drift=hillNoise(x*.104,z*.104)-.5;
  const melt=hillNoise(x*.42,z*.42)-.5;
  const crust=hillNoise(x*1.29,z*1.29)-.5;
  const edge=drift*.32+melt*.39+crust*.23;
  const north=(1-smooth(10,14,Math.abs(x-49)))*(1-smooth(8,13,Math.abs(z-21)));
  const yard=(1-smooth(10,16,Math.abs(x-50)))*(1-smooth(7,12,Math.abs(z-45)));
  const gravel=Math.max(north,yard);
  const plough=Math.max(1-smooth(1.44,4.65,road),1-smooth(.18,2.85,Math.sqrt(foot)),gravel*.6);
  const axle=.88+.18*melt+.076*crust;
  const rut=Math.min(Math.abs(Math.sqrt(west)-axle),Math.abs(Math.sqrt(east)-axle),Math.abs(Math.sqrt(mid)-axle));
  out.snow=clamp(.64+edge-.49*plough);
  out.groove=1-smooth(.06,.46,rut);
  out.gravel=gravel;
  out.melt=clamp(.37-.56*melt-.28*drift-.26*crust+.29*out.groove);
  return out;
}
export function thawSurface(x,z){
  const s=sample(x,z,{});
  return s.snow>.5?'snow':s.gravel>.5?'gravel':'mud';
}

// R = snowpack, G = compressed wheel track, B = compacted gravel,
// A = meltwater. At a slope or a doorway this chart is sampled only on
// outdoor triangles. Interior floorboards own their own finish and audio.
export function thawGround(T,layout,kit){
  const size=896,span=112,texels=size/span;
  const data=new Uint8ClampedArray(size*size*4),s={};
  for(let j=0;j<size;j++)for(let i=0;i<size;i++){
    const k=4*(j*size+i);
    sample((i+.5)/texels-6,(j+.5)/texels-6,s);
    data[k]=255*s.snow;
    data[k+1]=255*s.groove;
    data[k+2]=255*s.gravel;
    data[k+3]=255*s.melt;
  }
  // Melt rings around the roots and sheltered ground below open sheds.
  for(const {x,z,r} of layout.trees){
    const u=(x+6)*texels,v=(z+6)*texels,radius=(r+1.15)*texels;
    for(let j=Math.floor(v-radius);j<=v+radius;j++)for(let i=Math.floor(u-radius);i<=u+radius;i++){
      const d=Math.sqrt((u-i-.5)**2+(v-j-.5)**2);
      const k=4*(j*size+i),melt=1-smooth(r*texels,radius,d);
      data[k]-=125*melt;data[k+1]*=1-melt;data[k+3]*=1-.45*melt;
    }
  }
  for(const {x0,x1,z0,z1} of layout.roofs){
    for(let j=Math.ceil((z0+6)*texels);j<(z1+6)*texels;j++)
      for(let i=Math.ceil((x0+6)*texels);i<(x1+6)*texels;i++){
        const x=(i+.5)/texels-6,z=(j+.5)/texels-6;
        const cover=smooth(0,1.22,Math.min(x-x0,x1-x,z-z0,z1-z));
        const k=4*(j*size+i);
        data[k]*=1-.8*cover;data[k+3]*=1-.7*cover;
      }
  }
  const chart=new T.DataTexture(new Uint8Array(data.buffer),size,size);
  chart.magFilter=T.LinearFilter;chart.minFilter=T.LinearMipmapLinearFilter;
  chart.generateMipmaps=true;chart.needsUpdate=true;
  chart.name='sugar-thaw-chart';
  const prints=tyreImprints(T,haulRoutes,span,size*2,hillNoise);
  const till=tillTexture(T,hash);
  // Occlusion around solid footprints at ground level. Ignore underground
  // tanks, suspended lintels and overhead beams on this outdoor chart.
  const contact=new Uint8Array(size*size);
  for(const {min:[x,y,z],max:[X,Y,Z],kind} of layout.boxes){
    if(y>.01||Y<.02||kind==='fence')continue;
    const reach=kind==='maple'?1.18:.72;
    for(let j=Math.floor((z+6-reach)*texels);j<(Z+6+reach)*texels;j++)
      for(let i=Math.floor((x+6-reach)*texels);i<(X+6+reach)*texels;i++){
        const u=(i+.5)/texels-6,v=(j+.5)/texels-6;
        const dx=Math.max(0,x-u,u-X),dz=Math.max(0,z-v,v-Z);
        const occlusion=clamp(1-Math.sqrt(dx*dx+dz*dz)/reach);
        const k=j*size+i;
        contact[k]=Math.max(contact[k],255*occlusion*occlusion);
      }
  }
  const shade=new T.DataTexture(contact,size,size,T.RedFormat);
  shade.magFilter=T.LinearFilter;shade.minFilter=T.LinearMipmapLinearFilter;
  shade.name='sugar-contact';shade.generateMipmaps=true;shade.needsUpdate=true;
  const soil=kit.gravel.clone();
  soil.name='sugar-thaw';
  soil.color.setHex(0xffffff);
  soil.metalness=0;
  soil.metalnessMap=soil.aoMap=soil.roughnessMap=null;
  soil.side=T.FrontSide;
  soil.customProgramCacheKey=()=>'sugar-thaw-ruts';
  soil.onBeforeCompile=shader=>{
    shader.uniforms.uThaw={value:chart};
    shader.uniforms.uRootShade={value:shade};
    shader.uniforms.uLugs={value:prints};
    shader.uniforms.uTill={value:till};
    const varying='varying vec2 farmXZ;\n';
    shader.vertexShader=varying+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nfarmXZ=position.xz;');
    shader.fragmentShader=varying+'uniform sampler2D uThaw,uRootShade,uLugs,uTill;\n'+shader.fragmentShader
      .replace('#include <map_fragment>',`
        #include <map_fragment>
        vec2 chartUv=(farmXZ+6.)/112.;
        vec4 thaw=texture2D(uThaw,chartUv);
        // Filtered grain from Masonry's packed-earth tile, rotated on the
        // second pass. Destabilise the edges of the crust at pebble scale.
        vec2 siltUv=mat2(1.71,.63,-.63,1.71)*vMapUv;
        float grit=diffuseColor.r-.37;
        float silt=texture2D(map,siltUv).r-.37;
        float grain=grit*.64+silt*.36;
        vec4 stones=texture2D(uTill,farmXZ/2.51);
        // The grader exposes gravel in patches and buries it in the
        // softer, darker parts of both access roads.
        stones=mix(vec4(.5,.5,.5,0.),stones,clamp(.68+thaw.b*.26+grain*2.7,.24,1.));
        float chip=stones.b-.5;
        float edge=max(abs(farmXZ.x-50.),abs(farmXZ.y-50.));
        float distant=smoothstep(51.,56.,edge);
        float snowLine=mix(thaw.r,.68+grain,distant)+grain*.52+chip*.086;
        float crust=smoothstep(.447,.543,snowLine);
        float fresh=smoothstep(.517,.715,snowLine);
        float rut=smoothstep(.08,.84,thaw.g+grain*.65);
        // Meltwater collects in the tractor prints. Coarse stones and
        // wind-packed snow break the film along both banks of each rut.
        float lug=texture2D(uLugs,chartUv).r;
        float basin=thaw.a-.71*grain-.10*stones.a+.18*lug-.113*rut;
        float wet=smoothstep(.36,.72,basin);
        float pool=smoothstep(.685,.751,basin)*(1.-crust)*(1.-distant);
        float slush=crust*(1.-fresh);
        vec3 earth=diffuseColor.rgb*mix(vec3(.42,.373,.34),vec3(.49,.61,.76),thaw.b);
        earth*=clamp(1.08+1.22*silt-.32*wet-.22*rut-.65*lug,.19,1.58);
        earth*=1.+1.57*chip;
        earth+=vec3(.028,.031,.033)*stones.a;
        vec3 ice=mix(vec3(.226,.203,.174),vec3(.713,.798,.869),fresh);
        ice*=1.+grain*.94+chip*mix(.81,.16,fresh);
        vec3 water=mix(vec3(.089,.063,.043),vec3(.043,.044,.041),rut*.57+lug*.35);
        diffuseColor.rgb=mix(mix(earth,water,pool),ice,crust);
        diffuseColor.rgb*=1.-.66*texture2D(uRootShade,chartUv).r;
      `)
      .replace('#include <roughnessmap_fragment>',`
        // The weather hooks wrap roughnessmap_fragment, so let the
        // rain/snow shader modify our local roughness after this mix.
        float roughness=mix(.89-.09*stones.a,.50,wet);
        roughness=mix(mix(roughness,.228,pool),.84,crust)-.30*slush;
        #include <roughnessmap_fragment>
      `)
      .replace('#include <normal_fragment_maps>',`
        // Slope of the thaw mask adds a raised snow shoulder and a shallow
        // groove. Fade both the grain and banks under standing water.
        vec2 n=texture2D(normalMap,vNormalMapUv).xy*2.-1.;
        vec2 cx=texture2D(uThaw,chartUv+vec2(.00112,0.)).rg;
        vec2 cz=texture2D(uThaw,chartUv+vec2(0.,.00112)).rg;
        vec2 slopes=vec2(dot(cx-thaw.rg,vec2(-.91,.26)),dot(cz-thaw.rg,vec2(-.91,.26)));
        vec2 stamp=vec2(texture2D(uLugs,chartUv+vec2(.000558,0.)).r,
                        texture2D(uLugs,chartUv+vec2(0.,.000558)).r)-lug;
        n=n*mix(1.21,.42,fresh)+slopes+.46*stamp+(stones.rg*2.-1.)*(1.-.9*fresh);
        n*=1.-.91*pool;
        normal=normalize(tbn*vec3(n,1.));
      `);
  };
  return soil;
}
