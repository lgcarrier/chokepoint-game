import { createSwitchbackNeedles, growSwitchbackFir } from '../../shared/switchback-landscape.js';

// Three colours of maple spray and one flowering window box share a single
// alpha-tested chart. Branches, leaf lobes and veins are drawn at load time.
function frontenacFoliage(T,autumn){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=1024;
  const c=canvas.getContext('2d'),tau=2*Math.PI;
  const colours=autumn?
    [['#782517','#c93d18','#df6027','#f07820'],['#9a4019','#cb641d','#ec9121','#ffb634'],
      ['#86531d','#d4971b','#f2ba34','#ffce55'],['#67431e','#927226','#b2942c','#d9b438']]:
    [['#1a472a','#326332','#53853b','#7da835'],['#265327','#40762b','#72a731','#aabd3b'],
      ['#124437','#256433','#478134','#76ac43'],['#1d4b25','#32642d','#61a12e','#8fb43b']];
  const leaf=new Path2D('M0 6 L-15 13 L-12 5 L-28 1 L-23 -4 L-28 -15 L-13 -12 L-13 -19 L-7 -13 L-9 -30 L-5 -27 L0 -39 L6 -26 L10 -29 L7 -14 L14 -20 L14 -11 L29 -15 L24 -4 L28 0 L12 6 L15 12 Z');
  const veins=new Path2D('M0 11 V-31 M-21 -9 L0 1 L20 -9');
  let seed=95674;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  colours.forEach((palette,j)=>{
    const pot=j===3;
    c.save();c.translate(512*(j%2),512*(j>>1));
    c.beginPath();c.rect(4,4,504,504);c.clip();
    for(let i=0;i<14;i++){
      const angle=i*tau/14,span=122+random()*72;
      c.beginPath();c.moveTo(256,350);
      c.quadraticCurveTo(256,260,256+span*Math.cos(angle),250+span*Math.sin(angle));
      c.strokeStyle='#554027';c.lineWidth=5;c.stroke();
    }
    for(let i=0;i<310;i++){
      const angle=tau*random(),r=199*Math.sqrt(random());
      const x=256+r*Math.cos(angle),y=246+r*Math.sin(angle);
      const size=.72+random()*.63;
      c.save();c.translate(x,y);c.rotate(angle+1.58+random()*1.8-.9);c.scale(size,size*.92);
      c.fillStyle=palette[Math.min(3,Math.floor(random()*2.6+(i/310)*.75+(246-y)/455+.46))];
      c.fill(leaf);c.lineWidth=1.5;c.strokeStyle='#ebd87159';c.stroke(veins);c.restore();
    }
    if(pot)for(let i=0;i<56;i++){
      const a=random()*tau,r=183*Math.sqrt(random());
      c.save();c.translate(256+r*Math.cos(a),240+r*Math.sin(a));
      c.fillStyle=autumn?(i%2?'#f27317':'#ffcd47'):(i%3?'#fc3864':'#fff5cc');
      for(let j=0;j<6;j++){
        c.rotate(tau/6);c.beginPath();c.ellipse(0,15,10,16,0,0,tau);c.fill();
      }
      c.fillStyle='#ffc246';c.beginPath();c.arc(0,0,8,0,tau);c.fill();c.restore();
    }
    c.restore();
  });
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  const material=new T.MeshStandardMaterial({name:'frimas-feuillage',map,emissiveMap:map,
    emissive:0xffeac5,emissiveIntensity:.15,roughness:.92,side:T.DoubleSide,alphaTest:.31,vertexColors:true});
  function uv(j){
    const u=j%2*.5,v=.5-(j>>1)*.5;
    return [[u,v],[u+.5,v],[u+.5,v+.5],[u,v+.5]];
  }
  return {material,charts:[0,1,2,3].map(uv)};
}

