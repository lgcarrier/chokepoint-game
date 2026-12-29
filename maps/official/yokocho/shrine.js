// Two washi prints share a half-cylinder repeat. The crest is specific
// to 月宮: a rabbit looking back at the moon above a field of waves.
function votivePaper(T){
  const paper=document.createElement('canvas');
  paper.width=1024;paper.height=512;
  const g=paper.getContext('2d'),ink='#301521',ivory='#ffdb98';
  function ellipse(x,y,w,h,color,angle=0){
    g.fillStyle=color;g.beginPath();g.ellipse(x,y,w,h,angle,0,Math.PI*2);g.fill();
  }
  for(let i=0;i<2;i++){
    g.save();g.translate(i*512,0);
    const wash=g.createLinearGradient(0,0,0,512);
    for(const [j,tint] of (i?['#7c180c','#e6310f','#ff5515','#d7340e','#741409']:
        ['#873c18','#ffb459','#ffe79e','#ffb459','#873c18']).entries())wash.addColorStop(j/4,tint);
    g.fillStyle=wash;g.fillRect(0,0,512,512);
    if(i){
      ellipse(256,231,157,144,ivory);
      ellipse(256,231,143,131,ink);
      ellipse(314,283,64,57,ivory,-.68);ellipse(235,278,42,60,ivory,.39);
      ellipse(220,227,48,33,ivory,-.17);ellipse(242,182,14,53,ivory,.4);
      ellipse(217,170,12,49,ivory,-.14);ellipse(208,218,6,6,ink);
      ellipse(350,233,20,18,ivory);
      ellipse(316,165,29,26,ivory);ellipse(306,157,25,23,ink);
      for(let j=0;j<3;j++)for(let x=48+j%2*52;x<512;x+=104){
        g.strokeStyle=ivory;g.lineWidth=5;
        for(const r of [19,31,43]){
          g.beginPath();g.arc(x,430+j*18,r,Math.PI,2*Math.PI);g.stroke();
        }
      }
    }else{
      g.fillStyle=ink;g.textAlign='center';g.textBaseline='middle';
      g.font='bold 166px "Hiragino Mincho ProN","Yu Mincho","Noto Serif CJK JP",serif';
      g.fillText('奉',256,167);g.fillText('納',256,352);
      for(const y of [44,455]){
        g.fillStyle='#992010';g.fillRect(0,y,512,13);g.fillRect(0,y+17,512,5);
      }
    }
    for(let y=0;y<512;y+=13){
      g.fillStyle='#39100762';g.fillRect(0,y,512,3);
      g.fillStyle='#fff6b42d';g.fillRect(0,y+3,512,2);
    }
    g.restore();
  }
  const map=new T.CanvasTexture(paper);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  return new T.MeshStandardMaterial({name:'yokocho-votives',map,vertexColors:true,
    emissiveMap:map,emissive:0xffe9c6,emissiveIntensity:1.08,roughness:.74});
}

