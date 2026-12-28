import { loungeFinish, oakBoard, dressSaloon } from './lounge-finish.js';

// The river booths face across each table. The two doors in the forward
// bulkhead flank the galley, leaving a through aisle behind the counter.
const deck = 3.8;
const booths = [
  ...Array.from({length:6}, (_,i) => [31.44,14.45+2.62*i,true]),
  [34.38,13.42], [37,13.42],
  ...Array.from({length:5}, (_,i) => [34.38+2.62*i,28.58])
];
const tables = [[35.28,17.51],[38.9,17.93],[35.28,21],[38.9,21.42],[35.28,24.9],[38.9,25.24]];

export function furnishLounge(prop) {
  const add = (key,kind,x,z,w,h,d,surface='wood',yaw=0) =>
    prop('cafe-'+key,kind,x,deck,z,w,h,d,surface,yaw);
  for(const [i,[x,z,cross]] of booths.entries()){
    const seat = (key,kind,u,w,h,d) => cross
      ? add(key+i,kind,x,z+u,d,h,w,'wood',Math.sign(u)*Math.PI/2)
      : add(key+i,kind,x+u,z,w,h,d,'wood',u>0?Math.PI:0);
    for(const s of [-1,1])seat('booth'+s+'-','banquette',s*.948,.658,1.17,1.63);
    seat('table-','cafe-table',0,.82,.768,1.45);
  }
  for(const [i,[x,z]] of tables.entries()){
    add('island-'+i,'cafe-table',x,z,.84,.768,1.43);
    for(const s of [-1,1])for(const j of [-1,1])
      add('chair-'+i+'-'+s+'-'+j,'cafe-chair',x+s*(.689+j*.04),z+j*.36,.57,.94,.49,'wood',s>0?Math.PI:0);
  }
  add('counter','servery',51.53,19.9,.96,.98,5.2);
  prop('cafe-case','display-case',51.57,deck+.98,18.9,.74,.46,2.76,'metal');
  add('kitchen','galley',53.46,19.9,.58,2.71,5.2,'metal');
  add('recycling','returns',53.31,28.27,.86,1.27,2.06,'metal');
  add('planter','planter',31.63,12.65,2.64,.705,.84);
  add('cargo-1','crate',42,20.53,1.46,1.45,1.46);
  add('cargo-2','crate',43.35,20.75,1.2,1.01,1.15);
  add('cargo-3','crate',48.85,21.95,1.44,1.42,1.43);
  add('cargo-4','crate',49.66,28.45,1.56,1.54,1.54);
  add('cargo-5','crate',50.95,28.36,.95,.93,.95);
}

