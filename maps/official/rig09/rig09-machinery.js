
// Local equipment frames use metres, +Y up, +Z facing the service aisle.
// Curved parts are copied into the deck's static material batches, just like
// the rectangular steelwork. No separate meshes or lights per fitting.
function addRig09Machinery({T,layout,draw,k,cube,panel}){
  const sides=[-1,1],tau=2*Math.PI,up=new T.Vector3(0,1,0);
  const {iron,steel,black,rubber,dark,rust,yellow,white,red,blue}=k;

  function station([x,y,z],yaw=0){
    const c=Math.cos(yaw),s=Math.sin(yaw);
    const at=([u,v,w])=>[x+c*u-s*w,y+v,z+s*u+c*w];
    const bar=(m,a,b,w,h=w)=>draw.beam(m,at(a),at(b),w,h);
    function box(m,u,v,w,l,h,d,shade=1){
      if(Math.abs(c*s)<.0001){
        const [X,Y,Z]=at([u,v,w]);
        cube(m,X,Y,Z,Math.abs(c*l)+Math.abs(s*d),h,Math.abs(c*d)+Math.abs(s*l),shade);
      }else bar(m,[u-l/2,v+h/2,w],[u+l/2,v+h/2,w],d,h);
    }
    function sign(id,u,v,w,l,h,side=1){
      panel(id,...at([u,v,w]),l,h,-s*side,c*side);
    }
    function mesh(m,g,origin,axis){
      const part=new T.Mesh(g,m);
      part.position.copy(origin);
      part.quaternion.setFromUnitVectors(up,axis);
      draw.model(part);
      g.dispose();
    }
    function tube(m,a,b,r,n=12,R=r,open=false){
      const p=new T.Vector3(...at(a)),d=new T.Vector3(...at(b)).sub(p);
      const length=d.length(),g=new T.CylinderGeometry(R,r,length,n,1,open);
      const uv=g.attributes.uv;
      for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*tau*r,uv.getY(i)*length);
      mesh(m,g,p.addScaledVector(d,.5),d.normalize());
    }
    // A turned profile of [axial distance, radius] pairs. Use arc length for
    // the chart so the finish wraps the dished ends with no stretching.
    function turn(m,center,axis,profile,n=20){
      const g=new T.LatheGeometry(profile.map(([u,r])=>new T.Vector2(r,u)),n);
      let arc=0;
      const radius=Math.max(...profile.map(p=>p[1]));
      for(const [j,[u,r]] of profile.entries()){
        if(j)arc+=Math.hypot(u-profile[j-1][0],r-profile[j-1][1]);
        for(let i=0;i<=n;i++)g.attributes.uv.setXY(i*profile.length+j,i/n*tau*radius,arc);
      }
      mesh(m,g,new T.Vector3(...at(center)),new T.Vector3(c*axis[0]-s*axis[2],axis[1],s*axis[0]+c*axis[2]));
    }
    function pipe(m,path,r,n=10){
      const spline=new T.CatmullRomCurve3(path.map(p=>new T.Vector3(...at(p))));
      const g=new T.TubeGeometry(spline,path.length*2,r,n);
      const uv=g.attributes.uv,len=spline.getLength();
      for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*len,uv.getY(i)*tau*r);
      draw.model(new T.Mesh(g,m));
      g.dispose();
    }
    function handwheel(u,v,w,r){
      const part=new T.TorusGeometry(r,.018,6,16);
      const obj=new T.Mesh(part,red);
      obj.position.set(...at([u,v,w]));obj.rotation.y=-yaw;
      draw.model(obj);part.dispose();
      for(let i=0;i<3;i++)bar(red,[u,v,w],[u+r*Math.cos(i*tau/3),v+r*Math.sin(i*tau/3),w],.026);
      tube(steel,[u,v,w-.12],[u,v,w+.036],.036,8);
    }
    function dial(u,v,w){
      tube(dark,[u,v,w-.09],[u,v,w],.129,16);
      tube(steel,[u,v,w],[u,v,w+.011],.123,16);
      sign('gauge',u,v-.119,w+.013,.238,.238);
    }
    return {at,bar,box,sign,tube,turn,pipe,handwheel,dial};
  }
  const X=[1,0,0],Y=[0,1,0],Z=[0,0,1];

  // Two welded saddles support each vessel. Relief manifold over the crown,
  // clean-out hatch on the end, instrument branch on the aisle side.
  function separator({box,tube,turn,pipe,handwheel,dial,sign}){
    const y=1.28;
    box(iron,0,0,0,6.5,.16,2.36);
    box(dark,0,.16,0,6.2,.085,2.16);
    for(const u of [-1.86,1.86]){
      box(steel,u,.245,0,.49,.58,1.85);
      box(iron,u,.245,0,.62,.11,1.97);
      for(const side of sides)box(rust,u,.37,.92*side,.31,.3,.026);
    }
    turn(steel,[0,y,0],X,[[-3.02,0],[-3.01,.26],[-2.97,.52],[-2.9,.72],[-2.78,.87],[-2.63,.957],[-2.48,.98],
      [2.48,.98],[2.63,.957],[2.78,.87],[2.9,.72],[2.97,.52],[3.01,.26],[3.02,0]],32);
    for(const u of [-2.53,-1.86,0,1.86,2.53]){
      const b=Math.abs(u)===1.86?.097:.021;
      tube(b>.05?iron:dark,[u-b,y,0],[u+b,y,0],.997,32,undefined,true);
      tube(steel,[u+b,y,0],[u+b+.025,y,0],1.003,32,undefined,true);
    }
    for(const s of sides){
      tube(dark,[2.94*s,y,0],[3.12*s,y,0],.47,20);
      tube(steel,[3.12*s,y,0],[3.184*s,y,0],.49,20);
      tube(iron,[3.184*s,y,0],[3.21*s,y,0],.36,20);
      for(let i=0;i<8;i++){
        const v=y+.428*Math.sin(i*tau/8),w=.428*Math.cos(i*tau/8);
        tube(iron,[3.18*s,v,w],[3.235*s,v,w],.04,6);
      }
      box(dark,-.82,1.08,s*.979,1.04,.39,.047);
      sign('rating',-.82,1.1,s*1.005,.99,.35,s);
      // Drain cocks and fixed saddle bolts below the shell.
      for(const u of [-1.86,1.86]){
        box(iron,u,.325,s*.978,.468,.057,.176);
        for(const dx of [-.171,.171])tube(steel,[u+dx,.367,s*.993],[u+dx,.45,s*.993],.048,6);
      }
      tube(blue,[3.211*s,y,0],[3.222*s,y,0],.281,20);
      for(const w of [-.146,.146])box(steel,3.229*s,y-.067,w,.041,.135,.051);
      box(steel,3.245*s,y-.025,0,.032,.053,.322);
      box(iron,-.82,.914,s*.986,.913,.117,.072);
      box(yellow,-.82,.934,s*1.026,.863,.077,.017);
    }
    pipe(iron,[[-2.18,2.1,0],[-2.18,2.32,0],[-2.12,2.43,0],[-2,2.46,0],[1.02,2.46,0],[1.14,2.43,0],[1.2,2.32,0],[1.2,2.1,0]],.108,14);
    for(const u of [-1.55,.7]){
      tube(rust,[u-.035,2.46,0],[u+.035,2.46,0],.14,16);
      tube(steel,[u+.035,2.46,0],[u+.079,2.46,0],.14,16);
    }
    tube(iron,[-.86,2.08,0],[-.86,2.46,0],.16,14);
    tube(steel,[-.86,2.26,0],[-.86,2.32,0],.217,12);
    for(const u of [.43,1.48])tube(iron,[u,y,.87],[u,y,1.1],.105);
    tube(steel,[.43,y,1.075],[1.48,y,1.075],.059);
    tube(iron,[1.48,y,1.075],[1.48,1.76,1.075],.033);
    dial(1.48,1.76,1.12);
    handwheel(.43,y,1.16,.201);
    // Sight glass with the red high-level threshold on the reverse aisle.
    for(const u of [.67,1.034]){
      for(const v of [.79,1.77])tube(iron,[u,v,-.75],[u,v,-1.072],.088,10);
      tube(steel,[u,.79,-1.044],[u,1.77,-1.044],.039,8);
    }
    box(dark,.852,.737,-1.04,.267,1.06,.07);
    box(white,.852,.809,-1.081,.195,.924,.022);
    box(blue,.814,.828,-1.101,.066,.543,.021);
    for(let i=0;i<11;i++)box(i===9?red:iron,.9,.864+i*.08,-1.099,.07,.022,.021);
  }

  function pump({box,tube,turn,pipe,handwheel,dial,sign}){
    box(dark,0,0,0,4,.16,2);
    box(iron,0,.16,0,3.93,.21,1.91);
    box(rust,0,.37,0,3.86,.088,1.85);
    box(dark,.91,.458,0,1.52,.34,.88);
    const y=.987;
    turn(blue,[.91,y,0],X,[[-.85,0],[-.85,.38],[-.8,.46],[-.75,.48],[.64,.48],[.72,.46],[.8,.38],[.8,0]],22);
    for(const u of [.25,1.48])tube(iron,[u-.04,y,0],[u+.04,y,0],.518,22);
    for(let i=0;i<16;i++){
      const v=y+.487*Math.sin(tau*i/16),w=.487*Math.cos(tau*i/16);
      box(blue,.86,v-.032,w,1.07,.064,.064);
    }
    tube(dark,[1.71,y,0],[1.79,y,0],.35,18);
    for(let i=-3;i<=3;i++)box(iron,1.798,y-.29,i*.082,.032,.58,.029);
    box(blue,.84,1.317,0,.58,.235,.44);
    box(steel,.84,1.552,0,.627,.048,.477);
    tube(steel,[-.61,y,0],[.08,y,0],.206,16);
    tube(yellow,[-.42,y,0],[-.1,y,0],.296,16);
    box(dark,-.814,.46,0,.65,.3,.91);
    tube(red,[-1.159,y,0],[-.522,y,0],.472,22);
    for(const u of [-1.118,-.579])tube(iron,[u-.048,y,0],[u+.048,y,0],.52,22);
    tube(rust,[-1.54,y,0],[-1.145,y,0],.14);
    pipe(steel,[[-1.51,.988,0],[-1.68,.988,0],[-1.79,.937,.06],[-1.803,.831,.242],[-1.803,.83,.473],
      [-1.74,.83,.62],[-1.58,.83,.72],[1.498,.83,.72],[1.718,.82,.72],[1.83,.72,.72],[1.83,.4,.72]],.114);
    for(const u of [-1.33,-.34,1.38])tube(iron,[u-.068,.83,.72],[u+.068,.83,.72],.158,14);
    tube(red,[-.89,.83,.72],[-.89,.83,.847],.133);
    handwheel(-.89,.83,.955,.184);
    tube(iron,[-.34,.83,.705],[-.34,1.304,.705],.029,8);
    dial(-.34,1.304,.762);
    box(iron,.84,1.04,.51,.62,.29,.21);
    sign('rating',.84,1.082,.619,.539,.192);
    // Return line to the skid base, opposite the metered outlet.
    pipe(iron,[[-.927,.951,-.32],[-.927,.951,-.584],[-.891,.951,-.703],[-.782,.951,-.768],
      [.896,.951,-.768],[.988,.858,-.768],[.988,.401,-.768]],.083,8);
    for(const u of [-.606,.671])tube(steel,[u-.047,.951,-.768],[u+.047,.951,-.768],.129,10);
    for(const s of sides){
      for(const u of [-1.766,-.502,.446,1.767]){
        box(iron,u,.456,s*.822,.17,.029,.174);
        tube(steel,[u,.485,s*.822],[u,.548,s*.822],.058,6);
      }
      // Compressible gasket between the two pump flanges.
      for(let i=0;i<10;i++){
        const a=tau*i/10,v=y+.431*Math.cos(a),w=.431*Math.sin(a);
        const u=s>0?-.526:-1.169;
        tube(steel,[u,v,w],[u+s*.066,v,w],.042,6);
      }
      box(iron,0,.156,s*.962,3.88,.182,.043);
      box(k.stripe,-1.394,.162,s*.987,1.01,.164,.02);
      box(k.stripe,1.394,.162,s*.987,1.01,.164,.02);
      box(dark,0,.156,s*.991,1.133,.202,.023);
      sign('notice2',0,.164,s*1.006,.56,.187,s);
    }
    for(const u of [-1.404,-1.258]){
      tube(steel,[u,y,0],[u+.071,y,0],.228,12);
      tube(iron,[u,.83,.72],[u+.05,.83,.72],.167,12);
    }
    pipe(black,[[.81,1.415,-.18],[.81,1.41,-.556],[.744,1.29,-.665],[.393,1.135,-.65],
      [.19,.88,-.594],[.11,.521,-.59],[.11,.42,-.59]],.032,6);
  }

  function cabinet({box,sign,tube}){
    box(dark,0,0,0,2.4,.13,1);
    box(blue,0,.13,0,2.38,1.796,.915);
    box(steel,0,1.926,0,2.4,.074,1);
    for(const s of sides){
      const u=.585*s;
      box(iron,u,.17,.466,1.134,1.698,.027);
      box(blue,u,.192,.485,1.097,1.654,.014,1.184);
      box(black,.147*s,.857,.5,.077,.324,.043);
      box(steel,.147*s,.902,.528,.036,.242,.018);
      for(const v of [.37,1.57])box(steel,s*1.137,v,.475,.058,.126,.043);
      for(let i=0;i<6;i++)box(dark,u,.353+i*.041,.496,.572,.024,.029);
      box(dark,u,1.36,-.471,.82,.268,.044);
      for(let i=0;i<5;i++)box(blue,u,1.379+.049*i,-.496,.798,.032,.021);
    }
    sign('hazard',-.588,1.226,.496,.372,.372);
    box(black,.63,1.434,.503,.601,.213,.036);
    for(const u of [.486,.778])box(k.glass,u,1.458,.525,.241,.165,.015);
    box(black,.63,1.077,.503,.601,.264,.036);
    for(const [j,m] of [k.amber,k.glow,red].entries())tube(m,[.44+.19*j,1.207,.518],[.44+.19*j,1.207,.55],.046,10);
  }

  function winch({bar,box,tube,turn,sign,pipe}){
    box(iron,0,0,0,4.2,.19,2.4);
    box(rust,0,.19,0,4.12,.14,2.34);
    const y=1.172;
    tube(dark,[-1.94,y,0],[1.86,y,0],.306,22);
    // Rounded wire windings on a spool, between the brake disc and gearbox.
    const winding=[];
    for(let i=0;i<20;i++){
      const x=-1.14+.096*i;
      winding.push([x,.656],[x+.029,.698],[x+.066,.698]);
    }
    winding.push([.78,.656]);
    turn(iron,[0,y,0],X,winding,20);
    for(const u of [-1.211,.831]){
      const s=Math.sign(u);
      tube(yellow,[u-.084,y,0],[u+.084,y,0],.827,28);
      tube(rust,[u+.084*s,y,0],[u+.123*s,y,0],.75,28);
      for(const w of [-.818,.818]){
        bar(blue,[u+.204*s,.354,w],[u+.204*s,y,0],.23,.245);
        box(steel,u+.204*s,.33,w,.429,.097,.586);
      }
      tube(blue,[u+.08*s,y,0],[u+.358*s,y,0],.427,20);
      tube(steel,[u+.358*s,y,0],[u+.399*s,y,0],.264,16);
      box(dark,u+.204*s,.35,0,.24,.349,1.83);
    }
    tube(blue,[1.19,y,0],[1.962,y,0],.476,22);
    tube(steel,[1.962,y,0],[2.013,y,0],.399,22);
    tube(iron,[2.013,y,0],[2.056,y,0],.329,20);
    tube(steel,[2.056,y,0],[2.08,y,0],.159,16);
    tube(dark,[2.079,y,0],[2.094,y,0],.091,8);
    box(blue,1.583,.33,0,.762,.687,.856);
    box(dark,1.62,.78,.415,.744,.417,.213);
    sign('swl',1.62,.901,.524,.655,.176);
    for(const side of sides){
      tube(steel,[-1.98,.421,side*1.068],[2,.421,side*1.068],.104);
      for(const u of [-1.37,1.049])box(yellow,u,.354,side*1.039,.16,.188,.232);
      for(const u of [-1.78,-.561,.494,1.791]){
        tube(iron,[u-.046,.421,side*1.068],[u+.046,.421,side*1.068],.136,12);
        box(steel,u,.063,side*1.197,.144,.114,.009);
      }
      for(let i=0;i<8;i++){
        const a=i*tau/8,v=y+.256*Math.cos(a),z=.256*Math.sin(a);
        tube(steel,[side<0?-1.925:2.046,v,z],[side<0?-1.961:2.086,v,z],.036,6);
      }
      box(k.stripe,-1.791,.196,side*1.17,.517,.128,.016);
      box(k.stripe,1.791,.196,side*1.17,.517,.128,.016);
    }
    box(iron,-1.742,.33,0,.538,.819,1.058);
    box(k.stripe,-1.746,.397,.533,.482,.176,.019);
    box(dark,-1.748,.642,.535,.471,.429,.041);
    for(let i=0;i<3;i++)tube([red,k.amber,k.cool][i],[-1.896+i*.146,.871,.54],[-1.896+i*.146,.871,.601],.049,8);
    for(let i=0;i<5;i++)box(steel,1.599,.462+i*.06,.442,.632,.025,.056);
    for(const z of [-.664,.664])pipe(black,[[1.382,1.379,0],[1.34,1.367,z],[1.193,1.241,z*1.14],
      [1.099,.768,z*1.19],[1.046,.552,z*1.15],[.926,.327,z*1.13]],.049,8);
  }

  function pipes({at,box,turn}){
    // Dark inset ends under bright steel lips read as hollow drill pipe.
    box(dark,0,0,0,3.2,.18,6);
    box(iron,0,.18,0,3.06,.09,5.98);
    for(let j=0;j<3;j++)for(let i=0;i<6;i++){
      const u=(i-2.5)*.447,v=.49+.444*j;
      const L=2.99-.026*((i+3*j)%4);
      turn((i+3*j)%4===0?rust:iron,[u,v,0],Z,[[-L,.216],[L,.216]],12);
      for(const s of sides){
        turn(steel,[u,v,0],[0,0,s],[[L-.048,.219],[L,.219],[L,.177],[L-.07,.177]],12);
        const end=Array.from({length:12},(_,j)=>at([u+.194*Math.cos(j*tau/12),v+.194*Math.sin(j*tau/12),s*(L-.068)]));
        draw.polygon(black,end,[0,0,s]);
      }
    }
    for(const w of [-2.14,0,2.14]){
      for(const s of sides)box(yellow,s*1.423,.18,w,.14,1.47,.16);
      box(yellow,0,1.59,w,2.815,.057,.16);
      box(iron,0,1.637,w,2.913,.013,.119);
    }
  }

  function derrick({box,bar,sign,tube,turn}){
    const levels=[[0,4],[5.3,3.634],[10.61,3.18],[15.326,2.778],[19.932,2.362],[23.643,2.051],[26.61,1.79],[29.13,1.58]];
    // Work from the true leg spacing at each elevation. Keep the braces at
    // the first tier above the passages around the rotary table.
    for(const a of sides)for(const b of sides){
      box(dark,a*4,0,b*4,1,.24,1);
      box(rust,a*4,.24,b*4,.84,.22,.84);
      box(yellow,a*4,.46,b*4,.728,1.246,.728);
      box(iron,a*4,1.706,b*4,.679,.377,.679);
      for(let i=1;i<levels.length;i++){
        const [y0,r0]=levels[i-1],[y1,r1]=levels[i];
        const p=[a*r0,y0,b*r0],q=[a*r1,y1,b*r1];
        bar(iron,p,q,.405,.379);
        bar(steel,[a*(r0+.197),y0,b*r0],[a*(r1+.197),y1,b*r1],.397,.039);
        box(iron,q[0],y1-.27,q[2],.53,.558,.53);
        if(i===1)continue;
        const r=r0-.064,t=r1-.064;
        if(a<0)bar(iron,q,[-a*r1,y1,b*r1],.231,.267);
        if(b<0)bar(iron,q,[a*r1,y1,-b*r1],.231,.267);
        bar(dark,[a*r,y0,b*r],[-a*t,y1,b*t],.145,.182);
        bar(iron,[a*r0,y0,b*r0],[a*r1,y1,-b*r1],.162,.176);
      }
    }
    for(const side of sides){
      box(iron,0,5.163,side*3.636,7.4,.272,.233);
      box(iron,side*3.636,5.163,0,.233,.272,7.4);
    }

    // The ladder and hoisting lines pass through the open centre of each
    // platform. The crown sheaves sit astride the opening at the top.
    for(const [y,r,h] of [[15.32,3.526,1.07],[29.11,2.477,.524]]){
      for(const s of sides){
        box(iron,0,y-.242,s*(r-.396),2*r,.274,.792);
        box(iron,s*(r-.396),y-.242,0,.792,.274,2*r-1.584);
        box(white,0,y-.325,s*r,2*r,h,.12);
        box(white,s*r,y-.324,0,.134,h,2*r-.12);
        for(const v of [y+h-.305,y+h+.151,y+h+.589]){
          box(dark,0,v,s*r,2*r,.053,.059);
          box(dark,s*r,v,0,.059,.053,2*r);
        }
        for(let j=0;j<=5;j++){
          const u=r*(j*.4-1);
          box(iron,u,y,s*r,.066,h+.635,.065);
          if(j>0&&j<5)box(iron,s*r,y,u,.066,h+.635,.065);
        }
        for(const u of [-r+.14,r-.14])box(rust,u,y-.29,s*(r+.065),.162,h-.076,.031);
        if(y<20)sign('derrick',0,y-.294,s*(r+.067),4.182,1.002,s);
      }
    }
    for(const s of sides){
      bar(steel,[3.505,4.928,s*.313],[1.487,29.028,s*.313],.071);
      tube(iron,[s*.59,29.156,-.71],[s*.59,29.156,.71],.586,16);
      box(iron,0,29.041,s*.771,4.268,.179,.211);
      box(red,s*2.06,29.132,2.13,.23,.492,.23);
      box(k.amber,s*2.06,29.624,2.13,.192,.246,.192);
      for(const t of sides)bar(black,[s*.39,29.225,t*.372],[s*.39,9.106,t*.372],.068);
    }
    for(let i=0;i<49;i++){
      const x=3.505-2.018*i/48;
      box(steel,x,4.928+24.1*i/48,0,.049,.056,.651);
    }

    // Hoist and rotary drive on a steel skirt matching the central hull.
    box(iron,0,0,0,5,.284,5);
    box(dark,0,.284,0,4.89,2.482,4.864);
    box(steel,0,2.766,0,5,.234,5);
    for(const s of sides){
      for(let i=0;i<6;i++){
        const u=-2.026+.809*i;
        box(blue,u,.374,s*2.448,.765,2.315,.073,.91+.035*(i%3));
        box(blue,s*2.447,.374,u,.078,2.314,.765);
        for(const v of [1.98,2.105,2.23,2.355])box(iron,u,v,s*2.488,.585,.067,.041);
      }
      box(yellow,0,.325,s*2.49,4.875,.177,.065);
      sign('hazard',.4,1.151,s*2.494,.482,.482,s);
      sign('rating',-.4,1.388,s*2.494,.69,.234,s);
      box(iron,s*2.486,1.713,0,.055,.285,4.733);
      box(yellow,s*2.485,.308,0,.041,.127,4.81);
      for(const v of [.653,.867,1.081])tube(steel,[s*2.488,v,-1.936],[s*2.488,v,1.936],.054,8);
      for(const w of [-1.85,0,1.85])box(iron,s*2.493,.599,w,.11,.559,.082);
      for(const w of [-1.604,1.604]){
        box(dark,s*2.495,2.065,w,.03,.452,1.387);
        for(let i=0;i<5;i++)box(iron,s*2.516,2.077+i*.086,w,.049,.056,1.315);
      }
      for(const u of [-1.624,1.624]){
        box(dark,u,.796,s*2.475,.879,.871,.082);
        for(let i=0;i<7;i++)box(iron,u,.839+i*.114,s*2.529,.855,.063,.044);
      }
    }
    turn(iron,[0,3,0],Y,[[0,1.792],[.264,1.792],[.314,1.492],[.38,1.492],[.38,1.096],[.622,.634]],28);
    tube(rust,[0,3.516,0],[0,7.554,0],.322,16);
    tube(dark,[0,5.64,0],[0,5.914,0],.446,16);
    turn(yellow,[0,7.04,0],Y,[[0,.451],[.32,.484],[1.061,.871],[2.138,.871],[2.404,.648],[2.404,0]],12);
    for(const s of sides){
      tube(dark,[0,8.641,.809*s],[0,8.641,.949*s],.465,18);
      tube(steel,[0,8.641,.949*s],[0,8.641,.98*s],.201);
    }
  }

  // Twin falls through a travelling block and a steel throat with a latch.
  function hook({bar,box,pipe,tube},x,bottom,top){
    for(const s of sides){
      bar(black,[x+s*.181,top,0],[x+s*.181,bottom+.88,0],.032);
      tube(iron,[x,bottom+.89,.113*s],[x,bottom+.89,.183*s],.223);
    }
    box(red,x,bottom+.555,0,.368,.54,.236);
    box(yellow,x,bottom+.668,0,.389,.133,.248);
    tube(iron,[x,bottom+.402,0],[x,bottom+.595,0],.089);
    pipe(dark,[[x,bottom+.417,0],[x-.034,bottom+.326,0],[x-.094,bottom+.218,0],
      [x-.094,bottom+.106,0],[x,bottom+.047,0],[x+.108,bottom+.086,0],[x+.157,bottom+.244,0]],.047,8);
    bar(steel,[x-.03,bottom+.343,0],[x+.157,bottom+.207,0],.025);
  }

  function crane(origin,yaw,reach,rise,auxiliary=false){
    const base=station(origin);
    if(auxiliary){
      base.box(iron,0,-.645,0,5,.644,5);
      for(const s of sides){
        for(const u of [-2.38,0,2.38]){
          base.box(yellow,u,0,s*2.38,.078,1.13,.078);
          base.box(yellow,s*2.38,0,u,.078,1.13,.078);
        }
        for(const h of [.564,1.1]){
          base.box(yellow,0,h,s*2.38,4.8,.059,.059);
          base.box(yellow,s*2.38,h,0,.059,.059,4.8);
        }
        for(const t of sides)base.bar(iron,[s*.42,-3.722,t*.42],[s*2.223,-.551,t*2.223],.272);
      }
    }
    base.box(iron,0,0,0,2.6,.238,2.6);
    base.turn(yellow,[0,0,0],Y,[[.235,1.273],[.54,1.273],[1.186,1.058],[7.406,.974],[7.824,1.341],[8.378,1.341]],26);
    for(const v of [.312,.516,2.56,5.973,7.517,8.167])base.tube(v<1?rust:iron,[0,v,0],[0,v+.117,0],v<1?1.294:v>7?1.371:1.081,24);
    for(let j=0;j<8;j++){
      const a=tau*j/8;
      base.bar(rust,[1.182*Math.cos(a),.267,1.182*Math.sin(a)],[.991*Math.cos(a),1.642,.991*Math.sin(a)],.148,.156);
    }
    const frame=station(origin,yaw);
    const {box,bar,tube}=frame;
    // Service ring just below the slewing bearing and its access ladder.
    // An annulus keeps the outer grating clear of the derrick silhouette.
    base.turn(iron,[0,6.05,0],Y,[[0,1.02],[0,1.92],[.18,1.92],[.18,1.02]],24);
    for(let i=0;i<16;i++){
      const point=(j,y,r=1.864)=>[r*Math.cos(tau*j/16),y,r*Math.sin(tau*j/16)];
      bar(yellow,point(i,6.23),point(i,7.301),.062);
      if(i!==7)for(const h of [6.774,7.271])bar(yellow,point(i,h),point(i+1,h),.061);
      if(i%2===0)bar(iron,point(i,5.04,1),point(i,6.08,1.788),.109);
    }
    for(const s of sides){
      bar(steel,[-1.142,.31,s*.296],[-1.142,6.147,s*.296],.072);
      for(const y of [1.82,3.428,5.22])bar(iron,[-1.157,y,s*.296],[-.891,y,s*.296],.075);
      box(k.glow,.044,5.97,s*1.606,1.071,.103,.282);
    }
    for(let j=0;j<17;j++)bar(yellow,[-1.173,.625+j*.322,-.298],[-1.173,.625+j*.322,.298],.046);
    box(iron,-.21,8.37,0,5.345,.399,3.572);
    box(yellow,-.21,8.769,0,5.326,.219,3.554);
    // Ballast, power pack vents and forward operator cab.
    box(yellow,-1.2,8.988,0,3.321,2.389,3.386);
    box(iron,-1.253,11.377,0,3.417,.111,3.578);
    box(rust,-2.859,9.147,0,.2,1.812,3.426);
    for(const s of sides){
      box(dark,-1.654,9.468,s*1.702,1.513,1.124,.042);
      for(let j=0;j<7;j++)box(iron,-1.654,9.489+j*.154,1.744*s,1.497,.073,.076);
      box(white,-.154,9.134,1.731*s,.674,.127,.089);
    }
    box(yellow,1.357,8.988,1.111,1.742,.78,1.377);
    box(k.glass,1.357,9.768,1.111,1.736,1.438,1.353);
    box(yellow,1.357,11.206,1.111,1.923,.18,1.586);
    for(const u of [.535,1.365,2.19])for(const w of [.48,1.742])box(yellow,u,9.745,w,.107,1.478,.11);
    box(black,2.046,11.386,1.326,.234,.078,.234);
    box(k.amber,2.046,11.464,1.326,.151,.179,.151);
    const end=2.086+reach,top=9.645+rise;
    // Four tapered chords and the diagonal web, kept square to the jib.
    const hyp=Math.hypot(reach,rise);
    function jib(t,d,w){
      const r=.823-.513*t;
      return [2.086+t*reach-d*r*rise/hyp,9.645+t*rise+d*r*reach/hyp,w*r-.572];
    }
    for(const s of sides){
      tube(iron,[2.086,9.645,-.572],[2.086,9.645,-.572+1.057*s],.339,12);
      bar(yellow,[-2.337,11.339,s*1.25],[-.88,14.636,s*.808],.183);
      bar(yellow,[.044,11.336,s*1.25],[-.88,14.636,s*.808],.197);
      bar(black,[-.88,14.636,s*.808],jib(1,1,s),.049);
      bar(black,[-.88,14.637,s*.808],jib(.69,1,s),.034);
      bar(iron,jib(0,-1,s),jib(0,1,s),.216);
      for(const t of sides)bar(yellow,jib(0,t,s),jib(1,t,s),.164);
      for(let i=0;i<14;i++){
        const d=i%2?1:-1;
        bar(yellow,jib(i/14,d,s),jib((i+1)/14,-d,s),.094);
        bar(yellow,jib(i/14,s,d),jib((i+1)/14,s,-d),.074);
      }
    }
    tube(iron,[-.88,14.636,-1.013],[-.88,14.636,1.013],.237);
    tube(dark,[end,top,-1.051],[end,top,-.093],.414,18);
    box(yellow,end,top-.34,-.572,.885,.244,1.107);
    box(k.amber,end,top+.413,-.572,.164,.202,.164);
    hook(station(frame.at([0,0,-.572]),yaw),end,top-Math.min(12,5+.55*rise),top);
  }

  function bridgeCrane(){
    const {bar,box,sign,tube}=station([78,6,27]);
    // Runways along both hall walls with corbels under the bottom flanges.
    for(const s of sides){
      for(let j=0;j<6;j++){
        const w=-7+4.8*j;
        box(iron,13.62*s,4.66,w,.35,1.37,.432);
        bar(iron,[13.689*s,4.68,w],[12.815*s,5.819,w],.21);
        box(steel,13.204*s,5.79,w,1.337,.17,.57);
      }
      box(yellow,12.99*s,5.96,5,.23,.457,26.8);
      box(yellow,12.99*s,6.417,5,.69,.11,26.8);
      box(iron,12.99*s,6.527,5,.183,.127,26.8);
      box(iron,12.99*s,6.651,0,.667,.455,4.842);
      const w=1.523*s;
      for(const h of [6.551,7.206])box(yellow,0,h,w,25.5,.121,.597);
      box(yellow,0,6.672,w,25.392,.534,.218);
      for(let i=-6;i<=6;i++)box(yellow,1.932*i,6.677,w,.053,.521,.51);
      box(iron,0,7.327,w,25.3,.097,.122);
      box(iron,-6.75,6.652,w+s*.254,2.757,.559,.118);
      sign('swl',-6.75,6.67,w+s*.319,2.696,.522,s);
      for(let j=0;j<7;j++){
        const u=-12.6+j*2.066;
        const loop=t=>[u+t*2.066,6.576-2.92*t*(1-t),w];
        for(let i=0;i<6;i++)bar(black,loop(i/6),loop((i+1)/6),.038);
      }
      box(blue,1.026,7.424,w,2.871,.228,.622);
    }
    box(iron,1.026,7.65,0,2.964,.192,3.776);
    tube(blue,[.036,7.905,0],[1.987,7.905,0],.187,16);
    for(const u of [.118,1.899])box(iron,u,7.838,0,.226,.205,.666);
    hook(station([79.026,6,27]),0,3.943,7.67);
  }

  // Enclosed survival craft slung in their davits below the west toe rail.
  // Each section specifies distance from amidships, beam and sheer.
  function lifeboat(z){
    const {at,bar,box,tube}=station([5.7,1.556,z],Math.PI/2);
    const stations=[[-4.2,.024,.44],[-3.96,.677,.318],[-3.519,1.013,.124],[-2.684,1.243,.031],
      [-1.481,1.361,0],[1.379,1.361,0],[2.52,1.215,.03],[3.38,.958,.117],[3.99,.558,.312],[4.327,.018,.419]];
    const section=[[-.886,0],[-.688,.631],[-.364,.903],[.061,1],[.174,1.014],[.226,1],[.53,.824],[.783,.474],[.852,0]];
    const skin=([u,r,h],[v,w],s)=>at([u,v*Math.min(1,r+.152)+h,s*w*r]);
    for(const s of sides){
      for(let i=1;i<stations.length;i++){
        const p=stations[i-1],q=stations[i];
        for(let j=1;j<section.length;j++){
          const a=section[j-1],b=section[j];
          draw.polygon(j===4?rubber:j===1?rust:k.orange,
            [skin(p,a,s),skin(q,a,s),skin(q,b,s),skin(p,b,s)],[-s,j-4,0],.84+.19*j/8);
        }
      }
      // Slings, lifting eyes, davits, and low gunwale grab lines.
      const u=2.657*s;
      tube(dark,[u,.689,0],[u,1.014,0],.143,10);
      bar(iron,[u,1,0],[u,3.696,0],.056);
      bar(yellow,[u,2.798,-2.412],[u,3.681,-.654],.238);
      bar(yellow,[u,3.684,-2.412],[u,3.684,.253],.248,.261);
      bar(iron,[u,2.378,-2.412],[u,4.351,-2.412],.269);
      box(iron,u,4.214,-2.521,.664,.219,.582);
      tube(rust,[u-.22,3.616,0],[u+.22,3.616,0],.228,12);
      for(let j=-2;j<=2;j++){
        box(white,j*1.171,.254,s*1.28,.266,.082,.108);
        if(j<2)bar(iron,[j*1.171,.291,s*1.339],[(j+1)*1.171,.291,s*1.339],.04);
      }
    }
    box(k.orange,.134,.516,0,2.416,.444,1.532);
    box(k.glass,.124,.96,0,2.383,.555,1.476);
    box(k.orange,.124,1.515,0,2.512,.14,1.595);
    for(const u of [-1.041,.136,1.254])for(const s of sides)box(k.orange,u,.95,s*.71,.084,.587,.094);
    for(const u of [-1.91,1.896])tube(white,[u,.755,0],[u,.936,0],.389,16);
    box(k.amber,.84,1.655,0,.179,.191,.184);
  }

  const models={derrick,winch,pipes,separator,pump,cabinet};
  for(const {kind,position,size} of layout.props){
    if(kind==='crane'){
      if(position[0]<20)crane(position,-2.729,22,5.1);
      else crane(position,.756,11,15.96);
    }else if(models[kind]){
      // Face the controls into the working aisle on the actual storey.
      const [x,y,z]=position,f=layout.at(x,z,y);
      const reverse=(kind==='cabinet'||kind==='pump'||kind==='separator')&&z>(f.z0+f.z1)/2;
      const yaw=kind==='separator'&&size[2]>size[0]?(x>(f.x0+f.x1)/2?1:-1)*Math.PI/2:reverse?Math.PI:0;
      models[kind](station(position,yaw));
    }
  }
  crane([63.5,10,8],-.487,17.823,12.125,true);
  bridgeCrane();
  lifeboat(30);
  lifeboat(41);
}

export { addRig09Machinery };
