import { createChasmMesher } from '../../shared/chasm-art.js';
import { createMarqueeMaterials, marqueeBakeLighting, marqueePrints } from './marquee-materials.js';
import { marqueeCanopy, marqueeLimo, marqueeLoadingDoor, marqueeStreet, marqueeStreetFence, marqueeStreetMaterials, marqueeStreetWall, marqueeVan } from '../../shared/marquee-exterior.js';
import { marqueeDecor, marqueeFoyerInlay, marqueeInteriorLining, marqueeInteriorProp, marqueeOperaBox, marqueePublicCeilings, marqueeSceneShop } from './marquee-decor.js';
import { marqueeSalon } from './marquee-salon.js';
import { marqueeBackstage } from './marquee-backstage.js';
import { nightshiftOfficeFurniture } from '../../shared/nightshift-art.js';

// A single velvet seat prototype is shared by every physical bank. Box seats
// use the same continuous transformation as their collision bank.
function marqueeForegroundGallery(x,z) {
  // In the inspection view the audience's southern arm faces the camera.
  // Keep the back and north sweep of the horseshoe to show the full section.
  return z>46.5+(65-x)*.56;
}

function marqueeSeats(T,root,kit,banks) {
  const proto=createChasmMesher(T,kit),parts=new T.Group(),poses=[],dummy=new T.Object3D();
  // The back and squab are crowned on both axes. Shoulder and bolster facets
  // pick up the house lights from across the room, while the walnut shells,
  // end stanchions and arms remain visible down the aisles.
  const silhouette=[[.092,.39],[.908,.39],[.93,.55],[.919,.78],[.888,.898],
    [.814,.965],[.665,1.001],[.50,1.013],[.335,1.001],[.186,.965],[.112,.898],[.081,.78],[.07,.55]];
  const backPoint=(z,y,depth)=>[depth-.125*(y-.39),y,z];
  function backRing(size,depth){
    return silhouette.map(([z,y])=>backPoint(.5+(z-.5)*size,.70+(y-.70)*size,depth));
  }
  const farEdge=backRing(1,-.289);
  // Each visible side has a curved upholstered field inside its carved wooden rim.
  for(const sign of [-1,1]){
    const outer=backRing(1,-.238+sign*.051),piping=backRing(.948,-.238+sign*.065);
    const seam=backRing(.870,-.238+sign*.085),bulge=backRing(.65,-.238+sign*.112);
    const crown=backPoint(.5,.704,-.238+sign*.122);
    for(let i=0;i<outer.length;i++){
      const j=(i+1)%outer.length,n=[sign,0,0];
      proto.face(kit.walnut,[outer[i],outer[j],piping[j],piping[i]],n);
      proto.face(kit.seatWelt,[piping[i],piping[j],seam[j],seam[i]],n);
      proto.face(kit.houseVelvet,[seam[i],seam[j],bulge[j],bulge[i]],n,.84+.11*Math.max(0,outer[i][1]));
      proto.face(kit.houseVelvet,[bulge[i],bulge[j],crown],n,.96);
      if(sign>0){
        const far=farEdge;
        const edge=[0,outer[i][2]-outer[j][2],outer[j][1]-outer[i][1]];
        proto.face(kit.walnut,[outer[i],outer[j],far[j],far[i]],edge);
      }
    }
    // Fan pleats bend across the padded field and converge just above the
    // welt. A darker fold and a thin glancing ridge make the cushion read
    // in the reverse view from the upper aisles, too.
    const panels=[];
    for(let i=0;i<seam.length;i++){
      const j=(i+1)%seam.length;
      panels.push([seam[i],seam[j],bulge[j]],[seam[i],bulge[j],bulge[i]],[bulge[i],bulge[j],crown]);
    }
    function nap(z,h){
      for(const [a,b,c] of panels){
        const e=b[2]-a[2],f=c[2]-a[2],g=b[1]-a[1],j=c[1]-a[1],det=e*j-g*f;
        if(Math.abs(det)<1e-8)continue;
        const u=((z-a[2])*j-(h-a[1])*f)/det,v=(e*(h-a[1])-g*(z-a[2]))/det;
        if(u>=-.0001&&v>=-.0001&&u+v<=1.0001)return [a[0]+u*(b[0]-a[0])+v*(c[0]-a[0])+sign*.002,h,z];
      }
      return backPoint(z,h,-.238+sign*.086);
    }
    for(const spread of [-.25,-.115,.115,.25]){
      const pt=(t,offset)=>nap(.5+spread*(.33+.67*Math.sin(t*1.34))+offset,.49+.407*t-.072*Math.abs(spread/.25)*t);
      for(let j=0;j<3;j++){
        const t=j/3,u=(j+1)/3;
        proto.face(kit.houseVelvet,[pt(t,-.005),pt(u,-.005),pt(u,.002),pt(t,.002)],[sign,0,0],.64);
        proto.face(kit.houseVelvet,[pt(t,.002),pt(u,.002),pt(u,.010),pt(t,.010)],[sign,0,0],1.18);
      }
    }
  }
  const squab=[[-.24,.16],[-.20,.095],[.19,.095],[.32,.124],[.374,.227],[.374,.773],
    [.32,.876],[.19,.905],[-.20,.905],[-.24,.84]];
  for(let i=0;i<squab.length;i++){
    const j=(i+1)%squab.length;
    const ring=(k,f,h)=>[.04+(squab[k][0]-.04)*f,h,.5+(squab[k][1]-.5)*f];
    proto.face(kit.houseVelvet,[ring(i,.91,.39),ring(i,1,.46),ring(j,1,.46),ring(j,.91,.39)],[squab[i][0]-.04,0,squab[i][1]-.5],.79);
    proto.face(kit.seatWelt,[ring(i,1,.46),ring(i,.994,.485),ring(j,.994,.485),ring(j,1,.46)],[squab[i][0]-.04,.2,squab[i][1]-.5]);
    proto.face(kit.houseVelvet,[ring(i,.994,.485),ring(i,.80,.526),ring(j,.80,.526),ring(j,.994,.485)],[0,1,0]);
    proto.face(kit.houseVelvet,[ring(i,.80,.526),[.045,.543,.5],ring(j,.80,.526)],[0,1,0]);
  }
  for(const z of [.068,.932]){
    proto.box(kit.ink,-.24,0,z-.055,.22,.047,z+.055);
    proto.beam(kit.walnut,[-.19,.043,z],[-.264,.70,z],.033,.040,6);
    proto.beam(kit.brass,[.13,.045,z],[.005,.64,z],.027,.026,6);
    proto.beam(kit.walnut,[-.235,.642,z],[.22,.626,z],.053,.049,8);
    proto.beam(kit.houseVelvet,[-.19,.674,z],[.17,.666,z],.037,.037,6);
    proto.beam(kit.giltLeaf,[.201,.628,z],[.232,.627,z],.051,.046,8);
  }
  proto.build(parts);
  for(const p of banks){
    const [x,y,z]=p.position,[w,h,d]=p.size,theta=p.yaw||0;
    const n=Math.max(1,Math.round(d/.72)),span=d/n;
    for(let i=0;i<n;i++){
      const local=(i+.5)*span-d/2;
      poses.push({x:x+Math.sin(theta)*local,y,z:z+Math.cos(theta)*local,theta,span,w,h});
    }
  }
  const foreground=p=>p.y>=4&&marqueeForegroundGallery(p.x,p.z);
  poses.sort((a,b)=>Number(foreground(a))-Number(foreground(b)));
  const visibleInSurvey=poses.filter(p=>!foreground(p)).length,seatMeshes=[];
  let triangles=0;
  for(const part of parts.children){
    const mesh=new T.InstancedMesh(part.geometry,part.material,poses.length);
    poses.forEach((p,i)=>{
      // Model Z runs 0..1, with the local pivot at its left armrest.
      dummy.position.set(p.x-Math.sin(p.theta)*p.span*.5,p.y,p.z-Math.cos(p.theta)*p.span*.5);
      dummy.rotation.y=p.theta;dummy.scale.set(p.w/.82,p.h/1.01,p.span);
      dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);
    });
    mesh.name='marquee-seat-'+part.material.name;mesh.computeBoundingSphere();mesh.receiveShadow=true;mesh.castShadow=false;
    root.add(mesh);seatMeshes.push(mesh);triangles+=part.geometry.attributes.position.count/3*poses.length;
  }
  return {count:poses.length,draws:parts.children.length,triangles,cutaway(active){
    for(const mesh of seatMeshes)mesh.count=active?visibleInSurvey:poses.length;
  }};
}

