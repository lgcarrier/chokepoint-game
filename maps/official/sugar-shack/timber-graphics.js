const signs={
  barn:['A','BOUILLERIE','#853429'],
  hall:['B','SALLE À MANGER','#265457'],
  lodge:['','CABANE À SUCRE','#762c24'],
  taffy:['B','TIRE SUR NEIGE','#265457'],
  woodshed:['','BOIS DE CHAUFFAGE','#69452f']
};
const cream='#fce9b8',gold='#e6b86e';

function maple(c,x,y,r){
  const side=[[0,-1],[.19,-.64],[.39,-.79],[.31,-.17],[.58,-.5],[.64,-.27],[.96,-.32],
    [.82,.01],[.95,.07],[.45,.45],[.51,.63],[.045,.56],[.034,.91]];
  c.save();c.translate(x,y);c.scale(r,r);
  c.fillStyle=cream;c.beginPath();
  for(const [u,v] of side)c.lineTo(u,v);
  for(const [u,v] of side.reverse())c.lineTo(-u,v);
  c.closePath();c.fill();c.restore();
}

function atlas(T,name,w,h,paint){
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
  const c=canvas.getContext('2d');
  let seed=1876;
  paint(c,()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;});
  const map=new T.CanvasTexture(canvas);
  map.name=name;map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  return map;
}

// Separate artwork charts keep the lettering out of the tiled lumber.
// Local X on the wall always runs right as seen by the arriving player.
export function placards(T,k){
  const charts={};
  const map=atlas(T,'sugar-placards',1024,1024,(c,rand)=>{
    let row=0;
    for(const [id,[marker,title,base]] of Object.entries(signs)){
      const y=row++*204+8;
      charts[id]=[[8,188],[1016,188],[1016,0],[8,0]].map(([u,v])=>[u/1024,1-(y+v)/1024]);
      c.save();c.translate(0,y);c.fillStyle=base;c.fillRect(0,-8,1024,204);
      c.strokeStyle=gold;c.lineWidth=4;c.strokeRect(22,13,980,162);
      c.lineWidth=1.8;c.strokeRect(29,20,966,148);
      c.fillStyle=cream;c.textAlign='center';c.textBaseline='middle';
      if(marker){
        c.beginPath();c.arc(121,94,67,0,2*Math.PI);c.fill();
        c.fillStyle=base;c.font='900 119px Arial, sans-serif';c.fillText(marker,121,99);
        c.fillStyle=cream;
        maple(c,912,95,50);
      }else{
        maple(c,106,95,47);maple(c,918,95,47);
      }
      c.font='bold 81px Georgia, serif';c.fillText(title,marker?522:512,99,marker?632:686);
      for(let j=0;j<1250;j++){
        c.fillStyle=j%2?'#dca77d30':'#34262425';
        const u=1024*rand(),v=188*rand();
        c.fillRect(u,v,1+rand()**4*28,1.8*rand());
      }
      c.restore();
    }
  });
  const painted=new T.MeshStandardMaterial({name:'sugar-placards',map,roughness:.74,vertexColors:true,
    emissiveMap:map,emissive:0xffd8b6,emissiveIntensity:.16});
  return function sign(f,id,y,w,depth=.22){
    const h=w*.1865;
    f.block(k.darkWood,0,y-.07,depth-.066,w+.175,h+.14,.15);
    f.block(k.wood,0,y+h+.056,depth-.05,w+.27,.065,.215);
    f.panel(painted,0,y,depth+.013,w,h,charts[id]);
    for(const side of [-1,1])for(const v of [.16,.84])
      f.block(k.brass,side*w*.458,y+h*v-.016,depth+.023,.032,.032,.018);
  };
}