// Outside the playable retaining walls, the upper town drops through the
// Cap Cristal outcrops to the river. All coordinates are in player metres.
function frontenacLandscape(G,layout,kit){
  const {T,k,draw,copper,lamp,note}=kit;
  const {polygon,box,beam}=draw,{sin,cos,PI}=Math,up=[0,1,0],tau=2*PI;
  const {snow,brick,iron,marble,limestone,brass,cliff}=k;
  const {daylight,season='winter',weather}=window.CZFrontenacClimate;
  const night=1-daylight,winter=season==='winter'&&weather!=='rainstorm',autumn=season==='autumn';
  // Preserve the snowfield and the winter random stream. In warmer months
  // the same banks have low turf over a gravel bed and moss on rock ledges.
  const ground=winter?snow:k.gravel.clone();
  const foliage=winter?null:frontenacFoliage(T,autumn);
  if(!winter){
    ground.name='frimas-turf-'+season;
    ground.color.setHex(autumn?0xc09a51:0x87af52);
  }
  let seed=1608;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const range=(a,b)=>a+rand()*(b-a),clamp=t=>Math.min(1,Math.max(0,t));
  // Keep the fill under *both* floors of the terrace and under every stair.
  // The two-metre setback allows for interpolation across a whole grid cell.
  const grid=(lo,a,b,hi)=>{
    const v=[];
    for(let i=a;i>=lo;i-=8)v.unshift(i);
    for(let i=a+2;i<b;i+=2)v.push(i);
    for(let i=b;i<=hi;i+=8)v.push(i);
    return v;
  };
  const xs=grid(-196,-6,104,296),zs=grid(-148,-4,112,136);
  function hill(x,z){
    const upper=clamp((83-z)/35);
    const drift=.61*cos(x*.41)*sin(z*.33)+.94*sin(x*.14+z*.11)+.3*sin(1.6*z-.33*x);
    let y=-7.09+upper*(12.04+drift)+(1-upper)*drift*.11;
    for(const f of layout.floors){
      const a=Math.max(f.x0,Math.min(x,f.x1)),b=Math.max(f.z0,Math.min(z,f.z1));
      const gap=Math.max(Math.abs(a-x),Math.abs(b-z));
      if(gap>20)continue;
      y=Math.min(y,layout.grade(f,a,b)-.31+1.54*Math.max(0,gap-2));
    }
    return y;
  }
  const terrain=zs.map(z=>xs.map(x=>[x,hill(x,z),z]));
  for(let j=1;j<zs.length;j++)for(let i=1;i<xs.length;i++){
    const a=terrain[j-1],b=terrain[j];
    for(const points of [[a[i-1],b[i-1],b[i]],[a[i-1],b[i],a[i]]]){
      const rise=Math.max(...points.map(p=>p[1]))-Math.min(...points.map(p=>p[1]));
      const steep=rise>.82*Math.max(xs[i]-xs[i-1],zs[j]-zs[j-1]);
      polygon(steep?cliff:ground,points,up,steep?.72:.89);
    }
  }
  // Trees root on the same diagonal used by the triangulated surface.
  function soil(x,z){
    const i=xs.findIndex(a=>a>=x),j=zs.findIndex(a=>a>=z);
    const u=(x-xs[i-1])/(xs[i]-xs[i-1]),v=(z-zs[j-1])/(zs[j]-zs[j-1]);
    return terrain[j-1][i-1][1]*(1-Math.max(u,v))+terrain[j][i][1]*Math.min(u,v)+
      (v>u?terrain[j][i-1]:terrain[j-1][i])[1]*Math.abs(u-v);
  }
  // Broken granite blocks interlock at the cliff. Snow collects on ledges,
  // leaving the vertical beds exposed below their caps.
  // A complete retaining face and its footing bridge the gap between
  // irregular talus and the underside of the boardwalk. Leave the vault
  // and the trench stair free of both the lining and the buttresses.
  for(const [l,r] of [[24.09,39.87],[61.11,75.96]]){
    box(k.darkStone,[l,-9,55.45],[r,5.316,56.01]);
    box(limestone,[l,4.34,55.97],[r,4.81,56.19]);
    for(let i=0;i<4;i++){
      const x=l+.67+(r-l-1.34)*i/3;
      box(limestone,[x-.48,-8,55.97],[x+.48,4.37,56.38],.75);
      box(limestone,[x-.61,4.01,55.96],[x+.61,4.38,56.51]);
    }
  }
  // Use the quarry's mineral maps with uncut grey stone on the ledges.
  const shale=k.gravel.clone();shale.name='frontenac-schiste';
  shale.color.setRGB(.49,.61,.78);
  // Run folded beds and frost across triangle boundaries. The existing
  // packed-earth relief supplies small fractures, with a warped second
  // sample of its colour field defining the schist's longer fault lines.
  shale.customProgramCacheKey=()=>'frontenac-schist-v1-'+season;
  shale.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 ftRock;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nftRock=(modelMatrix*vec4(transformed,1.)).xyz;');
    shader.fragmentShader='varying vec3 ftRock;\n'+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
      vec2 bedding=vec2(ftRock.x*.72+ftRock.z*.64,ftRock.y+.22*ftRock.z-.13*ftRock.x);
      float fault=texture2D(map,bedding*.074).g;
      float warp=bedding.y+.58*fault+.22*sin(bedding.x*1.32)+.09*sin(bedding.x*3.9);
      float bed=abs(fract(warp*1.63)-.5);
      float fracture=(1.-smoothstep(.01,.094,bed))*(1.-smoothstep(.01,.16,fwidth(warp)));
      float cap=normalize(cross(dFdx(ftRock),dFdy(ftRock))).y;
      float rime=smoothstep(.58,.94,cap+.65*fault+.16*fracture);
      diffuseColor.rgb=mix(diffuseColor.rgb*(.76+.83*fault-.42*fracture),${winter?'vec3(.59,.72,.87)':autumn?'vec3(.22,.15,.04)':'vec3(.065,.135,.026)'},rime);`);
  };
  const outcrops=[];
  function outcrop(x,z,r,d,y){
    // Fit against the surveyed floor edges, retaining an irregular apron.
    for(const f of layout.floors){
      const dx=Math.max(f.x0-x,x-f.x1)-.29,dz=Math.max(f.z0-z,z-f.z1)-.29;
      if(dx>=r||dz>=d)continue;
      if(dx/r>dz/d)r=dx;else d=dz;
    }
    if(r<.8||d<.8)return;
    const rotation=rand(),lean=range(-.61,.61),skew=range(-.51,.51),slant=range(-.53,.53);
    const shape=Array.from({length:9},(_,j)=>{
      const a=j*tau/9+rotation;
      return [cos(a)*range(.78,1),sin(a)*range(.78,1)];
    });
    let lower;
    const lip=y-range(.69,2.44),top=range(.34,.71);
    for(const [height,size,cap] of [[-11,1],[lip-.28,.91],[lip,.76,1],[y-.19,top+.09],[y,top,1]]){
      const ring=shape.map(([u,v])=>{
        const drift=(1-size)*slant;
        return [x+(u*size+drift)*r,height+u*lean*r+v*skew*d+rand()*.18,z+(v*size-drift)*d];
      });
      if(lower)for(let i=0;i<9;i++){
        const j=(i+1)%9,n=[shape[i][0],.05,shape[i][1]];
        const coat=cap&&rand()>.25;
        const mat=coat?ground:shale,tone=coat?range(.76,1):range(.5,1.04);
        polygon(mat,[lower[i],lower[j],ring[j]],n,tone);
        polygon(mat,[lower[i],ring[j],ring[i]],n,tone*.89);
      }
      lower=ring;
    }
    polygon(ground,lower,up,.95);outcrops.push({x,z,r,d});note('cliff-block');
  }
  for(const [x0,z0,x1,z1,y0,y1] of [
    [-6,43,13,47,4.9,5.8],[13,51,13,70,5.1,1.7],[-10,58,12,68,3.6,1.6],
    [15,74,21,85,.93,-1.6],[27,59,36,59,4.3,4.6],[27,63,36,65,2.6,2.1],
    [64,57.7,75,57.7,4.1,4.6],[65,69,76,69,3,1],[63,74,75,77,1,-2.6],
    [91,42,91,86,5.9,-2.6],[95,57,102,62,4.7,2.1],[4,76,12,81,.4,-1.9],
    [37,85,37,88,-1.6,-2.6],[55,86,71,85,-1.9,-4.5]]){
    const n=Math.ceil(Math.hypot(x1-x0,z1-z0)/2.1);
    for(let i=0;i<=n;i++){
      const t=i/n,x=x0+t*(x1-x0),z=z0+t*(z1-z0),y=y0+t*(y1-y0);
      outcrop(x+range(-1,1),z+range(-1,1),range(2.23,4.8),range(2.14,4.11),y+range(-1.6,.37));
      outcrop(x+range(-2,2),z+range(1.6,4.6),range(1.28,3.3),range(1.62,3.35),y-range(1.5,3));
    }
  }

  // One mipmapped atlas holds the fascia signs, seven different shop windows,
  // upstairs curtains and the two-sided projecting signs. Keep the artist's
  // random stream separate from house placements, distant trees and ice.
  const atlasHeight=3072;
  function shopAtlas(){
    const sheet=document.createElement('canvas');sheet.width=2048;sheet.height=atlasHeight;
    const c=sheet.getContext('2d');
    let state=620;
    const dice=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
    const names=['CAFÉ DES MITAINES','LA PAGE GIVRÉE','SUCRE EN TUQUE','LA BELLE BORDÉE',
      'L’ATELIER DU GIVRE','FOURNIL DES PINS','LES TASSES TASSÉES','LE P’TIT GRELOT'];
    const colors=['#681e33','#113838','#8d3835','#143049'];
    const gold='#e6b269',cream='#ffe3ac',ink='#241621';
    const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
    function oval(x,y,r,h,color){
      c.beginPath();c.ellipse(x,y,r,h,0,0,tau);c.fillStyle=color;c.fill();
    }
    function edging(x,y,w,h,width,color){
      c.lineWidth=width;c.strokeStyle=color;c.strokeRect(x,y,w,h);
    }
    function art(path,color,line=0){
      const p=new Path2D(path);
      if(line){c.strokeStyle=color;c.lineWidth=line;c.stroke(p);}
      else{c.fillStyle=color;c.fill(p);}
    }
    function gradient(w,tones){
      const g=c.createLinearGradient(0,0,w,0);
      tones.forEach((color,i)=>g.addColorStop(i/(tones.length-1),color));return g;
    }
    // Hand-painted symbols read from the side even with the shop name hidden.
    const emblems=[
      'M-59 -22 H46 Q46 23 22 38 H-28 Q-59 22 -59 -22 M47 -19 C91 -35 75 18 40 10 M-59 47 H59 M-27 -35 Q-45 -50 -24 -64 M3 -35 Q-12 -50 6 -64',
      'M0 -33 Q-31 -52 -64 -37 V42 Q-33 30 0 48 Q33 30 64 42 V-37 Q29 -52 0 -33 V48 M-50 -19 L-15 -12 M50 -19 L15 -12 M-50 -1 L-15 6 M50 -1 L15 6',
      'M-31 -13 L-65 -31 L-61 32 L-31 14 M31 -13 L65 -31 L61 32 L31 14 M-33 0 A33 33 0 1 0 33 0 A33 33 0 1 0 -33 0 M-22 23 L10 -28 M0 31 L26 -16',
      'M-67 21 H66 L40 47 H-36 Z M-42 7 L-6 -60 V7 Z M8 -54 Q46 -25 51 7 H8 Z',
      'M-56 -45 H58 V43 H-56 Z M-56 30 L-14 -19 L22 29 L38 12 L58 32 M16 -20 A9 9 0 1 0 34 -20 A9 9 0 1 0 16 -20',
      'M-55 38 C-102 -22 103 -94 57 7 Q14 50 -55 38 M-41 -1 L-24 17 M-10 -19 L7 0 M21 -32 L38 -14',
      'M-44 9 Q-40 -35 -5 -35 Q30 -35 39 11 Q43 53 -26 40 Q-46 31 -44 9 M-42 15 Q-49 -14 -66 -20 H-53 L-31 -8 M35 -9 C73 -49 74 17 40 20 M-26 -37 H18 M-5 -49 V-39',
      'M-51 36 Q-37 11 -37 -17 A37 37 0 0 1 37 -17 Q37 11 51 36 Z M-11 48 Q0 64 11 48'
    ];
    names.forEach((name,i)=>{
      c.save();c.translate((i%2)*1024,Math.floor(i/2)*192);
      rect(0,0,1024,192,colors[i%4]);
      for(const d of [9,18])edging(d,d,1024-2*d,192-2*d,d===9?6:2,gold);
      c.font='bold 78px Georgia,serif';c.textAlign='center';c.textBaseline='middle';
      c.fillStyle=ink;c.fillText(name,514,104,814);
      c.fillStyle=cream;c.fillText(name,512,99,814);
      for(const x of [53,971]){
        oval(x,96,15,15,gold);oval(x,96,8,8,ink);
        for(const d of [-1,1])oval(x,96+d*31,5,14,gold);
      }
      c.restore();
      c.save();c.translate(128+256*i,2944);
      rect(-128,-128,256,256,colors[i%4]);
      for(const r of [121,110,91]){oval(0,0,r,r,gold);oval(0,0,r-(r===110?3:6),r-(r===110?3:6),r===91?'#14282b':colors[i%4]);}
      for(let j=0;j<24;j++){c.rotate(tau/24);oval(0,100,3,3,cream);}
      c.lineJoin=c.lineCap='round';art(emblems[i],cream,8);
      c.restore();
    });
    function painting(x,y,w,h){
      c.save();c.translate(x,y);c.scale(w/200,h/130);
      rect(0,0,200,130,'#3e405d');edging(0,0,200,130,13,ink);edging(0,0,200,130,6,gold);
      oval(30+dice()*128,33,16,16,cream);
      const peak=25+dice()*87;
      art('M4 83 L'+peak+' 27 L152 92 L170 55 L196 75 V126 H4 Z','#b5d8d3');
      art('M4 92 L56 110 L94 67 L145 92 L196 75 V126 H4 Z','#1a454b');
      for(let j=0;j<11;j++){
        const x=12+dice()*171;
        art('M'+x+' 125 l7 -'+(21+dice()*49)+' L'+(x+13)+' 125 Z','#13262c');
      }
      c.restore();
    }
    for(let i=0;i<7;i++){
      c.save();c.translate((i%2)*1024,768+Math.floor(i/2)*512);
      c.beginPath();c.rect(0,0,1024,512);c.clip();
      const wash=c.createLinearGradient(0,0,0,512);
      for(const [t,tone] of [[0,ink],[.19,'#b5784a'],[.54,'#804232'],[1,'#351f2b']])wash.addColorStop(t,tone);
      rect(0,0,1024,512,wash);
      for(let x=0;x<1024;x+=62){rect(x,0,4,512,'#240f1640');rect(x+4,0,2,512,'#fcd68931');}
      const shelves=i===4||i===3?[278,476]:[220,348,476];
      for(const y of shelves){
        rect(0,y,1024,28,'#26141c8c');rect(0,y,1024,14,'#562c24');
        rect(0,y,1024,4,gold);rect(0,y+10,1024,2,'#ad6840');
        let j=0;
        for(let x=20;x<980;j++){
          c.save();c.translate(x,y);
          const pigment=['#973834','#293c51','#b77634','#6d343b','#1e544b','#6a4644'][Math.floor(dice()*6)];
          const shade=gradient(70,[ink,pigment,pigment,'#302329']);
          const h=66+37*dice();
          if(i===1){
            // Bound folios with gilded ribs, labels and spine tooling.
            const w=17+dice()*29;
            rect(0,-h,w,h,gradient(w,[ink,pigment,pigment,'#2e171d']));
            for(const a of [6,11,h-8,h-15])rect(1,-h+a,w-2,2,gold);
            rect(w*.1,-h+19,w*.8,12,ink);rect(w*.2,-h+23,w*.6,3,cream);
            oval(w*.5,-28,3,4,gold);x+=w+2;
          }else if(i===2){
            // Transparent bell jars, lids, foil sweets and reflected streaks.
            oval(45,-7,38,7,ink);rect(7,-h,76,h-7,'#fbd49f38');
            for(let a=0;a<35;a++)oval(15+60*dice(),-12-(h-26)*dice(),7,7,[pigment,cream,'#d04c3b','#75a093'][a%4]);
            rect(14,-h+7,6,h-19,'#fff1cd97');oval(45,-h,40,8,gold);oval(45,-h-8,9,8,cream);x+=98;
          }else if(i===3){
            c.scale(.84+dice()*.36,.68+dice()*.32);
            art('M3 -49 L193 -49 L158 -12 H38 Z',pigment);
            rect(24,-48,152,5,gold);rect(92,-172,6,123,ink);rect(92,-12,6,12,gold);
            art('M23 -60 L84 -163 V-60 Z M106 -146 Q152 -115 165 -60 H106 Z',cream);
            art('M95 -172 h45 l-45 18 Z','#d44229');x+=241;
          }else if(i===4){
            painting(14,-149,193,141);x+=245;
          }else if(i===5){
            c.rotate(-.32);
            oval(68,-15,68,23,'#b7692f');
            for(let a=31;a<120;a+=23){c.beginPath();c.ellipse(a,-21,6,17,-.6,0,tau);c.fillStyle=cream;c.fill();}
            x+=145;
          }else if(i===6||j%2){
            rect(0,-h,70,h,shade);rect(0,-h,70,6,gold);rect(0,-9,70,4,gold);
            oval(34,-h*.49,19,22,cream);oval(34,-h*.49,13,17,pigment);x+=82;
          }else{
            art('M70 -57 C114 -71 116 -21 67 -24',cream,8);
            art('M0 -62 H76 Q75 -7 38 -7 Q5 -7 0 -62 Z',gradient(76,['#c99059','#fff7d3','#be8756']));
            oval(38,-62,38,7,ink);oval(42,-6,46,6,gold);x+=117;
          }
          c.restore();
        }
      }
      for(const x of [206,782]){
        const glow=c.createRadialGradient(x,87,2,x,87,254);
        glow.addColorStop(0,'#fff6be');glow.addColorStop(.26,'#ffc35897');glow.addColorStop(1,'#ff9a4200');
        rect(x-255,0,510,350,glow);rect(x-4,0,8,57,ink);
        oval(x,81,15,16,cream);art('M'+x+' 46 l-56 36 h112 Z',ink);
      }
      // Glancing sky and frosted edges. The shelf rails are 3D in the five
      // reachable shopfronts and register to the same heights.
      art('M0 0 H367 L0 392 Z M748 0 H889 L438 512 H298 Z','#d4f1ff24');
      for(let p=0;p<3700;p++){
        const x=dice()*1024,fall=dice()**3*(24+180*(x/512-1)**8);
        const h=2+dice()*4;
        if(winter)rect(x,511-fall,2,h,'#daf1ff5e');
      }
      c.restore();
    }
    for(let i=0;i<2;i++){
      c.save();c.translate(1024+i*512,2304);
      rect(0,0,512,512,gradient(512,i?['#683636','#ffbc77','#ffebb7','#e2965a','#553234']:['#162128','#334552','#253648','#1f2b38']));
      for(let x=0;x<512;x+=13)rect(x,0,6,512,'#1418251b');
      for(const s of [-1,1]){
        c.save();c.translate(s<0?512:0,0);c.scale(s,1);
        for(let j=7;j>=1;j--){
          c.save();c.scale(j/7,1);
          art('M0 0 H172 Q165 203 58 336 L126 512 H0 Z',j%2?'#622e31':'#421f28');
          c.restore();
        }
        rect(0,326,65,12,gold);c.restore();
      }
      art('M0 0 H349 L0 271 Z','#a2cceb33');
      for(const y of [171,342])rect(0,y-6,512,12,'#142633');
      rect(250,0,12,512,'#142633');edging(0,0,512,512,26,'#111824');
      c.restore();
    }
    const map=new T.CanvasTexture(sheet);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
    return new T.MeshStandardMaterial({name:'frontenac-boutiques',map,emissiveMap:map,emissive:0xffe3b8,
      emissiveIntensity:.45+night*.78,metalness:.06,roughness:.38,side:T.DoubleSide});
  }
  const signs=shopAtlas();
  seed=1398746868; // Preserve the existing skyline and fir stream.
  function chart(x,y,w,h){
    const l=(x+2)/2048,r=(x+w-2)/2048,b=1-(y+h-2)/atlasHeight,t=1-(y+2)/atlasHeight;
    return [[l,b],[r,b],[r,t],[l,t]];
  }
  // Copper-rope festoons stay at the outer edge of the cornice. Using
  // the opal material keeps these small points of light in the lamp batch.
  function festoon(q,l,r,h,sag,d,n){
    const point=t=>q(l+(r-l)*t,h-4*sag*t*(1-t),d);
    for(let i=0;i<8;i++)beam(iron,point(i/8),point((i+1)/8),.021);
    for(let i=1;i<n;i++){
      const [x,y,z]=point(i/n);
      box(k.lantern,[x-.042,y-.083,z-.042],[x+.042,y+.01,z+.042]);
    }
  }
  function hangingSign(q,a,y,index){
    // A double-faced enamel medallion with an iron scroll and brass studs.
    const p=(d,h,t=0)=>q(a+t,y+h,d);
    beam(iron,p(.03,3.12),p(.03,4.21),.127);
    beam(iron,p(.03,4.03),p(1.27,4.03),.065);
    const curl=j=>p(.12+.53*(1-cos(j*PI/12)),4.03-.48*(1-j/12)**2);
    for(let j=0;j<12;j++)beam(iron,curl(j),curl(j+1),.036);
    for(const d of [.53,1.03])beam(brass,p(d,4.03),p(d,3.68),.035);
    const theta=j=>tau*j/24;
    const point=(j,r,t)=>p(.78+r*cos(theta(j)),3.355+r*sin(theta(j)),t);
    const uv=j=>[(index+.5+.488*cos(theta(j)))/8,(128+125*sin(theta(j)))/atlasHeight];
    for(let j=0;j<24;j++){
      polygon(brass,[point(j,.358,-.046),point(j+1,.358,-.046),point(j+1,.358,.046),point(j,.358,.046)],up);
      for(const t of [-.046,.046]){
        polygon(signs,[p(.78,3.355,t),point(j,.358,t),point(j+1,.358,t)],up,1,
          [[(index+.5)/8,128/atlasHeight],uv(j),uv(j+1)]);
      }
    }
    note('enseigne');
  }
  function boutique(b,y,width,index,street){
    const {face,block,q,out}=b;
    const paint=[k.wine,k.stoneGreen,k.wine,k.enamel][index%4];
    const w=width*.5-.38;
    function atlas(l,r,a,h,d,display=false,mirror=false){
      const row=Math.floor(index/2),height=display?512:192;
      const uv=chart(index%2*1024,(display?768:0)+row*height,1024,height);
      face(signs,l,r,y+a,y+h,d,1,mirror?[uv[1],uv[0],uv[3],uv[2]]:uv);
    }
    if(index===7){
      block(iron,-3.4,3.4,y+5.26,y+6.37,0,.15);
      atlas(-3.34,3.34,5.29,6.34,.16);
      if(winter)block(snow,-3.46,3.46,y+6.37,y+6.45,.04,.19);
      festoon(q,-4.49,4.49,y+7.22,.57,.26,28);
      for(const s of [-1,1]){
        const a=4.49*s;
        block(copper,a-.24,a+.24,y+2.53,y+6.86,.08,.105);
        face(k.banner,a-.221,a+.221,y+2.57,y+6.8,.122,1,[[0,0],[1,0],[1,2],[0,2]]);
        for(const h of [2.57,6.8,7.12])block(brass,a-.329,a+.329,y+h,y+h+.081,.042,.275);
        for(let j=0;j<13;j++){
          const v=y+.38+j*.51,w=j%2?.504:.43;
          block(limestone,a-w,a+w,v,v+.49,0,.073,j%2?.82:.92);
        }
        for(const v of [y+.38,y+6.95]){
          block(k.darkStone,a-.58,a+.58,v,v+.21,-.018,.113);
          block(marble,a-.62,a+.62,v+.2,v+.29,.01,.13);
        }
        block(brass,a-.426,a+.426,y+1.6,y+2.2,.067,.102);
        face(k.seal,a-.396,a+.396,y+1.65,y+2.15,.115,1,[[0,0],[1,0],[1,1],[0,1]]);
      }
      return;
    }
    block(paint,-w,w,y+.37,y+3.79,0,.074);
    for(const s of [-1,1]){
      const l=s<0?-w+.15:.62,r=s<0?-.62:w-.15;
      atlas(l,r,.79,2.69,.081,true,s<0);
      if(street){
        for(const h of index===4||index===3?[278,476]:[220,348,476]){
          const v=y+2.69-h*1.9/512;
          block(k.wood,l,r,v-.048,v,.078,.105);
          face(brass,l,r,v-.012,v,.108);
        }
        // Gold leaf outlines border panelled dadoes below the windows.
        for(const h of [.423,.593])face(brass,l+.037,r-.037,y+h,y+h+.013,.081);
        for(const a of [l+.037,(l+r)*.5,r-.05])face(brass,a,a+.013,y+.423,y+.603,.082);
      }
      for(const a of [l,(l+r)*.5,r])block(iron,a-.039,a+.039,y+.74,y+2.72,.07,.128);
      for(const v of [.73,2.21,2.72])block(paint,l-.09,r+.09,y+v,y+v+.078,.08,.144);
      block(brass,l,r,y+.62,y+.65,.074,.085);
      block(k.darkStone,l,r,y+.7,y+.79,.08,.178);
      if(winter)block(snow,l,r,y+.79,y+.837,.14,.173);
      for(const x of [s*.568,s*(w-.055)])block(paint,x-.085,x+.085,y+.36,y+3.06,.07,.166);
    }
    face(k.cedar,-.48,.48,y+.36,y+2.74,.081);
    face(k.darkGlass,-.404,.404,y+.86,y+2.33,.093);
    for(const a of [-.19,.19])block(k.wood,a-.019,a+.019,y+.86,y+2.35,.09,.118);
    for(const v of [1.35,1.84,2.31])block(k.wood,-.41,.41,y+v,y+v+.04,.09,.12);
    block(brass,.338,.384,y+1.03,y+1.41,.084,.154);
    for(const a of [2.87,3.69])block(brass,-w-.054,w+.054,y+a,y+a+.057,.081,.149);
    const sw=Math.min(w-.05,2.39);
    atlas(-sw,sw,2.94,3.68,.112);
    block(iron,-w-.09,w+.09,y+3.77,y+3.91,.01,.211);
    if(winter)block(snow,-w-.09,w+.09,y+3.91,y+3.97,.013,.217);
    if(street){
      hangingSign(q,-w-.02,y,index);
      festoon(q,-w,w,y+4.42,.35,.187,Math.round(w*6));
      for(const a of [-w,w])block(iron,a-.052,a+.052,y+4.34,y+4.47,-.005,.208);
    }
    // Canvas awnings project above standing clearance, with a snow ridge
    // over the fixings. Register the true sloping surface for shelter.
    for(const s of [-1,1]){
      const l=s<0?-w+.068:.711,r=s<0?-.711:w-.068;
      const awning=[q(l,y+2.87,.12),q(r,y+2.87,.12),q(r,y+2.53,1.02),q(l,y+2.53,1.02)];
      layout.rainFaces.push(awning);
      // The underside is often seen almost edge-on from the cobbles.
      // Sew in end gussets and wrap the leading edge around the roller.
      for(const a of [l,r]){
        const gusset=[q(a,y+2.863,.12),q(a,y+2.375,.12),q(a,y+2.409,1.012),q(a,y+2.53,1.012)];
        polygon(paint,gusset,[out[2],0,-out[0]],.78);
        beam(brass,gusset[1],gusset[2],.031);
      }
      beam(iron,q(l,y+2.501,.997),q(r,y+2.501,.997),.052);
      let edge=.25;
      for(let i=0;i<10;i++){
        const a=l+i*(r-l)/10,b=a+(r-l)/10;
        const cloth=i%2===0?paint:marble;
        polygon(cloth,[q(a,y+2.87,.12),q(b,y+2.87,.12),q(b,y+2.53,1.02),q(a,y+2.53,1.02)],up,.84);
        const hem=[q(a,y+2.53,1.02),q(a,y+2.41,1.02)];
        for(let j=1;j<=4;j++)hem.push(q(a+j*(b-a)/4,y+2.41-.074*sin(j*PI/4),1.02));
        hem.push(q(b,y+2.53,1.02));polygon(cloth,hem,out,.88);
        face(brass,a,b,y+2.44,y+2.458,1.024);
        const v=range(.18,.65);
        if(winter)polygon(snow,[q(a,y+2.896,.12),q(b,y+2.896,.12),q(b,y+2.896-v*.378,.12+v),q(a,y+2.896-edge*.378,.12+edge)],up);
        edge=v;
      }
    }
    lamp(q(0,y+2.57,.235));note('boutique');
  }
  const renders=[brick,k.ochreStone,limestone,k.plaster,k.ochre,brick,k.cellar];
  function house(x,z,y,w,d,levels,id,orientation=0,shop=-1,street=false){
    const [u,v]=[[1,0],[0,-1],[-1,0],[0,1]][orientation],out=[-v,0,u];
    const q=(a,h,b=0)=>[x+a*u-v*b,h,z+a*v+u*b];
    function block(m,a,b,l,h,i,j,s=1){
      const A=q(a,l,i),B=q(b,h,j);
      box(m,A.map((t,k)=>Math.min(t,B[k])),A.map((t,k)=>Math.max(t,B[k])),s);
    }
    function face(m,l,r,a,h,t,s=1,uv){
      polygon(m,[q(l,a,t),q(r,a,t),q(r,h,t),q(l,h,t)],out,s,uv);
    }
    const finish=renders[id%renders.length],r=w*.5,doorway=shop===7;
    const top=y+4.22+(levels-1)*2.91+(doorway?.68:.24*sin(x)),roof=top+Math.min(3.84,d*.57),ridge=-d*.5;
    const close=shop>=0;
    const covering=id%4===0?copper:winter?snow:id%3===1?k.terracotta:k.darkStone;
    block(finish,-r,r,doorway?.189:-10,top,-d,street?-.062:0,.79+.17*rand());
    if(street&&!doorway)face(finish,-r,r,y+.412,Math.min(top,y+7.22),.005);
    if(!street)block(k.darkStone,-r,r,y-.23,y+.35,-d-.04,.051);
    if(close)boutique({face,q,block,out},y,w,shop,street);
    const count=Math.max(2,Math.round((w-.76)/2.27)),step=(w-.49)/count;
    const paint=[k.stoneGreen,k.wine,k.enamel,k.wood][id%4];
    const nearby=close||x>-18&&x<124&&z>-30&&z<87;
    function windowPane(a,h,depth,width,height,detailed){
      const l=a-width/2,b=a+width/2,H=h+height;
      face(marble,l-.107,b+.107,h-.091,H+.143,depth+.017,.93);
      face(iron,l-.051,b+.051,h-.064,H+.064,depth+.03);
      const lit=rand()<.21+night*.32;
      face(signs,l,b,h,H,depth+.048,1,chart(lit?1536:1024,2304,512,512));
      if(!detailed)return;
      block(marble,l-.13,b+.13,H+.05,H+.163,depth,depth+.109);
      for(const v of [.34,.69])face(marble,l,b,h+height*v,h+height*v+.044,depth+.069,.88);
      face(marble,a-.025,a+.025,h,H,depth+.068,.88);
      block(limestone,l-.15,b+.15,h-.15,h-.06,depth,depth+.182);
      if(winter)block(snow,l-.15,b+.15,h-.06,h-.022,depth+.08,depth+.19);
      if(!winter&&height>1.4&&h<y+6&&Math.abs(a)>.8){
        block(k.wood,l-.048,b+.048,h-.17,h+.011,.109,.386);
        block(brass,l-.063,b+.063,h-.05,h+.016,.38,.399);
        for(let j=-1;j<=1;j++){
          const u=a+.346*j;
          polygon(foliage.material,[q(u-.298,h-.06,.415),q(u+.298,h-.06,.415),
            q(u+.298,h+.44,.26),q(u-.298,h+.44,.26)],out,1,foliage.charts[3]);
        }
        note('jardinière');
      }
    }
    function shutters(a,h){
      for(const s of [-1,1]){
        const u=a+s*.81;
        face(paint,u-.16,u+.16,h-.015,h+1.753,.058,.82);
        for(let i=0;i<(close?9:3);i++){
          const stride=close?.192:.576,v=h+.031+i*stride;
          face(paint,u-.147,u+.147,v,v+stride-.044,.065,1.19);
        }
        for(const v of [h+.19,h+1.47])face(iron,u-.164,u+.164,v,v+.057,.074);
      }
    }
    function balconette(a,h){
      block(k.darkStone,a-.86,a+.86,h-.24,h-.15,-.02,.49);
      if(winter)block(snow,a-.86,a+.86,h-.15,h-.087,.182,.5);
      for(const v of [h+.06,h+.67])block(iron,a-.8,a+.8,v,v+.061,.39,.465);
      block(brass,a-.8,a+.8,h+.72,h+.744,.39,.465);
      for(const s of [-1,1]){
        const u=a+s*.77;
        block(iron,u-.036,u+.036,h+.67,h+.73,0,.45);
        beam(iron,q(u,h-.56,.04),q(u,h-.22,.44),.085);
      }
      for(let j=-5;j<=5;j++){
        const u=a+j*.151;
        block(iron,u-.015,u+.015,h-.13,h+.69,.415,.443);
        if(!(j%2))face(brass,u-.029,u+.029,h+.27,h+.419,.448);
      }
      note('balconnet');
    }
    for(let j=0;j<count;j++){
      const a=(j-(count-1)*.5)*step;
      for(let i=doorway?2:close?1:0;i<levels;i++){
        const h=y+(i===0?.95:4.63+(i-1)*2.91);
        windowPane(a,h,.002,1.03,1.72,close);
        if(close&&j===Math.floor(count/2)&&(i===1||doorway))balconette(a,h);
        else if(nearby&&step>1.99&&(id+i)%3!==2)shutters(a,h);
      }
      if(!close&&j===0)face(k.wood,a-.66,a+.66,y,y+2.91,.1);
    }
    block(iron,-r-.08,r+.08,top-.32,top-.13,-d-.16,.172);
    block(marble,-r-.1,r+.1,top-.137,top,-d-.19,.206);
    if(nearby){
      // Lead gutters, scuppers and copper downpipes return to the plinth.
      block(copper,-r,r,top-.23,top-.13,.163,.28);
      const a=r-.136;
      block(copper,a-.064,a+.064,y+.35,top-.42,.032,.172);
      beam(copper,q(a,top-.46,.102),q(a,top-.18,.228),.132);
      for(let h=y+.54;h<top-.51;h+=2.47)block(iron,a-.087,a+.087,h,h+.082,0,.195);
      for(let h=y+(doorway?6.9:3.99);h<top-.45;h+=2.91)block(limestone,-r,r,h,h+.092,-.08,.03);
    }
    for(const s of [-1,1]){
      const gable=[q(s*r,top,.21),q(s*r,roof,ridge),q(s*r,top,-d-.21)];
      polygon(finish,gable,[s*u,0,s*v],.83);
      if(close&&!street){
        // Return the glazing and the stone band around exposed end walls.
        const sideFace=(m,a,b,h,H,t,uv)=>polygon(m,[q(s*(r+t),h,a),q(s*(r+t),h,b),
          q(s*(r+t),H,b),q(s*(r+t),H,a)],[s*u,0,s*v],1,uv);
        for(const e of [-.25,-.75])for(let j=0;j<levels;j++){
          const h=y+(j===0?.98:4.63+(j-1)*2.91),c=e*d;
          sideFace(marble,c-.64,c+.64,h-.106,h+1.87,.02);
          sideFace(signs,c-.53,c+.53,h,h+1.72,.036,chart(sin(x+e*32+j*73)>.44?1536:1024,2304,512,512));
        }
        sideFace(limestone,-d,0,y+3.76,y+3.96,.028);
        sideFace(k.darkStone,ridge-.52,ridge+.52,top+.51,top+1.68,.023);
        for(let j=0;j<5;j++)sideFace(copper,ridge-.48,ridge+.48,top+.57+j*.213,top+.716+j*.213,.037);
      }
      const edge=s>0?.21:-d-.21;
      const roofPanel=[q(-r-.08,top,edge),q(r+.08,top,edge),q(r+.08,roof,ridge),q(-r-.08,roof,ridge)];
      polygon(covering,roofPanel,up,.86+rand()*.13);
      if(close&&(s>0||street)){
        for(let j=0;j<=count;j++){
          const a=w*(j/count-.5);
          beam(id%4===0?copper:winter?marble:iron,q(a,top+.022,edge),q(a,roof+.022,ridge),.061,.073);
        }
      }
      if(street)layout.rainFaces.push(roofPanel);
      if(street&&!doorway&&s<0){
        // The steps and the boardwalk look back onto the rear elevations.
        for(let j=0;j<count;j++){
          const a=(j-(count-1)*.5)*step;
          for(let i=0;i<levels;i++){
            const h=y+(i===0?.95:4.63+(i-1)*2.91);
            face(marble,a-.63,a+.63,h-.1,h+1.76,-d-.02);
            face(signs,a-.51,a+.51,h,h+1.68,-d-.035,1,chart(rand()<.28?1536:1024,2304,512,512));
            face(iron,a-.027,a+.027,h,h+1.68,-d-.05);
            face(iron,a-.51,a+.51,h+.79,h+.86,-d-.052);
          }
        }
      }
    }
    if(winter)block(snow,-r-.16,r+.16,top,top+.134,.05,.225);
    if(close||id%3===0){
      const bays=doorway?3:count;
      for(let j=0;j<bays;j++){
        const a=(j-(bays-1)*.5)*(w-.81)/bays,h=top+.18,peak=h+1.83;
        const g=[q(a-.616,h,.05),q(a+.616,h,.05),q(a+.616,h+1.21,.05),q(a,peak,.05),q(a-.616,h+1.21,.05)];
        polygon(marble,g,out);
        for(let i=1;i<=4;i++){
          const p=g[i],t=g[(i+1)%5],back=a=>[a[0]+v*2.5,a[1],a[2]-u*2.5];
          polygon(i===2||i===3?(winter?snow:copper):k.darkStone,[p,t,back(t),back(p)],i===2||i===3?up:[u,0,v]);
        }
        windowPane(a,h+.19,.062,.69,.91,close);
        if(close)for(const s of [-1,1]){
          beam(copper,q(a,peak,.081),q(a+s*.72,h+1.12,.081),.14,.162);
          if(winter)beam(snow,q(a,peak+.11,.081),q(a+s*.72,h+1.23,.081),.17,.086);
        }
      }
    }
    const a=-r+.83;
    block(brick,a-.39,a+.39,top,roof+.78,ridge-.87,ridge+.32);
    block(limestone,a-.46,a+.46,roof+.73,roof+.91,ridge-.94,ridge+.39);
    if(winter)block(snow,a-.47,a+.47,roof+.91,roof+.99,ridge-.95,ridge+.4);
    if(nearby){
      for(const t of [-.542,.011]){
        block(brick,a-.163,a+.163,roof+.98,roof+1.36,ridge+t-.154,ridge+t+.154,.67);
        block(iron,a-.191,a+.191,roof+1.32,roof+1.4,ridge+t-.192,ridge+t+.192);
      }
    }
    note('maison');
  }
  // Shop fronts stop at the arch jambs. Only the upper floor bridges the
  // passage, above its cap, leaving the stair and the ticket hall clear.
  for(const [l,r,h,id,shop] of [[34,40,3,1,0],[40,52,3,2,7],[52,59,3,0,1],
      [59,66,2,3,2],[66,72,3,1,3],[72,79,2,5,4]])
    house((l+r)/2,shop===7?96.34:96.275,-7,r-l,shop===7?4.6:7.7,h,id,0,shop,true);
  for(let i=0;i<9;i++){
    const x=14+8.6*i;
    if(i===4)continue;
    house(x,115.6+rand()*.45,-7.17,8.6,8.12,2+i%2,i,2,(i+4)%7);
  }
  for(const [x,z,o,i] of [[31,101,1,2],[31,109,1,5],[69.6,109,3,1],[91.5,100,3,3],[80,107,2,0]])
    house(x,z,-7.18,8,7.6,2+i%2,i,o,i);
  // Side spans frame the open stair, leaving its central approach clear.
  for(const x of [39.85,52.14,65.84])festoon((z,h)=>[x,h,z],96.03,116.22,-.62,1.33,0,35);
  for(let i=0;i<14;i++){
    const a=-33+11.8*i;
    for(const z of [-16,-42])house(a,z+rand(),4.2,11.78,10,2+Math.floor(rand()*3),i+(z===-16?2:0));
  }
  for(const [x,o] of [[-13,1],[-33,1],[107,3],[131,3]])for(let i=0;i<10;i++){
    const z=-5+12*i;
    if(i===6||i===7)continue;
    house(x+rand(),z,soil(x,z)-.39,11.98,9,2+Math.floor(rand()*3),i+(x>0?2:0),o);
  }
  // A second row recedes beyond the inner streets. Stagger the roof
  // pitches and break the blocks where the escarpment cuts through.
  for(let i=0;i<12;i++){
    const x=-26+14*i;
    house(x,-65+rand()*3,4.31,13.96,11,3+i%3,i+5);
    for(const [u,o] of [[-55,1],[155,3]])house(u,-29+13*i,soil(u,-29+13*i)-.5,12.91,11,3+(i%3),i+1,o);
  }
  // Beyond the quay are open water, scattered pans of ice and the far bank.
  box(k.darkStone,[-196,-12,135.8],[296,-7.12,136.29]);
  k.water.color.setHex(winter?0x496e82:autumn?0x407e87:0x267c96);
  polygon(k.water,[[-196,-9.7,135],[296,-9.7,135],[296,-9.7,355],[-196,-9.7,355]],up);
  for(let j=0;j<118;j++){
    const x=range(-72,162),z=range(137,199),r=range(.41,3.59);
    const ice=Array.from({length:8},(_,i)=>[x+r*cos(i*PI/4),-9.61+rand()*.037,z+.39*r*sin(i*PI/4)]);
    if(winter)polygon(snow,ice,up,.82);
  }
  for(let i=-17;i<29;i++){
    const p=i=>[10*i,1+5*sin(i*.36)+3*sin(i*1.86),212+12*cos(i*.45)];
    polygon(cliff,[[i*10,-10,200],p(i),p(i+1),[i*10+10,-10,200]],[0,.4,-1],.56);
  }
  // A double-ended river ferry waits in the gap between the quayside
  // houses. Set both hull ends below the ice and splay them at deck height.
  function ferry(x,z){
    const point=(u,y,v)=>[x+u,y-9.7,z+v];
    const block=(m,u,y,v,w,h,d)=>box(m,point(u-w/2,y,v-d/2),point(u+w/2,y+h,v+d/2));
    const hull=(j,y,side)=>{
      const t=j*PI/16;
      return point((17.5+.53*y)*cos(t),y,side*(5.5+.34*y)*sin(t)**.44);
    };
    polygon(k.wood,Array.from({length:32},(_,j)=>j<16?hull(j,3.41,1):hull(32-j,3.41,-1)),up);
    for(const side of [-1,1]){
      for(const [m,a,b] of [[k.wine,-1,.74],[iron,.74,3.26],[brass,3.26,3.41]]){
        const p=(j,y)=>hull(j,y,side);
        for(let j=0;j<16;j++)polygon(m,[p(j,a),p(j+1,a),p(j+1,b),p(j,b)],[0,0,side]);
      }
      for(const [w,y,v,n] of [[14.6,3.41,4.8,19],[11.2,6.08,4.18,14],[4.32,8.74,3.22,6]]){
        if(side===1){
          block(marble,0,y,0,w*2,2.45,v*2);
          block(k.enamel,0,y+2.45,0,w*2+.73,.21,v*2+.67);
          if(winter)block(snow,0,y+2.66,0,w*2+.69,.084,v*2+.63);
        }
        for(let j=0;j<n;j++){
          const u=(j+.5-n/2)*w*1.92/n;
          block((j+side)%5===0?k.darkGlass:k.lit,u,y+.82,v*side,1.07,1.27,.103);
        }
      }
      block(k.wine,side*7.36,8.74,0,2.23,4.14,2.56);
      block(iron,side*7.36,12.54,0,2.42,.57,2.74);
      block(marble,side*7.36,11.44,0,2.26,.58,2.59);
      block(iron,side*13,6.08,0,.117,7.8,.117);
      beam(iron,point(side*13,13.73,0),point(0,15.06,0),.052);
      beam(iron,point(side*13,13.73,0),point(side*15.9,3.41,0),.052);
    }
    block(iron,0,11.39,0,.17,4.22,.17);
    block(k.lantern,0,15.53,0,.31,.27,.31);
    block(iron,0,14.24,0,3.5,.16,.14);
    note('traversier');
  }
  ferry(48,154);
  for(let j=0;j<11;j++){
    const x=13+j*6.8;
    box(iron,[x-.24,-9.91,135.89],[x+.24,-6.1,136.4]);
    if(winter)box(snow,[x-.25,-6.1,135.87],[x+.25,-5.97,136.42]);
    if(j%2===1){
      box(iron,[x-.071,-6.1,136.06],[x+.071,-3.32,136.23]);
      box(k.lantern,[x-.177,-3.32,135.96],[x+.177,-2.87,136.32]);
      box(iron,[x-.24,-2.87,135.9],[x+.24,-2.76,136.38]);
    }
  }

  // Reuse the Switchback branch geometry, with Whiteout-style rime drawn
  // into the sprays. The shared batches keep all needles in one draw.
  const needles=createSwitchbackNeedles(T);
  if(winter){
    const sheet=needles.map.image,ctx=sheet.getContext('2d');
    const pixels=ctx.getImageData(0,0,sheet.width,sheet.height);
    for(let y=0;y<sheet.height;y++)for(let x=0;x<sheet.width;x++){
      const i=(y*sheet.width+x)*4;
      if(!pixels.data[i+3])continue;
      const frost=clamp(.52+.72*sin(y*.119+sin(x*.049))+.45*cos(x*.088-y*.061)+.23*sin(x*.17))*.92;
      for(let c=0;c<3;c++)pixels.data[i+c]=pixels.data[i+c]*(1-frost)*[.62,.81,1.09][c]+[208,222,235][c]*frost;
    }
    ctx.putImageData(pixels,0,0);needles.map.needsUpdate=true;
  }
  function fir(x,z,h,near=false){
    const y=soil(x,z)-.19,angle=tau*rand(),scale=h/7;
    const p=([u,v,w])=>[x+scale*(u*cos(angle)-w*sin(angle)),y+scale*v,z+scale*(w*cos(angle)+u*sin(angle))];
    const tree={
      face(m,points,n,s,uv){polygon(m,points.map(p),up,s,uv);},
      lathe(m,a,b,c,profile,segments){kit.lathe(m,x,y,z,profile.map(([v,r])=>[r*scale,v*scale]),segments);}
    };
    growSwitchbackFir(tree,k.wood,needles,Math.floor(rand()*3),!near);
    note('sapin');
  }
  for(const [x,z,h,near] of [[1,29,8,1],[-2,34,6],[1,40,9],[-6,37,8.5],[11,41,6,1],[4,52,11],
    [9,52,8,1],[8,58,6],[4,64,8],[18,79,8],[23,86,8,1],[19,89,10],[28,86,7.4],
    [33.8,70,6],[68,81,6.2],[88,86,9],[92.4,91,8],[97,73,9],[100,76,8],[96.5,68,9],
    [101,46,8],[98,44,7],[97,30,9],[98,15,6],[2,14,7],[-1,12,8],[8,7,9],[93,7,6],[100,83,7],[105,77,9],[108,82,7],[94,79,6],
    [107,72,10],[116,68,9],[112,73,7],[119,74,8],[-3,80,9],[6,88,10],[11,89,7],
    [-5,82,6],[-8,74,10],[-3,71,7],[102,25,8],[102,30,9],[101,33,6],
    [35,86,6.2],[12,96,7],[7,92,6],[16,92,6],[19,95,8]]) {
    if(outcrops.every(b=>Math.hypot((x-b.x)/b.r,(z-b.z)/b.d)>1.05))fir(x,z,h,near);
  }
  function maple(x,z,h,depth=4){
    const root=[x,soil(x,z)-.24,z];
    const colour=Math.floor(Math.abs(sin(x*38+z*17))*2.9999);
    // A pair of tilted sprays starts on each branch tip. Vary both the
    // pitch and azimuth so that no camera sees a flat ring of leaves.
    function spray([X,Y,Z],angle,length,j){
      const c=cos(angle),s=sin(angle),tilt=.23+.58*sin(X*18+Z*8+j*2);
      const point=(u,v)=>[X+length*(u*c-v*s*tilt),Y+length*v*.93,Z+length*(u*s+v*c*tilt)];
      const uv=foliage.charts[sin(X*29+Z*31)>.73?(colour+1)%3:colour];
      polygon(foliage.material,[point(-1,-.66),point(1,-.66),point(1,1.34),point(-1,1.34)],up,
        .62+.39*clamp((Y-root[1])/h),uv);
    }
    function fork(a,angle,length,slope,r,level){
      const b=[a[0]+length*cos(angle)*slope,a[1]+length,a[2]+length*sin(angle)*slope];
      beam(k.wood,a,b,r);
      if(level===0){
        if(foliage){
          const span=h*(depth===4?.112:.146)*(.94+.21*sin(b[1]*4));
          spray(b,angle,span,0);spray(b,angle+1.61,span*.95,1);
        }
        return;
      }
      fork(b,angle+.28,length*.71,slope*.61+.15,r*.69,level-1);
      for(const s of [-1,1])fork(b,angle+s*range(.6,1.83),length*range(.48,.66),slope*.91+.63,r*.49,level-1);
    }
    fork(root,rand()*tau,h*.33,.08,.315,depth);note('érable');
    if(foliage)note('érable-feuillu');
  }
  for(const tree of [[-3,20,9],[17,12,10],[11,56,9],[97,55,9],[25,93,7],[48.4,118,6.6]])maple(...tree);
  // Keep the same trunks and forks behind the walls in every season.
  // Only the sprays at the branch tips depend on foliage.
  for(const [x,z,h] of [
    [3,24,9],[3,36,10],[10,13,8],[24,13,10],[13,48,9],[12,65,7],
    [17,90,11],[32.63,99,8.4],[32.24,110,7.5],[67.86,106.6,8.3],[89,101,9.5],
    [28.6,88.9,10.3],[65.6,85.8,10.8],[95,82,12],[98,66,10],[99,37,11],[98,22,8.7],
    [33,61,10.4],[66,67.7,13.8],[73,74.8,9.8],[74.2,85.8,7.3],[92,50,11.4]
  ])maple(x,z,h,3);
}

export { frontenacLandscape };
