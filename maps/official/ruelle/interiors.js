// Plane coordinates are in metres. Positive depth projects into the room.
const {cos,sin,PI}=Math,tau=PI*2;
function plane({draw},x,z,nx,nz) {
  const at=(u,y,d)=>[x+u*nz+d*nx,y,z-u*nx+d*nz],normal=[nx,0,nz];
  const panel=(m,u,y,d,w,h,t,shade=1)=>{
    const v=at(u,y,d+t/2),a=nx?t:w,b=nz?t:w;
    draw.box(m,[v[0]-a/2,y,v[2]-b/2],[v[0]+a/2,y+h,v[2]+b/2],shade);
  };
  const print=(m,points,d)=>draw.polygon(m,points.map(([u,y])=>at(u,y,d)),normal);
  const patch=(m,u,y,d,w,h)=>print(m,[[u-w/2,y],[u+w/2,y],[u+w/2,y+h],[u-w/2,y+h]],d);
  return {at,panel,print,patch,normal};
}

function cellar({k,draw,cub,lathe,lampSites,paint,sign,note}) {
  const teal=paint('#386261'),oxide=paint('#973e30'),copper=paint('#996039');
  const wall=(...args)=>plane({draw},...args);
  // Large steam pipes follow the walls to either side of the bearing arch.
  // Concentric sleeves and hangers use the same centreline as the pipe.
  function tube(m,l,r,y,z,radius,n=10) {
    const point=(x,a)=>[x,y+radius*cos(a),z+radius*sin(a)];
    for(let j=0;j<n;j++){
      const a=tau*j/n,b=tau*(j+1)/n;
      draw.polygon(m,[point(l,a),point(l,b),point(r,b),point(r,a)],[0,cos(a),sin(a)]);
    }
  }
  for(const [a,b,z] of [[39,51.8,63.69],[52.4,64.8,63.69],[39,51.8,69.37],[52.4,69,69.37]]){
    for(const [d,r,m] of [[-.146,.123,copper],[.166,.074,k.pipe]]){
      tube(m,a,b,-.648,z+d,r);
      for(let x=a+.57;x<b-.24;x+=2.88){
        tube(k.iron,x-.067,x+.067,-.648,z+d,r+.019);
        tube(k.pipe,x-.038,x+.038,-.648,z+d,r+.025);
      }
    }
    for(let x=a+.57;x<b-.24;x+=2.88){
      cub(k.iron,x,-.852,z,.068,.056,.898);
      for(const d of [-.39,.39])cub(k.iron,x,-.844,z+d,.03,.55,.027);
    }
  }
  // Paint bands stop at every stair return. Exposed concrete remains on
  // either side of the low dado and around the steel service panels.
  const runs=[[39,63,40],[43.2,63,44],[45,63,51.8],[52.4,63,64.8],
    [39,70,46],[49.4,70,51.8],[52.4,70,58.5],[60.4,70,69]];
  const band=(side,w)=>{
    side.panel(teal,0,-3.144,.004,w,.78,.015,.78);
    side.panel(k.marble,0,-2.372,.004,w,.078,.018,.72);
    side.panel(oxide,0,-2.294,.004,w,.038,.018);
  };
  for(const [l,z,r] of runs)band(wall((l+r)/2,z,0,z===63?1:-1),r-l);
  band(wall(39,66.5,1,0),7);band(wall(69,67.5,-1,0),5);

  // The two reinforcing piers carry the hot and cold meter banks. Shallow
  // dial faces and index marks only need the outward-facing polygon.
  for(const [x,z,s] of [[44.5,64.5,1],[59.45,68,-1]]){
    const side=wall(x,z,0,s),{panel,print,patch}=side;
    band(side,s===1?1:1.9);
    panel(k.iron,0,-2.227,.006,.858,.994,.037);
    panel(teal,0,-2.19,.043,.798,.92,.023);
    for(const u of [-.193,.193]){
      const circle=(r,m,d)=>print(m,Array.from({length:20},(_,i)=>
        [u+r*cos(tau*i/20),-1.561+r*sin(tau*i/20)]),d);
      circle(.171,k.iron,.069);circle(.153,k.brass,.074);circle(.14,k.marble,.078);
      for(let i=0;i<13;i++){
        const a=PI*(i-2)/8;
        patch(k.iron,u+.118*cos(a),-1.57+.118*sin(a),.081,.011,.017);
      }
      const dy=u<0?.013:-.013;
      print(oxide,[[u-.018,-1.561+dy],[u+.018,-1.561-dy],[u+.45*u,-1.489]],.085);
      circle(.023,k.iron,.089);
      panel(k.iron,u,-2.136,.067,.226,.222,.023);
      panel(u<0?oxide:k.lantern,u,-2.082,.09,.134,.116,.031);
      for(const [a,b] of [[-3.49,-2.227],[-1.233,-.296]]){
        lathe(u<0?copper:k.pipe,x+u*s,a,z+s*.069,[[.043,0],[.043,b-a]],8);
        panel(k.iron,u,a+.21,.019,.138,.065,.105);
      }
    }
    note('meter-bank');
  }
  // Split the soffit into formwork bays, with straps routed above the
  // steam mains. Nothing projects below the existing soffit lights.
  for(const x of [40.4,43.6,46.4,50.67,53.6,57.3,60.95,64.5,68.5]){
    const z=x>65?65:63;
    cub(k.darkStone,x,-.509,(z+70)/2,.164,.21,70-z);
    cub(k.iron,x,-.542,(z+70)/2,.226,.037,70-z);
  }
  const ochre=paint('#d79739');
  for(const [a,b] of [[39,51.8],[52.4,69]]){
    for(const z of [65.54,67.87]){
      cub(k.iron,(a+b)/2,-.593,z,b-a,.067,.146);
      cub(k.pipe,(a+b)/2,-.612,z,b-a,.022,.104);
    }
    // Narrow painted safety lanes, with diagonal hatching at the drain.
    for(const s of [-1,1]){
      const z=66.75+1.174*s;
      for(let x=a+.4;x<b-.9;x+=1.44){
        draw.polygon(ochre,[[x,-3.494,z],[x+1,-3.494,z],[x+1,-3.494,z+.056],[x,-3.494,z+.056]],[0,1,0],.75);
      }
    }
  }
  for(const x of [51.155,53.045])for(let i=-6;i<=6;i++){
    const z=66.75+i*.194;
    draw.polygon(ochre,[[x-.136,-3.494,z],[x+.136,-3.494,z+.105],
      [x+.136,-3.494,z+.214],[x-.136,-3.494,z+.109]],[0,1,0],.81);
  }
  // The shallow segmental arch is a facing on the horizontal concrete
  // lintel, never a hanging intrados across the actual 3.5 m aperture.
  for(const side of [-1,1]){
    const arch=wall(side===1?52.4:51.8,66.75,side,0);
    for(const s of [-1,1]){
      arch.panel(k.darkStone,s*1.9,-3.148,0,.29,2.27,.075);
      arch.panel(k.iron,s*1.91,-1.016,0,.316,.12,.117);
      arch.panel(k.iron,s*1.91,-3.149,.072,.309,.666,.036);
      for(let j=0;j<4;j++){
        const y=-3.116+j*.159;
        arch.print(ochre,[[s*1.787,y],[s*2.038,y+.061],[s*2.038,y+.133],[s*1.787,y+.076]],.111);
      }
      for(const y of [-2.44,-1.122])arch.panel(k.brass,s*1.91,y,.07,.309,.035,.037);
    }
    for(let j=0;j<17;j++){
      const edge=(t,v)=>[(2*t-1)*(1.751+.277*v),-.911+1.21*t*(1-t)+.232*v];
      const a=(j+.011)/17,b=(j+.989)/17;
      arch.print(j===8?k.darkStone:k.limestone,[edge(a,0),edge(b,0),edge(b,1),edge(a,1)],.044);
    }
    arch.panel(k.iron,0,-.92,0,3.59,.045,.112);
    const a=arch.at(-2.63,-1.787,.064);
    arch.panel(k.iron,-2.63,-1.991,.017,.85,.417,.034);
    sign(side===1?'A   ↑':'B   ↑',...a,.794,.363,side*PI/2,'#1c4e48','#ffe9c7');
  }

  // Utility cabinets and valves are flush wall equipment. Grated drains
  // are only a few millimetres high, including across the lower landing.
  for(const [x,z,label] of [[47.69,63,'CHAUFFERIE'],[62.6,70,'POMPES'],[43.95,70,'ÉLECTRICITÉ']]){
    const {panel,at}=wall(x,z,0,z===63?1:-1);
    panel(k.iron,0,-3.121,.022,1.39,2.28,.055);
    for(const s of [-1,1]){
      panel(teal,s*.342,-3.11,.076,.668,2.246,.028);
      for(const h of [-2.951,-1.319])for(let i=0;i<7;i++){
        panel(k.iron,s*.34,h+i*.047,.104,.48,.026,.012);
      }
      panel(k.pipe,s*.074,-2.196,.105,.036,.225,.033);
      for(const y of [-1.59,-2.67])panel(k.pipe,s*.664,y,.106,.035,.169,.022);
    }
    panel(k.iron,0,-1.842,.11,1.14,.21,.02);
    sign(label,...at(0,-1.737,.136),1.11,.186,z===63?0:PI,'#632f26','#f6d9a3');
  }
  for(const [x,z] of [[39,66.7],[69,67.47]]){
    const {panel,print}=wall(x,z,x===39?1:-1,0);
    for(const d of [-.995,0,.995]){
      lathe(d?copper:k.pipe,x+(x===39?.078:-.078),-3.5,z+d,[
        [.076,0],[.076,.35],[.052,.36],[.052,1.27],[.072,1.29],[.072,1.44],
        [.052,1.46],[.052,2.94],[.076,2.97],[.076,3.2]],10);
      const point=(t,r)=>[d+r*cos(t),-2.139+r*sin(t)];
      for(let i=0;i<24;i++){
        const a=i*tau/24,b=(i+1)*tau/24;
        print(oxide,[point(a,.221),point(b,.221),point(b,.167),point(a,.167)],.152);
        if(i%4===0)print(oxide,[point(a-.07,.18),point(a+.07,.18),point(a+.34,.017),point(a-.34,.017)],.152);
      }
      panel(k.brass,d,-2.175,.134,.079,.073,.03);
    }
  }
  for(const [x,z] of [[41.6,63.23],[47.7,69.74],[66.6,65.29],[51.5,66.77],[52.7,66.77]]){
    const across=x>51&&x<53;
    const grate=(m,s,y,w,d)=>cub(m,x+(across?0:s),y,z+(across?s:0),across?d:w,.006,across?w:d);
    grate(k.iron,0,-3.499,2.87,.26);
    for(let j=0;j<38;j++)grate(k.pipe,(j-18.5)*.074,-3.495,.022,.232);
  }

  for(const [x,z] of [[41.6,64.85],[47.7,68.15],[49.3,65.31],[55.05,66.75],[61.34,65.81],[66.62,67.37]]){
    for(const s of [-1,1])cub(k.iron,x+s*.58,-.59,z,.027,.29,.036);
    cub(k.iron,x,-.675,z,1.34,.103,.385);
    cub(k.lantern,x,-.753,z,1.202,.079,.308);
    for(let i=0;i<7;i++)cub(k.pipe,x+(i-3)*.185,-.759,z,.013,.084,.326);
    lampSites.push({x,y:-.848,z,power:.84,color:x<52?0xffd7ae:0xd5e9ff});
    note('cellar-light');
  }
  for(const [x,z,d] of [[41.6,63,-1],[47.7,70,1],[66.6,65,-1]]){
    cub(k.iron,x,-.395,z+d*1.25,1.03,.095,.283);
    cub(k.lantern,x,-.462,z+d*1.25,.946,.067,.19);
    lampSites.push({x,y:-.61,z:z+d*1.25,power:.49,color:0xffc085});
  }
}

