// Platform maps and stencils are drawn once per session, then baked into
// the same metre-UV batches as the wall signs and floor markings.
function chart(T) {
  const canvas=document.createElement('canvas');
  canvas.width=1536;canvas.height=768;
  const c=canvas.getContext('2d');
  c.fillStyle='#e9e5d6';c.fillRect(0,0,1536,768);
  c.fillStyle='#c9c9bb';
  for(let x=0;x<1536;x+=48)for(let y=0;y<768;y+=42)c.fillRect(x+3,y+4,40,31);
  c.lineWidth=76;c.strokeStyle='#89b4c3';
  c.beginPath();c.moveTo(-40,535);c.bezierCurveTo(470,250,596,900,1610,375);c.stroke();
  c.fillStyle='#102743';c.fillRect(0,0,1536,123);
  c.font='bold 62px Arial';c.fillStyle='white';c.fillText('42   RÉSEAU MÉTROPOLITAIN',48,85);
  const paths=[
    ['#287161',[[188,129],[334,275],[672,275],[952,555],[1396,555]]],
    ['#bb4930',[[290,680],[447,523],[825,523],[1053,295],[1459,295]]],
    ['#104e8f',[[77,362],[447,362],[555,470],[867,470],[972,365],[1320,365],[1486,531]]],
    ['#c28a32',[[555,129],[555,470],[441,584],[441,749]]],
  ];
  for(const [color,points] of paths){
    c.strokeStyle=color;c.lineWidth=22;c.lineJoin='round';
    c.beginPath();for(const p of points)c.lineTo(...p);c.stroke();
    for(const [i,[x,y]] of points.entries()){
      if(!i)continue;
      const [a,b]=points[i-1],n=Math.ceil(Math.hypot(x-a,y-b)/130);
      for(let k=1;k<=n;k++){
        c.beginPath();c.arc(a+(x-a)*k/n,b+(y-b)*k/n,k===n?14:8,0,2*Math.PI);
        c.fillStyle='white';c.fill();c.lineWidth=6;c.stroke();
      }
    }
  }
  c.fillStyle='#102743';c.font='bold 28px Arial';
  for(const [text,x,y] of [['FRIMAS',53,334],['BASTION',1340,581],['MARCHÉ',1122,265],
      ['LES FORGES',584,444],['BASILIQUE',230,246],['PONT ROYAL',78,687],['PORT',876,611]])
    c.fillText(text,x,y);
  c.beginPath();c.arc(555,470,31,0,Math.PI*2);c.lineWidth=9;c.strokeStyle='#aa251a';c.stroke();
  c.fillStyle='#102743';c.fillRect(1000,654,536,114);
  c.font='bold 32px Arial';c.fillStyle='white';c.fillText('VOUS ÊTES ICI   /   LES FORGES',1025,722);
  const map=new T.CanvasTexture(canvas);
  map.anisotropy=8;map.colorSpace=T.SRGBColorSpace;
  return new T.MeshStandardMaterial({name:'line42-route-chart',map,roughness:.4});
}

