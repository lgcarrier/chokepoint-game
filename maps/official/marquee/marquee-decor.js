
// Beaux-Arts details follow the surveyed openings and floor levels. All
// dimensions are metres. The audience looks east (+X) towards the proscenium.
function marqueeDecor(draw,over,kit,print,fixtures) {
  const {box,beam,lathe,face}=draw;
  function bulb(x,y,z,r,target=draw){
    target.lathe(kit.lamp,x,y,z,[[0,r*.5],[r*.7,r],[r*1.42,r*.82],[r*1.98,.012]],8);
  }
  function fixture(x,y,z,radius,gain,tint=0xffce87){fixtures.push({x,y,z,radius,gain,tint});}
  function chandelier(x,y,z,ceiling,r,target=draw){
    const {lathe,beam}=target;
    // Central stem, a tapered basket of glass beads, and individual chains
    // tensioned between rings make the hanging geometry read as one fixture.
    const crown=y+r*1.13;
    beam(kit.brass,[x,y+r*.61,z],[x,ceiling,z],.048,.048,8);
    lathe(kit.brass,x,crown-.14*r,z,[[0,r*.15],[.10*r,r*.22],[.18*r,r*.17],[.26*r,r*.07]],12);
    const at=(a,rad,dy)=>[x+Math.cos(a)*r*rad,y+dy*r,z+Math.sin(a)*r*rad];
    for(let j=0;j<12;j++){
      const a=2*Math.PI*j/12;
      const points=[at(a,.13,1.04),at(a,.29,.83),at(a,.55,.65),at(a,.92,.53)];
      for(let n=0;n<points.length-1;n++)beam(kit.brass,points[n],points[n+1],r*.012,r*.013,5);
      if(j%2===0){
        for(const [rad,dy] of [[.31,.818],[.47,.71],[.65,.622]]){const pos=at(a,rad,dy);
          lathe(kit.crystal,...pos,[[0,r*.016],[.033*r,.028*r],[.065*r,.012*r]],5);}
      }
      const ring=at(a,.70,.26),bow=at(a,.57,-.13),tail=at(a,.13,-.45);
      beam(kit.brass,ring,bow,.015*r,.017*r,5);beam(kit.crystal,bow,tail,.022*r,.027*r,5);
    }
    lathe(kit.gold,x,y-r*.46,z,[[0,.017],[.17*r,.08*r],[.32*r,.15*r],[.40*r,.08*r],[.69*r,.12*r],[1.1*r,.04*r]],12);
    for(const [radius,h] of [[.36,.02],[.70,.26],[.93,.53]]){
      const count=radius>.9?12:8;
      for(let j=0;j<count;j++){
        const a=2*Math.PI*j/count,b=2*Math.PI*(j+1)/count;
        const p=(q,height,s=radius)=>[x+Math.cos(q)*r*s,y+r*height,z+Math.sin(q)*r*s];
        beam(kit.gold,p(a,h),p(b,h),.028*r,.037*r,5);
        if(radius>.69){
          beam(kit.brass,p(a,h-.2,.17),p(a,h-.20,radius*.84),.034*r,.040*r,6);
          beam(kit.gold,p(a,h-.20,radius*.84),p(a,h,radius),.023*r,.027*r,6);
          const [xx,yy,zz]=p(a,h);
          lathe(kit.gold,xx,yy-.012,zz,[[0,.065*r],[.04*r,.10*r],[.07*r,.055*r]],8);
          bulb(xx,yy+.054*r,zz,.079*r,target);
        }
        const [xx,yy,zz]=p(a,h);
        lathe(kit.crystal,xx,yy-r*.36,zz,[[0,.011],[.13*r,.057*r],[.25*r,.032*r],[.36*r,.012]],5);
      }
    }
    fixture(x,y,z,r*6.3,1.72);
  }
  function column(x,y,z,r,h,target=draw){
    const profile=[[0,1.06],[.11,1.06],[.14,1.19],[.23,1.20],[.30,1.02],[.36,1.06],[.42,.89],
      [h*.32,.84],[h*.73,.76],[h-.70,.76],[h-.64,.91],[h-.57,.93],[h-.52,.83],
      [h-.42,1.04],[h-.33,1.16],[h-.21,1.22],[h-.12,1.19],[h-.11,1.31],[h,1.31]];
    target.lathe(kit.marble,x,y,z,profile.map(([v,s])=>[v,s*r]),16,Math.PI/16);
    for(const [v,s] of [[.29,1.07],[h-.64,.95],[h-.19,1.26]])
      target.lathe(kit.brass,x,y+v,z,[[0,s*r],[.044,s*r]],16);
    if(r>.27&&h>4){
      const low=y+h-.74,high=y+h-.19;
      // Acanthus leaves curve out of the capital. The larger lobes are
      // stone, with a recessed gilt vein running up the spine.
      for(let j=0;j<12;j++){
        const a=2*Math.PI*j/12,cs=Math.cos(a),sn=Math.sin(a);
        const at=(rr,v,u)=>[x+cs*rr*r-sn*u,v,z+sn*rr*r+cs*u];
        const foot=at(.82,low,0),crest=at(1.25,high,.007),mid=at(1.13,low+.29,0);
        const l=at(.98,low+.26,-r*.18),right=at(.98,low+.26,r*.18);
        target.face(kit.marble,[foot,l,crest,mid],[cs,0,sn],.91);
        target.face(kit.marble,[foot,mid,crest,right],[cs,0,sn]);
        target.beam(kit.brass,mid,crest,.010,.012,5);
      }
      for(let j=0;j<4;j++){
        const a=(j+.5)*Math.PI/2,cx=x+Math.cos(a)*r*.98,cz=z+Math.sin(a)*r*.98;
        target.lathe(kit.marble,cx,high-.08,cz,[[0,r*.18],[.05,r*.24],[.12,r*.20],[.15,r*.14]],8);
      }
    }
    for(let j=0;j<8;j++){
      const a=2*Math.PI*j/8;
      target.beam(kit.brass,[x+.88*r*Math.cos(a),y+.48,z+.88*r*Math.sin(a)],
        [x+.75*r*Math.cos(a),y+h-.73,z+.75*r*Math.sin(a)],.013,.013,5);
    }
  }
  function roseYZ(x,y,z,r,target=draw){
    for(let j=0;j<10;j++){
      const a=j*2*Math.PI/10,b=a+Math.PI/10;
      const p=(q,s,dx)=>[x+dx,y+Math.sin(q)*r*s,z+Math.cos(q)*r*s];
      target.face(kit.gold,[p(a,0,-.05),p(a-.21,.58,-.13),p(a,1,0),p(b,.56,-.13)],[-1,0,0],j%2?.88:1);
    }
    target.beam(kit.brass,[x-.15,y,z],[x-.26,y,z],r*.22,r*.22,12);
  }
  function proscenium(portal){
    const x=portal.plane,mid=(portal.start+portal.end)/2,rx=(portal.end-portal.start)/2-.22;
    const top=Math.min(13.15,portal.height-.08),rise=2.72,spring=top-rise;
    // Each band has an actual projected edge. The recessed reveal stays visible
    // in profile from the stage and the raised gallery.
    const arc=(a,w,height,depth)=>[x+depth,spring+(rise+height)*Math.sin(a),mid+(rx+w)*Math.cos(a)];
    for(const [w0,w1,dy0,dy1,depth,mat] of [[-.25,-.10,-.35,-.16,-.50,kit.gold],[-.10,.08,-.16,.07,-.36,kit.walnut],
      [.08,.26,.07,.25,-.46,kit.brass],[.26,.77,.25,.72,-.41,kit.plaster],[.77,.95,.72,.88,-.57,kit.gold],[.95,1.1,.88,1.03,-.31,kit.walnut]]){
      for(let j=0;j<52;j++){
        const a=j*Math.PI/52,b=(j+1)*Math.PI/52;
        const lo=arc(a,w0,dy0,depth),hi=arc(b,w0,dy0,depth);
        face(mat,[lo,hi,arc(b,w1,dy1,depth),arc(a,w1,dy1,depth)],[-1,0,0]);
        face(mat,[lo,hi,arc(b,w0,dy0,.14),arc(a,w0,dy0,.14)],[0,-Math.sin((a+b)/2),-Math.cos((a+b)/2)],.81);
      }
    }
    for(let j=1;j<20;j++){
      const at=arc(Math.PI*j/20,.53,.48,-.48);
      roseYZ(...at,.23);
    }
    for(const side of [-1,1]){
      const cz=mid+side*(rx+.53);
      box(kit.walnut,x-.24,0,cz-1.05,x+.25,spring+.15,cz+1.05);
      for(const offset of [-.52,.52])column(x-.39,.02,cz+offset,.38,spring-.02);
      for(const h of [1.18,4.15,7.15])roseYZ(x-.50,h,cz,.28);
    }
    // A sculpted shell and paired leaf sprays crown the arch. The tips
    // sit below the ceiling, entirely above the surveyed opening.
    for(const side of [-1,1]){
      for(let k=0;k<12;k++){
        const z=mid+side*(.62+k*.46),h=12.04+.98*Math.sin(k*.213);
        const at=(u,v,d)=>[x-d,h+v,z+u*side];
        for(const s of [-1,1]){
          const root=at(0,0,.63),tip=at(.85,.32*s,.65),ridge=at(.47,.11*s,.79);
          face(kit.giltEdge,[root,at(.35,.27*s,.62),tip,ridge],[-1,0,0]);
          face(kit.giltLeaf,[root,ridge,tip,at(.46,-.017*s,.61)],[-1,0,0]);
        }
      }
    }
    for(let i=-6;i<=6;i++){
      const a=i*.169,at=(t,f,d)=>[x-d,11.88+1.53*Math.cos(t)*f,mid+1.74*Math.sin(t)*f];
      const foot=at(a,0,.73),tip=at(a,1,.78),spine=at(a,.72,1.03);
      for(const s of [-1,1])face(s>0?kit.giltEdge:kit.fasciaBronze,[foot,at(a+.091*s,.87,.724),tip,spine],[-1,0,0]);
    }
    roseYZ(x-.91,spring+rise+.24,mid,.59);
    // Weighted velvet wings pinch at the gold tiebacks and open towards the stage.
    for(const side of [-1,1]){
      const n=49,levels=18;
      function cloth(j,k){
        const t=j/n,u=k/levels,pinch=Math.exp(-((u-.30)**2)/.019);
        const width=(2.45+3.05*u**2-.96*pinch);
        return [x+.6+(.19+.11*u)*Math.sin(t*Math.PI*12+u*.65),1.24+u*(top-.76-1.24),
          mid+side*(rx+.02-width*t)];
      }
      for(let j=0;j<n;j++)for(let k=0;k<levels;k++)face(kit.velvet,[cloth(j,k),cloth(j+1,k),cloth(j+1,k+1),cloth(j,k+1)],[-1,0,0],.80+.19*Math.sin(j*12*Math.PI/n+.4));
      for(let j=0;j<n;j++)beam(kit.gold,cloth(j,5),cloth(j+1,5),.035,.035,5);
    }
    // A second scalloped band follows the first at a shallower sag.
    // Double cords and silk tassels close each tie-back.
    for(const side of [-1,1]){
      const end=mid+side*(rx-1.24);
      const at=t=>[x+.12-.047*Math.sin(t*Math.PI),3.73-t*.93,end+side*t*.23];
      beam(kit.giltEdge,[x+.69,3.57,end],at(0),.051,.051,8);
      beam(kit.brass,at(0),at(1),.04,.043,7);
      const [xx,yy,zz]=at(1);
      lathe(kit.gold,xx,yy-.52,zz,[[0,.16],[.37,.075],[.4,.096],[.52,.053]],10);
    }
    const n=144;
    function valance(i,upper){
      const t=i/n,scallop=Math.abs(Math.sin(t*Math.PI*4));
      return [x+.30+Math.sin(t*Math.PI*70)*.15,top-(upper?-.17:1.34+1.26*scallop-.85*Math.sin(t*Math.PI)),mid+rx*(2*t-1)];
    }
    for(let j=0;j<n;j++){
      face(kit.velvet,[valance(j,false),valance(j+1,false),valance(j+1,true),valance(j,true)],[-1,0,0],.74+.24*Math.abs(Math.sin(j*2.1)));
      const fringe=(i,h)=>{
        const [px,py,pz]=valance(i,false);
        return [px-.045,py+h,pz];
      };
      beam(kit.gold,fringe(j,0),fringe(j+1,0),.043,.042,5);
      face(kit.giltLeaf,[fringe(j,.15),fringe(j+1,.15),fringe(j+1,.19),fringe(j,.19)],[-1,0,0]);
      if(j%3===0)beam(kit.brass,fringe(j,0),fringe(j,-.16),.032,.071,5);
    }
    for(let z=portal.start+.44;z<portal.end;z+=1.16){
      if(z>mid-2.72&&z<mid+2.72)continue;
      box(kit.ink,x+.16,1.2,z-.20,x+.46,1.29,z+.20);
      beam(kit.lamp,[x+.22,1.30,z-.14],[x+.22,1.30,z+.14],.046,.046,6);
    }
    for(const z of [mid-9,mid,mid+9])fixture(x+2.5,3.65,z,9.4,1.93);
    // A full-size painted drop is flown just in front of the working bridge.
    // Its batten stays above the stage route. Matching wings below it sit
    // tightly against the solid wall on either side of the scenery door.
    const clothX=75.62,base=4.35,high=top-.43;
    print(2,[[clothX,base,mid-13.2],[clothX,base,mid+13.2],[clothX,high,mid+13.2],[clothX,high,mid-13.2]],[-1,0,0],1,draw,[.03,.22,.97,.95]);
    const back=(z,y,offset=.023)=>[clothX+offset,y,z];
    // Unpainted muslin is sewn in vertical strips. The fly-side view shows
    // those seams, the head batten and the ties that actually lift the cloth.
    for(let i=0;i<12;i++){
      const z0=mid-13.2+i*2.2,z1=z0+2.2;
      face(kit.plaster,[back(z0,base),back(z1,base),back(z1,high),back(z0,high)],[1,0,0],.59+(i%3)*.026);
      face(kit.chalk,[back(z0,base,.027),back(z0+.026,base,.027),back(z0+.026,high,.027),back(z0,high,.027)],[1,0,0],.51);
    }
    beam(kit.sceneryWood,[clothX,high,mid-13.37],[clothX,high,mid+13.37],.065,.083,8);
    for(let z=mid-12.88;z<mid+13.2;z+=1.18){
      beam(kit.brass,back(z,high-.09,.045),back(z,high+.045,.06),.012,.014,6);
    }
    beam(kit.walnut,[clothX,base-.04,mid-13.2],[clothX,base-.04,mid+13.2],.065,.065,8);
    for(const z of [mid-12,mid,mid+12])beam(kit.ink,[clothX,high,z],[clothX,13.42,z],.024,.024,5);
    // Velvet masking legs are behind the drop on the solid wall. End at
    // the sill of the higher bridge openings and outside the scenery door.
    for(const [z0,z1] of [[mid-14,mid-4.18],[mid+5.18,mid+14]]){
      const at=(j,y)=>[81.65+.077*Math.cos(j*1.34),y,z0+(z1-z0)*j/64];
      for(let j=0;j<64;j++){
        face(kit.velvetDark,[at(j,1.215),at(j+1,1.215),at(j+1,7.51),at(j,7.51)],[-1,0,0],.81+.18*Math.sin(j*1.34));
        for(const y of [1.34,1.51])beam(kit.brass,at(j,y),at(j+1,y),.025);
      }
      beam(kit.brass,at(0,7.53),at(64,7.53),.085,.085,8);
      for(const a of [0,64])beam(kit.giltLeaf,at(a,1.21),at(a,7.53),.061,.063,8);
    }
    // A pleated teaser masks the fly grid from the stalls. The reverse is
    // lined so the finished edge also reads from the catwalk.
    for(const side of [-1,1]){
      const pt=(j,y)=>[clothX-.21+.108*Math.cos(j*.79),y,mid+side*(12.89+j*.111)];
      for(let j=0;j<32;j++){
        const corners=[pt(j,base),pt(j+1,base),pt(j+1,high),pt(j,high)];
        for(const sign of [-1,1])face(kit.velvetDark,corners,[sign,0,0],.76+.22*Math.sin(j*.79));
        beam(kit.gold,pt(j,base+.12),pt(j+1,base+.12),.034);
      }
      beam(kit.giltEdge,pt(0,base),pt(0,high),.05);
      beam(kit.ink,pt(0,high),pt(32,high),.095);
      beam(kit.ink,pt(32,high),pt(32,13.5),.034);
    }
    box(kit.walnut,clothX-.156,high,mid-16.51,clothX+.081,high+.25,mid+16.51);
    box(kit.giltLeaf,clothX-.206,high+.097,mid-16.51,clothX-.143,high+.17,mid+16.51);
    for(const z of [mid-9,mid,mid+9])fixture(77.1,6.6,z,8.9,1.75);
  }
  function tier(tier){
    // Sweep a carved balcony front around the same ellipse and door breaks as
    // the walkable gallery. Endpoint normals make adjacent castings meet at a
    // true mitre, including the mitres on the inspection cut.
    const {y,inner,thickness}=tier;
    const cx=inner[0][0],cz=(inner[0][1]+inner.at(-1)[1])*.5;
    const rx=cx-Math.min(...inner.map(p=>p[0])),rz=Math.abs(inner.at(-1)[1]-cz);
    function inward([x,z]){
      const dx=(cx-x)/(rx*rx),dz=(cz-z)/(rz*rz),mag=Math.hypot(dx,dz);
      return [dx/mag,dz/mag];
    }
    for(const rail of tier.rails){
      const [x,z]=rail.a,[X,Z]=rail.b,dx=X-x,dz=Z-z,length=Math.hypot(dx,dz),height=rail.height;
      if(length<.01)continue;
      const na=inward(rail.a),nb=inward(rail.b),nx=(na[0]+nb[0])*.5,nz=(na[1]+nb[1])*.5;
      const p=(t,h,d)=>[x+t*dx+(na[0]+t*(nb[0]-na[0]))*d,y+h,z+t*dz+(na[1]+t*(nb[1]-na[1]))*d];
      // From the coffered underside out over the lower roll, up the canted
      // frieze to two projecting gilded beads and the velvet-padded handrail.
      const under=-thickness,profile=[
        [under,-.49,kit.walnut],[under-.017,.11,kit.walnut],
        [under+.009,.21,kit.brass],[under+.067,.285,kit.giltLeaf],
        [under+.109,.294,kit.giltEdge],[under+.153,.256,kit.fasciaBronze],
        [under+.202,.207,kit.walnut],[-.11,.206,kit.fasciaBronze],
        [-.085,.275,kit.giltEdge],[-.022,.274,kit.giltLeaf],
        [.006,.211,kit.fasciaBronze],[height*.61,.183,kit.fasciaBronze],
        [height*.64,.255,kit.giltLeaf],[height*.69,.271,kit.giltEdge],
        [height*.735,.230,kit.fasciaBronze],[height*.78,.241,kit.giltLeaf],
        [height*.83,.269,kit.giltEdge],[height*.875,.259,kit.brass],
        [height*.90,.192,kit.walnut],[height*.97,.166,kit.velvetDark],
        [height,.09,kit.seatWelt],[height,-.092,kit.velvetDark],
        [height*.92,-.14,kit.walnut],[.04,-.14,kit.walnut],[0,-.12,kit.brass],
      ];
      for(let i=1;i<profile.length;i++){
        const [h,d]=profile[i-1],[hh,dd,material]=profile[i];
        const hint=[nx*(hh-h),d-dd,nz*(hh-h)];
        face(material,[p(0,h,d),p(1,h,d),p(1,hh,dd),p(0,hh,dd)],hint);
      }
      if(length>.59){
        const inset=Math.min(.12/length,.14);
        face(kit.houseTimber,[p(inset,.11,-.145),p(1-inset,.11,-.145),p(1-inset,height*.78,-.145),p(inset,height*.78,-.145)],[-nx,0,-nz]);
        for(const h of [.12,height*.76])beam(kit.fasciaBronze,p(inset,h,-.153),p(1-inset,h,-.153),.017,.017,5);
        for(const t of [inset,1-inset])beam(kit.fasciaBronze,p(t,.12,-.153),p(t,height*.76,-.153),.017,.017,5);
      }
      // The cast ornaments are leaves with a central ridge. Their tips,
      // shoulders and hilts project different distances from the bronze bed.
      function leaf(u,h,du,dh,width,base=.224){
        const magnitude=Math.hypot(du,dh),sx=-dh/magnitude*width,sy=du/magnitude*width;
        const at=(off,v,depth)=>p((u+off)/length,h+v,depth);
        const root=at(0,0,base),tip=at(du,dh,base+.023);
        const l=at(du*.53+sx,dh*.53+sy,base+.021),r=at(du*.53-sx,dh*.53-sy,base+.021);
        const ridge=at(du*.50,dh*.50,base+.094);
        face(kit.giltLeaf,[root,l,ridge],[nx,0,nz],.89);
        face(kit.giltEdge,[root,ridge,r],[nx,0,nz],.95);
        face(kit.giltLeaf,[l,tip,ridge],[nx,0,nz]);
        face(kit.giltEdge,[ridge,tip,r],[nx,0,nz],.94);
      }
      if(length>.48){
        const count=Math.max(1,Math.round(length/2.15));
        for(let k=0;k<count;k++){
          const mid=length*(k+.5)/count,pitch=length/count;
          const base=height*.071,size=Math.min(.41,height*.53);
          // Central palmette, flanked by leaf sprays curling up a bronze stem.
          for(let petal=-3;petal<=3;petal++){
            const a=petal*.214;
            leaf(mid,base,size*Math.sin(a),size*Math.cos(a),.039,.238);
          }
          for(const sign of [-1,1]){
            function stem(t){
              return [mid+sign*pitch*(.09+.378*t),base+.100+.108*Math.sin(t*Math.PI*1.5)+.061*t];
            }
            for(let j=0;j<8;j++){
              const [u,v]=stem(j/8),[U,V]=stem((j+1)/8);
              face(kit.giltEdge,[p(u/length,v-.017,.241),p(U/length,V-.017,.241),p(U/length,V+.021,.268),p(u/length,v+.021,.268)],[nx,0,nz]);
            }
            for(const t of [.19,.40,.62,.82]){
              const [u,v]=stem(t);
              leaf(u,v,sign*Math.min(pitch*.097,.17),.126+.064*(1-t),.033,.246);
            }
          }
          // A little gilt console turns under the lip; the soffit and ogee
          // remain visible at oblique angles instead of ending on a flat image.
          const skirt=[[-.18,.083],[under+.07,.23],[under-.008,.12],[under-.038,-.06],[under+.033,-.35],[under+.09,-.38]];
          const half=Math.min(.12/length,.11),t=mid/length;
          for(let j=1;j<skirt.length;j++){
            const [a,d]=skirt[j-1],[b,e]=skirt[j];
            face(j===2?kit.giltEdge:kit.fasciaBronze,[p(t-half,a,d),p(t+half,a,d),p(t+half,b,e),p(t-half,b,e)],[nx*(b-a),d-e,nz*(b-a)]);
          }
        }
      }
      const index=tier.fullRails.indexOf(rail);
      if(index%4===2&&length>1.15){
        // Shielded lamps skim the gilt from below. A pale lens sits inside
        // its bronze housing and the playable deck gets a warm aisle pool.
        const t=.50,position=p(t,-thickness+.104,.292);
        const a=p(t-.11/length,-thickness+.10,.298),b=p(t+.11/length,-thickness+.10,.298);
        beam(kit.fasciaBronze,a,b,.052,.042,8);
        beam(kit.lamp,p(t-.082/length,-thickness+.092,.338),p(t+.082/length,-thickness+.092,.338),.022,.021,6);
        fixture(position[0]-nx*.9,y+.77,position[2]-nz*.9,4.8,.67);
      }
      for(const [t,pt,sign] of [[0,rail.a,-1],[1,rail.b,1]]){
        if(tier.rails.some(other=>other!==rail&&[other.a,other.b].some(q=>Math.hypot(q[0]-pt[0],q[1]-pt[1])<.005)))continue;
        const hint=[sign*dx,0,sign*dz],back=-.13;
        for(let i=1;i<profile.length-3;i++){
          const [h,d]=profile[i-1],[hh,dd,m]=profile[i];
          if(hh-h>.001)face(m,[p(t,h,back),p(t,h,d),p(t,hh,dd),p(t,hh,back)],hint);
        }
      }
    }
  }
  function wallSconce(x,y,z,axis,sign){
    const n=axis==='x'?[0,sign]:[sign,0];
    const tangent=[n[1],-n[0]];
    const v=(t,dy,d)=>[x+t*tangent[0]+d*n[0],y+dy,z+t*tangent[1]+d*n[1]];
    const shield=[v(-.11,-.14,0),v(0,-.27,0),v(.11,-.14,0),v(.13,.11,0),v(0,.20,0),v(-.13,.11,0)];
    draw.face(kit.brass,shield,[n[0],0,n[1]]);
    beam(kit.gold,v(0,-.10,.006),v(0,-.125,.185),.037,.047,7);
    beam(kit.gold,v(0,-.125,.185),v(0,.04,.35),.033,.045,7);
    lathe(kit.brass,x+n[0]*.33,y,z+n[1]*.33,[[0,.06],[.14,.10],[.19,.17]],8);
    bulb(x+n[0]*.33,y+.15,z+n[1]*.33,.114);
    fixture(x+n[0]*.50,y+.3,z+n[1]*.50,6.1,.72);
  }
  return {bulb,fixture,chandelier,column,roseYZ,proscenium,tier,wallSconce};
}

