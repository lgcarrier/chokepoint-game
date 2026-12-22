import { createChasmMesher } from '../../shared/chasm-art.js';

// Render-only joinery. Dimensions use the existing wall faces, door pivots and
// column envelopes. The separate wings keep a close view from drawing every trim.
function buildChasmMonastery(T,root,layout,m) {
  let draw;
  const stats={staticDraws:0,triangles:0,wings:{},doors:0,crates:0,drums:0,lanterns:0};
  function wing(name,build){
    const group=new T.Group();group.name='chasm-'+name;
    draw=createChasmMesher(T,m);
    build();
    const batch=draw.build(group);
    // Distant trim is culled per wing. Only substantial forms need to cast.
    for(const mesh of group.children){
      if([m.gold,m.border,m.icicle,m.lamplight,m.rope,m.window].includes(mesh.material))mesh.castShadow=false;
    }
    root.add(group);stats.wings[name]=batch;
    stats.staticDraws+=batch.staticDraws;stats.triangles+=batch.triangles;
  }
  const block=(mat,x,y,z,w,h,d,shade=1)=>draw.box(mat,x-w/2,y,z-d/2,x+w/2,y+h,z+d/2,{shade});
  const rod=(mat,a,b,r,sides=6)=>draw.beam(mat,a,b,r,r,sides);
  // A local front elevation. u runs along the wall, v projects into the room.
  function bay(x,z,axis,sign){
    const p=(u,y,v)=>axis==='x'?[x+u,y,z+v*sign]:[x+v*sign,y,z+u];
    const n=axis==='x'?[0,0,sign]:[sign,0,0];
    const panel=(mat,u,y,v,w,h,d,shade)=>block(mat,...p(u,y,v),axis==='x'?w:d,h,axis==='x'?d:w,shade);
    function border(u,y,v,w,h,repeat=Math.round(w/h)){
      const a=u-w/2,b=u+w/2,rows=Math.max(1,Math.round(h/w));
      draw.face(m.border,[p(a,y,v),p(b,y,v),p(b,y+h,v),p(a,y+h,v)],n,1,
        [[0,0],[repeat,0],[repeat,rows],[0,rows]]);
    }
    // Gilt boss, faceted backplate and a captive drop ring.
    function pull(u,y,v,r){
      const pt=(a,radius,depth,dy=0)=>p(u+radius*Math.cos(a),y+radius*Math.sin(a)+dy,v+depth);
      rod(m.charcoal,p(u,y,v),p(u,y,v+.024),r*1.43,8);
      rod(m.bronze,p(u,y,v+.022),p(u,y,v+.046),r*1.17,12);
      rod(m.gold,p(u,y,v+.044),p(u,y,v+.088),r*.42,8);
      for(let j=0;j<16;j++){
        const a=j*Math.PI/8;
        rod(m.gold,pt(a,r,.085,-r),pt(a+Math.PI/8,r,.085,-r),.018,5);
      }
    }
    return {p,panel,border,pull};
  }
  function lantern(x,y,z,top){
    stats.lanterns++;
    rod(m.paint,[x,y+.27,z],[x,top,z],.025);
    draw.lathe(m.lamplight,x,y,z,[[-.213,.14],[-.14,.191],[.14,.191],[.211,.14]],8);
    for(const h of [-.23,.19])draw.lathe(m.bronze,x,y,z,[[h,.185],[h+.04,.207]],8);
    draw.lathe(m.paint,x,y,z,[[.23,.265],[.26,.26],[.33,.07]],8);
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4,dx=.192*Math.cos(a),dz=.192*Math.sin(a);
      rod(m.paint,[x+dx,y-.21,z+dz],[x+dx,y+.21,z+dz],.012,4);
    }
    draw.lathe(m.red,x,y,z,[[-.49,.047],[-.31,.025],[-.28,.061],[-.23,.033]],6);
  }
  // Flared snow guards rise over the two outer brackets. The underside follows
  // the same curve, including the fascia returns visible from the stairs.
  function canopy(x,y,z,w,d){
    const pr=(u,s,t,h)=>[x+u*(w/2-.52*t),y+h+.44*t+.31*Math.pow(Math.abs(u),5)*(1-.5*t),z+s*d*.5*(1-t)];
    const segments=Math.ceil(w/.48);
    for(const s of [-1,1]){
      for(let i=0;i<segments;i++){
        const a=i*2/segments-1,b=(i+1)*2/segments-1;
        const strip=(mat,t,lift,end,hint)=>draw.face(mat,[pr(a,s,t,lift),pr(b,s,t,lift),
          pr(b,s,end[0],end[1]),pr(a,s,end[0],end[1])],hint);
        strip(m.timber,0,0,[1,0],[0,-1,0]);
        strip(m.snow,0,.17,[1,.17],[0,1,0]);
        strip(m.paint,0,0,[0,.11],[0,0,s]);
        strip(m.snow,0,.11,[0,.17],[0,0,s]);
        rod(m.gold,pr(a,s,0,.038),pr(b,s,0,.038),.024,4);
        if(i%2===0)rod(m.paint,pr(a,s,0,.126),pr(a,s,1,.137),.06,5);
      }
      for(const u of [-1,1]){
        draw.face(m.red,[pr(u,s,0,0),pr(u,s,1,0),pr(u,s,1,.17),pr(u,s,0,.17)],[u,0,0]);
        rod(m.gold,pr(u,s,0,.08),pr(u*1.035,s,0,.25),.065);
      }
      const {panel,border}=bay(x,z+s*(d/2-.32),'x',s);
      panel(m.red,0,y-.3,0,w-.7,.35,.23);
      border(0,y-.26,.123,w-.8,.186);
      for(let j=-1;j<=1;j++)for(const side of [-1,1]){
        const u=(w/2-1.14)*side+j*.24;
        panel(m.jade,u,y-.41,-.17,.15,.145,.66);
        panel(m.gold,u,y-.37,.166,.106,.074,.025);
      }
    }
    block(m.paint,x,y+.49,z,w-.78,.16,.25);
    block(m.snow,x,y+.65,z,w-.81,.071,.24);
    for(const side of [-1,1])
      draw.lathe(m.gold,x+side*(w*.5-.58),y+.57,z,[[0,.12],[.12,.14],[.2,.072],[.31,.1],[.47,.009]],8);
  }
  function gates(){
    for(const leaf of layout.landmarks.filter(l=>l.kind==='doorLeaf')){
      const {position:[x,y,z],size:[w,h,d]}=leaf;
      stats.doors++;
      for(const s of [-1,1]){
        const {p,panel,border,pull}=bay(x+s*w/2,z,'z',s);
        for(let i=0;i<8;i++)panel(m.red,(i-3.5)*d/8,y+.018,.012,d/8-.009,h-.036,.022,.8+.19*Math.cos(2.8*i));
        for(const t of [.16,.48,.83]){
          panel(m.paint,0,y+t*h,.033,d+.02,h*.053,.031);
          for(let i=-3;i<=3;i++)rod(m.gold,p(i*.29,y+t*h+.086,.047),p(i*.29,y+t*h+.086,.074),.032,6);
        }
        for(const t of [.023,.924])border(0,y+h*t,.026,d-.035,.15,12);
        pull(x<18?.55:-.55,y+1.49,.03,.145);
      }
    }
    canopy(18,4.07,48.1,7.33,2.81);
    for(const s of [-1,1]){
      const {border,panel}=bay(18,48.1+.75*s,'x',s);
      panel(m.paint,0,3.31,.018,4.46,.45,.084);
      border(0,3.369,.067,4.31,.344,12);
    }
    for(const s of [-1,1])for(const x of [15.39,20.61]){
      lantern(x,3.10,48.1+1.06*s,3.82);
      block(m.red,x,.51,48.1+s*.852,.28,2.35,.073);
      bay(x,48.1+s*.893,'x',s).border(0,.55,0,.17,2.29,1);
    }
    for(const b of layout.boxes.filter(q=>q.id.startsWith('turn-')&&q.id.endsWith('-crown'))){
      const [x,,z]=b.min,[xx,y,zz]=b.max,mid=(x+xx)/2;
      canopy(mid,y+.24,(z+zz)/2,xx-x+1.32,3.14);
      for(const s of [-1,1]){
        const {panel,border}=bay(mid,s<0?z:zz,'x',s);
        for(const sign of [-1,1]){
          const center=sign*((xx-x)/2-.63);
          panel(m.red,center,y-3.65,.069,.57,2.73,.064);
          border(center,y-3.59,.107,.44,2.61,1);
          lantern(mid+center,y-.66,(z+zz)/2+1.23*s,y+.016);
        }
      }
    }
  }
  function yards(){
    for(const b of layout.boxes.filter(q=>q.id.endsWith('-screen'))){
      const [x,y,z]=b.min,[xx,yy,zz]=b.max;
      const mid=(x+xx)/2,width=(xx-x)/3;
      for(const s of [-1,1]){
        const {panel,border,pull}=bay(mid,s<0?z:zz,'x',s);
        for(const offset of [-width,0,width]){
          const w=width*.70,top=yy-.69,bottom=y+.63;
          for(const side of [-1,1]){
            panel(m.red,offset+side*w*.247,bottom,.086,w*.488,top-bottom,.023,.81);
            for(const dx of [.045,.456])panel(m.paint,offset+side*w*dx,bottom,.109,.077,top-bottom,.038);
          }
          panel(m.paint,offset,top-.152,.114,w,.145,.05);
          border(offset,top-.147,.142,w,.133);
          panel(m.paint,offset,bottom+.12,.114,w,.086,.046);
          pull(offset,y+1.46,.115,.13);
        }
        for(const u of [-width*.5,width*.5]){
          panel(m.red,u,yy-.31,.2,.16,.23,.39);
          lantern(mid+u,yy-.76,(s<0?z:zz)+s*.336,yy-.18);
        }
      }
    }
  }
  function cloister(){
    const posts=layout.boxes.filter(b=>b.id.startsWith('cloister-post-'));
    for(const b of posts){
      const x=(b.min[0]+b.max[0])/2,z=(b.min[2]+b.max[2])/2;
      block(m.red,x,4.97,z,1.105,.26,1.385);
      block(m.gold,x,4.94,z,1.111,.045,1.394);
      for(const s of [-1,1]){
        const {border,panel}=bay(x+s*.526,z,'z',s);
        border(0,5.011,.032,1.32,.18,7);
        for(const dz of [-.545,.545])panel(m.paint,dz,1.86,.018,.07,3.08,.047);
        for(const dz of [-.6,.6])rod(m.red,[x,4.81,z+dz],[x,5.58,z+dz*2.38],.115,4);
      }
    }
    // A dark coffered ceiling, painted frame and a proper suspension point
    // for each existing lantern, including the two offset bays.
    for(const x of [36.63,38.68,40.72]){
      block(m.paint,x,6.24,48,.23,.32,32);
      block(m.red,x,6.19,48,.26,.058,32);
    }
    for(const z of [32.35,36.4,40,43.65,47.5,50.85,54.25,57.4,59.4,63.4]){
      block(m.timber,38.68,5.83,z,4.54,.54,.26);
      block(m.red,38.68,5.76,z,4.56,.1,.28);
      for(const s of [-1,1])bay(38.68,z+s*.135,'x',s).border(0,5.91,0,4.42,.31,13);
    }
    for(const [x,y,z] of layout.cloisterLanterns){
      block(m.bronze,x,5.67,z,.22,.11,.21);
      draw.lathe(m.red,x,y,z,[[-.58,.068],[-.42,.03],[-.37,.072],[-.31,.035]],6);
    }
    for(const s of [-1,1]){
      const {panel,border}=bay(s<0?35.39:41.98,48,'z',s);
      panel(m.red,0,5.74,.034,32,.64,.107);
      border(0,5.85,.096,31.94,.385,72);
      for(let j=0;j<52;j++)panel(m.timber,(j-25.5)*.61,6.38,.13,.179,.228,.29);
    }
    // Drums are recessed between the piers on the solid west side. Their
    // mounting rails stop at each reveal, particularly the stair to site A.
    for(const [left,right] of [[33.4,35.3],[44.28,49.96],[51.37,56.69],[58.12,62.58]]){
      const z=(left+right)/2,w=right-left,count=Math.floor(w/.68);
      const {panel,border}=bay(35.88,z,'z',1);
      for(const y of [2.265,3.55]){
        panel(m.red,0,y,.183,w,.172,.39);
        panel(m.gold,0,y+.065,.379,w,.041,.03);
      }
      panel(m.timber,0,3.73,.097,w,1.53,.19);
      for(let i=0;i<count;i++){
        const t=w*((i+.5)/count-.5),pos=z+t;
        panel(m.red,t,3.78,.205,.076,1.28,.086);
        panel(m.paint,t,3.87,.19,.47,1.08,.045);
        for(const dy of [4.15,4.61])panel(m.red,t,dy,.231,w/count,.04,.052);
        rod(m.paint,[36.012,2.42,pos],[36.012,3.57,pos],.041);
        draw.lathe(m.bronze,36.012,2.52,pos,[[0,.13],[.06,.23],[.14,.247],[.8,.247],[.87,.23],[.93,.1]],12);
        for(const h of [2.65,2.77,3.17,3.27])
          draw.lathe(m.gold,36.012,h,pos,[[0,.252],[.037,.252]],12);
        for(let j=0;j<12;j++){
          const at=(a,y)=>[36.012+.25*Math.cos(a),y,pos+.25*Math.sin(a)];
          draw.face(m.border,[at(j*Math.PI/6,2.812),at((j+1)*Math.PI/6,2.812),
            at((j+1)*Math.PI/6,3.158),at(j*Math.PI/6,3.158)],
            [Math.cos((j+.5)*Math.PI/6),0,Math.sin((j+.5)*Math.PI/6)],1,
            [[j/3,0],[(j+1)/3,0],[(j+1)/3,1],[j/3,1]]);
        }
        stats.drums++;
      }
      border(0,5.057,.222,w,.19);
    }
  }
  function lotus(x,y,z,r,h,count,mat){
    for(let j=0;j<count;j++){
      const angle=(j+.5)*Math.PI*2/count,step=Math.PI/count;
      const point=(t,lift,out)=>[x+Math.cos(angle+t*step)*(r+out),y+lift,z+Math.sin(angle+t*step)*(r+out)];
      const edge=[point(0,0,0),point(.92,h*.41,.037),point(.64,h*.72,.034),
        point(0,h,-.014),point(-.64,h*.72,.034),point(-.92,h*.41,.037)];
      const crest=point(0,h*.51,.108);
      for(let i=0;i<edge.length;i++)draw.face(mat,[edge[i],edge[(i+1)%edge.length],crest],
        [Math.cos(angle),0,Math.sin(angle)],i<3?.98:.76);
    }
  }
  function relics(){
    for(const {kind,position:[x,y,z],size:[w,h]} of layout.landmarks){
      if(kind==='stupa'){
        for(const s of [-1,1])for(const axis of ['x','z']){
          const {panel,border}=bay(x,z,axis,s);
          panel(m.paint,0,.418,w*.496,w*.942,.115,.035);
          panel(m.gold,0,1.165,w*.429,w*.85,.069,.082);
          panel(m.red,0,1.265,w*.423,w*.833,.476,.056);
          border(0,1.301,w*.43,w*.818,.392,12);
          panel(m.gold,0,1.78,w*.421,w*.855,.065,.072);
          panel(m.paint,0,3.986,w*.16,w*.321,.267,.039);
          border(0,3.987,w*.165,w*.318,.266,6);
        }
        lotus(x,2.32,z,w*.384,.51,28,m.gold);
        for(const [dy,r] of [[2.3,.38],[3.67,.224],[4.46,.156]])
          draw.lathe(m.gold,x,y+dy,z,[[0,w*r],[.05,w*r+.04],[.082,w*r]],40);
        for(let j=0;j<12;j++){
          const yy=h*(.666+j*.018),r=w*(.157-j*.0087);
          draw.lathe(m.gold,x,y+yy,z,[[0,r+.014],[.026,r+.014]],24);
        }
      }
      if(kind==='bell'){
        lotus(x,y+h*.405,z,w*.345,.32,28,m.gold);
        for(let j=0;j<36;j++){
          const a=j*Math.PI/18;
          const point=(r,h)=>[x+r*Math.cos(a),y+h,z+r*Math.sin(a)];
          rod(m.gold,point(.889,.982),point(1.099,.507),.014,4);
        }
        // Seat the cantilever into the surviving eastern roof plate.
        block(m.timber,89.55,7.61,z,4.81,.38,.46);
        block(m.red,87.42,5.81,z,.426,.34,.415);
        rod(m.timber,[87.4,6.33,z],[89.2,7.74,z],.117,4);
        for(const dy of [3.78,4.11,5.54,5.75])block(m.gold,x,dy,z,.409,.089,.409);
        for(const dx of [-.18,.18])rod(m.red,[x+dx,3.7,z],[x+dx,5.84,z],.041);
      }
    }
  }
  function sanctuary(){
    for(const {id,kind,position:[x,y,z],size:[w,h]} of layout.landmarks){
      if(kind!=='pillar')continue;
      const tall=id.startsWith('sanctuary-');
      for(const dy of [.16,.734]){
        block(m.red,x,y+h*dy,z,w*.814,h*.079,w*.814);
        for(const t of [dy,dy+.074])block(m.gold,x,y+h*t,z,w*.819,.032,w*.819);
        for(const s of [-1,1])for(const axis of ['x','z'])
          bay(x,z,axis,s).border(0,y+h*dy+.036,w*.411,w*.795,h*.069,tall?2:8);
      }
      if(!tall)continue;
      for(const s of [-1,1]){
        const {panel,border}=bay(x,z,'x',s);
        for(const sign of [-1,1])panel(m.gold,sign*.385,1.91,.457,.041,3.83,.035);
        border(0,2.12,.465,.25,3.27,1);
      }
      for(let j=0;j<3;j++){
        const d=1.24+j*.43;
        block(j===1?m.paint:m.red,x,6.85+j*.23,z,d,.22,d);
        block(m.gold,x,7.015+j*.23,z,d+.015,.048,d+.015);
      }
    }
    // Trace the open window bays. The stiles stop on the solid stone returns,
    // leaving both the upper lights and the broken southern end open.
    for(const [a,b] of [[26,28.2],[32.8,35.4],[41,43]]){
      for(const z of [a-.09,b+.09])block(m.red,93.61,3.42,z,.26,a===41?1.21:2.95,.18);
      block(m.timber,93.58,3.392,(a+b)/2,.38,.192,b-a+.67);
      if(a!==41)block(m.red,93.63,6.355,(a+b)/2,.38,.21,b-a+.71);
    }
    const east=bay(93.72,37,'z',-1);
    for(let j=0;j<8;j++){
      const offset=(j-3.5)*3.68;
      east.panel(m.paint,offset,.69,.035,3.51,1.94,.096);
      east.panel(m.red,offset,.757,.088,3.38,1.79,.05,.67);
      for(let k=-3;k<=3;k++)east.panel(m.timber,offset+.448*k,.79,.119,.063,1.75,.057);
      east.border(offset,2.68,.062,3.54,.233);
    }
    // Gallery edges, gable carpentry and surviving roof plates.
    for(const s of [-1,1]){
      const {panel,border}=bay(81,s<0?21.95:22.5,'x',s);
      panel(m.red,0,6.23,.067,26,.68,.173);
      border(0,6.33,.161,25.88,.43,49);
      for(let i=-11;i<=11;i++){
        panel(m.timber,i*1.11,6.93,.134,.232,.58,.38);
        panel(m.gold,i*1.11,7.06,.334,.163,.17,.03);
      }
      for(const x of [68,94]){
        draw.beam(m.red,[x,8.22,22.22+s*.59],[81,13.9,22.22+s*.59],.218,.19);
        draw.beam(m.gold,[x,8.19,22.22+s*.82],[81,13.87,22.22+s*.82],.056,.042);
      }
    }
    for(const x of [73.5,77.5,81,84.5,89]){
      const h=5.6*(1-Math.abs(x-81)/13);
      block(m.red,x,7.74,21.91,.257,h+.43,.32);
      block(m.gold,x,7.9,21.91,.277,.146,.39);
    }
    // Split ends on the cantilevered rafters, within the broken roof line.
    for(const {material,points} of layout.roofFaces){
      if(material!=='rafter')continue;
      const [a,,b]=points;
      if(a[0]===81||b[0]===81)continue;
      const [x,y,z]=a[0]===68?b:a,s=x<81?1:-1;
      for(let i=0;i<3;i++){
        const zz=z+(i-1)*.071+(x<81?-.13:.13);
        const tip=.124+.12*(1+Math.sin(z*4.91+i*9.84));
        rod(m.timber,[x-.08*s,y-.13,zz],[x+tip*s,y-.145+.089*i,zz],.036,4);
      }
    }
    for(const x of [68,94]){
      // The longitudinal beam collects even the snapped rafters, well above
      // the sightline through the breach.
      block(m.paint,x,7.92,35.15,.31,.33,27.2);
      block(m.red,x,7.77,35.15,.42,.16,27.37);
      for(const s of [-1,1])bay(x,35.15,'z',s).border(0,7.97,.161,27.2,.22,96);
    }
    for(const z of [25.1,28.9,32.55,34.88,37.84]){
      for(const x of [68.04,93.96]){
        const sign=x<81?1:-1;
        rod(m.timber,[x,8.12,z],[x+sign*2,8.94,z],.106,4);
      }
    }
    for(const [x,y,z,top] of [[80.9,5.88,25.98,7.62],[89.75,5.91,35,7.64],[71,5.86,35,7.63]]){
      lantern(x,y,z,top);
      for(const dy of [.41,.54])block(m.gold,x,y+dy,z,.12,.043,.12);
    }
    for(const x of [78.3,80.65,83,85.35,87.6]){
      block(m.red,x,2.36,25.11,.18,.32,4.2);
      block(m.gold,x,2.48,27.222,.14,.089,.032);
    }
    bay(82.74,27.09,'x',1).border(0,2.739,.021,10.25,.224);
    for(const x of [69.06,78.16,84.4,92.57]){
      block(m.red,x,.44,21.859,.56,5.54,.191);
      bay(x,21.755,'x',-1).border(0,.67,0,.344,4.91,1);
    }
  }
  wing('prayer-hall',cloister);
  wing('relics',relics);
  wing('sanctuary',sanctuary);
  function gorge(){
    // Separate the load-bearing beams from the thin deck planks and tie the
    // overhang to each stone pier. All timbers stay beneath the existing span.
    for(const x of [48.1,50,51.9])block(m.paint,x,2.24,54,.31,.52,40);
    for(const z of [45,62,72]){
      block(m.timber,50,1.94,z,6.21,.33,.51);
      for(const x of [47.26,52.74]){
        rod(m.timber,[x,2.04,z],[x<50?49.17:50.83,.14,z],.153,4);
        block(m.paint,x,1.89,z,.27,.451,.565);
      }
      for(const x of [48.13,51.87])for(const s of [-1,1])
        rod(m.paint,[x,2.28,z+2*s],[x<50?49.2:50.8,.15,z],.13,4);
    }
    for(const {a,b} of layout.rails){
      const n=Math.round((b[2]-a[2])/2);
      for(let j=0;j<=n;j++){
        const t=j/n,x=a[0],z=a[2]+(b[2]-a[2])*t,y=5.63-1.58*Math.sin(Math.PI*t);
        if(j===0||j===n){
          block(m.red,x,5.19,z,.304,.232,.307);
          block(m.gold,x,5.37,z,.323,.044,.322);
          block(m.paint,x,5.68,z,.395,.125,.395);
          block(m.snow,x,5.802,z,.403,.063,.421);
          for(const dy of [3.43,3.486,3.542,3.598,3.654])
            draw.lathe(m.rope,x,dy,z,[[0,.193],[.025,.209],[.061,.196]],8);
        }else{
          for(const dy of [y,3+(y-3)*.52]){
            rod(m.bronze,[x,dy-.085,z],[x,dy+.085,z],.105,8);
            rod(m.rope,[x,dy-.08,z-.079],[x,dy+.09,z+.079],.038);
          }
          block(m.paint,x,3.06,z,.165,.118,.188);
        }
      }
    }
    // Freeze/thaw scars beneath solid edges, never through the passage.
    function fringe(x,z,y,dx,dz,count,maxHeight){
      for(let i=0;i<count;i++){
        const t=(i+.5+.22*Math.cos(5*i))/count;
        const h=maxHeight*(.61+.26*Math.sin(i*2.43+x)+.13*Math.cos(i*.61+z));
        const r=.017+h*.062;
        draw.lathe(m.icicle,x+dx*t,y-h,z+dz*t,[[0,.003],[.72*h,r*.79],[h+.07,r]],5);
      }
    }
    for(const x of [47.27,52.73])for(const z of [37.5,50,57,67.6])
      fringe(x,z,2.55,0,2.9,14,.81);
    for(const z of [50.9,56.1])for(const x of [55.52,64.51])
      fringe(x-.39,z,-.38,.78,0,8,.95);
    for(const s of [-1,1]){
      const z=s<0?50.895:56.105;
      for(let i=0;i<17;i++){
        const a=i*Math.PI/17+.011,b=(i+1)*Math.PI/17-.011;
        const p=(theta,r,v)=>[60+(4.16+r)*Math.cos(theta),-3.14+(1.79+r*.9)*Math.sin(theta),z+s*v];
        const lo=a-.012,hi=b+.012;
        draw.face(m.stone,[p(lo,.01,-.05),p(hi,.01,-.05),p(hi,.56,-.05),p(lo,.56,-.05)],[0,0,s],.44);
        draw.face(m.stone,[p(lo,.014,-.006),p(hi,.014,-.006),p(hi,.014,-.26),p(lo,.014,-.26)],[0,-1,0],.46);
        // Joint returns reach back into the masonry instead of leaving a
        // paper edge on the underside of the arch.
        draw.face(m.ashlar,[p(a,0,0),p(b,0,0),p(b,0,-.16),p(a,0,-.16)],[0,-1,0],.57);
        draw.face(m.stone,[p(a,.08,.01),p(a,.47,.01),p(b,.47,.01),p(b,.08,.01)],[0,0,s],.71+.07*Math.cos(i));
      }
    }
    for(const x of [56.25,63.9]){
      block(m.paint,x,-2.56,53.5,.182,.434,.25);
      lantern(x,-2.58,53.5,-2.05);
    }
    // Hang the crosswalks from paired stringers instead of filling the route
    // underneath. All trusswork stays at least 3.3 m above the lower ice.
    for(const ramp of layout.ramps.filter(r=>r.id==='pillar-ramp'||r.id==='bridge-to-cloister')){
      const [x,,z]=ramp.min,[xx,,zz]=ramp.max;
      const at=(t,d,drop)=>[x+(xx-x)*t,ramp.ya+(ramp.yb-ramp.ya)*t-drop,d];
      const n=Math.round((xx-x)/1.85);
      for(const edge of [z+.12,zz-.12]){
        for(const drop of [.2,.88])rod(m.paint,at(0,edge,drop),at(1,edge,drop),.113,4);
        for(let i=0;i<n;i++){
          const a=i/n,b=(i+1)/n;
          rod(m.timber,at(a,edge,.26),at((a+b)/2,edge,.86),.088,4);
          rod(m.timber,at(b,edge,.26),at((a+b)/2,edge,.86),.088,4);
        }
      }
      for(let i=0;i<=n;i++){
        rod(m.timber,at(i/n,z-.043,.38),at(i/n,zz+.043,.38),.112,4);
        if(i%2===1){
          const [px,py]=at(i/n,zz,.46);
          fringe(px-.19,zz,py,.38,0,6,.45);
        }
      }
    }
    for(const x of [46.33,48.83,51.17,53.67]){
      block(m.paint,x,-.38,31.96,.31,.28,4.25);
      rod(m.timber,[x,-1.46,30.2],[x,-.32,33.83],.134,4);
      block(m.stone,x,-1.76,30.1,.56,1.73,.54);
    }
    block(m.timber,50,-.25,33.81,8.22,.36,.42);
    block(m.paint,50,.17,33.92,8.19,.167,.21);
    for(const x of [46.19,48.83,51.17,53.81])
      block(m.timber,x,-.32,34.02,.25,3.04,.26);
    // Pick up the overhanging nose of the bridge on the north foundation.
    block(m.paint,50,2.36,34.08,7.98,.38,.48);
    // Carved ribs follow the solid faces of the central passage soffit.
    for(const z of [51.29,53.5,55.71]){
      for(const b of layout.boxes.filter(b=>b.id.startsWith('underpass-soffit-'))){
        const [x,y]=b.min;
        block(m.ashlar,(x+b.max[0])/2,y-.045,z,b.max[0]-x,.051,.224,.63);
      }
    }
  }
  wing('gorge',gorge);
  function freight(){
    for(const {kind,position:[x,y,z],size:[w,h,d]} of layout.landmarks){
      if(kind!=='crate')continue;
      stats.crates++;
      block(m.timber,x,y,z,w-.14,h-.04,d-.14,.72);
      for(const axis of ['x','z'])for(const s of [-1,1]){
        const {panel,p}=bay(x,z,axis,s),width=axis==='x'?w:d,v=(axis==='x'?d:w)*.5;
        const span=width-.17;
        panel(m.timber,0,y+.05,v-.066,width-.15,h-.1,.061,1.16);
        for(const a of [-1,1]){
          const u=a*(span/2+.029);
          panel(m.paint,u,y,v-.044,.113,h,.084);
          for(const t of [.015,h-.18]){
            panel(m.charcoal,u,y+t,v-.033,.11,.164,.069);
            rod(m.bronze,p(u,y+t+.08,v),p(u,y+t+.08,v+.011),.032);
          }
        }
        for(const t of [.04,h-.161])panel(m.timber,0,y+t,v-.038,span,.115,.076);
        const r=span/2-.063;
        rod(m.cedar,p(-r,y+.145,v-.033),p(r,y+h-.145,v-.033),.036,4);
        if(y===3||x<15)panel(m.snow,0,y+h-.026,v-.082,width*.82,.046,.106);
      }
      block(m.cedar,x,y+h-.057,z,w-.155,.057,d-.149);
      for(const sign of [-1,1])block(m.paint,x+sign*w*.285,y+h-.004,z,.073,.013,d-.066);
    }
  }
  wing('freight',freight);
  wing('gates',gates);
  wing('courts',yards);
  // Inhabited upper floors stand outside the playable parapets. Set their
  // battered masonry footings down into the shelf, well below visible snow.
  function residence(x,y,z,w,d,levels,tower=false){
    block(m.stone,x,-11,z,w+.31,y+11,d+.31,.74);
    block(m.ashlar,x,y-.31,z,w+.51,.32,d+.51);
    for(let floor=0;floor<levels;floor++){
      const height=y+floor*3.28;
      block(m.lime,x,height,z,w,3.28,d,floor===0?.83:1);
      for(const s of [-1,1])for(const axis of ['x','z']){
        const width=axis==='x'?w:d,count=Math.max(1,Math.floor(width/2.72));
        const {panel}=bay(x+(axis==='z'?s*w/2:0),z+(axis==='x'?s*d/2:0),axis,s);
        for(let i=0;i<count;i++){
          const u=width*((i+.5)/count-.5),bottom=height+.74;
          const lit=Math.cos(i*4.28+height*2.36+x+s)>.12;
          panel(m.paint,u,bottom-.16,.04,1.79,1.89,.16);
          panel(m.red,u,bottom,.127,1.52,1.61,.10);
          panel(lit?m.window:m.shade,u,bottom+.085,.188,1.29,1.39,.049);
          for(const t of [-.32,0,.32])panel(m.paint,u+t,bottom+.082,.228,.055,1.4,.058);
          for(const t of [.44,1.16])panel(m.paint,u,bottom+t,.226,1.31,.059,.054);
          panel(m.timber,u,bottom+1.65,.185,2.02,.13,.49);
          panel(m.snow,u,bottom+1.78,.209,2.065,.061,.51);
          panel(m.red,u,bottom-.19,.155,1.95,.144,.41);
        }
      }
      block(m.red,x,height+2.83,z,w+.16,.37,d+.16);
      block(m.paint,x,height+3.136,z,w+.34,.154,d+.34);
    }
    // Two rows of exposed corbels and a shallow hip roof, with turned up
    // corners at the eaves and a snow field which stops short of the ridge.
    const top=y+levels*3.28;
    for(const s of [-1,1])for(const axis of ['x','z']){
      const width=axis==='x'?w:d;
      const {panel}=bay(x+(axis==='z'?s*w/2:0),z+(axis==='x'?s*d/2:0),axis,s);
      const n=Math.floor(width/.42);
      for(let i=0;i<n;i++){
        const u=width*((i+.5)/n-.5);
        panel(m.timber,u,top-.31,.16,.176,.162,.47);
        panel(m.gold,u,top-.28,.401,.114,.091,.019);
      }
    }
    function hip(y,w,d,h){
      block(m.red,x,y,z,w,.23,d);
      block(m.gold,x,y+.174,z,w+.025,.052,d+.025);
      const corners=(shrink,dy)=>[[-1,-1],[-1,1],[1,1],[1,-1]].map(([u,v])=>
        [x+u*(w/2-shrink),y+dy,z+v*(d/2-shrink)]);
      const low=corners(0,.22),mid=corners(.125,.36),high=corners(Math.min(w,d)*.41,h);
      for(let j=0;j<4;j++){
        const k=(j+1)%4;
        draw.face(m.paint,[low[j],low[k],mid[k],mid[j]],[0,1,0]);
        draw.face(m.snow,[mid[j],mid[k],high[k],high[j]],[0,1,0]);
        const tip=low[j].map((v,i)=>i===1?v+.31:v+.25*Math.sign(v-(i===0?x:z)));
        rod(m.paint,low[j],high[j],.086);
        rod(m.gold,low[j],tip,.081);
      }
      draw.face(m.snow,high,[0,1,0]);
      block(m.paint,x,y+h-.052,z,w-Math.min(w,d)*.82+.16,.119,d-Math.min(w,d)*.82+.16);
    }
    hip(top,w+1.34,d+1.34,1.37);
    if(tower){
      block(m.red,x,top+.7,z,w*.51,1.62,d*.51);
      block(m.gold,x,top+1.66,z,w*.52,.108,d*.52);
      block(m.paint,x,top+1.91,z,w*.61,.445,d*.61);
      hip(top+2.34,w*.8,d*.8,1.47);
      draw.lathe(m.gold,x,top+3.8,z,[[0,.44],[.14,.44],[.27,.19],[.56,.33],[.89,.11],[1.66,.023]],12);
    }
  }
  function perimeter(){
    // Segmented cornices stop at each wall end. The last pier always turns
    // back before a playable doorway or landing.
    for(const b of layout.boxes){
      if(!b.id.startsWith('edge-')||b.material!=='stoneWall')continue;
      const [x,,z]=b.min,[xx,y,zz]=b.max;
      const along=xx-x>zz-z,w=along?xx-x:zz-z;
      if(w<7||x>=87)continue;
      const centerX=(x+xx)/2,centerZ=(z+zz)/2;
      block(m.red,centerX,y-.65,centerZ,along?w-.045:.411,.20,along?.411:w-.045,.72);
      block(m.paint,centerX,y-.69,centerZ,along?w-.043:.428,.063,along?.428:w-.043);
      const count=Math.floor(w/4.65);
      for(let i=0;i<count;i++){
        const u=(i+.5)*w/count;
        const px=along?x+u:centerX,pz=along?centerZ:z+u;
        block(m.ashlar,px,y-.71,pz,.46,.56,.46,.74);
        block(m.snow,px,y-.081,pz,.56,.139,.56);
      }
    }
  }
  wing('west-retreat',()=>{
    residence(4.05,2.53,30.5,5.65,6.6,2,true);
    residence(4.83,2.18,39.8,4.22,11.82,1);
    residence(6.26,2.04,54.6,5.34,10.6,1);
    residence(29.31,3.27,68.37,4.84,12.2,2);
  });
  wing('east-retreat',()=>{
    residence(98.86,2.46,30.3,6.71,8.88,2,true);
    residence(98.38,2.03,41.65,5.32,11.68,1);
    residence(89.96,1.58,56.37,4.21,6.22,1);
  });
  wing('outer-courts',()=>{
    residence(35.35,2.06,.73,10.45,5.64,1);
    residence(67.82,2.02,1.32,6.8,5.18,2,true);
    residence(42.63,3.41,99.63,13.38,5.34,1);
    residence(56.54,3.51,99.64,8.12,6.13,2,true);
    perimeter();
  });
  return stats;
}

export { buildChasmMonastery };