// One mipmapped sheet for the lightbox, chalkboard, pastry tickets, register,
// tray return, destination lithographs, counter and passenger reading matter.
function cafePrints(T) {
  const sheet=document.createElement('canvas');
  sheet.width=sheet.height=2048;
  const ctx=sheet.getContext('2d'),uv={};
  const teal='#0c424b',ink='#122f39',ivory='#ffefd1',amber='#ffbb5f',sea='#58b9ba';
  function cell(id,x,y,w,h,color,paint){
    const u=(x+3)/2048,v=1-(y+h-3)/2048,U=(x+w-3)/2048,V=1-(y+3)/2048;
    uv[id]=[[u,v],[U,v],[U,V],[u,V]];
    ctx.save();ctx.translate(x,y);ctx.beginPath();ctx.rect(0,0,w,h);ctx.clip();
    fill(color,0,0,w,h);paint();ctx.restore();
  }
  function fill(c,x,y,w,h){ctx.fillStyle=c;ctx.fillRect(x,y,w,h);}
  function title(s,x,y,w,h,c=ivory,font='bold'){
    ctx.fillStyle=c;ctx.font=font+' '+h+'px Arial, sans-serif';ctx.fillText(s,x,y,w);
  }
  function shape(c,...points){
    ctx.fillStyle=c;ctx.beginPath();for(const p of points)ctx.lineTo(...p);ctx.closePath();ctx.fill();
  }
  function beacon(x,y,r){
    ctx.save();ctx.translate(x,y);ctx.scale(r/100,r/100);
    ctx.beginPath();ctx.arc(0,0,100,0,2*Math.PI);ctx.clip();fill(amber,-100,-100,200,200);
    shape(ivory,[-100,-80],[0,-44],[-100,-18]);
    shape(ivory,[100,-63],[0,-44],[100,-8]);
    shape(ink,[-27,-52],[0,-76],[27,-52]);fill(ink,-19,-52,38,23);fill(ivory,-13,-49,26,17);
    shape(ivory,[-16,-32],[16,-32],[27,51],[-27,51]);
    shape('#e3573b',[3,-32],[16,-32],[27,51],[9,51]);
    fill(ink,-25,-32,50,7);fill(ink,-10,-13,6,12);fill(ink,-9,14,9,19);
    shape(teal,[-115,44],[-32,28],[74,53],[110,38],[108,108],[-108,108]);
    for(let i=0;i<3;i++){
      const h=60+i*17;
      shape(i%2?sea:ivory,[-106,h-17],[-10,h-6],[22,h+1],[104,h-6],[57,h+3],[9,h+5]);
    }
    ctx.restore();
  }
  cell('marquee',0,0,2048,288,teal,()=>{
    for(const y of [12,272])fill(amber,18,y,2012,4);
    beacon(163,144,107);
    ctx.fillStyle=ivory;ctx.font='italic bold 200px Georgia, serif';
    ctx.fillText('Café du Fleuve',350,207,1264);
    for(let i=0;i<4;i++){
      const y=110+i*29;
      shape(i%2?sea:ivory,[1680,y],[1815,y-24],[1978,y],[1824,y-11]);
    }
  });
  const menu=[
    ['DÉJEUNER',['Bagel au saumon','8,95'],['Pain doré','7,25'],['Croissant au beurre','3,50']],
    ['CASSE-CROÛTE',['Poutine classique','9,00'],['Soupe aux pois','5,75'],['Club sandwich','12,50']],
    ['CAFÉ & THÉ',['Café filtre','2,25'],['Café au lait','3,50'],['Thé du Labrador','2,95']]
  ];
  cell('menu',0,288,2048,448,ink,()=>{
    menu.forEach(([heading,...items],i)=>{
      const x=54+i*671;
      if(i)fill(sea,x-37,32,3,384);
      title(heading,x,99,562,63,amber,'900');fill(ivory,x,125,577,3);
      items.forEach(([name,cost],j)=>{
        const y=204+j*89;
        title(name,x,y,415,46,ivory,'500');title(cost,x+467,y,114,44);
      });
    });
  });
  for(const [i,text] of ['CROISSANT','BAGEL','SANDWICH','RÉCUPÉRATION','DÉCHETS','PLATEAUX'].entries()){
    cell('card'+i,(i%3)*512,736+Math.floor(i/3)*144,512,144,i<3?ivory:i===3?teal:ink,()=>{
      ctx.textAlign='center';title(text,256,96,452,66,i<3?ink:ivory);
      fill(i===3?sea:amber,18,122,476,6);
    });
  }
  cell('register',1536,736,512,288,ink,()=>{
    fill(teal,0,0,512,86);title('BIENVENUE',24,62,382,54);
    title('Café du Fleuve',33,174,451,65,amber,'italic bold');
    for(let i=0;i<5;i++)fill(i===4?amber:sea,32+i*92,215,80,39);
  });
  const rust='#c84a30',peach='#ffda8d',blue='#137494';
  function disc(c,x,y,r){
    ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.fillStyle=c;ctx.fill();
  }
  function surf(w,y,h){
    for(let i=0;i<80;i++){
      const x=(i*157)%w,v=y+(i*67)%h;
      fill([ivory,sea,ink][i%3],x,v,12+(i*31)%92,2+i%5);
    }
  }
  cell('perce',0,1024,512,768,peach,()=>{
    disc(rust,357,274,123);
    shape('#ff9b54',[0,299],[133,264],[302,380],[512,327],[512,473],[0,473]);
    fill(blue,0,438,512,330);surf(512,459,295);
    // The sea arch and the detached stack at the eastern end of the rock.
    shape('#913e2e',[0,234],[72,275],[264,341],[309,330],[362,346],[385,454],
      [348,451],[331,404],[310,402],[286,431],[285,469],[0,514]);
    shape(rust,[0,241],[263,343],[313,333],[340,385],[241,371],[182,385],[0,330]);
    shape(ink,[0,395],[97,422],[139,401],[283,447],[283,470],[0,517]);
    shape('#913e2e',[414,453],[428,328],[449,335],[468,451]);
    shape(ink,[414,453],[428,328],[435,346],[440,452]);
    for(let i=0;i<11;i++)fill('#713728',34+18*i,355+i*4,7,29+i%4*12);
    title('PERCÉ',23,147,466,148,ink,'900');
    fill(ink,0,663,512,105);title('G A S P É S I E',65,731,379,48,ivory);
    shape(ivory,[107,563],[181,463],[181,568]);
    shape(amber,[192,486],[238,566],[192,566]);
    shape(ink,[78,576],[260,576],[223,608],[113,608]);
  });
  cell('fjord',512,1024,1024,512,peach,()=>{
    disc(amber,739,192,151);
    shape('#e07944',[0,0],[311,145],[528,271],[654,177],[690,191],[1024,64],[1024,300],[0,300]);
    shape(blue,[0,108],[232,197],[501,281],[549,271],[684,249],[894,129],[1024,136],[1024,336],[0,336]);
    fill(sea,0,292,1024,220);surf(1024,298,201);
    shape(teal,[0,75],[310,266],[405,304],[0,360]);
    shape(teal,[1024,91],[827,211],[795,275],[673,321],[1024,351]);
    for(let i=0;i<41;i++){
      const x=1024-i*5,y=273+i*1.5,h=129+Math.sin(i*54)*33-i*2;
      shape(ink,[x-17,y],[x,y-h],[x+19,y]);
    }
    shape(ink,[0,338],[282,469],[378,512],[0,512]);
    shape(ink,[1024,266],[858,336],[762,512],[1024,512]);
    ctx.textAlign='center';title('SAGUENAY',485,116,771,111,ink,'900');
    title('L E   F J O R D',495,160,451,36,ink);
    // A whale sounding beyond the point.
    ctx.fillStyle=ink;ctx.beginPath();ctx.moveTo(521,431);
    ctx.bezierCurveTo(516,349,424,388,405,321);
    ctx.bezierCurveTo(483,315,524,324,544,347);
    ctx.bezierCurveTo(589,305,635,319,684,312);
    ctx.bezierCurveTo(673,376,574,359,567,431);
    ctx.fill();
    for(let j=0;j<5;j++)fill(ivory,458+29*(j%2),425+j*7,163-21*j,4);
  });
  cell('crest',1536,1024,512,512,teal,()=>beacon(256,256,229));
  cell('journal',512,1536,1024,512,'#f2e5c9',()=>{
    ctx.scale(2/3,1);
    title('Le Courrier du fleuve',31,109,1472,113,ink,'italic bold');
    fill(ink,33,131,1469,7);
    title('Les baleines sont de retour',31,209,1032,65,teal,'bold');
    for(let i=0;i<5;i++)for(let j=0;j<11;j++)
      fill('#5c6061',33+i*297,237+j*22,266-(i+j*7)%5*12,8);
    beacon(1362,314,149);
  });
  // Counter inlay. A cargo schooner makes the crossing past a small village.
  cell('river',0,1792,512,256,sea,()=>{
    disc(peach,366,106,77);
    shape(blue,[0,31],[171,109],[305,156],[444,94],[512,89],[512,256],[0,256]);
    fill(teal,0,165,512,91);surf(512,166,78);
    for(let i=0;i<9;i++){
      const x=11+i*23,y=128+Math.sin(i*37)*12;
      fill(ivory,x,y,19,158-y);shape(rust,[x-2,y],[x+10,y-13],[x+21,y]);
      fill(ink,x+7,y+5,6,8);
    }
    shape(ink,[0,152],[193,148],[251,176],[0,182]);
    shape(ivory,[251,158],[350,43],[350,155]);
    shape(amber,[361,65],[417,153],[361,153]);
    shape(ink,[232,163],[448,163],[412,191],[261,191]);
  });
  const map=new T.CanvasTexture(sheet);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  const mat=new T.MeshStandardMaterial({map,roughness:.46,emissiveMap:map,emissive:0xffffff,emissiveIntensity:.21});
  mat.name='ferry-cafe-signs';
  return {mat,uv};
}

