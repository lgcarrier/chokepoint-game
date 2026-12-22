import { DRYDOCK_PLACEMENTS } from '../official/dry-dock/drydock-placements.js';

// Dry Dock industrial finishes. UVs in metres. Each tile shares one height
// field between sRGB paint, tangent normals and linear AO/roughness/metalness.
function drydockFinish(T, kind, span, size = 512) {
  const clamp = x => Math.max(0, Math.min(1, x));
  const smooth = x => x*x*(3-2*x);
  function hash(x,y,seed) {
    let h=Math.imul(x+seed,374761393)^Math.imul(y-seed,668265263);
    h=Math.imul(h^(h>>>13),1274126177);
    return ((h^(h>>>16))>>>0)/4294967296;
  }
  function noise(u,v,w,h,key) {
    const x=u*w,y=v*h,i=Math.floor(x),j=Math.floor(y),a=smooth(x-i),b=smooth(y-j);
    const n=(i+1)%w,m=(j+1)%h;
    return ((1-a)*hash(i,j,key)+a*hash(n,j,key))*(1-b)+((1-a)*hash(i,m,key)+a*hash(n,m,key))*b;
  }
  const count=size*size, heights=new Float32Array(count), colour=new Uint8ClampedArray(count*4);
  const normals=new Uint8ClampedArray(count*4), orm=new Uint8ClampedArray(count*4);
  const edge=t=>.5-Math.abs(t%1-.5);
  for(let y=0;y<size;y++) for(let x=0;x<size;x++) {
    const u=(x+.5)/size, v=(y+.5)/size, k=y*size+x;
    const cloud=noise(u,v,6,7,87), grit=noise(u,v,91,83,19), grain=hash(x,y,11)-.5;
    const streak=noise(u,v,65,4,27), mottling=noise(u,v,22,27,32);
    const fine=grain*.65+grit-.5, patch=cloud*.6+mottling*.4;
    let r,g,b,depth,ao=1,rough,metal=0;
    if(kind==='concrete') {
      // Four metre pour, hairline expansion cuts, scattered aggregate, chipped lips.
      const cut=Math.min(edge(u*2),edge(v*2)), joint=1-smooth(clamp((cut-.001+fine*.002)/.006));
      const pit=clamp((.17-grit*.7-mottling*.3-grain*.16)*9);
      const t=146+(patch-.5)*27+grain*16+(grit-.5)*14+(streak-.5)*7
        +hash(Math.floor(u*2),Math.floor(v*2),9)*9-57*joint-38*pit;
      r=t; g=t*.968; b=t*.896;
      depth=.0011*fine+.002*mottling-.005*joint-.0018*pit;
      rough=.63+patch*.28+fine*.09; ao=1-joint*.34-pit*.12;
    } else if(kind==='tank') {
      // A single wrap around the tank, with oxide following the two fill ports.
      const h=Math.sin(v*Math.PI*2);
      const lip=Math.min(Math.abs(u-.228),Math.abs(u-.693));
      const bleed=clamp((.12-lip+.049*streak)*7)*clamp((h+.55)*1.8);
      const mask=clamp((patch*.42+streak*.18+grit*.4+grain*.18+bleed*.15-h*.052-.615)*13);
      const chip=clamp((mask-.27)*2), band=h>.10&&h<.48;
      const shade=grain*15+28*(patch-.5)+19*(streak-.5);
      r=(band?190:218)*(1-mask)+mask*(134+17*grit)+shade;
      g=(band?79:193)*(1-mask)+mask*(87-25*chip)+shade;
      b=(band?32:151)*(1-mask)+mask*(53-22*chip)+shade;
      depth=.0012*fine-.0014*chip; rough=.49+.15*grit+.28*mask;metal=.19-.14*mask;
    } else if(kind==='deck') {
      const a=u*20,bay=v*20,row=Math.floor(bay),col=Math.floor(a);
      const dx=a%1-.5,dy=(bay%1-.5)*((row+col)%2?1:-1);
      const raised=smooth(clamp((.097-Math.abs(dx+dy)-Math.max(0,Math.abs(dx-dy)-.48)) * 17));
      const lip=clamp(1-140*Math.min(edge(u),edge(v)));
      const t=112+24*raised+21*grain+30*(patch-.5)-lip*54;
      r=t*.91; g=t; b=t*1.035;
      depth=.0038*raised+.00062*fine-lip*.005; rough=.58-.19*raised+grit*.16; metal=.52; ao=1-lip*.44;
    } else {
      // Rolled flutes run along V. Folded joints trap runoff and expose red
      // primer. The neutral enamel version takes a per-piece vertex pigment.
      const zinc=kind==='zinc', xRib=u*16, rib=zinc?smooth(clamp((edge(xRib)-.12)*7)):0;
      const hem=zinc?clamp(1-Math.min(edge(u*2),edge(v))*100):0;
      const rivet=zinc?clamp((.009-Math.hypot(edge(xRib)/16,edge(v*3)/3)) * 350):0;
      const wear=clamp((.43*patch+.26*streak+.31*grit+.23*hem+.11*grain-.65)*12);
      const t=(zinc?151:227)+(patch-.5)*33+(streak-.5)*20-38*hem+fine*16+14*rib-42*rivet;
      r=t*(zinc?.72:1)+wear*(126-t*.72); g=t*(zinc?.94:1)-78*wear; b=t-112*wear;
      depth=.009*rib-.002*hem+.0005*fine-.001*wear+.002*rivet;
      rough=.45+.16*patch+.26*wear+.08*grit; metal=(zinc?.39:.16)*(1-wear); ao=1-.29*hem-.18*rivet;
    }
    const i=4*k;
    colour[i]=r; colour[i+1]=g; colour[i+2]=b; colour[i+3]=255;
    orm[i]=255*ao; orm[i+1]=255*rough; orm[i+2]=255*metal; orm[i+3]=255;
    heights[k]=depth;
  }
  for(let y=0;y<size;y++) for(let x=0;x<size;x++) {
    const k=y*size+x, i=k*4, gain=size/(2*span);
    const a=(heights[y*size+(x+size-1)%size]-heights[y*size+(x+1)%size])*gain;
    const b=(heights[((y+size-1)%size)*size+x]-heights[((y+1)%size)*size+x])*gain;
    const scale=127/Math.hypot(a,b,1);
    normals[i]=128+a*scale; normals[i+1]=128+b*scale; normals[i+2]=128+scale; normals[i+3]=255;
  }
  function texture(bytes, channel) {
    const map=new T.DataTexture(new Uint8Array(bytes.buffer),size,size);
    map.name='drydock-'+kind+'-'+channel;
    map.colorSpace=channel==='albedo'?T.SRGBColorSpace:T.NoColorSpace;
    map.wrapS=map.wrapT=T.RepeatWrapping; map.repeat.setScalar(1/span);
    map.magFilter=T.LinearFilter; map.minFilter=T.LinearMipmapLinearFilter;
    map.generateMipmaps=true; map.anisotropy=8; map.needsUpdate=true;
    return map;
  }
  const packed=texture(orm,'orm');
  return new T.MeshStandardMaterial({name:'drydock-'+kind,map:texture(colour,'albedo'),
    normalMap:texture(normals,'normals'),roughnessMap:packed,aoMap:packed,metalnessMap:packed,
    roughness:1,metalness:1,vertexColors:true});
}

