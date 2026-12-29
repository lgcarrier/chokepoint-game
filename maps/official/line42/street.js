import { marqueeVan } from '../../shared/marquee-exterior.js';
import { createChasmMesher } from '../../shared/chasm-art.js';

// On the rue des Forges the two approach lanes run east/west. The first
// five metres of the glazed entrance are on grade, before the first riser.
const vans = [[37.9, 8.3], [40.5, 12.35]];
const lamps = [[33,6.35], [43.1,6.35], [56,6.35], [63.8,6.35],
  [34,15.15], [43.1,15.15], [52,15.15], [63,15.15]];
const blocks = [
  // x limits, street face, upper storeys, exterior, awning and shop
  [30,42,4,4,'brick','#254644','PHARMACIE'],
  [42,54,4,3,'concrete','#80383a','CAFÉ DU NORD'],
  [54,66,4,5,'brick','#233e50','HÔTEL'],
  [30,44.8,20,3,'concrete','#294250','LIBRAIRIE'],
  [50.2,66,20,4,'brick','#81353b','BOULANGERIE'],
];
const edges = [44.9,50.1];

export function streetLayout({box}) {
  for (const [lo,hi,z,levels,finish] of blocks) {
    const back=z===4?z-8:z+6;
    box('shops-'+lo+'-'+z,lo,0,Math.min(z,back),hi,4.7+3*levels,Math.max(z,back),finish,'concrete');
  }
  for (const [i,[x,z]] of vans.entries()) {
    // Stepped collision follows the Marquee panel van's bonnet and cabin.
    box('van-'+i,x-2.65,.24,z-.99,x+1.55,2.23,z+.99,null);
    box('bonnet-'+i,x+1.55,.6,z-.99,x+2.44,1.54,z+.99,null);
  }
  for (const [i,[x,z]] of lamps.entries())
    box('lamp-'+i,x-.105,0,z-.105,x+.105,5.05,z+.105,null);
  for (const x of [30,66])
    box('road-closure-'+x,x-.14,0,4,x+.14,2.28,20,null);
  for (const x of edges) {
    box('pavilion-kick-'+x,x-.1,0,15,x+.1,.35,27,'trim');
    box('pavilion-glass-'+x,x-.05,.35,15,x+.05,3.8,27,'glass','glass');
  }
  box('pavilion-back',45,0,27,50,.35,27.1,'trim');
  box('pavilion-back-glass',45,.35,27,50,3.8,27.1,'glass','glass');
  box('pavilion-canopy',44.65,3.78,14.7,50.35,3.83,27.15,'glass','glass');
  box('pavilion-fascia',44.88,2.64,14.95,50.12,3.78,15.21,'dark');
}

