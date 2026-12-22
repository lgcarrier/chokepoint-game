import { basiliqueOrnaments, basiliquePortal } from '../../shared/basilique-ornaments.js';
import { basiliqueAtelier } from '../../shared/basilique-atelier.js';
import { quebecFixtures, quebecProps } from '../../shared/basilique-art.js';

// Leaded lancets with a rose, three striated lights and a gilded border.
// Use one atlas for the lit nave bays, echoed in the distant drum windows.
function basiliqueGlass(T){
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=1024;
  const c=canvas.getContext('2d'),tau=Math.PI*2;
  c.fillStyle='#102732';c.fillRect(0,0,512,1024);
  function ellipse(x,y,w,h,a,color,line=5){
    c.beginPath();c.ellipse(x,y,w,h,a,0,tau);c.fillStyle=color;c.fill();
    c.strokeStyle='#161f2c';c.lineWidth=line;c.stroke();
  }
  for(let i=0;i<3;i++)for(let j=0;j<22;j++)for(let m=0;m<3;m++){
    const x=44+148*i+m*49,y=371+33*j;
    c.fillStyle=['#2f527b','#315e70','#5ba2ac','#a7beb0','#669698','#295685'][(i*31+j*17+m*3)%6];
    c.fillRect(x,y,47,31);
  }
  for(let i=0;i<3;i++){
    const x=108+i*148;
    for(const d of [-1,1]){
      c.fillStyle='#d9a858';c.fillRect(x+d*66-3,396,7,628);
      c.fillStyle='#18252b';c.fillRect(x+d*72-3,396,9,628);
    }
    for(let j=0;j<4;j++){
      const y=499+j*148;
      ellipse(x,y,56,69,0,'#edbd68');ellipse(x,y,47,62,0,i===1?'#b75336':'#386285');
      for(let l=0;l<4;l++)ellipse(x+19*Math.cos(l*tau/4),y+24*Math.sin(l*tau/4),19,14,l*tau/4,'#fbda91',3);
      ellipse(x,y,13,14,0,'#bc5426');
    }
  }
  ellipse(256,250,245,245,0,'#d0a254');ellipse(256,250,222,222,0,'#234877');
  for(let i=0;i<16;i++){
    const a=i*tau/16;
    ellipse(256+135*Math.cos(a),250+135*Math.sin(a),84,29,a,i%2?'#ba4f3c':'#83aeba');
    ellipse(256+141*Math.cos(a),250+141*Math.sin(a),55,13,a,'#ffc76e',3);
  }
  ellipse(256,250,69,69,0,'#edc287');ellipse(256,250,43,43,0,'#c76531');
  // Tracery, jewelled perimeter and fired streaks in the leaded lights.
  for(let i=0;i<64;i++){
    const a=i*tau/64;
    ellipse(256+234*Math.cos(a),250+234*Math.sin(a),8,8,0,i%2?'#a13c32':'#78cec1',3);
    if(i%4===2)ellipse(256+161*Math.cos(a),250+161*Math.sin(a),41,11,a,'#ebdb96',4);
  }
  for(let j=0;j<12;j++){
    const a=j*tau/12;
    ellipse(256+38*Math.cos(a),250+38*Math.sin(a),20,8,a,'#79bbb1',3);
  }
  for(let i=0;i<3;i++)for(let j=0;j<4;j++){
    const x=108+i*148,y=499+j*148;
    for(let t=0;t<16;t++){
      const a=t*tau/16;
      ellipse(x+51*Math.cos(a),y+65*Math.sin(a),4,5,a,t%2?'#d17542':'#a8d9cd',2);
    }
  }
  for(let j=0;j<8000;j++){
    c.fillStyle=j%2?'#ffe5a81f':'#092a4b26';
    c.fillRect(256+256*Math.sin(417*j),512+512*Math.sin(12.194*j),3,5+9*Math.cos(j));
  }
  const pixels=c.getImageData(0,0,512,1024);
  for(let i=0;i<pixels.data.length;i+=4){
    const shade=.83+.24*Math.sin(i*231.98)**2;
    for(let j=0;j<3;j++)pixels.data[i+j]*=shade;
  }
  c.putImageData(pixels,0,0);
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  return new T.MeshStandardMaterial({name:'basilique-leadlight',map,emissiveMap:map,emissive:0xffffff,
    emissiveIntensity:.55+.28*window.CZBasiliqueClimate.daylight,metalness:.13,roughness:.3,side:T.DoubleSide});
}

