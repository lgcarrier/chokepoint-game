import { createNocturneBatches } from '../../shared/nocturne-art.js';
import { tarmacContactChart, tarmacMaterials } from './tarmac-materials.js';
import { buildTarmacProps } from './tarmac-props.js';
import { buildTarmacAircraft } from './tarmac-aircraft.js';
import { tarmacDressing } from './tarmac-dressing.js';
import { buildTarmacHorizon } from './tarmac-horizon.js';
import { tarmacDetails } from './tarmac-detail.js';

// Draw the shell and its finish from the same survey used by the controller.
// The roof batch can be lifted for the cutaway without changing the scene.
function buildTarmacArt(G,layout,root){
  const T=G.THREE,draw=createNocturneBatches(T),lids=createNocturneBatches(T),k=tarmacMaterials(T,layout);
  const {box,beam,polygon}=draw,up=[0,1,0],down=[0,-1,0],wallBands=[],lampSites=[];
  const cube=(m,x,y,z,w,h,d,s=1)=>box(m,[x-w*.5,y,z-d*.5],[x+w*.5,y+h,z+d*.5],s);
  const quad=(x,y,z,w,d)=>[[x-w/2,y,z-d/2],[x+w/2,y,z-d/2],[x+w/2,y,z+d/2],[x-w/2,y,z+d/2]];
  const pad=(m,x,y,z,w,d,s=1)=>polygon(m,quad(x,y,z,w,d),up,s);
  function panel(id,x,y,z,w,h,nx,nz){
    const q=(u,v)=>[x+nz*u,y+v,z-nx*u];
    polygon(k.signs.material,[q(-w/2,0),q(w/2,0),q(w/2,h),q(-w/2,h)],[nx,0,nz],1,k.signs.charts[id]);
  }
  // A facade's tangent plane follows the local grade. Includes both sides
  // and both door returns. The dark alloy is shared across the entire map.
  function facade(w){
    const {a,b,height:h,depth,kind,ring}=w,d=depth/2,dx=b[0]-a[0],dz=b[2]-a[2];
    const length=Math.hypot(dx,dz),n=[dz/length,0,-dx/length];
    const at=(u,y,t=0)=>[a[0]+dx*u/length+n[0]*t,a[1]+(b[1]-a[1])*u/length+y,a[2]+dz*u/length+n[2]*t];
    const pole=(u,y,end,width,mat,t=0)=>beam(mat,at(u,y,t),at(u,end,t),width);
    const run=(y,width,thick,mat,t=0)=>beam(mat,at(0,y,t),at(length,y,t),width,thick);
    const chain=kind==='mesh',window=kind==='glass'||kind==='lookout',open=chain||window,ceiling=w.head||h;
    const solid=kind==='board'?k.navy:w.floor?.startsWith('belt')||w.floor==='sort'||w.floor==='underpass'?k.concrete:k.panel;
    const top=window?.86:chain?.35:h;
    for(let i=0;i<4;i++){
      const l=ring[i],r=ring[(i+1)%4],normal=[r[2]-l[2],0,l[0]-r[0]];
      // Where the security room abuts the descending stair, render
      // each side once, at its own datum. Both wall solids still collide.
      const concealed=w.id==='security-x1-17'&&i===0||w.id==='air-stair-x0-17'&&i===2;
      const span=(mat,lo,hi,shade)=>polygon(mat,[layout.lift(l,lo),layout.lift(r,lo),layout.lift(r,hi),layout.lift(l,hi)],normal,shade);
      if(concealed){
        // Fill the portion of the higher wall above the stair enclosure.
        if(w.id==='security-x1-17')
          polygon(k.panel,[[56.18,8.85,17],[56.18,6.45,23],[56.18,9,23],[56.18,9,17]],[1,0,0]);
        continue;
      }
      span(k.band,0,.35,.94);
      if(top>.35)span(solid,.35,top,1);
      if(window)span(k.panel,ceiling-.64,ceiling,.96);
      wallBands.push({wall:w.id,edge:i,height:.35});
    }
    polygon(k.metal,ring.map(p=>layout.lift(p,top)),up);
    if(window){
      polygon(k.dark,ring.map(p=>layout.lift(p,ceiling-.64)),down);
      polygon(k.panel,ring.map(p=>layout.lift(p,ceiling)),up);
    }
    const parts=Math.max(1,Math.round(length/(open?2.7:2.4)));
    if(open){
      const end=chain?h:ceiling-.64;
      if(kind!=='lookout')polygon(chain?k.mesh:k.glazing,[at(0,top),at(length,top),at(length,end),at(0,end)],n);
      run(top+.035,depth+.04,.075,k.metal);
      run(end-.028,.105,.073,k.dark);
      if(chain)run(1.04,.055,.055,k.metal);
      else if(end>3.2)run(end-.83,.12,.068,k.dark);
      for(let i=0;i<=parts;i++){
        const u=length*i/parts;
        beam(k.dark,at(u,top),at(u,end),.118,.118);
        if(window){
          for(const t of [-.067,.067])pole(u,top,end,.077,k.metal,t);
          if(w.floor==='jetway'&&i<parts&&i%3===0&&kind!=='lookout')
            beam(k.metal,at(u,top),at((i+1)*length/parts,end),.109,.13);
        }
      }
      if(window)for(const side of [-1,1]){
        run(ceiling-.46,.034,.10,k.navy,side*(d+.007));
        run(.727,.037,.103,k.dark,side*d);
        run(.731,.04,.019,k.brass,side*(d+.014));
      }
      if(window&&kind!=='lookout'){
        // Satin safety band on real glazing only. The observation slot stays clear.
        for(const y of [1.109,1.165])run(y,.016,.024,k.metal);
        for(let i=0;i<parts;i++){
          const u=i*length/parts;
          beam(k.metal,at(u+.11,end-.24),at(u+length/parts-.11,end-.24),.12,.13);
        }
      }
    }else{
      for(const s of [-1,1]){
        if(w.id==='security-x1-17'&&s===1||w.id==='air-stair-x0-17'&&s===-1)continue;
        const plane=s*(d+.005);
        for(let i=1;i<parts;i++)pole(i*length/parts,.35,h,.015,k.dark,plane);
        for(let y=1.32;y<h;y+=1.27)run(y,.014,.019,k.dark,plane);
        if(h>3){
          run(1.025,.03,.15,solid===k.concrete?k.gold:k.navy,plane);
          run(1.15,.03,.034,k.metal,plane);
          run(h-.15,.055,.29,k.dark,plane);
        }
        if(w.inward&&s*(w.inward[0]*n[0]+w.inward[2]*n[2])>0&&length>=6){
          for(let u=0;u<length;u+=6)pole(u+.15,a[1]===b[1]?.35:1.24,h,.134,k.metal,plane);
          if(kind==='escalator'||a[1]!==b[1]){
            run(.61,.052,.413,k.dark,plane+.022*s);
            run(.69,.029,.025,k.brass,plane+.052*s);
            for(let i=0;i<parts;i++){
              const u=(i+.5)*length/parts;
              beam(k.glow,at(u-.36,.536,plane+s*.054),at(u+.36,.536,plane+s*.054),.025,.045);
            }
            for(let u=0;u<length;u+=2.4)beam(k.metal,at(u,.83,plane),at(u,.94,plane+.18*s),.05);
            run(.98,.102,.098,k.dark,plane+.18*s);run(.9,.047,.027,k.strip,plane+.13*s);
          }
        }
      }
    }
    for(const s of [-1,1]){
      if(w.id==='security-x1-17'&&s===1||w.id==='air-stair-x0-17'&&s===-1)continue;
      run(.357,.022,.022,k.metal,s*d);
    }
    if(!w.floor)return;
    // Close the raised perimeter against the surrounding service court.
    const raised=['lounge','security','checkpoint','airlock','air-stair','escalator','service','link'].includes(w.floor);
    if(raised&&Math.max(a[1],b[1])>0&&w.id!=='security-x1-17'&&w.id!=='air-stair-x0-17'){
      const side=n[0]*w.inward[0]+n[2]*w.inward[2]>0?-1:1;
      const p=at(0,0,side*d),q=at(length,0,side*d);
      polygon(k.concrete,[p,q,[q[0],-.1,q[2]],[p[0],-.1,p[2]]],n.map(v=>v*side),.79);
      run(-.16,.14,.22,k.metal,side*d);
    }
  }
  tarmacContactChart(T,layout,k);
  for(const w of layout.walls)facade(w);
  for(const {id,width,axis,y,center,plane,q,label,back,min,max} of layout.gates){
    box(k.panel,min,max);
    const x=axis==='x',lo=center-width/2,hi=center+width/2;
    for(const u of [lo-.072,hi+.072])for(const s of [-1,1]){
      beam(k.dark,q(u,0,s*.189),q(u,3.16,s*.189),.14,.14);
      beam(k.metal,q(u,.35,s*.265),q(u,3.1,s*.265),.048,.048);
      if(['cargo','sorting','bag-drop','airside'].includes(id))
        beam(k.gold,q(u,.42,s*.28),q(u,1.25,s*.28),.082);
    }
    for(const s of [-1,1]){
      beam(k.dark,q(lo-.16,3.25,s*.22),q(hi+.16,3.25,s*.22),.136,.524);
      const normal=x?[s,0]:[0,s];
      panel(s===(x?-1:1)?label:back,...q(center,3.014,s*.295),2.04,.49,...normal);
      beam(k.brass,q(lo-.16,3.515,s*.25),q(hi+.16,3.515,s*.25),.12,.043);
      for(const u of [lo-.074,hi+.074]){
        beam(k.navy,q(u,.39,s*.278),q(u,2.91,s*.278),.114,.051);
        beam(k.strip,q(u,2.12,s*.309),q(u,2.86,s*.309),.04,.02);
      }
      beam(k.glow,q(lo+.12,2.976,s*.22),q(hi-.12,2.976,s*.22),.046,.03);
    }
    beam(k.metal,q(lo,.014),q(hi,.014),.36,.025);
    lampSites.push({x:x?plane:center,y:y+2.8,z:x?center:plane});
  }

  function floor(f){
    const {x0,x1,z0,z1,id,ya,yb,ceiling}=f,w=x1-x0,d=z1-z0;
    const m=f.surface==='terminal_terrazzo_reverb'?k.tile:f.surface==='hollow_jetway_steel'?k.deck:
        id==='curb'?k.asphalt:k.concrete;
    polygon(m,f.top,up,id==='apron'?1.15:1);
    if(ya!==yb){
      const lateral=f.axis==='x',length=lateral?w:d,width=lateral?d:w;
      const point=(u,v,t=0)=>{
        const x=x0+(lateral?u:v),z=z0+(lateral?v:u);return [x,layout.grade(f,x,z)+t,z];
      };
      for(const offset of [.36,width-.36]){
        beam(k.gold,point(.02,offset,.017),point(length-.02,offset,.017),.10,.024);
        beam(k.dark,point(.02,offset+.1,.015),point(length-.02,offset+.1,.015),.069,.022);
      }
      if(id!=='cargo'){
        // Visual treads stay within one riser
        // of the continuous physics grade through each flight.
        const count=Math.ceil(Math.abs(ya-yb)/.158),step=length/count;
        for(let i=0;i<count;i++){
          const u=step*i,v=step*(i+1),t=Math.abs(ya-yb)/count;
          const a=point(u,.22),b=point(u,width-.22),c=point(v,width-.22),e=point(v,.22);
          const high=Math.max(a[1],c[1])+.009;
          const tread=[a,b,c,e].map(p=>[p[0],high,p[2]]);
          polygon(id==='escalator'?k.deck:m,tread,up,.93);
          const edge=ya>yb?[tread[2],tread[3]]:[tread[0],tread[1]];
          polygon(k.dark,[...edge,layout.lift(edge[1],-t),layout.lift(edge[0],-t)],lateral?[1,0,0]:[0,0,ya>yb?1:-1]);
          // Pale enamel nosings stay visible from the belt hall at night.
          // The yellow bands mark the first and last steps of each flight.
          if(id==='central'){
            beam(i===0||i===count-1?k.gold:k.white,edge[0],edge[1],.055,.035);
          }else beam(id==='escalator'?k.gold:k.metal,edge[0],edge[1],.043,.018);
        }
      }
    }
    if(['jetway','turn'].includes(id)){
      polygon(k.zinc,f.top.map(p=>layout.lift(p,-.48)),down);
      for(let j=0;j<4;j++)beam(k.metal,layout.lift(f.top[j],-.24),layout.lift(f.top[(j+1)%4],-.24),.3,.48);
      for(let z of [z0+.68,z1-.68])pad(k.gold,(x0+x1)/2,ya+.008,z,w,.078);
    }
    if(!ceiling)return;
    // Split each ceiling into service bays. Transverse ribs hold recessed
    // light channels. The departure halls get warm acoustic timber fins.
    const hall=m===k.tile,industrial=m===k.concrete;
    const nx=Math.max(1,Math.round(w/(hall?5.8:4.4))),nz=Math.max(1,Math.round(d/5.6));
    const roof=(x,z,offset=0)=>[x,layout.grade(f,x,z)+ceiling+offset,z];
    for(let ix=0;ix<nx;ix++){
      const x=x0+w*(ix+.5)/nx;
      for(let iz=0;iz<nz;iz++){
        const z=z0+d*(iz+.5)/nz,span=Math.min(3.7,d/nz-.49);
        const p=(s,t,dx=0)=>roof(x+dx,z+s*span/2,t);
        lids.beam(k.dark,p(-1,-.19),p(1,-.19),.34,.15);
        for(const dx of [-.075,.075])lids.beam(k.glow,p(-.974,-.271,dx),p(.974,-.271,dx),.092,.025);
        const [,y]=p(0,-.48);lampSites.push({x,y,z});
      }
    }
    for(let iz=0;iz<=nz;iz++){
      const z=z0+iz*d/nz;
      lids.beam(k.metal,roof(x0,z,-.1),roof(x1,z,-.1),.16,.22);
      if(hall)lids.beam(k.wood,roof(x0,z,-.242),roof(x1,z,-.242),.22,.117);
    }
    if(hall)for(let x=x0+.2;x<x1;x+=.31)lids.beam(k.wood,roof(x,z0,-.06),roof(x,z1,-.06),.085,.112);
    if(industrial)for(const offset of [.49,.82]){
      lids.beam(offset<.6?k.navy:k.red,roof(x0+offset,z0,-.31),roof(x0+offset,z1,-.31),.142,.145);
      for(let z=z0+.7;z<z1;z+=2.9)lids.beam(k.metal,roof(x0+offset,z,-.08),roof(x0+offset,z,-.43),.058,.072);
    }
  }
  for(const f of layout.floors)floor(f);
  for(const r of layout.roofs){
    const vaulted=['lounge','concourse','security','checkpoint','jetway','turn','link'].includes(r.id);
    lids.polygon(vaulted?k.dark:k.zinc,r.base,down,vaulted?.56:.73);
    lids.polygon(k.zinc,r.top,up);
    for(let i=0;i<4;i++){
      const j=(i+1)%4,a=r.base[i],b=r.base[j];
      lids.polygon(k.metal,[a,b,r.top[j],r.top[i]],[a[2]-b[2],0,b[0]-a[0]]);
    }
  }
  lids.box(k.dark,[21,4.3,82],[64,4.59,86]);
  lids.box(k.navy,[21,4.29,86],[64,4.57,86.12]);
  for(let x=22;x<64;x+=4){
    lids.beam(k.metal,[x,4.19,82],[x,4.19,86],.15,.25);
    lids.beam(k.glow,[x+.37,4.24,82.3],[x+.37,4.24,85.73],.16,.15);
    lampSites.push({x,y:3.9,z:84});
  }

  const kit={T,k,draw,lids,up,down,cube,quad,pad,panel,lampSites};
  const inventory=buildTarmacProps(G,layout,draw,k);
  for(const p of layout.props)if(p.kind==='planter'&&G.visual?.foliage){
    const [x,y,z]=p.position;
    G.visual.foliage.plant(root,'pot',[x,y+.655,z],.91,.43);
  }
  buildTarmacAircraft(G,layout,draw);
  tarmacDressing(G,layout,kit,inventory);
  buildTarmacHorizon(G,layout,draw,k,root);
  tarmacDetails(layout,kit);
  const roof=new T.Group();root.add(roof);
  const a=draw.build(root),b=lids.build(roof);
  root.traverse(o=>{
    if(!o.isMesh)return;
    if([k.glazing,k.mesh,k.glow,k.strip,k.brass,k.vermilion].includes(o.material)||['ymx-print','ymx-spruce','ymx-treeline'].includes(o.material.name))o.castShadow=false;
  });
  return {triangles:a.triangles+b.triangles,staticDraws:a.draws+b.draws,wallBands,lampSites,beaconSites:[],inventory,
    cutaway(active){roof.visible=!active;}};
}

export { buildTarmacArt };