// Use the same steel panel vans and tyre profiles as Marquee, with the
// black unmarked bodywork of Basilique. Batches are shared with street ironwork.
function streetMetal(T, root, parts) {
  const mesh=createChasmMesher(T);
  const finish=(name,color,roughness,metalness=0)=>new T.MeshStandardMaterial({
    name:'line42-'+name,color,roughness,metalness,vertexColors:true,
  });
  const iron=finish('iron',0x343e45,.46,.45), paint=finish('enamel',0x1b252f,.28,.46);
  const alloy=finish('nickel',0xa1a9a7,.33,.65), rubber=finish('tyres',0x111518,.83);
  const lamp=finish('lamp',0xffefd6,.32), signal=finish('signal',0xce392a,.3);
  lamp.emissive.setRGB(3.3,2.15,1.26);
  signal.emissive.setRGB(1.8,.04,.015);
  const kit={
    van:paint,iron,frame:iron,chassis:iron,ink:rubber,rubber,red:signal,lamp,
    windshield:finish('windshield',0x506f86,.15,.48),enamel:paint,brass:alloy,
    wheelBright:alloy,sash:iron,streetChart(){},
    contact:new T.MeshBasicMaterial({name:'line42-contact',color:0x06080a,transparent:true,opacity:.44,depthWrite:false}),
  };
  for (const [x,z] of vans) {
    marqueeVan(mesh,kit,{position:[x,0,z],size:[5.4,2.3,2.1]});
    const rear=x-2.683;
    for(const dx of [-1.998,-.412])parts('dark',x+dx,2.255,z,.083,.042,1.86);
    parts('silver',rear,1.053,z+.444,.028,.221,.459);
    parts('#c6d0cc',rear-.016,1.053,z+.444,.012,.178,.416);
    parts('blue',rear-.026,1.114,z+.444,.01,.023,.397);
    for(let i=-3;i<=3;i++){
      if(!i)continue;
      parts('dark',rear-.028,1.042,z+.444+i*.047,.012,.08,.017);
      parts('dark',rear-.028,1.007,z+.435+i*.047,.012,.012,.034);
    }
    for(const s of [-1,1]){
      parts('silver',rear,1.364,z+s*.503,.035,.032,.799);
      for(let i=0;i<4;i++)
        parts('dark',rear,1.632+i*.099,z+s*.461,.029,.021,.739);
      mesh.beam(iron,[x+2.48,.69,z+s*.704],[x+2.48,1.29,z+s*.704],.035,.035,8);
      parts('silver',x+2.339,.893,z+s*.729,.279,.036,.457);
      for(let i=0;i<4;i++)parts('dark',x+2.523,1.109,z+s*(.56+.113*i),.021,.197,.02);
      mesh.beam(alloy,[x+2.257,.768,z+s*.833],[x+2.676,.768,z+s*.833],.063,.063,12);
    }
    for(const y of [1.196,1.278])parts('silver',x+2.482,y,z,.04,.032,1.48);
    parts('black',x+2.532,.782,z,.247,.09,1.858);
  }

  // Small sag on the feeder cables between the insulators. Keep the
  // middle of the crossing clear, framing the station from both spawns.
  for(const x of [32.85,62.85])for(const dx of [0,.31]){
    const anchor=i=>[x+dx,6.64+dx-.8*Math.sin(i*Math.PI/12),4+16*i/12];
    for(let j=0;j<12;j++)mesh.beam(rubber,anchor(j),anchor(j+1),.017);
    for(const z of [4,20])parts('steel',x+dx,6.64+dx,z,.144,.17,.56);
  }

  for (const [x,z] of lamps) {
    const side=z>10?-1:1;
    mesh.lathe(iron,x,0,z,[[0,.19],[.09,.19],[.15,.14],[.65,.125],[.72,.08],[4.92,.059],[5.02,.036]],12);
    mesh.lathe(alloy,x,0,z,[[.63,.129],[.67,.128]],12);
    mesh.beam(iron,[x,4.83,z],[x,5,z+side*1.33],.05,.05,8);
    mesh.beam(iron,[x,4.37,z],[x,4.93,z+side*.74],.03,.03,8);
    const t=z+side*1.27;
    parts('dark',x,4.94,t,.4,.13,.93);
    parts('amber',x,4.86,t,.32,.055,.78);
    // A paired set of red signals marks the closed cross street.
    if(x===56||x===52) {
      const dir=x===56?-1:1;
      const u=x+dir*.32;
      parts('steel',x+dir*.15,3.52,z,.34,.063,.068);
      parts('black',u,3.52,z,.37,1.07,.29);
      for (let i=0;i<3;i++) {
        const y=3.84-.32*i;
        mesh.beam(i===0?signal:rubber,[u,y,z+side*.14],[u,y,z+side*.17],.119,.119,14);
        parts('dark',u,y+.132,z+side*.215,.29,.028,.19);
      }
    }
  }
  for (const x of [33.5,53.5,61.5]) {
    const z=11.3;
    mesh.lathe(iron,x,.002,z,[[0,.43],[.005,.42],[.007,.36]],32);
    for (let i=-3;i<=3;i++) {
      const reach=Math.sqrt(.115-(i*.085)**2);
      parts('black',x,.01,z+i*.085,reach*2,.004,.025);
    }
  }
  for (let i=-3;i<=3;i++) {
    const x=47.5+i*.465,r=i===0?.115:.066;
    mesh.beam(i===0?signal:lamp,[x,1.71,25.37],[x,1.71,25.34],r,r,16);
    if(i===0)mesh.beam(lamp,[x,1.71,25.34],[x,1.71,25.33],.067,.067,16);
  }
  mesh.build(root);
}

