
// The touring company's stencils, equipment tags and enamel signs use one
// chart. The reverse of a scenery flat carries its cue, not a second picture.
function marqueeSceneLabels(T) {
  const page=document.createElement('canvas');
  page.width=page.height=1024;
  const c=page.getContext('2d');
  const rect=(color,...args)=>{c.fillStyle=color;c.fillRect(...args);};
  const cream='#ffe2ad',green='#173439',ink='#222429',ochre='#d8a145';
  function caption(words,x,y,h,color,width,font='Arial'){
    c.fillStyle=color;c.textAlign='center';c.textBaseline='middle';
    c.font='bold '+h+'px '+font;c.fillText(words,x,y,width);
  }
  function cell(index,paint){
    c.save();c.translate(index%2*512,Math.floor(index/2)*128);
    c.beginPath();c.rect(0,0,512,128);c.clip();paint();c.restore();
  }
  const labels=['CINTRES','SCÈNE','ATELIER','QUAI 02','LOGES','MENUISERIE','PEINTURE','SALLE'];
  labels.forEach((title,id)=>cell(id,()=>{
    rect(id===1?'#682f28':green,0,0,512,128);
    c.lineWidth=3;c.strokeStyle='#d09f5e';c.strokeRect(10,10,492,108);
    caption(title,256,70,66,cream,408);
    for(const x of [26,486])for(const y of [26,102])rect(ochre,x-3,y-3,6,6);
  }));
  for(let i=0;i<4;i++)cell(8+i,()=>{
    rect('#e5d8b7',0,0,512,128);rect(['#853330',green,'#333b5e','#8c5126'][i],6,6,109,116);
    caption('0'+(i+1),61,69,68,cream,96);
    caption('GRAND  OPÉRA',310,37,34,ink,350,'Georgia');
    rect(ink,138,62,345,3);
    caption(['ÉCLAIRAGE','ACCESSOIRES','MACHINERIE','ORPHÉE   /   ACTE II'][i],310,92,35,ink,347);
  });
  cell(12,()=>{
    rect(ink,0,0,512,128);
    for(let i=-1;i<9;i++){
      c.fillStyle=ochre;c.beginPath();c.moveTo(i*64,0);c.lineTo(i*64+32,0);
      c.lineTo(i*64-32,128);c.lineTo(i*64-64,128);c.fill();
    }
  });
  // Sky reflected through ribbed cast glass over the scenery paint benches.
  cell(13,()=>{
    for(let y=0;y<128;y++){
      const a=Math.round(54*Math.sin(y*.019));
      rect('rgb('+(78+a)+','+(118+a)+','+(153+a)+')',0,y,512,1);
    }
    for(let i=0;i<512;i+=7){
      rect('#25475c55',i,0,2,128);rect('#cde8fc44',i+2,0,2,128);
    }
    for(let i=0;i<4;i++)rect('#14314155',128*i,0,8,128);
  });
  cell(14,()=>{
    rect('#a23a2e',0,0,512,128);
    caption('DÉCORS',256,60,65,cream,348,'Georgia');
    for(const y of [12,109])rect(ochre,0,y,512,6);
  });
  // The last cell is a unit of four paper sheets at the call board.
  cell(15,()=>{
    for(let i=0;i<4;i++){
      const x=i*128;
      rect(['#ded5b9','#b8ccd0','#e5c6a4','#e7dcbc'][i],x,0,128,128);
      caption(['ACTE I','CHŒUR','ACTE II','ORPHÉE'][i],x+64,17,15,ink,96,'Georgia');
      rect(ink,x+9,27,110,2);
      for(let j=0;j<11;j++){
        rect('#776951',x+10,36+j*8,19,2);
        rect('#776951',x+36,36+j*8,40+Math.round(39*Math.abs(Math.cos(j*9+i))),2);
      }
    }
  });
  const map=new T.CanvasTexture(page);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  const mat=new T.MeshStandardMaterial({name:'marquee-scene-signs',vertexColors:true,map,
    emissiveMap:map,emissive:0xffffff,emissiveIntensity:.22,roughness:.48});
  return (draw,id,points,normal,shade=1)=>{
    const col=(id%2)*512,row=Math.floor(id/2)*128;
    const uv=[[4,124],[508,124],[508,4],[4,4]].map(([u,v])=>[(col+u)/1024,1-(row+v)/1024]);
    draw.face(mat,points,normal,shade,uv);
  };
}

