// The drawing lifts the roof and part of the street wall. Keep both in play,
// with a real opening in the parquet over the B marking and a gallery around it.
const floor = 3.4, ceiling = 7.4;
const awning = [[67.55,3.33,44.07],[67.55,2.83,45.46],[84.45,2.83,45.46],[84.45,3.33,44.07]];
const aisles = [
  [74,37.8,3.6], [82,37.8,3.6], [85,27,3.6], [85,33,3.6], [70.3,25,3.6]
];
const fridges = [[74,4,'LAIT • CRÈME'], [79.5,5,'EAUX • JUS'], [86,6,'BOISSONS FRAÎCHES']];
const flatWalls = [
  [66.4,25,69,25.22], [71.5,25,73,25.22], [72.8,25,73,30], [72.8,32.7,73,35],
  [66.4,34.78,69,35], [71.5,34.78,73,35], [83,18.4,83.22,21], [83,23.4,83.22,25],
  [83,35,84.5,35.22], [88.5,35,91.6,35.22]
];
const furniture = [
  ['sofa',78,38.5,3.2,.96,1.1], ['table',78,40.7,2,.5,1],
  ['sideboard',78,43.23,3.4,.79,.7], ['bed',67.6,30,2.3,.71,2.2],
  ['wardrobe',69.2,25.68,3.5,2.45,.82], ['pantry',71,18.86,7.5,2.39,.84],
  ['island',72,22.3,3.7,1,1.1], ['books',91.1,31.5,.86,2.53,4],
  ['dresser',90.99,39.5,1,.94,3]
];

export function depanneurLayout({wall,box,slab,roof,prop,rainFaces}) {
  rainFaces?.push(awning);
  for (const [y,h] of [[0,floor],[floor,ceiling]]) {
    const shell = (side,x,z,X,Z) => wall('dep-'+side+'-'+y,x,y,z,X,h,Z,'redBrick','concrete');
    shell('east',91.6,18.4,92,43.6);
    shell('north',66,18,92,18.4);
    if (!y) {
      shell('west-north',66,18.4,66.4,21);
      shell('west-south',66,24.6,66.4,43.6);
      box('dep-delivery-lintel',66,2.8,21,66.4,h,24.6,'limestone','concrete');
    } else shell('west',66,18.4,66.4,43.6);
    const [a,b] = y ? [85,88] : [76,80];
    shell('left',66,43.6,a,44);
    if (y) shell('right',b,43.6,92,44);
    else {
      // A wall top carries a downward no-navigation cap. Continue the
      // walkable parquet through the upstairs threshold onto the landing.
      wall('dep-right-0',b,0,43.6,92,3.13,44,'redBrick','concrete');
      box('dep-spandrel-left',b,3.13,43.6,85,floor,44,'redBrick','concrete');
      box('dep-spandrel-right',88,3.13,43.6,92,floor,44,'redBrick','concrete');
      slab('dep-threshold',85,3.13,43.6,88,floor,44,'wood','wood');
    }
    box('dep-front-lintel-'+y,a,y+2.8,43.6,b,h,44,'limestone','concrete');
  }
  roof('dep-roof',66,ceiling,18,92,ceiling+.27,44,'cellar','concrete');
  for (const [i,[x,z,X,Z]] of [
    [66.4,18.4,91.6,25], [66.4,35,91.6,43.6], [66.4,25,73,35], [83,25,91.6,35]
  ].entries()) slab('dep-gallery-'+i,x,3.13,z,X,floor,Z,'wood','wood');
  for (const z of [25,35]) box('dep-balustrade-'+z,73,floor,z-.07,83,4.37,z+.07,'wood','wood');
  box('dep-balustrade-east',82.93,floor,25,83.07,4.37,35,'wood','wood');
  box('dep-balustrade-west',72.86,floor,30,73,4.37,32.7,'wood','wood');
  for (const [i,[x,z,X,Z]] of flatWalls.entries())
    wall('dep-flat-'+i,x,floor,z,X,ceiling,Z,'plaster','concrete');
  for (const x of [72.72,83.28]) for (const z of [24.72,35.28])
    wall('dep-pier-'+x+'-'+z,x-.28,0,z-.28,x+.28,3.13,z+.28,'redBrick','concrete');
  // The stockroom partition runs from the milk cooler to the till, broken
  // at the load-bearing pier. Delivery enters behind the checkout counter.
  for(const [z,Z] of [[19.475,24.44],[25,27.2]])
    wall('dep-stock-'+z,72.15,0,z,72.95,3.13,Z,'plaster','concrete');
  for (const [x,z,w] of aisles)
    prop('dep-aisle-'+x+'-'+z,'aisle',x,0,z,w,1.8,.8,null,'wood');
  for (const [x,w] of fridges)
    prop('dep-fridge-'+x,'fridge',x,0,18.95,w,2.35,1.05,null,'metal');
  prop('dep-till','checkout',72.5,0,30,1.2,1.09,5.6,null,'concrete');
  for (const [x,z,w,h,d] of [[68,20,1.5,1.48,1.4],[89,35,1.4,1.43,1.4],
    [84.5,41,1.65,1.32,1.45],[73,33.8,1.45,1.4,1.45],[68.5,40,2,1.62,1.7]])
    prop('dep-crate-'+x,'crate',x,0,z,w,h,d,'wood','wood');
  for (const [id,x,z,w,h,d] of furniture)
    prop('dep-'+id,'furniture',x,floor,z,w,h,d,null,'wood');
}

