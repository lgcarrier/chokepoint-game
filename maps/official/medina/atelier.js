// The dyers' palette travels from the vats to the washing lines and souk.
// Two atlases keep every workshop in the same static material batches.
const {sin,cos,PI}=Math, tau=2*PI, signs=[-1,1];
const dyes=['#c03926','#165090','#ffbc28','#b45426','#f0ddb9','#8d1f20','#67402b','#57bdb8'];
const linen=['#bc4626','#1f4666','#da841f','#297674','#f0d8a5','#8c2636'];
const turn={S:[1,0],N:[-1,0],E:[0,1],W:[0,-1]};
const winding=[0,0,0];
const recipes=[0,2,1,4,3,5,2,0,6,3,4,1,6];
export function dyeIndex(seed){return recipes[seed%recipes.length];}

function textile(c,i,rnd){
  const base=linen[i%6],thread=i===4?'#aa4830':'#f1d59b',dark=i===1?'#182f46':'#562d2a';
  const rect=(color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
  const diamond=(x,y,s,color)=>{
    c.fillStyle=color;c.beginPath();c.moveTo(x-s,y);c.lineTo(x,y+s);c.lineTo(x+s,y);c.lineTo(x,y-s);c.fill();
  };
  rect(base,0,0,512,512);
  if(i<6){
    for(const x of [24,33,69,78]){
      c.strokeStyle=x===33?dark:thread;c.lineWidth=x===24?7:3;c.strokeRect(x,x,512-x*2,512-x*2);
    }
    for(let j=0;j<4;j++){
      c.translate(512,0);c.rotate(PI/2);
      for(let x=52;x<=460;x+=34){
        diamond(x,51,14,thread);diamond(x,51,8,dark);diamond(x,51,4,base);
      }
    }
    for(let row=0;row<7;row++)for(let col=0;col<7;col++){
      const x=106+50*col,y=106+50*row;
      diamond(x,y,20,dark);diamond(x,y,16,base);diamond(x,y,9,thread);diamond(x,y,4,dark);
    }
    if(i%3===0){
      // Nested chevrons run across the width of a flat-woven kilim.
      rect(base,82,82,348,348);
      c.save();c.beginPath();c.rect(82,82,348,348);c.clip();
      for(let j=0;j<8;j++)for(let col=0;col<4;col++){
        const x=125.5+87*col,y=75+j*52;
        for(const [r,ink] of [[44,dark],[36,thread],[28,base],[15,dark],[7,thread]])
          diamond(x,y,r,ink);
      }
      c.restore();
    }else if(i%3===1){
      // Eight-pointed stars with an alternating chain border.
      for(const [x,y,r] of [[143,143,63],[369,143,63],[143,369,63],[369,369,63],[256,256,110]]){
        for(const [q,color] of [[1,dark],[.93,thread],[.84,base],[.63,dark],[.49,thread],[.36,base]]){
          const side=q*r*.707;
          rect(color,x-side,y-side,2*side,2*side);diamond(x,y,q*r,color);
        }
        diamond(x,y,r*.2,thread);
      }
    }else{
      for(const y of [158,256,354]){
        c.save();c.translate(256,y);c.scale(1,.56);
        for(const [r,ink] of [[117,dark],[106,thread],[96,base],[71,dark],[59,thread],[48,base],[31,dark],[12,thread]])
          diamond(0,0,r,ink);
        c.restore();
      }
    }
  }else{
    // Sun-faded skin with darker edges and little scars in the grain.
    const g=c.createRadialGradient(220,230,5,256,256,311);
    g.addColorStop(0,'#ffe4b444');g.addColorStop(.75,'#842a1300');g.addColorStop(1,'#45150670');
    rect(g,0,0,512,512);
    for(let j=0;j<420;j++){
      const x=rnd()*500,y=rnd()*512;
      c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+2,y+4,x+3+rnd()*14,y+rnd()*11-4);
      c.strokeStyle=j%2?'#4218082c':'#fff1c926';c.lineWidth=.5+rnd();c.stroke();
    }
    // Coarse bleached selvedges. Hides and fruit sample inside these.
    for(const y of [19,482]){
      rect('#3517216e',0,y-4,512,17);
      rect('#fbe0afbf',0,y,512,3);rect('#fbe0afbf',0,y+7,512,2);
      for(let x=0;x<512;x+=18)diamond(x,y+4,3,thread);
    }
    for(const x of [16,490]){
      rect('#faf3d269',x,0,6,512);rect('#4e20207a',x+2,0,2,512);
    }
  }
  for(let j=0;j<512;j+=3){
    rect('#1e0e1120',j,0,1,512);rect('#fff1d320',0,j,512,1);
  }
}

