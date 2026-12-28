// Refit two cells of the map's own equipment sheet. A radar repeater
// and a plotting table alternate with the original radio racks.
function instruments(k){
  const map=k.service.windowGlass.map,c=map.image.getContext('2d');
  for(const i of [1,3]){
    c.save();c.translate(512*i,512);
    c.fillStyle='#0e2028';c.fillRect(0,158,512,354);
    c.fillStyle=i===1?'#3e5661':'#8c6047';c.fillRect(0,162,512,72);
    for(let j=0;j<16;j++){
      c.fillStyle=j%4?'#131f28':'#f9ae62';c.fillRect(j*32+11,187,14,9);
    }
    c.translate(i===1?193:308,329);
    c.fillStyle='#2f4249';c.fillRect(-143,-132,286,251);
    c.fillStyle='#0a1822';c.fillRect(-132,-119,264,226);
    if(i===1){
      c.strokeStyle='#4ae2b1';c.lineWidth=3;
      for(const r of [29,59,88]){
        c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.stroke();
      }
      for(let j=0;j<12;j++){
        c.fillStyle='#6ed7bd';c.fillRect(-1,84,2,11);c.rotate(Math.PI/6);
      }
      c.fillStyle='#96ff92';c.fillRect(-2,-87,4,87);
      for(const [x,y] of [[31,-66],[-29,9],[16,32]])c.fillRect(x,y,9,7);
    }else{
      c.fillStyle='#427c96';c.fillRect(-115,-106,230,198);
      c.fillStyle='#d1bd89';
      for(let x=-115;x<115;x+=5){
        const v=Math.floor(54+19*Math.sin(x*.06)-x*.28);
        c.fillRect(x,-106,5,v);c.fillRect(x,v+7,5,85-v);
      }
      for(let j=-3;j<4;j++){
        c.fillStyle='#ffffff75';c.fillRect(j*32,-106,1,198);c.fillRect(-115,j*29,230,1);
      }
    }
    c.restore();
  }
  map.needsUpdate=true;
}

