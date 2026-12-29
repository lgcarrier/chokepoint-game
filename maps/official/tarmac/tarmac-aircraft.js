// Tarmac Freight. Stations are [x, centreline height, radius] in metres.
// Both the hull mesh and its contact shell omit the open cargo door. Keeping
// the bay floor separate from the apron allows crouching under the fuselage.
function tarmacAirframe(){
  const z=18.5,deck=2.17,sill=20.58,toe=26.5,back=17.3,head=4.95;
  const stations=[
    [66,2.94,0],[66.065,2.94,.31],[66.21,2.96,.58],[66.52,2.99,.865],
    [66.93,3.02,1.07],[67.34,3.07,1.225],[67.72,3.16,1.418],[68.3,3.293,1.695],
    [68.78,3.38,1.842],[69.35,3.42,1.925],[70,3.43,1.95],[73,3.43,1.95],
    [77,3.43,1.95],[84.3,3.43,1.95],[85.8,3.47,1.91],[87.35,3.59,1.80],
    [88.9,3.81,1.56],[90.55,4.056,1.264],[92.3,4.32,.885],
    [93.3,4.48,.565],[94.15,4.59,.201],[94.16,4.59,0]
  ];
  const station=(x)=>{
    const j=Math.max(1,stations.findIndex(s=>s[0]>=x));
    const a=stations[j-1],b=stations[j],u=(x-a[0])/(b[0]-a[0]);
    return a.map((v,i)=>v+(b[i]-v)*u);
  };
  const skin=([x,y,r],a,s=1,d=0)=>[x,y+(r+d)*Math.sin(a),z+s*(r+d)*Math.cos(a)];
  const bottom=Math.asin((deck-3.43)/1.95),top=Math.asin((head-3.43)/1.95);
  const angles=n=>[...new Set([-Math.PI/2,bottom,top,Math.PI/2,
    ...Array.from({length:n-1},(_,i)=>Math.PI*((i+1)/n-.5))])].sort((a,b)=>a-b);
  const opening=(x,a,s)=>s===1&&x===73&&a>=bottom&&a<top;
  const rise=u=>(toe-u)*deck/(toe-sill);
  const ramp=(x,u,h=0)=>[x,rise(u)+h,u];
  // [span, leading and trailing stations, chord centre height, thickness].
  // The high wing and underslung nacelles leave a clear lane for service tugs.
  const wing=[[1.22,78.04,84.74,4.42,.62],[5.7,80.04,85.21,4.8,.47],
    [9.15,81.58,85.48,5.08,.33],[14.7,84.25,85.84,5.62,.153],
    [15.1,84.53,85.91,5.78,.106],[15.56,85.28,86.03,6.92,.065]];
  const tail=[[.12,89.26,93.07,5.07,.27],[5.45,92.34,93.98,5.57,.096]];
  const chord=([v,l,r,h,t],s,u,d=0)=>[l+u*(r-l),h+t*d,z+v*s];
  const jets=[-1,1].map(s=>[79.15,3.545,z+s*5.76]);
  const gear=[[70.35,0,z,.34],[81.23,0,z-1.73,.48],[81.23,0,z+1.73,.48]];
  const freight=[[73.19,deck,17.48],[74.08,deck+1.53,18.76]];
  return {stations,station,skin,angles,opening,bottom,top,deck,sill,toe,back,head,ramp,wing,tail,chord,jets,gear,freight};
}

function addTarmacAircraft(survey){
  const {stations,skin,angles,opening,deck,sill,toe,back,head,ramp,wing,tail,chord,jets,gear,freight}=tarmacAirframe();
  const {face,rainFaces}=survey,up=[0,1,0],down=[0,-1,0];
  const metal=(points,normal)=>face(points,normal,'metal');
  const span=(a,b,c,d,y)=>[[a,y,b],[a,y,d],[c,y,d],[c,y,b]];
  const solid=([x,y,z],[X,Y,Z])=>{
    const base=span(x,z,X,Z,y),cap=span(x,z,X,Z,Y);
    metal(base,down);metal(cap,up);
    for(let i=0;i<4;i++)metal([base[i],base[(i+1)%4],cap[(i+1)%4],cap[i]],
      [[-1,0,0],[0,0,1],[1,0,0],[0,0,-1]][i]);
  };
  const a=angles(9);
  for(const s of [-1,1]){
    for(let j=1;j<stations.length;j++)for(let i=1;i<a.length;i++){
      const p=stations[j-1],q=stations[j],b=a[i-1],t=a[i],mid=(b+t)/2;
      if(!opening(p[0],b,s))metal([skin(p,b,s),skin(q,b,s),skin(q,t,s),skin(p,t,s)],
        [0,Math.sin(mid),s*Math.cos(mid)]);
    }
    for(const panels of [wing,tail])for(let i=1;i<panels.length;i++){
      const p=panels[i-1],q=panels[i];
      for(const d of [-.4,.6])metal([chord(p,s,0,d),chord(q,s,0,d),chord(q,s,1,d),chord(p,s,1,d)],d<0?down:up);
    }
  }
  for(const [x,y,z] of jets)solid([x,y-.98,z-.90],[x+2.84,y+.98,z+.90]);
  for(const [x,,z,r] of gear){
    solid([x-r,0,z-r*.8],[x+r,2*r,z+r*.8]);
    solid([x-.12,2*r,z-.12],[x+.12,2.52,z+.12]);
  }
  const width=[73.48,76.52];
  face([ramp(width[0],toe),ramp(width[0],sill),ramp(width[1],sill),ramp(width[1],toe)],up,'aircraft_aluminum_floor',true);
  face(span(73,back,77,sill,deck),up,'aircraft_aluminum_floor',true);
  // Close the footprint below the loading stand. No hidden nav layer in the
  // tapered steel skirt and no ceiling within a step of the ramp approach.
  metal(span(width[0],sill,width[1],toe-.75,.12),down);
  metal([[width[0],0,sill],[width[1],0,sill],ramp(width[1],sill),ramp(width[0],sill)],[0,0,-1]);
  for(const x of width)metal([[x,0,sill],ramp(x,sill,.88),ramp(x,toe,.88),[x,0,toe]],[x-75,0,0]);
  for(const x of [73,77])metal([[x,deck,back],[x,deck,sill],[x,head,sill],[x,head,back]],[75-x,0,0]);
  metal([[73,deck,back],[77,deck,back],[77,head,back],[73,head,back]],[0,0,1]);
  metal(span(73,back,77,sill,head),down);
  metal(span(73,19.71,77,22.22,head+.06),down);
  rainFaces.push(span(73,19.71,77,22.22,head+.18));
  solid(...freight);
}

