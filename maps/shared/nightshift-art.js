import { createChasmMesher } from './chasm-art.js';
import { nightshiftAtrium } from '../official/nightshift/nightshift-atrium.js';
import { nightshiftOffices } from '../official/nightshift/nightshift-offices.js';
import { nightshiftOperations } from '../official/nightshift/nightshift-operations.js';

// Atlas the shared office catalogue once. Repeated furniture retains its authored
// geometry, desktop graphics and UVs. Split dense models by wing so the west
// corridor doesn't pull in every workstation with one visible copy-room desk.
function nightshiftOfficeFurniture(G,root,placements) {
  const T=G.THREE, groups=new Map(),models=new Map(), surfaces=new Map();
  for(const p of placements){
    if(!groups.has(p.model)) groups.set(p.model,[]);
    groups.get(p.model).push(p);
  }
  for(const id of groups.keys()){
    const model=window.buildInteriorProp(G,{id});
    models.set(id,model);
    for(const mesh of model.children) if(!surfaces.has(mesh.material))surfaces.set(mesh.material,surfaces.size);
  }
  const tile=192,pad=2,cols=8,rows=Math.ceil(surfaces.size/cols);
  const sheet=document.createElement('canvas');sheet.width=cols*tile;sheet.height=rows*tile;
  const ctx=sheet.getContext('2d');
  for(const [mat,n] of surfaces){
    const x=n%cols*tile,y=Math.floor(n/cols)*tile,img=mat.map?.image;
    ctx.fillStyle='#'+mat.color.getHexString();ctx.fillRect(x,y,tile,tile);
    if(img){
      ctx.globalCompositeOperation='multiply';ctx.drawImage(img,x+pad,y+pad,tile-2*pad,tile-2*pad);
      ctx.globalCompositeOperation='source-over';
    }
  }
  const atlas=new T.CanvasTexture(sheet);atlas.colorSpace=T.SRGBColorSpace;atlas.anisotropy=4;
  const mat=new T.MeshStandardMaterial({name:'nightshift-office-catalogue',map:atlas,roughness:.73,metalness:.08});
  let tris=0,draws=0;
  const catalog={};
  for(const [id,list] of groups){
    const original=models.get(id),bounds=new T.Box3().setFromObject(original),dim=bounds.getSize(new T.Vector3());
    const center=bounds.getCenter(new T.Vector3()),p=[],uv=[],normal=[],index=[];
    for(const mesh of original.children){
      const n=surfaces.get(mesh.material),column=n%cols,row=Math.floor(n/cols);
      const geo=mesh.geometry,attr=geo.attributes, offset=p.length/3;
      for(let j=0;j<attr.position.count;j++){
        p.push(attr.position.getX(j)-center.x,attr.position.getY(j)-bounds.min.y,attr.position.getZ(j)-center.z);
        normal.push(attr.normal.getX(j),attr.normal.getY(j),attr.normal.getZ(j));
        const u=Math.max(0,Math.min(1,attr.uv.getX(j))),v=Math.max(0,Math.min(1,attr.uv.getY(j)));
        uv.push((column*tile+pad+(tile-2*pad)*u)/sheet.width,1-(row*tile+pad+(tile-2*pad)*(1-v))/sheet.height);
      }
      for(let i=0;i<geo.index.count;i++)index.push(offset+geo.index.getX(i));
      geo.dispose();
    }
    const geometry=new T.BufferGeometry();
    for(const [name,data,width] of [['position',p,3],['normal',normal,3],['uv',uv,2]])
      geometry.setAttribute(name,new T.Float32BufferAttribute(data,width));
    geometry.setIndex(index);
    const parts=new Map(),obj=new T.Object3D();
    const triangles=index.length/3*list.length;
    for(const item of list){
      const [x,,z]=item.position;
      const section=triangles<15000?'all':x<66?'offices':z<57?'north':'south';
      if(!parts.has(section))parts.set(section,[]);
      parts.get(section).push(item);
    }
    for(const [section,items] of parts){
      const inst=new T.InstancedMesh(geometry,mat,items.length);
      for(const [j,item] of items.entries()){
        obj.position.fromArray(item.position);obj.rotation.y=item.yaw;
        obj.scale.set(...(item.size?item.size.map((n,k)=>n/dim.getComponent(k)):[1,1,1]));
        obj.updateMatrix();inst.setMatrixAt(j,obj.matrix);
      }
      inst.computeBoundingSphere();inst.castShadow=false;inst.receiveShadow=true;
      inst.name='nightshift-office-'+id+'-'+section;root.add(inst);draws++;
    }
    catalog[id]=list.length;tris+=triangles;
  }
  return {catalog,draws,tris};
}

// Small deciduous trees in the plaza planters retain their branches in winter.
function nightshiftPlanterTree(draw,kit,x,y,z,h,seed) {
  const at=(angle,radius,height)=>[x+Math.cos(angle)*radius,y+height,z+Math.sin(angle)*radius];
  const limb=(a,b,width)=>draw.beam(kit.bark,a,b,width,width,6);
  const crotch=at(seed,.055,h*.36);
  limb([x,y,z],crotch,.063);
  for(let i=0;i<5;i++){
    const a=seed+i*2.40,top=h*(.77+.21*Math.sin(i+seed)**2);
    const fork=at(a,h*(.13+.022*(i%2)),h*(.54+.025*i));
    const upper=at(a+.15,h*.21,top);
    limb(crotch,fork,.034);limb(fork,upper,.021);
    limb(upper,at(a+.33,h*.25,top+.22),.009);
    const twig=at(a-.65,h*.18,top-.17);
    limb(fork,twig,.018);limb(twig,at(a-.84,h*.24,top+.06),.008);
    for(let j=0;j<4;j++){
      const origin=j%2?twig:upper;
      const end=at(a-.92+j*.48,h*(.19+.037*Math.cos(i*7+j*4)),top+.12+.17*Math.sin(j*5+seed+i));
      const tip=at(a-.75+j*.48,h*.26,end[1]-y+.15);
      limb(origin,end,.009);limb(end,tip,.005);
      if(j%2)draw.beam(kit.glacier,[origin[0],origin[1]+.014,origin[2]],[end[0],end[1]+.008,end[2]],.011,.007);
      if(j===1||j===2)draw.lathe(kit.amber,end[0],end[1]-.025,end[2],[[0,.023],[.05,.023]],6);
    }
  }
}
function nightshiftSedan(draw,kit,prop) {
  const {position:[cx,cy,cz],size:[w,h,d],id}=prop;
  const sideways=w>d,L=Math.max(w,d),W=Math.min(w,d);
  const body=id.charCodeAt(id.length-1)%2?kit.carBlue:kit.carOlive;
  function point(u,v,s){return sideways?[cx+s*L,cy+v*h,cz+u*W]:[cx+u*W,cy+v*h,cz+s*L];}
  function cub(mat,u0,v0,s0,u1,v1,s1){
    const a=point(u0,v0,s0),b=point(u1,v1,s1);
    draw.box(mat,...a,...b);
  }
  // Each cross-section of the saloon changes height and width at the bonnet, glazing and trunk.
  const cross=[[-.49,.45,.47],[-.44,.56,.49],[-.24,.59,.49],[-.11,.93,.39],[.155,.96,.38],[.30,.58,.49],[.46,.54,.47],[.49,.43,.46]];
  for(let i=1;i<cross.length;i++){
    const [s0,y0,w0]=cross[i-1],[s1,y1,w1]=cross[i];
    const glazing=i===3||i===5;
    draw.face(glazing?kit.windshield:body,[point(-w0,y0,s0),point(w0,y0,s0),point(w1,y1,s1),point(-w1,y1,s1)],[0,1,0]);
    for(const side of [-1,1]){
      const n=sideways?[0,0,side]:[side,0,0];
      draw.face(body,[point(side*.48,.24,s0),point(side*.48,.24,s1),point(side*w1,Math.min(.58,y1),s1),point(side*w0,Math.min(.58,y0),s0)],n);
      if(i>=3&&i<=5) draw.face(kit.windshield,[point(side*.487,.58,s0),point(side*.487,.58,s1),point(side*w1,y1,s1),point(side*w0,y0,s0)],n);
    }
  }
  cub(body,-.46,.23,-.48,.46,.46,.48);
  for(const side of [-1,1]){
    for(const s of [-.32,.32]){
      draw.beam(kit.rubber,point(side*.416,.24,s),point(side*.49,.24,s),h*.23,h*.23,12);
      draw.beam(kit.metal,point(side*.49,.24,s),point(side*.493,.24,s),h*.115,h*.115,10);
    }
    cub(kit.chalk,side<0?-.43:.25,.37,.481,side<0?-.25:.43,.48,.49);
    cub(kit.red,side<0?-.43:.25,.37,-.49,side<0?-.25:.43,.48,-.481);
    draw.beam(kit.frame,point(side*.481,.59,.04),point(side*.39,.93,.015),.018,.028);
  }
  cub(kit.rubber,-.4,.22,.48,.4,.28,.499);
}

