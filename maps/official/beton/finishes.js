import { matchMaterial } from '../../shared/industrial-materials.js';
import { aggregate } from './aggregate.js';

// Four contact layers in one texture. The road and parking share a channel
// because they meet edge-to-edge at the ramp, never above one another.
function contacts(T,layout){
  const n=1536,scale=n/104,bytes=new Uint8Array(n*n*4);
  function stamp(x,z,X,Z,level,weight){
    const layer=level<2?0:level<6?1:level<10?2:3;
    for(let i=Math.max(0,Math.floor((x-1.3)*scale));i<(X+1.3)*scale;i++){
      for(let j=Math.max(0,Math.floor((z-1.3)*scale));j<(Z+1.3)*scale;j++){
        const u=(i+.5)/scale,v=(j+.5)/scale;
        const d=Math.hypot(Math.max(x-u,0,u-X),Math.max(z-v,0,v-Z));
        const k=4*(i+n*j)+layer;
        bytes[k]=Math.max(bytes[k],weight*(.47*Math.exp(-2.2*d)+.53*Math.exp(-12*d)));
      }
    }
  }
  for(const b of layout.boxes){
    const [x,y,z]=b.min,[X,Y,Z]=b.max;
    if(layout.roofs.includes(b)||Y-y<.4)continue;
    for(const level of [-3.5,0,3.5,7.5,11])
      if(y<=level&&Y>level+.3)stamp(x,z,X,Z,level,207);
  }
  for(const {x,X,z,Z,ya,yb} of layout.ramps){
    for(const a of [x-.1,X+.1]){
      for(let i=0;i<16;i++)stamp(a-.08,z+(Z-z)*i/16,a+.08,z+(Z-z)*(i+1)/16,ya+(yb-ya)*i/16,158);
    }
  }
  const tex=new T.DataTexture(bytes,n,n);
  tex.generateMipmaps=true;tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;
  tex.needsUpdate=true;
  return tex;
}

