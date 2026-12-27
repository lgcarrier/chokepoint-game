// A fired-tile panorama of the town as seen from downriver. Kept on a
// single sheet so the brushwork continues across the joints between tiles.
function panorama(T){
  const sheet=document.createElement('canvas');
  sheet.width=1536;sheet.height=384;
  const c=sheet.getContext('2d');
  const ink='#163d52',sea='#237182',sky='#b7d7cf',gold='#e9ab4b',white='#fff1cd';
  function rect(color,x,y,w,h){c.fillStyle=color;c.fillRect(x,y,w,h);}
  function circle(color,x,y,r){
    c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
  }
  function path(color,d){c.fillStyle=color;c.fill(new Path2D(d));}
  let seed=4003;
  const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  rect(white,0,0,1536,384);
  for(let i=0;i<25;i++){
    c.save();c.translate(690,196);c.rotate(i*Math.PI/25);
    path('#f3d395','M -4 0 L -35 -785 H 35 L 4 0 Z');c.restore();
  }
  circle(white,690,171,124);circle(gold,690,171,116);
  for(let j=0;j<2;j++){
    c.beginPath();c.moveTo(0,384);
    for(let i=0;i<36;i++){
      const x=i*44;
      c.lineTo(x,90+j*55+18*rnd()+116*Math.sin(x*.0021)**4+22*Math.cos(x*.021+4*j));
    }
    c.lineTo(1536,384);c.fillStyle=j?sea:sky;c.fill();
  }
  rect('#579c9c',0,263,1536,121);
  for(let i=0;i<230;i++)rect(i%4?sky:gold,1536*rnd(),265+95*rnd(),6+67*rnd(),1+rnd()*3);
  path(ink,'M0 190 H285 L651 312 L505 342 H0Z M1536 155 H1194 L908 327 H1536Z');
  path(ink,'M170 185 H1300 V304 H1137 C1130 188 961 188 940 304 H893 C864 181 569 181 544 304 H495 C478 194 317 194 308 304 H170Z');
  rect(white,184,188,1105,6);
  for(let i=0;i<49;i++){
    rect(ink,237+i*22,167,4,19);rect(white,237+i*22,176,3,7);
  }
  rect(ink,236,164,1062,5);
  function house(x,y,w,h){
    rect(white,x,y,w,h);
    path(sea,`M${x} ${y}h${w}v${h}Z`);
    path(ink,`M${x-6} ${y}l${.32*w} ${-w*.26}h${w*.53}L${x+w+5} ${y}Z`);
    rect(gold,x-3,y,w+5,4);
    for(let i=0;i<3;i++)rect(ink,x+w*(i+.4)/3,y+10,8,16);
  }
  for(let j=0;j<2;j++)for(let i=0;i<8;i++){
    const x=j?1056+i*60:21+i*61;
    const y=106+52*rnd()+21*Math.sin(x/163);
    house(x,y,54+rnd()*23,193-y);
  }
  house(993,120,132,64);
  rect(white,1059,55,44,84);circle(ink,1081,54,24);rect(gold,1056,55,50,5);
  circle(ink,1081,82,12);rect(ink,1069,82,24,21);
  rect(ink,1079,16,4,20);rect(ink,1073,22,16,4);
  for(const [x,y] of [[526,93],[577,77],[831,112],[882,95],[911,125]])
    path(ink,`M${x} ${y}q15 -3 22 6q12 -15 29 -11q-17 2 -29 20q-10 -13 -22 -15`);
  for(const sign of [-1,1]){
    c.save();c.translate(sign<0?1516:20,0);c.scale(sign,1);
    path(ink,'M43 366 Q136 223 150 95 L157 95 Q160 227 82 368Z');
    for(let i=0;i<9;i++){
      c.save();c.translate(154,104);c.rotate(i*.54-3.51);
      path(ink,'M0 0 Q80 -58 157 30 Q117 4 72 9 L80 3 L29 6 L38 0Z');c.restore();
    }
    c.restore();
  }
  for(let i=0;i<12000;i++)rect(i%2?'#faf2d127':'#1a383714',rnd()*1536,rnd()*384,rnd()*5,rnd()*3);
  for(const [w,color] of [[26,ink],[17,gold],[11,white],[7,ink]]){
    c.strokeStyle=color;c.lineWidth=w*2;c.strokeRect(0,0,1536,384);
  }
  for(let i=0;i<32;i++)for(let j=0;j<8;j++){
    rect('#ffffff10',i*48,j*48,48,48*rnd());
    rect('#142c3d8c',i*48,j*48,2,48);
    rect('#142c3d8c',i*48,j*48,48,2);
  }
  const map=new T.CanvasTexture(sheet);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  return new T.MeshStandardMaterial({name:'gorge-panorama',map,roughness:.41});
}

export function municipal(T,k,{box,face,lathe}){
  // The existing lintel is half a metre above the side walls. Carry it
  // down outside the clear 4 m opening on both sides of the gate.
  for(const x of [81.73,86.27]){
    box(k.plaster,x-.27,11.14,35.45,x+.27,12.1,36);
    for(const z of [35.43,36.02]){
      box(k.limestone,x-.227,8.54,z-.064,x+.227,11.89,z+.064);
      box(k.enamel,x-.152,8.95,z-.072,x+.152,11.46,z+.072);
      for(const y of [8.85,11.42])box(k.marble,x-.25,y,z-.12,x+.25,y+.139,z+.12);
    }
    box(k.limestone,x-.32,12.08,35.36,x+.32,12.24,36.09);
    lathe(k.enamel,x,12.24,35.73,[[0,.16],[.08,.145],[.22,.215],[.34,.154],[.46,.013]],12);
  }
  box(k.tileEdge,81.43,12.08,35.29,86.57,12.21,36.16);
  for(const s of [-1,1]){
    const z=s<0?35.435:36.015;
    for(let j=0;j<2;j++){
      const x=84+s*(j-.5)*2;
      face(k.ceramics.art,[[x-s,11.76,z],[x+s,11.76,z],[x+s,12.01,z],[x-s,12.01,z]],[0,0,s],1,k.ceramics.border);
    }
  }
  for(const z of [24.32,33.4,35.07]){
    box(k.limestone,77.93,8.82,z-.144,78.573,11.2,z+.144);
    box(k.tileEdge,77.87,11.18,z-.2,78.64,11.29,z+.2);
  }
  box(k.enamel,78.52,8.891,24.98,78.561,10.875,32.74);
  for(const y of [8.863,10.857])box(k.limestone,78.51,y,24.891,78.625,y+.079,32.829);
  face(panorama(T),[[78.567,8.94,32.66],[78.567,8.94,25.06],[78.567,10.84,25.06],[78.567,10.84,32.66]],
    [1,0,0],1,[[0,0],[1,0],[1,1],[0,1]]);
}