// The room lining is laid out one floor at a time. The public hall's large
// mirrors, and the auditorium's silk and walnut boxes, share the portal bays
// but stop before the jambs. Relief and metal highlights sit on plaster faces.
function marqueeInteriorLining(draw,kit,print,f,lo,hi,room,houseLevels){
  const {p,strip,normal,start,end}=f,span=end-start;
  const band=(m,a,b,y,h,t,d)=>strip(draw,m,a,b,y,h,t,d);
  const mould=(m,a,b,y,h,t)=>band(m,a,b,y,h,t,t*2);
  const at=(m,points)=>draw.face(m,points,normal);
  const levels=[lo,...(room==='auditorium'?houseLevels.filter(y=>y>lo+.35&&y<hi-1.65):[]),hi];
  if(room==='auditorium'&&hi>5.5){
    // The house wall is warm shaded plaster with a low dark dado. Reserve
    // the strong red for the actual cushions and the luminous gold for the
    // projecting balcony faces; the rear shell reads through the seat rows.
    const width=end-start;
    for(let k=1;k<levels.length;k++){
      const base=levels[k-1],head=levels[k],height=head-base;
      if(height<1.10)continue;
      const cap=head-.18,dado=base+.90;
      band(kit.housePlaster,start,end,base+.35,height-.36,.013,.026);
      band(kit.walnut,start,end,base+.35,.55,.032,.052);
      band(kit.brass,start,end,dado,.041,.055,.075);
      band(kit.walnut,start,end,cap-.055,.095,.081,.11);
      band(kit.fasciaBronze,start,end,cap+.044,.041,.097,.12);
      const bays=Math.max(1,Math.round(width/4.0)),step=width/bays;
      for(let i=0;i<bays;i++){
        const right=start+(i+1)*step,left=right-step,c=(right+left)*.5;
        if(step<1.4)continue;
        const half=step*.386,foot=dado+.13,headRoom=cap-.26-foot;
        if(headRoom>.55){
          const shoulder=foot+headRoom*.63,rise=headRoom*.36;
          // A raised compound arch frames amber silk, with a dark shadow
          // bead behind the pale gesso and an independently illuminated key.
          const arch=(t,dh=0,depth=.072)=>{
            const u=1-Math.abs(t),ogee=u*u*(3-2*u)+.145*Math.sin(u*2*Math.PI);
            return p(c+half*t,shoulder+rise*ogee+dh,depth);
          };
          for(let j=0;j<12;j++){
            const t=j/6-1,u=(j+1)/6-1;
            at(kit.houseSilk,[p(c+half*t,foot,.048),p(c+half*u,foot,.048),arch(u,0,.048),arch(t,0,.048)]);
            draw.beam(kit.walnut,arch(t,0,.074),arch(u,0,.074),.065,.066,6);
            draw.beam(kit.giltLeaf,arch(t,.025,.116),arch(u,.025,.116),.032,.036,6);
          }
          for(const u of [c-half,c+half]){
            band(kit.walnut,u-.067,u+.067,foot,shoulder-foot,.064,.075);
            band(kit.giltLeaf,u-.025,u+.025,foot,shoulder-foot,.109,.047);
          }
          band(kit.brass,c-half-.075,c+half+.075,foot-.044,.075,.076,.103);
          draw.face(kit.giltLeaf,[arch(-.082,.002,.13),arch(0,.139,.25),arch(.082,.002,.13),arch(0,-.084,.17)],normal);
        }
        if(i>0){
          band(kit.houseTimber,left-.109,left+.109,dado+.04,cap-dado-.15,.102,.169);
          for(const off of [-.062,0,.062])band(kit.fasciaBronze,left+off-.013,left+off+.013,dado+.12,cap-dado-.39,.193,.032);
          band(kit.brass,left-.162,left+.162,cap-.24,.103,.117,.236);
          band(kit.giltLeaf,left-.195,left+.195,cap-.14,.069,.138,.262);
          if((i+k)%3===0){
            const lampY=dado+headRoom*.53;
            const [lx,ly,lz]=p(left,lampY+.023,.359);
            draw.beam(kit.brass,p(left,lampY-.209,.179),p(left,lampY-.12,.356),.041,.036,7);
            draw.lathe(kit.giltLeaf,lx,ly-.17,lz,[[0,.052],[.072,.123],[.116,.097]],9);
            draw.lathe(kit.lamp,lx,ly-.064,lz,[[0,.066],[.059,.098],[.187,.076],[.238,.018]],9);
          }
        }
      }
    }
    return;
  }
  for(let level=1;level<levels.length;level++){
    const bottom=levels[level-1],top=levels[level],height=top-bottom;
    if(height<1.60)continue;
    const foyer=room==='foyer',dado=bottom+(foyer?1.16:.91);
    const cornice=top-(foyer?.57:.32);
    mould(kit.walnut,start,end,bottom+.35,dado-bottom-.35,.052);
    for(const [y,h,d,mat] of [[bottom+.36,.057,.071,kit.brass],[dado-.135,.105,.088,kit.walnut],[dado-.030,.044,.126,kit.gold],
      [cornice,.10,.065,kit.walnut],[cornice+.10,.061,.108,kit.brass],[top-.13,.115,.18,kit.marble]])
      mould(mat,start,end,y,h,d);
    const count=Math.max(1,Math.round(span/(foyer?4.62:4.22)));
    for(let i=0;i<count;i++){
      const a=start+span*i/count,b=start+span*(i+1)/count,w=b-a,c=(a+b)/2;
      if(w<1.15)continue;
      for(const u of [a+.13,b-.13])band(kit.brass,u-.023,u+.023,bottom+.45,dado-bottom-.61,.073,.034);
      for(const y of [bottom+.45,dado-.16])band(kit.brass,a+.13,b-.13,y,.028,.073,.034);
      if(height<2.72)continue;
      const foot=dado+.19,spring=foyer?Math.min(cornice-1.2,bottom+3.32):Math.max(foot+.40,cornice-.74);
      const rise=foyer?Math.min(w*.36,.90):.47,half=w*(foyer?.36:.375);
      const xy=(j,rad,extra,depth)=>{const q=Math.PI*j/18;return p(c+rad*Math.cos(q),spring+(rise+extra)*Math.sin(q),depth);};
      // The ivory frame has a dark reveal inside its lip and a shallow arched head.
      const aperture=[p(c-half,foot,.062),p(c+half,foot,.062)];
      for(let j=0;j<=18;j++)aperture.push(xy(j,half,0,.062));
      at(foyer?kit.marble:kit.velvetDark,aperture);
      for(const u of [c-half,c+half]){band(kit.walnut,u-.048,u+.048,foot,spring-foot,.073,.061);band(kit.gold,u-.021,u+.021,foot,spring-foot,.106,.043);}
      band(kit.brass,c-half-.09,c+half+.09,foot-.057,.063,.082,.116);
      for(let j=0;j<18;j++){
        at(kit.brass,[xy(j,half,0,.095),xy(j+1,half,0,.095),xy(j+1,half+.10,.10,.095),xy(j,half+.10,.10,.095)]);
        if(j%3===1)at(kit.gold,[xy(j,half+.019,.019,.105),xy(j+1,half+.019,.019,.105),xy(j+1,half+.064,.064,.105),xy(j,half+.064,.064,.105)]);
      }
      if(foyer&&height>5.3){
        const artLow=spring+rise+.46,artTop=cornice-.31;
        const visualBay=Math.floor((a+b)/7.5);
        if(artTop-artLow>1.0&&visualBay%3===0){
          const aw=w*.38;
          band(kit.walnut,c-aw-.065,c+aw+.065,artLow-.066,artTop-artLow+.132,.055,.086);
          // Insets contain sections of a continuous pastoral frieze, in arched
          // plaster frames. The crops vary with the wall position.
          const illustration=visualBay%2===0?3:4;
          const right=aw*(normal[2]-normal[0]);
          print(illustration,[p(c-right,artLow,.104),p(c+right,artLow,.104),p(c+right,artTop,.104),p(c-right,artTop,.104)],normal,.89,draw);
          for(const u of [c-aw,c+aw])band(kit.gold,u-.030,u+.030,artLow-.035,artTop-artLow+.070,.116,.055);
          for(const y of [artLow,artTop])band(kit.gold,c-aw-.027,c+aw+.027,y-.030,.060,.116,.055);
        }else if(artTop-artLow>1.0){
          const midY=(artLow+artTop)*.5,rx=Math.min(w*.246,1.10),ry=Math.min((artTop-artLow)*.38,1.17);
          const oval=(j,scale,offset)=>p(c+rx*scale*Math.cos(j*Math.PI/20),midY+ry*scale*Math.sin(j*Math.PI/20),offset);
          const relief=Array.from({length:40},(_,j)=>oval(j,1,.067));
          draw.face(kit.marble,relief,normal,.82);
          for(let j=0;j<40;j++){
            draw.beam(kit.brass,oval(j,1.03,.09),oval(j+1,1.03,.09),.023,.028,5);
            draw.beam(kit.gold,oval(j,.90,.10),oval(j+1,.90,.10),.015,.019,5);
          }
          // Cast lyres alternate with the framed opera posters. The curved
          // arms wind outwards from their common heel around seven brass strings.
          for(const side of [-1,1]){
            const path=[[-.37,.08],[-.23,.34],[.03,.46],[.23,.37],[.39,.42],[.47,.53]];
            for(let j=1;j<path.length;j++){
              const at=([dy,du])=>p(c+side*du*rx,midY+dy*ry,.133);
              draw.beam(kit.walnut,at(path[j-1]),at(path[j]),.045,.057,7);
            }
          }
          for(let j=-3;j<=3;j++)draw.beam(kit.brass,p(c+rx*j*.091,midY-.21*ry,.13),p(c+rx*j*.091,midY+.27*ry,.13),.011,.011,5);
          draw.beam(kit.gold,p(c-.43*rx,midY+.28*ry,.134),p(c+.43*rx,midY+.28*ry,.134),.035,.035,6);
          draw.beam(kit.gold,p(c-.20*rx,midY-.28*ry,.134),p(c+.20*rx,midY-.28*ry,.134),.033,.033,6);
        }
      }
      if(!foyer){
        // Box-wall mouldings have a shallow raised panel below each silk inset.
        const halfInner=half*.85;
        for(const u of [c-halfInner,c+halfInner])band(kit.brass,u-.015,u+.015,foot+.14,spring-foot-.10,.087,.022);
        band(kit.brass,c-halfInner,c+halfInner,foot+.14,.026,.087,.022);
      }
      if(i>0){
        band(kit.marble,a-.15,a+.15,dado+.01,cornice-dado-.025,.091,.182);
        band(kit.brass,a-.20,a+.20,cornice-.17,.096,.117,.24);
      }
      // Individual dentils cast small shadows along the continuous cornice.
      const dentils=Math.max(2,Math.round(w/.42));
      for(let j=0;j<dentils;j++){
        const u=a+(j+.5)*w/dentils;
        band(kit.marble,u-.061,u+.061,top-.25,.12,.101,.20);
      }
    }
  }
}