// Extend the original HD concrete / asphalt shaders without replacing
// their normal map or the later snow and wetness passes.
export function finishes(G,layout,climate){
  const T=G.THREE,atlas=contacts(T,layout),stone=aggregate(T);
  const paint=(color,roughness=.62,metalness=.08)=>new T.MeshStandardMaterial({color,roughness,metalness,vertexColors:true});
  const mat=(name,inside=false)=>matchMaterial(G,name,inside);
  const k={
    concrete:mat('concrete'),paving:mat('concrete',true),tile:mat('concrete_painted',true),
    silver:mat('steel_galv',true),wood:mat('wood_pallet',true),asphalt:mat('asphalt'),
    pale:paint(0xc9bda9),trim:paint(0x595750),dark:paint(0x242a2d),iron:paint(0x383835,.49,.45),
    gravel:paint(0x9f988b),glass:paint(0x405853,.19,.48),foliage:paint(0x506838),
    bronze:paint(0xcc9654,.35,.56),verdigris:paint(0x307877,.31,.29),
    red:paint(0xba442b),yellow:paint(0xe6aa40),white:paint(0xe6ddc9),teal:paint(0x245a60),
    lamp:paint(0xffe8c9),
    pane:new T.MeshStandardMaterial({color:0x658b99,transparent:true,opacity:.31,depthWrite:false,
      roughness:.13,metalness:.26,side:T.DoubleSide,vertexColors:true})
  };
  k.pane.forceSinglePass=true;
  // Keep the glass clear at eye height. Darker mineral tint and the
  // existing sky probe become more apparent across a foreshortened pane.
  k.pane.color.setHex(0x649291);
  k.pane.customProgramCacheKey=()=>'beton-laminated';
  k.pane.onBeforeCompile=s=>{
    s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
      float incidence=abs(dot(normalize(vViewPosition),normal));
      diffuseColor.a=.21+.24*pow(1.-incidence,3.);
      #include <opaque_fragment>`);
  };
  k.lamp.emissive.setHex(0xffdeaa);k.lamp.emissiveIntensity=1.6+.9*(1-climate.daylight);
  k.wood.color.setHex(0xe8bb8b);
  k.silver.color.multiplyScalar(.72);
  k.concrete.normalScale.multiplyScalar(1.65);
  k.paving.normalScale.multiplyScalar(1.4);
  for(const [key,m] of Object.entries(k))m.name='beton-'+key;
  k.lamp.name='beton-lantern';
  for(const key of ['concrete','paving','tile','asphalt','wood']){
    const m=k[key],init=m.onBeforeCompile.bind(m),id=m.customProgramCacheKey();
    m.customProgramCacheKey=()=>id+'-beton-hd-'+key;
    m.onBeforeCompile=(s,r)=>{
      init(s,r);
      s.uniforms.footprint={value:atlas};
      s.uniforms.granulat={value:stone};
      s.vertexShader='varying vec3 betonN;\n'+s.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\nbetonN=normal;');
      s.fragmentShader='varying vec3 betonN;uniform sampler2D footprint,granulat;\n'+s.fragmentShader.replace(
        '#include <lights_physical_fragment>',`
        vec3 bp=vSlPos;
        vec4 rings=texture2D(footprint,bp.xz/104.);
        float contact=bp.y<2.?rings.x:bp.y<6.?rings.y:bp.y<10.?rings.z:rings.w;
        float facing=smoothstep(.55,.96,betonN.y);
        diffuseColor.rgb*=1.-.77*contact*facing;
        ${key!=='wood'?`
        // Project the same mineral stock in metres on each planar face.
        vec2 stoneUV=abs(betonN.y)>.55?bp.xz:abs(betonN.x)>.55?bp.zy:bp.xy;
        vec4 gritSample=texture2D(granulat,stoneUV/${key==='tile'?'3.1':'2.4'});
        vec2 slope=gritSample.rg-.5;
        vec3 perturb=abs(betonN.y)>.55?vec3(slope.x,0.,slope.y):
          abs(betonN.x)>.55?vec3(0.,slope.yx):vec3(slope,0.);
        float stoneValue=gritSample.b-.5,paste=gritSample.a-.5;
        normal=normalize(normal+mat3(viewMatrix)*perturb*${key==='tile'?'.09':'.29'});
        diffuseColor.rgb*=1.+stoneValue*${key==='tile'?'1.15':'.83'}+paste*.25;
        roughnessFactor=clamp(roughnessFactor-.22*stoneValue+.21*paste,.15,.99);
        `:''}
        ${key==='concrete'?`
        // Tie cones, expansion joints and narrow planks at real-world scale.
        vec2 p=abs(betonN.x)>.55?bp.zy:bp.xy;
        vec2 cell=vec2(2.4,1.875);
        vec2 q=mod(p,cell);
        vec2 edge=min(q,cell-q);
        float px=max(.001,max(fwidth(p.x),fwidth(p.y)));
        float tie=length(abs(q-cell*.5)-vec2(.87,.62));
        float cut=1.-smoothstep(.009,.009+px,min(edge.x,edge.y));
        float pit=1.-smoothstep(.023,.023+px,tie);
        float rim=1.-smoothstep(.004,.004+px,abs(tie-.032));
        float board=slH(vec3(floor(p.x*6.25),floor(p.y/1.875),3.71));
        float joint=1.-smoothstep(.001,.001+px,abs(mod(p.x+.08,.16)-.08));
        float side=1.-abs(betonN.y);
        float shade=side*(.54*cut+.87*pit-.25*rim+.12*joint)*(.03/(.03+px));
        float stain=texture2D(granulat,p*vec2(.64,.046)).a;
        float drain=smoothstep(.49,.84,stain+.26*paste)*side;
        vec3 cement=mix(vec3(1.58,1.51,1.39),vec3(1.25,1.22,1.16),drain);
        float panel=slH(vec3(floor(p/cell),9.7));
        diffuseColor.rgb*=mix(vec3(1.14),cement,side)*(1.-shade)*
          (1.+side*(.12*(board-.5)+.14*(panel-.5)));
        roughnessFactor=mix(roughnessFactor,.91,clamp(shade+drain*.34,0.,1.));
        if(bp.y<-.2 && facing>.9){
          diffuseColor.rgb*=vec3(.65,.71,.74);
          roughnessFactor=clamp(.45+.34*paste-.38*stoneValue,.22,.77);
        }
        `:(key==='tile'||key==='paving')?`
        vec2 t=bp.xz/${key==='tile'?'.75':'1.2'};
        vec2 e=.5-abs(fract(t)-.5);
        float px=max(fwidth(t.x),fwidth(t.y));
        float seam=min(e.x,e.y);
        float line=1.-smoothstep(.003,.006+px,seam);
        float bevel=1.-smoothstep(.003,.007+px,abs(seam-.012));
        float slab=slH(vec3(floor(t),2.7));
        float grout=.025/(.025+px);
        vec2 lip=sign(fract(t)-.5)*step(e,e.yx);
        normal=normalize(normal+mat3(viewMatrix)*vec3(lip.x,0.,lip.y)*bevel*grout*.21);
        diffuseColor.rgb*=mix(vec3(1.19,1.18,1.12),vec3(1.6,1.52,1.37),slab)*
          (1.-(.58*line-.11*bevel)*grout);
        roughnessFactor=clamp(${key==='tile'?'.34':'.57'}+.32*paste-.25*stoneValue+.1*slab+.26*line,.19,.94);
        `:key==='wood'?`
        // The mezzanine uses satin-varnished strip flooring. Do not put
        // these seams across the sides of cases or the walnut cabinetry.
        if(facing>.95 && abs(bp.y-11.)<.002 && bp.x>=64.){
          vec2 plank=bp.xz/vec2(2.4,.16);
          plank.x+=slH(vec3(floor(plank.y),2.,7.));
          vec2 endDist=(.5-abs(fract(plank)-.5))*vec2(2.4,.16);
          float kerf=1.-smoothstep(.001,.004+fwidth(bp.z),min(endDist.x,endDist.y));
          diffuseColor.rgb*=vec3(1.34,1.37,1.24)*(.81+.41*slH(vec3(floor(plank),.7)))*(1.-.48*kerf);
          roughnessFactor=.34+.26*slORM.g;
        }
        `:''}
        if(bp.y<.01 && bp.z>56. && bp.x>37.){
          float track=bp.z>78.?abs(bp.x-50.):bp.x<56.?
            abs(length(bp.xz-vec2(56.,78.))-6.):abs(bp.z-72.);
          float wear=1.-smoothstep(.075,.21,abs(track-.91));
          float grit=slN3(bp*vec3(.7,1.,.8));
          float scuffs=slN3(bp*14.);
          diffuseColor.rgb*=1.-facing*(.14*grit+.45*wear*scuffs+.17*smoothstep(.51,.78,grit));
          roughnessFactor*=1.-facing*.16*wear;
        }
        // Soft amber light pools are baked from the parking luminaire grid.
        if(bp.y<.05 && bp.z<78.5 && bp.x>37.6 && bp.x<82.5){
          vec2 toLamp=mod(bp.xz-vec2(42.,57.),vec2(8.,6.))-vec2(4.,3.);
          float pool=exp(-dot(toLamp*vec2(.32,.48),toLamp*vec2(.32,.48)));
          totalEmissiveRadiance+=diffuseColor.rgb*vec3(.99,.68,.32)*(.16+pool*1.33);
        }
        #include <lights_physical_fragment>`);
    };
  }
  return k;
}

