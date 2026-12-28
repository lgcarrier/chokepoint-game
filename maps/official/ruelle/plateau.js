import { streetMaples } from './foliage.js';

// Twelve sash windows and six glazed doors share a mipmapped print sheet.
// Mullions, curtains and the neighbours' rooflines sit behind the physical
// jambs. At dusk only the occupied rooms radiate warm light.
export function joinery(T,daylight) {
  const sheet=document.createElement('canvas');
  sheet.width=sheet.height=2048;
  const c=sheet.getContext('2d'),charts=[];
  let state=782;
  const random=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
  const rect=(x,y,w,h,colour)=>{c.fillStyle=colour;c.fillRect(x,y,w,h);};
  function bevel(x,y,w,h,col,shade,bright){
    rect(x,y,w,h,shade);rect(x,y,w-3,h-4,bright);rect(x+3,y+4,w-6,h-8,col);
  }
  const paints=['#28514d','#764037','#9e482b','#91712d','#334657','#415f42'];
  // Leaded art-glass transoms. Pair the period colours with the varnish
  // of the front doors, keeping the lower lights clear behind the curtains.
  function transom(sash,i){
    const palette=['#c58e44','#70a89a','#a85246','#e5bd74','#477b7a','#89b4b7'];
    c.save();c.translate(170,(sash+19)/2);c.scale(1,(sash-19)/112);
    rect(-148,-56,296,112,'#1f2e33');
    rect(-144,-52,288,104,palette[i%6]);
    rect(-134,-42,268,84,i%2?'#c5ba90':'#e5d5ad');
    c.lineWidth=4;c.strokeStyle='#253335';
    if(i%2){
      // Reeded amber glass and a single fan of coloured rays.
      for(let j=-12;j<=12;j++)rect(j*10,-42,6,84,j%2?'#f8cd825e':'#a2ae9b99');
      c.beginPath();c.ellipse(0,41,101,80,0,Math.PI,Math.PI*2);c.stroke();
      for(let j=-3;j<=3;j++){
        const a=(j-4)*Math.PI/8;
        c.beginPath();c.moveTo(0,41);c.lineTo(101*Math.cos(a),41+80*Math.sin(a));c.stroke();
      }
      for(const r of [41,26]){
        c.beginPath();c.arc(0,42,r,Math.PI,Math.PI*2);
        c.fillStyle=r===41?'#406859':'#d69852';c.fill();c.stroke();
      }
    }else for(let j=-2;j<=2;j++){
      const x=j*53;
      c.beginPath();c.moveTo(x,-42);c.lineTo(x+27,0);c.lineTo(x,42);c.lineTo(x-27,0);
      c.closePath();c.fillStyle=palette[(i+Math.abs(j))%6];c.fill();c.stroke();
      c.beginPath();c.arc(x,0,j===0?13:7,0,Math.PI*2);
      c.fillStyle=j===0?'#fff2bc':'#b87038';c.fill();c.stroke();
    }
    c.strokeRect(-134,-42,268,84);
    const gleam=c.createLinearGradient(0,-56,-12,56);
    gleam.addColorStop(0,'#201d1bbf');gleam.addColorStop(.58,'#ddffff20');gleam.addColorStop(1,'#15233261');
    rect(-148,-56,296,112,gleam);
    c.restore();
  }
  for(let i=0;i<18;i++){
    const u=i%6*340+4,v=Math.floor(i/6)*680+4,door=i>=12,lit=i>=9&&i<12;
    const panel=door?paints[i-12]:['#cec4ab','#2e4141','#454046'][i%3];
    const metal=door?'#b99b64':'#bcaf96';
    c.save();c.translate(u,v);
    rect(0,0,340,680,'#201e1d');
    bevel(6,6,328,668,panel,'#171b1a',metal);
    const end=door?434:656;
    const glass=c.createLinearGradient(0,0,27,end);
    glass.addColorStop(0,lit?'#98603e':'#354457');
    glass.addColorStop(.18,lit?'#fdd68e':'#749399');
    glass.addColorStop(.62,lit?'#c18754':'#374749');
    glass.addColorStop(1,lit?'#a87341':'#1c252e');
    rect(22,18,296,end-18,glass);
    for(let j=0;j<5;j++){
      const y=147+random()*98;
      rect(22+j*60,y+9,56,end-y-9,'rgba(24,31,31,.26)');
      rect(17+j*60,y,65,9,'rgba(24,31,31,.36)');
      rect(31+j*60,y-19,12,23,'rgba(33,34,34,.33)');
      for(let row=0;row<3;row++)for(let col=0;col<2;col++)
        rect(27+j*60+col*24,y+22+row*36,15,25,(row+j+col+i)%5?'#15242833':'#ffe9b559');
    }
    if(lit){
      const x=i===11?211:150;
      const bloom=c.createRadialGradient(x,245,8,x,245,146);
      bloom.addColorStop(0,'#ffefa4');bloom.addColorStop(1,'#fbb45600');
      rect(22,37,296,400,bloom);
      rect(x-2,18,4,173,'#604635');
      c.beginPath();c.moveTo(x-24,188);c.lineTo(x+24,188);c.lineTo(x+47,239);c.lineTo(x-47,239);
      c.fillStyle='#bc683d';c.fill();rect(x-47,234,94,7,'#ffe19c');
    }
    if([0,3,7,11].includes(i)){
      c.save();c.translate(i%2?227:117,592);
      for(let n=0;n<14;n++){
        const angle=1.25*Math.sin(n*5.93),length=31+52*Math.cos(n*3)**2;
        c.save();c.rotate(angle);
        c.fillStyle=n%3?'#23392e':'#53683f';
        c.beginPath();c.ellipse(0,-length*.5,8,length*.6,0,0,Math.PI*2);c.fill();c.restore();
      }
      rect(-27,0,54,57,'#864637');rect(-33,0,66,13,'#bf7550');c.restore();
    }
    // Different blinds, half-drawn sheers and folded velvet drapes.
    if(i%4===1){
      const n=5+Math.floor(random()*27);
      for(let j=0;j<n;j++){
        rect(22,21+j*12,296,9,'rgba(217,199,163,.64)');
        rect(22,27+j*12,296,5,'rgba(44,43,40,.38)');
      }
      rect(63,20,2,n*12+33,'#d6cdba');
    }else{
      for(const side of [0,1]){
        const w=30+random()*86;
        for(let j=0;j<28;j++){
          const f=j/28;
          c.beginPath();c.moveTo(side?318:22,19);c.lineTo(side?318:22,end);
          const x=side?318-w*(1-f):22+w*(1-f);
          c.lineTo(x,end);c.quadraticCurveTo(x+(side?1:-1)*w,.64*end,x,19);
          const value=Math.round(117+47*Math.sin(j*1.25)+42*random());
          c.fillStyle='rgba('+value+','+Math.round(value*.93)+','+Math.round(value*.78)+',.37)';
          c.fill();
        }
      }
    }
    // Soft upper-sash shadow. The lower edge catches the sky.
    const shade=c.createLinearGradient(0,18,0,110);
    shade.addColorStop(0,'rgba(11,18,24,.72)');shade.addColorStop(1,'rgba(11,18,24,0)');
    rect(22,18,296,92,shade);
    rect(22,19,5,end-19,'rgba(21,17,19,.47)');
    const sash=door?125:i%3===2?211:314;
    if(i%4===2||door)bevel(164,17,12,end-15,panel,'#1b2422',metal);
    if([2,8,11,12,13,15,16].includes(i))transom(sash,i);
    else if(i%4===0){
      for(const x of [119,215])bevel(x,18,9,sash-18,panel,'#1b2422',metal);
      bevel(22,152,296,10,panel,'#1b2422',metal);
    }
    rect(22,sash+4,296,22,'rgba(18,19,24,.52)');
    bevel(20,sash,300,17,panel,'#171d21',metal);
    if(door){
      bevel(18,434,304,24,panel,'#261e1c','#9a8963');
      for(let j=0;j<2;j++){
        const x=26+j*148;
        bevel(x,476,139,168,panel,'#282522','#97856d');
        bevel(x+10,486,119,148,panel,'#282522','#97856d');
      }
      bevel(106,469,128,17,'#80623f','#221920','#cfab71');
      rect(115,474,108,5,'#241f21');
      bevel(282,425,18,42,'#b99b64','#282827','#d6bd82');
    }
    c.restore();
    const l=(u+5)/2048,r=(u+335)/2048,b=1-(v+675)/2048,t=1-(v+5)/2048;
    charts.push([[l,b],[r,b],[r,t],[l,t]]);
  }
  const map=new T.CanvasTexture(sheet);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;map.name='ruelle-menuiserie';
  const glass=new T.MeshStandardMaterial({name:'ruelle-sash',map,metalness:.13,roughness:.38,vertexColors:true});
  const warm=glass.clone();
  warm.name='ruelle-evening';warm.emissiveMap=map;warm.emissive.setHex(0xffc777);
  warm.emissiveIntensity=.13+1.74*(1-daylight);
  return {glass,warm,charts};
}

