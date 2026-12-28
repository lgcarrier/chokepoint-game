// The two-storey salon has a sixteen-bay ceramic frieze. The remaining half
// of its atlas carries three original geometric prints and the glazed tile
// pattern behind the kitchenette. All lettering and site marks stay separate.
function atelier(T) {
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=2048;
  const c=canvas.getContext('2d');
  const paper='#ebdbb8',ochre='#ce9436',oxide='#aa4929',coal='#203236',teal='#29615d';
  const rect=(x,y,w,h,tint)=>{c.fillStyle=tint;c.fillRect(x,y,w,h);};
  const disk=(x,y,r,tint)=>{
    c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fillStyle=tint;c.fill();
  };
  // A directional quarter circle flows into its neighbour, turning from
  // warm reds to cool greens across the west wall.
  for(let i=0;i<16;i++)for(let j=0;j<8;j++){
    c.save();c.translate(i*128,j*128);
    rect(0,0,128,128,'#796c5d');rect(2,2,126,126,paper);
    c.beginPath();c.rect(2,2,125,125);c.clip();
    const r=(i+Math.floor(i/4)+j*3)%4,base=i<7?oxide:teal;
    const focus=Math.hypot(i-7.5,j-3.5);
    const colors=focus<3?[ochre,oxide,coal,paper]:[base,paper,i%3?ochre:coal,teal];
    c.translate(64,64);c.rotate(r*Math.PI/2);
    if(focus<2){
      disk(i<8?64:-64,64,128,oxide);disk(0,0,33,ochre);
    }else{
      const row=(i+j)%4;
      disk(-64,-64,128,colors[row]);disk(-64,-64,84,colors[(row+1)%4]);
      disk(-64,-64,42,colors[(row+2)%4]);
      if((i+j*2)%3===0)disk(64,64,39,coal);
    }
    c.restore();
  }
  const inks=[teal,ochre,oxide,coal,paper];
  for(let i=0;i<3;i++){
    c.save();c.translate(512*i,1024);
    rect(0,0,512,1024,paper);
    c.beginPath();c.rect(40,45,432,934);c.clip();
    if(!i){
      rect(40,45,432,934,coal);
      for(let j=0;j<16;j++)disk(256,382+j*14,209-j*8,inks[j%5]);
      for(let j=0;j<7;j++)rect(60,722+j*24,392,11,inks[j%5]);
    }else if(i===1){
      disk(256,274,204,ochre);disk(256,320,158,oxide);
      for(let j=0;j<10;j++){
        const v=(j%2)*140;
        rect(36+v,408+j*55,300,47,j%3?teal:coal);
        disk(336+(v?0:-140),431+j*55,21,ochre);
      }
    }else{
      for(let j=0;j<4;j++)for(let h=0;h<2;h++){
        const x=40+216*h,y=45+233*j;
        rect(x,y,216,233,inks[(j+1+h)%4]);
        disk(x+108,y+117,108,inks[(j+h)%4]);
        disk(x+108,y+117,54,paper);
      }
    }
    c.restore();
  }
  for(let i=0;i<8;i++)for(let j=0;j<16;j++){
    const x=1536+i*64,y=1024+j*64;
    rect(x,y,64,64,'#b9b196');rect(x+2,y+2,61,61,(i+j)%3?'#37716e':'#446b67');
    rect(x+3,y+3,59,2,'#78a095');rect(x+3,y+61,59,2,'#153d42');
  }
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  map.anisotropy=8;map.name='beton-atelier';
  return new T.MeshStandardMaterial({name:'beton-salon',map,roughness:.36,vertexColors:true,
    emissiveMap:map,emissive:0xffdfa8,emissiveIntensity:.086});
}