// Small framed landscape prints, in the same screen-print colours as
// the shop awning. The picture, mat, frame and highlights share the
// existing pigment batches. No text or additional texture chart.
function landscape({k,paint,note},{panel,print},u,v,w,evening,town=false) {
  const h=w*.68;
  panel(k.wood,u,v-h*.5-.074,.012,w+.146,h+.148,.081);
  panel(k.brass,u,v-h*.5-.027,.091,w+.054,h+.054,.014);
  panel(k.marble,u,v-h*.5,.101,w,h,.01);
  const page=(m,points,layer)=>print(m,points.map(([a,b])=>[u+w*.425*a,v+h*.398*b]),.112+.0028*layer);
  const sky=paint(evening?'#c67649':'#85b9bd'),jade=paint('#204e51'),sun=paint('#f6d996');
  page(sky,[[-1,-1],[1,-1],[1,1],[-1,1]],0);
  page(sun,Array.from({length:24},(_,i)=>[(evening?-.39:.43)+.173*cos(tau*i/24),.446+.271*sin(tau*i/24)]),1);
  const mountain=(m,points,layer)=>{
    for(let j=1;j<points.length;j++){
      const [a,b]=points[j-1],[c,d]=points[j];
      page(m,[[a,-1],[c,-1],[c,d],[a,b]],layer);
    }
  };
  mountain(paint(evening?'#a0432b':'#55767b'),[[-1,.28],[-.63,.03],[-.3,.19],[.26,-.07],[.68,.37],[1,.19]],2);
  mountain(jade,[[-1,.07],[-.67,-.11],[-.51,-.1],[-.24,-.23],[.52,.04],[.675,-.018],[1,.071]],3);
  page(paint('#597c80'),[[-1,-.42],[1,-.42],[1,-1],[-1,-1]],4);
  for(let i=0;i<7;i++){
    const x=.34*cos(i*.77),y=-.51-.056*i;
    page(sun,[[x,y],[x+.22,y],[x+.31,y-.018],[x-.09,y-.018]],5);
  }
  if(town){
    const buildings=[paint('#af5736'),paint('#cca567'),paint('#467167')];
    for(let i=0;i<5;i++){
      const x=-.884+i*.346,y=.165+.16*cos(i*3.78);
      page(buildings[i%3],[[x,-.862],[x+.316,-.862],[x+.316,y],[x,y]],6);
      page(jade,[[x-.021,y],[x+.337,y],[x+.337,y+.068],[x-.021,y+.068]],7);
      for(let j=0;j<2;j++)for(let row=0;row<3;row++){
        const a=x+.042+.15*j,b=y-.094-.229*row;
        page((row+j+i)%3?jade:sun,[[a,b],[a+.08,b],[a+.08,b-.156],[a,b-.156]],7);
      }
    }
    page(jade,[[-1,-.86],[1,-.86],[1,-1],[-1,-1]],8);
  }else if(evening){
    // Silhouetted river lights and a two-tone sail against the sunset.
    page(jade,[[-.17,-.605],[.57,-.605],[.47,-.713],[-.046,-.713]],7);
    page(jade,[[.11,.388],[.132,.388],[.132,-.621],[.11,-.621]],7);
    page(sun,[[.091,.259],[.091,-.549],[-.245,-.549]],8);
    page(paint('#d66f3b'),[[.146,.387],[.146,-.559],[.527,-.559]],8);
    for(let j=0;j<5;j++){
      const x=-.95+.154*j;
      page(sun,[[x,-.364],[x+.031,-.364],[x+.031,-.324],[x,-.324]],8);
    }
  }else for(const [x,y] of [[-.82,.46],[-.64,.07],[.78,.31],[.92,.17]]){
    for(let j=0;j<3;j++){
      const t=y-.32*j;
      page(jade,[[x,t],[x+.08+j*.023,t-.53],[x-.08-j*.023,t-.53]],6+j);
    }
  }
  note('laurentides-print');
}

