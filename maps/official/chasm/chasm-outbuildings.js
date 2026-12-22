import { createChasmMesher } from '../../shared/chasm-art.js';

// Two inhabited ledges beyond the courtyard walls. They use the monastery's
// material bank and have no gameplay brushes. All dimensions below are metres.
function createChasmOutbuildings(G, kit) {
  const T=G.THREE, root=new T.Group();
  root.name='chasm-outbuildings';
  const stats={staticDraws:0,triangles:0};

  function ledge(name,x,z,facesEast,yaw) {
    const group=new T.Group(),draw=createChasmMesher(T,kit);
    group.name=name;
    // Turn each spur about its own foundation. A player can see a side return
    // and the depth of the porch from both the bridge and the inner courtyards.
    group.rotation.y=yaw;
    group.position.set(x-x*Math.cos(yaw)-z*Math.sin(yaw),0,z+x*Math.sin(yaw)-z*Math.cos(yaw));
    root.add(group);
    // Local +v faces the player. Both facades use cardinal stone courses.
    const point=([u,y,v])=>facesEast?[x+v,y,z-u]:[x+u,y,z+v];
    const normal=([u,y,v])=>facesEast?[v,y,-u]:[u,y,v];
    const face=(mat,points,hint,shade=1)=>draw.face(mat,points.map(point),normal(hint),shade);
    const beam=(mat,a,b,r,d=r)=>draw.beam(mat,point(a),point(b),r,d);
    function box(mat,u0,y0,v0,u1,y1,v1,opts) {
      const a=point([u0,y0,v0]),b=point([u1,y1,v1]);
      draw.box(mat,Math.min(a[0],b[0]),y0,Math.min(a[2],b[2]),
        Math.max(a[0],b[0]),y1,Math.max(a[2],b[2]),opts);
    }
    function finish() {
      const built=draw.build(group);
      stats.staticDraws+=built.staticDraws;
      stats.triangles+=built.triangles;
    }
    return {face,beam,box,finish};
  }

  // An irregular snow-covered spur extends back into the mountain skirt.
  // Joint-bounded buttresses broaden into a buried toe below the valley.
  function spur(d,width,top,phase) {
    const rows=[
      [6.2,.12,-2.3,-.4],[4.9,.69,-.55,-.14],[1.3,.94,-.14,-.03],
      [-5.2,1,.05,0],[-11.7,.96,.45,.07],[-18.2,.69,1.03,.19],
      [-27,.67,-.25,.34],[-43,.48,-2.8,.60],[-60,.8,-4.4,.82],[-77,1.12,-8,1.35]
    ];
    const fractions=[-1,-.84,-.70,-.51,-.33,-.16,0,.18,.36,.55,.74,.87,1];
    const grid=rows.map(([v,rise,dy,shift],j)=>fractions.map((s,i)=>{
      const grain=Math.sin(phase+i*1.91+j*2.52);
      return [width*(shift+s*rise)+grain*.58,top+dy-.62*s*s+grain*.23,
        v+.87*Math.cos(phase+i*2.2+j*.64)];
    }));
    for(let j=1;j<grid.length;j++) {
      for(let i=1;i<fractions.length;i++) {
        const a=grid[j-1][i-1],b=grid[j-1][i],c=grid[j][i],e=grid[j][i-1];
        const cap=(i===1||i===fractions.length-1)&&((j+2*i)%4===1)?kit.cliffRock:kit.snow;
        d.face(cap,[a,b,e],[0,1,0],.89+.06*Math.cos(i+j));
        d.face(cap,[b,c,e],[0,1,0],.90+.04*Math.cos(i-j*.6));
      }
    }
    const perimeter=[...grid[0],...grid.slice(1).map(row=>row.at(-1)),
      ...grid.at(-1).slice(0,-1).reverse(),...grid.slice(1,-1).reverse().map(row=>row[0])];
    const sections=perimeter.map(([u,y,v],i)=>{
      const spread=Math.max(-1,Math.min(1,(u-width*.11)/width));
      const fore=Math.max(0,Math.min(1,(v+11)/16));
      const split=.5+.5*Math.sin(u*.29+v*.31+phase),fault=Math.cos(u*.21-v*.19);
      return [[u,y,v],[u+.24*spread,y-.40,v+.25*fore],
        [u+spread*(2.8+split*2.5),y-4.6-split*4,v+fore*(2.2+split)],
        [u+spread*(3.8+split*2.7),y-5.1-split*4,v+fore*(3.8+split)],
        [u+spread*(4.4+fault*1.9),y-12.8-split*8,v+fore*(3.8+fault)],
        [u+spread*(10+split*5),y-26.8-split*4,v+fore*(9+split*2.5)],
        [u+spread*18,-60,v+fore*16]];
    });
    sections.forEach((a,i)=>{
      const b=sections[(i+1)%sections.length],h=[a[0][2]-b[0][2],.01,b[0][0]-a[0][0]];
      for(let j=1;j<a.length;j++) {
        const mat=j===1||(j===3&&i%7===2)?kit.snow:kit.cliffRock;
        const tint=.82+.12*Math.sin(i*2.1+j*.9);
        d.face(mat,[a[j-1],a[j],b[j]],h,tint);
        d.face(mat,[a[j-1],b[j],b[j-1]],h,tint+.035);
      }
    });
  }

  // Openings are cut out of the facade. Deep jambs, inner lattice and
  // furniture on the back wall remain visible from oblique approaches.
  function room(d,{mid,front,base,width,depth,height,windows,door,pitch,white}) {
    const left=mid-width/2,right=mid+width/2,back=front-depth,top=base+height;
    const wall=white?kit.paper:kit.stone;
    d.box(kit.stone,left-.2,base-3.0,back-.14,right+.2,base,front+.22);
    d.box(kit.timber,left,base,back,right,base+.16,front);
    const sideV=front-depth*.55,paneLo=base+1.30,paneHi=base+2.67;
    for(const [a,b,side] of [[left,left+.43,-1],[right-.43,right,1]]) {
      const exterior=side<0?a:b,middle=(a+b)/2;
      d.box(wall,a,base,back,b,top,sideV-.73);
      d.box(wall,a,base,sideV+.73,b,top,front);
      d.box(wall,a,base,sideV-.73,b,paneLo,sideV+.73);
      d.box(wall,a,paneHi,sideV-.73,b,top,sideV+.73);
      d.box(kit.timber,a-.12,paneLo-.12,sideV-.84,b+.12,paneLo,sideV+.84,{top:kit.snow});
      d.box(kit.timber,a-.07,paneHi,sideV-.81,b+.07,paneHi+.13,sideV+.81);
      d.box(kit.paper,middle-.035,paneLo,sideV-.72,middle+.035,paneHi,sideV+.72,{shade:.38});
      for(const v of [sideV-.66,sideV,sideV+.66])
        d.box(kit.timber,exterior-.05,paneLo,v-.045,exterior+.05,paneHi,v+.045);
      d.box(kit.timber,exterior-.055,paneLo+.64,sideV-.69,exterior+.055,paneLo+.74,sideV+.69);
    }
    d.box(kit.timber,left+.4,base,back,right-.4,top,back+.32,{shade:.61});
    const holes=[...windows.map(([u,lit])=>({u:mid+u,w:1.65,sill:1.22,h:1.55,lit})),
      {u:mid+door,w:1.42,sill:.14,h:2.55,door:true}].sort((a,b)=>a.u-b.u);
    let last=left+.43;
    for(const hole of holes) {
      const a=hole.u-hole.w/2,b=hole.u+hole.w/2,y=base+hole.sill,lintel=y+hole.h;
      d.box(wall,last,base,front-.52,a,top,front);
      d.box(wall,a,base,front-.52,b,y,front);
      d.box(wall,a,lintel,front-.52,b,top,front);
      d.box(kit.timber,a-.10,y-.14,front-.46,b+.10,y,front+.18,{top:hole.door?kit.timber:kit.snow});
      d.box(kit.timber,a-.1,lintel,front-.44,b+.10,lintel+.21,front+.11);
      d.box(kit.timber,a-.04,y,front-.46,a+.10,lintel,front+.04);
      d.box(kit.timber,b-.10,y,front-.46,b+.04,lintel,front+.04);
      if(hole.door) {
        // Half-open, with a work bench visible behind the door.
        d.beam(kit.timber,[a+.09,base+1.31,front-.49],[a+.68,base+1.31,front-1.54],.085,1.14);
        d.box(kit.timber,a,base+.7,front-2.75,b,base+.87,front-2.16);
      } else {
        const pane=hole.lit?kit.lamplight:kit.paper;
        d.box(pane,a+.11,y+.14,front-.51,b-.11,lintel-.08,front-.45,{shade:hole.lit?.70:.37});
        for(const s of [hole.u-.31,hole.u+.31])
          d.box(kit.timber,s-.044,y+.09,front-.45,s+.044,lintel-.06,front-.30);
        d.box(kit.timber,a+.07,y+.82,front-.44,b-.07,y+.92,front-.28);
      }
      last=b;
    }
    d.box(wall,last,base,front-.52,right-.43,top,front);
    d.box(kit.timber,left-.15,top-.48,back-.16,right+.15,top-.24,front+.21);
    d.box(kit.red,left-.22,top-.24,back-.22,right+.22,top+.13,front+.27,{shade:.78});
    for(let u=left+.25;u<right;u+=.9)
      d.box(kit.timber,u-.085,top-.21,front+.19,u+.085,top+.11,front+.73);
    // A low hipped slate roof with uneven wind-scoured snow on the eaves.
    const rim=top+.21,peak=rim+pitch,midV=(front+back)/2,over=.77;
    const e=left-over,f=right+over,lowV=back-over,highV=front+over;
    const ridgeL=left+Math.min(depth*.32,width*.23),ridgeR=right-Math.min(depth*.32,width*.23);
    const ridgeA=[ridgeL,peak,midV],ridgeB=[ridgeR,peak,midV];
    for(const [v,side] of [[lowV,-1],[highV,1]]) {
      const lip=[];
      for(let j=0;j<=12;j++){
        const t=j/12;
        const k=.047+.105*(.5+.5*Math.cos(t*14.5+mid+side))+(side<0?.13:0);
        lip.push([e+(f-e)*t+k*((ridgeL+(ridgeR-ridgeL)*t)-(e+(f-e)*t)),rim+k*pitch,v+k*(midV-v)]);
      }
      d.face(kit.roof,[[e,rim,v],[f,rim,v],ridgeB,ridgeA],[0,1,side*.6],.84);
      for(let j=1;j<lip.length;j++) {
        const t=(j-1)/12,s=j/12;
        const a=lip[j-1],b=lip[j],snow=p=>[p[0],p[1]+.095,p[2]];
        const near=[ridgeL+(ridgeR-ridgeL)*t,peak+.095,midV];
        const far=[ridgeL+(ridgeR-ridgeL)*s,peak+.095,midV];
        d.face(kit.snow,[snow(a),snow(b),far,near],[0,1,side*.6],.96);
        d.face(kit.snow,[a,b,snow(b),snow(a)],[0,0,side],.83);
      }
      d.box(kit.timber,e,rim-.16,v-.065,f,rim,v+.065);
    }
    for(const [u,end,side] of [[e,ridgeA,-1],[f,ridgeB,1]]) {
      d.face(kit.roof,[[u,rim,lowV],[u,rim,highV],end],[side*.5,1,0]);
      const inset=(p,k)=>[p[0]+(end[0]-p[0])*k,p[1]+(end[1]-p[1])*k+.095,p[2]+(end[2]-p[2])*k];
      d.face(kit.snow,[inset([u,rim,lowV],.13),inset([u,rim,highV],.12),[end[0],end[1]+.095,end[2]]],[side*.5,1,0]);
    }
    d.beam(kit.snow,ridgeA,ridgeB,.13,.14);
  }

  function veranda(d,left,right,front,base,height) {
    // Quarry plinth runs into the hill, with exposed corner blocks under
    // the gallery posts. This contact also reads from below the cliff lip.
    d.box(kit.stone,left+.03,base-5.2,front-.20,right-.03,base-.24,front+1.78,{shade:.78});
    for(const u of [left,right-.64])for(let j=0;j<5;j++) {
      const bottom=base-2.82+j*.51, inset=(j%2)*.14;
      d.box(kit.stone,u-.055,bottom,front+1.71,u+.69-inset,bottom+.485,front+1.84,{shade:.96});
    }
    d.box(kit.timber,left,base-.28,front-.26,right,base,front+1.94);
    d.box(kit.timber,left-.15,base+height-.24,front+1.50,right+.15,base+height,front+1.84);
    const count=Math.ceil((right-left)/3.5);
    for(let i=0;i<=count;i++) {
      const u=left+.19+(right-left-.38)*i/count;
      d.box(kit.timber,u-.11,base-1.32,front+1.55,u+.11,base+height,front+1.79);
      for(const side of [-1,1])d.beam(kit.timber,[u,base+height-.76,front+1.67],
        [u+side*.55,base+height-.20,front+1.67],.08);
      if(i>0&&i<count)continue;
      d.beam(kit.timber,[u,base-1.16,front-.23],[u,base-.22,front+1.68],.11);
    }
    d.face(kit.roof,[[left-.34,base+height+.04,front+2.07],[right+.34,base+height+.04,front+2.07],
      [right+.34,base+height+.60,front-.16],[left-.34,base+height+.60,front-.16]],[0,1,.3]);
    d.face(kit.snow,[[left-.26,base+height+.15,front+1.88],[right+.28,base+height+.17,front+1.82],
      [right+.31,base+height+.67,front-.12],[left-.31,base+height+.67,front-.12]],[0,1,.3]);
    // Keep the central bay open to the porch stairs.
    for(const [a,b] of [[left+.08,left+(right-left)*.35],[left+(right-left)*.70,right-.08]]) {
      d.box(kit.timber,a,base+.81,front+1.57,b,base+.94,front+1.77,{top:kit.snow});
      for(let u=a+.28;u<b-.12;u+=.51)
        d.box(kit.timber,u-.045,base,front+1.60,u+.045,base+.81,front+1.74);
    }
  }

  // The approach turns along the rock shelf. From the courtyard below,
  // the side of the flight and its projecting snowy nosings read in profile.
  function porchStairs(d,left,right,front,base,steps,direction) {
    const lip=front+3.61,edge=direction>0?right:left,buried=base-4.85;
    d.box(kit.stone,left,buried,front+1.76,right,base-.12,lip);
    d.box(kit.snow,left-.06,base-.12,front+1.83,right+.06,base+.012,lip+.09);
    for(let j=0;j<steps;j++) {
      const end=edge+direction*.47*j,far=end+direction*.47;
      const a=Math.min(end,far),b=Math.max(end,far),y=base-(j+1)*.255;
      d.box(kit.stone,a,buried,front+1.83,b,y-.075,lip,{shade:.78+.045*(j%2)});
      d.box(kit.stone,a-.032,y-.13,front+1.80,b+.032,y,lip+.075,{shade:1.12});
      d.box(kit.snow,a-.034,y,front+1.83,b+.034,y+.045,lip+.079);
    }
  }

  const guest=ledge('chasm-north-guest-quarters',51,-17,false,.34);
  spur(guest,17.8,5.65,.2);
  room(guest,{mid:-4,front:0,base:8.05,width:15.2,depth:6.7,height:4.43,
    windows:[[-5.1,true],[-2.2,false],[4.6,true]],door:1.08,pitch:1.13,white:true});
  room(guest,{mid:8.8,front:-1.53,base:6.14,width:10.1,depth:5.1,height:3.46,
    windows:[[-2.85,false],[2.91,true]],door:0,pitch:.90,white:false});
  veranda(guest,-6.6,2.68,0,8.05,3.52);
  porchStairs(guest,-2.93,-.22,0,8.05,12,1);
  guest.box(kit.stone,-9.55,12.29,-5.75,-8.61,15.01,-4.84);
  guest.box(kit.roof,-9.71,15.01,-5.89,-8.47,15.21,-4.70,{top:kit.snow});
  guest.finish();

  const hermit=ledge('chasm-west-hermitage',-19,47,true,-.33);
  spur(hermit,8.1,7.58,2.7);
  room(hermit,{mid:-.8,front:.18,base:9.0,width:8.8,depth:5.7,height:3.44,
    windows:[[-2.62,true],[2.64,false]],door:0,pitch:1.95,white:true});
  veranda(hermit,-4.92,3.32,.18,9,2.88);
  porchStairs(hermit,-1.81,.46,.18,9,8,-1);
  // A detached lamp niche marks the end of the hermit's stone terrace.
  hermit.box(kit.stone,4.90,6.9,-3.55,6.12,9.56,-2.5);
  hermit.box(kit.timber,4.85,9.56,-3.58,6.17,9.71,-2.42);
  hermit.box(kit.stone,4.98,9.71,-3.49,5.16,10.50,-2.65);
  hermit.box(kit.stone,5.91,9.71,-3.49,6.09,10.50,-2.65);
  hermit.box(kit.lamplight,5.38,9.71,-3.16,5.67,10.12,-2.92);
  hermit.box(kit.roof,4.78,10.50,-3.70,6.26,10.77,-2.43,{top:kit.snow});
  hermit.finish();

  root.userData.scenery={...stats,rooms:['Northern Guesthouse','Steward’s Room','West Hermitage'],
    views:{guesthouse:[47,1.66,14,48,11.1,-17],hermitage:[23,1.66,41,-19,12.2,47]}};
  return root;
}

export { createChasmOutbuildings };