const axes={S:[0,1],E:[1,0],N:[0,-1],W:[-1,0]};

// The local positive X axis points right when looking at the facade.
function elevation({min:[x,,z],max:[X,,Z]},side,draw) {
  const [nx,nz]=axes[side],width=nx?Z-z:X-x;
  const ox=(x+X+nx*(X-x)-nz*width)/2,oz=(z+Z+nz*(Z-z)+nx*width)/2;
  const p=(u,v,t)=>[ox+u*nz+t*nx,v,oz-u*nx+t*nz];
  function box(material,u,v,t,w,h,d,shade=1){
    const a=p(u-w/2,v,t),b=p(u+w/2,v+h,t+d);
    draw.box(material,[Math.min(a[0],b[0]),v,Math.min(a[2],b[2])],
      [Math.max(a[0],b[0]),v+h,Math.max(a[2],b[2])],shade);
  }
  const quad=(u,v,t,w,h)=>[p(u-w/2,v,t),p(u+w/2,v,t),p(u+w/2,v+h,t),p(u-w/2,v+h,t)];
  const normal=[nx,0,nz];
  // Exposed faces only. The pickets die into the rails, dentils into
  // the fascia above and the front edges of the sashes into their jambs.
  function relief(mat,u,v,t,w,h,d,kind,shade=1){
    const a=quad(u,v,t,w,h),b=quad(u,v,t+d,w,h);
    draw.polygon(mat,b,normal,shade);
    if(kind==='picket')draw.polygon(mat,a,[-nx,0,-nz],shade);
    else{
      draw.polygon(mat,[a[0],a[1],b[1],b[0]],[0,-1,0],shade*.78);
      if(kind!=='dentil')draw.polygon(mat,[a[3],a[2],b[2],b[3]],[0,1,0],shade);
    }
    if(kind==='sash')return;
    draw.polygon(mat,[a[1],a[2],b[2],b[1]],[nz,0,-nx],shade);
    draw.polygon(mat,[a[0],a[3],b[3],b[0]],[-nz,0,nx],shade);
  }
  return {nx,nz,p,width,box,quad,normal,relief};
}

