import { createChasmMesher } from '../../shared/chasm-art.js';
import { sandstonePalmCrown } from '../../shared/sandstone-palms.js';
import { marqueeInteriorProp } from '../marquee/marquee-decor.js';
import { exhibitPrint, interpretation } from './exhibits.js';

// All coordinates are in metres. The bar and acoustic screen share a radial
// layout with their short collision segments. Each chord faces the reef.
const arcs=[
  {id:'bar',x:82,z:13,r:5.7,a:.55,h:1.2,d:1.2},
  {id:'screen',x:79,z:16,r:10.7,a:.418,h:1.43,d:.34},
];
function arcPoint(arc,a,offset=0){
  return [arc.x+(arc.r+offset)*Math.sin(a),arc.z+(arc.r+offset)*Math.cos(a)];
}
export function furnishings(prop){
  function lab(id,kind,x,z,w,h,d,surface='metal'){
    prop(id,kind,x,2.5,z,w,h,d,kind==='crate'?'wood':null,surface);
  }
  for(const [i,[x,z]] of [[13,20],[23.6,17.5],[13,25],[24.8,23],[17.95,27],[24.7,29.8]].entries())
    lab('research-'+i,'bench',x,z,3.8,1.1,1.4);
  for(const x of [11.5,17,22.5,28])lab('specimen-'+x,'culture',x,14.74,5.46,2.7,1.34);
  for(const z of [19,24.5,30])lab('freezer-'+z,'freezer',8.65,z,1.19,2.61,5.43);
  for(const [x,z] of [[11.6,32.4],[13.9,33.5],[28.8,32.2],[30.5,27],[28.2,26.5]])
    lab('samples-'+x,'crate',x,z,2.2,1.5,1.8,'wood');

  for(const arc of arcs)for(let i=0;i<10;i++){
    const a=arc.a*(i/5-1),b=a+arc.a/5;
    const [x,z]=arcPoint(arc,a),[X,Z]=arcPoint(arc,b);
    const w=X-x+arc.d*Math.max(Math.abs(Math.sin(a)),Math.abs(Math.sin(b)));
    prop(arc.id+'-'+i,arc.id,(x+X)/2,2,(z+Z)/2,w,arc.h,Math.abs(z-Z)+arc.d,
      null,arc.id==='bar'?'concrete':'wood');
  }
  for(const [x,z] of [[72,14.3],[76.8,14.3],[87.2,14.3],[91.5,14.3],[71,22],[76.2,22.6],
    [89.4,20.9],[90.7,25.9],[71,27.2],[72.4,32.4],[77.3,31.4],[87.1,31.6],[91.6,32.5]])
    prop('dining-'+x+'-'+z,'dining',x,2,z,2.18,.82,2.06,null,'wood');
  prop('reception','reception',38.5,0,87.25,5.2,1.2,1.6,null,'concrete');
  for(const x of [34,35.4,43.4,44.8,53.7,55.1,62.7,64.1])
    prop('kiosk-'+x,'kiosk',x,0,80.6,1,2.1,.94,null);
  for(const x of [32,34,36,38,40,58,60,62,64])
    prop('reader-'+x,'reader',x,0,94.6,.58,1.1,1.5,null);
  for(const x of [31.2,64.8])for(const z of [87,91])
    prop('palm-'+x+'-'+z,'planter',x,0,z,1.22,.88,1.22,null,'concrete');
}

