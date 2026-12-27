import { en } from '../../../engine/world.js';
import { bastionChop } from '../../shared/bastion-sea.js';

export const waterline=-5;
// Basin centre, inward direction, lip altitude and stream width in metres.
// The lip retreats into the canyon wall as the current leaves its shelf.
export const waterfalls=[
  {x:1,z:34,dx:.92,dz:.392,y:20,w:4.7},
  {x:99,z:25,dx:-.8,dz:.6,y:24,w:5.6}
];

// Bake one world-space wake field. Red follows the banks and individual
// submerged stones. Green is their lee, blue the aerated plunge pools.
// Alpha follows the exact wet edge of the rendered limestone.
function eddies(T,rocks,banks) {
  const n=768,pixels=new Uint8Array(n*n*4);
  function mark(x,z,rx,rz,channel,amount) {
    const u=(x+14)*6,v=(z+14)*6;
    for(let j=Math.max(0,Math.floor(v-rz*6));j<=Math.min(n-1,v+rz*6);j++){
      for(let i=Math.max(0,Math.floor(u-rx*6));i<=Math.min(n-1,u+rx*6);i++){
        const k=4*(j*n+i)+channel,d=((i-u)/(rx*6))**2+((j-v)/(rz*6))**2;
        if(d<1)pixels[k]=Math.max(pixels[k],Math.min(255,amount*255*(1-d)));
      }
    }
  }
  for(let i=0;i<banks.count;i+=3){
    const y=banks.getY(i)>waterline;
    if((banks.getY(i+1)>waterline)===y&&(banks.getY(i+2)>waterline)===y)continue;
    const ends=[];
    for(let j=0;j<3;j++){
      const a=i+j,b=i+(j+1)%3;
      if((banks.getY(a)>waterline)===(banks.getY(b)>waterline))continue;
      const t=(waterline-banks.getY(a))/(banks.getY(b)-banks.getY(a));
      ends.push([banks.getX(a)+(banks.getX(b)-banks.getX(a))*t,
        banks.getZ(a)+(banks.getZ(b)-banks.getZ(a))*t]);
    }
    const [[x,z],[u,v]]=ends,steps=Math.ceil(Math.hypot(u-x,v-z)*3.5);
    for(let k=0;k<steps;k++){
      const xx=x+(u-x)*k/steps,zz=z+(v-z)*k/steps;
      if(xx>-13&&xx<113&&zz>-13&&zz<113)mark(xx,zz,.94,.94,3,1.04);
    }
  }
  for(const [x,z,rx,rz] of rocks){
    mark(x,z,rx+.42,rz+.45,0,1.18);
    mark(x,z+rz*1.45,rx+1.08,rz*2.7+.91,1,.97);
  }
  // The market piers have almost twice the radius of the footbridge's.
  for(const [xs,zs,r] of [[[43,53],[41,47],1.42],[[46,56],[70,74],.77],
    [[62.5,67,71,75,79.5],[75.48,81.52],.46],[[34.26,37.74],[92.6,95.3,97.73],.46]]){
    for(const x of xs)for(const z of zs){
      mark(x,z,r+.43,r+.43,0,1.28);
      mark(x,z+1.54*r,r+.33,3.45*r,1,.94);
    }
  }
  for(const {x,z,w} of waterfalls)mark(x,z,w*1.23,w,2,1.6);
  const map=new T.DataTexture(pixels,n,n);
  map.name='gorge-whitewater';
  map.generateMipmaps=true;
  map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;
  map.needsUpdate=true;
  return map;
}

