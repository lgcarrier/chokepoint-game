
// The local frame is shared with the original Sandstone masonry. All distances
// are in metres on the finished face, with positive depth toward the viewer.
function sandstoneDetail(kit,draw,facade) {
  const {face,beam,lathe}=draw,pi=Math.PI;
  function tile(f,a,b,y,h,t,dy=0) {
    const n=Math.max(1,Math.round((b-a)/h));
    face(kit.mosaic,[f.p(a,y,t),f.p(b,y+dy,t),f.p(b,y+dy+h,t),f.p(a,y+h,t)],f.normal,1,
      [[0,0],[n,0],[n,1],[0,1]]);
  }
  // Construct a separate tapered block over each *actual* arch segment.
  // The radii match the original chords. Both intrados and passage stay clear.
  function arch(f,r,spring,rise,width,count,depth,pattern=true) {
    const at=(a,w,t)=>f.p((r+w)*Math.cos(a),spring+(rise+w)*Math.sin(a),t);
    for(let i=0;i<count;i++){
      const a=(i+.012)*pi/count,b=(i+.988)*pi/count,mid=(a+b)/2;
      const key=i===(count-1)/2,t=depth+(key?.045:0);
      const w=width*(key?1.09:1),outer=w*.94,inner=.014;
      const ring=(u,v,d)=>[at(a,u,d),at(b,u,d),at(b,v,d),at(a,v,d)];
      const front=ring(inner,outer,t),back=ring(inner,outer,.002);
      const stone=i%2===1?kit.limestone:kit.sienna;
      face(stone,front,f.normal,.94-.065*(i%3));
      for(let j=0;j<4;j++){
        const k=(j+1)%4;
        face(kit.limestone,[back[j],back[k],front[k],front[j]],
          j%2===0?[0,(j-1)*Math.sin(mid),0]:f.normal,.77);
      }
      if(pattern){
        const h=width*.25,n=Math.ceil((r+outer)*pi/count/h);
        face(kit.mosaic,ring(outer-h-.026,outer-.026,t+.007),f.normal,1,
          [[0,0],[n,0],[n,1],[0,1]]);
        face(kit.limestone,ring(inner,inner+.043,t+.008),f.normal);
      }
    }
  }
  function portal(p) {
    const {x,y,z,axis,width,depth,spring,rise,thickness:w}=p,r=width/2;
    if(p.id==='lower-bridge-arch'){
      // The lower bridge is a 19-piece structural barrel. The north face
      // sits under the deck, so only the downstream face gets a reveal.
      arch(facade('x',x,y,z+.297,1),r,spring,rise,.46,19,.077);
      return;
    }
    for(const sign of [-1,1]){
      const f=facade(axis,x+(axis==='z'?sign*depth/2:0),y,z+(axis==='x'?sign*depth/2:0),sign);
      arch(f,r,spring,rise,w,13,.076);
      for(const side of [-1,1]){
        const u=side*(r+w/2);
        for(let k=0;k<4;k++)f.block(kit.limestone,u,.36+k*(spring-.48)/4,.029,w-.027,(spring-.48)/4-.013,.064,.87+.10*(k%2));
        f.block(kit.oxide,u,spring-.17,.05,w-.016,.165,.105);
        f.block(kit.limestone,u,spring-.12,.066,w-.008,.072,.137);
        const a=side*(r+w*.74);
        face(kit.mosaic,[f.p(a-.115*w,.36,.07),f.p(a+.115*w,.36,.07),
          f.p(a+.115*w,spring-.18,.07),f.p(a-.115*w,spring-.18,.07)],f.normal,1,
          [[0,0],[1,0],[1,10],[0,10]]);
        f.block(kit.limestone,u,.334,.047,w-.025,.076,.102);
      }
    }
  }
  function door(f,length,h,edge) {
    const count=9;
    for(let i=0;i<count;i++){
      const x=length*((i+.5)/count-.5);
      f.block(kit.wood,x,.015,.009,length/count-.009,h-.03,.024,.79+.20*Math.sin(i*4.6)**2);
      for(const v of [.31,h-.33]){
        f.block(kit.iron,x,v,.032,.039,.039,.026);
        f.block(kit.brass,x,v+.007,.049,.024,.024,.013);
      }
    }
    for(const v of [.085,h*.24,h*.75,h-.16]){
      const tall=v>.2&&v<h-.2;
      f.block(kit.iron,0,v-.059,.038,length-.046,.118,.044,.68);
      if(tall){
        for(const sign of [-1,1]){
          const u=sign*(length*.5-.142);
          for(const [m,w,t] of [[kit.iron,.145,.065],[kit.brass,.091,.07],[kit.iron,.057,.075]])
            face(m,[f.p(u+w,v,t),f.p(u,v+w,t),f.p(u-w,v,t),f.p(u,v-w,t)],f.normal);
        }
      }
      for(let i=-3;i<=3;i++){
        const u=i*length/9;
        beam(kit.brass,f.p(u,v,.057),f.p(u,v,.079),.023,.023,7);
      }
    }
    const x=edge*(length/2-.35),y=1.49;
    f.block(kit.iron,x,y-.18,.049,.295,.36,.06);
    for(const [m,w,t] of [[kit.brass,.20,.08],[kit.iron,.15,.086]])
      face(m,[f.p(x+w,y,t),f.p(x,y+w*1.32,t),f.p(x-w,y,t),f.p(x,y-w*1.32,t)],f.normal);
    beam(kit.brass,f.p(x,y,.078),f.p(x,y,.14),.065,.053,10);
    const ring=a=>f.p(x+.119*Math.sin(a),y+.119*(Math.cos(a)-1),.13-.029*(1-Math.cos(a)));
    for(let i=0;i<14;i++)beam(kit.brass,ring(i*pi/7),ring((i+1)*pi/7),.019,.019,5);
    for(const v of [.59,h*.75-.19])f.block(kit.iron,-edge*(length/2-.051),v,.05,.09,.31,.077);
  }
  function vine(f,u,v,t,seed) {
    // Short flowering cascades use crossed, folded leaves. Stems stay
    // attached to the box even on the outward faces of the towers.
    for(let i=0;i<7;i++){
      const start=u+(i-3)*.137,phase=seed+4.72*i,drop=.23+.61*Math.sin(phase*2.9)**2;
      const p=(k,dx=0,dy=0,dz=0)=>f.p(start+.082*Math.sin(phase+k*.84)+dx,
        v+.10-.12*Math.cos(k*.59)-drop*k/6+dy,t+.015*k+dz);
      for(let j=0;j<6;j++){
        beam(kit.leaves,p(j),p(j+1),.009);
        for(const side of [-1,1]){
          const w=side*(.07+.09*Math.sin(j*2.2+phase)**2);
          const tip=p(j,w,-.062,.045);
          face(kit.leaves,[p(j),p(j,w*.5,.039,.063),tip,p(j,w*.4,-.088,.029)],[0,1,0],.52+.84*Math.cos(j+phase)**2);
          if((j+i)%4===0)face(kit.blossom,[p(j,w-.038,-.051,.068),p(j,w,.016,.092),
            p(j,w+.052,-.054,.057),p(j,w,-.10,.082)],f.normal,1.2);
        }
      }
    }
  }
  function windowBay(f,u,v,width,style,flowers=false){
    const h=width*.96;
    f.block(kit.recess,u,v,.031,width,h,.079);
    for(const s of [-1,1]){
      for(let j=0;j<8;j++)f.block(style%2?kit.shutter:kit.wood,u+s*width*.231,v+.043+j*(h-.09)/8,
        .091,width*.424,(h-.09)/8-.018,.052,.81+.17*Math.cos(j)**2);
      f.block(kit.wood,u+s*width*.49,v-.06,.11,.084,h+.21,.187);
      beam(kit.wood,f.p(u+s*width*.40,v+h-.23,.12),f.p(u+s*width*.40,v+h+.165,.50),.036);
    }
    f.block(kit.wood,u,v,.107,.063,h,.151);
    f.block(kit.wood,u,v+h,.104,width+.20,.205,.215);
    tile(f,u-width/2,u+width/2,v+h+.019,.151,.218);
    f.block(kit.oxide,u,v+h+.203,.257,width+.34,.091,.59);
    f.block(kit.limestone,u,v-.107,.105,width+.28,.11,.29);
    if(flowers){
      f.block(kit.oxide,u,v-.056,.195,width*.90,.18,.20);
      f.block(kit.oxide,u,v+.076,.195,width*.94,.068,.24);
      vine(f,u,v+.10,.243,style);
    }
  }
  function canopy(f,u,h,w,reach,green){
    const end=(i,j)=>f.p(u+(i-.5)*w,h-.25*j-.13*Math.sin(pi*j)-.18*Math.sin(i*pi)*j,.055+reach*j);
    f.block(kit.wood,u,h-.082,.067,w+.28,.16,.19);
    for(const i of [0,1]){
      beam(kit.wood,end(i,0),end(i,1),.052);
      beam(kit.wood,f.p(u+(i-.5)*w,h-.59,.026),end(i,.94),.049);
    }
    const n=Math.ceil(w/.29);
    for(let i=0;i<n;i++){
      const a=i/n,b=(i+1)/n,m=i%4===1?kit.limestone:green?kit.verdigris:kit.awning;
      const shade=.78+.16*(i%2);
      for(let j=0;j<4;j++)face(m,[end(a,j/4),end(b,j/4),end(b,(j+1)/4),end(a,(j+1)/4)],[0,1,0],shade);
      beam(kit.wood,end(a,1),end(b,1),.031);
      const drop=(k,d)=>end(k,1).map((p,j)=>j===1?p-d:p);
      face(m,[end(a,1),end(b,1),drop(b,.12),drop((a+b)/2,.187),drop(a,.12)],f.normal,shade);
    }
  }
  function drum(x,y,z,r) {
    const point=(a,h,d)=>[x+d*Math.cos(a),y+h,z+d*Math.sin(a)];
    for(let i=0;i<12;i++){
      const a=(i-.5)*pi/6,b=a+pi/6;
      face(kit.mosaic,[point(a,.37,r),point(b,.37,r),point(b,.76,r),point(a,.76,r)],
        [Math.cos(a+pi/12),0,Math.sin(a+pi/12)],1,[[0,0],[4,0],[4,1],[0,1]]);
    }
    lathe(kit.oxide,x,y,z,[[.27,r+.01],[.35,r+.048],[.38,r+.035]],12,pi/12);
    lathe(kit.verdigris,x,y,z,[[.76,r+.027],[.82,r+.057],[.91,r+.009]],12,pi/12);
  }
  // Housing is set back behind the surveyed walls, on the far side of the
  // playable boundary. Windcatchers have four open, louvred faces and a cap.
  function district(floors) {
    const house=(m,x,z,w,d,y,top)=>draw.box(m,x-w/2,y,z-d/2,x+w/2,top,z+d/2);
    function badgir(x,z,y,w,h){
      house(kit.stucco,x,z,w,w,y,y+h-.10);
      for(const [offset,span,m] of [[0,.28,kit.limestone],[h-1.94,.19,kit.oxide],
        [h-1.77,.31,kit.limestone],[h-.22,.22,kit.wood],[h-.09,.44,kit.limestone]])
        house(m,x,z,w+span,w+span,y+offset,y+offset+.155);
      for(const axis of ['x','z'])for(const s of [-1,1]){
        const f=facade(axis,x+(axis==='x'?0:s*w/2),y,z+(axis==='x'?s*w/2:0),s);
        f.block(kit.recess,0,h-1.62,.022,w-.34,1.37,.064);
        for(let j=-1;j<=1;j++)f.block(kit.limestone,j*(w-.34)/4,h-1.64,.08,.086,1.44,.17);
        for(let j=-1;j<=1;j++)f.block(kit.wood,j*w*.33,h-2.19,.114,.089,.105,.27);
      }
    }
    function kiosk(x,z,y,r){
      lathe(kit.limestone,x,y,z,[[0,r],[.57,r],[.60,r+.09],[.73,r+.09]],14);
      const ring=Array.from({length:8},(_,i)=>[.73+r*.9*Math.sin(i*pi/14),Math.max(.028,(r+.016)*Math.cos(i*pi/14))]);
      lathe(kit.verdigris,x,y,z,ring,24);
      for(let i=0;i<12;i++){
        const p=([v,rad])=>[x+rad*Math.cos(i*pi/6),y+v,z+rad*Math.sin(i*pi/6)];
        for(let j=1;j<ring.length;j++)beam(kit.brass,p(ring[j-1]),p(ring[j]),.025);
      }
      lathe(kit.brass,x,y+.73+r*.9,z,[[0,.14],[.15,.09],[.23,.15],[.35,.05],[.68,.014]],8);
    }
    // x, z, frontage, depth, roof elevation, axis, outward sign, roof type
    const courts=[
      [3.2,32.8,7.9,5.4,8.3,'z',1,0],[4.1,42,9.5,6.4,6.8,'z',1,1],
      [5.65,56,7.1,6.8,5.85,'z',1,0],[4.8,65.3,8.7,6.2,7.17,'z',1,0],
      [25.7,68.45,5.4,5.35,6.0,'x',1,0],[25.4,42.2,7.0,4.6,7.6,'z',-1,1],
      [21.8,12.6,9.3,5.1,8.45,'x',1,0],[32.1,19.1,8.6,6,7.17,'z',1,0],
      [31.8,39.85,4.5,5.2,6.81,'z',1,0],[34.55,4.6,6.5,4.6,7.81,'x',1,2],
      [56,3.3,9.7,6.9,6.17,'x',1,1],[63.45,10.6,8.75,5.6,5.43,'x',1,0],
      [56.6,27,6.8,4.1,5.89,'z',-1,0],[44.98,26.6,6.7,2.18,5.56,'z',1,0],
      [68.65,16.6,5.7,6.55,7.1,'x',1,0],[75.75,6.3,8.3,7.2,6.4,'x',1,1],
      [87.7,6.9,9.68,6.2,7.4,'x',1,2],[97.6,7.8,8.7,6.45,6.14,'x',1,0],
      [101.2,22.31,6.42,6.7,6.33,'z',-1,0],[91.85,37.4,8.2,6.26,5.35,'x',-1,1],
      [68.55,43.1,5.0,5.0,5.95,'z',-1,0],[91.2,82.4,9.67,6.3,5.65,'z',-1,1],
      [74,96.6,8.37,5.1,5.21,'x',-1,0],[62.2,78.68,6.9,5.86,5.8,'x',1,0],
      [40.3,77.35,6.9,6.7,6.2,'x',1,1],[39.18,59.68,6.9,4.1,5.04,'z',-1,0]
    ];
    for(const [i,[x,z,width,depth,top,axis,s,roof]] of courts.entries()){
      const along=axis==='x',w=along?width:depth,d=along?depth:width;
      if(floors.some(f=>x+w/2>f.x0&&x-w/2<f.x1&&z+d/2>f.z0&&z-d/2<f.z1))
        throw Error('Sandstone district overlaps playable floor at '+x+', '+z);
      const f=facade(axis,x+(along?0:s*w/2),top,z+(along?s*d/2:0),s);
      house(i%5===1?kit.oxide:kit.stucco,x,z,w,d,-5.6,top);
      house(kit.wood,x,z,w+.13,d+.13,top-.24,top-.12);
      house(kit.limestone,x,z,w+.36,d+.36,top-.12,top+.068);
      for(const side of [-1,1]){
        house(kit.stucco,x+side*(w/2-.086),z,.19,d,top+.065,top+.40);
        house(kit.stucco,x,z+side*(d/2-.088),w-.38,.19,top+.065,top+.40);
        const sideFrame=facade(along?'z':'x',x+(along?side*w/2:0),top,z+(along?0:side*d/2),side);
        if(depth>3.2)for(const u of [-.72,.72]){
          sideFrame.block(kit.recess,u,-1.68,.019,.54,.92,.06);
          sideFrame.block(kit.limestone,u,-1.75,.065,.72,.115,.15);
          sideFrame.block(kit.wood,u,-1.69,.068,.052,.92,.056);
        }
      }
      const bays=Math.max(1,Math.floor(width/2.72));
      for(let j=0;j<bays;j++){
        const u=width*((j+.5)/bays-.5);
        windowBay(f,u,-2.01,1.22,i+j,j===0&&i%3===1&&i!==10);
      }
      if(roof===1)badgir(x,z,top,Math.min(2.45,depth*.68),3.55+.37*(i%4));
      if(roof===2)kiosk(x,z,top,Math.min(2.28,depth*.39));
    }
    // A broken settlement beyond the ravine. Leave gaps for the dune ridges.
    for(const [cx,cz,yaw] of [[-35,22,.23],[25,-28,.91],[82,-31,.8],[127,43,.16],[51,139,.75],[5,147,.73]]){
      for(let i=0;i<7;i++){
        const x=cx+(i-3)*7.2*Math.sin(yaw*pi/2),z=cz+(i-3)*7.2*Math.cos(yaw*pi/2);
        const h=4+4*Math.sin(i*5.13+cx)**2;
        house(i%4===2?kit.oxide:kit.stucco,x,z,7.24,7.24,-1,h);
        house(kit.limestone,x,z,7.42,7.42,h-.21,h+.045);
        if(i===2)badgir(x,z,h,2.77,5.9);
        if(i===5)kiosk(x,z,h,2.79);
      }
    }
    function cable(a,b,drop){
      for(const [x,y,z] of [a,b])lathe(kit.iron,x,y-.046,z,[[0,.026],[.092,.026]],6);
      const p=u=>a.map((v,k)=>v+(b[k]-v)*u-(k===1?4*u*(1-u)*drop:0));
      for(let j=0;j<16;j++)beam(kit.iron,p(j/16),p((j+1)/16),.016);
    }
    for(const [x,z,h] of [[22.79,58.6,4.27],[22.79,59.8,4.27],[22.78,49,5.21],
      [43.6,7.53,5.42],[66.32,92.32,5.5],[29.77,58.85,3.84]]){
      beam(kit.wood,[x,-2.2,z],[x,h+.16,z],.057);
      beam(kit.iron,[x,h-.10,z],[x,h+.055,z],.075);
    }
    for(const [a,b,dip] of [
      [[8,5.45,57],[22.79,4.27,58.6],1.08],[[8,5.36,57],[22.79,4.27,59.8],.6],
      [[7.89,6.87,66.2],[25.2,5.69,68.86],1.62],[[22.78,5.21,49],[7.28,6.52,45],.93],
      [[46.07,5.31,25.7],[54.55,5.58,26.9],.84],[[46.07,5.31,25.7],[54.55,5.58,25.6],1.15],
      [[35.1,6.88,17.1],[43.6,5.42,7.53],1.21],[[60.5,5.14,13.4],[65.27,6.83,18.4],.85],
      [[93.5,5.08,34.27],[97.85,6.05,25],1.14],[[71.77,4.94,94.05],[66.32,5.5,92.32],.94],
      [[40.4,5.96,80.7],[23.09,5.8,71.16],1.52],[[37.13,4.8,60.63],[29.77,3.84,58.85],.86]
    ])cable(a,b,dip);
  }
  function streets(layout){
    // Shop fronts on the sound ends of the market walls.
    windowBay(facade('z',22,0,68.75,-1),0,1.37,1.08,3,true);
    windowBay(facade('z',11,0,56.95,1),0,1.33,1.18,4);
    windowBay(facade('z',11,0,68,1),0,1.46,1.10,1,true);
    // The two courtyard screens remain solid. Fit joinery on the wall plane.
    for(const [x,z,w,h] of [[47.75,16.7,6.3,3.20],[52,86.1,7.6,2.95]]){
      for(const sign of [-1,1]){
        const f=facade('x',x,0,z+sign*(z>50?.36:.38),sign);
        tile(f,-w/2,w/2,h-.31,.17,.023);
        for(const side of [-1,1]){
          f.block(kit.limestone,side*(w/2-.16),.36,.044,.30,h-.35,.10);
          f.block(kit.oxide,side*(w/2-.16),h-.31,.065,.33,.14,.14);
          windowBay(f,side*w*.232,1.02,1.23,side+2,side===1);
        }
      }
    }
    for(const [x,z,axis,sign,width] of [[33,44,'x',1,3.9],[58.5,15,'x',1,2.8],
      [38,24.54,'z',1,3.45],[43,32.2,'z',-1,3.8],[59.9,84,'x',1,3.7],[36,76,'z',-1,3.55],
      [82,92,'x',-1,3.8],[48.8,8,'x',1,3.1],[26,72,'x',1,3.8]]){
      const f=facade(axis,x,0,z,sign);
      windowBay(f,0,1.04,1.19,3,true);
      canopy(f,0,2.98,width,1.08,sign===-1);
    }
    for(const [a,b] of [[18,27],[33,38]]){
      const f=facade('z',28.64,3.5,(a+b)/2,1),w=(b-a)/2;
      tile(f,-w,w,3.43,.21,.032);
      for(const s of [-1,1]){
        f.block(kit.limestone,s*(w-.17),.36,.036,.30,3.77,.083);
        f.block(kit.oxide,s*(w-.17),3.30,.053,.32,.16,.12);
      }
      if(a===18)for(const u of [-2.35,2.35])windowBay(f,u,1.21,1.26,3,true);
    }
    for(const side of [-1,1]){
      const f=facade('x',28,3.5,30+3*side,-side);
      tile(f,0,10,.76,.148,.027,-3.5);
    }
    // Abacus, tile band and corbels of the downstream bridge parapet.
    for(const [a,b] of [[48.54,51.67],[52.33,55.50],[56.15,59.64],[60.30,62.91]]){
      const f=facade('x',0,0,49.43,1);
      tile(f,a,b,.86,.20,.023);
      f.block(kit.oxide,(a+b)/2,1.07,.041,b-a,.071,.09);
      for(let i=0;i<5;i++)f.block(kit.limestone,a+(b-a)*(i+.5)/5,.62,.06,.14,.23,.14);
      const inner=facade('x',0,0,49,-1);
      tile(inner,a,b,.87,.165,.018);
    }
    // Ribs conform to the fourteen facets of the vault, including its ramp.
    for(const floor of layout.floors.filter(f=>f.vault)){
      const {z0,z1,ya,yb}=floor,length=z1-z0;
      const grade=z=>ya+(yb-ya)*(z-z0)/length;
      const bays=length>20?5:2;
      for(let i=0;i<bays;i++){
        const z=z0+length*(i+.5)/bays;
        for(const sign of [-1,1]){
          const f=facade('z',82-4*sign,grade(z),z,sign);
          f.block(kit.limestone,0,.016,.045,.34,2.39,.108,.83);
          f.block(kit.oxide,0,2.12,.062,.45,.13,.146);
          f.block(kit.limestone,0,2.26,.079,.46,.154,.18);
          f.block(kit.insetStone,0,0,.071,.42,.44,.16);
        }
        const soffit=(i,t,d)=>[82+(4-d)*Math.cos(i*pi/14),grade(z+t)+2.4+(1.64-d)*Math.sin(i*pi/14),z+t];
        for(let j=0;j<14;j++){
          const m=pi*(j+.5)/14,n=[-Math.cos(m),-Math.sin(m),0];
          const quad=(d,t)=>[soffit(j,-t,d),soffit(j+1,-t,d),soffit(j+1,t,d),soffit(j,t,d)];
          const front=quad(.117,.18),back=quad(-.02,.18);
          face(kit.limestone,front,n,.8+.12*(j%2));
          for(const side of [0,2])face(kit.insetStone,[front[side],front[side+1],back[side+1],back[side]],[0,0,side-1]);
          face(kit.mosaic,quad(.125,.094),n,1,[[0,0],[4,0],[4,1],[0,1]]);
        }
      }
      for(const s of [-1,1]){
        const f=facade('z',82-4*s,ya,z0,s);
        tile(f,0,length,.92,.195,.017,yb-ya);
        for(const y of [.872,1.15,2.31]){
          const r=y>2?.047:.022;
          beam(y>2?kit.wood:kit.oxide,f.p(0,y,r),f.p(length,y+yb-ya,r),r);
        }
      }
    }
  }
  // The frame, battens and straps sit inside each crate's surveyed hull.
  // Rotate the plank UVs on the horizontal rails.
  function freight({position:[x,y,z],size:[w,h,d],kind}){
    const tiers=kind==='crate-stack'?2:1,step=h/tiers;
    const dark=Math.sin(x+z)>0;
    for(let i=0;i<tiers;i++){
      const base=y+step*i,halfX=w/2-.004,halfZ=d/2-.004;
      const plank=dark!==Boolean(i)?kit.freight:kit.wood;
      draw.box(plank,x-halfX+.032,base,z-halfZ+.032,x+halfX-.032,base+step,z+halfZ-.032);
      for(const axis of ['x','z'])for(const sign of [-1,1]){
        const r=axis==='x'?halfX:halfZ;
        const f=facade(axis,x+(axis==='x'?0:sign*halfX),base,z+(axis==='x'?sign*halfZ:0),sign);
        for(const s of [-1,1]){
          f.block(plank,s*(r-.054),.006,-.033,.107,step-.012,.059,1.17);
          const v=s<0?.007:step-.111;
          f.block(plank,0,v,-.034,2*r-.212,.104,.056);
          face(plank,[f.p(-r+.108,v,-.004),f.p(r-.108,v,-.004),
            f.p(r-.108,v+.104,-.004),f.p(-r+.108,v+.104,-.004)],f.normal,1.16,
            [[0,0],[0,r*2],[.104,r*2],[.104,0]]);
          const u=s*(r-.182);
          f.block(kit.iron,u,0,-.015,.049,step,.031,.65);
          for(const t of [.02,step-.116]){
            f.block(kit.iron,s*(r-.107),t,-.008,.208,.088,.018,.78);
            f.block(kit.metal,s*(r-.067),t+.029,.001,.03,.031,.006);
          }
        }
        beam(plank,f.p(-r+.123,.116,-.018),f.p(r-.123,step-.116,-.018),.012,.049);
      }
      for(const s of [-1,1])draw.box(kit.iron,x+s*(halfX-.182)-.024,base+step-.006,z-halfZ,
        x+s*(halfX-.182)+.024,base+step+.001,z+halfZ);
    }
  }
  function coachwork(p,h){
    for(const side of [-1,1]){
      for(const l of [-.32,.32]){
        beam(kit.hub,p(l,.24,side*.493),p(l,.24,side*.499),h*.121,h*.121,14);
        beam(kit.iron,p(l,.24,side*.499),p(l,.24,side*.500),h*.076,h*.076,10);
      }
      const edge=[[-.24,.595,.49],[-.11,.937,.392],[.155,.966,.384],[.30,.59,.496],[-.24,.59,.494]];
      for(let j=0;j<4;j++){
        const pt=([a,b,c])=>p(a,b,side*c);
        beam(kit.hub,pt(edge[j]),pt(edge[j+1]),.016);
      }
      if(side===1)for(const [v,s] of [[.59,-.24],[.936,-.11],[.967,.155],[.585,.30]])
        beam(kit.iron,p(s,v,-(v>.9?.39:.49)),p(s,v,v>.9?.39:.49),.014);
      beam(kit.hub,p(.499,.286,side*.426),p(.499,.286,0),.012,.019);
      beam(kit.iron,p(.489,.39,side*.22),p(.489,.39,0),.018,.085);
      for(const v of [.34,.39,.44])beam(kit.hub,p(.497,v,side*.224),p(.497,v,0),.006,.009);
    }
  }
  return {district,streets,portal,door,tile,drum,canopy,freight,coachwork};
}

export { sandstoneDetail };
