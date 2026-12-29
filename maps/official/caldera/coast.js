import { createChasmMesher } from '../../shared/chasm-art.js';
import { createCloisterGardens } from '../cloister/cloister-gardens.js';
import { createWhiteoutGranite,whiteoutGraniteShader } from '../whiteout/whiteout-rock.js';
import { volcanicRim,windmills } from './horizon.js';
import { buildHarbor } from './harbor.js';
import { terraceGardens } from './vineyards.js';
import { createSea,seaLevel } from './sea.js';

export { seaLevel };
const {PI,sin,cos}=Math;

// Preserve the 1k mineral tile and world-space triplanar slopes from Whiteout.
// Burnt deposits follow lava beds. Darken and polish the wave-cut platform.
function basalt(G,clock,climate) {
  const rock=createWhiteoutGranite(G);
  const heat=climate.weather==='summer' && !globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  rock.name='caldera-volcanic-tuff';
  rock.customProgramCacheKey=()=>rock.name+'-strata'+(heat?'-mirage':'');
  rock.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{graniteTile:{value:rock.userData.graniteTile},waveTime:clock,
      tide:{value:seaLevel},sunHeat:{value:climate.daylight}});
    const varying='varying vec3 rockPoint,rockNormal;\n';
    s.vertexShader=varying+'uniform float waveTime,sunHeat;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      rockPoint=position;
      rockNormal=normal;
      ${heat?`
        float mirage=smoothstep(69.,118.,distance(position,cameraPosition))*sunHeat;
        transformed.y+=mirage*.12*sin(dot(position.xz,vec2(1.7,.83))+waveTime*3.81);
      `:''}
    `);
    s.fragmentShader=whiteoutGraniteShader+varying+'uniform float tide;\n'+s.fragmentShader
      .replace('#include <map_fragment>',`
        vec3 axis=normalize(rockNormal),w=pow(abs(axis),vec3(5.));
        w/=dot(w,vec3(1.));
        GraniteSample stone=whiteoutGraniteAt(rockPoint,w);
        // Read the coarse channel of the same mineral tile at outcrop scale.
        // A bed continues through fractured faces, thinning into small lenses.
        vec2 section=vec2(.83*rockPoint.x+.62*rockPoint.z,rockPoint.y);
        float chip=texture2D(graniteTile,section*vec2(.021,.035)).r;
        float fold=dot(rockPoint,vec3(.046,.91,.071))+1.18*(chip-.5)
          +.33*sin(.34*rockPoint.x-.29*rockPoint.z)+1.47*sin(.11*rockPoint.z);
        float band=.50+.50*sin(fold+.59*sin(fold*1.81));
        float seam=smoothstep(.015,.135,abs(sin(fold*1.96+.13*stone.feldspar)));
        float wet=1.-smoothstep(tide,tide+1.16,rockPoint.y+.56*chip);
        float pumice=smoothstep(.28,.71,chip)*smoothstep(.62,.94,band);
        vec3 lava=stone.colour*mix(vec3(.29,.30,.39),vec3(.85,.49,.34),band);
        lava=mix(lava,stone.colour*vec3(1.55,1.18,.85),pumice)*mix(.48,1.,seam);
        float top=smoothstep(.61,.89,axis.y+.12*stone.feldspar)*smoothstep(tide+1.,4.,rockPoint.y);
        diffuseColor.rgb*=mix(lava,stone.colour*vec3(1.08,.94,.74),.47*top)*(1.-.62*wet);
      `).replace('#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        roughnessFactor=clamp(roughnessFactor+.1*pumice-.48*wet-.14*stone.feldspar,.26,.99);
      `).replace('#include <normal_fragment_maps>',`
        vec3 slope=stone.slope-axis*dot(axis,stone.slope);
        normal=normalize(normal-mat3(viewMatrix)*slope*faceDirection);
      `).replace('#include <fog_fragment>',`
        #ifdef USE_FOG
          // Keep the far rim legible from the overview without changing
          // visibility along any playable route.
          float peak=smoothstep(78.,104.,length(rockPoint.xz-vec2(50.)));
          float mist=smoothstep(fogNear,fogFar,vFogDepth);
          gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,mist*(1.-.21*peak));
        #endif
      `);
  };
  return rock;
}

