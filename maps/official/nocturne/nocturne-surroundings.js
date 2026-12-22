import { createNocturneBatches } from '../../shared/nocturne-art.js';

// The old quarter sits on a limestone shelf above a stream. Its silhouette
// continues into inhabited streets, vineyards and hills beyond the play area.
// All coordinates are world metres; none of these meshes enter map collision.
function buildNocturneSurroundings(G, layout, kit) {
  const T=G.THREE, group=new T.Group(), draw=createNocturneBatches(T);
  group.name='nocturne-surrounding-city';G.scene.add(group);
  const {polygon,beam}=draw;
  const extent={min:-144,max:240},streets=[],lots=[],landmarks=[];
  let buildings=0,windows=0,trees=0,bridges=0;
  function hash(x,z,seed=0){
    let h=Math.imul(Math.round(x*41)+599,1597334677)^Math.imul(Math.round(z*31)+193,3812015801)^seed;
    h=Math.imul(h^(h>>>13),2246822519);return((h^(h>>>16))>>>0)/4294967296;
  }
  function ease(a,b,x){const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);}
  const mix=(a,b,t)=>a+(b-a)*t;
  function river(x){
    const excess=x<13?x-13:x>83?x-83:0;
    return {z:77.25+Math.sin(excess*.045)*4.8+excess*.065,
      y:-3.955-Math.max(0,excess)*.009+Math.min(0,-excess)*.001,
      half:3.96+Math.min(2.2,Math.abs(excess)*.015)};
  }
  function grade(x,z){
    const d=Math.max(3-z,z-96,1-x,x-92,0);
    // The garden stands higher than the brook and spawn court. Continue its
    // actual hillside outward; ramping abruptly up from the cellar datum
    // would leave the church perched on an implausible vertical plinth.
    const shelf=ease(0,53,d);
    const shoulder=-5.15+Math.max(6.55*(1-ease(5,18,z)),3.95*ease(83,95,z),
      2.55*(1-ease(-2,9,x)),2.75*ease(83,96,x));
    const hills=1.8+4.1*Math.sin(x*.023+z*.013)+2.7*Math.cos(z*.042-x*.013)
      +11*Math.exp(-((x-49)**2+(z+47)**2)/2500)+9*Math.exp(-((x-159)**2+(z-43)**2)/3400);
    const ground=mix(shoulder,hills,shelf);
    const channel=river(x), bank=Math.abs(z-channel.z);
    return mix(channel.y-.81,ground,ease(channel.half-1.2,channel.half+6.7,bank));
  }
  // A shared indexed height field remains underneath the entire playable slab,
  // meets its cliff faces, and slopes up into the terraced neighbourhoods.
  const divisions=112,positions=[],uv=[],colors=[],indices=[];
  for(let j=0;j<=divisions;j++)for(let i=0;i<=divisions;i++){
    const x=mix(extent.min,extent.max,i/divisions),z=mix(extent.min,extent.max,j/divisions),y=grade(x,z);
    const hedge=.5+.5*Math.sin(.102*x+.067*z+.8*Math.sin(.113*z));
    const shade=.63+.16*hedge+.12*hash(x,z,983);
    positions.push(x,y,z);uv.push(x,z);colors.push(shade*.75,shade*.93,shade*.68);
    if(i&&j){const a=j*(divisions+1)+i,b=a-divisions-1;indices.push(b-1,a-1,b,b,a-1,a);}
  }
  const terrain=new T.BufferGeometry();terrain.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  terrain.setAttribute('uv',new T.Float32BufferAttribute(uv,2));terrain.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  terrain.setIndex(indices);terrain.computeVertexNormals();terrain.computeBoundingSphere();
  const groundMesh=new T.Mesh(terrain,kit.gravel);groundMesh.name='provence-continuous-terrain';group.add(groundMesh);

  function riverEdge(x,side){
    const r=river(x),waviness=.48*Math.sin(x*.36+side)+.26*Math.cos(x*.76-side);
    return [x,r.y,r.z+side*(r.half+waviness)];
  }
  for(const [lo,hi] of [[extent.min,13],[83,extent.max]]){
    for(let x=lo;x<hi;x+=3){
      const end=Math.min(hi,x+3),a=riverEdge(x,-1),b=riverEdge(end,-1),c=riverEdge(end,1),d=riverEdge(x,1);
      polygon(kit.water,[a,b,c,d],[0,1,0]);
      for(const side of [-1,1]){
        const p=riverEdge(x,side),q=riverEdge(end,side);
        const outer=r=>[r[0],Math.max(grade(r[0],r[2]+side*2.3),r[1]+.24),r[2]+side*2.3];
        polygon(kit.gravel,[[p[0],p[1]-.07,p[2]],[q[0],q[1]-.07,q[2]],outer(q),outer(p)],[0,1,0],.76);
      }
    }
  }
  // The outer blocks follow linked streets. Each coordinate frame uses a road
  // tangent so facades turn with the lane. Windows/balconies face the street.
  function street(axis,offset,start,end,width,phase,bend){
    function sample(s) {
      const value=offset+bend*(Math.sin(s*.028+phase)+.36*Math.sin(s*.056-phase));
      return axis==='x'?[s,value]:[value,s];
    }
    const road={axis,width,sample,start,end};streets.push(road);return road;
  }
  for(const [offset,phase] of [[-5,.3],[-25,1.7],[-48,.6],[103,.8],[124,2.1],[148,2.6]])
    street('x',offset,-56,151,offset===-5||offset===103?5.4:4.35,phase,1.9);
  for(const [offset,phase] of [[-6,.55],[-27,1.76],[-50,.87],[99.8,2.0],[121,1.1],[144,2.3]])
    street('z',offset,-54,153,offset===99.8||offset===-6?5.2:4.0,phase,2.15);
  function roadGrade(x,z) {
    const stream=river(x);
    return Math.max(grade(x,z),stream.y+2.03-3.7*ease(stream.half+2,stream.half+9,Math.abs(z-stream.z)));
  }
  function ribbon(road,s,side){
    const p=road.sample(s),next=road.sample(s+.15);
    const dx=next[0]-p[0],dz=next[1]-p[1],len=Math.hypot(dx,dz);
    const x=p[0]-dz/len*side,z=p[1]+dx/len*side;
    return [x,roadGrade(x,z)+.085,z];
  }
  for(const road of streets) {
    for(let s=road.start;s<road.end;s+=3.25) {
      const r=road.width/2,t=Math.min(road.end,s+3.25);
      polygon(kit.cobble,[ribbon(road,s,-r),ribbon(road,s,r),ribbon(road,t,r),ribbon(road,t,-r)],[0,1,0],.85);
      for(const sign of [-1,1])polygon(kit.gravel,[ribbon(road,s,sign*r),ribbon(road,s,sign*(r+.5)),ribbon(road,t,sign*(r+.5)),ribbon(road,t,sign*r)],[0,1,0],.96);
    }
    if(road.axis!=='z')continue;
    const x=road.sample(77)[0],stream=river(x),z=stream.z,top=roadGrade(x,z),half=stream.half+2.6,width=road.width;
    for(const sign of [-1,1]){
      const edge=x+sign*(width/2-.12),thick=.34;
      draw.box(kit.limestone,[edge-thick/2,top-.15,z-half],[edge+thick/2,top+.59,z+half],.91);
      draw.box(kit.darkStone,[edge-thick/2-.04,top+.55,z-half-.04],[edge+thick/2+.04,top+.67,z+half+.04],.91);
      // Ring stones and spandrels of the arch remain visible from the brook.
      const point=(t,high)=>[edge+sign*.177,high, z+Math.cos(t)*half];
      for(let k=0;k<13;k++){
        const a=k*Math.PI/13,b=(k+1)*Math.PI/13;
        const ya=stream.y+.22+1.46*Math.sin(a),yb=stream.y+.22+1.46*Math.sin(b);
        polygon(kit.limestone,[point(a,ya),point(b,yb),point(b,top),point(a,top)],[sign,0,0],k%2?.90:.81);
      }
    }
    bridges++;
  }

  const play=layout.boxes.filter(b=>b.render!==false&&!b.id.startsWith('perimeter-'));
  function rect(x,z,w,d,yaw) {
    const co=Math.cos(yaw),si=Math.sin(yaw),axes=[[co,si],[-si,co]];
    return {x,z,w:w*.5,d:d*.5,yaw,axes};
  }
  function overlaps(a,b,gap=.18) {
    const project=(r,n)=>r.w*Math.abs(n[0]*r.axes[0][0]+n[1]*r.axes[0][1])+r.d*Math.abs(n[0]*r.axes[1][0]+n[1]*r.axes[1][1]);
    return [...a.axes,...b.axes].every(n=>Math.abs((a.x-b.x)*n[0]+(a.z-b.z)*n[1])<project(a,n)+project(b,n)+gap);
  }
  function clearance(lot) {
    const edge=Math.abs(lot.axes[0][1])*lot.w+Math.abs(lot.axes[1][1])*lot.d;
    if(Math.abs(lot.z-river(lot.x).z)<river(lot.x).half+edge+1.7)return false;
    if(lots.some(other=>overlaps(lot,other))) return false;
    if(play.some(b=>overlaps(lot,rect((b.min[0]+b.max[0])/2,(b.min[2]+b.max[2])/2,b.max[0]-b.min[0],b.max[2]-b.min[2],0),1.7))) return false;
    // At junctions reserve the crossing lane, including pavement to the door.
    for(const road of streets){
      const s=road.axis==='x'?lot.x:lot.z;
      if(s<road.start-1||s>road.end+1)continue;
      const p=road.sample(s),n=road.axis==='x'?[0,1]:[1,0];
      const radius=Math.abs(lot.axes[0][0]*n[0]+lot.axes[0][1]*n[1])*lot.w+Math.abs(lot.axes[1][0]*n[0]+lot.axes[1][1]*n[1])*lot.d;
      if(Math.abs(road.axis==='x'?lot.z-p[1]:lot.x-p[0])<radius+road.width*.44)return false;
    }
    return true;
  }
  const tints=[kit.plaster,kit.limestone];
  for(const [name,color] of [['ochre',0xd2b294],['sage',0xb6c2ae]]){
    const mat=kit.plaster.clone();mat.name='nocturne-district-'+name;mat.color.multiply(new T.Color(color));tints.push(mat);
  }
  function space(lot){
    return (u,y,v)=>[lot.x+u*lot.axes[0][0]+v*lot.axes[1][0],y,lot.z+u*lot.axes[0][1]+v*lot.axes[1][1]];
  }
  function structure(lot,base,storeys,palette,flags={}){
    const p=space(lot),w=lot.w,d=lot.d,facade=tints[palette],eave=base+storeys*2.8+.29;
    const peak=eave+Math.min(2.9,d*.57),shade=.86+.13*hash(lot.x,lot.z,7);
    const hip=!flags.church&&w>3.25&&hash(lot.x,lot.z,521)>.59?Math.min(w*.40,d*.62):0;
    const facadePoint=(t,y,alongX,sign,push)=>alongX?p(t,y,sign*(d+push)):p(sign*(w+push),y,t);
    const faceNormal=(alongX,sign)=>[lot.axes[alongX?1:0][0]*sign,0,lot.axes[alongX?1:0][1]*sign];
    function panel(mat,l,r,b,t,along,sign,out,tone=1){
      polygon(mat,[facadePoint(l,b,along,sign,out),facadePoint(r,b,along,sign,out),
        facadePoint(r,t,along,sign,out),facadePoint(l,t,along,sign,out)],faceNormal(along,sign),tone);
    }
    const corners=[p(-w,0,-d),p(w,0,-d),p(w,0,d),p(-w,0,d)];
    const bottom=Math.min(...corners.map(([x,,z])=>grade(x,z)))-.35;
    for(const along of [true,false])for(const sign of [-1,1]){
      const length=along?w:d, side=lot.axes[along?1:0];
      panel(facade,-length,length,bottom,eave,along,sign,0,shade);
      const p0=facadePoint(-length,0,along,sign,.026),p1=facadePoint(length,0,along,sign,.026);
      const lo0=grade(p0[0],p0[2]),lo1=grade(p1[0],p1[2]);
      polygon(kit.darkStone,[[p0[0],lo0,p0[2]],[p1[0],lo1,p1[2]],[p1[0],lo1+.35,p1[2]],
        [p0[0],lo0+.35,p0[2]]],faceNormal(along,sign),.82);
      panel(kit.limestone,-length-.04,length+.04,eave-.24,eave-.09,along,sign,.075,.89);
      const bays=Math.max(1,Math.round(2*length/3.1));
      for(let floor=0;floor<storeys;floor++)for(let j=0;j<bays;j++){
        const u=2*length*(j+.5)/bays-length;
        if(flags.church) continue;
        const threshold=floor===0&&j===Math.floor(bays/2)&&along&&sign===1;
        const y=base+floor*2.8+(threshold?.12:.70),h=threshold?2:1.38;
        const lit=hash(lot.x+u+floor,lot.z+j,sign*897+17)>.77;
        panel(kit.limestone,u-.55,u+.55,y-.055,y+h+.075,along,sign,.026,.92);
        panel(threshold?kit.wood:lit?kit.windowLit:kit.glass,u-.445,u+.445,y,y+h,along,sign,.046,.9);
        if(threshold){panel(kit.wood,u-.58,u+.58,y+h+.09,y+h+.21,along,sign,.16,.9);continue;}
        // Two painted shutters, a limestone sill and a central muntin read at
        // balcony distance while costing just one quad per element.
        for(const k of [-1,1]){
          const a=u+k*.68; panel(kit.shutter,a-.15,a+.15,y,y+h,along,sign,.07,.63+.26*hash(lot.x,u+j,789));
        }
        panel(kit.wood,u-.025,u+.025,y,y+h,along,sign,.055);
        panel(kit.limestone,u-.62,u+.62,y-.10,y-.025,along,sign,.13,.9);
        windows++;
      }
      if(!along&&!hip)polygon(facade,[p(sign*w,eave,-d),p(sign*w,eave,d),p(sign*w,peak,0)],
        [side[0]*sign,0,side[1]*sign],shade);
      if(!along&&hip){
        polygon(kit.terracotta,[p(sign*(w+.25),eave,-d-.34),p(sign*(w+.25),eave,d+.34),p(sign*(w+.25-hip),peak,0)],
          [side[0]*sign,.6,side[1]*sign],shade,[[0,0],[2*d+.68,0],[d+.34,peak-eave]]);
      }
    }
    for(const sign of [-1,1]){
      const v=sign*(d+.34),slope=Math.hypot(d+.34,peak-eave);
      polygon(kit.terracotta,[p(-w-.25,eave,v),p(w+.25,eave,v),p(w+.25-hip,peak,0),p(-w-.25+hip,peak,0)],[0,1,0],shade,
        [[0,0],[2*w+.5,0],[2*w+.5,slope],[0,slope]]);
      beam(kit.wood,p(-w-.25,eave-.04,v),p(w+.25,eave-.04,v),.12,.12);
    }
    beam(kit.tileEdge,p(-w-.28+hip,peak+.015,0),p(w+.28-hip,peak+.015,0),.18,.15);
    if(!flags.church&&hash(lot.x,lot.z,272)>.70) {
      const by=base+2.8,depth=.82,balcony=w*.56;
      polygon(kit.limestone,[p(-balcony,by,d-.02),p(balcony,by,d-.02),p(balcony,by,d+depth),p(-balcony,by,d+depth)],[0,1,0]);
      beam(kit.iron,p(-balcony,by+.83,d+depth),p(balcony,by+.83,d+depth),.064);
      for(let i=0;i<=5;i++){const u=(i/5*2-1)*balcony;beam(kit.iron,p(u,by,d+depth),p(u,by+.83,d+depth),.036);}
    }
    if(flags.church){
      const wall=(along,sign,u,h)=>facadePoint(u,h,along,sign,.07),gothic=kit.darkStone;
      function roundWindow(u,y,half,h,along,sign,lit){
        const n=faceNormal(along,sign),rim=[],pane=[];
        for(let i=0;i<=10;i++){
          const a=i*Math.PI/10;
          rim.push(wall(along,sign,u+(half+.13)*Math.cos(a),y+h+(half+.13)*Math.sin(a)));
          const q=facadePoint(u+half*Math.cos(a),y+h+half*Math.sin(a),along,sign,.083);pane.push(q);
        }
        rim.push(wall(along,sign,u-half-.13,y-.10),wall(along,sign,u+half+.13,y-.10));
        pane.push(facadePoint(u-half,y,along,sign,.083),facadePoint(u+half,y,along,sign,.083));
        polygon(gothic,rim,n);polygon(lit?kit.windowLit:kit.glass,pane,n,.82);
        panel(kit.wood,u-.045,u+.045,y,y+h+.8*half,along,sign,.103);
        panel(kit.wood,u-half,u+half,y+h*.76,y+h*.76+.075,along,sign,.103);
      }
      for(const sign of [-1,1])for(const u of [-5.8,-1.9,1.9,5.8])roundWindow(u,base+4.5,.52,1.45,true,sign,u===-1.9||u===5.8);
      roundWindow(0,base+.19,.92,2.1,false,1,false);
      // An oculus of pale limestone and amber glass faces the eastern lane.
      for(const [r,out,mat] of [[1.10,.09,kit.darkStone],[.84,.11,kit.windowLit]]){
        const circle=[];for(let i=0;i<20;i++){const a=i*Math.PI/10;circle.push(facadePoint(r*Math.cos(a),base+6.4+r*Math.sin(a),false,1,out));}
        polygon(mat,circle,faceNormal(false,1));
      }
      for(const u of [-6.8,-3.4,0,3.4,6.8])for(const sign of [-1,1]){
        const a=p(u,base-.2,sign*(d+.3)),b=p(u,base+5.35,sign*(d+.05));beam(kit.limestone,a,b,.50,.51);
      }
    }
    if(hash(lot.x,lot.z,199)>.36){
      const [x,,z]=p(w*.51,0,-d*.19),cy=peak-.48;
      draw.box(kit.limestone,[x-.30,cy-.28,z-.28],[x+.30,cy+.78,z+.28],.94);
      draw.box(kit.tileEdge,[x-.36,cy+.76,z-.34],[x+.36,cy+.9,z+.34]);
    }
    buildings++;
  }
  // Rows of shops front the nearer public lanes. Small glazed lanterns and a
  // diffuse baked pool at their feet carry the village's night lighting out
  // into the blocks without adding a point light or a shadow pass per house.
  const glowCanvas=document.createElement('canvas');glowCanvas.width=glowCanvas.height=128;
  const ink=glowCanvas.getContext('2d'),gradient=ink.createRadialGradient(64,64,0,64,64,63);
  gradient.addColorStop(0,'rgba(255,166,81,.46)');gradient.addColorStop(.33,'rgba(246,140,60,.28)');
  gradient.addColorStop(.72,'rgba(230,117,44,.095)');gradient.addColorStop(1,'rgba(221,111,43,0)');
  ink.fillStyle=gradient;ink.fillRect(0,0,128,128);
  const glowTex=new T.CanvasTexture(glowCanvas);glowTex.colorSpace=T.SRGBColorSpace;
  const glow=new T.MeshBasicMaterial({name:'nocturne-district-lamp-pool',map:glowTex,transparent:true,
    blending:T.AdditiveBlending,side:T.DoubleSide,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
  const awning=kit.terracotta.clone();awning.name='nocturne-striped-linen';awning.map=null;awning.color.set(0xab6348);awning.roughness=.97;
  function districtLamp(x,y,z) {
    draw.box(kit.darkStone,[x-.14,y,z-.14],[x+.14,y+.22,z+.14]);
    beam(kit.iron,[x,y+.2,z],[x,y+2.79,z],.08);
    draw.box(kit.iron,[x-.17,y+2.72,z-.17],[x+.17,y+2.82,z+.17]);
    draw.box(kit.lantern,[x-.105,y+2.82,z-.105],[x+.105,y+3.14,z+.105]);
    draw.box(kit.iron,[x-.18,y+3.14,z-.18],[x+.18,y+3.21,z+.18]);beam(kit.iron,[x,y+3.2,z],[x,y+3.4,z],.055);
    const uv=[[0,0],[1,0],[1,1],[0,1]];
    const ground=[[-2,-2],[2,-2],[2,2],[-2,2]].map(([dx,dz])=>[x+dx,Math.max(grade(x+dx,z+dz),y-.3)+.12,z+dz]);
    polygon(glow,ground,[0,1,0],1,uv);
  }
  function frontage(lot,base){
    const p=space(lot),w=lot.w,d=lot.d,n=[lot.axes[1][0],0,lot.axes[1][1]];
    const from=-w+.48, to=Math.min(w-.46,from+2.65),h=base+2.38;
    if(hash(lot.x,lot.z,711)>.51){
      for(let i=0;i<7;i++){
        const a=mix(from,to,i/7),b=mix(from,to,(i+1)/7),mat=i%2?kit.plaster:awning;
        polygon(mat,[p(a,h,d+.07),p(b,h,d+.07),p(b,h-.27,d+.86),p(a,h-.27,d+.86)],[0,1,0]);
        polygon(mat,[p(a,h-.27,d+.86),p(b,h-.27,d+.86),p(b,h-.42,d+.86),p(a,h-.42,d+.86)],n);
      }
    }
    const u=w-.61,bracket=p(u,base+2.28,d+.26),[x,bh,z]=bracket;
    beam(kit.iron,p(u,base+2.69,d),p(u,base+2.69,d+.26),.048);
    draw.box(kit.lantern,[x-.11,bh,z-.11],[x+.11,bh+.29,z+.11]);
    for(const y of [bh-.04,bh+.28])draw.box(kit.iron,[x-.15,y,z-.15],[x+.15,y+.045,z+.15]);
    polygon(glow,[p(u-1.4,base+.03,d+.032),p(u+1.4,base+.03,d+.032),p(u+1.4,base+3.83,d+.032),p(u-1.4,base+3.83,d+.032)],
      n,1,[[0,0],[1,0],[1,1],[0,1]]);
  }
  // The southern postern joins the extraction court to the street at the
  // base of the retaining wall. Its closed timber leaves keep the playable
  // boundary unambiguous. Both landings and every stair meet real terrain.
  const gateX=50,gateZ=95.32,roadZ=streets.find(r=>r.axis==='x'&&r.sample(50)[1]>96).sample(50)[1];
  const gateTop=.08, roadTop=roadGrade(gateX,roadZ-2.5)+.13,landingZ=97.7,footZ=roadZ-2.5;
  const stairWidth=4.2,tiers=Math.max(2,Math.ceil((gateTop-roadTop)/.16));
  lots.push(rect(gateX,(gateZ+roadZ)/2,stairWidth+2,roadZ-gateZ+1.3,0));
  function stair(loZ,hiZ,h,width){
    draw.box(kit.limestone,[gateX-width/2,Math.min(grade(gateX,loZ),grade(gateX,hiZ),h)-.19,loZ],[gateX+width/2,h,hiZ],.91);
  }
  stair(gateZ-.36,landingZ,gateTop,stairWidth+.35);
  for(let k=0;k<tiers;k++){
    const a=mix(landingZ,footZ,k/tiers),b=mix(landingZ,footZ,(k+1)/tiers),h=mix(gateTop,roadTop,(k+1)/tiers);
    stair(a,b,h,stairWidth);
    for(const sign of [-1,1]){
      const x=gateX+sign*(stairWidth/2+.18);
      draw.box(kit.limestone,[x-.16,h-.4,a-.035],[x+.16,h+.39,b+.035]);
    }
  }
  for(const sign of [-1,1]){
    const x=gateX+sign*1.67;
    draw.box(kit.limestone,[x-.28,-.12,gateZ-.32],[x+.28,2.48,gateZ+.28]);
    draw.box(kit.limestone,[x-.35,2.46,gateZ-.41],[x+.35,2.62,gateZ+.33]);
    const l=gateX+(sign<0?-1.42:.02),r=gateX+(sign<0?-.02:1.42);
    draw.box(kit.wood,[l,.04,gateZ-.03],[r,2.05,gateZ+.11],.77);
    for(const h of [.54,1.59])draw.box(kit.iron,[l+.04,h,gateZ+.115],[r-.04,h+.067,gateZ+.15]);
    districtLamp(gateX+sign*2.04,gateTop,97.06);
  }
  // Low plant beds, rather than a bare rectangular foundation, tie either
  // side of the gate into the old street and a winding path along the wall.
  for(const sign of [-1,1]){
    for(let k=0;k<8;k++){
      const a=gateX+sign*(2.7+k*1.48),b=a+sign*1.48;
      const edge=x=>98.1+.74*Math.sin(x*.43);
      const p=x=>[x,.05-.44*(k/8),95.5],q=x=>[x,grade(x,edge(x))+.035,edge(x)];
      polygon(kit.gravel,[p(a),p(b),q(b),q(a)],[0,1,0],.81);
      if(k%2===1)cypress((a+b)/2,(p(a)[1]+q(a)[1])*.5,(95.5+edge(a))*.5,1.52+1.3*hash(a,k),.40);
    }
  }
  // Deliberate landmarks break the ridge silhouette. The nave and square
  // Provençal campanile sit above the manor; the mill marks the river bend.
  const church=rect(50,-14.7,17,8, .025);
  const churchBase=grade(church.x,church.z)+.11;lots.push(church);structure(church,churchBase,3,1,{church:true});
  const steeple=rect(41.6,-14.5,4.6,4.6,0);lots.push(steeple);
  function tower(x,z,y){
    const top=y+14.8;
    draw.box(kit.limestone,[x-2.1,y-.5,z-2.1],[x+2.1,top,z+2.1]);
    for(const [e,w,h] of [[3.7,4.4,.14],[9.8,4.4,.19],[14.68,4.8,.32],[18.54,4.9,.34]])
      draw.box(kit.limestone,[x-w/2,y+e,z-w/2],[x+w/2,y+e+h,z+w/2],.9);
    for(const dx of [-1.69,1.69])for(const dz of [-1.69,1.69])
      draw.box(kit.limestone,[x+dx-.31,top,z+dz-.31],[x+dx+.31,y+18.7,z+dz+.31]);
    for(const side of [-1,1]){
      for(const axis of [0,2]){
        const p=(u,h)=>axis===0?[x+side*2.13,h,z+u]:[x+u,h,z+side*2.13],n=axis===0?[side,0,0]:[0,0,side];
        const disc=(radius,out,mat)=>{
          const circle=[];for(let i=0;i<24;i++){const a=i*Math.PI/12,q=p(radius*Math.cos(a),top-1.91+radius*Math.sin(a));q[axis]+=side*out;circle.push(q);}
          polygon(mat,circle,n);
        };
        disc(1.15,0,kit.wood);disc(.99,.012,kit.windowLit);
        beam(kit.iron,p(0,top-1.91),p(-.58,top-1.47),.085);beam(kit.iron,p(0,top-1.91),p(.20,top-1.15),.06);
        for(let k=0;k<13;k++){
          const a=k*Math.PI/13,b=(k+1)*Math.PI/13;
          const curve=t=>p(1.48*Math.cos(t),y+16.85+.99*Math.sin(t));
          polygon(kit.limestone,[curve(a),curve(b),p(1.48*Math.cos(b),y+18.63),p(1.48*Math.cos(a),y+18.63)],n,.84+.1*(k%2));
        }
      }
    }
    // Open iron bell cage and finial, a local silhouette even in heavy fog.
    const base=y+18.86,cap=[x,base+3.8,z];
    for(const dx of [-1.66,1.66])for(const dz of [-1.66,1.66]){
      beam(kit.iron,[x+dx,base,z+dz],[x+dx*.83,base+1.72,z+dz*.83],.12);
      beam(kit.iron,[x+dx*.83,base+1.72,z+dz*.83],cap,.11);
    }
    draw.box(kit.iron,[x-.06,base+3.65,z-.06],[x+.06,base+4.55,z+.06]);
    beam(kit.iron,[x-.42,base+4.23,z],[x+.42,base+4.23,z],.075);
    landmarks.push({id:'saint-roch-campanile',position:[x,base+4.55,z]});
  }
  tower(steeple.x,steeple.z,churchBase);
  const mill=rect(-14.4,68.1,10.7,7.9,-.09);lots.push(mill);
  const millY=grade(mill.x,mill.z)+.16;structure(mill,millY,2,1);
  const wheelX=mill.x+.8,wheelZ=mill.z+mill.d+.92,wheelY=river(wheelX).y+2.15,r=2.44;
  for(const d of [-.32,.32])for(let i=0;i<24;i++){
    const a=i*Math.PI/12,b=(i+1)*Math.PI/12;
    const p=(t,s=r)=>[wheelX+Math.cos(t)*s,wheelY+Math.sin(t)*s,wheelZ+d];
    beam(kit.wood,p(a),p(b),.17,.16);
    if(i%2===0)beam(kit.wood,p(a,0),p(a),.12,.12);
    if(d>0)beam(kit.wood,[p(a)[0],p(a)[1],wheelZ-.47],[p(a)[0],p(a)[1],wheelZ+.47],.26,.11);
  }
  landmarks.push({id:'moulin-du-ruisseau',position:[wheelX,wheelY,wheelZ]});
  for(const road of streets)for(const side of [-1,1]){
    for(let s=road.start+1.1;s<road.end-5;){
      const w=5.2+3.95*hash(s,road.start+side,711),d=5.1+2.6*hash(s,road.end-side,181);
      const station=s+w/2;
      const a=road.sample(station),b=road.sample(station+.18),dir=Math.atan2(b[1]-a[1],b[0]-a[0]);
      const offset=side*(road.width/2+1.24+d*.5+hash(s,side,771)*.45);
      const x=a[0]-Math.sin(dir)*offset,z=a[1]+Math.cos(dir)*offset;
      const lot=rect(x,z,w,d,side<0?dir:dir+Math.PI);
      if(clearance(lot)){
        const front=space(lot)(0,0,lot.d);
        const y=grade(front[0],front[2])+.12;
        const floors=2+Number(hash(x,z,321)>.65);
        structure(lot,y,floors,Math.floor(hash(x,z,355)*4));lots.push(lot);
        if(x>-35&&x<120&&z>-30&&z<126&&hash(x,z,455)>.52)frontage(lot,y);
      }
      s+=w+.52+hash(s,road.end,737)*.8;
    }
  }

  // Low-poly cypresses and groves fill uncultivated strips and courtyards
  // beyond the building lots. They use a tapered, uneven crown instead of a
  // crossed billboard, so their profile holds up from the upper galleries.
  function cypress(x,y,z,h,r){
    const stages=[[.07,.16],[.25,.84],[.54,1],[.76,.71],[.93,.25],[1,.018]];
    const ring=(j,k)=>{
      const [t,w]=stages[j],a=(k+.23*j)*Math.PI/4;
      return [x+r*w*Math.cos(a),y+h*t,z+r*w*Math.sin(a)];
    };
    for(let j=1;j<stages.length;j++)for(let k=0;k<8;k++){
      const a=(k+.5)*Math.PI/4;
      polygon(kit.foliage,[ring(j-1,k),ring(j-1,k+1),ring(j,k+1),ring(j,k)],[Math.cos(a),.12,Math.sin(a)],
        .66+.27*hash(x+j,k,919));
    }
    trees++;
  }
  for(let x=-60;x<161;x+=5.9)for(let z=-58;z<157;z+=6.1){
    const px=x+2.7*hash(x,z,737),pz=z+2.9*hash(x,z,119);
    if(px>-1&&px<94&&pz>2&&pz<97)continue;
    if(hash(x,z,719)>.49||!clearance(rect(px,pz,1.75,1.75,0)))continue;
    cypress(px,grade(px,pz),pz,3.7+4.1*hash(x,z,971),.58+.40*hash(x,z,149));
  }
  for(const road of streets){
    if((road.axis==='x'?Math.abs(road.sample(45)[1]-48):Math.abs(road.sample(45)[0]-49))>68)continue;
    for(let station=-15;station<117;station+=19.5){
      const p=ribbon(road,station,road.width/2+.38);
      if(p[0]>1&&p[0]<93&&p[2]>3&&p[2]<97) continue;
      if(Math.abs(p[2]-river(p[0]).z)<6) continue;
      districtLamp(p[0],p[1],p[2]);
    }
  }
  const packed=draw.build(group);
  for(const mesh of group.children){mesh.castShadow=false;mesh.receiveShadow=false;}
  const stats={buildings,windows,trees,bridges,landmarks,draws:packed.draws+1,triangles:packed.triangles+indices.length/3};
  group.userData.nocturneDistrict=stats;
  return {root:group,stats};
}

export { buildNocturneSurroundings };
