// Leafless sugar maples. The thorny silhouettes at the forest line use the
// same branch forks as the last few metres of the playable trees.
const tau=Math.PI*2;
const {sin,cos}=Math;

// Narrow stands of balsam fir below the maple canopy on the far slopes.
// Each half of this sheet holds a different crown and its winter needles.
export function firs(T,draw,height,random){
  const sheet=document.createElement('canvas');sheet.width=sheet.height=768;
  const c=sheet.getContext('2d');
  for(const x of [192,576]){
    c.fillStyle='#514436';
    c.beginPath();c.moveTo(x-6,768);c.lineTo(x,7);c.lineTo(x+6,768);c.fill();
    for(let j=0;j<66;j++){
      const y=675-j*10+random()*14;
      const dir=j%2?1:-1,l=dir*(7+y*(.12+random()*.116));
      const droop=7+random()*31;
      c.lineWidth=3;c.strokeStyle='#47433a';
      c.beginPath();c.moveTo(x,y);
      c.quadraticCurveTo(x+l*.62,y+droop*1.3,x+l,y+droop*.68);c.stroke();
      for(let k=0;k<56;k++){
        const t=k/56,X=x+t*l,Y=y+droop*t*(2.6-1.92*t);
        const r=(1.19-t*.75)*(12+random()*19),a=random()-.5;
        c.fillStyle=['#283a32','#3b5244','#2e493f','#52654f','#6a7658'][k%5];
        c.beginPath();c.ellipse(X,Y,4+6*random(),r,-dir*(.83+a),0,tau);c.fill();
        if(k%7===0&&random()>.55){
          c.fillStyle='#bdc9cc9e';
          c.beginPath();c.ellipse(X,Y-r*.56,r*.59,r*.15,-dir*.09,0,tau);c.fill();
        }
      }
    }
  }
  const map=new T.CanvasTexture(sheet);map.colorSpace=T.SRGBColorSpace;
  const fir=new T.MeshLambertMaterial({name:'sugar-balsam',map,alphaTest:.41,vertexColors:true,side:T.DoubleSide});
  for(let j=0;j<22;j++){
    const a=tau*(j+random()*.8)/22,d=(64+random()*23)/Math.max(Math.abs(sin(a)),Math.abs(cos(a)));
    for(let k=0;k<7;k++){
      const x=50+d*cos(a)+14*random()-7,z=50+d*sin(a)+14*random()-7,y=height(x,z)-.18;
      const h=5+random()*13,w=h*(.16+.103*random()),u=k%2*.5,shade=.51+random()*.45;
      for(const az of [Math.PI/2-a,Math.PI-a]){
        const X=w*cos(az),Z=w*sin(az);
        draw.face(fir,[[x-X,y,z-Z],[x+X,y,z+Z],[x+X,y+h,z+Z],[x-X,y+h,z-Z]],
          [sin(az),0,-cos(az)],shade,[[u,0],[u+.5,0],[u+.5,1],[u,1]]);
      }
    }
  }
  return fir;
}