function pavilion(part,sign) {
  // Longitudinal box sections, ridge lights, gutters, transverse trusses.
  for (const x of edges) {
    const inward=x<47.5?1:-1;
    for (const [y,w,h] of [[.36,.208,.062],[1.05,.134,.074],[3.48,.16,.13],[3.78,.248,.284]])
      part('dark',x,y,20.98,w,h,12.27);
    for (let i=0;i<=8;i++) {
      const z=15+1.5*i;
      part('dark',x,1.9,z,.184,3.8,.141);
      part('silver',x+inward*.095,1.95,z,.011,3.2,.035);
      if (i<8) {
        part('white',x,1.27,z+.75,.105,.03,1.34);
        part('blue',x,1.19,z+.75,.106,.081,1.34);
      }
    }
    for (let i=0;i<4;i++) {
      const z=16.5+i*3;
      part('steel',x+inward*.173,3.43,z,.218,.155,2.42);
      part('light',x+inward*.173,3.34,z,.164,.04,2.28);
    }
    part('silver',x+inward*.218,.967,17.53,.066,.065,5.06);
    for (const z of [15.25,16.94,18.63,19.95])
      part('dark',x+inward*.127,.94,z,.216,.04,.06);
  }
  for (let i=0;i<=8;i++) {
    const z=15+1.5*i;
    part('dark',47.5,3.725,z,5.56,.244,.094);
    part('steel',47.5,3.86,z,5.57,.065,.076);
  }
  for (let i=1;i<5;i++) part('steel',44.9+1.04*i,3.789,21.01,.067,.144,12.23);
  for (let i=1;i<4;i++) part('dark',44.9+1.3*i,1.93,27.05,.124,3.86,.198);
  part('dark',47.5,3.78,14.8,5.7,.32,.213);
  part('silver',47.5,3.885,14.683,5.7,.042,.037);
  part('blue',47.5,2.734,14.935,5.1,.093,.044);
  part('light',47.5,2.62,15.087,4.86,.045,.146);
  // Ribbed corner castings and a projecting enamel drip edge. The luminous
  // parts are set into the fascia, leaving the full 5 m stair opening.
  for(const [y,w,h,z,d,mat] of [
    [3.936,5.84,.093,14.718,.58,'#5b8784'],[3.84,5.82,.128,14.57,.36,'dark'],
    [3.75,5.74,.041,14.491,.14,'light'],[3.676,5.68,.094,14.631,.43,'#52777b'],
    [3.606,5.54,.04,14.704,.37,'#c7945c'],[2.813,5.21,.026,14.881,.078,'#bb915f'],
  ])part(mat,47.5,y,z,w,h,d);
  for(const x of edges){
    const side=Math.sign(x-47.5);
    for(const [y,h,w] of [[.24,.45,.29],[.49,.1,.31],[2.56,.1,.276],[2.69,.16,.316],[3.15,.86,.244]])
      part('dark',x+side*.056,y,15,w,h,w+.052);
    for(const y of [.353,.512,2.524,2.65,3.54])
      part('#c69860',x+side*.056,y,15,.325,.032,.395);
    for(const dx of [-.061,0,.061])
      part(dx?'#79a3a5':'light',x+side*.058+dx,1.52,14.921,.028,1.91,.078);
    for(let j=0;j<8;j++){
      const z=15.75+1.5*j;
      for(const y of [1.087,3.53])part('#cb9c65',x,y,z,.164,.02,1.4);
      for(const dz of [-.38,-.19,0,.19,.38])
        part('white',x,1.19,z+dz,.112,.044,.078);
    }
  }
  for(let i=-8;i<=8;i++)
    part('silver',47.5+i*.311,3.628,14.744,.058,.07,.415);
  part('steel',47.5,.018,15.11,4.94,.02,.212);
  for(const z of [15.036,15.085,15.134,15.183])part('black',47.5,.03,z,4.84,.005,.025);
  // Twin enamel route badges with the pavilion's brass trim and two rails.
  for(const x of [45.46,49.54]){
    part('dark',x,3.18,14.905,.716,.708,.096);
    part('#cb9c65',x,3.18,14.847,.664,.652,.031);
    part('#10243d',x,3.18,14.825,.607,.598,.022);
    sign('42',x,3.223,14.807,.583,.461,Math.PI,'#10243d','#fff0cc');
    for(const y of [2.956,3.012])part('#7ee2e0',x,y,14.806,.513,.023,.01);
  }
  sign('LINE 42',47.5,3.18,14.914,3.21,.764,Math.PI,'#10243d');
  sign('SORTIE   ↑   RUE DES FORGES',47.5,3.18,15.23,4.53,.675,0,'#174237');

  // A suspended strip map is visible through the canopy from the crossing.
  for(const x of [46.2,48.8])part('steel',x,3.15,25.5,.047,1.04,.047);
  part('steel',47.5,2.03,25.5,3.85,1.26,.137);
  part('dark',47.5,2.03,25.42,3.75,1.16,.072);
  sign('↓   GUICHETS  ·  QUAIS',47.5,2.24,25.365,3.54,.555,Math.PI,'#10243d');
  part('blue',47.5,1.71,25.367,3.69,.063,.036);

  // A tactile warning field lies flush with the start of the descending run.
  part('yellow',47.5,.018,19.58,4.78,.031,.47);
  for (let i=0;i<50;i++) for (let j=0;j<4;j++)
    part('#efc74e',45.181+i*.094,.038,19.43+j*.097,.038,.011,.038);
}

// Independently stock the display cases. Each bay is clipped to a cell on
// the same mipmapped sheet as the flats, light boxes and street plates.
function display(c,rect,id){
  const pharmacy=id===4,cafe=id===5,books=id===6,bread=id===7;
  const wood=pharmacy?'#48625c':'#533527';
  let seed=id;
  const roll=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const palette=['#d58358','#bd4b38','#385654','#ffd49d','#cf9e4d','#694133','#678984'];
  rect(wood,9,111,494,259);
  for(let row=0;row<4;row++){
    const y=163+54*row;
    for(let i=0;i<3;i++){
      const left=17+165*i;
      rect('#221d1e',left,y-46,155,46);
      if(bread){
        // Mix upright baguettes, round loaves and the smaller pastry
        // trays. The windows are ~twice as wide as these square charts.
        const style=(row+i*2)%3;
        for(let x=left+9;x<left+144;){
          const w=[4,9,7][style],h=[21,14,8][style]*(.75+.25*roll());
          c.fillStyle=['#b65d28','#d98139','#e4a352'][Math.floor(3*roll())];
          c.beginPath();c.ellipse(x,y-h,w,h,.245*roll(),0,Math.PI*2);c.fill();
          if(style<2)for(let j=0;j<3;j++)rect('#ffd79c',x-3+j,y-h*(.66+j*.35),w,1);
          x+=2*w+1+roll()*3;
        }
        rect('#99552a',left,y-8,155,9);
        rect('#ffe2b0',left+53,y-9,38,11);
        rect('#48291f',left+60,y-5,25,2);
      }else{
        for(let x=left+3;x<left+142;){
          const w=books?3+roll()*8:13+roll()*5,h=15+roll()*26;
          const color=pharmacy?'#dee5d6':palette[Math.floor(roll()*palette.length)];
          rect(color,x,y-h,w,h);
          rect(pharmacy?'#729783':'#f4d9b0',x,y-h+3,w,pharmacy?6:2);
          if(!books)rect('#ffc58d',x+3,y-h-4,w-6,4);
          rect('#0000003d',x,y-h,w*.26,h);
          x+=w+1;
        }
      }
      rect('#bf8a60',left,y,155,3);
      rect('#110d1044',left,y+3,155,8);
    }
  }
  rect(wood,0,346,512,166);
  rect('#cc9469',0,351,512,13);
  for(let x=6;x<511;x+=14)rect('#291e1d88',x,365,5,149);
  if(cafe)for(const x of [81,201,325,446]){
    for(const s of [-1,1])rect('#251a19',x+s*38,306,9,215);
    for(const y of [306,332,401])rect('#382325',x-39,y,80,14);
  }
  if(books)for(let j=0;j<12;j++){
    const x=14+41*j,y=352+roll()*16;
    rect(palette[j%7],x,y-64,38,63);
    rect('#e2c59e',x+4,y-58,30,7);
    rect('#eeab71',x+5,y-47,17,3);
  }
  for(const x of [89,249,395]){
    rect('#3d3531',x-2,0,5,96);
    const glow=c.createRadialGradient(x,104,4,x,104,162);
    glow.addColorStop(0,'#ffefba');glow.addColorStop(1,'#ffc55c00');
    rect(glow,x-162,-58,324,324);
    rect('#fff4de',x-15,90,30,36);
    rect('#473425',x-35,67,70,34);
  }
}

