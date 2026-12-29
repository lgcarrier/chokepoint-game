import {waterworks} from './waterworks.js';
import {ribbonUV} from './inlay.js';
const pi=Math.PI,signs=[-1,1],normals={E:[1,0],W:[-1,0],N:[0,-1],S:[0,1]};

// Facade coordinates face the street. Fine reveals project a few centimetres
// beyond the solid wall, leaving the gameplay arches entirely open.
export function architecture(l,k,mesh){
  const {box,face,beam,lathe}=mesh;
  function facade(x,y,z,dir){
    const [a,b]=normals[dir];
    const p=(u,v,d)=>[x+b*u+a*d,y+v,z-a*u+b*d];
    const block=(m,u,v,d,w,h,t,shade=1)=>{
      const [X,Y,Z]=p(u,v,d),dx=(a?t:w)/2,dz=(a?w:t)/2;
      box(m,X-dx,Y,Z-dz,X+dx,Y+h,Z+dz,{shade});
    };
    const panel=(m,u,v,d,w,h,shade=1)=>face(m,[p(u-w/2,v,d),p(u+w/2,v,d),p(u+w/2,v+h,d),p(u-w/2,v+h,d)],[a,0,b],shade);
    const band=(row,u,v,d,w,h,shade=1)=>face(k.inlay,
      [p(u-w/2,v,d),p(u+w/2,v,d),p(u+w/2,v+h,d),p(u-w/2,v+h,d)],
      [a,0,b],shade,ribbonUV(row,w,h));
    return {block,panel,band,p,n:[a,0,b]};
  }

  function lantern(x,y,z,s=1){
    const profile=(m,...pairs)=>lathe(m,x,y,z,pairs.map(([v,r])=>[v*s,r*s]),8,pi/8);
    profile(k.iron,[-.45,.021],[-.31,.068],[-.25,.181],[-.216,.145]);
    profile(k.brass,[.196,.18],[.229,.18],[.286,.117],[.361,.06],[.39,.07],[.46,.02]);
    for(let i=0;i<8;i++){
      const a=(i+.5)*pi/4;
      const v=(h,r)=>[x+s*r*Math.cos(a),y+h*s,z+s*r*Math.sin(a)];
      const w=(h,r)=>[x+s*r*Math.cos(a+pi/4),y+h*s,z+s*r*Math.sin(a+pi/4)];
      face(k.lantern,[v(-.222,.132),w(-.222,.132),w(.197,.165),v(.197,.165)],
        [Math.cos(a+pi/8),0,Math.sin(a+pi/8)],1,[[0,0],[1,0],[1,1],[0,1]]);
      beam(k.iron,v(-.249,.155),v(.205,.174),.013*s);
    }
    for(const v of [-.194,.125])profile(k.brass,[v,.166],[v+.031,.17]);
    l.lamps.push([x,y,z]);
  }
  function sconce(f,u,v){
    const {block,p}=f;
    block(k.iron,u,v-.01,.042,.141,.601,.081);
    block(k.iron,u,v+.49,.27,.055,.046,.58);
    beam(k.iron,p(u,v+.19,.072),p(u,v+.488,.381),.022);
    lantern(...p(u,v,.498));
  }
  function aperture(f,u,v,door=false,lit=false,scale=1){
    const {block,panel,p,n}=f,r=(door?.76:.46)*scale,h=(door?1.84:.94)*scale;
    const joinery=door?k.wood:k.shutter,lip=door?.144:.115;
    const q=(i,t,d)=>p(u+(r+t)*Math.cos(i*pi/12),v+h+(r+t)*Math.sin(i*pi/12),d);
    const glass=lit?k.windowLit:k.shadow;
    panel(door?joinery:glass,u,v,.036,2*r,h,.72);
    for(let i=0;i<12;i++){
      face(door?joinery:glass,[p(u,v+h,.036),q(i,0,.036),q(i+1,0,.036)],n,.73);
      const t=lip+(i===5||i===6?.032:0);
      face(k.marble,[q(i,0,.12),q(i+1,0,.12),q(i+1,t,.12),q(i,t,.12)],n,.82+.15*(i%2));
      face(k.darkStone,[q(i,0,.023),q(i+1,0,.023),q(i+1,0,.12),q(i,0,.12)],n,.74);
      if(i%2===0)beam(k.wood,p(u,v+h,.064),q(i+1,0,.069),.019);
    }
    for(const sign of signs){
      block(k.marble,u+sign*(r+.5*lip),v,.06,lip,h,.122,.82);
      block(joinery,u+sign*(r-.037),v,.081,.074,h,.078);
      block(k.limestone,u+sign*(r+.5*lip),v+h-.076,.08,lip+.091,.088,.16);
    }
    block(joinery,u,v+h-.062,.071,2*r,.082,.094);
    block(k.limestone,u,v-.056,.087,2*r+lip*3,.094,.24);
    if(door){
      f.band(1,u,v+h-.055,.123,2*r,.072);
      for(let i=-4;i<=4;i++)panel(k.shadow,u+r*i/5,v+.027,.041,.012,h-.046);
      for(const sign of signs){
        const a=u+sign*r*.5;
        for(const [from,size] of [[.32,.38],[.92,.53]]){
          const center=from>.5?a+sign*.106:a,w=from>.5?.277:.49;
          panel(k.shadow,center,v+from-.022,.043,w+.056,size+.044,.68);
          panel(k.wood,center,v+from,.047,w,size,1.19);
          f.band(3,center,v+from+.033,.051,w-.058,size-.066,1.36);
        }
        for(const b of [.19,.78,1.53]){
          block(k.iron,a,v+b,.068,r-.115,.071,.039);
          for(const dx of [-.28,0,.28])block(k.brass,a+dx*r,v+b+.017,.093,.035,.036,.018);
        }
        block(k.wood,u+sign*.046,v,.063,.079,h,.064);
        block(k.brass,u+sign*.16,v+.96,.084,.106,.175,.062);
        for(let j=0;j<8;j++){
          const ring=i=>p(u+sign*.16+.068*Math.cos(i*pi/4),v+1+.076*Math.sin(i*pi/4),.133);
          beam(k.brass,ring(j),ring(j+1),.013);
        }
      }
    }else{
      // Fine diagonals over deep shadow instead of opaque painted panes.
      for(const s of signs)for(let j=-4;j<=4;j++){
        const t=j/5,U=Math.max(-1,2*t-1),V=Math.min(1,2*t+1);
        const end=i=>p(u+r*i*s,v+h*(.5+t-i*.5),.078);
        beam(k.wood,end(U),end(V),.017);
      }
    }
  }

  function shutters(f,u,v){
    for(const sign of signs){
      const a=u+sign*.822;
      f.block(k.wood,a,v,.048,.407,1.06,.077,.69);
      f.block(k.shutter,a,v+.037,.09,.354,.99,.031);
      for(let j=0;j<9;j++)
        f.block(k.shutter,a,v+.116+j*.096,.127,.296,.076,.07,.76+.19*(j%3));
      for(const h of [.148,.83])f.block(k.iron,a-sign*.124,v+h,.16,.189,.035,.033);
    }
    f.band(2,u,v-.153,.063,1.27,.113);
  }

  // A row of half-round clay covers, each with a dark hollow at the
  // drip edge. The back is carried by a pitched timber soffit.
  function eaves(f,u,v,w,depth,green){
    const {block,p,n}=f,count=Math.ceil(w/.191),pitch=w/count;
    block(k.wood,u,v-.12,depth/2,w,.125,depth,.78);
    const tile=green?k.enamel:k.clay;
    for(let j=0;j<count;j++){
      const x=u-w/2+(j+.5)*pitch,d=depth+.076+.013*Math.cos(j*2.7);
      const point=(i,near)=>p(x+Math.cos(i*pi/4)*pitch*.52,
        v+(near?0:depth*.293)+.083*Math.sin(i*pi/4),near?d:.014);
      const end=[];
      for(let i=0;i<4;i++){
        end.push(point(i,true));
        face(tile,[point(i,true),point(i,false),point(i+1,false),point(i+1,true)],[0,1,0],.82+.21*Math.cos(j*1.72));
      }
      end.push(point(4,true));
      face(k.shadow,end,n,.61);
    }
  }

  function trim(f,length,h,teal){
    const {block}=f;
    block(k.wood,0,h-.441,.054,length,.102,.14,.68);
    block(teal?k.enamel:k.clay,0,h-.34,.067,length,.241,.16);
    f.band(teal?0:1,0,h-.334,.153,length,.221);
    block(teal?k.enamel:k.marble,0,h-.114,.127,length+.19,.116,.281);
    for(let u=-length/2+.35;u<length/2;u+=.76)
      block(k.wood,u,h-.53,.16,.132,.14,.373);
  }
  let index=0;
  for(const {x,z,X,Z,y,h,front,m} of l.houses){
    const palace=m==='marble',roof=y+h;
    box(k.adobe,x-.1,roof-.091,z-.1,X+.1,roof+.054,Z+.1);
    for(const side of signs){
      const a=side>0?X:x,b=side>0?Z:z;
      box(k[m],a-.093,roof,z,a+.093,roof+.38,Z);
      box(k[m],x,roof,b-.093,X,roof+.38,b+.093);
    }
    for(const dir of front){
      const [a,b]=normals[dir],length=a?Z-z:X-x;
      const f=facade((x+X+a*(X-x))/2,y,(z+Z+b*(Z-z))/2,dir);
      const count=Math.max(1,Math.floor(length/2.82));
      trim(f,length,h,palace||index%5===3);
      if(palace){
        f.panel(k.tile,0,.35,.019,length,.88);
        f.band(0,0,1.22,.026,length,.122);
        f.block(k.enamel,0,1.343,.039,length,.037,.094);
      }
      for(let j=0;j<count;j++){
        const u=length*((j+.5)/count-.5);
        // Reserve full plaster panels for painted route signs.
        if(x===74&&z===44||dir==='N'&&z===22||dir==='S'&&Z===82&&
          (x===28&&j===1||x===52.36))continue;
        const door=(j===(index%count)||palace&&j%2===1)&&length>2.25;
        // No doors halfway up a flight of stairs.
        const aboveShort=x===40&&dir==='W'&&f.p(u,0,0)[2]>26;
        if(!aboveShort&&(z<36||z>=56||dir==='N')){
          if(door)aperture(f,u,.063,true);
          else aperture(f,u,palace?1.49:1.15,false,index%7===2,.92);
        }
        if(h>=5.1&&!(palace&&dir==='S')){
          const v=palace?4.39:h-2.47;
          aperture(f,u,v,false,(j+index)%6===0,1.02);
          if((j+index)%4===1&&!palace&&x!==92){
            f.block(k.wood,u,v-.2,.222,1.56,.133,.58);
            for(const s of signs)beam(k.wood,f.p(u+s*.49,v-.65,.034),f.p(u+s*.49,v-.159,.48),.049);
            for(let n=-4;n<=4;n++)f.block(k.wood,u+.17*n,v-.09,.488,.04,.57,.052);
            f.block(k.wood,u,v+.45,.488,1.56,.079,.092);
            f.band(1,u,v-.194,.52,1.56,.112);
            eaves(f,u,v+1.69,1.82,.63,index%3!==0);
          }else if((j+index)%3!==0&&length/count>2.6)shutters(f,u,v);
        }
      }
      if(length>3.4&&z>=56&&index%2===0)sconce(f,-length/2+.58,3.08);
      index++;
    }
  }

  // The ring follows the same straight chords as the collision soffit.
  // Use linear cuts along each chord for mortar, never a second ellipse.
  for(const [axis,x,z,r,y,rise,d,m] of l.arches){
    const vault=y<2,riad=m==='marble',gate=!vault&&!riad&&m!=='brick';
    const v=(i,s,t=0,depth=0,flat=false)=>{
      const a=i*pi/9,p=[x,flat?y:y-rise+(rise+t)*Math.sin(a),z];
      p[2-axis]+=(r+t)*Math.cos(a);p[axis]+=s*(d/2+depth);return p;
    };
    for(let i=0;i<9;i++){
      const a=v(i,1),b=v(i,-1),c=v(i+1,-1),e=v(i+1,1),u=i*r*.34,U=u+r*.34;
      face(k[m],[a,b,c,e],[0,-1,0],.83,[[u,0],[u,d],[U,d],[U,0]]);
      for(const s of signs){
        const n=axis===2?[0,0,s]:[s,0,0];
        face(riad?k.marble:gate?k.plaster:k[m],[v(i,s),v(i+1,s),v(i+1,s,0,0,true),v(i,s,0,0,true)],n,.87);
        if(m==='brick')continue;
        const h=(riad?.188:vault?.267:.36)*(i===4?1.29:1),f=i===4?.14:.094;
        const p=(q,t,D=f)=>{
          const a=v(i,s,t,D),b=v(i+1,s,t,D);
          return a.map((u,j)=>u+q*(b[j]-u));
        };
        const base=riad?k.marble:k.limestone;
        const count=gate?3:2;
        // A continuous mortar bed behind the projecting stone ends.
        face(k.darkStone,[p(0,0,f-.012),p(1,0,f-.012),p(1,h,f-.012),p(0,h,f-.012)],n,.72);
        face(k.limestone,[p(0,.01,0),p(1,.01,0),p(1,.01,f-.009),p(0,.01,f-.009)],[0,-1,0],.71);
        for(let j=0;j<count;j++){
          const a0=(j+.017)/count,b0=(j+.983)/count;
          const path=(lo,hi,dep)=>[p(a0,lo,dep),p(b0,lo,dep),p(b0,hi,dep),p(a0,hi,dep)];
          const mat=gate?(i*count+j)%2?k.marble:k.clay:base;
          face(mat,path(0,h,f),n,vault?.77+.16*((i+j)%2):.9+.1*((i+j)%2));
          face(k.limestone,[p(a0,0),p(b0,0),p(b0,0,0),p(a0,0,0)],[0,-1,0],.83);
          face(mat,[p(a0,h),p(b0,h),p(b0,h,0),p(a0,h,0)],[0,1,0]);
          if(!vault){
            const H=riad?.088:.148;
            face(k.inlay,path(h-H,h-.009,f+.007),n,1,ribbonUV(riad?0:2,Math.hypot(c[0]-b[0],c[1]-b[1],c[2]-b[2])/count,H));
          }
        }
      }
    }
    if(m==='brick')continue;
    if(axis===0&&vault){
      // Along the drain the arch is flush with the sides. Wrap its
      // foot around onto those walls, including the sloped landing.
      const floor=-2-Math.min(1,Math.max(0,(x-54)/8));
      for(const side of signs){
        const f=facade(x,floor,z+side*r,side>0?'N':'S'),h=y-rise-floor;
        f.block(k.limestone,0,-.08,.003,d,h+.078,.104,.74);
        f.block(k.darkStone,0,-.064,.008,d+.05,.499,.14);
        f.block(k.limestone,0,h-.16,.024,d+.14,.186,.194);
        f.block(k.iron,0,h-.231,.015,d+.09,.069,.153);
      }
      continue;
    }
    if(gate){
      // Return the pilasters around the reveals where the adjacent
      // house hides their front. Stay flush with the existing opening.
      for(const s of signs){
        const f=facade(x+(axis===2?s*r:0),y-rise-2.55,z+(axis===0?s*r:0),
          axis===2?(s>0?'W':'E'):(s>0?'N':'S'));
        f.block(k.marble,0,0,-.013,d+.171,2.4,.066,.84);
        f.block(k.darkStone,0,0,.014,d+.263,.483,.059);
        f.block(k.limestone,0,2.39,.015,d+.319,.205,.097);
        f.block(k.enamel,0,2.332,.014,d+.247,.065,.065);
        f.band(2,0,.494,.029,d+.178,.156);
      }
    }
    for(const s of signs){
      const f=facade(x+(axis===0?s*d*.5:0),y,z+(axis===2?s*d*.5:0),axis===2?(s>0?'S':'N'):(s>0?'E':'W'));
      if(gate){
        f.block(k.wood,0,.65,.054,2*r+.75,.105,.154,.68);
        f.band(0,0,.748,.066,2*r+.68,.261);
        f.block(k.marble,0,1.01,.078,2*r+.8,.143,.206);
        f.block(k.enamel,0,1.144,.089,2*r+.93,.068,.234);
      }
      for(const side of signs){
        const u=side*(r+.152);
        if(riad)continue;
        // Only dress the springers that have actual pier or wall support.
        // The narrow ribs crossing the drain meet continuous side walls.
        const foot=vault?(x===49.25?-2:-3):y-rise-2.55;
        const t=y-rise-foot;
        f.block(k.limestone,u,-rise-.122,.046,.448,.183,.266);
        f.block(vault?k.darkStone:k.enamel,u,-rise-.175,.054,.39,.066,.187);
        if(t<.78)continue;
        const base=foot-y;
        f.block(vault?k.limestone:k.marble,u,base,.019,.304,t-.17,.131,vault?.74:.9);
        f.block(k.darkStone,u,base,.047,.38,.46,.192);
        f.block(k.limestone,u,base+.412,.079,.397,.078,.151);
        if(gate){
          f.panel(k.tile,u,base+.49,.089,.232,.58);
          f.block(k.enamel,u,base+1.07,.091,.268,.042,.068);
        }else f.band(3,u,base+.487,.092,.304,.112);
      }
    }
  }

  // Tower gates and crenellated walls at the southern entry.
  for(const [x,X,y,z] of [[28,38,6.05,82],[38,45.64,8.12,82],[52.36,58,8.12,82],[28,58,4.8,96.4],[46,52,5.34,82]]){
    for(let i=x+.59;i<X;i+=1.21){
      box(k.plaster,i-.365,y+.05,z-.39,i+.365,y+.93,z+.24);
      box(k.marble,i-.39,y+.93,z-.425,i+.39,y+1.01,z+.273);
    }
  }

  // Upper arcade in the riad and the two perpendicular gallery elevations.
  const portico=(x,y,z,dir,count,pitch,top,palace=false)=>{
    const f=facade(x,y,z,dir),{p,block}=f;
    const width=count*pitch;
    const beamMat=palace?k.marble:k.wood;
    for(let i=0;i<=count;i++){
      const u=i*pitch;
      block(beamMat,u,0,0,.19,top,.19);
      for(const v of [.03,.28,top-.42,top-.18])block(k.brass,u,v,0,.229,.061,.229);
      block(beamMat,u,top-.37,0,.33,.17,.288);
      block(beamMat,u,top-.24,0,.43,.1,.32);
      if(!palace){
        const foot=1.5-y;
        block(k.darkStone,u,foot,0,.412,.54,.412);
        block(k.limestone,u,foot+.49,0,.465,.122,.465);
        block(k.brass,u,foot+.61,0,.38,.047,.38);
        block(k.wood,u,-.63,0,.47,.295,.459);
        block(k.wood,u,-.43,0,.77,.16,.575);
        f.band(1,u,-.62,.239,.46,.154);
      }
      if(i===count)continue;
      // Carved spandrels stay in the upper metre of each bay. The
      // archivolt has front and back faces and a continuous soffit.
      const mid=u+pitch/2,span=pitch/2-.089;
      const arc=(j,relief,d)=>{
        const a=j*pi/16;
        return p(mid+(span+relief*.19)*Math.cos(a),top-1.053+(.68+relief)*Math.sin(a),d);
      };
      for(let j=0;j<16;j++){
        for(const s of signs){
          const n=f.n.map(a=>a*s),D=s*.092;
          const hi=j=>p(mid+span*Math.cos(j*pi/16),top-.105,D);
          face(beamMat,[arc(j,0,D),arc(j+1,0,D),hi(j+1),hi(j)],n,palace?.95:.72);
          face(k.inlay,[arc(j,0,D*1.09),arc(j+1,0,D*1.09),arc(j+1,.147,D*1.09),arc(j,.147,D*1.09)],
            n,1.12,ribbonUV(palace?0:1,.12+.32*Math.sin((j+.5)*pi/16),.147));
        }
        face(beamMat,[arc(j,0,-.092),arc(j,0,.092),arc(j+1,0,.092),arc(j+1,0,-.092)],[0,-1,0]);
      }
      for(const s of signs)block(beamMat,mid+s*span,top-1.11,0,.33,.087,.287);
      for(let j=1;j<pitch/.24;j++)block(k.wood,u+j*.24,palace?.03:.38,0,.047,palace?.93:.57,.054);
      if(!palace)block(k.wood,u+pitch/2,.45,0,pitch,.077,.129);
      block(k.wood,u+pitch/2,palace?.95:.93,0,pitch,.095,.128);
      block(k.wood,u+pitch/2,top-.16,0,pitch,.172,.247);
      if(i%2===1){
        beam(k.iron,p(u+pitch/2,top-.18,.022),p(u+pitch/2,top-.301,.022),.017);
        lantern(...p(u+pitch/2,top-.692,.022),.96);
      }
    }
    // The original fascia sat inside the roof slab. Mount the new
    // carved edge on the actual overhang, including its two returns.
    const depth=palace?.47:dir==='S'?.68:.63;
    block(k.wood,width/2,top-.108,depth,width+.32,.327,.152);
    f.band(palace?0:1,width/2,top-.079,depth+.083,width+.32,.25,1.21);
    eaves(f,width/2,top+.204,width+.56,depth+.132,true);
    for(let j=.18;j<width;j+=.52)block(k.wood,j,top-.169,depth*.53,.103,.167,depth+.086,.78);
    if(!palace){
      block(k.wood,width/2,-.34,.234,width+.21,.349,.138,.78);
      f.band(1,width/2,-.266,.31,width+.21,.242,1.24);
      block(k.enamel,width/2,-.036,.247,width+.22,.065,.194);
    }
  };
  roofRiad();
  function roofRiad(){
    box(k.wood,36,10.02,6,58,10.23,8.46);
    portico(38,6.74,8,'S',5,3.6,3.28,true);
    const f=facade(47,2.5,8.28,'S');
    f.block(k.enamel,0,3.9,.034,18.62,.321,.112);
    f.band(0,0,3.915,.103,18.62,.28);
    for(const x of [38,41.6,45.2,48.8,52.4,56]){
      const u=x-47;
      f.block(k.tile,u,.36,0,.536,.882,.051);
      f.block(k.enamel,u,1.24,.017,.559,.061,.075);
      f.block(k.marble,u,2.544,.017,.687,.157,.153);
      f.band(0,u,2.536,.102,.686,.151);
      sconce(f,u,2.65);
    }
  }
  portico(65,4.8,19.78,'S',5,4.6,3.38);
  portico(88.22,4.8,20,'W',4,3.95,3.38);
  for(const v of [.45,.93])box(k.wood,88,4.8+v,35.76,92,4.88+v,35.92);
  for(let x=88.29;x<92;x+=.24)box(k.wood,x,5.14,35.8,x+.048,5.78,35.86);
  for(const x of [67,71.9,76.2,81,85.6]){
    aperture(facade(x,1.5,16.5,'S'),0,.078,true);
    if(x<78)aperture(facade(x,4.8,16.5,'S'),0,.35);
  }
  for(const [x,z,dir,y,len] of [[49,60,'N',1.5,22],[60,52,'W',1.5,16],[36,52,'E',1.5,16],[61,36,'S',1.5,5]]){
    const f=facade(x,y,z,dir);
    for(let j=-len/2+2;j<len/2;j+=3.78){
      if(dir==='W'&&j<3.2||dir==='E'&&j>3)continue;
      aperture(f,j,1.11);
    }
  }
  waterworks(k,mesh,facade);
  // Damped brick vaults. Oil lanterns are local light sources and also
  // illuminate the brickwork baked into the surface response.
  for(const [x,y,z,dir] of [[45.56,.17,62.6,'E'],[52.94,.16,65.4,'W'],[45.56,.17,70.6,'E'],
    [52.94,.16,73.44,'W'],[77.2,-.47,57,'E'],[84.8,-.47,61,'W'],[77.2,-.47,65,'E'],
    [84.8,-.47,71,'W'],[77.2,-.47,76,'E'],[84.8,-.47,81,'W'],[77.2,-.47,87.26,'E'],
    [59,.18,66,'S'],[65,-.54,70,'N'],[71,-.54,66,'S'],[51.97,1.93,79,'W'],
    [58.63,2.56,82,'S'],[65,.85,82,'S'],[85.96,1,52,'W'],[80.04,3.47,46,'E'],
    [40.12,.12,62,'N'],[43.96,.35,54,'W'],[36,3.92,48,'E'],[48,4.35,60,'N'],
    [60,5.08,51,'W'],[57,4.65,36,'S'],[36,4.03,45,'E'],
    [32,6.15,34,'W'],[31.98,8.98,20.5,'W'],[10,7.38,30,'E'],
    [36,5.42,15,'E'],[58,5.42,18,'W'],[40,5.39,27,'W'],[46,5.03,24,'E'],
    [64,4.19,33,'E'],[74,4.54,44,'N'],[92,4.29,39,'W'],[86.75,4.59,44,'N'],
    [14,5.09,46.5,'W'],[6,3.5,52,'E'],[6,4.98,46,'E'],
    [19,9.44,18,'S'],[27,9.44,18,'S'],[10,7.08,34.5,'E'],
    [6,3.37,64,'E'],[14,3.54,59,'W'],[22,3.4,77,'W'],[14,3.27,84,'E'],
    [36,3.08,82,'S'],[53,3.09,82,'S']])sconce(facade(x,y,z,dir),0,0);

  // The covered end of the souk has a pair of cedar store doors on
  // the blind abutment. The high vents follow the upstairs landings.
  for(const [x,y,z,dir] of [[60,1.5,42,'W'],[36,1.5,42.29,'E'],[64,1.5,32.05,'E']]){
    const f=facade(x,y,z,dir);
    aperture(f,0,.076,true);
    for(const s of signs)f.block(k.enamel,s*.985,.36,.033,.067,2.18,.099);
    f.band(1,0,2.82,.109,2.13,.152);
  }
  for(const [x,y,z,dir] of [[57.5,5.81,33.1,'W'],[62,5.32,30,'N'],
    [80.08,5.83,12,'S'],[84.13,5.83,12,'S'],
    [64,6.12,33.1,'E'],[34,6.92,26,'S'],[32,8.64,22.5,'W'],
    [61.84,5.03,10,'S']]){
    const f=facade(x,y,z,dir);
    f.panel(k.shadow,0,0,.025,1.47,.712);
    for(const s of signs)f.block(k.wood,s*.775,-.049,.047,.107,.85,.123);
    for(const v of [-.071,.704])f.block(k.wood,0,v,.084,1.85,.098,.224);
    for(let i=-5;i<=5;i++)f.block(k.shutter,i*.13,.018,.083,.054,.686,.081);
    f.band(0,0,-.273,.036,1.58,.189);
  }
  // Set the clerestory behind the upper arcade. Glazed transoms are
  // narrow enough to keep each arched opening distinct at street level.
  for(let i=0;i<5;i++){
    const f=facade(39.8+3.6*i,7.08,6,'S');
    aperture(f,0,.14,false,i===1||i===4,1.09);
    f.band(0,0,1.983,.055,1.68,.207);
  }
  // Crossbeams and inset cedar panels break up the deep gallery soffit.
  for(const [x,z,dir,count,len] of [[64.5,19.8,'S',23,23.5],[88.22,20,'W',16,16.4]]){
    const f=facade(x,8.18,z,dir);
    f.block(k.wood,len/2,-.162,-3.017,len,.18,.281,.73);
    f.band(1,len/2,-.157,-2.87,len,.134);
    for(let i=0;i<count;i++){
      const u=(i+.5)*len/count;
      f.block(k.wood,u,-.113,-1.63,.123,.12,3.294,.75);
      f.block(k.wood,u,-.176,-2.89,.178,.086,.519);
      f.block(k.brass,u,-.121,-1.03,.127,.106,.095);
    }
  }
  // The staircase in the souk is fully enclosed under its grade.
  // Express that solid face as boarded storage bays with iron straps.
  const stair=facade(56,1.5,46,'W');
  for(let i=0;i<8;i++){
    const u=.55+i*1.12,H=3.3-.33*(u+.53);
    stair.block(k.wood,u,.044,.022,1.071,H-.103,.086,.72+.14*(i%3));
    for(let j=-2;j<=2;j++)stair.panel(k.shadow,u+.208*j,.047,.07,.015,H-.119);
    for(const y of [.157,H-.19])stair.block(k.iron,u,y,.084,1.075,.082,.048);
    if(i<6)beam(k.wood,stair.p(u-.493,.23,.096),stair.p(u+.49,H-.177,.096),.042);
  }
  beam(k.wood,stair.p(0,3.21,.072),stair.p(9.58,.048,.072),.093,.102);

  // Knee braces, broad stringers and tie beams visible under the bridge.
  for(const z of [40.25,43.75]){
    beam(k.wood,[36,4.411,z],[60,4.411,z],.186,.116);
    for(const x of [41,54])for(const s of signs)
      beam(k.wood,[x,3.76,z],[x+s*1.45,4.45,z],.117,.114);
  }
  for(let x=36.4;x<60;x+=.75)box(k.wood,x-.083,4.39,40,x+.083,4.55,44);
  for(const x of [41,54])sconce(facade(x,1.5,43.9,'S'),0,2.18);
  for(const z of [40.25,43.75])for(const x of [41,54]){
    box(k.darkStone,x-.2,1.5,z-.2,x+.2,2.02,z+.2);
    for(const y of [2,3.52,4.07]){
      box(k.iron,x-.186,y,z-.186,x+.186,y+.113,z+.186);
      box(k.brass,x-.19,y+.073,z-.19,x+.19,y+.096,z+.19);
    }
  }
  for(const [x,z,dir,len] of [[46,44,'S',20],[50,40,'N',20]]){
    const f=facade(x,4.8,z,dir);
    f.block(k.wood,0,-.25,.061,len,.311,.168,.66);
    f.band(1,0,-.222,.151,len,.259,1.28);
    f.block(k.shutter,0,.062,.111,len,.054,.124);
    for(let i=0;i<10;i++){
      const u=-len/2+1+i*2;
      f.block(k.wood,u,-.329,.168,.129,.443,.067);
      for(const y of [-.27,.042])f.block(k.brass,u,y,.207,.058,.055,.021);
    }
  }
  for(const {a,b,h,style} of l.rails)if(style==='timber'){
    const count=Math.ceil(Math.hypot(a[0]-b[0],a[2]-b[2])/1.92);
    for(let j=0;j<=count;j++){
      const [x,y,z]=a.map((v,i)=>v+(b[i]-v)*j/count);
      for(const t of [y+h+.066,y+1.107]){
        box(k.iron,x-.067,t,z-.067,x+.067,t+.071,z+.067);
        box(k.brass,x-.068,t+.044,z-.068,x+.068,t+.059,z+.068);
      }
      box(k.brass,x-.059,y+1.289,z-.059,x+.059,y+1.31,z+.059);
    }
  }
  // Tile inserts on the risers are registered to the same step count
  // as the stone nosings. Keep both ends back from the kickplates.
  for(const slab of l.slabs)if(slab.stairs&&['spice-stairs','drying-stairs','gallery-steps','cellar-exit'].includes(slab.id)){
    const [x,y,z]=slab.top[0],[X,Y,Z]=slab.top[2],count=Math.ceil(Math.abs(y-Y)/.185);
    const step=(y-Y)/count;
    for(let j=1;j<count;j++){
      const f=facade((x+X)/2,y-(j+.5)*step,z+(Z-z)*j/count,'S');
      const row=slab.id==='cellar-exit'?3:slab.id==='spice-stairs'?2:0;
      for(const s of signs)f.band(row,s*((X-x)/2-.63),.008,.006,.78,step-.066);
    }
  }

  for(const {kind,x,y,z,w,h,d,dir,poles} of l.props){
    if(kind==='line'){
      // Cross-alley ropes are tied to the walls, other spans to cedar poles.
      for(const [a,base,b] of poles){
        beam(k.wood,[a,base,b],[a,y+h+.23,b],.074,.074,8);
        lathe(k.iron,a,base,b,[[0,.178],[.082,.178],[.106,.11],[.377,.094]],8);
        lathe(k.brass,a,base,b,[[.319,.106],[.36,.106]],8);
        for(const t of [y+h-.075,y+h+.087])beam(k.brass,[a,t,b],[a,t+.048,b],.067,.068,8);
      }
    }else if(kind==='planks'){
      for(let i=0;i<4;i++){
        const a=dir==='S'?w/4:0,b=dir==='E'?d/4:0;
        const inset=.137*Math.sin(2.19*i+x);
        box(k.wood,x-w/2+i*a+(a?0:inset),y,z-d/2+i*b+(b?0:inset),
          x+w/2-(3-i)*a-.024+(a?0:inset),y+h,z+d/2-(3-i)*b-.024+(b?0:inset),{shade:.58+i*.132});
        for(const s of signs)lathe(k.iron,x+(a?(i-1.5)*a:s*(w/2-.31)),y+h,
          z+(b?(i-1.5)*b:s*(d/2-.31)),[[0,.024],[.006,.024]],6);
      }
    }
  }
}