function basiliqueArchitecture(G,layout,kit){
  const {T,k,draw,lids,cub,lathe,note,frame,lamp,beaconSites}=kit;
  const {PI,sin,cos}=Math,tau=2*PI,up=[0,1,0],down=[0,-1,0],south=[0,0,1];
  const {beam,box,polygon}=draw;
  const granite=k.limestone,trim=k.marble,iron=k.iron,gold=k.brass,copper=kit.copper,glass=basiliqueGlass(T);
  k.leadlight=glass;
  const dusk=1-window.CZBasiliqueClimate.daylight;
  copper.emissive.setHex(0x427468);copper.emissiveIntensity=dusk*.44;
  const aisleGlass=glass.clone();aisleGlass.name='basilique-aisle-glass';
  aisleGlass.emissive.setHex(0x92b4d2);aisleGlass.color.setHex(0xadcbe7);
  const add=(a,b)=>a.map((v,i)=>v+b[i]),lift=(a,h)=>add(a,[0,h,0]);
  // Local plane with U horizontal, V vertical and D towards the viewer.
  const elevation=(x,y,z,dx=1,dz=0)=>(u,v,d=0)=>[x+dx*u-dz*d,y+v,z+dz*u+dx*d];
  function arch(q,r,spring,rise,band,d,m=granite,batch=draw){
    const n=(Math.max(11,Math.round(r*5))|1);
    const point=(t,e,b)=>q((r+e)*cos(t),spring+(rise+e)*sin(t),b);
    const normal=q(0,0,1).map((v,i)=>v-q(0,0,0)[i]);
    for(let j=0;j<n;j++){
      const a=j*PI/n+.002,b=(j+1)*PI/n-.002,key=j===(n-1)/2;
      const e=band*(key?1.3:1),f=d*(key?1.29:1),s=.78+.22*cos(16.8*j)**2;
      batch.polygon(m,[point(a,0,f),point(b,0,f),point(b,e,f),point(a,e,f)],normal,s);
      batch.polygon(m,[point(a,0,0),point(b,0,0),point(b,0,f),point(a,0,f)],down,s*.76);
      batch.polygon(m,[point(a,e,0),point(b,e,0),point(b,e,f),point(a,e,f)],up,s);
      batch.beam(trim,point(a,e,f),point(b,e,f),.047,.042);
    }
  }
  function windowBay(q,r,h,lit=false,batch=draw){
    const normal=q(0,0,1).map((v,i)=>v-q(0,0,0)[i]),spring=h-r;
    const plate=lit?(h>9?glass:aisleGlass):k.panes;
    const points=[q(-r,0,.018),q(r,0,.018)],uv=[[0,0],[1,0]];
    for(let i=0;i<=24;i++){
      const a=PI*i/24;
      points.push(q(r*cos(a),spring+r*sin(a),.018));uv.push([.5+.5*cos(a),(spring+r*sin(a))/h]);
    }
    batch.polygon(plate,points,normal,.93,uv);
    const band=Math.min(.28,.22*r);
    const cut=h>3.5?k.ochreStone:trim;
    arch(q,r,spring,r,band,.14,cut,batch);
    if(h>3.5){
      const pt=i=>q((r+.04)*cos(i*PI/20),spring+(r+.04)*sin(i*PI/20),.17);
      for(let i=0;i<20;i++)batch.beam(gold,pt(i),pt(i+1),.055);
      for(const s of [-1,1])batch.beam(gold,q(s*(r+.04),0,.17),q(s*(r+.04),spring,.17),.055);
      batch.beam(k.stoneGreen,q(-r-band-.14,-.117,.112),q(r+band+.14,-.117,.112),.405,.106);
    }
    for(const s of [-1,1]){
      batch.beam(cut,q(s*(r+band/2),0,.074),q(s*(r+band/2),spring,.074),band,.15);
      batch.beam(trim,q(s*r,0,.142),q(s*r,spring,.142),.054);
    }
    batch.beam(granite,q(-r-band-.08,0,.09),q(r+band+.08,0,.09),.31,.15);
    for(const t of [-.32,.32])batch.beam(iron,q(t*r,0,.04),q(t*r,spring+r*.95,.04),.046);
    for(let i=1;i<=4;i++)batch.beam(iron,q(-r,spring*i/4,.05),q(r,spring*i/4,.05),.041);
    note(lit?'leaded-window':'arcade-window');
  }
  for(const portal of layout.portals){
    const {axis,plane,center,width,height,rise,depth,y,id}=portal;
    const r=width/2,band=.29,spring=height-rise;
    const batch=id==='nave-south'?lids:draw;
    for(const s of [-1,1]){
      const q=axis==='x'?elevation(plane+s*depth/2,y,center,0,-s):elevation(center,y,plane+s*depth/2,s);
      basiliquePortal(portal,q,k,batch,note);
      for(const t of [-1,1]){
        const u=t*(r+band/2);
        batch.beam(granite,q(u,.35,.08),q(u,spring,.08),band,.146);
        batch.beam(trim,q(u,spring-.16,.096),q(u,spring,.096),band+.13,.22);
        beam(k.darkStone,q(u,0,.086),q(u,.35,.086),band+.062,.194);
        if(batch===draw&&height>=3.3&&id!=='vestry'&&id!=='mountain'&&id!=='bronze'){
          const a=q(t*(r+.52),2.87,.03),b=q(t*(r+.52),2.87,.39);
          beam(iron,a,b,.059);lamp(lift(b,-.35));
        }
      }
    }
  }
  // Sit the lanterns on their own flashed drums above the eaves.
  const turrets=[[40,36.5,15.34,16.37],[58,36.5,15.34,16.37],[68.3,32,20.38,21.37],[69.6,14.7,20.38,21.71]];
  basiliqueOrnaments(layout,kit,elevation,copper,turrets);
  basiliqueAtelier(layout,kit,elevation);
  // The drum has actual projecting piers and reveals. The copper shell is
  // unwrapped by longitude to keep its vertical joints parallel to its ribs.
  function cupola(x,y,z,r,h,large){
    const n=large?96:24,rows=large?22:7;
    const at=(t,a,b=0)=>[x+(r*cos(a)+b)*cos(t),y+h*sin(a),z+(r*cos(a)+b)*sin(t)];
    for(let i=0;i<n;i++){
      const u=i*tau/n,v=(i+1)*tau/n;
      for(let j=0;j<rows;j++){
        const a=j*1.49/rows,b=(j+1)*1.49/rows;
        polygon(copper,[at(u,a),at(v,a),at(v,b),at(u,b)],[cos(u),sin(a),sin(u)],
          .85+.15*sin(i*39.2)**2,[[u*r,a*h],[v*r,a*h],[v*r,b*h],[u*r,b*h]]);
        if(i%(large?8:3)===0){
          beam(k.enamel,at(u,a,.07),at(u,b,.07),large?.245:.105,large?.236:.083);
          if(large)beam(copper,at(u,a,.19),at(u,b,.19),.098,.065);
        }else if(large&&i%2===0)beam(copper,at(u,a,.015),at(u,b,.015),.036);
      }
    }
    lathe(copper,x,y,z,[[r+.16,-.28],[r+.16,-.12],[r+.075,-.07],[r+.075,.07],[r,.1]],n);
    const cap=r*.107;
    lathe(k.enamel,x,y+h-.07,z,[[cap*1.14,0],[cap*1.14,.14],[cap,.18],[.001,.19]],16);
    if(!large)lathe(gold,x,y+h+.1,z,[[.11,0],[.11,.14],[.043,.23],[.026,.58],[.001,.72]],12);
  }
  function drum(x,z,y,r,h,n){
    const at=(a,b,v)=>[x+b*cos(a),y+v,z+b*sin(a)];
    const angle=tau/n,d=r*cos(angle/2);
    for(let j=0;j<n;j++){
      const u=j*angle,v=u+angle,t=(u+v)/2,span=2*r*sin(angle/2);
      const q=elevation(x+d*cos(t),y,z+d*sin(t),sin(t),-cos(t));
      polygon(granite,[at(u,r,0),at(v,r,0),at(v,r,h),at(u,r,h)],[cos(t),0,sin(t)],.87,[[0,0],[span,0],[span,h],[0,h]]);
      beam(granite,at(u,r,.06),at(u,r,h-.16),.24,.34);
      windowBay((l,b,e)=>q(l,.32+b,e),Math.min(span*.31,.87),h-.85);
    }
    for(const v of [0,h-.38,h-.18])lathe(granite,x,y+v,z,[[r-.08,0],[r+.19,.06],[r+.2,.19],[r-.06,.25]],n*2);
  }
  // The drum is centred above the junction of the nave and the axial
  // portico so the dome is visible above the pediment all the way uphill.
  cub(granite,60,14.985,22,20,5.265,20,.9);
  for(const [y,w,h] of [[15,20.25,.35],[19.42,20.3,.35],[19.82,20.74,.45]])
    cub(trim,60,y,22,w,h,w);
  drum(60,22,20.18,10.85,4.95,24);
  cupola(60,25.12,22,10.97,12.9,true);
  drum(60,22,38.09,1.26,2.37,8);
  cupola(60,40.46,22,1.42,1.57,false);
  beam(gold,[60,42.21,22],[60,44.7,22],.145);
  beam(gold,[59.23,43.96,22],[60.77,43.96,22],.152);
  for(const [x,z,base,t] of turrets){
    lathe(granite,x,base,z,[[1.68,0],[1.68,t-base],[1.54,t-base+.06]],16);
    lathe(copper,x,t-.28,z,[[1.69,0],[1.75,.061],[1.75,.161],[1.68,.24]],16);
    drum(x,z,t,1.67,3.12,8);
    cupola(x,t+3.12,z,1.84,2.62,false);
  }
  function gable(batch,x,z,Z,w,y,rise){
    const l=x-w/2,r=x+w/2;
    for(const a of [l,r]){
      const n=[a===l?-1:1,1,0];
      batch.polygon(copper,[[a,y,z],[a,y,Z],[x,y+rise,Z],[x,y+rise,z]],n);
      for(let i=z;i<=Z;i+=1.12)batch.beam(k.enamel,[a,y+.023,i],[x,y+rise+.023,i],.056);
      batch.beam(k.enamel,[a,y,z],[a,y,Z],.21,.15);
    }
    for(const plane of [z,Z]){
      batch.polygon(granite,[[l,y,plane],[r,y,plane],[x,y+rise,plane]],[0,0,plane===z?-1:1]);
      for(const a of [l,r]){
        batch.beam(trim,[a,y,plane],[x,y+rise,plane],.37,.24);
        batch.beam(k.enamel,[a,y+.16,plane],[x,y+rise+.16,plane],.43,.13);
      }
      batch.beam(trim,[l,y,plane],[r,y,plane],.53,.27);
    }
    batch.beam(k.enamel,[x,y+rise,z],[x,y+rise,Z],.19);
  }
  gable(lids,81,13.4,38.5,27,20.42,3.89);
  gable(draw,49,20,40.46,15.4,16.75,3.22);
  cub(granite,49,15.39,28,14.53,1.38,16.66);
  cub(granite,49,13,38.16,14.52,3.78,4.18);
  // Deeply layered entablature, archivolt and half-round fanlight.
  for(const [y,h,d,s] of [[12.84,.18,4.63,.80],[13.03,.28,4.9,1],[16.18,.14,4.61,.73],[16.34,.25,4.98,.96],[16.6,.16,5.34,.87]])
    cub(granite,49,y,38,d+10,h,d,s);
  const fan=elevation(49,13.38,40.255);
  arch(fan,4.45,0,2.39,.42,.19,trim);
  for(let j=0;j<32;j++){
    const f=(i)=>fan(4.44*cos(i*PI/32),2.39*sin(i*PI/32),.02);
    const uv=i=>[.5+.5*cos(i*PI/32),.5+.5*sin(i*PI/32)];
    polygon(glass,[fan(0,0,.02),f(j),f(j+1)],south,1,[[.5,.5],uv(j),uv(j+1)]);
    if(j%2===0)beam(k.bronze,fan(0,0,.044),f(j),.066);
  }
  for(const x of [45.65,47.95,50.05,52.35])cub(trim,x,13.38,40.36,.21,2.4*Math.sqrt(1-((x-49)/4.47)**2),.18);
  for(const x of [43.1,54.9]){
    cub(granite,x,13.28,40.34,1.1,2.89,.27);
    for(const y of [13.37,15.96])cub(trim,x,y,40.34,1.32,.19,.38);
    for(let i=0;i<4;i++)cub(trim,x-.35+i*.235,13.62,40.51,.064,2.31,.068);
  }
  // Return piers carry the full projecting corners of the porch.
  for(const x of [42,56]){
    cub(granite,x,12.94,38,1,3.84,4.34);
    if(x===42)for(const z of [22.6,30.68])windowBay(elevation(37.67,8,z,0,1),.91,4.68);
  }
  // Two projecting square bays frame the four columns. The east
  // pavilion sits on top of the vestry, clear of the interior flight.
  for(const x of [40,58]){
    const east=x>49,base=east?8.89:13;
    cub(granite,x,base,36.5,4.18,15.02-base,7.58);
    for(const [y,h,w] of [[9.34,.15,4.32],[12.72,.24,4.41],[14.74,.18,4.46],[14.96,.22,4.62]])
      cub(granite,x,y,36.48,w,h,7.76);
    cub(copper,x,15.2,36.5,4.78,.17,8.04);
    windowBay(elevation(x,10.12,40.3),.84,2.27);
    if(!east)windowBay(elevation(x,6.16,40.28),.69,2.26);
    for(const s of [-1,1]){
      cub(granite,x+s*1.78,east?8.78:5,40.26,.39,east?5.95:9.73,.36);
      if(!east)cub(k.darkStone,x+s*1.78,5,40.26,.48,.35,.44);
    }
  }
  for(const z of [34.5,37])windowBay(elevation(67.72,10.77,z,0,1),.88,5.2);
  for(const x of [62.5,66])windowBay(elevation(x,9.74,32.28),1.16,3.61);
  for(const [y,w,h] of [[10.06,.33,.26],[17.76,.4,.26],[19.32,.5,.52],[20.02,.73,.42]]){
    lids.box(granite,[67.63,y,37.9],[94.32,y+h,38.28+w]);
    lids.box(granite,[93.94,y,13.95],[94.29+w,y+h,38.1]);
    cub(granite,67.77,y,35.14,w+.3,h,6.19);
  }
  for(const x of [78,84.7,89.4])lids.box(granite,[x-.43,5,38],[x+.43,19.46,38.69]);
  for(const z of [20.6,26.2,31.8])lids.box(granite,[94.02,5,z-.38],[94.72,19.49,z+.38]);
  for(const x of [41.5,53.17])windowBay(elevation(x,7.4,19.67,-1),1.17,5.28,true);
  for(const x of [60.2,64.64])windowBay(elevation(x,7.3,13.72,-1),1.37,5.48);
  for(const x of [41.5,53.17])windowBay(elevation(x,6.76,20.327),1.17,4.49,true);
  for(const x of [42.35,54.08])windowBay(elevation(x,6.45,36.32),1.2,4.24);

  // Continuous masonry vaults, with bands at the piers and a lighter
  // coffer between ribs. Each point inherits the rise of the floor below.
  function vault(batch,q,w,length,spring,rise,bays,grand=false,piers=null,omitEast=false){
    const n=grand?32:18;
    const pt=(i,z,d=0)=>q((w/2-d)*cos(PI*i/n),spring+(rise-d)*sin(PI*i/n),z);
    const stone=grand?k.skyVault:k.cellar;
    for(let i=0;i<n;i++){
      const scale=grand?8:w*1.4,u=i*scale/n,U=(i+1)*scale/n;
      // Re-start the gilded border at each spring, even for unequal bays.
      const panels=piers||[0,length];
      for(let j=1;j<panels.length;j++){
        const a=panels[j-1],b=panels[j],repeats=piers?(b-a>6?3:2):grand?bays*2:length;
        batch.polygon(stone,[pt(i,a),pt(i+1,a),pt(i+1,b),pt(i,b)],down,
          (grand?1.27:.61)+.09*sin(i*4.1)**2,[[u,0],[U,0],[U,repeats],[u,repeats]]);
      }
      for(let j=0;j<=bays;j++){
        const z=piers?piers[j]:length*j/bays;
        const ribs=piers&&j&&j<bays?draw:batch;
        ribs.beam(grand?k.ochreStone:granite,pt(i,z,.074),pt(i+1,z,.074),grand?.52:.22,grand?.34:.15);
        if(grand){
          for(const side of [-1,1])ribs.beam(gold,pt(i,z+side*.20,.22),pt(i+1,z+side*.20,.22),.041);
          if(j<bays&&i%4===0)batch.beam(gold,pt(i,z,.034),pt(i,piers?piers[j+1]:z+length/bays,.034),.09);
        }
      }
    }
    for(const s of [-1,1]){
      if(s===1&&omitEast)continue;
      batch.beam(granite,q(s*w/2,spring,0),q(s*w/2,spring,length),.53,.22);
      batch.beam(trim,q(s*w/2,spring-.19,0),q(s*w/2,spring-.19,length),.31,.185);
    }
  }
  // Spring the central barrel above both aisles. Match the transverse
  // ribs to the real piers so none cross the tympana or hang in mid-air.
  vault(lids,(u,v,d)=>[80.25+u,5+v,14+d],14.12,24,11.41,3.47,4,true,[0,4.8,12,19.2,24]);
  for(const x of [70.25,91])vault(lids,(u,v,d)=>[x+u,5+v,14+d],x===91?6:4.5,24,7.5,2.34,4);
  for(const x of [72.5,88]){
    for(const z of [14,18.8,26,33.2,38]){
      const r=.605;
      const pier=[x-.699,12.46,z-r],top=[x+.699,16.55,z+r];
      const batch=z===14||z===38?lids:draw;
      batch.box(granite,pier,top);
      for(const y of [12.69,15.89,16.26])batch.box(y===15.89?k.stoneGreen:trim,[x-.8,y,z-.68],[x+.8,y+.18,z+.68]);
      for(const s of [-1,1])batch.beam(k.ochreStone,[x+s*.7,12.84,z],[x+s*.7,16.3,z],.22,.23);
    }
    for(const z of [14,18.8,26,33.2]) {
      const d=z===33.2||z===14?4.8:7.2;
      const q=elevation(x,12.49,z+d/2,0,1);
      for(const s of [-1,1]){
        const plane=(u,v,t)=>q(u*s,v,s*(.7+t));
        arch(plane,d/2-.6,.06,3,.355,.125,k.ochreStone,lids);
        for(let j=0;j<20;j++){
          const p=(i,depth)=>q((d/2-.6)*cos(i*PI/20),.06+3*sin(PI*i/20),depth);
          const cap=i=>[x-.7*s,16.52,p(i,0)[2]];
          lids.polygon(granite,[p(j,.7*s),p(j+1,.7*s),cap(j+1),cap(j)],[-s,0,0]);
          if(s===1)lids.polygon(granite,[p(j,-.7),p(j,.7),p(j+1,.7),p(j+1,-.7)],down,.82);
        }
      }
    }
  }
  for(const x of [70.25,75.74,80.25,84.76,91]){
    windowBay(elevation(x,6.75,14.277),x===80.25?1.92:x===70.25?1.21:1.49,x===80.25?10.42:(x===70.25||x===91?5.26:6.88),true);
  }
  for(const z of [17.8,23.4,29,34.6]){
    windowBay(elevation(93.725,6.19,z,0,1),1.54,5.78,true,lids);
    windowBay(elevation(94.281,7.15,z,0,-1),1.32,8.07,false,lids);
  }
  for(const x of [82.4,87,91.6])windowBay(elevation(x,6.4,38.281),1.37,8.37,false,lids);
  for(const x of [68,72.5,88,94])for(const z of [14,38]){
    // The south arcade meets the mountain portal above its clear arch.
    const low=x===72.5&&z===38?9:5;
    const center=z+(z===38?.37:-.37);
    lids.box(granite,[x-.63,low,center-.65],[x+.63,20.4,center+.65]);
    for(const y of [low,12.24,19.7])lids.box(y===5?k.darkStone:trim,[x-.73,y,center-.72],[x+.73,y+.35,center+.72]);
  }
  vault(draw,(u,v,d)=>[47+u,5+v,20+d],18,16,6.15,3.76,4,true);
  // Tie the four narthex columns into the painted barrel with transverse
  // arches. Close the shoulders against the vault on both faces.
  for(const z of [23.7,31.7]){
    const at=(i,d,h=0)=>[48+4.99*cos(i*PI/28),11.11+2.51*sin(i*PI/28)+h,z+d];
    for(let i=0;i<28;i++){
      const a=at(i,0),b=at(i+1,0);
      beam(k.ochreStone,a,b,.46,.32);
      for(const s of [-1,1]){
        const d=.204;
        beam(gold,at(i,s*d,-.158),at(i+1,s*d,-.158),.047);
        polygon(granite,[at(i,s*d),at(i+1,s*d),[b[0],14.97,z+s*d],[a[0],14.97,z+s*d]],[0,0,s],.86);
      }
    }
    for(const x of [43,53]){
      cub(granite,x,11.075,z,1.27,3.906,.475);
      cub(k.stoneGreen,x,11.12,z,1.5,.16,.68);
      cub(gold,x,11.29,z,1.48,.05,.61);
    }
  }
  vault(draw,(u,v,d)=>[56+d,5+v,23+u],18,12,5.94,3.44,3,true);
  for(const x of [58.5,62,65.5])windowBay(elevation(x,6.86,14.28),1.12,3.65,true);
  for(const f of layout.floors.filter(f=>f.surface==='crypt_stone_reverb')){
    // Keep each short landing in line with the arch it serves. The
    // catacomb opening extends across the joint between two vaults.
    const landing=f.id==='mouth'||f.id==='nave-landing';
    const crossPassage=f.id==='crypt'||f.id==='entry';
    const w=f.x1-f.x0,d=f.z1-f.z0,across=w>d&&!landing&&f.id!=='understairs',span=across?d:w,run=across?w:d;
    const q=(u,v,t)=>{
      const x=across?f.x0+t:f.x0+w/2+u,z=across?f.z0+d/2+u:f.z0+t;
      return [x,layout.grade(f,x,z)+v,z];
    };
    const n=Math.ceil(run/4.9);
    const spring=landing||crossPassage?3.15:2.62;
    vault(lids,q,span,run,spring,f.ceiling-spring-.04,n,false,null,crossPassage);
    for(let i=0;i<n;i++){
      const t=(i+.5)*run/n;
      beam(iron,q(0,f.ceiling,t),q(0,3.09,t),.044);lamp(q(0,2.87,t));
    }
  }
  // Suspended brass chandeliers, with a second row of smaller votive
  // pendants at eye level in the shadow of each side aisle.
  const {chandelier}=quebecFixtures(kit);
  for(const z of [20,30])chandelier(80.25,z,11.42,19.93);
  chandelier(47,28.25,10.32,14.96);
  chandelier(62,23.5,10.63,14.48);
  for(const [x,y,z] of [[49,12.92,38.8],[43,12.92,38.8],[21,10.1,20.6],[9,10.1,28.8],[9,10.1,34.6]]){
    beam(iron,[x,y,z],[x,8.72,z],.048);lamp([x,8.45,z]);
  }
  for(const f of layout.floors.filter(f=>f.id==='nave'||f.id==='narthex'||f.id==='north-gallery')){
    const {x0,z0,x1,z1}=f;
    for(let i=0;i<2;i++){
      const v=.64+i*.32;
      for(const x of [x0+v,x1-v])cub(k.darkStone,x,5.002,(z0+z1)/2,i?.076:.27,.007,z1-z0-.8);
      for(const z of [z0+v,z1-v])cub(k.darkStone,(x0+x1)/2,5.003,z,x1-x0-1,.007,i?.076:.27);
    }
  }
  for(const x of [72.5,88])for(const s of [-1,1])cub(trim,x+s*.71,5.002,26,.16,.008,21.8);
  for(let j=0;j<11;j++){
    const z=15.96+j*2;
    for(const x of [76.1,84.42]){
      const q=(u,v)=>[x+u,5.014,z+v];
      polygon(k.darkStone,[q(.38,0),q(0,.38),q(-.38,0),q(0,-.38)],up);
      polygon(gold,[q(.13,.001),q(0,.13),q(-.13,0),q(0,-.13)].map(p=>lift(p,.004)),up);
    }
  }
  const variant=globalThis.__CHOKEPOINT_MAP?.variant;
  const markings=variant==='vip'?{S:layout.vipGoal}:variant==='defusal'?{A:[17,5.5,30],B:[83.28,5,28.8]}:{B:[83.28,5,28.8]};
  quebecProps(layout,kit,markings);
  function plaque(x,y,z,label,color='#174339',direction=1,w=2.06){
    const canvas=document.createElement('canvas');canvas.width=768;canvas.height=192;
    const g=canvas.getContext('2d');
    g.fillStyle=color;g.fillRect(0,0,768,192);
    g.lineWidth=5;g.strokeStyle='#dbb876';g.strokeRect(9,9,750,174);
    g.textAlign='center';g.textBaseline='middle';g.font='bold 107px Arial';g.fillStyle='#fff1d6';
    g.fillText(label,384,102,696);
    const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
    const sign=new T.MeshStandardMaterial({name:'basilique-guide-'+label,map,emissiveMap:map,emissive:0x777777,side:T.DoubleSide});
    cub(k.bronze,x,y-w/8-.022,z,w+.05,w/4+.044,.078);
    const q=elevation(x,y,z,direction);
    polygon(sign,[q(-w/2,-w/8,.042),q(w/2,-w/8,.042),q(w/2,w/8,.042),q(-w/2,w/8,.042)],south,1,[[0,0],[1,0],[1,1],[0,1]]);
  }
  plaque(57.23,1.88,72.24,'CRYPTE',undefined,1,1.72);
  plaque(74.98,2.03,72.24,'B   •   NEF','#293d61');
  plaque(18.91,7.31,40.362,'A','#812e29',1,1.24);
  plaque(43.83,7.1,35.64,'NEF   →','#293d61',-1);
  plaque(60.75,1.89,54.62,'←   A       B   →','#4b4140');
  plaque(49,13.48,40.53,'B A S I L I Q U E','#423a32',1,3.15);
  // Balustrade, string courses and buttresses of the western loggia.
  for(const z of [43,48,53,57.5,61.5]){
    const f=layout.at(75,z),y=layout.grade(f,75,z);
    for(const s of [-1,1])cub(granite,75+s*3.67,y, z,.24,2.64,.31);
  }
  for(const [a,b] of [[[6,10.72,18],[30,10.72,18]],[[6,10.72,24],[30,10.72,24]],
    [[6,10.72,18],[6,10.72,36]],[[11.42,10.72,24],[11.42,10.72,36]],[[6,10.72,36],[11.42,10.72,36]]]){
    const {len,q,slab}=frame(a,b);
    for(const [h,H,d] of [[-.69,-.54,.16],[-.17,.04,.29],[.04,.18,.20],[.81,.99,.21]])slab(granite,0,len,h,H,-d,d);
    const n=Math.ceil(len/.41);
    for(let j=0;j<=n;j++)beam(granite,q(j*len/n,.18),q(j*len/n,.82),j%9===0?.36:.115);
  }
  for(const x of [8.6,13.67,27.98])windowBay(elevation(x,-.38,40.29),1.31,4.16);
  for(const [x,z] of [[18.1,48],[25.94,53],[25.05,67],[32.93,62.2],[42,84],[58,84],[42,94],[58,94],[24.15,77],[76.9,74.6]]){
    const f=layout.at(x,z);
    const y=layout.grade(f,x,z);
    lathe(iron,x,y+1.04,z,[[.21,0],[.18,.19],[.11,.26],[.07,.4],[.048,1.58],[.136,1.72]]);
    lamp([x,y+2.99,z]);
  }
  for(const x of [41.85,56.15]){
    for(const z of [47,57.2,71.94]){
      const y=layout.grade(layout.at(x<49?42:55.9,z),x<49?42:55.9,z);
      cub(granite,x,y,z,.81,1.34,.84);
      cub(k.darkStone,x,y,z,.87,.35,.91);
      cub(trim,x,y+1.33,z,.95,.16,.95);
      lathe(iron,x,y+1.45,z,[[.21,0],[.15,.14],[.081,.27],[.061,1.26],[.17,1.4]]);
      lamp([x,y+3.03,z]);
    }
  }
  for(const x of [41,47,53])windowBay(elevation(x,5.64,6.28),.88,2.42);
}

export { basiliqueArchitecture };