function marqueePublicCeilings(body,roof,kit,print,decor,houseRoof){
  const marble=kit.marble,gold=kit.gold,walnut=kit.walnut;
  // Two longitudinal entablatures physically seat the column capitals. The
  // cross arches have a carved soffit, projecting keystone, and attached spring.
  for(const x of [19.3,34]){
    roof.box(marble,x-.88,9.54,21.2,x+.88,9.96,75.8);
    roof.box(kit.brass,x-.93,9.52,21.2,x+.93,9.59,75.8);
    roof.box(kit.gold,x-.99,9.81,21.2,x+.99,9.91,75.8);
  }
  for(const z of [34.8,45,55.5,68.5]){
    const p=(j,delta,side)=>{const t=j/28;return [19.28+14.76*t,8.51+1.17*Math.sin(t*Math.PI)+delta,z+side];};
    for(let j=0;j<28;j++){
      const a=p(j,0,-.21),b=p(j+1,0,-.21),A=p(j,0,.21),B=p(j+1,0,.21);
      roof.face(marble,[a,b,B,A],[0,-1,0]);
      for(const s of [-.21,.21]){
        roof.face(marble,[p(j,0,s),p(j+1,0,s),p(j+1,.26,s),p(j,.26,s)],[0,0,s]);
        roof.beam(gold,p(j,.055,s),p(j+1,.055,s),.022,.030,5);
      }
    }
    for(const x of [19.3,34]){
      roof.box(marble,x-.65,8.44,z-.37,x+.65,9.73,z+.37);
      roof.box(kit.brass,x-.71,8.46,z-.42,x+.71,8.53,z+.42);
      if(z===34.8){
        const side=x<26?-1:1,wall=side<0?17.12:35.88;
        for(const [y,h,w,m] of [[8.78,.76,.34,marble],[8.67,.11,.393,gold],[8.46,.21,.33,marble]])
          roof.box(m,Math.min(x,wall),y,z-w,Math.max(x,wall),y+h,z+w);
        for(const s of [-1,1]){
          const at=t=>[wall-side*(1.92*t*t+.038),7.03+1.45*(1-(1-t)**2),z+s*.257];
          for(let j=0;j<8;j++){
            const a=at(j/8),b=at((j+1)/8);
            roof.face(marble,[a,b,[b[0],8.48,b[2]],[a[0],8.48,a[2]]],[0,0,s]);
            roof.beam(kit.brass,a,b,.041,.051,6);
            if(s===1)roof.face(marble,[a,b,[b[0],b[1],z-.257],[a[0],a[1],z-.257]],[-side,-1,0]);
          }
        }
      }
    }
    roof.box(gold,26.42,9.62,z-.29,26.92,9.96,z+.29);
  }

  // A shallow, actually curved oval plafond. Its outer cornice springs into
  // the hall below its roof, with standing clearance above the upper gallery.
  // Keep the low spring and its coving wholly over the void in the last
  // circle. The high outer ceiling gives the raised rows full headroom.
  const cx=53.6,cz=46.5,rx=11.7,rz=16.75,segments=64,rings=8;
  const p=(radius,j,offset=0)=>{
    const a=2*Math.PI*j/segments;
    return [cx+rx*radius*Math.cos(a),houseRoof-.06-1.02*radius*radius+offset,cz+rz*radius*Math.sin(a)];
  };
  const fresco=print.material;
  const uv=(point)=>[(2.002+.996*(.5+(point[0]-cx)/(rx*2)))/4,(.002+.996*(.5+(point[2]-cz)/(rz*2)))/2];
  for(let i=0;i<rings;i++)for(let j=0;j<segments;j++){
    const inner=i/rings,outer=(i+1)/rings;
    const pts=i?[p(inner,j),p(outer,j),p(outer,j+1),p(inner,j+1)]:[p(0,j),p(outer,j),p(outer,j+1)];
    roof.face(fresco||kit.district,pts,[0,-1,0],.91+.08*(1-outer),fresco?pts.map(uv):undefined);
  }
  for(let j=0;j<segments;j++){
    const rim=(r,h,k)=>{
      const a=2*Math.PI*k/segments;
      return [cx+(rx+r)*Math.cos(a),houseRoof-h,cz+(rz+r)*Math.sin(a)];
    };
    for(const [r,h,R,H,m] of [[0,1.079,.15,.96,kit.brass],[.15,.96,.28,.63,kit.marble],
      [.28,.63,.40,.24,kit.housePlaster],[.40,.24,.48,.026,kit.marble]]){
      roof.face(m,[rim(r,h,j),rim(r,h,j+1),rim(R,H,j+1),rim(R,H,j)],[0,-1,0]);
    }
  }
  for(const [r,mat,thick] of [[1.008,marble,.14],[1.0,gold,.077],[.968,walnut,.069],[.947,gold,.045],[.67,kit.brass,.040],[.21,gold,.045],[.12,marble,.088]]){
    for(let j=0;j<segments;j++)roof.beam(mat,p(r,j,-.025),p(r,j+1,-.025),thick,thick*.8,6);
  }
  for(let i=0;i<24;i++){
    const ang=i*segments/24;
    for(let r=2;r<8;r++){
      const a=p(r/8,ang,-.022),b=p((r+1)/8,ang,-.022);
      roof.beam(kit.brass,a,b,r>5?.026:.017,.020,5);
    }
    const lamp=p(.965,ang,-.13);
    roof.lathe(kit.brass,...lamp,[[0,.15],[.07,.17],[.11,.09]],8);
    decor.bulb(lamp[0],lamp[1]-.07,lamp[2],.072,roof);
  }
  roof.lathe(gold,cx,houseRoof-.34,cz,[[0,.19],[.06,.36],[.14,.30],[.18,.57],[.23,.65]],20);
  decor.chandelier(cx,houseRoof-2.86,cz,houseRoof-.24,1.91,roof);
  // The chandeliers have a visible attachment at the centre of each ceiling rose.
  for(const [x,y,z,r] of [[26.5,10,32,.58],[26.5,10,50,.68],[26.5,10,68,.64],[42,10.8,13,.43],[52,10.8,13,.43]])
    roof.lathe(gold,x,y-.16,z,[[0,.115],[.032,r*.42],[.07,r*.4],[.105,r],[.14,r*1.02]],16);
}

