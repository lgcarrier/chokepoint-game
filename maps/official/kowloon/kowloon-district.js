import { kowloonBoard, kowloonFrame } from './kowloon-art.js';

// The street kit is sized to the surveyed screens and the existing gate
// apertures. The coin grille, enamel route panel and service covers share
// a single material, including the small labels on the covered pallets.
function kowloonStreetwork(T){
  const canvas=document.createElement('canvas');
  canvas.width=2048;canvas.height=1536;
  const c=canvas.getContext('2d'),brass='#ecb35a',blue='#164755',red='#ab382f',cream='#fbeac9';
  const rect=(color,...args)=>{c.fillStyle=color;c.fillRect(...args);};
  const circle=(x,y,r,color)=>{
    c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
  };
  const text=(s,x,y,h,color)=>{
    c.textAlign='center';c.fillStyle=color;c.font='700 '+h+'px "PingFang HK",sans-serif';c.fillText(s,x,y);
  };
  let state=52;
  const rand=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296);
  // Porcelain enamel screen, with stamped ribs and a pierced coin motif.
  rect('#172431',0,0,2048,1024);
  for(let i=0;i<32;i++){
    const x=32*i;
    rect('#133139',x,0,30,512);rect('#2a5351',x+2,0,24,512);
    rect('#42746d',x+3,0,2,512);
  }
  for(const t of [0,1]){
    const y=t?454:16;
    rect('#52272b',0,y-7,1024,56);rect(brass,0,y,1024,4);rect(brass,0,y+39,1024,4);
    for(let i=0;i<16;i++){
      const x=i*64;
      rect(brass,x+7,y+9,50,24);rect('#52272b',x+11,y+13,42,16);rect(brass,x+22,y+13,6,10);
    }
  }
  for(let j=0;j<2;j++)for(let i=0;i<6;i++){
    const x=85+171*i,y=168+176*j;
    for(const [r,color] of [[77,'#132124'],[72,'#8d5426'],[68,brass],[62,'#2e4849'],[54,'#162833'],[38,brass]])circle(x,y,r,color);
    rect('#172531',x-25,y-25,50,50);
    for(const s of [-1,1]){
      rect(brass,x+s*52-13,y-4,26,8);rect(brass,x-4,y+s*52-13,8,26);
    }
  }
  // Steel roller vents and maintenance notes on recessed kiosks.
  for(let i=0;i<34;i++){
    const y=512+15*i;
    rect('#424748',0,y,1024,13);rect('#6d726c',0,y,1024,4);rect('#979980',0,y,1024,1);
  }
  for(const x of [22,96,916,990]){
    rect('#19262d',x,512,13,512);rect('#849390',x,512,3,512);
    for(let j=0;j<8;j++)circle(x+7,545+j*64,4,'#d2d6b6');
  }
  for(const [i,label] of ['營業時間','送貨入口','休息日'].entries()){
    c.save();c.translate(220+i*211,755+40*Math.sin(i*9));c.rotate((rand()-.5)*.24);
    rect([cream,brass,'#cbdddd'][i],-92,-104,184,239);
    text(label,0,-51,39,i===1?red:blue);rect(red,-73,-35,146,4);
    for(let j=0;j<6;j++)rect(blue,-68,-13+16*j,82+rand()*53,5);
    text(['07–18','06–10','星期一'][i],0,116,27,red);rect('#f2ecd68e',-46,-111,85,25);c.restore();
  }
  // Cast inspection hatch with curved rows of tread and lifting slots.
  rect('#434c51',1024,0,512,512);
  for(const [r,color] of [[249,'#161d24'],[239,'#656a68'],[230,'#172129'],[214,'#63686d'],[208,'#343e41']])
    circle(1280,256,r,color);
  for(let i=-7;i<=7;i++)for(let j=-7;j<=7;j++){
    if(i*i+j*j>50||i*i+j*j<8)continue;
    c.save();c.translate(1280+i*27,256+j*27);c.rotate((i+j)%2?-.74:.74);
    rect('#16272c',-11,-3,22,10);rect('#798384',-11,-5,22,6);c.restore();
  }
  circle(1280,256,78,'#1d2a30');circle(1280,256,73,'#556364');
  text('九龍',1280,260,55,'#273237');text('DRAIN',1280,292,23,'#b9bba4');
  for(const s of [-1,1])rect('#182328',1269,234+s*144,22,44);
  // Paper waybills for the wholesale market.
  for(let j=0;j<3;j++){
    const x=1024+(j?512:0),y=j===2?0:512;
    rect([cream,'#b8ddd4','#e2af71'][j],x,y,512,512);
    rect([blue,red,'#313740'][j],x+18,y+23,476,108);
    text(['鮮果批發','冷藏運輸','茶葉批發'][j],x+256,y+105,77,cream);
    text(['16    KL–09','02    KL–28','53    KL–13'][j],x+256,y+243,81,'#222534');
    rect(red,x+29,y+266,454,7);text(['鮮果  小心輕放','海產  保持低溫','乾貨  小心防潮'][j],x+256,y+336,51,blue);
    for(let k=0;k<81;k++)rect('#292526',x+50+5*k,y+373,1+rand()*4,72);
    text('KOWLOON   •   WHOLESALE MARKET',x+256,y+485,23,blue);
  }
  // Shutter variation and a ferry terminal mural beneath the bridge.
  c.drawImage(canvas,0,512,1024,512,0,1024,1024,512);
  for(let i=0;i<34;i++){
    const y=1024+15*i;
    rect('#283640',140,y,744,15);rect('#161b20',140,y,744,9);rect('#49585f',140,y+9,744,2);
  }
  for(const x of [133,506,874])rect('#697576',x,1024,18,512);
  rect('#182e35',1024,1024,1024,512);
  rect('#6bb3b5',1037,1037,998,486);
  circle(1750,1225,154,'#ffc365');
  for(let i=0;i<106;i++){
    const h=39+rand()*57+125*Math.pow(Math.sin(i*.083),4);
    rect(i%3?'#296170':blue,1037+i*9.4,1354-h,11,h);
  }
  rect('#204955',1037,1354,998,169);
  for(let j=0;j<60;j++)rect(j%4?'#468796':brass,1046+rand()*845,1357+rand()*149,18+rand()*118,3+rand()*4);
  c.fillStyle='#122630';c.fill(new Path2D('M1516 1337 Q1712 1361 1977 1318 L1934 1398 H1586 Z'));
  for(const [x,h] of [[1590,162],[1751,279],[1880,191]]){
    rect('#34261d',x,1345-h,6,h);
    for(let i=0;i<6;i++){
      const y=1345-h+i*h*.15,w=89+35*Math.sin(i*.61);
      rect(i%2?'#ce3921':'#e1522a',x-w*.39,y+6,w,h*.14);
    }
  }
  rect(red,1072,1080,422,378);
  text('九龍',1283,1271,169,cream);text('KOWLOON',1283,1350,71,cream);
  text('渡輪碼頭',1283,1422,52,brass);
  for(let j=0;j<58000;j++)rect(j%2?'#150e1428':'#fff8cf20',rand()*2048,rand()*1536,1+rand()*4,1+rand()*5);
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  const mat=new T.MeshStandardMaterial({name:'kowloon-enamel',map,vertexColors:true,metalness:.23,roughness:.58});
  return function print(batch,cell,pts,normal,shade=1){
    const [x,y,w]=[[0,0,1024],[0,512,1024],[1024,0,512],[1024,512,512],[1536,512,512],[1536,0,512],
      [0,1024,1024],[1024,1024,1024]][cell];
    const uv=[[0,1],[1,1],[1,0],[0,0]].map(([s,t])=>[(x+3+s*(w-6))/2048,1-(y+3+t*506)/1536]);
    batch.polygon(mat,pts,normal,shade,uv);
  };
}