// One swept T and two cargo stripes for the fin, engines and terminal.
// Use convex pieces so the fin can follow the same artwork as the printed decals.
const freightMark=[
  [[28,22],[134,22],[123,45],[17,45]],
  [[55,45],[82,45],[51,111],[24,111]],
  [[87,55],[118,55],[109,74],[78,74]],
  [[74,83],[98,83],[89,102],[65,102]],
];

function paintFreightMark(ctx,x,y,width){
  ctx.save();
  ctx.translate(x,y);ctx.scale(width/144,width/144);
  freightMark.forEach((points,i)=>{
    ctx.fillStyle=i<2?'#fff':'#54c8ff';
    ctx.beginPath();
    for(const [u,v] of points)ctx.lineTo(u,v);
    ctx.closePath();ctx.fill();
  });
  ctx.restore();
}

// White-backed panels have a nominal print area of 840 × 132.
export function freightPanel(ctx,x,y,scale){
  ctx.save();
  ctx.translate(x,y);ctx.scale(scale,scale);
  ctx.fillStyle='#133357';ctx.fillRect(0,0,144,132);
  paintFreightMark(ctx,0,0,144);
  ctx.font='italic 900 87px Arial, sans-serif';
  ctx.fillText('TARMAC',164,98,317);
  ctx.fillStyle='#137fbe';ctx.fillText('FREIGHT',495,98,332);
  ctx.restore();
}

