const {sin,cos,PI}=Math;
const signs=[-1,1];

// Outward-facing gables have a glazed attic fanlight under the curved
// shell. Concentric reveals keep the glass behind the radial muntins.
export function fanlight(k,{face,beam},f,v,r){
  const point=(j,a,d)=>f.p(r*a*cos(j*PI/12),v+r*a*sin(j*PI/12),d);
  const ring=Array.from({length:24},(_,j)=>point(j,.78,.032));
  face(k.glass,ring,f.normal,.48);
  for(let j=0;j<24;j++){
    for(const [m,a,b,d,D] of [[k.marble,1,.94,.0,.097],[k.marble,.94,.78,.097,.097],
      [k.enamel,.78,.78,.098,.028],[k.enamel,.78,.69,.048,.048]]){
      face(m,[point(j,a,d),point(j+1,a,d),point(j+1,b,D),point(j,b,D)],f.normal);
    }
    if(j%3===0)beam(k.enamel,f.p(0,v,.052),point(j,.74,.052),.018);
  }
  beam(k.brass,f.p(0,v,.04),f.p(0,v,.083),r*.14,r*.14,8);
}

function tent(k,{face,beam},f,u,v,w,color){
  const {p}=f,d=1.39,h=.263,n=2*Math.round(w/.69)+1;
  const at=(x,t)=>p(u+x*w,v-t*h-.066*sin(PI*t),.04+d*t);
  for(const s of signs){
    const x=u+s*(w/2-.125);
    f.block(k.iron,x,v-.57,.073,.09,.658,.134);
    beam(k.iron,p(x,v-.543,.068),p(x,v-h-.067,d+.038),.025);
    beam(k.wood,p(x,v+.022,.025),p(x,v-h-.03,d+.052),.034);
    beam(k.brass,p(x,v-h-.03,d+.052),p(x,v-h-.03,d+.119),.057,.057,8);
  }
  beam(k.wood,at(-.506,1),at(.506,1),.043);
  beam(k.wood,at(-.504,0),at(.504,0),.066);
  for(let i=0;i<n;i++){
    const m=i%2?k.marble:color,a=i/n-.5,b=(i+1)/n-.5;
    for(let j=0;j<3;j++){
      const t=j/3,T=(j+1)/3;
      face(m,[at(a,t),at(b,t),at(b,T),at(a,T)],[0,1,0],.89+.045*cos(i*4));
    }
    // The canvas hangs in shallow scallops with contrasting binding.
    const hem=(t,delta)=>p(u+w*(a+t/n),v-h-.136-.071*sin(PI*t)+delta,d+.082+.018*sin(PI*t));
    for(let j=0;j<5;j++){
      const t=j/5,T=(j+1)/5;
      face(m,[hem(t,0),hem(T,0),hem(T,.19+.071*sin(PI*T)),hem(t,.19+.071*sin(PI*t))],f.normal);
      face(k.brass,[hem(t,0),hem(T,0),hem(T,-.016),hem(t,-.016)],f.normal);
    }
  }
}

