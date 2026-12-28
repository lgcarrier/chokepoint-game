// The three clay colours share a running bond. The millwork and planks
// share a grain field, with separate board cuts on walkable floors.
function field(seed) {
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const table=Float32Array.from({length:65536},rand);
  function noise(x,y,period=256){
    const i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j;
    const u=a*a*(3-2*a),v=b*b*(3-2*b);
    const mask=period-1,l=i&mask,r=(i+1)&mask,t=(j&mask)*256,s=((j+1)&mask)*256;
    return (table[l+t]*(1-u)+table[r+t]*u)*(1-v)+(table[l+s]*(1-u)+table[r+s]*u)*v;
  }
  return {rand,noise};
}
const sat=x=>Math.max(0,Math.min(1,x));
function finish(T,name,w,h,width,height,recipe){
  const pigment=new Uint8ClampedArray(w*h*4),relief=new Uint8Array(w*h*4);
  const orm=new Uint8ClampedArray(w*h*4),depth=new Float32Array(w*h);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=y*w+x,k=i*4;
    depth[i]=recipe(x,y,k,pigment,orm);
    pigment[k+3]=orm[k+3]=255;
  }
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=y*w+x,k=i*4;
    const u=(depth[y*w+((x-1)&(w-1))]-depth[y*w+((x+1)&(w-1))])*w/(2*width);
    const v=(depth[((y-1)&(h-1))*w+x]-depth[((y+1)&(h-1))*w+x])*h/(2*height);
    const f=127/Math.hypot(u,v,1);
    relief[k]=128+f*u;relief[k+1]=128+f*v;relief[k+2]=128+f;relief[k+3]=255;
  }
  function texture(data,channel){
    const t=new T.DataTexture(new Uint8Array(data.buffer),w,h);
    if(data===pigment)t.colorSpace=T.SRGBColorSpace;
    t.name=name+'-'+channel;
    t.anisotropy=8;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(1/width,1/height);
    t.generateMipmaps=true;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.needsUpdate=true;
    return t;
  }
  const packed=texture(orm,'orm');
  return new T.MeshStandardMaterial({name,map:texture(pigment,'albedo'),normalMap:texture(relief,'normal'),
    roughnessMap:packed,aoMap:packed,vertexColors:true});
}

export function brick(T){
  const {noise,rand}=field(4153);
  const tiles=Array.from({length:280},()=>({tone:rand(),iron:rand(),chip:rand(),phase:rand()*12}));
  return finish(T,'ruelle-brick',1024,1024,2.4,2.4,(x,y,k,p,o)=>{
    const cloud=noise(x/64,y/64,16),grain=noise(x/8,y/8,128),grit=rand();
    const sand=noise(x/4,y/4),fleck=noise(x/16,y/16,64);
    const v=28*(y+.5+(grain-.5)*1.8)/1024,row=Math.floor(v);
    const u=10*(x+.5+(sand-.5)*1.6)/1024+(row&1)*.5;
    const dx=(u-Math.floor(u)-.5)*102.4,dy=(v-row-.5)*1024/28;
    const {tone,iron,chip,phase}=tiles[((row+28)%28)*10+(Math.floor(u)+10)%10];
    const d=3.62-Math.hypot(Math.max(0,Math.abs(dx)-45.8),Math.max(0,Math.abs(dy)-13));
    const broken=Math.max(0,grain*.68+sand*.32+chip*.17-.78);
    const shoulder=sat((d+grit*.96-56*broken*broken)/3.15);
    const dragged=Math.sin(phase+.42*dx+1.35*Math.sin(.33*dy)+grain*3);
    const pits=sat((sand+.44*grit-1.11)*5);
    const clay=183+54*tone+22*(cloud-.5)+26*(fleck-.5)+17*(grain-.5)+22*(grit-.5)+6*dragged-36*pits;
    const lime=147+22*grit+23*(grain-.5);
    const value=lime+(clay-lime)*shoulder;
    p[k]=value+shoulder*(iron-.5)*10;
    p[k+1]=value+(1-shoulder)*20-(iron-.41)*22*shoulder;
    p[k+2]=value+(1-shoulder)*25-(iron-.49)*34*shoulder;
    o[k]=157+98*shoulder-30*pits;
    o[k+1]=236-shoulder*(19+27*tone)+17*(grit-.5)+14*(fleck-.5);
    return .0055*shoulder+.0009*grit+.0011*grain+.00033*dragged+.001*fleck-.0015*pits;
  });
}

export function timber(T,boards) {
  const {noise,rand}=field(8033);
  const stock=Array.from({length:8},()=>({start:rand(),knot:rand(),hue:rand(),phase:rand()*6.28}));
  const m=finish(T,boards?'ruelle-maple-floor':'ruelle-cedar',512,1024,1.28,3.2,(x,y,k,p,o)=>{
    const strip=x>>6,t=stock[strip],u=x%64+.5;
    const v=((y+.5)/1024+t.start)%1;
    const grain=noise(x/2,y/32),rind=noise(x/4,y/128,8),grit=rand();
    const dx=u-14-36*t.knot,dy=(v-.5)*530;
    const radius=Math.hypot(dx,dy),knot=Math.max(0,1-radius/(17+14*t.hue))*(t.hue<.38?.12:.76);
    const arc=dx*knot*knot*2.3+1.7*Math.sin(v*12.566+t.phase);
    const fibres=Math.sin((u+arc)*2.46+2.7*rind+1.2*grain);
    const rings=Math.sin((u+arc)*.433+1.9*rind+1.43*fibres+2.1*grain);
    const grainValue=26*(grain-.5)+13*(grit-.5)+12*rings+7*fibres+16*(rind-.5);
    const heart=knot*(.76+.24*Math.sin(radius*1.4));
    const edge=boards?sat((Math.min(u,64-u,v*832,(1-v)*832)-.42)/1.7):1;
    const value=178+(t.hue-.5)*(boards?33:15)+grainValue-61*heart;
    p[k]=value*(.61+.39*edge)+11;
    p[k+1]=(value-9)*(.58+.42*edge);
    p[k+2]=(value-31)*(.57+.43*edge);
    o[k]=165+90*edge;o[k+1]=(boards?139:185)-grainValue*.58+21*t.hue+33*(1-edge);
    return .0016*edge+.00024*grain+.0001*grit+.00009*rings+.00008*fibres-.0009*heart;
  });
  m.side=T.DoubleSide;
  return m;
}

// Multi-scale staining. A single linear mask supplies both the broad patches
// of worn paving and the much narrower vertical streaks on the triplexes.
export function weatherField(T){
  const {noise,rand}=field(2032),n=256,data=new Uint8Array(n*n*4);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const sample=(freq)=>noise(x*freq/n,y*freq/n,freq);
    const k=(y*n+x)*4;
    data[k]=255*(sample(4)*.45+sample(8)*.27+sample(16)*.16+sample(64)*.12);
    data[k+1]=255*(noise(x/2,y/32,8)*.35+noise(x/8,y/32,8)*.65);
    data[k+2]=255*(sample(32)*.5+sample(128)*.35+rand()*.15);
    data[k+3]=255*sample(8);
  }
  const t=new T.DataTexture(data,n,n);
  t.name='ruelle-weather';t.wrapS=t.wrapT=T.RepeatWrapping;
  t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;
  return t;
}
