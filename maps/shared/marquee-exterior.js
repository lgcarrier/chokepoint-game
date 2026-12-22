import { matchMaterial } from './industrial-materials.js';

// The lit glazing, shaded glazing, touring company livery and pelmet share
// a single print run. Sashes, keystones and lowered blinds sit in front.
function marqueeStreetCharts(T) {
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=1024;
  const c=canvas.getContext('2d');
  function rect(t,x,y,w,h){c.fillStyle=t;c.fillRect(x,y,w,h);}
  function label(msg,size,y,color){
    c.fillStyle=color;
    c.font='bold '+size+'px Georgia';c.textAlign='center';
    c.fillText(msg,256,y,466);
  }
  for(const lit of [0,1]){
    c.save();c.translate(lit*512,0);
    rect(lit?'#805036':'#19293b',0,0,512,512);
    // Scalloped drapes and diffused light behind the drawn silk.
    for(let x=12;x<500;x++){
      const fold=Math.cos(x*.124+.72*Math.sin(x*.067));
      const shade=(lit?57:22)+fold*8-10*Math.pow((x-256)/244,2);
      rect('hsl('+(lit?'31,56%':'207,26%')+','+shade+'%)',x,8,1,500);
    }
    if(lit){
      for(let r=213;r>0;r-=3){
        c.beginPath();c.arc(204,235,r,0,2*Math.PI);c.fillStyle='rgba(255,227,147,.022)';c.fill();
      }
    }
    for(const side of [-1,1]){
      c.save();c.translate(side===-1?512:0,0);c.scale(side,1);
      for(let k=0;k<5;k++){
        c.fillStyle=lit?['#8b4931','#713c29'][k%2]:['#2b3a49','#233240'][k%2];
        c.beginPath();c.moveTo(0,0);c.lineTo(152-k*23,0);
        c.bezierCurveTo(150-k*28,131,92-k*15,251,54-k*9,288);
        c.lineTo(101-k*18,512);c.lineTo(0,512);c.fill();
      }
      rect(lit?'#cb974f':'#465566',0,286,58,9);
      c.restore();
    }
    // Cool mirrored strips across both curtains tie them to the blue hour.
    for(const offset of [-12,104,142,398]){
      c.beginPath();c.moveTo(0,offset);c.lineTo(512,offset-96);c.lineTo(512,offset-31);c.lineTo(0,offset+65);
      c.fillStyle=lit?'rgba(210,218,255,.06)':'rgba(195,221,255,.12)';c.fill();
    }
    c.restore();
  }
  c.save();c.translate(0,512);
  for(const banner of [false,true]){
    if(banner)c.translate(512,0);
    rect(banner?'#702338':'#193746',0,0,512,512);
    c.strokeStyle='#e8c07a';
    for(const [inset,width] of [[12,7],[27,2]]){
      c.lineWidth=width;c.strokeRect(inset,inset,512-inset*2,512-inset*2);
    }
    c.save();c.translate(256,banner?318:207);
    for(let i=-5;i<=5;i++){
      c.save();c.rotate(i*.204);c.fillStyle=Math.abs(i)%2?'#c49051':'#f5d696';
      c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(-34,-134,0,-(banner?224:140));
      c.quadraticCurveTo(34,-134,0,0);c.fill();c.restore();
    }
    c.restore();
    label(banner?'OPÉRA':'MARQUEE',banner?85:79,banner?420:317,'#ffedbc');
    if(!banner){
      rect('#c49051',104,350,304,4);
      label('A T E L I E R S',45,430,'#e8c07a');
    }
  }
  c.restore();
  const tex=new T.CanvasTexture(canvas);
  tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;
  const mat=new T.MeshStandardMaterial({name:'marquee-illuminated-silk',map:tex,roughness:.43,
    emissiveMap:tex,emissive:0xffffff,emissiveIntensity:.49,vertexColors:true});
  return (draw,cell,points,normal,shade=1)=>{
    const u=cell%2*.5,v=cell<2?.5:0;
    draw.face(mat,points,normal,shade,[[u+.003,v+.003],[u+.497,v+.003],[u+.497,v+.497],[u+.003,v+.497]]);
  };
}

