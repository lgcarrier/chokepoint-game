// Overhead luminaires, light pools and the route destinations are all placed
// in the same metre frame as the portal cuts and station furniture.
function lighting({part,fixture}) {
  function strip(x,y,z,long=false,hue='light',drop=.17,gain=1) {
    const color={light:0xfff4db,cyan:0x81ddff,amber:0xffaf59}[hue];
    const housing=(mat,offset,length,h,width)=>part(mat,x,y-drop+offset,z,long?width:length,h,long?length:width);
    if(drop>.25)for(const s of [-1,1])
      part('dark',x+(long?0:s),y-drop/2,z+(long?s:0),.04,drop,.04);
    housing('dark',.065,2.66,.15,.43);
    housing('silver',-.017,2.57,.065,.39);
    for(const s of [-.09,.09])
      part(hue,x+(long?s:0),y-drop-.068,z+(long?0:s),long?.107:2.43,.055,long?2.43:.107);
    fixture(x,y-drop-.21,z,color,gain,long);
  }
  for(const [x0,x1,Z] of [[9,28,[28.7,34,39.3,44.6,49.6]],[32,63,[31.7,37.6]],[67,79,[27.7,33.3,38.8]]]){
    for(const z of Z){
      part('concrete',(x0+x1)/2,-.52,z+1.54,x1-x0+4,.24,.48);
      part('steel',(x0+x1)/2,-.49,z,x1-x0+4,.13,.102);
      for(const side of [-1,1])part('trim',(x0+x1)/2,-.633,z+1.54+side*.225,x1-x0+4,.064,.074);
      // Recessed return grilles alternate with the ceiling luminaires.
      for(let x=x0+2.9;x<x1;x+=5.8){
        part('silver',x,-.66,z+1.54,1.83,.053,.393);
        part('black',x,-.691,z+1.54,1.761,.019,.303);
        for(let k=-2;k<=2;k++)part('trim',x,-.709,z+1.54+k*.062,1.745,.019,.026);
      }
      for(let x=x0;x<=x1;x+=5.8)strip(x,-.4,z);
    }
  }
  for(const x of [58.6,64.5,70.5,76,81.8,88.5]){
    for(const side of [-.42,.42])part('steel',x+side,-1.38,61,.16,.4,33.98);
    part('concrete',x,-1.17,61,1.63,.338,34);
    for(const z of [47,53.9,60.8,67.7,74.6])
      strip(z===47&&x===81.8?83:x,-1.14,z,true,'light',1.24,.94);
  }
  for(const z of [46,57,68,76])part('concrete',74,-1.3,z,36,.52,.83);
  for(const x of [74,78])for(const z of [55,61,68])fixture(x,-6.1,z,0xf1faff,.57);
  for(const x of [18.5,25.5])for(const z of [65.5,72])strip(x,-5.2,z,true);
  for(const z of [70.3,76.1,81.4,86.5,91.5]){
    for(const x of [29.8,35.4,41,46.8])strip(x,-5,z,false,'cyan',.17,1.12);
    part('steel',38.5,-5.05,z,23,.092,.12);
  }
  for(const x of [52.2,57.1,62])strip(x,-5.2,83.4);
  for(const s of [-1,1]){
    part('trim',55,-5.325,83.4+s*1.705,10,.242,.288);
    part('teal',55,-5.446,83.4+s*1.68,10,.024,.205);
    for(let i=0;i<5;i++)part('silver',51+i*2,-5.345,83.4+s*1.705,.094,.272,.32);
  }

  for(const [x,z,Z] of [[21.5,52,63],[83,37.8,48.8],[47.5,42,52]]){
    // The last fixture above the east stairs is carried by the train hall.
    for(let i=0;i<(x===83?2:3);i++)strip(x,-.4,z+(Z-z)*(i+.5)/3,false,'light',.2+i*.78);
    strip(x,-.4,z-2.7);
  }
  strip(53.5,-.4,47.5,true,'light',1.26);
  strip(49,-.4,54.6,false,'light',2);
  strip(54,-.4,54.6,false,'light',2);
  strip(47.5,-.4,28.9);
  fixture(47.5,.35,24.5,0xffe4c3,.94);
}

