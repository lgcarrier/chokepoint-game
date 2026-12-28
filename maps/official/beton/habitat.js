import { horizon } from './horizon.js';

// A cluster is one vertical stack of precast units. Each row gives the
// corners of a single floor on the lot. Offsets expose the lower roofs as
// gardens. The three openings at the middle of the north stack are lifts.
const stacks=[
  // North garden and the west return.
  [[2,4,15,14],[2,4,15,14],[1,3,12,12],[4,5,15,15],[5,3,15,10]],
  [[16,2,25,15],[16,2,25,15],[16,1,25,13],[16,4,28,15],[16,2,26,10.8],[12,3,24,14]],
  [[26,1,36,14],[26,1,36,14],[26,4,36,15],[29,4,36,10],[27,3,36,14.8]],
  // Elevator plaza.
  [[37,-5,46,6.85],[37,-5,46,6.85],[37,-5,59,6.85,'lift'],[37,-5,45,6.85],[37,-5,46,2.7],[37,-4,49,6.85],[40,-4,49,4.65]],
  [[46.1,-5,59,6.85],[46.1,-5,59,6.85],null,[45.2,-5,56,3.5],[46.1,-3,59,6.85],[49.1,-4,59,2.7],[49.1,-4,57,6.85]],
  [[59.2,-3,69,6.85],[59.2,-3,69,6.85],[59.2,-3,69,4],[56.2,-4,65,4],[59.2,-4,67,5]],
  // East skyline behind the duplex.
  [[70,2,81,15],[70,2,81,15],[69,4,78,15],[67,6,80,15],[68,6,77,14],[69,4,79,12]],
  [[82,5,91,15],[82,5,91,15],[79,7,92,15],[81,5,90,15],[78,6,90,15]],
  // Both outer banks step down to the road. Leave gaps to the river.
  [[.2,17,8.8,29],[.2,17,8.8,29],[1,16,8.8,26],[.4,17,8.8,29],[.4,18,7,28],[.3,16,8.8,26]],
  [[.5,31,8.8,41],[.5,31,8.8,41],[.2,28,8.8,39],[.3,30,8.8,40],[.3,29,7,37]],
  [[.3,42,8.8,51],[.3,42,8.8,51],[.5,41,7,52],[.5,41,8.8,49]],
  [[2,54,12.8,65],[2,54,12.8,65],[.6,55,10,67],[1,53,12.8,62],[3,51,12.8,60]],
  [[1,66,12.8,78],[1,66,12.8,78],[1,68,12.8,77],[.5,65,9,76]],
  [[2,79,12.8,89.8],[2,79,12.8,89.8],[3.5,79,12.8,86]],
  [[91.2,17,101,30],[91.2,17,101,30],[91.2,17,101,27],[93,17,101,30],[91.2,18,101,28]],
  [[91.2,31,100,43],[91.2,31,100,43],[92,29,100,40],[91.2,31,100,42]],
  [[91.2,47,101,58],[91.2,47,101,58],[91.2,46,101,55],[93,44,101,56],[91.2,44,101,55]],
  [[91.2,59,101,70],[91.2,59,101,70],[93,57,100,69],[91.2,58,101,66]],
  [[91.2,71,101,81],[91.2,71,101,81],[91.2,70,101,78]],
  [[80,79.2,90,89.8],[80,79.2,90,89.8],[81,80,90,88]],
  [[70.2,79.2,79.8,89.8],[70.2,79.2,79.8,87]],
  // Courtyard buttresses at the flanks of the stair openings.
  [[30.2,46.2,34.8,52.8],[30.2,46.2,34.8,52.8],[30.2,46.2,34.8,52.8]],
  [[30.25,59.2,36.8,67],[30.25,59.2,36.8,67],[30.25,59.2,36.8,66]],
  [[30.25,67.2,36.8,76.8],[30.25,67.2,36.8,76.8],[30.25,67.2,35.8,73.8]],
  [[65.2,45.2,71.8,57],[65.2,45.2,71.8,57],[65.2,45.2,71.8,54]],
  [[65.2,57.2,71.8,68.8],[65.2,57.2,71.8,68.8],[65.2,56,71.8,65]],
  [[82.2,45.2,89.8,48.8],[82.2,45.2,89.8,48.8],[83,45.2,89.8,48.8]]
];