function dressKowloonDistrict({T,kit:k,draw,high,cuboid:c,layout,sign,lamps,glow}){
  const print=kowloonStreetwork(T);
  const top=(m,x,y,z,w,h,d,shade)=>high.box(m,[x-w/2,y,z-d/2],[x+w/2,y+h,z+d/2],shade);
  // Cantilevered double-sided shop signs. Each pair of threaded stays is
  // tied back into the same bay as the steel spine, above the stall canvas.
  const signs=[
    ['@bowl/雲吞麵/WONTON NOODLES','pink',0xff1859],
    ['@tea/茶藝館/TEA HOUSE','cyan',0x0eeaff],
    ['@fish/鮮魚檔/FRESH FISH','amber',0xff8b31],
    ['@leaf/草藥舖/HERBALIST','mint',0x1bffae],
    ['@tea/冰室/CAFE','cyan',0x0eeaff],
  ];
  for(const [x,z,dir,y,w,index] of [
    [35.23,56.42,1,6.24,4.82,0],[57.47,61.4,-1,7.87,5.74,2],[35.23,70.78,1,6.56,4.25,1],
    [61.77,79.68,-1,8.43,5.3,3],[57.47,50.82,-1,10.12,5.25,4],
    [10.23,65.8,1,8.33,4.47,2],[27.77,58.4,-1,7.21,4.72,1],[27.77,78.1,-1,6.76,4.1,0],
    [7.23,30.9,1,12.14,4.8,1],[7.23,39.84,1,10.37,4.05,3],
    [55.77,12.31,-1,11.23,4.58,0],[24.23,89,1,8.65,4.35,3],[64.77,85.7,-1,7.25,4.12,0]]){
    const [label,tone,rgb]=signs[index],mat=sign(label,tone),h=w*.318;
    const X=x+dir*(w/2+1.65),tip=X+dir*(w/2-.17);
    top(k.iron,x,y-h*.5-.18,z,.21,h+2.44,.47);
    for(const s of [-1,1]){
      const Y=y+s*(h*.5+.08);
      top(k.steel,(tip+x)/2,Y-.052,z,Math.abs(x-tip)+.14,.104,.212);
      high.beam(k.iron,[x,y+h*.5+1.95,z+.12*s],[tip,y+h*.5,z+.12*s],.033);
      high.beam(k.iron,[x,y-h*.5,z+.086*s],[X-dir*w*.52,y+h*.48,z+.086*s],.065);
      kowloonBoard(high,k,mat,X,y,z+s*.113,0,s,w,h);
      glow(X,y,z+.153*s,rgb,w*.78);
    }
    top(k[tone==='mint'?'cyan':tone],X+dir*(w*.5+.055),y-h*.49,z,.023,h*.98,.136);
    lamps.push([X,y-.53,z,rgb,2.82,12.4]);
  }
  // The south entrance is a stepped theatre marquee. All trim below the
  // lintel sits outside the open five metres between the original jambs.
  const x0=44.5;
  for(const s of [-1,1]){
    const x=x0+s*2.83;
    c(k.stone,x,.35,82,.62,4.76,.64);
    for(const z of [81.636,82.364]){
      c(k.red,x,.37,z,.53,4.49,.09);
      for(const d of [-1,1]){
        c(k.yellow,x+d*.211,.44,z,.032,4.29,.113);
        c(k.iron,x+d*.211,.39,z,.081,.46,.13);
      }
      for(let i=0;i<4;i++){
        const Y=1.22+i*.749;
        const q=(u,v)=>[x+u,Y+v,z+(z>82?.054:-.054)];
        draw.polygon(k.yellow,[q(-.155,0),q(0,.25),q(.155,0),q(0,-.25)],[0,0,1]);
        c(k.amber,x,Y-.054,z,.086,.108,.128);
      }
    }
    for(const [l,r] of s<0?[[35.32,37.11],[40.98,41.29]]:[[47.77,48.39],[53.24,55.73]]){
      const X=(l+r)*.5;
      c(k.steel,X,.407,82.27,r-l,3.06,.066);
      for(let u=l+.1;u<r;u+=.173)c(k.iron,u,.43,82.321,.066,2.99,.052);
    }
    for(const [x,w] of s<0?[[38.6,6.45]]:[[51.64,8.42]]){
      c(k.green,x,3.51,82,w,.268,.72);
      c(k.yellow,x,3.495,82.365,w,.044,.049);
      c(k.red,x,.38,82.25,w,.248,.074);
      c(k.steel,x,.65,82.24,w,.04,.072);
    }
    for(const z of [81.69,82.31]){
      for(let j=0;j<4;j++){
        const X=x0+s*(3.15+j*.21);
        c(k.red,X,3.71,z,.194,1.43-j*.19,.235);
        c(k.amber,X,3.82,z,.038,1.16-j*.19,.272);
      }
    }
    lamps.push([x,3.43,82.77,0xff3816,1.72,7]);
    glow(x,3.77,82.52,0xff4519,1.55);
  }
  for(const [y,w,d,mat] of [[3.68,6.09,.89,k.red],[4.99,6.48,.95,k.red],[5.13,7,.82,k.green],[5.25,6.59,.71,k.steel]]){
    c(mat,x0,y,82,w,.124,d);
    c(k.yellow,x0,y+.108,82,w+.11,.032,d+.027);
  }
  for(const s of [-1,1]){
    for(let j=-15;j<=15;j++)c(k.amber,x0+j*.189,5.013,82+.49*s,.063,.067,.068);
    for(const j of [-1,1]){
      const a=[x0+3.28*j,5.28,82+s*.297],b=[x0+1.17*j,5.63,82+s*.297];
      high.beam(k.steel,a,b,.148);high.beam(k.cyan,[a[0],a[1]+.08,a[2]],[b[0],b[1]+.08,b[2]],.038);
    }
  }
  top(k.red,x0,5.24,82,2.28,.41,.64);top(k.yellow,x0,5.63,82,2.42,.079,.72);

  // Relief panels fitted to actual screening walls, on both approaches.
  // Omit the bay beneath each direction sign.
  for(const [id,fancy] of [['tram-board',true],['route-board',false],['parcel-office',false],
    ['kiosk',false],['dispatch-booth',true],['ticket-window',true],['south-35',true],['south-47',true],
    ['underpass-z0-40',false],['underpass-z0-48',false],['street-z0-10',false],['street-z0-21',false]]){
    const w=layout.walls.find(w=>w.id===id),{q,len}=kowloonFrame(w.a,w.b,draw);
    const d=w.depth/2,axis=w.a[0]===w.b[0],h=w.height;
    const south=id.startsWith('south'),service=id.startsWith('underpass')||id.startsWith('street');
    const n=Math.max(1,Math.round(len/2.28));
    for(const s of [-1,1]){
      if(service&&s>0)continue;
      const normal=axis?[s,0,0]:[0,0,-s];
      const panel=(l,r,Y,H,depth,cell)=>{
        const p=(u,v)=>q(s>0?l+r-u:u,v,s*(d+depth));
        print(draw,cell,[p(l,Y),p(r,Y),p(r,H),p(l,H)],normal,1.08);
        for(const v of [Y,H])draw.beam(k.steel,p(l,v),p(r,v),.051);
        for(const u of [l,r])draw.beam(k.iron,p(u,Y),p(u,H),.059);
      };
      if(id==='underpass-z0-48'){
        panel(.28,5.63,.72,3.17,.063,7);panel(5.93,7.78,.46,3.39,.049,6);
        continue;
      }
      if(id==='street-z0-10'){
        panel(.31,5.31,.67,2.91,.06,7);continue;
      }
      if(south&&s<0){
        const X=id==='south-35'?38.62:50.9;
        panel(X-w.a[0]-1.93,X-w.a[0]+1.93,.76,1.758,.061,0);
      }
      for(let i=0;i<n;i++){
        const l=.136+len*i/n,r=len*(i+1)/n-.136;
        if(south&&s<0)continue;
        const [x,,z]=q((l+r)*.5,0);
        const belowSign=id==='tram-board'&&s===1||id==='route-board'&&s===-1&&x>40.8||
          id==='parcel-office'&&s===-1&&x>15.4&&x<20.4||id==='kiosk'&&s===-1&&x>17.5&&x<22||
          id==='dispatch-booth'&&s===-1&&z<22.7;
        const Y=service||south?.46:.796,H=belowSign?(id==='tram-board'?1.21:.96):h-.24;
        const cell=fancy||belowSign?0:i===Math.floor(n/3)?1:6;
        if(H-Y>.4)panel(l,r,Y,H,.052,cell);
      }
      const bead=(v,m,off,width)=>draw.beam(m,q(.023,v,s*(d+off)),q(len-.023,v,s*(d+off)),width);
      bead(h-.125,k.iron,.038,.114);bead(h-.172,k.amber,.062,.018);
    }
  }
  // Round service hatches and packed consignments. All decals follow their
  // own floor or pallet. They stay off the routes' change of grade.
  for(const [x,z] of [[44.8,61],[42,77.3],[33.1,89.05],[54.82,84.56],[23.8,68.73],[17.25,58.13],[46.43,45.93]]){
    const at=r=>[[-r,r],[r,r],[r,-r],[-r,-r]].map(([u,v])=>[x+u,.009,z+v]);
    print(draw,2,at(.456),[0,1,0],2.61);
    for(const s of [-1,1])c(k.iron,x+s*.464,.005,z,.022,.004,.941);
  }
  for(const [i,p] of layout.props.filter(p=>p.kind==='tarp').entries()){
    const {position:[x,y,z],size:[w,h,d]}=p;
    for(const s of [-1,1]){
      const pos=(u,v)=>[x+s*u,y+v,z+s*(d/2-.019)];
      print(draw,3+i%3,[pos(-.224,h-.717),pos(.224,h-.691),pos(.224,h-.25),pos(-.224,h-.276)],[0,0,s],1.17);
      for(const v of [.42,.5])c(k.canvas,x,y+v,z+s*(d/2-.032),w-.142,.028,.038);
    }
  }
}