// Product print, store marquees and posters share one mipmapped sheet. The
// same illustrations appear on the packaging and in the street windows.
const inks = ['#c83e30','#24716a','#e8a52d','#3e688d','#873d50','#598752','#e57735','#444052'];
const red='#b92d29', green='#154948', cream='#ffeecd';
function groceryPrint({T,draw}) {
  const sheet=document.createElement('canvas');
  sheet.width=sheet.height=2048;
  const c=sheet.getContext('2d'), swatches=new Map();
  function paper(id,x,y,w,h,tint) {
    c.setTransform(1,0,0,1,x,y);
    c.fillStyle=tint;c.fillRect(0,0,w,h);
    const l=(x+3)/2048,r=(x+w-3)/2048,b=1-(y+h-3)/2048,t=1-(y+3)/2048;
    swatches.set(id,[[l,b],[r,b],[r,t],[l,t]]);
  }
  function type(text,x,y,size,tint,width,style='900',face='Arial, sans-serif') {
    c.font=style+' '+size+'px '+face;
    c.textAlign='center';c.textBaseline='middle';c.fillStyle=tint;
    c.fillText(text,x,y,width);
  }
  function rim(w,h,d,width,tint) {
    c.lineWidth=width;c.strokeStyle=tint;c.strokeRect(d,d,w-2*d,h-2*d);
  }
  function disc(x,y,r,tint){
    c.fillStyle=tint;c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fill();
  }
  function maple(x,y,size,tint) {
    c.save();c.translate(x,y);c.scale(size/100,size/100);
    c.fillStyle=tint;
    c.fill(new Path2D('M 0 -53 L 11 -32 22 -38 17 -10 33 -24 36 -16 51 -17 46 -3 51 0 27 20 30 29 2 26 3 45 -3 45 -2 26 -30 29 -27 20 -51 0 -46 -3 -51 -17 -36 -16 -33 -24 -17 -10 -22 -38 -11 -32 Z'));
    c.restore();
  }
  paper('facia',0,0,2048,256,cream);
  rim(2048,256,15,7,red);rim(2048,256,29,2,green);
  disc(145,128,86,red);maple(145,128,134,cream);
  type('DÉPANNEUR',865,145,196,red,1170);
  type('des',1720,80,68,green,436,'italic bold','Georgia, serif');
  type('Érables',1720,166,111,green,472,'italic bold','Georgia, serif');
  for (let i=0;i<4;i++) {
    const bg=[red,green,'#e69924','#295a69'][i];
    paper('poster'+i,i*512,256,512,768,bg);
    rim(512,768,20,5,cream);rim(512,768,31,1,cream);
    type(['CAFÉ','OUVERT','Jus frais','LAIT'][i],256,139,112,cream,410);
    disc(256,366,154,cream);
    if (i===1) {
      maple(256,362,193,red);
      type('7 JOURS SUR 7',256,612,60,cream,417);
    } else {
      if (i===0) {
        disc(325,387,45,red);disc(325,387,28,cream);
        c.fillStyle=red;c.fillRect(175,333,139,96);c.fillRect(148,434,205,9);
        for(const x of [209,242,275]){
          c.beginPath();c.moveTo(x,320);c.bezierCurveTo(x-35,310,x+29,282,x,269);
          c.strokeStyle=red;c.lineWidth=9;c.stroke();
        }
      } else if (i===2) {
        for (const x of [217,299]) {
          disc(x,386,75,'#e5821c');disc(x,386,67,'#fff1ba');
          for (let j=0;j<8;j++){
            c.fillStyle='#f39516';c.beginPath();c.moveTo(x,386);
            c.arc(x,386,60,j*Math.PI/4,j*Math.PI/4+.74);c.fill();
          }
        }
        c.fillStyle=green;c.beginPath();c.ellipse(273,287,54,18,-.38,0,2*Math.PI);c.fill();
      } else {
        c.fillStyle=bg;c.fillRect(191,318,130,140);c.fillRect(211,282,90,33);maple(256,385,85,cream);
      }
      type(['1,25 $','','2,49 $','3,25 $'][i],256,611,95,cream,396);
    }
    type(['FRAÎCHEMENT MOULU','6 h   –   23 h','ORANGE   •   1 L','DU QUÉBEC   •   2 L'][i],256,687,33,cream,407);
  }
  const products=['Sirop','Thé','Flocons','LAIT','Gelée','Pois','Oranges','CAFÉ',
    'Tomate','Menthe','Miel','Sel','Baies','Lime','Épices','Cacao'];
  products.forEach((name,i)=>{
    const ink=inks[i%8];
    paper(i,i%8*256,1024+384*Math.floor(i/8),256,384,ink);
    const accent=inks[(i+3)%8];
    const stroke=(path,width,colour)=>{
      c.strokeStyle=colour;c.lineWidth=width;c.stroke(new Path2D(path));
    };
    if(i%3===0){
      c.fillStyle=cream;c.fillRect(0,75,256,125);
      disc(128,137,91,ink);disc(128,137,83,cream);
      maple(128,137,119,ink);
      rim(256,384,13,3,cream);
    }else if(i%3===1){
      // Old-fashioned lithographed cartons with a snowy ridge.
      c.fillStyle=cream;c.fillRect(0,0,256,283);
      disc(159,100,47,'#ffb73c');
      c.fillStyle=accent;c.fill(new Path2D('M0 146L76 68L130 132L203 82L256 133V191H0Z'));
      c.fillStyle=ink;c.fill(new Path2D('M0 125L81 156L150 104L213 155L256 142V200H0Z'));
      stroke('M0 156 Q72 200 130 168 T256 176',6,cream);
      c.fillStyle=cream;c.fillRect(0,194,256,97);
    }else{
      for(let j=0;j<11;j++){
        c.fillStyle=j%2?'#10002018':'#ffffff11';c.fillRect(j*24,0,24,384);
      }
      disc(128,134,79,cream);disc(128,134,69,ink);
      for(let j=0;j<7;j++){
        const a=Math.PI*j*2/7;
        c.fillStyle=cream;c.beginPath();c.moveTo(128,134);c.arc(128,134,61,a+.07,a+.82);c.fill();
      }
      c.fillStyle=accent;c.fillRect(0,225,256,68);
    }
    const fg=i%3===1?ink:cream;
    type(['É R A B L E S','LA  VALLÉE','NORD'][i%3],128,32,21,fg,196);
    type(name,128,i%3===1?248:263,58,fg,218,i%2?'900':'italic bold',i%2?'Arial':'Georgia, serif');
    type(['TRADITION','RÉCOLTE','ORIGINAL'][i%3],128,319,16,cream,170);
    type(['375 ml','250 g','500 g','1 L'][i%4],128,354,20,cream,164);
    const gloss=c.createLinearGradient(0,0,256,0);
    for(const [t,col] of [[0,'#0004'],[.08,'#ffffff19'],[.35,'#ffffff00'],[.94,'#0001'],[1,'#0004']])
      gloss.addColorStop(t,col);
    c.fillStyle=gloss;c.fillRect(0,0,256,384);
  });
  for (let i=0;i<8;i++) {
    paper('tag'+i,i%4*512,1792+128*Math.floor(i/4),512,128,cream);
    type(i%2?'ÉCONO':'SPÉCIAL',127,65,51,red,225);
    type((1+i%4)+','+(i%2?'99':'49')+' $',381,65,66,green,222);
  }
  const map=new T.CanvasTexture(sheet);
  map.name='ruelle-epicerie';map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  const stock=new T.MeshStandardMaterial({map,emissiveMap:map,emissive:0xffffff,emissiveIntensity:.17,
    name:map.name,vertexColors:true,roughness:.54});
  function print(id,x,y,z,w,h,yaw=0){
    const s=Math.sin(yaw),a=Math.cos(yaw),u=a*w/2,v=s*w/2;
    draw.polygon(stock,[[x-u,y-h/2,z+v],[x+u,y-h/2,z-v],[x+u,y+h/2,z-v],[x-u,y+h/2,z+v]],
      [s,0,a],1,swatches.get(id));
  }
  print.wrap=(id,at,h,r,s)=>{
    const [[l,b],[u],[,t]]=swatches.get(id);
    const split=(u+l)/2;
    for(const j of [-1,0]){
      const left=j===-1?l:split,right=j===-1?split:u;
      const point=(a,v)=>at(s*a,v,r+.001);
      draw.polygon(stock,[point(j,.07*h),point(j+1,.07*h),point(j+1,.89*h),point(j,.89*h)],
        [0,0,s],1,[[left,b],[right,b],[right,t],[left,t]]);
    }
  };
  return print;
}