// Arc-length charts for both sides of the aeroplane. The right and left
// markings read in opposite station order, including the fleet number.
function tarmacJetLivery(T,charts={}){
  const canvas=document.createElement('canvas'),w=canvas.width=3072,h=canvas.height=1376;
  const ctx=canvas.getContext('2d'),navy='#133357',azure='#137fbe',ink='#67717c';
  const rect=(c,x,y,b,d)=>{ctx.fillStyle=c;ctx.fillRect(x,y,b,d);};
  const patch=(c,points)=>{
    ctx.beginPath();ctx.moveTo(...points[0]);
    for(let i=1;i<points.length;i++)ctx.lineTo(...points[i]);
    ctx.fillStyle=c;ctx.fill();
  };
  function panel(c,x,y,b,d,r,l){
    ctx.beginPath();ctx.roundRect(x,y,b,d,r);
    if(l){ctx.strokeStyle=c;ctx.lineWidth=l;ctx.stroke();}else{ctx.fillStyle=c;ctx.fill();}
  }
  for(const side of [1,-1]){
    ctx.save();ctx.translate(0,side===1?h*.25:h*.75);
    ctx.scale(w/28.16,h/(4*Math.PI));ctx.translate(-66,0);
    ctx.beginPath();ctx.rect(66,-Math.PI,28.16,2*Math.PI);ctx.clip();
    const text=(c,t,x,y,size,limit,slant=false)=>{
      ctx.save();ctx.translate(x,y);ctx.scale(side,1);
      ctx.fillStyle=c;ctx.textAlign='center';
      ctx.font=(slant?'italic ':'')+'900 '+size*100+'px Arial, sans-serif';
      ctx.scale(.01,.01);ctx.fillText(t,0,0,limit*100);ctx.restore();
    };
    const enamel=ctx.createLinearGradient(66,-1.8,66,1.75);
    enamel.addColorStop(0,'#f3f6f9');enamel.addColorStop(.47,'#fafbfc');enamel.addColorStop(1,'#d9e2ea');
    rect(enamel,66,-3.2,28.2,6.4);
    // A continuous Laurentian skyline rises out of the pinstripe. The
    // crown and belly share their colours across the two half-shells.
    for(const [c,profile] of [
      ['#b8d6e8',[[67.7,.91],[68.81,.53],[69.04,.65],[69.62,.37],[70.41,.85],[71.05,.72],
        [71.38,.78],[72.11,.47],[72.86,.78],[74,.71],[75.7,.79],[77.95,.39],[78.27,.54],
        [79.42,.08],[80.26,.53],[80.64,.39],[81.41,.64],[82.04,.52],[83.7,.92]]],
      ['#60acca',[[67.6,.94],[69.23,.65],[69.48,.72],[69.73,.64],[70.26,.87],[71.64,.82],
        [72.05,.67],[72.43,.8],[73.36,.74],[74.1,.92],[77.84,.64],[78.17,.68],
        [78.85,.36],[79.38,.64],[80.06,.48],[81.63,.84],[82.38,.67],[83.91,.96]]]
    ])patch(c,[...profile,[83.91,.98],[67.6,.98]]);
    for(const [c,k] of [[azure,.88],['#f4f6f8',1.03],[navy,1.12]]){
      ctx.beginPath();ctx.moveTo(66,k);
      ctx.lineTo(83,k);ctx.bezierCurveTo(88,k,88,k-2.25,92,k-3.97);
      ctx.lineTo(94.2,-3.97);ctx.lineTo(94.2,3.3);ctx.lineTo(66,3.3);
      ctx.fillStyle=c;ctx.fill();
    }
    // Radome joint, latch points and diverter strips.
    rect('#41556186',67.075,-3.16,.022,6.32);
    rect('#e9f4ffc0',67.097,-3.16,.015,6.32);
    for(let j=0;j<5;j++){
      const y=-2.45+1.23*j;
      rect('#8093a34f',66.22,y,.84,.02);
      panel(ink,67.04,y-.042,.114,.104,.022);
      rect('#c6cfd5',67.055,y-.019,.074,.03);
    }
    for(let i=0;i<39;i++){
      const x=66.955+.694*i;
      rect('rgba(55,81,111,'+(.013+.01*Math.sin(i*1.67))+')',x,-3.2,.694,6.4);
      rect('rgba(58,78,97,.23)',x,-3.2,.009,6.4);
      rect('rgba(255,255,255,.35)',x+.009,-3.2,.009,6.4);
      for(let j=-3;j<=3;j+=.057)rect('rgba(44,59,67,.32)',x+.029,j,.011,.011);
    }
    for(const y of [-2.48,-1.46,.65,1.72,2.76])rect('rgba(52,79,98,.24)',66,y,28.16,.011);
    for(let j=0;j<9;j++){
      const x=71.25+j*1.58;
      panel('#8399af',x,1.89,.78,.46,.06,.012);
      for(let i=0;i<4;i++)rect('#020d18',x+.1,2+i*.075,.45,.034);
      rect('#b3c9da',x+.61,2.05,.095,.12);
    }
    text(navy,'Courrier 07',68.66,-.16,.235,1.35,true);
    text(ink,'TF–407    /    YMX',68.65,.019,.119,1.11);
    panel('#9caeb9',68.95,.21,.466,.194,.029,.014);
    for(let i=0;i<3;i++)rect('#385366',69.02,.237+.047*i,.313,.022);
    for(const x of [68.2,68.48])panel('#697c88',x,.213,.16,.126,.057,.02);
    panel(enamel,69.84,-1.035,.905,2.18,.18);
    panel(ink,69.84,-1.035,.905,2.18,.18,.027);
    panel(ink,69.87,-1,.845,2.11,.145,.008);
    panel('#e7edf1',70.096,-.64,.39,.49,.15);
    panel(navy,70.136,-.59,.31,.4,.115);
    panel(ink,69.95,.14,.29,.094,.04);
    const red='#c53732';
    for(const y of [-.81,-.285,.53]){
      panel('#697782',69.791,y,.115,.119,.019);
      rect('#dce4ed',69.793,y+.011,.086,.066);
    }
    rect(red,70.046,.315,.51,.023);
    patch(red,[[70.604,.326],[70.497,.26],[70.497,.39]]);
    text(ink,'POUSSER',70.096,.08,.074,.31);
    text(red,'ISSUE   /   EXIT',70.29,-.82,.129,.696);
    text(ink,side>0?'1L':'1R',70.551,.201,.13,.21);
    rect('#637581',70.012,.74,.556,.104);
    for(let k=0;k<5;k++)rect('#dbe3eb',70.035+k*.105,.751,.058,.075);
    // Fleet and base codes sit above the aft hatch.
    text(navy,'TF–407',86.42,-.72,.35,1.6);
    text(ink,'YMX',87.62,-.72,.255,.53);
    for(let i=0;i<19;i++){
      const x=77.56+.56*i;
      panel('#8b999f',x-.142,-.43,.284,.414,.131);
      panel('#ebeff2',x-.13,-.42,.26,.39,.12);
      panel('#151e2d',x-.108,-.394,.216,.332,.101);
      panel('#32465a',x-.077,-.336,.154,.253,.072);
      const shade=i===5||i===11;
      panel(shade?'#b4c2cb':'#65849a',x-.07,-.325,.14,shade?.156:.085,.025);
      rect('#8cacc1',x-.046,-.32,.092,.026);
    }
    panel(ink,84.08,-1.15,4.04,1.67,.138,.024);
    rect('#df6545',84.35,.264,.73,.075);
    for(const x of [84.9,86.1,87.3])panel(ink,x,-1.18,.31,.088,.027);
    text(navy,'02',87.79,.31,.19,.41);
    if(side===1){
      text(navy,'TARMAC',71.825,-.569,.423,1.866,true);
      text(azure,'FREIGHT',71.825,-.204,.423,1.866,true);
      text(navy,'F R E T    /    C A R G O',71.825,.054,.166,1.875);
      panel(ink,72.923,-1.87,4.154,3.34,.082,.034);
      for(const x of [72.415,77.246]){
        rect('#f7ae31',x,.243,.36,.136);
        text('#242c33','ATTENTION',x+.18,.347,.088,.344);
        for(let i=0;i<3;i++)rect(ink,x+.043,.43+.052*i,.27-i*.04,.014);
      }
      // Reuse the unmeshed door cutout for printed fittings. Bleed the
      // background past each UV rectangle for filtering at grazing angles.
      function chart(id,x,y,b,d,color,paint){
        const u=(x-66)/28.16,v=.75-y/(4*Math.PI),r=u+b/28.16,l=v-d/(4*Math.PI);
        charts[id]=[[u,l],[r,l],[r,v],[u,v]];
        rect(color,x-.047,y-.047,b+.094,d+.094);
        ctx.save();ctx.translate(x,y);ctx.beginPath();ctx.rect(0,0,b,d);ctx.clip();
        paint();ctx.restore();
      }
      chart('hold',73.17,-1.60,3.66,.71,navy,()=>{
        paintFreightMark(ctx,.055,.047,.705);
        text('#fff','FRET  /  CARGO',1.854,.478,.338,2.065);
        rect('#ffbf3c',2.991,0,.67,.71);
        text(navy,'01',3.325,.514,.451,.562);
        rect(azure,0,.648,2.992,.062);
      });
      chart('waybill',73.17,-.751,1.54,.966,'#f5f0e4',()=>{
        rect(navy,0,0,1.54,.196);text('#fff','TARMAC FREIGHT',.77,.154,.152,1.41);
        text('#192634','YMX',.44,.565,.408,.767);
        text('#192634','407  /  06',1.17,.371,.133,.563);
        text('#26221f','TF  +  42 KG',1.17,.548,.122,.547);
        for(let j=0;j<46;j++)rect('#202632',.067+j*.031,.633,.009+(j*3%5)*.004,.255);
      });
      chart('fan',74.86,-.751,1.97,.966,navy,()=>{
        paintFreightMark(ctx,.029,.115,.793);
        text('#fff','TARMAC',1.334,.443,.272,1.06,true);
        text('#69c7f1','FREIGHT',1.334,.713,.272,1.06,true);
      });
      chart('panel',73.17,.36,1.35,.88,'#9aa7b3',()=>{
        panel('#4e616d',.045,.047,1.26,.79,.035,.018);
        panel('#becad3',.07,.066,1.209,.75,.03,.012);
        for(let i=0;i<6;i++)for(const y of [.115,.76])
          panel('#465564',.127+i*.209,y,.033,.03,.013);
        for(let i=0;i<6;i++)rect('#324150',.173,.208+i*.092,.999,.049);
      });
      chart('grip',74.66,.36,2.17,.88,'#414c55',()=>{
        for(let j=0;j<6;j++)for(let k=0;k<14;k++){
          ctx.save();ctx.translate(.068+.156*k,.075+.146*j);ctx.rotate((j+k)%2?.74:-.74);
          panel('#2a3137',-.06,-.009,.128,.051,.017);
          panel('#76818a',-.06,-.026,.128,.045,.017);
          rect('#9ba4aa',-.046,-.027,.087,.012);ctx.restore();
        }
      });
    }else{
      text(navy,'TARMAC',75.355,-.35,.828,2.43,true);
      text(azure,'FREIGHT',72.724,-.35,.828,2.53,true);
      text(navy,'F R E T    /    C A R G O',74.101,.104,.266,3.817);
    }
    ctx.restore();
  }
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  return map;
}