// A single atlas keeps the furnished rooms behind the recessed glazing
// opaque. The same illustrations carry the light in occupied apartments.
function glazing(T,day) {
  const atlas=document.createElement('canvas');atlas.width=atlas.height=2048;
  const c=atlas.getContext('2d');
  function rect(x,y,w,h,tint){c.fillStyle=tint;c.fillRect(x,y,w,h);}
  function oval(x,y,w,h,tint,angle=0){
    c.fillStyle=tint;c.beginPath();c.ellipse(x,y,w,h,angle,0,2*Math.PI);c.fill();
  }
  const inks=['#b76132','#ba8738','#406962','#d6be8f','#26383c'];
  function room(i){
    const lit=i%4===1||i%4===2;
    const back=c.createLinearGradient(0,70,0,504);
    back.addColorStop(0,lit?'#a48163':'#727b7d');
    back.addColorStop(1,lit?'#54382d':'#1a292b');
    rect(0,0,512,512,back);
    // Cornice, a walnut credenza, prints and the back of a low sofa.
    rect(0,0,512,78,'#2c2724');rect(0,78,512,7,'#614934');
    rect(0,332,512,113,'#422c20');rect(0,326,512,8,'#8b5833');
    for(let x=20;x<510;x+=113)rect(x,336,5,108,'#241a14');
    const mirror=i>7;
    c.save();
    if(mirror){c.translate(512,0);c.scale(-1,1);}
    if(i%3){
      rect(46,115,179,148,'#332520');
      rect(53,122,165,134,'#c4b59a');
      rect(66,133,139,111,inks[i%5]);oval(136,189,61,49,inks[(i+2)%5]);
      for(let x=256;x<468;x+=26)rect(x,256+x%23,20,70-x%23,inks[(x+i)%5]);
    }else{
      rect(13,91,208,235,'#31241e');
      for(let j=0;j<3;j++){
        const y=163+j*76;
        rect(13,y,213,8,'#81604b');
        for(let x=25;x<193-j*16;x+=18)rect(x,y-49-(x%21),15,49+x%21,inks[(i+x+j)%5]);
      }
    }
    if(lit){
      const lamp=i%4===1;
      const x=lamp?331:255,y=lamp?242:154;
      const light=c.createRadialGradient(x,y,10,x,y,216);
      light.addColorStop(0,'#ffcd79');light.addColorStop(1,'rgba(247,163,82,0)');
      rect(0,0,512,440,light);
      if(lamp){
        rect(x-6,y,12,83,'#4f3929');oval(x,321,39,6,'#4f3929');
        rect(x-62,y-50,124,60,'#ffd989');oval(x,y+10,62,8,'#fff2bd');
      }else{
        rect(x-3,0,6,y,'#291e18');oval(x,y,52,35,'#ffe3a8');
        rect(x-13,y-40,26,10,'#43302a');
      }
    }
    if(i%2===0){
      for(let j=0;j<13;j++){
        const a=Math.sin(j*2.41),x=332+97*a,y=328-j*15;
        c.strokeStyle='#2b362b';c.lineWidth=4;
        c.beginPath();c.moveTo(332,399);c.lineTo(x,y);c.stroke();
        oval(x,y,33,12,j%3?'#233c33':'#4d6246',a*.8);
      }
      rect(285,377,95,79,'#8c4f32');
    }
    rect(-10,396,266,116,'#392f29');
    rect(16,406,173,106,i%2?'#4b5445':'#84472a');
    c.restore();
    // Reflection across the room, softened by the angle of the glass.
    const sky=c.createLinearGradient(0,0,0,512);
    sky.addColorStop(0,'rgba(55,86,107,.79)');
    sky.addColorStop(.45,'rgba(114,162,184,'+(lit?.26:.56)+')');
    sky.addColorStop(1,'rgba(14,28,39,.69)');
    rect(0,0,512,512,sky);
    for(let j=0;j<7;j++){
      const y=248+38*Math.sin(j*2.33+i);
      rect(j*78,y,78,396-y,'rgba(21,40,46,.19)');
    }
  }
  for(let i=0;i<16;i++){
    c.save();c.translate(i%4*512,Math.floor(i/4)*512);
    c.beginPath();c.rect(0,0,512,512);c.clip();
    room(i);
    if(i%4===0){
      for(let j=0;j<19+i;j++){
        rect(0,j*11,512,10,'#b5b3a3');rect(0,j*11+6,512,4,'#807f72');
      }
      rect(39,0,3,209+i*11,'#6c6555');
    }else{
      // Drawn sheers in warm linen and cool grey. A heavier outer fold
      // darkens the curtain returns behind the masonry reveals.
      for(const side of [-1,1]){
        const w=[0,46,98,222][i%4]+37*Math.cos(3*i+side);
        for(let j=0;j<51;j++){
          const p=side<0?j*w/51:512-(j+1)*w/51;
          const v=(.93-.22*Math.sin(.95*j)-.07*Math.cos(j*1.83))*(.58+.42*Math.min(1,j/8));
          const rgb=(i%3?[167,156,136]:[144,149,150]).map(n=>Math.round(v*n));
          rect(p,0,w/51+1,512,'rgba('+rgb.join(',')+',.88)');
        }
      }
    }
    const shade=c.createLinearGradient(0,0,0,512);
    shade.addColorStop(0,'rgba(16,18,20,.66)');shade.addColorStop(.31,'rgba(48,61,69,.08)');
    shade.addColorStop(1,'rgba(19,27,28,.32)');
    rect(0,0,512,512,shade);
    for(const [d,t] of [[0,'#292725'],[9,'#9a8672'],[13,'#413834']]){
      c.strokeStyle=t;c.lineWidth=9;c.strokeRect(d,d,512-2*d,512-2*d);
    }
    c.restore();
  }
  const map=new T.CanvasTexture(atlas);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;map.name='beton-curtains';
  const pane=new T.MeshStandardMaterial({name:'beton-flat-glass',map,metalness:.16,roughness:.24,vertexColors:true});
  const lit=pane.clone();lit.name='beton-lit-glass';lit.emissiveMap=map;
  lit.emissive.setHex(0xffcd96);lit.emissiveIntensity=.43+1.73*(1-day);
  return {pane,lit};
}

