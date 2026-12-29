import {passageGraphics,windowRime} from './passage-graphics.js';

// Express the bridge as a glazed steel Warren truss, including its
// soffit. The lights and riveted frames read from the snow below too.
export function bridge(l,k,{box,beam,face:quad},T){
  const {plate,print}=passageGraphics(T,k,quad);
  windowRime(T,quad);
  for(const s of [-1,1]){
    const z=35+s*1.78;
    box(k.dark,36,4.01,z-.17,64,4.43,z+.17);
    box(k.steel,36,4.39,z-.21,64,4.55,z+.21);
    box(k.hull,36,7.32,z-.14,64,7.95,z+.14);
    box(k.snow,36,7.89,z-.23,64,8.09,z+.23);
    const face=z+s*.14;
    for(let j=0;j<=14;j++){
      const x=36+j*2;
      beam(k.dark,[x,4.48,z],[x,7.51,z],.099);
      box(k.steel,x-.062,4.56,z-.115,x+.062,7.47,z+.115);
      if(j===14)break;
      const left=j%2===0?4.94:7.37,right=j%2===0?7.37:4.94;
      beam(k.steel,[x,left,face],[x+2,right,face],.065,.069);
      for(const y of [4.89,7.33]){
        box(k.hull,x-.154,y-.13,face-.087,x+.154,y+.13,face+.087);
        for(const a of [-.093,.093])beam(k.steel,[x+a,y,face],[x+a,y,face+s*.105],.026,.026,6);
      }
      if(s<0&&j%2===0)beam(k.dark,[x,7.38,33.24],[x,7.38,36.76],.092);
    }
    const inside=z-s*.18;
    for(const y of [5.06,5.46])beam(y>5.1?k.steel:k.hull,[36,y,inside],[64,y,inside],.041,.041,8);
    beam(k.glow,[36,7.3,inside],[64,7.3,inside],.027,.026);
    beam(k.ice,[36,4.93,inside],[64,4.93,inside],.018,.018);
    box(k.yellow,36.2,4.511,inside-s*.23,63.8,4.525,inside-s*.12);
    // Defroster channels behind the painted safety lines, clamp shoes
    // under each rail and a cable ladder under each edge of the roof.
    const at=(x,y,d)=>[x,y,35+s*d];
    for(const [mat,d,y,r,h] of [[k.hull,1.04,7.5,.153,.064],[k.dark,1.04,7.43,.119,.014],
      [k.ice,.99,7.416,.023,.017],[k.steel,1.08,7.416,.029,.019]])
      beam(mat,at(36.25,y,d),at(63.75,y,d),r,h);
    for(let x=37;x<64;x+=2){
      const grate=(u,d)=>at(x+u,4.509,d);
      print('grille',[grate(-.92,1.132),grate(.92,1.132),grate(.92,1.343),grate(-.92,1.343)],[0,1,0]);
      if(x===37)continue;
      const p=(y,d)=>at(x-1,y,d);
      beam(k.hull,p(5.4,1.59),p(5.4,1.718),.043,.056);
      beam(k.steel,p(5.06,1.61),p(5.38,1.61),.036,.036);
      beam(k.dark,p(5.06,1.609),p(5.19,1.609),.067,.056);
      beam(k.hull,p(7.27,1.31),p(7.49,1.31),.428,.082);
      beam(k.steel,p(6.963,1.697),p(7.45,1.153),.046,.04);
      beam(k.white,p(6.895,1.667),p(6.985,1.667),.074,.068);
      const band=x<51?k.ice:k.orange;
      beam(band,p(5.195,1.61),p(5.27,1.61),.044,.042);
      beam(band,p(6.81,1.678),p(6.878,1.678),.066,.063);
      beam(k.glow,p(4.61,1.642),p(4.775,1.642),.043,.044);
    }
    for(const x of [40,60]){
      const at=(a,y)=>[x+a,y,z-s*.36];
      beam(k.dark,at(0,3.04),[x,4.04,35-s*.36],.069);
      for(const f of [-1,1]){
        beam(k.steel,at(0,2.79),at(f*1.25,4.04),.092);
      }
    }
  }
  // Recessed displays hang from existing truss nodes. The two faces
  // point in opposite directions and remain above a standing silhouette.
  for(const x of [44,56]){
    box(k.dark,x-.116,6.969,33.95,x+.116,7.344,36.05);
    for(const s of [-1,1]){
      const z=35+s*.855;
      box(k.steel,x-.131,7.308,z-.046,x+.131,7.47,z+.046);
      plate(s===1?'lab':'hall',[x+s*.122,7.146,35],[s,0],2.035,.319);
      beam(k.glow,[x-.061,7.252,35+s*1.116],[x-.061,7.252,35+s*1.369],.019,.024);
    }
  }
  for(let x=38;x<64;x+=4){
    box(k.dark,x-1.42,7.375,34.59,x+1.42,7.62,35.41);
    for(const u of [-.23,.23])box(k.glow,x-1.36,7.34,34.93+u,x+1.36,7.38,35.07+u);
    l.lamps.push([x,7.17,35,0xdaf8ff,.69]);
    beam(k.dark,[x,4.06,33.25],[x,4.06,36.75],.09);
    if(x%8===6){
      beam(k.glow,[x,3.95,34.36],[x,3.95,35.64],.061);
      l.lamps.push([x,3.8,35,0xaccfff,.52]);
    }
  }
}

