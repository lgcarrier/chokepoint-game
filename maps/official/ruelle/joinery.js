const up=[0,1,0],south=[0,0,1];
const lift=([x,y,z],h)=>[x,y+h,z];
const level=([x,,z],y)=>[x,y,z];
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);

// Continuous helical handrail follows the capsule support, while the nosings
// straddle that line. The storefront spiral and alley spiral share this jig.
function stair({k,draw,cub,paint,lamp}, {id,cuts,surface}){
  const {polygon,beam}=draw,iron=surface==='metal',cellar=surface==='cellar';
  const inside=id==='interior',m=cellar?k.cellar:iron?k.iron:k.wood;
  const edge=iron?k.pipe:cellar?paint('#d0af69'):k.cedar;
  const end=cuts.at(-1),height=end[0][1]/(cuts.length-1);
  for(let i=1;i<cuts.length;i++){
    const [a,b]=cuts[i-1],[c,d]=cuts[i];
    const y=(a[1]+c[1])/2,A=level(a,y),B=level(b,y),C=level(c,y),D=level(d,y);
    const step=cellar?[C,D]:[A,B];
    polygon(m,[A,B,D,C],up,.86+.12*(i%2));
    const rise=cellar?south:[a[0]-c[0],0,a[2]-c[2]];
    polygon(m,[...step,lift(step[1],-Math.abs(height)),lift(step[0],-Math.abs(height))],rise,.72);
    beam(edge,...step,.039,.021);
    if(iron){
      for(let j=1;j<5;j++){
        const l=mix(A,C,j/5),r=mix(B,D,j/5);
        beam(k.shadow,l,r,.026,.02);
      }
      beam(k.iron,lift(A,-.103),lift(B,-.103),.071,.12);
    }
    for(const [p,q,s] of [[a,c,-1],[b,d,1]]){
      if(!cellar&&!inside){
        const n=[s*(b[0]-a[0]),0,s*(b[2]-a[2])];
        const start=level(p,y),stop=level(q,y);
        // Recess the locked storage screen behind the iron spandrels.
        // Leave the tread edges and the fitted cross braces in silhouette.
        const inset=iron?.064:0,scale=inset/Math.hypot(n[0],n[2]);
        const back=([x,y,z])=>[x-scale*n[0],y,z-scale*n[2]];
        const panels=iron?paint('#607776'):k.wood;
        polygon(panels,[level(p,0),level(q,0),stop,start].map(back),n,.63+.21*(i%2));
        beam(m,lift(p,-.133),lift(q,-.133),.115,.19);
        if(iron){
          beam(k.iron,level(p,.005),start,.048);
          beam(k.iron,level(p,.035),level(q,.035),.074,.079);
          if(i>4){
            beam(k.iron,level(p,.118),level(q,.118),.055);
            beam(k.iron,level(p,.133),lift(q,-.26),.034);
          }
        }
      }
      if(cellar||inside){
        const inset=([x,y,z],h)=>[x-s*.085,y+h,z];
        beam(cellar?k.iron:k.wood,inset(p,.93),inset(q,.93),.066);
        if(i%4===0)beam(k.iron,inset(p,.905),lift(p,.798),.042);
        continue;
      }
      const rail=iron?k.iron:k.wood;
      for(const h of [.19,.92,1.012])beam(rail,lift(p,h),lift(q,h),.052,h===1.012?.073:.042);
      const divisions=iron&&s<0?1:3;
      for(let j=0;j<divisions;j++){
        const a=mix(p,q,(j+.5)/divisions),post=i%4===0&&j===1;
        beam(rail,level(a,y),lift(a,1.01),post?.075:iron?.022:.049);
        if(post||iron&&j===0){
          beam(iron?k.brass:k.cedar,lift(a,.53),lift(a,.61),post?.102:.042);
          beam(rail,level(a,y),level(a,y+.062),post?.12:.055);
        }
      }
      if(iron&&s===1&&i%2){
        for(let j=0;j<8;j++){
          const curl=t=>lift(mix(p,q,.5+Math.cos(t)*.28),.57+.22*Math.sin(t));
          beam(k.iron,curl(j*Math.PI/4),curl((j+1)*Math.PI/4),.019);
        }
      }
    }
  }
  if(!cellar){
    const [a,b]=end;
    polygon(iron?paint('#48615b'):k.wood,[a,b,level(b,0),level(a,0)],iron?[-1,0,0]:[0,0,-1],.75);
    if(iron){
      for(const [x,y,z] of [cuts[0][1],a]){
        cub(k.iron,x,y+1.1,z,.073,.9,.073);
        cub(k.brass,x,y+1.855,z,.118,.085,.118);
        lamp([x,y+2.17,z]);
      }
      for(let j=0;j<=12;j++){
        const p=mix(a,b,j/12);
        beam(m,level(p,.02),lift(p,-.16),j%6===0?.104:.044);
      }
      for(const h of [.13,1.24,2.4,3.21])beam(m,level(a,h),level(b,h),.106);
      for(let i=0;i<2;i++)for(const side of [0,1]){
        const p=mix(a,b,(i+side)/2),q=mix(a,b,(i+1-side)/2);
        beam(m,level(p,.155),level(q,2.39),.054);
      }
    }
    for(const p of [...cuts[0],...end]){
      cub(m,p[0],p[1],p[2],.112,1.09,.112);
      cub(edge,p[0],p[1]+1.086,p[2],.142,.051,.142);
    }
  }
}