// A single atlas of painted ceramic shop plaques, with olive branches,
// a blue fish or a demitasse instead of route arrows or objective colours.
function tiles(T){
  const canvas=document.createElement('canvas');
  canvas.width=1536;canvas.height=768;
  const g=canvas.getContext('2d');
  function oval(x,y,rx,ry,angle=0){
    g.beginPath();g.ellipse(x,y,rx,ry,angle,0,2*PI);g.fill();
  }
  for(const [i,label] of ['ΚΑΦΕΝΕΙΟ','ΤΑΒΕΡΝΑ','ΑΓΟΡΑ'].entries()){
    const ink=['#893e2e','#14517b','#23675a'][i];
    g.save();g.translate(256+i*512,384);
    g.fillStyle='#ead9b7';g.fillRect(-256,-384,512,768);
    g.strokeStyle=ink;g.lineWidth=16;g.strokeRect(-236,-364,472,728);
    g.lineWidth=4;g.strokeRect(-214,-342,428,684);
    g.fillStyle=ink;g.font='bold 59px Georgia';g.textAlign='center';
    g.fillText(label,0,244,385);
    for(const y of [-269,147,292]){
      g.fillRect(-149,y-3,119,6);g.fillRect(30,y-3,119,6);oval(0,y,13,13);
    }
    if(i===0){
      g.lineWidth=23;g.beginPath();g.arc(102,-53,48,-2,2);g.stroke();
      oval(0,63,165,16);oval(-12,-71,114,113);
      g.fillStyle='#ead9b7';g.fillRect(-153,-218,258,109);
      g.fillStyle=ink;oval(-12,-108,107,20);
      g.lineWidth=10;
      for(const x of [-52,0,52]){
        g.beginPath();g.moveTo(x,-146);g.bezierCurveTo(x+40,-176,x-46,-199,x,-235);g.stroke();
      }
    }else if(i===1){
      g.beginPath();g.moveTo(-87,-72);g.lineTo(-183,-164);g.lineTo(-183,18);g.fill();
      oval(30,-71,154,88);g.fillStyle='#ead9b7';oval(113,-91,13,13);
      for(let j=0;j<5;j++)oval(j*29-65,-67,7,41+(j%2)*20,-.35);
      g.lineWidth=9;
      for(let j=0;j<2;j++){
        g.beginPath();
        for(let x=-164;x<165;x++)g.lineTo(x,62+33*j+12*sin(.053*x));
        g.stroke();
      }
    }else{
      g.lineWidth=12;
      for(const s of signs){
        g.beginPath();g.moveTo(0,94);g.quadraticCurveTo(s*138,-38,s*106,-184);g.stroke();
        for(let j=0;j<6;j++)oval(s*(107-6*j-2*j*j+(-1)**j*28),-188+43*j,25,62,s*(j%2?.67:-.78));
      }
      g.fillStyle='#b3772b';oval(0,-187,27,52,.16);
    }
    g.restore();
  }
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  return new T.MeshStandardMaterial({name:'caldera-shop-tiles',map,vertexColors:true,roughness:.39});
}

export function streetwork(T,k,mesh,{wall,vine}){
  const {beam,face,lathe}=mesh,trade=tiles(T);
  const bend=wall(18.25,4.7,49);
  seascape(T,k,bend);
  vine(bend,-3.66,4.75,.061,1.33,1.056,21);
  vine(bend,3.67,4.75,.074,1.15,.73,91);
  vine(wall(25.7,0,76),-2.6,5.119,.073,3.12,1.361,33);
  function plaque(f,u,v,i){
    f.block(k.wood,u,v-.47,.042,.683,.948,.102);
    f.panel(trade,u,v-.439,.101,.61,.884,1,[[i/3,0],[(i+1)/3,0],[(i+1)/3,1],[i/3,1]]);
    for(const s of signs)f.block(k.brass,u,v+s*.468,.087,.726,.029,.09);
  }
  const cafe=wall(47.1,5,6);
  tent(k,mesh,cafe,0,3.49,6.17,k.wine);
  cafe.block(k.tileEdge,-2.1,3.554,.174,1.79,.238,.38);
  vine(cafe,-2.1,3.862,.311,1.69,.28,14);
  vine(cafe,3.754,5.812,.122,1.36,1.259,23);
  plaque(cafe,-3.528,1.72,0);
  const quay=wall(55.3,0,84);
  tent(k,mesh,quay,-1.54,3.145,6.04,k.enamel);
  plaque(quay,-1.466,1.71,1);
  const market=wall(34,3,45.5,1,0);
  tent(k,mesh,market,3.53,3.32,3.21,k.tileEdge);
  plaque(market,1.66,1.72,2);
  tent(k,mesh,wall(64,3,45.5,-1,0),-3.19,3.34,5.24,k.enamel);
  tent(k,mesh,wall(56,5,11,-1,0),3.29,3.2,2.93,k.enamel);
  // Ceramic house-front panels on the short side of the wine arcade.
  const shop=wall(59,3.5,20.55);
  for(const s of signs)plaque(shop,s*2.14,1.67,s===1?2:1);
  vine(shop,-1.75,3.491,.099,2.42,.677,34);
  const upper=wall(57.5,3.5,20,0,-1);
  vine(upper,-.64,3.498,.104,3.48,.65,61);

  // Lights follow real attachment points high on opposing facades.
  // The glass itself glows, without adding point lights to the render.
  function strand(a,b,sag,n){
    const p=t=>a.map((x,i)=>x+(b[i]-x)*t-(i===1?4*t*(1-t)*sag:0));
    for(let j=0;j<n;j++)beam(k.iron,p(j/n),p((j+1)/n),.012);
    for(const t of [0,1])beam(k.iron,p(t),p(t?.989:.011),.063);
    for(let i=1;i<n;i++){
      const [x,y,z]=p(i/n);
      beam(k.iron,[x,y,z],[x,y-.111,z],.032);
      lathe(k.lantern,x,y-.11,z,[[-.128,.024],[-.08,.069],[-.033,.057],[0,.029]],6);
    }
  }
  strand([38,10.11,12.74],[47.19,10.36,6],1.016,10);
  strand([47.19,10.36,6],[56,10.65,10.72],1.16,10);
  strand([34,8.19,42.43],[40.98,7.69,40],.84,8);
  strand([56,7.38,38.76],[64,7.76,42.22],.79,9);
}