// Resolve shared party walls before adding windows, downspouts and galleries.
// An adjacent block occludes only the span actually touching this one.
function exposedSpans({nx,nz,width,p},blocks) {
  let spans=[[0,width]];
  const [ox,,oz]=p(0,0,.15);
  for(const {min:[x,,z],max:[X,,Z]} of blocks){
    if(nx?(ox<x||ox>X):(oz<z||oz>Z))continue;
    const u=(x-ox)*nz-(z-oz)*nx,v=(X-ox)*nz-(Z-oz)*nx;
    const a=Math.min(u,v),b=Math.max(u,v);
    spans=spans.flatMap(([l,r])=>a>=r||b<=l?[[l,r]]:[[l,Math.min(a,r)],[Math.max(l,b),r]]);
  }
  return spans.filter(([a,b])=>b-a>=1.83);
}

// The third-floor balconies overlook the playable wooden gallery below.
// Returns and ledger brackets are visible from the alley as well as the yard.
function balcony({draw,k,layout,note},{p,box,relief,normal},u,y,w,d,wood) {
  const trim=wood?k.wood:k.iron,edge=d-.062;
  box(wood?k.wood:k.darkStone,u,y-.152,0,w,.15,d);
  box(trim,u,y-.208,edge,w+.08,.194,.09);
  layout.rainFaces.push([p(u-w/2,y,0),p(u+w/2,y,0),p(u+w/2,y,d),p(u-w/2,y,d)]);
  for(const s of [-1,1]){
    const j=u+s*(w/2-.068);
    box(trim,j,y-.181,0,.11,.17,d);
    draw.beam(k.iron,p(j,y-.73,.032),p(j,y-.17,d*.73),.057);
    for(const t of [.095,edge])box(trim,j,y,t-.042,.085,1.01,.085);
    for(const h of [.09,.98])box(trim,j,y+h,0,.062,.067,d);
    for(let i=1;i<6;i++)relief(trim,j,y+.15,i*d/6,.034,.842,.034,'picket');
  }
  for(const h of [.09,.98])box(trim,u,y+h,edge-.032,w,.067,.064);
  const n=Math.round(w/(wood?.174:.145));
  for(let i=1;i<n;i++){
    const post=i%8===0,thickness=post?.069:wood?.047:.027;
    const center=u-w/2+i*w/n;
    relief(trim,center,y+.14,edge-thickness/2,thickness,.86,thickness,'picket');
    if(wood||i%3!==1||i>n-3)continue;
    // Brass bosses pin the diagonal straps onto the iron balusters.
    const x=center+w/n;
    for(const s of [-1,1]){
      const a=p(x,y+.224,edge+.012),b=p(x+.134*s,y+.562,edge+.017),c=p(x,y+.9,edge+.012);
      const step=q=>[q[0]+s*.031*normal[2],q[1],q[2]-s*.031*normal[0]];
      draw.polygon(trim,[a,b,step(b),step(a)],normal);
      draw.polygon(trim,[b,c,step(c),step(b)],normal);
    }
    const rim=[p(x-.052,y+.562,edge+.012),p(x,y+.476,edge+.012),
      p(x+.052,y+.562,edge+.012),p(x,y+.648,edge+.012)];
    for(let j=0;j<4;j++)draw.polygon(k.brass,[rim[j],rim[(j+1)%4],p(x,y+.562,edge+.051)],normal,.84);
  }
  note('upper-balcony');
}

