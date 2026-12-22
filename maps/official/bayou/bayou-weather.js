import { createChasmMesher } from '../../shared/chasm-art.js';
import { isotopeRainCover, isotopeRainStreaks } from '../../shared/isotope-storm.js';

// Weatherproof task lights illuminate the mill bench and the bridge deck.
// Their cones also scatter rain beyond the eaves.
function bayouWorkLights(T,root,layout) {
  const draw=createChasmMesher(T,{}),lamps=[];
  const shell=new T.MeshStandardMaterial({name:'bayou-lamp-enamel',color:0x476057,roughness:.58,metalness:.36});
  const glass=new T.MeshStandardMaterial({name:'bayou-lamp-glass',color:0xefe6cc,emissive:0xffdb97,emissiveIntensity:1.35,roughness:.32});
  for(const [id,x,z,tx,tz,power] of [['sawmill',15.8,24.7,16.1,26.3,122],
    ['covered-bridge',49.6,44.25,51,44.2,96],['boathouse',83.9,74.83,81.5,73.9,102]]){
    const building=layout.buildings.find(b=>b.id===id),y=building.eave-.38;
    draw.beam(shell,[x,y+.01,z],[x,building.eave+.12,z],.024,.024,8);
    draw.lathe(shell,x,y,z,[[-.054,.264],[.006,.275],[.092,.13],[.116,.078]],18);
    draw.lathe(glass,x,y,z,[[-.208,.065],[-.173,.103],[-.069,.11],[-.054,.106]],14);
    for(let k=0;k<5;k++){
      const a=2*Math.PI*k/5,dx=.113*Math.cos(a),dz=.113*Math.sin(a);
      draw.beam(shell,[x+dx*.69,y-.211,z+dz*.69],[x+dx,y-.057,z+dz],.006,.006,6);
    }
    const work=new T.SpotLight(0xffe4bb,power,14,1.15,.72,2);
    work.name='bayou-work-light-'+id;work.position.set(x,y-.215,z);work.target.position.set(tx,building.y+.22,tz);
    root.add(work,work.target);lamps.push(work);
  }
  draw.build(root);
  return lamps;
}