function flights({part,layout,world,kit}) {
  for(const {id,x,X,z,Z,ya,yb} of layout.ramps) {
    if(id.startsWith('overpass'))continue;
    const a=Math.atan2(ya-yb,Z-z),run=Math.hypot(ya-yb,Z-z);
    const slope=(mat,u,lift,w,h)=>part(mat,u,(ya+yb)/2+lift,(z+Z)/2,w,h*Math.cos(a),run,a);
    for(const edge of [z-.12,Z+.12]){
      const y=edge<z?ya:yb;
      part('yellow',(x+X)/2,y+.008,edge,X-x,.015,.237);
      for(let j=-1;j<=1;j++)part('dark',(x+X)/2,y+.018,edge+j*.069,X-x,.006,.013);
    }
    // The platform side has a level base. Tile over the back of the stepped
    // kickplate so that it is visible only from inside the stairwell.
    if(id==='east')for(const side of [-1,1]){
      const u=(side<0?x:X)+side*.265;
      world.box(kit.tile,u-.02,yb,44,u+.02,-1,Z);
      part('trim',u+side*.028,yb+.175,(44+Z)/2,.02,.35,Z-44);
    }
    if(id==='mid'){
      for(const u of [x+.17,46.25,48.75,X-.17]){
        slope('dark',u,.47,.36,1.06);
        slope('silver',u,.53,.376,.84);
        slope('blue',u,.313,.39,.054);
        slope('rubber',u,1,.411,.128);
        for(const s of [-1,1]){
          slope('light',u+s*.196,.826,.018,.034);
          slope('yellow',u+s*.196,.143,.018,.04);
          for(let i=1;i<10;i++){
            const t=i/10;
            part('trim',u+s*.193,ya+(yb-ya)*t+.554,z+(Z-z)*t,.012,.395,.013);
          }
        }
        for(const end of [z,Z]){
          const y=end===z?ya:yb,dir=end===z?-1:1;
          part('steel',u,y+.42,end+dir*.22,.37,.84,.6);
          for(let j=0;j<=10;j++){
            const angle=Math.PI*j/20;
            part('rubber',u,y+.51+.48*Math.cos(angle),end+dir*(.16+.48*Math.sin(angle)),.398,.108,.111,dir*angle);
          }
          part('black',u,y+.475,end+dir*.643,.253,.202,.075);
          for(const s of [-1,1])part('cyan',u+s*.035,y+.47,end+dir*.686,.109,.028,.018,0,0,-s*.77);
        }
      }
    }else{
      for(const u of [x+.12,X-.12]){
        world.beam(kit.dark,[u,ya+.96,z],[u,yb+.96,Z],.044,.044,10);
        const dir=u<x+1?-1:1;
        // The colour line follows this flight's own slope and terminates
        // at the glass end of the pavilion, where there is no tile above.
        const start=id==='pavilion'?.41:0;
        const stripe=(mat,h,height,depth)=>part(mat,u+dir*(.12-depth),
          (ya+yb)/2+(yb-ya)*start/2+h,(z+Z)/2+(Z-z)*start/2,
          .025,height*Math.cos(a),run*(1-start),a);
        stripe(id==='west'?'#a64230':'blue',1.364,.167,.011);
        stripe('silver',1.245,.042,.019);
        stripe('dark',.631,.46,.01);
        stripe('amber',.825,.028,.026);
        for(let i=0;i<=8;i++){
          const t=i/8;
          part('steel',u+dir*.051,ya+(yb-ya)*t+.9,z+(Z-z)*t,.16,.078,.065);
        }
        for(let i=1;i<=4;i++){
          const t=(i-.5)/4;
          part('trim',u+dir*.081,ya+(yb-ya)*t+.539,z+(Z-z)*t,.047,.135,.327,a);
          part('light',u+dir*.05,ya+(yb-ya)*t+.539,z+(Z-z)*t,.023,.064,.232,a);
        }
      }
    }
  }
}

