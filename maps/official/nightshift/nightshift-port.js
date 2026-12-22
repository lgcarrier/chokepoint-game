import { matchMaterial } from '../../shared/industrial-materials.js';
import { createChasmMesher } from '../../shared/chasm-art.js';
import { pb, vb, z1 } from '../../../engine/harbor.js';
import { By, rb } from '../../../engine/world.js';

// The city's northern bank follows the sheet-pile wharf, including the recessed
// western slip. Each segment runs west to east, with land on its north side.
function nightshiftShoreline(draw,paving,wall,cap) {
  const bank=[[-1400,151],[-246,151],[-220,133],[-159,133],[-159,127],[-63,127],
    [-63,40],[-23,40],[-23,60.5],[-6.5,60.5],[-6.5,77.5],[-23,77.5],[-23,125.4],
    [104,125.4],[104,122],[156,122],[178,134],[332,134],[350,145],[1400,145]];
  const grade=-.17;
  for(let i=1;i<bank.length;i++){
    const [x,z]=bank[i-1],[X,Z]=bank[i];
    if(x!==X)draw.face(paving,[[x,grade,-1400],[X,grade,-1400],[X,grade,Z],[x,grade,z]],[0,1,0]);
    // The terminal builder owns the raised faces and coping beside the vessel.
    if(x>=-23 && X<=104 && z>=40 && Z>=40)continue;
    const normal=[z-Z,0,X-x];
    draw.face(wall,[[x,-4.1,z],[X,-4.1,Z],[X,grade,Z],[x,grade,z]],normal,.74);
    draw.beam(cap,[x,grade,z],[X,grade,Z],.11,.11);
  }
}
function buildNightshiftPort(G) {
  const T=G.THREE,deck=.30,waterY=deck-1.6;
  const root=new T.Group(),south=new T.Group(),west=new T.Group(),east=new T.Group();
  root.name='nightshift-container-terminal';south.name='south-berth';west.name='west-freight-apron';
  east.name='east-dispatch-dock';root.add(south,west,east);
  const finishes={slab:matchMaterial(G,'concrete_dirty',false),steel:G.mats.get('steel_dark',{vertexColors:true}),
    zinc:G.mats.get('steel_galv',{vertexColors:true}),paint:G.mats.get('paint_yellow',{vertexColors:true}),
    rubber:G.mats.get('rubber',{vertexColors:true})};
  const lamp=new T.MeshBasicMaterial({color:0xffdfa4,vertexColors:true});
  const snow=new T.MeshStandardMaterial({color:0xc2cfda,roughness:.95,vertexColors:true});
  const southDraw=createChasmMesher(T,finishes),westDraw=createChasmMesher(T,finishes),eastDraw=createChasmMesher(T,finishes);
  const {slab,steel,zinc,paint,rubber}=finishes;
  // The port road ends at a weigh station and an inspection bay before the public wharf.
  const apron=-.075;
  // The original gantry wheels run on the two rails. Its boom projects over
  // KITTIWAKE's holds, with the vessel's own gangway and lines on the quay lip.
  const machinery = new T.Group(),vessel = new T.Group();
  machinery.name='nightshift-quay-crane';vessel.name='nightshift-kittiwake';
  machinery.position.set(19,deck,95.4);vessel.position.set(3.5,deck,95.4);
  machinery.rotation.y=vessel.rotation.y=-Math.PI/2;
  const craneLamps=pb(),vesselLamps=pb(),crane=z1(G,craneLamps),ship=vb(G,vesselLamps);
  machinery.add(crane.root,craneLamps.build());vessel.add(ship.root,vesselLamps.build());south.add(machinery,vessel);
  southDraw.box(slab,-23,-5.8,99.4,104,deck,125.4);
  // The recessed slip gives staff in the courtyard a direct view of the water.
  westDraw.box(slab,-23,-5.8,43,4.5,deck,60.5);
  westDraw.box(slab,-6.5,-5.8,60.5,4.5,deck,77.5);
  westDraw.box(slab,-23,-5.8,77.5,4.5,deck,99.4);
  for(const z of [60.5,77.5]) {
    westDraw.box(zinc,-23,deck-.09,z-.08,-6.3,deck+.035,z+.08);
    for(const x of [-20.5,-13.5,-8.3])westDraw.box(rubber,x-.35,waterY-.24,z-.23,x+.35,deck-.2,z+.23);
  }
  for(let z=61;z<77;z+=3.5)westDraw.box(paint,-6.42,deck+.012,z,-6.25,deck+.024,z+1.8);
  // Immediately behind the locked staff gate, the short raised drive joins
  // the garage to the dock pavement. The quay and HQ share this threshold.
  const drive=(x,z)=>[x,deck*(z-94)/5.4,z];
  southDraw.face(slab,[drive(73.8,94),drive(73.8,99.4),drive(80.2,99.4),drive(80.2,94)],[0,1,0]);
  for(const x of [74.15,79.85]) {
    southDraw.beam(zinc,[x,.83,94],[x,deck+.83,99.4],.054);
    for(const z of [94,96.7,99.4]){const base=drive(x,z);southDraw.beam(zinc,base,[x,base[1]+.83,z],.052);}
  }
  for(const x of [75.7,78.3]) {
    const rut=z=>{const [x0,y,z0]=drive(x,z);return [x0,y+.012,z0];};
    southDraw.beam(steel,rut(94.1),rut(99.4),.069,.006);
  }
  // Granite quay coping, rubber fenders, a recessed steel ladder and the
  // yellow edge stripe read from the garage and remain visible at low quality.
  for(let x=-22;x<104;x+=3.5) {
    southDraw.box(zinc,x,deck-.12,125.25,Math.min(x+3.42,104),deck+.025,125.44);
    southDraw.box(paint,x,deck+.014,124.10,x+1.65,deck+.03,124.30);
  }
  for(let x=-18;x<104;x+=9) {
    southDraw.box(rubber,x-.48,waterY-.30,125.43,x+.48,deck-.19,125.73);
    southDraw.beam(zinc,[x-.51,deck-.12,125.76],[x-.32,waterY+.04,125.78],.032);
  }
  for(const x of [40.3,40.82])southDraw.beam(zinc,[x,deck+.25,125.67],[x,waterY-.55,125.67],.043);
  for(let y=waterY-.4;y<=deck+.1;y+=.29)southDraw.beam(zinc,[40.3,y,125.67],[40.82,y,125.67],.031);
  for(const z of [113.9,123.9]) {
    southDraw.box(steel,-18,deck+.01,z-.072,99,deck+.115,z+.072);
    for(let x=-17;x<=99;x+=3.2)southDraw.box(zinc,x-.12,deck+.018,z-.32,x+.12,deck+.056,z+.32);
  }
  for(const [draw,x0,z0,x1,z1] of [[southDraw,-21,100.4,103,100.57],[westDraw,1.9,44,2.07,98]])
    draw.box(paint,x0,deck+.01,z0,x1,deck+.025,z1);

  // Build a handful of templates from the Chokepoint inventory. Keep the
  // native corrugations, locking rods, decals, steering wheels and work lamps.
  // rb atlases the unique source decals; By flattens by material within each
  // apron so the west yard can cull independently from the southern freight.
  const templates=new Map(), southProps=new T.Group(),westProps=new T.Group(),eastProps=new T.Group(),counts={};
  function place(parent,id,x,z,yaw=0,options={},lift=0) {
    const key=JSON.stringify([id,options]);
    if(!templates.has(key))templates.set(key,G.props.build(id,{seed:146,wear:.45,...options}));
    const item=templates.get(key).clone();
    item.position.set(x,deck+lift,z);item.rotation.y=yaw;parent.add(item);
    counts[id]=(counts[id]||0)+1;
  }
  const colours=['blue','red','teal','grey'];
  function stack(parent,id,x,z,turn,layers,base) {
    for(let i=0;i<layers;i++)place(parent,id,x,z,turn,{color:colours[(base+i)%colours.length],doors:0},2.59*i);
  }
  // Bays flank the crane's working envelope. The gaps keep visible loading
  // lanes between stacks rather than forming a solid wall behind the plaza.
  for(const [x,z,layers,base] of [[-11,106,2,1],[3,106,1,2],[37,105.5,2,2],[52,105.5,3,1],
    [69,110,1,3],[86,109,2,0],[82,116.6,2,2],[96,116.6,2,1]])
    stack(southProps,'container40',x,z,0,layers,base);
  for(const [x,z,layers,base] of [[-12,51.8,2,1],[-16,86.1,3,2],[-10.3,89.5,2,0],[-18.2,51,1,3]])
    stack(westProps,'container40',x,z,Math.PI/2,layers,base);
  stack(westProps,'container20',-17,95.9,0,1,3);
  for(const x of [-16,5,35,60,82,98])place(southProps,'bollard_mooring',x,124.85);
  for(const [x,z] of [[-21.8,51],[-19.8,59.8],[-6,71.5],[-21.8,95]])place(westProps,'bollard_mooring',x,z,Math.PI/2);
  place(westProps,'forklift',-.6,64.6,-.98);place(westProps,'crate_stack',-1.7,60.9,.2);
  place(westProps,'cable_reel',-.5,81,.15);place(westProps,'guard_booth',-.8,49,Math.PI/2);
  place(southProps,'forklift',65,105,Math.PI*.57);place(southProps,'pallet_stack',62,104,.13);
  place(southProps,'pipe_stack',-9,119);place(southProps,'cable_reel',32,111);
  for(const x of [75.5,78.5])place(southProps,'fence_panel',x,94,0,{},-deck);
  southDraw.box(steel,74,.12,93.94,80,.23,94.06);
  place(southProps,'gate_arm',77,101.9);
  place(westProps,'floodlight_stand',.9,60.5,.55);
  // The adjacent dispatch office looks across a service lane toward two
  // open-front bays, a corrugated shed and the evening's remaining freight.
  eastDraw.box(slab,96.8,-5.8,21,122,deck,78.7);
  eastDraw.box(slab,97.2,-5.8,78.7,103.7,deck,99.4);
  const siding=G.mats.get('corrugated_roof',{vertexColors:true}),teal=G.mats.get('paint_teal',{vertexColors:true});
  eastDraw.box(siding,111,deck,31,121,deck+4.95,57);
  eastDraw.box(zinc,105.7,4.92,30.7,121.3,5.16,57.3);
  eastDraw.box(teal,105.69,4.32,30.75,105.94,4.98,57.24);
  for(const z of [31,44,57])eastDraw.box(zinc,105.82,deck,z-.10,106.04,4.94,z+.10);
  for(const z of [36.3,49.6]) {
    eastDraw.box(steel,110.91,deck+.02,z-.21,111.03,3.91,z+5.11);
    eastDraw.box(zinc,110.78,3.85,z-.35,111.07,4.12,z+5.31);
    eastDraw.box(lamp,106.33,4.78,z+.6,107.94,4.86,z+1.26);
    eastDraw.box(paint,103.02,deck+.016,z-.26,110.82,deck+.033,z-.12);
  }
  stack(eastProps,'container20',108.9,67.8,Math.PI/2,2,1);
  stack(eastProps,'container20',116.2,65.3,Math.PI/2,1,2);
  place(eastProps,'pallet_stack',108.2,39,Math.PI/2);place(eastProps,'crate_stack',108.4,51);
  place(eastProps,'forklift',104.3,46.4,-1.24);
  place(eastProps,'light_mast',100.3,62.5);
  place(eastProps,'bollard_post',105.6,33.1);place(eastProps,'bollard_post',105.6,55.5);
  eastDraw.box(slab,104,-1.4,79,124,apron,121.95);
  // Ramped shoulders bridge the higher container terminal and the town road.
  eastDraw.face(slab,[[103.7,deck,101],[108,apron+.014,101],[108,apron+.014,108],[103.7,deck,108]],[0,1,0]);
  eastDraw.face(slab,[[124,apron,95.8],[130,-.10,95.8],[130,-.10,100.2],[124,apron,100.2]],[0,1,0]);
  for(const [id,x,z,yaw] of [['yard-inspect',115,85,0],['yard-weigh',113.6,104,Math.PI/2],
      ['yard-hold',111.7,116.2,Math.PI/2]]){
    const station=window.buildPortInventoryProp(G,{id,layout:id});
    station.position.set(x,apron,z);station.rotation.y=yaw;eastProps.add(station);counts[id]=1;
  }
  for(const z of [82.8,88.9,113.2,119.3]){
    eastDraw.box(paint,105.6,apron+.011,z,118.7,apron+.017,z+.085);
  }
  for(let z=82;z<120;z+=4.8)eastDraw.box(paint,120.15,apron+.012,z,120.29,apron+.019,z+2.35);
  place(eastProps,'light_mast',122.4,109.3,0,{},apron-deck);
  place(eastProps,'cable_reel',108,84,.18,{},apron-deck);
  // The exposed bank is a working quay: segmented coping, wet rub strips, hanging fenders and ladders.
  // Keep the small landing on the west side of the inlet, across the water from the office courtyard.
  for(const [x,z,X,Z] of [[-152,127,-63,127],[-63,127,-63,40],[-63,40,-23,40],[104,122,156,122]]){
    const edge=x>0?eastDraw:westDraw,props=x>0?eastProps:westProps;
    const length=Math.hypot(X-x,Z-z),dx=(X-x)/length,dz=(Z-z)/length;
    const point=(distance,h,out)=>[x+dx*distance-dz*out,h,z+dz*distance+dx*out];
    const pieces=Math.ceil(length/3.5);
    for(let i=0;i<pieces;i++){
      const lo=length*i/pieces,hi=length*(i+1)/pieces;
      edge.face(slab,[point(lo,-.15,-3.2),point(hi,-.15,-3.2),point(hi,-.15,-.1),point(lo,-.15,-.1)],[0,1,0],.91);
      edge.beam(zinc,point(lo+.035,-.12,-.12),point(hi-.035,-.12,-.12),.16,.085);
      edge.beam(steel,point(lo,-.85,.035),point(hi,-.85,.035),.038,.10);
      if(i%3===1){
        edge.beam(rubber,point((lo+hi)/2,-.38,.19),point((lo+hi)/2,-1.52,.19),.23,.24,8);
        if(i%6===1){
          const [bx,by,bz]=point(lo,-.16,-1.45);
          place(props,'bollard_mooring',bx,bz,0,{},by-deck);
        }
      }
    }
    if(length>45){
      const mid=length*.63;
      for(const s of [-.33,.33])edge.beam(zinc,point(mid+s,-.09,.22),point(mid+s,-1.80,.22),.043);
      for(let y=-.26;y>-1.7;y-=.29)edge.beam(zinc,point(mid-.33,y,.23),point(mid+.33,y,.23),.033);
    }
  }
  westDraw.box(steel,-63.1,-1.38,89,-57.7,-.83,107);
  westDraw.box(slab,-63.15,-.83,88.9,-57.65,-.73,107.1);
  for(const z of [90.1,96.2,105.9])westDraw.beam(rubber,[-57.6,-.73,z],[-57.6,-1.62,z],.28,.25,8);
  for(const [props,x,z] of [[southProps,9,103],[southProps,79,103],[westProps,.6,58]])place(props,'light_mast',x,z);
  // Snow gathers along the verge, away from the truck lanes and the crane rails.
  for(let i=0;i<11;i++) {
    const x=-21+i*11.5;
    southDraw.box(snow,x,deck+.026,99.42,x+6.8,deck+.085,99.78+.12*Math.sin(i));
  }
  for(const [props,draw,x,z] of [[southProps,southDraw,32,104],[westProps,westDraw,-1.6,75]]) {
    place(props,'jersey_barrier',x,z);
    draw.box(lamp,x-.45,deck+.92,z-.20,x+.45,deck+.97,z-.15);
  }
  function buildApron(group,props,draw){
    draw.build(group);
    props.traverse(mesh=>{
      if(mesh.isMesh && !Array.isArray(mesh.material) && mesh.material.isMeshStandardMaterial &&
          !mesh.material.vertexColors && !mesh.material.transparent && G.mats.names.includes(mesh.material.name) &&
          G.mats.get(mesh.material.name)===mesh.material) mesh.material=G.mats.get(mesh.material.name,{vertexColors:true});
    });
    const atlas=rb(props);group.add(By(props,{castShadow:false,receiveShadow:false}));
    return atlas;
  }
  const southAtlas=buildApron(south,southProps,southDraw),westAtlas=buildApron(west,westProps,westDraw);
  const eastAtlas=buildApron(east,eastProps,eastDraw);
  // Bake work-light bounce on the terminal models themselves. Material clones
  // retain the existing maps and shader code; no per-prop point lights are added.
  const lit=new Map();
  function workLight(mat) {
    if(!mat.isMeshStandardMaterial)return mat;
    if(lit.has(mat))return lit.get(mat);
    const copy=mat.clone(),compile=mat.onBeforeCompile,key=mat.customProgramCacheKey();
    // MeshStandardMaterial.copy resets defines to STANDARD. The port's native
    // shader reads SL_TINT, SL_FX and the original triplanar/alpha variants.
    copy.defines={...mat.defines};
    copy.onBeforeCompile=function(shader,renderer){
      compile.call(this,shader,renderer);
      shader.vertexShader='varying vec3 nsBerthP;\n'+shader.vertexShader.replace('#include <project_vertex>',
        '#include <project_vertex>\nnsBerthP=(modelMatrix*vec4(transformed,1.)).xyz;');
      shader.fragmentShader='varying vec3 nsBerthP;\n'+shader.fragmentShader.replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
        vec2 q=nsBerthP.xz;
        float yard=exp(-dot(q-vec2(.1,65.),q-vec2(.1,65.))/100.)+exp(-dot(q-vec2(-12.,55.),q-vec2(-12.,55.))/110.);
        float quay=exp(-dot(q-vec2(14.,105.),q-vec2(14.,105.))/145.)+exp(-dot(q-vec2(76.,109.),q-vec2(76.,109.))/165.);
        float loading=exp(-dot(q-vec2(108.,38.),q-vec2(108.,38.))/77.)+exp(-dot(q-vec2(108.,50.),q-vec2(108.,50.))/77.);
        float crane=exp(-dot(q-vec2(39.,102.),q-vec2(39.,102.))/86.);
        float scales=exp(-dot(q-vec2(121.,109.),q-vec2(121.,109.))/88.);
        reflectedLight.indirectDiffuse+=diffuseColor.rgb*(crane*vec3(1.45,.79,.33)+scales*vec3(1.05,.63,.28)+yard*vec3(1.04,.70,.33)+quay*vec3(.60,.50,.31)+loading*vec3(.83,.70,.52));`);
    };
    copy.customProgramCacheKey=()=>key+'-nightshift-terminal-lamps-v2';lit.set(mat,copy);return copy;
  }
  for(const target of [west,east,south])target.traverse(o=>{
    if(o.isMesh && !Array.isArray(o.material))o.material=workLight(o.material);
  });

  // The shipping channel continues out to sea past the gantry and western slip.
  const waterMaterial=new T.MeshBasicMaterial({color:0xffffff,vertexColors:true});
  const waterTime={value:0};
  waterMaterial.customProgramCacheKey=()=> 'nightshift-harbor-water-v3';
  waterMaterial.onBeforeCompile=shader=>{
    shader.uniforms.nsPortTime=waterTime;
    shader.vertexShader='varying vec2 nsPortWater;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nnsPortWater=(modelMatrix*vec4(position,1.)).xz;');
    shader.fragmentShader='varying vec2 nsPortWater; uniform float nsPortTime;\n'+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
      vec2 p=nsPortWater;
      float t=nsPortTime;
      float phase=sin(p.x*.13+p.y*.18)+.52*sin(p.x*.34-p.y*.22);
      float chop=.52*sin(p.x*.83+p.y*1.62+.8*phase+t*.78)
                +.31*sin(p.y*2.84-p.x*.43+phase-t*.94)
                +.17*sin(p.x*2.2+p.y*.95+t*.61);
      float pixelWidth=max(fwidth(p.x),fwidth(p.y));
      float detail=1.-smoothstep(.22,1.14,pixelWidth);
      float ripple=.5+.5*sin(p.y*6.2+p.x*1.08+chop*1.58-t*1.44);
      vec3 sea=mix(vec3(.014,.033,.050),vec3(.036,.069,.092),.50+.29*chop*detail);
      float gleam=pow(max(0.,ripple*.75+.25*chop),4.)*detail;
      float dock=exp(-abs(p.x-19.+chop*1.25)*.18)+.67*exp(-abs(p.x-79.+chop)*.22);
      float western=exp(-abs(p.y-66.+chop)*.28)*exp(-abs(p.x+17.)*.07);
      diffuseColor.rgb=sea+vec3(.46,.29,.12)*gleam*(dock*exp(-abs(p.y-136.)*.034)+western);`);
  };
  const waterfront=createChasmMesher(T,{});
  const paving=matchMaterial(G,'asphalt',false);
  nightshiftShoreline(waterfront,paving,slab,zinc);
  waterfront.face(waterMaterial,[[-1400,waterY,39],[-1400,waterY,1600],
    [1400,waterY,1600],[1400,waterY,39]],[0,1,0]);
  waterfront.build(root);
  let draws=0,triangles=0;
  root.traverse(mesh=>{if(mesh.isMesh){mesh.castShadow=false;mesh.receiveShadow=false;
    draws++;triangles+=(mesh.geometry.index?.count||mesh.geometry.attributes.position.count)/3;}});
  const stats={catalogue:counts,crane:1,ship:ship.name,source:'Chokepoint · z1/vb/pb and native prop inventory',
    draws,triangles,collisionBrushes:0,deckHeightM:deck,waterHeightM:waterY,decalsAtlased:southAtlas.count+westAtlas.count+eastAtlas.count};
  root.userData.port=stats;
  let time=0;
  return {root,stats,cutaway(active){machinery.visible=vessel.visible=east.visible=!active;},update(dt){
    time=(time+Math.min(dt||0,.25))%3600;waterTime.value=time;
    craneLamps.uTime.value=vesselLamps.uTime.value=time;
    crane.spreader.rotation.z=Math.sin(time*.41)*.008;ship.radar.rotation.y=time*1.55;
    southAtlas.update(dt||0);westAtlas.update(dt||0);eastAtlas.update(dt||0);
  }};
}

export { buildNightshiftPort };
