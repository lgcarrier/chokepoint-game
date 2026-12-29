// Bake the Québec foregrounds with `node tools/loading/urban.mjs [deck]`.
// No game code or remote inputs. Keep the cast's contact line at y=220.
import { writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';

function paint(id) {
  const canvas = document.createElement('canvas');
  const w = canvas.width = 1672;
  const h = canvas.height = 310;
  const g = canvas.getContext('2d', {willReadFrequently:true});
  let seed = 1967;
  const rand = (n = 1) => n * ((seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296);
  const pick = a => a[Math.floor(rand(a.length))];
  const box = (x,y,a,b,fill) => { g.fillStyle=fill; g.fillRect(x,y,a,b); };
  const grad = (x,y,X,Y,...colors) => {
    const f = g.createLinearGradient(x,y,X,Y);
    colors.forEach((color,i) => f.addColorStop(i/(colors.length-1),color));
    return f;
  };
  const beam = (x,y,a,b,...colors) => box(x,y,a,b,grad(x,y,x,y+b,...colors));
  const post = (x,y,a,b,...colors) => box(x,y,a,b,grad(x,y,x+a,y,...colors));
  function ellipse(x,y,a,b,fill,angle=0) {
    g.beginPath();
    g.ellipse(x,y,a,b,angle,0,Math.PI*2);
    g.fillStyle=fill;
    g.fill();
  }
  const path = (d,fill) => { g.fillStyle=fill; g.fill(new Path2D(d)); };
  const line = (d,stroke,size=1) => { g.strokeStyle=stroke; g.lineWidth=size; g.stroke(new Path2D(d)); };
  function glow(x,y,a,b,tone) {
    g.save();
    g.translate(x,y);
    g.scale(a,b);
    const f=g.createRadialGradient(0,0,0,0,0,1);
    f.addColorStop(0,tone);
    f.addColorStop(1,tone.slice(0,7)+'00');
    g.globalCompositeOperation='screen';
    box(-1,-1,2,2,f);
    g.restore();
  }
  function bulb(x,y,r) {
    glow(x,y,r*6,r*6,'#ff9123bf');
    ellipse(x,y,r,r,grad(x,y-r,x,y+r,'#fff5c0','#fffffa','#ffc461'));
    glow(x,y,r*2,r*2,'#ffcb71ac');
  }
  function wood(x,y,a,b) {
    post(x,y,a,b,'#cea172','#886042','#49342c');
    for(let k=0;k<a*1.8;k++) box(x+rand(a),y+rand(b*.65),rand(1.6),rand(b*.35),'#23151b40');
  }
  function leaves(x,y,a,b,palette) {
    for(let j=0;j<2;j++) for(let i=0;i<a*b/5;i++) {
      const r=Math.sqrt(rand()), t=rand(Math.PI*2);
      const u=x+Math.cos(t)*r*a, v=y+Math.sin(t)*r*b-j*b*.4;
      const shade=palette[Math.floor(rand(2))+j];
      ellipse(u,v,1+rand(3),1+rand(1.5),shade,rand(3));
    }
  }
  function sill(x,y,a) {
    beam(x,y,a,8,'#fff6ce','#b3a993','#797365','#474546');
    box(x,y+8,a,3,'#2c253055');
  }

  function beton() {
    // Offset housing modules above the river, behind the glass parapet.
    for(let i=0;i<22;i++) {
      const x=i*74-5, height=1+Math.floor(rand(3));
      for(let k=0;k<height;k++) {
        const u=x+Math.floor(rand(3))*13, y=162-k*25;
        post(u,y,73,28,'#494547','#786e61','#5b5958');
        box(u,y,73,2,'#a89372');
        box(u+65,y+2,8,21,'#322929');
        box(u+64,y+2,1,21,'#e4cb8c');
        for(let j=0;j<6;j++) {
          const light=rand()<.23;
          beam(u+9+j*9,y+4,8,15,'#253343',light?'#f4b760':'#517488',light?'#ac6336':'#273740');
        }
        box(u,y+21,73,6,'#27272d99');
      }
    }
    beam(0,112,w,97,'#25455300','#233444aa','#061a23');
    for(let x=0;x<w;x+=96) {
      beam(x,152,96,52,'#3974827a','#0e4559cb','#0e212e');
      path('M'+x+' 152h49l-35 49h-14z','#b7d7d027');
      post(x,148,6,60,'#b1a894','#35414b','#243340');
      box(x+94,151,1,54,'#e2fcf579');
      for(const y of [158,194]) ellipse(x+3,y,1.5,1.5,'#f8e9ac');
    }
    beam(0,146,w,7,'#fce1b0','#b17345','#5b372a','#111e26');
    // Ribbed roof lanterns, washed from below.
    for(const x of [402,1081]) {
      g.save();
      g.translate(x,193);
      path('M-57 0Q-35 -40 0 -40T57 0Z',grad(0,-40,0,0,'#0b283a','#478aa3','#b9e3de','#ffb85d'));
      for(const p of [15,38,57]) for(const d of [-1,1])
        line('M0 -40 Q'+p*d*.64+' -40 '+p*d+' 0','#111e2a',3);
      line('M-43 -20H43','#162832',2);
      beam(-20,-42,40,7,'#d9e5da','#456079','#17272d');
      beam(-61,-3,122,13,'#f5d288','#586368','#1a282f');
      glow(0,-4,85,20,'#fe9e3d7f');
      g.restore();
    }
    // Birch bark, cedar planters and spherical walkway lights.
    for(const [x,size] of [[68,1],[600,.68],[1285,.9]]) {
      g.save();
      g.translate(x,177);
      g.scale(size,size);
      line('M0 0L-4 -46L-31 -94M-4 -46L17 -76L28 -119','#c4bca8',5);
      post(-5,-127,9,134,'#716a5e','#fff5da','#af9580');
      for(let i=0;i<44;i++) box(-5+rand(7),-rand(105),3,rand(2.2),'#3e3836');
      for(const [a,b] of [[-33,-80],[20,-90],[-14,-111],[37,-106],[5,-131]]) {
        leaves(a,b,31,27,['#122624','#274539','#689346']);
        leaves(a-5,b-16,20,12,['#446939','#7f9b41','#aeae41']);
      }
      g.restore();
      const width=152;
      const u=x-width/2;
      for(let j=0;j<6;j++) leaves(u+16+j*24,171,17,10,['#17372a','#466f37','#93a342']);
      for(let j=0;j<60;j++) ellipse(u+5+rand(width-10),169-rand(14),2,2,pick(['#da3947','#ffaf5c','#b53626']));
      box(u,176,width,32,'#2b2627');
      for(let j=0;j<width;j+=5) wood(u+j,175,4,32);
      for(const p of [u,u+width-8]) post(p,174,8,34,'#d9d4c3','#797671','#3a3d44');
      sill(u-2,172,width+4);
    }
    for(const x of [217,775,1399]) {
      post(x-3,99,7,104,'#dfbb7f','#35434c','#111e23');
      post(x-7,183,15,21,'#f2d694','#3c4145','#181b23');
      bulb(x,97,12);
      beam(x-7,108,14,5,'#8d6d43','#142939');
      glow(x,199,66,11,'#ffce6f8a');
    }
    // Lit cedar-lined elevator portal and cast concrete formwork.
    post(1456,33,225,171,'#b8b2a0','#cfbc9f','#736c64');
    for(let j=0;j<240;j++) box(1457+rand(210),34,rand(2),rand(168),'#382f3411');
    for(let j=0;j<6;j++) for(const y of [42,90,140,191]) {
      const x=1466+j*39;
      ellipse(x,y+1,2,2,'#d2cbbb');
      ellipse(x,y,2,2,'#5b564e');
    }
    sill(1447,26,227);
    box(1480,59,119,145,'#18232b');
    for(let i=0;i<10;i++) wood(1608+i*7,60,6,144);
    for(const x of [1487,1540]) {
      post(x,78,51,125,'#40515c','#9a9b89','#576674');
      beam(x+4,83,43,111,'#507c83','#244451','#1c2732');
      path('M'+(x+4)+' 84h43v20l-43 47z','#d0faf52a');
      box(x+4,150,43,4,'#cb9957');
    }
    box(1495,66,89,4,'#fff9c1');
    glow(1540,69,88,24,'#ffbd52ae');
    box(1612,81,54,37,'#133537');
    g.font='bold 30px sans-serif';
    g.fillStyle='#ffe0a1';
    g.fillText('67',1621,111);
    // Terrazzo promenade over a ceramic river frieze.
    beam(0,203,w,17,'#636365','#d2c2a9','#b3a084','#ecd5ae');
    beam(0,220,w,90,'#38404a','#262d35','#101928');
    for(let x=0;x<w;x+=64) {
      line('M'+x+' 204l-9 16','#645849',1.5);
      box(x,224,61,23,'#1d4851');
      for(let j=0;j<6;j++) {
        const y=238-Math.sin(j*1.047)*5;
        box(x+2+j*10,y,9,4,'#519999');
        box(x+2+j*10,y-4,9,3,'#9fc3b0');
      }
      ellipse(x+43,230,4,4,'#e9a346');
      box(x,249,62,60,'#343636');
      box(x,249,62,3,'#514f4a');
    }
    box(0,220,w,2,'#8c603b');
  }

  function ruelle() {
    // Rear façades echo Montréal triplexes, across the courtyard.
    for(let x=0;x<w;x+=140) {
      const y=140+rand(40);
      beam(x,y,140,78,pick(['#523137','#5e3b34','#3c5045']),'#251f2c');
      beam(x,y-7,140,8,'#b7a384','#4a3530','#181620');
      for(let j=0;j<5;j++) {
        const u=x+7+26*j;
        box(u,y+8,19,32,'#171b25');
        beam(u+2,y+10,15,28,'#262c34',rand()<.52?'#c57d41':'#664940');
        box(u+8,y+11,2,27,'#231d21');
        box(u,y+17,18,2,'#231d21');
      }
    }
    beam(0,145,w,60,'#21152600','#2e1618a9');
    // Ironwork with bent scrolls and cast rosettes.
    for(let x=0;x<w;x+=52) {
      post(x-2,151,5,57,'#937568','#211f28','#0c131b');
      g.save();
      g.translate(x+26,177);
      for(let j=0;j<2;j++) {
        g.scale(-1,1);
        line('M0 -23Q0 -12 9 -15C23 -19 14 -31 7 -21M0 23Q0 12 9 15C23 19 14 31 7 21M0 -13L13 0 0 13M24 0H12','#121722',3);
        line('M0 -13L13 0M0 -23Q0 -12 9 -15','#ba8466',1);
      }
      ellipse(0,0,5,5,'#191c23');
      ellipse(0,-1,3,3,'#bc7844');
      g.restore();
    }
    for(const y of [149,199]) beam(0,y,w,7,'#bb8863','#353037','#15141e');
    for(const x of [58,380,840,1300]) {
      post(x-6,130,13,77,'#c1926d','#3c3131','#141522');
      beam(x-11,132,23,6,'#b08864','#171721');
      ellipse(x,126,8,8,grad(x-6,120,x+3,133,'#e4a55c','#512f26','#141625'));
    }
    const autumn=['#671c20','#b33b1e','#ed6f1e'];
    for(const x of [265,1140]) {
      for(let j=0;j<5;j++) leaves(x+19*j,139,23,14,autumn);
      beam(x-17,140,114,19,'#d97b43','#5e3025','#1d2122');
      for(const u of [x,x+79]) box(u,139,5,27,'#171822');
    }
    // Brick entrance, timber gallery brackets and trailing Virginia creeper.
    function brick(x,y,a) {
      box(x,y,a,210-y,'#56322c');
      for(let v=y;v<205;v+=10) for(let u=x;u<x+a-20;u+=22) {
        const k=u+(v-y)%20;
        beam(k,v,21,9,pick(['#974632','#8a4d3e','#723431']),'#542727');
      }
      sill(x-4,y-5,a+9);
    }
    brick(-26,53,162);
    beam(4,87,101,118,'#ffe6a6','#ce713b','#4b2529');
    for(let i=0;i<5;i++) {
      const u=3+i*25;
      post(u,82,6,118,'#80937c','#23423e','#172d2a');
      for(const y of [100,152]) beam(3,y,106,6,'#849977','#183532');
    }
    wood(130,41,10,164);
    line('M133 103L179 50','#43291e',11);
    beam(-12,41,209,12,'#ce8855','#793d28','#381d1a');
    for(let j=0;j<7;j++) leaves(j*29,39,22,13,autumn);
    for(let j=0;j<8;j++) leaves(143+rand(16),46+j*9,11,9,autumn);
    // Two swags of incandescent patio lights.
    for(const [from,to,y,v] of [[128,829,39,56],[829,1490,56,40]]) {
      const d=to-from;
      line('M'+from+' '+y+'q'+(d/2)+' 91 '+d+' '+(v-y),'#16121a',2.4);
      for(let j=0;j<10;j++) {
        const t=(j+.5)/10;
        const a=from+d*t, b=(1-t)**2*y+2*t*(1-t)*(y+91)+t*t*v;
        box(a-3,b,6,9,'#20191c');
        bulb(a,b+11,5);
      }
    }
    post(824,45,10,162,'#ca965d','#603b2e','#211616');
    // Vintage delivery bike with wicker basket.
    for(const x of [50,139]) {
      ellipse(x,174,32,32,'#1f192133');
      for(let j=0;j<14;j++) {
        const r=j*Math.PI/7;
        line('M'+x+' 174l'+Math.sin(r)*30+' '+Math.cos(r)*30,'#c1ab96',1);
      }
      line('M'+(x-30)+' 174a30 30 0 1 0 60 0a30 30 0 1 0 -60 0','#151521',6);
      ellipse(x,174,4,4,'#c19b61');
    }
    const frame='M139 174L117 117L126 112M123 132H73L50 174L91 175L121 134M91 175L67 118';
    line(frame,'#09232c',7);
    line(frame,'#47aaa0',3.6);
    line('M55 116H79M120 112H135','#141926',6);
    line('M51 170L91 166A9 9 0 0 1 91 184L51 178A4 4 0 0 1 51 170','#1f1c1c',2);
    ellipse(91,175,8,8,'#2d2c2d');
    ellipse(91,175,6,6,'#968e84');
    line('M84 166L98 185','#d6c8b5',2);
    line('M77 165H90M91 186H105','#201b1b',4);
    ellipse(123,110,3,3,'#f3ba63');
    path('M130 112H169L164 135H134Z',grad(132,110,160,135,'#cc8a4d','#9a6438','#653426'));
    for(let j=0;j<5;j++) box(134,115+j*4,30,1.5,'#edb670');
    leaves(151,108,20,8,['#284326','#69732d','#a19f2c']);
    // Striped corner-store awning, paneled door and stocked display.
    brick(1455,34,224);
    beam(1480,84,192,125,'#ffe8b5','#ffba51','#7c3030');
    for(let i=0;i<4;i++) {
      const y=112+i*25;
      for(let j=0;j<8;j++) {
        const x=1588+10*j;
        const fill=pick(['#8c3939','#3a5750','#a85d2c','#955542']);
        box(x,y-11,8,12,fill);
        box(x+2,y-15,4,5,fill);
        box(x,y-8,8,4,'#f6cc89');
      }
      box(1580,y,96,5,'#432522');
    }
    for(const x of [1477,1570]) post(x,84,16,124,'#96a883','#346053','#1d2724');
    beam(1493,94,77,111,'#755340','#c6854b','#44332a');
    for(let j=0;j<3;j++) beam(1498+j*23,101,19,72,'#ffdf89','#bb6639','#583934');
    for(const y of [117,143]) box(1495,y,73,4,'#584339');
    box(1493,178,77,25,'#703632');
    ellipse(1561,164,4,4,'#ffeb99');
    for(let j=0;j<16;j++) {
      const x=1432+j*16;
      const fill=j%2?'#c73128':'#fff2d0';
      path('M'+x+' 80l14 -32h16l-14 32Z',grad(x,48,x,80,'#612529',fill,fill));
      path('M'+x+' 79h16v3a8 8 0 0 1 -16 0Z',grad(x,79,x,91,fill,'#904337'));
    }
    glow(1530,130,90,109,'#ff982c5e');
    // Paving bricks and stone curb with windblown leaves.
    beam(0,206,w,15,'#684138','#ba7757','#dfb37a');
    for(let x=0;x<w;x+=39) line('M'+x+' 206l-11 14','#5b3e3c',2);
    box(0,220,w,90,'#15161d');
    for(let y=222;y<300;y+=19) for(let x=-39;x<w;x+=50)
      beam(x+(y%2)*25,y,48,17,'#766057',pick(['#533e3f','#67413b','#463c3f']),'#251f26');
    for(let j=0;j<125;j++) {
      const x=pick([31,261,819,1171,1498])+rand(165)-80;
      ellipse(x,208+rand(10),2+rand(5),1+rand(1.5),pick([...autumn,'#ffaf42']),rand(.8)-.4);
    }
  }

  function sugarShack() {
    // A thawing ridge with a fringe of spruce.
    function spruce(x,y,size) {
      g.save();
      g.translate(x,y);
      g.scale(size,size);
      box(-2,-85,4,85,'#422c28');
      for(let j=0;j<6;j++) {
        const a=9+j*4, v=-103+j*15;
        path('M0 '+v+'l'+(-a)+' 30q'+a+' 6 '+(2*a)+' 0Z',grad(0,v,0,v+30,'#a5c8c9','#385655','#102c33'));
        for(let k=0;k<8;k++) {
          const u=(rand(2)-1)*a;
          ellipse(u,v+17+Math.abs(u)*10/a,rand(7),rand(2.7),'#d6e8eead',Math.sign(u)*.45);
        }
      }
      g.restore();
    }
    for(let j=0;j<2;j++) for(let i=0;i<90;i++) {
      const x=rand(w);
      spruce(x,187+j*17,.22+rand(.32)+.15*Math.sin(x*.018));
    }
    beam(0,155,w,53,'#91adbf00','#90a7b4','#d1dbe1');
    for(const x of [28,174,199,1213,1255,1353]) spruce(x,195,.66+rand(.53));
    function snow(x,y,a) {
      beam(x,y-3,a,6,'#fbfdff','#adc5d9','#62758e');
      for(let j=0;j<a/5;j++) ellipse(x+rand(a),y-2,1+rand(8),1+rand(3),'#eff9ff');
    }
    for(const y of [156,187]) {
      beam(0,y,w,12,'#c18f5b','#714935','#34242a');
      snow(0,y,w);
    }
    for(let x=6;x<w;x+=125) {
      wood(x,146,14,59);
      snow(x,146,15);
      for(const y of [159,190]) ellipse(x+7,y,2.2,2.2,'#2a2630');
    }
    // Tapped maples with enamel pails and blue sap lines.
    for(const [x,size] of [[89,.91],[550,.64],[963,.73],[1402,.82]]) {
      g.save();
      g.translate(x,207);
      g.scale(size,size);
      function branch(u,v,t,length,width) {
        const a=u+length*Math.sin(t), b=v-length*Math.cos(t);
        line('M'+u+' '+v+'L'+a+' '+b,'#3b2f2b',width);
        line('M'+u+' '+v+'L'+a+' '+b,'#8e7360',width*.41);
        if(width>1) for(const sign of [-1,1]) branch(a,b,t+sign*(.25+rand(.53)),length*.62,width*.43);
      }
      for(const angle of [-.88,-.32,.39,.91]) branch(0,-89,angle,54,16);
      path('M-26 0L-11 -70L-10 -114L8 -108L11 -55L22 0Z',grad(-14,0,15,0,'#493632','#93705b','#4f3a31','#201d20'));
      for(let j=0;j<45;j++) {
        const a=-10+rand(20), b=-97+rand(72);
        line('M'+a+' '+b+'l'+rand(4)+' 26',pick(['#34252591','#bca18a77']),rand(2));
      }
      post(10,-79,10,10,'#a99373','#ada289','#30252a');
      line('M-4 -50L15 -73L33 -50','#352926',3);
      path('M-6 -53H38L32 -8H0Z',grad(-4,-30,38,-30,'#64788a','#e7e1cd','#93a6ab','#3e5058'));
      for(const y of [-54,-15]) beam(-4,y,40,4,'#f6eddf','#42575e');
      path('M-9 -54L2 -61H34L41 -54Z','#d3e3ec');
      g.restore();
    }
    const tube='M-20 112Q21 130 89 122Q342 197 550 156Q801 203 963 149Q1165 189 1402 141L1511 164';
    line(tube,'#123556',6);
    line(tube,'#409bd4',3.3);
    line(tube,'#76cae7',1);
    // Split firewood.
    for(const start of [264,1095]) for(let j=0;j<4;j++) {
      const y=201-15*j;
      for(let k=0;k<10-j;k++) {
        const x=start+j*9+k*18;
        ellipse(x,y,10,10,'#38242a');
        ellipse(x,y,8,8,pick(['#ce9c5b','#b57843','#87572f']));
        ellipse(x,y,5,5,'#6f421f88');
        ellipse(x,y,3.5,3.5,'#d59459');
        line('M'+x+' '+y+'l'+(rand(12)-6)+' -6','#5b3928');
      }
    }
    for(const x of [285,1116]) snow(x,149,120);
    // Gabled boiler house with a maple motif and sliding red doors.
    const gable='M1450 209V76L1552 18L1654 76V209Z';
    g.save();
    g.clip(new Path2D(gable));
    for(let x=1450;x<1660;x+=9) wood(x,11,9,198);
    beam(1450,75,207,137,'#1c121f99','#51241944','#140e1499');
    g.restore();
    line('M1432 82L1552 15L1672 82','#3e2f2a',16);
    line('M1432 77L1552 10L1672 77','#bbcede',9);
    line('M1432 75L1552 8L1672 75','#f9fcff',5);
    beam(1446,79,213,11,'#cea685','#54392e','#241820');
    path('M1552 30l5 11 6 -3 -2 13 9 -6 1 5 6 -1 -4 8 2 2 -14 9 1 3 -9 -1v6h-2v-6l-9 1 1 -3 -14 -9 2 -2 -4 -8 6 1 1 -5 9 6 -2 -13 6 3Z','#ffca75');
    beam(1494,94,118,113,'#502a23','#cb6331','#ffe39e');
    for(let x=1500;x<1606;x+=27) beam(x,106,21,66,'#ffac4d','#ffe9a2','#ffcd61');
    for(const y of [134,164]) box(1497,y,113,5,'#854327');
    glow(1552,155,117,86,'#ff9f4d7a');
    for(const x of [1451,1599]) {
      post(x,92,55,116,'#a13326','#7b1d1d','#4c1920');
      for(let j=1;j<7;j++) box(x+8*j,97,1.4,106,'#361622');
      for(const y of [96,196]) beam(x,y,55,9,'#ecd7b4','#a18e78');
      line('M'+(x+2)+' 198l50 -94','#cfb28f',7);
      for(const u of [x+4,x+50]) for(const y of [100,200]) ellipse(u,y,1.5,1.5,'#392128');
      bulb(x+27,85,5.5);
    }
    // Thaw patches on the path above a mortared fieldstone retaining wall.
    beam(0,204,w,17,'#684933','#ad8560','#e1c296');
    for(let i=0;i<115;i++) {
      const x=rand(w);
      ellipse(x,205+rand(5),rand(54),rand(6),pick(['#dde8ee','#afc6d2','#edf7ff']));
    }
    box(0,220,w,90,'#161a22');
    for(let j=0;j<5;j++) for(let x=-40;x<w;) {
      const a=30+rand(40);
      beam(x,221+17*j,a-2,15,'#a89c88',pick(['#524c47','#615451','#786556','#3a383a']),'#2f2d2d');
      x+=a;
    }
    for(let i=0;i<35;i++) {
      const x=rand(w), span=15+rand(61);
      snow(x,219,span);
      for(let k=0;k<9;k++) path('M'+(x+rand(span))+' 221l1 '+rand(15)+' 2 -15Z','#d9f1fdba');
    }
  }

  function terrace() {
    const iron=['#9e957c','#314244','#171a20','#090e18'];
    const copper=['#83bda7','#407973','#244852','#142230'];
    const brass=['#ffeab1','#d39445','#6f492c','#2f1e20'];
    // Glimpses of the St. Lawrence between the roofs below the terrace.
    beam(0,129,w,80,'#688b9500','#618a99','#2a5463','#132433');
    for(let j=0;j<520;j++)
      box(rand(w),151+rand(51),3+rand(22),rand(2),'#efdbb960');
    for(const [x,y] of [[406,168],[475,148],[938,158],[1410,155]]) {
      path('M'+x+' '+y+'v-29l-18 29Z','#ebd7b6');
      path('M'+(x+2)+' '+y+'v-19l9 19Z','#d19f7d');
      path('M'+(x-19)+' '+(y+2)+'h34l-7 5h-22Z','#513332');
    }
    // Dormers, sandstone and patinated copper turrets.
    for(let j=0;j<11;j++) {
      const x=1040+j*36, y=135-rand(14);
      beam(x,y,36,42,'#452c2f','#94705a','#37282c');
      path('M'+x+' '+y+'l5 -15h27l4 15Z',grad(x,y-15,x,y,...copper));
      for(let k=0;k<4;k++) box(x+4+k*8,y+5,4,9,rand()<.4?'#fbbe69':'#24343f');
    }
    for(const [x,y,a] of [[1154,90,149],[1219,68,65],[1114,114,55]]) {
      post(x,y,a,145-y,'#af7850','#753d37','#4f3840');
      path('M'+x+' '+y+'l12 -28h'+(a-24)+'l12 28Z',grad(x,y-28,x,y,...copper));
      for(let u=x+14;u<x+a-8;u+=10) {
        if(u>x+23 && u<x+a-19) {
          path('M'+u+' '+(y-5)+'v-7l3 -6 3 6v7Z','#15212a');
          box(u+2,y-12,2,6,'#efa760');
        }
        for(let v=y+7;v<=140;v+=12) {
          box(u,v,5,8,'#c89973');
          box(u,v,4,7,rand()<.43?'#f8b85c':'#272733');
        }
      }
      beam(x-3,y-1,a+6,5,...brass);
      for(const u of [x,x+a]) {
        post(u-9,y-3,18,147-y,'#975c48','#5c3935','#36262b');
        path('M'+(u-14)+' '+y+'q10 -10 14 -43q4 33 14 43Z',grad(u-10,y,u+9,y,...copper));
        box(u-1,y-48,2,10,'#a68554');
        ellipse(u,y-48,1.8,1.8,'#ffc96e');
        beam(u-11,y,22,4,...brass);
        for(let k=-1;k<=1;k++) box(u+k*5-1,y+8,3,9,k===0?'#ffb84d':'#222236');
      }
    }
    beam(0,128,w,78,'#20304000','#1f304768','#122132');
    // Pierced iron spandrels beneath the copper bandstand roof.
    path('M-40 96Q24 65 36 28Q52 65 118 96Z',grad(0,42,0,94,...copper));
    for(const x of [-4,23,50,77,104]) line('M36 32Q'+(30+x*.35)+' 74 '+x+' 95','#9ec6a1',1.4);
    post(33,14,6,22,...brass);
    ellipse(36,13,4,6,'#b7934c');
    beam(0,95,119,10,...copper);
    box(0,97,118,2,'#edb260');
    line('M-5 132Q40 76 104 133','#132231',6);
    for(let x=0;x<106;x+=6) box(x,103,2,4+24*((x-43)/62)**2,'#132231');
    post(99,103,10,100,...iron);
    for(const y of [104,128,188]) beam(95,y,18,6,...brass);
    box(41,106,2,16,'#463126');
    bulb(42,127,8);
    // Wrought iron fence, gold collars and stone piers.
    for(let x=0;x<w;x+=18) {
      post(x,154,4,49,...iron);
      line('M'+(x+3)+' 171q9 -20 17 0M'+(x+3)+' 186q8 20 17 0','#101a26',2.4);
      beam(x-1,171,6,4,...brass);
    }
    for(const y of [152,196]) beam(0,y,w,7,...iron);
    const lamps=[[w*.1055,110,1],[w*.503,110,1],[w*.922,59,1.52]];
    for(const [x,y,scale] of [...lamps,[368,0,0],[590,0,0],[719,0,0],[1001,0,0],[1399,0,0]]) {
      const a=scale>1?30:scale?15:10, v=scale?y+38*scale:146;
      post(x-a,v,a*2,205-v,'#a58d70','#826956','#605352','#31303a');
      for(let k=v+16;k<201;k+=15) box(x-a,k,a*2,1.4,'#32292abf');
      beam(x-a-4,v,a*2+8,10,'#e3c299','#a39381','#6d5a4b','#3d3030');
      beam(x-a-4,199,a*2+8,8,'#aa9376','#675145','#3f3331');
      if(!scale) continue;
      g.save();
      g.translate(x,y);
      g.scale(scale,scale);
      post(-5,12,10,26,...iron);
      for(const [k,r] of [[31,9],[34,12],[23,7],[14,12]]) beam(-r,k,2*r,5,...brass);
      path('M-17 -13L-11 14H11L17 -13Z',grad(-17,0,17,0,'#bc5e19','#ffce57','#fff2bf','#ffb438','#b5481b'));
      glow(0,0,48,scale>1?38:48,'#ff9c179d');
      bulb(0,0,7);
      for(const u of [-16,-6,6,16]) line('M'+u+' -13L'+u*.65+' 15','#4f2516',2);
      path('M-19 -13Q-8 -20 0 -27Q8 -20 19 -13Z',grad(-13,0,13,0,...iron));
      beam(-18,-15,36,5,...brass);
      ellipse(0,-27,3.8,4.8,grad(-4,0,4,0,...brass));
      g.restore();
    }
    // Geraniums and mums in fluted copper planters.
    for(const x of [28,292,647,1149,1634]) {
      path('M'+(x-33)+' 173h66l-10 33h-46Z',grad(x-28,0,x+30,0,...copper));
      for(let k=-5;k<=5;k++) line('M'+(x+5*k)+' 175l'+(-k)+' 28','#cde9c751',2.4);
      beam(x-35,172,70,6,...brass);
      beam(x-25,201,50,5,...brass);
      for(let i=-2;i<=2;i++) {
        const u=x+i*14, v=154+Math.abs(i)*6;
        leaves(u,v,13,11,['#163c27','#3e6839','#8b9734']);
        for(let k=0;k<9;k++) {
          const a=u-9+rand(18), b=v-12+rand(16);
          ellipse(a,b,3.7,3.6,pick(['#b41935','#e73133','#ff8240']));
          ellipse(a-1,b-1,1.2,1.2,'#ffdd96');
        }
      }
    }
    // Sunlit boardwalk over a vaulted arcade.
    beam(0,206,w,104,'#624434','#302b32','#0c1320');
    for(let x=0;x<w;x+=24) {
      path('M'+x+' 205l-8 15h23l8 -15Z',grad(x,205,x,220,'#4f3932','#a77b56','#dfac73'));
      beam(x-8,220,23,7,'#9a6541','#5d3926','#311f1c');
      ellipse(x,217,1,1,'#402919');
    }
    for(const [x,,scale] of lamps) glow(x,216,124*scale,17,'#ffad35e6');
    for(let x=0;x<w+50;x+=272) {
      ellipse(x,338,108,94,'#080e19');
      for(let j=-9;j<10;j++) {
        g.save();
        g.translate(x,338);
        g.rotate(j*.14);
        path('M-7 -106h14l-1 16h-12Z',grad(0,-106,0,-90,'#6e5d51','#332b2d'));
        g.restore();
      }
    }
  }

  ({beton,ruelle,'sugar-shack':sugarShack,'frimas-terrace':terrace})[id]();
  // A fine grain ties smooth surfaces to the game's vintage character sprites.
  const pixels=g.getImageData(0,0,w,h);
  for(let i=0;i<pixels.data.length;i+=4) {
    if(pixels.data[i+3]<20) continue;
    const noise=(rand(16)+rand(16)-16)*(i > 4*w*254 ? .3 : 1);
    for(let n=0;n<3;n++) pixels.data[i+n]+=noise;
  }
  g.putImageData(pixels,0,0);
  return canvas.toDataURL('image/webp',.92);
}

const names=['beton','ruelle','sugar-shack','frimas-terrace'];
const selected=process.argv[2];
if(selected && !names.includes(selected)) throw new Error('Unknown deck '+selected);
const browser = await chromium.launch({channel:process.env.CHROME_CHANNEL || 'chrome'});
try {
  const page = await browser.newPage();
  for(const id of selected?[selected]:names) {
    const data = await page.evaluate(paint,id);
    await writeFile(new URL('../../assets/launcher/loading/decks/'+id+'.webp', import.meta.url),
      Buffer.from(data.split(',')[1],'base64'));
  }
} finally {
  await browser.close();
}