// Splash marks track each wall's own sloping grade. Each strip sits on the
// projecting stone, never in front of the gate or a playable opening.
function kowloonWicking({T,layout,draw}){
  const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=128;
  const c=canvas.getContext('2d');
  const edge=c.createLinearGradient(0,128,0,0);
  edge.addColorStop(0,'#03090de6');edge.addColorStop(.25,'#07191759');edge.addColorStop(1,'#14252200');
  c.fillStyle=edge;c.fillRect(0,0,1024,128);
  let seed=917;
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(let i=0;i<4200;i++){
    const x=rnd()*1024,y=128-rnd()**3*(62+21*Math.sin(x*Math.PI/128)+18*Math.cos(x*Math.PI/32));
    c.fillStyle=i%4?'#0e17231a':'#3126182a';
    c.fillRect(x,y,rnd()*5,rnd()*14);
  }
  const map=new T.CanvasTexture(canvas);map.wrapS=T.RepeatWrapping;map.anisotropy=4;
  const band=new T.MeshBasicMaterial({name:'kowloon-stone-splash',map,transparent:true,depthWrite:false});
  for(const w of layout.walls){
    const {q,len}=kowloonFrame(w.a,w.b,draw),x=w.a[0]+w.a[2],d=w.depth/2+.031;
    const orientation=w.inward&&w.inward[0]-w.inward[2];
    for(const s of orientation?[orientation]:[-1,1]){
      const along=w.a[0]===w.b[0];
      draw.polygon(band,[q(0,.002,d*s),q(len,.002,d*s),q(len,.345,d*s),q(0,.345,d*s)],
        along?[s,0,0]:[0,0,-s],1,[[x/4,0],[(x+len)/4,0],[(x+len)/4,1],[x/4,1]]);
    }
  }
}

export { dressKowloonDistrict, kowloonWicking };
