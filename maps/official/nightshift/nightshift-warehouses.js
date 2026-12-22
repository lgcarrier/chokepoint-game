import { matchMaterial } from '../../shared/industrial-materials.js';

// The working port uses Chokepoint's own metre-UV architectural finishes. The distant
// skyline shares these batches and charts with the buildings across the street.
const nightshiftDistrictFinishes = new WeakMap();
function nightshiftWarehouseFinishes(G) {
  if(nightshiftDistrictFinishes.has(G))return nightshiftDistrictFinishes.get(G);
  const T=G.THREE;
  const donor=name=>matchMaterial(G,name,false);
  const M={
    brick:donor('brick'), concrete:donor('concrete_dirty'), siding:donor('corrugated_roof'),
    steel:donor('steel_dark'), zinc:donor('steel_galv'), timber:donor('wood_dark'),
    paint:G.mats.get('paint_teal',{vertexColors:true}),
    snow:new T.MeshStandardMaterial({name:'district-roof-snow',color:0xc4d0d8,roughness:.97,vertexColors:true}),
    bulb:new T.MeshBasicMaterial({name:'district-frosted-amber',color:0xffcc8b,vertexColors:true})
  };
  const paper=document.createElement('canvas'),emission=document.createElement('canvas');
  paper.width=emission.width=2048;paper.height=emission.height=2048;
  const ctx=paper.getContext('2d'),light=emission.getContext('2d');
  light.fillStyle='#000';light.fillRect(0,0,2048,2048);
  const charts={};
  function region(key,x,y,w,h){
    charts[key]=[[x+2,y+h-2],[x+w-2,y+h-2],[x+w-2,y+2],[x+2,y+2]].map(([u,v])=>[u/2048,1-v/2048]);
  }
  const windowColors=[['#485d69','#66808b','#283c49'],['#293b48','#456178','#192a32'],
    ['#d5b383','#e9ce90','#826951'],['#dfc18c','#ffe1a0','#ad8965'],
    ['#8ea7a4','#bfd4c0','#637b77'],['#bd996e','#ddaf78','#655950'],
    ['#71868e','#a6bbc2','#384d5f'],['#8c9c9b','#c1c7ae','#556770']];
  for(let i=0;i<8;i++){
    const x=i*256,w=256,h=320;
    region('window'+i,x,0,w,h);
    const lit=i>=2&&i!==6,palette=windowColors[i];
    for(const [j,c] of [ctx,light].entries()){
      c.save();c.translate(x,0);
      const grad=c.createLinearGradient(22,0,194,h);
      const colors=j?(lit?palette:['#101923','#111b23','#080c13']):palette;
      grad.addColorStop(0,colors[1]);grad.addColorStop(.41,colors[0]);grad.addColorStop(1,colors[2]);
      c.fillStyle=grad;c.fillRect(0,0,w,h);
      if(lit){
        // Blinds, stacked file boxes and the shadow of the sill occlude the lit interior.
        c.fillStyle='rgba(34,43,44,.39)';c.fillRect(0,0,w,17+(i%3)*13);
        if(i%3===0){
          for(let k=0;k<9;k++){c.fillStyle='rgba(37,42,39,.43)';c.fillRect(0,37+k*17,256,4);}
        } else if(i%3===1){
          c.fillStyle='rgba(47,52,43,.48)';c.fillRect(0,198,69,122);c.fillRect(10,173,54,35);
          c.fillStyle='rgba(39,41,37,.52)';c.fillRect(176,236,80,84);c.fillRect(190,215,65,23);
        } else {
          c.fillStyle='rgba(50,48,41,.33)';c.fillRect(28,49,12,240);
          c.fillRect(119,36,9,260);c.fillRect(191,41,12,273);
        }
        c.fillStyle='rgba(39,45,44,.30)';c.fillRect(0,282,256,38);
      }else{
        c.fillStyle='rgba(19,33,41,.64)';
        c.beginPath();c.moveTo(0,238);c.lineTo(43,221);c.lineTo(82,226);c.lineTo(112,194);c.lineTo(130,210);c.lineTo(176,205);c.lineTo(176,179);c.lineTo(193,178);c.lineTo(201,208);c.lineTo(256,211);c.lineTo(256,320);c.lineTo(0,320);c.fill();
      }
      c.restore();
    }
  }
  // Oily steel glazing putty, wired safety glass and dirt settling at the lower
  // edge are visible from above. Even the occupied work bays emit little light
  // through these old panes compared to the clean vertical office windows.
  const roofGlass=[
    ['#475759','#293435','#070d0d'],['#637272','#354744','#101e1d'],
    ['#829998','#4b6465','#283f40'],['#93aaa0','#5f7770','#394c3e']
  ];
  for(let i=0;i<roofGlass.length;i++){
    const x=512*i,y=1832,w=512,h=208,colors=roofGlass[i];
    region('roofglass'+i,x,y,w,h);
    for(const [j,c] of [ctx,light].entries()){
      c.save();c.translate(x,y);
      const grad=c.createLinearGradient(0,0,53,h);
      grad.addColorStop(0,j?colors[2]:colors[0]);grad.addColorStop(.67,j?colors[2]:colors[1]);
      grad.addColorStop(1,j?'#090e0e':'#283534');c.fillStyle=grad;c.fillRect(0,0,w,h);
      for(let k=0;k<24;k++){
        c.fillStyle='rgba(27,33,30,.20)';
        c.fillRect((k*127+i*47)%w,0,2+(k*11)%7,13+(k*43+i*19)%137);
      }
      c.fillStyle='#28322f';c.fillRect(0,0,10,h);c.fillRect(w-10,0,10,h);c.fillRect(0,0,w,9);
      c.fillRect(0,h-12,w,12);c.fillRect(w*.50-3,0,6,h);c.fillRect(0,h*.52,w,5);
      c.restore();
    }
  }
  const signs={
    fabrication:[['ATELIERS DU BASSIN','BASIN IRONWORKS'],['MÉCANIQUE LAVOIE','MARINE REPAIRS']],
    coldstore:[['ENTREPÔT FRIGORIFIQUE','COLD STORAGE'],['FRIGORIFIQUE Nº 4','QUAYSIDE COLD STORES']],
    bonded:[['MAGASINS DE TRANSIT','BONDED WAREHOUSE'],['ENTREPÔT DES DOUANES','IN-BOND GOODS']],
    tenement:[['ÉPICERIE DU PORT','SHIP PROVISIONS'],['IMPRIMERIE DU QUAI','HARBOUR PRINTING']],
    chandlery:[['ACCASTILLAGE','SHIP CHANDLERS'],['COMPTOIR MARITIME','MARINE SUPPLIES']],
    depot:[['MESSAGERIES DU PORT','FREIGHT & EXPRESS'],['TRANSIT DU BASSIN','CARTAGE & STORAGE']]
  };
  let cell=0,seed=7473;
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(const [type,variants] of Object.entries(signs))for(let n=0;n<variants.length;n++){
    const [fr,en]=variants[n],x=(cell%2)*1024,y=350+Math.floor(cell/2)*244;
    const ghost=type==='bonded'||type==='fabrication';
    region(type+n,x,y,1024,230);
    ctx.save();ctx.translate(x,y);
    ctx.fillStyle=ghost?'#c4bca6':type==='coldstore'?'#3d646a':type==='tenement'?'#655144':'#315453';
    ctx.fillRect(0,0,1024,230);
    ctx.fillStyle=ghost?'#3d423b':'#dfd0a9';ctx.fillRect(12,10,1000,4);ctx.fillRect(12,214,1000,4);
    ctx.textAlign='center';ctx.fillStyle=ghost?'#353d3b':'#f2e5bc';ctx.font='bold 80px Georgia, serif';
    ctx.fillText(fr,512,109,954);
    ctx.fillStyle=ghost?'#49534d':'#d2c8ac';ctx.font='bold 42px sans-serif';ctx.fillText(en,512,172,951);
    // Scuffs interrupt the ink locally while retaining every letter at player distance.
    for(let k=0;k<950;k++){ctx.fillStyle=k%2?'rgba(49,55,51,.055)':'rgba(225,222,202,.085)';ctx.fillRect(rnd()*1024,rnd()*230,2+rnd()*12,1+rnd()*2);}
    ctx.restore();
    light.fillStyle=ghost?'#231e14':'#30271b';light.fillRect(x,y,1024,230);
    cell++;
  }
  for(const [key,c] of [['map',paper],['emissiveMap',emission]]){
    const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;
    M[key]=tex;
  }
  M.atlas=new T.MeshStandardMaterial({name:'district-signs-and-window-interiors',map:M.map,emissiveMap:M.emissiveMap,
    emissive:0xffffff,emissiveIntensity:.88,roughness:.68,vertexColors:true});
  const wash=document.createElement('canvas');wash.width=128;wash.height=128;
  const wc=wash.getContext('2d'),pixels=wc.createImageData(128,128);
  for(let row=0;row<128;row++)for(let col=0;col<128;col++){
    const k=(row*128+col)*4,down=row/127,side=(col-63.5)/63.5;
    const cone=Math.exp(-side*side/(.018+.54*down*down));
    pixels.data[k]=238;pixels.data[k+1]=182;pixels.data[k+2]=122;
    pixels.data[k+3]=Math.round(36*cone*(1-down)**1.7);
  }
  wc.putImageData(pixels,0,0);
  const pool=new T.CanvasTexture(wash);pool.colorSpace=T.SRGBColorSpace;
  M.wallWash=new T.MeshBasicMaterial({name:'district-door-light-spill',map:pool,transparent:true,depthWrite:false,
    blending:T.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-1,vertexColors:true});
  M.charts=charts;nightshiftDistrictFinishes.set(G,M);return M;
}