// The two torii share post centres with collision. Only the outer shrine
// garden behind the retaining wall is scenery outside the playing area.
export function shrine({T,draw,kit:k,cuboid:c,lamps,glow,place,shadow,layout,climate},chart){
  const {polygon,beam}=draw;
  const wet=climate.weather==='rainstorm',ember=0xff933e;
  const lacquer=k.wood.clone(),gold=k.steel.clone(),paper=votivePaper(T);
  lacquer.name='yokocho-vermilion';lacquer.color.setRGB(1.49,.092,.078);
  lacquer.bumpScale=.0016;lacquer.roughness=wet?.36:.58;
  gold.name='yokocho-brass';gold.color.setHex(0xf4b95a);gold.metalness=.47;gold.roughness=wet?.28:.41;
  const round=new T.Mesh(new T.CylinderGeometry(1,1,1,16),k.iron);
  function ring(mat,x,y,z,r,h){
    round.material=mat;round.position.set(x,y+h/2,z);round.scale.set(r,h,r);
    draw.model(round);
  }
  // Run the timber texture along horizontal members. World-projected UVs
  // would put transverse grain across the lintel and each curved segment.
  const timber=new T.Mesh(new T.BoxGeometry(),lacquer);
  const timberUV=timber.geometry.attributes.uv,unitUV=timberUV.clone();
  function lintel(a,b,w,h){
    const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],length=Math.hypot(x,y,z);
    timber.position.fromArray(a).lerp(new T.Vector3(...b),.5);
    if(x){
      timber.rotation.set(0,0,Math.atan2(y,x)-Math.PI/2);
      timber.scale.set(h,length,w);
    }else{
      timber.rotation.set(Math.atan2(z,y),0,0);
      timber.scale.set(w,length,h);
    }
    for(let i=0;i<timberUV.count;i++){
      const v=unitUV.getY(i);
      timberUV.setXY(i,.42*unitUV.getX(i),x?a[0]+x*v:a[2]+z*v);
    }
    draw.model(timber);
  }
  function lantern([x,y,z],size,red,angle=0){
    const r=.232*size,h=.365*size;
    const n=size>1?16:10;
    const arc=j=>angle+(j*2/n-.5)*Math.PI;
    const bands=[[-1,.54],[-.78,.91],[-.44,1],[.44,1],[.78,.91],[1,.54]];
    const at=(j,[v,w])=>[x+r*w*Math.sin(arc(j)),y+h*v,z+r*w*Math.cos(arc(j))];
    const uv=(j,[v])=>[(red?.5:0)+.006+.488*j/(n/2),.5+v*.49];
    for(let j=0;j<n;j++){
      const u=j%(n/2),normal=[Math.sin(arc(j+.5)),0,Math.cos(arc(j+.5))];
      for(let l=1;l<bands.length;l++){
        const a=bands[l-1],b=bands[l];
        polygon(paper,[at(j,a),at(j+1,a),at(j+1,b),at(j,b)],normal,1,
          [uv(u,a),uv(u+1,a),uv(u+1,b),uv(u,b)]);
      }
    }
    for(const s of [-1,1])ring(k.iron,x,y+s*h-.04*size,z,r*.61,.08*size);
    const color=red?0xff571b:ember;
    glow(x,y,z,color,1.52*size);
    if(size>1)lamps.push([x,y,z,color,.62,5.1]);
  }
  function gate(x,z,across,r){
    const point=(u,h,d=0)=>[x+(across?u:d),h,z+(across?d:u)];
    const span=(mat,a,b,h,w,t)=>beam(mat,point(a,h),point(b,h),w,t);
    // Darken the edges and the wood under the collar. The same vertical
    // timber chart wraps exactly once around the shaft at either gate.
    const post=new T.Mesh(new T.CylinderGeometry(1,1,1,24,8),lacquer);
    const {position,uv}=post.geometry.attributes,colors=[];
    for(let i=0;i<position.count;i++){
      const v=uv.getY(i),edge=across?position.getX(i):position.getZ(i);
      uv.setXY(i,uv.getX(i)/lacquer.map.repeat.x,v/lacquer.map.repeat.y);
      const tone=(.96-.26*edge**2)*(v===0||v===1?.45:1);
      colors.push(tone,tone,tone);
    }
    post.geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    for(const s of [-1,1]){
      const [X,,Z]=point(s*r,0);
      shadow(X,0,Z,.86,.86);
      for(const [mat,y,h,radius] of [[k.stone,0,.29,.34],[k.concrete,.29,.06,.32],[k.iron,.35,.43,.287],
        [gold,.41,.03,.293],[gold,.72,.022,.293],[gold,.78,.066,.277],[k.iron,.844,.033,.263],
        [gold,3.32,.045,.257],[k.iron,3.38,.098,.258],[gold,3.49,.03,.258],
        [k.iron,4.28,.13,.31],[gold,4.40,.08,.312]])ring(mat,X,y,Z,radius,h);
      post.position.set(X,2.616,Z);post.scale.set(.248,3.54,.248);draw.model(post);
      c(lacquer,X,4.46,Z,.78,.23,.68);
      c(gold,X,4.68,Z,.84,.067,.76);
      for(const dir of [-1,1]){
        const u=s*r;
        for(const [m,w,h,d,thick] of [[k.iron,.49,.34,.21,.10],[gold,.395,.275,.263,.023],[k.iron,.32,.206,.278,.023]])
          beam(m,point(u-w/2,3.72,d*dir),point(u+w/2,3.72,d*dir),thick,h);
        for(const a of [-1,1])for(const b of [-1,1])
          beam(gold,point(u+a*.079,3.72,dir*.294),point(u,3.72+b*.079,dir*.294),.026,.034);
      }
      // The alley's north end passes just above a shop awning.
      const outer=s*(r+.55);
      span(k.iron,s*(r+.84),s*(r+.94),3.72,.365,.313);
      span(gold,s*(r+.79),s*(r+.84),3.72,.35,.30);
      beam(k.iron,point(outer,3.65),point(outer,3.49),.028);
      lantern(point(outer,3.18),.91,true,across?0:Math.PI/2);
      lamps.push([X,1.08,Z+.48,ember,.75,5.4]);
    }
    post.geometry.dispose();
    lintel(point(-r-.92,3.72),point(r+.92,3.72),.34,.29);
    span(lacquer,-.16,.16,4.25,.34,1.05);
    span(k.iron,-.351,.351,4.204,.38,.959);
    span(gold,-.309,.309,4.204,.39,.88);
    span(k.iron,-.265,.265,4.204,.401,.81);
    for(const dir of [-1,1]){
      const u=.245*dir*(across?1:-1);
      polygon(chart.print,[point(-u,3.82,.204*dir),point(u,3.82,.204*dir),point(u,4.59,.204*dir),
        point(-u,4.59,.204*dir)],across?[0,0,dir]:[dir,0,0],1,chart.uv(1024,1792,128,256));
    }
    // Stacked black cap and vermilion kasagi rise gently at the two tips.
    const crown=(u,h,d=0)=>point((r+1.5)*u,4.79+h+.46*u**4,d);
    for(let i=-9;i<9;i++){
      const u=i/9,v=(i+1)/9;
      lintel(crown(u,0),crown(v,0),.42,.284);
      beam(k.iron,crown(u,.24),crown(v,.24),.68,.36);
      beam(k.steel,crown(u,.43),crown(v,.43),.71,.053);
      beam(gold,crown(u,.091),crown(v,.091),.69,.032);
      layout.rainFaces.push([crown(u,.46,-.35),crown(v,.46,-.35),crown(v,.46,.35),crown(u,.46,.35)]);
    }
    // Braided shimenawa. Bias the two strands to opposite sides so that
    // the twist reads even from underneath. The paper zigzags are folded.
    for(const s of [-1,1]){
      const end=s*.957;
      beam(gold,crown(end,.245),crown(s,.245),.696,.371);
      beam(k.iron,crown(end,.245),crown(s*.987,.245),.708,.316);
      const rope=(i,corner)=>{
        const u=i/36-1,t=i*Math.PI/2;
        const h=3.038+.43*u*u+s*Math.cos(t)*.03,d=.036+s*Math.sin(t)*.03;
        return point(r*u,h+(corner<2?-.034:.034),d+([0,3].includes(corner)?-.034:.034));
      };
      const normals=[[0,-1,0],across?[0,0,1]:[1,0,0],[0,1,0],across?[0,0,-1]:[-1,0,0]];
      for(let i=0;i<72;i++)for(let j=0;j<4;j++){
        const next=(j+1)%4;
        polygon(s<0?k.wood:gold,[rope(i,j),rope(i,next),rope(i+1,next),rope(i+1,j)],normals[j],s<0?1.35:.55);
      }
    }
    for(let j=-3;j<=3;j++){
      const u=r*j/4,h=3.04+.43*(j/4)**2;
      for(let i=0;i<4;i++){
        const delta=i%2?-.061:.061;
        const p=(d,v)=>point(u+d-.058,h-v-.1*i,.036+delta*(v?-.3:.3));
        polygon(k.canvas,[p(-delta,0),p(.115-delta,0),p(.115+delta,.1),p(delta,.1)],
          across?[0,0,1]:[-1,0,0],i%2?.72:1);
      }
    }
    for(const u of [-.83,.83])lamps.push([...point(u,3.24,.3),ember,.58,6.2]);
  }
  gate(47,7,true,3.5);
  gate(59,20,false,2.6);
  timber.geometry.dispose();
  // The granite plinth continues to the foot of the wall.
  c(k.stone,47,-.8,-.5,18,.85,13);
  c(k.paving,47,.05,-.5,17.98,.53,12.97);
  // Coping stones and a dark drip course follow the surveyed garden wall.
  for(let i=0;i<18;i++){
    const x=38.5+i;
    c(k.stone,x,.993,6,.988,.115,.476,.82+.13*Math.sin(i*4));
    c(k.iron,x,.961,6.212,.988,.032,.036);
  }
  for(let j=0;j<5;j++)c(k.stone,47,.58+j*.16,.3,9.4-j*.37,.17,8.3-j*.51);
  c(k.wood,47,1.38,-.55,7.79,.22,6.58);
  c(k.wood,47,1.6,-.68,6.12,3.19,4.72,.57);
  c(k.stone,47,1.6,-.68,6.17,.35,4.76);
  for(const x of [44.1,46.03,47.97,49.9]){
    for(const [mat,y,h,w] of [[k.iron,1.6,.23,.34],[lacquer,1.82,2.74,.235],[gold,4.43,.11,.32],[lacquer,4.54,.29,.51]])
      c(mat,x,y,2.14,w,h,w);
    c(lacquer,x,4.63,1.94,.32,.4,2.67);
    c(gold,x,4.64,3.287,.20,.24,.066);
    for(const s of [-1,1]){
      c(k.iron,x+s*.34,4.52,2.14,.165,.26,.36);
      c(gold,x+s*.34,4.56,2.32,.11,.144,.049);
      beam(lacquer,[x,4.17,2.12],[x+s*.72,4.72,2.12],.18,.13);
    }
  }
  for(const x of [45.07,47,48.93]){
    const l=x-.79,r=x+.79;
    polygon(chart.glass,[[l,2,1.703],[r,2,1.703],[r,4.41,1.703],[l,4.41,1.703]],[0,0,1],1,chart.uv(1111,0,416,512));
    for(let i=0;i<=6;i++)c(k.wood,l+i*1.58/6,1.92,1.77,.057,2.57,.124,.57);
    for(const y of [1.92,2.41,3.76,4.41])c(k.wood,x,y,1.78,1.74,.08,.13);
    lamps.push([x,3.1,2.29,ember,1.34,6]);glow(x,3.1,1.99,ember,2.15);
  }
  for(const y of [1.78,4.34,4.78])c(lacquer,47,y,2.18,6.85,.16,.24);
  for(let j=-12;j<=12;j++)c(k.wood,47+j*.32,4.94,-.61,.125,.22,7.72);
  c(lacquer,47,4.88,-.625,7.81,.34,6.39);
  // Offertory chest, slats and the bell pull in the central bay.
  c(k.wood,47,1.6,2.39,1.53,.66,.61,.78);
  for(const y of [1.68,2.16])c(k.iron,47,y,2.39,1.57,.074,.65);
  for(let j=-6;j<=6;j++)c(k.wood,47+.122*j,2.26,2.39,.074,.066,.69);
  for(const [m,y,h,r] of [[gold,4.13,.24,.14],[gold,4.03,.11,.235],[k.iron,3.98,.058,.224],
    [k.canvas,2.85,1.15,.061],[lacquer,2.77,.15,.089],[gold,2.54,.24,.078]])ring(m,47,y,2.39,r,h);
  for(const s of [-1,1]){
    const x=47+s*2.94;
    for(let i=0;i<=5;i++)c(lacquer,x-.85+i*.34,1.59,2.49,.079,.76,.079);
    c(lacquer,x,2.32,2.49,2.06,.092,.16);c(k.iron,x,2.403,2.49,2.09,.068,.18);
    c(k.iron,x,4.1,2.64,.027,.91,.027);
    lantern([x,3.68,2.64],1.21,false);
    for(const u of [-.85,.85])ring(gold,x+u,2.46,2.49,.079,.135);
  }
  // Four hips share edge points. Fired tile ribs follow both the sag of
  // the eaves and the concave slope up to the metal ridge.
  const panel=(long,s,u,v,h=0)=>{
    const x=long?u*(4.98-v*2.83):s*(4.98-v*2.83);
    const z=long?s*4.19*(1-v):u*4.19*(1-v);
    const y=5.02+.48*u**4*(1-v)+3.59*v**1.83+.21*v;
    return [47+x,y+h,-.6+z];
  };
  for(const s of [-1,1])for(const long of [true,false]){
    const at=(u,v,h)=>panel(long,s,u,v,h);
    const n=long?34:24;
    for(let j=0;j<n;j++){
      const u=j*2/n-1,t=(j+1)*2/n-1;
      for(let i=0;i<5;i++){
        const a=i/5,b=(i+1)/5;
        const pts=[at(u,a),at(t,a),at(t,b),at(u,b)];
        polygon(k.iron,pts,[0,1,0]);polygon(k.wood,pts.map(([x,y,z])=>[x,y-.12,z]),[0,-1,0],.49);
        layout.rainFaces.push(pts);
        beam(j?k.steel:k.iron,pts[0],pts[3],j?.065:.17,j?.067:.23);
      }
      beam(k.iron,at(u,0,-.055),at(t,0,-.055),.14,.22);
      beam(lacquer,at(u,0,-.171),at(t,0,-.171),.14,.086);
      if(long&&s>0)beam(gold,at(u,0,-.124),at(t,0,-.124),.148,.025);
    }
  }
  c(k.iron,47,8.73,-.6,5.2,.32,.52);
  c(gold,47,8.82,-.6,5.3,.065,.54);
  // Katsuogi and crossed chigi break the roofline against the apartment
  // blocks. The two halves of each fork pass either side of the ridge.
  for(let i=-2;i<=2;i++){
    const x=47+i*.836;
    c(k.wood,x,9.03,-.6,.27,.264,1.64);
    for(const s of [-1,1]){
      c(k.iron,x,9.02,-.6+s*.78,.305,.285,.18);
      c(gold,x,9.048,-.6+s*.876,.238,.229,.033);
    }
  }
  for(const s of [-1,1]){
    const x=47+s*2.38;
    c(k.iron,x,8.91,-.6,.48,.45,.55);
    for(const d of [-1,1]){
      const p=t=>[x+d*.096,9.19+t,-.6+d*t*1.25];
      beam(k.wood,p(-1.52),p(1.32),.18,.218);
      beam(gold,p(.71),p(.81),.21,.24);
      beam(gold,p(1.04),p(1.34),.21,.24);
    }
    lamps.push([x,8.02,1.7,0xffb150,1.18,4.4]);
  }
  // Stone garden lanterns flanking the gate, backed by pruned pine crowns.
  for(const s of [-1,1]){
    const x=47+4.68*s,z=4.98;
    for(const [m,y,h,w] of [[k.stone,.58,.32,1.04],[k.concrete,.9,.15,.74],[k.stone,1.05,1.01,.42],
      [k.concrete,2.06,.17,.96],[k.amber,2.23,.51,.61],[k.iron,2.74,.11,1.16],[k.stone,3.1,.17,.26]])
      c(m,x,y,z,w,h,w);
    for(const a of [-1,1]){
      for(const b of [-1,1])c(k.stone,x+a*.294,2.23,z+b*.294,.082,.51,.082);
      c(k.iron,x+a*.109,2.23,z+.313,.032,.51,.038);
      c(k.iron,x,2.47+a*.095,z+.313,.614,.034,.038);
      for(const across of [true,false]){
        const corner=(u,r,y)=>[x+r*(across?u:a),y,z+r*(across?a:u)];
        polygon(k.stone,[corner(-1,.583,2.85),corner(1,.583,2.85),
          corner(1,.103,3.155),corner(-1,.103,3.155)],[0,1,0]);
      }
    }
    lamps.push([x,2.45,z+.34,ember,1.26,8]);glow(x,2.47,z+.36,ember,1.96);
    // The lantern racks are entirely inside the raised garden. Their
    // supports run to the plinth rather than to the street below.
    const rack=47+6.8*s;
    for(const side of [-1,1]){
      c(k.stone,rack+1.37*side,.58,4.66,.29,.65,.33);
      c(lacquer,rack+1.37*side,1.21,4.66,.14,2.48,.14);
    }
    for(const y of [1.44,2.4,3.36])c(lacquer,rack,y,4.66,3.11,.12,.154);
    c(k.iron,rack,3.61,4.66,3.27,.14,.89);
    c(gold,rack,3.635,5.114,3.21,.021,.023);
    for(let j=-2;j<=2;j++)for(const y of [1.91,2.87]){
      const X=rack+j*.50;
      c(k.iron,X,y+.34,4.66,.024,.154,.024);
      lantern([X,y,4.66],.91,j===0);
    }
    lamps.push([rack,2.6,4.87,ember,1.12,5.1]);
    place('umbrella-pine',47+s*6.85,.58,1.8,s*.36,[4.94,6.42+s*.48,5]);
    place('umbrella-pine',47+s*6.31,.58,-3.1,s*.62,[3.8,5.12-s*.72,4.58]);
  }
  round.geometry.dispose();
}
