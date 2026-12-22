
// Two scales of wind-packed powder, with separate fine crystal grain.
// The noise repeats at the tile edge so the broad drifts can cross batches.
function basiliqueSnowField(T){
  const n=256,data=new Uint8Array(n*n*4);
  let seed=67129;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const field=Float32Array.from({length:n*n},random);
  function noise(x,y,size){
    const u=x*size/n,v=y*size/n,i=Math.floor(u),j=Math.floor(v);
    const a=u-i,b=v-j,s=a*a*(3-2*a),t=b*b*(3-2*b);
    const l=i%size,r=(i+1)%size,lo=(j%size)*n,hi=((j+1)%size)*n;
    return (1-t)*(field[lo+l]*(1-s)+field[lo+r]*s)+t*(field[hi+l]*(1-s)+field[hi+r]*s);
  }
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const i=4*(x+y*n),f=noise(x,y,8),detail=noise(x,y,32);
    data[i]=255*(.49*f+.26*noise(x,y,16)+.17*detail+.08*noise(x,y,64));
    data[i+1]=255*random();
    data[i+2]=128+Math.floor(80*Math.sin(y*.19634954+f*10+detail*2));
    data[i+3]=255;
  }
  const map=new T.DataTexture(data,n,n);
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;
  map.generateMipmaps=true;map.needsUpdate=true;
  return map;
}

