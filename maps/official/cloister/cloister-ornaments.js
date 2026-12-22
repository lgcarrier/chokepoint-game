
// Render-only details. Coordinates in the carving and hardware routines are
// local to one portal face, in metres. All parts join the abbey's static batches.
function createCloisterOrnaments(G,kit,draw,note) {
  const T=G.THREE,{box,beam,polygon}=draw,pi=Math.PI;
  const {sin,cos}=Math,signs=[-1,1];
  const block=(mat,x,y,z,w,h,d,shade=1)=>box(mat,[x-w/2,y,z-d/2],[x+w/2,y+h,z+d/2],shade);
  // Red travertine shares the light stone's mineral relief and lamp response.
  const russet=kit.marble.clone();
  russet.name='cloister-red-travertine';
  russet.color.setRGB(.81,.49,.42);
  russet.onBeforeCompile=kit.marble.onBeforeCompile;
  russet.customProgramCacheKey=kit.marble.customProgramCacheKey;

  function portal({id,axis,position:[x,y,z],width,height,rise,depth,ring}){
    const r=width/2,spring=height-rise,along=axis==='z';
    const at=(u,v,t)=>along?[x+u,y+v,z+t]:[x+t,y+v,z+u];
    const cub=(mat,u,v,t,w,h,d,shade)=>block(mat,...at(u,v,t),along?w:d,h,along?d:w,shade);
    const arcade=/arcade|gallery/.test(id),rib=id.startsWith('wine-rib');
    const gateway=!arcade&&!rib&&!id.startsWith('cistern-');
    const trim=/wine|cellar/.test(id)?kit.wine:kit.enamel;
    // Match the exact chords of the surveyed opening, including the wide,
    // shallow vault ribs. No trim extends below the intrados.
    const count=Math.max(9,Math.ceil(width*1.9))|1;
    const top=height+ring+.05,span=width+2*ring-.004;
    cub(kit.marble,0,top-.052,0,span,.064,depth+.098,.94);
    if(gateway) cub(kit.tileEdge,0,top+.012,0,span+.082,.04,depth+.18,.95);
    for(const side of signs){
      const front=side*depth/2;
      const face=along?[0,0,side]:[side,0,0];
      const p=(u,v,d)=>at(u,v,front+side*d);
      const arc=(a,e,d)=>p((r+e)*cos(a),spring+(rise+e)*sin(a),d);
      for(let i=0;i<count;i++){
        const a=i*pi/count,b=(i+1)*pi/count,key=i===(count-1)/2;
        const tint=.88+.14*sin(x+z+3.81*i)**2;
        const joint=.011/Math.hypot(r*sin((a+b)/2),rise*cos((a+b)/2));
        const bed=key?.065:.046,projection=key?.134:.087;
        const high=ring+(key?.075:0),rim=high-(gateway?.085:.034);
        // The tapered arris returns to a dark bed on all four edges so the
        // grout and keystone remain visible from underneath and in profile.
        const bedLoop=[arc(a,0,bed),arc(b,0,bed),arc(b,high,bed),arc(a,high,bed)];
        const A=a+joint,B=b-joint,lo=.019,hi=high-.014;
        const lip=[arc(A,lo,projection),arc(B,lo,projection),arc(B,hi,projection),arc(A,hi,projection)];
        const brick=!key && (gateway?i%2===0:arcade&&i%3===1);
        const stone=brick?russet:kit.marble;
        for(let j=0;j<4;j++){
          const k=(j+1)%4;
          polygon(j%2?kit.darkStone:stone,[bedLoop[j],bedLoop[k],lip[k],lip[j]],face,tint*(j===0?.68:.83));
        }
        polygon(stone,lip,face,tint*(rib?.72:1));
        if(gateway&&!key){
          const edge=(u,e)=>arc(u,e,projection+.004);
          polygon(trim,[edge(A,rim),edge(B,rim),edge(B,hi),edge(A,hi)],face);
          for(let j=0;j<3;j++){
            const m=A+(B-A)*(j+.5)/3,t=(B-A)*.065;
            const jewel=(u,e)=>arc(u,e,projection+.008);
            const mid=(rim+hi)*.5;
            polygon(j===1?kit.brass:kit.marble,[jewel(m-t,mid),jewel(m,rim+.009),
              jewel(m+t,mid),jewel(m,hi-.009)],face);
          }
        }
        if(key&&!rib){
          const radius=Math.min(.18,high*.42),v=height+high*.5;
          const seal=(mat,s,t)=>polygon(mat,[p(-s,v,t),p(0,v+s,t),p(s,v,t),p(0,v-s,t)],face);
          seal(trim,radius,.140);
          seal(kit.brass,radius*.67,.145);
          seal(kit.enamel,radius*.31,.150);
        }
      }
      if(gateway){
        // Roundels sit inside the solid triangular spandrels of the gates.
        for(const sign of signs){
          const u=sign*(r*.92+ring*.20),v=spring+rise*.84+ring*.70;
          const size=Math.min(.25,rise*.15);
          const point=(i,k,d)=>p(u+k*size*cos(i*pi/10),v+k*size*sin(i*pi/10),d);
          for(let i=0;i<20;i++){
            polygon(kit.marble,[point(i,1,0),point(i+1,1,0),point(i+1,.87,.03),point(i,.87,.03)],face);
          }
          polygon(trim,Array.from({length:20},(_,i)=>point(i,.87,.03)),face);
          for(let i=0;i<8;i++){
            const t=i*pi/4;
            const point=(a,k)=>p(u+cos(a)*size*k,v+sin(a)*size*k,.036);
            polygon(i%2?kit.marble:kit.brass,[point(t,0),point(t-.45,.27),point(t,.76),point(t+.45,.27)],face);
          }
        }
      }
      // A pair of adjacent arches shares a pier. The two engaged shafts
      // each stay in their own half, leaving a seam between the bases.
      for(const sign of signs){
        const u=sign*(r+ring*.5);
        const band=(mat,v,h,w,d,shade)=>cub(mat,u,v,front+side*(d*.5+.015),w,h,d,shade);
        band(kit.marble,.35,.074,ring-.004,.085);
        band(rib?kit.darkStone:trim,.424,.046,ring-.018,.077);
        band(kit.marble,spring-.337,.18,ring-.018,.073,.9);
        band(rib?kit.darkStone:trim,spring-.31,.105,ring-.014,.082);
        if(!rib)band(kit.brass,spring-.213,.022,ring-.016,.088);
        const width=ring*.37,base=.47,end=spring-.337;
        if(rib){
          const dy=(end-base)/6;
          for(let j=0;j<6;j++)band(kit.marble,base+dy*j,dy-.014,ring-.02,.057,.61+.11*(j%2));
        }else{
          const shaft=(a,v)=>p(u+width*cos(a),v,.021+.078*sin(a));
          for(let j=0;j<6;j++){
            const a=j*pi/6,b=(j+1)*pi/6;
            polygon(kit.marble,[shaft(a,base),shaft(b,base),shaft(b,end),shaft(a,end)],face,.91);
          }
          for(const v of [base,end-.055])band(kit.marble,v,.055,ring-.028,.102);
          if(gateway)band(trim,base+.083,end-base-.166,.038,.09);
        }
      }
      note('carved-portal-face');
    }
  }

  // The west and east leaves rotate in opposite directions. The whole
  // assembly, including the hinge pin, is located in each leaf's own frame.
  function doors(x,y,z,w,h,d,yaw){
    const hand=-Math.sign(yaw),c=cos(yaw),s=sin(yaw);
    const at=(u,v,t)=>[x+u*c+t*s,y+v,z-u*s+t*c];
    const edge=w/2,planks=9,pitch=w/planks;
    for(const side of signs){
      const p=(u,v,t)=>at(u,v,side*(d/2+t));
      const face=[s*side,0,c*side];
      const plate=(mat,coords,depth,shade)=>polygon(mat,coords.map(([u,v])=>p(u,v,depth)),face,shade);
      const strap=(mat,u,v,length,width,depth,thickness)=>
        beam(mat,p(u-length/2,v,depth),p(u+length/2,v,depth),thickness,width);
      // Continuous timber backs close the V joints. UVs line up with each
      // individual board of the shared seven-plank oak texture.
      plate(kit.wood,[[-edge,0],[edge,0],[edge,h],[-edge,h]],-.015,.27);
      for(let i=0;i<planks;i++){
        const left=i*pitch-edge,right=left+pitch;
        const shade=.96+.24*sin(i*13.5+x)**2;
        const u=1.85*((i+2*hand+7)%7)/7,offset=.53*sin(i*57+x);
        const a=u+.007,b=u+1.85/7-.007;
        polygon(kit.wood,[p(left+.006,0,0),p(right-.006,0,0),p(right-.006,h,0),p(left+.006,h,0)],
          face,shade,[[a,offset],[b,offset],[b,h+offset],[a,h+offset]]);
        for(const k of signs){
          const q=k<0?left:right;
          polygon(kit.wood,[p(q,0,-.015),p(q-k*.006,0,0),p(q-k*.006,h,0),p(q,h,-.015)],face,.64);
        }
      }
      // Forged straps, gilt escutcheons and domed bolt heads.
      function boss(u,v,depth,r){
        const tip=p(u,v,depth+r*.52);
        const q=i=>p(u+r*cos(i*pi/4),v+r*sin(i*pi/4),depth);
        for(let j=0;j<8;j++)polygon(kit.brass,[q(j),q(j+1),tip],face,.88);
      }
      function diamond(mat,u,v,rx,ry,t,back){
        const loop=[[u-rx,v],[u,v+ry],[u+rx,v],[u,v-ry]];
        plate(mat,loop,t);
        if(back!=null)for(let i=0;i<4;i++){
          const a=loop[i],b=loop[(i+1)%4];
          polygon(mat,[p(...a,back),p(...b,back),p(...b,t),p(...a,t)],face,.8);
        }
      }
      for(const v of [.155*h,.61*h,.87*h]){
        strap(kit.iron,-hand*.067,v,w-.15,.117,.014,.036);
        for(const off of signs)strap(kit.bronze,-hand*.092,v+off*.043,w-.205,.011,.034,.009);
        const u=hand*(edge-.18);
        diamond(kit.iron,u,v,.15,.132,.035,-.003);
        diamond(kit.brass,u,v,.084,.076,.039);
        diamond(kit.iron,u,v,.052,.045,.043);
        boss(u,v,.046,.023);
        for(let i=0;i<4;i++)boss(hand*((i*2+.5)*pitch-edge),v,.032,.025);
      }
      for(const v of [.089,h-.097]){
        strap(kit.bronze,0,v,w-.018,.044,.005,.015);
        for(let j=0;j<planks;j++)boss((j-4)*pitch,v,.013,.015);
      }
      const u=hand*(edge-.358),v=h*.455;
      diamond(kit.iron,u,v,.191,.246,.012,-.003);
      diamond(kit.brass,u,v,.148,.202,.016);
      diamond(kit.enamel,u,v,.13,.173,.02);
      for(const k of signs)boss(u,v+.207*k,.014,.017);
      // The eyelet projects through the upper part of the loose ring.
      beam(kit.bronze,p(u,v,.007),p(u,v,.083),.083);
      boss(u,v,.083,.058);
      const ring=new T.Mesh(new T.TorusGeometry(.128,.022,8,28),kit.brass);
      ring.position.set(...p(u,v-.106,.092));ring.rotation.y=yaw;
      draw.model(ring);ring.geometry.dispose();
      note('door-pull');
      const q=side*edge;
      polygon(kit.wood,[at(q,0,-d/2),at(q,h,-d/2),at(q,h,d/2),at(q,0,d/2)],[c*side,0,-s*side],.79);
      const level=side===1?h:0;
      polygon(kit.wood,[at(-edge,level,-d/2),at(edge,level,-d/2),at(edge,level,d/2),at(-edge,level,d/2)],[0,side,0],.83);
    }
    for(const v of [.155*h,.61*h,.87*h]){
      const pivot=at(-hand*edge,v,0);
      beam(kit.iron,pivot,[pivot[0]-hand*.32,pivot[1],pivot[2]],.133,.122);
      block(kit.bronze,pivot[0],pivot[1]-.12,pivot[2],.116,.24,.116);
    }
  }

  function tower(x,y,z,w,h,d){
    const shaft=h*.58,top=h*.86,cap=h*.90;
    // Two stone bezels, one facing the court and one the gallery. The south
    // dial fits under the offset opening of the first bell arcade.
    function dial(south,cy,radius){
      const face=south?[0,0,1]:[1,0,0];
      const p=(u,v,t)=>south?[x+u*radius,y+cy+v*radius,z+d/2+t]:[x+w/2+t,y+cy+v*radius,z-u*radius];
      const polar=(a,r,t)=>p(r*sin(a),r*cos(a),t);
      const segments=48;
      function ring(mat,ra,rb,ta,tb){
        for(let i=0;i<segments;i++){
          const a=i*pi*2/segments,b=(i+1)*pi*2/segments;
          polygon(mat,[polar(a,ra,ta),polar(b,ra,ta),polar(b,rb,tb),polar(a,rb,tb)],face);
        }
      }
      ring(kit.marble,1,.975,0,.164);
      ring(kit.marble,.975,.872,.164,.176);
      ring(kit.brass,.872,.835,.176,.151);
      ring(kit.enamel,.835,.539,.151,.151);
      ring(kit.brass,.539,.511,.151,.157);
      polygon(kit.marble,Array.from({length:segments},(_,i)=>polar(i*pi*2/segments,.511,.157)),face);
      const hours=['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'];
      for(const [i,letters] of hours.entries()){
        const a=i*pi/6;
        const q=(u,v,t)=>p(u*cos(a)+v*sin(a),-u*sin(a)+v*cos(a),t);
        function stroke(u,v,t){
          polygon(kit.brass,[q(u-.014,.599,t),q(u+.014,.599,t),q(v+.014,.768,t),q(v-.014,.768,t)],face);
        }
        for(let j=0;j<letters.length;j++){
          const u=(j-(letters.length-1)/2)*.087,c=letters[j];
          if(c==='I')stroke(u,u,.158);
          else{
            const r=c==='V'?0:.03;
            stroke(u-r,u+.036,.158);stroke(u+r,u-.036,.159);
          }
        }
        polygon(kit.brass,[q(-.065,.162,.163),q(0,.483,.163),q(.065,.162,.163)],face,.9);
      }
      // The chosen map hour is fixed for the round. The authored afternoon
      // and the cinematic tour both use four o'clock.
      const hour=globalThis.CZCloisterClimate?.hour??16;
      for(const [a,r,s,t] of [[(hour%12)*pi/6,.389,.063,.175],[0,.534,.04,.181]]){
        polygon(kit.iron,[polar(a,-.134,t),polar(a-pi/2,s,t),polar(a,r,t),polar(a+pi/2,s,t)],face);
      }
      polygon(kit.brass,Array.from({length:16},(_,i)=>polar(i*pi/8,.069,.19)),face);
      note('campanile-clock');
    }
    dial(true,shaft*.615,.835);
    dial(false,shaft*.704,1.107);
    // Match the bell in campanile(). Mounting it nearer the south opening
    // makes its skirt visible over the sill from the lower courtyard.
    const bx=x-.37,bz=z+.98,lip=y+shaft+.62;
    block(kit.wood,bx,y+shaft+1.89,bz,2.31,.255,.31);
    block(kit.iron,bx,y+shaft+1.72,bz,.157,.27,.17);
    // Return the casting into the shadowed mouth behind the clapper. Match
    // all 28 facets of the original lathe to keep the thin bright rims snug.
    function casting(mat,profile){
      const geo=new T.LatheGeometry(profile.map(([r,v])=>new T.Vector2(r,v)),28);
      const mesh=new T.Mesh(geo,mat);
      mesh.position.set(bx,lip,bz);draw.model(mesh);geo.dispose();
    }
    casting(kit.iron,[[.71,0],[.644,.02],[.44,.22],[.365,.71],[.01,.92]]);
    casting(kit.brass,[[.70,.027],[.735,.045],[.733,.072],[.70,.10]]);
    casting(kit.brass,[[.515,.405],[.535,.42],[.53,.451],[.496,.459]]);
    casting(kit.brass,[[.45,.762],[.474,.782],[.459,.823],[.435,.837]]);
    for(const sign of signs){
      const xx=bx+sign*.58;
      block(kit.iron,xx,y+shaft+1.86,bz,.107,.315,.36);
      beam(kit.wood,[xx,y+shaft+2.1,bz],[x,y+top-.116,bz+sign*.65],.15,.15);
      block(kit.brass,bx+sign*.081,y+shaft+1.745,bz,.041,.2,.208);
      for(const [a,b,wx,dz] of [[x,z+sign*d/2,w,.082],[x+sign*w/2,z,.082,d]]){
        block(kit.enamel,a,y+shaft-.41,b,wx,.158,dz);
        block(kit.brass,a,y+shaft-.433,b,wx,.025,dz);
      }
    }
    for(const sign of signs)for(const k of signs){
      const xx=x+sign*(w/2-.26),zz=z+k*(d/2-.26);
      block(kit.marble,xx,y+shaft+.04,zz,.625,.183,.622);
      block(kit.enamel,xx,y+shaft+.223,zz,.607,.083,.611);
      for(let i=0;i<8;i++){
        const width=i%2?.55:.65;
        block(kit.marble,xx,y+.459+i*.611,z+k*d/2,width,.582,.087,.89+.04*(i%2));
        block(kit.marble,x+sign*w/2,y+.459+i*.611,zz,.09,.582,width,.89+.04*(i%2));
      }
    }
    block(kit.enamel,x,y+top+.108,z,w+.24,.153,d+.24);
    block(kit.marble,x,y+cap-.066,z,w+.38,.092,d+.38);
    const tip=y+h;
    block(kit.bronze,x,tip+.34,z,.077,.92,.077);
    block(kit.bronze,x,tip+.905,z,.729,.075,.076);
    block(kit.brass,x,tip+.865,z,.158,.158,.115);
    for(const sign of signs)block(kit.brass,x+sign*.354,tip+.881,z,.067,.123,.109);
    block(kit.brass,x,tip+1.224,z,.134,.056,.112);
    note('bell-yoke');
  }
  return {portal,doors,tower};
}

export { createCloisterOrnaments };
