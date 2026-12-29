import { createChasmMesher } from '../../shared/chasm-art.js';
import { colonies, colonyAtlas } from './polyps.js';

// Both tanks use the Bastion sea's seamless wave field. The same refracted
// highlights run over the animals, the rock shelf and the visitor walkway.
const water = `
  uniform sampler2D chop;
  uniform float tide;
  varying vec3 point, normalW;
  float lace(vec2 p) {
    vec2 t=tide*vec2(.007,-.005);
    vec4 u=texture2D(chop,p*.054+t);
    vec4 v=texture2D(chop,p*.071-t.yx);
    vec2 offset=.061*(u.bb+v.rb-1.);
    return .77*texture2D(chop,p*.039+t*.39+offset).a
          +.42*texture2D(chop,p*.054-t*.52+offset.yx).a;
  }
  // Measure the submerged part of a view ray. The glass counts as a
  // half-cylinder in Mid and a plane at the back of the restaurant.
  float submerged(vec3 p,vec3 ray){
    if(p.z<20.)return max(0.,(12.-p.z)/max(.01,ray.z));
    vec2 q=p.xy-vec2(49.,1.1);
    float b=dot(q,ray.xy), a=max(.0001,dot(ray.xy,ray.xy));
    return max(0.,(-b-sqrt(max(0.,b*b-a*(dot(q,q)-9.))))/a);
  }
  vec3 oceanHaze(float h){
    return mix(vec3(.001,.015,.061),vec3(.001,.365,.61),smoothstep(.06,.95,h));
  }
  float shafts(vec3 p) {
    vec2 beam=(p.xz-p.y*vec2(.37,.18))*.039;
    vec2 t=tide*vec2(.007,.004);
    float a=texture2D(chop,beam+t).b;
    float b=texture2D(chop,beam*.41-t).b;
    return smoothstep(.34,.87,.39*a+.61*b);
  }
  // Refraction gathers the overhead light in slanted, moving curtains.
  // Evaluate the same projection on animals and the enclosing water.
  float curtain(vec3 p){
    vec2 uv=p.xz-p.y*vec2(.37,.18);
    vec2 q=vec2(dot(uv,vec2(.67,-.74)),dot(uv,vec2(.74,.67)));
    vec4 fan=texture2D(chop,q*vec2(.051,.021)+tide*.0028);
    vec4 line=texture2D(chop,q*vec2(.136,.027)-tide*.006+fan.br*.035);
    return smoothstep(.42,.84,fan.b)*(.12+.61*line.b);
  }
  void clipGrowth(vec3 p){
    if(p.z<20.){
      if(p.z>11.83 || p.y<2.)discard;
    }else{
      if(p.y<.38 || p.z<36.3 || p.z>61.7 || abs(p.x-49.)<3.06)discard;
      if(p.x>53.75 && p.x<57.45 && p.z<46.25 && p.y<4.)discard;
      if(p.x>60.17 && p.z>51.77 && p.z<55.63 && p.y<1.9)discard;
    }
  }`;
