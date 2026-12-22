
// One mipmapped cutout atlas shared by the coastal windbreak, the cloister
// gardens and the wild escarpment. Each quarter has its stem at bottom centre.
function cloisterSprays(T, random) {
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=1024;
  const c=canvas.getContext('2d'), tau=Math.PI*2;
  const between=(lo,hi)=>lo+random()*(hi-lo);
  function stem(x,y,X,Y,color,width){
    c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.strokeStyle=color;c.lineWidth=width;c.stroke();
  }
  function leaflet(x,y,a,l,w,color){
    c.save();c.translate(x,y);c.rotate(a);
    const paint=f=>'rgb('+color.map(v=>Math.round(v*f)).join(',')+')';
    const g=c.createLinearGradient(0,-w,0,w);
    g.addColorStop(0,paint(1));g.addColorStop(.46,paint(1.23));
    g.addColorStop(.53,paint(.74));g.addColorStop(1,paint(.98));
    c.fillStyle=g;c.beginPath();c.moveTo(0,0);
    c.bezierCurveTo(l*.24,-w,l*.53,-w,l,0);
    c.bezierCurveTo(l*.55,w,l*.16,w,0,0);c.fill();
    stem(0,0,l*.93,0,paint(1.34),1.6);c.restore();
  }
  // Flattened branching fans with short paired scale leaves. Openings between
  // the sprays are important at the sky edge of the cypress.
  function shoot(x,y,angle,len,level) {
    const dx=len*Math.cos(angle),dy=len*Math.sin(angle);
    stem(x,y,x+dx,y+dy,level?'#46512d':'#68753e',1.8+level*2);
    if(level){
      for(let i=0;i<10;i++){
        const t=(i+1)/11,side=i%2?1:-1;
        shoot(x+dx*t,y+dy*t,angle+side*between(.38,1.04),len*(.53-.24*t)*between(.8,1.19),level-1);
      }
      shoot(x+dx,y+dy,angle+between(-.14,.14),len*.28,level-1);
    }else{
      const light=between(36,79);
      for(let j=0;j<16;j++){
        const t=j/16,a=angle+(j%2?-1:1)*between(.28,.81),l=between(9,24)*(1.15-.56*t);
        const v=Math.floor(light+t*25);
        stem(x+dx*t,y+dy*t,x+dx*t+l*Math.cos(a),y+dy*t+l*Math.sin(a),
          'rgb('+(v-12)+','+(v+24)+','+(v-16)+')',between(2.9,6.1));
      }
    }
  }
  function bracts(x,y,rose){
    const offset=random()*tau;
    for(let j=0;j<3;j++)leaflet(x,y,offset+tau*j/3,between(23,37),26,
      rose?[between(186,248),between(29,87),between(94,164)]:[247,between(85,150),between(65,121)]);
    c.fillStyle='#ffefab';c.beginPath();c.arc(x,y,4,0,tau);c.fill();
  }
  for(let i=0;i<4;i++){
    c.save();c.translate(i%2*512,i>=2?512:0);
    c.beginPath();c.rect(5,5,502,502);c.clip();
    if(i===0){
      for(const a of [-.43,.39,-.04])shoot(256,505,-Math.PI/2+a,a===-.04?358:274,2);
    }else{
      for(const a of [-.70,.62,-.11]){
        const dx=Math.sin(a)*260,dy=-Math.cos(a)*(Math.abs(a)<.2?402:309);
        stem(256,505,256+dx,505+dy,'#685a2b',5);
        for(let j=0;j<12;j++){
          const t=.15+.075*j,x=256+t*dx,y=505+t*dy,l=between(59,107);
          const tone=between(68,119)+17*t;
          leaflet(x,y,-Math.PI/2+a+(j%2?1:-1)*between(.69,1.42),l,l*.41,
            [tone*.75,tone,tone*.43]);
        }
        if(i>1){
          for(let j=0;j<7;j++){
            const u=random()*tau,r=random()*57;
            bracts(256+dx+r*Math.cos(u),505+dy+r*Math.sin(u),i===2);
          }
        }
      }
    }
    c.restore();
  }
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  return new T.MeshStandardMaterial({name:'cloister-garden-sprays',map,
    side:T.DoubleSide,alphaTest:.39,vertexColors:true,roughness:.87});
}

