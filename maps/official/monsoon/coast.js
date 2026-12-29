import { sandstonePalmCrown } from '../../shared/sandstone-palms.js';
import { chasmMountainRelief, chasmTriplanarReliefShader } from '../../shared/chasm-environment.js';
import { bayouCypressBark, bayouPlantAtlas } from '../bayou/bayou-wetlands.js';
import { buildWater, tide } from './water.js';
import { hotel } from './hotel.js';
import { understory } from './understory.js';

const {sin,cos,PI}=Math;

// The Sandstone fronds and their central ribs use one gust and displacement
// field. The joint is fixed. Tip flex increases toward the exposed feathers.
function crowns(T,group,palms,clock,climate) {
  const pose=new T.Object3D(),color=new T.Color();
  const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const wind={value:reduced?0:.18+.82*climate.rainIntensity};
  for(const [part,geo] of Object.entries(sandstonePalmCrown(T))){
    // Lower the newer fronds towards the mature canopy. The Sandstone
    // feather has five vertices (foot, edge, ridge, tip, opposite edge).
    const {position,uv,color:tint}=geo.attributes;
    for(let i=0;i<position.count;i++){
      const v=position.getY(i)-.611;
      if(v>0)position.setY(i,.611+v/(1+.93*v));
    }
    if(part==='interior-lime'){
      const foot=new T.Vector3(),ridge=new T.Vector3(),point=new T.Vector3();
      for(let i=0;i<uv.count;i+=5){
        foot.fromBufferAttribute(position,i);
        ridge.fromBufferAttribute(position,i+2);
        const width=1.27+.35*cos(i*3.22),length=.98+.17*sin(i*2.75);
        const twist=.27*sin(1.76*i),droop=.021*cos(i*1.59)-.009;
        for(let j=i+1;j<i+5;j++){
          point.fromBufferAttribute(position,j);
          if(j===i+1||j===i+4)point.lerp(ridge,1-width);
          point.sub(foot).multiplyScalar(length);
          const x=point.x,z=point.z,v=uv.getY(j);
          point.x=cos(twist*v)*x+sin(twist*v)*z;
          point.z=cos(twist*v)*z-sin(twist*v)*x;
          point.y+=droop*v*v;
          point.add(foot);
          position.setXYZ(j,point.x,point.y,point.z);
          const gain=1+.19*sin(i*1.21)+.26*v;
          tint.setXYZ(j,tint.getX(j)*gain,tint.getY(j)*gain,tint.getZ(j)*gain);
        }
      }
    }
    geo.computeVertexNormals();
    const mat=new T.MeshStandardMaterial({name:'monsoon-'+part,
      color:part==='interior-leaf'?0x9c9949:0x679448,roughness:.61,side:T.DoubleSide,vertexColors:true});
    mat.customProgramCacheKey=()=> 'monsoon-coconut';
    mat.onBeforeCompile=s=>{
      Object.assign(s.uniforms,{frondTime:clock,palmWind:wind});
      s.vertexShader='uniform float frondTime,palmWind;\n'+s.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        vec3 offset=mat3(instanceMatrix)*(position-vec3(0.,.611,0.));
        float phase=dot(instanceMatrix[3].xz,vec2(.21,-.07));
        float gust=sin(phase+frondTime*1.82)+.32*sin(phase*1.9+frondTime*3.84);
        float flutter=sin(frondTime*4.21+offset.x*1.5-offset.z*1.8+phase);
        vec3 flex=vec3(.23*gust+.15,.094*flutter-.075*gust,-.076*gust);
        vec3 shift=flex*palmWind*smoothstep(.12,4.,length(offset));
        transformed+=vec3(dot(shift,instanceMatrix[0].xyz)/dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz),
          dot(shift,instanceMatrix[1].xyz)/dot(instanceMatrix[1].xyz,instanceMatrix[1].xyz),
          dot(shift,instanceMatrix[2].xyz)/dot(instanceMatrix[2].xyz,instanceMatrix[2].xyz));
      `);
    };
    const mesh=new T.InstancedMesh(geo,mat,palms.length);
    mesh.name=mat.name;mesh.castShadow=true;mesh.receiveShadow=true;
    for(const [i,{x,y,z,yaw,h,w}] of palms.entries()){
      pose.position.set(x,y,z);pose.rotation.y=yaw;pose.scale.set(w,h,w);
      pose.updateMatrix();
      mesh.setMatrixAt(i,pose.matrix);
      mesh.setColorAt(i,color.setRGB(.88+.22*sin(i),.87+.19*cos(i*2.91),.78+.21*sin(i*1.76)));
    }
    mesh.computeBoundingSphere();mesh.boundingSphere.radius+=.58;group.add(mesh);
  }
}

// The upper right quarter of the local atlas is free here. A continuous
// crown with a ragged edge survives the distant mips better than individual
// fronds. The scattered leaves stay inside a gutter around the cutout.
function broadleaf(map){
  const ctx=map.image.getContext('2d');
  ctx.save();
  ctx.translate(512,0);
  ctx.clearRect(0,0,512,512);
  let seed=19227;
  const sample=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  function leaves(x,y,w,h,color){
    ctx.fillStyle=color;
    ctx.beginPath();ctx.ellipse(x,y,w,h,0,0,2*PI);ctx.fill();
  }
  leaves(256,302,137,169,'#51633b');
  for(let i=0;i<42;i++){
    const a=i*2.4,r=Math.sqrt(sample());
    const x=256+155*r*cos(a),y=229+123*r*sin(a)+76*Math.abs(r*cos(a));
    const radius=31+36*sample(),tone=76+32*sample();
    leaves(x,y,radius,radius*.83,'#526939');
    for(let j=0;j<110;j++){
      const t=j*2.4,d=radius*Math.sqrt(sample()),v=d*sin(t);
      const light=51-.068*(y+v)-v*.14+17*sample();
      leaves(x+d*cos(t),y+v,6+13*sample(),5+10*sample(),`hsl(${tone},34%,${light}%)`);
    }
  }
  ctx.restore();
  map.needsUpdate=true;
}

function nursery(G,group,draw,kit,rand){
  const T=G.THREE,bark=bayouCypressBark(T),spray=bayouPlantAtlas(T),palms=[];
  bark.name='monsoon-palm-trunks';bark.side=T.DoubleSide;
  // Frond scars cross the vertical bark fibres. The trunk UVs cover one
  // turn around the palm and use metres along its stem, even on a lean.
  bark.customProgramCacheKey=()=> 'monsoon-palm-bark';
  bark.onBeforeCompile=s=>{
    s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      float growth=15.*vMapUv.y+.13*sin(6.283185*vMapUv.x+4.*vMapUv.y)
        +.025*sin(25.13274*vMapUv.x)+.28*diffuseColor.g;
      float ring=fract(growth);
      float lip=smoothstep(.04,.14,ring)*(1.-smoothstep(.17,.31,ring));
      float split=1.-smoothstep(.035,.14,min(ring,1.-ring));
      float close=1.-smoothstep(.14,.65,fwidth(growth));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.31,.23,.15),.24+.37*lip*close)*(1.-.6*split*close);
    `);
  };
  spray.name='monsoon-garden';spray.alphaTest=.32;spray.color.setHex(0xc9edce);
  broadleaf(spray.map);
  const shade=kit.gravel.clone();
  shade.name='monsoon-ground-cover';shade.color.setRGB(.13,.32,.093);
  const uv=[[.003,.503],[.497,.503],[.497,.997],[.003,.997]];
  const grass=uv.map(([u,v])=>[u,v-.5]);
  const trees=uv.map(([u,v])=>[u+.5,v]);
  function bush(x,y,z,w,h,fern=false){
    for(let i=0;i<(w>3?3:5);i++){
      const a=i*2.399+x,yaw=cos(a),s=sin(a),r=w*(.34+.28*rand()),tall=h*(.71+.52*rand());
      const v=(side,t)=>[x+r*(side*s+.89*t*yaw),y-.055+t*tall,z+r*(side*yaw-.89*t*s)];
      draw.face(spray,[v(-1,0),v(1,0),v(1,1),v(-1,1)],[yaw,.47,-s],.72+.48*rand(),fern?grass:uv);
    }
  }
  function garden(x,y,z,w,h){
    bush(x,y,z,w,h);
    if(G.visual?.foliage)G.visual.foliage.plant(group,'fern',[x,y-.03,z],w*1.46,h*1.16);
    const a=rand()*6.28;
    // Red-orange heliconia bracts alternate about a slender upright stem.
    const base=[x,y,z],tip=[x+.16*w*cos(a),y+h*1.06,z+.16*w*sin(a)];
    draw.beam(kit.foliage,base,tip,.016,.016,3);
    for(let i=0;i<6;i++){
      const p=tip.map((v,j)=>v+(base[j]-v)*.044*i),theta=a+PI*i+.09*i;
      const len=(.076+.02*i)*w;
      const lobe=(r,s,d)=>[p[0]+len*(r*cos(theta)+s*sin(theta)),p[1]+d*h,p[2]+len*(r*sin(theta)-s*cos(theta))];
      const left=lobe(.36,-.19,.031),right=lobe(.36,.19,.031),end=lobe(1,0,.09),low=lobe(.41,0,-.025);
      for(const edge of [left,right])draw.face(i<2?kit.lemon:kit.tomato,[p,edge,end,low]);
    }
  }
  function palm(x,y,z,h,fixed=false){
    const yaw=rand()*PI*2,w=h*(.47+.088*rand());
    const lean=(fixed?.018:.14)*h*(rand()-.5);
    const dx=lean*cos(yaw),dz=lean*sin(yaw),stem=.611*h;
    const at=t=>[x+dx*t*t,y+stem*t,z+dz*t*t];
    let last,prev;
    for(const [t,r] of [[-.016,.31],[.045,.236],[.27,.191],[.53,.171],[.86,.16],[.94,.194],[.99,.33],[1.022,.14]]){
      const p=at(t);
      const ring=Array.from({length:9},(_,i)=>[p[0]+r*cos(i*PI/4),p[1],p[2]+r*sin(i*PI/4)]);
      if(last)for(let k=0;k<8;k++){
        const u=k*1.5/8,U=(k+1)*1.5/8,v=prev*stem,V=t*stem;
        draw.face(bark,[last[k],last[k+1],ring[k+1],ring[k]],
          [cos((k+.5)*PI/4),0,sin((k+.5)*PI/4)],.88+.1*rand(),[[u,v],[U,v],[U,V],[u,V]]);
      }
      last=ring;prev=t;
    }
    palms.push({x:x+dx,y,z:z+dz,h,w,yaw});
    if(fixed)garden(x,y,z,.7,.63);
    else bush(x,y,z,1.82,1.31);
  }
  // The island is unreachable. Aim one crown towards the lagoon, bury its
  // lower third in the rock and avoid a dark vertical seam down the centre.
  function canopy(x,y,z,a,w,h){
    const turn=Math.atan2(47-x,z-48)+.34*sin(a);
    const p=(r,t)=>[x+w*r*cos(turn),y+t*h,z+w*r*sin(turn)];
    draw.face(spray,[p(-.72,-.54),p(.72,-.54),p(.72,1.13),p(-.72,1.13)],
      [sin(turn),0,-cos(turn)],.91+.2*cos(a),trees);
  }
  return {shade,palms,palm,bush,garden,canopy};
}

