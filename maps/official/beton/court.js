// Evening on the islands. The two sides of the stair share a handmade
// ceramic landscape. Its stepped profile follows the descent into the court.
function islandTiles(T){
  const sheet=document.createElement('canvas');
  sheet.width=2048;sheet.height=1024;
  const c=sheet.getContext('2d');
  const navy='#183a46',jade='#157d7b',sage='#83af9e',linen='#f7e7c1',sun='#ef9938',oxide='#d85931';
  const rect=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h);};
  const arc=(x,y,r,col)=>{
    c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fillStyle=col;c.fill();
  };
  rect(0,0,2048,1024,linen);
  for(let j=0;j<3;j++)arc(270,420,144-j*33,[sun,oxide,'#b33c28'][j]);
  // Receding banks and the cantilever silhouette.
  for(let j=0;j<3;j++){
    c.beginPath();c.moveTo(0,1024);
    for(let x=0;x<=2048;x+=8)c.lineTo(x,476+j*96+Math.sin(x*.008+j*1.81)*45+.154*x);
    c.lineTo(2048,1024);c.fillStyle=[sage,jade,navy][j];c.fill();
  }
  for(let i=0;i<4;i++){
    const x=46+381*i;
    rect(x+126,589,32,242,navy);
    for(let j=0;j<8;j++){
      const u=x+j*48,v=612-Math.abs(3-j)*16;
      c.lineWidth=10;c.strokeStyle=navy;c.beginPath();
      c.moveTo(u,641);c.lineTo(u+24,v);c.lineTo(u+48,641);c.stroke();
    }
  }
  rect(0,633,1610,19,navy);
  // Cantilevered modules, balconies and tiny lit windows.
  for(const [x,y,w,colour] of [[649,449,185,navy],[624,514,145,oxide],[769,514,189,navy],
      [704,579,182,navy],[886,579,190,sun],[638,644,136,sage],[774,644,186,navy],
      [960,644,187,oxide],[1150,644,162,navy],[720,709,210,navy],[930,709,175,sage],
      [1105,709,177,navy],[1282,709,170,sun],[1452,709,155,navy]]){
    rect(x,y,w,65,linen);rect(x+6,y+6,w-12,53,colour);
    for(let i=x+19;i<x+w-24;i+=32)rect(i,y+13,18,29,colour===navy?sun:navy);
  }
  for(let j=0;j<13;j++){
    const tint=[navy,jade,linen,sage,navy,oxide][j%6];
    for(let i=-1;i<12;i++)arc(i*200+(j%2)*100,854+j*20,88,tint);
  }
  // Small differences in glaze and grout survive oblique viewing angles.
  let seed=1867;
  const rnd=()=>(seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296;
  for(let x=0;x<2048;x+=16)for(let y=0;y<1024;y+=16){
    rect(x,y,16,16,rnd()<.5?'rgba(255,250,224,.06)':'rgba(46,29,13,.065)');
    rect(x,y,16,1,'rgba(5,27,33,.47)');rect(x,y,1,16,'rgba(5,27,33,.47)');
    rect(x+1,y+1,14,1,'rgba(255,244,210,.35)');
  }
  const map=new T.CanvasTexture(sheet);map.name='beton-iles';map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  return new T.MeshStandardMaterial({name:'beton-mosaique',map,roughness:.38,emissive:0xffefd8,
    emissiveMap:map,emissiveIntensity:.12});
}

export function court(T,layout,k,{box,face,beam}){
  const frieze=islandTiles(T);
  for(const {grade,top,min:[x],max:[X]} of layout.walls){
    if(!grade||!['sky-stair','garden','west','plaza-stair','east-top'].includes(grade.id))continue;
    const sx=x<grade.x?-1:1,wall=sx===1?X:x;
    const along=(t,h,r)=>[wall+sx*r,top[0][1]+(top[1][1]-top[0][1])*t+h,grade.z+(grade.Z-grade.z)*t];
    // A protective bronze cap, a shadow gap and an inset guide line.
    beam(k.pale,along(.001,-.044,-.1),along(.999,-.044,-.1),.126,.052);
    beam(k.bronze,along(.002,-.12,.005),along(.998,-.12,.005),.017,.022);
    beam(k.verdigris,along(.002,-.12,-.207),along(.998,-.12,-.207),.014,.041);
    if(grade.id!=='sky-stair')continue;
    const low=grade.yb+.51,start=grade.z+.26,width=grade.Z-grade.z-.64;
    const at=(u,v,d)=>[wall+sx*d,low+v*width/2,start+u*width];
    // Nine steps, each trimmed to the low end of its stair section.
    for(let j=0;j<9;j++){
      const a=j/9,b=(j+1)/9;
      const h=(along((.26+b*width)/(grade.Z-grade.z),-.31,0)[1]-low)/(width/2);
      const p=at(a,0,0),q=at(b,h,.043);
      box(k.iron,Math.min(p[0],q[0]),p[1],p[2],Math.max(p[0],q[0]),q[1],q[2]);
      const d=.047;
      face(frieze,[at(a,0,d),at(b,0,d),at(b,h,d),at(a,h,d)],[sx,0,0],1,
        [[a,.002],[b,.002],[b,h],[a,h]]);
      beam(k.bronze,at(a,h,.032),at(b,h,.032),.033,.024);
      beam(k.bronze,at(a,0,.036),at(a,h,.036),.02,.017);
    }
    beam(k.bronze,at(0,0,.03),at(1,0,.03),.037,.023);
  }
  // Outline the piers and carry the soffit hardware down to their bearings.
  for(const {id,min:[x,y,z],max:[X,Y,Z]} of layout.walls){
    if(!id.startsWith('abutment-'))continue;
    for(const u of [z,Z]){
      const s=u===z?-1:1;
      box(k.teal,x+.065,y+.35,u-.023,X-.065,Y-.31,u+.023);
      for(const v of [x+.081,X-.117])
        box(k.bronze,v,y+.36,u-.029,v+.036,Y-.32,u+.029);
      const a=u+s*.032;
      box(k.iron,x+.21,y+1.24,a-.025,X-.21,y+2.61,a+.025);
      box(k.lamp,x+.265,y+1.31,a-.031,X-.265,y+2.54,a+.031);
    }
    for(const [v,m] of [[.31,k.trim],[.23,k.pale],[.13,k.iron]])
      box(m,x-.115,Y-v,z+.11,X+.115,Y-v+.077,Z-.11);
  }
  // Terrazzo inlay on the elevator forecourt. Its eight staggered blades
  // echo the clock in the salon without resembling the red site markings.
  const arc=(r,a)=>[47.95+Math.cos(a)*r,7.507,15.35+Math.sin(a)*r];
  for(let i=0;i<16;i++){
    const t=i*Math.PI/8,w=Math.PI/8;
    const r=i%2?1.32:i%4?2.19:2.69;
    const m=i%2?k.verdigris:k.bronze;
    face(m,[arc(.54,t),arc(r,t),arc(1.16,t+w*.32)],[0,1,0],.79);
    face(k.teal,[arc(.54,t),arc(.96,t-w*.44),arc(r,t)],[0,1,0],.75);
  }
}
