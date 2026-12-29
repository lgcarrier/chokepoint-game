import {kowloonFrame} from '../kowloon/kowloon-art.js';

// One press sheet for glazed travel posters, station enamel and utility plates.
// The small type and grille mesh share mip levels with the illustrations.
function pressSheet(T){
  const sheet=document.createElement('canvas');sheet.width=1536;sheet.height=1024;
  const c=sheet.getContext('2d'),cream='#fff1cf',ink='#162639',mint='#5fdec9';
  function box(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h);}
  function disc(x,y,r,color){
    c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=color;c.fill();
  }
  function type(s,x,y,h,color=cream,w=460){
    c.font='900 '+h+'px sans-serif';c.fillStyle=color;c.fillText(s,x,y,w);
  }
  function shape(color,...pts){
    c.fillStyle=color;c.beginPath();
    for(let i=0;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);
    c.closePath();c.fill();
  }
  function cell(i,base,paint){
    c.save();c.translate((i%3)*512,Math.floor(i/3)*512);
    c.beginPath();c.rect(0,0,512,512);c.clip();box(0,0,512,512,base);
    paint();c.restore();
  }
  cell(0,'#f5f6eb',()=>{
    c.scale(1,2.7);
    disc(86,80,63,'#019597');disc(86,80,49,'#fcffff');
    type('Y',68,74,47,ink);type('09',60,119,43,ink);
    type('横 丁 駅',179,87,86,ink,290);type('Y O K O C H O',182,134,36,ink,285);
    box(0,155,512,45,'#018c90');box(389,155,123,45,'#ff8842');
  });
  cell(1,'#ffb473',()=>{
    disc(333,187,120,'#ff513d');
    for(let i=0;i<7;i++)box(i%2?0:300,135+i*25,90+i*32,5,'#ffe1aa');
    shape('#36798a',-15,340,202,147,510,363);
    shape(cream,107,230,202,147,320,230,235,194,248,229,207,200,187,210,188,192);
    shape(ink,0,241,135,305,512,219,512,512,0,512);
    for(let i=0;i<14;i++){
      const x=(i*107)%387;box(x,317+i*5,100,2,i%3?mint:cream);
    }
    type('富士の朝',28,100,82,ink);type('FUJI    /    DAY TRIP',26,469,49);
    type('横丁電鉄',371,407,23);
  });
  cell(2,'#1b1441',()=>{
    for(let i=0;i<26;i++){
      c.save();c.translate(255,245);c.rotate(i*.242);
      box(81,0,i%2?183:248,5,i%2?mint:'#c73a82');c.restore();
    }
    disc(255,246,166,ink);disc(255,246,161,'#f24985');
    for(let i=0;i<10;i++)disc(255,246,146-10*i,i%2?'#322457':'#161638');
    disc(255,246,55,mint);disc(255,246,12,ink);
    box(0,391,512,121,'#eb2e77');type('夜 の 音 楽 祭',26,77,66);
    type('NIGHT   LIVE',28,480,77);type('10.24',403,363,33);
  });
  cell(3,'#106863',()=>{
    for(let i=0;i<16;i++){
      c.save();c.translate(256,278);c.rotate(i*Math.PI/8);
      c.fillStyle=i%2?'#41a876':'#83be5d';
      c.beginPath();c.ellipse(182,0,75,23,.36,0,Math.PI*2);c.fill();c.restore();
    }
    disc(256,263,156,cream);disc(256,263,138,'#285439');disc(256,264,127,'#9eba3c');
    for(let i=0;i<61;i++)disc(256+118*Math.cos(i*7),263+118*Math.sin(i*7),i%6,'#ebeb81');
    type('抹茶',146,304,110,ink);type('一 服 し よ う',27,73,57);
    box(0,432,512,80,'#11393b');type('YOKOCHO    TEA',39,490,47);
  });
  cell(4,'#253440',()=>{
    disc(256,256,244,'#768791');disc(256,256,233,'#0c1520');
    for(let i=0;i<8;i++){
      c.save();c.translate(256,256);c.rotate(i*Math.PI/4);
      shape('#495862',26,-23,161,-101,212,-27,176,7,39,18);
      shape('#73878d',100,-7,207,-25,176,7,39,18);c.restore();
    }
    disc(256,256,55,'#829491');disc(256,256,45,'#283743');
    for(let i=0;i<512;i+=14){box(0,i,512,4,'#10171f');box(i,0,4,512,'#10171f');}
  });
  cell(5,'#ffbc36',()=>{
    for(let i=-1;i<10;i++)for(const y of [0,454])shape(ink,i*64,y,i*64+32,y,i*64+2,y+58,i*64-30,y+58);
    type('高電圧',47,209,135,ink);box(24,236,464,107,ink);
    type('DANGER',53,321,87);type('感電注意',103,427,68,ink);
  });
  const map=new T.CanvasTexture(sheet);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  return new T.MeshBasicMaterial({map,name:'yokocho-concourse',vertexColors:true});
}

