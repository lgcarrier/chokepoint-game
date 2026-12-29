// Original illustrations for the public galleries, field labels for the
// wet lab and the restaurant's enamel nameplates share a single print run.
export function exhibitPrint(T,world){
  const sheet=document.createElement('canvas');
  sheet.width=2048;sheet.height=1024;
  const ctx=sheet.getContext('2d'),charts=new Map();
  const cream='#fff1cd',gold='#ffc67f',aqua='#8ce5db',ink='#061c2b';
  function chart(name,x,y,w,h,paint){
    ctx.save();ctx.translate(x,y);ctx.beginPath();ctx.rect(0,0,w,h);ctx.clip();
    paint(w,h);ctx.restore();
    charts.set(name,[x+4,y+4,w-8,h-8]);
  }
  function rect(col,x,y,w,h){
    ctx.fillStyle=col;ctx.fillRect(x,y,w,h);
  }
  function label(txt,x,y,font,col){
    ctx.fillStyle=col;ctx.font=font;ctx.fillText(txt,x,y);
  }
  function path(svg,col,stroke,width=2){
    const p=new Path2D(svg);
    if(col){ctx.fillStyle=col;ctx.fill(p);}
    if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke(p);}
  }
  // Dorsal profile, ventral countershading, lateral line and fin rays.
  // These are illustrations, independent of the moving tank meshes.
  function shark(){
    const skin=ctx.createLinearGradient(0,161,0,326);
    skin.addColorStop(0,'#124367');skin.addColorStop(.63,'#579fa5');skin.addColorStop(1,'#c2e8d9');
    path('M55 264 Q195 195 394 188 Q460 120 509 114 Q485 159 499 194 Q691 216 736 219 L773 201 769 222 860 228 Q908 156 976 113 Q931 208 920 229 L930 236 921 241 Q949 285 961 338 Q897 298 861 249 L751 264 764 282 725 266 643 280 696 314 597 287 Q399 332 187 310 Q119 310 55 264Z',skin,aqua);
    path('M63 267 Q170 285 261 273 Q466 285 850 247 L601 284 Q395 327 187 309 Q113 305 63 267Z','#e4efe0');
    path('M321 272 Q391 278 510 394 Q429 372 302 293','#417c92',aqua);
    path('M106 284 Q177 314 205 282 Q177 301 106 284Z',ink);
    for(let i=0;i<5;i++){
      const u=241+i*13;
      path('M'+u+' 224 q-15 28 2 52 q-9 -29 -2 -52',ink);
    }
    for(let i=0;i<8;i++)path('M'+(338+i*7)+' 285 L'+(441+i*7)+' '+(371+i*2),null,'#b1e3dc88',1.5);
    path('M347 222 Q506 211 833 235',null,'#c9ffe7aa');
    path('M147 251 a8 8 0 1 0 .1 0',ink,cream,3);
  }
  function whale(){
    path('M45 251 Q166 195 307 190 Q354 169 445 186 L710 220 Q759 212 788 192 L780 224 Q899 250 931 208 L963 133 Q984 200 955 243 Q946 294 980 353 Q922 308 915 255 Q786 287 557 308 Q121 369 45 251Z','#3d7c92',aqua);
    path('M47 254 Q237 236 293 261 Q520 261 854 263 Q687 311 421 319 Q119 334 47 254Z','#dae5d7');
    for(let j=0;j<9;j++){
      path('M'+(57+j*13)+' '+(258-j*.27)+' Q206 '+(357-j*10)+' 605 '+(298-j*4),null,'#567b8d',2.3);
    }
    path('M354 270 Q388 252 555 371 Q449 353 354 286','#418398',aqua);
    path('M49 251 Q244 237 286 260 M287 195 L313 260',null,ink,3);
    path('M281 246 a6 6 0 1 0 .1 0',ink,cream);
    path('M305 186 Q297 146 226 150 Q284 130 301 163 Q332 121 386 118 Q327 139 305 186',aqua);
  }
  for(const [i,species] of ['Grand requin blanc','Rorqual commun'].entries()){
    chart(i?'whale':'shark',0,512*i,1024,512,(w,h)=>{
      const wash=ctx.createRadialGradient(548,260,8,548,260,564);
      wash.addColorStop(0,i?'#186f76':'#105984');wash.addColorStop(1,ink);
      rect(wash,0,0,w,h);
      for(let j=0;j<31;j++){
        rect('#bafff320',32+32*j,114,1,288);
        const tick=j%5===0?13:6;
        rect(aqua,32+32*j,402-tick,2,tick);
      }
      for(let j=0;j<=9;j++)rect('#bafff320',32,114+32*j,960,1);
      rect(gold,32,36,12,60);
      label(species,67,84,'bold 54px Arial',cream);
      label('A B Y S S     /     0'+(i+1),746,75,'bold 25px Arial',aqua);
      (i?whale:shark)();
      label(i?'Balaenoptera physalus':'Carcharodon carcharias',34,467,'italic 40px Georgia',cream);
      label(i?'C É T A C É S':'S É L A C I E N S',716,464,'bold 26px Arial',gold);
    });
  }
  // Scallop fan and double rules repeat the curved brass bar in elevation.
  chart('enamel',1024,0,1024,256,(w,h)=>{
    rect('#0d2e34',0,0,w,h);
    for(const y of [16,23,232,239])rect(gold,16,y,w-32,2);
    for(const x of [136,888]){
      for(let i=-6;i<=6;i++){
        const a=i*.171;
        path('M'+x+' 188 l'+(97*Math.sin(a))+' '+(-117*Math.cos(a)),null,gold,4);
      }
      path('M'+(x-46)+' 180 q46 26 92 0',null,gold,4);
    }
    ctx.textAlign='center';
    label('Le Récif',503,152,'italic bold 125px Georgia',cream);
    label('C U I S I N E   D U   F L E U V E',512,205,'bold 24px Arial',gold);
  });
  for(let i=0;i<6;i++)chart('bench'+i,1024+i%2*512,256+Math.floor(i/2)*128,512,128,(w,h)=>{
    rect(ink,0,0,w,h);rect(i%2?aqua:gold,9,9,112,110);
    label('0'+(i+1),19,88,'bold 76px Arial',ink);
    label(['MESURES','MICROSCOPIE','SÉPARATION'][[0,1,2,1,0,2][i]],143,61,'bold 42px Arial',cream);
    label('BIOLOGIE   /   POSTE DE TRAVAIL',145,99,'bold 20px Arial',aqua);
  });
  chart('sample',1024,640,512,384,(w,h)=>{
    rect('#edf3ef',0,0,w,h);rect('#096769',0,0,w,82);
    label('ABYSS   /   PRÉLÈVEMENT',22,57,'bold 34px Arial',cream);
    for(let i=0;i<7;i++)rect('#809899',22,113+i*40,460,2);
    for(let i=1;i<6;i++)rect('#809899',i*82,113,2,240);
    path('M36 295 L106 220 192 254 271 181 355 209 435 150',null,'#e78631',9);
    for(let i=0;i<6;i++)rect(ink,47+i*77,[291,219,243,182,204,151][i],10,10);
  });
  chart('pass',1536,640,512,384,(w,h)=>{
    rect('#072033',0,0,w,h);rect(aqua,22,17,468,30);
    label('Accès',31,147,'bold 80px Arial',cream);
    label('Présentez votre billet',36,200,'bold 37px Arial',aqua);
    for(let i=0;i<42;i++)rect(cream,36+10*i,241,3+i*7%5,92);
  });
  const map=new T.CanvasTexture(sheet);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  const mat=new T.MeshBasicMaterial({name:'abyss-exhibits',map});
  return (id,x,y,z,w,h,yaw=0,pitch=0,radius=0)=>{
    const [left,top,width,height]=charts.get(id);
    const a=Math.sin(yaw),b=Math.cos(yaw),c=Math.sin(pitch),d=Math.cos(pitch);
    const pieces=radius?14:1;
    for(let i=0;i<pieces;i++){
      const l=i/pieces,r=(i+1)/pieces;
      const corners=[[l,1],[r,1],[r,0],[l,0]];
      const points=corners.map(([s,t])=>{
        const u=(s-.5)*w,v=(.5-t)*h;
        if(radius)return [x+radius*Math.sin(u/radius),y+v,z+radius*Math.cos(u/radius)];
        return [x+u*b-v*c*a,y+v*d,z-u*a-v*c*b];
      });
      const uv=corners.map(([s,t])=>[(left+s*width)/2048,1-(top+t*height)/1024]);
      world.face(mat,points,[a*d,c,b*d],1,uv);
    }
  };
}