function buildNightshiftArt(G,layout,root,kit) {
  const T=G.THREE,body=createChasmMesher(T,kit),roof=createChasmMesher(T,kit);
  const roofRoot=new T.Group();roofRoot.name='nightshift-cutaway-ceilings';root.add(roofRoot);
  const furniture=[],fixtures=[];
  const centerBox=(draw,m,x,y,z,w,h,d)=>draw.box(m,x-w/2,y,z-d/2,x+w/2,y+h,z+d/2);
  function add(model,x,y,z,yaw=0,size=null){furniture.push({model,position:[x,y,z],size,yaw});}
  for(const b of layout.boxes) {
    if(!b.render || b.max[1]-b.min[1]<.001)continue;
    const [x,y,z]=b.min,[X,Y,Z]=b.max;
    if(b.kind==='roof'){
      if(b.id==='garage-roof')continue;
      function roofBay(a,b,A,B){
        roof.box(kit.roof,a,y,b,A,Y,B);
        roof.face(kit.ceiling,[[a,y-.015,b],[A,y-.015,b],[A,y-.015,B],[a,y-.015,B]],[0,-1,0]);
      }
      if(b.id==='atrium-roof'){
        roofBay(x,z,45,Z);roofBay(54,z,X,Z);roofBay(45,z,54,33);roofBay(45,67,54,Z);
        roof.box(kit.glass,45,y+.04,33,54,y+.11,67);
        for(const xx of [45,48,51,54])roof.box(kit.frame,xx-.064,y-.14,33,xx+.064,y+.16,67);
        for(let zz=33;zz<=67;zz+=3.4)roof.box(kit.frame,45,y-.17,zz-.062,54,y+.14,zz+.062);
      } else roofBay(x,z,X,Z);
      continue;
    }
    if(b.kind==='window') {
      // Thin glass reads as a single pane regardless of the physical wall thickness.
      const along=X-x>Z-z, span=along?X-x:Z-z, cross=along?(z+Z)*.5:(x+X)*.5;
      const start=along?x:z,end=along?X:Z;
      const strip=(m,left,bottom,right,top,dep)=>{
        if(along)body.box(m,left,bottom,cross-dep,right,top,cross+dep);
        else body.box(m,cross-dep,bottom,left,cross+dep,top,right);
      };
      strip(kit.glass,start,y,end,Y,.018);
      for(const yy of [y,Y-.075,...(Y-y>4?[3.76]:[])])strip(kit.frame,start,yy,end,yy+.075,.093);
      const count=Math.max(1,Math.ceil(span/(Y-y>4?3.15:2.3)));
      for(let j=0;j<=count;j++){
        const q=start+(end-start)*j/count;
        strip(kit.frame,Math.max(start,q-.04),y,Math.min(end,q+.04),Y,.085);
      }
      continue;
    }
    if(b.id.startsWith('lobby-north-')&&b.kind!=='kickplate'&&Y>3.0) {
      if(y<3.0)body.box(kit[b.material],x,y,z,X,3.0,Z);
      roof.box(kit[b.material],x,Math.max(y,3.0),z,X,Y,Z);
    } else {
      const deck=b.kind==='platform'||(b.kind==='floor'&&b.material==='metal');
      body.box(deck?kit.deck:kit[b.material],x,y,z,X,Y,Z);
    }
    if(b.kind==='floor'&&b.material!=='snow'){
      // Only the exposed edges of each floor appear past the plinth below the level.
      body.box(kit.concrete,x,-1.33,z,X,-1.005,Z);
    }
  }
  for(const f of layout.trimFaces)body.face(kit.kickplate,f.points,f.normal);
  for(const a of layout.ramps){
    for(const f of a.polys)body.face(kit[a.material],f.points,f.normal);
    const [x,,z]=a.min,[X,,Z]=a.max,count=Math.ceil(Math.abs(a.yb-a.ya)/.16);
    for(let j=0;j<count;j++){
      const z0=z+(Z-z)*j/count,z1=z+(Z-z)*(j+1)/count;
      const y0=a.ya+(a.yb-a.ya)*j/count,y1=a.ya+(a.yb-a.ya)*(j+1)/count;
      const h=Math.max(y0,y1), lip=a.yb>a.ya?z0:z1-.037;
      body.box(kit.deck,x+.012,Math.min(y0,y1)-.015,z0,X-.012,h,z1);
      body.box(kit.brass,x+.06,h+.001,lip,X-.06,h+.005,lip+.036);
    }
    for(const xRail of [x+.1,X-.1]){
      body.beam(kit.brass,[xRail,a.ya+.92,z+.015],[xRail,a.yb+.92,Z-.015],.035,.035,8);
      for(let j=0;j<=6;j++){
        const t=j/6,zz=z+(Z-z)*t,yy=a.ya+(a.yb-a.ya)*t;
        body.beam(kit.frame,[xRail,yy,zz],[xRail,yy+.94,zz],.031,.031);
      }
    }
  }
  for(const {axis,plane,start,end,height,style} of layout.portals){
    if(style==='open')continue;
    function line(mat,a,b,y,Y,depth){
      if(axis==='x')body.box(mat,a,y,plane-depth,b,Y,plane+depth);
      else body.box(mat,plane-depth,y,a,plane+depth,Y,b);
    }
    const frame=style==='double'?kit.brass:kit.frame;
    line(frame,start-.065,start+.002,.002,height,.153);
    line(frame,end-.002,end+.065,.002,height,.153);
    line(frame,start-.065,end+.065,height-.005,height+.08,.157);
    if(style==='shutter')for(let h=height+.10;h<3.94;h+=.16)
      line(kit.frame,start,end,h,h+.02,.164);
  }

  function luminaire(x,h,z,w,d,draw=roof) {
    centerBox(draw,kit.frame,x,h-.078,z,w+.11,.08,d+.12);
    centerBox(draw,kit.lamp,x,h-.084,z,w,.021,d);
    if(d>.35)centerBox(draw,kit.metal,x,h-.087,z,w,.024,.024);
    fixtures.push({x,y:h-.23,z,gain:h>6?1.14:.95,radius:h>6?6.9:5.4});
  }
  for(const b of layout.boxes.filter(b=>b.kind==='roof')){
    const [x,y,z]=b.min,[X,,Z]=b.max;
    const nx=Math.max(1,Math.round((X-x)/7.4)),nz=Math.max(1,Math.round((Z-z)/7.35));
    for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
      const cx=x+(X-x)*(i+.5)/nx,cz=z+(Z-z)*(j+.5)/nz;
      if(b.id==='atrium-roof'&&cx>45&&cx<54&&cz>33&&cz<67)continue;
      luminaire(cx,y,cz,b.id==='atrium-roof'?2.8:1.48,.56);
    }
  }
  // Suspended task lights distinguish the shared plotting and sorting islands
  // from the individual pods. Build the housing and its bounce source together.
  for(const id of ['plot-room-terminal','records-sorter']){
    const island=layout.props.find(p=>p.id===id);
    const [x,,z]=island.position;
    for(const u of [-.81,.81])roof.beam(kit.frame,[x+u,3.48,z],[x+u,4,z],.021,.021);
    luminaire(x,3.5,z,2.22,.54);
    Object.assign(fixtures[fixtures.length-1],{radius:7.5,gain:1.75});
  }
  // Frosted-glass entrance canopy. In the overview it stays on, like the garage below the office wing.
  body.box(kit.glass,43.57,3.31,81.27,53.94,3.39,87.43);
  for(const x of [44,53.5])for(const z of [81.7,87]) {
    body.lathe(kit.frame,x,0,z,[[0,.13],[.2,.14],[.23,.095],[3.35,.095]],10);
    body.lathe(kit.brass,x,1.48,z,[[0,.101],[.075,.101]],10);
  }
  for(const x of [43.58,45.64,47.7,49.76,51.82,53.92])body.box(kit.frame,x,3.3,81.27,x+.075,3.42,87.46);
  for(const z of [81.27,83.3,85.34,87.38])body.box(kit.frame,43.57,3.28,z,54.0,3.41,z+.08);
  const garage=layout.boxes.find(b=>b.id==='garage-roof');
  body.box(kit.roof,...garage.min,...garage.max,{top:kit.snow});
  for(const x of [69,77.5,84.9])for(const z of [82.8,88.35])
    body.box(kit.chalk,x,.006,z,x+.075,.01,Math.min(z+3.2,94));
  // Walking strip and snow margins split the exterior snow into packed and fresh surfaces.
  body.box(kit.concrete,46.0,-.02,78.17,51.5,.013,86.3);

  for(const x of [44.9,52.7])for(const z of [79.6,89.1]) {
    body.lathe(kit.frame,x,.006,z,[[0,.14],[.07,.155],[.13,.108],[.76,.105]],10);
    body.lathe(kit.lamp,x,.76,z,[[0,.091],[.14,.091]],10);
    body.lathe(kit.frame,x,.89,z,[[0,.117],[.055,.114],[.073,.085]],10);
    fixtures.push({x,y:.93,z,radius:3.8,gain:.7});
  }
  const graphics=nightshiftPortGraphics(T,body),directoryChart=nightshiftDirectoryCharts(T,body);
  const racks=layout.props.filter(p=>p.kind==='rack');
  let station=0;
  for(const p of layout.props){
    const [x,y,z]=p.position,[w,h,d]=p.size;
    switch(p.kind){
      case 'reception':{
        add('reception-counter',x,y,z,0,[w,h,d]);
        // The catalogue counter's highest point is the bell, not the
        // two shelves. Apply the same vertical scale as the instanced model.
        const top=t=>y+h*t/1.1855,work=top(.763),ledge=top(1.138);
        add('crt-monitor',x+.42,work,z-.247,Math.PI,[.76,.61,.52]);
        add('keyboard',x+.42,work,z-.73,Math.PI,[.58,.046,.21]);
        add('wired-mouse',x+.86,work,z-.72,Math.PI,[.103,.054,.174]);
        add('inbox-tray',x+1.09,ledge,z+.57,0);
        add('desk-phone',x-1.67,work,z-.34,Math.PI);
        centerBox(body,kit.enamel,x-.67,ledge,z+.52,.84,.012,.54);
        centerBox(body,kit.chalk,x-.83,ledge+.012,z+.52,.32,.023,.41);
        for(const xx of [x-w*.475,x+w*.475])
          centerBox(body,kit.brass,xx,y+.11,z+.95,.085,1.04,.05);
        break;
      }
      case 'sofa':add('visitor-sofa',x,y,z,p.yaw,p.size);break;
      case 'copier':add('floor-copier',x,y,z,p.yaw,p.size);break;
      case 'cubicle': {
        const along=w>d;
        // Upholstered panels share the full-size catalogue's aluminum feet and cap.
        const count=Math.max(1,Math.round(Math.max(w,d)/1.55));
        const dye=Math.round(x*10+z*7)%5;
        const wool=dye===0?kit.fabricTeal:dye===1?kit.fabricBlue:kit.fabric;
        for(let i=0;i<count;i++){
          const offset=((i+.5)/count-.5)*Math.max(w,d);
          const px=x+(along?offset:0),pz=z+(along?0:offset),length=Math.max(w,d)/count;
          add('cubicle-partition',px,y,pz,along?0:Math.PI/2,[length,h,Math.min(w,d)]);
          // The donor's stabilising feet are wider than its pinboard. Clad the full
          // collision thickness in fabric, retaining the aluminium head rail and feet.
          const width=along?length-.036:w,depth=along?d:length-.036;
          centerBox(body,wool,px,y+.16,pz,width,h-.21,depth);
          centerBox(body,kit.frame,px,y+h-.053,pz,width,.041,depth);
          const notice=Math.abs(Math.round(x*7+z*11)+i*7)%9;
          if(notice<4){
            const norm=along?1:0,angle=along?0:Math.PI/2,L=notice===0?.37:.21,H=notice===0?.29:.23;
            const shift=(notice-1.5)*.16,side=notice%2?1:-1;
            graphics(notice===0?13:4+notice,px+norm*shift+(1-norm)*side*(width*.5+.004),y+h*(.69+.045*notice),
              pz+(1-norm)*shift+norm*side*(depth*.5+.004),L,H,angle+(side<0?Math.PI:0));
          }
        }
        break;
      }
      case 'desk':
        nightshiftWorkstation(p,station++,add,graphics);
        break;
      case 'manifest':
      case 'chartCabinet':{
        const sections=Math.max(1,Math.round(w/1.25));
        for(let i=0;i<sections;i++){
          const xx=x+w*((i+.5)/sections-.5);
          if(p.kind==='manifest'){
            // These floor-standing sorters serve two queues. Each worker can
            // collect their berth's paperwork without circling the island.
            for(const side of [-1,1])
              add('manifest-pigeonholes',xx,y,z+side*d*.25,side>0?0:Math.PI,[w/sections,h,d*.5]);
          } else add('plan-chest',xx,y,z,p.yaw,[w/sections,h,d]);
        }
        if(p.kind==='chartCabinet')nightshiftCabinetBack(p,body,kit,graphics);
        break;
      }
      case 'dispatch':
        add('dispatch-console',x,y,z,p.yaw,p.size);
        nightshiftCabinetBack(p,body,kit,graphics);
        break;
      case 'directory':
        nightshiftTransitDirectory(p,kit,body,directoryChart);
        break;
      case 'conferenceTable':{
        add('conference-table',x,y,z,p.yaw,p.size);
        const chairs=w>4?[-.35,-.12,.12,.35]:[-.30,.30];
        for(const frac of chairs)for(const side of [-1,1])
          add('conference-chair',x+frac*w,y,z+side*(d/2+.25),side>0?Math.PI:0,[.48,.87,.52]);
        if(w<4)add('drip-coffee-maker',x-1.08,y+h,z-.22,0);
        break;
      }
      case 'projector':
        centerBox(body,kit.frame,x,y,z,w,h*.19,d);
        centerBox(body,kit.chalk,x,y+h*.18,z,w*.96,h*.78,d*.96);
        body.beam(kit.rack,[x-.14,y+h*.6,z-d*.46],[x-.14,y+h*.6,z-d*.5],.083,.083,12);
        body.beam(kit.cyan,[x-.14,y+h*.6,z-d*.5],[x-.14,y+h*.6,z-d*.51],.052,.052,12);
        for(let i=0;i<9;i++)body.box(kit.rack,x+w*.03,y+h*.38,z+d*.482,x+w*.32,y+h*.39+i*.008,z+d*.485);
        break;
      case 'rack':nightshiftServerBank(p,racks.indexOf(p),body,kit,graphics);break;
      case 'car':nightshiftSedan(body,kit,p);break;
      case 'planter':{
        const outside=z>78||x<32&&z>54;
        if(outside){
          centerBox(body,kit.concrete,x,y,z,w,h,d);
          centerBox(body,kit.glacier,x,y+h,z,w-.1,.085,d-.1);
          nightshiftPlanterTree(body,kit,x,y+h+.08,z,1.8+x%1.05,x*.47);
          fixtures.push({x,y:y+h+.35,z,radius:3.05,gain:.89});
        } else {
          // The polished masonry tub occupies the complete surveyed cover hull.
          // The original office-planter foliage rises above it on individual crowns.
          centerBox(body,kit.marble,x,y,z,w,h-.08,d);
          centerBox(body,kit.brass,x,y+h-.08,z,w,.025,d);
          centerBox(body,kit.kickplate,x,y+h-.055,z,w,.055,d);
          centerBox(body,kit.rubber,x,y+h+.001,z,w-.12,.014,d-.12);
          const count=Math.max(1,Math.floor(w/1.12)),spacing=w/count,leafH=Math.min(1.52,d*1.15);
          for(let i=0;i<count;i++){
            G.visual?.foliage?.plant(root,'pot',[x+((i+.5)/count-.5)*w,y+h+.006,z],
              Math.min(spacing,d)*.83,leafH*.35,i*.71);
          }
          for(let i=0;i<count;i++)add('office-planter',x+((i+.5)/count-.5)*w,y+h-leafH*.39,z,i*.71,
            [Math.min(spacing*.87,1.28),leafH,Math.min(d*.85,1.18)]);
        }
        break;
      }
      default:throw Error('Missing Nightshift furniture: '+p.kind);
    }
  }
  nightshiftRackCabling(racks,layout,body,kit);
  add('harbor-chart',44.2,1.02,26.29,0,[3.25,1.95,.11]);
  add('shift-roster',60.0,1.1,26.29,0,[1.9,1.45,.08]);
  add('time-clock',20.25,1.33,36.82,Math.PI/2,[.34,.48,.17]);
  add('time-card-rack',20.22,1.03,37.30,Math.PI/2,[.35,.78,.11]);
  // The two rows of bronze welting frame a textile runner shared by the
  // directory, west waiting seats and the approach to the reception counter.
  body.box(kit.runner,38.55,.004,68.50,53.52,.019,77.3);
  for(const inset of [.12,.21]){
    const x=38.55+inset,z=68.50+inset,X=53.52-inset,Z=77.3-inset;
    for(const edge of [z,Z])body.box(kit.brass,x,.020,edge,X,.026,edge+.026);
    for(const edge of [x,X])body.box(kit.brass,edge,.020,z,edge+.026,.026,Z);
  }
  nightshiftExteriorGround(body,kit);
  nightshiftInteriorDetails(body,kit,fixtures);
  nightshiftAtrium(T,layout,body,roof,kit,fixtures);
  nightshiftOffices(T,layout,body,roof,kit,fixtures);
  nightshiftOperations(T,layout,body,roof,kit,fixtures);
  const signs=nightshiftWayfinding(T,body,kit);
  const world=body.build(root),overhead=roof.build(roofRoot),office=nightshiftOfficeFurniture(G,root,furniture);
  // Alpha glass should transmit moonlight. A continuous invisible shadow slab otherwise darkens the lobby.
  for(const part of [root,roofRoot])part.traverse(obj=>{
    if(!obj.isMesh)return;
    if(obj.material.transparent||obj.material===kit.lamp||obj.material===kit.cyan)obj.castShadow=false;
    if(obj.name.startsWith('chasm-'))obj.name='nightshift-'+obj.name.slice(6).replace(/^nightshift-/,'');
  });
  return {fixtures,catalog:office.catalog,cutaway:active=>{roofRoot.visible=!active;},
    stats:{triangles:world.triangles+overhead.triangles+office.tris,staticDraws:world.staticDraws+overhead.staticDraws+office.draws,
      workstations:station,rackBanks:racks.length,rackCabinets:racks.reduce((n,p)=>n+Math.round(p.size[0]/.84),0),
      kickplateDraws:root.children.filter(mesh=>mesh.material===kit.kickplate).length,kickplateHeightM:.35,kickplateSections:layout.boxes.filter(b=>b.kind==='kickplate').length+layout.trimFaces.length,signs}};
}