// Windows have an opaque backing, corresponding to the solid shell. Keep
// the door returns and the entire spiral landing free of display fittings.
function storefront({k,cub,draw,paint,print,sign,lampSites,windowSheet,lathe}) {
  const ivory=paint(cream),vermilion=paint(red),pine=paint(green);
  const trim=(m,x,y,w,h,z=44.045,d=.09)=>cub(m,x,y,z,w,h,d);
  for (const [x,w] of [[71.4,7.8],[82.35,3.8],[89.9,2.95]]) {
    trim(k.shadow,x,.47,w,2.25);
    trim(k.glass,x,.53,w-.1,2.13,44.084,.025);
    const n=Math.round(w/1.9);
    for (let i=0;i<=n;i++) {
      const u=x-w/2+i*w/n;
      trim(pine,u,.45,.09,2.25,44.125);
      trim(ivory,u,.45,.024,2.25,44.165,.02);
      if (i<n) {
        const j=(i+Math.floor(x))%4;
        const mid=u+w/(2*n),width=w/n;
        const panel=(left,right,low,high,z)=>[[left,low,z],[right,low,z],[right,high,z],[left,high,z]];
        draw.polygon(windowSheet.glass,panel(u,u+width,.53,2.64,44.101),[0,0,1],.81,windowSheet.charts[[4,7,6,1][j]]);
        trim(k.shadow,mid,.83,.94,1.39,44.125,.03);
        print('poster'+j,mid,1.53,44.144,.9,1.35);
        for(const t of [-1,1]){
          trim(k.brass,mid+.347*t,2.18,.018,.2,44.151,.015);
          trim(k.iron,mid+.347*t,2.16,.076,.038,44.153,.026);
        }
        // Bottle-green transom with a leaded lozenge over each poster.
        const a=mid-width*.45,b=mid+width*.45;
        for(const t of [-1,1]){
          draw.beam(k.brass,[a,2.524,44.146],[mid,2.524+t*.108,44.146],.021);
          draw.beam(k.brass,[b,2.524,44.146],[mid,2.524+t*.108,44.146],.021);
        }
        trim(k.brass,mid,2.48,.084,.084,44.145,.024);
      }
    }
    for (const y of [.39,2.33,2.64])trim(pine,x,y,w+.1,.09,44.125);
    trim(k.limestone,x,.36,w+.21,.115,44.11,.25);
  }
  for (const x of [75.84,80.16]) {
    trim(pine,x,.35,.31,2.52,44.072,.15);
    trim(k.brass,x,.36,.036,2.51,44.163,.04);
    cub(pine,x,.35,43.59,.32,2.48,.09);
  }
  cub(k.iron,78,.005,43.02,3.75,.014,1.06);
  for (let i=0;i<12;i++)cub(k.shadow,78,.019,42.56+.08*i,3.69,.004,.031);
  trim(pine,76,3.32,16.94,1.2,44.127,.261);
  for(const y of [3.315,4.47]){
    trim(k.brass,76,y,17.03,.045,44.26,.063);
    trim(k.iron,76,y+.048,17.12,.043,44.108,.399);
  }
  for(const x of [67.6,70.42,81.58,84.4])trim(k.brass,x,3.39,.048,1.076,44.266,.044);
  print('facia',76,3.92,44.266,10.98,1.09);
  for (const [x,text] of [[69,'4362'],[83,'7 JOURS']])
    sign(text,x,3.95,44.269,2.3,.47,0,green,cream);
  const left=awning[0][0],right=awning[2][0],count=63;
  for (let i=0;i<count;i++) {
    const l=left+i*(right-left)/count,r=left+(i+1)*(right-left)/count,m=i%3===1?ivory:vermilion;
    draw.polygon(m,[[l,3.33,44.07],[r,3.33,44.07],[r,2.83,45.46],[l,2.83,45.46]],[0,1,.3]);
    draw.polygon(m,[[l,3.311,44.07],[r,3.311,44.07],[r,2.817,45.46],[l,2.817,45.46]],[0,-1,-.3],.66);
    const hem=Array.from({length:7},(_,j)=>[r-(r-l)*j/6,2.713-.092*Math.sin(j*Math.PI/6),45.46]);
    draw.polygon(m,[[l,2.83,45.46],[r,2.83,45.46],...hem],[0,0,1]);
    draw.polygon(m,[[l,2.83,45.451],[r,2.83,45.451],...hem.map(([x,y])=>[x,y,45.451])],[0,0,-1],.71);
    for(let j=1;j<hem.length;j++){
      const a=hem[j-1],b=hem[j];
      draw.polygon(ivory,[a,b,[b[0],b[1]+.017,45.464],[a[0],a[1]+.017,45.464]],[0,0,1]);
    }
    if(i%3===1)draw.beam(ivory,[l,3.339,44.07],[l,2.837,45.46],.015);
  }
  for (const x of [left,right])
    draw.polygon(vermilion,[[x,3.33,44.07],[x,2.83,45.46],[x,2.83,44.07]],[x===left?-1:1,0,0]);
  for (const x of [left,71.6,75.7,80.3,right]) {
    draw.beam(k.iron,[x,2.32,44.08],[x,2.77,45.38],.047);
    draw.beam(k.iron,[x,2.82,44.08],[x,2.78,45.41],.047);
  }
  for (const x of [69,74,78,82]){
    trim(k.iron,x,3.01,1.36,.06,44.67,.15);
    trim(k.lantern,x,2.966,1.29,.055,44.67,.128);
    lampSites.push({x,y:2.78,z:44.7,power:1.05,color:0xffddb0});
    // Short goose-neck lamps over the enamel fascia.
    trim(k.iron,x,4.544,.19,.156,44.07,.14);
    draw.beam(k.iron,[x,4.63,44.085],[x,4.92,44.51],.052);
    draw.beam(k.iron,[x,4.92,44.51],[x,4.92,44.81],.052);
    trim(k.iron,x,4.763,.061,.166,44.81,.061);
    lathe(pine,x,4.648,44.81,[[.224,0],[.219,.046],[.08,.162],[.024,.166]],12);
    lathe(k.lantern,x,4.593,44.81,[[0,0],[.086,.019],[.175,.087]],10);
  }
  // Projecting enamel blade visible along the cross street.
  for (const y of [4.32,6.92])trim(k.iron,66.85,y,.116,.094,44.8,1.69);
  trim(pine,66.85,4.42,.18,2.45,44.96,1.58);
  for (const s of [-1,1])print('poster1',66.85+s*.095,5.64,44.96,1.51,2.32,s*Math.PI/2);
  for (const [i,x] of [68.55,71.66,74.77,77.88,80.99,83.31,89.9].entries()){
    trim(k.shadow,x,4.8,1.47,1.95);
    const tile=[6,11,2,4,9,1,8][i];
    draw.polygon(tile>=9?windowSheet.warm:windowSheet.glass,
      [[x-.607,4.88,44.098],[x+.607,4.88,44.098],[x+.607,6.674,44.098],[x-.607,6.674,44.098]],
      [0,0,1],1,windowSheet.charts[tile]);
    for(const dx of [-.624,.624])trim(ivory,x+dx,4.85,.076,1.85,44.126,.068);
    for(const y of [4.85,6.64])trim(ivory,x,y,1.3,.062,44.126,.056);
    for(const y of [4.72,6.78])trim(k.limestone,x,y,1.63,.144,44.096,.26);
    trim(k.limestone,x,6.7,.257,.294,44.141,.245);
  }
  for (const x of [84.91,88.09])trim(pine,x,3.75,.184,2.52,44.068,.12);
  trim(k.limestone,86.5,6.23,3.4,.16,44.079,.23);
  sign('4364',86.5,6.68,44.08,.99,.3,0,green,cream);
  for (const y of [7.08,7.32])trim(k.limestone,79,y,26.3,.17,44.053,.28);
  trim(pine,79,7.19,26.36,.235,44.134,.34);
  trim(k.brass,79,7.398,26.4,.043,44.328,.048);
  for(let i=0;i<=54;i++)trim(ivory,66.04+i*.48,7.165,.119,.173,44.3,.082);
  trim(k.iron,79,7.468,26.44,.093,44.161,.522);
}