// A pair of stitched, raked pads on each booth. The smaller dining
// chair uses the same frame of reference, +u facing its table.
function seat({draw,cub,k,twill,oak,brass,prints},{x,y,z,yaw,kind}){
  const bench=kind==='banquette',co=Math.round(Math.cos(yaw)),si=Math.round(Math.sin(yaw));
  const turn=(u,h,v)=>[u*co+v*si,h,v*co-u*si];
  const at=(u,h,v)=>[x+u*co+v*si,y+h,z+v*co-u*si];
  const block=(m,u,h,v,w,H,d)=>cub(m,...at(u,h,v),co?w:d,H,co?d:w);
  const half=bench?.805:.24,H=bench?1.17:.94;
  function pad(profile,welt,mid){
    const edge=h=>half-.022*Math.max(0,h-.5);
    const point=([u,h],s)=>at(u,h,s*(edge(h)-.018));
    const side=([u,h],s)=>at(u+.072*(mid[0]-u),h+.077*(mid[1]-h),s*edge(h));
    for(let i=0;i<profile.length;i++){
      const a=profile[i],b=profile[(i+1)%profile.length];
      const n=turn(b[1]-a[1],a[0]-b[0],0);
      draw.polygon(i===welt?k.cream:twill,[point(a,-1),point(b,-1),point(b,1),point(a,1)],n,i===0?.56:1);
      for(const s of [-1,1])
        draw.polygon(twill,[point(a,s),point(b,s),side(b,s),side(a,s)],turn(0,0,s),.93);
    }
    for(const s of [-1,1])
      draw.polygon(twill,profile.map(a=>side(a,s)),turn(0,0,s),.77);
  }
  const rear=bench?-.325:-.28,front=bench?.324:.282;
  pad([[-.19,.36],[front-.045,.36],[front,.397],[front-.004,.426],[front-.009,.439],
    [front-.042,.46],[-.108,.463],[-.19,.428]],3,[.052,.418]);
  pad([[-.234,.34],[-.099,.417],[-.137,.75],[rear+.138,H-.04],[rear+.127,H-.025],
    [rear+.101,H],[rear+.027,H],[rear,H-.034]],3,[-.19,.68]);
  if(bench){
    block(k.dark,0,0,0,.445,.098,1.466);
    block(k.navy,0,.098,0,.556,.241,1.55);
    block(k.metal,0,.339,0,.565,.021,1.565);
    for(const v of [-.56,-.28,0,.28,.56]){
      draw.beam(k.navy,at(-.098,.43,v),at(-.137,.75,v),.007);
      draw.beam(k.navy,at(-.137,.75,v),at(rear+.14,H-.043,v),.007);
    }
    for(const s of [-1,1]){
      oakBoard(draw,oak,...at(.017,.104,s*.769),co?.521:.029,.228,co?.029:.521);
      block(k.metal,.023,.341,s*.801,.53,.033,.026);
      draw.beam(k.metal,at(-.217,.37,s*.8),at(rear+.007,H-.061,s*.791),.026);
    }
  }else{
    block(k.dark,0,.337,0,.397,.029,.398);
    // Polished back rail ties the two tubes together.
    oakBoard(draw,oak,...at(-.253,.736,0),.047,.119,.428);
    for(const s of [-1,1])block(brass,-.277,.763,s*.158,.012,.056,.036);
    draw.polygon(prints.mat,[at(-.278,.748,-.047),at(-.278,.748,.047),
      at(-.278,.842,.047),at(-.278,.842,-.047)],turn(-1,0,0),1,prints.uv.crest);
    for(const s of [-1,1]){
      for(const n of [-1,1]){
        draw.beam(k.metal,at(n*.224,.03,s*.197),at(n*.181,.35,s*.176),.026);
        block(k.rubber,n*.224,0,s*.197,.039,.033,.039);
      }
      draw.beam(k.metal,at(-.212,.325,s*.158),at(-.274,.873,s*.158),.022);
    }
  }
}