function cane(c,rnd){
  c.fillStyle='#572e1e';c.fillRect(0,0,512,512);
  for(let y=0;y<512;y+=16){
    const band=y%144<32;
    for(let x=(y%32?0:-12);x<512;x+=24){
      const g=c.createLinearGradient(x,y,x,y+16);
      g.addColorStop(0,'#56291c');g.addColorStop(.24,band?'#bc7360':'#ebc289');
      g.addColorStop(.56,band?'#8d3729':'#ce8c4a');g.addColorStop(1,'#572e1e');
      c.globalAlpha=.72+rnd()*.28;
      c.fillStyle=g;c.fillRect(x+1,y,22,16);
      c.fillStyle='#4a201f65';c.fillRect(x+2,y,2,16);
      c.fillStyle='#ffd69780';c.fillRect(x+8,y+3,8,9);
    }
  }
  c.globalAlpha=1;
}

function clay(c,i){
  const glaze=['#ab5031','#996437','#217370','#335266'][i-12],g=c.createLinearGradient(0,0,0,512);
  g.addColorStop(0,'#4f261b');g.addColorStop(.12,glaze);g.addColorStop(.4,glaze);
  g.addColorStop(.42,'#b86536');g.addColorStop(.69,'#c67349');g.addColorStop(1,'#61331e');
  c.fillStyle=g;c.fillRect(0,0,512,512);
  for(let y=0;y<512;y+=6){
    c.fillStyle='#49201221';c.fillRect(0,y,512,2);
  }
  for(const y of [50,89,98,161,169,207,227,398,405]){
    c.fillStyle=y%2?'#eccc8b':'#432519';c.fillRect(0,y,512,4);
  }
  // Keep the hand-painted border periodic across the jar's UV seam.
  c.strokeStyle='#ffe8b7';c.lineWidth=3;
  for(let j=0;j<12;j++){
    const x=9+j*494/12;
    c.save();c.translate(x+494/24,132);
    if(i%2===0){
      for(let petal=0;petal<4;petal++){
        c.rotate(PI/2);c.beginPath();c.ellipse(0,13,4,8,0,0,tau);c.stroke();
      }
    }else{
      c.beginPath();c.moveTo(-21,-20);c.lineTo(0,18);c.lineTo(21,-20);c.stroke();
      c.beginPath();c.arc(0,-9,5,0,tau);c.stroke();
    }
    c.restore();
    c.beginPath();c.moveTo(x,253);c.bezierCurveTo(x+32,270,x+5,322,x+42,337);
    c.bezierCurveTo(x+19,293,x+34,296,x,253);
    c.fillStyle=i<14?'#713220be':glaze;c.fill();
    c.beginPath();c.arc(x+15,331,4,0,tau);c.fillStyle='#ffe8b7';c.fill();
    c.beginPath();c.arc(x+12,285,6,0,tau);c.stroke();
  }
  c.fillStyle='#7a3429';c.fillRect(0,357,512,19);
  c.fillStyle='#efc780';c.fillRect(0,361,512,4);
}

function pigment(c,i,rnd){
  c.fillStyle=dyes[i];c.fillRect(0,0,512,512);
  const g=c.createRadialGradient(256,256,16,256,256,256);
  g.addColorStop(0,'#ffd9b01f');g.addColorStop(.74,'#11051b08');g.addColorStop(.94,'#1806165f');g.addColorStop(1,'#120820d4');
  c.fillStyle=g;c.fillRect(0,0,512,512);
  // Turbulent wisps and foam at the meniscus, below the specular highlights.
  for(let j=0;j<400;j++){
    const a=rnd()*tau,r=232*Math.sqrt(rnd()),x=256+cos(a)*r,y=256+sin(a)*r;
    const drift=i===7?0:.91*sin(x*.019+y*.012+i*2.7)+.44*cos(y*.032+i);
    c.beginPath();c.ellipse(x,y,6+rnd()*53,1+rnd()*6,a+1.5+drift,0,tau);
    c.fillStyle=j%2?'#ffeec70d':'#230f350e';c.fill();
  }
  // Fine ochre streaks curl around slowly settling pockets of colour.
  for(let j=0;j<80;j++){
    const a=rnd()*tau,r=24+208*rnd(),len=.13+rnd()*.65;
    c.beginPath();
    for(let s=0;s<14;s++){
      const q=a+len*s/13,d=r+sin(4*q+i)*5+sin(11*q)*1.92
        +(i===7?0:sin(2*q+i*1.7)*(234-r)*.25);
      c.lineTo(256+d*cos(q),256+d*sin(q));
    }
    c.lineWidth=.7+1.7*rnd();c.strokeStyle=j%3?'#fff0c320':'#28112722';c.stroke();
  }
  for(let j=0;j<570;j++){
    const a=rnd()*tau,r=242-rnd()**4*142-7*(1+sin(a*5+i)),s=.3+rnd()**4*3.1;
    c.beginPath();c.arc(256+cos(a)*r,256+sin(a)*r,s,0,tau);
    c.strokeStyle='#fff2ca66';c.lineWidth=s*.62;c.stroke();
  }
}

