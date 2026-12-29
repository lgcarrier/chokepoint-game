// Bougainvillea growing over the roof parapets. Each branch starts behind
// a coping stone, rises into the sun, then hangs down the outer wall.
// Small compound sprays share one alpha-tested, mipmapped leaf atlas.
export function terraces(T,k,{face,beam,lathe},houses){
  let seed=6918;
  const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const canvas=document.createElement('canvas');
  canvas.width=1024;canvas.height=512;
  const c=canvas.getContext('2d');
  function leaf(x,y,a,w,h,tone,low){
    c.save();c.translate(x,y);c.rotate(a);
    const g=c.createLinearGradient(-w,0,w,0);
    for(const [v,color] of [[0,low],[.44,tone],[.5,low],[1,tone]])g.addColorStop(v,color);
    c.fillStyle=g;
    c.beginPath();c.moveTo(0,0);
    c.bezierCurveTo(-w*.72,-h*.04,-w,-h*.6,0,-h);
    c.bezierCurveTo(w*.33,-h*.64,w*1.35,-h*.33,0,0);
    c.fill();c.strokeStyle='#fff0b34d';c.lineWidth=1.7;
    c.beginPath();c.moveTo(0,0);c.lineTo(0,-h*.85);c.stroke();c.restore();
  }
  for(let i=0;i<8;i++){
    c.save();c.translate(i%4*256,Math.floor(i/4)*256);
    c.beginPath();c.rect(3,3,250,250);c.clip();
    const x=108+40*rnd(),flower=i>=4;
    c.strokeStyle='#554028';c.lineWidth=6;
    c.beginPath();c.moveTo(128,253);c.lineTo(x,99);c.stroke();
    for(let j=0;j<14;j++){
      const t=j/14,a=(j%2?-1:1)*(.36+rnd()*1.17);
      leaf(128+(x-128)*t,217-t*126,a,30+rnd()*27,63+rnd()*46,
        ['#95a644','#5c9036','#94a855','#487c34'][j%4],j%2?'#193d21':'#325320');
    }
    if(flower)for(let j=0;j<6;j++){
      const u=54+rnd()*144,v=56+rnd()*106,a=rnd()*6;
      for(let q=0;q<3;q++)leaf(u,v,a+q*2.094,19+rnd()*12,30+rnd()*25,
        ['#ff6293','#f84677','#ff89ac','#eb2856'][i%4],i%2?'#a70754':'#a2163b');
      c.fillStyle='#fff4ae';c.beginPath();c.arc(u,v,4,0,6.29);c.fill();
    }
    c.restore();
  }
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  const m=new T.MeshStandardMaterial({map,name:'medina-bougainvillea',alphaTest:.39,
    side:T.DoubleSide,vertexColors:true,roughness:.83,emissiveMap:map,
    emissive:0xffffff,emissiveIntensity:.166*window.CZMedinaClimate.daylight});
  function spray(at,size,angle,cant,bloom){
    const tile=Math.floor(rnd()*4),u=tile/4,v=bloom?0:.5;
    const a=Math.cos(angle),b=Math.sin(angle),h=Math.cos(cant),t=Math.sin(cant);
    const p=(x,y)=>[at[0]+size*(a*x+b*h*y),at[1]+size*t*y,at[2]+size*(b*x-a*h*y)];
    face(m,[p(-.47,0),p(.47,0),p(.56,1),p(-.56,1)],[0,1,0],.66+.69*rnd(),
      [[u,v],[u+.25,v],[u+.25,v+.5],[u,v+.5]]);
  }
  const dirs={S:[0,1],E:[1,0],W:[-1,0],N:[0,-1]};
  function trail(x,y,z,dir,width,fall,rate){
    const [a,b]=dirs[dir],angle=Math.atan2(-a,b);
    const p=(u,v,d)=>[x+u*b+a*d,y+v,z-u*a+b*d];
    for(let j=0;j<Math.ceil(width*3.4);j++){
      const along=(rnd()-.5)*width,drop=fall*(.18+rnd()**2*.9),bow=.21+rnd()*.35;
      const outward=.22+.26*rnd(),bend=.09+rnd()*.21;
      const point=t=>p(along*t+bend*Math.sin(t*6),bow*Math.sin(t*Math.PI)-drop*t**2,
        -.21+outward*Math.sin(t*2.35)+.49*t);
      let last=point(0);
      for(let i=1;i<=6;i++){
        const tip=point(i/6);
        beam(k.wood,last,tip,.019-i*.0019);
        for(let n=0;n<3;n++){
          const at=point((i-rnd())/6);
          spray(at,.26+.39*rnd(),angle+Math.PI+(rnd()-.5)*3.8,1.27+rnd()*.9-i*.45,rnd()<rate);
        }
        last=tip;
      }
    }
  }
  // Register to the structural roof, including the projecting crest.
  for(const [x,z,dir,at,width,fall,rate] of [
    [36,1,'S',39.9,4.5,.34,.55],[32,6,'E',17.5,4.5,2.42,.66],
    [50,22,'N',56.1,3,2.55,.44],[58,6,'W',8,2.6,1.64,.51],
    [7,10,'S',16.9,3.7,2.1,.39],[5,24,'E',31.7,3.3,1.8,.22],
    [1,57,'E',61.49,2.81,1.39,.68],[14,56,'W',61.6,3.45,2.2,.49],
    [22,64,'W',67.3,3.9,1.93,.39],[14,88,'N',23.2,4.1,2.21,.21],
    [38,74.6,'S',40.2,3.8,2.46,.32],[22,88,'E',90.7,3.6,1.8,.55],
    [64,5,'S',67.2,4.7,2.53,.61],[92,27,'W',37.5,5.1,2.82,.58],
    [64,44,'N',70.5,3.9,2.33,.33],[86.36,44,'N',88.4,2.9,1.62,.54],
    [54.4,60,'N',55.9,2.9,1.76,.38]
  ]){
    const h=houses.find(b=>b.x===x&&b.z===z);
    const [a,b]=dirs[dir];
    trail(a?(a>0?h.X:x):at,h.y+h.h+.39,b?(b>0?h.Z:z):at,dir,width,fall,rate);
  }
  // Planters stand on the riad's private balcony and the gallery roofs.
  for(const [x,y,z,dir,w,h] of [[42.5,6.74,7.84,'S',3.52,1.29],[53.45,6.74,7.84,'S',3.75,1.83],
    [69.52,8.5,20.37,'S',4.62,1.37],[87.67,8.5,24.23,'W',4.1,1.46],[83.3,8.5,20.33,'S',3.71,1.16]]){
    const [a,b]=dirs[dir];
    const rise=y===6.74?1.03:.47;
    const root=[x-.29*a,y,z-.29*b];
    lathe(k.clay,...root,[[0,.163],[.33,.26],[.38,.29],[.437,.29]],12);
    beam(k.wood,[root[0],y+.408,root[2]],[x-.21*a,y+rise,z-.21*b],.032);
    trail(x,y+rise,z,dir,w,h,.49);
  }
}
