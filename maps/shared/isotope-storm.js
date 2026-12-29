
// Highest solid surface at each half-metre column. The same field masks the
// actual falling streaks, the exposed listener and first-person wetness.
function isotopeRainCover(T,layout,{size=240,origin=-8,span=120,bottom=-15,range=32}={}) {
  const pixels=new Uint8Array(size*size);
  const first=x=>Math.max(0,Math.ceil((x-origin)*size/span-.5));
  const last=x=>Math.min(size-1,Math.floor((x-origin)*size/span-.5));
  function record(x0,z0,x1,z1,height) {
    for(let j=first(z0);j<=last(z1);j++)for(let i=first(x0);i<=last(x1);i++){
      const x=origin+(i+.5)*span/size,z=origin+(j+.5)*span/size;
      const y=height(x,z);
      if(y===undefined)continue;
      const value=Math.max(0,Math.min(255,Math.ceil((y-bottom)*255/range)));
      const k=i+j*size;pixels[k]=Math.max(pixels[k],value);
    }
  }
  for(const {min,max} of [...layout.boxes,...layout.glass])
    record(min[0],min[2],max[0],max[2],()=>max[1]);
  for(const r of layout.ramps){
    const i=r.axis==='x'?0:2;
    record(r.min[0],r.min[2],r.max[0],r.max[2],(x,z)=>
      r.ya+(r.yb-r.ya)*((i===0?x:z)-r.min[i])/(r.max[i]-r.min[i]));
  }
  // Roofs and slanted walkway decks on authored maps may cross a lower lane.
  // Rasterize their actual triangles so rain still falls beside the deck.
  for(const points of layout.rainFaces||[])for(let k=2;k<points.length;k++){
    const [a,b,c]=[points[0],points[k-1],points[k]];
    const bx=b[0]-a[0],bz=b[2]-a[2],cx=c[0]-a[0],cz=c[2]-a[2],det=bx*cz-bz*cx;
    if(Math.abs(det)<1e-6)continue;
    record(Math.min(a[0],b[0],c[0]),Math.min(a[2],b[2],c[2]),Math.max(a[0],b[0],c[0]),Math.max(a[2],b[2],c[2]),(x,z)=>{
      const u=((x-a[0])*cz-(z-a[2])*cx)/det,v=(bx*(z-a[2])-bz*(x-a[0]))/det;
      if(u>=0&&v>=0&&u+v<=1)return a[1]+u*(b[1]-a[1])+v*(c[1]-a[1]);
    });
  }
  function heightAt(x,z) {
    const i=Math.floor((x-origin)*size/span),j=Math.floor((z-origin)*size/span);
    return i<0||i>=size||j<0||j>=size?bottom:bottom+pixels[i+j*size]/255*range;
  }
  // A headless room needs the same roof heights for hearing, without a GPU.
  if(!T)return {heightAt};
  const texture=new T.DataTexture(pixels,size,size,T.RedFormat,T.UnsignedByteType);
  texture.minFilter=texture.magFilter=T.NearestFilter;
  texture.generateMipmaps=false;texture.needsUpdate=true;
  return {texture,bounds:new T.Vector4(origin,span,bottom,range),time:{value:0},heightAt};
}

