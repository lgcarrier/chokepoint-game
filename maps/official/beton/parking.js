// Paint, loading-bay hardware and services only. All dimensions are metres.
// The oversized numbers are keyed to the existing P-01/02/03 column signs.
function stencils(T){
  const sheet=document.createElement('canvas');
  sheet.width=sheet.height=1024;
  const c=sheet.getContext('2d'),uv={};
  c.textAlign='center';c.textBaseline='middle';
  function label(key,x,y,w,h,text,size,colour='#fff5db'){
    c.fillStyle=colour;c.font='900 '+size+'px Arial';
    c.fillText(text,x+w/2,y+h*.54,w-12);
    const a=x/1024,b=1-y/1024,A=(x+w)/1024,B=1-(y+h)/1024;
    uv[key]=[[a,B],[A,B],[A,b],[a,b]];
  }
  for(let i=1;i<=3;i++)label(i,(i-1)*340,0,340,304,'0'+i,302);
  label('quay',0,304,1024,210,'Q U A I    6 7',188);
  label('level',0,514,512,342,'S1',350);
  label('east',512,514,512,342,'EST',322);
  label('fire',0,856,512,84,'INCENDIE',82);
  label('service',0,940,512,84,'LIVRAISONS',82);
  label('access',512,856,512,84,'RÉSIDENTS',82,'#f1bc63');
  label('stair',512,940,512,84,'ESCALIER',82);
  // Use a separate seed for wear so it cannot move any plants or props.
  let seed=1967;
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(let i=0;i<3700;i++)c.clearRect(rnd()*1024,rnd()*856,1+4*rnd(),.6+1.4*rnd());
  const map=new T.CanvasTexture(sheet);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  const ink=new T.MeshStandardMaterial({name:'beton-quai-paint',map,alphaTest:.44,roughness:.78});
  return {ink,uv};
}