function marqueeCanopy(draw,kit,print,decor,portal){
    const {box,beam}=draw,{column,bulb,fixture}=decor;
    const x=portal.plane,z=(portal.start+portal.end)/2,ext=4.9,half=5.85,base=4.16,front=x-ext;
    box(kit.walnut,front,base,z-half,x+.06,base+.29,z+half);
    const wall=x-.16,left=portal.start,right=portal.end;
    const jamb=(zz,Z,y,Y,depth,mat)=>box(mat,wall-depth,y,zz,wall-.003,Y,Z);
    for(const [u,U] of [[left-.21,left+.19],[right-.19,right+.21]]) {
      jamb(u,U,.06,3.30,.055,kit.sash);
      jamb(u+.07,U-.07,.54,2.83,.074,kit.foyerPane);
      for(const v of [1.43,2.74])jamb(u+.03,U-.03,v,v+.045,.11,kit.sash);
    }
    jamb(left-.09,right+.09,3.29,3.97,.072,kit.sash);
    for(let k=0;k<7;k++) {
      const w=(right-left-.16)/7,u=left+.08+k*w;
      jamb(u,u+w-.047,3.37,3.85,.094,kit.foyerPane);
    }
    for(const [i,zz] of [57.45,67.55].entries()){
      const at=(u,v,depth)=>[wall-depth,v,u];
      jamb(zz-1.04,zz+1.04,1.14,3.85,.087,kit.walnut);
      print(i+3,[at(zz-.91,1.27,.097),at(zz+.91,1.27,.097),at(zz+.91,3.72,.097),at(zz-.91,3.72,.097)],[-1,0,0]);
      for(const q of [zz-1.02,zz+.96])jamb(q,q+.06,1.15,3.84,.14,kit.brass);
      for(const y of [1.15,3.78])jamb(zz-1.02,zz+1.02,y,y+.06,.14,kit.brass);
      for(const sign of [-1,1]){
        const q=zz+sign*.933;
        jamb(q-.012,q+.012,1.192,3.795,.126,kit.gold);
        for(const y of [1.22,3.75]){
          const r=zz+sign*.992;
          beam(kit.gold,at(r,y,.137),at(r,y,.173),.044,.036,8);
          beam(kit.brass,at(q,y,.173),at(q-sign*.22,y,.173),.011);
        }
      }
      jamb(zz-1.09,zz+1.09,1.075,1.14,.199,kit.sash);
      beam(kit.brass,at(zz,3.84,.08),at(zz,4.0,.35),.035,.035);
      box(kit.sash,wall-.39,3.91,zz-.44,wall-.21,4.04,zz+.44);
      box(kit.lamp,wall-.36,3.895,zz-.36,wall-.23,3.91,zz+.36);
      fixture(wall-.45,3.63,zz,3.2,.75);
    }
    // A pair of recessed soffit panels follows the post grid; every lamp
    // touches a brass socket and the sign has a finished reverse face.
    for(let i=-2;i<=2;i++){
      const zz=z+i*2.1;
      box(kit.limestone,front+.45,base-.092,zz-.85,x-.40,base+.011,zz+.85);
      for(const side of [-1,1]){
        const s=zz+.858*side;
        box(kit.brass,front+.39,base-.114,s-.036,x-.34,base,s+.036);
        const xx=side>0?x-.38:front+.41;
        box(kit.brass,xx-.035,base-.114,zz-.84,xx+.035,base,zz+.84);
      }
      for(const xx of [front+1.12,x-.95]){
        draw.lathe(kit.sash,xx,base-.155,zz,[[0,.12],[.055,.165],[.073,.14]],12);
        draw.lathe(kit.lamp,xx,base-.206,zz,[[0,.085],[.053,.125]],12);
      }
    }
    box(kit.walnut,front-.048,base+.18,z-half+.02,front+.095,base+1.90,z+half-.02);
    for(const zz of [z-half,z+half])box(kit.walnut,front+.02,base+.16,zz-.022,x-.04,base+1.54,zz+.022);
    const columns=[z-half+.16,z+half-.16];
    for(const zz of columns){
      column(front+.22,0,zz,.16,base);
      beam(kit.brass,[x-.15,base+2.5,zz],[front+.20,base+.29,zz],.046,.046,6);
      const s=Math.sign(z-zz);
      // Pierced brackets follow the capital across the return.
      for(const [dx,dz] of [[1,0],[0,s]]){
        const arc=q=>[front+.22+dx*(1.16-Math.cos(q)*1.05),base-1.20+Math.sin(q)*1.087,zz+dz*(1.16-Math.cos(q)*1.05)];
        for(let j=0;j<12;j++){
          const a=j*Math.PI/24,b=(j+1)*Math.PI/24;
          beam(kit.brass,arc(a),arc(b),.034,.034,5);
          if(j%2===0){
            const [px,py,pz]=arc(b);
            beam(kit.gold,[px,py,pz],[px,base,pz],.012);
          }
        }
      }
    }
    for(const rear of [true,false]){
      const xx=rear?x-.35:front;
      box(kit.gold,xx-.06,base-.07,z-half,xx+.03,base+.08,z+half);
      for(let i=0;i<27;i++)bulb(xx-.078,base-.10,z-half+.2+i*(half*2-.4)/26,.061);
    }
    for(const zz of [z-half,z+half]){
      box(kit.gold,front,base-.07,zz-.055,x,base+.1,zz+.055);
      for(let xx=front+.35;xx<x;xx+=.44)bulb(xx,base-.10,zz,.06);
    }
    const lip=front-.09;
    print(1,[[lip,base+.12,z-half],[lip,base+.12,z+half],[lip,base+1.93,z+half],[lip,base+1.93,z-half]],[-1,0,0]);
    for(const zz of [z-half,z+half]){
      const sign=zz<z?-1:1;
      const left=sign>0?front:x,right=sign>0?x:front,signFace=zz+sign*.031;
      print(1,[[left,base+.14,signFace],[right,base+.14,signFace],[right,base+1.56,signFace],[left,base+1.56,signFace]],[0,0,sign]);
    }
    for(let i=-2;i<=2;i++){
      box(kit.brass,front+.22,base-.051,z+i*2.16-.022,x-.21,base-.020,z+i*2.16+.022);
      fixture(front+1,3.5,z+i*2.15,5,.70);
    }
    // A scallop rises out of a stepped coping. Deep returns and a second
    // set of ribs finish the crest when seen from the pavement below.
    const crest=(u,h,d)=>[lip-d,base+1.91+h,z+u];
    for(const [w,h,d] of [[half,0,.085],[3,.084,.10],[2.33,.16,.13]])
      box(kit.brass,...crest(-w,h,d),...crest(w,h+.098,-.15));
    const arc=(j,r,d)=>crest(Math.cos(j*Math.PI/20)*r,.24+Math.sin(j*Math.PI/20)*r*.76,d);
    for(let j=0;j<20;j++){
      draw.face(kit.sash,[crest(0,.24,.025),arc(j,1.85,.025),arc(j+1,1.85,.025)],[-1,0,0]);
      draw.face(kit.walnut,[crest(0,.24,-.18),arc(j,1.85,-.18),arc(j+1,1.85,-.18)],[1,0,0]);
      const hint=[0,Math.sin((j+.5)*Math.PI/20),Math.cos((j+.5)*Math.PI/20)];
      draw.face(kit.brass,[arc(j,1.85,.025),arc(j,1.85,-.18),arc(j+1,1.85,-.18),arc(j+1,1.85,.025)],hint);
      for(const r of [1.27,1.84])beam(kit.gold,arc(j,r,.056),arc(j+1,r,.056),.04);
      beam(kit.brass,arc(j,.32,.062),arc(j,1.82,.062),.021);
      const b=crest(Math.cos((j+.5)*Math.PI/20)*1.55,.18+Math.sin((j+.5)*Math.PI/20)*1.18,.076);
      bulb(...b,.058);
    }
    beam(kit.gold,crest(0,.37,.018),crest(0,.37,.17),.34,.34,20);
    beam(kit.lamp,crest(0,.37,.169),crest(0,.37,.181),.248,.248,20);
    for(const sign of [-1,1]){
      const zz=z+sign*half;
      box(kit.brass,front-.11,base+1.55,zz-.082,x-.15,base+1.64,zz+.082);
      box(kit.gold,front-.14,base+.08,zz-.055,front+.04,base+1.998,zz+.055);
      for(let k=0;k<7;k++){
        const xx=front+.28+k*.67;
        if(sign>0)box(kit.sash,xx,base+.45,z-half,xx+.065,base+.55,z+half);
        bulb(xx,base+1.63,zz,.067);
      }
    }
    // Fill the solid wall above the foyer doors with a three-light window.
    jamb(left,right,5.32,9.06,.12,kit.sash);
    for(let j=0;j<3;j++){
      const q=left+.12+j*1.78;
      kit.streetChart(draw,1,[[wall-.13,5.47,q],[wall-.13,5.47,q+1.70],
        [wall-.13,8.91,q+1.70],[wall-.13,8.91,q]],[-1,0,0]);
      jamb(q+.818,q+.88,5.47,8.92,.175,kit.brass);
    }
    for(const h of [5.16,8.92,9.28,9.63])jamb(left,right,h,h+.14,.23,kit.sandstone);
    jamb(left,right,7.82,7.91,.176,kit.sash);
  }