// One backlit print atlas for the wayfinding mural, Kreisel tank backdrops,
// ticket machines, menu, lab records and spectrum displays.
function lightboxes(T,world){
  const canvas=document.createElement('canvas'),size=2048;
  canvas.width=canvas.height=size;
  const c=canvas.getContext('2d'),sheets={};
  const navy='#08243c',metal='#a9d5cd',ice='#f5f8ed',orange='#ffc582',cyan='#65efff';
  let state=3104;
  const rand=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
  function panel(id,x,y,w,h,paint){
    c.save();c.translate(x,y);c.beginPath();c.rect(0,0,w,h);c.clip();paint(w,h);c.restore();
    sheets[id]=[[x+3,y+h-3],[x+w-3,y+h-3],[x+w-3,y+3],[x+3,y+3]]
      .map(([u,v])=>[u/size,1-v/size]);
  }
  function label(t,x,y,px,fg=ice,family='Arial'){
    c.fillStyle=fg;c.font='bold '+px+'px '+family;c.fillText(t,x,y);
  }
  function rect(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h);}
  function disk(x,y,r,col){c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fill();}
  function water(w,h,shift){
    const bg=c.createRadialGradient(w*shift,-h*.07,1,w*shift,0,h*1.24);
    bg.addColorStop(0,'#60edee');bg.addColorStop(.36,'#0886ac');bg.addColorStop(1,'#031832');
    rect(0,0,w,h,bg);
    for(let i=0;i<19;i++){
      const a=rand()*w,b=(a-w*shift)*.4,d=rand()*40;
      c.fillStyle='#99f7ff0e';c.beginPath();c.moveTo(a,0);c.lineTo(a+d,0);
      c.lineTo(a+d*2+b,h);c.lineTo(a+b,h);c.fill();
    }
    for(let i=0;i<w;i++)disk(rand()*w,rand()*h,rand()*2.1,'#adfafa66');
  }
  function jelly(x,y,r,tilt,fg){
    c.save();c.translate(x,y);c.rotate(tilt);c.scale(r,r);
    c.strokeStyle=fg;c.lineWidth=.021;
    for(let i=-4;i<=4;i++){
      c.beginPath();
      for(let v=0;v<1.5+Math.cos(2*i)*.3;v+=.04)
        c.lineTo(.172*i*(1-.37*v)+.052*Math.sin(v*8+i)+.19*v*v,v);
      c.stroke();
    }
    c.beginPath();c.ellipse(0,0,1,.84,0,Math.PI,2*Math.PI);
    for(let i=0;i<10;i++)c.quadraticCurveTo(.9-.2*i,.16,.8-.2*i,0);
    const tint=c.createRadialGradient(0,0,.04,0,-.15,.91);
    tint.addColorStop(0,fg+'33');tint.addColorStop(.67,fg+'67');tint.addColorStop(.88,fg+'d7');
    tint.addColorStop(1,fg+'81');
    c.fillStyle=tint;c.fill();c.stroke();
    for(let i=-4;i<=4;i++){
      c.beginPath();c.moveTo(0,-.835);c.quadraticCurveTo(i*.23,-.675,i*.21,0);c.stroke();
      c.lineWidth=.009;
      for(let j=0;j<4;j++){
        c.beginPath();c.moveTo(.113*i,-.11);
        c.bezierCurveTo(.14*i-.34,.28,.061*i+.33,.52+j*.18,.063*i+.08,1+j*.108);
        c.stroke();
      }
    }
    for(let i=0;i<23;i++)disk(.89*Math.cos(i*.137),-.726*Math.sin(i*.137),.024,fg);
    c.restore();
  }
  panel('mural',0,0,2048,640,(w,h)=>{
    water(w,h,.68);
    for(let i=0;i<2;i++){
      c.fillStyle=i?navy:'#074069';c.beginPath();c.moveTo(0,700);
      for(let x=0;x<=2070;x+=30)c.lineTo(x,506+66*i+45*Math.sin(x*.013+i)-rand()*62);
      c.lineTo(2070,700);c.fill();
    }
    // Broad wings and spiracles of a manta, seen from the surface.
    function manta(x,y,k,a){
      c.save();c.translate(x,y);c.rotate(a);c.scale(k,k);
      c.strokeStyle=navy;c.lineWidth=4;c.beginPath();c.moveTo(0,108);
      c.bezierCurveTo(-20,290,119,206,79,400);c.stroke();
      for(const s of [-1,1]){
        c.save();c.scale(s,1);c.beginPath();c.moveTo(-1,138);
        c.bezierCurveTo(80,118,78,11,381,-56);
        c.bezierCurveTo(230,-79,138,-83,58,-49);
        c.quadraticCurveTo(26,-62,48,-126);c.quadraticCurveTo(11,-101,20,-67);
        c.lineTo(-1,-64);c.fillStyle=navy;c.fill();
        disk(29,-52,4,metal);c.fillStyle='#175676';c.beginPath();c.moveTo(46,36);
        c.quadraticCurveTo(83,-29,242,-60);c.quadraticCurveTo(76,-56,46,36);c.fill();c.restore();
      }
      c.restore();
    }
    manta(1380,250,1.16,-.31);manta(1831,312,.46,.36);manta(922,216,.45,-.64);
    // Shoals around the reef silhouette, graduated by depth.
    for(let i=0;i<83;i++){
      const x=830+1185*rand(),y=423+66*Math.sin(x*.008)+88*rand();
      c.save();c.translate(x,y);c.scale(.47+rand(),.47+rand());c.rotate(.33*Math.cos(x*.008));
      c.fillStyle=i%9?'#7cd3d694':orange;
      c.beginPath();c.moveTo(-14,0);c.quadraticCurveTo(-8,-7,8,0);
      c.lineTo(15,-5);c.lineTo(14,5);c.lineTo(8,0);c.quadraticCurveTo(-8,7,-14,0);c.fill();
      c.restore();
    }
    label('A Q U A R I U M',100,165,46,cyan);label('ABYSS',84,378,197);
    rect(100,421,201,6,orange);label('LE MONDE SOUS LES VAGUES',100,491,35);
  });
  for(let i=0;i<2;i++)panel('plankton'+i,1024*i,640,1024,512,(w,h)=>{
    water(w,h,i?.63:.39);
    for(let j=0;j<16;j++)jelly(80+rand()*890,70+rand()*412,11+rand()*36,rand()-.5,'#8ce8ff');
    const tint=i?'#fbb9ef':'#f1fff6';
    jelly(i?634:340,i?258:215,i?141:126,i?-.2:.36,tint);jelly(i?182:786,306,84,-.39,tint);
    jelly(i?800:163,106,69,.61,tint);
  });
  panel('passes',0,1152,512,896,(w,h)=>{
    water(w,h,.65);jelly(256,267,128,-.4,ice);rect(0,0,w,88,navy);
    label('ABYSS',32,62,48);label('AQUARIUM',338,55,24,cyan);
    label('Billetterie',24,538,63);
    for(const [i,t] of ['Billet individuel','Famille','Abonnement annuel'].entries()){
      const y=574+i*83;
      rect(24,y,464,72,i?ice:cyan);label(t,43,y+48,33,navy);label('›',435,y+48,45,navy);
    }
    label('FR     /     EN',38,865,21);
  });
  panel('menu',512,1152,512,896,(w,h)=>{
    rect(0,0,w,h,'#182438');rect(13,13,w-26,h-26,'#855f3e');rect(16,16,w-32,h-32,'#162230');
    label('Le Récif',65,157,97,orange,'Georgia');label('M E N U   D U   S O I R',102,219,27);
    for(const [i,t] of ['ENTRÉES','Tartare de betteraves','Velouté de courge','PLATS',
      'Risotto aux algues','Truite de Charlevoix','DESSERTS','Tarte à la camerise','Crème à l’érable'].entries()){
      const y=281+i*63;
      if(i%3===0)rect(48,y-6,410,2,'#905e40');
      label(t,51,y+28,i%3?36:24,i%3?ice:orange,i%3?'Georgia':'Arial');
    }
  });
  for(let i=0;i<2;i++)panel('scope'+i,1024,1152+448*i,1024,448,(w,h)=>{
    rect(0,0,w,h,navy);rect(0,0,w,74,'#125a67');
    label(i?'BASSIN 04    /    NUTRIMENTS':'BASSIN 02    /    SALINITÉ',34,50,33);
    label('●  EN LIGNE',790,49,31,cyan);
    for(let x=21;x<765;x+=24)rect(x,90,1,339,'#265165');
    for(let y=90;y<435;y+=24)rect(21,y,741,1,'#265165');
    for(let j=0;j<3;j++){
      c.beginPath();c.lineWidth=4;c.strokeStyle=[cyan,orange,metal][j];
      for(let x=22;x<764;x++)c.lineTo(x,165+j*92+Math.sin(x*.021+j+i)*26+18*Math.sin(x*.046+i)+rand()*7);
      c.stroke();
      label(['pH','Température','Oxygène'][j],790,135+112*j,28,metal);
      label(['8,1',i?'24,1 °C':'21,9 °C','7,2 mg/L'][j],790,187+112*j,43);
    }
  });
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  const mat=new T.MeshBasicMaterial({name:'abyss-print',map});
  return (id,x,y,z,w,h,yaw=0,close=false)=>{
    const a=Math.cos(yaw),b=Math.sin(yaw);
    const p=(s,t)=>[x+s*a*w/2,y+t*h/2,z-s*b*w/2];
    let uv=sheets[id];
    if(close){
      // A tighter crop on the second Aurelia bank keeps neighbouring
      // specimens distinct without growing the backlit print texture.
      const [u,v]=uv[0],du=uv[1][0]-u,dv=uv[3][1]-v;
      uv=[[1,0],[0,0],[0,1],[1,1]].map(([s,t])=>[u+du*(.13+.7*s),v+dv*(.05+.7*t)]);
    }
    world.face(mat,[p(-1,-1),p(1,-1),p(1,1),p(-1,1)],[b,0,a],1,uv);
  };
}