// The small hoods and timber screens project under an existing overhang.
// Even at the garden end of the stack these stay outside the route.
function terrace(mesh,k,x,z,X,Z,y,style,bush){
  const {box,beam,face}=mesh;
  const cx=(x+X)*.5,cz=(z+Z)*.5;
  const a=cx+.14*(X-x)*Math.cos(style),b=cz+.14*(Z-z)*Math.sin(style);
  const width=X-x,depth=Z-z;
  function skylight(u,v,r){
    box(k.trim,u-r-.07,y,v-r-.07,u+r+.07,y+.34,v+r+.07);
    const points=[[u-r,y+.34,v-r],[u+r,y+.34,v-r],[u+r,y+.34,v+r],[u-r,y+.34,v+r]];
    const tip=[u,y+.34+r*.47,v];
    points.forEach((p,i)=>{
      const q=points[(i+1)%4];
      face(k.glass,[p,q,tip],[0,1,0]);
      beam(k.silver,p,q,.028);
      beam(k.iron,p,tip,.028);
    });
  }
  if(style===0||width<5.2||depth<5.2){
    const r=.17*Math.min(width,depth);
    skylight(cx,cz,r);
    if(width>6)skylight(x+1.24,cz,Math.min(.68,r*.64));
  }else if(style===1){
    // Roof access with recessed grille, side louvres and cantilever cap.
    box(k.concrete,a-1.79,y,b-1.39,a+1.79,y+2.41,b+1.39);
    box(k.trim,a-1.8,y,b-1.4,a+1.8,y+.35,b+1.4);
    box(k.pale,a-2,y+2.41,b-1.56,a+2,y+2.56,b+1.72,{top:k.gravel});
    box(k.iron,a-1.31,y+.19,b+1.39,a-.33,y+2.26,b+1.44);
    box(k.glass,a-1.19,y+1.46,b+1.44,a-.43,y+2.1,b+1.48);
    for(let j=0;j<11;j++)box(k.wood,a+.04+j*.128,y+.51,b+1.39,a+.1+j*.128,y+2.19,b+1.52);
  }else if(style===2||style===3){
    // Private cedar decks with an open pergola, seat and freestanding pots.
    for(let j=0;j<26;j++)box(k.wood,cx-2.32,y,cz-1.8+j*.14,cx+2.32,y+.064,cz-1.667+j*.14,{shade:.6+.16*Math.sin(j)});
    for(const dx of [-2.1,2.1]){
      for(const dz of [-1.3,1.3])
        box(k.iron,cx+dx-.044,y,cz+dz-.044,cx+dx+.044,y+2.36,cz+dz+.044);
      box(k.iron,cx+dx-.05,y+2.25,cz-1.47,cx+dx+.05,y+2.36,cz+1.47);
    }
    for(let j=0;j<16;j++)box(k.wood,cx-2.31,y+2.36,cz-1.53+j*.194,cx+2.31,y+2.44,cz-1.415+j*.194);
    for(let j=0;j<8;j++)box(k.wood,cx-1.32,y+.14+j*.28,cz-1.34,cx+2.11,y+.25+j*.28,cz-1.27);
    box(k.pale,cx-.65,y+.07,cz-1.2,cx+1.82,y+.51,cz-.52,{top:k.wood});
    box(k.trim,cx-1.99,y+.065,cz-.36,cx-1.15,y+.68,cz+.48);
    bush(cx-1.57,y+.64,cz+.06,.61,1.38);
  }else if(style===4){
    const w=width*.31,d=depth*.23;
    box(k.trim,cx-w,y,cz-d,cx+w,y+.35,cz+d);
    box(k.pale,cx-w,y+.35,cz-d,cx+w,y+.49,cz+d,{top:k.gravel});
    for(let i=0;i<14;i++){
      const dx=Math.cos(i*2.44)*w*.71,dz=Math.sin(i*2.44)*d*.69;
      bush(cx+dx,y+.43,cz+dz,.81,.94+.55*Math.sin(i*1.26));
    }
  }else{
    for(const u of style===5?[a]:[a-1,a+1]){
      box(k.iron,u-.86,y,b-.52,u+.86,y+.14,b+.52);
      box(k.silver,u-.76,y+.14,b-.46,u+.76,y+.55,b+.46);
      for(let j=0;j<6;j++)box(k.dark,u-.69,y+.19+.059*j,b+.46,u+.69,y+.215+.059*j,b+.48);
      box(k.pale,u-.82,y+.53,b-.51,u+.82,y+.62,b+.51);
    }
    for(const j of [1.26,1.76])mesh.lathe(k.iron,cx+j,y,b+1.13,[[0,.13],[.37,.13],[.41,.21],[.51,.21]],8);
  }
}