// Shelf faces and end caps stop just inside the wood penetration proxy.
// Group the stock by category, varying facings and leaving occasional gaps.
function provision({k,cub,draw,lathe,paint,print,sign}) {
  const packages=inks.map(ink=>paint(ink)),ivory=paint(cream),pine=paint(green),vermilion=paint(red);
  function products(x,y,z,w,row,seed,s,cold=false) {
    const slots=Math.floor(w/.188),step=w/slots;
    for (let i=0;i<slots;i++) {
      if ((i*17+row*41+seed)%37===11)continue;
      const index=seed*7+row*19+Math.floor(i/4);
      const wrap=cold?(seed===0?3:[1,6,8,12,13][index%5]):index%16;
      const body=packages[wrap%8],u=x-w/2+step*(i+.5),width=step*.91;
      const h=.202+(index%4)*.029+(i%3)*.004;
      const depth=((i+row)*13+seed)%9*.006;
      const v=z-s*depth;
      if (cold && seed!==0) {
        lathe(body,u,y,v-s*.078,[[.064,0],[.074,.012],[.074,h-.053],[.028,h-.023],[.026,h]],7);
        cub(ivory,u,y+h-.008,v-s*.078,.066,.024,.066);
        print(wrap,u,y+h*.408,v,.107,h*.61);
      } else if(!cold&&[0,4,5,7,10,12,15].includes(wrap)) {
        // Flanged tins, squat preserves and coffee jars. Bend the printed
        // label round the front so the artwork reads from either end.
        const r=.077,jar=wrap!==5&&wrap!==15,H=h*(jar?.88:.7);
        const pos=(j,t,R)=>{
          const a=Math.PI*j*.25;
          return [u+R*Math.sin(a),y+t,v+s*(R*Math.cos(a)-r)];
        };
        const lid=jar?ivory:k.pipe,cap=[];
        for(let j=-4;j<4;j++){
          const strip=(m,low,high,R,shade)=>draw.polygon(m,
            [pos(j,low,R),pos(j+1,low,R),pos(j+1,high,R),pos(j,high,R)],
            [Math.sin((j+.5)*Math.PI/4),0,s*Math.cos((j+.5)*Math.PI/4)],shade);
          strip(body,0,H-.014,r,.82);
          strip(lid,H-.014,H,r+.002,1);
          cap.push(pos(j,H,r+.002));
        }
        draw.polygon(lid,cap,[0,1,0]);
        print.wrap(wrap,pos,H,r,s);
      } else {
        cub(body,u,y,v-s*.118,width,h,.232);
        print(wrap,u,y+h/2,v,width*.97,h*.98,s===1?0:Math.PI);
        if (cold) {
          for (const t of [-1,1])
            draw.beam(ivory,[u+t*width*.46,y+h,v-s*.118],[u,y+h+.046,v-s*.118],.231,.015);
          cub(body,u,y+h+.041,v-s*.118,.013,.024,.23);
        }
      }
    }
  }
  function prices(x,y,z,w,seed,s) {
    for (let i=0;i<5;i++)print('tag'+((i+seed)%8),x+(i-2)*w*.2,y,z,.219,.053,s===1?0:Math.PI);
  }
  for (const [i,[x,z,w]] of aisles.entries()) {
    cub(k.iron,x,0,z,w-.1,.147,.724);
    cub(k.wood,x,.12,z,w,1.64,.138,.54);
    for (const s of [-1,1]) {
      const end=x+s*(w/2-.043);
      cub(k.wood,end,.094,z,.086,1.706,.8);
      cub(ivory,end+s*.036,.22,z,.025,1.49,.715);
      print('poster'+(i%4),end+s*.052,1.065,z,.634,.954,s*Math.PI/2);
      for (let j=0;j<5;j++) {
        const y=.145+j*.399;
        cub(ivory,x,y,z+s*.208,w-.17,.03,.383,.91);
        cub(pine,x,y-.023,z+s*.389,w-.16,.059,.023);
        prices(x,y+.005,z+s*.403,w-.29,i+j,s);
        if (j<4) products(x,y+.031,z+s*.347,w-.229,j,i+(s>0?4:1),s);
      }
      cub(k.wood,x,1.777,z+s*.225,w,.022,.35);
    }
  }
  for (const [i,[x,w,copy]] of fridges.entries()) {
    cub(k.shadow,x,0,18.867,w,2.35,.923);
    cub(k.iron,x,.082,19.365,w-.04,.12,.21);
    cub(pine,x,2.048,19.351,w,.302,.221);
    sign(copy,x,2.2,19.47,w*.78,.207,0,green,cream);
    const bays=Math.round(w);
    for(let j=0;j<=bays;j++) {
      const u=x-w*.5+j*w/bays;
      cub(k.pipe,u,.126,19.425,.068,1.96,.09);
      cub(k.lantern,u,.241,19.472,.016,1.746,.006);
      if (j<bays) cub(k.iron,u+.08,.59,19.462,.043,.85,.054);
      for (let row=0;row<5&&j<bays;row++) {
        const y=.212+row*.367;
        products(u+w/(2*bays),y+.031,19.421,w/bays-.079,row,i,1,true);
      }
    }
    for(let j=0;j<6;j++) {
      const y=.212+j*.367;
      cub(k.pipe,x,y,19.366,w,.028,.152);
      cub(ivory,x,y-.024,19.445,w,.06,.022);
      prices(x,y+.005,19.46,w,i+j,1);
    }
  }
  cub(k.darkStone,72.5,0,30,1.12,.17,5.49);
  cub(k.wood,72.5,.14,30,1.14,.851,5.51);
  for (const s of [-1,1]) {
    cub(pine,72.5+s*.569,.183,30,.013,.764,5.39);
    for(let j=0;j<41;j++)cub(k.wood,72.5+s*.576,.184,27.4+j*.13,.023,.762,.083);
    for(const y of [.21,.93])cub(k.brass,72.5+s*.58,y,30,.029,.046,5.4);
  }
  cub(k.marble,72.5,.986,30,1.2,.104,5.6);
  cub(k.iron,72.5,1.091,30.878,.93,.024,2.62);
  for(let j=0;j<3;j++) {
    cub(k.pipe,72.5,1.112,30.08+.677*j,.97,.014,.031);
    cub([vermilion,k.iron,pine][j],72.51,1.091,27.575+.355*j,1,.04,.3);
    products(72.51,1.132,27.715+.355*j,.95,1,j+1,1);
  }
  cub(k.shadow,72.485,1.09,29.018,.71,.14,.78);
  cub(k.pipe,72.485,1.23,29.018,.57,.11,.652);
  cub(k.iron,72.543,1.33,29.018,.17,.088,.527);
  cub(k.glass,72.639,1.338,29.018,.029,.075,.493);
  cub(k.iron,72.746,1.1,29.015,.071,.403,.067);
  cub(k.shadow,72.746,1.44,29.015,.093,.2,.497);
  sign('3,25 $',72.799,1.543,29.015,.439,.14,Math.PI/2,'#101918','#88d882');
  // Keypad, scanner, receipt slot and stripe of red light on the reader.
  cub(k.iron,72.81,1.09,29.692,.328,.063,.207);
  cub(k.glass,72.809,1.153,29.692,.239,.008,.142);
  for(let j=0;j<4;j++)for(let i=0;i<3;i++)
    cub(i===2&&j===3?vermilion:ivory,72.913-.034*j,1.163,29.652+i*.04,.026,.012,.028);
  cub(k.iron,72.479,1.093,29.621,.22,.204,.222);
  cub(k.shadow,72.594,1.118,29.62,.013,.14,.177);
  cub(vermilion,72.603,1.205,29.621,.008,.012,.162);
  cub(ivory,72.344,1.334,29.019,.038,.139,.135);
  for(const z of [28.6,31.4])draw.beam(k.iron,[72.5,2.692,z],[72.5,3.13,z],.022);
  cub(pine,72.5,2.256,30,.18,.466,3.18);
  for(const s of [-1,1]){
    sign('CAISSE',72.5+s*.096,2.49,30,2.31,.352,s*Math.PI/2,green,cream);
    for(const t of [-1,1])print('poster1',72.5+s*.096,2.491,30+t*1.347,.245,.37,s*Math.PI/2);
  }
  for(const y of [2.255,2.702])cub(k.brass,72.5,y,30,.19,.023,3.188);
  // Raised-panel soffit above the aisles, on the underside of the parquet.
  for(const z of [20,23.4,25,28.8,32.72,35,38.7,42.4]){
    for(const [a,b] of z>25&&z<35?[[66.4,73],[83,91.6]]:[[66.4,91.6]]){
      cub(k.wood,(a+b)*.5,3.012,z,b-a,.117,.149,.72);
      cub(pine,(a+b)*.5,2.988,z,b-a,.034,.166);
    }
  }
  for(const [x,z,text] of [[74,37.8,'ÉPICERIE'],[82,37.8,'COLLATIONS'],[85,27,'BOISSONS'],[85,33,'CONSERVES']]){
    for(const s of [-1,1])cub(k.iron,x+s*.83,2.847,z,.024,.284,.024);
    cub(pine,x,2.55,z,2.29,.382,.09);
    for(const s of [-1,1])sign(text,x,2.74,z+s*.048,2.04,.263,s>0?0:Math.PI,green,cream);
    for(const y of [2.545,2.917])cub(k.brass,x,y,z,2.305,.021,.098);
  }
}