function monitor({part,print},x,y,z,screen){
  part('dark',x,y+.366,z,.842,.398,.072);
  part('trim',x,y+.143,z-.019,.132,.257,.079);
  part('dark',x,y+.018,z,.427,.035,.23);
  print(screen,x,y+.366,z+.039,.798,.351);
  part('cyan',x+.313,y+.184,z+.04,.051,.01,.01);
  part('dark',x,y+.018,z+.372,.52,.034,.174);
  for(let j=-2;j<=2;j++)part('#6c7d86',x,y+.038,z+.372+j*.03,.488,.011,.02);
  part('silver',x+.364,y+.026,z+.352,.087,.051,.129);
}

function lab(api){
  const {part,roofPart,kit:k,world:{lathe,beam},layout,print,sign,fixture,exhibit}=api;
  for(const {kind,id,x,y,z,w,d,h} of layout.props){
    if(kind==='bench'||kind==='culture'){
      const tank=kind==='culture',top=y+(tank?.9:h),leaves=tank?6:4;
      part('trim',x,y+.073,z,w-.32,.146,d-.23);
      part('steel',x,(y+top)/2,z,w-.13,top-y-.087,d-.14);
      part('silver',x,top-.064,z,w,.114,d);
      part('#d5ece6',x,top-.012,z,w-.006,.024,d-.006);
      for(const s of tank?[1]:[-1,1])for(let j=0;j<leaves;j++){
        const cell=(w-.12)/leaves,u=x+cell*(j-(leaves-1)/2),v=z+s*(d*.5-.051);
        part(tank?'#3a5a6b':'#a5bec5',u,(y+top)/2,v,cell-.022,top-y-.277,.039);
        part('trim',u,top-.256,v+.021*s,cell*.51,.06,.013);
        part('silver',u,top-.258,v+.044*s,cell*.57,.032,.056);
        if(!tank){
          part('teal',u,top-.437,v+.023*s,cell-.03,.023,.008);
          part('steel',u,top-.458,v+.021*s,cell-.028,.012,.009);
          part('trim',u,top-.59,v+.021*s,cell*.51,.06,.013);
          part('silver',u,top-.59,v+.043*s,cell*.57,.032,.056);
        }
      }
      if(tank){
        const frame=z+d/2-.04;
        part('blue',x,top+.849,z-.607,w,1.716,.064);
        for(const s of [-1,1]){
          const n=s<0?0:1,serial=(x<20?1:3)+n;
          const u=x+s*1.341,cold=x<14||x>25;
          if(cold){
            // Two insulated culture banks flank the live jellyfish tanks.
            // Each rack holds three channels with separate sampling ports.
            part('steel',u,top+.77,z-.379,2.645,1.548,.214);
            for(let j=-1;j<=1;j++){
              const post=u+j*.815;
              lathe(k.dark,post,top,z,[[0,.312],[.14,.312],[.2,.255],[1.42,.255],[1.47,.312],[1.6,.312]],12);
              lathe(j===1?k.teal:k.silver,post,top+.23,z,[[0,.281],[1.164,.281]],12);
              for(const dy of [.282,.342,1.28,1.34])lathe(k.dark,post,top+dy,z,[[0,.298],[.025,.298]],10);
              part('dark',post,top+.816,z+.28,.118,.734,.06);
              part(j===1?'gold':'cyan',post,top+.781,z+.317,.051,.51+j*.092,.018);
              beam(k.silver,[post,top+.169,z],[post,top+.169,z+.383],.046,.046,8);
            }
          }else{
            print('plankton'+n,u,top+.801,z-.516,2.681,1.57,0,x>20);
            // Water level gauge on the inside of each window. Put the
            // ticks in front of the back plate so they shift in parallax.
            const gauge=u+(x<20?-1:1)*1.161;
            part('trim',gauge,top+.791,frame-.067,.095,1.151,.038);
            for(let j=0;j<17;j++)part(j===12?'yellow':'white',gauge,top+.276+.064*j,
              frame-.043,j%4?.034:.081,.009,.016);
          }
          part('silver',x+s*w*.492,top+.79,z,.094,1.58,d);
          part('glass',x+s*1.34,top+.791,frame-.022,2.581,1.513,.042);
          part('cyan',x+s*1.34,top+1.529,frame-.111,2.54,.015,.099);
          part('dark',x+s*1.34,top+1.689,frame,2.622,.21,.066);
          sign((cold?'CULTURE    /    C-':'AURELIA    /    B-')+serial,u,top+1.689,frame+.037,1.48,.153);
        }
        part('dark',x,top+.788,z,.122,1.577,d);
        part('steel',x,top+1.674,z,w,.248,d-.055);
        fixture(x,y+1.7,z+.81,0x45e8ff,.71);
      }else{
        const n=Number(id.split('-')[1]);
        for(const s of [-1,1]){
          const v=z+s*(d/2-.012);
          exhibit('bench'+n,x,top-.068,v+s*.019,.383,.085,s>0?0:Math.PI);
          // Switched power and data on the end panels.
          const side=x+.5*w*s;
          part('dark',side-.05*s,top-.323,z,.04,.231,.792);
          for(let i=-1;i<=1;i++){
            part('silver',side-.022*s,top-.326,z+.252*i,.018,.172,.179);
            part(i===1?'teal':'trim',side-.009*s,top-.336,z+.252*i,.012,.089,.126);
          }
        }
        part('trim',x+.078,top+.008,z-.292,.502,.016,.369);
        exhibit('sample',x+.078,top+.018,z-.292,.467,.34,0,Math.PI/2);
        part('silver',x+.078,top+.024,z-.45,.188,.025,.051);
        part('blue',x+.409,top+.009,z-.282,.023,.018,.292,0,.14);
        part('teal',x-1.022,top+.004,z,.976,.008,1.034);
        if(n===0||n===4)monitor(api,x-.987,top,z-.127,n===0?'scope0':'scope1');
        else if(n===2||n===5){
          // Benchtop centrifuge, with a rubber isolator ring and status strip.
          const u=x-1.058;
          part('dark',u,top+.037,z,.747,.074,.682);
          part('white',u,top+.223,z,.818,.326,.753);
          lathe(k.trim,u,top+.381,z,[[0,.34],[.047,.34],[.071,.296]],18);
          lathe(k.teal,u,top+.452,z,[[0,.277],[.039,.271]],18);
          part('trim',u,top+.232,z+.381,.598,.116,.028);
          part('cyan',u-.088,top+.232,z+.399,.328,.061,.011);
          for(const dx of [.142,.221])part('silver',u+dx,top+.232,z+.41,.053,.053,.031);
        }
        else {
          // Binocular microscope with tilted eyepieces, stage and slide.
          const u=x-1.04;
          part('white',u,top+.041,z,.381,.082,.492);
          part('dark',u,top+.22,z,.34,.041,.255);
          part('glass',u,top+.247,z,.17,.012,.09);
          part('white',u,top+.303,z-.15,.109,.482,.122,-.15);
          part('white',u,top+.513,z,.175,.111,.328);
          lathe(k.steel,u,top+.333,z+.082,[[0,.036],[.094,.046],[.122,.087]],8);
          lathe(k.yellow,u,top+.323,z+.082,[[0,.038],[.021,.038]],8);
          for(const s of [-1,1]){
            beam(k.dark,[u+s*.046,top+.528,z+.098],[u+s*.046,top+.642,z+.207],.036,.036,8);
            beam(k.trim,[u+s*.058,top+.327,z-.169],[u+s*.102,top+.327,z-.169],.067,.067,10);
            beam(k.silver,[u+s*.105,top+.327,z-.169],[u+s*.132,top+.327,z-.169],.037,.037,8);
          }
        }
        // Sample tubes in a two-tier stainless rack. Amber caps identify
        // the active culture. Small items share the bench collision.
        const U=x+.184;
        for(const s of [-1,1])part('steel',U+s*.305,top+.086,z+.24,.026,.172,.236);
        for(const t of [.036,.157])part('steel',U,top+t,z+.24,.634,.032,.236);
        for(let i=-2;i<=2;i++){
          const u=U+.116*i;
          lathe(k.teal,u,top+.038,z+.24,[[0,.032],[.216,.042]],7);
          lathe(i===(n%5)-2?k.yellow:k.white,u,top+.248,z+.24,[[0,.047],[.042,.047]],8);
        }
        for(let j=0;j<2+n%2;j++){
          const u=x+.877+.324*j,v=z+.27*Math.sin(j*4+n);
          const jar=(n+j)%3===0,r=jar?.131:.097,h=jar?.249:(n+j)%2?.387:.334;
          const pigment=[k.blue,k.silver,k.teal,k.dark][(j+2*n)%4];
          lathe(pigment,u,top,v,[[0,r],[h*.7,r],[h*.87,jar?r:r*.51],[h,jar?r:r*.51]],12);
          lathe(k.white,u,top+h*.242,v,[[0,r+.002],[h*.343,r+.002]],12);
          const cap=jar?r*1.03:r*.68;
          lathe(jar?k.silver:k.teal,u,top+h,v,[[0,cap],[.039,cap]],12);
          for(let i=0;i<4;i++)part('trim',u-.019+i*.012,top+h*.417,v+r,.007,h*.237,.012);
        }
        const edge=top+(z<19?3.35:2.21);
        for(const s of [-1,1]){
          roofPart('steel',x+s*1.14,(9+edge)/2,z,.029,9-edge,.029);
          roofPart('light',x,edge-.071,z+s*.149,2.996,.045,.122);
        }
        roofPart('trim',x,edge+.026,z,3.214,.154,.523);
        roofPart('silver',x,edge+.08,z,3.26,.054,.549);
        for(const s of [-1,1]){
          roofPart('teal',x+s*1.54,edge+.031,z,.059,.169,.546);
          roofPart('silver',x+s*1.14,edge+.208,z,.079,.226,.079);
          roofPart('cyan',x+s*1.34,edge+.011,z+.264,.11,.028,.018);
        }
        fixture(x,edge-.15,z,0xbcecff,.83);
      }
    }
    if(kind==='freezer'){
      const panel=x+w*.5;
      part('dark',x,y+h/2,z,w-.142,h,d);
      for(const s of [-1,0,1]){
        const v=z+s*1.8;
        part('silver',panel-.081,y+1.34,v,.147,2.42,1.75);
        part('#8da3aa',panel+.01,y+1.12,v,.038,1.91,1.6);
        part('dark',panel+.05,y+1.13,v+.619,.059,.866,.148);
        part('silver',panel+.091,y+1.13,v+.619,.044,.762,.04);
        for(let j=-2;j<=2;j++)part('trim',panel,y+2.307+j*.055,v-.329,.041,.026,.795);
        part('dark',panel,y+2.309,v+.433,.056,.282,.421);
        part('cyan',panel+.037,y+2.309,v+.432,.026,.115,.264);
        sign('− 18 °C',panel+.036,y+1.742,v,.707,.143,Math.PI/2);
      }
    }
  }
  for(const z of [16,22,28,34]){
    roofPart('steel',20,8.81,z,24,.32,.666);
    for(const s of [-1,1])roofPart('dark',20,8.65,z+s*.31,24,.049,.064);
    for(const x of [11,17,23,29]){
      roofPart('dark',x,8.61,z,3,.127,.443);
      roofPart('light',x,8.54,z,2.87,.028,.336);
      fixture(x,8.51,z,0xcdefff,.59);
    }
  }
  for(const x of [9.2,30.8]){
    roofPart('trim',x,8.514,25,.88,.83,21.88);
    for(let i=0;i<18;i++)roofPart('steel',x,8.5,14.8+1.2*i,.931,.888,.051);
  }
  // The blue supply and copper return join an overhead manifold above
  // the freezer banks. Keep fittings high enough to clear all cabinets.
  for(const [i,mat] of ['teal','silver','#ad6845'].entries()){
    const y=5.59+i*.275;
    part(mat,8.207,y,24.761,.187,.145,20.766);
    for(const z of [15.1,18.35,21.79,24.55,27.1,30.21,33.03]){
      part('trim',8.139,y,z,.291,.198,.072);
      part('silver',8.292,y,z,.063,.169,.084);
    }
  }
  for(const x of [10.96,28.69]){
    part('steel',x,5.918,14.142,3.76,.926,.179);
    for(let j=-3;j<=3;j++)part('dark',x,5.89+j*.103,14.236,3.538,.059,.081,-.21);
    part('silver',x,5.893,14.277,.094,.856,.035);
  }
  part('dark',19.75,5.901,14.16,13,.98,.207);
  sign('LABORATOIRE DE BIOLOGIE MARINE',19.75,5.901,14.271,12,.762);
  for(const z of [22.8,32.3]){
    part('trim',31.86,4.698,z,.196,2.169,4.905);
    print(z<25?'scope0':'scope1',31.752,4.698,z,4.73,2.026,-Math.PI/2);
    fixture(31.5,4.5,z,0x80dbfb,.48);
  }
}

