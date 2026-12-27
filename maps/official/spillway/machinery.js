import { marqueeVan } from '../../shared/marquee-exterior.js';

// Equipment plates, local controls and fleet markings share a single
// atlas. The transfer corners follow the same winding on either side of a bay.
function equipmentPlates(T, mesh) {
  const sheet = document.createElement('canvas');
  sheet.width = 2048;
  sheet.height = 1024;
  const c = sheet.getContext('2d'), charts = {};
  const dark = '#182b30', cream = '#f5edd4', gold = '#f6b82e', green = '#226772';
  function rect(color, x, y, w, h) {
    c.fillStyle = color;
    c.fillRect(x,y,w,h);
  }
  function caption(color, text, x, y, size, width) {
    c.fillStyle = color;
    c.font = 'bold ' + size + 'px sans-serif';
    c.fillText(text,x,y,width);
  }
  function circle(color, x, y, r) {
    c.beginPath();
    c.arc(x,y,r,0,Math.PI*2);
    c.fillStyle = color;
    c.fill();
  }
  function cell(name, x, y, w, h, paint) {
    c.save();
    c.translate(x,y);
    c.beginPath();
    c.rect(0,0,w,h);
    c.clip();
    paint();
    c.restore();
    charts[name] = [(x+2)/sheet.width,1-(y+h-2)/sheet.height,(x+w-2)/sheet.width,1-(y+2)/sheet.height];
  }
  for (let n=1;n<=2;n++) cell('g'+n,512*(n-1),0,512,256,()=>{
    rect(dark,0,0,512,256);
    rect(green,7,7,498,242);
    caption(cream,'0'+n,21,202,202,220);
    rect(gold,258,42,8,172);
    caption(cream,'GROUPE',287,83,46,200);
    caption(cream,'UNIT',287,129,37,200);
    caption(gold,'120 MW',287,208,58,200);
  });
  cell('danger',1024,0,512,256,()=>{
    rect(dark,0,0,512,256);
    rect(gold,9,9,494,238);
    c.fillStyle = dark;
    c.fill(new Path2D('M109 29 L51 142 H102 L70 230 L169 109 H116 L167 29 Z'));
    rect(dark,186,25,6,206);
    caption(dark,'DANGER',210,92,68,273);
    caption(dark,'HAUTE TENSION',210,155,40,273);
    caption(dark,'HIGH VOLTAGE',210,205,37,273);
  });
  cell('crane',1536,0,512,256,()=>{
    rect('#192123',0,0,512,256);
    for (let i=0;i<7;i++) rect(gold,22+i*71,17,42,19);
    caption(cream,'250 t',41,204,186,430);
  });
  cell('panel',0,256,1024,512,()=>{
    rect('#29393b',0,0,1024,512);
    rect('#47595c',12,12,1000,488);
    for (let i=0;i<3;i++) {
      const x = 30+i*235;
      rect(dark,x,34,216,130);
      caption(cream,['DÉBIT','VITESSE','RÉSEAU'][i],x+15,72,25,186);
      caption('#a5ffe1',['211 m³/s','120 RPM','60.0 Hz'][i],x+14,136,43,187);
      for (let j=0;j<6;j++) {
        rect(dark,x,193+47*j,217,38);
        rect((i+j)%4?'#86efbe':gold,x+10,201+47*j,41,22);
        rect('#a3b9bb',x+72,209+47*j,113,7);
      }
    }
    rect('#17252c',756,34,240,434);
    for (let i=0;i<16;i++) rect('#32474d',769,55+i*14,214,6);
    circle(gold,875,354,77);
    circle(dark,875,354,53);
    circle('#ce4824',875,354,44);
    circle('#f5603d',875,344,35);
  });
  // Use the remaining quadrants of this atlas for switchgear, traces,
  // serial plates and a raised bearer on each of the three transformers.
  for(let n=0;n<3;n++)cell('bay'+n,1024+n*256,256,256,256,()=>{
    rect(gold,0,0,256,256);rect(dark,5,5,246,246);
    rect(green,12,12,232,167);
    caption(cream,'T0'+(n+1),20,148,133,212);
    caption(gold,'315 kV',38,231,51,180);
  });
  cell('serial',1792,256,256,256,()=>{
    rect('#aaa797',0,0,256,256);rect(dark,8,8,240,240);
    caption(cream,'HYDRAULIQUE',23,46,26,207);
    for(let j=0;j<6;j++){
      rect(cream,24,61+24*j,48+j%3*13,8);
      rect('#9baaa6',122,61+24*j,108,8);
    }
    caption(cream,'A37   0062   QC',23,228,21,209);
  });
  for(let n=0;n<2;n++)cell('scope'+n,1024+n*512,512,512,256,()=>{
    rect('#091b23',0,0,512,256);
    for(let j=0;j<12;j++)rect('#194847',18+28*j,55,1,168);
    for(let j=0;j<7;j++)rect('#194847',18,55+28*j,310,1);
    caption('#b7ffe0',n?'TENSION':'FRÉQUENCE',17,38,27,209);
    caption(gold,n?'315 kV':'60,0 Hz',349,39,31,145);
    for(let i=0;i<=310;i++) {
      rect('#70ffdb',18+i,133+52*Math.sin(i*.068+n),2,4);
      rect('#e9b03c',18+i,137+24*Math.sin(i*.102+n),2,4);
    }
    for(let j=0;j<8;j++){
      rect('#255253',354,66+21*j,133,12);
      rect(j===5?gold:'#6bcfb2',354,66+21*j,41+(j*11+n*18)%82,12);
    }
  });
  cell('fleet',0,768,512,256,()=>{
    rect('#123c42',0,0,512,256);
    for(const y of [7,241])rect(gold,7,y,498,7);
    circle(gold,88,128,68);circle(dark,88,128,61);
    c.fillStyle=gold;
    c.fill(new Path2D('M92 77 L56 138 H82 L73 178 L120 114 H93 L109 77 Z'));
    caption(cream,'SPILLWAY',176,129,77,313);
    rect(gold,182,145,302,6);
    caption(cream,'SERVICE',183,205,46,302);
  });
  cell('pressure',512,768,512,256,()=>{
    rect(green,0,0,512,256);
    caption(cream,'P-02',23,155,157,279);
    caption(cream,'EAU   /   WATER',31,224,46,277);
    c.fillStyle = cream;
    c.fill(new Path2D('M329 102 H387 V41 L483 127 L387 214 V153 H329 Z'));
  });
  cell('louver',1024,768,512,256,()=>{
    rect('#182123',0,0,512,256);
    for (let i=10;i<250;i+=20) {
      rect('#3b4b4b',13,i,486,10);
      rect('#768484',13,i+8,486,4);
    }
    for (let i=123;i<507;i+=130) rect('#17272a',i,0,10,256);
  });
  cell('dial',1536,768,512,256,()=>{
    rect(dark,0,0,512,256);
    for (const n of [0,1]) {
      c.save();
      c.translate(128+256*n,128);
      circle('#85989f',0,0,120);
      circle(cream,0,0,109);
      caption(dark,n?'°C':'MPa',-26,70,26,60);
      for (let i=0;i<=40;i++) {
        c.save();
        c.rotate((i-20)*.124);
        rect(i>=33?'#d24c27':dark,-2,-101,4,i%5===0?22:11);
        c.restore();
      }
      c.rotate(n?.74:-.26);
      rect('#ba321d',-4,-88,8,110);
      circle(dark,0,0,11);
      c.restore();
    }
  });
  const map = new T.CanvasTexture(sheet);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 8;
  const material = new T.MeshStandardMaterial({name:'spillway-instruments',map,
    emissiveMap:map,emissive:0xffffff,emissiveIntensity:.28,roughness:.52,vertexColors:true});
  function stamp(name, points, normal, shade=1) {
    const [l,b,r,t] = charts[name];
    mesh.face(material,points,normal,shade,[[l,b],[r,b],[r,t],[l,t]]);
  }
  // A vertical plate facing the given horizontal unit normal.
  function plate(name, x,y,z, nx,nz, w,h=w/2, shade=1) {
    const at = (u,v) => [x+nz*w*u,y+h*v,z-nx*w*u];
    stamp(name,[at(-.5,-.5),at(.5,-.5),at(.5,.5),at(-.5,.5)],[nx,0,nz],shade);
  }
  return {stamp,plate};
}

