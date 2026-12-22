import { quebecFixtures } from '../../shared/basilique-art.js';

function frontenacDetails(layout,kit){
  const {T,k,draw,lids,frame,cub,lathe,copper,lamp,lampSites,note}=kit;
  const {beam,polygon}=draw,{PI,sin,cos}=Math,up=[0,1,0],down=[0,-1,0];
  const {iron,brass,marble,stoneGreen,lantern,darkStone,snow,wood,cedar}=k;
  const snowy=(window.CZFrontenacClimate.season??'winter')==='winter';
  const {chandelier}=quebecFixtures(kit);
  const quad=[[0,0],[1,0],[1,1],[0,1]];
  // Iron bandstands. Each bay has a pitched underside, pierced spandrels,
  // curved corbels and a swept copper valance below the snow line.
  for(const [x,y,z,r] of layout.kiosks){
    const p=(i,h,R=r)=>[x+R*sin((i+.5)*PI/4),y+h,z+R*cos((i+.5)*PI/4)];
    const ring=(mat,a,b,R,S)=>{
      for(let i=0;i<8;i++)polygon(mat,[p(i,a,R),p(i+1,a,R),p(i+1,b,S),p(i,b,S)],
        [sin((i+1)*PI/4),R-S,cos((i+1)*PI/4)],.86+.12*cos(i*3)**2);
    };
    ring(iron,3.34,3.53,r+.28,r+.32);ring(brass,3.38,3.406,r+.3,r+.31);
    ring(copper,3.53,3.89,r+.32,r*.54);ring(copper,3.89,4.52,r*.54,.23);
    if(snowy)ring(snow,3.54,3.63,r+.34,r+.34);
    for(let i=0;i<8;i++){
      const a=p(i,0);
      lathe(iron,...a,[[.19,0],[.19,.36],[.13,.44],[.135,.69],[.08,.81],[.07,2.69],[.14,2.82],[.15,3.38]],12);
      for(const h of [.38,.73,2.75,3.19])lathe(brass,...p(i,h),[[.15,0],[.154,.04],[.134,.067]],12);
      polygon(cedar,[p(i,3.35,r+.28),p(i+1,3.35,r+.28),p(0,3.58,0)],down,.7);
      beam(iron,p(i,3.32,r+.3),p(0,3.57,0),.105);
      beam(copper,p(i,3.91,r*.54),p(i,4.54,.21),.065);
      const {q,len}=frame(a,p(i+1,0));
      for(let j=0;j<12;j++){
        const curve=j=>q(j*len/12,2.59+.67*sin(PI*j/12)**.5);
        beam(iron,curve(j),curve(j+1),.086);
        beam(iron,curve(j),q(j*len/12,3.38),.032);
        if(j%3===1)beam(brass,curve(j),q((j+1)*len/12,3.38),.038);
        if(!snowy)continue;
        const lip=j=>p(i+j/12,3.8+.074*sin(16*i+1.74*j),r*(.747-.027*sin(16*i+1.74*j)));
        const edge=j=>p(i+j/12,3.63,r+.34);
        // Interpolate each facet's chords, including the irregular melt line.
        const snowPoint=(j,outer)=>{
          const pt=(outer?edge:lip)(j);
          const R=Math.hypot(pt[0]-x,pt[2]-z)*cos(PI/8)/cos((j/12-.5)*PI/4);
          return p(i+j/12,pt[1]-y,R);
        };
        polygon(snow,[snowPoint(j,true),snowPoint(j+1,true),snowPoint(j+1,false),snowPoint(j,false)],up);
      }
    }
    lathe(brass,x,y+4.42,z,[[.29,0],[.24,.13],[.14,.21],[.083,.36],[.11,.43],[.018,.85]],16);
    beam(iron,[x,y+3.58,z],[x,y+3.25,z],.054);lamp([x,y+3.02,z]);
    note('kiosque');
  }
  // Adapt the Québec chandelier to the lower ballroom vault. Each central
  // suspension point sits between the plaster ribs, within the actual lid.
  for(const z of [18,26,34]){
    chandelier(80,z,10.76,13.39);lampSites.push({x:80,y:10.72,z});
    note('lustre');
  }
  const rect=(batch,m,q,l,r,h,H,d,uv)=>batch.polygon(m,[q(l,h,d),q(r,h,d),q(r,H,d),q(l,H,d)],
    q(0,0,1).map((v,i)=>v-q(0,0,0)[i]),1,uv);
  function vault(x,X,z,Z,spring,rise,n,m){
    const p=(j,v,off=0)=>[(x+X)/2-(X-x)/2*cos(j*PI/24),spring+rise*sin(j*PI/24)+off,v];
    for(let j=0;j<24;j++){
      lids.polygon(m,[p(j,z),p(j+1,z),p(j+1,Z),p(j,Z)],down,.96,
        [[j/6,0],[(j+1)/6,0],[(j+1)/6,n],[j/6,n]]);
      if(j%6===0)lids.beam(brass,p(j,z,-.045),p(j,Z,-.045),.091);
      for(let i=0;i<=n;i++){
        const v=z+(Z-z)*i/n;
        lids.beam(marble,p(j,v),p(j+1,v),.27,.27);
        lids.beam(brass,p(j,v,-.148),p(j+1,v,-.148),.078);
      }
    }
  }
  vault(73,89,14,38,11.1,2.22,6,k.skyVault);
  for(const x of [73,89]){
    cub(marble,x,10.85,26,1.1,.45,24);
    cub(brass,x,10.92,26,1.16,.067,24);
    for(const z of [18,26,34]){
      for(const s of [-1,1]){
        const p=i=>[x,8.19+2.75*sin(i*PI/24),z+s*(3.95-3.95*cos(i*PI/24))];
        for(let i=0;i<12;i++)beam(marble,p(i),p(i+1),.38,.33);
      }
    }
  }
  // Full-height French windows with fanlights, mullions and gathered velvet.
  function bay(q,w,h,curtains){
    const r=w/2;
    rect(draw,iron,q,-r-.11,r+.11,.61,h+.1,.025);
    rect(draw,k.panes,q,-r,r,.73,h,.046,quad);
    for(let i=-2;i<=2;i++)beam(iron,q(i*r*.47,.72,.067),q(i*r*.47,h,.067),.044);
    for(let i=0;i<=4;i++)beam(brass,q(-r,.72+i*(h-.72)/4,.085),q(r,.72+i*(h-.72)/4,.085),.046);
    for(const s of [-1,1]){
      beam(marble,q(s*(r+.12),.37,.052),q(s*(r+.12),h+.16,.052),.194);
      if(curtains)for(let j=0;j<14;j++){
        const p=(j,a)=>q(s*(r-.64*j*a/14),h-(a===.46?3:a===1?h-.43:0),.118+.075*cos(j*1.67));
        for(const [a,b] of [[.97,.46],[.46,1]])
          polygon(k.wine,[p(j,a),p(j+1,a),p(j+1,b),p(j,b)],up,.73+.29*sin(1.67*j));
        if(j===0)beam(brass,q(s*r,h-3,.22),q(s*(r-.34),h-3,.22),.144);
      }
    }
    for(const a of [.64,h+.12])beam(marble,q(-r-.33,a,.1),q(r+.33,a,.1),.29,.18);
    beam(brass,q(-r-.34,h+.27,.16),q(r+.34,h+.27,.16),.096);
  }
  for(const x of [71.5,76.3,81,86,91])bay((u,h,d)=>[x+u,6+h,14.28+d],2.75,4.71,true);
  for(const z of [17,21.5,26,30.5,35])bay((u,h,d)=>[93.72-d,6+h,z+u],2.68,4.74,true);
  for(const z of [17.4,28,31.7,35.4])bay((u,h,d)=>[68.28+d,6+h,z-u],2,4.32,false);
  for(const z of [16.28,25.72])for(const x of [56.4,60.9,65.42])
    bay((u,h,d)=>[x+u,6+h,z+(z<20?d:-d)],2.18,2.91,false);
  for(const x of [56.5,61,65.5]){
    beam(brass,[x,9.98,21],[x,9.57,21],.038);lamp([x,9.37,21]);
    cub(cedar,x,9.74,21,.24,.216,10);
  }
  // Decorative room divider breaks the column sightline at the east aisle.
  for(const s of [-1,1])for(let j=0;j<10;j++){
    const z=18+1.55*(j+.5),q=(u,h,d)=>[84+s*(.218+d),6+h,z-s*u];
    rect(draw,stoneGreen,q,-.708,.708,.52,2.48,.022);
    rect(draw,k.banner,q,-.443,.443,.57,2.45,.03,quad);
    for(const u of [-.71,.71])beam(brass,q(u,.48,.045),q(u,2.52,.045),.039);
    for(const h of [.49,2.48])beam(brass,q(-.72,h,.046),q(.72,h,.046),.041);
  }
  for(const [x,X,z,Z] of [[68,94,14,38],[54,68,16,26]]){
    for(const t of [.55,.87])for(const s of [-1,1]){
      cub(stoneGreen,s<0?x+t:X-t,6.004,(z+Z)/2,.124,.006,Z-z-1);
      cub(stoneGreen,(x+X)/2,6.006,s<0?z+t:Z-t,X-x-1,.009,.124);
    }
  }
  // Crypt arcade under the boardwalk and a lit arcade up to the entrance.
  vault(50,58,48,71,2.82,1.74,6,k.cellar);
  for(const x of [50,58]){
    cub(k.cellar,x,2.67,59.5,1,.58,23);
    for(const z of [52,60]){
      beam(iron,[x,1.46,z],[x+(x===50?.77:-.77),1.46,z],.068);
      lamp([x+(x===50?.77:-.77),1.18,z]);
    }
  }
  for(const w of layout.walls){
    const {a,b,id,kind,depth}=w,{len,q}=frame(a,b);
    if(kind==='tunnel'&&/-[xz][01]-/.test(id)){
      const dir=/-x0-|-z1-/.test(id)?1:-1,side=(u,h,d)=>q(u,h,dir*(depth/2+d));
      for(const h of [.48,2.45])beam(k.ochreStone,side(0,h,.04),side(len,h,.04),.10);
      if(len>4)for(let t=2;t<len-1;t+=5.6){
        beam(iron,side(t,2.32,.024),side(t,2.32,.26),.055);
        lamp(side(t,2.09,.26));
      }
    }
    if(!['balcony','stair'].includes(kind)||len<3.5)continue;
    const count=Math.ceil(len/10.6);
    for(let i=0;i<count;i++){
      const [x,y,z]=q((i+.5)*len/count);
      lathe(iron,x,y,z,[[.21,0],[.21,.47],[.153,.58],[.12,1.26],[.091,1.37],[.059,3.31],[.132,3.39],[.081,3.53]],12);
      lathe(brass,x,y+3.18,z,[[.102,0],[.1,.074]],12);
      lamp([x,y+3.69,z]);
      for(const s of [-1,1]){
        const u=x+s*.46;
        beam(iron,[x,y+2.7,z],[u,y+3.03,z],.05);beam(iron,[x,y+3.03,z],[u,y+3.03,z],.063);
        lamp([u,y+3.26,z]);
      }
    }
  }
  // Flush tracks and rack run up the middle of the stair. The clear paths
  // to either side remain on the native, continuous incline.
  for(const f of layout.floors.filter(f=>f.surface==='funicular_shaft_reverb')){
    const {z0,z1,ya,yb,id}=f;
    const point=(x,z,h)=>[x,layout.grade(f,x,z)+h,z];
    for(const dx of [-.96,0,.96]){
      beam(iron,point(83+dx,z0,.026),point(83+dx,z1,.026),.145,.103);
      beam(k.pipe,point(83+dx,z0,.09),point(83+dx,z1,.09),.085,.034);
    }
    const n=Math.ceil((z1-z0)/.44);
    for(let i=0;i<n;i++){
      const z=z0+(z1-z0)*(i+.5)/n;
      beam(wood,point(81.69,z,.046),point(84.31,z,.046),.15,.082);
      beam(brass,point(82.91,z,.12),point(83.09,z,.12),.056,.036);
      if(id==='upper-track'&&i%7===0){
        beam(wood,point(79.25,z,3.32),point(86.75,z,3.32),.24,.32);
        for(const s of [-1,1])beam(wood,point(83+s*3.7,z,2.49),point(83+s*2.44,z,3.31),.183);
      }
    }
  }
  for(const [x,z,Z,h] of [[83,89,96,-2.34],[83,59,65,4.16],[83,38,layout.chokes.exit[2],10.14]]){
    for(const s of [-1,1]){
      const p=(u,v)=>[x+s*4.48*u,h+1.94*(1-u),v];
      const roof=[p(0,z-.36),p(1,z-.36),p(1,Z+.36),p(0,Z+.36)];
      polygon(copper,roof,up);layout.rainFaces.push(roof);
      for(const v of [z-.35,Z+.35]){
        polygon(k.brick,[p(0,v),p(1,v),[x,h,v]],[0,0,v<z?-1:1]);
        beam(snowy?snow:copper,p(0,v),p(1,v),.135);
      }
    }
  }
  for(const {kind,position:[x,y,z],size:[w,h,d]} of layout.props){
    if(kind!=='timber')continue;
    const half=w*.5;
    cub(iron,x,y+h-.045,z,w+.103,.072,d+.02);
    if(snowy)cub(snow,x,y+h+.027,z,w+.097,.044,d);
    for(const s of [-1,1]){
      const u=x+s*(half+.022);
      const q=(a,v,t)=>[u+s*t,y+v,z+a];
      // Deep oak stiles frame both faces of each fixed-open gate.
      for(let i=0;i<9;i++)cub(cedar,u,y+.045,z+d*((i+.5)/9-.5),.047,h-.09,d/9-.012,.43+.37*sin(i*21)**2);
      for(const a of [-1,1]){
        const v=z+a*(d*.5-.078);
        cub(wood,u+s*.021,y+.04,v,.061,h-.083,.144,.55);
        cub(brass,u+s*.053,y+.16,v-a*.057,.013,h-.32,.016);
      }
      for(const t of [.28,1.51,2.86]){
        cub(iron,u+s*.046,y+t,z,.078,.14,d+.024);
        for(let j=-3;j<=3;j++)cub(brass,u+s*.09,y+t+.046,z+.27*j,.026,.045,.045);
        for(const a of [-1,1]){
          const end=a*(d/2-.21);
          for(const side of [-1,1])beam(iron,q(end,t+.07,.061),q(end-a*.21,t+.07+side*.19,.061),.05);
        }
      }
      const ring=i=>q(.53+.127*cos(i*PI/8),1.25+.144*sin(i*PI/8),.105);
      cub(iron,u+s*.042,y+1.23,z+.53,.056,.349,.213);
      cub(brass,u+s*.072,y+1.355,z+.53,.115,.071,.116);
      for(let i=0;i<16;i++)beam(brass,ring(i),ring(i+1),.035);
    }
    for(const a of [-1,1])for(const t of [.28,1.51,2.86])
      cub(iron,x,y+t,z+a*d/2,w+.144,.14,.022);
    note('porte-ferree');
  }
  // Fired enamel signs use Québec French and one atlas, avoiding a draw
  // for each repeated direction marker.
  const labels=['TERRASSE DES FLOCONS','LE BASTION','SALLE DE BAL','FORT GIVRE','FUNICULAIRE','TIRE-MOLLETS','COUR D’HONNEUR','LE P’TIT GRELOT'];
  const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=2048;
  const ctx=canvas.getContext('2d');
  const sites=globalThis.__CHOKEPOINT_MAP?.variant;
  if(sites==='defusal')labels[1]='A   ·   LE BASTION';
  if(sites!=='vip')labels[2]='B   ·   SALLE DE BAL';
  labels.forEach((label,j)=>{
    const y=j*256;
    ctx.fillStyle='#103636';ctx.fillRect(0,y,1024,256);
    ctx.strokeStyle='#e6bd78';ctx.lineWidth=8;ctx.strokeRect(12,y+12,1000,232);
    ctx.lineWidth=2;ctx.strokeRect(25,y+25,974,206);
    ctx.fillStyle='#fff1c4';ctx.textAlign='center';ctx.font='bold 81px Georgia,serif';
    ctx.fillText(label,512,y+157,886);
    for(const x of [54,970]){ctx.beginPath();ctx.arc(x,y+128,9,0,2*PI);ctx.fill();}
  });
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  const enamel=new T.MeshStandardMaterial({name:'plaques',map,emissiveMap:map,emissive:0xffc585,emissiveIntensity:.28,roughness:.42,metalness:.16});
  function sign(x,y,z,index,side=1,w=2.44){
    const q=(u,v,d)=>[x+u*side,y+v,z+side*d],r=w/2;
    cub(brass,x,y-w/8-.044,z,w+.088,w/4+.088,.097);
    rect(draw,enamel,q,-r,r,-w/8,w/8,.055,[[.001,1-(index+.995)/8],[.999,1-(index+.995)/8],[.999,1-(index+.005)/8],[.001,1-(index+.005)/8]]);
  }
  for(const args of [[44.13,7.36,42.37,6],[51.85,7.36,41.63,0,-1],[23.12,8.26,40.38,1,1,1.41],
    [15.1,8.11,39.63,1,-1,2.64],[76.7,7.96,38.34,2],[82.98,-2.03,96.42,4],[54.33,.42,78.37,3],[31.21,.32,78.38,5,1,1.29],
    [58.47,1.04,70.62,7,-1]])sign(...args);
}

export { frontenacDetails };
