(() => {
  const models=window.interiorModels;
  models['sit-stand-desk']=({box,cyl,label,tube})=>{
    box('oak',1.52,.033,.75,0,.788,0,.011);
    box('white',1.17,.068,.084,0,.736,-.03);
    for(const x of [-.555,.555]){
      for(const z of [-.245,.245])cyl('rubber',.031,.033,.015,x,.0075,z);
      box('white',.082,.044,.615,x,.036,0,.018);
      box('white',.090,.46,.065,x,.28,0,.008);
      box('charcoal',.077,.018,.054,x,.511,0);
      box('metal',.071,.225,.049,x,.625,0);
      box('white',.096,.027,.50,x,.755,0);
    }
    box('ink',.109,.027,.075,.527,.759,.344);
    label('↑  ↓  080',.089,.016,.527,.759,.382,'#282e31','#a7dccd');
    box('charcoal',.32,.065,.1,-.19,.735,-.22);
    tube('rubber',[[-.34,.74,-.22],[-.45,.67,-.20],[-.54,.62,-.06],[-.55,.43,-.04]],.006);
  };
  models['mesh-chair']=({box,rod,tube,cyl})=>{
    for(let k=0;k<5;k++){
      const a=k*2*Math.PI/5,x=.316*Math.cos(a),z=.316*Math.sin(a);
      rod('metal',[0,.15,0],[x,.083,z],.024);
      for(const dx of [-.018,.018])cyl('rubber',.04,.04,.023,x+dx,.04,z,'x');
    }
    cyl('chrome',.026,.026,.29,0,.279,0);cyl('ink',.047,.052,.14,0,.171,0);
    box('charcoal',.475,.052,.47,0,.436,0,.025);
    box('felt',.488,.068,.475,0,.475,0,.033);
    tube('charcoal',[[0,.43,-.13],[0,.49,-.25],[0,.67,-.29],[0,.80,-.29]],.03);
    const outline=[[-.173,.549,-.204],[-.214,.628,-.217],[-.222,.966,-.265],[-.174,1.02,-.272],[0,1.038,-.276],[.178,1.02,-.272],[.222,.966,-.265],[.214,.628,-.217],[.176,.549,-.204],[0,.533,-.201],[-.173,.549,-.204]];
    tube('ink',outline,.017,78);
    // Individual warp and weft threads reveal the background through the backrest.
    for(let i=-16;i<=16;i++){
      const x=i*.0123,edge=Math.pow(Math.abs(i)/16,4),lo=.548+edge*.047,hi=1.02-edge*.035;
      rod('charcoal',[x,lo,-.205-(lo-.55)*.145],[x,hi,-.205-(hi-.55)*.145],.0024);
    }
    for(let i=0;i<39;i++){
      const y=.561+i*.0118,w=.202-.031*Math.pow(Math.abs((y-.785)/.235),4),z=-.206-(y-.55)*.145;
      rod('charcoal',[-w,y,z],[w,y,z],.0018);
    }
    box('charcoal',.31,.05,.029,0,.685,-.247,.013);
    for(const side of [-1,1]){
      box('metal',.025,.213,.035,side*.258,.535,.014);
      box('rubber',.068,.031,.217,side*.26,.65,.01,.015);
    }
  };
  models['monitor-arm']=({box,cyl,rod,tube,graphic})=>{
    box('charcoal',.155,.019,.119,-.18,.0095,-.15,.008);
    cyl('metal',.022,.022,.288,-.18,.16,-.15);
    const points=[[-.18,.221,-.15],[-.027,.32,-.24],[.103,.37,-.084],[0,.36,-.038]];
    for(let i=1;i<points.length;i++)rod('metal',points[i-1],points[i],.02);
    for(const [x,y,z] of points)cyl('charcoal',.028,.028,.046,x,y,z);
    tube('rubber',[[.02,.31,-.007],[.12,.336,-.073],[.015,.27,-.221],[-.156,.19,-.172],[-.19,.023,-.164]],.004);
    box('charcoal',.165,.115,.034,0,.348,-.024);
    box('ink',.601,.35,.024,0,.364,0,.01);
    graphic(.586,.33,0,.367,.0123,(c,w,h)=>{
      const grad=c.createLinearGradient(0,0,w,h);grad.addColorStop(0,'#193746');grad.addColorStop(1,'#53837f');c.fillStyle=grad;c.fillRect(0,0,w,h);
      for(let i=0;i<7;i++){
        c.strokeStyle='rgba(184,211,189,.33)';c.lineWidth=2;c.beginPath();c.moveTo(0,h*(.98-i*.04));c.bezierCurveTo(w*.35,h*1.2,w*.58,h*(.04+i*.03),w,h*.25+i*10);c.stroke();
      }
      c.fillStyle='#e0e6d8';c.font='28px sans-serif';c.fillText('09:41',29,54);
    });
    cyl('metal',.003,.003,.001,.274,.195,.013,'z');
  };
  models.laptop=({box,cyl,graphic,group})=>{
    box('metal',.336,.014,.225,0,.007,0,.006);
    box('charcoal',.297,.003,.105,0,.015,-.03,.001);
    for(let r=0;r<6;r++) for(let c=0;c<(r===5?9:15);c++){
      const x=-.137+c*.019+(r===5&&c>3?.11:0),w=r===5&&c===3?.105:.016;
      box('ink',w,.0035,.013,x+(w-.016)/2,.018,-.074+r*.017,.0015);
    }
    box('charcoal',.098,.001,.057,0,.0146,.071,.0004);
    box('metal',.096,.001,.055,0,.0152,.071,.0004);
    for(const x of [-.102,.102])cyl('charcoal',.006,.006,.069,x,.018,-.104,'x');
    group(0,.018,-.104,-.23,0,0,()=>{
      box('ink',.334,.211,.009,0,.106,0,.004);
      graphic(.317,.186,0,.108,.005,(c,w,h)=>{
        c.fillStyle='#d8dfdc';c.fillRect(0,0,w,h);c.fillStyle='#365462';c.fillRect(0,0,w,29);c.fillRect(0,0,92,h);
        c.fillStyle='#faf8ee';c.font='bold 16px sans-serif';c.fillText('DESK',12,21);
        c.fillStyle='#507269';c.font='bold 23px sans-serif';c.fillText('Weekly review',115,68);
        for(let i=0;i<9;i++){c.fillStyle=i%2?'#679b92':'#668594';const v=[52,80,63,97,118,93,105,132,120][i];c.fillRect(123+i*38,231-v,22,v);}
        c.fillStyle='#758180';for(let i=0;i<3;i++)c.fillRect(120,250+i*12,286-i*40,3);
      });cyl('charcoal',.002,.002,.001,0,.206,.005,'z');
    });
  };
  models['docking-station']=({box,group,label,cyl,tube})=>{
    box('rubber',.145,.005,.057,0,.0025,0);box('metal',.162,.026,.069,0,.018,0,.008);
    box('charcoal',.154,.018,.004,0,.017,.034);
    for(const x of [-.052,-.025,.002]){
      box('metal',.017,.008,.004,x,.017,.037);
      box('ink',.014,.005,.003,x,.017,.039);
    }
    cyl('ink',.004,.004,.002,.034,.017,.037,'z');cyl('leaf',.002,.002,.002,.061,.017,.037,'z');
    group(.08,.017,0,0,Math.PI/2,0,()=>{box('ink',.016,.012,.004,0,0,0);});
    tube('rubber',[[-.078,.015,0],[-.114,.005,0],[-.14,.004,-.045],[-.136,.004,-.081]],.003);
    box('charcoal',.012,.008,.022,-.136,.005,-.087);box('metal',.009,.004,.008,-.136,.005,-.101);
    label('DOCK  /  07',.068,.012,.021,.0312,0,'#a3afae','#43514f',true);
  };
  models['conference-table']=({box,cyl,rod})=>{
    box('walnut',2.80,.055,1.15,0,.746,0,.025);
    box('charcoal',2.48,.042,.72,0,.703,0,.015);
    for(const x of [-.91,.91])for(const z of [-.37,.37]){
      rod('metal',[x,.701,z],[x*1.16,.026,z*1.18],.034);
      cyl('rubber',.036,.039,.025,x*1.16,.0125,z*1.18);
    }
    box('metal',.396,.004,.145,0,.775,0,.002);
    box('charcoal',.379,.003,.128,0,.778,0,.001);
    box('walnut',.36,.015,.047,0,.795,-.052).rotation.x=-.41;
    for(const x of [-.12,-.039,.042,.121]){
      box('ink',.061,.006,.053,x,.782,.009);
      for(const dx of [-.012,.012])box('metal',.004,.001,.015,x+dx,.786,.009,0);
    }
  };
  models['conference-chair']=({tube,box,rod})=>{
    for(const side of [-1,1]){
      const x=side*.238;
      tube('chrome',[[x,.025,-.236],[x,.018,-.14],[x,.018,.183],[x,.045,.207],[x,.409,.188],[x,.435,.147],[x,.438,-.143],[x,.467,-.196],[x,.74,-.24]],.014,50);
      box('rubber',.041,.014,.095,x,.007,-.16);
      box('rubber',.041,.014,.077,x,.007,.15);
      tube('chrome',[[x,.424,.155],[x,.62,.14],[x,.655,.095],[x,.653,-.165],[x,.711,-.214]],.012);
      box('leather',.047,.027,.217,x,.657,-.022,.012);
    }
    rod('metal',[-.237,.027,-.226],[.237,.027,-.226],.013);
    box('leather',.465,.072,.435,0,.463,0,.035);
    box('leather',.458,.381,.067,0,.69,-.205,.032).rotation.x=-.14;
    for(let j=0;j<4;j++)box('leather',.429,.053,.026,0,.58+j*.071,-.174-j*.010,.012).rotation.x=-.14;
  };
  models['mobile-whiteboard']=({box,cyl,rod,graphic})=>{
    for(const side of [-1,1]){
      const x=side*.56;
      box('white',.055,.055,.512,x,.105,0,.016);
      for(const z of [-.195,.195]){cyl('charcoal',.04,.04,.034,x,.04,z,'x');rod('metal',[x,.052,z],[x,.092,z],.011);}
      box('metal',.039,1.02,.041,x,.638,0);
    }
    box('metal',1.29,.83,.043,0,1.393,0,.018);
    box('white',1.252,.793,.01,0,1.394,.025);
    graphic(1.204,.743,0,1.397,.031,(c,w,h)=>{
      c.fillStyle='#eceee5';c.fillRect(0,0,w,h);c.fillStyle='#36605e';c.font='italic 29px sans-serif';c.fillText('Monday stand-up',24,45);
      c.strokeStyle='#87a3a1';c.lineWidth=2;c.beginPath();c.moveTo(26,57);c.lineTo(338,53);c.stroke();
      for(let i=0;i<3;i++){
        const x=29+i*156;c.strokeStyle=['#8ca190','#ad836b','#7896a6'][i];c.strokeRect(x,89,135,142);
        c.fillStyle='#425b5e';c.font='17px sans-serif';c.fillText(['Intake','In progress','Complete'][i],x+10,117);
        for(let j=0;j<3-i;j++){c.fillStyle=['#ead99c','#a9c5b6','#e1b39e'][j];c.fillRect(x+12+j*29,140+j*13,37,38);}
      }
    });
    box('metal',.67,.021,.075,0,.976,.047);
    for(let i=0;i<3;i++){cyl('white',.006,.006,.115,-.21+i*.15,.992,.055,'x');cyl(['red','blue','ink'][i],.007,.007,.022,-.153+i*.15,.992,.055,'x');}
  };
  models['glass-partition']=({box,cyl})=>{
    box('metal',1.25,.058,.095,0,.029,0);
    box('glass',1.207,1.95,.012,0,1.025,0,.004);
    for(const side of [-1,1]){
      box('charcoal',.028,2.02,.044,side*.61,1.01,0);
      box('metal',.133,.027,.24,side*.45,.0135,0);
    }
    box('metal',1.24,.024,.044,0,2.015,0);
    for(const y of [.88,.906,1.22])box('white',1.194,.01,.002,0,y,.008,.0008);
    for(let i=0;i<15;i++)cyl('white',.011,.011,.002,-.555+i*.079,1.055,.008,'z');
  };
  models['reception-counter']=({box,cyl,label})=>{
    box('ink',1.65,.079,.68,0,.0395,0);
    for(const side of [-1,1])box('walnut',.052,1.02,.726,side*.81,.583,0);
    box('oak',1.60,1.01,.049,0,.575,.333);
    for(let i=0;i<52;i++)box('walnut',.013,.84,.012,-.771+i*.0302,.576,.362,.004);
    box('white',1.73,.046,.344,0,1.115,.221,.016);
    box('oak',1.59,.032,.469,0,.747,-.108);
    box('charcoal',.384,.095,.008,-.432,.892,.373);
    label('RECEPTION',.343,.064,-.432,.892,.378,'#343b3c','#e5dfca');
    cyl('metal',.038,.038,.01,.58,1.144,.217);
    cyl('metal',.023,.035,.026,.58,1.162,.217);cyl('ink',.009,.009,.011,.58,1.18,.217);
  };
  models['visitor-sofa']=({box,cyl})=>{
    for(const x of [-.69,.69])for(const z of [-.26,.26])cyl('walnut',.037,.025,.125,x,.0625,z);
    box('charcoal',1.47,.11,.63,0,.155,0,.035);box('clay',1.58,.238,.715,0,.289,0,.075);
    for(const side of [-1,1]){
      box('clay',.14,.359,.714,side*.735,.431,0,.064);
      box('clay',.644,.136,.55,side*.329,.44,.056,.062);
      box('clay',.664,.372,.141,side*.334,.609,-.255,.065).rotation.x=-.112;
      box('clay',.635,.018,.012,side*.329,.442,.329,.005);
    }
    box('clay',1.50,.367,.118,0,.521,-.308,.053);
  };
  models['office-planter']=({T,mesh,cyl,rod})=>{
    cyl('charcoal',.19,.144,.016,0,.008,0);
    cyl('ivory',.212,.149,.39,0,.211,0,'y',48);
    cyl('white',.216,.211,.022,0,.408,0,'y',48);
    cyl('soil',.199,.199,.005,0,.419,0);
    for(let i=0;i<30;i++){
      const a=i*2.39996,len=.36+.34*(.5+.5*Math.sin(i*4.32)),reach=.12+.19*(.5+.5*Math.cos(i*2.61));
      const dx=Math.cos(a),dz=Math.sin(a),start=.035+(i%3)*.018;
      const point=(t,side)=>{const radius=start+reach*t*t,width=.036*Math.pow(Math.sin(Math.PI*t),.75);
        return [dx*radius-dz*width*side,.419+len*(1.5*t-.56*t*t)-Math.abs(side)*width*.39,dz*radius+dx*width*side];};
      const pos=[],indices=[];
      for(let j=0;j<=12;j++){const t=j/12;for(const s of [-1,0,1])pos.push(...point(t,s));
        if(j<12)for(let k=0;k<2;k++){const p=j*3+k;indices.push(p,p+3,p+1,p+1,p+3,p+4,p+1,p+3,p,p+4,p+3,p+1);}}
      const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
      // Separate faces before computing normals so both sides catch light.
      geo.setIndex(indices);const faces=geo.toNonIndexed();faces.computeVertexNormals();
      faces.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(faces.attributes.position.count*2),2));
      mesh(i%3?'leaf':'lime',faces,0,0,0);geo.dispose();
      rod('lime',point(0,0),point(.32,0),.003);
    }
  };
  models['espresso-machine']=({box,cyl,tube,label})=>{
    box('ink',.298,.047,.318,0,.0235,0,.02);
    box('metal',.288,.307,.104,0,.192,-.103,.021);
    box('metal',.30,.114,.287,0,.337,-.008,.024);
    box('charcoal',.259,.016,.111,0,.052,.082);
    for(let j=0;j<9;j++)box('chrome',.239,.005,.004,0,.063,.038+j*.011);
    cyl('chrome',.047,.035,.04,-.04,.261,.044);
    tube('ink',[[-.038,.249,.063],[.007,.241,.107],[.079,.236,.177]],.011);
    tube('chrome',[[.101,.277,.034],[.108,.245,.06],[.116,.15,.078],[.128,.139,.079]],.006);
    cyl('metal',.029,.029,.009,-.075,.345,.139,'z');
    cyl('ivory',.025,.025,.002,-.075,.345,.145,'z');
    box('ink',.002,.021,.001,-.071,.35,.147,0).rotation.z=-.62;
    for(const x of [.014,.057,.10])cyl('ink',.01,.01,.006,x,.348,.14,'z');
    for(let i=0;i<4;i++)box('charcoal',.195,.003,.005,0,.396,-.085+i*.019);
    label('SERIE  /  02',.079,.014,-.067,.307,.137,'#9ca9a8','#3a4546');
    cyl('white',.034,.025,.051,-.04,.09,.065);cyl('leather',.029,.029,.002,-.04,.116,.065);
    tube('white',[[-.012,.105,.065],[.002,.105,.065],[.004,.088,.065],[-.014,.084,.065]],.004);
  };
})();