// Barrel lining tangential to the 3.4 m opening. Concentric ribs share
// the same section as the collision vault, leaving the walkway unobstructed.
function service({world,kit,part,fixture,layout,graphic}) {
  for(const points of layout.vault)world.face(kit.concrete,points,[0,-1,0]);
  for(let j=0;j<=10;j++){
    const x=27.15+j*2.865;
    for(let i=0;i<20;i++){
      const a=Math.PI*(i+.5)/20;
      part('dark',x,-6.9+1.665*Math.sin(a),64.7+1.665*Math.cos(a),.126,.083,.27,-a-Math.PI/2);
    }
    for(const z of [63.035,66.365])part('dark',x,-7.7,z,.126,1.6,.07);
    if(j%2===0){
      part('black',x,-5.41,64.7,1.36,.15,.46);
      part('amber',x,-5.52,64.7,1.26,.077,.28);
      for(let k=-2;k<=2;k++)part('dark',x+.22*k,-5.524,64.7,.023,.102,.314);
      fixture(x,-5.65,64.7,0xff922b,.82);
    }
  }
  for(const s of [-1,1]){
    const z=64.7+s*1.511;
    // Cable trays hug the vault. Their centreline stays behind the
    // existing handrail footprint at shoulder level.
    for(const offset of [-.09,0,.09])
      world.beam(kit[offset===0?'red':'rubber'],[27,-6.29+offset,z-s*.106],[56,-6.29+offset,z-s*.106],.039,.039,8);
    for(let k=0;k<11;k++){
      const x=27.15+k*2.865;
      part('steel',x,-6.29,z-s*.09,.088,.37,.207);
      part('silver',x,-6.29,z-s*.201,.145,.399,.041);
      part('silver',x,-8.479,z-s*.056,.08,.034,.334);
      if(k%3===1){
        part('trim',x,-6.942,z+s*.068,.687,.518,.229);
        part('steel',x,-6.942,z-s*.061,.643,.49,.072);
        graphic('warning',x,-6.942,z-s*.106,.462,.283,s>0?Math.PI:0);
      }
      for(const [y,r] of [[-7.28,.119],[-7.54,.088],[-7.82,.061]]){
        world.beam(kit.steel,[x-.07,y,z],[x+.07,y,z],r,r,10);
        for(const side of [-1,1])part('silver',x+side*.049,y,z-s*r,.02,.086,.025);
      }
    }
    part('trim',41.5,-8.492,z-s*.077,29,.014,.216);
    for(let j=0;j<3;j++)part('steel',41.5,-8.481,z-s*(.012+.063*j),29,.013,.023);
    for(const [y,material,r] of [[-7.54,'yellow',.063],[-7.28,'steel',.082],[-7.82,'red',.036]])
      world.beam(kit[material],[27,y,z],[56,y,z],r,r,12);
    for(const x of [27.09,55.91])for(const y of [-7.54,-7.28,-7.82])
      world.beam(kit.dark,[x,y,z],[x,y,z+s*.196],.094,.094,12);
    for(let x=27.15;x<56;x+=2.865)part('dark',x,-7.55,z+s*.08,.08,.81,.19);
    part('yellow',41.5,-8.495,64.7+s*1.21,29,.009,.054);
  }
}