function laundry({draw,k,note},{p,box,normal},u,y,w){
  const height=t=>y+1.81-.92*t*(1-t);
  const wire=t=>p(u+(t-.5)*w,height(t),1.86);
  for(const t of [0,1]){
    const a=u+(t-.5)*w;
    draw.beam(k.iron,p(a,y+.19,1.36),wire(t),.048);
    box(k.marble,a,height(t)-.043,1.81,.096,.087,.111);
  }
  for(let i=0;i<16;i++)draw.beam(k.iron,wire(i/16),wire((i+1)/16),.018);
  // Peg the top corners to the line. Pleats widen toward the free hems.
  const towels=[[.047,.136,.95,k.marble],[.228,.091,.55,k.ochre],[.351,.19,1.05,k.shutter],
    [.615,.123,.82,k.marble],[.78,.156,.62,k.wine]];
  for(const [start,span,h,cloth] of towels){
    function edge(i,f){
      const t=start+i/16*span,ripple=Math.sin(i*1.636+f+start);
      return p(u+w*(t-.5)+f*.092,height(t)+.032-h*f+.022*ripple*f,
        1.86+.19*f*f+.076*ripple*(.22+.78*f));
    }
    for(let i=0;i<16;i++)for(const [a,b] of [[0,.45],[.45,.903],[.903,.936],[.936,1]]){
      draw.polygon(cloth,[edge(i,a),edge(i+1,a),edge(i+1,b),edge(i,b)],normal,
        (a===.903?.42:.94)+.075*Math.cos(i*1.636));
    }
    for(const t of [start+.012,start+span-.012])
      box(k.wood,u+w*(t-.5),height(t)-.07,1.84,.044,.154,.078);
  }
  note('laundry');
}

function planter({draw,k,note},{p,box},u,y,d=1.4){
  const shift=d-1.4;
  const at=(mat,x,v,t,w,h,depth,shade)=>box(mat,x,v,t+shift,w,h,depth,shade);
  at(k.wood,u,y+.69,1.44,1.26,.25,.279,.74);
  at(k.tileEdge,u,y+.883,1.43,1.31,.067,.308);
  at(k.gravel,u,y+.939,1.461,1.203,.016,.231,.42);
  for(const s of [-1,1]){
    at(k.iron,u+s*.49,y+.654,1.29,.06,.052,.457);
    at(k.iron,u+s*.49,y+.692,1.731,.06,.213,.035);
  }
  // Small bunches of autumn foliage give a different silhouette to each
  // trailing plant, using the same mineral reds as the chimney pots.
  for(let j=0;j<8;j++){
    const x=u-.531+j*.149;
    for(let i=0;i<(shift?6:11);i++){
      const a=2.4*i+j,h=.21-.144*Math.cos(1.75*a);
      const dx=Math.cos(a),dz=Math.sin(a),d=.093+.083*Math.sin(i*3.2+j);
      const q=(t,w,b)=>p(x+dx*t*d-dz*w,y+.939+t*h+b,1.6+shift+dz*t*d+dx*w);
      const leaf=(i+j)%7===0?k.ochre:i%2?k.foliage:k.moss;
      for(const s of [-1,1]){
        draw.polygon(leaf,[q(0,0,0),q(.65,s*.052,.022),q(1,0,0),q(.65,0,.08)],
          [0,1,0],.81+.26*Math.cos(j+i));
      }
    }
  }
  note('balcony-planter');
}

