import { bayouRandom } from './bayou-materials.js';

// Hand-lettered parish signs, forestry charts and equipment labels. One atlas
// for every camera distance, including the small boards inside the huts.
function bayouParishSigns(T) {
  const canvas=document.createElement('canvas'),rng=bayouRandom(29843);
  canvas.width=2048;canvas.height=2048;
  const c=canvas.getContext('2d'),cream='#ffe4ac',ochre='#e0ac57',pine='#143e3b',red='#842d21';
  const captions=[
    ['CYPRESS  BAYOU','PARISH  •  1908',pine],['TRUSS  No. 3','CYPRESS   CROSSING',red],
    ['CYPRESS  SAWMILL','LOUISIANA   TIMBER   CO.',red],['ENGINE  HOUSE','MILL   No. 1',pine],
    ['RANGER  STATION','WILDLIFE   &   FISHERIES',pine],['CYPRESS  LANDING','PARISH   FERRY   •   EST.  1894',pine],
    ['BOAT  REPAIR','MOTOR   &   MARINE',red],['TIDE  TABLES','',pine],
    ['CYPRESS   PARISH','',pine],['MILL   01','ROUGH   CUT',red],
    ['BAIT  &  ICE','LIVE   CRAWFISH',pine],['BAYOU  GAS','MARINE   FUEL',red],
    ['NO  WAKE','SLOW   WATER',red],['MILL   YARD','WEST   LANDING',pine],
    ['BONDED  STORES','SEALED   FREIGHT   •   04',red],['NORTH  FORK','WILDLIFE   REFUGE',pine]
  ];
  function text(str,y,size,color,font='Georgia,serif',w=914){
    c.fillStyle=color;c.textAlign='center';c.font='bold '+size+'px '+font;
    c.fillText(str,512,y,w);
  }
  captions.forEach(([top,sub,bg],i)=>{
    c.save();c.translate(i%2*1024,(i>>1)*256);
    c.fillStyle=bg;c.fillRect(0,0,1024,256);
    c.lineWidth=5;c.strokeStyle=ochre;c.strokeRect(14,13,996,230);
    c.lineWidth=2;c.strokeStyle=cream;c.strokeRect(23,22,978,212);
    if(sub){
      text(top,147,116,'#181c18');text(top,141,116,cream);
      text(sub,206,39,ochre,'Arial,sans-serif',631);
      for(const x of [74,850]){
        c.fillStyle=ochre;c.fillRect(x,189,100,3);
        for(const off of [-4,104]){c.beginPath();c.arc(x+off,190,5,0,6.29);c.fill();}
      }
    }else{
      c.fillStyle='#dbc997';c.fillRect(30,30,964,196);
      c.fillStyle='#b1b37a';
      for(let j=0;j<170;j++){
        c.beginPath();c.ellipse(90+rng()*844,64+rng()*126,12+rng()*42,3+rng()*22,rng(),0,6.29);c.fill();
      }
      for(let j=0;j<15;j++){
        const y=35+j*13;
        c.strokeStyle='#ad966b';c.lineWidth=1;c.beginPath();c.moveTo(31,y);c.lineTo(993,y);c.stroke();
        c.beginPath();c.moveTo(36+j*67,30);c.lineTo(36+j*67,226);c.stroke();
      }
      for(let j=0;j<6;j++){
        c.lineWidth=j===0?11:4;c.strokeStyle='#408179';c.beginPath();c.moveTo(30,151);
        c.bezierCurveTo(268,j*27-25,357,300-j*19,532,126);
        c.bezierCurveTo(666,48+j*18,831,248-j*32,993,63+j*19);c.stroke();
      }
      c.fillStyle=pine;c.fillRect(35,35,291,49);c.fillStyle=cream;c.font='bold 27px Georgia';c.fillText(top,52,69);
      for(let j=0;j<8;j++){c.fillStyle=red;c.beginPath();c.arc(160+rng()*700,85+rng()*92,6,0,6.29);c.fill();}
    }
    for(let j=0;j<1900;j++){
      c.fillStyle=j%2?'rgba(255,221,158,.25)':'rgba(12,23,19,.36)';
      c.fillRect(rng()*1024,rng()*256,rng()*12+1,rng()*2+.5);
    }
    for(const x of [42,982])for(const y of [41,215]){
      c.fillStyle='#483720';c.beginPath();c.arc(x,y,8,0,6.29);c.fill();c.fillStyle=ochre;c.fillRect(x-4,y-6,8,7);
    }
    c.restore();
  });
  const map=new T.CanvasTexture(canvas);map.anisotropy=8;map.colorSpace=T.SRGBColorSpace;
  return new T.MeshStandardMaterial({name:'bayou-parish-enamel',map,roughness:.65,metalness:.06});
}