function createNightshiftBuildings(G,draw) {
  const M=nightshiftWarehouseFinishes(G);
  const dirs={north:[0,-1],south:[0,1],west:[-1,0],east:[1,0]};
  const stats={buildings:0,windows:0,litPanes:0,signs:0,loadingBays:0,types:{}};
  function building({type,x,z,y=0,w,d,h,front='south',seed=0,detail='near'}) {
    const [nx,nz]=dirs[front],near=detail==='near',far=detail==='far';
    const span=nx?d:w,depth=nx?w:d;
    // In local space U increases to the observer's right and V toward the street.
    const at=(u,v,up)=>[x+nz*u+nx*v,y+up,z-nx*u+nz*v];
    function cub(mat,u0,h0,v0,u1,h1,v1,shade=1,top) {
      const a=at(u0,v0,h0),b=at(u1,v1,h1);
      draw.box(mat,Math.min(a[0],b[0]),a[1],Math.min(a[2],b[2]),Math.max(a[0],b[0]),b[1],Math.max(a[2],b[2]),{shade,top});
    }
    function roofFace(mat,points,normal,shade=1,uv){
      draw.face(mat,points.map(([u,hh,v])=>at(u,v,hh)),[nz*normal[0]+nx*normal[2],normal[1],-nx*normal[0]+nz*normal[2]],shade,uv);
    }
    function wall(side){
      const [ax,az]=side==='front'?[nx,nz]:side==='rear'?[-nx,-nz]:side==='right'?[nz,-nx]:[-nz,nx];
      const length=ax?d:w,halfDepth=(ax?w:d)*.5;
      const px=x+ax*halfDepth,pz=z+az*halfDepth;
      const point=(u,hh,v)=>[px+az*u+ax*v,y+hh,pz-ax*u+az*v];
      function box(mat,u,hh,width,height,from,to,shade=1){
        const a=point(u-width/2,hh,from),b=point(u+width/2,hh+height,to);
        draw.box(mat,Math.min(a[0],b[0]),a[1],Math.min(a[2],b[2]),Math.max(a[0],b[0]),b[1],Math.max(a[2],b[2]),{shade});
      }
      function sheet(mat,u,hh,width,height,v,uv,shade=1) {
        const q=[[-.5,0],[.5,0],[.5,1],[-.5,1]].map(([du,dy])=>point(u+du*width,hh+dy*height,v));
        draw.face(mat,q,[ax,0,az],shade,uv);
      }
      return {ax,az,length,point,box,sheet,side};
    }
    function sample(a,b=0){const h=Math.sin((seed+1)*27.13+a*87.31+b*41.7)*3149.23;return h-Math.floor(h);}
    function glazing(f,u,base,width,height,bays,code,isShop=false){
      const reveal=far?.09:.16,paneCount=Math.max(1,bays);
      if(far)f.sheet(M.steel,u,base,width,height,reveal,null,.76);
      else f.box(M.steel,u,base,width,height,.012,reveal,.78);
      const mull=far?.08:.086,bayWidth=(width-.16)/paneCount;
      const sideCode={front:0,rear:17,left:38,right:54}[f.side];
      const occupancy=.11+.30*sample(75+sideCode)+(isShop?.18:0);
      const occupied=sample(code+137,sideCode)<occupancy;
      for(let bay=0;bay<paneCount;bay++){
        const ux=u-width*.5+.08+(bay+.5)*bayWidth,random=sample(code+sideCode,bay+15);
        const on=occupied?(random>.14):(random>.975);
        const choice=on?[2,4,5,7,3][Math.floor(sample(code+83,bay+sideCode)*5)]:(random<.50?1:random<.92?0:6);
        f.sheet(M.atlas,ux,base+.09,bayWidth-mull,height-.18,reveal+.026,M.charts['window'+choice],.97);
        stats.windows++;if(choice>1&&choice!==6)stats.litPanes++;
      }
      if(!far){
        const transom=base+height*(isShop?.77:.58);
        f.box(M.steel,u,transom,width-.13,.075,reveal+.025,reveal+.086,.88);
        if(height>1.75&&!isShop)
          f.box(M.steel,u,base+height*.85,width-.13,.048,reveal+.025,reveal+.072,.80);
      }
      if(!far)f.box(M.concrete,u,base-.12,width+.19,.13,0,reveal+.13);
    }
    function sign(f,key,u,base,width,height){
      f.box(M.steel,u,base-.055,width+.12,height+.10,.14,.27,.78);
      f.sheet(M.atlas,u,base,width,height,.31,M.charts[key]);
      stats.signs++;
    }
    function hatch(f,u,ww,hh,loading=true){
      const floor=loading?.85:.07;
      f.box(M.concrete,u,0,ww+.58,hh+floor+.20,.03,.20,.89);
      f.box(M.steel,u,floor,ww+.14,hh+.04,.205,.27,.71);
      f.box(loading?M.siding:M.timber,u,floor+.06,ww-.15,hh-.12,.275,.35,loading?.76:.85);
      if(!far){
        if(loading){
          for(let yy=floor+.20;yy<floor+hh-.13;yy+=.29)
            f.sheet(M.steel,u,yy,ww-.22,.026,.36,null,.79);
          for(const edge of [-1,1])f.box(M.zinc,u+edge*(ww*.5-.045),floor,.12,hh,.34,.42);
          const dockDepth=near?1.32:.79;
          f.box(M.concrete,u,.06,ww+1.15,.77,.04,dockDepth,.82);
          for(const edge of [-1,1])f.box(M.steel,u+edge*(ww*.37),.42,.36,.37,dockDepth,dockDepth+.125,.66);
        } else f.box(M.zinc,u+ww*.26,.94,.15,.047,.34,.44);
      }
      if(loading)stats.loadingBays++;
    }
    function canopy(f,u,hh,ww,proj){
      f.box(M.steel,u,hh-.11,ww,.13,0,proj,.76);
      f.box(M.zinc,u,hh+.02,ww+.15,.085,-.03,proj+.035,.90);
      for(const side of [-1,1]){
        const end=u+side*ww*.37;
        draw.beam(M.steel,f.point(end,hh+.72,.07),f.point(end,hh+.035,proj*.84),.034,.034);
      }
      if(near)f.box(M.bulb,u,hh-.15,Math.min(1.2,ww*.27),.048,proj*.55,proj*.68);
    }
    const f=wall('front'),rear=wall('rear'),right=wall('right'),left=wall('left');
    const variant=Math.floor(sample(7)*2),commercial=type==='chandlery'||type==='tenement';
    const brick=type==='bonded'||type==='tenement'||type==='fabrication';
    const body=brick?M.brick:type==='coldstore'?M.concrete:type==='depot'?M.siding:M.timber;
    const x0=-span/2,x1=span/2,z0=-depth/2,z1=depth/2;
    cub(body,x0,0,z0,x1,h,z1,.86+.13*sample(1));
    cub(M.concrete,x0-.10,0,z0-.10,x1+.10,.51,z1+.10,.79);
    cub(M.zinc,x0-.16,h-.20,z0-.16,x1+.16,h+.015,z1+.16,.86);
    for(const a of [f,left,right,rear]){
      const principal=a===f;
      if(far&&!principal&&a===rear)continue;
      if(!far&&((type==='coldstore'&&variant===0)||type==='depot'))
        a.sheet(M.paint,0,.53,a.length-.21,h*(type==='depot'?.54:.34),.026,null,.73);
      const len=a.length,num=Math.max(1,Math.round(len/(commercial?5.30:6.3))),step=len/num;
      if(!far||principal)for(let i=0;i<=num;i++){
        const pos=Math.max(-len/2+.15,Math.min(len/2-.15,(i-num/2)*step));
        const thick=type==='coldstore'?.10:brick?.38:.21;
        a.box(brick?M.concrete:M.zinc,pos,.43,thick,h-.53,.01,brick?.19:.095,brick?.86:.92);
        if(near&&brick)a.box(M.concrete,pos,.43,thick+.26,.42,.03,.245,.81);
      }
      if(type==='coldstore'&&!far){
        for(let u=-len/2+.8;u<len/2;u+=1.25)a.box(M.zinc,u,.52,.034,h-.76,.012,.06,.85);
      }
      const maxFloor=commercial?Math.min(17,Math.max(1,Math.round((h-3.15)/3.1))):1;
      for(let i=0;i<num;i++){
        const u=-len/2+(i+.5)*step;
        if(principal&&commercial){
          const ww=Math.min(3.95,step*.75);
          if(i%3===1 || num===1)hatch(a,u,Math.min(1.72,ww),2.68,false);
          else glazing(a,u,.64,ww,2.11,far?1:3,93+i,true);
        }
        if(commercial&&h>=5.4){
          const dy=(h-3.35)/maxFloor;
          for(let floor=0;floor<maxFloor;floor++){
            const yy=3.46+dy*floor;
            if(yy+1.1>=h-.12)continue;
            const ww=Math.min(step*.61,2.33),wh=Math.min(1.68,h-yy-.32);
            glazing(a,u,yy,ww,wh,far?1:2,14+i+floor*8+(principal?0:28));
          }
        } else if(!commercial){
          const loadingBay=principal&&((type==='coldstore'&&i%2===0)||((type==='bonded'||type==='depot')&&i%3===1)||(type==='fabrication'&&i===Math.floor(num/2)));
          if(loadingBay){
            const ww=Math.min(step*.78,4.1),hh=Math.min(h*.53,4.0);
            hatch(a,u,ww,hh);
            if(!far)canopy(a,u,hh+1.03,ww+.68,type==='coldstore'?1.50:1.05);
          }
          if(type==='bonded'&&h>17){
            for(let upper=7.4;upper<h-2.3;upper+=3.45)
              glazing(a,u,upper,Math.min(step*.64,3.2),1.45,far?1:2,i+Math.round(upper)*4+(principal?31:71));
          } else if(type!=='coldstore'||(i+(principal?0:1))%3===0){
            const base=h*(type==='bonded'?.66:.70),wh=Math.min(h-base-.52,type==='fabrication'?2.04:1.60);
            if(wh>.42)glazing(a,u,base,Math.min(step*.72,4.4),wh,far?2:3,i+(principal?0:32));
          }
        }
      }
    }
    if(type==='bonded'&&!far){
      // A trolley track, diagonally braced plank door and high lifting beam
      // distinguish the masonry transit store from a modern roller-door shed.
      const count=Math.max(1,Math.round(span/6.3)),step=span/count,bay=count>1?1:0;
      const u=-span/2+(bay+.5)*step,ww=Math.min(step*.76,4.05),HH=Math.min(h*.53,4);
      f.box(M.timber,u,.95,ww-.07,HH-.15,.345,.39,.92);
      for(const side of [-1,1]){
        f.box(M.steel,u+side*ww*.455,.96,.10,HH-.13,.39,.42,.82);
        draw.beam(M.zinc,f.point(u+side*.03,1.04,.421),f.point(u+side*ww*.43,.85+HH-.12,.421),.049,.04);
      }
      f.box(M.steel,u,.88+HH,ww+.5,.11,.28,.51);
      if(near){
        draw.beam(M.timber,f.point(u,HH+2.12,.04),f.point(u,HH+2.12,1.35),.11,.13);
        draw.beam(M.steel,f.point(u,HH+2.64,.06),f.point(u,HH+2.14,1.21),.035,.035);
        draw.beam(M.steel,f.point(u,HH+1.66,1.15),f.point(u,HH+2.06,1.15),.026,.026);
      }
    }
    if(type==='tenement'&&!far&&h>=8){
      // Exterior steel escape landings and sloping stringers read on the
      // commercial end wall above shop height. Their silhouette is built in 3D.
      const a=right,storeys=Math.min(4,Math.floor((h-1)/3.15));
      for(let j=1;j<=storeys;j++){
        const hh=3.06*j,atU=j%2?-.76:1.00;
        a.box(M.steel,atU,hh,2.20,.14,.13,1.16,.78);
        a.box(M.steel,atU,hh+.98,2.21,.063,1.08,1.15);
        for(let jj=0;jj<6;jj++)a.box(M.steel,atU-1.05+jj*.42,hh+.14,.042,.86,1.08,1.14);
        if(j>1){
          const to=j%2?1.00:-.76;
          for(const off of [.38,.94]){
            draw.beam(M.steel,a.point(atU,hh+.02,off),a.point(to,hh-2.94,off),.037,.045);
            draw.beam(M.steel,a.point(atU,hh+.85,off),a.point(to,hh-2.11,off),.026,.026);
          }
          if(near)for(let k=1;k<10;k++)a.box(M.steel,atU+(to-atU)*k/10,hh-2.97*k/10,.18,.064,.33,1.01);
        }
      }
    }
    if(type==='coldstore'&&!far){
      const a=right;for(let i=0;i<2;i++){
        const u=-a.length*.32+i*.31;
        draw.beam(M.zinc,a.point(u,1.12,.32),a.point(u,h+.54,.32),.128,.128,8);
        draw.beam(M.zinc,a.point(u,h+.54,.32),a.point(u,h+.54,-1.45),.128,.128,8);
        if(near)a.box(M.steel,u,1.07,.37,.13,.05,.54);
      }
    }
    if(!far){
      const sourceU=span*.32,sy=Math.min(h-.95,4.92);
      f.box(M.steel,sourceU,sy,.46,.36,.03,.43,.73);
      f.box(M.bulb,sourceU,sy-.025,.34,.095,.10,.42);
      f.sheet(M.wallWash,sourceU,.56,5.15,sy-.56,.29,[[0,0],[1,0],[1,1],[0,1]]);
    }
    if(commercial){
      // Shop fascias and boxed pilasters break the long street wall into addresses.
      const units=Math.max(1,Math.round(span/10));
      for(let i=0;i<units;i++){
        const u=-span/2+(i+.5)*span/units,ww=span/units*.89;
        if(h>3.95)sign(f,type+((variant+i)%2),u,2.92,ww,.66);
        if(!far)canopy(f,u,2.70,ww,.93);
      }
    }else{
      const ww=Math.min(span*.48,11.4),signH=Math.max(.72,Math.min(1.72,ww*.16));
      // A painted fascia crosses the middle bays below the high ribbon of windows.
      sign(f,type+variant,-span*.17,Math.min(h*.50,h-signH-.47),ww,signH);
    }
    function rooftopUnit(u,v,ww,dd,hh){
      cub(M.steel,u-ww*.5,h+.03,v-dd*.5,u+ww*.5,h+.16,v+dd*.5,.77);
      cub(M.zinc,u-ww*.49,h+.16,v-dd*.49,u+ww*.49,h+hh,v+dd*.49,.87);
      if(!far){
        for(let i=0;i<3;i++)cub(M.steel,u-ww*.43,h+.24+i*.13,v+dd*.49,u+ww*.43,h+.285+i*.13,v+dd*.49+.03,.68);
      }
      if(type==='coldstore'){
        const [cx,cy,cz]=at(u,v,h+hh+.018),r=Math.min(ww,dd)*.31;
        draw.lathe(M.steel,cx,cy,cz,[[0,r],[.12,r],[.14,r*.92]],far?8:12);
        if(!far)for(let j=0;j<4;j++){
          const a=j*Math.PI/4,dx=Math.cos(a)*r*.87,dz=Math.sin(a)*r*.87;
          draw.beam(M.zinc,[cx-dx,cy+.147,cz-dz],[cx+dx,cy+.147,cz+dz],.023,.018);
        }
      }
    }
    if(type==='fabrication'){
      // Asymmetric industrial north lights: a long weathered slope and a steep glazed return.
      const teeth=Math.max(2,Math.round(depth/6)),pitch=depth/teeth,rise=Math.min(2.65,pitch*.39);
      for(let i=0;i<teeth;i++){
        const a=z0+i*pitch,b=a+pitch*.76,c=a+pitch,base=h+.035;
        roofFace(M.siding,[[x0,base,a],[x1,base,a],[x1,base+rise,b],[x0,base+rise,b]],[0,1,-.4],.90);
        const bays=Math.max(2,Math.round(span/2.65)),bayWidth=span/bays;
        const activeRow=sample(i+54,19)>.55;
        for(let j=0;j<bays;j++){
          const u=x0+j*bayWidth,r=sample(i+54,Math.floor(j/2)+47);
          const choice=activeRow?(r>.73?3:r>.38?2:1):(r>.72?1:0);
          roofFace(M.atlas,[[u,base,c],[u+bayWidth,base,c],[u+bayWidth,base+rise,b],[u,base+rise,b]],
            [0,1,.85],.81,M.charts['roofglass'+choice]);
        }
        for(const side of [-1,1]){
          const u=side*span/2;roofFace(M.brick,[[u,base,a],[u,base+rise,b],[u,base,c]],[side,0,0],.84);
        }
        if(!far)for(let j=1;j<bays;j++){
          const xx=x0+j*bayWidth;
          draw.beam(M.steel,at(xx,b,base+rise+.025),at(xx,c,base+.025),.059,.045);
        }
        cub(M.zinc,x0-.07,base+rise-.035,b-.06,x1+.07,base+rise+.07,b+.06,.92);
      }
      const [xx,yy,zz]=at(x1-.99,z0+1.75,h+.05);
      draw.lathe(M.steel,xx,yy,zz,[[0,.49],[2.5,.39],[2.56,.49],[2.76,.49],[2.81,.37]],10);
    }else if(type==='depot'||type==='chandlery'){
      const rise=Math.min(3.65,depth*.17),ridge=type==='depot'?-.09*depth:0;
      for(const side of [-1,1]){
        const end=side*(depth*.5+.29),uu=span*.5+.30;
        roofFace(M.siding,[[-uu,h+.03,end],[uu,h+.03,end],[uu,h+rise,ridge],[-uu,h+rise,ridge]],[0,1,side*.42],.91);
        const u=side*span*.5;roofFace(body,[[u,h,z0],[u,h+rise,ridge],[u,h,z1]],[side,0,0],.89);
      }
      cub(M.zinc,x0-.32,h+rise-.04,ridge-.09,x1+.32,h+rise+.06,ridge+.09);
      if(near&&span>14)for(let i=0;i<2;i++){
        const u=(i-.5)*Math.min(8,span*.35),v=-depth*.15,r=rise*(1-Math.abs(v-ridge)/(ridge-z0));
        const [xx,yy,zz]=at(u,v,h+r);
        draw.lathe(M.zinc,xx,yy,zz,[[0,.28],[.55,.28],[.68,.43],[.81,.39],[.86,.12]],10);
      }
    }else{
      // Raised lip, snow-covered roof, HVAC curb and setback form a readable roofline.
      cub(M.snow,x0+.035,h+.019,z0+.035,x1-.035,h+.045,z1-.035,.83);
      for(const side of [-1,1]){
        cub(M.concrete,x0,h,side*depth*.5-.12,x1,h+.42,side*depth*.5+.12,.84);
        cub(M.concrete,side*span*.5-.12,h,z0,side*span*.5+.12,h+.42,z1,.84);
        cub(M.zinc,x0-.14,h+.42,side*depth*.5-.19,x1+.14,h+.49,side*depth*.5+.19);
      }
      if(type==='bonded'){
        const ww=Math.min(9,span*.37);
        cub(M.brick,-ww/2,h+.12,z1-.20,ww/2,h+.96,z1+.13);
        cub(M.concrete,-ww*.32,h+.73,z1-.19,ww*.32,h+1.57,z1+.15);
        cub(M.zinc,-ww*.34,h+1.56,z1-.25,ww*.34,h+1.68,z1+.21);
      }
      const n=type==='coldstore'?Math.max(2,Math.min(5,Math.floor(span/6))):1;
      for(let i=0;i<n;i++)rooftopUnit(n===1?span*.17:(i-(n-1)/2)*Math.min(5.5,span/(n+1)),depth*-.12,
        Math.min(3.2,span/(n+1)*.78),Math.min(2.15,depth*.32),type==='coldstore'?1.12:.95);
      if(type==='tenement'){
        for(const end of [-1,1]){
          const u=end*span*.40;
          cub(M.brick,u-.44,h+.03,z0+1.05,u+.44,h+1.70,z0+1.87);
          cub(M.concrete,u-.53,h+1.70,z0+.98,u+.53,h+1.87,z0+1.94);
        }
      }
    }
    if(!far){
      for(const a of [left,right]){
        const atEdge=-a.length*.5+.42,hh=h-.36;
        draw.beam(M.zinc,a.point(atEdge,.32,.22),a.point(atEdge,hh,.22),.077,.077,6);
        if(near)for(let yy=1.15;yy<h-1;yy+=2.3)a.box(M.steel,atEdge,yy,.22,.075,.02,.30);
      }
    }
    stats.buildings++;stats.types[type]=(stats.types[type]||0)+1;
  }
  return {building,stats};
}

export { createNightshiftBuildings };