export function interpretation({part,exhibit,fixture}){
  // The two labels are centred in the solid bays between the three flights.
  // The taller frames at the southern end sit against the foyer side walls.
  function casework(id,x,y,z,w,yaw){
    const a=Math.sin(yaw),b=Math.cos(yaw),h=w*.5;
    function strip(mat,u,v,d,width,height,depth){
      part(mat,x+u*b+d*a,y+v,z-u*a+d*b,width,height,depth,0,yaw);
    }
    strip('dark',0,0,.056,w+.195,h+.214,.114);
    strip('silver',0,0,.116,w+.066,h+.067,.017);
    exhibit(id,x+.129*a,y,z+.129*b,w,h,yaw);
    for(const s of [-1,1]){
      strip('cyan',0,s*(h/2+.072),.116,w-.14,.014,.022);
      for(const t of [-1,1])strip('silver',s*(w/2+.061),t*(h/2+.067),.121,.037,.037,.018);
    }
    fixture(x+.35*a,y,z+.35*b,0x34cce1,.46,Math.abs(a)>.5);
  }
  casework('shark',45.1,2.866,29,4.31,0);
  casework('whale',53.7,2.838,29,3.39,0);
  casework('shark',43,3.175,69,5.62,Math.PI/2);
  casework('whale',55,2.974,70.3,5.21,-Math.PI/2);
  for(const x of [38.55,59.45])casework(x<49?'shark':'whale',x,3.52,96,5.71,Math.PI);
}