// Bilingual etched panels echo the building's bronze door surrounds. Labels share a single atlas.
function nightshiftWayfinding(T,draw,kit){
  const signs=[
    ['NIGHTSHIFT','ADMINISTRATION PORTUAIRE','PORT AUTHORITY',48.75,3.738,87.605,'S',6.14,.915],
    ['01','ATRIUM','RÉCEPTION  /  RECEPTION',43.6,1.78,77.81,'N',1.84,.55],
    ['02','SERVICES','COPIE  /  COPY ROOM',20.15,1.78,42.7,'E',1.48,.50],
    ['03','INFORMATIQUE','SALLE DES SERVEURS  /  SERVER ROOM',75.9,2.06,36.17,'S',2.40,.56],
    ['04','DIRECTION','BUREAUX  /  EXECUTIVE OFFICES',42.17,1.74,20.9,'E',2.00,.52],
    ['05','CONFÉRENCE','SALLE DU CONSEIL  /  BOARDROOM',33.9,1.91,26.16,'S',2.12,.56],
    ['P','GARAGE','STATIONNEMENT  /  PARKING',72.1,2.16,78.17,'S',2.3,.66],
    ['06','PASSERELLE','MEZZANINE  /  SKYBRIDGE',61.84,5.35,42.9,'W',2.1,.60],
    ['N','NIGHTSHIFT','BULLETIN DE DÉCEMBRE  /  DECEMBER BRIEFING',33.3,2.20,10.18,'S',4.3,2.12],
  ];
  const sheet=document.createElement('canvas');sheet.width=1536;sheet.height=1024;
  const c=sheet.getContext('2d'),sw=512,sh=256;
  for(const [i,[no,name,note]] of signs.entries()){
    c.save();c.translate((i%3)*sw,Math.floor(i/3)*sh);
    const wide=i===0,projector=i===signs.length-1;
    if(projector){
      c.fillStyle='#d5d3c3';c.fillRect(0,0,sw,sh);
      c.fillStyle='#516968';c.fillRect(0,0,sw,36);
      c.fillStyle='#c6d4bc';c.font='bold 17px monospace';c.fillText('CAPITAINERIE  /  PORT OPERATIONS',20,25);
      c.fillStyle='#3d5151';c.font='bold 36px Georgia, serif';c.fillText('Berth occupancy',25,90);
      c.fillStyle='#6b827c';c.font='15px sans-serif';c.fillText('Occupation des postes à quai',26,117);
      c.fillStyle='#4c7575';for(let k=0;k<7;k++)c.fillRect(247+k*32,198-[28,53,41,66,71,79,91][k],21,[28,53,41,66,71,79,91][k]);
      c.fillStyle='#75847a';c.fillRect(24,212,461,2);c.fillStyle='#53605c';c.font='12px monospace';c.fillText('NIGHTSHIFT  /  SERVICES ADMINISTRATIFS',24,238);
    } else {
      c.fillStyle=wide?'#243e47':'#2a454a';c.fillRect(0,0,sw,sh);
      c.strokeStyle='#af9972';c.lineWidth=5;c.strokeRect(8,10,sw-16,sh-20);
      if(wide){
        c.fillStyle='#cdb98d';
        for(let k=0;k<3;k++){
          const y=48+k*27;
          c.beginPath();c.moveTo(36,y+47);c.lineTo(65,y);c.lineTo(82,y);c.lineTo(53,y+47);c.fill();
        }
        c.fillStyle='#fff1c8';c.font='bold 92px Georgia, serif';c.fillText(no,93,147,391);
        c.fillStyle='#cdb98d';c.font='bold 32px sans-serif';c.fillText(name+'   /   '+note,98,204,382);
      } else {
        c.fillStyle='#c9b584';c.fillRect(18,20,88,216);
        c.fillStyle='#243e43';c.font='bold 51px sans-serif';c.textAlign='center';c.fillText(no,62,142,82);
        c.textAlign='left';c.fillStyle='#f7eed7';c.font='bold 43px sans-serif';c.fillText(name,124,113,368);
        c.fillStyle='#d3c8a7';c.font='bold 21px sans-serif';c.fillText(note,125,162,367);
        c.fillStyle='#a48c62';c.fillRect(124,184,340,2);
      }
    }
    c.restore();
  }
  const map=new T.CanvasTexture(sheet);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  const mat=new T.MeshStandardMaterial({name:'nightshift-etched-directory',map,roughness:.57,vertexColors:true,emissive:0x28251c,emissiveMap:map,emissiveIntensity:.4});
  const marquee=mat.clone();
  marquee.name='nightshift-marquee';marquee.emissive.setHex(0xffeac2);marquee.emissiveIntensity=1.38;
  for(const [i,[,,,x,y,z,side,w,h]] of signs.entries()){
    const n={N:[0,0,-1],S:[0,0,1],W:[-1,0,0],E:[1,0,0]}[side];
    const point=(u,v,depth)=>[x+n[2]*u+n[0]*depth,y+v,z-n[0]*u+n[2]*depth];
    const u0=((i%3)*sw+1)/sheet.width,u1=((i%3+1)*sw-1)/sheet.width;
    const v0=1-(Math.floor(i/3)*sh+1)/sheet.height,v1=1-((Math.floor(i/3)+1)*sh-1)/sheet.height;
    const p=[point(-w/2,-h/2,.04),point(w/2,-h/2,.04),point(w/2,h/2,.04),point(-w/2,h/2,.04)];
    draw.face(i===0?marquee:mat,p,n,1,[[u0,v1],[u1,v1],[u1,v0],[u0,v0]]);
    for(const sign of [-1,1])draw.beam(kit.brass,point(-w/2-.015,sign*h/2,.035),point(w/2+.015,sign*h/2,.035),.021,.016);
  }
  return signs.length;
}

