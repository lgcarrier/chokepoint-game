import { marqueeSurfaces } from './marquee-surfaces.js';
import { matchMaterial } from '../../shared/industrial-materials.js';

// Marquee owns its surface bank. The three scene batches and the instanced
// seats share texture storage, including the tinted variants below.
function createMarqueeMaterials(G) {
  const T=G.THREE,start=performance.now(),kit=marqueeSurfaces(T);
  kit.bakeMs=performance.now()-start;
  function finish(name,color,roughness,metalness=0,source) {
    const m=source?source.clone():new T.MeshStandardMaterial({vertexColors:true,roughness,metalness});
    m.name='marquee-'+name;
    m.color.setHex(color);
    return m;
  }
  const gild=(name,color)=>finish(name,color,1,1,kit.leaf);
  kit.cableAmber=finish('painted-ochre',0xd69a32,.61);kit.enamel=finish('petrol-enamel',0x235254,.34,.25);
  kit.frame=finish('anodized-frame',0x3a434c,.48,.43);
  kit.chassis=finish('carriage-steel',0x84939a,.51,.32);
  kit.windshield=finish('smoked-glass',0x3d526a,.19,.29);
  kit.red=finish('tail-light',0xa73532,.33);
  kit.chalk=finish('porcelain',0xf2ede0,.67);
  kit.rubber=finish('rubber',0x232329,.83);
  kit.lamp=finish('opal',0xffedc9,.28);
  kit.lamp.emissive.setRGB(3.6,1.86,.57);
  kit.kickplate=matchMaterial(G,'concrete_dirty',true);
  kit.kickplate.color.setRGB(.18,.17,.17);
  kit.metal=matchMaterial(G,'steel_galv',false);
  kit.metal.color.setRGB(.93,.83,.74);
  kit.metal.metalness=.26;
  kit.metal.roughness=.68;
  kit.roof=finish('zinc-roof',0x34455e,.57,.23);
  kit.roof.userData.marqueeExterior=true;
  kit.carBlue=finish('midnight-enamel',0x202537,.24,.54);
  kit.van=finish('delivery-van-enamel',0xabb7c1,.35,.28);
  kit.district=finish('slate-city-stone',0x657387,1,1,kit.limestone);
  kit.window=finish('twilight-window',0x283a52,.30,.23);
  kit.windowLit=finish('lamplit-window',0xb49466,.62);
  kit.windowLit.emissive.setHex(0xe2a66b);kit.windowLit.emissiveIntensity=.38;

  kit.velvetDark=finish('oxblood-velvet',0xc58793,1,1,kit.velvet);
  kit.houseVelvet=finish('house-seat-garnet',0xedd4dd,1,1,kit.velvet);
  kit.houseVelvet.emissive.setHex(0x81142a);kit.houseVelvet.emissiveIntensity=.32;
  kit.seatWelt=finish('upholstery-welt',0xaa3844,.63);
  kit.seatShadow=finish('box-silk',0x985b71,1,1,kit.velvet);
  kit.houseCarpet=finish('house-aisle',0xb8a6bd,1,1,kit.carpet);
  kit.houseSilk=finish('amber-damask',0xffffff,1,1,kit.carpet);
  kit.houseSilk.color.setRGB(.83,2.35,1.39);
  kit.housePlaster=finish('house-ochre-plaster',0xefbe8d,1,1,kit.plaster);
  kit.plaster.color.setHex(0xffefd7);
  kit.houseTimber=finish('coffered-mahogany',0xab907f,1,1,kit.veneer);
  kit.walnut=finish('carved-walnut',0x926d6a,1,1,kit.veneer);
  kit.ink=finish('ebonized-timber',0x242431,.58);
  kit.fasciaBronze=gild('gilded-gesso',0xbd7940);
  kit.giltLeaf=gild('banded-gold-leaf',0xf7bd69);
  kit.giltLeaf.emissive.setRGB(.123,.058,.013);
  kit.giltEdge=gild('polished-ormolu',0xffdc89);
  kit.giltEdge.emissive.setRGB(.225,.111,.032);
  kit.gold=gild('polished-gilt',0xf9c673);
  kit.brass=gild('aged-brass',0xc89153);
  kit.crystal=finish('lustre-glass',0xffebce,.19,.22);
  kit.crystal.emissive.setRGB(.96,.65,.36);
  kit.stageWood=finish('sanded-stage-boards',0xfff1dc,1,1,kit.wood);
  kit.stageWood.color.setRGB(1.21,1.28,1.20);
  kit.stageWood.roughness=.78;
  kit.sceneryWood=finish('scene-timber',0xfff0df,1,1,kit.wood);
  kit.sceneryWood.color.setRGB(1.12,1.37,1.55);
  kit.sceneryWood.roughness=1.52;
  return kit;
}

