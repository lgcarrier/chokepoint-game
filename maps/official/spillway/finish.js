import { Mn } from '../../../engine/world.js';
import { hallDaylight, hallFloor } from './daylight.js';

// A horizontal survey of the two storeys. Bake the short contact shadows
// where the concrete meets road, cabinets and plinths into the surface pass.
// Red stores the upper deck, green the floor under it, blue the wheel paths.
function survey(T,layout) {
  const scale=14,n=112*scale,chart=document.createElement('canvas');
  chart.width=chart.height=n;
  const c=chart.getContext('2d');
  c.scale(scale,scale);
  c.fillStyle='black';c.fillRect(0,0,112,112);
  const layer=y=>y<2?1:0;
  const paths=[new Path2D(),new Path2D()];
  const buildings=[new Path2D(),new Path2D()];
  for(const w of layout.walls){
    const [a,...b]=w.bottom;
    const p=paths[layer(a[1])];p.moveTo(a[0],a[2]);
    for(const [x,,z] of b)p.lineTo(x,z);
    p.closePath();
  }
  for(const {x,y,z,w,d,kind} of layout.props) {
    const p=buildings[layer(y)];
    if(kind==='turbine'){p.moveTo(x+w/2,z);p.arc(x,z,w/2,0,2*Math.PI);}
    else if(kind==='pipe')for(let i=0;i<=6;i++)p.rect(x-w/2+i*w/6-.17,z-.95,.34,1.9);
    else p.rect(x-w/2,z-d/2,w,d);
  }
  // Long grade changes have no crossing below. Share their curb contact
  // between layers so the deck shading remains continuous on the incline.
  for(const w of layout.walls){
    const [a,b]=w.bottom;
    if(a[1]===b[1]||w.id==='entry-side'||a[0]===69||a[0]===73)continue;
    const p=paths[1-layer(a[1])];
    p.moveTo(a[0],a[2]);p.lineTo(b[0],b[2]);
  }
  c.globalCompositeOperation='lighter';
  c.lineCap='round';c.lineJoin='round';
  for(let i=0;i<2;i++){
    const col=i?'#00ff00':'#ff0000';
    c.strokeStyle=col;c.fillStyle=col;
    for(const [p,d] of [[paths[i],1],[buildings[i],1.45]]){
      for(const [w,v] of [[1.76,.044],[1.21,.055],[.86,.065],[.56,.082],[.35,.097],[.22,.105],[.11,.19]]){
        c.globalAlpha=v;c.lineWidth=w*d;c.stroke(p);
      }
      c.globalAlpha=.32;c.fill(p,'evenodd');
    }
  }
  c.strokeStyle='#0000ff';
  for(const path of [...layout.roads,[[[30,12,18],[30,12,26]],[[70,14,18],[70,14,26]]]]){
    for(const t of [.19,.38,.63,.82]){
      c.beginPath();
      for(const [a,b] of path)c.lineTo(a[0]*(1-t)+b[0]*t,a[2]*(1-t)+b[2]*t);
      for(const w of [1.38,.96,.71,.56,.37,.27]){
        c.globalAlpha=.13;c.lineWidth=w;c.stroke();
      }
    }
  }
  const tex=new T.CanvasTexture(chart);
  tex.flipY=false;tex.anisotropy=4;tex.name='spillway-contact-atlas';
  return tex;
}