function marqueeFoyerInlay(draw,kit) {
  const y=.019,x0=18.62,x1=34.39,z0=31,z1=73.5;
  const strip=(x,z,X,Z,mat)=>draw.face(mat,[[x,y,z],[X,y,z],[X,y,Z],[x,y,Z]],[0,1,0]);
  for(const [inset,w,m] of [[0,.115,kit.walnut],[.16,.047,kit.brass],[.29,.083,kit.brass]]){
    strip(x0+inset,z0+inset,x0+inset+w,z1-inset,m);strip(x1-inset-w,z0+inset,x1-inset,z1-inset,m);
    strip(x0+inset+w,z0+inset,x1-inset-w,z0+inset+w,m);strip(x0+inset+w,z1-inset-w,x1-inset-w,z1-inset,m);
  }
  for(const [x,z,r] of [[26.5,47.8,2.03],[26.5,66.7,2.52]]){
    const circle=(i,radius,h=y+.005)=>[x+Math.cos(i*Math.PI/24)*radius,h,z+Math.sin(i*Math.PI/24)*radius];
    for(let i=0;i<48;i++){
      for(const [a,b,m] of [[.98,1,kit.brass],[.91,.965,kit.walnut],[.85,.883,kit.brass],[.36,.39,kit.brass]])
        draw.face(m,[circle(i,a*r),circle(i+1,a*r),circle(i+1,b*r),circle(i,b*r)],[0,1,0]);
    }
    for(let i=0;i<12;i++){
      const a=i*4,peak=circle(a,.79*r),left=circle(a-1.8,.28*r),right=circle(a+1.8,.28*r),center=[x,y+.006,z];
      draw.face(kit.walnut,[left,peak,center],[0,1,0]);draw.face(kit.brass,[right,peak,center],[0,1,0]);
    }
  }
}

