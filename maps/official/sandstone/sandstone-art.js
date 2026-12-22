import { sandstoneDetail } from './sandstone-detail.js';
import { sandstoneLandmarks } from './sandstone-props.js';
import { nightshiftSedan } from '../../shared/nightshift-art.js';

// All architecture detail enters the same static material batches as the walls.
// Gameplay and the renderer share the landmark footprints and portal survey.
function buildSandstoneArt(G,layout,kit,draw) {
  const T=G.THREE,{box,beam,face,lathe}=draw;
  const catalog={},models=new Map();
  const note=name=>{catalog[name]=(catalog[name]||0)+1;};
  function cub(m,x,y,z,w,h,d,shade=1) {
    box(m,x-w/2,y,z-d/2,x+w/2,y+h,z+d/2,{shade});
  }

  // Oriented wall plane. u runs along the wall, v is vertical and t is the
  // distance proud of its outward face. All architectural cuts use this frame.
  function facade(axis,x,y,z,sign) {
    const normal=axis==='x'?[0,0,sign]:[sign,0,0];
    const p=(u,v,t=0)=>axis==='x'?[x+u,y+v,z+t*sign]:[x+t*sign,y+v,z+u];
    const block=(m,u,v,t,w,h,d,shade=1)=>{
      const c=p(u,v,t);cub(m,...c,axis==='x'?w:d,h,axis==='x'?d:w,shade);
    };
    return {p,normal,block};
  }
  const detail=sandstoneDetail(kit,draw,facade);
  function archStones(frame,radius,spring,rise,band,offset,depth,count=11) {
    const {p,normal}=frame;
    const circle=(a,r,h,t)=>p(r*Math.cos(a),spring+h*Math.sin(a),t);
    for(let i=0;i<count;i++){
      const a=(i+.014)*Math.PI/count,b=(i+.986)*Math.PI/count;
      const crown=i===Math.floor(count/2)?band*1.26:band;
      const at=t=>[circle(a,radius,rise,t),circle(b,radius,rise,t),
        circle(b,radius+crown,rise+crown,t),circle(a,radius+crown,rise+crown,t)];
      const front=at(offset+depth),back=at(offset);
      const shade=.83+.17*(.5+.5*Math.sin(i*25.19));
      face(kit.paleStone,front,normal,shade);
      for(let k=0;k<4;k++){
        const l=(k+1)%4;
        const mid=(a+b)/2,dy=k===0?-Math.sin(mid):Math.sin(mid);
        face(kit.ashlar,[front[k],back[k],back[l],front[l]],k===0||k===2?[0,dy,0]:normal,shade*.83);
      }
    }
  }
  function blindArch(frame,half,spring,rise,band,slats=false,masonry=false) {
    const {p,normal,block}=frame,all=[p(-half,0,.025),p(half,0,.025)];
    for(let j=0;j<=16;j++){
      const a=Math.PI*j/16;
      all.push(p(half*Math.cos(a),spring+rise*Math.sin(a),.025));
    }
    face(masonry?kit.insetStone:kit.recess,all,normal,masonry?.78:.75);
    if(slats){
      for(let i=-2;i<=2;i++) {
        const u=i*half*.328,head=spring+rise*Math.sqrt(1-(u/half)**2);
        block(kit.iron,u,.12,.035,.028,head-.14,.055);
      }
      block(kit.iron,0,spring*.72,.066,half*1.93,.055,.05);
    }
    for(const side of [-1,1]){
      block(kit.ashlar,side*(half+band*.5),0,.077,band,spring,.154);
      block(kit.paleStone,side*(half+band*.5),spring-.085,.108,band+.105,.11,.216);
    }
    block(kit.paleStone,0,-.075,.085,2*half+band*2+.10,.14,.18);
    archStones(frame,half,spring,rise,band,.022,.14,11);
  }

  function dome(prop) {
    const [x,y,z]=prop.position,[w,h,d]=prop.size;
    // A square plinth supports the octagonal drum. The southern scaffold sits
    // inside its survey envelope, with tie beams and two courses of planking.
    const dz=z-.34,bw=w-.65,bd=d-1.08,basal=h*.354;
    cub(kit.stucco,x,y,dz,bw,basal,bd);
    cub(kit.darkStone,x,y,dz,bw+.12,.35,bd+.12);
    cub(kit.paleStone,x,y+basal-.27,dz,bw+.17,.17,bd+.17);
    cub(kit.ashlar,x,y+basal-.10,dz,bw+.30,.15,bd+.30);
    const drumRadius=bw*.468,base=y+basal+.04;
    lathe(kit.paleStone,x,base,dz,[[0,drumRadius+.09],[.14,drumRadius+.09],[.26,drumRadius-.07]],12,Math.PI/12);
    lathe(kit.ashlar,x,base+.24,dz,[[0,drumRadius-.07],[.74,drumRadius-.07],[.85,drumRadius+.055]],12,Math.PI/12);
    const spring=base+1.09,rx=drumRadius+.025,dy=h-(spring-y)-.22;
    lathe(kit.domeJoint,x,spring-.05,dz,[[0,rx+.035],[.145,rx+.045],[.21,rx-.04]],24);
    for(const side of [-1,1]){
      for(const du of [-bw*.255,bw*.255]){
        blindArch(facade('x',x+du,y+.64,dz+side*bd/2,side),.40,.71,.37,.14,true);
      }
      blindArch(facade('z',x+side*bw/2,y+.63,dz,side),.63,.71,.45,.16,true);
    }
    detail.drum(x,base,dz,drumRadius-.048);
    const rows=10,segments=32;
    function shell(a,e,inner=false){
      const r=(rx-(inner?.19:0))*Math.cos(e);
      return [x+r*Math.cos(a),spring+.14+(dy-(inner?.16:0))*Math.sin(e),dz+r*Math.sin(a)];
    }
    // The breach crosses several courses so its profile is visible from the
    // site entrances; the broken edges expose the darker stone inside the shell.
    const lost=(row,j)=>{
      const i=(j+segments)%segments;
      return row>=2&&row<=7&&Math.abs(i-5)<=Math.max(0,3-Math.abs(row-5)*.76)
        ||row>=7&&i>=17&&i<=19;
    };
    for(let row=0;row<rows;row++)for(let i=0;i<segments;i++){
      if(lost(row,i))continue;
      const a=2*Math.PI*i/segments,b=2*Math.PI*(i+1)/segments;
      const e=Math.PI*row/(rows*2),f=Math.PI*(row+1)/(rows*2);
      const corners=inner=>[shell(a,e,inner),shell(b,e,inner),shell(b,f,inner),shell(a,f,inner)];
      const outer=corners(false),inner=corners(true);
      const normal=[Math.cos((a+b)/2)*Math.cos(e),Math.sin((e+f)/2),Math.sin((a+b)/2)*Math.cos(e)];
      const shade=.85+.14*(.5+.5*Math.sin((i>>1)*9.2+row*12.1));
      const chipped=lost(row,i-1)||lost(row,i+1)||lost(row+1,i)||lost(row-1,i);
      const glaze=!chipped||Math.sin(i*32.7+row*13.6)>.38;
      face(glaze?kit.verdigris:kit.domeStone,outer,normal,shade);
      // Preserve the underside of sections bordering the open ruins.
      face(kit.domeJoint,inner,normal.map(v=>-v),.70);
      const adjacent=[[row-1,i],[row,i+1],[row+1,i],[row,i-1]];
      for(let k=0;k<4;k++)if(lost(...adjacent[k])){
        const l=(k+1)%4;face(kit.domeJoint,[outer[k],outer[l],inner[l],inner[k]],normal,.82);
        const a=outer[k],b=outer[l],opposite=outer[(l+1)%4];
        const fracture=a.map((v,c)=>(v*.34+b[c]*.66)+(b[c]-opposite[c])*.25);
        face(kit.paleStone,[a,b,fracture],normal,.70);
      }
      if(i%4===0&&row<rows-1)beam(kit.brass,outer[0],outer[3],.052,.067,6);
    }
    lathe(kit.iron,x,spring+.14+dy-.12,dz,[[0,.17],[.10,.13],[.13,.075],[.20,.065]],9);
    const far=z+d*.492,near=dz+bd*.505,left=x-bw*.48,right=x+bw*.48;
    for(const u of [left,x,right])for(const zz of [near,far]) {
      beam(kit.wood,[u,y+.02,zz],[u,y+basal+1.23+(u===left?.22:0),zz],.053);
      for(const v of [basal*.6,basal+.28])
        beam(kit.iron,[u-.085,y+v,zz-.06],[u+.085,y+v,zz+.06],.032);
    }
    for(const zz of [near,far]){
      for(const v of [basal*.58,basal+.24,basal+.95])
        beam(kit.wood,[left-.08,y+v,zz],[right+.08,y+v,zz],v>basal+.4?.036:.062);
      for(const [a,b] of [[left,x],[x,right]])
        beam(kit.wood,[a,y+.22,zz],[b,y+basal+.23,zz],.042);
    }
    for(let i=0;i<5;i++){
      const v=near+(far-near)*(i+.5)/5;
      cub(kit.wood,x,y+basal+.29,v,right-left+.19,.092,(far-near)/5-.019,.78+.044*i);
    }
    for(const u of [left+.14,left+.66])
      beam(kit.wood,[u,y+.03,far+.045],[u,y+basal+.6,far-.035],.035);
    for(let k=0;k<9;k++)beam(kit.wood,[left+.13,y+.26+k*.30,far],[left+.67,y+.26+k*.30,far],.025);
  }

  function fitNative(prop,name,options) {
    const key=name+':'+(options.color||'default');
    if(!models.has(key)){
      const model=G.props.build(name,options),bounds=new T.Box3().setFromObject(model);
      models.set(key,{model,min:bounds.min.clone(),center:bounds.getCenter(new T.Vector3()),size:bounds.getSize(new T.Vector3())});
      // Dropping one-off small-print decals avoids a material draw per crate.
      // Keep container markings and all structural joinery from Chokepoint.
      const labels=[];model.traverse(m=>{if(name!=='container20'&&m.material?.name==='label')labels.push(m);});
      for(const m of labels)m.parent.remove(m);
    }
    const {model,min,center,size}=models.get(key),[x,y,z]=prop.position,[w,h,d]=prop.size;
    const turn=d>w&&size.x>size.z;
    const sx=(turn?d:w)/size.x,sy=h/size.y,sz=(turn?w:d)/size.z;
    model.scale.set(sx,sy,sz);model.rotation.y=turn?Math.PI/2:0;
    model.position.set(x-(turn?sz*center.z:sx*center.x),y-min.y*sy,z-(turn?-sx*center.x:sz*center.z));
    draw.model(model);note(name);
  }

  function truck(prop) {
    const [x,y,z]=prop.position,[w,h,d]=prop.size,sideways=w>d;
    const L=Math.max(w,d),W=Math.min(w,d),S=Math.min(1,W/2.4);
    const p=(s,v,u)=>sideways?[x+s*L,y+v*h,z+u*W]:[x+u*W,y+v*h,z+s*L];
    const b=(m,s,v,u,l,height,width)=>{
      const c=p(s,v,u);cub(m,...c,sideways?l*L:width*W,height*h,sideways?width*W:l*L);
    };
    const n=(s,v,u)=>sideways?[s,v,u]:[u,v,s];
    b(kit.iron,0,.226,0,.976,.102,.61);
    b(kit.carOlive,-.322,.310,0,.318,.254,.87);
    b(kit.carOlive,-.427,.55,0,.126,.055,.85);
    b(kit.iron,-.493,.252,0,.021,.10,.92);
    b(kit.iron,-.488,.399,0,.012,.13,.49);
    for(let i=0;i<8;i++)b(kit.metal,-.496,.408+i*.016,0,.006,.007,.40);
    for(const side of [-1,1]){
      b(kit.chalk,-.494,.436,side*.337,.009,.080,.111);
      b(kit.carOlive,-.32,.285,side*.42,.265,.053,.115);
      b(kit.metal,-.18,.224,side*.43,.15,.035,.12);
    }
    const cab=[[-.369,.558,.417],[-.319,.83,.399],[-.142,.83,.399],[-.133,.558,.417]];
    face(kit.windshield,[p(cab[0][0],cab[0][1],-.405),p(cab[0][0],cab[0][1],.405),
      p(cab[1][0],cab[1][1],.392),p(cab[1][0],cab[1][1],-.392)],n(-1,.2,0));
    b(kit.carOlive,-.231,.825,0,.193,.046,.86);
    b(kit.carOlive,-.137,.55,0,.014,.28,.839);
    for(const side of [-1,1]){
      face(kit.windshield,cab.map(([s,v,u])=>p(s,v,u*side)),n(0,0,side));
      for(const [a,c] of [[0,1],[1,2],[2,3],[3,0]])
        beam(kit.carOlive,p(cab[a][0],cab[a][1],cab[a][2]*side),p(cab[c][0],cab[c][1],cab[c][2]*side),.030*S);
      beam(kit.carOlive,p(-.235,.558,.421*side),p(-.233,.831,.40*side),.021*S);
      beam(kit.iron,p(-.30,.65,.416*side),p(-.31,.67,.480*side),.022*S);
      b(kit.iron,-.31,.620,side*.478,.030,.095,.027);
      b(kit.iron,-.181,.493,side*.439,.039,.015,.019);
      for(const ss of [-.353,.256,.393]){
        const radius=h*.153;
        beam(kit.rubber,p(ss,.154,side*.339),p(ss,.154,side*.488),radius,radius,20);
        beam(kit.metal,p(ss,.154,side*.489),p(ss,.154,side*.495),radius*.58,radius*.58,14);
        beam(kit.carOlive,p(ss,.154,side*.494),p(ss,.154,side*.5),radius*.32,radius*.32,10);
      }
    }
    b(kit.wood,.183,.329,0,.592,.047,.88);
    for(const side of [-1,1]){
      for(let i=0;i<3;i++)b(kit.wood,.184,.390+i*.067,side*.422,.593,.055,.030);
      for(let i=0;i<5;i++)b(kit.carOlive,-.095+i*.143,.352,side*.445,.014,.255,.022);
    }
    for(let i=0;i<3;i++)b(kit.wood,.479,.388+i*.067,0,.013,.055,.846);
    b(kit.metal,.49,.242,0,.015,.085,.89);
    if(prop.open){
      fitNative({position:p(.16,.38,0),size:sideways?[L*.43,h*.60,W*.74]:[W*.74,h*.60,L*.43]},'tarp_cargo',{seed:215,wear:.7});
    } else {
      const ribs=[[-.419,.568],[-.413,.792],[-.316,.948],[-.13,.989],[.13,.989],[.316,.948],[.413,.792],[.419,.568]];
      for(let i=1;i<ribs.length;i++){
        const [u,a]=ribs[i-1],[U,A]=ribs[i];
        for(let j=0;j<8;j++){
          const s=-.099+j*.0713,S2=s+.0713,v=j%2?.014:0,v2=j%2?0:.014;
          face(kit.cloth,[p(s,a-v,u),p(s,A-v,U),p(S2,A-v2,U),p(S2,a-v2,u)],n(0,1,u+U),.92+.055*(j%2));
        }
      }
      face(kit.cloth,ribs.map(([u,v])=>p(-.098,v,u)),n(-1,0,0));
      face(kit.recess,ribs.map(([u,v])=>p(.464,v,u)),n(1,0,0),.66);
      for(const s of [-.095,.047,.19,.333,.473])
        for(let j=1;j<ribs.length;j++)
          beam(kit.wood,p(s,ribs[j-1][1]+.004,ribs[j-1][0]),p(s,ribs[j][1]+.004,ribs[j][0]),.017*S,.013*S);
    }
  }

  function canopy(prop) {
    const [x,y,z]=prop.position,[w,h,d]=prop.size;
    const nx=10,nz=7;
    function point(i,j){
      const a=i/nx,b=j/nz;
      return [x+(a-.5)*w,y+h-.33*Math.sin(Math.PI*a)-.16*Math.sin(Math.PI*b)
        +.061*Math.sin(i*1.5+j*.8),z+(b-.5)*d];
    }
    for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
      face(kit.net,[point(i,j),point(i+1,j),point(i+1,j+1),point(i,j+1)],[0,1,0]);
    }
    for(const j of [0,nz])for(let i=0;i<nx;i++)beam(kit.wood,point(i,j),point(i+1,j),.017);
    for(const i of [0,nx])for(let j=0;j<nz;j++)beam(kit.wood,point(i,j),point(i,j+1),.017);
  }

  function tower(prop) {
    const [x,y,z]=prop.position,[w,h,d]=prop.size;
    const eave=h-.65;
    cub(kit.stucco,x,y,z,w,eave,d);
    cub(kit.darkStone,x,y,z,w+.06,.35,d+.06);
    cub(kit.ashlar,x,y+eave-.32,z,w+.05,.13,d+.05,.81);
    cub(kit.paleStone,x,y+eave-.09,z,w+.14,.14,d+.14);
    cub(kit.sand,x,y+eave+.046,z,w-.30,.04,d-.30,.86);
    for(const axis of ['x','z'])for(const sign of [-1,1]){
      const across=axis==='x',length=across?w:d;
      const frame=facade(axis,x+(across?0:sign*w/2),y,z+(across?sign*d/2:0),sign);
      const pieces=Math.ceil(length/.68);
      for(let j=0;j<pieces;j++){
        if(prop.ruin&&(j===pieces-2||j===2&&sign<0))continue;
        const u=length*((j+.5)/pieces-.5),high=.39+.12*Math.sin(j*1.72+length);
        frame.block(kit.stucco,u,eave+.053,-.078,length/pieces-.018,high,.21,.94);
        frame.block(kit.paleStone,u,eave+.053+high,-.078,length/pieces-.012,.082,.24,.90);
      }
      // Recessed upper shutters sit below the parapet and wrap the corners.
      const count=Math.max(1,Math.floor(length/2.4));
      for(let j=0;j<count;j++){
        const u=length*((j+.5)/count-.5);
        const center=frame.p(u,eave-1.63,0);
        const win=facade(axis,...center,sign);
        const half=prop.ruin?.22:.31;
        blindArch(win,half,.72,.29,.11,true);
        win.block(kit.wood,0,-.10,.105,half*2+.34,.095,.22);
      }
      for(let j=1;j<Math.ceil(length/.92);j++){
        const u=-length/2+j*.92;
        frame.block(kit.wood,u,eave-.59,.054,.10,.125,.15,.79);
      }
    }
    if(prop.awning){
      // Sun-bleached hanging canvas on the south alley's upper storey.
      const near=z-d/2-.085,far=near-2.25,ax=x-w*.43,bx=x+w*.43;
      const p=(u,v)=>[ax+(bx-ax)*u,y+3.21-.47*v-.24*Math.sin(Math.PI*u)-.16*Math.sin(Math.PI*v),near+(far-near)*v];
      for(let j=0;j<8;j++){
        const a=j/8,b=(j+1)/8;
        for(const [v,V] of [[0,.5],[.5,1]])face(kit.awning,[p(a,v),p(b,v),p(b,V),p(a,V)],[0,1,0],.83+.13*(j%2));
      }
      for(const u of [0,1])beam(kit.wood,p(u,0),p(u,1),.049);
      beam(kit.wood,p(0,1),p(1,1),.038);
    }
  }

  const native={'crate':'crate_wood','crate-stack':'crate_stack','tarp-load':'tarp_cargo','barrel':'barrel','container':'container20','pallet-stack':'pallet_stack','ibc-tote':'ibc_tote'};
  for(const prop of layout.props||sandstoneLandmarks()){
    if(prop.kind==='crate'||prop.kind==='crate-stack'){
      detail.freight(prop);note(native[prop.kind]);
    } else if(native[prop.kind]){
      const color=prop.color||(prop.kind==='container'?'red':prop.kind==='barrel'?'green':undefined);
      fitNative(prop,native[prop.kind],{seed:317,color,wear:.77,doors:0});
    } else {
      switch(prop.kind){
        case 'dome':dome(prop);break;
        case 'sedan':{
          const upper=prop.id==='mid-saloon';
          nightshiftSedan(draw,{...kit,carOlive:upper?kit.carBlue:kit.salvagePaint,
            windshield:upper?kit.windshield:kit.salvageGlass},prop);
          const [x,y,z]=prop.position,[w,h,d]=prop.size,sideways=w>d;
          const p=(l,v,s)=>sideways?[x+l*w,y+v*h,z+s*d]:[x+s*w,y+v*h,z+l*d];
          for(const s of [-1,1]){
            for(const u of [-.13,.09])beam(kit.metal,p(u,.58,s*.489),p(u+.095,.58,s*.489),.013);
            beam(kit.iron,p(-.10,.57,s*.489),p(-.03,.32,s*.488),.009);
            for(const a of [-.33,.33])beam(kit.iron,p(a-.073,.395,s*.476),p(a+.077,.40,s*.476),.024);
          }
          detail.coachwork(p,h);
          if(!upper)for(const s of [-1,1]){
            beam(kit.frame,p(-.23,.62,s*.476),p(-.17,.78,s*.43),.009);
            beam(kit.frame,p(-.17,.78,s*.43),p(-.10,.81,s*.423),.008);
          }
          break;
        }
        case 'truck':truck(prop);break;
        case 'canopy':canopy(prop);break;
        case 'tower':tower(prop);break;
        case 'post':cub(kit.wood,...prop.position,...prop.size);break;
        case 'sandbags':fitNative(prop,'sandbags',{seed:317});break;
        case 'stone-block':{
          // Broken shipping corners expose the pale inner stone. Keep the
          // chip shallow so the visible obstacle follows its solid hull.
          const [x,y,z]=prop.position,[w,h,d]=prop.size;
          const chip=Math.min(.095,h*.15),halfW=w/2,halfD=d/2;
          const outline=[[-halfW+chip,-halfD],[halfW-chip*.6,-halfD],[halfW,-halfD+chip*.6],
            [halfW,halfD-chip*1.4],[halfW-chip*1.4,halfD],[-halfW+chip*.8,halfD],
            [-halfW,halfD-chip*.8],[-halfW,-halfD+chip]];
          const bottom=outline.map(([u,v])=>[x+u,y,z+v]);
          const shoulder=outline.map(([u,v])=>[x+u,y+h-chip*.55,z+v]);
          const cap=outline.map(([u,v])=>[x+u*(1-chip/w),y+h,z+v*(1-chip/d)]);
          for(let i=0;i<8;i++){
            const j=(i+1)%8,dx=outline[j][0]-outline[i][0],dz=outline[j][1]-outline[i][1];
            const length=Math.hypot(dx,dz),normal=[dz/length,0,-dx/length];
            face(kit.quarry,[bottom[i],bottom[j],shoulder[j],shoulder[i]],normal,.89+.085*(i%2),
              [[0,0],[length,0],[length,h*1.72],[0,h*1.72]]);
            face(kit.paleStone,[shoulder[i],shoulder[j],cap[j],cap[i]],[normal[0]*.7,.7,normal[2]*.7],.86);
          }
          face(kit.quarry,cap,[0,1,0],.94);
          break;
        }
        default:throw Error('Unknown Sandstone landmark '+prop.kind);
      }
      note(prop.kind==='sedan'?'nightshift-sedan':prop.kind);
    }
  }

  for(const door of layout.doors){
    const [x0,y0,z0]=door.min,[x1,y1,z1]=door.max,zz=(z0+z1)/2,length=z1-z0,h=y1-y0;
    for(const side of [-1,1]){
      const f=facade('z',side<0?x0:x1,y0,zz,side);
      detail.door(f,length,h,door.id.endsWith('--1')?-1:1);
      note('door-face');
    }
  }

  // A small vertical panel parallel to an actual brush. Inset clipping keeps
  // lettering and blind arches on complete wall sections, clear of the gates.
  const markers=new Map();
  function letterMaterial(letter) {
    if(markers.has(letter))return markers.get(letter);
    const canvas=document.createElement('canvas');canvas.width=256;canvas.height=256;
    const c=canvas.getContext('2d');
    c.strokeStyle='#873c2c';c.lineWidth=22;c.lineJoin='bevel';c.lineCap='square';
    c.beginPath();
    if(letter==='A'){
      c.moveTo(50,215);c.lineTo(116,44);c.lineTo(133,41);c.lineTo(200,208);
      c.moveTo(82,151);c.lineTo(168,147);
    }else{
      c.moveTo(75,216);c.lineTo(77,40);c.lineTo(122,39);
      c.bezierCurveTo(194,35,202,110,124,120);
      c.bezierCurveTo(215,108,221,211,128,211);c.lineTo(78,211);
    }
    c.stroke();
    // Missing pigment follows the wall pores, with hairline worn scratches.
    let state=117*letter.charCodeAt(0);
    const random=()=>(state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296;
    c.globalCompositeOperation='destination-out';
    for(let i=0;i<2100;i++){
      c.fillStyle='rgba(0,0,0,'+(.16+.75*random())+')';
      const x=random()*256,z=random()*256;
      c.fillRect(x,z,random()*2.7+.3,random()*2.4+.22);
    }
    for(let j=0;j<7;j++)c.fillRect(48+random()*135,32+random()*190,2+random()*37,.6+random());
    const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
    const m=new T.MeshStandardMaterial({name:'Sandstone · site '+letter,map:tex,roughness:1,
      side:T.DoubleSide,alphaTest:.18,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});
    markers.set(letter,m);return m;
  }
  function siteLetter(letter,starts,target,width){
    let selected;
    for(const wall of layout.walls){
      if(!wall.id.startsWith(starts)||wall.height<2.3||wall.kind==='jamb')continue;
      const along=wall.axis==='x',length=along?wall.x1-wall.x0:wall.z1-wall.z0;
      if(length<width+1)continue;
      const a=along?wall.x0:wall.z0,b=along?wall.x1:wall.z1;
      const t=Math.max(a+.35+width/2,Math.min(b-.35-width/2,target[along?0:2]));
      const x=along?t:wall.x0,z=along?wall.z0:t;
      const dist=Math.hypot(x-target[0],z-target[2]);
      if(selected&&selected.dist<dist)continue;
      const sign=(along?target[2]-z:target[0]-x)<0?-1:1;
      const X=along?x:x+sign*wall.depth/2,Z=along?z+sign*wall.depth/2:z;
      selected={dist,sign,f:facade(wall.axis,X,wall.y0+.58,Z,sign),along};
    }
    if(selected){
      const {f,along,sign}=selected,right=along?sign:-sign;
      face(letterMaterial(letter),[f.p(-right*width/2,0,.006),f.p(right*width/2,0,.006),
        f.p(right*width/2,width,.006),f.p(-right*width/2,width,.006)],f.normal,1,[[0,0],[1,0],[1,1],[0,1]]);
    }
  }
  siteLetter('A','belvedere',[27,3.5,34.9],2.10);
  siteLetter('A','belvedere',[29,3.5,34.9],2.10);
  siteLetter('B','b-court',[76,0,28.8],2.15);
  siteLetter('B','b-court',[89.1,0,32.9],2.15);

  const owners=[...layout.floors].sort((a,b)=>b.id.length-a.id.length);
  const findOwner=w=>owners.find(f=>w.id.startsWith(f.id+'-'));
  const wallLength=w=>Math.hypot(w.x1-w.x0,w.z1-w.z0);
  // Hand-cut coping, short exposed stretches of brick, engaged piers and
  // arrow slits break the silhouette of the adobe enclosures. Broken top
  // courses concentrate around the belvedere and the old gate towers.
  for(const [wi,w] of layout.walls.entries()){
    const length=wallLength(w),along=w.axis==='x',floor=findOwner(w);
    if(w.scarp||w.kind==='jamb'||length<.7)continue;
    const dx=(w.x1-w.x0)/length,dz=(w.z1-w.z0)/length;
    const ground=t=>w.y0+(w.y1-w.y0)*t/length;
    const at=(t,v,s)=>[w.x0+dx*t+dz*s,ground(t)+v,w.z0+dz*t+dx*s];
    const frames=(sign,t,v)=>facade(w.axis,w.x0+dx*t+dz*sign*w.depth/2,ground(t)+v,w.z0+dz*t+dx*sign*w.depth/2,sign);
    if(w.curtain){
      // The scar, coping and tapered piers are already in the physical mesh.
      // Reused market bays sit in the sound end of a few stretches.
      const bays={'a-long-z-1-52':[4.6,2.05]};
      const bay=bays[w.id];
      if(bay){
        const [s,half]=bay,f=frames(w.curtain.inside,s,0);
        blindArch(f,.73,1.48,.51,.17,true);
        detail.tile(f,-half,half,2.29,.175,.036);
        detail.canopy(f,0,2.98,3.72,1.48,false);
      }
      continue;
    }
    const castle=floor&&['north-fort','supply-yard','south-alley','b-court','belvedere'].includes(floor.id);
    const hillside=w.kind==='vault';
    if(!hillside){
      const count=Math.max(1,Math.ceil(length/1.25));
      for(let i=0;i<count;i++){
        const start=length*i/count,end=length*(i+1)/count-.025;
        const slabHeight=.13+.035*Math.sin(wi+i*2.5),v=w.height-.04;
        const r=w.depth/2+(w.kind==='parapet'?.052:.075);
        const ring=[at(start,v,-r),at(end,v,-r),at(end,v,r),at(start,v,r)];
        const up=ring.map(([x,y,z])=>[x,y+slabHeight,z]);
        face(kit.ashlar,up,[0,1,0],.78+.14*(i%3)/2);
        for(let j=0;j<4;j++){
          const k=(j+1)%4,n=j%2===0?[dz*(j===0?-1:1),0,dx*(j===0?-1:1)]:[dx*(j===1?1:-1),0,dz*(j===1?1:-1)];
          face(kit.paleStone,[ring[j],ring[k],up[k],up[j]],n,.84);
        }
      }
    }
    if(!floor||hillside||w.kind==='parapet'||w.height<2.5||length<3.8)continue;
    const inside=along?Math.sign((floor.z0+floor.z1)/2-w.z0):Math.sign((floor.x0+floor.x1)/2-w.x0);
    for(const side of [-1,1]){
      const bays=Math.max(1,Math.floor(length/(castle?4.3:7.0)));
      for(let i=0;i<bays;i++){
        const u=length*(i+.5)/bays;
        const f=frames(side,u,0),salt=wi*71+i*13+(side+1)*5;
        const showArcade=side===inside&&floor.id==='b-court'&&(w.x0>94||w.z0<13);
        if(showArcade){
          const arc=frames(side,u,.50);
          const r=Math.min(1.20,length/bays*.29);
          blindArch(arc,r,1.19,.86,.205,i%3===1,i%3!==1);
          detail.tile(f,-1.68,1.68,3.05,.186,.026);
          if(i%2===0)detail.canopy(f,0,3.56,3.22,1.18,i===2);
          if(i%3!==1){
            for(const s of [-1,1])for(let j=0;j<8;j++)
              arc.block(kit.shutter,s*r*.47,.12+j*.127,.061,r*.89,.108,.057,.85+.13*(j%2));
            arc.block(kit.wood,0,.12,.088,.071,1.08,.088);
            arc.block(kit.wood,0,1.14,.096,r*2,.094,.135);
          }
        }else if(castle&&w.height>2.7&&salt%3!==0&&!(w.id==='belvedere-z-1-18'&&side===1)){
          const slit=frames(side,u,w.height-1.35);
          slit.block(kit.recess,0,0,.019,.18,.57,.032);
          slit.block(kit.ashlar,0,-.065,.039,.38,.075,.076);
          slit.block(kit.paleStone,0,.57,.047,.44,.10,.092);
        }
        if(castle&&length/bays>3.2&&floor.id!=='belvedere'){
          f.block(kit.ashlar,-length/bays*.44,.35,.049,.30,w.height-.37,.098,.87);
          f.block(kit.paleStone,-length/bays*.44,w.height-.32,.065,.44,.14,.13);
        }
      }
    }
    if(castle&&length>5&&w.y0===w.y1){
      if(floor.id==='b-court'){
        // Open iron rail around B above the heavy sandstone courtyard wall.
        const n=Math.ceil(length/2.0),y=w.height+.1;
        for(let i=0;i<=n;i++)beam(kit.iron,at(i*length/n,y,0),at(i*length/n,y+.87,0),.031);
        for(const v of [.35,.79])beam(kit.iron,at(0,y+v,0),at(length,y+v,0),.024);
      }else{
        const n=Math.floor(length/2.2);
        for(let i=0;i<n;i++){
          if((i+wi)%6===2)continue;
          const t=(i+.55)*length/n,v=.22+.26*(.5+.5*Math.sin(65.1*i+wi));
          const p=at(t,w.height+.065,0);
          cub(kit.stucco,...p,along?.75:w.depth*.84,v,along?w.depth*.84:.75,.91);
        }
      }
    }
  }

  // Amber work lamps mark the mouths and the interior way out of the vault.
  // Draw them as emissive geometry; the common desert lighting supplies the fill.
  function lamp(f,u,v){
    f.block(kit.iron,u,v,.102,.23,.35,.082);
    f.block(kit.ember,u,v+.065,.143,.16,.21,.077);
    f.block(kit.iron,u,v+.28,.14,.31,.08,.21);
    for(const offset of [-.065,0,.065])f.block(kit.iron,u+offset,v+.06,.192,.013,.224,.023);
  }
  for(const p of layout.portals){
    const f=facade(p.axis,p.x+(p.axis==='z'?p.depth/2:0),p.y,p.z+(p.axis==='x'?p.depth/2:0),1);
    detail.portal(p);
    note('portal');
    lamp(f,p.width/2+p.thickness/2,p.spring-.55);
  }
  if(layout.floors.length){
    detail.district(layout.floors);
    detail.streets(layout);
  }
  // Near-fort bedrock steps down from exposed edges. Skip the underpass and
  // every occupied floor footprint, including a passage below an upper deck.
  function occupied(x,z) {
    // The connecting saddle and eastern shoulder share the new cliff skin.
    // End nearby building skirts as soon as their outward toe reaches it.
    if((x>35.9&&x<40.1&&z>90.92)||(x>65.95&&x<71.35&&z>94.42))return true;
    return owners.some(f=>x>f.x0-.07&&x<f.x1+.07&&z>f.z0-.07&&z<f.z1+.07);
  }
  for(const [k,w] of layout.walls.entries()){
    const f=findOwner(w),length=wallLength(w),along=w.axis==='x';
    if(w.scarp||!f||f.underside!=null||w.kind==='jamb'||w.kind==='vault'||length<1.4)continue;
    const ext=along?Math.sign(w.z0-(f.z0+f.z1)/2):Math.sign(w.x0-(f.x0+f.x1)/2);
    const pt=(s,offset,h)=>[w.x0+(along?s:ext*offset),h,w.z0+(along?ext*offset:s)];
    const steps=Math.ceil(length/1.9),rows=[];
    for(let i=0;i<=steps;i++){
      const t=i/steps,s=t*length,y=w.y0+(w.y1-w.y0)*t;
      const noise=.5+.5*Math.sin(s*1.94+k*7.2),edge=w.depth/2+.025;
      let span=4.1+noise*2.9;
      for(let d=.3;d<=span;d+=.26){
        const v=pt(s,edge+d,0);if(occupied(v[0],v[2])){span=Math.max(0,d-.44);break;}
      }
      rows.push({span,ring:[[0,y-.10],[.17,y-.25-noise*.27],[.31,y-.45-noise*.37],
        [.38,y-1.13-noise*.67],[.52,y-1.33-noise*.76],[.55,y-1.83-noise*.88],[1,-5.61]]
        .map(([d,h])=>pt(s,edge+d*span,Math.max(-5.61,h)))});
    }
    for(let i=1;i<rows.length;i++){
      if(rows[i].span<.22||rows[i-1].span<.22)continue;
      const a=rows[i-1].ring,b=rows[i].ring;
      for(let j=1;j<a.length;j++){
        const quad=[a[j-1],b[j-1],b[j],a[j]],m=j===1||j===2||j===6?kit.sand:kit.cliff;
        const outward=along?[0,.8,ext]:[ext,.8,0];
        face(m,[quad[0],quad[1],quad[2]],outward,.84+.09*(j%3)*.5);
        face(m,[quad[0],quad[2],quad[3]],outward,.82+.08*((i+j)%3)*.5);
      }
    }
  }
  // The eastern vault is buried under an uneven sandstone embankment, as
  // seen in the cutaway. Both mouths and the lower cross retain open space.
  const cap=[],vaults=layout.floors.filter(f=>f.vault);
  const near=Math.min(...vaults.map(f=>f.z0))+2,far=Math.max(...vaults.map(f=>f.z1))-2;
  for(let z=near;z<=far;z++){
    const floor=vaults.find(f=>f.z0<=z&&f.z1>=z);
    const h=floor.ya+(floor.yb-floor.ya)*(z-floor.z0)/(floor.z1-floor.z0);
    const taper=Math.min(1,(z-near)/6,(far-z)/6);
    const wave=Math.sin(z*.62)*.23+Math.cos(z*1.14)*.10;
    const row=[[-3.0,2.5+1.93*Math.sqrt(1-(3/4.4)**2)],[0,4.46],[2.7,4.17],[4.31,2.86],[5.5,1.52],[7.2,-.45],[9.0,-4.0]];
    cap.push(row.map(([dx,dy],j)=>[82+dx+(j>3?wave*1.2:0),h+dy+((j>1&&j<5?.67:.2)+wave)*taper-.12*(1-taper),z]));
  }
  for(let i=1;i<cap.length;i++)for(let j=1;j<cap[i].length;j++){
    const a=cap[i-1],b=cap[i],q=[a[j-1],a[j],b[j],b[j-1]],m=j<=3||j===6?kit.sand:kit.cliff;
    face(m,[q[0],q[1],q[2]],[.2,1,0],.90+.047*Math.sin(i*.72+j*.39));
    face(m,[q[0],q[2],q[3]],[.2,1,0],.89+.05*Math.sin(i*.72+j*.39));
  }
  return {catalog,markers:new Set(markers.values())};
}

export { buildSandstoneArt };