export function drawLounge({G,T,draw,lids,cub,k,layout}) {
  const twill=loungeFinish(T,false),oak=loungeFinish(T,true),prints=cafePrints(T);
  const brass=new T.MeshStandardMaterial({name:'ferry-cafe-brass',color:0xe8af60,
    metalness:.61,roughness:.32,vertexColors:true});
  const lamp=new T.MeshBasicMaterial({color:0xffedb7});
  lamp.name='ferry-cafe-strip';
  function panel(id,x,y,z,w,h){
    const p=(u,v)=>[x,y+v,z+u];
    draw.polygon(prints.mat,[p(-w/2,0),p(w/2,0),p(w/2,h),p(-w/2,h)],[-1,0,0],1,prints.uv[id]);
  }
  function lathe(m,x,y,z,r,h,R=r,n=12){
    const point=(i,u,v)=>{
      const a=i*2*Math.PI/n;
      return [x+Math.cos(a)*u,y+v,z+Math.sin(a)*u];
    };
    const top=[];
    for(let i=0;i<n;i++){
      top.push(point(i,R,h));
      draw.polygon(m,[point(i,r,0),point(i+1,r,0),point(i+1,R,h),top[i]],
        [top[i][0]-x,0,top[i][2]-z]);
    }
    draw.polygon(m,top,[0,1,0]);
  }
  function cup(x,y,z){
    lathe(k.red,x,y,z,.032,.115,.046);
    lathe(k.white,x,y+.115,z,.049,.014,.045);
    lathe(k.cream,x,y+.03,z,.037,.042,.042);
    cub(k.dark,x-.024,y+.129,z,.009,.001,.024);
  }
  function croissant(x,y,z){
    // Folded layers taper and curl toward the tips of the crescent.
    const n=8;
    function point(i,j){
      const t=i/6-1,a=j*Math.PI/n,r=(.036-.029*t*t)*(i%2?1:.87);
      return [x+.019-.049*t*t+r*Math.cos(a),y+r*1.66*Math.sin(a),z+.085*t];
    }
    for(let i=0;i<12;i++)for(let j=0;j<n;j++)
      draw.polygon(oak,[point(i,j),point(i+1,j),point(i+1,j+1),point(i,j+1)],
        [0,1,0],i%2?1.07:1.54);
    for(const i of [0,12])
      draw.polygon(oak,Array.from({length:n+1},(_,j)=>point(i,j)),[0,0,i-6]);
  }
  function leaflet(id,x,y,z,w,d,angle){
    const pt=(u,v,h)=>[x+u*Math.cos(angle)-v*Math.sin(angle),y+h,z+u*Math.sin(angle)+v*Math.cos(angle)];
    const corners=h=>[pt(-w/2,d/2,h),pt(w/2,d/2,h),pt(w/2,-d/2,h),pt(-w/2,-d/2,h)];
    const bottom=corners(0),top=corners(.007);
    draw.polygon(prints.mat,top,[0,1,0],1,prints.uv[id]);
    for(let i=0;i<4;i++){
      const j=(i+1)%4;
      draw.polygon(k.cream,[bottom[i],bottom[j],top[j],top[i]],bottom[i].map((v,a)=>v-bottom[(i+2)%4][a]));
    }
  }
  let tableIndex=0;
  function table({x,y,z,w,h,d}){
    for(const s of [-.33,.33]){
      const X=x+(w>d?s:0),Z=z+(d>w?s:0);
      lathe(k.dark,X,y,Z,.151,.021,.139);
      lathe(k.steel,X,y+.021,Z,.067,.656,.047);
      lathe(brass,X,y+.049,Z,.071,.029,.069);
      lathe(k.steel,X,y+.677,Z,.047,.039,.134);
    }
    cub(k.metal,x,y+h-.052,z,w,.033,d);
    oakBoard(draw,oak,x,y+h-.019,z,w-.012,.019,d-.012,1.13);
    if(tableIndex%3!==0){
      const X=x+(w>d?.51:0),Z=z+(d>w?.51:0);
      cub(k.navy,X,y+h,Z,.183,.013,.132);
      cub(k.steel,X,y+h+.013,Z,.167,.125,.114);
      for(const s of [-1,1]){
        cub(brass,X+s*.076,y+h+.025,Z,.021,.095,.118);
        cub(k.navy,X,y+h+.032,Z+s*.057,.116,.082,.009);
        draw.polygon(prints.mat,[[-1,0],[1,0],[1,1],[-1,1]].map(([u,v])=>
          [X+s*u*.035,y+h+.038+v*.07,Z+s*.063]),[0,0,s],1,prints.uv.crest);
      }
      cub(k.dark,X,y+h+.138,Z,.122,.002,.03);
      const fold=(s,i)=>[X+s*.052,y+h+.139+i*.019,Z+s*i*.005];
      for(const s of [-1,1])
        draw.polygon(k.white,[fold(-1,0),fold(1,0),fold(1,2),fold(-1,3)],[0,0,s]);
    }
    if(tableIndex%4===1)cup(x-.18,y+h,z-.23);
    if(tableIndex%5===3){
      cub(k.navy,x,y+h,z,.372,.018,.26);
      lathe(k.cream,x+.05,y+h+.018,z,.087,.017,.11,20);
      croissant(x+.053,y+h+.035,z);
      cup(x-.11,y+h+.018,z+.046);
    }else if(tableIndex%3===0)
      leaflet('journal',x,y+h,z,.44,.239,tableIndex%2?1.46:-.14);
    else if(tableIndex%4===2)
      leaflet('perce',x-.09,y+h,z+.052,.156,.233,.36);
    tableIndex++;
  }
  const context={G,T,k,draw,lids,cub,panel,lathe,cup,twill,oak,brass,lamp,layout,prints,croissant};
  dressSaloon(context);
  for(const prop of layout.props){
    if(!prop.id.startsWith('cafe-')||prop.kind==='crate')continue;
    if(prop.kind==='banquette'||prop.kind==='cafe-chair')seat(context,prop);
    else if(prop.kind==='cafe-table')table(prop);
    else if(prop.kind==='planter')planter(context,prop);
    else galley(context,prop);
  }
}