const plates=[
  ['MÉTRO     •     LES FORGES','#0a2540','#ddfaff'],
  ['rue des Forges','#16455d','#ffffff'],
  ['RUE FERMÉE','#dd752e','#1d2229'],
  ['HÔTEL','#871828','#fff2bc'],
  ['LIBRAIRIE','#102535','#ffce73'],
  ['BOULANGERIE','#a7312e','#fff5df'],
  ['CAFÉ DU NORD','#802b31','#ffe590'],
  ['LES FORGES','#142c49','#a5ecf7'],
];

function glazing(T) {
  const canvas=document.createElement('canvas');
  canvas.width=2048; canvas.height=1024;
  const c=canvas.getContext('2d');
  function rect(color,x,y,w,h) {
    c.fillStyle=color; c.fillRect(x,y,w,h);
  }
  for (let index=0;index<8;index++) {
    c.save();
    c.translate(index%4*512,index<4?0:512); c.beginPath(); c.rect(0,0,512,512); c.clip();
    if(index===3){
      for(const [id,[title,bg,ink]] of plates.entries()){
        const y=id*64;
        rect(bg,0,y,512,64);
        c.font=id<3?'bold 42px Arial':'bold 48px Georgia';
        c.fillStyle=ink;c.textAlign='center';c.textBaseline='middle';
        c.fillText(title,256,y+34,462);
        for(const offset of [5,57])rect(ink,11,y+offset,490,2);
      }
      c.restore();
      continue;
    }
    const lit=index>1, shop=index>=4;
    const sky=c.createLinearGradient(0,0,0,512);
    sky.addColorStop(0,lit?'#8b5736':'#5b7487');
    sky.addColorStop(.47,lit?'#ffcf82':'#354556');
    sky.addColorStop(1,lit?'#614237':'#1b2a38');
    rect(sky,0,0,512,512);
    if (shop)display(c,rect,index);
    else {
      for (const x of [12,350]) {
        for (let i=0;i<8;i++) {
          const opacity=.15+.12*Math.sin(i*1.9);
          rect('rgba(12,23,30,'+opacity+')',x+19*i,0,21,512);
        }
      }
      const length=[4,18,7][index];
      for (let y=0;y<length;y++) {
        rect('#091f3060',0,y*24,512,6);
        rect('#cfd8d760',0,y*24+6,512,16);
      }
    }
    // Reflected roofline, broad sky gradient and edge falloff.
    c.globalAlpha=lit?.16:.35;
    for(let i=0;i<6;i++) {
      const y=190+43*Math.sin(1.73*i+index);
      rect('#152331',i*86,y,86,400);
      for (let j=0;j<4;j++) rect('#c2cbce',i*86+32,y+20+48*j,22,29);
    }
    c.globalAlpha=1;
    for (const x of [-190,-130,376]) {
      c.save(); c.translate(x,0); c.transform(1,0,.65,1,0,0);
      rect('#d7f5ff18',0,0,36,512); c.restore();
    }
    const rim=c.createRadialGradient(256,247,119,256,247,350);
    rim.addColorStop(0,'#050b1300'); rim.addColorStop(1,'#050b1399');
    rect(rim,0,0,512,512);
    c.restore();
  }
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace; map.anisotropy=8;
  return new T.MeshStandardMaterial({name:'line42-shopfronts',map,roughness:.32,metalness:.14,
    emissiveMap:map,emissive:0xffffff,emissiveIntensity:.94,vertexColors:true});
}