// The first ring buries into the real terrace and stair foundations. The
// last row is below low water. X, Z, Y follow the outside edge northwards
// from the west end of the harbor and return to the east quay.
const perimeter=[
  [34,95,0],[34,88,0],[12,88,0],[12,73,0],[12,62,3],[5,62,3],
  [5,56,3],[5,45,6.5],[5,38,6.5],[6,38,6.5],[6,14,6.5],[28,14,6.5],
  [28,17,5],[30,17,5],[30,6,5],[36,6,5],[36,1,5],[57,0,5],
  [57,6,5],[65,6,5],[65,16,3.5],[66,16,3.5],[66,20,3.5],[70,20,3.5],
  [70,14,3.5],[94,14,3.5],[94,38,3.5],[86.52,38,3.5],
  [86.52,48,3.4],[86.52,59,3.3],[86.52,76,3.3],[86.52,85,2.4],
  [86.52,90.52,1.1],[66,90.52,.25],[66,95,0]
];

function buildRocks(G,k,stone,near,far,layout) {
  let seed=714957;
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
  // Ground tests include *both* levels under every deck. Never grow a
  // boulder through a stringer, the cellar ceiling or an open tunnel mouth.
  const hulls=layout.slabs.filter(s=>s.kind==='floor'||s.kind==='base'||s.kind==='roof')
    .map(s=>({x:s.top[0][0],z:s.top[0][2],X:s.top[2][0],Z:s.top[2][2],y:Math.min(...s.top.map(p=>p[1]))}));
  function clear(x,y,z,r) {
    return !hulls.some(h=>h.y<y+.18 && x+r>h.x && x-r<h.X && z+r>h.z && z-r<h.Z);
  }
  // Keep Cloister's fine foliage atlas for both the cypress silhouette
  // and short rosemary fans rooted just above the surf.
  let fronds;
  const gardens=createCloisterGardens(G,{at:()=>null},k,{
    beam:near.beam,
    polygon(m,...args){if(m.alphaTest)fronds=m;near.face(m,...args);}
  },()=>{});
  function scrub([x,y,z],s) {
    for(let i=0;i<14;i++) {
      const a=i*2.4,w=.38*s,h=s*(.55+rnd()*.66),r=s*(.41+.4*rnd());
      const base=[x,y-.08,z],tip=[x+r*cos(a),y+h-r*.32,z+r*sin(a)];
      const edge=([x,y,z],dir)=>[x-dir*w*sin(a),y,z+dir*w*cos(a)];
      const u=i%9===1?.003:.503,v=i%9===1?.003:.503;
      near.face(fronds,[edge(base,-1),edge(base,1),edge(tip,1),edge(tip,-1)],[0,1,0],.62+.52*rnd(),
        [[u,v],[u+.494,v],[u+.494,v+.494],[u,v+.494]]);
    }
  }
  // Angular volumes with a raked summit and a broken corner or two, used
  // at three scales from distant headlands to individual tidepool blocks.
  function spur(draw,x,y,z,w,h,d,n=7) {
    const ring=Array.from({length:n},(_,i)=>{
      const a=(i+.38*rnd())*2*PI/n,r=.76+.24*rnd();
      return [r*cos(a),r*sin(a)];
    });
    let last;
    const shear=rnd()-.5;
    const profile=w<1.74 ? [[0,.96],[.68,.88],[1,.4]] :
      [[0,.96],[.41,1],[.78,.82],[.95,.61],[1,.4]];
    for(const [t,size] of profile) {
      const row=ring.map(([dx,dz])=>{
        const r=size*(.79+.21*rnd());
        return [x+w*(r*dx+shear*(t-1)),y+h*(t-1-.11*(1.1-t)*rnd()-.051*dx),z+d*r*dz];
      });
      if(last)for(let i=0;i<n;i++){
        const a=last[i],b=last[(i+1)%n],c=row[(i+1)%n],p=row[i],axis=[p[0]-x,.18,p[2]-z];
        const light=.69+.35*rnd();
        draw.face(stone,[a,b,c],axis,light);
        draw.face(stone,[a,c,p],axis,light*(.83+.27*rnd()));
      }
      last=row;
    }
    for(let i=0;i<n;i++)draw.face(stone,[[x,y,z],last[i],last[(i+1)%n]],[0,1,0],.82+.15*rnd());
    return [x,y,z];
  }
  for(const [x,z,h,w,d] of [[34,-3,6,9,10],[65,-1,7,12,11],[80,5,8,12,9],[94,4,11,12,14],
    [102,16,10,9,14],[103,27,12,9,15],[102,42,8,9,14],[95,51,6,7,16],[94,67,5,6,14],[94,78,2,6,12]]){
    const p=spur(near,x,h,z,w,h+6,d,16);
    gardens.cypress(...p,1.81,4.6+3.7*rnd(),1.84);
    for(let i=0;i<14;i++){
      const a=i*2.4,u=x+cos(a)*w*.79,v=z+sin(a)*d*.79;
      const y=h*(.5+.47*rnd()),r=1.2+2.75*rnd();
      if(!clear(u,y,v,r*1.42))continue;
      const base=spur(near,u,y,v,r,y+5,r,9);
      if(i%3===0)scrub(base,1.1+1.12*rnd());
    }
  }
  let last;
  for(let k=1;k<perimeter.length;k++) {
    const a=perimeter[k-1],b=perimeter[k],len=Math.hypot(b[0]-a[0],b[1]-a[1]),steps=Math.ceil(len/.76);
    const nx=(b[1]-a[1])/len,nz=(a[0]-b[0])/len;
    for(let i=0;i<=steps;i++){
      const [x,z,y]=a.map((q,j)=>q+(b[j]-q)*i/steps);
      const p=(r,h)=>[x+r*nx,h,z+r*nz];
      const t=y-.48-.28*rnd(),lobe=.68+.35*sin(x*.37+z*.43)+.23*sin(.88*z-.44*x);
      const reach=2.16+2.22*lobe;
      const row=[p(-.25,t),p(.61+.37*rnd(),t-.26*rnd()),p(.98+.86*lobe,t-.26-.37*rnd()),
        p(.43*reach,t-(t-seaLevel)*.43-.34*rnd()),p(.70*reach,t-(t-seaLevel)*.76-.32*rnd()),
        p(reach+.67*rnd(),seaLevel-.18),p(1.2*reach,seaLevel-2)];
      if(last)for(let j=1;j<row.length;j++){
        const axis=[nx,1,nz],shade=.71+.23*rnd();
        near.face(stone,[last[j-1],last[j],row[j]],axis,shade);
        near.face(stone,[last[j-1],row[j],row[j-1]],axis,shade+.056);
      }
      last=row;
      if(i%2===0) {
        const r=1+1.8*rnd(),[u,,v]=p(reach*.61,t),top=t-.28-.69*rnd();
        if(clear(u,top,v,1.48*r)){
          const base=spur(near,u,top,v,r,top+5.74,r*1.04);
          if(sin(x+z*1.81)+sin(z*.37+x*.78)>.16&&top>seaLevel+.63&&clear(u,top+1.41,v,1.44))scrub(base,.86+.73*rnd());
        }
      }
      if(lobe>.57)for(let j=0;j<3;j++){
        const r=.38+1.28*rnd(),[u,,v]=p(reach+.63*rnd()+j*r,0),h=seaLevel+.71*rnd()*r;
        if(clear(u,h,v,r*1.48))spur(near,u,h,v,r,2*r,r*.82,5);
      }
    }
  }
  terraceGardens(G.THREE,k,near,perimeter,{stone,spur,scrub,tree:gardens.cypress});
  const outcrops=volcanicRim(far,stone,rnd,k);
  for(const [x,z,h,w,d] of [[-61,62,5.61,14,28],[-73,41,4,16,14],[-67,82,1.1,11,18],
    [121,148,1.2,16,8],[133,141,4.3,15,13],[140,153,.8,14,7],[-56,124,-.48,21,7],[-48,122,.61,18,9]]){
    spur(far,x,h,z,w,h+7,d,22);
    for(let i=0;i<35;i++){
      const a=i*2.4,y=(h+3)*rnd()-3.4;
      spur(far,x+w*cos(a)*.75,y,z+d*sin(a)*.84,2+rnd()*6,y+6,2+rnd()*5);
    }
  }
  // Sample the toe of the opposite cliffs last so new rock splinters
  // cannot change the seeded shoreline beneath the mills or channel light.
  for(const [x,y,z] of outcrops){
    const top=Math.max(seaLevel+.34,y)+.52+3.41*rnd();
    spur(far,x,top,z,2.67+3.8*rnd(),top+6.5,2.19+3.7*rnd(),6);
  }
}

export function buildCoast(G,root,kit,climate,layout) {
  const T=G.THREE,group=new T.Group(),skyline=new T.Group(),clock={value:0};
  group.name='caldera-coast';skyline.name='caldera-horizon';
  root.add(group);
  const near=createChasmMesher(T,kit),far=createChasmMesher(T,kit);
  const stone=basalt(G,clock,climate);
  buildRocks(G,kit,stone,near,far,layout);
  const piers=buildHarbor(kit,near);
  const turn=windmills(T,skyline,kit,far,climate);
  near.build(group);
  far.build(skyline);
  for(const mesh of skyline.children) mesh.castShadow=false;
  group.add(skyline);
  const bank=group.children.find(mesh=>mesh.material===stone);
  const move=createSea(G,group,kit,climate,bank.geometry.attributes.position,piers);
  return {update(dt){
    if(Number.isFinite(dt))clock.value+=dt;
    turn(clock.value);
    move(dt);
  }};
}