function planter({T,k,draw,cub,oak},{x,y,z,w,h,d}){
  cub(k.dark,x,y,z,w-.12,.072,d-.082);
  oakBoard(draw,oak,x,y+.072,z,w-.038,h-.126,d-.038);
  cub(k.metal,x,y+h-.054,z,w,.054,d);
  cub(k.dark,x,y+h,z,w-.091,.006,d-.091);
  const leaf=new T.MeshStandardMaterial({color:0x598745,side:T.DoubleSide,roughness:.75,vertexColors:true});
  leaf.name='ferry-cafe-planter';
  for(let i=0;i<7;i++)for(let j=0;j<22;j++){
    const a=i+j*2.4,dx=Math.cos(a),dz=Math.sin(a),u=j/22;
    const X=x+(i-3)*.331,Z=z+.071*Math.sin(1.7*i);
    const point=(t,s)=>{
      const r=(.092+u*.228)*t*t,L=.034*Math.sin(t*Math.PI)*s;
      const H=(.51+.089*Math.sin(i*3.46)-.128*u)*Math.sin(t*(1.13+1.73*u));
      return [X+r*dx+L*dz,y+h+H,Z+r*dz-L*dx];
    };
    for(let step=0;step<4;step++){
      const t=step/4,T=t+.25;
      const blade=[point(t,-1),point(T,-1),point(T,1),point(t,1)];
      if(step===0)blade.pop();
      if(step===3)blade.splice(2,1);
      draw.polygon(leaf,blade,[dx,.1,dz],.49+t*.68+.24*Math.sin(a));
    }
  }
}