// Recess the glazing inside a bevelled casing. Distant trim shares the
// plane of the glazing instead of using relief at every sash and sill.
function opening({k,draw,note},sheet,face,u,y,w,h,tile,detail,trim){
  const {box,quad,normal,nx,nz,relief,p}=face,door=tile>=12;
  const lit=tile>=9&&!door,offset=detail&&!door?.024:.044;
  const pane=quad(u,y,offset,w,h);
  draw.polygon(lit?sheet.warm:sheet.glass,pane,normal,1,sheet.charts[tile]);
  note(door?'front-door':'sash');
  const edge=quad(u,y-.073,detail?.108:offset,w+.148,h+.146),base=quad(u,y-.073,.001,w+.148,h+.146);
  const normals=[[0,-1,0],[nz,0,-nx],[0,1,0],[-nz,0,nx]];
  for(let i=0;i<4;i++){
    const j=(i+1)%4;
    draw.polygon(trim,[pane[i],pane[j],edge[j],edge[i]],normal,i===2?.42:.9);
    if(detail)draw.polygon(trim,[edge[i],edge[j],base[j],base[i]],normals[i],.71);
  }
  if(!detail)return;
  relief(k.limestone,u,y+h+.05,0,w+.31,.177,.127,'cap');
  relief(k.limestone,u,y-.106,0,w+.274,.108,.142,'cap',.91);
  const sash=y+h*(1-(door?128:tile%3===2?214:317)/670);
  relief(trim,u,sash-.021,offset,w+.024,.045,.045,'sash');
  if(door||tile%3===2){
    // Chamfered limestone key standing proud of the lintel.
    const v=y+h+.027;
    for(const s of [-1,1])draw.polygon(k.marble,[p(u+s*.09,v,.127),p(u+s*.142,v+.236,.127),
      p(u+s*.104,v+.221,.176),p(u+s*.062,v+.017,.176)],[s*nz,0,-s*nx],.87);
    draw.polygon(k.marble,[p(u-.062,v+.017,.176),p(u+.062,v+.017,.176),
      p(u+.104,v+.221,.176),p(u-.104,v+.221,.176)],normal);
    draw.polygon(k.marble,[p(u-.09,v,.127),p(u+.09,v,.127),p(u+.062,v+.017,.176),p(u-.062,v+.017,.176)],[0,-1,0],.71);
    draw.polygon(k.marble,[p(u-.142,v+.236,.127),p(u+.142,v+.236,.127),
      p(u+.104,v+.221,.176),p(u-.104,v+.221,.176)],[0,1,0]);
  }
  if(door){
    box(k.brass,u+w*.35,y+h*.34,.04,.055,.21,.035);
    box(k.brass,u+w*.35,y+h*.39,.073,.066,.066,.069);
  }
  if(door&&y<.5){
    box(k.iron,u+.805,y+1.18,.01,.274,.27,.124);
    box(k.iron,u+.805,y+1.451,.01,.29,.052,.13);
    box(k.brass,u+.805,y+1.31,.134,.132,.052,.006);
  }
}

// Raised tin fronts in three profiles. The parapet overlaps the coping;
// paired corbels run down the outermost brick piers between window bays.
function crown({draw,k,note},{p,normal,box},u,y,w,style){
  const finish=[k.stoneGreen,k.iron,k.wine][style];
  const crest=Math.min(w*.3,1.94);
  box(finish,u,y-.012,.075,w,.279,.132);
  box(k.limestone,u,y+.248,.037,w+.04,.081,.238);
  box(finish,u,y+.313,.006,w+.083,.053,.31);
  box(k.brass,u,y+.102,.206,w,.028,.018,.73);
  for(const s of [-1,1]){
    const x=u+s*(w*.5-.23);
    box(finish,x,y-.54,.149,.244,1.04,.167);
    box(k.limestone,x,y+.476,.095,.328,.08,.249);
    box(k.marble,x,y-.49,.309,.154,.346,.031,.75);
    box(k.brass,x,y+.021,.315,.13,.148,.026);
  }
  if(style===1){
    box(finish,u,y+.31,.014,crest*1.61,.421,.253);
    box(k.marble,u,y+.709,-.025,crest*1.69,.11,.343);
    box(finish,u,y+.818,-.054,crest*1.74,.058,.407);
    for(const s of [-1,1])box(k.limestone,u+s*crest*.51,y+.472,.263,crest*.46,.117,.042,.92);
  }else{
    // Apex and eaves have solid returns, visible from the facing gallery.
    const peak=style===0?.98:.82;
    const gable=(x,t)=>p(u+x*crest,y+(x?.314:peak),t);
    for(const t of [.012,.254])draw.polygon(finish,[gable(-1,t),gable(0,t),gable(1,t)],
      t>.1?normal:normal.map(n=>-n));
    for(const s of [-1,1]){
      draw.polygon(finish,[gable(0,.012),gable(0,.254),gable(s,.254),gable(s,.012)],[0,1,0]);
      draw.beam(k.limestone,gable(s,.192),gable(0,.192),.289,.109);
    }
  }
  box(finish,u,y+.427,.248,.164,.176,.029);
  for(const [r,t,mat] of [[.13,.28,k.brass],[.083,.286,k.iron]])
    draw.polygon(mat,[p(u-r,y+.517,t),p(u,y+.517+r,t),p(u+r,y+.517,t),p(u,y+.517-r,t)],normal);
  note('pressed-tin-crown');
}