function nightshiftExteriorGround(draw,kit){
  // A shoveled curb brings the campus pad down to the surrounding freight streets.
  const boundary=[[4,10],[8,-.7],[77,-.7],[87,3],[88,13],[95,16],[96,81],[95.5,93],[92,98],[16,98],[7,92],[4,79]];
  for(let i=0;i<boundary.length;i++){
    const [x,z]=boundary[i],[X,Z]=boundary[(i+1)%boundary.length];
    draw.face(kit.snow,[[50,-.065,49],[x,-.065,z],[X,-.065,Z]],[0,1,0]);
    draw.face(kit.concrete,[[x,-.18,z],[X,-.18,Z],[X,-.065,Z],[x,-.065,z]],[Z-z,0,x-X],.83);
  }
}
function nightshiftInteriorDetails(draw,kit,fixtures){
  // Thin wall-mounted pieces leave the surveyed routes unobstructed.
  for(const z of [29,35.8,44.7,51.3]){
    const x=20.18;
    draw.box(kit.brass,x,1.70,z-.24,x+.06,2.51,z+.24);
    draw.box(kit.lamp,x+.071,1.82,z-.16,x+.16,2.39,z+.16);
    draw.box(kit.frame,x+.06,1.78,z-.18,x+.166,1.83,z+.18);
    draw.box(kit.frame,x+.06,2.39,z-.18,x+.166,2.44,z+.18);
    fixtures.push({x:x+.8,y:2.1,z,gain:1.25,radius:3.8});
  }
  for(const z of [48,52,61,67,72])for(const x of [32.2,65.8]){
    const d=x<50?1:-1;
    draw.box(kit.brass,Math.min(x,x+.12*d),4.06,z-.52,Math.max(x,x+.12*d),4.4,z+.52);
    draw.box(kit.lamp,Math.min(x+.12*d,x+.16*d),4.16,z-.46,Math.max(x+.12*d,x+.16*d),4.36,z+.46);
    fixtures.push({x:x+1.1*d,y:4.3,z,gain:.67,radius:4.6});
  }
  // Fluted wood panels and bronze pilasters mark the executive end of the gallery.
  for(const [a,b] of [[32.3,35.6],[40.35,61.45]]){
    draw.box(kit.wood,a,.36,26.145,b,2.74,26.199);
    for(let x=a+.06;x<b;x+=1.52)draw.box(kit.brass,x,.36,26.20,x+.021,2.74,26.227);
    draw.box(kit.brass,a,2.70,26.197,b,2.74,26.234);
  }
}