// Stone fire circles and the red navigation candles use one batch per finish.
// Flames and sparks share camera-facing quads. Their warm light also reaches
// other game objects, including moving players and first-person equipment.
function bayouFirePits(T,root,sites,darkness) {
  const draw=createChasmMesher(T,{}), lamps=[];
  const finish=(name,color,roughness)=>new T.MeshStandardMaterial({name,color,roughness,vertexColors:true});
  const stone=finish('bayou-sooted-firestone',0x6b6657,.91),char=finish('bayou-charred-oak',0x382c22,.94);
  const iron=finish('bayou-flare-spike',0x615a4e,.6),red=finish('bayou-flare-casing',0xac4233,.62);
  const pos=[],uv=[],size=[],seeds=[],kind=[],clock={value:0};
  function flame(x,y,z,w,h,phase,type) {
    for(const [u,v] of [[0,0],[1,0],[0,1],[1,0],[1,1],[0,1]]) {
      pos.push(x,y,z); uv.push(u,v); size.push(w,h); seeds.push(phase); kind.push(type);
    }
  }
  for(let i=0;i<sites.length;i++){
    const s=sites[i],[x,y,z]=s.position,fire=s.type==='campfire';
    if(fire){
      draw.lathe(char,x,y+.015,z,[[0,.56],[.035,.60],[.055,.49]],16);
      for(let j=0;j<10;j++){
        const a=j*2*Math.PI/10+.19,px=x+.62*Math.cos(a),pz=z+.62*Math.sin(a);
        draw.lathe(stone,px,y+.016,pz,[[0,.12],[.078,.17],[.16+.03*Math.sin(j*3),.095]],7,a);
      }
      for(let j=0;j<6;j++){
        const a=j*2.39+.4,px=Math.cos(a),pz=Math.sin(a);
        draw.beam(char,[x+.46*px,y+.12,z+.46*pz],[x-.26*px,y+.23+.02*j,z-.26*pz],.085,.08,7);
        flame(x+.15*px,y+.18,z+.15*pz,.36,.44+.23*Math.cos(a)*Math.cos(a),i+j*1.37,1);
      }
      for(let j=0;j<5;j++)flame(x,y+.22,z,.017,.030,i*1.9+j*2.1,2);
    }else{
      draw.lathe(iron,x,y+.012,z,[[0,.083],[.035,.066],[.09,.033],[.52,.026]],8);
      const angle=.34+i*1.78,dx=.13*Math.cos(angle),dz=.13*Math.sin(angle);
      draw.beam(red,[x,y+.34,z],[x+dx,y+.69,z+dz],.042,.042,10);
      draw.beam(iron,[x+dx*.87,y+.646,z+dz*.87],[x+dx,y+.69,z+dz],.045,.045,10);
      flame(x+dx,y+.69,z+dz,.18,.32,i*1.77,0);
    }
    if(darkness>.015){
      const lamp=new T.PointLight(fire?0xffa24f:0xff6640,0,fire?16:12,2);
      lamp.position.set(x,y+(fire?.61:.84),z);
      lamp.name='bayou-'+s.id;
      lamp.userData.firePower=fire?65:38;
      lamps.push(lamp);root.add(lamp);
    }
  }
  draw.build(root);
  if(lamps.length){
    const geometry=new T.BufferGeometry();
    for(const [name,values,width] of [['position',pos,3],['uv',uv,2],['size',size,2],['seed',seeds,1],['kind',kind,1]])
      geometry.setAttribute(name,new T.Float32BufferAttribute(values,width));
    geometry.computeBoundingSphere();geometry.boundingSphere.radius+=2;
    const material=new T.ShaderMaterial({uniforms:{clock,glow:{value:darkness}},transparent:true,depthWrite:false,
      blending:T.AdditiveBlending,side:T.DoubleSide,vertexShader:`
        attribute float seed,kind;attribute vec2 size;uniform float clock;
        varying vec2 p;varying float style,phase,fade;
        void main(){
          p=uv;phase=seed;style=kind;fade=1.;
          vec4 eye=modelViewMatrix*vec4(position,1.);
          if(kind>1.5){
            float life=fract(clock*.61+seed);
            eye.xy+=vec2(.10*sin(life*6.+seed)+.15*life,.18+.93*life);
            fade=sin(3.14159*life);
          }
          eye.x+=(uv.x-.5)*size.x + uv.y*uv.y*(.035*sin(clock*5.+seed)+.019*sin(clock*7.9-seed));
          eye.y+=uv.y*size.y*(1.+.11*sin(clock*6.2+seed));
          gl_Position=projectionMatrix*eye;
        }`,
      fragmentShader:`uniform float clock,glow;varying vec2 p;varying float style,phase,fade;
        void main(){
          float h=p.y;
          float mid=.50+.055*sin(6.*h-clock*5.1+phase)*h;
          float width=(.43+.045*sin(9.*h-clock*5.6+phase))*(1.-pow(h,1.15));
          float radial=abs(p.x-mid)/max(.004,width);
          float edge=(1.-smoothstep(.56,1.,radial))*smoothstep(0.,.07,h);
          float core=(1.-smoothstep(.05,.65,radial))*(1.-smoothstep(.18,.83,h));
          vec3 hot=mix(style<.5?vec3(1.,.042,.006):vec3(1.,.18,.013),vec3(1.,.69,.23),core);
          gl_FragColor=vec4(hot*(1.9+1.7*core),edge*fade*glow*(1.-smoothstep(.82,1.,h)));
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`});
    const tongues=new T.Mesh(geometry,material);tongues.name='bayou-flames-and-embers';tongues.renderOrder=3;root.add(tongues);
  }
  function update(dt){
    clock.value+=dt;
    for(let i=0;i<lamps.length;i++){
      const t=clock.value+i*1.73,lamp=lamps[i];
      lamp.intensity=darkness*lamp.userData.firePower*(.94+.052*Math.sin(t*5.3)+.027*Math.cos(t*9.7));
    }
  }
  update(0);
  return {lamps,update,fixtures:sites.length};
}

// Sample the same uppermost roof or walkway height for the listener, the
// falling drops and the PBR wetness. Floors below a second deck stay dry.
function bayouRainCover(T,layout) {
  const rainFaces=layout.faces.filter(f=>f.kind==='deck').map(f=>f.points);
  for(const b of layout.buildings){
    const {x0,x1,z0,z1,eave,ridge,axis}=b;
    const nw=[x0,eave,z0],ne=[x1,eave,z0],sw=[x0,eave,z1],se=[x1,eave,z1];
    if(axis==='x'){
      const west=[x0,ridge,(z0+z1)/2],east=[x1,ridge,(z0+z1)/2];
      rainFaces.push([nw,ne,east,west],[sw,se,east,west]);
    }else{
      const north=[(x0+x1)/2,ridge,z0],south=[(x0+x1)/2,ridge,z1];
      rainFaces.push([nw,sw,south,north],[ne,se,south,north]);
    }
  }
  return isotopeRainCover(T,{boxes:layout.boxes,glass:[],ramps:[],rainFaces});
}