// The glass is opaque at the collision wall. Two winter treelines, each
// with a public room and a boiler room version, share the same light map.
function winterPane(c,rand,curtains,outside,day){
  const sky=c.createLinearGradient(0,0,0,512);
  sky.addColorStop(0,'#465261');sky.addColorStop(.18,'#98b3be');
  sky.addColorStop(.54,'#f2e4cb');sky.addColorStop(.74,'#807f75');
  sky.addColorStop(1,'#d9d9ca');
  c.fillStyle=sky;c.fillRect(0,0,384,512);
  function twig(x,y,a,len,width){
    const u=x+Math.sin(a)*len,v=y-Math.cos(a)*len;
    c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.lineWidth=width;c.stroke();
    if(width>.84)for(const side of [-1,1])
      twig(u,v,a+side*(.1+rand()*.65),len*(.54+.21*rand()),width*.62);
  }
  c.lineCap='round';
  for(let i=0;i<9;i++){
    c.strokeStyle=i<6?'#57657073':'#252f3da8';
    twig(rand()*384,365+rand()*65,rand()*.5-.25,41+rand()*103,4+rand()*6);
  }
  // Snow diffuses the foot of the reflected treeline into the sill frost.
  const snow=c.createLinearGradient(0,265,0,412);
  snow.addColorStop(0,'#ccd9df00');snow.addColorStop(.62,'#bcc9d1e8');
  snow.addColorStop(1,'#acbec7');c.fillStyle=snow;c.fillRect(0,265,384,247);
  if(!outside&&day<1){
    c.fillStyle='rgba(10,56,104,'+(1-day)*.76+')';c.fillRect(0,0,384,512);
  }
  // Outside, a softer reflection overlays the amber light behind the pane.
  if(outside){
    c.fillStyle='#18262f7a';c.fillRect(0,0,384,512);
    const glow=c.createRadialGradient(206,246,0,206,246,183);
    glow.addColorStop(0,'#ffdeaed8');glow.addColorStop(.33,'#e7a4688f');glow.addColorStop(1,'#bb735000');
    c.fillStyle=glow;c.fillRect(0,0,384,512);
  }
  if(curtains){
    for(const side of [-1,1]){
      c.save();c.translate(side===1?0:384,0);c.scale(side,1);
      c.beginPath();c.moveTo(0,0);c.lineTo(122,0);c.quadraticCurveTo(97,183,38,324);
      c.lineTo(73,497);c.lineTo(0,502);c.closePath();c.clip();
      c.fillStyle=outside?'#944330b0':'#96362bed';c.fillRect(0,0,128,512);
      for(let i=0;i<512;i+=18){
        c.fillStyle='#ffce9742';c.fillRect(i,0,8,512);c.fillRect(0,i,128,8);
        c.fillStyle='#371d2561';c.fillRect(i,0,2,512);c.fillRect(0,i,128,2);
      }
      c.fillStyle='#edbc75';c.fillRect(0,315,48,14);c.restore();
    }
  }
  if(outside&&day<1){
    c.fillStyle='rgba(247,173,98,'+(1-day)*.64+')';c.fillRect(0,0,384,512);
  }
  for(let i=0;i<170;i++){
    c.fillStyle='rgba(78,71,56,'+rand()*.068+')';c.fillRect(384*rand(),0,rand()*3,512);
  }
  for(let i=0;i<5;i++){
    const x=rand()*510+70;
    c.fillStyle='#d7f0ff21';c.beginPath();c.moveTo(x,0);c.lineTo(x+rand()*91,0);
    c.lineTo(x-250,512);c.lineTo(x-275,512);c.closePath();c.fill();
  }
  // Condensation collects along the bottom of each individual light.
  for(let i=0;i<3;i++){
    const bottom=512*(i+1)/3;
    const mist=c.createLinearGradient(0,bottom-59,0,bottom);
    mist.addColorStop(0,'#dae1df00');mist.addColorStop(1,'#e2eef2b5');
    c.fillStyle=mist;c.fillRect(0,bottom-59,384,59);
    for(let j=0;j<870;j++){
      const x=rand()*384,v=bottom-(.3+rand()**3)*66*rand();
      c.fillStyle=j%2?'#fdfff874':'#d4eeff52';
      c.fillRect(x,v,1+rand()*2,1+rand()**5*15);
    }
  }
}

export function glazing(T){
  const day=window.CZSugarClimate.daylight;
  const map=atlas(T,'sugar-glazing',768,1024,(c,rand)=>{
    for(let i=0;i<4;i++){
      c.save();c.translate(384*(i%2),i<2?0:512);
      c.beginPath();c.rect(0,0,384,512);c.clip();
      winterPane(c,rand,i%2,i>=2,day);c.restore();
    }
  });
  const material=new T.MeshStandardMaterial({name:'sugar-misted-glass',map,roughness:.29,metalness:.22,
    color:0x98adbd,vertexColors:true,emissiveMap:map,
    emissive:new T.Color(0xffdac1).lerp(new T.Color(0xc9e6ff),day),
    emissiveIntensity:1.05-.51*day});
  return function pane(f,x,y,d,w,h,curtains,outside){
    const a=curtains?.5:0,b=outside?0:.5;
    const [X,,Z]=f.p(x,y,d),flip=Math.sin(X*2.2+Z*.61)<0;
    const left=a+.007+(curtains?.012:.089)*Math.abs(Math.sin(X+Z*2.5));
    const right=a+.493-(curtains?.014:.057)*Math.abs(Math.cos(Z+X*1.5));
    const u=flip?right:left,v=flip?left:right;
    const base=b+.005+.031*Math.abs(Math.cos(X*2.1+Z));
    const top=b+.495-.025*Math.abs(Math.sin(Z+X*.66));
    f.panel(material,x,y,d,w,h,[[u,base],[v,base],[v,top],[u,top]]);
  };
}

export function chalkboard(T){
  const map=atlas(T,'sugar-chalkboard',768,768,(c,rand)=>{
    c.fillStyle='#1b312f';c.fillRect(0,0,768,768);
    c.strokeStyle=cream;c.lineWidth=3;c.strokeRect(18,18,732,732);
    maple(c,384,91,49);
    c.textAlign='center';c.fillStyle=gold;
    c.font='italic bold 80px Georgia, serif';c.fillText('Menu du jour',384,224);
    c.fillStyle=cream;c.fillRect(123,251,522,3);
    c.font='italic 57px Georgia, serif';
    for(const [i,label] of ['Soupe aux pois','Jambon à l’érable','Fèves au lard','Grands-pères au sirop'].entries())
      c.fillText(label,384,344+i*89);
    c.fillRect(123,653,522,3);
    for(let i=0;i<9000;i++){
      c.fillStyle=i%2?'#dfdac718':'#152d2dcc';
      c.fillRect(768*rand(),768*rand(),2+rand()**3*14,1+rand()*2);
    }
  });
  return new T.MeshStandardMaterial({name:'sugar-chalk',map,roughness:1,
    emissiveMap:map,emissive:0xffdfb6,emissiveIntensity:.17});
}