function gates({layout,part,sign,world,kit,graphic}) {
  const closure=layout.boxes.find(b=>b.id==='closed-gates');
  const closedEnd=closure.max[0];
  for(const {kind,x,y,z,w,d} of layout.props){
    if(kind==='gate'){
      part('trim',x,y+.082,z,.61,.164,1.54);
      part('dark',x,y+1.132,z,.5,.069,1.4);
      part('blue',x,y+.54,z,.584,.64,1.25);
      for(const dir of [-1,1]){
        part('steel',x+dir*.31,y+.66,z,.037,.33,1.16);
        part('silver',x+dir*.331,y+.61,z,.046,.44,.061);
        part('trim',x+dir*.339,y+.77,z,.052,.09,1.15);
      }
      for(const side of [-1,1]){
        const end=z+side*.745;
        part('black',x,y+.83,end,.457,.412,.048);
        const closed=x<closedEnd;
        part('trim',x,y+1.179,z+side*.465,.3,.039,.278);
        part('yellow',x,y+1.199,z+side*.465,.24,.013,.213);
        part('dark',x,y+1.21,z+side*.465,.196,.012,.145);
        part(closed?'red':'cyan',x,y+1.218,z+side*.434,.116,.008,.032);
        part('silver',x,y+.563,end+side*.016,.38,.046,.039);
        for(const a of [-1,1]){
          part(closed?'#ff3c24':'#40ffbf',x+(closed?0:a*.052),y+.86,end+side*.033,
            closed?.264:.164,.049,.026,0,0,-a*.77);
          part('dark',x+a*.189,y+.32,end+side*.009,.012,.385,.026);
        }
      }
      if(x<closedEnd) {
        // The closed lanes have frosted rails and red stop bars on both sides.
        part('steel',x,y+1.46,z,.079,.59,.22);
        part('trim',x+1.25,y+.175,z,2.5,.35,.199);
        part('dark',x+1.25,y+1.75,z,2.5,.055,.202);
        for(const dir of [-1,1]){
          part('white',x+1.25,y+1.32,z+dir*.096,2.48,.156,.018);
          part('red',x+1.25,y+1.32,z+dir*.108,2.45,.081,.012);
        }
      } else for(const side of [-1,1])part('glass',x+side*.316,y+.71,z+.35,.064,.84,.64);
    }else if(kind==='booth'){
      const front=z+d/2;
      part('trim',x,y+.175,z,w+.038,.35,d+.038);
      part('white',x,y+.64,z,w+.01,.5,d+.012);
      part('steel',x,y+1.117,z,w+.18,.088,d+.23);
      for(let i=-2;i<=2;i++)part('silver',x+1.6*i,y+1.9,front,.092,1.64,.126);
      for(const u of [x-w/2,x+w/2])part('steel',u,y+1.9,z,.1,1.6,d+.11);
      for(const u of [x-2.4,x-.8,x+.8,x+2.4]){
        part('black',u,y+1.433,z+.52,.62,.432,.11);
        graphic('kiosk',u,y+1.433,z+.58,.579,.36,0,true);
        graphic('fares',u+.5,y+1.786,front+.025,.31,.47);
        part('steel',u,y+1.25,z+.437,.1,.25,.122);
        part('silver',u,y+1.177,front,.61,.044,.35);
        part('black',u,y+1.204,front,.545,.022,.23);
        world.beam(kit.steel,[u,y+1.81,front],[u,y+1.81,front+.052],.125,.125,18);
        for(let n=-2;n<=2;n++)part('dark',u,y+1.81+n*.03,front+.056,.151,.011,.01);
        part('blue',u,y+.722,front+.025,1.46,.389,.036);
        sign('42',u,y+.722,front+.046,.55,.31,0,'#155596');
      }
      part('dark',x,y+2.93,z,w+.13,.61,d+.14);
      part('light',x,y+2.604,front+.03,w,.048,.074);
      sign('BILLETS     /     TICKETS',x,y+2.93,front+.08,5.4,.5);
      for(const s of [-1,1])sign('BILLETS',x+s*(w/2+.071),y+2.93,z,1.4,.51,s*Math.PI/2);
    }else if(kind==='dispenser'){
      const front=z+d/2;
      part('trim',x,y+.175,z,1.02,.35,d+.02);
      part('silver',x,y+1.25,front,.916,1.575,.054);
      part('dark',x,y+1.515,front+.036,.76,.621,.047);
      graphic('kiosk',x,y+1.515,front+.066,.697,.474,0,true);
      part('black',x,y+1.893,front+.042,.781,.102,.08);
      part('light',x,y+1.87,front+.087,.691,.019,.017);
      part('dark',x,y+.697,front+.081,.703,.052,.119);
      part('white',x,y+.692,front+.107,.32,.02,.107);
      part('black',x,y+.702,front+.04,.64,.168,.055);
      for(let i=0;i<3;i++)part('dark',x-.176,y+.931+i*.08,front+.048,.249,.038,.061);
      part('yellow',x+.23,y+1.015,front+.061,.245,.18,.1);
      part('black',x+.23,y+1.015,front+.12,.19,.038,.034);
      part('cyan',x+.23,y+1.065,front+.116,.105,.011,.016);
      for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)
        part('black',x+.052+j*.031,y+1.016+i*.043,front+.036,.026,.029,.02);
    }else if(kind==='locker'){
      part('trim',x,y+.175,z,w+.04,.35,d+.04);
      for(let i=0;i<9;i++){
        const u=x+(i-4)*.59;
        part(i%3?'#627580':'#4f606d',u,y+1.315,z+.5,.567,1.9,.069);
        part('silver',u-.163,y+1.24,z+.544,.067,.218,.04);
        for(let j=0;j<5;j++)part('dark',u,y+1.88+j*.049,z+.539,.296,.019,.014);
        sign(String(i+1).padStart(2,'0'),u,y+1.73,z+.551,.166,.096,0,'#e2dfcd','#142438');
        for(const h of [.57,1.69])part('steel',u+.267,y+h,z+.545,.027,.135,.019);
      }
    }
  }
  for(const x of [52.5,55,57.5]){
    part('dark',x,-.76,34,1.28,.19,.27);
    for(const side of [-1,1])part('steel',x+.48*side,-.541,34,.037,.29,.037);
    part('cyan',x,-.846,34,1.067,.033,.214);
    for(const s of [-1,1])part('#48e8b1',x+s*.085,-.765,33.852,.215,.046,.035,0,0,s*.53);
  }
  part('steel',closedEnd,-3.12,34,.115,1.76,.223);
  part('black',closedEnd,-2.64,34,.194,.394,.263);
  for(const side of [-1,1])part('#46d497',closedEnd,-2.64,34+side*.14,.105,.21,.029);
  for(const x of [30.25,32.1,34,35.94,59.14,61.55,63.88]){
    part('steel',x,-3.27,34,.108,1.46,.205);
    part('trim',x,-3.87,34,.16,.26,.31);
  }
  for(const x of [33,61.5])part('steel',x,-2.522,34,x<40?6:5,.056,.144);
}