function createCloisterGardens(G,layout,kit,draw,note) {
  const T=G.THREE,{polygon,beam}=draw,{cos,sin}=Math,tau=2*Math.PI;
  let seed=9016;
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const sprays=cloisterSprays(T,rnd);
  const uv=[0,1,2,3].map(i=>{
    const u=(i%2)*.5,v=i<2?.5:0;
    return [[u+.004,v+.004],[u+.496,v+.004],[u+.496,v+.496],[u+.004,v+.496]];
  });
  function spray(index,base,tip,width,shade){
    const edge=(p,f)=>p.map((v,k)=>v+width[k]*f);
    polygon(sprays,[edge(base,-.5),edge(base,.5),edge(tip,.5),edge(tip,-.5)],[0,1,0],shade,uv[index]);
  }
  function scrub(x,y,z,size){
    for(let j=0;j<12;j++){
      const a=j*2.4,s=size*(.52+rnd()*.47),r=.26+.55*rnd();
      spray(1,[x,y,z],[x+cos(a)*s*r,y+s*(1.2-r*.68),z+sin(a)*s*r],
        [-sin(a)*s*.81,.13*s,cos(a)*s*.81],.58+.54*rnd());
    }
  }
  // Each trunk is set in the local grade. The radial tree grates are flush
  // with the cobbles, including the three sloping reaches of the west lane.
  function treeWell(x,z,f){
    const p=(i,r,h)=>{
      const u=x+cos(i*tau/32)*r,v=z+sin(i*tau/32)*r;
      return [u,layout.grade(f,u,v)+h,v];
    };
    for(let i=0;i<32;i++){
      const band=(m,r,R,h,t,shade)=>polygon(m,[p(i,r,h),p(i+t,r,h),p(i+t,R,h),p(i,R,h)],[0,1,0],shade);
      band(kit.gravel,.05,.48,.004,1,.27);
      band(kit.darkStone,.48,.57,.009,.979,.87+.11*rnd());
      band(kit.iron,.28,.32,.018,1,.83);
      band(kit.iron,.44,.48,.018,1,.81);
      band(kit.iron,.32,.44,.017,.36,.93);
      if(i%3===0)scrub(...p(i,.214,.003),.08+.12*rnd());
    }
  }
  function cypress(x,y,z,w,h,d){
    const ground=layout.at(x,z),phase=rnd()*tau;
    const skirt=.21+rnd()*.052,lean=.08+.09*rnd();
    const radius=Math.max(.51,Math.min(w,d)*.48);
    const p=(a,r,t)=>[x+cos(a)*r+lean*t*t,y+t*h,z+sin(a)*r+.053*sin(t*5+phase)*t];
    const rings=[[-.08,.235],[.016,.204],[.12,.153],[.36,.109],[.70,.043],[.967,.011]];
    for(let i=0;i<14;i++){
      const stem=(i,[t,r])=>p(i*tau/14+.25*t,r*(1+.083*cos(i*Math.PI)),t);
      for(let k=1;k<rings.length;k++){
        const lo=rings[k-1],hi=rings[k];
        polygon(kit.wood,[stem(i,lo),stem(i+1,lo),stem(i+1,hi),stem(i,hi)],
          [cos(i*tau/14),0,sin(i*tau/14)],.24+.35*rnd(),
          [[i*.125,lo[0]*h],[(i+1)*.125,lo[0]*h],[(i+1)*.125,hi[0]*h],[i*.125,hi[0]*h]]);
      }
    }
    if(ground)treeWell(x,z,ground);
    // The branches turn upward and narrow towards the crown. The lower
    // branches start inside the original collision post, above the root flare.
    const count=ground?136:92;
    for(let i=0;i<count;i++){
      const a=phase+i*2.39996+sin(i*3.81)*.21;
      const t=i/count,u=skirt+t*(.96-skirt);
      const reach=radius*(1-.92*t*t)*(.77+.42*rnd());
      const base=p(a,0,u-.069),elbow=p(a,reach*.68,u+.018),end=p(a,reach,u+(.136+.062*rnd())*(1-.60*t*t*t*t));
      if(i<19)beam(kit.wood,base,elbow,.031,.029);
      const spread=reach*(.80+rnd()*.42);
      spray(0,base,elbow,[-sin(a)*spread,.08,cos(a)*spread],.42+.27*rnd());
      for(const turn of [-.78,.57]){
        const b=a+turn+sin(t*6)*.24;
        spray(0,elbow,end,[-sin(b)*spread,.05*reach,cos(b)*spread],.68+.61*rnd());
      }
    }
    note('italian-cypress');
  }

  // Metres along the selected survey edges. Use the gaps between window
  // bays, and let the flowering leaders fan out over the stone coping.
  const gardens={
    'garden-edge-0-1':[4.6,12.5], 'garden-edge-3-1':[6.62,11.38],
    'garden-postern-edge-0-1':[3.1,9.3], 'garden-postern-edge-2-1':[5.3],
    'bell-court-edge-0-1':[10.8,18.15], 'bell-court-edge-1-3':[4.2],
    'bell-court-edge-2-3':[2.2], 'short-stairs-edge-3-1':[5.5],
    'cloister-edge-0-1':[10.65], 'cloister-edge-2-1':[5.35],
    'cloister-edge-1-4':[3.1,9.7], 'garden-colonnade-edge-3-1':[5.8],
    'cellar-cross-edge-1-2':[1.7], 'cellar-cross-edge-3-1':[3.4],
    'cellar-edge-1-3':[6.3], 'cellar-edge-2-1':[6.38],
    'gatehouse-edge-3-1':[2.5,7.45], 'gatehouse-edge-3-3':[6.49],
    'gatehouse-edge-1-1':[6.3,18.8], 'cistern-edge-0-1':[5],
    'cistern-east-edge-0-1':[6.5,11.3], 'cistern-stairs-edge-0-1':[4.9],
    'vault-apron-edge-1-1':[6.1,15.2], 'vault-apron-edge-3-2':[5.6],
    'coast-gate-edge-3-1':[4.5], 'coast-gate-edge-1-1':[4.7]
  };
  function wall(w){
    const lane=w.id.startsWith('cypress-bend-');
    const [x,y,z]=w.a,[X,Y,Z]=w.b,h=w.height,half=w.depth/2;
    const len=Math.hypot(X-x,Z-z),dx=(X-x)/len,dz=(Z-z)/len;
    const anchors=lane?(h>2?[len*.32,len*.76]:[len*.54]):gardens[w.id];
    if(!anchors)return;
    const p=(t,v,q)=>[x+dx*t+dz*q,y+(Y-y)*t/len+v,z+dz*t-dx*q];
    const low=w.kind==='parapet',damp=w.id.startsWith('cistern');
    for(const u of anchors){
      const blossom=damp||rnd()<(low?.48:.14)?1:rnd()<.73?2:3;
      const crown=Math.min(u,len-u,lane?2.34:low?1.65:1.45)-.35;
      const height=low?.52+rnd()*.42:h*(damp?.52:.75);
      for(const side of [1,-1]){
        // Shoots trail down each side from a common stem inside the coping.
        // Keep the lowest tips tight to the wall at shoulder height.
        const point=(a,v,off)=>p(u+a,h+v,side*(half+off));
        const count=side<0?6:lane?12:9;
        for(let j=0;j<count;j++){
          const f=2*j/(count-1)-1,phase=rnd()*tau;
          const drop=height*(.92-.52*Math.abs(f))*(.67+.5*rnd());
          const n=Math.ceil(drop/.16)+3;
          const knot=t=>{
            const a=f*crown*(.87+.12*cos(t*4))+.082*sin(t*6+phase);
            const v=.117-drop*t*t+.047*cos(t*6+phase);
            return [a,v,.104+.032*sin(phase+t*7)];
          };
          let prev=point(f*crown,.074,-half);
          for(let i=0;i<=n;i++){
            const t=i/n,[a,v,q]=knot(t),base=point(a,v,q);
            const s=i%2?1:-1;
            const right=[dx*.018,0,dz*.018];
            polygon(kit.wood,[prev,base,base.map((v,k)=>v+right[k]),prev.map((v,k)=>v+right[k])],[side*dz,0,-side*dx],.44);
            prev=base;
            const scale=(.27+.22*rnd())*(1-.36*t);
            const b=s*(.34+rnd()*.83),tilt=sin(phase+i*.47)*.084;
            const width=[dx*scale+dz*tilt,scale*b*.42,dz*scale-dx*tilt];
            const spread=v>-.05?.173:.144;
            const tip=point(a+scale*b*.68,v+scale*(t<.27?.59:-.82),spread+.033*rnd());
            const flowers=rnd()<(.57-.32*t);
            spray(flowers?blossom:1,base,tip,width,.66+.50*rnd());
          }
        }
      }
      note('garden-cascade');
    }
  }

  function landscape(){
    // Work outward from the retaining wall of the western hillside. A
    // fractured rock face ties the terrace lip to the eroded shoreline.
    const rim=[[1.7,29],[2.3,42],[.6,57],[2.92,70],[7.15,81.3],[16,90.7],[20.71,92.25]];
    function shelf([x,z]){return [x,Math.max(-.57,1.85-(z-38)*.10),z];}
    for(let i=0;i<41;i++){
      const a=40.76+(i%23)*.375,z=7.96+.063*sin(i*1.91);
      if(i<23)scrub(a,.496,z,.11+.18*rnd());
      else scrub(54.49,.496,9.82+(i-23)*.196,.13+.13*rnd());
    }
    const rock=new T.Mesh(new T.IcosahedronGeometry(1,0),kit.cliff);
    function outcrop(x,y,z,w,h,d){
      rock.position.set(x,y,z);rock.scale.set(w,h,d);
      rock.rotation.set(.08*sin(z),2*rnd(),.14*cos(x));draw.model(rock);
    }
    for(let i=1;i<rim.length;i++){
      const a=shelf(rim[i-1]),b=shelf(rim[i]),length=Math.hypot(a[0]-b[0],a[2]-b[2]);
      const nx=(a[2]-b[2])/length,nz=(b[0]-a[0])/length;
      let previous;
      const steps=Math.ceil(length/.78);
      for(let j=0;j<=steps;j++){
        const t=j/steps,[x,y,z]=a.map((v,k)=>v+(b[k]-v)*t);
        const crag=.34+.47*rnd()+.31*cos(z*.48);
        const p=(dist,h)=>[x+dist*nx,h,z+dist*nz];
        const top=p(crag*.46,y+.06+.19*rnd()),slope=[
          p(-.21,y-.21),top,p(.34+crag,y-.19-rnd()*.76),
          p(.45+crag*.72,-2.4-rnd()*.8),p(.64+crag,-5.24),p(.5+crag,-8.65)
        ];
        if(previous){
          for(let k=1;k<slope.length;k++){
            const shade=.61+.28*rnd(),normal=[nx,k<2?1:.21,nz];
            polygon(kit.cliff,[previous[k-1],slope[k-1],slope[k]],normal,shade);
            polygon(kit.cliff,[previous[k-1],slope[k],previous[k]],normal,shade*.95);
          }
        }
        previous=slope;
        if(rnd()<.87)scrub(...top,.34+rnd()*.85);
        if(j%3===1)outcrop(...slope[2],1.28,1+rnd(),1.54);
        if(j%2===1)outcrop(...slope[4],1.18+1.41*rnd(),2.28,2.6);
      }
    }
    // A pocket of broken limestone supports the northern headland trees
    // beyond the last cultivated terrace.
    for(const [x,z] of [[28.7,3.3],[27.1,5.8],[32.9,5.6],[70.2,5.6],[73,5.5],[6.9,9],[5.2,12],[93.5,7.6]]){
      outcrop(x,-3.3,z,3.6,3.77,3.9);
    }
    for(const [x,z] of [[4.35,27.3],[4.01,35.5],[2.7,47],[3.22,60.1],[8.7,68.7],[15.4,80.1]]){
      const y=shelf([x,z])[1];
      outcrop(x,y-.71,z,1.24,.97,1.12);
      for(let i=0;i<8;i++){
        const a=i*.785;
        scrub(x+.46*cos(a),y-.19,z+.48*sin(a),.52+rnd()*.5);
      }
    }
    rock.geometry.dispose();

    // The signal station on the distant skerry is visible over the low sea
    // wall. Its hull closes below the lowest swell, beyond every route.
    const x=-74,z=17;
    function point(a,h,r){
      const edge=r*(1+.12*sin(a*3)+.077*sin(a*7)+.052*cos(13*a));
      return [x+edge*15*cos(a),h+edge*(1.52*sin(a*4)+.82*cos(a*17)),z+edge*23*sin(a)];
    }
    const rings=[[1,-9.2],[.86,-4.1],[.73,-1.5],[.49,.56],[.31,1.3],[0,1.3]];
    for(let i=0;i<48;i++){
      const a=i*tau/48,b=(i+1)*tau/48;
      for(let k=1;k<rings.length;k++){
        const [r,h]=rings[k-1],[R,H]=rings[k],normal=[cos(a),.46,sin(a)];
        const A=point(a,h,r),B=point(b,h,r),C=point(b,H,R),D=point(a,H,R);
        const mat=k<4?kit.cliff:kit.moss,shade=.43+rnd()*.22;
        polygon(mat,[A,B,C],normal,shade);
        if(R)polygon(mat,[A,C,D],normal,shade*.94);
        if(k===4)scrub(...D,.65+rnd()*1.13);
      }
    }
    function course(mat,h,H,r,R){
      for(let j=0;j<18;j++){
        const a=j*tau/18,b=(j+1)*tau/18;
        const p=(a,h,r)=>[x+cos(a)*r,h,z+sin(a)*r];
        const face=[p(a,h,r),p(b,h,r),p(b,H,R)];
        if(R)face.push(p(a,H,R));
        polygon(mat,face,[cos(a),0,sin(a)]);
      }
    }
    course(kit.limestone,.32,7.3,1.96,1.43);
    course(kit.tileEdge,7.3,9.3,1.43,1.26);
    course(kit.limestone,9.3,12,1.26,1.04);
    course(kit.iron,12,12.44,1.04,1.65);
    course(kit.iron,12.44,12.7,1.65,.87);
    course(kit.lantern,12.7,14.37,.87,.87);
    for(let j=0;j<8;j++){
      const X=x+cos(j*tau/8)*.88,Z=z+sin(j*tau/8)*.88;
      beam(kit.iron,[X,12.62,Z],[X,14.5,Z],.117);
    }
    course(kit.tileEdge,14.37,15.54,1.24,0);
    beam(kit.iron,[x,15,z],[x,16.25,z],.11);
    note('offshore-light');
  }
  return {cypress,wall,landscape};
}

export { createCloisterGardens };