// The wheelhouse is a sealed room with reverse-raked windscreens.
function wheelhouse({T,draw,cub,k,panel}){
  const {polygon,beam}=draw;
  instruments(k);
  const plaque=document.createElement('canvas');
  plaque.width=1024;plaque.height=256;
  const c=plaque.getContext('2d');
  c.fillStyle='#162f45';c.fillRect(0,0,1024,256);
  c.fillStyle='#f1efe2';c.fillRect(7,7,1010,242);
  c.fillStyle='#b82425';c.beginPath();c.arc(128,128,95,0,Math.PI*2);c.fill();
  c.fillStyle='#fff9e8';c.fillRect(58,106,140,44);
  c.fillStyle='#163046';c.font='900 95px Arial, sans-serif';c.fillText('TIMONERIE',254,117,732);
  c.font='bold 68px Arial, sans-serif';c.fillText('ACCÈS RÉSERVÉ',254,203,725);
  const map=new T.CanvasTexture(plaque);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  const sign=new T.MeshStandardMaterial({name:'ferry-wheelhouse',map,roughness:.58});
  function side(x,z,nx,nz,length,count){
    const half=length/2, aft=nx===-1;
    const at=(u,h,v)=>[x+nz*u+nx*v,7.6+h,z-nx*u+nz*v];
    const part=(m,u,h,v,w,H,d)=>cub(m,...at(u,h,v),nz?w:d,H,nz?d:w);
    const pane=(u,h,t=0)=>at(u,h,.011+.155*Math.max(0,h-1.34)+t);
    const N=[nx,0,nz];
    // Flush cast corners meet on the diagonal as the wheelhouse flares out.
    const corner=(s,h)=>pane(s*(half+.011+.155*(h-1.34)),h);
    polygon(k.white,[corner(-1,1.34),corner(1,1.34),corner(1,3.76),corner(-1,3.76)],N);
    part(k.metal,0,1.299,.036,aft?11.65:length+.112,.058,.096);
    const span=length-(aft?4.54:.31),step=span/count;
    for(let i=0;i<count;i++){
      const u=-span/2+step*(i+.5),w=step/2-.048;
      function outline(m,margin,t,shade,id){
        const width=w-margin,low=1.425+margin,high=3.46-margin,r=.119-margin*.36;
        const frame=[[-width+r,low],[width-r,low],[width,low+r],[width,high-r],
          [width-r,high],[-width+r,high],[-width,high-r],[-width,low+r]];
        const chart=k.service.charts[id];
        const uv=chart&&frame.map(([a,h])=>[
          chart[0][0]+(chart[1][0]-chart[0][0])*(.5+a/(2*width)),
          chart[0][1]+(chart[2][1]-chart[0][1])*(h-low)/(high-low)
        ]);
        polygon(m,frame.map(([a,h])=>pane(u+a,h,t)),N,shade,uv);
      }
      outline(k.metal,0,.008,.85);
      outline(k.rubber,.038,.017,1);
      outline(k.service.windowGlass,.101,.023,.95,'cabin'+[2,1,0,2,3,0,1,2][i]);
      if(i===1||i===count-2){
        const slats=i===1?4:8;
        for(let j=0;j<slats;j++){
          const h=3.338-j*.056;
          beam(k.steel,pane(u-w+.14,h,.048),pane(u+w-.14,h,.048),.036,.043);
        }
      }
      for(const s of [-1,1])
        beam(k.iron,pane(u+s*(w-.025),1.56,.036),pane(u+s*(w-.025),3.32,.036),.035);
      if(nx===1){
        // Pantograph wipers parked along the sill.
        for(const t of [-.042,.042])
          beam(k.black,pane(u+t,3.48,.065),pane(u+.42+t,2.28,.075),.025);
        beam(k.dark,pane(u+.59,1.68,.082),pane(u+.25,2.96,.082),.045);
        part(k.dark,u,3.461,.41,.266,.126,.099);
      }
    }
    if(aft){
      panel('ship',x-.021,8.094,z,4.32,.687,nx,nz);
      for(const s of [-1,1])panel('crest',x-.022,8.105,z+s*2.71,.77,.77,nx,nz);
      part(k.teal,0,.379,.013,11.85,.056,.038);
      part(k.brass,0,.456,.013,11.85,.026,.038);
      for(const s of [-1,1]){
        const u=s*6.72;
        // Deep jambs project past the sloped fascia at the head of the door.
        part(k.iron,u,.04,.107,1.436,2.462,.216);
        part(k.white,u,.108,.22,1.321,2.308,.045);
        part(k.navy,u,1.319,.249,.809,.845,.038);
        part(k.glass,u,1.375,.274,.71,.738,.042);
        part(k.metal,u,1.066,.251,.133,.165,.029);
        part(k.dark,u+s*.091,1.143,.291,.275,.047,.073);
        part(k.metal,u,.109,.246,1.303,.215,.018);
        part(k.steel,u,.598,.246,.937,.248,.018);
        polygon(sign,[at(u-.448,.61,.257),at(u+.448,.61,.257),at(u+.448,.834,.257),
          at(u-.448,.834,.257)],N,1,[[0,0],[1,0],[1,1],[0,1]]);
        part(k.iron,u-s*.83,1.044,.076,.166,.285,.158);
        part(k.navy,u-s*.83,1.079,.158,.121,.205,.017);
        part(k.amber,u-s*.83,1.241,.172,.084,.021,.018);
        for(const a of [-.035,0,.035])for(const h of [1.109,1.149,1.189])
          part(k.white,u-s*.83+a,h,.17,.023,.023,.013);
        for(const h of [.334,1.026,2.083])part(k.metal,u+s*.65,h,.234,.112,.222,.119);
        part(k.dark,u,2.854,.286,.551,.191,.175);
        part(k.glow,u,2.876,.364,.405,.124,.07);
      }
    }
    for(const s of [-1,1]){
      const u=s*(aft?4.56:half-1.186);
      part(k.iron,u,.503,.014,1.039,.542,.047);
      for(let i=0;i<7;i++)part(k.white,u,.541+i*.074,.047,.959,.031,.065);
      part(k.metal,s*(half-.12),0,.036,.081,1.32,.083);
    }
  }
  side(86,24,-1,0,16,6);side(94,24,1,0,16,8);
  side(90,16,0,-1,8,4);side(90,32,0,1,8,4);
  cub(k.navy,90,11.185,24,8.927,.118,16.927);
  cub(k.white,90,11.303,24,9.206,.353,17.206);
  cub(k.metal,90,11.656,24,9.223,.077,17.223);
  cub(k.white,90,11.733,24,9.024,.059,17.024);
  // Twin perimeter safety rails, stanchions and toe rail.
  function rail(x,z,X,Z,n){
    const p=(t,h)=>[x+t*(X-x),11.792+h,z+t*(Z-z)];
    for(let i=0;i<=n;i++)beam(k.metal,p(i/n,0),p(i/n,1.038),.051);
    for(const h of [.493,1.018])beam(k.metal,p(0,h),p(1,h),.053);
    beam(k.white,p(0,.077),p(1,.077),.059,.154);
  }
  for(const s of [-1,1]){
    rail(85.774,24+s*8.22,94.226,24+s*8.22,5);
    rail(90+s*4.226,15.78,90+s*4.226,32.22,10);
  }
}