export function service(l,k,{beam,box,face},label,T){
  const {steel,dark,orange,ice,white,glow,warm,yellow}=k;
  const {plate,print}=passageGraphics(T,k,face);
  // Tube runs terminate at the service bulkhead opening. Expansion bands,
  // union fittings and the wheel valves share their pipe's local axis.
  function pipe(axis,x,y,z,end,Y,side,r,mat,valve){
    const start=axis===0?x:z;
    const p=(u,v=0,d=0)=>{
      const h=y+(Y-y)*(u-start)/(end-start)+v;
      return axis===0?[u,h,z+side*d]:[x+side*d,h,u];
    };
    const tube=(m,a,b,radius,n=12)=>beam(m,p(a),p(b),radius,radius,n);
    tube(mat,start,end,r);
    if(r>.1&&y===Y){
      // Blank flanges where the thermal loops terminate at an airlock.
      for(const [t,s] of [[start,1],[end,-1]]){
        tube(steel,t-s*.016,t+s*.061,r+.028);
        tube(dark,t-s*.033,t,r*.77);
      }
    }
    for(let t=start+.45;t<end-.25;t+=2.85){
      tube(dark,t-.095,t+.095,r+.022);
      tube(steel,t-.056,t+.056,r+.041);
      if(r>.15){
        tube(yellow,t+.146,t+.22,r+.006);
        beam(dark,p(t,0,-r-.16),p(t,0,-r),r*.52);
      }
    }
    if(!valve)return;
    const t=(start+end)*.5;
    tube(steel,t-.36,t+.36,r+.061);
    beam(dark,p(t),p(t,0,r+.25),.074,.074,8);
    const at=j=>p(t+.264*Math.cos(j*Math.PI/8),.264*Math.sin(j*Math.PI/8),r+.245);
    for(let j=0;j<16;j++){
      beam(orange,at(j),at(j+1),.025,.025,6);
      if(j%4===0)beam(orange,p(t,0,r+.25),at(j),.017);
    }
  }
  for(const [x,side,lo,hi] of [[47,1,61,76],[53,-1,65.4,76]]){
    for(const [y,r,mat] of [[.78,.204,k.copper],[1.37,.122,steel],[2.61,.108,orange],[3.12,.233,k.copper]])
      pipe(2,x+side*(r+.122),y-3.2,lo,hi,y-3.2,side,r,mat,y===.78);
  }
  for(const [z,s] of [[62,1],[65.4,-1]]){
    for(const y of [-.44,.13])pipe(0,53.5,y,z+s*.28,77.6,y,s,.17,y>0?k.copper:steel,false);
    beam(orange,[53.5,-2.24,z+s*.102],[77.6,-2.24,z+s*.102],.041,.041,8);
  }
  // Valve stations occupy the clear band between the two pairs of
  // heat exchangers. The return is tagged on the opposite wall.
  function manifold([x,z],[nx,nz],gauge){
    const p=(u,h,d)=>[x+u*nz+nx*d,h-3.2,z-u*nx+nz*d];
    const bar=(m,w,h,d,r,t)=>beam(m,p(-w/2,h,d),p(w/2,h,d),r,t);
    const badge=(name,h,d,w,v)=>plate(name,p(0,h,d),[nx,nz],w,v);
    if(!gauge){
      bar(k.hull,1.24,2,.058,.057,.328);
      badge('heat',2,.119,1.16,.57);
      return;
    }
    bar(dark,1.305,1.977,.084,.085,.425);
    bar(k.hull,1.221,2.016,.167,.044,.34);
    bar(yellow,1.22,1.614,.174,.018,.026);
    badge('pressure',2.025,.218,1.156,.56);
    for(const s of [-1,1]){
      const u=.484*s;
      beam(steel,p(u,2.37,.11),p(u,2.925,.11),.043,.043,8);
      beam(k.copper,p(u,2.42,.11),p(u,2.494,.11),.069,.069,8);
      beam(s>0?warm:glow,p(u-.06,1.616,.2),p(u+.06,1.616,.2),.017,.012);
    }
  }
  for(const s of [-1,1]){
    const x=50-3*s,z=63.7-1.7*s;
    for(const t of s<0?[67.84,74.42]:[62.76,68.67,71.54])
      manifold([x,t],[s,0],t===67.84||t===71.54||t===62.76);
    for(let i=0;i<8;i++){
      const u=54.98+i*3;
      if(i%3===Number(s>0))manifold([u,z],[0,s],i%2===0);
      else{
        const d=z+s*.064;
        beam(k.hull,[u-.91,-1.278,z],[u+.91,-1.278,z],.06,.293);
        plate('louvre',[u,-1.278,d],[0,s],1.674,.465);
      }
    }
  }
  // Jacket tags sit between expansion bands and clear both valve wheels.
  for(const s of [-1,1]){
    const x=50-s*3;
    for(const z of s<0?[67.1,69.76,72.82]:[62.76,65.66,71.28,74.12]){
      const d=x+s*.505;
      beam(dark,[d,-2.42,z-.46],[d,-2.42,z+.46],.033,.123);
      plate(s<0?'supply':'return',[d+s*.039,-2.42,z],[s,0],.9,.22);
    }
  }
  for(const [x,z,X,Z,y,Y] of [[47,52,53,61,.5,-3.2],[47,76,53,84,-3.2,0]]){
    const level=u=>y+(Y-y)*(u-z)/(Z-z);
    for(const s of [-1,1]){
      const a=s===1?x:X;
      pipe(2,a+s*.32,level(z+.55)+1.96,z+.55,Z-.55,level(Z-.55)+1.96,s,.173,k.copper,false);
      for(const dir of [-1,1]){
        // Cast return elbow follows the stair until it reaches the wall.
        const u=dir===1?z+.55:Z-.55;
        // Sweep a single skin with the same twelve-sided profile as the
        // straight run. A shared ring at each join avoids exposed end caps.
        let prev;
        for(let j=0;j<=5;j++){
          const theta=j*Math.PI/10,w=u-dir*.32*Math.sin(theta);
          const pivot=new T.Vector3(a+s*.32*Math.cos(theta),level(w)+1.96,w);
          const tangent=new T.Vector3(-s*Math.sin(theta),-dir*Math.cos(theta)*(Y-y)/(Z-z),-dir*Math.cos(theta)).normalize();
          const right=new T.Vector3(0,1,0).cross(tangent).normalize();
          const up=tangent.clone().cross(right);
          const ring=Array.from({length:12},(_,i)=>{
            const angle=(i+.5)*Math.PI/6;
            return pivot.clone().addScaledVector(right,.173*Math.cos(angle)).addScaledVector(up,.173*Math.sin(angle));
          });
          if(prev)for(let i=0;i<12;i++){
            const next=(i+1)%12;
            face(k.copper,[prev[i],prev[next],ring[next],ring[i]].map(v=>v.toArray()),
              ring[i].clone().sub(pivot).toArray());
          }
          prev=ring;
        }
        const h=level(u-dir*.32)+1.96;
        beam(steel,[a,h,u-dir*.32],[a+s*.08,h,u-dir*.32],.23,.23,12);
      }
      beam(yellow,[a+s*.12,y+1.08,z],[a+s*.12,Y+1.08,Z],.052,.052,8);
      beam(warm,[a+s*.083,y+.44,z],[a+s*.083,Y+.44,Z],.029);
      for(let i=0;i<4;i++){
        const u=z+(.5+i)*(Z-z)/4,h=y+(Y-y)*(u-z)/(Z-z);
        beam(dark,[a,h+.47,u],[a,h+3.66,u],.088);
        beam(steel,[a,h+1.08,u],[a+s*.128,h+1.08,u],.043,.042);
        beam(steel,[a,h+2.91,u],[a+s*.26,h+2.91,u],.09);
        beam(warm,[a+s*.275,h+2.69,u],[a+s*.275,h+3.04,u],.069);
        if((i%2===0)===(s>0))l.lamps.push([a+s*.48,h+2.62,u,0xffba73,.59]);
      }
    }
  }

  // Irregular facets around the exposed ice leave a shallow reveal at the
  // ribs. Stop each section on solid ice, including at the two T junctions.
  let seed=7898;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  function iceBay(p,n,len){
    const rows=[[.328,.006],[1.26,.086],[2.64,.152],[3.52,.248],[4.21,.45]];
    let prev;
    for(const [y,r] of rows){
      const row=Array.from({length:6},(_,i)=>{
        const edge=i===0||i===5;
        const u=len*(i+(edge?0:random()*.66-.33))/5;
        return p(u,y+(edge||y<1||y>4?0:random()*.56-.28),edge?-.03:.009+r*random());
      });
      if(prev)for(let i=0;i<5;i++){
        const tint=.71+random()*.32;
        face(k.iceWall,[prev[i],prev[i+1],row[i]],n,tint);
        face(k.iceWall,[row[i],prev[i+1],row[i+1]],n,tint*.92);
      }
      prev=row;
    }
    for(let i=0;i<7;i++){
      const u=.16+random()*(len-.32),h=3.64-random()**2*.62,d=.31+.09*random(),r=.023+random()*.042;
      const tip=p(u,h,d),q=(x,z)=>p(u+x*r,4.21,d+z*r);
      face(k.iceCore,[q(-1,-1),q(0,1),tip],n,.8);
      face(k.iceCore,[q(0,1),q(1,-1),tip],n);
      face(k.iceWall,[q(1,-1),q(-1,-1),tip],n.map(v=>-v),.79);
    }
  }

  // A continuous curved rib at every structural bay leaves the central
  // sightline clear. Keep the side branches open at the T junction.
  function vault(axis,c,a,b,width,y,Y,iceWay=true){
    const count=Math.ceil((b-a)/3.15),r=width/2;
    const pt=(u,v,w)=>axis===2?[c+u,v+y+(w-a)*(Y-y)/(b-a),w]:[w,v+y+(w-a)*(Y-y)/(b-a),c+u];
    const line=(mat,u,v,size,l=a,h=b)=>beam(mat,pt(u,v,l),pt(u,v,h),size);
    const edge=iceWay?white:steel;
    for(const s of [-1,1]){
      line(dark,s*r*.61,3.87,.111);
      line(edge,s*r*.61,3.78,.081);
      if(iceWay){
        line(glow,s*r*.61,3.685,.026);
        line(steel,s*r*.61-s*.123,3.98,.038);
      }else{
        line(orange,s*.94,.036,.023);
        line(k.hull,s*r*.61,3.714,.044);
        line(k.copper,s*r*.61+s*.15,3.885,.045);
      }
    }
    for(let i=0;i<count;i++){
      const u=a+(b-a)*i/count+.17,t=u+(b-a)*.42/count;
      const rib=(mat,x1,h1,x2,h2,size)=>beam(mat,pt(x1,h1,u),pt(x2,h2,u),size,mat===dark?.093:.087);
      for(const s of [-1,1]){
        const lateral=axis===2&&s===(iceWay?-1:1);
        const junction=axis===0&&iceWay&&s<0;
        const gap=lateral&&u>61.97&&u<65.58||junction&&u>77.88;
        if(gap){
          // A lintel replaces the upright where this vault joins another.
          if(!junction)rib(dark,s*r,4.04,s*(r-.96),4.04,.123);
          continue;
        }
        const p=(du,v,d)=>pt(s*(r-d),v,u+du);
        const n=axis===2?[-s,0,0]:[0,0,-s];
        rib(dark,s*r,0,s*r,2.56,.145);
        rib(edge,s*(r-.126),.36,s*(r-.126),2.49,.054);
        rib(iceWay?ice:orange,s*(r-.183),.5,s*(r-.183),1.12,.053);
        if(iceWay){
          const limit=junction?77.98:lateral&&u<62?61.98:b;
          const len=Math.min(limit-u,(b-a)/count);
          if(len>.38)iceBay(p,n,len);
          beam(k.hull,p(0,2.34,.132),p(0,2.62,.132),.112,.119);
          beam(ice,p(0,2.38,.243),p(0,2.57,.243),.037,.087);
          beam(glow,p(0,2.398,.272),p(0,2.552,.272),.019,.031);
          beam(k.hull,p(0,.016,.143),p(0,.455,.143),.091,.134);
          if((i+(s===1?1:0))%3===1&&!(a===42.52&&i===0)){
            beam(k.trim,p(0,1.33,.11),p(0,1.975,.11),.146,.255);
            beam(white,p(0,1.432,.22),p(0,1.932,.22),.063,.241);
            plate('probe',p(0,1.688,.29),[n[0],n[2]],.416,.425);
            beam(yellow,p(0,1.38,.247),p(0,1.421,.247),.027,.196);
            for(const du of [-.069,.069])
              beam(steel,p(du,1.93,.164),p(du,2.35,.164),.024,.024);
          }
        }
        rib(dark,s*r,2.5,s*(r-.45),3.58,.123);
        rib(dark,s*(r-.414),3.542,s*(r-.98),4.04,.123);
        rib(edge,s*(r-.11),2.48,s*(r-.54),3.51,.055);
        rib(edge,s*(r-.54),3.51,s*(r-1),3.94,.055);
      }
      rib(dark,-r+.96,4.04,r-.96,4.04,.123);
      if(i%2===0||!iceWay){
        // Split the top fixture around the long view to the B header.
        const split=a===42.52&&i===0;
        for(const center of split?[-2,2]:[-.34]){
          beam(dark,pt(center,3.97,t-.96),pt(center,3.97,t+.96),.15,.134);
          for(const v of [center-.072,center+.072])beam(iceWay?glow:warm,pt(v,3.818,t-.93),pt(v,3.818,t+.93),.052,.03);
          l.lamps.push([...pt(center,3.62,t),iceWay?0xecfcff:0xffc780,split?.74:iceWay?1.34:.74]);
        }
      }
      if(!iceWay){
        // Hot-air slots flank the removable steel grates. The short warm
        // emitters stop shy of the joint between adjacent panels.
        for(const s of [-1,1]){
          const p=(v,w)=>pt(s*v,.01,t+w);
          print('grille',[p(.834,-1.043),p(.919,-1.043),p(.919,1.043),p(.834,1.043)],[0,1,0]);
          line(warm,.87*s,.017,.012,t-.306,t+.306);
        }
        beam(steel,pt(-.913,.019,u),pt(.913,.019,u),.032,.022);
      }
    }
    if(!iceWay){
      face(k.trim,[pt(-.81,.011,a),pt(.81,.011,a),pt(.81,.011,b),pt(-.81,.011,b)],[0,1,0]);
      const n=Math.floor((b-a)*4);
      for(let i=0;i<n;i++){
        const u=a+(i+.5)*(b-a)/n;
        face(dark,[pt(-.79,.014,u-.062),pt(.79,.014,u-.062),pt(.79,.014,u+.062),pt(-.79,.014,u+.062)],[0,1,0]);
      }
      for(let i=-3;i<=3;i++)line(steel,.216*i,.03,.014);
    }
  }
  vault(2,50,61,76,6,-3.2,-3.2,false);
  vault(0,63.7,53.5,77.5,3.4,-3.2,-3.2,false);
  vault(2,82,42.52,54,8,1.296,-3.2);
  vault(2,82,54,68,8,-3.2,-3.2);
  vault(0,71,66,86,6,-3.2,-3.2);
  vault(2,63.5,74,84,5,-3.2,0);
  // Both painted guides follow the same bends. Each arc ends tangent to
  // the next straight, with a clear gap across each stair threshold.
  for(const s of [-1,1]){
    const r=3+.94*s;
    const arc=(x,z,angle,radius)=>[x+radius*Math.cos(angle),-3.189,z+radius*Math.sin(angle)];
    const edge=offset=>{
      const path=[];
      for(let i=0;i<=12;i++)path.push(arc(66.5,74,Math.PI*(1+i/24),6-r-offset));
      for(let i=0;i<=12;i++)path.push(arc(79,68,Math.PI*(.5-i/24),r+offset));
      path.push([79+r+offset,-3.189,54.02]);
      return path;
    };
    const left=edge(-.037),right=edge(.037);
    for(let i=1;i<left.length;i++)
      face(ice,[left[i-1],right[i-1],right[i],left[i]],[0,1,0]);
  }
  // Close the ceiling raceways over both turns without placing a post
  // in either passage. The branch lights meet a common header at each end.
  for(const [x,z,span,direction] of [[82,68,2.44,1],[63.5,74,1.525,-1]]){
    beam(dark,[x-span-.189,.692,z],[x+span+.189,.692,z],.144,.145);
    for(const s of [-1,1]){
      const u=x+s*span;
      beam(k.hull,[u,.673,z],[u,1.007,z],.179,.179);
      beam(white,[u,.643,z],[u,.643,z+direction*1.136],.086,.077);
      beam(glow,[u,.552,z],[u,.552,z+direction*1.12],.028,.026);
    }
  }
  for(const s of [-1,1]){
    const z=71+s*1.83;
    beam(dark,[61,.668,z],[66,.668,z],.107,.118);
    beam(white,[61,.581,z],[66,.581,z],.081);
    beam(glow,[61,.485,z],[66,.485,z],.026);
  }
  box(k.trim,60.99,.434,68.9,61.454,1,73.1);
  beam(dark,[63.5,.84,68],[63.5,.84,72.93],.128);
  beam(dark,[61.11,.625,70.66],[66.24,.625,70.66],.15,.144);
  for(const a of [61.38,63.78]){
    beam(glow,[a,.469,70.66],[a+1.89,.469,70.66],.096,.028);
  }
  l.lamps.push([63.5,.282,70.66,0xc7ecff,.94]);
  iceBay((u,v,d)=>[61+d,v-3.2,68+u],[1,0,0],5.99);
  for(const s of [-1,1]){
    const x=82+s*3.76;
    beam(yellow,[x,2.55,42.5],[x,-2.15,54],.055,.055,8);
    for(const y of [-2.4,-2.13])pipe(2,x,y,54,61.96,y,-s,.083,white,false);
  }
  for(const [x,z,X,Z] of [[61,67.99,77.5,67.99],[66,74,86,74]])for(const y of [-2.43,-2.1])
    pipe(0,x,y,z+(z===74?-.18:.18),X,y,z===74?-1:1,.078,white,false);
  // Ventilation intake and discharge stacks above the lower passage.
  for(const [z,s] of [[71.2,-1],[74.8,1]]){
    for(const x of [45,49,53,57]){
      box(dark,x-1.55,1.63,z-.056,x+1.55,3.74,z+.056);
      for(let j=0;j<13;j++)beam(k.hull,[x-1.47,1.8+j*.146,z+s*.096],[x+1.47,1.8+j*.146,z+s*.096],.059,.048);
      box(orange,x-1.5,3.85,z-.07,x+1.5,4,z+.07);
    }
  }
  const sign=(id,x,y,z,s,w)=>label(id,[[x-s*w,y,z],[x+s*w,y,z],[x+s*w,y+w/4,z],[x-s*w,y+w/4,z]],[0,0,s]);
  // Recessed route board marks the blind turn towards the stair.
  box(k.trim,85.88,-1.894,69.02,86.01,-.836,72.98);
  plate('survey',[85.871,-1.367,71],[-1,0],3.864,.968);
  for(const z of [68.884,73.116]){
    box(k.hull,85.83,-3.2,z-.121,86.01,.99,z+.121);
    beam(glow,[85.806,-1.862,z],[85.806,-.884,z],.043,.049);
    beam(yellow,[85.806,-2.169,z],[85.806,-2.027,z],.038,.11);
  }
  box(k.trim,61.589,-1.413,67.99,65.411,-.826,68.097);
  for(const x of [61.5,65.5]){
    box(k.hull,x-.103,-3.19,67.994,x+.103,.994,68.149);
    beam(glow,[x,-1.37,68.146],[x,-.859,68.146],.034,.046);
  }
  sign('ICE  CORES',63.5,-1.35,68.104,1,1.82);
  sign('VENT  /  02',51.12,2.34,74.97,1,1.33);
}