function interior({T,k,cub,draw,lids,lathe,print,paint,sign,lampSites}) {
  const pine=paint(green),ivory=paint(cream),celadon=paint('#889d8c');
  const tube = new T.MeshStandardMaterial({name:'ruelle-fluorescent',color:0xf9ffff,
    emissive:0xfffce7,emissiveIntensity:1.8,vertexColors:true});
  // A tiled dado wraps the ground-floor room, including the delivery returns.
  function lining(x,z,X,Z,y,upper=false) {
    const horizontal=x!==X,w=horizontal?X-x:Z-z;
    const strip=(m,dy,h,d)=>cub(m,(x+X)/2,y+dy,(z+Z)/2,horizontal?w:d,h,horizontal?d:w);
    strip(upper?k.plaster:k.marble,.354,upper?3.625:2.714,.026);
    strip(upper?celadon:k.tile,.355,.786,.034);
    strip(upper?k.wood:pine,1.141,.042,.052);
    strip(upper?k.cedar:k.brass,1.186,.017,.063);
    strip(upper?k.cedar:pine,upper?3.76:2.921,.139,.133);
  }
  for(const upper of [false,true]) {
    const run=(...args)=>lining(...args,upper?floor:0,upper);
    const [a,b]=upper?[85,88]:[76,80];
    run(66.4,18.4,91.6,18.4);run(91.6,18.4,91.6,43.6);
    run(66.4,43.6,a,43.6);run(b,43.6,91.6,43.6);
    if(upper)run(66.4,18.4,66.4,43.6);
    else {run(66.4,18.4,66.4,21);run(66.4,24.6,66.4,43.6);}
  }
  for (const x of [72.72,83.28])for(const z of [24.72,35.28]){
    cub(k.limestone,x,2.763,z,.71,.199,.71);
    cub(pine,x,2.714,z,.61,.049,.61);
    cub(k.darkStone,x,2.97,z,.747,.16,.747);
    cub(pine,x,1.82,z,.587,.103,.587);
    cub(k.brass,x,1.777,z,.595,.024,.595);
  }
  for(const z of [25,35]){
    cub(k.wood,78,3.089,z,10.27,.33,.27,.71);
    cub(k.cedar,78,4.37,z,10.29,.094,.243);
    for(let j=0;j<=10;j++)cub(k.wood,73+j,3.425,z,.083,.935,.182,.61);
    cub(k.brass,78,3.633,z,10.2,.033,.162);
  }
  for (const [x,z,d] of [[83,30,10],[72.93,31.35,2.7]]) {
    cub(k.cedar,x,4.37,z,.243,.094,d);
    cub(k.brass,x,3.633,z,.162,.033,d);
    for(let j=0;j<=Math.floor(d);j++)cub(k.wood,x,3.425,z-d/2+j,.182,.935,.083,.61);
  }
  for (const x of [73,83])cub(k.wood,x,3.089,30,.27,.33,10.12,.71);
  // Interior faces follow the exterior shopfront windows and exterior jambs.
  for(const [x,w] of [[71.4,7.8],[82.35,3.8],[89.9,2.95]]){
    cub(k.glass,x,.5,43.554,w,2.15,.064);
    const n=Math.round(w/1.9);
    for(let i=0;i<=n;i++){
      const u=x-w/2+i*w/n;
      cub(pine,u,.49,43.506,.096,2.2,.051);
      if(i<n)print('poster'+((i+Math.floor(x))%4),u+w/(2*n),1.53,43.479,.9,1.35,Math.PI);
    }
    for(const y of [.43,2.33,2.65])cub(pine,x,y,43.49,w+.119,.079,.065);
  }
  sign('SORTIE',78,2.928,43.572,1.21,.218,Math.PI,green,cream);
  sign('SORTIE',66.449,2.92,22.8,1.21,.218,Math.PI/2,green,cream);
  sign('LIVRAISON',65.983,3.02,22.8,2.91,.306,-Math.PI/2,green,cream);
  for(const z of [20.94,24.66])cub(pine,66.185,.365,z,.501,2.53,.138);
  // A menu faces the sales floor. Delivery notices face the back door.
  for (const s of [-1,1]) {
    const x=72.55+s*.4, yaw=s*Math.PI/2;
    for(const [z,d] of [[21.9575,4.965],[26.1,2.2]]) {
      cub(pine,x+s*.013,.355,z,.024,.762,d);
      cub(k.brass,x+s*.022,1.115,z,.038,.036,d);
      cub(k.wood,x+s*.03,2.919,z,.063,.098,d);
    }
    cub(k.wood,x+s*.022,1.321,21.96,.054,1.207,4.02);
    cub(pine,x+s*.053,1.375,21.96,.031,1.091,3.914);
    if(s===1) {
      sign('CAFÉ DU JOUR',x+.074,2.161,21.96,2.93,.342,yaw,green,cream);
      sign('Petit  1,25 $     •     Grand  1,75 $',x+.074,1.729,21.96,3.39,.235,yaw,green,cream);
    } else {
      sign('RÉSERVE',x-.076,1.905,21.96,2.93,.42,yaw,green,cream);
    }
    print(s===1?'poster0':'poster3',x+s*.026,1.943,26.17,.914,1.371,yaw);
  }
  // Recessed freezer-blue fluorescent rows mark the circulation under the deck.
  for(const x of [69,74,78.1,82.2,88]) for(const z of [21.46,26,31.45,36.74,41.31]) {
    if(x>70&&x<88&&z>25&&z<35)continue;
    cub(k.iron,x,3.029,z,2.01,.101,.46);
    cub(k.pipe,x,2.986,z,2.045,.044,.49);
    for(const s of [-1,1])cub(tube,x,2.946,z+s*.108,1.9,.054,.107);
    lampSites.push({x,y:2.83,z,power:1.22,color:0xfff5e4});
  }
  // Cutting away the roof also lifts the pendent fittings above the overlook.
  for(let i=0;i<8;i++) {
    const x=68.4+i*3.13;
    lids.box(k.wood,[x,7.13,18.412],[x+.122,7.4,43.586],.69);
  }
  for(const [x,z] of [[70,22],[78,22],[87,22],[70,30],[86,30],[70,39],[78,40],[86.5,39],
    [75.5,27.5],[75.5,32.5],[80.5,27.5],[80.5,32.5]]) {
    const high=x>=73&&x<=83&&z>25&&z<35,y=high?5.77:6.21;
    lids.beam(k.iron,[x,y,z],[x,7.4,z],.029);
    lids.box(k.iron,[x-.325,y,z-.325],[x+.325,y+.18,z+.325]);
    lids.box(k.lantern,[x-.285,y-.135,z-.285],[x+.285,y,z+.285]);
    lampSites.push({x,y:y-.3,z,power:high?1.7:1.22,color:0xffd4a0});
  }
  // Employee notice board, shuttered stockroom and tiled wall advertisements.
  for(const z of [29,34,38.5]){
    cub(k.wood,66.45,.485,z,.062,2.16,2.75);
    cub(pine,66.5,.535,z,.042,2.06,2.64);
    for(const s of [-1,1])print('poster'+((z+s+1|0)%4),66.531,1.571,z+s*.6,1.057,1.62,Math.PI/2);
  }
  for(const z of [24,30,37.8]){
    cub(k.iron,91.532,.366,z,.111,2.39,3.13);
    for(let i=0;i<19;i++)cub(k.pipe,91.464,.38+i*.115,z,.048,.103,2.99,.74);
    cub(pine,91.43,2.129,z,.028,.423,2.99);
    sign(z===24?'RÉSERVE':'ENTREPÔT',91.41,2.34,z,2.14,.31,-Math.PI/2,green,cream);
    cub(k.iron,91.405,.862,z,.061,.069,.337);
  }
  // Sash windows and radiator covers give the living room a residential scale.
  for(const x of [68.55,71.66,74.77,77.88,80.99,83.31,89.9]){
    cub(k.shadow,x,4.73,43.539,1.45,1.993,.077);
    cub(k.windowLit,x,4.775,43.492,1.32,1.9,.039);
    for(const dx of [-.65,0,.65])cub(ivory,x+dx,4.775,43.438,.061,1.951,.074);
    for(const y of [4.76,5.87,6.643])cub(ivory,x,y,43.431,1.34,.068,.075);
    cub(k.cedar,x,4.657,43.432,1.56,.106,.214);
    for(const s of [-1,1])for(let i=0;i<4;i++){
      const width=.063+.012*Math.cos(x);
      cub(i%2?pine:celadon,x+s*(.637-i*width),4.76,43.328+(i%2)*.024,width+.004,1.937,.043);
    }
    cub(k.brass,x,6.71,43.31,1.6,.037,.047);
    for(let j=0;j<6;j++)cub(celadon,x,6.268+j*.076,43.388,1.327,.066,.027);
    for(let j=0;j<12;j++)cub(ivory,x-.506+j*.091,3.805,43.462,.072,.616,.142);
    for(const y of [3.899,4.308])cub(k.pipe,x,y,43.491,1.146,.078,.128);
  }
  // Coat hooks and two landscape prints along the upstairs hall.
  for(const x of [85.48,86.15,86.82,87.5]){
    cub(k.wood,x,4.535,18.459,.61,.799,.077);
    cub(k.enamel,x,4.604,18.497,.544,.649,.051);
    lathe(k.brass,x,4.827,18.572,[[.031,0],[.039,.079],[.014,.115]],6);
    cub(k.brass,x,4.847,18.543,.039,.036,.094);
  }
  for (const x of [76,79.65]){
    const sunset=x===76;
    cub(k.wood,x,4.412,18.483,2.5,1.73,.067);
    cub(ivory,x,4.478,18.536,2.34,1.603,.052);
    cub(sunset?paint('#d88353'):celadon,x,4.568,18.58,2.155,1.416,.046);
    // Cut-paper Laurentian mountain silhouettes.
    const front=[0,0,1];
    const peak=sunset?.44:-.46;
    draw.polygon(ivory,Array.from({length:24},(_,i)=>[x+peak+.227*Math.cos(i*Math.PI/12),
      5.61+.227*Math.sin(i*Math.PI/12),18.607]),front);
    for(let j=0;j<5;j++){
      const u=x+(sunset?-1:1)*(-.642+j*.303),z=18.61+j*.005;
      draw.polygon(j%2?k.enamel:pine,[[u-.369,4.57,z],[u+.373,4.57,z],[u+.145,5.07+.19*(j%3),z]],front);
    }
  }
}

