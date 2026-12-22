// Construct in local design coordinates. Fit the merged model to its authored metre dimensions.
window.buildLandscapeProp=function(g,e,environment){
  const T=g.THREE, kind=e.design;
  const build=k=>{
    const {box,rod,cyl,oval,tube,group,label,mesh}=k;
    const B=(m,w,h,d,x=0,y=h/2,z=0)=>box(m,w,h,d,x,y,z,.008);
    const C=(m,top,bottom,h,x=0,y=h/2,z=0)=>cyl(m,top,bottom,h,x,y,z);
    const O=(m,w,h,d,x,y,z)=>oval(m,w,h,d,x,y,z);
    const sides=[-1,1],tau=Math.PI*2;
    let seed=Array.from(e.id).reduce((a,c)=>Math.imul(a,31)+c.charCodeAt(0)|0,1);
    const random=()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296;
    function legs(y=.8){for(const x of sides)for(const z of sides)B('metal',.055,y,.055,x*.41,y/2,z*.38);}
    function panel(text,x,y,z,w=.75){label(text,w,.13,x,y,z,'#28464b','#ede6cc');}
    function plankBench(back,stone){
      for(const x of sides)B(stone?'sand':'charcoal',.14,.41,.67,.34*x,.205,0);
      for(let i=0;i<(stone?1:5);i++)B(stone?'sand':kind==='steel'?'metal':'oak',1,.09,stone?.81:.14,0,.46,stone?0:i*.165-.33);
      if(back){for(const x of sides)B('metal',.045,.46,.05,x*.37,.69,-.36);
        for(let i=0;i<3;i++)B(kind==='steel'?'metal':'oak',1,.09,.06,0,.67+i*.12,-.36);}
    }
    function leaf(m,a,b,width){
      const start=new T.Vector3(...a),end=new T.Vector3(...b),dir=end.clone().sub(start);
      const cross=dir.clone().cross(new T.Vector3(0,1,0));
      if(cross.lengthSq()<.00001)cross.set(1,0,0);cross.normalize().multiplyScalar(width);
      const mid=start.clone().lerp(end,.54);mid.y+=width*.65;
      const v=[start,mid.clone().add(cross),mid,end,mid.clone().sub(cross)];
      const geom=new T.BufferGeometry(),indices=[0,1,2,1,3,2,0,2,4,2,3,4];
      const coords=[],uv=[],bladeUV=[[.5,0],[0,.54],[.5,.54],[.5,1],[1,.54]];
      for(const j of [...indices,...indices.slice().reverse()]){coords.push(...v[j].toArray());uv.push(...bladeUV[j]);}
      geom.setAttribute('position',new T.Float32BufferAttribute(coords,3));geom.computeVertexNormals();
      geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2));mesh(m,geom,0,0,0);
    }
    function jagged(m,x,y,z,w,h,d,detail=1){
      const geo=new T.IcosahedronGeometry(1,detail),p=geo.attributes.position;
      const phase=random()*6;
      for(let i=0;i<p.count;i++){const a=p.getX(i),b=p.getY(i),c=p.getZ(i),f=.89+.13*Math.sin(a*5+b*3+phase)*Math.cos(c*6-phase);
        p.setXYZ(i,a*f*w/2,b*f*h/2,c*f*d/2);}
      geo.computeVertexNormals();mesh(m,geo,x,y,z);
    }
    function ring(m,r,y,thick=.018){const o=mesh(m,new T.TorusGeometry(r,thick,7,32),0,y,0);o.rotation.x=Math.PI/2;}
    function pot(){
      const profile=kind==='amphora'?[[.16,0],[.20,.12],[.42,.48],[.39,.69],[.15,.86],[.16,.98]]:
        kind==='bowl'?[[.21,0],[.36,.23],[.48,.58],[.49,.67]]:[[.26,0],[.32,.10],[.44,.61],[.41,.87],[.37,.95]];
      const m=kind==='painted'?'teal':kind==='tub'?'walnut':'clay', [r,y]=profile.at(-1);
      const points=[...profile,[r-.035,y],[r-.05,y-.11]].map(v=>new T.Vector2(...v));
      mesh(m,new T.LatheGeometry(points,32),0,0,0);ring(m,r,y);
      C('soil',r-.05,r-.05,.015,0,y-.11,0);
      if(kind==='amphora'||kind==='olive')for(const s of sides)tube(m,[[s*r*.84,y-.04,0],[s*.52,y-.03,0],[s*.52,y-.24,0],[s*.36,y-.39,0]],.035);
      if(kind==='painted'||kind==='tub')for(const v of [.38,.61])ring(kind==='tub'?'charcoal':'ivory',v===.38?.395:.44,v,.014);
      if(kind==='bowl'||kind==='tub')for(let i=0;i<22;i++){const a=i*2.4;leaf('leaf',[0,y-.1,0],[.40*Math.cos(a),y+.1+random()*.23,.40*Math.sin(a)],.045);}
    }
    function frame(){legs();B('oak',1,.07,.93,0,.82);}
    function produce(type,x,y,z,s){
      if(type==='wine'){C('teal',s*.40,s*.43,s*1.6,x,y+s*.8,z);C('teal',s*.19,s*.20,s*.7,x,y+s*1.92,z);}
      else if(type==='fish'){O('metal',s*1.7,s*.43,s*.58,x,y+s*.23,z);leaf('metal',[x+s*.57,y+.02,z],[x+s*1.15,y+.06,z],s*.27);}
      else if(type==='flowers'){rod('leaf',[x,y,z],[x,y+s*1.4,z],.012);for(let j=0;j<5;j++){let a=j*tau/5;O('clay',s*.39,s*.20,s*.39,x+s*.19*Math.cos(a),y+s*1.4,z+s*.19*Math.sin(a));}O('amber',s*.19,s*.16,s*.19,x,y+s*1.46,z);}
      else O(({lemon:'amber',orange:'orange',fig:'leather',bread:'kraft',olives:'leaf',fruit:'orange'})[type]||'leaf',s*(type==='bread'?1.8:1),s*.8,s*.9,x,y+s*.4,z);
    }
    function grating(){B('ink',1,.05,.9);for(let i=0;i<11;i++)B('metal',.046,.028,.88,i*.091-.455,.062,0);}
    function rosette(count,flower=false){
      for(let i=0;i<count;i++){const a=i*2.4,r=.19+.32*random(),y=.15+.54*(.56-r)+.18*random();
        leaf(kind==='blue'||kind==='silver'?'enamel':i%4?'leaf':'lime',[0,.025,0],[r*Math.cos(a),y,r*Math.sin(a)],kind==='grass'||kind==='spoon'?.012:.054);}
      if(flower){rod('leaf',[0,0,0],[.03,.95,0],.015);for(let i=0;i<12;i++){const a=i*2.4;O('ivory',.065,.08,.06,.03+.06*Math.cos(a),.70+i*.022,.06*Math.sin(a));}}
    }
    const make={
      bench(){plankBench(kind!=='stone',kind==='stone');},
      shelter(){legs(1.55);B('charcoal',1.14,.06,1,0,1.57);B('glass',.85,1.29,.025,0,.84,-.38);
        if(kind==='cycle')for(let i=0;i<4;i++)tube('metal',[[i*.22-.34,0,-.23],[i*.22-.34,.46,-.18],[i*.22-.34,.46,.18],[i*.22-.34,0,.22]],.018);
        else{B('oak',.83,.05,.28,0,.40,-.15);panel('BUS',0,1.47,-.35);}},
      kiosk(){B('charcoal',1,.09,.78);B('enamel',.90,1.42,.65,0,.78);
        if(kind==='lockers'){for(let r=0;r<4;r++)for(let c=0;c<3;c++){B('metal',.28,.316,.025,c*.29-.29,.28+r*.33,.335);B('ink',.022,.052,.014,c*.29-.20,.28+r*.33,.355);}}
        else{B('ink',.66,.66,.03,0,1.01,.34);panel(kind.toUpperCase(),0,1.18,.359,.55);
          for(let i=0;i<5;i++)B('teal',.48-i*.05,.016,.01,-i*.019,1.02-i*.06,.361);
          B('metal',.39,.07,.09,0,.49,.35);}},
      bin(){const n=kind==='recycle'?2:1;for(let i=0;i<n;i++){const x=(i-(n-1)/2)*.88;
        C(i?'teal':'charcoal',.38,.31,.84,x,.44,0);C('ink',.32,.32,.025,x,.878,0);
        if(kind==='slats')for(let j=0;j<16;j++){const a=j*tau/16;B('oak',.064,.71,.044,x+.335*Math.cos(a),.43,.335*Math.sin(a)).rotation.y=-a;}
        else{B(i?'blue':'leaf',.81,.09,.81,x,.93);panel(i?'PAPER':'RETURN',x,.54,.36,.44);}
        if(kind==='wheel')for(const side of sides)cyl('rubber',.11,.11,.075,x+side*.30,.11,-.27,'x');}},
      pole(){C('charcoal',.10,.16,.18);C('metal',.037,.073,1.65,0,.96,0);
        if(kind==='globes'||kind==='lamp'){for(const side of kind==='globes'?sides:[1]){tube('charcoal',[[0,1.53,0],[side*.16,1.68,0],[side*.36,1.74,0]],.03);O('ivory',.28,kind==='globes'?.31:.11,.27,side*.36,1.76,0);}}
        else if(kind==='signal'){B('ink',.37,.66,.29,0,1.61);for(let i=0;i<2;i++)cyl(i?'red':'leaf',.105,.105,.024,0,1.45+i*.30,.16,'z');}
        else{B('teal',.85,kind==='bus'?.50:.19,.045,0,1.62,0);panel(kind==='bus'?'BUS 12':'MARKET ST',0,1.64,.026,.75);}},
      rail(){if(kind==='cycle'){for(let i=0;i<4;i++)tube('metal',[[i*.38,0,-.37],[i*.38,.75,-.31],[i*.38,.75,.31],[i*.38,0,.37]],.032);return;}
        for(const s of sides){B('metal',.056,.95,.05,s*.48,.48);B('charcoal',.14,.04,kind==='barrier'?.43:.16,s*.48,.02);}
        for(const y of kind==='hand'?[.92]:[.16,.91])B('metal',1.05,.05,.05,0,y);
        if(kind!=='hand')for(let i=0;i<7;i++)B('metal',.025,.75,.025,-.4+i*.133,.54);},
      ground(){if(kind==='round'){C('charcoal',.5,.5,.07);ring('metal',.455,.076);for(let i=-3;i<=3;i++)B('metal',Math.sqrt(.45**2-(i*.1)**2)*2,.015,.022,0,.078,i*.1);}
        else if(kind==='hatch'){B('metal',1,.06,.84);for(const x of sides)B('ink',.16,.009,.04,x*.32,.065,0);}
        else if(kind==='tree'){for(const x of sides)for(let i=0;i<8;i++)B('charcoal',.29,.06,.042,x*.35,.03,i*.12-.42);for(const s of sides)B('metal',1,.06,.17,0,.03,s*.48);}
        else grating();},
      cabinet(){B('ink',.94,.08,.76);B(kind==='news'?'red':kind==='mail'?'blue':'enamel',1,1,.76,0,.56);
        B('charcoal',.87,.84,.018,0,.55,.39);B(kind==='news'?'glass':'metal',.83,.80,.025,0,.55,.407);
        if(kind==='news'||kind==='mail')panel(kind==='news'?'DAILY':'POST',0,.80,.425);
        for(let j=0;j<(kind==='mail'?1:6);j++)B('ink',.51,.024,.016,0,.53-j*.046,.43);B('metal',.046,.15,.054,.34,.57,.44);},
      bollard(){C('charcoal',.39,.48,.10);C(kind==='flex'?'orange':kind==='steel'?'metal':'ink',.30,.35,.83,0,.5,0);O('metal',.61,.21,.61,0,.91,0);
        for(const y of [.58,.73])C(kind==='flex'?'white':'metal',.322,.326,.035,0,y,0);},
      planter(){if(kind==='round')pot();else{B('sand',1,.64,.75);B('soil',.89,.02,.63,0,.65);}group(0,kind==='round'?.90:.66,0,0,0,0,()=>rosette(38));},
      street(){if(kind==='curb'){B('sand',1,.18,.60);for(let j=0;j<3;j++)B('amber',.055,.009,.55,-.35+j*.35,.184);}
        else if(kind==='sign'||kind==='works'){for(const s of sides)group(0,.49,s*.17,-s*.31,0,0,()=>{
          B('oak',.94,.94,.045,0,0,0);
          if(s===1){B(kind==='works'?'orange':'ink',.84,.78,.015,0,0,.031);panel(kind==='works'?'ROAD WORK':'OPEN',0,.08,.042);}
        });}
        else if(kind==='clock'){C('ink',.07,.10,1.4);cyl('ink',.32,.32,.14,0,1.48,0,'z');cyl('ivory',.29,.29,.014,0,1.48,.08,'z');rod('ink',[0,1.48,.09],[.14,1.60,.09],.013);rod('ink',[0,1.48,.09],[-.18,1.48,.09],.013);}
        else{C(kind==='hydrant'?'red':'metal',.21,.28,.72);O(kind==='hydrant'?'red':'metal',.54,.25,.54,0,.72,0);
          if(kind==='hydrant')for(const s of sides)cyl('red',.13,.14,.21,s*.24,.49,0,'x');else{C('metal',.43,.19,.18,0,.78,0);tube('chrome',[[.18,.85,0],[.18,1.01,0],[0,1.0,0]],.023);}}},
      vessel:pot,
      market(){frame();if(['fruit','olives','flowers'].includes(kind)){for(const x of sides)B('oak',.045,.79,.045,x*.46,1.24,-.32);
        for(let i=0;i<7;i++)B(i%2?'ivory':'teal',.16,.045,1.06,(i-3)*.16,1.63).rotation.x=-.12;}
        for(let i=0;i<15;i++)produce(kind,(i%5-2)*.18,.86,(Math.floor(i/5)-1)*.23,.12);},
      crate(){B('walnut',1,.06,.79);for(const s of sides)for(let j=0;j<3;j++){B('oak',1,.075,.04,0,.1+j*.10,s*.39);B('oak',.04,.075,.78,s*.48,.1+j*.10,0);}
        for(let i=0;i<12;i++)produce(kind,(i%4-1.5)*.217,.12,(Math.floor(i/4)-1)*.225,.19);},
      facade(){if(kind==='awning'){for(let i=0;i<9;i++){B(i%2?'white':'clay',.12,.035,.9,(i-4)*.12,.32).rotation.x=.20;B(i%2?'white':'clay',.12,.12,.03,(i-4)*.12,.18,.44);}}
        else if(kind==='balcony')make.rail();else if(kind==='plaque'){B('white',1,.62,.08);panel('VIA DEL MARE',0,.31,.042,.93);}
        else if(kind==='flowers'){B('clay',1,.34,.43);for(let i=0;i<10;i++)produce('flowers',random()*.8-.4,.34,random()*.3-.15,.14);}
        else{for(let j=0;j<(kind==='paired'?2:1);j++){const x=j*.57;B('ink',.55,1,.05,x,.5);
          for(let i=0;i<12;i++)B(kind==='paired'?'teal':'blue',.5,.067,.055,x,.06+i*.079,.042).rotation.x=.25;
          for(const s of sides)B('teal',.036,1,.07,x+s*.26,.5,.04);}}},
      stone(){if(kind==='bench'){plankBench(false,true);return;}
        if(kind==='wall'){for(let j=0;j<4;j++)for(let i=0;i<5;i++)jagged('sand',(i-2)*.23+(j%2)*.07,.1+j*.165,0,.32,.24,.45);return;}
        if(kind==='trough'){B('sand',1,.13,.63);for(const s of sides){B('sand',1,.33,.065,0,.22,s*.29);B('sand',.07,.33,.56,s*.47,.22);}return;}
        C('sand',.49,.47,.42);C('ink',.40,.40,.01,0,.425);ring('ivory',.45,.43,.045);
        if(kind==='well'){for(const s of sides)B('oak',.065,.65,.065,s*.40,.73);B('walnut',.91,.06,.08,0,1.04);rod('kraft',[0,1,0],[0,.5,0],.012);}
        else{C('sand',.09,.15,.46,0,.63);C('ivory',.27,.09,.15,0,.85);}},
      cafe(){if(kind==='table'||kind==='square'){C('charcoal',.26,.35,.07);C('charcoal',.045,.06,.72,0,.40);if(kind==='square')B('oak',1,.06,.98,0,.8);else C('ivory',.5,.50,.055,0,.8);}
        else if(kind==='chair'){legs(.46);B('kraft',.92,.07,.84,0,.50);
          for(const x of sides)rod('oak',[x*.41,.40,-.38],[x*.41,.93,-.44],.037);
          for(let j=0;j<6;j++)B('kraft',.84,.036,.05,0,.63+j*.052,-.42);
          for(let j=0;j<12;j++)B('walnut',.019,.004,.8,j*.071-.39,.537);}else if(kind==='menu'){for(const s of sides)B('walnut',.8,.96,.06,0,.48,s*.16).rotation.x=s*.25;B('ink',.69,.71,.04,0,.50,.18).rotation.x=.25;panel('MENU',0,.61,.20,.52);}
        else{C('sand',.17,.2,.06);C('oak',.024,.024,1.22,0,.64);C('clay',.04,.63,.19,0,1.22);}},
      harbor(){if(kind==='coil'){for(let i=0;i<7;i++)ring('kraft',.17+i*.043,.035+i*.003,.024);}
        else if(kind==='float'){tube('kraft',[[-.6,.06,0],[-.23,.04,.12],[.19,.042,-.05],[.6,.05,.1]],.014);for(let j=0;j<5;j++)O('orange',.15,.12,.12,-.50+j*.24,.065,.05);}
        else if(kind==='lantern'){C('metal',.24,.27,.09);C('glass',.19,.18,.38,0,.28);C('navy',.05,.25,.14,0,.51);for(let i=0;i<4;i++){let a=i*tau/4;rod('metal',[.18*Math.cos(a),.09,.18*Math.sin(a)],[.19*Math.cos(a),.47,.19*Math.sin(a)],.014);}}
        else if(kind==='net'){for(const x of sides)B('oak',.05,1,.05,x*.5,.5);for(let i=0;i<11;i++){rod('kraft',[-.5,.15+i*.075,0],[.5,.15+i*.075,0],.009);rod('kraft',[-.5+i*.1,.15,0],[-.5+i*.1,.90,0],.009);}}
        else{for(let j=0;j<8;j++)group(j*.10,0,0,0,0,Math.PI/2,()=>ring('kraft',.21*(1-.045*j),0,.012));for(let i=0;i<14;i++){const a=i*tau/14;rod('oak',[0,.21*Math.sin(a),.21*Math.cos(a)],[.7,.15*Math.sin(a),.15*Math.cos(a)],.007);}}},
      garden(){if(kind==='tiles'){for(let j=0;j<6;j++)for(let i=0;i<3;i++){const geo=new T.CylinderGeometry(.13,.12,.54,12,1,true,0,Math.PI);const o=mesh('clay',geo,(i-1)*.23,.07+j*.028,0);o.rotation.x=Math.PI/2;}return;}
        if(kind==='chimney'){C('clay',.30,.37,.17);C('clay',.24,.29,.70,0,.48);ring('clay',.24,.85,.035);C('ink',.20,.20,.009,0,.85);return;}
        for(const x of sides)for(const z of kind==='pergola'?sides:[0])B('oak',.05,1,.05,x*.49,.5,z*.42);
        if(kind==='pergola'){for(let i=0;i<7;i++)B('walnut',.05,.065,1.03,i*.16-.48,1.04);}
        else if(kind==='arch'){tube('teal',[[-.49,.89,0],[-.38,1.15,0],[0,1.3,0],[.38,1.15,0],[.49,.89,0]],.032);for(let j=0;j<20;j++)produce('flowers',-.48+random()*.13,j*.048,0,.07);}
        else for(let i=0;i<7;i++){B('oak',.94,.025,.02,0,.12+i*.13);B('oak',.025,.88,.02,-.43+i*.14,.5,.018);}},
      rock(){const m=e.id.includes('basalt')?'charcoal':e.id.includes('red')?'clay':e.id.includes('granite')?'metal':'sand';
        if(kind==='arch'){for(const s of sides)jagged(m,s*.35,.35,0,.36,.79,.64);jagged(m,0,.72,0,1.12,.27,.59);}
        else if(kind==='cap'){jagged(m,0,.36,0,.5,.88,.52);jagged(m,.035,.81,.01,.96,.35,.75);}
        else if(kind==='layer'){for(let i=0;i<5;i++)jagged(i%2?'kraft':m,i*.023,.09+i*.12,0,1.14-i*.055,.25,.76-i*.026);}
        else if(kind==='split'){for(const s of sides)jagged(m,s*.23,.46,0,.54,.97+s*.14,.81);}
        else if(kind==='spire'){C(m,.09,.37,.84);jagged(m,0,.85,0,.23,.36,.25);}
        else jagged(m,0,.43,0,1,.93,.91,kind==='round'?2:0);},
      groundform(){const flat=['salt','clay'].includes(kind);
        if(kind==='dune'||kind==='crescent'){for(let i=-8;i<=8;i++){let t=i/8;O('sand',.24,.12+.43*(1-t*t),.67*(1-.68*t*t),t*.56,.02,kind==='crescent'?.45*t*t:.06*Math.sin(i));}return;}
        for(let i=0;i<(flat?38:kind==='crystal'?14:62);i++){
          const a=random()*tau,r=Math.sqrt(random()),x=.56*r*Math.cos(a),z=.38*r*Math.sin(a),sz=.08+random()*.16;
          if(kind==='crystal'){const spike=cyl('ivory',.014,.065,.22+random()*.43,x*.55,.14,z*.55,'y',5);spike.rotation.z=.7*x;}
          else jagged(flat?(kind==='salt'?'ivory':'clay'):i%3?'sand':'walnut',x,sz*.12,z,flat?.24:sz,flat?.05:sz*(kind==='scree'?1:.5),flat?.16:sz*.8,0);}},
      cactus(){if(kind==='pads'||kind==='cholla'){for(let i=0;i<5;i++){const a=i*2.4;
          for(let j=0;j<3;j++){const o=O('leaf',.19,.33,kind==='cholla'?.14:.068,.12*j*Math.cos(a),.13+j*.21,.12*j*Math.sin(a));o.rotation.set(.28*Math.sin(a),a,-.32*Math.cos(a));if(j===2)O('clay',.064,.09,.054,o.position.x,o.position.y+.15,o.position.z);}}return;}
        function ribbed(x,z,r,h,y=0){O('leaf',r*2,h,r*2,x,y+h/2,z);for(let j=0;j<13;j++){
          const a=j*tau/13;const pts=[.05,.24,.5,.76,.95].map(t=>[x+Math.cos(a)*r*Math.sqrt(1-(2*t-1)**2),y+h*t,z+Math.sin(a)*r*Math.sqrt(1-(2*t-1)**2)]);
          tube('lime',pts,r*.048,12);}}
        const radial=kind==='barrel'||kind==='colony';ribbed(0,0,radial?.31:.13,radial?.56:1);
        if(kind==='arms'){for(const s of sides){tube('leaf',[[0,.43,0],[s*.22,.46,0],[s*.25,.59,0]],.064);ribbed(s*.25,0,.071,.35,.51);}}
        if(kind==='pipes'||kind==='colony')for(let j=0;j<6;j++){let a=j*2.4;ribbed(.22*Math.cos(a),.19*Math.sin(a),radial?.17:.092,.35+random()*.42);}},
      rosette(){rosette(kind==='spoon'?110:kind==='yucca'?69:42,kind==='flower');},
      scrub(){if(kind==='grass'){rosette(90);return;}
        if(kind==='snag'||kind==='fallen'){const stem=[[0,0,0],[-.06,.32,0],[.04,.64,.03],[.12,1,.02]];
          group(0,0,0,0,0,kind==='fallen'?1.28:0,()=>{tube('sand',stem,.061);for(let i=0;i<9;i++){
            const t=i/11+.15,a=i*2.4,p=[.06*t,t,0],q=[.29*Math.cos(a),t+.19,.23*Math.sin(a)];
            rod('sand',p,q,.025);rod('kraft',q,[q[0]*1.32,q[1]+.12,q[2]*1.25],.012);}});return;}
        if(kind==='tangle'){for(let i=0;i<42;i++){const a=i*2.4,b=random()*tau,pts=[];
          for(let j=0;j<7;j++){const t=b+j*.48;pts.push([.45*Math.cos(t)*Math.cos(a),.44+.39*Math.sin(t),.44*Math.cos(t)*Math.sin(a)]);}
          tube(i%3?'kraft':'walnut',pts,.008,14);}return;}
        const dry=['snag','fallen','tangle','whips'].includes(kind);
        for(let i=0;i<(kind==='tangle'?56:22);i++){const a=i*2.4,r=.15+random()*.37,h=.25+random()*.58;
          const tip=[r*Math.cos(a),h,r*Math.sin(a)],mid=[tip[0]*.54,h*.43,tip[2]*.48];
          tube(dry?'walnut':'leaf',[[0,0,0],mid,tip],dry?.014:.009,9);
          for(let j=0;j<5;j++){const t=.3+j*.15,p=tip.map(v=>v*t),q=[p[0]+.09*Math.cos(a+j),p[1]+.09,p[2]+.09*Math.sin(a+j)];
            rod('walnut',p,q,.006);if(!dry)leaf(kind==='silver'?'felt':i%3?'leaf':'lime',p,q,.029);
            if(kind==='yellow'||kind==='whips'&&j===4)O(kind==='yellow'?'amber':'red',.039,.05,.04,...q);}
        }},
      herb(){for(let i=0;i<25;i++){const a=i*2.4,r=random()*.41,h=.25+random()*.47;const x=r*Math.cos(a),z=r*Math.sin(a);
        rod('leaf',[x*.3,0,z*.3],[x,h,z],.007);for(let j=0;j<6;j++){let t=.25+j*.13,angle=a+j*2.4;
          leaf(kind==='silver'?'felt':j%3?'leaf':'lime',[x*t,h*t,z*t],[x*t+.11*Math.cos(angle),h*t+.055,z*t+.11*Math.sin(angle)],kind==='needle'?.007:kind==='mat'?.018:.033);}
        if(kind==='lavender')for(let j=0;j<4;j++)O('wool',.036,.042,.036,x,h+j*.032,z);}},
      weed(){rosette(kind==='grass'?56:19);if(kind==='grass')return;
        for(let i=0;i<6;i++){let a=i*2.4,x=.17*Math.cos(a),z=.17*Math.sin(a),h=.42+random()*.44;
          rod('leaf',[0,.02,0],[x,h,z],.009);for(let j=1;j<5;j++)leaf('leaf',[x*j/5,h*j/5,z*j/5],[x*j/5+.11*Math.cos(a+j),h*j/5+.06,z*j/5+.11*Math.sin(a+j)],.028);
          O(kind==='yellow'?'amber':kind==='thistle'?'clay':'lime',.07,kind==='yellow'?.035:.10,.07,x,h,z);}},
      tree(){const bark=kind==='birch'?'ivory':'walnut';C(bark,.048,.095,.63,0,.315);
        if(kind==='palm'){for(let i=0;i<15;i++){let a=i*2.4,tip=[.54*Math.cos(a),.63+random()*.23,.54*Math.sin(a)],mid=[tip[0]*.48,1.01,tip[2]*.48];
          tube('leaf',[[0,.61,0],mid,tip],.009);for(let j=1;j<9;j++){let t=j/9,p=new T.CatmullRomCurve3([[0,.61,0],mid,tip].map(v=>new T.Vector3(...v))).getPoint(t),{x,y,z}=p;for(const s of sides)leaf('lime',[x,y,z],[x+s*.1*Math.sin(a),y-.105,z-s*.1*Math.cos(a)],.016);}}return;}
        for(let i=0;i<32;i++){const a=i*2.4,t=i/32,rad=kind==='cypress'?.22*(1-t):(.22+.24*random())*(1-.45*t),y=kind==='cypress'?.26+.79*t:.62+.37*t;
          const x=rad*Math.cos(a),z=rad*Math.sin(a);rod(bark,[0,.27+t*.35,0],[x,y,z],.018);
          jagged(kind==='olive'?(i%2?'felt':'leaf'):i%4?'leaf':'lime',x,y,z,kind==='cypress'?.21:.35,kind==='pine'?.16:.29,kind==='cypress'?.19:.34);
          if(kind==='willow')tube('leaf',[[x,y,z],[x*1.12,y-.12,z*1.1],[x*1.08,y-.35,z*1.06]],.018);}}
    };
    if(e.family==='map-kit'){
      buildMapKit(e,{...k,B,C,O,ring,leaf,jagged,random});
    }else make[e.family]();
  };
  window.interiorModels[e.id]=build;
  const model=window.buildInteriorProp(g,e);
  for(const part of model.children){
    const key=part.material.name.replace(/^interior-/,'');
    part.material=landscapeFinish(g,e,key,part.material);
  }
  const bounds=new T.Box3().setFromObject(model,true),size=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3());
  model.scale.set(e.w/size.x,e.h/size.y,e.d/size.z);
  model.position.set(-center.x*model.scale.x,-bounds.min.y*model.scale.y,-center.z*model.scale.z);
  const root=new T.Group();root.name='chokepoint/'+e.id;root.add(model);
  if(environment && environment!=='industrial')window.weatherYardProp(T,root,environment);
  return root;
};

