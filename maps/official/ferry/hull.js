const up=[0,1,0],sides=[-1,1];

// The same stations define both the water mask and the painted steel shell.
// Insert stations at the edges of the deck cutaway and the apron. Inside
// x5..96 only the narrow margin *outside* the playable slabs is filled.
function shell({layout,draw,lids,k,panel}){
  const port=layout.hull.slice(0,(layout.hull.length+1)/2);
  for(const x of [10,18,28,32,72]){
    const i=port.findIndex(([X])=>X>=x);
    const [X,Z]=port[i],[a,b]=port[i-1];
    if(x!==X)port.splice(i,0,[x,b+(Z-b)*(x-a)/(X-a)]);
  }
  function span(x,z,X,Z,group,side){
    const dx=X-x,dz=Z-z,len=Math.hypot(dx,dz),nx=-side*dz/len,nz=side*dx/len;
    const n=[nx,0,nz];
    const p=(u,y,d=0)=>[x+dx*u+nx*d,y,z+dz*u+nz*d];
    const run=(m,y,d,w,h)=>group.beam(m,p(0,y,d),p(1,y,d),w,h);
    const skin=(m,a,b,tint=1)=>group.polygon(m,[p(0,a),p(0,b),p(1,b),p(1,a)],n,tint);
    skin(k.rust,-4,-2.06,.7);
    skin(k.navy,-2.06,-.92);
    skin(k.white,-.92,0);
    run(k.rubber,-1.72,.045,.15,.21);
    run(k.metal,-.945,.012,.044,.052);
    run(k.iron,-.07,0,.13,.12);
    const count=Math.max(1,Math.ceil(len/3.1));
    for(let j=0;j<count;j++){
      const u=(j+.5)/count;
      if(j)group.beam(k.white,p(j/count,-.9,.006),p(j/count,-.06,.006),.026);
      if(len<2.2||j%2||x===96)continue;
      const half=.31/len;
      group.beam(k.metal,p(u-half,-.41,.013),p(u+half,-.41,.013),.084,.197);
      group.beam(k.dark,p(u-half,-.41,.061),p(u+half,-.41,.061),.02,.132);
      // Runoff staining starts beneath the inboard corners of each scupper.
      for(const s of sides){
        const a=u+s*half*.91;
        group.polygon(k.white,[p(a-.04/len,-.5,.008),p(a+.04/len,-.5,.008),p(a,-.9,.008)],n,.71);
      }
    }
    if(!dx)return; // Open stern ramp.
    if(x>=96||X<=5){
      const height=x>=96?1.34:1.01;
      skin(k.white,0,height);
      const inside=(m,a,b)=>group.polygon(m,[p(0,a),p(0,b),p(1,b),p(1,a)],[-nx,0,-nz]);
      inside(k.band,0,.35);
      inside(k.white,.35,height);
      run(k.metal,height,-.018,.18,.069);
      run(k.iron,.35,-.022,.065,.04);
      const ribs=Math.ceil(len/1.4);
      for(let i=0;i<ribs;i++)group.beam(k.steel,p(i/ribs,0,-.08),p(i/ribs,height,-.08),.13,.1);
      if(x===96)panel('ship',...p(.5,.13,.025),len-.31,1.06,nx,nz,group);
    }else{
      run(k.white,.17,-.058,.132,.34);
      run(k.dark,.175,-.126,.024,.35);
      run(k.metal,.354,-.064,.174,.035);
    }
  }
  for(let i=1;i<port.length;i++){
    const [x,z]=port[i-1],[X,Z]=port[i];
    for(const side of sides){
      const group=side>0&&x>=32&&X<=72?lids:draw;
      const a=side<0?z:48-z,b=side<0?Z:48-Z;
      span(x,a,X,b,group,side);
      const inner=X<=5||x>=96?24:side>0?39:x>=10&&X<=28?8.5:9;
      const deck=[[x,0,a],[x,0,inner],[X,0,inner]];
      if(inner!==b)deck.push([X,0,b]);
      group.polygon(k.deck,deck,up);
    }
  }
  span(0,16,0,32,draw,1);
  // The mockup opens the outboard plating under the car deck. A recessed
  // double bottom and transverse frames close the cut around the engine
  // room. No sky should show below the grating or beside the generators.
  draw.box(k.navy,[31.97,-4,36.5],[72.03,-3.56,40.93]);
  draw.box(k.grate,[32,-3.56,36.5],[72,-3.5,40.93]);
  for(const [a,b,s] of [[31.96,41.96,-1],[62.04,72.04,1]]){
    const edge=s<0?b:a;
    draw.box(k.white,[a,-3.5,36.82],[b,-.29,40.93]);
    draw.box(k.navy,[a,-3.5,40.933],[b,-1.13,40.947]);
    draw.box(k.rubber,[a,-1.81,40.937],[b,-1.62,40.99]);
    draw.beam(k.iron,[edge,-3.5,36.5],[edge,-3.5,40.96],.141,.18);
    draw.beam(k.metal,[edge,-.31,36.5],[edge,-.31,40.96],.14,.19);
    draw.beam(k.dark,[edge,-3.5,40.87],[edge,-.26,40.87],.174);
    for(const [v,r] of [[-3.49,.61],[-.31,-.61]])
      draw.beam(k.dark,[edge,v+r,40.87],[edge-s*.63,v,40.87],.185);
  }
  lids.box(k.iron,[32,-.35,38.96],[72,-.03,40.94]);
  draw.box(k.metal,[42,-3.54,40.78],[62,-3.42,40.96]);
  for(const z of [16.5,19.5,22.5,25.5,28.5,31.5]){
    draw.beam(k.dark,[.1,.018,z],[4.72,.018,z],.091,.032);
    draw.beam(k.yellow,[.1,.022,z+.16],[4.72,.022,z+.16],.11,.034);
  }
  draw.beam(k.stripe,[.14,.058,16],[.14,.058,32],.27,.105);
}