function atlas(T,wet){
  let seed=1289;
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const canvas=document.createElement('canvas'),rows=wet?2:4;
  canvas.width=2048;canvas.height=512*rows;
  const c=canvas.getContext('2d');
  for(let i=0;i<rows*4;i++){
    c.save();c.translate(i%4*512,Math.floor(i/4)*512);c.beginPath();c.rect(0,0,512,512);c.clip();
    if(wet)pigment(c,i,rnd);else if(i<11)textile(c,i,rnd);else if(i===11)cane(c,rnd);else clay(c,i);
    for(let j=0;j<5000;j++){
      c.fillStyle=j%2?'#ffeacc23':'#240f1023';c.fillRect(rnd()*512,rnd()*512,1+rnd()*4,1+rnd()*2);
    }
    c.restore();
  }
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  return new T.MeshStandardMaterial({
    map,name:wet?'medina-pigments':'medina-market',side:T.DoubleSide,vertexColors:true,
    roughness:wet?.18:.77,bumpMap:map,bumpScale:wet?.004:.002
  });
}

function polish(wet,dry,clock){
  // The bottom atlas row holds ceramic vessels. Clear glaze stops at the
  // shoulder, leaving the exposed terracotta rough like the woven cloth.
  dry.customProgramCacheKey=()=>'medina-ware';
  dry.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      float glaze=smoothstep(.142,.151,vMapUv.y)*(1.-step(.25,vMapUv.y));
      roughnessFactor=mix(roughnessFactor,.243+.084*diffuseColor.g,glaze);
    `);
  };
  wet.customProgramCacheKey=()=>'medina-ripples';
  wet.onBeforeCompile=shader=>{
    shader.uniforms.mdClock={get value(){return clock.t;}};
    const coord='varying vec3 mdPoint;\n';
    shader.vertexShader=coord+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nmdPoint=position;');
    shader.fragmentShader=coord+'uniform float mdClock;\n'+shader.fragmentShader
      .replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        vec2 p=mdPoint.xz;
        float phase=mdClock*.72;
        vec2 warp=sin(mat2(4.7,8.3,-9.1,3.8)*p+phase*.43);
        vec2 slope=sin(mat2(12.1,6.8,-8.7,15.4)*p+phase+2.44*warp);
        slope+=.38*sin(p.yx*36.7+warp.yx*3.1-phase*2.);
        float flow=.029+.012*warp.y;
        // Fold the basin into eight sectors to find the closest splash.
        if(mdPoint.y>2.8){
          vec2 a=abs(p-vec2(47.,14.3));
          vec2 d=vec2(max(a.x,a.y),min(a.x,a.y))-vec2(1.0154,.4206);
          float dist=length(d);
          float wave=sin(63.*dist-9.*mdClock+.5*slope.x);
          float spray=1.-smoothstep(.04,.49,dist);
          flow+=.078*spray*wave;
          diffuseColor.rgb+=vec3(.32,.46,.46)*spray*spray*(.44+.29*wave);
        }
        normal=normalize(normal+mat3(viewMatrix)*vec3(slope.x,0.,slope.y)*flow);
      `);
  };
}

