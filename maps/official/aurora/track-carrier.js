// Tracked section, cab and instrument shelter share the same three-height
// envelope as the playable hulls. Forward is north (-Z) on both carriers.
export function carrier({x,y,z},m,k,print,light,unit) {
  const {box,beam,face,lathe}=m;
  const {dark,steel,white,snow,orange,glass,glow,rubber,amber,hull}=k;
  const at=(a,b,c)=>[x+a,y+b,z+c];
  const block=(mat,a,b,c,w,h,d,shade=1,top=mat)=>
    box(mat,...at(a-w/2,b,c-d/2),...at(a+w/2,b+h,c+d/2),{shade,top});
  const rod=(mat,p,q,r,d=r,n=4)=>beam(mat,at(...p),at(...q),r,d,n);
  const paint=unit===0?orange:hull;
  const serial=unit===0?'west':'east';
  // Cast shoes continue around both sprockets. The road wheels are recessed
  // from the outer lip, so the glints on the hubs show through the belt.
  for(const s of [-1,1]){
    const track=[[-2.38,.38],[-2.30,.57],[-2.08,.666],[2.04,.666],[2.25,.603],
      [2.375,.42],[2.35,.265],[2.03,.026],[-2.02,.026],[-2.32,.195]];
    for(let i=0;i<track.length;i++){
      const [a,b]=track[i],[c,d]=track[(i+1)%track.length],dy=d-b,dz=c-a;
      const span=Math.hypot(dy,dz),ny=dz/span,nz=-dy/span;
      face(rubber,[at(s*.725,b,a),at(s*1.208,b,a),at(s*1.208,d,c),at(s*.725,d,c)],[0,ny,nz]);
      const inner=(u,v,w)=>at(s*u,v-ny*.061,w-nz*.061);
      face(rubber,[inner(.725,b,a),inner(1.208,b,a),inner(1.208,d,c),inner(.725,d,c)],[0,-ny,-nz]);
      const n=Math.max(1,Math.round(span/.17));
      for(let j=0;j<n;j++){
        const t=(j+.5)/n;
        // The shoe section is slightly convex on the outside of each run.
        const v=b+t*dy,u=a+t*dz,step=.043;
        const p=(q,f)=>at(q*s,v+dy*f/span,u+dz*f/span);
        face(dark,[p(.707,-step),p(1.224,-step),p(1.224,step),p(.707,step)].map(([a,b,c])=>[a,b+ny*.019,c+nz*.019]),[0,ny,nz]);
        if(ny<-.9)continue;
        beam(steel,p(.723,0),p(1.214,0),.024,.024);
      }
      for(const r of [.725,1.208]){
        const q=(dy,dz)=>at(s*r,dy,dz);
        face(dark,[q(b,a),q(d,c),q(d-ny*.062,c-nz*.062),q(b-ny*.062,a-nz*.062)],
          [s*(r>1?1:-1),0,0]);
      }
    }
    face(rubber,track.map(([f,v])=>at(s*.938,v,f)),[s,0,0],.42);
    face(rubber,track.map(([f,v])=>at(s*.725,v,f)),[-s,0,0],.42);
    for(let j=0;j<8;j++){
      const c=(j-3.5)*.59,r=j===0||j===7?.222:.271;
      const hub=(material,radius,a,b,n)=>rod(material,[s*a,.344,c],[s*b,.344,c],radius,radius,n);
      hub(rubber,r,.914,1.147,14);
      hub(hull,r*.78,1.145,1.164,14);
      hub(dark,r*.58,1.161,1.172,12);
      hub(j%3===0?paint:hull,r*.311,1.169,1.194,8);
      for(let t=0;t<4;t++){
        const a=(t+.5)*Math.PI/2,b=.344+r*.451*Math.cos(a),u=c+r*.451*Math.sin(a);
        block(steel,s*1.18,b-.015,u,.022,.03,.03);
      }
    }
    block(steel,s*.95,.694,0,.52,.064,4.51,.89,snow);
    block(dark,s*1.19,.684,0,.037,.075,4.53);
  }
  // Armored belly and tow beam leave the gap between the tracks visible.
  block(rubber,0,.524,0,1.82,.288,4.46);
  block(dark,0,.749,0,2.165,.422,4.56);
  block(paint,0,.788,-.02,2.176,.32,4.467);
  block(white,0,1.114,-.032,2.192,.113,4.547,1,snow);
  for(const s of [-1,1]){
    block(dark,s*.806,.82,-2.273,.433,.254,.089);
    block(steel,s*.811,.846,-2.316,.366,.176,.035);
    block(glow,s*.811,.866,-2.337,.296,.132,.016);
    light(...at(s*.811,.934,-2.365),0xffefcc,.13);
    block(rubber,s*.801,.653,-2.295,.645,.096,.169);
    rod(steel,[s*.978,.72,-2.31],[s*1.105,1.10,-2.31],.033,.033,6);
    for(const c of [-1.99,-.16,.12,1.92])block(steel,s*1.098,.828,c,.018,.208,.062);
    for(let j=0;j<10;j++)block(dark,s*1.094,.843,.392+j*.119,.028,.17,.064);
  }
  block(rubber,0,.796,-2.279,1.075,.335,.064);
  for(let i=0;i<6;i++)block(steel,0,.824+i*.051,-2.32,1.035,.019,.036);
  block(dark,0,.654,-2.316,.72,.169,.127);
  rod(orange,[-.247,.719,-2.385],[.247,.719,-2.385],.032,.032,8);

  // Raked glass with an insulated window gasket and two parked wipers.
  const fl=(s,u)=>at(s*(1.008-.088*u),1.23+.996*u,-2.242+.359*u);
  const aft=(s,u)=>at(s*(1.008-.088*u),1.23+.996*u,-.068-.093*u);
  const frame=(p,normal)=>{
    face(glass,p,normal);
    for(let j=0;j<4;j++)beam(white,p[j],p[(j+1)%4],.045,.045);
  };
  frame([fl(-1,0),fl(1,0),fl(1,1),fl(-1,1)],[0,.34,-1]);
  beam(white,fl(0,0),fl(0,1),.048,.036);
  face(white,[aft(-1,0),aft(1,0),aft(1,1),aft(-1,1)],[0,0,1]);
  for(const s of [-1,1]){
    frame([fl(s,0),aft(s,0),aft(s,1),fl(s,1)],[s,.1,0]);
    rod(white,[s*1.01,1.224,-.793],[s*.92,2.24,-.8],.028);
    rod(dark,[s*.853,1.276,-2.258],[s*.35,1.516,-2.175],.012);
    rod(rubber,[s*.17,1.447,-2.196],[s*.593,1.592,-2.145],.023,.017);
    rod(dark,[s*.957,1.87,-1.836],[s*1.154,1.83,-1.754],.018);
    block(rubber,s*1.141,1.595,-1.754,.151,.297,.081);
    block(steel,s*1.141,1.624,-1.709,.122,.248,.014);
    block(dark,s*1.099,.986,-.431,.031,.05,.236);
    block(rubber,s*1.12,.78,-1.282,.177,.042,1.354);
  }
  block(dark,0,2.193,-1.023,2.024,.083,1.935);
  block(white,0,2.266,-1.023,2.075,.074,1.98);
  block(snow,0,2.337,-1.024,2.052,.036,1.975);
  for(const s of [-1,1]){
    block(rubber,s*.634,2.239,-2.057,.585,.126,.127);
    for(let i=0;i<4;i++)block(glow,s*.634+(i-1.5)*.131,2.269,-2.13,.102,.068,.018);
  }
  lathe(dark,x,y+2.359,z-.62,[[0,.12],[.031,.101]],12);
  lathe(amber,x,y+2.39,z-.62,[[0,.087],[.094,.079],[.12,.054]],12);
  // Aerial on an insulated mount. Grab irons and step plates stay tight
  // to the cab so the tracked hull remains the outer walking boundary.
  lathe(rubber,x+.76,y+2.355,z-.38,[[0,.096],[.09,.085],[.131,.039]],8);
  rod(steel,[.76,2.48,-.38],[.76,3.01,-.22],.011,.011,6);
  for(const s of [-1,1]){
    block(dark,s*1.107,.795,-1.81,.069,.314,.17);
    for(const b of [.91,1.083])block(steel,s*1.16,b,-1.81,.107,.021,.078);
    rod(orange,[s*1.196,.91,-1.81],[s*1.196,1.103,-1.81],.021,.021,6);
    for(const u of [-1.95,-.202]){
      block(rubber,s*1.113,.89,u,.034,.122,.13);
      block(amber,s*1.137,.92,u,.019,.062,.091);
    }
    for(const u of [-1.55,-.88])block(dark,s*1.158,.68,u,.055,.128,.064);
    block(steel,s*1.165,.672,-1.215,.114,.036,.762);
    for(let j=0;j<6;j++)block(rubber,s*1.169,.706,-1.53+j*.131,.121,.011,.04);
    // Edge of a heated windscreen and two reflective stripes.
    for(const ratio of [.12,.16])beam(hull,fl(s,ratio),fl(0,ratio),.008);
    for(const b of [1.015,1.064])block(white,s*1.1,b,-1.105,.013,.024,.958);
    block(dark,s*.848,2.078,1.035,.057,.053,1.767);
    for(const z of [.253,1.818]){
      block(steel,s*.846,2.119,z,.08,.07,.087);
    }
    rod(steel,[s*.85,2.181,.208],[s*.85,2.181,1.867],.024);
  }
  // Refrigerated equipment pod. Two diagonal safety panels, captive straps
  // and a unit plate are visible from the actual player start on either side.
  block(rubber,0,1.223,1.154,2.031,.815,2.178);
  block(white,0,2.021,1.154,2.079,.064,2.221,1,snow);
  for(const s of [-1,1]){
    block(white,s*1.016,1.232,1.157,.044,.772,2.149);
    block(paint,s*1.041,1.289,1.157,.012,.126,2.144);
    for(const c of [.182,1.901]){
      block(dark,s*1.048,1.225,c,.036,.806,.066);
      block(steel,s*1.074,1.488,c,.044,.136,.107);
    }
    const plate=(u,v)=>at(s*1.048,v,1.069-u*s);
    print(serial,[plate(-.713,1.465),plate(.713,1.465),plate(.713,1.913),plate(-.713,1.913)],[s,0,0]);
    block(white,s*.507,1.244,2.245,.965,.752,.075);
    block(rubber,s*.507,1.552,2.294,.733,.38,.04);
    block(glass,s*.507,1.588,2.316,.649,.313,.015);
    block(dark,s*.149,1.384,2.297,.154,.045,.035);
    for(const b of [1.319,1.851])block(steel,s*.935,b,2.3,.166,.073,.051);
    block(rubber,s*.797,.845,2.299,.342,.197,.068);
    block(amber,s*.797,.89,2.338,.242,.088,.027);
    block(dark,s*.49,.617,2.289,.878,.153,.205);
  }
  for(const s of [-1,1]){
    // Rear door seals, heated glazing and a fold-down recovery eye.
    for(const b of [1.655,1.728,1.801])block(hull,s*.507,b,2.326,.636,.007,.01);
    for(const b of [1.287,1.479])block(steel,s*.287,b,2.298,.037,.043,.107);
    rod(orange,[s*.287,1.29,2.347],[s*.287,1.509,2.347],.019,.019,6);
    block(dark,s*.77,1.936,2.308,.337,.057,.061);
    block(amber,s*.77,1.948,2.348,.288,.028,.035);
    block(rubber,s*.524,.631,2.351,.192,.093,.103);
    block(steel,s*.524,.542,2.361,.087,.112,.116);
    block(orange,s*.524,.532,2.402,.186,.052,.058);
    for(const z of [.244,1.984])block(steel,s*1.046,1.771,z,.075,.104,.121);
    block(steel,s*1.053,1.354,1.063,.023,.029,1.569);
  }
  print('stripe',[at(-.518,.842,2.289),at(.518,.842,2.289),at(.518,1.037,2.289),at(-.518,1.037,2.289)],[0,0,1]);
  for(const c of [.182,1.901])block(dark,0,2.084,c,2.084,.031,.066);
}
