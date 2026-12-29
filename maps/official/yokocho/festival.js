// A single local print run for the shopping district. The fish and scalloped
// waves recur on the festival cloth, shop cards and the delivery fleet.
export function festivalPrint(T){
  const sheet=document.createElement('canvas');
  sheet.width=sheet.height=2048;
  const ctx=sheet.getContext('2d'),cells={};
  const ink='#102236',cream='#ffedc5',red='#e04728',teal='#145667',gold='#f2b14e';
  const rect=(col,...box)=>{ctx.fillStyle=col;ctx.fillRect(...box);};
  const oval=(col,x,y,w,h=w)=>{
    ctx.fillStyle=col;ctx.beginPath();ctx.ellipse(x,y,w,h,0,0,Math.PI*2);ctx.fill();
  };
  function type(text,x,y,h,col,max=990,serif=false){
    ctx.fillStyle=col;ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.font='900 '+h+'px '+(serif?'"Hiragino Mincho ProN","Yu Mincho",serif':'"Hiragino Sans","Yu Gothic",sans-serif');
    ctx.fillText(text,x,y,max);
  }
  function waves(w,y,end,bg,fg,span){
    ctx.lineWidth=span*.024;
    for(let i=0;y<end+span;y+=span*.28,i++){
      for(let x=(i%2-1)*span*.5;x<=w+span*.5;x+=span){
        ctx.fillStyle=bg;ctx.beginPath();ctx.arc(x,y,span*.61,Math.PI,2*Math.PI);ctx.fill();
        ctx.strokeStyle=fg;
        for(let n=1;n<=5;n++){
          ctx.beginPath();ctx.arc(x,y,n*span*.113,Math.PI,2*Math.PI);ctx.stroke();
        }
      }
    }
  }
  function print(id,x,y,w,h,base,paint){
    cells[id]=[x,y,w,h];ctx.save();ctx.translate(x,y);ctx.beginPath();ctx.rect(0,0,w,h);ctx.clip();
    rect(base,0,0,w,h);paint();ctx.restore();
  }
  function koi(){
    const path=(color,d)=>{ctx.fillStyle=color;ctx.fill(new Path2D(d));};
    path(red,'M90 304 Q20 265 58 178 Q80 244 141 215 Q98 263 90 304 M230 283 Q207 190 311 162 Q309 248 230 283');
    path(cream,'M66 125 C134 9 239 14 285 132 C344 289 116 284 206 452 Q251 422 343 476 Q240 465 202 513 Q159 467 75 509 Q128 437 182 452 C60 371 207 273 97 217 Q43 183 66 125');
    path(red,'M87 101 Q130 53 163 61 Q214 94 168 123 Q142 142 87 101 M252 97 Q309 147 276 204 Q182 192 202 130 M120 235 Q163 177 220 220 Q262 242 204 284 L143 296 M142 350 Q154 314 190 323 Q161 362 179 399');
    ctx.strokeStyle='#66351e75';ctx.lineWidth=3;
    for(let i=0;i<6;i++)for(let j=0;j<4;j++){
      ctx.beginPath();ctx.arc(140+29*j-4*i,161+i*19,14,.16,Math.PI-.16);ctx.stroke();
    }
    for(const x of [86,250]){oval(ink,x,132,11,16);oval(cream,x-3,128,4);}
    ctx.strokeStyle=gold;ctx.lineWidth=4;
    for(const s of [-1,1]){
      ctx.beginPath();ctx.moveTo(170+s*20,49);ctx.quadraticCurveTo(169+s*83,-21,170+s*137,30);ctx.stroke();
    }
  }
  for(let i=0;i<2;i++)print('fish'+i,i*384,0,384,960,i?'#922527':ink,()=>{
    const base=i?'#922527':ink;
    waves(384,441,961,base,i?'#ffad6a92':'#58aecc',97);
    oval(i?gold:red,198,348,146);
    ctx.save();ctx.translate(58,163);ctx.rotate(.225);koi();ctx.restore();
    rect(cream,0,16,384,7);rect(cream,0,32,384,2);
    type('横 丁 夜 市',192,102,65,cream,317,true);
    rect(base,49,814,286,80);type('Y O K O C H O',192,857,32,cream,248);
    rect(cream,0,922,384,3);
    for(let j=0;j<384;j++){
      const l=Math.sin(j*.08)+.27*Math.cos(.22*j);
      rect(l>0?'#ffc27819':'#00000026',j,0,1,960);
    }
    for(let v=0;v<960;v+=4)rect('#13142620',0,v,384,1);
  });
  for(let i=0;i<4;i++)print('menu'+i,768+i*320,0,320,600,[cream,teal,red,'#f4cd83'][i],()=>{
    const dark=i===1||i===2,fg=dark?cream:ink;
    ctx.strokeStyle=fg;ctx.lineWidth=4;ctx.strokeRect(12,12,296,576);
    type(['本日のおすすめ','海鮮料理','炭火焼き','夜の喫茶'][i],160,60,40,fg,263,true);
    const list=[['だし巻き','焼き鳥','枝豆','日本酒'],['刺身盛り','天ぷら','焼き魚','梅酒'],
      ['ねぎま','つくね','手羽先','生ビール'],['珈琲','紅茶','プリン','チーズケーキ']][i];
    oval(dark?ink:red,160,201,92);oval(cream,160,201,76);
    oval('#784023',160,201,63);
    for(let n=0;n<5;n++)oval(n%2?'#ffc976':'#de7844',121+n*19,181+Math.sin(n*2)*16,13,26);
    for(let n=0;n<4;n++){
      const y=345+n*58;
      type(list[n],109,y,30,fg,154,true);type('¥'+(310+i*40+n*80),240,y,27,fg,92);
      rect(fg,34,y+26,250,1);
    }
  });
  // Die-cut sunburst labels, lacquer lettering, permit and registration cards.
  print('fleet',768,600,640,360,teal,()=>{
    waves(640,326,370,teal,'#70b9bc',90);
    oval(cream,135,135,113);oval(red,135,135,95);
    type('鮮',135,144,137,cream,160,true);type('月見水産',441,127,92,cream,338,true);
    type('TSUKIMI  •  FRESH FISH',443,217,25,cream,321);
  });
  print('taxi',1408,600,384,192,ink,()=>{
    rect(gold,10,11,364,170);rect(ink,16,17,352,158);
    type('横丁交通',192,81,75,cream,323);type('YOKOCHO TAXI',192,139,28,gold,323);
  });
  print('meter',1792,600,256,192,'#161514',()=>{
    rect(red,12,12,232,168);rect(ink,20,20,216,152);type('空車',128,98,92,'#ff613d',192);
  });
  for(let i=0;i<3;i++)print('plate'+i,1408+i*212,792,212,164,'#0e433c',()=>{
    type('横丁  5 0 0',106,42,24,'#fdffe8',180);type(['32-81','16-07','80-35'][i],112,104,60,'#fcfbee',174);
  });
  for(let i=0;i<2;i++)print('soda'+i,i*448,960,448,1088,i?'#1e528f':'#ab1819',()=>{
    for(let j=0;j<25;j++){
      ctx.save();ctx.translate(210,432);ctx.rotate(j*Math.PI*2/25);
      ctx.fillStyle='#ffffff18';ctx.fill(new Path2D('M0 0 L-65 -850 L65 -850 Z'));ctx.restore();
    }
    waves(448,864,1096,i?'#17346c':'#8b101c',i?'#339bcc':'#dd5135',144);
    oval(cream,224,206,153);oval(i?teal:red,224,206,141);
    type(i?'氷':'泉',224,222,199,cream,246,true);
    for(const [j,g] of [...(i?'ソーダ':'天然水')].entries())type(g,217,476+j*138,128,cream,280,true);
    rect(cream,0,916,448,96);type(i?'SODA CLUB':'MIZU',224,969,67,ink,372);
  });
  for(let i=0;i<2;i++)print('show'+i,896+i*576,960,576,1088,i?'#32132d':'#101b40',()=>{
    const hot=i?'#ffc056':'#ff4e93',cool=i?'#ff5c83':'#54f7ff';
    type('横丁    ★    '+(i?'歌謡祭':'ゲーム大会'),288,83,54,cream,480);
    oval(hot,288,430,236);
    for(let j=0;j<12;j++)rect(ink,0,401+21*j,576,3+j);
    if(i){
      ctx.save();ctx.translate(277,391);ctx.rotate(.55);
      rect(ink,-65,0,130,352);oval(ink,0,0,126);
      oval(cream,0,0,115);for(let j=-82;j<=82;j+=17)rect(ink,-82,j,164,9);
      rect(cream,-27,156,54,54);ctx.restore();
    }else{
      for(let j=0;j<15;j++){
        const x=144+j*21,h=70+(j*77)%130;rect(ink,x,619-h,22,h);
        for(let k=0;k<3;k++)rect(cool,x+6,629-h+k*19,6,7);
      }
      ctx.fillStyle=cream;ctx.fill(new Path2D('M98 510 L282 236 L478 510 L319 453 L286 536 L245 453 Z'));
      ctx.fillStyle=ink;ctx.fill(new Path2D('M250 384 L282 296 L318 384 Z'));
    }
    for(let j=0;j<28;j++)rect(cool,30+(j*111)%518,160+(j*67)%469,5,5);
    type(i?'MIDNIGHT':'ORBIT',290,743,118,hot,517);type(i?'LIVE':'CUP',290,853,105,cool,494);
    rect(cream,48,935,480,4);type(i?'入場無料   19:00':'参加受付中   20:00',288,988,44,cream,464);
  });
  const map=new T.CanvasTexture(sheet);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  const material=new T.MeshStandardMaterial({name:'yokocho-festival',map,emissiveMap:map,emissive:0xffffff,
    emissiveIntensity:.19,vertexColors:true,roughness:.56});
  const coord=(id,u,v)=>{
    const [x,y,w,h]=cells[id];return [(x+3+u*(w-6))/2048,1-(y+3+(1-v)*(h-6))/2048];
  };
  return {material,coord,uv:id=>[[0,0],[1,0],[1,1],[0,1]].map(([u,v])=>coord(id,u,v))};
}

// Double-faced festival silk. Align each side with its actual crossbar,
// including the quarter turn between a shop bracket and a bridge post.
export function hangingBanner(ctx,at,w,h,index){
  const {high,kit:k,press}=ctx,id='fish'+index;
  const q=(u,v)=>at((u-.5)*w,-v*h+.018*Math.sin(u*8)*v,
    (.013+.034*v)*Math.sin(5*Math.PI*u+.42*v)+.075*v*v);
  high.beam(k.chrome,at(-.56*w,0,0),at(.56*w,0,0),.042);
  const middle=at(0,0,0),right=at(1,0,0);
  const normal=[middle[2]-right[2],0,right[0]-middle[0]];
  for(let i=0;i<9;i++)for(let j=0;j<3;j++){
    const cell=[[i,j],[i+1,j],[i+1,j+1],[i,j+1]].map(([a,b])=>[a/9,b/3]);
    const corners=cell.map(([u,v])=>q(u,v));
    for(const s of [-1,1])high.polygon(press.material,corners,normal.map(n=>n*s),1,
      cell.map(([u,v])=>press.coord(id,s>0?u:1-u,1-v)));
  }
}