// The two terraces behind A and the gallery above the lifts have the
// depth for furnished outdoor rooms. Coordinates are on their host roofs.
function gardenFlats(mesh,k,{tree,bush,vines},winter){
  const {box,beam,lathe,face}=mesh;
  function parasol(x,y,z,m){
    box(k.wood,x-.026,y+.762,z-.026,x+.026,y+2.75,z+.026);
    const tip=[x,y+2.69,z];
    const edge=i=>[x+1.23*Math.cos(i*Math.PI/5),y+2.12,z+1.23*Math.sin(i*Math.PI/5)];
    for(let j=0;j<10;j++){
      const a=edge(j),b=edge(j+1);
      const mid=a.map((v,i)=>(v+b[i])*.5-(i===1?.065:0));
      for(const [p,q] of [[a,mid],[mid,b]]){
        face(m,[tip,p,q],[0,1,0],j%2?.8:1);
        face(m,[tip,p,q],[0,-1,0],.76);
      }
      beam(k.pale,[x,y+2.54,z],a,.015);
    }
    lathe(k.white,x,y,z,[[2.68,.072],[2.79,.072]],8);
  }
  function deck(x,y,z,m,shade){
    box(k.wood,x-1.85,y,z-1.28,x+1.85,y+.043,z+1.28);
    y+=.043;
    if(shade&&!winter)parasol(x,y,z,m);
    lathe(k.iron,x,y,z,[[0,.29],[.064,.29],[.09,.071],[.708,.071]],10);
    lathe(k.white,x,y,z,[[.708,.59],[.764,.59]],16);
    for(const sign of [-1,1]){
      const a=x+sign*.98;
      for(const s of [-1,1]){
        const b=z+.257*s;
        beam(k.iron,[a-sign*.31,y,b],[a-sign*.2,y+.44,b],.025);
        beam(k.iron,[a+sign*.32,y,b],[a+sign*.24,y+.44,b],.025);
        beam(k.iron,[a+sign*.24,y+.44,b],[a+sign*.36,y+1.024,b],.024);
      }
      box(m,a-.29,y+.411,z-.284,a+.29,y+.504,z+.284);
      for(const h of [.774,.927]){
        const u=a+sign*(.24+(h-.43)*.207);
        box(m,u-.041,y+h,z-.296,u+.041,y+h+.134,z+.296);
      }
    }
  }
  deck(19.48,15,12.31,k.yellow,false);
  deck(32.37,11.25,12.61,k.red,true);
  deck(51.23,11.25,5.14,k.teal,false);
  // Raised cedar planter facing the three elevators.
  box(k.concrete,45.17,11.25,6.66,56.1,11.96,6.85);
  box(k.pale,45.16,11.96,6.639,56.11,12.03,6.872);
  for(const [a,b] of [[46.58,49.14],[53.74,55.63]]){
    box(k.wood,a,11.25,6.02,b,12.22,6.65);
    box(k.iron,a-.04,12.21,5.98,b+.04,12.27,6.67);
    for(let u=a+.21;u<b-.1;u+=.41)bush(u,12.24,6.34,.441,.57+.26*Math.sin(u*4));
    vines((a+b)/2,12.19,6.89,(b-a)*.55,0,1.71);
  }
  for(const [x,y,z,h] of [
    [13.52,15,13.05,2.66],[25.39,15,12.62,3.08],[29.57,11.25,13.31,2.52],
    [35.05,11.25,11.87,2.04],[46.12,11.25,5.54,2.58],[54.4,11.25,5.21,2.41],
    [38.95,15,5.44,2.52],[6.99,15,13.63,2.46]
  ]){
    lathe(k.wood,x,y,z,[[0,.331],[.774,.46]],10);
    lathe(k.pale,x,y,z,[[.738,.472],[.81,.472]],10);
    tree(x,y+.791,z,h);bush(x,y+.785,z,.48,.412);
  }
  // Cedar soffits fit within the projected parts of the overhead units.
  // Recessed strips are decorative emitters and do not add scene lights.
  for(const [x,z,X,Z,y] of [
    [12.12,11,23.88,13.88,18.75],[28.12,10.21,35.88,14.68,15],
    [46.24,4.13,58.86,6.73,15],[37.17,2.83,48.87,6.73,18.75],
    [49.23,2.83,56.87,6.73,22.5],[7.13,41.17,8.67,48.86,11.25],
    [10.14,54.17,12.67,61.86,11.25]
  ]){
    box(k.wood,x,y-.051,z,X,y,Z,{shade:.74});
    for(let u=x+.32;u<X-.13;u+=.317)
      face(k.iron,[[u,y-.053,z],[u+.022,y-.053,z],[u+.022,y-.053,Z],[u,y-.053,Z]],[0,-1,0]);
    const along=X-x>Z-z;
    const at=(a,b,h)=>along?[a,h,Z-b]:[X-b,h,a];
    for(let u=(along?x:z)+.51;u<(along?X:Z)-1.9;u+=3.08){
      box(k.iron,...at(u,.4,y-.12),...at(u+1.84,.22,y-.051));
      box(k.lamp,...at(u+.078,.367,y-.138),...at(u+1.762,.253,y-.12));
    }
  }
}

