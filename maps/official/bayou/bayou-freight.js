import { bayouRandom } from './bayou-materials.js';

// Fired enamel and a tide board for the bonded yard. Each chart has its own
// margin so the cream type survives mip filtering against the dark ground.
function bayouFreightLabels(T) {
  const canvas=document.createElement('canvas'),rng=bayouRandom(92578);
  canvas.width=canvas.height=1024;
  const c=canvas.getContext('2d');
  const plates=[
    ['#235458','PARISH WHARF','DISPATCH','WEIGH   ·   TALLY   ·   CLEAR'],
    ['#863d2e','CUSTOMS','LOCKUP  04','BONDED CARGO'],
    ['#20515a','WEST GATE','RECEIVING','CYPRESS  LANDING'],
    ['#84382e','PARISH WATERWORKS','SLUICE  4','KEEP CLEAR'],
    ['#1c5257','CYPRESS','No. 04','WATER  DISTRICT'],
    ['#86412e','PARISH WHARF','EXPORT','GATE  02'],
    ['#244642','FREIGHT  &  TRANSFER','WHARF  4','CYPRESS  PARISH'],
    ['#284a45','DAILY   TIDES','','']
  ];
  plates.forEach(([base,head,title,sub],i)=>{
    c.save();c.translate((i%2)*512,(i>>1)*256);
    c.fillStyle=base;c.fillRect(0,0,512,256);
    c.strokeStyle='#e3ce97';c.lineWidth=4;c.strokeRect(12,12,488,232);
    c.fillStyle='#f7e3b9';c.textAlign='center';c.font='bold 26px Georgia,serif';
    c.fillText(head,256,55,236);
    if(title){
      for(const x of [36,386])c.fillRect(x,45,90,3);
      c.font='bold 89px Georgia,serif';c.fillText(title,256,157,451);
      c.font='bold 24px sans-serif';c.fillText(sub,256,209,430);
    }else{
      c.lineWidth=2;c.font='20px monospace';
      for(let k=0;k<4;k++){
        const y=90+35*k;c.fillRect(32,y+9,244,1);
        c.fillText(['MON   04:18   18:39','TUE   05:20   19:41','WED   06:34   20:32','THU   07:04   21:06'][k],151,y);
        c.save();c.translate(306+rng()*93,37+rng()*87);c.rotate(.2*rng()-.1);
        c.fillStyle=k%2?'#e2c59b':'#c9c5a9';c.fillRect(0,0,79,102);
        c.fillStyle='#78513a';c.fillRect(11,12,54,7);
        for(let j=0;j<8;j++)c.fillRect(11,32+7*j,21+rng()*38,2);
        c.restore();
      }
    }
    for(let n=0;n<500;n++){
      c.fillStyle=n%3?'rgba(31,24,22,.3)':'rgba(250,219,161,.27)';
      c.fillRect(rng()*500,rng()*253,1+9*rng(),.4+rng()*2);
    }
    for(const x of [25,487])for(const y of [25,231]){
      c.fillStyle='#442e21';c.beginPath();c.arc(x,y,6,0,2*Math.PI);c.fill();
      c.fillStyle='#cbad7b';c.fillRect(x-3,y-3,5,3);
    }
    c.restore();
  });
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  return new T.MeshStandardMaterial({name:'bayou-enamel-lettering',map,roughness:.59,metalness:.13});
}

