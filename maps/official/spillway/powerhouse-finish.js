// The opal glass is backed by the original solid shear walls. Use the same
// ribbed finish on the two sides of the transoms and the river-facing panes.
// The dyed glass catches warm machine light outside and sky light inside.
export function hallGlass(T, {face}, bay, climate) {
  const daylight=climate.daylight*(climate.weather==='rainstorm'?.54:1);
  const opal=new T.MeshStandardMaterial({name:'spillway-opal',color:0x496471,
    metalness:.28,roughness:.21});
  opal.customProgramCacheKey=()=>'spillway-opal';
  opal.onBeforeCompile=s=>{
    s.uniforms.transomLight={value:daylight};
    const header='varying vec2 transomUV; varying vec3 transomP;\n';
    s.vertexShader=header+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      transomUV=uv; transomP=position;
    `);
    s.fragmentShader=header+'uniform float transomLight;\n'+s.fragmentShader.replace(
      '#include <emissivemap_fragment>',`
      vec2 pane=floor(transomUV);
      vec2 pos=fract(transomUV);
      vec2 edge=min(pos,1.-pos);
      vec2 fw=fwidth(transomUV);
      float border=smoothstep(0.,.055+fw.x,min(edge.x,edge.y));
      float seed=fract(dot(pane,vec2(.7531,.439))+pane.x*pane.y*.0719);
      float flute=cos(125.66*pos.x)*(1.-smoothstep(.01,.045,fw.x));
      vec2 wire=abs(fract(transomUV*vec2(10.,15.))-.5);
      float meshFade=1.-smoothstep(.01,.044,max(fw.x,fw.y));
      float grid=smoothstep(.37,.5,max(wire.x,wire.y))*meshFade;
      float inside=1.-step(14.1,max(abs(transomP.x-82.),abs(transomP.z-48.)));
      float altitude=smoothstep(8.86,11.04,transomP.y);
      float ripple=transomP.x+transomP.z+.07*flute;
      float ridge=.33+.13*sin(ripple*.57)+.045*cos(ripple*1.7);
      vec3 sky=mix(vec3(.11,.24,.31),vec3(.95,.86,.69),smoothstep(ridge-.29,ridge+.18,altitude));
      sky=mix(sky,vec3(.39,.67,.88),smoothstep(.64,1.,altitude));
      vec3 lamp=vec3(1.,.58,.24)*(.12+.48*seed)*(.55+.45*altitude);
      float strip=smoothstep(.74,.94,seed);
      vec3 outside=lamp*(1.14-.89*transomLight+strip*.59);
      outside+=vec3(.06,.19,.24)*transomLight*smoothstep(1.,7.,transomP.y);
      vec3 through=mix(outside,sky*transomLight*1.76+vec3(.035,.066,.112),inside);
      totalEmissiveRadiance=through*(.56+.58*seed+.08*flute-.17*grid)*(.58+.42*border);
      diffuseColor.rgb*=.37+.37*seed+.09*flute;
      roughnessFactor+=.18*(1.-border)+.07*seed;
    `);
  };
  // Match the ironwork in turbineHall at 8.86, 9.95 and 11.04 metres.
  for(const side of [-1,1])for(const exterior of [0,1])for(const axis of [0,2]) {
    const dir=exterior?side:-side;
    const normal=axis===0?[dir,0,0]:[0,0,dir];
    const depth=side*(14+.45*exterior)+dir*.036;
    const at=(u,h)=>axis===0?[82+depth,h,48+u]:[82+u,h,48+depth];
    for(let i=0;i<6;i++){
      const a=(i-3)*bay+.24,b=(i-2)*bay-.24;
      const t=i*6+36*axis+18*(side+1);
      face(opal,[at(a,8.86),at(b,8.86),at(b,11.04),at(a,11.04)],normal,1,
        [[t,0],[t+6,0],[t+6,2],[t,2]]);
    }
  }
  return opal;
}

// Glazed tile dado. Shallow white joints and rounded edges are filtered
// in metre coordinates. The same glaze backs the exterior relief work.
function faience(T) {
  const tile=new T.MeshStandardMaterial({name:'spillway-faience',color:0x2f8182,
    metalness:.09,roughness:.32});
  tile.customProgramCacheKey=()=>'spillway-faience';
  tile.onBeforeCompile=s=>{
    const header='varying vec2 tileCoord;\n';
    s.vertexShader=header+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      tileCoord=(uv-vec2(0.,.35))*vec2(3.,5.);
    `);
    s.fragmentShader=header+s.fragmentShader.replace('#include <lights_physical_fragment>',`
      vec2 edge=abs(fract(tileCoord)-.5);
      vec2 width=fwidth(tileCoord);
      float corner=max(edge.x,edge.y);
      float joint=smoothstep(.482,.498+max(width.x,width.y),corner);
      vec2 id=floor(tileCoord);
      float tone=fract(dot(id,vec2(.819,.472))+.0871*id.x*id.y);
      diffuseColor.rgb*=.74+.42*tone-.27*smoothstep(.42,.49,corner);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.36,.4,.33),joint);
      roughnessFactor+=joint*.34+.11*tone;
      #include <lights_physical_fragment>
    `);
  };
  return tile;
}