const height=3.75;
const sides=[[0,1],[1,0],[-1,0],[0,-1]];
export function habitat(G,root,layout,k,mesh,climate){
  let state=671967;
  const random=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
  const {face,box}=mesh,T=G.THREE;
  const {pane,lit}=glazing(T,climate.daylight);
  const {tree,bush,vines,update}=horizon(T,root,k,mesh,climate,random);
  const extraPlants=[];
  const plaque=document.createElement('canvas');plaque.width=1024;plaque.height=512;
  const pen=plaque.getContext('2d');
  pen.fillStyle='#224244';pen.fillRect(0,0,1024,512);
  pen.fillStyle='#f6e1b3';pen.textAlign='center';pen.textBaseline='middle';
  pen.font='bold 354px Arial';pen.fillText('67',256,212);
  pen.font='bold 48px Arial';pen.fillText('B É T O N',256,414);
  for(const [i,tint] of ['#e08c32','#b84b30','#40746d'].entries()){
    pen.fillStyle=tint;pen.fillRect(44+141*i,471,141,11);
  }
  pen.fillStyle='#f6e1b3';
  pen.font='bold 92px Arial';
  for(const [i,c] of ['I','II','III'].entries())pen.fillText(c,644,82+i*167);
  // Keep each apartment number in a padded cell on the sign texture.
  pen.fillStyle='#dfcba5';pen.fillRect(784,0,240,512);
  pen.fillStyle='#3c3730';pen.font='bold 28px Arial';
  for(let j=0;j<4;j++)for(let i=0;i<6;i++)
    pen.fillText((j+1)+'0'+(i+1),824+i%3*80,32+j*128+Math.floor(i/3)*64);
  const id=new T.CanvasTexture(plaque);id.colorSpace=T.SRGBColorSpace;id.anisotropy=8;
  const number=new T.MeshStandardMaterial({name:'beton-enamel',map:id,emissiveMap:id,
    emissive:0xffdaa8,emissiveIntensity:.48,roughness:.34});
  function elevation([x,z,X,Z,kind],y,nx,nz,above,tone){
    const w=nx?Z-z:X-x,front=kind==='lift'&&nz===1;
    const ox=(x+X+nx*(X-x)-nz*w)*.5,oz=(z+Z+nz*(Z-z)+nx*w)*.5;
    const p=(u,v,d=0)=>[ox+u*nz+d*nx,y+v,oz-u*nx+d*nz];
    const n=[nx,0,nz];
    function strip(mat,a,b,A,B,d=0,s=1,uv){
      face(mat,[p(a,b,d),p(A,b,d),p(A,B,d),p(a,B,d)],n,s,uv);
    }
    function solid(mat,a,b,A,B,d,D,shade=1){
      const u=p(a,b,d),v=p(A,B,D);
      box(mat,Math.min(u[0],v[0]),u[1],Math.min(u[2],v[2]),Math.max(u[0],v[0]),v[1],Math.max(u[2],v[2]),{shade});
    }
    const gaps=[];
    const balcony=y>=7.5&&y<22.5&&w>6&&(
      (nz===1&&z<10&&y===11.25)||(nx===1&&X<10&&y===15)||
      (nz===1&&Z>60&&y===7.5&&w>8));
    if(front)for(const a of [3.5,9.75,16])gaps.push([a,a+2.5,.06,2.87]);
    else if(balcony)gaps.push([.61,w-.69,.38,3.39]);
    else if(nz!==-1||z>40){
      if(w>8&&random()<.57)gaps.push([.64,w*.47,.47,3.09],[w-.19*w,w-.8,.73,3.09]);
      else if(random()<.71){
        const W=w*(.18+.42*random()),a=.59+(w-W-1.18)*random();
        gaps.push([a,a+W,random()>.34?.71:.43,3.09]);
      }
    }
    let start=0;
    for(const [a,A,b,B] of gaps){
      strip(k.concrete,start,0,a,height,0,tone);
      strip(k.concrete,a,0,A,b,0,tone);
      strip(k.concrete,a,B,A,height,0,tone);
      const back=front?-.51:balcony?-1.53:-.34,mid=(a+A)/2;
      for(const i of [a,A]){
        const s=i===a?1:-1;
        face(k.concrete,[p(i,b),p(i,B),p(i,B,back),p(i,b,back)],[nz*s,0,-nx*s],tone*.74);
      }
      for(const j of [b,B]){
        face(k.pale,[p(a,j),p(A,j),p(A,j,back),p(a,j,back)],[0,j===b?1:-1,0],j===b?.76:.47);
      }
      strip(k.dark,a,b,A,B,back,.67);
      if(front){
        for(const i of [mid-1,mid+.013]){
          solid(k.silver,i,b,i+.987,2.52,back,back+.04,.85);
          strip(k.trim,i,b,i+.987,b+.35,back+.046);
          strip(k.iron,i,b+.34,i+.987,b+.371,back+.048);
          strip(k.trim,i+.075,2.18,i+.912,2.35,back+.044);
          for(let j=0;j<3;j++)
            strip(k.dark,i+.112,2.2+j*.052,i+.875,2.222+j*.052,back+.048);
        }
        solid(k.iron,mid-1.07,2.53,mid+1.07,2.62,-.5,-.18);
        solid(k.lamp,mid-.36,2.66,mid+.36,2.75,-.51,-.39);
        solid(k.iron,mid-.65,2.97,mid+.65,3.41,0,.056);
        const t=.995-Math.round((a-3.5)/6.25)*167/512;
        strip(number,mid-.606,3,mid+.606,3.38,.059,1,[[.51,t-.31],[.75,t-.31],[.75,t],[.51,t]]);
        for(const sign of [-1,1]){
          const u=mid+sign*.435;
          face((sign>0)===(a===9.75)?k.lamp:k.teal,
            [p(u-.089,3.19-sign*.062,.066),p(u+.089,3.19-sign*.062,.066),p(u,3.19+sign*.062,.066)],n);
        }
        solid(k.iron,a-.065,2.845,A+.065,2.955,-.18,.14);
        solid(k.silver,a-.075,2.923,A+.075,2.972,-.16,.155);
        solid(k.lamp,a+.19,2.821,A-.19,2.845,.038,.102);
        solid(k.silver,a,.046,A,.062,back,.051);
        for(const d of [-.22,-.146,-.072])solid(k.dark,a,.061,A,.066,d,d+.031);
        for(const u of [a+.09,A-.16]){
          solid(k.iron,u,.06,u+.07,2.82,-.14,-.08);
          solid(k.lamp,u+.019,.54,u+.051,2.53,-.08,-.068);
        }
        solid(k.iron,A+.17,1.03,A+.33,1.48,0,.04);
        for(const v of [1.11,1.34])strip(k.lamp,A+.21,v,A+.28,v+.067,.045);
      }else{
        const bays=Math.ceil((A-a)/1.64),w=(A-a-.14)/bays,glass=random()<.29?lit:pane;
        // Give consecutive sliding leaves one shared room. A single lit
        // panel is enough for a lamp, with sheers and blinds alongside.
        const lamp=glass===lit?Math.floor((bays-1)*.5):-1;
        for(let j=0;j<bays;j++){
          const pos=a+.07+j*w,row=(Math.floor(random()*4)+Math.round(y/height))%4;
          const u=(j===lamp?1+row%2:(j+row)%2?0:3)*.25,v=.75-row*.25;
          strip(glass,pos,b+.07,pos+w,B-.07,back+.014,1,
            [[u+.001,v+.001],[u+.249,v+.001],[u+.249,v+.249],[u+.001,v+.249]]);
          if(j)solid(k.iron,pos-.032,b,pos+.032,B,back+.013,back+.099);
        }
        solid(k.iron,a,b-.033,A,b+.038,back,.04);
        strip(k.silver,a,b+.013,A,b+.035,.043);
        const facingCourt=nx?(nx>0?X<50:x>50):(nz>0?Z<48:z>48);
        if(y>=3.75&&facingCourt){
          // Recessed clerestory and sliding tracks. Stop them inside the
          // masonry jambs, including the very narrow bathroom windows.
          const rail=B-(balcony?.56:.49);
          solid(k.iron,a,rail-.036,A,rail+.036,back+.016,back+.104);
          strip(k.silver,a,rail-.028,A,rail-.007,back+.108);
          strip(k.iron,a,b+.06,A,b+.122,back+.022);
          strip(k.silver,a,b+.085,A,b+.113,back+.027);
          if(!balcony){
            solid(k.trim,a-.035,B-.021,A+.035,B+.037,-.138,.094,.83);
            strip(k.pale,a-.034,B+.006,A+.034,B+.034,.097);
          }
        }
        if(balcony){
          solid(k.concrete,a,.39,A,1.11,-.21,0,.81);
          solid(k.pale,a,1.11,A,1.17,-.23,.016);
          solid(k.iron,a,1.27,A,1.31,-.115,-.069);
          for(let u=a+.14;u<A;u+=1.7)solid(k.iron,u,1.17,u+.033,1.27,-.11,-.078);
          for(let u=A-.16;u>A-(A-a)*.32;u-=.162)solid(k.wood,u,1.17,u+.068,B,-.25,-.02,.75);
          for(let j=0;j<3;j++){
            const u=a+.5+j*.52;
            solid(k.trim,u-.24,.39,u+.24,1.18,-.72,-.25);
            const q=p(u,1.18,-.48);bush(...q,.47,.78+.41*Math.cos(j*2));
          }
          if(facingCourt){
            solid(k.wood,a+.19,1.04,a+1.99,1.39,-.38,.107,.95);
            solid(k.iron,a+.17,1.39,a+2.01,1.44,-.39,.115);
            vines(...p(a+1,1.44,.14),nz*.93,-nx*.93,.97+.13*Math.sin(x));
            for(let j=0;j<4;j++)extraPlants.push([...p(a+.43+j*.45,1.42,-.085),.31,.46+.14*Math.sin(j*4)]);
            const u=a+(A-a)*.55;
            solid(k.dark,u-.02,2.51,u+.02,B,-.85,-.81);
            mesh.lathe(k.lamp,...p(u,2.31,-.83),[[0,.075],[.055,.164],[.18,.164],[.24,.068]],10);
          }
        }
      }
      start=A;
    }
    strip(k.concrete,start,0,w,height,0,tone);
    if(front){
      let u=0;
      for(const [a,A] of gaps){strip(k.trim,u,0,a,.35,.016);u=A;}
      strip(k.trim,u,0,w,.35,.016);
      solid(k.iron,6.97,.76,8.97,2.76,0,.078);
      strip(number,7.01,.8,8.93,2.72,.081,1,[[.001,.001],[.499,.001],[.499,.999],[.001,.999]]);
      for(const u of [7.04,8.86])for(const v of [.83,2.65])strip(k.silver,u,v,u+.04,v+.04,.086);
      for(let v=0;v<17;v++){
        const a=13.15+.141*v;
        solid(k.wood,a,.35,a+.078,3.65,0,.131,.71+.11*Math.sin(v));
      }
      // The post boxes mount on the battens, inside the lift return.
      solid(k.iron,13.245,.798,15.395,2.014,.13,.179);
      for(let i=0;i<6;i++)for(let j=0;j<4;j++){
        const u=13.293+.345*i,v=.844+.28*j;
        const t=(791+i%3*80)/1024,s=1-(9+128*j+Math.floor(i/3)*64)/512;
        strip(k.silver,u,v,u+.325,v+.26,.18,.76+.085*Math.sin(i+j));
        strip(k.dark,u+.029,v+.161,u+.296,v+.207,.186);
        solid(k.trim,u+.019,v+.205,u+.306,v+.231,.18,.207);
        strip(number,u+.035,v+.048,u+.142,v+.105,.184,1,[[t,s-.09],[t+.065,s-.09],[t+.065,s],[t,s]]);
        strip(k.iron,u+.241,v+.044,u+.282,v+.089,.187);
      }
      solid(k.wood,13.19,2.014,15.45,2.082,.13,.208);
      solid(k.lamp,13.28,1.992,15.36,2.014,.186,.204);
      for(const a of [2.3,19.8]){
        solid(k.iron,a,.96,a+.166,2.92,0,.078);
        solid(k.lamp,a+.038,1.12,a+.128,2.77,.078,.109);
      }
    }else strip(k.trim,0,0,w,.35,.011,.78);
    strip(k.dark,0,height-.042,w,height,.006,.88);
    // A shell joint follows each concrete shutter panel. Stop at the
    // jambs so even the narrowest casement leaves the glass unobstructed.
    for(let a=w/3;a<w-.01;a+=w/3){
      const gap=gaps.find(([i,I])=>i<=a+.007&&I>=a-.007);
      if(gap)strip(k.trim,a-.009,gap[3],a+.009,height,.004,.83);
      else strip(k.trim,a-.009,.35,a+.009,height,.004,.83);
    }
    const [a,b,A,B]=above??[x,z,X,Z];
    const setback=above?(nx?nx>0?X-A:a-x:nz>0?Z-B:b-z):99;
    if(setback<.45)return;
    const lip=above?.77:.3;
    solid(k.concrete,0,height,w,height+lip,-.17,0,tone);
    solid(k.pale,0,height+lip,w,height+lip+.041,-.18,.014,.86);
    if(setback<1.8||w<5||random()>(above?.77:.39))return;
    const W=w*(.26+.33*random()),u=.32+random()*(w-W-.67);
    solid(k.pale,u,height,u+W,height+.73,-1.28,-.22,.81);
    strip(k.trim,u,height,u+W,height+.35,-.216);
    for(let j=u+.28;j<u+W;j+=.58){
      const [a,b,c]=p(j,height+.72,-.79);
      bush(a,b,c,.52,.62+random()*.48);
    }
    const [vx,vy,vz]=p(u+W*.51,height+lip,.079);
    vines(vx,vy,vz,nz*W*.48,-nx*W*.48,1+1.93*random());
    if(above&&setback>2.9){
      const a=u>w*.33?.5:w-1.93;
      for(let j=0;j<8;j++)solid(k.wood,a+j*.17,height+lip,a+j*.17+.072,height+2.1,-.23,-.047);
      solid(k.iron,a,height+2.1,a+1.27,height+2.15,-.22,-.051);
    }
  }
  function module(rect,floor,above){
    const [x,z,X,Z]=rect,y=height*floor,Y=y+height;
    const tone=.81+.19*random();
    if(!floor)box(k.concrete,x,-4.3,z,X,0,Z,{shade:.58});
    else face(k.concrete,[[x,y,z],[X,y,z],[X,y,Z],[x,y,Z]],[0,-1,0],tone*.62);
    // The same footprint keeps the weather off terraces underneath
    // cantilevered modules. The covered portions are culled by depth.
    const roof=[[x,Y,z],[X,Y,z],[X,Y,Z],[x,Y,Z]];
    face(k.gravel,roof,[0,1,0],.64);
    layout.rainFaces.push(roof);
    for(const [nx,nz] of sides)elevation(rect,y,nx,nz,above,tone);
    if(!above){
      const style=Math.abs(Math.floor(x*19+z*13))%7;
      terrace(mesh,k,x,z,X,Z,Y,style,bush);
    }
  }
  // The full-width elevator hall bridges the two narrower units below.
  // Both of their upper surfaces are covered by the same shell.
  const lift=stacks.flat().find(rect=>rect?.[4]==='lift');
  for(const stack of stacks)stack.forEach((rect,i)=>{
    if(rect)module(rect,i,stack[i+1]===null?lift:stack[i+1]);
  });
  // Projecting jambs recess these tenements into the wall below A.
  // The deepest point is the balcony rail 38 cm off the sealed podium.
  for(const [x,X,z,y] of [[10.73,14.87,46,3.96],[20.63,25.78,46,3.96],[27.43,29.17,46,3.96],
    [38.92,43.89,24,3.96],[52.2,56.8,24,3.96]]){
    const n=Math.ceil((X-x)/1.44),w=(X-x)/n;
    box(k.dark,x,y,z,X,y+2.98,z+.051);
    for(let j=0;j<n;j++){
      const a=x+w*j,b=a+w;
      const tile=(Math.floor(x)+j*3)%16,u=tile%4*.25,v=.75-Math.floor(tile/4)*.25;
      face(j===1?lit:pane,[[a,y+.12,z+.064],[b,y+.12,z+.064],[b,y+2.84,z+.064],[a,y+2.84,z+.064]],
        [0,0,1],1,[[u+.001,v+.001],[u+.249,v+.001],[u+.249,v+.249],[u+.001,v+.249]]);
      box(k.iron,a-.043,y+.07,z+.055,a+.043,y+2.91,z+.14);
    }
    for(const u of [x-.21,X])box(k.concrete,u,y,z,u+.21,y+2.98,z+.31);
    box(k.concrete,x-.21,y+2.93,z,X+.21,y+3.18,z+.31);
    box(k.concrete,x-.21,y-.18,z,X+.21,y+.05,z+.385,{top:k.pale});
    box(k.trim,x-.19,y+.05,z+.21,X+.19,y+.4,z+.37);
    box(k.iron,x-.19,y+.91,z+.29,X+.19,y+.96,z+.37);
    for(let u=x;u<X;u+=.265)box(k.iron,u,y+.39,z+.32,u+.031,y+.93,z+.35);
  }
  for(const [a,b,z] of [[10.8,15,46],[22,29.98,46],[38.87,44.4,24],[55.76,57.87,24]]){
    const h=8.68;
    for(let x=a+.32;x<b-.07;x+=.39)bush(x,h-.03,z+.035,.216,.14+.23*random());
    for(let x=a+.22;x<b-.3;){
      const r=Math.min((b-x)*.5,.39+random()*.76);
      vines(x+r,h-.05,z+.212,r,0,.77+random()*1.88,.245);
      x+=r*1.64;
    }
  }
  // Narrow private courts between staggered units lie at riverfront
  // grade. Keep the shaft beside the drive and all service cuts open.
  for(const [x,z,X,Z] of [
    [4,0,96,35],[4,35,14,96],[14,35,36,78],[64,35,96,59.6],[86.4,59.6,96,76],
    [64.3,59.6,72.9,70.55],[69,76,96,96],[36,58,37.65,78],[64.3,75.5,69,78]
  ])box(k.concrete,x,-4.31,z,X,-.07,Z,{top:k.paving,shade:.77});
  for(const [x,z,h] of [[7.3,14.9,8],[19,18.2,10.4],[23.6,17.4,8],[34,16.4,6.47],
    [60.2,10,11],[62,15,8.1],[65,13,9],[23.9,50,7.7],[27,49.6,7.2],[17.1,74,7.5],
    [27.2,72.2,8.5],[73.5,55.5,8],[87.9,57.2,8.4],[91.6,65.6,8.4],[88,73.1,7.7]]){
    tree(x,-.1,z,h);
    for(let i=0;i<7;i++)bush(x+Math.cos(i)*.92,-.1,z+Math.sin(i)*.92,.87,.83+random());
  }
  // Raised beds mask the service access between each southern wing
  // and the return of the river wall. Keep the colonnade itself open.
  for(const [x,z,X,Z] of [[.6,90.4,12.8,94.5],[80.5,90.4,101.8,94.5],[91.4,82,101.8,90]]){
    box(k.concrete,x,-4.3,z,X,.49,Z,{top:k.gravel});
    box(k.trim,x-.02,0,z-.02,X+.02,.35,Z+.02);
    for(let u=x+.83;u<X-.47;u+=1.39)bush(u,.46,Z-1,1.08,.9+random());
    for(let u=x+2.2;u<X-1.4;u+=5.11)tree(u,.44,z+1.7,6+random()*4);
  }
  // Additional planting must not change the seeded tree sizes elsewhere.
  for(const plant of extraPlants)bush(...plant);
  gardenFlats(mesh,k,{tree,bush,vines},climate.winter);
  return update;
}