function shops(T,root,part,sign,fixture) {
  const draw=createChasmMesher(T), chart=glazing(T);
  function plate(id,x,y,z,w,h,dir=0){
    const s=Math.sin(dir),c=Math.cos(dir),v=1-id/16;
    draw.face(chart,[[x-c*w/2,y-h/2,z+s*w/2],[x+c*w/2,y-h/2,z-s*w/2],
      [x+c*w/2,y+h/2,z-s*w/2],[x-c*w/2,y+h/2,z+s*w/2]],[s,0,c],1,
      [[.752,v-.06],[.998,v-.06],[.998,v-.002],[.752,v-.002]]);
  }
  // Double-sided light boxes face the two directions of the avenue.
  for(const side of [-1,1]){
    const x=47.5+side*2.6;
    part('dark',x,2.99,17.24,.221,.74,4.31);
    part('light',x,2.61,17.24,.171,.027,4.23);
    for(const s of [-1,1])plate(0,x+s*.117,2.99,17.24,4.21,.644,s*Math.PI/2);
    const a=48+18*side;
    part('dark',a,1.68,11,.15,.68,2.17);
    plate(2,a-side*.081,1.68,11,2.1,.61,-side*Math.PI/2);
  }
  for(const [x,z] of [[43.1,15.15],[56,6.35]]){
    part('steel',x,2.62,z,1.63,.36,.178);
    for(const s of [-1,1])plate(1,x,2.62,z+s*.095,1.59,.31,s<0?Math.PI:0);
  }
  // The illuminated station name sits in a fluted copper surround above
  // the station's actual rear vent, seen through the entrance roof.
  part('dark',47.5,5.6,27,5.23,1.14,.277);
  plate(7,47.5,5.6,26.855,5.08,.989,Math.PI);
  for(const x of [44.99,50.01]){
    for(let j=0;j<4;j++)part('#609389',x+Math.sign(x-47.5)*j*.158,7.9,26.94,.103,7.91,.29);
    part('amber',x,8.47,26.786,.038,4.56,.038);
  }
  for(const y of [6.42,9.54,11.98])part('#9a8370',47.5,y,26.913,5.94,.14,.53);
  for(const [id,[lo,hi,z,levels,finish,awning,name]] of blocks.entries()) {
    const frontage=hi-lo, center=(lo+hi)/2, side=z===4?1:-1;
    const yaw=side===1?0:Math.PI;
    function course(mat,x,y,w,h,depth,offset=0) {
      part(mat,x,y,z+side*offset,w,h,depth);
    }
    function pane(x,y,w,h,cell,flip=false,shade=1) {
      const point=(u,v)=>[x+u*w*side,y+v*h,z+side*.103];
      const a=cell%4*.25+(flip?.249:.001),b=a+(flip?-.248:.248);
      const v=cell<4?1:.5;
      draw.face(chart,[point(-.5,-.5),point(.5,-.5),point(.5,.5),point(-.5,.5)],
        [0,0,side],shade,[[a,v-.498],[b,v-.498],[b,v-.002],[a,v-.002]]);
    }
    const cornice=finish==='concrete'?'#adada6':'#8e8274';
    const height=levels*3+4.7;
    course('trim',center,.186,frontage,.35,.36);
    for (const [y,h,depth] of [[3.84,.21,.36],[4.05,.09,.57],[height-.35,.25,.34],[height-.13,.17,.68]])
      course(cornice,center,y,frontage,h,depth);
    // Upper floors with stone sills, recessed sashes and alternating blinds.
    const n=Math.round(frontage/3.0), pitch=frontage/n;
    for(let i=0;i<=n;i++){
      const x=lo+.29+(frontage-.58)*i/n;
      course(cornice,x,height-.71,.324,.65,.46);
      if(finish==='concrete'||i===0||i===n){
        course(cornice,x,(height+3.6)/2,.26,height-4.64,.11);
        course('#827865',x,(height+3.6)/2,.097,height-4.7,.063,.069);
      }
    }
    for(let x=lo+.32;x<hi-.13;x+=.42)course(cornice,x,height-.466,.158,.196,.546);
    for (let i=0;i<n;i++) {
      const x=lo+(i+.5)*pitch;
      for(let j=0;j<levels;j++) {
        const y=5.77+j*3;
        const lit=(i*7+j*5+id*11)%9<4;
        course('dark',x,y,1.72,2.15,.176);
        pane(x,y,1.54,1.99,lit?2:(i+j)%2,(i+j)%3===0,.67+.08*((j+3*i)%5));
        course('dark',x,y,.074,2.1,.068,.12);
        course('dark',x,y+.48,1.61,.074,.064,.119);
        course(cornice,x,y-1.11,1.95,.128,.28,.089);
        if(finish==='brick')course(cornice,x,y+1.17,1.84,.17,.25,.035);
        for(const s of [-1,1])course('#745d4b',x+s*.825,y,.077,2.1,.056,.095);
        if((i+id)%3===0&&j<3){
          // Stacked iron galleries. Their brackets end at the supporting
          // pilasters above the awning, well above the street approaches.
          course('dark',x,y-1.139,2.38,.105,1.02,.51);
          course('#9e8374',x,y-1.127,2.44,.067,.076,1.023);
          for(const lift of [-.21,-.382,-.971])course('dark',x,y+lift,2.336,.052,.06,.962);
          for(let k=-6;k<=6;k++)course('#273541',x+k*.19,y-.643,.042,.883,.044,.958);
          for(const s of [-1,1]){
            course('dark',x+s*1.141,y-.21,.067,.057,.923,.5);
            for(let k=1;k<5;k++)course('#273541',x+s*1.141,y-.643,.044,.883,.043,k*.193);
            part('dark',x+s*.909,y-1.381,z+side*.439,.092,.084,.93,-.465*side);
          }
          if((j+id)%2===0){
            course('#a95534',x,y-.97,1.47,.227,.345,.657);
            for(let k=-4;k<=4;k++){
              const h=.15+.08*Math.sin(k*7.61);
              course(k%3?'#3a614b':'#71803a',x+k*.161,y-.861+h/2,.189,h,.327,.687);
            }
          }
        }
      }
    }
    // Recessed display windows, transoms and a central shop door.
    for(const s of [-1,1]) {
      const w=frontage/2-1.42, x=center+s*(w/2+.82);
      course('dark',x,1.6,w,2.54,.148);
      const cell=[4,5,2,6,7][id];
      pane(x,1.605,w-.17,2.33,cell,(id%2===0)===(s>0));
      fixture(x,2.34,z+side*.689,id===0?0xc1e4dc:0xffbb70,.635);
      for(const d of [-w*.46,0,w*.46]) course('dark',x+d,1.61,.093,2.51,.106,.114);
      for(const y of [.56,2.28])course('dark',x,y,w,.091,.12,.103);
      const col=center+s*(frontage/2-.31);
      course(cornice,col,2.08,.5,3.47,.355);
      course('dark',col,2.35,.21,.624,.168,.19);
      course('amber',col,2.35,.144,.48,.117,.253);
      for(const y of [2.19,2.51])course('dark',col,y,.16,.028,.025,.309);
      course('dark',center+.71*s,1.58,.132,2.51,.233);
      course('silver',center+.525*s,1.36,.041,.498,.05,.172);
      course('dark',center+s*.346,1.06,.66,.074,.078,.114);
      // Rainwater downpipes frame each shop and break up the party walls.
      const pipe=center+s*(frontage/2-.109);
      course('steel',pipe,height/2,.08,height-.72,.091,.195);
      for(let y=.75;y<height-.42;y+=3)course('dark',pipe,y,.122,.067,.132,.183);
    }
    course('dark',center,1.58,1.48,2.49,.165);
    pane(center,1.58,1.29,2.34,id===2?2:1);
    course('dark',center,1.59,.072,2.44,.079,.114);
    course(awning,center,3.34,frontage-.86,.789,.214,.068);
    part(awning,center,2.883,z+side*.66,frontage-.86,.089,1.27,.28*side);
    if(id===1||id===4)for(let x=lo+.66;x<hi-.5;x+=.531){
      part('#dabb89',x,2.89,z+side*.67,.111,.095,1.268,.28*side);
      course('#dabb89',x,2.628,.111,.19,.102,1.255);
    }
    course(awning,center,2.628,frontage-.86,.193,.082,1.255);
    course('#dcc998',center,2.548,frontage-.86,.035,.094,1.265);
    for(const dx of [-.31,.31])course('amber',center+frontage*dx,2.822,frontage*.284,.052,.091,.564);
    for(const s of [-1,1]){
      for(const y of [3.189,3.486])course('#d3b47d',center+s*frontage*.338,y,frontage*.173,.023,.042,.196);
    }
    if(id>0){
      const x=id===4?lo+.205:hi-.205;
      for(const y of [4.33,4.81])course('dark',x,y,.103,.078,.32,.16);
      course('dark',x,4.56,.161,.577,1.63,1.11);
      for(const s of [-1,1])plate([0,6,3,4,5][id],x+s*.085,4.56,z+side*1.11,1.56,.5,s*Math.PI/2);
    }
    sign(name,center,3.4,z+side*.19,Math.min(5.9,name.length*.403),.549,yaw,awning,'#ffe5b0');
    part('dark',center-side*1.91,height+.52,z-side*3,3.8,1.08,2.5);
    part('steel',center-side*1.91,height+1.13,z-side*3,4,.15,2.68);
  }
  // Wrap the old brick reveals above the stairs with transoms. These two
  // walls face one another across the pavilion, rather than down the street.
  for(const side of [-1,1]){
    const x=47.5+side*2.7;
    for(let j=0;j<(side<0?3:4);j++){
      const y=5.77+j*3;
      for(const z of [21.63,24.5]){
        part('dark',x,y,z,.176,2.145,1.744);
        part('#9a8e7b',x-side*.09,y-1.1,z,.28,.126,1.968);
        part('dark',x-side*.127,y,z,.062,2.085,.079);
        const u=((side>0?j+1:j)%3)*.25;
        const point=(a,b)=>[x-side*.105,y+b,z+side*a];
        draw.face(chart,[point(-.763,-.975),point(.763,-.975),point(.763,.975),point(-.763,.975)],
          [-side,0,0],1,[[u+.002,.502],[u+.248,.502],[u+.248,.998],[u+.002,.998]]);
      }
    }
  }
  draw.build(root);
  return chart;
}