export function wayfinding({G,layout,part,world,sign,kit}) {
  const pi=Math.PI,east=pi/2,west=-east,red='#a53324',green='#125342';
  const routeMap=chart(G.THREE);
  function board(x,y,z,yaw,w=3.25) {
    const c=Math.cos(yaw),s=Math.sin(yaw);
    part('dark',x,y,z,w+.15,w*.5+.15,.11,0,yaw);
    const uv=[[0,0],[1,0],[1,1],[0,1]];
    world.face(routeMap,uv.map(([u,v])=>[x+s*.058+c*(u-.5)*w,y+(v-.5)*w/2,z+c*.058-s*(u-.5)*w]),
      [s,0,c],1,uv);
  }
  for(const [x,y,z,yaw] of [[6.08,-2.52,34,east],[6.08,-2.52,44,east],[29.92,-2.52,29,west],
      [61,-2.53,30.08,0],[39.2,-2.52,41.92,pi],[78.92,-2.52,25.08,0],[66,-2.52,25.08,0],
      [16.08,-7.05,67,east],[55.5,-7.05,85.22,pi],[91.92,-7.05,56,west],[91.92,-7.05,66,west],
      [56.08,-7.05,60.5,east],[67,-7.05,77.92,pi]])board(x,y,z,yaw);
  // Suspended boards are readable from both directions of travel.
  function suspend(text,x,y,z,w,yaw=0,ceiling=-.4,bg) {
    const c=Math.cos(yaw),s=Math.sin(yaw);
    part('black',x,y,z,w+.11,.636,.154,0,yaw);
    const drop=ceiling-y-.3;
    if(drop>0)for(const dir of [-1,1])part('steel',x+dir*c*w*.41,ceiling-drop/2,z-dir*s*w*.41,.047,drop,.047);
    sign(text,x+s*.081,y,z+c*.081,w,.54,yaw,bg);
  }
  suspend('↑   B   QUAIS          CONSIGNE   A   →',47.5,-1.12,36,7.52,pi);
  sign('↑   SORTIE    /    RUE DES FORGES',47.5,-1.12,36.081,7.52,.54,0,green);
  suspend('A    CONSIGNE',30.19,-.99,38.7,4,east,-.4,red);
  sign('←   GUICHETS',29.68,-.99,38.7,3.96,.53,west);
  suspend('B    QUAI EST',63.85,-.99,38.6,3.88,west);
  suspend('↓   B    QUAIS   1  •  2',47.5,-1.07,42.3,5.61,pi);
  sign('↑   GUICHETS',47.5,-1.07,42.39,5.6,.54);
  sign('←   B    QUAIS',47.5,-6.23,56.95,4.8,.64,pi,red);
  sign('A    CONSIGNE',6.05,-2.38,39,4.8,.93,east,red);
  sign('↑    POSTE DE CONTRÔLE',21.5,-4.53,62.74,4.4,.58,pi,green);
  sign('B    TUNNEL   →',21.5,-6.709,75.94,4.4,.69,pi,red);
  sign('A    CONSIGNE   →',16.055,-6.91,71.5,3.83,.62,east);
  sign('←   B',26.69,-6.89,68.45,2.06,.68,west,red);
  sign('B    QUAI EST    →',85.92,-2.43,35.1,4.3,.62,west);
  suspend('B     ↓    BASTION',83,-1.07,37.8,3.63,pi);
  sign('←    B     QUAI OUEST',63.92,-6.88,83.2,3.86,.68,west,red);
  sign('CONTRÔLE    →',62,-6.9,85.24,3.42,.56,pi,green);
  suspend('A    MÉTRO   ↑',23.15,-5.93,71.65,3.3,east,-5.2);
  sign('POSTE DE CONTRÔLE',23.069,-5.93,71.65,3.3,.54,west);
  sign('B   ↑',25.5,-6.89,63.061,2.5,.62,0,red);
  suspend('A    CONSIGNE   →',24.65,-1.09,38.7,3.84,east,-.4,red);
  sign('←    ACCÈS AUX QUAIS',46.25,-2.535,33.87,4.47,.49,pi,green);
  part('dark',46.25,-2.535,33.896,4.56,.56,.046);
  suspend('QUAIS    B   ↑',51.5,-5.93,83.4,3.6,west,-5.2);
  sign('POSTE DE CONTRÔLE',51.581,-5.93,83.4,3.6,.54,east);
  sign('POSTE DE CONTRÔLE',62,-5.23,77.94,4.97,.65,pi,green);
  sign('A    TUNNEL DE SERVICE',56.06,-5,64.7,4.79,.6,east);
  suspend('B    QUAI OUEST',65.3,-4.35,72,5.2,pi,-1,red);
  sign('B    QUAI OUEST',65.3,-4.35,72.081,5.2,.54,0,red);
  for(const {x,z,X,Z,y,h} of layout.portals){
    const along=X-x>Z-z;
    for(const s of [-1,1]){
      const u=along?(x+X)/2+s*((X-x)/2+.065):(x+X)/2;
      const v=along?(z+Z)/2:(z+Z)/2+s*((Z-z)/2+.065);
      part('steel',u,y+h/2,v,along?.131:X-x+.14,h,along?Z-z+.14:.131);
      part('trim',u,y+.175,v,along?.146:X-x+.16,.35,along?Z-z+.16:.146);
    }
    part('steel',(x+X)/2,y+h+.055,(z+Z)/2,X-x+.25,.11,Z-z+.25);
  }
  // Curved stone reveals at the far approach and lower escalator exit.
  for(const [x,y,z,r] of [[64.12,-1.73,38.6,1.921],[56.1,-5.39,54.5,2.44],[56.08,-6.9,64.7,1.74]]){
    const rise=x>60?.831:r;
    for(let i=0;i<24;i++){
      const a=pi*(i+.5)/24;
      part('concrete',x,y+rise*Math.sin(a),z+r*Math.cos(a),.44,.168,
        Math.hypot(r*Math.sin(a),rise*Math.cos(a))*pi/24+.016,-pi/2-Math.atan2(r*Math.sin(a),rise*Math.cos(a)));
    }
  }

  if(window.__CHOKEPOINT_MAP.mode==='hostage')return;
  for(const [label,site] of Object.entries(layout.sites)){
    if(window.__CHOKEPOINT_MAP.group==='solo'&&label==='A')continue;
    const {min,max}=site,[x,y,z]=layout.siteGoals[label];
    for(const i of [-1,1])for(const j of [-1,1]){
      const a=i===1?min.x:max.x,b=j===1?min.z:max.z;
      part('red',a+i*.86,y+.007,b,1.82,.014,.114);
      part('red',a,y+.007,b+j*.86,.114,.014,1.82);
    }
    const canvas=document.createElement('canvas');canvas.width=canvas.height=512;
    const c=canvas.getContext('2d');
    c.translate(256,256);c.rotate(-.094);
    c.fillStyle='#ac2b1b';c.font='900 484px Arial';c.textAlign='center';c.fillText(label,0,168);
    let seed=13;
    const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
    for(let i=0;i<6100;i++)c.clearRect(random()*512-256,random()*512-256,random()*6,1.4);
    const T=G.THREE,map=new T.CanvasTexture(canvas);map.anisotropy=8;map.colorSpace=T.SRGBColorSpace;
    const material=new T.MeshStandardMaterial({name:'line42-stencil',map,alphaTest:.38,roughness:.73});
    const d=label==='A'?3.25:2.64;
    world.face(material,[[x-d,y+.013,z-d],[x+d,y+.013,z-d],[x+d,y+.013,z+d],[x-d,y+.013,z+d]],
      [0,1,0],1,[[0,1],[1,1],[1,0],[0,0]]);
  }
}
