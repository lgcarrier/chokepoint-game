// Run from the project root with node tools/loading/infrastructure.mjs.
// These are offline, transparent layers. Operators walk on y=220.
// Keep the foreground readable over both warm and cold versions of the poster.
import { writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';

function paint(id) {
  const width = 1672, height = 310;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const g = canvas.getContext('2d', {willReadFrequently:true});
  const ink = '#07131e', brass = ['#fff2b9','#e1ad57','#8d5325','#442816'];
  const steel = ['#b8c6c5','#748594','#3c4c5c','#182433'];
  const pi = Math.PI;
  let seed = 21362;
  const rand = (n=1) => (seed = Math.imul(1664525,seed)+1013904223 >>> 0) / 4294967296 * n;
  const pick = a => a[Math.floor(rand(a.length))];
  function gradient(x,y,u,v,...colors) {
    const p = g.createLinearGradient(x,y,u,v);
    colors.forEach((c,i) => p.addColorStop(i/(colors.length-1),c));
    return p;
  }
  const down = (y,h,...colors) => gradient(0,y,0,y+h,...colors);
  const across = (x,w,...colors) => gradient(x,0,x+w,0,...colors);
  function rect(x,y,w,h,fill) {
    g.fillStyle = fill;
    g.fillRect(x,y,w,h);
  }
  const beam = (x,y,w,h,...colors) => rect(x,y,w,h,down(y,h,...colors));
  const post = (x,y,w,h,...colors) => rect(x,y,w,h,across(x,w,...colors));
  function draw(path,fill,weight=0,stroke=ink) {
    if (fill) { g.fillStyle = fill; g.fill(path); }
    if (weight) { g.strokeStyle = stroke; g.lineWidth = weight; g.stroke(path); }
  }
  function box(x,y,w,h,r,...paint) {
    const p = new Path2D();
    p.roundRect(x,y,w,h,r);
    draw(p,...paint);
  }
  function ellipse(x,y,a,b,...paint) {
    const p = new Path2D();
    p.ellipse(x,y,a,b,0,0,2*pi);
    draw(p,...paint);
  }
  const disk = (x,y,r,...paint) => ellipse(x,y,r,r,...paint);
  const shape = (d,...paint) => draw(new Path2D(d),...paint);
  function line(x,y,u,v,stroke,weight=1) {
    g.beginPath();
    g.moveTo(x,y);
    g.lineTo(u,v);
    g.strokeStyle = stroke;
    g.lineWidth = weight;
    g.stroke();
  }
  function glow(x,y,w,h,color) {
    g.save();
    g.translate(x,y);
    g.scale(w,h);
    g.globalCompositeOperation = 'screen';
    const p = g.createRadialGradient(0,0,0,0,0,1);
    p.addColorStop(0,color);
    p.addColorStop(1,color.slice(0,7)+'00');
    rect(-1,-1,2,2,p);
    g.restore();
  }
  function label(x,y,text,size,color) {
    g.font = '900 '+size+'px Arial, sans-serif';
    g.textAlign = 'center';
    g.fillStyle = color;
    g.fillText(text,x,y);
  }
  function bolt(x,y,r=1.8) {
    disk(x,y+.6,r+1,'#081424ba');
    disk(x,y,r,down(y-r,r*2,'#eeeee2','#5e6a75','#2c3741'));
  }
  function lamp(x,y,w,hot=false) {
    const c = hot ? '#ffad39' : '#92eaff';
    box(x-w/2-3,y-5,w+6,10,2,down(y-5,10,...steel),1);
    rect(x-w/2-1,y-3,w+2,7,ink);
    rect(x-w/2,y-2,w,4,hot?'#fff4b0':'#f0ffff');
    glow(x,y,w*.9+8,14,c+'b8');
    glow(x,y,w+16,42,c+'59');
  }
  // Regional texture: keep film grain finer than the seams and aggregate.
  function wear(x,y,w,h,count,length=3) {
    for(let i=0;i<count;i++)
      rect(x+rand(w),y+rand(h),rand(length),.35+rand(1.2),pick(['#00091c40','#1a100e38','#fff4cf38']));
  }
  function tiles(x,y,w,h,dx,dy,palette) {
    rect(x,y,w,h,ink);
    for(let j=0;j<h;j+=dy) {
      for(let i=-(j/dy%2)*dx/2;i<w;i+=dx) {
        const a = Math.max(i,0), b = Math.min(w,i+dx)-a, c = Math.min(h-j,dy);
        rect(x+a,y+j,b-1,c-1,pick(palette));
        beam(x+a,y+j,b-1,c-1,'#fff8d453','#ffffff00','#00071f57');
        rect(x+a+.5,y+j+.5,b-2,.7,'#fff7d477');
      }
    }
    wear(x,y,w,h,w*h/18);
  }
  function ridges(base,palette) {
    for (let i=0;i<palette.length;i++) {
      const y = base+i*11;
      let ridge = 'M0 215';
      for(let x=-10;x<width+28;x+=22)
        ridge+='L'+x+' '+(y+Math.cos(x/63+i)*6+Math.sin(x/95-i)*9+rand(7));
      shape(ridge+' V215Z',palette[i]);
    }
  }

  function gorge() {
    const masonry = ['#705544','#9d7450','#a37e63','#94735b','#8d6a52'];
    const sand = ['#ffe4ae','#d3ad79','#926848','#553725'];
    const iron = ['#879183','#254047','#06171b'];
    ridges(158,['#417e7569','#275248ad','#173931']);
    // Ochre rooftops follow the river bank behind the arcade.
    for(let x=0;x<width;) {
      const w = 23+rand(34), y = 162+rand(20)-12*Math.sin(x/83);
      rect(x,y,w,210-y,pick(['#77583c','#996640','#8a765d','#5c5647']));
      shape('M'+(x-3)+' '+y+'l7 -8h'+(w-8)+'l7 8z',down(y-8,9,'#a95b36','#572b20'),1,'#462d20');
      for(let u=x+5;u<x+w-3;u+=9)
        rect(u,y+6,4,7,pick(['#edb25e','#cd8b4c','#382f26']));
      x+=w+2;
    }
    beam(0,152,width,62,'#18453c00','#11353a8c','#0a1d24f7');

    tiles(0,225,width,87,46,17,masonry);
    for(let x=105;x<width+10;x+=210) {
      g.save();
      g.translate(x,335);
      disk(0,0,90,down(-95,80,'#080f12','#19393c','#236565'),4,'#3d2c23');
      for(let j=-8;j<=8;j++) {
        g.save();
        g.rotate(j*.177);
        shape('M-7 -83L-9 -101H9L7 -83Z',pick(sand.slice(1,3)),1,'#4e352a');
        line(-8,-100,-7,-83,'#ffdca649',2);
        g.restore();
      }
      g.restore();
    }
    for(let x=0;x<width;x+=21) {
      rect(x,228,21,9,'#184a50');
      shape('M'+x+' 233l5 -4 5 4 5 -4 5 4 -5 4 -5 -4 -5 4Z','#fff1bd');
      disk(x+10,233,1.9,'#fcc565');
    }
    beam(0,237,width,4,...sand);
    // Wrought iron handrail with turned finials and inset glazed crosses.
    for(let x=0;x<width;x+=22) {
      post(x-1.5,158,4,47,...iron);
      shape('M'+x+' 163l6 9 -6 11 -6 -11Z',null,2,'#162c30');
      disk(x,172,2,'#f2bf6c');
    }
    for(const y of [154,187,200]) beam(0,y,width,5,...iron);
    for(let x=90;x<1484;x+=176) {
      post(x-11,142,22,67,...sand);
      post(x-8,148,16,49,'#236369','#224149','#092e38');
      shape('M'+x+' 154l6 18 -6 18 -6 -18Z','#c08242',1.4,'#ffdd90');
      disk(x,172,3,'#0b5552');
      for(const y of [137,199]) beam(x-16,y,32,8,...sand);
      disk(x,132,6,down(126,12,...brass));
      if(x>90 && (x-90)%352===0) {
        post(x-3,106,6,33,...iron);
        beam(x-8,105,16,5,...brass);
        shape('M'+(x-10)+' 86h20l-4 20h-12Z',down(86,20,'#ed9239','#fffec1','#f9b551'),2.4);
        for(const d of [-4,4]) line(x+d,86,x+d*.67,106,'#784626',1.5);
        shape('M'+(x-14)+' 86l14 -11 14 11Z',down(75,10,...iron),1);
        disk(x,75,2.7,'#fdda88');
        glow(x,96,41,48,'#ff9f26ba');
        glow(x,96,16,21,'#ffb940cc');
      }
    }

    function vine(x,y,h) {
      for(let j=0;j<h;j+=2) {
        const u=x+Math.sin(j/8)*4+rand((h-j)*.6)-(h-j)*.3;
        ellipse(u,y+j,5,4,pick(['#122d1f','#28603b','#758632','#386132']));
        if(rand()>.33) {
          disk(u+1,y+j-2,3.8,pick(['#b32445','#dd3445','#f0565d']));
          disk(u+2,y+j-3,1.2,'#ffe097');
        }
      }
    }
    function roof(x,y,w) {
      beam(x,y,w,12,...sand);
      for(let a=x;a<x+w;a+=10) {
        beam(a,y+3,8,12,'#612d24','#ce7849','#963b28');
        ellipse(a+4,y+13,4,2.6,'#633126',1,'#e39860');
      }
    }
    // A produce stand faces the entrance to the church courtyard.
    for(const x of [6,111]) post(x,96,9,114,'#c6834d','#64341d','#371f16');
    for(let x=-5;x<129;x+=13) {
      const col = (x+5)%26 ? ['#419691','#164346'] : ['#f5daa0','#bc905a'];
      beam(x,64,13,31,...col);
      disk(x+6.5,95,6.5,col[1],1,'#35251d');
    }
    roof(-7,51,130);
    for(let i=0;i<96;i++) {
      const x=rand(93);
      disk(x,155+rand(11)+5*Math.cos(x/8),5,down(150,17,'#ffd64b',x<45?'#b3351b':'#738031'));
    }
    for(let y=164;y<207;y+=11) beam(-5,y,113,11,'#ba804c','#905532','#361d18');
    vine(13,55,68);
    // Gate with alternating sandstone and terra cotta voussoirs.
    tiles(1444,45,234,167,46,22,['#d7a96e','#bd955f','#bb8457']);
    const a=1556;
    shape('M1490 214V137A66 66 0 0 1 1622 137V214Z',down(71,143,'#351611','#bd6032','#ffdfa0'),5,'#593828');
    for(let i=-6;i<=6;i++) {
      g.save();
      g.translate(a,137);
      g.rotate(i*pi/13);
      shape('M-8 -66L-10 -85H10L8 -66Z',i%2?'#e8b982':'#b06139',1,'#683d24');
      g.restore();
    }
    for(const x of [1480,1632]) {
      post(x-10,135,20,77,...sand);
      for(const y of [131,195]) beam(x-15,y,30,13,...sand);
      vine(x-10,35,60);
    }
    for(const x of [1492,1600]) {
      for(let u=0;u<21;u+=7) post(x+u,133,7,79,'#91552c','#4a271a');
      for(const y of [144,184]) beam(x,y,21,5,...iron);
    }
    beam(a-58,129,116,6,...brass);
    for(let i=-4;i<=4;i++) line(a,131,a+57*Math.sin(i*.345),131-52*Math.cos(i*.345),'#594021',2.2);
    post(a-6,87,12,36,...brass);
    beam(a-15,96,30,7,...brass);
    roof(1435,22,242);
    for(const x of [1446,1463,1653,1663,294,673,1030,1324])
      vine(x,x>1430?32:150,x>1430?84:41);
    glow(a,181,80,86,'#ffac47ca');
    beam(0,206,width,22,'#663b24','#dfb87f','#e7c48e','#896448','#583722');
    for(let x=0;x<width;x+=53) line(x+5,206,x,227,'#634024',1.5);
    wear(0,207,width,20,2700);
    wear(1450,45,220,165,1800);
    for(const x of [90,442,794,1146,a]) glow(x,214,68,14,'#ffb445b0');
  }

  function spillway() {
    const enamel = ['#78b7b4','#30686c','#153d46','#0c2531'];
    const concrete = ['#c1c4be','#979f99','#687777','#354249'];
    ridges(124,['#5476876f','#315163bc','#193847']);
    for(let x=0;x<width;x+=4+rand(10)) {
      const y=183+16*Math.sin(x/76);
      const h=rand(37)+12;
      for(let j=0;j<3;j++) {
        const size=h*(.1+j*.04);
        shape('M'+x+' '+(y-h+j*h*.22)+'l'+size+' '+(h*.57)+'h-'+(2*size)+'Z',pick(['#15353c','#254444','#14333e']));
      }
    }
    beam(0,157,width,64,'#263f4600','#3b616b','#0d2532');
    // Three sluices behind the service bridge. Spray overlaps the bases.
    for(let i=0;i<3;i++) {
      const x=307+350*i;
      beam(x,124,350,92,'#4c6269','#202f3c',ink);
      beam(x,149,350,61,'#225561','#497986','#b2ccd4');
      for(let j=0;j<580;j++) {
        const u=x+rand(345), y=151+rand(53);
        rect(u,y,1+rand(4),rand(29),pick(['#f7f6e841','#133d4b58','#a7dfe82e']));
      }
      for(let j=0;j<125;j++)
        ellipse(x+rand(350),193+rand(20),1+rand(6),1+rand(5),'#f7f6e830');
      beam(x,117,350,8,...concrete);
      for(let u=x+28;u<x+346;u+=36) rect(u,107,2,11,ink);
      rect(x,106,350,2,'#263741');
      for(const y of [130,144]) beam(x,y,350,5,...enamel);
      for(let u=x+30;u<x+311;u+=48) {
        line(u,131,u+24,145,'#54757b',3);
        line(u+24,145,u+48,131,'#54757b',3);
      }
      rect(x+154,119,42,27,'#152a33');
      rect(x+157,121,36,22,'#e7b452');
      label(x+175,139,'0'+(i+1),18,ink);
      glow(x+175,132,46,19,'#fff7a135');
    }
    for(let x=307;x<=1357;x+=350) {
      post(x-25,89,50,123,...concrete);
      beam(x-30,86,60,8,...enamel);
      rect(x-16,99,32,98,ink);
      post(x-13,105,26,83,...enamel);
      for(let y=110;y<180;y+=6) rect(x-11,y,22,4,'#091621');
      for(const u of [-10,9]) post(x+u,98,3,91,...steel);
      disk(x,114,12,ink,3,'#daa345');
      for(let a=0;a<2*pi;a+=pi/3)
        line(x,114,x+12*Math.cos(a),114+12*Math.sin(a),'#e8ac50',2);
      disk(x,114,4,'#ffd476');
      lamp(x,83,28);
      wear(x-24,93,48,111,210);
    }
    // An open lattice transmission tower and suspended lines.
    post(281,58,6,103,...steel);
    for(let j=0;j<3;j++) {
      const y=44+j*30;
      const end=62+11*j;
      shape('M0 '+(y+17)+'L20 '+(y+14)+' M134 '+(y+14)+' Q222 '+(y+50)+' 281 '+end,null,1.4,'#132534');
      beam(275,end-1,12,3,...steel);
      beam(14,y,128,4,...steel);
      for(const x of [20,134]) {
        line(x,y,78,y-21,'#233646',3);
        for(let k=0;k<4;k++) beam(x-3,y+k*3+4,7,3,...enamel);
      }
    }
    for(let i=0;i<6;i++) {
      const y=32+i*30, w=8+i*6;
      for(const d of [-1,1]) {
        line(78+d*w,y,78-d*(w+6),y+30,'#0d2030',3.5);
        line(78+d*w,y,78+d*(w+6),y+30,'#25394a',6);
      }
    }
    lamp(78,30,10,true);

    // Enamel gatehouse and the turbine hall's winged lightning emblem.
    tiles(1455,45,218,169,79,48,['#687878','#898d86','#7b8480']);
    for(const x of [1462,1627]) {
      post(x,52,35,157,...enamel);
      for(let y=71;y<201;y+=15) beam(x+4,y,27,10,'#d2f2ee','#637885');
    }
    beam(1446,36,228,18,...enamel);
    beam(1443,34,232,5,...brass);
    rect(1502,82,120,130,ink);
    for(const x of [1508,1564]) {
      beam(x,88,52,125,'#9ab5b8','#41606b','#253c49','#132a32');
      rect(x+4,95,44,53,ink);
      beam(x+7,98,38,47,'#ffd776','#bf663b','#442d22');
      for(let y=100;y<149;y+=14) rect(x+7,y,38,2,'#472f22');
      for(let u=x+13;u<x+45;u+=13) rect(u,98,2,47,'#472f22');
      beam(x+5,161,42,5,...brass);
      for(let y=179;y<199;y+=4) beam(x+9,y,34,3,...steel);
    }
    for(const side of [-1,1]) {
      for(let j=0;j<3;j++)
        beam(1562+(side>0?9:-48+j*6),48+7*j,39-j*6,6,...brass);
    }
    disk(1562,56,22,'#0e3545',3,'#dba957');
    shape('M1565 39l-14 21h10l-4 14 16 -23h-11l7 -12Z','#ffcc60');
    lamp(1562,82,62,true);
    glow(1562,137,86,78,'#ffc04a57');
    // Rail, amber service boxes and the exposed penstock supply lines.
    for(let x=6;x<1450;x+=83) {
      post(x,157,8,57,...steel);
      beam(x-3,198,14,11,...enamel);
      if(x%166===6) {
        post(x-2,164,12,17,...brass);
        line(x-1,174,x+10,166,ink,3);
        line(x-1,181,x+10,173,ink,3);
      }
    }
    for(const y of [151,182]) beam(0,y,1456,6,...steel);
    for(const x of [84,582,1080,1412]) {
      post(x-7,141,16,68,...enamel);
      lamp(x+1,144,17,true);
    }
    beam(0,208,width,16,'#14222c','#82959b','#465656','#c3cdcc');
    beam(0,224,width,12,...enamel);
    beam(0,236,width,74,ink,'#26313a','#080e17');
    for(let x=0;x<width;x+=94) {
      for(let i=0;i<5;i++) {
        shape('M'+(x+i*12)+' 235l6 -10h7l-6 10Z','#e9ad3e');
      }
    }
    beam(0,242,width,15,'#48180f','#cb7847','#813521','#221418');
    beam(0,259,width,21,...enamel);
    for(let x=19;x<width;x+=94) {
      post(x,222,13,80,...steel);
      bolt(x+6,230);
      bolt(x+6,250);
      bolt(x+6,269);
    }
    wear(0,209,width,56,3300,6);
    glow(1562,216,103,22,'#ffb251d4');
  }

  function line42() {
    const blue = ['#497db0','#215599','#173d76','#0b2544'];
    const tile = ['#849393','#909896','#777f88','#8a9198'];
    const amber = '#ffb947';
    // Glazed tile returns visible beyond the rolling stock.
    const platform = (x,w) => {
      tiles(x,57,w,155,28,13,tile);
      beam(x,52,w,12,...blue);
      beam(x,157,w,51,...blue);
      beam(x,156,w,3,...brass);
      post(x-1,52,10,158,...steel);
      beam(x-7,40,w+7,15,...steel);
      beam(x-9,36,w+9,6,'#ffd596','#ee811a','#73422b');
    };
    platform(-8,196);
    platform(1412,271);
    // Window gaskets, moulded seats, suspended hand straps and reflections.
    function windowPanel(x,y,w,h,glass) {
      box(x,y,w,h,4,ink,2,'#7c8b98');
      const top=y+4;
      beam(x+4,top,w-8,h-8,'#f6ce7b','#997248','#30353f','#131e2d');
      rect(x+5,y+7,w-10,3,'#fff5ab');
      rect(x+4,y+h-15,w-8,9,'#116376');
      for(let i=x+11;i<x+w-7;i+=19) {
        line(i,y+11,i,y+20,'#2d2a28',1.5);
        shape('M'+i+' '+(y+17)+'l-4 6h8Z',null,1.5,amber);
        box(i-4,y+h-21,10,10,2,'#155669',1,'#5392a0');
      }
      if(glass) {
        beam(x+3,y+4,w-6,h-8,'#0c202d25','#142c4097','#0f3044b3');
        shape('M'+(x+w*.55)+' '+(y+4)+'h14l-19 '+(h-8)+'h-14Z','#c5f6ff2e');
      }
    }
    // Two linked cars. The open door frames the arrival platform.
    for(const x of [151,773]) {
      const y=87;
      box(x,y,616,125,12,down(y,126,...blue),3);
      beam(x+14,83,585,9,...steel);
      for(let u=x+23;u<x+563;u+=173) {
        beam(u,76,57,8,...steel);
        for(let j=4;j<55;j+=4) rect(u+j,77,2,5,ink);
      }
      beam(x+3,y+8,610,9,'#a4b0b7','#697d91','#46556b');
      beam(x+4,y+17,608,4,'#fead54','#c46728');
      rect(x+4,109,608,56,'#61738b');
      beam(x+4,183,607,3,'#ffc358','#f27827');
      beam(x+3,189,609,22,'#374658','#112030','#061221');
      for(let u=x+9;u<x+550;u+=28) {
        rect(u,193,21,10,ink);
        for(let k=0;k<3;k++) rect(u,193+k*3,20,1,'#3a5262');
      }
      for(let j=0;j<3;j++) {
        const u=x+22+j*188;
        windowPanel(u,112,97,50,true);
        line(u+48,112,u+48,162,ink,4);
        if(j===1) {
          windowPanel(u+108,106,73,101,false);
          beam(u+112,172,64,33,'#526172','#354554','#1d2a34');
          rect(u+114,117,3,82,amber);
          rect(u+172,117,3,82,amber);
          lamp(u+144,105,46);
          glow(u+143,157,51,86,'#ffc15590');
        } else {
          rect(u+107,106,73,103,ink);
          for(const d of [u+109,u+145]) {
            beam(d,108,33,98,'#8e9eb0','#62778a','#2c4253');
            windowPanel(d+4,115,25,45,true);
            rect(d,182,33,4,'#ec8533');
            rect(d+3,166,26,2,'#132538');
          }
        }
        bolt(u+1,174);
        bolt(u+96,174);
        if(!j) {
          rect(u+28,170,41,10,'#143d73');
          label(u+48,178,'74'+(x===151?'12':'13'),9,'#d5edfa');
        } else {
          for(let k=0;k<3;k++) line(u+38+k*7,179,u+44+k*7,169,'#e1e9e8',4);
        }
      }
      wear(x+6,99,601,107,950);
    }
    for(let x=758;x<781;x+=4) post(x,98,4,114,'#586779','#0c1821');
    // Cab, LED route display and twin sealed beams.
    shape('M1361 91h34l33 82v42h-67Z',down(91,128,...blue),2);
    shape('M1367 109h28l18 50h-46Z',down(109,50,'#18202f','#325877','#0c1f31'),3,ink);
    line(1374,152,1394,118,'#ffffff42',6);
    for(const x of [1400,1417]) {
      disk(x,185,7,'#fffed9',3);
      glow(x,185,31,22,'#bde7ff90');
    }
    rect(1374,201,64,6,ink);
    box(5,75,132,39,2,ink,2,'#386193');
    label(71,102,'42  FRIMAS',20,amber);
    lamp(70,54,87);
    for(let y=80;y<110;y+=2) rect(10,y,116,.8,'#06182b44');
    glow(68,94,77,25,'#ff992529');
    // Platform seating, a westbound marker and an inset door with glazed panels.
    for(const x of [18,106]) post(x,177,6,33,...steel);
    for(const y of [151,160,169,181]) beam(8,y,117,8,'#d99047','#7f4d2b','#341f17');
    for(const x of [1461,1638]) {
      post(x-8,45,23,165,...blue);
      beam(x-8,51,23,7,...brass);
      beam(x-8,198,23,12,...steel);
    }
    rect(1483,60,150,151,ink);
    for(const x of [1487,1559]) {
      beam(x,89,68,122,...steel);
      windowPanel(x+8,97,52,65,true);
      beam(x+5,170,57,4,...brass);
    }
    rect(1495,59,38,28,'#1e5091');
    label(1514,81,'42',23,'#ffffff');
    for(let x=1547;x<1613;x+=24) {
      line(x,65,x+8,73,amber,5);
      line(x,81,x+8,73,amber,5);
    }
    lamp(1557,43,116);
    beam(0,208,width,16,'#34394a','#96a3ae','#575e72','#374044');
    for(let x=0;x<width;x+=46) line(x,209,x-10,224,'#1b283b',1.4);
    beam(0,223,width,10,'#fff08f','#ffaf26','#9a4915');
    for(let x=0;x<width;x+=8) {
      disk(x,227,2.3,'#975c1c');
      disk(x,226.5,1.8,'#ffe788');
    }
    tiles(0,233,width,82,43,20,['#153250','#173562','#284266','#112f51']);
    // Reserve the first tile course for the loading bar.
    for(let x=0;x<width;x+=178) lamp(x,269,47);
    for(const x of [71,504,1123,1409,1557]) glow(x,216,101,13,'#cafbffd8');
  }

  function ferry() {
    const white = ['#fffae0','#e0dcc8','#a8b1af','#566d77'];
    const teal = ['#609ca5','#27747b','#154850','#0e2736'];
    const red = ['#ffb260','#ff722e','#ba3515','#7a2817'];
    // Village on the far bank and a working channel light.
    ridges(146,['#76999f5b','#304d5b8f','#192935']);
    for(let x=0;x<width;x+=16+rand(60)) {
      const w=12+rand(25), y=155+rand(13);
      rect(x,y,w,177-y,'#213340');
      shape('M'+(x-2)+' '+y+'l'+w*.45+' -7 '+w*.65+' 7Z','#1b2835');
      for(let u=x+3;u<x+w-3;u+=6) rect(u,y+3,2.5,3,pick(['#d7b47e','#475668']));
    }
    shape('M1200 174l11 -74h18l11 74Z',across(1200,40,...white),1);
    shape('M1205 145l4 -20h22l4 20Z',across(1205,30,...red));
    rect(1205,97,30,4,ink);
    rect(1211,82,18,15,'#ffcf58');
    shape('M1206 82l14 -11 14 11Z',down(71,11,...red),1);
    for(const x of [1211,1217,1224,1229]) rect(x,82,1.5,16,ink);
    glow(1220,89,42,38,'#ffbd3599');
    glow(1220,89,110,15,'#ffde6c60');
    beam(0,173,width,48,'#386571','#204959','#102335');
    for(let j=0;j<1560;j++) rect(rand(width),174+rand(36),1+rand(23),.4+rand(),pick(['#aeceda5e','#13293577','#f1d99226']));
    // Rail tubes and polished teak cap. Recessed warm courtesy lights.
    for(let x=42;x<1470;x+=98) {
      post(x,147,8,67,...white);
      beam(x-4,198,16,12,...teal);
      if(x%196===42) lamp(x+4,201,10,true);
    }
    for(const y of [172,192]) beam(0,y,1470,5,...white);
    beam(0,147,1470,8,'#ffe896','#c97f32','#723315','#351609');
    for(const x of [434,926,1318]) {
      disk(x,171,29,null,2,'#f0dbac');
      disk(x,171,23,null,15,'#2f1c18');
      disk(x,170,23,null,12,down(142,56,...red));
      for(let j=0;j<4;j++) {
        g.save();
        g.translate(x,170);
        g.rotate(pi*.25+pi*.5*j);
        post(-5,-30,10,15,...white);
        g.restore();
      }
      disk(x,170,25,null,1,'#ffefa27d');
    }
    // Twin davits with cable drums and the orange rescue launch.
    for(const x of [12,241]) {
      const side=x===12?1:-1;
      g.save();
      g.translate(x,0);
      g.scale(side,1);
      shape('M-9 209V44Q-9 32 3 32H49V43L12 61V209Z',across(-9,23,...white),2);
      beam(-10,59,24,10,...teal);
      disk(48,38,7,ink);
      bolt(48,38,3);
      line(47,42,47,112,ink,2.5);
      line(50,42,50,112,'#9e8962',1.5);
      disk(2,184,14,ink,2,'#aebcbe');
      disk(2,184,9,down(175,18,...brass));
      bolt(2,184);
      g.restore();
    }
    shape('M12 108Q65 99 129 104T241 104L218 143Q210 151 188 151H74Q34 150 12 108Z',down(104,47,...red),2);
    shape('M14 108Q65 99 129 104T238 104',null,5,'#ffe0ae');
    shape('M23 115Q43 144 65 115Q93 143 117 115Q146 144 169 115Q194 141 226 115',null,1.8,'#613229');
    label(188,136,'03',17,'#fffcea');
    for(const x of [23,64,117,169,226]) bolt(x,114,2.4);
    for(const x of [31,75,146,203]) rect(x,102,13,8,'#fff9e3');
    // Café entrance, brass scuttles and the vessel name on the fascia.
    function porthole(x,y,r) {
      disk(x,y,r+4,ink);
      disk(x,y,r+2,down(y-r,r*2,...brass));
      disk(x,y,r-3,down(y-r,r*2,'#152234','#166075','#97cdd9'),2);
      line(x-r*.4,y+r*.3,x+r*.3,y-r*.45,'#d7f5ff52',r*.28);
      for(let j=0;j<6;j++) disk(x+r*Math.cos(pi*j/3),y+r*Math.sin(pi*j/3),1,ink);
    }
    beam(1458,45,216,175,...white);
    for(let x=1465;x<1670;x+=36) {
      rect(x,43,1,160,'#2b50525e');
      for(let y=50;y<206;y+=26) bolt(x+4,y,1.2);
    }
    beam(1455,157,221,22,...teal);
    beam(1456,177,220,4,...brass);
    beam(1457,197,224,17,ink,'#173745');
    beam(1445,21,230,24,...teal);
    beam(1441,18,237,6,...white);
    label(1557,39,'T R A V E R S E',16,'#fff6ce');
    for(const x of [1481,1643]) porthole(x,106,16);
    box(1503,58,112,160,18,down(58,159,...steel),3);
    box(1509,64,100,150,15,down(64,152,...white),2);
    porthole(1559,104,24);
    rect(1514,153,90,23,'#23616a');
    for(const y of [89,171]) beam(1503,y,18,15,...brass);
    disk(1590,142,8,ink);
    disk(1590,142,6,down(136,12,...brass));
    beam(1561,140,34,5,...brass);
    lamp(1558,53,54,true);
    glow(1558,76,86,77,'#ffb44e82');
    beam(0,209,width,17,'#152c3a','#437885','#2e5663','#153344');
    for(let x=0;x<width;x+=60) line(x+5,209,x,226,'#102939',1.1);
    wear(0,209,width,13,2200,7);
    // A navy rubbing strake under the progress bar keeps its amber fill legible.
    beam(0,225,width,85,...steel);
    beam(0,226,width,7,...white);
    beam(0,234,width,2,...brass);
    beam(0,236,width,27,...teal);
    beam(0,263,width,37,...white);
    for(let x=45;x<width;x+=100) {
      porthole(x,279,11);
      rect(x+49,235,1,64,'#3e5b64');
      for(let y=240;y<300;y+=12) bolt(x+45,y,1.4);
      if(x%200===45) glow(x,214,42,10,'#ffb85eb8');
    }
    glow(1558,214,85,17,'#ffb856c9');
    wear(0,236,width,64,2510);
  }

  const scenes = {gorge, spillway, line42, ferry};
  scenes[id]();
  const image = g.getImageData(0,0,width,height);
  const pixels = image.data;
  for(let i=0;i<pixels.length;i+=4) {
    if(!pixels[i+3]) continue;
    const d=(rand()+rand()+rand()-1.5)*18;
    for(let j=0;j<3;j++) pixels[i+j]+=d;
  }
  g.putImageData(image,0,0);
  return canvas.toDataURL('image/webp',.91).split(',')[1];
}

const browser = await chromium.launch({channel:process.env.CHROME_CHANNEL || 'chrome'});
try {
  const page = await browser.newPage();
  for(const id of ['gorge','spillway','line42','ferry']) {
    const webp = Buffer.from(await page.evaluate(paint,id),'base64');
    await writeFile('assets/launcher/loading/decks/'+id+'.webp',webp);
    console.log(id,webp.length);
  }
} finally {
  await browser.close();
}