// A stepped bronze wing and stylised discharge, cast proud of the masonry.
// The three foreshortened wings echo the three sluices on the dam.
function crest(k,{beam,box,face},x,y,z,scale) {
  const p=(u,v,d)=>[x+u*scale,y+v*scale,z+d*scale];
  for(const side of [-1,1])for(let i=0;i<3;i++){
    const end=side*(3.4-.52*i), inner=side*.38, top=.53-i*.35;
    const lo=Math.min(inner,end),hi=Math.max(inner,end);
    box(k.teal,...p(lo,top-.31,0),...p(hi,top,.13));
    box(k.yellow,...p(lo,top-.1,.13),...p(hi,top-.01,.17));
  }
  for(const [mat,r,d] of [[k.dark,1,.23],[k.yellow,.93,.27],[k.teal,.85,.33]])
    beam(mat,p(0,0,0),p(0,0,d),r*scale,r*scale,24);
  const bolt=[[-.31,-.12],[-.08,.69],[.36,.69],[.04,.13],[.37,.13],[-.31,-.73],[0,-.12]];
  for(const path of [[0,1,2,3,6],[3,4,5,6]])
    face(k.yellow,path.map(i=>p(...bolt[i],.346)),[0,0,1]);
}

export function hallOrnament(T,k,m,bay) {
  const {box,beam}=m, enamel=faience(T);
  // Plinths follow the wall openings. The upper west portal is reached
  // from an independent deck, with its own course above the raised floor.
  for(const [a,b,z,side] of [[68,87,34,1],[92,96,34,1],[68,96,62,-1]]){
    box(enamel,a,.35,z-.023,b,2.12,z+.023);
    for(const y of [.39,1.89,2.07])beam(k.white,[a,y,z+side*.031],[b,y,z+side*.031],.011,.018);
  }
  for(const [x,z,Z,base] of [[96,34,62,0],[68,34,51,0],[68,54,62,0],[68,40,45,4],[68,50,54,4]]){
    const u=x===96?95.96:68.04;
    box(enamel,x-.026,base+.35,z,x+.026,base+2.12,Z);
    for(const y of [.39,1.89])beam(k.white,[u,base+y,z],[u,base+y,Z],.018,.013);
    beam(k.teal,[u,base+2.19,z],[u,base+2.19,Z],.083,.071);
    beam(k.yellow,[u,base+2.31,z],[u,base+2.31,Z],.048,.026);
  }
  // The jamb channels finish the tile returns on both west landings.
  for(const [a,b,base,h] of [[51,54,0,3.4],[45,50,4,7.6]]){
    for(const z of [a-.19,b+.19]){
      box(k.steel,68,base,z-.15,68.132,h,z+.15);
      box(k.trim,68,base,z-.19,68.17,base+.48,z+.19);
      box(k.hazard,68.131,base+.52,z-.108,68.15,base+1.49,z+.108);
      box(k.dark,68.11,h-.97,z-.086,68.19,h-.22,z+.086);
      box(k.lamp,68.18,h-.89,z-.045,68.204,h-.31,z+.045);
    }
    box(k.dark,67.99,h,a-.34,68.22,h+.16,b+.34);
    box(k.teal,68.19,h+.03,a-.21,68.24,h+.105,b+.21);
  }

  // Turbine-bay frieze. Fluted piers support the indoor light troughs,
  // leaving the three circulation portals at their original clear widths.
  for(const side of [-1,1]){
    const z=48-side*14;
    // Outer bays align with the shorter end-wall grid and its offset
    // north entrance. The south identification board spans two bays.
    const bays=side<0?[70.92,75.32,88.52,92.92]:[70.92,75.32,79.72,84.12,89.12,94.15];
    for(const x of bays){
      const front=z+side*.19;
      box(enamel,x-1.83,5.19,z-.018,x+1.83,7.17,z+.018);
      for(const h of [5.23,7.14])beam(k.teal,[x-1.91,h,z],[x+1.91,h,z],.074,.065);
      if(x===79.72){
        crest(k,m,x,6.19,z+.017,.51);
      }else{
        for(let j=-1;j<=1;j++) {
          const u=x+j*.31;
          box(k.trim,u-.11,5.35,z-.047,u+.11,6.98,z+.047);
          beam(k.yellow,[u,5.72+.42*Math.abs(j),z+side*.056],[u,6.93,z+side*.056],.041,.021);
        }
      }
      for(const d of [-1,1]){
        const u=x+d*1.9;
        box(k.steel,u-.077,5.03,z-.17,u+.077,7.66,z+.17);
        box(k.trim,u-.146,6.93,z-.2,u+.146,7.56,z+.2);
        beam(k.white,[u,5.39,front],[u,6.92,front],.034);
      }
    }
  }
  box(k.dark,78.41,5.14,61.8,85.59,7.02,62);
  for(const h of [5.13,7.02])box(k.teal,78.33,h,61.74,85.67,h+.049,62);
  // The fluted panel wraps each crane-rail column below the sill.
  for(const z of [39,48,57]){
    box(enamel,95.956,4.23,z-1.91,96,7.42,z+1.91);
    box(k.dark,95.637,4.38,z-.37,95.77,7.56,z+.37);
    for(const j of [-1,1]){
      const v=z+1.57*j;
      box(k.dark,95.79,4.44,v-.16,96,7.21,v+.16);
      box(k.lamp,95.71,4.74,v-.102,95.8,6.91,v+.102);
      for(const y of [4.58,5.17,6.42,6.93])box(k.teal,95.66,y,v-.17,95.84,y+.085,v+.17);
    }
    for(let i=-2;i<=2;i++) {
      const v=z+i*.37;
      box(k.trim,95.609,4.49+.26*Math.abs(i),v-.136,95.99,7.6,v+.136);
      box(k.yellow,95.57,4.84+.26*Math.abs(i),v-.044,95.63,6.83,v+.044);
    }
  }
  // River facade, a copper crown and fluted piers framing each window.
  box(k.teal,67,11.84,63,97,12.17,63.39);
  box(k.yellow,66.98,11.97,63.38,97.02,12.05,63.44);
  box(k.trim,80.92,12.04,62.45,83.08,13.78,63.48);
  crest(k,m,82,13.53,63.42,1.35);
  for(let i=0;i<=6;i++){
    const x=68+bay*i;
    for(const side of [-1,1]){
      const u=x+.235*side;
      box(k.teal,u-.066,1.46,63.088,u+.066,10.89,63.22);
      box(k.trim,u-.109,10.29,63.1,u+.109,11.14,63.25);
    }
    box(k.yellow,x-.053,7.64,63.1,x+.053,10.93,63.17);
    box(k.trim,x-.39,10.96,63.21,x+.39,11.13,63.34);
    if(i===6)break;
    const c=x+bay/2;
    box(enamel,c-1.72,7.41,62.44,c+1.72,8.38,62.63);
    for(let j=-1;j<=1;j++){
      const w=1.22-.25*Math.abs(j),y=7.91+j*.18;
      box(k.teal,c-w,y,62.63,c+w,y+.082,62.83);
    }
  }
  // Stepped reveals and lanterns on the bridge portal.
  for(const z of [44.57,50.43]){
    box(k.teal,67.33,4,z-.15,67.55,8.37,z+.15);
    box(k.trim,67.16,7.49,z-.25,67.57,8.93,z+.25);
    box(k.dark,67.3,5.27,z-.118,67.38,7.39,z+.118);
    box(k.lamp,67.254,5.55,z-.085,67.32,7.18,z+.085);
    for(const y of [5.48,5.85,6.82,7.17])box(k.teal,67.24,y,z-.13,67.33,y+.073,z+.13);
  }
}