function island({layout,part,sign}) {
  const banks=layout.props.filter(p=>p.kind==='island').sort((a,b)=>a.z-b.z);
  const number=n=>String(n).padStart(2,'0');
  for(const [i,{x,y,z,w,h,d}] of banks.entries()){
    part('trim',x,y+.175,z,w+.06,.35,d);
    part('dark',x,y+h-.1,z,w+.075,.2,d);
    for(const side of [-1,1]){
      const face=x+side*w/2,yaw=side*Math.PI/2;
      // Reuse the same eight enamel number plates for the rows and doors.
      const plate=(n,u,v,offset,size)=>sign(number(n),face+side*offset,y+v,u,
        1.7*size,size,yaw,'#e2dfcd','#142438');
      sign('RANGÉE',face+side*.04,y+h-.1,z+side*.15,.78,.175,yaw);
      plate(2*i+(side>0?1:2),z-side*.39,h-.1,.04,.15);
      for(let j=0;j<8;j++){
        const u=z+side*(3.5-j)*d/8,latch=u+side*.171;
        part((i+j)%3?'#627580':'#4f606d',face+side*.012,y+1.265,u,.04,1.79,d/8-.024);
        for(let k=0;k<5;k++)part('dark',face+side*.035,y+1.846+k*.048,u,.009,.019,.296);
        plate(j+1,u,1.68,.035,.096);
        part('dark',face+side*.035,y+1.241,latch,.013,.235,.091);
        part('silver',face+side*.046,y+1.25,latch,.027,.192,.059);
        part('black',face+side*.06,y+1.307,latch,.007,.023,.022);
      }
      // The south end is set into the tiled return.
      if(i!==0||side>0)continue;
      const end=z+side*d/2;
      part('#4f606d',x,y+1.265,end+side*.011,w-.06,1.79,.029);
      for(const s of [-1,1])part('silver',x+s*(w/2-.025),y+1.265,end+side*.018,.043,1.81,.045);
      part('blue',x,y+1.688,end+side*.028,w-.105,.326,.02);
      sign('CONSIGNE',x,y+1.688,end+side*.041,.98,.232,side<0?Math.PI:0);
      for(let k=0;k<6;k++)part('dark',x,y+.59+k*.049,end+side*.028,.61,.021,.012);
    }
  }
}

