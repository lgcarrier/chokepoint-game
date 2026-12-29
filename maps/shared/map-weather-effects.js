
// Wet only upward-facing stone, soil and metal open to the sky. A covered floor
// shares coordinates with the roof above it and must sample its own world height.
function applyMapRainWetness(root,cover,rainScale=1) {
  const materials=new Set();
  root.traverse(mesh=>{
    if(!mesh.isMesh)return;
    for(const mat of Array.isArray(mesh.material)?mesh.material:[mesh.material])
      if(mat?.isMeshStandardMaterial&&!mat.transparent)materials.add(mat);
  });
  for(const mat of materials){
    const before=mat.onBeforeCompile.bind(mat), prior=mat.customProgramCacheKey();
    mat.customProgramCacheKey=()=>prior+'-exposed-rain';
    mat.onBeforeCompile=(shader,renderer)=>{
      before(shader,renderer);
      shader.uniforms.uMapRoof={value:cover.texture};
      shader.uniforms.uMapBounds={value:cover.bounds};
      shader.uniforms.uMapRainScale={value:rainScale};
      shader.vertexShader='varying vec3 mapWetPos;\n'+shader.vertexShader.replace('#include <project_vertex>',`
        #include <project_vertex>
        vec4 mapWetVertex=vec4(transformed,1.);
        #ifdef USE_INSTANCING
          mapWetVertex=instanceMatrix*mapWetVertex;
        #endif
        mapWetPos=(modelMatrix*mapWetVertex).xyz;`);
      shader.fragmentShader='varying vec3 mapWetPos;uniform sampler2D uMapRoof;uniform vec4 uMapBounds;uniform float uMapRainScale;\n'+
        shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
          #include <roughnessmap_fragment>
          vec2 mapRoofUv=(mapWetPos.xz-uMapBounds.x)/uMapBounds.y;
          float mapTop=uMapBounds.z+texture2D(uMapRoof,mapRoofUv).r*uMapBounds.w;
          float mapRain=smoothstep(-.29,-.02,mapWetPos.y-mapTop);
          vec3 mapFace=cross(dFdx(mapWetPos),dFdy(mapWetPos));
          float mapUp=abs(mapFace.y)/max(length(mapFace),.00000001);
          float mapDamp=uMapRainScale*mapRain*mix(.12,.83,mapUp*mapUp);
          roughnessFactor=mix(roughnessFactor,.26,mapDamp);
          diffuseColor.rgb*=1.-mapDamp*.19;`);
    };
    mat.needsUpdate=true;
  }
}

function createMapFlames(T,root,sites,night,mapId) {
  const clock={value:0},lights=[];
  if(night<.025)return {lights,active:0,sites,update(){}};

  // Stable world positions with camera-facing soft flame tongues. All
  // sources share one material, one animated draw and no particle allocations.
  const centers=[],uv=[],sizes=[],fireType=[],phases=[];
  for(let i=0;i<sites.length;i++){
    const s=sites[i];
    const flames=s.fire?6:2;
    for(let j=0;j<flames;j++){
      const angle=j*2.40,rad=s.fire?.12:.018;
      for(const [u,v] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
        centers.push(s.x+Math.sin(angle)*rad,s.tip,s.z+Math.cos(angle)*rad);
        uv.push(u,v);sizes.push(s.fire?.38:.15,s.fire?.53+.20*Math.cos(angle):.26);
        fireType.push(s.fire?1:0);phases.push(i*2.43+j*3.75);
      }
    }
  }
  const g=new T.BufferGeometry();
  for(const [id,values,width] of [['position',centers,3],['uv',uv,2],['size',sizes,2],['hearth',fireType,1],['phase',phases,1]])
    g.setAttribute(id,new T.Float32BufferAttribute(values,width));
  g.computeBoundingSphere();g.boundingSphere.radius+=1;
  const m=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
    uniforms:{time:clock,intensity:{value:night}},vertexShader:`
      attribute vec2 size;attribute float hearth,phase;uniform float time;
      varying vec2 p;varying float warm,seed;
      void main(){
        p=uv;warm=hearth;seed=phase;vec4 eye=modelViewMatrix*vec4(position,1.);
        eye.x+=(uv.x-.5)*size.x+uv.y*uv.y*(.04*sin(time*4.3+phase)+.017*sin(time*8.1-phase));
        eye.y+=uv.y*size.y*(1.+.11*sin(time*6.+phase));
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader:`uniform float time,intensity;varying vec2 p;varying float warm,seed;
      void main(){
        float y=p.y;
        float u=abs(p.x-.5+.075*y*sin(9.*y-time*5.+seed));
        float r=max(.005,pow(1.-y,.78)*(.42+.045*sin(13.*y-time*4.+seed)));
        float skin=1.-smoothstep(.52,1.,u/r);
        float core=(1.-smoothstep(.02,.58,u/r))*(1.-smoothstep(.30,.80,y));
        vec3 edge=mix(vec3(1.,.065,.014),vec3(1.,.235,.015),warm);
        vec3 hot=mix(edge,mix(vec3(1.,.42,.18),vec3(1.,.74,.28),warm),core);
        gl_FragColor=vec4(hot*(2.4+1.8*core),skin*smoothstep(0.,.09,y)*(1.-smoothstep(.83,1.,y))*intensity);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`});
  const fireMesh=new T.Mesh(g,m);fireMesh.name=mapId+'-fire-and-flare-tips';fireMesh.renderOrder=3;root.add(fireMesh);
  for(const s of sites){
    const light=new T.PointLight(s.fire?0xff9f47:0xff613a,0,s.fire?17:11.5,2);
    light.position.set(s.x,s.tip+(s.fire?.40:.18),s.z);
    light.name=mapId+'-'+s.id;root.add(light);lights.push(light);s.light=light;
  }
  return {lights,sites,active:sites.length,update(dt){
    clock.value+=dt;
    for(const s of sites){
      const t=clock.value+(s.x+s.z)*.33;
      s.light.intensity=(s.fire?74:31)*night*(.94+.055*Math.sin(t*6.3)+.023*Math.sin(t*11.1));
    }
  }};
}

export { applyMapRainWetness, createMapFlames };