// Scuffed thermoplastic carries grain and rubber transfer where traffic
// crosses the stripes. Both crossings share one deterministic paint sheet.
function roadPaint(T,world){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=1024;
  const c=canvas.getContext('2d');
  let seed=41;
  const roll=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  c.fillStyle='#c9c5ba';c.fillRect(0,0,1024,1024);
  for(let i=0;i<69000;i++){
    c.fillStyle=i%2?'#1d23235f':'#fff7d845';
    c.fillRect(roll()*1024,roll()*1024,1+roll()*4,1+roll()*3);
  }
  for(let i=0;i<9;i++){
    const y=i*113;
    for(let j=0;j<300;j++){
      const x=roll()*1024;
      c.clearRect(x,y+(j%2?1:104)+roll()*7,4+roll()*16,roll()*9);
    }
    for(const x of [152,751])for(let j=0;j<400;j++){
      c.fillStyle='#27303e24';
      c.fillRect(x+roll()*123,y+roll()*112,2+roll()*8,10+roll()*25);
    }
  }
  for(let i=0;i<6800;i++)c.clearRect(roll()*1024,roll()*1024,roll()*11,roll()*6);
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  const paint=new T.MeshStandardMaterial({name:'line42-road-paint',map,roughness:.61,alphaTest:.5});
  for(const x of [47.5,56.84])for(let i=0;i<9;i++){
    const z=7.14+i*.861,v=1-113*(x<50?i:8-i)/1024;
    world.face(paint,[[x-1.705,.006,z-.184],[x+1.705,.006,z-.184],[x+1.705,.006,z+.184],[x-1.705,.006,z+.184]],
      [0,1,0],1,[[0,v],[1,v],[1,v-.109],[0,v-.109]]);
  }
}

