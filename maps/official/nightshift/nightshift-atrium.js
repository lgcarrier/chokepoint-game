
// Port Authority public gallery. Everything here is mounted to a surveyed
// support, with the roof fittings in the same cutaway group as the skylight.
function nightshiftAtrium(T,layout,body,roof,k,fixtures) {
  const {brass,frame,enamel,amber,wood,glacier}=k;
  const tau=2*Math.PI;
  const glow=(x,y,z,radius,gain)=>fixtures.push({x,y,z,radius,gain});
  nightshiftQuayDetails(layout,body,k);
  // The window reveal stays inside the original 28 cm wall. Repeat the
  // pressure caps at the existing mullions, even on the short return bays.
  for(const b of layout.boxes){
    if(b.kind!=='window')continue;
    const [x,y,z]=b.min,[X,Y,Z]=b.max,along=X-x>Z-z;
    const a=along?x:z,end=along?X:Z,mid=along?(Z+z)/2:(X+x)/2;
    const n=Math.max(1,Math.ceil((end-a)/(Y-y>4?3.15:2.3)));
    const outside=b.material==='glass'&&/^(lobby-south|garage-shutter|west-front|west-facade|lobby-west-court|east-office-facade|server-east|conference-west|suite-east-end|north-windows)/.test(b.id);
    function bar(mat,u,h,offset,U,H,depth) {
      if(depth<offset)[offset,depth]=[depth,offset];
      if(along)body.box(mat,u,h,mid+offset,U,H,mid+depth);
      else body.box(mat,mid+offset,h,u,mid+depth,H,U);
    }
    for(const s of [-1,1]){
      bar(wood,a,y-.02,s*.06,end,y+.042,s*.151);
      bar(brass,a,y+.01,s*.151,end,y+.036,s*.163);
      bar(enamel,a,Y-.15,s*.065,end,Y,s*.144);
      if(Y>5){
        bar(enamel,a,3.68,s*.07,end,3.92,s*.124);
        bar(brass,a,3.70,s*.124,end,3.735,s*.141);
      }
      for(let i=1;i<n;i++){
        const u=a+(end-a)*i/n;
        bar(outside?enamel:frame,u-.052,y+.045,s*.077,u+.052,Y-.15,s*.124);
        bar(brass,u-.014,y+.045,s*.124,u+.014,Y-.15,s*.131);
      }
    }
    if(outside){
      const side=/^(west-facade|lobby-west-court|conference-west|north-windows)/.test(b.id)?-1:1;
      bar(glacier,a,y+.042,side*.095,end,y+.081,side*.16);
    }
  }
  for(const {axis,plane,start,end,height,style} of layout.portals){
    if(style==='open')continue;
    function casing(m,u,y,U,Y,d){
      if(axis==='x')body.box(m,u,y,plane-d,U,Y,plane+d);
      else body.box(m,plane-d,y,u,plane+d,Y,U);
    }
    for(const u of [start-.105,end+.105]){
      casing(enamel,u-.04,.35,u+.04,height+.137,.169);
      for(const h of [.36,height-.115])casing(brass,u-.05,h,u+.05,h+.06,.177);
    }
    casing(enamel,start-.153,height+.08,end+.153,height+.202,.179);
    casing(brass,start-.16,height+.185,end+.16,height+.214,.188);
    casing(amber,start+.24,height+.106,end-.24,height+.15,.184);
  }

  // The marquee faces the plaza on the canopy's outer beam. Its copper
  // cornice, lit glass fins, drains and snow cap continue around both sides.
  for(const x of [44,53.5]){
    for(const z of [81.7,87]){
      body.lathe(enamel,x,.18,z,[[0,.149],[.09,.146],[.13,.12],[2.78,.12],[2.9,.17],[3.12,.17]],12);
      for(const h of [.32,1.46,1.56,2.93,3.115])body.lathe(brass,x,h,z,[[0,.137],[.042,.137]],12);
      for(const s of [-1,1])body.beam(brass,[x,2.91,z],[x+s*.69,3.31,z],.045);
    }
    body.box(enamel,x-.54,3.19,81.25,x+.54,3.52,87.53);
    body.box(glacier,x-.55,3.52,81.22,x+.55,3.61,87.55);
    for(let j=0;j<21;j++)body.box(wood,x-.53,3.117,81.42+.293*j,x+.53,3.19,81.62+.293*j);
    for(const z of [82.75,85.75]){
      body.lathe(brass,x,3.053,z,[[0,.218],[.067,.225]],16);
      body.lathe(amber,x,3.038,z,[[0,.18],[.022,.18]],16);
      glow(x,2.98,z,4.7,.74);
    }
  }
  body.box(enamel,43.44,3.22,87.35,54.06,4.22,87.6);
  for(const h of [3.21,4.21])body.box(brass,43.41,h,87.31,54.09,h+.07,87.655);
  body.box(glacier,43.38,4.28,87.3,54.12,4.365,87.667);
  for(let j=0;j<10;j++)for(const s of [-1,1]){
    const x=48.75+s*(3.14+j*.219);
    body.box(brass,x-.055,3.28,87.594,x+.055,4.21,87.683);
  }
  body.box(amber,44.85,3.212,87.395,52.65,3.233,87.603);
  for(const x of [44,53.5]){
    body.beam(frame,[x,3.39,84.1],[x,4.18,87.37],.045);
    body.beam(frame,[x,3.38,86.9],[x,4.18,87.37],.06);
  }
  for(const z of [78.35,81.21]) {
    body.box(enamel,45.69,3.20,z-.13,51.81,3.36,z+.13);
    body.box(amber,46.15,3.18,z-.06,51.35,3.20,z+.06);
    glow(48.75,3.04,z,5.4,1.13);
  }
  // Complete the corner and upper return of the glazed office block.
  for(const b of layout.boxes){
    if(b.kind!=='roof'||b.id==='garage-roof')continue;
    const [x,y,z]=b.min,[X,Y,Z]=b.max;
    for(const [m,low,high,reach] of [[enamel,Y-.21,Y+.14,.21],[brass,Y+.06,Y+.117,.246],[glacier,Y+.142,Y+.23,.257]]){
      for(const zz of [z,Z])roof.box(m,x-reach,low,zz-reach,X+reach,high,zz+reach);
      for(const xx of [x,X])roof.box(m,xx-reach,low,z+reach,xx+reach,high,Z-reach);
    }
  }
  // Over the two-storey glass, thin projecting fins frame the long views.
  for(const [a,end] of [[32,46],[51.5,66]]){
    const n=Math.ceil((end-a)/3.15);
    for(let i=0;i<=n;i++){
      const u=a+(end-a)*i/n;
      body.box(enamel,u-.112,.35,78.075,u+.112,7.598,78.29);
      body.box(brass,u-.077,.39,78.29,u+.077,7.55,78.314);
      for(const y of [.65,3.58,6.98])body.box(frame,u-.146,y,78.163,u+.146,y+.09,78.346);
      body.box(amber,u-.034,4.13,78.311,u+.034,6.64,78.325);
    }
    body.box(glacier,a,.497,78.171,end,.592,78.385);
  }
  // Paired fluted wraps and opaline sconces on each of the six atrium piers.
  for(const {id,min,max} of layout.boxes){
    if(!id.startsWith('lobby-pillar-')||id.endsWith('kickplate'))continue;
    const [x,,z]=min,[X,,Z]=max,cx=(x+X)/2,cz=(z+Z)/2;
    for(const [m,y,h,d] of [[enamel,.35,.74,.018],[brass,.73,.785,.047],[brass,3.84,3.94,.04],
      [wood,3.94,7.38,.016],[brass,6.95,7.02,.048],[enamel,7.02,7.58,.115]]){
      body.box(m,x-d,y,z-d,X+d,h,Z+d);
    }
    for(const s of [-1,1]){
      for(let i=-4;i<=4;i++){
        const off=.126*i;
        body.box(wood,cx+off-.031,3.96,cz+s*.619-.028,cx+off+.031,6.95,cz+s*.619+.028,{shade:1.27});
        body.box(wood,cx+s*.619-.028,3.96,cz+off-.031,cx+s*.619+.028,6.95,cz+off+.031,{shade:1.27});
      }
      for(const side of [-1,1]){
        const u=cx+side*.558;
        body.box(brass,u-.027,.789,cz+s*.588-.012,u+.027,3.84,cz+s*.588+.012);
      }
      const zz=cz+s*.633;
      body.box(enamel,cx-.173,1.98,Math.min(cz+s*.576,zz),cx+.173,3.58,Math.max(cz+s*.576,zz));
      body.box(amber,cx-.113,2.16,zz+s*.038-.038,cx+.113,3.41,zz+s*.038+.038);
      for(const h of [2.12,2.24,3.29,3.40])body.box(brass,cx-.142,h,zz+s*.046-.046,cx+.142,h+.044,zz+s*.046+.046);
      glow(cx,2.66,zz+s*.34,3.85,1.06);
    }
  }
  // Gallery ribs transfer the skylight to the paired galleries. Short slats
  // sit between beams, clear of the suspended light panels.
  for(const [a,end] of [[32.16,45.05],[53.95,65.84]]){
    for(const x of [a+.14,end-.14]){
      roof.box(wood,x-.18,7.16,26.16,x+.18,7.58,77.84);
      roof.box(brass,x-.185,7.118,26.16,x+.185,7.176,77.84);
      roof.box(amber,x-.068,7.088,26.16,x+.068,7.119,77.84);
    }
    for(let j=0;j<=10;j++){
      const z=33+3.4*j;
      roof.box(wood,a,7.265,z-.105,end,7.58,z+.105);
      roof.box(brass,a,7.233,z-.07,end,7.268,z+.07);
      if(j%2===0)for(const x of [a+.7,end-.7]){
        for(let l=-3;l<=3;l++)roof.box(wood,x+l*.16-.04,7.36,z-1.64,x+l*.16+.04,7.55,z+1.64);
      }
    }
  }
  for(let j=0;j<=10;j++){
    const z=33+j*3.4;
    roof.box(enamel,45,7.325,z-.102,54,7.47,z+.102);
    roof.box(brass,45,7.28,z-.053,54,7.33,z+.053);
    for(const s of [-1,1]){
      const x=49.5+4.5*s;
      roof.beam(brass,[x,6.92,z],[x-s*1.15,7.32,z],.045);
      roof.beam(enamel,[x,6.88,z],[x,7.4,z],.072);
    }
  }

  // Tiered brass suspension rings, built from closed radial strips. The
  // thinner lower tier surrounds a cluster of individually hung glass rods.
  function chandelier(x,z,r,y){
    function ring(radius,h,thickness,height,material){
      const point=(i,dr,dy)=>[x+(radius+dr)*Math.cos(i*tau/48),h+dy,z+(radius+dr)*Math.sin(i*tau/48)];
      for(let i=0;i<48;i++){
        const a=tau*(i+.5)/48;
        for(const s of [-1,1]){
          const d=s*thickness/2,H=s*height/2;
          roof.face(material,[point(i,d,H),point(i+1,d,H),point(i+1,d,-H),point(i,d,-H)],[s*Math.cos(a),0,s*Math.sin(a)]);
          roof.face(material,[point(i,d,H),point(i+1,d,H),point(i+1,-d,H),point(i,-d,H)],[0,s,0]);
        }
      }
    }
    for(const [radius,h] of [[r,y],[.69*r,y-.57]]){
      ring(radius,h,.098,.154,brass);
      ring(radius,h-.119,.074,.089,amber);
      ring(radius,h-.191,.084,.048,brass);
    }
    for(let j=0;j<16;j++){
      const a=tau*j/16,dx=Math.cos(a),dz=Math.sin(a);
      if(j%4===0){
        roof.beam(frame,[x+r*dx,y+.06,z+r*dz],[x+dx*.46,7.56,z+dz*.46],.017);
        roof.beam(brass,[x+r*dx,y-.21,z+r*dz],[x+r*dx*.69,y-.51,z+r*dz*.69],.024);
      }
      const px=x+r*.44*dx,pz=z+r*.44*dz,h=y-.35+.13*Math.cos(a*4);
      roof.beam(brass,[px,h,pz],[px,7.58,pz],.012);
      roof.lathe(amber,px,h-.49,pz,[[0,.046],[.55,.046]],6);
      roof.lathe(brass,px,h+.04,pz,[[0,.068],[.15,.068]],6);
    }
    glow(x,y-.78,z,7.5,1.2);
  }
  chandelier(49.5,70.86,2.63,5.32);
  chandelier(49.5,29.82,2.18,5.38);

  // Keep the breakable bridge panes independent. Rails and clips terminate
  // on the existing posts. The illuminated fascia stays within the deck edge.
  for(const [a,end,z,s] of [[40,62,44,-1],[44,66,49,1]]){
    function edge(m,lo,hi,y,Y,left=a,right=end){
      const A=z+s*lo,B=z+s*hi;
      body.box(m,left,y,Math.min(A,B),right,Y,Math.max(A,B));
    }
    edge(enamel,0,.014,3.535,3.8);
    edge(brass,.014,.028,3.692,3.749);
    edge(amber,.014,.027,3.563,3.612);
    edge(brass,-.036,-.124,4.909,4.936);
    edge(frame,-.31,-.55,3.803,3.811);
    for(const d of [.29,.57])edge(brass,-d,-d-.037,3.803,3.814);
    for(let x=a+.62;x<end;x+=1.17)edge(brass,-.31,-.55,3.81,3.815,x-.018,x+.018);
  }
  for(const {id,min,max} of layout.boxes){
    if(!id.startsWith('bridge-')||!id.includes('-post-'))continue;
    const [x,,z]=min,[X,,Z]=max;
    for(const y of [3.8,4.63,4.765])body.box(brass,x-.017,y,z-.017,X+.017,y+.074,Z+.017);
    body.box(amber,x-.012,4.704,z-.012,X+.012,4.765,Z+.012);
  }
  for(const ramp of layout.ramps){
    const [x,,z]=ramp.min,[X,,Z]=ramp.max;
    for(const xx of [x+.1,X-.1]){
      body.beam(enamel,[xx,ramp.ya+.028,z],[xx,ramp.yb+.028,Z],.094,.086);
      body.beam(amber,[xx,ramp.ya+.123,z],[xx,ramp.yb+.123,Z],.033,.017);
      for(let j=0;j<=6;j++){
        const t=j/6,y=ramp.ya+(ramp.yb-ramp.ya)*t;
        body.lathe(brass,xx,y+.118,z+(Z-z)*t,[[0,.067],[.076,.067],[.11,.048]],8);
      }
    }
  }
  // Brass way lines set flush in polished marble, parallel to the two aisles.
  for(const x of [38.5,56.62]){
    body.box(enamel,x-.16,.001,28,x+.16,.005,77.75);
    for(const u of [-.19,.19])body.box(brass,x+u-.025,.002,28,x+u+.025,.006,77.75);
    for(let j=0;j<40;j++){
      const z=28.62+1.22*j;
      body.face(brass,[[x,.007,z-.135],[x+.088,.007,z],[x,.007,z+.135],[x-.088,.007,z]]);
    }
  }
}