function dressBayouFreight(G,layout,kit,main,roof,note) {
  const {beam,face,box,lathe}=main,{teal,ivory,red,brass,ink,steel,rust,zinc,glow}=kit;
  const enamel=bayouFreightLabels(G.THREE);
  // All offsets are measured outwards from the wall, with positive u to
  // the viewer's right. Glass is opaque and backed against solid wall runs.
  function frontage(x,z,nx=0,nz=1) {
    const p=(u,y,d=0)=>[x+nz*u+nx*d,y,z-nx*u+nz*d];
    function panel(mat,l,b,r,t,back,front){
      const [a,,c]=p(l,b,back),[A,,C]=p(r,t,front);
      box(mat,Math.min(a,A),b,Math.min(c,C),Math.max(a,A),t,Math.max(c,C));
    }
    function label(index,u,y,w,h,d) {
      const a=u-w/2,b=u+w/2,lo=y-h/2,hi=y+h/2;
      const s=(index%2)*.5+.003,t=1-((index>>1)+1)*.25+.003;
      panel(steel,a-.02,lo-.02,b+.02,hi+.02,d-.047,d);
      face(enamel,[p(a,lo,d+.003),p(b,lo,d+.003),p(b,hi,d+.003),p(a,hi,d+.003)],
        [nx,0,nz],1,[[s,t],[s+.494,t],[s+.494,t+.244],[s,t+.244]]);
    }
    return {p,panel,label};
  }
  function lamp(x,y,z) {
    lathe(teal,x,y,z,[[0,.157],[.035,.16],[.096,.081],[.126,.065]],12);
    lathe(glow,x,y,z,[[-.162,.048],[-.13,.079],[0,.079]],10);
    for(const dx of [-.076,.076])beam(brass,[x+dx,y,z],[x+dx*.68,y-.165,z],.009);
    beam(ink,[x-.066,y-.166,z],[x+.066,y-.166,z],.012);
  }
  function gate(wall,half,paint,plate) {
    const {panel,p,label}=wall;
    // The posts sit inside the existing ends of each wall. The truss
    // underneath the rain hood spans the original doorway above headroom.
    for(const side of [-1,1]){
      const u=side*(half+.147);
      panel(paint,u-.132,.5,u+.132,4.33,-.177,.177);
      for(const [y,h] of [[.53,.41],[3.07,.24],[4.09,.20]]){
        panel(steel,u-.145,y,u+.145,y+h,-.194,.194);
        for(const dx of [-.079,.079])beam(brass,p(u+dx,y+.12,.19),p(u+dx,y+.12,.22),.026,.026,6);
      }
      for(let i=0;i<3;i++)panel(ivory,u-.134,1.08+i*.23,u+.134,1.18+i*.23,.174,.19);
      beam(paint,p(u,3.16),p(u-side*.98,4.14),.069);
      beam(steel,p(u,3.55,.16),p(u,4.32,.52),.046);
      beam(ink,p(u,4.28,.43),p(u,4.12,.43),.024);
      lamp(...p(u,4.01,.43));
    }
    panel(paint,-half-.29,3.1,half+.29,3.3,-.12,.13);
    panel(paint,-half-.32,4.06,half+.32,4.32,-.14,.15);
    panel(ivory,-half-.32,4.1,half+.32,4.16,.14,.16);
    panel(zinc,-half-.56,4.32,half+.56,4.4,-.4,.63);
    panel(rust,-half-.57,4.29,half+.57,4.41,.61,.665);
    for(let j=0,n=Math.ceil(half*2/.96);j<n;j++){
      const u=half*(2*j/n-1),v=u+2*half/n;
      beam(steel,p(u,3.3),p((u+v)*.5,4.08),.038);
      beam(steel,p((u+v)*.5,4.08),p(v,3.3),.038);
    }
    // The south facade carries the main sign from buildBayouArt.
    const bracket=plate===null?1.55:1.04;
    for(const u of [-bracket,bracket])panel(steel,u-.07,3.17,u+.07,4.24,.108,plate===null?.23:.182);
    if(plate!==null)label(plate,0,3.66,2.38,.94,.22);
    note('bonded-yard-gate');
  }
  gate(frontage(79.35,32.3),3.05,red,null);
  gate(frontage(72.19,26.6,-1,0),2.5,teal,2);
  gate(frontage(83.8,13.59,0,-1),1.5,red,5);
  for(const b of layout.boxes){
    if(b.kind!=='wall'||!b.id.startsWith('compound-perimeter-'))continue;
    const [x,,z]=b.min,[X,y,Z]=b.max,long=X-x>Z-z;
    box(teal,x-.075,y-.04,z-.075,X+.075,y+.079,Z+.075);
    box(steel,x-.063,.868,z-.063,X+.063,.97,Z+.063);
    for(const side of [-1,1]){
      const [lo,hi]=long?[x,X]:[z,Z];
      const pt=(s,h)=>long?[s,h,side>0?Z+.079:z-.079]:[side>0?X+.079:x-.079,h,s];
      beam(teal,pt(lo,2.58),pt(hi,2.58),.045,.082);
      beam(ivory,pt(lo,2.433),pt(hi,2.433),.04,.024);
      for(let i=0,n=Math.ceil((hi-lo)/3.85);i<n;i++){
        const a=lo+(hi-lo)*i/n,c=a+(hi-lo)/n;
        beam(steel,pt(a+.03,i%2?2.5:.93),pt(c-.03,i%2?.93:2.5),.031,.039);
      }
    }
  }

  function transom({panel},w,y,h) {
    panel(ink,-w/2-.08,y-.075,w/2+.08,y+h+.075,.034,.094);
    panel(kit.glass,-w/2,y,w/2,y+h,.086,.099);
    for(const yy of [y-.01,y+h])panel(ivory,-w/2-.02,yy-.022,w/2+.02,yy+.022,.09,.145);
    for(let i=0,n=Math.ceil(w/.46);i<=n;i++){
      const u=w*(i/n-.5);panel(ivory,u-.016,y,u+.016,y+h,.095,.134);
    }
    panel(teal,-w/2-.123,y-.107,w/2+.123,y-.043,.045,.174);
    panel(teal,-w/2-.123,y+h+.042,w/2+.123,y+h+.129,.038,.163);
    note('glazed-freight-transom');
  }
  transom(frontage(80.085,15.83,1,0),2.63,1.92,.86);
  transom(frontage(87.915,15.68,-1,0),2.4,1.86,.84);
  transom(frontage(92.54,22.085),2.05,1.81,.81);
  transom(frontage(76.5,14.085),4.2,2.11,.82);
  transom(frontage(93.915,18.52,-1,0),4.86,2.05,.8);
  const office=frontage(77.25,21),lockup=frontage(89.5,22);
  for(const [wall,w,color,left,right] of [[office,1.25,teal,-4.57,3.07],[lockup,1.5,red,-1.88,4.88]]){
    const {panel,p}=wall;
    for(const side of [-1,1]){
      const u=(w+.076)*side;
      panel(color,u-.073,.51,u+.073,3.26,-.075,.164);
      panel(steel,u-.075,.5,u+.075,.92,-.08,.181);
      beam(ink,p(u,2.79,.147),p(u,3.115,.912),.032);
      beam(steel,p(u,3.29),p(u,3.105,.94),.048);
    }
    beam(color,p(left,3.306),p(right,3.306),.14,.11);
    beam(color,p(left,3.07,.94),p(right,3.07,.94),.072,.106);
    beam(ivory,p(left,3.09,1.02),p(right,3.09,1.02),.012,.021);
    for(let i=0,n=Math.ceil((right-left)/.79);i<=n;i++){
      const u=left+(right-left)*i/n;
      if(i<n)beam(color,p(u+.5*(right-left)/n,3.3),p(u+.5*(right-left)/n,3.096,.969),.5*(right-left)/n,.028);
      beam(steel,p(u,3.33),p(u,3.13,.982),.02);
    }
    for(const u of [left+.39,right-.39]){
      beam(ink,p(u,3.18,.72),p(u,2.997,.72),.021);
      lamp(...p(u,2.9,.72));
    }
  }
  office.label(0,0,3.38,2.34,.79,1.07);
  lockup.label(1,1.45,3.52,2.4,.86,1.07);
  frontage(73.085,15.71,1,0).label(7,0,2.08,1.87,1.05,.113);
  frontage(91.3,14.085).label(6,0,1.94,3.41,1.43,.137);
  frontage(86.47,32.20,0,-1).label(5,0,1.89,2.45,1.01,.168);
  // Wall-mounted disconnects and conduits on the office and in the lockup.
  for(const wall of [frontage(79.26,21.085),frontage(73.085,17.5,1,0),frontage(92.57,21.915,0,-1)]){
    const {panel,p}=wall;
    panel(steel,-.33,1.44,.33,2.32,.04,.16);
    panel(teal,-.29,1.48,.29,2.26,.146,.181);
    panel(ink,-.25,1.83,.25,2.21,.177,.192);
    for(const dx of [-.123,.123]){
      beam(zinc,p(dx,.87,.094),p(dx,3,.094),.025,.025,7);
      for(const y of [.887,3])beam(zinc,p(dx,y,0),p(dx,y,.103),.025,.025,7);
      beam(brass,p(dx,2.035,.19),p(dx,2.035,.213),.096,.096,16);
      beam(zinc,p(dx,2.035,.21),p(dx,2.035,.216),.082,.082,16);
      const dial=(angle,r)=>p(dx+r*Math.sin(angle),2.035+r*Math.cos(angle),.218);
      for(let j=-3;j<=3;j++)beam(ink,dial(j*.56,.06),dial(j*.56,.08),.003);
      beam(ink,p(dx,2.035,.222),p(dx*1.33,2.077,.222),.006);
      beam(red,p(dx,2.035,.218),p(dx,2.035,.23),.012,.012,7);
    }
    for(let i=0;i<4;i++)panel(steel,-.18,1.54+.056*i,.18,1.569+.056*i,.176,.196);
  }
  bayouWaterTower(kit,main,roof,enamel,note);
  bayouSluice(layout.culvert,kit,main,frontage,lamp,note);
}