function bookcase({k,layout,cub,draw,paint,note}) {
  const {x,y,z,w,h,d}=layout.props.find(p=>p.id==='loft-books');
  const covers=['#a8543b','#93412d','#445952','#446c6b','#745234','#965734','#c19551','#324352'].map(c=>paint(c));
  cub(k.wood,x,y,z-d/2+.044,w,h,.083,.55);
  const step=(h-.186)/5;
  for(const s of [-1,0,1])cub(k.cedar,x+s*(w-.103)/2,y,z,.103,h,d);
  cub(k.wood,x,y,z,w,.148,d,.75);
  for(let j=0;j<=5;j++){
    const f=y+.11+j*step;
    cub(k.cedar,x,f,z,w,.076,d);
    if(j===5)break;
    for(const s of [-1,1]){
      const u=x+s*.768;
      if(!j){
        cub(k.stoneGreen,u,f+.084,z+.106,1.411,step-.082,.21);
        cub(k.brass,u,f+.236,z+.213,.223,.032,.029);
      }else{
        for(let i=0;i<18;i++){
          const t=j*27+i+s*39,v=u+(i-8.5)*.076;
          const size=.255+.079*Math.sin(15*t),front=z+.196+.021*Math.cos(t);
          const m=covers[Math.abs(13*t+Math.floor(t/7))%covers.length];
          cub(m,v,f+.076,front-.117,.074,size,.234);
          const spine=plane({draw},v,front,0,1);
          spine.patch(i%2?k.brass:k.marble,0,f+.063+size*.76,.003,.042,.014);
          if(i%3===0)spine.patch(k.brass,0,f+.117,.003,.074,.022);
          if(i%4===1)for(const y of [.104,.12])spine.patch(k.brass,0,f+y,.003,.063,.006);
        }
      }
    }
  }
  note('loft-library');
}