function marqueeOperaBox(draw,kit,print,decor,loge,ceiling){
  const {x,y,z,radiusZ}=loge,back=67.77,w=radiusZ;
  const scale=(ceiling-y)/3.42,level=h=>y+h*scale;
  // The portières hang on the stage wall behind the seats. Their open centre
  // exposes the upholstered lining and there is room to enter from the side.
  const stageSide=z<48?1:-1;
  // The proscenium pilaster already forms the blind-side jamb. Terminate
  // the box lining against its face and reserve the small column for the entry.
  const north=z-w+(stageSide<0?.43:0),south=z+w-(stageSide>0?.43:0);
  draw.box(kit.walnut,back-.11,level(.045),north,back,level(3.29),south);
  draw.box(kit.seatShadow,back-.138,level(.19),north+.13,back-.115,level(3.12),south-.13);
  for(const h of [.76,1.04,2.84])draw.box(kit.walnut,back-.179,level(h),north+.16,back-.133,level(h+.054),south-.16);
  for(const delta of [-1,1]){
    const pole=delta<0?north+.14:south-.14;
    if(delta!==stageSide)decor.column(back-.21,y,pole,.13,3.27*scale);
    for(let j=0;j<11;j++){
      const point=(s,t)=>[back-.25-.072*Math.cos(s*4.5*Math.PI),
        level(.12+t*3.08),pole-delta*(.63-.40*Math.sin(t*Math.PI)+.21*t)*s];
      draw.face(kit.velvet,[point(j/11,0),point((j+1)/11,0),point((j+1)/11,1),point(j/11,1)],[-1,0,0],.8+.16*Math.cos(j*1.18));
    }
  }
  draw.beam(kit.brass,[back-.19,level(3.20),north],[back-.19,level(3.20),south],.061,.061,8);
  const front=loge.front,segments=front.length-1;
  // A deep timber soffit darkens the seat recess; the rounded apron above it
  // carries the next box. Its opening remains clear from its side gallery.
  for(let j=0;j<segments;j++){
    const a=front[j],b=front[j+1],low=level(3.18),high=ceiling;
    const frontAt=(v,h)=>[v[0]-.009,h,v[1]],rearAt=(v,h)=>[back,h,v[1]];
    draw.face(kit.walnut,[frontAt(a,low),frontAt(b,low),rearAt(b,low),rearAt(a,low)],[0,-1,0],.68);
    draw.face(kit.walnut,[frontAt(a,high),frontAt(b,high),rearAt(b,high),rearAt(a,high)],[0,1,0]);
    const norm=[(a[0]+b[0])/2-x,0,(a[1]+b[1])/2-z];
    draw.face(kit.brass,[frontAt(a,low),frontAt(b,low),frontAt(b,high),frontAt(a,high)],norm,.84);
    draw.beam(kit.gold,frontAt(a,low+.045),frontAt(b,low+.045),.034,.033,6);
  }
  for(const rail of loge.rails){
    let [nx,nz]=[rail.b[1]-rail.a[1],rail.a[0]-rail.b[0]],len=Math.hypot(nx,nz);nx/=len;nz/=len;
    const mid=[(rail.a[0]+rail.b[0])/2,(rail.a[1]+rail.b[1])/2];
    if((mid[0]-x)*nx+(mid[1]-z)*nz<0){nx=-nx;nz=-nz;}
    const p=(t,h,offset)=>[rail.a[0]+t*(rail.b[0]-rail.a[0])+nx*offset,y+h,rail.a[1]+t*(rail.b[1]-rail.a[1])+nz*offset];
    const H=rail.height;
    for(const [bot,top,m,offset] of [[0,.15*H,kit.giltEdge,.123],[.15*H,.73*H,kit.fasciaBronze,.070],[.73*H,.84*H,kit.giltLeaf,.103],[.84*H,.92*H,kit.giltEdge,.122],[.92*H,H,kit.velvetDark,.105]]){
      draw.face(m,[p(0,bot,offset),p(1,bot,offset),p(1,top,offset),p(0,top,offset)],[nx,0,nz]);
      draw.face(kit.walnut,[p(0,bot,-.07),p(1,bot,-.07),p(1,top,-.07),p(0,top,-.07)],[-nx,0,-nz]);
      draw.face(m,[p(0,top,-.07),p(1,top,-.07),p(1,top,offset),p(0,top,offset)],[0,1,0]);
    }
    if(rail.curved){
      draw.beam(kit.giltEdge,p(0,.73*H,.089),p(1,.73*H,.089),.023,.023,6);
      for(const h of [.18*H,.65*H])draw.beam(kit.giltLeaf,p(0,h,.083),p(1,h,.083),.017,.017,5);
    }
  }
  // A carved shell sits on each bowed rail. The centre gold ridge and lobes
  // converge at the base, like the relief on the proscenium capitals.
  const [fx,fz]=front[Math.floor(segments/2)];
  for(let j=-4;j<=4;j++){
    const a=j*.198,tip=[fx-.125,y+.38+.33*Math.cos(a),fz+.45*Math.sin(a)];
    draw.face(kit.gold,[[fx-.11,y+.28,fz],[fx-.17,y+.42+.17*Math.cos(a),fz+.24*Math.sin(a)-.046],tip,
      [fx-.16,y+.42+.17*Math.cos(a),fz+.24*Math.sin(a)+.046]],[-1,0,0]);
  }
  decor.wallSconce(back-.14,level(2.17),z,'z',-1);
}