// A continuous mineral field in metre coordinates breaks the repeated
// formwork tile. Each octave samples the same small, filtered noise chart.
function field(T) {
  const n=256,bytes=new Uint8Array(n*n*4);
  let seed=290404;
  for(let i=0;i<bytes.length;i++){
    seed=(Math.imul(1664525,seed)+1013904223)>>>0;
    bytes[i]=seed>>>24;
  }
  const noise=new T.DataTexture(bytes,n,n,T.RGBAFormat);
  noise.magFilter=T.LinearFilter;noise.minFilter=T.LinearMipmapLinearFilter;
  noise.generateMipmaps=true;
  noise.wrapS=noise.wrapT=T.RepeatWrapping;noise.needsUpdate=true;
  return noise;
}
export function mineralFinish(T,layout,k) {
  const noise=field(T),chart=survey(T,layout);
  const light=hallDaylight(T,layout,Mn.dir,window.CZSpillwayClimate);
  function apply(m,mode,code) {
    const key=m.customProgramCacheKey(),init=m.onBeforeCompile.bind(m);
    m.customProgramCacheKey=()=>key+'-river-valley-'+mode;
    m.onBeforeCompile=(s,r)=>{
      init(s,r);
      Object.assign(s.uniforms,light);
      s.uniforms.damChart={value:chart};s.uniforms.damNoise={value:noise};
      s.vertexShader='varying vec3 damP,damN;\n'+s.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\ndamP=position;damN=normal;');
      s.fragmentShader=`
        varying vec3 damP,damN;
        uniform sampler2D damChart,damNoise;
        uniform sampler2D swTransmitted;
        uniform float swSunlight,swSkylight;
        vec4 graniteSalt(vec2 p){return texture2D(damNoise,p/256.);}
      `+s.fragmentShader.replace('#include <lights_physical_fragment>',code+'\n#include <lights_physical_fragment>');
    };
  }
  apply(k.wall,'form',`
    vec2 faceP=abs(damN.x)>abs(damN.z)?damP.zy:damP.xy;
    vec4 patchA=graniteSalt(faceP*vec2(.46,.22)+1.27);
    vec4 patchB=graniteSalt(faceP*vec2(1.65,.79)+.53);
    vec4 patchC=graniteSalt(faceP*vec2(8.,3.5)+.7);
    float scab=patchA.g*.42+patchB.g*.39+patchC.b*.19;
    vec2 lane=vec2(faceP.x+.012*(patchC.r-.5),faceP.y);
    float streak=graniteSalt(lane*vec2(12.,.52)).g*.47+graniteSalt(lane*vec2(3.2,.17)).r*.53;
    float salts=smoothstep(.53,.79,scab+.22*(streak-.5));
    float veil=smoothstep(.37,.83,.62*streak+.38*patchA.r);
    float moss=1.-smoothstep(-12.,-7.2,damP.y+1.8*patchB.r-2.*scab);
    float damp=1.-smoothstep(-5.3,3.,damP.y+4.*(patchA.r-.5));
    vec3 wash=mix(vec3(1.21,1.16,1.08),vec3(.47,.48,.46),veil);
    wash=mix(wash,vec3(.48,.51,.49),salts*.74);
    wash*=mix(vec3(1.),vec3(.47,.55,.57),damp*.77);
    wash=mix(wash,vec3(.19,.25,.20),moss*.83);
    // Fine iron bleed and chalk along the formwork joints. The uprights
    // in the wet channel pick up more mineral deposit than the crest.
    float liftSeam=abs(fract((faceP.y+.024*patchC.b)/1.8)-.5);
    float runnel=smoothstep(.59,.81,streak*.6+scab*.4);
    float oxide=runnel*smoothstep(.22,.49,liftSeam);
    wash*=mix(vec3(1.),vec3(.91,.62,.38),oxide);
    wash+=vec3(.15,.15,.12)*salts*smoothstep(.4,.5,liftSeam);
    diffuseColor.rgb*=mix(vec3(.91),wash,1.-smoothstep(.69,.96,abs(damN.y)));
    roughnessFactor*=1.-.35*moss-.14*veil;
  `);
  for(const m of [k.asphalt,k.concrete,k.grate])apply(m,'paving',`
    vec2 at=damP.xz;
    vec3 contact=texture2D(damChart,at/112.).rgb;
    vec4 pat1=graniteSalt(at*.51),pat2=graniteSalt(at*2.4+6.9),pat3=graniteSalt(at*12.8);
    float spill=.43*pat1.r+.32*pat2.g+.25*pat3.b;
    float age=.48*pat1.b+.38*pat2.a+.14*pat3.a;
    float top=smoothstep(.53,.72,damN.y);
    float ao=mix(contact.g,contact.r,smoothstep(1.,3.,damP.y));
    float oil=smoothstep(.58,.85,spill);
    vec3 patina=mix(vec3(.51,.51,.5),vec3(1.38,1.31,1.18),age);
    patina*=1.-.43*oil;
    patina*=1.-.87*clamp(ao*(.73+.62*spill),0.,.98);
    ${m===k.asphalt?`
      patina*=vec3(1.26,1.26,1.31)*(1.-.4*contact.b*(.48+spill));
      roughnessFactor*=1.-.24*contact.b;
      vec4 grit=graniteSalt(at*86.);
      float flint=smoothstep(.65,.91,grit.r);
      patina*=.83+.21*grit.b+.56*flint;
      normal=normalize(normal+mat3(viewMatrix)*vec3(grit.g-.5,0.,grit.a-.5)*.18);
      roughnessFactor+=.12*flint;
    `:''}
    diffuseColor.rgb*=mix(vec3(1.),patina,top);
    roughnessFactor*=1.-.20*oil*top;
    ${m===k.concrete?hallFloor:''}
    ${m===k.grate?`
      // Stamped diamond tread on the inspection decks. Fade the ribs
      // across distant pixels before their diagonal edges start to flicker.
      vec2 mm=vec2(at.x+at.y,at.x-at.y)*12.;
      float fade=1.-smoothstep(.18,.66,max(fwidth(mm.x),fwidth(mm.y)));
      vec2 cell=fract(mm)-.5;
      if(mod(floor(mm.x)+floor(mm.y),2.)>.5)cell=cell.yx;
      float rib=1.-smoothstep(.63,1.,length(cell*vec2(2.3,8.1)));
      diffuseColor.rgb*=1.+(rib-.135)*.82*fade;
      roughnessFactor*=1.-.28*fade*rib;
      normal=normalize(normal+mat3(viewMatrix)*vec3(cell.x,0.,cell.y)*1.8*fade*rib);
    `:''}
  `);
  apply(k.glass,'glazing',`
    float glint=graniteSalt(vec2(floor((damP.x+damP.z)*.71),.6)).r;
    float skyBand=smoothstep(.2,.95,fract((damP.y-.26)*.594));
    diffuseColor.rgb*=.72+.58*glint+.62*skyBand;
    roughnessFactor=.19+.12*glint;
    if(damP.y>18. && damP.z<9.){
      float ridge=18.9+2.2*step(21.,damP.y)+.18*sin(damP.x*1.3)+.12*cos(damP.x*2.8);
      vec3 sky=mix(vec3(.027,.094,.115),vec3(.28,.52,.67),smoothstep(ridge-.08,ridge+.15,damP.y));
      vec3 office=vec3(1.,.54,.18)*(.34+.83*glint);
      float blind=1.-smoothstep(.008,.05,abs(fract(damP.y*6.)-.5));
      totalEmissiveRadiance+=mix(office,sky,swSkylight*.81)*(.51+.48*glint-.16*blind);
    }
  `);
}