// The east-west rails follow the existing rows of fluorescent fittings. They
// sit in the slots between fluted walnut panels, above the lamp diffusers.
function ceiling(T,k,brass,lids,mesh) {
  const {box,lathe,beam}=lids;
  for(const z of [22,30,39]){
    box(k.iron,64.32,14.474,z-1.26,89.64,14.5,z+1.26);
    for(const s of [-1,1]){
      const edge=z+s*1.26;
      box(k.wood,64.32,14.32,edge-.067,89.64,14.48,edge+.067);
      for(let i=0;i<6;i++){
        const a=z+s*(.319+i*.146);
        box(k.wood,64.32,14.388,a-.059,89.64,14.48,a+.059,{shade:.96+.12*Math.sin(i*27)});
      }
      box(brass,64.32,14.39,z+s*.22-.015,89.64,14.48,z+s*.22+.015);
    }
  }
  for(const [z,Z] of [[18.36,20.68],[23.32,28.68],[31.32,37.68],[40.32,43.8]]){
    for(let x=65;x<=89;x+=4){
      box(k.iron,x-.127,14.46,z,x+.127,14.5,Z);
      box(k.wood,x-.086,14.33,z,x+.086,14.465,Z,{shade:.87});
    }
    // Narrow glowing reveals along the short edges of each coffer.
    for(const a of [z+.058,Z-.058])
      box(k.lamp,64.32,14.463,a-.018,89.64,14.495,a+.018);
  }

  // Spun brass and opaline glass, in two alternating orbits. The rods are
  // fixed to a single canopy over the void, clear of the mezzanine sightline.
  const opal=new T.MeshStandardMaterial({name:'beton-opaline',color:0xffe8ca,roughness:.34,
    emissive:0xffcb89,emissiveIntensity:1.06});
  // Thicker glass at the rim attenuates the warm core of each globe.
  opal.customProgramCacheKey=()=>'beton-opaline';
  opal.onBeforeCompile=s=>{
    s.fragmentShader=s.fragmentShader.replace('#include <lights_physical_fragment>',`
      float core=clamp(dot(normal,normalize(vViewPosition)),0.,1.);
      totalEmissiveRadiance*=mix(vec3(.41,.26,.14),vec3(1.6,1.53,1.41),core);
      #include <lights_physical_fragment>`);
  };
  const globe=new T.Mesh(new T.SphereGeometry(1,16,10),opal);
  const cx=73,cz=34.5;
  lathe(k.iron,cx,14.29,cz,[[0,.71],[.072,.91],[.21,.91]],32);
  lathe(brass,cx,14.24,cz,[[0,.66],[.056,.71]],32);
  function pendant(x,z,r,h) {
    beam(brass,[x,h+r*.89,z],[x,14.258,z],.027);
    lathe(brass,x,h,z,[[r*.81,r*.62],[r*.99,r*.48],[r*1.12,r*.21]],12);
    globe.position.set(x,h,z);globe.scale.setScalar(r);
    lids.model(globe);
  }
  for(let i=0;i<10;i++){
    const a=i*Math.PI/5,s=Math.sin(a),c=Math.cos(a),d=i%2?1.13:2.13;
    const x=cx+d*c,z=cz+d*s;
    beam(brass,[cx+.55*c,14.267,cz+.55*s],[x,14.267,z],.029);
    pendant(x,z,i%2?.34:.29,13.63+.18*Math.sin(a*3));
  }
  pendant(cx,cz,.41,13.36);
  globe.geometry.dispose();

  // Wrap the fascia with a thin bronze inlay. Keep the half-open railing
  // free of additional pickets so the view down to the red circle is intact.
  for(const [x,z,X,Z] of [[64.32,27,79.65,27],[80,30.5,80,35],[80,35,84,35]]){
    const u=x===X?-.162:0,v=z===Z?.162:0;
    mesh.box(k.wood,x+u-.03,11.02,z+v-.03,X+u+.03,11.32,Z+v+.03);
    mesh.beam(brass,[x+u,11.075,z+v],[X+u,11.075,Z+v],.036,.014);
    mesh.beam(k.wood,[x,12.03,z],[X,12.03,Z],.062,.031);
  }
  mesh.box(k.iron,80,10.654,27,83.8,10.69,35);
  for(let i=0;i<22;i++){
    const x=80.06+i*.174;
    mesh.box(k.wood,x-.056,10.587,27,x+.056,10.66,35);
  }
  for(const z of [28.1,33.9]){
    mesh.box(brass,80.38,10.541,z-.106,83.45,10.594,z+.106);
    mesh.box(k.lamp,80.41,10.515,z-.074,83.42,10.542,z+.074);
  }
}