function marqueeInteriorProp(draw,kit,prop){
  const [x,y,z]=prop.position,[w,h,d]=prop.size,co=Math.cos(prop.yaw||0),si=Math.sin(prop.yaw||0);
  const p=(u,v,t)=>[x+w*u*co+d*t*si,y+v*h,z-w*u*si+d*t*co];
  const rod=(m,a,b,r,s=r,n=7)=>draw.beam(m,p(...a),p(...b),r,s,n);
  function block(m,u,v,t,U,V,T){
    const c=[[u,v,t],[U,v,t],[U,v,T],[u,v,T],[u,V,t],[U,V,t],[U,V,T],[u,V,T]].map(q=>p(...q));
    const normals=[[0,-1,0],[0,1,0],[-si,0,-co],[si,0,co],[-co,0,si],[co,0,-si]];
    for(const [i,indices] of [[0,[0,1,2,3]],[1,[4,5,6,7]],[2,[0,4,5,1]],[3,[3,7,6,2]],[4,[0,3,7,4]],[5,[1,2,6,5]]])
      draw.face(m,indices.map(j=>c[j]),normals[i]);
  }
  if(prop.kind==='orchestraChair'){
    block(kit.walnut,-.43,.42,-.44,.39,.50,.44);block(kit.velvetDark,-.38,.49,-.415,.355,.55,.415);
    for(const s of [-1,1]){
      rod(kit.walnut,[-.44,0,s*.445],[-.30,.95,s*.396],.026,.029);
      rod(kit.walnut,[.42,0,s*.44],[.31,.51,s*.36],.021,.023);
      rod(kit.brass,[-.39,.22,s*.41],[.38,.22,s*.41],.011,.011);
    }
    block(kit.walnut,-.36,.69,-.422,-.27,.98,.422);block(kit.velvetDark,-.27,.72,-.39,-.245,.945,.39);
  }else if(prop.kind==='timpani'){
    const radius=Math.min(w,d)*.474;
    for(let j=0;j<3;j++){
      const a=j*2*Math.PI/3;
      rod(kit.frame,[.42*Math.cos(a),.035,.42*Math.sin(a)],[.18*Math.cos(a),.37,.18*Math.sin(a)],.039,.031);
      const foot=p(.42*Math.cos(a),0,.42*Math.sin(a));
      draw.lathe(kit.rubber,...foot,[[0,.082],[.034,.082],[.064,.050]],8);
    }
    draw.lathe(kit.brass,x,y+h*.19,z,[[0,radius*.16],[h*.08,radius*.43],[h*.21,radius*.73],[h*.35,radius*.89],[h*.55,radius],[h*.61,radius*1.01]],24);
    draw.lathe(kit.walnut,x,y+h*.78,z,[[0,radius*1.017],[h*.09,radius*1.025]],24);
    draw.lathe(kit.chalk,x,y+h*.87,z,[[0,radius*.98],[h*.035,radius*.985]],24);
    for(let j=0;j<10;j++){
      const a=j*2*Math.PI/10;
      rod(kit.frame,[.448*Math.cos(a),.86,.448*Math.sin(a)],[.38*Math.cos(a),.54,.38*Math.sin(a)],.016,.019);
    }
    for(const sign of [-1,1]){
      rod(kit.wood,[.20,.933,sign*.23],[-.25,.95,sign*.05],.010,.010);
      const head=p(-.25,.943,sign*.05);
      draw.lathe(kit.chalk,...head,[[0,.016],[.012,.033],[.029,.033],[.041,.012]],8);
    }
  }else if(prop.kind==='uprightBass'){
    // A double bass is supported by its endpin and an A-frame; its waisted
    // body, scroll, f holes, bridge and four strings all appear at real scale.
    const outline=[[0,.119],[.29,.13],[.45,.19],[.46,.27],[.34,.33],[.27,.36],[.29,.40],[.39,.46],[.34,.52],[.19,.59],[.10,.61],
      [-.10,.61],[-.19,.59],[-.34,.52],[-.39,.46],[-.29,.40],[-.27,.36],[-.34,.33],[-.46,.27],[-.45,.19],[-.29,.13]];
    const front=outline.map(([a,b])=>p(.25,b,a)),back=outline.map(([a,b])=>p(-.27,b,a));
    const faceCenter=p(.30,.35,0),frontNormal=[co,0,-si];
    for(let j=0;j<front.length;j++){
      const k=(j+1)%front.length;
      draw.face(kit.sceneryWood,[faceCenter,front[j],front[k]],frontNormal,.87+(j%3)*.035);
      draw.face(kit.walnut,[back[j],back[k],front[k],front[j]],[si*(outline[j][0]),outline[j][1]-.35,co*(outline[j][0])]);
    }
    draw.face(kit.walnut,back,[-co,0,si]);
    rod(kit.frame,[0,.002,0],[0,.16,0],.011,.011);
    rod(kit.walnut,[.035,.51,0],[-.10,.931,0],.034,.047,8);
    rod(kit.ink,[.24,.40,0],[-.02,.89,0],.016,.042,6);
    block(kit.wood,.25,.27,-.136,.365,.29,.136);
    for(const s of [-1,-.33,.33,1])rod(kit.brass,[.35,.19,s*.047],[-.005,.92,s*.047],.0021,.0021,4);
    for(const sign of [-1,1]){
      rod(kit.ink,[.28,.315,sign*.20],[.28,.386,sign*.163],.006,.009);
      rod(kit.ink,[-.025,.86,sign*.04],[-.037,.86,sign*.165],.012,.014);
      rod(kit.ink,[-.065,.895,sign*.04],[-.068,.895,sign*.16],.012,.014);
      rod(kit.frame,[-.41,0,sign*.37],[-.25,.29,0],.020,.024);
    }
    const scroll=p(-.10,.918,0);
    draw.lathe(kit.walnut,...scroll,[[0,.036],[h*.023,.058],[h*.040,.049],[h*.056,.023]],10);
  }else if(prop.kind==='sceneryCrate'){
    block(kit.sceneryWood,-.475,.035,-.465,.475,.93,.465);
    for(const u of [-.45,.45])for(const t of [-.45,.45])block(kit.walnut,u-.038,.01,t-.038,u+.038,.99,t+.038);
    for(const v of [.07,.86])for(const t of [-.475,.475])block(kit.wood,-.49,v,t-.018,.49,v+.074,t+.018);
    for(const t of [-.48,.48])rod(kit.walnut,[-.41,.15,t],[.41,.83,t],.037,.056);
    for(const u of [-.26,0,.26])block(kit.wood,u-.102,.929,-.463,u+.102,.964,.463);
  }else if(prop.kind==='propCart'){
    for(const u of [-.38,.36])for(const t of [-.38,.38])rod(kit.rubber,[u-.021,.085,t],[u+.021,.085,t],h*.082,h*.082,12);
    block(kit.frame,-.47,.17,-.48,.47,.21,.48);block(kit.sceneryWood,-.455,.21,-.46,.455,.26,.46);
    for(const t of [-.41,.41])rod(kit.metal,[-.43,.22,t],[-.43,.92,t],.027,.027);
    rod(kit.ink,[-.43,.92,-.41],[-.43,.92,.41],.033,.033);
    block(kit.walnut,-.25,.26,-.34,.39,.49,.37);block(kit.sceneryWood,-.24,.49,-.35,.38,.64,.34);
    for(const u of [-.19,.29])block(kit.frame,u-.012,.259,-.353,u+.012,.646,.373);
  }else{
    // Workbench, shelf and tools stay inside the surveyed functional island.
    for(const u of [-.42,.42])for(const t of [-.39,.39])block(kit.walnut,u-.035,0,t-.048,u+.035,.72,t+.048);
    block(kit.sceneryWood,-.46,.19,-.43,.46,.23,.43);block(kit.wood,-.50,.69,-.5,.50,.79,.50);
    block(kit.frame,.19,.79,-.32,.365,.94,-.12);
    rod(kit.metal,[.12,.875,-.24],[.38,.875,-.24],.023,.023,7);
    block(kit.sceneryWood,-.37,.79,-.24,-.17,.92,.23);
    for(let j=0;j<3;j++){const at=p(-.05+.072*j,.79,.25);draw.lathe(j%2?kit.metal:kit.brass,...at,[[0,.055],[.11,.055],[.13,.058]],9);}
    for(const t of [-.27,-.11])rod(kit.wood,[.01,.81,t],[.17,.81,t+.06],.013,.015,6);
  }
}