// Port forms, monochrome terminal screens, rack faceplates and the tenant directory
// share two draws: emissive phosphor and printed ink. All are authored as small charts.
function nightshiftPortGraphics(T,draw){
  const size=1024,tile=256,canvas=document.createElement('canvas');
  canvas.width=canvas.height=size*2;
  const ctx=canvas.getContext('2d');ctx.scale(2,2);
  function text(s,x,y,font,color){
    ctx.fillStyle=color;ctx.font=font;ctx.fillText(s,x,y);
  }
  const desks=['QUAY ALLOCATION','VESSEL ARRIVALS','CUSTOMS INTAKE','CARGO DISPATCH'];
  for(let id=0;id<16;id++){
    ctx.save();ctx.translate(id%4*tile,Math.floor(id/4)*tile);
    if(id<4){
      const glow=['#a9d5b3','#9ac9c6','#dbbe8a','#9fc4bd'][id];
      const bg=ctx.createRadialGradient(125,118,18,128,122,193);
      bg.addColorStop(0,'#35524e');bg.addColorStop(1,'#172a2d');
      ctx.fillStyle=bg;ctx.fillRect(0,0,tile,tile);
      text('NIGHTSHIFT  /  TERMINAL 0'+(id+1),13,29,'bold 14px monospace',glow);
      ctx.fillStyle=glow;ctx.fillRect(13,39,229,2);
      text(desks[id],13,65,'bold 19px monospace',glow);
      text('BERTH   VESSEL      ETA',13,102,'14px monospace',glow);
      for(let i=0;i<5;i++)text('Q-'+(i+1)+'   '+['TEMPEST','SAGUENAY','CALYPSO','ALBATROS','ATLANTIC'][i].padEnd(11)+' '+(i+17)+':15',13,128+i*16,'14px monospace',glow);
      text('READY > _',13,233,'bold 15px monospace',glow);
      for(let y=0;y<tile;y+=4){ctx.fillStyle='rgba(10,18,20,.15)';ctx.fillRect(0,y,tile,1);}
    } else if(id<8){
      ctx.fillStyle=['#e7ddbd','#d7e0cb','#eadacb','#c2d8dc'][id-4];ctx.fillRect(0,0,tile,tile);
      text('ADMINISTRATION PORTUAIRE',13,27,'bold 14px monospace','#2a514f');
      ctx.fillStyle='#486560';ctx.fillRect(13,36,229,3);
      text(['BILL OF LADING','BERTH RECEIPT','CARGO RELEASE','SHIFT LOG'][id-4],13,61,'bold 21px Georgia','#394743');
      text('FORM '+(804+id)+' / DECEMBER',15,87,'12px monospace','#56625d');
      for(let i=0;i<7;i++){
        const y=103+i*16;ctx.fillStyle=i%2?'#b3b8a7':'#d4d0b9';ctx.fillRect(15,y,223,14);
        ctx.fillStyle='#788478';ctx.fillRect(21,y+5,34+i*7%44,2);ctx.fillRect(129,y+5,18+i*13%41,2);
      }
      ctx.strokeStyle='#7b6358';ctx.strokeRect(156,222,80,20);text('RECEIVED',161,236,'bold 13px monospace','#7b6358');
    } else if(id<12){
      const kind=id-8;
      ctx.fillStyle=['#48545c','#4c5153','#34454c','#6b7273'][kind];ctx.fillRect(0,0,tile,tile);
      ctx.strokeStyle='#212b30';ctx.lineWidth=6;ctx.strokeRect(2,2,252,252);
      text(['ARRAY / 08','PATCH / 16','HUB 10/100','UPS / 2K'][kind],13,69,'bold 25px monospace','#d1d4c2');
      ctx.fillStyle='#29363a';
      for(let row=0;row<3;row++)for(let i=0;i<(kind===3?14:8);i++)ctx.fillRect(14+i*(kind===3?10:19),96+row*31,kind===3?5:13,kind===3?15:21);
      for(let i=0;i<4;i++){
        ctx.fillStyle=i%3?'#8ebe9b':'#d7ad65';ctx.fillRect(190+i*11,183,5,8);
      }
      text('PORT NETWORK SERVICES',14,234,'15px monospace','#b1c1bd');
    } else if(id===12){
      ctx.fillStyle='#2a424a';ctx.fillRect(0,0,tile,tile);ctx.strokeStyle='#b39a69';ctx.lineWidth=4;ctx.strokeRect(5,5,246,246);
      text('PORT AUTHORITY',15,34,'bold 24px Georgia','#ede4c7');
      text('ADMINISTRATION PORTUAIRE',15,51,'bold 13px sans-serif','#c0ad89');
      ctx.fillStyle='#b39a69';ctx.fillRect(15,65,226,2);
      for(const [i,label] of ['01   RÉCEPTION','02   EXPÉDITION','03   INFORMATIQUE','04   DIRECTION'].entries()){
        text(label,15,97+i*38,'bold 17px monospace','#e4ddc8');
        ctx.fillStyle='#627268';ctx.fillRect(15,109+i*38,226,1);
      }
    } else if(id===13){
      ctx.fillStyle='#e2d9b8';ctx.fillRect(0,0,tile,tile);
      text('TERMINAL NO. 2',12,29,'bold 22px monospace','#3f5d5a');
      ctx.fillStyle='#aec7c4';ctx.fillRect(14,43,228,191);
      ctx.fillStyle='#d8cfb3';ctx.beginPath();ctx.moveTo(14,43);ctx.lineTo(187,43);ctx.lineTo(153,105);ctx.lineTo(87,139);ctx.lineTo(61,234);ctx.lineTo(14,234);ctx.fill();
      ctx.strokeStyle='#687c72';ctx.lineWidth=5;
      for(let i=0;i<5;i++){ctx.beginPath();ctx.moveTo(63+i*18,179-i*21);ctx.lineTo(103+i*18,187-i*21);ctx.stroke();}
      for(let i=0;i<8;i++){ctx.fillStyle='rgba(59,98,91,.29)';ctx.fillRect(17+i*30,43,1,191);ctx.fillRect(13,45+i*26,228,1);}
    } else {
      // Two legible keyboard layouts at gameplay scale, including distinct key wells and numpad.
      ctx.fillStyle='#b1ac94';ctx.fillRect(0,0,tile,tile);
      const cols=id===14?15:4;
      for(let row=0;row<6;row++)for(let col=0;col<cols;col++){
        const x=4+col*(248/cols),y=9+row*40,w=248/cols-2;
        if(id===14&&row===5&&col>=4&&col<=9)continue;
        const keyW=id===14&&row===5&&col===3?w*7+10:w;
        ctx.fillStyle='#706f65';ctx.fillRect(x,y,keyW,35);
        ctx.fillStyle='#e0dbc4';ctx.fillRect(x+1,y+1,keyW-2,28);
        text('0123456789QWERTYUIOPASDFGHJKLZXCVBNM'[(row*cols+col)%36],x+2,y+13,'9px monospace','#616254');
      }
    }
    ctx.restore();
  }
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  const ink=new T.MeshStandardMaterial({name:'nightshift-port-graphics',map,roughness:.79});
  const phosphor=new T.MeshStandardMaterial({name:'nightshift-port-terminals',map,emissive:0xffffff,emissiveMap:map,emissiveIntensity:.85,roughness:.31});
  function decal(id,x,y,z,width,height,yaw,flat=false){
    const sx=Math.sin(yaw),cz=Math.cos(yaw);
    const corners=[[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]].map(([u,v])=>{
      const dx=u*width,dy=v*height;
      return flat?[x+cz*dx-sx*dy,y,z-sx*dx-cz*dy]:[x+cz*dx,y+dy,z-sx*dx];
    });
    const col=id%4,row=Math.floor(id/4);
    const a=(col*tile+2)/size,b=((col+1)*tile-2)/size,c=1-((row+1)*tile-2)/size,d=1-(row*tile+2)/size;
    draw.face(id<4?phosphor:ink,corners,flat?[0,1,0]:[sx,0,cz],1,[[a,c],[b,c],[b,d],[a,d]]);
  }
  return decal;
}