function marqueeVan(body,kit,p){
    const [x,y,z]=p.position,[w,h,d]=p.size,along=w>d,L=Math.max(w,d),W=Math.min(w,d);
    const at=(s,v,u)=>along?[x+L*s,y+h*v,z+W*u]:[x+W*u,y+h*v,z+L*s];
    const cub=(m,s,v,u,S,V,U)=>body.box(m,...at(s,v,u),...at(S,V,U));
    marqueeVehicleShadow(body,kit,p);
    cub(kit.iron,-.48,.173,-.368,.433,.36,.368);
    cub(kit.van,-.49,.23,-.47,.43,.64,.47);cub(kit.van,-.49,.63,-.47,.10,.97,.47);
    const sideNormal=sgn=>along?[0,0,sgn]:[sgn,0,0];
    for(const side of [-1,1]){
      const flank=(s,v,t=.475)=>at(s,v,side*t);
      const panel=(m,a,b,lo,hi,t,shade=1)=>body.face(m,[flank(a,lo,t),flank(b,lo,t),flank(b,hi,t),flank(a,hi,t)],sideNormal(side),shade);
      const cab=[flank(.10,.64,.47),flank(.43,.64,.47),flank(.27,.92,.437),flank(.10,.945,.455)];
      body.face(kit.windshield,cab,sideNormal(side));
      for(let i=0;i<4;i++)body.beam(kit.frame,cab[i],cab[(i+1)%4],.024);
      body.face(kit.van,[cab[3],cab[2],flank(.27,.94,.439),flank(.10,.97,.47)],sideNormal(side));
      body.beam(kit.frame,flank(.27,.64,.47),flank(.215,.926,.44),.017);
      body.beam(kit.iron,flank(.34,.62,.47),flank(.315,.70,.49),.022);
      cub(kit.frame,.296,.68,side>0?.472:-.50,.331,.743,side>0?.50:-.472);
      // Recessed door skins, matching fleet markings and a step below the cab.
      for(const [a,b] of [[-.464,-.202],[-.184,.052]]){
        panel(kit.van,a,b,.656,.91,.472,.72);
        for(const v of [.659,.91])body.beam(kit.chassis,flank(a,v),flank(b,v),.014);
      }
      const forward=(along?1:-1)*side,center=-.193;
      const sign=(u,v)=>flank(center+u*forward,v,.485);
      kit.streetChart(body,2,[sign(-.126,.55),sign(.126,.55),sign(.126,.927),sign(-.126,.927)],sideNormal(side));
      for(const q of [.07,-.404])body.beam(kit.frame,flank(q,.33),flank(q,.95),.009);
      panel(kit.enamel,-.49,.43,.455,.494,.473);
      panel(kit.brass,-.49,.43,.50,.512,.473);
      cub(kit.iron,-.22,.194,side>0?.394:-.49,.202,.263,side>0?.49:-.394);
      for(const s of [-.32,.30]){
        const r=h*.167,cy=r*Math.cos(Math.PI/16);
        const wheelAt=(u,v,shift)=>at(s+shift/L,v/h,side*.445+u/W);
        marqueeWheel(body,kit,wheelAt,0,cy,0,r,side);
        for(let j=0;j<14;j++){
          const f=(k,dr)=>wheelAt(side*.077,cy+(r+dr)*Math.sin(k*Math.PI/14),(r+dr)*Math.cos(k*Math.PI/14));
          body.face(kit.frame,[f(j,.015),f(j,.081),f(j+1,.081),f(j+1,.015)],sideNormal(side));
        }
      }
      body.beam(kit.frame,at(-.455,.53,side*.476),at(.425,.53,side*.476),.021,.025);
      body.beam(kit.frame,at(.083,.63,side*.476),at(.083,.95,side*.442),.018,.024);
      body.beam(kit.brass,at(.13,.56,side*.481),at(.17,.56,side*.481),.019,.019);
      body.beam(kit.frame,flank(-.48,.968,.47),flank(.10,.968,.47),.024);
      body.beam(kit.chassis,flank(-.47,.977,.38),flank(.091,.977,.38),.028);
    }
    body.face(kit.windshield,[at(.43,.64,-.47),at(.43,.64,.47),at(.27,.92,.437),at(.27,.92,-.437)],along?[1,1,0]:[0,1,1]);
    body.beam(kit.frame,at(.27,.92,-.437),at(.27,.92,.437),.045);
    body.face(kit.van,[at(.10,.97,-.47),at(.10,.97,.47),at(.27,.94,.439),at(.27,.94,-.439)],[0,1,0]);
    const nose=along?[1,0,0]:[0,0,1],rear=nose.map(n=>-n);
    const rearAt=(u,v,depth=0)=>at(-.491-depth/L,v,u);
    for(const side of [-1,1]){
      const lo=side<0?-.428:.025,hi=side<0?-.025:.428;
      const door=[rearAt(lo,.355,.004),rearAt(hi,.355,.004),rearAt(hi,.904,.004),rearAt(lo,.904,.004)];
      body.face(kit.van,door,rear,.87);
      for(let i=0;i<4;i++)body.beam(kit.frame,door[i],door[(i+1)%4],.012,.012);
      body.face(kit.windshield,[rearAt(lo+.035,.68,.022),rearAt(hi-.035,.68,.022),rearAt(hi-.035,.855,.022),rearAt(lo+.035,.855,.022)],rear);
      for(const v of [.45,.80])body.beam(kit.chassis,rearAt(side*.38,v,.024),rearAt(side*.445,v,.024),.028,.029);
      body.beam(kit.iron,rearAt(side*.075,.48,.031),rearAt(side*.075,.57,.031),.024,.025);
      body.face(kit.red,[rearAt(side*.40,.35,.026),rearAt(side*.455,.35,.026),rearAt(side*.455,.43,.026),rearAt(side*.40,.43,.026)],rear);
      cub(kit.frame,-.48,.28,side<0?-.47:.37,-.19,.31,side<0?-.37:.47);
    }
    cub(kit.rubber,-.496,.23,-.46,-.481,.296,.46);
    cub(kit.ink,.43,.38,-.246,.437,.546,.246);
    for(let i=0;i<5;i++)cub(kit.chassis,.437,.391+i*.031,-.23,.44,.40+i*.031,.23);
    cub(kit.frame,.42,.29,-.44,.49,.37,.44);
    for(const s of [-1,1]){
      cub(kit.frame,.43,.425,s<0?-.45:.25,.46,.535,s<0?-.25:.45);
      cub(kit.lamp,.458,.44,s<0?-.43:.26,.466,.52,s<0?-.26:.43);
      body.beam(kit.iron,at(.428,.655,s*.38),at(.384,.728,s*.061),.012);
    }
  }

// The lantern and the foyer pavilions rest on the flat tops of the existing
// hipped roofs. Keep all three with the roof batch for cutaway inspection.
function marqueeLanterns(draw,kit,layout){
  function dome(id,x,z,r,h,n){
    const roof=layout.boxes.find(b=>b.id===id);
    const y=roof.max[1]+(id==='house-roof'?.98:.78);
    const point=(i,s,v)=>[x+r*s*Math.cos(i*2*Math.PI/n),y+v*h,z+r*s*Math.sin(i*2*Math.PI/n)];
    draw.lathe(kit.sash,x,y,z,[[0,r],[h*.07,r],[h*.1,r*.91]],n);
    draw.lathe(kit.foyerPane,x,y+.1*h,z,[[0,r*.89],[h*.25,r*.89]],n);
    draw.lathe(kit.brass,x,y+.35*h,z,[[0,r*.94],[h*.05,r*.94]],n);
    const profile=[[.4,.94],[.51,.862],[.72,.73],[.88,.494],[1,.158]];
    draw.lathe(kit.roof,x,y,z,profile.map(([a,s])=>[a*h,s*r]),n);
    for(let j=0;j<n;j++){
      draw.beam(kit.sash,point(j,.89,.09),point(j,.89,.36),.115,.113);
      for(let k=1;k<profile.length;k++){
        const [v,s]=profile[k-1],[V,S]=profile[k];
        draw.beam(j%3?kit.frame:kit.brass,point(j,s,v),point(j,S,V),.058,.058);
      }
    }
    draw.lathe(kit.brass,x,y+h,z,[[0,r*.17],[.18,r*.17],[.47,r*.071],[.72,.066],[1.5,.027]],12);
    draw.lathe(kit.gold,x,y+h+.70,z,[[0,.07],[.144,.17],[.28,.074]],8);
  }
  dome('house-roof',51.6,47.5,10.4,5.87,30);
  for(const z of [32,62.25])dome('foyer-roof',26.5,z,4.88,3.55,18);
}