export function buildMachinery(G,layout,kit,mesh) {
  const {box,face,beam,lathe} = mesh;
  const {dark,black,steel,teal,yellow,red,concrete} = kit;
  const {plate,stamp} = equipmentPlates(G.THREE,mesh);
  const both = [-1,1], tau = Math.PI*2;
  const tube = (m,a,b,r,n=12) => beam(m,a,b,r,r,n);

  // Use the existing Marquee van silhouette, wheel assemblies and glazing.
  // Omit the theatre's flat street shadow on these concrete decks.
  const vanKit = {
    van:teal, frame:dark, iron:dark, chassis:steel, ink:black, rubber:black,
    windshield:kit.glass, enamel:dark, red, brass:steel, sash:dark,
    wheelBright:steel, lamp:kit.lamp, contact:null,
    streetChart(_,id,corners,normal) { stamp('fleet',corners,normal); }
  };
  const vanDraw = { ...mesh, face(m,...args) { if (m!==null) face(m,...args); } };

  function turbine({x,y,z,w,h,d}, number) {
    const r = Math.min(w,d)/2;
    const ring = (mat,profile,sides=40)=>lathe(mat,x,y,z,profile,sides);
    const point = (a,rad,height) => [x+rad*Math.sin(a),y+height,z+rad*Math.cos(a)];
    // The stator skirt, exciter drum and hub follow the stepped collision.
    ring(dark,[[0,r],[.17,r],[.21,r-.055],[2.24,r-.055],[2.30,r-.11]]);
    ring(steel,[[.24,r-.035],[.29,r-.022],[1.95,r-.022],[2.04,r-.035]]);
    ring(teal,[[1.8,r-.011],[2.02,r-.011]]);
    ring(yellow,[[2.03,r-.025],[2.075,r-.025]]);
    ring(steel,[[2.25,r-.055],[2.30,r-.115],[2.32,r-.19],[2.32,1.49],[2.38,1.43]]);
    ring(teal,[[2.36,1.4],[2.5,1.4],[2.54,1.29],[3.44,1.29],[3.5,1.36],[3.55,1.36]],32);
    ring(steel,[[3.53,1.37],[3.58,1.31],[3.61,.88],[3.70,.79],[h-.09,.79],[h,.71]],32);
    ring(dark,[[h-.39,.8],[h-.25,.8]],32);
    ring(yellow,[[h-.175,.8],[h-.14,.8]],32);
    ring(teal,[[.28,r-.017],[.54,r-.017]]);
    ring(steel,[[.518,r-.012],[.551,r-.012]]);
    ring(yellow,[[1.73,r-.014],[1.764,r-.014]]);
    ring(black,[[h-.025,.53],[h+.008,.525]],32);
    ring(steel,[[h+.006,.42],[h+.027,.402]],32);
    for (let i=0;i<20;i++) {
      const a = i*tau/20, nx = Math.sin(a), nz = Math.cos(a);
      const rib = a+tau/40;
      beam(dark,point(rib,r-.022,.2),point(rib,r-.022,2.08),.035);
      lathe(dark,...point(rib,r-.24,2.32),[[0,.067],[.049,.067]],6);
      if (i%5!==0) {
        plate('louver',...point(a,r-.018,1.02),nx,nz,.656,.47);
        if(i%5===1)plate('serial',...point(a,r-.018,1.49),nx,nz,.28,.28);
        for(const d of [-1,1]){
          const u=a+d*.104;
          tube(steel,point(u,r-.032,1.645),point(u,r-.006,1.645),.028,6);
        }
      }
      if (i%5===0) {
        const p = (offset,level,radius) => [x+nx*radius+nz*offset,y+level,z+nz*radius-nx*offset];
        const lo=p(-.51,.4,r-.105), hi=p(.51,1.76,r+.021);
        box(dark,...lo.map((v,k)=>Math.min(v,hi[k])),...lo.map((v,k)=>Math.max(v,hi[k])));
        plate('g'+number,...point(a,r+.027,1.46),nx,nz,.89);
        plate('panel',...point(a,r+.027,.86),nx,nz,.89);
      }
      // Separated radial ventilation slots in the upper exciter.
      for (let j=0;j<2;j++) {
        const b = a+j*tau/40;
        beam(dark,point(b,1.29,2.67),point(b,1.29,3.34),.043,.026);
      }
      if (i%5===2) {
        tube(steel,point(a,1.96,2.32),point(a,1.96,2.78),.112);
        tube(steel,point(a,1.96,2.7),point(a,1.17,2.7),.106);
        tube(red,point(a,1.96,2.45),point(a,1.96,2.55),.15);
      }
    }
  }

  function insulator(x,y,z,length) {
    const profile = [[0,.064]];
    for (let i=0;i<7;i++) {
      const h = i*length/7;
      profile.push([h+.017,.117],[h+.046,.065]);
    }
    profile.push([length,.061]);
    lathe(dark,x,y,z,profile,10);
    lathe(steel,x,y+length-.024,z,[[0,.07],[.047,.07]],8);
  }

  function transformer({x,y,z,w,h,d},number) {
    const a=w/2, b=d/2;
    box(concrete,x-a,y,z-b,x+a,y+.22,z+b);
    box(dark,x-a+.06,y+.22,z-b+.075,x+a-.06,y+h-.13,z+b-.075);
    box(steel,x-a+.02,y+h-.16,z-b+.015,x+a-.02,y+h,z+b-.015);
    for (const side of both) {
      const end=x+side*(a-.12);
      box(teal,end-.105,y+.31,z-b+.12,end+.105,y+h-.21,z+b-.12);
      const front=x+side*(a-.009);
      plate('danger',front,y+h*.63,z,side,0,1.18);
      plate('louver',front,y+h*.29,z,side,0,1.04);
      for(const direction of both){
        const u=z+direction*.862;
        box(steel,end-.111,y+.36,u-.033,end+.111,y+h-.25,u+.033);
        for(const level of [.62,1.33,2.18])
          tube(dark,[end,y+level,u],[front+side*.029,y+level,u],.052,6);
      }
      plate('bay'+number,front,y+2.345,z,side,0,.46,.46);
      plate('dial',front,y+1.255,z,side,0,.62,.31);
      const zz=z+side*(b-.12);
      // Three banks of corrugated cooling fins and a centre service plate.
      for (let i=0;i<24;i++) {
        const dx=(i-11.5)*(w-.28)/24;
        box(steel,x+dx-.028,y+.36,zz-.116,x+dx+.028,y+h-.29,zz+.116,{shade:i%8===0?.54:.91});
      }
      box(dark,x-.456,y+1.13,zz-.131,x+.456,y+1.66,zz+.131);
      plate('danger',x,y+1.395,zz+side*.136,0,side,.866);
      for(const level of [.45,2.27])
        tube(teal,[x-a+.09,y+level,zz+side*.109],[x+a-.09,y+level,zz+side*.109],.068,8);
      plate('bay'+number,x+side*.937,y+1.395,zz+side*.14,0,side,.57,.57);
    }
    const top=y+h, tank=top+.46;
    tube(steel,[x-a+.20,tank,z-.63],[x+a-.20,tank,z-.63],.29,20);
    for (const side of both) {
      const px=x+side*(a-.51);
      tube(dark,[px-.047,tank,z-.63],[px+.047,tank,z-.63],.31,20);
      box(dark,px-.07,top,z-.72,px+.07,tank,z-.54);
    }
    for (let i=-1;i<=1;i++) {
      const xx=x+i*w*.32;
      lathe(steel,xx,top,z+.32,[[0,.206],[.09,.206],[.19,.112]],12);
      insulator(xx,top+.19,z+.32,1.01);
    }
  }

  function wire(a,b,sag) {
    let from=a;
    for (let i=1;i<=12;i++) {
      const t=i/12, to=a.map((v,k)=>v+(b[k]-v)*t);
      to[1]-=4*sag*t*(1-t);
      beam(black,from,to,.026);
      from=to;
    }
  }

  function pylon({x,y,z,w,d}) {
    box(concrete,x-w/2,y,z-d/2,x+w/2,y+1,z+d/2);
    for (const side of both) plate('danger',x+side*(w/2+.006),y+.56,z,side,0,1.03);
    // Tapered lattice legs. The cables hang from the last insulator disc.
    const stages = [[1,.96],[3.28,.82],[5.48,.61],[7.51,.47],[9.67,.35],[11.72,.24],[13.42,.056]];
    const joint = (i,s,t) => [x+s*stages[i][1],y+stages[i][0],z+t*stages[i][1]];
    for (const s of both) for (const t of both) {
      lathe(dark,...joint(0,s,t),[[0,.187],[.12,.187]],8);
      for (let i=1;i<stages.length;i++) {
        beam(steel,joint(i-1,s,t),joint(i,s,t),.058);
        const next = s===t ? [-s,t] : [s,-t];
        beam(dark,joint(i,s,t),joint(i,...next),.038);
        beam(dark,joint(i-1,s,t),joint(i,...next),.038);
        beam(dark,joint(i,s,t),joint(i-1,...next),.038);
      }
    }
    const leads=[];
    for (let i=3;i<=5;i++) for (const s of both) {
      const h=y+stages[i][0], tip=[x+s*(i===4?3.66:2.87),h,z];
      for (const t of both) {
        beam(steel,joint(i,s,t),tip,.058);
        beam(steel,joint(i+1,s,t),tip,.041);
      }
      const contact=[tip[0],h-.89,z];
      insulator(...contact,.89);
      leads.push(contact);
    }
    return leads;
  }

  function pipe({x,y,z,w,h,d}) {
    const centre=y+h/2, r=Math.min(h,d)/2;
    const run=(m,a,b,radius,n=28)=>tube(m,[a,centre,z],[b,centre,z],radius,n);
    run(steel,x-w/2+.094,x+w/2-.094,r-.11);
    for (const side of both) {
      const edge=x+w/2*side;
      run(dark,edge-.095*side,edge-.061*side,r-.17);
      run(teal,edge-.061*side,edge-.054*side,r-.26);
      for (let i=0;i<14;i++) {
        const a=tau*i/14, yy=centre+(r-.22)*Math.sin(a), zz=z+(r-.22)*Math.cos(a);
        tube(steel,[edge-.072*side,yy,zz],[edge,yy,zz],.046,6);
      }
    }
    const bays=Math.max(1,Math.round(w/4));
    for (let i=0;i<=bays;i++) {
      const xx=x+(w-.4)*(i/bays-.5);
      box(concrete,xx-.19,y,z-r,xx+.19,centre-.26,z+r);
      run(dark,xx-.158,xx+.158,r-.04);
      for (const side of both) run(teal,xx+side*.08,xx+side*.14,r);
      for (let j=0;j<14;j++) {
        const a=tau*j/14, yy=centre+(r-.045)*Math.sin(a), zz=z+(r-.045)*Math.cos(a);
        tube(steel,[xx-.192,yy,zz],[xx+.192,yy,zz],.045,6);
      }
      if (i===bays) continue;
      const px=xx+(w-.4)/(2*bays);
      run(yellow,px-.84,px-.74,r-.094);
      run(yellow,px+.74,px+.84,r-.094);
      box(dark,px-.662,centre-.343,z+r-.19,px+.662,centre+.343,z+r-.049);
      plate(i%2?'dial':'pressure',px,centre,z+r-.043,0,1,1.25);
      if (i%2===1) {
        // Incline the pressure valves over the pipe. Even the outer edge
        // of the handwheel stays inside the gallery conduit hull.
        const valve = (a,rad,offset) => {
          const v=Math.sin(a)*rad;
          return [px+Math.cos(a)*rad,centre+(offset+v)*Math.SQRT1_2,z+(offset-v)*Math.SQRT1_2];
        };
        tube(steel,valve(0,0,r-.155),valve(0,0,r+.11),.118);
        for (let j=0;j<16;j++) {
          const rim=k=>valve(tau*k/16,.278,r+.076);
          tube(red,rim(j),rim(j+1),.031,6);
          if (j%4===0) tube(red,valve(0,0,r+.076),rim(j),.026,6);
        }
      }
    }
  }

  function clerestory(x,z,nx,nz,inside) {
    // An opaque transom on each face of the closed wall keeps the rain
    // envelope, bullet collision and clerestory in agreement.
    const at=(u,h,depth)=>[x+nz*u+nx*depth,h,z-nx*u+nz*depth];
    const span=28/6;
    for (let i=0;i<6;i++) {
      const u=(i-2.5)*span;
      const a=u-span/2+.24, b=u+span/2-.24;
      const bar=(l,r,y,Y,depth,radius)=>beam(dark,at(l,y,depth),at(r,Y,depth),radius);
      for (const y of [8.86,9.95,11.04]) bar(a,b,y,y,.075,y===9.95?.032:.074);
      for (let j=0;j<=6;j++) {
        const pos=a+(b-a)*j/6;
        bar(pos,pos,8.86,11.04,.075,j===0||j===6?.074:.032);
      }
      beam(steel,at(a-.09,8.76,.083),at(b+.09,8.76,.083),.101,.065);
    }
    for (let i=1;i<6;i++) {
      const u=(i-3)*span;
      beam(concrete,at(u,7.86,.027),at(u,12,.027),.158);
      if (inside) beam(dark,at(u,10.54,.10),at(u,11.88,1.48),.072);
    }
  }

  function crane(z,x) {
    // Parallel plate girders ride the elevated north–south rails. Keep the
    // suspended chain block above the live deck and the largest exciter.
    for (const s of both) {
      const zz=z+s*1.03;
      box(yellow,68.65,8.34,zz-.121,95.35,9.41,zz+.121);
      for (const y of [8.29,9.38]) box(yellow,68.61,y,zz-.23,95.39,y+.116,zz+.23);
      box(dark,68.61,9.49,zz-.062,95.39,9.56,zz+.062);
      for (let xx=69.3;xx<95;xx+=1.36) {
        if (Math.abs(xx-82)<.62) continue;
        box(yellow,xx-.045,8.37,zz-.219,xx+.045,9.4,zz+.219,{shade:.77});
      }
      plate('crane',82,8.88,zz+s*.127,0,s,1.1,.61);
      for (const xx of [68.69,95.31]) {
        box(dark,xx-.29,8.11,zz-.48,xx+.29,8.41,zz+.48);
        tube(steel,[xx-.324,8.29,zz],[xx+.324,8.29,zz],.176);
        box(yellow,xx-.32,8.41,zz-.5,xx+.32,9.03,zz+.5);
      }
      // Trolley bogies, travel motors and paired wire ropes.
      const xx=x+s*1.36;
      box(steel,xx-.27,9.56,z-1.37,xx+.27,9.91,z+1.37);
      tube(teal,[xx-.23,10.16,z-.65],[xx-.23,10.16,z+.65],.32,16);
      for (const t of both) {
        beam(black,[x+s*.53,9.95,z+t*.28],[x+s*.24,7.37,z+t*.083],.03);
      }
    }
    box(yellow,x-1.54,9.82,z-.65,x+1.54,9.97,z+.65);
    tube(dark,[x-.88,10.26,z],[x+.88,10.26,z],.355,16);
    for (let i=-5;i<=5;i++) tube(steel,[x+i*.14-.025,10.26,z],[x+i*.14+.025,10.26,z],.37,14);
    box(dark,x-.42,7.14,z-.148,x+.42,7.58,z+.148);
    for (const side of both) for (let i=-1;i<=1;i++) {
      const a=x+i*.216, zz=z+side*.154;
      face(yellow,[[a-.144,7.16,zz],[a-.036,7.16,zz],[a+.144,7.56,zz],[a+.036,7.56,zz]],[0,0,side]);
    }
    const hook=[[0,7.17],[0,6.96],[-.16,6.84],[-.15,6.64],[0,6.54],[.18,6.61],[.22,6.79]];
    for (let i=1;i<hook.length;i++) {
      const joint=([u,v])=>[x+u,v,z];
      tube(red,joint(hook[i-1]),joint(hook[i]),.071,8);
    }
  }

  function turbineHall() {
    for (const s of both) {
      const x=82+14*s, z=48+14*s;
      clerestory(x,48,-s,0,true);
      clerestory(82,z,0,-s,true);
      clerestory(x+s*.45,48,s,0,false);
      clerestory(82,z+s*.45,0,s,false);
      const xx=x-.69*s;
      box(dark,xx-.28,7.66,34,xx+.28,8.06,62);
      box(steel,xx-.101,8.06,34,xx+.101,8.15,62);
      for (let i=0;i<7;i++) {
        const zz=34.16+i*27.68/6;
        // The west catwalk enters below the rail between z45 and z50.
        if (s<0 && zz>44.5 && zz<50.5) continue;
        beam(steel,[x,6.86,zz],[xx,7.84,zz],.122);
        beam(dark,[x,7.78,zz],[xx,7.78,zz],.147);
      }
    }
    for (let i=1;i<6;i++) {
      const zz=34+i*28/6;
      box(steel,68,11.12,zz-.096,96,11.29,zz+.096);
      box(steel,68,11.81,zz-.096,96,12,zz+.096);
      for (let j=0;j<28;j++) {
        beam(dark,[68+j,11.2+.7*(j%2),zz],[69+j,11.9-.7*(j%2),zz],.05);
      }
    }
    crane(35.95,78);
    crane(45.85,91);
  }

  const leads = [];
  let units=0,bays=0;
  for (const p of layout.props) {
    switch (p.kind) {
      case 'van': marqueeVan(vanDraw,vanKit,{position:[p.x,p.y,p.z],size:[p.w,p.h,p.d]}); break;
      case 'turbine': turbine(p,++units); break;
      case 'transformer': transformer(p,bays++); break;
      case 'console': {
        const front=p.z>50?-1:1;
        for(let i=0;i<5;i++)
          plate('scope'+(i%2),p.x+(i-2)*p.w/5,p.y+1.19,p.z+front*(p.d/2+.079),0,front,.55,.395);
        break;
      }
      case 'pylon': leads.push(pylon(p)); break;
      case 'pipe': pipe(p); break;
    }
  }
  for (let i=1;i<leads.length;i++) {
    leads[i].forEach((lead,j)=>wire(leads[i-1][j],lead,1.18));
  }
  for (const p of layout.props.filter(p=>p.kind==='transformer')) {
    const nearest=leads.reduce((a,b)=>Math.abs(a[0][2]-p.z)<Math.abs(b[0][2]-p.z)?a:b);
    for (let i=0;i<3;i++) {
      wire(nearest[i*2+1],[p.x+(i-1)*p.w*.32,p.y+p.h+1.21,p.z+.32],.39);
    }
  }
  turbineHall();
}