function bayouSoakMaterials(root,cover){
  const materials=new Set();
  root.traverse(mesh=>{
    if(!mesh.isMesh)return;
    for(const m of Array.isArray(mesh.material)?mesh.material:[mesh.material])
      if(m?.isMeshStandardMaterial&&!m.transparent&&m.name!=='bayou-blackwater')materials.add(m);
  });
  for(const mat of materials){
    const before=mat.onBeforeCompile.bind(mat),key=mat.customProgramCacheKey();
    mat.customProgramCacheKey=()=>key+'-bayou-rain';
    mat.onBeforeCompile=(s,renderer)=>{
      before(s,renderer);
      s.uniforms.bayouRoof={value:cover.texture};
      s.uniforms.bayouCoverBounds={value:cover.bounds};
      s.vertexShader='varying vec3 vBayouWetPosition;\n'+s.vertexShader.replace('#include <project_vertex>',`
        #include <project_vertex>
        vec4 bayouPoint=vec4(transformed,1.);
        #ifdef USE_INSTANCING
          bayouPoint=instanceMatrix*bayouPoint;
        #endif
        vBayouWetPosition=(modelMatrix*bayouPoint).xyz;`);
      // Chokepoint's catalogue finishes replace the roughness-map chunk. Both
      // those finishes and standard materials still expose the next stage.
      s.fragmentShader='uniform sampler2D bayouRoof;uniform vec4 bayouCoverBounds;varying vec3 vBayouWetPosition;\n'+
        s.fragmentShader.replace('#include <normal_fragment_begin>',`
        #include <normal_fragment_begin>
        vec2 bayouCell=(vBayouWetPosition.xz-bayouCoverBounds.x)/bayouCoverBounds.y;
        float bayouTop=bayouCoverBounds.z+texture2D(bayouRoof,bayouCell).r*bayouCoverBounds.w;
        float bayouSky=smoothstep(-.36,-.11,vBayouWetPosition.y-bayouTop);
        vec3 bayouFace=cross(dFdx(vBayouWetPosition),dFdy(vBayouWetPosition));
        float bayouUp=abs(bayouFace.y)/max(.00000001,length(bayouFace));
        float damp=bayouSky*mix(.11,.77,bayouUp*bayouUp);
        roughnessFactor=mix(roughnessFactor,.24,damp);
        diffuseColor.rgb*=1.-damp*.23;`);
    };
    mat.needsUpdate=true;
  }
}

function bayouWeather(G,root) {
  const T=G.THREE,climate=window.CZBayouClimate,storm=climate.weather==='rainstorm';
  const cover=storm?bayouRainCover(T,G.level.layout):null;
  let rain=null,time=0,flash=0,audioClock=0,shelterMix=0,lastThunder=-1;
  const sky=G.scene.getObjectByName('sky').material.uniforms;
  const baseline=sky.uHor.value.clone(),sun=G.render.sun.intensity;
  const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  if(storm){
    const scatter=new T.Color().setRGB(.39,.47,.48).multiplyScalar(.46+.54*climate.daylight);
    rain=isotopeRainStreaks(T,cover,G.quality?.name,G.level.shedLights,scatter);
    rain.mesh.name='bayou-tropical-rain';root.add(rain.mesh);
    bayouSoakMaterials(G.level.root,cover);
  }
  const rainAt=p=>storm&&p ? T.MathUtils.smoothstep(p.y-cover.heightAt(p.x,p.z),-.12,.26) : 0;
  const wetnessAt=p=>.76*rainAt(p);
  function surfaceWetness(x,z){
    return wetnessAt({x,y:(G.player?.pos?.y??0)+.48,z});
  }
  function update(dt){
    if(!storm)return;
    time+=Math.min(.25,Math.max(0,dt));
    const cycle=53,strike=19.5,phase=((time-strike+cycle*1.5)%cycle)-cycle*.5;
    flash=Math.exp(-Math.pow(phase/(phase<0?.28:.67),2))*(reduced?.19:1);
    const u=rain.uniforms;
    u.t.value=time;u.flash.value=flash;
    u.wind.value.set(3.9+1.1*Math.sin(time*.24),-2.5+.8*Math.sin(time*.32));
    u.drift.value.set(3.9*time-1.1/.24*Math.cos(time*.24),-2.5*time-.8/.32*Math.cos(time*.32));
    sky.uHor.value.copy(baseline).addScalar(flash*.29);
    G.render.sun.intensity=sun*(1+.42*flash);
    shelterMix+=(rainAt(G.camera.position)-shelterMix)*(1-Math.exp(-dt*3));
    const playing=G.game?.state==='playing'&&G.audio?.audible&&!['roundEnd','matchEnd'].includes(G.matchRounds?.state?.phase);
    const strikes=Math.floor((time-strike-.85)/cycle);
    if(playing&&strikes>lastThunder)G.audio.emitGameplaySound({type:'thunder',hearing:null,bus:'world',
      position:{x:98,y:25,z:1},range:160,gain:.29+.16*shelterMix});
    lastThunder=strikes;
    audioClock-=dt;
    if(audioClock<=0){
      audioClock=.24;
      for(const [sound,gain] of [['rain',.18*shelterMix],['rain_interior',.12*(1-shelterMix)]]){
        const loopId='bayou-'+sound;
        if(playing&&gain>.004)
          G.audio.emitGameplaySound({type:sound,bus:'world',native:true,local:true,hearing:null,loopId,gain})?.setGain?.(gain);
        else G.audio?.stopLoop?.(loopId);
      }
    }
  }
  const snapshot=()=>({...climate,rainInstances:rain?.capacity||0,rainAtEye:rainAt(G.camera.position),
    wetness:wetnessAt(G.camera.position),flash,fixtures:G.bayouPracticals.fixtures,
    litFixtures:G.bayouPracticals.lamps.length,workLights:G.bayouPracticals.workLights});
  return {rainAt,wetnessAt,surfaceWetness,update,snapshot};
}

export { bayouFirePits, bayouWeather, bayouWorkLights };
