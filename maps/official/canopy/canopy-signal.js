
// Steel tread plates at the relay station. The floor survey supplies metre UVs.
// Pigment, pressing depth, oxidation and the joint recess share one lattice.
function createCanopyHangarFloor(T) {
  const n=512,period=2.56,albedo=new Uint8ClampedArray(n*n*4),orm=new Uint8ClampedArray(n*n*4);
  const relief=new Float32Array(n*n),normal=new Uint8ClampedArray(n*n*4);
  let seed=1707;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const sat=t=>Math.max(0,Math.min(1,t));
  for(let z=0;z<n;z++)for(let x=0;x<n;x++){
    const i=z*n+x,j=i*4,u=x%256,v=z%256;
    const edge=Math.min(u,v,256-u,256-v),joint=sat((3-edge)/2);
    const d=Math.hypot(Math.min(u,256-u)-13,Math.min(v,256-v)-13);
    const bolt=sat(3.3-d),socket=sat(4.6-d)*(1-bolt);
    const a=x%16-8,b=z%16-8,sign=((x>>4)+(z>>4))%2?1:-1;
    const tread=sat(1.5-Math.abs(a-sign*b)*.65)*sat(4.8-Math.abs(a+sign*b)*.53)*sat((edge-14)/6);
    const wave=Math.cos(.02454369*x+.5*Math.sin(.073631*z))+Math.cos(.0368155*z+.8*Math.cos(.049087*x));
    const grain=rand()-.5,wear=sat(.25+.27*wave+grain*.55);
    const rust=sat(1-edge/10)*(.4+grain*.67)+wear*.22;
    const value=110+grain*17+wave*4+tread*(11+16*wear)-joint*65+bolt*20-socket*56;
    albedo[j]=value+rust*16;albedo[j+1]=value+6-rust*23;albedo[j+2]=value+3-rust*36;albedo[j+3]=255;
    relief[i]=.0016*tread-.004*joint+.0006*bolt-.001*socket+grain*.00045;
    orm[j]=255-99*joint-86*socket;orm[j+1]=163+rust*39+grain*24-33*tread-25*wear;
    orm[j+2]=99+40*tread-77*rust;orm[j+3]=255;
  }
  for(let i=0;i<relief.length;i++){
    const x=i%n,y=i-x;
    const dx=(relief[y+((x-1)&511)]-relief[y+((x+1)&511)])*n/(2*period);
    const dz=(relief[(i-n)&(n*n-1)]-relief[(i+n)&(n*n-1)])*n/(2*period);
    const scale=127/Math.hypot(dx,dz,1);
    const j=i*4;
    normal[j]=128+dx*scale;normal[j+1]=128+dz*scale;normal[j+2]=128+scale;normal[j+3]=255;
  }
  function field(bytes,srgb=false){
    const t=new T.DataTexture(new Uint8Array(bytes.buffer),n,n,T.RGBAFormat);
    t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.setScalar(1/period);
    t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;
    t.generateMipmaps=true;t.anisotropy=8;t.needsUpdate=true;
    if(srgb)t.colorSpace=T.SRGBColorSpace;
    return t;
  }
  const packed=field(orm);
  const m=new T.MeshStandardMaterial({name:'Canopy pressed steel floor',map:field(albedo,true),normalMap:field(normal),
    aoMap:packed,roughnessMap:packed,metalnessMap:packed,metalness:1,roughness:1,vertexColors:true,side:T.DoubleSide});
  // Paint follows the threshold and the open aisle, retaining the plate relief.
  m.customProgramCacheKey=()=>'canopy-hangar-floor';
  m.onBeforeCompile=s=>{
    s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
      vec2 metres=vMapUv*2.56;
      vec2 aisle=metres-vec2(84.5,16.);
      float along=abs(aisle.x);
      float line=min(abs(along-3.83),abs(aisle.y));
      float width=clamp(fwidth(line),.001,.1);
      float border=1.-smoothstep(.055-width,.055+width,line);
      float ramp=step(8.56,aisle.y)*step(along,3.95)*step(.46,fract(aisle.x*1.52+aisle.y*1.7));
      float paint=max(ramp,border*step(-.05,aisle.y)*step(along,3.89));
      float wear=texture2D(map,vMapUv*.61+vec2(.04)).g;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.85,.49,.095),paint*smoothstep(.09,.20,wear)*.94);
      float edge=min(10.-abs(metres.x-85.),metres.y-12.);
      if(along>4.)edge=min(edge,25.-metres.y);
      float grime=1.-smoothstep(.12,.48+wear*2.,edge);
      diffuseColor.rgb*=(.84+.27*smoothstep(.11,.21,wear))*(1.-grime*.53);
    `);
  };
  return m;
}

// A single atlas holds the numbered enamel plate, hazard bar, instrument faces
// and the back-wall telemetry chart. Its four cells use local [0,1] coordinates.
function canopySignalPlates(T) {
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=1024;
  const c=canvas.getContext('2d'),cream='#f5ebcd',amber='#f3a544',deep='#133a3c';
  let seed=407;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  function rect(color,x,y,w,h){c.fillStyle=color;c.fillRect(x,y,w,h);}
  function label(text,x,y,size,color=cream){
    c.fillStyle=color;c.font='900 '+size+'px sans-serif';c.fillText(text,x,y);
  }
  function trace(points,color,width){
    c.strokeStyle=color;c.lineWidth=width;c.beginPath();
    for(const [x,y] of points)c.lineTo(x,y);
    c.stroke();
  }
  rect(deep,0,0,1024,1024);
  c.strokeStyle=cream;c.lineWidth=6;c.strokeRect(14,14,484,484);
  rect(amber,34,32,444,102);
  // Symmetric radio waves framing the antenna.
  for(const r of [27,43,59])for(const a of [0,Math.PI]){
    c.strokeStyle=deep;c.lineWidth=9;c.beginPath();c.arc(132,73,r,a-.64,a+.64);c.stroke();
  }
  trace([[113,122],[132,72],[151,122]],deep,9);
  c.beginPath();c.arc(132,73,11,0,Math.PI*2);c.fillStyle=deep;c.fill();
  label('RADIO',223,104,72,deep);
  c.save();c.translate(38,456);c.scale(1,1.02);label('07',0,0,388);c.restore();
  rect(deep,150,147,12,325);rect(deep,326,284,144,11);
  rect('#2b2b25',512,0,512,512);
  c.save();c.beginPath();c.rect(512,0,512,512);c.clip();
  for(let i=0;i<8;i++){
    const y=i*96;
    trace([[499,y+32],[1040,y-59]],amber,48);
  }
  c.restore();
  // Scuffed paint with chips at the exposed edges.
  for(let i=0;i<17000;i++){
    const x=random()*1024,y=random()*512;
    rect(i%4?'rgba(46,36,29,.23)':'rgba(255,238,199,.17)',x,y,.8+random()*2,.8+random()*2);
  }
  rect('#253333',0,512,512,512);
  rect('#101d20',22,534,468,302);
  for(let i=0;i<15;i++)rect('#264a44',30+i*32,540,2,290);
  for(let i=0;i<7;i++)rect('#264a44',29,540+i*47,453,2);
  for(let k=0;k<3;k++){
    const points=[];
    for(let j=0;j<450;j++){
      const peak=1/(1+((j-110-k*118)/17)**2);
      points.push([31+j,794-k*32-peak*(98+random()*87)-random()*22]);
    }
    trace(points,['#f19537','#8fc7ab','#c6deb2'][k],3);
  }
  label('VHF',29,592,40);label('128.700',272,597,55,amber);
  for(let i=0;i<26;i++)rect('#111d1e',36+i*10,865,6,113);
  for(let i=0;i<3;i++){
    c.beginPath();c.arc(341+i*54,907,19,0,Math.PI*2);c.fillStyle=i===2?amber:'#c2e48e';c.fill();
  }
  rect('#172f32',512,512,512,512);
  for(let i=0;i<17;i++){
    rect('#37595a',524+i*30,525,1,482);rect('#37595a',524,525+i*30,482,1);
  }
  for(let i=0;i<17;i++){
    const p=[];
    for(let j=0;j<=160;j++){
      const a=j*Math.PI/80,r=(196-i*11)*(1+.08*Math.sin(5*a+i*.1)+.10*Math.cos(3*a)+.05*Math.sin(11*a-i*.2));
      p.push([762+1.02*r*Math.cos(a),774+.96*r*Math.sin(a)]);
    }
    trace(p,i%4?'#69978b':'#b1b7a2',i%4?1.7:3);
  }
  const relay=[[625,833],[748,738],[898,691],[866,849],[625,833],[898,691]];
  trace(relay,amber,4);
  for(const [x,y] of relay)rect(cream,x-7,y-7,14,14);
  rect(deep,528,528,193,41);label('SECTEUR 07',535,558,28);
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  return new T.MeshStandardMaterial({name:'Canopy relay enamel',map,roughness:.54,vertexColors:true,side:T.DoubleSide});
}

function buildCanopySignal(G,layout,kit,draw) {
  const T=G.THREE,{face,beam,box}=draw;
  const paint=(name,color,roughness,metalness)=>new T.MeshStandardMaterial({
    name:'Canopy relay '+name,color,roughness,metalness,vertexColors:true,side:T.DoubleSide});
  const enamel=paint('oxidised turquoise',0x276064,.60,.29),trim=paint('warm alloy',0xc9c5a8,.52,.36);
  const glass=paint('smoked panes',0x335355,.26,.51),orange=paint('cadmium',0xd98a38,.61,.12);
  const light=paint('diffuser',0xf8e9c0,.52,0),led=paint('equipment LED',0xaeeacf,.4,.08);
  light.emissive.setHex(0xffd095);light.emissiveIntensity=1.6;
  led.emissive.setHex(0x62e3bb);led.emissiveIntensity=1.45;
  const plate=canopySignalPlates(T),iron=kit.iron;
  // Reuse the native sheet pitch, raised flutes and lap texture on the shutters.
  const sheet=kit.metalWall.clone();
  sheet.name='Canopy relay teal sheet';sheet.color.set(0x69bab8);sheet.metalness=.25;
  sheet.customProgramCacheKey=()=>'canopy-relay-teal';
  sheet.onBeforeCompile=s=>{
    s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
      float rust=texture2D(map,vMapUv*vec2(.43,.82)).r;
      float mud=1.-smoothstep(.35,1.54+rust*1.7,vMapUv.y/.34);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.052,.038,.021),mud*(.94-rust));
    `);
  };
  glass.customProgramCacheKey=()=>'canopy-relay-glass';
  glass.onBeforeCompile=s=>{
    s.vertexShader='varying vec3 relayP;\n'+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nrelayP=position;');
    s.fragmentShader='varying vec3 relayP;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      float ht=relayP.y>5.7?6.66:(relayP.z<12.5?4.84:4.53);
      float v=relayP.y-ht;
      float sheen=smoothstep(-.25,.5,v+.055*sin((relayP.x+relayP.z)*8.));
      diffuseColor.rgb*=mix(vec3(.66,.73,.76),vec3(2.68,2.21,2.14),sheen);
    `);
  };
  const cub=(m,x,y,z,w,h,d,shade=1)=>box(m,x-w/2,y-h/2,z-d/2,x+w/2,y+h/2,z+d/2,{shade});
  function decal(cell,x,y,z,w,h) {
    const a=cell%2*.5+.003,b=cell>=2?.003:.503;
    face(plate,[[x-w/2,y-h/2,z],[x+w/2,y-h/2,z],[x+w/2,y+h/2,z],[x-w/2,y+h/2,z]],
      [0,0,1],1,[[a,b],[a+.494,b],[a+.494,b+.494],[a,b+.494]]);
  }
  // Both sides of a sealed clerestory have a sill, rebate and separate panes.
  function clerestory(x,z,along,sign,width,panes,y=4.53) {
    const unit=(m,u,v,out,w,h,d,tone=1)=>along
      ?cub(m,x+u,y+v,z+sign*out,w,h,d,tone)
      :cub(m,x+sign*out,y+v,z+u,d,h,w,tone);
    unit(iron,0,0,.024,width+.075,1.18,.058);
    for(let i=0;i<panes;i++){
      const u=width*((i+.5)/panes-.5);
      unit(glass,u,0,.058,width/panes-.05,1.035,.02,.75+.38*Math.sin(1.7*i+x));
      unit(trim,u,.43,.072,width/panes-.07,.022,.015,.79);
    }
    for(let i=0;i<=panes;i++)unit(enamel,width*(i/panes-.5),0,.073,.049,1.11,.061);
    for(const v of [-.565,.565])unit(trim,0,v,.075,width+.105,.066,.145);
    unit(enamel,0,-.092,.077,width,.037,.041);
  }
  // Recessed leaves slide outboard. The sill stops on either side of the
  // actual 80.5–88.5 metre aperture, including its striped rub guards.
  const left=layout.walls.find(w=>w.id==='hangar-bay-left').x1;
  const right=layout.walls.find(w=>w.id==='hangar-bay-right').x0;
  for(const side of [-1,1]){
    const jamb=(side<0?left:right)+side*.13,cx=jamb+side*2.10;
    cub(sheet,cx,3.34,25.161,4.02,4.35,.081);
    for(const v of [1.19,2.22,5.39])cub(enamel,cx,v,25.216,4.08,.10,.09);
    for(const u of [-1.98,-.98,.98,1.98])cub(enamel,cx+u,3.29,25.215,.068,4.25,.08);
    cub(orange,cx,2.34,25.209,4.02,.084,.015);
    for(const x of [cx-1.58,cx+1.58]){
      cub(iron,x,5.44,25.327,.29,.31,.086);
      cub(trim,x,5.47,25.39,.15,.069,.062);
      for(const y of [1.21,2.22,5.38])cub(trim,x,y,25.27,.038,.038,.034);
    }
    cub(iron,jamb,3.30,25.255,.234,4.56,.19);
    decal(1,jamb,2.26,25.355,.196,2.29);
    cub(trim,jamb+side*.26,2.61,25.287,.037,.41,.036);
    for(const y of [2.41,2.81])cub(iron,jamb+side*.26,y,25.243,.087,.065,.115);
    if(side<0){
      cub(iron,cx,3.82,25.249,2.06,2.06,.085);
      decal(0,cx,3.82,25.302,1.97,1.97);
      for(const s of [-1,1])for(const t of [-1,1])cub(trim,cx+s*.95,3.82+t*.95,25.312,.04,.04,.035);
    }else{
      clerestory(cx,25.25,true,1,3.29,5,4.49);
      cub(iron,cx,3.05,25.26,2.92,.79,.09);
      for(let j=0;j<7;j++)cub(trim,cx,2.75+j*.10,25.342,2.82,.053,.106,.71);
    }
  }
  // Follow the existing barrel roof, taking each seam back to its purlin.
  const roof=(i,z)=>[75+20*i/24,5.8+2.65*Math.sqrt(Math.max(0,1-(i/12-1)**2)),z];
  for(let i=0;i<24;i++){
    const a=roof(i,25.29),b=roof(i+1,25.29);
    beam(enamel,a,b,.105,.114);
    beam(trim,[a[0],a[1]+.026,25.405],[b[0],b[1]+.026,25.405],.028,.025);
    if(i%2===0)beam(enamel,roof(i,11.8),a,.04,.036);
  }
  for(const [x,w] of [[79.48,4.01],[90.52,4.01]])clerestory(x,25.238,true,1,w,7,6.66);
  // A triangular relay mast sits across two roof seams. Its aerials remain
  // visible over the eaves from the tunnel, where the dishes are hidden.
  const mastX=91.6,mastZ=24.2;
  function leg(i,k){
    const a=i*Math.PI*2/3,r=.59-k*.069;
    return [mastX+r*Math.cos(a),8.13+k*.74,mastZ+r*Math.sin(a)];
  }
  cub(iron,mastX,8.06,mastZ,1.67,.15,1.51);
  for(const side of [-1,1]){
    const x=mastX+side*.74;
    cub(enamel,x,7.78,mastZ,.11,.64,1.39);
  }
  for(let i=0;i<3;i++)for(let k=0;k<5;k++){
    const a=leg(i,k),b=leg(i+1,k),c=leg(i+1,k+1);
    beam(k%2?trim:orange,a,leg(i,k+1),.045,.045,6);
    beam(iron,a,b,.029);
    beam(trim,a,c,.022);
    if(k===4)beam(iron,leg(i,k+1),c,.031);
  }
  for(const side of [-1,1]){
    const [x,y]=side===1?leg(0,4):leg(1,3);
    beam(iron,[x,y,mastZ],[mastX+side*1.1,y,mastZ],.04);
    beam(trim,[mastX+side*1.04,y-.76,mastZ],[mastX+side*1.04,y+1.18,mastZ],.043,.029,6);
    for(const v of [-.44,.50])beam(iron,[mastX+side*1.04,y+v,mastZ],[mastX+side*1.39,y+v,mastZ],.022);
    beam(kit.rope,leg(side<0?1:0,3),roof(side<0?14:23,25.24),.014);
  }
  cub(iron,mastX,11.87,mastZ,.61,.13,.61);
  draw.lathe(orange,mastX,11.93,mastZ,[[0,.15],[.15,.15],[.17,.10]],8);
  draw.lathe(light,mastX,12.10,mastZ,[[0,.09],[.11,.09],[.14,.05]],8);
  for(const v of [5.93,6.73])cub(enamel,85,v,25.304,2.62,.084,.176);
  for(const x of [83.73,86.27])cub(enamel,x,6.33,25.308,.085,.83,.178);
  cub(enamel,85,5.748,25.341,20.09,.155,.216);
  cub(orange,85,5.805,25.458,20.04,.052,.028);
  for(const s of [-1,1]){
    const x=85+s*10;
    cub(enamel,x,3.43,25.12,.165,4.83,.151);
    cub(sheet,x-s*.146,1.816,18.5,.034,.97,12.73);
    cub(orange,x-s*.178,2.36,18.5,.036,.071,12.73);
    for(let j=0;j<5;j++)for(const side of [-1,1]){
      const z=11.78+(j+.5)*2.69;
      clerestory(x+side*.126,z,false,side,2.13,3);
    }
    // Suspended fluorescent battens run below the existing transverse chords.
    for(const j of [1,3,4]){
      const z=11.78+j*2.69;
      cub(iron,85+s*5.65,5.47,z,2.65,.21,.29);
      cub(light,85+s*5.65,5.353,z,2.47,.055,.205);
    }
    const u=85+s*7.25;
    for(let j=0;j<5;j++){
      const p=t=>[u,5.58-.47*Math.sin(t*Math.PI),11.78+(j+t)*2.69];
      for(let k=0;k<6;k++)beam(kit.rope,p(k/6),p((k+1)/6),.026,.027);
    }
  }
  // The telemetry chart sits between the receiving racks and a bank of
  // sealed distribution cabinets. Every cable run reaches the overhead tray.
  cub(sheet,85,1.826,12.143,19.47,.99,.039);
  cub(orange,85,2.36,12.172,19.47,.075,.038);
  for(let j=0;j<4;j++)clerestory(77.81+j*4.78,12.128,true,1,4.04,6,4.84);
  cub(iron,85,2.85,12.2,3.83,2.07,.135);
  decal(3,84.26,2.85,12.277,2.19,1.90);
  decal(2,86.13,2.85,12.277,1.34,1.90);
  cub(trim,85,3.911,12.236,3.89,.074,.23);
  cub(light,85,3.86,12.33,2.75,.036,.064);
  for(let j=0;j<4;j++){
    const x=78.4+j*.91;
    cub(iron,x,1.052,12.52,.79,.10,.49);
    for(const k of [-1,1])cub(enamel,x+k*.364,1.98,12.766,.047,1.86,.056);
    for(let i=0;i<8;i++){
      const y=1.214+i*.201;
      if(i%3===1)decal(2,x-.08,y,12.794,.448,.132);
      else{
        cub(iron,x-.12,y,12.794,.32,.082,.009);
        cub((j+i)%3?led:orange,x+.147,y,12.795,.069,.035,.015);
      }
    }
    for(const s of [-1,1]){
      beam(s<0?iron:orange,[x+s*.091,2.9,12.51],[x+s*.091,3.54,12.23],.022);
      beam(s<0?iron:orange,[x+s*.091,3.54,12.23],[x+s*.091,4.10,12.23],.022);
    }
  }
  for(let j=0;j<3;j++){
    const x=89.16+j*1.07;
    cub(enamel,x,2.655,12.19,.977,2.34,.109);
    cub(trim,x,2.655,12.254,.896,2.24,.036,.75);
    cub(iron,x+.314,2.51,12.293,.056,.27,.061);
    for(let i=0;i<6;i++)cub(iron,x,3.18+i*.071,12.275,.615,.034,.031);
    cub(orange,x-.16,2.92,12.275,.31,.109,.018);
    beam(iron,[x,3.8,12.22],[x,4.10,12.22],.037);
  }
  cub(iron,84.9,4.10,12.201,18.98,.115,.133);
  for(let i=0;i<19;i++)cub(trim,75.91+i,4.10,12.23,.036,.15,.096);
  cub(enamel,85,5.72,12.069,19.86,.20,.19);
}

export { buildCanopySignal, createCanopyHangarFloor };
