import { createCloisterMaterials } from '../../shared/cloister-masonry.js';
import { createNocturneBatches } from '../../shared/nocturne-art.js';
import { createCloisterPatina } from './cloister-patina.js';
import { cloisterCase, createCloisterAtelier } from './cloister-atelier.js';
import { createCloisterGardens } from './cloister-gardens.js';
import { createCloisterOrnaments } from './cloister-ornaments.js';
import { buildCloisterCoast } from './cloister-coast.js';

// Playable masonry, artwork and weather fixtures share the layout survey.
// Most geometry, including all wall plinths, is batched by material.
function buildCloisterArt(G,layout,root) {
  const T=G.THREE,kit=createCloisterMaterials(G),draw=createNocturneBatches(T),lids=createNocturneBatches(T);
  layout.rainFaces=[];
  const {box,polygon,beam}=draw,models=new Map(),finishes=new Map(),inventory={},wallBands=[],beaconSites=[];
  const note=(id,n=1)=>{inventory[id]=(inventory[id]||0)+n;};
  const patina=createCloisterPatina(T,layout,kit);
  const atelier=createCloisterAtelier(G,layout,kit,draw,lids,patina,note);
  const gardens=createCloisterGardens(G,layout,kit,draw,note);
  const ornaments=createCloisterOrnaments(G,kit,draw,note);
  const catalog=new Map(window.portProps.map(entry=>[entry.id,entry]));
  const cub=(m,x,y,z,w,h,d,shade=1,dest=draw)=>dest.box(m,[x-w/2,y,z-d/2],[x+w/2,y+h,z+d/2],shade);
  const transform=(axis,x,y,z,u,v,d)=>axis==='z'?[x+u,y+v,z+d]:[x+d,y+v,z+u];
  function place(id,x,y,z,yaw=0,size){
    if(id==='italian-cypress')return gardens.cypress(x,y,z,...size);
    if(!models.has(id)){
      const entry=catalog.get(id);
      const obj=entry?window.buildPortInventoryProp(G,entry,'industrial'):G.props.build(id,{seed:11});
      if(id==='village-cask-cradle'){
        const assembly=obj.children[0];
        for(const mesh of assembly.children){
          if(mesh.material===G.mats.get('wood_pallet'))mesh.material=kit.staves;
          if(mesh.material===G.mats.get('steel_dark'))mesh.material=kit.iron;
        }
        for(const sign of [-1,1]){
          const head=new T.Mesh(new T.CircleGeometry(.287,36),kit.caskHead);
          head.position.set(0,.53,sign*.403);head.rotation.y=sign<0?Math.PI:0;
          assembly.add(head);
          // Keep the end-grain chart and a painted winery brand on the head.
          const brand=new T.Mesh(new T.PlaneGeometry(.245,.142),kit.seal);
          brand.position.set(0,.606,sign*.405);brand.rotation.y=head.rotation.y;
          assembly.add(brand);
        }
      }
      const bounds=new T.Box3().setFromObject(obj);
      models.set(id,{obj,center:bounds.getCenter(new T.Vector3()),size:bounds.getSize(new T.Vector3()),base:bounds.min.y});
    }
    const {obj,center,size:native,base}=models.get(id);
    const scale=size?size.map((v,i)=>v/[native.x,native.y,native.z][i]):[1,1,1];
    const dx=center.x*scale[0],dz=center.z*scale[2],c=Math.cos(yaw),s=Math.sin(yaw);
    obj.scale.set(...scale);obj.rotation.y=yaw;obj.position.set(x-c*dx-s*dz,y-base*scale[1],z+s*dx-c*dz);
    draw.model(obj,m=>{
      if(!m.isMeshStandardMaterial||m===kit.caskHead||m===kit.iron||m===kit.staves||m===kit.seal)return m;
      if(!finishes.has(m)){
        const local=m.clone();local.onBeforeCompile=()=>{};local.customProgramCacheKey=()=>'cloister-inventory';
        finishes.set(m,local);
      }
      return finishes.get(m);
    });
    note(id);
  }
  function roof(b,removable=false){
    const dest=removable?lids:draw,along=b.axis==='x',u0=(along?b.x0:b.z0)-.29,u1=(along?b.x1:b.z1)+.29;
    const v0=(along?b.z0:b.x0)-.39,v1=(along?b.z1:b.x1)+.39,mid=(v0+v1)/2;
    const p=(u,y,v)=>along?[u,y,v]:[v,y,u];
    const {eave,ridge}=b;
    for(const v of [v0,v1]){
      const slope=Math.hypot(v-mid,ridge-eave),sign=Math.sign(v-mid);
      const plane=[p(u0,eave,v),p(u1,eave,v),p(u1,ridge,mid),p(u0,ridge,mid)];
      dest.polygon(kit.terracotta,plane,[0,1,0],1,[[u0,0],[u1,0],[u1,slope],[u0,slope]]);
      layout.rainFaces.push(plane);
      dest.beam(kit.wood,p(u0,eave-.09,v),p(u1,eave-.09,v),.18,.22);
      // The imbrices are curved in profile; their hollow mouths cast a shadow
      // off the eave. A different fired shade on each run breaks up broad roofs.
      const count=Math.ceil((u1-u0)/.32),pitch=(u1-u0)/count;
      for(let i=0;i<count;i++){
        const u=u0+pitch*(i+.5),r=pitch*.27,shade=.78+.20*Math.sin(i*5.72+u0)**2;
        const shell=(angle,top)=>p(u+r*Math.cos(angle),(top?ridge:eave)+.004+r*.84*Math.sin(angle),top?mid:v+sign*.055);
        for(let j=0;j<4;j++){
          const a=j*Math.PI/4,c=(j+1)*Math.PI/4;
          dest.polygon(kit.tileEdge,[shell(a,false),shell(a,true),shell(c,true),shell(c,false)],[0,1,0],shade);
        }
      }
      const countBrackets=Math.ceil((u1-u0)/.78);
      for(let i=0;i<countBrackets;i++){
        const u=u0+(i+.5)*(u1-u0)/countBrackets;
        dest.beam(kit.wood,p(u,eave-.215,v-sign*.01),p(u,eave-.185,v-sign*.56),.117,.142);
      }
      dest.beam(kit.tileEdge,p(u0,eave-.19,v+sign*.09),p(u1,eave-.19,v+sign*.09),.056,.058);
      const trusses=/vault|wine-gallery|cistern/.test(b.id)?0:Math.ceil((u1-u0)/2.9);
      for(let i=0;i<trusses;i++){
        const u=u0+(i+.5)*(u1-u0)/trusses;
        dest.beam(kit.wood,p(u,eave-.19,v-sign*.12),p(u,ridge-.16,mid),.12,.19);
      }
    }
    for(const u of [u0+.22,u1-.22]){
      const n=along?[u<u0+1?-1:1,0,0]:[0,0,u<u0+1?-1:1];
      dest.polygon(kit.plaster,[p(u,eave-.08,v0+.16),p(u,eave-.08,v1-.16),p(u,ridge-.05,mid)],n,.92);
    }
    dest.beam(kit.tileEdge,p(u0-.09,ridge+.055,mid),p(u1+.09,ridge+.055,mid),.25,.19);
    note('terracotta-roof');
  }
  // A curved ring has actual dressed voussoirs, mortar gaps, projecting key,
  // impost mouldings and a stone intrados visible from beneath the opening.
  function arch(axis,x,base,z,w,h,rise,depth,ring=.25,dest=draw,spandrel=true){
    const r=w/2,spring=h-rise,n=Math.max(9,Math.ceil(w*1.9))|1;
    const p=(u,v,t)=>transform(axis,x,base,z,u,v,t);
    const norm=s=>axis==='z'?[0,0,s]:[s,0,0];
    const arc=(a,extra,t)=>p((r+extra)*Math.cos(a),spring+(rise+extra)*Math.sin(a),t);
    for(let i=0;i<n;i++){
      const a=Math.PI*i/n,b=Math.PI*(i+1)/n,k=i===(n-1)/2?.075:0;
      const shade=.80+.17*Math.sin(i*21.1+w)**2,front=depth*.5+.048+k*.25;
      for(const sign of [-1,1]){
        const t=sign*front;
        if(spandrel){
          const q=arc(a,0,sign*depth/2),v=arc(b,0,sign*depth/2);
          dest.polygon(kit.limestone,[q,v,[v[0],base+h+ring+.05,v[2]],[q[0],base+h+ring+.05,q[2]]],norm(sign),.87);
        }
        dest.polygon(kit.limestone,[arc(a+.001,0,t),arc(b-.001,0,t),arc(b-.001,ring+k,t),arc(a+.001,ring+k,t)],norm(sign),shade);
      }
      dest.polygon(kit.limestone,[arc(a,0,-front),arc(b,0,-front),arc(b,0,front),arc(a,0,front)],[0,-1,0],shade*.88);
    }
    for(const s of [-1,1]){
      const [xx,,zz]=p(s*(r+ring/2),0,0);
      const block=(mat,y,width,h,d,shade=1)=>cub(mat,xx,base+y,zz,axis==='z'?width:d,h,axis==='z'?d:width,shade,dest);
      if(spandrel)block(kit.limestone,spring,ring,h-spring+ring+.05,depth,.92);
      block(kit.limestone,0,ring,spring,depth+.04);
      block(kit.darkStone,0,ring+.06,.35,depth+.11);
      block(kit.limestone,spring-.15,ring+.18,.11,depth+.19);
      block(kit.limestone,spring-.05,ring+.25,.09,depth+.24,.91);
    }
  }
  function windowBay(axis,x,y,z,sign,w,h,shutters=false){
    const r=w/2,rise=w*.47,spring=h-rise,p=(u,v,t)=>transform(axis,x,y,z,u,v,t*sign);
    const normal=axis==='z'?[0,0,sign]:[sign,0,0];
    const block=(material,u,v,t,a,b,c,shade=1)=>{
      const [xx,yy,zz]=p(u,v,t);cub(material,xx,yy,zz,axis==='z'?a:c,b,axis==='z'?c:a,shade);};
    const archPoint=(a,e,t)=>p((r+e)*Math.cos(a),spring+(rise+e)*Math.sin(a),t);
    polygon(kit.shadow,[p(-r,0,.021),p(r,0,.021),...Array.from({length:15},(_,i)=>archPoint(i*Math.PI/14,0,.021))],normal);
    const shade=.84+.14*Math.sin(x+z)**2;
    if(w<2){
      // Radial fanlight over a leaded panel, backed at the solid wall plane.
      polygon(kit.panes,[p(-r,0,.032),p(r,0,.032),p(r,spring,.032),p(-r,spring,.032)],
        normal,shade,[[0,0],[1,0],[1,1],[0,1]]);
      for(let i=0;i<12;i++){
        const a=i*Math.PI/12,b=(i+1)*Math.PI/12;
        const uv=q=>[.5+.49*Math.cos(q),.5+.49*Math.sin(q)];
        polygon(kit.rose,[p(0,spring,.032),archPoint(a,0,.032),archPoint(b,0,.032)],normal,shade,[[.5,.5],uv(a),uv(b)]);
        if(i%3===0)beam(kit.bronze,p(0,spring,.063),archPoint(a,0,.063),.032);
      }
      block(kit.wood,0,spring-.028,.059,w,.055,.062);
      for(const s of [-1,1])block(kit.wood,s*(r-.028),0,.058,.056,spring,.065);
      block(kit.wood,0,0,.058,.045,spring,.060);
      block(kit.bronze,0,spring*.35,.069,w,.025,.046);
      block(kit.marble,0,-.18,.084,w+.24,.087,.17,.77);
      for(const s of [-1,1])block(kit.marble,s*w*.36,-.33,.071,.128,.152,.144,.84);
      note('leaded-window');
    }
    for(let i=0;i<11;i++){
      const a=(i+.017)*Math.PI/11,b=(i+.983)*Math.PI/11;
      const front=i===5?.163:.102,rise=i===5?.23:.154;
      const mat=i===5?kit.tileEdge:kit.marble;
      polygon(mat,[archPoint(a,0,front),archPoint(b,0,front),archPoint(b,rise,front),archPoint(a,rise,front)],normal,.80+.17*(i%3)/2);
      for(const e of [0,rise])polygon(mat,[archPoint(a,e,front),archPoint(b,e,front),archPoint(b,e,0),archPoint(a,e,0)],
        [0,e===0?-1:1,0],.78);
    }
    block(kit.marble,0,-.10,.095,w+.38,.13,.21);
    for(const s of [-1,1]){
      block(kit.marble,s*(r+.073),0,.06,.146,spring,.14);
      block(kit.marble,s*(r+.073),spring-.051,.081,.21,.067,.167);
    }
    if(shutters)for(const s of [-1,1]){
      const u=s*(r+.15+w*.215);
      block(kit.shutter,u,.012,.060,w*.41,spring,.10);
      for(let j=1;j<=8;j++)block(kit.shutter,u,spring*(j-.5)/8,.124,w*.35,.055,.048,.76+.22*(j%2));
      for(const t of [-1,1])block(kit.enamel,u+t*w*.184,0,.129,.046,spring,.059);
      for(const f of [.13,.87]){
        block(kit.iron,u,spring*f,.166,w*.35,.033,.039);
        block(kit.brass,u+s*w*.132,spring*f-.004,.19,.03,.037,.03);
      }
    }
  }
  function vault(b){
    const along=b.axis==='x',u0=along?b.x0:b.z0,u1=along?b.x1:b.z1,v0=along?b.z0:b.x0,v1=along?b.z1:b.x1;
    const mid=(v0+v1)/2,r=(v1-v0)/2,rise=Math.min(1.05,.50*(b.ridge-b.eave));
    const p=(u,a,offset)=>along?[u,b.eave-.25+(rise-offset)*Math.sin(a),mid+(r-offset)*Math.cos(a)]:[mid+(r-offset)*Math.cos(a),b.eave-.25+(rise-offset)*Math.sin(a),u];
    for(let j=0;j<24;j++){
      const a=j*Math.PI/24,c=(j+1)*Math.PI/24;
      lids.polygon(kit.limestone,[p(u0-.08,a,0),p(u1+.08,a,0),p(u1+.08,c,0),p(u0-.08,c,0)],[0,-1,0],.78,[[u0,r*a],[u1,r*a],[u1,r*c],[u0,r*c]]);
    }
    // Above each lintel, close the thin daylight gap between the arch
    // and the structural eave, including the two mouths of the wine vault.
    for(const u of [u0,u1])for(let j=0;j<24;j++){
      const a=j*Math.PI/24,c=(j+1)*Math.PI/24;
      const A=p(u,a,0),B=p(u,c,0);
      const edge=q=>{const f=Math.abs((along?q[2]:q[0])-mid)/(r+.39);
        return [q[0],b.eave+(b.ridge-b.eave)*(1-f)-.018,q[2]];};
      lids.polygon(kit.cellar,[A,B,edge(B),edge(A)],along?[u===u0?-1:1,0,0]:[0,0,u===u0?-1:1],.81);
    }
    // The cross-passage springs below the main vault. Close the vertical
    // reveal above its entrance, without lowering the lintel.
    if(b.id==='vault-roof'){
      lids.box(kit.cellar,[77.91,.67,55.96],[78.29,1.64,62.04],.82);
    }
    const ribs=Math.ceil((u1-u0)/4.6);
    for(let i=0;i<=ribs;i++)for(let j=0;j<17;j++){
      const u=u0+(u1-u0)*i/ribs,a=(j+.012)*Math.PI/17,c=(j+.988)*Math.PI/17;
      lids.polygon(kit.limestone,[p(u-.15,a,.13),p(u+.15,a,.13),p(u+.15,c,.13),p(u-.15,c,.13)],[0,-1,0],.69+(j%3)*.045);
      for(const s of [-1,1])lids.polygon(kit.limestone,[p(u+s*.15,a,.13),p(u+s*.15,c,.13),p(u+s*.15,c,0),p(u+s*.15,a,0)],along?[s,0,0]:[0,0,s],.69);
    }
  }
  const floorMaterial=f=>f.material==='limestone'?kit.flagstone:f.material==='darkStone'?kit.cellarFloor:kit[f.material];
  for(const f of layout.floors){
    const rim=f.outline||[[f.x0,f.z0],[f.x1,f.z0],[f.x1,f.z1],[f.x0,f.z1]];
    const along=f.axis==='x',lo=along?f.x0:f.z0,hi=along?f.x1:f.z1,dy=f.yb-f.ya;
    const height=(x,z)=>f.ya+dy*((along?x:z)-lo)/(hi-lo);
    const surface=rim.map(([x,z])=>[x,height(x,z),z]);
    if(!f.stairs)polygon(floorMaterial(f),surface,[0,1,0]);
    // Only the boundary wall gets a plinth; the retaining fill descends to
    // bedrock, so the terraced site reads as an elevated mass from the coast.
    for(let j=0;j<rim.length;j++){
      const a=surface[j],b=surface[(j+1)%rim.length],normal=[b[2]-a[2],0,a[0]-b[0]];
      polygon(kit.limestone,[a,b,[b[0],-5.1,b[2]],[a[0],-5.1,a[2]]],normal,.82);
    }
    if(f.stairs&&Math.abs(dy)>.1){
      const steps=Math.ceil(Math.abs(dy)/.14);
      for(let j=0;j<steps;j++){
        const a=lo+(hi-lo)*j/steps,b=lo+(hi-lo)*(j+1)/steps,y=f.ya+dy*(dy>0?j+1:j)/steps+.002;
        const edge=dy>0?a:b;
        const line=(mat,v,width,height)=>beam(mat,[along?edge:f.x0+.25,v,along?f.z0+.25:edge],
          [along?edge:f.x1-.25,v,along?f.z1-.25:edge],width,height);
        line(kit.darkStone,y-.053,.025,.032);
        line(kit.marble,y-.019,.061,.038);
        box(floorMaterial(f),[along?a:f.x0,y-Math.abs(dy/steps)-.01,along?f.z0:a],[along?b:f.x1,y,along?f.z1:b],.95+.04*(j%2));
      }
    }
  }
  const leafLight=new T.MeshStandardMaterial({name:'cloister-ivy-tip',color:0x7b874d,roughness:.92,side:T.DoubleSide,vertexColors:true});
  const lavender=new T.MeshStandardMaterial({name:'cloister-lavender',color:0x867297,roughness:.88,side:T.DoubleSide,vertexColors:true});
  function herbBed(x,y,z,w,h,d){
    const radius=.12;
    cub(kit.darkStone,x,y,z,w,.20,d);
    cub(kit.limestone,x,y+.20,z,w,h-.20,d,.81);
    const bed=kit.gravel;
    cub(bed,x,y+h-.045,z,w-2*radius,.046,d-2*radius,.63);
    for(const s of [-1,1]){
      cub(kit.limestone,x+s*(w/2-radius*.5),y+h-.035,z,radius,.087,d,.86);
      cub(kit.limestone,x,y+h-.035,z+s*(d/2-radius*.5),w,.087,radius,.89);
    }
    const n=Math.ceil(w*d*6),geo=new T.IcosahedronGeometry(1,0);
    const sprig=new T.Mesh(geo,kit.foliage);
    for(let i=0;i<n;i++){
      const u=x+(w-.42)*(.5-Math.sin(i*11.73+.32)**2),v=z+(d-.38)*(.5-Math.sin(i*1.41+.09)**2);
      const speed=.15+.13*Math.sin(i*7.4)**2;
      sprig.position.set(u,y+h+.10,v);sprig.scale.set(speed,speed*.86,speed*.93);sprig.rotation.y=i*2.5;
      sprig.material=i%5?kit.foliage:leafLight;draw.model(sprig);
      for(let j=0;j<4;j++){
        const t=i*3.89+j*1.77,dx=.11*Math.cos(t),dz=.12*Math.sin(t);
        const at=[u+dx,y+h+.25+.17*Math.sin(t)**2,v+dz];
        beam(leafLight,[u,y+h+.08,v],at,.018,.015);
        if(i%3)beam(lavender,at,[at[0]+dx*.13,at[1]+.064,at[2]+dz*.13],.039,.038);
      }
    }
    geo.dispose();
  }
  function wall(w){
    const [x0,y0,z0]=w.a,[x1,y1,z1]=w.b,len=Math.hypot(x1-x0,z1-z0),dx=(x1-x0)/len,dz=(z1-z0)/len;
    const p=(t,h,out)=>[x0+(x1-x0)*t+dz*out,y0+(y1-y0)*t+h,z0+(z1-z0)*t-dx*out];
    function course(mat,low,high,half,shade){
      for(const s of [-1,1])patina.side(draw,mat,[p(0,low,s*half),p(1,low,s*half),p(1,high,s*half),p(0,high,s*half)],[dz*s,0,-dx*s],shade,low,high);
      for(const t of [0,1])patina.side(draw,mat,[p(t,low,-half),p(t,low,half),p(t,high,half),p(t,high,-half)],[dx*(t?1:-1),0,dz*(t?1:-1)],shade,low,high);
      polygon(mat,[p(0,high,half),p(1,high,half),p(1,high,-half),p(0,high,-half)],[0,1,0],shade);
    }
    const h=w.height,d=w.depth/2,material=w.material==='darkStone'?kit.cellar:kit[w.material]||kit.limestone;
    course(material,0,h,d,1);course(kit.darkStone,0,.35,d+.038,.91);
    // The same wall can also meet a lower walkway on its opposite face,
    // most visibly at the north end of the sunken cistern.
    for(const side of [-1,1]){
      const sample=p(.5,0,side*(d+.07)),below=layout.at(sample[0],sample[2]);
      if(!below||layout.grade(below,sample[0],sample[2])>sample[1]-.38)continue;
      const lower=(t,up)=>{const q=p(t,0,side*.026);q[1]=layout.grade(below,q[0],q[2])+up;return q;};
      polygon(kit.darkStone,[lower(0,0),lower(1,0),lower(1,.35),lower(0,.35)],[side*dz,0,-side*dx],.88);
    }
    wallBands.push({wall:w.id,height:.35,y:y0,endY:y1});
    if(h>.8){course(kit.limestone,h-.10,h+.015,d+.055,.86);course(kit.limestone,h+.016,h+.092,d+.085,.97);}
    // A few lines of projecting capstone joints break the long sea parapet.
    if(w.kind==='parapet'&&len>2){
      const n=Math.ceil(len/1.25);
      for(let i=1;i<n;i++)beam(kit.darkStone,p(i/n,h+.095,-d-.08),p(i/n,h+.095,d+.08),.025,.009);
    }
    gardens.wall(w);
    atelier.wall(w,p,len);
    const wallX=Math.abs(dx)>.999,wallZ=Math.abs(dz)>.999;
    if(w.kind==='facade'&&h>3.5&&len>3.5&&(wallX||wallZ)){
      const count=Math.max(1,Math.floor(len/4.7)),cellar=(x0+x1)/2>68;
      for(let j=0;j<count;j++){
        const t=(j+.5)/count;
        for(const s of [-1,1]){
          const [x,y,z]=p(t,Math.max(.77,h*.41),s*d);
          if(w.id==='cistern-east-edge-0-1'&&s<0)continue;
          if(w.id==='cellar-edge-2-1'&&s===1&&j===1)continue;
          if(w.id==='gatehouse-descent-edge-0-1'&&s<0)continue;
          if(w.id==='garden-edge-3-1'&&j===1&&s===1)continue;
          if(w.id==='bell-court-edge-0-1'&&j===0)continue;
          if(Math.abs(x-95.74)<.11&&[20.75,26.15].some(center=>Math.abs(z-center)<2.15))continue;
          const sign=wallX?-Math.sign(dx)*s:Math.sign(dz)*s;
          windowBay(wallX?'z':'x',x,y,z,sign,cellar?1.25:.76,cellar?1.64:1.27,!cellar&&j%3===0);
        }
      }
    }
  }
  for(const w of layout.walls)wall(w);
  for(const lintel of layout.lintels||[])box(lintel.material==='darkStone'?kit.cellar:kit[lintel.material]||kit.limestone,lintel.min,lintel.max);

  for(const b of layout.roofs){
    const vaulted=/vault|wine-gallery|cistern/i.test(b.id);
    if(vaulted)vault(b);
    const cover=b.id==='bell-gallery'?{...b,x0:11.2}:b;
    roof(cover,b.cutaway??/vault|cistern/i.test(b.id));
  }
  for(const p of layout.portals){
    arch(p.axis,...p.position,p.width,p.height,p.rise,p.depth,p.ring);
    ornaments.portal(p);
  }
  function lathe(mat,x,y,z,profile,seg=28){
    const geo=new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),seg);
    const mesh=new T.Mesh(geo,mat);mesh.position.set(x,y,z);draw.model(mesh);geo.dispose();
  }
  function campanile(x,y,z,w,h,d){
    const shaft=h*.58,top=h*.86,cap=h*.90;
    cub(kit.limestone,x,y,z,w,shaft,d);
    cub(kit.darkStone,x,y,z,w+.07,.35,d+.07);
    for(const at of [shaft*.48,shaft-.25,shaft-.10,top-.03,cap-.13]){
      cub(kit.limestone,x,y+at,z,w+.22,.12,d+.22,.91);
    }
    const r=.30,belfry=top-shaft;
    for(const s of [-1,1])for(const t of [-1,1]){
      cub(kit.limestone,x+s*(w/2-r),y+shaft,z+t*(d/2-r),2*r,belfry,2*r);
    }
    for(const s of [-1,1]){
      arch('z',x,y+shaft,z+s*(d/2-r),w-4*r,belfry-.34,belfry*.40,2*r,.22);
      arch('x',x+s*(w/2-r),y+shaft,z,d-4*r,belfry-.34,belfry*.40,2*r,.22);
      if(s<0)windowBay('z',x,y+shaft*.51,z+s*d/2,s,w*.18,1.12);
      if(s<0)windowBay('x',x+s*w/2,y+shaft*.51,z,s,w*.18,1.12);
    }
    cub(kit.wood,x,y+top-.18,z,.26,.25,d-.26);
    lathe(kit.bronze,x-.37,y+shaft+.62,z+.98,[[.71,0],[.73,.06],[.70,.13],[.59,.22],[.54,.36],[.46,.79],[.39,.97],[.27,1.02],[.08,1.09],[.05,1.19]]);
    lathe(kit.iron,x-.37,y+shaft+.52,z+.98,[[.01,0],[.18,.05],[.12,.21],[.05,.24],[.05,.73]]);
    cub(kit.limestone,x,y+top,z,w+.21,cap-top,d+.21);
    const a=y+cap,b=y+h;
    const corners=[[x-w*.59,a,z-d*.59],[x+w*.59,a,z-d*.59],[x+w*.59,a,z+d*.59],[x-w*.59,a,z+d*.59]];
    for(let i=0;i<4;i++){const p=corners[i],q=corners[(i+1)%4];polygon(kit.terracotta,[p,q,[x,b,z]],[0,1,0]);beam(kit.tileEdge,p,[x,b,z],.14,.14);}
    lathe(kit.bronze,x,b-.04,z,[[.14,0],[.11,.14],[.07,.21],[.054,.43],[.02,.54]],16);
  }
  function casks(x,y,z,w,h,d){
    const side=d>w,yaw=side?Math.PI/2:0,width=side?d:w,depth=side?w:d;
    const columns=width<3.3?2:3;
    const span=width/columns,barrelHeight=h/1.87;
    for(let row=0;row<2;row++)for(let i=0;i<columns-row;i++){
      const u=span*(i-(columns-row-1)/2);
      place('village-cask-cradle',x+(side?0:u),y+row*.87*barrelHeight,z+(side?u:0),yaw,[span*.96,barrelHeight,depth]);
    }
  }
  for(const p of layout.props){
    const [x,y,z]=p.position,[w,h,d]=p.size;
    switch(p.kind){
      case 'tower': campanile(x,y,z,w,h,d);ornaments.tower(x,y,z,w,h,d);break;
      case 'door-leaf': ornaments.doors(x,y,z,w,h,d,p.yaw);break;
      case 'crate': cloisterCase(draw,kit,x,y,z,w,h,d);break;
      case 'barrel-stack': casks(x,y,z,w,h,d);break;
      case 'cypress': place('italian-cypress',x,y,z,z*.83,[Math.max(w,h*.19),h,Math.max(d,h*.17)]);break;
      case 'cistern-water':{
        // Keep the south entrance walkable. The surface meets a shallow
        // threshold at both ends of the existing opening.
        const line=.043;
        polygon(kit.water,[[x-w/2,y+line,z-d/2],[x+w/2,y+line,z-d/2],
          [x+w/2,y+line,z+d/2],[x-w/2,y+line,z+d/2]],[0,1,0]);
        cub(kit.marble,x,y,58.75,3.17,.057,.28);
        for(const side of [-1,1]){
          for(let i=0;i<4;i++)for(let k=0;k<23;k++){
            const a=k*Math.PI/12,r=.095+i*.109+.019*Math.cos(7*a+i);
            const p=t=>[x+side*2.47+r*Math.cos(t),y+line+.008,51.66+r*Math.sin(t)];
            beam(kit.foam,p(a),p(a+.205),.014+.018/(i+1),.009);
          }
        }
        for(let j=0;j<4;j++){
          const u=x+.27*w*Math.sin(j*2.7),v=z+.34*d*Math.cos(j*3.8);
          for(let i=1;i<3;i++)for(let k=0;k<9;k++){
            const a=(k/11+.31*j)*2*Math.PI,b=a+Math.PI*.13,r=.10+i*.10;
            beam(kit.foam,[u+r*Math.cos(a),y+line+.004,v+r*.66*Math.sin(a)],[u+r*Math.cos(b),y+line+.004,v+r*.66*Math.sin(b)],.010,.004);
          }
        }
        break;
      }
      case 'fire-barrel':{
        const r=w/2;
        lathe(kit.iron,x,y,z,[[.01,0],[r*.93,0],[r,.03],[r,.08],[r*.96,.09],[r*.96,h*.31],[r,h*.32],
          [r,h*.35],[r*.96,h*.36],[r*.96,h*.69],[r,h*.70],[r,h*.73],[r*.96,h*.74],[r*.96,h-.035],[r,h-.03],[r,h],[r*.90,h],[r*.86,h-.26]]);
        lathe(kit.shadow,x,y+h-.23,z,[[.001,0],[r*.9,.01]],24);
        for(let i=0;i<4;i++){const a=i*2.3;beam(kit.wood,[x+r*.79*Math.cos(a),y+h-.18,z+r*.79*Math.sin(a)],[x-r*.79*Math.cos(a),y+h-.07+i*.02,z-r*.79*Math.sin(a)],.08,.085);}
        beaconSites.push({x,y:y+h,z,fire:true});break;
      }
      case 'garden-bed':herbBed(x,y,z,w,h,d);break;
      case 'flare':{
        lathe(kit.sitePaint,x,y,z,[[.02,0],[w*.49,.013],[w*.42,h*.78],[w*.37,h*.85],[w*.38,h],[.01,h]],16);
        beaconSites.push({x,y:y+h,z,fire:false});break;
      }
    }
    note(p.kind);
  }
  // Recessed bottle storage is built into the east cellar wall; shelf depth
  // stays inside the inaccessible half-metre against the limestone.
  for(const z of [20.75,26.15]){
    const x=95.67,y=1.04;
    windowBay('x',x,y,z,-1,3.05,2.76);
    for(let row=0;row<3;row++){
      const h=y+.09+row*.65;
      cub(kit.wood,x-.14,h,z,.28,.083,2.71,.78);
      for(let j=0;j<8;j++){
        const zz=z+(j-3.5)*.30,xx=x-.12;
        lathe(kit.glass,xx,h+.085,zz,[[.001,0],[.080,.01],[.078,.27],[.042,.33],[.026,.36],[.026,.43],[.03,.443]],10);
        lathe(kit.wood,xx,h+.51,zz,[[.001,0],[.026,0],[.026,.027],[.001,.027]],8);
      }
    }
  }
  // Chipped red-oxide markings are registered directly on the plantable stone
  // and read as part of the courtyard when the launcher takes its overview.
  function siteLetter(letter,anchor){
    const c=document.createElement('canvas');c.width=c.height=512;const ctx=c.getContext('2d');
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 472px Arial';ctx.fillStyle='#a75540';
    ctx.fillText(letter,254,273);
    let seed=3317;const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    ctx.globalCompositeOperation='destination-out';
    for(let i=0;i<7400;i++){ctx.fillStyle='rgba(0,0,0,'+(.12+rand()*.77)+')';ctx.fillRect(rand()*512,rand()*512,rand()*4+.5,rand()*2+.5);}
    const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;
    const mat=new T.MeshStandardMaterial({name:'cloister-site-'+letter,map:tex,alphaTest:.28,roughness:.94,transparent:false,side:T.DoubleSide});
    const [x,y,z]=anchor,r=2.75;
    polygon(mat,[[x-r,y+.009,z-r],[x+r,y+.009,z-r],[x+r,y+.009,z+r],[x-r,y+.009,z+r]],[0,1,0],1,[[0,1],[1,1],[1,0],[0,0]]);
  }
  siteLetter('A',layout.anchors.site_a_bell_tower);siteLetter('B',layout.anchors.site_b_wine_cellar);
  const coast=buildCloisterCoast(G,layout,kit,draw,{cub,roof,windowBay,place});
  gardens.landscape();
  atelier.arcade();
  const roofGroup=new T.Group();roofGroup.name='cloister-cutaway-roofs';root.add(roofGroup);
  const main=draw.build(root),caps=lids.build(roofGroup);
  patina.bind(root);
  return {cutaway:enabled=>{roofGroup.visible=!enabled;},kit,wallBands,inventory,roofGroup,beaconSites,coast,
    triangles:main.triangles+caps.triangles,staticDraws:main.draws+caps.draws};
}

export { buildCloisterArt };