function current(T,root,uniforms) {
  const geo=new T.PlaneGeometry(325,420);
  geo.rotateX(-Math.PI/2);
  geo.translate(50,waterline,50);
  const mat=new T.MeshStandardMaterial({name:'gorge-turquoise-river',roughness:.34,metalness:.14});
  mat.customProgramCacheKey=()=>mat.name;
  mat.onBeforeCompile=s=>{
    Object.assign(s.uniforms,uniforms);
    s.vertexShader='varying vec3 riverPoint;\n'+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nriverPoint=position;');
    s.fragmentShader=`
      varying vec3 riverPoint;
      uniform sampler2D chop,wakes;
      uniform float flow,daylight,squall;
      uniform vec3 horizon,highSky;
    `+s.fragmentShader.replace('#include <map_fragment>',`
      vec2 p=riverPoint.xz;
      float drift=flow*(1.+.39*squall);
      vec4 channel=texture2D(chop,(p-vec2(0.,drift))*.024);
      vec2 bend=p+.86*(channel.rg-.5);
      vec4 swell=texture2D(chop,(bend-vec2(0.,drift)*.91)*vec2(.055,.099));
      vec4 ripple=texture2D(chop,(bend+.52*swell.rg-vec2(0.,drift)*1.24)*vec2(.19,.28));
      vec2 curl=.31*(channel.rg-.5)+.48*(swell.rg-.5)+.23*(ripple.rg-.5);
      vec4 margin=texture2D(wakes,(p+14.+curl)/128.);
      float cascade=margin.b;
      float froth=smoothstep(.48,1.06,.41*channel.b+.43*swell.b+.44*ripple.b+.24*ripple.a);
      float lace=smoothstep(.37,.86,swell.a*.53+ripple.a*.47+swell.b*.57);
      float surge=margin.a*smoothstep(.28,.94,.45*channel.b+.24*lace+.49*swell.b);
      float foam=clamp(margin.r*(.05+.76*froth+.21*lace)+margin.g*(.025+.59*lace+.21*froth)+
        surge*(.14+.67*ripple.a+.19*lace)+
        cascade*(.72+.41*froth)+.21*smoothstep(.82,1.,channel.b)*lace,0.,1.);
      vec3 water=mix(vec3(.005,.041,.049),vec3(.038,.173,.142),channel.b*.62+.36*swell.b);
      water*=1.-margin.a*.47;
      diffuseColor.rgb=mix(water,vec3(.56,.73,.68),foam);
    `).replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      roughnessFactor+=.42*foam;
    `).replace('#include <normal_fragment_maps>',`
      vec2 gradient=(channel.rg*.18+swell.rg*.26+ripple.rg*.14-.29)*(.81+.62*squall+.75*foam);
      vec3 nCurrent=normalize(vec3(gradient.x,1.,gradient.y));
      normal=normalize(mat3(viewMatrix)*nCurrent);
    `).replace('#include <lights_fragment_end>',`
      #include <lights_fragment_end>
      vec3 viewRay=normalize(cameraPosition-riverPoint);
      vec3 skyRay=reflect(-viewRay,nCurrent);
      float rim=.30+.12*sin(skyRay.x*13.+p.y*.09)+.12*cos(skyRay.z*11.+p.x*.4);
      vec3 ambient=mix(horizon,highSky,smoothstep(.18,.91,skyRay.y));
      vec3 ridge=mix(vec3(.012,.027,.025),vec3(.051,.096,.059),daylight);
      vec3 reflection=mix(ridge,ambient,smoothstep(rim-.06,rim+.025,skyRay.y));
      float edge=pow(1.-clamp(dot(nCurrent,viewRay),0.,1.),3.);
      reflectedLight.indirectSpecular=reflection*(.09+.54*edge)*(1.-.8*foam)*(1.-.71*margin.a);
    `);
  };
  const river=new T.Mesh(geo,mat);river.name='gorge-current';river.receiveShadow=true;
  root.add(river);
}

// Offset of a point on the sheet from the landing, measured upstream.
// Falling water accelerates. A second UV holds the travel time from the
// crest so that streaks stretch progressively lower down the cliff.
export function sheetPoint(f,u,t) {
  const offset=4.7*(1-t),spread=1+.22*t*t;
  const cross=u*f.w*.5*spread;
  const fold=Math.cos(u*13+.83*t)*.115+Math.sin(u*5+1.97*t)*.17;
  return [f.x-f.dx*(offset+fold)-f.dz*cross,f.y-(f.y-waterline+.48)*t*t,
    f.z-f.dz*(offset+fold)+f.dx*cross];
}

function cascades(T,root,uniforms) {
  const vertices=[],uv=[],indices=[];
  for(const f of waterfalls) {
    for(let j=-1;j<=27;j++)for(let i=0;i<=22;i++){
      const u=i/11-1,t=Math.max(0,j/27),idx=vertices.length/3;
      const p=sheetPoint(f,u,t);
      if(j<0){p[0]-=f.dx*4;p[2]-=f.dz*4;}
      vertices.push(...p);uv.push(u,j<0?-1.7:t*Math.sqrt((f.y-waterline+.48)/4.905));
      if(j>=0&&i)indices.push(idx-24,idx-23,idx,idx-24,idx,idx-1);
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setIndex(indices);geo.computeVertexNormals();
  const mat=new T.MeshStandardMaterial({name:'gorge-falls',side:T.DoubleSide,
    roughness:.42,transparent:true,depthWrite:false,forceSinglePass:true});
  mat.customProgramCacheKey=()=>mat.name;
  mat.onBeforeCompile=s=>{
    Object.assign(s.uniforms,uniforms);
    const prefix='uniform sampler2D chop; uniform float flow; varying vec2 sheet;\n';
    s.vertexShader=prefix+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      sheet=uv;
      transformed+=normal*.31*smoothstep(0.,1.3,uv.y)*
        (texture2D(chop,vec2(uv.x*.34,(uv.y-flow)*.58)).b-.5);
    `);
    s.fragmentShader=prefix+s.fragmentShader.replace('#include <map_fragment>',`
      vec2 travel=vec2(sheet.x,sheet.y-flow);
      vec4 broad=texture2D(chop,travel*vec2(.44,.37));
      vec4 run=texture2D(chop,(travel+vec2(.06*broad.b,0.))*vec2(1.84,1.16));
      vec4 fine=texture2D(chop,travel*vec2(4.39,3.78)+.06*run.rg);
      // An irregular split starts at the crest and fans into fine foam.
      // Its position is tied to the lip while streaks accelerate past it.
      float ribbons=smoothstep(.11,.57,abs(sin(sheet.x*14.+broad.g+sheet.y*.25)));
      float veil=.35*broad.b+.34*run.b+.25*fine.b+.23*ribbons-.11;
      float air=smoothstep(.13,.86,veil+.13*smoothstep(.2,2.,sheet.y));
      float windowEdge=abs(sheet.x)+.28*(broad.b-.5)+.11*(run.b-.5);
      diffuseColor.rgb=mix(vec3(.032,.11,.114),vec3(.66,.82,.84),air);
      diffuseColor.a=(1.-smoothstep(.71,1.,windowEdge))*(.19+.79*air);
    `).replace('#include <normal_fragment_maps>',`
      normal=normalize(normal+vec3(run.r-.5,fine.b-.5,run.g-.5)*.44);
    `);
  };
  const falls=new T.Mesh(geo,mat);falls.name='gorge-cascades';falls.receiveShadow=true;
  root.add(falls);
}