function district({part,world,kit},chart) {
  // Beyond the cordon the same pane sheet is sampled on simple quads.
  // Turn the windows toward the crossing on both sides of the street.
  function windowAt(x,y,z,dx,dz,w,h,cell){
    const u=(cell%4)*.25,v=cell<4?1:.5;
    const corner=(s,t)=>[x+s*dz*w/2,y+t*h/2,z-s*dx*w/2];
    world.face(chart,[corner(-1,-1),corner(1,-1),corner(1,1),corner(-1,1)],
      [dx,0,dz],1,[[u+.002,v-.498],[u+.248,v-.498],[u+.248,v-.002],[u+.002,v-.002]]);
  }
  for(const side of [-1,1]) {
    // A set-back clock tower and its lit crown terminate the avenue.
    const end=48+side*76,axis=12+side*1.66;
    for(const [y,h,w] of [[0,29,8.5],[29,3.5,6.8],[32.5,2,4.85],[34.5,1.2,3.5]]){
      part('#5e726f',end,y+h/2,axis,w,h,w);
      part('dark',end,y+h,axis,w+.28,.24,w+.28);
      for(const s of [-1,1])part('amber',end-side*(w/2+.034),y+h/2,axis+s*(w/2-.36),.12,h-.35,.11);
    }
    const dial=depth=>[end-side*(4.25+depth),24.8,axis];
    world.beam(kit.dark,dial(0),dial(.25),2.85,2.85,32);
    world.beam(kit.amber,dial(.25),dial(.32),2.54,2.54,32);
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6;
      part('black',dial(.37)[0],24.8+2.14*Math.cos(a),axis+2.14*Math.sin(a),.12,.47,.144,a);
    }
    const hour=globalThis.CZDesertDaylight?.hour??19;
    for(const [a,length] of [[0,1.85],[side*hour*Math.PI/6,1.31]]){
      const [x,y,z]=dial(.469);
      world.beam(kit.black,[x,y,z],[x,y+Math.cos(a)*length,z+Math.sin(a)*length],.093);
    }
    part('dark',end,38.3,axis,.145,5.2,.145);
    part('amber',end,40.99,axis,.26,.25,.26);
    for(let i=0;i<4;i++){
      const x=48+side*(23.5+11*i);
      for(const dir of [-1,1]){
        const front=12-14*dir,wall=front+6*dir;
        const h=12+(i*7+side*3+dir+9)%9;
        world.box(i%2===0?kit.brick:kit.concrete,x-5.5,0,front-6,x+5.5,h,front+6);
        part('trim',x,.175,front,11.06,.35,12.11);
        part('dark',x,h-.1,front,11,.32,12.49);
        part('steel',x+side*3,h+.88,front,1.36,1.76,1.42);
        for(let y=2;y<h-1;y+=3){
          part('dark',x,y,wall,9.9,1.88,.146);
          part('#827b6b',x,y-1,wall,10.1,.15,.55);
          for(let j=-2;j<=2;j++){
            const lit=Math.sin(i*5.6+y*3.4+j*dir*9.8+side)>.48;
            const cell=y===2?4+(i+j+2)%4:lit?2:(i+j+2)%2;
            windowAt(x+j*1.94,y,wall+dir*.084,0,dir,1.77,1.66,cell);
          }
        }
        part(i%2?'#4c584c':'#5b3131',x,3.39,wall+dir*.53,10,.27,1.22);
        for(const s of [-1,1])part('amber',x+s*3,3.22,wall+dir*1.063,2,.068,.074);
      }
    }
    // Office bands face the end of the street. Uneven occupation keeps
    // illuminated rooms from falling into a repeating checkerboard.
    for(let i=-2;i<=2;i++){
      const x=48+side*(68+5*Math.abs(i)),z=12+i*13;
      const h=[36,24,17,33,28][i+2],face=x-side*7.03;
      part(i%2===0?'#485966':'#62595a',x,h/2,z,14,h,13);
      part('dark',x,h+.657,z,9,1.314,9);
      for(let y=2.3;y<h-1;y+=3) {
        part('dark',face,y,z,.12,1.58,12.42);
        for(let j=-3;j<=3;j++){
          const lit=Math.sin(y+j*2.59+i*3+side)>.37;
          windowAt(face-side*.086,y,z+j*1.756,-side,0,1.61,1.39,lit?2:0);
        }
      }
    }
    for(let i=0;i<7;i++) {
      const height=21+((i*13+side*3+7)%23);
      const x=3+i*15,z=12+side*(31+(i%3)*5);
      part('#475463',x,height/2,z,14,height,15);
      part('dark',x,height+1.11,z,7,2.22,8);
      for(let y=14;y<height;y+=3){
        part(i%2===0?'#37434f':'#667281',x,y,z-side*7.55,13,1.52,.12);
        for(let j=-3;j<=3;j++)
          windowAt(x+j*1.81,y,z-side*7.643,0,-side,1.6,1.4,Math.sin(i*3+y+side*j*8)>.48?2:0);
      }
    }
  }
}