function isotopeRainStreaks(T,cover,quality,lamps,skyLight=new T.Color(.33,.47,.73),density=1) {
  const budget=({test:1200,low:1100,medium:1700,high:2200,ultra:2700})[quality]||1700;
  const capacity=Math.round(budget*density);
  const geom=new T.InstancedBufferGeometry();
  geom.setIndex([0,1,2,2,1,3]);
  geom.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,-1,1,0,1,1,0],3));
  const seeds=new Float32Array(capacity*4);
  let seed=0x15070fe;
  for(let i=0;i<seeds.length;i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;seeds[i]=seed/4294967296;
  }
  geom.setAttribute('seed',new T.InstancedBufferAttribute(seeds,4));geom.instanceCount=capacity;
  const spots=lamps.filter(lamp=>lamp.isSpotLight);
  const uniforms={t:{value:0},flash:{value:0},wind:{value:new T.Vector2()},drift:{value:new T.Vector2()},
    lampPos:{value:spots.map(l=>new T.Vector4(l.position.x,l.position.y,l.position.z,l.distance))},
    lampAxis:{value:spots.map(l=>{const a=l.target.position.clone().sub(l.position).normalize();return new T.Vector4(a.x,a.y,a.z,Math.cos(l.angle));})},
    lampColor:{value:spots.map(l=>l.color)},
    cover:{value:cover.texture},bounds:{value:cover.bounds},skyLight:{value:skyLight}};
  // GLSL arrays must have at least one element. Some drivers still report
  // that element as active even when the spotlight loop has zero iterations.
  if(!spots.length){
    uniforms.lampPos.value.push(new T.Vector4());
    uniforms.lampAxis.value.push(new T.Vector4());
    uniforms.lampColor.value.push(new T.Color(0));
  }
  const mat=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,depthTest:true,
    vertexShader:`
      attribute vec4 seed;
      uniform float t,flash;uniform vec2 wind,drift; uniform vec4 bounds;uniform sampler2D cover;
      uniform vec3 skyLight;
      uniform vec4 lampPos[${Math.max(1,spots.length)}],lampAxis[${Math.max(1,spots.length)}];uniform vec3 lampColor[${Math.max(1,spots.length)}];
      varying float opacity;varying vec2 dropUv;varying vec3 scatter;
      void main(){
        vec3 extent=vec3(39.,19.,39.);
        float speed=12.+6.*seed.w;
        vec3 movement=vec3(wind.x,-speed,wind.y);
        vec3 p=seed.xyz*extent+vec3(drift.x*(.85+.3*seed.w),-t*speed,drift.y*(.85+.3*seed.w));
        vec3 rel=mod(p-cameraPosition+extent*.5,extent)-extent*.5;
        p=rel+cameraPosition;
        vec2 uv=(p.xz-bounds.x)/bounds.y;
        float top=bounds.z;
        if(all(greaterThanEqual(uv,vec2(0.)))&&all(lessThan(uv,vec2(1.))))top+=texture2D(cover,uv).r*bounds.w;
        float side=length(rel.xz);
        float air=smoothstep(top+.23,top+.65,p.y)*(1.-smoothstep(22.,38.,p.y));
        opacity=air*smoothstep(1.45,3.4,length(rel))*(1.-smoothstep(15.,19.4,side))*
          (1.-smoothstep(7.3,9.45,abs(rel.y)))*(.19+.25*seed.w+.12*flash);
        if(opacity<.004){gl_Position=vec4(2.,2.,2.,1.);return;}
        scatter=skyLight;
        for(int i=0;i<${spots.length};i++){
          vec3 from=p-lampPos[i].xyz;float reach=length(from);
          float beam=smoothstep(lampAxis[i].w,lampAxis[i].w+.12,dot(from/max(.01,reach),lampAxis[i].xyz));
          scatter+=lampColor[i]*beam*(1.-smoothstep(0.,lampPos[i].w,reach))*1.45;
        }
        vec4 eye=viewMatrix*vec4(p,1.);
        vec3 v=mat3(viewMatrix)*movement;
        vec2 screen=v.xy-eye.xy*v.z/min(-.2,eye.z);float projection=length(screen);
        vec2 axis=screen/max(.001,projection),crossing=vec2(axis.y,-axis.x);
        float width=.007+.004*seed.w+.00068*length(rel);
        eye.xy+=crossing*width*position.x+axis*projection*(.007+.0055*seed.w)*position.y;
        dropUv=position.xy;gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader:`varying float opacity;varying vec2 dropUv;varying vec3 scatter;uniform float flash;
      void main(){float a=opacity*(1.-abs(dropUv.x))*(1.-.68*abs(dropUv.y));
        gl_FragColor=vec4(mix(scatter,vec3(.80,.87,1.),flash*.80),a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`});
  const mesh=new T.Mesh(geom,mat);
  mesh.name='isotope-wind-driven-rain';mesh.frustumCulled=false;mesh.renderOrder=4;
  return {mesh,uniforms,capacity};
}

function createIsotopeStorm(G,root) {
  const T=G.THREE,cover=G.level.rainCover;
  const rain=isotopeRainStreaks(T,cover,G.quality?.name,G.level.shedLights);root.add(rain.mesh);
  const sky=G.scene.getObjectByName('sky').material.uniforms;
  const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const seaTime=cover.time,sheet={value:0},baseKey=G.render.sun.intensity;
  const thunderPoint={x:109,y:42,z:-64};
  let clock=0,preview=null,flash=0,gust=0,audioClock=0,lastCycle=-1,rainMix=0;
  const cycle=53,firstStrike=21.3;
  const rainAt=p=>p && p.y+.16>=cover.heightAt(p.x,p.z)?1:0;
  const wetnessAt=p=>rainAt(p)*(.56+.19*gust);
  const descriptor=(type,gain)=>({type,local:true,native:true,hearing:null,bus:'world',
    loopId:'isotope-storm-'+type,gain});
  function updateAudio(t,dt) {
    const audio=G.audio;
    if(!audio?.emitGameplaySound)return;
    const playing=G.game?.state==='playing' && audio.audible;
    const currentCycle=Math.floor((t-firstStrike-.68)/cycle);
    if(currentCycle>lastCycle && playing && preview===null)
      audio.emitGameplaySound({type:'thunder',position:thunderPoint,bus:'world',hearing:null,range:250,
        gain:rainAt(G.camera.position) ? .50 : .25});
    lastCycle=currentCycle;
    rainMix+=(rainAt(G.camera.position)-rainMix)*(1-Math.exp(-dt*3.2));
    audioClock-=dt;if(audioClock>0)return;audioClock=.20;
    for(const [name,gain] of [['rain',.16*rainMix*(.8+.2*gust)],['rain_interior',.11*(1-rainMix)]]){
      const id='isotope-storm-'+name;
      if(!playing || preview!==null || gain<.004){audio.stopLoop?.(id);continue;}
      // Re-acquire on this slow cadence: the shared mixer clears loop handles
      // between rounds and when the audio context is suspended.
      audio.emitGameplaySound(descriptor(name,gain))?.setGain(gain);
    }
  }
  function apply(t) {
    const phase=((t-firstStrike+cycle/2)%cycle+cycle)%cycle-cycle/2;
    // One broad sheet pulse with a smooth crest; no rapid consecutive flashes.
    flash=Math.exp(-Math.pow(phase/(phase<0 ? .26 : .71),2))*(reduced ? .30 : 1);
    gust=.54+.25*Math.sin(t*.47)+.18*Math.sin(t*.19+.8);
    const ux=5.8+.92*Math.sin(t*.36),uz=-1.8+1.15*Math.sin(t*.21);
    rain.uniforms.t.value=seaTime.value=t;
    rain.uniforms.flash.value=sheet.value=flash;
    rain.uniforms.wind.value.set(ux,uz);
    rain.uniforms.drift.value.set(5.8*t-.92/.36*Math.cos(t*.36),-1.8*t-1.15/.21*Math.cos(t*.21));
    sky.uIsotopeTime.value=t;sky.uIsotopeFlash.value=flash;
    G.render.sun.intensity=baseKey*(1+.28*flash);
  }
  function update(dt) {
    const step=Number.isFinite(dt)?Math.max(0,Math.min(dt,.25)):0;
    if(preview===null)clock+=step;
    const t=preview??clock;
    apply(t);updateAudio(t,step);
  }
  function setPreviewTime(value) {
    if(value!==null&&!Number.isFinite(value))throw new TypeError('Expected finite storm seconds or null');
    preview=value===null?null:Math.max(0,value);
    lastCycle=Math.floor(((preview??clock)-firstStrike-.68)/cycle);
    apply(preview??clock);
  }
  function snapshot() {
    return {time:preview??clock,fixed:preview!==null,flash,gust,wind:rain.uniforms.wind.value.toArray(),
      rainInstances:rain.capacity,rainAtEye:rainAt(G.camera.position),wetness:wetnessAt(G.camera.position),
      seaLevel:-13.3,baselineTime:8,flashTime:firstStrike,thunderRange:250};
  }
  apply(0);
  return {update,setPreviewTime,snapshot,rainAt,wetnessAt,seaTime,sheet,cover};
}

export { createIsotopeStorm, isotopeRainCover, isotopeRainStreaks };