// Camera-facing wisps at each plunge pool, batched and animated on the GPU.
function spray(T,root,uniforms) {
  const p=[],coords=[],seeds=[],indices=[];
  for(const f of waterfalls)for(let i=0;i<52;i++){
    const k=p.length/3,a=i*2.4,r=f.w*.39*Math.sin(1.73*i);
    for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
      p.push(f.x+r*Math.cos(a),waterline,f.z+r*Math.sin(a));
      coords.push(u,v);seeds.push(a+f.x,.76+1.24*(i%9)/8);
    }
    indices.push(k,k+1,k+2,k,k+2,k+3);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(coords,2));
  geo.setAttribute('seed',new T.Float32BufferAttribute(seeds,2));
  geo.setIndex(indices);geo.computeBoundingSphere();geo.boundingSphere.radius+=11;
  const mat=new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,
    vertexShader:`
      attribute vec2 seed;
      uniform float flow;
      varying float fade;
      varying vec2 cloud,pointUV;
      void main(){
        float t=fract(seed.x+flow*(.42+.13*cos(seed.x)));
        vec3 offset=t*seed.y*vec3(sin(seed.x),1.68,cos(seed.x)+.51);
        vec4 eye=modelViewMatrix*vec4(position+offset,1.);
        eye.xy+=uv*seed.y*(.56+.83*t);
        gl_Position=projectionMatrix*eye;
        cloud=uv*.17+vec2(seed.x,-.3*t);
        pointUV=uv;
        fade=.35*t*(1.-t)*4.;
      }`,
    fragmentShader:`
      varying vec2 cloud,pointUV;
      varying float fade;
      uniform sampler2D chop;
      uniform vec3 horizon;
      uniform float daylight;
      void main(){
        float alpha=(1.-smoothstep(.04,1.,dot(pointUV,pointUV)))*texture2D(chop,cloud).b;
        gl_FragColor=vec4(horizon*.58+daylight*vec3(.25,.32,.35),fade*alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const mesh=new T.Mesh(geo,mat);mesh.name='gorge-spray';mesh.renderOrder=1;root.add(mesh);
}

// Plank-sided river boats share a single hull. Thwarts, gunwales, internal
// ribs and an oar use the village's oak material with grain along the bow.
function launches(T,root,kit) {
  const wood=kit.wood.clone();wood.name='gorge-canoe';wood.color.set(0xfff3e1);
  const pos=[],color=[],uv=[],indices=[];
  function panel(a,b,c,d,s) {
    const i=pos.length/3;
    for(const p of [a,b,c,d]){
      pos.push(...p);
      if(Array.isArray(s))color.push(...s);else color.push(s,s,s);
      uv.push(p[1]*1.8+p[2],p[0]);
    }
    indices.push(i,i+1,i+2,i,i+2,i+3);
  }
  const hull=(k,side,h)=>{
    const f=k/10-1;
    return [3.06*f,-.22+h*.66+.34*f**4,side*(.42+.27*h)*(1-.94*Math.abs(f)**2.44)];
  };
  const trim=[1.53,1.74,1.75],teal=[.084,1.08,1.38],vermilion=[1.75,.46,.13];
  const planks=[[0,.25,.35],[.25,.5,.53],[.5,.78,teal],[.78,.85,trim],[.85,.99,teal],[.99,1,trim]];
  for(let j=0;j<20;j++){
    const point=(side,h)=>hull(j,side,h),next=(side,h)=>hull(j+1,side,h);
    // A raised sole sits just above water even at maximum roll.
    panel(point(-1,.49),next(-1,.49),next(1,.49),point(1,.49),j%2?.72:.62);
    for(const sign of [-1,1]){
      for(const [low,high,tint] of planks){
        panel(point(sign,low),next(sign,low),next(sign,high),point(sign,high),tint);
      }
      panel(point(sign,1),next(sign,1),next(.89*sign,1),point(.89*sign,1),trim);
      panel(point(.89*sign,1),next(.89*sign,1),next(.89*sign,.94),point(.89*sign,.94),.62);
    }
    if([3,6,10,14,17].includes(j)){
      panel(point(-1,.72),next(-1,.72),next(1,.72),point(1,.72),1.21);
      for(const seat of [point,next])panel(seat(-1,.72),seat(-1,.65),seat(1,.65),seat(1,.72),.55);
    }
    if(j%2)for(const sign of [-1,1]){
      const bend=(h,t)=>{const p=point(sign*.962,h);p[0]+=t*.051;return p;};
      panel(bend(.025,0),bend(.025,1),bend(.97,1),bend(.97,0),.35);
    }
  }
  for(const k of [0,20])panel(hull(k,-1,0),hull(k,1,0),hull(k,1,1),hull(k,-1,1),.57);
  // A thick oar rests on the aft thwart and the opposite gunwale.
  const rail=t=>[-2.06+3.13*t,.325+.153*t,-.21+.97*t];
  const shaft=(t,i)=>{
    const [x,y,z]=rail(t),a=i*Math.PI/3;
    return [x-.011*Math.cos(a),y+.038*Math.sin(a),z+.036*Math.cos(a)];
  };
  for(let i=0;i<6;i++)panel(shaft(0,i),shaft(1,i),shaft(1,i+1),shaft(0,i+1),1.52);
  panel([.88,.47,.774],[.94,.47,.626],[1.85,.51,.804],[1.76,.51,1.09],vermilion);
  panel([1.76,.51,1.09],[1.85,.51,.804],[2.04,.52,.88],[1.97,.52,1.12],trim);
  const geo=new T.BufferGeometry();
  for(const [key,data,w] of [['position',pos,3],['uv',uv,2],['color',color,3]])
    geo.setAttribute(key,new T.Float32BufferAttribute(data,w));
  geo.setIndex(indices);geo.computeVertexNormals();
  const moorings=[[32.25,95.8,1.53],[40.7,96.35,1.85],[67.5,84.1,-.23],[60.1,79.4,1.37]];
  const fleet=new T.InstancedMesh(geo,wood,moorings.length);fleet.name='gorge-river-boats';
  fleet.castShadow=true;fleet.receiveShadow=true;
  const pivot=new T.Object3D();
  const move=time=>{
    for(const [i,[x,z,yaw]] of moorings.entries()){
      pivot.position.set(x,waterline+.037*Math.sin(time*1.94+i*4),z);
      pivot.rotation.set(.038*Math.sin(time*1.7+i),yaw,.014*Math.sin(time*2.31+i),'YXZ');
      pivot.updateMatrix();fleet.setMatrixAt(i,pivot.matrix);
    }
    fleet.instanceMatrix.needsUpdate=true;
  };
  move(0);fleet.computeBoundingSphere();root.add(fleet);
  return move;
}

export function buildRiver(G,root,kit,rocks,banks) {
  const T=G.THREE,climate=window.CZGorgeClimate;
  const uniforms={flow:{value:0},chop:{value:bastionChop(T)},wakes:{value:eddies(T,rocks,banks)},
    daylight:{value:climate.daylight},squall:{value:Number(climate.weather==='rainstorm')},
    horizon:{value:en.horizonAway},highSky:{value:en.zenith}};
  current(T,root,uniforms);
  cascades(T,root,uniforms);
  spray(T,root,uniforms);
  const move=launches(T,root,kit);
  return dt=>{
    if(!Number.isFinite(dt))return;
    uniforms.flow.value+=dt;
    move(uniforms.flow.value);
  };
}