function branchAtlas(T,random,clock){
  const sheet=document.createElement('canvas');
  sheet.width=sheet.height=1536;
  const c=sheet.getContext('2d');
  function grow(x,y,angle,l,w,depth){
    const X=x+l*sin(angle),Y=y-l*cos(angle);
    const bow=(random()-.5)*.32*l;
    c.strokeStyle=depth>3?'#695d52':'#827b74';
    c.lineWidth=depth===5&&w===16?9:w;c.lineCap='round';
    c.beginPath();c.moveTo(x,y);c.quadraticCurveTo((x+X)*.5+bow,(y+Y)*.5,X,Y);c.stroke();
    if(depth<=0)return;
    grow(X,Y,angle*.9+(random()-.5)*.82,l*(.66+random()*.22),w*.76,depth-1);
    for(const sign of [-1,1]){
      if(depth<4&&random()<.24)continue;
      const t=.18+.68*random(),a=angle+sign*(.41+random()*.59);
      grow(x+t*(X-x)+bow*2*t*(1-t),y+t*(Y-y),a*.9,l*(.52+.22*random()),w*.61,depth-1);
    }
  }
  for(let i=0;i<4;i++){
    c.save();c.translate(i%2*768,Math.floor(i/2)*768);
    c.beginPath();c.rect(2,2,764,764);c.clip();
    if(i===0)grow(384,764,0,195,16,5);
    else if(i===3){
      // Bleached grasses in clusters beside the fences.
      for(let j=0;j<26;j++){
        const x=260+random()*248,X=x+513*(random()-.5),Y=48+random()*620;
        c.beginPath();c.moveTo(x,768);
        c.quadraticCurveTo(x,Y-43,X,Y);
        c.quadraticCurveTo(x+11,Y-29,x+8,768);
        c.fillStyle=['#ae8350','#d0aa72','#7d6241','#937248'][j%4];c.fill();
        if(j%5===0){
          c.fillStyle='#ab8357';c.beginPath();
          c.ellipse(X,Y,9,47,(X-x)/128,0,tau);c.fill();
        }
      }
    }else{
      const n=i===1?5:7;
      grow(384,766,0,205,23,5);
      for(let j=0;j<n;j++){
        const t=j/n;
        grow(384,547-261*t,(j%2?1:-1)*(.61+random()*.46),
          (1-t*.34)*(123+random()*39),10-t*7,4);
      }
    }
    c.restore();
  }
  // Extend pigment into the transparent part of the atlas. Thin filaments
  // otherwise collapse into a black mass when the mip chain is sampled.
  const pixels=c.getImageData(0,0,1536,1536);
  for(let i=0;i<pixels.data.length;i+=4)if(!pixels.data[i+3]){
    pixels.data[i]=131;pixels.data[i+1]=121;pixels.data[i+2]=106;
  }
  const map=new T.DataTexture(new Uint8Array(pixels.data.buffer),1536,1536);
  map.flipY=true;map.generateMipmaps=true;map.magFilter=T.LinearFilter;
  map.minFilter=T.LinearMipmapLinearFilter;map.needsUpdate=true;
  map.name='sugar-maple-shoots';map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  const branches=new T.MeshLambertMaterial({name:'sugar-shoots',map,alphaTest:.29,side:T.DoubleSide,vertexColors:true});
  // The crossed branch sprays represent a volume. Give both faces the
  // same sky fill so they don't go black at the turn of the trail.
  const weather=globalThis.CZSugarClimate?.weather;
  const sway=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches?0:
    weather==='snowstorm'?.054:weather==='rainstorm'?.039:.016;
  branches.customProgramCacheKey=()=>'sugar-shoots-gust';
  branches.onBeforeCompile=shader=>{
    shader.uniforms.uBranchTime={get value(){return clock?.t??0;}};
    shader.uniforms.uBranchWind={value:sway};
    // All four atlas cells start at the stem. Leave this edge anchored
    // and move only the outermost shoots against the static limb.
    shader.vertexShader='uniform float uBranchTime,uBranchWind;\n'+shader.vertexShader
      .replace('#include <begin_vertex>',`
        #include <begin_vertex>
        float gust=sin(position.z*.57+position.x*.89-uBranchTime*2.4)
          +.46*sin(position.y*.67-position.x*.38-uBranchTime*4.81);
        transformed.xz+=vec2(1.,-.34)*gust*uBranchWind*fract(2.*uv.y);
      `);
    shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',
      'normal=normalize(.31*normal+.69*viewMatrix[1].xyz);');
  };
  return branches;
}