// Every printed panel has bespoke proportions. A single atlas holds the
// theatre's cast ornament, playbills, painted landscape and illuminated signs.
function marqueePrints(T,draw) {
  const cell=512,cols=4,canvas=document.createElement('canvas');
  canvas.width=cell*cols*2;canvas.height=cell*4;
  const ctx=canvas.getContext('2d');ctx.scale(2,2);
  const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=8;
  const mat=new T.MeshStandardMaterial({name:'marquee-house-graphics',map:texture,roughness:.65,vertexColors:true});
  function paint(index,fn){
    ctx.save();ctx.translate(index%cols*cell,Math.floor(index/cols)*cell);
    ctx.beginPath();ctx.rect(0,0,cell,cell);ctx.clip();fn(ctx);ctx.restore();
  }
  const rect=(c,color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
  function stroke(c,color,w,drawPath){
    c.beginPath();drawPath();c.strokeStyle=color;c.lineWidth=w;c.stroke();
  }
  function text(c,string,y,height,color,max=464,font='Georgia'){
    c.textAlign='center';c.textBaseline='middle';c.font='bold '+height+'px '+font;
    c.fillStyle=color;c.fillText(string,256,y,max);
  }
  function fan(c,x,y,r){
    for(let j=-4;j<=4;j++){
      c.save();c.translate(x,y);c.rotate(j*.188);
      c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(-r*.19,-r*.63,0,-r*(1-.032*Math.abs(j)));
      c.quadraticCurveTo(r*.16,-r*.53,0,0);c.fillStyle=j%2?'#cfa665':'#e7c88d';c.fill();
      stroke(c,'#8d643c',Math.max(1,r*.017),()=>{c.moveTo(0,0);c.lineTo(0,-r*.86);});c.restore();
    }
  }
  paint(0,c=>{
    const g=c.createLinearGradient(0,0,0,512);
    for(const [t,v] of [[0,'#4a2826'],[.12,'#d6ad71'],[.16,'#614333'],[.23,'#aa7646'],[.5,'#77513b'],[.82,'#c29a63'],[.87,'#684735'],[1,'#d4ac72']])g.addColorStop(t,v);
    rect(c,g,0,0,512,512);
    for(const side of [-1,1]){
      c.save();c.translate(256,265);c.scale(side,1);
      for(const [color,w,offset] of [['#61432f',13,5],['#ebc88a',7,0]]){
        stroke(c,color,w,()=>{c.moveTo(0,64+offset);c.bezierCurveTo(84,58,112,-132+offset,197,-82);c.bezierCurveTo(245,-47,201,2+offset,176,-23);c.bezierCurveTo(158,-42,185,-70+offset,193,-46);});
      }
      for(let j=0;j<6;j++){
        c.save();c.translate(38+j*21,47-j*22);c.rotate(.55+j*.085);fan(c,0,0,20+j*2);c.restore();
      }
      c.restore();
    }
    fan(c,256,295,132);
    for(let x=8;x<512;x+=22){c.fillStyle='#e6c08a';c.beginPath();c.ellipse(x,69,5,9,0,0,Math.PI*2);c.fill();}
  });
  paint(1,c=>{
    c.save();c.scale(.2,1);
    const W=2560;
    const g=c.createLinearGradient(0,0,0,512);g.addColorStop(0,'#352f30');g.addColorStop(.46,'#593b31');g.addColorStop(1,'#2e282a');rect(c,g,0,0,W,512);
    for(const inset of [10,24,39]){c.strokeStyle=inset===24?'#b38143':'#efd4a2';c.lineWidth=inset===24?8:4;c.strokeRect(inset,inset,W-2*inset,512-2*inset);}
    c.textAlign='center';c.textBaseline='middle';c.font='bold 263px Georgia';
    c.fillStyle='#6b482b';c.fillText('M A R Q U E E',W/2+4,292,1940);
    c.fillStyle='#ffe5a8';c.fillText('M A R Q U E E',W/2,280,1940);
    c.font='bold 47px Georgia';c.fillStyle='#dfc188';c.fillText('G R A N D   O P É R A',W/2,92);
    for(const x of [225,W-225])fan(c,x,327,163);
    for(let j=0;j<36;j++){
      const x=66+j*(W-132)/35;
      c.fillStyle='#ffeabe';c.beginPath();c.arc(x,450,7.5,0,Math.PI*2);c.fill();
    }
    c.restore();
  });
  function landscape(c) {
    // A painted river valley in late light. The drop is much wider than the
    // scenery-flat cutouts, so compose in a horizontal painter's coordinate
    // system first and squeeze it into its single shared atlas cell.
    c.save();c.scale(.5,1);
    const W=1024,H=512;
    let seed=40919;
    function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
    function polygon(color,points) {
      c.fillStyle=color;c.beginPath();c.moveTo(...points[0]);
      for(const point of points.slice(1))c.lineTo(...point);
      c.closePath();c.fill();
    }
    function dab(color,x,y,rx,ry,angle=0) {
      c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,angle,0,Math.PI*2);c.fill();
    }
    const sky=c.createLinearGradient(0,0,0,284);
    for(const [height,tint] of [[0,'#61787f'],[.28,'#889698'],[.53,'#b6aaa0'],[.76,'#d8b294'],[1,'#e9ca9f']])
      sky.addColorStop(height,tint);
    rect(c,sky,0,0,W,H);
    const glow=c.createRadialGradient(682,208,8,682,208,200);
    glow.addColorStop(0,'rgba(255,224,160,.7)');glow.addColorStop(1,'rgba(255,208,147,0)');
    rect(c,glow,470,6,425,410);

    // Scumble the shadow masses first, then pick out a few broken lit edges.
    const clouds=[[95,77,156,22],[285,123,125,15],[548,65,167,18],[925,118,154,28],[778,162,105,12]];
    for(const [cx,cy,width,depth] of clouds) {
      for(let i=0;i<115;i++) {
        const t=random()*2-1,hump=Math.sqrt(1-t*t);
        const y=cy+(random()-.5)*depth*hump;
        dab(i%3?'rgba(110,111,128,.095)':'rgba(240,193,157,.14)',
          cx+t*width,y,8+random()*40,1+random()*depth*.32,-.07);
      }
      for(let i=0;i<35;i++) {
        const t=random()*2-1;
        dab('rgba(248,206,161,.21)',cx+t*width,cy+depth*.27*Math.sqrt(1-t*t),3+random()*22,1+random()*2,-.04);
      }
    }
    for(let layer=0;layer<5;layer++) {
      const palette=[
        ['#989b9b','#b6b1a5'],['#839193','#a7a89b'],['#778789','#8c9a92'],
        ['#697a71','#8a927c'],['#566e67','#737f68'],
      ][layer];
      const ridge=[];
      for(let x=-8;x<=W+8;x+=8){
        const t=x/W;
        const y=194+layer*29+21*Math.sin(t*(8+layer*.6)+layer*1.2)+13*Math.cos(t*17-layer*.8)
          +7*Math.sin(t*39+layer*2)+3*Math.sin(t*71+layer*7);
        ridge.push([x,y]);
      }
      c.save();
      polygon(palette[0],[...ridge,[W+8,H],[-8,H]]);c.clip();
      for(let i=0;i<290;i++) {
        const index=Math.floor(random()*ridge.length),[x,y]=ridge[index];
        const along=random()*56,span=3+random()*15;
        c.globalAlpha=.10+random()*.19;
        dab(palette[1],x+along*.55,y+along,span,1+random()*2.5,.37);
      }
      c.restore();
    }

    // Olive terraces wrap around the town and descend in perspective towards
    // the bend in the river. Their light-struck crowns sit above shadowed rows.
    for(let row=0;row<9;row++) {
      const left=285+row*18, right=930-row*6;
      stroke(c,'rgba(127,124,95,.52)',1.9+row*.17,()=>{
        c.moveTo(left,298+row*7);
        c.bezierCurveTo(460,288+row*8,652,274+row*9,right,289+row*6);
      });
      for(let i=0;i<44;i++) {
        const t=(i+random()*.6)/44, x=left+(right-left)*t;
        const y=298+row*7-12*Math.sin(t*Math.PI)-7*t+random()*2;
        const w=1.2+row*.16;
        dab('#556658',x,y,w*1.5,w*.85,-.1);
        dab('#849078',x-.5,y-.8,w*.92,w*.40,-.2);
      }
    }

    // The yellow-ochre river picks up the open sky and narrows into the
    // distant town. Short horizontal strokes follow its changing width.
    c.save();c.fillStyle='#bea787';c.beginPath();c.moveTo(655,280);
    c.bezierCurveTo(661,298,484,304,473,326);c.bezierCurveTo(457,351,562,363,563,385);
    c.bezierCurveTo(563,415,394,445,364,512);c.lineTo(801,512);
    c.bezierCurveTo(720,440,569,434,595,391);c.bezierCurveTo(613,359,499,351,501,330);
    c.bezierCurveTo(500,313,680,300,655,280);c.fill();c.clip();
    for(let i=0;i<900;i++) {
      const x=302+random()*520,y=277+random()*239;
      dab(i%4?'rgba(236,207,152,.41)':'rgba(90,113,107,.35)',x,y,2+random()*(y-260)*.105,.6+random()*1.3);
    }
    c.restore();

    // Cypress shadows and staggered rooflines surround the little bell tower.
    function cypress(x,y,h,width) {
      polygon('#474e43',[[x-1,y],[x+1.5,y],[x+1,y-h*.39]]);
      c.fillStyle='#485d51';c.beginPath();c.moveTo(x,y-h);
      c.bezierCurveTo(x-width*.16,y-h*.78,x-width*.51,y-h*.55,x-width*.42,y-h*.29);
      c.quadraticCurveTo(x-width*.34,y-h*.13,x,y-h*.1);
      c.bezierCurveTo(x+width*.63,y-h*.14,x+width*.43,y-h*.48,x+width*.24,y-h*.63);
      c.closePath();c.fill();
      for(let i=0;i<35;i++) {
        const t=random(),spread=width*Math.pow(Math.sin(t*Math.PI),.7);
        dab(i%3?'#435c51':'#63745c',x+(random()-.5)*spread,y-h*t,
          .43+spread*(.18+random()*.3),1.5+h*.1,-.10);
      }
    }
    for(let i=0;i<38;i++)cypress(550+random()*331,265+random()*14,6+random()*15,3+random()*2);
    function house(x,y,width,height) {
      const walls=['#cdb592','#c0aa86','#b7ab93','#dfbd90'];
      const roof=['#986e55','#936554','#a37a5a','#956f5b'];
      rect(c,walls[Math.floor(random()*4)],x,y-height,width,height);
      polygon('#958976',[[x+width,y-height],[x+width+5,y-height+2],[x+width+5,y],[x+width,y]]);
      polygon(roof[Math.floor(random()*4)],[[x-2,y-height],[x+width*.23,y-height-5],
        [x+width*.85,y-height-5],[x+width+5,y-height+1]]);
      for(let xx=x+2;xx<x+width-2;xx+=5) {
        rect(c,'#716d5e',xx,y-height+3,1.7,3.6);
        if(height>12)rect(c,'#80745f',xx,y-4,1.5,3);
      }
    }
    polygon('#7f7e66',[[535,275],[597,259],[681,250],[761,252],[837,265],[855,276],
      [810,281],[741,277],[679,289],[588,287],[546,293]]);
    for(let row=0;row<4;row++)for(let col=0;col<18;col++) {
      const t=col/17, taper=Math.sin(t*Math.PI);
      const x=540+col*15+row*4+random()*5;
      const base=270-21*taper+row*6.5+7*Math.sin(t*9)+random()*5;
      house(x,base,9+random()*12,6+taper*5+random()*8);
    }
    rect(c,'#a59579',691,212,18,48);rect(c,'#d7bf96',690,211,13,49);
    rect(c,'#b49e7e',687,205,24,5);rect(c,'#d2bc93',690,189,18,17);
    for(const x of [693,699,705]){dab('#706853',x,195,1.5,2.7);rect(c,'#706853',x-1.5,195,3,5.5);}
    polygon('#8d6652',[[686,189],[698,173],[712,189]]);
    rect(c,'#b59e70',697,170,1.5,4);
    for(let i=0;i<26;i++)cypress(770+random()*134,277+random()*23,10+random()*21,3+random()*3);

    // A warm stone bridge spans the middle distance. Its arches retain the
    // water and shadow visible behind them on the cloth.
    c.fillStyle='#aaa086';c.beginPath();c.moveTo(400,325);c.lineTo(534,315);c.lineTo(535,330);
    for(let i=4;i>=0;i--) {
      const right=405+(i+1)*25,base=340-(i+1)*2;
      c.lineTo(right,base);c.bezierCurveTo(right-3,base-15,right-17,base-14,right-21,base+2);
    }
    c.lineTo(400,344);c.closePath();c.fill();
    stroke(c,'#d5bb92',2.5,()=>{c.moveTo(399,324);c.lineTo(534,314);});
    for(const [x,y] of [[396,333],[530,322]]) {
      polygon('#9a937a',[[x,y-10],[x+8,y-11],[x+9,y+11],[x-3,y+13]]);
      dab('#8c9076',x,y+12,12,2.9,-.05);
    }
    stroke(c,'rgba(193,170,129,.73)',2.4,()=>{
      c.moveTo(302,333);c.bezierCurveTo(333,326,365,331,401,324);
      c.moveTo(531,314);c.bezierCurveTo(597,311,564,290,609,287);
    });

    // Foreground wings of foliage make the scale of the town readable. The
    // middle stays open so it carries across the active backstage opening.
    for(const [x,y,h,w] of [[28,410,106,20],[60,401,81,17],[112,421,137,24],
      [147,423,101,20],[187,417,76,16],[940,410,92,18],[980,432,112,24],[1015,422,131,24]])
      cypress(x,y,h,w);
    for(const side of [-1,1]) {
      for(let i=0;i<410;i++) {
        const t=random(),x=side===-1?t*412:W-t*337;
        const bank=353+153*t+19*Math.sin(x*.035);
        const y=bank+random()*(H-bank);
        const w=2+random()*6,h=1.7+random()*2.2;
        dab('#4b5c50',x,y,w,h,.17*side);
        dab(i%3?'#69745a':'#818363',x-w*.3,y-h*.61,w*.7,h*.52,-.15);
      }
    }
    // Broken brush hairs and the fine weave unite the forms rather than
    // leaving smooth-edged vector shapes in the brightest part of the set.
    for(let i=0;i<2600;i++) {
      c.globalAlpha=.035+random()*.05;
      dab(i%2?'#fff1d0':'#433e43',random()*W,random()*H,1+random()*7,.38+random()*.8,-.12);
    }
    c.globalAlpha=1;
    for(let x=1;x<W;x+=4)rect(c,'rgba(240,219,188,.027)',x,0,.8,H);
    const edge=c.createLinearGradient(0,0,W,0);
    for(const [t,color] of [[0,'rgba(38,43,43,.23)'],[.16,'rgba(38,43,43,0)'],
      [.84,'rgba(38,43,43,0)'],[1,'rgba(38,43,43,.19)']])edge.addColorStop(t,color);
    rect(c,edge,0,0,W,H);
    c.restore();
  }
  paint(2,landscape);
  for(const [index,bg,name,sub] of [[3,'#7c3736','ORPHÉE','GLUCK'],[4,'#33505a','LA MER','DEBUSSY']])paint(index,c=>{
    rect(c,'#d8c19b',0,0,512,512);rect(c,bg,18,18,476,476);
    for(const d of [26,34]){c.strokeStyle='#d9b77e';c.lineWidth=2;c.strokeRect(d,d,512-d*2,512-d*2);}
    text(c,'GRAND OPÉRA',61,29,'#e8cca3');fan(c,256,278,174);
    for(const side of [-1,1]){stroke(c,'#cda675',4,()=>{c.moveTo(256+side*175,303);c.quadraticCurveTo(256+side*142,203,256+side*77,151);});}
    text(c,name,345,65,'#ffe6b4');text(c,sub,411,31,'#d9b77e');rect(c,'#d9b77e',154,449,204,3);
  });
  paint(5,c=>{
    rect(c,'#292e31',0,0,512,512);
    for(const y of [45,73,444,473])rect(c,'#d7b97e',10,y,492,6);
    text(c,'BILLETTERIE',215,65,'#f6dbad');text(c,'BOX OFFICE',326,36,'#d5b98e');
  });
  // Blue enamel, stars, and two concentric orders of gilded petals. The
  // radial divisions coincide with the 24 ribs of the oval ceiling.
  paint(6,c=>{
    c.translate(256,256);
    const sky=c.createRadialGradient(0,0,17,0,0,256);
    for(const [s,v] of [[0,'#0d1a31'],[.32,'#305174'],[.63,'#193952'],[.69,'#102439'],[.84,'#23435c'],[1,'#0d1f32']])sky.addColorStop(s,v);
    rect(c,sky,-256,-256,512,512);
    const gold='#e7b765',cream='#ffde9e';
    const circle=(r,w,color)=>stroke(c,color,w,()=>c.arc(0,0,r,0,2*Math.PI));
    function star(x,y,r,n=8){
      c.beginPath();
      for(let i=0;i<n*2;i++){
        const a=i*Math.PI/n,d=i%2?.27*r:r;
        c.lineTo(x+d*Math.cos(a),y+d*Math.sin(a));
      }
      c.closePath();c.fillStyle=cream;c.fill();
    }
    let state=7215;
    const unit=()=>((state=(Math.imul(1664525,state)+1013904223)>>>0)/4294967296);
    for(let i=0;i<980;i++)star(unit()*512-256,unit()*512-256,.31+unit()*1.3,4);
    for(const r of [47,51,63,66,157,160,168,174,179,231,235,241])circle(r,r%2?1.5:.57,gold);
    for(let j=0;j<24;j++){
      c.save();c.rotate((j+.5)*Math.PI/12);
      const petal=(start,end,wide,hue)=>{
        c.beginPath();c.moveTo(0,-start);
        for(const s of [-1,1]){
          c.quadraticCurveTo(s*wide,-(start+end)*.5,0,-(s<0?end:start));
        }
        c.fillStyle=hue;c.fill();c.strokeStyle=gold;c.lineWidth=.84;c.stroke();
      };
      petal(64,153,21,j%2?'#2b4c64':'#18334e');
      petal(68,98,6,'#c08b44');
      star(0,-130,j%2?6:10);
      star(0,-165,3.5,4);
      for(const side of [-1,1]){
        c.save();c.scale(side,1);
        stroke(c,gold,1.25,()=>{
          c.moveTo(0,-181);c.bezierCurveTo(38,-188,27,-219,13,-213);
          c.bezierCurveTo(4,-209,14,-198,17,-204);
        });
        for(let k=0;k<4;k++){
          c.save();c.translate(5+k*5,-186-k*4);c.rotate(.88);
          petal(0,8,2.9,'#d59b51');c.restore();
        }
        c.restore();
      }
      petal(184,221,12,'#ab773d');petal(188,217,6,cream);
      for(const x of [-24,-12,0,12,24])star(x,-226+x*x/440,1.8,4);
      c.restore();
    }
    for(let i=0;i<12400;i++){
      c.fillStyle=i%2?'#fff2bb14':'#221d2414';
      c.fillRect(unit()*512-256,unit()*512-256,unit()+.45,.8);
    }
  });
  paint(7,c=>{
    rect(c,'#15272b',0,0,512,512);
    c.lineWidth=12;c.strokeStyle='#e0c890';c.strokeRect(14,14,484,484);
    text(c,'QUAI',113,91,'#fff0c9',449,'Arial');
    rect(c,'#c99453',53,186,406,8);
    text(c,'02',340,242,'#ffedbd',465,'Arial');
  });
  function panel(index,corners,normal,shade=1,target=draw,region=[0,0,1,1]){
    const col=index%cols,row=Math.floor(index/cols);
    const [u0,v0,u1,v1]=region;
    const uv=[[u0,v0],[u1,v0],[u1,v1],[u0,v1]].map(([u,v])=>[(col+.003+.994*u)/cols,1-(row+.997-.994*v)/2]);
    target.face(mat,corners,normal,shade,uv);
  }
  panel.material=mat;
  return panel;
}