// Fit a console flush against the low partition. The player-facing side
// houses the speakers and receiver, the kitchen side has sliding doors.
function consoleCabinet(wall,k,brass,mesh) {
  const {panel}=wall(64.32,7.5,34.9,0,1);
  mesh.box(k.wood,64.32,9.007,34.42,72,9.049,35.084);
  const rear=wall(72,7.5,34.5,0,-1);
  rear.panel(k.wood,.03,.35,7.64,1.51,0,.036,.45);
  for(let i=0;i<8;i++){
    const a=.052+.95*i;
    rear.panel(k.wood,a,.396,a+.935,1.46,.035,.063,.76+Math.sin(i*7)*.08);
    const u=a+(i%2?.107:.827);
    rear.panel(brass,u-.012,.99,u+.012,1.29,.063,.091);
  }
  panel(k.wood,.026,.35,7.65,1.51,0,.079,.66);
  panel(brass,.03,.39,7.63,.416,.079,.116);
  for(const a of [.1,6.24]){
    panel(k.dark,a,.465,a+1.34,1.444,.079,.121);
    for(let i=0;i<19;i++){
      const x=a+.024+i*.07;
      panel(k.wood,x,.484,x+.032,1.421,.121,.148,1.13);
    }
    panel(brass,a+.985,.53,a+1.283,.623,.148,.157);
    panel(k.dark,a+1.013,.561,a+1.255,.588,.157,.16);
  }
  for(const a of [1.5,4.856]){
    panel(k.wood,a,.467,a+1.32,1.449,.079,.144,1.11);
    panel(brass,a+.456,1.309,a+.864,1.336,.144,.177);
  }
  panel(k.iron,2.88,.47,4.79,1.451,.079,.105);
  panel(k.wood,2.88,1.03,4.79,1.092,.105,.164);
  // Paper jackets rest on the bottom shelf, with space left for browsing.
  const spines=[k.teal,k.white,k.red,k.dark,k.yellow,k.wood,k.trim];
  for(let i=0;i<39;i++){
    const a=2.921+i*.042;
    panel(spines[(i*3+(i%5))%7],a,.472,a+.038,.964+.029*Math.cos(i*9),.105,.153,.89);
  }
  panel(brass,2.94,1.093,4.73,1.397,.104,.141);
  panel(k.dark,3.295,1.129,4.408,1.363,.141,.147);
  panel(k.teal,3.327,1.206,4.377,1.331,.147,.152);
  for(let i=0;i<16;i++){
    const u=3.358+i*.064;
    panel(k.white,u,1.225,u+.008,1.264+(i%5?0:.03),.152,.155);
  }
  panel(k.lamp,3.95,1.207,3.971,1.329,.155,.158);
  for(const u of [3.117,4.563]){
    const x=64.32+u,y=8.746;
    mesh.beam(k.iron,[x,y,35.041],[x,y,35.085],.112,.112,16);
    mesh.beam(k.silver,[x,y,35.085],[x,y,35.097],.092,.092,16);
    panel(k.dark,u-.007,1.29,u+.007,1.328,.197,.201);
  }
}