// Chasm's mineral chart wraps the outer headlands without seams. The green
// canopy thins along sheer faces, fractures and the wave-scoured foreshore.
function limestone(G){
  const T=G.THREE,texture=chasmMountainRelief(G);
  const mat=new T.MeshStandardMaterial({name:'monsoon-karst',side:T.DoubleSide,vertexColors:true,roughness:.89});
  mat.customProgramCacheKey=()=>mat.name;
  mat.onBeforeCompile=s=>{
    s.uniforms.mineralRelief={value:texture};
    const varying='varying vec3 stonePoint,stoneAxis;\n';
    s.vertexShader=varying+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nstonePoint=position;stoneAxis=normal;');
    s.fragmentShader=varying+chasmTriplanarReliefShader+'\n'+s.fragmentShader.replace('#include <map_fragment>',`
      vec3 axis=normalize(stoneAxis);
      vec3 blend=pow(abs(axis),vec3(3.));
      blend/=dot(blend,vec3(1.));
      vec4 beds=strata(stonePoint*vec3(.055,.022,.055),blend);
      vec4 flutes=strata(stonePoint*vec3(.21,.064,.21)+.12*beds.w,blend);
      vec4 growth=strata(.43*stonePoint+.18*flutes.w,blend);
      float value=.64*beds.w+.52*flutes.w+.21*growth.w;
      vec3 corals=mix(vec3(.049,.058,.062),vec3(.49,.465,.428),smoothstep(.58,1.03,value));
      vec3 broadleaf=mix(vec3(.009,.032,.017),vec3(.147,.224,.076),smoothstep(.38,.82,growth.w));
      float thicket=.49*axis.y+.75*growth.w+.41*flutes.w+.29*beds.w;
      float sprayline=smoothstep(-1.9,1.6,stonePoint.y);
      float shore=1.-smoothstep(18.,31.,distance(stonePoint.xz,vec2(7.,21.)));
      float trees=smoothstep(.99,1.27,thicket)*sprayline*(1.-shore);
      diffuseColor.rgb=mix(corals,broadleaf,trees)*mix(.42,1.,sprayline)*mix(1.,.64,shore);
    `).replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      roughnessFactor=mix(roughnessFactor,.38,.86*shore);
    `).replace('#include <normal_fragment_maps>',`
      vec3 relief=.76*beds.xyz+flutes.xyz+.81*growth.xyz;
      normal=normalize(normal-mat3(viewMatrix)*(relief-axis*dot(axis,relief))*faceDirection);
    `);
  };
  return mat;
}

function shores(G,mesh,kit,plants,rand){
  const T=G.THREE,{bush}=plants;
  const karst=limestone(G),stone=new T.Mesh(new T.IcosahedronGeometry(1),karst);
  // Retain some of the stone's fractured edges while rounding the boulders
  // where the swell scours them. The base shape is a unit sphere.
  const {position,normal}=stone.geometry.attributes;
  const direction=new T.Vector3(),outward=new T.Vector3();
  for(let i=0;i<position.count;i++){
    direction.fromBufferAttribute(normal,i).lerp(outward.fromBufferAttribute(position,i),.68).normalize();
    normal.setXYZ(i,direction.x,direction.y,direction.z);
  }
  const sand=kit.gravel.clone();sand.name='monsoon-coral-sand';sand.color.setRGB(1.46,1.47,1.15);
  function rock(x,y,z,r,h,d,random=rand){
    stone.position.set(x,y,z);
    stone.rotation.set(.48*random(),6.28*random(),.31*random());
    stone.scale.set(r,h,d);mesh.model(stone);
  }
  // The west drop feeds directly into open surf below the infinity edge.
  // South of it, broken shelves support the public garden and rocky strand.
  const beach=(x,v)=>{
    const span=Math.min(1,Math.max(0,(Math.abs(x-42)-5.8)/4));
    const width=3.5+span*(3.9+2*sin(x*.28)+sin(x*.73));
    return [x,tide(x,95)+.38-1.17*v*v+.067*sin(x*.74+v),90.8+v*width];
  };
  for(let i=0;i<44;i++){
    const x=10+i*1.5;
    for(let j=0;j<6;j++){
      const a=j/6,b=(j+1)/6;
      mesh.face(sand,[beach(x,a),beach(x+1.5,a),beach(x+1.5,b),beach(x,b)],[0,1,0],1.17-.67*a);
    }
    if(Math.abs(x-42)>16){
      const [u,y,v]=beach(x,rand()*.7);
      rock(u,y,v,.48+rand(),.52+rand(),.76+rand());
    }
  }
  // The two wide dry parts of the beach hold closed umbrellas and loungers.
  // Their legs sink into the sloping sand below the normal high-water line.
  const {box,beam,lathe}=mesh;
  for(const x of [29,53]){
    for(const u of [x-.94,x+.94]){
      for(const v of [u-.38,u+.38])for(const z of [92.04,93.82])
        box(kit.wood,v-.045,-.76,z-.045,v+.045,-.09,z+.045);
      box(kit.wood,u-.47,-.16,91.86,u+.47,-.09,94.02);
      box(kit.canvas,u-.43,-.09,92.61,u+.43,.025,93.97);
      beam(kit.canvas,[u,.44,91.93],[u,-.03,92.64],.43,.068);
      box(kit.enamel,u-.43,.025,93.43,u+.43,.046,93.72);
      beam(kit.canvas,[u-.29,.11,92.89],[u+.29,.11,92.89],.093,.093,9);
    }
    lathe(kit.wood,x,-.63,92.93,[[0,.054],[2.78,.054]],8);
    lathe(kit.canvas,x,.76,92.93,[[0,.279],[.36,.175],[.43,.138],[.62,.153],[1.36,.052]],10);
    lathe(kit.enamel,x,1.14,92.93,[[0,.17],[.097,.164]],10);
    lathe(kit.brass,x,2.11,92.93,[[0,.074],[.14,.034]],8);
  }
  // Broken shelves give the low border a continuous rooting surface
  // above the irregular boulders. Leave the full weir opening uncluttered.
  for(const [start,end,height] of [[16,21,1.95],[33,36,2.57],[45.5,76,1.03]]){
    const steps=Math.ceil(end-start);
    let last;
    for(let i=0;i<=steps;i++){
      const z=start+(end-start)*i/steps;
      const rim=[6.65+.28*sin(z*2.85),height,z];
      const toe=[5.71+.54*cos(z*2.32),-2.56,z];
      const bank=[8,height,z];
      if(last){
        mesh.face(karst,[last.rim,last.bank,bank,rim]);
        mesh.face(karst,[last.rim,rim,toe,last.toe],[-1,0,0]);
      }
      if(i===0||i===steps)mesh.face(karst,[rim,bank,[8,-2.56,z],toe],[0,0,i===0?-1:1]);
      last={rim,bank,toe};
    }
  }
  for(let i=0;i<62;i++){
    const z=11+i*1.2;
    if(z>19&&z<35)continue;
    rock(7+rand(),-2.37,z,1.3+2*rand(),2.9+rand(),1.7);
    for(let j=0;j<2;j++)rock(2+rand()*3,-3.67,z+rand(),1.81*rand(),1.34*rand(),1.45);
    if(z>45&&z<76)bush(7.35,1.03,z,.76,1.08);
  }
  // Local detail uses an independent stream. A spur built up against the
  // island can never move a tree on the playable deck.
  let seed=83112;
  const detail=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  // Broken rock silhouettes emerge through the sea mist. The flanks of
  // each island have lower, wider vegetation than the crown.
  for(const [x,z,r,h] of [[-59,4,18,22],[-46,10,13,9],[-78,65,12,6],
    [-43,142,24,16],[89,153,12,6],[99,167,21,13],[137,89,24,15],
    [130,46,25,21],[145,14,32,27],[105,-40,32,34],[55,-52,38,25],
    [12,-48,31,23],[-31,-55,45,29],[30,204,24,8],[-78,105,28,21]]){
    const count=26,phase=rand()*6.28,y=tide(x,z);
    // Compute continuous normals across the headland before adding it
    // to the static batch. Ring samples share a vertical erosion ridge.
    const vertices=[],triangles=[];
    for(const [level,size] of [[-.2,1.12],[.08,.95],[.18,.78],[.35,.69],[.53,.62],[.73,.58],[.81,.43],[.94,.31],[1,.17]]){
      const ring=[];
      for(let i=0;i<count;i++){
        const a=phase+i*2*PI/count;
        const rad=r*size*(.94+.17*sin(3*a+phase)+.12*cos(7*a-phase)+.095*rand()+.057*sin(11*a+level));
        const ridge=.102*sin(3*a+.66*level)+.066*cos(7*a+phase)+.039*sin(11*a+phase);
        const alt=level+.057*rand()+ridge*Math.min(1,Math.max(0,level*2));
        ring.push([x+rad*cos(a)+r*.23*level*sin(phase),y+h*alt,z+rad*sin(a)]);
      }
      const offset=vertices.length/3;
      for(let i=0;i<count;i++){
        const a=offset+i,b=offset+(i+1)%count;
        vertices.push(...ring[i]);
        if(offset){
          const [u,v,w]=ring[i];
          triangles.push(a-count,b,b-count,a-count,a,b);
          if(level>.52&&rand()<.68){
            const width=1.12+rand()*1.82,height=.71+rand()*1.61;
            // Keep sheer faces exposed. Low thickets follow the actual
            // edges on the summit so they merge into the coloured rock.
            if(level>.8){
              const next=ring[(i+1)%count];
              const countAlong=Math.ceil(Math.hypot(next[0]-u,next[1]-v,next[2]-w)/1.32);
              for(let j=0;j<countAlong;j++){
                const m=j/countAlong,t=phase+i*.83+j*2.4;
                const p=ring[i].map((q,k)=>q+m*(next[k]-q));
                plants.canopy(...p,t,width*(1+.24*sin(t)),height*(.8+.26*cos(t)));
              }
            }
          }
        }
        if(level===1)triangles.push(a,offset+count,b);
      }
    }
    vertices.push(x+r*.23*sin(phase),y+h*1.09,z);
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    geo.setIndex(triangles);geo.computeVertexNormals();
    mesh.model(new T.Mesh(geo,karst));geo.dispose();
    // Buttresses follow the shore facing the resort, with steeper pale
    // faces overlapping the broad shoulders of the main limestone mass.
    if(r>=18){
      const facing=Math.atan2(48-z,47-x);
      for(let i=-3;i<=3;i++){
        const a=facing+i*.41+.15*detail(),offset=r*(.56+.23*detail());
        const width=r*(.11+.12*detail()),height=h*(.38+.48*detail());
        const X=x+offset*cos(a),Z=z+offset*sin(a);
        stone.position.set(X,y-.23,Z);
        stone.rotation.set(.05*sin(a),a,.1*cos(a));
        stone.scale.set(width,height,width*(.79+.35*detail()));
        mesh.model(stone);
      }
    }
  }
  // Shoulder the exposed straight retaining walls in broken rock. Use the
  // same slopes at the foot of the bungalows and along the lower east cape.
  for(const [x,z,X,Z,h,H] of [[5,-3,5,16,2.18,1.38],[7,-3,96,-3,2.33,2.26],
    [96,-3,96,40,2.26,2.26],[96,40,96,65,2.26,1.32],[96,65,96,80,1.32,.69],
    [96,80,76,80,.69,.69],[76,80,76,91,.69,-.27],[76,91,60.5,91,-.27,-.27]]){
    const n=Math.ceil(Math.hypot(X-x,Z-z)/3.15);
    for(let i=0;i<n;i++){
      const t=(i+.44)/n,u=x+(X-x)*t,v=z+(Z-z)*t,y=h+(H-h)*t,r=3.9+rand()*1.41;
      const terminal=u===5&&v>11;
      rock(u,y-3.02-(terminal?1.52:0),v,terminal?r*.63:r,3.83+rand(),terminal?r*.65:r);
    }
  }
  // Low sea-washed boulders at the northern end of the weir. Their
  // overlapping shoulders replace the tip of a single broad wedge.
  for(let i=0;i<16;i++){
    const x=1.77+4.19*detail(),z=13.5+5.94*detail(),r=.51+1.27*detail();
    rock(x,-1.33,z,r,2.42+1.53*detail(),r*.88,detail);
  }
  for(const [x,z,y] of [[39.28,32.1,1.45],[40.26,33.85,1.45],[53.68,32,1.45],[54.4,33.2,1.45],
    [69.75,51.5,1.52],[71.2,52.6,1.44],[73.8,50.4,1.61]]){
    for(let i=0;i<4;i++){
      const r=.27+.73*detail();
      rock(x+.64*sin(i*2.4),y-.1,z+.63*cos(i*2.4),r,.28+.6*detail(),r*.78,detail);
    }
  }
  stone.geometry.dispose();
}

// Raised beds stop at the slab edges. The basement and its three sloping
// soffits have separate parcels, preserving all of the space below them.
function gardens(mesh,kit,layout,plants,rand){
  const {palm,bush,garden,shade}=plants;
  function bed(x,z,X,Z,y,Y=y,depth=-5){
    const point=(u,v)=>[u,y+(v-z)*(Y-y)/(Z-z),v];
    const top=[point(x,z),point(x,Z),point(X,Z),point(X,z)];
    mesh.face(shade,top,[0,1,0],.82);
    for(let i=0;i<4;i++){
      const a=top[i],b=top[(i+1)%4];
      mesh.face(kit.cliff,[a,b,[b[0],depth,b[2]],[a[0],depth,a[2]]],
        [a[2]-b[2],0,b[0]-a[0]],.86);
    }
    for(let j=0;j<(X-x)*(Z-z)*.17;j++){
      const u=x+.48+rand()*(X-x-.96),v=z+.48+rand()*(Z-z-.96);
      if(z<9&&u>30&&u<68&&v<9)continue;
      // Sprays may face any azimuth. Bound their reach to this parcel so
      // leaves never emerge through an adjacent stair or treatment room.
      const width=Math.min(1.3+rand()*1.58,1.13*Math.min(u-x,X-u,v-z,Z-v));
      bush(...point(u,v),width,.64+rand()*Math.min(width,1.07),j%5===0);
    }
  }
  // Reception garden and raised lagoon shoulders.
  bed(7,-3,38,16,2.33);bed(38,-3,60,6,2.27);bed(60,-3,96,16,2.26);
  bed(32,16,38,18,2.23);bed(60,16,64,18,2.19);
  bed(32,24,44,30,2.29,1.45);bed(50,24,64,30,2.29,1.45);
  bed(32,30,42,36,1.45);bed(52,30,64,33,1.45);bed(52,33,62,36,1.45);
  bed(92,16,96,40,2.26);
  // The terraced promenade follows all three stair slopes.
  bed(7,36,13,46,2.88,1.38);bed(19,36,28,42,2.85,1.34);
  bed(19,42,27,46,1.34);bed(24,46,27,54,1.34);bed(24,54,32,60,1.34);
  bed(24,60,37,76,1.34);bed(7,76,14,82,1.36,-.18);bed(20,76,39,82,1.37,-.19);
  bed(8,82,14,91,-.19);bed(45,76,50,82,1.37,-.19);
  // Rooftop planting. Keep all downstands above the dry tunnel ceilings.
  bed(50,60,62,64,1.43,1.43,1.02);bed(50,64,56,72,1.37,1.37,1.02);
  bed(62,50,62.84,60,1.4,1.4,1.01);
  bed(62,60,74,64,1.43,1.43,1.02);
  bed(68,40,81.84,54,2.38,1.34);bed(86.16,40,96,54,2.38,1.34);
  bed(74,54,91,65,1.36,1.36,1.01);bed(91.16,54,96,65,1.32);
  bed(67.16,54,74,60,1.33,1.33,1.01);bed(67.16,50,68,54,1.31);
  bed(56.18,64,74,65,1.32);bed(56.18,65,96,80,1.32,.69);
  bed(56.18,80,76,91,.69,-.27);
  // A shallow sedum tray sits above each inclined concrete stair lid.
  // Its perimeter stays inside the surveyed footprint, leaving both mouths
  // and the full height below the roof clear for the tunnel lighting.
  for(const {material,top} of layout.roofs){
    const [x,y,z]=top[0],[X,Y,Z]=top[2];
    if(material!=='cement'||y===Y)continue;
    const at=(u,v,h=.076)=>[u,y+(v-z)*(Y-y)/(Z-z)+h,v];
    mesh.face(shade,[at(x,z),at(x,Z),at(X,Z),at(X,z)]);
    for(const u of [x+.05,X-.05])mesh.beam(kit.wood,at(u,z),at(u,Z),.054,.075);
    for(const v of [z+.05,Z-.05])mesh.beam(kit.wood,at(x,v),at(X,v),.054,.075);
    for(let i=0;i<34;i++){
      const u=x+.48+rand()*(X-x-.96),v=z+.48+rand()*(Z-z-.96);
      bush(...at(u,v),.56+rand()*.27,.31+rand()*.4,i%3===0);
    }
  }
  // A waterfall of greenery over the lagoon return in each corner.
  for(const [x,z,sx,sz] of [[32,36,1,1],[62,36,-1,1],[32,60,1,-1],[62,60,-1,-1]]){
    const anchor=[x,1.48,z];
    for(let j=0;j<8;j++){
      const p=i=>[x+sx*3.4*(1-sin(i*PI/16)),1.48,z+sz*3.4*(1-cos(i*PI/16))];
      const a=p(j),b=p(j+1);
      mesh.face(shade,[anchor,a,b]);
      mesh.face(kit.darkStone,[a,b,[b[0],1.1,b[2]],[a[0],1.1,a[2]]],[sx,0,sz]);
      bush(...a,.67,.59,j%3===0);
    }
  }
  for(const [x,y,z] of layout.palms)palm(x,y,z,7.3+rand()*.85,true);
  for(const [x,y,z,h] of [[10,2.33,12,10.1],[27,2.33,10,12.9],[35.5,2.33,13,8.8],
    [61.5,2.26,13,10.9],[88,2.26,11,13.3],[38,1.45,34,10.4],[57,1.45,32,8.3],
    [10,2.28,40,10.7],[25,1.34,56,9.3],[31,1.34,68,11.5],[13,-.19,86,8.4],
    [57,1.43,62,10.6],[73,1.36,56,9.7],[61,.29,85,10.5],[68,1.04,72,11.9]]){
    palm(x,y,z,h);
  }
  for(const [x,y,z] of [[34,1.45,35],[55,1.45,35],[31,1.34,57],[58,1.43,61],
    [25,1.34,66],[25,1.34,71],[24,1.34,44],[62,2.19,17],[34,2.23,17]]){
    garden(x,y,z,1.45,1.2);
  }
}

export function buildCoast(G,root,layout,kit,mesh){
  const T=G.THREE,group=new T.Group(),clock={value:0},climate=window.CZMonsoonClimate;
  let seed=37198;
  const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  group.name='monsoon-coast';root.add(group);
  const plants=nursery(G,group,mesh,kit,rand);
  hotel(kit,mesh);
  shores(G,mesh,kit,plants,rand);
  gardens(mesh,kit,layout,plants,rand);
  understory(T,mesh,kit,layout);
  crowns(T,group,plants.palms,clock,climate);
  const move=buildWater(T,group,layout,kit,plants.palms,clock,climate);
  move(0);
  return {update(dt=0){clock.value+=dt;move(clock.value);}};
}