export function atelier(G,layout,k,mesh){
  const T=G.THREE,wet=atlas(T,true),dry=atlas(T,false);
  polish(wet,dry,G.time);
  // Sample a little inside the painted bleed on each chart.
  const chart=(id,u,v,rows=4)=>[(id%4+.018+u*.964)/4,1-(Math.floor(id/4)+.982-v*.964)/rows];
  function skin(id,points,uv,shade=1,material=dry){
    mesh.face(material,points,winding,shade,uv.map(([u,v])=>chart(id,u,v,material===wet?2:4)));
  }
  // Build smooth normals on an indexed grid before flattening it into the
  // market batch. This keeps broad folds soft at arm's length.
  function fabric(id,cols,rows,edge,hide){
    const geo=new T.PlaneGeometry(1,1,cols,rows);
    const {position,uv}=geo.attributes,color=new T.BufferAttribute(new Float32Array(position.count*3),3);
    for(let i=0;i<position.count;i++){
      const u=uv.getX(i),v=uv.getY(i),fade=Math.min(u,1-u,v,1-v);
      const shade=hide?.63+.32*Math.min(1,fade*7)+.067*sin(u*23+sin(v*11)):1;
      position.setXYZ(i,...edge(u,v));
      uv.setXY(i,...(hide?chart(id,.09+u*.82,.09+v*.82):chart(id,u,v)));
      color.setXYZ(i,shade,shade,shade);
    }
    geo.setAttribute('color',color);geo.computeVertexNormals();
    mesh.model(new T.Mesh(geo,dry));geo.dispose();
  }

  function orange(id,point,shade){
    const geo=new T.SphereGeometry(.081,8,5);
    const {position,uv}=geo.attributes,color=new T.BufferAttribute(new Float32Array(position.count*3),3);
    for(let i=0;i<position.count;i++){
      uv.setXY(i,...chart(id,.13+.74*uv.getX(i),.12+.76*uv.getY(i)));
      const gain=shade*(.83+position.getY(i)*2.7);
      color.setXYZ(i,gain*(id===9?3.5:1),gain*(id===9?1.4:1),gain*(id===9?.28:.61));
    }
    geo.setAttribute('color',color);
    const fruit=new T.Mesh(geo,dry);fruit.position.fromArray(point);
    mesh.model(fruit);geo.dispose();
  }

  for(const {kind,x,y,z,w,h,d,dir='S',seed} of layout.props){
    const [c,s]=turn[dir];
    const p=(u,v,t)=>[x+c*u+s*t,y+v,z-s*u+c*t];
    const pole=(a,b,r=.046,m=k.wood)=>mesh.beam(m,p(...a),p(...b),r);
    function block(m,u,v,t,width,height,depth,shade=1){
      const [a,b,e]=p(u,v,t),dx=(s?depth:width)/2,dz=(s?width:depth)/2;
      mesh.box(m,a-dx,b,e-dz,a+dx,b+height,e+dz,{shade});
    }
    function spin(m,u,v,t,profile,n=16){
      mesh.lathe(m,...p(u,v,t),profile,n);
    }
    // Closed disk with a radial UV projection. Increasing angle faces down.
    function pool(id,u,v,t,r,n=24,angle=0){
      // Vary the stirring centre and orientation without moving the meniscus.
      const phase=id===7?0:seed*2.4;
      const hub=id===7?[.5,.5]:[.5+.117*cos(phase),.5+.121*sin(phase)];
      const edge=a=>p(u+r*cos(a),v,t+r*sin(a)),uv=a=>[.5+.5*cos(a+phase),.5+.5*sin(a+phase)];
      for(let j=0;j<n;j++){
        const a=angle+tau*j/n,b=angle+tau*(j+1)/n;
        skin(id,[p(u,v,t),edge(b),edge(a)],[hub,uv(b),uv(a)],1,wet);
      }
    }

    if(kind==='vat'){
      const id=dyeIndex(seed),r=w*.5,n=28;
      const angle=tau*(seed%n)/n,a=j=>angle+tau*j/n;
      const ring=(i,v,radius)=>p(cos(a(i))*radius,v,sin(a(i))*radius);
      spin(k.darkStone,0,0,0,[[0,r*.98],[.08,r],[.19,r*.985],[h-.19,r*.951],[h-.16,r*.978]],n);
      const wall=(i,v,relief=.008)=>ring(i,v,r*(.985-.034*(v-.19)/(h-.38))+relief);
      const along=(i,t,v,relief)=>{
        const a=wall(i,v,relief),b=wall(i+1,v,relief);
        return a.map((q,j)=>q+t*(b[j]-q));
      };
      spin(k.shadow,0,0,0,[[h-.178,r*.96],[h-.057,r*.96],[h-.057,r*.76],[h-.223,r*.76]],n);
      // Chiselled blocks have independent head joints, bevels and a rolled
      // inner lip. A dark annulus beneath the blocks closes the mortar gaps.
      for(let i=0;i<n;i++){
        // The darkened lower course is laid with staggered joints. Dye runs
        // follow the stone plane all the way down, including the taper.
        for(let j=0;j<2;j++){
          const bottom=.193+j*(h-.38)*.5,top=bottom+(h-.38)*.5-.008;
          const joint=(i+j)%2,inset=joint*.026,tone=.61+j*.168+.093*sin((i+joint+seed)*3.771);
          mesh.face(k.marble,[along(i,inset,bottom),along(i,inset,top),along(i,1,top),along(i,1,bottom)],winding,tone);
        }
        const lo=i+.014,hi=i+.986,H=h-.009*sin(i*18+seed);
        const shade=.91+.13*cos(i*72+seed),rim=[
          [h-.17,r*.95],[h-.145,r*.985],[H-.023,r*.99],[H,r*.97],
          [H-.012,r*.796],[H-.04,r*.773],[h-.178,r*.76]
        ];
        // The first 0.41 m quarry course has six 0.8 m blocks. Take a piece
        // from inside one block so no wall mortar crosses a capstone.
        const center=.4+.8*((i+seed)%6);
        const course=[.063,.093,.211,.241,.078,.109,.226];
        for(let j=1;j<rim.length;j++){
          const lower=rim[j-1],upper=rim[j],a=course[j-1],b=course[j];
          mesh.face(k.limestone,[ring(lo,...lower),ring(lo,...upper),ring(hi,...upper),ring(hi,...lower)],winding,shade,
            [[center-.136,a],[center-.136,b],[center+.136,b],[center+.136,a]]);
        }
        // Dyestuffs sunk into the brick around the water line.
        skin(id,[ring(i,h-.2,r*.736),ring(i,h-.073-.029*sin(i*8+seed),r*.762),
          ring(i+1,h-.073-.029*sin((i+1)*8+seed),r*.762),ring(i+1,h-.2,r*.736)],
          [[.3,.4],[.3,.6],[.7,.6],[.7,.4]],.54,wet);
        if((i+seed)%11===0){
          // A spill crosses the same chamfered block as its runnels.
          const spill=(j,sign)=>{
            const [v,radius]=rim[j];
            const u=.41+.07*sin(j*2+seed+i)+sign*(.138+.091*sin(j+seed)+.063*sin(i+j*3));
            const R=radius+(j<3?.004:j>4?-.004:0);
            const V=v+(j===0?-.004:j>=2?.004:0);
            const A=ring(lo,V,R),B=ring(hi,V,R);
            return A.map((q,t)=>q+u*(B[t]-q));
          };
          for(let j=0;j<6;j++)skin(id,[spill(j,-1),spill(j,1),spill(j+1,1),spill(j+1,-1)],
            [[.18,.31],[.31,.31],[.31,.48],[.18,.48]],.67,wet);
          for(let j=0;j<3;j++){
            const u=.18+j*.226,radius=[.055,.1,.032][j],len=(.13+.16*sin(i+seed+j)**2)*(j===1?1.42:.82);
            const drop=(side,v)=>along(i,u+side*radius*(1-v*.65)+.04*sin(4*v),h-.173-len*v,.012);
            const point=along(i,u+.04*sin(4),h-.184-len,.012);
            skin(id,[drop(-1,0),drop(1,0),drop(1,1),point,drop(-1,1)],
              [[.3,.7],[.5,.7],[.5,.3],[.45,.2],[.3,.3]],.52+j*.08,wet);
          }
        }
      }
      pool(id,0,h-.145,0,r*.755,n,angle);
      // Flecks of dried pigment run out from the stained rims.
      for(let j=0;j<13;j++){
        const A=angle+j*.072,R=r+.097+.375*sin(j*7.19)**2;
        const a=R*cos(A),b=R*sin(A),size=.014+.048*sin(j*4+seed)**4;
        skin(id,[p(a-size,.006,b),p(a,.006,b+size),p(a+size,.006,b),p(a,.006,b-size*1.2)],
          [[.2,.3],[.2,.5],[.4,.5],[.4,.3]],.79,wet);
      }
    }

    if(kind==='fountain'){
      const r=w/2;
      spin(k.marble,0,0,0,[[0,r],[.1,r],[.14,r-.044],[.17,r-.13],[.36,r-.13],
        [.37,r-.082],[.44,r-.079],[.47,r-.109],[.47,r-.31],[.44,r-.34],[.27,r-.34]],8);
      // Precisely six rosettes fit each side of the octagon. Separate brass
      // fillets run along the joints between fired tile and travertine.
      for(let j=0;j<8;j++){
        const side=(i,v,d=.124)=>p(cos(i*PI/4)*(r-d),v,sin(i*PI/4)*(r-d));
        mesh.face(k.tile,[side(j,.176),side(j,.349),side(j+1,.349),side(j+1,.176)],winding,1,
          [[0,0],[0,.45],[2.727,.45],[2.727,0]]);
        for(const v of [.163,.349])mesh.face(k.brass,[side(j,v,.109),side(j,v+.016,.109),
          side(j+1,v+.016,.109),side(j+1,v,.109)],winding);
        for(const d of [.144,.262])mesh.face(k.brass,[side(j,.474,d),side(j+1,.474,d),
          side(j+1,.474,d+.009),side(j,.474,d+.009)],[0,1,0]);
        const inset=(t,d)=>{
          const a=side(j,.474,d),b=side(j+1,.474,d);
          return a.map((v,i)=>v+t*(b[i]-v));
        };
        for(let i=0;i<6;i++){
          const t=(i+.5)/6;
          mesh.face(k.enamel,[inset(t-.039,.207),inset(t,.164),inset(t+.039,.207),inset(t,.25)],[0,1,0]);
        }
      }
      pool(7,0,.35,0,r-.33,8);
      spin(k.marble,0,0,0,[[.34,.48],[.46,.48],[.52,.4],[.54,.32],[.68,.247],
        [.92,.204],[1,.28],[1.048,.4],[1.16,.618],[1.23,.65],[1.266,.58],[1.16,.475]],24);
      spin(k.brass,0,0,0,[[.51,.45],[.55,.44],[.59,.32],[.601,.32]],24);
      spin(k.tile,0,0,0,[[.675,.25],[.726,.288],[.82,.288],[.914,.216]],16);
      spin(k.brass,0,0,0,[[1.156,.625],[1.195,.649],[1.216,.647]],24);
      spin(k.tile,0,0,0,[[1.065,.442],[1.155,.621]],24);
      spin(k.brass,0,0,0,[[1.032,.391],[1.063,.444]],24);
      pool(7,0,1.232,0,.56);
      // Round the turned brass separately from the cut edges of the basin.
      const curve=[[1.21,.18],[1.27,.18],[1.35,.1],[1.382,.074],[1.40,.077],
        [1.44,.115],[1.47,.127],[1.50,.13],[1.53,.125],[1.56,.109],[1.61,.035],[h,0]];
      const lathe=new T.LatheGeometry(curve.map(([v,r])=>new T.Vector2(r,v)),24);
      const finial=new T.Mesh(lathe,k.brass);finial.position.set(x,y,z);
      mesh.model(finial);lathe.dispose();
      // Each spout leaves a curved jet and a ring of foam at the splash.
      for(let j=0;j<8;j++){
        const a=(j+.5)*tau/8;
        const at=(r,v)=>[r*cos(a),v,r*sin(a)];
        mesh.beam(k.brass,p(...at(.56,1.183)),p(...at(.69,1.183)),.033,.033,8);
        mesh.beam(k.brass,p(...at(.668,1.183)),p(...at(.698,1.183)),.045,.045,8);
        const jet=t=>at(.68+.419*t,1.184-.837*t*t);
        const stream=(t,b)=>{
          const [u,v,d]=jet(t),r=.017-.006*t+.002*sin(t*21+j);
          return p(u+r*cos(b),v+.414*r*cos(b-a),d+r*sin(b));
        };
        for(let i=0;i<9;i++)for(let k=0;k<4;k++){
          const lo=i/9,hi=(i+1)/9,A=k*PI/2,B=A+PI/2;
          skin(7,[stream(hi,A),stream(lo,A),stream(lo,B),stream(hi,B)],
            [[.3,.4],[.3,.6],[.7,.6],[.7,.4]],k===1?2.15:1.3,wet);
        }
      }
    }

    function jar(u,v,t,R,H,id,n=14){
      const profile=[[0,.52],[.046,.59],[.13,.62],[.31,.84],[.53,1],[.67,.97],[.76,.84],
        [.82,.65],[.87,.46],[.94,.455],[.959,.55],[.99,.55],[1,.48],[1,.38],[.915,.37]];
      // Alternate round-shouldered storage jars with narrower amphorae.
      const edge=(i,[a,b])=>{
        const neck=id%2&&a>.66?1-.27*sin((a-.66)*PI/.34):1;
        return p(u+R*b*neck*cos(i*tau/n),v+H*a,t+R*b*neck*sin(i*tau/n));
      };
      for(let i=0;i<n;i++)for(let j=1;j<profile.length;j++){
        const low=profile[j-1],high=profile[j],U=i/n,V=(i+1)/n;
        skin(id,[edge(i,low),edge(i,high),edge(i+1,high),edge(i+1,low)],
          [[U,low[0]],[U,high[0]],[V,high[0]],[V,low[0]]],j>13?.6:1);
      }
      spin(k.shadow,u,v,t,[[H*.924,R*.387],[H*.923,0]],n);
      if(H>.9)for(const sign of signs){
        const handle=(a,b)=>{
          const r=.029*cos(b);
          return p(u+sign*(R*.67+(.41*R+r)*cos(a)),v+.805*H+(.113*H+r)*sin(a),t+.029*sin(b));
        };
        for(let j=0;j<9;j++)for(let k=0;k<6;k++){
          const A=-1.54+j*.457,B=A+.457,a=k*PI/3,b=a+PI/3;
          skin(id,[handle(A,a),handle(A,b),handle(B,b),handle(B,a)],
            [[.42,.602],[.55,.602],[.55,.65],[.42,.65]]);
        }
      }
    }

    if(kind==='pots'){
      const side=seed%2?1:-1,offset=w*.209*side;
      jar(-offset,0,-d*.111,w*.223,h,12+seed%4,18);
      jar(offset,0,-d*.165,w*.173,h*.712,12+(seed+1)%4);
      jar(w*.054*side,0,d*.272,w*.145,h*.459,12+(seed+3)%4,12);
    }

    // Drapery spans the tie points. The cloth falls under its own weight,
    // with fuller folds and a little torsion towards the loose selvedge.
    function drape(id,U,top,T,width,height,phase,hide=false){
      const cols=12,rows=hide?10:5;
      const edge=(u,v)=>{
        const leg=sin(PI*v),wave=sin(17*u+phase+.6*v),f=1-v;
        const back=hide?.63+.24*leg+.12*cos(tau*2.2*v+.31*phase)+.045*sin(v*29):1;
        const rag=hide?.054*cos(10*u+phase)+.037*sin(21*u):.016*cos(7*u+phase);
        return p(U+width*(u-.5)*back+.045*f*sin(phase),top-height*f*(1+rag)-.055*sin(u*PI)*v,
          T+wave*(.014+.057*f)+f*.051*cos(phase+2*u));
      };
      fabric(id,cols,rows,edge,hide);
      if(id<6)for(let i=0;i<cols;i++){
        const a=edge((i+.4)/cols,0),b=edge((i+.6)/cols,0),length=.064+.012*sin(i+phase);
        const tip=q=>[q[0]+.007*s,q[1]-length,q[2]+.007*c];
        mesh.face(k.cloth,[a,tip(a),tip(b),b],[s,0,c]);
      }
      for(const i of [.1,.9]){
        const [a,b,c]=edge(i,1);
        mesh.beam(k.wood,[a,b-.066,c],[a,b+.061,c],.017,.021);
        if(kind==='rack'){
          const kx=U+width*(i<.5?-.26:.26);
          mesh.beam(k.brass,[a,b+.021,c],p(kx,h-.061,0),.009);
          const stop=.073*Math.sign(T);
          mesh.beam(k.cloth,edge(i,0),p(kx,.35,stop),.009);
          mesh.beam(k.brass,p(kx,.35,0),p(kx,.35,stop*1.09),.017);
        }
      }
    }

    if(kind==='bundles'){
      block(k.wood,0,h,0,w,.088,.11);
      for(const sign of signs)block(k.iron,sign*(w*.5-.14),h-.14,-.096,.065,.24,.29);
      for(let i=0;i<4;i++){
        const textile=x<55;
        drape(textile?(i+seed)%6:6+(i+seed)%5,(i-1.5)*.758,h,.067,.73,
          h*(.74+.16*sin(i+seed)),seed+i,!textile);
      }
    }
    if(kind==='rack'){
      for(const sign of signs){
        const u=sign*(w*.5-.126);
        block(k.wood,u,0,0,.19,.126,d*.962);
        block(k.wood,u,.12,0,.17,h-.12,.17);
        for(const side of signs)pole([u,.116,side*d*.435],[u,.817,0],.046);
        block(k.iron,u,h-.231,0,.185,.104,.184);
        for(const v of [.126,.754,h-.186])pole([u,v,-.106],[u,v,.106],.025,k.brass);
      }
      for(const v of [.367,h-.128])block(k.wood,0,v-.058,0,w,.116,.133);
      for(let j=0;j<3;j++){
        const id=6+(j*3+seed)%5,u=(j-1)*w*.284;
        for(const sign of signs){
          drape(id,u,h-.075,.109*sign,w*.277,h*(.664+.038*sin(seed*8+j+sign)),j+seed,true);
        }
        block(k.brass,u,h-.058,0,.045,.021,.25);
      }
      jar(w*.295,0,d*.289,.221,.473,12+seed%4);
    }

    if(kind==='line'){
      const cord=u=>[w*(u-.5),h-1.2*u*(1-u),0],n=Math.floor(w/.925);
      // Leave a sightline through the drying line to A's stair arch.
      const stairArch=x===10&&z===58.7;
      for(let i=0;i<n;i++){
        const u=(i+.5)/n,[a,b]=cord(u),j=i+seed;
        pole(cord(i/n),cord(u),.013);
        pole(cord(u),cord((i+1)/n),.013);
        if(stairArch&&Math.abs(a)<1)continue;
        const spacing=3+seed%3,step=1+seed%4;
        const cloth=(i+seed*2)%spacing?6+(seed*3+i*step)%5:(seed+i*5)%6;
        drape(cloth,a,b,0,w/n*.842,h*(.6+.11*sin(j*12)),j);
      }
    }

    if(kind==='stall'){
      const id=seed%6,r=w/2-.119,f=d/2-.119;
      const canopy=(a,b)=>p((a-.5)*w,h-.078-.27*sin(PI*a)-.55*b-.13*sin(PI*b),d*(b-.5));
      for(const side of signs){
        const u=side*r;
        for(const v of [-f,f]){
          const height=h-(v<0?.032:.583);
          block(k.wood,u,0,v,.106,height,.106);
          block(k.brass,u,height-.177,v,.118,.068,.118);
          pole([u,height-.75,v],[u-side*.446,height-.14,v],.028);
        }
        for(let i=0;i<5;i++){
          const spar=b=>p(u,h-.173-.55*b-.13*sin(PI*b),d*(b-.5));
          mesh.beam(k.wood,spar(i/5),spar((i+1)/5),.038);
        }
      }
      for(const end of [0,1])for(let j=0;j<8;j++)mesh.beam(k.wood,canopy(j/8,end),canopy((j+1)/8,end),.031);
      for(let j=0;j<12;j++){
        const a=j/12,b=(j+1)/12,sail=6+(j%3?seed%4:4);
        for(let i=0;i<5;i++){
          const lo=i/5,hi=(i+1)/5;
          const panel=[canopy(a,lo),canopy(a,hi),canopy(b,hi),canopy(b,lo)];
          skin(sail,panel,[[0,lo],[0,hi],[1,hi],[1,lo]]);
          layout.rainFaces.push(panel);
        }
        const fringe=u=>{
          const [a,b,c]=canopy(u,1);
          return [a,b-.16-.069*sin((u*12-j)*PI),c];
        };
        for(const l of [a,a+1/24]){
          const r=l+1/24;
          const start=(l-a)*12,end=(r-a)*12;
          skin(sail,[fringe(l),fringe(r),canopy(r,1),canopy(l,1)],[[start,0],[end,0],[end,.36],[start,.36]]);
        }
        // Tied wool tassels, visible against the shadow under the awning.
        const [X,Y,Z]=fringe((a+b)/2);
        mesh.lathe(k.brass,X,Y-.028,Z,[[0,.018],[.028,.017]],5);
        mesh.lathe(k.cloth,X,Y-.097,Z,[[0,.021],[.069,.009]],5);
      }
      for(let j=-1;j<=1;j++){
        const u=j*w*.275;
        drape((id+j+6)%6,u,h-.478,-f+.13,w*.262,1.97,seed+j);
      }
      pole([-r,h-.478,-f+.13],[r,h-.478,-f+.13]);
      const counter=f-.389;
      for(let j=0;j<5;j++)block(k.wood,0,.025+j*.153,counter,2*r-.14,.146,.686,.72+.057*j);
      block(k.wood,0,.787,counter,2*r-.108,.089,.79);
      for(const sign of signs){
        const at=sign*(r-.284);
        block(k.iron,at,0,counter,.068,.82,.711);
        for(const v of [.13,.72])pole([at,v,counter+.35],[at,v,counter+.37],.018,k.brass);
        block(k.brass,at,.753,counter+.36,.113,.047,.016);
      }
      drape(id,0,.877,counter+.426,1.219,.681,seed);
      for(let j=0;j<5;j++){
        const u=(j-2)*.59,level=.876;
        const citrus=(j+seed)%3===0;
        if(citrus||j%2===0){
          const profile=[[0,.151],[.026,.166],[.152,.246],[.163,.25],[.188,.246],[.174,.214]];
          const edge=(i,[v,r])=>p(u+r*cos(i*PI/8),level+v,counter+r*sin(i*PI/8));
          for(let i=0;i<16;i++)for(let j=1;j<profile.length;j++){
            const lo=profile[j-1],hi=profile[j],a=i%8/8,b=a+.125;
            skin(11,[edge(i,lo),edge(i,hi),edge(i+1,hi),edge(i+1,lo)],
              [[a,lo[0]*5],[a,hi[0]*5],[b,hi[0]*5],[b,lo[0]*5]],j===3?.66:1);
          }
          spin(k.shadow,u,level,counter,[[.101,.209],[.119,.214]],12);
        }else{
          spin(k.brass,u,level,counter,[[0,.104],[.043,.109],[.115,.205],[.163,.25],[.184,.244],[.173,.217]],14);
        }
        if(citrus){
          // Pyramids of oranges and limes.
          for(let i=0;i<7;i++){
            const radius=i===6?0:.145;
            const [a,b]=[u+radius*cos(i*PI/3),counter+radius*sin(i*PI/3)];
            const centre=level+(i===6?.286:.188);
            orange((j+seed)%2?8:9,p(a,centre,b),1+.19*sin(seed+i));
            const side=i%2?1:-1;
            mesh.face(k.shutter,[p(a,centre+.076,b),p(a+.037*side,centre+.091,b-.021),
              p(a+.083*side,centre+.097,b+.01),p(a+.032*side,centre+.088,b+.024)],[0,1,0]);
          }
        }else{
          const spice=[6,8,10,6,8][(seed+j)%5],height=.323+.037*sin(j+seed);
          // Share the two rings of loose spice to smooth their normals.
          const pile=new T.BufferGeometry(),indices=[],points=p(u+.019,level+height,counter-.014);
          const uv=chart(spice,.53,.48);
          for(let i=0;i<16;i++){
            const a=i*PI/8,r=.077+.012*cos(3*a+j),A=i*2+1,B=((i+1)%16)*2+1;
            points.push(...p(u+r*cos(a),level+height-.054+.007*cos(5*a),counter+r*sin(a)),
              ...p(u+.226*cos(a),level+.169,counter+.226*sin(a)));
            for(const t of [.14,.39])uv.push(...chart(spice,.5+t*cos(a),.5+t*sin(a)));
            indices.push(0,B,A,A,B,B+1,A,B+1,A+1);
          }
          pile.setAttribute('position',new T.Float32BufferAttribute(points,3));
          pile.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
          pile.setIndex(indices);pile.computeVertexNormals();
          mesh.model(new T.Mesh(pile,dry));pile.dispose();
          if(j%2)pole([u-.087,level+.204,counter],[u-.18,level+.401,counter-.02],.013,k.wood);
        }
      }
      for(const sign of signs)jar(sign*(r-.292),0,-f+.48,.251,.75,12+(seed+(sign+1))%4);
    }
  }
}