function avenue({G,part,world,kit}) {
  // The road continues beyond both police barriers. Offset slabs leave the
  // stair opening and the below-grade ticket hall entirely clear.
  for(const x of [6,90])world.box(kit.asphalt,x-24,-.16,4,x+24,0,20);
  for(const [z,depth] of [[5.36,2.72],[17.3,5.4]]) {
    const curb=z<10?6.64:14.68;
    world.box(kit.concrete,-18,-.001,z-depth/2,114,.011,z+depth/2);
    part('#b7b8ae',48,.017,curb,132,.02,.171);
    for(let x=30;x<=66;x+=1.5) part('#52585c',x,.012,z,.014,.003,depth);
    for(let i=1;i<Math.round(depth/1.36);i++)
      part('#52585c',48,.0124,z-depth/2+i*1.35,54,.003, .015);
    for (const x of [32,40,54,62]) {
      const t=curb+(z>10?-.278:.278);
      part('dark',x,.003,t,.76,.006,.284);
      for(let j=-4;j<=4;j++)part('steel',x+j*.069,.007,t,.027,.009,.238);
      // Wind catches fallen leaves on the asphalt lip of the drain.
      for(let i=0;i<11;i++){
        const a=i*7.184+x*z,dir=i%2===0?1:-1,r=.047+.019*Math.sin(a*3.31);
        const u=x+dir*(.49+i*.135+.063*Math.sin(a)),v=t+.105*Math.cos(a);
        if(u<=30.23||(u>54.5&&u<59.15))continue;
        const point=(t,scale,lift)=>[u+r*scale*Math.cos(t),.002+lift,v+r*scale*Math.sin(t)];
        const color=i%3===0?kit.red:kit.yellow;
        for(let j=0;j<10;j++){
          const b=a+j*Math.PI/5;
          world.face(color,[[u,.014,v],point(b,j%2?.54:1,0),point(b+Math.PI/5,j%2?1:.54,0)],
            [0,1,0],.36+.12*Math.cos(b)+.08*dir);
        }
      }
    }
  }
  for (const z of [10.52,10.73]) {
    for (const [x,w] of [[15.5,59],[52.3,4.4],[88,58]])
      part('#e3b242',x,.003,z,w,.006,.085);
  }
  roadPaint(G.THREE,world);
  for(const x of [47.5,56.84]) {
    for(const s of [-1,1])part('#dbdbd3',x+s*2.14,.004,10.663,.217,.007,7.42);
  }
  for (const x of [30,66]) {
    const inward=x===30?1:-1;
    part('concrete',x,.422,12,.246,.844,16);
    part('trim',x,.175,12,.309,.35,16);
    part('dark',x,.846,12,.31,.119,16);
    for (let i=0;i<8;i++) {
      const z=5+2*i;
      part('yellow',x+inward*.125,.565,z,.026,.263,1.92);
      for(let j=-2;j<=2;j++)part('black',x+inward*.144,.565,z+j*.368,.027,.301,.128,.473);
      part('steel',x,1.62,z-1,.11,1.42,.098);
      for(let j=0;j<6;j++)part('dark',x,1.577,z-.843+j*.326,.048,1.387,.041);
    }
    for (const y of [.981,2.257])part('dark',x,y,12,.109,.092,16);
  }
  world.box(kit.concrete,43.695,0,27.1,51.305,12.4,35.1);
  part('trim',47.5,.175,27.07,7.68,.35,.19);
  for (let j=0;j<12;j++)part('dark',47.5,7+j*.205,27.032,4.96,.129,.211);
}

export function streetArt(api) {
  const {G,root,part,sign,fixture}=api;
  const chart=shops(G.THREE,root,part,sign,fixture);
  district(api,chart);
  avenue(api);
  pavilion(part,sign);
  streetMetal(G.THREE,root,part);
  for(const [x,z] of lamps)fixture(x,4.86,z+(z>10?-1.27:1.27),0xffbc77,1.25);
  for(const [x,z] of vans){
    fixture(x+3.55,1.06,z,0xffcf92,.83);
    fixture(x-3.26,.201,z,0xf44832,.076);
  }
  for(const z of [16.5,19.5])fixture(47.5,3.34,z,0xc5e5ff,.92);
}