function restaurant({part,roofPart,world,layout,kit:k,print,fixture,sign,over,brass,exhibit}){
  const {face,lathe,box}=world;
  const chair={walnut:k.sapele,brass,velvetDark:k.teal};
  function pendant(x,z,y,size){
    over.beam(k.dark,[x,9,z],[x,y+size*.63,z],.016);
    over.lathe(brass,x,y,z,[[0,size],[.056,size],[size*.46,size*.61],[size*.7,.082],[size*.9,.062]],20);
    over.lathe(k.dark,x,y,z,[[-.013,size*1.014],[.023,size*1.014]],20);
    over.lathe(k.gold,x,y-.058,z,[[0,size*.814],[.049,size*.889]],20);
    over.lathe(k.dark,x,y+size*.686,z,[[0,.088],[.158,.075]],10);
    over.lathe(brass,x,y+size*.715,z,[[0,.094],[.031,.094]],10);
    fixture(x,y-.1,z,0xffb460,1.18);
  }
  for(const {kind,x,y,z,h} of layout.props)if(kind==='dining'){
    const top=y+h;
    box(k.sapele,x-1.088,top-.09,z-.53,x+1.088,top,z+.53);
    part('#e4d4c5',x,top-.012,z,2.14,.042,1.087);
    part('#195150',x,top+.011,z,.281,.008,1.096);
    for(const s of [-1,1]){
      part('#b28454',x+s*.106,top+.016,z,.012,.004,1.093);
      part('#195150',x,top-.089,z+s*.544,.281,.189,.017);
      part('dark',x+s*.66,y+.39,z,.128,.781,.128);
      part('steel',x+s*.66,y+.022,z,.498,.044,.863);
      for(const t of [-1,1]){
        const u=x+t*.552,v=z+s*.288;
        // Reupholster Marquee's chairs and turn both pairs toward the table.
        marqueeInteriorProp(world,chair,{kind:'orchestraChair',position:[u,y,z+s*.762],
          size:[.532,.941,.607],yaw:s*Math.PI/2});
        lathe(k.white,u,top+.01,v,[[0,.096],[.019,.141],[.029,.138],[.015,.112]],12);
        // Folded green linen with a narrow brass clasp.
        part('#10504e',u,top+.04,v,.071,.025,.18,0,.23);
        part('#ba834d',u,top+.041,v,.075,.032,.029,0,.23);
        for(const a of [-1,1])part('silver',u+a*.184,top+.016,v,.019,.011,.199);
        lathe(k.glass,u+s*.214,top+.01,v-s*.145,[[0,.057],[.018,.02],[.084,.016],[.124,.06],[.187,.051]],7);
      }
    }
    lathe(brass,x,top+.015,z,[[0,.093],[.03,.068],[.173,.055]],9);
    lathe(k.gold,x,top+.18,z,[[0,.057],[.098,.057]],9);
    pendant(x,z,5.24+.163*Math.sin(x),.491);
  }

  // Extrude the sweep in radial coordinates, keeping the cap wider than
  // the fluted apron. End panels close both approach angles.
  for(const arc of arcs){
    const bar=arc.id==='bar',cap=2+arc.h,half=arc.d/2;
    function sweep(m,y,Y,d){
      const p=(a,v,s)=>{
        const [x,z]=arcPoint(arc,a,d*s);
        return [x,v,z];
      };
      for(let j=0;j<30;j++){
        const a=arc.a*(j/15-1),b=a+arc.a/15;
        for(const s of [-1,1]){
          face(m,[p(a,y,s),p(a,Y,s),p(b,Y,s),p(b,y,s)],[s*Math.sin(a),0,s*Math.cos(a)]);
          const V=s===1?Y:y;
          face(m,[p(a,V,-1),p(a,V,1),p(b,V,1),p(b,V,-1)],[0,s,0]);
        }
      }
      for(const s of [-1,1]){
        const a=s*arc.a;
        face(m,[p(a,Y,1),p(a,y,1),p(a,y,-1),p(a,Y,-1)],[s*Math.cos(a),0,-s*Math.sin(a)]);
      }
    }
    sweep(k.trim,2,2.35,half-.013);
    sweep(brass,2.064,2.086,half-.002);
    sweep(k.sapele,2.35,cap-.133,half-.066);
    sweep(brass,2.35,2.382,half-.009);
    sweep(bar?k.cyan:k.gold,cap-.143,cap-.109,half-.035);
    sweep(bar?k.marble:k.sapele,cap-.11,cap,half);
    sweep(brass,cap-.078,cap-.049,half+.006);
    const width=bar?1.997:2.65;
    exhibit('enamel',arc.x,(2.356+cap-.144)/2,arc.z,width,width/4,0,0,arc.r+half-.022);
    // Gilt borders inset in the parquet on the customer side of each arc.
    for(const offset of [.18,.245]){
      const p=(i,r)=>{const [x,z]=arcPoint(arc,arc.a*(i/24-1),half+offset+r);return [x,2.006,z];};
      for(let i=0;i<48;i++)face(brass,[p(i,0),p(i+1,0),p(i+1,.025),p(i,.025)]);
    }
    for(let j=0;j<48;j++){
      const a=arc.a*((j+.5)/24-1),[x,z]=arcPoint(arc,a,half-.055);
      part(j%6?'#573529':'#c68b55',x,(2.356+cap-.144)/2,z,.058,cap-2.5,.042,0,a);
    }
    if(!bar)continue;
    for(let j=-2;j<=2;j++){
      const [x,z]=arcPoint(arc,.205*j);
      pendant(x,z,4.975,.31);
      if(j===0)continue;
      const u=x+.256*Math.sign(j),v=z+Math.sin(j*2)*.129;
      lathe(Math.abs(j)===1?k.teal:k.dark,u,cap,v,[[0,.061],[.224,.061],[.278,.023],[.37,.022]],12);
      lathe(k.white,u,cap+.067,v,[[0,.062],[.102,.062]],12);
      lathe(brass,u,cap+.339,v,[[0,.025],[.041,.025]],10);
      for(let i=0;i<3+j;i++)lathe(k.white,x,cap+i*.026,z,[[0,.103],[.028,.163]],12);
      // Service stations on the two outer sections carry extra stemware.
      if(Math.abs(j)===2)for(const side of [-1,1])for(const dz of [-.088,.088]){
        lathe(k.glass,x-.27*Math.sign(j)+side*.084,cap,z+.113+dz,
          [[0,.057],[.013,.016],[.11,.012],[.139,.058],[.214,.053]],9);
      }
    }
    // A suspended rail outlines the bar without obscuring the reef.
    function edge(i,y){
      const [x,z]=arcPoint(arc,i*.055);
      return [x,y,z];
    }
    for(let i=-10;i<10;i++){
      over.beam(brass,edge(i,5.79),edge(i+1,5.79),.053,.083);
      over.beam(k.dark,edge(i,5.894),edge(i+1,5.894),.061,.031);
      if(i%5===0)over.beam(k.dark,edge(i,5.89),edge(i,9),.016);
    }
    over.beam(k.dark,edge(10,5.89),edge(10,9),.016);
  }
  for(let j=0;j<68;j++){
    const x=68.27+j*.38;
    const h=.24+.43*(1+Math.sin(j*.21));
    roofPart('sapele',x,9-h*.5,24,.149,h,23.93);
    if(j%8===4)roofPart('gold',x,8.97-h,24,.049,.043,23.83);
  }
  for(const x of [68.132,93.868]){
    const s=x<80?1:-1,z=s>0?22.75:17.3;
    part('sapele',x,4.034,z,.186,2.38,1.458);
    print('menu',x+s*.101,4.034,z,1.293,2.253,s*Math.PI/2);
    part('gold',x+s*.115,5.205,z,.038,.039,1.345);
    // Hammered metal relief. Each fish stands proud of the felt backing
    // so the three scales catch different reflections as the player moves.
    for(const start of s>0?[25.3]:[19,26.9]){
      const mid=start+3.5;
      part('sapele',x,4.697,mid,.121,3.44,7.13);
      part('#0e3441',x+s*.059,4.697,mid,.043,3.255,6.952);
      for(const side of [-1,1]){
        part('gold',x+s*.082,4.697+side*1.664,mid,.051,.026,7.115);
        part('#b68a57',x+s*.082,4.697,mid+side*3.508,.051,3.29,.042);
      }
      // Rolled brass tide lines. Give the relief a shallow profile behind
      // the hammered shoal so the silhouettes stay legible from both ends.
      for(let j=0;j<8;j++){
        const p=(i,r)=>{
          const u=mid-3.463+i*6.926/36;
          return [x+s*.087,3.566+j*.316+.28*Math.sin(u*1.14+j*.251)+r,u];
        };
        for(let i=0;i<36;i++)face(brass,[p(i,0),p(i+1,0),p(i+1,.014),p(i,.014)],[s,0,0]);
      }
      for(let i=0;i<18;i++){
        const u=start+.46+.985*(i%6)+.134*(i/6|0),a=.9*u;
        const y=3.91+.76*(i/6|0)+.46*Math.sin(a);
        const r=.327+.124*Math.cos(2.42*i+a);
        const p=(du,dy,d=0)=>[x+s*(.094+d),y+r*(dy+.344*du*Math.cos(a)),u+du*r];
        const tip=p(-1,0),tail=p(.58,0),bulge=p(-.223,0,.069);
        for(const side of [-1,1]){
          const rim=p(-.323,side*.441);
          face(brass,[tip,rim,bulge],[s,0,0]);
          face(side===s?k.silver:brass,[rim,tail,bulge],[s,0,0]);
          face(brass,[p(-.31,side*.408),p(.157,side*.567,.019),p(.104,side*.217,.016)],[s,0,0]);
        }
        face(k.dark,[p(-.718,0,.031),p(-.588,.067,.047),p(-.579,-.083,.047)],[s,0,0]);
        face(brass,[tail,p(1.043,.359,.046),p(1.043,-.359,.046)],[s,0,0]);
      }
      fixture(x+s*.362,4.95,mid,0xffc490,.61);
    }
  }
  for(const x of [74.11,88.79]){
    part('sapele',x,5.751,35.89,6.683,1.66,.196);
    sign('L E    R É C I F',x,5.798,35.782,6.22,1.24,Math.PI,'#152438','#ffd99f');
  }
}