// Two satellite domes flank a raked steel mast carrying the array, nav lights,
// signal yards, VHF whip aerials and the vertical ladder on the aft face.
function mast({T,draw,cub,k,pipe,signals}){
  const {beam,polygon}=draw;
  const green=new T.MeshStandardMaterial({color:0x269c71,emissive:0x18af7e,emissiveIntensity:1.73});
  green.name='ferry-starboard-lens';
  const x=89,z=24;
  cub(k.navy,x,11.792,z,2.26,.167,2.092);
  cub(k.white,x,11.959,z,2.021,.479,1.746);
  const at=(y,s,t)=>{
    const a=(y-12.438)/5.882;
    return [x-.734*a+s*(.646-.526*a),y,z+t*(.357-.222*a)];
  };
  const foot=[],head=[];
  for(const [s,t] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
    foot.push(at(12.438,s,t));head.push(at(18.32,s,t));
  }
  for(let i=0;i<4;i++){
    const j=(i+1)%4;
    polygon(k.white,[foot[i],foot[j],head[j],head[i]],[[0,0,-1],[1,0,0],[0,0,1],[-1,0,0]][i]);
  }
  polygon(k.metal,head,[0,1,0]);
  for(const s of [-1,1])beam(k.metal,at(12.438,-1,s*.72),at(16.85,-1,s*.72),.051);
  for(let i=0;i<15;i++){
    const h=12.65+i*.298;
    beam(k.iron,at(h,-1,-.72),at(h,-1,.72),.03);
  }
  for(const s of [-1,1]){
    beam(k.white,[89.77,12.016,z+s*.74],[88.78,14.387,z+s*.105],.276,.212);
    beam(k.white,[89.019,14.312,z],[88.468,15.784,z+s*3.039],.113,.126);
    beam(k.iron,[88.472,17.684,z],[88.468,15.784,z+s*4.072],.024);
    pipe(k.metal,[88.468,15.766,z+s*4.072],[88.468,17.067,z+s*4.072],.036);
    pipe(k.metal,[88.468,15.766,z+s*2.72],[88.468,16.627,z+s*2.72],.043);
    // The outboard navigation lenses sit on opposing bridge wings.
    const L=z+s*7.65;
    cub(k.white,92.536,11.792,L,.393,1.071,.417);
    pipe(k.dark,[92.536,12.86,L],[92.536,13.036,L],.236);
    pipe(s===1?green:k.amber,[92.536,13.036,L],[92.536,13.28,L],.164);
    pipe(k.metal,[92.536,13.28,L],[92.536,13.346,L],.192);
    const D=z+s*5;
    pipe(k.iron,[91.428,11.792,D],[91.428,12.448,D],.243);
    pipe(k.white,[91.428,12.448,D],[91.428,12.627,D],.579,18);
    const shell=new T.SphereGeometry(.738,20,12);
    const dome=new T.Mesh(shell,k.white);
    dome.position.set(91.428,13.135,D);
    draw.model(dome);shell.dispose();
    pipe(k.steel,[91.428,13.114,D],[91.428,13.166,D],.745,20);
    // Aft guy stays join the mast below the antenna.
    beam(k.iron,[86.475,11.81,z+s*6.054],[88.374,17.276,z+s*.126],.022);
  }
  cub(k.white,88.468,15.758,z,.221,.191,8.713);
  cub(k.white,89.385,16.922,z,2.13,.175,1.267);
  beam(k.metal,[88.594,15.693,z],[90.236,17.006,z],.102);
  pipe(k.metal,[89.854,17.097,z],[89.854,17.658,z],.27);
  cub(k.white,89.854,17.658,z,.418,.327,5.921);
  cub(k.navy,90.063,17.731,z,.027,.176,5.747);
  pipe(k.white,[88.266,18.32,z],[88.266,19.589,z],.095);
  pipe(k.metal,[88.266,19.589,z],[88.266,21.271,z],.034);
  pipe(k.amber,[88.266,19.423,z],[88.266,19.671,z],.164);

  // Two signal halyards are attached to the mast yards. The stitched
  // edge stays put as the fly bows away from the direction of travel.
  const bunting=new T.MeshStandardMaterial({name:'ferry-banner',side:T.DoubleSide,roughness:.91,vertexColors:true});
  bunting.customProgramCacheKey=()=>'ferry-pennants';
  bunting.onBeforeCompile=shader=>{
    shader.uniforms.flagTime=signals;
    shader.vertexShader='uniform float flagTime;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      float wave=uv.x*7.1-flagTime*4.7+position.z*.67+.61*uv.y;
      transformed.z+=uv.x*(.21*sin(wave)+.06*sin(wave*1.7));
      transformed.y+=uv.x*.067*cos(wave*.77);
    `);
    shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      if(vColor.r<.25)diffuseColor.rgb=vec3(.036,.18,.35);
      else if(vColor.r<.45)diffuseColor.rgb=vec3(.88,.054,.018);
      else if(vColor.r<.65)diffuseColor.rgb=vec3(1.,.56,.044);
      else diffuseColor.rgb=vec3(.91,.91,.79);
    `);
  };
  for(const s of [-1,1]){
    const line=z+s*3.46;
    beam(k.metal,[88.47,11.79,line],[88.47,15.76,line],.025);
    for(let j=0;j<3;j++){
      const head=15.6-j*1.06,len=1.31+(j===1?.33:0);
      const point=(u,v)=>[88.47-u*len,head-.8*v-.23*u,line+u*.51];
      for(let i=0;i<12;i++)for(let row=0;row<3;row++){
        const u=i/12,U=(i+1)/12,v=row/3,V=(row+1)/3;
        const code=s>0?j===0?(row===1?1:.35):j===1?(i>=4&&i<8?.15:.6):(i<6?1:.15):
          j===0?(i<4?.35:1):j===1?(row===1?.15:1):(row===1?.6:.35);
        polygon(bunting,[point(u,v),point(U,v),point(U,V),point(u,V)],[0,0,1],code,[[u,v],[U,v],[U,V],[u,V]]);
      }
    }
  }
}