function marqueeStreet(ground,city,kit,decor,layout,roof=city){
  marqueeLanterns(roof,kit,layout);
  // The exterior streets meet the inset driveways at the curb. Neighbouring
  // buildings stand outside the playable bounds and share three window batches.
  // Four street slabs surround the opera pit. Its orchestra floor lies below
  // street level, so a single uncut road plane would conceal it in play.
  for(const [x,z,X,Z] of [[-80,-69,57,162],[68,-69,188,162],[57,-69,68,35],[57,61,68,162]])
    ground.box(kit.asphalt,x,-1.08,z,X,-.34,Z);
  // A single passenger crossing lines up with the foyer and the street gate.
  // The portico paving is flush with the circulation route and the kerb drain.
  ground.box(kit.concrete,11.52,.001,51.24,16.83,.012,75.82);
  for(const x of [11.57,16.34])ground.box(kit.sandstone,x,.012,51.24,x+.125,.019,75.82);
  for(const x of [11.80,16.21])ground.box(kit.sash,x,.012,51.24,x+.04,.019,75.82);
  for(let z=51.25;z<75.82;z+=1.02)
    ground.box(kit.limestone,11.16,.001,z,11.31,.014,Math.min(z+.99,75.82));
  for(const z of [51.32,55.12,58.91,65.56,69.35,73.15,75.70])
    ground.box(kit.sandstone,11.54,.013,z,16.81,.017,z+.053);
  for(let zz=51.8;zz<75.4;zz+=2.4) {
    ground.box(kit.iron,11.32,.006,zz,11.51,.011,zz+.68);
    for(let i=0;i<6;i++)ground.box(kit.frame,11.32,.012,zz+.05+i*.11,11.51,.015,zz+.08+i*.11);
  }
  const crossing=layout.frontCrosswalk;
  for(let x=crossing.minX;x<crossing.maxX;x+=1.29)
    ground.box(kit.chalk,x,.009,crossing.minZ,x+.47,.013,crossing.maxZ,{shade:.68});
  for(const [x,z,X,Z] of [[-4,0,2,96],[-18,0,-14,96],[2,-5,115,4],[114,4,118,96],[2,92,114,99]]) {
    ground.box(kit.concrete,x,-.36,z,X,-.23,Z);
  }
  for(let z=1;z<95;z+=4.8)for(const xx of [-9.2,121.5])
    ground.box(kit.chalk,xx,-.337,z,xx+.09,-.333,z+2.35,{shade:.65});
  for(let x=-13.7;x< -4.3;x+=1.29)
    ground.box(kit.chalk,x,-.336,crossing.minZ,x+.47,-.332,crossing.maxZ,{shade:.68});
  // Painted parking bays leave the loading ramp and its turning apron clear.
  for(const van of layout.props.filter(prop=>prop.kind==='van')) {
    const [cx,,cz]=van.position,[w,,d]=van.size,along=w>d;
    const halfWidth=Math.min(w,d)*.5+.49,halfLength=Math.max(w,d)*.5+.60;
    const at=(u,s,h)=>along?[cx+s,h,cz+u]:[cx+u,h,cz+s];
    for(const u of [-halfWidth,halfWidth])
      ground.box(kit.chalk,...at(u-.04,-halfLength,.008),...at(u+.04,halfLength,.012),{shade:.64});
    ground.box(kit.chalk,...at(-halfWidth,-halfLength,.008),...at(halfWidth,-halfLength+.08,.012),{shade:.64});
  }
  for(const z of [26.8,33.38]){
    ground.box(kit.cableAmber,100.22,.006,z,104.92,.014,z+.095);
    for(let i=0;i<9;i++){
      const x=100.24+i*.50,d=z<30?-.48:.48;
      ground.face(kit.cableAmber,[[x,.012,z+.048],[x+.17,.012,z+.048],[x+.57,.012,z+d],[x+.4,.012,z+d]],[0,1,0]);
    }
  }
  for(let i=0;i<3;i++){
    const x=105.16+i*.625;
    ground.box(kit.iron,x,.006,27.64,x+.34,.009,32.56);
    for(let j=0;j<32;j++)ground.box(kit.chassis,x,.01,27.66+j*.152,x+.34,.013,27.705+j*.152,{shade:.47});
  }
  function building(x,z,w,d,h,axis,sign,index){
    const draw=(axis==='z'&&sign<0)||(axis==='x'&&sign>0)?ground:city;
    const p=axis==='z'?(sign>0?x+w:x):(sign>0?z+d:z),start=axis==='z'?z:x,end=axis==='z'?z+d:x+w;
    const cub=(m,a,b,y,H,dist,thick)=>{
      if(axis==='z')draw.box(m,p+sign*dist-thick*.5,y,a,p+sign*dist+thick*.5,H,b);
      else draw.box(m,a,y,p+sign*dist-thick*.5,b,H,p+sign*dist+thick*.5);
    };
    draw.box(kit.district,x,-.32,z,x+w,h,z+d,{shade:.67+(index%4)*.085});
    for(const [v,depth] of [[.45,.14],[4.32,.22],[h-.68,.14],[h-.25,.35],[h+.04,.29]])
      draw.box(kit.concrete,x-depth,v,z-depth,x+w+depth,v+.14,z+d+depth,{shade:.83});
    const cols=Math.max(2,Math.round((end-start)/3.0)),floors=Math.floor((h-1.2)/3.1);
    for(let row=0;row<floors;row++){
      const low=1.10+row*3.13;
      for(let i=0;i<cols;i++){
        const mid=start+(i+.5)*(end-start)/cols,half=(end-start)/cols*.29;
        cub((i*7+row*3+index)%11<3?kit.windowLit:kit.window,mid-half,mid+half,low,low+1.79,.035,.031);
        cub(kit.district,mid-.031,mid+.031,low,low+1.79,.061,.046);
        cub(kit.district,mid-half,mid+half,low+1.08,low+1.15,.062,.048);
        cub(kit.concrete,mid-half-.11,mid+half+.11,low-.10,low,.099,.20);
        if(row===0||row===floors-1)cub(kit.concrete,mid-half-.15,mid+half+.15,low+1.82,low+1.98,.065,.13);
      }
    }
    // Stone returns give the street corner a second elevation. The street
    // doors and a few shop awnings break up the former identical ground floors.
    const other=axis==='z'?'x':'z',side=sign>0?-1:1;
    const facePlane=other==='x'?(side>0?z+d:z):(side>0?x+w:x);
    const edge=other==='x'?x:z,extent=other==='x'?w:d;
    const returned=(m,a,b,lo,hi,offset,dep)=>{
      const fp=facePlane+side*offset;
      if(other==='x')draw.box(m,a,lo,fp-dep/2,b,hi,fp+dep/2);
      else draw.box(m,fp-dep/2,lo,a,fp+dep/2,hi,b);
    };
    const nr=Math.max(2,Math.round(extent/3.2));
    for(let row=0;row<floors;row++)for(let i=0;i<nr;i++) {
      const mid=edge+extent*(i+.5)/nr,lo=1.14+3.13*row;
      returned((row+i+index)%6===1?kit.windowLit:kit.window,mid-.66,mid+.66,lo,lo+1.70,.034,.04);
      returned(kit.frame,mid-.027,mid+.027,lo,lo+1.70,.065,.04);
      returned(kit.concrete,mid-.75,mid+.75,lo-.085,lo,.065,.15);
    }
    const entry=start+(end-start)*.5;
    cub(kit.sash,entry-.82,entry+.82,-.22,2.62,.12,.14);
    cub(kit.window,entry-.64,entry+.64,.49,2.39,.22,.04);
    cub(kit.frame,entry-.025,entry+.025,-.18,2.47,.248,.035);
    if(index%3===0) {
      cub(kit.sash,entry-1.80,entry+1.80,2.79,2.91,.46,.94);
      cub(kit.walnut,entry-1.80,entry+1.80,2.66,2.82,.91,.06);
    }
    // Slate mansards alternate with a lower service roof and capped flues.
    const rise=index%4===1?.72:2.23+(index%3)*.58;
    const rim=(i,t)=>[x+(i===0||i===3?1.45*t:w-1.45*t),h+.16+t*rise,z+(i<2?1.45*t:d-1.45*t)];
    for(let i=0;i<4;i++){
      const next=(i+1)%4;
      draw.face(kit.roof,[rim(i,0),rim(next,0),rim(next,1),rim(i,1)],[0,1,0],.82+index%5*.06);
    }
    draw.face(kit.frame,[0,1,2,3].map(i=>rim(i,1)),[0,1,0]);
    if(rise>2){
      for(let i=0;i<cols;i+=2){
        const q=start+(i+.50)*(end-start)/cols;
        cub(kit.frame,q-.77,q+.77,h+.15,h+1.87,-.61,1.28);
        cub((i+index)%5===0?kit.windowLit:kit.window,q-.51,q+.51,h+.39,h+1.62,.05,.06);
        cub(kit.concrete,q-.86,q+.86,h+1.83,h+1.99,-.63,1.6);
      }
    }
    if(index%3!==1){
      const xx=x+w*.70,zz=z+d*.64;
      draw.box(kit.dockBrick,xx,h+rise,zz,xx+1.41,h+rise+1.72,zz+.83);
      draw.box(kit.frame,xx-.09,h+rise+1.61,zz-.09,xx+1.50,h+rise+1.83,zz+.92);
      for(const dx of [.27,.74,1.21])draw.box(kit.dockBrick,xx+dx-.13,h+rise+1.82,zz+.28,xx+dx+.13,h+rise+2.42,zz+.56);
    }
    draw.box(kit.frame,x+w*.29,h+rise,z+d*.24,x+w*.52,h+rise+.72,z+d*.54);
  }
  let index=0;
  for(const z of [-19,0,21,45,66,90]){
    building(-29,z,10+(index%3)*1.7,18+(index%3),11.8+(index%4)*2.97,'z',1,index++);
    building(127,z,13+(index%3)*1.8,17+(index%2)*2,13.7+(index%3)*2.97,'z',-1,index++);
  }
  for(const x of [0,23,48,73,98]){
    building(x,-22,19+(index%3),13,14.5+(index%4)*2.61,'x',1,index++);
    building(x,106,19+(index%2),12,12.8+(index%3)*3.1,'x',-1,index++);
  }
  for(const [x,z] of [[3.5,54],[3.5,78],[111.7,12],[112.6,40]]){
    ground.lathe(kit.frame,x,0,z,[[0,.21],[.12,.23],[.20,.16],[.61,.12],[.65,.087],[3.32,.066],[3.4,.13]],9);
    ground.lathe(kit.brass,x,3.40,z,[[0,.13],[.10,.21]],7);
    ground.lathe(kit.lamp,x,3.50,z,[[0,.15],[.38,.20]],6);
    ground.lathe(kit.ink,x,3.87,z,[[0,.245],[.08,.23],[.20,.082],[.27,.035]],7);
    decor.fixture(x,3.7,z,7.5,.83);
  }
}

