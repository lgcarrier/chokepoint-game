import { sandstonePalmCrown } from '../../shared/sandstone-palms.js';
import { createMasonryFinish } from '../../shared/masonry-finishes.js';
import { createChasmMesher } from '../../shared/chasm-art.js';

const pool=-1.05;
const cascades=[
  // Lip, width, horizontal launch speed. The stream begins inside its rock shelf.
  {x:26.2,y:6.75,z:51,width:3.9,v:-2.08},
  {x:7.65,y:5.15,z:72,width:3.15,v:2.15},
  {x:7.1,y:3.85,z:45,width:1.84,v:1.94},
];
const tau=Math.PI*2;
function seeded(seed){
  return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
}

// Reuse the spectral chop field from Bastion. The second coordinate on the
// curtain is flight time, so a broken strand accelerates as it leaves the lip.
function river(T,root,chop,rand){
  const clock={value:0},impacts=[],jets=[],coords=[],faces=[],mist=[],phases=[],corners=[],indices=[];
  const scatter=seeded(4170);
  for(const {x,y,z,width,v} of cascades){
    const flight=Math.sqrt((y-pool+.18)/4.905);
    impacts.push(new T.Vector3(x+v*flight,z,width*.5));
    for(let j=0;j<=15;j++)for(let i=0;i<=20;i++){
      const t=j*flight/15,u=i/10-1,n=jets.length/3;
      const stream=.91+.055*Math.sin(i*1.3)+.065*Math.cos(i*2.8);
      jets.push(x+v*t*stream,y-4.905*t*t+.086*Math.cos(i*4),z+.5*width*u*(1+.08*t));
      coords.push(u,t);
      if(i&&j)faces.push(n-22,n-21,n,n-22,n,n-1);
    }
    // The smallest spray breaks forward in ballistic arcs from the
    // turbulent centre. Larger, slower vapour drifts up the cataract.
    for(let j=0;j<194;j++){
      const sample=j<34?rand:scatter;
      const i=mist.length/3,p=sample(),zz=z+(sample()-.5)*width,dx=v*(.88+sample()*.26);
      const r=j<24?.28+sample()*.65:j<34?1.15+sample():.013+.049*sample();
      for(const [u,w] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
        mist.push(x+dx*flight,pool,zz);
        phases.push(p,r,dx);
        corners.push(u,w);
      }
      indices.push(i,i+1,i+2,i,i+2,i+3);
    }
  }
  const field=(a,n)=>new T.Float32BufferAttribute(a,n);
  function water(name,g,options) {
    const material=new T.ShaderMaterial({uniforms:{chop:{value:chop},clock,impacts:{value:impacts}},...options});
    const mesh=new T.Mesh(g,material);
    mesh.name='Abyss '+name;
    root.add(mesh);
  }
  const output=`
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;
  const surface=new T.PlaneGeometry(26,50);
  surface.rotateX(-Math.PI/2).translate(17,pool,61);
  water('rainforest stream',surface,{
    vertexShader:`
      varying vec3 point;
      void main(){
        point=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform float clock;
      uniform sampler2D chop;
      uniform vec3 impacts[3];
      varying vec3 point;
      void main(){
        vec2 p=point.xz;
        vec4 a=texture2D(chop,p*.137+clock*vec2(.016,-.026));
        vec4 b=texture2D(chop,p.yx*.293-clock*vec2(.043,.015)+a.rg*.046);
        vec4 c=texture2D(chop,p*.61+clock*vec2(-.029,.011)+b.rg*.044);
        float ripple=0.,turbulence=0.;
        for(int i=0;i<3;i++){
          vec2 d=abs(p-impacts[i].xy);
          d.y=max(0.,d.y-impacts[i].z*.85);
          float dist=length(d);
          float reach=max(0.,1.-dist*.25);
          ripple+=reach*sin(14.*dist-5.*clock+6.*a.b);
          turbulence+=reach*reach;
        }
        vec2 grad=a.rg+.64*b.rg+.41*c.rg-1.025;
        vec3 N=normalize(vec3(.34*grad.x+.073*ripple,1.,.4*grad.y));
        vec3 ray=reflect(normalize(point-cameraPosition),N);
        vec3 shade=mix(vec3(.003,.025,.022),vec3(.012,.214,.16),.53*a.b+.47*b.b);
        vec2 sky=p+ray.xz*(12.9/max(ray.y,.13));
        float window=smoothstep(0.,.7,min(11.-abs(sky.x-17.),24.-abs(sky.y-61.)));
        float sun=smoothstep(.81,.997,dot(ray,normalize(vec3(-.39,.77,-.48))));
        vec3 reflected=mix(vec3(.009,.031,.043),vec3(.045,.25,.45)+sun*vec3(.27,.61,.86),window);
        shade=mix(shade,reflected,.34+.46*pow(1.-max(0.,ray.y),2.));
        float edge=smoothstep(.46,1.21,turbulence*.76+.34*b.b+.28*c.b+.29*c.a+.19*b.a);
        shade+=vec3(.026,.23,.27)*turbulence;
        gl_FragColor=vec4(mix(shade,vec3(.56,.89,.91),edge*edge),1.);
    `+output
  });
  const sheet=new T.BufferGeometry();
  sheet.setAttribute('position',field(jets,3));sheet.setAttribute('uv',field(coords,2));sheet.setIndex(faces);
  water('tumbling cascades',sheet,{
    side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true,
    vertexShader:`
      varying vec2 flow;
      uniform float clock;
      uniform sampler2D chop;
      void main(){
        flow=uv;
        vec3 p=position;
        float wave=texture2D(chop,vec2(uv.x,.54*(uv.y-clock))).b-.5;
        p.x+=wave*.32*uv.y;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      uniform sampler2D chop;
      uniform float clock;
      varying vec2 flow;
      void main(){
        vec2 f=flow-vec2(0.,clock);
        vec4 pulse=texture2D(chop,f*vec2(.42,.53));
        vec4 foam=texture2D(chop,f*vec2(.81,.91)+pulse.rg*.081);
        f.x+=.032*(foam.b-.5)+.049*(pulse.b-.5);
        vec4 mantle=texture2D(chop,f*vec2(1.28,.24));
        vec4 strands=texture2D(chop,f*vec2(4.2,1.52)+foam.rg*.054);
        float spray=smoothstep(.67,.98,abs(f.x))+.18*flow.y;
        float core=.21*pulse.b+.43*mantle.b+.12*foam.b+.24*strands.b;
        float edge=1.-smoothstep(.56,.99,abs(f.x));
        float rivulet=smoothstep(.08,.91,strands.b+.17*foam.a);
        float density=smoothstep(.06,.67,core+.18*edge-.26*spray+.17*rivulet);
        density*=.61+.39*rivulet;
        float air=smoothstep(.16,.94,core+.087*spray+.088*flow.y+.075*foam.a+.08*strands.a);
        // Foam separates into faster filaments near the foot. Keep a few
        // clear channels, so the rock and spray read through the curtain.
        vec4 streak=texture2D(chop,f*vec2(7.2,1.64)+.064*strands.rg);
        float split=smoothstep(.17,.74,streak.b+.24*mantle.b);
        density*=mix(.47,1.,split)*smoothstep(.02,.29,1.-abs(f.x)+.13*foam.b);
        vec3 color=mix(vec3(.015,.17,.21),vec3(.58,1.,1.06),air*air);
        color+=vec3(.23,.29,.31)*streak.a*split;
        gl_FragColor=vec4(color,density*(.64+.27*air));
    `+output
  });
  const clouds=new T.BufferGeometry();
  clouds.setAttribute('position',field(mist,3));clouds.setAttribute('phase',field(phases,3));
  clouds.setAttribute('uv',field(corners,2));clouds.setIndex(indices);
  water('cascade spray',clouds,{
    transparent:true,depthWrite:false,
    vertexShader:`
      attribute vec3 phase;
      uniform float clock;
      varying vec2 offset,grain;
      varying float opacity;
      void main(){
        float slow=step(1.,phase.y),drop=1.-step(.1,phase.y);
        float age=fract(phase.x+clock*(1.+.14*sin(phase.x*16.))*mix(.81,.3,slow));
        vec3 source=position;
        source.y+=age*mix((4.6+drop*(3.+3.*sin(phase.x*25.)))*(1.-age),2.1,slow);
        source.x+=phase.z*age*.84;
        source.z+=drop*sin(phase.x*162.)*.62*age;
        vec4 p=modelViewMatrix*vec4(source,1.);
        p.xy+=uv*phase.y*(.51+.56*age);
        offset=uv;
        grain=uv*.21+vec2(phase.x,phase.x-age*.23);
        opacity=sin(age*3.14159)*(mix(.38,.14,slow)+drop);
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      uniform sampler2D chop;
      varying vec2 offset,grain;
      varying float opacity;
      void main(){
        float spray=texture2D(chop,grain).b+.27*texture2D(chop,grain*2.5).b;
        float mask=1.-smoothstep(.08,1.,dot(offset,offset));
        gl_FragColor=vec4(.42,.9,.91,opacity*mask*spray);
    `+output
  });
  return dt=>{clock.value+=dt;};
}

// Tall, folded leaves and small heliconias share a detailed vein chart.
// The upper half of the leaf is waxier and the folds catch the canopy lights.
function leafMaterial(T,rand){
  const canvas=document.createElement('canvas');
  canvas.width=512;canvas.height=1024;
  const c=canvas.getContext('2d'),gradient=c.createLinearGradient(0,0,512,96);
  for(const [t,color] of [[0,'#568551'],[.43,'#659b49'],[.52,'#99c557'],[.53,'#347044'],[1,'#7caa42']])
    gradient.addColorStop(t,color);
  c.fillStyle=gradient;c.fillRect(0,0,512,1024);
  for(let j=0;j<112;j++)for(const side of [-1,1]){
    const y=141+j*9+rand()*4;
    c.beginPath();c.moveTo(256,y);
    c.bezierCurveTo(256+side*88,y-52,256+side*159,y-126,256+side*259,y-156+rand()*14);
    c.lineWidth=j%9?1+rand()*2:4;
    c.strokeStyle=j%9?'rgba(202,231,128,.37)':'rgba(18,60,23,.52)';c.stroke();
  }
  c.fillStyle='#bdcc77';c.fillRect(254,0,5,1024);
  for(let j=0;j<4500;j++){
    c.fillStyle=j%3?'rgba(39,71,22,.17)':'rgba(235,222,87,.18)';
    c.fillRect(rand()*512,rand()*1024,rand()*6,rand()*4);
  }
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  return new T.MeshStandardMaterial({name:'Abyss elephant ears',map,side:T.DoubleSide,vertexColors:true,
    roughness:.43,bumpMap:map,bumpScale:.009,emissiveMap:map,emissive:0x44594c});
}

// Two cutouts in a single chart, each rooted at the foot of its half.
// Keep the fine pinnae and orchid petals resolvable from the bridge,
// and bend the whole frond over its actual rock shelf or tree trunk.
function botanicalChart(T){
  const rand=seeded(173);
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=1024;
  const c=canvas.getContext('2d');
  function stem(x,y,X,Y,w,ink){
    c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.strokeStyle=ink;c.lineWidth=w;c.stroke();
  }
  stem(256,1024,256,58,9,'#789939');
  stem(259,1024,259,58,3,'#d3d76e');
  for(let j=0;j<30;j++)for(const sign of [-1,1]){
    const f=j/30,h=896-27*j+sign*7;
    const extent=(208-117*f**3)*(.94+rand()*.12)*Math.min(1,.44+j*.24);
    c.save();c.translate(256,h);c.scale(sign*extent/200,1);
    c.transform(1,-.19-.42*f,0,1,0,0);
    const tint=c.createLinearGradient(0,0,200,0);
    tint.addColorStop(0,'#265938');tint.addColorStop(.55,sign===1?'#699d32':'#3b8b44');
    tint.addColorStop(1,j%4?'#c5d957':'#92c550');
    c.beginPath();c.moveTo(-4,0);c.bezierCurveTo(65,-28,134,-32,200,12);
    c.quadraticCurveTo(166,-1,143,0);
    for(let k=6;k>=1;k--){
      c.lineTo(k*20+8,7);c.lineTo(k*20-1,2);c.lineTo(k*20,8);
    }
    c.closePath();c.fillStyle=tint;c.fill();
    stem(0,0,140,-11,2,'rgba(245,244,147,.63)');
    c.restore();
  }
  // Cascading raceme, with translucent petals around a deep red lip.
  stem(768,1024,768,82,17,'#84af46');
  for(let i=0;i<8;i++){
    const s=i%2?1:-1,x=768+s*(71+rand()*40),y=740-86*i;
    stem(768,y+82,x,y,15,'#6da146');
    c.save();c.translate(x,y);c.rotate(s*.34);
    const r=1-i*.054;c.scale(r,r);
    const tint=c.createRadialGradient(0,0,0,0,0,103);
    tint.addColorStop(0,'#a01c58');tint.addColorStop(.5,'#ff618f');tint.addColorStop(1,'#ffd7d9');
    for(let j=0;j<5;j++){
      c.rotate(tau/5);c.beginPath();c.moveTo(0,0);
      c.bezierCurveTo(-65,-58,-38,-93,0,-103);
      c.bezierCurveTo(38,-93,65,-58,0,0);
      c.fillStyle=tint;c.fill();stem(0,0,0,-73,3,'rgba(168,28,51,.31)');
    }
    c.beginPath();c.ellipse(0,19,28,35,0,0,tau);c.fillStyle='#9e194a';c.fill();
    c.beginPath();c.ellipse(0,8,17,15,0,0,tau);c.fillStyle='#ffcb4a';c.fill();
    c.restore();
  }
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  return new T.MeshStandardMaterial({name:'Abyss ferns and orchids',map,alphaTest:.38,
    side:T.DoubleSide,emissiveMap:map,emissive:0x4b5341,vertexColors:true,roughness:.49});
}

function frond(draw,mat,x,y,z,angle,span,rise,drop,w,shade,bloom=false){
  const dx=Math.cos(angle),dz=Math.sin(angle),u=bloom?.75:.25;
  function blade(t,side){
    const l=span*t,v=w*(side+.21*Math.sin(4*t));
    return [x+dx*l+dz*v,y+rise*t-drop*t*t,z+dz*l-dx*v];
  }
  for(let i=0;i<3;i++){
    const a=i/3,b=(i+1)/3;
    draw.face(mat,[blade(a,-1),blade(a,1),blade(b,1),blade(b,-1)],[0,1,0],
      shade*(.65+.45*b),[[u-.249,a],[u+.249,a],[u+.249,b],[u-.249,b]]);
  }
}

// Use the same plant drawings in the specimen labels at the lab entrance.
function herbarium(T,world,kit,botany){
  const page=document.createElement('canvas');
  page.width=1024;page.height=640;
  const c=page.getContext('2d');
  for(const [i,species] of ['Fougères','Orchidées'].entries()){
    c.save();c.translate(i*512,0);
    c.fillStyle='#082d36';c.fillRect(0,0,512,640);
    c.strokeStyle='#78beab';c.lineWidth=2;c.strokeRect(20,20,472,600);
    c.fillStyle='#aed6b5';c.font='bold 21px Arial';c.fillText('A B Y S S      /      H E R B I E R',43,67);
    c.fillStyle='#ffbd69';c.fillText('0'+(i+1),438,67);
    c.fillStyle=i?'#246960':'#0f5e62';
    c.beginPath();c.arc(256,300,194,0,tau);c.fill();
    for(let k=-1;k<=1;k++){
      c.save();c.translate(256,486);c.rotate(k*(i?.35:.49));
      const h=k?317:394;
      c.drawImage(botany.map.image,i*512,0,512,1024,-h*.25,-h,h*.5,h);
      c.restore();
    }
    c.fillStyle='#f7e9cc';c.font='bold 54px Arial';c.textAlign='center';c.fillText(species,256,576);
    c.restore();
  }
  const map=new T.CanvasTexture(page);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  const mat=new T.MeshBasicMaterial({map,name:'Abyss herbarium'});
  for(const [i,x] of [14.66,21.325].entries()){
    const u=.5*i+.003,v=.5*i+.497,z=36.317;
    world.box(kit.trim,x-.93,3.59,36.21,x+.93,5.92,36.31);
    world.face(mat,[[x-.89,3.64,z],[x+.89,3.64,z],[x+.89,5.87,z],[x-.89,5.87,z]],
      [0,0,1],1,[[u,.005],[v,.005],[v,.995],[u,.995]]);
  }
}

function jungle({G,root,world,kit,fixture,layout},rand,chop,botany){
  const T=G.THREE;
  const growth=seeded(2691);
  const cliff=createMasonryFinish(T,'sandstone',true);
  // The sandstone recipe supplies a slate grain. Wetness darkens the foot
  // of each bed, moss favours the upper ledges above the splash line.
  cliff.name='Abyss mossy basalt';cliff.color.setRGB(.48,.64,1.02);
  cliff.customProgramCacheKey=()=>'abyss-moss';
  cliff.onBeforeCompile=s=>{
    s.uniforms.basinNoise={value:chop};
    s.vertexShader='varying vec3 rockPoint;\n'+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nrockPoint=position;');
    s.fragmentShader='varying vec3 rockPoint; uniform sampler2D basinNoise;\n'+s.fragmentShader.replace(
      '#include <map_fragment>',`#include <map_fragment>
      vec3 p=rockPoint;
      vec2 stoneCoord=vec2(p.x-p.z*.81,p.y+p.z*.21+p.x*.12);
      float erosion=texture2D(basinNoise,stoneCoord*vec2(.096,.28)).b;
      float moss=texture2D(basinNoise,p.xz*.162+p.yy*.083).b+.36*erosion;
      float vein=texture2D(basinNoise,stoneCoord*vec2(.33,2.3)+erosion*.3).b;
      vec4 grain=texture2D(basinNoise,stoneCoord*1.87+vein*.037);
      float seam=abs(fract(stoneCoord.y*1.32+.51*erosion+.14*vein)-.5);
      diffuseColor.rgb*=mix(vec3(.63,.67,.82),vec3(1.44,1.11,1.02),smoothstep(.2,.81,erosion));
      diffuseColor.rgb*=.24+.41*vein+.19*grain.b+.32*smoothstep(.01,.077,seam);
      float broad=dot(normalize(cross(dFdx(p),dFdy(p))),vec3(0.,1.,0.));
      float velvet=smoothstep(.91,1.11,moss+.29*broad+.21*grain.b+.09*vein);
      diffuseColor.rgb*=mix(vec3(1.),vec3(.49,1.22,.39),velvet);
      float seep=smoothstep(.39,.87,erosion+.14*grain.b)*(1.-velvet);
      diffuseColor.rgb*=1.-.38*seep;
      diffuseColor.rgb*=.37+.63*smoothstep(-1.08,-.32,p.y+.21*erosion);
      `).replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      roughnessFactor=mix(roughnessFactor,.27,seep);
      `);
  };
  const leaf=leafMaterial(T,rand);
  const stalk=new T.MeshStandardMaterial({name:'Abyss vine',side:T.DoubleSide,color:0x5c7433,vertexColors:true});
  const flower=new T.MeshStandardMaterial({name:'Abyss heliconia',color:0xff5f12,emissive:0x651502,
    vertexColors:true,side:T.DoubleSide,roughness:.48});
  const {beam,face}=world;
  // Foliage and loose stone stay behind the outer face of each handrail.
  const deck=layout.slabs.filter(s=>s.material==='wood').map(({min,max})=>[min[0],min[2],max[0],max[2]]);
  for(const r of layout.ramps)if(r.kind==='garden')deck.push([r.x,r.z,r.X,r.Z]);
  function edge(x,z){
    let r=Math.min(x-4,30-x,z-36,86-z);
    for(const [a,b,c,d] of deck)
      r=Math.min(r,Math.hypot(Math.max(0,a-x,x-c),Math.max(0,b-z,z-d)));
    return r;
  }
  function tuft(x,y,z,r,bloom=false){
    const phase=rand()*tau;
    for(let i=0;i<10;i++){
      const a=phase+i*2.4,dx=Math.cos(a),dz=Math.sin(a),rise=r*(.68+.42*rand()+i*.079);
      const length=r*(.64+rand()*.35-i*.04),w=r*(.088+rand()*.125),lean=.04*(rand()-.5);
      function p(t,side){
        const u=length*t*(.5+.5*t),v=w*side*Math.sin(Math.PI*t)**.62+lean*t;
        return [x+dx*u-dz*v,y+rise*(1.5*t-.98*t*t)-Math.abs(v)*.72,z+dz*u+dx*v];
      }
      for(let j=0;j<4;j++){
        const s=j/4,t=(j+1)/4;
        for(const side of [-1,1]){
          const points=[p(s,0),p(t,0),p(t,side),p(s,side)];
          const uv=[[.5,s],[.5,t],[.5+.5*side,t],[.5+.5*side,s]];
          if(j===3){points.splice(2,1);uv.splice(2,1);}
          if(j===0){points.pop();uv.pop();}
          face(leaf,points,[0,1,0],(.26+s*.72+i*.044)*(side===1?.87:1.08),uv);
        }
      }
    }
    const radius=Math.min(r,edge(x,z)*.88);
    if(radius>.46){
      for(let i=0;i<6;i++){
        const a=phase+i*2.4,l=radius*(.69+.27*growth());
        frond(world,botany,x,y,z,a,l,1.76*l,1.52*l,.225*l,.64+.69*growth());
      }
    }
    if(!bloom)return;
    beam(stalk,[x,y,z],[x,y+1.27*r,z],.018,.018,3);
    for(let j=0;j<7;j++){
      const a=phase+Math.PI*j,dx=Math.cos(a)*r,dz=Math.sin(a)*r;
      const h=y+r*(.71+j*.09),base=[x,h,z],tip=[x+dx*.23,h+r*(.135+j*.011),z+dz*.23];
      const left=[x+dx*.11-dz*.06,h+.04*r,z+dz*.11+dx*.06];
      const right=[x+dx*.11+dz*.06,h+.04*r,z+dz*.11-dx*.06];
      const top=[x+dx*.08,h+r*.13,z+dz*.08];
      const ridge=[x+dx*.15,h+r*.12,z+dz*.15];
      face(flower,[base,left,ridge,top],[0,1,0],.64);face(flower,[base,right,ridge,top],[0,1,0],.37);
      face(flower,[base,left,right],[0,1,0],.26);face(flower,[left,tip,right],[0,1,0],.46);
      face(flower,[ridge,tip,right]);face(flower,[ridge,tip,left],[0,1,0],1.42);
    }
  }
  const ledges=[];
  function rock(x,z,y,h,rx,rz,shelf=false){
    const count=7,phase=rand()*.9;
    const offsets=Array.from({length:count},(_,j)=>{
      const a=phase+tau*j/count;
      return [rx*Math.cos(a)*(.9+.16*rand()),rz*Math.sin(a)*(.9+.16*rand())];
    });
    // Break up taller outcrops with a series of leaning scarps. Each
    // overhang and undercut shares a rim with the next bed of rock.
    const beds=[[0,.81],[.46,1],[.86,.92],[1,.7]];
    if(h>4.6&&!shelf){
      beds.splice(1,0,[.32,.94],[.4,.78]);
      beds.splice(4,0,[.62,.93],[.68,.755],[.72,.96]);
    }
    let last;
    for(const [t,r] of beds){
      const secondary=t!==0&&t!==.46&&t!==.86&&t!==1;
      const ring=offsets.map(([u,v],j)=>{
        const radius=h>4.6?r*(.78+.23*growth()):r;
        const rise=secondary?growth()*.034:rand()*.058;
        const tilt=h>4.6&&t<1?.051*Math.sin(j*1.77+phase*9):0;
        return [x+u*radius,y+h*(t-rise+tilt),z+v*radius];
      });
      if(last)for(let j=0;j<count;j++){
        const k=(j+1)%count;
        const shade=(.36+.56*t+(secondary?growth():rand())*.17)*(secondary&&r>.94?.42:1);
        const hint=[offsets[j][0]+offsets[k][0],0,offsets[j][1]+offsets[k][1]];
        face(cliff,[last[j],ring[j],ring[k]],hint,shade);
        face(cliff,[last[j],ring[k],last[k]],hint,shade);
      }
      last=ring;
    }
    const crown=Math.min(...last.map(p=>p[1]));
    face(cliff,last,[0,1,0]);
    if(h>4.6)ledges.push({x,z,crown,rx,rz});
    return crown-.045;
  }
  for(const {x,y,z,width,v} of cascades){
    const sign=Math.sign(v);
    const shelf=x-sign*1.05;
    // The smooth face scoured by the jet should not show a stepped
    // horizontal shadow in the transparent core of the waterfall.
    rock(shelf,z,-2,y+2.03,1.94,width*.89,true);
    // A stone lip behind the stream closes the source from high approaches.
    beam(cliff,[shelf,y-.15,z-width*.55],[shelf,y-.15,z+width*.55],1.08,.18);
    for(const side of [-1,1]){
      const Z=z+side*width*.81,X=x-sign*.5,high=y+.63+rand()*1.36;
      const crest=rock(X,Z,-2,high+2,1.78,width*.46);
      const foot=rock(X+sign*1.14,Z+side*.66,-2,high*.42+2,1.55,1.47);
      tuft(X,crest,Z,1.2);
      tuft(X+sign*1.07,foot,Z+side*.66,1.22,true);
    }
    fixture(x+2*v/3,.36,z,0x66dbed,1.56);
    fixture(x+v*.61,y,z,0x7eeaf8,1.3);
  }
  // Serrated outcrops around the retaining wall, with smaller detached
  // islands and two scales of ground cover catching the low garden lamps.
  function bank(x,z){
    const r=Math.min(1.55,edge(x,z)*.88);
    if(r<.48||cascades.some(f=>Math.abs(f.z-z)<f.width*1.1&&Math.abs(x-f.x)<3.6))return;
    const high=Math.min(7.36,r*(2.77+1.22*Math.cos(.42*z)+1.24*rand()));
    const crest=rock(x,z,-2,high+2,r,r);
    tuft(x,crest,z,Math.min(r,1.46),rand()<.25);
  }
  for(let z=37.9;z<85;z+=2.25){
    bank(5.62+rand()*.42,z);bank(28.26-rand()*.51,z);
  }
  for(let x=7.4;x<28;x+=2.27){bank(x,37.89);bank(x,84.16);}
  for(let i=0;i<270;i++){
    const x=4+rand()*26,z=36+rand()*50;
    const r=Math.min(edge(x,z)*.84,.39+rand()*1.39);
    if(r<.24||cascades.some(f=>Math.abs(f.z-z)<f.width*.71&&Math.abs(x-f.x)<4.57))continue;
    const ridge=Math.max(0,1-Math.min(x-4,30-x,z-36,86-z)*.17);
    const top=-1.13+r*(.31+rand()*.76+ridge*2.14);
    const anchor=rock(x,z,-2,top+2,r,r*(.68+.31*rand()));
    if(top>pool+.05&&rand()<.81)tuft(x,anchor,z,r*.93,rand()<.29);
  }

  const crowns=sandstonePalmCrown(T),trees=[
    [8.9,39.8,8,5.6],[26.1,39.9,9.1,5],[25.8,45.8,7.5,5.1],[18.7,48.8,8.4,5.1],
    [8,50.9,7.8,5.3],[25.7,58.1,8.8,6.1],[7.7,60.2,7.6,5],[10.4,65.2,8.7,6.1],
    [22.8,65,6.8,5.2],[26.9,69.8,8.4,4.6],[13.3,75,7.1,5.1],[22.3,74.6,7.8,5.7],
    [7.9,78,8.5,5.25],[11.2,82.4,6.85,4.7],
  ];
  const bark=kit.wood.clone();bark.name='Abyss palm bark';bark.color.setHex(0xc3af89);
  bark.customProgramCacheKey=()=>'abyss-palm-scars';
  bark.onBeforeCompile=s=>{
    s.uniforms.palmNoise={value:chop};
    s.vertexShader='varying vec3 stemPoint;\n'+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nstemPoint=position;');
    s.fragmentShader='varying vec3 stemPoint; uniform sampler2D palmNoise;\n'+s.fragmentShader.replace(
      '#include <map_fragment>',`#include <map_fragment>
      vec2 stemUV=vec2(stemPoint.x+.69*stemPoint.z,stemPoint.y);
      float grooves=texture2D(palmNoise,stemUV*vec2(3.9,.45)).b;
      vec4 fibres=texture2D(palmNoise,stemUV*vec2(2.12,1.53));
      float scar=fract(stemPoint.y*6.14+.36*grooves+.19*fibres.b);
      diffuseColor.rgb*=.39+.82*grooves+.41*fibres.b;
      diffuseColor.rgb*=mix(.5,1.26,smoothstep(.03,.32,scar));
      diffuseColor.rgb*=mix(vec3(1.),vec3(.69,1.25,.49),smoothstep(.37,.65,fibres.b+.23*grooves-.13*stemPoint.y));`);
  };
  const palm=new T.InstancedMesh(crowns['interior-lime'],new T.MeshStandardMaterial({
    name:'Abyss palm leaves',color:0x64953f,emissive:0x0e1d08,side:T.DoubleSide,roughness:.66,vertexColors:true}),trees.length);
  const ribs=new T.InstancedMesh(crowns['interior-leaf'],stalk,trees.length);
  const pose=new T.Object3D();
  for(const [i,[x,z,h,w]] of trees.entries()){
    const angle=rand()*tau,dx=.61*Math.cos(angle),dz=.61*Math.sin(angle);
    const width=Math.min(w,(Math.min(x-4,30-x,z-36,86-z)-.68)/.84);
    const height=Math.min(w,(11.58-h)/.62);
    rock(x,z,-2,2.28,1.31,1.33);
    // Do not send the flower stalk up the middle of its host palm.
    const side=x<17?1:-1;
    tuft(x+side*.42,.065,z,Math.min(1.16,edge(x+side*.42,z)*.87),i%3===1);
    const center=t=>[x+dx*t*t,-.13+(h+.13)*t,z+dz*t*t];
    for(let j=0;j<14;j++){
      const a=center(j/14),b=center((j+1)/14),r=.22-.006*j;
      beam(bark,a,b,r,r,7);
      beam(bark,a,center((j+.084)/14),r+.022,r+.022,7);
    }
    // Epiphytic orchids and bird's nest ferns sprout from the leaf scars.
    for(let j=0;j<3;j++){
      const [u,Y,v]=center(.23+.21*j+growth()*.12);
      const a=(side===1?0:Math.PI)+growth()*2-1;
      const X=u+.115*Math.cos(a),Z=v+.115*Math.sin(a);
      const r=Math.min(1.08,edge(X,Z)*.86);
      if(r<.36)continue;
      for(let k=0;k<9;k++){
        const l=r*(.6+.39*growth());
        frond(world,botany,X,Y,Z,a+k*2.4,l,l*(1.16+.6*growth()),l*1.22,l*.29,.78+.43*growth());
      }
      if((j+i)%3===0)for(const q of [-.5,.35]){
        frond(world,botany,X,Y,Z,a+q,r*.68,r*1.5,r*.62,r*.33,1.33,true);
      }
    }
    pose.position.set(x+dx,h-.611*height,z+dz);
    pose.scale.set(width,height,width);
    pose.rotation.y=angle;pose.updateMatrix();
    palm.setMatrixAt(i,pose.matrix);ribs.setMatrixAt(i,pose.matrix);
    palm.setColorAt(i,new T.Color(.69+rand()*.56,.92+rand()*.23,.69+rand()*.53));
    fixture(x,.62,z,0xffba68,.51);
  }
  for(const batch of [palm,ribs]){
    batch.name=batch.material.name;
    batch.computeBoundingSphere();root.add(batch);
  }

  // Tiered stone shelves break up the cliff silhouettes. Epiphytes and
  // trailing vines sprout on the actual upper ledges rather than in mid-air.
  for(const {x,z,crown,rx,rz} of ledges.slice()){
    const toward=x<17?1:-1;
    if(cascades.some(f=>Math.abs(f.z-z)<f.width*.53&&Math.abs(x-f.x)<2.2))continue;
    for(const side of [-1,1]){
      const X=x+toward*rx*(.6+rand()*.54),Z=z+side*rz*.53;
      let r=Math.min(.52+rand()*.77,.82*edge(X,Z));
      for(const f of cascades)if(Math.abs(f.x-X)<4.42)
        r=Math.min(r,Math.abs(f.z-Z)-.46*f.width);
      if(r<.32)continue;
      const base=rock(X,Z,-2,2+crown*(.33+.38*rand()),r,r*.89);
      tuft(X,base,Z,r,rand()<.16);
    }
    if(edge(x,z)<rx+1)continue;
    for(let k=0;k<2;k++){
      const Z=z+(rand()-.5)*rz,drop=.72+rand()*1.82;
      let a=[x+toward*rx*.41,crown-.18,Z];
      for(let i=0;i<8;i++){
        const t=i/7,X=x+toward*rx*(1.04-.27*Math.exp(-t*6));
        const b=[X,crown+.23-drop*t,Z+.17*Math.cos(t*6)];
        const side=i%2?1:-1,w=side*(.12+rand()*.23);
        beam(stalk,a,b,.016,.016,3);
        face(leaf,[b,[X+toward*.13,b[1]-.12,b[2]+w*.31],
          [X+toward*.2,b[1]-.3,b[2]+w],[X+toward*.06,b[1]-.025,b[2]+w*.83]],
          [toward,0,0],.82,[[.5,0],[1,.42],[.5,1],[0,.48]]);
        a=b;
      }
    }
  }

  // A continuous planted cornice above the acclimatisation door ties
  // the wall of the laboratory to the canopy. The lowest tendrils clear
  // the sign and the entire assembly stays above the lab opening.
  const {box}=world;
  box(kit.tile,16,6.09,36.11,19.8,8.61,36.218);
  box(kit.teal,16,6.285,36.21,19.8,6.435,36.234);
  box(kit.silver,16,6.192,36.21,19.8,6.228,36.24);
  box(kit.trim,10,6.87,36.1,25.8,7.19,36.81);
  box(kit.teal,10,6.95,36.81,25.8,7.14,36.84);
  box(kit.silver,9.96,7.17,36.16,25.84,7.22,36.86);
  box(kit.gold,10,6.86,36.73,25.8,6.889,36.82);
  for(let x=10.2;x<25.8;x+=2.2)
    beam(kit.trim,[x,6.45,36.2],[x,6.9,36.73],.065);
  for(let i=0;i<32;i++){
    const x=10.45+i*.48,h=1.13+growth()*.65;
    for(let j=0;j<7;j++){
      const a=.26+j*.42,l=.45+growth()*.63;
      frond(world,botany,x,7.17,36.65,a,l*.73,h*l,j%2?.46:.96,l*.32,.87+growth()*.56);
    }
    if(i%3===1)
      frond(world,botany,x,7.17,36.62,Math.PI/2,.56,1.66,.67,.37,1.48,true);
    // Root the trailing stems just behind the outer rim.
    frond(world,botany,x,7.18,36.75,Math.PI/2+growth()-.5,.5,.49,.92+growth()*.46,.26,1.16);
  }
  for(const x of [11.5,15.9,19.9,24.3])fixture(x,7.2,36.8,0xffcc89,.6);
  herbarium(T,world,kit,botany);
}

// A sealed, backlit conservatory roof above the palms. The skylight diffusers,
// tension rods, trusses and their trailing vines lift with the ceiling in QA.
function conservatory({G,roofGroup,kit,fixture},rand,chop,botany){
  const T=G.THREE,roof=createChasmMesher(T);
  const diffusers=new T.ShaderMaterial({
    name:'Abyss night glass',uniforms:{chop:{value:chop}},
    vertexShader:`varying vec2 p;
      void main(){
        p=position.xz;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`varying vec2 p;
      uniform sampler2D chop;
      void main(){
        float cloud=texture2D(chop,p*.012).b+.28*texture2D(chop,p*.063).b;
        float condensation=texture2D(chop,p*.39).b;
        float light=smoothstep(.06,1.13,cloud+.31*condensation);
        float glow=exp(-.007*dot(p-vec2(15.,59.),p-vec2(15.,59.)));
        vec2 pane=abs(fract((p-vec2(4.,36.))/vec2(2.,2.5))-.5);
        float rim=smoothstep(.40,.5,max(pane.x,pane.y));
        float beads=texture2D(chop,p*1.3).a;
        vec3 sky=mix(vec3(.003,.017,.052),vec3(.052,.281,.49),light);
        gl_FragColor=vec4(sky*(.47+glow+.11*beads-.31*rim),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  roof.face(diffusers,[[4,11.94,36],[30,11.94,36],[30,11.94,86],[4,11.94,86]],[0,-1,0]);
  for(let x=4;x<=30;x+=2)roof.box(kit.dark,x-.046,11.79,36,x+.046,11.95,86);
  for(let z=36;z<=86;z+=2.5)roof.box(kit.dark,4,11.83,z-.043,30,11.95,z+.043);
  const vines=new T.MeshStandardMaterial({color:0x385826,name:'Abyss hanging vines',side:T.DoubleSide,vertexColors:true});
  for(let z=38.5;z<86;z+=5){
    roof.box(kit.dark,4,10.71,z-.09,30,10.85,z+.09);
    for(let i=0;i<13;i++){
      const x=4+2*i;
      roof.beam(kit.dark,[x,10.78,z],[x+1,11.86,z],.036);
      roof.beam(kit.dark,[x+1,11.86,z],[x+2,10.78,z],.036);
    }
    for(const x of [4.2,29.8]){
      const reach=x===4.2?1:-1;
      roof.beam(kit.dark,[x,8.12,z],[x+3*reach,10.8,z],.115);
      roof.box(kit.dark,x-.15,6.98,z-.16,x+.15,11.93,z+.16);
      for(let j=0;j<4;j++){
        const X=x+(1+rand()*4.5)*reach,d=rand()*2.6+1.5;
        let a=[X,10.79,z];
        for(let i=1;i<=9;i++){
          const b=[X+.16*Math.sin(i*.7),10.79-d*i/9,z+.28*Math.sin(i*.42)];
          const w=(i%2?.24:-.24)*(1+rand()*.73);
          roof.beam(vines,a,b,.013,.01,3);
          const shade=.58+rand();
          if(i%2)frond(roof,botany,...b,w*6+i*.68,.57,.33,.94,.22,shade);
          a=b;
        }
      }
    }
    for(const x of [12.8,21.2]){
      roof.box(kit.trim,x-.12,10.55,z-.69,x+.12,10.77,z+.69);
      roof.box(kit.cyan,x-.09,10.53,z-.64,x+.09,10.56,z+.64);
      fixture(x,8,z,0x82ddeb,.54);
    }
  }
  roof.build(roofGroup);
}

// The strands wind around the guide rope, even on the stairs. Build each
// span as a continuous tube so the five short sections need no end caps.
function cableBuilder(T,world){
  const w=256,h=256,rgba=new Uint8Array(w*h*4);
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const u=i/w,v=j/h,k=(i+w*j)*4;
    const braid=3*u+3*v+.019*Math.cos(8*tau*u);
    const grain=.04*Math.sin(tau*(10*braid-8*u))+.045*Math.cos(tau*(13*braid+6*u));
    const fiber=.43+.57*Math.abs(Math.sin(Math.PI*braid))**.46+grain;
    rgba[k]=186*fiber;rgba[k+1]=143*fiber;rgba[k+2]=97*fiber;rgba[k+3]=255;
  }
  const map=new T.DataTexture(rgba,w,h);
  map.wrapS=map.wrapT=T.RepeatWrapping;map.colorSpace=T.SRGBColorSpace;
  map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;
  map.generateMipmaps=true;map.anisotropy=4;map.needsUpdate=true;
  const rope=new T.MeshStandardMaterial({map,roughness:.79,name:'Abyss guide rope'});
  return (anchor,i,lift,r)=>{
    const [x,y,z]=anchor(i),[X,Y,Z]=anchor(i+1),length=Math.hypot(X-x,Y-y,Z-z);
    const alongZ=x===X;
    let previous;
    for(let j=0;j<=5;j++){
      const t=j/5,[u,h,v]=anchor(i+t,lift-.44*t*(1-t));
      const ring=Array.from({length:6},(_,k)=>{
        const d=r*Math.cos(k*tau/6),y=h+r*Math.sin(k*tau/6);
        return alongZ?[u+d,y,v]:[u,y,v+d];
      });
      if(j)for(let k=0;k<6;k++){
        const next=(k+1)%6,a=(k+.5)*tau/6,dx=Math.cos(a),dy=Math.sin(a);
        const lo=(j-1)*length/(r*25),hi=j*length/(r*25);
        world.face(rope,[previous[k],ring[k],ring[next],previous[next]],
          alongZ?[dx,dy,0]:[0,dy,dx],1,[[lo,k/6],[hi,k/6],[hi,(k+1)/6],[lo,(k+1)/6]]);
      }
      previous=ring;
    }
  };
}

function walkways({G,world,part,fixture,kit,layout,chop},rand){
  const {face,beam,box}=world;
  const T=G.THREE;
  const decking=kit.wood.clone();
  decking.name='Abyss wet ipe';
  decking.color.setHex(0xffd6ac);decking.roughness=.73;decking.vertexColors=true;
  // The slicks are continuous across boards. The wood grain uses
  // the individual board chart, even across a cut.
  decking.customProgramCacheKey=()=>'abyss-ipe';
  decking.onBeforeCompile=s=>{
    s.uniforms.deckNoise={value:chop};
    s.vertexShader='varying vec3 deckPoint; varying vec2 board;\n'+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\ndeckPoint=position;board=uv;');
    s.fragmentShader='varying vec3 deckPoint; varying vec2 board; uniform sampler2D deckNoise;\n'+s.fragmentShader.replace(
      '#include <map_fragment>',`#include <map_fragment>
      vec4 damp=texture2D(deckNoise,deckPoint.xz*.118);
      float fibre=texture2D(deckNoise,board*vec2(.28,3.1)).b;
      float slick=smoothstep(.58,.78,damp.b+.22*fibre+.14*damp.a);
      diffuseColor.rgb*=(.77+.49*fibre)*(1.-.27*slick);`)
      .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
      roughnessFactor=mix(roughnessFactor,.22,slick);`)
      .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
      vec3 dir=reflect(normalize(deckPoint-cameraPosition),inverseTransformDirection(normal,viewMatrix));
      vec2 roof=deckPoint.xz+dir.xz*(11.9-deckPoint.y)/max(dir.y,.07);
      vec2 pane=abs(fract((roof-vec2(4.,36.))/vec2(2.,2.5))-.5);
      float paneLight=1.-.57*smoothstep(.37,.5,max(pane.x,pane.y));
      float ceiling=smoothstep(0.,2.,min(13.-abs(roof.x-17.),25.-abs(roof.y-61.)));
      reflectedLight.indirectSpecular+=vec3(.056,.23,.42)*paneLight*ceiling*slick*(1.-clamp(dir.y,0.,1.));`);
  };
  const cable=cableBuilder(T,world);
  const mesh=document.createElement('canvas');
  mesh.width=mesh.height=128;
  const c=mesh.getContext('2d');
  c.strokeStyle='#816e52';c.lineWidth=4;
  for(let i=-4;i<=8;i++)for(const s of [-1,1]){
    c.beginPath();c.moveTo(i*32,0);c.lineTo(i*32+s*128,128);c.stroke();
  }
  const map=new T.CanvasTexture(mesh);map.colorSpace=T.SRGBColorSpace;
  map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=4;
  const net=new T.MeshStandardMaterial({map,side:T.DoubleSide,alphaTest:.36,roughness:.68,name:'Abyss bridge net'});
  // The broad, shaded layer below these seams is also the collision slab.
  for(const s of layout.slabs.filter(b=>b.material==='wood')){
    const [x,,z]=s.min,[X,y,Z]=s.max;
    const rows=Math.round((Z-z)/.245);
    for(let i=0;i<rows;i++){
      const a=z+i*(Z-z)/rows,b=z+(i+1)*(Z-z)/rows;
      const offset=rand()*8;
      for(let u=x;u<X;){
        const v=Math.min(X,u+4.9-(u===x?i%3*1.56:0)),h=y+.011;
        const left=u*.76+offset,right=v*.76+offset;
        const uv=[[left,a],[right,a],[right,b],[left,b]];
        face(decking,[[u,h,a],[v-.012,h,a],[v-.012,h,b-.012],[u,h,b-.012]],
          [0,1,0],.65+rand()*.4,uv);
        u=v;
      }
      for(const u of [x+.32,X-.32]){
        const p=(a+b)/2;
        face(kit.silver,[[u-.014,y+.014,p-.014],[u+.014,y+.014,p-.014],
          [u+.014,y+.014,p+.014],[u-.014,y+.014,p+.014]],[0,1,0]);
      }
    }
  }
  const posts=new Set();
  for(const [x,y,z,X,Y,Z] of layout.rails){
    const n=Math.ceil(Math.hypot(X-x,Z-z)/2.72);
    const anchor=(i,lift=0)=>[x+(X-x)*i/n,y+(Y-y)*i/n+lift,z+(Z-z)*i/n];
    beam(kit.wood,anchor(0,-.15),anchor(n,-.15),.083,.188);
    beam(decking,anchor(0,.09),anchor(n,.09),.049,.092);
    const len=Math.hypot(X-x,Z-z)*2.4;
    face(net,[anchor(0,.13),anchor(n,.13),anchor(n,.99),anchor(0,.99)],[1,0,1],1,
      [[0,0],[len,0],[len,2],[0,2]]);
    for(let i=0;i<=n;i++){
      const [u,h,v]=anchor(i);
      const key=u+'/'+v;
      if(!posts.has(key)){
        posts.add(key);
        const pile=!i||i===n||i%2===0;
        box(kit.wood,u-.086,pile?-1.39:h-.25,v-.086,u+.086,h+1.22,v+.086);
        for(const a of [.075,.98,1.145])part('dark',u,h+a,v,.183,.08,.183);
        part('silver',u,h+.172,v,.187,.017,.187);
        part('dark',u,h+1.229,v,.216,.046,.216);
        if(pile){
          part('gold',u,h+1.132,v,.194,.084,.194);
          for(const k of [1.089,1.131,1.177])part('dark',u,h+k,v,.202,.009,.202);
          for(const s of [-1,1])for(const t of [-1,1])
            part('dark',u+.095*s,h+1.132,v+.095*t,.017,.094,.017);
          part('#ad8355',u,h+1.199,v,.211,.014,.211);
          fixture(u,h+1.16,v,0xffbe73,.83);
        }
        if(pile&&h>.45){
          box(kit.dark,u-.101,h-.34,v-.101,u+.101,h-.17,v+.101);
          if(i>0)beam(kit.wood,[u,h-1.15,v],anchor(i-.41,-.19),.066);
        }
      }
      if(i===n)continue;
      for(const lift of [.44,.757,1.045])cable(anchor,i,lift,lift>1?.041:.022);
      for(const t of [i,i+1]){
        const d=t===i?.056:-.056;
        beam(kit.silver,anchor(t,1.045),anchor(t+d,1.022),.049,.049,6);
      }
    }
  }
  // Recessed bronze tread ends and luminous nosings pick out every
  // change in grade without changing the walkable step surface.
  for(const {kind,x,X,z,Z,count,ya,yb} of layout.ramps)if(kind==='garden'){
    for(let i=0;i<count;i++){
      const y=ya+(yb-ya)*(i+.5)/count,edge=z+(Z-z)*(i+1)/count;
      for(const u of [x+.31,X-.31]){
        part('#b28a59',u,y+.014,edge-.043,.46,.008,.078);
        part('gold',u,y+.02,edge-.043,.34,.005,.029);
      }
    }
  }
}

// The exhibit has a continuous high panorama and a backlit field-guide
// panel facing the bridge. Both prints use one mipmapped sheet.
function fieldGuide({G,world,kit,fixture},rand){
  const T=G.THREE,canvas=document.createElement('canvas');
  canvas.width=2048;canvas.height=1024;
  const c=canvas.getContext('2d');
  function disk(x,y,r,color){
    c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,tau);c.fill();
  }
  function canopy(x,y,r,ink){
    c.fillStyle=ink;
    c.beginPath();c.moveTo(x-r*.065,y);c.lineTo(x+r*.1,y);c.lineTo(x+r*.46,y+r*3.5);
    c.lineTo(x+r*.28,y+r*3.5);c.fill();
    for(let i=0;i<13;i++){
      c.save();c.translate(x,y);c.rotate(i*.413-.21);c.scale(r*(.65+rand()*.51),r);
      c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(.67,-.5,1,.188);
      c.quadraticCurveTo(.61,-.17,0,0);c.fill();
      for(let k=1;k<11;k++){
        const u=k/12,v=u*(.812*u-.72);
        c.beginPath();c.moveTo(u,v);c.lineTo(u+.038,v);c.lineTo(u+.12,v+.24);c.fill();
      }
      c.restore();
    }
  }
  const sky=c.createLinearGradient(0,0,0,512);
  sky.addColorStop(0,'#155575');sky.addColorStop(.56,'#166669');sky.addColorStop(1,'#083439');
  c.fillStyle=sky;c.fillRect(0,0,2048,512);
  for(const [i,ink] of ['#0c464d','#0b3642','#0a2432'].entries()){
    c.fillStyle=ink;c.beginPath();c.moveTo(0,512);
    const h=70+150*i;
    for(let x=0;x<=2048;x+=8)c.lineTo(x,h+39*Math.cos(x*.019)+23*Math.sin(x*.007)+rand()*35);
    c.lineTo(2048,512);c.fill();
    for(let j=0;j<34;j++)canopy(rand()*2048,h-47+rand()*96,24+i*24,ink);
  }
  c.save();c.translate(0,512);
  const poster=c.createLinearGradient(300,480,1794,50);
  poster.addColorStop(0,'#058579');poster.addColorStop(.55,'#094349');poster.addColorStop(1,'#08293e');
  c.fillStyle=poster;c.fillRect(0,0,2048,512);
  disk(458,301,246,'#ffb956');
  for(let i=0;i<16;i++)canopy(rand()*835,300+rand()*244,49+rand()*80,'#116554');
  canopy(25,146,218,'#062835');canopy(1975,347,153,'#0b4247');
  const paint=(path,fill)=>{c.fillStyle=fill;c.fill(new Path2D(path));};
  paint('M60 512 Q395 406 724 449 L1107 512Z','#052332');
  // The casque, curved bill and black wing remain distinct at the far landing.
  paint('M163 513 Q319 400 345 217 C363 78 564 91 580 231 C617 463 420 482 373 480 L306 513Z','#081b2d');
  paint('M200 505 Q466 397 406 256 Q315 326 200 505','#10394a');
  paint('M360 460 Q539 411 570 289 Q543 463 397 467Z','#e1f0cc');
  paint('M509 150 Q771 126 837 315 Q737 228 532 255Z','#ffd778');
  paint('M519 225 Q661 196 837 315 Q709 249 532 255Z','#d86b2c');
  paint('M496 156 Q554 117 604 117 Q684 116 691 58 Q768 170 642 177 L528 195Z','#ff7036');
  paint('M521 163 Q656 130 691 58 Q682 152 625 146Z','#ffcc62');
  disk(464,188,30,'#c32f1f');disk(464,188,21,'#ffa636');disk(464,188,15,'#0b1b29');disk(470,183,5,'#e6fbfa');
  c.fillStyle='#86ebcc';c.font='bold 34px Arial';c.fillText('A Q U A R I U M     A B Y S S',944,138);
  c.fillStyle='#f5edcc';c.font='bold 111px Arial';c.fillText('Forêt tropicale',938,275);
  c.fillStyle='#ffbc65';c.fillRect(944,313,82,6);
  c.font='bold 43px Arial';c.fillText('Calao rhinocéros',944,390);
  c.fillStyle='#abe0c9';c.font='italic 39px Georgia';c.fillText('Buceros rhinoceros',1340,390);
  c.restore();
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  const print=new T.MeshBasicMaterial({name:'Abyss rainforest panorama',map,vertexColors:true});
  function panel(x,z,X,Z,y,Y,high){
    const v=high?.5:0;
    world.face(print,[[x,y,z],[X,y,Z],[X,Y,Z],[x,Y,z]],[z-Z,0,X-x],high?.68:1,
      [[.001,v+.004],[.999,v+.004],[.999,v+.496],[.001,v+.496]]);
    for(const h of [y,Y]){
      world.beam(kit.dark,[x,h,z],[X,h,Z],.057);
      if(!high)world.beam(kit.gold,[x,h,z-.05],[X,h,Z-.05],.013);
    }
  }
  for(const z of [36,61]){
    panel(4.045,z+25,4.045,z,5.96,11.94,true);
    panel(29.955,z,29.955,z+25,5.96,11.94,true);
  }
  panel(4,36.15,30,36.15,5.96,11.94,true);
  panel(30,85.95,4,85.95,5.96,11.94,true);
  panel(29.12,85.84,15.8,85.84,.94,4.27,false);
  world.box(kit.dark,15.71,.89,85.85,29.2,4.32,86);
  for(let i=0;i<4;i++)fixture(17.6+i*3.29,3,85.2,0xffca76,.65);
}

export function forest(api){
  const rand=seeded(310529),botany=botanicalChart(api.G.THREE);
  const chop=api.chop;
  const flow=river(api.G.THREE,api.root,chop,rand);
  jungle(api,rand,chop,botany);
  conservatory(api,rand,chop,botany);
  walkways(api,rand);
  fieldGuide(api,rand);
  return flow;
}
