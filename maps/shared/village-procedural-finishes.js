
/* Original procedural joinery and textile designs, authored without image inputs.
 * Legacy strings are routing keys only. No source artwork, labels or decorative
 * motifs are sampled. Geometry UV extents determine aspect ratio, not design. */
const VILLAGE_PROCEDURAL_FINISH_NAMES=Object.freeze([
  'bStuccoWnd','wlStuccoWnd','shutteredWindow','woodedWindow','floweredWindow','windowWhite','windowHalf',
  'oakDoor','oldDoor','wlPaper','wlPaper1','redRug','redHangingRug','blueRug','~blueRug','blueHangingRug','magHangingRug',
  'wlStuccoBrdr','bStuccoBrdr','gryStuccoSpade','groutTiles','oldWood','panelWood',
  '64crate0','64crate1','64crateTop','bigCrate0','bigCrate2','bigCrateTop','crateBox','crateBoxLabel'
]);
function villageProceduralFinish(name,dimensions){
  if(!VILLAGE_PROCEDURAL_FINISH_NAMES.includes(name))return null;
  if(!dimensions?.every(n=>n>0))throw Error('Village finish has no chart extent: '+name);
  const W=Math.max(16,Math.round(512*dimensions[0]/Math.max(...dimensions))),H=Math.max(16,Math.round(512*dimensions[1]/Math.max(...dimensions)));
  const canvas=document.createElement('canvas'),heightCanvas=document.createElement('canvas');
  canvas.width=heightCanvas.width=W;canvas.height=heightCanvas.height=H;
  const c=canvas.getContext('2d'),hc=heightCanvas.getContext('2d');c.scale(W,H);hc.scale(W,H);
  const hash=(x,y,s=0)=>{let n=Math.imul(x+379,374761393)^Math.imul(y+127,668265263)^Math.imul(s+197,1274126177);n=Math.imul(n^(n>>>13),1274126177);return((n^(n>>>16))>>>0)/4294967296;};
  const seed=[...name].reduce((a,v)=>Math.imul(a,31)+v.charCodeAt(0),713)>>>0;
  let randomState=seed,random=()=>{randomState=(Math.imul(randomState,1664525)+1013904223)>>>0;return randomState/4294967296;};
  const rgba=(height,roughness)=>`rgb(${height},${Math.round(roughness*255)},${height})`;
  function rect(x,y,w,h,color,height=128,rough=.8){c.fillStyle=color;c.fillRect(x,y,w,h);hc.fillStyle=rgba(height,rough);hc.fillRect(x,y,w,h);}
  function stroke(x1,y1,x2,y2,width,color,height=135,rough=.8){for(const[ctx,paint]of[[c,color],[hc,rgba(height,rough)]]){ctx.strokeStyle=paint;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();}}
  function ellipse(x,y,rx,ry,color,height=150,rough=.8,angle=0){for(const[ctx,paint]of[[c,color],[hc,rgba(height,rough)]]){ctx.fillStyle=paint;ctx.beginPath();ctx.ellipse(x,y,rx,ry,angle,0,Math.PI*2);ctx.fill();}}
  function field(base,rough=.9){rect(0,0,1,1,base,128,rough);for(let n=0;n<1700;n++){const x=random(),y=random(),r=.001+random()*.004;c.fillStyle=random()>.5?'rgba(247,230,197,.06)':'rgba(65,48,32,.055)';c.fillRect(x,y,r,r*W/H);}}
  function wood(x,y,w,h,base='#8d7454',vertical=true,boards=5){
    rect(x,y,w,h,base,148,.78);c.save();hc.save();for(const ctx of[c,hc]){ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();}
    for(let b=0;b<boards;b++){
      const q=b/boards,tone=hash(b,17,seed),xx=vertical?x+w*q:x,yy=vertical?y:y+h*q,bw=vertical?w/boards:w,bh=vertical?h:h/boards;
      c.fillStyle=tone>.5?`rgba(221,190,140,${(tone-.5)*.21})`:`rgba(45,31,19,${(.5-tone)*.25})`;c.fillRect(xx,yy,bw,bh);
      stroke(vertical?x+w*q:x,vertical?y:y+h*q,vertical?x+w*q:x+w,vertical?y+h:y+h*q,.0025,'#5f503b',120,.89);
      stroke(vertical?xx+.003:xx,vertical?yy:yy+.003,vertical?xx+.003:xx+bw,vertical?yy+bh:yy+.003,.0015,'rgba(215,185,135,.32)',151,.74);
    }
    for(let n=0;n<320;n++){const a=random(),phase=random()*6,alpha=.055+random()*.135;for(const[ctx,paint]of[[c,`rgba(41,30,20,${alpha})`],[hc,rgba(144+Math.round(random()*8),.75+random()*.09)]]){ctx.strokeStyle=paint;ctx.lineWidth=.0007+random()*.001;ctx.beginPath();for(let k=0;k<=20;k++){const t=k/20,bend=Math.sin(t*6+phase)*.004+Math.sin(t*15+phase)*.001;const xx=vertical?x+w*(a+bend):x+w*t,yy=vertical?y+h*t:y+h*(a+bend);k?ctx.lineTo(xx,yy):ctx.moveTo(xx,yy);}ctx.stroke();}}
    for(const ctx of[c,hc])ctx.restore();
  }
  function frame(x,y,w,h,base='#70634f',border=.035){
    rect(x,y,w,h,'#383a30',90,.91);wood(x+.003,y+.003,w-.006,border,base,false,1);wood(x+.003,y+h-border,w-.006,border,base,false,1);wood(x+.003,y+border,border,h-border*2,base,true,1);wood(x+w-border,y+border,border-.003,h-border*2,base,true,1);
    stroke(x+border*.22,y+border*.3,x+w-border*.22,y+border*.3,.002,'#c3ad83',175,.66);
  }
  const window=/Wnd|Window|window/.test(name),door=/Door/.test(name),crate=/crate/i.test(name),textile=/Rug|Paper/.test(name);
  let description,relief=.005,roughness=.85;
  if(window){
    const facade=/StuccoWnd/.test(name),x=facade?.345:.045,y=facade?.12:.035,w=facade?.31:.91,h=facade?.63:.93;
    field(name==='bStuccoWnd'?'#c9b59a':'#c9c5b4');
    frame(x,y,w,h,name==='windowWhite'?'#9caaa1':'#646a59',facade?.018:.055);
    const b=facade?.024:.065,gx=x+b,gy=y+b,gw=w-2*b,gh=h-2*b;
    rect(gx,gy,gw,gh,'#505e5b',80,.42);
    // Quiet blue-green glazing, two broad lights and one transom: an original
    // joinery family, not the old pane counts or decorative silhouettes.
    for(let pane=0;pane<2;pane++){const px=gx+gw*pane/2+.004,pw=gw/2-.008;const g=c.createLinearGradient(px,gy,px+pw,gy+gh);g.addColorStop(0,'#80968e');g.addColorStop(.43,'#64766f');g.addColorStop(1,'#374942');rect(px,gy+.004,pw,gh-.008,g,82,.40);stroke(px+.009,gy+.04,px+pw*.63,gy+gh*.82,.003,'rgba(195,210,184,.16)',84,.39);}
    wood(gx+gw*.49,gy,gw*.035,gh,'#758170',true,1);wood(gx,gy+gh*.28,gw,gh*.035,'#758170',false,1);
    rect(x-.018,y+h+.005,w+.036,b*.6,'#b9b5a3',175,.88);
    if(name==='shutteredWindow'){for(const sx of[x,x+w*.76]){rect(sx,y,w*.24,h,'#566250',155,.77);for(let j=0;j<12;j++)stroke(sx+.008,y+h*(j+.7)/12,sx+w*.24-.008,y+h*(j+.7)/12,.009,'#7b856a',170,.73);}}
    if(name==='floweredWindow'){rect(.13,.79,.74,.16,'#87735b',166,.85);for(let n=0;n<35;n++){const xx=.15+random()*.7,yy=.73+random()*.11;ellipse(xx,yy,.023,.012,'#697754',157,.95,random()*3);if(n%4===0)ellipse(xx,yy-.022,.014,.018,'#b69b79',160,.9);}}
    description='Original olive joinery, two-light glazing and transom with weathered mineral sill';relief=.008;
  }else if(door){
    const painted=name==='oldDoor';wood(0,0,1,1,painted?'#6a796b':'#8c7252',true,7);frame(.035,.025,.93,.95,painted?'#819080':'#9d8360',.055);
    // Three tall inset panels, with separate horizontal mail-slot hardware.
    for(let p=0;p<3;p++){const x=.13+p*.255;rect(x,.13,.22,.72,'#3f4438',95,.9);wood(x+.013,.145,.194,.69,painted?'#829488':'#a67b4f',true,2);stroke(x+.013,.145,x+.207,.145,.006,'#b3a480',174,.7);}
    rect(.42,.39,.16,.035,'#817b60',170,.48);rect(.44,.401,.12,.01,'#32382e',94,.84);ellipse(.83,.53,.013,.011,'#a79c74',185,.42);stroke(.83,.53,.78,.53,.012,'#a79c74',185,.42);
    description='Original three-panel timber entrance with inset joinery and brushed brass hardware';relief=.012;
  }else if(crate){
    const dark=/big/i.test(name),base=dark?'#916038':'#bc8b51';wood(0,0,1,1,base,true,dark?9:6);frame(.015,.015,.97,.97,dark?'#75502f':'#997042',.065);
    // Leave the middle clear for the bevelled brace. Carry continuous
    // timber grain across the joint where narrow boards meet their battens.
    wood(.079,.079,.842,.842,dark?'#a27950':'#ba9361',true,dark?9:6);
    for(let j=0;j<7;j++){
      const x=.1+random()*.8,y=.1+random()*.8;
      for(let k=3;k>0;k--)ellipse(x,y,.003*k,.007*k,k%2?'#735134':'#9f764f',144,.76,.13);
    }
    for(const x of[.055,.26,.74,.945])for(const y of[.055,.94]){ellipse(x,y,.007,.007,'#514e40',173,.58);stroke(x-.003,y,x+.003,y,.001,'#a5a08b',175,.49);}
    if(/1|2|Label/.test(name)){rect(.147,.18,.233,.156,'#d0c4a0',154,.94);c.fillStyle='#595d47';c.font='600 .043px sans-serif';c.textAlign='center';c.fillText('BORGO',.263,.245);c.font='.026px monospace';c.fillText('ORTO • 24',.263,.29);stroke(.18,.306,.35,.306,.003,'#787963',155,.94);}
    description='Grained timber shipping crate with offset orchard label';relief=.009;
  }else if(textile){
    const paper=/Paper/.test(name),blue=/blue|Paper1/.test(name),hanging=/Hanging/.test(name);field(paper?(blue?'#c7c9b9':'#d2c6aa'):blue?'#667b80':name==='magHangingRug'?'#806d7c':'#986d62',.97);
    const motif=paper?(blue?'#849588':'#9d9f7e'):blue?'#a4b0a2':'#c2a389';
    if(paper){
      // Small olive sprigs and a thin trailing vine, about 18 cm per repeat.
      rect(0,0,1,1,blue?'#c4cebc':'#e1cca4',126,.94);
      for(let row=0;row<18;row++)for(let col=-1;col<=16;col++){
        const x=(col+(row%2)*.5)/16,y=(row+.5)/18;
        const ink=blue?'#728c7e':'#927f61';
        for(const s of [-1,1]){
          stroke(x,y,x+s*.03125,y+.02778,.0018,blue?'#97ad99':'#c0ab80',132,.92);
          ellipse(x+s*.010,y+.003,.008,.003,ink,133,.9,-s*.53);
          ellipse(x+s*.006,y-.009,.005,.0026,ink,133,.9,s*.77);
        }
        ellipse(x,y-.015,.0027,.004,blue?'#aa7751':'#844637',135,.86);
      }
    }
    else{
      const dye=blue?'#225668':name==='magHangingRug'?'#763850':'#8c3427';
      rect(0,0,1,1,dye,128,.98);
      const diamond=(x,y,r,col)=>{for(let s of [-1,1])for(let q of [-1,1])stroke(x+s*r,y,x,y+q*r,.003,col,133,.97);};
      for(let row=0;row<6;row++)for(let col=0;col<6;col++){
        const x=(col+.5)/6,y=(row+.5)/6;
        diamond(x,y,.079,'#be8654');diamond(x,y,.061,'#563532');diamond(x,y,.031,'#ebcc91');
        for(let a=0;a<8;a++){
          const theta=a*Math.PI/4;
          ellipse(x+.038*Math.cos(theta),y+.038*Math.sin(theta),.013,.005,a%2?motif:'#c89862',132,.97,theta);
        }
        ellipse(x,y,.01,.01,'#ceb282',132,.98);
      }
      if(hanging)for(const y of[.025,.075,.925,.975])stroke(0,y,1,y,.014,motif,133,.98);
    }
    for(let row=0;row<128;row++)stroke(0,row/128,1,row/128,.001,'rgba(219,208,176,.10)',129,.98);
    description=paper?'Original repeating paired-leaf print on matte paper':'Original small diamond flatweave with restrained yarn variation';relief=paper?.0003:.0012;
  }else if(name==='groutTiles'){
    field('#cbbea2');
    for(let y=0;y<4;y++)for(let x=0;x<4;x++){
      const u=x/4,v=y/4;
      rect(u+.004,v+.004,.242,.242,'#b8a688',123,.92);
      rect(u+.012,v+.012,.226,.226,'#d7c8ae',151,.87);
      rect(u+.027,v+.027,.196,.196,'#caba9c',139,.91);
      rect(u+.031,v+.031,.188,.188,'#d9cdb4',137,.92);
    }
    description='Recessed lime plaster ceiling panels';relief=.009;
  }else if(/Wood/.test(name)){
    wood(0,0,1,1,name==='oldWood'?'#948068':'#947963',name==='oldWood',name==='oldWood'?7:9);description='Original seeded timber grain and narrow plank construction';relief=.003;
  }else{
    field(name==='bStuccoBrdr'?'#c9b69b':'#c8c7b7');rect(0,.88,1,.12,'#afa99a',150,.89);stroke(0,.885,1,.885,.012,'#d8d1b9',175,.8);stroke(0,.94,1,.94,.006,'#928f82',137,.93);
    description='Original mineral limewash with simple limestone bead moulding';relief=.006;
  }
  // Pixel-scale pigment and surface irregularity are deterministic and bounded;
  // normals/roughness follow authored material regions, never image luminance.
  for(const ctx of[c,hc])ctx.setTransform(1,0,0,1,0,0);
  const pixels=c.getImageData(0,0,W,H),channels=hc.getImageData(0,0,W,H);
  for(let k=0;k<pixels.data.length;k+=4){const x=(k/4)%W,y=Math.floor(k/4/W),grain=(hash(x,y,seed)-.5)*3;for(let n=0;n<3;n++)pixels.data[k+n]+=grain;const dh=(hash(x>>1,y>>1,seed+17)-.5)*2;channels.data[k]+=dh;channels.data[k+2]=channels.data[k];}
  c.putImageData(pixels,0,0);hc.putImageData(channels,0,0);
  return {canvas,heightCanvas,packedRoughness:true,relief,roughness,metalness:0,description,recipe:'village-independent-finish-v1/'+name,sourceImagesUsed:false};
}

export { villageProceduralFinish };