function nightshiftWorkstation(p,index,add,chart){
  const [x,y,z]=p.position,[w,h,d]=p.size,{yaw}=p,s=Math.sin(yaw),c=Math.cos(yaw);
  function local(u,v){return [x+c*u+s*v,z-s*u+c*v];}
  function desktop(id,u,v,turn=0,size=null){
    const [X,Z]=local(u,v);
    add(id,X,y+h,Z,yaw+turn,size);
  }
  function print(id,u,v,dy,width,height,flat=true,turn=0){
    const [X,Z]=local(u,v);
    chart(id,X,y+h+dy,Z,width,height,yaw+turn,flat);
  }
  add('pedestal-desk',x,y,z,yaw,p.size);
  const [chairX,chairZ]=local(0,d/2+.33);
  add('swivel-chair',chairX,y,chairZ,yaw+Math.PI-.13,[.60,.93,.56]);
  const u=-.16, v=-.17*d;
  desktop('crt-monitor',u,v,0,[.59,.49,.43]);
  print(index%4,u,v+.219,.295,.43,.257,false);
  desktop('wired-mouse',.27,.25*d);
  desktop('inbox-tray',-w*.36,-.12*d,.02,[.27,.092,.32]);
  // Every pair belongs to a different port desk. The top left device marks its job.
  const device=['desk-phone','radio-base','label-printer','handheld-scanner'][index%4];
  desktop(device,w*.34,-d*.16,index%2?.07:-.07);
  print(4+index%4,-w*.32,.26*d,.011,.263,.292,true,.10);
  print(index%3===0?13:4+(index+1)%4,w*.32,.23*d,.010,.238,.27,true,-.09);
  print(14,-.18,.26*d,.012,.365,.162);
  print(15,.056,.26*d,.012,.091,.162);
  if(index%2===0)desktop('pc-tower',w*.10,-.31*d,0,[.16,.34,.28]);
}