function buildTarmacAircraft(G,layout,draw){
  const T=G.THREE,{stations,station,skin,angles,opening,bottom,top,deck,sill,toe,back,head,ramp,
      wing,tail,chord,jets,gear,freight}=tarmacAirframe();
  const {box,beam,polygon}=draw,{sin,cos,PI}=Math;
  const finish=(name,color,roughness=.38,metalness=.09,extras={})=>new T.MeshStandardMaterial({
    name:'tarmac-freight-'+name,color,roughness,metalness,side:T.DoubleSide,vertexColors:true,...extras
  });
  const charts={},enamel=finish('enamel',0xffffff,.34,.1,{map:tarmacJetLivery(T,charts)}),
    white=finish('fairing',0xf1f3f6),navy=finish('blue',0x133357,.32),
    azure=finish('azure',0x137fbe),silver=finish('aluminum',0xc5cbd0,.28,.51),
    steel=finish('steel',0x656f7a,.46,.38),tire=finish('rubber',0x181b20,.79,0),
    glass=finish('glass',0x192e44,.17,.37),amber=finish('warning',0xf5b428,.47),
    parcel=finish('cardboard',0xb39265,.86,0),
    lamp=finish('light',0xffe8bb,.25,.12,{emissive:0xffd697,emissiveIntensity:4.8}),
    beacon=finish('beacon',0xff2916,.25,.1,{emissive:0xff250f,emissiveIntensity:3});
  const add=(m,g,x,y,z,rx=0,ry=0,rz=0)=>{
    const mesh=new T.Mesh(g,m);mesh.rotation.set(rx,ry,rz);mesh.position.set(x,y,z);
    draw.model(mesh);g.dispose();
  };
  const lathe=(m,p,x,y,z,axis,n=32)=>{
    const g=new T.LatheGeometry(p.map(([v,r])=>new T.Vector2(r,v)),n);
    add(m,g,x,y,z,axis==='z'?PI/2:0,0,axis==='x'?-PI/2:0);
  };
  const disc=(m,x,y,z,r,l,axis,n=16)=>add(m,new T.CylinderGeometry(r,r,l,n),x,y,z,
    axis==='z'?PI/2:0,0,axis==='x'?-PI/2:0);
  const sides=[-1,1];
  // Indexed skin with continuous normals across the painted panels, including
  // the subtle change in the profile where the radome meets the windscreen.
  const a=angles(36),pos=[],norm=[],uv=[],idx=[];
  for(const s of sides){
    for(let i=0;i<stations.length;i++){
      const p=stations[i],lo=stations[Math.max(i-1,0)],hi=stations[Math.min(i+1,stations.length-1)];
      for(let j=0;j<a.length;j++){
        const angle=a[j],v=pos.length/3;
        pos.push(...skin(p,angle,s));
        const nx=lo[2]-hi[2]+sin(angle)*(lo[1]-hi[1]),dx=hi[0]-lo[0],len=Math.hypot(nx,dx);
        norm.push(nx/len,dx*sin(angle)/len,s*dx*cos(angle)/len);
        uv.push((p[0]-66)/28.16,(s===1?.75:.25)+angle/(2*PI));
        if(i&&j&&!opening(lo[0],a[j-1],s)){
          const b=v-a.length;
          if(s===1)idx.push(b-1,v-1,v,b-1,v,b);
          else idx.push(b-1,v,v-1,b-1,b,v);
        }
      }
    }
  }
  const fuselage=new T.BufferGeometry();fuselage.setIndex(idx);
  for(const [name,values,size] of [['position',pos,3],['normal',norm,3],['uv',uv,2]])
    fuselage.setAttribute(name,new T.Float32BufferAttribute(values,size));
  add(enamel,fuselage,0,0,0);
  // Windscreen panes follow the compound curvature of the nose.
  for(const s of sides){
    const points=[[1.555,67.22,1.555,68.058],[.934,67.39,1.011,68.15],
      [.576,67.86,.7,68.485],[.355,68.49,.577,68.94],[.286,69.135,.504,69.22]];
    for(let j=1;j<points.length;j++){
      const p=points[j-1],q=points[j];
      function pane(u,v){
        const c=p.map((k,i)=>k+u*(q[i]-k));
        return skin(station(c[1]+v*(c[3]-c[1])),c[0]+v*(c[2]-c[0]),s,.023);
      }
      for(let i=0;i<6;i++)for(let k=0;k<4;k++){
        const l=i/6,r=(i+1)/6,b=k/4,h=(k+1)/4;
        const arr=[pane(l,b),pane(r,b),pane(r,h),pane(l,h)];
        polygon(glass,arr,[-1,1,s],.67+.24*k+.04*i);
        for(const [edge,outer] of [[0,!k],[1,i===5],[2,k===3],[3,!i]])if(outer)
          beam(steel,arr[edge],arr[(edge+1)%4],.041);
      }
      if(j===1){
        const blade=(u,v)=>skin(station(67.22+.17*u+.84*v),1.555-.621*u+.077*u*v,s,.058);
        beam(tire,blade(.93,-.054),blade(.47,.163),.027);
        for(let k=0;k<4;k++)beam(tire,blade(.098+.195*k,.137+.014*k),blade(.293+.195*k,.151+.014*k),.031);
      }
    }
    const datum=station(69.575);
    for(let j=-1;j<=1;j++)beam(silver,skin(datum,.026*j,s,.01),[69.36,3.43+.05*j,18.5+2*s],.018);
  }
  // Tapered airfoils, moving from the rolled aluminium leading edge across
  // the painted upper skin to the trailing flaps and their canoe fairings.
  const foil=[[0,0],[.016,.23],[.048,.38],[.137,.51],[.32,.6],[.58,.395],[.734,.25],[.8,.2],[1,.036],
    [1,-.029],[.79,-.14],[.51,-.31],[.23,-.4],[.055,-.31],[.014,-.16],[0,0]];
  for(const s of sides){
    for(const panels of [wing,tail])for(let j=1;j<panels.length;j++){
      const start=panels[j-1],end=panels[j];
      const f=(p,i)=>chord(p,s,...foil[i]);
      const tip=j===panels.length-1;
      for(let k=1;k<foil.length;k++){
        const m=panels===wing&&tip?navy:k<3||k>13?silver:k===9?steel:white;
        polygon(m,[f(start,k-1),f(end,k-1),f(end,k),f(start,k)],
          k===9?[1,0,0]:k<9?[-.1,1,0]:[-.1,-1,0],k===8?.88:1);
      }
      if(tip)polygon(navy,foil.slice(1).map((_,k)=>f(end,k)),[0,0,s]);
      if(panels===wing&&j<4){
        beam(steel,f(start,6),f(end,6),.022);
        beam(steel,f(start,10),f(end,10),.023);
        beam(steel,f(end,2),f(end,6),.017);
        beam(steel,f(end,6),f(end,8),.017);
        const [x,y,z]=chord(end,s,.81,-.51);
        if(j<3){
          lathe(white,[[-1,0],[-.44,.13],[.17,.131],[.73,.09],[1.17,.005]],x,y,z,'x',14);
          beam(silver,[x-.58,y,z],[x-.58,y+.19,z],.089);
          beam(silver,[x-.14,y,z],[x-.14,y+.19,z],.089);
        }
      }
    }
    const [x,y,z]=chord(wing[4],s,.048,.5);
    disc(s>0?beacon:lamp,x,y,z,.073,.21,'x');
  }
  // The fin carries the same paired peaks as the check-in counters.
  const fin=[[85.78,5.11],[87.62,5.85],[91.89,10.23],[93.53,10.33],[93.24,4.58]];
  for(const s of sides){
    const point=([x,y],e=0)=>[x,y,18.5+s*(.23-.028*(y-4.58)+e)];
    polygon(navy,fin.map(p=>point(p)),[0,0,s]);
    for(let i=0;i<3;i++)beam(silver,point(fin[i]),point(fin[i+1]),.056);
    beam(azure,point([92.84,10.29],.006),point([92.13,5.1],.006),.021);
    polygon(azure,[[87.38,5.49],[92.23,5.98],[92.16,5.48]].map(p=>point(p,.007)),[0,0,s]);
    for(const y of [6.1,7.39,8.68,9.97]){
      const x=92.13+.137*(y-5.1);
      beam(steel,point([x-.12,y],.015),point([x+.21,y],.015),.043,.078);
      beam(steel,point([x+.22,y],.006),point([93.24+.049*(y-4.58),y],.006),.015);
    }
    freightMark.forEach((points,i)=>polygon(i<2?white:azure,points.map(([u,v])=>point([
      91.28+.019*(u-72)*s,7.24+.021*(66-v)],.014)),[0,0,s]));
    if(s===1)for(let i=1;i<fin.length;i++){
      const p=fin[i-1],q=fin[i];
      polygon(i===2?silver:navy,[point(p),point(q),[...point(q).slice(0,2),37-point(q)[2]],
        [...point(p).slice(0,2),37-point(p)[2]]],i===4?[1,0,0]:[-1,1,0]);
    }
  }
  // Rolled lips, a dark bypass duct, twisted blades and the spinner remain
  // readable from the approach to the cargo stand.
  for(const [x,y,z] of jets){
    const h=(mat,profile,n=48)=>lathe(mat,profile,x,y,z,'x',n);
    h(navy,[[.19,.97],[.45,1],[1.28,.99],[1.85,.93],[2.46,.77],[2.53,.71],[2.54,.67]]);
    h(silver,[[.27,.85],[.08,.85],[.008,.878],[0,.923],[.05,.956],[.19,.97]]);
    h(steel,[[.66,.83],[.44,.84],[.27,.85]]);
    h(tire,[[.385,.839],[.354,.841]]);
    h(tire,[[.77,0],[.77,.83],[.66,.83]]);
    h(steel,[[2.35,.68],[2.72,.58],[2.98,.51],[3,.42],[2.4,.4]]);
    h(tire,[[2.58,.41],[2.98,.34],[3.51,0]]);
    h(silver,[[1.201,.996],[1.22,.996]]);
    h(azure,[[1.225,.995],[1.28,.994],[1.39,.983]]);
    h(steel,[[2.03,.886],[2.06,.883]]);
    h(steel,[[.17,0],[.184,.069],[.27,.155],[.44,.219],[.65,.24]],32);
    // A painted spiral follows the rounded spinner rather than a flat cap.
    const point=(r,a,d)=>[x+d,y+r*cos(a),z+r*sin(a)];
    const spiral=(i,e)=>{
      const a=i*.225,r=.025+i*.0041+e;
      const d=r<.069?.17+r*.203:r<.155?.184+(r-.069):.27+(r-.155)*2.656;
      return point(r,a,d-.004);
    };
    for(let i=0;i<40;i++)polygon(white,[spiral(i,0),spiral(i+1,0),spiral(i+1,.024),spiral(i,.024)],[-1,0,0]);
    for(let i=0;i<24;i++){
      const a=i*PI/12;
      const blade=(t,u)=>point(.195+.626*t,a+.235*t*t-.11*t+u*(.245-.083*t),
        .394+.085*t+.182*u-.037*sin(PI*t));
      for(let k=0;k<3;k++){
        const l=k/3,r=(k+1)/3;
        polygon(steel,[blade(l,.057),blade(r,.057),blade(r,1),blade(l,1)],[-1,0,0],.52+.083*k);
        polygon(silver,[blade(l,0),blade(r,0),blade(r,.057),blade(l,.057)],[-1,0,0]);
      }
      // Fasteners along the inner lip of the intake.
      polygon(steel,[point(.963,a,.104),point(.963,a+.024,.104),point(.971,a+.024,.165),point(.971,a,.165)],
        [0,cos(a),sin(a)]);
    }
    for(const s of sides){
      // Follow the barrel with the painted logo on both nacelle faces.
      const wrap=(d,a)=>[x+d,y+cos(a),z+s*sin(a)];
      const [l,,r]=charts.fan,uv=(u,v)=>[l[0]+(r[0]-l[0])*u,l[1]+(r[1]-l[1])*v];
      const paint=(u,v)=>wrap(.797+s*(u-.5)*.754,PI/2+.217-.378*v);
      for(let i=0;i<6;i++){
        const b=i/6,t=(i+1)/6;
        polygon(enamel,[paint(0,b),paint(1,b),paint(1,t),paint(0,t)],[0,0,s],1,
          [uv(0,b),uv(1,b),uv(1,t),uv(0,t)]);
      }
      for(const a of [.91,2.139]){
        polygon(steel,[wrap(.442,a),wrap(1.18,a),wrap(1.18,a+.016),wrap(.442,a+.016)],[0,cos(a),s*sin(a)]);
        for(const d of [.52,.94])beam(silver,wrap(d,a),wrap(d+.095,a),.037,.04);
      }
      const pane=u=>[x+u[0],y+u[1],z+s*.13];
      polygon(white,[[.74,.94],[1.63,1.5],[4.52,1.26],[2.18,.673]].map(pane),[0,0,s]);
      beam(silver,pane([.74,.94]),pane([1.63,1.5]),.055);
    }
    disc(silver,x+1.21,y+1.12,z,.14,.52,'z');
  }
  // Struts and paired main tyres. Their support height is taken from the
  // same wheel radius as the contact patch.
  for(const [x,,z,r] of gear){
    disc(steel,x,r,z,.113,1.42*r,'z');
    disc(silver,x,1.13,z,.093,1.54,'y');
    disc(steel,x,1.89,z,.132,1.34,'y');
    disc(silver,x,1.23,z,.157,.12,'y');
    disc(silver,x,1.52,z,.157,.062,'y');
    if(z!==18.5){
      const inward=z<18.5?1:-1;
      const fairing=new T.SphereGeometry(1,24,12);
      fairing.scale(1.25,.42,.71);
      add(navy,fairing,x+.12,2.22,z+inward*.37);
      beam(silver,[x-.072,1.34,z],[x-.41,1.94,z+inward*.61],.069);
    }
    for(const s of sides){
      const w=z+s*r*.51;
      lathe(tire,[[-.315,.52],[-.315,.76],[-.28,.903],[-.183,.987],[0,1],[.183,.987],[.28,.903],[.315,.76],
        [.315,.52]].map(p=>p.map(v=>v*r)),x,r,w,'z',24);
      disc(steel,x,r,w,.54*r,.58*r,'z',24);
      disc(silver,x,r,w+.31*r*s,.4*r,.062,'z');
      disc(steel,x,r,w+.37*r*s,.16*r,.09,'z');
      beam(silver,[x,r+.12,w],[x,.92+r,z],.07);
      const anchor=z===18.5?w:z+s*.11+(z<18.5?.42:-.42);
      beam(steel,[x,.65,z],[x+.61,2.2,anchor],.103);
      for(let j=0;j<8;j++)disc(tire,x+.3*r*cos(j*PI/4),r+.3*r*sin(j*PI/4),w+s*(.31*r+.032),.028,.011,'z',8);
    }
  }
  disc(beacon,77.87,5.42,18.5,.113,.17,'y');
  for(const x of [72.72,84.12])beam(white,[x,5.33,18.5],[x+.124,5.75,18.5],.084,.12);
  // A hinged door canopy, cargo restraints, ribbed lining and roller deck.
  const print=(id,x,y,z,w,h)=>polygon(enamel,[[x,y,z],[x+w,y,z],[x+w,y+h,z],[x,y+h,z]],
    [0,0,1],1,charts[id]);
  box(steel,[73,deck-.14,back],[77,deck,sill]);
  box(steel,[73,deck,back],[77,head,back+.04],.58);
  box(navy,[73,deck,back+.04],[77,deck+.35,back+.08]);
  box(silver,[73,head,back],[77,head+.076,sill]);
  box(white,[72.97,head+.06,19.71],[77.03,head+.18,22.22]);
  box(navy,[72.97,head,22.2],[77.03,head+.105,22.24]);
  // Recessed lining between the rails. Each folded return is backed by
  // the same flat sheet as the contact wall, including below the cargo.
  function lining(at,normal,width,shade){
    const point=(x,y,d)=>at(x,y+deck,d);
    for(const [lo,hi] of [[.606,1.225],[1.379,2.002],[2.159,2.68]]){
      const face=(u,v,h)=>[point(u,lo+v,h),point(width-u,lo+v,h),
        point(width-u,hi-v,h),point(u,hi-v,h)];
      const inner=face(.042,.035,.064),outer=face(0,0,.041);
      polygon(silver,inner,normal,shade);
      for(let i=0;i<4;i++){
        const j=(i+1)%4;
        polygon(silver,[outer[i],outer[j],inner[j],inner[i]],normal,shade*.89);
      }
    }
  }
  for(let i=0;i<=8;i++){
    const x=73.04+i*.49;
    box(silver,[x,deck+.35,back+.04],[x+.046,head,back+.085]);
    beam(steel,[x,head-.03,back],[x,head-.03,22.16],.048);
    for(let j=0;j<3;j++)disc(steel,x,deck+.52+j*.775,back+.11,.045,.058,'z',8);
    if(i===8)continue;
    lining((u,y,d)=>[x+.055+u,y,back+d],[0,0,1],.424,i%3===1?.51:.46);
    if(i===3||i===4)print('panel',x+.069,deck+.877,back+.069,.395,.264);
    box(steel,[x+.061,head-.008,20.493],[x+.401,head+.037,20.62]);
    disc(silver,x+.231,head+.012,20.603,.045,.27,'x',8);
    box(silver,[x+.083,head+.012,22.226],[x+.36,head+.092,22.256]);
    box(i%2?amber:white,[x+.097,head+.027,22.256],[x+.342,head+.078,22.26]);
  }
  for(const y of [deck+.5,deck+1.27,deck+2.05]){
    box(steel,[73,y,back+.071],[77,y+.066,back+.102]);
    for(let i=0;i<31;i++){
      const x=73.142+i*.122;
      polygon(tire,[[x,y+.016,back+.107],[x+.063,y+.016,back+.107],
        [x+.063,y+.051,back+.107],[x,y+.051,back+.107]],[0,0,1]);
    }
  }
  box(steel,[73.741,deck+2.155,back+.065],[76.259,deck+2.69,back+.114]);
  print('hold',73.77,deck+2.183,back+.118,2.46,.478);
  // Paired tie-downs hooked to the upper and lower tracks.
  for(const s of sides){
    const x=75+s*.974;
    const hook=[x-s*.418,deck+1.294,back+.125];
    for(const y of [deck+.533,deck+2.079]){
      beam(amber,[x,y,back+.146],hook,.051,.019);
      box(steel,[x-.055,y-.062,back+.091],[x+.055,y+.062,back+.161]);
    }
    const [u,v]=hook;
    box(steel,[u-.07,v-.097,back+.096],[u+.07,v+.097,back+.157]);
    box(silver,[u-.048,v-.055,back+.157],[u+.048,v+.055,back+.167]);
  }
  for(const z of [17.83,19.29,21.7]){
    box(steel,[73.31,head-.064,z-.032],[76.69,head+.072,z+.091]);
    box(lamp,[73.37,head-.089,z],[76.63,head-.062,z+.059]);
  }
  for(const s of sides){
    const x=75+2*s,edge=75+1.52*s;
    const q=(y,z,d=0)=>[x-s*d,y,z];
    polygon(steel,[q(deck,back),q(deck,sill),q(head,sill),q(head,back)],[-s,0,0],.6);
    polygon(navy,[q(deck,back,.01),q(deck,sill,.01),q(deck+.35,sill,.01),q(deck+.35,back,.01)],[-s,0,0]);
    for(let z=back+.32;z<sill;z+=.56){
      beam(silver,q(deck+.35,z,.041),q(head,z,.041),.067);
      if(z+.56<sill)lining((u,y,d)=>q(y,z+.044+u,d),[-s,0,0],.469,.54);
    }
    for(const y of [deck+.526,deck+1.301,deck+2.076])
      beam(steel,q(y,back,.064),q(y,sill,.064),.036,.065);
    // Flush electrical cabinets stay inside the rib and door trim.
    const center=19.584;
    box(navy,q(deck+1.399,center-.218,s>0?.08:.038),q(deck+1.967,center+.218,s>0?.038:.08));
    polygon(enamel,[q(deck+1.445,center-.175*s,.085),q(deck+1.445,center+.175*s,.085),
      q(deck+1.678,center+.175*s,.085),q(deck+1.678,center-.175*s,.085)],[-s,0,0],1,charts.panel);
    for(const [i,mat] of [amber,silver,tire].entries())
      disc(mat,...q(deck+1.813,center+(i-1)*.122,.084),.043,.019,'x',10);
    beam(amber,q(deck,sill),q(head,sill),.092);
    for(let i=0;i<6;i++){
      const y=deck+.18+.414*i;
      beam(steel,q(y,sill),q(y+.118,sill),.105,.11);
    }
    beam(steel,q(head-1.12,sill,.045),q(head,21.94,.045),.066);
    beam(silver,q(head-.41,21.44,.045),q(head,21.94,.045),.078);
    for(const [y,z] of [[head-1.12,sill],[head-.042,21.887]]){
      disc(steel,...q(y,z,.044),.082,.091,'x',10);
      disc(silver,...q(y,z,.094),.041,.026,'x',8);
    }
    const arch=a=>skin(station(x),a,1,.019);
    for(let i=0;i<14;i++)beam(white,arch(bottom+(top-bottom)*i/14),arch(bottom+(top-bottom)*(i+1)/14),.092);
    // The apron side of the ramp is a closed, triangular threshold.
    const p=(u,h=0,d=0)=>ramp(edge+s*d,u,h);
    polygon(steel,[[edge,0,sill],p(sill),p(toe)],[s,0,0],.72);
    const stop=toe-.35*(toe-sill)/deck;
    polygon(tire,[[edge+s*.006,0,sill],[edge+s*.006,.35,sill],
      [edge+s*.006,.35,stop],[edge+s*.006,0,toe]],[s,0,0]);
    beam(silver,p(sill,.076),p(toe,.076),.134,.19);
    beam(amber,p(sill,.88),p(toe,.88),.066);
    beam(steel,p(sill,.49),p(toe,.49),.054);
    beam(amber,p(sill,.013,-.16),p(toe,.013,-.16),.109,.022);
    for(let i=0;i<=6;i++){
      const u=sill+(toe-sill)*i/6;
      beam(amber,p(u,.131),p(u,.89),.066);
      beam(steel,p(u,.136),p(u,.254),.094);
      disc(silver,...p(u,.196,-.049),.03,.015,'x',8);
      disc(steel,...p(u,.49,-.036),.025,.014,'x',8);
      if(i<6)beam(steel,[edge,.047,u],p(u,.01),.081);
      if(i<5){
        const v=u+(toe-sill)/6;
        beam(steel,[edge,.33,v],p(u,-.092),.051);
        beam(steel,p(u+.051,-.109,.038),p(v-.044,-.109,.038),.039,.16);
        beam(i%2?white:amber,p(u+.163,-.109,.061),p(v-.163,-.109,.061),.019,.053);
        beam(silver,p(u,-.14,.047),p(u,-.34,.047),.105,.037);
        disc(tire,edge+s*.073,p(u,-.241)[1],u,.028,.026,'x',8);
      }
      if(i)for(let j=0;j<3;j++){
        const v=u-.202-j*.3;
        beam(tire,p(v,.88),p(v+.12,.88),.069);
      }
    }
    beam(steel,[edge,.055,sill],[edge,.055,toe],.094);
  }
  polygon(steel,[[73.48,0,sill],[76.52,0,sill],ramp(76.52,sill),ramp(73.48,sill)],[0,0,-1]);
  box(tire,[73.48,0,sill-.012],[76.52,.35,sill]);
  polygon(steel,[ramp(73.48,toe),ramp(73.48,sill),ramp(76.52,sill),ramp(76.52,toe)],[0,1,0],.66);
  for(const x of [74.21,75.79]){
    for(const s of sides){
      const u=x+s*.34;
      beam(silver,ramp(u,toe,.012),ramp(u,sill,.012),.057,.025);
      beam(silver,[u,deck+.012,sill],[u,deck+.012,back],.057,.025);
    }
    // A dark roller bed with three exposed facets per roller. Follow the
    // changing pitch across the sill so the tread stays flush on both ends.
    const surface=(u,z,h=0)=>z>=sill?ramp(x+u,z,h):[x+u,deck+h,z];
    for(const [l,r] of [[back+.055,sill],[sill,toe]]){
      polygon(tire,[surface(-.31,l,.004),surface(.31,l,.004),
        surface(.31,r,.004),surface(-.31,r,.004)],[0,1,0],1.6);
    }
    for(let i=0;i<=66;i++){
      const z=toe-.076-i*.135;
      const section=[[-.048,.005],[-.024,.026],[.024,.026],[.048,.005]];
      const p=(s,k)=>surface(s*.314,z+section[k][0],section[k][1]);
      for(let k=0;k<3;k++)
        polygon(silver,[p(-1,k),p(1,k),p(1,k+1),p(-1,k+1)],[0,1,0],k===1?.94:.73);
    }
  }
  for(let i=0;i<18;i++){
    const z=toe-i*(toe-sill)/18;
    polygon(enamel,[ramp(74.61,z-.007,.01),ramp(75.39,z-.007,.01),
      ramp(75.39,z-.319,.01),ramp(74.61,z-.319,.01)],[0,1,0],1,charts.grip);
    if(i%5===2)for(const s of sides){
      const x=75+s*.247;
      polygon(amber,[ramp(75,z-.288,.014),ramp(x,z-.129,.014),
        ramp(x,z-.053,.014),ramp(75,z-.212,.014)],[0,1,0],.97);
    }
    for(const s of sides){
      const x=75+s*1.36;
      polygon(tire,[ramp(x-.054,z-.183,.029),ramp(x+.054,z-.073,.029),
        ramp(x+.054,z-.184,.029),ramp(x-.054,z-.294,.029)],[0,1,0]);
    }
  }
  const [lo,hi]=freight;
  box(silver,lo,[hi[0],deck+.095,hi[2]]);
  for(let i=0;i<2;i++)for(let j=0;j<3;j++){
    const y=deck+.101+j*.476,z=lo[2]+i*.645;
    box(parcel,[lo[0],y,z],[hi[0],y+.467,z+.631],.63+.1*i+.07*j);
    box(parcel,[lo[0]+.397,y,z-.002],[lo[0]+.481,y+.468,z+.633],1.32);
    print('waybill',lo[0]+.202,y+.118,z+.637,.344,.216);
    polygon(enamel,[[hi[0]+.003,y+.136,z+.474],[hi[0]+.003,y+.136,z+.154],
      [hi[0]+.003,y+.336,z+.154],[hi[0]+.003,y+.336,z+.474]],[1,0,0],1,charts.waybill);
  }
  for(const x of [73.34,73.92]){
    beam(navy,[x,deck+.031,hi[2]+.021],[x,hi[1],hi[2]+.021],.052);
    beam(navy,[x,hi[1],hi[2]+.021],[x,hi[1],lo[2]],.052);
    box(steel,[x-.049,deck+.481,hi[2]+.016],[x+.049,deck+.615,hi[2]+.065]);
    box(silver,[x-.032,deck+.512,hi[2]+.064],[x+.032,deck+.581,hi[2]+.074]);
  }
}

export { addTarmacAircraft, buildTarmacAircraft, tarmacAirframe };
