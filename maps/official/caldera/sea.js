import { Mn, en } from '../../../engine/world.js';
import { bastionChop } from '../../shared/bastion-sea.js';
import { createLaunches } from '../../shared/launches.js';

export const seaLevel=-3.9;
const boats=[[42.1,103.5,1.52],[54.1,104.8,1.64],[60.1,102.9,1.47]];

// Build a mask from the intersection of the sculpted rock, quay and sea.
// The red channel follows rock and the green channel follows the harbor works.
// Blue adds contact shadows beneath the moored boats.
function surfChart(T,bank,piers) {
  const n=640,texels=4,pixels=new Uint8Array(4*n*n);
  function mark(x,z,r,channel) {
    const u=(x+24)*texels,v=(z+24)*texels,radius=r*texels;
    for(let j=Math.max(0,Math.ceil(v-radius));j<Math.min(n,v+radius);j++){
      for(let i=Math.max(0,Math.ceil(u-radius));i<Math.min(n,u+radius);i++) {
        const d=((i-u)**2+(j-v)**2)/(radius*radius);
        if(d>=1) continue;
        const k=4*(i+n*j)+channel;
        pixels[k]=Math.max(pixels[k],255*(1-d));
      }
    }
  }
  function line(x,z,u,v,channel) {
    const steps=Math.max(1,Math.ceil(3*Math.hypot(u-x,v-z)));
    for(let i=0;i<=steps;i++) mark(x+(u-x)*i/steps,z+(v-z)*i/steps,channel?1.34:2.48,channel);
  }
  for(let i=0;i<bank.count;i+=3) {
    const above=k=>bank.getY(k)>seaLevel;
    if(above(i)===above(i+1)&&above(i)===above(i+2)) continue;
    const ends=[];
    for(let j=0;j<3;j++) {
      const a=i+j,b=i+(j+1)%3;
      if(above(a)===above(b)) continue;
      const t=(seaLevel-bank.getY(a))/(bank.getY(b)-bank.getY(a));
      ends.push(bank.getX(a)+(bank.getX(b)-bank.getX(a))*t,
        bank.getZ(a)+(bank.getZ(b)-bank.getZ(a))*t);
    }
    line(...ends,0);
  }
  for(const [x,z,u,v] of piers) {
    line(x,z,x,v,1);line(x,v,u,v,1);line(u,v,u,z,1);line(u,z,x,z,1);
  }
  for(const [x,z,yaw] of boats)for(let t=-2.89;t<3;t+=.23)
    mark(x+t*Math.cos(yaw),z-t*Math.sin(yaw),1.01-.52*(t/3)**2,2);
  const map=new T.DataTexture(pixels,n,n);
  map.name='caldera-breakers';
  map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;
  map.generateMipmaps=true;map.needsUpdate=true;
  return map;
}