function marqueeStreetMaterials(G,kit) {
  const T=G.THREE;
  const solid=(name,color,roughness,metalness=0)=>new T.MeshStandardMaterial({
    name:'marquee-'+name,color,roughness,metalness,vertexColors:true
  });
  kit.streetChart=marqueeStreetCharts(T);
  kit.sandstone=kit.limestone.clone();
  kit.sandstone.name='marquee-carved-limestone';
  kit.sandstone.color.setHex(0xd5c3a5).multiplyScalar(1.25);
  kit.limestone.color.setHex(0xb5a28c).multiplyScalar(1.25);
  kit.sash=solid('bronze-sash',0x554835,.56,.36);
  kit.foyerPane=solid('lamplit-foyer-glass',0x876341,.50,.06);
  kit.foyerPane.emissive.setHex(0x99622e);kit.foyerPane.emissiveIntensity=.22;
  kit.shadedPane=solid('street-reflected-glass',0x555c60,.46,.16);
  kit.shadedPane.emissive.setHex(0x705744);kit.shadedPane.emissiveIntensity=.12;
  kit.shadeCloth=solid('linen-window-shade',0xb29068,.93);
  kit.dockBrick=matchMaterial(G,'brick',false);
  kit.iron=solid('wrought-iron',0x323635,.66,.30);
  kit.wheelBright=solid('nickel-wheel',0x98958b,.48,.50);
  kit.contact=new T.MeshBasicMaterial({name:'marquee-tyre-contact',color:0x0b1016,
    transparent:true,opacity:.30,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
}

// The playable courtyards end at real gates. Their solid plinth shares the
// existing impact surface and kickplate; the street beyond stays visible.
function marqueeStreetFence(draw,kit,b) {
  const front=/^front-drive-(north|south|west|return)-/.test(b.id);
  const dock=/^dock-drive-(north|east|south)-/.test(b.id);
  if(!front&&!dock)return false;
  const [x,,z]=b.min,[X,Y,Z]=b.max,along=X-x>Z-z;
  const plane=along?(z+Z)/2:(x+X)/2,start=along?x:z,end=along?X:Z;
  const point=(u,h,offset=0)=>along?[u,h,plane+offset]:[plane+offset,h,u];
  const box=(m,u,U,h,H,depth)=>draw.box(m,...point(u,h,-depth/2),...point(U,H,depth/2));
  const frontGate=front&&!along&&x<3,dockGate=dock&&!along&&x>112;
  const gateStart=frontGate?59.9:27.2,gateEnd=frontGate?64.6:33.8;
  const spans=frontGate||dockGate?[[start,gateStart,false],[gateStart,gateEnd,true],[gateEnd,end,false]]:[[start,end,false]];
  for(const [a,c,gate] of spans) {
    const bays=gate?2:Math.max(1,Math.round((c-a)/(dock?4.8:3.9)));
    const w=(c-a)/bays,top=dock?Y-.48:Y-.24,base=gate?.36:dock?.91:.60;
    box(gate?kit.iron:dock?kit.dockBrick:kit.limestone,a,c,0,base,.302);
    if(!gate)box(dock?kit.concrete:kit.sandstone,a,c,base-.04,base+.071,.39);
    for(let bay=0;bay<bays;bay++) {
      const s=a+bay*w,t=s+w;
      if(!gate||bay===0) {
        box(dock?kit.dockBrick:kit.limestone,s-.125,s+.125,base,Y-.12,.37);
        box(dock?kit.concrete:kit.sandstone,s-.18,s+.18,Y-.13,Y,.46);
      }
      for(const h of [base+.13,top-.25,top-.08])box(kit.iron,s,t,h,h+.045,.066);
      const bars=Math.max(3,Math.round(w/(dock?.31:.25)));
      for(let i=0;i<bars;i++) {
        const mid=s+(i+.5)*w/bars, rise=gate?.16*Math.sin(Math.PI*(i+.5)/bars):0;
        box(kit.iron,mid-.015,mid+.015,base+.06,top+rise,.033);
        if(!dock && i%2===0){
          const [px,py,pz]=point(mid,top+rise);
          draw.lathe(kit.sash,px,py,pz,[[0,.025],[.035,.043],[.113,.004]],4);
        }
      }
      if(gate) {
        draw.beam(kit.iron,point(s,base+.13),point(t,top-.09),.031,.022);
        box(kit.iron,t-.029,t+.029,base+.03,top+.04,.08);
      }
    }
  }
  return true;
}

// One stone bay corresponds to one storey. Keep the area beneath the
// entrance canopy clear for the two framed playbills.
function marqueeStreetWall(draw,kit,b,f,side,low,high) {
  const facade=b.id.startsWith('foyer-facade-')&&side===-1;
  const service=(b.id.startsWith('loading-facade-')&&side===1) || b.id.startsWith('dock-drive-west-') ||
    (b.id.startsWith('north-service-east-')&&side===1);
  if(!facade&&!service)return false;
  const {p,start,end,normal,strip}=f;
  const course=(m,a,c,h,H,d=.04,depth=.044)=>strip(draw,m,a,c,h,H-h,d,depth);
  const span=end-start;
  if(service){
    course(kit.dockBrick,start,end,low+.35,high,.025,.06);
    course(kit.concrete,start,end,high-.20,high,.11,.23);
    if(side>0){
      // Projecting brick pilasters carry the external conduit and lintels.
      const bays=Math.ceil(span/5.48);
      // Both storeys share a pier line. Return the third pier before the
      // loading-court air grille instead of running it through the louvres.
      const pier=i=>start===10&&i===2?17.88:start+i*span/bays+.24;
      for(let i=0;i<bays;i++){
        const u=pier(i);
        course(kit.dockBrick,u-.18,u+.18,low+.35,high-.16,.087,.17);
        for(const y of [low+.35,high-.49])course(kit.concrete,u-.215,u+.215,y,y+.22,.105,.20);
      }
      if(high>7){
        const yy=low>0?low+.87:6.02;
        for(const v of [yy,yy+.23]){
          draw.beam(kit.frame,p(start,v,.24),p(end,v,.24),.064,.064,8);
          for(let i=0;i<bays;i++){
            const u=pier(i);
            draw.beam(kit.chassis,p(u-.05,v,.24),p(u+.05,v,.24),.087,.087,8);
          }
        }
      }
      if(start>=32.8){
        for(const u of [36.5,41]){
          draw.beam(kit.iron,p(u,.26,.145),p(u,6.29,.145),.078,.078,8);
          for(const h of [.59,2.02,3.47,5.63])draw.beam(kit.chassis,p(u,h,.145),p(u,h+.06,.145),.092,.092,8);
        }
        for(const h of [1.72,2.11,2.50]){
          course(kit.enamel,37.2,38.29,h,h+.33,.106,.137);
          course(kit.brass,37.31,37.46,h+.12,h+.19,.175,.036);
          course(kit.chassis,37.86,38.14,h+.12,h+.183,.176,.026);
        }
        for(const u of [37.38,37.60,37.82])draw.beam(kit.frame,p(u,2.81,.115),p(u,6.08,.115),.028,.028,6);
      }
    }
    if(b.id.startsWith('dock-drive-west-')&&side===1) {
      const u=19.5;
      course(kit.iron,u-1.04,u+1.04,.94,2.61,.092,.13);
      for(let i=0;i<11;i++)course(kit.frame,u-.94,u+.94,1.05+i*.133,1.105+i*.133,.169,.10);
      for(const q of [u-1.15,u+1.15])course(kit.concrete,q-.07,q+.07,.80,2.73,.12,.18);
      course(kit.concrete,u-1.23,u+1.23,.80,.94,.16,.26);
      const downpipe=22.6;
      draw.beam(kit.frame,p(downpipe,.37,.22),p(downpipe,high-.21,.22),.084,.084,10);
      for(const h of [.83,2.79])draw.beam(kit.iron,p(downpipe,h,.075),p(downpipe,h,.22),.064,.064);
    }
    if(high-low>6||low>=4){
      const n=Math.max(1,Math.floor(span/4.8)),w=span/n;
      for(let i=0;i<n;i++){
        const u=start+(i+.5)*w,h=high-2.54;
        if(w<2.5)continue;
        if(i%3===2){
          course(kit.iron,u-.83,u+.83,h,h+1.02,.076,.055);
          for(let k=0;k<9;k++)course(kit.frame,u-.78,u+.78,h+.05+k*.111,h+.103+k*.111,.121,.066);
          course(kit.concrete,u-.94,u+.94,h-.13,h-.008,.14,.19);
        }else{
          const half=Math.min(1.5,w*.34);
          course(kit.iron,u-half,u+half,h,h+1.49,.091,.08);
          course((i+Math.round(start))%3?kit.windowLit:kit.window,u-half+.08,u+half-.08,h+.075,h+1.42,.138,.019);
          for(let j=1;j<6;j++){
            const q=u-half+half*j/3;
            course(kit.iron,q-.024,q+.024,h,h+1.49,.15,.054);
          }
          for(const y of [h+.49,h+.98])course(kit.iron,u-half,u+half,y,y+.048,.155,.065);
          for(const y of [h-.12,h+1.49])course(kit.concrete,u-half-.095,u+half+.095,y,y+.12,.13,.228);
        }
      }
    }
    return true;
  }
  course(kit.limestone,start,end,low+.35,high,.021,.056);
  // Rock-faced lower courses terminate at the pilasters. Only the narrow
  // recesses remain visible through the window frames and playbill cabinets.
  for(let k=0;k<10;k++){
    const h=.36+k*.42;
    for(let a=start-(k%2)*.81;a<end;a+=1.62){
      const l=Math.max(a,start),r=Math.min(end,a+1.60);
      if(r-l>.025)draw.face(kit.limestone,[p(l,h,.053),p(r,h,.053),p(r,h+.398,.053),p(l,h+.398,.053)],
        normal,1.08+.08*Math.sin(k*81+a*15));
    }
  }
  const sills=[1.03,4.56,5.13,9.28,9.63];
  for(const h of sills)course(kit.sandstone,start,end,h,h+(h===4.56?.27:.14),.105,.27);
  course(kit.sash,start,end,4.83,4.884,.094,.19);
  course(kit.limestone,start,end,9.84,9.99,.157,.32);
  const n=Math.max(1,Math.round(span/3.72)),w=span/n;
  for(let i=0;i<n;i++){
    const a=start+i*w,c=a+w,u=(a+c)*.5,half=Math.min(1.12,w*.31);
    course(kit.sandstone,a+.04,a+.29,.52,9.56,.108,.22);
    for(let j=0;j<8;j++)course(kit.sandstone,a+w*(j+.14)/8,a+w*(j+.74)/8,9.43,9.616,.138,.268);
    for(const du of [.09,.165,.24])course(kit.limestone,a+du-.017,a+du+.017,5.58,8.79,.22,.016);
    const capital=a+.165;
    for(const side of [-1,1]){
      draw.beam(kit.sandstone,p(capital+side*.14,8.975,.17),p(capital+side*.14,8.975,.34),.11,.11,8);
      draw.beam(kit.sash,p(capital+side*.14,8.975,.34),p(capital+side*.14,8.975,.35),.056,.056,8);
    }
    for(const h of [.6,1.0,4.34,5.30,8.85,9.10])course(kit.sandstone,a-.03,a+.36,h,h+.12,.161,.29);
    if(u>49&&u<75&&i%2===0&&Math.abs(capital-62.25)>6.6){
      // Brocade pennants are gathered round rods high above the footway.
      const x=capital;
      for(const h of [5.34,8.68]){
        draw.beam(kit.brass,p(x,h,.16),p(x,h,.57),.047);
        draw.beam(kit.gold,p(x-.60,h,.565),p(x+.60,h,.565),.038,.038,6);
      }
      kit.streetChart(draw,3,[p(x-.50,5.34,.582),p(x+.50,5.34,.582),p(x+.50,8.68,.582),p(x-.50,8.68,.582)],normal);
      draw.face(kit.velvetDark,[p(x-.50,5.34,.555),p(x+.50,5.34,.555),p(x+.50,8.68,.555),p(x-.50,8.68,.555)],
        normal.map(e=>-e));
    }
    for(const floor of [0,1]) {
      const y=floor===0?1.20:5.53,spring=floor===0?3.41:7.63,rise=floor===0?.69:.91;
      if(!floor && (Math.abs(u-57.45)<1.6||Math.abs(u-67.55)<1.6))continue;
      course(kit.sash,u-half-.07,u+half+.07,y-.08,spring,.073,.09);
      const occupied=(Math.round(u/3.7)+floor)%4!==1;
      const pane=occupied?kit.foyerPane:kit.shadedPane;
      kit.streetChart(draw,Number(occupied),[p(u-half,y,.14),p(u+half,y,.14),p(u+half,spring,.14),p(u-half,spring,.14)],normal,.71+.20*(i%3));
      if(occupied) {
        // Rolled linen shades sit inside the sash, at varied occupied-room heights.
        const hem=spring-.21-((i+floor)%3)*.19;
        course(kit.shadeCloth,u-half+.045,u+half-.045,hem,spring-.035,.147,.012);
        course(kit.sash,u-half+.045,u+half-.045,hem,hem+.027,.155,.009);
      }
      const top=(t,r,v,d)=>p(u+(half+r)*Math.cos(t),spring+(rise+v)*Math.sin(t),d);
      for(let j=0;j<12;j++){
        const from=j*Math.PI/12,to=(j+1)*Math.PI/12;
        draw.face(pane,[p(u,spring,.144),top(from,0,0,.144),top(to,0,0,.144)],normal,.93+.03*(i%3));
        const l=from+.006,r=to-.006,d=.24+.013*(j%2);
        draw.face(kit.sandstone,[top(l,0,0,d),top(r,0,0,d),top(r,.185,.18,d),top(l,.185,.18,d)],normal,.86+.07*(j%3));
        for(const rim of [0,.185]){
          const s=rim?1:-1;
          draw.face(kit.limestone,[top(l,rim,rim,d),top(r,rim,rim,d),top(r,rim,rim,.04),top(l,rim,rim,.04)],
            [0,s*Math.sin((l+r)/2),s*Math.cos((l+r)/2)],.85);
        }
        const inner=t=>p(u+half*.43*Math.cos(t),spring+rise*.43*Math.sin(t),.17);
        draw.beam(kit.brass,inner(from),inner(to),.015,.015);
        if(j>0&&j%2===0)draw.beam(kit.sash,p(u,spring,.169),top(from,0,0,.169),.019,.017);
      }
      for(const dz of [-half,0,half]) course(kit.sash,u+dz-.032,u+dz+.032,y,spring,.166,.042);
      for(const t of [spring-.70,spring])course(kit.sash,u-half,u+half,t-.036,t+.036,.166,.045);
      for(const dz of [-half,half])course(kit.sandstone,u+dz-.071,u+dz+.071,y-.08,spring,.158,.17);
      course(kit.sandstone,u-half-.15,u+half+.15,y-.14,y-.015,.15,.26);
      if(floor) {
        const keystone=p(u,spring+rise+.06,.21);
        draw.box(kit.sandstone,keystone[0]-.09,keystone[1]-.12,keystone[2]-.10,keystone[0]+.115,keystone[1]+.145,keystone[2]+.10);
        // A projecting sill and shallow wrought iron guard on the piano nobile.
        course(kit.limestone,u-half-.18,u+half+.18,y-.135,y-.045,.235,.47);
        for(const v of [y+.035,y+.59])course(kit.sash,u-half-.06,u+half+.06,v,v+.045,.407,.05);
        for(let j=0;j<=12;j++){
          const q=u+half*(j/6-1);
          course(kit.iron,q-.014,q+.014,y-.05,y+.63,.401,.031);
          if(j%2===0)draw.face(kit.brass,[p(q,y+.14,.43),p(q-.074,y+.34,.43),p(q,y+.54,.43),p(q+.074,y+.34,.43)],normal);
        }
      }
    }
  }
  return true;
}

function marqueeLoadingDoor(body,kit,print,decor,shutter) {
  const {start,end,height,plane,sill}=shutter, mid=(start+end)*.5;
  const at=(u,y,d)=>[plane+d,y,u];
  const face=(cell,a,b,y,h,d)=>print(cell,[at(b,y,d),at(a,y,d),at(a,h,d),at(b,h,d)],[1,0,0]);
  body.box(kit.dockBrick,plane+.122,height,start,plane+.205,12,end);
  // Pressed-metal weather hood and stays clear the shutter and quay sign.
  body.box(kit.frame,plane+.19,6.29,start-.45,plane+1.81,6.41,end+.45);
  body.box(kit.enamel,plane+1.81,6.25,start-.49,plane+1.87,6.42,end+.49);
  for(let i=0;i<=10;i++){
    const u=start-.36+i*(end-start+.72)/10;
    body.beam(kit.chassis,at(u,6.29,.20),at(u,6.29,1.82),.023,.052);
  }
  for(const u of [start+.18,end-.18]){
    body.beam(kit.iron,at(u,6.37,1.69),at(u,7.73,.16),.027,.027,6);
    body.box(kit.frame,plane+.19,7.54,u-.09,plane+.25,7.86,u+.09);
  }
  for(const u of [start-1.64,end+1.58]){
    body.beam(kit.frame,at(u,5.03,.15),at(u,5.03,.80),.046);
    body.beam(kit.frame,at(u,5.03,.80),at(u,4.84,.80),.045);
    body.lathe(kit.enamel,...at(u,4.64,.80),[[0,.29],[.07,.28],[.175,.10],[.25,.075]],10);
    body.lathe(kit.lamp,...at(u,4.56,.80),[[0,.118],[.082,.176]],9);
    decor.fixture(plane+1.0,4.38,u,5.7,.83);
  }
  for(const t of [start-.257,end+.257]){
    body.box(kit.ink,plane+.218,1.51,t-.103,plane+.346,4.86,t+.103);
    for(let i=0;i<8;i++){
      const y=1.52+i*.406;
      body.face(kit.cableAmber,[at(t-.103,y,.351),at(t+.103,y+.134,.351),at(t+.103,y+.344,.351),at(t-.103,y+.21,.351)],[1,0,0]);
    }
  }
  // Narrow paint stripes and steel returns follow the loading plate's slope.
  for(const q of [start+.286,end-.286]){
    const ramp=(t,d)=>at(q+d,sill*(1-t)+.012,4.6*t);
    body.face(kit.cableAmber,[ramp(.048,-.052),ramp(.048,.052),ramp(.997,.052),ramp(.997,-.052)],[0,1,0]);
    for(let j=1;j<19;j++){
      const t=j/19;
      body.beam(kit.frame,ramp(t,-.103),ramp(t,.103),.012,.01);
    }
  }
  body.box(kit.iron,plane+.16,height,start-.32,plane+.60,height+.67,end+.32);
  for(let i=0;i<8;i++) body.box(kit.metal,plane+.60,height+.07+i*.073,start-.24,plane+.65,height+.10+i*.073,end+.24);
  // Rubber bumpers, roller tracks and a service lamp bracket frame the clear opening.
  for(const zz of [start-.35,end+.35]){
    body.box(kit.iron,plane+.17,sill,zz-.088,plane+.33,height,zz+.088);
    body.box(kit.rubber,plane+.20,.66,zz-.18,plane+.43,1.46,zz+.18);
    for(const y of [.78,1.31])body.beam(kit.chassis,at(zz,y,.43),at(zz,y,.45),.035,.035,8);
    decor.wallSconce(plane+.20,height+.79,zz,'z',1);
  }
  // Two enamel faces project towards drivers approaching from either end.
  const zz=start-.80,x0=plane+.28,x1=plane+1.52;
  const square=(sgn)=>{
    const l=sgn>0?x0:x1,r=sgn>0?x1:x0,d=zz+sgn*.051;
    print(7,[[l,3.64,d],[r,3.64,d],[r,4.96,d],[l,4.96,d]],[0,0,sgn]);
  };
  body.box(kit.frame,x0-.037,3.60,zz-.048,x1+.037,5.00,zz+.048);
  for(const h of [3.70,4.87])body.beam(kit.iron,[plane+.14,h,zz],[x0,h,zz],.05,.05);
  square(-1); square(1);
  body.box(kit.chalk,plane+.20,2.2,end+.78,plane+.245,4.06,end+2.60);
  face(7,end+.84,end+2.54,2.26,4.00,.258);
  body.box(kit.frame,plane+.16,height+.82,mid-.60,plane+.51,height+.99,mid+.60);
  body.box(kit.lamp,plane+.22,height+.80,mid-.48,plane+.46,height+.82,mid+.48);
  decor.fixture(plane+1.25,4.1,mid,8.1,1.3);
}

// Place the contact patch and the lowest polygon of the tyre at the same
// height. The section is swept along the axle, using the mesher's half-step.
function marqueeWheel(draw,kit,at,u,v,s,r,side,whitewall=false) {
  const point=(offset)=>at(u+side*offset,v,s);
  draw.beam(kit.rubber,point(-.105),point(.060),r,r,16);
  if(whitewall)draw.beam(kit.wheelBright,point(.060),point(.064),r*.78,r*.78,16);
  draw.beam(kit.iron,point(.060),point(.070),r*.64,r*.64,16);
  draw.beam(kit.wheelBright,point(.070),point(.075),r*.42,r*.42,12);
  draw.beam(kit.sash,point(.075),point(.085),r*.16,r*.16,10);
  const face=(i,a,d)=>at(u+side*d,v+r*a*Math.sin(i*Math.PI/6),s+r*a*Math.cos(i*Math.PI/6));
  for(let i=0;i<12;i++){
    draw.face(kit.chassis,[face(i,.38,.072),face(i-.12,.62,.072),face(i+.12,.62,.072)],
      point(.1).map((q,k)=>q-point(0)[k]));
    if(i%2===0)draw.beam(kit.iron,face(i,.285,.075),face(i,.285,.08),.015,.014,6);
  }
}

function marqueeVehicleShadow(draw,kit,p) {
  const [x,y,z]=p.position,[w,,d]=p.size;
  for(const [scale,height] of [[.52,.004],[.42,.006]]){
    const points=[];
    for(let i=0;i<20;i++) {
      const a=i*Math.PI/10,c=Math.cos(a),s=Math.sin(a);
      points.push([x+w*scale*Math.sign(c)*Math.sqrt(Math.abs(c)),y+height,z+d*scale*Math.sign(s)*Math.sqrt(Math.abs(s))]);
    }
    draw.face(kit.contact,points,[0,1,0]);
  }
}

// A town car with separate wings, running boards and a tall passenger cabin.
// Normalized stations follow the survey hull; fittings are measured in metres.
function marqueeLimo(draw,kit,p) {
  const [x,y,z]=p.position,[w,h,d]=p.size;
  const at=(u,v,s)=>[x+u*w,y+v*h,z+s*d];
  const box=(m,u,v,s,U,V,S)=>draw.box(m,...at(u,v,s),...at(U,V,S));
  marqueeVehicleShadow(draw,kit,p);
  box(kit.iron,-.36,.18,-.46,.36,.34,.46);
  box(kit.carBlue,-.395,.28,-.47,.395,.595,.22);
  box(kit.carBlue,-.32,.42,.15,.32,.64,.435);
  box(kit.rubber,-.39,.934,-.36,.39,.984,.145);
  box(kit.carBlue,-.384,.58,-.35,.384,.936,.14);
  box(kit.sash,-.396,.928,-.362,.396,.943,.145);
  // Polished radiator cap and a pair of swept wings.
  draw.lathe(kit.wheelBright,...at(0,.64,.424),[[0,.062],[.037,.066],[.061,.031],[.132,.024]],10);
  draw.beam(kit.gold,at(0,.711,.416),at(0,.736,.435),.03,.025,7);
  for(const sign of [-1,1]) {
    const n=[sign,0,0],side=(v,s,dist=.389)=>at(sign*dist,v,s);
    draw.face(kit.gold,[at(0,.718,.422),at(sign*.068,.757,.408),at(sign*.027,.718,.416)],n);
    draw.beam(kit.wheelBright,at(sign*.297,.645,.178),at(sign*.297,.645,.436),.011);
    draw.beam(kit.wheelBright,side(.311,-.218,.404),side(.311,.222,.404),.013);
    // Two coach doors with raised reveals and pinstriping. Glazing retains
    // the dark band against the sky while the chrome picks up the lamps.
    for(const [a,b] of [[-.221,-.045],[-.040,.126]]){
      const border=[[.332,a],[.332,b],[.566,b],[.566,a]];
      for(let k=0;k<4;k++)draw.beam(kit.frame,side(...border[k],.396),side(...border[(k+1)%4],.396),.006);
      draw.beam(kit.brass,side(.497,a+.003,.401),side(.497,b-.003,.401),.005);
    }
    for(const [a,b] of [[-.327,-.236],[-.211,-.053],[-.033,.112]]){
      draw.face(kit.windshield,[side(.632,a),side(.632,b),side(.898,b),side(.898,a)],n);
      draw.face(kit.windshield,[side(.663,a,.39),side(.79,b,.39),side(.889,b,.39),side(.762,a,.39)],n,1.4);
      for(const q of [a,b])draw.beam(kit.sash,side(.633,q,.392),side(.90,q,.392),.013,.013);
      for(const v of [.628,.905])draw.beam(kit.wheelBright,side(v,a,.393),side(v,b,.393),.011,.012);
    }
    draw.face(kit.windshield,[at(sign*.385,.90,.136),at(sign*.385,.63,.136),at(sign*.325,.63,.185)],n);
    draw.beam(kit.sash,at(sign*.385,.90,.136),at(sign*.325,.63,.185),.030,.025);
    draw.beam(kit.wheelBright,side(.57,-.43,.403),side(.57,.16,.403),.017,.014);
    for(const s of [-.195,-.018])draw.beam(kit.wheelBright,side(.543,s,.407),side(.543,s+.026,.407),.020,.020);
    box(kit.iron,sign>0?.395:-.495,.205,-.245,sign>0?.495:-.395,.255,.246);
    draw.beam(kit.wheelBright,side(.246,-.243,.49),side(.246,.246,.49),.021);
    draw.beam(kit.wheelBright,side(.605,.115,.389),side(.706,.129,.474),.013,.015,6);
    draw.beam(kit.chassis,side(.717,.134,.457),side(.717,.124,.47),.083,.079,10);
    draw.beam(kit.windshield,side(.717,.124,.47),side(.717,.123,.472),.071,.071,10);
    // Arched mudguards cover each tyre with a visible gap at its crown.
    for(const s of [-.318,.330]){
      const r=.372,cy=r*Math.cos(Math.PI/16),cz=z+s*d,cx=x+sign*.429*w;
      const wheelAt=(u,v,localZ)=>[cx+u,y+v,cz+localZ];
      marqueeWheel(draw,kit,wheelAt,0,cy,0,r,sign,true);
      const arch=(a,offset,inner)=>[cx+sign*offset,y+cy+(r+(inner?.044:.10))*Math.sin(a),cz+(r+(inner?.07:.15))*Math.cos(a)];
      for(let j=0;j<16;j++) {
        const a=j*Math.PI/16,b=(j+1)*Math.PI/16;
        draw.face(kit.carBlue,[arch(a,-.16,false),arch(b,-.16,false),arch(b,.11,false),arch(a,.11,false)],[0,1,0]);
        draw.face(kit.carBlue,[arch(a,.11,true),arch(b,.11,true),arch(b,.11,false),arch(a,.11,false)],n);
        draw.beam(kit.wheelBright,arch(a,.114,true),arch(b,.114,true),.009);
      }
    }
    for(let i=0;i<11;i++){
      const s=.198+i*.017;
      draw.beam(kit.iron,at(sign*.322,.47,s),at(sign*.322,.60,s+.007),.009,.011,5);
    }
    draw.beam(kit.iron,at(sign*.38,.33,.43),at(sign*.38,.55,.43),.032,.035);
    draw.beam(kit.wheelBright,at(sign*.383,.56,.424),at(sign*.383,.56,.444),.118,.118,14);
    draw.beam(kit.lamp,at(sign*.383,.56,.444),at(sign*.383,.56,.447),.091,.094,14);
    draw.beam(kit.wheelBright,at(sign*.324,.632,.186),at(sign*.385,.91,.138),.015);
    draw.beam(kit.wheelBright,at(sign*.32,.627,.184),at(-sign*.002,.627,.184),.014);
    draw.beam(kit.iron,at(sign*.32,.36,.404),at(sign*.32,.27,.474),.051);
    draw.beam(kit.iron,at(sign*.32,.36,-.431),at(sign*.32,.27,-.484),.051);
    draw.beam(kit.chassis,at(sign*.32,.19,.484),at(sign*.32,.356,.484),.026,.033);
    box(kit.red,sign>0?.295:-.365,.40,-.474,sign>0?.365:-.295,.47,-.468);
  }
  draw.face(kit.windshield,[at(-.385,.90,.139),at(.385,.90,.139),at(.325,.63,.186),at(-.325,.63,.186)],[0,1,1]);
  draw.face(kit.windshield,[at(.32,.665,-.354),at(-.32,.665,-.354),at(-.32,.875,-.354),at(.32,.875,-.354)],[0,0,-1]);
  box(kit.wheelBright,-.27,.31,.436,.27,.654,.445);
  box(kit.iron,-.228,.35,.445,.228,.614,.449);
  draw.beam(kit.wheelBright,at(0,.63,.186),at(0,.92,.136),.013);
  for(const s of [-.474,.458]){
    box(kit.sash,-.128,.312,s-.004,.128,.41,s+.004);
    box(kit.chalk,-.118,.332,s-.008,.118,.392,s+.008);
    for(const u of [-.09,-.062,-.012,.021,.048,.082])
      box(kit.iron,u,.342,s-.01,u+.014,.381,s+.01);
  }
  for(let i=-6;i<=6;i++)box(kit.wheelBright,i*.033-.004,.362,.450,i*.033+.004,.60,.452);
  for(const s of [-.491,.476])box(kit.wheelBright,-.438,.25,s,.438,.295,s+.014);
}

export { marqueeCanopy, marqueeLimo, marqueeLoadingDoor, marqueeStreet, marqueeStreetFence, marqueeStreetMaterials, marqueeStreetWall, marqueeVan, marqueeWheel };