// Narrow planter boxes attach below the bridge sills. The vines
// trail down the masonry only, leaving the open sightlines over Mid.
function greenAlley({cub,draw,k,note}){
  for(const s of [-1,1]){
    const z=s<0?44:50,center=s<0?47.05:50.63;
    const at=(m,x,y,t,w,h,d)=>cub(m,x,y,z+s*t,w,h,d);
    for(const y of [4.267,5.043])at(k.brass,center,y,.224,3.87,.036,.024);
    for(const a of [-1,1]){
      const x=center+a*1.91;
      at(k.brass,x,4.273,.224,.035,.779,.025);
      const post=center+a*1.51;
      at(k.iron,post,5.093,.18,.065,.45,.34);
      at(k.iron,post,5.411,.442,.078,.132,.28);
      at(k.lantern,post,5.357,.525,.224,.061,.21);
      at(k.iron,post,5.415,.524,.286,.091,.285);
    }
    for(const x of s<0?[41.5,50.5]:[40.5,55.5]){
      at(k.stoneGreen,x,3.873,.229,2.824,.29,.347);
      at(k.iron,x,4.118,.227,2.918,.057,.381);
      at(k.gravel,x,4.171,.233,2.748,.013,.275);
      for(const a of [-1,1]){
        at(k.iron,x+a*1.04,3.814,.232,.081,.078,.464);
        at(k.iron,x+a*1.04,3.863,.442,.081,.286,.059);
      }
      for(let i=0;i<17;i++){
        const u=x+(i-8)*.155,length=.28+.41*Math.cos(2.91*i+x)**2;
        const tip=t=>[u+.073*Math.sin(8*t+i),4.194-t*length,z+s*(.456+.037*Math.sin(3*t+i))];
        draw.beam(k.wood,[u,4.178,z+s*.27],tip(0),.02);
        for(let n=0;n<4;n++){
          const strip=(j,a)=>{const v=tip(j/4);v[0]+=a;return v;};
          draw.polygon(k.wood,[strip(n,-.008),strip(n,.008),strip(n+1,.008),strip(n+1,-.008)],[0,0,s]);
        }
        for(let j=0;j<7;j++){
          const [X,Y,Z]=tip(j/7),r=.108+.032*Math.sin(7*i+j),side=j%2?-1:1;
          const p=(a,b,h)=>[X+side*r*(a+b*.3),Y+r*(b-.79*a),Z+s*h*r];
          const leaf=(i+j)%7===0?k.wine:i%4?k.foliage:k.moss;
          draw.polygon(leaf,[p(0,0,0),p(.42,.73,.21),p(1.18,0,.38),p(.46,-.62,.27)],[0,0,s],.82+.55*Math.sin(3*i+j)**2);
        }
      }
      note('bridge-planter');
    }
  }
}

function roof({k,cub,lathe},block,i) {
  const {min:[x,,z],max:[X,y,Z],material}=block;
  const w=X-x,d=Z-z,cx=(X+x)/2,cz=(Z+z)/2;
  cub(k.gravel,cx,y-.022,cz,w,.041,d,.78);
  // The low service wing is the support for the playable upper corridor.
  // Keep vents, parapets and chimneys out of its floor.
  if(block.id==='east-link')return;
  for(const side of [-1,1]){
    cub(k.limestone,cx,y,z+d*(1+side)/2-side*.104,w+.108,.185,.256,.75);
    cub(k.iron,cx,y+.178,z+d*(1+side)/2-side*.104,w+.16,.046,.294);
    cub(k.limestone,x+w*(1+side)/2-side*.104,y,cz,.256,.185,d-.48,.75);
    cub(k.iron,x+w*(1+side)/2-side*.104,y+.178,cz,.294,.046,d-.505);
  }
  if(w<3||d<3)return;
  const n=Math.ceil(Math.max(w,d)/10);
  for(let j=0;j<n;j++){
    const f=(j+.5)/n,px=cx+(w>=d?w*(f-.5):0),pz=cz+(w<d?d*(f-.5):0);
    const a=px-.22*Math.min(6,w),b=pz-.21*Math.min(6,d);
    const height=.97+.166*Math.cos(j+i*7);
    cub(k[material],a,y,b,.77,height,.52,.9);
    cub(k.iron,a,y,b,.91,.143,.66);
    cub(k.limestone,a,y+height,b,.936,.103,.65);
    for(const s of [-1,1]){
      cub(k.shadow,a+s*.17,y+height+.103,b,.258,.036,.28);
      cub(k.tileEdge,a+s*.17,y+height+.105,b,.245,.028,.274);
    }
    const m=px+.23*Math.min(6,w),l=pz+.17*Math.min(6,d);
    if((j+i)%3===0){
      lathe(k.iron,m,y,l,[[.28,0],[.28,.08],[.12,.12],[.12,.64],[.24,.67],[.08,.76]],8);
    }else{
      cub(k.iron,m,y,l,.949,.148,1.03);
      cub(k.marble,m,y+.148,l,.767,.59,.89,.66);
      cub(k.iron,m,y+.274,l+.45,.544,.33,.024);
      for(let row=0;row<4;row++)cub(k.marble,m,y+.314+.078*row,l+.477,.562,.027,.062,.48);
      cub(k.darkStone,m,y+.738,l,.856,.057,.98);
    }
  }
}

