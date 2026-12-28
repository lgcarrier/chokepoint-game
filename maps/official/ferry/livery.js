// The Traverse fleet emblem, destination boards and life-saving notices use
// one local atlas. The UV crop leaves a gutter for the minified lettering.
export function ferryLivery(T){
  const sheet=document.createElement('canvas'),uv={};
  sheet.width=2048;sheet.height=1024;
  const c=sheet.getContext('2d'),navy='#102f49',sea='#007882',foam='#fff9e8';
  const gold='#ffb148',orange='#ee5127',sky='#77c8cb';
  function frame(id,x,y,w,h){
    c.setTransform(1,0,0,1,x,y);
    const u=(x+4)/2048,v=1-(y+h-4)/1024,U=(x+w-4)/2048,V=1-(y+4)/1024;
    uv[id]=[[u,v],[U,v],[U,V],[u,V]];
  }
  function rect(color,x,y,w,h){c.fillStyle=color;c.fillRect(x,y,w,h);}
  function disk(color,x,y,r){c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=color;c.fill();}
  function path(color,...points){
    c.beginPath();for(const p of points)c.lineTo(...p);c.closePath();c.fillStyle=color;c.fill();
  }
  function text(color,s,x,y,size,width,weight='900'){
    c.font=weight+' '+size+'px Arial, sans-serif';c.textAlign='center';c.fillStyle=color;c.fillText(s,x,y,width);
  }
  function badge(x,y,scale){
    c.save();c.translate(x,y);c.scale(scale,scale);
    disk(navy,0,0,245);disk(foam,0,0,231);disk(sea,0,0,219);
    c.beginPath();c.arc(0,0,219,0,Math.PI*2);c.clip();
    disk(gold,0,-45,135);disk(orange,0,-30,124);
    path(navy,[-230,-117],[-131,-36],[-110,-44],[-21,5],[92,-24],[143,-92],[224,-61],[236,218],[-224,218]);
    for(let j=0;j<4;j++){
      const h=j*43+32;
      path([foam,sky,sea,foam][j],[-232,h-25],[-127,h+1],[11,h-8],[126,h-27],[224,h-13],[219,h+12],
        [122,h-8],[6,h+18],[-120,h+25],[-232,h+2]);
    }
    path(foam,[-175,-114],[-71,-98],[1,-62],[60,-106],[173,-145],[93,-94],[26,-35],[-1,-6],[-62,-65]);
    c.restore();
  }
  frame('crest',0,0,512,512);badge(256,256,1);
  frame('line',512,0,1536,256);
  rect(navy,0,0,1536,256);badge(151,128,.47);
  text(foam,'T R A V E R S E',870,154,154,1140,'italic 900');
  text(gold,'T R A V E R S I E R S    D U    S A I N T - L A U R E N T',866,217,40,1170);
  frame('boarding',512,256,1024,256);rect(navy,0,0,1024,256);
  rect(sea,9,9,238,238);text(foam,'01',128,193,174,211);
  text(foam,'EMBARQUEMENT',634,122,91,712);rect(gold,278,146,710,7);
  text(foam,'V É H I C U L E S    •    3,1  m   M A X.',636,217,45,672);
  frame('green',1536,256,256,256);rect('#092422',0,0,256,256);
  path('#5bffb0',[101,32],[155,32],[155,128],[202,81],[235,115],[128,222],[21,115],[54,81],[101,128]);
  for(let y=4;y<256;y+=8)for(let x=4;x<256;x+=8)disk('#0d2b31',x,y,1.45);
  frame('rescue',1792,256,256,256);rect(foam,0,0,256,256);rect('#087664',8,8,240,240);
  disk(foam,128,128,97);disk('#087664',128,128,53);
  c.save();c.translate(128,128);
  for(let i=0;i<4;i++){c.rotate(Math.PI/2);rect('#087664',-14,47,28,61);}
  c.restore();
  // A printed sailing guide, mounted in a sealed case on the promenade.
  frame('crossing',0,512,1024,512);
  rect(foam,0,0,1024,512);rect(sky,14,14,996,484);
  disk(gold,736,187,133);disk(orange,736,187,122);
  path(sea,[14,164],[187,202],[329,170],[426,201],[504,150],[580,181],[610,162],[726,227],
    [843,154],[899,178],[963,143],[1010,152],[1010,355],[14,355]);
  path(navy,[14,212],[183,227],[359,189],[433,236],[522,204],[642,264],[803,238],[1010,191],
    [1010,488],[14,488]);
  rect(sea,14,271,996,220);
  for(let j=0;j<21;j++)rect(j%3?sky:foam,23+157*j%875,291+17*j%105,109-j*2,4);
  path(navy,[136,248],[532,248],[479,308],[195,308]);rect(foam,202,209,251,39);
  rect(foam,319,184,120,25);rect(navy,244,178,24,31);
  for(let i=0;i<10;i++)rect(navy,215+23*i,218,15,15);
  for(let i=0;i<4;i++)rect(navy,326+27*i,190,22,12);
  path(navy,[783,290],[923,290],[966,342],[724,342]);
  path(foam,[821,116],[876,116],[905,305],[798,305]);
  path(orange,[813,190],[887,190],[895,239],[807,239]);
  rect(navy,810,61,77,48);rect(gold,820,70,57,31);
  path(navy,[796,61],[848,26],[902,61]);rect(navy,797,109,105,13);
  text(navy,'LE FLEUVE',326,122,117,577);
  rect(navy,14,385,996,113);text(foam,'LA TRAVERSE   •   BAS-SAINT-LAURENT',512,462,47,914);
  for(const s of [0,1]){
    frame('boat'+s,1024,512+s*128,512,128);rect(foam,0,0,512,128);rect(navy,8,8,496,112);
    text(foam,'TRAVERSE   0'+(s+1),256,96,71,467);
  }
  frame('capacity',1536,512,512,256);rect(gold,0,0,512,256);rect(navy,7,7,498,242);rect(gold,14,14,484,228);
  text(navy,'CANOT',256,132,123,446);text(navy,'24 PERSONNES',256,209,57,430);
  frame('way',1024,768,1024,256);rect(navy,0,0,1024,256);
  badge(128,128,.44);text(foam,'PROMENADE',619,132,101,730);
  text(gold,'P O N T    0 2     /     P A S S A G E R S',623,205,36,720);
  const map=new T.CanvasTexture(sheet);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;map.name='ferry-livery';
  const mat=new T.MeshStandardMaterial({name:'ferry-graphics',map,alphaTest:.46,
    emissiveMap:map,emissive:0xffffff,emissiveIntensity:.09,roughness:.58});
  return {mat,uv};
}