function wallFit(ctx,x,y,z,nx,nz){
  const {cuboid,draw,kit:k}=ctx;
  const p=(u,v,d)=>[x+u*nz+nx*d,y+v,z-u*nx+nz*d];
  const panel=(mat,u,v,d,w,h,t)=>cuboid(mat,...p(u,v-h/2,d),nx?t:w,h,nx?w:t);
  function print(id,u,v,d,w,h,gain=1){
    const uv=[[0,0],[1,0],[1,1],[0,1]].map(([a,b])=>[(id%3+.01+a*.98)/3,(1-Math.floor(id/3)+.01+b*.98)/2]);
    const q=(s,t)=>p(u+s*w*.5,v+t*h*.5,d);
    draw.polygon(ctx.print,[q(-1,-1),q(1,-1),q(1,1),q(-1,1)],[nx,0,nz],gain,uv);
  }
  function framed(id,w,h){
    panel(k.iron,0,0,.028,w+.112,h+.112,.077);
    panel(k.chrome,0,0,.069,w+.049,h+.05,.012);
    print(id,0,0,.078,w,h);
    if(id===0)return;
    panel(k.iron,0,h*.5+.065,.054,w+.16,.067,.103);
    panel(k.white,0,h*.5+.034,.089,w-.06,.014,.046);
    ctx.lamps.push([...p(0,h*.5,.27),id===2?0xff8599:id===3?0x8bffbd:0xffc894,.34,3.4]);
  }
  return {p,panel,print,framed};
}

function station(ctx){
  const {draw,high,kit:k,cuboid:c}=ctx;
  // The stair strings coincide with the bridge and underpass walls.
  // Each side needs its own grade so the flat skirting stays on its floor.
  for(const [x,z,Z,y,Y,s] of [[45,50,60,0,-3.2,-1],[45,50,60,-3.2,-3.2,1],[55,44,52,-3.2,0,1]]){
    const {slab,len}=kowloonFrame([x,y,z],[x,Y,Z],draw);
    const band=(m,y,Y,t)=>slab(m,0,len,y,Y,Math.min(.191*s,t*s),Math.max(.191*s,t*s));
    band(k.tile,.33,y===Y?2.935:3.287,.234);
    band(k.stone,0,.35,.246);band(k.glaze,.35,.79,.245);band(k.chrome,.79,.83,.251);
    for(const y of [2.13,2.3])band(k.glaze,y,y+(y>2.2?.044:.13),.241);
  }
  // Shallow light boxes follow the wall, centred on each landing or tread.
  for(const [x,z,nx,nz,i] of [
    [52.8,47.22,-1,0,1],[52.8,48.62,-1,0,3],[52.8,50.02,-1,0,2],
    [45.2,56.38,1,0,2],[45.2,57.79,1,0,1],
    [52.8,66.65,-1,0,3],[52.8,68.05,-1,0,1],
    [41.12,65.8,0,-1,2],[42.52,65.8,0,-1,3],[43.92,65.8,0,-1,1],
    [54.7,60.2,0,1,3],[56.1,60.2,0,1,2],[64.1,63.8,0,-1,1],[65.5,63.8,0,-1,3]]){
    wallFit(ctx,x,-1.74,z,nx,nz).framed(i,1.21,1.13);
  }
  for(const [x,z,nx,nz] of [[51,57.2,0,1],[52.8,52.67,-1,0],[46.58,73.8,0,-1],[40.2,61.98,1,0],
    [55.21,63.8,0,-1],[62.41,60.2,0,1],[69.93,63.8,0,-1],[46.55,40.2,0,1],
    [57.5,40.2,0,1]]){
    wallFit(ctx,x,x===51?-.808:-1.65,z,nx,nz).framed(0,2.12,.64);
  }
  for(const [x0,x1,z0,z1,y0,y1] of [[40,45,50,60,0,-3.2],[55,60,44,52,-3.2,0],[48,52.2,74,84,-3.2,0]]){
    for(const s of [-1,1])for(let i=0;i<3;i++){
      if(s===1&&i===1)continue;
      const t=.24+i*.228+(s===1?.08:0);
      wallFit(ctx,s<0?x1-.2:x0+.2,y0+(y1-y0)*t+1.59,z0+(z1-z0)*t,s,0).framed(1+(i+(s+1))%3,.81,.61);
    }
    // Continuous metal cap to the open tiled stairwell parapet.
    for(const x of [x0,x1]){
      high.beam(k.iron,[x,y0+3.32,z0],[x,y1+3.32,z1],.46,.062);
      high.beam(k.chrome,[x,y0+3.36,z0],[x,y1+3.36,z1],.493,.026);
    }
  }
  // Bent lines of tactile paving meet at square studded decision pads.
  // The through route passes west of the ticket wall.
  function guide(x,z,X,Z){
    const a=x===X?.21:0,b=z===Z?.21:0;
    c(k.yellow,(x+X)/2,-3.195,(z+Z)/2,a?.312:X-x-2*b,.007,b?.312:Z-z-2*a);
    for(let i=-2;i<=2;i++)c(k.yellow,(x+X)/2+i*a*.26,-3.189,(z+Z)/2+i*b*.26,
      a?.021:X-x-2*b,.009,b?.021:Z-z-2*a,.64);
  }
  guide(47.65,42,47.65,62);guide(47.65,42,57.5,42);guide(57.5,42,57.5,43.65);
  guide(42.5,60.35,42.5,62);guide(42.5,62,47.65,62);guide(50.1,62,72,62);
  guide(47.65,62,50.1,62);guide(50.1,62,50.1,73.65);
  for(const [x,z] of [[47.65,42],[57.5,42],[57.5,43.65],[42.5,60.35],[42.5,62],[47.65,62],[50.1,62],[50.1,73.65],[72,62]]){
    c(k.yellow,x,-3.195,z,.425,.009,.425);
    for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++)
      c(k.yellow,x+.079*i,-3.187,z+.079*j,.042,.013,.042,.77);
  }
}