// Cabinet carcasses, bedding and upholstery stay within their collision
// footprints. Perimeter detailing leaves the route from the iron stairs open.
function furnish({k,cub,draw,paint,lathe}) {
  const flax=paint(cream),fern=paint('#497366'),gold=paint('#e5a23a'),coral=paint('#b54f38');
  const bindings=inks.map(ink=>paint(ink));
  // Folded, two-tone leaves around earthenware pots. These sit on the
  // existing cabinet tops, clear of the floor and the well sightline.
  function plant(x,y,z,scale){
    const pot=[[.084,0],[.116,.169],[.129,.173],[.129,.212],[.001,.212]];
    lathe(coral,x,y,z,pot.map(row=>row.map(v=>v*scale)),10);
    for(let i=0;i<13;i++){
      const a=i*2.399,r=scale*(.22-.012*i),h=scale*(.31+.027*i);
      const p=(t,e,d)=>[x+r*t*Math.cos(a)+d*Math.sin(a),y+e,z+r*t*Math.sin(a)-d*Math.cos(a)];
      const root=p(0,.19*scale,0),centre=p(.45,h+.035,0),tip=p(1,h,0);
      for(const s of [-1,1]){
        const side=p(.45,h,.046*s*scale);
        for(const b of [-1,1])for(const end of [root,tip])
          draw.polygon(i%2?k.shutter:fern,[end,centre,side],[0,b,0],s===1?.86:1.22);
      }
    }
  }
  plant(79.31,4.188,43.144,.93);
  plant(90.94,4.338,40.506,1.38);
  plant(67.75,5.812,19.02,1.11);
  plant(73.29,4.422,22.14,.79);
  function rug(x,z,w,d) {
    cub(k.wine,x,3.405,z,w,.009,d);
    for(const s of [-1,1]){
      for(const [i,m] of [flax,k.enamel,gold].entries()){
        cub(m,x,3.414,z+s*(d/2-.08-i*.068),w-.12-i*.136,.002,.043);
        cub(m,x+s*(w/2-.08-i*.068),3.414,z,.043,.002,d-.189-i*.136);
      }
      const n=Math.round(w/.071);
      for(let j=0;j<n;j++){
        const u=x+(j+.5-n/2)*(w-.23)/n,v=z+s*d/2;
        draw.polygon(flax,[[u-.023,3.411,v],[u+.023,3.411,v],
          [u+.026,3.405,v+s*.077],[u-.018,3.405,v+s*.094]],[0,1,0],.85);
      }
      for(let i=0;i<12;i++){
        const u=x+(i-5.5)*(w-.58)/12,v=z+s*(d/2-.285);
        const points=[[u-.083,3.418,v],[u+.083,3.418,v],[u,3.418,v-s*.117]];
        draw.polygon(i%2?gold:flax,points,[0,1,0]);
      }
    }
    for(const [i,m] of [gold,k.enamel,flax,k.wine].entries()){
      const a=w/(3.2+i*1.31),b=d/(3.2+i*1.31),y=3.416+i*.001;
      draw.polygon(m,[[x-a,y,z],[x,y,z+b],[x+a,y,z],[x,y,z-b]],[0,1,0]);
    }
  }
  rug(78,40.1,4.9,4.3);rug(86.5,39.7,2.7,5.83);rug(87.2,22.3,4.4,3.1);rug(69.6,39,4.8,4.7);
  for(const [id,x,z,w,h,d] of furniture){
    const y=floor,legs=(H,W=.09)=>{
      for(const s of [-1,1])for(const t of [-1,1])
        cub(k.wood,x+s*(w/2-.14),y,z+t*(d/2-.14),W,H,W,.66);
    };
    if(id==='sofa'){
      legs(.164);
      cub(fern,x,y+.154,z,w,.219,d);
      for(const s of [-1,1])cub(fern,x+s*(w/2-.125),y+.341,z,.24,.376,d,.92);
      for(const dx of [-.89,0,.89]) {
        cub(fern,x+dx,y+.375,z+.14,.866,.168,.81,1.14);
        cub(fern,x+dx,y+.365,z-.388,.875,.592,.298);
        cub(fern,x+dx,y+.464,z+.538,.864,.014,.032,.72);
      }
      // Tapered linen cushions with a piped welt and three woven stripes.
      for(const s of [-1,1]){
        const anchor=x+s*1.013;
        const point=(u,v,d)=>[anchor+u+.146*s*v,y+.751+v-.146*s*u,z-.103+d-v*.158];
        const cloth=s>0?gold:coral;
        for(const t of [-1,1]){
          const p=(u,v)=>point(u,v,.116*t);
          draw.polygon(cloth,[p(-.181,-.157),p(.181,-.157),p(.181,.157),p(-.181,.157)],[0,0,t]);
          for(let j=0;j<4;j++){
            const a=[-.223,.223,.223,-.223],b=[-.191,-.191,.191,.191],l=(j+1)%4;
            const rim=i=>point(a[i],b[i],0),inner=i=>p(.81*a[i],.822*b[i]);
            draw.polygon(cloth,[rim(j),rim(l),inner(l),inner(j)],[0,0,t],.94);
            if(t>0)draw.beam(flax,rim(j),rim(l),.009);
          }
        }
        for(const v of [-.063,-.028,.047])draw.polygon(flax,
          [point(-.181,v,.119),point(.181,v,.119),point(.181,v+.014,.119),point(-.181,v+.014,.119)],[0,0,1]);
      }
    }
    if(id==='table'){
      legs(h-.059);
      cub(k.wood,x,y+h-.078,z,w,.078,d);
      cub(k.cedar,x,y+h-.047,z,w+.008,.019,d+.008);
      lathe(flax,x-.39,y+h,z,[[.042,0],[.061,.104],[.053,.104],[.053,.091]],12);
      lathe(k.wood,x-.39,y+h,z,[[.053,.09],[.001,.09]],12);
      for(const j of [-1,1])draw.beam(flax,[x-.45,y+h+.055+j*.033,z],[x-.49,y+h+.055,z],.015);
      for(let j=0;j<3;j++){
        cub(bindings[j],x+.464,y+h+j*.041,z+.023*j,.276,.041,.324);
        cub(flax,x+.464,y+h+.007+j*.041,z+.023*j,.255,.028,.341);
      }
    }
    if(id==='sideboard'||id==='dresser'){
      legs(.132);
      cub(k.wood,x,y+.117,z,w,h-.119,d,.71);
      const across=id==='sideboard';
      for(let j=0;j<4;j++)for(let r=0;r<2;r++){
        const height=(h-.22)/2,Y=y+.158+r*height;
        if(across) {
          cub(k.cedar,x+(j-1.5)*.84,Y,z-d/2,.799,height-.019,.059);
          cub(k.brass,x+(j-1.5)*.84,Y+height*.56,z-d/2-.052,.19,.035,.048);
        }else{
          cub(k.cedar,x-w/2,Y,z+(j-1.5)*.73,.069,height-.017,.709);
          cub(k.brass,x-w/2-.059,Y+height*.56,z+(j-1.5)*.73,.048,.032,.144);
        }
      }
      if(across) {
        cub(k.iron,x,y+h,z,.735,.067,.409);
        cub(k.iron,x,y+h+.048,z,.228,.184,.129);
        cub(k.shadow,x,y+h+.189,z,1.73,.939,.109);
        cub(k.glass,x,y+h+.238,z-.063,1.64,.842,.025,.42);
      }
    }
    if(id==='bed'){
      cub(k.wood,x,y,z,w,.368,d);
      cub(flax,x,y+.37,z,w-.07,.288,d-.057);
      cub(fern,x+.328,y+.604,z,w-.681,.1,d);
      for(let j=0;j<15;j++)cub(k.shutter,x+.327,y+.705,z-.967+j*.139,w-.679,.002,.014);
      for(const s of [-1,1])cub(flax,x-.812,y+.662,z+.487*s,.551,.146,.858);
    }
    if(id==='wardrobe'||id==='pantry'||id==='island'){
      const closet=id==='wardrobe',kitchen=id==='pantry',count=kitchen?10:4;
      cub(closet?k.wood:k.shutter,x,y,z,w,h,d,.68);
      for(let j=0;j<count;j++){
        const u=x+(j-(count-1)/2)*w/count,b=w/count-.027;
        cub(closet?k.cedar:fern,u,y+.116,z+d/2,b,h-.188,.023);
        cub(closet?k.wood:fern,u,y+.184,z+d/2+.016,b-.113,h-.316,.019,.82);
        cub(k.brass,u+(j%2?-.33:.33)*b,y+.693,z+d/2+.052,.028,.214,.054);
      }
      cub(closet?k.wood:k.marble,x,y+h-.043,z,w,.065,d+.123);
      if(id==='island'){
        // Flush stainless inset, drain grooves, mixer and hot/cold caps.
        const top=y+h+.022;
        cub(k.pipe,x-.25,top,z,1.49,.012,.688);
        cub(k.shadow,x-.443,top+.012,z,1.006,.003,.605);
        cub(k.iron,x-.443,top+.015,z,.962,.003,.567,1.42);
        lathe(k.pipe,x-.443,top+.018,z,[[.049,0],[.001,0]],12);
        for(let i=0;i<5;i++)cub(k.iron,x+.137+i*.073,top+.012,z,.026,.003,.538);
        for(const s of [-1,1]){
          lathe(k.pipe,x-.443+s*.126,top,z+.384,[[.041,0],[.028,.089],[.001,.089]],8);
          cub(s<0?bindings[3]:coral,x-.443+s*.126,top+.089,z+.384,.062,.018,.061);
        }
        const p=(Y,Z)=>[x-.443,top+Y,z+Z];
        draw.beam(k.pipe,p(0,.384),p(.29,.384),.046);
        draw.beam(k.pipe,p(.269,.384),p(.269,.143),.041);
        draw.beam(k.pipe,p(.269,.143),p(.208,.143),.041);
      }
      if(kitchen){
        cub(k.iron,x,y+.96,z+.41,w,.781,.105);
        cub(k.tile,x,y+.998,z+.469,w-.042,.706,.031);
        cub(k.marble,x,y+.913,z+.47,w,.07,.2);
        cub(k.shadow,x,y+.913,z+.479,1.637,.736,.06);
        cub(k.glass,x,y+1.041,z+.521,1.415,.417,.024);
        for(const dx of [-.43,-.16,.16,.43])cub(k.pipe,x+dx,y+1.508,z+.559,.077,.072,.055);
      }
    }
    if(id==='books'){
      cub(k.wood,x+.15,y,z,w-.3,h,d,.39);
      for(const s of [-1,1])cub(k.wood,x,y,z+s*(d/2-.04),w,h,.079);
      for(let r=0;r<=6;r++){
        const Y=y+r*.409;
        cub(k.cedar,x,Y,z,w,.066,d);
        if(r===6)break;
        for(let j=0;j<38;j++){
          if((j+9*r)%17===1)continue;
          const Z=z-1.773+j*.095,H=.197+.015*((j*3+r)%9);
          cub(bindings[(r+Math.floor(j/4)+j*3)%8],x-.273,Y+.066,Z,.289,H,.083);
          const label=(h,w)=>draw.polygon(flax,
            [[x-.42,h,Z-.033],[x-.42,h,Z+.033],[x-.42,h+w,Z+.033],[x-.42,h+w,Z-.033]],[-1,0,0]);
          label(Y+.092,.011);
          if(j%3)label(Y+H-.008,.026);
        }
      }
    }
  }
}

export function depanneur(api) {
  const art={...api,print:groceryPrint(api)};
  storefront(art);
  provision(art);
  interior(art);
  furnish(art);
}