// Continue the four cross streets beyond the edge of play. These houses
// share their glass and trim with the yard, but only the street elevation
// gets a window rhythm. The telephone wires never cross playable space.
function neighbourhood(api,sheet) {
  const {k,draw,note}=api,trees=[];
  const brick=[k.redBrick,k.ochreBrick,k.redBrick,k.sageBrick,k.redBrick];
  const corners=[[8,6,92,6,'N'],[8,96,92,96,'S'],[8,-7,8,109,'W'],[92,-7,92,109,'E']];
  for(const [i,[x,z,X,Z,side]] of corners.entries()){
    const {p,width,box}=elevation({min:[x,0,z],max:[X,0,Z]},side,draw);
    box(k.asphalt,width*.5,-.31,0,width,.25,13);
    for(const edge of [0,10.3])box(k.flagstone,width*.5,-.27,edge,width,.27,2.7);
    for(let j=0;j<width-3;j+=6)box(k.marble,j+1.6,-.059,6.44,3,.014,.127,.84);
    const houses=Math.round(width/7.5),bay=width/houses;
    for(let j=0;j<houses;j++){
      const center=bay*(j+.5),s=i*5+j,h=(s%7===1?7:10.31)+.44*Math.sin(4.2*s);
      const a=p(center-bay/2,0,13),b=p(center+bay/2,h,26);
      const block={min:[Math.min(a[0],b[0]),0,Math.min(a[2],b[2])],
        max:[Math.max(a[0],b[0]),h,Math.max(a[2],b[2])]};
      const face=elevation(block,['S','N','E','W'][i],draw);
      box(brick[s%5],center,-.04,13,bay,h+.04,13,.94);
      box(k.darkStone,center,0,12.92,bay,.35,13.16);
      box(k.gravel,center,h,13,bay,.036,13,.8);
      box(k.limestone,center,h-.25,12.78,bay,.389,.42);
      box(k.iron,center,h+.11,12.76,bay,.086,.48);
      box(k.darkStone,center-1.94,h,17,.9,.88,.58);
      box(k.marble,center-1.94,h+.88,17,1,.114,.68,.67);
      for(let floor=0;floor<h/3.4-.5;floor++)for(let col=0;col<3;col++){
        const u=bay/2+(col-1)*2.06,y=floor*3.29;
        const door=col===1&&!floor;
        opening(api,sheet,face,u,y+(door?.12:.79),1.062,door?2.24:1.7,
          door?12+s%6:(5*s+col+floor*9)%12,false,k.marble);
      }
      if(j%4!==1){
        const [tx,,tz]=p(center,0,1.65);
        trees.push({x:tx,y:0,z:tz,h:9.57+1.78*Math.sin(s*1.26)});
      }
      note('neighbour');
    }
    const spans=Math.round((width-4)/23),spacing=(width-4)/spans;
    for(let j=0;j<=spans;j++){
      const u=2+j*spacing;
      box(k.wood,u,0,10.94,.224,9.23,.224,.72);
      box(k.iron,u,8.66,10.03,.128,.147,2.064);
      for(const t of [10.16,10.59,11.79]){
        box(k.marble,u,8.812,t-.062,.12,.194,.124,.75);
        if(j===spans)continue;
        const curve=q=>p(u+q*spacing,9.004-3.45*q*(1-q),t);
        for(let a=0;a<12;a++)draw.beam(k.iron,curve(a/12),curve((a+1)/12),.026);
      }
    }
  }
  return trees;
}