// Chokepoint finishes carry the game's surface textures and shader hooks.
const landscapeHardware = {
  oak:'wood_pallet', walnut:'wood_pallet', metal:'steel_galv', chrome:'steel_bare',
  charcoal:'steel_dark', enamel:'paint_grey', teal:'paint_teal', red:'paint_red',
  blue:'paint_blue', rubber:'rubber'
};
const landscapePalettes = new WeakMap();
function landscapeFinish(g,e,key,source){
  const botanical=['herb','weed','rosette','cactus','tree','scrub'].includes(e.family);
  let pattern;
  if(e.family==='rock'||e.family==='groundform'||key==='sand') pattern='stone';
  if(e.category==='Riverbank'&&key==='sand') pattern='riverstone';
  if(e.category==='Village'&&key==='kraft'&&['bell-pull','mail-slots'].includes(e.design))pattern='brass';
  if(key==='soil') pattern='earth';
  if(key==='clay'&&['vessel','garden','map-kit'].includes(e.family)) pattern='pottery';
  if(botanical&&['walnut','sand','kraft'].includes(key)||e.family==='tree'&&key==='ivory') pattern='bark';
  if(['leaf','lime'].includes(key)||botanical&&['enamel','felt'].includes(key)){
    pattern=e.family==='cactus'?'cactus':e.family==='tree'&&e.design!=='palm'?'canopy':'blade';
  }
  if(!pattern){
    if(key==='red'&&['crate','market','scrub'].includes(e.family))return source;
    return landscapeHardware[key]?g.mats.get(landscapeHardware[key]):source;
  }
  let cache=landscapePalettes.get(g);
  if(!cache){cache=new Map();landscapePalettes.set(g,cache);}
  const id=pattern+'/'+key;
  if(cache.has(id))return cache.get(id);
  const T=g.THREE, m=source.clone(),size=256;
  const canvas=()=>Object.assign(document.createElement('canvas'),{width:size,height:size});
  const color=canvas().getContext('2d'),height=canvas().getContext('2d');
  const rgb=color.createImageData(size,size), relief=height.createImageData(size,size);
  // Periodic value noise keeps the eddies and grain continuous around a lathed surface.
  function hash(x,y){
    let n=Math.imul(x+93,1597334677)^Math.imul(y+17,3812015801);
    n=Math.imul(n^(n>>>16),2246822519); return ((n^(n>>>13))>>>0)/4294967296;
  }
  function noise(u,v,nx,ny){
    const x=u*nx,y=v*ny,i=Math.floor(x),j=Math.floor(y);
    let a=x-i,b=y-j;a*=a*(3-2*a);b*=b*(3-2*b);
    const sample=(dx,dy)=>hash((i+dx)%nx,(j+dy)%ny);
    return (1-b)*((1-a)*sample(0,0)+a*sample(1,0))+b*((1-a)*sample(0,1)+a*sample(1,1));
  }
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const u=x/size,v=y/size,cloud=noise(u,v,5,6),chips=noise(u,v,31,29),grit=hash(x,y);
    let h=.35*cloud+.35*chips+.3*grit,tone=h;
    if(pattern==='riverstone'){
      const seam=Math.max(0,1-Math.abs(cloud-.43)*24);
      h=.42*chips+.26*grit+.32*cloud-.18*seam;
      tone=.22+.42*cloud+.27*chips+.12*grit-.25*seam;
    }else if(pattern==='brass'){
      h=.58+.09*chips+.04*grit;tone=.38*cloud+.31*chips+.23*grit;
    }else if(pattern==='stone'){
      const bed=Math.sin(6.283*(v*9+.8*cloud+.13*chips));
      tone=.48*cloud+.23*chips+.20*grit+.16*bed;h=tone;
    }else if(pattern==='pottery'){
      const rings=Math.sin(6.283*(v*38+.4*cloud));
      h=.42*cloud+.24*chips+.23*grit+.11*rings;
      tone=h+.23*Math.max(0,1-v*5)*cloud;
    }else if(pattern==='bark'){
      h=.6*noise(u+.024*cloud,v,45,4)+.27*chips+.13*grit;tone=h;
    }else if(pattern==='blade'){
      const edge=Math.abs(u-.5),mid=Math.exp(-edge*68);
      const vein=Math.pow(.5+.5*Math.cos(6.283*(v*8-edge*5)),9);
      h=.32+.25*mid+.18*vein+.2*chips;tone=.25+.43*(1-edge*2)+.22*mid+.17*vein+.22*(cloud-.5);
    }else if(pattern==='cactus'){
      const dot=Math.hypot((u*16+Math.floor(v*18)%2*.5)%1-.5,(v*18)%1-.5);
      h=.35+.24*Math.cos(u*16*6.283)+.25*cloud+.14*chips;
      tone=h+(dot<.13?.55:0);
    }else if(pattern==='canopy'){
      h=.33*cloud+.47*chips+.20*grit;tone=h+.19*Math.sin(16*cloud+6*chips);
    }
    const i=(y*size+x)*4;
    for(let c=0;c<3;c++){
      rgb.data[i+c]=111+tone*136+(cloud-.5)*(c===0?21:c===2?-20:0);
      if(pattern==='riverstone'){
        const moss=Math.max(0,(cloud*.70+chips*.30-.48)*2.9);
        rgb.data[i+c]+=moss*[-23,19,-42][c];
      }
      relief.data[i+c]=h*230;
    }
    rgb.data[i+3]=relief.data[i+3]=255;
  }
  color.putImageData(rgb,0,0);height.putImageData(relief,0,0);
  m.map=new T.CanvasTexture(color.canvas);m.map.colorSpace=T.SRGBColorSpace;
  m.bumpMap=new T.CanvasTexture(height.canvas);
  for(const tex of [m.map,m.bumpMap]){tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=4;}
  if(pattern==='riverstone')m.color.setHex(0x909688);
  m.bumpScale={riverstone:.013,brass:.0015,stone:.028,pottery:.006,bark:.016,blade:.001,cactus:.004,earth:.009,canopy:.011}[pattern];
  m.metalness=0;m.roughness=pattern==='blade'||pattern==='cactus'?.65:.9;
  if(pattern==='brass'){m.metalness=.69;m.roughness=.42;}
  cache.set(id,m);return m;
}