function equipment(ctx){
  const {kit:k,draw,high,cuboid:c,lamps,T}=ctx;
  // Low-profile extractor housings in the switch-room walls. The impellers
  // sit behind grilles, with louvres, a contactor and a lockout label below.
  for(const [x,z,nx,nz,n] of [[73.38,54.2,0,1,2],[83.8,54.96,-1,0,2],[83.8,62.97,-1,0,2],
    [79.26,67.8,0,-1,1],[75.46,53.8,0,-1,3],[81.2,68.2,0,1,2],[72.2,69.72,1,0,1],
    [72.2,56,1,0,1],[81.04,73.8,0,-1,2],[60.75,60.2,0,1,1],[68.4,63.8,0,-1,1]]){
    const {panel,print,p}=wallFit(ctx,x,-3.2,z,nx,nz);
    const w=n*.87;
    panel(k.iron,0,1.28,.04,w+.08,1.64,.099);
    for(let i=0;i<n;i++){
      const u=.87*(i-(n-1)*.5);
      panel(k.steel,u,1.29,.089,.85,1.54,.033);
      print(4,u,1.6,.109,.791,.79,.77);
      panel(k.iron,u,.86,.107,.76,.51,.025);
      if(i===0){
        print(5,u-.146,.86,.121,.38,.36,.78);
        for(let j=0;j<3;j++)panel(j===1?k.amber:k.steel,u+.22,.75+j*.116,.126,.182,.052,.013);
      }else for(let j=0;j<8;j++)panel(k.steel,u,.656+j*.058,.125,.7,.021,.024);
    }
    for(const s of [-1,1])panel(k.chrome,w*.5*s,1.284,.099,.035,1.586,.057);
    panel(k.iron,0,2.135,.059,w+.13,.093,.144);
    panel(k.amber,0,2.1,.13,w-.13,.029,.038);
    lamps.push([...p(0,2.06,.41),0xffbd70,.55,3.4]);
  }

  const pipe=new T.CylinderGeometry(.062,.062,1,10);
  const rim=new T.TorusGeometry(.163,.021,5,16);
  for(const [x,z,nx,nz] of [[77.52,54.2,0,1],[83.8,57,-1,0],[82.79,67.8,0,-1],
    [72.2,52,1,0],[72.2,65,1,0],[83.8,71.6,-1,0]]){
    const {panel,p}=wallFit(ctx,x,-3.2,z,nx,nz);
    for(const v of [.42,1.85,2.65])panel(k.iron,0,v,.046,1.08,.125,.106);
    for(const i of [-1,0,1]){
      const u=i*.32,rod=new T.Mesh(pipe,[k.steel,k.red,k.green][1+i]);
      rod.scale.y=3.4;rod.position.set(...p(u,1.7,.081));draw.model(rod);
      panel(k.iron,u,.059,.083,.191,.118,.185);
      for(const v of [.42,1.85,2.65])panel(k.chrome,u,v,.082,.153,.061,.148);
    }
    panel(k.iron,0,1.28,.116,.16,.23,.102);
    const wheel=new T.Mesh(rim,k.red);
    wheel.position.set(...p(0,1.28,.18));wheel.rotation.y=nx*Math.PI/2;draw.model(wheel);
    panel(k.red,0,1.28,.176,.32,.023,.025);
    panel(k.red,0,1.28,.176,.023,.32,.025);
    panel(k.chrome,0,1.28,.169,.068,.068,.059);
  }
  pipe.dispose();rim.dispose();

  // Galvanized supply ducts terminate in the partitions. Red bypass pipes
  // and framed yellow edge strips pick out the two blind corners.
  for(const [x,z,Z] of [[75,46,54],[75,54,74],[82,46,68],[82,68,74]]){
    const run=(m,u,v,w,h)=>high.box(m,[x+u-w/2,v-h/2,z],[x+u+w/2,v+h/2,Z]);
    run(k.steel,0,-.092,.8,.31);run(k.red,.62,-.089,.157,.158);
    for(const s of [-1,1])run(k.iron,s*.375,-.245,.066,.05);
    for(let t=z+.57;t<Z;t+=2.25){
      high.box(k.chrome,[x-.419,-.272,t],[x+.419,.187,t+.057]);
      high.box(k.iron,[x+.505,-.188,t],[x+.73,.163,t+.071]);
    }
    // Riser collars where a service stair interrupts the outer wall.
    if(x===75&&Z===74||x===82&&z===46){
      const end=x===75?Z:z;
      high.box(k.iron,[x-.45,-.281,end-.159],[x+.77,.204,end+.159]);
      high.box(k.steel,[x-.4,-.298,end-.12],[x+.72,-.273,end+.12]);
    }
  }
  for(const [x,z] of [[78.93,54],[78.07,68]]){
    c(k.iron,x,-3.2,z,.17,3.4,.506);
    for(let i=0;i<10;i++)c(k.yellow,x,-3+i*.3,z,.184,.117,.515);
    c(k.amber,x,-.408,z,.198,.081,.535);
  }
  // A narrow painted equipment apron and ribbed drains keep the middle
  // of the hall open. The runs break around the crates and machines.
  for(const [x,z,Z] of [[73.17,46.9,53.2],[73.17,54.7,57.21],[73.17,66.3,70],[82.53,50.15,64],[82.53,68.94,73.1]]){
    const d=x<78?-1:1;
    c(k.yellow,x,-3.198,(z+Z)/2,.083,.006,Z-z,.78);
    c(k.iron,x+d*.21,-3.198,(z+Z)/2,.234,.006,Z-z);
    for(let t=z+.05;t<Z-.02;t+=.125){
      const X=x+d*.21;
      draw.polygon(k.steel,[[X-.11,-3.194,t-.022],[X+.11,-3.194,t-.022],
        [X+.11,-3.194,t+.022],[X-.11,-3.194,t+.022]],[0,1,0]);
    }
  }
  for(const [x,z,d,n] of [[78.45,54,-1,14],[78.55,68,1,10]]){
    for(let i=0;i<n;i++){
      const X=x+d*.38*i;
      draw.polygon(k.yellow,[[X,-3.194,z+.65],[X+.165,-3.194,z+.65],
        [X+.49,-3.194,z+1.05],[X+.325,-3.194,z+1.05]],[0,1,0],.68);
    }
  }
  // Flush two-leaf maintenance plates with inset lifting slots.
  for(const [x,z] of [[76.72,58.56],[77.1,70.54],[80.4,62.91]]){
    c(k.iron,x,-3.199,z,1.25,.004,1.15);
    for(const s of [-1,1]){
      c(k.deck,x+s*.3,-3.196,z,.579,.006,1.07);
      c(k.rubber,x+s*.12,-3.191,z,.064,.004,.218);
      for(const t of [-1,1])c(k.chrome,x+s*.52,-3.19,z+t*.47,.042,.004,.042);
    }
  }
}