function apartment(api){
  const {k,cub,draw,lids,lampSites,sign,lathe,paint,note}=api;
  const wall=(...args)=>plane(api,...args);
  const cream=paint('#ddd1b4'),pine=paint('#335451'),ivory=paint('#f0ddba');
  const north=wall(0,44.25,0,1),south=wall(0,49.75,0,-1);
  // Maple and walnut inlay follows the long, unobstructed path, offset
  // from the library wall to clear the short partition and both cases.
  const inlay=(m,x,X,z,Z,shade=1)=>draw.polygon(m,
    [[x,3.405,z],[X,3.405,z],[X,3.405,Z],[x,3.405,Z]],[0,1,0],shade);
  for(const s of [-1,1]){
    const z=47.46+.644*s;
    for(const d of [-.113,.113]){
      inlay(k.wood,36.18,63.31,z+d-.043,z+d+.043,.44);
      inlay(k.cedar,36.18,63.31,z+d+.044,z+d+.067,.95);
    }
    for(let i=0;i<64;i++){
      const x=36.41+i*.423;
      draw.polygon(k.cedar,[[x-.121,3.406,z],[x,3.406,z-.069],[x+.121,3.406,z],[x,3.406,z+.069]],[0,1,0],.8);
    }
  }
  inlay(k.wood,36.098,36.18,46.66,48.284,.44);
  inlay(k.wood,63.31,63.392,46.66,48.284,.44);
  const sections=[
    [north,36,40],[north,43,49],[north,52,54],[north,54.25,63.75],
    [south,-39,-36],[south,-45,-42],[south,-54,-48],[south,-61,-57],
    [wall(54.25,45.45,1,0),-1.2,1.2],[wall(54,45.45,-1,0),-1.2,1.2],
    [wall(63.75,47,-1,0),-2.75,2.75]
  ];
  for(const [{panel},a,b] of sections){
    const w=b-a,u=(a+b)*.5;
    // Keep the original dark plinth exposed under the raised panels.
    panel(pine,u,3.751,.003,w,.742,.021);
    panel(k.cedar,u,3.752,.025,w,.063,.048);
    panel(k.cedar,u,4.428,.024,w,.083,.063);
    panel(k.brass,u,4.414,.024,w,.023,.037);
    panel(cream,u,4.497,.002,w,2.08,.016);
    panel(k.cedar,u,6.244,.022,w,.066,.043);
    panel(k.brass,u,6.227,.018,w,.017,.026);
    const count=Math.round(w/.689);
    for(let i=0;i<count;i++){
      const t=a+(i+.5)*w/count;
      panel(k.stoneGreen,t,3.847,.027,w/count-.071,.512,.019,1.3);
      panel(k.stoneGreen,t,3.881,.046,w/count-.139,.444,.017,.82);
    }
  }
  // Restore the full visible and ballistic apertures of all four windows.
  for(const [side,u] of [[north,41.5],[north,50.5],[south,-40.5],[south,-55.5]]){
    const {panel,at}=side;
    panel(k.cedar,u,4.234,.002,3.18,.085,.14);
    panel(k.cedar,u,6.053,.002,3.18,.132,.131);
    panel(k.wood,u,6.21,.084,3.88,.044,.049);
    for(const s of [-1,1]){
      panel(k.cedar,u+s*1.548,4.289,.002,.093,1.772,.113);
      // Drawn curtains gather beside the frame, outside the clear span.
      for(let j=0;j<11;j++){
        const x=u+(1.57+j*.032)*s;
        const q=(du,y,t,d)=>at(x+du+s*t,y,d);
        const f=j%2?.092:.143,b=j%2?.143:.092;
        const row=(h,t)=>[q(0,h,t,f),q(.032*s,h,t,b)];
        const top=row(6.235,0),hem=row(4.112,.046),tie=row(4.744,.103);
        for(const [a,g] of [[top,tie],[tie,hem]])
          draw.polygon(ivory,[a[0],a[1],g[1],g[0]],side.normal,j%2?.66:.96);
      }
      panel(k.brass,u+s*1.861,4.719,.04,.38,.063,.106);
    }
    // A low cast-iron radiator fits entirely under each sill.
    for(let j=0;j<21;j++)panel(cream,u+(j-10)*.071,3.792,.038,.053,.371,.106);
    for(const h of [3.81,4.105])panel(k.iron,u,h,.021,1.64,.038,.061);
  }
  for(const u of [-48.07,-44.93])south.panel(k.cedar,u,3.4,.005,.136,2.66,.094);
  south.panel(k.cedar,-46.5,6.059,.005,3.28,.15,.114);
  for(const z of [44.25,49.75]){
    const s=z===44.25?1:-1;
    const end=s===1?63.75:61;
    cub(k.cedar,(36+end)/2,6.439,z+s*.081,end-36,.159,.162,.91);
    cub(k.wood,(36+end)/2,6.378,z+s*.038,end-36,.071,.076);
  }
  // The lid lifts with the map's survey view.
  lids.box(k.marble,[36,6.558,44.25],[63.75,6.581,49.75]);
  lids.box(k.marble,[61,6.558,49.75],[64,6.581,57.71]);
  for(const x of [36.12,43.52,48.747,54.11,60.78,63.65])
    lids.box(k.wood,[x-.098,6.395,44.25],[x+.098,6.58,49.75]);
  bookcase(api);
  landscape(api,wall(54.25,45.45,1,0),0,5.347,1.543,true);
  landscape(api,wall(54,45.45,-1,0),0,5.347,1.421,false);
  landscape(api,north,46,5.363,1.815,false);
  landscape(api,south,-50.83,5.333,1.728,false,true);
  // Brass picture rails and directed shades over the partition prints.
  for(const x of [53.971,54.279]){
    const s=x>54?1:-1;
    cub(k.brass,x+s*.086,6.025,45.45,.19,.056,.079);
    cub(k.iron,x+s*.18,5.989,45.45,.107,.095,.811);
    cub(k.lantern,x+s*.18,5.973,45.45,.071,.023,.744);
  }

  // Panelled doors to the closed apartments. All fittings stay against a
  // solid partition, clear of the route from the gallery to the stair.
  for(const [i,[{panel,at,normal},u]] of [[north,39],[south,-43.43],[north,55.331],[north,62.476]].entries()){
    panel(k.wood,u,3.416,.022,1.183,2.328,.067);
    panel(pine,u,3.448,.086,.992,2.191,.017);
    for(const s of [-1,1]){
      panel(k.cedar,u+s*.554,3.41,.058,.119,2.286,.063);
      for(const [y,h] of [[3.581,.672],[4.41,1.082]]){
        panel(k.stoneGreen,u+s*.215,y,.103,.378,h,.023,1.4);
        panel(pine,u+s*.215,y+.033,.126,.31,h-.066,.012);
      }
    }
    panel(k.brass,u-.431,4.279,.104,.063,.197,.043);
    panel(k.brass,u-.381,4.394,.147,.143,.026,.034);
    panel(k.brass,u,4.267,.103,.303,.091,.023);
    panel(k.iron,u,4.305,.126,.27,.024,.012);
    panel(k.brass,u,5.108,.138,.222,.104,.012);
    sign(String(201+i),...at(u,5.16,.153),.204,.091,normal[2]===1?0:PI,'#263731','#ffdf9e');
    panel(k.cedar,u,5.697,.058,1.284,.135,.081);
    panel(k.wood,u,5.832,.028,1.154,.363,.055);
    panel(k.glass,u,5.871,.085,1.048,.291,.021);
    for(let j=-2;j<=2;j++)panel(k.brass,u+j*.18,5.868,.106,.02,.299,.013);
    panel(k.cedar,u,6.185,.023,1.265,.051,.118);
    const [x,y,z]=at(u,4.938,.14);
    cub(k.brass,x,y,z,.035,.035,.015);
  }

  // Painted stairwell with bracketing along the true stair grade. The
  // sloping wood skirt terminates above the individual kickplates.
  // A thin finish hides the coincident service-wing brick and stair wall.
  draw.box(k.plaster,[61.002,0,50],[61.012,6.6,58]);
  // Inlaid nosing returns track the actual stair treads and risers.
  const {cuts}=api.layout.ramps.find(r=>r.id==='interior');
  for(let i=1;i<cuts.length;i++){
    const [[,a,z]]=cuts[i-1],[[,b,Z]]=cuts[i],y=(a+b)/2;
    for(const s of [-1,1]){
      const x=62.5+s*.95-.0415;
      draw.polygon(k.cedar,[[x,y+.005,z],[x+.083,y+.005,z],[x+.083,y+.005,Z],[x,y+.005,Z]],[0,1,0],.83);
      draw.polygon(k.cedar,[[x,y,z+.005],[x+.083,y,z+.005],[x+.083,y+a-b,z+.005],[x,y+a-b,z+.005]],[0,0,1],.67);
    }
  }
  for(const x of [60.923,64.077])cub(k.cedar,x,.01,58.014,.142,2.967,.116,.79);
  cub(k.cedar,62.5,2.972,58.028,3.186,.168,.136);
  cub(k.wood,62.5,3.137,58.036,3.35,.083,.208);
  for(const s of [-1,1]){
    const x=s<0?61:64;
    const point=(z,h,d)=>[x-s*d,(58-z)*.425+h,z];
    const n=[-s,0,0];
    draw.polygon(pine,[point(50,.453,.021),point(58,.453,.021),point(58,1.14,.021),point(50,1.14,.021)],n);
    for(const h of [.47,1.14])draw.beam(k.wood,point(50,h,.047),point(58,h,.047),.074,.079);
    for(let i=0;i<10;i++){
      const z=50.3+i*.788;
      draw.beam(k.cedar,point(z,.48,.027),point(z,1.14,.027),.034,.067);
    }
    landscape(api,wall(x,54,-s,0),0,3.963,1.226,s===1,s===-1);
  }
  const exit=wall(62.5,57.7,0,-1);
  exit.panel(k.iron,0,3.158,.012,1.322,.338,.086);
  sign('SORTIE',62.5,3.328,57.595,1.26,.298,PI);
  landscape(api,exit,0,4.892,1.832,false);
  for(const [x,z,y] of [[39.666,47,5.961],[46.25,47,5.961],[52,47.53,5.961],
    [57.86,47.22,5.961],[62.46,47,5.961],[62.46,52.44,5.313],[62.46,56.25,4.05]]){
    lathe(k.brass,x,y,z,[[.097,.228],[.097,.272],[.016,.28],[.016,6.5-y],[.183,6.52-y],[.183,6.56-y]],10);
    lathe(k.lantern,x,y,z,[[.001,0],[.164,.052],[.19,.166],[.148,.227],[.074,.238]],16);
    lathe(k.stoneGreen,x,y,z,[[.233,.161],[.232,.173],[.111,.24],[.084,.24]],16);
    lampSites.push({x,y:y-.12,z,color:0xffd49c,power:.69});
    note('opal-pendant');
  }
}