function balcony({layout,k,draw,cub,lamp,lathe}){
  const {beam}=draw;
  for(const {x,z,X,Z,y} of layout.rails){
    const length=Math.hypot(X-x,Z-z),wood=y===3.4&&X<=36;
    const at=(t,v)=>[x+(X-x)*t,y+v,z+(Z-z)*t];
    const mat=wood?k.wood:k.iron,n=Math.ceil(length/1.6);
    for(let i=0;i<=n;i++){
      const [a,b,c]=at(i/n,0);
      cub(mat,a,b,c,.1,1.118,.1);
      cub(wood?k.cedar:k.iron,a,b+1.1,c,.138,.052,.138);
      cub(mat,a,b,c,.147,.092,.147);
    }
    for(let i=0;i<n*8;i++){
      const t=(i+.5)/(n*8);
      beam(mat,at(t,.109),at(t,.995),wood?.051:.026);
      if(!wood&&i%2)beam(mat,at(t,.46),at(t,.58),.049);
    }
    for(const h of [.114,.94,1.025])beam(wood&&h===1.025?k.cedar:mat,at(0,h),at(1,h),wood?.1:.055,.062);
  }
  const posts=[];
  for(const x of [8.36,11,14.2,18.6,23,27.6,32.84])posts.push([x,27.03,1,0]);
  for(const z of [30.4,34,37.8,40.5,45.3,49.5])posts.push([33,z,0,1]);
  for(const [x,z,dx,dz] of posts){
    cub(k.wood,x,0,z,.165,3.14,.165);
    cub(k.darkStone,x,0,z,.25,.35,.25);
    cub(k.iron,x,.001,z,.289,.055,.289);
    for(const s of [-1,1])beam(k.wood,[x,2.54,z],[x+s*dx*.57,3.11,z+s*dz*.57],.108);
    for(const h of [.35,2.48,3.02])cub(k.iron,x,h,z,.186,.043,.186);
  }
  // The long fascia is cut along the grain, including its return.
  for(const [x,z,X,Z] of [[8,27.2,32.8,27.2],[32.8,27.2,32.8,49.8]]){
    beam(k.cedar,[x,3.26,z],[X,3.26,Z],.083,.232);
    const point=(u,y)=>[x+(X===x?-.048:u),y,z+(z===Z?.048:u)];
    const len=Math.hypot(X-x,Z-z);
    draw.polygon(k.cedar,[point(0,3.144),point(len,3.144),point(len,3.376),point(0,3.376)],
      X===x?[-1,0,0]:[0,0,1],1,[[0,0],[0,len],[.232,len],[.232,0]]);
    for(let i=0;i<Math.hypot(X-x,Z-z);i+=.59){
      const a=X===x?x:x+i,b=z===Z?z:z+i;
      cub(k.wood,a+(X===x?1.61:0),3.015,b-(z===Z?1.61:0),X===x?3.19:.083,.136,X===x?.083:3.19,.77);
    }
  }
  // Colour the bay divisions, tying each section to its own triplex.
  for(const [x,X,trim] of [[8,15,k.wine],[15,22,k.cedar],[22,28,k.shutter]]){
    cub(trim,(x+X)/2,3.13,27.26,X-x-.1,.233,.088);
    cub(trim,X-.08,3.4,27.21,.173,1.14,.171);
    cub(k.marble,X-.08,4.535,27.21,.193,.054,.193);
  }
  // Two spans of small opal lamps from the masonry to the west fence.
  for(const z of [32,40]){
    for(const x of [8.16,32.93]){
      cub(k.iron,x,x<9?2.52:3.41,z,.08,x<9?3.51:2.62,.08);
      cub(k.brass,x,5.94,z,.114,.101,.114);
    }
    const knot=t=>[8.16+24.77*t,5.97-3.6*t*(1-t),z];
    for(let i=1;i<=19;i++){
      const end=knot(i/19),[x,y]=end;
      beam(k.iron,knot((i-1)/19),end,.017);
      if(i===19)continue;
      cub(k.iron,x,y-.132,z,.044,.14,.044);
      lathe(k.lantern,x,y-.238,z,[[.001,0],[.047,.02],[.056,.064],[.024,.116]],7);
    }
  }
  for(const [x,z] of [[16.4,26.42],[26.8,26.44],[33.7,33.3],[33.7,46.1]])lamp([x,2.79,z]);
}