// Draw long, torn scales over the grain of the existing village oak.
function barkFinish(T,wood,random){
  const tile=document.createElement('canvas');
  tile.width=768;tile.height=1536;
  const c=tile.getContext('2d');
  c.scale(1.5,1.5);
  c.drawImage(wood.map.image,0,0,512,1024);
  for(let j=0;j<5200;j++){
    const x=random()*512,y=random()*1024;
    const w=1+random()**3*12,h=19+random()*114;
    c.fillStyle=j%3?'rgba(23,21,21,.22)':'rgba(225,213,195,.23)';
    c.beginPath();c.moveTo(x,y);
    c.lineTo(x+w*.7,y-h*.53);c.lineTo(x-w*.16,y-h*.59);
    c.lineTo(x+w*.57,y-h);c.lineTo(x-w*.69,y-h*.63);
    c.lineTo(x-w*.46,y-h*.29);c.fill();
  }
  // Stippled lichen against a second, finer scale of vertical fissures.
  for(let i=0;i<4100;i++){
    const x=random()*512,y=random()*1024;
    c.fillStyle=i%2?'#140d0738':'#f2e7c92f';
    c.fillRect(x,y,.68,random()*57);
    if(i%27)continue;
    for(let j=0;j<68;j++){
      const t=random()*tau,r=random()**.67*9;
      c.fillStyle=j%2?'#c8c69b51':'#6374546b';
      c.fillRect(x+r*cos(t),y+r*1.4*sin(t),random()*3.5,random()*4.4);
    }
  }
  // Interlocking furrows across the older plates. The lichen appears
  // on the exposed ridge instead of following the pores in the oak.
  for(let i=0;i<1200;i++){
    const x=(i*34.51)%512,y=(i*11.73)%1024;
    const w=2.8+3*sin(i*36.4),h=18+59*sin(i*13.1)**2;
    for(const offset of [0,1.3]){
      c.strokeStyle=offset?'#c6b09350':'#17100eb0';c.lineWidth=offset?.67:1.14;
      c.beginPath();c.moveTo(x+offset,y);
      c.lineTo(x+w+offset,y+h*.26);c.lineTo(x+w*.56+offset,y+h*.47);
      c.lineTo(x+w*1.12+offset,y+h*.71);c.lineTo(x+w*.69+offset,y+h);c.stroke();
    }
    if(i%14)continue;
    for(let j=0;j<13;j++){
      const a=j*2.4,d=Math.sqrt(j)*2.2;
      c.fillStyle=j%2?'#72806294':'#c1bf969a';
      c.beginPath();c.ellipse(x+cos(a)*d,y+sin(a)*d*1.6,1.8,2.5,a,0,tau);c.fill();
    }
  }
  // The stroke ends can show as a horizontal seam at eye level. Overlap
  // the last strips of the painting with its start, then crop to one repeat.
  const pixels=c.getImageData(0,0,768,1536),data=pixels.data;
  function fold(i,j,t){
    for(let k=0;k<3;k++)data[i+k]+=t*(data[j+k]-data[i+k]);
  }
  for(let y=0;y<1536;y++)for(let x=0;x<48;x++){
    const i=(y*768+x)*4;
    fold(i,i+720*4,1-x/47);
  }
  for(let y=0;y<96;y++)for(let x=0;x<720;x++){
    const i=(y*768+x)*4;
    fold(i,i+1440*768*4,1-y/95);
  }
  tile.width=720;tile.height=1440;c.putImageData(pixels,0,0);
  const map=new T.CanvasTexture(tile);map.name='sugar-scales';
  map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=8;map.colorSpace=T.SRGBColorSpace;
  return new T.MeshStandardMaterial({name:'sugar-bark',color:0xb8b8b8,map,bumpMap:map,
    bumpScale:.041,vertexColors:true,roughness:.94});
}