function cushions(k,mesh,{x,y,z,w}) {
  // Follow the rake of the bench. Squared seams and a narrow welt trace the
  // perimeter of each foam pad, between the original timber armrests.
  const half=w*.366-.052;
  function pad(a,b,rear) {
    const p=(u,v,d)=>rear?[x+u,y+.581+v,z-.198-.27*v+d]:[x+u,y+.516+d,z-.128+v];
    const h=rear?.395:.48;
    const ring=(r,d)=>[[a+r,r],[b-r,r],[b-r,h-r],[a+r,h-r]].map(([u,v])=>p(u,v,d));
    const n=rear?[0,.27,1]:[0,1,0];
    let last=ring(.009,-.013);
    for(const [r,d,shade] of [[0,.022,.71],[0,.075,.96],[.024,.098,1.07]]){
      const next=ring(r,d);
      for(let i=0;i<4;i++){
        const j=(i+1)%4;
        const side=rear?[ [0,-1,0],[1,0,0],[0,1,0],[-1,0,0] ][i]:
          [ [0,0,-1],[1,0,0],[0,0,1],[-1,0,0] ][i];
        mesh.face(k.teal,[last[i],last[j],next[j],next[i]],side,shade*1.5);
        if(r===.024)mesh.beam(k.teal,next[i],next[j],.006);
      }
      last=next;
    }
    mesh.face(k.teal,last,n,1.64);
  }
  for(const rear of [false,true]){
    pad(-half,-.009,rear);
    pad(.009,half,rear);
  }
}

function stairJoinery(k,brass,mesh,{x,X,z,Z,ya,yb}) {
  const height=u=>ya+(yb-ya)*(u-z)/(Z-z);
  for(const s of [-1,1]){
    const edge=s<0?x:X,outer=edge+s*.2,centre=edge+s*.1;
    // The stair-facing trim slopes up with the handrail. On the outside
    // the vertical veneer starts on the level baseboard instead.
    const strip=(m,axis,dy,w,h)=>mesh.beam(m,[axis,ya+dy,z],[axis,yb+dy,Z],w,h);
    strip(k.wood,centre,1.091,.119,.041);
    strip(brass,edge-s*.011,1.031,.009,.014);
    strip(k.wood,outer+s*.019,1.001,.031,.061);
    strip(brass,outer+s*.048,.952,.005,.013);
    for(let i=0;i<45;i++){
      const a=z+i*(Z-z)/45,b=z+(i+1)*(Z-z)/45-.009;
      const v=outer+s*.026;
      mesh.face(k.wood,[[v,yb+.35,a],[v,yb+.35,b],[v,height(b)+.951,b],[v,height(a)+.951,a]],
        [s,0,0],.76+.13*Math.cos(i*49));
      mesh.face(k.dark,[[outer,yb+.35,a],[v,yb+.35,a],[v,height(a)+.951,a],[outer,height(a)+.951,a]],[0,0,-1]);
      mesh.face(k.dark,[[outer,yb+.35,b],[v,yb+.35,b],[v,height(b)+.951,b],[outer,height(b)+.951,b]],[0,0,1]);
    }
    mesh.box(k.wood,centre-.104,yb+.348,Z,centre+.104,yb+1.105,Z+.021);
    mesh.box(brass,centre-.084,yb+.948,Z+.021,centre+.084,yb+.978,Z+.027);
  }
}