// One atlas for enamel signs, counter paperwork, stencils and glazed friezes.
// The gutter on each cell prevents neighbouring designs bleeding into a sign.
function drydockGraphics(T) {
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=2048;
  const c=canvas.getContext('2d'), ink='#182f36', teal='#086469', ochre='#d89b38', ivory='#fae8bc', red='#a33e29';
  const charts={};
  function cell(key,x,y,w,h,paint) {
    c.save(); c.translate(x+4,y+4); c.beginPath(); c.rect(0,0,w-8,h-8); c.clip();
    c.scale((w-8)/w,(h-8)/h); paint(w,h); c.restore();
    charts[key]=[(x+5)/2048,1-(y+h-5)/2048,(w-10)/2048,(h-10)/2048];
  }
  function text(label,x,y,size,color,width,font='Arial') {
    c.fillStyle=color; c.font='bold '+size+'px '+font; c.fillText(label,x,y,width);
  }
  function diamond(x,y,r,color) {
    c.save(); c.translate(x,y); c.rotate(Math.PI/4); c.fillStyle=color; c.fillRect(-r,-r,2*r,2*r); c.restore();
  }
  cell('frieze',0,0,1024,128,()=>{
    c.fillStyle=ink;c.fillRect(0,0,1024,128);
    for(const y of [4,117]) { c.fillStyle=ochre; c.fillRect(0,y,1024,7); }
    for(let x=64;x<1024;x+=128){
      diamond(x,64,35,ivory); diamond(x,64,30,teal);
      c.fillStyle=ivory;c.fillRect(x-17,47,34,34);diamond(x,64,17,ivory);
      diamond(x,64,10,red); diamond(x+64,64,8,ochre);
    }
  });
  cell('hazard',1024,0,1024,128,()=>{
    c.fillStyle=ink;c.fillRect(0,0,1024,128);c.fillStyle='#f1aa36';
    for(let x=-128;x<1024;x+=128){
      c.beginPath(); c.moveTo(x,0);c.lineTo(x+64,0);c.lineTo(x+192,128);c.lineTo(x+128,128);c.fill();
    }
  });
  const signs=[
    ['terminal','DRY DOCK','FREIGHT TERMINAL   •   07',teal],
    ['customs','CUSTOMS','TRANSIT OFFICE   /   03',red],
    ['dispatch','DISPATCH','OPERATIONS   /   01',teal],
    ['pump','PUMP STATION','DRAINAGE   /   02',ink],
    ['under','VIADUCT','CENTRAL LINE   /   04',teal],
    ['cargo','EXPORT','BONDED   /   7806',ink],
    ['hoist','SWL  10 t','HOIST   /   07-A',red],
    ['vent','AIR INTAKE','PLANT   /   07-B',ink],
    ['bridge','EAST WORKS','FREIGHT TERMINAL   /   A',teal],
    ['west','WEST GATE','ARCH COURT   /   B',red],
    ['arrowA','A   →','WAREHOUSE',teal],
    ['arrowB','←   B','ARCH COURT',red],
  ];
  signs[13]=['northA','←   A','WAREHOUSE',teal];
  signs[14]=['northB','B   →','ARCH COURT',red];
  signs.forEach(([key,name,sub,bg],j)=>cell(key,(j%4)*512,j>=12?1856:128+Math.floor(j/4)*192,512,192,(w,h)=>{
    c.fillStyle=bg;c.fillRect(0,0,w,h);c.strokeStyle=ivory;c.lineWidth=4;c.strokeRect(9,9,w-18,h-18);
    text(sub,31,52,28,ivory,450,'monospace');text(name,25,152,96,ivory,457);
    for(const x of [19,493])for(const y of [19,173]){c.fillStyle='#afaaa0';c.fillRect(x-3,y-3,6,6);}
  }));
  cell('schedule',0,704,1024,640,(w,h)=>{
    c.fillStyle=ink; c.fillRect(0,0,w,h); text('DRY DOCK',32,80,66,ivory,440);
    text('SHIFT   02    /    FREIGHT',519,74,32,ochre,470,'monospace');
    text('LOT          ORIGIN           BAY     TIME    STATUS',34,146,30,'#97bcbd',950,'monospace');
    ['TANGER','ALEXANDRIA','ORAN','SUEZ','VALLETTA','TUNIS','PORT SAID','AGADIR'].forEach((port,j)=>{
      const y=160+j*58;c.fillStyle=j%2?'#25454b':'#344d50';c.fillRect(21,y,982,54);
      const line='DD-'+(733+j*17)+'    '+port.padEnd(14,' ')+'  0'+(1+(j%4))+'     '+(12+j)+':30';
      text(line,34,y+40,33,ivory,755,'monospace');text(j%3?'IN BAY':'HOLD',808,y+40,33,j%3?'#9cdbb9':ochre,180,'monospace');
    });
  });
  cell('plan',1024,704,1024,640,(w,h)=>{
    c.fillStyle='#dfd2ad';c.fillRect(0,0,w,h);text('TRANSIT   /   07',36,72,47,ink,670);
    text('YARD PLAN',720,72,36,red,280,'monospace');
    for(let y=110;y<609;y+=24) for(let x=30;x<996;x+=24) {c.fillStyle='#b7ad93';c.fillRect(x,y,3,3);}
    c.lineWidth=9;c.strokeStyle=teal;
    for(const [x,y,a,b] of [[80,156,274,190],[78,416,258,100],[440,150,120,96],[651,177,252,310],[404,327,190,195]]) {
      c.strokeRect(x,y,a,b);
      for(let v=0;v<b-44;v+=28) {c.fillStyle='#a7ab96';c.fillRect(x+17,y+16+v,a-34,21);}
    }
    c.strokeStyle=red;c.beginPath();c.moveTo(375,576);c.lineTo(375,272);c.lineTo(611,272);c.lineTo(611,424);c.stroke();
    for(const [x,y] of [[375,560],[375,272],[611,424]])diamond(x,y,14,red);
  });
  for(let j=0;j<4;j++) cell('bay'+j,512*j,1344,512,512,(w,h)=>{
    c.fillStyle=[ink,teal,red,ink][j]; c.fillRect(0,0,w,h);
    c.fillStyle=ochre;c.fillRect(0,0,w,23);
    text(['A','01','02','07'][j],40,386,410,ivory,431);
    text('D D   /   T E R M I N A L',42,474,33,ivory,430,'monospace');
  });
  cell('waybill',0,1856,512,192,(w,h)=>{
    c.fillStyle='#eadfbe';c.fillRect(0,0,w,h);
    text('DD  /  037',23,88,66,ink,326); text('FRAGILE    ↑↑',27,155,38,red,320,'monospace');
    for(let x=370;x<496;x+=5){c.fillStyle=ink;c.fillRect(x,20,1+(x%4),130);}
  });
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace; map.anisotropy=8;
  const material=new T.MeshStandardMaterial({name:'drydock-enamel-graphics',map,roughness:.58,metalness:.08});
  return {material,charts};
}