// Eight horizontal slices store warm and cool spill, floor contact, and its
// local support height. The balconies, pit and stage all share an XZ footprint.
function marqueeLightField(T,fixtures,layout) {
  const width=384,height=304,layers=8,step=1/3,plane=width*height;
  const bytes=new Uint8ClampedArray(plane*layers*4);
  function stamp(x,z,rx,rz,visit){
    const x0=Math.max(0,Math.floor((x-rx)/step)),x1=Math.min(width,Math.ceil((x+rx)/step));
    const z0=Math.max(0,Math.floor((z-rz)/step)),z1=Math.min(height,Math.ceil((z+rz)/step));
    for(let j=z0;j<z1;j++)for(let i=x0;i<x1;i++)
      visit(j*width+i,(i+.5)*step-x,(j+.5)*step-z);
  }
  for(const {x,y,z,radius:r,gain,tint} of fixtures){
    const channel=(tint&255)>(tint>>16)?1:0;
    const throwY=y>6&&r>5?Math.max(r,y+.8):r;
    for(let layer=0;layer<layers;layer++){
      const dy=layer*2.4-2-y,vertical=Math.max(0,1-(dy/(dy>0?r*.74:throwY*1.36))**2);
      if(!vertical)continue;
      stamp(x,z,r,r,(i,dx,dz)=>{
        const q=(dx*dx+dz*dz)/(r*r);
        if(q<1)bytes[(layer*plane+i)*4+channel]+=gain*vertical*128*(1-q)**3;
      });
    }
  }
  function contact(x,y,z,w,d,a=0){
    const co=Math.cos(a),si=Math.sin(a),u=w*.48,v=d*.48;
    const layer=Math.round((y+2)/2.4);
    stamp(x,z,Math.abs(co)*u+Math.abs(si)*v+1,Math.abs(si)*u+Math.abs(co)*v+1,(i,dx,dz)=>{
      const du=Math.max(0,Math.abs(dx*co-dz*si)-u),dv=Math.max(0,Math.abs(dz*co+dx*si)-v);
      const k=4*(layer*plane+i),value=255*Math.exp(-8*(du*du+dv*dv));
      if(value>bytes[k+2]){
        bytes[k+2]=value;
        // Premultiplication keeps the height stable at a fading footprint.
        bytes[k+3]=value*(y+2-layer*2.4+1.3)/2.6;
      }
    });
  }
  for(const {position,size,yaw} of layout.props)contact(...position,size[0],size[2],yaw);
  for(const b of layout.boxes)if(b.kind==='kickplate'){
    const [x,y,z]=b.min,[X,,Z]=b.max;
    contact((x+X)*.5,y,(z+Z)*.5,X-x,Z-z);
  }
  const field=new T.DataTexture(new Uint8Array(bytes.buffer),width,height*layers,T.RGBAFormat);
  field.name='marquee-lighting';field.minFilter=field.magFilter=T.LinearFilter;field.needsUpdate=true;
  return field;
}