function serviceFlights(ctx){
  const {kit:k,draw,layout}=ctx;
  for(const w of layout.walls){
    if(w.kind!=='service'||w.a[1]===w.b[1])continue;
    const {q,len}=kowloonFrame(w.a,w.b,draw),s=w.inward[0];
    const at=(u,v,d)=>q(u,v,s*d);
    for(const [v,m,t] of [[2.73,k.iron,.16],[2.55,k.red,.064],[2.435,k.chrome,.036]]){
      draw.beam(m,at(.19,v,.25),at(len-.19,v,.25),t);
    }
    // Terminate all three conduits in a wall box inside each landing.
    for(const u of [.21,len-.21]){
      const {panel}=wallFit(ctx,...at(u,2.62,.2),s,0);
      panel(k.iron,0,0,.081,.343,.548,.19);
      panel(k.steel,0,0,.177,.294,.491,.022);
      panel(k.yellow,0,-.085,.19,.193,.043,.011);
      for(const v of [-.19,.19])panel(k.chrome,0,v,.19,.23,.021,.014);
    }
    for(let u=.94;u<len-.6;u+=1.58){
      draw.beam(k.steel,at(u,2.36,.309),at(u,2.88,.309),.102,.084);
    }
    for(const t of [.29,.71]){
      const {panel,print}=wallFit(ctx,...at(t*len,1.58,.2),s,0);
      panel(k.steel,0,0,.031,.541,.565,.07);
      print(5,0,0,.071,.472,.495,.8);
    }
  }
}