// Material hooks retain the map's stone patina, lamp spill and oxide
// markings. Test the surface against the same chart as the actual flakes.
function basiliqueSnowCover(T,root,cover,storm,surface){
  const field=basiliqueSnowField(T),materials=new Set();
  root.traverse(o=>{
    if(!o.isMesh)return;
    for(const m of Array.isArray(o.material)?o.material:[o.material]){
      if(m?.isMeshStandardMaterial&&!m.transparent&&!m.alphaTest&&!/lantern|leadlight|glass|seal|banner|water/.test(m.name))materials.add(m);
    }
  });
  for(const m of materials){
    const previous=m.onBeforeCompile.bind(m),key=m.customProgramCacheKey();
    m.customProgramCacheKey=()=>key+'-snow-'+(surface?.id??'basilique');
    m.onBeforeCompile=(shader,renderer)=>{
      previous(shader,renderer);
      shader.uniforms.uSnowRoof={value:cover.texture};
      shader.uniforms.uSnowBounds={value:cover.bounds};
      shader.uniforms.uPowder={value:field};
      shader.uniforms.uSnowDepth={value:storm?.14:0};
      shader.vertexShader='varying vec3 snowPoint;\n'+shader.vertexShader.replace('#include <project_vertex>',`
        #include <project_vertex>
        vec4 snowVertex=vec4(transformed,1.);
        #ifdef USE_INSTANCING
          snowVertex=instanceMatrix*snowVertex;
        #endif
        snowPoint=(modelMatrix*snowVertex).xyz;`);
      shader.fragmentShader=`varying vec3 snowPoint;
        uniform sampler2D uSnowRoof,uPowder;
        uniform vec4 uSnowBounds;
        uniform float uSnowDepth;
      `+shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        vec2 groundXZ=snowPoint.xz;
        vec2 snowUv=(groundXZ-uSnowBounds.x)/uSnowBounds.y;
        vec3 faceSnow=cross(dFdx(snowPoint),dFdy(snowPoint));
        float slope=faceSnow.y/max(length(faceSnow),1.e-9);
        vec3 driftSnow=texture2D(uPowder,groundXZ*.089).rgb;
        vec3 grainSnow=texture2D(uPowder,groundXZ*.71).rgb;
        float fleck=driftSnow.r*.67+grainSnow.r*.27+grainSnow.g*.06;
        ${surface?.accumulation??`
        float snowTop=uSnowBounds.z+texture2D(uSnowRoof,snowUv).r*uSnowBounds.w;
        float exposed=smoothstep(-.30,-.11,snowPoint.y-snowTop);
        if(any(lessThan(snowUv,vec2(0.)))||any(greaterThanEqual(snowUv,vec2(1.))))exposed=1.;
        // Compacted routes along the pilgrim boards and across the boulevard.
        float tread=1.-smoothstep(.72,1.78,abs(snowPoint.x-49.+.28*sin(.48*snowPoint.z)));
        tread*=smoothstep(38.,41.,snowPoint.z)*(1.-smoothstep(71.,73.,snowPoint.z));
        float lane=abs(abs(snowPoint.x-50.+.29*sin(.35*snowPoint.z))-.86);
        float wheel=(1.-smoothstep(.10,.24,lane))*smoothstep(97.,100.,snowPoint.z);
        float buildUp=fleck+uSnowDepth-.34*tread-.33*wheel;
        `}
        float snow=exposed*smoothstep(.47,.88,slope+(fleck-.5)*.47)*
          mix(.09,.98,smoothstep(.12,.53,buildUp));
        vec3 powder=vec3(.69,.782,.898)*(.80+.19*grainSnow.r+.095*grainSnow.g+.046*driftSnow.b);
        diffuseColor.rgb=mix(diffuseColor.rgb,powder,snow);
        roughnessFactor=mix(roughnessFactor,.88,snow);
      `).replace('#include <metalnessmap_fragment>',`
        #include <metalnessmap_fragment>
        metalnessFactor*=1.-snow;`);
    };
    m.needsUpdate=true;
  }
  return materials.size;
}

// Flakes stay in world space while the view turns. Wrap only at the faded
// edge of the volume. In a squall, project the crosswind onto the image
// plane to elongate each flake along its own trajectory.
function basiliqueSnowfall(T,root,cover,climate,drift,quality){
  const storm=climate.weather==='snowstorm';
  const count=({low:1800,medium:2800,high:4000,ultra:5000}[quality]||2400)*(storm?4:1);
  const g=new T.InstancedBufferGeometry(),seeds=new Float32Array(4*count);
  let state=8484;
  for(let i=0;i<seeds.length;i++)seeds[i]=(state=Math.imul(1664525,state)+1013904223>>>0)/4294967296;
  g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,-1,1,0,1,1,0],3));
  g.setIndex([0,1,2,2,1,3]);g.instanceCount=count;
  g.setAttribute('seed',new T.InstancedBufferAttribute(seeds,4));
  const uniforms={time:{value:0},drift,wind:{value:new T.Vector2()},cover:{value:cover.texture},
    bounds:{value:cover.bounds},light:{value:.37+.88*climate.daylight}};
  const material=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,
    vertexShader:`
      uniform vec4 bounds;
      uniform float time;
      uniform vec2 drift,wind;
      uniform sampler2D cover;
      attribute vec4 seed;
      varying vec2 uvSnow;
      varying float opacity;
      void main(){
        vec3 extent=vec3(45.,23.,45.);
        float phase=seed.x*52.+seed.z*62.+time*(.84+.76*seed.w);
        float fall=${storm?'1.26+1.18':'0.57+.76'}*seed.w;
        float carry=.70+.51*seed.y;
        vec3 offset=vec3(drift.x*carry+.29*sin(phase),-time*fall,drift.y*carry+.39*cos(.86*phase));
        vec3 r=mod(seed.xyz*extent+offset-cameraPosition+extent*.5,extent)-extent*.5;
        vec3 p=cameraPosition+r;
        vec2 table=(p.xz-bounds.x)/bounds.y;
        float roof=bounds.z+texture2D(cover,table).r*bounds.w;
        float d=length(r);
        opacity=smoothstep(roof+.045,roof+.42,p.y)*smoothstep(.42,1.65,d)*
          (1.-smoothstep(16.,22.4,d))*(1.-smoothstep(8.,11.46,abs(r.y)))*(.47+.48*seed.w);
        if(opacity<.005){gl_Position=vec4(2.,2.,2.,1.);return;}
        vec4 eye=viewMatrix*vec4(p,1.);
        vec3 v=mat3(viewMatrix)*vec3(wind.x*carry,-fall,wind.y*carry);
        vec2 vel=v.xy-eye.xy*v.z/min(-.2,eye.z);
        float speed=length(vel);
        vec2 axis=speed<.001?vec2(0.,1.):vel/speed;
        float size=.009+.017*seed.w+.00083*d;
        eye.xy+=vec2(axis.y,-axis.x)*position.x*size+axis*position.y*(size+.0038*speed);
        gl_Position=projectionMatrix*eye;uvSnow=position.xy;
      }`,
    fragmentShader:`
      uniform float light;
      varying float opacity;
      varying vec2 uvSnow;
      void main(){
        float a=opacity*(1.-smoothstep(.035,1.,dot(uvSnow,uvSnow)));
        gl_FragColor=vec4(vec3(.86,.94,1.)*light,a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`});
  const mesh=new T.Mesh(g,material);mesh.name='basilique-snowfall';mesh.frustumCulled=false;
  root.add(mesh);
  return mesh;
}

function basiliqueWinter(G,root,cover,climate,drift,reduced,surface){
  const storm=climate.weather==='snowstorm',T=G.THREE;
  const materials=basiliqueSnowCover(T,root,cover,storm,surface);
  const mesh=reduced?null:basiliqueSnowfall(T,root,cover,climate,drift,G.quality?.name);
  let outdoors=1;
  return {mesh,materials,update(time,dt,gust,fog,speed){
    if(mesh){
      const u=mesh.material.uniforms;
      u.time.value=time;
      u.wind.value.set(speed*(5.4+1.45*Math.sin(time*.32)),speed*(-1.8+.67*Math.cos(time*.21)));
    }
    if(storm){
      const p=G.camera.position,under=p.y+.18<cover.heightAt(p.x,p.z);
      outdoors+=((under?0:1)-outdoors)*(1-Math.exp(-dt*3));
      const squall=outdoors*(reduced?.76:.55+.45*gust);
      // Keep the dome legible from the lower stair even in a strong gust.
      fog.near=36-23*squall;fog.far=162-50*squall;
    }
  }};
}

// Shallow packed ridges on the outside edges of the actual stair treads.
// Keep their ends behind each nosing and leave the middle flight open.
function basiliqueSnowBanks(T,draw,treads){
  const m=new T.MeshStandardMaterial({name:'basilique-packed-snow',color:0xe6edf7,roughness:.93,vertexColors:true});
  for(const {f,y,z,step} of treads)for(const side of [-1,1]){
    if(f.surface==='wood'||(f.x0===52&&side<0)||(f.x1===46&&side>0))continue;
    const x=side<0?f.x0:f.x1;
    const pt=(u,v)=>{
      const depth=z+step*(.016+v*.93);
      const mound=.73+.16*Math.sin(3.12*depth+x)+.11*Math.cos(7.04*depth);
      return [x-side*(.09+u*mound*.79),y-.011+(.043+.077*mound)*(1-u*u)*Math.sin(Math.PI*v),depth];
    };
    for(let i=0;i<3;i++)for(let j=0;j<4;j++){
      const a=i/3,b=(i+1)/3,c=j/4,d=(j+1)/4;
      const A=pt(a,c),B=pt(b,c),C=pt(b,d),D=pt(a,d);
      draw.polygon(m,[A,B,C],[0,1,0]);draw.polygon(m,[A,C,D],[0,1,0]);
    }
  }
}

export { basiliqueSnowBanks, basiliqueWinter };