function galley({G,T,k,draw,cub,panel,lathe,cup,lamp,oak,brass,croissant},{kind,x,y,z,w,h,d}){
  const front=x-w/2;
  if(kind==='servery'){
    cub(k.dark,x,y,z,w-.12,.12,d-.13);
    oakBoard(draw,oak,x,y+.12,z,w-.116,h-.197,d-.052,.53);
    for(let i=-20;i<=20;i++)
      oakBoard(draw,oak,front+.042,y+.129,z+i*.124,.045,h-.248,.105,1.02+.16*Math.cos(i*31.1));
    cub(brass,front+.026,y+.145,z,.038,.037,d-.075);
    cub(lamp,front+.019,y+h-.151,z,.021,.021,d-.067);
    cub(k.navy,front+.009,y+.193,z,.028,.615,1.153);
    cub(brass,front-.007,y+.217,z,.013,.569,1.105);
    panel('river',front-.016,y+.236,z,1.061,.531);
    cub(k.navy,x,y+h-.132,z,w-.02,.058,d-.021);
    cub(k.metal,x,y+h-.074,z,w,.026,d);
    cub(k.cream,x,y+h-.048,z,w,.048,d);
    // Receipt printer, compact till and a customer-facing display.
    const Z=z+1.72;
    cub(k.dark,x,y+h,Z,.42,.083,.48);
    cub(k.steel,x,y+h+.083,Z,.105,.205,.091);
    cub(k.rubber,x-.031,y+h+.174,Z,.081,.244,.411);
    panel('register',x-.073,y+h+.186,Z,.388,.22);
    cub(k.white,x+.134,y+h,Z+.4,.168,.147,.208);
    cub(k.dark,x+.134,y+h+.147,Z+.4,.024,.005,.15);
    cub(k.white,x+.134,y+h+.152,Z+.4,.008,.036,.129);
    // Stack of trays and a pair of paper cups waiting for pickup.
    for(let i=0;i<8;i++)cub(i%2?k.steel:k.navy,x,y+h+.018*i,z+.78,.438,.018,.358);
    cup(x-.143,y+h,z+1.204);cup(x-.018,y+h,z+1.175);
  }else if(kind==='display-case'){
    const glass=new T.MeshStandardMaterial({color:0xbce3e2,metalness:.17,roughness:.17,
      transparent:true,opacity:.17,depthWrite:false,side:T.DoubleSide});
    glass.name='ferry-pastry-glass';
    cub(k.steel,x,y,z,w,.059,d);
    cub(k.dark,x,y+.059,z,w-.026,.012,d-.021);
    cub(k.metal,x,y+h-.056,z,w,.056,d);
    cub(lamp,x-.25,y+h-.064,z,.083,.01,d-.072);
    for(const s of [-1,1]){
      const Z=z+s*(d/2-.018);
      draw.beam(k.metal,[front,y,Z],[front+.109,y+h-.027,Z],.032);
      cub(k.metal,x+w/2-.023,y,Z,.042,h-.019,.035);
      draw.polygon(glass,[[front,y,Z],[x+w/2,y,Z],[x+w/2,y+h-.042,Z],[front+.103,y+h-.042,Z]],[0,0,s]);
    }
    draw.polygon(glass,[[front,y,z-d/2],[front,y,z+d/2],[front+.103,y+h-.032,z+d/2],
      [front+.103,y+h-.032,z-d/2]],[-1,0,0]);
    for(let i=0;i<3;i++){
      const Z=z+(i-1)*.886;
      cub(k.cream,x,y+.071,Z,.545,.021,.837);
      cub(k.dark,front-.021,y+.042,Z,.039,.104,.331);
      panel('card'+i,front-.042,y+.051,Z,.306,.085);
      for(const u of [-.106,.106])for(const v of [-.27,0,.27]){
        const a=x+u,b=y+.092,c=Z+v;
        if(i===0)croissant(a,b,c);
        else if(i===1){
          lathe(k.wood,a,b,c,.089,.037,.087);
          lathe(k.cream,a,b+.037,c,.089,.015);
          lathe(k.wood,a,b+.052,c,.087,.043,.065);
          lathe(k.dark,a,b+.095,c,.018,.002);
        }else{
          cub(k.wood,a,b,c,.152,.035,.193);
          cub(k.red,a,b+.035,c,.161,.016,.191);
          cub(k.cream,a,b+.051,c,.151,.015,.199);
          cub(k.wood,a,b+.066,c,.152,.035,.193);
        }
      }
    }
  }else if(kind==='galley'){
    cub(k.dark,x,y,z,w-.08,.099,d-.04);
    cub(k.steel,x,y+.099,z,w-.045,.778,d-.03);
    for(let i=0;i<8;i++){
      const Z=z+(i-3.5)*.64;
      cub(k.white,front+.023,y+.145,Z,.022,.7,.62);
      cub(k.metal,front-.002,y+.748,Z,.053,.026,.24);
    }
    cub(k.metal,x,y+.877,z,w,.071,d);
    cub(k.tile,x+.347,y+.948,z,.115,.628,d);
    oakBoard(draw,oak,x,y+1.571,z,w,1.026,d);
    panel('menu',front-.004,y+1.61,z,d-.12,.939);
    // A deep oak valance and a strip light over the back bar.
    cub(k.dark,x-.355,y+2.594,z,w+.71,.73,d);
    oakBoard(draw,oak,front-.706,y+2.625,z,.059,.684,d-.025);
    panel('marquee',front-.738,y+2.644,z,d-.069,.644);
    cub(lamp,x-.754,y+2.58,z,.076,.015,d-.135);
    for(const side of [-1,1]){
      const edge=z+side*(d/2-.026);
      cub(brass,front-.731,y+2.611,edge,.045,.721,.042);
      cub(brass,front,y+1.589,edge,.041,.98,.046);
    }
    for(const i of [-1,0,1]){
      const Z=z+i*1.665;
      cub(k.navy,front-.084,y+2.573,Z,.171,.032,1.331);
      cub(lamp,front-.114,y+2.562,Z,.066,.012,1.235);
    }
    // As in Dry Dock, the interior catalog owns the machine. Keep the
    // nameplate UVs but merge the common steel finishes with the ship.
    const machine=window.buildInteriorProp(G,{id:'espresso-machine'});
    machine.position.set(x,y+.948,z+.37);
    machine.rotation.y=-Math.PI/2;machine.scale.setScalar(1.34);
    const finishes={ink:k.rubber,charcoal:k.dark,ivory:k.cream,chrome:k.metal,leather:k.wood};
    draw.model(machine,m=>{
      const id=m.name.replace('interior-','');
      return finishes[id]||k[id]||m;
    });
    for(let i=0;i<3;i++){
      const Z=z-.1-i*.15;
      lathe(k.red,x,y+.948,Z,.033,.19+.05*i,.046);
      for(let j=0;j<4+i*2;j++)lathe(k.white,x,y+1.055+.025*j,Z,.045,.01,.046,8);
    }
    for(const s of [-1,1]){
      const Z=z+1.12+.21*s;
      for(let i=0;i<5+s;i++)lathe(k.cream,x,y+.948+.032*i,Z,.125,.033,.166);
    }
    // Sink and bent tap.
    cub(k.dark,x,y+.949,z-1.68,.4,.005,.861);
    cub(k.steel,x,y+.954,z-1.68,.347,.004,.804);
    const tap=[[.223,.947],[.223,1.218],[.158,1.281],[-.006,1.281],[-.062,1.194]];
    for(let i=1;i<tap.length;i++){
      const pt=([dx,h])=>[x+dx,y+h,z-1.68];
      draw.beam(k.metal,pt(tap[i-1]),pt(tap[i]),.032);
    }
  }else if(kind==='returns'){
    cub(k.dark,x,y,z,w-.084,.095,d-.07);
    cub(k.steel,x,y+.095,z,w-.03,h-.124,d);
    cub(k.metal,x,y+h-.029,z,w,.029,d);
    for(let i=0;i<3;i++){
      const Z=z+(i-1)*.679;
      cub(i===0?k.navy:k.dark,front+.008,y+.111,Z,.025,1.08,.656);
      cub(k.rubber,front-.008,y+.861,Z,.017,.239,.564);
      panel('card'+(i+3),front-.011,y+.63,Z,.547,.154);
      if(i===2)for(let j=0;j<4;j++)cub(k.metal,front-.008,y+.869+.057*j,Z,.045,.014,.563);
    }
  }
}