function portals({kit:k,high,cuboid:c,lamps,draw}){
  // Rolled steel jambs, suspended light troughs and expansion joints.
  for(const x of [53.33,59.22,66.12,71.7]){
    for(const z of [60.23,63.77]){
      c(k.steel,x,-3.2,z,.298,3,.11);c(k.iron,x,-3.2,z,.21,3,.143);
      c(k.cyan,x,-2.9,z,.047,1.95,.154);c(k.steel,x,-3.2,z,.312,.34,.188);
    }
    high.box(k.iron,[x-.15,-.422,60.2],[x+.15,-.2,63.8]);
    high.box(k.cyan,[x-.032,-.439,60.48],[x+.032,-.414,63.52]);
    lamps.push([x,-.52,62,0x7dd8ff,.52,4.6]);
  }
  for(const [x,X,z,Z] of [[45,53,44,56.8],[45,53,57.2,74],[72,84,46,54],[72,84,54,68],[72,84,68,74]]){
    const cold=x===45,y=cold?-.26:.2;
    for(const s of [-1,1]){
      const u=s<0?x+1.56:X-1.56;
      high.box(k.iron,[u-.34,y-.05,z],[u+.34,y,Z]);
      for(let j=-3;j<=3;j++){
        const d=u+j*.094;
        high.box(k.steel,[d-.026,y-.11,z+.06],[d+.026,y-.048,Z-.06]);
      }
      // Connect the cable trays to the ceiling at each partition or bend.
      for(const t of [z+.116,Z-.116]){
        high.box(k.iron,[u-.385,y-.152,t-.102],[u+.385,y+.009,t+.102]);
        high.box(k.steel,[u-.35,y-.16,t-.069],[u+.35,y-.146,t+.069]);
      }
      for(let t=z+.39;t<Z-.1;t+=2.27)high.box(k.chrome,[u-.36,y-.124,t],[u+.36,y-.08,t+.042]);
    }
  }
  for(const [x,z,l,h] of [[45.3,44,15.9,2.94],[52.7,44,12.8,2.94],[52.7,64,9.9,2.94],
    [45.3,66,7.9,2.94],[83.7,46,21.8,3.4],[72.3,46,7.8,3.4]]){
    draw.beam(k.iron,[x,-3.185,z],[x,-3.185,z+l],.141,.022);
    draw.beam(k.chrome,[x,-3.174,z],[x,-3.174,z+l],.024,.014);
    high.beam(k.steel,[x,h-3.26,z],[x,h-3.26,z+l],.195,.12);
  }
}

export function dressTransit(ctx){
  const local={...ctx,print:pressSheet(ctx.T)};
  station(local);
  equipment(local);
  serviceFlights(local);
  portals(local);
}