// Cedar board-and-batten, exposed eaves, folded zinc and strap hinges.
function outbuilding({k,draw,cub,layout},wall){
  const {min:[x,,z],max:[X,h,Z]}=wall,{beam,polygon}=draw;
  const cx=(x+X)/2,cz=(z+Z)/2,w=X-x,d=Z-z;
  const casing=cx<15||cx>42&&cx<50?k.shutter:cx>50?k.wine:k.cedar;
  const stain=cx<15||cx>50?k.wood:k.cedar;
  for(const side of [-1,1]){
    const end=cz+side*d/2;
    polygon(k.wood,[[x,h,end],[cx,h+.7,end],[X,h,end]],[0,0,side]);
    const high=[cx,h+.74,z-.22],low=[cx+side*(w/2+.24),h-.014,z-.22];
    const span=([x,y])=>[x,y,Z+.22],top=[high,low,span(low),span(high)];
    polygon(k.iron,top,up);layout.rainFaces.push(top);
    for(let i=0;i<=8;i++){
      const a=mix(high,low,i/8);
      beam(k.shadow,a,span(a),.055,.045);
    }
    beam(casing,low,high,.144,.121);beam(casing,span(low),span(high),.144,.121);
    beam(casing,low,span(low),.151,.137);
    beam(k.iron,lift(low,.06),lift(span(low),.06),.16,.047);
    // Folded ridge flashing. Close the eave underside so the roof does
    // not disappear when approaching from the lower side of the yard.
    polygon(k.wood,top.map(p=>lift(p,-.05)),[0,-1,0],.64);
    if(side>0)beam(k.pipe,lift(high,.018),lift(span(high),.018),.152,.061);
    const sx=cx+side*w/2;
    for(let j=0;j<Math.round(d/.22);j++)cub(k.cedar,sx,.36,z+.102+.22*j,.061,h-.365,.056,.67);
    for(let j=0;j<=Math.floor(w/.228);j++)cub(k.cedar,x+.064+j*.228,.36,end,.054,h-.36,.058,.75);
    for(const s of [-1,1]){
      cub(casing,sx,.35,cz+s*d/2,.135,h-.35,.135);
      beam(k.wood,[sx,h-.39,cz+s*d/2],[sx+side*.221,h-.061,cz+s*d/2],.062);
    }
    for(const y of [.35,h-.161])cub(stain,sx,y,cz,.09,.133,d-.1,.83);
    for(const s of [-1,1]){
      const u=cx+.519*s;
      cub(k.wood,u,.031,end+side*.071,1.024,2.106,.069,.71);
      for(let i=0;i<6;i++)cub(stain,u-.433+.173*i,.047,end+side*.112,.162,2.07,.029,.8+.15*Math.cos(i*8));
      beam(casing,[u-.433*s,.36,end+side*.142],[u+.433*s,1.909,end+side*.142],.052,.112);
      for(const y of [.265,1.86]){
        cub(casing,u,y,end+side*.146,1,.143,.05);
        cub(k.iron,u+s*.31,y+.022,end+side*.179,.419,.085,.023);
        cub(k.iron,u+s*.512,y-.015,end+side*.182,.062,.158,.044);
        for(const dx of [.161,.418])cub(k.pipe,u+s*dx,y+.05,end+side*.193,.027,.027,.018);
      }
      cub(k.iron,u-s*.401,.979,end+side*.135,.086,.234,.028);
      for(const y of [1.012,1.16])cub(k.pipe,u-s*.401,y,end+side*.173,.033,.025,.068);
      cub(k.iron,u-s*.401,1.012,end+side*.205,.032,.174,.033);
      cub(casing,cx+s*1.093,0,end+side*.083,.119,2.18,.164);
      cub(k.iron,cx+s*1.093,.11,end+side*.084,.124,.078,.176);
      beam(k.cedar,[cx+s*.45,2.419,end+side*.06],[cx+s*.23,2.971,end+side*.06],.074,.067);
    }
    cub(k.iron,cx,.872,end+side*.146,.195,.051,.047);
    cub(k.brass,cx,.805,end+side*.179,.092,.083,.041);
    cub(casing,cx,2.15,end+side*.08,2.34,.147,.17);
    cub(k.iron,cx,2.289,end+side*.1,2.44,.042,.225);
    cub(k.cedar,cx,2.41,end+side*.061,1.057,.076,.143);
    for(let j=0;j<5;j++){
      cub(k.shadow,cx,2.492+j*.09,end+side*.03,.8-j*.072,.089,.05);
      cub(casing,cx,2.546+j*.09,end+side*.077,.8-j*.072,.034,.079);
    }
  }
}