function marqueeBakeLighting(T,root,fixtures,layout) {
  // Soft indirect contributions below the canopy and behind the balcony
  // lamps. These do not compete with the three local specular lights.
  const fill=[];
  for(const t of layout.tiers)for(let j=1;j<t.inner.length;j+=2){
    const [x,z]=t.inner[j];
    fill.push({x,y:t.y-.2,z,radius:5.65,gain:.76,tint:0xffd298});
  }
  for(const z of [26,32,38,45,51,58,65,70])for(const x of [41,50,56])
    fill.push({x,y:2.32,z,radius:6.7,gain:.58,tint:0xffcc87});
  for(const [x,y,z] of [[39.5,8.9,22],[54.5,12.4,73],[41.6,9.1,73],[55.4,5,32.4]])
    fill.push({x,y,z,radius:4.6,gain:1.32,tint:0xffc586});
  for(const z of [43,52])fill.push({x:62,y:-.24,z,radius:5.6,gain:.74,tint:0xffcd91});
  for(const z of [30,38,45,53,61,68])fill.push({x:94,y:4,z,radius:6.9,gain:.65,tint:0x99ccff});
  for(const z of [54,61,69,74])fill.push({x:14.4,y:5.7,z,radius:6,gain:.89,tint:0xffcc88});
  const field=marqueeLightField(T,fixtures.concat(fill),layout);
  const materials=new Set();root.traverse(o=>{if(o.isMesh)materials.add(o.material);});
  for(const m of materials){
    if(!m.isMeshStandardMaterial||m.userData.marqueeExterior)continue;
    const old=m.onBeforeCompile,key=m.customProgramCacheKey();
    m.onBeforeCompile=function(shader,renderer){
      old.call(this,shader,renderer);
      shader.uniforms.mqBounce={value:field};
      shader.vertexShader='varying vec3 mqPosition;\n'+shader.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
        vec4 mqPos=vec4(transformed,1.);
        #ifdef USE_INSTANCING
        mqPos=instanceMatrix*mqPos;
        #endif
        mqPosition=(modelMatrix*mqPos).xyz;`);
      shader.fragmentShader='varying vec3 mqPosition; uniform sampler2D mqBounce;\n'+shader.fragmentShader.replace('#include <aomap_fragment>',`#include <aomap_fragment>
        vec2 mqUV=clamp(mqPosition.xz*3./vec2(384.,304.),.002,.998);
        float level=clamp((mqPosition.y+2.)/2.4,0.,6.999);
        vec2 uv=vec2(mqUV.x,(mqUV.y+floor(level))*.125);
        vec4 low=texture2D(mqBounce,uv),high=texture2D(mqBounce,uv+vec2(0.,.125));
        vec2 pool=mix(low.rg,high.rg,fract(level));
        vec2 foot=fract(level)<.5?low.ba:high.ba;
        float base=(floor(level+.5)*2.4-3.3)+2.6*foot.y/max(foot.x,.01);
        float contact=foot.x*(1.-smoothstep(.04,.68,abs(mqPosition.y-base)));
        vec3 spill=pool.x*vec3(1.43,.788,.312)+pool.y*vec3(.23,.46,.84);
        reflectedLight.indirectDiffuse=(.69*reflectedLight.indirectDiffuse+diffuseColor.rgb*spill)*(1.-.54*contact);
        reflectedLight.indirectSpecular*=.71-.39*contact;
        float glint=pow(1.-max(0.,dot(normal,normalize(vViewPosition))),3.);
        reflectedLight.indirectSpecular+=spill*(.09+glint*.35)*pow(1.-roughnessFactor,2.);
        `);
    };
    m.customProgramCacheKey=()=>key+'-marquee-sliced-bounce';
  }
}

export { createMarqueeMaterials, marqueeBakeLighting, marqueePrints };