function buildMarqueeArt(G,layout,root) {
  const T=G.THREE,kit=createMarqueeMaterials(G);
  marqueeStreetMaterials(G,kit);
  const body=createChasmMesher(T,kit),roof=createChasmMesher(T,kit),city=createChasmMesher(T,kit);
  const overhead=new T.Group(),district=new T.Group();
  overhead.name='marquee-roofs-and-cutaway-walls';district.name='marquee-city-silhouette';root.add(overhead,district);
  const print=marqueePrints(T,body),fixtures=[],catalog=[],decor=marqueeDecor(body,roof,kit,print,fixtures);
  const center=(d,m,x,y,z,w,h,depth)=>d.box(m,x-w/2,y,z-depth/2,x+w/2,y+h,z+depth/2);
  function catalogue(model,x,y,z,yaw=0,size=null){catalog.push({model,position:[x,y,z],yaw,size});}
  function frame(axis,plane,sign,start,end){
    const normal=axis==='x'?[0,0,sign]:[sign,0,0];
    function p(u,y,t){return axis==='x'?[u,y,plane+t*sign]:[plane+t*sign,y,u];}
    function strip(draw,mat,u,v,y,h,offset,depth){
      if(v-u<.009||h<.004)return;
      const [x,Y,z]=p((u+v)*.5,y,offset);
      center(draw,mat,x,Y,z,axis==='x'?v-u:depth,h,axis==='x'?depth:v-u);
    }
    return {p,strip,normal,start,end};
  }
  const houseLevels=layout.tiers.map(t=>t.y);
  function wallFinish(b,draw,wallBase,wallTop){
    const [x,,z]=b.min,[X,,Z]=b.max,along=X-x>Z-z,span=along?X-x:Z-z;
    if(span<.78||wallTop-wallBase<2.15)return;
    const axis=along?'x':'z';
    for(const side of [-1,1]){
      const plane=along?(side<0?z:Z):(side<0?x:X);
      const f=frame(axis,plane,side,along?x:z,along?X:Z),{strip,p,normal,start,end}=f;
      const lo=wallBase,hi=wallTop;
      if(marqueeStreetWall(draw,kit,b,f,side,wallBase,wallTop))continue;
      const mx=(x+X)/2+(along?0:side*.24),mz=(z+Z)/2+(along?side*.24:0);
      // The plaster lining has a paneled dado and pilasters. On the open
      // street elevation, openings between pilasters read as shuttered windows.
      const street=(mx<17||mz<6||mz>90||mx>100);
      const publicHouse=mx<68&&mz<77;
      const foyer=mx>=17&&mx<=36&&mz>=21&&mz<=76;
      const auditorium=mx>=36&&mx<=68&&mz>=21&&mz<=72;
      if(!street&&(foyer||auditorium)&&wallTop-wallBase>2.7){
        marqueeInteriorLining(draw,kit,print,f,wallBase,wallTop,foyer?'foyer':'auditorium',houseLevels);
        continue;
      }
      const finish=street?kit.district:publicHouse?kit.walnut:kit.metal;
      strip(draw,finish,start,end,lo+.355,Math.min(.73,hi-lo-.36),.012,.033);
      for(const [dy,m] of [[.365,kit.brass],[1.04,kit.brass],[1.13,publicHouse?kit.gold:kit.frame]])
        strip(draw,m,start,end,lo+dy,.041,.027,.060);
      strip(draw,street?kit.marble:kit.brass,start,end,hi-.24,.14,.046,.11);
      strip(draw,street?kit.concrete:kit.gold,start,end,hi-.09,.075,.085,.18);
      const bays=Math.max(1,Math.floor(span/(publicHouse?4.0:5.7))),spacing=span/bays;
      for(let i=0;i<bays;i++){
        const left=start+i*spacing,right=left+spacing,mid=(left+right)*.5;
        if(publicHouse&&spacing>1.5){
          for(const u of [left+.14,right-.14])strip(draw,kit.brass,u-.020,u+.020,lo+.44,.51,.038,.025);
          for(const dy of [.44,.93])strip(draw,kit.brass,left+.14,right-.14,lo+dy,.023,.038,.025);
        }
        if(hi-lo<3.35||spacing<2.4)continue;
        const low=lo+1.46,up=hi-.65,a=mid-spacing*.375,b=mid+spacing*.375;
        strip(draw,street?kit.window:publicHouse?kit.plaster:kit.concrete,a,b,low,up-low,.023,.024);
        for(const v of [a,b])strip(draw,publicHouse?kit.brass:kit.frame,v-.023,v+.023,low,up-low,.048,.052);
        for(const v of [low,up])strip(draw,publicHouse?kit.brass:kit.frame,a-.05,b+.05,v,.052,.050,.058);
        if(street){
          strip(draw,kit.concrete,mid-.047,mid+.047,low,up-low,.062,.085);
          for(let yy=low+1.25;yy<up;yy+=2.45)strip(draw,kit.concrete,a,b,yy,.080,.064,.084);
          if(axis==='z'&&mx<17&&hi>7){
            // A deep stone spandrel separates the foyer's public windows into
            // two storeys. Projecting arched heads frame the upper sash.
            strip(draw,kit.marble,left,right,4.33,.90,.102,.205);
            strip(draw,kit.brass,left,right,4.27,.069,.16,.32);
            strip(draw,kit.marble,left,right,5.17,.19,.19,.38);
            strip(draw,kit.district,a-.08,b+.08,1.29,.145,.097,.17);
            strip(draw,kit.gold,a-.06,b+.06,5.62,.079,.10,.17);
            const half=(b-a)*.5,top=hi-.57,spring=top-.74;
            for(let k=0;k<13;k++){
              const r=(n,delta)=>p(mid+(half+delta)*Math.cos(n*Math.PI/13),spring+(.69+delta)*Math.sin(n*Math.PI/13),.12);
              draw.face(kit.marble,[r(k,0),r(k+1,0),r(k+1,.17),r(k,.17)],normal,.84+.16*(k%3)/2);
            }
            for(const u of [a,b])strip(draw,kit.marble,u-.063,u+.063,5.67,spring-5.67,.102,.19);
            strip(draw,kit.marble,left-.13,left+.13,1.13,hi-1.42,.142,.28);
          }
        }else if(publicHouse&&hi-lo>4.1){
          const cap=up-.16;
          for(let k=0;k<12;k++){
            const foot=(j)=>p(mid+Math.cos(Math.PI*j/12)*(spacing*.30),cap-.66+.64*Math.sin(Math.PI*j/12),.066);
            draw.beam(kit.gold,foot(k),foot(k+1),.026,.030,5);
          }
        }
        if(publicHouse&&i>0&&spacing>3.4){
          strip(draw,kit.marble,left-.12,left+.12,lo+1.14,hi-lo-1.44,.068,.13);
          strip(draw,kit.brass,left-.17,left+.17,hi-.48,.14,.093,.18);
        }
      }
    }
  }
  const deferredTrim=[],structures=new Map(layout.boxes.map(b=>[b.id,b]));
  const supports=layout.boxes.filter(b=>b.kind==='floor'||b.kind==='platform');
  const decks=layout.tiers.map(t=>({y:t.y,ring:[...t.outer,...t.inner.slice().reverse()]}));
  function deckUnder(x,y,z){
    if(supports.some(b=>Math.abs(b.max[1]-y)<.015&&x>=b.min[0]&&x<=b.max[0]&&z>=b.min[2]&&z<=b.max[2]))return true;
    return decks.some(({ring,y:h})=>{
      if(Math.abs(y-h)>.015)return false;
      let inside=false;
      for(let i=0,j=ring.length-1;i<ring.length;j=i++){
        const [a,b]=ring[i],[c,d]=ring[j];
        if((b>z)!==(d>z)&&x<a+(c-a)*(z-b)/(d-b))inside=!inside;
      }
      return inside;
    });
  }
  function cutWall(b){return b.max[0]<37||b.min[2]>68||(b.max[0]>81&&b.max[2]-b.min[2]>b.max[0]-b.min[0]&&b.max[2]>61);}
  function kickplate(b){
    const [x,y,z]=b.min,[X,Y,Z]=b.max,owner=structures.get(b.wallId);
    const clipped=y>2.23&&cutWall(owner),parts=clipped?deferredTrim:null;
    function rectangle(points,normal){
      if(parts)parts.push({points,normal});
      else body.face(kit.kickplate,points,normal);
    }
    if(y<owner.min[1]+.01){
      if(!clipped){body.box(kit.kickplate,x,y,z,X,Y,Z);return;}
      for(const sign of [-1,1]){
        const zz=sign<0?z:Z,xx=sign<0?x:X;
        rectangle([[x,y,zz],[X,y,zz],[X,Y,zz],[x,Y,zz]],[0,0,sign]);
        rectangle([[xx,y,z],[xx,y,Z],[xx,Y,Z],[xx,Y,z]],[sign,0,0]);
      }
      rectangle([[x,Y,z],[X,Y,z],[X,Y,Z],[x,Y,Z]],[0,1,0]);
      return;
    }
    // A shared wall may face a balcony on one side and a tall empty void on
    // the other. Only the walkable side at that level gets a baseboard.
    const along=X-x>Z-z,a=along?x:z,end=along?X:Z,n=Math.ceil((end-a)/.4);
    for(const sign of [-1,1]){
      const plane=along?(sign<0?z:Z):(sign<0?x:X);
      const p=(u,h,offset=0)=>along?[u,h,plane+sign*offset]:[plane+sign*offset,h,u];
      let begin=null;
      for(let i=0;i<=n;i++){
        const u=a+(end-a)*i/n,[sx,,sz]=p(u+(end-a)/(2*n),y,.017);
        const on=i<n&&deckUnder(sx,y,sz);
        if(on&&begin===null)begin=u;
        if(!on&&begin!==null){
          rectangle([p(begin,y),p(u,y),p(u,Y),p(begin,Y)],along?[0,0,sign]:[sign,0,0]);
          rectangle([p(begin,Y),p(u,Y),p(u,Y,-.026),p(begin,Y,-.026)],[0,1,0]);begin=null;
        }
      }
    }
  }
  for(const b of layout.boxes){
    if(b.render===false)continue;
    const [x,y,z]=b.min,[X,Y,Z]=b.max,m=b.id.startsWith('stage-')&&b.material==='wood'&&b.kind==='platform'?kit.stageWood:kit[b.material];
    if(!m)throw Error('Missing opera finish '+b.material);
    if(b.id==='foyer-marble'||b.id==='foyer-landing'){
      body.box(m,x,y,z,X,Y,Z,{top:kit.cabochon});
      continue;
    }
    if(b.kind==='floor'&&b.material==='carpet'){
      body.box(m,x,y,z,X,Y,Z,{top:kit.houseCarpet});
      continue;
    }
    if(b.kind==='kickplate'){kickplate(b);continue;}
    if(b.kind==='wall' && marqueeStreetFence(body,kit,b))continue;
    if(b.kind==='wall'&&/^pit-(parapet|west-lining|end-lining)/.test(b.id)){
      const parapet=b.id.startsWith('pit-parapet'),along=X-x>Z-z;
      body.box(kit.houseTimber,x,y,z,X,Y,Z);
      for(const sign of [-1,1]){
        const f=frame(along?'x':'z',along?(sign<0?z:Z):(sign<0?x:X),sign,along?x:z,along?X:Z);
        const {start,end,strip}=f,low=y+.372,high=Y-(parapet?.139:.096);
        const panes=Math.max(1,Math.round((end-start)/1.88));
        for(let i=0;i<panes;i++){
          const a=start+i*(end-start)/panes+.14,b=start+(i+1)*(end-start)/panes-.14;
          if(b-a<.32)continue;
          strip(body,kit.walnut,a,b,low+.04,high-low-.096,.014,.025);
          for(const u of [a,b])strip(body,kit.fasciaBronze,u-.022,u+.022,low+.014,high-low-.044,.042,.047);
          for(const h of [low+.014,high-.070])strip(body,kit.fasciaBronze,a,b,h,.038,.042,.047);
        }
        strip(body,kit.brass,start-.045,end+.045,high+.024,.047,.043,.089);
      }
      if(parapet)body.box(kit.walnut,x-.055,Y-.063,z-.049,X+.055,Y+.005,Z+.049);
      continue;
    }
    if(b.kind==='roof'){
      roof.box(m,x,y,z,X,Y,Z);
      // Ribbed hipped roofs crown the public volumes. The flytower's
      // ventilators and raised lantern are visible on the exterior elevation.
      if(['house-roof','foyer-roof','patron-roof'].includes(b.id)){
        const inset=Math.min((X-x)*.18,(Z-z)*.18,3.4),rise=b.id==='house-roof'?.98:.78;
        const lower=[[x,Y,z],[X,Y,z],[X,Y,Z],[x,Y,Z]],upper=[[x+inset,Y+rise,z+inset],[X-inset,Y+rise,z+inset],[X-inset,Y+rise,Z-inset],[x+inset,Y+rise,Z-inset]];
        for(let i=0;i<4;i++){
          const j=(i+1)%4;
          roof.face(kit.roof,[lower[i],lower[j],upper[j],upper[i]],[0,1,0],.91);
          const n=Math.ceil(Math.hypot(lower[j][0]-lower[i][0],lower[j][2]-lower[i][2])/2.28);
          const at=(pair,t)=>pair[i].map((v,k)=>v+(pair[j][k]-v)*t+(k===1?.022:0));
          for(let k=0;k<n;k++)roof.beam(kit.frame,at(lower,k/n),at(upper,k/n),.034,.031,5);
        }
        roof.face(kit.roof,upper,[0,1,0]);
        for(const zEdge of [z,Z])roof.box(kit.marble,x-.19,y-.11,zEdge-.20,X+.19,y+.12,zEdge+.20);
        for(const xEdge of [x,X])roof.box(kit.marble,xEdge-.20,y-.11,z-.19,xEdge+.20,y+.12,Z+.19);
      }
      if(b.id==='flytower-roof'||b.id==='workshop-roof'){
        const cx=(x+X)/2;
        for(const zz of [z+6.2,(z+Z)*.5,Z-6.4]){
          center(roof,kit.frame,cx,Y,zz,2.72,.45,2.07);
          for(let i=0;i<6;i++)center(roof,kit.metal,cx,Y+.12+i*.043,zz,2.78,.018,2.14);
          center(roof,kit.roof,cx,Y+.45,zz,2.99,.12,2.34);
        }
      }
      const ornate=X<=68.5&&Z<=76.5;
      roof.face(ornate?kit.plaster:kit.concrete,[[x,y-.014,z],[X,y-.014,z],[X,y-.014,Z],[x,y-.014,Z]],[0,-1,0]);
      if(ornate&&b.id!=='house-roof'&&b.id!=='foyer-roof'&&X-x>4&&Z-z>4){
        for(let xx=x+1.0;xx<X-.4;xx+=4.5)roof.box(kit.walnut,xx,y-.095,z,xx+.086,y-.016,Z);
        for(let zz=z+1.0;zz<Z-.4;zz+=4.5)roof.box(kit.brass,x,y-.098,zz,X,y-.018,zz+.077);
      }
      continue;
    }
    if(b.id.startsWith('flybridge-')&&b.kind==='platform'){
      // Open grating lets the player read the stage below the fly gallery.
      // The physics slab spans the gaps between the treads for capsule support.
      const alongZ=Z-z>X-x,axis=alongZ?2:0,start=alongZ?z:x,end=alongZ?Z:X;
      const left=alongZ?x:z,right=alongZ?X:Z;
      const strip=(m,lo,hi,a,e,bottom,top)=>{
        if(axis===2)body.box(m,lo,bottom,a,hi,top,e);
        else body.box(m,a,bottom,lo,e,top,hi);
      };
      for(const c of [left+.06,(left+right)*.5,right-.06])
        strip(kit.frame,c-.053,c+.053,start,end,y,Y-.032);
      for(let s=start;s<end;s+=.19)strip(kit.metal,left,right,s,Math.min(s+.057,end),Y-.065,Y);
      for(let c=left+.24;c<right;c+=.27)strip(kit.metal,c,c+.023,start,end,Y-.034,Y-.003);
      continue;
    }
    if(b.kind==='column'){
      // The surveyed square marble plinth owns the first 0.35 m. Start the
      // turned shaft on its top face so mouldings cannot protrude through it.
      const radius=Math.min(X-x,Z-z)*.420;
      body.box(kit.marble,x-.031,y+.35,z-.031,X+.031,y+.422,Z+.031);
      decor.column((x+X)*.5,y+.422,(z+Z)*.5,radius,Y-y-.422);
      continue;
    }
    const wall=b.kind==='wall',header=b.kind==='header';
    // The cutaway removes upper sections facing the overview camera. The
    // structural and decorative batches are re-enabled together for play.
    const removable=(wall||header)&&cutWall(b);
    const cutY=Math.min(Y,Math.max(y,2.23));
    if(removable&&cutY<Y){
      if(cutY>y)body.box(m,x,y,z,X,cutY,Z);
      roof.box(m,x,cutY,z,X,Y,Z);
      if(wall)wallFinish(b,roof,y,Y);
    }else{
      body.box(m,x,y,z,X,Y,Z);
      if(wall)wallFinish(b,body,y,Y);
    }
  }
  for(const f of layout.trimFaces||[])body.face(kit.kickplate,f.points,f.normal);
  for(const r of layout.ramps){
    const tread=r.id==='stage-steps'?kit.stageWood:kit[r.material];
    // A wedge that tapers to the pit floor has two identical corners.
    // Drop the duplicate before the mesher constructs its first normal.
    for(const poly of r.polys){
      const points=poly.points.filter((p,i,all)=>!all.slice(0,i).some(q=>q.every((v,j)=>v===p[j])));
      if(points.length>=3)body.face(poly.normal[1]===0&&r.material==='wood'?kit.walnut:tread,points,poly.normal);
    }
    if(r.stairs===false)continue;
    const xAxis=r.axis==='x',lo=xAxis?0:2,cross=2-lo;
    const galleryStair=r.id==='gallery-side-stair'||r.id==='upper-circle-return'||r.id==='grand-tier-stair';
    const n=Math.max(1,Math.round(Math.abs(r.yb-r.ya)/.165)),run=r.max[lo]-r.min[lo],hall=r.material==='marble';
    const step=(i)=>r.min[lo]+run*i/n,grade=(t)=>r.ya+(r.yb-r.ya)*t;
    const spot=(u,y,c)=>xAxis?[u,y,c]:[c,y,u];
    const band=(d,m,start,end,low,high,c0,c1)=>d.box(m,...spot(start,low,c0),...spot(end,high,c1));
    for(let i=0;i<n;i++){
      const a=step(i),b=step(i+1),low=grade(i/n),high=grade((i+1)/n),h=Math.max(low,high),lip=r.yb>r.ya?a:b-.034;
      const under=Math.min(low,high)-.010;
      if(r.material==='wood')body.box(kit.houseTimber,...spot(a,under,r.min[cross]),...spot(b,h,r.max[cross]),{top:tread});
      else band(body,tread,a,b,under,h,r.min[cross],r.max[cross]);
      band(body,hall||galleryStair?kit.brass:kit.frame,lip,lip+.034,h+.001,h+.008,r.min[cross]+.02,r.max[cross]-.02);
    }
    if(Math.abs(r.ya-r.yb)<2.1)continue;
    for(const c of [r.min[cross]+.074,r.max[cross]-.074]){
      const points=Math.max(1,Math.ceil(run/(hall?.54:galleryStair?.69:1.46)));
      for(let j=0;j<=points;j++){
        const t=j/points,p=spot(r.min[lo]+t*run,grade(t),c);
        if(hall)body.lathe(kit.marble,...p,[[0,.082],[.11,.086],[.19,.043],[.36,.076],[.48,.070],[.65,.042],[.73,.062],[.84,.068]],8);
        else if(galleryStair){
          body.lathe(kit.houseTimber,...p,[[0,.058],[.08,.062],[.13,.033],[.34,.049],[.43,.061],[.54,.030],[.76,.026],[.83,.048]],8);
          body.lathe(kit.brass,p[0],p[1]+.40,p[2],[[0,.064],[.046,.064]],8);
        }else body.beam(kit.metal,p,spot(r.min[lo]+t*run,grade(t)+.86,c),.029,.029);
      }
      if(hall){
        for(const end of [0,1]){
          const [xx,yy,zz]=spot(end?r.max[lo]:r.min[lo],grade(end),c);
          center(body,kit.marble,xx,yy,zz,.32,.92,.32);
          center(body,kit.brass,xx,yy+.85,zz,.38,.07,.38);
          body.lathe(kit.marble,xx,yy+.92,zz,[[0,.13],[.07,.15],[.19,.09],[.22,.053]],10);
        }
      }
      if(galleryStair){
        body.beam(kit.houseTimber,spot(r.min[lo],r.ya-.11,c),spot(r.max[lo],r.yb-.11,c),.106,.159);
        body.beam(kit.giltLeaf,spot(r.min[lo],r.ya-.05,c),spot(r.max[lo],r.yb-.05,c),.112,.031,8);
        body.beam(kit.brass,spot(r.min[lo],r.ya+.44,c),spot(r.max[lo],r.yb+.44,c),.024,.024,6);
      }
      body.beam(hall||galleryStair?kit.walnut:kit.metal,spot(r.min[lo],r.ya+.87,c),spot(r.max[lo],r.yb+.87,c),hall||galleryStair?.081:.045,hall||galleryStair?.071:.045,8);
    }
  }
  const houseRoof=layout.boxes.find(b=>b.id==='house-roof').min[1];
  const hiddenGallery=marqueeDecor(roof,roof,kit,(index,points,normal)=>print(index,points,normal,1,roof),fixtures);
  for(const tier of layout.tiers){
    const near=(a,b)=>marqueeForegroundGallery((a[0]+b[0])*.5,(a[1]+b[1])*.5);
    for(let j=1;j<tier.inner.length;j++){
      const target=near(tier.inner[j-1],tier.inner[j])?roof:body;
      // Each surveyed section contains the deck, soffit and inner rim, in order.
      for(const poly of tier.polys.slice(3*j-3,3*j)){
        const material=poly.normal[1]>.5?kit.houseCarpet:kit.houseTimber;
        target.face(material,poly.points,poly.normal);
      }
      // A run of shallow recessed soffit panels follows the actual radial
      // divisions in the floor above. Their outer returns stay within it.
      const a=tier.inner[j-1],b=tier.inner[j],A=tier.outer[j-1],B=tier.outer[j];
      const span=Math.hypot(b[0]-a[0],b[1]-a[1]),reach=Math.min(Math.hypot(A[0]-a[0],A[1]-a[1]),Math.hypot(B[0]-b[0],B[1]-b[1]));
      if(span>.63&&reach>1.46){
        function soffit(t,d,h){
          const x=a[0]+t*(b[0]-a[0]),z=a[1]+t*(b[1]-a[1]);
          const dx=A[0]+t*(B[0]-A[0])-x,dz=A[1]+t*(B[1]-A[1])-z,length=Math.hypot(dx,dz);
          return [x+d*dx/length,tier.y-tier.thickness-h,z+d*dz/length];
        }
        const far=Math.min(reach-.24,2.6),near=.43;
        if(j%2&&span>1.06){
          const [x,y,z]=soffit(.5,(far+near)*.5,.029);
          target.lathe(kit.brass,x,y-.072,z,[[0,.134],[.034,.157],[.109,.168]],10);
          target.lathe(kit.lamp,x,y-.096,z,[[0,.068],[.025,.101]],10);
        }
        const octagon=[[.17,near],[.83,near],[.93,near+.15],[.93,far-.15],[.83,far],[.17,far],[.07,far-.15],[.07,near+.15]];
        for(let k=0;k<octagon.length;k++){
          const [t,d]=octagon[k],[u,e]=octagon[(k+1)%octagon.length];
          target.beam(kit.fasciaBronze,soffit(t,d,.037),soffit(u,e,.037),.039,.042,6);
        }
      }
    }
    decor.tier({...tier,fullRails:tier.rails,rails:tier.rails.filter(r=>!near(r.a,r.b))});
    hiddenGallery.tier({...tier,fullRails:tier.rails,rails:tier.rails.filter(r=>near(r.a,r.b))});
  }
  for(const terrace of layout.seatTerraces||[]){
    for(const poly of terrace.polys){
      const [x,,z]=poly.points.reduce((acc,p)=>acc.map((v,k)=>v+p[k]/poly.points.length),[0,0,0]);
      const target=terrace.y>=4&&marqueeForegroundGallery(x,z)?roof:body;
      const m=poly.material||terrace.material;
      target.face(m==='carpet'?kit.houseCarpet:m==='wood'?kit.houseTimber:kit[m],poly.points,poly.normal);
    }
  }
  for(const rail of layout.catwalkRails||[]){
    const {a,b,y,height}=rail,length=Math.hypot(b[0]-a[0],b[1]-a[1]);
    for(const h of [.11,.51,height])
      body.beam(kit.metal,[a[0],y+h,a[1]],[b[0],y+h,b[1]],h===.11?.027:.036,h===.11?.073:.036,h===.11?4:6);
    const count=Math.max(1,Math.ceil(length/2.3));
    for(let j=0;j<=count;j++){
      const t=j/count,x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t;
      body.beam(kit.frame,[x,y,z],[x,y+height,z],.033,.033,6);
    }
  }
  const foyerDoor=layout.portals.find(p=>p.axis==='z'&&Math.abs(p.plane-17)<.5&&p.start>54);
  const arch=layout.portals.find(p=>p.axis==='z'&&Math.abs(p.plane-68)<.5&&p.end-p.start>16);
  if(!foyerDoor||!arch)throw Error('Missing Marquee entrance or proscenium opening');
  marqueeCanopy(body,kit,print,decor,foyerDoor);decor.proscenium(arch);
  for(const loge of layout.loges){
    for(const f of loge.polys)body.face(f.normal[1]>0?kit.houseCarpet:kit.walnut,f.points,f.normal);
    const nextDeck=layout.tiers.find(t=>t.y>loge.y);
    marqueeOperaBox(body,kit,print,decor,loge,nextDeck?nextDeck.y-.25:houseRoof-.04);
  }
  marqueeFoyerInlay(body,kit);
  marqueePublicCeilings(body,roof,kit,print,decor,houseRoof);
  for(const port of layout.portals){
    if(port===arch)continue;
    const {start,end,plane,axis}=port,sill=port.sill||0,top=port.height;
    if(top-sill<2||end-start>13)continue;
    const f=frame(axis,plane,1,start,end),draw=body;
    for(const u of [start-.06,end+.06])f.strip(draw,kit.brass,u-.045,u+.045,sill,top-sill,.0,.39);
    f.strip(draw,kit.gold,start-.13,end+.13,top,.11,0,.41);
  }
  const shutter=layout.portals.find(p=>p.style==='shutter');
  marqueeLoadingDoor(body,kit,print,decor,shutter);
  const seats=marqueeSeats(T,root,kit,layout.props.filter(p=>p.kind==='seatBank'));
  function roadCase(p){
    const [x,y,z]=p.position,[w,h,d]=p.size;
    const low=y+.13;center(body,kit.ink,x,low,z,w,h-.13,d);
    for(const xx of [x-w*.34,x+w*.34])for(const zz of [z-d*.32,z+d*.32])
      body.beam(kit.rubber,[xx-.05,y+.105,zz],[xx+.05,y+.105,zz],.11,.11,9);
    for(const v of [low,low+.12,y+h*.72,y+h-.065])center(body,kit.metal,x,v,z,w+.025,.050,d+.025);
    for(const side of [-1,1]){
      for(const end of [-1,1])center(body,kit.metal,x+side*(w/2-.048),low,z+end*(d/2-.047),.10,h-.13,.10);
      for(const xx of [x-w*.29,x+w*.29])center(body,kit.brass,xx,y+h*.64,z+side*d/2,.13,.18,.035);
      center(body,kit.frame,x,y+h*.43,z+side*(d/2+.02),.29,.14,.038);
    }
  }
  function scenery(p){
    const [x,y,z]=p.position,[w,h,d]=p.size,along=w>d,L=Math.max(w,d),dep=Math.min(w,d);
    const raw=kit.sceneryWood;
    // Paint sits on stretched canvas. Keep the frame against its reverse so
    // the tool-side view clearly differs from the picture on the other face.
    const shift=Math.max(0,dep*.5-.026);
    center(body,kit.plaster,x-(along?0:shift),y+.048,z-(along?shift:0),along?w:.044,h-.048,along?.044:d);
    for(const side of [-1,1]){
      const plane=along?z+side*(d/2+.002):x+side*(w/2+.002),axis=along?'x':'z',mid=along?x:z;
      const f=frame(axis,plane,side,mid-L/2,mid+L/2),at=f.p;
      if(side<0){
        const offset=(Math.floor(x+z)%6)*.105;
        print(2,[at(f.start+.06,y+.06,0),at(f.end-.06,y+.06,0),at(f.end-.06,y+h-.06,0),at(f.start+.06,y+h-.06,0)],f.normal,1,body,[offset,.1,offset+.43,.90]);
      }
      else{
        const canvasSide=plane-side*Math.max(0,dep-.049);
        const rim=frame(axis,canvasSide,side,f.start,f.end);
        const frameDepth=Math.max(.047,dep-.047);
        for(const u of [f.start+.057,mid,f.end-.057])rim.strip(body,raw,u-.052,u+.052,y+.035,h-.035,frameDepth*.5,frameDepth);
        for(const yy of [y+.07,y+h*.49,y+h-.086])f.strip(body,raw,f.start+.04,f.end-.04,yy,.072,.029,.064);
        for(const u of [f.start+.24,f.end-.24])f.strip(body,kit.metal,u-.14,u+.14,y,.095,0,.09);
        body.beam(kit.walnut,at(f.start+.10,y+.08,.04),at(f.end-.10,y+h-.08,.04),.043,.055);
      }
    }
  }
  for(const p of layout.props){
    const [x,y,z]=p.position,[w,h,d]=p.size;
    if(p.kind==='seatBank')continue;
    switch(p.kind){
      case 'limousine':marqueeLimo(body,kit,p);break;
      case 'van':marqueeVan(body,kit,p);break;
      case 'flightCase':roadCase(p);break;
      case 'orchestraChair':case 'timpani':case 'uprightBass':
      case 'propCart':case 'sceneryCrate':case 'workbench':
        marqueeInteriorProp(body,kit,p);break;
      case 'musicStand':{
        const s=h/1.00;
        for(let j=0;j<3;j++){
          const a=j*2*Math.PI/3;
          body.beam(kit.ink,[x,y+.16*s,z],[x+Math.cos(a)*w*.38,y+.018,z+Math.sin(a)*d*.41],.018,.022);
        }
        body.beam(kit.frame,[x,y+.045,z],[x,y+.69*s,z],.021,.021,6);
        const low=y+.65*s,high=y+h,half=w*.48;
        body.face(kit.ink,[[x-.105,low,z-half],[x-.105,low,z+half],[x+.085,high,z+half],[x+.085,high,z-half]],[-1,1,0]);
        break;
      }
      case 'sceneryFlat':scenery(p);break;
      case 'sofa':catalogue('visitor-sofa',x,y,z,p.yaw,p.size);break;
      case 'chair':catalogue('conference-chair',x,y,z,p.yaw,p.size);break;
      case 'console':catalogue('dispatch-console',x,y,z,p.yaw,p.size);break;
      case 'wardrobe':catalogue('safety-locker',x,y,z,p.yaw,p.size);break;
      case 'kiosk':{
        center(body,kit.marble,x,y,z,w,h*.46,d);
        center(body,kit.walnut,x,y+h*.46,z,w+.14,.12,d+.14);
        center(body,kit.brass,x,y+h-.15,z,w+.14,.060,d+.14);
        center(body,kit.walnut,x,y+h-.093,z,w+.21,.093,d+.21);
        for(const sign of [-1,1]){
          const zz=z+sign*d*.47;
          for(const xx of [x-w*.475,x,x+w*.475]){
            body.lathe(kit.brass,xx,y+h*.46+.11,zz,[[0,.057],[.086,.068],[.12,.041],[h*.53-.29,.041],[h*.53-.24,.067]],8);
          }
          for(const side of [-1,1]){
            const xx=x+side*w*.236,rad=w*.19,at=(j)=>[xx+rad*Math.cos(j*Math.PI/12),y+h-.43+.22*Math.sin(j*Math.PI/12),zz];
            for(let j=0;j<12;j++)body.beam(kit.gold,at(j),at(j+1),.021,.025,5);
            for(const shift of [-.70,-.35,0,.35,.70])body.beam(kit.brass,[xx+shift*rad,y+h*.605,zz],[xx+shift*rad,y+h-.32,zz],.010,.014,5);
          }
          const at=(xx,yy)=>[xx,yy,zz+sign*.083];
          const left=x-sign*w*.42,right=x+sign*w*.42;
          print(5,[at(left,y+.16),at(right,y+.16),at(right,y+h*.42),at(left,y+h*.42)],[0,0,sign]);
        }
        decor.fixture(x,y+h*.79,z,3.9,.66);
        break;
      }
      default:throw Error('Missing opera prop '+p.kind);
    }
  }
  // Chandeliers are hung in the high spaces. Fly bars, pulleys and small
  // work lights follow the backstage grid above the catwalk head-clearance.
  for(const z of [32,50,68])decor.chandelier(26.5,6.64,z,10,1.28);
  for(const [x,z] of [[42,13],[52,13]])decor.chandelier(x,7.18,z,10.8,.68);
  for(const z of [28,39,54,70])decor.wallSconce(17.19,3.16,z,'z',1);
  for(const z of [28,39,54,70])decor.wallSconce(35.81,3.16,z,'z',-1);
  for(const x of [60.2,70.6,81.4,91.5]){
    for(const [z,y,cap] of [[12.7,7.08,8],[86.2,3.64,4.6]]){
      roof.beam(kit.brass,[x,y+.06,z],[x,cap,z],.022,.022,6);
      center(roof,kit.brass,x,y,z,.3,.10,.30);
      decor.bulb(x,y-.15,z,.11,roof);decor.fixture(x,y-.4,z,7.8,.93);
    }
  }
  for(let x=69;x<99;x+=3.85){
    const cap=x<82?13.5:12;
    body.beam(kit.frame,[x,11.45,25.0],[x,11.45,70],.066,.075,8);
    for(const z of [26.4,46.6,68.3]){
      body.beam(kit.ink,[x,11.46,z],[x,cap,z],.025,.025,5);
      body.beam(kit.metal,[x-.078,11.82,z],[x+.078,11.82,z],.14,.14,8);
      roof.box(kit.frame,x-.17,cap-.16,z-.17,x+.17,cap,z+.17);
    }
  }
  for(const z of [29.0,38.7,48,57.3,66.8]){
    body.beam(kit.frame,[72.2,11.2,z],[72.2,11.51,z],.028,.028);
    body.beam(kit.ink,[72.2,11.16,z],[72.53,10.78,z],.16,.20,10);
    body.beam(kit.lamp,[72.525,10.786,z],[72.542,10.767,z],.116,.143,10);
    decor.fixture(73,8.8,z,9,.94);
  }
  for(const x of [85.2,96.8])for(const z of [30.2,47.8,63.4]){
    body.beam(kit.metal,[x,10.64,z],[x,11.90,z],.022,.022,5);
    body.lathe(kit.ink,x,10.45,z,[[0,.31],[.1,.30],[.21,.08]],10);
    body.lathe(kit.lamp,x,10.44,z,[[0,.253],[.016,.253]],10);decor.fixture(x,7.5,z,10.8,1.22);
  }
  // Low lamps reveal the sunken orchestra floor and the score stands.
  for(const z of [37.2,41.1,54.8,58.6]){
    for(const x of [57.27,67.75]){
      body.lathe(kit.brass,x,-1.8,z,[[0,.11],[.06,.14],[.1,.082],[.78,.047],[.84,.084]],8);
      decor.bulb(x,-.97,z,.080);decor.fixture(x,-.82,z,4.6,1.30);
    }
  }
  marqueeSalon(body,roof,kit,print,decor,layout,frame,T);
  marqueeSceneShop(body,kit,fixtures);
  marqueeBackstage(body,roof,kit,print,decor,layout,T);
  marqueeStreet(body,city,kit,decor,layout,roof);
  for(const f of deferredTrim)body.face(kit.kickplate,f.points,f.normal);
  const core=body.build(root),ceiling=roof.build(overhead),blocks=city.build(district);
  const borrowed=catalog.length?nightshiftOfficeFurniture(G,root,catalog):{draws:0,tris:0,catalog:{}};
  root.traverse(o=>{if(o.isMesh){o.name=o.name.replace(/^chasm-/,'marquee-');if(o.material===kit.lamp||o.material===kit.crystal)o.castShadow=false;}});
  marqueeBakeLighting(T,root,fixtures,layout);
  const stats={surfaceBakeMs:Math.round(kit.bakeMs),staticDraws:core.staticDraws+ceiling.staticDraws+blocks.staticDraws+borrowed.draws+seats.draws,
    triangles:core.triangles+ceiling.triangles+blocks.triangles+borrowed.tris+seats.triangles,seats:seats.count,fixtures:fixtures.length,
    kickplateDraws:root.children.filter(o=>o.isMesh&&o.material===kit.kickplate).length,
    kickplateHeightM:Number(Math.min(...layout.boxes.filter(b=>b.kind==='kickplate').map(b=>b.max[1]-b.min[1])).toFixed(4)),
    catalogue:borrowed.catalog};
  const trimGeometry=root.children.find(o=>o.material===kit.kickplate).geometry;
  const trimVertices=trimGeometry.attributes.position.count;
  return {fixtures,stats,catalog:borrowed.catalog,cutaway(active){
    overhead.visible=!active;district.visible=!active;seats.cutaway(active);
    trimGeometry.setDrawRange(0,active?trimVertices-6*deferredTrim.length:trimVertices);
  }};
}

export { buildMarqueeArt };