// The rescue launch is lofted from keel, chine and gunwale sections. Give
// the bilge and inner skin their own normals so the open boat reads from A.
function launch({draw,k,cub,pipe,layout,livery,lampSites,panel},side){
  const {min:[x,y,z],max:[X,Y,Z]}=layout.boxes.find(b=>b.id===(side>0?'starboard':'port')+'-davit');
  const centre=side>0?39.31:5.56;
  const q=(u,v,w)=>[23+u,Y+v,centre+side*w];
  const rail=(m,a,b,r,h=r)=>draw.beam(m,q(...a),q(...b),r,h);
  const part=(m,u,v,w,l,h,d,s)=>cub(m,...q(u,v,w),l,h,d,s);
  draw.box(k.white,[x,y,z],[X,Y-.024,Z]);
  draw.box(k.deck,[x,Y-.024,z],[X,Y,Z]);
  const outer=side>0?Z:z,inner=side>0?z:Z,post=side>0?40.15:7.67;
  for(const u of [x+.44,X-.42]){
    pipe(k.white,[u,0,post],[u,y,post],.15);
    pipe(k.navy,[u,0,post],[u,.35,post],.17);
    draw.beam(k.iron,[u,2.5,post],[u,3.52,outer],.145);
    draw.beam(k.white,[u,2.3,post],[u===x+.44?u+1.2:u-1.2,3.53,post],.16);
  }
  for(const e of [outer,inner]){
    draw.beam(k.navy,[x,Y+.075,e],[X,Y+.075,e],.085,.15);
    for(let i=0;i<=7;i++)draw.beam(k.white,[x+i*10/7,Y,e],[x+i*10/7,Y+.82,e],.049);
    for(const h of [.45,.82])draw.beam(k.metal,[x,Y+h,e],[X,Y+h,e],.047);
  }
  for(const e of [x,X]){
    draw.beam(k.navy,[e,Y+.075,inner],[e,Y+.075,outer],.085,.15);
    draw.beam(k.white,[e,Y,centre],[e,Y+.82,centre],.049);
    for(const h of [.45,.82])draw.beam(k.metal,[e,Y+h,inner],[e,Y+h,outer],.047);
  }
  cub(k.navy,23,Y+.412,inner-side*.04,1.068,.522,.089);
  panel('capacity',23,Y+.437,inner-side*.09,.994,.472,0,-side);
  // Station x, half beam, sheer. The stern is square and the bow tapers.
  const stations=[[-3.96,.62,.14],[-3.45,.92,.065],[-2.6,1.08,.021],[-1.5,1.16,0],
    [0,1.18,0],[1.46,1.11,.046],[2.31,.94,.10],[3.03,.70,.20],[3.69,.35,.33],[4.04,.035,.43]];
  const curves=stations.map(([u,r,sheer])=>
    [[.08,.26],[.63,.44],[.94,.91],[1,1.24],[1,1.32],[.91,1.32],[.86,.98],[.6,.57],[0,.57]]
      .map(([width,h])=>[u,h+sheer,r*width]));
  const finish=[k.rust,k.orange,k.orange,k.dark,k.orange,k.orange,k.rust,k.wood];
  for(const sign of sides){
    const v=(i,j)=>{const [u,h,w]=curves[i][j];return q(u,h,w*sign);};
    for(let i=1;i<curves.length;i++){
      for(let j=0;j<finish.length;j++){
        const n=[0,j===4||j===7?1:j===0?-1:0,side*sign*(j>=5?-1:1)];
        draw.polygon(finish[j],[v(i-1,j),v(i,j),v(i,j+1),v(i-1,j+1)],n,j===5?.76:1);
      }
      draw.beam(k.orange,v(i-1,4),v(i,4),.06);
      draw.beam(k.metal,v(i-1,3),v(i,3),.031);
      // Paint follows each changing chine and the sheer instead of cutting
      // through the hull on a flat, rectangular nameplate.
      const onSide=(u,h)=>{
        const a=v(i-1,1),b=v(i-1,2),A=v(i,1),B=v(i,2);
        return a.map((value,j)=>((1-h)*value+h*b[j])*(1-u)+((1-h)*A[j]+h*B[j])*u+
          (j===2?.016*side*sign:0));
      };
      const out=[0,0,side*sign];
      if(i===7){
        const uv=livery.uv[side>0?'boat0':'boat1'];
        draw.polygon(livery.mat,[onSide(.067,.12),onSide(.933,.12),onSide(.933,.8),onSide(.067,.8)],
          out,1,side===sign?uv:[uv[1],uv[0],uv[3],uv[2]]);
      }else if(i<8){
        draw.polygon(k.cream,[onSide(.39,.13),onSide(.61,.13),onSide(.61,.86),onSide(.39,.86)],out);
      }
      if(i>1&&i<8){
        const [u,r,h]=stations[i],a=[u,1.23+h,sign*(r+.025)];
        const [U,R,H]=stations[i-1],b=[U,1.23+H,sign*(R+.025)];
        let prev=b;
        for(let step=1;step<=4;step++){
          const t=step/4,bend=4*t*(1-t);
          const next=[U+(u-U)*t,b[1]+(a[1]-b[1])*t-.16*bend,b[2]+(a[2]-b[2])*t+sign*.061*bend];
          rail(k.cream,prev,next,.026);prev=next;
        }
      }
    }
    const [u,r,h]=stations[0];
    const end=[q(u,.26+h,0),...curves[0].slice(0,5).map(([x,y,z])=>q(x,y,z*sign)),q(u,1.32+h,0)];
    draw.polygon(k.orange,end,[-1,0,0]);draw.polygon(k.rust,end,[1,0,0]);
    for(const t of [-2.51,2.27]){
      part(k.iron,t,0,.61*sign,.22,.42,.27);
      rail(k.rubber,[t,.31,.33*sign],[t,.58,.87*sign],.24,.13);
    }
  }
  // Thwarts taper and rise with the bow. The mounting straps stop inside
  // the planking, even at the most oblique view from the port stair.
  for(const [t,d,h] of [[-3.24,1.28,.92],[-2,1.65,.87],[-.63,1.82,.85],[.65,1.8,.85],[1.95,1.46,.94],[3,.88,1.06]]){
    part(k.rust,t,h-.32,0,.14,.32,d*.61);
    part(k.wood,t,h,0,.39,.105,d,1.12);
    for(const e of sides)part(k.metal,t+.14*e,h+.105,0,.027,.008,d);
  }
  part(k.navy,-2.61,.62,0,.63,.44,.82);
  part(k.cream,-2.61,1.06,0,.69,.11,.88);
  // Two swept davits with paired tackle and a bridle at each lifting point.
  for(const t of [-2.51,2.27]){
    part(k.iron,t,0,-1.53,.66,.13,.57);
    part(k.navy,t,.127,-1.53,.43,.287,.48);
    part(k.yellow,t,.414,-1.53,.451,.08,.492);
    for(const v of [.62,1.78,2.12]){
      const w=-1.53-.08*v/2.2;
      pipe(k.steel,q(t-.18,v,w),q(t+.18,v,w),.181,12);
      pipe(k.metal,q(t-.205,v,w),q(t+.205,v,w),.096);
    }
    const foot=q(t,.69,-1.308),head=q(t,2.56,-.876);
    const joint=foot.map((a,i)=>a+.64*(head[i]-a));
    pipe(k.teal,foot,joint,.091);pipe(k.metal,joint,head,.047);
    part(k.navy,t,2.545,-.687,.38,.12,.353);
    part(k.glow,t,2.51,-.687,.26,.035,.267);
    lampSites.push({x:23+t,y:Y+2.394,z:centre-side*.84,deck:Y,color:0xffe6b1,power:1.01});
    rail(k.white,[t,.08,-1.53],[t,2.2,-1.61],.29,.32);
    rail(k.white,[t,2.07,-1.70],[t,2.84,-.91],.29,.31);
    rail(k.white,[t,2.78,-1.05],[t,2.78,.16],.29,.29);
    rail(k.steel,[t,1.41,-1.48],[t,2.69,-.55],.102);
    pipe(k.iron,q(t-.19,2.68,0),q(t+.19,2.68,0),.196);
    pipe(k.metal,q(t-.21,2.68,0),q(t+.21,2.68,0),.079);
    pipe(k.dark,q(t-.13,1.88,0),q(t+.13,1.88,0),.13);
    for(const s of sides){
      rail(k.dark,[t,2.68,s*.107],[t,1.88,s*.107],.032);
      rail(k.steel,[t,1.83,0],[t,1.04,s*.91],.028);
    }
  }
}