// A single world-space mask breaks up repeated sand ripples. R is contact,
// G is compressed ground and wheel wear, B is warm light from the fixtures.
// Only upward-facing ground receives it. Roofs and the bridge use other finishes.
function drydockFloorWear(T, kit, layout) {
  const start=performance.now(), canvas=document.createElement('canvas');
  const size=2048, scale=size/100;
  canvas.width=canvas.height=size;
  const ctx=canvas.getContext('2d');
  ctx.scale(scale,scale);
  ctx.fillStyle='#000'; ctx.fillRect(0,0,100,100);
  ctx.globalCompositeOperation='lighter';
  function ellipse(x,z,rx,rz,value) {
    ctx.save(); ctx.translate(x,z); ctx.scale(rx,rz);
    const g=ctx.createRadialGradient(0,0,0,0,0,1);
    g.addColorStop(0,value);g.addColorStop(1,'rgba(0,0,0,0)');
    ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore();
  }
  // Grounded shapes cast a short, soft edge. Do not project an upper deck
  // or the guardhouse ceiling into a route below it.
  function contact(x,z,w,d) {
    ctx.save();
    ctx.filter='blur(2.4px)';
    for(const [radius,opacity] of [[.55,.082],[.28,.155],[.1,.245]]){
      ctx.fillStyle='rgba(255,0,0,'+opacity+')';
      ctx.fillRect(x-radius,z-radius,w+2*radius,d+2*radius);
    }
    ctx.restore();
  }
  for(const {material,min,max,render} of layout.boxes){
    if(material==='sandstone'&&min[1]===-4 || material==='crateWood' ||
       material==='containerHull' || material==='ashlar'&&min[1]<=0 && max[1]>=.3 ||
       material==='concreteWall'&&render&&min[1]===0)contact(min[0],min[2],max[0]-min[0],max[2]-min[2]);
  }
  for(const entry of DRYDOCK_PLACEMENTS) {
    const [x,y,z]=entry.position;
    if(y>2.65||entry.prop==='date-palm')continue;
    if(entry.prop.startsWith('container')){
      const a=entry.prop.includes('40')?6.06:3.03, sideways=Math.abs(Math.sin(entry.rotationY))>.9;
      const w=sideways?1.22:a,d=sideways?a:1.22;
      contact(x-w,z-d,2*w,2*d);
    }else ellipse(x,z,1.07,.92,'rgba(255,0,0,.62)');
  }
  ellipse(18.85,32.3,5.13,1.94,'#e30000');
  for(const x of [16.04,20.07,21.37])for(const z of [31.29,33.31])ellipse(x,z,.66,.51,'#bb0000');
  for(const [x,z] of [[75,46],[88,28],[81,24.2],[70.6,46.4],[14,52],[14,66],[14,78],[49,44],[29,59]])
    ellipse(x,z,4.2,4.9,'#0000ff');
  ctx.lineCap='round';
  // Swept tyre marks follow the truck, staging loop and loading approach.
  for(const path of [
    [16,32.3,26,32.3,23,31,23,20],[14,45,14,38,14,36,19,32],
    [82,80,82,70,86,64,86,52],[68,79,77,79,82,72,83,57],
    [36,87,47,86,60,90,65,77],[78,56,84,54,88,55,87,42]
  ])for(const d of [-.97,.97]){
    const [x,z,a,b,c,e,p,q]=path;
    const normal=(u,v)=>[d*v/Math.hypot(u,v),-d*u/Math.hypot(u,v)];
    const f=normal(a-x,b-z),l=normal(p-c,q-e);
    ctx.beginPath();ctx.moveTo(x+f[0],z+f[1]);
    ctx.bezierCurveTo(a+f[0],b+f[1],c+l[0],e+l[1],p+l[0],q+l[1]);
    for(const [width,opacity,dashes] of [[.55,.105,[]],[.33,.25,[]],[.295,.41,[.065,.147]]]){
      ctx.strokeStyle='rgba(0,255,0,'+opacity+')';ctx.lineWidth=width;
      ctx.lineCap='butt';ctx.setLineDash(dashes);ctx.stroke();
    }
  }
  const texture=new T.CanvasTexture(canvas);
  texture.flipY=false;texture.colorSpace=T.NoColorSpace;
  texture.anisotropy=4;texture.name='drydock-ground-contact';
  kit.cost.rgbaMipMiB+=size*size*16/3/1048576;
  kit.cost.textures++;
  kit.cost.bakeMs+=performance.now()-start;
  for(const material of new Set([kit.sandFloor,kit.concreteFloor,kit.slabFloor,kit.stoneFloor])) {
    const sand=material===kit.sandFloor, paving=material===kit.stoneFloor;
    // Paving is also used on the upper crossing and in the guardhouse.
    const ceiling=paving?'0.05':'2.55';
    material.onBeforeCompile=shader=>{
      shader.uniforms.dryGround={value:texture};
      shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec4 vDryGround;')
        .replace('#include <begin_vertex>','#include <begin_vertex>\nvDryGround=vec4(position,normal.y);');
      shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec4 vDryGround; uniform sampler2D dryGround;')
        .replace('#include <map_fragment>',`#include <map_fragment>
          vec3 wear=vec3(0.);
          if(vDryGround.w>.9 && vDryGround.y<${ceiling}){
            vec2 groundUV=vDryGround.xz*.01;
            wear=texture2D(dryGround,groundUV).rgb;
            float chips=texture2D(map,vMapUv*2.41).g;
            float grit=texture2D(map,groundUV*5.13).r;
            diffuseColor.rgb*=1.-min(.62,wear.r)*(.56+chips*.53);
            diffuseColor.rgb*=mix(vec3(1.),vec3(.52,.39,.28),wear.g*clamp(1.25-1.85*chips,.24,1.));
            ${sand?'diffuseColor.rgb*=vec3(.94,.76,.65)+grit*vec3(.40,.36,.48);':''}
          }`)
        .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
          totalEmissiveRadiance+=wear.b*vec3(.98,.39,.095)*diffuseColor.rgb;`);
    };
    material.customProgramCacheKey=()=> 'drydock-ground-'+(sand?'sand':'solid')+ceiling;
  }
}

export { drydockFinish, drydockFloorWear, drydockGraphics };