export function duplex(G,layout,k,mesh,climate,lids) {
  const art=atelier(G.THREE),{face,box}=mesh;
  const brass=new G.THREE.MeshStandardMaterial({name:'beton-brass',color:0xbe955d,roughness:.38,metalness:.57});
  ceiling(G.THREE,k,brass,lids,mesh);
  stairJoinery(k,brass,mesh,layout.ramps.find(r=>r.id==='inside'));
  // All fittings share the host wall's origin. Positive depth points
  // into the room. Cabinet fronts stop well inside a player radius.
  function wall(x,y,z,nx,nz) {
    const p=(u,v,t)=>[x+u*nz+nx*t,y+v,z-u*nx+nz*t];
    function panel(m,a,b,A,B,d,D,shade=1) {
      const [l,,r]=p(a,b,d),[L,,R]=p(A,B,D);
      box(m,Math.min(l,L),y+b,Math.min(r,R),Math.max(l,L),y+B,Math.max(r,R),{shade});
    }
    function print(slot,a,b,A,B,t=.058) {
      const mural=slot===-1,field=slot===3;
      panel(field?k.dark:k.wood,a-.043,b-.043,A+.043,B+.043,0,t-.003,.69);
      if(!field){
        for(const j of [b-.021,B+.021])panel(brass,a-.043,j-.014,A+.043,j+.014,t-.004,t+.012);
      }
      if(!mural){
        const u=slot*.25+.001,U=slot*.25+.249,v=.001,V=.499;
        face(art,[p(a,b,t),p(A,b,t),p(A,B,t),p(a,B,t)],[nx,0,nz],1,[[u,v],[U,v],[U,V],[u,V]]);
        return;
      }
      // The sixteen by eight ceramic panels retain their original atlas
      // cells. Raised bevels catch light without displacing adjacent motifs.
      const w=(A-a)/16,h=(B-b)/8;
      for(let i=0;i<16;i++)for(let j=0;j<8;j++){
        const tile=(l,d)=>[[l,l],[1-l,l],[1-l,1-l],[l,1-l]].map(([s,r])=>({
          corner:p(a+(i+s)*w,b+(j+r)*h,d),uv:[(i+s)/16,.5+(j+r)/16]
        }));
        const outer=tile(.005,t),inner=tile(.023,t+.013);
        const glaze=(points,shade)=>face(art,points.map(n=>n.corner),[nx,0,nz],shade,points.map(n=>n.uv));
        glaze(inner,1.05+.065*Math.sin(17*i+69*j));
        for(let s=0;s<4;s++){
          const r=(s+1)%4;
          glaze([outer[s],outer[r],inner[r],inner[s]],.96);
        }
      }
    }
    function slats(a,A,b,B) {
      panel(k.dark,a,b,A,B,0,.024);
      for(let u=a+.021;u<A-.08;u+=.126)panel(k.wood,u,b,u+.095,B,.023,.068,.73+.17*Math.sin(u*89));
    }
    function door(u) {
      panel(k.wood,u-.62,.015,u+.62,2.44,0,.068,.58);
      panel(k.dark,u-.57,.015,u+.57,2.388,.065,.08);
      panel(k.wood,u-.548,.029,u+.548,2.368,.08,.096,.82);
      panel(k.trim,u-.548,.029,u+.548,.35,.096,.103);
      panel(brass,u+.36,.88,u+.46,1.16,.096,.119);
      panel(brass,u+.23,1.03,u+.44,1.068,.118,.163);
      panel(brass,u-.023,1.55,u+.023,1.59,.096,.114);
      panel(k.dark,u-.012,1.558,u+.012,1.58,.114,.121);
    }
    // Starburst clock in turned brass and enamel. Its short hand uses
    // the lobby's fixed hour, in keeping with the lighting outside.
    function clock(u,v,r) {
      const at=(a,f,d)=>p(u+r*f*Math.sin(a),v+r*f*Math.cos(a),d);
      const ring=(a,t)=>Array.from({length:48},(_,i)=>at(i*Math.PI/24,a,t));
      const n=[nx,0,nz];
      for(let i=0;i<24;i++){
        const a=i*Math.PI/12;
        const length=i%2?.78:1,m=i%2?k.wood:brass;
        face(m,[at(a-.085,.32,.09),at(a,length,.096),at(a+.085,.32,.09)],n,.89);
        mesh.beam(brass,at(a,.29,.085),at(a,length,.096),.009);
      }
      face(brass,ring(.47,.1),n);
      face(k.teal,ring(.44,.105),n);
      face(k.dark,ring(.405,.11),n);
      for(let i=0;i<12;i++)mesh.beam(k.white,at(i*Math.PI/6,.32,.119),at(i*Math.PI/6,.383,.119),.009);
      const hour=climate.hour??17;
      mesh.beam(k.white,at(0,0,.132),at(hour*Math.PI/6,.26,.132),.019);
      mesh.beam(k.white,at(0,0,.14),at(0,.36,.14),.014);
      face(brass,ring(.045,.164),n);
    }
    return {panel,print,slats,door,clock};
  }
  const north=wall(64,7.5,18.36,0,1),upper=wall(64,11,18.36,0,1);
  north.slats(.34,4.6,.35,3.15);north.door(6.1);north.door(19.7);
  upper.door(3.6);upper.door(21.2);upper.slats(22.6,25.6,.35,3.44);
  for(const i of [0,1,2])north.print(i,10.7+1.41*i,.64,11.68+1.41*i,2.61);
  upper.slats(14.42,17.52,.35,3.45);upper.clock(15.97,1.87,1.13);
  const hall=wall(82.4,7.5,23,0,-1);
  hall.door(3.2);hall.door(11.4);
  hall.slats(6.1,8.9,.35,3.18);hall.print(0,6.93,.68,8.07,2.84,.095);
  hall.slats(15.72,18.05,.35,3.18);
  const bar=wall(76.48,7.5,34.5,1,0);
  bar.slats(.05,7.96,.35,1.55);
  box(k.wood,76.02,9.07,26.43,76.59,9.14,34.53);
  box(k.wood,75.98,8.77,34.43,79.16,8.85,34.96);
  const west=wall(64.32,7.5,38.3,1,0);
  west.print(-1,.94,1.71,10.62,6.55);
  west.slats(.07,.68,.35,6.91);west.slats(10.86,11.27,.35,6.91);
  const east=wall(89.64,11,18,-1,0);
  east.door(2.1);east.slats(3.45,6.92,.35,3.44);
  for(const i of [0,1,2])east.print(i,8.3+i*1.37,.63,9.32+i*1.37,2.67);
  const entry=wall(76,7.5,43.64,0,-1);
  entry.slats(.02,3.98,.35,4.42);
  entry.print(1,.99,.79,3.01,4.13,.097);
  const partitions=['screen','upper-screen','upper-return','stack'];
  for(const {id,min:[x,y,z],max:[X,Y,Z]} of layout.walls){
    if(!partitions.includes(id))continue;
    const width=Z-z,h=Y-y;
    wall(x,y,z,-1,0).slats(.03,width-.03,.35,h-.026);
    const room=wall(X,y,Z,1,0);
    if(id==='screen'){
      room.panel(k.wood,.03,.35,width-.03,3.18,0,.028,.64);
      room.panel(k.pale,.66,.4,width-.66,3.15,.028,.063);
      room.clock(width/2,1.75,1.12);
      for(const start of [.05,width-.63])room.slats(start,start+.58,.35,3.18);
    }
    else if(id==='upper-return')room.slats(.03,width-.03,.35,h-.026);
    else room.print(partitions.indexOf(id)%3,width/2-.59,.47,width/2+.59,2.8);
  }
  const kitchen=wall(69,7.5,25.85,0,1);
  kitchen.print(3,.06,.93,4.54,1.91,.044);
  for(const [b,B,d] of [[.35,.95,.17],[1.9,2.77,.123]]){
    kitchen.panel(k.dark,.03,b,4.57,B,.0,d-.03);
    for(let j=0;j<8;j++){
      const x=.055+j*.563;
      kitchen.panel(k.wood,x,b+.01,x+.551,B-.018,d-.03,d,.73+.11*Math.sin(j*49));
      const pull=b<1?B-.08:b+.06;
      kitchen.panel(brass,x+.154,pull,x+.396,pull+.025,d,d+.028);
    }
  }
  kitchen.panel(k.white,.02,.95,4.58,1.01,.0,.21);
  kitchen.panel(k.lamp,.14,1.885,4.46,1.901,.077,.111);
  kitchen.panel(k.silver,1.57,1.01,2.57,1.015,.068,.193);
  kitchen.panel(k.dark,1.621,1.015,2.519,1.017,.087,.175);
  mesh.beam(brass,[71.07,8.51,25.919],[71.07,8.836,25.919],.022,.022,8);
  mesh.beam(brass,[71.07,8.817,25.919],[71.07,8.817,26.01],.018,.018,8);
  for(const x of [70.87,71.27]){
    mesh.lathe(k.silver,x,8.51,25.919,[[0,.045],[.083,.032]],10);
    mesh.beam(brass,[x-.076,8.594,25.919],[x+.076,8.594,25.919],.016);
  }
  for(const x of [.39,1.03,3.35,3.77,3.99]){
    const h=.15+Math.sin(x*4)*.056;
    mesh.lathe(x===3.77?k.yellow:k.white,69+x,8.51,25.976,[[0,.06],[h,.065],[h+.012,.059]],12);
    mesh.lathe(k.wood,69+x,8.51+h,25.976,[[.012,.067],[.031,.067],[.035,.024],[.057,.024]],12);
  }
  const back=wall(73.6,7.5,25.5,0,-1);
  back.slats(.03,4.57,.35,3.14);
  consoleCabinet(wall,k,brass,mesh);
  for(const p of layout.props)if(p.kind==='bench'&&p.x===76.8)cushions(k,mesh,p);
  // Reserve the east end of the counter for the B marker, past the seat.
  const credenza=wall(76,7.5,34.9,0,1);
  credenza.slats(.05,2.083,.35,1.27);
  credenza.panel(brass,2.091,.35,3.066,1.24,0,.041);
  credenza.panel(k.white,2.128,.38,3.029,1.2,.041,.053);
  credenza.panel(brass,0,1.217,3.1,1.24,0,.086);
  const vestibule=wall(82.4,7.5,23.3,0,1);
  vestibule.slats(-6.94,-4.4,.35,3.17);
  for(let j=0;j<3;j++)vestibule.print(j,-4.18+j*1.47,.57,-3.13+j*1.47,2.67);
  // Open shelves on the garden-facing side of the room divider.
  const {panel}=wall(72,7.5,34.9,0,1);
  panel(k.wood,.026,.35,3.974,3.25,0,.028,.38);
  for(let j=0;j<=4;j++)panel(k.wood,.025+j*.975,.35,.075+j*.975,3.25,.025,.168,.74);
  const binding=[k.teal,k.white,k.yellow,k.red,k.trim,k.dark,k.wood];
  let seed=172;
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(let i=0;i<=6;i++){
    const y=.35+i*.475;
    panel(k.wood,.027,y,3.974,y+.051,.028,.166,.91);
    if(i===6)break;
    for(let j=0;j<4;j++){
      let u=.084+j*.975;
      if(i===4&&j===1||i===2&&j===3){
        // A shallow succulent in a thrown clay pot, contained by the shelf.
        const cx=72+u+.46,cy=7.551+y;
        mesh.lathe(k.red,cx,cy,35.01,[[0,.055],[.125,.084],[.151,.091]],12);
        mesh.lathe(k.dark,cx,cy,35.01,[[.151,.081],[.154,.081]],12);
        for(let l=0;l<13;l++){
          const a=l*2.4,h=.33+.064*Math.sin(l*17);
          const tip=[cx+.194*Math.cos(a),cy+h,35.01+.068*Math.sin(a)];
          const root=[cx,cy+.15,35.01],mid=[(cx+tip[0])*.5,cy+h-.063,(35.01+tip[2])*.5];
          for(const side of [-1,1]){
            const fold=[mid[0]+.041*side,mid[1]-.043,mid[2]+side*.013];
            mesh.face(k.foliage,[root,fold,tip,mid],[0,0,1],1.44+side*.32);
          }
        }
        continue;
      }
      if((i+j)%5===0){
        mesh.lathe(i%2?k.white:k.teal,72+u+.46,7.551+y,35.01,[[0,.055],[.12,.087],[.2,.069],[.26,.036],[.335,.045]],12);
        continue;
      }
      const n=3+Math.floor(rnd()*12);
      for(let l=0;l<n;l++){
        const w=.025+.045*rnd(),h=.23+.158*rnd(),d=.131+.02*rnd();
        panel(binding[Math.floor(rnd()*binding.length)],u,y+.05,u+w,y+h,.028,d,.9);
        if(w>.044)panel(brass,u,y+.091,u+w,y+.099,d,d+.002);
        u+=w+.003;
      }
    }
  }
  const salon=wall(76,7.5,34.5,0,-1);
  salon.slats(0,4,.35,3.23);salon.print(2,1.43,.62,2.57,2.9,.09);
}