export function plateau(api) {
  const {layout,k,sign,draw,windowSheet:sheet}=api;
  let state=3910;
  const random=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
  const frames=[k.marble,k.shutter,k.darkStone,k.wood];
  const neighbours=layout.blocks.concat(layout.walls.filter(w=>w.id.startsWith('dep-')||w.id==='stair-left'));
  const tallProps=layout.props.filter(p=>p.kind==='tree'||p.kind==='lamp');
  greenAlley(api);
  for(const [id,block] of layout.blocks.entries()){
    const {min:[,bottom],max:[,top],front}=block;
    const height=top-bottom;
    const storeys=Math.max(1,Math.round(height/3.4));
    const gallery=block.id.startsWith('yard-');
    roof(api,block,id);
    for(const side of Object.keys(axes)){
      // These solid returns flank stair wells. No sash, rainleader or
      // cornice should protrude into the descent or the interior flight.
      if((side==='E'&&['east-link','alley-end'].includes(block.id))||
          (side==='W'&&block.id==='alley-end-east'))continue;
      const primary=front.includes(side);
      const yard=gallery&&((block.max[2]===24&&side==='S')||(block.min[0]===36&&side==='W'));
      const face=elevation(block,side,draw),{nx,nz,p,box,relief}=face;
      let previousPane=-1;
      for(const [left,right] of exposedSpans(face,neighbours)){
        const count=yard?1:Math.max(1,Math.round((right-left)/(primary?7.38:9.4)));
        const length=(right-left)/count,cols=Math.max(1,Math.floor(length/(primary?1.91:2.93)));
        const step=length/cols,pitch=yard?3.4:height/storeys;
        for(let b=0;b<count;b++){
          const l=left+length*b,u=l+length*.5;
          const trim=frames[Math.floor(random()*frames.length)];
          const doorway=primary&&cols>=2?Math.min(cols-2,Math.floor((cols-1)*.5+random()*.9)):-1;
          const paint=Math.floor(random()*6);
          const paneWidth=Math.min(step-.69,1.01+random()*.23);
          const width=length-.02;
          const cornice=(id+b)%2?k.limestone:k.iron;
          box(cornice,u,top-.265,.005,width,.252,.172);
          if(primary){
            box(k.marble,u,top-.328,.01,width,.065,.125,.74);
            box(cornice,u,top-.087,.16,width+.02,.105,.136);
            if(width>5.3&&height>6&&(yard||(id+b)%3!==1))
              crown(api,face,u,top,width-.068,(id+b)%3);
            if((b+id)%3!==0){
              const dents=Math.round(length/.332);
              for(let i=0;i<dents;i++)relief(cornice,l+(i+.5)*length/dents,top-.229,.164,.133,.168,.082,'dentil');
            }
            if(storeys>1&&width>4.2){
              const belt=bottom+pitch-.154;
              relief(k.darkStone,u,belt-.051,0,width,.057,.031,'cap');
              relief(k.limestone,u,belt,0,width,.106,.053,'cap',.79);
            }
            // Metal rainleader strapped to the masonry on the party line.
            box(k.iron,l+.164,bottom+.21,.043,.096,height-.46,.092);
            for(let k0=1;k0<height-.45;k0+=2.74)box(k.iron,l+.164,bottom+k0,.003,.169,.048,.139);
          }
          // Keep the street galleries clear of lamps and maple trunks.
          const doorAxis=l+(doorway+.5)*step;
          const balconyWidth=Math.min(2.94,step*1.57,2*(doorAxis-l)-.35);
          const [x,,z]=p(doorAxis,0,0);
          const unobstructed=tallProps.every(prop=>{
            const dx=prop.x-x,dz=prop.z-z,depth=dx*nx+dz*nz;
            return depth<0||depth>1.84||Math.abs(dx*nz-dz*nx)>balconyWidth/2+.62;
          });
          for(let floor=0;floor<storeys;floor++){
            const y=bottom+pitch*floor;
            if(y+2.66>=top-.34)continue;
            const addBalcony=floor>0&&!yard&&primary&&doorway>=0&&length>4.2&&(id+b)%3!==2&&unobstructed;
            if(yard&&floor===2){
              balcony(api,face,u,y,width-.63,1.4,true);
              if(['yard-0','yard-4'].includes(block.id))laundry(api,face,u,y,width-.976);
              else for(const s of [-1,1])planter(api,face,u+s*width*.244,y);
            }
            if(addBalcony){
              balcony(api,face,doorAxis,y,balconyWidth,1.115,false);
              if((id+floor+b)%3===1&&balconyWidth>2.2)
                planter(api,face,doorAxis+(id%2?.289:-.289),y,1.115);
            }
            for(let i=0;i<cols;i++){
              const center=l+(i+.5)*step;
              const door=i===doorway&&(!floor||yard||addBalcony);
              if(door){
                opening(api,sheet,face,center,y+.118,1.024,2.31,12+paint,true,trim);
                if(yard&&!floor){
                  const point=p(center+.808,y+1.79,.035);
                  box(k.iron,center+.808,y+1.692,.002,.372,.198,.029);
                  sign(String(4251+Number(block.id.split('-')[1])*6),...point,.34,.173,Math.atan2(nx,nz),'#1f3836','#ffe5ae');
                }
              }else{
                // Avoid two identical sets of drapes side by side without
                // changing the lit rooms or consuming extra layout draws.
                let style=random()<.2?9+Math.floor(random()*3):Math.floor(random()*9);
                if(style===previousPane)style=style>=9?9+(style+1)%3:(style+5)%9;
                previousPane=style;
                opening(api,sheet,face,center,y+.734,paneWidth,1.71,style,primary||!floor,trim);
              }
            }
          }
        }
      }
    }
  }
  return streetMaples(api,neighbourhood(api,sheet));
}