const finish=`
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

function materials(T,chop){
  const uniforms={tide:{value:0},chop:{value:chop}};
  function shader(name,fragment,{motion='',attributes='',transparent=false,add=false}={}){
    return new T.ShaderMaterial({
      name:'abyss-'+name, uniforms, side:T.DoubleSide, transparent, depthWrite:!transparent,
      forceSinglePass:true, blending:add?T.AdditiveBlending:T.NormalBlending,
      vertexShader:`
        uniform float tide;
        varying vec3 point, normalW;
        ${attributes}
        void main() {
          vec3 p=position;
          ${motion}
          point=(modelMatrix*vec4(p,1.)).xyz;
          normalW=mat3(modelMatrix)*normal;
          gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
        }`,
      fragmentShader:water+fragment+finish
    });
  }
  const background=shader('water-column',`
    void main(){
      bool reef=point.z<20.;
      float h=reef?(point.y-2.)/8.:(point.y-.1)/10.9;
      vec3 ray=normalize(cameraPosition-point);
      vec3 c=oceanHaze(h);
      if(h>.72){
        // Extend the last ripples over the tank corners. Project to the
        // waterline, so the edge of the enclosure doesn't read as a ceiling.
        float depth=(reef?10.:11.)-point.y;
        vec2 uv=point.xz-depth*ray.xz/max(.06,-ray.y);
        vec2 tilt=texture2D(chop,uv*.097+tide*.003).rg-.5;
        float shimmer=texture2D(chop,uv*.043-.004*tide+tilt*.025).b;
        float light=pow(clamp(shimmer+.38*dot(tilt,ray.xz),0.,1.),4.);
        vec3 caustic=vec3(.51,1.46,1.68)*light+vec3(.056,.41,.43)*lace(uv);
        c=mix(c,c*(.29+.78*shimmer)+caustic,smoothstep(.72,.99,h));
      }else if(normalW.y>.98){
        c+=vec3(.017,.089,.107)*(.56+lace(point.xz));
      }
      // Integrate dappled shafts through the water to the window. The
      // view-dependent sampling keeps the column continuous around corners.
      float d=min(22.,submerged(point,ray));
      float beam=.38*shafts(point)+.32*shafts(point+ray*d*.27)
                +.21*shafts(point+ray*d*.54)+.09*shafts(point+ray*d*.81);
      c+=vec3(.063,.49,.58)*beam*(.14+.81*h*h);
      // Fine rays beneath the larger pools. The source projects diagonally
      // across both ends so its streaks wrap the corners without a seam.
      float envelope=smoothstep(.07,.72,h)*(1.-smoothstep(.72,1.,h));
      c+=vec3(.19,.68,.65)*envelope*curtain(point+ray*d*.17);
      // Tank end caps meet the tunnel at its rim. Continue the surface
      // pattern around the opening to avoid a flat blue curtain there.
      if(!reef && abs(normalW.z)>.98){
        vec2 q=point.xy-vec2(49.,1.1);
        float ring=length(q)-3.;
        c*=.48+.52*smoothstep(.01,.83,ring);
        c+=vec3(.01,.114,.16)*lace(point.xy*.85)*smoothstep(.0,.34,ring);
      }
      gl_FragColor=vec4(c,1.);`);
  const surface=shader('waterline',`
    void main(){
      float sparkle=lace(point.xz);
      gl_FragColor=vec4(vec3(.01,.28,.49)+sparkle*vec3(.13,.67,.64),.22+.46*sparkle);`,
    {transparent:true});
  surface.side=T.BackSide;
  const glass=shader('polished-acrylic',`
    void main(){
      bool reef=point.z<20.;
      vec3 ray=normalize(point-cameraPosition);
      vec3 N=reef?vec3(0.,0.,1.):vec3(normalize(point.xy-vec2(49.,1.1)),0.);
      float incidence=clamp(abs(dot(ray,N)),0.,1.);
      float fresnel=pow(1.-incidence,3.);
      vec3 r=reflect(ray,N);
      vec3 view=vec3(.017,.26,.39);
      float gleam=0.;
      if(reef){
        // Warm suspended strips in the dining hall, stretched by the glass.
        vec2 p=point.xy+r.xy*4.;
        gleam=(1.-smoothstep(.02,.13,abs(p.y-7.7)))*smoothstep(.28,.74,abs(sin(p.x*.62)));
        view+=gleam*vec3(1.,.65,.32);
      }else{
        // Reflected edge lighting follows the observer continuously across
        // the crown. Light fades at grazing angles instead of turning white.
        float t=(.87-point.y)/min(-.01,r.y);
        vec2 p=point.xz+t*r.xz;
        float edge=abs(abs(p.x-49.)-2.83);
        gleam=(1.-smoothstep(.01,.18,edge))*(1.-smoothstep(14.,24.,t));
        gleam*=smoothstep(36.,37.,p.y)*(1.-smoothstep(61.,62.,p.y));
        float seam=abs(fract((point.z-36.)/3.25+.5)-.5);
        float sheen=1.-smoothstep(.025,.14,seam);
        // The lower LED is reflected from the opposite side of the arch.
        // Fall off smoothly to either side of the specular streak.
        float strip=abs(r.y+.68*length(r.xy));
        float streak=.19*(1.-smoothstep(.002,.011,strip))
                    +.11*(1.-smoothstep(.013,.12,strip));
        streak*=.33+.67*smoothstep(.08,.21,seam);
        streak*=smoothstep(1.18,1.82,point.y)*(1.-smoothstep(3.45,3.93,point.y));
        gleam+=streak+.21*sheen;
        view+=gleam*vec3(.56,1.38,1.57)+sheen*vec3(.056,.32,.39);
        view+=vec3(.063,.52,.73)*fresnel;
      }
      gl_FragColor=vec4(view,.061+.36*fresnel+.35*gleam);`,{transparent:true});
  const caustics=shader('caustic-light',`
    void main(){
      vec2 p=point.xz;
      float edge=abs(p.x-49.);
      float bay=abs(fract((p.y-36.)/3.25+.5)-.5);
      float occlusion=(.28+.72*smoothstep(0.,.09,bay))*(1.-smoothstep(2.45,2.96,edge));
      float pool=texture2D(chop,p*.026+tide*.003).b;
      float line=lace(p*.92),sun=curtain(point);
      vec3 c=vec3(.026,.37,.48)*(.024+.13*pool+.65*line)*(.23+pool+.66*sun)*occlusion;
      c+=vec3(.005,.22,.34)*exp(-3.6*abs(edge-2.86));
      float endDistance=min(p.y-34.45,63.55-p.y);
      float spill=smoothstep(.05,2.12,endDistance+.48*(pool-.5));
      gl_FragColor=vec4(c*spill,1.);`,{transparent:true,add:true});
  const fans=shader('sea-fans',`
    uniform sampler2D colonies;
    varying vec2 chart;
    void main(){
      vec4 leaf=texture2D(colonies,chart);
      if(leaf.a<.39)discard;
      clipGrowth(point);
      float d=min(25.,submerged(point,normalize(cameraPosition-point)));
      float h=point.z<20.?(point.y-2.)/8.:(point.y-.1)/10.9;
      float bloom=smoothstep(.03,.93,fract(chart.y*2.));
      float light=lace(point.xz-point.y*vec2(.37,.18));
      vec3 c=leaf.rgb*vec3(1.,1.11,1.15)*(.21+.71*bloom)*(.65+.84*light+.76*shafts(point));
      c+=vec3(.004,.029,.043);
      vec3 attenuation=exp(-d*vec3(.104,.071,.048));
      gl_FragColor=vec4(c*attenuation+oceanHaze(h)*(1.-attenuation),1.);`,{
    attributes:'varying vec2 chart;',
    motion:`chart=uv;
      float growth=fract(uv.y*2.);
      p.xz+=growth*growth*.065*sin(position.y*2.+tide*1.4+position.zx*.71);`
  });
  const pigment=`
    varying vec3 ink, local;
    void main(){
      vec3 n=normalize(normalW)*(gl_FrontFacing?1.:-1.);
      vec3 ray=normalize(cameraPosition-point);
      float d=min(25.,submerged(point,ray));
      vec3 light=normalize(vec3(.37,1.,.18));
      float direct=max(0.,dot(n,light));
      float rim=pow(max(0.,1.-abs(dot(n,ray))),3.);
      float spec=pow(max(0.,dot(reflect(-light,n),ray)),18.);
      float sun=shafts(point);
      float wave=lace(point.xz-point.y*vec2(.37,.18));
      bool reef=point.z<20.;
      float h=reef?(point.y-2.)/8.:(point.y-.1)/10.9;
      vec3 albedo=ink;
      #ifdef CORAL
        clipGrowth(point);
        vec2 chart=point.xz+point.y*vec2(.77,.63);
        vec4 shelf=texture2D(chop,chart*.29);
        vec4 grain=texture2D(chop,chart*1.27+.018*shelf.rg);
        float hollow=smoothstep(.16,.69,.64*shelf.b+.36*grain.g);
        albedo*=(.49+.7*grain.b+.25*grain.a)*(.42+.86*hollow);
        direct*=.31+1.29*grain.g;
        // Coralline algae speckle the cold blue basalt at each waterline.
        if(ink.r<ink.g && ink.g<.26){
          albedo=mix(albedo,vec3(.23,.066,.13),smoothstep(.59,.79,shelf.b+.21*grain.a));
          albedo+=vec3(.06,.13,.09)*shelf.a*hollow;
        }
      #elif defined(SHARK)
        vec2 chart=local.xy+local.z*vec2(.23,.65);
        vec4 skin=texture2D(chop,chart*vec2(.23,.69));
        float stripe=abs(local.y-.057-.032*local.x+.011*skin.b);
        float side=smoothstep(.08,.22,abs(local.z))*(1.-smoothstep(1.25,1.6,local.x));
        float spots=smoothstep(.72,.92,skin.b+.21*skin.r)*smoothstep(-.15,.15,local.y);
        albedo*=.87+.23*skin.g-.41*spots;
        albedo+=vec3(.029,.061,.071)*side*(1.-smoothstep(.002,.012,stripe));
      #elif defined(MANTA)
        // Each ray carries a field of dark ventral spots behind the gills.
        vec2 p=local.xz;
        vec4 mark=texture2D(chop,p*1.73);
        float spot=smoothstep(.73,.83,mark.b+.1*mark.r);
        float belly=1.-smoothstep(.35,1.,length((p+vec2(.24,0.))*vec2(1.21,.97)));
        albedo*=1.-.73*spot*belly;
        albedo+=vec3(.05,.07,.067)*smoothstep(.55,1.96,abs(local.z))*(.28+mark.g);
      #elif defined(SHOAL)
        vec2 uv=local.xy;
        float eye=length((uv-vec2(.63,.135))*vec2(1.,.54));
        float gill=abs(uv.x+.18*uv.y*uv.y-.31);
        albedo*=.69+.61*smoothstep(-.7,.25,-uv.y);
        albedo*=1.-.31*(1.-smoothstep(.009,.051,gill))*(1.-smoothstep(.6,.9,abs(uv.y)));
        albedo+=vec3(.23,.29,.27)*(1.-smoothstep(.02,.104,abs(uv.y+.2)))*smoothstep(-.8,-.4,uv.x);
        albedo=mix(albedo,vec3(.85,.65,.24),1.-smoothstep(.095,.12,eye));
        albedo=mix(albedo,vec3(.003,.013,.023),1.-smoothstep(.064,.085,eye));
      #endif
      vec3 c=albedo*(vec3(.16,.31,.41)+vec3(.81,1.29,1.5)*direct*(.69+sun+wave));
      c+=vec3(.11,.55,.72)*(.22*rim+.43*spec)*(.2+direct);
      #ifdef CORAL
        // Cyan bounce from the inside of the tunnel washes the reef's
        // shadowed faces, particularly the high service stair buttress.
        c+=vec3(.006,.049,.086)*(.33+.51*wave+.21*sun)*(1.-smoothstep(.35,.86,direct));
      #else
        // Indirect light from the glass plays across the countershading.
        float bounce=max(0.,dot(n,normalize(vec3(-.58,-1.,.52))));
        c*=.71+.33*max(.0,1.+n.y);
        c+=albedo*vec3(.12,.29,.41)*bounce*(.43+.74*wave+.25*sun);
        c+=vec3(.08,.43,.61)*rim*(.12+.47*sun);
        c+=vec3(.35,.92,1.1)*curtain(point)*(.13+rim)*(.24+direct);
      #endif
      vec3 attenuation=exp(-d*vec3(.155,.065,.041));
      c=c*attenuation+oceanHaze(h)*(1.-attenuation);
      c+=vec3(.021,.125,.16)*sun*smoothstep(.4,7.,d);
      gl_FragColor=vec4(c,1.);`;
  const animal=(name,move='')=>shader(name,pigment,{
    attributes:'attribute vec3 tint; varying vec3 ink, local;',
    motion:'ink=tint; local=position;'+move
  });
  const reef=animal('coral');
  reef.defines.CORAL=1;
  const shark=animal('reef-shark',`
    float tail=clamp((1.-p.x)*.28,0.,1.);
    p.z+=sin(4.25*tide+1.48*p.x+modelMatrix[3].y)*(.048+.52*tail*tail);`);
  shark.defines.SHARK=1;
  const ray=animal('manta',`
    float tip=abs(p.z);
    p.y+=.24*tip*tip*sin(tide*2.36-.95*tip+.57*p.x);
    p.z+=.13*max(-p.x,0.)*sin(2.15*tide+.84*p.x);`);
  ray.defines.MANTA=1;
  const shoal=animal('shoal',`
    local.xy=uv;
    p.z+=.095*sin(2.2*tide+3.*p.y+1.7*p.x)+.048*max(-uv.x,0.)*cos(16.*tide+8.*p.x);
    p.y+=.105*cos(tide+3.*p.z+p.x);`);
  shoal.defines.SHOAL=1;
  return {uniforms,background,surface,glass,caustics,shark,ray,shoal,reef,fans};
}

// Indexed cross-sections carry a per-vertex pigment so the fins, eyes, gills
// and countershading can all pass through one skin shader per animal.
function sculpture(T){
  const pos=[],ink=[],indices=[],uv=[];
  const rgb=new T.Color();
  function ring(rows,sides,vertex,closed=true){
    const base=pos.length/3;
    for(let i=0;i<rows;i++)for(let j=0;j<sides;j++){
      const [x,y,z,color,k=1,u,v]=vertex(i,j*2*Math.PI/sides,j);
      pos.push(x,y,z);
      if(u!=null)uv.push(u,v);
      rgb.set(color);
      ink.push(rgb.r*k,rgb.g*k,rgb.b*k);
      if(i===0||(!closed&&j===0))continue;
      const a=base+i*sides+j,b=base+i*sides+(j+sides-1)%sides;
      indices.push(a,b,b-sides,a,b-sides,a-sides);
    }
  }
  function orb(x,y,z,w,h,d,color,sides=10,rows=6){
    ring(rows+1,sides,(i,t)=>{
      const a=Math.PI*(i/rows-.5);
      return [x+w*Math.cos(t)*Math.cos(a),y+h*Math.sin(a),z+d*Math.sin(t)*Math.cos(a),color];
    });
  }
  function build(mat){
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geo.setAttribute('tint',new T.Float32BufferAttribute(ink,3));
    if(uv.length)geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geo.setIndex(indices);
    geo.computeVertexNormals();geo.computeBoundingSphere();
    geo.boundingSphere.radius+=.91;
    const mesh=new T.Mesh(geo,mat);
    mesh.name=mat.name;
    return mesh;
  }
  return {ring,orb,build};
}

function reefShark(T,mat){
  const {ring,orb,build}=sculpture(T);
  const back=0x4b7386,flank=0x7ca2ac,belly=0xc6d7d3,tip=0x233948;
  // Long caudal peduncle, wide shoulders and a short flattened snout.
  const body=[[-1.94,.064,.02,.026],[-1.83,.077,.084,.044],[-1.68,.068,.092,.082],
    [-1.34,.05,.105,.115],[-1.12,.049,.162,.159],[-.82,.037,.227,.207],
    [-.47,.014,.289,.253],[0,0,.354,.297],[.43,0,.392,.326],[.76,.014,.381,.338],
    [1.04,.021,.34,.325],[1.38,.015,.313,.308],[1.57,.015,.27,.267],
    [1.72,.004,.208,.231],[1.86,.012,.138,.184],[2.05,.035,.072,.10],[2.11,.044,.008,.015]];
  ring(body.length,32,(i,t)=>{
    const [x,y,r,w]=body[i],s=Math.sin(t);
    const split=s+.26+.086*Math.sin(5.*x);
    return [x,y+r*s,w*Math.cos(t),split<0?belly:s>.46?back:flank];
  });
  function fin(profile,side=0,sides=14){
    // Round the leading edge and sweep back to a pointed tip.
    const sections=[];
    for(let i=0;i<profile.length-1;i++){
      const a=profile[Math.max(0,i-1)],b=profile[i],c=profile[i+1],d=profile[Math.min(i+2,profile.length-1)];
      sections.push(b,[...b.slice(0,5).map((v,j)=>(9*(v+c[j])-a[j]-d[j])/16),b[5]]);
    }
    sections.push(profile.at(-1));
    ring(sections.length,sides,(i,t)=>{
      const [x,y,z,length,thickness,c=back]=sections[i],dy=thickness*Math.sin(t);
      return [x+length*Math.cos(t),y+(side?dy:0),side?z*side:dy,side&&dy<0?belly:c];
    });
  }
  // Upper and lower lobes share a root. Sweep the whole tail with the body.
  fin([[-1.87,.036,0,.16,.067],[-1.92,.17,0,.133,.049],[-2.11,.38,0,.101,.036],
    [-2.29,.57,0,.062,.018],[-2.39,.673,0,.063,.015,tip],[-2.51,.743,0,.008,.005,tip]]);
  fin([[-1.91,.068,0,.124,.047],[-1.98,-.066,0,.108,.036],[-2.105,-.231,0,.062,.02],
    [-2.26,-.355,0,.012,.007,tip]]);
  fin([[.167,.248,0,.42,.099],[.14,.362,0,.316,.071],[.081,.468,0,.19,.048],
    [.004,.65,0,.136,.039],[-.092,.828,0,.077,.018,tip],[-.183,.91,0,.009,.007,tip]]);
  fin([[-1.257,.132,0,.19,.039],[-1.28,.207,0,.084,.02],[-1.381,.33,0,.005,.003,tip]]);
  fin([[-1.325,-.041,0,.15,.022],[-1.45,-.182,0,.014,.004]]);
  for(const s of [-1,1]){
    fin([[.683,-.165,.168,.354,.073],[.575,-.187,.34,.298,.056],[.522,-.21,.44,.272,.044],
      [.369,-.238,.674,.211,.04],[.19,-.277,.876,.138,.025],[.056,-.325,1.023,.085,.018,tip],
      [-.106,-.399,1.136,.009,.004,tip]],s);
    fin([[-.76,-.14,.069,.24,.044],[-.78,-.181,.221,.157,.027],[-1.055,-.272,.341,.012,.006]],s);
    orb(1.626,.032,.25*s,.035,.022,.009,0x49616c);
    orb(1.631,.031,.255*s,.023,.018,.008,0x091b27);
    orb(1.637,.037,.262*s,.004,.003,.002,0xa2bfd0,6,4);
    for(let j=0;j<5;j++){
      const x=.841+.071*j,hh=.136+j*.011;
      ring(8,5,(i,t)=>{
        const y=(i/7-.51)*hh*2;
        return [x+.044*(y/hh)**2+.006*Math.cos(t),y+.025,
          s*((.343-.036*(x-.83))*Math.sqrt(1-(y/.35)**2)+.005*Math.sin(t)),0x385668];
      });
    }
    // The jaw seam is recessed below the snout. Follow the body section's
    // ellipse to avoid a floating stroke when seen directly from beneath.
    ring(21,6,(i,t)=>{
      const f=i/20,x=1.496+.331*Math.sin(f*Math.PI*.5);
      const j=body.findIndex(([u])=>u>=x),a=body[j-1],b=body[j];
      const mix=k=>a[k]+(b[k]-a[k])*(x-a[0])/(b[0]-a[0]);
      const angle=.61+.961*f**1.47,w=.005*Math.min(1,.4+i*.25);
      const y=mix(1)-mix(2)*Math.sin(angle),z=mix(3)*Math.cos(angle);
      return [x+w*Math.sin(t),y+w*Math.cos(t),s*(z+w*Math.sin(t)),0x41606c];
    });
  }
  return build(mat);
}

function manta(T,mat){
  const {ring,orb,build}=sculpture(T);
  for(const s of [-1,1]){
    const wing=[[.005,.054,1.07,.205],[.19,.13,1.,.22],[.42,.18,.81,.144],[.61,.15,.66,.107],
      [.83,.117,.57,.084],[1.13,.03,.465,.074],[1.47,-.06,.323,.044],[1.85,-.122,.189,.026],[2.08,-.236,.01,.005]];
    ring(wing.length,26,(i,t)=>{
      const [r,x,w,h]=wing[i],v=Math.sin(t);
      return [x+w*Math.cos(t),h*v+.099*Math.sin(1.73*r),s*r,v<0?0xcbdedc:0x244859];
    });
    ring(7,9,(i,t)=>{
      const f=i/6;
      return [.75+.61*f,.074*Math.sin(t)+.16*f*f,s*(.296+.056*Math.cos(t)+.08*Math.sin(4*f)),0x274757];
    });
    orb(.846,.142,s*.39,.063,.048,.039,0x183643);
    for(let i=0;i<5;i++)orb(.59-i*.127,-.135,s*.229,.014,.018,.095,0x46606d,7,4);
  }
  ring(18,7,(i,t)=>{
    const r=.06-.0033*i;
    return [-.83-.133*i,r*Math.sin(t),r*Math.cos(t),0x1c4051];
  });
  return build(mat);
}

function school(T,mat,rand,count,body,tail){
  const {ring,build}=sculpture(T);
  for(let i=0;i<count;i++){
    const x=rand()*5-2.5,y=rand()*1.56-.78,z=rand()*2.45-1.225;
    const size=.12+.21*rand(),h=size*(.28+.3*rand()),shade=.7+rand()*.65;
    const profile=[[-1.55,.9,.03],[-1,.14,.07],[-.5,.77,.224],[.28,1.,.28],[.81,.61,.172],[1,.04,.04]];
    ring(profile.length,8,(j,t)=>{
      const [u,v,w]=profile[j];
      const bend=j===0?.56*(1.-Math.abs(Math.sin(t))):0;
      const pigment=j<2?tail:j===2&&i%4===0?0x163e5d:body;
      return [x+size*(u+bend),y+h*v*Math.sin(t),z+w*size*Math.cos(t),
        pigment,shade,u,v*Math.sin(t)];
    });
    // Thin swept fins bend with the same local body coordinates as the
    // forked tail. The trailing edge returns into the flank at the root.
    for(const s of [-1,1]){
      ring(3,2,(j,t)=>{
        const f=j/2,u=.24-.55*f-.15*f*f+.19*(1.-f*f)*Math.cos(t),v=-.09-.23*f;
        return [x+size*u,y+h*v,z+s*size*(.226+.251*f),body,shade*.74,u,v];
      },false);
    }
    ring(3,2,(j,t)=>{
      const f=j/2,u=-.064-.311*f+.32*(1.-f)*Math.cos(t),v=.76+.55*f;
      return [x+size*u,y+h*v,z,body,shade*.64,u,v];
    },false);
  }
  return build(mat);
}

// Rocks and polyps share a surface draw per tank. Grow each colony out of a
// ledge on its own rock, never from a bounding rectangle above the seafloor.
function shelf(T,mat,rand,restaurant,rocks,sprout){
  const {ring,build}=sculpture(T);
  const pick=list=>list[Math.floor(rand()*list.length)];
  function slab(x,y,z,w,h,d,color,bracket=false){
    const random=bracket?sprout:rand;
    const phase=6*random(),u=random()*.36-.18;
    const shape=[[0,.72],[.29,1],[.74,.89],[.924,.66],[1,.04]];
    if(bracket)shape.unshift([-.27,0]);
    ring(shape.length,11,(i,t)=>{
      const [a,b]=shape[i],r=b*(.84+.29*random()+.1*Math.cos(5*t+phase));
      return [x+w*(r*Math.cos(t)+u*a),y+h*(a+.073*(random()-.5)),z+d*r*Math.sin(t),color,.76+.32*random()];
    });
  }
  function antler(x,y,z,r,c){
    const angle=rand()*Math.PI;
    function split(px,py,pz,dir,k,level){
      const u=Math.cos(angle),v=Math.sin(angle),dx=k*Math.sin(dir),dy=k*Math.cos(dir);
      const tx=px+u*dx,tz=pz+v*dx+rand()*k*.2;
      const bend=.24*Math.sin(9*px+py),curl=.18*Math.sin(12*pz-8*py);
      ring(4,5,(i,t)=>{
        const f=i/3,w=k*[.21,.167,.142,level===0?.044:.096][i];
        const bulge=Math.sin(f*Math.PI);
        return [px+(tx-px)*f+w*Math.cos(t)+k*bend*bulge,py+dy*f,
          pz+(tz-pz)*f+w*Math.sin(t)+k*curl*bulge,level===0&&i===3?0xffddba:c,.83+f*.72];
      });
      if(level>0)for(const s of [-1,1])split(tx,py+dy*.92,tz,.68*dir+s*(.44+.32*rand()),.74*k,level-1);
    }
    for(const s of [-1,0,1])split(x,y,z,s*.76+.21*Math.cos(x+s),(.47+.1*Math.cos(z+2*s))*r,2);
  }
  function cups(x,y,z,r,c){
    for(let j=0;j<6;j++){
      const angle=j*2.4,w=(.056+.07*rand())*r,h=(.32+.48*rand())*r;
      ring(5,9,(i,t)=>{
        const f=[0,.75,1,.98,.48][i],a=[.7,.84,1,.72,.38][i],d=r*(.21+.17*f);
        return [x+d*Math.cos(angle)+w*a*Math.cos(t),y+h*f+.02*r*Math.sin(t*3),z+d*Math.sin(angle)+w*a*Math.sin(t),
          i===2?0xf3cce8:c,i===4?.083:1.1];
      });
    }
  }
  function plates(x,y,z,r,c){
    for(let k=0;k<3;k++){
      const radius=(.53-.087*k)*r;
      ring(4,18,(i,t)=>{
        const a=radius*[.03,1,.93,.05][i]*(1+.113*Math.sin(t*6+k)+.086*Math.sin(t*3));
        const rim=.45*a+.14*a*Math.sin(5*t+k)+.09*a*Math.cos(3*t-k);
        return [x+Math.cos(t)*a,y+r*(k*.141-.06)+rim+(i>1?.031:0),z+Math.sin(t)*a,
          i===1?0xffe999:c,i===0?.34:1.3];
      });
    }
  }
  function grass(x,y,z,r){
    for(let i=0;i<11;i++){
      const a=rand()*6.283,w=r*(.012+.054*rand()),h=r*(.36+rand()*.74),c=pick([0x479562,0x59c4a7,0x286967]);
      ring(7,2,(j,t,k)=>{
        const f=j/6,radius=w*(k-.5)*(1-f*f)*2,bend=.12*r+f*h*.54;
        return [x+Math.cos(a)*bend+radius*Math.sin(a),y+f*h,
          z+Math.sin(a)*bend+radius*Math.cos(a)+Math.sin(5*f+a)*.077*r,c,.57+f];
      },false);
    }
  }
  function garden(x,y,z,w,h,d){
    rocks.push([x,y,z,w,h,d]);
    slab(x,y,z,w,h,d,pick([0x315568,0x417781,0x416373,0x223b50]));
    const c=pick([0xf88449,0xfb666c,0xc74261,0xcb96f4,0xf6b641,0x5dd6ac]);
    const r=Math.min(w,d,1.33);
    pick([antler,plates,cups,antler])(x,y+h*.867,z,r,c);
    for(const s of [-1,1]){
      const px=x+s*w*.73,pz=z+(rand()-.5)*d,H=h*(.25+rand()*.42);
      slab(px,y,pz,w*.53,H,d*.67,pick([0x528488,0x375864,0x254052]));
      if(rand()<.39)grass(px,y+H*.83,pz,r);
      else plates(px,y+H*.82,pz,r*.74,pick([0xe89e49,0x51a39b,0xc46880]));
    }
  }
  if(restaurant){
    for(let j=0;j<10;j++)garden(69.9+2.47*j,2,5,1.9,1.2+2.21*rand(),1.79);
    for(let j=0;j<15;j++)garden(69.71+1.61*j,2,8.93+.56*rand(),1.13,.45+1.13*rand(),1.19);
  }else{
    for(const s of [-1,1]){
      for(let j=0;j<8;j++)garden(49+s*14.94,.1,38.22+3.06*j,2.21,1.9+rand()*4.65,1.84);
      for(let j=s===1?6:0;j<13;j++)garden(49+s*(5.47+rand()*1.33),.1,37.48+1.9*j,1.23,.51+1.38*rand(),1.26);
    }
    // An irregular retaining reef turns the corner around the service hatch.
    // Its inward edge stays entirely outside the acrylic envelope.
    ring(17,52,(i,t,j)=>{
      const y=.29+i*.253+.119*rand(),r=.31+.33*rand()+.21*Math.sin(j*.49+i*.38);
      const k=Math.min(1,Math.max(0,(j-32)/3));
      const x=53.74-r*(1-k)+Math.max(0,j-35)*.29;
      const z=36.19+Math.min(j,32)*.315+k*r;
      return [x,y,z,0x456372,.61+.69*rand()];
    },false);
    for(let j=0;j<6;j++){
      const z=37.09+1.68*j,H=1.1+rand()*2.75;
      slab(53.22,.09,z,.51,H,1.19,0x37656d);
      pick([antler,grass,plates,cups])(52.95,H*.86,z,.63,pick([0xc47194,0xeca767,0x9b77df]));
    }
    for(let j=0;j<2;j++)garden(56.8+2*j,.1,46.33,1.75,2.96+rand()*1.51,1.48);
    for(let j=0;j<5;j++)garden(55.66,3.69,37.56+1.7*j,1.64,.72+.5*rand(),1.19);
    // The stair return is the closest part of the tank wall. Small
    // overhangs root into its face and carry their own fans and sponges.
    for(let j=0;j<11;j++){
      const z=36.99+j*.861,y=1.01+1.8*sprout(),h=.49+.29*sprout();
      slab(52.97,y,z,.61,h,.62,0x375865,true);
      rocks.push([52.77,y,z,.61,h,.62,true]);
      if(j%2)plates(52.52,y+h*.57,z,.63,0xdb734c);
    }
  }
  return build(mat);
}

function tankShell(T,root,roofGroup,m){
  const walls=createChasmMesher(T),lids=createChasmMesher(T);
  function bottom(x,y,z,X,Z){
    walls.face(m.background,[[x,y,z],[x,y,Z],[X,y,Z],[X,y,z]]);
  }
  function panel(x,y,z,X,Y,Z){
    walls.face(m.background,[[x,y,z],[X,y,Z],[X,Y,Z],[x,Y,z]],
      x===X?[1,0,0]:[0,0,1]);
  }
  function tank(x,y,z,X,Y,Z,service){
    const b=[[x,Y,z],[x,Y,Z],[X,Y,Z],[X,Y,z]];
    lids.face(m.background,b,[0,-1,0]);
    // Seen only from above, through the cutaway, never from play.
    walls.face(m.surface,b,[0,-1,0]);
    panel(x,y,z,x,Y,Z);
    if(service){
      // The east wall ends over the stair, which continues past the
      // tank. Its bottom edge must follow the raised section of the bed.
      const {start,end,top}=service;
      panel(X,y,z,X,Y,start);
      panel(X,top,start,X,Y,end);
      panel(X,y,end,X,Y,Z);
    }else panel(X,y,z,X,Y,Z);
  }
  tank(67.02,2.003,2.02,94.98,10,11.98);
  panel(67.02,2,2.02,94.98,10,2.02);
  bottom(67.02,2.003,2.02,94.98,11.98);

  const bed=.38,pipe={x:60.16,start:51.76,end:55.64,top:1.92};
  tank(30.27,bed,36,66.98,11,62,pipe);
  // The hatch and pipe tunnel project above the rest of the trench.
  bottom(30.27,bed,36,53.74,62);
  bottom(53.74,bed,46.26,pipe.x,62);
  bottom(57.46,bed,36,pipe.x,46.26);
  bottom(pipe.x,bed,36,66.98,pipe.start);
  bottom(pipe.x,bed,pipe.end,66.98,62);
  bottom(53.74,4.02,36,57.46,46.26);
  bottom(pipe.x,pipe.top,pipe.start,66.98,pipe.end);
  for(const x of [53.74,57.46])panel(x,bed,36,x,4.02,46.26);
  panel(53.74,bed,46.26,57.46,4.02,46.26);
  panel(pipe.x,bed,pipe.start,pipe.x,pipe.top,pipe.end);
  for(const z of [pipe.start,pipe.end])panel(pipe.x,bed,z,66.98,pipe.top,z);

  // The water-side faces of the two bulkheads stop at the acrylic arch.
  for(const z of [36.29,61.71]){
    panel(30.27,bed,z,46,11,z);
    panel(52,bed,z,53.74,11,z);
    panel(53.74,z<40?4.02:bed,z,57.46,11,z);
    panel(57.46,bed,z,66.98,11,z);
    for(let i=0;i<48;i++){
      const a=Math.PI*i/48,b=Math.PI*(i+1)/48;
      const x=49+3*Math.cos(a),X=49+3*Math.cos(b);
      walls.face(m.background,[[x,1.1+3*Math.sin(a),z],[X,1.1+3*Math.sin(b),z],
        [X,11,z],[x,11,z]],[0,0,1]);
    }
  }
  for(const [draw,parent] of [[walls,root],[lids,roofGroup]]){
    const group=new T.Group();
    draw.build(group);
    group.traverse(o=>{o.castShadow=o.receiveShadow=false;});
    parent.add(group);
  }
}

function gallery(api,m){
  const {G:{THREE:T},root,part,world,kit,fixture}=api;
  const panes=createChasmMesher(T);
  const arc=(z,r,i)=>[49+r*Math.cos(i*Math.PI/48),1.1+r*Math.sin(i*Math.PI/48),z];
  const strip=(draw,mat,z,Z,r,R)=>{
    for(let i=0;i<48;i++){
      const u=(i+.5)*Math.PI/48;
      const n=r===R?[-Math.cos(u),-Math.sin(u),0]:[0,0,R>r?1:-1];
      draw.face(mat,[arc(z,r,i),arc(Z,R,i),arc(Z,R,i+1),arc(z,r,i+1)],n);
    }
  };
  // Concentric gaskets and the inset bolt heads sit on the flange face,
  // behind the original lip. Portals have a wider collar against the tiles.
  function flange(z,s,r,portal){
    const n=[0,0,s],radius=portal?3.134:r+.066;
    const band=(mat,a,b,q)=>{
      const face=z+s*q;
      strip(world,mat,face,face,s>0?a:b,s>0?b:a);
    };
    band(kit.rubber,r+.017,r+.035,.002);
    band(kit.silver,r+.097,r+.112,.003);
    if(portal){
      band(kit.dark,3.005,3.24,.001);
      band(kit.silver,3.186,3.209,.004);
      band(kit.cyan,3.054,3.072,.005);
      // Wrap the rear edge of the collar tightly back into the wall.
      for(let j=0;j<48;j++){
        const a=(j+.5)*Math.PI/48,t=z+s*.001;
        world.face(kit.dark,[arc(t,3.24,j),arc(t-s*.105,3.24,j),
          arc(t-s*.105,3.24,j+1),arc(t,3.24,j+1)],[Math.cos(a),Math.sin(a),0]);
      }
    }
    for(let j=1;j<24;j++){
      const angle=j*Math.PI/24;
      const [x,y]=arc(z,radius,j*2);
      function head(mat,size,q){
        const vertices=Array.from({length:6},(_,k)=>{
          const a=angle+k*Math.PI/3;
          return [x+size*Math.cos(a),y+size*Math.sin(a),z+s*q];
        });
        world.face(mat,vertices,n);
      }
      head(kit.black,portal?.038:.024,.006);
      head(kit.silver,portal?.024:.015,.01);
      if(j%4===0){
        const [a,b]=arc(z,r+.008,j*2);
        part('steel',a,b,z+s*.014,.06,.204,.034,0,0,angle);
        part('cyan',a,b,z+s*.033,.015,.136,.007,0,0,angle);
      }
    }
  }
  strip(panes,m.glass,36,62,3,3);
  panes.face(m.glass,[[69,2.55,12],[93,2.55,12],[93,8.6,12],[69,8.6,12]],[0,0,1]);
  panes.face(m.caustics,[[46,.506,34.45],[46,.506,63.55],[52,.506,63.55],[52,.506,34.45]]);
  for(const z of [36,62]){
    part('dark',49,.507,z,5.74,.014,.138);
    for(const s of [-1,1])part('silver',49,.516,z+s*.045,5.74,.008,.016);
  }
  const glass=new T.Group();panes.build(glass);
  glass.traverse(o=>{o.castShadow=o.receiveShadow=false;});
  root.add(glass);

  // Deep structural hoops alternate with narrow acrylic compression bands.
  for(let i=0;i<9;i++){
    const z=36+3.25*i,big=i%2===0,r=big?2.918:2.966,w=big?.092:.041;
    strip(world,kit.dark,z-w,z+w,r,r);
    for(const s of [-1,1]){
      const u=z+s*w;
      strip(world,kit.steel,u,u,r+(s<0?.126:0),r+(s>0?.126:0));
      strip(world,kit.silver,u-.012,u+.012,r-.005,r-.005);
      if(big)flange(u,s,r,i===0&&s>0||i===8&&s<0);
    }
    if(!big)continue;
    for(const s of [-1,1]){
      part('steel',49+s*2.953,1.24,z,.166,.294,.274);
      part('cyan',49+s*2.866,1.276,z,.011,.027,.145);
      for(const dz of [-.081,.081])part('silver',49+s*2.864,1.179,z+dz,.015,.033,.031);
    }
    fixture(49,3.94,z,0x60e4ff,1.64);
  }
  for(const s of [-1,1]){
    part('dark',49+s*2.975,1.101,49,.173,.062,26);
    part('silver',49+s*2.967,1.139,49,.147,.017,26);
    part('cyan',49+s*2.882,1.088,49,.016,.026,26);
    part('dark',49+s*2.793,.509,49,.16,.018,26);
    part('cyan',49+s*2.77,.52,49,.021,.009,26);
    for(let i=0;i<32;i++)part('silver',49+s*2.823,.521,36.41+i*.8125,.041,.008,.29);
    // Flush service panels below the acrylic. Recessed pulls repeat in
    // pairs so the thin light strip remains continuous along the wall.
    for(let i=0;i<16;i++){
      const z=36+(i+.5)*1.625;
      const front=(name,rel,y,width,height)=>part(name,49+s*rel,y,z,.012,height,width);
      front('trim',2.976,.817,1.595,.372);
      front('steel',2.965,.817,1.548,.329);
      front('dark',2.954,.853,.584,.114);
      for(let j=-1;j<=1;j++)front('silver',2.943,.852+.03*j,.52,.009);
      for(const d of [-1,1]){
        part('silver',49+s*2.951,.816,z+d*.692,.02,.198,.043);
        part('black',49+s*2.937,.816,z+d*.692,.01,.107,.026);
      }
    }
  }
  for(const x of [69,75,81,87,93]){
    part('dark',x,5.575,12,.12,6.12,.16);
    part('silver',x,5.575,12.094,.073,6.12,.034);
    part('trim',x,5.575,12.115,.026,6.12,.013);
    if(x<93)fixture(x+3,5,12.2,0x42d6ff,1.39);
  }
  for(const y of [2.55,8.6]){
    part('dark',81,y,12,24.2,.153,.272);
    part('silver',81,y,12.145,24.2,.029,.028);
    part('cyan',81,y+(y<4?.081:-.081),12.084,24.2,.022,.029);
  }
}

function circulation(T,root,m,rand){
  const paths=[];
  function add(mesh,points,speed,scale=1){
    const route=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)),true);
    // The sharks and ray cross above the vault at opposite phases. Keep
    // the same period so they don't converge after several rounds.
    const rate=speed==null?1/43:speed/route.getLength();
    mesh.scale.setScalar(scale);
    root.add(mesh);
    const tangent=new T.Vector3();
    paths.push(t=>{
      const distance=(t*rate)%1;
      route.getPointAt(distance,mesh.position);
      route.getTangentAt(distance,tangent);
      mesh.rotation.set(0,Math.atan2(-tangent.z,tangent.x),Math.asin(tangent.y),'YXZ');
    });
  }
  const shark=reefShark(T,m.shark),ray=manta(T,m.ray);
  add(shark,[[49,5.82,54.5],[41.6,4.5,53],[39.8,4.36,47],[43,4.2,41],[51,6.3,40.5],
    [57.6,7.14,45],[57.8,6.4,53],[55,6.1,55.4]],null,1.29);
  add(shark.clone(),[[41,3.65,48],[43,3.13,54],[40,3.94,57],[39.1,5.4,48],[39,6.1,41],[42,5,41]],null,.91);
  add(shark.clone(),[[83,6.62,7.92],[89,6.14,7.82],[90,6.45,4.72],[81,7.16,4.35],
    [73,6.36,4.85],[73,6.31,7.93]],.88,.97);
  add(ray,[[50,5.44,44],[42,6.8,43],[40,7.9,48],[46,8.3,54],[56,8.27,53],[57,7.39,45]]);
  add(ray.clone(),[[56,3.54,54],[59,5.12,51],[60,5.28,56],[55.44,4.07,57.22]],.61,.75);
  const fish=(n,c,t,p,v=.53,k=1)=>add(school(T,m.shoal,rand,n,c,t),p,v,k);
  fish(28,0xc5efff,0x5694b0,[[43,5.2,55],[40,6,49],[43,7,42],[49,8.5,46],[50,7.9,54]],.8);
  fish(23,0xf5c443,0xffb11a,[[55,4.56,50],[57,3.87,55],[59,4.72,53],[59,5.4,50]],.61,.78);
  fish(26,0xa4e0fa,0x79b7c6,[[50,7.74,57],[54,8.1,53],[52,8.4,45],[46,7.6,44],[45,7.1,52]],.74,.86);
  fish(17,0x339ceb,0xffe64d,[[42,3.74,42],[41,3.54,46],[39.8,4.25,51],[40.1,4.6,43]],.43,.76);
  fish(22,0xffad20,0xffef51,[[75.5,5.37,9.36],[79,5.35,8.43],[72,5.55,8.12],[71.6,5.4,9.33]],.41,.71);
  fish(16,0x4881fb,0xffbc23,[[87,5.32,9.71],[90.7,5.87,8.66],[86,5.71,8.43],[82,5.51,9.06]],.64,.86);
  fish(30,0xa3e5ff,0x75b8ed,[[79,7.61,5.57],[89,7.62,5.63],[88,7.82,8.65],[74,7.52,8.4]],.8,.78);
  return t=>paths.forEach(move=>move(t));
}

function aerators(T,root,uniforms,rand){
  const points=[],seeds=[];
  for(const [x,y,z] of [[43.5,1.7,42],[43,1.43,51],[44.1,1.68,57.7],[55.5,1.83,49],
    [55.7,1.5,56.6],[71,3.3,9],[78,3.09,9.45],[85,3.13,8.5],[91,3.08,9.26]]){
    for(let i=0;i<75;i++){
      points.push(x,y,z);
      seeds.push(rand(),rand(),rand());
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
  geo.setAttribute('seed',new T.Float32BufferAttribute(seeds,3));
  geo.computeBoundingSphere();
  geo.boundingSphere.radius+=10;
  const mat=new T.ShaderMaterial({
    uniforms,name:'abyss-aeration',transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      uniform float tide;
      attribute vec3 seed;
      varying float light;
      void main(){
        float age=fract(seed.x+tide*(.044+.046*seed.y));
        vec3 p=position;
        p.y=mix(p.y,p.z<20.?9.85:10.92,age);
        p.xz+=(seed.yz-.5)*(.36+age*.98)+.094*sin(3.*p.y+vec2(1.,2.)*tide+seed.zy);
        vec4 eye=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*eye;
        gl_PointSize=clamp((13.+47.*seed.z*seed.z)/max(1.,-eye.z),1.,13.);
        light=(.32+.67*seed.z)*smoothstep(.0,.17,age)*(1.-smoothstep(.78,1.,age));
      }`,
    fragmentShader:`
      varying float light;
      void main(){
        vec2 v=gl_PointCoord*2.-1.;
        float rim=smoothstep(.35,.64,length(v))*(1.-smoothstep(.64,.98,length(v)));
        gl_FragColor=vec4(.5,.88,.95,rim*light*(.53-.39*v.y));`+finish
  });
  root.add(new T.Points(geo,mat));
}

export function ocean(api){
  const {G:{THREE:T},root,roofGroup,chop}=api;
  let seed=21998;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const m=materials(T,chop);
  tankShell(T,root,roofGroup,m);
  gallery(api,m);
  // Keep the shoals and original reef independent of the fine growth seed.
  let spawn=1307;
  const sprout=()=>((spawn=Math.imul(spawn,1664525)+1013904223>>>0)/4294967296);
  m.fans.uniforms.colonies={value:colonyAtlas(T,sprout)};
  for(const restaurant of [false,true]){
    const rocks=[];
    root.add(shelf(T,m.reef,rand,restaurant,rocks,sprout),colonies(T,m.fans,sprout,rocks,restaurant));
  }
  aerators(T,root,m.uniforms,rand);
  const move=circulation(T,root,m,rand);
  move(0);
  return dt=>{
    if(Number.isFinite(dt)&&dt>0){
      m.uniforms.tide.value+=dt;
      move(m.uniforms.tide.value);
    }
  };
}