// The outer swell falls away under the lee of the quay. In the marina the
// hulls ride their own short-period chop, like the launches on Gorge.
export function createSea(G,root,kit,climate,bank,piers) {
  const T=G.THREE,clock={value:0},storm=climate.weather==='rainstorm';
  const speed=storm?1.47:climate.weather==='summer'?.47:1;
  const geometry=new T.PlaneGeometry(2,2,112,112);
  geometry.rotateX(-Math.PI/2);
  const points=geometry.attributes.position;
  const stretch=v=>v*91+Math.sign(v)*Math.pow(Math.max(0,Math.abs(v)-.79)/.21,3)*530;
  for(let i=0;i<points.count;i++)points.setXYZ(i,50+stretch(points.getX(i)),seaLevel,50+stretch(points.getZ(i)));
  geometry.computeBoundingSphere();
  const material=new T.ShaderMaterial({
    uniforms:{clock,day:{value:climate.daylight},speed:{value:speed},storm:{value:Number(storm)},
      sky:{value:en.horizonAway},zenith:{value:en.zenith},key:{value:Mn.dir},sun:{value:Mn.color},
      sheet:G.render.sky.material.uniforms.uBasiliqueSheet,
      map:{value:surfChart(T,bank,piers)},chop:{value:bastionChop(T)}},
    vertexShader:`
      uniform float clock,speed;
      varying vec3 at,swell;
      void main(){
        at=position;
        vec2 p=at.xz;
        float lee=smoothstep(11.,26.,length((p-vec2(50.,100.))*vec2(1.,1.58)));
        vec3 a=vec3(.47,-.32,.122),b=vec3(.26,.78,.067),c=vec3(.14,.14,.093);
        vec3 phase=vec3(dot(a.xy,p),dot(b.xy,p),dot(c.xy,p))-clock*vec3(2.362,2.84,1.394);
        vec3 amplitude=vec3(a.z,b.z,c.z)*speed*lee;
        vec3 slope=cos(phase)*amplitude;
        swell=vec3(a.xy*slope.x+b.xy*slope.y+c.xy*slope.z,dot(amplitude,sin(phase)));
        at.y+=swell.z;
        gl_Position=projectionMatrix*viewMatrix*vec4(at,1.);
      }`,
    fragmentShader:`
      uniform sampler2D map,chop;
      uniform float clock,speed,storm,day,sheet;
      uniform vec3 sky,zenith,key,sun;
      varying vec3 at,swell;
      void main(){
        vec2 p=at.xz;
        vec2 wind=vec2(.88,-.31)*clock*speed;
        vec4 sea=texture2D(chop,(p-wind)*vec2(.034,.021));
        vec2 q=p+sea.rg-.5;
        vec4 curl=texture2D(chop,(mat2(.8,.6,-.6,.8)*q-.63*wind)*vec2(.098,.067));
        vec4 ripple=texture2D(chop,(q-.28*wind)*vec2(.27,.14));
        vec2 gradient=swell.xy+(.67+.43*speed)*(.26*(sea.rg-.5)+.24*(curl.rg-.5)+.15*(ripple.rg-.5));
        vec3 shore=texture2D(map,(p+24.+.57*gradient)/160.).rgb;
        vec3 eye=cameraPosition-at;
        float dist=length(eye);
        eye/=max(.01,dist);
        vec3 n=normalize(vec3(-gradient.x,1.,-gradient.y));
        float facing=pow(1.-clamp(dot(n,eye),0.,1.),3.5);
        float streak=.49*sea.b+.35*curl.b+.16*ripple.b;
        float shoal=1.-smoothstep(14.,70.,length(p-vec2(43.,54.))-31.+27.*(sea.b-.5));
        vec3 lagoon=mix(vec3(.004,.029,.071),vec3(.006,.154,.164),shoal*(.52+.64*streak));
        vec3 base=mix(vec3(.003,.013,.031),lagoon,day)*(.61+.79*streak+.55*swell.z);
        base*=1.-.47*storm;
        vec3 reflected=mix(zenith,sky,.42+.37*facing+.18*streak);
        vec3 water=mix(base,reflected,.035+.40*facing);
        float shine=clamp(dot(n,normalize(eye+key)),0.,1.);
        water+=sun*(pow(shine,340.)+.064*pow(shine,34.))*(.13+2.12*day)*(1.-.88*storm);
        float fringe=max(shore.r,shore.g);
        float wash=.51*curl.a+.35*ripple.a+.64*smoothstep(.45,.83,curl.b);
        float surge=.25*sin(clock*1.43+p.x*.48-p.y*.37)+.22*sea.b+.13*storm;
        float foam=smoothstep(.46,.99,shore.r+.27*(wash-.5)+surge)*wash;
        foam+=.38*fringe*fringe*fringe*ripple.b;
        foam+=.46*smoothstep(.23,.41,swell.z+.18*(sea.b-.5))*curl.a;
        water*=1.-.44*fringe;
        water=mix(water,mix(sky*.55,vec3(.63,.81,.82),day),min(.94,foam));
        water*=1.-.75*shore.b;
        water+=vec3(.12,.17,.21)*sheet*(.32+facing)*(.70+.5*streak);
        water=mix(water,sky*.89,smoothstep(97.,302.,dist));
        gl_FragColor=vec4(water,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const sea=new T.Mesh(geometry,material);
  sea.name='caldera-aegean';
  root.add(sea);
  const move=createLaunches(T,root,kit,'caldera',seaLevel,boats);
  return dt=>{
    if(!Number.isFinite(dt))return;
    clock.value+=dt;
    move(clock.value*(.68+.32*speed));
  };
}
