
/* Original Village chart artwork. These recipes use source names/dimensions only
 * as geometry/UV identifiers. No source image is loaded, copied, or sampled.
 * Deliberately authored motifs replace the old charts; this is new artwork,
 * not recovered media or a claim of photogrammetry. */
const VILLAGE_DETAIL_RECIPE_NAMES=Object.freeze([
  'bStuccoPost','bStuccoWidePost','chestDrawers','fishBox','gryStuccoBrdr','mktFloor',
  'muralArc','muralLong','muralbStucco','oldRadio','painting1','painting2','painting4',
  'painting5','painting6','pileOlemons','pileOtomatoes','sheepKing','sideLight',
  'spadish','wBarrelSide','wBarrelTop','wdnDrawers','white','yellow'
]);
function villageDetailRecipe(name,dimensions){
  if(!VILLAGE_DETAIL_RECIPE_NAMES.includes(name))return null;
  if(!dimensions||dimensions.length!==2||!dimensions.every(v=>v>0))throw new Error('Village chart dimensions unavailable: '+name);
  const limit=/painting|mural|sheepKing/.test(name)?768:512,scale=limit/Math.max(...dimensions);
  const canvas=document.createElement('canvas');canvas.width=Math.max(8,Math.round(dimensions[0]*scale));canvas.height=Math.max(8,Math.round(dimensions[1]*scale));
  const c=canvas.getContext('2d'),W=canvas.width,H=canvas.height; c.scale(W,H);
  let seed=[...name].reduce((n,v)=>Math.imul(n,31)+v.charCodeAt(0),12345)>>>0;
  const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  const fill=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
  const line=(x1,y1,x2,y2,width,color)=>{c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke();};
  const ellipse=(x,y,rx,ry,color,rotation=0)=>{c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,rotation,0,Math.PI*2);c.fill();};
  const path=(points,color)=>{c.fillStyle=color;c.beginPath();points.forEach(([x,y],n)=>n?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill();};
  const frame=(x,y,w,h,width,outer='#584637',inner='#b69a66')=>{fill(x,y,w,h,outer);fill(x+width*.23,y+width*.23,w-width*.46,h-width*.46,inner);fill(x+width*.5,y+width*.5,w-width,h-width,'#796244');fill(x+width*.75,y+width*.75,w-width*1.5,h-width*1.5,'#d4bf92');};
  function pigment(base,amount=.025){fill(0,0,1,1,base);for(let n=0;n<3800;n++){const x=random(),y=random(),r=.001+random()*.006;ellipse(x,y,r,r*W/H,random()>.5?'rgba(245,229,197,'+amount+')':'rgba(38,29,20,'+amount+')');}}
  function timber(x,y,w,h,base='#8d6849',vertical=false,planks=6){
    fill(x,y,w,h,base);c.save();c.beginPath();c.rect(x,y,w,h);c.clip();
    const barrel=name==='wBarrelSide'||name==='wBarrelTop';
    // Board-scale oxidisation and edge grime follow the joinery, while a few
    // worn fibres and knots interrupt the grain at believable wood scales.
    for(let k=0;k<planks;k++){
      const a=k/planks,b=(k+1)/planks,g=vertical?c.createLinearGradient(x+w*a,0,x+w*b,0):c.createLinearGradient(0,y+h*a,0,y+h*b);
      g.addColorStop(0,barrel?'rgba(32,24,17,.11)':'rgba(32,24,17,.25)');g.addColorStop(.06,barrel?'rgba(218,185,133,.035)':'rgba(218,185,133,.09)');g.addColorStop(.5,random()>.5?(barrel?'rgba(212,180,123,.025)':'rgba(212,180,123,.05)'):(barrel?'rgba(35,28,20,.04)':'rgba(35,28,20,.09)'));g.addColorStop(.94,barrel?'rgba(42,32,19,.04)':'rgba(42,32,19,.09)');g.addColorStop(1,barrel?'rgba(22,19,14,.12)':'rgba(22,19,14,.22)');
      fill(vertical?x+w*a:x,vertical?y:y+h*a,vertical?w/planks:w,vertical?h:h/planks,g);
    }
    for(let n=0;n<230;n++){const a=random(),b=random(),alpha=barrel?.01+random()*.025:.025+random()*.055;c.strokeStyle='rgba(48,25,13,'+alpha+')';c.lineWidth=.0008+random()*.0015;c.beginPath();
      if(vertical){c.moveTo(x+w*a,y);c.bezierCurveTo(x+w*(a+.025),y+h*.35,x+w*(a-.02),y+h*.65,x+w*a,y+h);}
      else {c.moveTo(x,y+h*a);c.bezierCurveTo(x+w*.35,y+h*(a+.022),x+w*.65,y+h*(a-.018),x+w,y+h*a);}c.stroke();
      if(n%37===0)ellipse(x+w*b,y+h*a,vertical?.006:.022,vertical?.022:.006,'rgba(42,22,12,.12)');
    }
    for(let k=0;k<Math.max(2,planks);k++){const xx=x+w*(.08+random()*.84),yy=y+h*(.08+random()*.84);for(let ring=1;ring<5;ring++){c.strokeStyle='rgba(45,26,14,'+(.16-ring*.022)+')';c.lineWidth=.001;c.beginPath();c.ellipse(xx,yy,w*(vertical?.0035:.014)*ring,h*(vertical?.014:.0035)*ring,0,0,Math.PI*2);c.stroke();}}
    for(let k=0;k<65;k++){const xx=x+w*random(),yy=y+h*random(),len=.012+random()*.05;line(xx,yy,xx+(vertical?0:w*len),yy+(vertical?h*len:0),.0008+random()*.001,'rgba(218,185,137,'+(.035+random()*.085)+')');}
    for(let k=1;k<planks;k++){const q=k/planks;if(vertical){line(x+w*q,y,x+w*q,y+h,.003,'#4f3a2b');line(x+w*q+.003,y,x+w*q+.003,y+h,.0015,'#bd9671');}else{line(x,y+h*q,x+w,y+h*q,.004,'#4f3a2b');line(x,y+h*q+.004,x+w,y+h*q+.004,.0015,'#bd9671');}}
    c.restore();
  }
  function rivet(x,y,r=.008){ellipse(x,y,r,r*W/H,'#423c30');ellipse(x,y-r*.17,r*.65,r*.65*W/H,'#a89b77');line(x-r*.35,y,x+r*.35,y,.0015,'#534d3b');}
  function leaves(x,y,s=1){for(let j=0;j<5;j++){const a=j*Math.PI*.4-.3;ellipse(x+Math.cos(a)*.016*s,y+Math.sin(a)*.013*s,.023*s,.007*s,'#455938',a);}}
  function landscape(kind=0){
    // Soft painted landscape, made from explicit sky, hills, vegetation,
    // paths and buildings. Brush marks follow those forms, not white noise.
    if(kind===3){
      const wall=c.createLinearGradient(0,0,1,.8);wall.addColorStop(0,'#6f7965');wall.addColorStop(1,'#a19c76');fill(0,0,1,1,wall);
      fill(0,.67,1,.33,'#8e694e');path([[.18,.68],[.78,.65],[.92,1],[.08,1]],'#c7b99a');
      for(let k=0;k<80;k++){const y=.7+random()*.3;line(.16,y,.84,y,.001,'rgba(73,57,39,.09)');}
      const jug=c.createLinearGradient(.17,0,.52,0);jug.addColorStop(0,'#697c75');jug.addColorStop(.45,'#bdc5ab');jug.addColorStop(1,'#6a8077');
      ellipse(.32,.53,.13,.21,jug);fill(.278,.275,.084,.16,jug);ellipse(.32,.285,.053,.014,'#bec3a7');ellipse(.32,.285,.037,.008,'#4a635d');
      c.strokeStyle='#9ea993';c.lineWidth=.022;c.beginPath();c.ellipse(.44,.48,.055,.09,0,-Math.PI*.65,Math.PI*.7);c.stroke();
      ellipse(.61,.77,.25,.055,'#655447');ellipse(.61,.745,.25,.055,'#b39d73');ellipse(.61,.735,.21,.035,'#8c7753');
      for(let j=0;j<5;j++){const x=.45+j*.075,y=.70-(j%2)*.045,r=.055;const g=c.createRadialGradient(x-r*.3,y-r*.4,.002,x,y,r);g.addColorStop(0,'#d3c784');g.addColorStop(1,'#95934e');ellipse(x,y,r,r*.8,g,-.3);line(x,y-r*.75,x+.004,y-r*.95,.003,'#696044');}
      for(let j=0;j<18;j++){const x=.57+random()*.15,y=.83+random()*.06;ellipse(x,y,.015,.016,['#64784e','#85925d','#a2a06c'][j%3]);}
      line(.70,.39,.82,.72,.005,'#5a6043');for(let j=0;j<8;j++){const y=.41+j*.035,x=.71+j*.012;ellipse(x+(j%2?-.025:.024),y,.036,.009,'#738464',j%2?-.6:.6);}
      for(let j=0;j<450;j++){const x=random(),y=random();line(x,y,x+.008,y+.002,.001,'rgba(218,210,172,.055)');}
      return;
    }
    const sky=c.createLinearGradient(0,0,0,.62);sky.addColorStop(0,['#92b6bb','#b1b4c7','#b7c4b4','#91b0b8','#c5b9a0'][kind%5]);sky.addColorStop(1,'#dfd2ac');fill(0,0,1,1,sky);
    for(let j=0;j<9;j++)ellipse(.08+random()*.85,.08+random()*.24,.07+random()*.1,.014+random()*.025,'rgba(244,228,194,.25)');
    path([[0,.53],[.12,.44],[.24,.49],[.42,.31],[.62,.46],[.8,.36],[1,.48],[1,1],[0,1]],'#7c8d85');
    path([[0,.67],[.23,.54],[.43,.63],[.66,.48],[.86,.59],[1,.53],[1,1],[0,1]],'#6b7860');
    path([[0,.82],[.21,.7],[.45,.8],[.62,.65],[1,.74],[1,1],[0,1]],'#89905e');
    path([[.32,1],[.52,.66],[.56,.64],[.46,1]],'#c4b282');
    if(kind===1||kind===4){fill(0,.64,1,.36,'#738e8a');for(let j=0;j<90;j++){const x=random(),y=.65+random()*.35;line(x,y,Math.min(1,x+.025+random()*.08),y,.0015,['#bbc1a0','#526f72','#94aca3'][j%3]);}}
    for(let j=0;j<10;j++){const x=.1+j*.085,y=.55+(j%3)*.028,h=.035+random()*.04;fill(x,y,.045,h,'#cfba90');path([[x-.006,y],[x+.022,y-.02],[x+.052,y]],'#92604b');fill(x+.017,y+h*.4,.009,.018,'#5d6150');}
    if(kind===1||kind===4)path([[0,.93],[.2,.9],[.39,.97],[.7,.94],[1,.91],[1,1],[0,1]],'#7e8261');
    for(let j=0;j<8;j++){const x=.05+j*.135,y=kind===1||kind===4?.98+random()*.04:.65+random()*.15;line(x,y,x+.006,y-.12,.006,'#5a5841');for(let k=0;k<6;k++)ellipse(x+(random()-.5)*.07,y-.1+(random()-.5)*.07,.035,.022,['#4c6249','#677852','#7d865a'][k%3]);}
    if(kind===4){for(let j=0;j<3;j++){const x=.2+j*.25,y=.78+(j%2)*.1;path([[x-.08,y],[x+.08,y],[x+.04,y+.025],[x-.04,y+.025]],'#735245');line(x,y,x,y-.16,.003,'#584b3c');path([[x+.006,y-.15],[x+.006,y-.01],[x+.074,y-.02]],'#ded2ad');}}
    for(let j=0;j<700;j++){const x=random(),y=.52+random()*.48;line(x,y,x+.004+random()*.016,y+(random()-.5)*.005,.001,'rgba(220,209,159,.12)');}
  }
  function painting(x,y,w,h,kind){
    frame(x,y,w,h,.025);c.save();c.beginPath();c.rect(x+.022,y+.022,w-.044,h-.044);c.clip();c.translate(x+.023,y+.023);c.scale(w-.046,h-.046);landscape(kind);c.restore();
  }
  let description='',roughness=.88,metalness=0,heightCanvas=null,relief=0;
  if(name==='bStuccoPost'||name==='bStuccoWidePost'||name==='gryStuccoBrdr'){
    pigment(name==='gryStuccoBrdr'?'#aaa99a':'#c4ae87');const wide=name==='bStuccoWidePost',border=name==='gryStuccoBrdr';
    const y0=.69,y1=.78;fill(0,y0,1,y1-y0,'#bdb7a5');line(0,y0,1,y0,.009,'#eee1c1');line(0,y1,1,y1,.014,'#776d5b');line(0,.88,1,.88,.014,'#a4977c');
    if(!border){const columns=wide?[.25,.75]:[.5];for(const x of columns){fill(x-.12,0,.24,1,'#b8a486');fill(x-.10,0,.20,1,'#d2c0a1');for(let k=0;k<5;k++){const y=k*.21;line(x-.105,y,x+.105,y,.007,'#84745c');line(x-.096,y+.008,x+.095,y+.008,.003,'#e4d3b1');}fill(x-.145,.08,.29,.045,'#e0cdac');fill(x-.14,.89,.28,.05,'#9d8a70');}}
    description=border?'Lime-plaster frieze with two continuous stone courses':'Lime-plaster pilaster, ashlar joints, stone capital and plinth';
  }else if(name==='chestDrawers'||name==='wdnDrawers'){
    timber(0,0,1,1,name==='chestDrawers'?'#895439':'#927758',false,1);const cols=name==='chestDrawers'?2:1,rows=3;
    for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){const x=.025+col*.95/cols,y=.035+row*.93/rows,w=.95/cols-.012,h=.93/rows-.025;fill(x,y,w,h,'#3f2e23');timber(x+.009,y+.012,w-.018,h-.024,['#aa7956','#a57250','#af805a'][row],false,1);
      const edge=c.createLinearGradient(0,y,0,y+.032);edge.addColorStop(0,'rgba(215,177,126,.32)');edge.addColorStop(1,'rgba(215,177,126,0)');fill(x+.012,y+.012,w-.024,.028,edge);
      line(x+.015,y+h-.016,x+w-.015,y+h-.016,.006,'rgba(34,24,17,.46)');line(x+w-.012,y+.024,x+w-.012,y+h-.015,.004,'rgba(34,24,17,.3)');
      const hx=x+w*.5,hy=y+h*.53;ellipse(hx+.002,hy+.005,.019,.015,'rgba(22,18,13,.5)');ellipse(hx,hy,.017,.014,'#463b29');const brass=c.createRadialGradient(hx-.004,hy-.005,.001,hx,hy,.013);brass.addColorStop(0,'#d3bf8d');brass.addColorStop(.45,'#bba272');brass.addColorStop(1,'#756344');ellipse(hx,hy-.001,.012,.010,brass);line(hx-.003,hy-.005,hx+.003,hy-.005,.0015,'#e1d0a3');}
    description='Joinery-aligned walnut drawer fronts with brass escutcheons and horizontal grain';roughness=.74;
  }else if(name==='wBarrelSide'){
    timber(0,0,1,1,'#916d43',true,7);for(const y of [.08,.29,.72,.92]){const iron=c.createLinearGradient(0,y-.024,0,y+.024);iron.addColorStop(0,'#76786a');iron.addColorStop(.22,'#4d5147');iron.addColorStop(.8,'#393e35');iron.addColorStop(1,'#292d26');fill(0,y-.024,1,.048,iron);line(0,y-.024,1,y-.024,.002,'#a0a191');line(0,y+.028,1,y+.028,.007,'rgba(28,23,17,.26)');for(let j=0;j<70;j++)ellipse(random(),y+(random()-.5)*.038,.001+random()*.004,.001,'rgba(140,94,56,.28)');for(let j=0;j<7;j++)rivet((j+.5)/7,y,.0045);}
    description='Seamless oak staves with four forged iron hoops and rivet rows';roughness=.8;
  }else if(name==='wBarrelTop'){
    timber(0,0,1,1,'#9d7c52',false,6);c.strokeStyle='#4c4231';c.lineWidth=.055;c.beginPath();c.arc(.5,.5,.465,0,Math.PI*2);c.stroke();c.strokeStyle='#b7a27b';c.lineWidth=.012;c.beginPath();c.arc(.5,.5,.437,0,Math.PI*2);c.stroke();ellipse(.64,.57,.045,.045,'#725037');ellipse(.64,.57,.034,.034,'#b1905f');
    description='Quarter-sawn oak barrel head, concentric iron rim and offset wooden bung';roughness=.85;
  }else if(name==='mktFloor'){
    pigment('#a99f88');const n=6;for(let y=0;y<n;y++)for(let x=0;x<n;x++){const a=.005+x/n,b=.005+y/n,s=1/n-.01;fill(a,b,s,s,(x+y)%2?'#bab19a':'#8e8c76');line(a,b,a+s,b,.003,'#d4c9ab');for(let k=0;k<8;k++){const xx=a+random()*s,yy=b+random()*s;ellipse(xx,yy,.003,.002,'rgba(61,53,40,.12)');}}
    description='Worn six-course limestone and olive-grey market paving with narrow grout';roughness=.9;
  }else if(name==='fishBox'||name==='pileOlemons'||name==='pileOtomatoes'){
    timber(0,0,1,1,'#866744',true,5);fill(.035,.06,.93,.88,'#4d4c34');
    if(name==='fishBox')for(let row=0;row<4;row++)for(let col=0;col<3;col++){const x=.17+col*.31+(row%2)*.025+(random()-.5)*.028,y=.15+row*.21+(random()-.5)*.025;c.save();c.translate(x,y);c.rotate((row%2?.12:-.12)+(random()-.5)*.3);c.scale(.88+random()*.17,.88+random()*.17);ellipse(.006,.016,.15,.065,'rgba(18,29,25,.38)');const g=c.createLinearGradient(0,-.065,0,.065);g.addColorStop(0,'#3c595b');g.addColorStop(.27,'#718f8a');g.addColorStop(.57,'#c6cec0');g.addColorStop(.78,'#aab7a5');g.addColorStop(1,'#657d74');path([[-.12,0],[-.19,-.07],[-.19,.07]],'#748d84');ellipse(0,0,.145,.06,g);path([[-.03,-.045],[.015,-.083],[.055,-.041]],'#77908a');for(let k=0;k<4;k++)line(-.13,0,-.184,-.05+k*.032,.001,'#aec0ac');ellipse(.09,-.012,.011,.011,'#adb9a4');ellipse(.092,-.012,.006,.007,'#233a37');ellipse(.094,-.015,.002,.002,'#d6dfc9');line(.07,-.04,.05,.035,.003,'#56766f');for(let k=0;k<85;k++){const xx=-.11+random()*.18,yy=(random()-.5)*.075;if((xx/.145)**2+(yy/.06)**2<.85)line(xx,yy,xx+.006,yy+.002,.001,['rgba(224,229,208,.25)','rgba(41,72,64,.16)'][k%2]);}c.restore();}
    else {const lemon=name==='pileOlemons';for(let row=0;row<6;row++)for(let col=0;col<8;col++){const x=.08+col*.12+(row%2)*.04+(random()-.5)*.035,y=.10+row*.155+(random()-.5)*.037,r=.049+random()*.019;c.save();c.translate(x,y);c.rotate(random()*Math.PI);ellipse(.004,.009,r*1.06,r*.96,'rgba(33,37,20,.24)');const g=c.createRadialGradient(-r*.25,-r*.25,.004,0,0,r*1.2);g.addColorStop(0,lemon?'#ead47a':'#cf7853');g.addColorStop(.65,lemon?'#c6a943':'#ad4b37');g.addColorStop(1,lemon?'#8a7b36':'#75382d');ellipse(0,0,r*(lemon?1.2:1),r,g);if(lemon){ellipse(r,0,r*.19,r*.22,'#b79b40');for(let k=0;k<14;k++)ellipse((random()-.5)*r*1.4,(random()-.5)*r*1.3,.0015,.0015,'rgba(112,94,30,.18)');}else leaves(0,-r*.22,.5);c.restore();}}
    timber(0,0,1,.055,'#ae8e60',false,1);timber(0,.945,1,.055,'#95754b',false,1);timber(0,0,.035,1,'#80623f',true,1);timber(.965,0,.035,1,'#80623f',true,1);
    description=name==='fishBox'?'Timber fish tray with alternating silver-green fish and individually drawn fins':name==='pileOlemons'?'Market tray of individually drawn ochre lemons with citrus pores':'Market tray of individually drawn vermilion tomatoes with green calyces';roughness=.84;
  }else if(name==='oldRadio'){
    timber(0,0,1,1,'#62472f',true,1);frame(.055,.055,.89,.89,.027,'#3c3025','#aa8553');fill(.11,.105,.78,.61,'#3d3c2f');
    for(let y=.12;y<.7;y+=.012)line(.13,y,.87,y,.003,'#8b8263');for(let x=.13;x<.88;x+=.027)line(x,.12,x,.7,.002,'#5c624c');
    for(let x=.19;x<.9;x+=.15){fill(x-.027,.105,.054,.61,'#705034');line(x-.02,.11,x-.02,.70,.007,'#ad8856');}
    timber(.085,.735,.83,.187,'#806447',false,1);line(.11,.717,.89,.717,.009,'rgba(21,22,17,.6)');line(.11,.723,.89,.723,.003,'#b29865');
    fill(.22,.756,.56,.09,'#b6ac79');fill(.232,.766,.536,.062,'#282f28');fill(.24,.772,.52,.048,'#4e5b48');for(let j=0;j<16;j++)line(.255+j*.031,.778,.255+j*.031,.794+(j%4===0?.018:0),.002,'#cdc79e');line(.59,.773,.59,.817,.003,'#d59b66');
    for(const x of [.2,.8]){ellipse(x+.004,.904,.057,.039,'rgba(23,20,15,.5)');ellipse(x,.897,.055,.038,'#352f27');const brass=c.createRadialGradient(x-.012,.879,.001,x,.892,.045);brass.addColorStop(0,'#b19b6c');brass.addColorStop(.6,'#89774e');brass.addColorStop(1,'#554b32');ellipse(x,.892,.043,.029,brass);line(x,.868,x,.886,.004,'#d5bf88');}
    // Sediment lodges beneath the grille slats; short pale scratches are confined
    // to the handled lower cabinet instead of covering the whole chart.
    for(let k=0;k<85;k++){const x=.12+random()*.76,y=.12+random()*.58;line(x,y,x+.012,y,.001,'rgba(192,176,126,.13)');}for(let k=0;k<32;k++){const x=.08+random()*.84,y=.86+random()*.08;line(x,y,x+.006+random()*.02,y-.002,.001,'rgba(208,174,119,.19)');}
    description='Original walnut valve-radio cabinet, woven grille, brass tuning scale and two knobs';roughness=.68;
  }else if(name==='sideLight'){
    fill(0,0,1,1,'#9c8960');fill(.13,.06,.74,.88,'#514f40');const g=c.createLinearGradient(0,0,1,0);g.addColorStop(0,'#c6b887');g.addColorStop(.45,'#efe3b8');g.addColorStop(1,'#c9bb8d');fill(.24,.13,.52,.74,g);for(const y of [.18,.36,.54,.72,.84])line(.24,y,.76,y,.004,'#d2c594');for(const y of [.08,.9]){fill(.11,y,.78,.03,'#6b644e');rivet(.2,y+.015,.018);rivet(.8,y+.015,.018);}
    description='Warm frosted-glass wall lamp in an aged brass frame';roughness=.55;
  }else if(/^painting[12456]$/.test(name)){
    pigment('#806243');painting(.015,.012,.97,.976,{'painting1':0,'painting2':1,'painting4':2,'painting5':3,'painting6':4}[name]);description='Original framed painting: '+({'painting1':'olive groves','painting2':'mountain lake','painting4':'hill village','painting5':'ceramic jug, pears and grapes','painting6':'harbour sailboats'}[name]);roughness=.95;
  }else if(name.startsWith('mural')){
    pigment(name==='muralbStucco'?'#c8b28d':'#c0bca5');
    if(name==='muralArc'){
      c.save();c.beginPath();c.moveTo(.22,.94);c.lineTo(.22,.33);c.bezierCurveTo(.22,-.06,.78,-.06,.78,.33);c.lineTo(.78,.94);c.closePath();c.clip();c.translate(.21,.03);c.scale(.58,.91);landscape(0);c.restore();
      c.strokeStyle='#8a8169';c.lineWidth=.012;c.beginPath();c.moveTo(.22,.94);c.lineTo(.22,.33);c.bezierCurveTo(.22,-.06,.78,-.06,.78,.33);c.lineTo(.78,.94);c.stroke();
    }else if(name==='muralLong')painting(.025,.44,.95,.46,4);else painting(.19,.13,.62,.71,3);
    const bands=name==='muralbStucco'?[.91,.96]:[.38,.44,.95];for(const y of bands){line(0,y,1,y,.012,'#8c876f');line(0,y-.009,1,y-.009,.004,'#e2d6b7');}
    description='New '+(name==='muralArc'?'arched olive-grove fresco':name==='muralLong'?'panoramic harbour fresco':'still-life fresco')+' integrated into the native plaster-chart frame';roughness=.97;
  }else if(name==='sheepKing'){
    pigment('#724737');frame(.025,.025,.95,.95,.035,'#453b2e','#b29b61');fill(.075,.075,.85,.85,'#696d50');
    for(let j=0;j<8;j++){line(.1+j*.112,.09,.1+j*.112,.90,.007,'#92815a');for(let k=0;k<8;k++)ellipse(.1+j*.112,.12+k*.105,.008,.008,'#b7a06a');}
    path([[.22,.79],[.73,.79],[.82,.9],[.14,.9]],'#9c7750');for(const x of [.35,.64]){fill(x,.59,.035,.23,'#665a42');ellipse(x+.02,.825,.04,.018,'#403e31');}
    ellipse(.48,.56,.25,.19,'#c3bea0');for(let k=0;k<110;k++){const a=random()*Math.PI*2,r=Math.sqrt(random());ellipse(.48+Math.cos(a)*r*.235,.56+Math.sin(a)*r*.17,.022+random()*.015,.018+random()*.012,['#c9c4a7','#b4b296','#d8d1af'][k%3]);}
    ellipse(.73,.39,.074,.12,'#a7a88c',-.23);ellipse(.78,.37,.037,.075,'#a6a188',-.7);ellipse(.68,.31,.043,.03,'#aaa68a',-.4);ellipse(.753,.37,.008,.01,'#373c31');ellipse(.773,.47,.012,.006,'#686c56');
    path([[.43,.18],[.40,.10],[.46,.145],[.5,.08],[.54,.145],[.6,.10],[.57,.18]],'#c7aa64');fill(.43,.18,.14,.018,'#8e743f');
    description='Original wool-merchant tapestry: crowned sheep, woven olive field and burgundy/gold frame';roughness=.98;
  }else if(name==='spadish'){
    pigment('#b1aa94');frame(.07,.07,.86,.86,.025,'#5f6359','#999b86');
    const field=c.createLinearGradient(.13,.13,.87,.87);field.addColorStop(0,'#889085');field.addColorStop(.55,'#7c8479');field.addColorStop(1,'#68736c');fill(.13,.13,.74,.74,field);
    for(let k=0;k<950;k++){const x=.13+random()*.74,y=.13+random()*.74,r=.002+random()*.012;ellipse(x,y,r,r*(.4+random()*.8),random()>.5?'rgba(208,206,180,.055)':'rgba(36,52,45,.045)');}
    line(.132,.135,.865,.135,.008,'rgba(35,44,36,.35)');line(.135,.135,.135,.865,.006,'rgba(35,44,36,.25)');line(.138,.864,.865,.864,.004,'rgba(199,195,166,.35)');
    // The outline stays in precisely the same chart position. The relief is
    // carved shallowly: the bevel is shaded separately from the mottled face.
    const fleur=new Path2D();fleur.moveTo(.5,.18);fleur.bezierCurveTo(.32,.31,.42,.39,.46,.51);fleur.bezierCurveTo(.25,.28,.2,.45,.25,.55);fleur.bezierCurveTo(.35,.45,.38,.55,.44,.62);fleur.lineTo(.56,.62);fleur.bezierCurveTo(.62,.55,.65,.45,.75,.55);fleur.bezierCurveTo(.8,.45,.75,.28,.54,.51);fleur.bezierCurveTo(.58,.39,.68,.31,.5,.18);fleur.closePath();fleur.rect(.38,.61,.24,.055);fleur.moveTo(.46,.66);fleur.lineTo(.41,.79);fleur.lineTo(.5,.74);fleur.lineTo(.59,.79);fleur.lineTo(.54,.66);fleur.closePath();
    c.save();c.translate(.004,.006);c.fillStyle='rgba(41,49,40,.45)';c.fill(fleur);c.restore();
    const bevel=c.createLinearGradient(.28,.22,.74,.78);bevel.addColorStop(0,'#d8d2b9');bevel.addColorStop(.45,'#bcbca5');bevel.addColorStop(1,'#757e6e');c.fillStyle=bevel;c.fill(fleur);
    c.save();c.clip(fleur);const face=c.createLinearGradient(.3,.2,.7,.8);face.addColorStop(0,'#c4c4ad');face.addColorStop(.55,'#b4b8a1');face.addColorStop(1,'#a0aa97');c.fillStyle=face;c.fill(fleur);c.strokeStyle=bevel;c.lineWidth=.013;c.stroke(fleur);
    for(let k=0;k<480;k++){const x=.2+random()*.6,y=.17+random()*.64,r=.001+random()*.011;ellipse(x,y,r,r*.6,random()>.5?'rgba(228,220,188,.11)':'rgba(60,77,61,.10)');}
    for(let k=0;k<24;k++){const x=.23+random()*.55,y=.22+random()*.57;line(x,y,x+.008+random()*.023,y+.002,.0013,'rgba(232,220,188,.16)');}c.restore();
    // Small chips follow the recessed border; hairline mineral fractures are
    // sparse enough to remain subordinate to the fleur-de-lis silhouette.
    for(let k=0;k<80;k++){const q=.075+random()*.85,side=k%4,x=side<2?q:side===2?.083:.917,y=side<2?(side===0?.083:.917):q;ellipse(x,y,.001+random()*.004,.001+random()*.003,random()>.5?'#bab69f':'#747c6c');}
    for(const points of [[[.18,.17],[.195,.215],[.184,.245],[.205,.284]],[[.79,.71],[.768,.737],[.774,.758],[.753,.791]]]){c.strokeStyle='rgba(43,59,47,.21)';c.lineWidth=.0015;c.beginPath();points.forEach(([x,y],j)=>j?c.lineTo(x,y):c.moveTo(x,y));c.stroke();}
    for(const x of [.10,.90])for(const y of [.10,.90])rivet(x,y,.014);
    heightCanvas=document.createElement('canvas');heightCanvas.width=W;heightCanvas.height=H;const hc=heightCanvas.getContext('2d');hc.scale(W,H);hc.fillStyle='#858585';hc.fillRect(0,0,1,1);hc.fillStyle='#aaaaaa';hc.fillRect(.07,.07,.86,.86);hc.fillStyle='#6a6a6a';hc.fillRect(.13,.13,.74,.74);hc.filter='blur(1.5px)';hc.fillStyle='#cecece';hc.fill(fleur);hc.filter='none';relief=.008;
    description='Weathered shallow-carved limestone fleur-de-lis, worn bevels, mineral grain and slate-green recessed plaque; authored 8 mm bump range';roughness=.91;
  }else if(name==='white'||name==='yellow'){
    pigment(name==='white'?'#d5cfb8':'#bd9b48',.015);description=name==='white'?'Warm lime-white painted surface':'Muted ochre-yellow painted surface';roughness=.87;
  }
  if(['chestDrawers','wdnDrawers','wBarrelSide','wBarrelTop','oldRadio'].includes(name)){
    // Explicit joinery/hardware heights, independent of albedo colour. These
    // affect light only; source collision and all chart boundaries are intact.
    heightCanvas=document.createElement('canvas');heightCanvas.width=W;heightCanvas.height=H;const hc=heightCanvas.getContext('2d');hc.scale(W,H);hc.fillStyle='#757575';hc.fillRect(0,0,1,1);hc.filter='blur(1px)';
    const rect=(x,y,w,h,gray)=>{hc.fillStyle=gray;hc.fillRect(x,y,w,h);},disk=(x,y,rx,ry,gray)=>{hc.fillStyle=gray;hc.beginPath();hc.ellipse(x,y,rx,ry,0,0,Math.PI*2);hc.fill();};
    if(name==='chestDrawers'||name==='wdnDrawers'){
      const cols=name==='chestDrawers'?2:1;for(let row=0;row<3;row++)for(let col=0;col<cols;col++){const x=.025+col*.95/cols,y=.035+row*.93/3,w=.95/cols-.012,h=.93/3-.025;rect(x,y,w,h,'#393939');rect(x+.009,y+.012,w-.018,h-.024,'#929292');rect(x+.015,y+.020,w-.030,h-.040,'#b7b7b7');
        const hx=x+w*.5,hy=y+h*.53;disk(hx,hy,.019,.016,'#656565');const dome=hc.createRadialGradient(hx,hy,.002,hx,hy,.016);dome.addColorStop(0,'#f4f4f4');dome.addColorStop(.55,'#dfdfdf');dome.addColorStop(1,'#ababab');disk(hx,hy,.014,.012,dome);
      }relief=.007;
    }else if(name==='wBarrelSide'){
      for(let k=0;k<7;k++)rect(k/7+.003,0,1/7-.006,1,'#9c9c9c');for(const y of [.08,.29,.72,.92])rect(0,y-.024,1,.048,'#dedede');relief=.006;
    }else if(name==='wBarrelTop'){
      for(let k=0;k<6;k++)rect(0,k/6+.004,1,1/6-.008,'#9b9b9b');hc.strokeStyle='#d2d2d2';hc.lineWidth=.055;hc.beginPath();hc.arc(.5,.5,.465,0,Math.PI*2);hc.stroke();disk(.64,.57,.045,.045,'#bcbcbc');relief=.004;
    }else{
      rect(.055,.055,.89,.89,'#b1b1b1');rect(.11,.105,.78,.61,'#3c3c3c');hc.filter='none';for(let y=.12;y<.7;y+=.012)rect(.13,y,.74,.003,'#606060');for(let x=.13;x<.88;x+=.027)rect(x,.12,.0015,.58,'#4e4e4e');hc.filter='blur(1px)';
      for(let x=.19;x<.9;x+=.15){rect(x-.027,.105,.054,.61,'#8d8d8d');rect(x-.019,.11,.038,.60,'#bfbfbf');}rect(.22,.756,.56,.09,'#c0c0c0');rect(.232,.766,.536,.062,'#686868');rect(.24,.772,.52,.048,'#909090');
      for(const x of [.2,.8]){disk(x,.897,.057,.040,'#626262');const dome=hc.createRadialGradient(x,.892,.005,x,.892,.052);dome.addColorStop(0,'#ededed');dome.addColorStop(.55,'#d9d9d9');dome.addColorStop(1,'#9a9a9a');disk(x,.892,.048,.033,dome);}relief=.007;
    }
  }
  c.setTransform(1,0,0,1,0,0);
  // Sparse pigment/craft variation is subordinate to the explicit motifs.
  // This samples only the canvas just authored above, never archived media.
  const pixels=c.getImageData(0,0,W,H),data=pixels.data;
  const heightContext=heightCanvas?.getContext('2d'),heightPixels=heightContext?.getImageData(0,0,W,H),heights=heightPixels?.data;
  const clamp=(n,a=0,b=255)=>Math.max(a,Math.min(b,n)),smooth=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x);};
  const hash=(x,y,s)=>{let n=Math.imul(x+191,374761393)^Math.imul(y+379,668265263)^Math.imul(s+71,1274126177);n=Math.imul(n^(n>>>13),1274126177);return((n^(n>>>16))>>>0)/4294967296;};
  function field(u,v,nx,ny,s){const x=u*nx,y=v*ny,a=Math.floor(x),b=Math.floor(y),fx=smooth(0,1,x-a),fy=smooth(0,1,y-b),mix=(a,b,t)=>a+(b-a)*t;return mix(mix(hash(a,b,s),hash(a+1,b,s),fx),mix(hash(a,b+1,s),hash(a+1,b+1,s),fx),fy);}
  // Finish existing physical prop maps in place. Grain follows individual
  // boards, and the same latewood/check masks perturb their existing height.
  // The six existing linear height maps also carry absolute roughness in G;
  // bump reads R, so no extra texture or altered relief/alpha is required.
  // Hardware, grille, labels and ornaments remain outside the wood mask.
  for(let k=0;k<data.length;k+=4){
    const px=(k/4)%W,py=Math.floor(k/4/W),u=(px+.5)/W,v=(py+.5)/H,grain=(random()-.5)*3;
    let along=0,across=0,board=0,wood=false,iron=false,hardware=false,handled=0,hoopDistance=1;
    if(name==='chestDrawers'||name==='wdnDrawers'){
      const cols=name==='chestDrawers'?2:1,col=Math.min(cols-1,Math.floor((u-.025)/(.95/cols))),row=Math.floor((v-.035)/.31),x=.025+col*.95/cols,y=.035+row*.31,w=.95/cols-.012,h=.285;
      const handleDistance=Math.hypot((u-x-w*.5)/.017,(v-y-h*.53)/.014);hardware=col>=0&&row>=0&&row<3&&handleDistance<1;handled=1-smooth(1.1,3.5,handleDistance);
      if(col>=0&&row>=0&&row<3&&u>x+.02&&u<x+w-.02&&v>y+.022&&v<y+h-.022&&Math.hypot((u-x-w*.5)*W,(v-y-h*.53)*H)>W*.024){wood=true;along=(u-x)/w;across=(v-y)/h;board=row+col*3;}
    }else if(name==='wBarrelSide'){
      hoopDistance=Math.min(Math.abs(v-.08),Math.abs(v-.29),Math.abs(v-.72),Math.abs(v-.92));iron=hoopDistance<.023;wood=!iron;along=v;across=(u*7)%1;board=Math.floor(u*7);
    }else if(name==='wBarrelTop'){
      const radius=Math.hypot(u-.5,v-.5),bung=Math.hypot(u-.64,v-.57);wood=radius<.425&&bung>.047;iron=radius>.444&&radius<.486;along=u;across=(v*6)%1;board=Math.floor(v*6);
    }else if(name==='oldRadio'){
      const rib=Math.round((u-.19)/.15),x=.19+rib*.15;
      const knobDistance=Math.min(Math.hypot((u-.2)/.043,(v-.892)/.029),Math.hypot((u-.8)/.043,(v-.892)/.029));hardware=knobDistance<1;handled=1-smooth(1,2.3,knobDistance);
      wood=v>.12&&v<.70&&rib>=0&&rib<5&&Math.abs(u-x)<.019;along=v;across=(u-x+.019)/.038;board=rib;
      if(!wood&&(u<.05||u>.95||v<.05||v>.96)){wood=true;along=v;across=u;board=7;}
      if(u>.085&&u<.915&&v>.735&&v<.922&&!(u>.22&&u<.78&&v>.756&&v<.846)&&!hardware){wood=true;along=u;across=(v-.735)/.187;board=8;}
    }
    let delta=grain,dh=0,localRoughness=roughness-handled*.045;
    if(wood){
      const barrel=name==='wBarrelSide'||name==='wBarrelTop',s=board+name.length*19,cloud=field(across,along,4,3,s),fibres=field(across,along,barrel?56:32,3,s+7),bend=field(across,along,3,6,s+13);
      const ka=.2+hash(board,2,s)*.6,kb=.25+hash(board,6,s)*.5,dist=Math.hypot((along-ka)*2.7,(across-kb)*1.5),knot=(1-smooth(.07,.30,dist))*(hash(board,5,s)>.38?1:0);
      const wave=Math.sin((across*(barrel?13:11)+(bend-.5)*.8+knot*knot*.65)*Math.PI*2)*.5+.5,late=smooth(.58,.94,wave);
      const checks=smooth(.80,.93,fibres)*smooth(.42,.72,cloud),edge=1-smooth(.02,.12,Math.min(across,1-across));
      delta+=(cloud-.5)*(barrel?7:11)+(fibres-.5)*7-late*(barrel?4:10)-knot*9-checks*15+edge*2;
      dh+=(fibres-.5)*3-late*(barrel?1:2)-checks*5-knot*2;
      localRoughness+=(cloud-.5)*.05+late*.025+checks*.055+knot*.018-edge*.025;
      if(name==='wBarrelSide'){const contact=(1-smooth(.025,.055,hoopDistance))*smooth(.30,.7,cloud);delta-=contact*14;localRoughness+=contact*.04;}
    }else if(iron){
      const tarnish=smooth(.55,.78,field(u,v,25,8,91)),pit=smooth(.91,.98,hash(px,py,63))*tarnish;
      data[k]+=tarnish*5;data[k+2]-=tarnish*4;delta-=tarnish*5+pit*13;dh-=pit*5;
      localRoughness=.66+tarnish*.12+pit*.035;
      if(name==='wBarrelSide'){const edgeWear=(1-smooth(.001,.005,Math.abs(hoopDistance-.022)))*smooth(.30,.70,field(u,v,31,6,95));delta+=edgeWear*19;dh-=edgeWear*2;localRoughness-=edgeWear*.12;}
    }else if(name==='spadish'&&u>.14&&u<.86&&v>.14&&v<.86){
      const pore=smooth(.986,.999,hash(Math.floor(px/2),Math.floor(py/2),103)),mineral=field(u,v,18,18,101);
      delta+=(mineral-.5)*6-pore*12;dh+=(mineral-.5)*2-pore*4;
      // The raised carved face is slightly worn; recessed stone and pores
      // retain a dry diffuse response. This follows the authored silhouette.
      const carved=smooth(.55,.77,heights[k]/255);localRoughness=.93-carved*.055+(mineral-.5)*.025+pore*.025;
    }
    if(name==='oldRadio'&&!wood&&!hardware){if(u>.13&&u<.87&&v>.12&&v<.70)localRoughness=.94;else if(u>.24&&u<.76&&v>.772&&v<.820)localRoughness=.44;}
    if(hardware)localRoughness=.48;
    data[k]=clamp(data[k]+delta);data[k+1]=clamp(data[k+1]+delta);data[k+2]=clamp(data[k+2]+delta);
    if(heights&&dh){const value=clamp(heights[k]+dh);heights[k]=heights[k+1]=heights[k+2]=value;}
    if(heights)heights[k+1]=Math.round(clamp(localRoughness,.42,.97)*255);
  }
  c.putImageData(pixels,0,0);
  if(heightPixels){heightContext.setTransform(1,0,0,1,0,0);heightContext.filter='none';heightContext.putImageData(heightPixels,0,0);}
  return {canvas,heightCanvas,packedRoughness:!!heightCanvas,relief,roughness,metalness,description,recipe:'village-original-chart-v4/'+name,sourceImagesUsed:false};
}

export { villageDetailRecipe };
