import { matchPerformance } from '../../../engine/performance.js';
import { addSandstoneCollision, createSandstoneLayout } from './sandstone-layout.js';
import { createSandstoneMaterials, sandstoneContacts } from './sandstone-materials.js';
import { createChasmMesher } from '../../shared/chasm-art.js';
import { buildSandstoneArt } from './sandstone-art.js';
import { addSandstonePalms } from '../../shared/sandstone-palms.js';

// Fill the unplayable space between courtyards with weathered earth. Cut
// exactly at floor boundaries so neither the lower path nor the vault is buried.
function sandstoneEarth(layout,kit,draw) {
  const {floors}=layout;
  const scarp=layout.scarpTerrain;
  const cuts=axis=>[...new Set([-28,128,...Array.from({length:77},(_,i)=>-26+2*i),
    ...floors.flatMap(f=>[f[axis+'0'],f[axis+'1']])])].sort((a,b)=>a-b);
  const xs=cuts('x'),zs=cuts('z');
  const vertices=new Map();
  function point(x,z){
    const key=x+','+z;
    if(vertices.has(key))return vertices.get(key);
    let y=2.6,nearest=Infinity;
    for(const f of floors) {
      const u=Math.max(f.x0,Math.min(f.x1,x)),v=Math.max(f.z0,Math.min(f.z1,z));
      const t=f.axis==='x'?(u-f.x0)/(f.x1-f.x0):(v-f.z0)/(f.z1-f.z0);
      const gap=Math.hypot(u-x,v-z);
      nearest=Math.min(nearest,gap);
      y=Math.min(y,f.ya+t*(f.yb-f.ya)+.48*gap-.24);
    }
    const undulation=.16*Math.sin(.55*x+.29*z)+.14*Math.cos(.24*x-.47*z)+.28*Math.sin(.18*x+.14*z);
    const edge=Math.min(x,100-x,z,100-z);
    const unit=v=>Math.max(0,Math.min(1,v));
    for(const {kind,position,size} of layout.props)if(kind==='tower'){
      const gap=Math.hypot(Math.max(0,Math.abs(x-position[0])-size[0]/2),Math.max(0,Math.abs(z-position[2])-size[2]/2));
      nearest=Math.min(nearest,gap);
    }
    // A dry, eroded cut exposes the rock footing along the southern and
    // western fortress walls. It rejoins the distant sand plain beyond them.
    const rim=unit(Math.max(z-90,12-x)/6);
    const fade=unit((edge+16)/13),lip=.45+.30*Math.cos(.42*x+.56*z);
    const drop=unit((nearest-lip)/2.85)*(3.65+.42*Math.cos(.47*x-.23*z));
    let surface=-.08+unit(edge/8)*(y+undulation+.08)-rim*fade*drop;
    // The changing perimeter now cuts across the rectangular terrain cells.
    // Keep their sand under the separately surveyed polygon floor and rim.
    if(floors.some(f=>f.outline&&x>=f.x0-4&&x<=f.x1+4&&z>=f.z0-4&&z<=f.z1+4))
      surface=Math.min(surface,-.25);
    const p=[x,scarp.cut(x,z,surface),z];
    vertices.set(key,p);return p;
  }
  for(let i=1;i<xs.length;i++)for(let j=1;j<zs.length;j++){
    const x=(xs[i-1]+xs[i])/2,z=(zs[j-1]+zs[j])/2;
    if(floors.some(f=>!f.outline&&x>f.x0&&x<f.x1&&z>f.z0&&z<f.z1))continue;
    const a=point(xs[i-1],zs[j-1]),b=point(xs[i-1],zs[j]),c=point(xs[i],zs[j]),d=point(xs[i],zs[j-1]);
    for(const tri of [[a,b,c],[a,c,d]]){
      const h=tri.map(p=>p[1]),rise=Math.max(...h)-Math.min(...h);
      // The opposite bank is alluvial sand. Its isolated rock exposures are
      // meshed below; a per-triangle slope material would trace the grid.
      const rock=x<12&&z<66&&rise>1.10;
      draw.face(rock?kit.cliff:kit.sand,tri,[0,1,0],rock?.9:1,rock?undefined:tri.map(([x,,z])=>[x,z]));
    }
  }
  // Exposed shelves on the ridge between the wash and the east vault, and
  // at the foot of the outer cliffs. Each stands beyond the playable banks.
  const shelves=[
    [67.8,53.3,3.8,3.3,1.75,.34], [68.3,61.4,4.1,5.5,2.65,-.18],
    [67.3,68.6,2.9,3.9,1.82,-.40], [64.4,74.8,3.8,3.2,1.58,.25], [72.2,64.8,1.8,3.3,.96,.30],
    [4.1,58.1,1.6,3.3,1.28,-.22], [3.7,62.7,1.5,1.8,.81,.18]
  ];
  for(const [index,[cx,cz,rx,rz,height,angle]] of shelves.entries()){
    const sides=8,phase=index*2.37,cs=Math.cos(angle),sn=Math.sin(angle);
    const rim=Array.from({length:sides},(_,i)=>{
      const a=2*Math.PI*(i+.19*Math.sin(phase+3.7*i))/sides,r=.85+.13*Math.sin(i*7.94+phase);
      const x=rx*Math.cos(a)*r,z=rz*Math.sin(a)*r;
      return [cs*x-sn*z,sn*x+cs*z];
    });
    const centre=point(cx,cz)[1];
    const rings=[[1.10,-.20],[1,.28],[.83,.32],[.86,.70],[.67,.80],[.48,1]].map(([r,h],j)=>
      rim.map(([dx,dz],i)=>{
        const x=cx+r*dx+.21*h,z=cz+r*dz-.38*h;
        const wobble=Math.sin(phase+i*4.3)*.11+Math.sin(phase+i*.5+j)*.035;
        // The lower edge bites into the sand. Bedding stays almost horizontal
        // through the sloping substrate, leaving some ledges partially buried.
        return [x,j===0?point(x,z)[1]-.49:centre+height*(h+wobble)+.10*dx-.035*dz,z];
      }));
    for(let j=1;j<rings.length;j++)for(let i=0;i<sides;i++){
      const k=(i+1)%sides,a=rings[j-1],b=rings[j],normal=[rim[i][0]+rim[k][0],.2,rim[i][1]+rim[k][1]];
      const shade=.76+.14*(.5+.5*Math.sin(i*3.2+phase))+(j===2?.08:0);
      draw.face(kit.cliff,[a[i],a[k],b[k]],normal,shade);
      draw.face(kit.cliff,[a[i],b[k],b[i]],normal,shade+.035);
    }
    const top=rings[rings.length-1],peak=[cx+.15,centre+height+.14,cz-.15];
    for(let i=0;i<sides;i++)draw.face(kit.cliff,[top[i],top[(i+1)%sides],peak],[0,1,0],.98);
  }
  scarp.draw(kit,draw);
  // Join the distant dunes without an abrupt switch from textured ground to
  // the backdrop's old solid-colour apron. UVs remain in world metres.
  for(const [x0,z0,x1,z1] of [[-440,-440,540,-28],[-440,128,540,540],[-440,-28,-28,128],[128,-28,540,128]])
    draw.face(kit.sand,[[x0,-.08,z0],[x0,-.08,z1],[x1,-.08,z1],[x1,-.08,z0]],[0,1,0]);

}

