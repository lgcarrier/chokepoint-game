// Deck 01 and the machinery room share the same marine ventilation plant.
// All fittings below use the ship's existing structural datums and batches.
const sides=[-1,1];

function workshopSheet(T) {
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=1024;
  const c=canvas.getContext('2d'),charts={};
  const navy='#112934',teal='#086974',red='#c03b24',white='#fff6df',gold='#edb347';
  const rect=(color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
  function text(str,col,x,y,size,w){
    c.font='900 '+size+'px Arial, sans-serif';c.textAlign='center';
    c.fillStyle=col;c.fillText(str,x,y,w);
  }
  function circle(x,y,r,col){
    c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=col;c.fill();
  }
  function frame(id,x,y,w,h,col){
    c.setTransform(1,0,0,1,x,y);
    rect(col,0,0,w,h);
    const u=(x+3)/1024,U=(x+w-3)/1024,v=1-(y+h-3)/1024,V=1-(y+3)/1024;
    charts[id]=[[u,v],[U,v],[U,V],[u,V]];
  }
  for(let i=0;i<11;i++){
    const site=i===10;
    frame('post'+i,i%6*160,Math.floor(i/6)*160,160,160,white);
    rect(site?red:i<3?teal:navy,7,7,146,146);
    text(site?'B':String(i+1).padStart(2,'0'),white,80,106,112,128);
    rect(gold,18,116,124,3);
    text(site?'GARAGE':'TRAVERSE',white,80,142,20,124);
  }
  // The painted impeller lies behind the physical hub and cage. A single
  // mipmapped print keeps the wire spacing stable at distant viewing angles.
  frame('fan',0,320,512,512,'#596974');
  for(const [r,col] of [[248,navy],[242,'#91a7a8'],[228,'#344651'],[207,'#07131b']])circle(256,256,r,col);
  c.save();c.translate(256,256);
  for(let i=0;i<8;i++){
    c.rotate(Math.PI/4);
    circle(0,235,5,navy);
    c.beginPath();c.moveTo(-15,12);c.lineTo(-62,140);c.lineTo(-35,195);
    c.lineTo(36,196);c.lineTo(18,105);c.lineTo(13,12);c.closePath();
    c.fillStyle='#506771';c.fill();c.lineWidth=4;c.strokeStyle='#8e9b9e';c.stroke();
  }
  for(let r=66;r<210;r+=17){
    c.beginPath();c.arc(0,0,r,0,Math.PI*2);
    c.strokeStyle='#172934';c.lineWidth=6;c.stroke();
    c.strokeStyle='#738386';c.lineWidth=2;c.stroke();
  }
  c.restore();
  frame('access',512,320,512,512,'#374959');
  rect('#a4acaa',20,20,472,472);rect(navy,29,29,454,454);rect('#617280',40,40,432,432);
  for(let i=0;i<12;i++)for(let j=0;j<12;j++){
    c.save();c.translate(57+i*36,57+j*36);c.rotate((i+j)%2?.76:-.76);
    rect('#384757',-4,-11,8,22);rect('#a8b3b4',-4,-11,3,22);c.restore();
  }
  for(const s of sides)for(const t of sides){
    circle(256+s*192,256+t*192,14,navy);
    circle(256+s*192,256+t*192,9,'#c4c6c2');
  }
  rect(navy,98,195,316,122);text('ACCÈS',white,256,279,84,254);
  frame('air',0,832,512,192,navy);
  rect(teal,10,10,492,172);text('EXTRACTION',white,256,97,73,453);
  text('AIR   •   PONT  01',white,256,154,38,423);
  frame('brake',512,832,512,192,gold);
  rect(navy,10,10,492,172);text('FREIN À MAIN',white,256,87,66,446);
  text('MOTEUR ARRÊTÉ',gold,256,153,48,441);
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  const ink=new T.MeshStandardMaterial({name:'ferry-workshop',map,roughness:.58,
    emissiveMap:map,emissive:0x76817e,emissiveIntensity:.27});
  return (id,x,y,z,w,h,nx,nz,group)=>{
    const p=(u,v)=>[x+u*nz,y+v,z-u*nx];
    group.polygon(ink,[p(-w/2,0),p(w/2,0),p(w/2,h),p(-w/2,h)],[nx,0,nz],1,charts[id]);
  };
}

function columns({layout,k,draw,cub},mark){
  const posts=layout.walls.filter(w=>w.material==='stripe');
  for(const [i,{min:[l,,a],max:[r,,b]}] of posts.entries()){
    const x=(l+r)/2,z=(a+b)/2;
    // Only the two columns framing the truck bay carry the site letter.
    // Bay numbers increase from stern to bow on both approaches.
    for(const s of sides){
      const side=x===76||x===81?10:i;
      mark('post'+i,x+s*.435,1.795,z,.668,.668,s,0,draw);
      mark('post'+side,x,1.795,z+s*.435,.668,.668,0,s,draw);
      for(const t of sides)cub(k.metal,x+s*.42,1.563,z+t*.42,.06,1.707,.06);
    }
    cub(k.navy,x,2.748,z,.875,.152,.875);
    cub(i<3?k.yellow:k.white,x,2.79,z,.889,.049,.889);
    cub(k.steel,x,3.167,z,.94,.114,.94);
  }
}

// Service runs sit below the existing ceiling beams, beside the lights.
// Avoid both open stair wells and the 3.15 m cargo box between z=19.9–22.5.
function trunks({k,lids,pipe}){
  const duct=(m,x,h,z,X,H,Z)=>lids.box(m,[x,h,z],[X,H,Z]);
  for(const [a,b,z] of [[29,61.5,36.05],[62.125,95.7,13.17],[62.125,95.7,25.96],[67.3,95.7,31.27]]){
    duct(k.steel,a,3.154,z-.294,b,3.249,z+.294);
    duct(k.metal,a,3.137,z-.28,b,3.16,z+.28);
    for(const x of [a,b-.37])duct(k.steel,x,3.22,z-.294,x+.37,3.51,z+.294);
    for(let x=a+.17;x<b;x+=2.4){
      duct(k.dark,x-.029,3.115,z-.315,x+.029,3.261,z+.315);
      for(const s of sides)duct(k.metal,x-.02,3.124,z+s*.316-.012,x+.02,3.5,z+s*.316+.012);
      if(x+1.82>b)continue;
      const tile=[x+.44,3.132,z-.18],end=[x+1.76,3.132,z+.18];
      lids.polygon(k.service.paint,[tile,[end[0],tile[1],tile[2]],end,[tile[0],tile[1],end[2]]],
        [0,-1,0],1,k.service.charts.drain);
    }
  }
  // The red main follows the car divider and turns up before the stairwell.
  for(const [a,b,z] of [[62.125,95.7,18.98],[67.54,95.7,29.08],[28.125,51,30.36]]){
    pipe(k.red,[a,3.19,z],[b,3.19,z],.068,10,lids);
    if(a===67.54)pipe(k.red,[a,3.19,z],[a,3.5,z],.068,10,lids);
    for(let x=a+.29;x<b;x+=3.78){
      pipe(k.steel,[x-.051,3.19,z],[x+.051,3.19,z],.089,8,lids);
      lids.beam(k.steel,[x,3.18,z],[x,3.5,z],.043);
    }
  }
}

function ventilation({k,cub,draw,pipe},mark){
  // Three double extraction units occupy solid bulkhead faces. All hardware
  // sits within the projection of the service doors used elsewhere on 01.
  for(const [x,z,n] of [[51,22,1],[62.125,24.78,1],[95.7,37.06,-1]]){
    cub(k.navy,x+n*.031,1.12,z,.062,1.59,2.73);
    cub(k.steel,x+n*.077,1.171,z,.044,1.49,2.635);
    for(const s of sides){
      const Z=z+s*.625;
      mark('fan',x+n*.104,1.219,Z,1.18,1.18,n,0,draw);
      for(const a of sides)draw.beam(k.iron,[x+n*.126,1.424,Z+a*.385],[x+n*.126,2.194,Z-a*.385],.036);
      pipe(k.metal,[x+n*.106,1.809,Z],[x+n*.164,1.809,Z],.13,12);
    }
    mark('air',x+n*.106,2.429,z,.584,.204,n,0,draw);
    for(const s of sides){
      cub(k.dark,x+n*.112,2.477,z+.984*s,.04,.112,.343);
      cub(k.amber,x+n*.139,2.497,z+.984*s,.029,.072,.263);
    }
  }
}

// The eastern face under the atrium stairs is a closed, full-height return.
// Reuse the passenger deck's sailing print above a shared air return.
function stairReturn({k,cub,panel}){
  const z=28.8;
  for(const s of sides){
    cub(k.metal,67.036,.354,z+s*1.55,.069,2.706,.104);
    cub(k.yellow,67.077,.363,z+s*1.55,.024,.667,.072);
  }
  cub(k.metal,67.047,1.252,z,.094,1.4,2.707);
  panel('crossing',67.101,1.307,z,2.59,1.294,1,0);
  cub(k.navy,67.062,2.657,z,.124,.088,2.81);
  cub(k.cool,67.129,2.658,z,.015,.036,2.59);
  cub(k.rubber,67.049,.401,z,.096,.624,2.613);
  for(let j=0;j<7;j++)cub(k.steel,67.094,.449+j*.079,z,.046,.036,2.541);
}

export function outfitGarage(ctx){
  const {k,draw,lids}=ctx,mark=workshopSheet(ctx.T);
  columns(ctx,mark);trunks(ctx);ventilation(ctx,mark);stairReturn(ctx);
  // Colour break above the original 35 cm kick plate, behind the
  // deck's doors and fire lockers. Cutaway panels carry their own trim.
  for(const [z,x,X,s,g] of [[29,28.15,50.75,1,draw],[38.75,28.15,61.87,-1,lids],
    [9.3,56,95.7,1,draw],[17.84,62.125,78.4,1,draw],[17.6,62.125,78.4,-1,draw],
    [35.3,66.8,77,-1,draw],[26.75,57,67.15,-1,draw],[31.1,51,61.875,1,draw]]){
    for(const [m,y,Y] of [[k.blue,.354,.842],[k.yellow,.875,.924],[k.navy,2.75,2.93]]){
      const far=z+s*.014;
      g.box(m,[x,y,Math.min(z,far)],[X,Y,Math.max(z,far)]);
    }
  }
  for(const x of [32.84,49.24,69.12,76.4])mark('brake',x,1.732,x<51?29.01:17.85,1.14,.428,0,1,draw);
  return mark;
}