export function parking(G,layout,k,mesh,lids,climate){
  const {ink,uv}=stencils(G.THREE);
  ink.emissiveMap=ink.map;ink.emissive.setHex(0xffebcb);
  ink.emissiveIntensity=.06+.19*(1-climate.daylight);
  // Wall coordinates always run left-to-right when seen from the playable
  // side. Use single faces for paint, and closed boxes for raised hardware.
  function wall(x,y,z,nx=0,nz=1){
    const n=[nx,0,nz],p=(u,v,t)=>[x+u*nz+t*nx,y+v,z-u*nx+t*nz];
    const paint=(m,a,b,A,B,t=.007,key)=>mesh.face(m,[p(a,b,t),p(A,b,t),p(A,B,t),p(a,B,t)],n,1,uv[key]);
    const mark=(key,u,v,w,h,t)=>paint(ink,u-w/2,v-h/2,u+w/2,v+h/2,t,key);
    function panel(m,a,b,A,B,d,D,shade=1){
      const [l,,r]=p(a,b,d),[L,,R]=p(A,B,D);
      mesh.box(m,Math.min(l,L),y+b,Math.min(r,R),Math.max(l,L),y+B,Math.max(r,R),{shade});
    }
    function hazard(a,A,b,B,d,count){
      const s=(A-a)/count;
      for(let i=0;i<count;i++){
        const u=a+s*i;
        mesh.face(k.iron,[p(u,b,d),p(u+s*.52,b,d),p(u+s,B,d),p(u+s*.48,B,d)],n);
      }
    }
    function grille(u,v,w,h){
      const a=u-w/2,A=u+w/2,b=v-h/2,B=v+h/2;
      panel(k.silver,a-.04,b-.04,A+.04,B+.04,0,.046);
      panel(k.iron,a,b,A,B,.046,.054);
      const count=Math.round(h/.123);
      for(let i=0;i<count;i++){
        const y=B-i*h/count-.016;
        mesh.face(k.silver,[p(a,y,.055),p(A,y,.055),p(A,y-.083,.117),p(a,y-.083,.117)],n,.76);
        paint(k.silver,a,y-.097,A,y-.083,.117);
      }
      for(let i=0,N=Math.ceil(w/1.1);i<=N;i++){
        const x=a+i*w/N;
        panel(k.iron,x-.022,b,x+.022,B,.046,.122);
      }
    }
    function cabinet(u,height){
      panel(k.iron,u-.39,.61,u+.39,1.85,0,.07);
      panel(k.red,u-.36,.64,u+.36,1.82,.07,.092);
      mark('fire',u,1.69,.62,.117,.099);
      panel(k.iron,u-.275,.73,u+.24,1.56,.092,.103);
      panel(k.glass,u-.257,.748,u+.223,1.542,.103,.109);
      // Hose reel and valve seen through the glazed panel.
      const disk=(m,r,t)=>mesh.face(m,Array.from({length:24},(_,i)=>{
        const a=i*Math.PI/12;
        return p(u-.017+Math.sin(a)*r,1.29+Math.cos(a)*r,t);
      }),n,.72);
      disk(k.red,.209,.111);disk(k.pale,.165,.114);disk(k.red,.13,.117);disk(k.iron,.038,.12);
      paint(k.silver,u-.185,.821,u-.129,1.19,.114);
      paint(k.red,u-.211,.836,u-.088,.88,.117);
      panel(k.silver,u+.27,1.01,u+.31,1.31,.092,.124);
      for(const a of [-.21,.21])panel(k.silver,u+a-.022,1.85,u+a+.022,height,0,.047);
      panel(k.red,u-.12,2.08,u+.12,2.24,0,.104);
      panel(k.lamp,u-.081,2.129,u+.081,2.184,.104,.115);
    }
    // Switchgear with louvred covers, meter glass and bus ducts.
    function switchboard(u,h){
      panel(k.iron,u-1.05,.56,u+1.05,2.35,0,.081);
      for(let i=-1;i<=1;i++){
        const x=u+.687*i;
        panel(k.silver,x-.326,.59,x+.326,2.32,.081,.103);
        panel(k.silver,x-.124,2.35,x+.124,h,0,.068);
        for(const y of [2.48,h-.21])panel(k.iron,x-.16,y,x+.16,y+.051,0,.077);
        panel(k.iron,x-.231,1.71,x+.231,2.11,.103,.118);
        paint(k.glass,x-.204,1.744,x+.204,2.074,.122);
        paint(k.yellow,x-.181,1.48,x+.181,1.597,.111);
        panel(k.iron,x+.223,1.14,x+.258,1.38,.103,.143);
        for(let j=0;j<6;j++)paint(k.iron,x-.198,.74+j*.045,x+.198,.763+j*.045,.111);
      }
    }
    return {nz,paint,mark,panel,hazard,grille,cabinet,switchboard};
  }

  // The roof fascia and lower shutter share the same three-colour enamel
  // band as the circulation strips that climb towards the duplex.
  const quay=wall(50,0,78.12),fascia=wall(50,0,86.5);
  fascia.panel(k.iron,-21,4.21,19,4.44,0,.08);
  fascia.panel(k.silver,-21,4.46,19,4.52,0,.09);
  fascia.panel(k.teal,-5,4.19,5,5.05,.04,.14);
  fascia.mark('quay',0,4.62,3.49,.71,.149);
  for(const s of [-1,1])for(let i=0;i<6;i++){
    const u=s*(2.52+.43*i);
    fascia.paint(i<2?k.white:i<4?k.yellow:k.red,u-.143,4.31,u+.143,4.93,.146);
  }
  // Continuous canopy beams, folded aluminium fascia and a service chase
  // over the loading bays. The chase runs above the tops of both trucks.
  mesh.box(k.iron,29.04,3.62,79.28,68.98,3.92,79.93);
  for(let x=29.23;x<69;x+=1.56){
    mesh.box(k.silver,x,3.6,79.26,x+.062,4.2,79.97);
    mesh.box(k.silver,x,4.19,86.49,x+.03,4.46,86.591);
  }
  for(const z of [80.46,84.15]){
    mesh.beam(k.red,[29.72,3.759,z],[68.54,3.759,z],.072,.072,10);
    for(const x of [29.72,68.54])mesh.box(k.iron,x-.098,3.621,z-.133,x+.098,3.979,z+.133);
    for(let x=30.12;x<68.2;x+=3.72){
      mesh.box(k.silver,x,3.67,z-.104,x+.065,4.2,z+.104);
      mesh.box(k.iron,x-.01,3.647,z-.123,x+.075,3.69,z+.123);
    }
  }
  for(const {id,min:[x,y,z],max:[X,Y,Z]} of layout.walls){
    const pier=id.startsWith('pier-');
    if(!pier&&!id.startsWith('colonnade-'))continue;
    if(!pier){
      mesh.box(k.iron,x+.12,3.94,78.13,X-.12,4.2,86.47);
      mesh.box(k.silver,x+.045,3.91,78.13,X-.045,3.96,86.47);
    }
    const cx=(x+X)/2,cz=(z+Z)/2;
    if(pier)mesh.box(k.teal,x-.009,y+1.72,z-.009,X+.009,y+2.46,Z+.009);
    for(const [f,w] of [[wall(cx,y,Z),X-x],[wall(cx,y,z,0,-1),X-x],
      [wall(x,y,cz,-1,0),Z-z],[wall(X,y,cz,1,0),Z-z]]){
      const a=w/2-.061;
      f.hazard(-a,a,.524,.762,.025,pier?4:3);
      for(const u of [-a,a])for(const v of [.45,1.275])
        f.paint(k.silver,u-.019,v-.019,u+.019,v+.019,.026);
      if(pier&&f.nz!==0){
        // The middle row already carries the three original front signs.
        if(z<68||z>69||f.nz!==1)f.mark(Math.round((cx-46.2)/7.6)+1,0,2.09,.61,.52,.016);
      }else if(pier){
        for(const u of [-.144,0,.144])f.paint(u<0?k.red:u>0?k.white:k.yellow,u-.047,1.975,u+.047,2.205,.016);
      }
    }
  }
  // Shutter sits behind the existing ENTRÉE 02 plaque.
  quay.panel(k.iron,-8.17,.04,-3.83,3.54,0,.019);
  for(let i=0;i<20;i++){
    const v=.13+.157*i;
    quay.paint(k.silver,-8,v,-4,v+.143,.027);
  }
  for(const u of [-7.57,-6.53,-5.49,-4.45]){
    quay.panel(k.iron,u-.39,2.48,u+.39,2.92,.022,.056);
    quay.paint(k.glass,u-.34,2.53,u+.34,2.87,.063);
  }
  for(const u of [-8.11,-3.89])quay.panel(k.teal,u-.069,0,u+.069,3.44,0,.12);
  quay.panel(k.iron,-8.24,3.21,-3.76,3.78,.019,.194);
  quay.mark('service',-6,3.5,2.45,.4,.201);
  quay.switchboard(-12.38,4.2);
  quay.grille(8.21,1.68,3.33,1.65);
  quay.cabinet(10.61,4.2);

  // Frame the clearance sign without reducing the height of the opening.
  const lintel=wall(50,0,78.52);
  lintel.panel(k.iron,-2.61,2.62,2.61,3.51,0,.013);
  lintel.panel(k.yellow,-2.8,0,2.8,.31,0,.04);
  lintel.hazard(-2.8,2.8,.01,.3,.048,11);
  lintel.grille(0,1.34,3.78,1.44);
  for(const u of [-2.35,2.35]){
    lintel.panel(k.red,u-.19,.51,u+.19,2.24,0,.095);
    lintel.panel(k.iron,u-.109,.62,u+.109,2.13,.095,.114);
    lintel.panel(k.lamp,u-.048,.7,u+.048,2.05,.114,.127);
  }
  lintel.panel(k.teal,-1.24,2.12,1.24,2.59,0,.054);
  lintel.mark('access',0,2.35,1.93,.35,.062);
  // Drain surface follows the same 35% grade as the drive bed.
  function drain(x,X,z,Z,y,slope=0){
    const p=(x,z,d)=>[x,y+z*slope+d,z];
    const strip=(m,a,A,d)=>mesh.face(m,[p(a,z,d),p(A,z,d),p(A,Z,d),p(a,Z,d)],[0,1,0]);
    strip(k.iron,x,X,.008);
    for(let a=x+.022;a<X-.03;a+=.076)strip(k.silver,a,a+.026,.014);
    for(const a of [z,Z])mesh.beam(k.iron,p(x,a,.011),p(X,a,.011),.023,.008);
  }
  drain(47.84,52.16,78.43,78.74,-88*.35,.35);
  drain(47.84,52.16,87.35,87.66,-88*.35,.35);
  drain(48.55,51.48,64.22,64.47,-3.5);
  drain(55.76,58.08,73.75,74,-3.5);

  // S1. Divide the long retaining walls into painted bays with ventilation
  // plenums between them. Stop the returns at every actual door opening.
  const north=wall(44.2,-3.5,58),east=wall(64,-3.5,58,-1,0),
    west=wall(44.2,-3.5,75,1,0),south=wall(64,-3.5,78,0,-1),
    hall=wall(64,-3.5,71),back=wall(82,-3.5,75,0,-1);
  for(const [f,a,b] of [[north,0,19.8],[west,.8,17],[east,0,13],[east,17,20],
    [south,0,11.6],[south,16.4,26],[hall,0,12],[back,0,18]]){
    f.paint(k.teal,a,.35,b,1.31);
    f.paint(k.yellow,a,1.38,b,1.445);
  }
  for(const [f,u] of [[north,5.8],[west,7.64],[south,6.35]]){
    f.paint(k.teal,u-1.49,.35,u+1.49,3.5,.012);
    f.mark('level',u,1.94,2.64,1.78,.018);
    f.mark('quay',u,.8,1.72,.34,.018);
  }
  for(const [f,u] of [[north,2],[north,9.9],[north,17.3],[east,2.9],[west,13.9],[south,21.4]])
    f.grille(u,2.21,2.78,.98);
  north.cabinet(8.08,3.5);
  north.switchboard(13.6,3.5);
  east.switchboard(7.02,3.5);
  west.cabinet(10.5,3.5);
  hall.cabinet(8.5,3.5);
  back.grille(5.8,2.1,3.12,1.09);
  back.switchboard(15.16,3.5);
  for(const u of [12.74,17.26]){
    east.panel(k.iron,u-.206,.35,u+.206,2.81,0,.033);
    east.panel(k.yellow,u-.173,.41,u+.173,1.55,.033,.049);
    for(let i=0;i<3;i++)east.hazard(u-.173,u+.173,.46+i*.363,.786+i*.363,.055,1);
    east.panel(k.red,u-.115,1.64,u+.115,2.73,.033,.057);
    east.panel(k.lamp,u-.046,1.71,u+.046,2.65,.057,.071);
  }
  // Folded seams on the three suspended ducts. Keep their brackets on
  // the cutaway layer and clear of the stairwell.
  for(const z of [59.3,66.9,74.2])for(let x=44.46;x<64;x+=2.38){
    lids.box(k.iron,x,-.594,z-.343,x+.061,-.55,z+.343);
    for(const q of [z-.345,z+.345])lids.box(k.silver,x,-.58,q-.016,x+.054,0,q+.016);
  }

  // Follow each grade in wall space. The narrow red/yellow stripes run
  // above the low lighting on the ramp and above the enclosed stairs' rails.
  for(const {id,x,X,z,Z,ya,yb} of layout.ramps){
    const drive=id==='drive',enclosed=id==='east-low'||id==='east-middle';
    if(!drive&&!enclosed&&id!=='garage-rise')continue;
    for(const [a,s] of [[x,1],[X,-1]]){
      const point=(t,h,d)=>[a+d*s,ya+(yb-ya)*t+h,z+(Z-z)*t];
      function band(m,h,H,d=.007){
        mesh.face(m,[point(0,h,d),point(1,h,d),point(1,H,d),point(0,H,d)],[s,0,0]);
      }
      const h=enclosed?1.2:.71;
      band(k.teal,h,h+(enclosed?.66:.32));
      band(drive?k.yellow:k.red,h+.046,h+.126,.012);
      if(drive){
        const tip=wall(a-s*.1,0,Z);
        tip.panel(k.iron,-.091,0,.091,1.12,0,.023);
        for(let i=0;i<4;i++)tip.paint(k.yellow,-.07,.13+i*.26,.07,.26+i*.26,.03);
        for(const t of [.18,.51,.84]){
          const [x,y,z]=point(t,.875,0);
          mesh.box(k.iron,x-.026,y-.094,z-.065,x+.026,y+.094,z+.065);
          mesh.box(k.pale,x-.033,y-.064,z-.043,x+.033,y+.064,z+.043);
        }
        continue;
      }
      if(enclosed){
        const y=ya+3.35,start=id==='east-low'?60.12:z;
        for(const h of [.147,.25])mesh.beam(k.silver,[a+s*h,y-.14,start],[a+s*h,y-.14,Z],.036,.036,8);
        if(id==='east-middle')mesh.box(k.iron,a+s*.06,y-.27,z,a+s*.322,y,z+.169);
        for(let q=start+.21;q<Z;q+=1.84){
          mesh.box(k.iron,a+s*.05,y-.21,q,a+s*.36,y-.18,q+.064);
          mesh.box(k.silver,a+s*.32,y-.18,q,a+s*.36,y,q+.064);
        }
      }
      for(let i=1;i<=3;i++){
        const t=.52+i*.062,mid=h+(enclosed?.392:.221),dy=enclosed?.174:.074;
        for(const j of [1,-1])mesh.face(k.white,[point(t,mid+j*dy,.013),point(t-.02,mid,.013),
          point(t-.003,mid,.013),point(t+.017,mid+j*dy,.013)],[s,0,0]);
      }
    }
  }
  const landing=wall(78,0,60.12);
  landing.paint(k.teal,-1.76,.35,1.76,3.35);
  landing.mark('stair',0,2.92,1.83,.29,.014);
  landing.mark('east',0,2.396,1.26,.74,.014);
  for(let i=0;i<6;i++){
    const u=(i-2.5)*.219;
    landing.paint(i<2?k.red:i<4?k.yellow:k.white,u-.077,.663,u+.077,.988,.014);
  }
}
