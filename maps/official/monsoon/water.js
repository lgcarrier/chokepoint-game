import { en } from '../../../engine/world.js';
import { bastionChop } from '../../shared/bastion-sea.js';
import { createChasmMesher } from '../../shared/chasm-art.js';

const sea=-3.55, berth=-.7;
const boats=[[37.37,98,.047],[46.7,97.35,-.046]];

// Wet paths and the pools use the same wind field and clock. In the rain
// pass the shared shelter shader supplies mapDamp before normal mapping.
// The drops are subpixel beyond a few metres, so filter their slope away.
function wetPaving(material,{chop,swellTime}){
  const before=material.onBeforeCompile;
  material.customProgramCacheKey=()=>'monsoon-rain-film-v1';
  material.onBeforeCompile=s=>{
    before(s);
    Object.assign(s.uniforms,{chop,swellTime});
    s.fragmentShader='uniform sampler2D chop;uniform float swellTime;\n'+
      s.fragmentShader.replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        vec2 path=deckPoint.xz;
        float nearRain=1.-smoothstep(.008,.041,length(fwidth(path)));
        vec4 pebble=texture2D(chop,path*.074);
        vec4 slip=texture2D(chop,path*.291+.024*pebble.rg);
        float film=mapDamp*smoothstep(.31,.66,pebble.b*.68+slip.b*.32);
        roughnessFactor=mix(roughnessFactor,.073,film);
        diffuseColor.rgb*=1.-.18*film;
        vec3 supportAxis=normalize(cross(dFdx(deckPoint),dFdy(deckPoint)));
        vec2 cell=path*3.52;
        vec3 drop=textureLod(chop,(floor(cell)+.5)/107.,0.).rgb;
        vec2 offset=fract(cell)-.5+(drop.rg-.5)*.21;
        float age=fract(swellTime*(.97+drop.b)+7.73*drop.g);
        float dist=length(offset)-age*.398;
        vec2 ring=offset*dist*exp(-dist*dist*519.)*(1.-age)*nearRain;
        vec2 grad=.019*(slip.rg-.5)+17.*ring;
        vec3 pooled=normalize(supportAxis+vec3(grad.x,0.,grad.y));
        normal=normalize(mix(normal,mat3(viewMatrix)*pooled,film*.89));
      `);
  };
}

// Swell and foam meet the actual sand shelf on either side of the pier.
// Leave deep water under the dry service route, even at the highest crest.
export function tide(x,z){
  const d=Math.hypot(Math.max(0,Math.abs(x-42)-13),Math.max(0,Math.abs(z-97)-6));
  const t=Math.min(1,d/12);
  return berth+(sea-berth)*t*t*(3-2*t);
}

// Like Bayou, trace reflections against a small local height chart instead
// of drawing the entire map again. Keep the bridge soffits separate from the
// lagoon floor. The two pools share a chart, with absolute world elevations.
function mirror(T,layout,palms){
  const size=640, pixels=new Uint8Array(size*size*4),scale=8;
  function box(x,z,X,Z,y,Y,kind){
    if(Y<1.3)return;
    const top=Math.min(255,Math.round(Y*15)),base=Math.max(0,Math.round(y*15));
    const x0=Math.max(0,Math.floor(x*scale)),x1=Math.min(size,Math.ceil(X*scale));
    const z0=Math.max(0,Math.floor(z*scale)),z1=Math.min(size,Math.ceil(Z*scale));
    for(let i=x0;i<x1;i++)for(let j=z0;j<z1;j++){
      const k=4*(j*size+i);
      if(pixels[k]>=top)continue;
      pixels[k]=top; pixels[k+1]=base; pixels[k+2]=kind; pixels[k+3]=255;
    }
  }
  for(const {top,bottom,material,kind} of layout.slabs){
    const xs=top.map(p=>p[0]),zs=top.map(p=>p[2]);
    box(Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs),
      Math.min(...bottom.map(p=>p[1])),Math.max(...top.map(p=>p[1])),
      kind==='roof'||material==='wood'?80:10);
  }
  for(const {min:[x,y,z],max:[X,Y,Z]} of layout.boxes)box(x,z,X,Z,y,Y,80);
  for(const {x,y,z,h,w} of palms){
    box(x-w*.43,z-w*.43,x+w*.43,z+w*.43,y+h*.52,y+h*.81,150);
  }
  for(const [x,y,z] of layout.lamps)box(x-.23,z-.23,x+.23,z+.23,y-.61,y+.45,230);
  const chart=new T.DataTexture(pixels,size,size);
  chart.name='monsoon-resort-reflections';
  chart.needsUpdate=true;
  return chart;
}

function pools(T,root,layout,palms,uniforms){
  const geo=new T.BufferGeometry(),verts=[];
  for(const [x,z,X,Z,y] of [[8,21,16,33,2.86],[32,36,62,60,1.32]]){
    verts.push(x,y,z,x,y,Z,X,y,z,X,y,z,x,y,Z,X,y,Z);
  }
  geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));
  geo.computeVertexNormals();
  const mat=new T.MeshStandardMaterial({name:'monsoon-lagoon',roughness:.16,metalness:.04});
  const chart=mirror(T,layout,palms);
  mat.customProgramCacheKey=()=>mat.name;
  mat.onBeforeCompile=s=>{
    Object.assign(s.uniforms,uniforms,{resort:{value:chart}});
    s.vertexShader='varying vec3 poolPoint;\n'+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\npoolPoint=position;');
    s.fragmentShader=`
      varying vec3 poolPoint;
      uniform sampler2D resort,chop;
      uniform float swellTime,monsoon,day;
      uniform vec3 horizon,zenith;
      vec3 reflectedResort(vec3 dir){
        vec3 sky=mix(horizon,zenith,smoothstep(.0,.76,dir.y));
        float d=.15;
        for(int i=0;i<13;i++){
          vec3 p=poolPoint+dir*d;
          if(p.y>14. || p.x<0. || p.z<0.)break;
          vec3 info=textureLod(resort,p.xz/80.,0.).rgb*255.;
          if(info.r>=p.y*15. && p.y*15.>=info.g){
            vec3 color=info.b>120.?vec3(.024,.065,.024):info.b>40.?vec3(.085,.05,.034):vec3(.22,.19,.16);
            color*=.18+.82*day;
            if(info.b>210.)color=vec3(2.,1.2,.6);
            return mix(color,sky,.06+.66*smoothstep(4.,23.,d));
          }
          d+=.27+.39*d;
        }
        return sky;
      }
      // Stagger droplet birth and cut off at the cell rim so that expanding
      // rings never meet a visible square. Distant drops fade before aliasing.
      vec2 ripple(vec2 p){
        vec2 id=floor(p);
        vec3 hash=texture2D(chop,(id+.5)/113.).rgb;
        vec2 delta=fract(p)-.5+(hash.rg-.5)*.19;
        float age=fract(swellTime*(.84+.67*hash.b)+7.2*hash.g);
        float radius=length(delta)-age*.40;
        return delta*radius*exp(-radius*radius*475.)*19.*(1.-age);
      }
    `+s.fragmentShader.replace('#include <map_fragment>',`
      vec2 pool=poolPoint.xz;
      vec3 eyeRay=normalize(cameraPosition-poolPoint);
      float t=swellTime*(.64+.95*monsoon);
      vec4 swell=texture2D(chop,pool*.075-vec2(.013,-.008)*t);
      vec4 fine=texture2D(chop,pool*.21+vec2(.028,.016)*t+swell.rg*.034);
      vec2 slope=(swell.rg+fine.rg-1.)*(.058+.073*monsoon);
      float closeUp=1.-smoothstep(.016,.059,length(fwidth(pool)));
      if(monsoon>.0 && closeUp>.0) slope+=ripple(pool*1.94)*monsoon*closeUp;
      vec3 poolNormal=normalize(vec3(-slope.x,1.,-slope.y));
      vec3 reflected=reflect(-eyeRay,poolNormal);
      float fresnel=pow(1.-clamp(dot(poolNormal,eyeRay),0.,1.),3.3);
      vec2 lining=pool+refract(-eyeRay,poolNormal,.749).xz*1.62;
      vec2 grout=abs(fract(lining*4.)-.5);
      float tile=1.-.21*smoothstep(.461,.498,max(grout.x,grout.y))*closeUp;
      vec4 causticA=texture2D(chop,lining*.092+.03*swell.rg);
      vec4 causticB=texture2D(chop,lining.yx*.056-.027*fine.gr);
      float caustic=causticA.a*.67+causticB.a*(.36+.45*causticA.a);
      vec2 rim=pool.x<20.?vec2(4.,6.)-abs(pool-vec2(12.,27.)):
        vec2(15.,12.)-abs(pool-vec2(47.,48.));
      float margin=min(rim.x,rim.y);
      float bulb=length(vec2(margin,mod((rim.x<rim.y?pool.y:pool.x)+.26*slope.x,4.)-2.));
      float shallow=1.-smoothstep(.22,3.75,margin+.48*causticB.b);
      vec3 lagoon=mix(vec3(.004,.135,.194),vec3(.036,.565,.444),.48*swell.b+.21*fine.b+.28*shallow);
      diffuseColor.rgb=lagoon*(.65+.74*caustic)*tile*mix(.49,1.,smoothstep(.0,.5,margin));
    `).replace('#include <normal_fragment_maps>',`
      normal=normalize(mat3(viewMatrix)*poolNormal);
    `).replace('#include <lights_fragment_end>',`
      #include <lights_fragment_end>
      vec3 poolSky=reflectedResort(reflected);
      reflectedLight.indirectSpecular=poolSky*(.14+.77*fresnel);
      totalEmissiveRadiance+=vec3(.007,.63,.64)*(.16+.54*(1.-day))*(.105+1.52*exp(-2.3*bulb));
      // Reflect each row of lanterns about its arch instead of sampling
      // the flat roofs in the height chart. Narrow glints follow the ripples.
      if(pool.x>20. && abs(pool.y-48.)>2.){
        vec2 plane=vec2(pool.x-47.,abs(pool.y-48.)-2.);
        float row=sign(pool.y-48.);
        vec2 dir=reflected.xz*vec2(1.,row)/max(.17,reflected.y);
        vec2 q=plane+dir*2.24;
        float slot=clamp(round((abs(q.x)-9.5)/3.66667),-1.,1.);
        vec2 error=plane+dir*(2.626-.485*abs(slot))-vec2(sign(q.x)*(9.5+slot*3.66667),0.);
        float d=dot(error,error);
        float glint=(1.-smoothstep(3.,12.,plane.y))*(1.-smoothstep(.82,1.,reflected.y));
        totalEmissiveRadiance+=vec3(1.,.49,.115)*glint*(1.27*exp(-16.*d)+.18*exp(-1.86*d));
      }
    `);
  };
  const water=new T.Mesh(geo,mat);
  water.name=mat.name;water.receiveShadow=true;root.add(water);

  // The infinity lip rolls forward over a narrow stone return. Increasing
  // V spacing down its apron accelerates the streaks as they fall.
  const curtain=new T.PlaneGeometry(12,1,1,16);
  const p=curtain.attributes.position;
  for(let i=0;i<p.count;i++){
    const v=.5-p.getY(i);
    p.setXYZ(i,8.011-.51*v,2.86-6.93*v*v,27+p.getX(i));
  }
  curtain.computeVertexNormals();
  const veil=new T.MeshStandardMaterial({name:'monsoon-infinity-spill',roughness:.22,side:T.DoubleSide});
  veil.customProgramCacheKey=()=>veil.name;
  veil.onBeforeCompile=s=>{
    Object.assign(s.uniforms,uniforms);
    s.vertexShader='varying vec2 apron;\n'+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\napron=uv;');
    s.fragmentShader='uniform sampler2D chop;uniform float swellTime;varying vec2 apron;\n'+
      s.fragmentShader.replace('#include <map_fragment>',`
        vec2 flow=vec2(apron.x,apron.y+swellTime*.82);
        vec4 jet=texture2D(chop,flow*vec2(3.24,.42));
        vec4 air=texture2D(chop,flow*vec2(8.,1.14)+jet.rg*.036);
        float foam=(1.-apron.y)*(.29+.69*jet.b+.31*air.a);
        diffuseColor.rgb=mix(vec3(.028,.22,.26),vec3(.76,.97,1.),foam);
      `);
  };
  const spill=new T.Mesh(curtain,veil);spill.name=veil.name;root.add(spill);
}

// Two resort launches. Long axis +Z points astern. The open hull is a run
// of transverse sections with contrasting rub strakes and upholstered seats.
function launches(T,root,kit,bands){
  const draw=createChasmMesher(T,kit), template=new T.Group();
  const trim=new T.MeshStandardMaterial({name:'monsoon-gelcoat',color:0xece7d6,roughness:.36,
    vertexColors:true,side:T.DoubleSide});
  const sections=[[-3.2,.01,.91],[-2.9,.54,.81],[-2.45,.85,.69],[-1.6,1.03,.64],
    [-.32,1.09,.56],[1.8,1.065,.54],[2.54,.97,.55]];
  function edge([z,w,h],side,t){return [side*w*(.79+.21*t),(h+.27)*t-.27,z];}
  const {face,box,beam}=draw;
  for(let i=1;i<sections.length;i++){
    const a=sections[i-1],b=sections[i];
    for(const side of [-1,1]){
      for(const [lo,hi,mat] of [[0,.5,kit.enamel],[.5,.87,trim],[.87,.92,kit.iron],[.92,1,trim]]){
        face(mat,[edge(a,side,lo),edge(a,side,hi),edge(b,side,hi),edge(b,side,lo)],[side,0,0]);
      }
      face(trim,[edge(a,side,1),edge(a,.83*side,1),edge(b,.83*side,1),edge(b,side,1)]);
      face(trim,[edge(a,.83*side,1),edge(a,.86*side,.46),edge(b,.86*side,.46),edge(b,.83*side,1)],[-side,0,0],.77);
      if(i<=4){
        const rail=s=>{const [x,y,z]=edge(s,.94*side,1);return [x,y+.18,z];};
        beam(trim,rail(a),rail(b),.019);
        beam(trim,edge(b,.94*side,1),rail(b),.019);
      }
    }
    const end=i<3?1:.56,width=i<3?.92:.949;
    face(i<3?trim:kit.wood,[edge(a,-width,end),edge(a,width,end),edge(b,width,end),edge(b,-width,end)]);
    if(i===2)face(trim,[edge(b,-.91,.51),edge(b,.91,.51),edge(b,.91,1),edge(b,-.91,1)],[0,0,1]);
  }
  box(trim,-.94,-.12,2.43,.94,.55,2.54);
  for(const z of [.25,1.8]){
    box(trim,-.81,.19,z-.27,.81,.54,z+.18);
    box(kit.glass,-.79,.54,z-.25,.79,.62,z+.19);
    box(kit.glass,-.81,.59,z+.18,.81,.91,z+.28);
    box(trim,-.84,.82,z+.25,.84,.92,z+.3);
    for(const x of [-.43,0,.43]){
      box(kit.iron,x-.012,.62,z+.174,x+.012,.9,z+.185);
      box(kit.iron,x-.012,.617,z-.25,x+.012,.624,z+.18);
    }
  }
  box(trim,-.79,.21,-.79,.79,.8,-.44);
  face(kit.glass,[[-.78,.79,-.77],[-.72,1.21,-.51],[.72,1.21,-.51],[.78,.79,-.77]],[0,0,-1]);
  beam(trim,[-.72,1.21,-.51],[.72,1.21,-.51],.021);
  for(const s of [-1,1])beam(trim,[s*.78,.79,-.77],[s*.72,1.21,-.51],.021);
  box(kit.iron,-.68,.66,-.443,-.13,.83,-.388);
  box(kit.glass,-.64,.675,-.385,-.16,.802,-.383);
  beam(kit.iron,[.44,.72,-.46],[.44,.83,-.25],.039,.039,7);
  const wheel=new T.Mesh(new T.TorusGeometry(.156,.016,5,18),kit.iron);
  wheel.position.set(.44,.83,-.25);wheel.rotation.x=-.5;
  draw.model(wheel);wheel.geometry.dispose();
  for(let i=0;i<3;i++){
    const a=i*Math.PI*2/3;
    beam(trim,[.44,.83,-.25],[.44+.15*Math.cos(a),.83+.132*Math.sin(a),-.25-.072*Math.sin(a)],.015);
  }
  for(const s of [-1,1]){
    beam(kit.iron,[s*.98,.64,-1.84],[s*.98,.693,-1.84],.037);
    beam(kit.iron,[s*.98,.69,-1.98],[s*.98,.69,-1.7],.024);
    beam(kit.iron,[s*.98,.52,1.75],[s*.98,.60,1.75],.037);
    beam(kit.iron,[s*.98,.6,1.61],[s*.98,.60,1.89],.024);
  }
  box(kit.iron,-.15,-.28,2.53,.15,.72,2.81);
  box(kit.iron,-.32,.43,2.58,.32,.99,3.14);
  box(trim,-.33,.71,2.57,.33,.77,3.15);
  for(let j=0;j<3;j++)box(trim,-.21,.84+.035*j,3.136,.21,.853+.035*j,3.149);
  draw.build(template);
  const fleet=boats.map(([x,z],i)=>{
    const boat=i?template.clone():template;
    boat.name='monsoon-launch-'+i;
    boat.position.set(x,berth,z);root.add(boat);
    for(const part of boat.children)part.castShadow=false;
    return boat;
  });
  // Four flexible mooring lines terminate at the quay's existing piles.
  const ropes=new T.BufferGeometry(),indices=[],segments=9;
  const lines=boats.flatMap((_,i)=>[-1,1].map(end=>{
    const sign=i?1:-1;
    return {start:new T.Vector3(42+sign*3,.37,96.8333+end*2.5),
      cleat:new T.Vector3(-sign*.98,end<0?.69:.6,end<0?-1.84:1.75),boat:fleet[i]};
  }));
  const points=new T.BufferAttribute(new Float32Array(3*4*lines.length*(segments+1)),3);
  points.setUsage(T.DynamicDrawUsage);
  for(let i=0;i<lines.length;i++)for(let j=0;j<segments;j++)for(let k=0;k<4;k++){
    const a=(i*(segments+1)+j)*4,b=a+k,c=a+(k+1)%4;
    indices.push(b,c,b+4,c,c+4,b+4);
  }
  ropes.setIndex(indices);ropes.setAttribute('position',points);
  const line=new T.Mesh(ropes,new T.MeshStandardMaterial({name:'monsoon-hawsers',color:0x967956,side:T.DoubleSide}));
  ropes.boundingSphere=new T.Sphere(new T.Vector3(42,0,97),7);
  root.add(line);
  const end=new T.Vector3(),v=new T.Vector3();
  return time=>{
    for(const [i,[x,z,yaw]] of boats.entries()){
      let y=berth,dx=0,dz=0;
      for(const wave of bands){
        const phase=wave.x*x+wave.y*z-wave.z*time;
        y+=wave.w*Math.sin(phase);
        dx+=wave.x*wave.w*Math.cos(phase);
        dz+=wave.y*wave.w*Math.cos(phase);
      }
      fleet[i].position.y=y;
      fleet[i].rotation.set(-Math.atan(dz),yaw,Math.atan(dx),'YXZ');
      fleet[i].updateMatrix();
    }
    for(const [i,{start,boat,cleat}] of lines.entries()){
      end.copy(cleat).applyMatrix4(boat.matrix);
      for(let j=0;j<=segments;j++){
        const t=j/segments;
        v.lerpVectors(start,end,t);v.y-=t*(1-t)*.61;
        for(let k=0;k<4;k++){
          const a=k*Math.PI/2;
          points.setXYZ((i*(segments+1)+j)*4+k,v.x,v.y+.022*Math.cos(a),v.z+.022*Math.sin(a));
        }
      }
    }
    points.needsUpdate=true;
    ropes.computeVertexNormals();
  };
}

function ocean(T,root,uniforms){
  // Densest sampling around the beach. A sparse horizon shares its normals.
  const geo=new T.PlaneGeometry(2,2,64,54).rotateX(-Math.PI/2);
  const coords=geo.attributes.position;
  const stretch=v=>v*88+Math.sign(v)*Math.pow(Math.max(0,Math.abs(v)-.76)/.24,3)*885;
  for(let i=0;i<coords.count;i++){
    const x=42+stretch(coords.getX(i)),z=65+stretch(coords.getZ(i));
    coords.setXYZ(i,x,tide(x,z),z);
  }
  geo.computeBoundingSphere();
  const mat=new T.MeshStandardMaterial({name:'monsoon-ocean',roughness:.29,metalness:.04});
  mat.customProgramCacheKey=()=>mat.name;
  mat.onBeforeCompile=s=>{
    Object.assign(s.uniforms,uniforms);
    s.vertexShader=`
      uniform vec4 bands[3]; uniform float swellTime;
      varying vec3 seaPoint,slope;
    `+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      slope=vec3(.0);
      for(int i=0;i<3;i++){
        vec4 wave=bands[i];
        float phase=dot(position.xz,wave.xy)-wave.z*swellTime;
        slope+=wave.w*vec3(cos(phase)*wave.xy,sin(phase));
      }
      transformed.y+=slope.z;
      // Continue the fogged sea to the high survey camera's horizon.
      transformed.y+=smoothstep(240.,720.,length(position.xz-cameraPosition.xz))*
        max(0.,cameraPosition.y-16.)*.86;
      seaPoint=transformed;
    `);
    s.fragmentShader=`
      uniform sampler2D chop;
      uniform float swellTime,day,monsoon;
      uniform vec3 zenith,horizon;
      varying vec3 seaPoint,slope;
    `+s.fragmentShader.replace('#include <map_fragment>',`
      vec2 sea=seaPoint.xz;
      vec2 wind=swellTime*vec2(.73,-.25)*(1.+monsoon*.78);
      vec4 deep=texture2D(chop,(sea-wind)*vec2(.033,.016));
      vec4 wave=texture2D(chop,(sea+deep.rg-wind*.68)*vec2(.086,.057));
      vec4 wash=texture2D(chop,(sea+.31*wave.rg-wind*.45)*vec2(.19,.23));
      vec2 gradient=slope.xy+(.23*(deep.rg-.5)+.33*(wave.rg-.5)+.16*(wash.rg-.5))*(1.+.39*monsoon);
      vec3 seaNormal=normalize(vec3(-gradient.x,1.,-gradient.y));
      vec3 gazing=normalize(cameraPosition-seaPoint);
      float glancing=pow(1.-clamp(dot(seaNormal,gazing),.0,1.),3.);
      float curl=.45*deep.b+.37*wave.b+.18*wash.b;
      float bay=clamp((abs(sea.x-42.)-5.8)/4.,0.,1.);
      float beach=abs(sea.y-92.9-bay*(2.23+1.15*sin(sea.x*.28)+.57*sin(sea.x*.73)));
      float headland=abs(sea.x-5.+2.*sin(sea.y*.28));
      float sand=beach+max(.0,abs(sea.x-41.)-28.);
      float rocky=headland+max(.0,abs(sea.y-48.)-36.);
      float shore=min(sand,rocky);
      float breakers=1.-smoothstep(.1,2.6,abs(shore-1.7*deep.b-1.5*slope.z));
      float froth=clamp(.07+.47*wave.a+.49*wash.a+.49*smoothstep(.46,.82,wave.b),.0,1.);
      float foam=breakers*froth+.34*smoothstep(.69,.88,curl)*froth;
      float spill=length(vec2(sea.x-7.5,max(.0,abs(sea.y-27.)-6.)));
      foam+=froth*(1.-smoothstep(.22,1.19,spill));
      vec2 hull=vec2(abs(sea.x-42.)-4.67,max(.0,abs(sea.y-97.72)-1.76));
      float contact=length(hull);
      vec3 water=mix(vec3(.009,.056,.082),vec3(.025,.28,.27),1.-smoothstep(1.,14.,shore));
      water*=.54+.97*curl;
      water=mix(water,vec3(.69,.83,.81),clamp(foam,.0,1.));
      diffuseColor.rgb=water*(.47+.53*smoothstep(.74,1.61,contact));
    `).replace('#include <normal_fragment_maps>',`
      normal=normalize(mat3(viewMatrix)*seaNormal);
    `).replace('#include <lights_fragment_end>',`
      #include <lights_fragment_end>
      vec3 sky=mix(horizon,zenith,smoothstep(.12,.94,reflect(-gazing,seaNormal).y));
      reflectedLight.indirectSpecular=sky*(.04+.62*glancing)*(1.-.77*foam)*smoothstep(.84,1.23,contact);
    `);
  };
  const waves=new T.Mesh(geo,mat);waves.name=mat.name;root.add(waves);
}

export function buildWater(T,root,layout,kit,palms,clock,climate){
  const bands=[[.26,-.24,.072],[.17,.52,.044],[.71,-.22,.036]].map(([x,z,h])=>
    new T.Vector4(x,z,Math.sqrt(9.81*Math.hypot(x,z)),h*(.71+.46*climate.rainIntensity)));
  const uniforms={bands:{value:bands},chop:{value:bastionChop(T)},swellTime:clock,
    horizon:{value:en.horizonAway},zenith:{value:en.zenith},
    day:{value:climate.daylight},monsoon:{value:climate.rainIntensity}};
  if(climate.rainIntensity)for(const m of [kit.deck,kit.tile])wetPaving(m,uniforms);
  pools(T,root,layout,palms,uniforms);
  ocean(T,root,uniforms);
  return launches(T,root,kit,bands);
}