// The water district standpipe is out in the slough north of the yard. Its
// battered trestles and draw pipe extend below the -1.85 m water surface.
function bayouWaterTower(kit,main,roof,enamel,note) {
  const {lathe,beam,face}=main,{teal,ivory,red,steel,rust,ink}=kit;
  const x=85.2,z=5.65;
  const radial=(j,y,r,n=8)=>[x+r*Math.cos(j*2*Math.PI/n),y,z+r*Math.sin(j*2*Math.PI/n)];
  const ring=(h,r,m,t,n)=>{for(let i=0;i<n;i++)beam(m,radial(i,h,r,n),radial(i+1,h,r,n),t);};
  lathe(teal,x,6.18,z,[[0,.61],[.87,2.23],[4.44,2.23],[4.54,2.35]],32);
  roof.lathe(kit.patina,x,10.69,z,[[0,2.48],[.69,.24],[.97,.24]],32);
  lathe(red,x,11.65,z,[[0,.32],[.08,.28],[.15,.05]],12);
  lathe(rust,x,-2.4,z,[[0,.32],[8.63,.32]],12);
  for(const [y,material] of [[7.09,rust],[7.37,ivory],[10.29,ivory],[10.58,rust]])
    lathe(material,x,y,z,[[0,2.254],[.099,2.254]],32);
  // Apply the tank seal in narrow facets at the cylinder's exact pitch.
  for(let j=0;j<6;j++){
    const p=(i,h)=>radial(11-i,h,2.245,32),u=.004+j*.082;
    face(enamel,[p(j,8.08),p(j+1,8.08),p(j+1,9.73),p(j,9.73)],[0,0,1],1,
      [[u,.253],[u+.082,.253],[u+.082,.497],[u,.497]]);
  }
  ring(6.52,2.61,steel,.116,16);ring(7.38,2.63,ivory,.033,16);
  for(let i=0;i<16;i++){
    beam(steel,radial(i,6.52,2.61,16),radial(i,7.39,2.63,16),.03);
    beam(rust,radial(i,6.52,2.61,16),radial(i,6.52,.33,16),.067);
    beam(rust,radial(i,10.71,2.48,16),radial(i,11.4,.24,16),.024);
  }
  const leg=(j,y)=>radial(j,y,2.03+(6.52-y)*.114);
  for(let j=0;j<8;j++){
    beam(steel,leg(j,-2.4),leg(j,6.52),.103);
    for(const y of [-1.25,2.57]){
      beam(red,leg(j,y),leg(j+1,y),.081);
      beam(steel,leg(j,y),leg(j+1,y+3.84),.043);
      beam(steel,leg(j+1,y),leg(j,y+3.84),.043);
    }
  }
  for(const dx of [-.23,.23])beam(rust,[x+dx,6.49,z-2.59],[x+dx,11.2,z-2.59],.028);
  for(let j=0;j<16;j++)beam(steel,[x-.23,6.74+j*.28,z-2.59],[x+.23,6.74+j*.28,z-2.59],.02);
  // Lagged crossarms bolt to the solid north corners of the two sheds.
  const poles=[[73.13,6.32,14.04],[87.99,6.05,14.1],[94.74,5.18,29.76]];
  for(const [a,h,b] of poles){
    beam(kit.timber,[a,.5,b],[a,h,b],.082);
    beam(steel,[a-.49,h-.2,b-.49],[a+.49,h-.2,b+.49],.053);
    for(const k of [-.39,.39])lathe(ivory,a+k,h-.15,b+k,[[0,.051],[.16,.051]],8);
  }
  for(let i=1;i<poles.length;i++)for(const k of [-.39,.39]){
    const [a,h,b]=poles[i-1],[A,H,B]=poles[i];
    const wire=t=>[a+k+(A-a)*t,h+(H-h)*t-3.2*t*(1-t),b+k+(B-b)*t];
    for(let j=0;j<12;j++)beam(ink,wire(j/12),wire((j+1)/12),.014);
  }
  note('parish-water-tower');
}