function palisade({k,cub,draw}, {min:[x,,z],max:[X,h,Z]}){
  const along=X-x>Z-z,w=X-x,d=Z-z,len=along?w:d;
  const at=(m,u,y,H,b,t,tone)=>cub(m,x+(along?u:w/2),y,z+(along?d/2:u),along?b:t,H,along?t:b,tone);
  const n=Math.ceil(len/.202),depth=Math.min(w,d);
  // The wall itself seals the gaps. Only the grain faces are exposed
  // between the stone plinth and continuous cap, even above the gate.
  const point=(u,y,v)=>[x+(along?u:w/2+v),y,z+(along?d/2+v:u)];
  for(let i=0;i<n;i++){
    const lo=i*len/n+.004,hi=(i+1)*len/n-.004,r=Math.sin(i*4.45+x+z);
    for(const s of [-1,1]){
      const q=(u,y)=>point(u,y,s*(depth/2+.009));
      draw.polygon(i%4?k.cedar:k.wood,[q(lo,.35),q(hi,.35),q(hi,h),q(lo,h)],
        along?[0,0,s]:[s,0,0],.71+.19*r);
    }
  }
  at(k.wood,len/2,h-.051,.066,len,depth+.058,.89);
  at(k.cedar,len/2,h+.012,.031,len,depth+.084,.97);
  const posts=Math.ceil(len/2.62);
  for(let i=0;i<=posts;i++){
    const a=.06+i*(len-.12)/posts;
    at(k.wood,a,.02,h+.094,.155,depth+.076,.76);
    at(k.iron,a,h+.114,.071,.182,depth+.097);
    if(len<20||x<9&&z+a>24&&z+a<48){
      at(k.iron,a,.11,.221,.163,depth+.09);
      at(k.wood,a,h+.061,.045,.177,depth+.095,.8);
      for(const y of [.464,h-.282])at(k.pipe,a,y,.032,.032,depth+.092);
    }
  }
  for(const y of [.43,h-.32])at(k.wood,len/2,y,.103,len,depth+.056,.91);
}

export function joinery(api){
  balcony(api);
  for(const r of api.layout.ramps)stair(api,r);
  for(const w of api.layout.walls){
    if(w.material==='shed')outbuilding(api,w);
    if(w.material==='fence')palisade(api,w);
  }
}