// Removable bronze drain grates remain flush with the surveyed walking plane.
// The shallow snow ridges follow the walk instead of extending through it.
function nightshiftQuayDetails(layout,draw,kit) {
  const {brass,frame,enamel,amber,glacier,snow,wood}=kit;
  function ridge(x,z,X,Z,side){
    const len=Math.hypot(X-x,Z-z),n=Math.ceil(len/.17),nx=(Z-z)/len*side,nz=(x-X)/len*side;
    let prev;
    for(let j=0;j<=n;j++){
      const t=j/n;
      const scale=Math.min(1,j*.38,(n-j)*.38)*(.87+.17*Math.sin(j*.58)+.085*Math.sin(2.55*j));
      const at=(d,h)=>[x+(X-x)*t+nx*d*scale,h*scale,z+(Z-z)*t+nz*d*scale];
      const next=[at(-.16,.012),at(-.032,.092),at(.085,.12),at(.27+.054*Math.sin(j*4),-.015)];
      if(prev)for(let i=0;i<3;i++)draw.face(snow,[prev[i],next[i],next[i+1],prev[i+1]]);
      prev=next;
    }
  }
  ridge(46,78.19,46,86.41,-1);ridge(51.5,78.19,51.5,86.41,1);
  for(const x of [44,53.5])for(const z of [81.7,87]){
    draw.lathe(glacier,x,-.02,z,[[0,.324],[.074,.215],[.107,.138]],11);
    draw.lathe(brass,x,.139,z,[[0,.148],[.044,.148]],12);
  }
  for(const x of [46.19,51.22]){
    draw.box(brass,x,.014,78.2,x+.086,.027,86.2);
    for(let j=0;j<9;j++){
      const z=78.5+j*.9;
      draw.box(amber,x-.061,.019,z,x+.147,.032,z+.097);
    }
  }
  for(const {id,axis,plane:p,start:a,end:b,height:h} of layout.portals){
    if(!/^(lobby-south|lobby-west-court|west-front)/.test(id))continue;
    const along=axis==='x';
    const bar=(m,u,y,d,U,Y,D)=>{
      if(along)draw.box(m,u,y,p+d,U,Y,p+D);
      else draw.box(m,p+d,y,u,p+D,Y,U);
    };
    bar(frame,a,.001,-.26,b,.022,.26);
    for(let j=-5;j<=5;j++)bar(j%5?kit.chassis:brass,a+.02,.022,j*.046-.009,b-.02,.029,j*.046+.009);
    if(id.startsWith('west-front'))continue;
    const mid=(a+b)/2;
    for(let x=a+.17;x<b-.12;x+=.175)bar(wood,x-.037,h+.223,-.185,x+.037,7.37,.185);
    // A compass dial visible from both sides of the transom.
    const y=5.39,r=Math.min(1.38,(b-a)*.387);
    const polar=(theta,rad,depth)=>{
      const q=mid+Math.sin(theta)*rad,H=y+Math.cos(theta)*rad;
      return along?[q,H,p+depth]:[p+depth,H,q];
    };
    for(const s of [-1,1]){
      const n=along?[0,0,s]:[s,0,0];
      for(let j=0;j<48;j++){
        const t=j*Math.PI/24,u=(j+1)*Math.PI/24;
        const xy=(angle,len,d)=>polar(angle,len*r,s*d);
        draw.face(enamel,[xy(t,0,.195),xy(t,1,.195),xy(u,1,.195)],n);
        draw.face(brass,[xy(t,1,.193),xy(u,1,.193),xy(u,.94,.241),xy(t,.94,.241)],n);
        draw.face(amber,[xy(t,.88,.201),xy(u,.88,.201),xy(u,.85,.201),xy(t,.85,.201)],n);
        if(j%6===0)for(const side of [-1,1])
          draw.face(side===1?brass:kit.chalk,[xy(t,0,.262),xy(t,j%12?.52:.8,.206),xy(t+side*Math.PI/8,.18,.21)],n);
      }
    }
  }
  for(const {id,kind,min:[x,y,z],max:[X,Y,Z]} of layout.boxes){
    if(kind!=='rail'||id.startsWith('bridge-'))continue;
    if(id.includes('-post-')){
      for(const low of [y,.953,1.394])draw.box(frame,x-.027,low,z-.027,X+.027,low+.084,Z+.027);
      draw.box(kit.cableAmber,x-.009,1.25,z-.009,X+.009,1.369,Z+.009);
      draw.box(glacier,x-.023,.595,z-.023,X+.023,.644,Z+.023);
    } else if(y>1.4)draw.box(glacier,x-.004,Y,z-.004,X+.004,Y+.028,Z+.004);
  }
}

export { nightshiftAtrium };