// Suspended rorqual skeleton. The backbone carries paired transverse
// processes, neural spines, rib cage, articulated forelimbs and jaws.
function rorqual({G,roofGroup,kit:k,fixture}){
  const T=G.THREE,over=createChasmMesher(T);
  const ivory=new T.MeshStandardMaterial({name:'abyss-ivory',color:0xe5cfaa,vertexColors:true,roughness:.68});
  const {beam,face}=over;
  const pt=(u,v,w)=>[48+u,5.423+.018*u*u+v,85.791+.028*u*u+w];
  const bone=(a,b,r=.036,width=r)=>beam(ivory,pt(...a),pt(...b),r,width,6);
  function hang(u,v,w){
    const a=pt(u,v,w);
    beam(k.trim,a,[a[0],8,a[2]],.012);
  }
  for(const u of [-1.4,1.741,4.735])hang(u,0,0);
  beam(k.trim,pt(-4.58,-.216,-.205),pt(-4.58,-.216,.205),.021);
  hang(-4.58,-.216,0);
  for(let i=0;i<39;i++){
    const t=i/39,u=-2.128+8.46*t,s=1.075-.85*t*t;
    bone([u,0,0],[u+.17,0,0],.148*s);
    for(const a of [0,.154])bone([u+a,0,0],[u+a+.018,0,0],.171*s);
    beam(k.trim,pt(u,0,0),pt(u+.222,0,0),.029);
    bone([u+.042,.081*s,0],[u+.185,.511*s,0],.038*s,.084*s);
    bone([u+.075,.027,-.415*s],[u+.075,.027,.415*s],.044*s,.059*s);
    if(i>=12&&i<34)bone([u+.081,-.087*s,0],[u+.163,-.321*s,0],.039*s,.047*s);
    if(i>12)continue;
    const r=1-.0046*(i-5)**2;
    for(const side of [-1,1]){
      const rib=a=>[u+(.184+i*.052)*(1-Math.cos(a)),r*(.781*Math.cos(a)-.781),
        side*(.264+.65*r*Math.sin(a))];
      const length=2.76-i*.052;
      for(let j=0;j<9;j++)bone(rib(j*length/9),rib((j+1)*length/9),.042-j*.002,.046);
    }
  }
  for(const s of [-1,1]){
    // Cranial crest, orbital rim, mandibles and paired rostral bones.
    bone([-2,0,0],[-2.77,-.112,s*.488],.286,.323);
    bone([-2.4,.18,0],[-3.29,.016,s*.45],.096,.185);
    bone([-2.236,-.01,0],[-3.214,-.181,0],.212,.362);
    bone([-3.08,-.12,s*.412],[-5.477,-.26,s*.071],.093,.167);
    for(let i=0;i<11;i++){
      const a=i/11,b=(i+1)/11;
      const jaw=t=>[-2.332-3.227*t,-.204-.355*Math.sin(2.2*t),s*(.478+.396*Math.sin(Math.PI*t)-.431*t*t)];
      bone(jaw(a),jaw(b),.121-a*.065,.088);
      const rim=t=>[-2.829+.374*Math.cos(6.283*t),-.172+.25*Math.sin(6.283*t),s*.47];
      bone(rim(a),rim(b),.062);
    }
    const wrist=[-.425,-1.148,1.78*s];
    // Fan-shaped scapula and ridge, curved around the outside of the cage.
    const shoulder=pt(-1.522,-.628,1.019*s);
    const blade=t=>pt(-1.963+.962*t,.116+.137*Math.sin(t*Math.PI),(.632+.174*t)*s);
    for(let j=0;j<9;j++){
      const a=blade(j/9),b=blade((j+1)/9);
      for(const side of [-1,1])face(ivory,[a,b,shoulder],[0,0,side]);
      beam(ivory,a,b,.032);
    }
    beam(ivory,shoulder,blade(.356),.038);
    beam(ivory,shoulder,pt(-1.08,-.832,1.09*s),.078);
    bone([-1.555,-.015,.321*s],[-1.611,-.118,.682*s],.085,.168);
    bone([-1.611,-.118,.682*s],[-1.081,-.832,1.09*s],.125,.219);
    for(const a of [-1,1])bone([-1.081+a*.088,-.822,1.083*s],
      [wrist[0]+a*.091,wrist[1],wrist[2]],.073);
    // Four closely spaced rays fan from the carpals. The central pair
    // extend furthest, keeping a paddle silhouette at the ticket desks.
    bone([wrist[0]-.136,wrist[1],wrist[2]],[wrist[0]+.136,wrist[1],wrist[2]],.087);
    for(const i of [-1.5,-.5,.5,1.5]){
      const reach=1-.124*i*i;
      const finger=t=>[wrist[0]+(.796+.113*i)*t+.078*i,wrist[1]-.274*t-.088*Math.sin(Math.PI*t),
        wrist[2]+s*(1.116-.077*i)*t];
      const joints=reach<.8?4:6;
      for(let j=0;j<joints;j++)bone(finger(reach*j/joints),finger(reach*(j+.967)/joints),.053-j*.005);
    }
    hang(...wrist);
  }
  // Preserve the rib profiles against bright ceiling slats with a baked
  // directional key from the ticket desk and darker recessed surfaces.
  over.build(roofGroup);
  const {normal,color,position}=roofGroup.children.find(o=>o.material===ivory).geometry.attributes;
  for(let i=0;i<normal.count;i++){
    const key=-.39*normal.getX(i)+.46*normal.getY(i)+.64*normal.getZ(i);
    const age=Math.sin(position.getX(i)*14.1+position.getY(i)*9.7+position.getZ(i)*6.3);
    const light=.64+.405*key+.069*age;
    color.setXYZ(i,light,light*(1+.041*age),light*(1+.106*age));
  }
  fixture(47,4.86,85.8,0xffcb79,.83);
}

