// Construction dimensions follow the desk, drawer hardware and gas lift in cp-office.js.
(() => {
  const models=window.interiorModels;
  models['pedestal-desk']=({box,rod,pull,feet,cyl})=>{
    box('oak',1.55,.038,.78,0,.756,0,.009);
    box('walnut',1.54,.018,.77,0,.73,0);
    box('oak',1.38,.34,.022,0,.52,-.33);
    for(const z of [-.29,.29]) box('charcoal',.042,.70,.042,-.68,.37,z);
    rod('metal',[-.68,.19,-.29],[-.68,.19,.29],.013);
    box('sand',.42,.68,.65,.485,.38,0,.012);
    for(const [y,h] of [[.20,.24],[.419,.18],[.615,.18]]) {
      box('ivory',.396,h,.021,.485,y,.333);
      pull(.485,y+.04,.344);
    }
    cyl('metal',.012,.012,.006,.64,.66,.349,'z');
    feet(1.36,.58,.045);
    cyl('ink',.035,.035,.003,-.48,.776,-.25);
  };
  models['cubicle-partition']=({box,cyl,graphic})=>{
    box('metal',1.55,1.43,.066,0,.765,0,.017);
    for(const side of [-1,1]){
      box('felt',1.497,1.25,.013,0,.82,side*.038,.009);
      box('charcoal',1.49,.075,.012,0,.132,side*.039);
      box('metal',.26,.021,.28,side*.59,.064,0);
      cyl('rubber',.03,.035,.053,side*.59,.0265,.085);
      cyl('rubber',.03,.035,.053,side*.59,.0265,-.085);
    }
    box('paper',.215,.27,.003,-.40,1.08,.047,0).rotation.z=.06;
    graphic(.178,.205,-.40,1.08,.05,(c,w,h)=>{
      c.fillStyle='#f0ebd5';c.fillRect(0,0,w,h);c.fillStyle='#657d80';c.fillRect(32,40,w-64,28);
      for(let i=0;i<7;i++)c.fillRect(32,114+i*40,w*(.5+.2*Math.sin(i)),5);
    });
    cyl('red',.011,.011,.01,-.40,1.20,.053,'z');
  };
  models['swivel-chair']=({box,rod,cyl,oval})=>{
    // Five-star base, gas cylinder and castors use the existing operations chair dimensions.
    for(let k=0;k<5;k++){
      const a=k*Math.PI*2/5,x=.29*Math.cos(a),z=.29*Math.sin(a);
      rod('charcoal',[0,.12,0],[x,.075,z],.022);
      for(const dx of [-.019,.019]) cyl('rubber',.037,.037,.019,x+dx,.037,z,'x');
    }
    cyl('chrome',.027,.027,.30,0,.265,0);cyl('charcoal',.051,.051,.15,0,.17,0);
    box('ink',.46,.052,.44,0,.423,0,.024);
    box('wool',.474,.079,.452,0,.465,0,.038);
    rod('charcoal',[0,.415,-.17],[0,.81,-.23],.024);
    box('charcoal',.423,.395,.06,0,.755,-.22,.029).rotation.x=-.10;
    box('wool',.425,.393,.077,0,.757,-.192,.038).rotation.x=-.10;
    for(const x of [-.265,.265]){
      rod('charcoal',[x*.69,.406,0],[x,.64,0],.017);
      box('rubber',.063,.035,.225,x,.65,0,.017);
    }
    rod('metal',[.1,.40,.02],[.245,.37,.05],.008);
    oval('ink',.065,.023,.03,.25,.37,.05);
  };
  models['crt-monitor']=({box,cyl,oval,slots,label,graphic,group})=>{
    box('sand',.291,.029,.25,0,.0145,.01,.013); cyl('putty',.11,.12,.057,0,.053,0);
    box('sand',.38,.296,.21,0,.236,-.13,.041);
    box('putty',.421,.353,.23,0,.247,.003,.034);
    box('ivory',.435,.359,.068,0,.25,.129,.027);
    box('charcoal',.371,.282,.02,0,.262,.165,.009);
    oval('display',.372,.284,.043,0,.264,.162);
    graphic(.322,.222,0,.263,.185,(c,w,h)=>{
      c.fillStyle='#223738';c.fillRect(0,0,w,h);
      c.fillStyle='#8cbfa5';c.font='18px monospace';
      ['OFFICE SYSTEM  4.2','', 'C:> DIRECTORY','  ACCOUNTS     <DIR>','  ARCHIVE      <DIR>','  FORMS        <DIR>','','C:> _'].forEach((s,i)=>c.fillText(s,18,32+i*31));
      c.fillStyle='rgba(0,0,0,.13)';for(let y=0;y<h;y+=4)c.fillRect(0,y,w,1);
    });
    label('VISION 14',.072,.012,-.116,.10,.164,'#c7bea3','#554f43');
    for(let i=0;i<4;i++)box('sand',.017,.008,.005,.049+i*.025,.102,.165);
    cyl('leaf',.004,.004,.003,.157,.103,.166,'z');
    for(const side of [-1,1]) group(side*.211,.245,-.01,0,side*Math.PI/2,0,()=>slots('charcoal',8,0,0,0,.013,.122,.004));
  };
  models['pc-tower']=({box,cyl,group,slots,label,feet})=>{
    feet(.14,.33,.014); box('sand',.195,.415,.405,0,.221,-.008,.014);
    box('putty',.199,.417,.032,0,.222,.201,.014);
    box('ivory',.166,.052,.012,0,.38,.219);box('sand',.147,.027,.006,0,.384,.226);
    box('ink',.081,.003,.004,-.017,.375,.23);
    box('ivory',.166,.052,.01,0,.323,.219);
    box('charcoal',.096,.022,.007,0,.277,.221); box('ink',.076,.004,.003,-.002,.278,.226);
    cyl('sand',.019,.019,.008,.045,.205,.222,'z');
    cyl('leaf',.004,.004,.008,.012,.203,.222,'z');
    slots('sand',7,0,.055,.218,.012,.139,.004);
    label('AT / 400',.051,.014,-.045,.234,.219,'#405d68');
    group(.098,.15,-.045,0,Math.PI/2,0,()=>slots('charcoal',8,0,0,0,.009,.19,.003));
  };
  models.keyboard=({box,graphic})=>{
    box('sand',.457,.024,.161,0,.012,0,.011);
    box('putty',.455,.014,.159,0,.026,0,.006);
    const pitch=.0178;
    function keys(start,z,widths){
      let x=start;
      for(const units of widths){
        const w=pitch*units; box('ivory',w-.002,.009,.016,x+w/2,.037,z,.002);
        x+=w;
      }
    }
    for(let r=0;r<4;r++) {
      keys(-.213,-.031+r*.019,[1+r*.16,...Array(12).fill(1),2-r*.16]);
      keys(.096,-.031+r*.019,[1,1,1]); keys(.156,-.031+r*.019,[1,1,1,1]);
    }
    keys(-.213,.045,[1.5,1.25,1.25,6.25,1.25,1.5,2]);keys(.156,.045,[2,1,1]);
    keys(-.213,-.061,[1]); for(let g=0;g<3;g++) keys(-.172+g*.080,-.061,[1,1,1,1]);
    graphic(.265,.075,-.08,.0417,-.002,(c,w,h)=>{
      c.clearRect(0,0,w,h); c.fillStyle='#58594f'; c.font='9px monospace';
      ['1234567890-=','QWERTYUIOP[]','ASDFGHJKL;','ZXCVBNM,./'].forEach((s,row)=>[...s].forEach((v,i)=>c.fillText(v,40+i*34+row*3,16+row*36)));
    },true).material.transparent=true;
  };
  models['wired-mouse']=({oval,box,cyl,tube})=>{
    oval('sand',.066,.03,.112,0,.016,0);oval('putty',.065,.039,.108,0,.025,0);
    for(const side of [-1,1])oval('ivory',.029,.024,.054,side*.015,.036,-.025);
    cyl('charcoal',.009,.009,.008,0,.044,-.025,'x');
    tube('rubber',[[0,.017,-.051],[.002,.004,-.085],[-.032,.003,-.139],[-.023,.003,-.191],[.034,.003,-.21]],.0024);
    box('charcoal',.012,.008,.021,.041,.004,-.21).rotation.y=1.48;
    box('metal',.010,.005,.012,.056,.004,-.211).rotation.y=1.48;
  };
  models['desk-phone']=({box,tube,cyl,label,group})=>{
    box('sand',.211,.035,.195,0,.019,0,.016);
    group(0,.045,0,.16,0,0,()=>{
      box('putty',.214,.035,.193,0,0,0,.016);
      label('EXT. 214',.083,.026,.030,.019,-.055,'#a4b49c','#37483f',true);
      for(let r=0;r<4;r++)for(let col=0;col<3;col++){
        const x=.002+col*.027,z=-.016+r*.022;
        box('ivory',.022,.009,.017,x,.022,z,.003);
        label('123456789*0#'[r*3+col],.013,.012,x,.027,z,'#ded8be','#3f403b',true);
      }
      box('charcoal',.041,.034,.17,-.067,.041,0,.014);
      for(const z of [-.068,.068])box('charcoal',.059,.047,.053,-.067,.042,z,.018);
    });
    const points=[];for(let i=0;i<=96;i++){const t=i/96,a=t*16*Math.PI;points.push([-.092-.035*Math.sin(Math.PI*t)+.004*Math.cos(a),.018+.004*Math.sin(a),.063-.13*t]);}
    tube('charcoal',points,.0025,140);
  };
  models['filing-cabinet']=({box,pull,label,cyl})=>{
    box('ink',.49,.052,.58,0,.026,0);box('enamel',.51,1.31,.605,0,.699,0,.018);
    for(let k=0;k<4;k++){
      const y=.227+k*.311;
      box('ink',.477,.30,.012,0,y,.304);
      box('enamel',.469,.291,.02,0,y,.311);
      box('metal',.147,.053,.008,0,y+.055,.325);
      label(['ARCHIVE','INVOICES','CLIENTS','ACTIVE'][k],.122,.032,0,y+.055,.33,'#ded6b9','#484b44');
      pull(0,y-.028,.321,.132);
    }
    cyl('chrome',.012,.012,.01,.191,1.299,.324,'z');
  };
  models['binder-bookcase']=({box,cyl,label,group})=>{
    box('walnut',.85,1.56,.015,0,.78,-.169);
    for(const x of [-.416,.416])box('oak',.021,1.57,.35,x,.785,0);
    [ .052,.426,.80,1.174,1.56 ].forEach(y=>box('oak',.82,.025,.35,0,y,0));
    for(let row=0;row<4;row++)for(let col=0;col<(row===3?5:8);col++){
      const y=.065+row*.374,x=-.347+col*.083;
      group(x,y,-.004,0,0,col===7?-.06:0,()=>{
        const m=['navy','teal','leather','red'][(col+row)%4];
        box('paper',.059,.292,.242,0,.15,0);
        for(const side of [-1,1])box(m,.005,.305,.255,side*.033,.153,0);
        box(m,.071,.305,.011,0,.153,.127);
        label(String(10*row+col+1).padStart(2,'0'),.046,.078,0,.209,.133,'#e2ddcc','#3b4541');
        cyl('metal',.012,.012,.005,0,.065,.134,'z');cyl('ink',.008,.008,.006,0,.065,.136,'z');
      });
    }
  };
  models['floor-copier']=({box,feet,slots,label,group})=>{
    feet(.50,.48,.05);box('charcoal',.61,.15,.57,0,.11,0,.018);
    box('putty',.625,.57,.575,0,.437,0,.02);
    for(let i=0;i<3;i++){
      box('ivory',.581,.144,.023,0,.235+i*.161,.293,.009);
      box('sand',.219,.032,.008,0,.278+i*.161,.309);
      label('A'+(i+3),.035,.017,.215,.239+i*.161,.306,'#bcbbaa','#454942');
    }
    box('charcoal',.59,.082,.55,0,.755,0);
    box('ivory',.183,.17,.55,-.202,.844,0);box('ivory',.60,.06,.57,0,.95,0,.02);
    box('sand',.49,.038,.44,0,.994,-.026,.016);
    box('putty',.32,.035,.29,-.05,1.028,-.06,.014);
    box('paper',.22,.007,.23,-.02,.802,.10);
    group(.207,.951,.283,.48,0,0,()=>{
      box('charcoal',.192,.043,.13,0,0,0);
      label('READY  01',.099,.05,-.027,.022,0,'#91afa4','#284439',true);
      for(let i=0;i<3;i++)box(i===2?'leaf':'sand',.021,.007,.014,.059,.024,-.025+i*.025);
    });
    group(.314,.49,0,0,Math.PI/2,0,()=>slots('charcoal',7,0,0,0,.012,.245,.004));
  };
  models['inbox-tray']=({rod,tube,box,label,graphic})=>{
    const w=.264,d=.35;
    for(const side of [-1,1]){
      tube('chrome',[[side*w/2,.009,d/2],[side*w/2,.017,0],[side*w/2,.022,-d/2],[side*w/2,.078,-d/2],[side*w/2,.07,0],[side*w/2,.027,d/2]],.0035);
      for(let i=0;i<12;i++){const z=-.16+i*.028;rod('metal',[side*w/2,.018,z],[side*w/2,.059-.10*z,z],.0017);}
    }
    for(let i=0;i<12;i++)rod('metal',[-w/2,.018,-.163+i*.029],[w/2,.018,-.163+i*.029],.002);
    rod('chrome',[-w/2,.076,-d/2],[w/2,.076,-d/2],.003);
    rod('chrome',[-w/2,.026,d/2],[w/2,.026,d/2],.003);
    box('paper',.201,.010,.273,.004,.026,.001,.001).rotation.y=.035;
    graphic(.169,.206,.004,.0315,.004,(c,w,h)=>{
      c.fillStyle='#eae5d2';c.fillRect(0,0,w,h);c.fillStyle='#405761';c.font='bold 34px monospace';c.fillText('PURCHASE ORDER',23,57);
      c.fillRect(24,75,w-48,4);c.font='16px monospace';c.fillText('PO  /  44018       RECEIVING',25,110);
      for(let i=0;i<9;i++){c.fillStyle=i%2?'#d5d4c6':'#deded0';c.fillRect(25,153+i*37,w-50,34);c.fillStyle='#768080';c.fillRect(35,166+i*37,158-i*7,4);c.fillRect(w-123,166+i*37,62,4);}
    },true).rotation.z=.035;
    label('INCOMING',.087,.016,0,.04,.176);
  };
  models['water-cooler']=({box,cyl,oval,slots,label})=>{
    box('charcoal',.30,.045,.29,0,.0225,0);box('ivory',.327,.887,.313,0,.48,0,.031);
    box('sand',.239,.245,.024,0,.666,.157,.012);
    box('charcoal',.205,.024,.092,0,.552,.17);
    slots('sand',7,0,.119,.158,.015,.205,.005);
    for(const side of [-1,1]){
      box('ivory',.045,.055,.064,side*.063,.745,.18);
      box(side===1?'red':'blue',.041,.014,.05,side*.063,.78,.193);
      cyl('metal',.009,.009,.021,side*.063,.711,.203);
    }
    cyl('navy',.093,.09,.046,0,.944,0);
    cyl('water',.14,.060,.078,0,1.006,0);cyl('water',.14,.14,.24,0,1.16,0);
    oval('water',.275,.08,.275,0,1.277,0);
    for(const y of [1.066,1.095,1.225,1.253])cyl('water',.145,.145,.013,0,y,0);
    label('SPRING',.097,.027,0,.832,.158,'#679193');
  };
  models['drip-coffee-maker']=({box,cyl,oval,tube,label})=>{
    box('ink',.216,.035,.245,0,.0175,0,.016);
    box('charcoal',.145,.291,.089,0,.17,-.07,.021);
    box('ink',.205,.074,.22,0,.305,-.002,.026);
    cyl('charcoal',.073,.046,.065,0,.243,.037);
    cyl('metal',.078,.078,.009,0,.039,.047);
    oval('glass',.149,.136,.144,0,.112,.048);
    oval('leather',.142,.082,.138,0,.094,.049);
    cyl('ink',.066,.070,.013,0,.173,.048);
    tube('ink',[[.054,.165,.057],[.093,.165,.057],[.10,.128,.057],[.093,.087,.057],[.069,.085,.057]],.009);
    label('BREW • 10',.067,.014,0,.30,.109);
    box('red',.021,.01,.006,.075,.028,.122);
    for(let i=0;i<4;i++)box('paper',.011,.002,.002,-.015,.094+i*.015,.117);
    box('charcoal',.159,.014,.154,0,.346,-.012,.006);
    box('metal',.036,.009,.012,0,.351,.047);
  };
})();