function nightshiftTransitDirectory(p,kit,draw,chart){
  const [x,y,z]=p.position,[w,h,d]=p.size,along=w>=d,span=Math.max(w,d),thick=Math.min(w,d);
  const cut=(m,u0,v0,s0,u1,v1,s1)=>{
    if(along)draw.box(m,x+u0,y+v0,z+s0,x+u1,y+v1,z+s1);
    else draw.box(m,x+s0,y+v0,z+u0,x+s1,y+v1,z+u1);
  };
  cut(kit.kickplate,-span/2,0,-thick/2,span/2,.18,thick/2);
  cut(kit.frame,-span*.47,.18,-thick*.43,span*.47,h*.98,thick*.43);
  cut(kit.brass,-span*.5,h*.96,-thick*.5,span*.5,h,thick*.5);
  for(const side of [-1,1]){
    const pos=thick*.445*side, heading=along?(side>0?0:Math.PI):(side>0?Math.PI/2:-Math.PI/2);
    chart(side<0,x+(along?0:pos),y+h*.58,z+(along?pos:0),span*.86,h*.68,heading);
  }
}
function nightshiftServerBank(p,number,draw,k,graphic){
  const [x,y,z]=p.position,[w,h,d]=p.size;
  const cols=Math.max(1,Math.round(w/.84)),colW=w/cols;
  function part(m,cx,base,cz,sx,sy,sz){
    draw.box(m,cx-sx/2,base,cz-sz/2,cx+sx/2,base+sy,cz+sz/2);
  }
  part(k.rubber,x,y,z,w,.105,d);
  part(k.rack,x,y+.11,z,w-.034,h-.22,d-.14);
  part(k.chassis,x,y+h-.105,z,w,.10,d);
  for(let col=0;col<cols;col++){
    const mid=x-w*.5+colW*(col+.5),left=mid-colW*.5,right=mid+colW*.5;
    for(const sign of [-1,1]){
      const front=z+sign*(d/2-.04),yaw=sign>0?0:Math.PI;
      part(k.frame,left+.03,y+.11,front,.045,h-.22,.064);
      part(k.frame,right-.03,y+.11,front,.045,h-.22,.064);
      for(let r=0;r<7;r++){
        const yy=y+.18+r*(h-.42)/7,unitH=(h-.42)/7-.022;
        const type=sign>0?(col+r+number)%4:(r+number)%2;
        part(type===1?k.rack:k.chassis,mid,yy,front,colW-.108,unitH,.075);
        graphic(8+type,mid,yy+unitH*.5,front+sign*.041,colW-.168,unitH*.80,yaw);
        if(r%2===0){
          for(const side of [-1,1])part(k.metal,mid+side*(colW*.5-.095),yy+.023,front+sign*.043,.033,unitH*.71,.032);
          part(type===0?k.indicator:k.brass,mid+.18,yy+unitH*.66,front+sign*.046,.028,.014,.013);
        }
      }
      // Patch cords hang between the upper switch and its labelled cable management bar.
      for(let n=0;n<4;n++){
        const dx=-.16+n*.088,base=y+h*.76, yy=base-.22-.043*(n%3),cz=front+sign*.058;
        const wire=[k.cableBlue,k.cableTeal,k.rubber,k.cableAmber][n];
        const a=[mid+dx,base,cz],b=[mid+dx,yy+.047,cz+sign*.065],c=[mid+dx+.047,yy,cz+sign*.077],e=[mid+dx+.146,yy+.049,cz+sign*.075],f=[mid+dx+.164,base-.078,cz];
        draw.beam(wire,a,b,.009,.009,5);draw.beam(wire,b,c,.009,.009,5);
        draw.beam(wire,c,e,.009,.009,5);draw.beam(wire,e,f,.009,.009,5);
      }
    }
    const glandX=mid+.13,glandZ=z+.08;
    part(k.rubber,glandX,y+h+.002,glandZ,.20,.036,.13);
  }
}