function bayouSluice(pipe,kit,main,frontage,lamp,note) {
  const {x,z0,z1,floor}=pipe,{box,beam}=main;
  const {rust,brass,red,teal,ivory,ink,steel,zinc,tin}=kit;
  const shoulder=floor+2.45;
  const spacing=(z1-z0)/4;
  for(const side of [-1,1]){
    const end=side>0?z1:z0;
    const wall=frontage(x,end,0,side);
    for(const sign of [-1,1]){
      const u=sign*2.372;
      wall.panel(red,u-.105,floor,u+.105,shoulder+.12,-.092,.108);
      for(let j=0;j<6;j++){
        const y=floor+.3+j*.35;
        wall.panel(ivory,u-.105,y,u+.105,y+.12,.106,.119);
      }
      wall.panel(teal,u-.166,shoulder-.06,u+.166,shoulder+.39,-.132,.138);
    }
    // A rolled lip finishes both ends of the thin curved sheet. The rivet
    // heads and enamel plaque sit in front of the original structural hoops.
    const lip=(k,h)=>wall.p((1.78+h)*Math.cos(k*Math.PI/16),shoulder+h*Math.sin(k*Math.PI/16),.104);
    for(let k=0;k<16;k++){
      main.face(red,[lip(k,.56),lip(k+1,.56),lip(k+1,.796),lip(k,.796)],[0,0,side]);
      beam(teal,lip(k,.796),lip(k+1,.796),.039);
      const [a,y,b]=lip(k+.5,.68);beam(brass,[a,y,b-.018*side],[a,y,b+.031*side],.026,.026,6);
    }
    wall.label(3,0,shoulder+.69,1.44,.5,.145);
  }
  // Brass compression rings and clamps follow the existing 16-facet bore.
  for(let j=0;j<=4;j++){
    const z=z0+j*spacing;
    const curve=i=>[x+2.435*Math.cos(i*Math.PI/16),shoulder+.59*Math.sin(i*Math.PI/16),z];
    for(let i=0;i<16;i++)beam(red,curve(i),curve(i+1),.059,.089);
    for(const side of [-1,1]){
      const a=x+side*2.216;
      box(red,a-.043,floor+.36,z-.089,a+.043,shoulder+.12,z+.089);
      for(const y of [floor+.49,shoulder-.36]){
        box(steel,a-.061,y-.111,z-.12,a+.061,y+.111,z+.12);
        beam(brass,[a,y,z],[a-side*.083,y,z],.044,.044,6);
      }
    }
    if(j===4)break;
    const c=z+spacing*.5;
    beam(ink,[x,1.55,c],[x,1.39,c],.034);
    lamp(x,1.33,c);
    note('culvert-service-lamp');
  }
  for(const [offset,y,r,m] of [[-1.45,1.24,.09,rust],[-1.21,1.286,.051,brass],[1.45,1.24,.065,teal]]){
    const a=x+offset;
    beam(m,[a,y,z0],[a,y,z1],r,r,9);
    for(let i=0;i<8;i++){
      const z=z0+(i+.5)*spacing*.5;
      beam(zinc,[a,y,z-.046],[a,y,z+.046],r+.013,r+.013,8);
      beam(ink,[a,y,z],[a,1.437,z],.019);
    }
  }
  // Fixed, bounded diffuse bounce along the vault. The floor receives its
  // own light map. Distance to the nearest of four lamps costs one sample.
  const prior=tin.onBeforeCompile.bind(tin),key=tin.customProgramCacheKey();
  tin.customProgramCacheKey=()=>key+'-bayou-sluice';
  tin.onBeforeCompile=(s,renderer)=>{
    prior(s,renderer);
    s.uniforms.sluiceLamps={value:[x,1.25,z0+spacing*.5,spacing]};
    s.vertexShader='varying vec3 byDrain;\n'+s.vertexShader.replace('#include <project_vertex>',
      '#include <project_vertex>\nbyDrain=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader='uniform vec4 sluiceLamps;varying vec3 byDrain;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 byOffset=byDrain-sluiceLamps.xyz;
      byOffset.z-=clamp(floor(byOffset.z/sluiceLamps.w+.5),0.,3.)*sluiceLamps.w;
      float byRadiance=max(0.,1.-dot(byOffset,byOffset)/13.);
      outgoingLight+=diffuseColor.rgb*vec3(1.23,.57,.19)*byRadiance*byRadiance;
      #include <opaque_fragment>`);
  };
}

export { dressBayouFreight };