function buildMapKit(entry,k){
  const {T,B,C,O,ring,leaf,jagged,random,rod,tube,group,mesh,label}=k;
  const sides=[-1,1],tau=Math.PI*2,wood='oak',stone='sand',iron='charcoal',rope='kraft';
  const repeat=(n,draw)=>{for(let i=0;i<n;i++)draw(i);};
  function turned(material,profile,x=0,y=0,z=0){
    return mesh(material,new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),36),x,y,z);
  }
  function hoop(material,r,y,t,x=0,z=0){
    group(x,0,z,0,0,0,()=>ring(material,r,y,t));
  }
  function wraps(x,y,z,r,count){
    repeat(count,i=>hoop(rope,r,y+i*.029,.016,x,z));
  }
  function frame(w,h,d,m=wood){
    for(const x of sides)for(const z of sides)B(m,.05,h,.05,x*w/2,h/2,z*d/2);
  }
  function bottle(x,y,z){
    turned('teal',[[.001,0],[.054,.005],[.054,.21],[.024,.245],[.021,.31],[.026,.315]],x,y,z);
    C('kraft',.020,.020,.025,x,y+.325,z);
  }
  function slats(w,y,d,n){
    repeat(n,i=>B(wood,w,.035,d/n*.87,0,y,d*((i+.5)/n-.5)));
  }
  function vessel(m,r,h,x=0,y=0,z=0){
    turned(m,[[.001,0],[r*.72,.005],[r*.78,h*.15],[r,h*.96],[r,h],[r*.88,h],[r*.83,h*.22],[.001,h*.2]],x,y,z);
  }
  function basket(x,y,z,r,h){
    vessel('walnut',r,h,x,y,z);
    repeat(9,i=>hoop(rope,r*(.79+.207*i/8),y+h*(.18+.79*i/8),.012,x,z));
    repeat(14,i=>{const a=tau*i/14;rod(wood,[x+r*.77*Math.cos(a),y+.03,z+r*.77*Math.sin(a)],
      [x+r*Math.cos(a),y+h,z+r*Math.sin(a)],.009);});
  }
  function paddle(x,angle){
    group(x,.77,0,0,0,angle,()=>{
      C(wood,.024,.024,1.10,0,.13,0);O(wood,.23,.53,.053,0,-.47,0);
      B('walnut',.095,.033,.042,0,.69);});
  }
  function carvedSteps(x,y,z,n){
    repeat(n,i=>{B('soil',.09,.027,.022,x+i*.075,y+i*.06,z);
      B('soil',.023,.081,.022,x+i*.075+.035,y+i*.06+.028,z);});
  }
  const recipes={
    'bridge-anchor'(){
      B(stone,.72,.23,.61);for(const s of sides){const x=s*.18;C('walnut',.11,.14,.99,x,.63,0);wraps(x,.57,0,.133,4);}
      rod(wood,[-.37,.9,0],[.37,.9,0],.085);
      for(const s of sides)tube(rope,[[s*.21,.86,.07],[s*.10,.66,.17],[s*.06,.39,.26]],.039);
    },
    'spare-deck'(){
      repeat(18,i=>{const a=i*.55,r=.095+i*.011,x=r*Math.cos(a),y=.31+r*Math.sin(a);
        B(wood,.115,.052,.88,x,y,0).rotation.z=a+1.57;});
      for(const z of sides)group(0,.31,z*.29,Math.PI/2,0,0,()=>ring(rope,.27,0,.021));
    },
    'bridge-cleat'(){
      for(const s of sides){C('walnut',.13,.16,.82,s*.39,.41,0);wraps(s*.39,.56,0,.147,4);}
      for(const z of sides)tube(rope,[[-.48,.62,z*.10],[-.11,.49,z*.14],[.39,.62,z*.14]],.024);
    },
    'rope-ladder'(){
      for(const s of sides)tube(rope,[[s*.28,0,0],[s*.24,.70,.02],[s*.27,1.44,0],[s*.25,2.3,0]],.022);
      repeat(8,i=>{rod(wood,[-.28,.12+i*.285,0],[.28,.13+i*.285,0],.026);
        for(const s of sides)O(rope,.067,.064,.06,s*.26,.13+i*.285,0);});
    },
    canoe(){
      // Each section has an outside and an inside rim so the hull stays hollow.
      const pos=[],uv=[];
      function section(t){
        const f=.055+.945*Math.sin(Math.PI*t)**.7, lift=.21*(1-f),x=(t-.5)*2;
        return [[-.40,.39],[-.30,.12],[-.10,.02],[.10,.02],[.30,.12],[.40,.39],[.36,.39],[.26,.15],[.08,.067],[-.08,.067],[-.26,.15],[-.36,.39]].map(([z,y])=>[x,y+lift,z*f]);
      }
      repeat(24,i=>{const a=section(i/24),b=section((i+1)/24);repeat(a.length,j=>{
        const n=(j+1)%a.length;
        for(const [row,idx,t] of [[a,j,i],[b,n,i+1],[a,n,i],[a,j,i],[b,j,i+1],[b,n,i+1]]){
          pos.push(...row[idx]);uv.push(t/24,idx/a.length);}
      });});
      const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
      geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.computeVertexNormals();mesh('walnut',geo,0,0,0);
      for(const s of sides){B(wood,.15,.043,.54,s*.43,.29,0);O('walnut',.066,.31,.062,s*1,.42,0);}
    },
    paddles(){for(const s of sides)paddle(s*.045,s*.47);B(wood,.48,.055,.043,0,.81,-.054);},
    'fish-weir'(){
      for(const s of sides)group(0,0,0,0,s*.58,0,()=>{
        repeat(12,i=>{let x=s*(.07+i*.082);rod(wood,[x,0,0],[x+.02,.69+random()*.18,0],.027);});
        for(const y of [.19,.52])rod(rope,[s*.04,y,.025],[s*.99,y,.025],.019);
      });
    },
    'rain-spout'(){
      B(stone,.53,.52,.19,0,.26,-.27);B(stone,.40,.12,.76,0,.22,.03);
      for(const s of sides){B(stone,.081,.14,.76,s*.16,.34,.03);B(stone,.12,.095,.38,s*.12,.13,-.05);}
    },
    'stone-flume'(){
      repeat(4,i=>{const x=(i-1.5)*.37;B(stone,.365,.085,.57,x,.047);
        for(const s of sides)B(stone,.365,.24,.11,x,.18,s*.237);});
      for(const z of sides)B('soil',1.44,.012,.016,0,.095,z*.17);
    },
    'water-gauge'(){
      B(stone,.32,.15,.30);B('walnut',.19,1.28,.16,0,.76);
      repeat(13,i=>B(i%3?'kraft':'ivory',i%3?.073:.14,.018,.013,-.015,.28+i*.083,.082));
    },
    'glyph-stela'(){
      B(stone,.78,.16,.37);B(stone,.62,1.22,.23,0,.77);B(stone,.68,.11,.29,0,1.42);
      for(const s of sides)B('soil',.021,1.04,.012,s*.258,.79,.119);
      repeat(3,i=>{carvedSteps(-.19,.34+i*.33,.124,3);O('teal',.088,.087,.025,.125,.45+i*.33,.128);});
    },
    frieze(){
      B(stone,1.48,.44,.11);for(const y of [.04,.39])B(stone,1.50,.061,.16,0,y);
      repeat(5,i=>carvedSteps(-.66+i*.28,.11,.066,3));
    },
    'sun-disc'(){
      k.cyl(stone,.42,.42,.095,0,.42,0,'z');k.cyl('teal',.13,.13,.034,0,.42,.065,'z');
      repeat(16,i=>{const a=tau*i/16;B(stone,.045,.14,.042,.26*Math.sin(a),.42+.26*Math.cos(a),.061).rotation.z=-a;});
    },
    lintel(){
      B(stone,.36,.29,.53,-.50,.145);B(stone,.38,.24,.51,.49,.12);
      group(-.12,.31,0,0,0,-.10,()=>{B(stone,1.23,.29,.51);carvedSteps(-.46,.09,.26,3);});
      jagged(stone,.70,.25,.08,.44,.4,.47);jagged(stone,.44,.09,.38,.27,.16,.21);
    },
    'column-foot'(){
      B(stone,.94,.14,.90);B(stone,.81,.12,.78,0,.20);
      k.cyl(stone,.30,.37,.15,0,.335,0,'y',8);k.cyl(stone,.27,.29,.33,0,.56,0,'y',8);
      repeat(7,i=>jagged(stone,(random()-.5)*.35,.69,(random()-.5)*.32,.20,.12+random()*.13,.17));
    },
    'tripod-bowl'(){
      repeat(3,i=>{const a=tau*i/3;rod('clay',[.14*Math.cos(a),.11,.14*Math.sin(a)],[.18*Math.cos(a),.02,.18*Math.sin(a)],.036);});
      turned('clay',[[.001,.09],[.13,.09],[.21,.17],[.235,.26],[.216,.26],[.18,.175],[.001,.12]]);
      hoop('clay',.226,.245,.016);repeat(12,i=>{const a=tau*i/12;O('kraft',.025,.027,.025,.216*Math.cos(a),.205,.216*Math.sin(a));});
    },
    'incense-cup'(){
      turned('clay',[[.001,0],[.18,0],[.11,.06],[.085,.16],[.18,.23],[.20,.32],[.17,.32],[.001,.23]]);
      repeat(12,i=>{const a=tau*i/12;C('clay',.023,.029,.12,.181*Math.cos(a),.37,.181*Math.sin(a));});
      hoop('clay',.181,.434,.032);
    },
    'grinding-slab'(){
      for(const x of sides)for(const z of sides)O(stone,.10,.12,.10,x*.22,.056,z*.14);
      B(stone,.65,.083,.39,0,.13);for(const s of sides)B(stone,.64,.047,.054,0,.19,s*.17);
      rod(stone,[-.18,.209,-.19],[-.08,.213,.18],.057);
    },
    'reed-bundle'(){
      repeat(39,i=>{const a=i*2.4,r=.028*Math.sqrt(i),y=.21+r*Math.sin(a),z=r*Math.cos(a);
        rod(i%4?rope:wood,[-.59-random()*.14,y,z],[.59+random()*.14,y+.032*random(),z],.022);});
      for(const s of sides)group(s*.32,.21,0,0,0,Math.PI/2,()=>wraps(0,0,0,.19,3));
    },
    'fern-niche'(){
      B(stone,.8,.12,.40);for(const s of sides)repeat(4,i=>B(stone,.16,.17,.32,s*.31,.21+.174*i));
      B(stone,.80,.12,.37,0,.89);B('soil',.46,.69,.04,0,.46,-.14);
      repeat(10,i=>{const a=i*2.4,x=.29*Math.cos(a),z=.24+.19*Math.sin(a);
        rod('leaf',[0,.12,.06],[x,.54,z],.009);
        repeat(5,j=>{const t=.18+j*.15;for(const s of sides)leaf('lime',[x*t,.12+.42*t,.06+(z-.06)*t],[x*t+s*.074*(1-t),.18+.42*t,.09+(z-.06)*t],.017);});});
    },
    'wine-press'(){
      B('walnut',.84,.11,.66);for(const s of sides)B(iron,.065,1.22,.067,s*.34,.68);
      B('walnut',.83,.115,.13,0,1.24);vessel(wood,.29,.58,0,.12);
      for(const y of [.22,.59])hoop(iron,y===.22?.24:.28,y,.022);
      repeat(18,i=>{const a=tau*i/18;rod('walnut',[.22*Math.cos(a),.15,.22*Math.sin(a)],[.29*Math.cos(a),.69,.29*Math.sin(a)],.011);});
      C(iron,.23,.23,.07,0,.75);C('metal',.035,.035,.61,0,1.07);
      repeat(11,i=>hoop(iron,.039,.84+i*.036,.009));
      rod(wood,[-.22,1.39,0],[.23,1.39,0],.025);
    },
    'bottle-rack'(){
      frame(.91,1.02,.42);
      repeat(3,i=>{const y=.14+i*.30;slats(.95,y,.46,4);repeat(6,j=>{
        group((j-2.5)*.144,y+.11,-.05,1.30,0,0,()=>bottle(0,0,0));});});
    },
    demijohn(){
      turned('teal',[[.001,.03],[.15,.03],[.20,.17],[.19,.33],[.14,.41],[.044,.48],[.04,.61],[.051,.62]]);
      C(rope,.036,.038,.043,0,.637);basket(0,0,0,.206,.29);
      for(const s of sides)tube(rope,[[s*.15,.21,0],[s*.255,.315,0],[s*.234,.38,0],[s*.16,.32,0]],.016);
    },
    'cask-cradle'(){
      for(const z of sides){B('walnut',.76,.09,.12,0,.05,z*.29);
        for(const x of sides)B(wood,.10,.25,.12,x*.23,.17,z*.29).rotation.z=-x*.48;}
      group(0,.53,-.40,Math.PI/2,0,0,()=>{
        turned(wood,[[.001,0],[.29,0],[.35,.20],[.37,.40],[.35,.60],[.29,.8],[.001,.8]]);
        for(const [y,r] of [[.03,.301],[.18,.346],[.62,.346],[.77,.301]])hoop(iron,r,y,.018);
      });
      rod('metal',[0,.38,.39],[0,.38,.49],.021);C('metal',.021,.021,.06,0,.352,.49);
      B('walnut',.106,.023,.023,0,.416,.464);
    },
    'grape-hod'(){
      basket(0,0,0,.22,.44);for(const s of sides)tube('walnut',[[s*.15,.40,-.11],[s*.17,.49,-.25],[s*.16,.14,-.27],[s*.10,.09,-.12]],.021);
      repeat(49,i=>{let a=i*2.4,r=.024*Math.sqrt(i);O(i%4?'leather':'felt',.052,.06,.052,r*Math.cos(a),.44+.075*(1-r/.19),r*Math.sin(a));});
    },
    'bread-rack'(){
      frame(.88,1.25,.43);repeat(4,i=>{const y=.12+i*.32;slats(.90,y,.45,5);
        repeat(3,j=>{const x=(j-1)*.27;O('kraft',.19,.122,.35,x,y+.072,0);
          repeat(3,n=>B('putty',.105,.008,.017,x,y+.126,(n-1)*.073).rotation.y=.4);});});
    },
    'bread-peels'(){
      B('walnut',.63,.070,.045,0,.98,-.047);
      for(const s of sides)group(s*.16,0,0,0,0,s*.054,()=>{
        O(wood,.26,.33,.041,0,.19,0);B(wood,.043,.87,.033,0,.69);
        k.cyl(iron,.021,.021,.033,0,.985,.016,'z');});
    },
    'flour-scale'(){
      B(iron,.43,.07,.24);turned('teal',[[.15,.06],[.10,.12],[.056,.25],[.06,.29]]);
      rod(iron,[-.23,.27,0],[.24,.26,0],.029);
      for(const s of sides){C('metal',.025,.035,.11,s*.21,.304);
        turned(s>0?'metal':'walnut',[[.012,0],[.09,.01],[.144,.063],[.137,.063],[.012,.013]],s*.21,.361);}
    },
    'pasta-frame'(){
      for(const x of sides){B(wood,.065,.04,.34,x*.30,.023);C(wood,.019,.024,.51,x*.30,.27);}
      rod(wood,[-.35,.51,0],[.35,.51,0],.023);
      repeat(28,i=>{const x=(i-13.5)*.019,h=.12+.046*random();
        tube('kraft',[[x,h,.045],[x,.49,.027],[x,.53,0],[x,.49,-.024],[x,h+.038,-.05]],.0065,12);});
    },
    'coffee-mill'(){
      B('walnut',.22,.16,.20);B(wood,.18,.069,.024,0,.071,.109);O('metal',.029,.029,.034,0,.072,.129);
      turned(iron,[[.076,.155],[.058,.19],[.104,.273],[.099,.277],[.047,.21]]);
      C('metal',.012,.016,.095,0,.242);rod('metal',[0,.287,0],[.108,.305,0],.010);
      O(wood,.048,.066,.047,.112,.332,0);
    },
    'produce-cart'(){
      slats(.73,.48,.74,6);
      for(const s of sides){B(wood,.035,.14,.81,s*.35,.55);B(wood,.74,.14,.035,0,.55,s*.39);
        group(s*.43,.315,0,0,0,Math.PI/2,()=>{
          ring(iron,.30,0,.029);C('walnut',.048,.048,.095);
          repeat(10,i=>rod(wood,[0,0,0],[.28*Math.cos(i*tau/10),0,.28*Math.sin(i*tau/10)],.014));});
        rod(wood,[s*.30,.44,.26],[s*.30,.63,.91],.025);B('walnut',.04,.39,.04,s*.24,.20,-.29);}
      repeat(24,i=>{const x=(i%6-2.5)*.107,z=(Math.floor(i/6)-1.5)*.14;
        O(i%6<3?'amber':'clay',.105,.099,.103,x,.56+.017*random(),z);});
    },
    'awning-roll'(){
      for(const s of sides){const x=s*.80;B(iron,.087,.29,.06,x,.45,-.14);
        rod(iron,[x,.33,-.11],[x,.49,.15],.021);}
      k.cyl('wool',.104,.104,1.70,0,.51,.12,'x');
      repeat(12,i=>{const x=(i-5.5)*.137;k.cyl(i%2?'putty':'wool',.109,.109,.136,x,.51,.12,'x');
        B(i%2?'putty':'wool',.136,.13,.021,x,.444,.214);});
      tube('metal',[[.87,.51,.12],[.87,.14,.12],[.94,.14,.12],[.94,.067,.12]],.013);
    },
    'tile-number'(){
      B(stone,.37,.198,.034);for(const s of sides){B('ivory',.167,.161,.014,s*.085,.1,.023);
        label(s<0?'2':'7',.138,.134,s*.085,.1,.031,'#ede2be','#264b67');}
      for(const x of sides)for(const y of [.025,.173])k.cyl('metal',.007,.007,.007,x*.169,y,.026,'z');
    },
    'mail-slots'(){
      B('walnut',.51,.60,.063);
      repeat(6,i=>{const x=(i%2-.5)*.245,y=.105+Math.floor(i/2)*.19;
        B('kraft',.224,.173,.027,x,y,.042);B(iron,.159,.027,.01,x,y+.024,.061);
        B('metal',.171,.018,.026,x,y+.043,.067);label(String(i+1),.049,.034,x,y-.045,.062,'#ece6cd','#3c3026');});
    },
    'bell-pull'(){
      B('walnut',.15,.37,.04,0,.36,-.12);tube(iron,[[0,.45,-.11],[0,.52,0],[0,.50,.13],[0,.44,.15]],.019);
      turned('kraft',[[.125,0],[.123,.025],[.086,.059],[.062,.143],[.034,.16]],0,.269,.15);
      O(iron,.044,.052,.044,0,.269,.15);rod('metal',[.068,.28,.15],[.068,.072,.15],.007);
      O(wood,.034,.075,.034,.067,.049,.15);
    },
    'laundry-frame'(){
      for(const s of sides)for(const t of sides)rod(wood,[s*.57,0,t*.25],[s*.57,.94,-t*.22],.023);
      for(const z of sides)rod(wood,[-.62,.94,z*.22],[.62,.94,z*.22],.021);
      repeat(5,i=>rod(rope,[-.57,.93,i*.10-.2],[.57,.93,i*.10-.2],.008));
      for(const s of sides){const x=s*.27,z=s*.14,m=s>0?'wool':'putty';
        B(m,.40,.42,.02,x,.73,z+.009);B(m,.40,.30,.021,x,.79,z-.027);
        for(const k of sides)B(wood,.019,.057,.032,x+k*.15,.931,z);}
    },
    'watering-can'(){
      vessel('metal',.137,.21);tube('metal',[[-.10,.08,0],[-.235,.12,0],[-.23,.215,0],[-.11,.203,0]],.019);
      rod('metal',[.095,.055,0],[.266,.217,0],.028);
      O('metal',.092,.061,.084,.28,.23,0);repeat(7,i=>O(iron,.008,.008,.008,.31,.227+.016*Math.sin(i),.02*Math.cos(i)));
    },
    'potting-shelf'(){
      frame(.80,.99,.34);for(const y of [.12,.56,.97])slats(.87,y,.39,4);
      repeat(8,i=>{const x=(i%4-1.5)*.19,y=i<4?.585:.993;
        vessel('clay',.075,.105,x,y);C('soil',.064,.06,.008,x,y+.09);
        repeat(6,j=>{const a=j*2.4+i;leaf('leaf',[x,y+.09,0],[x+.089*Math.cos(a),y+.16+.04*random(),.079*Math.sin(a)],.021);});});
    },
    'oil-tins'(){
      repeat(3,i=>{const x=(i-1)*.18,z=(i%2)*.10,m=i%2?'teal':'enamel';
        B(m,.162,.287,.14,x,.145,z);for(const y of [.012,.281])B('metal',.166,.014,.146,x,y,z);
        C('metal',.023,.023,.021,x-.044,.303,z+.029);
        tube('metal',[[x-.04,.288,z-.03],[x-.04,.317,z-.03],[x+.035,.317,z-.03],[x+.035,.288,z-.03]],.007);
        label('OLIO',.127,.089,x,.159,z+.072,'#dfcd94','#48593a');});
    },
    'umbrella-stand'(){
      vessel('clay',.145,.36);hoop('clay',.145,.351,.014);
      for(const s of sides)group(s*.05,.29,0,0,0,s*.16,()=>{
        turned(s>0?'navy':'wool',[[.014,0],[.056,.08],[.067,.30],[.031,.37],[.018,.40]]);
        tube('walnut',[[0,.39,0],[0,.495,0],[.044,.51,0],[.059,.476,0]],.011);});
    }
  };
  recipes[entry.design]();
}