function shoal({part,world:{face},kit:k,brass}){
  // Folded metal relief above all three approaches. Each tail and dorsal
  // edge sits against the backplate, with a ridge catching the light.
  part('#072a38',48,5.327,80.135,35.594,1.72,.129);
  for(const s of [-1,1]){
    part('dark',48,5.327+s*.876,80.166,35.633,.119,.253);
    part('#b08557',48,5.327+s*.824,80.285,35.632,.031,.041);
    part('cyan',48,5.327+s*.796,80.239,35.604,.018,.061);
  }
  for(let i=0;i<116;i++){
    const j=i%3,x=30.911+.298*i,a=(x-48)*.55;
    const y=5.325+.353*Math.sin(a)+.275*(j-1)+.064*Math.sin(17*i);
    const size=.286+.117*Math.sin(6.96*i);
    const p=(u,v,d=0)=>[x+u*size,y+size*(v+u*.193*Math.cos(a)),80.2+d];
    const nose=p(-1,0),tail=p(.47,0),crest=p(-.387,.021,.108);
    const bright=i%7===0?brass:i%5===0?k.teal:k.white;
    for(const s of [-1,1]){
      const side=p(-.216,s*.284,.012);
      face(s>0?bright:k.silver,[nose,crest,side],[0,0,1]);
      face(s>0?k.silver:bright,[side,crest,tail],[0,0,1]);
    }
    face(bright,[tail,p(.953,.298,.064),p(.923,-.298,.034)],[0,0,1]);
  }
}

