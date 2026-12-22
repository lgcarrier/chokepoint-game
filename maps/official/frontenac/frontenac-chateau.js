
// Upper storeys sit on the playable masonry. Keep the first course above the
// highest arch, and register just the overhanging roofs with the rain mask.
function frontenacChateau(layout,kit) {
  const {T,k,draw,lids,copper,lamp,note}=kit;
  const {PI,sin,cos}=Math,up=[0,1,0],down=[0,-1,0];
  const {brick,limestone:stone,marble:trim,darkStone:granite,iron,brass,bronze,snow}=k;
  const season=window.CZFrontenacClimate.season??'winter',snowy=season==='winter';
  const dusk=1-window.CZFrontenacClimate.daylight;
  const pick=(x,y,z)=>sin(7.93*x+21.43*y+10.11*z)**2;
  // A single luminous curtain chart also tints the unoccupied rooms. Its
  // UVs follow the whole fanlight, including the arched head and the sill.
  function glazing(){
    const canvas=document.createElement('canvas');canvas.width=768;canvas.height=1024;
    const c=canvas.getContext('2d');
    const wash=c.createRadialGradient(388,457,31,384,465,668);
    for(const [t,color] of [[0,'#fffdf2'],[.44,'#ffefcf'],[.77,'#e8b683'],[1,'#543839']])wash.addColorStop(t,color);
    c.fillStyle=wash;c.fillRect(0,0,768,1024);
    // Darken the window reveal at the head and foot of the fanlight.
    const falloff=c.createLinearGradient(0,0,0,1024);
    for(const [t,tone] of [[0,'#402130aa'],[.24,'#824b1900'],[.62,'#66442600'],[1,'#27141ca6']])
      falloff.addColorStop(t,tone);
    c.fillStyle=falloff;c.fillRect(0,0,768,1024);
    for(let i=0;i<768;i++){
      const a=.065+.055*cos(i*.17)+.022*cos(i*.53);
      c.fillStyle='rgba(88,47,27,'+a+')';c.fillRect(i,0,1,1024);
    }
    // Tasselled valance above a small table lamp.
    for(let j=0;j<3;j++){
      const x=256*j;
      c.beginPath();c.moveTo(x,0);c.quadraticCurveTo(x+128,246,x+256,0);
      c.fillStyle='#84343a';c.fill();c.strokeStyle='#eac884';c.lineWidth=11;c.stroke();
      c.beginPath();c.moveTo(x,0);c.quadraticCurveTo(x+128,180,x+256,0);c.lineWidth=3;c.stroke();
    }
    c.fillStyle='#422634';c.fillRect(0,911,768,113);c.fillRect(475,706,12,220);
    c.beginPath();c.ellipse(481,905,63,17,0,0,2*PI);c.fill();
    c.beginPath();c.moveTo(416,593);c.lineTo(544,593);c.lineTo(599,732);c.lineTo(360,732);c.closePath();
    c.fillStyle='#ffda87';c.fill();c.strokeStyle='#99603b';c.lineWidth=8;c.stroke();
    const halo=c.createRadialGradient(480,706,30,480,706,240);
    halo.addColorStop(0,'#fff6c1cd');halo.addColorStop(1,'#ffb33800');
    c.fillStyle=halo;c.fillRect(227,431,541,586);
    for(const s of [-1,1]){
      c.save();c.translate(s>0?0:768,0);c.scale(s,1);
      for(let j=0;j<7;j++){
        const u=292-42*j,b=98-14*j;
        c.beginPath();c.moveTo(0,0);c.lineTo(u,0);
        c.bezierCurveTo(u,287,b+81,551,b,682);c.lineTo(u*.61,1024);c.lineTo(0,1024);c.closePath();
        c.fillStyle=j%2?'#9a6260':'#c98c71';c.fill();
        c.strokeStyle=j===0?'#f2c883':'#e7b58c';c.lineWidth=j===0?8:3;c.stroke();
      }
      c.fillStyle='#ddac72';c.fillRect(0,669,104,17);
      c.restore();
    }
    if(snowy)for(let i=0;i<6300;i++){
      const x=768*pick(i,1,0),v=pick(i,2,0);
      c.fillStyle='rgba(235,246,255,'+(.05+v*.36)+')';
      c.fillRect(x,1024-v**3*(21+137*(x/384-1)**4),2,2+4*v);
    }
    const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
    const warm=k.lit.clone(),cool=k.darkGlass.clone();
    warm.name='frontenac-lamplight';warm.map=warm.emissiveMap=map;
    cool.name=snowy?'frontenac-frost':'frontenac-glass';cool.map=map;cool.color.setHex(0x365373);cool.roughness=.31;
    return {warm,cool};
  }
  const {warm,cool}=glazing(),uv=[[0,0],[1,0],[1,1],[0,1]];
  // Break up vertical stacks. Evenly spaced floors otherwise sample
  // nearly the same phase of the sinusoid along the central tower.
  const lit=([x,y,z])=>{
    const n=sin(13.19*x+79.73*y+53.41*z)*45728.372;
    return n-Math.floor(n)<.27+.34*dusk?warm:cool;
  };
  // Local U looks right from the street, V is absolute elevation, and
  // positive depth projects toward the street even on the octagonal bays.
  function bay(batch,x,z,dx=1,dz=0) {
    const q=(u,v,d=0)=>[x+dx*u-dz*d,v,z+dz*u+dx*d],out=[-dz,0,dx];
    function face(m,l,r,y,Y,d,shade=1,uv){
      batch.polygon(m,[q(l,y,d),q(r,y,d),q(r,Y,d),q(l,Y,d)],out,shade,uv);
    }
    function sill(m,l,r,y,Y,d,D,shade=1) {
      face(m,l,r,y,Y,D,shade);
      batch.polygon(m,[q(l,Y,d),q(l,Y,D),q(r,Y,D),q(r,Y,d)],up,shade);
      batch.polygon(m,[q(l,y,d),q(l,y,D),q(r,y,D),q(r,y,d)],down,.72*shade);
      for(const [u,s] of [[l,-1],[r,1]])
        batch.polygon(m,[q(u,y,d),q(u,y,D),q(u,Y,D),q(u,Y,d)],[dx*s,0,dz*s],shade*.93);
    }
    return {batch,q,out,face,sill};
  }
  function sash(b,u,y,w,h,d=0,deep=true) {
    const {q,face,sill}=b;
    const l=u-w/2,r=u+w/2,Y=y+h;
    face(iron,l-.093,r+.093,y-.067,Y+.092,d+.013,.58);
    face(lit(q(u,y)),l,r,y,Y,d+.024,1,uv);
    face(iron,u-.028,u+.028,y,Y,d+.047);
    for(const t of [.39,.72])face(iron,l,r,y+h*t-.031,y+h*t+.031,d+.048);
    if(deep){
      for(const [a,c] of [[l-.17,l-.065],[r+.065,r+.17]])sill(stone,a,c,y-.069,Y+.075,d,d+.111);
      sill(trim,l-.21,r+.21,Y+.07,Y+.215,d,d+.15,.93);
      sill(stone,l-.23,r+.23,y-.19,y-.064,d,d+.21);
      if(snowy)sill(snow,l-.23,r+.23,y-.064,y-.014,d+.11,d+.213);
    }else{
      face(trim,l-.174,r+.174,Y+.095,Y+.214,d+.083,.84);
      face(stone,l-.19,r+.19,y-.157,y-.068,d+.098);
    }
    note('hotel-window');
  }
  // Narrow copper window boxes nest on the ledge or behind the iron rail.
  // Turn the leaves out in fans around each cluster of geraniums or mums.
  const autumn=season==='autumn';
  const blossoms=snowy?null:new T.MeshStandardMaterial({name:'frimas-petals',color:autumn?0xff921c:0xf41c46,
    roughness:.78,vertexColors:true,side:T.DoubleSide});
  function flowers({q,out,batch,sill},u,y,r,depth){
    const count=Math.floor(14*r),angle=pick(...q(u,y))*PI;
    sill(copper,u-r,u+r,y,y+.148,.071,depth);
    sill(brass,u-r-.016,u+r+.016,y+.137,y+.165,.058,depth+.014);
    for(let i=0;i<count;i++){
      const x=u+r*((2*i+1)/count-1),a=angle+i*2.4;
      const h=y+.152,d=depth-.025;
      for(let j=0;j<6;j++){
        const t=a+j*PI/3,s=.125+.077*pick(x,y,j);
        const leaf=(f,v)=>q(x+s*(f*cos(t)+v*sin(t)),h+s*(f*sin(t)-v*cos(t))+.044,d+f*.071);
        batch.polygon(autumn&&j%3===0?k.wine:k.foliage,
          [q(x,h,d),leaf(.48,.28),leaf(1,0),leaf(.48,-.29)],out,1.08+.8*pick(x,j,h));
      }
      const v=h+.125+.065*sin(a),b=depth+.048;
      batch.polygon(k.foliage,[q(x-.012,h,d),q(x+.012,h,d),q(x+.009,v,b),q(x-.009,v,b)],out);
      for(let j=0;j<6;j++){
        const p=(t,s)=>q(x+s*cos(t*PI/3+a),v+s*sin(t*PI/3+a),b+s*.52);
        batch.polygon(i%5===3?(autumn?k.wine:trim):blossoms,
          [p(j,0),p(j-.57,.048),p(j,.094),p(j+.57,.048)],out,1.06+.53*cos(a+j));
      }
    }
    note('jardiniere');
  }
  // The solid lower walls get blind arcades, with reveal stones,
  // dressed mullions and snow resting on the granite ledges.
  function arcade(b,half,floor,count) {
    const {batch,q,out,face,sill}=b;
    const bayWidth=(2*half-.72)/count;
    const y=floor+.69,top=9.55,r=bayWidth*.36,spring=top-r*.74;
    for(let i=0;i<count;i++){
      const u=(i+.5-count/2)*bayWidth;
      const p=(j,w,d)=>q(u+cos(j*PI/15)*(r+w),spring+sin(j*PI/15)*(top-spring+w),d);
      const arch=(w,d)=>Array.from({length:16},(_,j)=>p(j,w,d));
      const fill=(m,w,d,chart)=>batch.polygon(m,[q(u-r-w,y,d),q(u+r+w,y,d),...arch(w,d)],out,1,chart);
      fill(iron,.10,.01);
      const head=arch(0,.022).map(([,v],j)=>[.5+.5*cos(j*PI/15),(v-y)/(top-y)]);
      fill(i%3===1?cool:warm,0,.022,[[0,0],[1,0],...head]);
      for(let j=0;j<15;j++){
        const cap=j===7?.278:.196,d=j===7?.156:.108;
        batch.polygon(stone,[p(j,.098,d),p(j+.975,.098,d),p(j+.975,cap,d),p(j,cap,d)],out,.71+.27*sin(i+j)**2);
        batch.polygon(granite,[p(j,.098,.008),p(j+1,.098,.008),p(j+1,.098,d),p(j,.098,d)],down);
      }
      for(let j=3;j<=12;j+=3)batch.beam(iron,q(u,spring,.067),p(j,0,.067),.041);
      for(const t of [-.5,0,.5])face(iron,u+r*t-.037,u+r*t+.037,y,spring,.066);
      for(const v of [(y+spring)*.5,spring])sill(iron,u-r-.09,u+r+.09,v-.044,v+.044,.034,.083);
      for(const s of [-1,1]){
        const a=u+s*(r+.15);
        sill(stone,a-.058,a+.058,y-.03,spring,.008,.108);
        sill(trim,a-.11,a+.11,spring-.085,spring+.062,.01,.126);
      }
      sill(granite,u-r-.24,u+r+.24,y-.165,y-.031,0,.134);
      if(snowy)sill(snow,u-r-.244,u+r+.244,y-.036,y+.012,.085,.141);
      else if(i%2===0&&!(q(u,y)[2]===8.27&&i===2))flowers(b,u,y-.031,r*.88,.153);
      if(i>0&&i%2){
        const a=u-bayWidth*.5;
        sill(iron,a-.047,a+.047,floor+2.62,floor+2.7,0,.357);
        lamp(q(a,floor+2.4,.342));
      }
    }
  }
  arcade(bay(draw,36,42.27),6,5.5,4);
  arcade(bay(draw,61,42.27),7,5.5,5);
  arcade(bay(draw,29.73,33,0,1),7,6.5,5);
  arcade(bay(draw,46,8.27),8,6,5);
  // Ballroom's tall south wall. The transverse shed roof covers the
  // station opening at x=79–87. Keep the clerestory off both portals.
  for(const x of [69.32,72,74.68,77.36,88.6,91.38]){
    const b=bay(lids,x,38.27);
    sash(b,0,11.08,1.52,1.67);
    b.sill(granite,-1.22,1.22,10.75,10.86,-.04,.17);
    b.sill(brass,-1.22,1.22,10.82,10.85,.17,.189);
  }
  arcade(bay(lids,90.49,38.27),3.46,6,2);
  for(const s of [-1,1]){
    arcade(bay(draw,48+s*5.73,32,0,s),6,6,4);
    arcade(bay(draw,46+s*7.73,12,0,s),4,6,3);
  }
  // A single enamel panel over the cour d'honneur.
  function nameplate(){
    const canvas=document.createElement('canvas');canvas.width=2048;canvas.height=256;
    const c=canvas.getContext('2d');
    c.fillStyle='#153c3c';c.fillRect(0,0,2048,256);
    c.strokeStyle='#c29b55';c.lineWidth=8;c.strokeRect(16,16,2016,224);
    c.lineWidth=3;c.strokeRect(29,29,1990,198);
    c.textAlign='center';c.textBaseline='middle';c.font='bold 140px Georgia,serif';
    c.fillStyle='#ffe7a7';c.fillText('CHÂTEAU  FRIMAS',1024,144,1620);
    for(const x of [154,1894])for(let i=0;i<8;i++){
      c.save();c.translate(x,128);c.rotate(i*PI/4);c.beginPath();
      c.moveTo(-10,13);c.lineTo(0,78);c.lineTo(10,13);c.fill();c.restore();
    }
    const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
    const enamel=new T.MeshStandardMaterial({name:'frontenac-enseigne',map,roughness:.42,
      emissive:0xffdc8f,emissiveMap:map,emissiveIntensity:.15+.82*dusk});
    const b=bay(draw,46,8.73);
    b.sill(granite,-4.83,4.83,9.966,11.23,-.49,.056);
    b.sill(brass,-4.72,4.72,10.012,11.19,.045,.084);
    b.face(enamel,-4.66,4.66,10.05,11.15,.09,1,[[0,0],[1,0],[1,1],[0,1]]);
    if(snowy)b.sill(snow,-4.87,4.87,11.23,11.297,-.31,.07);
  }
  function finial(batch,x,y,z,h) {
    batch.beam(iron,[x,y,z],[x,y+h,z],.061);
    batch.box(brass,[x-.102,y+.41*h,z-.102],[x+.102,y+.41*h+.194,z+.102]);
    for(const s of [-1,1])batch.beam(brass,[x,y+h-.41,z],[x+s*.17,y+h-.17,z],.046);
    batch.beam(brass,[x,y+h-.3,z],[x,y+h+.13,z],.066);
  }
  // Each dormer has cheeks and a little transverse copper ridge extending
  // into the parent hip. U and V spans vary with the roof pitch.
  function dormer(b,u,y,r,h,run,clock=false){
    const {q,out,batch,sill}=b;
    const l=u-r,a=u+r,Y=y+h*.59,H=y+h,d=.064;
    const gable=t=>[q(l,y,t),q(a,y,t),q(a,Y,t),q(u,H,t),q(l,Y,t)];
    const front=gable(d),back=gable(-run);
    batch.polygon(clock?stone:trim,front,out,.92);
    for(let i=1;i<=4;i++){
      const j=(i+1)%5,n=i===1||i===4?front[i].map((v,k)=>v-q(u,front[i][1],d)[k]):up;
      batch.polygon(i===1||i===4?granite:copper,[front[i],back[i],back[j],front[j]],n);
      if(i===2||i===3){
        batch.beam(copper,front[i],front[j],.189,.147);
        if(snowy)batch.beam(snow,...[front[i],front[j]].map(([x,v,z])=>[x,v+.073,z]),.193,.049);
      }
    }
    sill(stone,l-.085,a+.085,y-.07,y+.108,-.47,.165);
    if(clock){
      const rad=r*.48,v=y+h*.441;
      for(let j=0;j<32;j++){
        const xy=i=>[cos(i*PI/16),sin(i*PI/16)],p=i=>q(u+rad*xy(i)[0],v+rad*xy(i)[1],.109);
        const uv=i=>xy(i).map(t=>.5+t*.5);
        batch.polygon(k.dial,[q(u,v,.109),p(j),p(j+1)],out,1,[[.5,.5],uv(j),uv(j+1)]);
        batch.beam(brass,p(j),p(j+1),.083);
      }
      for(const [t,f] of [[.46,.88],[2.4,.56]])
        batch.beam(brass,q(u,v,.178),q(u+rad*cos(t)*f,v+rad*sin(t)*f,.178),.071);
    }else{
      sash(b,u,y+.19,r*1.21,h*.55-.16,d,false);
      batch.polygon(granite,[q(u-r*.44,Y+.15,.088),q(u+r*.44,Y+.15,.088),q(u,H-.16,.088)],out);
    }
    note('copper-dormer');
  }
  function roof(b,r,run,h,y,face,feature) {
    const {q,batch}=b;
    const tip=r-run;
    const surface=[q(-r,y),q(r,y),q(tip,y+h,-run)];
    if(tip>.01)surface.push(q(-tip,y+h,-run));
    layout.rainFaces.push(surface);
    batch.polygon(copper,surface,up);
    // Raised, parallel standing seams follow the slope until they meet a hip.
    const ribs=Math.ceil(2*r/.71);
    for(let j=1;j<ribs;j++){
      const u=r*(2*j/ribs-1),v=Math.min(run,r-Math.abs(u));
      batch.beam(copper,q(u,y),q(u,y+h*v/run,-v),.061,.091);
    }
    batch.beam(copper,surface[0],surface.at(-1),.139,.12);
    if(tip>.01&&b.out[0]+b.out[2]>0){
      batch.beam(copper,surface[3],surface[2],.23,.14);
      if(snowy)batch.beam(snow,q(-tip,y+h+.091,-run),q(tip,y+h+.091,-run),.243,.067);
    }
    // Ragged snow sits above the sheets and stays inside the hip's outline.
    const n=Math.ceil(2*r/.31);
    function drift(i) {
      const u=r*(2*i/n-1),[x,,z]=q(u,y);
      const v=Math.min(r-Math.abs(u),.21+.26*sin(2.8*x+1.7*z)**2+.19*pick(x,y,z));
      return q(u,y+h*v/run+.066,-v);
    }
    if(snowy)for(let j=0;j<n;j++){
      const a=q(r*(2*j/n-1),y+.059),c=q(r*(2*(j+1)/n-1),y+.059);
      const points=[a,c];
      if(j<n-1)points.push(drift(j+1));
      if(j>0)points.push(drift(j));
      batch.polygon(snow,points,up);
    }
    if(!face)return;
    const clock=feature==='clock';
    const count=Math.max(1,Math.floor((r*2-2.8)/3.36))|1;
    for(let j=0;j<count;j++){
      const u=(j-(count-1)/2)*(r*2-2.3)/count;
      if(clock&&Math.abs(u)<4.2)continue;
      if(feature==='cross'&&q(u,y)[0]>27&&q(u,y)[0]<69)continue;
      const height=2.04+.21*(j%2);
      dormer(b,u,y-.09,.69,height,run*height/h+.31);
    }
    if(clock)dormer(b,0,y-1.01,2.55,5.06,run*4.4/h,true);
    if(!clock&&run>5&&feature!=='cross'){
      const v=run*.415,span=r-v-.8,n=Math.round(span/2.17);
      const [x,,z]=q(0,y,-v),upper=bay(batch,x,z,b.out[2],-b.out[0]);
      for(let i=0;i<n;i++)dormer(upper,(i-(n-1)*.5)*4,y+.415*h-.09,.453,1.3,run*1.3/h+.17);
    }
  }
  // Leave a masonry pier where a turret meets each face. A pane that
  // extends even slightly into the corbel would project through its brick.
  const towers=[
    [draw,24.83,7.61,10.03,1.59,11.64,6.88],[draw,37.11,15.14,10.03,1.86,10.8,7.41],
    [draw,54.94,15.32,10.03,1.84,12.22,7.66],[draw,30.68,26.58,10.03,1.51,9.12,5.58],
    [draw,40.97,41.2,10.03,2.11,9.49,7.14],
    [lids,54.89,41.08,10.03,1.76,8.29,6.23],[lids,93.1,37.06,13.53,2.16,6.72,7.54],
    [lids,93.02,14.91,13.53,1.99,7.38,7.86]
  ];
  for(const x of [36.92,55.08])for(const z of [-8.76,7.67])
    towers.push([draw,x,z,29.17,1.16,7.4,4.88,true]);
  function blocked(b,u,y,r) {
    const [x,,z]=b.q(u,y);
    return towers.some(([,X,Z,Y,R,h])=>{
      if(y>Y+h||y+2<Y)return false;
      const d=(X-x)*b.out[0]+(Z-z)*b.out[2],t=(X-x)*b.out[2]-(Z-z)*b.out[0];
      return Math.hypot(Math.max(0,Math.abs(t)-r),Math.max(0,-d,d-.21))<R;
    });
  }
  function wing(batch,x0,z0,x1,z1,base,eave,h,stories,sides,landmark='') {
    const x=(x0+x1)/2,z=(z0+z1)/2,w=(x1-x0)/2,d=(z1-z0)/2;
    const storey=(eave-base-.81)/stories,high=landmark==='tower';
    batch.box(brick,[x0,base,z0],[x1,eave,z1]);
    const faces=[
      ['S',x,z1,1,0,w],['E',x1,z,0,-1,d],['N',x,z0,-1,0,w],['W',x0,z,0,1,d]
    ];
    for(const [side,cx,cz,dx,dz,r] of faces){
      const b=bay(batch,cx,cz,dx,dz),{q,sill,face}=b;
      const visible=sides.includes(side);
      const clock=landmark==='clock'&&side==='W';
      const [X,,Z]=q(0,eave,.396);
      roof(bay(batch,X,Z,dx,dz),r+.396,Math.min(w,d)+.396,h,eave,visible,clock?'clock':landmark==='cross'&&side==='S'?'cross':'');
      sill(copper,-r-.398,r+.398,eave-.18,eave,-.02,.397);
      if(!visible)continue;
      sill(stone,-r-.27,r+.27,base,base+.26,-.013,.275);
      sill(trim,-r-.21,r+.21,base+.26,base+.395,-.009,.224);
      if(snowy)sill(snow,-r-.191,r+.191,base+.395,base+.45,0,.204);
      sill(stone,-r-.107,r+.107,eave-.832,eave-.34,0,.11);
      sill(trim,-r-.21,r+.21,eave-.339,eave-.18,0,.216);
      const teeth=Math.round(2*r/.435);
      for(let j=1;j<teeth;j++){
        const u=(2*j/teeth-1)*r;
        sill(stone,u-.107,u+.107,eave-.678,eave-.353,.107,.193,.94);
      }
      const bays=Math.max(1,Math.round((2*r-1.2)/(high?2.35:2.69))),span=(2*r-1.08)/bays;
      // Pair the corner drainpipes with the pilasters. Set them into the
      // cornice, outside the glass, with short shoes above the stone belt.
      if(!high)for(const s of [-1,1]){
        const u=s*(r-.27);
        const [a,,c]=q(u,base,.247);
        if(blocked(b,u,base+1,.12)||(a>67.9&&a<94&&c>14&&c<38))continue;
        batch.beam(copper,q(u,base+.43,.186),q(u,eave-.4,.186),.116);
        batch.beam(copper,q(u,base+.45,.186),q(u,base+.32,.354),.117);
        for(let v=base+.76;v<eave-.9;v+=2.25)sill(bronze,u-.095,u+.095,v,v+.074,0,.259);
      }
      for(let i=0;i<bays;i++){
        const u=span*(i-(bays-1)/2);
        if(high&&i&&i%2){
          const l=u-span/2;
          sill(stone,l-.104,l+.104,base+.32,eave-.76,0,.147,.84);
          sill(trim,l-.18,l+.18,eave-1.01,eave-.78,0,.191);
        }
        for(let j=0;j<stories;j++){
          const floor=base+.36+storey*j;
          const paired=!high&&span>2.36&&(i===0||i===bays-1||i===Math.floor(bays/2));
          const height=storey*.594;
          if(high&&j===0&&side==='S'&&Math.abs(u)<5.4){
            sash(b,u,11.55,1.08,1.26);
            continue;
          }
          if(paired){
            for(const s of [-1,1]){
              const a=u+s*.458;
              if(!blocked(b,a,floor,.55))sash(b,a,floor+.59,.646,height,0,true);
            }
          }else if(!blocked(b,u,floor,.77)){
            sash(b,u,floor+.59,Math.min(1.107,span*.62),height,0,j<3||!high);
            if(j===0&&!high&&i%2===1){
              const y=floor+.43;
              sill(granite,u-.82,u+.82,y-.093,y+.017,0,.51);
              for(const s of [-1,1]){
                batch.beam(iron,q(u+s*.768,y+.67,.05),q(u+s*.768,y+.67,.47),.056);
                batch.beam(iron,q(u+s*.60,y-.29,.015),q(u+s*.60,y-.081,.426),.097);
              }
              for(let t=-5;t<=5;t++)batch.beam(iron,q(u+t*.153,y,.47),q(u+t*.153,y+.678,.47),t%5?.034:.067);
              for(const v of [.12,.63])batch.beam(iron,q(u-.794,y+v,.47),q(u+.794,y+v,.47),.065);
              batch.beam(brass,q(u-.8,y+.686,.47),q(u+.8,y+.686,.47),.046);
              const [a,,c]=q(u,y,.47);
              if(!snowy&&!(a>67.9&&a<94&&c>14&&c<38))flowers(b,u,y+.017,.687,.366);
              note('balconette');
            }
          }
        }
      }
      for(let j=1;j<stories;j++)if(!high||j===2||j===stories-1){
        const y=base+.32+storey*j;
        face(stone,-r,r,y-.103,y+.133,.017);
        sill(stone,-r-.113,r+.113,y-.042,y+.036,.018,.114);
      }
      const quoins=Math.round((eave-base-1.24)/.47);
      for(const sign of [-1,1])for(let j=0;j<quoins;j++){
        const t=sign*(r-(j%2?.135:.248)),y=base+.41+j*(eave-base-1.24)/quoins;
        sill(stone,Math.min(t,sign*(r+.041)),Math.max(t,sign*(r+.041)),y,y+(eave-base-1.24)/quoins-.018,0,.056,.94);
      }
    }
    // Chimneys penetrate the slopes; the shafts are rooted below the eave.
    const axis=w>d?1:0,offset=Math.max(w,d)-Math.min(w,d)*.74;
    for(const s of [-1,1]){
      const a=x+(axis?s*offset:.94*s),c=z+(axis?.94*s:s*offset);
      const top=eave+h+.63+(s<0?.49:0);
      for(const [m,y,Y,r] of [[brick,eave,top,.434],[stone,top-.435,top-.33,.494],
        [trim,top-.12,top+.113,.518],[snowy?snow:granite,top+.113,top+.181,.521]]){
        batch.box(m,[a-r,y,c-r*.78],[a+r,Y,c+r*.78]);
      }
      for(const t of [-.203,.203])batch.box(granite,[a+t-.12,top+.17,c-.12],[a+t+.12,top+.392,c+.12]);
    }
    note('chateau-wing');
  }
  // A ring of tapered corbels brings the turrets out from the buttresses.
  // Give each facet its own window plane and continue the brick courses
  // around the circumference, including the angle facing the cour d'honneur.
  function turret(batch,x,z,y,r,h,spire,small=false) {
    const sides=small?8:12,step=PI*2/sides,angle=i=>(i-.5)*step;
    const p=(i,v,R)=>[x+R*sin(angle(i)),v,z+R*cos(angle(i))];
    function ring(m,v,V,a,c,shade=1) {
      for(let i=0;i<sides;i++){
        const t=i*step,n=[sin(t),0,cos(t)],u=i*step*r,U=(i+1)*step*r;
        const panel=[p(i,v,a),p(i+1,v,a),p(i+1,V,c),p(i,V,c)];
        batch.polygon(m,panel,a===c?n:[n[0],a-c,n[2]],shade,[[u,v],[U,v],[U,V],[u,V]]);
        if(a>c&&a-c>.23)layout.rainFaces.push(panel);
      }
    }
    const top=y+h;
    ring(granite,y,y+.64,.22*r,.68*r,.74);
    ring(stone,y+.64,y+.78,.68*r,.82*r,.86);
    ring(copper,y+.78,y+.88,.82*r,.87*r);
    ring(trim,y+.88,y+1.19,.87*r,1.066*r);
    ring(stone,y+1.19,y+1.43,1.066*r,r);
    ring(brick,y+1.43,top-.64,r,r);
    ring(stone,top-.64,top-.31,r,1.028*r);
    ring(trim,top-.31,top,1.028*r,1.143*r);
    ring(brass,top-.39,top-.32,1.045*r,1.045*r);
    for(let i=0;i<sides;i++){
      const t=i*step,R=r*cos(step*.5),b=bay(batch,x+sin(t)*R,z+cos(t)*R,cos(t),-sin(t));
      if(!small&&i%2===0){
        const count=Math.max(1,Math.floor((h-2.07)/2.85)),w=r*.247;
        for(let j=0;j<count;j++)sash(b,0,y+1.72+(h-2.05)*j/count,w,1.26,0,false);
      }
      batch.beam(copper,p(i,top,1.205*r),p(i,top+spire*.16,.91*r),.061);
      batch.beam(copper,p(i,top+spire*.16,.91*r),p(i,top+spire,.038),.056);
    }
    ring(copper,top-.08,top,1.14*r,1.212*r);
    ring(copper,top,top+spire*.16,1.212*r,.91*r);
    ring(copper,top+spire*.16,top+spire,.91*r,.038);
    if(snowy)ring(snow,top+.035,top+spire*.077,1.218*r,1.092*r);
    ring(brass,top+spire-.18,top+spire+.034,.14,.068);
    finial(batch,x,top+spire,z,small?1.19:1.94);
    note('copper-turret');
  }
  // The central keep rises behind the lower three-storey cross wing.
  wing(draw,24,-6,74,8.13,10,20.94,7.25,3,'SEW','cross');
  wing(draw,36.37,-9.8,55.63,8.42,10,35.48,9.26,7,'SEW','tower');
  wing(draw,27.82,7.96,38.18,16.16,10,17.79,6.29,2,'SEW');
  wing(draw,53.82,7.98,68.09,26.16,10,21.37,8.27,3,'SEW');
  wing(draw,29.78,25.78,42.22,42.22,10,18.11,8.39,2,'SEWN','clock');
  wing(lids,53.78,25.84,68.18,42.22,10,17.73,7.66,2,'SW');
  wing(lids,67.87,13.79,94.22,38.16,13.5,18.06,9.71,1,'SEW');
  for(const args of towers)turret(...args);
  nameplate();
}

export { frontenacChateau };