// The louvres and service hatches follow the same taper and rake as the
// outer skin. One white band wraps continuously around both curved ends.
function funnel({draw,k,livery}){
  const {beam,polygon}=draw,{cos,sin,PI}=Math;
  const x=59.06,z=19.75,base=7.45,count=64;
  const at=(a,h,r=0)=>[x-.099*h+(4.661-.154*h+r)*cos(a),base+h,z+(3.075-.154*h+r)*sin(a)];
  const outward=a=>[cos(a),0,sin(a)];
  const rings=[
    [0,.063],[.197,.063],[.25,0],[3.17,0],[5.145,0],
    [5.991,0],[6.013,.041],[6.135,.041],[6.135,-.098],[5.947,-.098]
  ];
  const coat=[k.dark,k.metal,k.navy,k.white,k.navy,k.iron,k.black,k.iron,k.dark];
  const rim=[],skirt=[];
  for(let i=0;i<count;i++){
    const a=i*2*PI/count,b=(i+1)*2*PI/count;
    rim.push(at(a,...rings.at(-1)));skirt.push(at(a,...rings[0]));
    for(let j=0;j<coat.length;j++){
      const p=rings[j],q=rings[j+1],out=j===7?[0,1,0]:outward(j===8?a+PI:a);
      const shade=i%8===0?.92:1;
      polygon(coat[j],[at(a,...p),at(b,...p),at(b,...q),at(a,...q)],out,shade,
        [[i*.375,p[0]],[(i+1)*.375,p[0]],[(i+1)*.375,q[0]],[i*.375,q[0]]]);
    }
  }
  polygon(k.iron,skirt,[0,-1,0]);
  polygon(k.black,rim,[0,1,0]);
  // The circular crest conforms to the taper, following the existing
  // stations so that the badge never cuts across a curved panel.
  for(const s of [-1,1])for(let j=0;j<6;j++){
    const a=s*PI/2+(j-3)*PI/32,b=a+PI/32;
    const [[u,v],[U],[,V]]=livery.uv.crest;
    const r=U-(U-u)*j/6,l=U-(U-u)*(j+1)/6;
    polygon(livery.mat,[at(a,3.18,.018),at(b,3.18,.018),at(b,5.14,.018),at(a,5.14,.018)],
      outward(a),1,[[r,v],[l,v],[l,V],[r,V]]);
  }
  for(const [h,m] of [[.35,k.metal],[2.98,k.teal],[3.095,k.brass],[5.2,k.brass],[5.29,k.teal]]){
    for(let i=0;i<count;i++){
      const a=i*2*PI/count,b=(i+1)*2*PI/count,H=h+(m===k.brass?.05:.083);
      polygon(m,[at(a,h,.014),at(b,h,.014),at(b,H,.014),at(a,H,.014)],outward(a));
    }
  }
  // Angled intake slats are held off a recessed dark opening.
  function grille(center,width,y,Y,n,slats){
    const angle=i=>center+(i/n-.5)*width;
    for(let i=0;i<n;i++){
      const a=angle(i),b=angle(i+1);
      polygon(k.black,[at(a,y,.049),at(b,y,.049),at(b,Y,.049),at(a,Y,.049)],outward(a));
      for(const h of [y,Y])beam(k.steel,at(a,h,.092),at(b,h,.092),.076);
      for(let j=1;j<=slats;j++){
        const h=y+(Y-y)*j/(slats+1);
        polygon(k.iron,[at(a,h-.087,.17),at(b,h-.087,.17),at(b,h,.055),at(a,h,.055)],outward(a));
        beam(k.metal,at(a,h-.087,.17),at(b,h-.087,.17),.027);
      }
    }
    for(const k0 of [0,n])beam(k.metal,at(angle(k0),y,.092),at(angle(k0),Y,.092),.077);
  }
  grille(PI,.831,2.13,4.873,8,15);
  for(const s of [-1,1]){
    grille(PI/2*s-.147,.22,.375,2.143,3,11);
    grille(PI/2*s+.147,.22,.375,2.143,3,11);
  }
  // A service ladder hugs the forward face.
  for(const s of [-1,1])beam(k.iron,at(s*.117,.115,.152),at(s*.117,6.431,.152),.061);
  for(let j=0;j<20;j++)beam(k.metal,at(-.117,.319+j*.314,.152),at(.117,.319+j*.314,.152),.044);
  for(const h of [.347,3.317,5.872])for(const s of [-1,1])
    beam(k.metal,at(s*.117,h,0),at(s*.117,h,.159),.065);
  // Three bent exhaust stacks. The rolled lips surround actual open bores.
  for(const offset of [-1.81,0,1.81]){
    const arc=(a,h,r,bend)=>[x-.56+offset-bend+cos(a)*r,base+h+.57*bend*cos(a),z+sin(a)*r];
    const sections=[[5.937,.613,0],[6.209,.613,0],[6.241,.491,0],[6.633,.491,0],
      [6.939,.491,.107],[7.267,.491,.321],[7.267,.526,.321],
      [7.381,.526,.398],[7.381,.395,.398],[7.267,.395,.321],[6.783,.394,.056]];
    const mats=[k.iron,k.steel,k.dark,k.iron,k.dark,k.steel,k.iron,k.black,k.black,k.black];
    const end=[];
    for(let j=0;j<24;j++){
      const a=j*PI/12,b=(j+1)*PI/12;
      end.push(arc(a,...sections.at(-1)));
      for(let i=0;i<mats.length;i++){
        const p=sections[i],q=sections[i+1];
        const normal=[1,7].includes(i)?[0,1,0]:i===5?[0,-1,0]:outward(i>7?a+PI:a);
        polygon(mats[i],[arc(a,...p),arc(b,...p),arc(b,...q),arc(a,...q)],normal,i>7?.35:.88);
      }
    }
    polygon(k.black,end,[0,1,0],.11);
  }
}

export function drawSuperstructure(ctx){
  wheelhouse(ctx);
  mast(ctx);
  funnel(ctx);
}
