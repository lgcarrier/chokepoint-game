(() => {
  const models=window.interiorModels;
  function board({box,cyl},w,h,finish){
    box('metal',w,h,.036,0,h/2,0,.009);
    box(finish,w-.025,h-.025,.011,0,h/2,.020,.004);
    for(const x of [-1,1])for(const y of [-1,1]){
      cyl('chrome',.005,.005,.002,x*(w/2-.010),h/2+y*(h/2-.010),.021,'z',12);
    }
  }
  models['dispatch-console']=({box,cyl,group,label,graphic,feet,slots,pull})=>{
    feet(1.54,.61,.043);
    for(const x of [-.665,.665]){
      box('navy',.297,.688,.685,x,.388,0,.023);
      box('ink',.252,.597,.012,x,.395,.344);
      box('enamel',.24,.581,.016,x,.395,.354);
      slots('charcoal',7,x,.171,.364,.014,.167,.005);pull(x,.612,.364,.093);
    }
    box('charcoal',1.661,.047,.788,0,.755,0,.017);
    box('teal',1.635,.02,.771,0,.789,0,.008);
    box('navy',1.61,.151,.211,0,.868,-.263,.015);
    group(0,.923,-.186,-.65,0,0,()=>{
      box('enamel',1.56,.205,.033,0,0,0,.014);
      for(let i=0;i<3;i++){
        const x=-.501+i*.497;
        box('ink',.426,.158,.012,x,0,.021);
        graphic(.391,.128,x,0,.028,(c,w,h)=>{
          c.fillStyle='#1e3839';c.fillRect(0,0,w,h);c.fillStyle='#aed4b3';c.font='bold 19px monospace';
          c.fillText(['BERTH STATUS','VESSEL TRAFFIC','GATE CONTROL'][i],16,27);
          for(let row=0;row<4;row++){
            c.font='14px monospace';c.fillText(['A 01','B 02','C 03','D 04'][row],17,55+row*26);
            c.fillStyle=row===2?'#d9b16c':'#7ca89c';c.fillRect(98,45+row*26,125+42*Math.sin(i+row),9);c.fillStyle='#aed4b3';
          }
        });
      }
    });
    box('rubber',.50,.009,.19,-.126,.804,.098);
    for(let i=0;i<6;i++)box(i===4?'amber':'charcoal',.026,.009,.033,.392+i*.043,.805,.159);
    label('HARBOR CONTROL   /   02',.294,.032,-.48,.754,.396);
  };
  models['radio-base']=({box,cyl,slots,label,group,tube})=>{
    for(const x of [-.092,.092])box('rubber',.03,.01,.116,x,.005,0);
    box('charcoal',.247,.095,.172,0,.055,-.002,.011);
    box('ink',.251,.098,.019,0,.056,.084,.008);
    for(let i=0;i<10;i++)box('charcoal',.005,.056,.005,-.111+i*.006,.058,.095);
    label('CH 16   156.800',.103,.028,.011,.071,.095,'#92bba2','#1e4137');
    for(let i=0;i<5;i++)box(i===4?'orange':'charcoal',.014,.012,.006,-.03+i*.02,.037,.097);
    for(const [x,y,r] of [[.091,.065,.021],[.092,.029,.009]]){
      cyl('metal',r+.002,r+.002,.004,x,y,.095,'z');
      cyl('charcoal',r,r,.015,x,y,.104,'z',16);
      box('ivory',.002,.007,.001,x,y+r*.52,.112,0);
    }
    group(.124,.041,0,0,Math.PI/2,0,()=>slots('ink',4,0,0,0,.009,.097,.003));
    const pts=[];for(let i=0;i<=150;i++){const t=i/150,a=t*24*Math.PI;pts.push([-.112-.055*Math.sin(Math.PI*t)+.005*Math.cos(a),.019+.005*Math.sin(a),.088-.117*t]);}
    tube('rubber',pts,.0028,175);
    box('ink',.035,.076,.026,-.131,.058,-.034,.012);
    for(let i=0;i<5;i++)box('charcoal',.022,.003,.003,-.131,.062+i*.006,-.02);
  };
  models['dispatch-mic']=({box,cyl,tube,oval,label})=>{
    box('rubber',.115,.009,.141,0,.0045,0,.004);
    box('enamel',.123,.032,.148,0,.024,0,.013);
    cyl('metal',.015,.019,.026,0,.052,-.034);
    const pts=[[0,.061,-.034],[0,.14,-.049],[0,.217,-.040],[0,.255,-.002],[0,.272,.049]];
    tube('charcoal',pts,.0075,48);
    for(let i=0;i<13;i++)cyl('metal',.008,.008,.002,0,.082+i*.006,-.038-i*.0008);
    oval('ink',.038,.035,.066,0,.274,.065);
    box('charcoal',.081,.009,.046,0,.043,.035);
    box('red',.008,.003,.008,-.044,.041,-.012);
    label('TALK',.046,.015,0,.048,.033,'#353936','#d6d5be',true);
  };
  models['shift-roster']=kit=>{
    const {graphic,box}=kit;board(kit,.91,.64,'ivory');
    graphic(.865,.584,0,.323,.026,(c,w,h)=>{
      c.fillStyle='#e5e1cc';c.fillRect(0,0,w,h);c.fillStyle='#3e5957';c.fillRect(0,0,w,55);
      c.fillStyle='#f1e9d1';c.font='bold 25px monospace';c.fillText('WATCH ROSTER',19,35);c.font='13px monospace';c.fillText('TERMINAL  /  04',348,32);
      const names=['M. ROY','L. TRAN','S. KHAN','J. REID','A. CHEN','D. COLE'];
      c.font='bold 12px monospace';c.fillStyle='#505c59';c.fillText('OPERATOR',16,78);
      for(let d=0;d<7;d++)c.fillText(['MON','TUE','WED','THU','FRI','SAT','SUN'][d],142+52*d,78);
      for(let r=0;r<6;r++){
        const y=95+r*39;c.fillStyle=r%2?'#d5d5c1':'#e8e4d0';c.fillRect(9,y,w-18,36);
        c.fillStyle='#344e4b';c.font='15px monospace';c.fillText(names[r],17,y+24);
        for(let d=0;d<7;d++){if((r+d)%4===0)continue;c.fillStyle=['#94ad9b','#c59d72','#8da6ad'][(r+d)%3];c.fillRect(141+d*52,y+5,42,25);c.fillStyle='#2e4542';c.font='12px monospace';c.fillText(['AM','PM','NT'][(r+d)%3],153+d*52,y+22);}
      }
    });
    box('metal',.22,.016,.052,.24,.019,.035);
    box('navy',.115,.011,.014,.24,.033,.045);
  };
  models['harbor-chart']=kit=>{
    const {graphic,cyl}=kit;board(kit,1.06,.738,'walnut');
    graphic(1.014,.695,0,.369,.026,(c,w,h)=>{
      c.fillStyle='#acc6bd';c.fillRect(0,0,w,h);
      const coast=[[0,45],[98,66],[130,106],[201,127],[223,167],[190,210],[117,222],[76,266],[0,292]];
      function line(points,color,width,fill){
        c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.strokeStyle=color;c.lineWidth=width;
        if(fill){c.fillStyle=fill;c.fill();}c.stroke();
      }
      for(let i=6;i>=1;i--)line(coast.map(([x,y])=>[x+i*8,y+i*3]),'#8caca7',1);
      line(coast,'#737f6e',2,'#ddcfaa');
      for(let i=0;i<5;i++){
        const x=73+i*21,y=87+i*9;line([[x,y],[x+26,y-22]],'#796e55',7);
        c.fillStyle='#55665d';c.font='9px monospace';c.fillText('B'+(i+1),x+22,y-26);
      }
      for(let i=0;i<12;i++){line([[i*47,0],[i*47,h]],'rgba(75,95,85,.29)',1);line([[0,i*43],[w,i*43]],'rgba(75,95,85,.29)',1);}
      c.setLineDash([7,5]);line([[486,287],[391,259],[301,227],[252,168],[190,113]],'#a26a4c',2);c.setLineDash([]);
      c.fillStyle='#334f4b';c.fillRect(0,0,w,33);c.fillStyle='#eee6d0';c.font='bold 18px monospace';c.fillText('OUTER HARBOR   /   BERTH PLAN',14,23);
      c.font='10px monospace';c.fillStyle='#4b6763';for(let i=0;i<35;i++){let x=236+(i*73)%256,y=56+(i*47)%228;c.fillText(String(9+(i*7)%27),x,y);}
      c.fillStyle='#ece2c5';c.fillRect(13,h-54,151,40);c.fillStyle='#47534a';c.font='11px monospace';c.fillText('SCALE   1 : 8 000',20,h-35);c.fillRect(20,h-24,91,3);
      line([[469,100],[469,57],[461,74],[469,70],[477,75],[469,57]],'#425c55',2);
    });
    for(const [x,y] of [[-.14,.41],[-.04,.33],[.16,.24]])cyl('red',.008,.01,.01,x,y,.033,'z');
  };
  models['key-cabinet']=({box,cyl,tube,label,group})=>{
    box('teal',.40,.465,.064,0,.233,0,.012);box('sand',.371,.435,.009,0,.233,.034);
    for(let row=0;row<3;row++)for(let col=0;col<5;col++){
      const x=-.142+col*.071,y=.365-row*.125;
      box('metal',.061,.016,.013,x,y,.045);cyl('chrome',.005,.005,.027,x,y-.006,.059,'z');
      if((col+row)%4===1)continue;
      tube('metal',[[x,y,.069],[x-.008,y-.011,.070],[x,y-.019,.07],[x+.008,y-.011,.07],[x,y,.069]],.0016);
      cyl('metal',.007,.007,.004,x-.006,y-.024,.067,'z');box('metal',.005,.027,.005,x-.006,y-.041,.067);
      box('metal',.008,.005,.004,x-.003,y-.051,.067);
      box(['orange','navy','teal'][(row+col)%3],.024,.039,.004,x+.012,y-.04,.071,.002);
    }
    // A partly open framed door exposes the hook board and has a real hinge axis.
    group(-.194,0,.043,0,-1.11,0,()=>{
      box('teal',.017,.451,.017,.009,.234,0);box('teal',.017,.451,.017,.382,.234,0);
      for(const y of [.02,.448])box('teal',.382,.023,.017,.193,y,0);
      box('glass',.36,.41,.004,.195,.234,0);
      cyl('chrome',.011,.011,.018,.376,.232,.01,'z');
      label('KEY CONTROL',.193,.031,.195,.406,.004);
    });
  };
  models['time-clock']=({box,cyl,label,graphic})=>{
    box('navy',.228,.314,.099,0,.157,0,.021);box('enamel',.220,.301,.032,0,.157,.053,.014);
    cyl('chrome',.084,.084,.012,0,.209,.072,'z',48);
    graphic(.154,.154,0,.209,.079,(c,w,h)=>{
      c.clearRect(0,0,w,h);c.translate(w/2,h/2);c.fillStyle='#e4e0c9';c.beginPath();c.arc(0,0,w*.498,0,Math.PI*2);c.fill();c.fillStyle='#374749';
      for(let i=0;i<60;i++){c.save();c.rotate(i*Math.PI/30);c.fillStyle='#374749';c.fillRect(-2,-w*.47,4,i%5?9:19);c.restore();}
      c.textAlign='center';c.textBaseline='middle';c.font='bold 52px sans-serif';
      for(let i=1;i<=12;i++){const a=i*Math.PI/6;c.fillText(String(i),Math.sin(a)*w*.337,-Math.cos(a)*w*.337);}
      for(const [a,l,weight] of [[-1.04,.23,13],[1.45,.36,8]]){c.save();c.rotate(a);c.fillRect(-weight/2,-w*l,weight,w*l+12);c.restore();}
      c.fillStyle='#a35143';c.fillRect(-3,-w*.39,6,w*.45);
    }).material.transparent=true;
    label('TIME RECORDER',.14,.021,0,.099,.07);
    box('ink',.137,.012,.009,0,.06,.072);
    box('metal',.146,.011,.042,0,.049,.088);
    box('paper',.094,.073,.003,0,.328,0,0);
    label('042  /  WED',.084,.018,0,.348,.002,'#e4d5b3','#775446');
  };
  models['time-card-rack']=({box,label})=>{
    box('enamel',.272,.594,.047,0,.297,0,.009);
    for(let i=0;i<8;i++){
      const y=.05+i*.066;
      if(i!==2&&i!==6){
        box('kraft',.197,.074,.006,.018,y+.046,.028,.002);
        label(['H. MARTIN','A. RIVAS','','T. LEUNG','R. PIKE','S. MOORE','','E. WONG'][i],.163,.025,.018,y+.067,.032,'#d9c6a0','#514d43');
      }
      box('teal',.238,.047,.016,0,y,.035,.005);
      label(String(i+1).padStart(2,'0'),.034,.020,-.092,y,.044,'#405954');
      box('metal',.233,.006,.017,0,y+.025,.036);
    }
  };
  models['plan-chest']=({box,cyl,pull,label})=>{
    box('charcoal',1.06,.085,.707,0,.0425,0);
    box('enamel',1.13,.708,.765,0,.427,0,.017);
    box('oak',1.15,.032,.781,0,.791,0,.008);
    for(let i=0;i<6;i++){
      const y=.15+i*.108;
      box('ink',1.077,.103,.012,0,y,.384);
      box('teal',1.064,.095,.018,0,y,.395);
      for(const x of [-.353,.353])pull(x,y,.404,.119);
      box('metal',.152,.047,.005,0,y,.406);
      label('PLAN  '+String(i+1).padStart(2,'0'),.127,.031,0,y,.410,'#d9d4bc','#494d46');
    }
    cyl('chrome',.008,.008,.006,.508,.744,.399,'z');
  };
  models['manifest-pigeonholes']=({box,label})=>{
    box('navy',.90,1.06,.365,0,.53,0,.012);box('ink',.861,.956,.009,0,.55,.185);
    for(const x of [-.437,-.145,.145,.437])box('enamel',.013,.951,.26,x,.55,.12);
    for(let r=0;r<6;r++){
      const y=.084+r*.187;
      box('enamel',.879,.016,.289,0,y,.115);
      for(let col=0;col<3;col++){
        const x=-.292+col*.292;
        if((r+col)%3!==0&&r<5){
          for(let n=0;n<3+(col%2);n++)box(n%2?'paper':'kraft',.227,.008,.201,x+n*.002,y+.012+n*.008,.17,.002).rotation.y=.022*Math.sin(r+col+n);
        }
        label(String.fromCharCode(65+col)+(r+1),.078,.02,x,y,.262,'#d5ceb3','#3b504d');
      }
    }
    label('INBOUND MANIFESTS',.333,.035,0,1.038,.184);
  };
  models['label-printer']=({box,cyl,graphic,label})=>{
    box('ink',.182,.052,.231,0,.026,0,.02);
    box('enamel',.18,.097,.215,0,.093,-.003,.025);
    box('charcoal',.157,.071,.182,0,.132,-.006,.029);
    box('display',.069,.004,.077,0,.168,-.023,.001);
    cyl('amber',.009,.009,.004,.061,.139,.053);
    box('ink',.14,.014,.008,0,.069,.108);
    box('paper',.103,.002,.089,0,.066,.149,0);
    graphic(.089,.065,0,.0672,.15,(c,w,h)=>{
      c.fillStyle='#ece7d2';c.fillRect(0,0,w,h);c.fillStyle='#333c39';c.font='bold 41px monospace';c.fillText('CARGO / 019',24,57);
      let x=27;for(let i=0;i<61;i++){const b=2+(i*7%8);c.fillRect(x,83,b,h*.50);x+=b+2;}
      c.font='24px monospace';c.fillText('019  031  772',24,h-28);
    },true);
    label('THERMAL  /  4',.082,.015,0,.036,.116);
  };
  models['handheld-scanner']=({box,group,cyl,label})=>{
    box('rubber',.113,.014,.135,0,.007,0,.006);
    box('charcoal',.119,.051,.138,0,.036,0,.019);
    box('ink',.076,.012,.087,0,.064,-.009);
    for(const x of [-.042,.042])box('teal',.022,.051,.085,x,.073,-.012,.01);
    group(0,.071,-.009,-.25,0,0,()=>{
      box('charcoal',.051,.139,.046,0,.068,0,.018);
      for(let i=0;i<5;i++)box('rubber',.048,.004,.007,0,.036+i*.014,.021);
      box('orange',.025,.032,.017,0,.121,.028,.007);
      box('ink',.084,.056,.121,0,.166,.015,.022);
      box('orange',.081,.047,.026,0,.169,.069,.012);
      box('display',.059,.024,.007,0,.17,.083,.003);
      box('red',.039,.002,.001,0,.17,.087,0);
    });
    label('SCAN',.04,.012,0,.037,.070);
  };
  models['safety-locker']=({box,cyl,rod,oval,group,slots,label})=>{
    for(const x of [-.209,.209])for(const z of [-.169,.169])box('charcoal',.05,.087,.05,x,.0435,z);
    box('enamel',.517,1.61,.408,0,.888,0,.014);box('ink',.468,1.516,.012,0,.887,.208);
    box('teal',.441,1.482,.009,0,.885,.216);
    for(const x of [-.235,.235])box('enamel',.016,1.52,.155,x,.886,.268);
    for(const y of [.144,1.247,1.634])box('enamel',.473,.019,.155,0,y,.267);
    rod('metal',[-.221,1.167,.258],[.221,1.167,.258],.009);
    // A hanging reflective vest and a brimmed helmet make the contents legible.
    for(const x of [-.061,.061]){
      box('orange',.109,.42,.025,x,.881,.275,.01);
      box('amber',.035,.238,.004,x,1.012,.291);
      for(const y of [.756,.808])box('paper',.107,.018,.004,x,y,.291);
    }
    rod('metal',[-.118,1.073,.27],[0,1.139,.27],.005);rod('metal', [0,1.139,.27],[.118,1.073,.27],.005);
    oval('amber',.193,.127,.148,0,1.329,.261);oval('amber',.223,.019,.177,0,1.28,.271);
    group(-.248,0,.347,0,-1.025,0,()=>{
      box('enamel',.485,1.53,.023,.242,.892,0,.01);
      for(const y of [.214,1.455]) slots('charcoal',5,.244,y,.013,.023,.217,.007);
      label('PPE  /  04',.194,.053,.242,1.312,.013,'#dbb263','#38433e');
      box('ink',.041,.126,.012,.428,.857,.017);box('chrome',.013,.084,.019,.426,.856,.029);
    });
  };
})();
