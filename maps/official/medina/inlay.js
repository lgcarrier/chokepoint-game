// Four continuous friezes on a single chart. Each strip has a square
// repeat, a double fillet and enough bleed for the lower mip levels.
export function inlay(T,k){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=1024;
  const c=canvas.getContext('2d');
  let seed=734;
  const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const strip=(y,h,tone)=>{c.fillStyle=tone;c.fillRect(0,y,1024,h);};
  function star(x,y,r,inner,tone,edge,n=8){
    c.beginPath();
    for(let i=0;i<n*2;i++){
      const t=i*Math.PI/n,d=r*(i%2?inner:1);
      c.lineTo(x+d*Math.cos(t),y+d*Math.sin(t));
    }
    c.closePath();c.fillStyle=tone;c.fill();c.lineWidth=3;c.strokeStyle=edge;c.stroke();
  }
  const palettes=[
    ['#103c44','#137f78','#efdaaa','#d39e4c','#152f43'],
    ['#28160e','#8a4a2a','#dd9756','#bd7340','#4c291d'],
    ['#293d55','#266d87','#fff0c9','#cb7833','#79362a'],
    ['#212327','#643f29','#b88458','#b1803e','#351f19']
  ];
  for(const [j,[ink,field,ivory,gold,heart]] of palettes.entries()){
    c.save();c.translate(0,j*256);
    strip(0,256,ink);strip(18,220,gold);strip(24,208,field);strip(44,168,ink);
    strip(51,154,ivory);strip(55,146,heart);
    for(let x=0;x<=1024;x+=256){
      // Eightfold cedar tracery. The secondary flowers fill the
      // interstices between the long rays of the large rosette.
      star(x,128,79,.74,field,ink,4);
      star(x,128,62,.44,ivory,ink,4);
      star(x,128,28,.67,gold,ink);
      for(const y of [63,193]){
        for(const dx of [-55,55])star(x+dx,y,31,.52,gold,ink,4);
        star(x,y,27,.74,field,ink,4);
      }
      for(const [r,hue,ratio] of [[109,ink,.7],[103,ivory,.69],[91,field,.68],[74,gold,.67],[64,heart,.56],[35,ivory,.56],[17,field,.78]])
        star(x+128,128,r,ratio,hue,ink);
    }
    for(let x=0;x<1024;x+=32)for(const y of [34,222])star(x+16,y,9,.7,ivory,ink,4);
    for(let i=0;i<15500;i++){
      c.fillStyle=i%2?'#edd59f2a':'#30150627';
      c.fillRect(rnd()*1024,rnd()*256,1+rnd()*(j%2?21:5),.5+rnd()*3);
    }
    c.restore();
  }
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;map.wrapS=T.RepeatWrapping;map.anisotropy=8;
  k.inlay=new T.MeshStandardMaterial({name:'medina-carved-friezes',side:T.DoubleSide,vertexColors:true,
    map,bumpMap:map,bumpScale:.0035,roughness:.52});
  // Pierced brass surrounds a luminous insert. Keep the lattice dark
  // even at midnight, when the lamp's emissive intensity is highest.
  const pane=document.createElement('canvas');
  pane.width=128;pane.height=384;
  const g=pane.getContext('2d');
  g.fillStyle='#130d08';g.fillRect(0,0,128,384);
  g.fillStyle='#ffe1a1';
  for(const y of [0,320])for(let i=0;i<4;i++)for(let j=0;j<2;j++){
    g.beginPath();g.arc(16+i*32,16+y+32*j,9,0,Math.PI*2);g.fill();
  }
  g.beginPath();g.moveTo(64,67);
  g.bezierCurveTo(64,88,9,99,9,153);g.lineTo(9,254);
  g.quadraticCurveTo(9,280,64,317);g.quadraticCurveTo(119,280,119,254);
  g.lineTo(119,153);g.bezierCurveTo(119,99,64,88,64,67);
  g.fill();g.lineWidth=5;g.strokeStyle='#a56d32';g.stroke();
  for(const y of [119,192,265]){
    g.save();g.translate(64,y);g.rotate(Math.PI/4);
    g.strokeStyle='#5c381c';g.lineWidth=5;g.strokeRect(-26,-26,52,52);
    g.fillStyle='#753a19';g.fillRect(-10,-10,20,20);g.restore();
  }
  const light=new T.CanvasTexture(pane);
  light.colorSpace=T.SRGBColorSpace;light.anisotropy=4;
  k.lantern.map=k.lantern.emissiveMap=light;
}

export function ribbonUV(row,length,height){
  const end=Math.max(1,Math.round(length/height))/4;
  const v=1-row/4;
  return [[0,v-.24],[end,v-.24],[end,v-.01],[0,v-.01]];
}