function control({layout,part,sign,graphic,fixture}){
  function screen(x,y,z,w,h,id){
    part('black',x,y,z,w,h,.115);
    graphic('ops'+id,x,y,z+.061,w-.06,h-.059,0,true);
    part('cyan',x+w*.427,y-h*.5+.015,z+.062,.041,.014,.014);
    part('trim',x,y,z-.075,w*.46,h*.42,.07);
    for(let i=-2;i<3;i++)part('steel',x+w*i*.076,y,z-.116,.038,h*.34,.022);
  }
  for(const {kind,x,y,z,w} of layout.props) {
    if(kind==='desk'){
      part('silver',x,y+.878,z,w+.08,.084,1.418);
      for(const [i,u] of [x-1.44,x,x+1.44].entries()){
        screen(u,y+1.35,z,1.26,.68,(i+(x>40?1:0))%4);
        part('steel',u,y+1.115,z-.11,.148,.39,.142);
        part('trim',u,y+.933,z-.11,.408,.026,.27);
        part('black',u,y+.942,z+.465,.68,.043,.245);
        part('white',u+.452,y+.948,z+.456,.09,.058,.155);
        for(let j=-2;j<=2;j++){
          part('trim',u-.069,y+.967,z+.465+j*.043,.49,.017,.034);
          part('silver',u+.249,y+.97,z+.465+j*.043,.113,.015,.029);
        }
        for(let j=-3;j<=3;j++)
          part(j===0?'amber':j<0?'cyan':'dark',u+j*.077,y+.928,z+.22,.055,.019,.069);
        for(const side of [-1,1]){
          const front=z+side*.679;
          part('trim',u,y+.465,front,1.394,.683,.033);
          for(let j=0;j<4;j++)part('black',u,y+.268+j*.052,front+side*.019,1.14,.023,.018);
          part('steel',u,y+.647,front+side*.03,.284,.045,.077);
          part('teal',u,y+.807,front+side*.021,1.394,.045,.021);
        }
      }
      fixture(x,y+1.82,z+.18,0x68cbff,.29);
    }
    if(kind==='rack'){
      for(let i=0;i<5;i++){
        const u=x+(i-2)*.906;
        part('steel',u,y+1.31,z-.68,.866,2.5,.077);
        for(let j=0;j<12;j++){
          part('black',u,y+.253+j*.19,z-.729,.754,.154,.027);
          part(j%3?'cyan':'amber',u-.273,y+.25+j*.19,z-.75,.08,.039,.016);
          part('dark',u+.114,y+.25+j*.19,z-.755,.38,.069,.016);
        }
      }
    }
  }
  for(let i=-2;i<=2;i++)screen(41+i*2.7,-6.88,67.66,2.65,1.4,(i+2)%4);
  for(const x of [30.5,36,41.5,47]){
    part('dark',x,-5.59,93.09,.573,.726,.611);
    for(const dx of [-.29,.29])part('teal',x+dx,-5.59,93.09,.047,.726,.641);
  }
  for(const z of [73.4,84.9,91.5]){
    part('trim',38.5,-5.21,z,22.98,.265,.68);
    for(const s of [-1,1])part('silver',38.5,-5.31,z+s*.34,22.98,.079,.057);
    for(let i=0;i<10;i++)part('dark',28.15+2.3*i,-5.26,z,.061,.243,.739);
  }
  sign('42    CENTRE DE CONTRÔLE',41,-5.77,67.625,6.81,.61);
  sign('←   A    CONSIGNE',34.75,-5.78,67.62,4.14,.54,0,'#a12f21');
  sign('QUAIS    B   →',47.4,-5.78,67.62,3.85,.54,0,'#a12f21');
}

export function concourse(api) {
  lighting(api);flights(api);service(api);gates(api);island(api);control(api);
}