function atrium(api){
  const {G,part,roofPart,kit:k,layout,print,world:{lathe,model},sign,fixture,exhibit,over}=api;
  const T=G.THREE,crown=sandstonePalmCrown(T);
  shoal(api);
  const greens=[0x488856,0x68a957].map(color=>new T.MeshStandardMaterial({
    color,roughness:.65,side:T.DoubleSide,vertexColors:true,name:'abyss-palm'}));
  for(const {kind,x,y,z,w,h,d} of layout.props){
    if(kind==='planter'){
      lathe(k.marble,x,y,z,[[0,.39],[.097,.392],[.752,.579],[.79,.604],[.878,.604]],20);
      lathe(k.trim,x,.876,z,[[0,.541],[.023,.541]],20);
      lathe(api.brass,x,.736,z,[[0,.581],[.021,.598]],20);
      lathe(k.wood,x,.88,z,[[0,.116],[.551,.14],[.684,.131]],10);
      for(const [i,g] of Object.values(crown).entries()){
        const leaves=new T.Mesh(g,greens[i]);
        leaves.scale.set(1.47,1.5,1.47);leaves.position.set(x,.606,z);leaves.rotation.y=x*z;model(leaves);
      }
    }
    if(kind==='reception'){
      part('dark',x,h*.5,z,w-.18,h,d-.17);
      part('marble',x,h-.069,z,w,.141,d);
      part('cyan',x,h-.153,z,w-.047,.036,d-.047);
      part('silver',x,.137,z,w-.112,.048,d-.061);
      for(const s of [-1,1]){
        for(let i=0;i<37;i++)part('sapele',x+(i-18)*.136,.607,z+s*.729,.111,.841,.069);
        monitor(api,x+s*1.43,h,z-.165,s>0?'mural':'plankton1');
        part('trim',x+s*2.18,h+.03,z+.198,.43,.06,.366);
        exhibit('pass',x+s*2.18,h+.062,z+.198,.39,.293,0,Math.PI/2);
      }
      part('steel',x,h+.054,z+.052,.76,.108,.306);
      for(let i=0;i<3;i++){
        const u=x+(i-1)*.236;
        part('teal',u,h+.163,z+.072,.204,.291,.084);
        print(i===0?'passes':'plankton1',u,h+.206,z+.118,.187,.194);
      }
      part('teal',x,.684,z+.774,2.896,.478,.048);
      sign('ACCUEIL',x,.684,z+.805,2.731,.379,0,'#074d60');
      fixture(x,1.4,z,0x65f0f7,.7);
    }
    if(kind==='kiosk'){
      const edge=z+d/2;
      part('dark',x,h*.5,z,w-.062,h,d-.09);
      for(const s of [-1,1]){
        part('silver',x+s*.448,1.056,z,.093,2.077,d);
        part('#174454',x+s*.494,1.047,z,.013,1.902,.728);
        part('teal',x+s*.496,1.044,z+.245,.02,1.855,.068);
        part('cyan',x+s*.448,1.549,edge+.004,.021,.892,.012);
        part('trim',x+s*.448,1.024,edge+.006,.041,.051,.012);
      }
      part('teal',x,.567,edge-.038,.811,.643,.041);
      part('trim',x,1.291,edge-.013,.764,1.266,.042);
      print('passes',x,1.362,edge+.012,.601,1.047);
      part('cyan',x,1.995,edge-.039,.754,.03,.048);
      part('silver',x,.706,edge+.03,.729,.142,.119);
      part('dark',x,.713,edge+.098,.446,.054,.022);
      part('dark',x+.185,.488,edge,.246,.18,.082);
      part('light',x+.185,.488,edge+.049,.152,.083,.022);
      for(let i=0;i<3;i++)for(let j=0;j<3;j++)
        part(i===2&&j===2?'gold':'silver',x-.262+.056*i,.443+.056*j,edge+.001,.043,.033,.031);
      for(let j=0;j<4;j++)part('trim',x,.101+j*.03,edge-.027,.8,.011,.062);
    }
    if(kind==='reader'){
      part('trim',x,.12,z,w,.24,d);
      part('steel',x,.591,z,w-.055,.901,d-.082);
      part('silver',x,h-.106,z,w,.212,d);
      part('dark',x,h-.036,z-.465,.442,.134,.438);
      part('cyan',x,h+.04,z-.465,.386,.019,.324);
      exhibit('pass',x,h+.052,z-.465,.351,.263,Math.PI,Math.PI/2);
      for(const side of [-1,1]){
        part('dark',x+side*.261,.614,z,.022,.565,1.306);
        part('teal',x+side*.277,.614,z,.015,.481,1.232);
        part('silver',x+side*.282,.765,z,.017,.031,1.217);
      }
      part('dark',x,.726,z-.715,.316,.237,.041);
      for(const s of [-1,1])part('cyan',x+s*.045,.728,z-.738,.139,.031,.019,0,0,s*.57);
    }
  }
  // Light the first decision from each side of the ticket hall. The mural
  // leaves the tunnel and service headers clear on the north wall.
  for(const [x,y,z,yaw,w] of [[39.32,2.777,80.149,0,5.4],[49,3.563,95.824,Math.PI,13.57]]){
    const h=w*.3125;
    part('trim',x,y,z,w+.279,h+.279,.175);
    print('mural',x,y,z+Math.cos(yaw)*.099,w,h,yaw);
    fixture(x,y,z+Math.cos(yaw)*.449,0x57d7ff,.921);
  }
  for(const x of [30.13,65.87]){
    const s=x<40?1:-1;
    part('trim',x,3.213,89.87,.21,3.559,6.957);
    print('plankton'+Number(s>0),x+s*.116,3.213,89.87,6.781,3.365,s*Math.PI/2);
    fixture(x+s*.771,3.1,89.87,0x46e9ff,.9);
  }
  for(const x of [34.7,44.1,54.4,63.4]){
    part('trim',x,1.24,80.067,2.899,2.31,.106);
    for(const s of [-1,1]){
      part('steel',x+s*1.414,1.419,80.124,.113,2.142,.137);
      part('cyan',x+s*1.414,1.375,80.201,.046,1.971,.019);
      part('silver',x+s*.985,2.227,80.151,.082,.46,.157);
    }
    part('dark',x,2.481,80.142,2.937,.493,.208);
    sign('BILLETS',x,2.481,80.254,2.751,.372);
    part('dark',x,2.747,80.598,2.942,.087,1.142);
    part('cyan',x,2.695,81.061,2.799,.034,.105);
    fixture(x,1.72,81.17,0x94daff,.614);
  }
  for(let i=0;i<44;i++){
    const x=30.38+i*.815;
    const h=.34+.671*(1+Math.sin(i*.381));
    roofPart('#184353',x,8-h*.5,88,.172,h,15.976);
    roofPart('silver',x,8-h,88,.186,.055,15.948);
    if(i%3===1){
      roofPart('cyan',x,7.94-h,88,.088,.071,15.94);
      for(const z of [84,91.8])fixture(x,7.88-h,z,0xb6e9ff,.866);
    }
  }
  // Two lighting tracks cradle the suspended skeleton, clear of the ribs.
  for(const s of [-1,1]){
    const z=85.92+s*3.503;
    roofPart('dark',48,6.214,z,13.602,.105,.171);
    for(let x=42;x<=54;x+=2){
      roofPart('trim',x,7.065,z,.031,1.87,.031);
      over.beam(k.trim,[x,6.197,z],[x,6.026,z-s*.183],.129,.129,10);
      over.beam(k.gold,[x,6.026,z-s*.183],[x,6.015,z-s*.194],.094,.094,10);
    }
  }
  rorqual(api);
}

export function interiors(api){
  const T=api.G.THREE,over=createChasmMesher(T);
  const brass=new T.MeshStandardMaterial({name:'abyss-brass',color:0xe8ae67,roughness:.32,metalness:.46});
  const room={...api,over,brass,print:lightboxes(T,api.world),exhibit:exhibitPrint(T,api.world)};
  interpretation(room);
  lab(room);
  restaurant(room);
  atrium(room);
  over.build(api.roofGroup);
}