function marqueeSceneShop(draw,kit,fixtures){
  // The paint shop has a bench-length rack fixed to the east wall. Markers,
  // implements and canvas rolls sit above the matching workbenches.
  const wallX=99.81;
  for(const [z0,z1,paint] of [[50.42,53.58,false],[56.86,59.94,true]]){
    const x=wallX-.024,lo=2.38,hi=3.66;
    draw.box(kit.walnut,x-.040,lo,z0,x,hi,z1);
    draw.box(kit.sceneryWood,x-.055,lo+.065,z0+.066,x-.040,hi-.064,z1-.066);
    for(const z of [z0+.14,z1-.14])for(const y of [lo+.13,hi-.12])
      draw.beam(kit.metal,[x-.062,y,z],[x-.075,y,z],.024,.024,8);
    draw.beam(kit.metal,[x-.084,hi-.28,z0+.15],[x-.084,hi-.28,z1-.15],.027,.027,6);
    for(let j=0;j<7;j++){
      const z=z0+.32+j*(z1-z0-.64)/6,hang=hi-.29;
      draw.beam(kit.frame,[x-.071,hang,z],[x-.138,hang-.042,z],.013,.015,5);
      if(paint){
        const drop=.26+(j%3)*.074,w=.047+(j%3)*.020;
        draw.beam(kit.walnut,[x-.13,hang-.020,z],[x-.13,hang-drop,z],.019,.019,6);
        draw.box(kit.metal,x-.159,hang-drop-.056,z-w,x-.105,hang-drop,z+w);
        draw.box(j%2?kit.chalk:kit.wood,x-.156,hang-drop-.142,z-w*.92,x-.109,hang-drop-.055,z+w*.92);
      }else if(j===2||j===4){
        draw.beam(kit.wood,[x-.13,hang-.04,z],[x-.13,hang-.50,z-.14],.024,.043,6);
        draw.beam(kit.frame,[x-.13,hang-.04,z-.10],[x-.13,hang-.07,z+.13],.044,.045,6);
      }else{
        draw.beam(kit.frame,[x-.128,hang-.08,z],[x-.128,hang-.51+(j%3)*.075,z+.058],.02,.024,6);
        draw.beam(kit.wood,[x-.128,hang-.16,z+.012],[x-.128,hang-.07,z],.025,.030,6);
      }
    }
    draw.box(kit.frame,x-.22,hi+.12,z0+.09,x+.018,hi+.17,z1-.09);
    draw.box(kit.lamp,x-.198,hi+.103,z0+.15,x-.093,hi+.121,z1-.15);
    fixtures.push({x:x-.49,y:hi+.02,z:(z0+z1)/2,radius:4.8,gain:.90,tint:0xffdfa9});
  }
  for(const [z0,z1] of [[41.8,47.4],[62.5,67.8]]){
    for(const z of [z0+.34,z1-.34]){
      draw.box(kit.frame,wallX-.038,1.95,z-.058,wallX+.014,5.60,z+.058);
      for(const y of [3.78,4.72])draw.beam(kit.metal,[wallX,y,z],[wallX-.35,y+.013,z],.025,.032);
    }
    for(let j=0;j<4;j++){
      const xx=wallX-.10-(j%2)*.15,yy=3.88+Math.floor(j/2)*.94;
      draw.beam(j%2?kit.sceneryWood:kit.chalk,[xx,yy,z0+.035],[xx,yy,z1-.08*j],.077,.077,9);
    }
  }
}

export { marqueeDecor, marqueeFoyerInlay, marqueeInteriorLining, marqueeInteriorProp, marqueeOperaBox, marqueePublicCeilings, marqueeSceneShop };