// Dampen texture repetition across long lanes with soft deposits and exposed
// mineral patches at two world scales. Keep the neighbouring maps' PBR detail.
function sandstoneGroundWear(kit,contacts){
  for(const key of ['sand','paving','lowerSand','vaultStone']){
    const mat=kit[key],paved=key==='paving'||key==='vaultStone';
    mat.customProgramCacheKey=()=> 'sandstone-ground-hd-'+key;
    mat.onBeforeCompile=shader=>{
      shader.uniforms.fortContacts={value:contacts};
      shader.uniforms.fortSand={value:kit.sand.map};
      shader.vertexShader='varying vec3 fortressGround;\n'+shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\nfortressGround=(modelMatrix*vec4(transformed,1.)).xyz;');
      shader.fragmentShader=`varying vec3 fortressGround;
        uniform sampler2D fortContacts;
        uniform sampler2D fortSand;
        float sandHash(vec2 p){return fract(sin(dot(p,vec2(34.73,91.71)))*23761.53);}
        float sandNoise(vec2 p){
          vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
          return mix(mix(sandHash(i),sandHash(i+vec2(1.,0.)),f.x),
            mix(sandHash(i+vec2(0.,1.)),sandHash(i+vec2(1.)),f.x),f.y);
        }
      `+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
        vec2 soil=fortressGround.xz;
        float mineral=.58*sandNoise(soil*.32)+.30*sandNoise(soil*1.15)+.12*sandNoise(soil*4.2);
        float patches=smoothstep(.30,.76,mineral);
        diffuseColor.rgb*=(.86+.28*patches)*mix(vec3(1.,.94,.88),vec3(.98,1.,1.),patches);
        vec3 deposits=texture2D(fortContacts,(soil+2.)/104.).rgb;
        float contact=${key==='lowerSand'||key==='vaultStone'?'deposits.g':key==='paving'?'mix(deposits.r,deposits.g,smoothstep(.02,.46,-fortressGround.y))':'deposits.r'};
        ${paved?`
          float drift=smoothstep(.17,.72,deposits.b+mineral*.88-.48);
          diffuseColor.rgb=mix(diffuseColor.rgb,texture2D(fortSand,soil/4.8).rgb,drift*.93);
        `:''}
        diffuseColor.rgb*=1.-contact*vec3(.63,.69,.75);
      `);
    };
  }
}

// Fit the fortress alone. Long-lens perspective keeps both sites legible
// while preserving the reference image's south-west to north-east viewpoint.
function sandstoneOverview(T,layout) {
  const toward=new T.Vector3(-.24,.72,1).normalize(),distance=205;
  const right=new T.Vector3(0,1,0).cross(toward).normalize(),up=toward.clone().cross(right);
  const points=[];
  for(const w of layout.walls)points.push([w.x0,w.y0,w.z0],[w.x1,w.y1+w.height,w.z1]);
  for(const p of layout.props)points.push([p.position[0],p.position[1]+p.size[1],p.position[2]]);
  const target=new T.Vector3(50,2,51),camera=new T.Vector3(),delta=new T.Vector3();
  let halfFov;
  for(let pass=0;pass<4;pass++){
    camera.copy(target).addScaledVector(toward,distance);
    let left=Infinity,rightEdge=-Infinity,bottom=Infinity,top=-Infinity;
    for(const p of points){
      delta.fromArray(p).sub(camera);
      const depth=-delta.dot(toward),x=delta.dot(right)/depth,y=delta.dot(up)/depth;
      left=Math.min(left,x);rightEdge=Math.max(rightEdge,x);bottom=Math.min(bottom,y);top=Math.max(top,y);
    }
    halfFov=Math.max(Math.max(-left,rightEdge)/(12/7*.94),Math.max(-bottom,top)/.90);
    if(pass<3)target.addScaledVector(right,(left+rightEdge)*distance/2).addScaledVector(up,(bottom+top)*distance/2);
  }
  return {pose:[...camera.toArray(),...target.toArray()],lens:{fov:2*Math.atan(halfFov)*180/Math.PI,exposure:1.08}};
}

function sandstoneLooseStones(kit,draw){
  // Loose stone around the old openings is ankle-low. None of these chips
  // crosses a door threshold or changes the traversable grade.
  let seed=41364;
  const roll=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  for(const [cx,y,cz] of [[10.1,3.5,34.2],[25.7,3.5,23.4],[19.65,3.5,19.65],[13.70,0,60.12],
    [21.7,0,73.5],[34.2,0,74.1],[39.8,0,14.8],[64.6,0,94.1],[75.8,0,21.3],[88.7,0,30],[59.5,0,47.8]]){
    for(let n=0;n<10;n++){
      const x=cx+(roll()-.5)*1.65,z=cz+(roll()-.5)*1.75,r=.05+.20*roll(),h=.025+.09*roll();
      const ring=Array.from({length:5},(_,j)=>{const a=(j+.2*roll())*2*Math.PI/5;
        return [x+r*Math.cos(a),y-.008,z+r*.76*Math.sin(a)];});
      const tip=[x+r*.17,y+h,z-r*.11];
      for(let j=0;j<5;j++){
        const a=ring[j],b=ring[(j+1)%5];
        draw.face(kit.cliff,[a,b,tip],[a[0]-x,.55,a[2]-z],.74+roll()*.20);
      }
    }
  }
}

async function C1(G) {
  matchPerformance(G);
  const T=G.THREE,V=(...p)=>new T.Vector3(...p);
  const layout=createSandstoneLayout(),{crates}=addSandstoneCollision(G.physics,layout);
  const root=new T.Group();root.name='sandstone-fortress';G.scene.add(root);
  const bakeStart=performance.now(),kit=createSandstoneMaterials(G),draw=createChasmMesher(T,kit);
  const contacts=sandstoneContacts(T,layout);
  sandstoneGroundWear(kit,contacts);
  const maps=new Set([contacts]);
  for(const m of Object.values(kit))for(const map of [m.map,m.normalMap,m.roughnessMap])if(map)maps.add(map);
  const finish={generationMs:performance.now()-bakeStart,textureBytes:0,wallPanels:0};
  for(const m of maps)finish.textureBytes+=Math.ceil(m.image.data.byteLength*(m.generateMipmaps?4/3:1));
  for(const {material,points,normal,shade} of layout.faces){
    // Each surveyed wall quad starts on its two foot points. The top edge
    // follows the grade, including sloped walls and broken curtain courses.
    if(material==='wall' && normal[1]===0 && points.length===4
       && points[2][1]>points[1][1] && points[3][1]>points[0][1]){
      const axis=Math.abs(normal[0])>Math.abs(normal[2])?2:0;
      const uv=points.map((v,i)=>[v[axis],v[1]-points[i<2?i:3-i][1]]);
      draw.face(kit.wall,points,normal,shade,uv);finish.wallPanels++;
    }else draw.face(material==='wall'?kit.stucco:kit[material],points,normal,shade);
  }
  for(const b of layout.boxes)if(b.visible)
    draw.box(kit[b.material],...b.min,...b.max);
  for(const f of layout.ramps.filter(r=>r.stairs)){
    // Low treads follow the smooth capsule ramp. Each nosing stays within a
    // single riser of its continuous collision surface.
    const xAxis=f.axis==='x',start=xAxis?f.x0:f.z0,end=xAxis?f.x1:f.z1;
    const steps=Math.ceil(Math.abs(f.yb-f.ya)/.15);
    for(let n=0;n<steps;n++){
      const a=start+(end-start)*n/steps,b=start+(end-start)*(n+1)/steps;
      const h=f.ya+(f.yb-f.ya)*(n+(f.yb>f.ya?1:0))/steps+.008;
      draw.box(kit.ashlar,xAxis?a:f.x0,h-.159,xAxis?f.z0:a,xAxis?b:f.x1,h,xAxis?f.z1:b,{shade:.97+(n%3)*.015});
    }
  }
  sandstoneLooseStones(kit,draw);
  sandstoneEarth(layout,kit,draw);
  const dressing=buildSandstoneArt(G,layout,kit,draw);
  const palmStats=addSandstonePalms(G,root,layout.palms,kit,draw);
  // Sconces give the vaulted route and the underside of the bridge their own
  // pools of light during moonlit matches. The bulbs share the architecture batches.
  const lampSites=[[85.84,.03,40],[78.14,.06,52],[85.84,.06,64],[78.14,.06,73],
    [55.80,-1.22,45],[72.12,.0,41.5],[40.7,2.18,8.2],[95.77,2.3,24]];
  const lamps=lampSites.map(([x,y,z])=>{
    draw.lathe(kit.ember,x,y-.14,z,[[0,.086],[.21,.113],[.28,.079]],8);
    for(const sign of [-1,1]){
      draw.lathe(kit.iron,x,y,z,sign<0?[[-.21,.059],[-.157,.133],[-.122,.121]]:
        [[.11,.144],[.15,.144],[.239,.046]],8);
      for(const second of [-1,1])draw.beam(kit.iron,[x+sign*.072,y-.15,z+second*.072],
        [x+sign*.091,y+.13,z+second*.091],.012);
    }
    draw.lathe(kit.brass,x,y,z,[[.148,.135],[.173,.125]],8);
    const lamp=new T.PointLight(0xffce87,6.8,11,2);
    lamp.position.set(x,y,z);
    lamp.name='Sandstone lantern';
    root.add(lamp);return lamp;
  });
  const built=draw.build(root);
  for(const mesh of root.children)if(dressing.markers.has(mesh.material))mesh.castShadow=false;
  const stats={tris:built.triangles+palmStats.triangles,meshes:built.staticDraws+palmStats.draws,
    brushes:layout.boxes.length,ramps:layout.ramps.length,props:layout.props.length+palmStats.trees,
    crates:crates.length,materials:new Set(Object.values(kit)).size,doors:layout.doors.length,breakables:0};
  Object.assign(G.render.tune,{volSigma:.0011,volFarHaze:.15,volInteriorDustDensity:.7,bloom:.032,grain:.003,ca:.0001,
    aoRadius:.42,aoIntensity:.82,aoStrength:.65,vignette:.10});
  G.mats.uniforms.wet.value=0;
  const overview=sandstoneOverview(T,layout);
  const shots={
    overview:overview.pose,
    site_a:[25.6,5.14,35.5,14.6,7.1,22.8],
    site_b:[75.9,1.65,28.6,89.1,1.75,17.9],
    bridge:[39.5,2.05,45.0,58,1.6,37.4],
    underpass:[51.25,-2.65,41.8,52.4,-1.53,58],
    bridge_arch:[51.3,-1.84,58.7,52,-1.57,41.8],
    west_long:[14.15,1.66,68.1,17.4,1.93,54.6],
    tunnel:[81.2,-.32,57.5,82.1,-.16,37.1],
    supply_yard:[32.1,1.65,75,17.0,1.8,89.2],
    south_spawn_edge:[52.4,1.64,91.2,50.1,.05,101.9],
    supply_yard_edge:[24.4,1.64,88.4,21.25,-.05,100.2],
    south_spawn_lookdown:[48.1,1.64,94.8,50.2,-4.9,104.1],
    supply_yard_lookdown:[27.65,1.64,92.8,25.9,-5.25,102.2],
    south_spawn_cliff:[69.8,10.4,113.1,54.6,-1.6,96.6],
    supply_yard_cliff:[3.3,6.2,115.3,23.6,-1.1,94.9],
    short:[40.3,1.66,30.7,25.8,4.6,29.1],
    north_fort:[47,1.66,11.2,40.3,2.7,21.8],
    trim:[77.3,1.61,17.6,75.0,.36,14.3]
  };
  const overviewLens=overview.lens;
  const defaults={haze:G.render.tune.volFarHaze,sigma:G.render.tune.volSigma};
  function cutaway(on){
    G.render.tune.volFarHaze=on?.015:defaults.haze;
    G.render.tune.volSigma=on?.00012:defaults.sigma;
  }
  const diagnostics=()=>({map:'sandstone',geometry:stats,zones:layout.zones.length,connections:layout.connections.length,
    baseboards:{height:.35,walls:layout.walls.length,faces:layout.faces.filter(f=>f.material==='darkStone').length,
      draws:root.children.filter(mesh=>mesh.isMesh&&mesh.material===kit.darkStone).length},
    finish,props:dressing.catalog,palms:palmStats,nav:G.physics.matchDebug?.stats()});
  window.__sandstone={layout,shots,overviewLens,cutaway,diagnostics};
  const probe=V(),down=V(0,-1,0),start=V(...layout.spawns.OPS[2]);
  return {root,layout,crates,stats,diagnostics,playerStart:{pos:start,yaw:Math.PI},
    extraction:{pos:start.clone(),radius:2},objectives:[],enemySpawns:[],coverPoints:[],placed:[],zones:layout.zones,
    cinematicPath:['supply_yard','short','site_a','bridge','underpass','site_b'].map(id=>({pos:shots[id].slice(0,3),look:shots[id].slice(3)})),
    interiorBoxes:layout.shelters.map(({min,max})=>({min:V(...min),max:V(...max)})),skylights:[],shedLights:lamps,
    vantage:{stairsFoot:V(38,0,30),roof:V(...layout.anchors.site_a_belvedere)},
    groundSurfaceAt(x,z){
      const feet=G.player?.pos;
      const y=feet&&Math.hypot(x-feet.x,z-feet.z)<.8?feet.y+.38:16;
      return G.physics.raycast(probe.set(x,y,z),down,28)?.surface||'sand';
    },
    reset(){},update(){G.render.post.wet=0;}
  };
}

export { C1 };