export function forestKit(T,kit,draw,random,clock){
  const range=(a,b)=>a+(b-a)*random();
  const bark=barkFinish(T,kit.wood,random),shoots=branchAtlas(T,random,clock);
  function spray([x,y,z],h,w,az,lean,tile,shade=1){
    const u=(tile%2)*.5+.001,v=tile<2?.501:.001;
    const point=(a,b)=>[x+w*a*cos(az)-b*lean*sin(az),y+b*h-(tile===0?.019:0),z+w*a*sin(az)+b*lean*cos(az)];
    draw.face(shoots,[point(-.5,0),point(.5,0),point(.5,1),point(-.5,1)],
      [0,1,0],shade,[[u,v],[u+.498,v],[u+.498,v+.498],[u,v+.498]]);
  }

  function limb(p,q,R,r,n,shade=1){
    const axis=new T.Vector3(...q).sub(new T.Vector3(...p)).normalize();
    const u=new T.Vector3(1,0,0).cross(axis).normalize(),v=new T.Vector3().crossVectors(axis,u);
    const edge=(c,s,t)=>[0,1,2].map(j=>c[j]+s*(cos(t)*u.getComponent(j)+sin(t)*v.getComponent(j)));
    const lo=[],hi=[];
    for(let j=0;j<n;j++){
      lo.push(edge(p,R,tau*j/n));hi.push(edge(q,r,tau*j/n));
    }
    for(let j=0;j<n;j++){
      const k=(j+1)%n,a=j/n,b=(j+1)/n;
      draw.face(bark,[lo[j],lo[k],hi[k],hi[j]],edge([0,0,0],1,tau*(j+.5)/n),
        shade*range(.86,1.11),[[a,p[1]*.4],[b,p[1]*.4],[b,q[1]*.4],[a,q[1]*.4]]);
    }
  }

  function maple({x,y=0,z,r},near=true){
    const h=range(10,18.5),lean=range(-2.11,2.11),n=near?14:6;
    const bend=sin(11.47*x+z);
    const trunk=t=>[x+lean*Math.max(0,t-.31),y+h*t,z+2.3*bend*Math.max(0,t-.31)-.51*Math.max(0,t-.63)];
    if(near){
      limb(trunk(-.013),trunk(.047),r*1.56,r,n,.76);
      for(let j=0;j<6;j++){
        const a=tau*j/6+random()*.24,d=r*range(2,3);
        limb([x+.6*r*sin(a),y+.21,z+.6*r*cos(a)],[x+d*sin(a),y-.03,z+d*cos(a)],r*.43,.033,4,.68);
      }
    }
    limb(trunk(near?.047:-.025),trunk(.31),r,r*.81,n);
    limb(trunk(.298),trunk(.63),r*.81,r*.47,n-2);
    limb(trunk(.619),trunk(.88),r*.47,r*.13,6);
    const count=near?10:6;
    for(let j=0;j<count;j++){
      const a=2.4*j+lean+range(-.49,.49),dx=sin(a),dz=cos(a),t=j/count;
      const base=trunk(.245+.54*t+.018*sin(24*j+x)),span=h*range(.14,.261)*(1-.45*t);
      const fork=[base[0]+span*.67*dx,base[1]+span*range(.44,1.16),base[2]+span*.67*dz];
      const radius=r*(1-.63*t)*range(.29,.58);
      if(near){
        const knee=base.map((d,i)=>d+.5*(fork[i]-d)+span*.09*sin(x*i+z+j));
        limb(base,knee,radius,.78*radius,5);
        limb(knee,fork,.78*radius,.55*radius,5);
        spray(knee,span*.73,span*1.12,-a-.64,span*.35,0,.45);
      }else limb(base,fork,radius,.55*radius,4);
      spray(fork,span*1.22,span*1.85,-a+.24,.51*span,0,.66);
      for(const side of near?[-1,1]:[1]){
        const turn=a+side*range(.24,.8);
        const tip=[fork[0]+span*.54*sin(turn),fork[1]+span*range(.48,.85),fork[2]+span*.54*cos(turn)];
        limb(fork,tip,Math.max(.04,.55*radius),Math.max(.024,radius*.19),near?4:3);
        spray(tip,span*1.29,span*1.91,-turn,.76*span,0,range(.43,.61));
        spray(tip,span*1.53,span*1.89,-turn+1.4,.31*span,0,range(.46,.72));
      }
    }
    for(let j=0;j<3;j++)spray(trunk(.85),h*.25,h*.28,j*2,1,0,.78);
  }

  // Thin saplings and far trees occupy the steep, non-playable slopes.
  function sapling(x,y,z,h,az){
    const w=h*range(.43,.72),t=range(.58,.97);
    spray([x,y,z],h,w,az,.04*h,random()<.5?1:2,t);
    spray([x,y,z],h*.91,w,az+1.57,-.03*h,1,t*.9);
  }
  function grass(x,y,z){
    const h=range(.11,.38),a=random()*tau;
    for(let i=0;i<2;i++)spray([x,y-.034,z],h,h*2.7,a+i*2,.073,3,range(.95,1.32));
  }
  function brush(x,y,z,h){
    const az=random()*tau;
    // Last year's raspberry canes with their tips poking through the crust.
    for(let j=-2;j<=2;j++){
      const a=az+j*1.87,s=range(.48,1)*h;
      spray([x+.11*sin(a),y-.045,z+.11*cos(a)],s,s*1.65,a,s*range(.34,1.17),0,range(.37,.67));
    }
    grass(x,y,z);
  }
  return {maple,sapling,grass,brush,shoots};
}