// The cliff walk's tiled frieze is painted across a single register of
// square ceramic panels. Keep the headland and boats continuous at joints.
function seascape(T,k,f){
  const canvas=document.createElement('canvas');
  canvas.width=1536;canvas.height=256;
  const g=canvas.getContext('2d');
  const ivory='#e6d8b6',ink='#173f64',sea='#317989',ochre='#c67d3b';
  const shape=(fill,d)=>{g.fillStyle=fill;g.fill(new Path2D(d));};
  g.fillStyle=ivory;g.fillRect(0,0,1536,256);
  g.fillStyle=ochre;g.beginPath();g.arc(862,106,54,0,2*PI);g.fill();
  shape(sea,'M0 57L105 65L209 103L283 90L398 149H1124L1240 95L1351 84L1483 34L1536 32V244H0Z');
  for(const [x,y] of [[282,77],[245,88],[190,81],[1159,119],[1230,87],[1273,69],[1318,64],[1350,49]]){
    g.fillStyle=ivory;g.fillRect(x,y,60,48);
    g.fillStyle=ink;g.fillRect(x+22,y+19,13,27);g.fillRect(x-3,y-5,66,6);
  }
  shape(ink,'M0 85L137 73L209 122L294 111L417 151H1137L1266 135L1369 98L1478 132L1536 86V244H0Z');
  for(const [x,s] of [[471,.79],[692,1.09],[1038,.68]]){
    g.save();g.translate(x,161);g.scale(s,s);
    shape(ink,'M-81 -4 Q-25 1 77 -10 L51 18H-48Z M-1 -8V-124H4V-8Z M-6 -112L-6 -15L-75 -17Z');
    shape(ochre,'M9 -110Q55 -76 60 -23L9 -16Z M-1 -124L-36 -118L-1 -110Z');
    g.restore();
  }
  for(let j=0;j<3;j++){
    g.beginPath();g.lineWidth=6;g.strokeStyle=j===1?'#78b1ad':ivory;
    for(let x=0;x<=1536;x++)g.lineTo(x,171+j*19+6*cos(x*PI/32+j*.8));
    g.stroke();
  }
  for(let j=0;j<9;j++){
    const x=535+44*j,y=66+16*sin(1.7*j);
    if(x<640||x>757&&x<811)shape(ink,`M${x} ${y}q13 -4 21 4q11 -12 24 -8q-14 2 -23 15Z`);
  }
  g.strokeStyle=ink;g.lineWidth=17;g.strokeRect(9,9,1518,238);
  for(let i=0;i<12;i++){
    g.fillStyle='rgba(250,236,195,'+(.07+.063*sin(i*3.88))+')';
    g.fillRect(128*i,0,128,256);
    for(let j=0;j<2;j++){
      g.strokeStyle='#a4957f';g.lineWidth=2.4;g.strokeRect(128*i,128*j,128,128);
    }
  }
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  const m=new T.MeshStandardMaterial({name:'caldera-sailing',map,roughness:.42,vertexColors:true});
  f.block(k.marble,0,2.877,.039,6.91,1.221,.097);
  f.panel(m,0,2.931,.096,6.74,1.121,1,[[0,0],[1,0],[1,1],[0,1]]);
  for(const y of [2.832,4.108])f.block(k.marble,0,y,.059,7.12,.069,.166);
}