function dressBayouWharf(G,layout,kit,main,note){
  const {beam,face,box,lathe}=main,atlas=bayouParishSigns(G.THREE);
  const {brass,teal,ivory,ink,steel,red,timber,glow,rope,rust}=kit;
  const tau=Math.PI*2;
  // Local (s, height, out) coordinates for fixtures on either wall axis.
  function facade(axis,plane,side=1){
    const horizontal=axis==='x',n=horizontal?[0,0,side]:[side,0,0];
    const p=(u,h,d=0)=>horizontal?[u,h,plane+d*side]:[plane+d*side,h,u];
    function bar(m,u,h,U,H,d,w,b=w){beam(m,p(u,h,d),p(U,H,d),w,b);}
    function panel(m,u,h,w,ht,d,uv){
      face(m,[p(u-w/2,h-ht/2,d),p(u+w/2,h-ht/2,d),p(u+w/2,h+ht/2,d),p(u-w/2,h+ht/2,d)],n,1,uv);
    }
    function board(id,u,h,w,ht,d=.14){
      const a=(id%2)*.5+.002,b=1-(id>>1)*.125-.002,A=a+.496,B=b-.121;
      const flip=horizontal?side<0:side>0;
      const left=flip?A:a,right=flip?a:A;
      bar(ink,u-w*.51,h,u+w*.51,h,d-.055,.05,ht*.54);
      panel(atlas,u,h,w,ht,d,[[left,B],[right,B],[right,b],[left,b]]);
      for(const j of [-1,1])bar(brass,u-w*.51,h+j*ht*.52,u+w*.51,h+j*ht*.52,d,.024);
      note('parish-sign');
    }
    // Give each projecting board a pair of brackets that clear the drip edge.
    function marquee(id,u,h,w,ht,d=.615){
      for(const side of [-1,1]){
        const x=u+w*.405*side;
        beam(ink,p(x,h,0),p(x,h,d-.065),.042);
        beam(ink,p(x,h-.34,0),p(x,h,d-.065),.032);
      }
      board(id,u,h,w,ht,d);
    }
    function ring(m,u,h,r,d,t,parts=24){
      let prev=p(u+r,h,d);
      for(let i=1;i<=parts;i++){
        const theta=i*tau/parts,next=p(u+r*Math.cos(theta),h+r*Math.sin(theta),d);
        beam(typeof m==='function'?m(i):m,prev,next,t,t,6);prev=next;
      }
    }
    function light(u,h,d=.31){
      const [x,,z]=p(u,h,d);
      beam(ink,p(u,h+.16,0),p(u,h+.16,d),.028);
      lathe(ink,x,h,z,[[.02,.215],[.062,.20],[.11,.068],[.19,.04]],10);
      lathe(brass,x,h,z,[[0,.216],[.023,.217]],12);
      lathe(glow,x,h,z,[[-.178,.058],[-.139,.09],[0,.094]],10);
      lathe(ink,x,h,z,[[-.209,.08],[-.173,.10]],10);
      for(const sign of [-1,1])bar(ink,u+sign*.078,h,u+sign*.078,h-.19,d+.038,.009);
      note('brass-lantern');
    }
    function buoy(u,h,d=.159){
      bar(ink,u,h+.28,u,h+.46,d-.06,.047);
      ring(i=>i%6<2?ivory:red,u,h,.314,d,.073);
      ring(rope,u,h,.431,d,.015);
      for(let i=0;i<4;i++){
        const a=tau*(i+.08)/4;
        beam(ivory,p(u+.349*Math.cos(a),h+.349*Math.sin(a),d),p(u+.44*Math.cos(a),h+.44*Math.sin(a),d),.021);
      }
      note('life-ring');
    }
    function sash(u,h,w,ht,cols=4,d=.109){
      panel(ink,u,h,w+.17,ht+.16,d-.015);
      panel(kit.glass,u,h,w,ht,d);
      for(let j=0;j<=cols;j++){
        const at=u+w*(j/cols-.5);
        bar(j===0||j===cols?ivory:ink,at,h-ht/2,at,h+ht/2,d+.026,j===0||j===cols?.043:.019);
      }
      for(const j of [-1,0,1])bar(j?ivory:ink,u-w*.5-.063,h+j*ht*.5,u+w*.5+.063,h+j*ht*.5,d+.032,j?.049:.02);
      bar(teal,u-w*.5-.15,h-ht*.5-.09,u+w*.5+.15,h-ht*.5-.09,d+.052,.079,.042);
      note('clerestory');
    }
    return {p,bar,panel,board,marquee,light,buoy,ring,sash};
  }
  function line(a,b,drop,mat=ink,t=.015){
    let prev=a;
    for(let i=1;i<=14;i++){
      const f=i/14,pt=a.map((v,j)=>v+(b[j]-v)*f-(j===1?drop*4*f*(1-f):0));
      beam(mat,prev,pt,t);prev=pt;
    }
  }
  facade('x',32.41).board(14,79.35,3.62,3.50,.84,.19);
  // The two end trusses hang from the existing posts. Their lowest part is
  // above the gate leaves. The painted side follows the solid south screen.
  for(const side of [-1,1]){
    const end=side===1?60:41,wall=facade('z',end,side);
    wall.bar(teal,40.88,5.78,47.12,5.78,.22,.12,.168);
    for(const s of [-1,1]){
      const z=44+s*2.84;
      wall.bar(ivory,z,5.96,44,7.27,.23,.093);
      wall.bar(ink,z,5.64,44+s*1.53,6.57,.235,.068);
      wall.bar(red,44+s*.85,5.89,44+s*.85,6.78,.08,.08);
      wall.light(44+s*2.21,5.61,.32);
      wall.bar(brass,44+s*2.38,5.78,44+s*2.91,5.78,.355,.035);
    }
    wall.board(1,44,6.06,2.72,.70,.368);
    const leaf=facade('z',side===1?60.05:40.8,side),z=side===1?46.425:41.535;
    for(const s of [-1,1]){
      leaf.bar(teal,z+s*.466,2.93,z+s*.466,5.17,.079,.05);
      for(const y of [3.13,4.98]){
        leaf.bar(ink,z-.516,y,z+.516,y,.127,.035,.073);
        beam(brass,leaf.p(z+s*.398,y,.154),leaf.p(z+s*.398,y,.191),.039,.039,8);
      }
    }
    leaf.bar(ivory,z-.419,3.22,z+.419,4.9,.088,.046);
    leaf.ring(brass,z,4.03,.11,.17,.022,14);
    leaf.bar(ink,z,4.13,z,4.21,.155,.046);
  }
  for(const side of [-1,1]){
    const w=facade('x',side===1?47.05:46.83,side);
    for(let j=0;j<=4;j++){
      const x=42.32+3.59*j;
      w.bar(teal,x,2.93,x,5.82,.071,.081);
      if(j<4)w.bar(timber,x+.07,j%2?3.03:5.69,x+3.52,j%2?5.69:3.03,.066,.072);
      for(const y of [3.14,5.63]){
        w.bar(ink,x-.159,y,x+.159,y,.17,.018,.096);
        beam(brass,w.p(x,y,.185),w.p(x,y,.22),.044,.044,6);
      }
    }
    for(const h of [3.01,5.81])w.bar(ivory,42.18,h,56.82,h,.079,.053);
    w.board(side>0?0:15,49.5,4.49,side>0?7.18:3.74,side>0?1.57:1.04,.247);
    for(const x of [44.19,54.86])w.buoy(x,4.12,.232);
    for(const x of [45.91,53.09])w.light(x,5.38,.39);
    line(w.p(42.29,5.84,.18),w.p(56.71,5.84,.18),.39);
  }
  for(const x of [46.7,56.3]){
    const foot=facade('x',46.5);
    for(const y of [-1.41,1.84,2.13])foot.bar(ink,x-.02,y,x+1.27,y,.04,.052,.065);
    foot.bar(ivory,x+.62,-1.85,x+.62,1.55,.072,.033,.132);
    for(let n=0;n<16;n++)foot.bar(n%5?ink:red,x+.49,-1.68+n*.20,x+(n%5?.63:.75),-1.68+n*.20,.11,.015,.031);
    for(const z of [41.77,46.19])for(const side of [-1,1]){
      beam(timber,[x+.625+side*.60,.72,z],[x+.625+side*1.95,2.17,z],.113);
    }
  }
  for(const z of [41.77,46.19])beam(timber,[46.61,2.14,z],[57.67,2.14,z],.146,.091);
  // Rope ties, joint bands and painted caps on the surveyed posts. No new
  // rail spans at junctions and no support through the lower passage.
  for(const edge of layout.edges){
    if(!['wood','timber'].includes(edge.material))continue;
    const {a,b}=edge,n=Math.ceil(Math.hypot(a[0]-b[0],a[2]-b[2])/2.38);
    for(let j=0;j<=n;j++){
      const [x,y,z]=a.map((v,k)=>v+(b[k]-v)*j/n);
      box(ink,x-.068,y+.94,z-.068,x+.068,y+.995,z+.068);
      for(const h of [.425,.47])box(rope,x-.062,y+h,z-.062,x+.062,y+h+.034,z+.062);
    }
  }

  // Sawmill. The carriage drive sits on the blind north wall. Twin cast
  // pulleys run under the clerestory and are connected by a leather belt.
  function drive(w,u,h,r,d){
    w.bar(teal,u,h-r-.09,u,h+r+.09,.065,.061,.08);
    for(const depth of [d-.071,d+.071])w.ring(ink,u,h,r,depth,.043,32);
    w.ring(red,u,h,r-.081,d,.071,30);
    for(let j=0;j<8;j++){
      const a=tau*j/8+.2;
      w.bar(red,u,h,u+(r-.13)*Math.cos(a),h+(r-.13)*Math.sin(a),d,.034,.045);
    }
    beam(steel,w.p(u,h,.03),w.p(u,h,d+.113),.155,.155,14);
    beam(brass,w.p(u,h,d+.114),w.p(u,h,d+.155),.081,.081,10);
    note('belt-pulley');
  }
  const machinery=facade('x',18.085);
  for(const [x,w] of [[11.17,2.98],[15,3.89],[18.8,2.97]]){
    machinery.sash(x,7.05,w,1.09,6);
    machinery.bar(teal,x-w*.5,6.19,x+w*.5,6.19,.088,.074);
  }
  drive(machinery,11.74,5.01,1.02,.16);drive(machinery,17.48,5.45,.57,.16);
  for(const j of [-1,1])machinery.bar(ink,11.74,5.01+j,17.48,5.45+j*.56,.164,.094,.029);
  machinery.board(9,14.76,4.91,2.38,.74,.131);
  machinery.light(15,6.08,.39);
  for(let j=0;j<3;j++){
    const x=19.4+j*.35;
    machinery.bar(j===1?brass:teal,x,3.53,x,6.08,.139,.084);
    for(const h of [3.78,4.66,5.91])machinery.bar(ink,x,h,x,h+.052,.139,.104);
    if(j!==1)machinery.ring(red,x,4.98,.159,.283,.021,12);
  }
  const engine=facade('x',18.085),boiler=facade('z',28.915,-1);
  engine.board(3,25.12,6.06,4.62,1.13,.185);
  for(const x of [22.12,28.23])engine.light(x,6.24);
  for(let j=0;j<6;j++){
    const x=22.16+j*1.126;
    engine.bar(teal,x,3.97,x,5.41,.121,.087);
    engine.bar(rust,x,5.37,x+.25,5.37,.17,.076);
    engine.ring(brass,x,4.75,.255,.224,.034,16);
    for(let i=0;i<3;i++){
      const a=i*tau/3+.2;
      engine.bar(red,x,4.75,x+.242*Math.cos(a),4.75+.242*Math.sin(a),.232,.025);
    }
  }
  for(const y of [3.97,5.39])engine.bar(ink,21.27,y,28.94,y,.104,.10);
  boiler.sash(20.28,5.52,3.33,1.36,6);
  const mill=facade('x',29.085),shed=facade('x',35);
  mill.sash(19.5,5.55,1.69,1.83);
  for(const x of [9.18,13.83,18.07,20.82]){
    mill.bar(red,x,3.85,x,7.88,.08,.084);
    mill.light(x,6.27);
  }
  mill.bar(teal,9,7.67,21,7.67,.11,.104);
  mill.sash(15.94,7.37,3.72,.76,6);
  shed.marquee(2,14.53,6.91,5.67,1.33);
  for(const x of [9.2,19.8]){
    const sign=x<15?1:-1;
    shed.bar(teal,x,5.46,x+sign*1.26,6.55,.003,.09);
    shed.bar(ink,x,3.57,x,6.58,-.08,.115);
    shed.light(x,6.12,.32);
    for(const y of [3.88,4.03,5.5,6.45])shed.bar(brass,x-.12,y,x+.12,y,.047,.019,.038);
    for(const shift of [2.65,3.39])shed.bar(ink,x+sign*shift,6.27,x+sign*shift,7.19,.189,.049);
  }
  shed.bar(teal,8.73,6.57,20.27,6.57,.128,.115);
  // Lateral boiler stack, guy wires, roof ventilators and an elevated stave
  // tank on piles behind the yard. The footprint stays north of the deck.
  const tx=24.8,tz=14.25;
  for(const sign of [-1,1])for(const j of [-1,1]){
    const x=tx+sign*1.33,z=tz+j*1.33;
    beam(timber,[x,-2.2,z],[x,10.49,z],.17);
    for(let h=-1;h<10;h+=3.72){
      beam(ink,[x,h,z],[tx-sign*1.33,h+3.65,z],.058);
      beam(timber,[x,h,z],[x,h+3.65,tz-j*1.33],.084);
    }
  }
  lathe(timber,tx,10.33,tz,[[0,2.28],[.24,2.28]],20);
  lathe(kit.ranger,tx,10.53,tz,[[0,1.84],[3.28,1.91]],32);
  for(let i=0;i<7;i++)lathe(ink,tx,10.6+i*.52,tz,[[0,1.88+i*.012],[.076,1.88+i*.012]],32);
  lathe(red,tx,13.8,tz,[[0,2.17],[.11,2.17],[1.01,.16],[1.21,.16]],32);
  for(let i=0;i<16;i++){
    const a=i*tau/16;
    beam(steel,[tx+Math.cos(a)*2.18,13.9,tz+Math.sin(a)*2.18],[tx,14.89,tz],.029);
  }
  facade('x',tz+1.92).board(9,tx,12.24,2.42,1.11,.096);
  for(const j of [-1,1])beam(ink,[tx+j,12.24,tz+1.51],[tx+j,12.24,tz+1.99],.065);
  for(const height of [10.79,11.23,11.67,12.07])lathe(ivory,10.38,height,20.1,[[0,.323],[.115,.322]],14);
  line([10.38,12.16,20.1],[tx-1.8,13.71,tz],1.52);
  for(const x of [7,18.9])line([10.38,12.16,20.1],[x,x===7?9.07:10.39,x===7?22.1:23.5],.38);
  note('mill-water-tower');
  // The field station and ferry office carry different equipment, but their
  // light casings, sashes and tide charts come from the same river works.
  function charts(w,x,h,width=3.45){
    w.board(8,x,h,width,1.36,.119);
    for(const off of [-.46,.46]){
      w.bar(teal,x+width*off,h-.74,x+width*off,h+.74,.043,.043);
      w.light(x+width*off,h+.92,.23);
    }
    w.bar(timber,x-width/2-.12,h-.81,x+width/2+.12,h-.81,.11,.096,.045);
  }
  function keyRack(w,x,y){
    w.bar(ink,x-.67,y,x+.67,y,.057,.033,.5);
    for(let j=0;j<6;j++){
      const u=x-.535+j*.213;
      for(const h of [y-.223,y+.207]){
        w.bar(teal,u-.092,h,u+.092,h,.103,.024,.168);
        w.bar(ivory,u-.054,h+.071,u+.054,h+.071,.135,.01,.035);
        w.bar(brass,u-.036,h-.018,u+.036,h-.018,.146,.013);
      }
    }
  }
  const post=facade('x',15.085),interior=facade('x',7.085);
  post.marquee(4,43.5,6.12,4.11,.913);
  for(const x of [41.87,45.13]){
    post.bar(ivory,x,3.14,x,6.08,.091,.07);
    post.light(x,5.38);
    post.bar(ink,x,5.53,x,6.27,.28,.042);
    beam(ink,post.p(x,5.78),post.p(x,5.78,.314),.051);
  }
  post.sash(40.52,4.43,1.87,1.1,3);
  post.bar(red,38.69,5.91,50.31,5.91,.28,.063);
  post.buoy(49.37,4.55);
  interior.sash(41.39,4.7,2.76,1.53);
  charts(interior,45.77,4.54,4.35);
  keyRack(interior,49,4.43);
  const refuge=facade('z',39.085);
  refuge.board(15,11.22,5.26,4.4,.91);
  refuge.sash(11.22,4.05,3.04,.91,6);
  facade('z',38.915,-1).sash(11.22,4.42,3.71,1.43,6);
  facade('x',6.915,-1).sash(44.01,4.63,5.84,1.32,8);
  // Rooftop lattice aerial and porcelain crossarm insulators. The lines
  // between houses are high enough to leave the catwalk clear.
  for(const [x,z,y] of [[40.2,10.74,7.56],[64.5,89.5,3.64]]){
    const at=(i,h)=>[x+Math.cos(i*tau/3)*(.33-h*.043),y+h,z+Math.sin(i*tau/3)*(.33-h*.043)];
    for(let k=0;k<3;k++){
      beam(steel,at(k,0),at(k,5),.046);
      for(let j=0;j<7;j++){
        beam(j%2?ivory:red,at(k,j*.7),at(k+1,j*.7),.028);
        beam(steel,at(k,j*.7),at(k+1,j*.7+.7),.02);
      }
    }
    beam(steel,[x,y+4.78,z],[x,y+6.9,z],.035);
    lathe(glow,x,y+6.87,z,[[0,.067],[.11,.067],[.17,.03]],8);
    for(const h of [5.33,6.29]){
      beam(ink,[x-.91,y+h,z],[x+.91,y+h,z],.038);
      for(const s of [-1,1])lathe(ivory,x+.76*s,y+h,z,[[0,.056],[.12,.072],[.17,.056]],7);
    }
  }
  line([40.96,12.98,10.74],[tx,14.91,tz],2.46);
  line([39.44,13.94,10.74],[10.38,12.33,20.1],3.14);

  const ferry=facade('x',94.085),ticket=facade('x',93.915,-1);
  ferry.marquee(5,42.54,2.82,4.63,.89);
  for(const x of [39.49,45.55]){
    ferry.light(x,2.6);
    if(x<42)ferry.buoy(x,1.47);
  }
  ticket.sash(40.53,1.72,1.87,1.19,3);
  charts(ticket,43.88,1.59,3.31);
  const bait=facade('x',86.915,-1);
  bait.marquee(10,42.5,2.91,3.85,.81);
  bait.sash(40,1.6,1.29,1.08,2);
  bait.sash(45.01,1.6,1.29,1.08,2);
  const flank=facade('z',46.085);
  flank.buoy(92.87,1.5);flank.sash(87.93,1.66,1.22,1.16,2);
  for(const z of [88.81,92.19])flank.light(z,2.58);
  keyRack(facade('z',39.085),91.87,1.48);
  const fuel=facade('z',65.915,-1);
  fuel.board(11,89.38,2.14,3.32,.82,.143);fuel.buoy(87.04,1.51);fuel.light(89.48,2.56,.274);
  for(let i=0;i<9;i++){
    const z=88.1+i*.34;
    fuel.bar(i%2?red:teal,z,.44,z,1.31,.088,.072);
    for(const h of [.62,1.18])fuel.bar(brass,z,h,z,h+.058,.09,.092);
  }
  for(const h of [.44,1.35])fuel.bar(ink,87.98,h,90.98,h,.089,.102);
  const rear=facade('x',93.085);
  rear.sash(63,1.48,3.59,1.28,6);
  rear.light(60.62,2.26);rear.light(65.34,2.26);
  const gas=facade('z',59.915,-1);
  gas.ring(ivory,91.98,1.54,.512,.123,.048);
  gas.ring(red,91.98,1.54,.423,.127,.047);
  gas.panel(teal,91.98,1.54,.64,.64,.087);
  // Painted fuel drop in the flank medallion.
  face(brass,[[0,.32],[.15,.017],[.108,-.156],[0,-.21],[-.108,-.156],[-.15,.017]].map(([a,b])=>gas.p(91.98+a,1.54+b,.104)),[-1,0,0]);
  gas.buoy(86.91,1.42);gas.light(91.98,2.26);
  line([45.77,3.24,89.3],[64.5,8.62,89.5],1.28);
  // Boat repair shed. Oars and coiled line are hung on the inside face.
  const launch=facade('x',75.085),workshop=facade('z',87.915,-1),canal=facade('x',66.085);
  launch.board(6,82,3.32,4.49,1.01,.302);
  launch.bar(red,75.75,2.88,88.24,2.88,.163,.122);
  for(const x of [79.64,84.36]){
    launch.bar(teal,x,2.79,x,3.83,.135,.072);
    launch.light(x,2.95);
  }
  launch.sash(86.16,.8,2.29,1.51);
  launch.buoy(86.14,-.46);
  canal.board(12,82,2.51,3.63,.90,.21);
  canal.bar(red,76,2.86,88,2.86,.081,.105);
  for(const x of [77.54,86.46]){canal.buoy(x,.67);canal.light(x,1.78);}
  workshop.sash(69.13,1.72,4.72,1.22,7);
  for(let j=0;j<4;j++){
    const z=68.14+j*.79;
    workshop.bar(timber,z,-.64,z+.6,1.08,.12,.035);
    workshop.bar(j%2?red:ivory,z,-.64,z+.21,-.037,.12,.045,.123);
  }
  for(const z of [72.39,73.48]){
    for(let i=0;i<5;i++)workshop.ring(rope,z,.92,.221+i*.041,.145,.022,16);
    workshop.bar(ink,z,1.28,z,1.48,.121,.044);
  }
  for(const b of layout.buildings){
    if(!/^(sawmill|mill-|ranger|dock-|boathouse)/.test(b.id))continue;
    // Fascia runs with each roof. End grain, corner bands and sill trim
    // stop at the actual outer wall edges even at the open boathouse bay.
    for(const side of [-1,1]){
      const alongX=b.axis==='x',width=alongX?b.z1-b.z0:b.x1-b.x0;
      const outer=alongX?(side>0?b.z1:b.z0):(side>0?b.x1:b.x0);
      const h=b.eave-(b.ridge-b.eave)*.78/width-.089;
      const gutter=facade(b.axis,outer,side);
      gutter.bar(teal,alongX?b.x0-.33:b.z0-.33,h,alongX?b.x1+.33:b.z1+.33,h,.464,.059,.083);
      gutter.bar(ivory,alongX?b.x0-.33:b.z0-.33,h+.074,alongX?b.x1+.33:b.z1+.33,h+.074,.489,.051,.017);
    }
  }
}

export { dressBayouWharf };
