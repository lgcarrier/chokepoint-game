// Assemblies are authored in metres, with one movable root per inventory reference.
window.buildYardProp = function(g,entry,environment='industrial') {
  const T=g.THREE, root=new T.Group(), id=entry.layout;
  let parent=root;
  function at(x,y,z,yaw,build){
    const old=parent; parent=new T.Group(); old.add(parent);
    parent.position.set(x,y,z);parent.rotation.y=yaw;build();parent=old;
  }
  function prop(name,x=0,y=0,z=0,options={},yaw=0){
    const item=g.props.build(name,{seed:7,...options});item.position.set(x,y,z);item.rotation.y=yaw;parent.add(item);return item;
  }
  function mesh(mat,geo,x,y,z){
    const item=new T.Mesh(geo,g.mats.get(mat));item.position.set(x,y,z);item.castShadow=item.receiveShadow=true;parent.add(item);return item;
  }
  const box=(m,w,h,d,x,y,z)=>mesh(m,new T.BoxGeometry(w,h,d),x,y,z);
  const cyl=(m,r,h,x,y,z)=>mesh(m,new T.CylinderGeometry(r,r,h,24),x,y,z);
  const steel='steel_galv',dark='steel_dark',yellow='paint_yellow',wood='wood_pallet';
  function ticket(text,x,y,z,w=.32){
    const c=document.createElement('canvas');c.width=256;c.height=80;const ctx=c.getContext('2d');
    ctx.fillStyle='#e7dbc0';ctx.fillRect(0,0,256,80);ctx.fillStyle='#233132';ctx.font='bold 28px monospace';ctx.fillText(text,10,35,235);
    for(let i=0;i<49;i++)ctx.fillRect(10+i*4.7,44,1+i%3,23);
    const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
    const label=new T.Mesh(new T.PlaneGeometry(w,w*80/256),new T.MeshStandardMaterial({map:tex}));label.position.set(x,y,z);parent.add(label);
  }
  function duct(length){
    box(steel,length,.56,.68,0,.57,0);
    for(const x of [-length/2+.022,length/2-.022]){
      box(dark,.044,.59,.71,x,.57,0);
      for(const z of [-.29,.29])cyl(steel,.023,.019,x,.875,z);
    }
    for(const x of [-length*.3,length*.3]){
      box(steel,.025,.57,.689,x,.57,0);
      box(dark,.13,.25,.49,x,.16,0);box(dark,.23,.04,.65,x,.022,0);
    }
  }
  function grille(x,y,z,w,h){
    box(dark,w,h,.035,x,y,z);
    for(let i=0;i<8;i++)box(steel,w*.95,h*.055,.046,x,y-h*.42+i*h*.12,z+.025).rotation.x=-.27;
  }
  function fan(x,y,z){
    cyl(dark,.43,.12,x,y+.06,z);cyl(steel,.39,.04,x,y+.13,z);cyl(dark,.36,.014,x,y+.158,z);
    for(let i=0;i<6;i++)at(x,y+.18,z,i*Math.PI/3,()=>box(steel,.13,.018,.25,0,0,.16).rotation.z=.22);
    cyl(steel,.075,.05,x,y+.19,z);
    for(let i=-3;i<=3;i++)box(dark,Math.sqrt(.38**2-(i*.1)**2)*2,.014,.013,x,y+.23,z+i*.1);
  }
  function hvac(twin=false){
    const w=twin?2.3:1.45;
    box(dark,w-.08,.16,1.07,0,.08,0);box(steel,w,.94,1.14,0,.62,0);box(dark,w+.04,.045,1.18,0,1.11,0);
    grille(-w*.22,.64,.58,w*.46,.65);box('paint_grey',w*.39,.72,.032,w*.26,.64,.58);
    ticket('AIR HANDLER',w*.26,.82,.604);box(dark,.03,.12,.026,w*.39,.59,.613);
    if(twin){fan(-.53,1.13,0);fan(.53,1.13,0);}else fan(0,1.13,0);
  }
  function elbow(){duct(.70);at(.01,0,.68,Math.PI/2,()=>duct(.68));}
  function drums(){
    const colors=['blue','red','green','yellow'];let n=0;
    function drum(x,y,z,lying=false){prop('barrel',x,y,z,{lying,color:entry.paint==='mixed'?colors[n++%4]:entry.paint});}
    if(id==='drum-triangle'){drum(-.31,0,0);drum(.31,0,0);drum(0,0,.54);return;}
    if(id==='drum-cradle'){
      for(const x of [-.31,.31]){box(wood,.14,.09,1.29,x,.045,0);for(const z of [-.59,.59])box(wood,.14,.15,.11,x,.14,z);}
      drum(0,.09,-.30,true);drum(0,.09,.30,true);drum(0,.606,0,true);return;
    }
    for(const offset of id==='drum-double'?[-.70,.70]:[0])at(offset,0,0,0,()=>{
      prop('pallet').scale.set(1.12,1,1.32);
      for(const x of [-.31,.31])for(const z of [-.31,.31])drum(x,.144,z);
      if(id==='drum-double')for(const y of [.45,.85])for(const s of [-1,1]){
        box(dark,1.24,.036,.012,0,y,s*.61);box(dark,.012,.036,1.22,s*.61,y,0);
      }
    });
  }
  function bench(){
    box(wood,1.64,.07,.81,0,.89,0);
    for(const x of [-.72,.72])for(const z of [-.32,.32])box(steel,.055,.86,.055,x,.43,z);
    box(wood,1.48,.04,.64,0,.22,0);
    box(dark,.38,.07,.32,-.39,.961,.06);box(steel,.35,.015,.29,-.39,1.004,.06);
    box('paint_blue',.16,.08,.075,.51,.97,.13);cyl(wood,.049,.048,.52,1.024,.13).rotation.x=Math.PI/2;
  }
  function canopy(){
    for(const x of [-1.65,1.65])for(const z of [-1.12,1.12]){
      box(dark,.18,.045,.18,x,.0225,z);box(steel,.055,2.28,.055,x,1.15,z);
    }
    for(const s of [-1,1])box('tarp',3.60,.075,1.32,0,2.46,s*.63).rotation.x=s*.24;
  }
  function cart(){
    box(steel,1.05,.065,.71,0,.19,0);
    for(const x of [-.46,.46])for(const z of [-.29,.29])cyl(dark,.085,.055,x,.085,z).rotation.z=Math.PI/2;
    for(const x of [-.49,.49]){
      for(let j=0;j<8;j++)box(steel,.017,1.28,.017,x,.86,-.32+j*.092);
      for(let j=0;j<7;j++)box(steel,.021,.018,.67,x,.30+j*.195,0);
    }
    for(let j=0;j<7;j++)box(steel,.98,.018,.019,0,.30+j*.195,-.32);
  }
  function jack(){
    for(const x of [-.24,.24]){box(yellow,.17,.085,1.12,x,.10,-.12);cyl(dark,.052,.12,x,.052,-.56).rotation.z=Math.PI/2;}
    box(yellow,.64,.23,.28,0,.19,.43);cyl(dark,.095,.13,0,.095,.54).rotation.z=Math.PI/2;
    box(dark,.045,.79,.045,0,.62,.58).rotation.x=.18;
    for(const x of [-.12,.12])box(dark,.029,.15,.03,x,1.03,.65);
    for(const y of [.965,1.1])box(dark,.26,.03,.03,0,y,.65);
  }
  function scale(){
    box(dark,1.95,.13,1.65,0,.065,0);box('diamond_plate',1.91,.035,1.61,0,.147,0);
    box(yellow,.075,1.08,.075,.90,.54,-.76);box(dark,.39,.18,.12,.90,1.13,-.76);ticket('KG  0000',.90,1.13,-.695,.30);
  }
  function rack(load){
    for(const x of [-1.30,1.30])for(const z of [-.51,.51]){
      box('paint_blue',.08,4.2,.07,x,2.1,z);box(steel,.17,.025,.15,x,.013,z);
      for(let i=0;i<14;i++)box(dark,.018,.038,.006,x,.2+i*.28,z+Math.sign(z)*.037);
    }
    for(const y of [.13,1.45,2.78]){
      box(wood,2.59,.036,1.01,0,y+.022,0);
      for(const z of [-.51,.51])box('paint_orange',2.64,.105,.057,0,y,z);
    }
    for(const x of [-1.30,1.30])for(let i=0;i<3;i++){
      box(steel,.031,1.67,.034,x,.82+i*1.30,0).rotation.x=(i%2?1:-1)*.64;
    }
    ticket('BAY 04',.87,1.45,.542,.32);
    if(load==='bare')return;
    for(let tier=0;tier<(load==='half'?1:3);tier++) for(const x of [-.67,.67]){
      const type=load==='crate'||(load==='mixed'&&tier%2===0)?'crate_wood':'cardboard_boxes';
      const item=prop(type,x,[.170,1.490,2.820][tier],0);item.scale.setScalar(.76);
    }
  }
  function palletLoad(wrapped){
    prop('pallet');prop(wrapped?'cardboard_boxes':'crate_stack',0,.144,0).scale.setScalar(.88);
    if(wrapped){
      const film=new T.MeshStandardMaterial({color:0xd9e5db,transparent:true,opacity:.20,roughness:.25,depthWrite:false});
      const cargo=parent.children[parent.children.length-1],b=new T.Box3().setFromObject(cargo,true),s=b.getSize(new T.Vector3()),c=b.getCenter(new T.Vector3());
      for(let i=0;i<8;i++){const band=new T.Mesh(new T.BoxGeometry(s.x+.012,s.y*.12,s.z+.012),film);band.position.set(c.x,b.min.y+s.y*(i+.5)/8,c.z);parent.add(band);}
    }
  }
  function sign(text,x,z){box(steel,.065,1.42,.065,x,.71,z);box('paint_grey',.75,.29,.045,x,1.39,z);ticket(text,x,1.39,z+.025,.69);}
  const yard={
    'duct-short':()=>duct(1),'duct-long':()=>duct(2.8),'duct-elbow':elbow,
    'duct-tee':()=>{duct(2);at(0,0,.84,Math.PI/2,()=>duct(1));},
    'duct-riser':()=>{box(steel,.68,1.6,.68,0,.8,0);for(const y of [.04,.8,1.56])box(dark,.72,.045,.72,0,y,0);},
    'duct-cap':()=>{duct(.25);at(.128,.57,0,Math.PI/2,()=>grille(0,0,0,.66,.55));},
    'roof-fan':()=>{box(steel,.98,.18,.98,0,.09,0);fan(0,.18,0);},'roof-hvac':()=>hvac(),'roof-twin':()=>hvac(true),
    'roof-run':()=>{hvac();at(2.12,0,0,0,()=>duct(2.8));at(3.87,0,0,0,elbow);},
    'roof-bank':()=>{box(steel,3.12,.29,1.02,0,.145,0);for(const x of [-1,0,1])fan(x,.29,0);},
    'roof-branch':()=>{duct(2.8);for(const x of [-1,1])at(x,0,1.04,Math.PI/2,()=>duct(1.4));},
    'roof-intake':()=>{duct(.88);grille(0,.57,.36,.80,.51);box(steel,.98,.055,.90,0,.9,.03).rotation.x=.09;},
    'roof-return':()=>{for(const z of [-.45,.45])at(0,0,z,0,()=>duct(2.8));},
    'roof-service':()=>{hvac();box('diamond_plate',1.9,.12,.90,0,.06,1.05);for(const x of [-.86,.86])box(yellow,.04,.91,.04,x,.56,1.42);box(yellow,1.76,.04,.04,0,1.02,1.42);},
    'load-wrap':()=>palletLoad(true),'load-straps':()=>palletLoad(false),
    'lift-staged':()=>{prop('forklift');at(3.2,0,0,0,()=>palletLoad(false));},
    'pallet-jack':jack,'cage-cart':cart,'packing-bench':bench,'jack-loaded':()=>{jack();at(0,.14,-.17,0,()=>palletLoad(true));},
    'cart-boxes':()=>{cart();prop('cardboard_boxes',0,.225,0).scale.setScalar(.55);},
    'bench-roll':()=>{bench();cyl(wood,.15,.71,.05,1.08,-.15).rotation.z=Math.PI/2;},
    'bench-parcel':()=>{bench();prop('cardboard_boxes',.08,.925,0).scale.setScalar(.35);},
    'rack-pair':()=>{rack('mixed');at(2.76,0,0,0,()=>rack('crate'));},
    'pallet-row':()=>{for(let i=0;i<3;i++)prop('pallet_stack',i*1.37,0,0);},
    'tote-pair':()=>{for(const x of [-.65,.65])prop('ibc_tote',x,0,0);},
    'reel-bay':()=>{prop('cable_reel');prop('cable_reel',1.75,0,0).scale.setScalar(.76);sign('CABLE',-.75,-.85);},
    'pipe-bay':()=>{prop('pipe_stack');prop('pipe_stack',0,0,1.6);sign('STOCK',1.8,-.88);},
    'carton-lane':()=>{for(let i=0;i<3;i++)at(i*1.4,0,0,0,()=>palletLoad(true));},
    'crate-lane':()=>{for(let i=0;i<3;i++)at(0,0,i*1.18,0,()=>palletLoad(false));},
    'returns':()=>{cart();at(1.72,0,0,0,bench);sign('RETURNS',-.77,-.65);},
    'wrap-bay':()=>{bench();prop('pallet_stack',1.6,0,0);cyl('plastic_grey',.12,.58,.15,1.22,-.10);},
    'tool-bay':()=>{prop('toolbox_cart');at(1.65,0,0,0,bench);},
    'yard-canopy':canopy,'yard-table':()=>{bench();ticket('INSPECTION',0,.89,.407,.43);box('plastic_grey',.39,.03,.29,.16,.94,-.12);},'scale-empty':scale,'scale-loaded':()=>{scale();at(0,.165,0,0,()=>palletLoad(false));},
    'yard-incoming':()=>{sign('INCOMING',-1.45,-.8);prop('pallet_stack');for(const x of [-1.35,1.35])prop('traffic_cone',x,0,1);},
    'yard-inspect':()=>{canopy();bench();prop('floodlight_stand',2.15,0,-.65);sign('INSPECTION',-2,1);},
    'yard-hold':()=>{prop('fence_panel',0,0,-1);prop('jersey_barrier',0,0,1.25);palletLoad(false);sign('HOLD',1.68,0);},
    'yard-tagged':()=>{palletLoad(false);sign('HOLD 017',.84,.45);},
    'yard-cones':()=>{for(const x of [-1.45,1.45])for(const z of [-2,0,2])prop('traffic_cone',x,0,z);},
    'yard-gate':()=>{prop('gate_arm');prop('guard_booth',-4,0,0);sign('CHECK IN',2.75,.45);},
    'yard-lights':()=>{prop('generator');for(const x of [-2,2])prop('floodlight_stand',x,0,0);},
    'yard-overflow':()=>{for(const x of [-1.5,1.5])prop('fence_panel',x,0,-1);for(const x of [-1.3,0,1.3])prop('pallet_stack',x,0,0);},
    'yard-repack':()=>{canopy();bench();at(1.10,0,.10,0,cart);sign('REPACK',-2,0);},
    'yard-release':()=>{at(-.75,0,0,0,()=>palletLoad(true));at(.75,0,0,0,()=>palletLoad(false));sign('RELEASE',1.55,-.7);},
    'yard-weigh':()=>{scale();sign('WEIGH IN',-1.25,0);prop('bollard_post',1.2,0,1);prop('traffic_cone',-1.2,0,1);}
  };
  if(id.startsWith('freight-')){
    const model={'freight-long':'container40','freight-tall':'container40hc'}[id]||'container20';
    const opts={color:entry.paint,doors:entry.doors||0};prop(model,0,0,0,opts);
    if(id==='freight-stack')prop(model,0,2.59,0,opts);
    if(id==='freight-offset')prop(model,1.65,0,2.55,opts);
  }else if(id.startsWith('drum-'))drums();
  else if(yard[id])yard[id]();
  else if(id.startsWith('rack-'))rack(id.slice(5));
  else throw Error('Unknown yard layout '+id);
  root.name='chokepoint/'+entry.id;
  if(environment!=='industrial')window.weatherYardProp(T,root,environment);
  return root;
};
// Preserve the host's surface maps and shading hooks. Pattern scale is in world metres.
window.weatherYardProp = function(T,root,setting){
  const finishes={
    city:['#393a38',.31,.86], desert:['#c6a575',.58,.96], snow:['#eef4f7',.94,.86],
    cold:['#a3b6bb',.36,.48], jungle:['#566440',.56,.66]
  };
  const finish=finishes[setting];if(!finish)return;
  const clones=new Map();
  function coat(source){
    if(!source?.isMeshStandardMaterial || source.transparent)return source;
    if(clones.has(source))return clones.get(source);
    const m=source.clone(), prior=source.onBeforeCompile, key=source.customProgramCacheKey();
    const color=new T.Color(finish[0]);
    m.defines={...source.defines};
    m.roughness=finish[2];
    m.customProgramCacheKey=()=>key+'/yard/'+setting;
    m.onBeforeCompile=function(shader,renderer){
      prior.call(this,shader,renderer);
      shader.vertexShader='varying vec3 yardP; varying float yardUp;\n'+shader.vertexShader.replace('#include <worldpos_vertex>',
        '#include <worldpos_vertex>\nyardP=(modelMatrix*vec4(transformed,1.)).xyz; yardUp=normalize(mat3(modelMatrix)*objectNormal).y;');
      shader.fragmentShader='varying vec3 yardP; varying float yardUp;\n'+shader.fragmentShader.replace('#include <color_fragment>',
        '#include <color_fragment>\n'+
        'float grain=fract(sin(dot(floor(yardP*57.),vec3(17.1,83.7,31.2)))*4371.73);'+
        'float yardNoise=.5+.5*sin(yardP.x*3.7+sin(yardP.z*2.8))*cos(yardP.y*4.3+yardP.z);'+
        'float cover='+({snow:'smoothstep(.28,.73,yardUp+.17*yardNoise)',desert:'(.35+.65*max(yardUp,0.))',city:'(.25+.75*yardNoise)',cold:'(.35+.65*yardNoise)',jungle:'smoothstep(.14,.83,yardNoise+.16*yardUp)'}[setting])+';'+
        'diffuseColor.rgb=mix(diffuseColor.rgb,vec3('+color.toArray().join(',')+'),cover*'+finish[1]+'*(.63+.23*yardNoise+.14*grain));');
    };
    clones.set(source,m);return m;
  }
  root.traverse(o=>{if(o.isMesh)o.material=Array.isArray(o.material)?o.material.map(coat):coat(o.material);});
};