// The partition around the bedroom and the open well is seen from both
// storeys. Work from the finished faces, leaving all three passages clear.
function upperFlat(api){
  const {k,cub,paint,lids}=api;
  const blue=paint('#406363'),cream=paint('#ebcf94');
  for(const {id,min:[x,,z],max:[X,,Z]} of api.layout.walls){
    if(!id.startsWith('dep-flat-'))continue;
    const across=X-x>Z-z,L=across?X-x:Z-z;
    for(const s of [-1,1]){
      const wall=across?plane(api,(x+X)*.5,s<0?z:Z,0,s):plane(api,s<0?x:X,(z+Z)*.5,s,0);
      wall.panel(blue,0,3.754,.002,L,.82,.019);
      wall.panel(k.wood,0,4.544,.022,L,.104,.038);
      wall.panel(k.brass,0,4.519,.022,L,.025,.02);
      wall.panel(k.cedar,0,7.057,.002,L,.182,.081);
      wall.panel(k.wood,0,7.231,.002,L,.168,.136);
      for(const u of [L/2-.053,-L/2+.053])wall.panel(k.wood,u,3.754,.015,.106,3.303,.052,.86);
    }
  }
  for(const [x,z,n,w,town] of [[73,27.5,1,3.18,true],[73,33.85,1,1.68,false],
    [66.4,39.49,1,3.24,false],[91.6,39.44,-1,2.44,true]]){
    const wall=plane(api,x,z,n,0);
    landscape(api,wall,0,5.866,w,x===73,town);
    wall.panel(k.brass,0,6.012+w*.34,.009,w*.46,.065,.196);
    wall.panel(k.lantern,0,5.994+w*.34,.133,w*.427,.018,.064);
  }
  const dial=plane(api,66.416,29.95,1,0);
  dial.panel(k.wood,0,5.289,0,.782,.782,.028);
  for(const [m,r,d] of [[k.wood,.625,.029],[k.brass,.577,.032],[k.marble,.524,.036]]){
    dial.print(m,Array.from({length:48},(_,i)=>[r*cos(i*tau/48),5.68+r*sin(i*tau/48)]),d);
  }
  for(let i=0;i<12;i++){
    const a=i*tau/12;
    dial.print(k.iron,[[.39,-.03],[.491,-.03],[.491,.03],[.39,.03]].map(([x,y])=>
      [x*cos(a)-y*sin(a),5.68+x*sin(a)+y*cos(a)]),.04);
  }
  dial.print(k.iron,[[-.227,5.874],[.024,5.685],[-.014,5.647]],.043);
  dial.print(k.iron,[[.356,5.84],[.018,5.652],[-.018,5.697]],.046);
  // Deep casing and a fanlight motif over the open iron stair entrance.
  const lintel=plane(api,86.5,43.6,0,-1);
  for(const s of [-1,1]){
    lintel.panel(k.wood,s*1.591,3.406,.005,.159,2.967,.113);
    lintel.panel(k.cedar,s*1.543,3.447,.118,.038,2.77,.021);
  }
  lintel.panel(k.wood,0,6.215,.005,3.431,.195,.161);
  lintel.panel(blue,0,6.41,.002,3.171,.573,.051);
  for(let j=-4;j<=4;j++){
    const u=j*.343;
    lintel.print(k.brass,[[u-.125,6.693],[u,6.491],[u+.125,6.693],[u,6.899]],.055);
    lintel.print(k.wood,[[u-.091,6.693],[u,6.539],[u+.091,6.693],[u,6.841]],.062);
  }
  lintel.panel(k.cedar,0,6.986,.003,3.416,.124,.137);
  // Boxed timber joists frame the lit well. All suspended components
  // share the lid so they lift in the survey view.
  for(const z of [25,35]){
    lids.box(k.wood,[72.82,7.039,z-.125],[83.22,7.4,z+.125]);
    lids.box(k.wood,[72.82,6.978,z-.158],[83.22,7.039,z+.158],1.48);
  }
  for(const x of [73,83])lids.box(k.wood,[x-.12,7.039,25.13],[x+.12,7.4,34.87]);
  for(const x of [75.5,80.5])for(const z of [27.5,32.5]){
    lids.box(k.iron,[x-.344,5.848,z-.344],[x+.344,5.887,z+.344],1.74);
    lids.box(k.iron,[x-.303,5.598,z-.303],[x+.303,5.635,z+.303]);
    for(const dx of [-.282,.282])for(const dz of [-.282,.282])
      lids.beam(k.iron,[x+dx,5.629,z+dz],[x+dx,5.77,z+dz],.022);
  }
  for(const x of [73.105,82.895])for(const z of [25.103,34.897]){
    cub(k.wood,x,3.393,z,.152,.899,.152,.74);
    cub(cream,x,4.29,z,.163,.061,.163);
  }
}

export function interiors(api) {
  cellar(api);
  apartment(api);
  upperFlat(api);
}