// The server room's 4 m ceiling fixes the elevation of the overhead ladder trays.
// Every cabinet routes its own loom into the nearest row tray; cross-trays join at the riser.
function nightshiftRackCabling(racks,layout,draw,k){
  if(!racks.length)return;
  const ceiling=layout.boxes.find(b=>b.id==='server-roof').min[1],trayY=ceiling-.56;
  const xGroups=new Map();
  for(const r of racks){
    const x=r.position[0];if(!xGroups.has(x))xGroups.set(x,[]);xGroups.get(x).push(r);
  }
  const groups=[...xGroups.entries()].sort((a,b)=>a[0]-b[0]);
  const crossZ=Math.min(...racks.map(r=>r.position[2]))-.68;
  const maxX=groups.at(-1)[0]+.11;
  for(const [x,banks] of groups){
    const xc=x+.11,endZ=Math.max(...banks.map(r=>r.position[2]))+.46;
    for(const side of [-1,1])draw.box(k.chassis,xc+side*.245-.028,trayY-.031,crossZ-.05,xc+side*.245+.028,trayY+.092,endZ+.04);
    for(let zz=crossZ;zz<=endZ;zz+=.45)draw.box(k.metal,xc-.245,trayY-.031,zz-.025,xc+.245,trayY+.012,zz+.025);
    for(let j=0;j<6;j++){
      const xx=xc-.171+j*.064;
      draw.beam(j%3===0?k.cableTeal:k.rubber,[xx,trayY+.039,crossZ],[xx,trayY+.039,endZ],.026,.026,6);
    }
    for(let zz=crossZ+.35;zz<endZ;zz+=2.5){
      for(const side of [-1,1])draw.beam(k.frame,[xc+side*.27,trayY-.07,zz],[xc+side*.27,ceiling,zz],.014,.014,4);
      draw.box(k.frame,xc-.31,trayY-.084,zz-.025,xc+.31,trayY-.045,zz+.025);
    }
    for(const p of banks){
      const [cx,y,z]=p.position,[w,h]=p.size,cols=Math.max(1,Math.round(w/.84));
      for(let col=0;col<cols;col++){
        const src=cx-w/2+w/cols*(col+.5)+.13,level=trayY-.17-col*.032;
        for(let i=0;i<5;i++){
          const offset=(i-2)*.027,startX=src+offset,endX=xc+offset;
          const zz=z+.08+i*.024,dir=Math.sign(endX-startX),bend=Math.min(.20,Math.abs(endX-startX)/2);
          const points=[[startX,y+h+.026,zz],[startX,level-.20,zz],[startX+.05*dir,level-.060,zz+.024],
            [startX+dir*bend,level,zz+.065],[endX-dir*bend,level,zz+.065],[endX-.04*dir,level+.045,zz+.075],[endX,trayY+.040,zz+.08]];
          const mat=[k.rubber,k.cableBlue,k.rubber,k.cableTeal,k.cableAmber][i];
          for(let j=1;j<points.length;j++)draw.beam(mat,points[j-1],points[j],.016,.016,5);
        }
      }
    }
  }
  const minX=groups[0][0]+.11;
  for(const zz of [crossZ-.2,crossZ+.2])draw.box(k.chassis,minX-.25,trayY-.065,zz-.025,maxX+.25,trayY+.057,zz+.025);
  for(let xx=minX-.18;xx<=maxX+.18;xx+=.44)draw.box(k.metal,xx-.021,trayY-.064,crossZ-.205,xx+.021,trayY-.025,crossZ+.205);
  for(let j=0;j<5;j++){
    const zz=crossZ-.13+j*.062;
    draw.beam(j%3===0?k.cableTeal:k.rubber,[minX-.15,trayY+.025,zz],[maxX,trayY+.025,zz],.026,.026,6);
    draw.beam(k.rubber,[maxX,trayY+.025,zz],[maxX,ceiling,zz],.026,.026,6);
  }
}

function nightshiftDirectoryCharts(T,draw){
  const width=1344,height=480,canvas=document.createElement('canvas');
  canvas.width=width;canvas.height=2*height;
  const c=canvas.getContext('2d');
  for(const rear of [false,true]){
    c.save();c.translate(0,rear?height:0);
    c.fillStyle='#273d43';c.fillRect(0,0,width,height);
    c.strokeStyle='#b59c68';c.lineWidth=6;c.strokeRect(7,7,width-14,height-14);
    c.fillStyle='#f0e2c1';c.font='bold 61px Georgia';c.fillText(rear?'SERVICES MARITIMES':'ADMINISTRATION PORTUAIRE',29,83);
    c.font='bold 28px sans-serif';c.fillStyle='#d2c5a9';c.fillText(rear?'QUAYSIDE SERVICES':'PORT AUTHORITY',32,124);
    c.fillStyle='#ac9873';c.fillRect(32,147,width-64,3);
    const rows=rear?[['←','QUAIS','BERTHS'],['←','GARAGE','PARKING'],['↑','SORTIE','SOUTH PLAZA']]:
      [['↑','RÉCEPTION','RECEPTION'],['→','EXPÉDITION','DISPATCH'],['↑','DIRECTION','EXECUTIVE']];
    rows.forEach(([arrow,fr,en],j)=>{
      const yy=217+j*89;
      c.font='bold 46px sans-serif';c.fillStyle='#deba77';c.fillText(arrow,37,yy);
      c.fillStyle='#f1e8ce';c.font='bold 39px sans-serif';c.fillText(fr,112,yy);
      c.fillStyle='#c7ccc1';c.font='26px sans-serif';c.fillText(en,113,yy+31);
      c.fillStyle='#69756c';c.fillRect(31,yy+45,674,1);
    });
    c.save();c.translate(760,177);
    c.fillStyle='#a7c0bd';c.fillRect(0,0,548,260);
    c.fillStyle='#e4d9b8';c.beginPath();c.moveTo(0,0);c.lineTo(390,0);c.lineTo(339,52);c.lineTo(204,103);c.lineTo(140,161);c.lineTo(92,257);c.lineTo(0,257);c.fill();
    for(let i=0;i<5;i++){
      const xx=119+i*42,yy=195-i*34;
      c.strokeStyle='#4a6160';c.lineWidth=9;c.beginPath();c.moveTo(xx,yy);c.lineTo(xx+61,yy+23);c.stroke();
      c.font='bold 18px monospace';c.fillStyle='#344f55';c.fillText('Q'+(i+1),xx+69,yy+32);
    }
    c.strokeStyle='rgba(63,87,85,.22)';c.lineWidth=1;
    for(let i=1;i<12;i++){c.beginPath();c.moveTo(i*46,0);c.lineTo(i*46,260);c.stroke();}
    for(let j=1;j<6;j++){c.beginPath();c.moveTo(0,j*46);c.lineTo(548,j*46);c.stroke();}
    c.font='bold 23px monospace';c.fillStyle='#354d4e';c.fillText('PLAN DES QUAIS',13,31);
    c.beginPath();c.arc(86,179,9,0,Math.PI*2);c.fillStyle='#a4473d';c.fill();
    c.restore();c.restore();
  }
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  const mat=new T.MeshStandardMaterial({name:'nightshift-port-directory',map,roughness:.79});
  return (rear,x,y,z,w,h,yaw)=>{
    const sx=Math.sin(yaw),cz=Math.cos(yaw);
    const corners=[[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]].map(([u,v])=>[x+cz*w*u,y+h*v,z-sx*w*u]);
    const v0=rear?.002:.502,v1=rear?.498:.998;
    draw.face(mat,corners,[sx,0,cz],1,[[.002,v0],[.998,v0],[.998,v1],[.002,v1]]);
  };
}

function nightshiftCabinetBack(p,draw,k,chart){
  const [x,y,z]=p.position,[w,h,d]=p.size,normal=p.yaw===0?-1:1;
  const face=z+normal*d*.5,yaw=normal>0?0:Math.PI;
  for(const frac of [-.29,0,.29]){
    const xx=x+frac*w,wide=w*.245,depth=p.kind==='dispatch'?.59:.65;
    draw.box(k.frame,xx-wide/2,y+h*.17,face-.009,xx+wide/2,y+h*(.17+depth),face+.009);
    draw.box(k.chassis,xx-wide/2+.025,y+h*.17+.025,face-.013,xx+wide/2-.025,y+h*(.17+depth)-.026,face+.013);
    for(let row=0;row<5;row++){
      const yy=y+h*(.235+row*.04);
      draw.box(k.frame,xx-wide*.27,yy,face-.016,xx+wide*.27,yy+.012,face+.016);
    }
  }
  chart(p.kind==='dispatch'?9:5,x+w*.29,y+h*.61,face+normal*.019,w*.17,h*.20,yaw);
}

export { buildNightshiftArt, nightshiftOfficeFurniture, nightshiftSedan };