function marqueeBackstage(body,roof,kit,print,decor,layout,T) {
  const label=marqueeSceneLabels(T);
  const {frame,ink,metal,brass,lamp,chalk,walnut,enamel,red}=kit;
  // Local +u points to the viewer's right on each of the four elevations.
  function mount(draw,x,y,z,nx,nz){
    const p=(u,v,d=0)=>[x+u*nz+d*nx,y+v,z-u*nx+d*nz];
    const quad=(w,h,d)=>[p(-w/2,-h/2,d),p(w/2,-h/2,d),p(w/2,h/2,d),p(-w/2,h/2,d)];
    const plate=(id,w,h,d,shade)=>label(draw,id,quad(w,h,d),[nx,0,nz],shade);
    const box=(m,u,v,d,w,h,t)=>{
      const [a,b,c]=p(u,v,d),X=(nz?w:t)/2,Z=(nz?t:w)/2;
      draw.box(m,a-X,b-h/2,c-Z,a+X,b+h/2,c+Z);
    };
    return {p,plate,box};
  }
  function sign(draw,id,x,y,z,nx,nz,w){
    const {box,plate,p}=mount(draw,x,y,z,nx,nz),h=w*.25;
    box(frame,0,0,.061,w+.08,h+.08,.13);plate(id,w,h,.13,1.27);
    box(ink,0,h*.5+.092,.116,w*.78,.078,.25);
    box(lamp,0,h*.5+.039,.192,w*.71,.03,.085);
    decor.fixture(...p(0,h*.48,.41),3.9,.67);
  }
  for(const port of layout.portals){
    const {plane,start,end,height,style}=port,mid=(start+end)/2;
    if(style==='loft')sign(roof,0,plane+.15,height+.49,mid,1,0,2.59);
    if(style==='scenery')sign(body,1,plane+.15,height+.96,mid,1,0,4.92);
    if(style==='shutter')sign(roof,3,plane-.15,height+.75,mid,-1,0,3.64);
    if(style==='stage-door'||style==='service')sign(roof,4,mid,height+.69,plane-.15,0,-1,3.18);
    if(style==='passage')sign(body,7,mid,height+.54,plane+.15,0,1,2.80);
    if(style==='stair')sign(body,port.sill===4?0:2,mid,height+.372,plane-.15,0,-1,2.14);
  }

  // Riveted lattice girders carry the existing fly bars. The deep bottom
  // chords sit above the lifted cloth and the standing space on the bridge.
  function truss(x0,x1,z,cap){
    const top=cap-.16,low=top-.90,n=12,at=i=>x0+(x1-x0)*i/n;
    for(const y of [top,low]){
      roof.box(frame,x0,y-.06,z-.135,x1,y+.06,z+.135);
      roof.box(metal,x0,y-.079,z-.141,x1,y-.06,z+.141);
    }
    for(let i=0;i<n;i++){
      const a=i%2?top:low,b=i%2?low:top;
      roof.beam(frame,[at(i),a,z],[at(i+1),b,z],.061,.053);
      if(i>0&&i%2===0){
        roof.box(ink,at(i)-.049,a,z-.047,at(i)+.049,cap,z+.047);
        roof.box(frame,at(i)-.15,top+.036,z-.18,at(i)+.15,cap,z+.18);
      }
    }
    for(const s of [1,-1]){
      const x=s>0?x0:x1;
      roof.box(frame,x-.046,low-.25,z-.21,x+.046,cap,z+.21);
      roof.beam(metal,[x,low-.21,z],[x+s*1.27,top,z],.069,.069);
    }
  }
  for(const z of [26.4,36.5,46.6,57.3,68.3])truss(68.15,81.85,z,13.5);
  const span=(72-32.8)/6;
  const supports=[25.4,32.8,41.86,45.87,52.4,58.93,65.23,71.48];
  for(const z of supports)truss(82.15,99.85,z,12);
  for(let i=0;i<6;i++){
    const mid=32.8+(i+.5)*span;
    const {box,plate}=mount(roof,99.75,8.67,mid,-1,0);
    box(ink,0,0,.002,4.96,2.83,.218);
    plate(13,4.70,2.54,.115,.87+.12*(i%3));
    for(const h of [-1.30,-.44,.44,1.30])box(frame,0,h,.14,4.87,.057,.077);
    for(let j=-4;j<=4;j++)box(frame,j*.59,0,.15,j%2?.037:.078,2.65,.091);
    box(metal,0,-1.42,.079,5.18,.11,.43);
    box(frame,0,1.40,.083,5.04,.09,.36);
  }
  // Loose feeds return to paired conduit rails. Adjacent curves use the same
  // attachment point but different slack to break up the ceiling silhouette.
  for(const x of [87.18,95.22]){
    for(const [j,z] of supports.entries()){
      roof.box(frame,x-.21,10.60,z-.064,x+.21,10.94,z+.064);
      if(!j)continue;
      const a=supports[j-1];
      roof.beam(metal,[x,10.67,a],[x,10.67,z],.056,.056,6);
      for(const s of [-1,1]){
        const sag=.27+.14*Math.sin(x*z)+.11*s;
        const p=t=>[x+s*.085,10.63-4*t*(1-t)*sag,a+t*(z-a)];
        for(let k=0;k<6;k++)roof.beam(s<0?ink:brass,p(k/6),p((k+1)/6),.022);
      }
    }
  }
  for(const z of [32.8,45.87,58.93,71.48]){
    for(const x of [89.72,92.47])roof.beam(frame,[x,10.92,z],[x,9.68,z],.025);
    roof.box(enamel,89.42,9.52,z-.18,92.77,9.71,z+.18);
    for(const t of [-.085,.085])roof.beam(lamp,[89.55,9.50,z+t],[92.64,9.50,z+t],.053,.053,6);
    decor.fixture(91.1,9.34,z,7.3,.89,0xffdea6);
  }

  // Counterweight carriages are fixed to the solid strips of stage wall,
  // including the narrow pier between the crossing and the scenery door.
  for(const [z,y] of [[34.95,6.34],[42.71,8.27],[57.35,5.73],[63.85,7.75]]){
    const {p,box}=mount(roof,82.15,0,z,1,0);
    for(const side of [-1,1]){
      const u=side*.42;
      box(frame,u,6.78,.096,.096,8.92,.12);
      for(const v of [2.49,6.35,10.92])box(metal,u,v,.07,.235,.16,.16);
      roof.beam(ink,p(.19*side,y,.17),p(.19*side,11.29,.17),.023);
      roof.beam(brass,p(.19*side,11.29,.12),p(.19*side,11.29,.226),.154,.154,10);
    }
    box(ink,0,11.25,.073,1.07,.38,.164);
    box(frame,0,y,.13,.86,1.84,.118);
    for(let j=-5;j<=5;j++)box(metal,0,y+.126*j,.19,.643,.108,.062);
    mount(roof,...p(0,y+.803,.224),1,0).plate(12,.79,.114,0);
    for(const u of [-.3,.3])box(brass,u,y,.219,.038,1.49,.037);
  }

  // Safety colour follows the existing rail posts and the outer ends of the
  // treads. No rail crosses either landing, including the two upper portals.
  for(const {a,b,y,height} of layout.catwalkRails){
    const run=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.ceil(run/2.3);
    const p=(i,h)=>[a[0]+i*(b[0]-a[0])/n,y+h,a[1]+i*(b[1]-a[1])/n];
    body.beam(brass,p(0,height),p(n,height),.047,.047,8);
    for(let j=0;j<=n;j++){
      const [x,,z]=p(j,0);
      body.box(frame,x-.077,y-.046,z-.077,x+.077,y+.079,z+.077);
      body.beam(brass,p(j,.65),p(j,.709),.042,.042);
      if(j>0&&j<n&&j%3===1){
        body.box(ink,x-.079,y+.15,z-.08,x+.079,y+.37,z+.08);
        body.box(lamp,x-.081,y+.206,z-.083,x+.081,y+.304,z+.083);
      }
    }
  }
  for(const r of layout.ramps.filter(r=>r.id.endsWith('-fly-stair'))){
    const count=Math.round(Math.abs(r.yb-r.ya)/.165),dir=Math.sign(r.yb-r.ya);
    const step=i=>r.min[2]+i*(r.max[2]-r.min[2])/count;
    for(const s of [-1,1]){
      const x=s<0?r.min[0]+.074:r.max[0]-.074;
      for(const [m,h,w] of [[brass,.87,.054],[frame,.44,.023],[frame,-.065,.086]])
        body.beam(m,[x,r.ya+h,r.min[2]],[x,r.yb+h,r.max[2]],w,w,6);
      for(let i=0;i<count;i++){
        const y=r.ya+(i+(dir>0?1:0))*(r.yb-r.ya)/count+.010;
        const z=step(i+(dir>0?0:1));
        const at=(u,d)=>[x-s*u,y,z+d*dir];
        body.face(kit.giltLeaf,[at(.065,.005),at(.35,.005),at(.35,.086),at(.065,.086)],[0,1,0]);
      }
    }
  }

  // Theatre makeup mirrors flank the costume lockers in the south wing.
  // A second row fits between the timber partitions on the north return.
  for(const [x,floor,z,nz] of [[61.5,0,89.85,-1],[86,0,89.85,-1],[62.9,4,10.15,1],
    [69.5,4,10.15,1],[76.5,4,10.15,1],[88.1,4,10.15,1]]){
    const {box,p}=mount(roof,x,floor+1.84,z,0,nz);
    box(walnut,0,0,.077,2.49,1.72,.16);
    box(kit.windshield,0,0,.158,1.96,1.48,.03);
    for(const side of [-1,1]){
      box(brass,0,.748*side,.17,2.02,.033,.034);
      box(brass,.99*side,0,.17,.033,1.5,.034);
      for(let j=-2;j<=2;j++){
        const u=side*1.109,v=j*.31;
        roof.beam(brass,p(u,v,.15),p(u,v,.197),.082,.082,8);
        roof.beam(lamp,p(u,v,.191),p(u,v,.254),.063,.043,8);
      }
      const post=side*2.12;
      box(frame,post,0,.077,1.04,1.46,.16);
      print(side===nz?3:4,[p(post-.49,-.697,.163),p(post+.49,-.697,.163),
        p(post+.49,.697,.163),p(post-.49,.697,.163)],[0,0,nz],1.14,roof);
    }
    box(walnut,0,-.878,.132,2.62,.077,.27);
    decor.fixture(...p(0,.05,.41),4.25,.78,0xffdfaf);
  }

  // The two corridors share ceiling services, wall lights and a call board
  // on the return of each room. Break both runs at the open fly stair.
  for(const [a,b,z,h] of [[56.15,99.85,16.6,8],[58.15,81.5,80.3,4.6],[87.5,99.85,80.3,4.6]]){
    const bays=Math.round((b-a)/5.4);
    for(const side of [-1,1]){
      const at=x=>[x,h-.22,z+side*.64];
      roof.beam(enamel,at(a),at(b),.091,.091,8);
      for(let j=0;j<bays;j++){
        const x=a+(j+.5)*(b-a)/bays;
        roof.beam(brass,at(x-.062),at(x+.062),.113,.113,8);
      }
      if(a===87.5||b===81.5){
        const x=a===87.5?a:b;
        roof.beam(enamel,at(x),[x,h,z+side*.64],.094,.094,8);
      }
    }
    for(let j=0;j<bays;j++){
      const x=a+(j+.5)*(b-a)/bays;
      roof.box(frame,x-.053,h-.39,z-.81,x+.053,h-.35,z+.81);
      for(const t of [z-.795,z+.795])roof.box(frame,x-.04,h-.35,t-.03,x+.04,h,t+.03);
      roof.box(ink,x-.144,h-.465,z-.58,x+.144,h-.38,z+.58);
      roof.box(lamp,x-.106,h-.518,z-.49,x+.106,h-.463,z+.49);
      decor.fixture(x,h-.59,z,5.45,.82,0xffd99a);
    }
  }
  for(const [x,y,z] of [[66,6.29,11.75],[80,6.29,11.75],[65,2.14,87.25],[92,2.14,87.25]]){
    const {box,p}=mount(roof,x-.15,y,z,-1,0);
    box(walnut,0,0,.063,2.18,1.34,.134);
    box(enamel,0,0,.14,2.06,1.22,.035);
    const at=(u,v)=>p(u,v,.162);
    print(3,[at(-.965,-.548),at(-.247,-.548),at(-.247,.544),at(-.965,.544)],[-1,0,0],1,roof);
    for(const v of [-.284,.284]){
      label(roof,15,[at(-.15,v-.23),at(.96,v-.23),at(.96,v+.23),at(-.15,v+.23)],[-1,0,0]);
      for(let i=0;i<4;i++){
        box(enamel,-.154+i*.277,v,.164,.018,.482,.009);
        box(red,-.017+i*.277,v+.195,.167,.034,.034,.013);
      }
    }
    box(brass,0,.68,.133,1.76,.074,.285);
    box(lamp,0,.631,.236,1.58,.029,.073);
    decor.fixture(...p(0,.55,.46),3.31,.58);
  }
  for(const [x,y,z] of [[73,6.38,11.75],[71,2.17,86.98]]){
    const {box,p}=mount(roof,x-.15,y,z,-1,0);
    box(walnut,0,0,.073,2.22,1.36,.16);
    box(kit.windshield,0,0,.155,1.84,1.22,.049);
    for(const side of [-1,1])for(let j=-2;j<=2;j++){
      roof.beam(brass,p(side*.998,j*.257,.139),p(side*.998,j*.257,.204),.074,.074,8);
      roof.beam(lamp,p(side*.998,j*.257,.188),p(side*.998,j*.257,.247),.063,.044,8);
    }
    decor.fixture(...p(0,.21,.39),4.23,.82);
  }

  function flightCase(prop,i){
    const [x,y,z]=prop.position,[w,h,d]=prop.size;
    for(const s of [-1,1]){
      const face=mount(body,x,y,z+s*d/2,0,s);
      for(const end of [-1,1]){
        const u=w*.29*end;
        face.box(metal,u,h*.64,.025,.161,.219,.024);
        face.box(ink,u,h*.64,.038,.114,.164,.009);
        face.box(brass,u,h*.64,.049,.066,.108,.026);
        face.box(metal,end*.141,h*.43,.041,.036,.118,.032);
        for(const v of [.126,h-.089]){
          face.box(metal,end*(w*.5-.09),v+.046,.014,.23,.092,.039);
          face.box(ink,end*(w*.5-.147),v+.046,.035,.023,.023,.009);
        }
      }
      face.box(metal,0,h*.435,.058,.264,.027,.034);
      const tag=mount(body,x,y+.834,z+s*d/2,0,s);
      tag.plate(8+i%3,.654,.163,.005);
      const side=mount(body,x+s*w/2,y+.595,z,s,0);
      side.box(frame,0,0,.01,.428,.173,.02);
      side.box(metal,0,0,.023,.326,.041,.03);
      const id=mount(body,x+s*w/2,y+1.161,z,s,0);
      id.plate(12,1.33,.111,.004);
    }
  }
  function sceneryFlat({position:[x,y,z],size:[w,h,d]}){
    const along=w>d,L=Math.max(w,d),depth=Math.min(w,d);
    // The lumber on the unpainted face faces +Z or +X. Place the stencil on
    // the stretched cloth between it and the diagonal stay.
    const {p,box}=mount(body,x,y,z,along?0:1,along?1:0);
    for(const s of [-1,1]){
      const end=s*(L/2-.060);
      for(const v of [.165,h*.49+.04,h-.16]){
        box(metal,end,v,depth*.5+.008,.115,.26,.033);
        for(const t of [-.08,.08])box(ink,end,v+t,depth*.5+.03,.026,.026,.019);
      }
      // Two transverse braces connect each deep vertical to the canvas.
      for(const v of [.28,h-.32])box(walnut,s*L*.25,v,-depth*.5+.078,L*.5-.158,.07,.07);
    }
    const u=(along?-1:1)*L*.25;
    mount(body,...p(u,h*.721,-depth*.5+.055),along?0:1,along?1:0).plate(11,Math.min(1.25,L*.33),.31,0);
  }
  function bench({position:[x,y,z],size:[w,h]},painting){
    sign(roof,painting?6:5,99.85,4.48,z,-1,0,2.65);
    // Labelled scenic paint, with rolled rim and bail sockets, rests on the
    // existing bottom shelf. Keep the tool island's working edge unobstructed.
    for(let j=0;j<6;j++){
      const px=x-.245,pz=z+(j-2.5)*.356;
      const m=[enamel,red,chalk,walnut,brass,frame][(j+(painting?2:0))%6];
      const cap=painting||j%3?.31:.216,base=y+h*.23;
      body.lathe(m,px,base,pz,[[0,.132],[cap,.141]],10);
      body.lathe(metal,px,base+cap-.012,pz,[[0,.146],[.024,.146],[.032,.123]],10);
      mount(body,px,base+cap*.56,pz,-1,0).plate(14,.14,.065,.142);
    }
    for(const s of [-1,1]){
      const v=z+s*(w*.5-.06);
      body.box(metal,x-.578,y+.74,v-.047,x+.573,y+.76,v+.047);
    }
  }
  let number=0;
  for(const prop of layout.props){
    if(prop.kind==='flightCase')flightCase(prop,number++);
    if(prop.kind==='sceneryFlat')sceneryFlat(prop);
    if(prop.kind==='workbench')bench(prop,prop.id==='scene-paint-bench');
  }

  // Storage tape marks the footprint of each bank of wheeled scenery.
  // Short gaps at the corners leave room for the show number and colour key.
  function tape(x,z,X,Z,m=kit.giltLeaf){
    body.face(m,[[x,1.205,z],[X,1.205,z],[X,1.205,Z],[x,1.205,Z]],[0,1,0],.68);
  }
  for(const [x,z,X,Z] of [[83.8,33.7,99.52,35.17],[87.8,52.2,90.95,53.79],[92.7,60.95,96.9,62.48],
    [89.48,55.86,92.52,58.14],[83.5,49.62,85.58,51.78],[87,64.18,90,66.42]]){
    for(const a of [x,X])tape(a,z,a+.066,Z+.065);
    for(const b of [z,Z]){
      tape(x+.066,b,x+.82,b+.066);tape(X-.76,b,X,b+.066);
    }
  }
  for(const z of [44.11,52.81]){
    tape(82.19,z,85.16,z+.085);
    for(let i=0;i<9;i++)tape(82.22+i*.32,z+.088,82.31+i*.32,z+.36);
  }
  for(const z of [27.58,32.52])tape(94.64,z,99.85,z+.085);
}

export { marqueeBackstage };
