// Original weather tiles for the CSS crossing animation. Bake offline with
// node tools/loading/particles.mjs. Each tile is one full 448px animation loop.
import {writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';

function draw(name) {
  const canvas=document.createElement('canvas');
  const size=canvas.width=canvas.height=448;
  const g=canvas.getContext('2d');
  let seed=17831;
  const rand=(n=1) => n*((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  // Wrap the actual brush strokes at both boundaries, including curls and stems.
  function stamp(x,y,angle,opacity,paint) {
    for(const dx of [-size,0,size]) for(const dy of [-size,0,size]) {
      g.save();
      g.translate(x+dx,y+dy);
      g.rotate(angle);
      g.globalAlpha=opacity;
      paint();
      g.restore();
    }
  }
  function gust(x,y,slope,radius) {
    stamp(x,y,slope,1,()=>{
      const f=g.createLinearGradient(-radius,0,radius,0);
      f.addColorStop(0,'#edaa4900');
      f.addColorStop(.65,'#ffdc8d05');
      f.addColorStop(1,'#f7b56400');
      g.strokeStyle=f;
      for(let j=0;j<9;j++){
        g.lineWidth=4+j*3;
        g.beginPath();
        g.moveTo(-radius,2);
        g.bezierCurveTo(-radius*.38,-18,radius*.2,16,radius,-3);
        g.stroke();
      }
    });
  }
  if(name==='sand') {
    gust(61,53,-.07,148);
    gust(293,334,.03,112);
    for(let j=0;j<248;j++) {
      const x=rand(size), y=rand(size);
      const r=.35+rand()**3*.95, length=2+rand()**2*16;
      const color=j%3?'#ffe29d':'#cb8045';
      stamp(x,y,Math.sin(y/22)*.11+rand(.11)-.06,.37+rand(.62),()=>{
        const f=g.createLinearGradient(-length,0,0,0);
        f.addColorStop(0,color+'00');
        f.addColorStop(1,color+'8f');
        g.fillStyle=f;
        g.fillRect(-length,-r*.6,length,1.2*r);
        g.beginPath();
        g.ellipse(0,0,r*1.6,r,0,0,Math.PI*2);
        g.fillStyle=j%3?'#fff3cb':'#de9c5b';
        g.fill();
      });
    }
  } else {
    const half='M0 -13L3 -6L5 -8L4 0L8 -5L9 -3L13 -4L11 0L13 1L6 6L8 8L1 7L0 7Z';
    // Acer saccharum. Alternate the curl and foreshortening of the lobes.
    const leaves=[
      [32,23,.41,.8,1.1], [173,61,.66,.85,2.9], [347,98,.33,.57,4.1],
      [254,143,.29,.9,.9], [61,196,.56,.54,-.6], [435,207,.48,.75,1.9],
      [231,274,.42,.55,-1.7], [356,315,.74,.95,2.2], [109,339,.57,.95,-.3],
      [282,403,.37,.7,1.8], [8,395,.29,.83,3.2]
    ];
    for(const [x,y,s,fold,t] of leaves) {
      const red=rand()<.5;
      stamp(x,y,t,.54+s*.55,()=>{
        g.scale(1.22*s*fold,1.22*s);
        for(let j=0;j<2;j++) {
          g.scale(-1,1);
          const f=g.createLinearGradient(0,-12,6,9);
          f.addColorStop(0,j?'#ffe777':'#fea03a');
          f.addColorStop(.45,red?(j?'#fb531c':'#ba2012'):(j?'#ff9d16':'#e95309'));
          f.addColorStop(1,red?'#8f1d0b':'#ac3013');
          g.fillStyle=f;
          g.fill(new Path2D(half));
          g.strokeStyle='#ffd16dba';
          g.lineWidth=.85;
          g.stroke(new Path2D('M0 6L10 -2M0 6L3 -4M0 6L6 6'));
        }
        g.strokeStyle='#ffd371';
        g.lineWidth=1.1;
        g.stroke(new Path2D('M0 -10Q-1 -2 0 6Q0 10 3 12'));
      });
    }
  }
  return canvas.toDataURL('image/webp',.96);
}

const browser=await chromium.launch({channel:process.env.CHROME_CHANNEL || 'chrome'});
try {
  const page=await browser.newPage();
  for(const name of ['sand','leaves']) {
    const data=await page.evaluate(draw,name);
    await writeFile(new URL('../../assets/launcher/loading/'+name+'.webp',import.meta.url),
      Buffer.from(data.split(',')[1],'base64'));
  }
} finally {
  await browser.close();
}