// The industrial material replaces Three's roughness and metalness blocks.
// Sample the shared shelter map after the dry finish instead, so the film
// survives the material's roughness clamp on every supported quality tier.
export function exposedSurfaces(root,cover,climate){
  if(!climate.winter&&climate.weather!=='rainstorm')return;
  const seen=new Set();
  root.traverse(({material:m})=>{
    if(!m?.userData?.matchSurface||seen.has(m))return;
    seen.add(m);
    const key=m.customProgramCacheKey(),compile=m.onBeforeCompile.bind(m);
    m.customProgramCacheKey=()=>key+'-beton-surface-'+climate.weather;
    m.onBeforeCompile=(s,r)=>{
      compile(s,r);
      s.uniforms.betonRoof={value:cover.texture};
      s.uniforms.betonBounds={value:cover.bounds};
      s.fragmentShader='uniform sampler2D betonRoof;uniform vec4 betonBounds;\n'+
        s.fragmentShader.replace('#include <lights_physical_fragment>',`
          vec2 uvRoof=(vSlPos.xz-betonBounds.x)/betonBounds.y;
          float highPoint=betonBounds.z+texture2D(betonRoof,uvRoof).r*betonBounds.w;
          float openSky=smoothstep(-.35,-.14,vSlPos.y-highPoint);
          float facet=normalize(cross(dFdx(vSlPos),dFdy(vSlPos))).y;
          float mottling=slN3(vSlPos*.81)*.61+slN3(vSlPos*4.9)*.39;
          ${climate.winter?`
          float wornPath=1.-smoothstep(.13,.52,abs(abs(vSlPos.z-91.)-.93));
          float powder=smoothstep(.48,.84,facet)*openSky*smoothstep(.22,.65,
            mottling+${climate.weather==='snowstorm'?'.16':'-.025'}-.28*wornPath);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.67,.76,.88)*(.78+.34*mottling),powder*.94);
          roughnessFactor=mix(roughnessFactor,.93,powder);
          metalnessFactor*=1.-powder;`:`
          float sheen=openSky*mix(.16,1.,smoothstep(.38,.84,facet))*(.73+.27*smoothstep(.25,.55,mottling));
          roughnessFactor=mix(roughnessFactor,.117+.15*slORM.g,sheen);
          diffuseColor.rgb*=1.-.29*sheen;`}
          #include <lights_physical_fragment>`);
    };
  });
}