function fittings({k,draw,cub,pipe,place}){
  for(const side of sides){
    // Fenders hang clear of the removable engine-room shell.
    const z=24+side*17.22;
    for(const x of [14.6,26.4,77,89]){
      pipe(k.rubber,[x,-1.88,z],[x,-.27,z],.236,14);
      for(const h of [-1.81,-.42])pipe(k.dark,[x,h,z],[x,h+.083,z],.256,14);
      for(const s of sides)draw.beam(k.iron,[x,-.3,z],[x+s*.28,.25,z-side*.26],.046);
    }
    // Twin cast bitts at the loading end and the shared port mooring fitting
    // on the foredeck. Keep every footplate outside the playable rail.
    for(const [x,z] of [[3.39,24+side*10.6],[11.49,24+side*15.78],[98.4,24+side*12.2]]){
      cub(k.iron,x,0,z,1.71,.09,.75);
      for(const s of sides){
        const u=x+.48*s;
        pipe(k.dark,[u,.07,z],[u,.76,z],.211,12);
        pipe(k.rubber,[u,.71,z],[u,.82,z],.273,12);
        pipe(k.steel,[u,.19,z],[u,.226,z],.219,12);
      }
    }
    place('bollard_mooring',104.38,.006,24+side*7,0,[1.09,.82,.9]);
    // Bow windlass, cheeks, cable runs and chain locker.
    const c=24+side*4.2;
    cub(k.navy,100.5,0,c,2.7,.19,3.34);
    cub(k.steel,100.5,.19,c,2.59,.065,3.23);
    const drum=(m,a,b,r,n=16)=>pipe(m,[100.5,1.15,c+a],[100.5,1.15,c+b],r,n);
    drum(k.iron,-1.67,1.67,.22);
    drum(k.rust,-.87,.87,.63);
    for(let j=-7;j<=7;j++)drum(k.cream,.11*j-.043,.11*j+.043,.666,12);
    for(const s of sides){
      drum(k.iron,s*.872,s*.991,.861);
      drum(k.yellow,s*.99,s*1.015,.83);
      drum(k.dark,s*1.39,s*1.51,.41);
      for(const j of sides)draw.beam(k.white,[100.5+j*.71,.25,c+s*1.218],[100.5,1.2,c+s*1.218],.22,.28);
      cub(k.steel,100.5,.88,c+s*1.21,.64,.57,.263);
    }
    cub(k.iron,105.1,0,c,.95,.88,1.16);
    cub(k.dark,105.1,.25,c,1.04,.38,.72);
    draw.beam(k.cream,[100.5,.521,c],[105,.447,c],.116);
    for(const s of sides)draw.beam(k.yellow,[98,.018,c+1.93*s],[103,.018,c+1.93*s],.086,.021);
  }
  place('crate_wood',98.04,.001,16,.15,[1.31,1.2,1.05]);
  // Jackstaff and guy wires behind the prow.
  pipe(k.iron,[107.5,0,24],[107.5,.48,24],.43,16);
  pipe(k.white,[107.5,.37,24],[107.5,5.32,24],.086);
  pipe(k.navy,[107.5,5.22,24],[107.5,5.44,24],.118);
  pipe(k.glow,[107.5,5.44,24],[107.5,5.59,24],.102);
  for(const side of sides)draw.beam(k.dark,[107.5,4.93,24],[106.22,.07,24+side*3.36],.032);
}

export function drawHull(context){
  shell(context);
  for(const side of sides)launch(context,side);
  fittings(context);
}
